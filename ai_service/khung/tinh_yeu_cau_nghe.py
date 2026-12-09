# -*- coding: utf-8 -*-
"""
Phần 4: Tính lại requiredSkills, jdCount, sampleJDs cho cả 13 nghề từ dữ liệu THẬT
(bỏ hoàn toàn số liệu gõ tay).

Quy tắc:
  - Ngành cntt_httt (8 nghề IT):
      * prevalence    = cột prevalence_pct trong jd_prevalence_HTTT.csv
      * requiredLevel = cột muc_yeu_cau_tb_0_3 trong jd_prevalence_HTTT.csv
      * jdCount       = cột tong_jd_cua_nghe trong jd_prevalence_HTTT.csv
      * essential     = true nếu prevalence >= 50 HOẶC là ESCO essential skill của nghề
      * source        = "jd_that_HTTT"
      * sampleJDs     = 3 JD thật từ jd_HTTT.jsonl (id, vi_tri, cong_ty, url, đoạn yeu_cau)
  - Các ngành khác (5 nghề chưa có JD):
      * prevalence    = round((số nghề ESCO của role có kỹ năng đó / tổng số nghề ESCO của role) * 100)
                        (với kỹ năng O*NET: round(importance_1_5 / 5 * 100))
      * essential     = true nếu kỹ năng là essential ở >= 1/2 số nghề ESCO của role
                        HOẶC O*NET importance >= 3.5
      * requiredLevel = round(level_0_7 / 7 * 3, 1) nếu có O*NET, ngược lại essential 2.0 / optional 1.5
      * jdCount       = 0
      * source        = "khung_chuan_chua_co_JD"
      * sampleJDs     = []
  - Mỗi nghề giữ tối đa 15 kỹ năng có prevalence * (1.5 nếu essential, 0.75 nếu không) cao nhất.

Chạy:
  D:\\demo-e5\\.venv\\Scripts\\python.exe ai_service/khung/tinh_yeu_cau_nghe.py
"""
import csv
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

KHUNG_DIR = Path(__file__).resolve().parent
ROOT = KHUNG_DIR.parent.parent
SRC = Path(r"D:\đồ án\khung-that")
DL = SRC / "du_lieu"
DB_DIR = ROOT / "database"

SKILLS_THAT_PATH = KHUNG_DIR / "out" / "skills_that.json"
OUT_PATH = KHUNG_DIR / "out" / "job_roles_that.json"
MAX_REQ_PER_ROLE = 15


