# Bảng Yêu cầu Kỹ năng cho 13 Nghề — Phiên bản 2 (13 × 15 kỹ năng)

- Nguồn ánh xạ JD HTTT: `ai_service/khung/out/jd_ksa_v2.csv` (**11109** dòng ánh xạ theo câu từ 397 JD thật, đã gộp `cho_duyet` cũ, không đếm trùng JD).
- Công thức IT (`>= 20` JD): `0.6 × JD% + 0.4 × Std%`; IT (`< 20` JD: `sys_product`, `data_eng`): `0.3 × JD% + 0.7 × Std%`.
- Quy tắc cốt lõi (`essential`): IT `>= 20 JD` dùng `JD% >= 30.0% OR (ESCO essential AND JD% >= 10.0%)`; IT `< 20 JD` dùng `ESCO essential AND (JD% >= 10.0% OR O*NET imp >= 3.5)`; ngoài IT dùng `ESCO essential AND top 8 liên quan e5 với mô tả nghề`.
- Hạn mức 15 kỹ năng/nghề: `>= 9` chuyên môn, `<= 4` mềm chung, `<= 2` O*NET 1.A, `<= 5` cùng nhóm IS2020, khử trùng nghĩa `cos >= 0.92`.

## Lập trình viên Web (Backend / Frontend / Fullstack) (`web_dev` · `cntt_httt` · 148 JD · `jd_that_HTTT`)
*Phân loại:* Chuyên môn `14` · Mềm chung `1` · O*NET 1.A `0` · Cốt lõi `6/15` · Khử trùng nghĩa `130` cặp.

| # | Mã kỹ năng | Tên tiếng Việt | Khung / Loại | JD% | Std% | Prevalence | Essential | Level | Evidence |
|---:|---|---|---|---:|---:|---:|:---:|---:|---|
| 1 | `ESCO_c4b1f326` | Triển khai thiết kế giao diện web (front-end) | ESCO / Chuyên môn | 25.7% | 100.0% | 55.4 | Có | 2.2 | JD 38/148 (25.7%); ESCO essential (1/1) |
| 2 | `ESCO_2522a6ce` | Gỡ lỗi phần mềm | ESCO / Chuyên môn | 22.3% | 100.0% | 53.4 | Có | 2.0 | JD 33/148 (22.3%); ESCO essential (1/1) |
| 3 | `IS2020_WD_7` | Tạo ứng dụng web hoàn chỉnh phù hợp để trình bày danhportfolio | IS2020 / Chuyên môn | 84.5% | 0.0% | 50.7 | Có | 2.3 | JD 125/148 (84.5%) |
| 4 | `ONET_2.B.3.e` | Lập trình | ONET / Chuyên môn | 28.4% | 82.4% | 50.0 | Không | 2.3 | JD 42/148 (28.4%); O*NET imp 4.12 |
| 5 | `ESCO_04dfd9fb` | Cung cấp tài liệu kỹ thuật | ESCO / Chuyên môn | 10.1% | 100.0% | 46.1 | Có | 2.0 | JD 15/148 (10.1%); ESCO essential (1/1) |
| 6 | `ONET_2.A.1.d` | Kỹ năng nói | ONET / Mềm | 29.7% | 65.0% | 43.8 | Không | 2.0 | JD 44/148 (29.7%); O*NET imp 3.25 |
| 7 | `ESCO_9d2e926f` | Các công cụ quản lý cấu hình phần mềm | ESCO / Chuyên môn | 6.1% | 100.0% | 43.7 | Không | 2.0 | JD 9/148 (6.1%); ESCO essential (1/1) |
| 8 | `IS2020_ADP_12` | Phát triển mã nguồn hiện thực hóa kiến trúc và thiết kế hệ thống | IS2020 / Chuyên môn | 72.3% | 0.0% | 43.4 | Có | 2.4 | JD 107/148 (72.3%) |
| 9 | `ONET_2.C.3.a` | Máy tính và Điện tử | ONET / Chuyên môn | 13.5% | 87.6% | 43.1 | Không | 1.8 | JD 20/148 (13.5%); O*NET imp 4.38 |
| 10 | `ESCO_71746a0b` | Thu thập phản hồi của khách hàng về ứng dụng | ESCO / Chuyên môn | 3.4% | 100.0% | 42.0 | Không | 2.0 | JD 5/148 (3.4%); ESCO essential (1/1) |
| 11 | `ESCO_797a4416` | Phát triển bản mẫu phần mềm | ESCO / Chuyên môn | 2.0% | 100.0% | 41.2 | Không | 1.3 | JD 3/148 (2.0%); ESCO essential (1/1) |
| 12 | `ESCO_925463a7` | Phần mềm môi trường phát triển tích hợp (IDE) | ESCO / Chuyên môn | 2.0% | 100.0% | 41.2 | Không | 2.0 | JD 3/148 (2.0%); ESCO essential (1/1) |
| 13 | `ESCO_8b94aa1e` | Sử dụng các thư viện phần mềm | ESCO / Chuyên môn | 2.0% | 100.0% | 41.2 | Không | 2.0 | JD 3/148 (2.0%); ESCO essential (1/1) |
| 14 | `IS2020_WD_6` | Thể hiện kỹ năng phát triển Back-end sử dụng ngôn ngữ lập trình phía máy chủ | IS2020 / Chuyên môn | 68.2% | 0.0% | 40.9 | Có | 2.3 | JD 101/148 (68.2%) |
| 15 | `ESCO_8696aff0` | Các tiêu chuẩn của Hiệp hội World Wide Web (W3C) | ESCO / Chuyên môn | 1.4% | 100.0% | 40.8 | Không | 3.0 | JD 2/148 (1.4%); ESCO essential (1/1) |

## Chuyên viên Phân tích Nghiệp vụ (IT Business Analyst) (`it_ba` · `cntt_httt` · 42 JD · `jd_that_HTTT`)
*Phân loại:* Chuyên môn `13` · Mềm chung `1` · O*NET 1.A `1` · Cốt lõi `9/15` · Khử trùng nghĩa `92` cặp.

