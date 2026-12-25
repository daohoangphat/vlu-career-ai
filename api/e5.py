# -*- coding: utf-8 -*-
"""
Vercel Serverless E5 Embedding & Hybrid RAG API (api/e5.py).
Chạy trực tiếp intfloat/multilingual-e5-small (ONNX INT8 · 384 chiều · ~112 MB) trên Vercel Fluid Compute (2 GB RAM)
với chỉ mục vector dựng sẵn (api/_e5_cache/*.npz: 2.007 mảnh RAG & 1.132 kỹ năng).

Đặc điểm tối ưu cho Vercel Hobby:
  - /api/e5/health phản hồi ngay (< 50 ms) ngay sau khi đọc metadata CSV + NPZ (~2,1 MB).
  - Mô hình ONNX INT8 tải lười (lazy-load) một lần vào /tmp/vlu_e5_small (129 MB < giới hạn 500 MB /tmp)
    và giữ nóng trong RAM suốt vòng đời instance Fluid Compute (~10–40 ms mỗi truy vấn).
  - Không dùng PyTorch -> gói Python nhẹ (~95 MB << giới hạn 500 MB).
"""

import csv
import json
import os
import sys
import threading
import time
import urllib.parse
import urllib.request
from pathlib import Path
from typing import List, Optional

import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

ROOT = Path(__file__).resolve().parent.parent
API_DIR = Path(__file__).resolve().parent
CSV_DIR = ROOT / "src" / "data" / "csv"
CACHE_DIR = API_DIR / "_e5_cache"
CHUNK_NPZ = CACHE_DIR / "chunk_vectors_small.npz"
SKILL_NPZ = CACHE_DIR / "skill_vectors_small.npz"
DB_PATH = ROOT / "database" / "vlu_career_db.json"

MODEL_NAME = "intfloat/multilingual-e5-small"
MODEL_DIM = 384
HF_BASE = "https://huggingface.co/Xenova/multilingual-e5-small/resolve/main"
MODEL_URL = f"{HF_BASE}/onnx/model_int8.onnx"
TOKENIZER_URL = f"{HF_BASE}/tokenizer.json"

TMP_MODEL_DIR = Path(os.environ.get("E5_TMP_DIR", "/tmp/vlu_e5_small"))

_model_lock = threading.Lock()
_index_lock = threading.Lock()
_ort_session = None
_ort_input_names = []
_tokenizer = None

_chunks = []
_chunk_matrix = np.zeros((0, MODEL_DIM), dtype=np.float32)
_skills = []
_skill_matrix = np.zeros((0, MODEL_DIM), dtype=np.float32)
_loaded_indices = False
_last_reindex = {"at": None, "chunks": None, "skills": None, "error": None}


def _log(msg: str):
    print(f"[vercel-e5] {msg}", file=sys.stderr, flush=True)


def _doc_csv(path: Path):
    if not path.exists():
        return []
    with open(path, encoding="utf-8-sig", newline="") as f:
        return [{(k or "").strip(): (v or "") for k, v in r.items()} for r in csv.DictReader(f)]


