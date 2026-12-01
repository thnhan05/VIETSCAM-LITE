import React, { useState } from 'react'
import {
  Shield,
  Sparkles,
  Cpu,
  Lock,
  Radio,
  FileText,
  Globe,
  ArrowRight,
  GraduationCap,
  Users,
  Award,
  CheckCircle2,
  ExternalLink,
  Layers,
  Zap,
  ServerOff,
  Compass,
  BookOpen,
  UserCheck,
  Trophy,
} from 'lucide-react'

type DemoTabId = 'pitch-deck' | 'detection' | 'text-scanner' | 'url-scanner' | 'privacy' | 'privacy-dashboard'

interface PitchDeckOverviewProps {
  language?: 'en' | 'vi'
  onNavigateTab: (tab: DemoTabId) => void
}

export const PitchDeckOverview: React.FC<PitchDeckOverviewProps> = ({
  language = 'vi',
  onNavigateTab,
}) => {
  const isVi = language === 'vi'
  const [activeSlide, setActiveSlide] = useState(0)

  const pitchSlides = [
    {
      badge: isVi ? 'SLIDE 01 · VẤN ĐỀ CẤP BÁCH' : 'SLIDE 01 · THE URGENT PROBLEM',
      title: isVi
        ? 'Vì Sao Việt Nam Cần Hệ Thống Phòng Thủ Trên Thiết Bị Biên?'
        : 'Why Vietnam Needs On-Device Real-Time Scam Defense',
      accent: 'text-rose-700 bg-rose-50 border-rose-200',
      summary: isVi
        ? 'Các cuộc gọi giả danh Công an điều tra, đánh cắp OTP ngân hàng và lừa đảo Deepfake diễn biến theo thời gian thực chỉ trong 30–60 giây. Các giải pháp đám mây truyền thống buộc phải ghi âm và gửi giọng nói nhạy cảm lên server — tạo ra rủi ro lộ lọt thông tin cá nhân và độ trễ mạng khi nạn nhân ở vùng sóng yếu.'
        : 'Authority impersonation, OTP theft, and synthetic voice scams unfold within 30–60 seconds. Cloud-based detection forces sensitive call audio onto external servers — introducing severe privacy risk and high network latency.',
      bullets: [
        {
          label: isVi ? 'Lỗ hổng lớn về dấu tiếng Việt' : 'Vietnamese Diacritic Vulnerability',
          detail: isVi
            ? 'Khi thiếu dấu tiếng Việt (ASR nhiễu), các mô hình ngôn ngữ thông thường sụt giảm tới -43.64% Macro-F1 (Recall chỉ còn 0.1333).'
            : 'Without diacritics under noisy ASR, standard NLP drops up to -43.64% Macro-F1 (Recall crashes to 0.1333).',
        },
        {
          label: isVi ? 'Rào cản tin cậy quyền riêng tư' : 'Privacy Trust Barrier',
          detail: isVi
            ? 'Người dân e ngại bật bảo vệ nếu toàn bộ nội dung cuộc gọi gia đình hoặc giao dịch ngân hàng bị đẩy lên đám mây.'
            : 'Users hesitate to enable call protection when family and banking conversations leave their smartphone.',
        },
        {
          label: isVi ? 'Độ trễ cảnh báo quyết định tất cả' : 'Latency Determines Prevention',
          detail: isVi
            ? 'Phải cảnh báo ngay giữa hội thoại trước khi nạn nhân đọc mã OTP hoặc cài app giả (VNeID/Dịch vụ công).'
            : 'Alerts must fire mid-call before victims read out OTPs or sideload malicious APKs.',
        },
      ],
    },
    {
      badge: isVi ? 'SLIDE 02 · GIẢI PHÁP VIETSCAM-LITE' : 'SLIDE 02 · VIETSCAM-LITE SOLUTION',
      title: isVi
        ? 'Kiến Trúc Bảo Mật Kép: Siêu Nhẹ Tại Biên + Riêng Tư Vi Phân'
        : 'Dual-Layer Architecture: Ultra-Light Edge Inference + Differential Privacy',
      accent: 'text-teal-700 bg-teal-50 border-teal-200',
      summary: isVi
        ? 'VIETSCAM-LITE xử lý toàn bộ 18 đặc trưng hành vi & ngôn ngữ tiếng Việt ngay trên điện thoại với bộ nhớ chỉ 0.400 MB, đồng thời áp dụng Cơ chế Laplace ε-LDP (Local Differential Privacy) nếu cần tổng hợp tri thức liên kết.'
        : 'VIETSCAM-LITE scores 18 Vietnamese behavioral & linguistic features strictly on-device in just 0.400 MB, backed by ε-Local Differential Privacy (Laplace noise) before any federated sync.',
      bullets: [
        {
          label: isVi ? '100% Precision · 0 Cảnh Báo Nhầm' : '100% Precision · Zero False Positives',
          detail: isVi
            ? 'Đạt 0 cảnh báo giả trên 65 cuộc gọi hợp pháp (181 mẫu kiểm thử chuẩn hóa) giúp người dùng tin tưởng tuyệt đối.'
            : 'Zero false alerts across 65 legitimate calls (181 benchmark samples), eliminating alert fatigue.',
        },
        {
          label: isVi ? '4.34 ms Độ Trễ Thực Thi' : '4.34 ms Edge Latency',
          detail: isVi
            ? 'Nhanh gấp ~100 lần tốc độ chớp mắt (P95 = 8.94 ms, +0.113 MB RAM), chạy mượt trên smartphone phổ thông offline.'
            : 'Sub-5ms inference (P95: 8.94 ms, +0.113 MB RAM delta), running effortlessly offline on mid-range smartphones.',
        },
        {
          label: isVi ? 'Kháng Nhiễu Không Dấu Có Chủ Đích' : 'No-Diacritic Adversarial Hardening',
          detail: isVi
            ? 'Tích hợp từ điển 2 lớp có dấu + không dấu cho nhận diện giọng nói thực tế (Web Speech STT & Whisper).'
            : 'Dual-pass accented & unaccented lexical engine built specifically for real-world noisy Vietnamese STT.',
        },
      ],
    },
    {
      badge: isVi ? 'SLIDE 03 · ỨNG DỤNG FINTECH & MOMO TECHDAY' : 'SLIDE 03 · FINTECH & MOMO TECHDAY IMPACT',
      title: isVi
        ? 'Lá Chắn Thời Gian Thực Bảo Vệ Hệ Sinh Thái Thanh Toán Số'
        : 'Real-Time Fraud Shield for Digital Payment Ecosystems',
      accent: 'text-emerald-700 bg-emerald-50 border-emerald-200',
      summary: isVi
        ? 'Triển khai trực tiếp dưới dạng lớp phòng vệ chủ động cho người dùng ví điện tử và ngân hàng số: phát hiện dụ dỗ chuyển tiền, mạo danh nhân viên khóa ví, giả danh shipper hải quan và đánh cắp OTP/QR Quishing.'
        : 'Ready as an embedded client-side safety layer for digital wallets and mobile banking: intercepting wallet-lock scams, customs parcel fraud, OTP harvesting, and QR Quishing.',
      bullets: [
        {
          label: isVi ? 'Bảo Vệ Trước Giây Phút Chuyển Khoản' : 'Pre-Transfer Interception',
          detail: isVi
            ? 'Kích hoạt cảnh báo 3 cấp độ (Trung bình → Cao → Khẩn cấp) kèm nút chặn tức thì trước khi người dùng xác nhận giao dịch.'
            : 'Triggers 3-tier alerts (Medium → High → Critical) with one-tap call termination before PIN/OTP confirmation.',
        },
        {
          label: isVi ? 'Đa Kênh: Giọng Nói + SMS + URL/QR' : 'Omnichannel: Voice + SMS + URL/QR',
          detail: isVi
            ? 'Một lõi phân tích thống nhất cho cả hội thoại 2 chiều thời gian thực, tin nhắn lừa đảo và liên kết QR độc hại.'
            : 'Unified scoring core across live 2-way voice calls, phishing SMS, and malicious QR links.',
        },
        {
          label: isVi ? 'Chi Phí Hạ Tầng Gần Như Bằng 0' : 'Near-Zero Server Inference Cost',
          detail: isVi
            ? 'Chuyển 100% tải suy luận về thiết bị người dùng, dễ dàng mở rộng cho hàng chục triệu thuê bao.'
            : 'Offloads 100% of scoring compute to client devices, scaling effortlessly to tens of millions of users.',
        },
      ],
    },
  ]

  const demoLaunchers: {
    id: DemoTabId
    step: string
    title: string
    subtitle: string
    icon: React.ReactNode
    badge: string
  }[] = [
    {
      id: 'detection',
      step: '01',
      title: isVi ? 'Cuộc Gọi & Đối Thoại 2 Chiều' : 'Live Call & 2-Way Dialog',
      subtitle: isVi
        ? '10 kịch bản Việt Nam (Công an giả, OTP, Hải quan...) + Nói mic STT 2 chiều liên tiếp.'
        : '10 Vietnamese scenarios + continuous 2-way mic STT.',
      icon: <Radio className="w-5 h-5 text-teal-700" />,
      badge: isVi ? 'Trực Tiếp' : 'Live Demo',
    },
    {
      id: 'text-scanner',
      step: '02',
      title: isVi ? 'Quét Tin Nhắn & Văn Bản' : 'SMS & Message Scanner',
      subtitle: isVi
        ? 'Phát hiện tin nhắn SMS/Zalo mạo danh ngân hàng, việc nhẹ lương cao, đòi nợ giả.'
        : 'Scan phishing SMS/Zalo messages across bank & job scams.',
      icon: <FileText className="w-5 h-5 text-teal-700" />,
      badge: isVi ? 'Ngôn Ngữ' : 'NLP Engine',
    },
    {
      id: 'url-scanner',
      step: '03',
      title: isVi ? 'Quét Liên Kết & Mã QR' : 'URL & QR Quishing Scanner',
      subtitle: isVi
        ? 'Phân tích tên miền mạo danh, file APK độc hại (VNeID giả) và mã QR lừa đảo.'
        : 'Inspect spoofed banking domains, rogue APKs, and QR links.',
      icon: <Globe className="w-5 h-5 text-teal-700" />,
      badge: isVi ? 'Chống Giả Mạo' : 'Anti-Phish',
    },
    {
      id: 'privacy',
      step: '04',
      title: isVi ? 'Toán Học Bảo Mật ε-LDP' : 'ε-LDP Privacy Math Lab',
      subtitle: isVi
        ? 'Kiểm chứng trực quan nhiễu Laplace bảo vệ 100% danh tính trước khi rời thiết bị.'
        : 'Interactive Laplace noise visualization proving data protection.',
      icon: <Lock className="w-5 h-5 text-emerald-600" />,
      badge: isVi ? 'Quyền Riêng Tư' : 'ε-LDP Math',
    },
    {
      id: 'privacy-dashboard',
      step: '05',
      title: isVi ? 'Bảng Riêng Tư & Tài Nguyên' : 'Privacy & Edge Telemetry',
      subtitle: isVi
        ? 'Kiểm toán 0 KB âm thanh rời thiết bị và thông số hiệu năng phần cứng thực tế.'
        : 'Audit 0 KB audio egress and edge memory/CPU footprint.',
      icon: <Shield className="w-5 h-5 text-emerald-600" />,
      badge: isVi ? 'Kiểm Toán' : 'Edge Audit',
    },
  ]

  return (
    <div className="space-y-7">
      {/* 1. FLAGSHIP EDITORIAL HERO (uupm.cc Swiss Clean Modern Bento) */}
      <section className="hero-panel overflow-hidden rounded-[28px] p-6 sm:p-9">
        <div className="grid gap-8 lg:grid-cols-[1.24fr_0.96fr] lg:items-center">
          <div className="space-y-6">
            {/* Brand + Competition Status Badges */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-2.5 rounded-full border border-slate-200 bg-slate-50 pr-3.5 pl-1.5 py-1 shadow-2xs">
                <img
                  src="/vietscam-logo.png"
                  alt="VIETSCAM-LITE"
                  className="h-7 w-7 rounded-full object-cover bg-white ring-1 ring-slate-200"
                />
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-800">
                  VIETSCAM-LITE · {isVi ? 'Phòng Lab & Pitch Deck' : 'Lab & Pitch Deck'}
                </span>
              </div>

              <a
                href="https://techday.momo.vn/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50/70 px-3.5 py-1.5 text-[11px] font-bold text-teal-700 hover:bg-teal-100/70 transition"
              >
                <Award className="w-3.5 h-3.5 text-teal-700" />
                MoMo TechDay · {isVi ? 'Sản Phẩm Dự Thi' : 'Competition Entry'}
                <ExternalLink className="w-3 h-3 opacity-70" />
              </a>
            </div>

            {/* Typographic Hero Headline */}
            <div className="space-y-3.5">
              <h2 className="font-display text-3xl sm:text-[2.65rem] font-extrabold tracking-tight text-[#0B1F3A] leading-[1.1]">
                {isVi ? (
                  <>
                    Lá Chắn Chống Lừa Đảo Tại Biên{' '}
                    <span className="text-teal-700">Trong 4.34 ms</span>
                    {' '}Cho Người Việt.
                  </>
                ) : (
                  <>
                    Privacy-Preserving Edge Scam Defense{' '}
                    <span className="text-teal-700">in 4.34 ms</span>.
                  </>
                )}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                {isVi
                  ? 'Thay vì đẩy giọng nói riêng tư lên máy chủ đám mây, VIETSCAM-LITE chạy toàn bộ mô hình phát hiện thao túng tâm lý ngay trên điện thoại với kích thước 0.400 MB, đạt Precision 100% (0 cảnh báo nhầm) và bảo mật vi phân cục bộ ε-LDP.'
                  : 'Instead of uploading sensitive call audio to cloud servers, VIETSCAM-LITE executes full Vietnamese behavioral fraud scoring on-device in 0.400 MB with 100% precision and ε-LDP privacy guarantees.'}
              </p>
            </div>

            {/* Action Row */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigateTab('detection')}
                className="cursor-pointer inline-flex items-center gap-2.5 rounded-xl bg-[#0B1F3A] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-teal-700 transition"
              >
                <Radio className="w-4 h-4" />
                {isVi ? 'Trải Nghiệm Demo Cuộc Gọi 2 Chiều' : 'Launch 2-Way Call Demo'}
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('privacy')}
                className="cursor-pointer inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-800 hover:border-teal-300 hover:bg-teal-50/40 transition shadow-2xs"
              >
                <Lock className="w-4 h-4 text-teal-700" />
                {isVi ? 'Chứng Minh Bảo Mật ε-LDP' : 'Inspect ε-LDP Proof'}
              </button>
            </div>
          </div>

          {/* Right Bento Grid: Flagship Crest + 4 KPI Benchmark Cards */}
          <div className="rounded-3xl border border-slate-200 bg-[#F6F3EC] p-4 sm:p-5 space-y-3.5">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 flex items-center gap-4 shadow-2xs">
              <img
                src="/vietscam-logo.png"
                alt="VIETSCAM-LITE Crest"
                className="h-16 w-16 sm:h-[74px] sm:w-[74px] rounded-full object-cover bg-white ring-2 ring-teal-100 shadow-xs shrink-0"
              />
              <div className="min-w-0 space-y-1">
                <span className="inline-flex items-center gap-1 rounded-md bg-teal-50 border border-teal-200 px-2 py-0.5 font-mono text-[10px] font-bold text-teal-700 uppercase">
                  <Sparkles className="w-3 h-3" />
                  {isVi ? 'Thực Nghiệm Chuẩn Hóa' : 'Verified Benchmark'}
                </span>
                <p className="font-display text-sm sm:text-base font-extrabold text-[#0B1F3A] leading-snug">
                  {isVi ? '181 mẫu kiểm thử · 10 kịch bản Việt Nam' : '181 benchmark samples · 10 Vietnamese scenarios'}
                </p>
                <p className="text-xs text-slate-500">
                  {isVi ? 'Sẵn sàng nhúng vào Mobile Banking & Ví điện tử.' : 'Ready for direct Mobile Banking & e-wallet SDK integration.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="metric-tile bg-white">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                    {isVi ? 'Độ Chính Xác' : 'Precision'}
                  </span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B1F3A] font-mono tabular-nums">
                  100%
                </p>
                <p className="text-[11px] text-slate-600 mt-1">
                  {isVi ? '0 cảnh báo nhầm / 65 mẫu sạch' : '0 false positives / 65 safe'}
                </p>
              </div>

              <div className="metric-tile bg-white">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                    {isVi ? 'Độ Trễ Biên' : 'Edge Latency'}
                  </span>
                  <Zap className="w-4 h-4 text-teal-700" />
                </div>
                <p className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B1F3A] font-mono tabular-nums">
                  4.34<span className="text-sm font-bold text-slate-500 ml-0.5">ms</span>
                </p>
                <p className="text-[11px] text-slate-600 mt-1 font-mono tabular-nums">
                  {isVi ? 'P95: 8.94 ms · Thời gian thực' : 'P95: 8.94 ms · Real-time'}
                </p>
              </div>

              <div className="metric-tile bg-white">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                    {isVi ? 'Dung Lượng Model' : 'Model Size'}
                  </span>
                  <Cpu className="w-4 h-4 text-teal-700" />
                </div>
                <p className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B1F3A] font-mono tabular-nums">
                  0.40<span className="text-sm font-bold text-slate-500 ml-0.5">MB</span>
                </p>
                <p className="text-[11px] text-slate-600 mt-1 font-mono tabular-nums">
                  {isVi ? 'RAM tăng thêm: +0.113 MB' : 'RAM delta: +0.113 MB'}
                </p>
              </div>

              <div className="metric-tile bg-white">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                    {isVi ? 'Dữ Liệu Lên Server' : 'Audio Upload'}
                  </span>
                  <ServerOff className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="font-display text-2xl sm:text-3xl font-extrabold text-emerald-600 font-mono tabular-nums">
                  0 <span className="text-sm font-bold">KB</span>
                </p>
                <p className="text-[11px] text-slate-600 mt-1">
                  {isVi ? '100% nội bộ + ε-LDP' : '100% local + ε-LDP'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. ABOUT SECTION: CONTESTANTS (SINH VIÊN DỰ THI) & SPONSORING RESEARCH LAB */}
      <section className="card-panel rounded-[28px] overflow-hidden bg-white border border-slate-200">
        {/* Header Bar */}
        <div className="border-b border-slate-200 bg-[#F6F3EC] px-6 sm:px-8 py-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-slate-950 text-white shadow-xs">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-teal-700">
                {isVi ? 'GIỚI THIỆU ĐỘI THI & ĐƠN VỊ HƯỚNG DẪN' : 'ABOUT CONTESTANTS & ADVISORY LAB'}
              </span>
              <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#0B1F3A]">
                {isVi
                  ? 'Sinh Viên Dự Thi MoMo TechDay · Bảo Trợ Chuyên Môn Bởi NTU Speech Lab'
                  : 'MoMo TechDay Student Team · Advised by NTU Speech Lab'}
              </h3>
            </div>
          </div>

          <a
            href="https://techday.momo.vn/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:border-teal-300 hover:text-teal-700 transition shadow-2xs"
          >
            <Award className="w-3.5 h-3.5 text-teal-700" />
            MoMo TechDay
            <ExternalLink className="w-3 h-3 text-slate-400" />
          </a>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {/* Student Contestants Row: Võ Thiện Nhân & Châu Khả Hân */}
          <div>
            <div className="flex items-center justify-between mb-3.5">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <UserCheck className="w-3.5 h-3.5 text-teal-700" />
                {isVi ? 'Sinh Viên Dự Thi (2 Thành Viên)' : 'Student Contestants (2 Members)'}
              </span>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {/* Member 1: Võ Thiện Nhân */}
              <div className="group rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 hover:border-teal-300 hover:shadow-md transition-all shadow-2xs flex flex-col justify-between gap-4">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#0B1F3A] text-white font-display text-sm font-extrabold shadow-xs shrink-0">
                        TN
                      </div>
                      <div className="min-w-0">
                        <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-teal-700 truncate">
                          {isVi ? 'Sinh Viên Dự Thi · HUTECH & InSec Lab' : 'Contestant · HUTECH & InSec Lab'}
                        </span>
                        <h4 className="font-display text-lg font-extrabold text-[#0B1F3A] truncate">
                          Võ Thiện Nhân
                        </h4>
                      </div>
                    </div>

                    <a
                      href="https://thnhan05.github.io/thiennhanvo/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 font-mono text-[10px] font-bold text-teal-700 hover:bg-teal-100 transition shrink-0 whitespace-nowrap"
                    >
                      Nature Food · IF 24.7
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {isVi ? (
                      <>
                        Sinh viên Robotics &amp; AI (HUTECH), Nghiên cứu viên liên kết InSec Lab (UIT – ĐHQG TP.HCM). Thiết kế lõi suy luận biên 0.400 MB / 4.34 ms, đối thoại 2 chiều STT và bảo mật{' '}
                        <span className="whitespace-nowrap font-semibold text-slate-800">ε-LDP</span>.
                      </>
                    ) : (
                      <>
                        Robotics &amp; AI student (HUTECH) and Research Affiliate at InSec Lab (UIT, VNU-HCM). Built the 0.400 MB / 4.34 ms edge core, 2-way Vietnamese STT, and{' '}
                        <span className="whitespace-nowrap font-semibold text-slate-800">ε-LDP</span> protection.
                      </>
                    )}
                  </p>

                  {/* Verified Publication Chips */}
                  <div className="flex flex-wrap gap-1.5">
                    <span className="inline-flex items-center rounded-md bg-slate-50 border border-slate-200 px-2 py-0.5 text-[10px] font-mono font-bold text-slate-800">
                      Nature Food (Top 1%)
                    </span>
                    <span className="inline-flex items-center rounded-md bg-slate-50 border border-slate-200 px-2 py-0.5 text-[10px] font-mono font-bold text-slate-800">
                      SOICT 2026 Oral
                    </span>
                    <span className="inline-flex items-center rounded-md bg-slate-50 border border-slate-200 px-2 py-0.5 text-[10px] font-mono font-bold text-slate-800">
                      2× FAIR 2026
                    </span>
                    <span className="inline-flex items-center rounded-md bg-slate-50 border border-slate-200 px-2 py-0.5 text-[10px] font-mono font-bold text-slate-800">
                      Reviewer ACDSA 2027
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                      <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
                      {isVi ? 'Giải Thưởng Cuộc Thi Tiêu Biểu' : 'Selected Competition Awards'}
                    </span>
                    <a
                      href="https://thnhan05.github.io/thiennhanvo/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] font-mono font-bold text-teal-700 hover:underline inline-flex items-center gap-0.5 shrink-0"
                    >
                      {isVi ? 'Hồ sơ' : 'Portfolio'}
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-slate-700">
                    {isVi ? (
                      <>
                        <div className="rounded-lg bg-white/80 border border-amber-200/70 px-2.5 py-1.5">
                          🏆 <strong className="text-slate-900">Giải Đặc Biệt</strong> · InnoStar 2026
                        </div>
                        <div className="rounded-lg bg-white/80 border border-amber-200/70 px-2.5 py-1.5">
                          🥇 <strong className="text-slate-900">Giải Nhất</strong> · Agricultural Entrepreneurship 2026
                        </div>
                        <div className="rounded-lg bg-white/80 border border-amber-200/70 px-2.5 py-1.5">
                          🥈 <strong className="text-slate-900">Giải Nhì</strong> · HUIT Startup VII &amp; SJD TANQ 2026
                        </div>
                        <div className="rounded-lg bg-white/80 border border-amber-200/70 px-2.5 py-1.5">
                          🥈 <strong className="text-slate-900">Giải Nhì</strong> · AI Challenge 2026 &amp; VietFuture 2025
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="rounded-lg bg-white/80 border border-amber-200/70 px-2.5 py-1.5">
                          🏆 <strong className="text-slate-900">Special Prize</strong> · InnoStar 2026
                        </div>
                        <div className="rounded-lg bg-white/80 border border-amber-200/70 px-2.5 py-1.5">
                          🥇 <strong className="text-slate-900">First Prize</strong> · Agricultural Entrepreneurship 2026
                        </div>
                        <div className="rounded-lg bg-white/80 border border-amber-200/70 px-2.5 py-1.5">
                          🥈 <strong className="text-slate-900">Second Prize</strong> · HUIT Startup VII &amp; SJD TANQ 2026
                        </div>
                        <div className="rounded-lg bg-white/80 border border-amber-200/70 px-2.5 py-1.5">
                          🥈 <strong className="text-slate-900">Second Prize</strong> · AI Challenge 2026 &amp; VietFuture 2025
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Member 2: Châu Khả Hân */}
              <div className="group rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 hover:border-teal-300 hover:shadow-md transition-all shadow-2xs flex flex-col justify-between gap-4">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-teal-700 text-white font-display text-sm font-extrabold shadow-xs shrink-0">
                        KH
                      </div>
                      <div className="min-w-0">
                        <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-teal-700 truncate">
                          {isVi ? 'Sinh Viên · ĐH Ngân Hàng TP. HCM' : 'Student · Ho Chi Minh Univ. of Banking'}
                        </span>
                        <h4 className="font-display text-lg font-extrabold text-[#0B1F3A] truncate">
                          Châu Khả Hân
                        </h4>
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-[10px] font-bold text-emerald-700 shrink-0 whitespace-nowrap">
                      <BookOpen className="w-3 h-3" />
                      FAIR 2026
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {isVi
                      ? 'Sinh viên Trường Đại Học Ngân Hàng TP. HCM (HUB). Nghiên cứu bài toán chống lừa đảo tài chính tại thiết bị biên, thiết kế 10 kịch bản hội thoại tiếng Việt và đánh giá thực nghiệm độ chính xác 100%.'
                      : 'Student at Ho Chi Minh University of Banking (HUB). Researched edge financial anti-scam defense, designed 10 Vietnamese fraud scenarios, and evaluated 100% precision.'}
                  </p>

                  {/* Verified Research & Domain Chips */}
                  <div className="flex flex-wrap gap-1.5">
                    <span className="inline-flex items-center rounded-md bg-slate-50 border border-slate-200 px-2 py-0.5 text-[10px] font-mono font-bold text-slate-800">
                      FAIR 2026 Paper
                    </span>
                    <span className="inline-flex items-center rounded-md bg-slate-50 border border-slate-200 px-2 py-0.5 text-[10px] font-mono font-bold text-slate-800">
                      In-Top Khởi Nghiệp
                    </span>
                    <span className="inline-flex items-center rounded-md bg-slate-50 border border-slate-200 px-2 py-0.5 text-[10px] font-mono font-bold text-slate-800">
                      FinTech Anti-Scam
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50/55 p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-950">
                      <Award className="w-4 h-4 text-emerald-600 shrink-0" />
                      {isVi ? 'Thành Tích Nghiên Cứu & Khởi Nghiệp' : 'Research & Innovation Achievements'}
                    </span>
                    <span className="text-[10px] font-mono font-bold text-emerald-700">
                      HUB · FAIR 2026
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 text-[11px] text-emerald-950">
                    <div className="rounded-lg bg-white/85 border border-emerald-200/80 px-2.5 py-1.5">
                      📄 <strong>01 Paper Khoa Học</strong> · {isVi ? 'Được chấp nhận tại Hội nghị Quốc gia FAIR 2026' : 'Accepted at FAIR 2026 Conference'}
                    </div>
                    <div className="rounded-lg bg-white/85 border border-emerald-200/80 px-2.5 py-1.5">
                      🏆 <strong>In-Top Cuộc Thi</strong> · {isVi ? 'Sáng tạo & Khởi nghiệp Sinh viên (Nhiều mùa giải)' : 'Top Finalist in Student Startup & Innovation Contests'}
                    </div>
                    <div className="rounded-lg bg-white/85 border border-emerald-200/80 px-2.5 py-1.5">
                      🎯 <strong>VIETSCAM-LITE</strong> · {isVi ? 'Thiết kế kịch bản lừa đảo tài chính & đánh giá 181 mẫu' : 'Financial scam scenario corpus & 181-sample benchmark'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Research Lab & Advisor Banner */}
          <div className="rounded-2xl border border-[#1E3A5F] bg-gradient-to-br from-[#0B1F3A] via-[#0F2A4D] to-[#0D4A47] text-white p-5 sm:p-6 shadow-md flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <div className="space-y-3 max-w-2xl">
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="https://labspotlight.ntu.edu.tw/en/labs/cmta2d7du002ka9http80ay44"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center rounded-xl bg-white/5 border border-white/15 px-3 py-1.5 hover:bg-white/10 transition"
                >
                  <img
                    src="/ntu-logo.jpg"
                    alt="National Taiwan University"
                    className="h-7 w-auto object-contain"
                  />
                </a>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/30 bg-teal-600/15 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-teal-200">
                  <GraduationCap className="w-3.5 h-3.5" />
                  {isVi ? 'Hướng Dẫn & Bảo Trợ Khoa Học' : 'Academic Supervision & Sponsorship'}
                </span>
              </div>

              <div>
                <h4 className="font-display text-base sm:text-lg font-extrabold text-white">
                  Speech Processing and Machine Learning Laboratory (NTU Speech Lab)
                </h4>
                <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed">
                  {isVi
                    ? 'Định hướng nghiên cứu, cố vấn học thuật và bảo trợ chuyên môn trong khuôn khổ phát triển mô hình chống lừa đảo giọng nói tại thiết bị biên.'
                    : 'Providing academic guidance, research supervision, and speech processing mentorship.'}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/5 p-4 sm:p-5 flex flex-col justify-between gap-3 shrink-0 lg:min-w-[330px]">
              <div className="flex items-center gap-3">
                <div className="grid h-11 w-11 place-items-center rounded-xl bg-teal-700 text-white font-display text-sm font-extrabold shrink-0">
                  HL
                </div>
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-teal-300 block">
                    {isVi ? 'Giáo Sư Hướng Dẫn' : 'Faculty Advisor'}
                  </span>
                  <p className="font-display text-base font-extrabold text-white">
                    Prof. Hung-yi LEE
                  </p>
                  <p className="text-[11px] text-slate-300">
                    Associate Professor · College of Electrical Engineering & Computer Science
                  </p>
                </div>
              </div>

              <a
                href="https://labspotlight.ntu.edu.tw/en/labs/cmta2d7du002ka9http80ay44"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#0B1F3A] hover:bg-teal-50 transition"
              >
                {isVi ? 'Mở Hồ Sơ NTU Speech Lab' : 'View NTU Speech Lab Profile'}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 3. INTERACTIVE PITCH DECK SLIDE VIEWER */}
      <section className="card-panel rounded-[28px] overflow-hidden bg-white border border-slate-200">
        <div className="border-b border-slate-200 bg-[#F6F3EC] px-6 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-[#0B1F3A] text-white">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                {isVi ? 'Pitch Deck Trình Bày Dự Án (3 Trụ Cột Cốt Lõi)' : 'Interactive Pitch Deck (3 Core Pillars)'}
              </h3>
              <p className="text-[11px] text-slate-500">
                {isVi ? 'Chuyển slide để xem bài toán, công nghệ lõi và giá trị thực tế cho MoMo FinTech' : 'Switch slides to explore problem framing, edge architecture, and fintech impact'}
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 gap-1 shadow-2xs">
            {pitchSlides.map((slide, idx) => (
              <button
                key={slide.badge}
                type="button"
                onClick={() => setActiveSlide(idx)}
                className={`cursor-pointer px-3 py-1.5 rounded-lg text-xs font-bold transition font-mono tabular-nums ${
                  activeSlide === idx
                    ? 'bg-[#0B1F3A] text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                0{idx + 1} · {idx === 0 ? (isVi ? 'Bài Toán' : 'Problem') : idx === 1 ? (isVi ? 'Giải Pháp' : 'Solution') : 'MoMo FinTech'}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="space-y-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider ${pitchSlides[activeSlide].accent}`}
            >
              {pitchSlides[activeSlide].badge}
            </span>
            <h4 className="font-display text-xl sm:text-2xl font-extrabold text-[#0B1F3A] tracking-tight">
              {pitchSlides[activeSlide].title}
            </h4>
            <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
              {pitchSlides[activeSlide].summary}
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {pitchSlides[activeSlide].bullets.map((b, i) => (
              <div
                key={b.label}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-2 hover:border-teal-300 hover:bg-white transition"
              >
                <div className="flex items-center gap-2.5">
                  <span className="grid h-6 w-6 place-items-center rounded-md bg-[#0B1F3A] text-[11px] font-mono font-bold text-white shrink-0">
                    {i + 1}
                  </span>
                  <h5 className="font-display text-sm font-bold text-[#0B1F3A]">{b.label}</h5>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{b.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. DEMO PRODUCT LAUNCHER BENTO GRID */}
      <section className="card-panel rounded-[28px] p-6 sm:p-8 space-y-5 bg-white border border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 bg-slate-50">
              <Layers className="w-4 h-4 text-teal-700" />
            </div>
            <div>
              <h3 className="font-display text-base sm:text-lg font-extrabold text-[#0B1F3A]">
                {isVi ? 'Chuyển Nhanh Tới Các Phân Hệ Demo Sản Phẩm' : 'Product Demo Modules'}
              </h3>
              <p className="text-xs text-slate-500">
                {isVi
                  ? '5 phân hệ trực tiếp chứng minh năng lực hoạt động của VIETSCAM-LITE trên thiết bị biên'
                  : '5 interactive live demo tabs showcasing VIETSCAM-LITE edge capabilities'}
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
          {demoLaunchers.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigateTab(item.id)}
              className="group cursor-pointer text-left rounded-2xl border border-slate-200 bg-[#FAF8F5] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-400 hover:bg-white hover:shadow-md flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-bold text-slate-400">
                    DEMO {item.step}
                  </span>
                  <div className="grid h-8 w-8 place-items-center rounded-lg bg-white border border-slate-200 group-hover:border-teal-200 group-hover:bg-teal-50 transition">
                    {item.icon}
                  </div>
                </div>
                <span className="inline-block font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-white text-slate-700 border border-slate-200">
                  {item.badge}
                </span>
                <h4 className="font-display text-sm font-bold text-[#0B1F3A] group-hover:text-teal-700 transition">
                  {item.title}
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {item.subtitle}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-200/80 inline-flex items-center gap-1 text-xs font-bold text-slate-900 group-hover:text-teal-700">
                {isVi ? 'Mở Demo' : 'Open Demo'}
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
