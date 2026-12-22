# SYSTEM OVERVIEW — Hệ thống Năng Lực Nghề (`vlu-career-ai`)

> **Tên hệ thống:** Hệ thống Năng Lực Nghề — Định hướng Việc làm dựa trên hồ sơ năng lực học tập của sinh viên (Trường Đại học Văn Lang — VLU)  
> **Cập nhật đối chiếu mã nguồn:** 21/12/2026  
> **Quy mô dữ liệu hiện hành:** `64` ngành đào tạo (`9` khối ngành · `25` khoa VLU) · `42` học phần (`174` CLO) · `1.132` kỹ năng chuẩn quốc tế (`823` ESCO · `189` IS2020 · `120` O*NET · `59` nhóm kỹ năng) · `339` cặp kỹ năng tương đương · `224` vị trí việc làm (`608` JD thật, `235` mẫu bằng chứng JD) · `31` tài nguyên học tập · `1.997` mảnh RAG · `136` tài khoản (`71` Sinh viên · `64` Giảng viên Chủ nhiệm · `1` Admin).

---

## 1. Tổng quan Hệ thống & Công nghệ Sử dụng

**Năng Lực Nghề (`vlu-career-ai`)** là nền tảng web hướng nghiệp ứng dụng AI theo nguyên tắc **chấm điểm xác định (Deterministic Weighted Scoring) kết hợp Trí tuệ nhân tạo giải thích được (Explainable AI — XAI) và Thẩm định chuyên gia (Human-in-the-Loop — HITL)**.  
Toàn bộ điểm năng lực, tỷ lệ phù hợp nghề nghiệp (`Fit%`) và khoảng trống kỹ năng đều được tính toán xác định từ mã nguồn; mô hình ngôn ngữ lớn (LLM) chỉ đóng vai trò diễn giải ngôn ngữ tự nhiên, tư vấn đồng hành và hỗ trợ trích xuất dữ liệu có trích dẫn nguồn kiểm chứng (`[CLO:...]`, `[KSA:...]`, `[JD:...]`).

```mermaid
flowchart LR
  subgraph Client["Tầng Trình duyệt — SPA (Vanilla JS ES6)"]
    UI["Giao diện 3 Vai trò\n(Sinh viên · Giảng viên · Admin)"]
    OCR["Đường ống PDF & OCR 4 tầng\n(PDF.js · FlateDecode · Gemini Vision · Tesseract WASM)"]
    SCORE["Lõi Chấm điểm Xác định\n(scoring.js + equivalence.js)"]
    RAG["Hybrid RAG Client\n(BM25 + RRF + Memory + XAI)"]
  end

  subgraph WebSrv["Web Server & Reverse Proxy — server.ps1 (Cổng 8080)"]
    STATIC["Phục vụ SPA & Static Assets"]
    STATE["API /api/state\n(Tách/Ghép secret.local.json + Sync 9 CSV nền)"]
    PROXY["Reverse Proxy Đa luồng (16 threads)\n/api/e5/* → 127.0.0.1:8090/*"]
  end

  subgraph AISrv["AI Microservice — ai_service/e5_service.py (Cổng 8090)"]
    E5["FastAPI + Uvicorn\nmultilingual-e5-large-instruct (1024-dim)"]
    NPZ["Vector Index Cache (.npz)\n1.997 chunks · 1.132 skills"]
  end

  subgraph Storage["Lưu trữ & Dữ liệu"]
    DB["database/vlu_career_db.json"]
    SEC["database/secret.local.json\n(.gitignore)"]
    CSVS["src/data/csv/*.csv (9 tệp chuẩn)"]
  end

  GEMINI["Google Gemini API\n(gemini-3.5-flash-lite)"]

  UI --> OCR --> SCORE --> RAG
  UI <--> STATIC
  UI <--> STATE
  RAG <--> PROXY
  PROXY <--> E5
  E5 <--> NPZ
  E5 <--> CSVS
  STATE <--> DB
  STATE <--> SEC
  STATE -. "RunspacePool nền" .-> CSVS
  STATE -. "POST /reindex?wait=0" .-> E5
  RAG <--> GEMINI
  OCR -. "PDF dạng ảnh" .-> GEMINI
```

### Bảng tổng hợp Công nghệ theo 4 Lớp

| Lớp kiến trúc | Công nghệ / Thư viện thực tế | Vai trò trong hệ thống |
|---|---|---|
| **Frontend (SPA)** | **HTML5, CSS3 (Custom Properties Dark/Light), Vanilla JavaScript (ES6 Modules)**, SVG thuần (`charts.js`), Google Fonts (`Be Vietnam Pro`, `JetBrains Mono`) | Ứng dụng trang đơn (SPA) không cần bước build/bundler; phân quyền 3 không gian làm việc, biểu đồ Radar 6 miền SVG, Drawer/Modal truy vết bằng chứng XAI, in/xuất PDF hồ sơ. |
| **Xử lý PDF, CV & OCR (Client-side)** | **PDF.js v3.11.174**, **DecompressionStream (`FlateDecode`)**, **HTML5 Canvas 2D (2-Pass Morphological Line Removal)**, **Tesseract.js v5 (WebAssembly `vie+eng`)**, **Levenshtein Fuzzy Parser** | Đọc bảng điểm PDF văn bản lẫn PDF dạng ảnh xuất từ Cổng đào tạo VLU (`online.vlu.edu.vn/Home/Marks`), tự ẩn danh PII, xóa đường kẻ bảng và khôi phục 100% môn học (đã có điểm, đang học, MT, VT). |
| **Backend Web & Reverse Proxy** | **Windows PowerShell 5.1 (`System.Net.HttpListener`)** trên cổng `8080` (`server.ps1`), đa luồng `RunspacePool(1..16)` cho proxy và `RunspacePool(1..1)` đồng bộ CSV nền | Phục vụ file tĩnh + SPA fallback; cung cấp API lưu/tải trạng thái `/api/state`; tách/ghép API Key an toàn ra `secret.local.json`; gộp Web + E5 chung 1 cổng `8080` qua `/api/e5/*` (tương thích `ngrok` / HTTPS / LAN, tránh lỗi Mixed Content). |
| **AI Microservice & Embedding (RAG)** | **Python 3.12 + FastAPI `0.163.1` + Uvicorn `0.54.0`**, **Sentence-Transformers `6.2.0`**, **PyTorch (CPU)**, **NumPy `2.5.4`**, mô hình **`intfloat/multilingual-e5-large-instruct`** (`1024` chiều) | Nạp mô hình E5 một lần vào RAM, lập chỉ mục vector bằng tệp nén `.npz` có mã băm nội dung SHA-1 (chỉ mã hóa lại mảnh mới/đổi); tìm kiếm ngữ nghĩa `/search`, gợi ý ánh xạ CLO/JD và tái lập bảng kỹ năng tương đương. |
| **Hybrid Retrieval & LLM** | **Hybrid RAG (`BM25 + IDF` phía client + `E5 Cosine` phía server) hợp nhất bằng Reciprocal Rank Fusion (`RRF, k=60`)**; **Google Gemini REST API** (mặc định **`gemini-3.5-flash-lite`**) + **Local Deterministic RAG Engine** dự phòng | Chống ảo giác số liệu khi diễn giải XAI, hội thoại đa lượt có Trí nhớ dài hạn sinh viên (`memory.js`), bóc tách JD đa ngành và OCR bảng điểm ảnh; tự động quay về bộ máy cục bộ khi mất mạng hoặc hết hạn mức API. |
| **Database & Tri thức chuẩn hóa** | **JSON Relational Store** (`database/vlu_career_db.json`) + **Browser `LocalStorage`** (cache + phiên đăng nhập) + **9 tệp CSV chuẩn RFC-4180 (UTF-8 BOM)** trong `src/data/csv/` | Lưu bền vững toàn bộ người dùng, ngành, học phần/CLO, kỹ năng, JD, ánh xạ HITL, tài nguyên, lịch sử chat, phản hồi và trí nhớ đồng hành; đồng bộ tự động ra 9 file CSV để phục vụ E5 indexing, mở trên Excel và minh bạch dữ liệu nghiên cứu. |

---

## 2. Cây Thư mục Chính & Vai trò Từng File Quan trọng

*(Đã bỏ qua các thư mục sinh tự động/môi trường `.git/`, `ai_service/.venv/`, `ai_service/hf_cache/`, `ai_service/cache/`, `ai_service/khung/cache/`, `__pycache__/` và không đọc nội dung khóa bí mật trong `database/secret.local.json`.)*

