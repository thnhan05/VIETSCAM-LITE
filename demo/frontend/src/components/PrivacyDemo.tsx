import { useState, useEffect, useRef, useCallback } from 'react'
import { Lock, Smartphone, Server, ArrowRight, Eye, EyeOff, ShieldCheck, RotateCcw, WifiOff, Wifi } from 'lucide-react'

interface DisplayEntry {
  text: string
  score: number
  features: Record<string, number>
  gradient: number[]
  sigma: number
  epsilon: number
}

// -------- Fallback example data for offline mode --------
const FALLBACK_EXAMPLES: DisplayEntry[] = [
  {
    text: "Chào anh, tôi là Thượng úy Nguyễn Văn Hùng từ Cơ quan Cảnh sát Điều tra Bộ Công an.",
    score: 0.15,
    features: { authority_claim: 0.3, financial_terms: 0.2 } as Record<string, number>,
    gradient: [-0.003421, 0.001872, -0.000543, 0.004219, -0.002103, 0.000891, -0.001567, 0.003245, 0.000123, -0.002876, 0.001432, -0.000765],
    sigma: 0.5,
    epsilon: 1.0,
  },
  {
    text: "Số tài khoản và CCCD của anh đang liên quan trực tiếp đến đường dây rửa tiền và buôn ma túy.",
    score: 0.42,
    features: { urgency: 0.5, financial_terms: 0.7, specific_amount: 0.6, time_pressure: 0.4 } as Record<string, number>,
    gradient: [0.002156, -0.004312, 0.001098, -0.003567, 0.000432, -0.002789, 0.004101, -0.001234, 0.003456, -0.000876, 0.002345, -0.001678],
    sigma: 0.5,
    epsilon: 1.0,
  },
  {
    text: "Yêu cầu anh giữ bí mật và chuyển toàn bộ tiền vào tài khoản thanh tra của viện kiểm sát trước 17h hôm nay.",
    score: 0.88,
    features: { urgency: 0.9, threat_language: 0.8, time_pressure: 0.9, authority_claim: 0.5 } as Record<string, number>,
    gradient: [-0.001234, 0.003678, -0.002901, 0.000456, 0.004512, -0.003123, 0.001789, -0.000345, 0.002567, -0.004089, 0.000912, -0.003456],
    sigma: 0.5,
    epsilon: 1.0,
  },
]

interface PrivacyDemoProps {
  sentences: Array<{
    text: string
    score: number
    features: Record<string, number>
  }>
  gradientVectors: number[][]
  isCallActive: boolean
}

