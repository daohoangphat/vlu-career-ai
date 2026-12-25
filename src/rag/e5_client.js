// Tầng Giao tiếp với Service Embedding e5 cục bộ (Python FastAPI, chạy nội bộ cổng 8090)
// Mặc định đi qua Reverse Proxy cùng nguồn (/api/e5/* do server.ps1 cổng 8080 chuyển tiếp về 127.0.0.1:8090),
// giúp Web + E5 dùng CHUNG 1 CỔNG (tương thích 100% với ngrok HTTPS, Cloudflare Tunnel, LAN, không lỗi Mixed Content).
// Quy tắc an toàn: nếu service e5 tắt hoặc timeout, mọi hàm trả về trạng thái dự phòng êm ái
// để web tự quay về BM25 mà không gây lỗi giao diện.

const E5_PROXY_URL = '/api/e5';
const E5_LOCAL_DIRECT_URL = 'http://127.0.0.1:8090';
let _e5BaseUrl = E5_PROXY_URL;

const HEALTH_CACHE_TTL_MS = 30_000;        // Cache trạng thái /health sẵn sàng 30 giây
const HEALTH_OFFLINE_CACHE_TTL_MS = 5_000; // Cache trạng thái offline/loading chỉ 5 giây để tự hồi phục nhanh
const HEALTH_TIMEOUT_MS = 8_000;       // Timeout kiểm tra /health: 8 giây (đủ cho cold start Vercel / ngrok)
const SEARCH_TIMEOUT_MS = 35_000;      // Timeout tìm kiếm vector (đủ cho lần tải ONNX đầu tiên trên Vercel)
const SUGGEST_TIMEOUT_MS = 60_000;     // Timeout gợi ý kỹ năng theo lô
const REINDEX_TIMEOUT_MS = 180_000;    // Timeout reindex toàn bộ kho RAG
const REBUILD_EQ_TIMEOUT_MS = 300_000; // Timeout tính lại bảng tương đương (e5 + Gemini cache)

function isLocalBrowserHost() {
  try {
    const h = window.location?.hostname || '';
    return h === 'localhost' || h === '127.0.0.1' || h === '[::1]';
  } catch {
    return false;
  }
}

function getE5BaseUrl() {
  return _e5BaseUrl;
}

async function fetchJsonSafe(res) {
  const ct = (res.headers?.get('content-type') || '').toLowerCase();
  if (!ct.includes('json')) return { isJson: false, data: null };
  try {
    return { isJson: true, data: await res.json() };
  } catch {
    return { isJson: false, data: null };
  }
}

let _healthCache = {
  checkedAt: 0,
  ok: false,
  data: null
};

/**
 * Gọi fetch kèm AbortController timeout để không treo luồng trình duyệt khi service tắt
 */
