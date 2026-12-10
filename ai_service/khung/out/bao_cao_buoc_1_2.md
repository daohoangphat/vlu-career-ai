# Báo cáo Bước 1 & Bước 2 — Bảng Kỹ năng Tương đương (e5 + Gemini) & Yêu cầu Nghề v2

## 1. Tổng hợp Bước 1 — Bảng kỹ năng tương đương
- **Tập đích `T` (từ 13 nghề v2):** `163` kỹ năng duy nhất; **Tập nguồn `S`:** `1131` kỹ năng.
- **Ứng viên `cos >= 0.84` (tối đa 5/đích):** `814` cặp (`>= 0.88`: `505` cặp; vùng `[0.84, 0.88)` gửi Gemini: `309` cặp).
- **Kết quả kiểm định Gemini vùng `[0.84, 0.88)`:** giữ **`140`** cặp · loại **`169`** cặp · bỏ do chưa kiểm định/hết quota: **`0`** cặp.
- **Tổng số cặp giữ lại cuối cùng:** **`645`** cặp (`e5`: `505`, `e5+gemini`: `140`).
- **Số kỹ năng đích `T` có `>= 1` nguồn tương đương:** **`162/163`** (99.4%).
- **Phân bố cosine các cặp đã giữ:** `min = 0.8402` · `p50 = 0.887` · `p90 = 0.9029` · `max = 0.9313`.

### Kiểm tra các cặp PHẢI CÓ
1. **accounting → Economics and Accounting / kế toán:** `11` cặp — `ESCO_c5b90c0c` (perform cost accounting activities) → `ESCO_08371fe9` (accounting department processes) [cos=0.8867, f=0.8336]; `ESCO_b5cb259e` (draft accounting procedures) → `ESCO_08371fe9` (accounting department processes) [cos=0.8834, f=0.8168]; `ESCO_ecc18804` (accounting) → `ESCO_08371fe9` (accounting department processes) [cos=0.8794, f=0.7972]; `ESCO_880c54f9` (accounting techniques) → `ESCO_08371fe9` (accounting department processes) [cos=0.8745, f=0.7724]
2. **PHP/HTML/JS/Web → kỹ năng web (IS2020/ESCO):** `7` cặp — `IS2020_WD_6` (Demonstrate skills in server-side (back-end) web application development technologies using a back-end programming language (i.e., Node/Express, Python/Django, etc.)) → `ESCO_69bbd53f` (web programming) [cos=0.9004, f=0.9018]; `IS2020_WD_7` (Create a functioning web application suitable for portfolio presentation including but not limited to skills shown using front-end, back-end, SQL, and current web development tools) → `ESCO_69bbd53f` (web programming) [cos=0.8974, f=0.8872]; `IS2020_WD_5` (Demonstrate skills in client-side (Front-end) web application development technologies including HTML, CSS, JavaScript, and JavaScript libraries.) → `ESCO_69bbd53f` (web programming) [cos=0.8965, f=0.8824]; `IS2020_WD_7` (Create a functioning web application suitable for portfolio presentation including but not limited to skills shown using front-end, back-end, SQL, and current web development tools) → `ESCO_8696aff0` (World Wide Web Consortium standards) [cos=0.871, f=0.7551]
3. **SQL / database management → kỹ năng CSDL nghề IT:** `11` cặp — `IS2020_DIM_4` (Secure a database) → `ESCO_64db87c7` (write database documentation) [cos=0.8845, f=0.8224]; `ESCO_84f58e3d` (create database diagrams) → `ESCO_6c08403c` (design database scheme) [cos=0.9167, f=0.9833]; `IS2020_DIM_2` (Design relational databases) → `ESCO_6c08403c` (design database scheme) [cos=0.8989, f=0.8944]; `IS2020_DIM_4` (Secure a database) → `ESCO_6c08403c` (design database scheme) [cos=0.8877, f=0.8385]
4. **perform market research / marketing → nghiên cứu thị trường / marketing:** `26` cặp — `ESCO_509909a2` (social media marketing techniques) → `ESCO_64e09849` (apply social media marketing) [cos=0.9043, f=0.9216]; `ESCO_9c6e951f` (plan marketing campaign) → `ESCO_64e09849` (apply social media marketing) [cos=0.857, f=0.685]; `ESCO_13e2378e` (implement marketing strategies) → `ESCO_64e09849` (apply social media marketing) [cos=0.8515, f=0.6575]; `ESCO_9c6e951f` (plan marketing campaign) → `ESCO_736ef286` (plan digital marketing) [cos=0.8806, f=0.8032]

### Kiểm tra các cặp KHÔNG ĐƯỢC CÓ
1. **Lập trình ↔ Thể chất/thể thao:** `0` cặp (kỳ vọng `0`)
2. **English Language ↔ Lập trình:** `0` cặp (kỳ vọng `0`)
3. **Thiết kế đồ họa ↔ Thiết kế phần mềm:** `0` cặp (kỳ vọng `0`)

