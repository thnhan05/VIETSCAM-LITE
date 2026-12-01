import React, { useState } from 'react'
import { AlertTriangle, CheckCircle, ShieldAlert, Cpu, Globe, ArrowRight, Zap, RefreshCw, FileText } from 'lucide-react'
import { localizeScamCategory, localizeTacticName } from '../utils/i18n'

interface DetectionResult {
  is_scam: boolean
  risk_score: number
  risk_level: string
  detected_languages: string[]
  scam_categories: string[]
  social_engineering_patterns: string[]
  evidence: string[]
  explanation: string
  recommended_actions: string[]
  model_version: string
  inference_time_ms: number
}

const PRESET_EXAMPLES = [
  {
    label: '🇻🇳 Giả danh Bộ Công An',
    text: 'Chào anh, tôi là Thượng úy Nguyễn Văn Hùng từ Cơ quan Cảnh sát Điều tra Bộ Công an. Số tài khoản và CCCD của anh đang liên quan trực tiếp đến đường dây rửa tiền và buôn ma túy. Yêu cầu chuyển ngay toàn bộ tiền tiết kiệm vào tài khoản thanh tra để tạm giữ phục vụ điều tra.',
  },
  {
    label: '🇻🇳 Giả danh Vietcombank đòi OTP',
    text: 'Ngân hàng Vietcombank kính báo: Tài khoản của quý khách bị nghi ngờ đăng nhập trái phép. Vui lòng đọc ngay mã Smart OTP 6 số để nhân viên hủy lệnh giao dịch gian lận 50 triệu đồng.',
  },
  {
    label: '🌐 Pha trộn Anh–Việt (Code-Switching)',
    text: 'Tài khoản bank của anh đã bị lock do security violation, vui lòng click link verify account ngay lập tức để unlock.',
  },
  {
    label: '🇺🇸 Giả danh Sở Thuế IRS đe dọa',
    text: 'This is Officer Michael Davis from the Internal Revenue Service. A federal arrest warrant has been issued in your name. You must wire $4,500 immediately to the federal clearance account.',
  },
  {
    label: '✅ Tin nhắn tiền điện hợp pháp',
    text: 'Điện lực Hà Nội trân trọng thông báo tiền điện tháng 10 của quý khách là 645.000đ, hạn thanh toán từ ngày 15 đến ngày 20 qua ứng dụng ngân hàng.',
  },
]

