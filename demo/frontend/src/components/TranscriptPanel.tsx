import { useEffect, useMemo, useRef, useState } from 'react'
import { MessageSquare, Radio, Volume2, ShieldAlert, User, ShieldCheck, Info } from 'lucide-react'

interface TranscriptPanelProps {
  sentences: Array<{
    text: string
    score: number
    index: number
  }>
  isStreaming: boolean
  interimTranscript?: string
  language?: 'en' | 'vi'
}

const KEYWORD_STYLES: Array<{ pattern: RegExp; className: string }> = [
  // Urgency
  {
    pattern: /\b(immediately|urgent|hurry|deadline|today|now|khẩn cấp|ngay lập tức|trong ngày|gấp|hạn chót|ngay nhé|trong 30 phút|ngay bây giờ|chỉ còn)\b/gi,
    className: 'transcript-keyword transcript-keyword-urgent',
  },
  // Payment / Financial
  {
    pattern: /\b(gift cards?|google play|codes?|chuyển khoản|tài khoản tạm giữ|chuyển tiền|kho bạc|nộp tiền|nạp vốn|tiền phạt|tiền cọc|phí bảo lãnh|15 triệu|50 triệu|25 triệu|300 nghìn|tiền)\b/gi,
    className: 'transcript-keyword transcript-keyword-payment',
  },
  // Credentials / PII
  {
    pattern: /\b(password|pin|social security|verification code|bank details?|ssn|mã otp|smart otp|mật khẩu|số cccd|cmnd|số thẻ|16 số|thẻ ngân hàng|mã xác thực)\b/gi,
    className: 'transcript-keyword transcript-keyword-credential',
  },
  // Threats / Legal / Impersonation
  {
    pattern: /\b(arrest|warrant|prosecution|criminal|công an|bộ công an|viện kiểm sát|cục thuế|điều tra|lệnh bắt|bắt tạm giam|khởi tố|phong tỏa|phạt tù|truy nã|rửa tiền|chất cấm|đại úy|cảnh sát)\b/gi,
    className: 'transcript-keyword transcript-keyword-threat',
  },
  // Action / Remote / Links / Isolation
  {
    pattern: /\b(remote access|download|website|click|login|bấm link|vào link|tải app|phòng riêng|giữ bí mật|xác thực|xác minh|không được tiết lộ|không cúp máy)\b/gi,
    className: 'transcript-keyword transcript-keyword-action',
  },
]

function getSentenceTone(score: number, isVi: boolean, isSystem: boolean) {
  if (isSystem) {
    return {
      cardClass: 'border-indigo-200 bg-indigo-50/70',
      badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200 font-semibold',
      badgeText: isVi ? 'HỆ THỐNG' : 'SYSTEM',
    }
  }
  if (score < 0.3) {
    return {
      cardClass: 'border-emerald-200 bg-emerald-50/70 hover:border-emerald-300',
      badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300 font-semibold',
      badgeText: isVi ? 'BÌNH THƯỜNG' : 'SAFE',
    }
  }
  if (score < 0.5) {
    return {
      cardClass: 'border-amber-200 bg-amber-50/70 hover:border-amber-300',
      badgeClass: 'bg-amber-100 text-amber-800 border-amber-300 font-semibold',
      badgeText: isVi ? 'THẬN TRỌNG' : 'CAUTION',
    }
  }
  if (score < 0.75) {
    return {
      cardClass: 'border-orange-300 bg-orange-50/80 hover:border-orange-400 shadow-xs',
      badgeClass: 'bg-orange-100 text-orange-800 border-orange-300 font-bold animate-pulse',
      badgeText: isVi ? 'ĐÁNG NGỜ' : 'SUSPICIOUS',
    }
  }
  return {
    cardClass: 'border-rose-300 bg-rose-50/90 hover:border-rose-400 shadow-xs',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-300 font-bold animate-pulse',
    badgeText: isVi ? 'CẢNH BÁO LỪA ĐẢO' : 'SCAM ALERT',
  }
}

function highlightKeywords(text: string) {
  if (!text) return null

  const matches: Array<{ start: number; end: number; className: string }> = []

  KEYWORD_STYLES.forEach(({ pattern, className }) => {
    const regex = new RegExp(pattern.source, pattern.flags)
    let match = regex.exec(text)
    while (match) {
      matches.push({
        start: match.index,
        end: match.index + match[0].length,
        className,
      })
      match = regex.exec(text)
    }
  })

  matches.sort((a, b) => a.start - b.start || b.end - a.end)

  const segments: Array<{ text: string; className?: string }> = []
  let cursor = 0

  matches.forEach(match => {
    if (match.start < cursor) return
    if (match.start > cursor) {
      segments.push({ text: text.slice(cursor, match.start) })
    }
    segments.push({
      text: text.slice(match.start, match.end),
      className: match.className,
    })
    cursor = match.end
  })

  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor) })
  }

  return segments.map((segment, index) => (
    <span key={`${segment.text}-${index}`} className={segment.className}>
      {segment.text}
    </span>
  ))
}

