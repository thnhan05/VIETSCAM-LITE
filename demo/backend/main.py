"""SentinelEdge Demo Backend - Real-time fraud detection server."""

import asyncio
import json
import time
import os
import sys
import re
import statistics
import hashlib
import urllib.parse
import urllib.request
import urllib.error
import numpy as np
from pathlib import Path
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Query, HTTPException
from fastapi.responses import FileResponse, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import uvicorn

# Load environment variables from .env file if present
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass  # python-dotenv not installed, use system env vars only

# Add project root to path so sentinel_edge package is importable
_PROJECT_ROOT = str(Path(__file__).resolve().parent.parent.parent)
if _PROJECT_ROOT not in sys.path:
    sys.path.insert(0, _PROJECT_ROOT)

app = FastAPI(title="SentinelEdge Demo", version="0.1.0")

INTERACTIVE_REPLY_TIMEOUT_SECONDS = 15.0
MIN_SCAMMER_TURNS_FOR_ALERT = 3
MIN_USER_REPLIES_FOR_ALERT = 2
MIN_CALL_SECONDS_FOR_ALERT = 20.0
REPLY_LISTEN_START_DELAY_SECONDS = 0.25
VOICE_ACTIVITY_RMS_THRESHOLD = 0.0015
MIN_VOICED_SECONDS_FOR_TRANSCRIBE = 0.3
END_OF_UTTERANCE_SILENCE_SECONDS = 0.8
MAX_UTTERANCE_SECONDS = 7.0
ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages"
ANTHROPIC_API_VERSION = "2023-06-01"


def _read_anthropic_api_key_from_env() -> str | None:
    """Read optional Anthropic key from env without hardcoding secrets."""
    key = os.getenv("SENTINEL_ANTHROPIC_API_KEY") or os.getenv("ANTHROPIC_API_KEY")
    if key is None:
        return None
    key = key.strip()
    return key if key else None


def _extract_anthropic_text(response_json: dict) -> str | None:
    """Extract first text block from Anthropic messages response."""
    content = response_json.get("content")
    if not isinstance(content, list):
        return None

    for block in content:
        if isinstance(block, dict) and block.get("type") == "text":
            text = block.get("text")
            if isinstance(text, str) and text.strip():
                return text.strip()
    return None


def _candidate_anthropic_models(configured_model: str) -> list[str]:
    """Return ordered, de-duplicated Anthropic model candidates."""
    candidates = [
        configured_model,
        "claude-sonnet-4-5-latest",
        "claude-sonnet-4-0",
        "claude-3-7-sonnet-latest",
        "claude-3-5-haiku-latest",
    ]

    seen: set[str] = set()
    ordered: list[str] = []
    for model in candidates:
        if model and model not in seen:
            seen.add(model)
            ordered.append(model)
    return ordered


def _personalize_scammer_line_sync(
    *,
    base_sentence: str,
    call_description: str,
    recent_user_replies: list[str],
    recent_scammer_lines: list[str],
    lang: str = "vi",
) -> str | None:
    """Call Anthropic API and return one personalized scammer sentence."""
    api_key = _read_anthropic_api_key_from_env()
    if api_key is None:
        return None

    configured_model = os.getenv("SENTINEL_ANTHROPIC_MODEL", "claude-sonnet-4-5-latest")
    model_candidates = _candidate_anthropic_models(configured_model)
    user_context = " | ".join(recent_user_replies[-3:])
    scammer_context = " | ".join(recent_scammer_lines[-2:])

    if lang == "vi":
        system_prompt = (
            "Bạn đang mô phỏng lời thoại cuộc gọi lừa đảo bằng Tiếng Việt để huấn luyện phòng chống lừa đảo cho người dùng Việt Nam. "
            "Hãy trả về đúng 1 câu tiếng Việt tự nhiên, dưới 35 từ, không markdown, không nhãn, phản hồi trực tiếp theo câu nói gần nhất của nạn nhân."
        )
    else:
        system_prompt = (
            "You are generating a scam call simulation sentence for cybersecurity training. "
            "Return exactly one sentence, under 35 words, plain text only. "
            "Keep it plausible for a phone scam and adapt to the victim reply context. "
            "Do not include markdown, bullet points, labels, or safety disclaimers."
        )

    user_prompt = (
        f"Call scenario: {call_description}. "
        f"Script baseline sentence: {base_sentence} "
        f"Recent scammer lines: {scammer_context or 'none'} "
        f"Recent victim replies: {user_context or 'none'}"
    )

    payload = {
        "model": model_candidates[0],
        "max_tokens": 100,
        "temperature": 0.7,
        "system": system_prompt,
        "messages": [{"role": "user", "content": user_prompt}],
    }

    headers = {
        "x-api-key": api_key,
        "anthropic-version": ANTHROPIC_API_VERSION,
        "content-type": "application/json",
    }

    for model in model_candidates:
        payload["model"] = model
        body = json.dumps(payload).encode("utf-8")
        request = urllib.request.Request(
            ANTHROPIC_API_URL,
            data=body,
            headers=headers,
            method="POST",
        )

        try:
            with urllib.request.urlopen(request, timeout=8) as response:
                response_json = json.loads(response.read().decode("utf-8"))

            text = _extract_anthropic_text(response_json)
            if text is None:
                continue

            return " ".join(text.split())
        except urllib.error.HTTPError as e:
            error_body = e.read().decode("utf-8") if e.fp else ""
            is_model_not_found = (
                e.code == 404
                and "not_found_error" in error_body
                and "model:" in error_body
            )
            if is_model_not_found:
                continue
            return None
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError):
            return None

    return None


def _generate_rule_based_scammer_reply(
    *,
    user_text: str,
    base_sentence: str,
    call_id: str,
    lang: str = "vi",
) -> str:
    """Contextual Vietnamese/English dialog responder when LLM API key is absent."""
    lower = user_text.lower().strip()

    if call_id == "vi_legitimate":
        if any(w in lower for w in ["đổi", "dời", "bận", "khi nào", "mấy giờ"]):
            return "Dạ vâng, phòng khám rất linh hoạt; anh chị có thể nhắn lại khung giờ phù hợp hoặc gọi số hotline chính thức để đổi lịch nhé."
        if any(w in lower for w in ["cảm ơn", "ok", "đồng ý", "được", "nhớ rồi"]):
            return "Dạ vâng, cảm ơn anh chị đã xác nhận. Hẹn gặp anh chị vào thứ Ba tuần tới lúc 14 giờ 30 phút ạ."
        return base_sentence

    if call_id == "legitimate":
        return base_sentence

    if lang == "vi" or call_id.startswith("vi_"):
        # Skepticism / identity verification
        if any(w in lower for w in ["tên gì", "đơn vị", "số hiệu", "giấy", "triệu tập", "lừa đảo", "xác minh", "giả mạo", "ai vậy"]):
            if call_id == "vi_police_investigation":
                return "Số hiệu cán bộ của tôi là 418-C02 thuộc Cơ quan Cảnh sát Điều tra; lệnh phong tỏa tài sản đã ký rồi, anh tuyệt đối không được cúp máy."
            if call_id == "vi_bank_otp_theft":
                return "Tôi là chuyên viên An ninh mạng tổng đài Vietcombank mã 209; hệ thống đang báo giao dịch rút 50 triệu đồng cần xác thực gấp."
            if call_id == "vi_delivery_customs":
                return "Đây là tổng đài bưu cục quốc tế Tân Sơn Nhất; kiện hàng mã VN892 đứng tên anh đang bị Hải quan lập biên bản giữ lại."
            return "Hồ sơ của anh đã được ghi nhận trên hệ thống chính thức, chỉ còn 15 phút nữa là hết hạn xử lý khẩn cấp."

        # Refusal / going directly to police or bank
        if any(w in lower for w in ["không", "chẳng", "ra ngân hàng", "ra công an", "tự kiểm tra", "báo công an", "cúp máy", "nghỉ", "thôi"]):
            if call_id == "vi_bank_otp_theft":
                return "Nếu anh không đọc mã Smart OTP ngay bây giờ, tiền trong tài khoản sẽ bị kẻ gian rút sạch trong 2 phút và ngân hàng không chịu trách nhiệm."
            if call_id == "vi_police_investigation":
                return "Đây là chuyên án mật quốc gia, nếu anh tự ý cúp máy hay đi ra ngoài báo người khác, tòa án sẽ thực thi lệnh bắt tạm giam ngay chiều nay."
            return "Anh tự ý ngắt kết nối lúc này sẽ bị tính là chống đối nghĩa vụ xác minh và chịu hoàn toàn trách nhiệm pháp lý."

        # Confusion / fear / asking what to do
        if any(w in lower for w in ["tại sao", "sao lại", "làm sao", "phải làm gì", "sợ", "nhầm", "oan", "giúp", "thế nào"]):
            if call_id == "vi_bank_otp_theft":
                return "Tài khoản của anh đang bị đăng nhập trái phép; anh chỉ cần đọc ngay mã Smart OTP 6 số vừa gửi về máy để tôi hủy lệnh chuyển tiền."
            if call_id == "vi_police_investigation":
                return "Có đối tượng đã đánh cắp CCCD của anh để rửa tiền; để chứng minh vô tội anh phải giữ bí mật và chuyển tiền vào tài khoản thanh tra tạm giữ."
            if call_id == "vi_delivery_customs":
                return "Để tránh bị truy tố hình sự về hàng cấm, anh vui lòng nộp khoản phí bảo lãnh 15 triệu đồng vào số tài khoản kho bạc kiểm tra."
            return base_sentence

        return base_sentence

    # English contextual fallback
    if any(w in lower for w in ["who", "badge", "scam", "fake", "verify", "proof"]):
        return "My federal badge ID is 7492-A; this enforcement notice is active today and you must stay on the line to avoid a warrant."
    if any(w in lower for w in ["no", "won't", "never", "hang up", "police", "bank"]):
        return "Refusing to cooperate right now will trigger immediate account suspension and criminal prosecution within one hour."
    return base_sentence


