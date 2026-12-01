import { useState, useCallback, useRef, useEffect } from 'react'
import { Shield, Radio, Lock, Activity, Cpu, Gauge, Server, Zap, Send, Loader2, FileText, Globe, Mic, MicOff, MessageCircle, Presentation } from 'lucide-react'
import PhoneSimulator from './components/PhoneSimulator'
import CallScreen from './components/CallScreen'
import TranscriptPanel from './components/TranscriptPanel'
import ScoreGauge from './components/ScoreGauge'
import FeatureBreakdown from './components/FeatureBreakdown'
import DemoControls from './components/DemoControls'
import PrivacyDemo from './components/PrivacyDemo'
import CallHistory from './components/CallHistory'
import type { CallHistoryEntry } from './components/CallHistory'
import { useWebSocket } from './hooks/useWebSocket'
import { useSpeechRecognition } from './hooks/useSpeechRecognition'
import PrivacyDashboard from './components/PrivacyDashboard'
import MultilingualTextScanner from './components/MultilingualTextScanner'
import UrlQrScanner from './components/UrlQrScanner'
import { PitchDeckOverview } from './components/PitchDeckOverview'
import {
  localizeCallDescription,
  localizeCallerName,
  localizeFeatureName,
  localizeTacticName,
  getQuickReplyChips,
} from './utils/i18n'

// -------- Sample call scripts --------
interface ScriptLine {
  text: string
  score: number
  features: Record<string, number>
}

interface AvailableCall {
  id: string
  description: string
  caller?: string
  caller_name?: string
}

interface LatencyStats {
  source: string
  backend: string
  n: number
  p50_ms: number
  p95_ms: number
}

interface CustomScoreSentence {
  index: number
  text: string
  raw_score: number
  ema_score: number
  risk_level: string
  should_alert: boolean
  reasons: string[]
  features: Record<string, number>
  inference_ms: number
}

interface CustomScoreResult {
  sentences: CustomScoreSentence[]
  final_score: number
  peak_score: number
  mean_score: number
  latency: {
    n: number
    p50_ms: number
    p95_ms: number
    total_ms: number
  }
}

