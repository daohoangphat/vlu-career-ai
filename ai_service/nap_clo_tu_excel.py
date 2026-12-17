# -*- coding: utf-8 -*-
"""
Script nạp 18 học phần & 91 CLO ngành HTTT từ file Excel vào VLU CareerAI (Phần D).

Nguồn (CHỈ ĐỌC, không sửa file gốc):
  - Sheet "CLO đã trích": STT, Nhóm, Mã học phần, Tên học phần, Mã CLO, Nội dung CLO,
    Động từ Bloom, Mức Bloom, Nguồn.
  - Sheet "Học phần theo chuẩn xét": Mã học phần, Tên học phần, TC, Nhóm, Khối kiến thức,
    Bạn đã học (HK).

Cách dùng:
  1. Xem trước (chỉ xuất file trung gian ai_service/out/courses_moi.json + in bảng tóm tắt):
       python ai_service/nap_clo_tu_excel.py
  2. Ghi thật vào database/vlu_career_db.json (tự sao lưu thành vlu_career_db.backup_<ngày>.json):
       python ai_service/nap_clo_tu_excel.py --ghi
  (Có thể truyền --excel "<đường dẫn file xlsx>" nếu đặt file ở vị trí khác.)
"""
import argparse
import datetime
import json
import re
import shutil
import sys
import unicodedata
from collections import OrderedDict
from pathlib import Path

import openpyxl

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

AI_DIR = Path(__file__).resolve().parent
ROOT = AI_DIR.parent
DB_PATH = ROOT / "database" / "vlu_career_db.json"
ALIAS_JS_PATH = ROOT / "src" / "data" / "vlu_transcript_dict.js"
OUT_PATH = AI_DIR / "out" / "courses_moi.json"
DEFAULT_EXCEL = Path(r"D:\đồ án\de-cuong-trang-e\Thong_ke_CLO_toan_nganh_HTTT_theo_chuan_xet.xlsx")

# Bảng suy luận Mức Bloom tiếng Việt từ động từ hành động đầu câu (6 bậc Bloom chuẩn)
BLOOM_RULES = [
    ("Sáng tạo", [
        "thiết kế", "xây dựng", "phát triển", "tạo lập", "đề xuất", "sáng tạo",
        "lập kế hoạch", "hoạch định", "tổng hợp", "khởi tạo", "biên soạn"
    ]),
    ("Đánh giá", [
        "đánh giá", "lựa chọn", "phản biện", "nhận xét", "kiểm định", "bảo vệ",
        "thẩm định", "biện luận", "đề xuất giải pháp", "xác nhận"
    ]),
    ("Phân tích", [
        "phân tích", "so sánh", "đối chiếu", "phân loại", "điều tra", "khảo sát",
        "chẩn đoán", "mô hình hóa", "xác định nguyên nhân", "kiểm thử"
    ]),
    ("Vận dụng", [
        "áp dụng", "vận dụng", "sử dụng", "thực hiện", "thực thi", "thành thạo",
        "triển khai", "tính toán", "giải quyết", "chủ động giải quyết", "giao tiếp",
        "biết cách tổ chức", "tổ chức", "lập trình", "cài đặt", "cấu hình", "viết",
        "thao tác", "chứng minh"
    ]),
    ("Hiểu", [
        "trình bày", "giải thích", "nhận biết", "phân biệt", "mô tả", "tóm tắt",
        "diễn giải", "thể hiện", "hiểu", "nắm vững", "nhận thức", "có thói quen",
        "tuân thủ", "ý thức", "chủ động"
    ]),
    ("Nhớ", [
        "nhớ", "liệt kê", "nhận diện", "gọi tên", "nêu tên", "nhắc lại", "xác định", "nêu"
    ]),
]

VALID_BLOOMS = {"Nhớ", "Hiểu", "Vận dụng", "Phân tích", "Đánh giá", "Sáng tạo"}


def nfc(s):
    if s is None:
        return ""
    return unicodedata.normalize("NFC", str(s)).strip()