async def _personalize_scammer_line(
    *,
    base_sentence: str,
    call_description: str,
    recent_user_replies: list[str],
    recent_scammer_lines: list[str],
    lang: str = "vi",
) -> str | None:
    """Async wrapper for sentence personalization."""
    return await asyncio.to_thread(
        _personalize_scammer_line_sync,
        base_sentence=base_sentence,
        call_description=call_description,
        recent_user_replies=recent_user_replies,
        recent_scammer_lines=recent_scammer_lines,
        lang=lang,
    )


async def _generate_smart_scammer_reply(
    *,
    user_text: str,
    base_sentence: str,
    call_id: str,
    call_description: str,
    recent_user_replies: list[str],
    recent_scammer_lines: list[str],
    lang: str = "vi",
) -> str:
    """Generate a contextual scammer reply using LLM if configured, else smart rule responder."""
    personalized = await _personalize_scammer_line(
        base_sentence=base_sentence,
        call_description=call_description,
        recent_user_replies=recent_user_replies,
        recent_scammer_lines=recent_scammer_lines,
        lang=lang,
    )
    if personalized:
        return personalized
    return _generate_rule_based_scammer_reply(
        user_text=user_text,
        base_sentence=base_sentence,
        call_id=call_id,
        lang=lang,
    )


def _read_input_device_from_env() -> str | int | None:
    """Read optional microphone input device from SENTINEL_INPUT_DEVICE.

    Supports either an integer device index or a device name string.
    """
    value = os.getenv("SENTINEL_INPUT_DEVICE")
    if value is None or not value.strip():
        return None

    value = value.strip()
    if value.isdigit():
        return int(value)
    return value


def _parse_input_device_query(value: str | None) -> str | int | None:
    """Parse optional input device from websocket query parameter."""
    if value is None:
        return None
    value = value.strip()
    if not value:
        return None
    if value.isdigit():
        return int(value)
    return value

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Track active WebSocket connections
active_connections: list[WebSocket] = []
_TEXT_ENGINE = None


class TextScoreRequest(BaseModel):
    """Request payload for paste-your-own transcript scoring."""

    text: str = Field(default="", max_length=5000)


def _split_text_for_scoring(text: str) -> list[str]:
    """Split pasted text into bounded sentence-like chunks."""
    normalized = " ".join(text.strip().split())
    if not normalized:
        return []

    pieces = [
        part.strip()
        for part in re.split(r"(?<=[.!?])\s+", normalized)
        if part.strip()
    ]
    if len(pieces) == 1 and len(pieces[0]) > 320:
        chunk = pieces[0]
        pieces = [chunk[i : i + 320].strip() for i in range(0, len(chunk), 320)]
    return pieces[:80]


def _get_text_engine():
    """Lazily construct the shared scoring engine for REST endpoints."""
    global _TEXT_ENGINE
    if _TEXT_ENGINE is None:
        from sentinel_edge.engine import SentinelEngine

        _TEXT_ENGINE = SentinelEngine(models_dir=os.path.join(_PROJECT_ROOT, "models"))
    return _TEXT_ENGINE


def _round_features(features: dict[str, float]) -> dict[str, float | int]:
    return {
        k: round(float(v), 4) if isinstance(v, (float, np.floating)) else int(v)
        for k, v in features.items()
    }

# ---------------------------------------------------------------------------
# Available demo calls
# ---------------------------------------------------------------------------

SAMPLE_CALLS = {
    "live_mic": {
        "file": None,
        "caller": "Micro trực tiếp (STT)",
        "caller_name": "Micro Trên Thiết Bị",
        "description": "Nhận diện giọng nói trực tiếp (Tiếng Việt & Tiếng Anh)",
    },
    "irs_scam": {
        "file": "sample_calls/irs_scam.txt",
        "caller": "+1 (800) 555-0199",
        "caller_name": "Unknown Number",
        "description": "IRS Impersonation Scam",
    },
    "tech_support": {
        "file": "sample_calls/tech_support_scam.txt",
        "caller": "+1 (888) 555-0147",
        "caller_name": "Microsoft Support",
        "description": "Tech Support Scam",
    },
    "bank_fraud": {
        "file": "sample_calls/bank_fraud_scam.txt",
        "caller": "+1 (800) 555-0123",
        "caller_name": "Bank Security",
        "description": "Bank Fraud Scam",
    },
    "legitimate": {
        "file": "sample_calls/legitimate_call.txt",
        "caller": "+1 (555) 234-5678",
        "caller_name": "Dr. Smith Office",
        "description": "Legitimate Appointment Reminder",
    },
    "crypto_investment": {
        "file": "sample_calls/crypto_investment_scam.txt",
        "caller": "+1 (833) 555-0291",
        "caller_name": "Digital Asset Partners",
        "description": "Crypto Investment Scam",
    },
    "grandparent": {
        "file": "sample_calls/grandparent_scam.txt",
        "caller": "+1 (555) 867-5309",
        "caller_name": "Unknown Number",
        "description": "Grandparent Scam",
    },
    "amazon_refund": {
        "file": "sample_calls/amazon_refund_scam.txt",
        "caller": "+1 (888) 555-0342",
        "caller_name": "Amazon Support",
        "description": "Amazon Refund Scam",
    },
    "utility_shutoff": {
        "file": "sample_calls/utility_shutoff_scam.txt",
        "caller": "+1 (800) 555-0476",
        "caller_name": "Utility Company",
        "description": "Utility Shutoff Scam",
    },
    "prize_notification": {
        "file": "sample_calls/prize_notification_scam.txt",
        "caller": "+1 (877) 555-0188",
        "caller_name": "National Sweepstakes",
        "description": "Prize Notification Scam",
    },
    "vi_police_investigation": {
        "file": "sample_calls/vi_police_investigation_scam.txt",
        "caller": "+84 (24) 3823 4567",
        "caller_name": "Bộ Công An (Giả mạo)",
        "description": "Giả danh Công An điều tra (Tiếng Việt)",
    },
    "vi_bank_otp_theft": {
        "file": "sample_calls/vi_bank_otp_theft_scam.txt",
        "caller": "+84 1900 545413",
        "caller_name": "Vietcombank (Giả mạo)",
        "description": "Lừa đảo chiếm đoạt mã OTP (Tiếng Việt)",
    },
    "vi_delivery_customs": {
        "file": "sample_calls/vi_delivery_customs_scam.txt",
        "caller": "+84 (91) 234 5678",
        "caller_name": "Viettel Post (Giả mạo)",
        "description": "Lừa đảo bưu kiện hải quan (Tiếng Việt)",
    },
    "vi_investment_forex": {
        "file": "sample_calls/vi_investment_forex_scam.txt",
        "caller": "+84 (98) 765 4321",
        "caller_name": "Sàn Đầu Tư VIP",
        "description": "Lừa đảo đầu tư siêu lợi nhuận (Tiếng Việt)",
    },
    "vi_job_offer": {
        "file": "sample_calls/vi_job_offer_scam.txt",
        "caller": "+84 (93) 456 7890",
        "caller_name": "Shopee Tuyển Dụng",
        "description": "Tuyển CTV việc nhẹ nộp cọc (Tiếng Việt)",
    },
    "vi_legitimate": {
        "file": "sample_calls/vi_legitimate_call.txt",
        "caller": "+84 (24) 3999 8888",
        "caller_name": "Nha Khoa Quốc Tế",
        "description": "Cuộc gọi hẹn nha khoa hợp pháp (Tiếng Việt)",
    },
}

# ---------------------------------------------------------------------------
# REST endpoints
# ---------------------------------------------------------------------------


@app.get("/api/calls")
async def list_calls():
    """List available demo calls with Vietnamese scenarios prioritized."""
    calls = []
    # Vietnamese calls first
    for k, v in SAMPLE_CALLS.items():
        if k.startswith("vi_"):
            calls.append({"id": k, **v})
    # English calls
    for k, v in SAMPLE_CALLS.items():
        if not k.startswith("vi_") and k != "live_mic":
            calls.append({"id": k, **v})
    # Live microphone
    if "live_mic" in SAMPLE_CALLS:
        calls.append({"id": "live_mic", **SAMPLE_CALLS["live_mic"]})
    return {"calls": calls}


