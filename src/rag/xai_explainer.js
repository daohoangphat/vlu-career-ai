// Tầng Trí tuệ Nhân tạo Giải thích được (Explainable AI — XAI 3-Layer Grounded Explainer)
// Kết hợp Truy xuất lai Hybrid BM25 + E5 với Google Gemini và bộ tổng hợp xác định cục bộ (0% ảo giác)
// để giải thích Vì sao Phù hợp / Chưa phù hợp & Căn cứ 3 tầng.

import { hasLiveAIConfigured, callGeminiChat } from '../llm/gemini_client.js';
import { GEMINI_SYSTEM_INSTRUCTIONS, buildStrictJobPrompt } from '../llm/prompts.js';
import { retrieveEvidenceHybrid } from './vector_store.js';

export async function generateJobExplanation(jobRec, profileMap, registry, config) {
  // Luôn truy xuất bằng chứng lai Hybrid BM25 + E5 trước để dùng cho cả Gemini lẫn chế độ cục bộ
  const gapNames = (jobRec.gaps || [])
    .slice(0, 5)
    .map(g => g.skill?.nameVi || g.skillName || '')
    .filter(Boolean);
  const strengthNames = (jobRec.strengths || [])
    .slice(0, 3)
    .map(s => s.skill?.nameVi || '')
    .filter(Boolean);
  const hybridQuery = [jobRec.role?.title || '', ...gapNames, ...strengthNames].filter(Boolean).join(' ');
  const retrieved = await retrieveEvidenceHybrid(hybridQuery, registry, 6, {
    ...config,
    majorId: jobRec.role?.majorId && jobRec.role.majorId !== 'ALL' ? jobRec.role.majorId : null
  });

  // 1. Nếu Admin đã kết nối Google Gemini API -> gọi Gemini diễn giải dựa trên bằng chứng Hybrid BM25 + E5
  if (hasLiveAIConfigured(config)) {
    const prompt = buildStrictJobPrompt(jobRec, retrieved);
    const live = await callGeminiChat({
      systemInstruction: GEMINI_SYSTEM_INSTRUCTIONS.jobExplainer,
      history: [],
      userMessage: prompt
    }, config);
    if (live.ok) {
      return {
        text: live.text,
        provider: live.provider,
        retrievalMode: retrieved.mode || 'bm25',
        retrievedCount: retrieved.length
      };
    }
  }

  // 2. Chế độ cục bộ xác định + Bằng chứng truy xuất lai Hybrid BM25 + E5 (0% ảo giác)
  const { role, fitScore, verdict, verdictSummary, suitabilityReasons, nonSuitabilityReasons, essentialMetCount, essentialTotal, lostEssentialPct } = jobRec;
  const lines = [];

  lines.push(`**1. Kết luận đánh giá (${verdict.label} — ${fitScore}%):** ${verdictSummary}`);

  if (suitabilityReasons.length > 0) {
    lines.push(`\n**2. Vì sao PHÙ HỢP (Các yếu tố cộng điểm & căn cứ học thuật):**`);
    for (const r of suitabilityReasons.slice(0, 3)) {
      const cloTag = r.basisClo ? `[CLO:${r.basisClo.cloId}]` : '';
      lines.push(`• **${r.skillName}** (+${r.fitContributionPct}% Fit · mức ${r.currentLevel}/${r.requiredLevel}) [KSA:${r.skillId}] ${cloTag}: ${r.basisTranscript}`);
    }
  } else {
    lines.push(`\n**2. Điểm phù hợp hiện tại:** Bảng điểm PDF của bạn chưa có kỹ năng nào đạt ngưỡng ≥ 65% yêu cầu của vị trí **${role.shortTitle}**.`);
  }

  if (nonSuitabilityReasons.length > 0) {
    lines.push(`\n**3. Vì sao CHƯA / KHÔNG PHÙ HỢP ở các tiêu chí còn lại (Yếu tố trừ điểm & bằng chứng thị trường):**`);
    for (const g of nonSuitabilityReasons.slice(0, 4)) {
      const jdRef = g.sampleJdId ? `[${g.sampleJdId}]` : '';
      const cloTag = g.basisClo ? `[CLO:${g.basisClo.cloId}]` : '';
      lines.push(`• **${g.skillName}** (${g.failureLabel} · làm mất **-${g.fitPenaltyPct}%** Fit) [KSA:${g.skillId}] ${cloTag} ${jdRef}: ${g.basisTranscript} *Căn cứ thị trường:* ${g.prevalence}% / ${role.jdCount} JD đòi hỏi mức ${g.requiredLevel}/3.0.`);
    }
  }

  const jdFirst = role.sampleJDs?.[0];
  lines.push(`\n**4. Hệ thống dựa vào đâu để đưa ra kết luận này?**`);
  lines.push(`• **Căn cứ 1 (Bảng điểm PDF của bạn):** Quy đổi trực tiếp điểm hệ 10 của từng học phần đã học và xác nhận.`);
  lines.push(`• **Căn cứ 2 (Đề cương & Chuẩn đầu ra CLO VLU):** Đối chiếu đóng góp học phần qua ma trận CLO theo thang năng lực Bloom.`);
  lines.push(`• **Căn cứ 3 (Kho thị trường & Chuẩn quốc tế):** Đối chiếu xác định trên **${role.jdCount} tin tuyển dụng** (${role.sources?.topdev || 0} TopDev, ${role.sources?.vietjobs || role.jdCount} VietJobs/Doanh nghiệp), tỷ lệ đạt kỹ năng cốt lõi **${essentialMetCount}/${essentialTotal}** (mất -${lostEssentialPct}% từ nhóm cốt lõi) ${jdFirst ? `[${jdFirst.id}]` : ''}.`);

  // Đính kèm các mảnh bằng chứng truy xuất ngữ nghĩa bằng Hybrid BM25 + E5
  if (retrieved.length > 0) {
    lines.push(`\n**5. Bằng chứng RAG truy xuất bổ trợ (${retrieved.mode === 'hybrid' ? 'Hybrid BM25 + e5' : 'BM25'}):**`);
    for (const ev of retrieved.slice(0, 3)) {
      const cosTxt = ev.cosineScore != null ? ` · cosine e5: ${ev.cosineScore}` : '';
      const snippet = String(ev.content || '').slice(0, 145);
      lines.push(`• **${ev.title}** [${ev.tag}]${cosTxt}: ${snippet}${String(ev.content || '').length > 145 ? '…' : ''}`);
    }
  }

  return {
    text: lines.join('\n'),
    provider: retrieved.mode === 'hybrid'
      ? 'Local XAI + Hybrid BM25 & e5'
      : 'Local RAG Engine (Deterministic XAI)',
    retrievalMode: retrieved.mode || 'bm25',
    retrievedCount: retrieved.length
  };
}
