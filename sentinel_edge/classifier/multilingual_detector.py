"""Production-grade Multilingual Scam Detection Engine.

Provides a unified detection interface across 9 languages, streaming audio transcripts,
SMS, URLs, and multi-turn conversations.
"""

from __future__ import annotations

import time
from typing import Any, Dict, List, Optional

from sentinel_edge.classifier.backends import (
    BaseScamBackend,
    EnsembleMultilingualBackend,
    SemanticEmbeddingBackend,
    XGBoostMultilingualBackend,
)
from sentinel_edge.classifier.explainer import MultilingualExplainer
from sentinel_edge.features.handcrafted import extract_handcrafted_features
from sentinel_edge.features.tactics import ScamTacticDetector
from sentinel_edge.nlp.code_switch import CodeSwitchAnalyzer
from sentinel_edge.nlp.language_id import LanguageIdentifier
from sentinel_edge.nlp.normalizer import MultilingualNormalizer


class ScamDetectionEngine:
    """Unified multilingual scam and social-engineering detection engine.

    Implements a modular 8-stage analysis pipeline:
    Input Normalization -> Language Identification -> Code-Switching Detection ->
    Feature & Tactic Extraction -> Model Inference -> Risk Calibration ->
    Explanation & Evidence Generation -> User Protection Result.
    """

    MODEL_VERSION = "v2.0-multilingual"

    def __init__(
        self,
        backend: str = "ensemble",
        models_dir: str = "models",
        default_language: str = "en",
    ) -> None:
        """Initialize the detection engine with chosen model backend.

        Parameters
        ----------
        backend : str
            One of 'ensemble' (default), 'xgboost', or 'semantic'.
        models_dir : str
            Directory storing trained XGBoost and TF-IDF artifacts.
        default_language : str
            Fallback language code when language identification is ambiguous.
        """
        self.normalizer = MultilingualNormalizer()
        self.lid = LanguageIdentifier(default_language=default_language)
        self.code_switch_analyzer = CodeSwitchAnalyzer()
        self.tactic_detector = ScamTacticDetector()
        self.explainer = MultilingualExplainer()

        # Initialize chosen model backend
        if backend == "xgboost":
            self.backend: BaseScamBackend = XGBoostMultilingualBackend(models_dir)
        elif backend == "semantic":
            self.backend = SemanticEmbeddingBackend()
        else:
            self.backend = EnsembleMultilingualBackend(models_dir)

        self.backend_name = backend

    def detect(self, text: str, metadata: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Perform end-to-end scam analysis on a single text or conversation turn.

        Parameters
        ----------
        text : str
            Input message, SMS, transcript sentence, or URL payload.
        metadata : Optional[Dict[str, Any]]
            Optional context (e.g., sender_id, channel, language_override).

        Returns
        -------
        Dict[str, Any]
            Standardized detection contract.
        """
        t0 = time.perf_counter()
        meta = metadata or {}
        raw_text = str(text or "").strip()

        if not raw_text:
            return self._empty_result()

        # 1. Normalization
        norm_text = self.normalizer.normalize(raw_text)

        # 2. Language Identification & Code-Switching
        lang_override = meta.get("language_override")
        if lang_override and lang_override in ("en", "vi", "zh", "th", "id", "ms", "ja", "ko"):
            primary_lang = lang_override
            detected_langs = [lang_override]
            is_code_switched = False
        else:
            lid_res = self.lid.identify(norm_text)
            primary_lang = lid_res.primary_language
            detected_langs = lid_res.detected_languages
            is_code_switched = lid_res.is_code_switched

        # Check code-switching details
        cs_res = self.code_switch_analyzer.analyze(norm_text)
        if cs_res.is_code_switched:
            for l in cs_res.embedded_languages:
                if l not in detected_langs:
                    detected_langs.append(l)

        # 3. Linguistic & Tactic Extraction
        handcrafted = extract_handcrafted_features(norm_text, language=primary_lang)
        tactics = self.tactic_detector.detect(norm_text, language=primary_lang)
        if cs_res.risk_amplified:
            if "CREDENTIAL_HARVESTING" not in tactics:
                tactics.append("CREDENTIAL_HARVESTING")
            if "FINANCIAL_MANIPULATION" not in tactics:
                tactics.append("FINANCIAL_MANIPULATION")

        # 4. Backend Inference
        raw_score, categories = self.backend.score(
            norm_text, primary_lang, handcrafted, tactics
        )

        # 5. Risk Tier Assignment
        risk_score = round(float(raw_score), 3)
        risk_level = self._assign_risk_level(risk_score, primary_lang, tactics)
        is_scam = risk_level in ("HIGH", "CRITICAL")

        # 6. Evidence Snippets
        ui_lang = str(meta.get("ui_language") or primary_lang).lower()
        evidence = self._extract_evidence(norm_text, tactics, handcrafted, ui_lang=ui_lang)

        # 7. Explanation & Safety Recommendations
        explanation, recommendations = self.explainer.explain(
            language=ui_lang if ui_lang in ("vi", "en", "zh") else primary_lang,
            tactics=tactics,
            categories=categories,
            evidence_snippets=evidence,
            risk_score=risk_score,
        )

        elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 2)

        return {
            "is_scam": is_scam,
            "risk_score": risk_score,
            "risk_level": risk_level,
            "detected_languages": detected_langs,
            "scam_categories": categories,
            "social_engineering_patterns": [t.lower() for t in tactics],
            "evidence": evidence,
            "explanation": explanation,
            "recommended_actions": recommendations,
            "model_version": self.MODEL_VERSION,
            "inference_time_ms": elapsed_ms,
        }

    def detect_batch(
        self, texts: List[str], metadata: Optional[Dict[str, Any]] = None
    ) -> List[Dict[str, Any]]:
        """Batch detection over multiple messages or transcript turns."""
        return [self.detect(t, metadata=metadata) for t in texts]

    def _assign_risk_level(self, score: float, language: str, tactics: list[str]) -> str:
        """Map score and tactic density to discrete risk tier."""
        # Multi-tactic coercion (>= 2 severe tactics with elevated risk) elevates to HIGH minimum
        if len(tactics) >= 2 and score >= 0.35:
            return "HIGH" if score < 0.72 else "CRITICAL"

        # Language-calibrated thresholds
        red_threshold = 0.72 if language == "vi" else 0.75
        amber_threshold = 0.48 if language == "vi" else 0.50

        if score >= red_threshold:
            return "CRITICAL"
        if score >= amber_threshold:
            return "HIGH"
        if score >= 0.28:
            return "MEDIUM"
        if score >= 0.12:
            return "LOW"
        return "SAFE"

    def _extract_evidence(
        self, text: str, tactics: list[str], feats: dict[str, float], ui_lang: str = "vi"
    ) -> List[str]:
        """Extract explicit evidence phrases for explainability."""
        evidence: list[str] = []
        is_en = ui_lang == "en"

        if "AUTHORITY_IMPERSONATION" in tactics or feats.get("impersonation_count", 0) > 0:
            evidence.append(
                "Claims official government, police, or banking authority"
                if is_en
                else "Sử dụng danh nghĩa cơ quan công an / ngân hàng / tổ chức chính thức"
            )
        if "CREDENTIAL_HARVESTING" in tactics:
            evidence.append(
                "Requests sensitive verification codes (OTP), password, or ID number"
                if is_en
                else "Yêu cầu cung cấp mã xác thực OTP / mật khẩu / số định danh"
            )
        if "FINANCIAL_MANIPULATION" in tactics or feats.get("financial_count", 0) > 0:
            evidence.append(
                "Solicits immediate money transfer or verification deposit"
                if is_en
                else "Thúc ép chuyển tiền hoặc nộp tiền vào tài khoản xác minh"
            )
        if "URGENCY" in tactics or feats.get("urgency_count", 0) > 0:
            evidence.append(
                "Creates artificial time pressure to force compliance"
                if is_en
                else "Tạo áp lực thời gian gấp rút để ép buộc thao tác"
            )
        if "THREAT" in tactics or feats.get("has_threat", 0) > 0:
            evidence.append(
                "Uses threats of arrest, account freeze, or criminal prosecution"
                if is_en
                else "Đe dọa bắt giữ, phong tỏa tài khoản hoặc xử lý hình sự"
            )
        if feats.get("has_url", 0) > 0 or feats.get("has_shortened_url", 0) > 0:
            evidence.append(
                "Includes suspicious external or shortened web link"
                if is_en
                else "Đính kèm liên kết ngoài hoặc link rút gọn khả nghi"
            )

        return evidence or [
            "No overt threats or coercive patterns detected"
            if is_en
            else "Không phát hiện dấu hiệu đe dọa hoặc ép buộc rõ ràng"
        ]

    def _empty_result(self) -> Dict[str, Any]:
        """Output for empty input."""
        return {
            "is_scam": False,
            "risk_score": 0.0,
            "risk_level": "SAFE",
            "detected_languages": [self.lid.default_language],
            "scam_categories": ["none"],
            "social_engineering_patterns": [],
            "evidence": [],
            "explanation": "No text provided for analysis.",
            "recommended_actions": [],
            "model_version": self.MODEL_VERSION,
            "inference_time_ms": 0.0,
        }
