"""Federated learning round manager with language isolation.

Manages the lifecycle of federated learning rounds separately for each language:
1. Collect gradient updates from edge devices (in memory only)
2. Once min_devices updates arrive for a language, trigger aggregation
3. Validate the aggregated model
4. If accepted, publish the new global model version for that language

All update state is kept strictly in memory -- nothing persisted to disk beyond
model weights (handled by ModelStore). No PII or raw transcripts are accepted.
"""

import asyncio
import logging
import time
from datetime import datetime, timezone

import numpy as np

from .aggregator import FedAvgAggregator
from .model_store import ModelStore
from .schemas import FederatedUpdate, RoundStatus
from .validator import ModelValidator

logger = logging.getLogger(__name__)


class LanguageRoundState:
    """State tracking for a single language's federated rounds."""

    def __init__(self, language: str, min_devices: int):
        self.language = language
        self.min_devices = min_devices
        self.current_round: int = 0
        self.updates: list[FederatedUpdate] = []
        self.round_start_time: float = time.time()
        self.status: str = "collecting"  # "collecting" | "aggregating" | "complete"
        self.round_history: list[dict] = []
        self.total_contributing_devices: int = 0
        self.accuracy_history: list[float] = []
        self.current_accuracy: float = 0.0
        self.submitted_devices: set[str] = set()
        self.aggregation_lock = asyncio.Lock()


