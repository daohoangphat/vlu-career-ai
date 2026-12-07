// Tầng Kết nối Mô hình Ngôn ngữ Lớn & Thị giác Đa phương thức (Google Gemini API Client)
// Đảm nhiệm toàn bộ giao tiếp HTTP REST với Google AI Studio (generativelanguage) & Vertex AI Express (aiplatform),
// tự động chuẩn hóa payload role, tự nâng cấp phiên bản model mới nhất và kiểm tra kết nối cho Admin.

let cachedWorkingGeminiModel = null;
let cachedWorkingEndpointIdx = 0;

/**
 * Kiểm tra xem Quản trị viên (Admin) đã cấu hình khóa Google Gemini API hay chưa
 */
export function hasLiveAIConfigured(config) {
  if (!config || config.aiProvider === 'local') return false;
  return !!String(config.geminiApiKey || '').trim();
}

export function getActiveAIProviderLabel(config) {
  if (!hasLiveAIConfigured(config)) return 'Local RAG Engine (Chưa gắn Gemini API Key)';
  return `Google Gemini (${String(config.geminiModel || 'gemini-3.8-flash').replace(/^models\//i, '')})`;
}

/**
 * Gọi Google Gemini generateContent (tương thích 100% cả khóa chuẩn mới AQ.... lẫn AIza...):
 * 1. Tự động chuẩn hóa role: "user" cho toàn bộ phần tử contents
 * 2. Hỗ trợ song song endpoint Google AI Studio và Google Cloud Vertex AI Express
 * 3. Tự động dò danh sách model khả dụng thực tế từ tài khoản nếu model cấu hình bị đổi tên
 */