### 40 cặp ngẫu nhiên (`seed = 42`)
| # | Nguồn `S` | Đích `T` | Cos | Factor | Kiểm tra | Lý do |
|---:|---|---|---:|---:|---|---|
| 1 | `ESCO_0dcbf7c5` Chuyển đổi yêu cầu thành nội dung | `ESCO_25f4c955` Thực hiện theo bản yêu cầu sáng tạo (brief) | 0.8674 | 0.7368 | `e5+gemini` | Chuyển đổi yêu cầu thành nội dung chính là thực hiện theo bản yêu cầu. |
| 2 | `ESCO_fe39d4db` Thực hiện nghiên cứu thị trường | `ESCO_0839eea4` Thực hiện nghiên cứu kinh doanh | 0.899 | 0.8949 | `e5` | Độ tương đồng ngữ nghĩa e5 cao (cosine = 0.8990 ≥ 0.88). |
| 3 | `ESCO_7e1f9657` Thực hiện kiểm toán CNTT | `ESCO_7253d98c` Phát triển bộ kịch bản kiểm thử CNTT | 0.8848 | 0.8241 | `e5` | Độ tương đồng ngữ nghĩa e5 cao (cosine = 0.8848 ≥ 0.88). |
| 4 | `ESCO_cd5efa8c` Thực hiện quản lý dự án | `ESCO_6a899482` Quản lý dự án kỹ thuật | 0.8779 | 0.7897 | `e5+gemini` | Quản lý dự án nói chung bao hàm việc quản lý các dự án trong lĩnh vực kỹ thuật. |
| 5 | `ESCO_4cfc7ef6` Quản lý khả năng sinh lời | `ESCO_64be6a06` Khấu hao tài sản | 0.8463 | 0.6314 | `e5+gemini` | Quản lý sinh lời bao hàm việc tính toán và kiểm soát các khoản chi phí như khấu hao. |
| 6 | `IS2020_FIS_8` Giải quyết các bài toán tính toán và thiết kế cơ bản bằng phát triển hệ thống thông tin với phương pháp phù hợp | `ESCO_31c69100` Thực hiện các tính toán toán học phân tích | 0.8833 | 0.8164 | `e5` | Độ tương đồng ngữ nghĩa e5 cao (cosine = 0.8833 ≥ 0.88). |
| 7 | `IS2020_ADP_10` Đặc tả kiến trúc hệ thống phần mềm với các thành phần và phụ thuộc rõ ràng | `ESCO_2450c3b3` Mô hình kiến trúc phần mềm | 0.9185 | 0.9927 | `e5` | Độ tương đồng ngữ nghĩa e5 cao (cosine = 0.9185 ≥ 0.88). |
| 8 | `IS2020_II_7` Khảo sát và đánh giá hạ tầng IT của tổ chức | `ESCO_d0c6d77e` Hạ tầng ICT | 0.8954 | 0.8768 | `e5` | Độ tương đồng ngữ nghĩa e5 cao (cosine = 0.8954 ≥ 0.88). |
| 9 | `ESCO_7d35602d` Quản lý chi phí | `ESCO_21c5790c` Quản lý ngân sách | 0.8735 | 0.7674 | `e5+gemini` | Quản lý chi phí là thành phần cốt lõi và trực tiếp của việc quản lý ngân sách. |
| 10 | `ESCO_24e67151` Liên lạc và làm việc với kiểm toán viên | `ESCO_f14ff4b7` Phối hợp làm việc với các nhà quản lý | 0.9024 | 0.9122 | `e5` | Độ tương đồng ngữ nghĩa e5 cao (cosine = 0.9024 ≥ 0.88). |
| 11 | `IS2020_DIV_4` Sử dụng R hoặc Python để xử lý, lọc và tổng hợp dữ liệu cơ bản | `ESCO_9d0d89be` Công cụ trích xuất, chuyển đổi và nạp dữ liệu | 0.889 | 0.8452 | `e5` | Độ tương đồng ngữ nghĩa e5 cao (cosine = 0.8890 ≥ 0.88). |
| 12 | `IS2020_SAD_2` Thực hiện các hoạt động và giai đoạn trong SDLC | `ESCO_09f2f811` Vòng đời phát triển hệ thống | 0.893 | 0.8651 | `e5` | Độ tương đồng ngữ nghĩa e5 cao (cosine = 0.8930 ≥ 0.88). |
| 13 | `ESCO_f162173b` Quản lý sản xuất tài liệu quảng bá điểm đến | `ESCO_08cdec3b` Phân phối các tài liệu thông tin địa phương | 0.8805 | 0.8024 | `e5` | Độ tương đồng ngữ nghĩa e5 cao (cosine = 0.8805 ≥ 0.88). |
| 14 | `IS2020_ADP_12` Phát triển mã nguồn hiện thực hóa kiến trúc và thiết kế hệ thống | `ESCO_21d2f96d` Lập trình máy tính | 0.8767 | 0.7833 | `e5+gemini` | Phát triển mã nguồn chính là hoạt động lập trình máy tính. |
| 15 | `ESCO_9e06bac6` Giải quyết sự cố hệ thống ICT | `ESCO_6014921e` Các công cụ gỡ lỗi ICT | 0.896 | 0.8802 | `e5` | Độ tương đồng ngữ nghĩa e5 cao (cosine = 0.8960 ≥ 0.88). |
| 16 | `ESCO_13e2378e` Triển khai các chiến lược marketing | `ESCO_64e09849` Áp dụng Social Media Marketing | 0.8515 | 0.6575 | `e5+gemini` | Triển khai chiến lược marketing bao hàm việc áp dụng các chiến lược social media marketing. |
| 17 | `ESCO_797a4416` Phát triển bản mẫu phần mềm | `ESCO_bacbfc27` Thiết kế các bản mẫu (prototypes) | 0.8829 | 0.8146 | `e5` | Độ tương đồng ngữ nghĩa e5 cao (cosine = 0.8829 ≥ 0.88). |
| 18 | `IS2020_FIS_4` Đề xuất kỹ thuật sử dụng thông tin và tri thức cho ra quyết định kinh doanh và giá trị chiến lược | `ESCO_f60c9e52` Đưa ra các quyết định kinh doanh chiến lược | 0.8919 | 0.8594 | `e5` | Độ tương đồng ngữ nghĩa e5 cao (cosine = 0.8919 ≥ 0.88). |
| 19 | `ESCO_56042303` Phân tích quy trình kinh doanh | `ESCO_0839eea4` Thực hiện nghiên cứu kinh doanh | 0.8893 | 0.8465 | `e5` | Độ tương đồng ngữ nghĩa e5 cao (cosine = 0.8893 ≥ 0.88). |
| 20 | `ESCO_0ee94c0a` Các kỹ thuật xác định yêu cầu kinh doanh | `ESCO_d9e5349e` Xác định các yêu cầu kỹ thuật | 0.89 | 0.8501 | `e5` | Độ tương đồng ngữ nghĩa e5 cao (cosine = 0.8900 ≥ 0.88). |
| 21 | `ESCO_0ee94c0a` Các kỹ thuật xác định yêu cầu kinh doanh | `ESCO_56042303` Phân tích quy trình kinh doanh | 0.8996 | 0.8982 | `e5` | Độ tương đồng ngữ nghĩa e5 cao (cosine = 0.8996 ≥ 0.88). |
| 22 | `IS2020_ADP_2` Áp dụng chuyển đổi dữ liệu sử dụng toán tử số học, gán và chuyển vị | `ESCO_9d0d89be` Công cụ trích xuất, chuyển đổi và nạp dữ liệu | 0.8973 | 0.8863 | `e5` | Độ tương đồng ngữ nghĩa e5 cao (cosine = 0.8973 ≥ 0.88). |
| 23 | `IS2020_IP_7` Sử dụng công cụ kiểm thử đơn vị, kiểm thử tích hợp và nghiệm thu | `ESCO_6014921e` Các công cụ gỡ lỗi ICT | 0.8811 | 0.8057 | `e5` | Độ tương đồng ngữ nghĩa e5 cao (cosine = 0.8811 ≥ 0.88). |
| 24 | `IS2020_IMS_1` Áp dụng kỹ năng quản lý chuyên nghiệp để thiết kế và quản lý tổ chức hệ thống thông tin hiệu quả | `ESCO_a80fb090` Quản lý hệ thống thu thập dữ liệu | 0.8829 | 0.8144 | `e5` | Độ tương đồng ngữ nghĩa e5 cao (cosine = 0.8829 ≥ 0.88). |
| 25 | `ESCO_b2f9eb81` chuyển đổi thành đối tượng hoạt hình | `ESCO_eee58e6d` phát triển hoạt ảnh | 0.878 | 0.7902 | `e5+gemini` | Chuyển đổi đối tượng thành hoạt hình là một phần cốt lõi của việc phát triển hoạt ảnh. |
| 26 | `ESCO_209a5498` Các nguyên lý kỹ thuật | `ESCO_72a74f69` Các quy trình kỹ thuật | 0.879 | 0.7949 | `e5+gemini` | Nguyên lý kỹ thuật là nền tảng để thực hiện các quy trình kỹ thuật. |
| 27 | `ESCO_b0a3bb25` Xử lý phân tích trực tuyến (OLAP) | `ESCO_062320e5` Thực hiện phân tích dữ liệu trực tuyến | 0.8857 | 0.8286 | `e5` | Độ tương đồng ngữ nghĩa e5 cao (cosine = 0.8857 ≥ 0.88). |
| 28 | `ESCO_7ff2c668` Sử dụng các kỹ thuật giao tiếp | `ESCO_415abd43` Sử dụng đa dạng các kênh truyền thông | 0.9009 | 0.9043 | `e5` | Độ tương đồng ngữ nghĩa e5 cao (cosine = 0.9009 ≥ 0.88). |
| 29 | `ESCO_71746a0b` Thu thập phản hồi của khách hàng về ứng dụng | `ESCO_89ba58e8` Đo lường phản hồi của khách hàng | 0.9 | 0.9001 | `e5` | Độ tương đồng ngữ nghĩa e5 cao (cosine = 0.9000 ≥ 0.88). |
| 30 | `IS2020_BPM_7` Đánh giá công cụ hỗ trợ lập kế hoạch, thiết kế, phân tích, vận hành và giám sát quy trình | `ESCO_3ce1fe19` Hệ thống hỗ trợ ra quyết định | 0.8826 | 0.8129 | `e5` | Độ tương đồng ngữ nghĩa e5 cao (cosine = 0.8826 ≥ 0.88). |
| 31 | `ESCO_f162173b` Quản lý sản xuất tài liệu quảng bá điểm đến | `ESCO_5f3025b4` Giám sát thiết kế ấn phẩm du lịch | 0.8901 | 0.8505 | `e5` | Độ tương đồng ngữ nghĩa e5 cao (cosine = 0.8901 ≥ 0.88). |
| 32 | `IS2020_IPM_5` Ước tính và kiểm soát chi phí bằng công cụ và quy trình phù hợp | `ESCO_880c54f9` Các kỹ thuật kế toán | 0.8914 | 0.8571 | `e5` | Độ tương đồng ngữ nghĩa e5 cao (cosine = 0.8914 ≥ 0.88). |
| 33 | `IS2020_FIS_8` Giải quyết các bài toán tính toán và thiết kế cơ bản bằng phát triển hệ thống thông tin với phương pháp phù hợp | `ESCO_21d2f96d` Lập trình máy tính | 0.8774 | 0.7871 | `e5+gemini` | Giải quyết các bài toán tính toán thường được thực hiện thông qua lập trình máy tính. |
| 34 | `ESCO_2967e6cf` Kỹ thuật marketing Below-the-line | `ESCO_9242ad54` Các kỹ thuật marketing thương hiệu | 0.8743 | 0.7717 | `e5+gemini` | Marketing Below-the-line là một kỹ thuật marketing thương hiệu cụ thể. |
| 35 | `IS2020_ADP_8` Thực hiện phân tích yêu cầu hệ thống để giải quyết vấn đề hoặc đạt mục tiêu | `ESCO_21fecc8a` Xây dựng đặc tả dự án | 0.8691 | 0.7453 | `e5+gemini` | Phân tích yêu cầu hệ thống là cơ sở trực tiếp để xây dựng đặc tả dự án. |
| 36 | `ESCO_86c8482c` thảo luận về tác phẩm nghệ thuật | `ESCO_8bbf9c69` bối cảnh hóa tác phẩm nghệ thuật | 0.8689 | 0.7445 | `e5+gemini` | Thảo luận về tác phẩm nghệ thuật đòi hỏi bối cảnh hóa tác phẩm. |
| 37 | `ESCO_541cdc23` Phát hiện gian lận | `ESCO_8a326ee1` Xác định các sai sót kế toán | 0.8627 | 0.7133 | `e5+gemini` | Phát hiện gian lận bao gồm việc xác định các sai sót kế toán. |
| 38 | `ESCO_f7b5d916` Thực hiện lập kế hoạch chiến lược | `ESCO_f60c9e52` Đưa ra các quyết định kinh doanh chiến lược | 0.8843 | 0.8215 | `e5` | Độ tương đồng ngữ nghĩa e5 cao (cosine = 0.8843 ≥ 0.88). |
| 39 | `IS2020_BPM_6` Cải tiến và xây dựng quy trình tương lai (TO-BE) bằng cách xử lý điểm nghẽn | `ESCO_713fb616` Triển khai quy trình chất lượng dữ liệu | 0.8855 | 0.8276 | `e5` | Độ tương đồng ngữ nghĩa e5 cao (cosine = 0.8855 ≥ 0.88). |
| 40 | `ESCO_91306a20` Thực hiện quản lý khách hàng | `ESCO_0e0c9c11` Xác định các yêu cầu của khách hàng | 0.8977 | 0.8884 | `e5` | Độ tương đồng ngữ nghĩa e5 cao (cosine = 0.8977 ≥ 0.88). |

