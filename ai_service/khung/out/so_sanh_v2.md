# So sánh Kết quả Gợi ý Nghề nghiệp (v2 — Khung thật + Tương đương + Yêu cầu nghề v2)

So sánh trực tiếp bằng đúng bộ máy xác định `src/engine/scoring.js` (không chỉnh sửa công thức) + `src/engine/equivalence.js` trên 3 phiên bản CSDL:
- **(a) Bản cũ 53 mã tự đặt:** `database/vlu_career_db.backup_khung_20261209.json`
- **(b) Khung thật khớp mã y hệt (v1):** `database/vlu_career_db.backup_tuongduong_20261209.json` (1.131 kỹ năng thật, yêu cầu nghề v1, không tương đương)
- **(c) Khung thật + Tương đương + Yêu cầu nghề v2:** `database/vlu_career_db.json` (13 nghề × 15 kỹ năng, 339 cặp tương đương đã kiểm định 100% bởi Gemini)

## SV101 — Nguyễn Minh Anh (`cntt_httt` · Hệ thống thông tin (Chuyển đổi số) · 10 học phần)

| Hạng | (a) Bản cũ 53 mã | (b) Khung thật khớp y hệt (v1) | (c) Khung thật + Tương đương + YC v2 |
|---:|---|---|---|
| #1 | `web_dev` Lập trình viên Web (**98.5%**) | `sys_product` Phân tích Hệ thống / PO (**54.3%**) | `software_eng` Kỹ sư Phần mềm (**33.1%**) |
| #2 | `software_eng` Kỹ sư Phần mềm (**94.1%**) | `it_ba` IT Business Analyst (**22.1%**) | `it_ba` IT Business Analyst (**30.9%**) |
| #3 | `qa_tester` Kiểm thử Phần mềm (QA/QC) (**92.7%**) | `data_eng` Kỹ sư Dữ liệu (DE) (**20.4%**) | `data_eng` Kỹ sư Dữ liệu (DE) (**22.3%**) |
| #4 | `data_analyst` Phân tích Dữ liệu (DA/BI) (**90.4%**) | `web_dev` Lập trình viên Web (**11.8%**) | `web_dev` Lập trình viên Web (**18.6%**) |
| #5 | `it_ba` IT Business Analyst (**84.6%**) | `fin_accountant` Kế toán & Phân tích Tài chính (**10.4%**) | `sys_product` Phân tích Hệ thống / PO (**13.1%**) |

### Chi tiết nghề Top 1 ở cột (c): `software_eng` — Kỹ sư Phần mềm (Software Engineer) (**33.1%** · Chưa phù hợp hiện tại)
- **Số kỹ năng yêu cầu:** `15` (Cốt lõi đạt: `2/7`)
- **Đạt trực tiếp (không cần tương đương):** **3** kỹ năng
- **Đạt / nâng điểm nhờ kỹ năng tương đương:** **2** kỹ năng
- **Chưa có điểm (0,0/3,0):** **10** kỹ năng

**Kỹ năng đạt trực tiếp:**
- `ONET_2.B.3.e` Lập trình: **1.62/2.4** (+7.5% Fit · từ 71ITDS30103 9/10)
- `ESCO_be48353d` Giải thích các yêu cầu kỹ thuật: **1.96/2** (+9.9% Fit · từ 71ITDS30103 9/10)
- `ONET_2.B.2.i` Giải quyết vấn đề phức tạp: **2.64/2** (+3.8% Fit · từ 71ISDT40703 7/10)

**Kỹ năng đạt nhờ tương đương:**
- `ESCO_f28617ad` Phân tích đặc tả phần mềm: **1.58/2** (gốc 0 → +8% Fit) — *Đạt nhờ kỹ năng tương đương: Giải thích các yêu cầu kỹ thuật (`ESCO_be48353d`, độ giống 0,88, factor 0.8042)*
- `ESCO_797a4416` Phát triển bản mẫu phần mềm: **2.49/2** (gốc 0 → +4% Fit) — *Đạt nhờ kỹ năng tương đương: Thiết kế phần mềm (`ESCO_3bddfd7c`, độ giống 0,89, factor 0.8391)*

## SV201 — Nguyễn Ngọc Trâm (`qtkd_mkt` · Quản trị Kinh doanh & Digital Marketing · 4 học phần)

