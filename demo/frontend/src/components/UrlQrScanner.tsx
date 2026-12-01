import React, { useState } from 'react'
import { Link2, QrCode, AlertTriangle, CheckCircle, ShieldAlert, Globe, ArrowRight, ExternalLink, Zap } from 'lucide-react'

interface UrlScanResult {
  url: string
  is_malicious: boolean
  risk_score: number
  risk_level: string
  threat_indicators: string[]
  domain_analysis: {
    hostname: string
    path_depth: number
    entropy: number
    is_ip_address: boolean
    is_shortened: boolean
  }
  recommendations: string[]
  scan_type?: string
  qr_warning?: string
}

const PRESET_URLS = [
  {
    label: '🚨 Giả Mạo IP Cổng Ngân Hàng',
    url: 'http://192.168.1.105:8080/vietcombank-login-secure.xyz',
  },
  {
    label: '🚨 Lừa Đảo Tên Miền Đuôi .TOP',
    url: 'https://techcombank-xacminh-smartotp.top/verify',
  },
  {
    label: '⚠️ Link Rút Gọn Nhận Thưởng Ảo',
    url: 'http://bit.ly/claim-shopee-reward-95m',
  },
  {
    label: '✅ Cổng Thông Tin Vietcombank Thật',
    url: 'https://vietcombank.com.vn/personal/savings',
  },
]

