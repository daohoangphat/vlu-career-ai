# -*- coding: utf-8 -*-
"""
Service e5 cho VLU CareerAI (FastAPI + uvicorn, cổng 8090).

Nhiệm vụ:
  - Nạp mô hình multilingual-e5 MỘT lần khi khởi động (máy ~8 GB RAM), encode theo lô.
  - Lập chỉ mục vector cho kho mảnh RAG (src/data/csv/rag_chunks.csv) và khung kỹ năng
    (src/data/csv/skills_taxonomy.csv), lưu đệm vào ai_service/cache/*.npz theo mã băm nội dung:
    mảnh nào không đổi thì dùng lại vector cũ, chỉ encode mảnh mới/đổi.
  - Cung cấp API cho web JS: /health, /embed, /search, /reindex, /suggest_clo_skills.

Quy ước mô hình e5-instruct:
  - Phía TRUY VẤN: "Instruct: <mô tả nhiệm vụ>\nQuery: <câu hỏi>"
  - Phía TÀI LIỆU (passage): để nguyên văn, không tiền tố.
  - Luôn normalize_embeddings=True để cosine = tích vô hướng.
  (Nếu đổi sang e5 thường, ví dụ multilingual-e5-small, dùng tiền tố "query: " / "passage: ".)

Chạy: ai_service\\chay_e5.bat  (hoặc: python ai_service/e5_service.py)
"""
import csv
import hashlib
import json
import os
import re
import sys
import threading
import time
import traceback
from contextlib import asynccontextmanager
from pathlib import Path
from typing import List, Optional
import urllib.request
import urllib.error

# ---------------------------------------------------------------- đường dẫn & cấu hình
AI_DIR = Path(__file__).resolve().parent
ROOT = AI_DIR.parent
CSV_DIR = ROOT / "src" / "data" / "csv"
DB_PATH = ROOT / "database" / "vlu_career_db.json"
SECRET_PATH = ROOT / "database" / "secret.local.json"
CACHE_DIR = AI_DIR / "cache"
CHUNK_CACHE = CACHE_DIR / "chunk_vectors.npz"
SKILL_CACHE = CACHE_DIR / "skill_vectors.npz"
EQ_CACHE_PATH = AI_DIR / "khung" / "cache" / "kiem_tra_tuong_duong.json"
EQ_OUT_JSON = AI_DIR / "khung" / "out" / "skill_tuong_duong.json"
EQ_OUT_CSV = AI_DIR / "khung" / "out" / "skill_tuong_duong.csv"

with open(AI_DIR / "config.json", encoding="utf-8") as _f:
    CFG = json.load(_f)

MODEL_NAME = CFG.get("model", "intfloat/multilingual-e5-large-instruct")
PORT = int(CFG.get("port", 8090))
BATCH_SIZE = int(CFG.get("batch_size", 16))
CHI_DAN = CFG.get("chi_dan_e5", {})
EQ_CFG = CFG.get("tuong_duong", {})
IS_INSTRUCT = "instruct" in MODEL_NAME.lower()

# HF_HOME phải được đặt TRƯỚC khi import sentence_transformers.
# Ưu tiên biến môi trường (chay_e5.bat đặt sẵn); nếu chưa có thì dùng ai_service/hf_cache.
os.environ.setdefault("HF_HOME", str(AI_DIR / "hf_cache"))
os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

import numpy as np  # noqa: E402
from fastapi import FastAPI, HTTPException  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402
from pydantic import BaseModel  # noqa: E402


def log(msg):
    print(f"[e5 {time.strftime('%H:%M:%S')}] {msg}", flush=True)


# ---------------------------------------------------------------- mô hình (nạp 1 lần)
_model = None
_model_lock = threading.Lock()      # tuần tự hóa encode để không tràn RAM khi nhiều request cùng lúc
_status = {"phase": "starting", "error": None}


