"""Handcrafted feature extraction for fraud detection (Bilingual EN/VI).

Extracts 18 linguistic and structural features from a single sentence
of transcript text, supporting both English and Vietnamese scam patterns.
"""

from __future__ import annotations

import re
from typing import Any

from sentinel_edge.nlp.vietnamese import is_vietnamese_text, normalize_vietnamese_text


# ---------------------------------------------------------------------------
# Word lists for categorical counting - English
# ---------------------------------------------------------------------------

_URGENCY_WORDS_EN: list[str] = [
    "urgent", "immediately", "now", "act", "deadline", "expire",
    "hurry", "quickly", "asap", "right away", "limited time", "last chance",
]

_ACTION_WORDS_EN: list[str] = [
    "click", "verify", "confirm", "validate", "login", "update",
    "provide", "submit", "enter", "activate", "download", "install",
]

_FINANCIAL_WORDS_EN: list[str] = [
    "bank", "account", "credit", "payment", "wire", "transfer",
    "routing", "deposit", "withdrawal", "balance", "transaction", "invoice",
]

_IMPERSONATION_WORDS_EN: list[str] = [
    "irs", "fbi", "ssa", "microsoft", "apple", "amazon",
    "google", "police", "government", "federal", "agent", "department",
    "officer",
]

# Backward compatibility alias
_URGENCY_WORDS = _URGENCY_WORDS_EN
_ACTION_WORDS = _ACTION_WORDS_EN
_FINANCIAL_WORDS = _FINANCIAL_WORDS_EN
_IMPERSONATION_WORDS = _IMPERSONATION_WORDS_EN


# ---------------------------------------------------------------------------
# Word lists for categorical counting - Vietnamese
# ---------------------------------------------------------------------------

_URGENCY_WORDS_VI: list[str] = [
    "khẩn cấp", "ngay lập tức", "ngay bây giờ", "hạn chót", "hết hạn",
    "trong ngày", "gấp", "nhanh lên", "chậm trễ", "lập tức", "nhanh chóng",
    "ngay tức thì", "trước 17h", "trước 12h", "ngay hôm nay", "ngay trong ngày",
    "chỉ trong hôm nay",
]

_ACTION_WORDS_VI: list[str] = [
    "nhấp", "bấm", "xác minh", "xác nhận", "cung cấp", "chuyển", "gửi mã",
    "đăng nhập", "cài đặt", "tải về", "đọc mã", "nhập", "nộp", "kê khai",
    "liên hệ", "chuyển khoản", "thanh toán", "cập nhật", "nộp tiền",
]

_FINANCIAL_WORDS_VI: list[str] = [
    "ngân hàng", "tài khoản", "tiền", "chuyển khoản", "thẻ", "số dư",
    "giao dịch", "kho bạc", "tiền mặt", "nạp tiền", "thanh toán", "khoản vay",
    "tín dụng", "sổ tiết kiệm", "tiền gửi", "chuyển tiền", "ký quỹ",
]

_IMPERSONATION_WORDS_VI: list[str] = [
    "công an", "viện kiểm sát", "tòa án", "cục thuế", "bộ công an", "cán bộ",
    "điều tra viên", "bưu điện", "bảo hiểm", "cảnh sát", "chi cục thuế",
    "thanh tra", "hải quan", "tổng cục thuế", "cơ quan điều tra",
]


# ---------------------------------------------------------------------------
# Pre-compiled regex patterns - English
# ---------------------------------------------------------------------------

_URL_PATTERN = re.compile(
    r"https?://[^\s]+|www\.[^\s]+", re.IGNORECASE
)

_SHORTENED_URL_PATTERN = re.compile(
    r"(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|ow\.ly|is\.gd|buff\.ly"
    r"|rebrand\.ly|cutt\.ly|shorturl\.at)[/\s]?",
    re.IGNORECASE,
)

