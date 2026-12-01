// Centralized Vietnamese / English localization maps for AI outputs & backend labels

const FEATURE_VI_MAP: Record<string, string> = {
  impersonation_count: 'Mạo danh cơ quan công quyền',
  has_threat: 'Đe dọa khởi tố / bắt giữ',
  financial_count: 'Thúc ép chuyển tiền',
  has_account_ref: 'Đòi hỏi mã OTP / CCCD / tài khoản',
  urgency_count: 'Gây áp lực thời gian khẩn cấp',
  action_count: 'Ép buộc thao tác ngay lập tức',
  has_prize: 'Mồi nhử trúng thưởng / quà tặng',
  has_verify_pattern: 'Yêu cầu xác minh danh tính giả',
  isolation: 'Cô lập nạn nhân, cấm báo người thân',
  dollar_sign: 'Đề cập số tiền cụ thể',
  has_url: 'Chứa đường dẫn liên kết khả nghi',
  has_shortened_url: 'Chứa link rút gọn che giấu đích',
  has_phone_number: 'Yêu cầu gọi lại số lạ',
  caps_ratio: 'Viết hoa gây sức ép tâm lý',
  exclamation_count: 'Dùng nhiều dấu chấm than đe dọa',
  authority_claim: 'Tuyên bố quyền lực cơ quan chức năng',
  authority_claims: 'Mạo danh cơ quan chức năng',
  fear_induction: 'Gây hoang mang, lo sợ',
  financial_terms: 'Thuật ngữ giao dịch tài chính',
  urgency: 'Thúc giục khẩn cấp',
  threat_language: 'Ngôn từ đe dọa pháp lý',
  time_pressure: 'Giới hạn thời gian chớp nhoáng',
  coercion: 'Cưỡng ép hành vi tâm lý',
  specific_amount: 'Nêu đích danh số tiền nộp phạt',
  gift_card_mention: 'Đòi thanh toán bằng thẻ quà tặng',
  unusual_payment: 'Phương thức thanh toán bất thường',
  remote_access: 'Yêu cầu cài phần mềm điều khiển từ xa',
  trust_request: 'Lợi dụng lòng tin để xác thực',
  credential_request: 'Đánh cắp mật khẩu / mã xác thực',
  credential_harvesting: 'Chiếm đoạt mã OTP / thông tin đăng nhập',
  pii_request: 'Thu thập dữ liệu cá nhân (CCCD/PIN)',
  mfa_bypass: 'Chiếm đoạt mã xác thực OTP 2 lớp',
  specific_detail: 'Đọc thông tin giả mạo tạo lòng tin',
  tech_jargon: 'Ngôn ngữ kỹ thuật đánh lừa',
  reward_manipulation: 'Dụ dỗ lợi nhuận / trúng thưởng',
}

const TACTIC_VI_MAP: Record<string, string> = {
  AUTHORITY_IMPERSONATION: 'Mạo danh cơ quan công quyền / ngân hàng',
  URGENCY: 'Gây áp lực thời gian khẩn cấp',
  THREAT: 'Đe dọa bắt giữ / phong tỏa tài sản',
  FEAR_MANIPULATION: 'Thao túng tâm lý gây sợ hãi',
  FINANCIAL_MANIPULATION: 'Thúc ép chuyển tiền / nộp phí xác minh',
  CREDENTIAL_HARVESTING: 'Chiếm đoạt mã OTP / mật khẩu / CCCD',
  ISOLATION: 'Cô lập bí mật, cấm liên hệ người thân',
  REWARD_MANIPULATION: 'Mồi nhử trúng thưởng / lợi nhuận cao',
  TRUST_EXPLOITATION: 'Lợi dụng sự tin tưởng',
}

const CATEGORY_VI_MAP: Record<string, string> = {
  police_impersonation: 'Giả danh Công an / Pháp luật',
  authority_impersonation: 'Mạo danh cơ quan nhà nước',
  bank_otp_fraud: 'Chiếm đoạt OTP / Tài khoản ngân hàng',
  credential_theft: 'Đánh cắp thông tin đăng nhập',
  financial_fraud: 'Lừa đảo chiếm đoạt tài sản',
  delivery_customs_scam: 'Giả danh giao hàng / Hải quan',
  investment_scam: 'Lừa đảo đầu tư / Forex',
  job_scam: 'Lừa đảo tuyển CTV / Việc nhẹ lương cao',
  tech_support_scam: 'Giả danh hỗ trợ kỹ thuật',
  prize_scam: 'Lừa đảo trúng thưởng',
  phishing_url: 'Đường dẫn giả mạo (Phishing)',
  benign: 'Tin nhắn / cuộc gọi an toàn',
  general_inquiry: 'Trao đổi thông thường (An toàn)',
  legitimate: 'Liên hệ hợp pháp',
  none: 'Không xác định',
}

