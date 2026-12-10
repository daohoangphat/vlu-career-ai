# -*- coding: utf-8 -*-
"""
Bước 3 (ghi DB): Sao lưu database/vlu_career_db.json thành
database/vlu_career_db.backup_tuongduong_20261209.json, sau đó ghi:
  - skillEquivalences từ ai_service/khung/out/skill_tuong_duong.json
  - jobRoles v2 từ ai_service/khung/out/job_roles_that_v2.json
và đồng bộ lại các file CSV trong src/data/csv/.

Đảm bảo tuyệt đối KHÔNG ghi khóa Gemini vào database/vlu_career_db.json.
"""
import csv
import datetime
import json
import shutil
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

PARAMS = {
    "BACKUP_FILENAME": "vlu_career_db.backup_tuongduong_20261209.json",
    "DEFAULT_EQ_STATUS": "approved",
}

KHUNG_DIR = Path(__file__).resolve().parent
ROOT = KHUNG_DIR.parent.parent
DB_PATH = ROOT / "database" / "vlu_career_db.json"
CSV_DIR = ROOT / "src" / "data" / "csv"
EQ_JSON_PATH = KHUNG_DIR / "out" / "skill_tuong_duong.json"
ROLES_V2_PATH = KHUNG_DIR / "out" / "job_roles_that_v2.json"


def ghi_csv(path, headers, rows):
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(headers)
        w.writerows(rows)


def dong_bo_csv_nghe(job_roles):
    """Đồng bộ job_role_requirements.csv và job_descriptions_jds.csv khớp với jobRoles v2."""
    jd_rows = []
    req_rows = []
    for role in job_roles:
        rm_id = role.get("majorId") or "cntt_httt"
        for jd in (role.get("sampleJDs") or []):
            jd_rows.append([
                jd.get("id", ""), role.get("id", ""), rm_id, role.get("title", ""),
                jd.get("source", ""), jd.get("title", ""), jd.get("company", ""),
                jd.get("level", ""), jd.get("salary", ""), jd.get("evidence", ""),
            ])
        for rq in (role.get("requiredSkills") or []):
            req_rows.append([
                role.get("id", ""), rm_id, role.get("title", ""), role.get("jdCount", 0),
                role.get("salaryRange", ""), rq.get("skillId", ""),
                rq.get("requiredLevel", 0), rq.get("prevalence", 0),
                "True" if rq.get("essential") else "False",
            ])

    ghi_csv(
        CSV_DIR / "job_descriptions_jds.csv",
        ["jd_id", "job_role_id", "major_id", "job_role_title", "source", "jd_title", "company", "level", "salary", "jd_evidence"],
        jd_rows,
    )
    ghi_csv(
        CSV_DIR / "job_role_requirements.csv",
        ["job_role_id", "major_id", "job_role_title", "jd_count", "salary_range", "skill_id", "required_level", "prevalence_pct", "is_essential"],
        req_rows,
    )
    print(f"[CSV] Đã đồng bộ job_role_requirements.csv ({len(req_rows)} dòng) & job_descriptions_jds.csv ({len(jd_rows)} dòng).")


def main():
    backup_path = DB_PATH.with_name(PARAMS["BACKUP_FILENAME"])
    if not backup_path.exists():
        shutil.copy2(DB_PATH, backup_path)
        print(f"[BACKUP] Đã sao lưu -> {backup_path}")
    else:
        print(f"[BACKUP] Giữ nguyên bản sao lưu đã có: {backup_path}")

    db = json.loads(DB_PATH.read_text(encoding="utf-8"))
    eq_list = json.loads(EQ_JSON_PATH.read_text(encoding="utf-8"))
    roles_v2 = json.loads(ROLES_V2_PATH.read_text(encoding="utf-8"))

    # Bảo lưu trạng thái rejected nếu trong DB đã từng có
    old_rejected = {
        f"{x.get('sourceId')}->{x.get('targetId')}"
        for x in (db.get("skillEquivalences") or [])
        if x.get("status") == "rejected"
    }
    equivalences = []
    for item in eq_list:
        k = f"{item['sourceId']}->{item['targetId']}"
        equivalences.append({
            **item,
            "status": "rejected" if k in old_rejected else item.get("status", PARAMS["DEFAULT_EQ_STATUS"]),
        })

    # Cập nhật jobRoles v2 (giữ các nghề custom do Admin tạo thêm nếu có ngoài 13 nghề chuẩn)
    roles_v2_ids = {r["id"] for r in roles_v2}
    extra_roles = [r for r in (db.get("jobRoles") or []) if r.get("id") not in roles_v2_ids]
    db["jobRoles"] = roles_v2 + extra_roles
    db["skillEquivalences"] = equivalences

    # Tuyệt đối không ghi khóa Gemini vào vlu_career_db.json
    if isinstance(db.get("config"), dict):
        db["config"]["geminiApiKey"] = ""

    now = datetime.datetime.now()
    db["lastUpdatedAt"] = now.strftime("%H:%M:%S %d/%m/%Y")
    db["_updatedAtTs"] = int(now.timestamp() * 1000)

    DB_PATH.write_text(json.dumps(db, ensure_ascii=False, indent=2), encoding="utf-8")
    dong_bo_csv_nghe(db["jobRoles"])

    print(f"[DB] Đã cập nhật {DB_PATH}:")
    print(f"     - skillEquivalences : {len(equivalences)} cặp (đang dùng: {sum(1 for x in equivalences if x['status'] != 'rejected')})")
    print(f"     - jobRoles          : {len(db['jobRoles'])} nghề ({sum(len(r.get('requiredSkills', [])) for r in db['jobRoles'])} dòng yêu cầu)")


if __name__ == "__main__":
    main()
