# -*- coding: utf-8 -*-
"""
Công cụ đồng bộ khung năng lực thật (Phần 2, 3, 4, 5):
  - Chế độ `--chuan-bi-skills-csv`: chỉ xuất src/data/csv/skills_taxonomy.csv từ skills_that.json
    để gọi POST /reindex trước khi chạy Phần 5 (CHƯA ghi database/vlu_career_db.json).
  - Chế độ `--ghi-db`: sau khi người dùng duyệt Phần 5, ghi toàn bộ (skillGroups, skills thật,
    jobRoles thật, courses đã cập nhật nội dung CLO thật, cloMappings mới + deprecated cũ)
    vào database/vlu_career_db.json (có sao lưu nếu chưa có bản backup hôm nay).
"""
import argparse
import csv
import datetime
import json
import shutil
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

KHUNG_DIR = Path(__file__).resolve().parent
ROOT = KHUNG_DIR.parent.parent
DB_PATH = ROOT / "database" / "vlu_career_db.json"
CSV_DIR = ROOT / "src" / "data" / "csv"

SKILLS_THAT_PATH = KHUNG_DIR / "out" / "skills_that.json"
SKILL_GROUPS_PATH = KHUNG_DIR / "out" / "skill_groups.json"
JOB_ROLES_THAT_PATH = KHUNG_DIR / "out" / "job_roles_that.json"
CLO_MAP_DRAFT_PATH = KHUNG_DIR / "out" / "clo_mapping_moi.json"


def ghi_skills_taxonomy_csv(skills):
    CSV_DIR.mkdir(parents=True, exist_ok=True)
    out = CSV_DIR / "skills_taxonomy.csv"
    cols = ["skill_id", "major_id", "framework", "domain", "name_vi", "name_en", "market_demand_pct", "keywords", "description"]
    with open(out, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(cols)
        for sk in skills:
            kws = "|".join(sk.get("keywords") or [])
            w.writerow([
                sk.get("id", ""),
                sk.get("majorId", "cntt_httt"),
                sk.get("framework", ""),
                sk.get("domain", ""),
                sk.get("nameVi", ""),
                sk.get("nameEn", ""),
                sk.get("marketDemandPct", 0),
                kws,
                sk.get("description", ""),
            ])
    print(f"[CSV] Đã ghi {len(skills)} kỹ năng thật -> {out}", flush=True)


def ghi_vao_db():
    today = datetime.datetime.now().strftime("%Y%m%d")
    backup = DB_PATH.with_name(f"vlu_career_db.backup_khung_{today}.json")
    if not backup.exists():
        shutil.copy2(DB_PATH, backup)
        print(f"[BACKUP] Đã sao lưu -> {backup}")
    else:
        print(f"[BACKUP] Giữ nguyên bản sao lưu đã tạo trước đó: {backup}")

    db = json.loads(DB_PATH.read_text(encoding="utf-8"))
    skills = json.loads(SKILLS_THAT_PATH.read_text(encoding="utf-8"))
    groups = json.loads(SKILL_GROUPS_PATH.read_text(encoding="utf-8"))
    roles = json.loads(JOB_ROLES_THAT_PATH.read_text(encoding="utf-8"))
    clo_draft = json.loads(CLO_MAP_DRAFT_PATH.read_text(encoding="utf-8"))

    real_skill_ids = {s["id"] for s in skills}

    # 1. Cập nhật skillGroups & skills thật
    db["skillGroups"] = groups
    db["skills"] = skills

    # 2. Cập nhật jobRoles (giữ thêm các nghề do Admin tự thêm nếu có ngoài 13 nghề chuẩn)
    roles_by_id = {r["id"]: r for r in roles}
    extra_custom_roles = [r for r in db.get("jobRoles", []) if r["id"] not in roles_by_id]
    db["jobRoles"] = roles + extra_custom_roles

    # 3. Cập nhật courses (đã thay nội dung CLO theo đề cương thật clo_HTTT.csv)
    db["courses"] = clo_draft["coursesUpdated"]

    # 4. Toàn bộ ánh xạ cũ (trỏ tới bộ 53 mã cũ trước khi chuyển khung thật) -> status = "deprecated"
    old_mappings = db.get("cloMappings", [])
    deprecated = []
    for m in old_mappings:
        m2 = dict(m)
        m2["status"] = "deprecated"
        deprecated.append(m2)

    # Gộp ánh xạ mới (đã duyệt ở Phần 5) + ánh xạ cũ deprecated
    new_mappings = clo_draft["newMappings"]
    db["cloMappings"] = new_mappings + deprecated

    # Đảm bảo tuyệt đối không ghi khóa Gemini vào vlu_career_db.json
    if isinstance(db.get("config"), dict):
        db["config"]["geminiApiKey"] = ""
    db["lastUpdatedAt"] = datetime.datetime.now().strftime("%H:%M:%S %d/%m/%Y")
    db["_updatedAtTs"] = int(datetime.datetime.now().timestamp() * 1000)

    DB_PATH.write_text(json.dumps(db, ensure_ascii=False, indent=2), encoding="utf-8")
    ghi_skills_taxonomy_csv(skills)
    print(f"[DB] Đã cập nhật {DB_PATH}:")
    print(f"     - skillGroups : {len(groups)}")
    print(f"     - skills thật : {len(skills)}")
    print(f"     - jobRoles    : {len(db['jobRoles'])}")
    print(f"     - courses     : {len(db['courses'])}")
    print(f"     - cloMappings : {len(new_mappings)} mới (pending) + {len(deprecated)} cũ (deprecated) = {len(db['cloMappings'])}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--chuan-bi-skills-csv", action="store_true")
    ap.add_argument("--ghi-db", action="store_true")
    args = ap.parse_args()

    if args.chuan_bi_skills_csv:
        skills = json.loads(SKILLS_THAT_PATH.read_text(encoding="utf-8"))
        ghi_skills_taxonomy_csv(skills)
    elif args.ghi_db:
        ghi_vao_db()
    else:
        ap.print_help()


if __name__ == "__main__":
    main()