## 2. Tổng hợp Bước 2 — Lọc JD & Độ phủ CLO theo 13 nghề mới (13 × 15)
- **Lọc `jd_ksa_HTTT.csv`:** Trước `1394` → Sau **`175`** (`cho_duyet=164`, `tu_dong >= 0.86`=`11`), loại **`1211`** ánh xạ tự động dưới ngưỡng.

| `role_id` | Ngành | Hiện tại (v1, khớp y hệt) | v2 Trực tiếp | v2 Thêm qua tương đương | **v2 Tổng chạm CLO** | Cốt lõi v2 |
|---|---|---:|---:|---:|---:|---:|
| `web_dev` | `cntt_httt` | 6/15 | 0/15 | +9 | **9/15** | 0/15 |
| `it_ba` | `cntt_httt` | 11/15 | 4/15 | +8 | **12/15** | 0/15 |
| `data_analyst` | `cntt_httt` | 4/15 | 3/15 | +6 | **9/15** | 0/15 |
| `software_eng` | `cntt_httt` | 5/15 | 2/15 | +6 | **8/15** | 0/15 |
| `qa_tester` | `cntt_httt` | 4/15 | 0/15 | +4 | **4/15** | 0/15 |
| `data_eng` | `cntt_httt` | 6/13 | 2/15 | +7 | **9/15** | 15/15 |
| `mobile_dev` | `cntt_httt` | 2/14 | 1/15 | +7 | **8/15** | 0/15 |
| `sys_product` | `cntt_httt` | 6/6 | 2/15 | +8 | **10/15** | 15/15 |
| `digital_marketing` | `qtkd_mkt` | 9/15 | 5/15 | +4 | **9/15** | 15/15 |
| `biz_dev_sales` | `qtkd_mkt` | 8/15 | 1/15 | +7 | **8/15** | 15/15 |
| `fin_accountant` | `tc_kt` | 9/15 | 3/15 | +9 | **12/15** | 15/15 |
| `tour_pr_event` | `dl_tt` | 8/15 | 3/15 | +5 | **8/15** | 15/15 |
| `graphic_multimedia` | `tk_nt` | 5/15 | 3/15 | +5 | **8/15** | 15/15 |