_VERIFY_PATTERN_EN = re.compile(r"\b(?:verify|confirm|validate)\b", re.IGNORECASE)
_THREAT_PATTERN_EN = re.compile(
    r"\b(?:arrest|suspend|terminate|cancel|lock|seize|revoke|prosecute)",
    re.IGNORECASE,
)
_PRIZE_PATTERN_EN = re.compile(
    r"\b(?:won|winner|prize|congratulations|selected|lucky|reward)\b",
    re.IGNORECASE,
)
_ACCOUNT_REF_PATTERN_EN = re.compile(
    r"\b(?:account|password|pin|ssn|social\s+security|credentials)\b",
    re.IGNORECASE,
)
_PHONE_NUMBER_PATTERN_EN = re.compile(
    r"(?:\+?1[-.\s]?)?"              # optional country code
    r"(?:\(?\d{3}\)?[-.\s]?)"        # area code
    r"\d{3}[-.\s]?\d{4}"             # subscriber number
)

# Backward compatibility aliases
_VERIFY_PATTERN = _VERIFY_PATTERN_EN
_THREAT_PATTERN = _THREAT_PATTERN_EN
_PRIZE_PATTERN = _PRIZE_PATTERN_EN
_ACCOUNT_REF_PATTERN = _ACCOUNT_REF_PATTERN_EN
_PHONE_NUMBER_PATTERN = _PHONE_NUMBER_PATTERN_EN


# ---------------------------------------------------------------------------
# Pre-compiled regex patterns - Vietnamese
# ---------------------------------------------------------------------------

_VERIFY_PATTERN_VI = re.compile(
    r"(?:xác minh|xác nhận|kiểm tra|đối chiếu|xác thực|kê khai)",
    re.IGNORECASE,
)
_THREAT_PATTERN_VI = re.compile(
    r"(?:bắt giữ|khởi tố|phạt tù|niêm phong|phong tỏa|tịch thu|truy nã|cưỡng chế|khóa sim|khóa tài khoản|tạm giam|hầu tòa|phạt tiền)",
    re.IGNORECASE,
)
_PRIZE_PATTERN_VI = re.compile(
    r"(?:trúng thưởng|quà tặng|may mắn|tri ân|giải thưởng|nhận thưởng|phần thưởng|chúc mừng bạn)",
    re.IGNORECASE,
)
_ACCOUNT_REF_PATTERN_VI = re.compile(
    r"(?:tài khoản|mật khẩu|mã otp|cccd|cmnd|số thẻ|mã pin|thông tin cá nhân|smart otp|căn cước)",
    re.IGNORECASE,
)
_PHONE_NUMBER_PATTERN_VI = re.compile(
    r"(?:\+?84|0)(?:3[2-9]|5[689]|7[06-9]|8[1-9]|9[0-9])\d{7}\b"
)
_CURRENCY_PATTERN_VI = re.compile(
    r"(?:₫|vnđ|vnd|đồng|\$|triệu\s+đồng|tỷ\s+đồng)",
    re.IGNORECASE,
)


# ---------------------------------------------------------------------------
# Helper: count occurrences of words/phrases in text
# ---------------------------------------------------------------------------