const CALL_DESC_VI_MAP: Record<string, string> = {
  live_mic: 'Nhận diện giọng nói trực tiếp (Micro STT)',
  irs_scam: 'Giả danh Cơ quan Thuế đe dọa bắt giữ',
  tech_support: 'Giả danh Hỗ trợ Kỹ thuật chiếm quyền máy',
  bank_fraud: 'Giả danh An ninh Ngân hàng chiếm đoạt PIN/OTP',
  legitimate: 'Cuộc gọi nhắc lịch khám hợp pháp (An toàn)',
  crypto_investment: 'Lừa đảo đầu tư tiền số cam kết lãi cao',
  grandparent: 'Giả danh người thân gặp tai nạn cần chuyển tiền gấp',
  amazon_refund: 'Giả danh hoàn tiền chiếm quyền truy cập ngân hàng',
  utility_shutoff: 'Dọa cắt điện khẩn cấp đòi nộp tiền qua voucher',
  prize_notification: 'Thông báo trúng thưởng ảo yêu cầu nộp thuế phí',
  vi_police_investigation: 'Giả danh Công An điều tra (Tiếng Việt)',
  vi_bank_otp_theft: 'Lừa đảo chiếm đoạt mã OTP (Tiếng Việt)',
  vi_delivery_customs: 'Lừa đảo bưu kiện hải quan (Tiếng Việt)',
  vi_investment_forex: 'Lừa đảo đầu tư siêu lợi nhuận (Tiếng Việt)',
  vi_job_offer: 'Tuyển CTV việc nhẹ nộp cọc (Tiếng Việt)',
  vi_ewallet_lock: 'Giả danh CSKH dọa khóa Ví đòi OTP (Tiếng Việt)',
  vi_vneid_fake_app: 'Dụ cài App VNeID giả mạo chiếm quyền (Tiếng Việt)',
  vi_relative_deepfake: 'Giả danh người thân cấp cứu chuyển tiền gấp',
  vi_legitimate: 'Cuộc gọi hẹn nha khoa hợp pháp (Tiếng Việt)',
  vi_legitimate_delivery: 'Shipper giao hàng COD hợp pháp (Tiếng Việt)',
}

const CALLER_NAME_VI_MAP: Record<string, string> = {
  'Local Device Input': 'Micro Trên Thiết Bị',
  'Live Input': 'Micro Trên Thiết Bị',
  'Live Microphone': 'Micro Trực Tiếp',
  'Unknown Number': 'Số Lạ Không Xác Định',
  'Microsoft Support': 'Hỗ Trợ Kỹ Thuật Microsoft (Giả mạo)',
  'Bank Security': 'An Ninh Ngân Hàng (Giả mạo)',
  'Dr. Smith Office': 'Phòng Khám Bác Sĩ Smith',
  'Digital Asset Partners': 'Quỹ Tài Sản Số (Giả mạo)',
  'Amazon Support': 'Hỗ Trợ Amazon (Giả mạo)',
  'Utility Company': 'Tổng Đài Điện Lực (Giả mạo)',
  'National Sweepstakes': 'Ban Tổ Chức Trúng Thưởng (Giả mạo)',
}

