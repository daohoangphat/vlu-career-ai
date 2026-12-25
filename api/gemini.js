// Vercel Serverless Function: Proxy bảo mật cho Google Gemini API (api/gemini.js)
// Khóa GEMINI_API_KEY được lưu trong Vercel Environment Variables, tuyệt đối không lộ ra trình duyệt.

const ALLOWED_MODELS = new Set([
  'gemini-3.5-flash-lite',
  'gemini-flash-latest',
  'gemini-3-flash-preview',
  'gemini-2.5-pro',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite'
]);

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store'
};

export async function GET() {
  const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
  return new Response(
    JSON.stringify({
      ok: true,
      configured: apiKey.length >= 20,
      provider: 'Google Gemini'
    }),
    { status: 200, headers: JSON_HEADERS }
  );
}

export async function POST(request) {
  const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return new Response(
      JSON.stringify({ ok: false, error: 'Chưa cấu hình GEMINI_API_KEY trên Vercel Environment Variables.' }),
      { status: 503, headers: JSON_HEADERS }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch (err) {
    console.error('[api/gemini] Invalid JSON body:', err);
    return new Response(
      JSON.stringify({ ok: false, error: 'Payload JSON không hợp lệ.' }),
      { status: 400, headers: JSON_HEADERS }
    );
  }

  const rawModel = String(body?.model || 'gemini-3.5-flash-lite').replace(/^models\//i, '').trim();
  const model = ALLOWED_MODELS.has(rawModel) || /^gemini-[a-z0-9._-]+$/i.test(rawModel)
    ? rawModel
    : 'gemini-3.5-flash-lite';
  const requestBody = body?.requestBody;
  if (!requestBody || typeof requestBody !== 'object') {
    return new Response(
      JSON.stringify({ ok: false, error: 'Thiếu requestBody gửi tới Gemini.' }),
      { status: 400, headers: JSON_HEADERS }
    );
  }

  const endpoints = [
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    ...(apiKey.startsWith('AQ.')
      ? [`https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`]
      : [])
  ];

  let lastStatus = 502;
  let lastPayload = { error: { message: 'Không thể kết nối tới Google Gemini API.' } };

  for (const url of endpoints) {
    try {
      const upstream = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody)
      });
      const data = await upstream.json().catch(() => ({}));
      if (upstream.ok) {
        return new Response(JSON.stringify(data), { status: 200, headers: JSON_HEADERS });
      }
      lastStatus = upstream.status;
      lastPayload = data;
      // Chỉ fallback sang Vertex Express nếu không phải 404/429/503
      if (upstream.status === 404 || upstream.status === 429 || upstream.status === 503) {
        break;
      }
    } catch (err) {
      console.error('[api/gemini] Upstream fetch failed:', err);
      lastStatus = 502;
      lastPayload = { error: { message: err?.message || 'Lỗi kết nối Gemini.' } };
    }
  }

  return new Response(JSON.stringify(lastPayload), { status: lastStatus, headers: JSON_HEADERS });
}
