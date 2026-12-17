// Tầng Chatbot Tư vấn Hướng nghiệp RAG Đa lượt (Multi-turn Conversational RAG Agent & Intent Guardrail)
// Phối hợp Truy xuất Bằng chứng Lai (retrieveEvidenceHybrid: BM25 + e5) + Google Gemini Multi-turn Chat + Bộ định tuyến ý định xác định cục bộ.

import { hasLiveAIConfigured, callGeminiChat } from '../llm/gemini_client.js';
import { buildStrictChatSystemPrompt } from '../llm/prompts.js';
import { normalizeRagText, retrieveEvidenceHybrid } from './vector_store.js';
import { generateJobExplanation } from './xai_explainer.js';
import { RAG_RETRIEVAL_CONFIG, ROLE_INTENT_KEYWORDS } from '../data/rag_knowledge_config.js';
import { getPrefLabel, normalizeStudentMemory } from '../engine/memory.js';

function appendRetrievedEvidenceLines(lines, retrieved, limit = 3) {
  if (!Array.isArray(retrieved) || retrieved.length === 0) return;
  const modeLabel = retrieved.mode === 'hybrid' ? 'Hybrid BM25 + e5' : 'BM25';
  lines.push(`\n**Bằng chứng RAG truy xuất trực tiếp (${modeLabel}):**`);
  for (const ev of retrieved.slice(0, limit)) {
    const cosTxt = ev.cosineScore != null ? ` · cosine e5: ${ev.cosineScore}` : '';
    const snippet = String(ev.content || '').slice(0, 140);
    lines.push(`• **${ev.title}** [${ev.tag}]${cosTxt}: ${snippet}${String(ev.content || '').length > 140 ? '…' : ''}`);
  }
}