## 3. Bảng chi tiết 13 nghề × 15 kỹ năng mới
*(Toàn văn bảng chi tiết cũng được lưu tại `ai_service/khung/out/yeu_cau_nghe_v2.md`)*

# Bảng Yêu cầu Kỹ năng cho 13 Nghề — Phiên bản 2 (13 × 15 kỹ năng)

- Lọc ánh xạ JD HTTT (`jd_ksa_HTTT.csv`): giữ `cho_duyet/da_duyet` hoặc điểm `e5 >= 0.86` → **175/1394** ánh xạ (loại **1211** ánh xạ tự động dưới ngưỡng).
- Công thức IT (`>= 20` JD): `0.6 × JD% + 0.4 × Std%`; IT (`< 20` JD: `sys_product`, `data_eng`): `0.3 × JD% + 0.7 × Std%`.
- Hạn mức 15 kỹ năng/nghề: `>= 9` chuyên môn, `<= 4` mềm chung, `<= 2` O*NET 1.A, `<= 5` cùng nhóm IS2020, khử trùng nghĩa `cos >= 0.92`.

## Lập trình viên Web (Backend / Frontend / Fullstack) (`web_dev` · `cntt_httt` · 148 JD · `jd_that_HTTT`)
*Phân loại:* Chuyên môn `15` · Mềm chung `0` · O*NET 1.A `0` · Cốt lõi `0/15` · Khử trùng nghĩa `60` cặp.

| # | Mã kỹ năng | Tên tiếng Việt | Khung / Loại | JD% | Std% | Prevalence | Essential | Level | Evidence |
|---:|---|---|---|---:|---:|---:|:---:|---:|---|
| 1 | `ESCO_c4b1f326` | Triển khai thiết kế giao diện web (front-end) | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 2 | `ESCO_8696aff0` | Các tiêu chuẩn của Hiệp hội World Wide Web (W3C) | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 3 | `ESCO_69bbd53f` | Lập trình web | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 4 | `ESCO_21d2f96d` | Lập trình máy tính | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 5 | `ESCO_e74f4f21` | Quy trình phát triển nội dung | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 6 | `ESCO_0af062de` | Sử dụng các ngôn ngữ đánh dấu | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 7 | `ESCO_2522a6ce` | Gỡ lỗi phần mềm | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 8 | `ESCO_9d2e926f` | Các công cụ quản lý cấu hình phần mềm | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 9 | `ESCO_71746a0b` | Thu thập phản hồi của khách hàng về ứng dụng | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 10 | `ESCO_797a4416` | Phát triển bản mẫu phần mềm | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 11 | `ESCO_2b7a79e5` | Sử dụng các mẫu thiết kế phần mềm | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 12 | `ESCO_925463a7` | Phần mềm môi trường phát triển tích hợp (IDE) | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 13 | `ESCO_2d6d4784` | Chuyển đổi khái niệm yêu cầu thành thiết kế trực quan | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 14 | `ESCO_f28617ad` | Phân tích đặc tả phần mềm | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 15 | `ESCO_04dfd9fb` | Cung cấp tài liệu kỹ thuật | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |

## Chuyên viên Phân tích Nghiệp vụ (IT Business Analyst) (`it_ba` · `cntt_httt` · 42 JD · `jd_that_HTTT`)
*Phân loại:* Chuyên môn `15` · Mềm chung `0` · O*NET 1.A `0` · Cốt lõi `0/15` · Khử trùng nghĩa `41` cặp.

| # | Mã kỹ năng | Tên tiếng Việt | Khung / Loại | JD% | Std% | Prevalence | Essential | Level | Evidence |
|---:|---|---|---|---:|---:|---:|:---:|---:|---|
| 1 | `ESCO_27ed854c` | Thực hiện phân tích kinh doanh | ESCO / Chuyên môn | 4.8% | 100.0% | 42.9 | Không | 3.0 | JD 2/42 (4.8%); ESCO essential (1/2) |
| 2 | `ESCO_0ee94c0a` | Các kỹ thuật xác định yêu cầu kinh doanh | ESCO / Chuyên môn | 2.4% | 100.0% | 41.4 | Không | 3.0 | JD 1/42 (2.4%); ESCO essential (1/2) |
| 3 | `ESCO_56042303` | Phân tích quy trình kinh doanh | ESCO / Chuyên môn | 2.4% | 100.0% | 41.4 | Không | 3.0 | JD 1/42 (2.4%); ESCO essential (1/2) |
| 4 | `ESCO_b04f377b` | Phân tích các yêu cầu kinh doanh | ESCO / Chuyên môn | 2.4% | 100.0% | 41.4 | Không | 3.0 | JD 1/42 (2.4%); ESCO essential (1/2) |
| 5 | `ESCO_0e0c9c11` | Xác định các yêu cầu của khách hàng | ESCO / Chuyên môn | 2.4% | 100.0% | 41.4 | Không | 3.0 | JD 1/42 (2.4%); ESCO essential (1/2) |
| 6 | `ESCO_98301d4a` | Mô hình hóa quy trình kinh doanh | ESCO / Chuyên môn | 2.4% | 100.0% | 41.4 | Không | 3.0 | JD 1/42 (2.4%); ESCO essential (1/2) |
| 7 | `ESCO_2d6d4784` | Chuyển đổi khái niệm yêu cầu thành thiết kế trực quan | ESCO / Chuyên môn | 2.4% | 100.0% | 41.4 | Không | 2.0 | JD 1/42 (2.4%); ESCO essential (1/2) |
| 8 | `ESCO_48b68726` | Lập báo cáo phân tích chi phí - lợi ích | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/2) |
| 9 | `ESCO_b9bf9e17` | Xác định các yêu cầu pháp lý | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/2) |
| 10 | `ESCO_fa465db3` | Thực hiện nghiên cứu định tính | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/2) |
| 11 | `ESCO_43d1d56b` | Xác định các nhu cầu chưa được phát hiện của tổ chức | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/2) |
| 12 | `ESCO_07e51c60` | Đề xuất giải pháp ICT cho các vấn đề kinh doanh | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/2) |
| 13 | `ESCO_5da3c765` | Phân tích kế hoạch kinh doanh | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/2) |
| 14 | `ESCO_f60c9e52` | Đưa ra các quyết định kinh doanh chiến lược | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/2) |
| 15 | `ESCO_8a43795b` | Phân tích hiệu quả tài chính của doanh nghiệp | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/2) |

## Chuyên viên Phân tích Dữ liệu (Data Analyst / BI) (`data_analyst` · `cntt_httt` · 46 JD · `jd_that_HTTT`)
*Phân loại:* Chuyên môn `15` · Mềm chung `0` · O*NET 1.A `0` · Cốt lõi `0/15` · Khử trùng nghĩa `33` cặp.

