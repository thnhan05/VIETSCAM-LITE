import { useState } from 'react'
import {
  ChevronDown,
  ChevronUp,
  Phone,
  AlertTriangle,
  Shield,
  Clock,
} from 'lucide-react'
import { localizeFeatureName } from '../utils/i18n'

// -------- Types --------
export interface CallHistoryEntry {
  id: string
  callType: string
  callLabel: string
  duration: number         // seconds
  peakScore: number
  finalScore: number
  outcome: 'Blocked' | 'Dismissed' | 'Completed'
  timestamp: number        // Date.now()
  totalSentences: number
  topFeatures: string[]
}

interface CallHistoryProps {
  entries: CallHistoryEntry[]
}

// -------- Helpers --------
function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

function relativeTime(timestamp: number): string {
  const diff = Math.floor((Date.now() - timestamp) / 1000)
  if (diff < 5) return 'vừa xong'
  if (diff < 60) return `${diff} giây trước`
  const mins = Math.floor(diff / 60)
  if (mins < 60) return `${mins} phút trước`
  const hours = Math.floor(mins / 60)
  return `${hours} giờ trước`
}

function getOutcomeLabel(outcome: string): string {
  switch (outcome) {
    case 'Blocked':
      return 'Đã Chặn'
    case 'Dismissed':
      return 'Bỏ Qua'
    case 'Completed':
    default:
      return 'Hoàn Thành'
  }
}

