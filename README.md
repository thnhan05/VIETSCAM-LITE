# 🛡️ VIETSCAM-LITE — Hướng Dẫn Cài Đặt & Triển Khai (MoMo TechDay)

Repository mã nguồn chính thức phục vụ nộp bài và chạy kiểm thử sản phẩm **VIETSCAM-LITE** cho cuộc thi **[MoMo TechDay](https://techday.momo.vn/)**.

---

## 👥 Thông Tin Đội Thi & Bảo Trợ Chuyên Môn

- **Sinh viên dự thi:**
  - **Võ Thiện Nhân** — Sinh viên Robotics & AI (HUTECH) · Nghiên cứu viên liên kết InSec Lab (UIT, ĐHQG TP.HCM) · [Hồ sơ nghiên cứu](https://thnhan05.github.io/thiennhanvo/)
  - **Châu Khả Hân** — Sinh viên Trường Đại Học Ngân Hàng TP. HCM (HUB)
- **Hướng dẫn & bảo trợ khoa học:**
  - **Prof. Hung-yi LEE** (*Associate Professor · College of Electrical Engineering & Computer Science*)
  - **Speech Processing and Machine Learning Laboratory (NTU Speech Lab)** — [Hồ sơ phòng thí nghiệm](https://labspotlight.ntu.edu.tw/en/labs/cmta2d7du002ka9http80ay44)

---

## 💻 1. Hướng Dẫn Cài Đặt & Chạy Thử Trên Máy Cá Nhân (Local)

### Cách A — Chạy trực tiếp bằng Python (Khuyên dùng, đã đóng gói sẵn giao diện tại `static/`)

**Yêu cầu hệ thống:** Python `3.10+` (khuyên dùng Python `3.11`).

```bash
# 1. Cài đặt thư viện backend
pip install -r requirements.txt

# 2. Khởi chạy máy chủ hợp nhất (Backend FastAPI + Hub + Frontend SPA)
python deploy_server.py
```

Sau khi chạy thành công, mở trình duyệt tại:
- **Giao diện Web:** `http://localhost:8000`
- **Tài liệu API (Swagger UI):** `http://localhost:8000/docs`
- **Kiểm tra trạng thái:** `GET http://localhost:8000/api/health`

### Cách B — Chạy chế độ phát triển / build lại Frontend (Tùy chọn)

Nếu cần chỉnh sửa mã nguồn React tại `demo/frontend/` (yêu cầu Node.js `18+` hoặc `20+`):

```bash
cd demo/frontend
npm install
npm run build
```

> Lưu ý: Bản build tại `demo/frontend/dist/` có thể sao chép ra `static/` nếu chạy trực tiếp bằng `deploy_server.py` không qua Docker.

---

## 🐳 2. Hướng Dẫn Chạy Docker & Deploy Online (Render / Cloud PaaS)

Dự án đi kèm `Dockerfile` multi-stage (**Node 20** build frontend trực tiếp từ `demo/frontend/` + **Python 3.11** runtime) và cấu hình `render.yaml`.

### Chạy bằng Docker tại máy cá nhân

```bash
docker build -t vietscam-lite-momo .
docker run -p 7860:7860 vietscam-lite-momo
```

Truy cập: `http://localhost:7860`

### Triển khai lên Render.com

1. Truy cập [Render Dashboard](https://dashboard.render.com/) -> chọn **New +** -> **Blueprint** (hoặc **Web Service**).
2. Kết nối tới repository GitHub `thnhan05/VIETSCAM-LITE` (nhánh `main`).
3. Render tự động đọc `render.yaml`:
   - **Runtime:** `docker` (`./Dockerfile`)
   - **Health Check Path:** `/api/health`
   - **Port:** `10000` (`deploy_server.py` tự động nhận biến môi trường `PORT`)
4. Nếu vừa cập nhật mã nguồn frontend trong `demo/frontend/`, có thể chọn **Manual Deploy → Clear build cache & deploy** trên Render để đảm bảo image Docker được dựng mới hoàn toàn.

### Đẩy cập nhật lên GitHub (Dành cho nhóm phát triển)

```powershell
# Chạy script hỗ trợ hoặc dùng git CLI trong thư mục này
git add -A
git commit -m "chore: update submission"
git push origin main
```

---

## 🧭 3. Hướng Dẫn Sử Dụng & Kiểm Thử Giao Diện Web

Giao diện web gồm **6 tab chức năng** (mặc định hiển thị tiếng Việt, có nút chuyển nhanh sang tiếng Anh ở góc trên bên phải):

1. **Tổng Quan & Pitch Deck:** Giới thiệu bối cảnh dự án, 3 slide tóm tắt tương tác, thông tin sinh viên dự thi & NTU Speech Lab, cùng lưới điều hướng nhanh sang 5 phân hệ demo.
2. **Bảo Vệ Cuộc Gọi:**
   - Hỗ trợ **20 kịch bản cuộc gọi** (gồm **10 kịch bản Tiếng Việt** thực tế: *Giả danh Công an điều tra, Chiếm đoạt mã OTP, Bưu kiện hải quan, Đầu tư siêu lợi nhuận, Tuyển CTV nộp cọc, Khóa ví điện tử, Cài app VNeID giả, Deepfake người thân cấp cứu, Cuộc gọi nha khoa & Shipper COD hợp pháp*).
   - Hỗ trợ **giao tiếp 2 chiều liên tiếp**: nói qua Micro trình duyệt (**Web Speech STT tiếng Việt** — hoạt động tốt nhất trên Chrome/Edge), nhập văn bản hoặc chọn chip phản hồi nhanh.
   - Cho phép dán đoạn hội thoại tự do để chấm điểm ngay không cần mở cuộc gọi.
3. **Quét Tin Nhắn:** Nhập hoặc chọn mẫu SMS/Zalo/Telegram để kiểm tra xác suất lừa đảo theo câu và mức độ thao túng.
4. **Quét Link & Mã QR:** Kiểm tra URL giả mạo, tên miền lạ hoặc nội dung trích xuất từ QR Code.
5. **Toán Học Bảo Mật:** Trực quan hóa dữ liệu thô giữ lại trên thiết bị và vector nhiễu Laplace ($\varepsilon$-LDP).
6. **Bảng Riêng Tư:** Theo dõi trạng thái lưu trữ cục bộ, ngân sách riêng tư $\varepsilon$ và dữ liệu truyền tải.

---

## 🔌 4. Các Endpoint API & WebSocket Chính

Kiểm thử chi tiết toàn bộ schema tại `http://localhost:8000/docs`:

| Giao thức | Đường dẫn | Chức năng |
|---|---|---|
| `GET` | `/api/health` | Kiểm tra trạng thái sống của dịch vụ (`Render Health Check`) |
| `GET` | `/api/calls` | Lấy danh sách toàn bộ kịch bản cuộc gọi mô phỏng |
| `GET` | `/api/latency` | Xem thống kê độ trễ suy luận phiên hiện tại |
| `GET` | `/api/tts` | Tổng hợp âm thanh giọng nói phục vụ demo |
| `POST` | `/api/score-text` | Phân tích và chấm điểm rủi ro cho văn bản hội thoại tùy chỉnh |
| `POST` | `/api/v1/detect` | Phát hiện lừa đảo văn bản đa ngôn ngữ (API v1) |
| `POST` | `/api/v1/detect/batch` | Chấm điểm hàng loạt nhiều đoạn văn bản |
| `POST` | `/api/v1/url-scan` | Quét và đánh giá rủi ro đường dẫn URL |
| `POST` | `/api/v1/qr-scan` | Phân tích nội dung liên kết từ mã QR |
| `WS` | `/ws/call/{call_id}` | Luồng WebSocket mô phỏng cuộc gọi & đối thoại 2 chiều |
| `WS` | `/ws/call/live` | Luồng WebSocket nhận diện giọng nói trực tiếp từ Micro (STT) |
| `WS` | `/ws/privacy-demo` | Luồng minh họa vector bảo mật vi phân cục bộ |

---

## 📁 5. Cấu Trúc Mã Nguồn Nộp Bài

```text
├── deploy_server.py          # Máy chủ FastAPI hợp nhất (/api/*, /ws/*, /hub/*, SPA /)
├── Dockerfile                # Multi-stage Docker build (Node 20 + Python 3.11)
├── render.yaml               # Cấu hình deploy 1-click trên Render.com
├── railway.toml              # Cấu hình deploy trên Railway
├── fly.toml                  # Cấu hình deploy trên Fly.io
├── Procfile                  # Entrypoint chuẩn cho PaaS
├── push_to_github.ps1        # Script đồng bộ & push nhanh lên GitHub
├── requirements.txt          # Danh sách thư viện Python cho runtime
├── sentinel_edge/            # Lõi suy luận AI biên, NLP Tiếng Việt & ε-LDP
├── models/                   # Trọng số mô hình đã huấn luyện
├── hub/ & federated/         # Máy chủ điều phối học liên kết (/hub)
├── demo/backend/             # FastAPI backend, 20 kịch bản & WebSocket 2 chiều
├── demo/frontend/            # Mã nguồn giao diện React + TypeScript + Tailwind CSS
└── static/                   # Bản build React sẵn sàng chạy không cần Node.js
```

---

## 📄 Giấy Phép

Phát hành theo giấy phép [MIT License](LICENSE).