export default function UrlQrScanner({ language = 'vi' }: { language?: 'en' | 'vi' }) {
  const [activeMode, setActiveMode] = useState<'url' | 'qr'>('url')
  const [inputVal, setInputVal] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [result, setResult] = useState<UrlScanResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleScan = async (target: string = inputVal) => {
    if (!target.trim()) return
    setIsLoading(true)
    setError(null)

    const endpoint = activeMode === 'url' ? '/api/v1/url-scan' : '/api/v1/qr-scan'
    const body = activeMode === 'url' ? { url: target, lang: language } : { payload: target, lang: language }

    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!resp.ok) throw new Error(`Mã lỗi HTTP ${resp.status}`)
      const data = await resp.json()
      setResult(data)
    } catch (err: any) {
      setError(err?.message || 'Không thể kiểm tra mục tiêu. Vui lòng kiểm tra lại kết nối.')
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

  const getRiskLabel = (level: string) => {
    switch (level) {
      case 'CRITICAL':
        return 'CỰC KỲ NGUY HIỂM'
      case 'HIGH':
        return 'NGUY CƠ CAO'
      case 'MEDIUM':
        return 'RỦI RO TRUNG BÌNH'
      case 'LOW':
        return 'RỦI RO THẤP'
      default:
        return 'AN TOÀN'
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Input Section */}
      <div className="lg:col-span-6 space-y-4">
        <div className="card-panel p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveMode('url')
                  setResult(null)
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeMode === 'url'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Link2 className="w-3.5 h-3.5" />
                Quét Đường Dẫn (URL)
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveMode('qr')
                  setResult(null)
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeMode === 'qr'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" />
                Quét Mã QR / Quishing
              </button>
            </div>
            <span className="text-[11px] text-slate-500 font-mono font-medium">Kênh: Web / QR</span>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            {activeMode === 'url'
              ? 'Phân tích đường link để phát hiện tên miền mạo danh ngân hàng, biến dị entropy bất thường, máy chủ IP trần và tên miền cấp cao (TLD) lừa đảo.'
              : 'Kiểm tra chuỗi dữ liệu giải mã từ mã QR nhằm phát hiện bẫy Quishing, link giả mạo cổng đăng nhập và chuyển tiền phi pháp.'}
          </p>

          <div className="space-y-2">
            <label className="text-xs text-slate-700 font-bold">
              {activeMode === 'url' ? 'Địa chỉ liên kết web (URL):' : 'Nội dung chuỗi ký tự giải mã từ mã QR:'}
            </label>
            <input
              type="text"
              value={inputVal}
              onChange={e => setInputVal(e.target.value)}
              placeholder={activeMode === 'url' ? 'https://techcombank-xacminh-smartotp.top/verify' : 'https://pay-qr.xyz/auth?code=...'}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition font-mono shadow-xs"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PRESET_URLS.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setInputVal(p.url)
                  void handleScan(p.url)
                }}
                className="text-[11px] px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:text-indigo-700 hover:bg-indigo-50 hover:border-indigo-200 transition font-medium cursor-pointer shadow-xs"
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void handleScan(inputVal)}
            disabled={isLoading || !inputVal.trim()}
            className="w-full control-button px-4 py-2.5 bg-indigo-600 text-white font-bold hover:bg-indigo-700 disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center gap-2 text-xs shadow-md shadow-indigo-500/20 rounded-xl cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5" />
            {isLoading ? 'Đang Phân Tích Máy Chủ & Tên Miền...' : 'Kiểm Tra An Toàn Đường Dẫn'}
          </button>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl border border-rose-300 bg-rose-50 text-rose-800 text-xs flex items-center gap-2 shadow-xs">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
            <span className="font-semibold">{error}</span>
          </div>
        )}
      </div>

      {/* Results Section */}
      <div className="lg:col-span-6 space-y-4">
        {result ? (
          <div className="card-panel p-5 space-y-5 animate-in fade-in duration-200">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-xl border shadow-xs ${getRiskColor(result.risk_level)}`}>
                  {result.is_malicious ? (
                    <ShieldAlert className="w-6 h-6 text-rose-600" />
                  ) : (
                    <CheckCircle className="w-6 h-6 text-emerald-600" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-bold uppercase tracking-wider border shadow-xs ${getRiskColor(result.risk_level)}`}>
                      {getRiskLabel(result.risk_level)}
                    </span>
                    <span className="text-xs text-slate-500 font-mono font-bold">
                      Chỉ số nguy cơ: {(result.risk_score * 100).toFixed(1)}%
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 mt-1 break-all">
                    {result.domain_analysis?.hostname || result.url}
                  </h3>
                </div>
              </div>
            </div>

            {/* Quishing warning if applicable */}
            {result.qr_warning && (
              <div className="p-3 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs flex items-start gap-2 shadow-xs">
                <QrCode className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span className="font-medium">{result.qr_warning}</span>
              </div>
            )}

            {/* Forensic Domain Analysis */}
            {result.domain_analysis && (
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/80 space-y-1 shadow-xs">
                  <div className="text-[10px] text-slate-500 uppercase font-bold">Độ Biến Dị (Entropy)</div>
                  <div className="text-base font-extrabold font-mono text-slate-900">
                    {result.domain_analysis.entropy} <span className="text-xs font-normal text-slate-500">bits</span>
                  </div>
                  <div className="text-[10px] text-slate-500 font-medium">
                    {result.domain_analysis.entropy > 3.8 ? '⚠️ Biến dị thuật toán cao (DGA/Tạo tự động)' : 'Cấu trúc từ ngữ tự nhiên'}
                  </div>
                </div>

                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/80 space-y-1 shadow-xs">
                  <div className="text-[10px] text-slate-500 uppercase font-bold">Loại Máy Chủ / Định Danh</div>
                  <div className="text-base font-extrabold font-mono text-slate-900">
                    {result.domain_analysis.is_ip_address ? 'Địa Chỉ IP Trần' : result.domain_analysis.is_shortened ? 'Link Rút Gọn' : 'Tên Miền Đăng Ký'}
                  </div>
                  <div className="text-[10px] text-slate-500 font-medium">
                    Độ sâu đường dẫn: {result.domain_analysis.path_depth} phân đoạn
                  </div>
                </div>
              </div>
            )}

            {/* Threat Indicators */}
            <div className="space-y-2">
              <div className="text-xs text-slate-700 uppercase tracking-wider font-bold">
                Dấu Hiệu Nguy Cơ Phát Hiện:
              </div>
              <ul className="space-y-1.5">
                {result.threat_indicators.map((ind, idx) => (
                  <li key={idx} className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800 flex items-start gap-2 shadow-xs">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <span className="font-medium">{ind}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Recommendations */}
            {result.recommendations.length > 0 && (
              <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/80 space-y-1.5 shadow-xs">
                <div className="text-xs text-emerald-900 font-bold flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  Khuyến Nghị Bảo Vệ:
                </div>
                <ul className="space-y-1">
                  {result.recommendations.map((rec, idx) => (
                    <li key={idx} className="text-xs text-emerald-950 flex items-start gap-2 font-medium">
                      <span className="text-emerald-600 font-bold">•</span>
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <div className="card-panel p-12 text-center text-slate-500 space-y-3 bg-white">
            <Link2 className="w-10 h-10 text-slate-400 mx-auto" />
            <h3 className="text-sm font-bold text-slate-700">Sẵn Sàng Phân Tích Liên Kết & Quét Mã QR</h3>
            <p className="text-xs max-w-sm mx-auto text-slate-500 leading-relaxed">
              Nhập đường dẫn trang web hoặc chuỗi mã QR để phân tích dấu hiệu mạo danh ngân hàng, tên miền lừa đảo và bẫy quishing mà không cần truy cập trực tiếp.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
