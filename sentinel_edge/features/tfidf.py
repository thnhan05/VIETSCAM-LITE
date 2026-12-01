"""TF-IDF feature extraction wrapper with language awareness (EN and VI).

Wraps scikit-learn's TfidfVectorizer with persistence (joblib) and a
convenient single-text transform interface for the inference pipeline.
Supports separate English and Vietnamese vocabularies and tokenization.
"""

from __future__ import annotations

import logging
from pathlib import Path

import joblib
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer

from sentinel_edge.nlp.vietnamese import normalize_vietnamese_text, tokenize_vietnamese

logger = logging.getLogger(__name__)

# Default hyper-parameters shared between fit and fallback init
_DEFAULT_MAX_FEATURES = 500
_DEFAULT_NGRAM_RANGE = (1, 2)
_DEFAULT_MIN_DF = 2
_DEFAULT_SUBLINEAR_TF = True


def vietnamese_preprocessor(text: str) -> str:
    """Top-level preprocessor for Vietnamese TF-IDF vectorization.

    Normalizes diacritics and segments compound words with underscores.
    """
    normalized = normalize_vietnamese_text(text)
    tokens = tokenize_vietnamese(normalized)
    return " ".join(tokens)


class TfidfFeatureExtractor:
    """Language-aware wrapper around ``TfidfVectorizer`` for SentinelEdge.

    Parameters
    ----------
    model_path : str | None
        Path to a joblib-serialised ``TfidfVectorizer``.
    language : str
        Language of the corpus ('en' or 'vi'). Defaults to 'en'.
    max_features : int
        Maximum number of vocabulary features (default 500).
    """

    def __init__(
        self,
        model_path: str | None = None,
        language: str = "en",
        max_features: int = _DEFAULT_MAX_FEATURES,
    ) -> None:
        self.language = language
        self.max_features = max_features
        self._fitted = False

        if model_path is not None:
            path = Path(model_path)
            if path.exists():
                self.vectorizer: TfidfVectorizer = joblib.load(path)
                self._fitted = True
                if getattr(self.vectorizer, "max_features", None) is not None:
                    self.max_features = self.vectorizer.max_features
                logger.info("Loaded TF-IDF vectorizer (%s) from %s", self.language, model_path)
            else:
                logger.warning(
                    "TF-IDF model path %s does not exist; creating default vectorizer",
                    model_path,
                )
                self.vectorizer = self._make_vectorizer(language)
        else:
            self.vectorizer = self._make_vectorizer(language)

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def fit(self, texts: list[str]) -> None:
        """Fit the vectorizer on a corpus of texts.

        Parameters
        ----------
        texts : list[str]
            Training corpus.
        """
        self.vectorizer = self._make_vectorizer(self.language)
        self.vectorizer.fit(texts)
        self._fitted = True
        logger.info(
            "Fitted %s TF-IDF vectorizer on %d documents (%d features)",
            self.language,
            len(texts),
            len(self.vectorizer.vocabulary_),
        )

    def transform(self, text: str) -> np.ndarray:
        """Transform a single text into a TF-IDF feature vector.

        Parameters
        ----------
        text : str
            A single document string.

        Returns
        -------
        np.ndarray
            Dense 1-D array of length ``max_features`` (default 500).
        """
        if not self._fitted:
            logger.warning("TF-IDF vectorizer is not fitted; returning zero vector")
            return np.zeros(self.max_features, dtype=np.float64)

        sparse_vec = self.vectorizer.transform([text])
        arr = np.asarray(sparse_vec.toarray()).flatten()

        # Ensure fixed length matching max_features
        if len(arr) < self.max_features:
            padded = np.zeros(self.max_features, dtype=np.float64)
            padded[: len(arr)] = arr
            return padded
        return arr[: self.max_features]

    def save(self, path: str) -> None:
        """Persist the fitted vectorizer to disk via joblib."""
        if not self._fitted:
            raise RuntimeError("Cannot save an un-fitted vectorizer.")
        dest = Path(path)
        dest.parent.mkdir(parents=True, exist_ok=True)
        joblib.dump(self.vectorizer, dest)
        logger.info("Saved TF-IDF vectorizer to %s", path)

    @classmethod
    def load(
        cls,
        path: str,
        language: str = "en",
    ) -> "TfidfFeatureExtractor":
        """Instantiate from a saved model."""
        return cls(model_path=path, language=language)

    # ------------------------------------------------------------------
    # Properties
    # ------------------------------------------------------------------

    @property
    def is_fitted(self) -> bool:
        """Whether the vectorizer has been fitted or loaded."""
        return self._fitted

    @property
    def n_features(self) -> int:
        """Number of output features."""
        if self._fitted:
            return min(len(self.vectorizer.vocabulary_), self.max_features)
        return self.max_features

    # ------------------------------------------------------------------
    # Internals
    # ------------------------------------------------------------------

    def _make_vectorizer(self, language: str) -> TfidfVectorizer:
        """Create vectorizer tailored to English or Vietnamese."""
        if language == "vi":
            return TfidfVectorizer(
                max_features=self.max_features,
                ngram_range=_DEFAULT_NGRAM_RANGE,
                min_df=1,
                sublinear_tf=_DEFAULT_SUBLINEAR_TF,
                preprocessor=vietnamese_preprocessor,
                token_pattern=r"(?u)\b\w+\b",
            )
        else:
            return TfidfVectorizer(
                max_features=self.max_features,
                ngram_range=_DEFAULT_NGRAM_RANGE,
                min_df=_DEFAULT_MIN_DF,
                sublinear_tf=_DEFAULT_SUBLINEAR_TF,
            )

    @staticmethod
    def _make_default_vectorizer() -> TfidfVectorizer:
        return TfidfVectorizer(
            max_features=_DEFAULT_MAX_FEATURES,
            ngram_range=_DEFAULT_NGRAM_RANGE,
            min_df=_DEFAULT_MIN_DF,
            sublinear_tf=_DEFAULT_SUBLINEAR_TF,
        )