def _count_word_occurrences(text_lower: str, word_list: list[str]) -> int:
    """Count how many times any word in *word_list* appears in *text_lower*."""
    count = 0
    for word in word_list:
        if " " in word:
            count += text_lower.count(word)
        else:
            count += len(re.findall(rf"(?<!\w){re.escape(word)}(?!\w)", text_lower))
    return count


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def extract_handcrafted_features(
    text: str,
    language: str = "auto",
) -> dict[str, float]:
    """Extract all 18 handcrafted features from a single sentence.

    Supports English and Vietnamese with automatic language detection or
    explicit language specification.

    Parameters
    ----------
    text : str
        A single sentence (or short text segment) from a transcript.
    language : str
        Target language ('en', 'vi', or 'auto').

    Returns
    -------
    dict[str, float]
        Dictionary mapping feature names to their numeric values.
        Binary features are represented as 0.0 or 1.0.
    """
    if language == "auto":
        is_vi = is_vietnamese_text(text)
    elif language == "vi":
        is_vi = True
    else:
        is_vi = False

    text_lower = text.lower()

    if not is_vi:
        # Standard English extraction (100% backward compatible)
        urgency_count = _count_word_occurrences(text_lower, _URGENCY_WORDS_EN)
        action_count = _count_word_occurrences(text_lower, _ACTION_WORDS_EN)
        financial_count = _count_word_occurrences(text_lower, _FINANCIAL_WORDS_EN)
        impersonation_count = _count_word_occurrences(text_lower, _IMPERSONATION_WORDS_EN)

        urls_found = _URL_PATTERN.findall(text)
        has_url = 1.0 if urls_found else 0.0
        has_shortened_url = 1.0 if _SHORTENED_URL_PATTERN.search(text_lower) else 0.0
        has_verify_pattern = 1.0 if _VERIFY_PATTERN_EN.search(text) else 0.0
        has_threat = 1.0 if _THREAT_PATTERN_EN.search(text) else 0.0
        has_prize = 1.0 if _PRIZE_PATTERN_EN.search(text) else 0.0
        has_account_ref = 1.0 if _ACCOUNT_REF_PATTERN_EN.search(text) else 0.0
        dollar_sign = 1.0 if "$" in text else 0.0
        has_phone_number = 1.0 if _PHONE_NUMBER_PATTERN_EN.search(text) else 0.0
    else:
        # Vietnamese extraction (with fallback for English loanwords/code-switching)
        norm_text = normalize_vietnamese_text(text)
        norm_lower = norm_text.lower()

        urgency_count = _count_word_occurrences(norm_lower, _URGENCY_WORDS_VI) + _count_word_occurrences(norm_lower, _URGENCY_WORDS_EN)
        action_count = _count_word_occurrences(norm_lower, _ACTION_WORDS_VI) + _count_word_occurrences(norm_lower, _ACTION_WORDS_EN)
        financial_count = _count_word_occurrences(norm_lower, _FINANCIAL_WORDS_VI) + _count_word_occurrences(norm_lower, _FINANCIAL_WORDS_EN)
        impersonation_count = _count_word_occurrences(norm_lower, _IMPERSONATION_WORDS_VI) + _count_word_occurrences(norm_lower, _IMPERSONATION_WORDS_EN)

        urls_found = _URL_PATTERN.findall(text)
        has_url = 1.0 if urls_found else 0.0
        has_shortened_url = 1.0 if _SHORTENED_URL_PATTERN.search(norm_lower) else 0.0
        has_verify_pattern = 1.0 if (_VERIFY_PATTERN_VI.search(norm_text) or _VERIFY_PATTERN_EN.search(norm_text)) else 0.0
        has_threat = 1.0 if (_THREAT_PATTERN_VI.search(norm_text) or _THREAT_PATTERN_EN.search(norm_text)) else 0.0
        has_prize = 1.0 if (_PRIZE_PATTERN_VI.search(norm_text) or _PRIZE_PATTERN_EN.search(norm_text)) else 0.0
        has_account_ref = 1.0 if (_ACCOUNT_REF_PATTERN_VI.search(norm_text) or _ACCOUNT_REF_PATTERN_EN.search(norm_text)) else 0.0
        dollar_sign = 1.0 if ("$" in text or _CURRENCY_PATTERN_VI.search(text)) else 0.0
        has_phone_number = 1.0 if (_PHONE_NUMBER_PATTERN_VI.search(text) or _PHONE_NUMBER_PATTERN_EN.search(text)) else 0.0

    # --- Structural / statistical features (language-agnostic) ---
    char_count = len(text)
    words = text.split()
    word_count = len(words)
    avg_word_len = (
        sum(len(w) for w in words) / word_count if word_count > 0 else 0.0
    )
    url_count = len(urls_found)
    exclamation_count = text.count("!")

    alpha_chars = [c for c in text if c.isalpha()]
    caps_ratio = (
        sum(1 for c in alpha_chars if c.isupper()) / len(alpha_chars)
        if alpha_chars
        else 0.0
    )

    return {
        "urgency_count": float(urgency_count),
        "action_count": float(action_count),
        "financial_count": float(financial_count),
        "impersonation_count": float(impersonation_count),
        "has_url": has_url,
        "has_shortened_url": has_shortened_url,
        "has_verify_pattern": has_verify_pattern,
        "has_threat": has_threat,
        "has_prize": has_prize,
        "has_account_ref": has_account_ref,
        "dollar_sign": dollar_sign,
        "has_phone_number": has_phone_number,
        "char_count": float(char_count),
        "word_count": float(word_count),
        "avg_word_len": avg_word_len,
        "url_count": float(url_count),
        "exclamation_count": float(exclamation_count),
        "caps_ratio": caps_ratio,
    }