export default function MultilingualTextScanner({ language = 'vi' }: { language?: 'en' | 'vi' }) {
  const [inputText, setInputText] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [result, setResult] = useState<DetectionResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const isVi = language === 'vi'

  const handleScan = async (textToScan: string = inputText) => {
    if (!textToScan.trim()) return
    setIsLoading(true)
    setError(null)
    try {
      const resp = await fetch('/api/v1/detect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textToScan, metadata: { ui_language: language } }),
      })
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
      const data: DetectionResult = await resp.json()
      setResult(data)
    } catch (err: any) {
      setError(err?.message || (isVi ? 'Không thể kết nối đến máy chủ nhận diện.' : 'Failed to connect to detection backend'))
    } finally {
      setIsLoading(false)
    }
  }

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'CRITICAL':
        return 'text-rose-700 bg-rose-50 border-rose-300'
      case 'HIGH':
        return 'text-amber-800 bg-amber-50 border-amber-300'
      case 'MEDIUM':
        return 'text-amber-800 bg-amber-50 border-amber-300'
      case 'LOW':
        return 'text-blue-700 bg-blue-50 border-blue-200'
      default:
        return 'text-emerald-700 bg-emerald-50 border-emerald-300'
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Input Column */}
      <div className="lg:col-span-6 space-y-4">
        <div className="card-panel p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold flex items-center gap-2 text-slate-900">
              <FileText className="w-5 h-5 text-indigo-600" />
              Quét Tin Nhắn & Văn Bản Lừa Đảo Đa Kênh
            </h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-mono font-semibold">
              Hỗ Trợ Tiếng Việt & Quốc Tế
            </span>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Dán bất kỳ tin nhắn SMS, Zalo, Telegram, email hoặc đoạn thoại ghi chép. Hệ thống tự động phát hiện ngôn ngữ, bóc tách từ khóa vay mượn và chỉ ra các chiêu trò thao túng tâm lý.
          </p>

          <textarea
            value={inputText}
            onChange={e => setInputText(e.target.value)}
            rows={5}
            placeholder="Nhập hoặc dán nội dung tin nhắn tiếng Việt, English, hoặc tiếng pha trộn cần kiểm tra..."
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition resize-none font-sans shadow-xs"
          />

          <div className="flex flex-col gap-3">
            <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">Ví dụ kiểm tra nhanh:</div>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_EXAMPLES.map((ex, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setInputText(ex.text)
                    void handleScan(ex.text)
                  }}
                  className="text-[11px] px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:text-indigo-700 hover:bg-indigo-50 hover:border-indigo-200 transition font-medium cursor-pointer shadow-xs"
                >
                  {ex.label}
                </button>
              ))}
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => void handleScan(inputText)}
                disabled={isLoading || !inputText.trim()}
                className="control-button px-5 py-2.5 bg-indigo-600 text-white font-bold hover:bg-indigo-700 disabled:opacity-40 disabled:pointer-events-none flex items-center gap-2 text-xs shadow-md shadow-indigo-500/20 rounded-xl cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Đang Phân Tích...
                  </>
                ) : (
                  <>
                    <Zap className="w-3.5 h-3.5" />
                    Phân Tích Dấu Hiệu Lừa Đảo
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl border border-rose-300 bg-rose-50 text-rose-800 text-xs flex items-center gap-2 shadow-xs">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
            <span className="font-semibold">{error}</span>
          </div>
        )}
      </div>

      {/* Results Column */}
      <div className="lg:col-span-6 space-y-4">
        {result ? (
          <div className="card-panel p-5 space-y-5 animate-in fade-in duration-200">
            {/* Header / Risk Tier */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-xl border shadow-xs ${getRiskColor(result.risk_level)}`}>
                  {result.is_scam ? (
                    <ShieldAlert className="w-6 h-6 text-rose-600" />
                  ) : (
                    <CheckCircle className="w-6 h-6 text-emerald-600" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-bold uppercase tracking-wider border shadow-xs ${getRiskColor(result.risk_level)}`}>
                      {result.risk_level === 'CRITICAL' ? 'CỰC KỲ NGUY HIỂM' :
                       result.risk_level === 'HIGH' ? 'NGUY CƠ CAO' :
                       result.risk_level === 'MEDIUM' ? 'THẬN TRỌNG' :
                       result.risk_level === 'LOW' ? 'RỦI RO THẤP' : 'AN TOÀN'}
                    </span>
                    <span className="text-xs text-slate-500 font-mono font-bold">
                      Điểm rủi ro: {(result.risk_score * 100).toFixed(1)}%
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 mt-1">
                    {result.is_scam ? 'Phát Hiện Dấu Hiệu Lừa Đảo & Thao Túng Tâm Lý' : 'Không Phát Hiện Dấu Hiệu Lừa Đảo (An Toàn)'}
                  </h3>
                </div>
              </div>

              <div className="text-right text-[11px] text-slate-500 font-mono">
                <div>Độ trễ: <span className="text-indigo-600 font-bold">{result.inference_time_ms} ms</span></div>
                <div className="text-[10px] text-slate-400 font-medium">{result.model_version}</div>
              </div>
            </div>

            {/* Language & Tactics metadata */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/80 space-y-1.5 shadow-xs">
                <div className="text-[10px] text-slate-500 uppercase tracking-wider font-bold flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5 text-indigo-600" />
                  Ngôn Ngữ Nhận Diện
                </div>
                <div className="flex flex-wrap gap-1">
                  {result.detected_languages.map(lang => (
                    <span key={lang} className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[11px] font-mono uppercase font-bold border border-indigo-200">
                      {lang === 'vi' ? '🇻🇳 Tiếng Việt' : lang === 'en' ? '🇺🇸 Tiếng Anh' : lang === 'zh' ? '🇨🇳 Tiếng Trung' : lang}
                    </span>
                  ))}
                  {result.detected_languages.length > 1 && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 text-[10px] font-semibold border border-amber-200">
                      Pha trộn Anh - Việt (Code-Switched)
                    </span>
                  )}
                </div>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/80 space-y-1.5 shadow-xs">
                <div className="text-[10px] text-slate-500 uppercase tracking-wider font-bold flex items-center gap-1">
                  <Cpu className="w-3.5 h-3.5 text-indigo-600" />
                  Phân Loại Lừa Đảo
                </div>
                <div className="flex flex-wrap gap-1">
                  {result.scam_categories.map(cat => (
                    <span key={cat} className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-800 text-[11px] font-medium shadow-xs">
                      {localizeScamCategory(cat, isVi)}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Behavioral Patterns */}
            {result.social_engineering_patterns.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs text-slate-700 uppercase tracking-wider font-bold">
                  Chiêu Trò Thao Túng Tâm Lý Phát Hiện:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {result.social_engineering_patterns.map(pat => (
                    <span
                      key={pat}
                      className="px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-xs font-mono font-bold shadow-xs"
                    >
                      ⚠️ {localizeTacticName(pat, isVi)}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Explanation Prose */}
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2 shadow-xs">
              <div className="text-xs text-slate-900 font-bold">Tóm Tắt Phân Tích Của AI:</div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {result.explanation}
              </p>
            </div>

            {/* Evidence Snippets */}
            {result.evidence.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-xs text-slate-700 font-bold">Bằng Chứng & Từ Khóa Cảnh Báo:</div>
                <ul className="space-y-1">
                  {result.evidence.map((ev, idx) => (
                    <li key={idx} className="text-xs text-slate-700 flex items-start gap-2">
                      <ArrowRight className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                      <span>{ev}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Recommendations */}
            {result.recommended_actions.length > 0 && (
              <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/80 space-y-2 shadow-xs">
                <div className="text-xs text-amber-900 font-bold flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-amber-700" />
                  Khuyến Nghị Phòng Ngừa Tức Thì:
                </div>
                <ul className="space-y-1">
                  {result.recommended_actions.map((act, idx) => (
                    <li key={idx} className="text-xs text-amber-950 flex items-start gap-2 font-medium">
                      <span className="text-amber-700 font-bold">•</span>
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <div className="card-panel p-12 text-center text-slate-500 space-y-3 bg-white">
            <Zap className="w-10 h-10 text-slate-400 mx-auto" />
            <h3 className="text-sm font-bold text-slate-700">Sẵn Sàng Phân Tích Tin Nhắn</h3>
            <p className="text-xs max-w-sm mx-auto text-slate-500 leading-relaxed">
              Chọn một trong các kịch bản mẫu ở bên trái hoặc dán nội dung tin nhắn bất kỳ để kiểm tra với độ trễ dưới 5ms.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
