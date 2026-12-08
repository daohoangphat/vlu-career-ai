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
import sys
import threading
import time
import traceback
from contextlib import asynccontextmanager
from pathlib import Path
from typing import List, Optional

# ---------------------------------------------------------------- đường dẫn & cấu hình
AI_DIR = Path(__file__).resolve().parent
ROOT = AI_DIR.parent
CSV_DIR = ROOT / "src" / "data" / "csv"
CACHE_DIR = AI_DIR / "cache"
CHUNK_CACHE = CACHE_DIR / "chunk_vectors.npz"
SKILL_CACHE = CACHE_DIR / "skill_vectors.npz"

with open(AI_DIR / "config.json", encoding="utf-8") as _f:
    CFG = json.load(_f)

MODEL_NAME = CFG.get("model", "intfloat/multilingual-e5-large-instruct")
PORT = int(CFG.get("port", 8090))
BATCH_SIZE = int(CFG.get("batch_size", 16))
CHI_DAN = CFG.get("chi_dan_e5", {})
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


class SuggestBatchReq(BaseModel):
    items: List[SuggestReq]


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


def _suggest(items: List[SuggestReq]):
    task = CHI_DAN.get("clo_ksa", "Given a course learning outcome, retrieve the occupational skills it develops")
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


if __name__ == "__main__":
    import uvicorn

    log(f"Khởi động service e5 tại http://localhost:{PORT} (gốc dự án: {ROOT})")
    uvicorn.run(app, host="127.0.0.1", port=PORT, log_level="warning")
