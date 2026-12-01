# 🛡️ VIETSCAM-LITE: Privacy-Aware Vietnamese Scam Detection on Edge Devices

**Giải pháp AI Chống Lừa Đảo Cuộc Gọi, Tin Nhắn & Link/Mã QR Thời Gian Thực Trên Thiết Bị Biên — Dự thi [MoMo TechDay / MoMo Tech Contest](https://techday.momo.vn/)**

[![CI & Deploy Check](https://github.com/thnhan05/VIETSCAM-LITE/actions/workflows/ci-deploy.yml/badge.svg)](https://github.com/thnhan05/VIETSCAM-LITE/actions)
![Edge Latency](https://img.shields.io/badge/Latency-4.34ms-emerald)
![Model Size](https://img.shields.io/badge/Model%20Size-0.40%20MB-indigo)
![Precision](https://img.shields.io/badge/Precision-100%25%20(0%20FP)-blue)
![Privacy](https://img.shields.io/badge/Privacy-LDP%20(%CE%B5%3D1.0)-purple)

---

## 🎯 1. Bài Toán & Sự Tương Thích Với MoMo TechDay

Tại Việt Nam, tình trạng lừa đảo qua cuộc gọi (giả danh Công an, Viện Kiểm sát, Ngân hàng), tin nhắn SMS/Zalo chiếm đoạt mã **OTP**, và bẫy **QR Code giả mạo (Quishing)** gây thiệt hại nghiêm trọng trước khi nạn nhân kịp nhận ra và thực hiện chuyển tiền.

**VIETSCAM-LITE** được xây dựng theo triết lý **Human-Centered & Edge AI** nhằm giải quyết trực diện 3 rào cản lớn của các hệ thống chống lừa đảo hiện nay:
1. **Bảo vệ quyền riêng tư tuyệt đối:** Toàn bộ âm thanh và nội dung hội thoại được xử lý ngay trên thiết bị biên (On-Device), không gửi cuộc gọi thô lên máy chủ đám mây. Hỗ trợ học liên kết bảo mật vi phân cục bộ (**LDP, $\varepsilon = 1.0$**).
2. **Siêu nhẹ & Thời gian thực trên di động:** Kích thước mô hình chỉ **0.400 MB**, mức tăng RAM chỉ **0.113 MB**, độ trễ suy luận trung bình **4.34 ± 2.95 ms** (P95: **8.94 ms**) — đủ nhanh để cảnh báo *trước khi người dùng đọc OTP hoặc bấm nút chuyển tiền*.
3. **Hiểu sâu ngữ cảnh Tiếng Việt & Pha trộn Anh–Việt (Code-Switching):** Kết hợp chuẩn hóa Unicode NFC, mở rộng từ viết tắt, TF–IDF n-gram ký tự, đặc trưng tâm lý thao túng (mạo danh quyền lực, ép thời gian khẩn cấp, đe dọa pháp lý, đòi OTP) và hiệu chỉnh xác suất EMA theo dòng thời gian.

---

## 📊 2. Kết Quả Thực Nghiệm Cốt Lõi

Đánh giá trên tập kiểm thử độc lập Tiếng Việt (181 mẫu):

| Chỉ số đánh giá | Kết quả | Ý nghĩa thực tế |
|---|---|---|
| **Precision (Độ chính xác dương tính)** | **100%** | **0 báo động giả** trên toàn bộ 65 cuộc gọi/tin nhắn hợp lệ |
| **Độ trễ suy luận (Latency)** | **4.34 ± 2.95 ms** (P95: **8.94 ms**) | Cảnh báo tức thì theo từng câu thoại ngay trong lúc gọi |
| **Dung lượng mô hình (Storage)** | **~0.400 MB** | Dễ dàng đóng gói trực tiếp vào ứng dụng di động (SDK / App) |
| **Bộ nhớ RAM tăng thêm** | **+0.113 MB** | Hoạt động mượt mà ngay cả trên smartphone cấu hình phổ thông |
| **Khảo sát dấu thanh điệu tiếng Việt** | Bỏ dấu làm giảm 43.64% Macro-F1 (Recall còn 0.1333) | Khẳng định tầm quan trọng của bảo toàn thanh điệu tiếng Việt |

---

## ✨ 3. Các Tính Năng Trong Bản Web Demo Trực Tuyến

Ứng dụng web tương tác đầy đủ 5 phân hệ (giao diện Light Mode chuẩn WCAG):
1. **Bảo Vệ Cuộc Gọi Thời Gian Thực:** Mô phỏng màn hình smartphone với âm thanh neural tiếng Việt, đồng hồ rủi ro EMA ($P_t$), bóc tách chiêu trò tâm lý và kịch bản Việt Nam (*Giả danh Bộ Công An, Chiếm đoạt Smart OTP, Hải quan, Đầu tư Forex, Cuộc gọi an toàn...*).
2. **Quét Tin Nhắn & Văn Bản Đa Kênh:** Phân tích SMS, Zalo, Telegram, nội dung pha trộn Anh–Việt (Code-Switching) kèm bằng chứng giải thích.
3. **Quét Đường Dẫn (URL) & Mã QR (Quishing):** Phát hiện tên miền giả mạo ngân hàng/ví điện tử, link IP trần, domain đuôi lạ (`.top`, `.xyz`), biến dị entropy DGA.
4. **Minh Chứng Toán Học Bảo Mật Vi Phân (DP Math Demo):** Trực quan hóa dữ liệu nằm lại trên điện thoại và vector gradient gắn nhiễu gửi về máy chủ.
5. **Bảng Minh Bạch Quyền Riêng Tư (Privacy Dashboard):** Giám sát ngân sách riêng tư $\varepsilon$ và khối lượng dữ liệu truyền tải thực tế.

---

## 🚀 4. Hướng Dẫn Đẩy Lên GitHub & Deploy Online (Dùng Thử Trực Tuyến)

Thư mục này đã được tối ưu gọn nhẹ (~6.2 MB) kèm đầy đủ cấu hình cho các nền tảng cloud miễn phí.

### Bước 1: Đẩy thư mục này lên một Repository GitHub riêng

Chạy script tự động `push_to_github.ps1` (hoặc chạy tay từng lệnh trong thư mục này):

```powershell
git init
git add .
git commit -m "feat: VIETSCAM-LITE demo for MoMo TechDay"
git branch -M main
git remote add origin https://github.com/<TEN_TAI_KHOAN>/<TEN_REPO>.git
git push -u origin main
```

### Bước 2: Deploy Online Miễn Phí Chỉ Trong 3 Phút

#### Cách A — Deploy qua Render.com (Khuyên dùng, kết nối trực tiếp GitHub)
1. Truy cập [https://dashboard.render.com/](https://dashboard.render.com/) -> chọn **New +** -> **Blueprint** (hoặc **Web Service**).
2. Kết nối repository GitHub bạn vừa đẩy lên.
3. Render tự động nhận diện file `render.yaml` và `Dockerfile`, build cả Frontend React lẫn Backend FastAPI.
4. Sau ~3 phút, bạn có ngay link HTTPS công khai dạng `https://vietscam-lite-momo.onrender.com` để gửi ban giám khảo MoMo TechDay dùng thử trực tuyến!

#### Cách B — Deploy qua Hugging Face Spaces (Miễn phí, chạy 24/7 không sleep nhanh)
1. Tạo Space mới trên [huggingface.co/spaces](https://huggingface.co/spaces) với SDK = **Docker**.
2. Copy phần header YAML từ file `HF_SPACES_README.md` dán lên đầu file `README.md` và đẩy code lên Space.
3. App sẽ chạy tự động ở cổng `7860` với link `https://huggingface.co/spaces/<user>/<space>`.

#### Cách C — Deploy qua Railway / Fly.io
- **Railway:** Chọn *Deploy from GitHub Repo* -> Railway tự đọc `railway.toml` & `Dockerfile`.
- **Fly.io:** Chạy lệnh `fly launch` / `fly deploy` với file `fly.toml` cấu hình sẵn vùng Singapore (`sin`).

---

## 💻 5. Chạy Thử Trên Máy Cá Nhân (Local)

### Cách 1: Chạy trực tiếp bằng Python (đã kèm sẵn Frontend build tại `static/`)
```bash
pip install -r requirements.txt
python deploy_server.py
```
Truy cập: **http://localhost:8000** (API Docs: **http://localhost:8000/docs**).

### Cách 2: Chạy bằng Docker
```bash
docker build -t vietscam-lite-momo .
docker run -p 7860:7860 vietscam-lite-momo
```
Truy cập: **http://localhost:7860**.

---

## 📁 Cấu Trúc Thư Mục Deploy

```text
├── deploy_server.py          # Server FastAPI hợp nhất (Backend + Hub + SPA Frontend)
├── Dockerfile                # Multi-stage build (Node 20 + Python 3.11)
├── render.yaml               # Cấu hình 1-click deploy lên Render.com
├── railway.toml              # Cấu hình deploy lên Railway.app
├── fly.toml                  # Cấu hình deploy lên Fly.io (Singapore)
├── Procfile                  # Entrypoint chuẩn cho các nền tảng PaaS
├── requirements.txt          # Thư viện Python tối giản cho cloud runtime
├── sentinel_edge/            # Lõi AI: NLP Tiếng Việt, trích xuất đặc trưng, XGB/MLP, DP
├── models/                   # Mô hình AI đã huấn luyện (~0.40 MB/mô hình)
├── hub/ & federated/         # Máy chủ điều phối học liên kết (Federated Learning Hub)
├── demo/backend/             # WebSocket server, 15 kịch bản cuộc gọi & TTS cache tiếng Việt
├── demo/frontend/            # Mã nguồn giao diện React + TypeScript + Tailwind CSS
└── static/                   # Bản build React sẵn sàng chạy ngay không cần Node.js
```

---

## 📄 Giấy Phép
Phát hành theo giấy phép [MIT License](LICENSE).