def load_model():
    global _model
    import torch
    from sentence_transformers import SentenceTransformer

    log(f"Đang nạp mô hình {MODEL_NAME} (HF_HOME={os.environ.get('HF_HOME')}) ...")
    t0 = time.time()
    # float16 trên CPU rất chậm -> ép float32 khi không có GPU
    kw = {} if torch.cuda.is_available() else {"model_kwargs": {"dtype": torch.float32}}
    try:
        # Ưu tiên dùng bản đã có trong cache (không cần mạng)
        _model = SentenceTransformer(MODEL_NAME, local_files_only=True, **kw)
    except Exception:  # noqa: BLE001
        log("Chưa có mô hình trong cache -> tải về (chỉ lần đầu, ~1,1 GB với bản large) ...")
        _model = SentenceTransformer(MODEL_NAME, **kw)
    log(f"Đã nạp mô hình sau {time.time() - t0:.1f}s, số chiều = {model_dim()}")


def model_dim():
    if _model is None:
        return None
    fn = getattr(_model, "get_embedding_dimension", None) or _model.get_sentence_embedding_dimension
    return int(fn())


def encode_passages(texts):
    """Phía tài liệu: để nguyên văn (e5-instruct) hoặc tiền tố 'passage: ' (e5 thường)."""
    if not texts:
        return np.zeros((0, model_dim() or 0), dtype=np.float32)
    items = list(texts) if IS_INSTRUCT else [f"passage: {t}" for t in texts]
    with _model_lock:
        v = _model.encode(items, normalize_embeddings=True, batch_size=BATCH_SIZE,
                          show_progress_bar=len(items) > 64, convert_to_numpy=True)
    return v.astype(np.float32)


def encode_queries(texts, task=None):
    """Phía truy vấn: 'Instruct: <nhiệm vụ>\\nQuery: <câu hỏi>' (e5-instruct) hoặc 'query: ' (e5 thường)."""
    task = task or CHI_DAN.get("bang_chung", "Given a query, retrieve relevant passages")
    if IS_INSTRUCT:
        items = [f"Instruct: {task}\nQuery: {t}" for t in texts]
    else:
        items = [f"query: {t}" for t in texts]
    with _model_lock:
        v = _model.encode(items, normalize_embeddings=True, batch_size=BATCH_SIZE, convert_to_numpy=True)
    return v.astype(np.float32)


def bam(text):
    """Mã băm nội dung (gắn cả tên mô hình: đổi mô hình thì tự encode lại)."""
    return hashlib.sha1(f"{MODEL_NAME}|{text}".encode("utf-8")).hexdigest()[:16]


# ---------------------------------------------------------------- đọc dữ liệu CSV
def doc_csv(path):
    if not path.exists():
        return []
    with open(path, encoding="utf-8-sig", newline="") as f:
        return [{(k or "").strip(): (v or "") for k, v in r.items()} for r in csv.DictReader(f)]


def doc_chunks():
    """Đọc rag_chunks.csv -> danh sách mảnh, văn bản passage = [contextual_header] chunk_text."""
    out = []
    for r in doc_csv(CSV_DIR / "rag_chunks.csv"):
        cid = r.get("chunk_id", "").strip()
        if not cid:
            continue
        header = r.get("contextual_header", "").strip()
        body = r.get("chunk_text", "").strip()
        out.append({
            "chunk_id": cid,
            "citation_tag": r.get("citation_tag", "").strip(),
            "collection": r.get("collection", "").strip(),
            "major_id": r.get("major_id", "").strip(),
            "text": f"[{header}] {body}" if header else body,
        })
    return out


def doc_skills():
    """Đọc skills_taxonomy.csv -> danh sách kỹ năng (name_vi, name_en, description, keywords)."""
    out = []
    for r in doc_csv(CSV_DIR / "skills_taxonomy.csv"):
        sid = r.get("skill_id", "").strip()
        if not sid:
            continue
        kws = ", ".join(k.strip() for k in r.get("keywords", "").split("|") if k.strip())
        name_vi, name_en = r.get("name_vi", "").strip(), r.get("name_en", "").strip()
        desc = r.get("description", "").strip()
        text = f"{name_vi} | {name_en}. {desc}" + (f" Từ khóa: {kws}." if kws else "")
        out.append({
            "skill_id": sid,
            "major_id": r.get("major_id", "").strip(),
            "framework": r.get("framework", "").strip(),
            "name_vi": name_vi,
            "name_en": name_en,
            "text": text,
        })
    return out