| # | Mã kỹ năng | Tên tiếng Việt | Khung / Loại | JD% | Std% | Prevalence | Essential | Level | Evidence |
|---:|---|---|---|---:|---:|---:|:---:|---:|---|
| 1 | `ESCO_0ee94c0a` | Các kỹ thuật xác định yêu cầu kinh doanh | ESCO / Chuyên môn | 52.4% | 100.0% | 71.4 | Có | 2.1 | JD 22/42 (52.4%); ESCO essential (1/2) |
| 2 | `ESCO_a8797f21` | Tương tác với người dùng để thu thập yêu cầu | ESCO / Chuyên môn | 47.6% | 100.0% | 68.6 | Có | 2.1 | JD 20/42 (47.6%); ESCO essential (1/2) |
| 3 | `ESCO_f14ff4b7` | Phối hợp làm việc với các nhà quản lý | ESCO / Chuyên môn | 31.0% | 100.0% | 58.6 | Có | 1.8 | JD 13/42 (31.0%); ESCO essential (1/2) |
| 4 | `ONET_2.A.1.d` | Kỹ năng nói | ONET / Mềm | 42.9% | 80.0% | 57.7 | Có | 2.2 | JD 18/42 (42.9%); O*NET imp 4.00 |
| 5 | `ESCO_b04f377b` | Phân tích các yêu cầu kinh doanh | ESCO / Chuyên môn | 19.0% | 100.0% | 51.4 | Có | 2.2 | JD 8/42 (19.0%); ESCO essential (1/2) |
| 6 | `ESCO_56042303` | Phân tích quy trình kinh doanh | ESCO / Chuyên môn | 16.7% | 100.0% | 50.0 | Có | 2.1 | JD 7/42 (16.7%); ESCO essential (1/2) |
| 7 | `ESCO_8bc75dce` | Tư vấn cải thiện hiệu quả hoạt động | ESCO / Chuyên môn | 9.5% | 100.0% | 45.7 | Không | 2.0 | JD 4/42 (9.5%); ESCO essential (1/2) |
| 8 | `IS2020_BPM_7` | Đánh giá công cụ hỗ trợ lập kế hoạch, thiết kế, phân tích, vận hành và giám sát quy trình | IS2020 / Chuyên môn | 76.2% | 0.0% | 45.7 | Có | 2.2 | JD 32/42 (76.2%) |
| 9 | `ONET_2.B.3.a` | Phân tích vận hành | ONET / Chuyên môn | 35.7% | 60.0% | 45.4 | Có | 2.5 | JD 15/42 (35.7%); O*NET imp 3.00 |
| 10 | `ESCO_385479b7` | Cung cấp tài liệu hướng dẫn người dùng | ESCO / Chuyên môn | 35.7% | 60.0% | 45.4 | Có | 2.0 | JD 15/42 (35.7%); ESCO optional (1/2) |
| 11 | `ESCO_27ed854c` | Thực hiện phân tích kinh doanh | ESCO / Chuyên môn | 7.1% | 100.0% | 44.3 | Không | 2.5 | JD 3/42 (7.1%); ESCO essential (1/2) |
| 12 | `ESCO_6a7792a9` | Xây dựng mô hình quy trình kinh doanh | ESCO / Chuyên môn | 7.1% | 100.0% | 44.3 | Không | 2.5 | JD 3/42 (7.1%); ESCO essential (1/2) |
| 13 | `ESCO_2d6d4784` | Chuyển đổi khái niệm yêu cầu thành thiết kế trực quan | ESCO / Chuyên môn | 4.8% | 100.0% | 42.9 | Không | 2.0 | JD 2/42 (4.8%); ESCO essential (1/2) |
| 14 | `ONET_2.B.2.i` | Giải quyết vấn đề phức tạp | ONET / Chuyên môn | 21.4% | 73.8% | 42.4 | Không | 2.3 | JD 9/42 (21.4%); O*NET imp 3.69 |
| 15 | `ONET_1.A.1.a.4` | Khả năng diễn đạt bằng văn bản | ONET / O*NET 1.A | 21.4% | 73.8% | 42.4 | Không | 2.2 | JD 9/42 (21.4%); O*NET imp 3.69 |

## Chuyên viên Phân tích Dữ liệu (Data Analyst / BI) (`data_analyst` · `cntt_httt` · 46 JD · `jd_that_HTTT`)
*Phân loại:* Chuyên môn `12` · Mềm chung `2` · O*NET 1.A `1` · Cốt lõi `7/15` · Khử trùng nghĩa `75` cặp.

| # | Mã kỹ năng | Tên tiếng Việt | Khung / Loại | JD% | Std% | Prevalence | Essential | Level | Evidence |
|---:|---|---|---|---:|---:|---:|:---:|---:|---|
| 1 | `ESCO_4216e465` | Thực hiện khai phá dữ liệu | ESCO / Chuyên môn | 84.8% | 100.0% | 90.9 | Có | 2.1 | JD 39/46 (84.8%); ESCO essential (1/1) |
| 2 | `ESCO_713fb616` | Triển khai quy trình chất lượng dữ liệu | ESCO / Chuyên môn | 37.0% | 100.0% | 62.2 | Có | 2.0 | JD 17/46 (37.0%); ESCO essential (1/1) |
| 3 | `ONET_2.A.1.d` | Kỹ năng nói | ONET / Mềm | 47.8% | 77.6% | 59.7 | Có | 2.1 | JD 22/46 (47.8%); O*NET imp 3.88 |
| 4 | `ESCO_382c11ed` | Áp dụng kỹ thuật phân tích thống kê | ESCO / Chuyên môn | 32.6% | 100.0% | 59.6 | Có | 2.0 | JD 15/46 (32.6%); ESCO essential (1/1) |
| 5 | `ESCO_fecf8a0d` | Mô hình dữ liệu | ESCO / Chuyên môn | 21.7% | 100.0% | 53.0 | Có | 2.1 | JD 10/46 (21.7%); ESCO essential (1/1) |
| 6 | `ESCO_143769cb` | Trí tuệ kinh doanh (Business Intelligence) | ESCO / Chuyên môn | 15.2% | 100.0% | 49.1 | Có | 2.2 | JD 7/46 (15.2%); ESCO essential (1/1) |
| 7 | `ESCO_46ec0033` | Tích hợp dữ liệu CNTT | ESCO / Chuyên môn | 10.9% | 100.0% | 46.5 | Có | 2.0 | JD 5/46 (10.9%); ESCO essential (1/1) |
| 8 | `ESCO_7ee4c2ea` | Thống kê | ESCO / Chuyên môn | 6.5% | 100.0% | 43.9 | Không | 1.0 | JD 3/46 (6.5%); ESCO essential (1/1) |
| 9 | `ESCO_31c69100` | Thực hiện các tính toán toán học phân tích | ESCO / Chuyên môn | 4.3% | 100.0% | 42.6 | Không | 2.5 | JD 2/46 (4.3%); ESCO essential (1/1) |
| 10 | `ESCO_9ff9db9d` | Quản lý dữ liệu | ESCO / Chuyên môn | 2.2% | 100.0% | 41.3 | Không | 2.0 | JD 1/46 (2.2%); ESCO essential (1/1) |
| 11 | `ESCO_696e3b5b` | Trích xuất thông tin | ESCO / Chuyên môn | 2.2% | 100.0% | 41.3 | Không | 2.0 | JD 1/46 (2.2%); ESCO essential (1/1) |
| 12 | `ESCO_9cf681c7` | Ngôn ngữ truy vấn | ESCO / Chuyên môn | 2.2% | 100.0% | 41.3 | Không | 1.0 | JD 1/46 (2.2%); ESCO essential (1/1) |
| 13 | `ONET_1.A.1.a.4` | Khả năng diễn đạt bằng văn bản | ONET / O*NET 1.A | 15.2% | 80.0% | 41.1 | Không | 2.0 | JD 7/46 (15.2%); O*NET imp 4.00 |
| 14 | `ONET_2.A.2.a` | Tư duy phản biện | ONET / Mềm | 15.2% | 77.6% | 40.2 | Không | 2.0 | JD 7/46 (15.2%); O*NET imp 3.88 |
| 15 | `ESCO_1e77e42a` | Giải thích dữ liệu hiện tại | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |

