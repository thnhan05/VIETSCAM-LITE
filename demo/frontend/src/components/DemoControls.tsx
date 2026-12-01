import React, { useState } from 'react'
import { Play, Mic, MicOff, AlertTriangle, Phone, Shield, ShieldAlert, Radio, SlidersHorizontal, AudioLines } from 'lucide-react'
import { localizeCallDescription } from '../utils/i18n'

interface DemoControlsProps {
  onSelectCall: (callId: string) => void
  onStartLiveMic: () => void
  onToggleMic: () => void
  onToggleAutoStt: () => void
  onSelectMicDevice: (deviceValue: string) => void
  isCallActive: boolean
  isMicActive: boolean
  autoSttReply: boolean
  selectedMicDevice: string
  micDevices: Array<{ value: string; label: string }>
  availableCalls: Array<{ id: string; description: string }>
  language?: 'en' | 'vi'
  sttSupported?: boolean
}

const callIcons: Record<string, { icon: React.ReactNode; color: string }> = {
  vi_police_investigation: {
    icon: <ShieldAlert className="w-4 h-4 text-rose-600" />,
    color: 'hover:bg-rose-50/80 hover:border-rose-300 border-slate-200 bg-white',
  },
  vi_bank_otp_theft: {
    icon: <AlertTriangle className="w-4 h-4 text-amber-600" />,
    color: 'hover:bg-amber-50/80 hover:border-amber-300 border-slate-200 bg-white',
  },
  vi_ewallet_lock: {
    icon: <ShieldAlert className="w-4 h-4 text-rose-600" />,
    color: 'hover:bg-rose-50/80 hover:border-rose-300 border-slate-200 bg-white',
  },
  vi_vneid_fake_app: {
    icon: <ShieldAlert className="w-4 h-4 text-rose-600" />,
    color: 'hover:bg-rose-50/80 hover:border-rose-300 border-slate-200 bg-white',
  },
  vi_delivery_customs: {
    icon: <AlertTriangle className="w-4 h-4 text-orange-600" />,
    color: 'hover:bg-orange-50/80 hover:border-orange-300 border-slate-200 bg-white',
  },
  vi_investment_forex: {
    icon: <AlertTriangle className="w-4 h-4 text-yellow-600" />,
    color: 'hover:bg-yellow-50/80 hover:border-yellow-300 border-slate-200 bg-white',
  },
  vi_job_offer: {
    icon: <AlertTriangle className="w-4 h-4 text-purple-600" />,
    color: 'hover:bg-purple-50/80 hover:border-purple-300 border-slate-200 bg-white',
  },
  vi_relative_deepfake: {
    icon: <AlertTriangle className="w-4 h-4 text-pink-600" />,
    color: 'hover:bg-pink-50/80 hover:border-pink-300 border-slate-200 bg-white',
  },
  vi_legitimate: {
    icon: <Shield className="w-4 h-4 text-emerald-600" />,
    color: 'hover:bg-emerald-50/80 hover:border-emerald-300 border-slate-200 bg-white',
  },
  vi_legitimate_delivery: {
    icon: <Shield className="w-4 h-4 text-emerald-600" />,
    color: 'hover:bg-emerald-50/80 hover:border-emerald-300 border-slate-200 bg-white',
  },
  irs_scam: {
    icon: <AlertTriangle className="w-4 h-4 text-rose-600" />,
    color: 'hover:bg-rose-50/80 hover:border-rose-300 border-slate-200 bg-white',
  },
  tech_support: {
    icon: <AlertTriangle className="w-4 h-4 text-orange-600" />,
    color: 'hover:bg-orange-50/80 hover:border-orange-300 border-slate-200 bg-white',
  },
  bank_fraud: {
    icon: <AlertTriangle className="w-4 h-4 text-amber-600" />,
    color: 'hover:bg-amber-50/80 hover:border-amber-300 border-slate-200 bg-white',
  },
  crypto_investment: {
    icon: <AlertTriangle className="w-4 h-4 text-yellow-600" />,
    color: 'hover:bg-yellow-50/80 hover:border-yellow-300 border-slate-200 bg-white',
  },
  grandparent: {
    icon: <AlertTriangle className="w-4 h-4 text-pink-600" />,
    color: 'hover:bg-pink-50/80 hover:border-pink-300 border-slate-200 bg-white',
  },
  amazon_refund: {
    icon: <AlertTriangle className="w-4 h-4 text-amber-600" />,
    color: 'hover:bg-amber-50/80 hover:border-amber-300 border-slate-200 bg-white',
  },
  utility_shutoff: {
    icon: <AlertTriangle className="w-4 h-4 text-orange-600" />,
    color: 'hover:bg-orange-50/80 hover:border-orange-300 border-slate-200 bg-white',
  },
  prize_notification: {
    icon: <AlertTriangle className="w-4 h-4 text-purple-600" />,
    color: 'hover:bg-purple-50/80 hover:border-purple-300 border-slate-200 bg-white',
  },
  legitimate: {
    icon: <Shield className="w-4 h-4 text-emerald-600" />,
    color: 'hover:bg-emerald-50/80 hover:border-emerald-300 border-slate-200 bg-white',
  },
}

