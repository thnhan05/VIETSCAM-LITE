"""Social-engineering scam tactic detection taxonomy.

Implements structured tactic classification across 9 core social-engineering tactics
for bilingual (English and Vietnamese) scam call transcripts:
  1. AUTHORITY_IMPERSONATION
  2. URGENCY
  3. THREAT
  4. FEAR_MANIPULATION
  5. FINANCIAL_MANIPULATION
  6. CREDENTIAL_HARVESTING
  7. ISOLATION
  8. REWARD_MANIPULATION
  9. TRUST_EXPLOITATION
"""

from __future__ import annotations

import re
from typing import Dict, List, Set, Tuple

# Pre-compiled multi-language tactic patterns

_TACTIC_PATTERNS: Dict[str, Dict[str, List[re.Pattern]]] = {
    "AUTHORITY_IMPERSONATION": {
        "en": [
            re.compile(r"\b(?:irs|fbi|ssa|police|sheriff|officer|agent|treasury|department of justice|federal court|government)\b", re.IGNORECASE),
            re.compile(r"\b(?:badge number|case number|official investigation|enforcement division)\b", re.IGNORECASE),
        ],
        "vi": [
            re.compile(r"(?:công an|cảnh sát|bộ công an|cục thuế|chi cục thuế|viện kiểm sát|tòa án|cơ quan điều tra|thanh tra|điều tra viên|cán bộ)", re.IGNORECASE),
            re.compile(r"(?:bưu điện|hải quan|tổng đài viễn thông|trung tâm an ninh mạng|bảo hiểm xã hội)", re.IGNORECASE),
        ],
    },
    "URGENCY": {
        "en": [
            re.compile(r"\b(?:urgent|immediately|right now|asap|today|deadline|limited time|last chance|hurry|expire)\b", re.IGNORECASE),
            re.compile(r"\b(?:within (?:24|12|1|one|two) hours?|before end of business|do not delay)\b", re.IGNORECASE),
        ],
        "vi": [
            re.compile(r"(?:khẩn cấp|ngay lập tức|ngay bây giờ|ngay hôm nay|gấp|hạn chót|hết hạn|nhanh chóng|chậm trễ|lập tức)", re.IGNORECASE),
            re.compile(r"(?:trong ngày|ngay trong ngày|chỉ trong hôm nay|trong vòng \d+ (?:giờ|phút)|trước \d+ (?:giờ|phút)|càng sớm càng tốt)", re.IGNORECASE),
        ],
    },
    "THREAT": {
        "en": [
            re.compile(r"\b(?:arrest|jail|prison|prosecut(?:e|ion)|lawsuit|warrant|seiz(?:e|ure)|fine|penalty|terminate)\b", re.IGNORECASE),
            re.compile(r"\b(?:have you arrested|dispatch officers|freeze all assets|permanent revocation)\b", re.IGNORECASE),
        ],
        "vi": [
            re.compile(r"(?:bắt giữ|phạt tù|khởi tố|lệnh bắt|truy nã|hầu tòa|tạm giam|niêm phong|tịch thu)", re.IGNORECASE),
            re.compile(r"(?:phong tỏa tài khoản|cưỡng chế|phạt tiền|chịu trách nhiệm hình sự|cắt thuê bao)", re.IGNORECASE),
        ],
    },
    "FEAR_MANIPULATION": {
        "en": [
            re.compile(r"\b(?:compromised|hacked|illegal activity|fraudulent transaction|money laundering|drug trafficking|identity stolen)\b", re.IGNORECASE),
        ],
        "vi": [
            re.compile(r"(?:rửa tiền|buôn ma túy|tội phạm|lừa đảo xuyên quốc gia|chiếm đoạt tài sản|liên quan đường dây)", re.IGNORECASE),
            re.compile(r"(?:tài khoản bị xâm nhập|dữ liệu bị rò rỉ|bị lộ thông tin|nguy hiểm đến tài sản)", re.IGNORECASE),
        ],
    },
    "FINANCIAL_MANIPULATION": {
        "en": [
            re.compile(r"\b(?:wire transfer|gift cards?|bitcoin|atm|zelle|venmo|cashapp|money order|western union|deposit)\b", re.IGNORECASE),
            re.compile(r"\b(?:unpaid balance|outstanding balance|settle the debt|temporary safe account)\b", re.IGNORECASE),
        ],
        "vi": [
            re.compile(r"(?:chuyển khoản|chuyển tiền|chuyển ngay|chuyển \d+|nộp tiền|ký quỹ|tạm ứng|nộp phạt|phí bảo hiểm|phí vận chuyển|tiền cọc)", re.IGNORECASE),
            re.compile(r"(?:tài khoản an toàn|tài khoản tạm giữ|tài khoản thanh tra|tài khoản xác minh|nạp cọc|mua thẻ cào)", re.IGNORECASE),
        ],
    },
    "CREDENTIAL_HARVESTING": {
        "en": [
            re.compile(r"\b(?:social security|ssn|password|pin|otp|verification code|credit card number|routing number|cvv)\b", re.IGNORECASE),
            re.compile(r"\b(?:read me the code|enter your credentials|confirm your pin)\b", re.IGNORECASE),
            re.compile(r"\b(?:verify(?:ing)?\s+(?:your\s+)?account|click\s+(?:the\s+)?link|unlock\s+(?:your\s+)?account|confirm\s+(?:your\s+)?account)\b", re.IGNORECASE),
        ],
        "vi": [
            re.compile(r"(?:mã otp|mật khẩu|mã pin|số thẻ|số cccd|căn cước công dân|chứng minh nhân dân|mã smart otp)", re.IGNORECASE),
            re.compile(r"(?:tên đăng nhập|mã xác thực|mã xác nhận|cung cấp thông tin tài khoản|đọc mã)", re.IGNORECASE),
        ],
    },
    "ISOLATION": {
        "en": [
            re.compile(r"\b(?:do not (?:hang up|tell anyone|discuss|contact)|stay on the line|confidential federal matter|keep this private)\b", re.IGNORECASE),
        ],
        "vi": [
            re.compile(r"(?:không được cúp máy|giữ máy|tuyệt đối không (?:được )?tiết lộ|bí mật điều tra|không nói cho ai)", re.IGNORECASE),
            re.compile(r"(?:vào phòng riêng|chỗ không có người|tắt loa ngoài|bảo mật cuộc gọi)", re.IGNORECASE),
        ],
    },
    "REWARD_MANIPULATION": {
        "en": [
            re.compile(r"\b(?:won|winner|lottery|jackpot|prize|free gift|congratulations|reward|lucky draw|selected)\b", re.IGNORECASE),
            re.compile(r"\b(?:guaranteed return|high profit|passive income|daily earning)\b", re.IGNORECASE),
        ],
        "vi": [
            re.compile(r"(?:trúng thưởng|quà tặng|tri ân khách hàng|may mắn|giải đặc biệt|chúc mừng bạn đã trúng|nhận thưởng)", re.IGNORECASE),
            re.compile(r"(?:hoa hồng cao|việc nhẹ lương cao|lợi nhuận \d+%|kiếm tiền tại nhà|nhận xe máy|nhận điện thoại)", re.IGNORECASE),
        ],
    },
    "TRUST_EXPLOITATION": {
        "en": [
            re.compile(r"\b(?:calling to protect you|help you secure|fraud prevention|authorized agent|trusted partner)\b", re.IGNORECASE),
        ],
        "vi": [
            re.compile(r"(?:bảo vệ tài khoản|hỗ trợ thu hồi tiền|bộ phận chăm sóc khách hàng|cán bộ hỗ trợ|giúp đỡ giải quyết)", re.IGNORECASE),
            re.compile(r"(?:chuyên viên tư vấn|cộng tác viên chính thức|nâng cấp dịch vụ|miễn phí hỗ trợ)", re.IGNORECASE),
        ],
    },
}