def doc_bi_danh_ma_hp():
    """Đọc bảng VLU_COURSE_CODE_ALIASES trực tiếp từ src/data/vlu_transcript_dict.js (được parser.js export)."""
    aliases = {}
    if not ALIAS_JS_PATH.exists():
        return aliases
    txt = ALIAS_JS_PATH.read_text(encoding="utf-8")
    m = re.search(r"export\s+const\s+VLU_COURSE_CODE_ALIASES\s*=\s*\{([^}]*)\}", txt, re.S)
    if not m:
        return aliases
    for k, v in re.findall(r"['\"]([A-Za-z0-9]+)['\"]\s*:\s*['\"]([A-Za-z0-9]+)['\"]", m.group(1)):
        aliases[k.upper()] = v.upper()
    return aliases


def suy_luan_bloom(clo_text, verb_col=""):
    """Suy luận Mức Bloom từ cột Động từ Bloom hoặc động từ ĐẦU CÂU trong Nội dung CLO."""
    cand = nfc(verb_col).lower()
    body = nfc(clo_text).lower()
    head = body[:45]

    # Bước 1: Ưu tiên khớp đúng động từ ở đầu câu (hoặc cột Động từ Bloom nếu có)
    for probe in ([cand] if cand else []) + [head]:
        for level, verbs in BLOOM_RULES:
            for v in verbs:
                if probe.startswith(v):
                    return level, v

    # Bước 2: Nếu đầu câu không nằm trong bảng -> tìm động từ xuất hiện sớm nhất trong 45 ký tự đầu rồi toàn câu
    for probe in (head, body):
        best = None
        for level, verbs in BLOOM_RULES:
            for v in verbs:
                m = re.search(rf"(?:^|[\s,.;:])({re.escape(v)})(?=$|[\s,.;:])", probe)
                if m:
                    pos = m.start(1)
                    if best is None or pos < best[0]:
                        best = (pos, level, v)
        if best is not None:
            return best[1], best[2]

    return "Hiểu", "(mặc định)"


def chuan_hoa_hoc_ky(hk_str):
    """Quy đổi '2023-2024 HK01' -> 'HK1' ... '2025-2026 HK03' -> 'HK9' theo khóa K29 (2023-2027)."""
    s = nfc(hk_str)
    m = re.search(r"(20\d{2})\s*-\s*20\d{2}\s*HK\s*0?(\d)", s, re.I)
    if m:
        year = int(m.group(1))
        term = int(m.group(2))
        hk_num = (year - 2023) * 3 + term
        if 1 <= hk_num <= 12:
            return f"HK{hk_num}"
    m2 = re.search(r"HK\s*0?(\d+)", s, re.I)
    if m2:
        return f"HK{int(m2.group(1))}"
    return "HK5"


def bo_dau_tieng_viet(s):
    txt = unicodedata.normalize("NFD", nfc(s).lower())
    txt = "".join(ch for ch in txt if unicodedata.category(ch) != "Mn")
    txt = txt.replace("đ", "d")
    txt = re.sub(r"[^a-z0-9\s]", " ", txt)
    return re.sub(r"\s+", " ", txt).strip()