# ---------------------------------------------------------------- chỉ mục vector có bộ nhớ đệm
class VectorIndex:
    """Ma trận vector (n x dim) + metadata, lưu đệm theo mã băm nội dung vào file .npz."""

    def __init__(self, name, cache_file, id_field):
        self.name = name
        self.cache_file = cache_file
        self.id_field = id_field
        self.items = []
        self.matrix = np.zeros((0, 0), dtype=np.float32)

    def _doc_dem(self):
        if not self.cache_file.exists():
            return {}
        try:
            d = np.load(self.cache_file, allow_pickle=False)
            if str(d["model"]) != MODEL_NAME:
                log(f"{self.name}: cache thuộc mô hình khác ({d['model']}) -> encode lại toàn bộ")
                return {}
            return {h: v for h, v in zip(d["hashes"].tolist(), d["vectors"])}
        except Exception as e:  # noqa: BLE001
            log(f"{self.name}: không đọc được cache ({e}) -> encode lại")
            return {}

    def _ghi_dem(self, items, hashes, matrix):
        self.cache_file.parent.mkdir(parents=True, exist_ok=True)
        tmp = self.cache_file.with_name(self.cache_file.stem + ".tmp.npz")
        np.savez_compressed(
            tmp,
            model=np.array(MODEL_NAME),
            ids=np.array([it[self.id_field] for it in items], dtype=str),
            hashes=np.array(hashes, dtype=str),
            vectors=matrix.astype(np.float32),
        )
        os.replace(tmp, self.cache_file)

    def rebuild(self, items):
        """Encode phần mới/đổi, dùng lại vector cũ theo mã băm. Trả về thống kê."""
        t0 = time.time()
        hashes = [bam(it["text"]) for it in items]
        dem = self._doc_dem()
        can_ma_hoa = sorted({h: it["text"] for h, it in zip(hashes, items) if h not in dem}.items())
        if can_ma_hoa:
            log(f"{self.name}: {len(items)} mục, cần encode {len(can_ma_hoa)} mục mới/đổi ...")
            vecs = encode_passages([t for _, t in can_ma_hoa])
            for (h, _), v in zip(can_ma_hoa, vecs):
                dem[h] = v
        dim = model_dim()
        matrix = np.stack([dem[h] for h in hashes]).astype(np.float32) if items else np.zeros((0, dim), np.float32)
        # Ghi đệm khi có thay đổi (mục mới, mục bị xóa, đổi thứ tự) hoặc khi chưa có file
        old_hashes = None
        if self.cache_file.exists():
            try:
                old_hashes = np.load(self.cache_file, allow_pickle=False)["hashes"].tolist()
            except Exception:  # noqa: BLE001
                old_hashes = None
        if can_ma_hoa or old_hashes != hashes:
            self._ghi_dem(items, hashes, matrix)
        self.items, self.matrix = items, matrix
        stats = {"total": len(items), "encoded": len(can_ma_hoa), "reused": len(items) - len(can_ma_hoa),
                 "seconds": round(time.time() - t0, 2)}
        log(f"{self.name}: xong {stats}")
        return stats

    def search(self, qvec, top_k, mask=None):
        if self.matrix.shape[0] == 0:
            return []
        scores = self.matrix @ qvec
        if mask is not None:
            scores = np.where(mask, scores, -np.inf)
        k = min(top_k, int(np.isfinite(scores).sum()))
        if k <= 0:
            return []
        idx = np.argpartition(-scores, k - 1)[:k]
        idx = idx[np.argsort(-scores[idx])]
        return [(int(i), float(scores[i])) for i in idx]


chunk_index = VectorIndex("rag_chunks", CHUNK_CACHE, "chunk_id")
skill_index = VectorIndex("skills", SKILL_CACHE, "skill_id")

# ---------------------------------------------------------------- reindex (đồng bộ hoặc chạy nền)
_index_lock = threading.Lock()
_flag_lock = threading.Lock()
_bg = {"running": False, "pending": False}
_last_reindex = {"at": None, "chunks": None, "skills": None, "error": None}


