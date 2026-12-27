#!/usr/bin/env python3
"""
Công cụ chạy thực nghiệm đối chiếu chế độ Strict HITL (onlyApprovedMappings = true)
cho phạm vi thí điểm 12 học phần cốt lõi ngành Hệ thống Thông tin (VLU Career AI).

Khớp 100% thuật toán trong src/engine/scoring.js và src/engine/equivalence.js:
  - Không dùng ánh xạ bị từ chối (rejected) hoặc ngừng dùng (deprecated).
  - Ở chế độ strict (mặc định), chỉ dùng ánh xạ có status == "approved" và TẮT nhánh
    suy luận từ tên học phần (inferContributionsFromCourseName).
  - Áp dụng cầu nối kỹ năng tương đương 1 bước (không dây chuyền, không hạ điểm gốc).
  - Tính điểm phù hợp ước lượng theo mô hình trên 8 nhóm nghề CNTT cốt lõi.

Cách chạy:
  1) Chạy đúng trạng thái đã duyệt hiện tại trong database/vlu_career_db.json:
       python scripts/run_pilot_approved_experiment.py --mode approved-only
  2) Chạy mô phỏng trước khi chuyên gia trả phiếu trên phạm vi 12 học phần thí điểm (71 ánh xạ):
       python scripts/run_pilot_approved_experiment.py --mode pilot12-preview
  3) Nạp quyết định duyệt từ tệp JSON (sau khi GV trả phiếu), bật onlyApprovedMappings=true và xuất bảng:
       python scripts/run_pilot_approved_experiment.py --apply-decisions decisions.json --enable-strict-hitl
"""

from __future__ import annotations

import argparse
import json
from collections import defaultdict
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
DB_PATH = ROOT / "database" / "vlu_career_db.json"

BLOOM_WEIGHTS = {
    "Nhớ": 0.65,
    "Hiểu": 0.78,
    "Vận dụng": 0.90,
    "Phân tích": 0.98,
    "Đánh giá": 1.04,
    "Sáng tạo": 1.10,
}

PILOT_12_COURSES = [
    "71ISBC30103",  # Nhập môn Hệ thống thông tin
    "71ISBC30203",  # Phân tích và thiết kế hệ thống
    "71ISDT40203",  # Quản lý quy trình nghiệp vụ
    "71ISDT40403",  # Hoạch định nguồn lực doanh nghiệp
    "71ISDT40703",  # Phân tích dữ liệu
    "71ITDS30103",  # Các nền tảng phát triển phần mềm
    "71ITIS30103",  # Cơ sở dữ liệu
    "71ITIS30203",  # Hệ quản trị cơ sở dữ liệu
    "71ITMA10104",  # Toán cao cấp và ứng dụng
    "71ITSE30503",  # Lập trình ứng dụng web
    "71ITSE41103",  # Kỹ thuật lấy yêu cầu
    "71MATL10053",  # Đại số tuyến tính và ứng dụng
]

CORE_IT_ROLE_IDS = [
    "web_dev",
    "qa_tester",
    "data_analyst",
    "mobile_dev",
    "it_ba",
    "software_eng",
    "data_eng",
    "sys_product",
]

SAMPLE_STUDENTS = [
    ("SV-01", "SV101", "Hồ sơ mẫu 1 (thiên hướng Web / CSDL — 10 HP)"),
    ("SV-02", "SV102", "Hồ sơ mẫu 2 (thiên hướng Dữ liệu / Toán — 10 HP)"),
    ("SV-03", "SV103", "Hồ sơ mẫu 3 (thiên hướng Phân tích nghiệp vụ / HTTT — 9 HP)"),
    ("SV-04", "SV104", "Hồ sơ mẫu 4 (thiên hướng Kỹ thuật phần mềm — 8 HP)"),
    ("SV-05", "SV106", "Hồ sơ thực tế ẩn danh (12 HP thuộc phạm vi thí điểm)"),
]


def load_db() -> dict[str, Any]:
    with DB_PATH.open("r", encoding="utf-8") as f:
        return json.load(f)


