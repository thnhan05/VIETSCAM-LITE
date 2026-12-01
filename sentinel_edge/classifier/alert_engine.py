"""Alert engine -- threshold logic, social-engineering tactics, and bilingual reasons.

Translates a smoothed EMA fraud score, underlying handcrafted features,
and detected social-engineering tactics into an ``AlertDecision`` that the
UI layer can act on.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from typing import Any, List


class RiskLevel(str, Enum):
    """Discrete risk tiers displayed to the end-user."""

    SAFE = "safe"
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


@dataclass
class AlertDecision:
    """Immutable decision produced by :class:`AlertEngine.evaluate`.

    Attributes
    ----------
    should_alert : bool
        Whether the UI should display an active warning overlay.
    risk_level : RiskLevel
        Categorical risk tier.
    score : float
        The smoothed EMA score that drove the decision.
    reasons : list[str]
        Human-readable explanations derived from features and tactics.
    tactics : list[str]
        Detected social-engineering tactic codes.
    language : str
        Active language used for thresholding and explanations.
    """

    should_alert: bool
    risk_level: RiskLevel
    score: float
    reasons: list[str] = field(default_factory=list)
    tactics: list[str] = field(default_factory=list)
    language: str = "en"


class AlertEngine:
    """Stateless evaluator that maps scores + features to alert decisions.

    Supports language-specific risk calibration for English and Vietnamese.

    Parameters
    ----------
    red_threshold : float
        EMA score at or above which a CRITICAL alert is issued in English (default 0.75).
    amber_threshold : float
        EMA score at or above which a HIGH caution is issued in English (default 0.50).
    red_threshold_vi : float
        EMA score at or above which a CRITICAL alert is issued in Vietnamese (default 0.72).
    amber_threshold_vi : float
        EMA score at or above which a HIGH caution is issued in Vietnamese (default 0.48).
    """

    def __init__(
        self,
        red_threshold: float = 0.75,
        amber_threshold: float = 0.50,
        red_threshold_vi: float = 0.72,
        amber_threshold_vi: float = 0.48,
    ) -> None:
        if not (0.0 < amber_threshold < red_threshold <= 1.0):
            raise ValueError(
                "Thresholds must satisfy 0 < amber < red <= 1.0, "
                f"got amber={amber_threshold}, red={red_threshold}"
            )
        if not (0.0 < amber_threshold_vi < red_threshold_vi <= 1.0):
            raise ValueError(
                "Vietnamese thresholds must satisfy 0 < amber < red <= 1.0, "
                f"got amber={amber_threshold_vi}, red={red_threshold_vi}"
            )
        self.red_threshold = red_threshold
        self.amber_threshold = amber_threshold
        self.red_threshold_vi = red_threshold_vi
        self.amber_threshold_vi = amber_threshold_vi

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def evaluate(
        self,
        ema_score: float,
        features: dict[str, float],
        language: str = "en",
        tactics: list[str] | None = None,
    ) -> AlertDecision:
        """Produce an alert decision from current EMA score and features.

        Parameters
        ----------
        ema_score : float
            Smoothed fraud score from ``ScoreAccumulator``.
        features : dict[str, float]
            Handcrafted feature dict (18 keys).
        language : str
            Language code ('en' or 'vi').
        tactics : list[str] | None
            Detected social engineering tactic tags.

        Returns
        -------
        AlertDecision
        """
        risk_level = self._classify_risk(ema_score, language=language, tactics=tactics)
        reasons = self._generate_reasons(features, language=language, tactics=tactics)
        should_alert = risk_level in (RiskLevel.CRITICAL, RiskLevel.HIGH)

        return AlertDecision(
            should_alert=should_alert,
            risk_level=risk_level,
            score=ema_score,
            reasons=reasons,
            tactics=tactics or [],
            language=language,
        )

    # ------------------------------------------------------------------
    # Internals
    # ------------------------------------------------------------------

    def _classify_risk(
        self,
        ema_score: float,
        language: str = "en",
        tactics: list[str] | None = None,
    ) -> RiskLevel:
        """Map continuous score to discrete risk tier with language calibration."""
        red = self.red_threshold_vi if language == "vi" else self.red_threshold
        amber = self.amber_threshold_vi if language == "vi" else self.amber_threshold

        # High tactic density (e.g. impersonation + threat + financial transfer) elevates alert
        if tactics and len(tactics) >= 3 and ema_score >= 0.30:
            return RiskLevel.HIGH

        if ema_score >= red:
            return RiskLevel.CRITICAL
        if ema_score >= amber:
            return RiskLevel.HIGH
        if ema_score >= 0.30:
            return RiskLevel.MEDIUM
        if ema_score >= 0.15:
            return RiskLevel.LOW
        return RiskLevel.SAFE

    def _generate_reasons(
        self,
        features: dict[str, float],
        language: str = "en",
        tactics: list[str] | None = None,
    ) -> list[str]:
        """Derive human-readable explanations in target language."""
        if language == "vi":
            return self._generate_reasons_vi(features, tactics)
        return self._generate_reasons_en(features, tactics)

    def _generate_reasons_en(
        self,
        features: dict[str, float],
        tactics: list[str] | None = None,
    ) -> list[str]:
        reasons: list[str] = []

        imp = features.get("impersonation_count", 0.0)
        if imp >= 1:
            reasons.append("Contains government/corporate impersonation language")

        urg = features.get("urgency_count", 0.0)
        if urg >= 2:
            reasons.append("Multiple urgency tactics detected")
        elif urg == 1:
            reasons.append("Urgency language detected")

        act = features.get("action_count", 0.0)
        if act >= 2:
            reasons.append("Pressure to take immediate action")
        elif act == 1:
            reasons.append("Prompts user to perform a specific action")

        fin = features.get("financial_count", 0.0)
        if fin >= 1:
            reasons.append("References financial accounts or transactions")

        if features.get("has_threat", 0.0):
            reasons.append("Threatening language detected (arrest, suspension, etc.)")

        if features.get("has_prize", 0.0):
            reasons.append("Prize or lottery claim detected")

        if features.get("has_url", 0.0):
            reasons.append("Contains a URL -- possible phishing link")
        if features.get("has_shortened_url", 0.0):
            reasons.append("Contains a shortened URL hiding the true destination")

        if features.get("has_account_ref", 0.0):
            reasons.append("Requests sensitive account or credential information")

        if features.get("has_verify_pattern", 0.0):
            reasons.append("Asks to verify or confirm identity/account")

        if features.get("dollar_sign", 0.0):
            reasons.append("References a monetary amount")

        if features.get("has_phone_number", 0.0):
            reasons.append("Includes a phone number -- possible callback scam")

        caps = features.get("caps_ratio", 0.0)
        if caps >= 0.5:
            reasons.append("Excessive use of capital letters")

        excl = features.get("exclamation_count", 0.0)
        if excl >= 3:
            reasons.append("Excessive exclamation marks suggest high-pressure tactics")

        # Include structured tactics if provided
        if tactics:
            for t in tactics:
                if t == "ISOLATION" and "Isolation tactic" not in " ".join(reasons):
                    reasons.append("Demands secrecy or isolation from family/friends")
                elif t == "CREDENTIAL_HARVESTING" and "credential" not in " ".join(reasons).lower():
                    reasons.append("Attempts to harvest authentication credentials or OTP")

        return reasons

    def _generate_reasons_vi(
        self,
        features: dict[str, float],
        tactics: list[str] | None = None,
    ) -> list[str]:
        reasons: list[str] = []

        imp = features.get("impersonation_count", 0.0)
        if imp >= 1:
            reasons.append("Phát hiện ngôn ngữ mạo danh cơ quan công an / chính quyền / tổ chức")

        urg = features.get("urgency_count", 0.0)
        if urg >= 2:
            reasons.append("Phát hiện nhiều dấu hiệu gây áp lực thời gian khẩn cấp")
        elif urg == 1:
            reasons.append("Dấu hiệu thúc ép thời gian xử lý nhanh")

        act = features.get("action_count", 0.0)
        if act >= 2:
            reasons.append("Thúc ép người dùng thực hiện thao tác khẩn cấp")
        elif act == 1:
            reasons.append("Yêu cầu người dùng thực hiện thao tác chỉ định")

        fin = features.get("financial_count", 0.0)
        if fin >= 1:
            reasons.append("Đề cập đến tài khoản ngân hàng hoặc giao dịch tiền bạc")

        if features.get("has_threat", 0.0):
            reasons.append("Phát hiện ngôn từ đe dọa (bắt giữ, phong tỏa tài sản, khởi tố)")

        if features.get("has_prize", 0.0):
            reasons.append("Dấu hiệu lừa đảo trúng thưởng, tri ân quà tặng giá trị cao")

        if features.get("has_url", 0.0):
            reasons.append("Chứa liên kết web đáng ngờ có nguy cơ lừa đảo")
        if features.get("has_shortened_url", 0.0):
            reasons.append("Chứa link rút gọn che giấu tên miền thực tế")

        if features.get("has_account_ref", 0.0):
            reasons.append("Yêu cầu thông tin nhạy cảm (mật khẩu, mã OTP, số CCCD)")

        if features.get("has_verify_pattern", 0.0):
            reasons.append("Yêu cầu xác minh tài khoản hoặc danh tính cá nhân")

        if features.get("dollar_sign", 0.0):
            reasons.append("Đề cập đến số tiền cụ thể")

        if features.get("has_phone_number", 0.0):
            reasons.append("Chứa số điện thoại yêu cầu liên hệ lại")

        if tactics:
            for t in tactics:
                if t == "ISOLATION" and not any("bí mật" in r for r in reasons):
                    reasons.append("Yêu cầu bảo mật tuyệt đối, không được cúp máy hay báo cho người nhà")
                elif t == "CREDENTIAL_HARVESTING" and not any("OTP" in r for r in reasons):
                    reasons.append("Chiêu trò chiếm đoạt mã xác thực OTP ngân hàng")

        return reasons