class RoundManager:
    """Manage federated learning rounds per language."""

    def __init__(
        self,
        min_devices: int = 5,
        round_timeout: int = 86400,
        model_store: ModelStore | None = None,
        validator: ModelValidator | None = None,
        n_features: int = 25,
    ):
        """Initialize the round manager.

        Args:
            min_devices: Minimum updates required before triggering aggregation.
            round_timeout: Maximum seconds to wait for updates before discarding.
            model_store: ModelStore instance for persisting models.
            validator: ModelValidator instance for validating aggregated models.
            n_features: Number of model features (for initial model).
        """
        self.min_devices = min_devices
        self.round_timeout = round_timeout
        self.n_features = n_features

        self.aggregator = FedAvgAggregator()
        self.model_store = model_store or ModelStore()
        self.validator = validator or ModelValidator(n_features=n_features)

        # Per-language round tracking
        self.round_states: dict[str, LanguageRoundState] = {
            "en": LanguageRoundState("en", min_devices),
            "vi": LanguageRoundState("vi", min_devices),
        }

        # Initialize baseline models for both supported languages
        self._ensure_initial_models()

    def _get_state(self, language: str = "en") -> LanguageRoundState:
        lang = language.lower()
        if lang not in self.round_states:
            self.round_states[lang] = LanguageRoundState(lang, self.min_devices)
        return self.round_states[lang]

    # Backward-compatible property delegates targeting "en"
    @property
    def current_round(self) -> int:
        return self._get_state("en").current_round

    @current_round.setter
    def current_round(self, val: int):
        self._get_state("en").current_round = val

    @property
    def updates(self) -> list[FederatedUpdate]:
        return self._get_state("en").updates

    @updates.setter
    def updates(self, val: list[FederatedUpdate]):
        self._get_state("en").updates = val

    @property
    def status(self) -> str:
        return self._get_state("en").status

    @status.setter
    def status(self, val: str):
        self._get_state("en").status = val

    @property
    def round_start_time(self) -> float:
        return self._get_state("en").round_start_time

    @round_start_time.setter
    def round_start_time(self, val: float):
        self._get_state("en").round_start_time = val

    @property
    def round_history(self) -> list[dict]:
        return self._get_state("en").round_history

    @property
    def total_contributing_devices(self) -> int:
        return self._get_state("en").total_contributing_devices

    @total_contributing_devices.setter
    def total_contributing_devices(self, val: int):
        self._get_state("en").total_contributing_devices = val

    @property
    def accuracy_history(self) -> list[float]:
        return self._get_state("en").accuracy_history

    @property
    def current_accuracy(self) -> float:
        return self._get_state("en").current_accuracy

    @current_accuracy.setter
    def current_accuracy(self, val: float):
        self._get_state("en").current_accuracy = val

    @property
    def _submitted_devices(self) -> set[str]:
        return self._get_state("en").submitted_devices

    @property
    def _aggregation_lock(self) -> asyncio.Lock:
        return self._get_state("en").aggregation_lock

    def _ensure_initial_models(self):
        """Create initial baseline models for en and vi if store is empty."""
        for lang, seed in [("en", 0), ("vi", 42)]:
            version, weights = self.model_store.get_latest(language=lang)
            state = self._get_state(lang)
            if version == 0:
                rng = np.random.RandomState(seed)
                initial_weights = rng.randn(self.n_features) * 0.01
                metrics = self.validator.compute_metrics(initial_weights)
                initial_accuracy = metrics["f1"]

                self.model_store.save_model(
                    weights=initial_weights,
                    version=1,
                    accuracy=initial_accuracy,
                    n_contributing_devices=0,
                    language=lang,
                )
                state.current_accuracy = initial_accuracy
                state.accuracy_history.append(initial_accuracy)
                logger.info(
                    "Initialized baseline [%s] model v1 (F1=%.4f)",
                    lang,
                    initial_accuracy,
                )
            else:
                meta = self.model_store.get_metadata(version, language=lang)
                if meta:
                    state.current_accuracy = meta.get("accuracy", 0.0)
                    state.accuracy_history.append(state.current_accuracy)
                logger.info("Existing [%s] model v%d loaded", lang, version)

    async def submit_update(self, update: FederatedUpdate) -> RoundStatus:
        """Accept an update from an edge device for its language.

        If min_devices reached for that language, trigger aggregation automatically.
        Updates are stored in memory only -- never persisted to disk.

        Duplicate submissions from the same device_id within a round are rejected.
        """
        lang = (update.language or "en").lower()
        state = self._get_state(lang)

        if state.status == "aggregating":
            raise ValueError(
                f"Aggregation in progress for [{lang}], please retry after completion"
            )

        if time.time() - state.round_start_time > self.round_timeout:
            logger.warning(
                "[%s] Round %d timed out after %ds, resetting",
                lang,
                state.current_round,
                self.round_timeout,
            )
            self._reset_round(lang)

        if update.device_id in state.submitted_devices:
            raise ValueError(
                f"Device {update.device_id} already submitted for [{lang}] round {state.current_round}"
            )

        current_version, _ = self.model_store.get_latest(language=lang)
        if update.model_version > current_version:
            raise ValueError(
                f"Update references [{lang}] model v{update.model_version} "
                f"but latest is v{current_version}"
            )

        # Accept update into language-isolated buffer
        state.updates.append(update)
        state.submitted_devices.add(update.device_id)

        logger.info(
            "[%s] Round %d: received update from %s (v%d, %d samples, epsilon=%.2f) [%d/%d]",
            lang,
            state.current_round,
            update.device_id,
            update.model_version,
            update.n_samples,
            update.dp_epsilon,
            len(state.updates),
            self.min_devices,
        )

        if len(state.updates) >= self.min_devices:
            asyncio.create_task(self._run_aggregation(lang))

        return self.get_status(language=lang)

    async def _run_aggregation(self, language: str = "en"):
        """Execute aggregation under lock to prevent races."""
        lang = language.lower()
        state = self._get_state(lang)
        async with state.aggregation_lock:
            if state.status == "aggregating":
                return
            state.status = "aggregating"
            try:
                await self.trigger_aggregation(language=lang)
            except Exception as e:
                logger.error("[%s] Aggregation failed: %s", lang, e, exc_info=True)
                state.status = "collecting"

    async def trigger_aggregation(self, language: str = "en") -> np.ndarray:
        """Run FedAvg, validate, and update the global model for a language.

        Returns:
            New global model weights.
        """
        lang = language.lower()
        state = self._get_state(lang)

        logger.info(
            "[%s] Round %d: triggering aggregation with %d updates",
            lang,
            state.current_round,
            len(state.updates),
        )

        if not state.updates:
            state.status = "collecting"
            raise ValueError(f"No updates to aggregate for [{lang}]")

        current_version, current_weights = self.model_store.get_latest(language=lang)

        # Aggregate safely with Byzantine outlier detection
        global_delta, feature_importances, outliers = self.aggregator.aggregate_safe(
            state.updates
        )

        # Handle weight dimension compatibility
        if len(current_weights) == len(global_delta):
            new_weights = current_weights + global_delta
        else:
            logger.warning(
                "[%s] Dimension mismatch: weights=%d, delta=%d. Using delta as new weights.",
                lang,
                len(current_weights),
                len(global_delta),
            )
            new_weights = global_delta

        # Validate against hold-out set
        metrics = self.validator.compute_metrics(new_weights)
        new_accuracy = metrics["f1"]
        baseline_acc = state.current_accuracy

        # Check Byzantine tolerance (no more than 2% degradation)
        is_valid, reason = self.validator.validate(new_weights, baseline_acc)

        round_record = {
            "round_id": state.current_round,
            "language": lang,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "updates_count": len(state.updates),
            "outliers_detected": len(outliers),
            "new_accuracy": new_accuracy,
            "baseline_accuracy": baseline_acc,
            "accepted": is_valid,
            "rejection_reason": reason if not is_valid else None,
            "dp_epsilons": [u.dp_epsilon for u in state.updates],
        }

        if is_valid:
            new_version = current_version + 1
            contributing = len(state.updates) - len(outliers)
            self.model_store.save_model(
                weights=new_weights,
                version=new_version,
                accuracy=new_accuracy,
                n_contributing_devices=contributing,
                language=lang,
            )
            state.current_accuracy = new_accuracy
            state.accuracy_history.append(new_accuracy)
            state.total_contributing_devices += contributing
            logger.info(
                "[%s] Round %d ACCEPTED: new model v%d published (F1=%.4f, +%.4f)",
                lang,
                state.current_round,
                new_version,
                new_accuracy,
                new_accuracy - baseline_acc,
            )
        else:
            logger.warning(
                "[%s] Round %d REJECTED: %s",
                lang,
                state.current_round,
                reason,
            )

        state.round_history.append(round_record)
        state.current_round += 1
        self._reset_round(lang)
        state.status = "complete"

        return new_weights if is_valid else current_weights

    def _reset_round(self, language: str = "en"):
        """Clear memory buffers for the next round in that language."""
        lang = language.lower()
        state = self._get_state(lang)
        state.updates.clear()
        state.submitted_devices.clear()
        state.round_start_time = time.time()
        state.status = "collecting"

    def get_status(self, language: str = "en") -> RoundStatus:
        """Get round status for a given language."""
        lang = language.lower()
        state = self._get_state(lang)
        version, _ = self.model_store.get_latest(language=lang)
        return RoundStatus(
            round_id=state.current_round,
            language=lang,
            status=state.status,
            updates_received=len(state.updates),
            min_updates_required=self.min_devices,
            model_version=version,
        )

    def get_global_metrics(self, language: str = "en") -> dict:
        """Get aggregate metrics for a given language."""
        lang = language.lower()
        state = self._get_state(lang)
        version, _ = self.model_store.get_latest(language=lang)
        return {
            "total_rounds": state.current_round,
            "current_model_version": version,
            "current_accuracy": state.current_accuracy,
            "total_contributing_devices": state.total_contributing_devices,
            "accuracy_history": list(state.accuracy_history),
            "language": lang,
        }