| Hạng | (a) Bản cũ 53 mã | (b) Khung thật khớp y hệt (v1) | (c) Khung thật + Tương đương + YC v2 |
|---:|---|---|---|
| #1 | `digital_marketing` Digital Marketing Specialist (**86.6%**) | `it_ba` IT Business Analyst (**11.6%**) | `digital_marketing` Digital Marketing Specialist (**46.6%**) |
| #2 | `biz_dev_sales` Phát triển Kinh doanh (BD) (**80.5%**) | `digital_marketing` Digital Marketing Specialist (**8%**) | `biz_dev_sales` Phát triển Kinh doanh (BD) (**13.6%**) |
| #3 | `graphic_multimedia` Thiết kế Đồ họa & Multimedia (**15.5%**) | `biz_dev_sales` Phát triển Kinh doanh (BD) (**5.6%**) | `sys_product` Phân tích Hệ thống / PO (**9%**) |
| #4 | `it_ba` IT Business Analyst (**14.2%**) | `web_dev` Lập trình viên Web (**0%**) | `it_ba` IT Business Analyst (**7.3%**) |
| #5 | `tour_pr_event` Du lịch, Khách sạn & PR-Event (**9.7%**) | `qa_tester` Kiểm thử Phần mềm (QA/QC) (**0%**) | `fin_accountant` Kế toán & Phân tích Tài chính (**5%**) |

### Chi tiết nghề Top 1 ở cột (c): `digital_marketing` — Chuyên viên Digital Marketing & Tăng trưởng Thương mại điện tử (**46.6%** · Chưa phù hợp hiện tại)
- **Số kỹ năng yêu cầu:** `15` (Cốt lõi đạt: `4/6`)
- **Đạt trực tiếp (không cần tương đương):** **4** kỹ năng
- **Đạt / nâng điểm nhờ kỹ năng tương đương:** **3** kỹ năng
- **Chưa có điểm (0,0/3,0):** **8** kỹ năng

**Kỹ năng đạt trực tiếp:**
- `ESCO_736ef286` Lập kế hoạch Digital Marketing: **1.71/2** (+8.1% Fit · từ 71MKTG40203 9.5/10)
- `ESCO_b0560439` Chiến lược Content Marketing: **1.66/2** (+7.9% Fit · từ 71MKTG30103 9.2/10)
- `ESCO_9c6e951f` Lập kế hoạch chiến dịch marketing: **1.66/2** (+7.9% Fit · từ 71MKTG30103 9.2/10)
- `ESCO_b1272de4` Hệ thống thương mại điện tử: **2.79/2** (+9.5% Fit · từ 71MKTG40203 9.5/10)

**Kỹ năng đạt nhờ tương đương:**
- `ESCO_fe39d4db` Thực hiện nghiên cứu thị trường: **2.68/1.5** (gốc 2.59 → +4.8% Fit) — *Đạt nhờ kỹ năng tương đương: Phân tích thị trường (`ESCO_b011c8b4`, độ giống 0,90, factor 0.913)*
- `ESCO_64e09849` Áp dụng Social Media Marketing: **1.14/1.5** (gốc 0 → +3.6% Fit) — *Đạt nhờ kỹ năng tương đương: Lập kế hoạch chiến dịch marketing (`ESCO_9c6e951f`, độ giống 0,86, factor 0.685)*
- `ESCO_eb2ae1c7` Xây dựng kế hoạch kinh doanh bán hàng trực tuyến: **1.74/1.5** (gốc 0 → +4.8% Fit) — *Đạt nhờ kỹ năng tương đương: Xây dựng kế hoạch kinh doanh (`ESCO_ead58f22`, độ giống 0,86, factor 0.7031)*

## SV301 — Đặng Minh Khôi (`tc_kt` · Tài chính – Ngân hàng & Kế toán – Kiểm toán · 3 học phần)

| Hạng | (a) Bản cũ 53 mã | (b) Khung thật khớp y hệt (v1) | (c) Khung thật + Tương đương + YC v2 |
|---:|---|---|---|
| #1 | `fin_accountant` Kế toán & Phân tích Tài chính (**91.3%**) | `web_dev` Lập trình viên Web (**0%**) | `fin_accountant` Kế toán & Phân tích Tài chính (**65.3%**) |
| #2 | `web_dev` Lập trình viên Web (**0%**) | `qa_tester` Kiểm thử Phần mềm (QA/QC) (**0%**) | `sys_product` Phân tích Hệ thống / PO (**8%**) |
| #3 | `digital_marketing` Digital Marketing Specialist (**0%**) | `mobile_dev` Lập trình viên Mobile (**0%**) | `it_ba` IT Business Analyst (**3.3%**) |
| #4 | `graphic_multimedia` Thiết kế Đồ họa & Multimedia (**0%**) | `it_ba` IT Business Analyst (**0%**) | `web_dev` Lập trình viên Web (**0%**) |
| #5 | `it_ba` IT Business Analyst (**0%**) | `data_analyst` Phân tích Dữ liệu (DA/BI) (**0%**) | `qa_tester` Kiểm thử Phần mềm (QA/QC) (**0%**) |