def xac_dinh_pham_vi_hoc_phan(code, name, khoi, nhom):
    """Phân biệt học phần bắt buộc toàn trường (Thể chất / Anh văn -> majorId='ALL') với học phần thuộc ngành HTTT."""
    c = nfc(code).upper()
    norm_name = bo_dau_tieng_viet(name)

    if re.match(r"^\d{2}PE[A-Z]{0,2}\d+", c) or re.search(
        r"\b(boi loi|giao duc the chat|the chat|futsal|bong chuyen|bong ro|cau long|co vua|vo thuat|aerobic)\b",
        norm_name,
    ):
        return "ALL", "Thể chất · Bắt buộc toàn trường (*)"

    if re.match(r"^\d{2}ENG\d+", c) or re.search(
        r"\b(anh van|kiem tra tieng anh dau khoa|tieng anh khong chuyen|tieng anh dai cuong)\b",
        norm_name,
    ):
        return "ALL", "Anh văn · Bắt buộc toàn trường"

    if re.match(r"^\d{2}(POL[A-Z]?|NAD\d|LAWG|ENVH|SSK\d)\d+", c) or re.search(
        r"\b(triet hoc mac lenin|kinh te chinh tri mac lenin|chu nghia xa hoi khoa hoc|tu tuong ho chi minh|lich su dang|gdqp|quoc phong)\b",
        norm_name,
    ):
        if re.match(r"^\d{2}NAD", c) or re.search(r"\b(gdqp|quoc phong)\b", norm_name):
            return "ALL", "Giáo dục QP-AN · Bắt buộc toàn trường (*)"
        return "ALL", "Lý luận chính trị · Bắt buộc toàn trường"

    return "cntt_httt", chuan_hoa_nhom_kien_thuc(khoi, nhom)


def chuan_hoa_nhom_kien_thuc(khoi, nhom):
    """Ánh xạ cột 'Khối kiến thức' sang nhãn ngắn gọn đồng bộ với courses hiện có."""
    k = nfc(khoi).lower()
    if "chuyên ngành" in k:
        return "Chuyên ngành"
    if "cơ sở ngành" in k:
        return "Cơ sở ngành"
    if "điều kiện" in k:
        return "Điều kiện (*)"
    if "đại cương" in k or "toán" in k or "khoa học" in k:
        return "Đại cương"
    return nfc(khoi) or nfc(nhom) or "Chuyên ngành"


def chuan_hoa_ma_clo(raw_clo, course_code):
    """Chuẩn hóa thành '<mã HP>.CLO<n>'."""
    s = nfc(raw_clo).upper()
    m = re.search(r"CLO\s*0?(\d+)", s)
    if m:
        return f"{course_code}.CLO{int(m.group(1))}"
    return f"{course_code}.{s}"


def doc_excel(excel_path, aliases):
    wb = openpyxl.load_workbook(excel_path, read_only=True, data_only=True)

    # 1. Đọc sheet "Học phần theo chuẩn xét" để lấy TC, Khối kiến thức, Bạn đã học (HK), Nhóm
    ws_hp = wb["Học phần theo chuẩn xét"]
    hp_rows = list(ws_hp.iter_rows(values_only=True))
    hp_head = [nfc(x) for x in hp_rows[0]]
    hp_info = {}
    for r in hp_rows[1:]:
        row = dict(zip(hp_head, r))
        code = nfc(row.get("Mã học phần")).upper()
        if code:
            hp_info[code] = row

    # 2. Đọc sheet "CLO đã trích" (91 CLO của 18 học phần)
    ws_clo = wb["CLO đã trích"]
    clo_rows = list(ws_clo.iter_rows(values_only=True))
    clo_head = [nfc(x) for x in clo_rows[0]]

    grouped = OrderedDict()
    bloom_suy_luan = []

    for r in clo_rows[1:]:
        row = dict(zip(clo_head, r))
        raw_code = nfc(row.get("Mã học phần")).upper()
        clo_text = nfc(row.get("Nội dung CLO"))
        if not raw_code or not clo_text:
            continue

        # Áp dụng bí danh mã học phần (VLU_COURSE_CODE_ALIASES trong parser.js / vlu_transcript_dict.js)
        canonical_code = aliases.get(raw_code, raw_code)
        meta = hp_info.get(raw_code) or hp_info.get(canonical_code) or {}

        if canonical_code not in grouped:
            tc_val = meta.get("TC")
            try:
                credits = int(tc_val) if tc_val is not None and str(tc_val).strip() != "" else 3
            except ValueError:
                credits = 3
            course_name = nfc(meta.get("Tên học phần") or row.get("Tên học phần"))
            major_id, course_group = xac_dinh_pham_vi_hoc_phan(
                canonical_code,
                course_name,
                meta.get("Khối kiến thức"),
                meta.get("Nhóm") or row.get("Nhóm"),
            )
            grouped[canonical_code] = {
                "majorId": major_id,
                "code": canonical_code,
                "sourceCode": raw_code,
                "name": course_name,
                "credits": credits,
                "semester": chuan_hoa_hoc_ky(meta.get("Bạn đã học (HK)")),
                "group": course_group,
                "clos": []
            }

        clo_id = chuan_hoa_ma_clo(row.get("Mã CLO"), canonical_code)
        raw_bloom = nfc(row.get("Mức Bloom"))
        verb_col = nfc(row.get("Động từ Bloom"))

        if raw_bloom in VALID_BLOOMS:
            bloom = raw_bloom
        else:
            bloom, matched_verb = suy_luan_bloom(clo_text, verb_col)
            bloom_suy_luan.append({
                "cloId": clo_id,
                "sourceCode": raw_code,
                "courseName": grouped[canonical_code]["name"],
                "inferredBloom": bloom,
                "matchedVerb": matched_verb,
                "note": "bloom suy luận",
                "text": clo_text
            })

        grouped[canonical_code]["clos"].append({
            "id": clo_id,
            "bloom": bloom,
            "text": clo_text
        })

    return list(grouped.values()), bloom_suy_luan


