# -*- coding: utf-8 -*-
"""
Bước 2a: Ánh xạ lại 397 JD ngành HTTT (D:\\đồ án\\khung-that\\du_lieu\\jd_HTTT.jsonl)
theo từng câu yêu cầu bằng e5 + Gemini kiểm định.

Quy trình:
  1. Tách `yeu_cau` và `mo_ta` (bỏ `quyen_loi`) thành từng dòng / gạch đầu dòng;
     bỏ câu lương, phúc lợi, địa điểm, tiêu đề mục, câu chỉ có số năm kinh nghiệm.
  2. Mã hóa từng câu phía truy vấn qua POST /embed với chỉ dẫn:
     "Given a job requirement sentence, retrieve the skill, knowledge or competence it requires"
     (cache vector vào ai_service/khung/cache/jd_sent_vectors.npz để chạy lại không tốn thời gian).
  3. So với 1.131 vector passage trong ai_service/cache/skill_vectors.npz; mỗi câu giữ tối đa 3 kỹ năng cos >= 0.86.
  4. Dùng Gemini kiểm tra toàn bộ cặp (câu, kỹ năng) theo lô 45 cặp/lần:
     hỏi có thực sự yêu cầu kỹ năng này không (có/không) + mức yêu cầu 1–3.
     Cache vào ai_service/khung/cache/kiem_tra_jd_v2.json.
     Nếu hết quota: chỉ giữ cặp chưa kiểm tra có cos >= 0.90, ghi trạng thái `chua_kiem_tra`.
  5. Gộp thêm các ánh xạ `cho_duyet` cũ từ jd_ksa_HTTT.csv (không xóa).
  6. Xuất:
     - ai_service/khung/out/jd_ksa_v2.csv
     - ai_service/khung/out/thong_ke_jd_v2.json

Chạy (khi service e5 đang bật ở cổng 8090):
  D:\\demo-e5\\.venv\\Scripts\\python.exe ai_service/khung/anh_xa_jd_v2.py
"""
import csv
import hashlib
import json
import re
import sys
import time
import unicodedata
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
    "QUERY_TASK": "Given a job requirement sentence, retrieve the skill, knowledge or competence it requires",
    "EMBED_BATCH": 64,
    "MIN_SENT_LEN": 12,
    "MAX_SENT_LEN": 360,
    "COS_CANDIDATE_MIN": 0.86,         # Mỗi câu giữ tối đa 3 kỹ năng có cos >= 0.86
    "MAX_SKILLS_PER_SENT": 3,
    "COS_UNVERIFIED_FALLBACK": 0.90,   # Nếu hết quota Gemini: chỉ giữ cặp chưa kiểm tra có cos >= 0.90
    "DEFAULT_UNVERIFIED_LEVEL": 2,
    "GEMINI_BATCH_SIZE": 45,           # 40–50 cặp mỗi lần gọi Gemini
    "GEMINI_TIMEOUT_SEC": 60,
    "GEMINI_MIN_INTERVAL_SEC": 1.0,
    "GEMINI_MODELS": [
        "gemini-3.5-flash-lite",
        "gemini-3-flash-preview",
        "gemini-3.8-flash",
        "gemini-3.5-flash",
        "gemini-3.1-flash-lite",
        "gemini-flash-latest",
    ],
}

KHUNG_DIR = Path(__file__).resolve().parent
AI_DIR = KHUNG_DIR.parent
ROOT = AI_DIR.parent
SRC = Path(r"D:\đồ án\khung-that")
DL = SRC / "du_lieu"
SECRET_PATH = ROOT / "database" / "secret.local.json"
SKILL_NPZ_PATH = AI_DIR / "cache" / "skill_vectors.npz"
SKILLS_THAT_PATH = KHUNG_DIR / "out" / "skills_that.json"

SENT_VEC_CACHE = KHUNG_DIR / "cache" / "jd_sent_vectors.npz"
GEMINI_CACHE = KHUNG_DIR / "cache" / "kiem_tra_jd_v2.json"
OUT_CSV = KHUNG_DIR / "out" / "jd_ksa_v2.csv"
OUT_STATS = KHUNG_DIR / "out" / "thong_ke_jd_v2.json"

