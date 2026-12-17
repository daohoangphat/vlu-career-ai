# -*- coding: utf-8 -*-
"""
Dịch toàn bộ mô tả kỹ năng (skill.description) của Khung năng lực chuẩn quốc tế
(ESCO, O*NET 31.0, IS2020) từ tiếng Anh sang tiếng Việt chuẩn chuyên ngành,
giữ nguyên bản gốc tiếng Anh ở trường `descriptionEn` để đối chiếu.

Lưu cache vĩnh viễn tại: ai_service/khung/cache/dich_mota_vi.json
Đồng bộ vào:
  - database/vlu_career_db.json
  - src/data/csv/skills_taxonomy.csv
  - src/data/csv/rag_chunks.csv
"""
import csv
import json
import re
import sys
import threading
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
DB_PATH = ROOT / "database" / "vlu_career_db.json"
SECRET_PATH = ROOT / "database" / "secret.local.json"
CACHE_PATH = ROOT / "ai_service" / "khung" / "cache" / "dich_mota_vi.json"
CSV_DIR = ROOT / "src" / "data" / "csv"

sys.path.insert(0, str(ROOT / "ai_service"))
import crawl_market_jobs as cmj  # noqa: E402

VI_DIACRITICS = re.compile(
    r"[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ"
    r"ÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]"
)

MODELS = ["gemini-3.5-flash-lite", "gemini-3-flash-preview"]
BATCH_SIZE = 40
MAX_WORKERS = 3


def load_api_key():
    if SECRET_PATH.exists():
        data = json.loads(SECRET_PATH.read_text(encoding="utf-8"))
        k = str(data.get("geminiApiKey") or "").strip()
        if k:
            return k
    raise RuntimeError("Không tìm thấy geminiApiKey trong database/secret.local.json")


def parse_json_obj(text):
    raw = str(text or "").strip()
    if raw.startswith("```"):
        raw = re.sub(r"^```[a-zA-Z]*\s*", "", raw)
        raw = re.sub(r"\s*```$", "", raw)
    try:
        obj = json.loads(raw)
        if isinstance(obj, dict):
            return obj
    except Exception:
        pass
    m = re.search(r"\{[\s\S]*\}", raw)
    if m:
        try:
            obj = json.loads(m.group(0))
            if isinstance(obj, dict):
                return obj
        except Exception:
            pass
    return None


def translate_batch(batch_items, api_key):
    """batch_items: list of (skill_id, name_vi, desc_en)"""
    lines = []
    for sid, name_vi, desc_en in batch_items:
        lines.append(f'"{sid}": (Tên kỹ năng: {name_vi}) {desc_en}')

    prompt = (
        "Bạn là chuyên gia biên dịch khung năng lực nghề nghiệp quốc tế (ESCO, O*NET, IS2020) cho đại học tại Việt Nam.\n"
        "Hãy dịch phần mô tả tiếng Anh của từng kỹ năng sau sang TIẾNG VIỆT tự nhiên, rõ ràng, dễ hiểu với sinh viên đại học.\n"
        "Quy tắc:\n"
        "1. Giữ nguyên thuật ngữ/từ viết tắt chuyên ngành phổ biến (SQL, API, IDE, Git, CI/CD, ERP, CRM, UI/UX, HTML/CSS, KPI, SEO, CAD, ISO, QA/QC, UML, BPMN, ...).\n"
        "2. Dịch đầy đủ ý nghĩa, ngắn gọn mạch lạc (không thêm lời giải thích ngoài lề, không bỏ sót kỹ năng nào).\n"
        "3. Nếu mô tả có phần 'Knowledge:' / 'Skill:' / 'Attitude:', dịch tự nhiên thành 'Kiến thức:' / 'Kỹ năng:' / 'Thái độ:'.\n"
        "4. Trả về DUY NHẤT 1 JSON object có dạng {\"<skill_id>\": \"<mô tả tiếng Việt>\", ...} với đúng từng khóa đã cho.\n\n"
        "DANH SÁCH CẦN DỊCH:\n" + "\n".join(lines)
    )

    payload = json.dumps({
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": 0.15,
            "maxOutputTokens": 8192,
            "responseMimeType": "application/json",
        },
    }, ensure_ascii=False).encode("utf-8")

    last_err = None
    for attempt in range(3):
        for model in MODELS:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
            req = urllib.request.Request(
                url,
                data=payload,
                headers={"Content-Type": "application/json; charset=utf-8"},
                method="POST",
            )
            try:
                with urllib.request.urlopen(req, timeout=60) as resp:
                    data = json.loads(resp.read().decode("utf-8", errors="ignore"))
                parts = data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
                txt = "".join(p.get("text", "") for p in parts)
                parsed = parse_json_obj(txt)
                if parsed:
                    out = {}
                    for sid, _, _ in batch_items:
                        val = str(parsed.get(sid) or "").strip()
                        if val and VI_DIACRITICS.search(val):
                            out[sid] = val
                    if out:
                        return out
            except urllib.error.HTTPError as e:
                last_err = f"HTTP {e.code} ({model})"
                if e.code == 429:
                    time.sleep(2.0 * (attempt + 1))
                    continue
            except Exception as e:
                last_err = f"{model}: {e}"
        time.sleep(1.5 * (attempt + 1))
    print(f"  [WARN] Batch failed after retries: {last_err}", flush=True)
    return {}