## Kỹ sư Phần mềm (Software Engineer) (`software_eng` · `cntt_httt` · 27 JD · `jd_that_HTTT`)
*Phân loại:* Chuyên môn `15` · Mềm chung `0` · O*NET 1.A `0` · Cốt lõi `7/15` · Khử trùng nghĩa `90` cặp.

| # | Mã kỹ năng | Tên tiếng Việt | Khung / Loại | JD% | Std% | Prevalence | Essential | Level | Evidence |
|---:|---|---|---|---:|---:|---:|:---:|---:|---|
| 1 | `ONET_2.B.3.e` | Lập trình | ONET / Chuyên môn | 44.4% | 80.0% | 58.6 | Có | 2.4 | JD 12/27 (44.4%); O*NET imp 4.00 |
| 2 | `ESCO_f28617ad` | Phân tích đặc tả phần mềm | ESCO / Chuyên môn | 22.2% | 100.0% | 53.3 | Có | 2.0 | JD 6/27 (22.2%); ESCO essential (1/1) |
| 3 | `ESCO_be48353d` | Giải thích các yêu cầu kỹ thuật | ESCO / Chuyên môn | 22.2% | 100.0% | 53.3 | Có | 2.0 | JD 6/27 (22.2%); ESCO essential (1/1) |
| 4 | `ESCO_2522a6ce` | Gỡ lỗi phần mềm | ESCO / Chuyên môn | 22.2% | 100.0% | 53.3 | Có | 2.2 | JD 6/27 (22.2%); ESCO essential (1/1) |
| 5 | `ESCO_04dfd9fb` | Cung cấp tài liệu kỹ thuật | ESCO / Chuyên môn | 14.8% | 100.0% | 48.9 | Có | 2.0 | JD 4/27 (14.8%); ESCO essential (1/1) |
| 6 | `IS2020_ADP_12` | Phát triển mã nguồn hiện thực hóa kiến trúc và thiết kế hệ thống | IS2020 / Chuyên môn | 81.5% | 0.0% | 48.9 | Có | 2.3 | JD 22/27 (81.5%) |
| 7 | `ONET_2.C.3.a` | Máy tính và Điện tử | ONET / Chuyên môn | 11.1% | 95.0% | 44.7 | Không | 1.7 | JD 3/27 (11.1%); O*NET imp 4.75 |
| 8 | `ESCO_9d2e926f` | Các công cụ quản lý cấu hình phần mềm | ESCO / Chuyên môn | 7.4% | 100.0% | 44.4 | Không | 2.0 | JD 2/27 (7.4%); ESCO essential (1/1) |
| 9 | `ESCO_6014921e` | Các công cụ gỡ lỗi ICT | ESCO / Chuyên môn | 7.4% | 100.0% | 44.4 | Không | 3.0 | JD 2/27 (7.4%); ESCO essential (1/1) |
| 10 | `ESCO_797a4416` | Phát triển bản mẫu phần mềm | ESCO / Chuyên môn | 3.7% | 100.0% | 42.2 | Không | 2.0 | JD 1/27 (3.7%); ESCO essential (1/1) |
| 11 | `ESCO_925463a7` | Phần mềm môi trường phát triển tích hợp (IDE) | ESCO / Chuyên môn | 3.7% | 100.0% | 42.2 | Không | 2.0 | JD 1/27 (3.7%); ESCO essential (1/1) |
| 12 | `ESCO_6a899482` | Quản lý dự án kỹ thuật | ESCO / Chuyên môn | 3.7% | 100.0% | 42.2 | Không | 2.0 | JD 1/27 (3.7%); ESCO essential (1/1) |
| 13 | `IS2020_WD_6` | Thể hiện kỹ năng phát triển Back-end sử dụng ngôn ngữ lập trình phía máy chủ | IS2020 / Chuyên môn | 70.4% | 0.0% | 42.2 | Có | 2.4 | JD 19/27 (70.4%) |
| 14 | `ONET_2.B.2.i` | Giải quyết vấn đề phức tạp | ONET / Chuyên môn | 22.2% | 67.6% | 40.4 | Không | 2.0 | JD 6/27 (22.2%); O*NET imp 3.38 |
| 15 | `ESCO_172020d1` | Sử dụng các công cụ kỹ nghệ phần mềm hỗ trợ bởi máy tính | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (1/1) |

## Kỹ sư Kiểm thử Phần mềm (QA / QC / Automation Tester) (`qa_tester` · `cntt_httt` · 67 JD · `jd_that_HTTT`)
*Phân loại:* Chuyên môn `13` · Mềm chung `2` · O*NET 1.A `0` · Cốt lõi `10/15` · Khử trùng nghĩa `113` cặp.

