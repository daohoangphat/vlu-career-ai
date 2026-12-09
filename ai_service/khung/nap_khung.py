# -*- coding: utf-8 -*-
"""
Phần 2: Nạp khung năng lực THẬT (ESCO + O*NET 31.0 + IS2020) từ D:\\đồ án\\khung-that\\du_lieu
và xuất ra ai_service/khung/out/skills_that.json.

Quy tắc:
  - Giữ nguyên mã gốc (cột `ma`), URI chính thức, tên EN gốc, mô tả gốc. KHÔNG bịa mã/URI/số liệu.
  - Bao gồm MỌI kỹ năng đang được ít nhất 1 nghề dùng (ESCO + O*NET) cộng toàn bộ IS2020 (ngành cntt_httt).
  - majorId: ngành của nghề dùng kỹ năng đó; nếu được >= 2 ngành dùng thì đặt 'ALL'.
  - nameVi: dịch bằng Google Gemini theo lô 40 tên/lần (đọc khóa từ database/secret.local.json),
    cache vào ai_service/khung/cache/dich_vi.json. Hết lượt Gemini thì để trống (""), không bịa.

Chạy:
  D:\\demo-e5\\.venv\\Scripts\\python.exe ai_service/khung/nap_khung.py
  (Thêm --khong-dich nếu chỉ muốn dựng lại skills_that.json từ cache đã dịch sẵn.)
"""
import argparse
import csv
import json
import re
import sys
import time
from collections import Counter, defaultdict
from pathlib import Path

import requests

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

KHUNG_DIR = Path(__file__).resolve().parent
AI_DIR = KHUNG_DIR.parent
ROOT = AI_DIR.parent

DEFAULT_SRC = Path(r"D:\đồ án\khung-that")
SECRET_FILE = ROOT / "database" / "secret.local.json"
CACHE_FILE = KHUNG_DIR / "cache" / "dich_vi.json"
OUT_FILE = KHUNG_DIR / "out" / "skills_that.json"

BATCH_SIZE = 40
GEMINI_MODELS = [
    "gemini-3-flash-preview",
    "gemini-3.8-flash",
    "gemini-3.5-flash",
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
    "gemini-flash-latest",
]