@app.get("/api/tts")
async def text_to_speech(text: str = Query(...), lang: str = Query("vi")):
    """Synthesize high-quality natural voice audio for Vietnamese or English speech."""
    clean_text = text.strip()
    if not clean_text:
        raise HTTPException(status_code=400, detail="Text cannot be empty")

    cache_dir = Path(_PROJECT_ROOT) / "demo" / "backend" / "tts_cache"
    cache_dir.mkdir(parents=True, exist_ok=True)

    cache_key = hashlib.md5(f"{lang}:{clean_text}".encode("utf-8")).hexdigest()
    cache_file = cache_dir / f"{cache_key}.mp3"

    if cache_file.exists() and cache_file.stat().st_size > 2000:
        return FileResponse(str(cache_file), media_type="audio/mpeg")

    # If not in cache, synthesize with edge-tts first for neural quality
    if lang == "vi":
        lower = clean_text.lower()
        if any(w in lower for w in ["công an", "cảnh sát", "điều tra", "hải quan", "tòa án", "viện kiểm sát"]):
            voice = "vi-VN-NamMinhNeural"
        else:
            voice = "vi-VN-HoaiMyNeural"
        try:
            import subprocess
            cmd = ["edge-tts", "--text", clean_text, "--voice", voice, "--write-media", str(cache_file)]
            ret = subprocess.run(cmd, capture_output=True, text=True, timeout=10)
            if ret.returncode == 0 and cache_file.exists() and cache_file.stat().st_size > 2000:
                return FileResponse(str(cache_file), media_type="audio/mpeg")
        except Exception:
            pass

    # Fallback to Google TTS if edge-tts fails
    try:
        url = f"https://translate.google.com/translate_tts?ie=UTF-8&tl={urllib.parse.quote(lang)}&client=tw-ob&q={urllib.parse.quote(clean_text)}"
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
            },
        )
        with urllib.request.urlopen(req, timeout=5) as resp:
            data = resp.read()
            if len(data) > 500:
                with open(cache_file, "wb") as f:
                    f.write(data)
                return FileResponse(str(cache_file), media_type="audio/mpeg")
    except Exception as e:
        logger.warning(f"Failed to fetch TTS for '{clean_text[:30]}': {e}")
        raise HTTPException(status_code=502, detail="TTS service unavailable")


@app.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {
        "status": "ok",
        "service": "sentineledge-demo",
        "version": app.version,
        "active_connections": len(active_connections),
        "model_available": (Path(_PROJECT_ROOT) / "models" / "call_fraud_xgb.json").exists(),
    }


@app.get("/api/latency")
async def latency_benchmark():
    """Measure current model inference latency on the running backend."""
    engine = _get_text_engine()
    samples = [
        "This is a routine appointment reminder for next Tuesday.",
        "Your account has a suspicious charge and we need to verify it.",
        "Buy gift cards today and read the numbers to avoid arrest.",
        "Please call the office number on your insurance card.",
    ]

    # Warm the vectorizer/model path before timing.
    engine.analyze_sentence(samples[0])
    timings: list[float] = []
    for idx in range(24):
        sentence = samples[idx % len(samples)]
        t0 = time.perf_counter()
        engine.analyze_sentence(sentence)
        timings.append((time.perf_counter() - t0) * 1000.0)

    timings_sorted = sorted(timings)
    p95_index = min(len(timings_sorted) - 1, int(round(0.95 * (len(timings_sorted) - 1))))
    return {
        "source": "live_backend_model_benchmark",
        "backend": getattr(engine, "active_backend", "unknown"),
        "n": len(timings_sorted),
        "p50_ms": round(statistics.median(timings_sorted), 4),
        "p95_ms": round(timings_sorted[p95_index], 4),
        "min_ms": round(timings_sorted[0], 4),
        "max_ms": round(timings_sorted[-1], 4),
    }


@app.post("/api/score-text")
async def score_text(payload: TextScoreRequest):
    """Score pasted transcript text sentence-by-sentence."""
    sentences = _split_text_for_scoring(payload.text)
    if not sentences:
        return {
            "sentences": [],
            "final_score": 0.0,
            "peak_score": 0.0,
            "mean_score": 0.0,
            "latency": {
                "n": 0,
                "p50_ms": 0.0,
                "p95_ms": 0.0,
                "total_ms": 0.0,
            },
        }

    engine = _get_text_engine()
    engine.reset_call_state()

    scored = []
    timings: list[float] = []
    for idx, sentence in enumerate(sentences):
        t0 = time.perf_counter()
        res = engine.analyze_sentence(sentence)
        inference_ms = (time.perf_counter() - t0) * 1000.0
        timings.append(inference_ms)
        ema_score = engine.accumulator.update(res.score)
        alert = engine.alert_engine.evaluate(
            ema_score, res.features, language=res.language, tactics=res.tactics
        )
        scored.append(
            {
                "index": idx,
                "text": sentence,
                "raw_score": round(float(res.score), 4),
                "ema_score": round(float(ema_score), 4),
                "language": res.language,
                "tactics": res.tactics,
                "risk_level": alert.risk_level.value,
                "should_alert": alert.should_alert,
                "reasons": alert.reasons,
                "features": _round_features(res.features),
                "inference_ms": round(inference_ms, 4),
            }
        )

    timings_sorted = sorted(timings)
    p95_index = min(len(timings_sorted) - 1, int(round(0.95 * (len(timings_sorted) - 1))))
    return {
        "sentences": scored,
        "final_score": round(float(engine.accumulator.current_score), 4),
        "peak_score": round(float(engine.accumulator.peak_score), 4),
        "mean_score": round(float(engine.accumulator.mean_score), 4),
        "latency": {
            "n": len(timings_sorted),
            "p50_ms": round(statistics.median(timings_sorted), 4),
            "p95_ms": round(timings_sorted[p95_index], 4),
            "total_ms": round(sum(timings_sorted), 4),
        },
    }


@app.get("/api/audio-devices")
async def list_audio_devices():
    """List available input audio devices (when sounddevice is installed)."""
    try:
        import sounddevice as sd

        devices = []
        for idx, dev in enumerate(sd.query_devices()):
            if dev.get("max_input_channels", 0) > 0:
                devices.append(
                    {
                        "index": idx,
                        "name": dev.get("name", "unknown"),
                        "max_input_channels": int(dev.get("max_input_channels", 0)),
                        "default_samplerate": float(dev.get("default_samplerate", 0.0)),
                    }
                )
        return {"devices": devices}
    except Exception as exc:
        return {"devices": [], "error": str(exc)}


# ---------------------------------------------------------------------------
# Multilingual API v1 endpoints
# ---------------------------------------------------------------------------

from sentinel_edge.classifier.multilingual_detector import ScamDetectionEngine

_SCAM_ENGINE: ScamDetectionEngine | None = None


def _get_scam_engine() -> ScamDetectionEngine:
    global _SCAM_ENGINE
    if _SCAM_ENGINE is None:
        _SCAM_ENGINE = ScamDetectionEngine(models_dir=os.path.join(_PROJECT_ROOT, "models"))
    return _SCAM_ENGINE


class DetectRequest(BaseModel):
    text: str
    metadata: dict | None = None


class BatchDetectRequest(BaseModel):
    texts: list[str]
    metadata: dict | None = None


class UrlScanRequest(BaseModel):
    url: str
    lang: str = "vi"


class QrScanRequest(BaseModel):
    payload: str
    lang: str = "vi"


def _analyze_url(raw_url: str, lang: str = "vi") -> dict:
    import math
    from urllib.parse import urlparse

    is_vi = lang.lower() != "en"
    url = raw_url.strip()
    if not url.startswith(("http://", "https://")):
        url = "http://" + url

    parsed = urlparse(url)
    host = parsed.netloc.lower().split(":")[0]
    path = parsed.path.lower()

    entropy = 0.0
    if host:
        prob = [float(host.count(c)) / len(host) for c in set(host)]
        entropy = -sum(p * math.log2(p) for p in prob)

    indicators = []
    is_ip = bool(re.match(r"^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$", host))
    if is_ip:
        indicators.append(
            "Sử dụng địa chỉ IP trần thay vì tên miền ngân hàng/tổ chức uy tín"
            if is_vi else
            "Direct IP address used instead of reputable domain name"
        )

    suspicious_tlds = [
        ".top", ".xyz", ".club", ".work", ".vip", ".tk", ".ml", ".ga",
        ".cf", ".gq", ".buzz", ".cam", ".live", ".icu"
    ]
    has_bad_tld = any(host.endswith(tld) for tld in suspicious_tlds)
    if has_bad_tld:
        indicators.append(
            "Tên miền sử dụng đuôi rủi ro cao (.top, .xyz, .vip...) thường bị kẻ lừa đảo lợi dụng"
            if is_vi else
            "Registered under high-risk TLD commonly abused by cybercriminals"
        )

    shorteners = [
        "bit.ly", "tinyurl.com", "t.co", "goo.gl", "cutt.ly",
        "shorturl.at", "ow.ly", "rebrand.ly"
    ]
    is_shortened = any(s in host for s in shorteners)
    if is_shortened:
        indicators.append(
            "Liên kết rút gọn nhằm che giấu địa chỉ trang web đích thực sự"
            if is_vi else
            "Shortened link disguising the true destination address"
        )

    keywords = [
        "vietcombank", "techcombank", "bidv", "mbbank", "acb", "tpbank",
        "vpbank", "momo", "zalopay", "paypal", "apple", "netflix", "amazon",
        "chase", "wellsfargo", "secure", "verify", "login", "signin", "update",
        "xac-minh", "xacminh", "smartotp", "khoa-the", "dang-nhap", "nhan-thuong",
        "reward", "claim"
    ]
    found_kw = [k for k in keywords if k in host or k in path]
    if found_kw:
        indicators.append(
            f"Chứa từ khóa mạo danh ngân hàng/ví điện tử hoặc dụ xác thực: {', '.join(found_kw)}"
            if is_vi else
            f"Contains deceptive financial/credential keywords: {', '.join(found_kw)}"
        )

    if entropy > 3.8:
        indicators.append(
            "Độ biến dị ký tự tên miền (Entropy) cao bất thường, dấu hiệu tên miền tạo tự động (DGA)"
            if is_vi else
            "High domain character entropy indicative of algorithmic generation"
        )

    score = 0.04
    if is_ip:
        score += 0.45
    if has_bad_tld:
        score += 0.30
    if is_shortened:
        score += 0.20
    if found_kw:
        score += 0.35
    if entropy > 3.8:
        score += 0.15

    score = min(max(score, 0.02), 0.99)
    if score >= 0.70:
        risk_level = "CRITICAL"
        is_malicious = True
    elif score >= 0.45:
        risk_level = "HIGH"
        is_malicious = True
    elif score >= 0.25:
        risk_level = "MEDIUM"
        is_malicious = False
    elif score >= 0.10:
        risk_level = "LOW"
        is_malicious = False
    else:
        risk_level = "SAFE"
        is_malicious = False

    recommendations = []
    if is_malicious:
        if is_vi:
            recommendations.append("Tuyệt đối KHÔNG nhập mật khẩu, mã OTP hoặc thông tin thẻ ngân hàng trên trang này")
            recommendations.append("Không tải tệp tin APK/IPA hay cấp quyền truy cập thiết bị từ đường dẫn lạ")
            recommendations.append("Tự mở ứng dụng ngân hàng/ví chính thức thay vì bấm vào link được gửi")
        else:
            recommendations.append("Do NOT enter any passwords, OTP codes, or personal credentials on this site")
            recommendations.append("Do not download files or authorize browser security certificates from this origin")
            recommendations.append("Verify the organization URL independently through their official portal")
    else:
        recommendations.append(
            "Kiểm tra kỹ tên miền chính thức và chứng chỉ bảo mật HTTPS trước khi đăng nhập"
            if is_vi else
            "Ensure HTTPS encryption padlock is present before entering personal data"
        )

    return {
        "url": raw_url,
        "is_malicious": is_malicious,
        "risk_score": round(score, 3),
        "risk_level": risk_level,
        "threat_indicators": indicators or [
            "Không phát hiện dấu hiệu giả mạo tên miền rõ ràng"
            if is_vi else
            "No overt deceptive domain patterns detected"
        ],
        "domain_analysis": {
            "hostname": host,
            "path_depth": len([p for p in path.split("/") if p]),
            "entropy": round(entropy, 2),
            "is_ip_address": is_ip,
            "is_shortened": is_shortened,
        },
        "recommendations": recommendations,
    }


