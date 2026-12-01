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
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Layers,
  Zap,
  ServerOff,
  Compass,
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
      accent: 'text-blue-700 bg-blue-50 border-blue-200',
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
      title: isVi ? 'Demo Cuộc Gọi & Hội Thoại 2 Chiều' : 'Live Call & 2-Way Dialog Demo',
      subtitle: isVi
        ? '10 kịch bản thực tế Việt Nam (Công an giả, OTP, Hải quan, Deepfake...) + Nói mic STT 2 chiều liên tiếp.'
        : '10 Vietnamese scenarios (Police, OTP, Customs, Deepfake...) + continuous 2-way mic STT.',
      icon: <Radio className="w-5 h-5 text-blue-600" />,
      badge: isVi ? 'Trực Tiếp' : 'Live Demo',
    },
    {
      id: 'text-scanner',
      step: '02',
      title: isVi ? 'Demo Quét Tin Nhắn & Văn Bản' : 'SMS & Message Scanner',
      subtitle: isVi
        ? 'Phát hiện tin nhắn SMS/Zalo mạo danh ngân hàng, việc nhẹ lương cao, đòi nợ giả.'
        : 'Scan phishing SMS/Zalo messages across bank impersonation and job scams.',
      icon: <FileText className="w-5 h-5 text-blue-600" />,
      badge: isVi ? 'Ngôn Ngữ' : 'NLP Engine',
    },
    {
      id: 'url-scanner',
      step: '03',
      title: isVi ? 'Demo Quét Liên Kết & Mã QR' : 'URL & QR Quishing Scanner',
      subtitle: isVi
        ? 'Phân tích tên miền mạo danh, file APK độc hại (VNeID giả) và mã QR lừa đảo.'
        : 'Inspect spoofed banking domains, rogue APK links, and QR Quishing codes.',
      icon: <Globe className="w-5 h-5 text-blue-600" />,
      badge: isVi ? 'Chống Giả Mạo' : 'Anti-Phish',
    },
    {
      id: 'privacy',
      step: '04',
      title: isVi ? 'Demo Toán Học Bảo Mật ε-LDP' : 'ε-LDP Privacy Math Lab',
      subtitle: isVi
        ? 'Kiểm chứng trực quan nhiễu Laplace bảo vệ 100% danh tính trước khi rời thiết bị.'
        : 'Interactive Laplace noise visualization proving data protection on edge.',
      icon: <Lock className="w-5 h-5 text-emerald-600" />,
      badge: isVi ? 'Quyền Riêng Tư' : 'ε-LDP Math',
    },
    {
      id: 'privacy-dashboard',
      step: '05',
      title: isVi ? 'Bảng Riêng Tư & Kiến Trúc Biên' : 'Privacy & Edge Telemetry',
      subtitle: isVi
        ? 'Kiểm toán 0 KB âm thanh rời thiết bị và thông số hiệu năng phần cứng thực tế.'
        : 'Audit 0 KB audio egress and real-time hardware memory/CPU footprint.',
      icon: <Shield className="w-5 h-5 text-emerald-600" />,
      badge: isVi ? 'Kiểm Toán' : 'Edge Audit',
    },
  ]

  return (
    <div className="space-y-6">
      {/* 1. PITCH DECK HERO BANNER (uupm.cc Swiss Clean Modern Bento) */}
      <section className="hero-panel overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="grid gap-8 lg:grid-cols-[1.28fr_0.92fr] lg:items-center">
          <div className="space-y-5">
            {/* Institutional / Brand Crest Row */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 pr-4 pl-1.5 py-1.5 shadow-2xs">
                <img
                  src="/vietscam-logo.png"
                  alt="VIETSCAM-LITE Logo"
                  className="h-10 w-10 rounded-full object-cover bg-white ring-1 ring-slate-200"
                />
                <div className="leading-tight">
                  <span className="block font-display text-xs font-extrabold tracking-tight text-slate-900">
                    VIETSCAM-LITE
                  </span>
                  <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-blue-600">
                    {isVi ? 'Phòng Thí Nghiệm & Pitch Deck' : 'Research Lab & Pitch Deck'}
                  </span>
                </div>
              </div>

              <a
                href="https://techday.momo.vn/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:text-blue-700 transition shadow-2xs"
              >
                <Award className="w-3.5 h-3.5 text-blue-600" />
                MoMo TechDay · {isVi ? 'Dự Thi Sản Phẩm' : 'Competition Entry'}
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </a>
            </div>

            <div className="space-y-3">
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-950 leading-[1.12]">
                {isVi
                  ? 'Vì Sao VIETSCAM-LITE Ra Đời? Lá Chắn Chống Lừa Đảo Tại Biên Cho Người Việt'
                  : 'Why VIETSCAM-LITE Exists: Privacy-Preserving Edge Scam Defense for Vietnam'}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                {isVi
                  ? 'Thay vì đẩy giọng nói riêng tư của người dân lên máy chủ đám mây, VIETSCAM-LITE mang toàn bộ trí tuệ nhân tạo phát hiện lừa đảo về ngay trên điện thoại — phản hồi trong 4.34 ms với độ chính xác 100% (0 cảnh báo nhầm) và riêng tư vi phân ε-LDP.'
                  : 'Instead of streaming private phone conversations to cloud servers, VIETSCAM-LITE runs Vietnamese fraud intelligence directly on the edge — responding in 4.34 ms with 100% precision and ε-LDP privacy guarantees.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigateTab('detection')}
                className="cursor-pointer inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-700 transition"
              >
                <Radio className="w-4 h-4" />
                {isVi ? 'Mở Demo Cuộc Gọi 2 Chiều Ngay' : 'Launch 2-Way Call Demo'}
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('privacy')}
                className="cursor-pointer inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-800 hover:border-blue-300 hover:bg-blue-50/40 transition"
              >
                <Lock className="w-4 h-4 text-blue-600" />
                {isVi ? 'Xem Chứng Minh Bảo Mật ε-LDP' : 'Inspect ε-LDP Proof'}
              </button>
            </div>
          </div>

          {/* Right Bento Grid: Logo Showcase + 4 Key Benchmark Metrics */}
          <div className="space-y-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex items-center gap-4">
              <img
                src="/vietscam-logo.png"
                alt="VIETSCAM-LITE Emblem"
                className="h-16 w-16 sm:h-20 sm:w-20 rounded-full object-cover bg-white ring-2 ring-slate-200 shadow-xs shrink-0"
              />
              <div className="min-w-0 space-y-1">
                <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 font-mono text-[10px] font-bold text-blue-700 uppercase">
                  <Sparkles className="w-3 h-3" />
                  {isVi ? 'Mô Hình Thực Nghiệm Chuẩn Hóa' : 'Verified Edge Benchmark'}
                </span>
                <p className="font-display text-sm font-bold text-slate-900">
                  {isVi
                    ? '181 mẫu kiểm thử · 10 kịch bản Việt Nam · Offline 100%'
                    : '181 benchmark calls · 10 Vietnamese scenarios · 100% Offline'}
                </p>
                <p className="text-xs text-slate-500">
                  {isVi
                    ? 'Sẵn sàng tích hợp trực tiếp trên Mobile Banking & Ví điện tử.'
                    : 'Engineered for direct SDK integration on mobile fintech apps.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="metric-tile p-4 bg-white border border-slate-200 rounded-2xl">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500">
                    {isVi ? 'Độ Chính Xác' : 'Precision'}
                  </span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950 font-mono tabular-nums">
                  100%
                </p>
                <p className="text-[11px] text-slate-600 mt-1">
                  {isVi ? '0 cảnh báo nhầm / 65 mẫu sạch' : '0 false positives / 65 safe calls'}
                </p>
              </div>

              <div className="metric-tile p-4 bg-white border border-slate-200 rounded-2xl">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500">
                    {isVi ? 'Độ Trễ Biên' : 'Edge Latency'}
                  </span>
                  <Zap className="w-4 h-4 text-blue-600" />
                </div>
                <p className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950 font-mono tabular-nums">
                  4.34<span className="text-base font-bold text-slate-500 ml-0.5">ms</span>
                </p>
                <p className="text-[11px] text-slate-600 mt-1 font-mono tabular-nums">
                  {isVi ? 'P95: 8.94 ms · Thời gian thực' : 'P95: 8.94 ms · Real-time'}
                </p>
              </div>

              <div className="metric-tile p-4 bg-white border border-slate-200 rounded-2xl">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500">
                    {isVi ? 'Kích Thước Model' : 'Model Footprint'}
                  </span>
                  <Cpu className="w-4 h-4 text-blue-600" />
                </div>
                <p className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950 font-mono tabular-nums">
                  0.40<span className="text-base font-bold text-slate-500 ml-0.5">MB</span>
                </p>
                <p className="text-[11px] text-slate-600 mt-1 font-mono tabular-nums">
                  {isVi ? 'RAM tăng thêm: +0.113 MB' : 'RAM delta: +0.113 MB'}
                </p>
              </div>

              <div className="metric-tile p-4 bg-white border border-slate-200 rounded-2xl">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500">
                    {isVi ? 'Dữ Liệu Lên Server' : 'Audio Upload'}
                  </span>
                  <ServerOff className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="font-display text-2xl sm:text-3xl font-extrabold text-emerald-600 font-mono tabular-nums">
                  0 <span className="text-base font-bold">KB</span>
                </p>
                <p className="text-[11px] text-slate-600 mt-1">
                  {isVi ? '100% xử lý nội bộ + ε-LDP' : '100% local + ε-LDP guarded'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. INTERACTIVE PITCH DECK SLIDE VIEWER (Bento Split) */}
      <section className="card-panel rounded-3xl overflow-hidden bg-white border border-slate-200">
        <div className="border-b border-slate-200 bg-slate-50/70 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-slate-900 text-white">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                {isVi ? 'Pitch Deck Trình Bày Dự Án (3 Trụ Cột Cốt Lõi)' : 'Interactive Pitch Deck (3 Core Pillars)'}
              </h3>
              <p className="text-[11px] text-slate-500">
                {isVi ? 'Chọn từng slide để xem bài toán, công nghệ lõi và tác động FinTech' : 'Switch slides to explore problem framing, core architecture, and fintech impact'}
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 gap-1">
            {pitchSlides.map((slide, idx) => (
              <button
                key={slide.badge}
                type="button"
                onClick={() => setActiveSlide(idx)}
                className={`cursor-pointer px-3 py-1.5 rounded-lg text-xs font-bold transition font-mono tabular-nums ${
                  activeSlide === idx
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                0{idx + 1} · {idx === 0 ? (isVi ? 'Bài Toán' : 'Problem') : idx === 1 ? (isVi ? 'Giải Pháp' : 'Solution') : 'MoMo FinTech'}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 sm:p-7 space-y-6">
          <div className="space-y-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider ${pitchSlides[activeSlide].accent}`}
            >
              {pitchSlides[activeSlide].badge}
            </span>
            <h4 className="font-display text-xl sm:text-2xl font-extrabold text-slate-950 tracking-tight">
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
                className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-2 hover:border-blue-300 hover:bg-white transition"
              >
                <div className="flex items-center gap-2">
                  <span className="grid h-6 w-6 place-items-center rounded-md bg-slate-900 text-[11px] font-mono font-bold text-white shrink-0">
                    {i + 1}
                  </span>
                  <h5 className="font-display text-sm font-bold text-slate-900">{b.label}</h5>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{b.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. RESEARCH LAB & COMPETITION ABOUT SECTION */}
      <section className="card-panel rounded-3xl overflow-hidden bg-white border border-slate-200">
        <div className="border-b border-slate-200 bg-slate-50/70 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white shadow-2xs">
              <Users className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-blue-600">
                {isVi ? 'VỀ ĐỘI THI & PHÒNG THÍ NGHIỆM BẢO TRỢ' : 'ABOUT TEAM & SPONSORING RESEARCH LAB'}
              </span>
              <h3 className="font-display text-lg font-extrabold text-slate-950">
                {isVi
                  ? 'Tham Gia MoMo TechDay · Nghiên Cứu Dưới Sự Hướng Dẫn Từ NTU Speech Lab'
                  : 'MoMo TechDay Competition Team · Advised by NTU Speech Lab'}
              </h3>
            </div>
          </div>

          <a
            href="https://techday.momo.vn/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:border-blue-300 hover:text-blue-700 transition"
          >
            techday.momo.vn
            <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
          </a>
        </div>

        <div className="p-6 sm:p-7 grid gap-6 lg:grid-cols-2">
          {/* Card A: Academic Supervision & NTU Speech Lab with Real Logo */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              {/* Institutional Logo Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                <a
                  href="https://labspotlight.ntu.edu.tw/en/labs/cmta2d7du002ka9http80ay44"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center rounded-xl bg-slate-950 px-3.5 py-2 border border-slate-800 shadow-xs hover:bg-slate-900 transition"
                  title="National Taiwan University — Speech Processing and Machine Learning Laboratory"
                >
                  <img
                    src="/ntu-logo.jpg"
                    alt="National Taiwan University Logo"
                    className="h-8 w-auto object-contain"
                  />
                </a>
                <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-blue-700">
                  <GraduationCap className="w-3.5 h-3.5" />
                  {isVi ? 'Hướng Dẫn & Bảo Trợ' : 'Research Supervision'}
                </span>
              </div>

              <div className="space-y-2">
                <h4 className="font-display text-base sm:text-lg font-extrabold text-slate-950 leading-snug">
                  Speech Processing and Machine Learning Laboratory (NTU Speech Lab)
                </h4>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {isVi
                    ? 'Đề tài phát triển năng lực nhận diện lừa đảo giọng nói tiếng Việt tại thiết bị biên, được nghiên cứu, cố vấn học thuật và bảo trợ chuyên môn bởi phòng thí nghiệm Speech Lab thuộc Đại học Quốc lập Đài Loan (National Taiwan University).'
                    : 'Research and engineering of privacy-aware Vietnamese voice anti-scam models on edge devices, advised and supported by NTU Speech Lab.'}
                </p>
              </div>

              {/* Advisor Profile Box */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 flex items-start gap-3.5 shadow-2xs">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-slate-900 text-white font-display text-sm font-extrabold shrink-0">
                  HL
                </div>
                <div className="min-w-0">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    {isVi ? 'Giáo Sư Hướng Dẫn Khoa Học' : 'Faculty Advisor'}
                  </p>
                  <p className="font-display text-base font-extrabold text-slate-950">
                    Prof. Hung-yi LEE
                  </p>
                  <p className="text-xs font-medium text-blue-700 mt-0.5">
                    Associate Professor · College of Electrical Engineering & Computer Science
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-1 flex flex-wrap gap-2.5">
              <a
                href="https://labspotlight.ntu.edu.tw/en/labs/cmta2d7du002ka9http80ay44"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition"
              >
                {isVi ? 'Xem Hồ Sơ NTU Speech Lab' : 'Open NTU Speech Lab Profile'}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Card B: Competition Team & System Role */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-start gap-3.5">
                <img
                  src="/vietscam-logo.png"
                  alt="Đội thi VIETSCAM-LITE"
                  className="h-12 w-12 rounded-full object-cover bg-white ring-1 ring-slate-200 shrink-0"
                />
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-blue-600">
                    {isVi ? 'ĐỘI THI MOMO TECHDAY' : 'MOMO TECHDAY COMPETITION TEAM'}
                  </span>
                  <h4 className="font-display text-base sm:text-lg font-extrabold text-slate-950">
                    {isVi ? 'Nhóm Phát Triển VIETSCAM-LITE' : 'VIETSCAM-LITE Engineering Team'}
                  </h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {isVi
                      ? 'Trực tiếp thiết kế, chuẩn hóa bộ kịch bản lừa đảo tiếng Việt và xây dựng toàn bộ hệ thống Demo End-to-End tham gia cuộc thi công nghệ MoMo TechDay.'
                      : 'Designed and built the complete Vietnamese fraud corpus, ultra-light scoring core, and end-to-end demo system for MoMo TechDay.'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
                  <span className="inline-block font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                    {isVi ? 'Hướng Speech & NLP' : 'Speech & NLP Track'}
                  </span>
                  <p className="text-xs font-bold text-slate-900">
                    {isVi ? 'Xử Lý Tiếng Nói & Hội Thoại 2 Chiều' : 'Streaming ASR & 2-Way Dialog'}
                  </p>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    {isVi
                      ? 'Web Speech STT tiếng Việt + Từ điển kháng nhiễu không dấu + 18 đặc trưng hành vi.'
                      : 'Vietnamese streaming STT + diacritic-resilient lexicon + 18 behavioral features.'}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
                  <span className="inline-block font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {isVi ? 'Hướng Bảo Mật & Biên' : 'Privacy & Edge Track'}
                  </span>
                  <p className="text-xs font-bold text-slate-900">
                    {isVi ? 'Toán Học Riêng Tư Vi Phân ε-LDP' : 'On-Device Security & ε-LDP'}
                  </p>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    {isVi
                      ? '0 KB âm thanh rời máy, độ trễ biên 4.34 ms, cảnh báo tức thì trước bước chuyển tiền.'
                      : 'Zero cloud audio upload, 4.34 ms edge inference, pre-transaction alert UX.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 flex items-start gap-2.5 text-xs text-slate-700">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                {isVi ? (
                  <>
                    <strong className="text-slate-900">Lưu ý minh bạch khoa học:</strong> Mọi chỉ số hiệu năng (100% Precision, 4.34 ms, 0.400 MB) đều đo trực tiếp trên bộ dữ liệu chuẩn hóa của hệ thống thực nghiệm.
                  </>
                ) : (
                  <>
                    <strong className="text-slate-900">Research Transparency:</strong> Reported numbers (100% precision, 4.34 ms latency, 0.400 MB model size) come directly from reproducible benchmark runs.
                  </>
                )}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. DEMO PRODUCT LAUNCHER BENTO GRID (Remaining Tabs = Live Product Demo) */}
      <section className="card-panel rounded-3xl p-6 sm:p-7 space-y-5 bg-white border border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 bg-slate-50">
              <Layers className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-950">
                {isVi ? 'Chuyển Nhanh Tới Các Phân Hệ Demo Sản Phẩm' : 'Product Demo Modules'}
              </h3>
              <p className="text-xs text-slate-500">
                {isVi
                  ? 'Tab đầu giới thiệu bài toán & nghiên cứu — 5 tab còn lại trình diễn trực tiếp sản phẩm VIETSCAM-LITE'
                  : 'Tab 1 covers the Pitch Deck & Lab background — the remaining 5 tabs demonstrate the live product'}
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
              className="group cursor-pointer text-left rounded-2xl border border-slate-200 bg-slate-50/50 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-400 hover:bg-white hover:shadow-md flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-bold text-slate-400">
                    DEMO {item.step}
                  </span>
                  <div className="grid h-8 w-8 place-items-center rounded-lg bg-white border border-slate-200 group-hover:border-blue-200 group-hover:bg-blue-50 transition">
                    {item.icon}
                  </div>
                </div>
                <span className="inline-block font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-white text-slate-700 border border-slate-200">
                  {item.badge}
                </span>
                <h4 className="font-display text-sm font-bold text-slate-950 group-hover:text-blue-700 transition">
                  {item.title}
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {item.subtitle}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-200/80 inline-flex items-center gap-1 text-xs font-bold text-slate-900 group-hover:text-blue-700">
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