| # | Mã kỹ năng | Tên tiếng Việt | Khung / Loại | JD% | Std% | Prevalence | Essential | Level | Evidence |
|---:|---|---|---|---:|---:|---:|:---:|---:|---|
| 1 | `ESCO_4216e465` | Thực hiện khai phá dữ liệu | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 2 | `ESCO_143769cb` | Trí tuệ kinh doanh (Business Intelligence) | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 3 | `ESCO_713fb616` | Triển khai quy trình chất lượng dữ liệu | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 4 | `ESCO_382c11ed` | Áp dụng kỹ thuật phân tích thống kê | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 5 | `ESCO_31c69100` | Thực hiện các tính toán toán học phân tích | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 6 | `ESCO_1e77e42a` | Giải thích dữ liệu hiện tại | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 7 | `ESCO_fecf8a0d` | Mô hình dữ liệu | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 8 | `ESCO_9ff9db9d` | Quản lý dữ liệu | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 9 | `ESCO_79e29b8b` | Thu thập dữ liệu CNTT | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 10 | `ESCO_54c9c155` | Xác định tiêu chí chất lượng dữ liệu | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 11 | `ESCO_07889c08` | Chuẩn hóa dữ liệu | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 12 | `ESCO_4a193795` | Xử lý mẫu dữ liệu | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 13 | `ESCO_c5e8abde` | Dữ liệu phi cấu trúc | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 14 | `ESCO_696e3b5b` | Trích xuất thông tin | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 15 | `ESCO_93aaf65c` | Phân loại thông tin | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |

## Kỹ sư Phần mềm (Software Engineer) (`software_eng` · `cntt_httt` · 27 JD · `jd_that_HTTT`)
*Phân loại:* Chuyên môn `15` · Mềm chung `0` · O*NET 1.A `0` · Cốt lõi `0/15` · Khử trùng nghĩa `63` cặp.

| # | Mã kỹ năng | Tên tiếng Việt | Khung / Loại | JD% | Std% | Prevalence | Essential | Level | Evidence |
|---:|---|---|---|---:|---:|---:|:---:|---:|---|
| 1 | `ESCO_172020d1` | Sử dụng các công cụ kỹ nghệ phần mềm hỗ trợ bởi máy tính | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 2 | `ESCO_72a74f69` | Các quy trình kỹ thuật | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 3 | `ESCO_f28617ad` | Phân tích đặc tả phần mềm | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 4 | `ESCO_be48353d` | Giải thích các yêu cầu kỹ thuật | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 5 | `ESCO_2b7a79e5` | Sử dụng các mẫu thiết kế phần mềm | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 6 | `ESCO_797a4416` | Phát triển bản mẫu phần mềm | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 7 | `ESCO_9d2e926f` | Các công cụ quản lý cấu hình phần mềm | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 8 | `ESCO_2522a6ce` | Gỡ lỗi phần mềm | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 9 | `ESCO_541561bc` | Sử dụng phần mềm vẽ kỹ thuật | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 10 | `ESCO_925463a7` | Phần mềm môi trường phát triển tích hợp (IDE) | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 11 | `ESCO_0b0335f3` | Phát triển các phương pháp chuyển đổi dữ liệu tự động | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 12 | `ESCO_0e0c9c11` | Xác định các yêu cầu của khách hàng | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 13 | `ESCO_6a899482` | Quản lý dự án kỹ thuật | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 14 | `ESCO_8b94aa1e` | Sử dụng các thư viện phần mềm | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |
| 15 | `ESCO_209a5498` | Các nguyên lý kỹ thuật | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |

## Kỹ sư Kiểm thử Phần mềm (QA / QC / Automation Tester) (`qa_tester` · `cntt_httt` · 67 JD · `jd_that_HTTT`)
*Phân loại:* Chuyên môn `15` · Mềm chung `0` · O*NET 1.A `0` · Cốt lõi `0/15` · Khử trùng nghĩa `71` cặp.

| # | Mã kỹ năng | Tên tiếng Việt | Khung / Loại | JD% | Std% | Prevalence | Essential | Level | Evidence |
|---:|---|---|---|---:|---:|---:|:---:|---:|---|
| 1 | `ESCO_913e7e83` | Thực hiện kiểm thử phần mềm | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (3/3) |
| 2 | `ESCO_85f46538` | Các cấp độ kiểm thử phần mềm | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (3/3) |
| 3 | `ESCO_eb3aa8c1` | Tái hiện các lỗi phần mềm từ khách hàng | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (3/3) |
| 4 | `ESCO_561c2525` | Báo cáo kết quả kiểm thử | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (3/3) |
| 5 | `ESCO_b9f16465` | Giải quyết vấn đề một cách tư duy phản biện | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (3/3) |
| 6 | `ESCO_438ff259` | Các lỗi bất thường của phần mềm | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (2/3) |
| 7 | `ESCO_7253d98c` | Phát triển bộ kịch bản kiểm thử CNTT | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/3) |
| 8 | `ESCO_ce354460` | Quản lý kiểm thử hệ thống | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/3) |
| 9 | `ESCO_22b8039c` | Thiết lập các mục tiêu đảm bảo chất lượng | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/3) |
| 10 | `ESCO_f4a85869` | Đánh giá lỗ hổng bảo mật | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/3) |
| 11 | `ESCO_fb7aee4d` | Các chỉ số đo lường phần mềm | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/3) |
| 12 | `ESCO_2450c3b3` | Mô hình kiến trúc phần mềm | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/3) |
| 13 | `ESCO_dad7e408` | Nhận diện điểm yếu hệ thống ICT | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/3) |
| 14 | `ESCO_cbe2c304` | Áp dụng lý thuyết hệ thống công nghệ thông tin | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/3) |
| 15 | `ESCO_cdd8b6b2` | Lý thuyết hệ thống | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/3) |

## Kỹ sư Dữ liệu (Data Engineer) (`data_eng` · `cntt_httt` · 18 JD · `jd_that_HTTT`)
*Phân loại:* Chuyên môn `15` · Mềm chung `0` · O*NET 1.A `0` · Cốt lõi `15/15` · Khử trùng nghĩa `81` cặp.