### Chi tiết nghề Top 1 ở cột (c): `fin_accountant` — Kế toán Tổng hợp / Chuyên viên Phân tích Tài chính – Kiểm toán (**65.3%** · Phù hợp một phần (Cần bổ sung))
- **Số kỹ năng yêu cầu:** `15` (Cốt lõi đạt: `3/5`)
- **Đạt trực tiếp (không cần tương đương):** **3** kỹ năng
- **Đạt / nâng điểm nhờ kỹ năng tương đương:** **7** kỹ năng
- **Chưa có điểm (0,0/3,0):** **5** kỹ năng

**Kỹ năng đạt trực tiếp:**
- `ESCO_8a326ee1` Xác định các sai sót kế toán: **2.81/2** (+10% Fit · từ 71ACCT40303 9/10)
- `ESCO_8a43795b` Phân tích hiệu quả tài chính của doanh nghiệp: **2.62/2** (+10% Fit · từ 71FINA40103 8.9/10)
- `ESCO_2ff405ec` Các quy định về ghi sổ kế toán: **1.69/1.5** (+5% Fit · từ 71ACCT30103 9.4/10)

**Kỹ năng đạt nhờ tương đương:**
- `ESCO_880c54f9` Các kỹ thuật kế toán: **1.34/2** (gốc 0 → +6.7% Fit) — *Đạt nhờ kỹ năng tương đương: Kế toán (`ESCO_ecc18804`, độ giống 0,88, factor 0.7951)*
- `ESCO_faf8943c` Duy trì hồ sơ tài chính: **2.29/2** (gốc 0 → +10% Fit) — *Đạt nhờ kỹ năng tương đương: Thực hiện kiểm toán tài chính (`ESCO_89ff28d6`, độ giống 0,89, factor 0.8248)*
- `ESCO_08371fe9` Các quy trình của bộ phận kế toán: **1.35/1.5** (gốc 0 → +4.5% Fit) — *Đạt nhờ kỹ năng tương đương: Kế toán (`ESCO_ecc18804`, độ giống 0,88, factor 0.7972)*
- `ESCO_5f1d1319` Phân tích và giải thích báo cáo tài chính: **2.25/1.5** (gốc 0 → +5% Fit) — *Đạt nhờ kỹ năng tương đương: Phân tích hiệu quả tài chính của doanh nghiệp (`ESCO_8a43795b`, độ giống 0,89, factor 0.8586)*
- `ESCO_eaa9727c` Lập bảng cân đối thử kế toán: **1.34/1.5** (gốc 0 → +4.5% Fit) — *Đạt nhờ kỹ năng tương đương: Lập báo cáo tài chính (`ESCO_dd7c9dfd`, độ giống 0,88, factor 0.7939)*
- `ESCO_99b163e8` Định khoản kế toán: **1.4/1.5** (gốc 0 → +4.7% Fit) — *Đạt nhờ kỹ năng tương đương: Kế toán (`ESCO_ecc18804`, độ giống 0,89, factor 0.8272)*
- `ESCO_64be6a06` Khấu hao tài sản: **1.69/1.5** (gốc 0 → +5% Fit) — *Đạt nhờ kỹ năng tương đương: Xác định các sai sót kế toán (`ESCO_8a326ee1`, độ giống 0,84, factor 0.6009)*

## SV102 — Trần Quốc Bảo (`cntt_httt` · Hệ thống thông tin (Chuyển đổi số) · 10 học phần)

| Hạng | (a) Bản cũ 53 mã | (b) Khung thật khớp y hệt (v1) | (c) Khung thật + Tương đương + YC v2 |
|---:|---|---|---|
| #1 | `data_analyst` Phân tích Dữ liệu (DA/BI) (**100%**) | `sys_product` Phân tích Hệ thống / PO (**44.4%**) | `data_analyst` Phân tích Dữ liệu (DA/BI) (**33.4%**) |
| #2 | `web_dev` Lập trình viên Web (**84.1%**) | `it_ba` IT Business Analyst (**19.7%**) | `software_eng` Kỹ sư Phần mềm (**32.9%**) |
| #3 | `qa_tester` Kiểm thử Phần mềm (QA/QC) (**83.9%**) | `data_eng` Kỹ sư Dữ liệu (DE) (**18.2%**) | `it_ba` IT Business Analyst (**28.5%**) |
| #4 | `software_eng` Kỹ sư Phần mềm (**82.4%**) | `fin_accountant` Kế toán & Phân tích Tài chính (**11.9%**) | `data_eng` Kỹ sư Dữ liệu (DE) (**22.3%**) |
| #5 | `data_eng` Kỹ sư Dữ liệu (DE) (**76.4%**) | `data_analyst` Phân tích Dữ liệu (DA/BI) (**9.9%**) | `web_dev` Lập trình viên Web (**16%**) |

