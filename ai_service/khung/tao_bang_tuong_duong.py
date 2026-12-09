# -*- coding: utf-8 -*-
"""
Bước 1: Tạo bảng kỹ năng tương đương (S -> T) bằng e5 + Gemini kiểm định vùng 0.84–0.88,
sau đó tự động chạy kiểm tra bắt buộc và xuất báo cáo tổng hợp Bước 1 & 2:
  - ai_service/khung/out/skill_tuong_duong.json
  - ai_service/khung/out/skill_tuong_duong.csv
  - ai_service/khung/out/bao_cao_buoc_1_2.md

Chạy (sau tinh_yeu_cau_nghe.py, khi service e5 đang bật ở cổng 8090):
  D:\\demo-e5\\.venv\\Scripts\\python.exe ai_service/khung/tao_bang_tuong_duong.py
"""
import csv
import json
import random
import re
import sys
import time
from collections import defaultdict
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
    "QUERY_TASK": "Given a job skill requirement, retrieve skills, knowledge or competences that mean the same thing or directly demonstrate it",
    "EMBED_BATCH": 64,
    "COS_MIN": 0.84,
    "COS_FULL": 0.92,
    "GEMINI_CHECK_MAX": 0.88,      # Cặp trong [0.84, 0.88) được gửi Gemini kiểm tra
    "MAX_SOURCES_PER_TARGET": 5,
    "FACTOR_MIN": 0.6,
    "FACTOR_SPAN": 0.4,
    "GEMINI_BATCH_SIZE": 45,       # 40–50 cặp/lần
    "GEMINI_TIMEOUT_SEC": 60,
    "GEMINI_MODELS": [
        "gemini-3-flash-preview",
        "gemini-3.5-flash-lite",
        "gemini-3.8-flash",
        "gemini-3.5-flash",
        "gemini-flash-latest",
    ],
    "RANDOM_SEED": 42,
    "RANDOM_SAMPLE_COUNT": 40,
    # Số liệu đối chiếu độ phủ CLO hiện tại (trước tương đương, yêu cầu nghề v1) từ lệnh giám sát
    "BASELINE_CLO_COVERAGE": {
        "web_dev": "6/15",
        "mobile_dev": "2/14",
        "it_ba": "11/15",
        "data_analyst": "4/15",
        "software_eng": "5/15",
        "qa_tester": "4/15",
        "data_eng": "6/13",
        "sys_product": "6/6",
        "digital_marketing": "9/15",
        "biz_dev_sales": "8/15",
        "fin_accountant": "9/15",
        "tour_pr_event": "8/15",
        "graphic_multimedia": "5/15",
    },
}

KHUNG_DIR = Path(__file__).resolve().parent
AI_DIR = KHUNG_DIR.parent
ROOT = AI_DIR.parent
DB_PATH = ROOT / "database" / "vlu_career_db.json"
SECRET_PATH = ROOT / "database" / "secret.local.json"
SKILL_NPZ_PATH = AI_DIR / "cache" / "skill_vectors.npz"

SKILLS_THAT_PATH = KHUNG_DIR / "out" / "skills_that.json"
ROLES_V2_PATH = KHUNG_DIR / "out" / "job_roles_that_v2.json"
STATS_B2_PATH = KHUNG_DIR / "out" / "thong_ke_buoc2.json"

CACHE_PATH = KHUNG_DIR / "cache" / "kiem_tra_tuong_duong.json"
OUT_JSON = KHUNG_DIR / "out" / "skill_tuong_duong.json"
OUT_CSV = KHUNG_DIR / "out" / "skill_tuong_duong.csv"
OUT_REPORT = KHUNG_DIR / "out" / "bao_cao_buoc_1_2.md"


def tinh_factor(cos_val):
    if cos_val >= PARAMS["COS_FULL"]:
        return 1.0
    if cos_val < PARAMS["COS_MIN"]:
        return 0.0
    span = PARAMS["COS_FULL"] - PARAMS["COS_MIN"]
    val = PARAMS["FACTOR_MIN"] + PARAMS["FACTOR_SPAN"] * (cos_val - PARAMS["COS_MIN"]) / span
    return round(min(1.0, max(PARAMS["FACTOR_MIN"], val)), 4)