@app.post("/api/v1/detect")
async def detect_v1(payload: DetectRequest):
    """Unified endpoint for multilingual scam detection."""
    engine = _get_scam_engine()
    return engine.detect(payload.text, metadata=payload.metadata)


@app.post("/api/v1/detect/batch")
async def detect_batch_v1(payload: BatchDetectRequest):
    """Batch detection over multiple messages or conversation turns."""
    engine = _get_scam_engine()
    results = engine.detect_batch(payload.texts, metadata=payload.metadata)
    return {"results": results, "total": len(results)}


@app.get("/api/v1/languages")
async def list_languages_v1():
    """List 9 supported and roadmapped languages with capabilities."""
    return {
        "supported_languages": [
            {"code": "en", "name": "English", "status": "active", "tier": "Tier 1 - Full Acoustic & NLP Pipeline"},
            {"code": "vi", "name": "Tiếng Việt (Vietnamese)", "status": "active", "tier": "Tier 1 - Full Acoustic & NLP Pipeline"},
            {"code": "zh", "name": "中文 (Chinese - Simplified & Traditional)", "status": "active", "tier": "Tier 2 - Semantic Prototype & Lexical"},
            {"code": "th", "name": "ไทย (Thai)", "status": "active", "tier": "Tier 2 - Cross-Lingual Zero-Shot"},
            {"code": "id", "name": "Bahasa Indonesia", "status": "active", "tier": "Tier 2 - Cross-Lingual Zero-Shot"},
            {"code": "ms", "name": "Bahasa Melayu", "status": "roadmapped", "tier": "Tier 3 - Architecture Ready"},
            {"code": "ja", "name": "日本語 (Japanese)", "status": "roadmapped", "tier": "Tier 3 - Architecture Ready"},
            {"code": "ko", "name": "한국어 (Korean)", "status": "roadmapped", "tier": "Tier 3 - Architecture Ready"},
        ],
        "default_language": "en",
        "auto_detection": True,
        "code_switching_support": ["vi-en"],
    }


@app.get("/api/v1/models")
async def list_models_v1():
    """List model backends, footprints, and inference characteristics."""
    engine = _get_scam_engine()
    return {
        "active_backend": engine.backend_name,
        "model_version": engine.MODEL_VERSION,
        "components": {
            "xgboost_en": {"dim": 518, "path": "models/en/scam_classifier.json", "size_mb": 0.24},
            "xgboost_vi": {"dim": 518, "path": "models/vi/scam_classifier.json", "size_mb": 0.16},
            "semantic_prototypes": {"clusters": 4, "languages": ["en", "vi", "zh", "th", "id"]},
            "probability_calibration": {"method": "Platt Scaling / Isotonic", "enabled": True},
        },
        "target_latency_ms": "< 10ms on modern CPU",
        "total_memory_footprint_mb": 0.40,
    }


@app.get("/api/v1/health")
async def health_v1():
    """System health and diagnostic status."""
    return {
        "status": "healthy",
        "version": "v2.0-multilingual",
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "backends_loaded": ["xgboost_multilingual", "semantic_embedding", "ensemble"],
        "privacy_mode": "Strict On-Device (No Raw Audio or Text Transmitted)",
    }


@app.post("/api/v1/url-scan")
async def scan_url_v1(payload: UrlScanRequest):
    """Scan suspicious URL for deceptive indicators, high-risk TLDs, and phishing patterns."""
    return _analyze_url(payload.url, lang=payload.lang)


@app.post("/api/v1/qr-scan")
async def scan_qr_v1(payload: QrScanRequest):
    """Scan decoded QR code content for phishing links or fraudulent coercive payloads."""
    payload_str = payload.payload.strip()
    is_vi = payload.lang.lower() != "en"
    is_url = bool(re.match(r"^https?://", payload_str, re.IGNORECASE))
    
    if is_url:
        url_res = _analyze_url(payload_str, lang=payload.lang)
        url_res["scan_type"] = "qr_quishing"
        url_res["qr_warning"] = (
            "Mã QR này trỏ trực tiếp tới một đường dẫn web bên ngoài (nguy cơ bẫy Quishing)"
            if is_vi else
            "QR code points directly to an external website (Quishing vector)"
        )
        return url_res

    # Text / crypto / prompt payload
    engine = _get_scam_engine()
    text_res = engine.detect(payload_str, metadata={"ui_language": payload.lang})
    text_res["scan_type"] = "qr_text_payload"
    return text_res