| # | Mã kỹ năng | Tên tiếng Việt | Khung / Loại | JD% | Std% | Prevalence | Essential | Level | Evidence |
|---:|---|---|---|---:|---:|---:|:---:|---:|---|
| 1 | `ESCO_9d0d89be` | Công cụ trích xuất, chuyển đổi và nạp dữ liệu | ESCO / Chuyên môn | 11.1% | 100.0% | 73.3 | Có | 2.0 | JD 2/18 (11.1%); ESCO essential (1/3) |
| 2 | `ESCO_7369f779` | Vận hành hệ quản trị cơ sở dữ liệu quan hệ | ESCO / Chuyên môn | 11.1% | 100.0% | 73.3 | Có | 2.5 | JD 2/18 (11.1%); ESCO essential (1/3) |
| 3 | `ESCO_9cf681c7` | Ngôn ngữ truy vấn | ESCO / Chuyên môn | 5.6% | 100.0% | 71.7 | Có | 3.0 | JD 1/18 (5.6%); ESCO essential (3/3) |
| 4 | `ESCO_99207709` | Ngôn ngữ truy vấn khung mô tả tài nguyên | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Có | 2.0 | ESCO essential (3/3) |
| 5 | `ESCO_64db87c7` | Viết tài liệu kỹ thuật cơ sở dữ liệu | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Có | 2.0 | ESCO essential (2/3) |
| 6 | `ESCO_9ef0f3a0` | Công cụ phát triển cơ sở dữ liệu | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Có | 2.0 | ESCO essential (2/3) |
| 7 | `ESCO_6c08403c` | Thiết kế lược đồ cơ sở dữ liệu | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Có | 2.0 | ESCO essential (2/3) |
| 8 | `ESCO_c544a9f3` | Báo cáo kết quả phân tích | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Có | 2.0 | ESCO essential (2/3) |
| 9 | `ESCO_713fb616` | Triển khai quy trình chất lượng dữ liệu | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Có | 2.0 | ESCO essential (1/3) |
| 10 | `ESCO_fecf8a0d` | Mô hình dữ liệu | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Có | 2.0 | ESCO essential (1/3) |
| 11 | `ESCO_f9670490` | Phát triển các ứng dụng xử lý dữ liệu | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Có | 2.0 | ESCO essential (1/3) |
| 12 | `ESCO_a80fb090` | Quản lý hệ thống thu thập dữ liệu | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Có | 2.0 | ESCO essential (1/3) |
| 13 | `ESCO_cb5cccc9` | Quản lý các tiêu chuẩn trao đổi dữ liệu | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Có | 2.0 | ESCO essential (1/3) |
| 14 | `ESCO_0b0335f3` | Phát triển các phương pháp chuyển đổi dữ liệu tự động | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Có | 2.0 | ESCO essential (1/3) |
| 15 | `ESCO_79e29b8b` | Thu thập dữ liệu CNTT | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Có | 2.0 | ESCO essential (1/3) |

## Lập trình viên Mobile (iOS / Android / Flutter) (`mobile_dev` · `cntt_httt` · 43 JD · `jd_that_HTTT`)
*Phân loại:* Chuyên môn `15` · Mềm chung `0` · O*NET 1.A `0` · Cốt lõi `0/15` · Khử trùng nghĩa `67` cặp.

| # | Mã kỹ năng | Tên tiếng Việt | Khung / Loại | JD% | Std% | Prevalence | Essential | Level | Evidence |
|---:|---|---|---|---:|---:|---:|:---:|---:|---|
| 1 | `ESCO_21d2f96d` | Lập trình máy tính | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (2/2) |
| 2 | `ESCO_0b0335f3` | Phát triển các phương pháp chuyển đổi dữ liệu tự động | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (2/2) |
| 3 | `ESCO_797a4416` | Phát triển bản mẫu phần mềm | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (2/2) |
| 4 | `ESCO_172020d1` | Sử dụng các công cụ kỹ nghệ phần mềm hỗ trợ bởi máy tính | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (2/2) |
| 5 | `ESCO_2b7a79e5` | Sử dụng các mẫu thiết kế phần mềm | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (2/2) |
| 6 | `ESCO_925463a7` | Phần mềm môi trường phát triển tích hợp (IDE) | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (2/2) |
| 7 | `ESCO_2522a6ce` | Gỡ lỗi phần mềm | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (2/2) |
| 8 | `ESCO_f28617ad` | Phân tích đặc tả phần mềm | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (2/2) |
| 9 | `ESCO_8b94aa1e` | Sử dụng các thư viện phần mềm | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (2/2) |
| 10 | `ESCO_901105f8` | Tạo sơ đồ luồng | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (2/2) |
| 11 | `ESCO_6014921e` | Các công cụ gỡ lỗi ICT | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (2/2) |
| 12 | `ESCO_9d2e926f` | Các công cụ quản lý cấu hình phần mềm | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (2/2) |
| 13 | `ESCO_85c11255` | Giải thích các văn bản kỹ thuật | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (2/2) |
| 14 | `ESCO_976455eb` | hệ điều hành di động | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/2) |
| 15 | `ESCO_71746a0b` | Thu thập phản hồi của khách hàng về ứng dụng | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/2) |

## Phân tích Hệ thống / Product Owner (SA / PO) (`sys_product` · `cntt_httt` · 6 JD · `jd_that_HTTT`)
*Phân loại:* Chuyên môn `15` · Mềm chung `0` · O*NET 1.A `0` · Cốt lõi `15/15` · Khử trùng nghĩa `74` cặp.

| # | Mã kỹ năng | Tên tiếng Việt | Khung / Loại | JD% | Std% | Prevalence | Essential | Level | Evidence |
|---:|---|---|---|---:|---:|---:|:---:|---:|---|
| 1 | `ESCO_09f2f811` | Vòng đời phát triển hệ thống | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Có | 2.0 | ESCO essential (2/2) |
| 2 | `ESCO_d9e5349e` | Xác định các yêu cầu kỹ thuật | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Có | 2.0 | ESCO essential (2/2) |
| 3 | `ESCO_d0c6d77e` | Hạ tầng ICT | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Có | 2.0 | ESCO essential (2/2) |
| 4 | `ESCO_29fb886c` | Lập kế hoạch quản lý sản phẩm | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Có | 2.0 | ESCO essential (1/2) |
| 5 | `ESCO_a47d194d` | Thiết kế hệ thống thông tin | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Có | 2.0 | ESCO essential (1/2) |
| 6 | `ESCO_21fecc8a` | Xây dựng đặc tả dự án | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Có | 2.0 | ESCO essential (1/2) |
| 7 | `ESCO_d6d3fee7` | Sự am hiểu về sản phẩm | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Có | 2.0 | ESCO essential (1/2) |
| 8 | `ESCO_f28617ad` | Phân tích đặc tả phần mềm | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Có | 2.0 | ESCO essential (1/2) |
| 9 | `ESCO_861313ba` | Quản lý hệ thống ICT cũ và các hệ lụy liên quan | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Có | 2.0 | ESCO essential (1/2) |
| 10 | `ESCO_56042303` | Phân tích quy trình kinh doanh | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Có | 2.0 | ESCO essential (1/2) |
| 11 | `ESCO_a8797f21` | Tương tác với người dùng để thu thập yêu cầu | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Có | 2.0 | ESCO essential (1/2) |
| 12 | `ESCO_3ce1fe19` | Hệ thống hỗ trợ ra quyết định | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Có | 2.0 | ESCO essential (1/2) |
| 13 | `ESCO_dad7e408` | Nhận diện điểm yếu hệ thống ICT | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Có | 2.0 | ESCO essential (1/2) |
| 14 | `ESCO_21c5790c` | Quản lý ngân sách | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Có | 2.0 | ESCO essential (1/2) |
| 15 | `ESCO_2450c3b3` | Mô hình kiến trúc phần mềm | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Có | 2.0 | ESCO essential (1/2) |