export async function callGeminiWithAutoModel(apiKey, preferredModel, requestBody) {
  const cleanKey = String(apiKey || '').trim();
  const cleanPreferred = String(preferredModel || 'gemini-3.8-flash').replace(/^models\//i, '').trim();

  const isValidGeminiKeyFormat = (k) => k.startsWith('AIza') || k.startsWith('AQ.') || k.length >= 25;
  if (!isValidGeminiKeyFormat(cleanKey)) {
    return { ok: false, error: 'Khóa Google Gemini API không hợp lệ (cần bắt đầu bằng AQ. hoặc AIza...).' };
  }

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
    if (c && !candidates.includes(c)) candidates.push(c);
  };

  if (cachedWorkingGeminiModel) pushUnique(cachedWorkingGeminiModel);
  pushUnique(cleanPreferred);
  pushUnique('gemini-3.8-flash');
  pushUnique('gemini-2.5-flash');
  pushUnique('gemini-3-flash-preview');
  pushUnique('gemini-2.0-flash');
  pushUnique('gemini-2.5-pro');
  pushUnique('gemini-flash-latest');

  const baseEndpoints = [
    (m) => `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(cleanKey)}`,
    ...(cleanKey.startsWith('AQ.')
      ? [(m) => `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(cleanKey)}`]
      : [])
  ];

  const endpointOrder = baseEndpoints.map((_, idx) => idx);
  if (cachedWorkingEndpointIdx > 0 && cachedWorkingEndpointIdx < baseEndpoints.length) {
    endpointOrder.sort((a, b) => (a === cachedWorkingEndpointIdx ? -1 : b === cachedWorkingEndpointIdx ? 1 : 0));
  }

  const tried = new Set();
  const errors = [];

  const tryOneModel = async (model) => {
    tried.add(model);
    let lastStatus = 0;
    let lastErrMsg = '';
    let allEndpointsInvalidKey = true;

    for (const epIdx of endpointOrder) {
      const buildUrl = baseEndpoints[epIdx];
      const res = await fetch(buildUrl(model), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(normalizedBody)
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
        if (text.trim()) {
          cachedWorkingGeminiModel = model;
          cachedWorkingEndpointIdx = epIdx;
          return { ok: true, text: text.trim(), model, provider: `Google Gemini (${model})` };
        }
      }
      lastStatus = res.status;
      lastErrMsg = data?.error?.message || `HTTP ${res.status}`;

      const thisInvalidKey = (res.status === 400 || res.status === 401 || res.status === 403) && /api[_ ]?key\s+not\s+valid|unauthenticated|invalid\s+api\s+key/i.test(lastErrMsg);
      if (!thisInvalidKey) {
        allEndpointsInvalidKey = false;
      }

      const suggestedMatches = [...lastErrMsg.matchAll(/use\s+models\/([a-zA-Z0-9._-]+)/gi)];
      for (const sm of suggestedMatches) {
        if (sm[1] && !tried.has(sm[1]) && !candidates.includes(sm[1])) {
          candidates.unshift(sm[1]);
        }
      }
    }

    errors.push(`Gemini (${model}): ${lastErrMsg}`);
    return { ok: false, status: lastStatus, isInvalidKey: allEndpointsInvalidKey };
  };

  while (candidates.length > 0) {
    const nextModel = candidates.shift();
    if (tried.has(nextModel)) continue;
    try {
      const attempt = await tryOneModel(nextModel);
      if (attempt.ok) return attempt;
      if (attempt.isInvalidKey) {
        return { ok: false, error: errors[errors.length - 1] };
      }
    } catch (e) {
      errors.push(`Gemini (${nextModel}): ${e.message}`);
    }
  }

  // Bước dự phòng cuối: Tự động truy vấn danh sách model khả dụng trực tiếp từ Google API
  try {
    const listRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(cleanKey)}`);
    if (listRes.ok) {
      const listData = await listRes.json();
      const available = (listData.models || [])
        .filter(m =>
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes('generateContent') &&
          !/embedding|imagen|veo|tts|aqa|audio|robotics/i.test(m.name || '')
        )
        .map(m => String(m.name || '').replace(/^models\//i, ''))
        .filter(name => name && !tried.has(name));

      available.sort((a, b) => {
        const aFlash = a.includes('flash') && !a.includes('lite') ? 1 : 0;
        const bFlash = b.includes('flash') && !b.includes('lite') ? 1 : 0;
        if (bFlash !== aFlash) return bFlash - aFlash;
        return b.localeCompare(a, undefined, { numeric: true });
      });

      for (const discovered of available.slice(0, 3)) {
        const attempt = await tryOneModel(discovered);
        if (attempt.ok) return attempt;
      }
    }
  } catch (e) {
    console.warn('Gemini dynamic model discovery failed:', e);
  }

  return { ok: false, error: errors[0] || 'Không kết nối được Gemini API.' };
}

/**
 * Hàm gọi hội thoại nhiều lượt (Multi-turn Chat) với Google Gemini
 */
export async function callGeminiChat(reqPayload, config) {
  const { systemInstruction = '', history = [], userMessage = '' } =
    typeof reqPayload === 'string' ? { userMessage: reqPayload } : reqPayload;

  if (!config || config.aiProvider === 'local' || !config.geminiApiKey?.trim()) {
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
    config.geminiModel || 'gemini-3.8-flash',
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

  return { ok: false, error: gemRes.error || 'Không kết nối được Google Gemini API.' };
}

/**
 * Kiểm tra kết nối trực tiếp tới Google Gemini API (dùng cho trang Quản trị viên Admin)
 */
export async function testAIConnection(config) {
  const key = String(config?.geminiApiKey || '').trim();
  if (!key || config?.aiProvider === 'local') {
    return {
      ok: false,
      error: 'Chưa có khóa Google Gemini API (hoặc đang chọn chế độ Local). Vui lòng dán mã Gemini API Key (AQ.... hoặc AIza...) rồi thử lại.'
    };
  }
  if (!(key.startsWith('AQ.') || key.startsWith('AIza') || key.length >= 25)) {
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
