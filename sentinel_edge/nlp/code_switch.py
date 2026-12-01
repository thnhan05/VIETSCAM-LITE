"""Code-switching analyzer for multilingual fraud detection.

Identifies:
- Matrix language vs embedded language in mixed-language text
- Sub-sentential switch points (e.g. English loanwords in Vietnamese/Chinese)
- Cross-lingual coercion patterns (e.g. English technical authority + Vietnamese financial demand)
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import List, Tuple

from .language_id import LanguageIdentifier, _CJK_RE, _STOPWORDS_EN, _STOPWORDS_VI

# High-risk technical, banking, and scam-related loanwords commonly used in code-switched fraud
_HIGH_RISK_LOANWORDS_EN = {
    "account", "bank", "otp", "verify", "verification", "security",
    "password", "pass", "login", "link", "click", "app", "apk", "lock",
    "block", "suspend", "suspended", "confirm", "code", "pin", "cvv",
    "id", "transfer", "bonus", "vip", "telegram", "zalo", "support",
    "admin", "police", "customs", "tax", "fund", "forex", "crypto"
}

_HIGH_RISK_LOANWORDS_VI = {
    "chuyển tiền", "khoá thẻ", "xác minh", "công an", "bộ công an",
    "mã otp", "nạp tiền", "tiền cọc", "phí vận chuyển", "rửa tiền"
}


@dataclass
class CodeSwitchSpan:
    """A contiguous token span in an embedded language."""

    text: str
    language: str
    start_char: int
    end_char: int
    is_high_risk: bool = False


@dataclass
class CodeSwitchResult:
    """Detailed analysis of code-switching phenomena in a message."""

    is_code_switched: bool
    matrix_language: str
    embedded_languages: List[str]
    code_switch_ratio: float
    spans: List[CodeSwitchSpan] = field(default_factory=list)
    risk_amplified: bool = False

    @property
    def high_risk_loanwords(self) -> List[str]:
        """List of words tagged as high risk loanwords."""
        return [s.text for s in self.spans if s.is_high_risk]


class CodeSwitchAnalyzer:
    """Analyzes intra-sentential and inter-sentential code-switching."""

    def __init__(self) -> None:
        self.lid = LanguageIdentifier()

    def analyze(self, text: str) -> CodeSwitchResult:
        """Examine text for language boundary switches and loanword injections.

        Parameters
        ----------
        text : str
            Input utterance or message.

        Returns
        -------
        CodeSwitchResult
            Details on whether code-switching occurred, matrix language, and switch spans.
        """
        cleaned = text.strip()
        if not cleaned:
            return CodeSwitchResult(
                is_code_switched=False,
                matrix_language="en",
                embedded_languages=[],
                code_switch_ratio=0.0,
                spans=[],
                risk_amplified=False,
            )

        lid_res = self.lid.identify(cleaned)
        matrix_lang = lid_res.primary_language

        tokens = re.finditer(r"\b[\w@\$!+-]+\b", cleaned)
        spans: List[CodeSwitchSpan] = []
        embedded_set: set[str] = set()

        total_tokens = 0
        switched_tokens = 0

        for match in tokens:
            total_tokens += 1
            tok_text = match.group(0)
            tok_lower = tok_text.lower()
            start, end = match.start(), match.end()

            # Analyze token language relative to matrix language
            tok_lang = self._infer_token_language(tok_lower, matrix_lang)
            if tok_lang and tok_lang != matrix_lang:
                switched_tokens += 1
                embedded_set.add(tok_lang)
                is_risk = tok_lower in _HIGH_RISK_LOANWORDS_EN or tok_lower in _HIGH_RISK_LOANWORDS_VI
                spans.append(
                    CodeSwitchSpan(
                        text=tok_text,
                        language=tok_lang,
                        start_char=start,
                        end_char=end,
                        is_high_risk=is_risk,
                    )
                )

        switch_ratio = switched_tokens / max(total_tokens, 1)
        is_switched = bool(spans) and (switch_ratio > 0.05 or any(s.is_high_risk for s in spans))
        risk_amp = any(s.is_high_risk for s in spans)

        return CodeSwitchResult(
            is_code_switched=is_switched,
            matrix_language=matrix_lang,
            embedded_languages=sorted(embedded_set),
            code_switch_ratio=round(switch_ratio, 4),
            spans=spans,
            risk_amplified=risk_amp,
        )

    def _infer_token_language(self, token: str, matrix_lang: str) -> str | None:
        """Infer language of an individual token."""
        if _CJK_RE.search(token):
            return "zh"

        if matrix_lang == "vi":
            if token in _HIGH_RISK_LOANWORDS_EN or token in _STOPWORDS_EN:
                return "en"
        elif matrix_lang == "en":
            if token in _HIGH_RISK_LOANWORDS_VI or token in _STOPWORDS_VI:
                return "vi"
        elif matrix_lang == "zh":
            if re.match(r"^[A-Za-z]+$", token):
                return "en"

        return None