def _load_indices(force: bool = False):
    global _chunks, _chunk_matrix, _skills, _skill_matrix, _loaded_indices
    if _loaded_indices and not force:
        return
    with _index_lock:
        if _loaded_indices and not force:
            return
        t0 = time.time()
        try:
            # 1. Đọc metadata rag_chunks.csv & khớp vector từ chunk_vectors_small.npz
            raw_chunks = []
            for r in _doc_csv(CSV_DIR / "rag_chunks.csv"):
                cid = r.get("chunk_id", "").strip()
                if not cid:
                    continue
                raw_chunks.append({
                    "chunk_id": cid,
                    "citation_tag": r.get("citation_tag", "").strip(),
                    "collection": r.get("collection", "").strip(),
                    "major_id": r.get("major_id", "").strip(),
                })
            chunk_by_id = {c["chunk_id"]: c for c in raw_chunks}

            if CHUNK_NPZ.exists():
                d = np.load(CHUNK_NPZ, allow_pickle=False)
                ids = d["ids"].tolist()
                vecs = d["vectors"].astype(np.float32)
                aligned_chunks = []
                aligned_rows = []
                for idx, cid in enumerate(ids):
                    meta = chunk_by_id.get(cid)
                    if meta:
                        aligned_chunks.append(meta)
                        aligned_rows.append(idx)
                _chunks = aligned_chunks
                _chunk_matrix = vecs[aligned_rows] if aligned_rows else np.zeros((0, MODEL_DIM), dtype=np.float32)
            else:
                _chunks = []
                _chunk_matrix = np.zeros((0, MODEL_DIM), dtype=np.float32)

            # 2. Đọc metadata skills_taxonomy.csv & khớp vector từ skill_vectors_small.npz
            raw_skills = []
            for r in _doc_csv(CSV_DIR / "skills_taxonomy.csv"):
                sid = r.get("skill_id", "").strip()
                if not sid:
                    continue
                raw_skills.append({
                    "skill_id": sid,
                    "major_id": r.get("major_id", "").strip(),
                    "framework": r.get("framework", "").strip(),
                    "name_vi": r.get("name_vi", "").strip(),
                    "name_en": r.get("name_en", "").strip(),
                })
            skill_by_id = {s["skill_id"]: s for s in raw_skills}

            if SKILL_NPZ.exists():
                ds = np.load(SKILL_NPZ, allow_pickle=False)
                s_ids = ds["ids"].tolist()
                s_vecs = ds["vectors"].astype(np.float32)
                aligned_skills = []
                aligned_srows = []
                for idx, sid in enumerate(s_ids):
                    meta = skill_by_id.get(sid)
                    if meta:
                        aligned_skills.append(meta)
                        aligned_srows.append(idx)
                _skills = aligned_skills
                _skill_matrix = s_vecs[aligned_srows] if aligned_srows else np.zeros((0, MODEL_DIM), dtype=np.float32)
            else:
                _skills = []
                _skill_matrix = np.zeros((0, MODEL_DIM), dtype=np.float32)

            dt = round(time.time() - t0, 3)
            _last_reindex.update(
                at=time.strftime("%Y-%m-%d %H:%M:%S"),
                chunks={"total": len(_chunks), "encoded": 0, "reused": len(_chunks), "seconds": dt},
                skills={"total": len(_skills), "encoded": 0, "reused": len(_skills), "seconds": dt},
                error=None,
            )
            _loaded_indices = True
            _log(f"Loaded indices in {dt}s: chunks={len(_chunks)}, skills={len(_skills)}")
        except Exception as exc:
            _last_reindex.update(at=time.strftime("%Y-%m-%d %H:%M:%S"), error=str(exc))
            _log(f"Failed to load E5 indices: {exc}")
            raise


def _download_file(url: str, dst: Path):
    if dst.exists() and dst.stat().st_size > 10_000:
        return
    dst.parent.mkdir(parents=True, exist_ok=True)
    tmp = dst.with_suffix(".tmp")
    req = urllib.request.Request(url, headers={"User-Agent": "vlu-career-ai/1.0"})
    with urllib.request.urlopen(req, timeout=90) as resp, open(tmp, "wb") as out_f:
        while True:
            buf = resp.read(1024 * 512)
            if not buf:
                break
            out_f.write(buf)
    os.replace(tmp, dst)


def _ensure_onnx():
    global _ort_session, _ort_input_names, _tokenizer
    if _ort_session is not None and _tokenizer is not None:
        return
    with _model_lock:
        if _ort_session is not None and _tokenizer is not None:
            return
        t0 = time.time()
        import onnxruntime as ort
        from tokenizers import Tokenizer

        tok_path = TMP_MODEL_DIR / "tokenizer.json"
        mdl_path = TMP_MODEL_DIR / "model_int8.onnx"
        _download_file(TOKENIZER_URL, tok_path)
        _download_file(MODEL_URL, mdl_path)

        tok = Tokenizer.from_file(str(tok_path))
        tok.enable_truncation(max_length=256)
        tok.enable_padding(pad_id=1, pad_token="<pad>")

        opts = ort.SessionOptions()
        opts.intra_op_num_threads = max(1, min(2, os.cpu_count() or 1))
        opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
        sess = ort.InferenceSession(str(mdl_path), sess_options=opts, providers=["CPUExecutionProvider"])

        _tokenizer = tok
        _ort_session = sess
        _ort_input_names = [i.name for i in sess.get_inputs()]
        _log(f"ONNX E5-small INT8 ready in {time.time() - t0:.2f}s")


