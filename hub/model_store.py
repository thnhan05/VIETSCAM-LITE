"""Model store with versioning, Ed25519 signing, and delta compression.

Manages the lifecycle of global model weights:
- Versioned storage of model weights and metadata per language ('en', 'vi')
- Ed25519 signing so edge devices can verify authenticity
- Compressed delta patches for bandwidth-efficient distribution
"""

import base64
from collections import defaultdict
import gzip
import json
import logging
import os
from datetime import datetime, timezone

import nacl.encoding
import nacl.signing
import numpy as np

logger = logging.getLogger(__name__)


class ModelStore:
    """Versioned model store with Ed25519 signing and delta compression."""

    def __init__(
        self,
        store_dir: str = "model_store",
        private_key_path: str | None = None,
    ):
        """Initialize the model store.

        Args:
            store_dir: Directory to store model versions and metadata.
            private_key_path: Path to Ed25519 private key file.
                If None, defaults to <store_dir>/signing_key.bin.
        """
        self.store_dir = store_dir
        self.private_key_path = private_key_path or os.path.join(
            store_dir, "signing_key.bin"
        )

        # In-memory state: language -> version -> weights / metadata
        self._models: dict[str, dict[int, np.ndarray]] = defaultdict(dict)
        self._metadata: dict[str, dict[int, dict]] = defaultdict(dict)
        self._latest_version: dict[str, int] = defaultdict(int)

        self._signing_key: nacl.signing.SigningKey | None = None
        self._verify_key: nacl.signing.VerifyKey | None = None

        # Ensure store directory exists
        os.makedirs(self.store_dir, exist_ok=True)

        # Initialize signing keys
        self.initialize_keys()

    def initialize_keys(self):
        """Load existing Ed25519 keypair or generate a new one.

        Keys are persisted to disk so they survive server restarts.
        """
        if os.path.exists(self.private_key_path):
            try:
                with open(self.private_key_path, "rb") as f:
                    seed = f.read()
                self._signing_key = nacl.signing.SigningKey(seed)
                self._verify_key = self._signing_key.verify_key
                logger.info(
                    "Loaded Ed25519 signing key from %s", self.private_key_path
                )
                return
            except Exception as e:
                logger.warning(
                    "Failed to load signing key from %s: %s, generating new",
                    self.private_key_path,
                    e,
                )

        # Generate new keypair
        self._signing_key = nacl.signing.SigningKey.generate()
        self._verify_key = self._signing_key.verify_key

        # Persist the seed (32 bytes)
        try:
            with open(self.private_key_path, "wb") as f:
                f.write(bytes(self._signing_key))
            logger.info("Generated and saved new Ed25519 key to %s", self.private_key_path)
        except Exception as e:
            logger.warning(
                "Could not persist signing key to %s: %s (operating in-memory only)",
                self.private_key_path,
                e,
            )

    def save_model(
        self,
        weights: np.ndarray,
        version: int,
        accuracy: float,
        n_contributing_devices: int = 0,
        language: str = "en",
    ):
        """Save model weights, sign them, and store metadata.

        Args:
            weights: Model weight vector.
            version: Version number to assign.
            accuracy: Validation accuracy / F1 for this version.
            n_contributing_devices: How many edge devices contributed.
            language: Model language partition ('en' or 'vi').
        """
        lang = language.lower()
        self._models[lang][version] = np.array(weights, dtype=np.float64).copy()

        model_bytes = weights.astype(np.float64).tobytes()
        signature = self.sign_model(model_bytes)

        metadata = {
            "version": version,
            "language": lang,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "accuracy": accuracy,
            "n_contributing_devices": n_contributing_devices,
            "signature": signature,
            "n_params": len(weights),
        }
        self._metadata[lang][version] = metadata

        if version > self._latest_version[lang]:
            self._latest_version[lang] = version

        # Persist to disk
        try:
            # Language partitioned dir
            lang_version_dir = os.path.join(self.store_dir, lang, f"v{version}")
            os.makedirs(lang_version_dir, exist_ok=True)
            np.save(os.path.join(lang_version_dir, "weights.npy"), weights)
            with open(os.path.join(lang_version_dir, "metadata.json"), "w") as f:
                json.dump(metadata, f, indent=2)

            # For backwards compatibility with older tests expecting root v{version}
            if lang == "en":
                legacy_dir = os.path.join(self.store_dir, f"v{version}")
                os.makedirs(legacy_dir, exist_ok=True)
                np.save(os.path.join(legacy_dir, "weights.npy"), weights)
                with open(os.path.join(legacy_dir, "metadata.json"), "w") as f:
                    json.dump(metadata, f, indent=2)

            logger.info(
                "Saved [%s] model v%d (accuracy=%.4f, %d params) to %s",
                lang,
                version,
                accuracy,
                len(weights),
                lang_version_dir,
            )
        except Exception as e:
            logger.warning("Could not persist [%s] model v%d to disk: %s", lang, version, e)

    def get_latest(self, language: str = "en") -> tuple[int, np.ndarray]:
        """Get latest model version and weights for a language.

        Returns:
            Tuple of (version, weights). Returns (0, empty_array) if no model exists.
        """
        lang = language.lower()
        latest_ver = self._latest_version.get(lang, 0)
        if latest_ver == 0 or latest_ver not in self._models[lang]:
            return 0, np.array([], dtype=np.float64)

        return latest_ver, self._models[lang][latest_ver].copy()

    def get_model(self, version: int, language: str = "en") -> np.ndarray | None:
        """Get weights for a specific version and language.

        Args:
            version: Model version to retrieve.
            language: Model language partition.

        Returns:
            Weight array, or None if version not found.
        """
        lang = language.lower()
        if version in self._models[lang]:
            return self._models[lang][version].copy()
        return None

    def get_metadata(self, version: int, language: str = "en") -> dict | None:
        """Get metadata for a specific version and language.

        Args:
            version: Model version.
            language: Model language partition.

        Returns:
            Metadata dict, or None if version not found.
        """
        lang = language.lower()
        return self._metadata[lang].get(version)

    def create_delta_patch(
        self, old_version: int, new_version: int, language: str = "en"
    ) -> bytes:
        """Create compressed delta patch between two model versions for a language.

        Args:
            old_version: Base version for the delta.
            new_version: Target version.
            language: Model language partition.

        Returns:
            Gzipped delta bytes.

        Raises:
            ValueError: If new_version not found in store for language.
        """
        lang = language.lower()
        if new_version not in self._models[lang]:
            raise ValueError(f"[{lang}] Model version {new_version} not found")

        new_weights = self._models[lang][new_version]

        if old_version > 0 and old_version in self._models[lang]:
            old_weights = self._models[lang][old_version]
            if len(old_weights) == len(new_weights):
                delta = new_weights - old_weights
            else:
                logger.warning(
                    "Dimension mismatch between [%s] v%d (%d) and v%d (%d), sending full weights",
                    lang,
                    old_version,
                    len(old_weights),
                    new_version,
                    len(new_weights),
                )
                delta = new_weights
        else:
            delta = new_weights

        delta_bytes = delta.astype(np.float64).tobytes()
        compressed = gzip.compress(delta_bytes, compresslevel=9)

        logger.info(
            "[%s] Delta patch v%d->v%d: %d bytes raw, %d bytes compressed (%.1f%% reduction)",
            lang,
            old_version,
            new_version,
            len(delta_bytes),
            len(compressed),
            100.0 * (1 - len(compressed) / max(len(delta_bytes), 1)),
        )
        return compressed

    def create_delta_patch_b64(
        self, old_version: int, new_version: int, language: str = "en"
    ) -> str:
        """Create a base64-encoded compressed delta patch."""
        compressed = self.create_delta_patch(old_version, new_version, language=language)
        return base64.b64encode(compressed).decode("ascii")

    def sign_model(self, model_bytes: bytes) -> str:
        """Sign model bytes with Ed25519 private key.

        Args:
            model_bytes: Raw bytes to sign.

        Returns:
            Hex-encoded signature string.
        """
        if self._signing_key is None:
            raise RuntimeError("Signing key not initialized")

        signed = self._signing_key.sign(model_bytes)
        return signed.signature.hex()

    def get_public_key(self) -> str:
        """Return public key hex for edge devices to verify signatures.

        Returns:
            Hex-encoded Ed25519 public key (32 bytes = 64 hex chars).
        """
        if self._verify_key is None:
            raise RuntimeError("Signing key not initialized")

        return self._verify_key.encode(encoder=nacl.encoding.HexEncoder).decode("ascii")

    def get_signature_for_version(self, version: int, language: str = "en") -> str:
        """Get the stored signature for a model version and language."""
        lang = language.lower()
        meta = self._metadata[lang].get(version)
        if meta is None:
            raise ValueError(f"No metadata for [{lang}] version {version}")
        return meta["signature"]

    def list_versions(self, language: str = "en") -> list[int]:
        """List all stored model versions in ascending order for a language."""
        lang = language.lower()
        return sorted(self._models[lang].keys())
