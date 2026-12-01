"""Top-level SentinelEdge inference engine with native bilingual support.

Ties together language identification, language-specific feature pipelines
(English and Vietnamese), XGBoost classifiers, score accumulation, and the
alert engine into a unified streaming API.
"""

from __future__ import annotations

import logging
import re
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Tuple

import numpy as np

from sentinel_edge.classifier.alert_engine import AlertEngine, RiskLevel
from sentinel_edge.classifier.score_accumulator import ScoreAccumulator
from sentinel_edge.classifier.xgb_classifier import FraudClassifier
from sentinel_edge.features.feature_pipeline import FeaturePipeline
from sentinel_edge.features.handcrafted import extract_handcrafted_features
from sentinel_edge.features.tactics import ScamTacticDetector
from sentinel_edge.features.url_features import extract_url_features
from sentinel_edge.nlp.vietnamese import detect_language, is_vietnamese_text
from sentinel_edge.audio.sentence_splitter import SentenceSplitter

logger = logging.getLogger(__name__)

# Simple heuristic patterns for auto-detection
_URL_RE = re.compile(r"https?://[^\s]+|www\.[^\s]+", re.IGNORECASE)


@dataclass
class DetectionResult:
    """Structured output from every ``analyze_*`` method.

    Attributes
    ----------
    channel : str
        Detection channel: ``'sms'``, ``'url'``, or ``'call'``.
    is_fraud : bool
        Binary fraud verdict.
    confidence : float
        Fraud probability in ``[0.0, 1.0]``.
    risk_level : str
        One of ``'critical'``, ``'high'``, ``'medium'``, ``'low'``, ``'safe'``.
    reasons : list[str]
        Human-readable explanations for the verdict.
    tactics : list[str]
        Detected social-engineering tactics.
    language : str
        Detected or specified language ('en' or 'vi').
    inference_ms : float
        Wall-clock latency of the prediction in milliseconds.
    """

    channel: str
    is_fraud: bool
    confidence: float
    risk_level: str
    reasons: list[str] = field(default_factory=list)
    tactics: list[str] = field(default_factory=list)
    language: str = "en"
    inference_ms: float = 0.0


class SentenceResult(tuple):
    """Tuple subclass returning (score, features) for backward compatibility,
    while exposing .score, .features, .language, and .tactics attributes.
    """

    def __new__(
        cls,
        score: float,
        features: dict[str, float],
        language: str = "en",
        tactics: list[str] | None = None,
    ):
        return super().__new__(cls, (score, features))

    def __init__(
        self,
        score: float,
        features: dict[str, float],
        language: str = "en",
        tactics: list[str] | None = None,
    ):
        self.score = score
        self.features = features
        self.language = language
        self.tactics = tactics or []