def doc_csv(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def lam_sach_doan(txt, max_len=420):
    s = re.sub(r"\s+", " ", str(txt or "")).strip()
    if len(s) > max_len:
        s = s[:max_len].rsplit(" ", 1)[0].rstrip(",.;:") + "…"
    return s


def chon_3_jd_mau(jd_list):
    """Chọn tối đa 3 JD thật có đoạn yeu_cau rõ ràng và url gốc, ưu tiên đa dạng nguồn TopDev/VietJobs."""
    hop_le = [j for j in jd_list if len(str(j.get("yeu_cau") or "").strip()) >= 40]
    if len(hop_le) < 3:
        hop_le = list(jd_list)

    # Ưu tiên JD có cả url và độ dài yeu_cau vừa phải (100..1500 ký tự)
    def score_jd(j):
        yc = len(str(j.get("yeu_cau") or "").strip())
        has_url = 1 if str(j.get("url") or "").strip() else 0
        good_len = 1 if 100 <= yc <= 1500 else 0
        return (has_url, good_len, min(yc, 800))

    hop_le.sort(key=score_jd, reverse=True)
    picked = []
    seen_ids = set()
    # Cố gắng lấy ít nhất 1 TopDev và 1 VietJobs nếu đều có
    for src_name in ("topdev", "vietjobs"):
        for j in hop_le:
            if j["id"] not in seen_ids and src_name in str(j.get("nguon") or "").lower():
                picked.append(j)
                seen_ids.add(j["id"])
                break
    for j in hop_le:
        if len(picked) >= 3:
            break
        if j["id"] not in seen_ids:
            picked.append(j)
            seen_ids.add(j["id"])

    out = []
    for j in picked[:3]:
        raw_id = str(j.get("id") or "").strip()
        jd_tag = raw_id if raw_id.upper().startswith("JD:") else f"JD:{raw_id}"
        nguon_raw = str(j.get("nguon") or "").strip()
        source_lbl = "TopDev" if "topdev" in nguon_raw.lower() else ("VietJobs" if "vietjobs" in nguon_raw.lower() else nguon_raw)
        out.append({
            "id": jd_tag,
            "source": source_lbl,
            "title": str(j.get("vi_tri") or "").strip(),
            "company": str(j.get("cong_ty") or "").strip(),
            "level": "",
            "salary": "",
            "url": str(j.get("url") or "").strip(),
            "evidence": lam_sach_doan(j.get("yeu_cau") or j.get("mo_ta") or ""),
        })
    return out


def main():
    nghe_chuan = {
        k: v for k, v in json.loads((SRC / "scripts" / "nghe_chuan.json").read_text(encoding="utf-8")).items()
        if not k.startswith("_")
    }
    skills_that = {s["id"]: s for s in json.loads(SKILLS_THAT_PATH.read_text(encoding="utf-8"))}

    # Đọc thông tin mô tả nghề hiện có từ DB gốc (giữ title, shortTitle, description, levelTags, salaryRange)
    backups = sorted(DB_DIR.glob("vlu_career_db.backup_khung_*.json"))
    db_src = backups[0] if backups else (DB_DIR / "vlu_career_db.json")
    db = json.loads(db_src.read_text(encoding="utf-8"))
    old_roles = {r["id"]: r for r in db.get("jobRoles", [])}

    # 1. Đọc esco_nghe_kynang.csv
    esco_occs_by_role = defaultdict(set)          # role_id -> set(uri_nghe)
    esco_skill_occs = defaultdict(lambda: defaultdict(set))   # role_id -> skill_id -> set(uri_nghe)
    esco_skill_ess = defaultdict(lambda: defaultdict(set))    # role_id -> skill_id -> set(uri_nghe essential)
    for r in doc_csv(DL / "esco_nghe_kynang.csv"):
        rid, uri, sid, qh = r["role_id"], r["uri_nghe"], r["ma_ky_nang"].strip(), r["quan_he"].strip()
        esco_occs_by_role[rid].add(uri)
        esco_skill_occs[rid][sid].add(uri)
        if qh == "essential":
            esco_skill_ess[rid][sid].add(uri)

    # 2. Đọc onet_nghe_ksa.csv (nếu 1 role có nhiều mã O*NET thì lấy trung bình importance & level)
    onet_by_role = defaultdict(lambda: defaultdict(list))  # role_id -> ma_ksa -> list[(imp, lvl)]
    onet_codes_by_role = defaultdict(set)
    for r in doc_csv(DL / "onet_nghe_ksa.csv"):
        rid, sid = r["role_id"], r["ma_ksa"].strip()
        onet_codes_by_role[rid].add(r["ma_onet"])
        try:
            imp = float(r["importance_1_5"]) if r.get("importance_1_5") else None
            lvl = float(r["level_0_7"]) if r.get("level_0_7") else None
        except ValueError:
            continue
        if imp is not None:
            onet_by_role[rid][sid].append((imp, lvl))

    # 3. Đọc jd_prevalence_HTTT.csv
    jd_prev_by_role = defaultdict(list)
    for r in doc_csv(DL / "jd_prevalence_HTTT.csv"):
        jd_prev_by_role[r["role_id"]].append(r)

    # 4. Đọc jd_HTTT.jsonl theo nhom_nghe
    jd_by_nhom = defaultdict(list)
    with open(DL / "jd_HTTT.jsonl", encoding="utf-8") as f:
        for line in f:
            if line.strip():
                obj = json.loads(line)
                jd_by_nhom[obj.get("nhom_nghe", "")].append(obj)

    new_roles = []
    print("=" * 84)
    print("  TỔNG HỢP YÊU CẦU KỸ NĂNG CHO 13 NGHỀ TỪ DỮ LIỆU THẬT (PHẦN 4)")
    print("=" * 84)

    for rid, meta in nghe_chuan.items():
        old = old_roles.get(rid, {})
        major_id = meta["major"]
        n_esco = len(esco_occs_by_role[rid])
        n_onet = len(onet_codes_by_role[rid])

        if major_id == "cntt_httt":
            # Ngành HTTT: tính từ jd_prevalence_HTTT.csv + đánh dấu essential từ ESCO / >= 50%
            rows = jd_prev_by_role.get(rid, [])
            jd_count = int(rows[0]["tong_jd_cua_nghe"]) if rows else 0
            nhom = meta.get("nhom_nghe_jd") or ""
            jds_raw = jd_by_nhom.get(nhom, [])
            topdev_cnt = sum(1 for j in jds_raw if "topdev" in str(j.get("nguon") or "").lower())
            vietjobs_cnt = len(jds_raw) - topdev_cnt
            sample_jds = chon_3_jd_mau(jds_raw)

            cands = []
            for r in rows:
                sid = r["ma_ksa"].strip()
                if sid not in skills_that:
                    continue
                prev = round(float(r["prevalence_pct"]), 1)
                req_lvl = round(max(0.5, min(3.0, float(r["muc_yeu_cau_tb_0_3"]))), 1)
                is_esco_ess = len(esco_skill_ess[rid].get(sid, set())) > 0
                essential = (prev >= 50.0) or is_esco_ess
                cands.append({
                    "skillId": sid,
                    "requiredLevel": req_lvl,
                    "prevalence": prev,
                    "essential": essential,
                    "source": "jd_that_HTTT",
                })

            cands.sort(key=lambda x: (
                x["prevalence"] * (1.5 if x["essential"] else 0.75),
                1 if x["essential"] else 0,
                x["requiredLevel"],
                x["skillId"]
            ), reverse=True)
            req_skills = cands[:MAX_REQ_PER_ROLE]
            req_source = "jd_that_HTTT"
            sources_obj = {"escoOnet": n_esco + n_onet, "topdev": topdev_cnt, "vietjobs": vietjobs_cnt}
        else:
            # Các ngành chưa có JD: tính theo ESCO + O*NET (đúng quy tắc đã duyệt)
            jd_count = 0
            sample_jds = []
            all_sids = set(esco_skill_occs[rid].keys()) | set(onet_by_role[rid].keys())
            cands = []
            for sid in all_sids:
                if sid not in skills_that:
                    continue
                occ_cnt = len(esco_skill_occs[rid].get(sid, set()))
                ess_cnt = len(esco_skill_ess[rid].get(sid, set()))
                onet_vals = onet_by_role[rid].get(sid, [])

                onet_imp = (sum(v[0] for v in onet_vals) / len(onet_vals)) if onet_vals else None
                lvl_vals = [v[1] for v in onet_vals if v[1] is not None]
                onet_lvl = (sum(lvl_vals) / len(lvl_vals)) if lvl_vals else None

                # essential = true nếu essential ở >= 1/2 số nghề ESCO của role HOẶC O*NET importance >= 3.5
                ess_by_esco = (n_esco > 0) and (ess_cnt * 2 >= n_esco)
                ess_by_onet = (onet_imp is not None) and (onet_imp >= 3.5)
                essential = ess_by_esco or ess_by_onet

                # prevalence: nếu từ ESCO = round(occ_cnt / n_esco * 100), nếu chỉ O*NET = round(imp / 5 * 100)
                if occ_cnt > 0 and n_esco > 0:
                    prev = round((occ_cnt / n_esco) * 100)
                elif onet_imp is not None:
                    prev = round((onet_imp / 5.0) * 100)
                else:
                    prev = 0

                # requiredLevel: round(level_0_7 / 7 * 3, 1) nếu có O*NET, ngược lại essential 2.0 / optional 1.5
                if onet_lvl is not None:
                    req_lvl = round(max(0.5, min(3.0, (onet_lvl / 7.0) * 3.0)), 1)
                else:
                    req_lvl = 2.0 if essential else 1.5

                cands.append({
                    "skillId": sid,
                    "requiredLevel": req_lvl,
                    "prevalence": prev,
                    "essential": essential,
                    "source": "khung_chuan_chua_co_JD",
                })

            cands.sort(key=lambda x: (
                x["prevalence"] * (1.5 if x["essential"] else 0.75),
                1 if x["essential"] else 0,
                x["requiredLevel"],
                x["skillId"]
            ), reverse=True)
            req_skills = cands[:MAX_REQ_PER_ROLE]
            req_source = "khung_chuan_chua_co_JD"
            sources_obj = {"escoOnet": n_esco + n_onet, "topdev": 0, "vietjobs": 0}

        role_obj = {
            "id": rid,
            "majorId": major_id,
            "title": old.get("title", rid),
            "shortTitle": old.get("shortTitle", old.get("title", rid)),
            "jdCount": jd_count,
            "requirementSource": req_source,
            "sources": sources_obj,
            "levelTags": old.get("levelTags", ["Intern", "Fresher", "Junior"]),
            "salaryRange": old.get("salaryRange", ""),
            "description": old.get("description", ""),
            "requiredSkills": req_skills,
            "sampleJDs": sample_jds,
        }
        new_roles.append(role_obj)

        ess_n = sum(1 for x in req_skills if x["essential"])
        opt_n = len(req_skills) - ess_n
        top_ex = ", ".join(f"{x['skillId']}({x['prevalence']}%)" for x in req_skills[:3])
        print(f"  {rid:18s} | {major_id:9s} | JD={jd_count:3d} | req={len(req_skills):2d} (ess={ess_n:2d}/opt={opt_n:2d}) | sampleJD={len(sample_jds)} | {req_source}")
        print(f"     Top 3: {top_ex}")

    OUT_PATH.write_text(json.dumps(new_roles, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\n  Đã ghi: {OUT_PATH} ({len(new_roles)} nghề)")


if __name__ == "__main__":
    main()