def doc_csv(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def doc_khoa_gemini():
    if not SECRET_FILE.exists():
        return ""
    try:
        obj = json.loads(SECRET_FILE.read_text(encoding="utf-8"))
        return str(obj.get("geminiApiKey") or "").strip()
    except Exception:  # noqa: BLE001
        return ""


def parse_json_obj(raw_text):
    txt = str(raw_text or "").strip()
    if not txt:
        return None
    cleaned = re.sub(r"^```(?:json)?\s*", "", txt, flags=re.I)
    cleaned = re.sub(r"\s*```$", "", cleaned).strip()
    try:
        obj = json.loads(cleaned)
        if isinstance(obj, dict):
            return obj
    except Exception:  # noqa: BLE001
        pass
    s, e = cleaned.find("{"), cleaned.rfind("}")
    if s != -1 and e > s:
        try:
            obj = json.loads(cleaned[s:e + 1])
            if isinstance(obj, dict):
                return obj
        except Exception:  # noqa: BLE001
            pass
    return None


class GeminiTranslator:
    """Dịch tên kỹ năng EN -> VI theo lô 40 tên, hỗ trợ khóa AQ. và AIza, nhớ model hết lượt."""

    def __init__(self, api_key):
        self.api_key = api_key
        self.session = requests.Session()
        self.exhausted_models = set()
        self.working_model = None
        self.working_ep = 0
        self.endpoints = [
            lambda m: f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent?key={self.api_key}",
        ]
        if self.api_key.startswith("AQ."):
            self.endpoints.append(
                lambda m: f"https://aiplatform.googleapis.com/v1/publishers/google/models/{m}:generateContent?key={self.api_key}"
            )
        self.last_call = 0.0

    def translate_batch(self, pairs):
        """pairs: list[(id, nameEn)] -> dict[id, nameVi] hoặc None nếu tất cả model hết lượt."""
        prompt_items = json.dumps({k: v for k, v in pairs}, ensure_ascii=False, indent=2)
        prompt = (
            "Bạn là chuyên gia dịch thuật thuật ngữ giáo dục đại học và nhân sự (ESCO, O*NET, IS2020).\n"
            "Hãy dịch ngắn gọn, tự nhiên, chính xác sang tiếng Việt các tên kỹ năng/kiến thức/năng lực tiếng Anh dưới đây.\n"
            "QUY TẮC:\n"
            "1. Giữ nguyên thuật ngữ chuyên ngành phổ biến (như SQL, Python, REST API, Agile, CRM, ERP, UX/UI, SEO, HTML/CSS...) khi phù hợp.\n"
            "2. Mỗi tên dịch ngắn gọn (3–15 từ), không thêm giải thích hay ký hiệu thừa.\n"
            "3. Trả về DUY NHẤT một JSON object thuần có đúng các khóa (id) đã cho và giá trị là tên tiếng Việt.\n\n"
            f"DỮ LIỆU CẦN DỊCH:\n{prompt_items}"
        )
        body = {
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": 0.1,
                "maxOutputTokens": 8192,
                "responseMimeType": "application/json",
            },
        }

        order = []
        if self.working_model and self.working_model not in self.exhausted_models:
            order.append(self.working_model)
        for m in GEMINI_MODELS:
            if m not in self.exhausted_models and m not in order:
                order.append(m)

        if not order:
            return None

        ep_indices = list(range(len(self.endpoints)))
        if self.working_ep in ep_indices:
            ep_indices.remove(self.working_ep)
            ep_indices.insert(0, self.working_ep)

        for model in order:
            # Nghỉ tối thiểu 1.2s giữa các lần gọi để hạn chế 429 RPM
            wait = 1.2 - (time.time() - self.last_call)
            if wait > 0:
                time.sleep(wait)

            for ep_idx in ep_indices:
                url = self.endpoints[ep_idx](model)
                try:
                    self.last_call = time.time()
                    r = self.session.post(url, json=body, timeout=60)
                except requests.RequestException as e:
                    print(f"   [Gemini] {model} lỗi mạng: {e}", flush=True)
                    continue

                if r.status_code == 200:
                    data = r.json()
                    parts = (
                        data.get("candidates", [{}])[0]
                        .get("content", {})
                        .get("parts", [])
                    )
                    text = "".join(p.get("text", "") for p in parts)
                    parsed = parse_json_obj(text)
                    if parsed:
                        self.working_model = model
                        self.working_ep = ep_idx
                        return {k: str(v).strip() for k, v in parsed.items() if str(v or "").strip()}
                    print(f"   [Gemini] {model} trả JSON không hợp lệ, thử model khác...", flush=True)
                    break

                err_txt = ""
                try:
                    err_obj = r.json().get("error", {})
                    err_txt = f"{err_obj.get('status', '')} {err_obj.get('message', '')}"
                except Exception:  # noqa: BLE001
                    err_txt = r.text[:200]

                if r.status_code == 429 or "RESOURCE_EXHAUSTED" in err_txt.upper():
                    print(f"   [Gemini] {model} hết lượt (429/RESOURCE_EXHAUSTED) -> bỏ qua trong phiên.", flush=True)
                    self.exhausted_models.add(model)
                    if self.working_model == model:
                        self.working_model = None
                    break
                if r.status_code == 404:
                    print(f"   [Gemini] {model} không khả dụng (404), chuyển model kế tiếp.", flush=True)
                    self.exhausted_models.add(model)
                    break
                if r.status_code in (400, 401, 403) and "API_KEY_INVALID" in err_txt.upper():
                    print(f"   [Gemini] Khóa API không hợp lệ ở endpoint {ep_idx}: {err_txt[:120]}", flush=True)
                    continue
                print(f"   [Gemini] {model} HTTP {r.status_code}: {err_txt[:140]}", flush=True)

        return None


