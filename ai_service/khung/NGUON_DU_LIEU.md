# Gói dữ liệu khung năng lực THẬT cho vlu-career-ai

Chuẩn bị ngày 09/12/2026. Mọi file đều có mã gốc của khung, không có mã tự đặt.
Nguồn gốc: dữ liệu đã tải và xử lý trong `D:\đồ án\datn-ai` (chỉ sao chép, không sửa), cộng với script tải ESCO đa ngành.

## Thư mục
- `scripts/nghe_chuan.json`: ghép 13 nghề của hệ thống (jobRoles.id) với nghề ESCO và mã O*NET-SOC, kèm tên nhóm nghề trong dữ liệu JD.
- `scripts/chuan_bi_offline.py`: tạo lại toàn bộ `du_lieu/` từ datn-ai (không cần mạng).
- `scripts/tai_esco_da_nganh.py`: tải ESCO cho các nghề còn thiếu (cần mạng, không cần key, 1 request/giây, có cache).
- `cache/esco_cache.json`: phản hồi ESCO API đã tải, để không gọi lại.
- `du_lieu/`: dữ liệu để nạp vào hệ thống.

## Các file trong du_lieu/
| File | Nội dung | Cột chính |
|---|---|---|
| esco_skills.csv | Kỹ năng/kiến thức ESCO (hiện 295, sẽ tăng sau khi chạy tai_esco_da_nganh.py) | ma (ESCO_ + 8 ký tự UUID), uri (URI chính thức), ten_en, mo_ta_en, loai K/S/A, reuse_level, skill_type |
| esco_nghe_kynang.csv | Nghề ESCO → kỹ năng, theo nghề của hệ thống | role_id, nghe_esco, uri_nghe, ma_ky_nang, ten_ky_nang, quan_he (essential/optional) |
| onet_ksa.csv | 120 mục Knowledge/Skills/Abilities của O*NET 31.0 | ma (ONET_ + Element ID gốc, vd ONET_2.A.1.b), element_id, ten_en, mo_ta_en, loai, uri |
| onet_nghe_ksa.csv | Mức quan trọng/mức độ của từng K/S/A cho 13 nghề (2.400 dòng) | role_id, ma_onet, ten_nghe_onet, ma_ksa, importance_1_5, level_0_7 |
| is2020_competencies.csv | 189 năng lực IS2020 (chỉ ngành HTTT) | ma (IS2020_xxx), ten_en, mo_ta_en, loai, muc_bloom, competency_area |
| jd_HTTT.jsonl | 397 tin tuyển dụng thật (TopDev, VietJobs) ngành HTTT, có url gốc | id, vi_tri, nhom_nghe, cong_ty, mo_ta, yeu_cau, url, nguon, ngay_dang |
| jd_ksa_HTTT.csv | Ánh xạ JD → kỹ năng thật (1.394 ánh xạ, 379 JD) | jd_id, nhom_nghe, ma_ksa, muc_yeu_cau, bang_chung, trang_thai |
| jd_prevalence_HTTT.csv | % JD của mỗi nghề cần từng kỹ năng, TÍNH từ jd_ksa_HTTT.csv | role_id, ma_ksa, so_jd_co_ky_nang, tong_jd_cua_nghe, prevalence_pct, muc_yeu_cau_tb_0_3 |
| clo_HTTT.csv | 60 CLO trích từ 12 đề cương thật (có tên file đề cương) | ma_hp, ma_clo, noi_dung, muc_bloom, nguon |
| clo_ksa_HTTT.csv | Ánh xạ 60 CLO → kỹ năng thật (e5 + Gemini) | ma_clo, ma_ksa, muc_do, diem_e5, ly_do, trang_thai |

## Lưu ý về chất lượng dữ liệu
- Ánh xạ JD → kỹ năng: 1.222 ánh xạ do e5 tự động, 172 do e5 + Gemini, CHƯA có ánh xạ nào được chuyên gia duyệt. 60 ánh xạ CLO cũng đang "chờ duyệt".
- Chỉ ngành HTTT có JD thật. Các ngành khác chỉ có yêu cầu theo khung chuẩn ESCO/O*NET.
- O*NET không có nghề "mobile developer" riêng, nên dùng Software Developers (15-1252.00).

## Giấy phép, ghi nguồn trong báo cáo
- ESCO: © European Union, ESCO classification, European Commission. Tái sử dụng theo Quyết định 2011/833/EU.
- O*NET 31.0 Database: U.S. Department of Labor, Employment and Training Administration (USDOL/ETA), CC BY 4.0.
- IS2020: Joint ACM/AIS IS2020 Task Force, "IS2020: A Competency Model for Undergraduate Programs in Information Systems", 2020.

## Bổ sung v2 — Ánh xạ JD theo câu, Yêu cầu nghề v2 & Bảng kỹ năng tương đương (10/12/2026)