def gop_vao_courses(existing_courses, excel_courses):
    """
    Gộp vào danh sách courses hiện có:
      - Học phần đã có (cùng mã sau khi quy đổi bí danh): chỉ thêm CLO còn thiếu, KHÔNG xóa CLO cũ.
      - Học phần mới: thêm mới.
    """
    merged = json.loads(json.dumps(existing_courses, ensure_ascii=False))
    by_code = {c["code"].upper(): c for c in merged}

    new_courses_added = []
    updated_courses = []
    total_new_clos = 0

    for ec in excel_courses:
        clean_course = {
            "majorId": ec["majorId"],
            "code": ec["code"],
            "name": ec["name"],
            "credits": ec["credits"],
            "semester": ec["semester"],
            "group": ec["group"],
            "clos": ec["clos"]
        }
        code = ec["code"].upper()
        if code in by_code:
            target = by_code[code]
            if clean_course["majorId"] == "ALL":
                target["majorId"] = "ALL"
                target["group"] = clean_course["group"]
            existing_clo_ids = {cl["id"].upper() for cl in target.get("clos", [])}
            added_here = []
            for cl in clean_course["clos"]:
                if cl["id"].upper() not in existing_clo_ids:
                    target.setdefault("clos", []).append(cl)
                    existing_clo_ids.add(cl["id"].upper())
                    added_here.append(cl["id"])
            if added_here:
                total_new_clos += len(added_here)
                updated_courses.append({
                    "code": code,
                    "sourceCode": ec["sourceCode"],
                    "name": target["name"],
                    "addedClos": added_here
                })
        else:
            merged.append(clean_course)
            by_code[code] = clean_course
            total_new_clos += len(clean_course["clos"])
            new_courses_added.append({
                "code": code,
                "name": clean_course["name"],
                "credits": clean_course["credits"],
                "semester": clean_course["semester"],
                "group": clean_course["group"],
                "cloCount": len(clean_course["clos"])
            })

    return merged, new_courses_added, updated_courses, total_new_clos