def score_student(
    db: dict[str, Any],
    student_id: str,
    mode: str = "approved-only",
    restrict_to_pilot12: bool = True,
) -> dict[str, Any]:
    cfg = db.get("config", {})
    ess_w = float(cfg.get("essentialWeight", 1.5))
    opt_w = float(cfg.get("optionalWeight", 0.75))
    alpha = float(cfg.get("reinforcementFactor", 0.25))

    skills_by_id = {s["id"]: s for s in db["skills"]}
    clo_lookup: dict[str, dict[str, Any]] = {}
    for c in db["courses"]:
        for cl in c.get("clos", []):
            clo_lookup[cl["id"]] = {
                **cl,
                "courseCode": c["code"].upper(),
                "courseName": c["name"],
                "majorId": c.get("majorId"),
            }

    student = next(u for u in db["users"] if u["id"] == student_id)
    raw_rows = student["transcriptHistory"][0]["rows"]
    pilot_set = set(PILOT_12_COURSES)

    grade_by_code: dict[str, float] = {}
    used_rows: list[dict[str, Any]] = []
    for r in raw_rows:
        st = r.get("rowStatus", "graded")
        if st in ("in_progress", "exempt", "absent") or r.get("grade") is None or r.get("grade") == "":
            continue
        code = str(r.get("code", "")).strip().upper()
        if restrict_to_pilot12 and code not in pilot_set:
            continue
        g = max(0.0, min(10.0, float(r["grade"])))
        grade_by_code[code] = max(grade_by_code.get(code, -1.0), g)
        used_rows.append({"code": code, "name": r.get("name", ""), "grade": g})

    buckets: dict[str, list[dict[str, Any]]] = defaultdict(list)
    used_mappings = 0
    for m in db["cloMappings"]:
        status = m.get("status")
        if status in ("rejected", "deprecated"):
            continue
        if mode == "approved-only" and status != "approved":
            continue
        clo = clo_lookup.get(m["cloId"])
        if not clo:
            continue
        if restrict_to_pilot12 and clo["courseCode"] not in pilot_set:
            continue
        g = grade_by_code.get(clo["courseCode"])
        if g is None or g < 4.0:
            continue
        used_mappings += 1
        bw = BLOOM_WEIGHTS.get(clo.get("bloom"), 0.85)
        contrib = round((g / 10.0) * float(m["level"]) * bw, 3)
        buckets[m["skillId"]].append(
            {
                "mappingId": m["id"],
                "courseCode": clo["courseCode"],
                "courseName": clo["courseName"],
                "grade": g,
                "cloId": clo["id"],
                "bloom": clo["bloom"],
                "bloomWeight": bw,
                "level": m["level"],
                "status": status,
                "contribution": contrib,
            }
        )

    profile: dict[str, dict[str, Any]] = {}
    for s in db["skills"]:
        srcs = sorted(buckets.get(s["id"], []), key=lambda x: -x["contribution"])
        score = 0.0
        if srcs:
            top = srcs[0]["contribution"]
            bonus = sum(x["contribution"] * alpha for x in srcs[1:])
            score = min(3.0, round(top + bonus, 2))
        profile[s["id"]] = {"score": score, "baseScore": score, "sources": srcs, "viaEq": None}

    # Cầu nối kỹ năng tương đương 1 bước (khớp src/engine/equivalence.js)
    snap = {sid: p["score"] for sid, p in profile.items()}
    target_set = {req["skillId"] for role in db["jobRoles"] for req in role.get("requiredSkills", [])}
    eq_by_target: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for eq in db.get("skillEquivalences", []):
        if eq.get("status") == "rejected":
            continue
        tid, sid = eq.get("targetId"), eq.get("sourceId")
        if tid and sid and tid != sid and tid in target_set:
            eq_by_target[tid].append(eq)

    for tid, pairs in eq_by_target.items():
        if tid not in profile:
            continue
        cur = snap.get(tid, 0.0)
        best = cur
        best_eq = None
        for eq in pairs:
            ss = snap.get(eq["sourceId"], 0.0)
            if ss <= 0:
                continue
            tr = min(3.0, round(ss * float(eq["factor"]), 2))
            if tr > best:
                best = tr
                best_eq = {
                    "sourceId": eq["sourceId"],
                    "sourceName": eq.get("sourceName", ""),
                    "sourceScore": ss,
                    "cos": float(eq.get("cos", 0.0)),
                    "factor": float(eq["factor"]),
                    "transferred": tr,
                }
        if best_eq:
            profile[tid]["score"] = best
            profile[tid]["viaEq"] = best_eq

    core_roles = [r for r in db["jobRoles"] if r["id"] in CORE_IT_ROLE_IDS]
    recs = []
    for role in core_roles:
        tot_w = 0.0
        earn_w = 0.0
        ess_tot = 0
        ess_met = 0
        comps = []
        for req in role["requiredSkills"]:
            sid = req["skillId"]
            cur = profile[sid]["score"]
            base = profile[sid]["baseScore"]
            req_lv = float(req["requiredLevel"])
            w = (float(req["prevalence"]) / 100.0) * (ess_w if req["essential"] else opt_w)
            att = min(1.0, cur / req_lv) if req_lv > 0 else 1.0
            gap = max(0.0, round(req_lv - cur, 2))
            tot_w += w
            earn_w += w * att
            if req["essential"]:
                ess_tot += 1
                if att >= 0.72:
                    ess_met += 1
            comps.append(
                {
                    "skillId": sid,
                    "nameVi": skills_by_id.get(sid, {}).get("nameVi", sid),
                    "essential": bool(req["essential"]),
                    "prevalence": float(req["prevalence"]),
                    "requiredLevel": req_lv,
                    "baseScore": base,
                    "score": cur,
                    "viaEq": profile[sid]["viaEq"],
                    "weight": round(w, 3),
                    "attainment": round(att, 3),
                    "earnedWeight": round(w * att, 3),
                    "gap": gap,
                    "impactWeight": round(w * (1.0 - att), 3),
                    "sources": profile[sid]["sources"],
                }
            )
        fit = round((earn_w / tot_w) * 100, 1) if tot_w > 0 else 0.0
        ess_cov = round((ess_met / ess_tot) * 100) if ess_tot > 0 else 100
        if fit >= 72 and ess_cov >= 60:
            verdict = "Phù hợp cao"
        elif fit >= 52 and ess_cov >= 35:
            verdict = "Phù hợp một phần"
        else:
            verdict = "Chưa phù hợp"

        for c in comps:
            c["fitContributionPct"] = round((c["earnedWeight"] / tot_w) * 100, 1) if tot_w > 0 else 0.0
            c["fitGainIfClosed"] = round((c["impactWeight"] / tot_w) * 100, 1) if tot_w > 0 else 0.0

        gaps = sorted([c for c in comps if c["gap"] >= 0.2], key=lambda x: -x["impactWeight"])
        recs.append(
            {
                "roleId": role["id"],
                "title": role["shortTitle"],
                "jdCount": role["jdCount"],
                "fitScore": fit,
                "earnedWeight": round(earn_w, 3),
                "totalWeight": round(tot_w, 3),
                "essentialMet": ess_met,
                "essentialTotal": ess_tot,
                "essentialCoveragePct": ess_cov,
                "verdict": verdict,
                "topGaps": gaps[:5],
                "comparisons": comps,
            }
        )

    recs.sort(key=lambda x: (-x["fitScore"], -x["jdCount"]))
    return {
        "rowsUsed": used_rows,
        "mappingsApplied": used_mappings,
        "baseSkillsCount": sum(1 for p in profile.values() if p["baseScore"] > 0),
        "afterEqSkillsCount": sum(1 for p in profile.values() if p["score"] > 0),
        "recommendations": recs,
    }


