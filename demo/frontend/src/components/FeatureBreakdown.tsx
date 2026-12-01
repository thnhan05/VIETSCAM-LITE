import { useMemo, type CSSProperties } from 'react'
import {
  BarChart3,
  Info,
  ShieldAlert,
  Flame,
  CreditCard,
  KeyRound,
  Clock,
  Sparkles,
  HelpCircle,
} from 'lucide-react'

interface FeatureBreakdownProps {
  features: Record<string, number>
}

interface FeatureMeta {
  title: string
  category: 'impersonation' | 'threat' | 'financial' | 'credential' | 'urgency' | 'general'
  description: string
}

const FEATURE_METADATA: Record<string, FeatureMeta> = {
  // Vietnamese-specific features and tactics
  impersonation_count: {
    title: 'Mạo Danh Công Quyền',
    category: 'impersonation',
    description: 'Giả danh Cơ quan Cảnh sát điều tra Bộ Công An, Viện Kiểm Sát, Tòa Án hoặc Tổng cục Thuế.',
  },
  has_threat: {
    title: 'Đe Dọa Khởi Tố / Bắt Giam',
    category: 'threat',
    description: 'Sử dụng lệnh bắt tạm giam giả, đe dọa truy nã hình sự, tịch thu tài sản để khủng bố tinh thần.',
  },
  financial_count: {
    title: 'Cưỡng Chế Chuyển Tiền',
    category: 'financial',
    description: 'Yêu cầu chuyển tiền vào "tài khoản kho bạc tạm giữ", đóng tiền phạt hoặc nộp phí thông quan.',
  },
  has_account_ref: {
    title: 'Đòi Hỏi Mã OTP / CCCD',
    category: 'credential',
    description: 'Lừa lấy mã Smart OTP ngân hàng, số thẻ 16 số, số CCCD/CMND để chiếm quyền tài khoản.',
  },
  urgency_count: {
    title: 'Áp Đặt Thời Gian Khẩn Cấp',
    category: 'urgency',
    description: 'Tạo sức ép thời gian ("trong 30 phút", "ngay lập tức", "hạn chót") khiến nạn nhân mất khả năng suy xét.',
  },
  action_count: {
    title: 'Ép Buộc Thao Tác',
    category: 'threat',
    description: 'Chỉ đạo bấm vào đường link lạ, cài đặt app giả mạo, hoặc cô lập vào phòng kín không cho cúp máy.',
  },
  has_prize: {
    title: 'Mồi Chài Trúng Thưởng',
    category: 'financial',
    description: 'Bẫy nhận quà tri ân VIP, trúng thưởng hiện vật giá trị cao nhằm dụ chuyển phí đặt cọc.',
  },
  has_verify_pattern: {
    title: 'Thủ Đoạn Xác Minh Giả',
    category: 'impersonation',
    description: 'Lấy cớ đồng bộ dữ liệu VNeID, rà soát hồ sơ ngân hàng hoặc cập nhật thông tin sim chính chủ.',
  },
  isolation: {
    title: 'Chiến Thuật Cô Lập Nạn Nhân',
    category: 'threat',
    description: 'Yêu cầu đi vào phòng kín một mình, không cho người thân biết, duy trì cuộc gọi liên tục.',
  },
  dollar_sign: {
    title: 'Yêu Cầu Số Tiền Cụ Thể',
    category: 'financial',
    description: 'Nêu đích danh số tiền phạt hoặc phí bảo lãnh nhằm tăng tính xác thực giả mạo.',
  },

  // English & general forensic tactics
  authority_claim: {
    title: 'Tuyên Bố Quyền Lực Tổ Chức',
    category: 'impersonation',
    description: 'Tự xưng đại diện cơ quan công quyền, ngân hàng hoặc tập đoàn viễn thông.',
  },
  fear_induction: {
    title: 'Gây Hoang Mang / Nỗi Sợ',
    category: 'threat',
    description: 'Tạo tâm lý hoảng loạn về việc liên quan đến đường dây buôn ma túy hoặc rửa tiền xuyên quốc gia.',
  },
  credential_harvesting: {
    title: 'Đánh Cắp Dữ Liệu Xác Thực',
    category: 'credential',
    description: 'Khai thác mật khẩu đăng nhập, mã xác minh 2 lớp (MFA/2FA) hoặc mã Smart OTP.',
  },
  reward_manipulation: {
    title: 'Dụ Dỗ Siêu Lợi Nhuận',
    category: 'financial',
    description: 'Quảng cáo đầu tư sàn quốc tế bao lỗ 100%, hoa hồng cộng tác viên làm việc tại nhà.',
  },
  threat_language: {
    title: 'Ngôn Từ Đe Dọa Pháp Lý',
    category: 'threat',
    description: 'Nhấn mạnh án phạt tù, phong tỏa sổ tiết kiệm nếu không tuân thủ chỉ đạo ngay.',
  },
  time_pressure: {
    title: 'Đếm Ngược Thời Gian',
    category: 'urgency',
    description: 'Thúc ép hành động tức thì trước khi hết hạn giải quyết trong ngày.',
  },
  coercion: {
    title: 'Cưỡng Ép Hành Vi',
    category: 'threat',
    description: 'Gây áp lực buộc nạn nhân hành động theo kịch bản trước khi kịp tham vấn ý kiến người thân.',
  },
  unusual_payment: {
    title: 'Phương Thức Thanh Toán Lạ',
    category: 'financial',
    description: 'Yêu cầu nạp thẻ cào, voucher trả trước hoặc chuyển khoản trung gian mờ ám.',
  },
}