### Chi tiết nghề Top 1 ở cột (c): `data_analyst` — Chuyên viên Phân tích Dữ liệu (Data Analyst / BI) (**33.4%** · Chưa phù hợp hiện tại)
- **Số kỹ năng yêu cầu:** `15` (Cốt lõi đạt: `2/7`)
- **Đạt trực tiếp (không cần tương đương):** **2** kỹ năng
- **Đạt / nâng điểm nhờ kỹ năng tương đương:** **3** kỹ năng
- **Chưa có điểm (0,0/3,0):** **10** kỹ năng

**Kỹ năng đạt trực tiếp:**
- `ESCO_143769cb` Trí tuệ kinh doanh (Business Intelligence): **2.81/2.2** (+8.4% Fit · từ 71ISDT40903 8.5/10)
- `ESCO_31c69100` Thực hiện các tính toán toán học phân tích: **1.58/2.5** (+2.3% Fit · từ 71ITMA10104 8.8/10)

**Kỹ năng đạt nhờ tương đương:**
- `ESCO_4216e465` Thực hiện khai phá dữ liệu: **2.5/2.1** (gốc 0 → +15.5% Fit) — *Đạt nhờ kỹ năng tương đương: Khai phá dữ liệu (`ESCO_25f0ea33`, độ giống 0,92, factor 1)*
- `ESCO_7ee4c2ea` Thống kê: **1.28/1** (gốc 0 → +3.7% Fit) — *Đạt nhờ kỹ năng tương đương: Thực hiện phân tích dữ liệu (`ESCO_2b92a5b2`, độ giống 0,87, factor 0.7411)*
- `ESCO_696e3b5b` Trích xuất thông tin: **2.16/2** (gốc 0 → +3.5% Fit) — *Đạt nhờ kỹ năng tương đương: Khai phá dữ liệu (`ESCO_25f0ea33`, độ giống 0,89, factor 0.8638)*

## SV103 — Lê Thảo Vy (`cntt_httt` · Hệ thống thông tin (Chuyển đổi số) · 9 học phần)

| Hạng | (a) Bản cũ 53 mã | (b) Khung thật khớp y hệt (v1) | (c) Khung thật + Tương đương + YC v2 |
|---:|---|---|---|
| #1 | `it_ba` IT Business Analyst (**100%**) | `sys_product` Phân tích Hệ thống / PO (**43%**) | `it_ba` IT Business Analyst (**52.1%**) |
| #2 | `sys_product` Phân tích Hệ thống / PO (**100%**) | `it_ba` IT Business Analyst (**24.3%**) | `software_eng` Kỹ sư Phần mềm (**35.5%**) |
| #3 | `qa_tester` Kiểm thử Phần mềm (QA/QC) (**92.1%**) | `software_eng` Kỹ sư Phần mềm (**18.2%**) | `data_analyst` Phân tích Dữ liệu (DA/BI) (**31.1%**) |
| #4 | `data_analyst` Phân tích Dữ liệu (DA/BI) (**88.7%**) | `data_analyst` Phân tích Dữ liệu (DA/BI) (**16.4%**) | `sys_product` Phân tích Hệ thống / PO (**30.7%**) |
| #5 | `web_dev` Lập trình viên Web (**82.8%**) | `data_eng` Kỹ sư Dữ liệu (DE) (**15.5%**) | `mobile_dev` Lập trình viên Mobile (**23.9%**) |

### Chi tiết nghề Top 1 ở cột (c): `it_ba` — Chuyên viên Phân tích Nghiệp vụ (IT Business Analyst) (**52.1%** · Phù hợp một phần (Cần bổ sung))
- **Số kỹ năng yêu cầu:** `15` (Cốt lõi đạt: `4/9`)
- **Đạt trực tiếp (không cần tương đương):** **2** kỹ năng
- **Đạt / nâng điểm nhờ kỹ năng tương đương:** **6** kỹ năng
- **Chưa có điểm (0,0/3,0):** **7** kỹ năng

**Kỹ năng đạt trực tiếp:**
- `ESCO_6a7792a9` Xây dựng mô hình quy trình kinh doanh: **2.54/2.5** (+3.5% Fit · từ 71ISDT40203 9.4/10)
- `ONET_2.B.2.i` Giải quyết vấn đề phức tạp: **2.21/2.3** (+3.3% Fit · từ 71ISDT40703 7.5/10)

