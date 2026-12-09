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