def _encode(texts: List[str], kind: str = "query") -> np.ndarray:
    if not texts:
        return np.zeros((0, MODEL_DIM), dtype=np.float32)
    _ensure_onnx()
    prefix = "passage: " if kind == "passage" else "query: "
    batch = [f"{prefix}{str(t or '').strip()}" for t in texts]
    encs = _tokenizer.encode_batch(batch)
    input_ids = np.array([e.ids for e in encs], dtype=np.int64)
    attention_mask = np.array([e.attention_mask for e in encs], dtype=np.int64)
    feeds = {"input_ids": input_ids, "attention_mask": attention_mask}
    if "token_type_ids" in _ort_input_names:
        feeds["token_type_ids"] = np.zeros_like(input_ids, dtype=np.int64)

    with _model_lock:
        hidden = _ort_session.run(None, feeds)[0]

    mask = attention_mask[:, :, None].astype(np.float32)
    pooled = (hidden * mask).sum(axis=1) / np.clip(mask.sum(axis=1), 1e-9, None)
    norms = np.clip(np.linalg.norm(pooled, axis=1, keepdims=True), 1e-9, None)
    return (pooled / norms).astype(np.float32)


def _search_matrix(matrix: np.ndarray, qvec: np.ndarray, top_k: int, mask=None):
    if matrix.shape[0] == 0:
        return []
    scores = matrix @ qvec
    if mask is not None:
        scores = np.where(mask, scores, -np.inf)
    k = min(top_k, int(np.isfinite(scores).sum()))
    if k <= 0:
        return []
    idx = np.argpartition(-scores, k - 1)[:k]
    idx = idx[np.argsort(-scores[idx])]
    return [(int(i), float(scores[i])) for i in idx]


# ---------------------------------------------------------------- FastAPI App
fastapi_app = FastAPI(title="VLU CareerAI - Vercel E5 ONNX Service")
fastapi_app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


class EmbedReq(BaseModel):
    texts: List[str]
    kind: str = "query"
    task: Optional[str] = None


class SearchReq(BaseModel):
    query: str
    top_k: int = 8
    collections: Optional[List[str]] = None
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


@fastapi_app.get("/")
@fastapi_app.get("/health")
def health():
    _load_indices()
    return {
        "ok": True,
        "phase": "ready",
        "error": _last_reindex.get("error"),
        "model": f"{MODEL_NAME} (ONNX INT8)",
        "dim": MODEL_DIM,
        "chunks": len(_chunks),
        "skills": len(_skills),
        "indexing": False,
        "last_reindex": _last_reindex,
        "runtime": "vercel-onnx",
    }


@fastapi_app.post("/embed")
def embed(req: EmbedReq):
    v = _encode(req.texts, kind=req.kind)
    return {"vectors": v.tolist(), "dim": int(v.shape[1]) if v.ndim == 2 else MODEL_DIM}


@fastapi_app.post("/search")
def search(req: SearchReq):
    _load_indices()
    if not req.query.strip() or not _chunks:
        return []
    q = _encode([req.query], kind="query")[0]
    cols = {c.upper() for c in (req.collections or [])}
    major = (req.major_id or "").strip()
    mask = None
    if cols or major:
        mask = np.array([
            (not cols or it["collection"].upper() in cols)
            and (not major or it["major_id"] in (major, "ALL", ""))
            for it in _chunks
        ], dtype=bool)
    top = _search_matrix(_chunk_matrix, q, max(1, min(req.top_k, 100)), mask)
    return [{
        "chunk_id": _chunks[i]["chunk_id"],
        "citation_tag": _chunks[i]["citation_tag"],
        "collection": _chunks[i]["collection"],
        "score": round(s, 4),
    } for i, s in top]


@fastapi_app.post("/reindex")
def reindex(wait: int = 1):
    _load_indices(force=True)
    return {
        "ok": True,
        "chunks_total": len(_chunks),
        "chunks": _last_reindex.get("chunks"),
        "skills": _last_reindex.get("skills"),
    }


