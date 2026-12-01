import React, { useState } from 'react'
import { Play, Mic, MicOff, AlertTriangle, Phone, Shield, ShieldAlert, Radio, SlidersHorizontal, Globe } from 'lucide-react'

interface DemoControlsProps {
  onSelectCall: (callId: string) => void
  onToggleMic: () => void
  onSelectMicDevice: (deviceValue: string) => void
  isCallActive: boolean
  isMicActive: boolean
  selectedMicDevice: string
  micDevices: Array<{ value: string; label: string }>
  availableCalls: Array<{ id: string; description: string }>
}

const callIcons: Record<string, { icon: React.ReactNode; color: string; tag: string }> = {
  vi_police_investigation: {
    icon: <ShieldAlert className="w-4 h-4 text-rose-600" />,
    color: 'hover:bg-rose-50/80 hover:border-rose-300 border-slate-200 bg-white',
    tag: 'VIETNAMESE',
  },
  vi_bank_otp_theft: {
    icon: <AlertTriangle className="w-4 h-4 text-amber-600" />,
    color: 'hover:bg-amber-50/80 hover:border-amber-300 border-slate-200 bg-white',
    tag: 'VIETNAMESE',
  },
  vi_delivery_customs: {
    icon: <AlertTriangle className="w-4 h-4 text-orange-600" />,
    color: 'hover:bg-orange-50/80 hover:border-orange-300 border-slate-200 bg-white',
    tag: 'VIETNAMESE',
  },
  vi_investment_forex: {
    icon: <AlertTriangle className="w-4 h-4 text-yellow-600" />,
    color: 'hover:bg-yellow-50/80 hover:border-yellow-300 border-slate-200 bg-white',
    tag: 'VIETNAMESE',
  },
  vi_job_offer: {
    icon: <AlertTriangle className="w-4 h-4 text-purple-600" />,
    color: 'hover:bg-purple-50/80 hover:border-purple-300 border-slate-200 bg-white',
    tag: 'VIETNAMESE',
  },
  vi_legitimate: {
    icon: <Shield className="w-4 h-4 text-emerald-600" />,
    color: 'hover:bg-emerald-50/80 hover:border-emerald-300 border-slate-200 bg-white',
    tag: 'VIETNAMESE',
  },
  irs_scam: {
    icon: <AlertTriangle className="w-4 h-4 text-rose-600" />,
    color: 'hover:bg-rose-50/80 hover:border-rose-300 border-slate-200 bg-white',
    tag: 'ENGLISH',
  },
  tech_support: {
    icon: <AlertTriangle className="w-4 h-4 text-orange-600" />,
    color: 'hover:bg-orange-50/80 hover:border-orange-300 border-slate-200 bg-white',
    tag: 'ENGLISH',
  },
  bank_fraud: {
    icon: <AlertTriangle className="w-4 h-4 text-amber-600" />,
    color: 'hover:bg-amber-50/80 hover:border-amber-300 border-slate-200 bg-white',
    tag: 'ENGLISH',
  },
  crypto_investment: {
    icon: <AlertTriangle className="w-4 h-4 text-yellow-600" />,
    color: 'hover:bg-yellow-50/80 hover:border-yellow-300 border-slate-200 bg-white',
    tag: 'ENGLISH',
  },
  grandparent: {
    icon: <AlertTriangle className="w-4 h-4 text-pink-600" />,
    color: 'hover:bg-pink-50/80 hover:border-pink-300 border-slate-200 bg-white',
    tag: 'ENGLISH',
  },
  amazon_refund: {
    icon: <AlertTriangle className="w-4 h-4 text-amber-600" />,
    color: 'hover:bg-amber-50/80 hover:border-amber-300 border-slate-200 bg-white',
    tag: 'ENGLISH',
  },
  utility_shutoff: {
    icon: <AlertTriangle className="w-4 h-4 text-orange-600" />,
    color: 'hover:bg-orange-50/80 hover:border-orange-300 border-slate-200 bg-white',
    tag: 'ENGLISH',
  },
  prize_notification: {
    icon: <AlertTriangle className="w-4 h-4 text-purple-600" />,
    color: 'hover:bg-purple-50/80 hover:border-purple-300 border-slate-200 bg-white',
    tag: 'ENGLISH',
  },
  legitimate: {
    icon: <Shield className="w-4 h-4 text-emerald-600" />,
    color: 'hover:bg-emerald-50/80 hover:border-emerald-300 border-slate-200 bg-white',
    tag: 'ENGLISH',
  },
}