def nap_vector_passage(skills_by_id):
    npz = np.load(SKILL_NPZ_PATH, allow_pickle=False)
    ids = npz["ids"].tolist()
    vecs = npz["vectors"].astype(np.float32)
    vec_map = {sid: vecs[i] for i, sid in enumerate(ids)}

    missing = [sid for sid in skills_by_id if sid not in vec_map]
    if missing:
        print(f"  [e5] Thiếu {len(missing)} vector passage -> gọi POST /embed...", flush=True)
        texts = [f"{skills_by_id[s]['nameVi']} | {skills_by_id[s]['nameEn']}. {skills_by_id[s]['description']}" for s in missing]
        r = requests.post(f"{PARAMS['E5_URL']}/embed", json={"texts": texts, "kind": "passage"}, timeout=120)
        r.raise_for_status()
        for sid, v in zip(missing, r.json()["vectors"]):
            vec_map[sid] = np.array(v, dtype=np.float32)
    return vec_map


def ma_hoa_truy_van_dich(target_ids, skills_by_id):
    """Mã hóa T phía truy vấn: <tên EN> – <tên VI> kèm chỉ dẫn QUERY_TASK."""
    texts = []
    for tid in target_ids:
        sk = skills_by_id[tid]
        en = (sk.get("nameEn") or "").strip()
        vi = (sk.get("nameVi") or "").strip()
        texts.append(f"{en} – {vi}" if (en and vi) else (en or vi or tid))

    vecs = []
    bs = PARAMS["EMBED_BATCH"]
    for i in range(0, len(texts), bs):
        lo = texts[i:i + bs]
        r = requests.post(
            f"{PARAMS['E5_URL']}/embed",
            json={"texts": lo, "kind": "query", "task": PARAMS["QUERY_TASK"]},
            timeout=120,
        )
        r.raise_for_status()
        vecs.append(np.array(r.json()["vectors"], dtype=np.float32))
        print(f"  [embed query T] {min(i + bs, len(texts))}/{len(texts)}", flush=True)
    return np.vstack(vecs) if vecs else np.zeros((0, 0), dtype=np.float32)


def parse_json_array(raw_text):
    txt = str(raw_text or "").strip()
    if not txt:
        return None
    cleaned = re.sub(r"^```(?:json)?\s*", "", txt, flags=re.I)
    cleaned = re.sub(r"\s*```$", "", cleaned).strip()
    try:
        arr = json.loads(cleaned)
        if isinstance(arr, list):
            return arr
    except Exception:  # noqa: BLE001
        pass
    s, e = cleaned.find("["), cleaned.rfind("]")
    if s != -1 and e > s:
        try:
            arr = json.loads(cleaned[s:e + 1])
            if isinstance(arr, list):
                return arr
        except Exception:  # noqa: BLE001
            pass
    return None