**Kỹ năng đạt nhờ tương đương:**
- `ESCO_0ee94c0a` Các kỹ thuật xác định yêu cầu kinh doanh: **2.57/2.1** (gốc 1.73 → +11.4% Fit) — *Đạt nhờ kỹ năng tương đương: Xác định các yêu cầu của khách hàng (`ESCO_0e0c9c11`, độ giống 0,89, factor 0.8581)*
- `ESCO_a8797f21` Tương tác với người dùng để thu thập yêu cầu: **2.68/2.1** (gốc 0 → +11% Fit) — *Đạt nhờ kỹ năng tương đương: Xác định các yêu cầu của khách hàng (`ESCO_0e0c9c11`, độ giống 0,90, factor 0.8942)*
- `ESCO_b04f377b` Phân tích các yêu cầu kinh doanh: **2.61/2.2** (gốc 0 → +8.2% Fit) — *Đạt nhờ kỹ năng tương đương: Thực hiện phân tích yêu cầu hệ thống để giải quyết vấn đề hoặc đạt mục tiêu (`IS2020_ADP_8`, độ giống 0,90, factor 0.9088)*
- `ESCO_56042303` Phân tích quy trình kinh doanh: **2.21/2.1** (gốc 1.84 → +8% Fit) — *Đạt nhờ kỹ năng tương đương: Xây dựng mô hình quy trình kinh doanh (`ESCO_6a7792a9`, độ giống 0,89, factor 0.8696)*
- `ONET_2.B.3.a` Phân tích vận hành: **1.47/2.5** (gốc 0 → +4.3% Fit) — *Đạt nhờ kỹ năng tương đương: Phân tích quy trình kinh doanh (`ESCO_56042303`, độ giống 0,88, factor 0.7972)*
- `ESCO_27ed854c` Thực hiện phân tích kinh doanh: **1.74/2.5** (gốc 0 → +2.5% Fit) — *Đạt nhờ kỹ năng tương đương: Phân tích quy trình kinh doanh (`ESCO_56042303`, độ giống 0,91, factor 0.9442)*

## SV104 — Phạm Đức Huy (`cntt_httt` · Hệ thống thông tin (Chuyển đổi số) · 8 học phần)

| Hạng | (a) Bản cũ 53 mã | (b) Khung thật khớp y hệt (v1) | (c) Khung thật + Tương đương + YC v2 |
|---:|---|---|---|
| #1 | `web_dev` Lập trình viên Web (**98.8%**) | `sys_product` Phân tích Hệ thống / PO (**51.7%**) | `software_eng` Kỹ sư Phần mềm (**35.7%**) |
| #2 | `software_eng` Kỹ sư Phần mềm (**96.2%**) | `it_ba` IT Business Analyst (**25.4%**) | `it_ba` IT Business Analyst (**33.4%**) |
| #3 | `qa_tester` Kiểm thử Phần mềm (QA/QC) (**80.9%**) | `data_eng` Kỹ sư Dữ liệu (DE) (**20.6%**) | `mobile_dev` Lập trình viên Mobile (**24%**) |
| #4 | `mobile_dev` Lập trình viên Mobile (**64.7%**) | `software_eng` Kỹ sư Phần mềm (**19%**) | `data_eng` Kỹ sư Dữ liệu (DE) (**22.3%**) |
| #5 | `sys_product` Phân tích Hệ thống / PO (**61%**) | `web_dev` Lập trình viên Web (**13.9%**) | `sys_product` Phân tích Hệ thống / PO (**22.3%**) |

### Chi tiết nghề Top 1 ở cột (c): `software_eng` — Kỹ sư Phần mềm (Software Engineer) (**35.7%** · Chưa phù hợp hiện tại)
- **Số kỹ năng yêu cầu:** `15` (Cốt lõi đạt: `2/7`)
- **Đạt trực tiếp (không cần tương đương):** **2** kỹ năng
- **Đạt / nâng điểm nhờ kỹ năng tương đương:** **3** kỹ năng
- **Chưa có điểm (0,0/3,0):** **10** kỹ năng

**Kỹ năng đạt trực tiếp:**
- `ONET_2.B.3.e` Lập trình: **1.71/2.4** (+7.9% Fit · từ 71ITDS30103 9.5/10)
- `ONET_2.B.2.i` Giải quyết vấn đề phức tạp: **1.91/2** (+3.6% Fit · từ 71MATL10053 8.5/10)

**Kỹ năng đạt nhờ tương đương:**
- `ESCO_f28617ad` Phân tích đặc tả phần mềm: **2.54/2** (gốc 0 → +10.1% Fit) — *Đạt nhờ kỹ năng tương đương: Thực hiện phân tích yêu cầu hệ thống để giải quyết vấn đề hoặc đạt mục tiêu (`IS2020_ADP_8`, độ giống 0,90, factor 0.9131)*
- `ESCO_be48353d` Giải thích các yêu cầu kỹ thuật: **2.43/2** (gốc 2.06 → +10.1% Fit) — *Đạt nhờ kỹ năng tương đương: Thực hiện phân tích yêu cầu hệ thống để giải quyết vấn đề hoặc đạt mục tiêu (`IS2020_ADP_8`, độ giống 0,90, factor 0.8757)*
- `ESCO_797a4416` Phát triển bản mẫu phần mềm: **2.52/2** (gốc 0 → +4% Fit) — *Đạt nhờ kỹ năng tương đương: Thiết kế phần mềm (`ESCO_3bddfd7c`, độ giống 0,89, factor 0.8391)*