const SAMPLE_CALLS: Record<string, { description: string; lines: ScriptLine[] }> = {
  irs_scam: {
    description: 'IRS Scam Call',
    lines: [
      { text: "Hello, this is Officer James Wilson from the Internal Revenue Service.", score: 0.15, features: { urgency: 0.1, financial_terms: 0.2, authority_claim: 0.3 } },
      { text: "We have detected a serious issue with your tax filing for the previous year.", score: 0.25, features: { urgency: 0.2, financial_terms: 0.3, authority_claim: 0.3, threat_language: 0.1 } },
      { text: "There is an outstanding balance of $4,789 that must be resolved immediately.", score: 0.42, features: { urgency: 0.5, financial_terms: 0.7, specific_amount: 0.6, time_pressure: 0.4 } },
      { text: "If this is not paid today, a warrant will be issued for your arrest.", score: 0.68, features: { urgency: 0.9, threat_language: 0.8, time_pressure: 0.9, authority_claim: 0.5 } },
      { text: "You need to purchase Google Play gift cards worth $4,789 and read me the codes.", score: 0.85, features: { urgency: 0.8, financial_terms: 0.9, gift_card_mention: 1.0, unusual_payment: 1.0 } },
      { text: "This is the only way to avoid criminal prosecution. Do it now.", score: 0.92, features: { urgency: 1.0, threat_language: 0.95, time_pressure: 1.0, coercion: 0.9, unusual_payment: 0.8 } },
      { text: "Are you at the store yet? You need to hurry, the deadline is in one hour.", score: 0.95, features: { urgency: 1.0, time_pressure: 1.0, coercion: 0.85, unusual_payment: 0.7 } },
    ],
  },
  tech_support: {
    description: 'Tech Support Scam',
    lines: [
      { text: "Hi, this is Mike from Microsoft Technical Support department.", score: 0.12, features: { authority_claim: 0.3, tech_jargon: 0.1 } },
      { text: "We have detected that your computer has been compromised by a virus.", score: 0.28, features: { urgency: 0.3, tech_jargon: 0.4, fear_induction: 0.3 } },
      { text: "Hackers are currently stealing your personal information as we speak.", score: 0.45, features: { urgency: 0.6, fear_induction: 0.7, time_pressure: 0.5 } },
      { text: "I need you to download a remote access tool so I can fix this for you.", score: 0.62, features: { urgency: 0.5, remote_access: 0.9, tech_jargon: 0.5, trust_request: 0.6 } },
      { text: "Please go to this website and enter your computer password when prompted.", score: 0.78, features: { credential_request: 0.95, remote_access: 0.8, trust_request: 0.7 } },
      { text: "Now I also need your bank details to process the security deposit of $299.", score: 0.91, features: { financial_terms: 0.9, credential_request: 0.8, specific_amount: 0.7, trust_request: 0.6 } },
    ],
  },
  bank_fraud: {
    description: 'Bank Fraud Call',
    lines: [
      { text: "Good afternoon, this is the fraud prevention department at First National Bank.", score: 0.10, features: { authority_claim: 0.3, financial_terms: 0.2 } },
      { text: "We noticed some suspicious activity on your account ending in 4821.", score: 0.22, features: { authority_claim: 0.3, financial_terms: 0.4, specific_detail: 0.3 } },
      { text: "Someone attempted to make a purchase of $2,340 at an electronics store.", score: 0.30, features: { financial_terms: 0.5, urgency: 0.3, specific_amount: 0.4 } },
      { text: "To verify your identity, I need you to confirm your full Social Security number.", score: 0.65, features: { credential_request: 0.95, authority_claim: 0.4, pii_request: 0.9 } },
      { text: "I also need your online banking password and the PIN for your debit card.", score: 0.88, features: { credential_request: 1.0, pii_request: 1.0, financial_terms: 0.7 } },
      { text: "Please also share the verification code that was just sent to your phone.", score: 0.93, features: { credential_request: 0.9, mfa_bypass: 1.0, urgency: 0.6 } },
    ],
  },
  legitimate: {
    description: 'Legitimate Call',
    lines: [
      { text: "Hi, this is Sarah from Dr. Thompson's office calling about your appointment.", score: 0.03, features: { authority_claim: 0.05 } },
      { text: "We have you scheduled for next Tuesday at 2:30 PM for your annual checkup.", score: 0.02, features: {} },
      { text: "I wanted to confirm that the time still works for you.", score: 0.01, features: {} },
      { text: "Also, please remember to bring your insurance card and a photo ID.", score: 0.04, features: { pii_request: 0.05 } },
      { text: "If you need to reschedule, you can call us back at the number on our website.", score: 0.02, features: {} },
      { text: "Thank you, and we look forward to seeing you next week. Have a great day!", score: 0.01, features: {} },
    ],
  },
  crypto_investment: {
    description: 'Crypto Investment Scam',
    lines: [
      { text: "This is Rachel from Digital Asset Partners calling about your portfolio invitation.", score: 0.16, features: { authority_claim: 0.2, financial_terms: 0.35 } },
      { text: "Our private crypto fund has guaranteed returns if you act before the market closes.", score: 0.48, features: { financial_terms: 0.8, urgency: 0.6, time_pressure: 0.5 } },
      { text: "Transfer five thousand dollars today and I can lock your account bonus.", score: 0.74, features: { financial_terms: 0.9, specific_amount: 0.8, time_pressure: 0.8 } },
      { text: "Do not discuss this with your bank because they may block the investment window.", score: 0.86, features: { coercion: 0.8, trust_request: 0.7, financial_terms: 0.8 } },
    ],
  },
  grandparent: {
    description: 'Grandparent Scam',
    lines: [
      { text: "Grandma, it is me, and I am in serious trouble after a car accident.", score: 0.28, features: { urgency: 0.5, fear_induction: 0.5 } },
      { text: "Please do not tell Mom or Dad because I am embarrassed and scared.", score: 0.52, features: { coercion: 0.7, urgency: 0.5 } },
      { text: "The lawyer needs three thousand dollars in gift cards before I can be released.", score: 0.83, features: { unusual_payment: 1.0, gift_card_mention: 1.0, specific_amount: 0.8 } },
      { text: "Read the card numbers to the lawyer right now so they can close the case.", score: 0.91, features: { urgency: 0.9, credential_request: 0.7, unusual_payment: 0.9 } },
    ],
  },
  amazon_refund: {
    description: 'Amazon Refund Scam',
    lines: [
      { text: "This is Amazon billing support about a mistaken refund on your account.", score: 0.18, features: { authority_claim: 0.3, financial_terms: 0.35 } },
      { text: "We accidentally credited you two thousand dollars and need remote access to correct it.", score: 0.66, features: { remote_access: 0.9, financial_terms: 0.8, specific_amount: 0.7 } },
      { text: "Log in to your bank while I am connected so I can verify the reversal.", score: 0.88, features: { credential_request: 0.9, remote_access: 0.9, trust_request: 0.8 } },
      { text: "If you disconnect, the refund will be marked as theft on your account.", score: 0.93, features: { threat_language: 0.9, urgency: 0.9, coercion: 0.8 } },
    ],
  },
  utility_shutoff: {
    description: 'Utility Shutoff Scam',
    lines: [
      { text: "This is the utility company calling about an overdue balance on your service.", score: 0.18, features: { authority_claim: 0.3, financial_terms: 0.35 } },
      { text: "Your electricity will be disconnected in forty five minutes unless payment is posted.", score: 0.69, features: { urgency: 0.9, time_pressure: 0.9, threat_language: 0.6 } },
      { text: "We cannot accept a card now, but a prepaid voucher will stop the shutoff.", score: 0.82, features: { unusual_payment: 0.95, financial_terms: 0.8, time_pressure: 0.8 } },
      { text: "Stay on the line and read the voucher numbers as soon as you buy them.", score: 0.9, features: { coercion: 0.8, credential_request: 0.7, unusual_payment: 0.9 } },
    ],
  },
  prize_notification: {
    description: 'Prize Notification Scam',
    lines: [
      { text: "Congratulations, your number was selected for the National Sweepstakes grand prize.", score: 0.22, features: { authority_claim: 0.2, financial_terms: 0.3 } },
      { text: "To release the winnings, you only need to pay the processing tax today.", score: 0.62, features: { financial_terms: 0.8, urgency: 0.6, time_pressure: 0.7 } },
      { text: "Buy two money orders and send me the confirmation numbers before noon.", score: 0.86, features: { unusual_payment: 0.9, time_pressure: 0.9, credential_request: 0.7 } },
      { text: "If you tell anyone, the prize committee may disqualify your claim.", score: 0.78, features: { coercion: 0.8, threat_language: 0.6, urgency: 0.7 } },
    ],
  },
  vi_police_investigation: {
    description: 'Giả danh Công An điều tra (VN)',
    lines: [
      { text: "Tôi là Đại úy Nguyễn Văn Hùng, cán bộ điều tra thuộc Cơ quan Cảnh sát điều tra Bộ Công An.", score: 0.35, features: { impersonation_count: 2, authority_claim: 1.0 } },
      { text: "Tài khoản của anh đang liên quan trực tiếp đến đường dây rửa tiền quốc tế và ma túy.", score: 0.65, features: { threat_language: 0.8, fear_induction: 0.9 } },
      { text: "Tòa án đã ký lệnh bắt tạm giam và phong tỏa tài sản đối với anh trong chiều nay.", score: 0.82, features: { urgency_count: 2, has_threat: 1.0 } },
      { text: "Yêu cầu anh đi vào phòng riêng, tuyệt đối không được tiết lộ nội dung cuộc gọi cho ai.", score: 0.90, features: { isolation: 1.0, coercion: 0.9 } },
      { text: "Anh phải chuyển ngay 50 triệu đồng vào tài khoản kho bạc tạm giữ để phục vụ giám định.", score: 0.95, features: { financial_count: 2, dollar_sign: 1.0 } },
    ],
  },
  vi_bank_otp_theft: {
    description: 'Lừa đảo chiếm đoạt mã OTP (VN)',
    lines: [
      { text: "Tổng đài Vietcombank thông báo tài khoản của quý khách phát sinh giao dịch bất thường 25 triệu đồng.", score: 0.30, features: { impersonation_count: 1, financial_count: 1 } },
      { text: "Tài khoản của quý khách sẽ bị khóa vĩnh viễn trong 60 giây nếu không được xác thực.", score: 0.68, features: { urgency_count: 2, has_threat: 1.0 } },
      { text: "Quý khách vui lòng cung cấp số CCCD và 16 số trên mặt thẻ ngân hàng.", score: 0.85, features: { has_account_ref: 1.0, credential_harvesting: 1.0 } },
      { text: "Đọc ngay mã xác thực OTP vừa gửi về điện thoại cho nhân viên để hủy giao dịch.", score: 0.94, features: { has_account_ref: 1.0, urgency_count: 2 } },
    ],
  },
  vi_delivery_customs: {
    description: 'Lừa đảo bưu kiện hải quan (VN)',
    lines: [
      { text: "Bưu chính Viettel Post thông báo kiện hàng quốc tế của bạn bị giữ tại sân bay Tân Sơn Nhất.", score: 0.25, features: { impersonation_count: 1 } },
      { text: "Máy quét hải quan phát hiện bên trong kiện hàng chứa chất cấm và ngoại tệ trái phép.", score: 0.70, features: { fear_induction: 0.9, threat_language: 0.7 } },
      { text: "Bạn phải chuyển gấp 15 triệu đồng tiền phí thông quan và bảo lãnh trước 17 giờ.", score: 0.88, features: { financial_count: 2, urgency_count: 2 } },
    ],
  },
  vi_investment_forex: {
    description: 'Lừa đảo đầu tư siêu lợi nhuận (VN)',
    lines: [
      { text: "Em là chuyên viên tư vấn đầu tư sàn tài chính quốc tế cam kết lãi 30% mỗi ngày.", score: 0.25, features: { financial_terms: 0.8, reward_manipulation: 1.0 } },
      { text: "Anh chỉ cần nạp vốn 5 triệu đồng để kích hoạt bot AI bao lỗ 100%.", score: 0.65, features: { financial_count: 2, reward_manipulation: 0.9 } },
      { text: "Hôm nay là ngày cuối cùng nhận ưu đãi nhân đôi số vốn, anh nạp tiền ngay nhé.", score: 0.85, features: { urgency_count: 2, time_pressure: 0.8 } },
    ],
  },
  vi_job_offer: {
    description: 'Tuyển CTV việc nhẹ nộp cọc (VN)',
    lines: [
      { text: "Tuyển cộng tác viên xử lý đơn hàng Shopee tại nhà thu nhập 1 đến 3 triệu mỗi ngày.", score: 0.20, features: { reward_manipulation: 0.8 } },
      { text: "Bạn chỉ cần ứng trước 300 nghìn đồng và nhận lại 375 nghìn cả gốc lẫn hoa hồng.", score: 0.60, features: { financial_count: 2 } },
      { text: "Nhiệm vụ giá trị cao 15 triệu đồng nhận hoa hồng 30%, bạn chuyển tiền vào số tài khoản này ngay.", score: 0.89, features: { financial_count: 3, urgency_count: 1 } },
    ],
  },
  vi_legitimate: {
    description: 'Cuộc gọi hẹn nha khoa thông thường (VN)',
    lines: [
      { text: "Dạ em chào anh Nam, em gọi từ phòng khám nha khoa xác nhận lịch hẹn ngày mai lúc 9 giờ.", score: 0.02, features: {} },
      { text: "Nếu anh bận đột xuất cần dời lịch, anh báo lại trước 2 tiếng giúp em nhé.", score: 0.01, features: {} },
      { text: "Chi phí khám sẽ thanh toán trực tiếp tại quầy sau khi bác sĩ khám xong ạ.", score: 0.03, features: {} },
    ],
  },
  vi_ewallet_lock: {
    description: 'Giả danh CSKH dọa khóa Ví đòi OTP (VN)',
    lines: [
      { text: "Chào anh, em là nhân viên tổng đài chăm sóc khách hàng Ví điện tử quốc gia.", score: 0.25, features: { impersonation_count: 1 } },
      { text: "Hệ thống bảo mật vừa phát hiện ví điện tử của anh bị đăng nhập trái phép chuẩn bị rút 15 triệu đồng.", score: 0.72, features: { fear_induction: 0.8, financial_count: 2 } },
      { text: "Để em gửi lệnh hủy giao dịch khẩn cấp, anh đọc giúp em mã OTP 6 số vừa gửi về điện thoại nhé.", score: 0.94, features: { has_account_ref: 1.0, urgency_count: 2 } },
    ],
  },
  vi_vneid_fake_app: {
    description: 'Dụ cài App VNeID giả mạo chiếm quyền (VN)',
    lines: [
      { text: "Chào anh, tôi là Trung úy Trần Minh Tuấn, Cảnh sát khu vực công an phường.", score: 0.30, features: { impersonation_count: 1 } },
      { text: "Hồ sơ định danh VNeID của anh bị thiếu thông tin, nếu không cập nhật hôm nay sẽ bị tạm khóa mã số định danh.", score: 0.74, features: { urgency_count: 2, has_threat: 0.8 } },
      { text: "Anh tải tệp APK ứng dụng Dịch Vụ Công em gửi qua Zalo và cấp quyền trợ năng để đồng bộ ngay nhé.", score: 0.92, features: { remote_access: 1.0, action_count: 2 } },
    ],
  },
  vi_relative_deepfake: {
    description: 'Giả danh người thân cấp cứu chuyển tiền gấp (VN)',
    lines: [
      { text: "Alo bố ơi, mẹ ơi, con vừa bị va quẹt xe ở ngã tư phải mượn tạm số lạ gọi về nhà!", score: 0.42, features: { fear_induction: 0.8, urgency_count: 1 } },
      { text: "Bố mẹ chuyển khoản ngay 20 triệu đồng vào số tài khoản bác sĩ trực cấp cứu con vừa nhắn qua Zalo nhé!", score: 0.93, features: { financial_count: 2, urgency_count: 2 } },
    ],
  },
  vi_legitimate_delivery: {
    description: 'Shipper giao hàng COD hợp pháp (VN)',
    lines: [
      { text: "Dạ em chào anh Minh, em là shipper bên Giao Hàng Tiết Kiệm gọi giao đơn hàng sách vở từ nhà sách Phương Nam ạ.", score: 0.02, features: {} },
      { text: "Khoảng 15 phút nữa em ghé cổng chung cư giao tận tay rồi anh kiểm tra hàng xong mới thanh toán 185 nghìn đồng nhé.", score: 0.03, features: {} },
    ],
  },
}