class SentinelEngine:
    """High-level facade for bilingual SentinelEdge fraud detection.

    Parameters
    ----------
    models_dir : str
        Root directory containing trained model artefacts:
        - models/en/ (or legacy models/)
        - models/vi/
    threshold : float
        Decision threshold for binary fraud prediction.
    alpha : float
        EMA smoothing factor for phone-call score accumulation.
    pipeline : str
        Classifier pipeline to use ("auto", "mlp", "xgboost").
    language : str
        Default language preference ('auto', 'en', 'vi').
    """

    def __init__(
        self,
        models_dir: str = "models",
        threshold: float = 0.5,
        alpha: float = 0.3,
        pipeline: str = "auto",
        language: str = "auto",
    ) -> None:
        self._models_dir = Path(models_dir)
        self.threshold = threshold
        self._pipeline_mode = pipeline
        self.language = language

        # Resolved at init time
        self._active_backend: str = "heuristic"
        self.pipelines: dict[str, FeaturePipeline] = {}
        self.classifiers: dict[str, Any] = {}
        self.tactic_detector = ScamTacticDetector()

        # Legacy backward-compatible attributes
        self.classifier = None
        self.pipeline: FeaturePipeline = None  # type: ignore[assignment]

        # Channel-specific classifiers (SMS, URL)
        self._sms_classifier = None
        self._sms_pipeline: FeaturePipeline | None = None
        self._url_classifier = None

        self._init_multilingual_pipelines(pipeline)
        self._init_sms_classifier()
        self._init_url_classifier()

        # --- Score accumulator (per-call state) ---
        self.accumulator = ScoreAccumulator(alpha=alpha)
        self._call_tactics: set[str] = set()
        self._call_features: dict[str, float] = {}

        # --- Alert engine ---
        self.alert_engine = AlertEngine()

        # --- Sentence splitter (reusable across calls) ---
        self._splitter = SentenceSplitter()

    # ------------------------------------------------------------------
    # Multilingual Pipeline initialisation
    # ------------------------------------------------------------------

    def _init_multilingual_pipelines(self, pipeline: str) -> None:
        """Initialize language-specific pipelines and classifiers for EN and VI."""
        # 1. English Pipeline & Classifier
        en_model_path = (
            self._resolve_model("en/scam_classifier.json")
            or self._resolve_model("call_fraud_xgb_adversarial.json")
            or self._resolve_model("call_fraud_xgb.json")
            or self._resolve_model("xgb_model.json")
        )
        en_tfidf_path = (
            self._resolve_model("en/tfidf_vectorizer.joblib")
            or self._resolve_model("tfidf_call_vectorizer.pkl")
            or self._resolve_model("tfidf.joblib")
        )

        if en_model_path is not None:
            try:
                en_clf = FraudClassifier(en_model_path)
                en_pipe = FeaturePipeline(en_tfidf_path, mode="tfidf", language="en")
                self.classifiers["en"] = en_clf
                self.pipelines["en"] = en_pipe
                self._active_backend = "xgboost"
                logger.info("Loaded English XGBoost classifier from %s", en_model_path)
            except Exception as exc:
                logger.warning("Could not load English classifier: %s", exc)

        # 2. Vietnamese Pipeline & Classifier
        vi_model_path = self._resolve_model("vi/scam_classifier.json")
        vi_tfidf_path = self._resolve_model("vi/tfidf_vectorizer.joblib")

        if vi_model_path is not None:
            try:
                vi_clf = FraudClassifier(vi_model_path)
                vi_pipe = FeaturePipeline(vi_tfidf_path, mode="tfidf", language="vi")
                self.classifiers["vi"] = vi_clf
                self.pipelines["vi"] = vi_pipe
                logger.info("Loaded Vietnamese XGBoost classifier from %s", vi_model_path)
            except Exception as exc:
                logger.warning("Could not load Vietnamese classifier: %s", exc)

        # Set default/legacy primary pipeline and classifier
        active_lang = "vi" if self.language == "vi" else "en"
        if active_lang in self.classifiers:
            self.classifier = self.classifiers[active_lang]
            self.pipeline = self.pipelines[active_lang]
        elif self.classifiers:
            first_lang = next(iter(self.classifiers))
            self.classifier = self.classifiers[first_lang]
            self.pipeline = self.pipelines[first_lang]
        else:
            # Heuristic fallback
            logger.warning(
                "No trained model found in %s -- running in handcrafted-features-only mode.",
                self._models_dir,
            )
            self.pipeline = FeaturePipeline(en_tfidf_path, mode="tfidf", language="en")
            self._active_backend = "heuristic"

    def _init_sms_classifier(self) -> None:
        """Load the SMS-specific XGBoost model and TF-IDF vectorizer."""
        model_path = self._resolve_model("sms_fraud_xgb.json")
        tfidf_path = self._resolve_model("tfidf_sms_vectorizer.pkl")

        if model_path is None:
            return

        try:
            import xgboost as xgb

            model = xgb.XGBClassifier()
            model.load_model(model_path)
            self._sms_classifier = model
            self._sms_pipeline = FeaturePipeline(tfidf_path, mode="tfidf")
            logger.info("Loaded SMS fraud classifier from %s", model_path)
        except Exception as exc:
            logger.warning("Could not load SMS classifier: %s", exc)
            self._sms_classifier = None
            self._sms_pipeline = None

    def _init_url_classifier(self) -> None:
        """Load the URL-specific XGBoost model."""
        model_path = self._resolve_model("url_fraud_xgb.json")
        if model_path is None:
            return

        try:
            import xgboost as xgb

            model = xgb.XGBClassifier()
            model.load_model(model_path)
            self._url_classifier = model
            logger.info("Loaded URL fraud classifier from %s", model_path)
        except Exception as exc:
            logger.warning("Could not load URL classifier: %s", exc)
            self._url_classifier = None

    # ------------------------------------------------------------------
    # Routing and Analysis
    # ------------------------------------------------------------------

    def resolve_language(self, text: str, language_hint: str | None = None) -> str:
        """Resolve language ('en' or 'vi') using hint or automatic detection."""
        if language_hint and language_hint in ("en", "vi"):
            return language_hint
        if self.language in ("en", "vi"):
            return self.language
        lang, _ = detect_language(text)
        return lang

    def analyze_sentence(
        self,
        sentence: str,
        language: str | None = None,
    ) -> SentenceResult:
        """Score a single sentence with language routing and tactic extraction.

        Parameters
        ----------
        sentence : str
            One sentence of text.
        language : str | None
            Optional language specification ('en', 'vi', or None for auto).

        Returns
        -------
        SentenceResult
            Behaves as a (score, features) tuple while exposing .language and .tactics.
        """
        lang = self.resolve_language(sentence, language)
        tactics = self.tactic_detector.detect(sentence, language=lang)

        # Select language pipeline
        pipe = self.pipelines.get(lang, self.pipeline)
        clf = self.classifiers.get(lang, self.classifier)

        features = pipe.extract_handcrafted_only(sentence)

        if clf is not None:
            feature_vec = pipe.extract(sentence)
            score = clf.predict_proba(feature_vec)
        else:
            score = self._heuristic_text_score(features)

        return SentenceResult(score, features, language=lang, tactics=tactics)

    def analyze_call(
        self,
        transcript: str,
        language: str | None = None,
    ) -> DetectionResult:
        """Analyse a full or partial phone call transcript with sentence routing.

        Maintains temporal EMA context while supporting mixed/code-switched conversations.
        """
        t0 = time.perf_counter()

        self._splitter.reset()
        sentences = self._splitter.feed(transcript)
        leftover = self._splitter.flush()
        if leftover:
            sentences.append(leftover)

        all_features: dict[str, float] = {}
        all_tactics: set[str] = set()
        lang_votes: dict[str, int] = {"en": 0, "vi": 0}

        for sentence in sentences:
            res = self.analyze_sentence(sentence, language=language)
            self.accumulator.update(res.score)

            lang_votes[res.language] = lang_votes.get(res.language, 0) + 1
            for t in res.tactics:
                all_tactics.add(t)

            for k, v in res.features.items():
                all_features[k] = max(all_features.get(k, 0.0), v)

        call_language = "vi" if lang_votes.get("vi", 0) > lang_votes.get("en", 0) else "en"
        ema_score = self.accumulator.current_score

        alert = self.alert_engine.evaluate(
            ema_score,
            all_features,
            language=call_language,
            tactics=sorted(all_tactics),
        )
        elapsed_ms = (time.perf_counter() - t0) * 1000.0

        return DetectionResult(
            channel="call",
            is_fraud=alert.should_alert,
            confidence=ema_score,
            risk_level=alert.risk_level.value,
            reasons=alert.reasons,
            tactics=sorted(all_tactics),
            language=call_language,
            inference_ms=elapsed_ms,
        )

    def process_transcript_segment(
        self,
        segment: str,
        language: str | None = None,
    ) -> AlertDecision:
        """Process an incremental streaming transcript segment.

        Splits incoming text into sentences, analyses each sentence with
        language routing and tactic detection, updates the running EMA
        accumulator, and returns the current AlertDecision.
        """
        self._splitter.reset()
        sentences = self._splitter.feed(segment)
        leftover = self._splitter.flush()
        if leftover:
            sentences.append(leftover)
        if not sentences and segment.strip():
            sentences = [segment.strip()]

        last_lang = language or "en"

        for sentence in sentences:
            res = self.analyze_sentence(sentence, language=language)
            self.accumulator.update(res.score)
            last_lang = res.language
            for t in res.tactics:
                self._call_tactics.add(t)
            for k, v in res.features.items():
                self._call_features[k] = max(self._call_features.get(k, 0.0), v)

        ema_score = self.accumulator.current_score
        return self.alert_engine.evaluate(
            ema_score,
            self._call_features,
            language=last_lang,
            tactics=sorted(self._call_tactics),
        )

    def analyze_sms(self, text: str, language: str | None = None) -> DetectionResult:
        """Analyse an SMS for fraud indicators with language routing."""
        t0 = time.perf_counter()
        lang = self.resolve_language(text, language)

        if lang == "en" and self._sms_classifier is not None and self._sms_pipeline is not None:
            features = extract_handcrafted_features(text, language="en")
            feature_vec = self._sms_pipeline.extract(text)
            feature_vec = np.asarray(feature_vec, dtype=np.float32).reshape(1, -1)
            proba = self._sms_classifier.predict_proba(feature_vec)
            score = float(proba[0, 1]) if proba.ndim == 2 else float(proba[0])
            tactics = self.tactic_detector.detect(text, language="en")
        else:
            res = self.analyze_sentence(text, language=lang)
            score = res.score
            features = res.features
            tactics = res.tactics

        alert = self.alert_engine.evaluate(
            score, features, language=lang, tactics=tactics
        )
        elapsed_ms = (time.perf_counter() - t0) * 1000.0

        return DetectionResult(
            channel="sms",
            is_fraud=alert.should_alert,
            confidence=score,
            risk_level=alert.risk_level.value,
            reasons=alert.reasons,
            tactics=tactics,
            language=lang,
            inference_ms=elapsed_ms,
        )

    def analyze_url(self, url: str) -> DetectionResult:
        """Analyse a URL for phishing indicators."""
        t0 = time.perf_counter()
        url_feats = extract_url_features(url)

        if self._url_classifier is not None:
            from training.train_url_classifier import (
                extract_url_features as extract_train_url_features,
            )

            train_feats = extract_train_url_features(url)
            feature_vec = np.array(
                list(train_feats.values()), dtype=np.float32
            ).reshape(1, -1)
            proba = self._url_classifier.predict_proba(feature_vec)
            score = float(proba[0, 1]) if proba.ndim == 2 else float(proba[0])
        else:
            score = self._heuristic_url_score(url_feats)

        reasons: list[str] = []
        if url_feats["has_ip"]:
            reasons.append("URL uses a raw IP address instead of a domain")
        if url_feats["suspicious_tld"]:
            reasons.append("URL uses a suspicious top-level domain")
        if not url_feats["has_https"]:
            reasons.append("URL does not use HTTPS")
        if url_feats["domain_entropy"] > 4.0:
            reasons.append("Domain name has high entropy (possibly generated)")
        if url_feats["at_symbol"]:
            reasons.append("URL contains an @ symbol (possible credential trick)")
        if url_feats["subdomain_count"] > 3:
            reasons.append("Excessive subdomains detected")
        if url_feats["url_length"] > 75:
            reasons.append("Unusually long URL")
        if url_feats["has_port"]:
            reasons.append("Non-standard port in URL")

        risk = self.alert_engine._classify_risk(score)
        elapsed_ms = (time.perf_counter() - t0) * 1000.0

        return DetectionResult(
            channel="url",
            is_fraud=score >= self.threshold,
            confidence=score,
            risk_level=risk.value,
            reasons=reasons,
            tactics=[],
            language="en",
            inference_ms=elapsed_ms,
        )

    def analyze_auto(self, text: str) -> DetectionResult:
        """Auto-detect channel and evaluate accordingly."""
        stripped = text.strip()
        if " " not in stripped and _URL_RE.match(stripped):
            return self.analyze_url(stripped)
        return self.analyze_sms(stripped)

    def reset_call_state(self) -> None:
        """Reset the EMA accumulator and call tactics for a new phone call."""
        self.accumulator.reset()
        self._call_tactics.clear()
        self._call_features.clear()

    @property
    def active_backend(self) -> str:
        """Return the name of the active classifier back-end."""
        return self._active_backend

    # ------------------------------------------------------------------
    # Heuristic fallback scorers
    # ------------------------------------------------------------------

    @staticmethod
    def _heuristic_text_score(features: dict[str, float]) -> float:
        score = 0.0
        score += min(features.get("impersonation_count", 0) * 0.15, 0.45)
        score += min(features.get("urgency_count", 0) * 0.12, 0.36)
        score += min(features.get("financial_count", 0) * 0.10, 0.30)
        score += min(features.get("action_count", 0) * 0.08, 0.24)

        score += features.get("has_threat", 0) * 0.15
        score += features.get("has_prize", 0) * 0.12
        score += features.get("has_verify_pattern", 0) * 0.10
        score += features.get("has_account_ref", 0) * 0.08
        score += features.get("has_shortened_url", 0) * 0.08
        score += features.get("has_url", 0) * 0.05
        score += features.get("dollar_sign", 0) * 0.05
        score += features.get("has_phone_number", 0) * 0.03

        if score > 0:
            score = 1.0 / (1.0 + np.exp(-4.0 * (score - 0.4)))

        return float(np.clip(score, 0.0, 1.0))

    @staticmethod
    def _heuristic_url_score(url_feats: dict[str, float]) -> float:
        score = 0.0
        score += url_feats.get("has_ip", 0) * 0.20
        score += url_feats.get("suspicious_tld", 0) * 0.15
        score += (1.0 - url_feats.get("has_https", 0)) * 0.10
        score += url_feats.get("at_symbol", 0) * 0.15

        entropy = url_feats.get("domain_entropy", 0)
        if entropy > 4.0:
            score += min((entropy - 4.0) * 0.05, 0.15)

        subdomain_count = url_feats.get("subdomain_count", 0)
        if subdomain_count > 3:
            score += min((subdomain_count - 3) * 0.05, 0.10)

        url_length = url_feats.get("url_length", 0)
        if url_length > 75:
            score += min((url_length - 75) * 0.002, 0.10)

        score += url_feats.get("has_port", 0) * 0.05
        return min(max(score, 0.0), 1.0)

    def _resolve_model(self, filename: str) -> str | None:
        aliases = {
            "tfidf.joblib": "tfidf_call_vectorizer.pkl",
            "xgb_model.json": "call_fraud_xgb.json",
        }

        path = self._models_dir / filename
        if path.exists():
            return str(path)

        alias = aliases.get(filename)
        if alias is not None:
            alias_path = self._models_dir / alias
            if alias_path.exists():
                return str(alias_path)

        return None