class GeminiPairVerifier:
    """Kiểm định lô 45 cặp (S -> T) trong vùng cosine 0.84–0.88. Không in khóa API ra ngoài."""

    def __init__(self):
        self.api_key = ""
        if SECRET_PATH.exists():
            try:
                self.api_key = str(json.loads(SECRET_PATH.read_text(encoding="utf-8")).get("geminiApiKey") or "").strip()
            except Exception:  # noqa: BLE001
                self.api_key = ""
        self.session = requests.Session()
        self.exhausted = set()
        self.working_model = None
        self.last_call = 0.0

    def available(self):
        return bool(self.api_key)

    def verify_batch(self, batch_items):
        """batch_items: list[{key, sourceId, sourceEn, sourceVi, targetId, targetEn, targetVi, cos}].
        Trả về dict[key -> {ok: bool, ly_do: str, model: str}] hoặc None nếu hết lượt/lỗi."""
        lines = []
        for idx, it in enumerate(batch_items, 1):
            lines.append(
                f"{idx}. key=\"{it['key']}\" | S (SV có): [{it['sourceId']}] {it['sourceEn']} ({it['sourceVi']}) "
                f"--> T (Nghề yêu cầu): [{it['targetId']}] {it['targetEn']} ({it['targetVi']})"
            )

        prompt = (
            "Bạn là chuyên gia khung năng lực nghề nghiệp (ESCO, O*NET, IS2020).\n"
            "Với mỗi cặp (S -> T) dưới đây, hãy đánh giá nghiêm khắc:\n"
            "Nếu sinh viên đã chứng minh được kỹ năng/kiến thức S, thì S có CÙNG NGHĨA hoặc TRỰC TIẾP CHỨNG MINH ĐƯỢC yêu cầu T hay không?\n"
            "QUY TẮC:\n"
            "- Trả lời \"co\" CHỈ KHI S thực sự bao hàm, đồng nghĩa hoặc trực tiếp chứng minh năng lực T trong cùng lĩnh vực.\n"
            "- Trả lời \"khong\" nếu hai kỹ năng chỉ giống chữ nhưng khác lĩnh vực (ví dụ thiết kế đồ họa vs thiết kế phần mềm; lập trình vs thể thao/ngôn ngữ Anh; kỹ năng quản lý chung vs kỹ thuật chuyên sâu).\n"
            "- \"ly_do\": tiếng Việt rất ngắn (<= 18 từ).\n"
            "Trả về DUY NHẤT một JSON array thuần theo mẫu:\n"
            "[{\"key\":\"S->T\",\"ket_luan\":\"co\",\"ly_do\":\"...\"}]\n\n"
            "DANH SÁCH CẶP CẦN KIỂM TRA:\n" + "\n".join(lines)
        )
        body = {
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": 0.0,
                "maxOutputTokens": 8192,
                "responseMimeType": "application/json",
            },
        }

        order = []
        if self.working_model and self.working_model not in self.exhausted:
            order.append(self.working_model)
        for m in PARAMS["GEMINI_MODELS"]:
            if m not in self.exhausted and m not in order:
                order.append(m)
        if not order:
            return None

        for model in order:
            wait = 1.2 - (time.time() - self.last_call)
            if wait > 0:
                time.sleep(wait)
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={self.api_key}"
            try:
                self.last_call = time.time()
                r = self.session.post(url, json=body, timeout=PARAMS["GEMINI_TIMEOUT_SEC"])
            except requests.RequestException as e:
                print(f"   [Gemini] {model} lỗi mạng: {e}", flush=True)
                continue

            if r.status_code == 200:
                parts = r.json().get("candidates", [{}])[0].get("content", {}).get("parts", [])
                arr = parse_json_array("".join(p.get("text", "") for p in parts))
                if arr is not None:
                    self.working_model = model
                    out = {}
                    for item in arr:
                        k = str(item.get("key") or "").strip()
                        kl = str(item.get("ket_luan") or "").strip().lower()
                        ok = kl in ("co", "có", "yes", "true", "1")
                        out[k] = {"ok": ok, "ly_do": str(item.get("ly_do") or "").strip(), "model": model}
                    return out
                print(f"   [Gemini] {model} trả JSON không hợp lệ, thử model khác...", flush=True)
                continue

            err_txt = ""
            try:
                eo = r.json().get("error", {})
                err_txt = f"{eo.get('status', '')} {eo.get('message', '')}"
            except Exception:  # noqa: BLE001
                err_txt = r.text[:160]

            if r.status_code == 429 or "RESOURCE_EXHAUSTED" in err_txt.upper():
                print(f"   [Gemini] {model} hết lượt (429/RESOURCE_EXHAUSTED).", flush=True)
                self.exhausted.add(model)
                if self.working_model == model:
                    self.working_model = None
                continue
            if r.status_code == 404:
                self.exhausted.add(model)
                continue
            print(f"   [Gemini] {model} HTTP {r.status_code}: {err_txt[:120]}", flush=True)

        return None


