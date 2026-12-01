"""Vietnamese text preprocessing, normalization, and language detection.

Provides lightweight, privacy-preserving on-device preprocessing for
Vietnamese text including Unicode normalization (NFC), diacritic preservation,
abbreviation/slang expansion, and word segmentation via PyVi.
"""

from __future__ import annotations

import logging
import re
import unicodedata
from typing import Tuple

logger = logging.getLogger(__name__)

# Common Vietnamese diacritics and character patterns
_VIETNAMESE_DIACRITICS_RE = re.compile(
    r"[àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ"
    r"ÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬĐÈÉẺẼẸÊỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢÙÚỦŨỤƯỪỨỬỮỰỲÝỶỸỴ]"
)

# Common Vietnamese syllables / words (without diacritics or standard)
_VIETNAMESE_COMMON_WORDS = {
    "va", "la", "cua", "trong", "co", "khong", "cho", "duoc", "nguoi", "ve",
    "nhung", "den", "voi", "de", "theo", "sau", "tai", "ra", "vao", "da",
    "nay", "khi", "nhieu", "mot", "cac", "nhu", "hay", "cung", "tu", "con",
    "tai_khoan", "ngan_hang", "cong_an", "chuyen_tien", "xac_minh", "ma_otp",
    "va", "và", "là", "của", "trong", "có", "không", "cho", "được", "người",
    "về", "những", "đến", "với", "để", "theo", "sau", "tại", "ra", "vào",
    "đã", "này", "khi", "nhiều", "một", "các", "như", "hãy", "cũng", "từ",
    "còn", "anh", "chị", "em", "ông", "bà", "tôi", "bạn", "chúng_tôi",
}

_ENGLISH_COMMON_WORDS = {
    "the", "be", "to", "of", "and", "a", "in", "that", "have", "i",
    "it", "for", "not", "on", "with", "he", "as", "you", "do", "at",
    "this", "but", "his", "by", "from", "they", "we", "say", "her",
    "she", "or", "an", "will", "my", "one", "all", "would", "there",
    "their", "what", "so", "up", "out", "if", "about", "who", "get",
    "which", "go", "me", "when", "make", "can", "like", "time", "no",
    "just", "him", "know", "take", "people", "into", "year", "your",
}

# Common Vietnamese SMS / chat informal abbreviations
_ABBREVIATIONS: dict[str, str] = {
    "ko": "không",
    "k": "không",
    "khg": "không",
    "kh": "khách hàng",
    "dc": "được",
    "đc": "được",
    "ng": "người",
    "ngừoi": "người",
    "nguoi": "người",
    "tk": "tài khoản",
    "t/k": "tài khoản",
    "stk": "số tài khoản",
    "ck": "chuyển khoản",
    "sđt": "số điện thoại",
    "sdt": "số điện thoại",
    "bca": "bộ công an",
    "ca": "công an",
    "vks": "viện kiểm sát",
    "cccd": "căn cước công dân",
    "cmnd": "chứng minh nhân dân",
    "nh": "ngân hàng",
    "bhxh": "bảo hiểm xã hội",
    "tg": "thời gian",
    "hnay": "hôm nay",
    "bjo": "bây giờ",
    "nha": "nhé",
}


def normalize_vietnamese_text(text: str) -> str:
    """Normalize Vietnamese text while strictly preserving diacritics.

    Performs:
    1. Unicode normalization (NFC).
    2. Whitespace and punctuation cleanup.
    3. Informal abbreviation expansion on word boundaries.
    """
    if not text:
        return ""

    # 1. Unicode NFC normalization
    norm = unicodedata.normalize("NFC", text)

    # 2. Normalize whitespace
    norm = " ".join(norm.split())

    # 3. Expand abbreviations on whole words
    words = norm.split(" ")
    expanded_words = []
    for w in words:
        clean_w = w.lower().strip(".,!?:;\"'()[]{}")
        if clean_w in _ABBREVIATIONS:
            replacement = _ABBREVIATIONS[clean_w]
            # Replace while retaining surrounding punctuation if needed
            w_norm = re.sub(rf"\b{re.escape(clean_w)}\b", replacement, w, flags=re.IGNORECASE)
            expanded_words.append(w_norm)
        else:
            expanded_words.append(w)

    return " ".join(expanded_words)


def tokenize_vietnamese(text: str) -> list[str]:
    """Tokenize Vietnamese text with compound word segmentation.

    Uses PyVi if available; falls back to regex tokenization.
    Compound words are joined with underscores (e.g. 'tài_khoản', 'ngân_hàng').
    """
    normalized = normalize_vietnamese_text(text)
    if not normalized:
        return []

    try:
        from pyvi import ViTokenizer
        segmented = ViTokenizer.tokenize(normalized)
        return segmented.split()
    except Exception as exc:
        logger.debug("PyVi tokenization fallback: %s", exc)
        return normalized.split()


# Alias for backward and forward compatibility
segment_vietnamese_words = tokenize_vietnamese


def is_vietnamese_text(text: str) -> bool:
    """Check if text contains Vietnamese diacritics or characteristic words."""
    if not text:
        return False
    if _VIETNAMESE_DIACRITICS_RE.search(text):
        return True
    tokens = set(re.findall(r"\b\w+\b", text.lower()))
    vi_match = len(tokens.intersection(_VIETNAMESE_COMMON_WORDS))
    en_match = len(tokens.intersection(_ENGLISH_COMMON_WORDS))
    return vi_match > en_match


def detect_language(text: str) -> Tuple[str, float]:
    """Detect language of a text segment ('vi' or 'en') with a confidence score.

    Returns
    -------
    tuple[str, float]
        Detected language code ("vi" or "en") and confidence in [0.5, 1.0].
        If code-switched or uncertain, returns best estimate with lower confidence.
    """
    if not text or not text.strip():
        return "en", 0.5  # default backward-compatible fallback

    norm = unicodedata.normalize("NFC", text.lower())

    # Strong Vietnamese signal: presence of Vietnamese diacritics
    vi_diacritic_matches = len(_VIETNAMESE_DIACRITICS_RE.findall(norm))
    words = set(re.findall(r"\b\w+\b", norm))

    vi_word_hits = len(words.intersection(_VIETNAMESE_COMMON_WORDS))
    en_word_hits = len(words.intersection(_ENGLISH_COMMON_WORDS))

    if vi_diacritic_matches > 0:
        confidence = min(0.99, 0.70 + 0.05 * vi_diacritic_matches)
        return "vi", confidence

    if vi_word_hits > en_word_hits:
        confidence = min(0.95, 0.60 + 0.1 * (vi_word_hits - en_word_hits))
        return "vi", confidence
    elif en_word_hits > vi_word_hits:
        confidence = min(0.95, 0.60 + 0.1 * (en_word_hits - vi_word_hits))
        return "en", confidence

    # Default fallback
    return "en", 0.5


class VietnamesePreprocessor:
    """Stateful or configured preprocessor for Vietnamese text."""

    def __init__(self, use_segmentation: bool = True) -> None:
        self.use_segmentation = use_segmentation

    def process(self, text: str) -> str:
        """Normalize and optionally segment text."""
        norm = normalize_vietnamese_text(text)
        if self.use_segmentation:
            tokens = tokenize_vietnamese(norm)
            return " ".join(tokens)
        return norm