def apply_decisions(db: dict[str, Any], decisions_path: Path, enable_strict: bool) -> None:
    """
    Cập nhật quyết định duyệt của chuyên gia vào database/vlu_career_db.json.
    Định dạng decisions.json:
      {
        "MREAL_DATN_011": {"status": "approved"},
        "MREAL_DATN_013": {"status": "rejected", "note": "..."},
        "MREAL_DATN_014": {"status": "approved", "level": 2}
      }
    """
    with decisions_path.open("r", encoding="utf-8") as f:
        decisions = json.load(f)

    counts = {"approved": 0, "edited": 0, "rejected": 0}
    for m in db["cloMappings"]:
        mid = m.get("id")
        if mid not in decisions:
            continue
        dec = decisions[mid]
        st = dec.get("status")
        if st in ("approved", "rejected", "pending"):
            m["status"] = st
        edited = False
        if "level" in dec and dec["level"] != m.get("level"):
            m["level"] = int(dec["level"])
            edited = True
        if "skillId" in dec and dec["skillId"] != m.get("skillId"):
            m["skillId"] = str(dec["skillId"])
            edited = True
        if st == "approved":
            counts["edited" if edited else "approved"] += 1
        elif st == "rejected":
            counts["rejected"] += 1

    if enable_strict:
        db.setdefault("config", {})["onlyApprovedMappings"] = True

    with DB_PATH.open("w", encoding="utf-8") as f:
        json.dump(db, f, ensure_ascii=False, indent=2)

    print(f"Đã cập nhật {sum(counts.values())} quyết định chuyên gia: {counts}")
    if enable_strict:
        print("Đã bật config.onlyApprovedMappings = true trong database/vlu_career_db.json")