function getCategoryIcon(category: FeatureMeta['category']) {
  switch (category) {
    case 'impersonation':
      return <ShieldAlert className="w-3.5 h-3.5 text-indigo-400" />
    case 'threat':
      return <Flame className="w-3.5 h-3.5 text-rose-400" />
    case 'financial':
      return <CreditCard className="w-3.5 h-3.5 text-amber-400" />
    case 'credential':
      return <KeyRound className="w-3.5 h-3.5 text-purple-400" />
    case 'urgency':
      return <Clock className="w-3.5 h-3.5 text-orange-400" />
    default:
      return <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
  }
}

function getSeverityBadge(value: number) {
  if (value < 0.3) {
    return {
      text: 'THEO DÕI',
      textColor: 'text-slate-500 font-semibold',
      badgeClass: 'bg-slate-100 text-slate-700 border-slate-200 border',
      color: '#06B6D4',
      glow: 'rgba(6, 182, 212, 0.1)',
    }
  }
  if (value < 0.5) {
    return {
      text: 'TRUNG BÌNH',
      textColor: 'text-amber-800 font-semibold',
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-300 border',
      color: '#F59E0B',
      glow: 'rgba(245, 158, 11, 0.15)',
    }
  }
  if (value < 0.75) {
    return {
      text: 'NGUY CƠ CAO',
      textColor: 'text-orange-800 font-bold',
      badgeClass: 'bg-orange-50 text-orange-800 border-orange-300 border',
      color: '#F97316',
      glow: 'rgba(249, 115, 22, 0.2)',
    }
  }
  return {
    text: 'CỰC KỲ NGUY HIỂM',
    textColor: 'text-rose-700 font-extrabold',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-300 border font-bold animate-pulse',
    color: '#E11D48',
    glow: 'rgba(225, 29, 72, 0.25)',
  }
}