export function getQuickReplyChips(callId: string | null, isVi: boolean): string[] {
  if (!isVi) {
    if (callId === 'legitimate') {
      return ['Yes, next Tuesday works for me.', 'Thank you, I will bring my ID.']
    }
    return [
      'What is your badge number and office?',
      'Why is my account flagged?',
      'I will not share OTP or transfer money.',
    ]
  }

  switch (callId) {
    case 'vi_police_investigation':
      return [
        'Anh tên gì, số hiệu công an và đơn vị nào?',
        'Tại sao tôi lại liên quan đường dây rửa tiền?',
        'Tôi không chuyển tiền đâu, để tôi ra công an phường xác minh.',
        'Sao anh lại cấm tôi kể với người nhà?',
      ]
    case 'vi_bank_otp_theft':
      return [
        'Anh ở tổng đài ngân hàng nào, mã nhân viên là gì?',
        'Tại sao ngân hàng lại hỏi mã Smart OTP của khách?',
        'Tôi không đọc mã OTP đâu, để tôi tự ra quầy ngân hàng kiểm tra.',
      ]
    case 'vi_ewallet_lock':
      return [
        'Ví của tôi vẫn đăng nhập bình thường mà?',
        'Tại sao lại cần đọc mã OTP để hủy giao dịch?',
        'Tôi không bấm link lạ và không đọc mã xác thực đâu.',
      ]
    case 'vi_vneid_fake_app':
      return [
        'Tại sao cập nhật VNeID lại phải tải file APK qua Zalo?',
        'Tôi tự ra công an phường cập nhật trực tiếp nhé.',
        'Tôi không cài ứng dụng ngoài CH Play đâu.',
      ]
    case 'vi_delivery_customs':
      return [
        'Kiện hàng nào mà có chất cấm, tôi đâu có đặt?',
        'Tôi tự đến bưu cục kiểm tra trực tiếp nhé.',
        'Sao lại phải chuyển 15 triệu phí bảo lãnh trước?',
      ]
    case 'vi_investment_forex':
      return [
        'Làm gì có sàn nào cam kết lãi 30% mỗi ngày?',
        'Tôi muốn rút tiền gốc ra trước rồi mới tính tiếp.',
        'Tôi không nạp thêm tiền xác minh VIP đâu.',
      ]
    case 'vi_job_offer':
      return [
        'Sao làm cộng tác viên lại phải ứng tiền cọc trước?',
        'Trả lại tôi tiền đơn trước đi đã, tôi không nạp 15 triệu đâu.',
        'Nếu tôi dừng làm ngay bây giờ thì sao?',
      ]
    case 'vi_relative_deepfake':
      return [
        'Đợi chút để bố mẹ gọi lại số cũ hoặc gọi video kiểm tra nhé.',
        'Con đang nằm ở bệnh viện Chợ Rẫy khoa nào, bác sĩ tên gì?',
        'Bố mẹ sẽ đến tận bệnh viện đóng viện phí chứ không chuyển khoản lạ.',
      ]
    case 'vi_legitimate':
      return [
        'Vâng đúng rồi, 9 giờ sáng mai tôi có mặt nhé.',
        'Chi phí khám thanh toán tại quầy phải không bạn?',
        'Nếu tôi muốn dời lịch sang buổi chiều có được không?',
      ]
    case 'vi_legitimate_delivery':
      return [
        'Đơn hàng 185 nghìn đúng không, lát bạn cứ giao tới cổng chung cư nhé.',
        'Mình đang bận họp, bạn gửi giúp ở quầy lễ tân nhé.',
        'Tới nơi cho mình kiểm tra sách trước khi quét mã thanh toán nhé.',
      ]
    default:
      return [
        'Anh tên gì, ở đơn vị nào?',
        'Tôi không đọc mã OTP và không chuyển tiền đâu!',
        'Để tôi tự gọi tổng đài chính thức xác minh lại.',
      ]
  }
}

export function localizeFeatureName(rawKey: string, isVi: boolean): string {
  const cleanedKey = rawKey.replace(/^reason_\d+_/, '').trim()
  const norm = cleanedKey.toLowerCase().replace(/\s+/g, '_')

  if (isVi) {
    if (FEATURE_VI_MAP[rawKey]) return FEATURE_VI_MAP[rawKey]
    if (FEATURE_VI_MAP[norm]) return FEATURE_VI_MAP[norm]
    if (norm.includes('impersonation')) return 'Mạo danh cơ quan chức năng'
    if (norm.includes('urgency')) return 'Thúc ép thời gian khẩn cấp'
    if (norm.includes('threat') || norm.includes('arrest')) return 'Ngôn từ đe dọa pháp lý'
    if (norm.includes('financial') || norm.includes('transfer') || norm.includes('money')) return 'Yêu cầu chuyển tiền'
    if (norm.includes('otp') || norm.includes('credential') || norm.includes('password') || norm.includes('account')) {
      return 'Đòi hỏi mã OTP / thông tin bảo mật'
    }
    if (norm.includes('verify')) return 'Yêu cầu xác minh danh tính giả'
    if (norm.includes('url') || norm.includes('link')) return 'Đính kèm đường link đáng ngờ'
    if (norm.includes('isolation') || norm.includes('secret')) return 'Yêu cầu giữ bí mật, cô lập'
  }

  return cleanedKey.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

export function localizeTacticName(rawTactic: string, isVi: boolean): string {
  const upper = rawTactic.toUpperCase().trim()
  if (isVi && TACTIC_VI_MAP[upper]) {
    return TACTIC_VI_MAP[upper]
  }
  return rawTactic.replace(/_/g, ' ').toUpperCase()
}

export function localizeScamCategory(rawCat: string, isVi: boolean): string {
  const lower = rawCat.toLowerCase().trim()
  if (isVi && CATEGORY_VI_MAP[lower]) {
    return CATEGORY_VI_MAP[lower]
  }
  return rawCat.replace(/_/g, ' ')
}

export function localizeCallDescription(callId: string, rawDescription: string, isVi: boolean): string {
  if (isVi && CALL_DESC_VI_MAP[callId]) {
    return CALL_DESC_VI_MAP[callId]
  }
  return rawDescription
}

export function localizeCallerName(rawName: string, isVi: boolean): string {
  if (isVi && CALLER_NAME_VI_MAP[rawName]) {
    return CALLER_NAME_VI_MAP[rawName]
  }
  return rawName
}