```text
vlu-career-ai/
├── index.html                           # Trang vỏ SPA, nạp font, PDF.js, theme sớm & src/app.js
├── start.bat                            # Script khởi chạy 1 click: mở e5_service (8090) + server.ps1 (8080)
├── server.ps1                           # HTTP Server (8080), API /api/state, Reverse Proxy /api/e5/* & Sync 9 CSV nền
├── SYSTEM_OVERVIEW.md                   # Tài liệu tổng quan kiến trúc & kỹ thuật hệ thống (tệp này)
├── README.md                            # Hướng dẫn cài đặt và vận hành nhanh
├── .gitignore                           # Loại trừ secret.local.json, .venv, hf_cache, cache
│
├── database/
│   ├── vlu_career_db.json               # CSDL chính (JSON Relational Store, ~2.37 MB, đã tách API key)
│   ├── secret.local.json                # Lưu riêng Google Gemini API Key (bị .gitignore, không commit)
│   └── crawled_market_jds.json          # Kho lưu trữ 210 JD thị trường thật đã cào (VietnamWorks & TopDev)
│
├── sample_data/
│   └── VLU_BangDiem_Mau_SV101.csv       # Bảng điểm mẫu dạng CSV đối chiếu kiểm thử
│
├── ai_service/                          # Microservice Embedding E5 & Các script xử lý tri thức ngoại tuyến
│   ├── e5_service.py                    # FastAPI server cổng 8090: /health, /embed, /search, /reindex, /suggest_*, /rebuild_equivalences
│   ├── config.json                      # Cấu hình model E5, batch_size, chỉ dẫn Instruct và tham số bảng tương đương
│   ├── requirements.txt                 # Danh sách gói Python (fastapi, uvicorn, sentence-transformers, numpy, openpyxl)
│   ├── cai_dat_e5.bat                   # Cài đặt môi trường .venv, PyTorch bản CPU & các thư viện Python
│   ├── chay_e5.bat                      # Khởi chạy/khởi động lại e5_service.py trên cổng 8090
│   ├── crawl_market_jobs.py             # Thu thập ~210 vị trí & JD thật từ VietnamWorks API + TopDev và map kỹ năng qua E5
│   ├── nap_clo_tu_excel.py              # Script nạp học phần & CLO ngành HTTT từ tệp Excel đề cương
│   └── khung/                           # Đường ống xây dựng khung năng lực chuẩn quốc tế (ESCO + O*NET 31.0 + IS2020)
│       ├── nap_khung.py                 # Nạp và hợp nhất 1.132 kỹ năng chuẩn gốc (giữ URI & mã gốc)
│       ├── xep_nhom.py                  # Gom 1.132 kỹ năng thật vào 59 nhóm hiển thị bằng E5 embedding
│       ├── anh_xa_clo_that.mjs          # Tạo bản nháp ánh xạ CLO → kỹ năng thật
│       ├── anh_xa_jd_v2.py              # Ánh xạ câu yêu cầu từ 397 JD HTTT gốc bằng E5 + Gemini kiểm định
│       ├── tinh_yeu_cau_nghe.py         # Tổng hợp requiredSkills chuẩn hóa cho các nhóm vị trí nghề
│       ├── tao_bang_tuong_duong.py      # Sinh bảng kỹ năng tương đương (S → T) có Gemini kiểm định nghiêm khắc
│       ├── dich_mota_kynang.py          # Việt hóa 100% mô tả kỹ năng chuẩn (giữ nguyên bản tiếng Anh descriptionEn)
│       ├── ghi_khung_vao_db.py          # Ghi khung kỹ năng/nhóm/CSV vào database/vlu_career_db.json
│       ├── ghi_tuong_duong_v2_vao_db.py # Ghi bảng kỹ năng tương đương & jobRoles v2 vào DB
│       ├── so_sanh_v2.mjs               # Kịch bản thực nghiệm so sánh độ chính xác trước/sau quy đổi tương đương
│       ├── NGUON_DU_LIEU.md             # Tài liệu mô tả nguồn gốc dữ liệu khung năng lực chuẩn
│       └── out/                         # Các sản phẩm trung gian & báo cáo thực nghiệm (JSON/CSV/Markdown)
│
└── src/                                 # Toàn bộ mã nguồn Frontend SPA (ES6 Modules)
    ├── app.js                           # Bộ điều phối trung tâm: SPA Router, Reactive Render, Event Binding, Modals, Esc handler
    ├── assets/vlu-logo.webp             # Biểu trưng Trường Đại học Văn Lang
    ├── styles/main.css                  # Hệ thống thiết kế CSS (Dark/Light tokens, Responsive Desktop/Mobile, Print CSS)
    │
    ├── components/
    │   ├── layout.js                    # Sidebar phân nhóm 3 vai trò, Topbar, Footer, Markdown/Citation Renderer, Evidence Drawer, Modal, Toast
    │   └── charts.js                    # Biểu đồ Radar 6 miền năng lực SVG thuần & thanh đối chiếu yêu cầu nghề
    │
    ├── pages/
    │   ├── login.js                     # Màn hình Đăng nhập, Tạo tài khoản đa ngành & danh sách tài khoản trải nghiệm (64 GVCN · 71 SV)
    │   ├── student.js                   # 8 màn hình Sinh viên (Bảng điểm PDF, Tổng quan, Hồ sơ, Gợi ý nghề & Chi tiết JD, Lộ trình, Chatbot, Đánh giá, Tài khoản)
    │   ├── expert.js                    # 6 màn hình Giảng viên Chủ nhiệm theo phạm vi ngành (Tổng quan, Duyệt CLO, Duyệt JD, Kỹ năng tương đương, Tài nguyên, Phản hồi)
    │   └── admin.js                     # 6 màn hình Quản trị viên (Tổng quan, Thống kê CTĐT, Phản hồi, Kho dữ liệu & Nạp JD, Cấu hình Hệ thống AI, Người dùng)
    │
    ├── engine/                          # Lõi nghiệp vụ & trạng thái
    │   ├── store.js                     # Quản lý State, LocalStorage, đồng bộ /api/state, xác thực RBAC, auto-migration & xuất CSV
    │   ├── scoring.js                   # Lõi tính điểm xác định: GPA VLU, Hồ sơ năng lực (Bloom + α=0.25), Fit% (Essential/Optional), Lộ trình, Thống kê CTĐT
    │   ├── equivalence.js               # Quy đổi kỹ năng tương đương 1 bước (S → T, không dây chuyền, không hạ điểm gốc)
    │   ├── parser.js                    # Điều phối đọc Bảng điểm PDF 4 tầng (PDF.js → FlateDecode → Gemini Vision → Tesseract WASM)
    │   ├── memory.js                    # Trí nhớ dài hạn sinh viên (ẩn danh PII), theo dõi tiến bộ qua nhiều bảng điểm & tiến độ lộ trình
    │   ├── rag.js                       # Facade xuất tập trung các hàm RAG, E5, XAI, Chatbot và Gemini Client
    │   └── jd_mapper.js                 # Facade xuất các hàm trích xuất & ánh xạ JD từ nlp/semantic_mapper.js
    │
    ├── rag/                             # Đường ống Retrieval-Augmented Generation & XAI
    │   ├── chunker.js                   # Phân mảnh tri thức 3 chiến lược (Atomic CLO, Entity KSA, Recursive Sliding-Window JD 220/45)
    │   ├── vector_store.js              # Lập chỉ mục Evidence Registry, BM25 + IDF cục bộ & Truy xuất lai Hybrid BM25 + E5 bằng RRF
    │   ├── e5_client.js                 # HTTP client gọi /api/e5/* (fallback 127.0.0.1:8090), cache /health & timeout bảo vệ
    │   ├── career_chatbot.js            # Cố vấn AI đa lượt (Gemini + Hybrid RAG + Trí nhớ dài hạn) & Local Deterministic Router dự phòng
    │   ├── xai_explainer.js             # Diễn giải XAI 3 tầng (Phù hợp / Chưa phù hợp / Căn cứ) kèm bằng chứng Hybrid RAG
    │   └── clo_mapper.js                # Đề xuất ánh xạ hàng loạt CLO chưa gắn kỹ năng bằng E5 Top-8 + Gemini lọc/xếp mức
    │
    ├── llm/                             # Tầng kết nối Mô hình Ngôn ngữ Lớn duy nhất (Google Gemini)
    │   ├── gemini_client.js             # Quản lý gọi Gemini REST API (tương thích key AQ. & AIza...), timeout, retry 503, nhớ model/endpoint lỗi
    │   └── prompts.js                   # Toàn bộ System Prompt, XAI Prompt, Chatbot Companion Prompt, Vision OCR Prompt & JD/CLO Extraction Prompts
    │
    ├── ocr/                             # Tầng Thị giác máy tính & Đọc PDF
    │   ├── pdf_stream_reader.js         # Đọc lớp chữ PDF.js theo tọa độ Y-X, giải nén FlateDecode ngoại tuyến & tạo PDF 1.4 mẫu
    │   ├── image_preprocessing.js       # Dựng ảnh trang PDF độ phân giải cao (scale 2.35) & xóa đường kẻ bảng hình thái học 2 chiều
    │   ├── gemini_vision_ocr.js         # Nhận diện bảng điểm ảnh song song từng trang bằng Google Gemini Multimodal Vision
    │   └── tesseract_engine.js          # Tesseract.js v5 WebAssembly (vie+eng) & khôi phục dòng bảng điểm VLU theo tọa độ bbox (X, Y)
    │
    ├── nlp/                             # Tầng Xử lý Ngôn ngữ Tự nhiên
    │   ├── transcript_parser.js         # Lọc PII, chuẩn hóa/chữa lỗi OCR mã học phần VLU, khớp mờ Levenshtein & đọc đủ trạng thái MT/VT/Đang học
    │   └── semantic_mapper.js           # Trích xuất yêu cầu kỹ năng từ JD (E5 + Gemini + Lexical), suy luận kỹ năng từ tên môn & đối chiếu tập sinh viên
    │
    └── data/                            # Dữ liệu khởi tạo (seed), cấu hình RAG & 9 tệp CSV chuẩn
        ├── csv/                         # 9 tệp CSV UTF-8 BOM được server.ps1 tự động đồng bộ từ vlu_career_db.json
        ├── csv_loader.js                # Bộ đọc & xuất CSV chuẩn RFC-4180 (hỗ trợ tiếng Việt, xuống dòng, dấu ngoặc kép)
        ├── rag_knowledge_config.js      # Siêu tham số Chunking, BM25, Regex ẩn danh PII & từ khóa ý định nghề
        ├── vlu_transcript_dict.js       # Từ điển ánh xạ mã môn VLU, quy đổi điểm chữ, quy tắc suy luận kỹ năng & hồ sơ bảng điểm mẫu
        ├── majors.js, curriculum.js, skills.js, jobs.js, resources.js, users.js, multi_major_seed.js  # Dữ liệu khởi tạo đa ngành
```