function resolveFeatureMeta(rawKey: string): FeatureMeta {
  const normalized = rawKey.toLowerCase()
  if (FEATURE_METADATA[rawKey]) return FEATURE_METADATA[rawKey]
  if (FEATURE_METADATA[normalized]) return FEATURE_METADATA[normalized]

  // Fallback heuristic
  const prettyTitle = rawKey
    .replace(/^reason_\d+_/, '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase())

  let category: FeatureMeta['category'] = 'general'
  if (/công an|thuế|tòa án|authority|impersonat/i.test(rawKey)) category = 'impersonation'
  else if (/bắt|khởi tố|phong tỏa|threat|fear|tù/i.test(rawKey)) category = 'threat'
  else if (/tiền|chuyển|kho bạc|cọc|financial|fee/i.test(rawKey)) category = 'financial'
  else if (/otp|cccd|cmnd|mật khẩu|credential|pin/i.test(rawKey)) category = 'credential'
  else if (/khẩn|gấp|urgency|time|ngay/i.test(rawKey)) category = 'urgency'

  return {
    title: prettyTitle,
    category,
    description: `Dấu hiệu ngôn ngữ và hành vi thao túng tâm lý: ${prettyTitle}.`,
  }
}

export default function FeatureBreakdown({ features }: FeatureBreakdownProps) {
  const featureEntries = useMemo(() => {
    return Object.entries(features)
      .filter(([, value]) => typeof value === 'number' && value > 0)
      .map(([key, value]) => {
        const meta = resolveFeatureMeta(key)
        const normalizedScore = Math.min(1, Math.max(0, value > 1 ? value / 3 : value))
        return {
          key,
          value: normalizedScore,
          rawValue: value,
          meta,
        }
      })
      .sort((a, b) => b.value - a.value)
      .slice(0, 7)
  }, [features])

  const totalActive = featureEntries.length

  return (
    <div className="flex flex-col h-full justify-between select-none">
      <div>
        {/* Panel Header */}
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-indigo-50 border border-indigo-200">
              <BarChart3 className="w-4 h-4 text-indigo-600" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Đặc Trưng Thao Túng Tâm Lý</h3>
              <p className="text-[10px] text-slate-500">18 Chiêu Trò & Dấu Hiệu Lừa Đảo Tiếng Việt</p>
            </div>
          </div>
          {totalActive > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-indigo-50 border border-indigo-200 text-indigo-700">
              {totalActive} TÍN HIỆU HOẠT ĐỘNG
            </span>
          )}
        </div>

        {/* Feature List */}
        <div className="space-y-3">
          {featureEntries.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center text-slate-400">
              <HelpCircle className="w-8 h-8 mb-2 opacity-50 text-slate-400" />
              <p className="text-xs font-semibold text-slate-700">Chưa phát hiện hành vi cưỡng chế bất thường</p>
              <p className="text-[10px] text-slate-500 mt-1 max-w-[220px]">
                Hệ thống đang phân tích liên tục các lượt thoại trên thiết bị theo thời gian thực.
              </p>
            </div>
          ) : (
            featureEntries.map(({ key, value, meta }, index) => {
              const severity = getSeverityBadge(value)
              const percentage = Math.round(value * 100)

              return (
                <div
                  key={key}
                  className="group relative rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 hover:border-indigo-300 hover:bg-slate-100/70 transition-all duration-300 shadow-2xs"
                  style={
                    {
                      animationDelay: `${index * 60}ms`,
                    } as CSSProperties
                  }
                >
                  {/* Row Header: Name, Category Icon, Severity Badge */}
                  <div className="flex items-center justify-between mb-1.5 gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <div className="flex-shrink-0">{getCategoryIcon(meta.category)}</div>
                      <span className="text-xs font-semibold text-slate-800 truncate group-hover:text-slate-900 transition-colors">
                        {meta.title}
                      </span>
                      {/* Tooltip trigger */}
                      <div className="relative group/tip flex-shrink-0">
                        <Info className="w-3 h-3 text-slate-400 hover:text-slate-600 cursor-help transition-colors" />
                        <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-50 w-52 rounded-lg border border-slate-200 bg-white p-2.5 text-[11px] leading-relaxed text-slate-700 shadow-xl backdrop-blur-md opacity-0 group-hover/tip:opacity-100 transition-opacity">
                          <p className="font-bold text-slate-900 mb-0.5">{meta.title}</p>
                          <p className="text-slate-600 text-[10px]">{meta.description}</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono border ${severity.badgeClass}`}>
                        {severity.text}
                      </span>
                      <span className="font-mono text-xs font-bold tabular-nums text-slate-900">
                        {percentage}%
                      </span>
                    </div>
                  </div>

                  {/* Progress Bar with Glowing Edge */}
                  <div className="relative h-2 w-full overflow-hidden rounded-full bg-slate-200 border border-slate-300/40">
                    <div
                      className="h-full rounded-full transition-all duration-500 relative"
                      style={{
                        width: `${Math.max(percentage, 4)}%`,
                        backgroundColor: severity.color,
                        boxShadow: `0 0 6px ${severity.glow}`,
                      }}
                    >
                      {/* Neon trailing highlight dot */}
                      <span className="absolute right-0 top-0 bottom-0 w-2 rounded-full bg-white opacity-80" />
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>

      {/* Footer telemetry */}
      {totalActive > 0 && (
        <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500 font-mono">
          <span>Trích xuất: 18 Vector Ngữ Nghĩa</span>
          <span className="text-indigo-700 font-bold">Tối Ưu Cho Tiếng Việt (Thiết Bị Biên)</span>
        </div>
      )}
    </div>
  )
}