## SV105 — Hoàng Gia Hân (`cntt_httt` · Hệ thống thông tin · 5 học phần)

| Hạng | (a) Bản cũ 53 mã | (b) Khung thật khớp y hệt (v1) | (c) Khung thật + Tương đương + YC v2 |
|---:|---|---|---|
| #1 | `software_eng` Kỹ sư Phần mềm (**70.9%**) | `sys_product` Phân tích Hệ thống / PO (**16.6%**) | `software_eng` Kỹ sư Phần mềm (**25.5%**) |
| #2 | `qa_tester` Kiểm thử Phần mềm (QA/QC) (**53.9%**) | `data_eng` Kỹ sư Dữ liệu (DE) (**13%**) | `data_eng` Kỹ sư Dữ liệu (DE) (**17.1%**) |
| #3 | `mobile_dev` Lập trình viên Mobile (**47.2%**) | `fin_accountant` Kế toán & Phân tích Tài chính (**10.1%**) | `mobile_dev` Lập trình viên Mobile (**7.8%**) |
| #4 | `web_dev` Lập trình viên Web (**41.6%**) | `it_ba` IT Business Analyst (**5.9%**) | `web_dev` Lập trình viên Web (**6.8%**) |
| #5 | `data_eng` Kỹ sư Dữ liệu (DE) (**39.9%**) | `digital_marketing` Digital Marketing Specialist (**4.9%**) | `data_analyst` Phân tích Dữ liệu (DA/BI) (**6%**) |

### Chi tiết nghề Top 1 ở cột (c): `software_eng` — Kỹ sư Phần mềm (Software Engineer) (**25.5%** · Chưa phù hợp hiện tại)
- **Số kỹ năng yêu cầu:** `15` (Cốt lõi đạt: `1/7`)
- **Đạt trực tiếp (không cần tương đương):** **3** kỹ năng
- **Đạt / nâng điểm nhờ kỹ năng tương đương:** **2** kỹ năng
- **Chưa có điểm (0,0/3,0):** **10** kỹ năng

**Kỹ năng đạt trực tiếp:**
- `ONET_2.B.3.e` Lập trình: **1.12/2.4** (+5.2% Fit · từ 71ITDS30103 6.2/10)
- `ESCO_be48353d` Giải thích các yêu cầu kỹ thuật: **1.58/2** (+8% Fit · từ 71ISBC30103 7.2/10)
- `ONET_2.B.2.i` Giải quyết vấn đề phức tạp: **1.35/2** (+2.6% Fit · từ 71MATL10053 6/10)

**Kỹ năng đạt nhờ tương đương:**
- `ESCO_f28617ad` Phân tích đặc tả phần mềm: **1.27/2** (gốc 0 → +6.4% Fit) — *Đạt nhờ kỹ năng tương đương: Giải thích các yêu cầu kỹ thuật (`ESCO_be48353d`, độ giống 0,88, factor 0.8042)*
- `ESCO_797a4416` Phát triển bản mẫu phần mềm: **1.72/2** (gốc 0 → +3.4% Fit) — *Đạt nhờ kỹ năng tương đương: Thiết kế phần mềm (`ESCO_3bddfd7c`, độ giống 0,89, factor 0.8391)*

## SV106 — Đào Hoàng Phát (`cntt_httt` · Hệ thống thông tin (Chuyển đổi số) · 50 học phần)

| Hạng | (a) Bản cũ 53 mã | (b) Khung thật khớp y hệt (v1) | (c) Khung thật + Tương đương + YC v2 |
|---:|---|---|---|
| #1 | `sys_product` Phân tích Hệ thống / PO (**100%**) | `sys_product` Phân tích Hệ thống / PO (**62.4%**) | `it_ba` IT Business Analyst (**57.3%**) |
| #2 | `web_dev` Lập trình viên Web (**98.8%**) | `fin_accountant` Kế toán & Phân tích Tài chính (**45.3%**) | `data_analyst` Phân tích Dữ liệu (DA/BI) (**47.6%**) |
| #3 | `it_ba` IT Business Analyst (**97.4%**) | `tour_pr_event` Du lịch, Khách sạn & PR-Event (**36.6%**) | `software_eng` Kỹ sư Phần mềm (**40.4%**) |
| #4 | `software_eng` Kỹ sư Phần mềm (**97.2%**) | `digital_marketing` Digital Marketing Specialist (**35%**) | `sys_product` Phân tích Hệ thống / PO (**34.6%**) |
| #5 | `qa_tester` Kiểm thử Phần mềm (QA/QC) (**95.7%**) | `it_ba` IT Business Analyst (**34.4%**) | `data_eng` Kỹ sư Dữ liệu (DE) (**31.4%**) |

