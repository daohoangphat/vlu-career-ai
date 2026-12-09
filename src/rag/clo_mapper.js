// Tầng Đề xuất Ánh xạ CLO -> Kỹ năng chuẩn bằng e5 (+ Google Gemini nếu có khóa API)
// Quy trình:
//   1. Lọc các CLO chưa có bất kỳ ánh xạ nào trong cloMappings.
//   2. Gọi service e5 (/suggest_clo_skills hoặc /suggest_clo_skills_batch) lấy 8 kỹ năng ứng viên gần nhất kèm cosine.
//   3. Nếu có khóa Gemini: gửi CLO + 8 ứng viên cho Gemini chọn tối đa 3 kỹ năng (mức 1-3 + lý do), gắn nhãn model "e5+gemini".
//   4. Nếu không có Gemini (hoặc Gemini lỗi): lấy tối đa 2 ứng viên cosine cao nhất >= e5Threshold, mức = 2, gắn nhãn model "e5".
//   5. Tất cả ánh xạ mới đều mang status "pending" để Chuyên gia kiểm duyệt (HITL).

import { hasLiveAIConfigured, callGeminiChat } from '../llm/gemini_client.js';
import { buildCloSkillSelectionPrompt } from '../llm/prompts.js';
import { isE5Available, e5SuggestCloSkills, e5SuggestCloSkillsBatch } from './e5_client.js';

const E5_BATCH_SIZE = 16;
const GEMINI_CLO_BATCH_SIZE = 6;
const TOP_K_CANDIDATES = 8;

/**
 * Tách và parse mảng JSON an toàn từ phản hồi văn bản của Gemini
 */
function parseGeminiJsonArray(rawText) {
  const txt = String(rawText || '').trim();
  if (!txt) return null;
  const cleaned = txt.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    const direct = JSON.parse(cleaned);
    if (Array.isArray(direct)) return direct;
  } catch {}
  const start = cleaned.indexOf('[');
  const end = cleaned.lastIndexOf(']');
  if (start !== -1 && end > start) {
    try {
      const sliced = JSON.parse(cleaned.slice(start, end + 1));
      if (Array.isArray(sliced)) return sliced;
    } catch {}
  }
  return null;
}

/**
 * Liệt kê tất cả các CLO chưa có ánh xạ nào trong cloMappings
 */
export function findUnmappedClos(courses = [], cloMappings = []) {
  // Bỏ qua ánh xạ đã lỗi thời (status === 'deprecated', mã kỹ năng cũ) khi xác định CLO chưa có ánh xạ
  const mappedIds = new Set((cloMappings || []).filter(m => m.status !== 'deprecated').map(m => m.cloId));
  const out = [];
  for (const c of (courses || [])) {
    for (const clo of (c.clos || [])) {
      if (!mappedIds.has(clo.id)) {
        out.push({
          cloId: clo.id,
          cloText: clo.text,
          bloom: clo.bloom || '',
          courseCode: c.code,
          courseName: c.name,
          majorId: c.majorId || 'cntt_httt'
        });
      }
    }
  }
  return out;
}

/**
 * Fallback thuần e5: lấy tối đa 2 ứng viên có cosine cao nhất >= threshold, mức = 2
 */
function pickByE5Only(item, candidates, threshold) {
  const picked = (candidates || [])
    .filter(c => Number(c.score) >= threshold)
    .slice(0, 2);

  return picked.map(cand => ({
    cloId: item.cloId,
    skillId: cand.skill_id,
    level: 2,
    confidence: +Number(cand.score).toFixed(4),
    model: 'e5',
    status: 'pending',
    reason: `Đề xuất tự động bằng vector ngữ nghĩa e5 (cosine = ${Number(cand.score).toFixed(3)} ≥ ngưỡng ${threshold}).`
  }));
}

/**
 * Chạy đề xuất ánh xạ cho toàn bộ CLO chưa có ánh xạ
 */