export default function DemoControls({
  onSelectCall,
  onStartLiveMic,
  onToggleMic,
  onToggleAutoStt,
  onSelectMicDevice,
  isCallActive,
  isMicActive,
  autoSttReply,
  selectedMicDevice,
  micDevices,
  availableCalls,
  language = 'vi',
  sttSupported = true,
}: DemoControlsProps) {
  const [filterLang, setFilterLang] = useState<'all' | 'vi' | 'en'>('all')
  const isVi = language === 'vi'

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
              <h3 className="text-sm font-bold text-slate-900">
                {isVi ? 'Bảng Điều Khiển Kịch Bản Cuộc Gọi' : 'Call Scenario Console'}
              </h3>
              <p className="text-xs text-slate-500">
                {isVi
                  ? 'Chọn kịch bản mẫu để nghe mô phỏng, bật đối thoại 2 chiều hoặc nói trực tiếp qua Micro.'
                  : 'Launch a sample scenario, enable 2-way conversation, or test live microphone STT.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Language filter pills */}
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs" role="group" aria-label={isVi ? 'Lọc ngôn ngữ kịch bản' : 'Filter scenario language'}>
              <button
                onClick={() => setFilterLang('all')}
                className={`cursor-pointer px-2.5 py-1 rounded-lg transition font-semibold text-[11px] focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:outline-none ${
                  filterLang === 'all'
                    ? 'bg-indigo-600 text-white font-bold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                }`}
              >
                {isVi ? `Tất cả (${availableCalls.length})` : `All (${availableCalls.length})`}
              </button>
              <button
                onClick={() => setFilterLang('vi')}
                className={`cursor-pointer px-2.5 py-1 rounded-lg transition font-semibold text-[11px] flex items-center gap-1.5 focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:outline-none ${
                  filterLang === 'vi'
                    ? 'bg-indigo-600 text-white font-bold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                {isVi ? `Tiếng Việt (${viCount})` : `Vietnamese (${viCount})`}
              </button>
              <button
                onClick={() => setFilterLang('en')}
                className={`cursor-pointer px-2.5 py-1 rounded-lg transition font-semibold text-[11px] flex items-center gap-1.5 focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:outline-none ${
                  filterLang === 'en'
                    ? 'bg-indigo-600 text-white font-bold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                {isVi ? `Tiếng Anh (${enCount})` : `English (${enCount})`}
              </button>
            </div>

            {isCallActive && (
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1.5 shadow-xs">
                <Radio className="h-3.5 w-3.5 animate-pulse text-emerald-600" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  {isVi ? 'Đang Trong Cuộc Gọi' : 'Call Active'}
                </span>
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
                {isVi
                  ? (filterLang === 'vi' ? 'Kịch bản cuộc gọi Tiếng Việt' : filterLang === 'en' ? 'Kịch bản mẫu Tiếng Anh' : 'Danh sách kịch bản kiểm thử')
                  : (filterLang === 'vi' ? 'Vietnamese Call Scenarios' : filterLang === 'en' ? 'English Scam Scenarios' : 'Sample Call Scenarios')}
              </span>
            </div>
            <span className="text-[11px] text-slate-500 font-medium">
              {isVi ? 'Nhấp vào một kịch bản để bắt đầu mô phỏng cuộc gọi' : 'Click any scenario to start simulated call'}
            </span>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {filteredCalls.map((call) => {
              const config = callIcons[call.id] || {
                icon: <Play className="w-4 h-4 text-indigo-600" />,
                color: 'hover:bg-indigo-50/80 hover:border-indigo-300 border-slate-200 bg-white',
              }
              const isLegit = call.id === 'legitimate' || call.id === 'vi_legitimate' || call.id === 'vi_legitimate_delivery'
              const isCallVi = call.id.startsWith('vi_')
              const displayDesc = localizeCallDescription(call.id, call.description, isVi)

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
                      <span className="block truncate text-slate-900 font-semibold">{displayDesc}</span>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold ${isCallVi ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-blue-50 text-blue-700 border border-blue-200'}`}>
                        {isCallVi ? 'VN' : 'EN'}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-[10px] font-normal text-slate-500">
                      {isVi
                        ? (isLegit ? 'Cuộc gọi an toàn (Hợp pháp)' : 'Mô phỏng kịch bản lừa đảo')
                        : (isLegit ? 'Legitimate baseline' : 'Scam simulation replay')}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Right: Interactive 2-Way Dialog + Live Browser STT */}
        <div className="flex min-w-0 flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 shadow-xs xl:w-[350px]">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-800">
              {isVi ? 'Chế Độ Giọng Nói (STT)' : 'Voice & STT Mode'}
            </span>
            <button
              onClick={onToggleMic}
              disabled={isCallActive}
              aria-label={isMicActive ? 'Tắt đối thoại 2 chiều' : 'Bật đối thoại 2 chiều'}
              className={`
                flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold
                transition-all duration-200 border cursor-pointer focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:outline-none shadow-xs
                ${isMicActive
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-indigo-500/20 shadow-sm'
                  : isCallActive
                    ? 'opacity-40 cursor-not-allowed bg-slate-100 text-slate-400 border-slate-200'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100 hover:text-slate-900'
                }
              `}
            >
              {isMicActive ? (
                <Mic className="w-3.5 h-3.5 text-white animate-pulse" />
              ) : (
                <MicOff className="w-3.5 h-3.5 text-slate-500" />
              )}
              {isVi
                ? (isMicActive ? 'Đối thoại 2 chiều: Bật' : 'Đối thoại 2 chiều: Tắt')
                : (isMicActive ? '2-Way Mic: ON' : '2-Way Mic: OFF')}
            </button>
          </div>

          <span className={`text-[11px] leading-relaxed ${isMicActive ? 'text-indigo-700 font-medium' : 'text-slate-500'}`}>
            {isVi
              ? (isMicActive
                  ? 'Khi bật: Bạn và AI có thể đối thoại liên tiếp nhiều lượt theo đúng kịch bản bằng giọng nói (Micro STT) hoặc nhập văn bản.'
                  : 'Chế độ nghe tự động: Phát tuần tự các lượt thoại (vẫn có thể nhắn/nói chen bất kỳ lúc nào).')
              : (isMicActive
                  ? 'Active: Continuous multi-turn 2-way conversation via Browser STT or text replies.'
                  : 'Auto playback: Replays scenario lines sequentially (you can still reply anytime).')}
          </span>

          {/* Auto-listen after TTS toggle */}
          {sttSupported && (
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] text-slate-700 font-semibold cursor-pointer select-none shadow-2xs">
              <input
                type="checkbox"
                checked={autoSttReply}
                onChange={onToggleAutoStt}
                className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              />
              <span>
                {isVi
                  ? 'Tự động bật Micro (STT) sau mỗi câu đối phương nói'
                  : 'Auto-open Mic (STT) after each caller sentence'}
              </span>
            </label>
          )}

          {/* Dedicated Live Mic STT Monitoring Button */}
          <button
            onClick={onStartLiveMic}
            disabled={isCallActive}
            className={`w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-all shadow-xs cursor-pointer ${
              isCallActive
                ? 'opacity-40 cursor-not-allowed bg-slate-100 text-slate-400 border-slate-200'
                : 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
            }`}
          >
            <AudioLines className="w-4 h-4" />
            {isVi ? 'Nói Trực Tiếp Qua Micro (STT Tiếng Việt)' : 'Start Live Microphone Detection (STT)'}
          </button>

          {!sttSupported && (
            <span className="text-[10px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
              {isVi
                ? 'Trình duyệt hiện tại chưa bật Web Speech STT (khuyên dùng Chrome/Edge) — vẫn hỗ trợ nhập phản hồi văn bản 2 chiều.'
                : 'Browser SpeechRecognition unsupported (use Chrome/Edge) — text dialog still works.'}
            </span>
          )}

          {micDevices.length > 0 && !isCallActive && (
            <select
              value={selectedMicDevice}
              onChange={(e) => onSelectMicDevice(e.target.value)}
              className="px-3 py-1.5 text-[11px] bg-white text-slate-700 border border-slate-300 rounded-lg w-full shadow-xs focus:border-indigo-500 focus:outline-none cursor-pointer"
              disabled={isCallActive}
            >
              {micDevices.map((device) => (
                <option key={device.value} value={device.value}>
                  {device.label}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
    </div>
  )
}