### 1. Ánh xạ lại 397 JD ngành HTTT theo từng câu yêu cầu (`ai_service/khung/anh_xa_jd_v2.py`)
- Nguồn gốc giữ nguyên: `D:\đồ án\khung-that\du_lieu\jd_HTTT.jsonl` (`397` JD thật TopDev & VietJobs; tách `yeu_cau` và `mo_ta`, bỏ `quyen_loi`).
- Tách được `6.868` câu yêu cầu (`6.166` câu duy nhất), lọc bỏ lương/phúc lợi/địa điểm/câu chỉ có số năm kinh nghiệm.
- Mã hóa từng câu phía truy vấn bằng `intfloat/multilingual-e5-large-instruct` với chỉ dẫn `Given a job requirement sentence, retrieve the skill, knowledge or competence it requires`, so với `1.131` vector kỹ năng thật (giữ tối đa 3 kỹ năng/câu có `cos >= 0,86` → `15.577` lượt, `14.067` cặp duy nhất).
- Toàn bộ cặp được Gemini kiểm định (giữ `10.959` lượt, loại `4.617` lượt, cache tại `ai_service/khung/cache/kiem_tra_jd_v2.json`), gộp thêm `150` dòng `cho_duyet` cũ → `ai_service/khung/out/jd_ksa_v2.csv` (`11.109` dòng, `397/397` JD có ít nhất 1 kỹ năng).

### 2. Công thức Yêu cầu nghề v2 (`ai_service/khung/tinh_yeu_cau_nghe.py`)
- Mỗi nghề chuẩn hóa **đúng 15 kỹ năng** (`>= 9` kỹ năng chuyên môn, `<= 4` kỹ năng mềm chung, `<= 2` năng lực O*NET `1.A`, `<= 5` mục cùng nhóm IS2020), khử trùng nghĩa khi hai kỹ năng trong cùng nghề có `cos >= 0,92` (ưu tiên `JD%` cao hơn, rồi `ESCO > IS2020 > O*NET`).
- **Điểm chọn (`prevalence` ghi vào DB):**
  - `JD%` = số JD duy nhất có kỹ năng / tổng JD của nghề (không đếm trùng JD).
  - `Std%` = `100` nếu là ESCO essential, `60` nếu ESCO optional, `importance / 5 × 100` nếu là O*NET.
  - Nghề IT (`>= 20` JD): `0,6 × JD% + 0,4 × Std%`.
  - Nghề IT ít JD (`< 20` JD: `sys_product` 6 JD, `data_eng` 18 JD): `0,3 × JD% + 0,7 × Std%`.
  - Nghề ngoài IT (chưa có JD): ưu tiên `(1) ESCO essential` (xếp hạng theo độ liên quan `e5` với mô tả nghề khi chỉ có 1 nghề ESCO), `(2) O*NET 2.C/2.B imp >= 3,5`, `(3) ESCO optional`; `prevalence = Std%`.
- **Quy tắc kỹ năng cốt lõi (`essential`):**
  - Nghề IT `>= 20` JD: `JD% >= 30%` HOẶC (`ESCO essential` VÀ `JD% >= 10%`).
  - Nghề IT `< 20` JD: `ESCO essential` VÀ (`JD% >= 10%` HOẶC `O*NET imp >= 3,5`).
  - Nghề ngoài IT: `ESCO essential` VÀ độ liên quan `e5` với mô tả nghề thuộc top 8 của nghề.
- **Mức yêu cầu (`requiredLevel`):** trung bình `muc_yeu_cau` theo từng JD (nếu có JD), kế đến `O*NET level / 7 × 3`, dự phòng `2,0` (cốt lõi) / `1,5` (bổ trợ), kẹp trong `[0,5; 3,0]`.

### 3. Bảng kỹ năng tương đương (`ai_service/khung/tao_bang_tuong_duong.py` & `src/engine/equivalence.js`)
- **Xây dựng bảng:** Tập đích `T` gồm `154` kỹ năng duy nhất trong `requiredSkills` của 13 nghề v2; tập nguồn `S` gồm toàn bộ `1.131` kỹ năng thật (`S != T`).
- Mã hóa `T` phía truy vấn (`<nameEn> – <nameVi>`) với chỉ dẫn `Given a job skill requirement, retrieve skills, knowledge or competences that mean the same thing or directly demonstrate it`, so cosine với vector passage trong `ai_service/cache/skill_vectors.npz`. Giữ tối đa `5` nguồn/đích có `cos >= 0,84` (`769` cặp ứng viên).
- **Kiểm định 100% bởi Gemini** (kể cả vùng `cos >= 0,88`, cache tại `ai_service/khung/cache/kiem_tra_tuong_duong.json`): chỉ giữ cặp mà `S` là cùng kỹ năng hoặc phần cốt lõi trực tiếp của `T` → giữ **`339` cặp** (`134/154` đích có `>= 1` nguồn), loại `430` cặp (trong đó `279` cặp ở vùng `cos >= 0,88`).
- **Hệ số quy đổi (`factor`):** `cos >= 0,92 → 1,0`; `0,84 <= cos < 0,92 → 0,6 + 0,4 × (cos − 0,84) / 0,08`; `cos < 0,84 → bỏ`.
- **Áp dụng khi chấm điểm (KHÔNG sửa `src/engine/scoring.js`):** Hàm `applyEquivalences(profileMap, skillEquivalences, jobRoles)` chạy ngay sau `computeCompetencyProfile` và trước `computeJobRecommendations`. Chụp điểm gốc trước (chỉ 1 bước nhảy, không dây chuyền `S → T → U`), không hạ điểm đích, không đổi điểm nguồn, bỏ qua các cặp bị Chuyên gia đánh dấu `status: "rejected"`. Cập nhật lại trực tiếp từ trang Quản trị qua `POST http://localhost:8090/rebuild_equivalences`.