def main():
    skills_list = json.loads(SKILLS_THAT_PATH.read_text(encoding="utf-8"))
    skills_by_id = {s["id"]: s for s in skills_list}
    roles_v2 = json.loads(ROLES_V2_PATH.read_text(encoding="utf-8"))
    stats_b2 = json.loads(STATS_B2_PATH.read_text(encoding="utf-8"))
    db = json.loads(DB_PATH.read_text(encoding="utf-8"))

    # Tập đích T: mọi kỹ năng xuất hiện trong requiredSkills của 13 nghề v2
    target_ids = sorted({rq["skillId"] for r in roles_v2 for rq in r["requiredSkills"] if rq["skillId"] in skills_by_id})
    source_ids = [s["id"] for s in skills_list]
    print(f"[Bước 1] Tập đích T = {len(target_ids)} kỹ năng duy nhất (từ 13 nghề v2); Tập nguồn S = {len(source_ids)} kỹ năng.", flush=True)

    # Vector passage S & vector query T
    vec_map = nap_vector_passage(skills_by_id)
    s_mat = np.stack([vec_map[sid] for sid in source_ids]).astype(np.float32)
    t_mat = ma_hoa_truy_van_dich(target_ids, skills_by_id)

    sim = t_mat @ s_mat.T  # (|T| x |S|)

    # Chọn tối đa 5 nguồn S có cos >= 0.84 (bỏ chính T) cho mỗi T
    raw_pairs = []
    for ti, tid in enumerate(target_ids):
        row = sim[ti]
        # Lấy các vị trí >= COS_MIN và S != T
        idx_cand = [si for si in np.where(row >= PARAMS["COS_MIN"])[0].tolist() if source_ids[si] != tid]
        idx_cand.sort(key=lambda si: float(row[si]), reverse=True)
        for si in idx_cand[:PARAMS["MAX_SOURCES_PER_TARGET"]]:
            sid = source_ids[si]
            cos_val = float(row[si])
            raw_pairs.append({
                "targetId": tid,
                "targetName": skills_by_id[tid].get("nameVi") or skills_by_id[tid].get("nameEn"),
                "targetEn": skills_by_id[tid].get("nameEn") or "",
                "sourceId": sid,
                "sourceName": skills_by_id[sid].get("nameVi") or skills_by_id[sid].get("nameEn"),
                "sourceEn": skills_by_id[sid].get("nameEn") or "",
                "cos": round(cos_val, 4),
                "factor": tinh_factor(cos_val),
            })

    high_pairs = [p for p in raw_pairs if p["cos"] >= PARAMS["GEMINI_CHECK_MAX"]]
    mid_pairs = [p for p in raw_pairs if PARAMS["COS_MIN"] <= p["cos"] < PARAMS["GEMINI_CHECK_MAX"]]
    print(f"[Bước 1] Ứng viên cos >= {PARAMS['COS_MIN']}: {len(raw_pairs)} cặp "
          f"(cos >= {PARAMS['GEMINI_CHECK_MAX']}: {len(high_pairs)}, vùng cần Gemini kiểm tra [0.84, 0.88): {len(mid_pairs)}).", flush=True)

    # Kiểm tra bằng Gemini cho vùng [0.84, 0.88) có cache
    CACHE_PATH.parent.mkdir(parents=True, exist_ok=True)
    cache = json.loads(CACHE_PATH.read_text(encoding="utf-8")) if CACHE_PATH.exists() else {}

    need_verify = []
    for p in mid_pairs:
        k = f"{p['sourceId']}->{p['targetId']}"
        if k not in cache:
            need_verify.append({
                "key": k,
                "sourceId": p["sourceId"],
                "sourceEn": p["sourceEn"],
                "sourceVi": p["sourceName"],
                "targetId": p["targetId"],
                "targetEn": p["targetEn"],
                "targetVi": p["targetName"],
                "cos": p["cos"],
            })

    gemini_failed = False
    gemini_dropped_unverified = 0
    if need_verify:
        verifier = GeminiPairVerifier()
        if not verifier.available():
            print("[Cảnh báo] Không có khóa Gemini -> bỏ toàn bộ cặp < 0.88 chưa kiểm tra.", flush=True)
            gemini_failed = True
        else:
            bs = PARAMS["GEMINI_BATCH_SIZE"]
            total_b = (len(need_verify) + bs - 1) // bs
            for bi in range(0, len(need_verify), bs):
                batch = need_verify[bi:bi + bs]
                print(f"  [Gemini kiểm định] Lô {bi // bs + 1}/{total_b} ({len(batch)} cặp)...", flush=True)
                res = verifier.verify_batch(batch)
                if res is None:
                    print("  [Gemini] Hết lượt/lỗi -> bỏ toàn bộ cặp < 0.88 chưa được kiểm tra.", flush=True)
                    gemini_failed = True
                    break
                for it in batch:
                    if it["key"] in res:
                        cache[it["key"]] = res[it["key"]]
                CACHE_PATH.write_text(json.dumps(cache, ensure_ascii=False, indent=2), encoding="utf-8")

    # Tổng hợp bảng cuối cùng
    final_rows = []
    gemini_kept = 0
    gemini_rejected = 0
    rejected_samples = []

    for p in high_pairs:
        final_rows.append({
            "targetId": p["targetId"],
            "targetName": p["targetName"],
            "sourceId": p["sourceId"],
            "sourceName": p["sourceName"],
            "cos": p["cos"],
            "factor": p["factor"],
            "nguon_kiem_tra": "e5",
            "ly_do": f"Độ tương đồng ngữ nghĩa e5 cao (cosine = {p['cos']:.4f} ≥ {PARAMS['GEMINI_CHECK_MAX']}).",
        })

    for p in mid_pairs:
        k = f"{p['sourceId']}->{p['targetId']}"
        ver = cache.get(k)
        if ver is None:
            gemini_dropped_unverified += 1
            continue
        if ver.get("ok"):
            gemini_kept += 1
            final_rows.append({
                "targetId": p["targetId"],
                "targetName": p["targetName"],
                "sourceId": p["sourceId"],
                "sourceName": p["sourceName"],
                "cos": p["cos"],
                "factor": p["factor"],
                "nguon_kiem_tra": "e5+gemini",
                "ly_do": ver.get("ly_do") or "Gemini xác nhận kỹ năng nguồn chứng minh được yêu cầu đích.",
            })
        else:
            gemini_rejected += 1
            rejected_samples.append({**p, "ly_do": ver.get("ly_do", "")})

    final_rows.sort(key=lambda x: (x["targetId"], -x["cos"], x["sourceId"]))

    # Xuất JSON & CSV
    OUT_JSON.write_text(json.dumps(final_rows, ensure_ascii=False, indent=2), encoding="utf-8")
    csv_cols = ["targetId", "targetName", "sourceId", "sourceName", "cos", "factor", "nguon_kiem_tra", "ly_do"]
    with open(OUT_CSV, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=csv_cols)
        w.writeheader()
        w.writerows(final_rows)

    # =================================================================
    # KIỂM TRA BẮT BUỘC & BÁO CÁO BƯỚC 1 & 2 (MỤC 3 & MỤC 6)
    # =================================================================
    cos_arr = np.array([r["cos"] for r in final_rows], dtype=np.float32) if final_rows else np.array([0.0])
    cos_dist = {
        "min": round(float(np.min(cos_arr)), 4),
        "p50": round(float(np.percentile(cos_arr, 50)), 4),
        "p90": round(float(np.percentile(cos_arr, 90)), 4),
        "max": round(float(np.max(cos_arr)), 4),
    }
    targets_with_src = len({r["targetId"] for r in final_rows})

    # Kiểm tra các cặp PHẢI CÓ
    def find_pairs(src_kw_fn, tgt_kw_fn):
        hits = []
        for r in final_rows:
            s = skills_by_id[r["sourceId"]]
            t = skills_by_id[r["targetId"]]
            if src_kw_fn(s) and tgt_kw_fn(t):
                hits.append(r)
        return hits

    must_1 = find_pairs(
        lambda s: "account" in (s.get("nameEn") or "").lower(),
        lambda t: "economics and accounting" in (t.get("nameEn") or "").lower() or "account" in (t.get("nameEn") or "").lower(),
    )
    must_2 = find_pairs(
        lambda s: any(k in (s.get("nameEn") or "").lower() for k in ("php", "html", "javascript", "front-end", "web")),
        lambda t: t["id"].startswith("IS2020_WD_") or "web" in (t.get("nameEn") or "").lower(),
    )
    must_3 = find_pairs(
        lambda s: any(k in (s.get("nameEn") or "").lower() for k in ("sql", "database")),
        lambda t: any(k in (t.get("nameEn") or "").lower() for k in ("database", "sql", "data management")),
    )
    must_4 = find_pairs(
        lambda s: "market research" in (s.get("nameEn") or "").lower() or "marketing" in (s.get("nameEn") or "").lower(),
        lambda t: "market" in (t.get("nameEn") or "").lower(),
    )

    # Kiểm tra các cặp KHÔNG ĐƯỢC CÓ
    def is_prog(sk):
        txt = (sk.get("nameEn") or "").lower()
        return any(k in txt for k in ("programming", "software development", "web application", "code", "javascript", "python", "php", "java"))

    def is_sport(sk):
        txt = (sk.get("nameEn") or "").lower()
        return any(k in txt for k in ("sport", "swim", "physical", "athletic", "fitness"))

    def is_eng_lang(sk):
        return (sk.get("nameEn") or "").strip().lower() == "english language"

    def is_graphic_design(sk):
        txt = (sk.get("nameEn") or "").lower()
        return any(k in txt for k in ("graphic", "visual design", "illustration", "animation", "typography", "fine arts"))

    def is_sw_design(sk):
        txt = (sk.get("nameEn") or "").lower()
        return "software design" in txt or "system design" in txt or "software architecture" in txt

    forbid_1 = [r for r in final_rows if (is_prog(skills_by_id[r["sourceId"]]) and is_sport(skills_by_id[r["targetId"]])) or (is_sport(skills_by_id[r["sourceId"]]) and is_prog(skills_by_id[r["targetId"]]))]
    forbid_2 = [r for r in final_rows if (is_eng_lang(skills_by_id[r["sourceId"]]) and is_prog(skills_by_id[r["targetId"]])) or (is_prog(skills_by_id[r["sourceId"]]) and is_eng_lang(skills_by_id[r["targetId"]]))]
    forbid_3 = [r for r in final_rows if (is_graphic_design(skills_by_id[r["sourceId"]]) and is_sw_design(skills_by_id[r["targetId"]])) or (is_sw_design(skills_by_id[r["sourceId"]]) and is_graphic_design(skills_by_id[r["targetId"]]))]

    # 40 cặp ngẫu nhiên cố định seed 42
    rng = random.Random(PARAMS["RANDOM_SEED"])
    sample_40 = rng.sample(final_rows, min(PARAMS["RANDOM_SAMPLE_COUNT"], len(final_rows)))

    # Tính độ phủ CLO cho từng nghề (trực tiếp và qua tương đương)
    active_clo_skills = {m["skillId"] for m in db.get("cloMappings", []) if m.get("status") not in ("rejected", "deprecated")}
    sources_by_target = defaultdict(set)
    for r in final_rows:
        sources_by_target[r["targetId"]].add(r["sourceId"])

    coverage_rows = []
    for role in roles_v2:
        rid = role["id"]
        direct_cnt = 0
        equiv_only_cnt = 0
        for rq in role["requiredSkills"]:
            tid = rq["skillId"]
            if tid in active_clo_skills:
                direct_cnt += 1
            elif sources_by_target[tid] & active_clo_skills:
                equiv_only_cnt += 1
        total_req = len(role["requiredSkills"])
        coverage_rows.append({
            "role_id": rid,
            "majorId": role["majorId"],
            "old": PARAMS["BASELINE_CLO_COVERAGE"].get(rid, "—"),
            "direct": direct_cnt,
            "equiv_only": equiv_only_cnt,
            "total_hit": direct_cnt + equiv_only_cnt,
            "total_req": total_req,
        })

    # Viết báo cáo đầy đủ ai_service/khung/out/bao_cao_buoc_1_2.md
    rep = []
    rep.append("# Báo cáo Bước 1 & Bước 2 — Bảng Kỹ năng Tương đương (e5 + Gemini) & Yêu cầu Nghề v2")
    rep.append("")
    rep.append("## 1. Tổng hợp Bước 1 — Bảng kỹ năng tương đương")
    rep.append(f"- **Tập đích `T` (từ 13 nghề v2):** `{len(target_ids)}` kỹ năng duy nhất; **Tập nguồn `S`:** `{len(source_ids)}` kỹ năng.")
    rep.append(f"- **Ứng viên `cos >= {PARAMS['COS_MIN']}` (tối đa {PARAMS['MAX_SOURCES_PER_TARGET']}/đích):** `{len(raw_pairs)}` cặp (`>= {PARAMS['GEMINI_CHECK_MAX']}`: `{len(high_pairs)}` cặp; vùng `[0.84, 0.88)` gửi Gemini: `{len(mid_pairs)}` cặp).")
    rep.append(f"- **Kết quả kiểm định Gemini vùng `[0.84, 0.88)`:** giữ **`{gemini_kept}`** cặp · loại **`{gemini_rejected}`** cặp · bỏ do chưa kiểm định/hết quota: **`{gemini_dropped_unverified}`** cặp.")
    rep.append(f"- **Tổng số cặp giữ lại cuối cùng:** **`{len(final_rows)}`** cặp (`e5`: `{len(high_pairs)}`, `e5+gemini`: `{gemini_kept}`).")
    rep.append(f"- **Số kỹ năng đích `T` có `>= 1` nguồn tương đương:** **`{targets_with_src}/{len(target_ids)}`** ({round(targets_with_src / max(1, len(target_ids)) * 100, 1)}%).")
    rep.append(f"- **Phân bố cosine các cặp đã giữ:** `min = {cos_dist['min']}` · `p50 = {cos_dist['p50']}` · `p90 = {cos_dist['p90']}` · `max = {cos_dist['max']}`.")
    rep.append("")

    rep.append("### Kiểm tra các cặp PHẢI CÓ")
    def fmt_pair_list(lst):
        if not lst:
            return "*(Không có cặp nào)*"
        return "; ".join(f"`{x['sourceId']}` ({skills_by_id[x['sourceId']]['nameEn']}) → `{x['targetId']}` ({skills_by_id[x['targetId']]['nameEn']}) [cos={x['cos']}, f={x['factor']}]" for x in lst[:4])

    rep.append(f"1. **accounting → Economics and Accounting / kế toán:** `{len(must_1)}` cặp — {fmt_pair_list(must_1)}")
    rep.append(f"2. **PHP/HTML/JS/Web → kỹ năng web (IS2020/ESCO):** `{len(must_2)}` cặp — {fmt_pair_list(must_2)}")
    rep.append(f"3. **SQL / database management → kỹ năng CSDL nghề IT:** `{len(must_3)}` cặp — {fmt_pair_list(must_3)}")
    rep.append(f"4. **perform market research / marketing → nghiên cứu thị trường / marketing:** `{len(must_4)}` cặp — {fmt_pair_list(must_4)}")
    rep.append("")

    rep.append("### Kiểm tra các cặp KHÔNG ĐƯỢC CÓ")
    rep.append(f"1. **Lập trình ↔ Thể chất/thể thao:** `{len(forbid_1)}` cặp (kỳ vọng `0`)")
    rep.append(f"2. **English Language ↔ Lập trình:** `{len(forbid_2)}` cặp (kỳ vọng `0`)")
    rep.append(f"3. **Thiết kế đồ họa ↔ Thiết kế phần mềm:** `{len(forbid_3)}` cặp (kỳ vọng `0`)")
    rep.append("")

    rep.append(f"### 40 cặp ngẫu nhiên (`seed = {PARAMS['RANDOM_SEED']}`)")
    rep.append("| # | Nguồn `S` | Đích `T` | Cos | Factor | Kiểm tra | Lý do |")
    rep.append("|---:|---|---|---:|---:|---|---|")
    for idx, r in enumerate(sample_40, 1):
        rep.append(
            f"| {idx} | `{r['sourceId']}` {r['sourceName']} | `{r['targetId']}` {r['targetName']} | "
            f"{r['cos']} | {r['factor']} | `{r['nguon_kiem_tra']}` | {r['ly_do']} |"
        )
    rep.append("")

    rep.append("## 2. Tổng hợp Bước 2 — Lọc JD & Độ phủ CLO theo 13 nghề mới (13 × 15)")
    jfs = stats_b2["jdFilterStats"]
    rep.append(f"- **Lọc `jd_ksa_HTTT.csv`:** Trước `{jfs['total_before']}` → Sau **`{jfs['kept_total']}`** (`cho_duyet={jfs['kept_cho_duyet']}`, `tu_dong >= {PARAMS['COS_MIN']+0.02}`=`{jfs['kept_tu_dong_ge_thr']}`), loại **`{jfs['dropped_tu_dong']}`** ánh xạ tự động dưới ngưỡng.")
    rep.append("")
    rep.append("| `role_id` | Ngành | Hiện tại (v1, khớp y hệt) | v2 Trực tiếp | v2 Thêm qua tương đương | **v2 Tổng chạm CLO** | Cốt lõi v2 |")
    rep.append("|---|---|---:|---:|---:|---:|---:|")
    for cr in coverage_rows:
        ess_n = stats_b2["roleSummaries"][cr["role_id"]]["essential"]
        rep.append(
            f"| `{cr['role_id']}` | `{cr['majorId']}` | {cr['old']} | {cr['direct']}/{cr['total_req']} | +{cr['equiv_only']} | **{cr['total_hit']}/{cr['total_req']}** | {ess_n}/{cr['total_req']} |"
        )
    rep.append("")

    rep.append("## 3. Bảng chi tiết 13 nghề × 15 kỹ năng mới")
    rep.append("*(Toàn văn bảng chi tiết cũng được lưu tại `ai_service/khung/out/yeu_cau_nghe_v2.md`)*")
    rep.append("")
    rep.append((KHUNG_DIR / "out" / "yeu_cau_nghe_v2.md").read_text(encoding="utf-8"))
    rep.append("")

    rep.append("## 4. Các giả định & điểm lưu ý minh bạch")
    rep.append("1. **Điểm e5 của dòng `tu_dong` trong `jd_ksa_HTTT.csv`:** Ở 1.222 dòng `trang_thai = tu_dong`, cột `ung_vien_e5` để trống và điểm e5 nằm ngay đầu cột `bang_chung` dạng `e5 0.868: ...`. Script đọc `ung_vien_e5` trước, nếu trống thì trích từ đầu `bang_chung` theo đúng ngưỡng `>= 0.86`.")
    rep.append("2. **Hiệu ứng ngưỡng `e5 >= 0.86` trên các nghề IT ít `cho_duyet`:** Sau lọc `e5 >= 0.86`, `data_analyst` và `qa_tester` còn `0` ánh xạ JD, `web_dev` còn `7`, `mobile_dev` còn `3`, `software_eng` còn `2`. Do đó theo công thức `essential = JD% >= 40 OR (ESCO essential AND JD% >= 20)` của mục 4.1, các nghề `web_dev`, `data_analyst`, `software_eng`, `qa_tester`, `mobile_dev` hiện có `0` kỹ năng `essential` (tất cả là `optional`, trọng số `0.75`); còn `it_ba`, `data_eng`, `sys_product` có đầy đủ kỹ năng `essential`. Điểm chọn `0.6*JD% + 0.4*Std%` vẫn chọn đúng 15 kỹ năng sát nghề dựa trên `Std%` (ESCO/O*NET) + độ liên quan e5 với mô tả nghề.")
    rep.append("3. **Thứ tự thực hiện Bước 1 & 2:** Chạy Bước 2 trước (dùng cosine passage×passage từ `skill_vectors.npz` để khử trùng nghĩa `cos >= 0.92` và gọi `/embed` mô tả nghề để xếp hạng ESCO essential), sau đó chạy Bước 1 trên đúng tập đích `T` mới của 13 nghề v2.")
    if gemini_failed:
        rep.append(f"4. **Trạng thái Gemini:** Gemini gặp lỗi/hết lượt giữa chừng → đã bỏ `{gemini_dropped_unverified}` cặp chưa kiểm định ở vùng `< 0.88`.")
    else:
        rep.append(f"4. **Trạng thái Gemini:** Hoàn tất kiểm định 100% vùng `[0.84, 0.88)` (`{len(mid_pairs)}` cặp, giữ `{gemini_kept}`, loại `{gemini_rejected}`).")

    OUT_REPORT.write_text("\n".join(rep), encoding="utf-8")

    print("\n" + "=" * 80)
    print("  TÓM TẮT KẾT QUẢ BƯỚC 1 & BƯỚC 2")
    print("=" * 80)
    print(f"  Tổng cặp tương đương : {len(final_rows)} (e5: {len(high_pairs)}, e5+gemini: {gemini_kept}; Gemini loại: {gemini_rejected}, bỏ chưa kiểm: {gemini_dropped_unverified})")
    print(f"  Phân bố cosine       : {cos_dist}")
    print(f"  Số T có >= 1 nguồn   : {targets_with_src}/{len(target_ids)}")
    print(f"  PHẢI CÓ              : accounting={len(must_1)}, web={len(must_2)}, sql/db={len(must_3)}, market={len(must_4)}")
    print(f"  KHÔNG ĐƯỢC CÓ        : prog-sport={len(forbid_1)}, eng-prog={len(forbid_2)}, graphic-sw={len(forbid_3)}")
    print("\n  Độ phủ CLO (v1 -> v2 trực tiếp + tương đương):")
    for cr in coverage_rows:
        print(f"    {cr['role_id']:18s}: {cr['old']:5s} -> {cr['direct']:2d} trực tiếp + {cr['equiv_only']:2d} tương đương = {cr['total_hit']:2d}/{cr['total_req']}")
    print(f"\n  Báo cáo đầy đủ: {OUT_REPORT}")


if __name__ == "__main__":
    main()