| # | Mã kỹ năng | Tên tiếng Việt | Khung / Loại | JD% | Std% | Prevalence | Essential | Level | Evidence |
|---:|---|---|---|---:|---:|---:|:---:|---:|---|
| 1 | `ESCO_5d74614d` | Lập kế hoạch kiểm thử phần mềm | ESCO / Chuyên môn | 85.1% | 100.0% | 91.1 | Có | 2.0 | JD 57/67 (85.1%); ESCO essential (1/3) |
| 2 | `ESCO_7253d98c` | Phát triển bộ kịch bản kiểm thử CNTT | ESCO / Chuyên môn | 74.6% | 100.0% | 84.8 | Có | 2.0 | JD 50/67 (74.6%); ESCO essential (1/3) |
| 3 | `ESCO_eb3aa8c1` | Tái hiện các lỗi phần mềm từ khách hàng | ESCO / Chuyên môn | 47.8% | 100.0% | 68.7 | Có | 2.0 | JD 32/67 (47.8%); ESCO essential (3/3) |
| 4 | `ESCO_ea412de3` | Thực hiện kiểm thử tích hợp | ESCO / Chuyên môn | 47.8% | 60.0% | 52.7 | Có | 2.0 | JD 32/67 (47.8%); ESCO optional (2/3) |
| 5 | `ONET_2.B.3.k` | Khắc phục sự cố | ONET / Chuyên môn | 49.3% | 57.6% | 52.6 | Có | 2.0 | JD 33/67 (49.3%); O*NET imp 2.88 |
| 6 | `ESCO_85f46538` | Các cấp độ kiểm thử phần mềm | ESCO / Chuyên môn | 19.4% | 100.0% | 51.6 | Có | 2.1 | JD 13/67 (19.4%); ESCO essential (3/3) |
| 7 | `ESCO_561c2525` | Báo cáo kết quả kiểm thử | ESCO / Chuyên môn | 19.4% | 100.0% | 51.6 | Có | 2.0 | JD 13/67 (19.4%); ESCO essential (3/3) |
| 8 | `ESCO_2522a6ce` | Gỡ lỗi phần mềm | ESCO / Chuyên môn | 44.8% | 60.0% | 50.9 | Có | 2.0 | JD 30/67 (44.8%); ESCO optional (3/3) |
| 9 | `ESCO_78a74fd1` | Cung cấp tài liệu kiểm thử phần mềm | ESCO / Chuyên môn | 17.9% | 100.0% | 50.7 | Có | 2.0 | JD 12/67 (17.9%); ESCO essential (3/3) |
| 10 | `ESCO_7557f0f4` | Các công cụ kiểm thử CNTT tự động | ESCO / Chuyên môn | 41.8% | 60.0% | 49.1 | Có | 2.0 | JD 28/67 (41.8%); ESCO optional (3/3) |
| 11 | `ONET_2.A.1.d` | Kỹ năng nói | ONET / Mềm | 29.9% | 77.6% | 49.0 | Không | 2.1 | JD 20/67 (29.9%); O*NET imp 3.88 |
| 12 | `ESCO_f4a85869` | Đánh giá lỗ hổng bảo mật | ESCO / Chuyên môn | 7.5% | 100.0% | 44.5 | Không | 2.5 | JD 5/67 (7.5%); ESCO essential (1/3) |
| 13 | `ONET_2.B.3.m` | Phân tích kiểm soát chất lượng | ONET / Chuyên môn | 28.4% | 67.6% | 44.1 | Không | 2.0 | JD 19/67 (28.4%); O*NET imp 3.38 |
| 14 | `ESCO_7961413f` | Thực hiện kiểm thử đơn vị phần mềm | ESCO / Chuyên môn | 6.0% | 100.0% | 43.6 | Không | 1.6 | JD 4/67 (6.0%); ESCO essential (1/3) |
| 15 | `ONET_2.A.1.a` | Đọc hiểu | ONET / Mềm | 19.4% | 80.0% | 43.6 | Không | 2.0 | JD 13/67 (19.4%); O*NET imp 4.00 |

## Kỹ sư Dữ liệu (Data Engineer) (`data_eng` · `cntt_httt` · 18 JD · `jd_that_HTTT`)
*Phân loại:* Chuyên môn `15` · Mềm chung `0` · O*NET 1.A `0` · Cốt lõi `12/15` · Khử trùng nghĩa `97` cặp.

| # | Mã kỹ năng | Tên tiếng Việt | Khung / Loại | JD% | Std% | Prevalence | Essential | Level | Evidence |
|---:|---|---|---|---:|---:|---:|:---:|---:|---|
| 1 | `ESCO_713fb616` | Triển khai quy trình chất lượng dữ liệu | ESCO / Chuyên môn | 83.3% | 100.0% | 95.0 | Có | 2.1 | JD 15/18 (83.3%); ESCO essential (1/3) |
| 2 | `ESCO_9d0d89be` | Công cụ trích xuất, chuyển đổi và nạp dữ liệu | ESCO / Chuyên môn | 77.8% | 100.0% | 93.3 | Có | 2.4 | JD 14/18 (77.8%); ESCO essential (1/3) |
| 3 | `ESCO_ab1e97ed` | Hệ quản trị cơ sở dữ liệu | ESCO / Chuyên môn | 61.1% | 100.0% | 88.3 | Có | 2.3 | JD 11/18 (61.1%); ESCO essential (2/3) |
| 4 | `ESCO_fecf8a0d` | Mô hình dữ liệu | ESCO / Chuyên môn | 44.4% | 100.0% | 83.3 | Có | 2.2 | JD 8/18 (44.4%); ESCO essential (1/3) |
| 5 | `ESCO_f9670490` | Phát triển các ứng dụng xử lý dữ liệu | ESCO / Chuyên môn | 22.2% | 100.0% | 76.7 | Có | 2.2 | JD 4/18 (22.2%); ESCO essential (1/3) |
| 6 | `ESCO_fbafa41f` | Xây dựng mô hình dữ liệu | ESCO / Chuyên môn | 16.7% | 100.0% | 75.0 | Có | 2.0 | JD 3/18 (16.7%); ESCO essential (1/3) |
| 7 | `ESCO_a80fb090` | Quản lý hệ thống thu thập dữ liệu | ESCO / Chuyên môn | 16.7% | 100.0% | 75.0 | Có | 2.0 | JD 3/18 (16.7%); ESCO essential (1/3) |
| 8 | `ESCO_cb5cccc9` | Quản lý các tiêu chuẩn trao đổi dữ liệu | ESCO / Chuyên môn | 16.7% | 100.0% | 75.0 | Có | 2.0 | JD 3/18 (16.7%); ESCO essential (1/3) |
| 9 | `ESCO_3bddfd7c` | Thiết kế phần mềm | ESCO / Chuyên môn | 16.7% | 100.0% | 75.0 | Có | 2.0 | JD 3/18 (16.7%); ESCO essential (1/3) |
| 10 | `ESCO_0b0335f3` | Phát triển các phương pháp chuyển đổi dữ liệu tự động | ESCO / Chuyên môn | 11.1% | 100.0% | 73.3 | Có | 2.0 | JD 2/18 (11.1%); ESCO essential (1/3) |
| 11 | `ESCO_86d2e2ea` | Áp dụng các chính sách bảo mật thông tin | ESCO / Chuyên môn | 11.1% | 100.0% | 73.3 | Có | 2.0 | JD 2/18 (11.1%); ESCO essential (1/3) |
| 12 | `ESCO_84f58e3d` | Thiết kế sơ đồ cơ sở dữ liệu | ESCO / Chuyên môn | 11.1% | 100.0% | 73.3 | Có | 2.0 | JD 2/18 (11.1%); ESCO essential (1/3) |
| 13 | `ESCO_9cf681c7` | Ngôn ngữ truy vấn | ESCO / Chuyên môn | 5.6% | 100.0% | 71.7 | Không | 3.0 | JD 1/18 (5.6%); ESCO essential (3/3) |
| 14 | `ONET_2.C.3.a` | Máy tính và Điện tử | ONET / Chuyên môn | 33.3% | 86.0% | 70.2 | Không | 1.8 | JD 6/18 (33.3%); O*NET imp 4.30 |
| 15 | `ESCO_99207709` | Ngôn ngữ truy vấn khung mô tả tài nguyên | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Không | 1.5 | ESCO essential (3/3) |

