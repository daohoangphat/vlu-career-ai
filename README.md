# NăngLực Nghề · VLU CareerAI (Trường Đại học Văn Lang)

Hệ thống web gợi ý vị trí việc làm ứng dụng Trí tuệ nhân tạo (LLM & RAG) dựa trên hồ sơ năng lực học tập của sinh viên — xây dựng theo nội dung **Đồ án Tốt nghiệp Ngành Hệ thống thông tin (K29HTTT), Khoa Công nghệ Thông tin, Trường Đại học Văn Lang**.

## Cách chạy nhanh (Không cần cài đặt Node/Python)
1. Nhấp đúp file **`start.bat`** (hoặc chạy `powershell -ExecutionPolicy Bypass -File server.ps1 -Port 8080`).
2. Truy cập **`http://localhost:8080`** trên trình duyệt.

## Tài khoản Demo (Mật khẩu: `123`)
- **Sinh viên (5 hồ sơ giả lập K29HTTT/K30HTTT)**:
  - `SV101` (`sv101@vanlanguni.vn`) — Thế mạnh **Lập trình viên Web / Fullstack**
  - `SV102` (`sv102@vanlanguni.vn`) — Thế mạnh **Chuyên viên Phân tích Dữ liệu (Data Analyst / BI)**
  - `SV103` (`sv103@vanlanguni.vn`) — Thế mạnh **IT Business Analyst**
  - `SV104` (`sv104@vanlanguni.vn`) — Thế mạnh **Kỹ sư Phần mềm (Software Engineer)**
  - `SV105` (`sv105@vanlanguni.vn`) — Sinh viên năm 2 cần bổ sung nền tảng
- **Chuyên gia (Giảng viên kiểm duyệt)**: `mi.ndq@vlu.edu.vn`
- **Quản trị viên (Admin)**: `admin.cntt@vlu.edu.vn`

## Đầy đủ 5 Mục tiêu Đề tài (MT1 – MT5)
- **MT1 (Ánh xạ CLO & JD sang khung chuẩn ESCO / IS2020 / O*NET)**: 12 đề cương học phần thật ngành HTTT (60 CLO kèm mức Bloom), 8 nhóm nghề IT (397 tin tuyển dụng VietJobs & TopDev), quy trình kiểm duyệt Human-in-the-loop (Chấp nhận / Sửa / Từ chối / Thêm mới).
- **MT2 (Hồ sơ năng lực truy vết từ bảng điểm)**: Hỗ trợ kéo thả file CSV thật (có file mẫu `sample_data/VLU_BangDiem_Mau_SV101.csv`), mô phỏng hoặc gọi Gemini Multimodal đọc ảnh chụp bảng điểm, chỉnh sửa xác nhận và truy vết ngược từng kỹ năng tới học phần & mã CLO.
- **MT3 (Điểm mạnh, Khoảng trống & Lộ trình học)**: Đối chiếu thanh năng lực với vạch cam yêu cầu nghề, lập lộ trình theo học kỳ (kèm học phần tự chọn VLU & tài nguyên giảng viên duyệt), cập nhật trạng thái học để thấy độ phù hợp tăng trực tiếp.
- **MT4 (Gợi ý việc làm bằng Công thức Trọng số Xác định)**: Điểm phù hợp do `src/engine/scoring.js` tính 100% xác định (AI không tự chấm điểm), quản trị viên có thể tùy chỉnh trọng số Essential/Optional/Bloom.
- **MT5 (Giải thích XAI & Chatbot RAG có trích dẫn)**: Mọi nhận định đều kèm thẻ trích dẫn `[CLO:...]`, `[KSA:...]`, `[JD:...]` bấm để mở Bảng đối chiếu bằng chứng gốc; hỗ trợ chạy tức thì hoàn toàn cục bộ hoặc gắn Gemini API Key / Groq Fallback trong phần **Admin → Cấu hình AI**.
