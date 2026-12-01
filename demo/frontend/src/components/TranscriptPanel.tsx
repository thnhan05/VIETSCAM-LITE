import { useEffect, useMemo, useRef, useState } from 'react'
import { MessageSquare, Radio, Volume2, ShieldAlert, User, ShieldCheck } from 'lucide-react'

interface TranscriptPanelProps {
  sentences: Array<{
    text: string
    score: number
    index: number
  }>
  isStreaming: boolean
}

const KEYWORD_STYLES: Array<{ pattern: RegExp; className: string }> = [
  // Urgency
  {
    pattern: /\b(immediately|urgent|hurry|deadline|today|now|khẩn cấp|ngay lập tức|trong ngày|gấp|hạn chót|ngay nhé|trong 30 phút|ngay bây giờ)\b/gi,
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

function getSentenceTone(score: number) {
  if (score < 0.3) {
    return {
      cardClass: 'border-emerald-200 bg-emerald-50/70 hover:border-emerald-300',
      badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300 font-semibold',
      badgeText: 'BÌNH THƯỜNG',
      dotClass: 'bg-emerald-500',
    }
  }
  if (score < 0.5) {
    return {
      cardClass: 'border-amber-200 bg-amber-50/70 hover:border-amber-300',
      badgeClass: 'bg-amber-100 text-amber-800 border-amber-300 font-semibold',
      badgeText: 'THẬN TRỌNG',
      dotClass: 'bg-amber-500',
    }
  }
  if (score < 0.75) {
    return {
      cardClass: 'border-orange-300 bg-orange-50/80 hover:border-orange-400 shadow-xs',
      badgeClass: 'bg-orange-100 text-orange-800 border-orange-300 font-bold animate-pulse',
      badgeText: 'ĐÁNG NGỜ',
      dotClass: 'bg-orange-500',
    }
  }
  return {
    cardClass: 'border-rose-300 bg-rose-50/90 hover:border-rose-400 shadow-xs',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-300 font-bold animate-pulse',
    badgeText: 'CẢNH BÁO LỪA ĐẢO',
    dotClass: 'bg-rose-600',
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

export default function TranscriptPanel({ sentences, isStreaming }: TranscriptPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [sentences])

  return (
    <div className="flex flex-col h-full justify-between select-none">
      {/* Header bar */}
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/5">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-indigo-500/15 border border-indigo-500/30">
            <MessageSquare className="w-4 h-4 text-indigo-400" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Bản Ghi Cuộc Gọi & Giám Định Âm Thanh</h3>
            <p className="text-[10px] text-slate-400">Trích xuất lời thoại & nhận diện từ khóa theo thời gian thực</p>
          </div>
        </div>

        {isStreaming ? (
          <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-rose-500/15 border border-rose-500/40 text-rose-300">
            <Radio className="w-3.5 h-3.5 animate-pulse text-rose-400" />
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider">ĐANG GIÁM SÁT TRỰC TIẾP</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-xs text-slate-400 font-mono">
            <span className="h-2 w-2 rounded-full bg-indigo-400/80" />
            <span>SẴN SÀNG</span>
          </div>
        )}
      </div>

      {/* Transcript Scroll Area */}
      <div
        ref={scrollRef}
        className="transcript-scroll space-y-2.5 max-h-[340px] overflow-y-auto pr-1.5 scroll-smooth"
      >
        {sentences.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center text-slate-400">
            <div className="p-3 rounded-full bg-slate-100 border border-slate-200 mb-2">
              <MessageSquare className="w-6 h-6 opacity-60 text-slate-500" />
            </div>
            <p className="text-xs font-semibold text-slate-700">Đang chờ tín hiệu âm thanh cuộc gọi...</p>
            <p className="text-[11px] text-slate-500 mt-1 max-w-[280px]">
              Bấm chọn một kịch bản cuộc gọi bên trên để xem VietScam-Lite trích xuất và chấm điểm từng lượt thoại.
            </p>
          </div>
        ) : (
          sentences.map((sentence, i) => {
            const tone = getSentenceTone(sentence.score)
            const isLatest = i === sentences.length - 1
            const isUser = sentence.text.startsWith('[You]') || sentence.text.startsWith('[Nạn Nhân]')
            const cleanText = sentence.text.replace(/^\[(You|Scammer|Nạn Nhân|Kẻ Lừa Đảo|System)\]\s*/i, '')

            return (
              <div
                key={`${sentence.index}-${i}`}
                className={`
                  group relative rounded-xl border p-3 transition-all duration-300 shadow-xs
                  ${tone.cardClass}
                  ${isLatest ? 'ring-2 ring-indigo-400/40' : ''}
                `}
              >
                {/* Top line of speech bubble: Speaker indicator, sequence, and risk score */}
                <div className="flex items-center justify-between gap-2 mb-1.5 pb-1.5 border-b border-slate-200/60 text-[11px]">
                  <div className="flex items-center gap-2">
                    {isUser ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-sky-100 text-sky-800 border border-sky-300">
                        <User className="w-3 h-3" />
                        Người Nghe
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-100 text-rose-800 border border-rose-300">
                        <ShieldAlert className="w-3 h-3" />
                        Đối Tượng Gọi
                      </span>
                    )}

                    <span className="font-mono text-[10px] text-slate-500 font-medium">
                      LƯỢT #{sentence.index + 1}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {isLatest && isStreaming && (
                      <div className="flex items-center gap-1 text-indigo-700 text-[10px] font-mono font-semibold">
                        <Volume2 className="w-3 h-3 animate-pulse text-indigo-600" />
                        <span>SPEECH AUDIO</span>
                      </div>
                    )}
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono border ${tone.badgeClass}`}>
                      {tone.badgeText}
                    </span>
                    <span className="font-mono text-xs font-bold tabular-nums text-slate-900">
                      {(sentence.score * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>

                {/* Spoken sentence content with keyword highlighting */}
                <p className="font-mono text-xs sm:text-sm leading-relaxed text-slate-800">
                  <TypewriterSentence text={cleanText} isLatest={isLatest} />
                </p>
              </div>
            )
          })
        )}

        {/* Live Audio Streaming Pulse when waiting for next sentence */}
        {isStreaming && sentences.length > 0 && (
          <div className="flex items-center justify-between px-3 py-2 rounded-xl border border-indigo-500/30 bg-indigo-500/10 shadow-sm">
            <div className="flex items-center gap-2">
              <div className="flex gap-1 items-center">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
              <span className="text-[11px] font-mono text-slate-300">
                Đang lắng nghe và trích xuất câu thoại tiếp theo...
              </span>
            </div>
            <span className="text-[10px] font-mono text-indigo-300 font-semibold">4.34 ms / turn</span>
          </div>
        )}
      </div>

      {/* Footer Legend */}
      <div className="mt-3 pt-2.5 border-t border-white/5 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400 font-mono">
        <div className="flex items-center gap-3">
          <span className="text-slate-400">Từ khóa giám định:</span>
          <span className="text-amber-400 bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 rounded">Tài chính</span>
          <span className="text-rose-400 bg-rose-500/15 border border-rose-500/30 px-1.5 py-0.5 rounded">Đe dọa</span>
          <span className="text-purple-400 bg-purple-500/15 border border-purple-500/30 px-1.5 py-0.5 rounded">Mã OTP / CCCD</span>
          <span className="text-orange-400 bg-orange-500/15 border border-orange-500/30 px-1.5 py-0.5 rounded">Khẩn cấp</span>
        </div>
        <div className="flex items-center gap-1 text-slate-300">
          <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
          <span>Bảo Mật Cục Bộ 100%</span>
        </div>
      </div>
    </div>
  )
}