def write_skills_taxonomy_csv(db):
    p = CSV_DIR / "skills_taxonomy.csv"
    with open(p, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(["skill_id", "major_id", "framework", "domain", "name_vi", "name_en", "market_demand_pct", "keywords", "description"])
        for sk in db.get("skills", []):
            sk_major = sk.get("majorId") or "cntt_httt"
            kws = "|".join(sk.get("keywords") or [])
            w.writerow([
                sk.get("id", ""), sk_major, sk.get("framework", ""), sk.get("domain", ""),
                sk.get("nameVi", ""), sk.get("nameEn", ""), sk.get("marketDemandPct", 0),
                kws, sk.get("description", ""),
            ])


def main():
    api_key = load_api_key()
    db = json.loads(DB_PATH.read_text(encoding="utf-8"))
    skills = db.get("skills", [])

    CACHE_PATH.parent.mkdir(parents=True, exist_ok=True)
    cache = {}
    if CACHE_PATH.exists():
        try:
            cache = json.loads(CACHE_PATH.read_text(encoding="utf-8"))
        except Exception:
            cache = {}

    todo = []
    for s in skills:
        sid = s["id"]
        desc = str(s.get("description") or "").strip()
        if not desc:
            continue
        if VI_DIACRITICS.search(desc):
            continue
        if sid in cache and VI_DIACRITICS.search(str(cache[sid])):
            continue
        todo.append((sid, str(s.get("nameVi") or s.get("nameEn") or sid), desc))

    print(f"Total skills: {len(skills)} | Cached VI: {len(cache)} | Need translation: {len(todo)}", flush=True)

    cache_lock = threading.Lock()

    def run_pass(items, batch_sz, label):
        if not items:
            return
        batches = [items[i:i + batch_sz] for i in range(0, len(items), batch_sz)]
        done_batches = 0
        total_batches = len(batches)
        print(f"[{label}] Translating {len(items)} descriptions in {total_batches} batches (workers={MAX_WORKERS})...", flush=True)
        with ThreadPoolExecutor(max_workers=MAX_WORKERS) as ex:
            futs = {ex.submit(translate_batch, b, api_key): idx for idx, b in enumerate(batches, 1)}
            for fut in as_completed(futs):
                res = fut.result() or {}
                done_batches += 1
                with cache_lock:
                    cache.update(res)
                    CACHE_PATH.write_text(json.dumps(cache, ensure_ascii=False, indent=2), encoding="utf-8")
                print(f"  [{label}] {done_batches}/{total_batches} batches done (+{len(res)} translated, cache={len(cache)})", flush=True)

    run_pass(todo, BATCH_SIZE, "Pass 1")

    # Pass 2 cho những mục còn sót (nếu batch nào rơi mất 1-2 khóa)
    missed = [(sid, nv, de) for (sid, nv, de) in todo if sid not in cache]
    if missed:
        run_pass(missed, 20, "Pass 2 retry")

    # Pass 3 nếu vẫn sót
    missed2 = [(sid, nv, de) for (sid, nv, de) in todo if sid not in cache]
    if missed2:
        run_pass(missed2, 10, "Pass 3 retry")

    # Áp dụng bản dịch vào database/vlu_career_db.json (giữ bản gốc ở descriptionEn)
    applied = 0
    still_en = 0
    for s in skills:
        sid = s["id"]
        desc = str(s.get("description") or "").strip()
        if sid in cache and VI_DIACRITICS.search(str(cache[sid])):
            if desc and not VI_DIACRITICS.search(desc) and not s.get("descriptionEn"):
                s["descriptionEn"] = desc
            s["description"] = str(cache[sid]).strip()
            applied += 1
        elif desc and not VI_DIACRITICS.search(desc):
            still_en += 1

    db["_updatedAtTs"] = int(time.time() * 1000)
    db["lastUpdatedAt"] = datetime.now().strftime("%H:%M:%S %d/%m/%Y")
    DB_PATH.write_text(json.dumps(db, ensure_ascii=False, indent=2), encoding="utf-8")

    # Đồng bộ CSV (skills_taxonomy.csv + rag_chunks.csv + các bảng JD)
    write_skills_taxonomy_csv(db)
    cmj.sync_all_csvs(db)

    # Báo E5 reindex chạy nền (không block)
    try:
        req = urllib.request.Request("http://127.0.0.1:8090/reindex?wait=0", method="POST")
        with urllib.request.urlopen(req, timeout=5) as r:
            print("[E5] Background reindex triggered:", r.read().decode("utf-8", errors="ignore"), flush=True)
    except Exception as e:
        print(f"[E5] Reindex trigger note: {e}", flush=True)

    print(f"\nDONE! Applied Vietnamese descriptions: {applied} | Still English: {still_en}", flush=True)


if __name__ == "__main__":
    main()
