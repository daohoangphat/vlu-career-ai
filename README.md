<div align="center">

# Năng Lực Nghề · VLU CareerAI

**Hệ thống Gợi ý Vị trí Việc làm & Lộ trình Học tập Ứng dụng AI dựa trên Hồ sơ Năng lực Học tập của Sinh viên**  
*Khoa Công nghệ Thông tin · Trường Đại học Văn Lang (VLU)*

[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-0F172A?style=for-the-badge&logo=vercel&logoColor=white)](https://vlu-career-ai.vercel.app)
[![Frontend](https://img.shields.io/badge/Frontend-Vanilla_JS_ES6-F7DF1E?style=for-the-badge&logo=javascript&logoColor=0F172A)](#kiến-trúc-hệ-thống)
[![AI Service](https://img.shields.io/badge/AI_Embedding-FastAPI_%2B_Multilingual--E5-009688?style=for-the-badge&logo=fastapi&logoColor=white)](#kiến-trúc-hệ-thống)
[![LLM](https://img.shields.io/badge/XAI_%26_OCR-Google_Gemini-4285F4?style=for-the-badge&logo=google&logoColor=white)](#phương-pháp--thuật-toán-lõi)
[![Thesis](https://img.shields.io/badge/ĐATN-K29_Hệ_thống_Thông_tin-C8102E?style=for-the-badge)](#nhóm-thực-hiện--thông-tin-đề-tài)

[Tổng quan](#tổng-quan-dự-án) · [Kiến trúc](#kiến-trúc-hệ-thống) · [Thuật toán lõi](#phương-pháp--thuật-toán-lõi) · [Tính năng](#chức-năng-theo-3-vai-trò) · [Cài đặt & Chạy](#hướng-dẫn-cài-đặt--vận-hành) · [Triển khai Vercel](#triển-khai-lên-vercel) · [Bảo mật](#bảo-mật--quyền-riêng-tư)

</div>

---

## Tổng quan dự án

Trong giáo dục đại học, tồn tại khoảng cách ngôn ngữ lớn giữa **Chuẩn đầu ra học phần (CLO)** mang tính học thuật và **Bản mô tả công việc (JD)** của doanh nghiệp. Sinh viên có bảng điểm nhưng khó biết mình đã tích lũy những kỹ năng nghề nghiệp nào, phù hợp với vị trí nào và đang thiếu hụt kỹ năng gì.

**VLU CareerAI (Năng Lực Nghề)** giải quyết bài toán này bằng triết lý kiến trúc rõ ràng:

> **Nguyên tắc xuyên suốt — "AI không chấm điểm":**  
> Toàn bộ mức đáp ứng kỹ năng và điểm phù hợp nghề nghiệp được tính **100% xác định bằng công thức có trọng số trong mã nguồn** (tái lập, truy vết ngược về từng học phần/CLO). AI (**Multilingual-E5** + **Google Gemini**) chỉ đảm nhiệm 3 vai trò được kiểm soát chặt: **(1)** đề xuất ánh xạ dưới sự kiểm duyệt của chuyên gia (**Human-in-the-Loop — HITL**), **(2)** nhận dạng bảng điểm/đề cương PDF quét, và **(3)** diễn giải kết quả kèm trích dẫn bằng chứng (**Hybrid RAG + Explainable AI**).

### Quy mô tri thức & dữ liệu hiện hành

| Hạng mục | Quy mô thực tế | Nguồn chuẩn hóa |
| :--- | :---: | :--- |
| **Chương trình đào tạo VLU** | **64 ngành** (`9` khối ngành) | Danh mục đào tạo Trường Đại học Văn Lang |
| **Đề cương & Chuẩn đầu ra** | **44 học phần** · **184 CLO** | Đề cương chi tiết VLU (trọng tâm thí điểm ngành HTTT) |
| **Khung kỹ năng chuẩn quốc tế** | **1.132 kỹ năng** (`59` nhóm) | `823` ESCO · `189` IS2020 (ACM/AIS) · `120` O\*NET |
| **Cầu nối kỹ năng tương đương** | **686 cặp** ($S \to T$) | Đề xuất bằng `multilingual-e5` + kiểm định `Gemini` + HITL |
| **Dữ liệu tuyển dụng thực tế** | **224 vị trí** · **608 JD** | `397` JD lõi CNTT (TopDev, VietJobs) + `211` JD đa ngành (VietnamWorks, TopDev) |
| **Kho tri thức RAG & Học liệu** | **2.009 mảnh RAG** · **31 học liệu** | Đồng bộ tự động ra 9 tệp CSV chuẩn RFC-4180 |
| **Phân quyền người dùng** | **136 tài khoản** | `71` Sinh viên · `64` Giảng viên Chủ nhiệm · `1` Quản trị viên |

---

## Kiến trúc hệ thống

Hệ thống được thiết kế theo mô hình **4 lớp tách biệt** (Giao diện SPA → Máy chủ Proxy/API → Dịch vụ nhúng ngữ nghĩa E5 → Kho dữ liệu & Google Gemini), hỗ trợ chạy đồng bộ **1 cổng duy nhất (`8080`) ở Local** và **Serverless trên Vercel**.

```mermaid
flowchart LR
    subgraph Client["Trình duyệt · Frontend SPA (Vanilla JS ES6)"]
        UI["Giao diện 3 vai trò\n(Sinh viên · Giảng viên · Admin)"]
        PDF["Đọc PDF 4 tầng\nPDF.js → FlateDecode → Vision → Tesseract"]
        SCORE["Lõi tính điểm xác định\nscoring.js + equivalence.js"]
        BM25["Truy xuất từ khóa BM25\n& Bộ máy Local RAG dự phòng"]
    end

    subgraph Runtime["Backend & Proxy (Local 1 cổng :8080 hoặc Vercel Serverless)"]
        SRV["server.ps1 (:8080)\nReverse Proxy /e5/* · Lưu JSON & 9 CSV\nTách secret.local.json"]
        VPROXY["Vercel /api/gemini.js\nProxy bảo mật GEMINI_API_KEY"]
    end

    subgraph E5["AI Embedding Microservice (FastAPI)"]
        E5LOC["Local :8090 · ai_service/e5_service.py\nmultilingual-e5-large-instruct (1024-d)\nCache .npz theo SHA-1"]
        E5CLD["Vercel · api/e5.py (Fluid Compute)\nmultilingual-e5-small ONNX INT8 (384-d)\nCache dựng sẵn api/_e5_cache/*.npz"]
    end

    subgraph External["Dịch vụ AI đám mây & Lưu trữ"]
        GEM["Google Gemini API\n(Vision OCR · Lọc ánh xạ · XAI & Chatbot)"]
        DB["database/vlu_career_db.json\nsrc/data/csv/*.csv (9 tệp)"]
    end

    UI <--> PDF & SCORE & BM25
    Client <--> SRV
    Client <--> VPROXY
    SRV <--> DB
    SRV <--> E5LOC
    Client <--> E5CLD
    VPROXY <--> GEM
    Client -. "Local trực tiếp" .-> GEM
```

### Cơ chế dự phòng chịu lỗi (Graceful Degradation)

| Tình huống gián đoạn | Hành vi dự phòng tự động của hệ thống |
| :--- | :--- |
| **Google Gemini hết lượt (`429`), quá tải (`503`) hoặc chưa cấu hình Key** | Chấm điểm năng lực & gợi ý nghề vẫn chạy bình thường 100%; Chatbot và Giải thích XAI tự chuyển sang **Local Deterministic RAG** trong giới hạn tối đa `30s`, vẫn trả đầy đủ số liệu và bằng chứng truy xuất. |
| **Dịch vụ E5 cục bộ (cổng `8090`) tắt hoặc máy không cài Python** | Tầng truy xuất tự động lùi về **BM25 chạy ngay trên trình duyệt**, hiển thị rõ nhãn trạng thái truy xuất mà không phát sinh lỗi giao diện. |
| **Bảng điểm PDF là bản ảnh quét không có lớp chữ** | Tự động trượt qua 4 tầng: `PDF.js` → giải nén `FlateDecode` → `Gemini Vision OCR` → `Tesseract.js v5 WASM` (kèm xóa kẻ bảng hình thái học 2 chiều & so khớp mã HP bằng Levenshtein). |

---

## Phương pháp & Thuật toán lõi

### 1. Quy trình ánh xạ ngữ nghĩa 3 lớp (Chống ảo giác & Có kiểm duyệt)
Cả **CLO** (ngôn ngữ học thuật) và **JD** (ngôn ngữ thị trường) được quy về cùng từ điển **1.132 kỹ năng chuẩn** (`ESCO`, `O*NET`, `IS2020`):
1. **Lớp 1 — Truy xuất ứng viên bằng Vector E5:** Chuẩn hóa L2 toàn bộ vector kỹ năng $v_k$ và truy vấn $q$ (sử dụng tiền tố `Instruct` chuyên biệt `clo_ksa`, `jd_ksa`, `query_task`), tính độ tương đồng cosin bằng tích vô hướng:
   $$\cos(q, v_k) = \frac{q \cdot v_k}{\|q\|_2 \|v_k\|_2}$$
   - **CLO → Kỹ năng:** lấy Top-8 ứng viên gần nghĩa nhất.
   - **JD → Kỹ năng:** tách từng câu, lọc ứng viên có $\cos \ge 0,86$ (hoặc $\ge 0,78$ khi nạp JD mới).
   - **Kỹ năng tương đương ($S \to T$):** lọc các cặp $\cos(s, t) \ge 0,84$ (tối đa 5 nguồn $S$ cho 1 đích $T$).
2. **Lớp 2 — Sàng lọc ngữ nghĩa bằng Google Gemini:** Chỉ được chọn tối đa 3 kỹ năng nằm trong **danh sách trắng Top-8 của E5** (mã nguồn khóa cứng `candById.has(sid)` để loại bỏ 100% mã bịa), gán mức liên kết $m \in \{1, 2, 3\}$ theo động từ Bloom và sinh câu lý do tiếng Việt. Mọi đề xuất mới đều đặt ở trạng thái **`pending` (chờ duyệt)**.
3. **Lớp 3 — Thẩm định chuyên gia (HITL):** Giảng viên chuyên ngành đối chiếu đồng thời 5 nhóm minh chứng (CLO/JD gốc, mã chuẩn + link `URI ↗` ESCO, điểm cosine E5, lý do AI, lọc độ tin cậy thấp) để **Chấp nhận / Sửa mức 1–3 / Từ chối / Thêm mới**, đồng thời tự động đo chỉ số **Precision của AI**.

### 2. Lõi tính điểm có trọng số xác định (`src/engine/scoring.js` & `equivalence.js`)
- **Chuẩn hóa điểm học phần đạt ($\ge 4,0$):** $a_h = d_h / 10$ (nếu $d_h \ge 4,0$), ngược lại $a_h = 0$.
- **Đóng góp từ một CLO tới kỹ năng $k$:**
  $$c_{h,k} = a_h \cdot m_{h,k} \cdot \beta_{h,k}$$
  *(trong đó $m_{h,k} \in \{1, 2, 3\}$ là mức liên kết; $\beta_{h,k}$ là hệ số bậc Bloom từ `0,65` [Nhớ] đến `1,10` [Sáng tạo])*.
- **Tổng hợp củng cố đa học phần ($\alpha = 0,25$, trần `3,0`):**
  $$P_{u,k} = \min\!\left(3,\; c_1 + \alpha \sum_{i=2}^{n} c_i\right)$$
- **Cầu nối kỹ năng tương đương 1 bước ($S \to T$, không dây chuyền, không hạ điểm gốc):**
  $$P^*_{u,t} = \min\!\left(3,\; \max\!\left(P_{u,t},\; \max_{s \in E_t}\big(P_{u,s} \cdot f(s, t)\big)\right)\right)$$
  với $f(s, t)$ nội suy tuyến tính từ `0,6` tại $\cos = 0,84$ đến `1,0` tại $\cos \ge 0,92$.
- **Điểm phù hợp ước lượng theo mô hình (`Fit%`):**
  $$W_{j,k} = \frac{q_{j,k}}{100} \cdot e_{j,k}, \qquad \text{att}_{u,j,k} = \min\!\left(1,\; \frac{P^*_{u,k}}{R_{j,k}}\right), \qquad \text{Fit}_{u,j} = \frac{\sum_{k \in K_j} W_{j,k} \cdot \text{att}_{u,j,k}}{\sum_{k \in K_j} W_{j,k}} \times 100\%$$
  *(với $e_{j,k} = 1,5$ cho kỹ năng bắt buộc, $0,75$ cho kỹ năng bổ trợ; phân loại Phù hợp cao khi $\ge 72\%$ & $\ge 60\%$ cốt lõi đạt, Phù hợp một phần khi $\ge 52\%$ & $\ge 35\%$ cốt lõi đạt)*.

> **Ghi chú học thuật:** Thang Bloom phản ánh cấp độ nhận thức của mục tiêu học tập (CLO), không đo trực tiếp mức thành thạo nghề nghiệp thực tế. Toàn bộ hệ số và ngưỡng trên là **giả định thiết kế có thể hiệu chỉnh** trên trang Quản trị, và chỉ số `Fit%` được diễn giải là **điểm phù hợp ước lượng theo mô hình** nhằm xếp hạng tham khảo và phát hiện khoảng trống kỹ năng.

### 3. Hybrid RAG + XAI chống ảo giác & Trí nhớ dài hạn
- Chạy song song **BM25** (`k1 = 1.5, b = 0.75`) và **Vector E5** ($\cos \ge 0,72$), hợp nhất xếp hạng bằng **Reciprocal Rank Fusion (RRF, $k = 60$)** lấy Top-8 bằng chứng cho Chatbot và Top-6 cho Giải thích XAI.
- Mọi nhận định đều kèm thẻ trích dẫn bấm kiểm chứng trực tiếp `[CLO:...]`, `[KSA:...]`, `[JD:...]` (mở ngăn kéo **Evidence Drawer**).
- Tích hợp **Trí nhớ đồng hành dài hạn** (`src/engine/memory.js`) lưu mục tiêu ngắn hạn, quỹ giờ tự học, tiến độ lộ trình và biến thiên GPA qua các lần nộp bảng điểm.

---

## Chức năng theo 3 vai trò

| Vai trò | Các phân hệ & Tính năng hoàn thiện |
| :--- | :--- |
| **Sinh viên** *(7 màn hình)* | • **Bảng điểm PDF:** Kéo thả PDF chữ/ảnh quét, giữ đủ môn `MT`/`VT`/Đang học/`0 TC`, lọc PII, chỉnh sửa xác nhận, lưu lịch sử nhiều học kỳ, tải PDF mẫu.<br>• **Tổng quan năng lực:** Các thẻ KPI điều hướng trực tiếp, Biểu đồ SVG Radar 6 miền, Top vị trí đề xuất.<br>• **Hồ sơ năng lực & Truy vết CLO:** Gom theo 59 nhóm kỹ năng, truy vết ngược Học phần → Điểm → Bloom → CLO → Kỹ năng tương đương.<br>• **Gợi ý việc làm & Đối chiếu JD:** Lọc 224 vị trí (608 JD), Giải thích XAI 4 phần, **dán Custom JD bất kỳ** để chấm đối chiếu tức thì.<br>• **Lộ trình học tập:** Tối đa 8 kỹ năng thiếu ưu tiên theo 3 chặng, cập nhật tiến độ thấy `Fit%` dự kiến tăng theo thời gian thực.<br>• **Cố vấn AI Hướng nghiệp (RAG):** Hội thoại đa lượt cá nhân hóa, 4 câu hỏi gợi ý ngắn gọn, trích dẫn bấm mở nguồn gốc.<br>• **Đánh giá & Tài khoản:** Chấm 1–5 sao theo chức năng, cam kết bảo vệ dữ liệu cá nhân, tùy chỉnh sở thích đồng hành. |
| **Giảng viên Chủ nhiệm** *(6 màn hình · Phân quyền theo 64 ngành)* | • **Bảng điều khiển theo ngành:** Mỗi giảng viên chỉ xem và duyệt đúng học phần/CLO, JD, tài nguyên và phản hồi của ngành phụ trách; theo dõi chỉ số **Precision AI**.<br>• **Thẩm định CLO → Kỹ năng:** Bộ lọc học phần/trạng thái/độ tin cậy `< 0,82`/tìm kiếm; hiển thị đủ 5 minh chứng + link `URI ↗` ESCO; Chấp nhận / Sửa mức 1–3 / Từ chối / Thêm mới; chạy AI đề xuất hàng loạt cho CLO chưa ánh xạ.<br>• **Thẩm định JD → Kỹ năng:** Xem câu gốc JD bằng chứng, cảnh báo nhiễu `< 0,75`, Chấp nhận / Loại nhiễu.<br>• **Kiểm duyệt Kỹ năng Tương đương:** Lọc theo nghề/trạng thái, xem `cos`/`factor`/`e5+gemini`/`ly_do`, Loại bỏ hoặc Khôi phục tức thì.<br>• **Tài nguyên & Phản hồi sinh viên:** Gắn môn tự chọn/khóa học vào lộ trình; quản lý phản hồi tách 2 tab *Chưa ghi nhận* / *Đã ghi nhận* tự trừ badge. |
| **Quản trị viên (Admin)** *(6 màn hình)* | • **Tổng quan & Thống kê CTĐT:** So sánh độ phủ CTĐT với nhu cầu tuyển dụng theo ngành, phát hiện khoảng trống kỹ năng và xuất báo cáo CSV.<br>• **Kho dữ liệu Đa ngành (5 tab):** Quản trị 64 ngành, 224 vị trí/JD, 1.132 kỹ năng; **kéo thả nhập CLO từ đề cương PDF & Word (`.docx`)** tự nhận diện Khoa/Ngành (mục 1.7), chặn trùng mã học phần và lưu **Lịch sử nhập CLO**; nạp JD mới bằng AI Mapping; sao lưu JSON & đồng bộ 9 tệp CSV.<br>• **Cấu hình Hệ thống AI & Trọng số:** Tùy chỉnh trọng số Essential/Optional/$\alpha$/ngưỡng E5; bật/tắt **Strict HITL (`onlyApprovedMappings`)** và ẩn danh PII; kiểm tra kết nối **Google Gemini**; bấm **Index lại kho RAG (E5)** và **Cập nhật bảng tương đương**.<br>• **Phản hồi & Phân quyền:** Quản trị phản hồi toàn trường; tạo, tìm kiếm, khóa/mở khóa tài khoản 3 vai trò. |

---

## Cấu trúc thư mục dự án

```text
vlu-career-ai/
├── index.html                           # Điểm vào ứng dụng SPA (không cần bước build)
├── server.ps1                           # Máy chủ Web + API + Reverse Proxy (/e5/*) đa luồng cổng 8080
├── start.bat                            # Khởi chạy đồng bộ Service E5 (:8090) & Web Server (:8080)
├── vercel.json                          # Cấu hình Vercel Serverless Functions, Fluid Compute & Rewrites
├── requirements.txt                     # Gói Python nhẹ cho Vercel Serverless E5 (ONNX Runtime + FastAPI)
│
├── api/                                 # Vercel Serverless API (triển khai trực tuyến)
│   ├── gemini.js                        # Proxy bảo mật Google Gemini (dùng ENV GEMINI_API_KEY)
│   ├── e5.py                            # Serverless E5 ONNX INT8 (multilingual-e5-small · 384-d)
│   └── _e5_cache/                       # Chỉ mục vector dựng sẵn (*.npz) cho Vercel
│
├── ai_service/                          # Dịch vụ AI E5 cục bộ (Windows / Python)
│   ├── e5_service.py                    # FastAPI server cổng 8090 (multilingual-e5-large-instruct · 1024-d)
│   ├── config.json                      # Cấu hình model E5, prompt Instruct và ngưỡng tương đương
│   ├── cai_dat_e5.bat / chay_e5.bat     # Cài đặt môi trường ảo .venv 1 chạm & khởi chạy service E5
│   ├── requirements.txt                 # Thư viện Python cục bộ (FastAPI, sentence-transformers, torch)
│   └── cache/                           # Bộ nhớ đệm vector .npz theo mã băm SHA-1
│
├── database/
│   ├── vlu_career_db.json               # CSDL vận hành JSON (tự tách sạch khóa API)
│   └── secret.local.json                # Khóa Gemini cục bộ (nằm trong .gitignore, không commit)
│
├── scripts/
│   └── run_pilot_approved_experiment.py # Script kiểm chứng chế độ Strict HITL (onlyApprovedMappings=true)
│
├── sample_data/                         # Dữ liệu bảng điểm mẫu phục vụ kiểm thử
└── src/
    ├── app.js                           # Bộ điều phối SPA Router, Event Delegation & Reactive State
    ├── components/                      # Layout, Sidebar, Topbar, Radar Chart SVG, Evidence Drawer
    ├── data/                            # Danh mục 64 ngành, đề cương CLO, kỹ năng, JD & 9 tệp CSV chuẩn
    ├── engine/                          # Lõi chấm điểm (scoring.js), tương đương, store, trí nhớ đồng hành
    ├── llm/                             # Gemini API Client (auto-fallback, timeout 30s) & System Prompts
    ├── nlp/                             # Trích xuất CLO từ PDF/Word (.docx), bóc tách JD đa ngành
    ├── ocr/                             # Bộ đọc bảng điểm 4 tầng (PDF.js, Gemini Vision, Tesseract.js)
    ├── pages/                           # Giao diện login.js, student.js, expert.js, admin.js
    ├── rag/                             # Chunker, Hybrid BM25 + E5 (RRF), Chatbot, XAI Explainer, CLO Mapper
    └── styles/                          # Hệ thống thiết kế CSS (Dark/Light Mode, Responsive Mobile/Desktop)
```

---

## API Endpoints

| Endpoint | Phương thức | Môi trường | Mô tả |
| :--- | :---: | :---: | :--- |
| `/api/state` | `GET` / `POST` | Local (`:8080`) | Đọc/ghi trạng thái hệ thống vào `vlu_career_db.json`, tự tách/ghép `secret.local.json`, đồng bộ 9 CSV và kích hoạt `/reindex` nền. |
| `/api/gemini` | `GET` / `POST` | Vercel Cloud | Kiểm tra trạng thái và chuyển tiếp yêu cầu tới Google Gemini API qua biến môi trường phía server (không lộ API key). |
| `/e5/health` · `/api/e5/health` | `GET` | Local / Vercel | Kiểm tra trạng thái mô hình E5, số chiều vector, số mảnh RAG và kỹ năng đã lập chỉ mục. |
| `/e5/search` · `/api/e5/search` | `POST` | Local / Vercel | Truy xuất Top-K mảnh bằng chứng ngữ nghĩa (`CLO`, `KSA`, `JD`) theo độ tương đồng cosin. |
| `/e5/suggest_clo_skills_batch` | `POST` | Local / Vercel | Gợi ý Top-8 kỹ năng chuẩn gần nghĩa nhất theo lô cho danh sách CLO chưa có ánh xạ. |
| `/e5/suggest_jd_skills_batch` | `POST` | Local / Vercel | Gợi ý kỹ năng chuẩn theo lô cho từng câu yêu cầu trích từ tin tuyển dụng (JD). |
| `/e5/reindex` | `POST` | Local (`:8090`) | Lập lại chỉ mục vector tăng dần (chỉ encode mảnh mới/đổi dựa trên mã băm SHA-1). |
| `/e5/rebuild_equivalences` | `POST` | Local (`:8090`) | Tính lại bảng kỹ năng tương đương $S \to T$ bằng E5 kết hợp kiểm định Gemini (tái sử dụng cache). |

---

## Hướng dẫn cài đặt & vận hành

### Cách 1: Trải nghiệm trực tuyến ngay (không cần cài đặt)
Truy cập bản triển khai chính thức trên Vercel: **[https://vlu-career-ai.vercel.app](https://vlu-career-ai.vercel.app)**
- Trên trang đăng nhập, bấm trực tiếp thẻ **`SV101 · Nguyễn Minh Anh`** (hoặc chọn trong danh sách tài khoản sinh viên mẫu) để trải nghiệm đầy đủ luồng Sinh viên, hoặc tự đăng ký tài khoản Sinh viên mới và tải lên bảng điểm PDF của bạn.
- *Lưu ý bảo mật:* Các nút vào nhanh của **Giảng viên** và **Quản trị viên** đã được ẩn khỏi trang đăng nhập công khai và không công bố thông tin đăng nhập nội bộ trên kho mã nguồn mở.

### Cách 2: Chạy đầy đủ cục bộ trên Windows (Web cổng `8080` + E5 `1024-d` cổng `8090`)

**Yêu cầu hệ thống:** Windows 10/11 (PowerShell 5.1+), Python `3.11` hoặc `3.12`, RAM khuyến nghị `≥ 8 GB` (máy RAM thấp hơn có thể đổi `model` trong `ai_service/config.json` sang `intfloat/multilingual-e5-small`).

1. **Cài đặt Service E5 (chỉ cần chạy 1 lần duy nhất):**
   ```powershell
   git clone https://github.com/daohoangphat/vlu-career-ai.git
   cd vlu-career-ai
   .\ai_service\cai_dat_e5.bat
   ```
   Script sẽ tạo môi trường ảo `ai_service\.venv`, cài đặt `PyTorch CPU` + `FastAPI` + `sentence-transformers` và tải sẵn mô hình `multilingual-e5-large-instruct` vào `ai_service\hf_cache`.

2. **Khởi chạy toàn bộ hệ thống (1 chạm):**
   ```powershell
   .\start.bat
   ```
   Hệ thống tự mở đồng thời **Service E5 (`http://127.0.0.1:8090`)** và **Web Server + Reverse Proxy (`http://localhost:8080`)**. Mở trình duyệt tại **`http://localhost:8080`**.

3. **Gắn khóa Google Gemini API (tùy chọn — để bật Vision OCR & Chatbot Gemini):**
   - Tạo khóa miễn phí dạng `AIza...` tại [Google AI Studio](https://aistudio.google.com/apikey).
   - Đăng nhập **Quản trị viên → Cấu hình Hệ thống AI**, dán khóa và bấm **Lưu cấu hình** (hoặc tạo tệp `database/secret.local.json` với nội dung `{"geminiApiKey": "AIza..."}`).

### Cách 3: Chạy nhanh chỉ Web (không cần cài Python / E5)
```powershell
powershell -ExecutionPolicy Bypass -File .\server.ps1 -Port 8080
```
Hệ thống tự động sử dụng **BM25** cho tầng truy xuất và vẫn chạy đầy đủ mọi chức năng lõi.

### Kiểm chứng thực nghiệm chế độ Strict HITL (dành cho đối chiếu số liệu báo cáo)
```powershell
# Chạy đối chiếu đúng các ánh xạ đã được chuyên gia duyệt (onlyApprovedMappings = true, tắt suy luận tên môn)
.\ai_service\.venv\Scripts\python.exe .\scripts\run_pilot_approved_experiment.py --mode approved-only
```

---

## Triển khai lên Vercel

Dự án đã được cấu hình sẵn trong `vercel.json` để triển khai trọn bộ **Frontend + Gemini Proxy + Serverless E5 ONNX** chỉ với 1 bước:

1. Kết nối repository lên **Vercel** (hoặc dùng `vercel --prod`).
2. Vào **Project Settings → Environment Variables**, thêm biến môi trường:
   ```text
   GEMINI_API_KEY = AIza...
   ```
3. **Redeploy** để kích hoạt `/api/gemini` và `/api/e5` (Fluid Compute).

---

## Bảo mật & Quyền riêng tư

Dự án vận dụng các nguyên tắc tối thiểu hóa dữ liệu và bảo vệ thông tin cá nhân theo **Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15**:
- **Tách biệt hoàn toàn bí mật (Secret Isolation):** Khóa Gemini không bao giờ lưu trong `database/vlu_career_db.json`; bản Local tách riêng vào `database/secret.local.json` (đã thêm vào `.gitignore`), bản Cloud chỉ lưu trong Vercel Environment Variables và gọi qua Serverless Proxy `/api/gemini`.
- **Ẩn danh PII tự động trước khi gọi LLM:** Bộ lọc tự động loại bỏ Họ tên, MSSV, Email và thông tin định danh khỏi bảng điểm và payload gửi lên Google Gemini (bật mặc định).
- **Khóa truy cập công khai:** Đăng ký công khai chỉ mở cho vai trò Sinh viên; tính năng vào nhanh (`quick-login`) chỉ chấp nhận tài khoản mẫu Sinh viên.
- **Hướng nâng cấp triển khai quy mô toàn trường:** Chuyển kho dữ liệu JSON/CSV sang **PostgreSQL + pgvector**, tích hợp đăng nhập một lần **SSO Microsoft 365 VLU**, xác thực JWT và băm mật khẩu phía máy chủ, lưu nhật ký kiểm toán (`audit log`) và đồng ý xử lý dữ liệu.

---

## Nhóm thực hiện & Thông tin đề tài

- **Đề tài:** Xây dựng hệ thống gợi ý vị trí việc làm ứng dụng trí tuệ nhân tạo dựa trên hồ sơ năng lực học tập của sinh viên
- **Chuyên ngành:** Hệ thống Thông tin — Khoa Điện - Điện tử và Máy tính, Trường Đại học Văn Lang
- **Giảng viên hướng dẫn:** ThS. Nguyễn Đắc Quỳnh Mi
- **Nhóm tác giả:** Đào Hoàng Phát · Nguyễn Thanh Phong