const FALLBACK_AVAILABLE_CALLS: AvailableCall[] = Object.entries(SAMPLE_CALLS).map(([id, call]) => ({
  id,
  description: call.description,
}))

type AlertLevel = 'safe' | 'low' | 'medium' | 'high' | 'critical'

function getAlertLevel(score: number): AlertLevel {
  if (score < 0.15) return 'safe'
  if (score < 0.3) return 'low'
  if (score < 0.5) return 'medium'
  if (score < 0.75) return 'high'
  return 'critical'
}

type Tab = 'pitch-deck' | 'detection' | 'text-scanner' | 'url-scanner' | 'privacy' | 'privacy-dashboard' | 'federated'

interface AudioDevice {
  index: number
  name: string
  max_input_channels: number
  default_samplerate: number
}

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('pitch-deck')
  const [isCallActive, setIsCallActive] = useState(false)
  const [isMicActive, setIsMicActive] = useState(true)
  const [autoSttReply, setAutoSttReply] = useState(false)
  const [callDuration, setCallDuration] = useState(0)
  const [currentCallId, setCurrentCallId] = useState<string | null>(null)
  const [sentences, setSentences] = useState<Array<{ text: string; score: number; index: number }>>([])
  const [currentScore, setCurrentScore] = useState(0)
  const [emaScore, setEmaScore] = useState(0)
  const [features, setFeatures] = useState<Record<string, number>>({})
  const [alertDismissed, setAlertDismissed] = useState(false)
  const [fraudSignalReceived, setFraudSignalReceived] = useState(false)
  const [privacySentences, setPrivacySentences] = useState<Array<{ text: string; score: number; features: Record<string, number> }>>([])
  const [gradientVectors, setGradientVectors] = useState<number[][]>([])
  const [isBackendDriven, setIsBackendDriven] = useState(false)
  const [audioDevices, setAudioDevices] = useState<AudioDevice[]>([])
  const [selectedInputDevice, setSelectedInputDevice] = useState<string>('')
  const [callHistory, setCallHistory] = useState<CallHistoryEntry[]>([])
  const [availableCalls, setAvailableCalls] = useState<AvailableCall[]>(FALLBACK_AVAILABLE_CALLS)
  const [latencyStats, setLatencyStats] = useState<LatencyStats | null>(null)
  const [liveInferenceMs, setLiveInferenceMs] = useState<number | null>(null)
  const [customText, setCustomText] = useState('')
  const [customResult, setCustomResult] = useState<CustomScoreResult | null>(null)
  const [customError, setCustomError] = useState<string | null>(null)
  const [isScoringCustom, setIsScoringCustom] = useState(false)
  const [userReplyDraft, setUserReplyDraft] = useState('')
  const [waitingForUserReply, setWaitingForUserReply] = useState(false)

  // Language awareness & scam tactic state (Mặc định Tiếng Việt cho người dùng Việt)
  const [languagePref, setLanguagePref] = useState<'auto' | 'en' | 'vi'>('vi')
  const [detectedLanguage, setDetectedLanguage] = useState<'en' | 'vi'>('vi')
  const [detectedTactics, setDetectedTactics] = useState<string[]>([])
  const [callCategory, setCallCategory] = useState<string | null>(null)

  const activeLanguage = languagePref === 'auto' ? detectedLanguage : languagePref
  const isVi = activeLanguage === 'vi'

  const durationRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null)
  const sendRef = useRef<(data: any) => void>(() => {})
  const autoSttTriggerRef = useRef<() => void>(() => {})
  const autoSttReplyRef = useRef(autoSttReply)

  useEffect(() => {
    autoSttReplyRef.current = autoSttReply
  }, [autoSttReply])

  const stopAllAudio = useCallback(() => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause()
      audioPlayerRef.current.currentTime = 0
      audioPlayerRef.current = null
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
  }, [])

  const speakCallerLine = useCallback((text: string, langHint?: string) => {
    if (!text || !text.trim()) return

    // Detect if sentence is Vietnamese
    const isVietnamese =
      langHint === 'vi' ||
      activeLanguage === 'vi' ||
      currentCallId?.startsWith('vi_') ||
      /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđĐ]/i.test(text)
    const targetLang = isVietnamese ? 'vi' : 'en'

    // Stop currently playing audio first to prevent overlapping sentences
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause()
      audioPlayerRef.current.currentTime = 0
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }

    const notifyTtsFinished = () => {
      sendRef.current({ action: 'tts_finished' })
    }

    // 1. Prioritize playing authentic, natural audio from our backend TTS endpoint
    const audioUrl = `/api/tts?text=${encodeURIComponent(text.trim())}&lang=${targetLang}`
    const audio = new Audio(audioUrl)
    audioPlayerRef.current = audio

    audio.onended = () => {
      if (audioPlayerRef.current === audio) {
        audioPlayerRef.current = null
      }
      notifyTtsFinished()
    }

    const playPromise = audio.play()
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        // Fallback to browser SpeechSynthesis if Audio element is blocked or offline
        if ('speechSynthesis' in window) {
          const utterance = new SpeechSynthesisUtterance(text)
          utterance.lang = targetLang === 'vi' ? 'vi-VN' : 'en-US'
          utterance.rate = 0.95
          utterance.pitch = 0.95

          if (targetLang === 'vi') {
            const voices = window.speechSynthesis.getVoices()
            const viVoice = voices.find(
              v =>
                v.lang === 'vi-VN' ||
                v.lang.startsWith('vi') ||
                v.name.toLowerCase().includes('vietnam') ||
                v.name.toLowerCase().includes('hoaimy') ||
                v.name.toLowerCase().includes('namminh') ||
                v.name.toLowerCase().includes('an')
            )
            if (viVoice) {
              utterance.voice = viVoice
            }
          }
          utterance.onend = () => notifyTtsFinished()
          window.speechSynthesis.speak(utterance)
        } else {
          notifyTtsFinished()
        }
      })
    }
  }, [activeLanguage, currentCallId])

  // WebSocket hook for live backend connection.
  const wsUrl = currentCallId
    ? (() => {
        const params = new URLSearchParams()
        if (isMicActive && currentCallId !== 'live_mic') {
          params.set('interactive', '1')
        }
        params.set('lang', activeLanguage)
        if (selectedInputDevice) {
          params.set('input_device', selectedInputDevice)
        }
        const qs = params.toString()
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
        const host = import.meta.env.DEV ? 'localhost:8000' : window.location.host
        return `${protocol}//${host}/ws/call/${currentCallId}${qs ? `?${qs}` : ''}`
      })()
    : ''

  const { connect, disconnect, send, isConnected } = useWebSocket({
    url: wsUrl,
    onMessage: (data) => {
      if (data.type === 'call_start') {
        setIsBackendDriven(true)
        if (data.description) setCallCategory(data.description)
        return
      }

      if (data.type === 'status') {
        setSentences(prev => [
          ...prev,
          {
            text: `[${isVi ? 'Hệ Thống' : 'System'}] ${data.message}`,
            score: 0,
            index: prev.length,
          },
        ])
        return
      }

      if (data.type === 'sentence') {
        backendDeliveredRef.current = true
        const speaker = data.speaker === 'you' ? (isVi ? 'Nạn Nhân' : 'You') : (isVi ? 'Kẻ Lừa Đảo' : 'Scammer')
        const isUser = data.speaker === 'you'
        if (!isUser) {
          setWaitingForUserReply(false)
        }
        const displayScore = isUser
          ? (data.raw_score ?? 0)
          : (data.ema_score ?? data.raw_score ?? 0)
        const newSentence = {
          text: `[${speaker}] ${data.text}`,
          score: displayScore,
          index: data.index ?? 0,
        }
        setSentences(prev => [...prev, newSentence])
        if (!isUser) {
          setCurrentScore(data.raw_score ?? 0)
          setEmaScore(data.ema_score ?? data.raw_score ?? 0)
          if (data.features) setFeatures(data.features)
          if (typeof data.inference_ms === 'number') setLiveInferenceMs(data.inference_ms)
          if (data.language) setDetectedLanguage(data.language)
          if (Array.isArray(data.tactics)) setDetectedTactics(data.tactics)
          if (data.alert?.should_alert || displayScore >= 0.5) {
            setFraudSignalReceived(true)
            setAlertDismissed(false)
          }
        }
        setPrivacySentences(prev => [
          ...prev,
          {
            text: data.text,
            score: displayScore,
            features: data.features ?? {},
          },
        ])

        // In scripted call mode, play the caller sentence aloud.
        if (data.speaker !== 'you' && currentCallId !== 'live_mic') {
          speakCallerLine(data.text, data.language || (currentCallId?.startsWith('vi_') ? 'vi' : activeLanguage))
        }
        return
      }

      if (data.type === 'fraud_detected') {
        setFraudSignalReceived(true)
        setAlertDismissed(false)
        if (typeof data.ema_score === 'number') {
          setEmaScore(data.ema_score)
        }
        if (Array.isArray(data.reasons) && data.reasons.length > 0) {
          const mapped: Record<string, number> = {}
          data.reasons.forEach((reason: string, idx: number) => {
            mapped[`reason_${idx + 1}_${reason.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`] = 1
          })
          setFeatures(mapped)
        }
        return
      }

      if (data.type === 'waiting_for_reply') {
        setWaitingForUserReply(true)
        setSentences(prev => [
          ...prev,
          {
            text: isVi
              ? `[Hệ Thống] Đến lượt bạn trả lời: bấm Micro để nói Tiếng Việt hoặc nhập câu trả lời bên dưới (chờ ${data.timeout_seconds ?? 15}s)`
              : `[System] Your turn: speak via Mic or type a reply below (window ${data.timeout_seconds ?? 15}s)`,
            score: 0,
            index: prev.length,
          },
        ])
        if (autoSttReplyRef.current) {
          window.setTimeout(() => {
            autoSttTriggerRef.current()
          }, 150)
        }
        return
      }

      if (data.type === 'user_timeout') {
        setWaitingForUserReply(false)
        setSentences(prev => [
          ...prev,
          {
            text: isVi
              ? '[Hệ Thống] Chưa có phản hồi mới, kịch bản tiếp tục.'
              : '[System] No reply detected, continuing call flow.',
            score: 0,
            index: prev.length,
          },
        ])
        return
      }

      if (data.type === 'user_echo_detected') {
        setSentences(prev => [
          ...prev,
          {
            text: `[${isVi ? 'Hệ Thống' : 'System'}] ${data.message}`,
            score: 0,
            index: prev.length,
          },
        ])
        return
      }

      if (data.type === 'call_end' || data.type === 'call_blocked') {
        setIsCallActive(false)
        setCurrentCallId(null)
        setFraudSignalReceived(false)
        setWaitingForUserReply(false)
        if (durationRef.current) {
          clearInterval(durationRef.current)
          durationRef.current = null
        }
        stopAllAudio()
        return
      }

      if (data.type === 'error') {
        console.error('Backend error:', data.message)
        setSentences(prev => [
          ...prev,
          {
            text: `[${isVi ? 'Hệ Thống' : 'System'}] ${data.message}`,
            score: 0,
            index: prev.length,
          },
        ])
      }
    },
    onOpen: () => console.log('WebSocket connected'),
    onClose: () => {
      console.log('WebSocket disconnected')
      setIsBackendDriven(false)
      setWaitingForUserReply(false)
    },
    autoConnect: false,
  })

  const sttLang =
    currentCallId === 'live_mic'
      ? (isVi ? 'vi-VN' : 'en-US')
      : (currentCallId?.startsWith('vi_') || isVi ? 'vi-VN' : 'en-US')

  const handleSttFinalTranscript = useCallback(
    (spokenText: string) => {
      const clean = spokenText.trim()
      if (!clean || !isCallActive) return
      setWaitingForUserReply(false)
      send({
        action: currentCallId === 'live_mic' ? 'live_transcript' : 'user_speech',
        text: clean,
        language: sttLang.startsWith('vi') ? 'vi' : 'en',
      })
    },
    [currentCallId, isCallActive, send, sttLang]
  )

  const {
    isSupported: isSttSupported,
    isListening: isSttListening,
    interimTranscript,
    errorMessage: sttError,
    startListening: startSttListening,
    stopListening: stopSttListening,
  } = useSpeechRecognition({
    lang: sttLang,
    continuous: currentCallId === 'live_mic',
    onFinalTranscript: handleSttFinalTranscript,
  })

  const handleToggleBrowserStt = useCallback(() => {
    if (isSttListening) {
      stopSttListening()
      return
    }
    // Pause caller TTS playback when user speaks to prevent audio echo
    stopAllAudio()
    startSttListening(sttLang)
  }, [isSttListening, startSttListening, stopAllAudio, stopSttListening, sttLang])

  useEffect(() => {
    sendRef.current = send
  }, [send])

  useEffect(() => {
    autoSttTriggerRef.current = () => {
      if (isCallActive && !isSttListening) {
        stopAllAudio()
        startSttListening(sttLang)
      }
    }
  }, [isCallActive, isSttListening, startSttListening, stopAllAudio, sttLang])

  const sendUserReplyText = useCallback(
    (textToSend?: string) => {
      const clean = (textToSend ?? userReplyDraft).trim()
      if (!clean || !isCallActive) return
      stopAllAudio()
      setWaitingForUserReply(false)
      send({
        action: currentCallId === 'live_mic' ? 'live_transcript' : 'user_speech',
        text: clean,
        language: isVi ? 'vi' : 'en',
      })
      if (!textToSend) {
        setUserReplyDraft('')
      }
    },
    [currentCallId, isCallActive, isVi, send, stopAllAudio, userReplyDraft]
  )

  // Auto-stop STT when call ends
  useEffect(() => {
    if (!isCallActive && isSttListening) {
      stopSttListening()
    }
  }, [isCallActive, isSttListening, stopSttListening])

  const startCall = useCallback((callId: string) => {
    const knownCall =
      callId === 'live_mic' ||
      availableCalls.some(call => call.id === callId) ||
      Boolean(SAMPLE_CALLS[callId])
    if (!knownCall) return

    // Reset state
    setSentences([])
    setCurrentScore(0)
    setEmaScore(0)
    setFeatures({})
    setDetectedTactics([])
    setCallCategory(null)
    setAlertDismissed(false)
    setFraudSignalReceived(false)
    setWaitingForUserReply(false)
    setUserReplyDraft('')
    setCallDuration(0)
    setCurrentCallId(callId)
    setIsCallActive(true)
    setPrivacySentences([])
    setGradientVectors([])
    setLiveInferenceMs(null)
    setIsBackendDriven(false)

    // Start duration timer
    if (durationRef.current) {
      clearInterval(durationRef.current)
    }
    durationRef.current = setInterval(() => {
      setCallDuration(prev => prev + 1)
    }, 1000)
  }, [availableCalls])

  const startLiveMicSession = useCallback(() => {
    startCall('live_mic')
    stopAllAudio()
    startSttListening(isVi ? 'vi-VN' : 'en-US')
  }, [isVi, startCall, startSttListening, stopAllAudio])

  useEffect(() => {
    const apiBase = import.meta.env.DEV ? 'http://localhost:8000' : ''

    const loadDemoMetadata = async () => {
      try {
        const resp = await fetch(`${apiBase}/api/calls`)
        const data = await resp.json()
        const calls: AvailableCall[] = Array.isArray(data.calls)
          ? data.calls.filter((call: AvailableCall) => call.id !== 'live_mic')
          : []
        if (calls.length > 0) {
          setAvailableCalls(calls)
        }
      } catch {
        setAvailableCalls(FALLBACK_AVAILABLE_CALLS)
      }
    }

    const loadLatencyStats = async () => {
      try {
        const resp = await fetch(`${apiBase}/api/latency`)
        const data = await resp.json()
        if (typeof data.p50_ms === 'number') {
          setLatencyStats(data)
        }
      } catch {
        setLatencyStats(null)
      }
    }

    const loadAudioDevices = async () => {
      try {
        const resp = await fetch(`${apiBase}/api/audio-devices`)
        const data = await resp.json()
        const devices: AudioDevice[] = Array.isArray(data.devices) ? data.devices : []
        setAudioDevices(devices)
        if (devices.length > 0) {
          setSelectedInputDevice(String(devices[0].index))
        }
      } catch {
        setAudioDevices([])
      }
    }

    void loadDemoMetadata()
    void loadLatencyStats()
    void loadAudioDevices()
  }, [])

  const localPlaybackRef = useRef<ReturnType<typeof setTimeout>[]>([])
  const backendDeliveredRef = useRef(false)

  useEffect(() => {
    if (!isCallActive || !currentCallId) return

    backendDeliveredRef.current = false

    // Try WebSocket first
    connect()

    // After 3 seconds, check if backend actually delivered any sentences.
    // If not, run local playback with built-in scripts.
    const fallbackTimer = setTimeout(() => {
      if (!backendDeliveredRef.current && currentCallId) {
        const call = SAMPLE_CALLS[currentCallId]
        if (!call) return

        let ema = 0
        const alpha = 0.3

        let accumulatedDelay = 1000
        call.lines.forEach((line, i) => {
          const wordCount = line.text.split(/\s+/).length
          const sentenceDuration = Math.max(4500, wordCount * 360 + 1500)
          const timer = setTimeout(() => {
            ema = i === 0 ? line.score : alpha * line.score + (1 - alpha) * ema
            setSentences(prev => [...prev, { text: line.text, score: line.score, index: i }])
            setCurrentScore(line.score)
            setEmaScore(ema)
            setFeatures(line.features)
            setPrivacySentences(prev => [...prev, { text: line.text, score: line.score, features: line.features }])
            speakCallerLine(line.text, activeLanguage)
            if (ema >= 0.5) setFraudSignalReceived(true)
          }, accumulatedDelay)
          accumulatedDelay += sentenceDuration
          localPlaybackRef.current.push(timer)
        })
      }
    }, 3000)

    return () => {
      clearTimeout(fallbackTimer)
      localPlaybackRef.current.forEach(t => clearTimeout(t))
      localPlaybackRef.current = []
    }
  }, [isCallActive, currentCallId, connect])

  // Record a completed call into history
  const recordCallHistory = useCallback((outcome: 'Blocked' | 'Dismissed' | 'Completed') => {
    if (!currentCallId) return
    const rawDesc =
      availableCalls.find(c => c.id === currentCallId)?.description ??
      SAMPLE_CALLS[currentCallId]?.description ??
      (currentCallId === 'live_mic' ? 'Nhận diện giọng nói trực tiếp (Micro STT)' : currentCallId)

    // Gather top features from all sentences seen so far
    const featureCounts: Record<string, number> = {}
    privacySentences.forEach(s => {
      Object.entries(s.features).forEach(([k, v]) => {
        if (v > 0.3) {
          featureCounts[k] = Math.max(featureCounts[k] ?? 0, v)
        }
      })
    })
    const topFeatures = Object.entries(featureCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([k]) => k)

    const peakScore = sentences.reduce((max, s) => Math.max(max, s.score), 0)

    const entry: CallHistoryEntry = {
      id: `${currentCallId}_${Date.now()}`,
      callType: currentCallId,
      callLabel: localizeCallDescription(currentCallId, rawDesc, isVi),
      duration: callDuration,
      peakScore,
      finalScore: emaScore,
      outcome,
      timestamp: Date.now(),
      totalSentences: sentences.length,
      topFeatures,
    }
    setCallHistory(prev => [entry, ...prev])
  }, [availableCalls, currentCallId, callDuration, emaScore, isVi, sentences, privacySentences])

  const endCall = useCallback(() => {
    recordCallHistory('Completed')
    setIsCallActive(false)
    setCurrentCallId(null)
    setWaitingForUserReply(false)
    if (durationRef.current) {
      clearInterval(durationRef.current)
      durationRef.current = null
    }
    stopSttListening()
    stopAllAudio()
    disconnect()
  }, [disconnect, recordCallHistory, stopAllAudio, stopSttListening])

  const blockCaller = useCallback(() => {
    send({ action: 'block' })
    endCall()
  }, [endCall, send])

  const dismissAlert = useCallback(() => {
    send({ action: 'dismiss' })
    setAlertDismissed(true)
  }, [send])

  const handleTabChange = useCallback((newTab: Tab) => {
    stopAllAudio()
    if (newTab !== 'detection' && isCallActive) {
      endCall()
    }
    setActiveTab(newTab)
  }, [isCallActive, endCall, stopAllAudio])

  // Stop audio immediately when switching internal tabs
  useEffect(() => {
    stopAllAudio()
  }, [activeTab, stopAllAudio])

  // Stop audio immediately when user switches browser tab or minimizes window
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopAllAudio()
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [stopAllAudio])

  const scoreCustomText = useCallback(async () => {
    setIsScoringCustom(true)
    setCustomError(null)
    setCustomResult(null)
    try {
      const apiBase = import.meta.env.DEV ? 'http://localhost:8000' : ''
      const resp = await fetch(`${apiBase}/api/score-text`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: customText }),
      })
      if (!resp.ok) {
        throw new Error(`Scoring failed with HTTP ${resp.status}`)
      }
      const data: CustomScoreResult = await resp.json()
      setCustomResult(data)
    } catch (err) {
      setCustomError(err instanceof Error ? err.message : 'Scoring failed')
    } finally {
      setIsScoringCustom(false)
    }
  }, [customText])

  // Set document title according to the research paper
  useEffect(() => {
    document.title = isVi
      ? "VIETSCAM-LITE: Phát Hiện Lừa Đảo Tiếng Việt Bảo Vệ Quyền Riêng Tư Tại Biên"
      : "VIETSCAM-LITE: Privacy-Aware Vietnamese Scam Detection on Edge Devices"
  }, [isVi])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (durationRef.current) clearInterval(durationRef.current)
      stopAllAudio()
    }
  }, [stopAllAudio])

  const alertLevel = getAlertLevel(emaScore)
  const effectiveAlertLevel = alertDismissed || !fraudSignalReceived ? 'safe' : alertLevel
  const currentCallInfo = currentCallId
    ? availableCalls.find(call => call.id === currentCallId)
    : undefined
  const rawCallerName = currentCallId === 'live_mic'
    ? (isVi ? 'Micro Trực Tiếp' : 'Live Microphone')
    : currentCallInfo?.caller_name ?? (currentCallId ? SAMPLE_CALLS[currentCallId]?.description : (isVi ? 'Chưa Có Cuộc Gọi' : 'No Active Call'))
  const callerName = localizeCallerName(rawCallerName, isVi)
  const callerNumber = currentCallId === 'live_mic'
    ? (isVi ? 'Luồng âm thanh trực tiếp tại máy' : 'On-device audio stream')
    : currentCallInfo?.caller ?? ''
  const modelStats = [
    { label: isVi ? 'Độ chính xác' : 'Precision', value: '100%', detail: isVi ? '0 báo động giả (65/65 cuộc sạch)' : '0 false positives', icon: <Gauge className="h-4 w-4 text-emerald-600" /> },
    {
      label: isVi ? 'Độ trễ suy luận' : 'Inference Latency',
      value: liveInferenceMs != null
        ? `${liveInferenceMs.toFixed(2)} ms`
        : latencyStats ? `${latencyStats.p50_ms.toFixed(2)} ms` : '4.34 ms',
      detail: isVi ? 'P95: 8.94 ms (thời gian thực)' : 'P95: 8.94 ms',
      icon: <Zap className="h-4 w-4 text-amber-500" />,
    },
    { label: isVi ? 'Dung lượng mô hình' : 'Model Size', value: '0.40 MB', detail: isVi ? 'RAM sử dụng: +0.113 MB' : 'RAM delta: 0.113 MB', icon: <Cpu className="h-4 w-4 text-teal-700" /> },
    { label: isVi ? 'Bảo mật dữ liệu' : 'Privacy Mode', value: isVi ? '100% Cận Biên' : '100% On-Device', detail: isVi ? 'Bảo mật vi phân cục bộ (ε=1.0)' : 'Zero cloud audio upload', icon: <Shield className="h-4 w-4 text-emerald-600" /> },
  ]

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'pitch-deck', label: isVi ? 'Tổng Quan & Pitch Deck' : 'Overview & Pitch Deck', icon: <Presentation className="w-4 h-4" /> },
    { id: 'detection', label: isVi ? 'Bảo Vệ Cuộc Gọi' : 'Call Protection', icon: <Radio className="w-4 h-4" /> },
    { id: 'text-scanner', label: isVi ? 'Quét Tin Nhắn' : 'Text & Messages', icon: <FileText className="w-4 h-4" /> },
    { id: 'url-scanner', label: isVi ? 'Quét Link & Mã QR' : 'URL & QR Scanner', icon: <Globe className="w-4 h-4" /> },
    { id: 'privacy', label: isVi ? 'Toán Học Bảo Mật' : 'DP Math Demo', icon: <Lock className="w-4 h-4" /> },
    { id: 'privacy-dashboard', label: isVi ? 'Bảng Riêng Tư' : 'Privacy Dashboard', icon: <Shield className="w-4 h-4" /> },
  ]
  const isDetectionLoading = isCallActive && sentences.length === 0
  const completedCalls = callHistory.length
  const blockedCalls = callHistory.filter(call => call.outcome === 'Blocked').length
  const peakSessionScore = sentences.reduce((max, sentence) => Math.max(max, sentence.score), emaScore)

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-slate-900 font-sans app-shell">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-[#FAF8F5]/90 backdrop-blur-md shadow-2xs border-stone-200/90">
        {/* Tier 1: Brand & Status Controls */}
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-4">
            {/* Left: Brand Identity */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative flex-shrink-0">
                <img
                  src="/vietscam-logo.png"
                  alt="VIETSCAM-LITE Logo"
                  className="h-11 w-11 rounded-full object-cover bg-white ring-1 ring-slate-200 shadow-xs"
                />
                <div className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500 animate-pulse" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-[#0B1F3A]">
                    VIETSCAM<span className="text-teal-700">-LITE</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 font-mono font-bold whitespace-nowrap">
                    <Cpu className="w-3 h-3 text-teal-700" />
                    {isVi ? 'AI Cận Biên' : 'Edge AI'}
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 font-medium tracking-wider uppercase font-mono truncate hidden sm:block">
                  Privacy-Aware Vietnamese Scam Detection on Edge Devices
                </p>
              </div>
            </div>

            {/* Right: Status Indicator & Language Switcher */}
            <div className="flex items-center gap-3 flex-shrink-0">
              {/* Status Badge */}
              <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-200 bg-slate-50 text-xs font-semibold whitespace-nowrap">
                <Activity className={`w-3.5 h-3.5 ${isConnected ? 'text-emerald-600 animate-pulse' : 'text-slate-400'}`} />
                <span className={isConnected ? 'text-emerald-700' : 'text-slate-600'}>
                  {isConnected
                    ? (isVi ? 'Máy Chủ: Trực Tiếp' : 'Live Backend')
                    : isBackendDriven
                    ? (isVi ? 'Đang Kết Nối Lại...' : 'Reconnecting...')
                    : (isVi ? 'Mô Phỏng Cục Bộ' : 'Local Demo')}
                </span>
              </div>

              {/* Language Selector: Clean Segmented Pill */}
              <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs" role="group" aria-label="Ngôn ngữ">
                <button
                  onClick={() => setLanguagePref('vi')}
                  aria-label="Chọn Tiếng Việt"
                  className={`cursor-pointer px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                    isVi
                      ? 'bg-white text-[#0B1F3A] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span className="text-xs">🇻🇳</span>
                  <span>Tiếng Việt</span>
                </button>
                <button
                  onClick={() => setLanguagePref('en')}
                  aria-label="Select English"
                  className={`cursor-pointer px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                    !isVi
                      ? 'bg-white text-[#0B1F3A] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span className="text-xs">🇬🇧</span>
                  <span>English</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Tier 2: Dedicated Navigation Tabs */}
        <div className="border-t border-slate-200/80 bg-white/60">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
            <nav className="flex items-center gap-2 py-2 overflow-x-auto no-scrollbar whitespace-nowrap" aria-label="Điều hướng chức năng">
              {tabs.map(tab => {
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    onClick={() => handleTabChange(tab.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`cursor-pointer flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap flex-shrink-0 transition-all duration-200 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:outline-none ${
                      isActive
                        ? 'bg-[#0B1F3A] text-white font-bold shadow-sm border border-[#0B1F3A]'
                        : 'bg-white text-slate-600 hover:text-[#0B1F3A] hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 sm:py-6">
        {activeTab === 'pitch-deck' && (
          <PitchDeckOverview language={activeLanguage} onNavigateTab={handleTabChange} />
        )}

        {activeTab === 'detection' && (
          <div className="space-y-6">
            <section className="hero-panel overflow-hidden rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
              <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr] lg:items-center">
                <div className="space-y-4">
                  <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-teal-700 font-mono">
                    <Server className="h-3.5 w-3.5 text-teal-700" />
                    {isVi ? "Hệ thống bảo vệ biên thực tế" : "Production demo"}
                  </div>
                  <div>
                    <h2 className="max-w-3xl text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                      {isVi ? "Nhận diện mạo danh & thao túng tâm lý ngay khi cuộc gọi đang diễn ra." : "Detect coercive fraud patterns while a call is still unfolding."}
                    </h2>
                    <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
                      {isVi ? "VIETSCAM-LITE chấm điểm từng câu thoại trực tiếp trên thiết bị (Edge Device), duy trì ước lượng rủi ro thời gian thực (EMA) và tự động cảnh báo cùng bằng chứng giải thích được." : "VIETSCAM-LITE scores each spoken turn locally on edge devices, maintains a streaming risk estimate, and surfaces the exact behaviors that triggered protection."}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {modelStats.map(stat => (
                      <div key={stat.label} className="metric-tile">
                        <div className="mb-2 flex items-center justify-between text-slate-500">
                          {stat.icon}
                          <span className="text-[10px] font-bold uppercase tracking-wider">{stat.label}</span>
                        </div>
                        <div className="text-xl font-bold tabular-nums text-slate-900">{stat.value}</div>
                        <div className="mt-1 text-[11px] text-slate-500">{stat.detail}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
                  <div className="ops-card">
                    <span className="text-slate-600 font-medium">{isVi ? "Rủi ro hiện tại" : "Current risk"}</span>
                    <strong className="text-slate-900 text-xl font-bold">{Math.round(emaScore * 100)}%</strong>
                  </div>
                  <div className="ops-card">
                    <span className="text-slate-600 font-medium">{isVi ? "Đỉnh điểm câu thoại" : "Peak sentence"}</span>
                    <strong className="text-slate-900 text-xl font-bold">{Math.round(peakSessionScore * 100)}%</strong>
                  </div>
                  <div className="ops-card">
                    <span className="text-slate-600 font-medium">{isVi ? "Cuộc gọi đã duyệt" : "Reviewed sessions"}</span>
                    <strong className="text-slate-900 text-xl font-bold">{completedCalls}</strong>
                  </div>
                  <div className="ops-card">
                    <span className="text-slate-600 font-medium">{isVi ? "Cuộc gọi đã chặn" : "Blocked calls"}</span>
                    <strong className="text-rose-600 text-xl font-bold">{blockedCalls}</strong>
                  </div>
                </div>
              </div>
            </section>

            {/* Demo Controls */}
            <DemoControls
              onSelectCall={startCall}
              onStartLiveMic={startLiveMicSession}
              onToggleMic={() => setIsMicActive(!isMicActive)}
              onToggleAutoStt={() => setAutoSttReply(!autoSttReply)}
              onSelectMicDevice={setSelectedInputDevice}
              isCallActive={isCallActive}
              isMicActive={isMicActive}
              autoSttReply={autoSttReply}
              selectedMicDevice={selectedInputDevice}
              micDevices={audioDevices.map(d => ({ value: String(d.index), label: `${d.index}: ${d.name}` }))}
              availableCalls={availableCalls}
              language={activeLanguage}
              sttSupported={isSttSupported}
            />

            <section className="glass-card overflow-hidden p-0 border border-slate-200 bg-white shadow-xs">
              <div className="border-b border-slate-200 bg-slate-50/70 px-4 py-3 sm:px-5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      {isVi ? "Dán Tin Nhắn / Hội Thoại Để Chấm Điểm Nhanh" : "Paste Your Own"}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {isVi ? "Chấm điểm một trích đoạn cuộc gọi hoặc tin nhắn đáng ngờ bằng mô hình trực tiếp." : "Score a transcript or suspicious call excerpt with the live backend model."}
                    </p>
                  </div>
                  <span className="text-[11px] tabular-nums text-slate-400 font-mono">{customText.length}/5000</span>
                </div>
              </div>
              <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-[1.2fr_0.8fr]">
                <div className="space-y-3">
                  <textarea
                    value={customText}
                    onChange={(event) => setCustomText(event.target.value.slice(0, 5000))}
                    placeholder={isVi ? "Dán nội dung hội thoại, tin nhắn SMS/Zalo hoặc nhập câu thoại đáng ngờ tại đây..." : "Paste a call transcript or type a suspicious message..."}
                    className="min-h-[140px] w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm leading-6 text-slate-900 outline-none transition focus:border-teal-700 focus:ring-2 focus:ring-teal-100 shadow-xs placeholder:text-slate-400"
                    maxLength={5000}
                  />
                  <button
                    onClick={scoreCustomText}
                    disabled={isScoringCustom}
                    aria-label={isVi ? "Bắt đầu phân tích văn bản" : "Start scoring text"}
                    className="control-button cursor-pointer px-5 py-2.5 text-sm font-bold text-white bg-[#0B1F3A] hover:bg-teal-700 shadow-xs border-transparent rounded-xl transition-all focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:outline-none"
                  >
                    {isScoringCustom ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4 text-white" />
                    )}
                    {isVi ? "Phân Tích Đoạn Văn" : "Score Text"}
                  </button>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  {customError ? (
                    <div className="text-sm text-rose-600 font-medium">{customError}</div>
                  ) : customResult ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-3 gap-2">
                        <div className="metric-tile">
                          <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">
                            {isVi ? "Điểm Cuối" : "Final"}
                          </div>
                          <div className="mt-1 text-lg font-bold tabular-nums text-slate-900">{Math.round(customResult.final_score * 100)}%</div>
                        </div>
                        <div className="metric-tile">
                          <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">
                            {isVi ? "Đỉnh Điểm" : "Peak"}
                          </div>
                          <div className="mt-1 text-lg font-bold tabular-nums text-slate-900">{Math.round(customResult.peak_score * 100)}%</div>
                        </div>
                        <div className="metric-tile">
                          <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">
                            {isVi ? "Độ Trễ" : "p50"}
                          </div>
                          <div className="mt-1 text-lg font-bold tabular-nums text-slate-900">{customResult.latency.p50_ms.toFixed(3)} ms</div>
                        </div>
                      </div>

                      {customResult.sentences.length === 0 ? (
                        <div className="rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-500">
                          {isVi ? "Chưa có nội dung. Hãy dán một đoạn văn bản hoặc tin nhắn để phân tích." : "No text entered. The scorer is ready for a pasted transcript."}
                        </div>
                      ) : (
                        <div className="max-h-[220px] space-y-2 overflow-y-auto pr-1">
                          {customResult.sentences.slice(0, 8).map(sentence => (
                            <div key={sentence.index} className="rounded-lg border border-slate-200 bg-white p-3 shadow-xs">
                              <div className="mb-1 flex items-center justify-between gap-3 text-[11px] text-slate-500 font-medium">
                                <span>{isVi ? `Câu ${sentence.index + 1}` : `Sentence ${sentence.index + 1}`}</span>
                                <span className={sentence.should_alert ? 'text-rose-600 font-bold' : 'text-teal-700 font-bold'}>
                                  EMA {Math.round(sentence.ema_score * 100)}%
                                </span>
                              </div>
                              <p className="text-xs leading-5 text-slate-700">{sentence.text}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex h-full min-h-[160px] items-center justify-center rounded-lg border border-dashed border-slate-300 text-center text-sm text-slate-500">
                      {isVi ? "Kết quả phân tích theo từng câu sẽ xuất hiện tại đây mà không cần bắt đầu cuộc gọi." : "Results appear here without starting a call."}
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Main detection layout */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Phone Simulator */}
              <div className="flex justify-center lg:col-span-4 lg:justify-start">
                <PhoneSimulator>
                  <CallScreen
                    callerName={currentCallId ? callerName : (isVi ? 'Chưa Có Cuộc Gọi' : 'No Active Call')}
                    callerNumber={currentCallId ? callerNumber : ''}
                    duration={callDuration}
                    isActive={isCallActive}
                    onEndCall={endCall}
                    onBlock={blockCaller}
                    onDismissAlert={dismissAlert}
                    alertLevel={effectiveAlertLevel}
                    alertReasons={
                      Object.entries(features)
                        .filter(([, v]) => v > 0.5)
                        .sort(([, a], [, b]) => b - a)
                        .map(([k]) => localizeFeatureName(k, isVi))
                    }
                    fraudScore={emaScore}
                    language={activeLanguage}
                  />
                </PhoneSimulator>
              </div>

              {/* Right side panels */}
              <div className="space-y-6 lg:col-span-8">
                {/* Interactive Voice STT & 2-Way Conversation Bar (shown whenever a call is active) */}
                {isCallActive && (
                  <div className={`rounded-2xl border p-4 shadow-xs transition-all ${
                    waitingForUserReply || isSttListening
                      ? 'border-teal-400 bg-teal-50/90 ring-2 ring-teal-200/70'
                      : 'border-slate-200 bg-white'
                  }`}>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className={`grid h-9 w-9 place-items-center rounded-xl border ${
                          isSttListening
                            ? 'bg-rose-600 border-rose-600 text-white animate-pulse'
                            : 'bg-teal-50 border-teal-200 text-teal-700'
                        }`}>
                          {isSttListening ? <Mic className="w-4 h-4" /> : <MessageCircle className="w-4 h-4" />}
                        </div>
                        <div>
                          <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                            {currentCallId === 'live_mic'
                              ? (isVi ? 'Micro Nhận Diện Giọng Nói Trực Tiếp (STT)' : 'Live Speech-to-Text Microphone')
                              : (isVi ? 'Giao Tiếp 2 Chiều (Nói Hoặc Nhắn Phản Hồi Với Người Gọi)' : '2-Way Conversation (Speak or Type Reply)')}
                          </h4>
                          <p className="text-[11px] text-slate-600">
                            {isSttListening
                              ? (isVi ? `Đang nghe Tiếng Việt (${sttLang})... Hãy nói rõ ràng vào micro.` : `Listening (${sttLang})... Speak now.`)
                              : (isVi ? 'Bấm nút Nói (STT), nhập câu trả lời, hoặc chọn nhanh phản hồi bên dưới để AI đối đáp trực tiếp.' : 'Click Speak (STT), type a reply, or tap a quick response below.')}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        {currentCallId !== 'live_mic' && waitingForUserReply && (
                          <button
                            type="button"
                            onClick={() => send({ action: 'skip_turn' })}
                            className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 transition"
                          >
                            {isVi ? '⏭️ Tiếp tục câu sau' : '⏭️ Next Turn'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleToggleBrowserStt}
                          className={`cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border shadow-xs transition ${
                            isSttListening
                              ? 'bg-rose-600 text-white border-rose-600 hover:bg-rose-700'
                              : 'bg-teal-700 text-white border-teal-700 hover:bg-teal-700'
                          }`}
                        >
                          {isSttListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                          {isSttListening
                            ? (isVi ? 'Dừng Nghe (STT)' : 'Stop Listening')
                            : (isVi ? 'Bật Micro Nói (STT)' : 'Speak (Mic STT)')}
                        </button>
                      </div>
                    </div>

                    {/* Text input + send */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault()
                        sendUserReplyText()
                      }}
                      className="mt-3 flex gap-2"
                    >
                      <input
                        type="text"
                        value={userReplyDraft}
                        onChange={(e) => setUserReplyDraft(e.target.value)}
                        placeholder={
                          isVi
                            ? 'Nhập câu trả lời của bạn để đối thoại liên tiếp với người gọi...'
                            : 'Type your spoken response to the caller...'
                        }
                        className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:border-teal-700 focus:outline-none focus:ring-1 focus:ring-teal-700"
                      />
                      <button
                        type="submit"
                        disabled={!userReplyDraft.trim()}
                        className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none transition"
                      >
                        <Send className="w-3.5 h-3.5" />
                        {isVi ? 'Gửi' : 'Send'}
                      </button>
                    </form>

                    {/* Scenario-specific quick reply chips for instant 2-way conversation */}
                    {currentCallId !== 'live_mic' && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {getQuickReplyChips(currentCallId, isVi).map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => sendUserReplyText(chip)}
                            className="cursor-pointer text-[11px] px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-teal-50 hover:text-teal-700 hover:border-teal-300 transition font-medium"
                          >
                            💬 {chip}
                          </button>
                        ))}
                      </div>
                    )}

                    {sttError && (
                      <p className="mt-2 text-[11px] text-rose-700 font-medium">{sttError}</p>
                    )}
                  </div>
                )}

                {/* Score + Features row */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <div className="glass-card p-6 glow-teal">
                    {isDetectionLoading ? (
                      <div className="panel-skeleton">
                        <div className="mx-auto h-48 w-48 rounded-full skeleton-block" />
                        <div className="mx-auto h-4 w-32 skeleton-block" />
                        <div className="mx-auto h-3 w-40 skeleton-block" />
                      </div>
                    ) : (
                      <ScoreGauge score={emaScore} label={isVi ? "Chỉ Số Rủi Ro Lừa Đảo (EMA)" : "Fraud Score (EMA)"} />
                    )}
                  </div>
                  <div className="glass-card p-6">
                    {isDetectionLoading ? (
                      <div className="panel-skeleton">
                        {[0, 1, 2, 3].map(item => (
                          <div key={item} className="panel-skeleton-card space-y-2">
                            <div className="flex items-center justify-between gap-3">
                              <div className="h-3 w-24 skeleton-block" />
                              <div className="h-3 w-10 skeleton-block" />
                            </div>
                            <div className="h-2 w-full rounded-full skeleton-block" />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <FeatureBreakdown features={features} />
                    )}
                  </div>
                </div>

                {/* Social Engineering Tactics & Safety Recommendations */}
                <div className="glass-card p-5 border border-slate-200 bg-white rounded-xl space-y-4 shadow-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-200 pb-3">
                    <div>
                      <span className="text-[10px] uppercase font-bold tracking-wider text-teal-700 font-mono">
                        {isVi ? "Phân tích hành vi & kịch bản" : "Behavior & Scenario Intelligence"}
                      </span>
                      <h4 className="text-base font-bold text-slate-900">
                        {currentCallId
                          ? localizeCallDescription(currentCallId, callCategory || '', isVi)
                          : (isVi ? "Kịch bản cuộc gọi đang diễn ra" : "Live Call Scenario")}
                      </h4>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500">{isVi ? "Ngôn ngữ nhận diện:" : "Detected language:"}</span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold border border-teal-200 bg-teal-50 text-teal-700 flex items-center gap-1.5">
                        <span className={`h-1.5 w-1.5 rounded-full ${detectedLanguage === 'vi' ? 'bg-rose-500' : 'bg-teal-600'}`} />
                        {detectedLanguage === 'vi' ? 'Tiếng Việt' : 'English'}
                      </span>
                    </div>
                  </div>

                  {/* Detected Tactics */}
                  <div>
                    <span className="text-xs font-semibold text-slate-700 block mb-2">
                      {isVi ? "Chiêu trò thao túng tâm lý phát hiện:" : "Detected Social-Engineering Tactics:"}
                    </span>
                    {detectedTactics.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {detectedTactics.map((tactic) => (
                          <span
                            key={tactic}
                            className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200"
                          >
                            {localizeTacticName(tactic, isVi)}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 italic">
                        {isVi ? "Chưa phát hiện chiêu trò thao túng trong các câu thoại đã qua." : "No coercive tactics detected in processed speech turns."}
                      </p>
                    )}
                  </div>

                  {/* Safety Actions */}
                  <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 space-y-1.5">
                    <span className="text-xs font-bold text-amber-900 block">
                      {isVi ? "Khuyến nghị an toàn tức thì:" : "Immediate Safety Recommendations:"}
                    </span>
                    <ul className="text-xs space-y-1 text-slate-700 leading-relaxed">
                      {isVi ? (
                        <>
                          <li>• Tuyệt đối không chuyển tiền vào bất kỳ tài khoản cá nhân hoặc tài khoản "tạm giữ" nào.</li>
                          <li>• Không cung cấp mã OTP, số Căn cước công dân hoặc mật khẩu ngân hàng.</li>
                          <li>• Cơ quan Công an và Viện Kiểm Sát không bao giờ làm việc hay yêu cầu đóng tiền qua điện thoại.</li>
                          <li>• Ngắt cuộc gọi ngay lập tức và liên hệ trực tiếp tổng đài ngân hàng để khóa thẻ nếu nghi ngờ.</li>
                        </>
                      ) : (
                        <>
                          <li>• Never wire funds or purchase gift cards to resolve a legal or tax matter.</li>
                          <li>• Never share one-time passcodes (OTP), banking credentials, or your SSN.</li>
                          <li>• Law enforcement and government agencies will never demand wire transfers over the phone.</li>
                          <li>• Hang up immediately and verify with the official organization using a known phone number.</li>
                        </>
                      )}
                    </ul>
                  </div>
                </div>

                {/* Transcript */}
                <div className="glass-card p-6">
                  {isDetectionLoading ? (
                    <div className="panel-skeleton">
                      {[0, 1, 2].map(item => (
                        <div key={item} className="panel-skeleton-card space-y-3">
                          <div className="h-3 w-20 skeleton-block" />
                          <div className="h-3 w-full skeleton-block" />
                          <div className="h-3 w-5/6 skeleton-block" />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <TranscriptPanel
                      sentences={sentences}
                      isStreaming={isCallActive}
                      interimTranscript={interimTranscript}
                      language={activeLanguage}
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Call History - collapsible section below main content */}
            <CallHistory entries={callHistory} />
          </div>
        )}

        {activeTab === 'text-scanner' && (
          <MultilingualTextScanner language={activeLanguage} />
        )}

        {activeTab === 'url-scanner' && (
          <UrlQrScanner language={activeLanguage} />
        )}

        {activeTab === 'privacy' && (
          <PrivacyDemo
            sentences={privacySentences}
            gradientVectors={gradientVectors}
            isCallActive={isCallActive}
          />
        )}

        {activeTab === 'privacy-dashboard' && (
          <PrivacyDashboard />
        )}
      </main>

      <footer className="mt-10 border-t border-slate-200/80 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2.5">
            <img
              src="/vietscam-logo.png"
              alt="VIETSCAM-LITE"
              className="h-6 w-6 rounded-full object-cover ring-1 ring-slate-200"
            />
            <span className="font-semibold text-slate-800">VIETSCAM-LITE</span>
            <span>·</span>
            <span>{isVi ? 'Sinh viên dự thi: Võ Thiện Nhân & Châu Khả Hân' : 'Team: Vo Thien Nhan & Chau Kha Han'}</span>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            <span>
              {isVi ? 'Hướng dẫn bởi' : 'Advised by'}{' '}
              <strong className="text-slate-800">Prof. Hung-yi LEE (NTU Speech Lab)</strong>
            </span>
            <span>·</span>
            <a
              href="https://techday.momo.vn/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-teal-700 hover:underline"
            >
              MoMo TechDay
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
