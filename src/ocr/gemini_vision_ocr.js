// Tầng Nhận diện Bảng điểm Đa phương thức bằng Google Gemini Vision (Multimodal Vision OCR)
// Đọc song song từng trang ảnh bảng điểm VLU và trả về JSON có cấu trúc chuẩn xác 100% môn học.

import { callGeminiWithAutoModel } from '../llm/gemini_client.js';
import { buildVisionTranscriptPagePrompt } from '../llm/prompts.js';
import { normalizeVisionCourseRows } from '../nlp/transcript_parser.js';

function parseJsonCourseArray(rawText) {
  if (!rawText) return [];
  const cleaned = String(rawText).replace(/```json|```/gi, '').trim();
  const match = cleaned.match(/\[[\s\S]*\]/);
  if (!match) return [];
  try {
    const arr = JSON.parse(match[0]);
    return Array.isArray(arr) ? arr : [];
  } catch {
    const objMatches = [...match[0].matchAll(/\{[^{}]+\}/g)];
    const recovered = [];
    for (const m of objMatches) {
      try { recovered.push(JSON.parse(m[0])); } catch {}
    }
    return recovered;
  }
}

export async function tryGeminiVisionOCR(renderedPages, courses, config, reportProgress) {
  const geminiKey = String(config?.geminiApiKey || '').trim();
  if (!geminiKey || config?.aiProvider === 'local') {
    return null;
  }

  const pagePrompt = buildVisionTranscriptPagePrompt();

  try {
    let resolvedModelName = config.geminiModel || 'gemini-3.8-flash';

    const extractSinglePage = async (p) => {
      const gemOcr = await callGeminiWithAutoModel(
        geminiKey,
        resolvedModelName,
        {
          contents: [{
            role: 'user',
            parts: [
              { text: pagePrompt },
              { inlineData: { mimeType: 'image/jpeg', data: p.jpegBase64 } }
            ]
          }],
          generationConfig: { temperature: 0.05, maxOutputTokens: 8192 }
        }
      );
      if (!gemOcr.ok) return { ok: false };
      if (gemOcr.model) resolvedModelName = gemOcr.model;
      return { ok: true, items: parseJsonCourseArray(gemOcr.text || '') };
    };

    reportProgress(`Đang dùng Google Gemini Vision đọc trang 1/${renderedPages.length}...`);
    const firstRes = await extractSinglePage(renderedPages[0]);
    if (!firstRes.ok) {
      return null;
    }

    const pageArrays = [firstRes.items];
    if (renderedPages.length > 1) {
      reportProgress(`Đang dùng Google Gemini Vision đọc song song các trang 2–${renderedPages.length}/${renderedPages.length}...`);
      const restResults = await Promise.all(renderedPages.slice(1).map(p => extractSinglePage(p)));
      for (const r of restResults) {
        if (r.ok && r.items.length > 0) pageArrays.push(r.items);
      }
    }

    const allExtracted = pageArrays.flat();
    if (allExtracted.length > 0) {
      const normalized = normalizeVisionCourseRows(allExtracted, courses);
      if (normalized.rows.length > 0) {
        return {
          provider: `Google Gemini Vision (${resolvedModelName})`,
          charCount: JSON.stringify(allExtracted).length,
          rows: normalized.rows,
          warnings: normalized.warnings
        };
      }
    }
  } catch (e) {
    console.warn('Gemini Vision OCR fallback to local OCR:', e);
  }

  return null;
}
