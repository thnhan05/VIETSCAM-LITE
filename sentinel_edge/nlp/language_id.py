"""High-performance multilingual language identifier.

Supports zero-dependency CPU language identification for 9 target languages:
- Vietnamese ('vi')
- English ('en')
- Chinese ('zh')
- Thai ('th')
- Indonesian ('id')
- Malay ('ms')
- Japanese ('ja')
- Korean ('ko')

Computes script Unicode character distributions, distinctive syllable patterns,
and functional stopwords to return calibrated confidence scores.
"""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass, field
from typing import List, Tuple

# Unicode script ranges
_CJK_RE = re.compile(r"[\u4e00-\u9fff]")
_HIRAGANA_RE = re.compile(r"[\u3040-\u309f]")
_KATAKANA_RE = re.compile(r"[\u30a0-\u30ff]")
_HANGUL_RE = re.compile(r"[\uac00-\ud7af\u1100-\u11ff]")
_THAI_RE = re.compile(r"[\u0e00-\u0e7f]")

# Vietnamese diacritics
_VI_DIACRITICS = re.compile(
    r"[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]",
    re.IGNORECASE,
)

# Common functional words per language
_STOPWORDS_EN = {"the", "is", "at", "which", "on", "and", "a", "an", "in", "to", "for", "of", "with", "your", "have", "this", "from"}
_STOPWORDS_VI = {"của", "và", "là", "trong", "cho", "để", "với", "các", "những", "này", "khi", "tại", "tài", "khoản", "bị", "được", "ngay"}
_STOPWORDS_ID_MS = {
    "yang", "dan", "di", "ini", "untuk", "dari", "ke", "adalah", "pada", "dengan",
    "saya", "kamu", "tidak", "ada", "anda", "telah", "rekening", "segera", "hubungi",
    "layanan", "pelanggan", "bisa", "akan", "sudah", "kami", "oleh", "atau", "juga",
    "pesan", "nomor", "diblokir"
}


@dataclass
class LanguageIDResult:
    """Detailed output from language identification."""

    primary_language: str
    confidence: float
    detected_languages: List[str] = field(default_factory=list)
    script_ratios: dict[str, float] = field(default_factory=dict)
    is_code_switched: bool = False


class LanguageIdentifier:
    """Fast, accurate language identification for multilingual scam screening."""

    def __init__(self, default_language: str = "en") -> None:
        self.default_language = default_language

    def identify(self, text: str) -> LanguageIDResult:
        """Identify language and detect potential code-switching.

        Parameters
        ----------
        text : str
            Input sentence or message.

        Returns
        -------
        LanguageIDResult
            Classification details including primary language and detected set.
        """
        cleaned = text.strip()
        if not cleaned:
            return LanguageIDResult(
                primary_language=self.default_language,
                confidence=0.5,
                detected_languages=[self.default_language],
                script_ratios={},
                is_code_switched=False,
            )

        total_chars = max(len(re.findall(r"\w", cleaned)), 1)
        
        # 1. Non-Latin Script Detection
        thai_count = len(_THAI_RE.findall(cleaned))
        if thai_count / total_chars > 0.15:
            return LanguageIDResult(
                primary_language="th",
                confidence=min(0.7 + (thai_count / total_chars) * 0.3, 0.99),
                detected_languages=["th"],
                script_ratios={"thai": thai_count / total_chars},
                is_code_switched=False,
            )

        hangul_count = len(_HANGUL_RE.findall(cleaned))
        if hangul_count / total_chars > 0.15:
            return LanguageIDResult(
                primary_language="ko",
                confidence=min(0.7 + (hangul_count / total_chars) * 0.3, 0.99),
                detected_languages=["ko"],
                script_ratios={"hangul": hangul_count / total_chars},
                is_code_switched=False,
            )

        jp_count = len(_HIRAGANA_RE.findall(cleaned)) + len(_KATAKANA_RE.findall(cleaned))
        if jp_count / total_chars > 0.10:
            return LanguageIDResult(
                primary_language="ja",
                confidence=min(0.75 + (jp_count / total_chars) * 0.25, 0.99),
                detected_languages=["ja"],
                script_ratios={"japanese_kana": jp_count / total_chars},
                is_code_switched=False,
            )

        cjk_count = len(_CJK_RE.findall(cleaned))
        if cjk_count / total_chars > 0.15:
            detected = ["zh"]
            is_mixed = False
            # Check for English/Vietnamese loanwords inside Chinese text
            latin_words = re.findall(r"\b[A-Za-z]{3,}\b", cleaned)
            if latin_words:
                detected.append("en")
                is_mixed = True

            return LanguageIDResult(
                primary_language="zh",
                confidence=min(0.7 + (cjk_count / total_chars) * 0.3, 0.99),
                detected_languages=detected,
                script_ratios={"cjk": cjk_count / total_chars},
                is_code_switched=is_mixed,
            )

        # 2. Latin Script Analysis (Vietnamese vs English vs Indonesian/Malay)
        tokens = [t.lower() for t in re.findall(r"\b\w+\b", cleaned)]
        token_set = set(tokens)

        vi_diacritics_count = len(_VI_DIACRITICS.findall(cleaned))
        vi_matches = len(token_set & _STOPWORDS_VI)
        en_matches = len(token_set & _STOPWORDS_EN)
        id_ms_matches = len(token_set & _STOPWORDS_ID_MS)

        # Vietnamese detection
        is_vi = False
        vi_confidence = 0.5
        if vi_diacritics_count > 0:
            is_vi = True
            vi_confidence = min(0.65 + (vi_diacritics_count / max(len(tokens), 1)) * 0.35, 0.99)
        elif vi_matches > en_matches and vi_matches > id_ms_matches:
            is_vi = True
            vi_confidence = 0.70

        # Indonesian/Malay detection
        if not is_vi and id_ms_matches > en_matches and id_ms_matches >= 2:
            return LanguageIDResult(
                primary_language="id",
                confidence=0.82,
                detected_languages=["id"],
                script_ratios={"latin": 1.0},
                is_code_switched=bool(en_matches > 0),
            )

        # Multi-language / Code-switching check
        detected_langs = []
        if is_vi:
            detected_langs.append("vi")
            if en_matches > 0 or any(t in {"bank", "account", "lock", "otp", "verify", "link"} for t in token_set):
                detected_langs.append("en")
            return LanguageIDResult(
                primary_language="vi",
                confidence=vi_confidence,
                detected_languages=detected_langs,
                script_ratios={"latin_vi": 1.0},
                is_code_switched=len(detected_langs) > 1,
            )

        # English (Default for Latin script)
        detected_langs.append("en")
        if vi_matches > 0:
            detected_langs.append("vi")
        en_conf = 0.85 if en_matches > 0 else 0.65

        return LanguageIDResult(
            primary_language="en",
            confidence=en_conf,
            detected_languages=detected_langs,
            script_ratios={"latin": 1.0},
            is_code_switched=len(detected_langs) > 1,
        )


# Global helper instance
_GLOBAL_LID = LanguageIdentifier()


def detect_language(text: str) -> Tuple[str, float]:
    """Convenience helper returning (primary_lang, confidence)."""
    res = _GLOBAL_LID.identify(text)
    return res.primary_language, res.confidence