### Chi tiết nghề Top 1 ở cột (c): `it_ba` — Chuyên viên Phân tích Nghiệp vụ (IT Business Analyst) (**57.3%** · Phù hợp một phần (Cần bổ sung))
- **Số kỹ năng yêu cầu:** `15` (Cốt lõi đạt: `4/9`)
- **Đạt trực tiếp (không cần tương đương):** **3** kỹ năng
- **Đạt / nâng điểm nhờ kỹ năng tương đương:** **7** kỹ năng
- **Chưa có điểm (0,0/3,0):** **5** kỹ năng

**Kỹ năng đạt trực tiếp:**
- `ONET_2.A.1.d` Kỹ năng nói: **1.37/2.2** (+5.7% Fit · từ 71ENG210023 6.1/10)
- `ESCO_6a7792a9` Xây dựng mô hình quy trình kinh doanh: **2.13/2.5** (+3% Fit · từ 71ISDT40203 7.9/10)
- `ONET_2.B.2.i` Giải quyết vấn đề phức tạp: **2.65/2.3** (+3.4% Fit · từ 71ISDT40703 7.3/10)

**Kỹ năng đạt nhờ tương đương:**
- `ESCO_0ee94c0a` Các kỹ thuật xác định yêu cầu kinh doanh: **2.33/2.1** (gốc 1.03 → +11.4% Fit) — *Đạt nhờ kỹ năng tương đương: Xác định các yêu cầu của khách hàng (`ESCO_0e0c9c11`, độ giống 0,89, factor 0.8581)*
- `ESCO_a8797f21` Tương tác với người dùng để thu thập yêu cầu: **2.43/2.1** (gốc 0 → +11% Fit) — *Đạt nhờ kỹ năng tương đương: Xác định các yêu cầu của khách hàng (`ESCO_0e0c9c11`, độ giống 0,90, factor 0.8942)*
- `ESCO_b04f377b` Phân tích các yêu cầu kinh doanh: **2.24/2.2** (gốc 0 → +8.2% Fit) — *Đạt nhờ kỹ năng tương đương: Thực hiện phân tích yêu cầu hệ thống để giải quyết vấn đề hoặc đạt mục tiêu (`IS2020_ADP_8`, độ giống 0,90, factor 0.9088)*
- `ESCO_56042303` Phân tích quy trình kinh doanh: **1.85/2.1** (gốc 1.55 → +7% Fit) — *Đạt nhờ kỹ năng tương đương: Xây dựng mô hình quy trình kinh doanh (`ESCO_6a7792a9`, độ giống 0,89, factor 0.8696)*
- `ONET_2.B.3.a` Phân tích vận hành: **1.24/2.5** (gốc 0 → +3.6% Fit) — *Đạt nhờ kỹ năng tương đương: Phân tích quy trình kinh doanh (`ESCO_56042303`, độ giống 0,88, factor 0.7972)*
- `ESCO_27ed854c` Thực hiện phân tích kinh doanh: **1.46/2.5** (gốc 0 → +2.1% Fit) — *Đạt nhờ kỹ năng tương đương: Phân tích quy trình kinh doanh (`ESCO_56042303`, độ giống 0,91, factor 0.9442)*
- `ONET_1.A.1.a.4` Khả năng diễn đạt bằng văn bản: **1.15/2.2** (gốc 1.1 → +1.8% Fit) — *Đạt nhờ kỹ năng tương đương: Kỹ năng viết (`ONET_2.A.1.c`, độ giống 0,89, factor 0.8411)*

## SV107 — Nguyễn Thanh Phong (`cntt_httt` · Hệ thống thông tin (Chuyển đổi số) · 49 học phần)

| Hạng | (a) Bản cũ 53 mã | (b) Khung thật khớp y hệt (v1) | (c) Khung thật + Tương đương + YC v2 |
|---:|---|---|---|
| #1 | `it_ba` IT Business Analyst (**100%**) | `sys_product` Phân tích Hệ thống / PO (**68.9%**) | `it_ba` IT Business Analyst (**58.8%**) |
| #2 | `sys_product` Phân tích Hệ thống / PO (**100%**) | `fin_accountant` Kế toán & Phân tích Tài chính (**47.9%**) | `data_analyst` Phân tích Dữ liệu (DA/BI) (**51%**) |
| #3 | `web_dev` Lập trình viên Web (**99.4%**) | `tour_pr_event` Du lịch, Khách sạn & PR-Event (**42%**) | `software_eng` Kỹ sư Phần mềm (**41.4%**) |
| #4 | `software_eng` Kỹ sư Phần mềm (**98.7%**) | `digital_marketing` Digital Marketing Specialist (**38.4%**) | `sys_product` Phân tích Hệ thống / PO (**35.6%**) |
| #5 | `qa_tester` Kiểm thử Phần mềm (QA/QC) (**97.1%**) | `it_ba` IT Business Analyst (**38.1%**) | `data_eng` Kỹ sư Dữ liệu (DE) (**33%**) |