# Regex lọc các câu không phải yêu cầu năng lực (lương, phúc lợi, địa điểm, tiêu đề mục, chỉ số năm kinh nghiệm)
NOISE_RE = re.compile(
    r"(mức lương|lương\s*:|lương\s+thưởng|thu nhập|thưởng\s+tháng|salary|triệu\s*vn[dđ]|\d+\s*[-–]\s*\d+\s*tr\b|"
    r"phúc lợi|bảo hiểm|bhxh|bhyt|nghỉ phép|team\s*building|du lịch|khám sức khỏe|benefit|annual leave|allowance|"
    r"laptop\s+được\s+cấp|gửi xe|ăn trưa|đồng phục|review lương|thưởng tết|13th\s*month|"
    r"địa điểm làm việc|địa chỉ\s*:|thời gian làm việc|thứ\s*2\s*[-–]\s*thứ|giờ hành chính|working\s*(time|hour|location)|work\s*location|"
    r"hồ sơ ứng tuyển|cách thức ứng tuyển|nộp hồ sơ|liên hệ\s*:|email\s*:|hotline|apply\s+now|phỏng vấn\s+\d+\s+vòng)",
    re.I,
)
ONLY_EXP_RE = re.compile(
    r"^(?:có\s+)?(?:tối thiểu\s+|ít nhất\s+|từ\s+|trên\s+|khoảng\s+|yêu cầu\s+|at least\s+|minimum\s+)?"
    r"\d+\s*(?:\+|[-–]\s*\d+)?\s*(?:năm|tháng|years?|months?)\s*"
    r"(?:kinh nghiệm|exp(?:erience)?)(?:\s+(?:làm việc|tương đương|ở vị trí tương đương|trở lên|in (?:a )?similar roles?|relevant|work(?:ing)?))?[\s.,;:!]*$",
    re.I,
)
HEADER_RE = re.compile(
    r"^(yêu cầu(?: ứng viên| công việc| chung| chuyên môn| kỹ năng)?|mô tả công việc|quyền lợi|"
    r"job description|requirements?|qualifications?|responsibilities|nice to have|must have|benefits?|what you'?ll do|who you are)[\s:：-]*$",
    re.I,
)


def nfc(s):
    return unicodedata.normalize("NFC", str(s or "")).strip()


def bam(s):
    return hashlib.sha1(s.encode("utf-8")).hexdigest()[:16]


def tach_cau_jd(jd_obj):
    """Tách yeu_cau và mo_ta (bỏ quyen_loi) thành các câu yêu cầu năng lực sạch."""
    raw_lines = []
    for fld in ("yeu_cau", "mo_ta"):
        txt = nfc(jd_obj.get(fld))
        if not txt:
            continue
        for line in re.split(r"[\r\n]+|[•●▪◦]", txt):
            s = re.sub(r"^[\s\-+*–—·▪●•►✓✔\d.)]+", "", line).strip()
            if not s:
                continue
            # Nếu 1 đoạn viết liền quá dài (> MAX_SENT_LEN) thì tách thêm theo dấu chấm câu / chấm phẩy
            if len(s) > PARAMS["MAX_SENT_LEN"]:
                subs = re.split(r"(?<=[.;!?])\s+", s)
                raw_lines.extend(x.strip() for x in subs if x.strip())
            else:
                raw_lines.append(s)

    kept = []
    seen = set()
    for s in raw_lines:
        s = re.sub(r"\s+", " ", s).strip()
        if len(s) < PARAMS["MIN_SENT_LEN"]:
            continue
        if len(s) > PARAMS["MAX_SENT_LEN"]:
            s = s[:PARAMS["MAX_SENT_LEN"]].rsplit(" ", 1)[0].strip()
        if HEADER_RE.match(s) or NOISE_RE.search(s) or ONLY_EXP_RE.match(s):
            continue
        if s not in seen:
            seen.add(s)
            kept.append(s)
    return kept


