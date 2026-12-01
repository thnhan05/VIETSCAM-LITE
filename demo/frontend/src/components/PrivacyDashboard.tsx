import { useState } from 'react'
import { Shield, Server, Cpu, Lock, Eye, EyeOff, Phone, FileText, Hash, Radio, ChevronDown, ChevronUp } from 'lucide-react'

interface PrivacyDashboardProps {
  callsAnalyzed?: number
  scamsBlocked?: number
  modelVersion?: string
  localTrainingSamples?: number
  totalDataTransmitted?: number
  privacyBudget?: number
  lastGradientVector?: number[]
  lastTranscriptSnippet?: string
}

const DEFAULT_GRADIENT: number[] = [
  0.000312, -0.000087, 0.000521, -0.000234, 0.000098,
  -0.000445, 0.000167, -0.000089, 0.000378, -0.000201,
  0.000456, -0.000312, 0.000123, -0.000567, 0.000289,
  -0.000134, 0.000445, -0.000223, 0.000089, -0.000378,
  0.000201, -0.000456, 0.000312, -0.000123,
]

const NEVER_ITEMS = [
  { icon: <Phone className="w-5 h-5" />, label: 'Bản ghi âm cuộc gọi của bạn' },
  { icon: <FileText className="w-5 h-5" />, label: 'Toàn bộ nội dung lời thoại văn bản' },
  { icon: <Hash className="w-5 h-5" />, label: 'Danh tính & người bạn đã gọi' },
  { icon: <Radio className="w-5 h-5" />, label: 'Những gì hai bên đã trao đổi' },
  { icon: <Phone className="w-5 h-5" />, label: 'Số điện thoại cá nhân của bạn' },
]

function StatRow({
  label,
  value,
  unit = '',
  note,
  highlight = false,
  isText = false,
}: {
  label: string
  value: number | string
  unit?: string
  note?: string
  highlight?: boolean
  isText?: boolean
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-slate-500 font-mono uppercase font-bold tracking-wider">{label}</span>
      <div className="flex items-baseline gap-2">
        <span className={`font-mono font-extrabold ${isText ? 'text-lg text-slate-800' : 'text-3xl'} ${highlight ? 'text-indigo-600' : 'text-slate-900'}`}>
          {value}
        </span>
        {unit && <span className="text-base text-slate-500 font-mono font-semibold">{unit}</span>}
      </div>
      {note && <span className="text-xs text-slate-500 font-mono">{note}</span>}
    </div>
  )
}

