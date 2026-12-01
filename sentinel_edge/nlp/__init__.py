"""Multilingual NLP tools for SentinelEdge."""

from .normalizer import MultilingualNormalizer
from .language_id import LanguageIdentifier, LanguageIDResult, detect_language
from .code_switch import CodeSwitchAnalyzer, CodeSwitchResult
from .vietnamese import (
    normalize_vietnamese_text,
    segment_vietnamese_words,
    is_vietnamese_text,
)

__all__ = [
    "MultilingualNormalizer",
    "LanguageIdentifier",
    "LanguageIDResult",
    "CodeSwitchAnalyzer",
    "CodeSwitchResult",
    "detect_language",
    "normalize_vietnamese_text",
    "segment_vietnamese_words",
    "is_vietnamese_text",
]