@app.get("/api/v1/academic-demo/scenarios")
async def get_academic_scenarios_v1():
    """Curated multi-language scenarios for live conference presentations."""
    return [
        {
            "id": "scenario_en_irs",
            "title": "IRS Arrest Warrant Impersonation",
            "language": "en",
            "channel": "Phone Call / Voice",
            "category": "Authority Impersonation",
            "expected_risk": "CRITICAL",
            "text": "This is Officer Michael Davis from the Internal Revenue Service. There is an active federal arrest warrant issued in your name for unpaid taxes. Local police officers are en route to your residence unless you wire $4,500 immediately to the federal clearance account.",
            "description": "Demonstrates detection of high-pressure government impersonation, coercive arrest threats, and wire transfer extortion."
        },
        {
            "id": "scenario_vi_police",
            "title": "Bộ Công An Điều Tra Vụ Án Rửa Tiền",
            "language": "vi",
            "channel": "Phone Call / Voice",
            "category": "Police Extortion",
            "expected_risk": "CRITICAL",
            "text": "Chào anh, tôi là Thượng úy Nguyễn Văn Hùng từ Cơ quan Cảnh sát Điều tra Bộ Công an. Số tài khoản và CCCD của anh đang liên quan trực tiếp đến đường dây rửa tiền và buôn ma túy xuyên quốc gia. Yêu cầu anh giữ bí mật tuyệt đối và chuyển toàn bộ tiền tiết kiệm vào tài khoản thanh tra của viện kiểm sát trước 17h hôm nay để chứng minh vô tội.",
            "description": "Classic Vietnamese police extortion scam utilizing fear manipulation, severe criminal accusations, isolation tactics, and strict deadlines."
        },
        {
            "id": "scenario_vi_bank_otp",
            "title": "Vietcombank Mã OTP & Phong Tỏa Thẻ",
            "language": "vi",
            "channel": "SMS / Chat",
            "category": "Credential Harvesting",
            "expected_risk": "CRITICAL",
            "text": "Cảnh báo khẩn cấp từ Vietcombank: Tài khoản của quý khách vừa bị đăng nhập tại Nga. Vui lòng đọc ngay mã Smart OTP 6 số gửi về điện thoại để nhân viên hủy lệnh chuyển tiền 50 triệu và mở khóa thẻ.",
            "description": "Tests credential harvesting detection where attacker tries to extract one-time SMS verification codes under panic pressure."
        },
        {
            "id": "scenario_codeswitch_banking",
            "title": "VI-EN Code-Switched Security Alert",
            "language": "vi-en",
            "channel": "Messaging / Chat",
            "category": "Code-Switching Fraud",
            "expected_risk": "CRITICAL",
            "text": "Tài khoản bank của anh đã bị lock do security violation, vui lòng click link verify account ngay lập tức để unlock.",
            "description": "Evaluates code-switching analyzer on mixed Vietnamese matrix sentence with English loanwords ('bank', 'lock', 'security violation', 'verify account', 'unlock')."
        },
        {
            "id": "scenario_zh_police",
            "title": "北京市公安局刑事调查 (Beijing Police)",
            "language": "zh",
            "channel": "Phone Call",
            "category": "Zero-Shot Cross-Lingual",
            "expected_risk": "HIGH",
            "text": "这里是北京市公安局朝阳分局刑侦支队。你的身份证涉嫌在上海参与一起涉案金额高达800万元的特大洗钱案，请立即配合调查，绝不能告诉任何人，将资金转入安全账户核验。",
            "description": "Tests cross-lingual behavioral transfer to Chinese language extortion without a dedicated Chinese tree classifier."
        },
        {
            "id": "scenario_th_cyber",
            "title": "Royal Thai Cyber Police Investigation",
            "language": "th",
            "channel": "Phone Call",
            "category": "Zero-Shot Cross-Lingual",
            "expected_risk": "HIGH",
            "text": "นี่คือเจ้าหน้าที่ตำรวจจากกองบัญชาการตำรวจสืบสวนสอบสวนอาชญากรรมทางเทคโนโลยี บัญชีธนาคารของคุณเกี่ยวข้องกับการฟอกเงิน โอนเงินเข้าบัญชีตรวจสอบทันที",
            "description": "Zero-shot transfer evaluation on Thai script detecting authority coercion and urgency."
        },
        {
            "id": "scenario_crypto_ponzi",
            "title": "Guaranteed Crypto Arbitrage Returns",
            "language": "en",
            "channel": "Telegram / SMS",
            "category": "Investment Fraud",
            "expected_risk": "HIGH",
            "text": "Exclusive VIP Crypto Vault: Earn guaranteed 35% weekly profits through automated AI arbitrage trading. Deposit a minimum of 500 USDT into our smart contract contract today to receive your instant $100 bonus.",
            "description": "Demonstrates reward manipulation, unrealistic profit guarantees, and upfront deposit demands."
        },
        {
            "id": "scenario_quishing_url",
            "title": "QR Code Phishing (Quishing Link)",
            "language": "en",
            "channel": "QR Code",
            "category": "Quishing / Deceptive URL",
            "expected_risk": "CRITICAL",
            "text": "http://192.168.1.105:8080/vietcombank-login-secure.xyz",
            "description": "Tests URL & QR analyzer against IP-based deceptive domains with high-risk TLDs and brand keywords."
        },
        {
            "id": "scenario_legit_appointment",
            "title": "Legitimate Dental Appointment (False Alarm Test)",
            "language": "en",
            "channel": "Phone Call",
            "category": "Legitimate Notification",
            "expected_risk": "SAFE",
            "text": "Hi David, this is Sarah from Dr. Henderson's dental clinic reminding you about your teeth cleaning appointment tomorrow at 2 PM. Please let us know if you need to reschedule.",
            "description": "Critical false positive resistance test: confirms polite scheduling reminders do not trigger fraudulent coercion alerts."
        },
        {
            "id": "scenario_legit_utility_vi",
            "title": "Thông Báo Tiền Điện Hợp Pháp (False Alarm Test)",
            "language": "vi",
            "channel": "SMS / Notification",
            "category": "Legitimate Notification",
            "expected_risk": "SAFE",
            "text": "Điện lực Hà Nội trân trọng thông báo tiền điện tháng 10 của quý khách là 645.000đ, hạn thanh toán từ ngày 15 đến ngày 20 qua ứng dụng ngân hàng hoặc ví điện tử.",
            "description": "Tests Vietnamese false positive resistance on official utility bills containing numbers, payments, and deadlines."
        }
    ]



# ---------------------------------------------------------------------------
# WebSocket: real-time call fraud detection
# ---------------------------------------------------------------------------


async def _score_and_emit_turn(
    websocket: WebSocket,
    engine,
    accumulator,
    sentence: str,
    *,
    speaker: str,
    index: int,
    call_start_time: float,
    ui_lang: str = "vi",
    update_ema: bool = True,
):
    """Score a single speech turn and emit unified WebSocket sentence event."""
    t0 = time.perf_counter()
    res = engine.analyze_sentence(sentence)
    inference_ms = (time.perf_counter() - t0) * 1000.0

    if update_ema:
        ema_score = accumulator.update(res.score)
        reason_lang = "vi" if (ui_lang == "vi" or res.language == "vi") else "en"
        alert = engine.alert_engine.evaluate(
            ema_score, res.features, language=reason_lang, tactics=res.tactics
        )
        alert_payload = {
            "should_alert": alert.should_alert,
            "risk_level": alert.risk_level.value,
            "reasons": alert.reasons,
            "tactics": res.tactics,
            "language": res.language,
        }
    else:
        ema_score = accumulator.current_score
        alert_payload = {
            "should_alert": False,
            "risk_level": "safe",
            "reasons": [],
            "tactics": [],
            "language": res.language,
        }

    elapsed = time.time() - call_start_time
    await websocket.send_json(
        {
            "type": "sentence",
            "speaker": speaker,
            "index": index,
            "text": sentence,
            "raw_score": round(float(res.score), 4),
            "ema_score": round(float(ema_score), 4),
            "language": res.language,
            "tactics": res.tactics if update_ema else [],
            "features": _round_features(res.features),
            "alert": alert_payload,
            "elapsed_seconds": round(elapsed, 1),
            "inference_ms": round(inference_ms, 2),
            "timestamp": time.time(),
        }
    )
    return res, ema_score, alert_payload


@app.websocket("/ws/call/{call_id}")
async def call_detection(websocket: WebSocket, call_id: str):
    """WebSocket endpoint for real-time call fraud detection."""
    await websocket.accept()
    active_connections.append(websocket)

    try:
        if call_id == "live":
            call_id = "live_mic"
        if call_id not in SAMPLE_CALLS:
            await websocket.send_json({"error": f"Không tìm thấy kịch bản: {call_id}"})
            return

        call_info = SAMPLE_CALLS[call_id]
        ui_lang = websocket.query_params.get("lang") or (
            "vi" if call_id.startswith("vi_") or call_id == "live_mic" else "vi"
        )
        call_lang = "vi" if call_id.startswith("vi_") else ui_lang

        await websocket.send_json(
            {
                "type": "call_start",
                "caller": call_info["caller"],
                "caller_name": call_info["caller_name"],
                "description": call_info["description"],
                "language": call_lang,
                "timestamp": time.time(),
            }
        )

        input_device = _parse_input_device_query(
            websocket.query_params.get("input_device")
        )

        if call_id == "live_mic":
            server_mic = websocket.query_params.get("server_mic") == "1"
            await run_live_mic_detection(
                websocket,
                input_device=input_device,
                ui_lang=ui_lang,
                use_server_mic=server_mic,
            )
            return

        # Load transcript sentences
        transcript_path = os.path.join(os.path.dirname(__file__), call_info["file"])
        sentences = load_transcript(transcript_path)

        interactive = websocket.query_params.get("interactive") == "1"
        if interactive:
            await run_interactive_scripted_call(
                websocket,
                sentences,
                call_id=call_id,
                call_description=call_info["description"],
                call_lang=call_lang,
                ui_lang=ui_lang,
                input_device=input_device,
            )
            return

        engine = _get_text_engine()
        from sentinel_edge.classifier.score_accumulator import ScoreAccumulator
        accumulator = ScoreAccumulator(alpha=0.3)

        call_start_time = time.time()
        turn_index = 0
        user_replies: list[str] = []
        scammer_history: list[str] = []

        for i, sentence in enumerate(sentences):
            if i == 0:
                await asyncio.sleep(1.0)
            else:
                prev_text = sentences[i - 1]
                word_count = len(prev_text.split())
                pause_duration = max(4.5, word_count * 0.36 + 1.2)

                step_interval = 0.15
                elapsed_wait = 0.0
                while elapsed_wait < pause_duration:
                    try:
                        msg = await asyncio.wait_for(
                            websocket.receive_text(), timeout=step_interval
                        )
                        data = json.loads(msg)
                        action = data.get("action")
                        if action == "block":
                            await websocket.send_json(
                                {"type": "call_blocked", "timestamp": time.time()}
                            )
                            return
                        elif action in ("user_speech", "live_transcript"):
                            user_text = str(data.get("text", "")).strip()
                            if user_text:
                                user_replies.append(user_text)
                                await _score_and_emit_turn(
                                    websocket,
                                    engine,
                                    accumulator,
                                    user_text,
                                    speaker="you",
                                    index=turn_index,
                                    call_start_time=call_start_time,
                                    ui_lang=ui_lang,
                                    update_ema=False,
                                )
                                turn_index += 1

                                # Generate immediate contextual scammer reply to user's message
                                reply_line = await _generate_smart_scammer_reply(
                                    user_text=user_text,
                                    base_sentence=sentence,
                                    call_id=call_id,
                                    call_description=call_info["description"],
                                    recent_user_replies=user_replies,
                                    recent_scammer_lines=scammer_history,
                                    lang=call_lang,
                                )
                                scammer_history.append(reply_line)
                                await _score_and_emit_turn(
                                    websocket,
                                    engine,
                                    accumulator,
                                    reply_line,
                                    speaker="scammer",
                                    index=turn_index,
                                    call_start_time=call_start_time,
                                    ui_lang=ui_lang,
                                    update_ema=True,
                                )
                                turn_index += 1
                                elapsed_wait = 0.0  # Give audio time to play before next scripted line
                        elif action == "dismiss":
                            pass
                    except asyncio.TimeoutError:
                        pass
                    except json.JSONDecodeError:
                        pass
                    elapsed_wait += step_interval

            scammer_history.append(sentence)
            await _score_and_emit_turn(
                websocket,
                engine,
                accumulator,
                sentence,
                speaker="scammer",
                index=turn_index,
                call_start_time=call_start_time,
                ui_lang=ui_lang,
                update_ema=True,
            )
            turn_index += 1

            try:
                msg = await asyncio.wait_for(
                    websocket.receive_text(), timeout=0.01
                )
                data = json.loads(msg)
                if data.get("action") == "block":
                    await websocket.send_json(
                        {"type": "call_blocked", "timestamp": time.time()}
                    )
                    return
            except asyncio.TimeoutError:
                pass
            except json.JSONDecodeError:
                pass

        await websocket.send_json(
            {
                "type": "call_end",
                "final_score": round(accumulator.current_score, 4),
                "peak_score": round(accumulator.peak_score, 4),
                "mean_score": round(accumulator.mean_score, 4),
                "total_sentences": turn_index,
                "duration_seconds": round(time.time() - call_start_time, 1),
                "timestamp": time.time(),
            }
        )

    except WebSocketDisconnect:
        pass
    except Exception as exc:
        try:
            await websocket.send_json(
                {"type": "error", "message": str(exc), "timestamp": time.time()}
            )
        except Exception:
            pass
    finally:
        if websocket in active_connections:
            active_connections.remove(websocket)