export default function PrivacyDashboard({
  callsAnalyzed = 0,
  scamsBlocked = 0,
  modelVersion = 'VIETSCAM-v2.0',
  localTrainingSamples = 0,
  totalDataTransmitted = 2.4,
  privacyBudget = 0.12,
  lastGradientVector = DEFAULT_GRADIENT,
  lastTranscriptSnippet = '"...tôi là cán bộ điều tra Bộ Công an, yêu cầu anh chuyển ngay toàn bộ tiền tiết kiệm vào tài khoản kiểm sát..."',
}: PrivacyDashboardProps) {
  const [inspectorOpen, setInspectorOpen] = useState(false)
  const [showTranscript, setShowTranscript] = useState(false)

  const maxPrivacyBudget = 1.0
  const budgetPercent = Math.min((privacyBudget / maxPrivacyBudget) * 100, 100)
  const budgetColor = budgetPercent < 30 ? '#4F46E5' : budgetPercent < 70 ? '#D97706' : '#E11D48'

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs text-indigo-600 font-mono tracking-[3px] uppercase font-bold mb-1">
            Báo Cáo Minh Bạch Quyền Riêng Tư (Privacy Report)
          </p>
          <h2 className="text-2xl font-extrabold text-slate-900 font-mono tracking-tight sm:text-3xl">
            VIETSCAM-LITE Biết Gì Về Dữ Liệu Của Bạn?
          </h2>
          <p className="text-slate-600 text-sm mt-1 font-medium">
            Sự thật: Hoàn toàn không biết gì về cuộc gọi của bạn. Dưới đây là minh chứng toán học.
          </p>
        </div>
        <div className="flex items-center gap-2 bg-indigo-50 border border-indigo-200 rounded-full px-4 py-2 self-start shadow-xs">
          <Shield className="w-4 h-4 text-indigo-600" />
          <span className="text-indigo-700 text-xs font-mono tracking-wider font-bold">ĐÃ XÁC MINH TOÁN HỌC</span>
        </div>
      </div>

      {/* Three column grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* ON DEVICE */}
        <div className="glass-card p-6 shadow-xs border-indigo-200">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center shadow-xs">
              <Cpu className="w-5 h-5 text-indigo-600" />
            </div>
            <span className="text-sm font-mono tracking-[2px] text-indigo-950 uppercase font-bold">Lưu Trữ Tại Thiết Bị</span>
          </div>
          <div className="space-y-6">
            <StatRow label="Cuộc gọi đã phân tích" value={callsAnalyzed} />
            <StatRow label="Cuộc gọi lừa đảo đã chặn" value={scamsBlocked} highlight />
            <StatRow label="Phiên bản mô hình biên" value={modelVersion} isText />
            <StatRow
              label="Mẫu đặc trưng huấn luyện"
              value={localTrainingSamples}
              note="chỉ vector đặc trưng số — hoàn toàn không có chữ"
            />
          </div>
          <div className="mt-6 pt-4 border-t border-slate-200">
            <p className="text-xs text-slate-500 font-mono leading-relaxed">
              Mọi dữ liệu nhạy cảm được xử lý trong vùng nhớ cô lập của điện thoại và tự động giải phóng khi thoát ứng dụng.
            </p>
          </div>
        </div>

        {/* SENT TO SERVER */}
        <div className="glass-card p-6 shadow-xs border-slate-200">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shadow-xs">
              <Server className="w-5 h-5 text-slate-600" />
            </div>
            <span className="text-sm font-mono tracking-[2px] text-slate-800 uppercase font-bold">Dữ Liệu Gửi Lên Máy Chủ</span>
          </div>
          <div className="space-y-5">
            <div>
              <div className="flex justify-between items-baseline mb-1">
                <span className="text-xs text-slate-500 font-mono uppercase font-bold tracking-wider">Tổng Dữ Liệu Truyền</span>
                <span className="text-3xl font-extrabold text-slate-900 font-mono">
                  {totalDataTransmitted.toFixed(1)}
                  <span className="text-base text-slate-500 ml-1">KB</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 font-mono mb-3">
                ≈ {Math.round(totalDataTransmitted * 1024)} bytes nhiễu gradient mã hóa
              </p>
              <div>
                <div className="flex justify-between mb-1.5 text-xs text-slate-500 font-mono font-medium">
                  <span>Dữ liệu của bạn</span>
                  <span>Trang web thông thường (2 MB)</span>
                </div>
                <div className="h-2.5 bg-slate-100 border border-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 rounded-full transition-all duration-1000"
                    style={{ width: `${Math.max((totalDataTransmitted / 2000) * 100, 0.5)}%` }}
                  />
                </div>
                <p className="text-xs text-indigo-700 font-mono font-bold mt-2">
                  {totalDataTransmitted.toFixed(1)} KB — chiếm {((totalDataTransmitted / 2000) * 100).toFixed(3)}% một trang web thông thường
                </p>
              </div>
            </div>
            <div className="pt-4 border-t border-slate-200">
              <div className="flex justify-between items-baseline mb-2">
                <span className="text-xs text-slate-500 font-mono uppercase font-bold tracking-wider">Ngân Sách Riêng Tư (ε)</span>
                <span className="text-3xl font-extrabold text-slate-900 font-mono">
                  {privacyBudget.toFixed(2)}
                  <span className="text-base text-slate-500 ml-1">/ {maxPrivacyBudget.toFixed(1)}</span>
                </span>
              </div>
              <div className="h-2.5 bg-slate-100 border border-slate-200 rounded-full overflow-hidden mb-2">
                <div
                  className="h-full rounded-full transition-all duration-1000"
                  style={{ width: `${budgetPercent}%`, background: budgetColor }}
                />
              </div>
              <p className="text-xs text-slate-500 font-mono leading-relaxed">
                ε càng thấp = bảo mật vi phân càng mạnh. Ngay cả khi máy chủ bị xâm nhập, kẻ tấn công cũng không thể phục hồi lại cuộc gọi.
              </p>
            </div>
          </div>
        </div>

        {/* WE CAN'T SEE */}
        <div className="glass-card p-6 border-rose-200 shadow-xs">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center shadow-xs">
              <EyeOff className="w-5 h-5 text-rose-600" />
            </div>
            <span className="text-sm font-mono tracking-[2px] text-rose-700 uppercase font-bold">Không Thể Tiếp Cận</span>
          </div>
          <div className="space-y-1">
            {NEVER_ITEMS.map((item, i) => (
              <div
                key={i}
                className="flex items-center justify-between py-3 border-b border-slate-100 last:border-0"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-slate-500">{item.icon}</span>
                  <span className="text-xs text-slate-800 font-semibold">{item.label}</span>
                </div>
                <span className="text-[10px] font-mono font-bold text-rose-700 tracking-wider bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                  KHÔNG BAO GIỜ
                </span>
              </div>
            ))}
          </div>
          <div className="mt-4 bg-rose-50/70 border border-rose-200 rounded-xl p-3">
            <p className="text-xs text-rose-800 font-mono leading-relaxed font-medium">
              Các bảo đảm này được thực thi bằng toán học vi phân, không phải chính sách lời hứa. Không có cấu hình nào có thể can thiệp được.
            </p>
          </div>
        </div>
      </div>

      {/* GRADIENT INSPECTOR */}
      <div className="glass-card overflow-hidden shadow-xs border-slate-200">
        <button
          onClick={() => setInspectorOpen(v => !v)}
          className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center shadow-xs">
              <Lock className="w-5 h-5 text-indigo-600" />
            </div>
            <div className="text-left">
              <p className="text-base font-bold text-slate-900">Kiểm Tra Bản Cập Nhật Gradient Gần Nhất</p>
              <p className="text-xs text-slate-500">Xem chính xác những gì đã gửi đi — và đối chiếu với câu thoại gốc được bảo vệ</p>
            </div>
          </div>
          {inspectorOpen
            ? <ChevronUp className="w-5 h-5 text-slate-400" />
            : <ChevronDown className="w-5 h-5 text-slate-400" />
          }
        </button>

        {inspectorOpen && (
          <div className="border-t border-slate-200 p-6 space-y-5 bg-slate-50/50">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Server side */}
              <div>
                <div className="flex items-center gap-2 mb-2.5">
                  <Server className="w-4 h-4 text-slate-500" />
                  <p className="text-xs font-mono text-slate-700 uppercase font-bold tracking-wider">
                    Những gì máy chủ trung tâm nhận được
                  </p>
                </div>
                <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
                  <p className="text-xs text-slate-500 font-mono mb-2 font-medium">
                    Vector gradient kèm nhiễu vi phân (DP-SGD, σ=0.5)
                  </p>
                  <div className="font-mono text-xs text-slate-600 leading-relaxed break-all">
                    [
                    {lastGradientVector.map((v, i) => (
                      <span key={i}>
                        <span className={Math.abs(v) > 0.0003 ? 'text-indigo-600 font-bold' : 'text-slate-400'}>
                          {v.toFixed(6)}
                        </span>
                        {i < lastGradientVector.length - 1 ? ', ' : ''}
                      </span>
                    ))}
                    ]
                  </div>
                  <p className="text-xs text-slate-500 font-mono mt-3 pt-3 border-t border-slate-200">
                    Vô nghĩa về mặt toán học nếu không có dữ liệu gốc. Lời thoại không thể bị khôi phục ngay cả với siêu máy tính.
                  </p>
                </div>
              </div>

              {/* Device side */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-indigo-600" />
                    <p className="text-xs font-mono text-indigo-950 uppercase font-bold tracking-wider">
                      Những gì thực sự diễn ra (chỉ trên thiết bị)
                    </p>
                  </div>
                  <button
                    onClick={() => setShowTranscript(v => !v)}
                    className="text-xs font-mono text-indigo-600 hover:text-indigo-800 font-bold transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    {showTranscript ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {showTranscript ? 'Ẩn' : 'Hiện'}
                  </button>
                </div>
                <div className="bg-white rounded-xl p-4 border border-indigo-200 relative overflow-hidden shadow-xs">
                  <p className="text-xs text-slate-500 font-mono mb-2 font-medium">
                    Lời thoại thực tế (không bao giờ truyền đi)
                  </p>
                  <p
                    className={`text-xs text-slate-800 font-mono leading-relaxed italic transition-all duration-300 select-none ${
                      showTranscript ? 'blur-none' : 'blur-sm'
                    }`}
                  >
                    {lastTranscriptSnippet}
                  </p>
                  {!showTranscript && (
                    <div className="absolute inset-0 flex items-center justify-center bg-white/70 backdrop-blur-xs">
                      <button
                        onClick={() => setShowTranscript(true)}
                        className="flex items-center gap-2 px-3.5 py-1.5 bg-indigo-50 border border-indigo-200 rounded-full text-xs text-indigo-700 font-mono font-bold hover:bg-indigo-100 transition-colors shadow-xs cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Bấm để hiện (chỉ lưu trên máy)
                      </button>
                    </div>
                  )}
                  <div className="mt-3 pt-3 border-t border-slate-200 flex items-center gap-2">
                    <Shield className="w-3.5 h-3.5 text-emerald-600" />
                    <p className="text-xs text-emerald-700 font-mono font-semibold">
                      Dữ liệu này không bao giờ rời khỏi điện thoại của bạn.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Contrast summary */}
            <div className="bg-gradient-to-r from-indigo-50/50 via-white to-rose-50/50 border border-slate-200 rounded-xl p-5 shadow-xs">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-xs text-slate-500 font-mono uppercase font-bold tracking-wider mb-1">Lời thoại đầy đủ</p>
                  <p className="text-2xl font-extrabold text-slate-900 font-mono">~200 ký tự</p>
                  <p className="text-xs text-indigo-700 font-mono font-bold">chỉ lưu tại máy</p>
                </div>
                <div className="flex items-center justify-center text-slate-400 font-mono text-2xl font-bold">→</div>
                <div>
                  <p className="text-xs text-slate-500 font-mono uppercase font-bold tracking-wider mb-1">Gradient gửi đi</p>
                  <p className="text-2xl font-extrabold text-slate-900 font-mono">{lastGradientVector.length} số thực</p>
                  <p className="text-xs text-slate-500 font-mono font-medium">nhiễu toán học ngẫu nhiên</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