def run_reindex():
    with _index_lock:
        try:
            c = chunk_index.rebuild(doc_chunks())
            s = skill_index.rebuild(doc_skills())
            _last_reindex.update(at=time.strftime("%Y-%m-%d %H:%M:%S"), chunks=c, skills=s, error=None)
            return {"ok": True, "chunks": c, "skills": s}
        except Exception as e:  # noqa: BLE001
            traceback.print_exc()
            _last_reindex.update(at=time.strftime("%Y-%m-%d %H:%M:%S"), error=str(e))
            return {"ok": False, "error": str(e)}


def _bg_worker():
    while True:
        run_reindex()
        with _flag_lock:
            if not _bg["pending"]:
                _bg["running"] = False
                return
            _bg["pending"] = False


def schedule_reindex():
    """Gộp nhiều yêu cầu liên tiếp (mỗi lần web lưu CSDL) thành tối đa 1 lần chạy kế tiếp."""
    with _flag_lock:
        if _bg["running"]:
            _bg["pending"] = True
            return "queued"
        _bg["running"] = True
    threading.Thread(target=_bg_worker, daemon=True).start()
    return "started"


def _startup():
    try:
        _status["phase"] = "loading_model"
        load_model()
        _status["phase"] = "indexing"
        run_reindex()
        _status["phase"] = "ready"
        log(f"Service e5 SẴN SÀNG tại http://localhost:{PORT}  ({len(chunk_index.items)} mảnh, "
            f"{len(skill_index.items)} kỹ năng)")
    except Exception as e:  # noqa: BLE001
        traceback.print_exc()
        _status.update(phase="error", error=str(e))


def require_ready():
    if _model is None or _status["phase"] != "ready":
        raise HTTPException(status_code=503, detail=f"Service e5 chưa sẵn sàng ({_status['phase']})")


# ---------------------------------------------------------------- FastAPI
@asynccontextmanager
async def lifespan(_app):
    # Nạp mô hình ở luồng nền để /health trả lời ngay ("loading") trong lúc chờ
    threading.Thread(target=_startup, daemon=True).start()
    yield


