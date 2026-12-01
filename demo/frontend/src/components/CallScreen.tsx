import { useEffect, useState } from 'react'
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  Volume2,
  Grid3X3,
  UserCircle2,
  Wifi,
  Battery,
  Signal,
  Camera,
  ShieldAlert,
  ShieldCheck,
  Activity,
} from 'lucide-react'
import FraudAlert from './FraudAlert'

interface CallScreenProps {
  callerName: string
  callerNumber: string
  duration: number
  isActive: boolean
  onEndCall: () => void
  onBlock: () => void
  onDismissAlert: () => void
  alertLevel: 'safe' | 'low' | 'medium' | 'high' | 'critical'
  alertReasons: string[]
  fraudScore: number
  language?: 'en' | 'vi'
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

function getCurrentTime(language: 'en' | 'vi' = 'vi'): string {
  const now = new Date()
  return now.toLocaleTimeString(language === 'vi' ? 'vi-VN' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: language !== 'vi',
  })
}

export default function CallScreen({
  callerName,
  callerNumber,
  duration,
  isActive,
  onEndCall,
  onBlock,
  onDismissAlert,
  alertLevel,
  alertReasons,
  fraudScore,
  language = 'en',
}: CallScreenProps) {
  const [isMuted, setIsMuted] = useState(false)
  const [isSpeaker, setIsSpeaker] = useState(false)
  const [isScreenShaking, setIsScreenShaking] = useState(false)

  const isThreat = alertLevel === 'high' || alertLevel === 'critical'
  const showAlert = isActive && (isThreat || alertLevel === 'medium')
  const callerInitials = callerName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join('')

  useEffect(() => {
    if (!showAlert) return

    setIsScreenShaking(true)
    const timeout = window.setTimeout(() => {
      setIsScreenShaking(false)
    }, 480)

    return () => window.clearTimeout(timeout)
  }, [showAlert, alertLevel])

  return (
    <div className={`w-full h-full flex flex-col bg-gradient-to-b from-slate-100 via-white to-slate-100 relative overflow-hidden select-none ${isScreenShaking ? 'phone-screen-shake' : ''}`}>
      {/* Ambient background glow when active call */}
      {isActive && (
        <div 
          className={`absolute inset-0 pointer-events-none transition-opacity duration-700 ${
            isThreat ? 'opacity-40 bg-[radial-gradient(ellipse_at_top,rgba(244,63,94,0.18),transparent_70%)]' : 'opacity-40 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.15),transparent_70%)]'
          }`} 
        />
      )}

      {/* Status bar */}
      <div className="relative z-30 flex items-center justify-between px-7 pt-4 pb-1 text-[11px] text-slate-800">
        <span className="min-w-[52px] font-bold tracking-wide font-mono text-slate-800">{getCurrentTime(language)}</span>
        <div className="w-[126px]" />
        <div className="flex min-w-[56px] items-center justify-end gap-1.5 text-slate-700">
          <Signal className="h-3 w-3" />
          <span className="text-[9px] font-mono font-bold text-indigo-600">5G</span>
          <Wifi className="h-3.5 w-3.5" />
          <Battery className="h-3.5 w-3.5" />
        </div>
      </div>

      {/* Fraud Alert Overlay */}
      {showAlert && (
        <div className="absolute inset-0 z-20 pt-[42px]">
          <FraudAlert
            riskLevel={alertLevel as 'medium' | 'high' | 'critical'}
            score={fraudScore}
            reasons={alertReasons}
            language={language}
            onBlock={onBlock}
            onDismiss={onDismissAlert}
          />
        </div>
      )}

      {/* Main call content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 relative z-10">
        {isActive ? (
          <>
            {/* Top Threat Ribbon */}
            <div className={`mb-3 px-3 py-1 rounded-full border text-[10px] font-bold tracking-wider uppercase flex items-center gap-1.5 shadow-xs transition-all duration-300 ${
              alertLevel === 'critical' 
                ? 'bg-rose-50 border-rose-300 text-rose-700 animate-pulse'
                : alertLevel === 'high'
                ? 'bg-amber-50 border-amber-300 text-amber-800'
                : 'bg-emerald-50 border-emerald-300 text-emerald-800'
            }`}>
              {isThreat ? (
                <>
                  <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                  <span>{language === 'vi' ? 'CẢNH BÁO: CUỘC GỌI ĐÁNG NGỜ' : 'SUSPICIOUS CALL DETECTED'}</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{language === 'vi' ? 'VIETSCAM-LITE BẢO VỆ' : 'SENTINEL EDGE GUARD'}</span>
                </>
              )}
            </div>

            {/* Caller avatar */}
            <div className="relative mb-3.5">
              <div className={`relative w-[86px] h-[86px] rounded-full flex items-center justify-center overflow-hidden transition-all duration-500 ${
                alertLevel === 'critical' 
                  ? 'ring-4 ring-rose-500 shadow-[0_0_30px_rgba(244,63,94,0.35)] animate-pulse' 
                  : alertLevel === 'high' 
                  ? 'ring-4 ring-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.25)]' 
                  : 'ring-2 ring-indigo-400 shadow-[0_0_20px_rgba(99,102,241,0.2)]'
              }`}>
                <div className="absolute inset-0 bg-gradient-to-tr from-slate-100 via-indigo-50 to-indigo-100" />
                <div className="absolute inset-x-4 bottom-0 h-[40px] rounded-t-[24px] bg-indigo-200/50" />
                <div className="absolute left-1/2 top-[16px] h-[24px] w-[24px] -translate-x-1/2 rounded-full bg-indigo-300/60" />
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-white/90 px-2 py-0.5 shadow-xs border border-indigo-200">
                  <span className="text-[10px] font-bold font-mono tracking-widest text-indigo-900">{callerInitials || 'VS'}</span>
                </div>
              </div>

              {/* Status pill badge */}
              <div className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full border-2 border-white flex items-center justify-center shadow-xs ${
                isThreat ? 'bg-rose-500' : 'bg-gradient-to-tr from-indigo-600 to-purple-600 shadow-xs'
              }`}>
                <Activity className="w-3 h-3 text-white animate-pulse" />
              </div>
            </div>

            {/* Caller info */}
            <h2 className="text-base font-extrabold text-slate-900 text-center leading-snug max-w-[210px] truncate">{callerName}</h2>
            <p className="text-[11px] text-slate-500 mt-0.5 font-mono font-semibold tracking-wider">{callerNumber}</p>

            {/* Call timer with pulsing indicator */}
            <div className="mt-2.5 flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200 shadow-xs">
              <div className={`w-1.5 h-1.5 rounded-full ${
                alertLevel === 'critical' ? 'bg-rose-500 animate-ping' :
                alertLevel === 'high' ? 'bg-amber-500 animate-ping' :
                'bg-emerald-500 animate-pulse'
              }`} />
              <span className="text-xs text-slate-800 font-mono font-bold tabular-nums">
                {formatDuration(duration)}
              </span>
            </div>

            {/* LIVE AUDIO WAVEFORM VISUALIZER */}
            <div className="mt-4 flex flex-col items-center gap-1.5 w-full px-2">
              <div className="flex items-center justify-center gap-1 h-[28px] w-full px-4">
                {[0.4, 0.8, 1.2, 0.6, 1.0, 1.4, 0.9, 0.5, 1.1, 0.7, 1.3, 0.6, 0.9, 0.4].map((scale, i) => (
                  <div
                    key={i}
                    className={`soundwave-bar ${isThreat ? 'soundwave-bar-threat' : ''}`}
                    style={{
                      animationDelay: `${(i * 0.08).toFixed(2)}s`,
                      height: `${Math.round(8 + scale * 12)}px`,
                    }}
                  />
                ))}
              </div>
              <span className="text-[8px] font-mono tracking-widest uppercase text-slate-400 font-semibold">
                {language === 'vi' ? 'PHỔ ÂM THANH • GIỌNG NÓI TRỰC TIẾP' : 'AUDIO STREAM ACTIVE'}
              </span>
            </div>

            {(callerName === 'Live Microphone' || callerName === 'Micro Trực Tiếp' || callerName === 'Micro Trên Thiết Bị') && (
              <div className="mt-2.5 px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center gap-1.5 shadow-xs">
                <Mic className="w-3.5 h-3.5 text-indigo-600 animate-pulse" />
                <p className="text-[10px] text-indigo-900 text-center font-bold tracking-wide">
                  {language === 'vi' ? 'Hãy nói: Micro đang phân tích giọng nói...' : 'Speak now: live mic analysis in progress'}
                </p>
              </div>
            )}
          </>
        ) : (
          /* Idle state */
          <div className="text-center space-y-3">
            <div className="w-18 h-18 rounded-3xl bg-indigo-50 border border-indigo-200 flex items-center justify-center mx-auto shadow-xs">
              <Phone className="w-8 h-8 text-indigo-600" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-800">
                {language === 'vi' ? 'Sẵn Sàng Nhận Cuộc Gọi' : 'Ready For Incoming Calls'}
              </h2>
              <p className="text-xs text-slate-500 mt-1 max-w-[200px] mx-auto leading-relaxed">
                {language === 'vi' ? 'Chọn kịch bản ở bảng điều khiển bên cạnh để bắt đầu mô phỏng' : 'Select a sample call on the scenario console to begin'}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Bottom action buttons */}
      {isActive && (
        <div className="pb-8 px-6 relative z-10">
          {/* Action row */}
          <div className="grid grid-cols-4 gap-3 mb-5" role="toolbar" aria-label="Điều khiển cuộc gọi">
            <button
              onClick={() => setIsMuted(!isMuted)}
              aria-label={language === 'vi' ? (isMuted ? 'Bật micro' : 'Tắt micro') : (isMuted ? 'Unmute microphone' : 'Mute microphone')}
              aria-pressed={isMuted}
              className="flex flex-col items-center gap-1.5 group cursor-pointer focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:outline-none rounded-2xl"
            >
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center border transition-all shadow-xs ${
                isMuted 
                  ? 'bg-rose-600 border-rose-600 text-white shadow-md shadow-rose-500/25' 
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
              }`}>
                {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </div>
              <span className="text-[10px] font-semibold text-slate-600">
                {language === 'vi' ? (isMuted ? 'Bật mic' : 'Tắt mic') : (isMuted ? 'Unmute' : 'Mute')}
              </span>
            </button>

            <button
              aria-label={language === 'vi' ? 'Mở bàn phím số' : 'Open Keypad'}
              className="flex flex-col items-center gap-1.5 group cursor-pointer focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:outline-none rounded-2xl"
            >
              <div className="w-11 h-11 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-xs">
                <Grid3X3 className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-semibold text-slate-600">
                {language === 'vi' ? 'Bàn phím' : 'Keypad'}
              </span>
            </button>

            <button
              onClick={() => setIsSpeaker(!isSpeaker)}
              aria-label={language === 'vi' ? (isSpeaker ? 'Tắt loa ngoài' : 'Bật loa ngoài') : (isSpeaker ? 'Turn off speaker' : 'Turn on speaker')}
              aria-pressed={isSpeaker}
              className="flex flex-col items-center gap-1.5 group cursor-pointer focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:outline-none rounded-2xl"
            >
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center border transition-all shadow-xs ${
                isSpeaker 
                  ? 'bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-500/25' 
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
              }`}>
                <Volume2 className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-semibold text-slate-600">
                {language === 'vi' ? 'Loa ngoài' : 'Speaker'}
              </span>
            </button>

            <button
              aria-label={language === 'vi' ? 'Mở danh bạ' : 'Open Contacts'}
              className="flex flex-col items-center gap-1.5 group cursor-pointer focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:outline-none rounded-2xl"
            >
              <div className="w-11 h-11 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-xs">
                <UserCircle2 className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-semibold text-slate-600">
                {language === 'vi' ? 'Danh bạ' : 'Contacts'}
              </span>
            </button>
          </div>

          {/* End call button */}
          <div className="flex justify-center">
            <button
              onClick={onEndCall}
              aria-label={language === 'vi' ? 'Ngắt cuộc gọi' : 'End Call'}
              className="w-14 h-14 rounded-full bg-gradient-to-tr from-rose-600 to-rose-500 flex items-center justify-center hover:from-rose-500 hover:to-rose-400 transition-all shadow-lg shadow-rose-500/30 active:scale-95 border border-rose-400/40 cursor-pointer focus-visible:ring-4 focus-visible:ring-rose-500/50 focus-visible:outline-none"
              title={language === 'vi' ? 'Ngắt cuộc gọi' : 'End Call'}
            >
              <PhoneOff className="w-6 h-6 text-white rotate-[135deg]" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
