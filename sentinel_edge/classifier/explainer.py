"""Multilingual explainability and safety recommendation engine.

Translates detected social-engineering tactics, linguistic evidence, and risk
scores into grounded human-readable explanations and prioritized safety recommendations.
"""

from __future__ import annotations

from typing import List, Tuple

# Localized recommendations keyed by tactic
_RECOMMENDATIONS = {
    "vi": {
        "CREDENTIAL_HARVESTING": [
            "Tuyệt đối không cung cấp mã OTP, mật khẩu, hoặc thông tin thẻ ngân hàng",
            "Ngân hàng và cơ quan công an không bao giờ yêu cầu đọc mã xác thực qua điện thoại",
        ],
        "FINANCIAL_MANIPULATION": [
            "Không chuyển tiền vào tài khoản cá nhân hoặc 'tài khoản tạm giữ / xác minh'",
            "Kiểm tra trực tiếp với người thân hoặc đơn vị thụ hưởng trước khi thực hiện giao dịch",
        ],
        "AUTHORITY_IMPERSONATION": [
            "Cơ quan công an, tòa án và viện kiểm sát không làm việc hoặc triệu tập qua điện thoại",
            "Đến trực tiếp trụ sở cơ quan công an phường/xã để xác minh thông tin nếu có nghi vấn",
        ],
        "URGENCY": [
            "Giữ bình tĩnh, không để đối tượng thúc ép thời gian hoặc gây áp lực tâm lý",
            "Cúp máy và thảo luận ngay với người nhà hoặc bạn bè đáng tin cậy",
        ],
        "THREAT": [
            "Không hoảng sợ trước các lời đe dọa bắt giữ, phong tỏa tài khoản hoặc khởi tố",
            "Báo cáo ngay số điện thoại quấy rối tới cơ quan công an hoặc tổng đài viễn thông 156",
        ],
        "ISOLATION": [
            "Không nghe theo yêu cầu 'giữ bí mật', 'vào phòng kín' hoặc 'không kể cho ai'",
            "Mở loa ngoài hoặc nhờ người xung quanh cùng nghe và hỗ trợ",
        ],
        "REWARD_MANIPULATION": [
            "Cảnh giác với các thông báo trúng thưởng yêu cầu nộp thuế phí trước để nhận quà",
            "Không nạp tiền hoặc làm nhiệm vụ 'chốt đơn ảo' với lời hứa hoa hồng cao",
        ],
        "DEFAULT": [
            "Cúp máy ngay lập tức nếu cảm thấy cuộc gọi có dấu hiệu bất thường",
            "Khóa thẻ tạm thời trên ứng dụng ngân hàng nếu nghi ngờ bị lộ thông tin",
        ],
    },
    "en": {
        "CREDENTIAL_HARVESTING": [
            "Do not share your password, PIN, OTP, or Social Security number with anyone",
            "Legitimate organizations will never ask you to reveal one-time verification codes",
        ],
        "FINANCIAL_MANIPULATION": [
            "Do not wire money or purchase gift cards/cryptocurrency as requested",
            "Never transfer funds to a 'safe' or 'clearing' account for verification",
        ],
        "AUTHORITY_IMPERSONATION": [
            "Government agencies (IRS, Police, Court) do not demand payments by phone",
            "Verify caller identity by dialing official customer care numbers independently",
        ],
        "URGENCY": [
            "Take your time; scammers artificially create extreme urgency to cloud your judgment",
            "Hang up and take a few minutes to consult a friend or family member",
        ],
        "THREAT": [
            "Do not be intimidated by threats of immediate arrest, lawsuits, or asset seizure",
            "Report fraudulent threats to the FTC or local law enforcement",
        ],
        "ISOLATION": [
            "Reject demands to keep the call secret or stay on the line continuously",
            "Immediately talk to someone you trust before taking any action",
        ],
        "REWARD_MANIPULATION": [
            "Legitimate lotteries and sweepstakes never require an upfront fee to claim prizes",
            "Ignore unexpected prize announcements or high-yield investment solicitations",
        ],
        "DEFAULT": [
            "Hang up immediately if you suspect fraudulent coercion",
            "Freeze your bank cards or change online passwords if credentials were compromised",
        ],
    },
    "zh": {
        "CREDENTIAL_HARVESTING": [
            "切勿向任何人透露银行短信验证码（OTP）、密码或身份证信息",
            "公检法及银行客服绝不会在电话中索取短信验证码或交易密码",
        ],
        "FINANCIAL_MANIPULATION": [
            "绝不向所谓的“安全账户”或私人账户转账汇款",
            "任何要求转账、预交保证金或手续费的电话均涉嫌诈骗",
        ],
        "AUTHORITY_IMPERSONATION": [
            "公检法机关绝不会通过电话办案、制作笔录或发送拘捕令",
            "如遇自称政府或警方人员，请前往就近派出所当面核实",
        ],
        "URGENCY": [
            "保持冷静，切勿因对方催促而匆忙汇款或操作手机",
            "挂断电话，与亲属或官方机构核实情况",
        ],
        "THREAT": [
            "不要被对方声称的“冻结账户”、“抓捕”、“负刑事责任”恐吓吓倒",
            "遇到恐吓诈骗，请立即拨打反诈专线举报",
        ],
        "ISOLATION": [
            "绝不相信“案情保密”、“独自一人到宾馆或密闭房间”等要求",
            "立即与家人、同事沟通，共同甄别信息真伪",
        ],
        "REWARD_MANIPULATION": [
            "谨防“中大奖”、“无抵押低息贷款”及“兼职刷单高额返利”诱惑",
            "正规抽奖活动不需要预先缴纳所谓公证费或税费",
        ],
        "DEFAULT": [
            "遇到可疑来电请立即挂断",
            "如有疑问请拨打官方反诈专线寻求帮助",
        ],
    },
}