## Lập trình viên Mobile (iOS / Android / Flutter) (`mobile_dev` · `cntt_httt` · 43 JD · `jd_that_HTTT`)
*Phân loại:* Chuyên môn `15` · Mềm chung `0` · O*NET 1.A `0` · Cốt lõi `4/15` · Khử trùng nghĩa `98` cặp.

| # | Mã kỹ năng | Tên tiếng Việt | Khung / Loại | JD% | Std% | Prevalence | Essential | Level | Evidence |
|---:|---|---|---|---:|---:|---:|:---:|---:|---|
| 1 | `IS2020_MD_6` | Tạo ứng dụng di động hoàn chỉnh phù hợp để trình bày danhportfolio bao gồm quản lý cơ sở dữ liệu, tương tác phần cứng, API và công cụ di động | IS2020 / Chuyên môn | 88.4% | 0.0% | 53.0 | Có | 2.3 | JD 38/43 (88.4%) |
| 2 | `ESCO_2522a6ce` | Gỡ lỗi phần mềm | ESCO / Chuyên môn | 11.6% | 100.0% | 47.0 | Có | 2.0 | JD 5/43 (11.6%); ESCO essential (2/2) |
| 3 | `ESCO_976455eb` | hệ điều hành di động | ESCO / Chuyên môn | 9.3% | 100.0% | 45.6 | Không | 1.8 | JD 4/43 (9.3%); ESCO essential (1/2) |
| 4 | `ESCO_71746a0b` | Thu thập phản hồi của khách hàng về ứng dụng | ESCO / Chuyên môn | 9.3% | 100.0% | 45.6 | Không | 2.0 | JD 4/43 (9.3%); ESCO essential (1/2) |
| 5 | `ESCO_797a4416` | Phát triển bản mẫu phần mềm | ESCO / Chuyên môn | 7.0% | 100.0% | 44.2 | Không | 1.7 | JD 3/43 (7.0%); ESCO essential (2/2) |
| 6 | `ONET_2.B.3.e` | Lập trình | ONET / Chuyên môn | 18.6% | 80.0% | 43.2 | Không | 2.3 | JD 8/43 (18.6%); O*NET imp 4.00 |
| 7 | `ESCO_172020d1` | Sử dụng các công cụ kỹ nghệ phần mềm hỗ trợ bởi máy tính | ESCO / Chuyên môn | 4.7% | 100.0% | 42.8 | Không | 2.5 | JD 2/43 (4.7%); ESCO essential (2/2) |
| 8 | `ESCO_8b94aa1e` | Sử dụng các thư viện phần mềm | ESCO / Chuyên môn | 4.7% | 100.0% | 42.8 | Không | 2.0 | JD 2/43 (4.7%); ESCO essential (2/2) |
| 9 | `ESCO_0e0c9c11` | Xác định các yêu cầu của khách hàng | ESCO / Chuyên môn | 4.7% | 100.0% | 42.8 | Không | 2.0 | JD 2/43 (4.7%); ESCO essential (1/2) |
| 10 | `ESCO_925463a7` | Phần mềm môi trường phát triển tích hợp (IDE) | ESCO / Chuyên môn | 2.3% | 100.0% | 41.4 | Không | 3.0 | JD 1/43 (2.3%); ESCO essential (2/2) |
| 11 | `ESCO_04dfd9fb` | Cung cấp tài liệu kỹ thuật | ESCO / Chuyên môn | 2.3% | 100.0% | 41.4 | Không | 2.0 | JD 1/43 (2.3%); ESCO essential (1/2) |
| 12 | `ONET_2.C.3.a` | Máy tính và Điện tử | ONET / Chuyên môn | 4.7% | 95.0% | 40.8 | Không | 2.0 | JD 2/43 (4.7%); O*NET imp 4.75 |
| 13 | `IS2020_UID_3` | Thiết kế và tạo tương tác người dùng hiệu quả lấy con người làm trung tâm | IS2020 / Chuyên môn | 67.4% | 0.0% | 40.4 | Có | 2.1 | JD 29/43 (67.4%) |
| 14 | `IS2020_ADP_12` | Phát triển mã nguồn hiện thực hóa kiến trúc và thiết kế hệ thống | IS2020 / Chuyên môn | 67.4% | 0.0% | 40.4 | Có | 2.2 | JD 29/43 (67.4%) |
| 15 | `ESCO_0b0335f3` | Phát triển các phương pháp chuyển đổi dữ liệu tự động | ESCO / Chuyên môn | 0.0% | 100.0% | 40.0 | Không | 1.5 | ESCO essential (2/2) |