app = FastAPI(title="VLU CareerAI - e5 service", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    # Web chạy ở http://localhost:8080 (server.ps1 có thể tự chuyển sang 8081, 8082... nếu cổng bận)
    allow_origin_regex=r"^http://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


class EmbedReq(BaseModel):
    texts: List[str]
    kind: str = "query"          # "query" | "passage"
    task: Optional[str] = None   # mô tả nhiệm vụ cho phía truy vấn


class SearchReq(BaseModel):
    query: str
    top_k: int = 8
    collections: Optional[List[str]] = None   # ["CLO","KSA","JD"]
    major_id: Optional[str] = None
    task: Optional[str] = None


class SuggestReq(BaseModel):
    clo_text: str
    course_name: Optional[str] = ""
    top_k: int = 8
    major_id: Optional[str] = None
    task_key: Optional[str] = "clo_ksa"


class SuggestBatchReq(BaseModel):
    items: List[SuggestReq]


class JdSuggestReq(BaseModel):
    text: str
    job_title: Optional[str] = ""
    top_k: int = 6
    major_id: Optional[str] = None


class JdSuggestBatchReq(BaseModel):
    items: List[JdSuggestReq]


class RebuildEquivReq(BaseModel):
    use_gemini: bool = True


@app.get("/health")
def health():
    ready = _status["phase"] == "ready" and _model is not None
    return {
        "ok": ready,
        "phase": _status["phase"],
        "error": _status["error"],
        "model": MODEL_NAME,
        "dim": model_dim(),
        "chunks": len(chunk_index.items),
        "skills": len(skill_index.items),
        "indexing": _bg["running"] or _index_lock.locked(),
        "last_reindex": _last_reindex,
    }


@app.post("/embed")
def embed(req: EmbedReq):
    require_ready()
    if req.kind == "passage":
        v = encode_passages(req.texts)
    else:
        v = encode_queries(req.texts, req.task)
    return {"vectors": v.tolist(), "dim": int(v.shape[1]) if v.ndim == 2 else 0}


@app.post("/search")
def search(req: SearchReq):
    require_ready()
    if not req.query.strip() or not chunk_index.items:
        return []
    q = encode_queries([req.query], req.task)[0]
    cols = {c.upper() for c in (req.collections or [])}
    major = (req.major_id or "").strip()
    mask = None
    if cols or major:
        mask = np.array([
            (not cols or it["collection"].upper() in cols)
            and (not major or it["major_id"] in (major, "ALL", ""))
            for it in chunk_index.items
        ], dtype=bool)
    top = chunk_index.search(q, max(1, min(req.top_k, 100)), mask)
    return [{
        "chunk_id": chunk_index.items[i]["chunk_id"],
        "citation_tag": chunk_index.items[i]["citation_tag"],
        "collection": chunk_index.items[i]["collection"],
        "score": round(s, 4),
    } for i, s in top]


@app.post("/reindex")
def reindex(wait: int = 1):
    """wait=1 (mặc định): chờ index xong rồi trả thống kê. wait=0: chạy nền, trả lời ngay (server.ps1 dùng)."""
    if _model is None:
        raise HTTPException(status_code=503, detail="Mô hình chưa nạp xong")
    if not wait:
        return {"ok": True, "status": schedule_reindex()}
    res = run_reindex()
    res["chunks_total"] = len(chunk_index.items)
    return res


def _suggest(items: List[SuggestReq], default_task_key: str = "clo_ksa"):
    if not items:
        return []
    first_key = getattr(items[0], "task_key", None) or default_task_key
    fallback_prompt = (
        "Given a job requirement, retrieve the occupational skills it requires"
        if first_key == "jd_ksa"
        else "Given a course learning outcome, retrieve the occupational skills it develops"
    )
    task = CHI_DAN.get(first_key, fallback_prompt)
    texts = [f"{it.clo_text.strip()} (Học phần: {it.course_name})" if it.course_name else it.clo_text.strip()
             for it in items]
    qs = encode_queries(texts, task)
    out = []
    for it, q in zip(items, qs):
        major = (it.major_id or "").strip()
        mask = None
        if major:
            mask = np.array([s["major_id"] in (major, "ALL", "") for s in skill_index.items], dtype=bool)
        top = skill_index.search(q, max(1, min(it.top_k, 50)), mask)
        out.append([{
            "skill_id": skill_index.items[i]["skill_id"],
            "name_vi": skill_index.items[i]["name_vi"],
            "name_en": skill_index.items[i]["name_en"],
            "framework": skill_index.items[i]["framework"],
            "score": round(s, 4),
        } for i, s in top])
    return out


def _suggest_jd(items: List[JdSuggestReq]):
    if not items:
        return []
    task = CHI_DAN.get("jd_ksa", "Given a job requirement, retrieve the occupational skills it requires")
    texts = [f"{it.text.strip()} (Vị trí: {it.job_title})" if it.job_title else it.text.strip()
             for it in items]
    qs = encode_queries(texts, task)
    out = []
    for it, q in zip(items, qs):
        major = (it.major_id or "").strip()
        mask = None
        if major and major != "ALL":
            mask = np.array([s["major_id"] in (major, "ALL", "") for s in skill_index.items], dtype=bool)
        top = skill_index.search(q, max(1, min(it.top_k, 50)), mask)
        out.append([{
            "skill_id": skill_index.items[i]["skill_id"],
            "name_vi": skill_index.items[i]["name_vi"],
            "name_en": skill_index.items[i]["name_en"],
            "framework": skill_index.items[i]["framework"],
            "score": round(s, 4),
        } for i, s in top])
    return out


@app.post("/suggest_clo_skills")
def suggest_clo_skills(req: SuggestReq):
    require_ready()
    if not req.clo_text.strip():
        return []
    return _suggest([req])[0]


@app.post("/suggest_clo_skills_batch")
def suggest_clo_skills_batch(req: SuggestBatchReq):
    """Bản theo lô (encode một lần cho nhiều CLO) - dùng ở trang Chuyên gia khi đề xuất hàng loạt."""
    require_ready()
    return {"results": _suggest(req.items) if req.items else []}


@app.post("/suggest_jd_skills")
def suggest_jd_skills(req: JdSuggestReq):
    """Gợi ý Top-K kỹ năng chuẩn gần nhất cho 1 yêu cầu JD dùng chỉ dẫn jd_ksa."""
    require_ready()
    if not req.text.strip():
        return []
    return _suggest_jd([req])[0]


@app.post("/suggest_jd_skills_batch")
def suggest_jd_skills_batch(req: JdSuggestBatchReq):
    """Gợi ý Top-K kỹ năng chuẩn theo lô cho các đoạn/câu trong JD tuyển dụng."""
    require_ready()
    return {"results": _suggest_jd(req.items) if req.items else []}


# ---------------------------------------------------------------- cập nhật bảng kỹ năng tương đương (Bước 4)
def _tinh_factor_eq(cos_val: float) -> float:
    cos_min = float(EQ_CFG.get("cos_min", 0.84))
    cos_full = float(EQ_CFG.get("cos_full", 0.92))
    f_min = float(EQ_CFG.get("factor_min", 0.6))
    f_span = float(EQ_CFG.get("factor_span", 0.4))
    if cos_val >= cos_full:
        return 1.0
    if cos_val < cos_min:
        return 0.0
    val = f_min + f_span * (cos_val - cos_min) / max(1e-6, (cos_full - cos_min))
    return round(min(1.0, max(f_min, val)), 4)


def _parse_json_array_str(raw_text: str):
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


def _verify_eq_batch_gemini(batch_items, api_key: str, exhausted: set):
    """Gọi Gemini kiểm định một lô cặp (S -> T) theo tiêu chí nghiêm khắc (không ghi/in API key)."""
    if not api_key:
        return None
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
        "- \"ly_do\": tiếng Việt ngắn gọn (<= 18 từ).\n"
        "Trả về DUY NHẤT một JSON array thuần theo mẫu:\n"
        "[{\"key\":\"S->T\",\"ket_luan\":\"co\",\"ly_do\":\"...\"}]\n\n"
        "DANH SÁCH CẶP CẦN KIỂM TRA:\n" + "\n".join(lines)
    )
    payload = json.dumps({
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": 0.0,
            "maxOutputTokens": 8192,
            "responseMimeType": "application/json",
        },
    }).encode("utf-8")

    models = [m for m in EQ_CFG.get("gemini_models", ["gemini-3.5-flash-lite", "gemini-3-flash-preview"]) if m not in exhausted]
    timeout_sec = int(EQ_CFG.get("gemini_timeout_sec", 60))
    endpoints = [
        lambda m: f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent?key={api_key}"
    ]
    if api_key.startswith("AQ."):
        endpoints.append(
            lambda m: f"https://aiplatform.googleapis.com/v1/publishers/google/models/{m}:generateContent?key={api_key}"
        )
    for model in models:
        for build_url in endpoints:
            url = build_url(model)
            req_obj = urllib.request.Request(url, data=payload, headers={"Content-Type": "application/json"}, method="POST")
            try:
                with urllib.request.urlopen(req_obj, timeout=timeout_sec) as resp:
                    data = json.loads(resp.read().decode("utf-8"))
                parts = data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
                arr = _parse_json_array_str("".join(p.get("text", "") for p in parts))
                if arr is not None:
                    out = {}
                    for item in arr:
                        k = str(item.get("key") or "").strip()
                        kl = str(item.get("ket_luan") or "").strip().lower()
                        out[k] = {
                            "ok": kl in ("co", "có", "yes", "true", "1"),
                            "ly_do": str(item.get("ly_do") or "").strip(),
                            "model": model,
                        }
                    return out
            except urllib.error.HTTPError as e:
                if e.code == 429:
                    exhausted.add(model)
                    break
                continue
            except Exception:  # noqa: BLE001
                continue
    return None


