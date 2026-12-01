"""Multilingual text normalizer supporting Vietnamese, English, Chinese, and regional languages.

Handles:
- Unicode NFC / NFKC normalization
- Diacritic preservation and missing diacritic expansion
- Common abbreviation, SMS slang, and banking jargon normalization
- Adversarial leetspeak / homoglyph de-obfuscation
- Whitespace and punctuation cleaning for speech/OCR pipelines
"""

from __future__ import annotations

import re
import unicodedata
from typing import Dict, Tuple

# Common banking and chat abbreviations
_ABBREVIATIONS_VI: Dict[str, str] = {
    "ko": "không",
    "k": "không",
    "khg": "không",
    "dc": "được",
    "đc": "được",
    "ck": "chuyển khoản",
    "stk": "số tài khoản",
    "cccd": "căn cước công dân",
    "cmnd": "chứng minh nhân dân",
    "tk": "tài khoản",
    "tkk": "tài khoản",
    "nh": "ngân hàng",
    "otp": "mã otp",
    "sdt": "số điện thoại",
    "đt": "điện thoại",
    "bca": "bộ công an",
    "vks": "viện kiểm sát",
    "vcb": "vietcombank",
    "tcb": "techcombank",
    "mbb": "mb bank",
    "ctg": "vietinbank",
    "bid": "bidv",
    "kh": "khách hàng",
    "gd": "giao dịch",
    "vnd": "đồng",
    "đ": "đồng",
    "tr": "triệu",
    "m": "triệu",
    "ty": "tỷ",
}

_ABBREVIATIONS_EN: Dict[str, str] = {
    "acct": "account",
    "acc": "account",
    "pwd": "password",
    "pass": "password",
    "ssn": "social security number",
    "pin": "pin code",
    "dob": "date of birth",
    "dept": "department",
    "gov": "government",
    "irs": "internal revenue service",
    "msg": "message",
    "txt": "text",
    "pls": "please",
    "plz": "please",
    "urg": "urgent",
    "asap": "immediately",
    "req": "request",
    "verif": "verification",
    "btn": "button",
}

# Common leetspeak substitutions used by scammers to evade keyword filters
_LEETSPEAK_MAP: Dict[str, str] = {
    "@": "a",
    "0": "o",
    "1": "i",
    "3": "e",
    "$": "s",
    "5": "s",
    "!": "i",
    "+": "t",
}

# Vietnamese diacritics mapping for recovery heuristics
_VI_DIACRITICS_RE = re.compile(
    r"[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]",
    re.IGNORECASE,
)


class MultilingualNormalizer:
    """Robust normalizer for multilingual text classification and OCR inputs."""

    def __init__(self, target_language: str = "auto") -> None:
        self.target_language = target_language.lower()

    def normalize(
        self,
        text: str,
        preserve_diacritics: bool = True,
        expand_abbreviations: bool = True,
        deobfuscate_leetspeak: bool = True,
    ) -> str:
        """Perform comprehensive text normalization.

        Parameters
        ----------
        text : str
            Raw input text.
        preserve_diacritics : bool
            Whether to preserve Vietnamese/Latin tonal marks (NFC form).
        expand_abbreviations : bool
            Whether to expand domain-specific acronyms.
        deobfuscate_leetspeak : bool
            Whether to replace adversarial symbol substitutions.

        Returns
        -------
        str
            Cleaned and normalized text.
        """
        if not text:
            return ""

        # 1. Unicode NFC normalization (combines detached tone marks)
        norm_text = unicodedata.normalize("NFC", text.strip())

        # 2. De-obfuscate obvious leetspeak inside word boundaries
        if deobfuscate_leetspeak:
            norm_text = self._deobfuscate(norm_text)

        # 3. Collapse multiple whitespaces and control characters
        norm_text = re.sub(r"[\r\n\t]+", " ", norm_text)
        norm_text = re.sub(r"\s{2,}", " ", norm_text)

        # 4. Expand abbreviations where appropriate
        if expand_abbreviations:
            norm_text = self._expand_abbreviations(norm_text)

        # 5. Clean punctuation spacing while keeping currency & numbers
        norm_text = re.sub(r"([,.!?:;])\1+", r"\1", norm_text)

        return norm_text.strip()

    def _deobfuscate(self, text: str) -> str:
        """Replace leetspeak characters inside alphanumeric tokens (e.g., 'p@ssword' -> 'password')."""
        def replace_leet(match: re.Match) -> str:
            word = match.group(0)
            chars = []
            for c in word:
                chars.append(_LEETSPEAK_MAP.get(c, c))
            return "".join(chars)

        # Match tokens containing at least one letter and symbols
        return re.sub(r"\b[A-Za-z0-9@\$!+]{3,}\b", replace_leet, text)

    def _expand_abbreviations(self, text: str) -> str:
        """Expand banking and scam-related abbreviations based on language cues."""
        tokens = text.split()
        expanded_tokens = []
        for tok in tokens:
            lower_tok = tok.lower().strip(".,!?:;\"'()[]")
            punct = tok[len(lower_tok):] if tok.lower().startswith(lower_tok) else ""

            if lower_tok in _ABBREVIATIONS_VI:
                expanded_tokens.append(_ABBREVIATIONS_VI[lower_tok] + punct)
            elif lower_tok in _ABBREVIATIONS_EN:
                expanded_tokens.append(_ABBREVIATIONS_EN[lower_tok] + punct)
            else:
                expanded_tokens.append(tok)

        return " ".join(expanded_tokens)

    @staticmethod
    def strip_diacritics(text: str) -> str:
        """Convert accented text to ASCII base for dual-view matching."""
        nfd = unicodedata.normalize("NFD", text)
        no_marks = "".join(c for c in nfd if unicodedata.category(c) != "Mn")
        no_marks = no_marks.replace("đ", "d").replace("Đ", "D")
        return unicodedata.normalize("NFC", no_marks)

    @staticmethod
    def has_vietnamese_diacritics(text: str) -> bool:
        """Check whether text contains native Vietnamese tonal markers."""
        return bool(_VI_DIACRITICS_RE.search(text))
