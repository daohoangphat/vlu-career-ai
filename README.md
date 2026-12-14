# Năng Lực Nghề · VLU CareerAI (Trường Đại học Văn Lang)

Hệ thống web gợi ý vị trí việc làm ứng dụng Trí tuệ nhân tạo (**e5 Embedding**, **Hybrid RAG BM25 + e5** và **Google Gemini**) dựa trên hồ sơ năng lực học tập của sinh viên — xây dựng theo nội dung **Đồ án Tốt nghiệp Ngành Hệ thống thông tin (K29HTTT), Khoa Công nghệ Thông tin, Trường Đại học Văn Lang**.

## Kiến trúc hệ thống (3 thành phần)
1. **Web Frontend (`index.html`, `src/`)**: JavaScript thuần (ES Modules, không cần bước build), gồm bộ tính điểm xác định (`src/engine/scoring.js`), tầng phân mảnh & truy xuất lai RAG (`src/rag/chunker.js`, `vector_store.js`, `e5_client.js`, `career_chatbot.js`, `xai_explainer.js`, `clo_mapper.js`) và giao diện 3 vai trò (Sinh viên / Chuyên gia / Quản trị viên).
2. **PowerShell Web & API Server (`server.ps1`, cổng `8080`)**: phục vụ file tĩnh, lưu trữ bền vững `database/vlu_career_db.json` qua `/api/state`, tự tách/ghép khóa Gemini ra file riêng `database/secret.local.json` (bị `.gitignore`), đồng bộ 8 tập CSV trong `src/data/csv/` (gồm `rag_chunks.csv`) và gửi thông báo `/reindex` tới service e5.
3. **Python e5 Embedding Service (`ai_service/e5_service.py`, cổng `8090`)**: FastAPI + uvicorn chạy cục bộ mô hình `intfloat/multilingual-e5-large-instruct` (1024 chiều, có thể đổi sang `intfloat/multilingual-e5-small` trong `ai_service/config.json` cho máy cấu hình yếu), cache vector theo mã băm nội dung tại `ai_service/cache/chunk_vectors.npz` và `skill_vectors.npz`.

> **Dự phòng an toàn:** Nếu service e5 chưa bật hoặc máy không cài Python, web vẫn chạy bình thường và tự động quay về truy xuất **BM25** (chatbot ghi rõ `"Truy xuất: BM25 (e5 chưa bật)"`).

## Cách cài đặt & chạy

### 1. Cài đặt Service e5 (chỉ cần chạy 1 lần trên máy mới)
1. Đảm bảo máy đã cài Python 3.11 / 3.12 / 3.14 (tránh 3.13 nếu bị lỗi môi trường).
2. Nhấp đúp **`ai_service\cai_dat_e5.bat`** để tạo môi trường ảo `ai_service\.venv`, cài đặt `torch` bản CPU + thư viện trong `ai_service\requirements.txt`, và tải trước mô hình e5 về thư mục cache (`~1,1 GB`, chỉ tải lần đầu).
   - *Lưu ý:* Nếu máy đã có sẵn biến môi trường `HF_HOME`, script sẽ dùng thư mục cache đó; ngược lại mặc định dùng `ai_service\hf_cache`.

### 2. Khởi chạy toàn bộ hệ thống (Web + Service e5)
1. Nhấp đúp **`start.bat`**: tự động mở thêm cửa sổ chạy `ai_service\chay_e5.bat` (cổng `8090`) và khởi động `server.ps1` (cổng `8080`).
2. Truy cập **`http://localhost:8080`** trên trình duyệt.
3. Kiểm tra service e5: mở **`http://localhost:8090/health`** hoặc vào **Admin → Cấu hình AI** xem trạng thái `Service e5: đang chạy` và số mảnh đã lập chỉ mục.

### 3. Chạy riêng Web (không cần Python / không bật e5)
```powershell
powershell -ExecutionPolicy Bypass -File server.ps1 -Port 8080
```

## Tài khoản Demo (Mật khẩu: `123`)
- **Sinh viên (hồ sơ giả lập K29HTTT/K30HTTT & đa ngành)**:
  - `SV101` (`sv101@vanlanguni.vn`) — Thế mạnh **Lập trình viên Web / Fullstack**
  - `SV102` (`sv102@vanlanguni.vn`) — Thế mạnh **Chuyên viên Phân tích Dữ liệu (Data Analyst / BI)**
  - `SV103` (`sv103@vanlanguni.vn`) — Thế mạnh **IT Business Analyst**
  - `SV104` (`sv104@vanlanguni.vn`) — Thế mạnh **Kỹ sư Phần mềm (Software Engineer)**
  - `SV105` (`sv105@vanlanguni.vn`) — Sinh viên năm 2 cần bổ sung nền tảng
- **Chuyên gia (Giảng viên kiểm duyệt)**: `mi.ndq@vlu.edu.vn`
- **Quản trị viên (Admin)**: `admin.cntt@vlu.edu.vn`

## Đầy đủ 5 Mục tiêu Đề tài (MT1 – MT5)
- **MT1 (Ánh xạ CLO & JD sang khung chuẩn ESCO / IS2020 / O*NET 31.0)**: Khung năng lực thật theo mã gốc quốc tế (ESCO, O*NET 31.0, IS2020) và đề cương học phần ngành HTTT + đa ngành; **397 tin tuyển dụng thật** (chỉ ngành HTTT, nguồn TopDev & VietJobs; các ngành khác lấy yêu cầu từ khung chuẩn ESCO/O*NET do chưa có dữ liệu JD); quy trình kiểm duyệt Human-in-the-loop (Chấp nhận / Sửa / Từ chối / Thêm mới).
- **MT2 (Hồ sơ năng lực truy vết từ bảng điểm)**: Hỗ trợ kéo thả bảng điểm PDF (đọc text layer, PDF stream, Gemini Vision OCR hoặc Tesseract.js cục bộ), ẩn danh PII, chỉnh sửa xác nhận và truy vết ngược từng kỹ năng tới học phần & mã CLO.
- **MT3 (Điểm mạnh, Khoảng trống & Lộ trình học)**: Đối chiếu thanh năng lực với vạch yêu cầu nghề, lập lộ trình theo học kỳ (kèm học phần tự chọn VLU & tài nguyên giảng viên duyệt), cập nhật trạng thái học để thấy độ phù hợp tăng trực tiếp.
- **MT4 (Gợi ý việc làm bằng Công thức Trọng số Xác định)**: Điểm phù hợp do `src/engine/scoring.js` tính 100% xác định (AI không tự chấm điểm), quản trị viên có thể tùy chỉnh trọng số Essential/Optional/Bloom và ngưỡng cosine `e5Threshold`.
- **MT5 (Giải thích XAI & Chatbot RAG Hybrid có trích dẫn)**: Kết hợp truy xuất lai **BM25 + e5 (Reciprocal Rank Fusion)**; mọi nhận định đều kèm thẻ trích dẫn `[CLO:...]`, `[KSA:...]`, `[JD:...]` bấm để mở Bảng đối chiếu bằng chứng gốc; hỗ trợ chạy hoàn toàn cục bộ hoặc gắn Google Gemini API Key trong phần **Admin → Cấu hình AI** (khóa được lưu tách biệt tại `database/secret.local.json`, không đưa lên Git).