### Chi tiết nghề Top 1 ở cột (c): `it_ba` — Chuyên viên Phân tích Nghiệp vụ (IT Business Analyst) (**58.8%** · Phù hợp một phần (Cần bổ sung))
- **Số kỹ năng yêu cầu:** `15` (Cốt lõi đạt: `4/9`)
- **Đạt trực tiếp (không cần tương đương):** **3** kỹ năng
- **Đạt / nâng điểm nhờ kỹ năng tương đương:** **7** kỹ năng
- **Chưa có điểm (0,0/3,0):** **5** kỹ năng

**Kỹ năng đạt trực tiếp:**
- `ONET_2.A.1.d` Kỹ năng nói: **1.57/2.2** (+6.6% Fit · từ 71ENG210023 7/10)
- `ESCO_6a7792a9` Xây dựng mô hình quy trình kinh doanh: **2.19/2.5** (+3.1% Fit · từ 71ISDT40203 8.1/10)
- `ONET_2.B.2.i` Giải quyết vấn đề phức tạp: **2.72/2.3** (+3.4% Fit · từ 71ISDT40703 7.4/10)

**Kỹ năng đạt nhờ tương đương:**
- `ESCO_0ee94c0a` Các kỹ thuật xác định yêu cầu kinh doanh: **2.48/2.1** (gốc 1.33 → +11.4% Fit) — *Đạt nhờ kỹ năng tương đương: Xác định các yêu cầu của khách hàng (`ESCO_0e0c9c11`, độ giống 0,89, factor 0.8581)*
- `ESCO_a8797f21` Tương tác với người dùng để thu thập yêu cầu: **2.58/2.1** (gốc 0 → +11% Fit) — *Đạt nhờ kỹ năng tương đương: Xác định các yêu cầu của khách hàng (`ESCO_0e0c9c11`, độ giống 0,90, factor 0.8942)*
- `ESCO_b04f377b` Phân tích các yêu cầu kinh doanh: **2.33/2.2** (gốc 0 → +8.2% Fit) — *Đạt nhờ kỹ năng tương đương: Thực hiện phân tích yêu cầu hệ thống để giải quyết vấn đề hoặc đạt mục tiêu (`IS2020_ADP_8`, độ giống 0,90, factor 0.9088)*
- `ESCO_56042303` Phân tích quy trình kinh doanh: **1.9/2.1** (gốc 1.59 → +7.2% Fit) — *Đạt nhờ kỹ năng tương đương: Xây dựng mô hình quy trình kinh doanh (`ESCO_6a7792a9`, độ giống 0,89, factor 0.8696)*
- `ONET_2.B.3.a` Phân tích vận hành: **1.27/2.5** (gốc 0 → +3.7% Fit) — *Đạt nhờ kỹ năng tương đương: Phân tích quy trình kinh doanh (`ESCO_56042303`, độ giống 0,88, factor 0.7972)*
- `ESCO_27ed854c` Thực hiện phân tích kinh doanh: **1.5/2.5** (gốc 0 → +2.1% Fit) — *Đạt nhờ kỹ năng tương đương: Phân tích quy trình kinh doanh (`ESCO_56042303`, độ giống 0,91, factor 0.9442)*
- `ONET_1.A.1.a.4` Khả năng diễn đạt bằng văn bản: **1.32/2.2** (gốc 1.26 → +2% Fit) — *Đạt nhờ kỹ năng tương đương: Kỹ năng viết (`ONET_2.A.1.c`, độ giống 0,89, factor 0.8411)*

## Kiểm tra 4 mục tiêu đánh giá (cột c)

1. **SV301 — `fin_accountant > 0` và nằm trong Top 2:** **ĐẠT** — `fin_accountant` đạt **65.3%**, xếp hạng **#1** (Top 2: `fin_accountant` 65.3%, `sys_product` 8%).
2. **SV201 — `digital_marketing` hoặc `biz_dev_sales` đứng Top 1:** **ĐẠT** — Top 1 là `digital_marketing` (**46.6%**); `digital_marketing` #1 (46.6%), `biz_dev_sales` #2 (13.6%).
3. **SV101 — Top 3 toàn nghề IT & không còn nghề ít kỹ năng:** **ĐẠT** — Top 3: `software_eng` (33.1%, 15 KN), `it_ba` (30.9%, 15 KN), `data_eng` (22.3%, 15 KN); tất cả 13 nghề đều có đúng 15 kỹ năng yêu cầu.
4. **Không có nghề nào `fit > 95%` mà không giải thích được:** **ĐẠT** — Có **0** cặp (SV, nghề) có `fit > 95%`.
