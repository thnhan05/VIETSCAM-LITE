import { ShieldAlert, AlertTriangle, Info, ShieldX } from 'lucide-react'

interface FraudAlertProps {
  riskLevel: 'medium' | 'high' | 'critical'
  score: number
  reasons: string[]
  language?: 'en' | 'vi'
  onBlock: () => void
  onDismiss: () => void
}

export default function FraudAlert({
  riskLevel,
  score,
  reasons,
  language = 'en',
  onBlock,
  onDismiss,
}: FraudAlertProps) {
  const isVi = language === 'vi'

  const configs = {
    critical: {
      bg: 'bg-gradient-to-b from-rose-600/98 to-rose-700/98',
      border: 'border-rose-400',
      icon: <ShieldX className="w-10 h-10 text-white drop-shadow-md" />,
      title: isVi ? 'PHÁT HIỆN LỪA ĐẢO' : 'FRAUD DETECTED',
      subtitle: isVi ? 'Cuộc gọi có dấu hiệu lừa đảo nguy hiểm' : 'This call exhibits strong fraud indicators',
      containerClass: 'alert-overlay alert-overlay-critical',
      badgeClass: 'bg-white/20 text-white',
    },
    high: {
      bg: 'bg-gradient-to-b from-amber-600/98 to-amber-700/98',
      border: 'border-amber-400',
      icon: <AlertTriangle className="w-10 h-10 text-white drop-shadow-md" />,
      title: isVi ? 'CUỘC GỌI NGUY CƠ CAO' : 'HIGH RISK CALL',
      subtitle: isVi ? 'Phát hiện nhiều dấu hiệu thao túng' : 'Suspicious patterns detected',
      containerClass: 'alert-overlay',
      badgeClass: 'bg-white/20 text-white',
    },
    medium: {
      bg: 'bg-white/95',
      border: 'border-amber-300',
      icon: <Info className="w-6 h-6 text-amber-600" />,
      title: isVi ? 'Cảnh Giác' : 'Caution',
      subtitle: isVi ? 'Có một số dấu hiệu đáng ngờ' : 'Some suspicious indicators present',
      containerClass: 'alert-banner',
      badgeClass: 'bg-amber-100 text-amber-800 border border-amber-300',
    },
  }

  const config = configs[riskLevel]
  const percentage = Math.round(score * 100)

  if (riskLevel === 'medium') {
    return (
      <div className={`mx-3 mt-2 ${config.containerClass}`}>
        <div className={`${config.bg} alert-banner-card backdrop-blur-xl rounded-xl border ${config.border} p-3 shadow-lg shadow-amber-500/10`}>
          <div className="flex items-center gap-3">
            {config.icon}
            <div className="flex-1">
              <p className="text-xs font-bold text-amber-800">{config.title}</p>
              <p className="text-[10px] text-slate-600 font-medium">{config.subtitle}</p>
            </div>
            <div className={`px-2 py-0.5 rounded-full ${config.badgeClass} text-[10px] font-bold`}>
              {percentage}%
            </div>
          </div>
          {reasons.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {reasons.slice(0, 3).map((reason, i) => (
                <span key={i} className="text-[9px] px-1.5 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 rounded-full font-medium">
                  {reason}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    )
  }

  // Full overlay for high/critical
  return (
    <div className={`w-full h-full ${config.containerClass}`}>
      <div className={`alert-overlay-panel w-full h-full ${config.bg} backdrop-blur-xl border-y ${config.border} flex flex-col items-center justify-center px-6`}>
        {/* Risk icon */}
        <div className="relative mb-4">
          <div className="w-20 h-20 rounded-full bg-white/10 flex items-center justify-center">
            {config.icon}
          </div>
          {riskLevel === 'critical' && (
            <div className="absolute inset-0 w-20 h-20 rounded-full border-2 border-white/30 animate-ping" />
          )}
        </div>

        {/* Title */}
        <h3 className="text-xl font-bold text-white tracking-wide mb-1 text-center">
          {config.title}
        </h3>
        <p className="text-xs text-white/80 mb-3 text-center">
          {config.subtitle}
        </p>

        {/* Confidence score */}
        <div className={`${config.badgeClass} px-4 py-1.5 rounded-full text-sm font-bold mb-4`}>
          {percentage}% {isVi ? 'Độ tin cậy' : 'Confidence'}
        </div>

        {/* Reasons */}
        {reasons.length > 0 && (
          <div className="w-full max-w-[220px] mb-6 space-y-1.5">
            {reasons.slice(0, 4).map((reason, i) => (
              <div key={i} className="flex items-center gap-2 text-[11px] text-white/90">
                <div className="w-1 h-1 rounded-full bg-white/60 flex-shrink-0" />
                <span>{reason}</span>
              </div>
            ))}
          </div>
        )}

        {/* Action buttons */}
        <div className="w-full max-w-[220px] space-y-2">
          <button
            onClick={onBlock}
            className="w-full py-2.5 rounded-xl bg-white text-rose-600 font-bold text-sm flex items-center justify-center gap-2 hover:bg-slate-50 transition-colors active:scale-[0.98] shadow-md cursor-pointer"
          >
            <ShieldAlert className="w-4 h-4 text-rose-600" />
            {isVi ? 'Chặn cuộc gọi' : 'Block Caller'}
          </button>
          <button
            onClick={onDismiss}
            className="w-full py-2.5 rounded-xl bg-white/20 text-white font-medium text-sm hover:bg-white/30 transition-colors active:scale-[0.98] cursor-pointer"
          >
            {isVi ? 'Bỏ qua cảnh báo' : 'Dismiss'}
          </button>
        </div>

        {/* VIETSCAM-LITE branding */}
        <p className="text-[8px] text-white/60 mt-4 tracking-widest uppercase font-mono font-semibold">
          {isVi ? 'Bảo vệ bởi VIETSCAM-LITE Cận Biên' : 'Protected by VIETSCAM-LITE Edge'}
        </p>
      </div>
    </div>
  )
}
