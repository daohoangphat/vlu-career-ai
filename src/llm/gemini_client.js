// Tầng Kết nối Mô hình Ngôn ngữ Lớn & Thị giác Đa phương thức (Google Gemini API Client)
// Đảm nhiệm toàn bộ giao tiếp HTTP REST với Google AI Studio (generativelanguage) & Vertex AI Express (aiplatform),
// tự động chuẩn hóa payload role, tự nâng cấp phiên bản model mới nhất và kiểm tra kết nối cho Admin.

let cachedWorkingGeminiModel = null;
let cachedWorkingEndpointIdx = 0;
let lastGeminiApiKey = '';
const disabledGeminiEndpoints = new Set(); // Ghi nhớ endpoint trả 403 SERVICE_DISABLED để không gọi lặp gây lỗi Console

// Các phiên bản model đã ngừng hỗ trợ hoặc không phản hồi với API key mới
const STALE_GEMINI_MODELS = new Set([
  'gemini-1.5-flash',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'gemini-2.5-flash',
  'gemini-3.8-flash'
]);
const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

// Cấu hình bảo vệ chống treo mạng và hết lượt (429 / RESOURCE_EXHAUSTED)
const PER_FETCH_TIMEOUT_MS = 20_000;   // Timeout 20 giây cho mỗi lần fetch tới Gemini
const TOTAL_CALL_TIMEOUT_MS = 30_000;  // Giới hạn tổng thời gian gọi Gemini tối đa 30 giây
const MAX_MODEL_ATTEMPTS = 3;          // Chỉ thử tối đa 3 model trong một lần gọi rồi dừng
const exhaustedGeminiModels = new Set(); // Ghi nhớ các model đã gặp 429 / RESOURCE_EXHAUSTED trong phiên

/**
 * Gọi fetch kèm AbortController timeout để tránh treo giao diện khi Gemini phản hồi chậm
 */