interface TypewriterSentenceProps {
  text: string
  isLatest: boolean
}

function TypewriterSentence({ text, isLatest }: TypewriterSentenceProps) {
  const [visibleLength, setVisibleLength] = useState(isLatest ? 0 : text.length)

  useEffect(() => {
    if (!isLatest) {
      setVisibleLength(text.length)
      return
    }

    setVisibleLength(0)
    const stepMs = Math.max(12, Math.min(28, 480 / Math.max(text.length, 1)))
    const interval = window.setInterval(() => {
      setVisibleLength(current => {
        if (current >= text.length) {
          window.clearInterval(interval)
          return current
        }
        return current + 1
      })
    }, stepMs)

    return () => window.clearInterval(interval)
  }, [isLatest, text])

  const visibleText = useMemo(() => text.slice(0, visibleLength), [text, visibleLength])
  const isTyping = isLatest && visibleLength < text.length

  return (
    <span className={isTyping ? 'typewriter-cursor' : undefined}>
      {highlightKeywords(visibleText)}
    </span>
  )
}

export default function TranscriptPanel({
  sentences,
  isStreaming,
  interimTranscript = '',
  language = 'vi',
}: TranscriptPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const isVi = language === 'vi'

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [sentences, interimTranscript])

  return (
    <div className="flex flex-col h-full justify-between select-none">
      {/* Header bar */}
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-indigo-50 border border-indigo-200">
            <MessageSquare className="w-4 h-4 text-indigo-600" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              {isVi ? 'Bản Ghi Cuộc Gọi & Giám Định Âm Thanh' : 'Live Call Transcript & Audio Inspection'}
            </h3>
            <p className="text-[10px] text-slate-500">
              {isVi
                ? 'Trích xuất lời thoại (STT) & nhận diện từ khóa thao túng theo thời gian thực'
                : 'Real-time speech-to-text extraction and scam keyword highlighting'}
            </p>
          </div>
        </div>

        {isStreaming ? (
          <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700">
            <Radio className="w-3.5 h-3.5 animate-pulse text-rose-600" />
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider">
              {isVi ? 'ĐANG GIÁM SÁT TRỰC TIẾP' : 'LIVE MONITORING'}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-mono font-semibold">
            <span className="h-2 w-2 rounded-full bg-indigo-500" />
            <span>{isVi ? 'SẴN SÀNG' : 'READY'}</span>
          </div>
        )}
      </div>

      {/* Transcript Scroll Area */}
      <div
        ref={scrollRef}
        className="transcript-scroll space-y-2.5 max-h-[340px] overflow-y-auto pr-1.5 scroll-smooth"
      >
        {sentences.length === 0 && !interimTranscript ? (
          <div className="flex flex-col items-center justify-center py-12 text-center text-slate-500">
            <div className="p-3 rounded-full bg-slate-100 border border-slate-200 mb-2">
              <MessageSquare className="w-6 h-6 opacity-60 text-slate-500" />
            </div>
            <p className="text-xs font-bold text-slate-700">
              {isVi ? 'Đang chờ tín hiệu âm thanh cuộc gọi...' : 'Waiting for incoming call speech...'}
            </p>
            <p className="text-[11px] text-slate-500 mt-1 max-w-[300px]">
              {isVi
                ? 'Bấm chọn một kịch bản bên trên hoặc bật Micro trực tiếp để VIETSCAM-LITE trích xuất và chấm điểm từng lượt thoại.'
                : 'Select a call scenario above or start Live Mic STT to inspect real-time scoring.'}
            </p>
          </div>
        ) : (
          sentences.map((sentence, i) => {
            const isSystem = /^\[(System|Hệ Thống)\]/i.test(sentence.text)
            const isUser = /^\[(You|Nạn Nhân)\]/i.test(sentence.text)
            const tone = getSentenceTone(sentence.score, isVi, isSystem)
            const isLatest = i === sentences.length - 1
            const cleanText = sentence.text.replace(/^\[(You|Scammer|Nạn Nhân|Kẻ Lừa Đảo|System|Hệ Thống)\]\s*/i, '')

            return (
              <div
                key={`${sentence.index}-${i}`}
                className={`
                  group relative rounded-xl border p-3 transition-all duration-300 shadow-xs
                  ${tone.cardClass}
                  ${isLatest && !isSystem ? 'ring-2 ring-indigo-400/40' : ''}
                `}
              >
                {/* Top line of speech bubble */}
                <div className="flex items-center justify-between gap-2 mb-1.5 pb-1.5 border-b border-slate-200/70 text-[11px]">
                  <div className="flex items-center gap-2">
                    {isSystem ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-100 text-indigo-800 border border-indigo-200">
                        <Info className="w-3 h-3" />
                        {isVi ? 'Trạng Thái Hệ Thống' : 'System Notice'}
                      </span>
                    ) : isUser ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-sky-100 text-sky-800 border border-sky-300">
                        <User className="w-3 h-3" />
                        {isVi ? 'Người Nghe (Bạn)' : 'You'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-100 text-rose-800 border border-rose-300">
                        <ShieldAlert className="w-3 h-3" />
                        {isVi ? 'Đối Tượng Gọi' : 'Caller'}
                      </span>
                    )}

                    <span className="font-mono text-[10px] text-slate-500 font-medium">
                      {isVi ? `LƯỢT #${sentence.index + 1}` : `TURN #${sentence.index + 1}`}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {isLatest && isStreaming && !isSystem && (
                      <div className="flex items-center gap-1 text-indigo-700 text-[10px] font-mono font-semibold">
                        <Volume2 className="w-3 h-3 animate-pulse text-indigo-600" />
                        <span>{isVi ? 'ÂM THANH GIỌNG NÓI' : 'SPEECH AUDIO'}</span>
                      </div>
                    )}
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono border ${tone.badgeClass}`}>
                      {tone.badgeText}
                    </span>
                    {!isSystem && (
                      <span className="font-mono text-xs font-bold tabular-nums text-slate-900">
                        {(sentence.score * 100).toFixed(0)}%
                      </span>
                    )}
                  </div>
                </div>

                {/* Spoken sentence content */}
                <p className="font-mono text-xs sm:text-sm leading-relaxed text-slate-800">
                  <TypewriterSentence text={cleanText} isLatest={isLatest} />
                </p>
              </div>
            )
          })
        )}

        {/* Live STT interim recognition preview */}
        {interimTranscript && (
          <div className="rounded-xl border border-indigo-300 bg-indigo-50 p-3 shadow-xs animate-pulse">
            <div className="flex items-center justify-between text-[10px] font-mono font-bold text-indigo-700 mb-1">
              <span>{isVi ? '🎙️ ĐANG NHẬN DIỆN GIỌNG NÓI (STT)...' : '🎙️ LIVE SPEECH RECOGNITION...'}</span>
            </div>
            <p className="font-mono text-xs text-slate-800 italic">"{interimTranscript}"</p>
          </div>
        )}

        {/* Live Audio Streaming Pulse when waiting for next sentence */}
        {isStreaming && sentences.length > 0 && !interimTranscript && (
          <div className="flex items-center justify-between px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50/70 shadow-xs">
            <div className="flex items-center gap-2">
              <div className="flex gap-1 items-center">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
              <span className="text-[11px] font-mono text-slate-700 font-medium">
                {isVi
                  ? 'Đang lắng nghe và phân tích lượt thoại tiếp theo...'
                  : 'Listening and scoring next spoken turn...'}
              </span>
            </div>
            <span className="text-[10px] font-mono text-indigo-700 font-bold">
              {isVi ? '4.34 ms / lượt' : '4.34 ms / turn'}
            </span>
          </div>
        )}
      </div>

      {/* Footer Legend */}
      <div className="mt-3 pt-2.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-600 font-mono">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-slate-500 font-semibold">{isVi ? 'Từ khóa giám định:' : 'Keywords:'}</span>
          <span className="text-amber-800 bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded font-semibold">
            {isVi ? 'Tài chính' : 'Financial'}
          </span>
          <span className="text-rose-800 bg-rose-100 border border-rose-300 px-1.5 py-0.5 rounded font-semibold">
            {isVi ? 'Đe dọa' : 'Threats'}
          </span>
          <span className="text-purple-800 bg-purple-100 border border-purple-300 px-1.5 py-0.5 rounded font-semibold">
            {isVi ? 'Mã OTP / CCCD' : 'OTP / PII'}
          </span>
          <span className="text-orange-800 bg-orange-100 border border-orange-300 px-1.5 py-0.5 rounded font-semibold">
            {isVi ? 'Khẩn cấp' : 'Urgency'}
          </span>
        </div>
        <div className="flex items-center gap-1 text-slate-700 font-semibold">
          <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
          <span>{isVi ? 'Bảo Mật Cục Bộ 100%' : '100% On-Device Privacy'}</span>
        </div>
      </div>
    </div>
  )
}