## Chuyên viên Digital Marketing & Tăng trưởng Thương mại điện tử (`digital_marketing` · `qtkd_mkt` · 0 JD · `khung_chuan_chua_co_JD`)
*Phân loại:* Chuyên môn `15` · Mềm chung `0` · O*NET 1.A `0` · Cốt lõi `15/15` · Khử trùng nghĩa `65` cặp.

| # | Mã kỹ năng | Tên tiếng Việt | Khung / Loại | JD% | Std% | Prevalence | Essential | Level | Evidence |
|---:|---|---|---|---:|---:|---:|:---:|---:|---|
| 1 | `ESCO_fe39d4db` | Thực hiện nghiên cứu thị trường | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (3/4); e5-role 0.830 |
| 2 | `ESCO_736ef286` | Lập kế hoạch Digital Marketing | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/4); e5-role 0.880 |
| 3 | `ESCO_b0560439` | Chiến lược Content Marketing | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/4); e5-role 0.841 |
| 4 | `ESCO_64e09849` | Áp dụng Social Media Marketing | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/4); e5-role 0.814 |
| 5 | `ESCO_6c870993` | Áp dụng tư duy chiến lược | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/4); e5-role 0.804 |
| 6 | `ESCO_415abd43` | Sử dụng đa dạng các kênh truyền thông | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/4); e5-role 0.802 |
| 7 | `ESCO_9c6e951f` | Lập kế hoạch chiến dịch marketing | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.862 |
| 8 | `ESCO_b1272de4` | Hệ thống thương mại điện tử | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.853 |
| 9 | `ESCO_b679ef35` | Phối hợp xây dựng các chiến lược marketing | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.848 |
| 10 | `ESCO_90398aca` | Điều phối các hoạt động trong kế hoạch marketing | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.846 |
| 11 | `ESCO_9242ad54` | Các kỹ thuật marketing thương hiệu | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.839 |
| 12 | `ESCO_eb2ae1c7` | Xây dựng kế hoạch kinh doanh bán hàng trực tuyến | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.838 |
| 13 | `ESCO_b99aa3b8` | Triển khai các chiến lược bán hàng | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.835 |
| 14 | `ESCO_aa7eac5f` | Tích hợp chiến lược marketing với chiến lược tổng thể | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.828 |
| 15 | `ESCO_062320e5` | Thực hiện phân tích dữ liệu trực tuyến | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.827 |

## Chuyên viên Phát triển Kinh doanh & Quản trị Khách hàng (BD / Account) (`biz_dev_sales` · `qtkd_mkt` · 0 JD · `khung_chuan_chua_co_JD`)
*Phân loại:* Chuyên môn `15` · Mềm chung `0` · O*NET 1.A `0` · Cốt lõi `15/15` · Khử trùng nghĩa `41` cặp.

| # | Mã kỹ năng | Tên tiếng Việt | Khung / Loại | JD% | Std% | Prevalence | Essential | Level | Evidence |
|---:|---|---|---|---:|---:|---:|:---:|---:|---|
| 1 | `ESCO_171eee55` | Nghiên cứu mức doanh số của sản phẩm | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (3/3); e5-role 0.809 |
| 2 | `ESCO_e7219848` | Các chiến lược bán hàng | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/3); e5-role 0.834 |
| 3 | `ESCO_b0565bd9` | Lập các báo cáo bán hàng | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/3); e5-role 0.831 |
| 4 | `ESCO_9242ad54` | Các kỹ thuật marketing thương hiệu | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/3); e5-role 0.825 |
| 5 | `ESCO_2dd6ecdf` | Thực hiện phân tích bán hàng | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/3); e5-role 0.800 |
| 6 | `ESCO_9889b795` | Sử dụng phần mềm quản lý quan hệ khách hàng CRM | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.854 |
| 7 | `ESCO_d207a30b` | Xác định các cơ hội kinh doanh mới | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.852 |
| 8 | `ESCO_dc72ad0a` | Xây dựng các mối quan hệ kinh doanh | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.852 |
| 9 | `ESCO_f14ff4b7` | Phối hợp làm việc với các nhà quản lý | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.842 |
| 10 | `ESCO_9f10e94b` | Tối đa hóa doanh thu bán hàng | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.841 |
| 11 | `ESCO_a9c205ef` | Truyền đạt kế hoạch kinh doanh cho các cộng tác viên | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.841 |
| 12 | `ESCO_c753a3b5` | Duy trì hồ sơ khách hàng | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.839 |
| 13 | `ESCO_13e93abd` | Đảm bảo sự tập trung vào khách hàng | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.839 |
| 14 | `ESCO_b679ef35` | Phối hợp xây dựng các chiến lược marketing | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.839 |
| 15 | `ESCO_fe39d4db` | Thực hiện nghiên cứu thị trường | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.838 |

## Kế toán Tổng hợp / Chuyên viên Phân tích Tài chính – Kiểm toán (`fin_accountant` · `tc_kt` · 0 JD · `khung_chuan_chua_co_JD`)
*Phân loại:* Chuyên môn `15` · Mềm chung `0` · O*NET 1.A `0` · Cốt lõi `15/15` · Khử trùng nghĩa `44` cặp.

| # | Mã kỹ năng | Tên tiếng Việt | Khung / Loại | JD% | Std% | Prevalence | Essential | Level | Evidence |
|---:|---|---|---|---:|---:|---:|:---:|---:|---|
| 1 | `ESCO_880c54f9` | Các kỹ thuật kế toán | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/3); e5-role 0.882 |
| 2 | `ESCO_8a326ee1` | Xác định các sai sót kế toán | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/3); e5-role 0.858 |
| 3 | `ESCO_e9030465` | Đính kèm chứng từ vào các giao dịch kế toán | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/3); e5-role 0.848 |
| 4 | `ESCO_08371fe9` | Các quy trình của bộ phận kế toán | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/3); e5-role 0.847 |
| 5 | `ESCO_2ff405ec` | Các quy định về ghi sổ kế toán | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/3); e5-role 0.846 |
| 6 | `ESCO_5f1d1319` | Phân tích và giải thích báo cáo tài chính | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/3); e5-role 0.845 |
| 7 | `ESCO_eaa9727c` | Lập bảng cân đối thử kế toán | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/3); e5-role 0.830 |
| 8 | `ESCO_0839eea4` | Thực hiện nghiên cứu kinh doanh | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/3); e5-role 0.824 |
| 9 | `ESCO_83e97138` | Tuân thủ các nghĩa vụ pháp lý | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/3); e5-role 0.803 |
| 10 | `ESCO_99b163e8` | Định khoản kế toán | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/3); e5-role 0.801 |
| 11 | `ESCO_d669af41` | Pháp luật về thuế | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/3); e5-role 0.797 |
| 12 | `ESCO_7ee4c2ea` | Thống kê | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/3); e5-role 0.777 |
| 13 | `ESCO_64be6a06` | Khấu hao tài sản | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/3); e5-role 0.754 |
| 14 | `ESCO_8a43795b` | Phân tích hiệu quả tài chính của doanh nghiệp | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.867 |
| 15 | `ESCO_faf8943c` | Duy trì hồ sơ tài chính | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.857 |

