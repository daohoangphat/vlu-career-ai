# -*- coding: utf-8 -*-
"""
Bước 1 (v2): Tạo bảng kỹ năng tương đương (S -> T) bằng e5 + Gemini kiểm định TOÀN BỘ
các cặp ứng viên (kể cả vùng cos >= 0.88, tái sử dụng cache 309 cặp cũ), sau đó tự động
chạy kiểm tra bắt buộc và xuất báo cáo tổng hợp Bước 1 & 2 (v2):
  - ai_service/khung/out/skill_tuong_duong.json
  - ai_service/khung/out/skill_tuong_duong.csv
  - ai_service/khung/out/bao_cao_buoc_1_2_v2.md

Chạy (sau anh_xa_jd_v2.py và tinh_yeu_cau_nghe.py, khi service e5 đang bật ở cổng 8090):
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
    "E5_TIMEOUT_SEC": 300,
    "QUERY_TASK": "Given a job skill requirement, retrieve skills, knowledge or competences that mean the same thing or directly demonstrate it",
    "EMBED_BATCH": 64,
    "COS_MIN": 0.84,
    "COS_FULL": 0.92,
    "VERIFY_ALL_WITH_GEMINI": True,       # Kiểm tra TOÀN BỘ cặp (kể cả cos >= 0.88)
    "COS_UNVERIFIED_FALLBACK": 0.90,      # Nếu hết quota Gemini: chỉ giữ cặp chưa kiểm tra có cos >= 0.90
    "MAX_SOURCES_PER_TARGET": 5,
    "FACTOR_MIN": 0.6,
    "FACTOR_SPAN": 0.4,
    "GEMINI_BATCH_SIZE": 45,              # 40–50 cặp/lần
    "GEMINI_TIMEOUT_SEC": 60,
    "GEMINI_MODELS": [
        "gemini-3.5-flash-lite",
        "gemini-3-flash-preview",
        "gemini-3.8-flash",
        "gemini-3.5-flash",
        "gemini-3.1-flash-lite",
        "gemini-flash-latest",
    ],
    "RANDOM_SEED": 43,                    # Seed mới theo yêu cầu kiểm tra v2
    "RANDOM_SAMPLE_COUNT": 40,
    # 5 cặp sai ở lần 1 (vùng >= 0.88) bắt buộc phải bị loại
    "BAD_PAIRS_MUST_REJECT": [
        ("ESCO_7e1f9657", "ESCO_7253d98c", "Thực hiện kiểm toán CNTT → Phát triển kịch bản kiểm thử CNTT"),
        ("IS2020_FIS_8", "ESCO_31c69100", "Giải bài toán thiết kế HTTT → Tính toán toán học phân tích"),
        ("IS2020_IMS_1", "ESCO_a80fb090", "Quản lý tổ chức HTTT → Quản lý hệ thống thu thập dữ liệu"),
        ("IS2020_BPM_6", "ESCO_713fb616", "Cải tiến quy trình TO-BE → Quy trình chất lượng dữ liệu"),
        ("ESCO_24e67151", "ESCO_f14ff4b7", "Làm việc với kiểm toán viên → Phối hợp với nhà quản lý"),
    ],
    # Số liệu đối chiếu độ phủ CLO: v1 (khớp y hệt) và v2 lần trước (commit 9e6a39d)
    "BASELINE_CLO_COVERAGE_V1": {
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
    "BASELINE_CLO_COVERAGE_V2_PREV": {
        "web_dev": "9/15 (0+9)",
        "mobile_dev": "8/15 (1+7)",
        "it_ba": "12/15 (4+8)",
        "data_analyst": "9/15 (3+6)",
        "software_eng": "8/15 (2+6)",
        "qa_tester": "4/15 (0+4)",
        "data_eng": "9/15 (2+7)",
        "sys_product": "10/15 (2+8)",
        "digital_marketing": "9/15 (5+4)",
        "biz_dev_sales": "8/15 (1+7)",
        "fin_accountant": "12/15 (3+9)",
        "tour_pr_event": "8/15 (3+5)",
        "graphic_multimedia": "8/15 (3+5)",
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
STATS_JD_V2_PATH = KHUNG_DIR / "out" / "thong_ke_jd_v2.json"

CACHE_PATH = KHUNG_DIR / "cache" / "kiem_tra_tuong_duong.json"
OUT_JSON = KHUNG_DIR / "out" / "skill_tuong_duong.json"
OUT_CSV = KHUNG_DIR / "out" / "skill_tuong_duong.csv"
OUT_REPORT = KHUNG_DIR / "out" / "bao_cao_buoc_1_2_v2.md"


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
        r = requests.post(f"{PARAMS['E5_URL']}/embed", json={"texts": texts, "kind": "passage"}, timeout=PARAMS["E5_TIMEOUT_SEC"])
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
            timeout=PARAMS["E5_TIMEOUT_SEC"],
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
            "Với mỗi cặp (S -> T) dưới đây, hãy trả lời thật nghiêm khắc theo ĐÚNG tiêu chí sau:\n"
            "\"Một sinh viên đã chứng minh được S thì có thể coi là đã có T ở mức tương đương không? "
            "Chỉ trả lời 'co' khi S là cùng kỹ năng, hoặc là một phần cốt lõi trực tiếp của T. "
            "Liên quan chung chung hay cùng lĩnh vực thì trả lời 'khong'.\"\n"
            "LƯU Ý BỔ SUNG:\n"
            "- Không chấp nhận cặp chỉ chung ngữ cảnh CNTT/quản trị nhưng khác hành động chuyên môn "
            "(ví dụ: kiểm toán CNTT != phát triển kịch bản kiểm thử; quản lý tổ chức HTTT != quản lý hệ thống thu thập dữ liệu; "
            "làm việc với kiểm toán viên != phối hợp nhà quản lý; thiết kế HTTT != tính toán toán học; cải tiến quy trình != chất lượng dữ liệu).\n"
            "- \"ly_do\": tiếng Việt ngắn gọn (<= 18 từ).\n"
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

    ge_88_cnt = sum(1 for p in raw_pairs if p["cos"] >= 0.88)
    lt_88_cnt = len(raw_pairs) - ge_88_cnt
    print(f"[Bước 1] Ứng viên cos >= {PARAMS['COS_MIN']}: {len(raw_pairs)} cặp "
          f"(cos >= 0.88: {ge_88_cnt}, [0.84, 0.88): {lt_88_cnt}). Tất cả đều đi qua Gemini kiểm định.", flush=True)

    # Kiểm tra bằng Gemini cho TẤT CẢ các cặp (dùng lại cache 309 cặp cũ)
    CACHE_PATH.parent.mkdir(parents=True, exist_ok=True)
    cache = json.loads(CACHE_PATH.read_text(encoding="utf-8")) if CACHE_PATH.exists() else {}
    cache_size_before = len(cache)

    need_verify = []
    cache_reused_cnt = 0
    for p in raw_pairs:
        k = f"{p['sourceId']}->{p['targetId']}"
        if k in cache:
            cache_reused_cnt += 1
        else:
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

    # Ưu tiên kiểm định các cặp cosine cao nhất trước (vùng >= 0.88)
    need_verify.sort(key=lambda x: x["cos"], reverse=True)
    print(f"[Bước 1] Cache cũ: {cache_size_before} mục (tái dùng {cache_reused_cnt} cặp) | Cần gọi Gemini mới: {len(need_verify)} cặp.", flush=True)

    gemini_failed = False
    if need_verify:
        verifier = GeminiPairVerifier()
        if not verifier.available():
            print("[Cảnh báo] Không có khóa Gemini -> chỉ giữ cặp chưa kiểm tra có cos >= 0.90.", flush=True)
            gemini_failed = True
        else:
            bs = PARAMS["GEMINI_BATCH_SIZE"]
            total_b = (len(need_verify) + bs - 1) // bs
            for bi in range(0, len(need_verify), bs):
                batch = need_verify[bi:bi + bs]
                print(f"  [Gemini kiểm định] Lô {bi // bs + 1}/{total_b} ({len(batch)} cặp)...", flush=True)
                res = verifier.verify_batch(batch)
                if res is None:
                    print(f"  [Gemini] Hết lượt/lỗi -> các cặp chưa kiểm tra chỉ giữ nếu cos >= {PARAMS['COS_UNVERIFIED_FALLBACK']}.", flush=True)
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
    gemini_rejected_ge88 = 0
    unverified_kept_ge90 = 0
    unverified_dropped_lt90 = 0
    rejected_samples = []

    for p in raw_pairs:
        k = f"{p['sourceId']}->{p['targetId']}"
        ver = cache.get(k)
        if ver is not None:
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
                    "ly_do": ver.get("ly_do") or "Gemini xác nhận S cùng kỹ năng hoặc là phần cốt lõi trực tiếp của T.",
                })
            else:
                gemini_rejected += 1
                if p["cos"] >= 0.88:
                    gemini_rejected_ge88 += 1
                rejected_samples.append({**p, "ly_do": ver.get("ly_do", "")})
        else:
            # Chưa kiểm tra do hết quota Gemini
            if p["cos"] >= PARAMS["COS_UNVERIFIED_FALLBACK"]:
                unverified_kept_ge90 += 1
                final_rows.append({
                    "targetId": p["targetId"],
                    "targetName": p["targetName"],
                    "sourceId": p["sourceId"],
                    "sourceName": p["sourceName"],
                    "cos": p["cos"],
                    "factor": p["factor"],
                    "nguon_kiem_tra": "chua_kiem_tra",
                    "ly_do": f"Chưa kiểm tra do hết quota Gemini (tạm giữ vì cos = {p['cos']:.4f} ≥ {PARAMS['COS_UNVERIFIED_FALLBACK']}).",
                })
            else:
                unverified_dropped_lt90 += 1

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

    # Kiểm tra các cặp PHẢI CÓ (bổ sung ESCO_ecc18804 accounting -> kỹ năng kế toán của fin_accountant v2)
    def find_pairs(src_kw_fn, tgt_kw_fn):
        hits = []
        for r in final_rows:
            s = skills_by_id[r["sourceId"]]
            t = skills_by_id[r["targetId"]]
            if src_kw_fn(s) and tgt_kw_fn(t):
                hits.append(r)
        return hits

    fin_acc_req_ids = {rq["skillId"] for r in roles_v2 if r["id"] == "fin_accountant" for rq in r["requiredSkills"]}
    must_fin_acc = [
        r for r in final_rows
        if r["sourceId"] == "ESCO_ecc18804" and r["targetId"] in fin_acc_req_ids
    ]
    must_fin_acc_direct = "ESCO_ecc18804" in fin_acc_req_ids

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

    # Kiểm tra 5 cặp sai ở lần 1 bắt buộc phải bị loại
    final_key_set = {f"{r['sourceId']}->{r['targetId']}" for r in final_rows}
    raw_key_map = {f"{p['sourceId']}->{p['targetId']}": p for p in raw_pairs}
    bad_pair_checks = []
    for sid, tid, desc in PARAMS["BAD_PAIRS_MUST_REJECT"]:
        k = f"{sid}->{tid}"
        in_final = k in final_key_set
        in_raw = k in raw_key_map
        ver = cache.get(k)
        if in_final:
            status_txt = "CÒN SÓT (CHƯA ĐẠT)"
        elif in_raw and ver and not ver.get("ok"):
            status_txt = f"ĐÃ LOẠI bởi Gemini (cos={raw_key_map[k]['cos']}; lý do: {ver.get('ly_do', '')})"
        elif not in_raw:
            t_in_v2 = tid in target_ids
            status_txt = (
                "ĐÃ LOẠI (không còn lọt top 5 ứng viên e5)"
                if t_in_v2
                else "ĐÃ LOẠI (kỹ năng đích T không còn trong yêu cầu nghề v2)"
            )
        else:
            status_txt = "ĐÃ LOẠI (chưa kiểm tra và cos < 0.90)"
        bad_pair_checks.append({"key": k, "desc": desc, "in_final": in_final, "status": status_txt})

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

    # 40 cặp ngẫu nhiên cố định seed 43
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
            "v1": PARAMS["BASELINE_CLO_COVERAGE_V1"].get(rid, "—"),
            "v2_prev": PARAMS["BASELINE_CLO_COVERAGE_V2_PREV"].get(rid, "—"),
            "direct": direct_cnt,
            "equiv_only": equiv_only_cnt,
            "total_hit": direct_cnt + equiv_only_cnt,
            "total_req": total_req,
        })

    # Đọc thống kê Bước 2a (anh_xa_jd_v2.py)
    jd_v2_stats = json.loads(STATS_JD_V2_PATH.read_text(encoding="utf-8")) if STATS_JD_V2_PATH.exists() else {}

    # Viết báo cáo đầy đủ ai_service/khung/out/bao_cao_buoc_1_2_v2.md
    rep = []
    rep.append("# Báo cáo Bước 1 & Bước 2 (Lần 2 — Sửa 3 lỗi) — Ánh xạ JD theo câu, Essential đồng đều & Gemini kiểm tra toàn bộ bảng tương đương")
    rep.append("")

    # MỤC 1: ÁNH XẠ JD V2
    rep.append("## 1. Ánh xạ JD v2 theo từng câu yêu cầu (Bước 2a)")
    if jd_v2_stats:
        rep.append(f"- **Nguồn dữ liệu:** `D:\\đồ án\\khung-that\\du_lieu\\jd_HTTT.jsonl` (`{jd_v2_stats.get('totalJds', 397)}` JD, chỉ tách `yeu_cau` và `mo_ta`, bỏ `quyen_loi`). Đầu ra: `ai_service/khung/out/jd_ksa_v2.csv`.")
        rep.append(f"- **Số câu đã tách:** **`{jd_v2_stats.get('totalSentencesExtracted', 0)}`** câu (**`{jd_v2_stats.get('uniqueSentences', 0)}`** câu duy nhất).")
        rep.append(f"- **Số cặp ứng viên (`cos >= 0.86`, tối đa 3 kỹ năng/câu):** **`{jd_v2_stats.get('candidateOccurrences', 0)}`** lượt (**`{jd_v2_stats.get('uniqueCandidatePairs', 0)}`** cặp câu–kỹ năng duy nhất).")
        rep.append(f"- **Kết quả kiểm định Gemini trên cặp ứng viên:** giữ **`{jd_v2_stats.get('geminiKept', 0)}`** lượt · loại **`{jd_v2_stats.get('geminiRejected', 0)}`** lượt · chưa kiểm tra giữ (`cos >= 0.90`): **`{jd_v2_stats.get('unverifiedKeptGe90', 0)}`** lượt · chưa kiểm tra bỏ (`cos < 0.90`): **`{jd_v2_stats.get('unverifiedDroppedLt90', 0)}`** lượt.")
        rep.append(f"- **Gộp ánh xạ `cho_duyet` cũ (`jd_ksa_HTTT.csv`):** `+{jd_v2_stats.get('oldChoDuyetMerged', 0)}` dòng → Tổng `jd_ksa_v2.csv`: **`{jd_v2_stats.get('totalRowsInJdKsaV2', 0)}`** dòng.")
        rep.append(f"- **Số JD có ít nhất 1 kỹ năng:** **`{jd_v2_stats.get('jdsWithAtLeastOneSkill', 0)} / {jd_v2_stats.get('totalJds', 397)}`** ({round(jd_v2_stats.get('jdsWithAtLeastOneSkill', 0) / max(1, jd_v2_stats.get('totalJds', 397)) * 100, 1)}%).")
        rep.append("")
        rep.append("### Top 10 kỹ năng theo JD% của 8 nghề IT (không đếm trùng JD)")
        top10_map = jd_v2_stats.get("top10ByRole", {})
        for role in roles_v2:
            if role["majorId"] != "cntt_httt":
                continue
            rid = role["id"]
            items = top10_map.get(rid, [])
            rep.append(f"#### `{rid}` — {role['title']} (`{role['jdCount']}` JD)")
            if not items:
                rep.append("*(Không có kỹ năng nào từ JD)*")
            else:
                rep.append("| # | Mã kỹ năng | Tên tiếng Việt | Tên tiếng Anh | Số JD | JD% |")
                rep.append("|---:|---|---|---|---:|---:|")
                for idx, it in enumerate(items, 1):
                    rep.append(f"| {idx} | `{it['skillId']}` | {it['nameVi']} | {it['nameEn']} | {it['jdHits']}/{it['jdTotal']} | {it['jdPct']}% |")
            rep.append("")
    else:
        rep.append("*(Chưa tìm thấy `thong_ke_jd_v2.json`)*")
        rep.append("")

    # MỤC 2: BẢNG 13 NGHỀ × 15 KỸ NĂNG & SỐ KỸ NĂNG CỐT LÕI
    rep.append("## 2. Yêu cầu nghề v2 (13 nghề × 15 kỹ năng) & Số kỹ năng cốt lõi")
    rep.append("| `role_id` | Ngành | Số JD | Cốt lõi (`essential`) | Đạt 5–9? | Max JD% | Số KN có JD | Ghi chú nếu ngoài khoảng 5–9 |")
    rep.append("|---|---|---:|---:|:---:|---:|---:|---|")
    outside_notes = []
    for role in roles_v2:
        rid = role["id"]
        rs = stats_b2["roleSummaries"][rid]
        ess_n = rs["essential"]
        ok_rng = rs.get("essentialInTargetRange", 5 <= ess_n <= 9)
        note = ""
        if not ok_rng:
            if rid in ("sys_product", "data_eng"):
                note = f"Nghề < 20 JD dùng `ESCO essential AND (JD% >= 10 OR O*NET imp >= 3.5)`; do mã ESCO và O*NET rời nhau nên điều kiện thực tế là `ESCO essential AND JD% >= 10%` ({ess_n} KN đạt)."
            elif role["majorId"] == "cntt_httt":
                note = f"Nghề >= 20 JD dùng `JD% >= 30% OR (ESCO essential AND JD% >= 10%)`; mật độ kỹ năng khớp JD ở tập {rs['jdTotal']} JD cho ra {ess_n} KN cốt lõi (không ép ngưỡng)."
            else:
                note = f"Nghề ngoài IT dùng `ESCO essential AND top 8 e5-role`; sau khử trùng nghĩa/hạn mức còn {ess_n} KN cốt lõi."
            outside_notes.append((rid, ess_n, note))
        rep.append(
            f"| `{rid}` | `{role['majorId']}` | {rs['jdTotal']} | **{ess_n}/{rs['count']}** | "
            f"{'Đạt' if ok_rng else 'Ngoài 5–9'} | {rs.get('maxJdPct', 0.0)}% | {rs.get('skillsWithJd', 0)}/15 | {note} |"
        )
    rep.append("")
    rep.append("### Bảng chi tiết 13 nghề × 15 kỹ năng (trích từ `yeu_cau_nghe_v2.md`)")
    rep.append("")
    rep.append((KHUNG_DIR / "out" / "yeu_cau_nghe_v2.md").read_text(encoding="utf-8"))
    rep.append("")

    # MỤC 3: BẢNG TƯƠNG ĐƯƠNG
    rep.append("## 3. Bảng kỹ năng tương đương (Bước 1 v2 — Gemini kiểm tra toàn bộ)")
    rep.append(f"- **Tập đích `T` (từ 13 nghề v2 mới):** `{len(target_ids)}` kỹ năng duy nhất; **Tập nguồn `S`:** `{len(source_ids)}` kỹ năng.")
    rep.append(f"- **Tổng cặp ứng viên trước khi Gemini kiểm tra (`cos >= {PARAMS['COS_MIN']}`, tối đa {PARAMS['MAX_SOURCES_PER_TARGET']}/đích):** **`{len(raw_pairs)}`** cặp (`>= 0.88`: `{ge_88_cnt}`, `[0.84, 0.88)`: `{lt_88_cnt}`).")
    rep.append(f"- **Cache cũ tái sử dụng:** `{cache_reused_cnt}` cặp (từ `{cache_size_before}` cặp đã hỏi trước đó); **Gọi Gemini mới:** `{len(need_verify)}` cặp.")
    rep.append(f"- **Kết quả sau khi Gemini kiểm tra toàn bộ:** giữ **`{gemini_kept}`** cặp (`e5+gemini`) · loại **`{gemini_rejected}`** cặp (trong đó loại **`{gemini_rejected_ge88}`** cặp ở vùng `cos >= 0.88`) · chưa kiểm tra giữ (`cos >= {PARAMS['COS_UNVERIFIED_FALLBACK']}`): **`{unverified_kept_ge90}`** cặp · chưa kiểm tra bỏ (`< 0.90`): **`{unverified_dropped_lt90}`** cặp.")
    rep.append(f"- **Tổng số cặp giữ lại cuối cùng:** **`{len(final_rows)}`** cặp (`e5+gemini`: `{gemini_kept}`, `chua_kiem_tra`: `{unverified_kept_ge90}`).")
    rep.append(f"- **Số kỹ năng đích `T` có `>= 1` nguồn tương đương:** **`{targets_with_src}/{len(target_ids)}`** ({round(targets_with_src / max(1, len(target_ids)) * 100, 1)}%).")
    rep.append(f"- **Phân bố cosine các cặp đã giữ:** `min = {cos_dist['min']}` · `p50 = {cos_dist['p50']}` · `p90 = {cos_dist['p90']}` · `max = {cos_dist['max']}`.")
    rep.append("")

    rep.append("### Kiểm tra các cặp PHẢI CÓ")
    def fmt_pair_list(lst):
        if not lst:
            return "*(Không có cặp nào)*"
        return "; ".join(f"`{x['sourceId']}` ({skills_by_id[x['sourceId']]['nameEn']}) → `{x['targetId']}` ({skills_by_id[x['targetId']]['nameEn']}) [cos={x['cos']}, f={x['factor']}]" for x in lst[:4])

    fin_acc_status = (
        f"`{len(must_fin_acc)}` cặp tương đương"
        + (" (và `ESCO_ecc18804` cũng có trực tiếp trong `fin_accountant` v2)" if must_fin_acc_direct else "")
    )
    rep.append(f"1. **`ESCO_ecc18804` (`accounting`) → kỹ năng kế toán của `fin_accountant` v2:** {fin_acc_status} — {fmt_pair_list(must_fin_acc)}")
    rep.append(f"2. **accounting → Economics and Accounting / kế toán (toàn bảng):** `{len(must_1)}` cặp — {fmt_pair_list(must_1)}")
    rep.append(f"3. **PHP/HTML/JS/Web → kỹ năng web (IS2020/ESCO):** `{len(must_2)}` cặp — {fmt_pair_list(must_2)}")
    rep.append(f"4. **SQL / database management → kỹ năng CSDL nghề IT:** `{len(must_3)}` cặp — {fmt_pair_list(must_3)}")
    rep.append(f"5. **perform market research / marketing → nghiên cứu thị trường / marketing:** `{len(must_4)}` cặp — {fmt_pair_list(must_4)}")
    rep.append("")

    rep.append("### Kiểm tra các cặp KHÔNG ĐƯỢC CÓ (bao gồm 5 cặp sai ở lần 1)")
    rep.append(f"1. **Lập trình ↔ Thể chất/thể thao:** `{len(forbid_1)}` cặp (kỳ vọng `0`)")
    rep.append(f"2. **English Language ↔ Lập trình:** `{len(forbid_2)}` cặp (kỳ vọng `0`)")
    rep.append(f"3. **Thiết kế đồ họa ↔ Thiết kế phần mềm:** `{len(forbid_3)}` cặp (kỳ vọng `0`)")
    rep.append("")
    rep.append("| # | Cặp sai ở lần 1 | Mô tả | Trạng thái ở lần 2 |")
    rep.append("|---:|---|---|---|")
    for idx, bc in enumerate(bad_pair_checks, 1):
        rep.append(f"| {idx} | `{bc['key']}` | {bc['desc']} | {bc['status']} |")
    rep.append("")

    rep.append(f"### 40 cặp ngẫu nhiên mới (`seed = {PARAMS['RANDOM_SEED']}`)")
    rep.append("| # | Nguồn `S` | Đích `T` | Cos | Factor | Kiểm tra | Lý do |")
    rep.append("|---:|---|---|---:|---:|---|---|")
    for idx, r in enumerate(sample_40, 1):
        rep.append(
            f"| {idx} | `{r['sourceId']}` {r['sourceName']} | `{r['targetId']}` {r['targetName']} | "
            f"{r['cos']} | {r['factor']} | `{r['nguon_kiem_tra']}` | {r['ly_do']} |"
        )
    rep.append("")

    # MỤC 4: ĐỘ PHỦ CLO 3 CỘT
    rep.append("## 4. Độ phủ CLO theo từng nghề (so sánh 3 cột: `v1`, `v2 lần trước`, `v2 lần này`)")
    rep.append("| `role_id` | Ngành | `v1` (khớp y hệt) | `v2` lần trước (`9e6a39d`) | `v2` lần này (trực tiếp + tương đương) | Cốt lõi `v2` lần này |")
    rep.append("|---|---|---:|---:|---:|---:|")
    for cr in coverage_rows:
        ess_n = stats_b2["roleSummaries"][cr["role_id"]]["essential"]
        rep.append(
            f"| `{cr['role_id']}` | `{cr['majorId']}` | {cr['v1']} | {cr['v2_prev']} | "
            f"**{cr['total_hit']}/{cr['total_req']}** ({cr['direct']}+{cr['equiv_only']}) | {ess_n}/{cr['total_req']} |"
        )
    rep.append("")

    # MỤC 5: CÁC GIẢ ĐỊNH & ĐIỂM LƯU Ý MINH BẠCH
    rep.append("## 5. Các điểm giả định & lưu ý minh bạch")
    rep.append("1. **Tách câu từ `jd_HTTT.jsonl`:** Tách theo xuống dòng và các ký tự gạch đầu dòng (`•●▪◦`); nếu một đoạn viết liền dài hơn `360` ký tự thì tách thêm theo dấu câu `[.;!?]`. Lọc bỏ câu ngắn (`< 12` ký tự), tiêu đề mục, câu về lương/phúc lợi/địa điểm/giờ làm/ứng tuyển, và câu chỉ nêu số năm kinh nghiệm.")
    rep.append("2. **Nghề ngoài IT — định nghĩa \"top 8 của nghề đó\":** Xếp hạng độ liên quan e5 với mô tả nghề trên tập kỹ năng `ESCO essential` của chính nghề đó (trước bước chọn 15); kỹ năng nào vừa là `ESCO essential` vừa nằm trong top 8 này thì gán `essential = true`.")
    rep.append("3. **Nghề `< 20 JD` (`sys_product`, `data_eng`) — biểu thức `ESCO essential AND (JD% >= 10 OR O*NET imp >= 3.5)`:** Do bộ mã `ESCO_*` và `ONET_*` là hai hệ mã độc lập (một mã ESCO không có `O*NET importance`), biểu thức giữ nguyên đúng công thức trong lệnh nhưng thực tế rút gọn thành `ESCO essential AND JD% >= 10%` — không tự ý sửa ngưỡng để ép số lượng.")
    if outside_notes:
        rep.append("4. **Các nghề có số kỹ năng cốt lõi nằm ngoài khoảng mục tiêu 5–9 (không ép ngưỡng):** " + "; ".join(f"`{r}`={e}" for r, e, _ in outside_notes) + ".")
    else:
        rep.append("4. **Số kỹ năng cốt lõi:** Tất cả 13 nghề đều nằm gọn trong khoảng mục tiêu `5–9` kỹ năng cốt lõi.")
    if jd_v2_stats.get("geminiQuotaStopped"):
        rep.append(f"5. **Trạng thái Gemini ở Bước 2a (JD v2):** Hết quota giữa chừng → các cặp chưa kiểm tra chỉ giữ `cos >= 0.90` với trạng thái `chua_kiem_tra` (`{jd_v2_stats.get('unverifiedKeptGe90', 0)}` lượt giữ, `{jd_v2_stats.get('unverifiedDroppedLt90', 0)}` lượt bỏ).")
    else:
        rep.append("5. **Trạng thái Gemini ở Bước 2a (JD v2):** Hoàn tất kiểm định 100% cặp ứng viên câu JD – kỹ năng.")
    if gemini_failed:
        rep.append(f"6. **Trạng thái Gemini ở Bước 1 (Bảng tương đương):** Hết quota giữa chừng → các cặp chưa kiểm tra chỉ giữ `cos >= {PARAMS['COS_UNVERIFIED_FALLBACK']}` với `nguon_kiem_tra = chua_kiem_tra` (`{unverified_kept_ge90}` cặp giữ, `{unverified_dropped_lt90}` cặp bỏ).")
    else:
        rep.append(f"6. **Trạng thái Gemini ở Bước 1 (Bảng tương đương):** Hoàn tất kiểm định 100% toàn bộ `{len(raw_pairs)}` cặp ứng viên (tái dùng `{cache_reused_cnt}` cặp cache cũ + gọi mới `{len(need_verify)}` cặp; loại `{gemini_rejected}` cặp, trong đó `{gemini_rejected_ge88}` cặp ở vùng `cos >= 0.88`).")
    rep.append("7. **Tái sử dụng cache 309 cặp cũ:** Các cặp thuộc vùng `[0.84, 0.88)` đã hỏi ở lần 1 được tái sử dụng trực tiếp theo yêu cầu; mọi cặp mới (bao gồm toàn bộ vùng `cos >= 0.88`) được hỏi bằng câu lệnh kiểm định nghiêm khắc mới.")

    OUT_REPORT.write_text("\n".join(rep), encoding="utf-8")

    print("\n" + "=" * 84)
    print("  TÓM TẮT KẾT QUẢ BƯỚC 1 & BƯỚC 2 (LẦN 2)")
    print("=" * 84)
    print(f"  Ứng viên trước Gemini: {len(raw_pairs)} (cos>=0.88: {ge_88_cnt}) | Tái dùng cache: {cache_reused_cnt} | Hỏi mới: {len(need_verify)}")
    print(f"  Sau Gemini           : giữ {gemini_kept} | loại {gemini_rejected} (trong đó >=0.88: {gemini_rejected_ge88}) | chưa kiểm giữ>=0.90: {unverified_kept_ge90} | bỏ<0.90: {unverified_dropped_lt90}")
    print(f"  Tổng bảng cuối cùng  : {len(final_rows)} cặp | Số T có >=1 nguồn: {targets_with_src}/{len(target_ids)}")
    print(f"  Phân bố cosine       : {cos_dist}")
    print(f"  PHẢI CÓ              : fin_acc(ESCO_ecc18804)={len(must_fin_acc)}(direct={must_fin_acc_direct}), acc={len(must_1)}, web={len(must_2)}, sql/db={len(must_3)}, market={len(must_4)}")
    print(f"  KHÔNG ĐƯỢC CÓ        : prog-sport={len(forbid_1)}, eng-prog={len(forbid_2)}, graphic-sw={len(forbid_3)}")
    print(f"  5 cặp sai lần 1      : còn sót = {sum(1 for b in bad_pair_checks if b['in_final'])}/5")
    for b in bad_pair_checks:
        print(f"    - {b['key']}: {b['status']}")
    print("\n  Độ phủ CLO (v1 | v2 lần trước | v2 lần này):")
    for cr in coverage_rows:
        print(f"    {cr['role_id']:18s}: {cr['v1']:5s} | {cr['v2_prev']:11s} | {cr['total_hit']:2d}/{cr['total_req']} ({cr['direct']}+{cr['equiv_only']})")
    print(f"\n  Báo cáo đầy đủ: {OUT_REPORT}")


if __name__ == "__main__":
    main()