---

## 3. Danh sách Toàn bộ Chức năng Đã Hoàn thiện theo Từng Vai trò

### A. Chung & Xác thực / Giao diện (`login.js`, `layout.js`, `main.css`)
- **Đăng nhập & Tạo tài khoản đa vai trò:** Hỗ trợ đăng nhập email/mật khẩu, đăng ký tài khoản mới cho cả 3 vai trò (`Sinh viên`, `Giảng viên`, `Quản trị viên` — tự động ẩn ô chọn ngành khi đăng ký Admin).
- **Trải nghiệm nhanh theo phân quyền:** Danh sách mở rộng **64 Giảng viên Chủ nhiệm** theo đúng 64 ngành VLU và **71 hồ sơ Sinh viên** (hiển thị tên ngành hoặc trạng thái *Chưa nộp bảng điểm PDF*).
- **Chế độ Sáng / Tối (Light / Dark Mode) & Responsive:** Lưu tự động vào `localStorage`, hiển thị chuẩn trên cả Desktop (`1440×900`) và Mobile (`390×844`, thanh ngăn kéo điều hướng, không tràn ngang).
- **Ngăn kéo Đối chiếu Bằng chứng XAI (`Evidence Drawer`):** Mọi thẻ `[CLO:...]`, `[KSA:...]`, `[JD:...]` trong toàn hệ thống đều bấm mở được nguồn văn bản gốc + đường dẫn URI/URL chuẩn quốc tế, đóng nhanh bằng phím `Esc`.

### B. Vai trò Sinh viên (`src/pages/student.js` — 8 màn hình theo hành trình 3 bước)
1. **Bước 1 · Bảng điểm PDF (`student/transcript`):**
   - Kéo thả/chọn file PDF bảng điểm (hỗ trợ cả PDF văn bản lẫn PDF ảnh xuất từ `online.vlu.edu.vn/Home/Marks`), tự động ẩn danh PII.
   - Hiển thị đầy đủ 100% môn học (đã có điểm, đang học, Miễn trừ `MT`, Vắng thi `VT`, môn điều kiện Thể chất/GDQP `*`), cho phép sửa trực tiếp Mã HP, Tên môn, Tín chỉ, Điểm hoặc thêm/xóa dòng trước khi bấm **Xác nhận & Phân tích năng lực**.
   - Cung cấp 4 tệp PDF bảng điểm mẫu đa ngành để kiểm thử nhanh và lưu lịch sử nhiều lần nộp bảng điểm (`transcriptHistory`).
   - **Cổng chặn bắt buộc (`PDF Required Gate`):** Tài khoản sinh viên mới chưa xác nhận bảng điểm PDF sẽ được hướng dẫn nộp bảng điểm trước khi mở khóa các màn hình phân tích.