export default function DemoControls({
  onSelectCall,
  onToggleMic,
  onSelectMicDevice,
  isCallActive,
  isMicActive,
  selectedMicDevice,
  micDevices,
  availableCalls,
}: DemoControlsProps) {
  const [filterLang, setFilterLang] = useState<'all' | 'vi' | 'en'>('all')

  const filteredCalls = availableCalls.filter((call) => {
    if (filterLang === 'vi') return call.id.startsWith('vi_')
    if (filterLang === 'en') return !call.id.startsWith('vi_')
    return true
  })

  const viCount = availableCalls.filter(c => c.id.startsWith('vi_')).length
  const enCount = availableCalls.filter(c => !c.id.startsWith('vi_')).length

  return (
    <div className="hero-panel overflow-hidden rounded-2xl">
      {/* Top action bar */}
      <div className="border-b border-slate-200 bg-slate-50/80 px-4 py-3 sm:px-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-xl border border-indigo-200 bg-indigo-50 shadow-xs">
              <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Bảng Điều Khiển Kịch Bản (Scenario Console)</h3>
              <p className="text-xs text-slate-500">Khởi chạy kịch bản cuộc gọi mẫu hoặc kích hoạt Micro tương tác trực tiếp.</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Language filter pills */}
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs" role="group" aria-label="Lọc ngôn ngữ kịch bản">
              <button
                onClick={() => setFilterLang('all')}
                aria-label="Xem tất cả kịch bản"
                className={`cursor-pointer px-2.5 py-1 rounded-lg transition font-semibold text-[11px] focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:outline-none ${
                  filterLang === 'all'
                    ? 'bg-indigo-600 text-white font-bold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                }`}
              >
                Tất cả ({availableCalls.length})
              </button>
              <button
                onClick={() => setFilterLang('vi')}
                aria-label="Xem kịch bản tiếng Việt"
                className={`cursor-pointer px-2.5 py-1 rounded-lg transition font-semibold text-[11px] flex items-center gap-1.5 focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:outline-none ${
                  filterLang === 'vi'
                    ? 'bg-indigo-600 text-white font-bold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                Tiếng Việt ({viCount})
              </button>
              <button
                onClick={() => setFilterLang('en')}
                aria-label="Xem kịch bản tiếng Anh"
                className={`cursor-pointer px-2.5 py-1 rounded-lg transition font-semibold text-[11px] flex items-center gap-1.5 focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:outline-none ${
                  filterLang === 'en'
                    ? 'bg-indigo-600 text-white font-bold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                English ({enCount})
              </button>
            </div>

            {isCallActive && (
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1.5 shadow-xs">
                <Radio className="h-3.5 w-3.5 animate-pulse text-emerald-600" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Đang Trong Cuộc Gọi</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-5 p-4 sm:p-5 xl:flex-row xl:items-start xl:justify-between">
        {/* Left: sample calls */}
        <div className="flex flex-1 flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-indigo-600" />
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                {filterLang === 'vi' ? 'Kịch bản cuộc gọi Tiếng Việt' : filterLang === 'en' ? 'English Scam Scenarios' : 'Kịch bản mẫu kiểm thử'}
              </span>
            </div>
            <span className="text-[11px] text-slate-500 font-medium">
              Nhấp vào một kịch bản để bắt đầu mô phỏng cuộc gọi
            </span>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {filteredCalls.map((call) => {
              const config = callIcons[call.id] || {
                icon: <Play className="w-4 h-4 text-indigo-600" />,
                color: 'hover:bg-indigo-50/80 hover:border-indigo-300 border-slate-200 bg-white',
                tag: call.id.startsWith('vi_') ? 'VIETNAMESE' : 'ENGLISH',
              }
              const isLegit = call.id === 'legitimate' || call.id === 'vi_legitimate'
              const isVi = call.id.startsWith('vi_')

              return (
                <button
                  key={call.id}
                  onClick={() => onSelectCall(call.id)}
                  disabled={isCallActive}
                  className={`
                    control-button min-h-[64px] justify-start px-3 py-2.5 text-left text-xs font-medium border rounded-xl shadow-xs transition-all duration-200
                    ${isCallActive ? 'opacity-50 cursor-not-allowed bg-slate-50 border-slate-200 text-slate-400' : `${config.color} shadow-xs hover:shadow-sm`}
                  `}
                >
                  <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200 shadow-xs">
                    {config.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-1">
                      <span className="block truncate text-slate-900 font-semibold">{call.description}</span>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold ${isVi ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-blue-50 text-blue-700 border border-blue-200'}`}>
                        {isVi ? 'VI' : 'EN'}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-[10px] font-normal text-slate-500">
                      {isLegit ? (isVi ? 'Cuộc gọi an toàn (Benign)' : 'Benign baseline') : (isVi ? 'Mô phỏng lừa đảo' : 'Risk pattern replay')}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Right: mic toggle */}
        <div className="flex min-w-0 flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 shadow-xs xl:w-[330px]">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-800">Chế Độ Giọng Nói (Mic)</span>
            <button
              onClick={onToggleMic}
              disabled={isCallActive}
              aria-label={isMicActive ? "Tắt micro tương tác" : "Bật micro tương tác"}
              className={`
                flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold
                transition-all duration-200 border cursor-pointer focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:outline-none shadow-xs
                ${isMicActive
                  ? 'bg-rose-600 text-white border-rose-600 shadow-rose-500/20 shadow-sm'
                  : isCallActive
                    ? 'opacity-40 cursor-not-allowed bg-slate-100 text-slate-400 border-slate-200'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100 hover:text-slate-900 hover:border-slate-400'
                }
              `}
            >
              {isMicActive ? (
                <Mic className="w-3.5 h-3.5 text-white animate-pulse" />
              ) : (
                <MicOff className="w-3.5 h-3.5 text-slate-500" />
              )}
              {isMicActive ? 'Mic: Đang Bật' : 'Live Mic: Tắt'}
            </button>
          </div>

          {!isCallActive && (
            <>
              <span className={`text-[11px] leading-relaxed ${isMicActive ? 'text-indigo-700 font-medium' : 'text-slate-500'}`}>
                {isMicActive
                  ? 'Micro đang bật: Bạn có thể đóng vai nạn nhân trả lời kẻ lừa đảo qua giọng nói.'
                  : 'Chế độ kịch bản tự động: Backend tự động phát từng lượt thoại kèm âm thanh.'}
              </span>

              <select
                value={selectedMicDevice}
                onChange={(e) => onSelectMicDevice(e.target.value)}
                className="px-3 py-2 text-xs bg-white text-slate-800 border border-slate-300 rounded-lg min-w-[260px] shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                disabled={isCallActive || micDevices.length === 0}
              >
                {micDevices.length === 0 ? (
                  <option value="">Không tìm thấy thiết bị thu âm</option>
                ) : (
                  micDevices.map((device) => (
                    <option key={device.value} value={device.value}>
                      {device.label}
                    </option>
                  ))
                )}
              </select>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