def _suggest_clo(items: List[SuggestReq]):
    _load_indices()
    if not items or not _skills:
        return []
    texts = [
        f"{it.clo_text.strip()} (Học phần: {it.course_name})" if it.course_name else it.clo_text.strip()
        for it in items
    ]
    qs = _encode(texts, kind="query")
    out = []
    for it, q in zip(items, qs):
        major = (it.major_id or "").strip()
        mask = None
        if major and major != "ALL":
            mask = np.array([s["major_id"] in (major, "ALL", "") for s in _skills], dtype=bool)
        top = _search_matrix(_skill_matrix, q, max(1, min(it.top_k, 50)), mask)
        out.append([{
            "skill_id": _skills[i]["skill_id"],
            "name_vi": _skills[i]["name_vi"],
            "name_en": _skills[i]["name_en"],
            "framework": _skills[i]["framework"],
            "score": round(s, 4),
        } for i, s in top])
    return out


def _suggest_jd(items: List[JdSuggestReq]):
    _load_indices()
    if not items or not _skills:
        return []
    texts = [
        f"{it.text.strip()} (Vị trí: {it.job_title})" if it.job_title else it.text.strip()
        for it in items
    ]
    qs = _encode(texts, kind="query")
    out = []
    for it, q in zip(items, qs):
        major = (it.major_id or "").strip()
        mask = None
        if major and major != "ALL":
            mask = np.array([s["major_id"] in (major, "ALL", "") for s in _skills], dtype=bool)
        top = _search_matrix(_skill_matrix, q, max(1, min(it.top_k, 50)), mask)
        out.append([{
            "skill_id": _skills[i]["skill_id"],
            "name_vi": _skills[i]["name_vi"],
            "name_en": _skills[i]["name_en"],
            "framework": _skills[i]["framework"],
            "score": round(s, 4),
        } for i, s in top])
    return out


@fastapi_app.post("/suggest_clo_skills")
def suggest_clo_skills(req: SuggestReq):
    if not req.clo_text.strip():
        return []
    return _suggest_clo([req])[0]


@fastapi_app.post("/suggest_clo_skills_batch")
def suggest_clo_skills_batch(req: SuggestBatchReq):
    return {"results": _suggest_clo(req.items) if req.items else []}


@fastapi_app.post("/suggest_jd_skills")
def suggest_jd_skills(req: JdSuggestReq):
    if not req.text.strip():
        return []
    return _suggest_jd([req])[0]


@fastapi_app.post("/suggest_jd_skills_batch")
def suggest_jd_skills_batch(req: JdSuggestBatchReq):
    return {"results": _suggest_jd(req.items) if req.items else []}


@fastapi_app.post("/rebuild_equivalences")
def rebuild_equivalences(req: Optional[RebuildEquivReq] = None):
    """Trả về bảng kỹ năng tương đương đã kiểm định từ CSDL tĩnh trên Vercel (read-only filesystem)."""
    _load_indices()
    t0 = time.time()
    equivalences = []
    if DB_PATH.exists():
        try:
            db = json.loads(DB_PATH.read_text(encoding="utf-8"))
            equivalences = db.get("skillEquivalences", [])
        except Exception as exc:
            _log(f"rebuild_equivalences DB read warning: {exc}")
            raise HTTPException(status_code=500, detail=f"Không đọc được bảng tương đương: {exc}")
    return {
        "ok": True,
        "equivalences": equivalences,
        "stats": {
            "kept": len(equivalences),
            "cache_reused": len(equivalences),
            "gemini_newly_verified": 0,
            "seconds": round(time.time() - t0, 2),
        },
    }


# ASGI Path Normalizer: bảo đảm hoạt động chuẩn dù Vercel giữ nguyên "/api/e5/health" hay rewrite về "/api/e5?__path=health"
async def app(scope, receive, send):
    if scope["type"] == "http":
        path = scope.get("path") or "/"
        qs_raw = (scope.get("query_string") or b"").decode("utf-8", errors="ignore")
        qs = urllib.parse.parse_qs(qs_raw, keep_blank_values=True)
        if "__path" in qs and qs["__path"]:
            sub = qs["__path"][0].lstrip("/")
            new_path = "/" + sub
            qs.pop("__path", None)
            new_qs = urllib.parse.urlencode(qs, doseq=True).encode("utf-8")
            scope = {**scope, "path": new_path, "raw_path": new_path.encode("utf-8"), "query_string": new_qs}
        elif path == "/api/e5" or path == "/api/e5/":
            scope = {**scope, "path": "/health", "raw_path": b"/health"}
        elif path.startswith("/api/e5/"):
            sub_path = path[len("/api/e5"):]
            scope = {**scope, "path": sub_path, "raw_path": sub_path.encode("utf-8")}
    await fastapi_app(scope, receive, send)