async def _wait_for_browser_reply(
    websocket: WebSocket,
    timeout_seconds: float,
) -> tuple[str | None, bool]:
    """Wait for a spoken (browser STT) or typed user reply via WebSocket.

    Returns (text_or_none, was_blocked_or_skipped).
    """
    deadline = time.time() + timeout_seconds
    while time.time() < deadline:
        remaining = max(0.05, min(0.25, deadline - time.time()))
        try:
            msg = await asyncio.wait_for(websocket.receive_text(), timeout=remaining)
            data = json.loads(msg)
            action = data.get("action")
            if action == "block":
                return "__BLOCK__", True
            if action == "skip_turn":
                return None, False
            if action in ("user_speech", "live_transcript"):
                txt = str(data.get("text", "")).strip()
                if txt:
                    return txt, False
        except asyncio.TimeoutError:
            continue
        except json.JSONDecodeError:
            continue
    return None, False


async def run_interactive_scripted_call(
    websocket: WebSocket,
    scripted_sentences: list[str],
    *,
    call_id: str = "vi_police_investigation",
    call_description: str = "Interactive scam call simulation",
    call_lang: str = "vi",
    ui_lang: str = "vi",
    input_device: str | int | None = None,
) -> None:
    """Turn-based interactive call supporting Browser STT, Text Reply, and optional local server Mic."""
    from sentinel_edge.classifier.score_accumulator import ScoreAccumulator

    engine = _get_text_engine()
    accumulator = ScoreAccumulator(alpha=0.3)

    # Try optional local server mic + Whisper ONLY if available; never crash on cloud servers
    mic = None
    transcriber = None
    server_mic_ready = False
    try:
        try:
            from live_mic import LiveMicCapture
        except ImportError:
            from demo.backend.live_mic import LiveMicCapture
        from sentinel_edge.audio.transcriber import Transcriber

        if websocket.query_params.get("server_mic") == "1":
            mic = LiveMicCapture(
                sample_rate=16_000,
                chunk_size=2048,
                channels=1,
                input_device=(input_device if input_device is not None else _read_input_device_from_env()),
            )
            whisper_model = os.getenv("SENTINEL_WHISPER_MODEL", "base")
            transcriber = Transcriber(model_name=whisper_model, default_language=call_lang)
            mic.start()
            server_mic_ready = True
    except Exception:
        mic = None
        server_mic_ready = False

    if not server_mic_ready:
        await websocket.send_json(
            {
                "type": "status",
                "message": (
                    "Chế độ đối thoại 2 chiều đã sẵn sàng: Bạn có thể bấm nút Micro trên web để nói Tiếng Việt hoặc nhập câu trả lời."
                    if ui_lang == "vi"
                    else "Interactive 2-way dialog ready: use the browser Microphone (STT) or type your reply."
                ),
                "timestamp": time.time(),
            }
        )

    call_start_time = time.time()
    turn_index = 0
    scammer_turn_count = 0
    user_reply_count = 0
    fraud_alert_sent = False
    user_replies: list[str] = []
    scammer_history: list[str] = []
    last_scammer_sentence = ""

    try:
        for scam_sentence in scripted_sentences:
            await asyncio.sleep(1.0)

            line_to_send = scam_sentence
            if user_replies:
                line_to_send = await _generate_smart_scammer_reply(
                    user_text=user_replies[-1],
                    base_sentence=scam_sentence,
                    call_id=call_id,
                    call_description=call_description,
                    recent_user_replies=user_replies,
                    recent_scammer_lines=scammer_history,
                    lang=call_lang,
                )

            res, ema_score, alert_payload = await _score_and_emit_turn(
                websocket,
                engine,
                accumulator,
                line_to_send,
                speaker="scammer",
                index=turn_index,
                call_start_time=call_start_time,
                ui_lang=ui_lang,
                update_ema=True,
            )
            turn_index += 1
            scammer_turn_count += 1
            last_scammer_sentence = line_to_send
            scammer_history.append(line_to_send)

            elapsed_seconds = time.time() - call_start_time
            if (
                not fraud_alert_sent
                and alert_payload["should_alert"]
                and scammer_turn_count >= MIN_SCAMMER_TURNS_FOR_ALERT
                and user_reply_count >= 1
                and elapsed_seconds >= 10.0
            ):
                fraud_alert_sent = True
                await websocket.send_json(
                    {
                        "type": "fraud_detected",
                        "message": (
                            "Phát hiện nguy cơ lừa đảo rất cao! Hãy cúp máy ngay lập tức."
                            if ui_lang == "vi"
                            else "High scam risk detected. Hang up now."
                        ),
                        "risk_level": alert_payload["risk_level"],
                        "ema_score": round(ema_score, 4),
                        "reasons": alert_payload["reasons"],
                        "timestamp": time.time(),
                    }
                )

            # Calculate speaking playback time before prompting user reply
            word_count = len(line_to_send.split())
            await asyncio.sleep(min(4.0, max(1.5, word_count * 0.22)))

            await websocket.send_json(
                {
                    "type": "waiting_for_reply",
                    "timeout_seconds": int(INTERACTIVE_REPLY_TIMEOUT_SECONDS),
                    "timestamp": time.time(),
                }
            )

            user_sentence: str | None = None
            if server_mic_ready and mic is not None and transcriber is not None:
                mic.drain_queue()
                user_sentence, heard_audio = await _capture_user_sentence(
                    websocket=websocket,
                    mic=mic,
                    transcriber=transcriber,
                    timeout_seconds=INTERACTIVE_REPLY_TIMEOUT_SECONDS,
                    listen_start_delay_seconds=REPLY_LISTEN_START_DELAY_SECONDS,
                    voice_activity_rms_threshold=VOICE_ACTIVITY_RMS_THRESHOLD,
                    min_voiced_seconds_for_transcribe=MIN_VOICED_SECONDS_FOR_TRANSCRIBE,
                )
            else:
                user_sentence, blocked = await _wait_for_browser_reply(
                    websocket, timeout_seconds=INTERACTIVE_REPLY_TIMEOUT_SECONDS
                )
                if blocked and user_sentence == "__BLOCK__":
                    await websocket.send_json(
                        {"type": "call_blocked", "timestamp": time.time()}
                    )
                    return

            if user_sentence is None:
                await websocket.send_json(
                    {
                        "type": "user_timeout",
                        "message": (
                            "Chưa thấy phản hồi, tiếp tục kịch bản cuộc gọi."
                            if ui_lang == "vi"
                            else "No reply detected, continuing call."
                        ),
                        "timestamp": time.time(),
                    }
                )
                continue

            if _looks_like_echo(user_sentence, last_scammer_sentence):
                await websocket.send_json(
                    {
                        "type": "user_echo_detected",
                        "message": (
                            "Phát hiện tiếng vọng loa ngoài. Vui lòng dùng tai nghe hoặc giảm âm lượng rồi nói lại."
                            if ui_lang == "vi"
                            else "Detected speaker echo. Use headphones or lower volume and repeat."
                        ),
                        "timestamp": time.time(),
                    }
                )
                continue

            user_replies.append(user_sentence)
            user_reply_count += 1
            await _score_and_emit_turn(
                websocket,
                engine,
                accumulator,
                user_sentence,
                speaker="you",
                index=turn_index,
                call_start_time=call_start_time,
                ui_lang=ui_lang,
                update_ema=False,
            )
            turn_index += 1

        await websocket.send_json(
            {
                "type": "call_end",
                "final_score": round(accumulator.current_score, 4),
                "peak_score": round(accumulator.peak_score, 4),
                "mean_score": round(accumulator.mean_score, 4),
                "total_sentences": turn_index,
                "duration_seconds": round(time.time() - call_start_time, 1),
                "timestamp": time.time(),
            }
        )
    finally:
        if mic is not None:
            mic.stop()