def main():
    ap = argparse.ArgumentParser(description="Nạp 18 học phần & CLO HTTT từ Excel vào VLU CareerAI.")
    ap.add_argument("--excel", default=str(DEFAULT_EXCEL), help="Đường dẫn file Excel nguồn")
    ap.add_argument("--ghi", action="store_true", help="Ghi trực tiếp vào database/vlu_career_db.json (có sao lưu)")
    args = ap.parse_args()

    excel_path = Path(args.excel)
    if not excel_path.exists():
        raise SystemExit(f"[LỖI] Không tìm thấy file Excel: {excel_path}")

    aliases = doc_bi_danh_ma_hp()
    db = json.loads(DB_PATH.read_text(encoding="utf-8"))
    excel_courses, bloom_suy_luan = doc_excel(excel_path, aliases)
    merged_courses, new_courses, updated_courses, total_new_clos = gop_vao_courses(db["courses"], excel_courses)

    # Ghi file trung gian ai_service/out/courses_moi.json để kiểm tra trước/sau khi gộp
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "generatedAt": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "excelSource": str(excel_path),
        "aliasesUsed": aliases,
        "summary": {
            "excelCoursesCount": len(excel_courses),
            "excelClosCount": sum(len(c["clos"]) for c in excel_courses),
            "existingCoursesBefore": len(db["courses"]),
            "coursesAfterMerge": len(merged_courses),
            "newCoursesAddedCount": len(new_courses),
            "existingCoursesUpdatedCount": len(updated_courses),
            "totalNewClosAdded": total_new_clos,
            "inferredBloomCount": len(bloom_suy_luan),
        },
        "newCoursesAdded": new_courses,
        "existingCoursesUpdated": updated_courses,
        "bloomSuyLuan": bloom_suy_luan,
        "excelCoursesFormatted": [
            {k: v for k, v in c.items() if k != "sourceCode"} for c in excel_courses
        ],
        "mergedCourses": merged_courses,
    }
    OUT_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

    # In bảng tóm tắt
    print("=" * 72)
    print("  TÓM TẮT NẠP CLO TỪ EXCEL (PHẦN D)")
    print("=" * 72)
    print(f"  File nguồn             : {excel_path.name}")
    print(f"  Bí danh mã HP áp dụng  : {aliases}")
    print(f"  Số học phần trong Excel: {len(excel_courses)} HP ({payload['summary']['excelClosCount']} CLO)")
    print(f"  Học phần trước khi gộp : {len(db['courses'])} HP (toàn trường)")
    print(f"  Học phần thêm mới      : {len(new_courses)} HP")
    for nc in new_courses:
        print(f"    + {nc['code']} | {nc['credits']} TC | {nc['semester']} | {nc['group']} | {nc['cloCount']} CLO | {nc['name']}")
    print(f"  Học phần cũ bổ sung CLO: {len(updated_courses)} HP")
    for uc in updated_courses:
        alias_note = f" (từ mã bí danh {uc['sourceCode']})" if uc["sourceCode"] != uc["code"] else ""
        print(f"    ~ {uc['code']}{alias_note}: thêm {', '.join(uc['addedClos'])}")
    print(f"  Tổng số CLO thêm mới   : {total_new_clos} CLO")
    print(f"  Số CLO suy luận Bloom  : {len(bloom_suy_luan)} CLO (xem mục bloomSuyLuan trong {OUT_PATH.name})")
    print(f"  File trung gian đã xuất: {OUT_PATH}")

    if args.ghi:
        today = datetime.datetime.now().strftime("%Y%m%d")
        backup_path = DB_PATH.with_name(f"vlu_career_db.backup_{today}.json")
        shutil.copy2(DB_PATH, backup_path)
        db["courses"] = merged_courses
        db["lastUpdatedAt"] = datetime.datetime.now().strftime("%H:%M:%S %d/%m/%Y")
        db["_updatedAtTs"] = int(datetime.datetime.now().timestamp() * 1000)
        # Đảm bảo tuyệt đối không ghi khóa Gemini vào vlu_career_db.json
        if isinstance(db.get("config"), dict):
            db["config"]["geminiApiKey"] = ""
        DB_PATH.write_text(json.dumps(db, ensure_ascii=False, indent=2), encoding="utf-8")
        print("-" * 72)
        print(f"  [ĐÃ SAO LƯU] {backup_path}")
        print(f"  [ĐÃ CẬP NHẬT] {DB_PATH} (tổng {len(merged_courses)} học phần)")
    else:
        print("-" * 72)
        print("  Chế độ xem trước (chưa sửa database/vlu_career_db.json).")
        print("  Chạy lại với --ghi để sao lưu và ghi vào CSDL.")


if __name__ == "__main__":
    main()