## Phân tích Hệ thống / Product Owner (SA / PO) (`sys_product` · `cntt_httt` · 6 JD · `jd_that_HTTT`)
*Phân loại:* Chuyên môn `14` · Mềm chung `1` · O*NET 1.A `0` · Cốt lõi `9/15` · Khử trùng nghĩa `97` cặp.

| # | Mã kỹ năng | Tên tiếng Việt | Khung / Loại | JD% | Std% | Prevalence | Essential | Level | Evidence |
|---:|---|---|---|---:|---:|---:|:---:|---:|---|
| 1 | `ESCO_d15ba5cb` | Thực hiện lập kế hoạch sản phẩm | ESCO / Chuyên môn | 83.3% | 100.0% | 95.0 | Có | 2.1 | JD 5/6 (83.3%); ESCO essential (1/2) |
| 2 | `ESCO_d6d3fee7` | Sự am hiểu về sản phẩm | ESCO / Chuyên môn | 83.3% | 100.0% | 95.0 | Có | 2.1 | JD 5/6 (83.3%); ESCO essential (1/2) |
| 3 | `ESCO_fe39d4db` | Thực hiện nghiên cứu thị trường | ESCO / Chuyên môn | 50.0% | 100.0% | 85.0 | Có | 2.2 | JD 3/6 (50.0%); ESCO essential (1/2) |
| 4 | `ESCO_09f2f811` | Vòng đời phát triển hệ thống | ESCO / Chuyên môn | 33.3% | 100.0% | 80.0 | Có | 2.0 | JD 2/6 (33.3%); ESCO essential (2/2) |
| 5 | `ONET_2.A.1.d` | Kỹ năng nói | ONET / Mềm | 66.7% | 80.0% | 76.0 | Không | 2.2 | JD 4/6 (66.7%); O*NET imp 4.00 |
| 6 | `ESCO_21fecc8a` | Xây dựng đặc tả dự án | ESCO / Chuyên môn | 16.7% | 100.0% | 75.0 | Có | 3.0 | JD 1/6 (16.7%); ESCO essential (1/2) |
| 7 | `ESCO_56042303` | Phân tích quy trình kinh doanh | ESCO / Chuyên môn | 16.7% | 100.0% | 75.0 | Có | 2.0 | JD 1/6 (16.7%); ESCO essential (1/2) |
| 8 | `ESCO_21c5790c` | Quản lý ngân sách | ESCO / Chuyên môn | 16.7% | 100.0% | 75.0 | Có | 2.0 | JD 1/6 (16.7%); ESCO essential (1/2) |
| 9 | `ESCO_48b68726` | Lập báo cáo phân tích chi phí - lợi ích | ESCO / Chuyên môn | 16.7% | 100.0% | 75.0 | Có | 2.0 | JD 1/6 (16.7%); ESCO essential (1/2) |
| 10 | `ESCO_7a17d7ce` | Theo dõi xu hướng công nghệ | ESCO / Chuyên môn | 16.7% | 100.0% | 75.0 | Có | 2.0 | JD 1/6 (16.7%); ESCO essential (1/2) |
| 11 | `ESCO_d0c6d77e` | Hạ tầng ICT | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Không | 1.5 | ESCO essential (2/2) |
| 12 | `ESCO_a47d194d` | Thiết kế hệ thống thông tin | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Không | 1.5 | ESCO essential (1/2) |
| 13 | `ESCO_f28617ad` | Phân tích đặc tả phần mềm | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Không | 1.5 | ESCO essential (1/2) |
| 14 | `ESCO_861313ba` | Quản lý hệ thống ICT cũ và các hệ lụy liên quan | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Không | 1.5 | ESCO essential (1/2) |
| 15 | `ESCO_a8797f21` | Tương tác với người dùng để thu thập yêu cầu | ESCO / Chuyên môn | 0.0% | 100.0% | 70.0 | Không | 1.5 | ESCO essential (1/2) |

## Chuyên viên Digital Marketing & Tăng trưởng Thương mại điện tử (`digital_marketing` · `qtkd_mkt` · 0 JD · `khung_chuan_chua_co_JD`)
*Phân loại:* Chuyên môn `15` · Mềm chung `0` · O*NET 1.A `0` · Cốt lõi `6/15` · Khử trùng nghĩa `65` cặp.