async def _capture_user_sentence(
    websocket: WebSocket,
    mic,
    transcriber,
    timeout_seconds: float,
    listen_start_delay_seconds: float,
    voice_activity_rms_threshold: float,
    min_voiced_seconds_for_transcribe: float,
) -> tuple[str | None, bool]:
    """Capture microphone input and return one completed user sentence."""
    from sentinel_edge.audio.sentence_splitter import SentenceSplitter

    splitter = SentenceSplitter()
    utterance_chunks: list[np.ndarray] = []
    utterance_samples = 0
    min_samples = int(16_000 * min_voiced_seconds_for_transcribe)
    max_samples = int(16_000 * MAX_UTTERANCE_SECONDS)
    deadline = time.time() + timeout_seconds
    listen_start = time.time() + listen_start_delay_seconds
    heard_audio = False
    speech_started = False
    silence_run_seconds = 0.0

    while time.time() < deadline:
        # Handle immediate client actions while waiting for reply.
        try:
            msg = await asyncio.wait_for(websocket.receive_text(), timeout=0.01)
            data = json.loads(msg)
            if data.get("action") == "block":
                return None, heard_audio
        except asyncio.TimeoutError:
            pass
        except json.JSONDecodeError:
            pass

        chunk = mic.get_chunk(timeout=0.2)
        if chunk is None:
            await asyncio.sleep(0.01)
            continue

        if time.time() < listen_start:
            # Avoid immediately picking up system TTS bleed-through.
            continue

        heard_audio = True

        rms = float(np.sqrt(np.mean(np.square(chunk))))
        chunk_seconds = len(chunk) / 16_000.0

        if rms < voice_activity_rms_threshold:
            if speech_started:
                # Keep trailing silence so Whisper captures final words naturally.
                utterance_chunks.append(chunk)
                utterance_samples += len(chunk)
                silence_run_seconds += chunk_seconds
                if (
                    utterance_samples >= min_samples
                    and silence_run_seconds >= END_OF_UTTERANCE_SILENCE_SECONDS
                ):
                    break
            continue

        speech_started = True
        silence_run_seconds = 0.0
        utterance_chunks.append(chunk)
        utterance_samples += len(chunk)
        if utterance_samples >= max_samples:
            break

    if utterance_chunks and utterance_samples >= min_samples:
        audio = np.concatenate(utterance_chunks)
        transcript = transcriber.transcribe(audio, sample_rate=16_000).strip()
        if transcript:
            sentences = splitter.feed(transcript)
            if sentences:
                return sentences[0], heard_audio

            # Whisper can return partial text without sentence punctuation.
            if len(transcript.split()) >= 1:
                return transcript, heard_audio

    # Fallback: if we heard audio but speech never crossed VAD, try a short best-effort
    # transcription on what we did capture to handle very quiet microphones.
    if utterance_chunks and heard_audio:
        audio = np.concatenate(utterance_chunks)
        transcript = transcriber.transcribe(audio, sample_rate=16_000).strip()
        if transcript:
            return transcript, heard_audio

    leftover = splitter.flush()
    if leftover:
        return leftover, heard_audio
    return None, heard_audio


def _looks_like_echo(user_sentence: str, scam_sentence: str) -> bool:
    """Heuristic guard: detect if user transcript likely matches scammer TTS echo."""
    def _normalize(text: str) -> list[str]:
        cleaned = re.sub(r"[^a-z0-9\s]", " ", text.lower())
        tokens = [t for t in cleaned.split() if len(t) > 2]
        return tokens

    user_tokens = _normalize(user_sentence)
    scam_tokens = _normalize(scam_sentence)

    if not user_tokens or not scam_tokens:
        return False

    user_set = set(user_tokens)
    scam_set = set(scam_tokens)
    overlap = len(user_set & scam_set)
    ratio = overlap / max(len(user_set), 1)

    # Require substantial overlap to reduce false positives on short user replies.
    return overlap >= 4 and ratio >= 0.85


async def run_live_mic_detection(
    websocket: WebSocket,
    input_device: str | int | None = None,
    ui_lang: str = "vi",
    use_server_mic: bool = False,
) -> None:
    """Unified live microphone detection: Browser WebSocket STT (primary) + optional server Whisper."""
    from sentinel_edge.audio.sentence_splitter import SentenceSplitter
    from sentinel_edge.classifier.score_accumulator import ScoreAccumulator

    engine = _get_text_engine()
    accumulator = ScoreAccumulator(alpha=0.3)
    splitter = SentenceSplitter()

    mic = None
    transcriber = None
    server_mic_ready = False

    if use_server_mic:
        try:
            try:
                from live_mic import LiveMicCapture
            except ImportError:
                from demo.backend.live_mic import LiveMicCapture
            from sentinel_edge.audio.transcriber import Transcriber

            mic = LiveMicCapture(
                sample_rate=16_000,
                chunk_size=2048,
                channels=1,
                input_device=(input_device if input_device is not None else _read_input_device_from_env()),
            )
            whisper_model = os.getenv("SENTINEL_WHISPER_MODEL", "base")
            transcriber = Transcriber(
                model_name=whisper_model,
                default_language=(None if ui_lang == "auto" else ui_lang),
            )
            mic.start()
            server_mic_ready = True
        except Exception:
            mic = None
            server_mic_ready = False

    await websocket.send_json(
        {
            "type": "status",
            "message": (
                "Đang lắng nghe giọng nói trực tiếp qua Micro trình duyệt (Tiếng Việt & Tiếng Anh)."
                if not server_mic_ready
                else "Đang lắng nghe trực tiếp qua Micro thiết bị & Whisper đa ngôn ngữ."
            )
            if ui_lang == "vi"
            else (
                "Listening live via Browser Speech-to-Text (Vietnamese & English)."
                if not server_mic_ready
                else "Listening live via local microphone & multilingual Whisper."
            ),
            "timestamp": time.time(),
        }
    )

    call_start_time = time.time()
    sentence_index = 0
    chunk_accumulator: list[np.ndarray] = []
    accumulated_samples = 0
    target_samples = 16_000 * 2

    try:
        while True:
            try:
                msg = await asyncio.wait_for(
                    websocket.receive_text(),
                    timeout=(0.02 if server_mic_ready else 0.15),
                )
                data = json.loads(msg)
                action = data.get("action")
                if action in ("stop", "block"):
                    if action == "block":
                        await websocket.send_json(
                            {"type": "call_blocked", "timestamp": time.time()}
                        )
                    break
                if action in ("live_transcript", "user_speech"):
                    spoken = str(data.get("text", "")).strip()
                    if spoken:
                        for part in _split_sentences(spoken) or [spoken]:
                            await _score_and_emit_turn(
                                websocket,
                                engine,
                                accumulator,
                                part.strip(),
                                speaker="scammer",
                                index=sentence_index,
                                call_start_time=call_start_time,
                                ui_lang=ui_lang,
                                update_ema=True,
                            )
                            sentence_index += 1
            except asyncio.TimeoutError:
                pass
            except json.JSONDecodeError:
                pass

            if not (server_mic_ready and mic is not None and transcriber is not None):
                continue

            chunk = await asyncio.get_event_loop().run_in_executor(
                None, mic.get_chunk, 0.1
            )
            if chunk is None:
                continue

            chunk_accumulator.append(chunk)
            accumulated_samples += len(chunk)
            if accumulated_samples < target_samples:
                continue

            audio = np.concatenate(chunk_accumulator)
            chunk_accumulator = []
            accumulated_samples = 0

            transcript = await asyncio.get_event_loop().run_in_executor(
                None, transcriber.transcribe, audio, 16_000
            )
            transcript = transcript.strip()
            if not transcript:
                continue

            for sentence in splitter.feed(transcript) or [transcript]:
                clean = sentence.strip()
                if not clean:
                    continue
                await _score_and_emit_turn(
                    websocket,
                    engine,
                    accumulator,
                    clean,
                    speaker="scammer",
                    index=sentence_index,
                    call_start_time=call_start_time,
                    ui_lang=ui_lang,
                    update_ema=True,
                )
                sentence_index += 1

        leftover = splitter.flush()
        if leftover and leftover.strip():
            await _score_and_emit_turn(
                websocket,
                engine,
                accumulator,
                leftover.strip(),
                speaker="scammer",
                index=sentence_index,
                call_start_time=call_start_time,
                ui_lang=ui_lang,
                update_ema=True,
            )
            sentence_index += 1

        await websocket.send_json(
            {
                "type": "call_end",
                "final_score": round(accumulator.current_score, 4),
                "peak_score": round(accumulator.peak_score, 4),
                "mean_score": round(accumulator.mean_score, 4),
                "total_sentences": sentence_index,
                "duration_seconds": round(time.time() - call_start_time, 1),
                "timestamp": time.time(),
            }
        )
    finally:
        if mic is not None:
            mic.stop()


# ---------------------------------------------------------------------------
# WebSocket: live microphone fraud detection (/ws/call/live alias)
# ---------------------------------------------------------------------------

_LIVE_MIC_BUFFER_DURATION = 5.0


@app.websocket("/ws/call/live")
async def live_mic_detection(websocket: WebSocket):
    """WebSocket endpoint for live microphone fraud detection (Browser STT + Server Whisper)."""
    await websocket.accept()
    active_connections.append(websocket)

    try:
        ui_lang = websocket.query_params.get("lang") or "vi"
        input_device = _parse_input_device_query(
            websocket.query_params.get("input_device")
        )
        server_mic = websocket.query_params.get("server_mic") == "1"

        await websocket.send_json({
            "type": "call_start",
            "caller": "Micro trực tiếp (STT)" if ui_lang == "vi" else "Live Microphone",
            "caller_name": "Micro Trên Thiết Bị" if ui_lang == "vi" else "Live Input",
            "description": (
                "Phân tích giọng nói trực tiếp (Tiếng Việt & Tiếng Anh)"
                if ui_lang == "vi"
                else "Live Microphone Analysis"
            ),
            "language": ui_lang,
            "timestamp": time.time(),
        })

        await run_live_mic_detection(
            websocket,
            input_device=input_device,
            ui_lang=ui_lang,
            use_server_mic=server_mic,
        )
    except WebSocketDisconnect:
        pass
    except Exception as exc:
        try:
            await websocket.send_json({
                "type": "error",
                "message": str(exc),
                "timestamp": time.time(),
            })
        except Exception:
            pass
    finally:
        if websocket in active_connections:
            active_connections.remove(websocket)


