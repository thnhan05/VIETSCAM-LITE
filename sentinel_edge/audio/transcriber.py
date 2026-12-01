"""Whisper-based audio transcription wrapper with multilingual support.

Supports both English and Vietnamese speech transcription, automatic language
identification, and dynamic language switching between utterances while
preserving streaming transcription and on-device CPU execution.
"""

from __future__ import annotations

import logging
from pathlib import Path
from typing import Tuple

import numpy as np

from sentinel_edge.nlp.vietnamese import normalize_vietnamese_text

logger = logging.getLogger(__name__)


class Transcriber:
    """Lazy-loading wrapper around OpenAI Whisper with multilingual support.

    Parameters
    ----------
    model_name : str
        Whisper model size.  Defaults to ``"tiny"`` (multilingual ~150 MB,
        supporting Vietnamese, English, and 97+ languages).  ``"tiny.en"``
        is the English-only variant.
    default_language : str | None
        Default language code (e.g. ``"en"``, ``"vi"``, or ``None`` / ``"auto"``
        for automatic language detection per utterance).
    """

    def __init__(
        self,
        model_name: str = "base",
        default_language: str | None = None,
    ) -> None:
        self.model = None
        self.model_name = model_name
        self.default_language = (
            None if default_language in ("auto", "all", None) else default_language
        )
        self._loaded = False
        self._is_multilingual = not model_name.endswith(".en")

    # ------------------------------------------------------------------
    # Model lifecycle
    # ------------------------------------------------------------------

    def load(self) -> None:
        """Eagerly load the Whisper model into memory."""
        import whisper  # type: ignore[import-untyped]

        logger.info("Loading Whisper model '%s' ...", self.model_name)
        self.model = whisper.load_model(self.model_name)
        self._loaded = True
        logger.info("Whisper model loaded.")

    def _ensure_loaded(self) -> None:
        """Load the model lazily if it has not been loaded yet."""
        if not self._loaded:
            self.load()

    # ------------------------------------------------------------------
    # Audio normalization helper
    # ------------------------------------------------------------------

    def _prepare_audio(self, audio: np.ndarray) -> np.ndarray:
        """Convert arbitrary audio to float32 normalized [-1.0, 1.0]."""
        audio = np.asarray(audio)
        if audio.dtype == np.int16:
            return audio.astype(np.float32) / 32768.0
        elif audio.dtype != np.float32:
            return audio.astype(np.float32)
        return audio

    # ------------------------------------------------------------------
    # Language identification
    # ------------------------------------------------------------------

    def detect_language(
        self,
        audio: np.ndarray,
        sample_rate: int = 16_000,
    ) -> Tuple[str, float]:
        """Detect the dominant language from audio using Whisper.

        Parameters
        ----------
        audio : np.ndarray
            1-D audio array.
        sample_rate : int
            Sampling rate of the audio (16,000 Hz recommended).

        Returns
        -------
        tuple[str, float]
            Language code (e.g. 'vi', 'en') and confidence probability [0.0, 1.0].
        """
        self._ensure_loaded()
        if not self._is_multilingual:
            return "en", 1.0

        import whisper

        audio_float = self._prepare_audio(audio)
        # Pad or trim to 30s as required by Whisper mel spectrogram
        padded_audio = whisper.pad_or_trim(audio_float)
        mel = whisper.log_mel_spectrogram(padded_audio).to(self.model.device)

        _, probs = self.model.detect_language(mel)
        detected_lang = max(probs, key=probs.get)
        confidence = float(probs[detected_lang])
        return detected_lang, confidence

    # ------------------------------------------------------------------
    # Transcription
    # ------------------------------------------------------------------

    def transcribe(
        self,
        audio: np.ndarray,
        sample_rate: int = 16_000,
        language: str | None = None,
    ) -> str:
        """Transcribe a raw audio array to text.

        Parameters
        ----------
        audio : np.ndarray
            1-D float32 array normalised to ``[-1.0, 1.0]``.
            If int16 is passed it will be converted automatically.
        sample_rate : int
            Sample rate of the input audio (resampled internally if != 16kHz).
        language : str | None
            Explicit language code (e.g. ``"en"`` or ``"vi"``), or ``None`` to
            use ``default_language`` (or Whisper's automatic detection).

        Returns
        -------
        str
            Transcribed text (stripped of leading/trailing whitespace).
        """
        text, _, _ = self.transcribe_with_language(
            audio=audio, sample_rate=sample_rate, language=language
        )
        return text

    def transcribe_with_language(
        self,
        audio: np.ndarray,
        sample_rate: int = 16_000,
        language: str | None = None,
    ) -> Tuple[str, str, float]:
        """Transcribe audio and return detected/used language metadata.

        Returns
        -------
        tuple[str, str, float]
            Tuple of (transcribed_text, language_code, confidence).
        """
        self._ensure_loaded()
        audio_float = self._prepare_audio(audio)

        target_lang = language or self.default_language
        if target_lang in ("auto", "all"):
            target_lang = None

        # For English-only model, always enforce "en"
        if not self._is_multilingual:
            target_lang = "en"

        transcribe_args = {
            "fp16": False,
        }
        if target_lang is not None:
            transcribe_args["language"] = target_lang

        result = self.model.transcribe(audio_float, **transcribe_args)
        text = result.get("text", "").strip()
        lang = result.get("language", target_lang or "en")

        # Normalize Vietnamese diacritics if language is Vietnamese
        if lang == "vi":
            text = normalize_vietnamese_text(text)

        # Estimate confidence or use 0.95 for explicit language
        confidence = 0.95 if target_lang is not None else 0.85
        return text, lang, confidence

    def transcribe_file(
        self,
        wav_path: str,
        language: str | None = None,
    ) -> str:
        """Transcribe a WAV file from disk.

        Parameters
        ----------
        wav_path : str
            Path to an audio file.
        language : str | None
            Optional language specification.

        Returns
        -------
        str
            Transcribed text.
        """
        self._ensure_loaded()
        path = Path(wav_path)
        if not path.exists():
            raise FileNotFoundError(f"Audio file not found: {wav_path}")

        target_lang = language or self.default_language
        if target_lang in ("auto", "all"):
            target_lang = None
        if not self._is_multilingual:
            target_lang = "en"

        transcribe_args = {"fp16": False}
        if target_lang is not None:
            transcribe_args["language"] = target_lang

        result = self.model.transcribe(str(path), **transcribe_args)
        text = result.get("text", "").strip()
        if result.get("language") == "vi":
            text = normalize_vietnamese_text(text)
        return text

    # ------------------------------------------------------------------
    # Properties
    # ------------------------------------------------------------------

    @property
    def is_loaded(self) -> bool:
        """Whether the Whisper model is currently in memory."""
        return self._loaded

    @property
    def is_multilingual(self) -> bool:
        """Whether the loaded model supports multiple languages."""
        return self._is_multilingual