export async function suggestMappingsForUnmappedClos({
  courses = [],
  cloMappings = [],
  config = {},
  onProgress = null
} = {}) {
  const report = (msg) => {
    if (typeof onProgress === 'function') {
      try { onProgress(msg); } catch {}
    }
  };

  const unmapped = findUnmappedClos(courses, cloMappings);
  if (unmapped.length === 0) {
    return {
      ok: true,
      unmappedCount: 0,
      mappedCloCount: 0,
      mappings: [],
      geminiUsedCount: 0,
      e5OnlyCount: 0,
      skippedBelowThresholdCount: 0
    };
  }

  report('Đang kiểm tra kết nối service e5...');
  const e5Ok = await isE5Available(true);
  if (!e5Ok) {
    return {
      ok: false,
      error: 'Service e5 chưa bật (cổng 8090). Hãy chạy ai_service\\chay_e5.bat rồi thử lại.'
    };
  }

  const threshold = Number(config?.e5Threshold ?? 0.72);
  const useGemini = hasLiveAIConfigured(config);

  // Bước 1: Gọi e5 lấy 8 kỹ năng ứng viên cho từng CLO (chia lô 16 CLO để tiết kiệm RAM CPU)
  const itemsWithCandidates = [];
  for (let i = 0; i < unmapped.length; i += E5_BATCH_SIZE) {
    const slice = unmapped.slice(i, i + E5_BATCH_SIZE);
    report(`Đang truy xuất top-8 kỹ năng bằng e5 (${Math.min(i + slice.length, unmapped.length)}/${unmapped.length} CLO)...`);

    let batchRes = await e5SuggestCloSkillsBatch(
      slice.map(it => ({
        clo_text: it.cloText,
        course_name: it.courseName,
        top_k: TOP_K_CANDIDATES,
        major_id: it.majorId
      }))
    );

    // Dự phòng: gọi lần lượt /suggest_clo_skills nếu endpoint batch không khả dụng
    if (!Array.isArray(batchRes) || batchRes.length !== slice.length) {
      batchRes = [];
      for (const it of slice) {
        const single = await e5SuggestCloSkills(it.cloText, it.courseName, TOP_K_CANDIDATES, it.majorId);
        if (!Array.isArray(single)) {
          return {
            ok: false,
            error: 'Mất kết nối tới service e5 trong quá trình gợi ý kỹ năng.'
          };
        }
        batchRes.push(single);
      }
    }

    slice.forEach((it, idx) => {
      itemsWithCandidates.push({ ...it, candidates: batchRes[idx] || [] });
    });
  }

  // Bước 2: Nếu có khóa Gemini -> nhờ Gemini chọn tối đa 3 kỹ năng (mức 1-3 + lý do); nếu không -> dùng e5 thuần
  const rawMappings = [];
  let geminiUsedCount = 0;
  let e5OnlyCount = 0;
  let skippedBelowThresholdCount = 0;

  if (useGemini) {
    for (let i = 0; i < itemsWithCandidates.length; i += GEMINI_CLO_BATCH_SIZE) {
      const batch = itemsWithCandidates.slice(i, i + GEMINI_CLO_BATCH_SIZE);
      report(`Đang dùng Gemini lọc ứng viên e5 (${Math.min(i + batch.length, itemsWithCandidates.length)}/${itemsWithCandidates.length} CLO)...`);

      const prompt = buildCloSkillSelectionPrompt(batch);
      const gemRes = await callGeminiChat({
        systemInstruction: 'Bạn là chuyên gia thẩm định chuẩn đầu ra đào tạo. Luôn trả về đúng một JSON array hợp lệ, không thêm giải thích bên ngoài.',
        history: [],
        userMessage: prompt
      }, config);

      const parsed = gemRes.ok ? parseGeminiJsonArray(gemRes.text) : null;
      const byCloId = new Map();
      if (Array.isArray(parsed)) {
        for (const entry of parsed) {
          if (entry && entry.cloId && Array.isArray(entry.mappings)) {
            byCloId.set(String(entry.cloId).trim(), entry.mappings);
          }
        }
      }

      for (const item of batch) {
        const candById = new Map((item.candidates || []).map(c => [c.skill_id, c]));
        if (parsed && byCloId.has(item.cloId)) {
          const pickedList = byCloId.get(item.cloId) || [];
          const seenSkills = new Set();
          let addedForClo = 0;
          for (const sel of pickedList) {
            if (addedForClo >= 3) break;
            const sid = String(sel?.skillId || '').trim();
            if (!sid || seenSkills.has(sid) || !candById.has(sid)) continue;
            seenSkills.add(sid);
            const cand = candById.get(sid);
            const level = Math.max(1, Math.min(3, Math.round(Number(sel?.level) || 2)));
            const reason = String(sel?.reason || '').trim()
              || `Gemini chọn từ top-8 ứng viên e5 (cosine = ${Number(cand.score).toFixed(3)}).`;
            rawMappings.push({
              cloId: item.cloId,
              skillId: sid,
              level,
              confidence: +Number(cand.score).toFixed(4),
              model: 'e5+gemini',
              status: 'pending',
              reason
            });
            addedForClo++;
          }
          geminiUsedCount++;
        } else {
          // Lô Gemini lỗi hoặc bỏ sót CLO -> dự phòng e5 thuần, gắn đúng nhãn "e5"
          const fb = pickByE5Only(item, item.candidates, threshold);
          if (fb.length > 0) {
            rawMappings.push(...fb);
            e5OnlyCount++;
          } else {
            skippedBelowThresholdCount++;
          }
        }
      }
    }
  } else {
    report(`Đang lọc tối đa 2 ứng viên e5 đạt ngưỡng ≥ ${threshold} cho mỗi CLO...`);
    for (const item of itemsWithCandidates) {
      const fb = pickByE5Only(item, item.candidates, threshold);
      if (fb.length > 0) {
        rawMappings.push(...fb);
        e5OnlyCount++;
      } else {
        skippedBelowThresholdCount++;
      }
    }
  }

  // Bước 3: Gắn mã định danh duy nhất cho từng ánh xạ mới
  const stamp = String(Date.now()).slice(-6);
  const existingIds = new Set((cloMappings || []).map(m => m.id));
  const mappings = rawMappings.map((m, idx) => {
    let id = `ME5_${stamp}_${idx + 1}`;
    let bump = 1;
    while (existingIds.has(id)) {
      id = `ME5_${stamp}_${idx + 1}_${bump++}`;
    }
    existingIds.add(id);
    return { id, ...m };
  });

  const mappedCloCount = new Set(mappings.map(m => m.cloId)).size;
  return {
    ok: true,
    unmappedCount: unmapped.length,
    mappedCloCount,
    mappings,
    geminiUsedCount,
    e5OnlyCount,
    skippedBelowThresholdCount
  };
}