2. **Bước 2 · Tổng quan năng lực (`student/overview`):**
   - 4 thẻ KPI bấm điều hướng trực tiếp (GPA tích lũy hệ 10 & hệ 4 chuẩn VLU, số học phần đối chiếu CLO, số kỹ năng tích lũy, Vị trí phù hợp #1).
   - **Biểu đồ Radar 6 miền năng lực** (so sánh Hồ sơ sinh viên với Chuẩn nghề mục tiêu, tự động đổi nhãn miền theo từng khối ngành).
   - Danh sách **Top 5 vị trí đề xuất hàng đầu**, khối **Điểm mạnh với nghề #1**, **Vị trí chưa phù hợp & Rào cản chính**, và **Top 6 kỹ năng nổi bật nhất**.
3. **Bước 2 · Hồ sơ năng lực (`student/profile`):**
   - Hiển thị năng lực theo **59 nhóm hiển thị** (điểm nhóm = trung bình top-3 kỹ năng thật trong nhóm), lọc theo khung chuẩn (`Tất cả`, `ESCO`, `IS2020`, `O*NET`), tìm kiếm theo tên/mã, bật/tắt nhóm chưa có điểm (`0/3`).
   - Bấm từng nhóm/kỹ năng để xem toàn bộ kỹ năng chuẩn quốc tế (tên tiếng Việt + tiếng Anh gốc, mô tả tiếng Việt, mã gốc, link URI ESCO/O*NET/IS2020) và **truy vết đầy đủ từng học phần + CLO + mức Bloom + công thức đóng góp**.
   - Nút **In / Xuất PDF Hồ sơ năng lực** (định dạng `@media print` sạch sẽ).
4. **Bước 2 · Gợi ý nghề & Đối chiếu JD (`student/jobs` & `student/job/:id`):**
   - Xếp hạng tuần tự `#1, #2, #3...`, lọc theo mức phù hợp (*Phù hợp cao*, *Tiềm năng*, *Chưa phù hợp*), phạm vi ngành (*Ngành của tôi*, *Toàn trường 224 vị trí*, hoặc chọn bất kỳ ngành nào trong 64 ngành VLU), cấp bậc (`Intern`/`Fresher`/`Junior`/`Senior`) và từ khóa.
   - **Chi tiết phân tích vị trí nghề (XAI 3 tầng):** Phân tách rõ *Lý do phù hợp (+% Fit)* và *Rào cản & Điểm thiếu (-% Fit)* kèm 3 tầng bằng chứng (Bảng điểm PDF, CLO VLU, JD thị trường có link gốc kiểm chứng) + nút **Tổng hợp diễn giải AI (Google Gemini + Hybrid RAG)**.
   - **Đối chiếu JD bất kỳ (Custom JD Matcher):** Sinh viên dán trực tiếp nội dung bất kỳ tin tuyển dụng thực tế nào → AI (`E5 + Google Gemini`) trích xuất kỹ năng yêu cầu và chấm `% Fit` cùng 2 cột *Đã đáp ứng (Đạt / Tiệm cận)* và *Còn thiếu / Chưa đạt ngưỡng* tức thì.
5. **Bước 3 · Lộ trình học tập (`student/roadmap`):**
   - Tự động sinh lộ trình tối đa **8 bước** chia theo 3 giai đoạn (*Học kỳ 1 ưu tiên cao*, *Học kỳ 2 chuyên sâu*, *Trước thực tập / dự án*) dựa trên trọng số thiếu hụt kỹ năng (`fitGainIfClosed`).
   - Mỗi bước gắn tài nguyên học tập uy tín + học phần tự chọn VLU tương ứng; cho phép cập nhật trạng thái (`Chưa làm` / `Đang học` / `Hoàn thành`) để tính lại tiến độ và `% Fit` dự kiến theo thời gian thực; có nút hỏi thẳng Cố vấn AI cho từng kỹ năng.
6. **Bước 3 · Cố vấn AI Hướng nghiệp (`student/chatbot`):**
   - Hội thoại đa lượt dùng **Hybrid BM25 + E5** + **Google Gemini** (tự động dự phòng Local Deterministic RAG khi gián đoạn).
   - **Trí nhớ Dài hạn & Đồng hành ngầm (`memory.js`):** Tự động trích xuất và ghi nhớ mục tiêu, sở thích, khó khăn qua từng phiên chat (đã ẩn danh PII), theo dõi đường cong thay đổi GPA/môn học qua nhiều lần nộp bảng điểm và tiến độ lộ trình học tập để tư vấn cá nhân hóa, gắn kết theo thời gian.
   - Hỗ trợ câu hỏi gợi ý thích ứng theo hồ sơ, render Markdown chuẩn (`<hr>`, `<code>`, danh sách, thẻ trích dẫn `[CLO]`/`[KSA]`/`[JD]` bấm mở được).
7. **Cá nhân · Đánh giá & Phản hồi (`student/feedback`):** Biểu mẫu chọn tính năng, chấm 1–5 sao, nhập góp ý và xem lịch sử đánh giá đã gửi (trạng thái *Đã gửi* / *Đã ghi nhận*).
8. **Cá nhân · Tài khoản sinh viên (`student/account`):** Cập nhật thông tin cá nhân, chọn lại ngành trong 64 ngành VLU, xem tóm tắt hồ sơ năng lực, cam kết ẩn danh PII và xuất PDF hồ sơ.

### C. Vai trò Giảng viên Chủ nhiệm — Thẩm định HITL (`src/pages/expert.js` — 6 màn hình, phân quyền chặt theo từng ngành)
- **Phân quyền nghiêm ngặt theo ngành (`getExpertScope`):** 64 Giảng viên Chủ nhiệm (ví dụ *ThS. Nguyễn Đắc Quỳnh Mi* phụ trách ngành Hệ thống Thông tin, *ThS. Trần Minh Khang* phụ trách Marketing) chỉ nhìn thấy và thẩm định học phần/CLO, ánh xạ JD, cặp kỹ năng tương đương, tài nguyên và phản hồi của đúng ngành mình phụ trách.
1. **Bảng điều khiển (`expert/overview`):** 4 thẻ KPI bấm điều hướng (CLO đã duyệt, CLO chờ duyệt, Độ chính xác AI Precision — hiển thị `—` khi chưa có mục thẩm định, Tài nguyên & điểm đánh giá SV) và bảng tiến độ từng học phần (bấm `Duyệt HP →` nhảy thẳng vào màn duyệt CLO đã lọc sẵn học phần đó).
2. **Duyệt CLO → Kỹ năng (`expert/clo`):** Trình duyệt từng CLO (Trước/Sau), lọc theo học phần, trạng thái (`Chờ duyệt`, `Đã duyệt`, `Từ chối`, `Chưa ánh xạ`, `Lỗi thời`), ngưỡng tin cậy thấp (`< 0.82`); thao tác **Chấp nhận**, **Hiệu chỉnh mức/kỹ năng**, **Từ chối**, **Thêm kỹ năng thủ công**, và **AI Đề xuất hàng loạt cho CLO chưa gắn kỹ năng** (`E5 Top-8 + Gemini`).
3. **Duyệt JD → Kỹ năng (`expert/jd`):** Hiển thị câu gốc bằng chứng trong JD, kỹ năng đề xuất + khung chuẩn (`ESCO`/`IS2020`/`O*NET`), cảnh báo nhiễu khi độ tin cậy `< 0.75`, thao tác **Chấp nhận** / **Loại nhiễu**.
4. **Kỹ năng tương đương (`expert/equivalences`):** Kiểm duyệt các cặp quy đổi `S → T` do `e5 + Gemini` sinh ra, lọc theo trạng thái (`Đang dùng` / `Đã loại bỏ`), vị trí nghề và từ khóa; **Loại bỏ** hoặc **Khôi phục** có hiệu lực ngay lên thuật toán chấm điểm.
5. **Tài nguyên & Học phần (`expert/resources`):** Quản lý thư viện khóa học & học phần gợi ý VLU gắn với kỹ năng/nhóm kỹ năng chuẩn; thêm mới hoặc xóa tài nguyên.
6. **Phản hồi sinh viên (`expert/feedback`):** Badge trên sidebar chỉ đếm phản hồi chưa ghi nhận; tách 2 tab **`Chưa ghi nhận`** và **`Đã ghi nhận`**, cho phép đánh dấu ghi nhận phản hồi.

### D. Vai trò Quản trị viên / Admin (`src/pages/admin.js` — 6 màn hình)
1. **Tổng quan hệ thống (`admin/overview`):** 4 thẻ KPI điều hướng nhanh (64 ngành / 9 khối ngành / 25 khoa, 1.132 kỹ năng chuẩn, 608 JD / 224 vị trí, Độ phủ CTĐT & số khoảng trống), giám sát **Kiến trúc 5 tầng** trực tuyến (trạng thái `E5 Hybrid Live` và `Gemini Live`), thanh tiến độ thẩm định HITL và thao tác nhanh.
2. **Thống kê CTĐT & Thị trường (`admin/analytics`):** Đối chiếu nhu cầu JD theo từng Khoa/Ngành hoặc Toàn trường (`64 ngành`), đồng bộ chỉ số **Khoảng trống cần chú ý** với Tổng quan, bảng nhóm kỹ năng có `<details>` mở rộng xem từng kỹ năng ESCO/O*NET/IS2020 + URI và nút **Xuất CSV**.
3. **Phản hồi sinh viên (`admin/feedback`):** Theo dõi toàn bộ phản hồi sinh viên toàn trường, tách tab `Chưa ghi nhận` / `Đã ghi nhận`, lọc theo mức sao và xác nhận ghi nhận.
4. **Kho dữ liệu & Nạp JD (`admin/data`):** 5 tab quản trị tập trung:
   - *Vị trí & JD (`224` vị trí / `608` JD):* Lọc theo ngành, nguồn (`VietnamWorks`, `TopDev`, `VietJobs`, `TopCV`), tìm kiếm, mở link JD gốc, và **Nạp JD mới + AI Mapping trực tiếp đối chiếu hồ sơ sinh viên**.
   - *Khoa & Ngành (`64` ngành):* Lọc theo 9 khối ngành, tìm kiếm, thêm ngành mới.
   - *Học phần & CLO (`42` HP / `174` CLO):* Xem danh mục học phần theo ngành, thêm học phần mới.
   - *Khung năng lực (`1.132` kỹ năng):* Lọc theo khung (`ESCO`/`IS2020`/`O*NET`), tìm kiếm, xem mô tả tiếng Việt + nhóm kỹ năng.
   - *CSDL (`JSON/CSV`):* Xem trực tiếp từng bảng trong `vlu_career_db.json`, Xuất/Nhập sao lưu toàn bộ JSON, tải từng file CSV chuẩn và Khôi phục dữ liệu gốc.
5. **Cấu hình Hệ thống AI & Trọng số (`admin/config`):**
   - **Tham số Chấm điểm Xác định:** 4 thanh trượt (`essentialWeight`, `optionalWeight`, `reinforcementFactor`, `e5Threshold`) + 2 công tắc (`onlyApprovedMappings` — Strict HITL, `anonymizeBeforeLLM`).
   - **Kết nối API Google Gemini (chỉ Admin có quyền):** Chuyển chế độ `Google Gemini` / `Local RAG`, nhập Gemini API Key (tự động tách lưu vào `secret.local.json`), chọn phiên bản model (mặc định `gemini-3.5-flash-lite`), nút **Kiểm tra kết nối API** đo độ trễ thực tế.
   - **Quản trị Service Embedding E5:** Kiểm tra `/health`, bấm **Index lại kho RAG** (`/reindex`) và **Cập nhật bảng kỹ năng tương đương** (`/rebuild_equivalences`).
6. **Người dùng & Vai trò (`admin/users`):** Quản lý toàn bộ `136` tài khoản (`71` SV · `64` GVCN · `1` Admin), lọc theo vai trò, tìm kiếm, tạo tài khoản mới, đổi mật khẩu, tạm khóa/mở khóa hoặc xóa tài khoản.

---

## 4. Danh sách API Endpoint & Luồng Hoạt động Chi tiết

### 4.1. Danh sách Toàn bộ API Endpoint Hiện có

#### A. Web Server & Reverse Proxy — `server.ps1` (`http://localhost:8080`)

| Method | Endpoint | Mô tả & Hành vi |
|---|---|---|
| `GET` | `/api/state` | Đọc `database/vlu_career_db.json`, tự động ghép `geminiApiKey` từ `database/secret.local.json` trước khi trả JSON cho trình duyệt (`{"exists":false}` nếu chưa có file DB). |
| `POST` | `/api/state[?skipCsv=1]` | Tách `geminiApiKey` ghi riêng vào `database/secret.local.json`, xóa `currentUserId`, lưu nguyên tử vào `database/vlu_career_db.json` và trả `200 OK` ngay lập tức. Nếu không có `skipCsv=1`, đẩy tác vụ đồng bộ **9 file CSV** + gọi `POST http://127.0.0.1:8090/reindex?wait=0` chạy trên `RunspacePool` nền. |
| `DELETE` | `/api/state` | Xóa tệp `database/vlu_career_db.json` (phục vụ chức năng khôi phục dữ liệu gốc). |
| `GET/POST/OPTIONS` | `/api/e5/*` | Reverse Proxy đa luồng (`RunspacePool 1..16`) chuyển tiếp đồng nguồn tới `http://127.0.0.1:8090/*` với timeout phân cấp (`/health`: 3s, `/search`: 20s, `/suggest_*`: 50s, `/reindex` & `/suggest_clo_skills_batch`: 190s, `/rebuild_equivalences`: 310s). Trả JSON `503 offline` an toàn nếu E5 tắt. |
| `GET` | `/*` | Phục vụ tệp tĩnh (`index.html`, `src/**`, `src/data/csv/*.csv`, `assets/**`) kèm bảo vệ chống path traversal và SPA fallback về `index.html`. |

#### B. AI Embedding Microservice — `ai_service/e5_service.py` (`http://127.0.0.1:8090`, truy cập qua `/api/e5/*`)

| Method | Endpoint | Payload / Query chính | Kết quả trả về |
|---|---|---|---|
| `GET` | `/health` | — | `{ ok, phase, error, model, dim, chunks, skills, indexing, last_reindex }` |
| `POST` | `/embed` | `{ texts: string[], kind: "query"\|"passage", task?: string }` | `{ vectors: float[][], dim: 1024 }` (chuẩn hóa L2 `normalize_embeddings=True`) |
| `POST` | `/search` | `{ query, top_k=8, collections?: ["CLO","KSA","JD"], major_id?, task? }` | Mảng `[{ chunk_id, citation_tag, collection, score }]` |
| `POST` | `/reindex` | `?wait=1` (đồng bộ) hoặc `?wait=0` (chạy nền) | Đồng bộ `rag_chunks.csv` & `skills_taxonomy.csv` vào `.npz` cache theo SHA-1, trả thống kê `encoded/reused/seconds` |
| `POST` | `/suggest_clo_skills` | `{ clo_text, course_name?, top_k=8, major_id?, task_key="clo_ksa" }` | Top-K kỹ năng gần nhất `[{ skill_id, name_vi, name_en, framework, score }]` |
| `POST` | `/suggest_clo_skills_batch` | `{ items: SuggestReq[] }` | `{ results: SkillHit[][] }` (encode theo lô cho trang Giảng viên) |
| `POST` | `/suggest_jd_skills` | `{ text, job_title?, top_k=6, major_id? }` | Top-K kỹ năng khớp câu yêu cầu JD dùng chỉ dẫn `jd_ksa` |
| `POST` | `/suggest_jd_skills_batch` | `{ items: JdSuggestReq[] }` | `{ results: SkillHit[][] }` (dùng trong Custom JD Matcher & Nạp JD) |
| `POST` | `/rebuild_equivalences` | `{ use_gemini: true }` | Tái tính toàn bộ bảng kỹ năng tương đương `S → T` bằng E5 (`cos ≥ 0.84`) + cache/Gemini kiểm định, xuất JSON/CSV và trả `{ ok, equivalences, stats }` |

#### C. External LLM API — Google Gemini (`src/llm/gemini_client.js`)
- **Primary Endpoint:** `POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={apiKey}` (mặc định `gemini-3.5-flash-lite`; tự động dò `/v1beta/models` nếu cần, retry 1 lần sau 1,2s khi gặp `503`, timeout 20s/lượt, tổng 30s).
- **Fallback Endpoint (chỉ khi key `AQ.` lỗi auth trên endpoint chính và chưa bị ghi nhớ `403 SERVICE_DISABLED`):** `POST https://aiplatform.googleapis.com/v1/publishers/google/models/{model}:generateContent?key={apiKey}`.

---

### 4.2. Luồng Hoạt động Chi tiết (End-to-End Pipeline)

```mermaid
sequenceDiagram
  autonumber
  actor SV as Sinh viên (SPA)
  participant OCR as PDF & OCR Pipeline (4 tầng)
  participant SCORE as Scoring + Equivalence Engine
  participant WEB as server.ps1 (:8080)
  participant E5 as e5_service.py (:8090)
  participant LLM as Google Gemini API

  SV->>OCR: 1. Tải lên Bảng điểm PDF (.pdf)
  OCR->>OCR: Kiểm tra %PDF- -> PDF.js text -> FlateDecode
  alt PDF dạng ảnh (VLU Portal)
    OCR->>OCR: Canvas scale 2.35 + xóa khung bảng hình thái học
    OCR->>LLM: Gemini Vision OCR song song từng trang (nếu có key)
    OCR->>OCR: Fallback/Gộp Tesseract.js WASM (vie+eng) + Levenshtein + Lọc PII
  end
  OCR-->>SV: Bảng môn học nháp (đủ môn có điểm, đang học, MT, VT)
  SV->>WEB: 2. Bấm "Xác nhận & Phân tích" -> POST /api/state
  WEB-->>SV: 200 OK (Lưu JSON + đồng bộ 9 CSV & reindex E5 chạy nền)

  SV->>SCORE: 3. Tính GPA VLU & Hồ sơ năng lực (0.0 - 3.0)
  SCORE->>SCORE: c(h,k) = (d/10) * m * w_Bloom -> Củng cố alpha=0.25
  SCORE->>SCORE: applyEquivalences(): quy đổi 1 bước S -> T (max S*factor)
  SCORE->>SCORE: computeJobRecommendations(): Fit% (Essential 1.5 / Optional 0.75)
  SCORE-->>SV: Radar 6 miền + Xếp hạng 224 nghề + Lộ trình 8 bước

  SV->>WEB: 4. Hỏi Cố vấn AI / Xem diễn giải XAI -> POST /api/e5/search
  WEB->>E5: Reverse Proxy /api/e5/search -> /search
  E5-->>WEB: Top-20 chunks + cosine score (multilingual-e5-large-instruct)
  WEB-->>SV: Hợp nhất RRF (BM25 Top-20 + E5 Top-20, k=60, cos >= 0.72) -> Top-8 bằng chứng

  SV->>LLM: 5. Gọi Google Gemini (System Prompt ẩn danh + Trí nhớ dài hạn + Top-8 bằng chứng)
  LLM-->>SV: Phản hồi tiếng Việt có mã trích dẫn [CLO:...], [KSA:...], [JD:...]
  SV->>WEB: Lưu chatHistory & cập nhật studentMemory ngầm (POST /api/state?skipCsv=1)
```

#### Chi tiết từng công đoạn xử lý cốt lõi

1. **Tải lên & Bóc tách Bảng điểm PDF (`src/engine/parser.js` + `src/ocr/*` + `src/nlp/transcript_parser.js`):**
   - **Tầng 1:** Đọc lớp chữ Unicode bằng `PDF.js`, nhóm token theo tọa độ `(Y, X)` thành từng dòng bảng.
   - **Tầng 2:** Nếu PDF.js thất bại, giải nén trực tiếp luồng nhị phân `/FlateDecode` bằng `DecompressionStream` và đọc toán tử `BT..ET (Tj/TJ)`.
   - **Tầng 3 (PDF ảnh):** Dựng ảnh từng trang (`scale = 2.35`), gửi ảnh JPEG song song lên **Google Gemini Multimodal Vision** yêu cầu trả JSON thuần toàn bộ môn học (bao gồm `graded`, `in_progress`, `exempt/MT`, `absent/VT`, `zero_credit`).
   - **Tầng 4 (Dự phòng cục bộ):** Tiền xử lý ảnh hình thái học 2 chiều xóa đường kẻ ngang/dọc khung bảng + lọc dấu tích màu, nhận diện bằng **Tesseract.js v5 WASM (`vie+eng`)**, khôi phục dòng bảng theo tọa độ bbox `(X, Y)`, chữa lỗi OCR mã học phần (`healVluCourseCode`) và khớp mờ khoảng cách Levenshtein.
   - **Ẩn danh hóa PII:** Mọi dòng khớp `PII_REDACTION_REGEX` (Họ tên, MSSV, Ngày sinh, CCCD, SĐT) đều bị loại bỏ trước khi lưu/gửi AI.

2. **Tính điểm Học vụ & Năng lực Xác định (`src/engine/scoring.js` & `src/engine/equivalence.js`):**
   - **GPA tích lũy chuẩn VLU:** Chỉ tính các môn đã có điểm đạt ≥ `4.0`, tín chỉ > `0` và không phải môn điều kiện `*` (Thể chất, GDQP); quy đổi hệ 4 theo công thức `min(4.0, điểm_10 × 0.4)`.
   - **Đóng góp 1 cặp `(Học phần h, Kỹ năng k)`** (thang `[0, 3.0]`):
     $$c_{h,k} = \frac{d_h}{10} \cdot m_{h,k} \cdot w_{\text{Bloom}}$$
     trong đó $d_h \in [4.0, 10]$ là điểm hệ 10, $m_{h,k} \in \{1, 2, 3\}$ là mức CLO, và $w_{\text{Bloom}} \in \{0.65\text{ (Nhớ)},\; 0.75\text{ (Hiểu)},\; 0.90\text{ (Vận dụng)},\; 1.00\text{ (Phân tích)},\; 1.04\text{ (Đánh giá)},\; 1.10\text{ (Sáng tạo)}\}$. Với môn chưa có đề cương CLO, bộ `inferContributionsFromCourseName` suy luận đóng góp an toàn từ tên môn học.
   - **Tổng hợp đa học phần (Hệ số củng cố $\alpha = 0.25$):**
     $$P_k = \min\!\left(3.0,\; c_{\max} + \alpha \sum_{j \ge 2} c_j\right)$$
   - **Cầu nối Kỹ năng Tương đương 1 bước (`applyEquivalences`):** Chụp lại điểm gốc $P^{(0)}$ để bảo đảm **chỉ nhảy 1 bước `S → T` (không dây chuyền)** và không bao giờ hạ điểm gốc:
     $$P_T = \max\!\left(P_T^{(0)},\; \min\!\left(3.0,\; \max_{(S \to T)} P_S^{(0)} \cdot f_{S \to T}\right)\right)$$
     với hệ số $f_{S \to T}$ tăng tuyến tính từ `0.6` (`cos = 0.84`) đến `1.0` (`cos ≥ 0.92`) trên `339` cặp đã được E5 + Gemini kiểm định (và Giảng viên có thể loại bỏ từng cặp).
   - **Tính tỷ lệ phù hợp nghề nghiệp (`Fit%`):**
     $$w_{j,k} = \frac{\text{prevalence}_{j,k}}{100} \times \begin{cases} 1.5 & \text{kỹ năng cốt lõi (essential)} \\ 0.75 & \text{kỹ năng bổ trợ (optional)} \end{cases}, \qquad a_{j,k} = \min\!\left(1,\; \frac{P_k}{R_{j,k}}\right), \qquad \text{Fit}\% = \frac{\sum w_{j,k}\, a_{j,k}}{\sum w_{j,k}} \times 100\%$$
     Phân loại kết luận: **Phù hợp cao** (`Fit ≥ 72%` & đạt ≥ `60%` kỹ năng cốt lõi), **Phù hợp một phần** (`Fit ≥ 52%` & ≥ `35%` cốt lõi), còn lại là **Chưa phù hợp hiện tại**.

3. **Phân mảnh & Truy xuất Lai Hybrid RAG (`chunker.js` + `vector_store.js` + `e5_service.py`):**
   - Toàn bộ tri thức được cắt thành **`1.997` mảnh** theo 3 chiến lược (`Atomic Proposition` cho CLO, `Taxonomy Entity Profile` cho KSA, `Recursive Sliding-Window 220 ký tự / overlap 45 ký tự` cho JD) và đồng bộ ra `rag_chunks.csv`.
   - Khi sinh viên hỏi Chatbot hoặc xem Diễn giải XAI: hệ thống chạy song song **BM25 + IDF cục bộ (Top 20)** (có nhân thưởng `1.2×` khi khớp Contextual Header) và **E5 Cosine Vector Search (Top 20, lọc `cos ≥ 0.72`)**, rồi hợp nhất bằng **Reciprocal Rank Fusion**:
     $$\text{RRF}(d) = \sum_{r \in \{\text{BM25}, \text{E5}\}} \frac{1}{60 + \text{rank}_r(d)}$$
     chọn ra Top `6–8` mảnh bằng chứng tốt nhất. Nếu service E5 đang tắt, tự động quay về BM25 thuần.

4. **Gọi LLM & Hậu xử lý Chống Ảo giác (`prompts.js` + `gemini_client.js` + `career_chatbot.js` + `layout.js`):**
   - Chọn tối đa **14 vị trí nghề tiêu biểu** (`selectFocusedJobEvaluations`: nghề mục tiêu + Top 8 cùng ngành + tối đa 3 nghề được nhắc trong câu hỏi + Top 2 liên ngành + 2 nghề điểm thấp) kết hợp với **hồ sơ bảng điểm ẩn danh**, **trí nhớ dài hạn (`studentMemory`)**, **tiến độ lộ trình** và **Top-8 bằng chứng Hybrid RAG** đưa vào System Prompt của **Google Gemini (`gemini-3.5-flash-lite`, `temperature = 0.25`)**.
   - Nếu Gemini lỗi/hết lượt, hệ thống chuyển mượt sang **Local Deterministic RAG Router** (trả lời xác định từ dữ liệu thật, không bịa số).
   - Chuỗi phản hồi đi qua `formatGroundedMarkdown` để chuẩn hóa thẻ trích dẫn (`[CLO:...]`, `[KSA:...]`, `[JD:...]`), lọc sạch nhãn khóa nội bộ và biến mỗi trích dẫn thành nút bấm mở `Evidence Drawer`. Song song chạy nền `extractStudentMemoryInsights` lưu ghi chú ngắn đã ẩn danh PII qua `POST /api/state?skipCsv=1`.

---

## 5. Cấu trúc Schema Các File Dữ liệu JSON & CSV Chính

### 5.1. `database/vlu_career_db.json` (17 khóa cấp cao nhất)

```json
{
  "currentUserId": null,
  "lastUpdatedAt": "16:00:10 21/12/2026",
  "_updatedAtTs": 1797843610700,
  "config": {
    "essentialWeight": 1.5,
    "optionalWeight": 0.75,
    "reinforcementFactor": 0.25,
    "onlyApprovedMappings": false,
    "e5Threshold": 0.72,
    "anonymizeBeforeLLM": true,
    "strictCitations": true,
    "aiProvider": "gemini",
    "geminiApiKey": "<REDACTED — lưu riêng tại database/secret.local.json>",
    "geminiModel": "gemini-3.5-flash-lite"
  },
  "majors": [
    {
      "id": "vlu_7210205", "majorCode": "7210205", "block": "Khối ngành Nghệ thuật", "blockId": "nghe_thuat",
      "faculty": "Khoa Nghệ thuật Ứng dụng", "name": "Thanh nhạc", "shortName": "Thanh nhạc",
      "codePrefix": "71MU", "seedGroupId": "tk_nt", "standardProgram": true, "specialProgram": false,
      "url": "https://www.vlu.edu.vn/academics/majors/thanh-nhac",
      "domainLabels": { "web_dev": "...", "data_db": "...", "ba_process": "...", "sys_cloud": "...", "math_analytics": "...", "soft_skills": "..." }
    }
  ],
  "users": [
    {
      "id": "SV101", "email": "sv101@vanlanguni.vn", "password": "<demo_password>", "role": "student|expert|admin",
      "name": "Nguyễn Minh Anh", "mssv": "2374801040101", "className": "K29HTTT01",
      "faculty": "Khoa Công nghệ Thông tin", "major": "Hệ thống thông tin (Chuyển đổi số)",
      "majorId": "cntt_httt", "cohort": "Khóa 29 (2023 – 2027)", "status": "active", "targetRoleId": "software_eng",
      "transcriptHistory": [
        { "id": "TR_...", "fileName": "BangDiem.pdf", "uploadedAt": "...", "confirmed": true, "method": "PDF.js", "rows": [{ "code": "71ITBS10103", "name": "Nhập môn CNTT", "credits": 3, "grade": 8.5, "rowStatus": "graded" }] }
      ]
    }
  ],
  "courses": [
    {
      "majorId": "cntt_httt", "code": "71ITBS10103", "name": "Nhập môn công nghệ thông tin",
      "credits": 3, "semester": "HK1", "group": "Cơ sở ngành",
      "clos": [{ "id": "71ITBS10103.CLO1", "bloom": "Hiểu", "text": "Trình bày tổng quan về ngành CNTT..." }]
    }
  ],
  "skills": [
    {
      "id": "ESCO_56042303", "framework": "ESCO", "type": "S",
      "uri": "http://data.europa.eu/esco/skill/56042303-972b-41be-9310-58467599ff7e",
      "nameEn": "analyse business processes", "nameVi": "Phân tích quy trình kinh doanh",
      "nameViSource": "gemini_dich", "majorId": "cntt_httt", "groupId": "ESCO_bpm01", "domain": "ba_process",
      "description": "Nghiên cứu sự đóng góp của các quy trình làm việc...",
      "descriptionEn": "Study the contribution of the work processes..."
    }
  ],
  "skillGroups": [
    { "id": "ESCO_4350c38d", "nameVi": "Lập trình PHP & Web Backend", "nameEn": "PHP & Web Backend Programming", "description": "...", "domain": "web_dev", "majorId": "cntt_httt", "framework": "ESCO", "isGroup": true }
  ],
  "skillEquivalences": [
    { "targetId": "ESCO_04dfd9fb", "targetName": "Cung cấp tài liệu kỹ thuật", "sourceId": "ESCO_64db87c7", "sourceName": "Viết tài liệu kỹ thuật CSDL", "cos": 0.9002, "factor": 0.9012, "nguon_kiem_tra": "e5+gemini", "ly_do": "...", "status": "approved" }
  ],
  "cloMappings": [
    { "id": "MREAL_DATN_001", "cloId": "71MATL10053.CLO1", "skillId": "ONET_2.A.1.e", "level": 2, "confidence": 0.85, "model": "e5+gemini (datn-ai)", "status": "pending|approved|rejected|deprecated", "reason": "..." }
  ],
  "jobRoles": [
    {
      "majorId": "cntt_httt", "id": "it_ba", "title": "Chuyên viên Phân tích nghiệp vụ (BA)", "shortTitle": "IT Business Analyst",
      "jdCount": 1, "sources": { "topdev": 1, "vietnamworks": 0, "vietjobs": 0 }, "levelTags": ["Fresher", "Junior"],
      "salaryRange": "12 – 22 triệu VNĐ", "description": "...",
      "requiredSkills": [{ "skillId": "ESCO_56042303", "requiredLevel": 2.3, "prevalence": 88, "essential": true }],
      "sampleJDs": [{ "id": "JD:topdev_...", "source": "TopDev", "title": "...", "company": "...", "level": "Junior", "salary": "...", "url": "https://...", "evidence": "..." }]
    }
  ],
  "jdMappings": [
    { "id": "JDM01", "jdId": "JD:TOPDEV_031", "jobRoleId": "it_ba", "majorId": "cntt_httt", "source": "TopDev", "jobTitle": "Fresher / Junior IT BA", "sentence": "...", "skillId": "ESCO_b9f16465", "level": 3, "confidence": 0.91, "model": "seed", "status": "approved", "reason": "..." }
  ],
  "resources": [
    { "id": "RES01", "skillId": "ESCO_mob001", "domain": "web_dev", "majorId": "cntt_httt", "title": "Flutter & Dart...", "type": "Khóa học thực hành", "provider": "Google Flutter Docs", "duration": "6 tuần", "vluElective": "71ITSE41503 · Phát triển ứng dụng di động", "url": "https://...", "approvedBy": "ThS. Nguyễn Đắc Quỳnh Mi" }
  ],
  "feedbacks": [
    { "id": "FB6546", "studentId": "SV107", "target": "Chatbot RAG tư vấn hướng nghiệp", "rating": 1, "comment": "...", "createdAt": "01:04:16 17/12/2026", "status": "new|reviewed" }
  ],
  "roadmapProgress": { "SV101": { "web_dev:ESCO_git001": "in_progress" } },
  "chatHistory": { "SV106": [{ "role": "user|ai", "text": "...", "provider": "Google Gemini", "retrievedCount": 8, "retrievalMode": "hybrid", "time": "..." }] },
  "studentMemory": {
    "SV106": {
      "preferences": { "shortTermGoal": "intern_3m", "learningStyle": "project_based", "mentorTone": "friendly", "weeklyHours": "6_10h", "englishLevel": "intermediate", "careerNote": "" },
      "notes": [{ "id": "MEM_...", "category": "goal|interest|concern", "text": "...", "createdAt": "..." }],
      "sessionCount": 3, "lastInteractionAt": "...", "updatedAt": "..."
    }
  }
}
```

### 5.2. Các Tệp JSON Phụ trợ Khác
- **`database/secret.local.json`** *(nằm trong `.gitignore`, tự tách/ghép bởi `server.ps1`)*:
  ```json
  { "geminiApiKey": "<REDACTED>" }
  ```
- **`database/crawled_market_jds.json`** *(bản lưu kho 210 JD cào thực tế)*:
  ```json
  {
    "crawledAt": "2026-12-17 16:28:58",
    "sources": { "TopDev": 32, "VietnamWorks": 178 },
    "totalAdded": 210,
    "jobs": [
      { "extId": "...", "source": "VietnamWorks", "majorId": "cntt_httt", "title": "...", "company": "...", "salary": "...", "levelStr": "...", "levelTags": ["Junior"], "url": "https://...", "platformSkills": ["SQL"], "requirementText": "...", "descriptionText": "...", "evidence": "..." }
    ]
  }
  ```

### 5.3. Schema 9 Tệp CSV Chuẩn hóa (`src/data/csv/*.csv`, mã hóa UTF-8 BOM)

| Tệp CSV | Số dòng | Các cột (Header Schema) | Dòng mẫu minh họa |
|---|---:|---|---|
| `vlu_majors.csv` | `64` | `major_id, major_code, block, faculty, major_name, short_name, code_prefix, seed_group_id, standard_program, special_program, url` | `vlu_7210205, 7210205, Khối ngành Nghệ thuật, Khoa Nghệ thuật Ứng dụng, Thanh nhạc, Thanh nhạc, 71MU, tk_nt, true, false, https://...` |
| `clos_curriculum.csv` | `174` | `course_code, major_id, course_name, credits, semester, course_group, clo_id, bloom_level, clo_text` | `71ITBS10103, cntt_httt, Nhập môn CNTT, 3, HK1, Cơ sở ngành, 71ITBS10103.CLO1, Hiểu, Trình bày tổng quan về ngành CNTT...` |
| `clo_skill_mappings.csv` | `411` | `mapping_id, clo_id, skill_id, proficiency_level, confidence, ai_model, status, reason` | `MREAL_DATN_001, 71MATL10053.CLO1, ONET_2.A.1.e, 2, 0.85, e5+gemini (datn-ai), pending, Sinh viên vận dụng kiến thức toán học...` |
| `skills_taxonomy.csv` | `1.132` | `skill_id, major_id, framework, domain, name_vi, name_en, market_demand_pct, keywords, description` | `ESCO_56042303, cntt_httt, ESCO, ba_process, Phân tích quy trình kinh doanh, analyse business processes, , , Nghiên cứu sự đóng góp...` |
| `job_descriptions_jds.csv` | `235` | `jd_id, job_role_id, major_id, job_role_title, source, jd_title, company, level, salary, jd_evidence` | `JD:VLU_9077, role_479077, cntt_httt, Lập Trình Viên Fullstack..., TopCV, Lập Trình Viên..., Doanh nghiệp Đối tác VLU, Fresher / Junior, 12 – 22 triệu VNĐ, ...` |
| `job_role_requirements.csv` | `2.299` | `job_role_id, major_id, job_role_title, jd_count, salary_range, skill_id, required_level, prevalence_pct, is_essential` | `role_479077, cntt_httt, Lập Trình Viên Fullstack..., 1, 12 – 22 triệu VNĐ, ESCO_19a8293b, 3, 95, True` |
| `jd_skill_mappings.csv` | `47` | `mapping_id, jd_id, job_role_id, major_id, source, job_title, sentence, skill_id, level, confidence, ai_model, status, reason` | `JDM_79077_3, JD:VLU_9077, role_479077, cntt_httt, TopCV, Lập Trình Viên..., Viết code và Unit test..., ESCO_CNTT_9077, 2, 0.9, e5 + Google Gemini, approved, ...` |
| `learning_resources.csv` | `31` | `resource_id, skill_id, title, type, provider, duration, vlu_elective, approved_by, url` | `RES01, ESCO_mob001, Flutter & Dart..., Khóa học thực hành, Google Flutter Docs, 6 tuần, 71ITSE41503 · Phát triển ứng dụng di động, ThS. Nguyễn Đắc Quỳnh Mi, https://...` |
| `rag_chunks.csv` | `1.997` | `chunk_id, collection, citation_tag, parent_doc_id, major_id, chunk_index, chunk_strategy, char_length, est_tokens, contextual_header, chunk_text` | `CLO:71ITBS10103.CLO1#C0, CLO, CLO:71ITBS10103.CLO1, 71ITBS10103, cntt_httt, 0, atomic_proposition_with_context, 124, 50, Học phần 71ITBS10103..., Trình bày tổng quan...` |

*(Ngoài ra `sample_data/VLU_BangDiem_Mau_SV101.csv` có schema 4 cột: `MaHP, TenHocPhan, TinChi, DiemHe10` gồm 12 học phần mẫu.)*

---

## 6. Các Điểm Đã Tối ưu & Các Hạn chế / Công việc Còn lại

### 6.1. Các Điểm Đã Tối ưu Vượt trội
1. **Kiến trúc 1 cổng duy nhất (`8080`) đa luồng không nghẽn (`server.ps1`):** Reverse Proxy `/api/e5/*` chạy trên `RunspacePool(1..16)` và đồng bộ 9 CSV chạy nền trên `RunspacePool(1..1)` kèm cờ `?skipCsv=1` cho lưu hội thoại nhanh → giúp hệ thống chạy mượt qua `ngrok` HTTPS mà không bị Mixed Content hay nghẽn timeout `/api/e5/health`.
2. **Bảo mật khóa API tập trung (`secret.local.json`):** Chỉ Admin cấu hình API Key; `server.ps1` tự động tách khóa ra tệp `.gitignore` trước khi ghi `vlu_career_db.json` nên tuyệt đối không rò rỉ API key lên Git.
3. **Tối ưu gọi Google Gemini (0 lỗi Console/Network):** Chuẩn hóa model mặc định `gemini-3.5-flash-lite`, loại bỏ model lỗi thời, ghi nhớ endpoint `403 SERVICE_DISABLED` để không gọi lặp Vertex AI Express, thêm retry nhẹ cho `503` và tự động quay về Local Deterministic RAG khi gián đoạn.
4. **Vector Index Incremental Cache (`.npz` theo SHA-1):** Khởi động lại hoặc reindex `1.997` mảnh RAG chỉ mất ~`0.12s` khi không đổi nội dung, phù hợp máy cá nhân 8 GB RAM không cần GPU.
5. **Chống ảo giác & Trí nhớ Đồng hành:** Tách bạch hoàn toàn lõi chấm điểm xác định với tầng LLM; nén ngữ cảnh chat xuống Top-14 vị trí tiêu biểu; chuẩn hóa trích dẫn linh hoạt (`openEvidenceDrawer` tự bỏ khoảng trắng sau `:` và tra cứu không phân biệt hoa/thường); lọc sạch thẻ khóa JSON nội bộ khỏi văn bản trả lời.
6. **Chuẩn hóa dữ liệu & Đọc bảng điểm PDF VLU thực tế:** Đọc đủ 100% môn (kể cả PDF ảnh, môn MT/VT/Đang học, tách riêng môn điều kiện `*`), Việt hóa 100% `1.132` kỹ năng quốc tế, chuẩn hóa toàn bộ mã kỹ năng của tài nguyên & ánh xạ JD (0 mã mồ côi), đạt **8/8** bước lộ trình có học liệu + học phần VLU.
7. **Chất lượng UX/UI & Kiểm thử thực tế (`9.2 / 10`):** Đã kiểm thử E2E qua Chrome trên cả 3 vai trò, Dark/Light Mode và Desktop/Mobile (`390×844`, `0px` tràn ngang, `0` lỗi Console/JS, hỗ trợ phím `Esc` đóng modal/drawer).

### 6.2. Các Hạn chế Hiện tại & Công việc Còn lại (Hướng Phát triển)
1. **Xác thực & Lưu trữ phiên bản thử nghiệm (Prototype):** Hiện dùng xác thực phiên phía client (`LocalStorage`), mật khẩu demo dạng chuỗi thô (`123`) chưa băm `bcrypt` và chưa dùng `JWT` / SSO Microsoft 365 của Đại học Văn Lang; CSDL đang là tệp JSON đơn (chưa hỗ trợ giao dịch đồng thời cao như PostgreSQL + `pgvector`).
2. **Mã hóa chuỗi tiếng Việt trong `server.ps1` trên PowerShell 5.1:** Một số chuỗi chữ tiếng Việt có dấu viết cứng bên trong `server.ps1` (như tiêu đề `contextual_header` `"Học phần ..."` khi đồng bộ nền `rag_chunks.csv`) có thể bị lỗi mã hóa ANSI nếu `server.ps1` không được lưu chuẩn UTF-8 with BOM — nên lưu `server.ps1` bằng **UTF-8 BOM** để khắc phục triệt để.
3. **Tỷ lệ CLO đã thẩm định HITL (`onlyApprovedMappings`):** Hiện trong 279 ánh xạ CLO đang hiệu lực mới có `2` mục ở trạng thái `approved` và `277` mục `pending` (`onlyApprovedMappings` đang đặt `false`). Cần Giảng viên Chủ nhiệm duyệt hàng loạt bộ ánh xạ CLO ngành HTTT trước khi bật chế độ Strict HITL (`true`).
4. **Độ phủ đề cương học phần ngoài ngành CNTT:** Hệ thống đã có danh mục đủ `64` ngành VLU và `224` vị trí/JD đa ngành (phủ 36 ngành), nhưng bộ đề cương học phần & CLO chi tiết hiện chủ yếu tập trung ở ngành **Hệ thống Thông tin (`26` HP)** và một số môn đại diện (Marketing, Kế toán, Du lịch/PR, Toàn trường); các ngành còn lại cần nạp thêm đề cương CLO từ khoa chuyên môn.
5. **Quyền đồng ý xử lý dữ liệu & Nhật ký kiểm toán:** Chưa có màn hình/lịch sử ghi nhận **Đồng ý xử lý dữ liệu cá nhân (`dong_y`)** theo Luật 91/2025/QH15 và bảng nhật ký thao tác quản trị (`audit_log`), mới dừng ở cam kết quyền riêng tư & cơ chế ẩn danh PII tự động.
6. **Thu thập JD thị trường định kỳ & Lưu trữ đa người dùng:** Script `ai_service/crawl_market_jobs.py` hiện chạy bán tự động theo lệnh thủ công (chưa lập lịch tự động hằng tuần); khi triển khai thật cho hàng nghìn sinh viên cần chuyển sang Backend API tập trung (FastAPI/Node + PostgreSQL + Redis + hàng đợi tác vụ nền).