class MultilingualExplainer:
    """Produces structured evidence summaries and localized safety guidelines."""

    def explain(
        self,
        language: str,
        tactics: list[str],
        categories: list[str],
        evidence_snippets: list[str],
        risk_score: float,
    ) -> Tuple[str, List[str]]:
        """Generate a natural explanation paragraph and a prioritized action list.

        Parameters
        ----------
        language : str
            Language code ('vi', 'en', 'zh').
        tactics : list[str]
            Detected social engineering tactic tags.
        categories : list[str]
            High-level scam classification categories.
        evidence_snippets : list[str]
            Extracted text segments showing coercion.
        risk_score : float
            Calibrated fraud probability.

        Returns
        -------
        Tuple[str, List[str]]
            (explanation_prose, recommended_actions_list)
        """
        lang = language.lower() if language.lower() in ("vi", "en", "zh") else "en"
        recs = _RECOMMENDATIONS[lang]

        # 1. Compile prioritized recommendations
        actions: list[str] = []
        for t in tactics:
            if t in recs:
                for act in recs[t]:
                    if act not in actions:
                        actions.append(act)

        if not actions:
            actions = list(recs["DEFAULT"])

        # Limit to top 3 actionable steps
        actions = actions[:3]

        # 2. Formulate concise evidence explanation
        explanation = self._build_explanation_prose(lang, tactics, categories, risk_score)
        return explanation, actions

    def _build_explanation_prose(
        self,
        lang: str,
        tactics: list[str],
        categories: list[str],
        risk_score: float,
    ) -> str:
        tactic_names_vi = {
            "AUTHORITY_IMPERSONATION": "mạo danh cơ quan thẩm quyền",
            "URGENCY": "gây áp lực thời gian",
            "THREAT": "đe dọa bắt giữ/phong tỏa",
            "FEAR_MANIPULATION": "thao túng tâm lý lo sợ",
            "FINANCIAL_MANIPULATION": "yêu cầu chuyển tiền",
            "CREDENTIAL_HARVESTING": "thu thập mật khẩu/OTP",
            "ISOLATION": "cô lập bí mật",
            "REWARD_MANIPULATION": "mồi nhử giải thưởng",
            "TRUST_EXPLOITATION": "lợi dụng lòng tin",
        }
        tactic_names_en = {
            "AUTHORITY_IMPERSONATION": "authority impersonation",
            "URGENCY": "urgency pressure",
            "THREAT": "coercive threats",
            "FEAR_MANIPULATION": "fear induction",
            "FINANCIAL_MANIPULATION": "financial transfer solicitation",
            "CREDENTIAL_HARVESTING": "credential/OTP harvesting",
            "ISOLATION": "isolation tactics",
            "REWARD_MANIPULATION": "prize/reward baiting",
            "TRUST_EXPLOITATION": "trust exploitation",
        }
        tactic_names_zh = {
            "AUTHORITY_IMPERSONATION": "冒充公检法或官方机构",
            "URGENCY": "紧急时间施压",
            "THREAT": "恐吓威胁",
            "FEAR_MANIPULATION": "制造恐慌心理",
            "FINANCIAL_MANIPULATION": "索要转账汇款",
            "CREDENTIAL_HARVESTING": "盗取密码或验证码",
            "ISOLATION": "要求保密并孤立受害人",
            "REWARD_MANIPULATION": "虚假中奖或高利诱惑",
            "TRUST_EXPLOITATION": "利用人际信任",
        }

        if lang == "vi":
            if risk_score >= 0.70:
                t_str = ", ".join(tactic_names_vi.get(t, t) for t in tactics) if tactics else "thủ đoạn lừa đảo tinh vi"
                return f"Cảnh báo mức độ CAO: Nội dung chứa các dấu hiệu nguy hiểm gồm {t_str}. Nguy cơ tổn thất tài chính rất lớn."
            elif risk_score >= 0.40:
                return "Cảnh báo mức độ TRUNG BÌNH: Phát hiện ngôn từ bất thường hoặc yêu cầu thông tin cần cẩn trọng xác minh."
            return "Đánh giá AN TOÀN: Không phát hiện các thủ thuật lừa đảo hoặc ép buộc tài chính nghiêm trọng."

        elif lang == "zh":
            if risk_score >= 0.70:
                t_str = "、".join(tactic_names_zh.get(t, t) for t in tactics) if tactics else "常见电信网络诈骗特征"
                return f"高风险警告：该内容包含典型的诈骗特征（{t_str}），存在严重的财产损失风险。"
            elif risk_score >= 0.40:
                return "中等风险提示：检测到不寻常的信息索取或催促行为，请务必核实对方真实身份。"
            return "安全评估：未检测到明显的欺诈或社交工程心理操纵模式。"

        else:  # English
            if risk_score >= 0.70:
                t_str = ", ".join(tactic_names_en.get(t, t) for t in tactics) if tactics else "high-risk fraud indicators"
                return f"HIGH RISK: Content exhibits active social engineering coercion including {t_str}. High probability of financial or credential theft."
            elif risk_score >= 0.40:
                return "MODERATE RISK: Detected suspicious urgency or information requests requiring independent verification."
            return "SAFE: No significant social-engineering coercion or fraudulent intent detected."