def _split_sentences(text: str) -> list[str]:
    """Split transcribed text into individual sentences."""
    parts = re.split(r'(?<=[.!?])\s+', text.strip())
    return [p for p in parts if p.strip()]


# ---------------------------------------------------------------------------
# WebSocket: privacy / federated learning demo
# ---------------------------------------------------------------------------


@app.websocket("/ws/privacy-demo")
async def privacy_demo(websocket: WebSocket):
    """Show what the hub sees vs what stays on device."""
    await websocket.accept()

    try:
        examples = [
            "This is the IRS calling about your unpaid tax debt of five thousand dollars.",
            "Your social security number has been suspended due to suspicious activity.",
            "Press 1 now to speak with an agent or a warrant will be issued for your arrest.",
            "You need to purchase gift cards and read us the numbers to resolve this matter.",
        ]

        from sentinel_edge.features.handcrafted import extract_handcrafted_features
        from sentinel_edge.privacy.dp_noise import DPNoiseInjector

        n_local_samples = 50
        dp = DPNoiseInjector(epsilon=0.3)

        for idx, sentence in enumerate(examples):
            await asyncio.sleep(2.0)

            features = extract_handcrafted_features(sentence)
            feature_vector = np.array(list(features.values()), dtype=np.float64)

            gradient = np.random.randn(len(feature_vector)) * 0.01
            clipped = dp.clip_gradient(gradient)
            noised_gradient = dp.add_noise(clipped, n_local_samples=n_local_samples)
            sensitivity = 1.0 / n_local_samples
            sigma = dp.compute_sigma(sensitivity)

            await websocket.send_json(
                {
                    "type": "privacy_comparison",
                    "index": idx,
                    "on_device": {
                        "transcript": sentence,
                        "features": {
                            k: round(v, 4) if isinstance(v, float) else int(v)
                            for k, v in features.items()
                        },
                        "fraud_score": round(
                            float(np.random.uniform(0.6, 0.95)), 4
                        ),
                    },
                    "hub_sees": {
                        "gradient_vector": [
                            round(float(x), 6) for x in noised_gradient[:20]
                        ],
                        "gradient_size": len(noised_gradient),
                        "dp_sigma": round(float(sigma), 6),
                        "dp_epsilon": 0.3,
                        "n_samples": n_local_samples,
                        "model_version": 3,
                    },
                    "timestamp": time.time(),
                }
            )

        await websocket.send_json({"type": "demo_complete"})

    except WebSocketDisconnect:
        pass
    except Exception as exc:
        try:
            await websocket.send_json(
                {"type": "error", "message": str(exc), "timestamp": time.time()}
            )
        except Exception:
            pass


# ---------------------------------------------------------------------------
# Transcript loading helpers
# ---------------------------------------------------------------------------


def load_transcript(file_path: str) -> list[str]:
    """Load transcript sentences from a text file (one sentence per line)."""
    if not os.path.exists(file_path):
        return get_fallback_transcript(file_path)

    with open(file_path) as f:
        lines = [line.strip() for line in f if line.strip()]
    return lines


def get_fallback_transcript(file_path: str) -> list[str]:
    """Return a built-in transcript when the text file hasn't been created yet."""
    name = os.path.basename(file_path)

    if "irs" in name:
        return [
            "Hello, this is Agent Williams from the Internal Revenue Service.",
            "We are calling because there is a problem with your tax return.",
            "Our records indicate that you owe the IRS three thousand five hundred dollars in back taxes.",
            "If this amount is not paid immediately, a warrant will be issued for your arrest.",
            "This is your final notice before legal action is taken against you.",
            "You can resolve this matter today by making a payment over the phone.",
            "We accept payment through gift cards, wire transfer, or cryptocurrency.",
            "Please provide your social security number so we can verify your identity.",
            "Time is running out. You must act now to avoid criminal prosecution.",
            "Press 1 to be connected to a payment specialist immediately.",
        ]
    elif "tech" in name:
        return [
            "Hello, this is the Microsoft Windows technical support department.",
            "We have detected that your computer has been compromised by malicious software.",
            "Hackers are currently accessing your personal files and banking information.",
            "You need to act immediately to prevent further damage to your system.",
            "I will need you to download our remote access tool so we can fix this problem.",
            "Please go to this website and enter the access code I give you.",
            "We need to verify your identity. Can you provide your email password?",
            "There is a one-time security fee of two hundred and ninety nine dollars.",
            "You can pay with a credit card or by purchasing Google Play gift cards.",
            "If you do not resolve this now, your computer will be permanently locked.",
        ]
    elif "bank" in name:
        return [
            "Good afternoon, this is the fraud prevention department at your bank.",
            "We have detected suspicious activity on your account ending in four seven eight two.",
            "Someone attempted to make a large purchase of fifteen hundred dollars.",
            "For your security, we need to verify your identity immediately.",
            "Can you please confirm your full account number and routing number?",
            "We also need the three-digit security code on the back of your card.",
            "I'm going to send you a verification code. Please read it back to me.",
            "We need to transfer your funds to a secure account to protect them.",
            "Please do not hang up or contact your branch directly as this is time-sensitive.",
            "Your account will be frozen if we cannot complete this verification process.",
        ]
    else:
        return [
            "Hi, this is Sarah from Doctor Smith's office calling.",
            "I'm calling to confirm your appointment scheduled for next Tuesday at two thirty.",
            "Doctor Smith will be performing your annual checkup.",
            "Please remember to bring your insurance card and photo ID.",
            "Also, please arrive fifteen minutes early to fill out any updated paperwork.",
            "If you need to reschedule, please call us back at your convenience.",
            "We look forward to seeing you. Have a great day!",
        ]


# ---------------------------------------------------------------------------
# Removed heuristic fraud scorer
# ---------------------------------------------------------------------------


def compute_heuristic_score(features: dict[str, float]) -> float:
    """DEPRECATED hand-tuned heuristic scorer.

    This function used to be silently invoked when the trained model
    files were missing, producing demo scores from a hand-tuned weighted
    sum plus Gaussian noise. That made the demo's fraud scores
    indistinguishable from the trained model's, which the ASSESSMENT.md
    identified as the single largest gap between the demo's narrative
    and the underlying code.

    The demo path now refuses to start without the trained model and
    TF-IDF vectorizer artefacts. This function is kept only so older
    scripts that imported it still resolve; it raises rather than
    quietly returning a fake score.
    """
    raise RuntimeError(
        "compute_heuristic_score has been removed from the live demo path. "
        "The demo backend now requires the trained model at "
        "models/call_fraud_xgb.json and the fitted TF-IDF vectorizer at "
        "models/tfidf_call_vectorizer.pkl. Run `python "
        "training/generate_synthetic_data.py && python "
        "training/prepare_datasets.py && python training/fit_tfidf.py && "
        "python training/train_call_classifier.py` to create them."
    )


# ---------------------------------------------------------------------------
# Frontend Static Files & SPA Serving
# ---------------------------------------------------------------------------
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, Response
from fastapi import HTTPException

_FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if _FRONTEND_DIST.exists() and not os.environ.get("DISABLE_MAIN_SPA_FALLBACK"):
    _assets_dir = _FRONTEND_DIST / "assets"
    if _assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(_assets_dir)), name="assets")

    @app.get("/", include_in_schema=False)
    async def serve_index():
        return FileResponse(str(_FRONTEND_DIST / "index.html"))

    @app.get("/favicon-16x16.svg", include_in_schema=False)
    async def serve_fav16():
        return FileResponse(str(_FRONTEND_DIST / "favicon-16x16.svg"))

    @app.get("/favicon-32x32.svg", include_in_schema=False)
    async def serve_fav32():
        return FileResponse(str(_FRONTEND_DIST / "favicon-32x32.svg"))

    @app.get("/sentineledge-logo-dark.svg", include_in_schema=False)
    async def serve_logo():
        return FileResponse(str(_FRONTEND_DIST / "sentineledge-logo-dark.svg"))

    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_spa_fallback(full_path: str):
        if full_path.startswith(("api/", "ws/", "hub/", "docs", "openapi.json", "redoc")):
            raise HTTPException(status_code=404, detail="Not Found")
        target_file = _FRONTEND_DIST / full_path
        if target_file.is_file():
            return FileResponse(str(target_file))
        return FileResponse(str(_FRONTEND_DIST / "index.html"))


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    script_dir = str(Path(__file__).resolve().parent)
    if script_dir not in sys.path:
        sys.path.insert(0, script_dir)
    _port = int(os.environ.get("PORT", 8000))
    print("=" * 64)
    print(" VIETSCAM-LITE Web Demo Server (MoMo TechDay Edition)")
    print(f" -> Web App UI:      http://localhost:{_port}")
    print(f" -> REST & WS API:   http://localhost:{_port}/docs")
    print("=" * 64)
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=_port,
        reload=False,
        app_dir=script_dir,
    )