def ma_hoa_cau_co_cache(unique_sents):
    """Mã hóa câu truy vấn bằng POST /embed (dùng lại cache jd_sent_vectors.npz theo mã băm)."""
    SENT_VEC_CACHE.parent.mkdir(parents=True, exist_ok=True)
    cache_map = {}
    if SENT_VEC_CACHE.exists():
        try:
            d = np.load(SENT_VEC_CACHE, allow_pickle=False)
            if str(d.get("task", "")) == PARAMS["QUERY_TASK"]:
                cache_map = {h: v for h, v in zip(d["hashes"].tolist(), d["vectors"].astype(np.float32))}
        except Exception:  # noqa: BLE001
            cache_map = {}

    need = [(bam(s), s) for s in unique_sents if bam(s) not in cache_map]
    print(f"[e5] Câu duy nhất: {len(unique_sents)} | Đã có trong cache: {len(unique_sents) - len(need)} | Cần encode: {len(need)}", flush=True)

    bs = PARAMS["EMBED_BATCH"]
    for i in range(0, len(need), bs):
        lo = need[i:i + bs]
        r = requests.post(
            f"{PARAMS['E5_URL']}/embed",
            json={"texts": [t for _, t in lo], "kind": "query", "task": PARAMS["QUERY_TASK"]},
            timeout=180,
        )
        r.raise_for_status()
        vecs = r.json()["vectors"]
        for (h, _), v in zip(lo, vecs):
            cache_map[h] = np.array(v, dtype=np.float32)
        if (i // bs) % 5 == 0 or i + bs >= len(need):
            print(f"  [embed câu JD] {min(i + bs, len(need))}/{len(need)}", flush=True)

    if need:
        all_h = list(cache_map.keys())
        all_v = np.stack([cache_map[h] for h in all_h]).astype(np.float32)
        np.savez_compressed(
            SENT_VEC_CACHE,
            task=np.array(PARAMS["QUERY_TASK"]),
            hashes=np.array(all_h, dtype=str),
            vectors=all_v,
        )
    return cache_map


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


class GeminiJdVerifier:
    """Kiểm định lô 45 cặp (câu JD, kỹ năng) bằng Gemini. Không in khóa API."""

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
        lines = []
        for idx, it in enumerate(batch_items, 1):
            lines.append(
                f"{idx}. key=\"{it['key']}\" | Câu JD: \"{it['sent']}\" "
                f"--> Kỹ năng: [{it['skillId']}] {it['skillEn']} ({it['skillVi']})"
            )

        prompt = (
            "Bạn là chuyên gia phân tích tin tuyển dụng CNTT (ESCO, O*NET, IS2020).\n"
            "Với mỗi cặp (Câu JD, Kỹ năng) dưới đây, hãy trả lời nghiêm khắc:\n"
            "1. Câu JD này có THỰC SỰ YÊU CẦU kỹ năng/kiến thức này không? (\"co\" hoặc \"khong\").\n"
            "   Chỉ trả lời \"co\" khi câu JD nêu rõ hoặc hàm ý trực tiếp yêu cầu kỹ năng đó; liên quan mơ hồ/chung chung hoặc khác lĩnh vực thì trả lời \"khong\".\n"
            "2. \"muc_do\": nếu \"co\", chọn mức yêu cầu nguyên 1–3 (1 = cơ bản/làm quen, 2 = vận dụng thực tế/fresher-junior, 3 = thành thạo/chuyên sâu); nếu \"khong\" đặt 0.\n"
            "Trả về DUY NHẤT một JSON array thuần theo mẫu:\n"
            "[{\"key\":\"...\",\"yeu_cau\":\"co\",\"muc_do\":2}]\n\n"
            "DANH SÁCH CẶP:\n" + "\n".join(lines)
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
            wait = PARAMS["GEMINI_MIN_INTERVAL_SEC"] - (time.time() - self.last_call)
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
                        yc = str(item.get("yeu_cau") or "").strip().lower()
                        ok = yc in ("co", "có", "yes", "true", "1")
                        try:
                            lvl = max(1, min(3, int(round(float(item.get("muc_do") or 2)))))
                        except Exception:  # noqa: BLE001
                            lvl = 2
                        out[k] = {"ok": ok, "muc_do": lvl if ok else 0, "model": model}
                    return out
                print(f"   [Gemini] {model} trả JSON không hợp lệ, thử model khác...", flush=True)
                continue

            err_txt = ""
            try:
                eo = r.json().get("error", {})
                err_txt = f"{eo.get('status', '')} {eo.get('message', '')}"
            except Exception:  # noqa: BLE001
                err_txt = r.text[:140]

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
    nghe_chuan = {
        k: v for k, v in json.loads((SRC / "scripts" / "nghe_chuan.json").read_text(encoding="utf-8")).items()
        if not k.startswith("_")
    }
    nhom_to_role = {v["nhom_nghe_jd"]: rid for rid, v in nghe_chuan.items() if v.get("nhom_nghe_jd")}

    skills_list = json.loads(SKILLS_THAT_PATH.read_text(encoding="utf-8"))
    skills_by_id = {s["id"]: s for s in skills_list}

    # Nạp 1.131 vector passage kỹ năng từ skill_vectors.npz
    npz = np.load(SKILL_NPZ_PATH, allow_pickle=False)
    sk_ids = npz["ids"].tolist()
    sk_mat = npz["vectors"].astype(np.float32)

    # 1. Đọc 397 JD từ jd_HTTT.jsonl & tách câu
    jds = [json.loads(line) for line in (DL / "jd_HTTT.jsonl").read_text(encoding="utf-8").splitlines() if line.strip()]
    jd_sents = []         # list[(jd_obj, role_id, sent_text, sent_hash)]
    unique_sents_map = {} # hash -> text
    jds_by_role = Counter()
    for jd in jds:
        rid = nhom_to_role.get(jd.get("nhom_nghe", ""))
        if not rid:
            continue
        jds_by_role[rid] += 1
        sents = tach_cau_jd(jd)
        for s in sents:
            h = bam(s)
            unique_sents_map[h] = s
            jd_sents.append((jd, rid, s, h))

    unique_sents = list(unique_sents_map.values())
    print(f"[Bước 2a] Đã tách {len(jd_sents)} câu từ {len(jds)} JD ({len(unique_sents)} câu duy nhất).", flush=True)

    # 2. Mã hóa câu duy nhất bằng e5 (có cache)
    sent_vec_map = ma_hoa_cau_co_cache(unique_sents)

    # 3. Với mỗi câu duy nhất, tìm tối đa 3 kỹ năng có cos >= 0.86
    u_hashes = list(unique_sents_map.keys())
    u_mat = np.stack([sent_vec_map[h] for h in u_hashes]).astype(np.float32)
    sim = u_mat @ sk_mat.T  # (|unique_sents| x 1131)

    sent_top_skills = {}  # sent_hash -> list[(skill_id, cos)]
    unique_pair_items = {}  # key="hash::skillId" -> {key, sent, skillId, skillEn, skillVi, cos}
    total_cand_occurrences = 0

    for ui, h in enumerate(u_hashes):
        row = sim[ui]
        idx_cand = np.where(row >= PARAMS["COS_CANDIDATE_MIN"])[0].tolist()
        if not idx_cand:
            continue
        idx_cand.sort(key=lambda si: float(row[si]), reverse=True)
        top = []
        for si in idx_cand[:PARAMS["MAX_SKILLS_PER_SENT"]]:
            sid = sk_ids[si]
            if sid not in skills_by_id:
                continue
            cos_val = round(float(row[si]), 4)
            top.append((sid, cos_val))
            pk = f"{h}::{sid}"
            if pk not in unique_pair_items:
                sk = skills_by_id[sid]
                unique_pair_items[pk] = {
                    "key": pk,
                    "sent": unique_sents_map[h],
                    "skillId": sid,
                    "skillEn": sk.get("nameEn") or "",
                    "skillVi": sk.get("nameVi") or "",
                    "cos": cos_val,
                }
        if top:
            sent_top_skills[h] = top

    for _, _, _, h in jd_sents:
        total_cand_occurrences += len(sent_top_skills.get(h, []))

    print(f"[Bước 2a] Cặp ứng viên (cos >= {PARAMS['COS_CANDIDATE_MIN']}): {total_cand_occurrences} lượt "
          f"({len(unique_pair_items)} cặp câu-kỹ năng duy nhất cần kiểm định).", flush=True)

    # 4. Kiểm tra bằng Gemini cho TẤT CẢ các cặp duy nhất (có cache kiem_tra_jd_v2.json)
    GEMINI_CACHE.parent.mkdir(parents=True, exist_ok=True)
    gcache = json.loads(GEMINI_CACHE.read_text(encoding="utf-8")) if GEMINI_CACHE.exists() else {}

    need_verify = [it for k, it in unique_pair_items.items() if k not in gcache]
    # Ưu tiên kiểm định các cặp có cosine cao hơn trước (nếu hết quota giữa chừng vẫn giữ chất lượng tốt nhất)
    need_verify.sort(key=lambda x: x["cos"], reverse=True)
    print(f"[Gemini JD] Đã có trong cache: {len(unique_pair_items) - len(need_verify)} | Cần gọi Gemini: {len(need_verify)}", flush=True)

    gemini_quota_stopped = False
    if need_verify:
        verifier = GeminiJdVerifier()
        if not verifier.available():
            print("[Cảnh báo] Không có khóa Gemini -> chỉ giữ cặp chưa kiểm tra có cos >= 0.90.", flush=True)
            gemini_quota_stopped = True
        else:
            bs = PARAMS["GEMINI_BATCH_SIZE"]
            total_b = (len(need_verify) + bs - 1) // bs
            for bi in range(0, len(need_verify), bs):
                batch = need_verify[bi:bi + bs]
                b_num = bi // bs + 1
                if b_num == 1 or b_num % 5 == 0 or b_num == total_b:
                    print(f"  [Gemini JD] Lô {b_num}/{total_b} ({len(batch)} cặp)...", flush=True)
                res = verifier.verify_batch(batch)
                if res is None:
                    print(f"  [Gemini JD] Hết quota/lỗi ở lô {b_num}/{total_b} -> các cặp còn lại chỉ giữ nếu cos >= {PARAMS['COS_UNVERIFIED_FALLBACK']}.", flush=True)
                    gemini_quota_stopped = True
                    break
                for it in batch:
                    if it["key"] in res:
                        gcache[it["key"]] = res[it["key"]]
                GEMINI_CACHE.write_text(json.dumps(gcache, ensure_ascii=False, indent=2), encoding="utf-8")

    # 5. Xuất kết quả các cặp đạt (từ bước tách câu) + đếm thống kê chính xác
    out_rows = []
    cnt_gemini_kept = 0
    cnt_gemini_rejected = 0
    cnt_unverified_kept = 0
    cnt_unverified_dropped = 0
    seen_jd_skill_sent = set()

    for jd, rid, sent, h in jd_sents:
        for sid, cos_val in sent_top_skills.get(h, []):
            pk = f"{h}::{sid}"
            ver = gcache.get(pk)
            if ver is not None:
                if ver.get("ok"):
                    cnt_gemini_kept += 1
                    st = "cho_duyet"
                    lvl = ver.get("muc_do") or 2
                    src_model = f"e5+{ver.get('model', 'gemini')}"
                else:
                    cnt_gemini_rejected += 1
                    continue
            else:
                if cos_val >= PARAMS["COS_UNVERIFIED_FALLBACK"]:
                    cnt_unverified_kept += 1
                    st = "chua_kiem_tra"
                    lvl = PARAMS["DEFAULT_UNVERIFIED_LEVEL"]
                    src_model = "e5_cau_chua_kiem"
                else:
                    cnt_unverified_dropped += 1
                    continue

            dedup_key = (jd["id"], sid, h)
            if dedup_key in seen_jd_skill_sent:
                continue
            seen_jd_skill_sent.add(dedup_key)
            sk = skills_by_id[sid]
            out_rows.append({
                "jd_id": jd["id"],
                "role_id": rid,
                "nhom_nghe": jd.get("nhom_nghe", ""),
                "vi_tri": jd.get("vi_tri", ""),
                "cong_ty": jd.get("cong_ty", ""),
                "ma_ksa": sid,
                "ten_ksa": sk.get("nameEn", ""),
                "muc_yeu_cau": lvl,
                "cos_e5": cos_val,
                "bang_chung": sent,
                "nguon_anh_xa": src_model,
                "trang_thai": st,
            })

    # 6. Gộp thêm các ánh xạ `cho_duyet` cũ (164 dòng đã có Gemini xem) từ jd_ksa_HTTT.csv
    old_cho_duyet_added = 0
    with open(DL / "jd_ksa_HTTT.csv", encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            if r.get("trang_thai", "").strip() not in ("cho_duyet", "da_duyet"):
                continue
            rid = nhom_to_role.get(r.get("nhom_nghe", ""))
            sid = r.get("ma_ksa", "").strip()
            if not rid or sid not in skills_by_id:
                continue
            bc = (r.get("bang_chung") or "").strip()
            dk = (r["jd_id"].strip(), sid, bam(bc))
            if dk in seen_jd_skill_sent:
                continue
            seen_jd_skill_sent.add(dk)
            uv = r.get("ung_vien_e5") or ""
            m_sc = re.search(rf"(?:^|\s){re.escape(sid)}\(([0-9.]+)\)", uv)
            cos_v = round(float(m_sc.group(1)), 4) if m_sc else ""
            try:
                lvl = max(1, min(3, int(round(float(r.get("muc_yeu_cau") or 2)))))
            except ValueError:
                lvl = 2
            old_cho_duyet_added += 1
            out_rows.append({
                "jd_id": r["jd_id"].strip(),
                "role_id": rid,
                "nhom_nghe": r.get("nhom_nghe", ""),
                "vi_tri": r.get("vi_tri", ""),
                "cong_ty": r.get("cong_ty", ""),
                "ma_ksa": sid,
                "ten_ksa": skills_by_id[sid].get("nameEn", ""),
                "muc_yeu_cau": lvl,
                "cos_e5": cos_v,
                "bang_chung": bc,
                "nguon_anh_xa": f"{r.get('nguon_anh_xa', 'e5+gemini')} (cu)",
                "trang_thai": r.get("trang_thai", "cho_duyet").strip(),
            })

    # Ghi ai_service/khung/out/jd_ksa_v2.csv
    OUT_CSV.parent.mkdir(parents=True, exist_ok=True)
    cols = ["jd_id", "role_id", "nhom_nghe", "vi_tri", "cong_ty", "ma_ksa", "ten_ksa",
            "muc_yeu_cau", "cos_e5", "bang_chung", "nguon_anh_xa", "trang_thai"]
    with open(OUT_CSV, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=cols)
        w.writeheader()
        w.writerows(out_rows)

    # Thống kê số JD có ít nhất 1 kỹ năng & Top 10 kỹ năng theo JD% mỗi nghề IT (không đếm trùng JD!)
    jds_with_skill = set()
    role_skill_jds = defaultdict(lambda: defaultdict(set))
    for r in out_rows:
        jds_with_skill.add(r["jd_id"])
        role_skill_jds[r["role_id"]][r["ma_ksa"]].add(r["jd_id"])

    top10_by_role = {}
    for rid, total_jd in jds_by_role.items():
        ranked = sorted(
            [(sid, len(jset), round(len(jset) / total_jd * 100.0, 1)) for sid, jset in role_skill_jds[rid].items()],
            key=lambda x: (-x[1], x[0]),
        )
        top10_by_role[rid] = [
            {"skillId": sid, "nameVi": skills_by_id[sid].get("nameVi", ""), "nameEn": skills_by_id[sid].get("nameEn", ""), "jdHits": hits, "jdTotal": total_jd, "jdPct": pct}
            for sid, hits, pct in ranked[:10]
        ]

    stats = {
        "params": PARAMS,
        "totalJds": len(jds),
        "jdsByRole": dict(jds_by_role),
        "totalSentencesExtracted": len(jd_sents),
        "uniqueSentences": len(unique_sents),
        "candidateOccurrences": total_cand_occurrences,
        "uniqueCandidatePairs": len(unique_pair_items),
        "geminiKept": cnt_gemini_kept,
        "geminiRejected": cnt_gemini_rejected,
        "unverifiedKeptGe90": cnt_unverified_kept,
        "unverifiedDroppedLt90": cnt_unverified_dropped,
        "geminiQuotaStopped": gemini_quota_stopped,
        "oldChoDuyetMerged": old_cho_duyet_added,
        "totalRowsInJdKsaV2": len(out_rows),
        "jdsWithAtLeastOneSkill": len(jds_with_skill),
        "top10ByRole": top10_by_role,
    }
    OUT_STATS.write_text(json.dumps(stats, ensure_ascii=False, indent=2), encoding="utf-8")

    print("\n" + "=" * 82)
    print("  TÓM TẮT BƯỚC 2A — ÁNH XẠ LẠI 397 JD THEO CÂU")
    print("=" * 82)
    print(f"  Số câu đã tách         : {len(jd_sents)} ({len(unique_sents)} câu duy nhất)")
    print(f"  Cặp ứng viên cos>=0.86 : {total_cand_occurrences} lượt ({len(unique_pair_items)} cặp duy nhất)")
    print(f"  Gemini kiểm định       : giữ {cnt_gemini_kept} | loại {cnt_gemini_rejected} | chưa kiểm (>=0.90 giữ: {cnt_unverified_kept}, <0.90 bỏ: {cnt_unverified_dropped})")
    print(f"  Gộp cho_duyet cũ       : +{old_cho_duyet_added} dòng -> Tổng jd_ksa_v2.csv: {len(out_rows)} dòng")
    print(f"  Số JD có >= 1 kỹ năng  : {len(jds_with_skill)} / {len(jds)}")
    for rid, items in top10_by_role.items():
        top3 = ", ".join(f"{x['skillId']}({x['jdPct']}%)" for x in items[:3])
        print(f"    - {rid:14s} ({jds_by_role[rid]:3d} JD): {top3}")
    print(f"\n  Đầu ra: {OUT_CSV}\n  Thống kê: {OUT_STATS}")


if __name__ == "__main__":
    main()