async function fetchWithTimeout(url, options = {}, timeoutMs = 5_000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Xóa cache trạng thái /health (gọi sau khi bấm "Index lại kho RAG" hoặc "Kiểm tra trạng thái")
 */
export function invalidateE5HealthCache() {
  _healthCache.checkedAt = 0;
}

/**
 * Lấy thông tin chi tiết /health từ service e5 (có cache 30 giây trừ khi forceRefresh = true)
 * Trả về object chuẩn: { ok, phase, model, dim, chunks, skills, indexing, last_reindex, error }
 */
export async function getE5Health(forceRefresh = false) {
  const now = Date.now();
  const ttl = _healthCache.ok ? HEALTH_CACHE_TTL_MS : HEALTH_OFFLINE_CACHE_TTL_MS;
  if (!forceRefresh && _healthCache.checkedAt > 0 && (now - _healthCache.checkedAt) < ttl) {
    return _healthCache.data || { ok: false, phase: 'offline', chunks: 0, skills: 0 };
  }

  const probeHealth = async (baseUrl) => {
    const res = await fetchWithTimeout(`${baseUrl}/health`, {
      method: 'GET',
      cache: 'no-store'
    }, HEALTH_TIMEOUT_MS);
    const { isJson, data } = await fetchJsonSafe(res);
    return { res, isJson, data };
  };

  try {
    let { res, isJson, data } = await probeHealth(_e5BaseUrl);

    // Nếu mở trực tiếp bằng static server khác không có proxy /api/e5 trên máy cục bộ -> thử gọi thẳng 127.0.0.1:8090
    if (!isJson && _e5BaseUrl === E5_PROXY_URL && isLocalBrowserHost()) {
      try {
        const direct = await probeHealth(E5_LOCAL_DIRECT_URL);
        if (direct.isJson) {
          _e5BaseUrl = E5_LOCAL_DIRECT_URL;
          res = direct.res;
          isJson = direct.isJson;
          data = direct.data;
        }
      } catch {}
    }

    if (!isJson) {
      const offline = { ok: false, phase: 'offline', chunks: 0, skills: 0, error: null };
      _healthCache = { checkedAt: now, ok: false, data: offline };
      return offline;
    }

    if (!res.ok) {
      const phase = data?.phase || (res.status === 503 ? 'offline' : 'error');
      const offline = {
        ok: false,
        phase,
        chunks: Number(data?.chunks) || 0,
        skills: Number(data?.skills) || 0,
        error: phase === 'offline' ? null : (data?.error || `HTTP ${res.status}`)
      };
      _healthCache = { checkedAt: now, ok: false, data: offline };
      return offline;
    }

    const ok = Boolean(data && data.ok === true);
    _healthCache = { checkedAt: now, ok, data };
    return data;
  } catch {
    const offline = { ok: false, phase: 'offline', chunks: 0, skills: 0, error: null };
    _healthCache = { checkedAt: now, ok: false, data: offline };
    return offline;
  }
}

/**
 * Kiểm tra nhanh service e5 có sẵn sàng hay không (cache 30 giây, timeout 1,5 giây)
 */
export async function isE5Available(forceRefresh = false) {
  const health = await getE5Health(forceRefresh);
  return Boolean(health && health.ok === true);
}

/**
 * Tìm kiếm ngữ nghĩa bằng vector e5 trên các mảnh đã lập chỉ mục (POST /search)
 * Trả về mảng [{ chunk_id, citation_tag, collection, score }] hoặc null nếu service lỗi/tắt.
 */
export async function e5Search(query, topK = 20, collections = null, majorId = null) {
  const cleanQuery = String(query || '').trim();
  if (!cleanQuery) return [];

  const body = {
    query: cleanQuery,
    top_k: Number(topK) || 20
  };
  if (Array.isArray(collections) && collections.length > 0) {
    body.collections = collections;
  }
  if (majorId && majorId !== 'ALL') {
    body.major_id = majorId;
  }

  try {
    const res = await fetchWithTimeout(`${getE5BaseUrl()}/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }, SEARCH_TIMEOUT_MS);

    if (!res.ok) {
      if (res.status === 503) invalidateE5HealthCache();
      return null;
    }

    const data = await res.json();
    return Array.isArray(data) ? data : null;
  } catch {
    // Service vừa bị tắt giữa chừng -> xóa cache để lần sau fallback BM25 ngay
    invalidateE5HealthCache();
    return null;
  }
}

/**
 * Yêu cầu service e5 đọc lại CSV và lập chỉ mục lại kho RAG (POST /reindex)
 */
export async function e5Reindex() {
  try {
    const res = await fetchWithTimeout(`${getE5BaseUrl()}/reindex?wait=1`, {
      method: 'POST'
    }, REINDEX_TIMEOUT_MS);

    const data = await res.json().catch(() => ({}));
    invalidateE5HealthCache();
    if (!res.ok || data.ok === false) {
      return { ok: false, error: data.detail || data.error || `HTTP ${res.status}` };
    }
    return { ok: true, ...data };
  } catch (e) {
    invalidateE5HealthCache();
    return { ok: false, error: e?.name === 'AbortError' ? 'Hết thời gian chờ index (timeout).' : 'Không kết nối được tới service e5 (cổng 8090).' };
  }
}

/**
 * Gợi ý Top-K kỹ năng gần nhất cho 1 CLO (POST /suggest_clo_skills)
 */
export async function e5SuggestCloSkills(cloText, courseName = '', topK = 8, majorId = null) {
  const clean = String(cloText || '').trim();
  if (!clean) return null;

  const body = {
    clo_text: clean,
    course_name: String(courseName || ''),
    top_k: Number(topK) || 8
  };
  if (majorId && majorId !== 'ALL') {
    body.major_id = majorId;
  }

  try {
    const res = await fetchWithTimeout(`${getE5BaseUrl()}/suggest_clo_skills`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }, SUGGEST_TIMEOUT_MS);

    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data) ? data : null;
  } catch {
    invalidateE5HealthCache();
    return null;
  }
}

/**
 * Yêu cầu service e5 tính lại bảng kỹ năng tương đương (POST /rebuild_equivalences)
 * Nếu service tắt -> trả lỗi rõ ràng để giao diện giữ nguyên bảng cũ.
 */
export async function e5RebuildEquivalences(useGemini = true) {
  try {
    const res = await fetchWithTimeout(`${getE5BaseUrl()}/rebuild_equivalences`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ use_gemini: Boolean(useGemini) })
    }, REBUILD_EQ_TIMEOUT_MS);

    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.ok === false) {
      return { ok: false, error: data.detail || data.error || `HTTP ${res.status}` };
    }
    return { ok: true, ...data };
  } catch (e) {
    invalidateE5HealthCache();
    return {
      ok: false,
      error: e?.name === 'AbortError'
        ? 'Hết thời gian chờ cập nhật bảng tương đương (timeout). Đã giữ nguyên bảng cũ.'
        : 'Service e5 (cổng 8090) đang tắt hoặc chưa sẵn sàng. Đã giữ nguyên bảng kỹ năng tương đương cũ.'
    };
  }
}

/**
 * Gợi ý Top-K kỹ năng theo lô cho nhiều CLO cùng lúc (POST /suggest_clo_skills_batch)
 */
export async function e5SuggestCloSkillsBatch(items = []) {
  if (!Array.isArray(items) || items.length === 0) return [];
  try {
    const res = await fetchWithTimeout(`${getE5BaseUrl()}/suggest_clo_skills_batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items })
    }, REINDEX_TIMEOUT_MS);

    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data?.results) ? data.results : null;
  } catch {
    invalidateE5HealthCache();
    return null;
  }
}