@app.post("/rebuild_equivalences")
def rebuild_equivalences(req: Optional[RebuildEquivReq] = None):
    """Chạy lại Bước 1 (tính bảng kỹ năng tương đương S -> T bằng e5 + cache/Gemini) từ dữ liệu hiện tại."""
    require_ready()
    t0 = time.time()
    use_gemini = True if req is None else bool(req.use_gemini)

    # Đảm bảo chỉ mục kỹ năng khớp CSV mới nhất
    if not skill_index.items:
        run_reindex()

    # Đọc tập đích T (từ jobRoles trong DB hoặc job_role_requirements.csv) và metadata kỹ năng
    skills_by_id = {
        it["skill_id"]: {"id": it["skill_id"], "nameVi": it["name_vi"], "nameEn": it["name_en"]}
        for it in skill_index.items
    }
    target_set = set()
    if DB_PATH.exists():
        try:
            db = json.loads(DB_PATH.read_text(encoding="utf-8"))
            for sk in db.get("skills", []):
                if sk.get("id"):
                    skills_by_id[sk["id"]] = {
                        "id": sk["id"],
                        "nameVi": sk.get("nameVi") or sk.get("nameEn") or sk["id"],
                        "nameEn": sk.get("nameEn") or "",
                    }
            for role in db.get("jobRoles", []):
                for rq in role.get("requiredSkills", []):
                    if rq.get("skillId"):
                        target_set.add(rq["skillId"])
        except Exception as e:  # noqa: BLE001
            log(f"rebuild_equivalences: không đọc được DB ({e}), chuyển sang CSV")

    if not target_set:
        for r in doc_csv(CSV_DIR / "job_role_requirements.csv"):
            if r.get("skill_id", "").strip():
                target_set.add(r["skill_id"].strip())

    target_ids = sorted(tid for tid in target_set if tid in skills_by_id)
    if not target_ids or skill_index.matrix.shape[0] == 0:
        return {"ok": False, "error": "Không có dữ liệu kỹ năng hoặc yêu cầu nghề để tính bảng tương đương."}

    source_ids = [it["skill_id"] for it in skill_index.items]
    s_mat = skill_index.matrix

    q_task = EQ_CFG.get(
        "query_task",
        "Given a job skill requirement, retrieve skills, knowledge or competences that mean the same thing or directly demonstrate it",
    )
    q_texts = []
    for tid in target_ids:
        sk = skills_by_id[tid]
        en, vi = (sk.get("nameEn") or "").strip(), (sk.get("nameVi") or "").strip()
        q_texts.append(f"{en} – {vi}" if (en and vi) else (en or vi or tid))

    t_mat = encode_queries(q_texts, q_task)
    sim = t_mat @ s_mat.T

    cos_min = float(EQ_CFG.get("cos_min", 0.84))
    cos_fallback = float(EQ_CFG.get("cos_unverified_fallback", 0.90))
    max_src = int(EQ_CFG.get("max_sources_per_target", 5))

    raw_pairs = []
    for ti, tid in enumerate(target_ids):
        row = sim[ti]
        idx_cand = [si for si in np.where(row >= cos_min)[0].tolist() if source_ids[si] != tid]
        idx_cand.sort(key=lambda si: float(row[si]), reverse=True)
        for si in idx_cand[:max_src]:
            sid = source_ids[si]
            cos_val = float(row[si])
            raw_pairs.append({
                "targetId": tid,
                "targetName": skills_by_id[tid].get("nameVi") or skills_by_id[tid].get("nameEn") or tid,
                "targetEn": skills_by_id[tid].get("nameEn") or "",
                "sourceId": sid,
                "sourceName": skills_by_id[sid].get("nameVi") or skills_by_id[sid].get("nameEn") or sid,
                "sourceEn": skills_by_id[sid].get("nameEn") or "",
                "cos": round(cos_val, 4),
                "factor": _tinh_factor_eq(cos_val),
            })

    # Tái sử dụng cache kiểm định Gemini; chỉ gọi Gemini cho các cặp mới chưa có trong cache
    EQ_CACHE_PATH.parent.mkdir(parents=True, exist_ok=True)
    cache = {}
    if EQ_CACHE_PATH.exists():
        try:
            cache = json.loads(EQ_CACHE_PATH.read_text(encoding="utf-8"))
        except Exception:  # noqa: BLE001
            cache = {}

    need_verify = []
    cache_reused = 0
    for p in raw_pairs:
        k = f"{p['sourceId']}->{p['targetId']}"
        if k in cache:
            cache_reused += 1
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

    gemini_newly = 0
    if use_gemini and need_verify:
        api_key = ""
        if SECRET_PATH.exists():
            try:
                api_key = str(json.loads(SECRET_PATH.read_text(encoding="utf-8")).get("geminiApiKey") or "").strip()
            except Exception:  # noqa: BLE001
                api_key = ""
        if api_key:
            need_verify.sort(key=lambda x: x["cos"], reverse=True)
            bs = int(EQ_CFG.get("gemini_batch_size", 45))
            exhausted = set()
            for bi in range(0, len(need_verify), bs):
                batch = need_verify[bi:bi + bs]
                res = _verify_eq_batch_gemini(batch, api_key, exhausted)
                if res is None:
                    break
                for it in batch:
                    if it["key"] in res:
                        cache[it["key"]] = res[it["key"]]
                        gemini_newly += 1
                EQ_CACHE_PATH.write_text(json.dumps(cache, ensure_ascii=False, indent=2), encoding="utf-8")

    final_rows = []
    kept_gemini = 0
    rejected_gemini = 0
    unverified_kept = 0
    unverified_dropped = 0
    for p in raw_pairs:
        k = f"{p['sourceId']}->{p['targetId']}"
        ver = cache.get(k)
        if ver is not None:
            if ver.get("ok"):
                kept_gemini += 1
                final_rows.append({
                    "targetId": p["targetId"],
                    "targetName": p["targetName"],
                    "sourceId": p["sourceId"],
                    "sourceName": p["sourceName"],
                    "cos": p["cos"],
                    "factor": p["factor"],
                    "nguon_kiem_tra": "e5+gemini",
                    "ly_do": ver.get("ly_do") or "Gemini xác nhận S cùng kỹ năng hoặc là phần cốt lõi trực tiếp của T.",
                    "status": "approved",
                })
            else:
                rejected_gemini += 1
        else:
            if p["cos"] >= cos_fallback:
                unverified_kept += 1
                final_rows.append({
                    "targetId": p["targetId"],
                    "targetName": p["targetName"],
                    "sourceId": p["sourceId"],
                    "sourceName": p["sourceName"],
                    "cos": p["cos"],
                    "factor": p["factor"],
                    "nguon_kiem_tra": "chua_kiem_tra",
                    "ly_do": f"Chưa kiểm tra do không gọi được Gemini (tạm giữ vì cos = {p['cos']:.4f} ≥ {cos_fallback}).",
                    "status": "approved",
                })
            else:
                unverified_dropped += 1

    final_rows.sort(key=lambda x: (x["targetId"], -x["cos"], x["sourceId"]))

    # Ghi bản xuất trung gian để đồng bộ với báo cáo
    try:
        EQ_OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
        EQ_OUT_JSON.write_text(json.dumps(final_rows, ensure_ascii=False, indent=2), encoding="utf-8")
        csv_cols = ["targetId", "targetName", "sourceId", "sourceName", "cos", "factor", "nguon_kiem_tra", "ly_do"]
        with open(EQ_OUT_CSV, "w", encoding="utf-8-sig", newline="") as f:
            w = csv.DictWriter(f, fieldnames=csv_cols)
            w.writeheader()
            for r in final_rows:
                w.writerow({c: r.get(c, "") for c in csv_cols})
    except Exception:  # noqa: BLE001
        pass

    stats = {
        "targets_total": len(target_ids),
        "targets_with_source": len({r["targetId"] for r in final_rows}),
        "candidates": len(raw_pairs),
        "cache_reused": cache_reused,
        "gemini_newly_verified": gemini_newly,
        "kept": len(final_rows),
        "kept_gemini": kept_gemini,
        "rejected": rejected_gemini,
        "unverified_kept": unverified_kept,
        "unverified_dropped": unverified_dropped,
        "seconds": round(time.time() - t0, 2),
    }
    log(f"rebuild_equivalences: xong {stats}")
    return {"ok": True, "equivalences": final_rows, "stats": stats}


if __name__ == "__main__":
    import socket
    import uvicorn

    # Kiểm tra trước cổng để báo lỗi tiếng Việt rõ ràng thay vì stack trace khó hiểu
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as _sock:
        if _sock.connect_ex(("127.0.0.1", PORT)) == 0:
            log(f"Cổng {PORT} đang có một tiến trình Service e5 (hoặc ứng dụng khác) chạy sẵn!")
            log("Hãy đóng cửa sổ Service e5 cũ hoặc chạy lại ai_service\\chay_e5.bat để tự động khởi động lại.")
            sys.exit(1)

    log(f"Khởi động service e5 tại http://localhost:{PORT} (gốc dự án: {ROOT})")
    uvicorn.run(app, host="127.0.0.1", port=PORT, log_level="warning")
