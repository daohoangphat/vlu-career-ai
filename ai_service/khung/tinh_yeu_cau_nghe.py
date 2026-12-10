# -*- coding: utf-8 -*-
"""
Bước 2 (v2): Tính lại requiredSkills cho cả 13 nghề (đúng 15 kỹ năng/nghề) từ dữ liệu THẬT,
khắc phục lệch IS2020 tự động, thiếu kỹ năng ở role ít JD, trùng nghĩa và O*NET chung chung.

Đầu ra:
  - ai_service/khung/out/job_roles_that_v2.json
  - ai_service/khung/out/yeu_cau_nghe_v2.md (13 nghề × 15 dòng)
  - ai_service/khung/out/thong_ke_buoc2.json (phục vụ bao_cao_buoc_1_2.md)

Chạy (khi service e5 đang bật ở cổng 8090):
  D:\\demo-e5\\.venv\\Scripts\\python.exe ai_service/khung/tinh_yeu_cau_nghe.py
"""
import csv
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
import requests

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

# =====================================================================
# THAM SỐ CẤU HÌNH (không viết cứng rải rác trong code)
# =====================================================================
PARAMS = {
    "E5_URL": "http://127.0.0.1:8090",
    "E5_TIMEOUT_SEC": 300,
    "ROLE_REL_TASK": "Given an occupation description, retrieve the occupational skills, knowledge and competences most relevant to this job role",
    # Nguồn ánh xạ JD v2 (từ anh_xa_jd_v2.py — Bước 2a)
    "JD_V2_ACCEPT_STATUSES": ("cho_duyet", "da_duyet", "chua_kiem_tra"),
    # Trọng số gộp JD% và Std% (4.1)
    "SMALL_ROLE_JD_THRESHOLD": 20,
    "WEIGHT_JD_NORMAL": 0.6,
    "WEIGHT_STD_NORMAL": 0.4,
    "WEIGHT_JD_SMALL": 0.3,
    "WEIGHT_STD_SMALL": 0.7,
    # Điểm chuẩn Std% (4.1, 4.2)
    "STD_ESCO_ESSENTIAL": 100.0,
    "STD_ESCO_OPTIONAL": 60.0,
    # Điều kiện essential mới (đồng đều giữa IT và ngoài IT)
    "IT_ESS_JD_PCT": 30.0,           # Nghề >= 20 JD: JD% >= 30 HOẶC (ESCO essential VÀ JD% >= 10)
    "IT_ESS_ESCO_AND_JD_PCT": 10.0,
    "IT_SMALL_ESS_JD_PCT": 10.0,     # Nghề < 20 JD: ESCO essential VÀ (JD% >= 10 HOẶC O*NET imp >= 3.5)
    "ONET_ESS_IMP": 3.5,
    "NON_IT_ESS_TOP_K": 8,           # Nghề ngoài IT: ESCO essential VÀ liên quan e5 với mô tả nghề thuộc top 8
    "ESSENTIAL_TARGET_MIN": 5,       # Khoảng mục tiêu để kiểm tra & báo cáo (KHÔNG ép ngưỡng)
    "ESSENTIAL_TARGET_MAX": 9,
    # Mức yêu cầu requiredLevel (4.1)
    "LVL_FALLBACK_ESS": 2.0,
    "LVL_FALLBACK_OPT": 1.5,
    "LVL_MIN": 0.5,
    "LVL_MAX": 3.0,
    # Quy tắc chọn 15 kỹ năng / nghề (4.3)
    "TARGET_SKILLS_PER_ROLE": 15,
    "MIN_DOMAIN_SKILLS": 9,
    "MAX_SOFT_SKILLS": 4,
    "MAX_ABILITY_1A": 2,
    "MAX_SAME_IS2020_GROUP": 5,
    "DEDUP_COS_THRESHOLD": 0.92,
    "FRAMEWORK_PRIORITY": {"ESCO": 3, "IS2020": 2, "ONET": 1},
}

KHUNG_DIR = Path(__file__).resolve().parent
AI_DIR = KHUNG_DIR.parent
ROOT = AI_DIR.parent
SRC = Path(r"D:\đồ án\khung-that")
DL = SRC / "du_lieu"
DB_PATH = ROOT / "database" / "vlu_career_db.json"
SKILL_NPZ_PATH = AI_DIR / "cache" / "skill_vectors.npz"