export default function PrivacyDemo({ sentences, gradientVectors, isCallActive }: PrivacyDemoProps) {
  const [wsConnected, setWsConnected] = useState(false)
  const [wsEntries, setWsEntries] = useState<DisplayEntry[]>([])
  const [fallbackEntries, setFallbackEntries] = useState<DisplayEntry[]>([])
  const [isReplaying, setIsReplaying] = useState(false)

  const wsRef = useRef<WebSocket | null>(null)
  const replayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isMountedRef = useRef(true)

  // Try connecting to the privacy-demo WebSocket
  useEffect(() => {
    isMountedRef.current = true
    let ws: WebSocket | null = null

    try {
      const wsBase = import.meta.env.DEV
        ? 'ws://localhost:8000'
        : `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}`
      ws = new WebSocket(`${wsBase}/ws/privacy-demo`)
      wsRef.current = ws

      ws.onopen = () => {
        if (isMountedRef.current) {
          setWsConnected(true)
        }
      }

      ws.onmessage = (event) => {
        if (!isMountedRef.current) return
        try {
          const msg = JSON.parse(event.data)
          if (msg.type === 'dp_update') {
            const entry: DisplayEntry = {
              text: msg.text ?? '',
              score: msg.score ?? 0,
              features: msg.features ?? {},
              gradient: msg.gradient ?? [],
              sigma: msg.sigma ?? 0.5,
              epsilon: msg.epsilon ?? 1.0,
            }
            setWsEntries(prev => [...prev.slice(-9), entry])
          }
        } catch {
          // ignore malformed frame
        }
      }

      ws.onclose = () => {
        if (isMountedRef.current) {
          setWsConnected(false)
        }
      }

      ws.onerror = () => {
        if (isMountedRef.current) {
          setWsConnected(false)
        }
      }
    } catch {
      setWsConnected(false)
    }

    return () => {
      isMountedRef.current = false
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.close()
      }
    }
  }, [])

  // Start offline replay animation
  const startReplay = useCallback(() => {
    setIsReplaying(true)
    setFallbackEntries([])

    let step = 0
    const addNext = () => {
      if (step < FALLBACK_EXAMPLES.length) {
        const item = FALLBACK_EXAMPLES[step]
        setFallbackEntries(prev => [...prev, item])
        step++
        replayTimerRef.current = setTimeout(addNext, 1200)
      } else {
        setIsReplaying(false)
      }
    }

    replayTimerRef.current = setTimeout(addNext, 300)
  }, [])

  // Cleanup replay timer on unmount
  useEffect(() => {
    return () => {
      if (replayTimerRef.current) clearTimeout(replayTimerRef.current)
    }
  }, [])

  // Build live entries from props if a call is active and WS didn't provide entries
  const propEntries: DisplayEntry[] = sentences.map((s, i) => ({
    text: s.text,
    score: s.score,
    features: s.features,
    gradient: gradientVectors[i] ?? [
      (Math.random() - 0.5) * 0.01,
      (Math.random() - 0.5) * 0.01,
      (Math.random() - 0.5) * 0.01,
      (Math.random() - 0.5) * 0.01,
      (Math.random() - 0.5) * 0.01,
      (Math.random() - 0.5) * 0.01,
    ],
    sigma: 0.5,
    epsilon: 1.0,
  }))

  const displayEntries = wsEntries.length > 0
    ? wsEntries
    : propEntries.length > 0
      ? propEntries
      : fallbackEntries

  return (
    <div className="space-y-6">
      {/* Header explanation banner */}
      <div className="glass-card p-6 border-indigo-200 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center flex-shrink-0 shadow-xs">
            <Lock className="w-6 h-6 text-indigo-600" />
          </div>
          <div className="flex-1">
            <h2 className="text-lg font-bold text-slate-900 mb-1">Kiến Trúc Bảo Mật Quyền Riêng Tư Tuyệt Đối</h2>
            <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
              Hệ thống xử lý toàn bộ âm thanh, bóc tách đặc trưng ngôn ngữ và chấm điểm trực tiếp trên thiết bị (Edge Device). Máy chủ trung tâm chỉ nhận các gradient cập nhật đã được áp dụng bảo mật vi phân (Differential Privacy) — một dạng nhiễu toán học không thể đảo ngược để tái dựng cuộc gọi hay dữ liệu người dùng.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 lg:flex-shrink-0">
            {/* Connection status */}
            <div className="flex items-center gap-1.5 text-xs">
              {wsConnected ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700 font-bold">Trực Tiếp</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-slate-500 font-medium">Mô Phỏng Biên</span>
                </>
              )}
            </div>
            {/* Replay button */}
            <button
              onClick={startReplay}
              disabled={isReplaying || isCallActive}
              className={`
                control-button px-3.5 py-2 text-xs font-bold rounded-xl cursor-pointer shadow-xs
                ${isReplaying || isCallActive
                  ? 'opacity-50 cursor-not-allowed bg-slate-100 text-slate-400 border-slate-200'
                  : 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                }
              `}
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isReplaying ? 'animate-spin' : ''}`} />
              {isReplaying ? 'Đang Mô Phỏng...' : 'Xem Mô Phỏng Bảo Mật'}
            </button>
          </div>
        </div>
      </div>

      {/* Side by side panels with noise wall */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_auto_1fr] xl:gap-0">
        {/* Device panel */}
        <div className="glass-card border-indigo-200 overflow-hidden shadow-xs">
          {/* Header */}
          <div className="px-6 py-4 bg-indigo-50/70 border-b border-indigo-200 flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-indigo-100 flex items-center justify-center shadow-xs">
              <Smartphone className="w-4 h-4 text-indigo-600" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-indigo-950">Thiết Bị Của Bạn (Điện Thoại / Thiết Bị Biên)</h3>
              <p className="text-[10px] text-indigo-700 uppercase font-bold tracking-wider">Mọi dữ liệu nhạy cảm lưu tại đây</p>
            </div>
            <Eye className="w-4 h-4 text-indigo-600 ml-auto" />
          </div>

          {/* Content */}
          <div className="p-6 space-y-4 max-h-[500px] overflow-y-auto">
            {displayEntries.length === 0 && !isCallActive ? (
              <div className="text-center py-12">
                <Smartphone className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                <p className="text-sm text-slate-700 font-bold">Bắt đầu cuộc gọi để theo dõi dữ liệu tại máy</p>
                <p className="text-xs text-slate-500 mt-1">Bản ghi đầy đủ và đặc trưng tâm lý hiển thị tại đây</p>
                <p className="text-xs text-slate-500 mt-2">
                  Hoặc bấm <span className="text-indigo-600 font-bold">Xem Mô Phỏng Bảo Mật</span> ở trên
                </p>
              </div>
            ) : (
              displayEntries.map((entry, i) => (
                <div key={i} className="animate-fade-in space-y-2">
                  {/* Transcript text */}
                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 shadow-xs">
                    <p className="text-xs text-slate-500 mb-1 font-bold">Câu thoại #{i + 1}</p>
                    <p className="text-sm text-slate-900 font-mono leading-relaxed">
                      {entry.text}
                    </p>
                  </div>

                  {/* Features + score */}
                  <div className="flex gap-2">
                    <div className="flex-1 bg-slate-50 rounded-xl p-2.5 border border-slate-200 shadow-xs">
                      <p className="text-[10px] text-slate-500 mb-1 font-bold">Điểm Nguy Cơ</p>
                      <p className={`text-lg font-bold tabular-nums ${
                        entry.score < 0.3 ? 'text-emerald-700' :
                        entry.score < 0.5 ? 'text-amber-700' :
                        entry.score < 0.75 ? 'text-orange-700' :
                        'text-rose-700'
                      }`}>
                        {(entry.score * 100).toFixed(1)}%
                      </p>
                    </div>
                    <div className="flex-1 bg-slate-50 rounded-xl p-2.5 border border-slate-200 shadow-xs">
                      <p className="text-[10px] text-slate-500 mb-1 font-bold">Đặc Trưng Phát Hiện</p>
                      <div className="flex flex-wrap gap-1">
                        {Object.entries(entry.features)
                          .filter(([, v]) => v > 0.3)
                          .slice(0, 3)
                          .map(([k]) => (
                            <span key={k} className="text-[9px] px-1.5 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-full font-semibold">
                              {k.replace(/_/g, ' ')}
                            </span>
                          ))
                        }
                      </div>
                    </div>
                  </div>

                  {i < displayEntries.length - 1 && (
                    <div className="border-b border-slate-200" />
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Visual noise wall - dashed vertical privacy boundary */}
        <div className="flex flex-col items-center justify-center px-4 relative">
          {/* Top label */}
          <div className="absolute top-4 bg-white border border-slate-200 shadow-xs px-2.5 py-1 rounded-md z-10">
            <p className="text-[9px] text-slate-600 uppercase tracking-widest font-bold">Rào Chắn</p>
          </div>

          {/* Dashed line */}
          <div className="h-full w-px relative">
            <div
              className="absolute inset-0 w-px"
              style={{
                backgroundImage: 'repeating-linear-gradient(to bottom, #4F46E5 0px, #4F46E5 6px, transparent 6px, transparent 14px)',
                opacity: 0.6,
              }}
            />
            {/* Noise glow effect */}
            <div
              className="absolute inset-0 w-6 -left-[11px]"
              style={{
                background: 'linear-gradient(to right, transparent, rgba(79, 70, 229, 0.08), transparent)',
              }}
            />
          </div>

          {/* Lock icon in the middle */}
          <div className="absolute top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white border border-indigo-300 shadow-md flex items-center justify-center z-10">
            <Lock className="w-3.5 h-3.5 text-indigo-600" />
          </div>

          {/* Bottom label */}
          <div className="absolute bottom-4 bg-white border border-slate-200 shadow-xs px-2.5 py-1 rounded-md z-10">
            <p className="text-[9px] text-slate-600 uppercase tracking-widest font-bold">Bảo Mật Vi Phân</p>
          </div>
        </div>

        {/* Hub server panel */}
        <div className="glass-card border-slate-200 overflow-hidden shadow-xs">
          {/* Header */}
          <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-slate-200/70 flex items-center justify-center shadow-xs">
              <Server className="w-4 h-4 text-slate-600" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">Máy Chủ Trung Tâm (Học Liên Kết)</h3>
              <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Chỉ nhận gradient kèm nhiễu</p>
            </div>
            <EyeOff className="w-4 h-4 text-slate-500 ml-auto" />
          </div>

          {/* Content */}
          <div className="p-6 space-y-4 max-h-[500px] overflow-y-auto">
            {displayEntries.length === 0 && !isCallActive ? (
              <div className="text-center py-12">
                <Server className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                <p className="text-sm text-slate-700 font-bold">Chưa có dữ liệu nào truyền đi</p>
                <p className="text-xs text-slate-500 mt-1">Chỉ các gradient kèm nhiễu mới được tổng hợp</p>
              </div>
            ) : (
              displayEntries.map((entry, i) => (
                <div key={i} className="animate-fade-in">
                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 shadow-xs">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs text-slate-700 font-bold">
                        Bản Cập Nhật Gradient #{i + 1}
                      </p>
                      <span className="text-[9px] px-2 py-0.5 bg-slate-200/80 text-slate-700 rounded-full font-bold">
                        Học Liên Kết Vi Phân
                      </span>
                    </div>
                    <div className="font-mono text-[10px] text-slate-600 leading-relaxed break-all">
                      [{entry.gradient.map((v, j) => (
                        <span key={j}>
                          <span className={
                            Math.abs(v) > 0.003 ? 'text-indigo-600 font-bold' : 'text-slate-500'
                          }>
                            {v.toFixed(6)}
                          </span>
                          {j < entry.gradient.length - 1 ? ', ' : ''}
                        </span>
                      ))}]
                    </div>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="flex items-center gap-1.5">
                        <Lock className="w-2.5 h-2.5 text-slate-500" />
                        <p className="text-[9px] text-slate-600 font-semibold">
                          độ nhiễu σ={entry.sigma.toFixed(1)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <ShieldCheck className="w-2.5 h-2.5 text-emerald-600" />
                        <p className="text-[9px] text-slate-600 font-semibold">
                          ngân sách ε={entry.epsilon.toFixed(1)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Bottom explanation */}
      <div className="glass-card p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:gap-6">
          <div className="flex items-center gap-3 overflow-x-auto pb-1 lg:flex-shrink-0">
            <div className="w-10 h-10 rounded-full bg-indigo-50 border border-indigo-200 flex items-center justify-center shadow-xs">
              <Smartphone className="w-5 h-5 text-indigo-600" />
            </div>
            <ArrowRight className="w-5 h-5 text-slate-400" />
            <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center shadow-xs">
              <Lock className="w-5 h-5 text-slate-600" />
            </div>
            <ArrowRight className="w-5 h-5 text-slate-400" />
            <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center shadow-xs">
              <Server className="w-5 h-5 text-slate-600" />
            </div>
          </div>
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span className="text-sm font-bold text-slate-900">Bảo Vệ Người Dùng Theo Nguyên Tắc Zero-Knowledge</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Âm thanh gốc và lời thoại không bao giờ gửi lên máy chủ hay lưu trữ đám mây. Chỉ các gradient mô hình có gắn nhiễu bảo mật vi phân cục bộ mới được gửi về mạng học liên kết (Federated Learning). Đảm bảo về mặt toán học rằng không một cá nhân hay tổ chức nào có thể tái tạo lại nội dung cuộc gọi của bạn.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