export async function askCareerChatbot(question, context) {
  const { jobRecs, profileMap, transcriptSummary, resources, registry, config, chatHistory = [], companionCtx = {} } = context;

  // Luôn truy xuất bằng chứng lai Hybrid BM25 + E5 một lần duy nhất cho mọi nhánh (Gemini lẫn cục bộ)
  const retrieved = await retrieveEvidenceHybrid(
    question,
    registry,
    Math.max(RAG_RETRIEVAL_CONFIG.chatTopK, RAG_RETRIEVAL_CONFIG.guardrailCheckTopK, 6),
    config
  );
  const retrievalMode = retrieved.mode || 'bm25';

  // 1. Nếu Admin đã cấu hình Google Gemini API -> gọi Gemini Multi-turn RAG với bằng chứng Hybrid BM25 + E5 + Trí nhớ dài hạn
  let geminiFallback = false;
  if (hasLiveAIConfigured(config)) {
    const systemInstruction = buildStrictChatSystemPrompt(
      jobRecs,
      profileMap,
      transcriptSummary,
      resources,
      retrieved,
      companionCtx,
      question
    );
    const recentTurns = chatHistory
      .filter(m => m && (m.role === 'user' || m.role === 'ai') && m.text)
      .slice(-RAG_RETRIEVAL_CONFIG.maxChatHistoryTurns);

    const live = await callGeminiChat({
      systemInstruction,
      history: recentTurns,
      userMessage: question
    }, config);

    if (live.ok) {
      return {
        text: live.text,
        provider: live.provider,
        retrievedCount: retrieved.length,
        retrievalMode
      };
    }
    geminiFallback = true;
    console.warn('Live Gemini chat failed, falling back to Local RAG Engine:', live.error);
  }

  const localProvider = geminiFallback
    ? (retrievalMode === 'hybrid'
      ? 'Local RAG + Hybrid e5 (Gemini tạm gián đoạn)'
      : 'Local RAG Engine (Gemini hết lượt/quá thời gian)')
    : (retrievalMode === 'hybrid'
      ? 'Local XAI + Hybrid BM25 & e5'
      : 'Local RAG Engine (Deterministic XAI)');

  const mem = normalizeStudentMemory(companionCtx?.memory);
  const rm = companionCtx?.progress?.roadmapSummary;
  const companionFooter = rm
    ? `\n\n**Đồng hành theo mục tiêu ${rm.targetRoleShort}** (${rm.doneCount}/${rm.totalSteps} bước xong · quỹ tự học ${getPrefLabel('weeklyHours', mem.preferences.weeklyHours).split('(')[0].trim()}): Bạn muốn mình chia nhỏ bước **${rm.nextPrioritySkill || 'tiếp theo'}** thành kế hoạch từng ngày trong tuần này không?`
    : `\n\n**Gợi ý nối tiếp** (theo mục tiêu *${getPrefLabel('shortTermGoal', mem.preferences.shortTermGoal)}*): Bạn muốn mình đi sâu vào kỹ năng hay chuẩn bị CV cho vị trí nào trước?`;

  // 2. Bộ định tuyến ngữ nghĩa cục bộ (Local Deterministic RAG Router — hỗ trợ mọi Khoa/Ngành VLU)
  const q = normalizeRagText(question);
  const top1 = jobRecs[0];
  const top2 = jobRecs[1] || top1;
  const top3 = jobRecs[2] || top2;
  const totalJdsCount = jobRecs.reduce((s, r) => s + (r.role.jdCount || 0), 0);

  const matchedRolesInQuery = jobRecs.filter(r => {
    const t = normalizeRagText(`${r.role.title} ${r.role.shortTitle}`);
    if (q.includes(normalizeRagText(r.role.shortTitle)) || q.includes(normalizeRagText(r.role.title))) return true;
    for (const intent of ROLE_INTENT_KEYWORDS) {
      if (r.role.id === intent.roleId && intent.keywords.some(kw => q.includes(kw))) return true;
    }
    return t.split(' ').filter(w => w.length > 4).some(w => q.includes(w));
  });
  const mentionedRole = matchedRolesInQuery[0] || null;

  // Ý định 1: So sánh 2 nghề bất kỳ
  if (q.includes('so sanh') || (q.includes('giua') && q.includes('va') && jobRecs.length >= 2)) {
    const rA = matchedRolesInQuery[0] || top1;
    const rB = matchedRolesInQuery.find(r => r.role.id !== rA.role.id) || (top2.role.id !== rA.role.id ? top2 : top1);

    const sA = rA.strengths[0];
    const sB = rB.strengths[0];
    const gA = rA.gaps[0];
    const gB = rB.gaps[0];

    const lines = [
      `**So sánh hai hướng nghề nghiệp dựa trên hồ sơ năng lực của bạn:**`,
      `\n**1. ${rA.role.title} — Độ phù hợp: ${rA.fitScore}%** (Hạng #${rA.rank} · ${rA.role.jdCount} JD)`,
      sA ? `• Điểm mạnh dẫn đầu: **${sA.skill.nameVi}** (${sA.currentLevel}/3.0) từ môn *${sA.sources[0]?.courseName || 'CTĐT'}* ${sA.sources[0] ? `[CLO:${sA.sources[0].cloId}]` : ''} [KSA:${sA.skillId}].` : '',
      gA ? `• Khoảng trống lớn nhất: **${gA.skill.nameVi}** (thiếu ${gA.gap} mức, tăng +${gA.fitGainIfClosed}% nếu bù đắp) [KSA:${gA.skillId}].` : '',
      `\n**2. ${rB.role.title} — Độ phù hợp: ${rB.fitScore}%** (Hạng #${rB.rank} · ${rB.role.jdCount} JD)`,
      sB ? `• Điểm mạnh dẫn đầu: **${sB.skill.nameVi}** (${sB.currentLevel}/3.0) từ môn *${sB.sources[0]?.courseName || 'CTĐT'}* ${sB.sources[0] ? `[CLO:${sB.sources[0].cloId}]` : ''} [KSA:${sB.skillId}].` : '',
      gB ? `• Khoảng trống lớn nhất: **${gB.skill.nameVi}** (thiếu ${gB.gap} mức, tăng +${gB.fitGainIfClosed}% nếu bù đắp) [KSA:${gB.skillId}].` : '',
      `\n**Khuyến nghị:** Hiện tại **${rA.fitScore >= rB.fitScore ? rA.role.shortTitle : rB.role.shortTitle}** có lợi thế cao hơn **${Math.abs(rA.fitScore - rB.fitScore).toFixed(1)}%** nhờ điểm học phần thực tế tốt hơn.`
    ].filter(Boolean);
    appendRetrievedEvidenceLines(lines, retrieved, 2);
    return { text: lines.join('\n'), provider: localProvider, retrievedCount: retrieved.length, retrievalMode };
  }

  // Ý định 2: Lộ trình học bù kỹ năng thiếu
  if (q.includes('lo trinh') || q.includes('hoc them') || q.includes('cai thien') || q.includes('thieu') || q.includes('tang')) {
    const target = mentionedRole || top1;
    const topGaps = target.gaps.slice(0, 4);
    const totalGain = topGaps.reduce((s, g) => s + g.fitGainIfClosed, 0);
    const lines = [
      `**Phân tích khoảng trống & Lộ trình đề xuất cho nghề ${target.role.title}:**`,
      `Hiện tại bạn đạt **${target.fitScore}%** phù hợp (dựa trên ${target.role.jdCount} JD). Nếu bù đắp **${topGaps.length} kỹ năng ưu tiên** dưới đây, độ phù hợp dự kiến sẽ tăng lên khoảng **${Math.min(98, +(target.fitScore + totalGain).toFixed(1))}%**:`
    ];

    topGaps.forEach((g, idx) => {
      const res = resources.find(r => r.skillId === g.skillId);
      const jdRef = target.role.sampleJDs?.[0]?.id ? `[${target.role.sampleJDs[0].id}]` : '';
      lines.push(`\n**Bước ${idx + 1}. ${g.skill.nameVi}** (Hiện tại ${g.currentLevel}/3.0 → Cần ${g.requiredLevel}/3.0 · Tác động **+${g.fitGainIfClosed}%**) [KSA:${g.skillId}] ${jdRef}`);
      if (res) {
        lines.push(`• Học phần gợi ý VLU: *${res.vluElective}*`);
        lines.push(`• Tài nguyên chuyên gia duyệt: *${res.title}* (${res.provider}, ${res.duration}).`);
      } else {
        lines.push(`• Thực hành đồ án cá nhân tích hợp kỹ năng này để nâng mức thực chiến lên ${g.requiredLevel}/3.0.`);
      }
    });
    appendRetrievedEvidenceLines(lines, retrieved, 2);
    return { text: lines.join('\n'), provider: localProvider, retrievedCount: retrieved.length || topGaps.length, retrievalMode };
  }

  // Ý định 3: Đóng góp của học phần / bảng điểm
  if (q.includes('mon') || q.includes('hoc phan') || q.includes('bang diem') || q.includes('dong gop') || q.includes('gpa')) {
    if (!transcriptSummary.rows || transcriptSummary.rows.length === 0) {
      return {
        text: `Hiện tại tài khoản của bạn **chưa có bảng điểm đã xác nhận** trong hệ thống.\n\nHãy vào mục **Bảng điểm PDF**, tải lên file PDF bảng điểm rồi bấm **Xác nhận**, sau đó quay lại hỏi tôi để truy vết chi tiết từng môn học và mã CLO nhé!`,
        provider: localProvider,
        retrievedCount: 0,
        retrievalMode
      };
    }
    const gradedRows = transcriptSummary.rows.filter(r => r.grade !== null && r.grade !== undefined);
    const matchedRows = gradedRows.filter(r => {
      const n = normalizeRagText(r.name + ' ' + r.code);
      return n.split(' ').some(w => w.length > 3 && q.includes(w));
    });
    const rowsToExplain = matchedRows.length > 0 ? matchedRows.slice(0, 3) : [...gradedRows].sort((a, b) => (b.grade ?? 0) - (a.grade ?? 0)).slice(0, 3);

    const lines = [
      `**Truy vết đóng góp học phần vào Hồ sơ năng lực** (GPA hiện tại: **${transcriptSummary.gpa10}/10** · ${transcriptSummary.matchedCoursesCount}/${transcriptSummary.totalCourses} học phần đã đối chiếu CLO):`
    ];

    for (const row of rowsToExplain) {
      const relatedSkills = Object.values(profileMap).filter(p => p.sources.some(s => s.courseCode === row.code));
      lines.push(`\n• **${row.code} — ${row.name}** (Điểm: **${row.grade}/10**):`);
      if (relatedSkills.length === 0) {
        lines.push(`  Môn đại cương / điều kiện (không ánh xạ trực tiếp sang kỹ năng chuyên môn).`);
      } else {
        relatedSkills.slice(0, 3).forEach(p => {
          const src = p.sources.find(s => s.courseCode === row.code);
          lines.push(`  – Đóng góp vào **${p.skill.nameVi}** đạt mức **${p.score}/3.0** (P = ${p.normalized}) thông qua [CLO:${src.cloId}] [KSA:${p.skillId}].`);
        });
      }
    }
    appendRetrievedEvidenceLines(lines, retrieved, 2);
    return { text: lines.join('\n'), provider: localProvider, retrievedCount: retrieved.length || rowsToExplain.length, retrievalMode };
  }

  // Ý định 3B: Hỏi về nghề KHÔNG PHÙ HỢP & Căn cứ
  if (q.includes('khong phu hop') || q.includes('khong hop') || q.includes('chua phu hop') || q.includes('yeu nhat') || q.includes('dua vao dau') || q.includes('can cu')) {
    const bottom2 = jobRecs.slice(-2).reverse();
    if (mentionedRole) {
      const exp = await generateJobExplanation(mentionedRole, profileMap, registry, { ...config, geminiApiKey: '', aiProvider: 'local' });
      return {
        text: exp.text,
        provider: geminiFallback ? localProvider : exp.provider,
        retrievedCount: exp.retrievedCount ?? retrieved.length,
        retrievalMode: exp.retrievalMode || retrievalMode
      };
    }
    const lines = [
      `**Các vị trí CHƯA PHÙ HỢP nhất với bảng điểm PDF của bạn & lý do cụ thể:**`
    ];
    for (const rec of bottom2) {
      const topGap = rec.nonSuitabilityReasons?.[0];
      const jdRef = rec.role.sampleJDs?.[0]?.id ? `[${rec.role.sampleJDs[0].id}]` : '';
      lines.push(`\n**• ${rec.role.title} — ${rec.fitScore}% (${rec.verdict.label})** · Đạt ${rec.essentialMetCount}/${rec.essentialTotal} kỹ năng cốt lõi:`);
      lines.push(`  – ${rec.verdictSummary}`);
      if (topGap) {
        lines.push(`  – **Rào cản lớn nhất:** ${topGap.reasonTitle} [KSA:${topGap.skillId}] ${jdRef}. ${topGap.basisTranscript}`);
      }
    }
    lines.push(`\n**Hệ thống dựa vào đâu để kết luận?** Toàn bộ đánh giá dựa trên 3 căn cứ kiểm chứng được: (1) điểm từng học phần trong file bảng điểm PDF của bạn, (2) chuẩn đầu ra [CLO] của đề cương đa ngành VLU theo thang Bloom, và (3) tần suất yêu cầu thực tế từ **${totalJdsCount} tin tuyển dụng** thuộc **${jobRecs.length} nhóm nghề** chuẩn hóa theo ESCO/O*NET/IS2020.`);
    appendRetrievedEvidenceLines(lines, retrieved, 2);
    return { text: lines.join('\n'), provider: localProvider, retrievedCount: retrieved.length || 6, retrievalMode };
  }

  // Ý định 4: Hỏi đích danh 1 nghề cụ thể
  if (mentionedRole) {
    const exp = await generateJobExplanation(mentionedRole, profileMap, registry, { ...config, geminiApiKey: '', aiProvider: 'local' });
    return {
      text: exp.text,
      provider: geminiFallback ? localProvider : exp.provider,
      retrievedCount: exp.retrievedCount ?? retrieved.length,
      retrievalMode: exp.retrievalMode || retrievalMode
    };
  }

  // Guardrail kiểm soát phạm vi câu hỏi ngoài dữ liệu bằng truy xuất lai BM25 + E5
  if (!q.includes('phu hop') && !q.includes('nghe') && !q.includes('viec') && !q.includes('vi sao') && retrieved.length === 0) {
    return {
      text: `Xin lỗi, câu hỏi của bạn nằm ngoài phạm vi dữ liệu bảng điểm, chuẩn đầu ra CLO và **${totalJdsCount} tin tuyển dụng đa ngành** hiện có trong hệ thống.\n\nTôi có thể hỗ trợ chính xác và có trích dẫn nguồn cho các câu hỏi về:\n• Vị trí việc làm phù hợp nhất dựa trên bảng điểm PDF của bạn\n• Điểm mạnh, khoảng trống kỹ năng và truy vết từng học phần/CLO\n• So sánh độ phù hợp giữa **${jobRecs.length} nhóm nghề đa ngành** của toàn trường\n• Gợi ý lộ trình học kỳ tới theo tài nguyên giảng viên duyệt.`,
      provider: geminiFallback ? localProvider : 'Local RAG Engine (Guardrail Active)',
      retrievedCount: 0,
      retrievalMode
    };
  }

  // Ý định 5 (Mặc định): Gợi ý Top 3 nghề phù hợp nhất + Bằng chứng Hybrid BM25 + E5
  const topStrengths = top1.strengths.slice(0, 3);
  const lines = [
    `**Kết quả định hướng nghề nghiệp dựa trên bảng điểm đã xác nhận của bạn:**`,
    `\n**Top 3 vị trí phù hợp nhất:**`,
    `1. **${top1.role.title}** — Độ phù hợp **${top1.fitScore}%** (dựa trên ${top1.role.jdCount} tin tuyển dụng) ${top1.role.sampleJDs?.[0] ? `[${top1.role.sampleJDs[0].id}]` : ''}`,
    `2. **${top2.role.title}** — Độ phù hợp **${top2.fitScore}%** (${top2.role.jdCount} tin tuyển dụng)`,
    `3. **${top3.role.title}** — Độ phù hợp **${top3.fitScore}%** (${top3.role.jdCount} tin tuyển dụng)`,
    `\n**Vì sao ${top1.role.shortTitle} xếp hạng #1?**`
  ];

  topStrengths.forEach(st => {
    const src = st.sources[0];
    if (src) {
      lines.push(`• Học phần **${src.courseName}** đạt **${src.grade}/10 điểm**, hình thành năng lực **${st.skill.nameVi}** ở mức **${st.currentLevel}/3.0** (P = ${(st.currentLevel / 3).toFixed(2)}) [CLO:${src.cloId}] [KSA:${st.skillId}].`);
    }
  });

  if (top1.gaps[0]) {
    const g = top1.gaps[0];
    lines.push(`\n**Điểm cần bổ sung sớm nhất:** Kỹ năng **${g.skill.nameVi}** (bạn đang ở mức ${g.currentLevel}/3.0, thị trường cần ${g.requiredLevel}/3.0 — xuất hiện ở ${g.prevalence}% JD) [KSA:${g.skillId}].`);
  }

  appendRetrievedEvidenceLines(lines, retrieved, 3);
  lines.push(companionFooter);

  return {
    text: lines.join('\n'),
    provider: localProvider,
    retrievedCount: retrieved.length > 0 ? retrieved.length : 4,
    retrievalMode
  };
}