SKILLS_THAT_PATH = KHUNG_DIR / "out" / "skills_that.json"
JD_KSA_V2_PATH = KHUNG_DIR / "out" / "jd_ksa_v2.csv"
JD_STATS_V2_PATH = KHUNG_DIR / "out" / "thong_ke_jd_v2.json"
OUT_JSON = KHUNG_DIR / "out" / "job_roles_that_v2.json"
OUT_MD = KHUNG_DIR / "out" / "yeu_cau_nghe_v2.md"
OUT_STATS = KHUNG_DIR / "out" / "thong_ke_buoc2.json"


def doc_csv(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def lam_sach_doan(txt, max_len=420):
    s = re.sub(r"\s+", " ", str(txt or "")).strip()
    if len(s) > max_len:
        s = s[:max_len].rsplit(" ", 1)[0].rstrip(",.;:") + "…"
    return s


def chon_3_jd_mau(jd_list):
    """Chọn tối đa 3 JD thật có đoạn yeu_cau rõ ràng và url gốc, ưu tiên đa dạng TopDev/VietJobs."""
    hop_le = [j for j in jd_list if len(str(j.get("yeu_cau") or "").strip()) >= 40]
    if len(hop_le) < 3:
        hop_le = list(jd_list)

    def score_jd(j):
        yc = len(str(j.get("yeu_cau") or "").strip())
        has_url = 1 if str(j.get("url") or "").strip() else 0
        good_len = 1 if 100 <= yc <= 1500 else 0
        return (has_url, good_len, min(yc, 800))

    hop_le.sort(key=score_jd, reverse=True)
    picked, seen = [], set()
    for src_name in ("topdev", "vietjobs"):
        for j in hop_le:
            if j["id"] not in seen and src_name in str(j.get("nguon") or "").lower():
                picked.append(j)
                seen.add(j["id"])
                break
    for j in hop_le:
        if len(picked) >= 3:
            break
        if j["id"] not in seen:
            picked.append(j)
            seen.add(j["id"])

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


def phan_loai_ky_nang(skill_id):
    """Phân loại theo mục 4.3: 'domain' (chuyên môn) | 'soft' (mềm chung) | 'ability_1a' (ONET 1.A)."""
    sid = str(skill_id or "")
    if sid.startswith("ONET_1.A."):
        return "ability_1a"
    if (
        sid.startswith("IS2020_DISP_")
        or sid.startswith("ONET_2.A.")
        or sid.startswith("ONET_2.B.1.")
        or sid.startswith("ONET_2.B.5.")
    ):
        return "soft"
    return "domain"


def nhom_is2020(skill_id):
    """Lấy mã nhóm IS2020 (vd IS2020_WD_7 -> IS2020_WD); trả None nếu không phải IS2020."""
    sid = str(skill_id or "")
    if not sid.startswith("IS2020_") or sid.startswith("IS2020_DISP_"):
        return None
    parts = sid.split("_")
    return f"{parts[0]}_{parts[1]}" if len(parts) >= 3 else sid


def doc_diem_e5_jd(row):
    """Trích điểm e5 của chính mã ma_ksa trong dòng jd_ksa_HTTT.csv (từ ung_vien_e5 hoặc đầu bang_chung)."""
    mk = row.get("ma_ksa", "").strip()
    uv = row.get("ung_vien_e5", "") or ""
    m1 = re.search(rf"(?:^|\s){re.escape(mk)}\(([0-9.]+)\)", uv)
    if m1:
        return float(m1.group(1)), "ung_vien_e5"
    bc = (row.get("bang_chung", "") or "").strip()
    m2 = re.match(r"^e5\s+([0-9.]+)\s*:", bc)
    if m2:
        return float(m2.group(1)), "bang_chung"
    return None, None


def nap_vector_ky_nang(skills_by_id):
    """Đọc ai_service/cache/skill_vectors.npz, đảm bảo đủ 1131 kỹ năng (thiếu thì gọi /embed)."""
    npz = np.load(SKILL_NPZ_PATH, allow_pickle=False)
    ids = npz["ids"].tolist()
    vecs = npz["vectors"].astype(np.float32)
    vec_map = {sid: vecs[i] for i, sid in enumerate(ids)}

    missing = [sid for sid in skills_by_id if sid not in vec_map]
    if missing:
        print(f"  [e5] Thiếu {len(missing)} vector trong skill_vectors.npz -> gọi POST /embed...", flush=True)
        texts = [f"{skills_by_id[sid]['nameVi']} | {skills_by_id[sid]['nameEn']}. {skills_by_id[sid]['description']}" for sid in missing]
        r = requests.post(f"{PARAMS['E5_URL']}/embed", json={"texts": texts, "kind": "passage"}, timeout=PARAMS["E5_TIMEOUT_SEC"])
        r.raise_for_status()
        for sid, v in zip(missing, r.json()["vectors"]):
            vec_map[sid] = np.array(v, dtype=np.float32)
    return vec_map


def tinh_do_lien_quan_mo_ta_nghe(roles_meta, old_roles, vec_map):
    """Gọi /embed (query) cho mô tả 13 nghề để xếp hạng ESCO essential khi hòa điểm hoặc chỉ có 1 nghề ESCO."""
    rids = list(roles_meta.keys())
    texts = []
    for rid in rids:
        old = old_roles.get(rid, {})
        texts.append(f"{old.get('title', rid)}. {old.get('description', '')}".strip())

    r = requests.post(
        f"{PARAMS['E5_URL']}/embed",
        json={"texts": texts, "kind": "query", "task": PARAMS["ROLE_REL_TASK"]},
        timeout=PARAMS["E5_TIMEOUT_SEC"],
    )
    r.raise_for_status()
    q_vecs = np.array(r.json()["vectors"], dtype=np.float32)

    all_sids = list(vec_map.keys())
    s_mat = np.stack([vec_map[s] for s in all_sids]).astype(np.float32)
    sim = q_vecs @ s_mat.T  # (13 x 1131)

    rel = {}
    for ri, rid in enumerate(rids):
        rel[rid] = {sid: float(sim[ri, si]) for si, sid in enumerate(all_sids)}
    return rel


def chon_15_ky_nang(candidates, vec_map):
    """
    Chọn đúng 15 kỹ năng theo quy tắc 4.3:
      - Hạn mức: >= 9 domain, <= 4 soft, <= 2 ability_1a, <= 5 cùng nhóm IS2020.
      - Khử trùng nghĩa: 2 kỹ năng cùng nghề có cos >= 0.92 -> giữ 1 (ưu tiên JD% cao hơn, sau đó ESCO > IS2020 > ONET).
    """
    target_n = PARAMS["TARGET_SKILLS_PER_ROLE"]
    fw_prio = PARAMS["FRAMEWORK_PRIORITY"]
    dedup_thr = PARAMS["DEDUP_COS_THRESHOLD"]

    deduped = []
    dedup_dropped = []
    for cand in candidates:
        cvec = vec_map[cand["skillId"]]
        conflict_idx = None
        best_sim = 0.0
        for idx, kept in enumerate(deduped):
            sim = float(np.dot(cvec, vec_map[kept["skillId"]]))
            if sim >= dedup_thr and sim > best_sim:
                best_sim = sim
                conflict_idx = idx
        if conflict_idx is None:
            deduped.append(cand)
        else:
            kept = deduped[conflict_idx]
            cand_key = (round(cand["jd_pct"], 2), fw_prio.get(cand["framework"], 0), cand["sort_key"])
            kept_key = (round(kept["jd_pct"], 2), fw_prio.get(kept["framework"], 0), kept["sort_key"])
            if cand_key > kept_key:
                dedup_dropped.append((kept["skillId"], cand["skillId"], round(best_sim, 4)))
                deduped[conflict_idx] = cand
            else:
                dedup_dropped.append((cand["skillId"], kept["skillId"], round(best_sim, 4)))

    deduped.sort(key=lambda x: x["sort_key"], reverse=True)

    selected = []
    used_ids = set()
    cnt_cat = Counter()
    cnt_is_grp = Counter()

    def can_add(c, enforce_domain_reserve=True):
        if c["skillId"] in used_ids:
            return False
        cat = c["category"]
        if cat == "soft" and cnt_cat["soft"] >= PARAMS["MAX_SOFT_SKILLS"]:
            return False
        if cat == "ability_1a" and cnt_cat["ability_1a"] >= PARAMS["MAX_ABILITY_1A"]:
            return False
        igrp = nhom_is2020(c["skillId"])
        if igrp and cnt_is_grp[igrp] >= PARAMS["MAX_SAME_IS2020_GROUP"]:
            return False
        if enforce_domain_reserve and cat != "domain":
            slots_left_after = target_n - (len(selected) + 1)
            domain_needed = max(0, PARAMS["MIN_DOMAIN_SKILLS"] - cnt_cat["domain"])
            if slots_left_after < domain_needed:
                return False
        return True

    def add_item(c):
        selected.append(c)
        used_ids.add(c["skillId"])
        cnt_cat[c["category"]] += 1
        igrp = nhom_is2020(c["skillId"])
        if igrp:
            cnt_is_grp[igrp] += 1

    for c in deduped:
        if len(selected) >= target_n:
            break
        if can_add(c, enforce_domain_reserve=True):
            add_item(c)

    relaxed_note = ""
    if len(selected) < target_n:
        for c in deduped:
            if len(selected) >= target_n:
                break
            if can_add(c, enforce_domain_reserve=False):
                add_item(c)
        if len(selected) < target_n:
            relaxed_note = f"Chỉ có {len(selected)}/{target_n} ứng viên hợp lệ sau lọc."

    return selected, dedup_dropped, dict(cnt_cat), relaxed_note


def main():
    nghe_chuan = {
        k: v for k, v in json.loads((SRC / "scripts" / "nghe_chuan.json").read_text(encoding="utf-8")).items()
        if not k.startswith("_")
    }
    skills_list = json.loads(SKILLS_THAT_PATH.read_text(encoding="utf-8"))
    skills_by_id = {s["id"]: s for s in skills_list}

    db = json.loads(DB_PATH.read_text(encoding="utf-8"))
    old_roles = {r["id"]: r for r in db.get("jobRoles", [])}

    vec_map = nap_vector_ky_nang(skills_by_id)
    role_rel = tinh_do_lien_quan_mo_ta_nghe(nghe_chuan, old_roles, vec_map)

    esco_occs_by_role = defaultdict(set)
    esco_skill_occs = defaultdict(lambda: defaultdict(set))
    esco_skill_ess = defaultdict(lambda: defaultdict(set))
    for r in doc_csv(DL / "esco_nghe_kynang.csv"):
        rid, uri, sid, qh = r["role_id"], r["uri_nghe"], r["ma_ky_nang"].strip(), r["quan_he"].strip()
        esco_occs_by_role[rid].add(uri)
        esco_skill_occs[rid][sid].add(uri)
        if qh == "essential":
            esco_skill_ess[rid][sid].add(uri)

    onet_by_role = defaultdict(lambda: defaultdict(list))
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

    nhom_to_role = {v["nhom_nghe_jd"]: rid for rid, v in nghe_chuan.items() if v.get("nhom_nghe_jd")}
    jd_by_role = defaultdict(list)
    with open(DL / "jd_HTTT.jsonl", encoding="utf-8") as f:
        for line in f:
            if line.strip():
                obj = json.loads(line)
                rid = nhom_to_role.get(obj.get("nhom_nghe", ""))
                if rid:
                    jd_by_role[rid].append(obj)

    if not JD_KSA_V2_PATH.exists():
        raise FileNotFoundError(f"Chưa có {JD_KSA_V2_PATH}. Hãy chạy anh_xa_jd_v2.py (Bước 2a) trước.")
    jd_ksa_rows = doc_csv(JD_KSA_V2_PATH)
    jd_v2_stats = json.loads(JD_STATS_V2_PATH.read_text(encoding="utf-8")) if JD_STATS_V2_PATH.exists() else {}

    jd_load_stats = {
        "source_file": str(JD_KSA_V2_PATH.name),
        "total_rows": len(jd_ksa_rows),
        "accepted_rows": 0,
        "by_status": Counter(),
        "by_role_rows": Counter(),
        "by_role_unique_jds": defaultdict(set),
    }
    # Không đếm trùng 1 JD: mỗi (role, skill) lưu set jd_id và mức trung bình theo từng JD
    jd_skill_agg = defaultdict(lambda: defaultdict(lambda: {"jd_ids": set(), "jd_levels": defaultdict(list)}))
    for r in jd_ksa_rows:
        rid = (r.get("role_id") or "").strip() or nhom_to_role.get(r.get("nhom_nghe", ""))
        sid = (r.get("ma_ksa") or "").strip()
        st = (r.get("trang_thai") or "").strip()
        if not rid or sid not in skills_by_id or st not in PARAMS["JD_V2_ACCEPT_STATUSES"]:
            continue
        jid = (r.get("jd_id") or "").strip()
        if not jid:
            continue
        jd_load_stats["accepted_rows"] += 1
        jd_load_stats["by_status"][st] += 1
        jd_load_stats["by_role_rows"][rid] += 1
        jd_load_stats["by_role_unique_jds"][rid].add(jid)
        jd_skill_agg[rid][sid]["jd_ids"].add(jid)
        try:
            lvl = float(r.get("muc_yeu_cau") or 2.0)
        except ValueError:
            lvl = 2.0
        jd_skill_agg[rid][sid]["jd_levels"][jid].append(lvl)

    print("=" * 86)
    print("  NẠP ÁNH XẠ JD V2 THEO CÂU (ai_service/khung/out/jd_ksa_v2.csv)")
    print("=" * 86)
    print(f"  Tổng dòng hợp lệ: {jd_load_stats['accepted_rows']}/{jd_load_stats['total_rows']} "
          f"| Theo trạng thái: {dict(jd_load_stats['by_status'])}")
    for rid in jd_by_role:
        print(f"    - {rid:14s}: {jd_load_stats['by_role_rows'][rid]:4d} dòng | "
              f"{len(jd_load_stats['by_role_unique_jds'][rid]):3d}/{len(jd_by_role[rid]):3d} JD có >= 1 kỹ năng")

    new_roles = []
    md_lines = [
        "# Bảng Yêu cầu Kỹ năng cho 13 Nghề — Phiên bản 2 (13 × 15 kỹ năng)",
        "",
        f"- Nguồn ánh xạ JD HTTT: `ai_service/khung/out/jd_ksa_v2.csv` (**{jd_load_stats['accepted_rows']}** dòng ánh xạ theo câu từ 397 JD thật, đã gộp `cho_duyet` cũ, không đếm trùng JD).",
        f"- Công thức IT (`>= {PARAMS['SMALL_ROLE_JD_THRESHOLD']}` JD): `0.6 × JD% + 0.4 × Std%`; IT (`< {PARAMS['SMALL_ROLE_JD_THRESHOLD']}` JD: `sys_product`, `data_eng`): `0.3 × JD% + 0.7 × Std%`.",
        f"- Quy tắc cốt lõi (`essential`): IT `>= 20 JD` dùng `JD% >= {PARAMS['IT_ESS_JD_PCT']}% OR (ESCO essential AND JD% >= {PARAMS['IT_ESS_ESCO_AND_JD_PCT']}%)`; IT `< 20 JD` dùng `ESCO essential AND (JD% >= {PARAMS['IT_SMALL_ESS_JD_PCT']}% OR O*NET imp >= {PARAMS['ONET_ESS_IMP']})`; ngoài IT dùng `ESCO essential AND top {PARAMS['NON_IT_ESS_TOP_K']} liên quan e5 với mô tả nghề`.",
        f"- Hạn mức 15 kỹ năng/nghề: `>= {PARAMS['MIN_DOMAIN_SKILLS']}` chuyên môn, `<= {PARAMS['MAX_SOFT_SKILLS']}` mềm chung, `<= {PARAMS['MAX_ABILITY_1A']}` O*NET 1.A, `<= {PARAMS['MAX_SAME_IS2020_GROUP']}` cùng nhóm IS2020, khử trùng nghĩa `cos >= {PARAMS['DEDUP_COS_THRESHOLD']}`.",
        "",
    ]

    role_summaries = {}
    print("\n" + "=" * 86)
    print("  KẾT QUẢ YÊU CẦU NGHỀ V2 (13 NGHỀ × 15 KỸ NĂNG)")
    print("=" * 86)

    for rid, meta in nghe_chuan.items():
        old = old_roles.get(rid, {})
        major_id = meta["major"]
        n_esco = len(esco_occs_by_role[rid])
        n_onet = len(onet_codes_by_role[rid])
        is_it = (major_id == "cntt_httt")

        all_sids = (
            set(esco_skill_occs[rid].keys())
            | set(onet_by_role[rid].keys())
            | (set(jd_skill_agg[rid].keys()) if is_it else set())
        )

        if is_it:
            jds_raw = jd_by_role[rid]
            jd_total = len(jds_raw)
            is_small = jd_total < PARAMS["SMALL_ROLE_JD_THRESHOLD"]
            w_jd = PARAMS["WEIGHT_JD_SMALL"] if is_small else PARAMS["WEIGHT_JD_NORMAL"]
            w_std = PARAMS["WEIGHT_STD_SMALL"] if is_small else PARAMS["WEIGHT_STD_NORMAL"]
            topdev_cnt = sum(1 for j in jds_raw if "topdev" in str(j.get("nguon") or "").lower())
            vietjobs_cnt = jd_total - topdev_cnt
            sample_jds = chon_3_jd_mau(jds_raw)
            req_source = "jd_that_HTTT"
            sources_obj = {"escoOnet": n_esco + n_onet, "topdev": topdev_cnt, "vietjobs": vietjobs_cnt}
        else:
            jd_total = 0
            is_small = False
            w_jd, w_std = 0.0, 1.0
            sample_jds = []
            req_source = "khung_chuan_chua_co_JD"
            sources_obj = {"escoOnet": n_esco + n_onet, "topdev": 0, "vietjobs": 0}

        # Với nghề ngoài IT: xếp hạng các kỹ năng ESCO essential của nghề theo độ liên quan e5 với mô tả nghề
        non_it_esco_rank = {}
        if not is_it:
            esco_ess_list = [s for s in all_sids if s in skills_by_id and len(esco_skill_ess[rid].get(s, set())) > 0]
            esco_ess_list.sort(key=lambda s: (role_rel[rid].get(s, 0.0), s), reverse=True)
            non_it_esco_rank = {s: idx + 1 for idx, s in enumerate(esco_ess_list)}

        cands = []
        for sid in all_sids:
            if sid not in skills_by_id:
                continue
            sk = skills_by_id[sid]
            occ_cnt = len(esco_skill_occs[rid].get(sid, set()))
            ess_cnt = len(esco_skill_ess[rid].get(sid, set()))
            is_esco_ess = ess_cnt > 0
            is_esco_opt = (occ_cnt > 0) and (not is_esco_ess)

            onet_vals = onet_by_role[rid].get(sid, [])
            onet_imp = (sum(v[0] for v in onet_vals) / len(onet_vals)) if onet_vals else None
            lvl_vals = [v[1] for v in onet_vals if v[1] is not None]
            onet_lvl = (sum(lvl_vals) / len(lvl_vals)) if lvl_vals else None

            if is_esco_ess:
                std_pct = PARAMS["STD_ESCO_ESSENTIAL"]
            elif is_esco_opt:
                std_pct = PARAMS["STD_ESCO_OPTIONAL"]
            elif onet_imp is not None:
                std_pct = round((onet_imp / 5.0) * 100.0, 1)
            else:
                std_pct = 0.0

            rel_score = role_rel[rid].get(sid, 0.0)
            cat = phan_loai_ky_nang(sid)

            if is_it:
                jd_info = jd_skill_agg[rid].get(sid)
                jd_hits = len(jd_info["jd_ids"]) if jd_info else 0
                jd_pct = round((jd_hits / jd_total) * 100.0, 1) if jd_total > 0 else 0.0
                score_select = round(w_jd * jd_pct + w_std * std_pct, 1)

                if is_small:
                    # Nghề < 20 JD: ESCO essential VÀ (JD% >= 10 HOẶC O*NET importance >= 3.5)
                    essential = is_esco_ess and (
                        jd_pct >= PARAMS["IT_SMALL_ESS_JD_PCT"]
                        or (onet_imp is not None and onet_imp >= PARAMS["ONET_ESS_IMP"])
                    )
                else:
                    # Nghề >= 20 JD: JD% >= 30 HOẶC (ESCO essential VÀ JD% >= 10)
                    essential = (jd_pct >= PARAMS["IT_ESS_JD_PCT"]) or (
                        is_esco_ess and jd_pct >= PARAMS["IT_ESS_ESCO_AND_JD_PCT"]
                    )

                if jd_info and jd_info["jd_levels"]:
                    per_jd_means = [sum(v) / len(v) for v in jd_info["jd_levels"].values() if v]
                    raw_lvl = sum(per_jd_means) / len(per_jd_means)
                elif onet_lvl is not None:
                    raw_lvl = (onet_lvl / 7.0) * 3.0
                else:
                    raw_lvl = PARAMS["LVL_FALLBACK_ESS"] if essential else PARAMS["LVL_FALLBACK_OPT"]
                req_lvl = round(max(PARAMS["LVL_MIN"], min(PARAMS["LVL_MAX"], raw_lvl)), 1)

                ev_parts = []
                if jd_hits > 0:
                    ev_parts.append(f"JD {jd_hits}/{jd_total} ({jd_pct}%)")
                if is_esco_ess:
                    ev_parts.append(f"ESCO essential ({ess_cnt}/{n_esco})")
                elif is_esco_opt:
                    ev_parts.append(f"ESCO optional ({occ_cnt}/{n_esco})")
                if onet_imp is not None:
                    ev_parts.append(f"O*NET imp {onet_imp:.2f}")
                if not ev_parts:
                    ev_parts.append(f"e5-role {rel_score:.3f}")
                evidence = "; ".join(ev_parts)

                sort_key = (score_select, 1 if jd_hits > 0 else 0, ess_cnt, round(rel_score, 4), sid)
            else:
                jd_hits = 0
                jd_pct = 0.0
                score_select = round(std_pct, 1)
                esco_rank = non_it_esco_rank.get(sid)
                # Nghề ngoài IT: ESCO essential VÀ liên quan e5 với mô tả nghề thuộc top 8 của nghề
                essential = is_esco_ess and (esco_rank is not None and esco_rank <= PARAMS["NON_IT_ESS_TOP_K"])

                if onet_lvl is not None:
                    raw_lvl = (onet_lvl / 7.0) * 3.0
                else:
                    raw_lvl = PARAMS["LVL_FALLBACK_ESS"] if essential else PARAMS["LVL_FALLBACK_OPT"]
                req_lvl = round(max(PARAMS["LVL_MIN"], min(PARAMS["LVL_MAX"], raw_lvl)), 1)

                is_onet_2cb_high = (
                    (sid.startswith("ONET_2.C.") or sid.startswith("ONET_2.B."))
                    and onet_imp is not None
                    and onet_imp >= PARAMS["ONET_ESS_IMP"]
                )
                if is_esco_ess:
                    tier = 4
                    tier_sub = (ess_cnt, round(rel_score, 4))
                elif is_onet_2cb_high:
                    tier = 3
                    tier_sub = (round(std_pct, 2), round(rel_score, 4))
                elif is_esco_opt:
                    tier = 2
                    tier_sub = (occ_cnt, round(rel_score, 4))
                else:
                    tier = 1
                    tier_sub = (round(std_pct, 2), round(rel_score, 4))

                ev_parts = []
                if is_esco_ess:
                    ev_parts.append(f"ESCO essential ({ess_cnt}/{n_esco})")
                elif is_esco_opt:
                    ev_parts.append(f"ESCO optional ({occ_cnt}/{n_esco})")
                if onet_imp is not None:
                    ev_parts.append(f"O*NET imp {onet_imp:.2f}")
                if esco_rank is not None:
                    ev_parts.append(f"e5-role {rel_score:.3f} (#{esco_rank}/{len(non_it_esco_rank)} ESCO-ess)")
                else:
                    ev_parts.append(f"e5-role {rel_score:.3f}")
                evidence = "; ".join(ev_parts)

                sort_key = (tier, tier_sub[0], tier_sub[1], sid)

            cands.append({
                "skillId": sid,
                "framework": sk["framework"],
                "nameVi": sk.get("nameVi") or sk.get("nameEn") or sid,
                "nameEn": sk.get("nameEn") or "",
                "category": cat,
                "requiredLevel": req_lvl,
                "prevalence": score_select,
                "jd_pct": jd_pct,
                "std_pct": std_pct,
                "essential": essential,
                "source": req_source,
                "evidence": evidence,
                "sort_key": sort_key,
            })

        cands.sort(key=lambda x: x["sort_key"], reverse=True)
        picked, dedup_dropped, cnt_cat, relaxed_note = chon_15_ky_nang(cands, vec_map)

        req_skills = [{
            "skillId": x["skillId"],
            "requiredLevel": x["requiredLevel"],
            "prevalence": x["prevalence"],
            "essential": x["essential"],
            "source": x["source"],
            "evidence": x["evidence"],
        } for x in picked]

        new_roles.append({
            "id": rid,
            "majorId": major_id,
            "title": old.get("title", rid),
            "shortTitle": old.get("shortTitle", old.get("title", rid)),
            "jdCount": jd_total,
            "requirementSource": req_source,
            "sources": sources_obj,
            "levelTags": old.get("levelTags", ["Intern", "Fresher", "Junior"]),
            "salaryRange": old.get("salaryRange", ""),
            "description": old.get("description", ""),
            "requiredSkills": req_skills,
            "sampleJDs": sample_jds,
        })

        ess_n = sum(1 for x in picked if x["essential"])
        in_range = PARAMS["ESSENTIAL_TARGET_MIN"] <= ess_n <= PARAMS["ESSENTIAL_TARGET_MAX"]
        role_summaries[rid] = {
            "majorId": major_id,
            "title": old.get("title", rid),
            "jdTotal": jd_total,
            "count": len(picked),
            "essential": ess_n,
            "essentialInTargetRange": in_range,
            "maxJdPct": max((x["jd_pct"] for x in picked), default=0.0),
            "skillsWithJd": sum(1 for x in picked if x["jd_pct"] > 0),
            "categories": cnt_cat,
            "dedupDroppedCount": len(dedup_dropped),
            "relaxedNote": relaxed_note,
        }
        flag = "" if in_range else " [!ngoài 5-9]"
        print(f"  {rid:18s} | {major_id:9s} | JD={jd_total:3d} | n={len(picked):2d} | ess={ess_n:2d}{flag:13s} | "
              f"dom={cnt_cat.get('domain',0):2d}, soft={cnt_cat.get('soft',0)}, 1A={cnt_cat.get('ability_1a',0)} | dedup={len(dedup_dropped)}")

        md_lines.append(f"## {old.get('title', rid)} (`{rid}` · `{major_id}` · {jd_total} JD · `{req_source}`)")
        md_lines.append(f"*Phân loại:* Chuyên môn `{cnt_cat.get('domain', 0)}` · Mềm chung `{cnt_cat.get('soft', 0)}` · O*NET 1.A `{cnt_cat.get('ability_1a', 0)}` · Cốt lõi `{ess_n}/{len(picked)}` · Khử trùng nghĩa `{len(dedup_dropped)}` cặp.")
        if relaxed_note:
            md_lines.append(f"*Ghi chú:* {relaxed_note}")
        md_lines.append("")
        md_lines.append("| # | Mã kỹ năng | Tên tiếng Việt | Khung / Loại | JD% | Std% | Prevalence | Essential | Level | Evidence |")
        md_lines.append("|---:|---|---|---|---:|---:|---:|:---:|---:|---|")
        for idx, x in enumerate(picked, 1):
            cat_lbl = "Chuyên môn" if x["category"] == "domain" else ("Mềm" if x["category"] == "soft" else "O*NET 1.A")
            md_lines.append(
                f"| {idx} | `{x['skillId']}` | {x['nameVi']} | {x['framework']} / {cat_lbl} | "
                f"{x['jd_pct']}% | {x['std_pct']}% | {x['prevalence']} | {'Có' if x['essential'] else 'Không'} | "
                f"{x['requiredLevel']} | {x['evidence']} |"
            )
        md_lines.append("")

    OUT_JSON.write_text(json.dumps(new_roles, ensure_ascii=False, indent=2), encoding="utf-8")
    OUT_MD.write_text("\n".join(md_lines), encoding="utf-8")
    OUT_STATS.write_text(json.dumps({
        "params": PARAMS,
        "jdLoadStats": {
            "source_file": jd_load_stats["source_file"],
            "total_rows": jd_load_stats["total_rows"],
            "accepted_rows": jd_load_stats["accepted_rows"],
            "by_status": dict(jd_load_stats["by_status"]),
            "by_role_rows": dict(jd_load_stats["by_role_rows"]),
            "by_role_unique_jds": {k: len(v) for k, v in jd_load_stats["by_role_unique_jds"].items()},
        },
        "jdV2Summary": {k: v for k, v in jd_v2_stats.items() if k != "params"},
        "roleSummaries": role_summaries,
    }, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"\nĐã xuất:\n  - {OUT_JSON}\n  - {OUT_MD}\n  - {OUT_STATS}")


if __name__ == "__main__":
    main()