## Chuyên viên Điều hành Du lịch – Khách sạn / PR & Tổ chức Sự kiện (`tour_pr_event` · `dl_tt` · 0 JD · `khung_chuan_chua_co_JD`)
*Phân loại:* Chuyên môn `15` · Mềm chung `0` · O*NET 1.A `0` · Cốt lõi `15/15` · Khử trùng nghĩa `66` cặp.

| # | Mã kỹ năng | Tên tiếng Việt | Khung / Loại | JD% | Std% | Prevalence | Essential | Level | Evidence |
|---:|---|---|---|---:|---:|---:|:---:|---:|---|
| 1 | `ESCO_acd11c45` | Cung cấp các sản phẩm tùy chỉnh | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/4); e5-role 0.816 |
| 2 | `ESCO_75dfe1ee` | Duy trì dịch vụ khách hàng | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/4); e5-role 0.809 |
| 3 | `ESCO_0ff99f51` | Tuân thủ quy định an toàn vệ sinh thực phẩm | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/4); e5-role 0.807 |
| 4 | `ESCO_89ba58e8` | Đo lường phản hồi của khách hàng | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/4); e5-role 0.796 |
| 5 | `ESCO_6a8e9cfe` | Phát triển sản phẩm du lịch | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.875 |
| 6 | `ESCO_15b7d066` | Giám sát việc sắp xếp chuyến đi | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.875 |
| 7 | `ESCO_5f3025b4` | Giám sát thiết kế ấn phẩm du lịch | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.874 |
| 8 | `ESCO_35b8ed9a` | Thiết kế các gói chương trình du lịch | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.869 |
| 9 | `ESCO_c97ba966` | Xây dựng mạng lưới liên kết với nhà cung cấp dịch vụ du lịch | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.856 |
| 10 | `ESCO_2111dff8` | Điều phối sự kiện | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.851 |
| 11 | `ESCO_08cdec3b` | Phân phối các tài liệu thông tin địa phương | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.847 |
| 12 | `ESCO_3c834f6e` | Phát triển các chiến lược truyền thông | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.847 |
| 13 | `ESCO_d8f5acd1` | Đàm phán giá dịch vụ du lịch | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.845 |
| 14 | `ESCO_7edc05fe` | Thực hiện các hoạt động quan hệ công chúng | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.841 |
| 15 | `ESCO_720a8d7e` | Giám sát nhân sự sự kiện | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.840 |

## Chuyên viên Thiết kế Đồ họa, Thương hiệu & Đa phương tiện (Graphic / UI / Motion) (`graphic_multimedia` · `tk_nt` · 0 JD · `khung_chuan_chua_co_JD`)
*Phân loại:* Chuyên môn `15` · Mềm chung `0` · O*NET 1.A `0` · Cốt lõi `15/15` · Khử trùng nghĩa `41` cặp.

| # | Mã kỹ năng | Tên tiếng Việt | Khung / Loại | JD% | Std% | Prevalence | Essential | Level | Evidence |
|---:|---|---|---|---:|---:|---:|:---:|---:|---|
| 1 | `ESCO_7fb699d9` | Thiết kế đồ họa | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/3); e5-role 0.898 |
| 2 | `ESCO_7378b8c3` | Thích ứng với các loại hình truyền thông | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/3); e5-role 0.823 |
| 3 | `ESCO_25f4c955` | Thực hiện theo bản yêu cầu sáng tạo (brief) | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/3); e5-role 0.798 |
| 4 | `ESCO_7d092d81` | Hoàn thành dự án trong phạm vi ngân sách | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/3); e5-role 0.785 |
| 5 | `ESCO_8afe68ff` | Đồ họa chuyển động | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.870 |
| 6 | `ESCO_90e3b759` | tạo hình ảnh bằng bút và giấy | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.868 |
| 7 | `ESCO_eee58e6d` | phát triển hoạt ảnh | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.866 |
| 8 | `ESCO_2d6d4784` | Chuyển đổi khái niệm yêu cầu thành thiết kế trực quan | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.865 |
| 9 | `ESCO_8c4c49d4` | Phát triển các ý tưởng sáng tạo | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.848 |
| 10 | `ESCO_1bc718b6` | Sử dụng các phần mềm sáng tạo | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.848 |
| 11 | `ESCO_b2f9eb81` | chuyển đổi thành đối tượng hoạt hình | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.824 |
| 12 | `ESCO_c46cf6f9` | Chế bản điện tử | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.822 |
| 13 | `ESCO_bacbfc27` | Thiết kế các bản mẫu (prototypes) | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.821 |
| 14 | `ESCO_9ce670ec` | Đặc tả phần mềm CNTT-TT | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.818 |
| 15 | `ESCO_8bbf9c69` | bối cảnh hóa tác phẩm nghệ thuật | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.814 |


## 4. Các giả định & điểm lưu ý minh bạch
1. **Điểm e5 của dòng `tu_dong` trong `jd_ksa_HTTT.csv`:** Ở 1.222 dòng `trang_thai = tu_dong`, cột `ung_vien_e5` để trống và điểm e5 nằm ngay đầu cột `bang_chung` dạng `e5 0.868: ...`. Script đọc `ung_vien_e5` trước, nếu trống thì trích từ đầu `bang_chung` theo đúng ngưỡng `>= 0.86`.
2. **Hiệu ứng ngưỡng `e5 >= 0.86` trên các nghề IT ít `cho_duyet`:** Sau lọc `e5 >= 0.86`, `data_analyst` và `qa_tester` còn `0` ánh xạ JD, `web_dev` còn `7`, `mobile_dev` còn `3`, `software_eng` còn `2`. Do đó theo công thức `essential = JD% >= 40 OR (ESCO essential AND JD% >= 20)` của mục 4.1, các nghề `web_dev`, `data_analyst`, `software_eng`, `qa_tester`, `mobile_dev` hiện có `0` kỹ năng `essential` (tất cả là `optional`, trọng số `0.75`); còn `it_ba`, `data_eng`, `sys_product` có đầy đủ kỹ năng `essential`. Điểm chọn `0.6*JD% + 0.4*Std%` vẫn chọn đúng 15 kỹ năng sát nghề dựa trên `Std%` (ESCO/O*NET) + độ liên quan e5 với mô tả nghề.
3. **Thứ tự thực hiện Bước 1 & 2:** Chạy Bước 2 trước (dùng cosine passage×passage từ `skill_vectors.npz` để khử trùng nghĩa `cos >= 0.92` và gọi `/embed` mô tả nghề để xếp hạng ESCO essential), sau đó chạy Bước 1 trên đúng tập đích `T` mới của 13 nghề v2.
4. **Trạng thái Gemini:** Hoàn tất kiểm định 100% vùng `[0.84, 0.88)` (`309` cặp, giữ `140`, loại `169`).