async function fetchWithTimeout(url, options = {}, timeoutMs = PER_FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const safeMs = Math.max(500, Math.floor(timeoutMs));
  const timer = setTimeout(() => controller.abort(), safeMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (e) {
    if (e?.name === 'AbortError') {
      const err = new Error(`Hết thời gian chờ phản hồi từ Gemini (${Math.round(safeMs / 1000)}s).`);
      err.isTimeout = true;
      throw err;
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Nhận diện lỗi hết hạn mức (HTTP 429 / RESOURCE_EXHAUSTED)
 */
function isQuotaExhaustedError(status, errStatus, errMsg) {
  if (status === 429) return true;
  const combined = `${errStatus || ''} ${errMsg || ''}`;
  return /RESOURCE_EXHAUSTED|quota\s*exceeded|rate\s*limit|too\s*many\s*requests/i.test(combined);
}

let _serverGeminiConfigured = false;
let _serverGeminiChecked = false;

/**
 * Kiểm tra xem Vercel Serverless Proxy (/api/gemini) có gắn GEMINI_API_KEY phía máy chủ hay không
 */
export async function probeServerGeminiStatus(force = false) {
  if (_serverGeminiChecked && !force) return _serverGeminiConfigured;
  _serverGeminiChecked = true;
  try {
    const res = await fetchWithTimeout('/api/gemini', { method: 'GET', cache: 'no-store' }, 4_000);
    const ct = (res.headers?.get('content-type') || '').toLowerCase();
    if (res.ok && ct.includes('json')) {
      const data = await res.json();
      _serverGeminiConfigured = Boolean(data && data.configured === true);
      return _serverGeminiConfigured;
    }
  } catch {}
  _serverGeminiConfigured = false;
  return false;
}

export function isServerGeminiConfigured() {
  return _serverGeminiConfigured;
}

/**
 * Kiểm tra xem Quản trị viên (Admin) đã cấu hình khóa Google Gemini API (trình duyệt hoặc Vercel server) hay chưa
 */
export function hasLiveAIConfigured(config) {
  if (!config || config.aiProvider === 'local') return false;
  return !!String(config.geminiApiKey || '').trim() || _serverGeminiConfigured;
}

export function getActiveAIProviderLabel(config) {
  if (!hasLiveAIConfigured(config)) return 'Local RAG Engine (Chưa gắn Gemini API Key)';
  return 'Google Gemini';
}

/**
 * Gọi Google Gemini generateContent (tương thích 100% cả khóa chuẩn mới AQ.... lẫn AIza...):
 * 1. Tự động chuẩn hóa role: "user" cho toàn bộ phần tử contents
 * 2. Hỗ trợ song song endpoint Google AI Studio và Google Cloud Vertex AI Express
 * 3. Tự động dò danh sách model khả dụng thực tế từ tài khoản nếu model cấu hình bị đổi tên
 */
export async function callGeminiWithAutoModel(apiKey, preferredModel, requestBody) {
  const cleanKey = String(apiKey || '').trim();
  const useServerProxy = !cleanKey && _serverGeminiConfigured;
  const rawPreferred = String(preferredModel || DEFAULT_GEMINI_MODEL).replace(/^models\//i, '').trim();
  const cleanPreferred = (!rawPreferred || STALE_GEMINI_MODELS.has(rawPreferred)) ? DEFAULT_GEMINI_MODEL : rawPreferred;

  const isValidGeminiKeyFormat = (k) => k.startsWith('AIza') || k.startsWith('AQ.') || k.length >= 25;
  if (!useServerProxy && !isValidGeminiKeyFormat(cleanKey)) {
    return { ok: false, error: 'Khóa Google Gemini API không hợp lệ (cần bắt đầu bằng AQ. hoặc AIza...).' };
  }

  // Nếu Admin đổi sang khóa API khác -> xóa bộ nhớ model hết lượt của khóa cũ
  const effectiveKeySig = useServerProxy ? '__VERCEL_SERVER_PROXY__' : cleanKey;
  if (effectiveKeySig !== lastGeminiApiKey) {
    exhaustedGeminiModels.clear();
    disabledGeminiEndpoints.clear();
    cachedWorkingGeminiModel = null;
    cachedWorkingEndpointIdx = 0;
    lastGeminiApiKey = effectiveKeySig;
  }

  const deadline = Date.now() + TOTAL_CALL_TIMEOUT_MS;

  const normalizedBody = {
    ...requestBody,
    ...(Array.isArray(requestBody?.contents)
      ? {
          contents: requestBody.contents.map(c => ({
            role: c.role || 'user',
            parts: c.parts || []
          }))
        }
      : {})
  };

  const candidates = [];
  const pushUnique = (m) => {
    const c = String(m || '').replace(/^models\//i, '').trim();
    // Bỏ qua các model đã ngừng hỗ trợ hoặc đã hết lượt (429/RESOURCE_EXHAUSTED) trong phiên
    if (c && !STALE_GEMINI_MODELS.has(c) && !exhaustedGeminiModels.has(c) && !candidates.includes(c)) candidates.push(c);
  };

  if (cachedWorkingGeminiModel) pushUnique(cachedWorkingGeminiModel);
  pushUnique(cleanPreferred);
  pushUnique('gemini-3.5-flash-lite');
  pushUnique('gemini-flash-latest');
  pushUnique('gemini-3-flash-preview');
  pushUnique('gemini-2.5-pro');

  if (candidates.length === 0) {
    return {
      ok: false,
      exhausted: true,
      error: 'Các model Gemini đã hết lượt (429/RESOURCE_EXHAUSTED) trong phiên này.'
    };
  }

  const baseEndpoints = useServerProxy
    ? [() => '/api/gemini']
    : [
        (m) => `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(cleanKey)}`,
        ...(cleanKey.startsWith('AQ.')
          ? [(m) => `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(cleanKey)}`]
          : [])
      ];

  const endpointOrder = baseEndpoints
    .map((_, idx) => idx)
    .filter(idx => !disabledGeminiEndpoints.has(idx));
  if (cachedWorkingEndpointIdx > 0 && endpointOrder.includes(cachedWorkingEndpointIdx)) {
    endpointOrder.sort((a, b) => (a === cachedWorkingEndpointIdx ? -1 : b === cachedWorkingEndpointIdx ? 1 : 0));
  }

  const tried = new Set();
  const errors = [];
  let attempts = 0;
  let anyQuotaExhausted = false;
  let timedOut = false;

  const tryOneModel = async (model) => {
    tried.add(model);
    let lastStatus = 0;
    let lastErrMsg = '';
    let allEndpointsInvalidKey = true;

    for (const epIdx of endpointOrder) {
      if (disabledGeminiEndpoints.has(epIdx)) continue;
      // Nếu endpoint chính (generativelanguage) đã hoạt động ở lượt trước, không cần thử sang Vertex AI Express (tránh 403)
      if (epIdx === 1 && cachedWorkingGeminiModel && cachedWorkingEndpointIdx === 0) continue;

      const remainingMs = deadline - Date.now();
      if (remainingMs <= 0) {
        timedOut = true;
        errors.push(`Gemini (${model}): Quá tổng thời gian chờ 30s.`);
        return { ok: false, status: 0, isInvalidKey: false, timedOut: true };
      }

      const buildUrl = baseEndpoints[epIdx];
      const fetchPayload = useServerProxy
        ? JSON.stringify({ model, requestBody: normalizedBody })
        : JSON.stringify(normalizedBody);
      let res = await fetchWithTimeout(
        buildUrl(model),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: fetchPayload
        },
        Math.min(PER_FETCH_TIMEOUT_MS, remainingMs)
      );

      // Thử lại nhanh 1 lần nếu gặp quá tải tạm thời 503 từ Google AI Studio
      if (res.status === 503 && (deadline - Date.now()) > 4000) {
        await new Promise(r => setTimeout(r, 1200));
        const retryRemain = deadline - Date.now();
        if (retryRemain > 1000) {
          res = await fetchWithTimeout(
            buildUrl(model),
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: fetchPayload
            },
            Math.min(PER_FETCH_TIMEOUT_MS, retryRemain)
          );
        }
      }

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
        if (text.trim()) {
          cachedWorkingGeminiModel = model;
          cachedWorkingEndpointIdx = epIdx;
          return { ok: true, text: text.trim(), model, provider: 'Google Gemini' };
        }
      }
      lastStatus = res.status;
      const errStatus = data?.error?.status || '';
      lastErrMsg = data?.error?.message || `HTTP ${res.status}`;

      // Ghi nhớ endpoint bị tắt (vd Vertex AI 403 SERVICE_DISABLED) để không gọi lại gây lỗi Console
      if (res.status === 403 && /SERVICE_DISABLED|has not been used in project|is disabled/i.test(`${errStatus} ${lastErrMsg}`)) {
        disabledGeminiEndpoints.add(epIdx);
        allEndpointsInvalidKey = false;
        continue;
      }

      // Gặp lỗi 429 / RESOURCE_EXHAUSTED -> ghi nhớ model này hết lượt trong phiên, không thử lại
      if (isQuotaExhaustedError(res.status, errStatus, lastErrMsg)) {
        exhaustedGeminiModels.add(model);
        if (cachedWorkingGeminiModel === model) cachedWorkingGeminiModel = null;
        anyQuotaExhausted = true;
        errors.push(`Gemini (${model}): Hết lượt (${res.status} ${errStatus || 'RESOURCE_EXHAUSTED'}).`);
        return { ok: false, status: res.status, isInvalidKey: false, isQuotaExhausted: true };
      }

      const thisInvalidKey = (res.status === 400 || res.status === 401 || res.status === 403) && /api[_ ]?key\s+not\s+valid|unauthenticated|invalid\s+api\s+key/i.test(lastErrMsg);
      if (!thisInvalidKey) {
        allEndpointsInvalidKey = false;
      }

      const suggestedMatches = [...lastErrMsg.matchAll(/use\s+models\/([a-zA-Z0-9._-]+)/gi)];
      for (const sm of suggestedMatches) {
        if (sm[1] && !STALE_GEMINI_MODELS.has(sm[1]) && !tried.has(sm[1]) && !exhaustedGeminiModels.has(sm[1]) && !candidates.includes(sm[1])) {
          candidates.unshift(sm[1]);
        }
      }

      // Nếu generativelanguage trả 404 (sai tên model) hoặc 503 (quá tải tạm thời) -> không nhảy sang Vertex AI Express
      if (epIdx === 0 && (res.status === 404 || res.status === 503)) {
        break;
      }
    }

    errors.push(`Gemini (${model}): ${lastErrMsg}`);
    return { ok: false, status: lastStatus, isInvalidKey: allEndpointsInvalidKey };
  };

  while (candidates.length > 0 && attempts < MAX_MODEL_ATTEMPTS) {
    if (Date.now() >= deadline) {
      timedOut = true;
      break;
    }
    const nextModel = candidates.shift();
    if (tried.has(nextModel) || exhaustedGeminiModels.has(nextModel)) continue;
    attempts++;
    try {
      const attempt = await tryOneModel(nextModel);
      if (attempt.ok) return attempt;
      if (attempt.isInvalidKey) {
        return { ok: false, error: errors[errors.length - 1] };
      }
      if (attempt.timedOut) {
        timedOut = true;
        break;
      }
    } catch (e) {
      if (e?.isTimeout) {
        errors.push(`Gemini (${nextModel}): ${e.message}`);
        if (Date.now() >= deadline) {
          timedOut = true;
          break;
        }
      } else {
        errors.push(`Gemini (${nextModel}): ${e.message}`);
      }
    }
  }

  // Bước dự phòng cuối: chỉ tự dò danh sách model khi CHƯA hết lượt, chưa quá 30s, chưa thử đủ 3 model và không dùng proxy
  const skipDiscovery = useServerProxy || anyQuotaExhausted || exhaustedGeminiModels.size > 0 || timedOut || attempts >= MAX_MODEL_ATTEMPTS || Date.now() >= deadline;
  if (!skipDiscovery) {
    try {
      const remainingMs = deadline - Date.now();
      const listRes = await fetchWithTimeout(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(cleanKey)}`,
        {},
        Math.min(PER_FETCH_TIMEOUT_MS, remainingMs)
      );
      if (listRes.ok) {
        const listData = await listRes.json();
        const available = (listData.models || [])
          .filter(m =>
            Array.isArray(m.supportedGenerationMethods) &&
            m.supportedGenerationMethods.includes('generateContent') &&
            !/embedding|imagen|veo|tts|aqa|audio|robotics/i.test(m.name || '')
          )
          .map(m => String(m.name || '').replace(/^models\//i, ''))
          .filter(name => name && !tried.has(name) && !exhaustedGeminiModels.has(name));

        available.sort((a, b) => {
          const aFlash = a.includes('flash') && !a.includes('lite') ? 1 : 0;
          const bFlash = b.includes('flash') && !b.includes('lite') ? 1 : 0;
          if (bFlash !== aFlash) return bFlash - aFlash;
          return b.localeCompare(a, undefined, { numeric: true });
        });

        const remainingSlots = Math.max(0, MAX_MODEL_ATTEMPTS - attempts);
        for (const discovered of available.slice(0, remainingSlots)) {
          if (Date.now() >= deadline) {
            timedOut = true;
            break;
          }
          attempts++;
          const attempt = await tryOneModel(discovered);
          if (attempt.ok) return attempt;
          if (attempt.isQuotaExhausted || attempt.timedOut) break;
        }
      }
    } catch (e) {
      if (e?.isTimeout) timedOut = true;
      console.warn('Gemini dynamic model discovery failed:', e);
    }
  }

  return {
    ok: false,
    exhausted: anyQuotaExhausted || exhaustedGeminiModels.size > 0,
    timedOut,
    error: errors[0] || (timedOut ? 'Gemini quá thời gian chờ (30s).' : 'Không kết nối được Gemini API.')
  };
}

/**
 * Hàm gọi hội thoại nhiều lượt (Multi-turn Chat) với Google Gemini
 */
export async function callGeminiChat(reqPayload, config) {
  const { systemInstruction = '', history = [], userMessage = '' } =
    typeof reqPayload === 'string' ? { userMessage: reqPayload } : reqPayload;

  if (!config || config.aiProvider === 'local' || (!config.geminiApiKey?.trim() && !_serverGeminiConfigured)) {
    return { ok: false, error: 'Chưa cấu hình Google Gemini API Key.' };
  }

  const geminiContents = [
    ...history.map(m => ({
      role: m.role === 'ai' ? 'model' : 'user',
      parts: [{ text: String(m.text || '') }]
    })),
    { role: 'user', parts: [{ text: userMessage }] }
  ];

  const gemRes = await callGeminiWithAutoModel(
    config.geminiApiKey,
    config.geminiModel || DEFAULT_GEMINI_MODEL,
    {
      ...(systemInstruction ? { systemInstruction: { parts: [{ text: systemInstruction }] } } : {}),
      contents: geminiContents,
      generationConfig: { temperature: 0.25, maxOutputTokens: 1800 }
    }
  );

  if (gemRes.ok) {
    return {
      ok: true,
      text: gemRes.text,
      provider: gemRes.provider,
      resolvedGeminiModel: gemRes.model
    };
  }

  return {
    ok: false,
    exhausted: !!gemRes.exhausted,
    timedOut: !!gemRes.timedOut,
    error: gemRes.error || 'Không kết nối được Google Gemini API.'
  };
}

/**
 * Kiểm tra kết nối trực tiếp tới Google Gemini API (dùng cho trang Quản trị viên Admin)
 */
export async function testAIConnection(config) {
  const key = String(config?.geminiApiKey || '').trim();
  const useProxy = !key && _serverGeminiConfigured;
  if ((!key && !useProxy) || config?.aiProvider === 'local') {
    return {
      ok: false,
      error: 'Chưa có khóa Google Gemini API (hoặc đang chọn chế độ Local). Vui lòng dán mã Gemini API Key (AQ.... hoặc AIza...) rồi thử lại.'
    };
  }
  if (!useProxy && !(key.startsWith('AQ.') || key.startsWith('AIza') || key.length >= 25)) {
    return {
      ok: false,
      error: 'Định dạng khóa chưa đúng chuẩn Google Gemini API (khóa hợp lệ bắt đầu bằng "AQ." hoặc "AIza"). Vui lòng kiểm tra lại.'
    };
  }
  const start = performance.now();
  const res = await callGeminiChat({
    systemInstruction: 'Bạn là Trợ lý Hướng nghiệp AI Gemini của Trường Đại học Văn Lang. Hãy trả lời đúng 1 câu ngắn bằng tiếng Việt xác nhận kết nối thành công.',
    history: [],
    userMessage: 'Xin chào, hãy xác nhận kết nối Google Gemini API hoạt động tốt!'
  }, config);
  const ms = Math.round(performance.now() - start);
  if (res.ok) {
    return {
      ok: true,
      provider: res.provider,
      resolvedGeminiModel: res.resolvedGeminiModel || null,
      latencyMs: ms,
      sampleReply: res.text
    };
  }
  return { ok: false, error: res.error || 'Không thể kết nối tới Google Gemini API. Vui lòng kiểm tra lại API Key.' };
}