/**
 * Gợi ý Top-K kỹ năng theo lô cho các đoạn/câu yêu cầu từ JD tuyển dụng (POST /suggest_jd_skills_batch)
 * Tự động tương thích ngược với phiên bản e5_service đang chạy sẵn qua /suggest_clo_skills_batch nếu chưa restart.
 */
export async function e5SuggestJdSkillsBatch(items = []) {
  if (!Array.isArray(items) || items.length === 0) return [];
  const payloadItems = items.map(it => ({
    text: String(it.text || '').trim(),
    job_title: String(it.job_title || it.jobTitle || ''),
    top_k: Number(it.top_k || it.topK) || 6,
    ...(it.major_id && it.major_id !== 'ALL' ? { major_id: it.major_id } : {})
  }));

  try {
    const res = await fetchWithTimeout(`${getE5BaseUrl()}/suggest_jd_skills_batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: payloadItems })
    }, SUGGEST_TIMEOUT_MS);

    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.results)) return data.results;
    }

    // Tương thích ngược nếu service e5 đang chạy trước khi thêm endpoint /suggest_jd_skills_batch
    if (res.status === 404) {
      const compatItems = payloadItems.map(it => ({
        clo_text: it.text,
        course_name: it.job_title,
        top_k: it.top_k,
        ...(it.major_id ? { major_id: it.major_id } : {})
      }));
      return await e5SuggestCloSkillsBatch(compatItems);
    }

    if (res.status === 503) invalidateE5HealthCache();
    return null;
  } catch {
    invalidateE5HealthCache();
    return null;
  }
}