| # | Mã kỹ năng | Tên tiếng Việt | Khung / Loại | JD% | Std% | Prevalence | Essential | Level | Evidence |
|---:|---|---|---|---:|---:|---:|:---:|---:|---|
| 1 | `ESCO_fe39d4db` | Thực hiện nghiên cứu thị trường | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (3/4); e5-role 0.830 (#12/74 ESCO-ess) |
| 2 | `ESCO_736ef286` | Lập kế hoạch Digital Marketing | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/4); e5-role 0.880 (#1/74 ESCO-ess) |
| 3 | `ESCO_b0560439` | Chiến lược Content Marketing | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/4); e5-role 0.841 (#8/74 ESCO-ess) |
| 4 | `ESCO_64e09849` | Áp dụng Social Media Marketing | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (2/4); e5-role 0.814 (#27/74 ESCO-ess) |
| 5 | `ESCO_6c870993` | Áp dụng tư duy chiến lược | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (2/4); e5-role 0.804 (#36/74 ESCO-ess) |
| 6 | `ESCO_415abd43` | Sử dụng đa dạng các kênh truyền thông | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (2/4); e5-role 0.802 (#40/74 ESCO-ess) |
| 7 | `ESCO_9c6e951f` | Lập kế hoạch chiến dịch marketing | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.862 (#2/74 ESCO-ess) |
| 8 | `ESCO_b1272de4` | Hệ thống thương mại điện tử | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.853 (#3/74 ESCO-ess) |
| 9 | `ESCO_b679ef35` | Phối hợp xây dựng các chiến lược marketing | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.848 (#4/74 ESCO-ess) |
| 10 | `ESCO_90398aca` | Điều phối các hoạt động trong kế hoạch marketing | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.846 (#7/74 ESCO-ess) |
| 11 | `ESCO_9242ad54` | Các kỹ thuật marketing thương hiệu | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (1/4); e5-role 0.839 (#9/74 ESCO-ess) |
| 12 | `ESCO_eb2ae1c7` | Xây dựng kế hoạch kinh doanh bán hàng trực tuyến | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (1/4); e5-role 0.838 (#10/74 ESCO-ess) |
| 13 | `ESCO_b99aa3b8` | Triển khai các chiến lược bán hàng | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (1/4); e5-role 0.835 (#11/74 ESCO-ess) |
| 14 | `ESCO_aa7eac5f` | Tích hợp chiến lược marketing với chiến lược tổng thể | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (1/4); e5-role 0.828 (#13/74 ESCO-ess) |
| 15 | `ESCO_062320e5` | Thực hiện phân tích dữ liệu trực tuyến | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (1/4); e5-role 0.827 (#14/74 ESCO-ess) |

## Chuyên viên Phát triển Kinh doanh & Quản trị Khách hàng (BD / Account) (`biz_dev_sales` · `qtkd_mkt` · 0 JD · `khung_chuan_chua_co_JD`)
*Phân loại:* Chuyên môn `15` · Mềm chung `0` · O*NET 1.A `0` · Cốt lõi `7/15` · Khử trùng nghĩa `41` cặp.

| # | Mã kỹ năng | Tên tiếng Việt | Khung / Loại | JD% | Std% | Prevalence | Essential | Level | Evidence |
|---:|---|---|---|---:|---:|---:|:---:|---:|---|
| 1 | `ESCO_171eee55` | Nghiên cứu mức doanh số của sản phẩm | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (3/3); e5-role 0.809 (#37/70 ESCO-ess) |
| 2 | `ESCO_e7219848` | Các chiến lược bán hàng | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (2/3); e5-role 0.834 (#17/70 ESCO-ess) |
| 3 | `ESCO_b0565bd9` | Lập các báo cáo bán hàng | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (2/3); e5-role 0.831 (#20/70 ESCO-ess) |
| 4 | `ESCO_9242ad54` | Các kỹ thuật marketing thương hiệu | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (2/3); e5-role 0.825 (#27/70 ESCO-ess) |
| 5 | `ESCO_2dd6ecdf` | Thực hiện phân tích bán hàng | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (2/3); e5-role 0.800 (#52/70 ESCO-ess) |
| 6 | `ESCO_9889b795` | Sử dụng phần mềm quản lý quan hệ khách hàng CRM | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.854 (#1/70 ESCO-ess) |
| 7 | `ESCO_d207a30b` | Xác định các cơ hội kinh doanh mới | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.852 (#2/70 ESCO-ess) |
| 8 | `ESCO_dc72ad0a` | Xây dựng các mối quan hệ kinh doanh | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.852 (#3/70 ESCO-ess) |
| 9 | `ESCO_f14ff4b7` | Phối hợp làm việc với các nhà quản lý | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.842 (#5/70 ESCO-ess) |
| 10 | `ESCO_9f10e94b` | Tối đa hóa doanh thu bán hàng | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.841 (#6/70 ESCO-ess) |
| 11 | `ESCO_a9c205ef` | Truyền đạt kế hoạch kinh doanh cho các cộng tác viên | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.841 (#7/70 ESCO-ess) |
| 12 | `ESCO_c753a3b5` | Duy trì hồ sơ khách hàng | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.839 (#8/70 ESCO-ess) |
| 13 | `ESCO_13e93abd` | Đảm bảo sự tập trung vào khách hàng | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (1/3); e5-role 0.839 (#9/70 ESCO-ess) |
| 14 | `ESCO_b679ef35` | Phối hợp xây dựng các chiến lược marketing | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (1/3); e5-role 0.839 (#10/70 ESCO-ess) |
| 15 | `ESCO_fe39d4db` | Thực hiện nghiên cứu thị trường | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (1/3); e5-role 0.838 (#11/70 ESCO-ess) |

## Kế toán Tổng hợp / Chuyên viên Phân tích Tài chính – Kiểm toán (`fin_accountant` · `tc_kt` · 0 JD · `khung_chuan_chua_co_JD`)
*Phân loại:* Chuyên môn `15` · Mềm chung `0` · O*NET 1.A `0` · Cốt lõi `5/15` · Khử trùng nghĩa `44` cặp.

| # | Mã kỹ năng | Tên tiếng Việt | Khung / Loại | JD% | Std% | Prevalence | Essential | Level | Evidence |
|---:|---|---|---|---:|---:|---:|:---:|---:|---|
| 1 | `ESCO_880c54f9` | Các kỹ thuật kế toán | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/3); e5-role 0.882 (#1/47 ESCO-ess) |
| 2 | `ESCO_8a326ee1` | Xác định các sai sót kế toán | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/3); e5-role 0.858 (#4/47 ESCO-ess) |
| 3 | `ESCO_e9030465` | Đính kèm chứng từ vào các giao dịch kế toán | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/3); e5-role 0.848 (#8/47 ESCO-ess) |
| 4 | `ESCO_08371fe9` | Các quy trình của bộ phận kế toán | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (2/3); e5-role 0.847 (#10/47 ESCO-ess) |
| 5 | `ESCO_2ff405ec` | Các quy định về ghi sổ kế toán | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (2/3); e5-role 0.846 (#12/47 ESCO-ess) |
| 6 | `ESCO_5f1d1319` | Phân tích và giải thích báo cáo tài chính | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (2/3); e5-role 0.845 (#13/47 ESCO-ess) |
| 7 | `ESCO_eaa9727c` | Lập bảng cân đối thử kế toán | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (2/3); e5-role 0.830 (#24/47 ESCO-ess) |
| 8 | `ESCO_0839eea4` | Thực hiện nghiên cứu kinh doanh | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (2/3); e5-role 0.824 (#28/47 ESCO-ess) |
| 9 | `ESCO_83e97138` | Tuân thủ các nghĩa vụ pháp lý | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (2/3); e5-role 0.803 (#35/47 ESCO-ess) |
| 10 | `ESCO_99b163e8` | Định khoản kế toán | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (2/3); e5-role 0.801 (#38/47 ESCO-ess) |
| 11 | `ESCO_d669af41` | Pháp luật về thuế | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (2/3); e5-role 0.797 (#39/47 ESCO-ess) |
| 12 | `ESCO_7ee4c2ea` | Thống kê | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (2/3); e5-role 0.777 (#44/47 ESCO-ess) |
| 13 | `ESCO_64be6a06` | Khấu hao tài sản | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (2/3); e5-role 0.754 (#47/47 ESCO-ess) |
| 14 | `ESCO_8a43795b` | Phân tích hiệu quả tài chính của doanh nghiệp | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.867 (#3/47 ESCO-ess) |
| 15 | `ESCO_faf8943c` | Duy trì hồ sơ tài chính | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.857 (#5/47 ESCO-ess) |

## Chuyên viên Điều hành Du lịch – Khách sạn / PR & Tổ chức Sự kiện (`tour_pr_event` · `dl_tt` · 0 JD · `khung_chuan_chua_co_JD`)
*Phân loại:* Chuyên môn `15` · Mềm chung `0` · O*NET 1.A `0` · Cốt lõi `5/15` · Khử trùng nghĩa `66` cặp.

| # | Mã kỹ năng | Tên tiếng Việt | Khung / Loại | JD% | Std% | Prevalence | Essential | Level | Evidence |
|---:|---|---|---|---:|---:|---:|:---:|---:|---|
| 1 | `ESCO_acd11c45` | Cung cấp các sản phẩm tùy chỉnh | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (2/4); e5-role 0.816 (#46/91 ESCO-ess) |
| 2 | `ESCO_75dfe1ee` | Duy trì dịch vụ khách hàng | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (2/4); e5-role 0.809 (#60/91 ESCO-ess) |
| 3 | `ESCO_0ff99f51` | Tuân thủ quy định an toàn vệ sinh thực phẩm | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (2/4); e5-role 0.807 (#62/91 ESCO-ess) |
| 4 | `ESCO_89ba58e8` | Đo lường phản hồi của khách hàng | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (2/4); e5-role 0.796 (#75/91 ESCO-ess) |
| 5 | `ESCO_6a8e9cfe` | Phát triển sản phẩm du lịch | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.875 (#1/91 ESCO-ess) |
| 6 | `ESCO_15b7d066` | Giám sát việc sắp xếp chuyến đi | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.875 (#2/91 ESCO-ess) |
| 7 | `ESCO_5f3025b4` | Giám sát thiết kế ấn phẩm du lịch | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.874 (#3/91 ESCO-ess) |
| 8 | `ESCO_35b8ed9a` | Thiết kế các gói chương trình du lịch | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.869 (#5/91 ESCO-ess) |
| 9 | `ESCO_c97ba966` | Xây dựng mạng lưới liên kết với nhà cung cấp dịch vụ du lịch | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/4); e5-role 0.856 (#8/91 ESCO-ess) |
| 10 | `ESCO_2111dff8` | Điều phối sự kiện | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (1/4); e5-role 0.851 (#9/91 ESCO-ess) |
| 11 | `ESCO_08cdec3b` | Phân phối các tài liệu thông tin địa phương | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (1/4); e5-role 0.847 (#11/91 ESCO-ess) |
| 12 | `ESCO_3c834f6e` | Phát triển các chiến lược truyền thông | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (1/4); e5-role 0.847 (#12/91 ESCO-ess) |
| 13 | `ESCO_d8f5acd1` | Đàm phán giá dịch vụ du lịch | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (1/4); e5-role 0.845 (#13/91 ESCO-ess) |
| 14 | `ESCO_7edc05fe` | Thực hiện các hoạt động quan hệ công chúng | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (1/4); e5-role 0.841 (#18/91 ESCO-ess) |
| 15 | `ESCO_720a8d7e` | Giám sát nhân sự sự kiện | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (1/4); e5-role 0.840 (#19/91 ESCO-ess) |

## Chuyên viên Thiết kế Đồ họa, Thương hiệu & Đa phương tiện (Graphic / UI / Motion) (`graphic_multimedia` · `tk_nt` · 0 JD · `khung_chuan_chua_co_JD`)
*Phân loại:* Chuyên môn `15` · Mềm chung `0` · O*NET 1.A `0` · Cốt lõi `6/15` · Khử trùng nghĩa `41` cặp.

| # | Mã kỹ năng | Tên tiếng Việt | Khung / Loại | JD% | Std% | Prevalence | Essential | Level | Evidence |
|---:|---|---|---|---:|---:|---:|:---:|---:|---|
| 1 | `ESCO_7fb699d9` | Thiết kế đồ họa | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (2/3); e5-role 0.898 (#1/41 ESCO-ess) |
| 2 | `ESCO_7378b8c3` | Thích ứng với các loại hình truyền thông | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (2/3); e5-role 0.823 (#12/41 ESCO-ess) |
| 3 | `ESCO_25f4c955` | Thực hiện theo bản yêu cầu sáng tạo (brief) | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (2/3); e5-role 0.798 (#26/41 ESCO-ess) |
| 4 | `ESCO_7d092d81` | Hoàn thành dự án trong phạm vi ngân sách | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (2/3); e5-role 0.785 (#32/41 ESCO-ess) |
| 5 | `ESCO_8afe68ff` | Đồ họa chuyển động | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.870 (#2/41 ESCO-ess) |
| 6 | `ESCO_90e3b759` | tạo hình ảnh bằng bút và giấy | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.868 (#3/41 ESCO-ess) |
| 7 | `ESCO_eee58e6d` | phát triển hoạt ảnh | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.866 (#6/41 ESCO-ess) |
| 8 | `ESCO_2d6d4784` | Chuyển đổi khái niệm yêu cầu thành thiết kế trực quan | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.865 (#7/41 ESCO-ess) |
| 9 | `ESCO_8c4c49d4` | Phát triển các ý tưởng sáng tạo | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Có | 2.0 | ESCO essential (1/3); e5-role 0.848 (#8/41 ESCO-ess) |
| 10 | `ESCO_1bc718b6` | Sử dụng các phần mềm sáng tạo | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (1/3); e5-role 0.848 (#9/41 ESCO-ess) |
| 11 | `ESCO_b2f9eb81` | chuyển đổi thành đối tượng hoạt hình | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (1/3); e5-role 0.824 (#11/41 ESCO-ess) |
| 12 | `ESCO_c46cf6f9` | Chế bản điện tử | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (1/3); e5-role 0.822 (#13/41 ESCO-ess) |
| 13 | `ESCO_bacbfc27` | Thiết kế các bản mẫu (prototypes) | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (1/3); e5-role 0.821 (#14/41 ESCO-ess) |
| 14 | `ESCO_9ce670ec` | Đặc tả phần mềm CNTT-TT | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (1/3); e5-role 0.818 (#16/41 ESCO-ess) |
| 15 | `ESCO_8bbf9c69` | bối cảnh hóa tác phẩm nghệ thuật | ESCO / Chuyên môn | 0.0% | 100.0% | 100.0 | Không | 1.5 | ESCO essential (1/3); e5-role 0.814 (#17/41 ESCO-ess) |
