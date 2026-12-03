# 🛡️ VIETSCAM-LITE — Mã Nguồn Nộp Bài MoMo TechDay

Repository mã nguồn chính thức phục vụ chấm điểm và kiểm thử sản phẩm **VIETSCAM-LITE** tại cuộc thi **[MoMo TechDay](https://techday.momo.vn/)**.

## 🌐 Trải Nghiệm Trực Tuyến Ngay (Live Demo)

Ban Tổ Chức & Ban Giám Khảo có thể truy cập và dùng thử trực tiếp bản web đã triển khai sẵn (không cần cài đặt):

- **Link Demo Online:** **https://vietscam-lite.onrender.com/**
- **API Docs (Swagger):** **https://vietscam-lite.onrender.com/docs**

*(Lưu ý nhỏ: Dịch vụ miễn phí trên Render có thể mất khoảng 20–40 giây khởi động lại ở lần truy cập đầu tiên nếu đang ở trạng thái nghỉ).*

---

## 👥 Thông Tin Đội Thi & Bảo Trợ Chuyên Môn

- **Sinh viên dự thi:**
  - **Võ Thiện Nhân** — Sinh viên Robotics & AI (HUTECH) · Nghiên cứu viên liên kết InSec Lab (UIT, ĐHQG TP.HCM) · [Hồ sơ nghiên cứu](https://thnhan05.github.io/thiennhanvo/)
  - **Châu Khả Hân** — Sinh viên Trường Đại Học Ngân Hàng TP. HCM (HUB)
- **Hướng dẫn & bảo trợ khoa học:**
  - **Prof. Hung-yi LEE** (*Associate Professor · College of Electrical Engineering & Computer Science*)
  - **Speech Processing and Machine Learning Laboratory (NTU Speech Lab)** — [Hồ sơ phòng thí nghiệm](https://labspotlight.ntu.edu.tw/en/labs/cmta2d7du002ka9http80ay44)

---

## 💻 Hướng Dẫn Chạy Kiểm Thử Trên Máy Cá Nhân (Dành Cho BTC / Giám Khảo)

Nếu Ban Tổ Chức muốn chạy mã nguồn trực tiếp trên máy cục bộ (Local), có thể chọn 1 trong 2 cách sau:

### Cách 1 — Chạy trực tiếp bằng Python (Nhanh nhất, đã có sẵn giao diện build tại `static/`)

**Yêu cầu:** Python `3.10+` (khuyên dùng Python `3.11`).

```bash
# 1. Cài đặt thư viện cần thiết
pip install -r requirements.txt

# 2. Khởi chạy máy chủ (Backend FastAPI + Hub + Frontend SPA)
python deploy_server.py
```

Sau khi chạy xong, mở trình duyệt tại:
- **Giao diện Web:** `http://localhost:8000`
- **Swagger API Docs:** `http://localhost:8000/docs`
- **Kiểm tra hệ thống:** `GET http://localhost:8000/api/health`

### Cách 2 — Chạy bằng Docker (Đóng gói đầy đủ Node 20 + Python 3.11)

```bash
docker build -t vietscam-lite-momo .
docker run -p 7860:7860 vietscam-lite-momo
```

Mở trình duyệt tại: `http://localhost:7860`

### Tùy chọn: Build lại Frontend React (khi chỉnh sửa giao diện tại `demo/frontend/`)

```bash
cd demo/frontend
npm install
npm run build
```

---

## 🧭 Hướng Dẫn Thao Tác Nhanh Trên Giao Diện Web (`6 Tab`)

Giao diện hỗ trợ song ngữ **Tiếng Việt** (mặc định) và **Tiếng Anh** (chuyển ở góc trên bên phải):

1. **Tổng Quan & Pitch Deck:** Xem bối cảnh dự án, 3 slide tóm tắt tương tác, thông tin sinh viên dự thi & NTU Speech Lab, cùng nút chuyển nhanh sang từng phân hệ demo.
2. **Bảo Vệ Cuộc Gọi:**
   - Chọn thử trong **20 kịch bản cuộc gọi** (bao gồm **10 kịch bản Tiếng Việt**: *Giả danh Công an điều tra, Chiếm đoạt mã OTP, Bưu kiện hải quan, Đầu tư siêu lợi nhuận, Tuyển CTV nộp cọc, Khóa ví điện tử, Cài app VNeID giả, Deepfake người thân cấp cứu, Nha khoa hợp pháp & Shipper COD hợp pháp*).
   - Tương tác **đối thoại 2 chiều liên tiếp** bằng cách bật Micro nói tiếng Việt (**Web Speech STT** — khuyên dùng trên Chrome/Edge), nhập văn bản hoặc bấm chip phản hồi nhanh.
   - Hoặc dán trực tiếp nội dung hội thoại bất kỳ vào khung chấm điểm nhanh.
3. **Quét Tin Nhắn:** Phân tích nội dung SMS/Zalo/Telegram có dấu hiệu giả mạo ngân hàng hoặc thao túng chuyển tiền.
4. **Quét Link & Mã QR:** Kiểm tra tên miền giả mạo, đường dẫn nghi vấn hoặc nội dung trích xuất từ mã QR.
5. **Toán Học Bảo Mật:** Trực quan hóa dữ liệu giữ lại trên thiết bị và vector nhiễu Laplace ($\varepsilon$-LDP).
6. **Bảng Riêng Tư:** Kiểm tra trạng thái xử lý cục bộ và ngân sách riêng tư $\varepsilon$.

---

## 🔌 Các Endpoint API & WebSocket Chính

Xem mô tả đầy đủ và thử gọi trực tiếp tại `/docs`:

| Giao thức | Đường dẫn | Chức năng |
|---|---|---|
| `GET` | `/api/health` | Kiểm tra trạng thái hoạt động của máy chủ |
| `GET` | `/api/calls` | Lấy danh sách toàn bộ kịch bản cuộc gọi mô phỏng |
| `GET` | `/api/latency` | Xem thống kê độ trễ xử lý phiên hiện tại |
| `GET` | `/api/tts` | Tổng hợp âm thanh giọng nói phục vụ mô phỏng |
| `POST` | `/api/score-text` | Chấm điểm rủi ro đoạn hội thoại nhập tùy chỉnh |
| `POST` | `/api/v1/detect` | Phân tích tin nhắn/văn bản đa ngôn ngữ (API v1) |
| `POST` | `/api/v1/detect/batch` | Chấm điểm hàng loạt nhiều văn bản |
| `POST` | `/api/v1/url-scan` | Quét và đánh giá rủi ro đường dẫn URL |
| `POST` | `/api/v1/qr-scan` | Phân tích liên kết trích xuất từ mã QR |
| `WS` | `/ws/call/{call_id}` | Luồng WebSocket mô phỏng cuộc gọi & đối thoại 2 chiều |
| `WS` | `/ws/call/live` | Luồng WebSocket nhận diện giọng nói trực tiếp từ Micro (STT) |
| `WS` | `/ws/privacy-demo` | Luồng minh họa vector bảo mật vi phân cục bộ |

---

## 📁 Cấu Trúc Mã Nguồn Nộp Bài

```text
├── deploy_server.py          # Máy chủ FastAPI hợp nhất (/api/*, /ws/*, /hub/*, SPA /)
├── Dockerfile                # Multi-stage Docker build (Node 20 + Python 3.11)
├── requirements.txt          # Danh sách thư viện Python cần thiết
├── sentinel_edge/            # Lõi xử lý NLP Tiếng Việt, trích xuất đặc trưng & ε-LDP
├── models/                   # Trọng số mô hình đã huấn luyện
├── hub/ & federated/         # Máy chủ điều phối học liên kết (/hub)
├── demo/backend/             # FastAPI backend, 20 kịch bản & WebSocket 2 chiều
├── demo/frontend/            # Mã nguồn giao diện React + TypeScript + Tailwind CSS
└── static/                   # Bản build React sẵn sàng chạy bằng Python
```

---

## 📄 Giấy Phép

Phát hành theo giấy phép [MIT License](LICENSE).