def main():
    ap = argparse.ArgumentParser(description="Nạp khung năng lực thật (ESCO/O*NET/IS2020) -> skills_that.json")
    ap.add_argument("--src", default=str(DEFAULT_SRC), help="Thư mục gốc D:\\đồ án\\khung-that")
    ap.add_argument("--khong-dich", action="store_true", help="Không gọi Gemini, chỉ dùng cache dich_vi.json hiện có")
    args = ap.parse_args()

    src = Path(args.src)
    dl = src / "du_lieu"
    nghe_chuan = {
        k: v for k, v in json.loads((src / "scripts" / "nghe_chuan.json").read_text(encoding="utf-8")).items()
        if not k.startswith("_")
    }
    role_to_major = {rid: v["major"] for rid, v in nghe_chuan.items()}

    # 1. Xác định các kỹ năng đang được ít nhất 1 nghề dùng và tập ngành sử dụng chúng
    esco_majors = defaultdict(set)
    for r in doc_csv(dl / "esco_nghe_kynang.csv"):
        mid = role_to_major.get(r["role_id"])
        if mid:
            esco_majors[r["ma_ky_nang"].strip()].add(mid)
    # Bổ sung ngành cntt_httt nếu kỹ năng xuất hiện trong dữ liệu JD/CLO HTTT
    for fn in ("jd_prevalence_HTTT.csv", "clo_ksa_HTTT.csv"):
        for r in doc_csv(dl / fn):
            mk = r.get("ma_ksa", "").strip()
            if mk.startswith("ESCO_"):
                esco_majors[mk].add("cntt_httt")

    onet_majors = defaultdict(set)
    for r in doc_csv(dl / "onet_nghe_ksa.csv"):
        mid = role_to_major.get(r["role_id"])
        if mid:
            onet_majors[r["ma_ksa"].strip()].add(mid)

    def resolve_major(major_set, default="cntt_httt"):
        if not major_set:
            return default
        if len(major_set) == 1:
            return next(iter(major_set))
        return "ALL"

    # 2. Đọc danh mục kỹ năng thật từ 3 khung
    skills = []
    seen = set()

    # 2a. ESCO (chỉ lấy các kỹ năng được >= 1 nghề sử dụng)
    for r in doc_csv(dl / "esco_skills.csv"):
        sid = r["ma"].strip()
        if not sid or sid in seen or sid not in esco_majors:
            continue
        seen.add(sid)
        skills.append({
            "id": sid,
            "framework": "ESCO",
            "type": (r.get("loai") or "S").strip(),
            "uri": (r.get("uri") or "").strip(),
            "nameEn": (r.get("ten_en") or "").strip(),
            "description": (r.get("mo_ta_en") or "").strip(),
            "nameVi": "",
            "nameViSource": "",
            "majorId": resolve_major(esco_majors[sid]),
            "groupId": "",
        })

    # 2b. O*NET 31.0 (chỉ lấy các KSA được >= 1 nghề sử dụng)
    for r in doc_csv(dl / "onet_ksa.csv"):
        sid = r["ma"].strip()
        if not sid or sid in seen or sid not in onet_majors:
            continue
        seen.add(sid)
        skills.append({
            "id": sid,
            "framework": "ONET",
            "type": (r.get("loai") or "S").strip(),
            "uri": (r.get("uri") or "").strip(),
            "nameEn": (r.get("ten_en") or "").strip(),
            "description": (r.get("mo_ta_en") or "").strip(),
            "nameVi": "",
            "nameViSource": "",
            "majorId": resolve_major(onet_majors[sid], default="ALL"),
            "groupId": "",
        })

    # 2c. IS2020 (toàn bộ 189 năng lực cho ngành cntt_httt; không bịa URI vì nguồn không có URI)
    for r in doc_csv(dl / "is2020_competencies.csv"):
        sid = r["ma"].strip()
        if not sid or sid in seen:
            continue
        seen.add(sid)
        skills.append({
            "id": sid,
            "framework": "IS2020",
            "type": (r.get("loai") or "S").strip(),
            "uri": (r.get("uri") or "").strip(),
            "nameEn": (r.get("ten_en") or "").strip(),
            "description": (r.get("mo_ta_en") or "").strip(),
            "nameVi": "",
            "nameViSource": "",
            "majorId": "cntt_httt",
            "groupId": "",
        })

    # 3. Dịch nameVi bằng Gemini theo lô 40 tên/lần, lưu đệm vào ai_service/khung/cache/dich_vi.json
    CACHE_FILE.parent.mkdir(parents=True, exist_ok=True)
    cache = json.loads(CACHE_FILE.read_text(encoding="utf-8")) if CACHE_FILE.exists() else {}

    need_translate = [(s["id"], s["nameEn"]) for s in skills if s["id"] not in cache and s["nameEn"]]
    print(f"Tổng kỹ năng thật: {len(skills)} | Đã có trong cache dịch: {len(skills) - len(need_translate)} | Cần dịch: {len(need_translate)}", flush=True)

    if need_translate and not args.khong_dich:
        api_key = doc_khoa_gemini()
        if not api_key:
            print("[Cảnh báo] Không tìm thấy khóa Gemini trong database/secret.local.json -> giữ nameVi trống.", flush=True)
        else:
            translator = GeminiTranslator(api_key)
            total_batches = (len(need_translate) + BATCH_SIZE - 1) // BATCH_SIZE
            for b_idx in range(0, len(need_translate), BATCH_SIZE):
                batch = need_translate[b_idx:b_idx + BATCH_SIZE]
                b_num = b_idx // BATCH_SIZE + 1
                print(f"  Đang dịch lô {b_num}/{total_batches} ({len(batch)} tên)...", flush=True)
                res = translator.translate_batch(batch)
                if res is None:
                    print(f"  [Dừng dịch] Hết lượt Gemini ở lô {b_num}/{total_batches}. Các kỹ năng còn lại giữ nameVi trống.", flush=True)
                    break
                matched = 0
                for sid, _ in batch:
                    if sid in res and res[sid]:
                        cache[sid] = res[sid]
                        matched += 1
                CACHE_FILE.write_text(json.dumps(cache, ensure_ascii=False, indent=2), encoding="utf-8")
                print(f"    -> Đã dịch {matched}/{len(batch)} tên (model: {translator.working_model}, tổng cache: {len(cache)})", flush=True)

    # Gán nameVi & nameViSource từ cache (chưa dịch thì để trống, không bịa)
    translated_count = 0
    for s in skills:
        vi = str(cache.get(s["id"]) or "").strip()
        if vi:
            s["nameVi"] = vi
            s["nameViSource"] = "gemini_dich"
            translated_count += 1
        else:
            s["nameVi"] = ""
            s["nameViSource"] = ""

    OUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    OUT_FILE.write_text(json.dumps(skills, ensure_ascii=False, indent=2), encoding="utf-8")

    # 4. In thống kê theo khung và theo ngành
    by_fw = Counter(s["framework"] for s in skills)
    by_major = Counter(s["majorId"] for s in skills)
    by_type = Counter(s["type"] for s in skills)

    print("\n" + "=" * 68)
    print("  THỐNG KÊ KHUNG NĂNG LỰC THẬT (PHẦN 2)")
    print("=" * 68)
    print(f"  Tổng số kỹ năng thật   : {len(skills)}")
    print(f"  Đã dịch nameVi (Gemini): {translated_count} | Chưa dịch (để trống): {len(skills) - translated_count}")
    print("\n  Theo khung chuẩn:")
    for k, v in sorted(by_fw.items()):
        print(f"    - {k:10s}: {v}")
    print("\n  Theo loại (K/S/A):")
    for k, v in sorted(by_type.items()):
        print(f"    - {k:10s}: {v}")
    print("\n  Theo ngành (majorId):")
    for k, v in sorted(by_major.items(), key=lambda x: (-x[1], x[0])):
        print(f"    - {k:14s}: {v}")
    print(f"\n  File đầu ra: {OUT_FILE}")
    print(f"  Cache dịch : {CACHE_FILE}")


if __name__ == "__main__":
    main()