def main() -> None:
    parser = argparse.ArgumentParser(description="Chạy thực nghiệm Strict HITL cho 12 HP thí điểm HTTT")
    parser.add_argument(
        "--mode",
        choices=["approved-only", "pilot12-preview"],
        default="approved-only",
        help="approved-only: chỉ dùng ánh xạ đã duyệt trong DB; pilot12-preview: mô phỏng trước khi trả phiếu trên 12 HP thí điểm",
    )
    parser.add_argument("--apply-decisions", type=Path, default=None, help="Nạp tệp JSON quyết định duyệt của chuyên gia")
    parser.add_argument("--enable-strict-hitl", action="store_true", help="Bật onlyApprovedMappings=true khi nạp quyết định")
    parser.add_argument("--out-json", type=Path, default=None, help="Xuất kết quả chi tiết ra tệp JSON")
    args = parser.parse_args()

    db = load_db()
    if args.apply_decisions:
        apply_decisions(db, args.apply_decisions, args.enable_strict_hitl)
        db = load_db()

    # Thống kê trạng thái ánh xạ trong phạm vi 12 HP thí điểm
    pilot_set = set(PILOT_12_COURSES)
    clo_to_course = {cl["id"]: c["code"].upper() for c in db["courses"] for cl in c.get("clos", [])}
    stat = defaultdict(int)
    for m in db["cloMappings"]:
        if m.get("status") == "deprecated":
            continue
        if clo_to_course.get(m["cloId"]) in pilot_set:
            stat[m.get("status", "unknown")] += 1

    print(f"=== CHẾ ĐỘ CHẠY: {args.mode} (Strict HITL không suy luận tên môn) ===")
    print(f"Phạm vi thí điểm 12 HP HTTT — trạng thái ánh xạ hiện tại: {dict(stat)}")

    summary = []
    for anon_id, real_id, label in SAMPLE_STUDENTS:
        res = score_student(db, real_id, mode=args.mode, restrict_to_pilot12=True)
        top3 = res["recommendations"][:3]
        print(f"\n[{anon_id}] {label} | HP={len(res['rowsUsed'])} | Ánh xạ dùng={res['mappingsApplied']} | Kỹ năng gốc={res['baseSkillsCount']} -> Sau quy đổi={res['afterEqSkillsCount']}")
        for idx, r in enumerate(top3, 1):
            gaps_str = "; ".join(f"{g['nameVi']} (+{g['fitGainIfClosed']}%)" for g in r["topGaps"][:3])
            print(f"  #{idx} {r['title']}: {r['fitScore']}% ({r['earnedWeight']}/{r['totalWeight']}) | Cốt lõi {r['essentialMet']}/{r['essentialTotal']} ({r['essentialCoveragePct']}%) | {r['verdict']}")
            if idx == 1:
                print(f"     -> Top 3 kỹ năng thiếu: {gaps_str}")
        summary.append({"anonId": anon_id, "label": label, **res})

    if args.out_json:
        args.out_json.write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"\nĐã lưu kết quả JSON tại: {args.out_json}")


if __name__ == "__main__":
    main()