class ScamTacticDetector:
    """Detects social-engineering tactics from transcript text."""

    def __init__(self) -> None:
        pass

    def detect(self, text: str, language: str = "auto") -> List[str]:
        """Detect which scam tactics are present in the text.

        Parameters
        ----------
        text : str
            Sentence or transcript snippet.
        language : str
            Language hint ('en', 'vi', or 'auto').

        Returns
        -------
        list[str]
            List of detected tactic codes.
        """
        if not text:
            return []

        matched_tactics: List[str] = []
        is_vi = language == "vi" or (language == "auto" and any(
            c in "àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ"
            for c in text.lower()
        ))

        # Check each tactic
        for tactic, lang_patterns in _TACTIC_PATTERNS.items():
            hit = False
            # Always check relevant patterns
            if is_vi:
                patterns_to_check = lang_patterns.get("vi", []) + lang_patterns.get("en", [])
            else:
                patterns_to_check = lang_patterns.get("en", []) + lang_patterns.get("vi", [])

            for pat in patterns_to_check:
                if pat.search(text):
                    hit = True
                    break

            if hit:
                matched_tactics.append(tactic)

        return matched_tactics

    def score_tactics(self, text: str, language: str = "auto") -> Dict[str, float]:
        """Return dictionary mapping all 9 tactics to binary 0.0 or 1.0."""
        detected = set(self.detect(text, language=language))
        return {tactic: (1.0 if tactic in detected else 0.0) for tactic in _TACTIC_PATTERNS}