function getOutcomeStyle(outcome: string): { bg: string; text: string; border: string } {
  switch (outcome) {
    case 'Blocked':
      return { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' }
    case 'Dismissed':
      return { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' }
    case 'Completed':
    default:
      return { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' }
  }
}

function getScoreColor(score: number): string {
  if (score < 0.3) return 'text-emerald-700'
  if (score < 0.5) return 'text-amber-700'
  if (score < 0.75) return 'text-orange-700'
  return 'text-rose-700'
}

function getScoreBgColor(score: number): string {
  if (score < 0.3) return 'bg-emerald-50 border-emerald-200 text-emerald-700'
  if (score < 0.5) return 'bg-amber-50 border-amber-200 text-amber-700'
  if (score < 0.75) return 'bg-orange-50 border-orange-200 text-orange-700'
  return 'bg-rose-50 border-rose-200 text-rose-700'
}

function getCallIcon(callType: string) {
  switch (callType) {
    case 'irs_scam':
    case 'tech_support':
    case 'bank_fraud':
    case 'vi_police_investigation':
    case 'vi_bank_otp_theft':
    case 'vi_ewallet_lock':
    case 'vi_vneid_fake_app':
    case 'vi_relative_deepfake':
    case 'vi_delivery_customs':
    case 'vi_investment_forex':
    case 'vi_job_offer':
      return <AlertTriangle className="w-4 h-4" />
    case 'legitimate':
    case 'vi_legitimate':
    case 'vi_legitimate_delivery':
      return <Shield className="w-4 h-4" />
    default:
      return <Phone className="w-4 h-4" />
  }
}

function getCallIconColor(callType: string): string {
  switch (callType) {
    case 'irs_scam':
    case 'vi_police_investigation':
    case 'vi_bank_otp_theft':
    case 'vi_ewallet_lock':
    case 'vi_vneid_fake_app':
      return 'text-rose-600 bg-rose-50 border border-rose-200'
    case 'tech_support':
    case 'vi_delivery_customs':
    case 'vi_investment_forex':
    case 'vi_relative_deepfake':
      return 'text-orange-600 bg-orange-50 border border-orange-200'
    case 'bank_fraud':
    case 'vi_job_offer':
      return 'text-amber-600 bg-amber-50 border border-amber-200'
    case 'legitimate':
    case 'vi_legitimate':
    case 'vi_legitimate_delivery':
      return 'text-emerald-600 bg-emerald-50 border border-emerald-200'
    default:
      return 'text-slate-600 bg-slate-100 border border-slate-200'
  }
}

// -------- Component --------
export default function CallHistory({ entries }: CallHistoryProps) {
  const [isExpanded, setIsExpanded] = useState(true)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  return (
    <div className="glass-card overflow-hidden">
      {/* Collapsible header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between px-4 py-4 hover:bg-slate-50 transition-colors sm:px-6 cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <Clock className="w-4 h-4 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-800">Lịch Sử Cuộc Gọi Gần Đây</h3>
          {entries.length > 0 && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200 tabular-nums">
              {entries.length} cuộc
            </span>
          )}
        </div>
        {isExpanded ? (
          <ChevronUp className="w-4 h-4 text-slate-500" />
        ) : (
          <ChevronDown className="w-4 h-4 text-slate-500" />
        )}
      </button>

      {/* Body */}
      {isExpanded && (
        <div className="border-t border-slate-200">
          {entries.length === 0 ? (
            /* Empty state */
            <div className="flex flex-col items-center justify-center py-10 px-6">
              <Phone className="w-8 h-8 text-slate-300 mb-3" />
              <p className="text-sm text-slate-700 font-semibold">Chưa có cuộc gọi nào.</p>
              <p className="text-xs text-slate-500 mt-1">Bấm chọn kịch bản mẫu ở trên để xem đánh giá theo thời gian thực tại đây.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {entries.map((entry) => {
                const outcomeStyle = getOutcomeStyle(entry.outcome)
                return (
                  <div key={entry.id}>
                    {/* Row */}
                    <button
                      onClick={() => setSelectedId(selectedId === entry.id ? null : entry.id)}
                      className="w-full flex flex-col items-start gap-3 px-4 py-3.5 text-left hover:bg-slate-50/80 transition-colors sm:px-6 lg:flex-row lg:items-center lg:gap-4 cursor-pointer"
                    >
                      {/* Call type icon */}
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 shadow-xs ${getCallIconColor(entry.callType)}`}>
                        {getCallIcon(entry.callType)}
                      </div>

                      {/* Call info */}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {entry.callLabel}
                        </p>
                        <p className="text-[10px] text-slate-500 mt-0.5 font-medium">
                          {relativeTime(entry.timestamp)}
                        </p>
                      </div>

                      {/* Duration */}
                      <div className="flex items-center gap-1.5 text-xs text-slate-600 lg:flex-shrink-0 font-medium">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span className="font-mono tabular-nums">{formatDuration(entry.duration)}</span>
                      </div>

                      {/* Final score badge */}
                      <div className={`flex-shrink-0 px-2.5 py-1 rounded-lg border shadow-xs ${getScoreBgColor(entry.finalScore)}`}>
                        <span className={`text-xs font-extrabold tabular-nums`}>
                          {(entry.finalScore * 100).toFixed(0)}%
                        </span>
                      </div>

                      {/* Outcome badge */}
                      <div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shadow-xs ${outcomeStyle.bg} ${outcomeStyle.text} ${outcomeStyle.border}`}>
                          {getOutcomeLabel(entry.outcome)}
                        </span>
                      </div>

                      {/* Expand indicator */}
                      {selectedId === entry.id ? (
                        <ChevronUp className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      )}
                    </button>

                    {/* Expanded detail */}
                    {selectedId === entry.id && (
                      <div className="px-4 pb-4 animate-fade-in sm:px-6">
                        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-3 lg:ml-12 shadow-xs">
                          {/* Summary row */}
                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <div>
                              <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold mb-1">Tổng Số Câu Phân Tích</p>
                              <p className="text-sm font-extrabold text-slate-800 tabular-nums">{entry.totalSentences}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold mb-1">Điểm Nguy Cơ Cao Nhất</p>
                              <p className={`text-sm font-extrabold tabular-nums ${getScoreColor(entry.peakScore)}`}>
                                {(entry.peakScore * 100).toFixed(1)}%
                              </p>
                            </div>
                            <div>
                              <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold mb-1">Điểm Nguy Cơ Cuối</p>
                              <p className={`text-sm font-extrabold tabular-nums ${getScoreColor(entry.finalScore)}`}>
                                {(entry.finalScore * 100).toFixed(1)}%
                              </p>
                            </div>
                          </div>

                          {/* Top features */}
                          {entry.topFeatures.length > 0 && (
                            <div>
                              <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold mb-1.5">Đặc Trưng Tâm Lý & Kỹ Thuật Nổi Bật</p>
                              <div className="flex flex-wrap gap-1.5">
                                {entry.topFeatures.map((feature) => (
                                  <span key={feature} className="text-[10px] px-2 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-full font-semibold">
                                    {localizeFeatureName(feature, true)}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
