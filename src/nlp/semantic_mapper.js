// Tầng Ánh xạ Ngữ nghĩa Đa ngành (Multi-Disciplinary Semantic Mapping Engine)
// 1. Trích xuất yêu cầu kỹ năng từ văn bản JD doanh nghiệp (kết hợp Google Gemini + Local Semantic Extractor)
// 2. Suy luận đóng góp năng lực từ tên học phần cho các ngành/môn học mới chưa khai báo CLO thủ công
// 3. Đối chiếu trực tiếp (Mapping) JD ↔ Hồ sơ năng lực của toàn bộ sinh viên đã xác nhận Bảng điểm PDF.

import { hasLiveAIConfigured, callGeminiWithAutoModel } from '../llm/gemini_client.js';
import { buildJdSkillExtractionPrompt } from '../llm/prompts.js';
import { VLU_DIRECT_SKILL_RULES, DOMAIN_GUESS_RULES } from '../data/vlu_transcript_dict.js';
import { normalizeViText } from './transcript_parser.js';
import { splitIntoSemanticUnits, recursiveSlidingWindowChunk } from '../rag/chunker.js';
import { applyEquivalences } from '../engine/equivalence.js';

function guessDomainFromText(text) {
  const norm = normalizeViText(text);
  for (const rule of DOMAIN_GUESS_RULES) {
    if (rule.words.some(w => norm.includes(w))) return rule.domain;
  }
  return 'web_dev';
}

export async function extractSkillsFromJdAI({ jdText, jobTitle, majorId = 'ALL', existingSkills = [], config = {} }) {
  const cleanText = String(jdText || '').trim();
  const cleanTitle = String(jobTitle || 'Vị trí tuyển dụng mới').trim();

  // 1. Nếu Admin đã kết nối Google Gemini API -> dùng Gemini bóc tách ngữ nghĩa JD đa ngành
  if (hasLiveAIConfigured(config)) {
    const aiResult = await tryGeminiJdExtraction(cleanText, cleanTitle, majorId, existingSkills, config);
    if (aiResult && aiResult.extractedReqs.length > 0) {
      return aiResult;
    }
  }

  // 2. Bộ bóc tách ngữ nghĩa cục bộ (sử dụng trực tiếp bộ phân mảnh câu & cửa sổ trượt từ ../rag/chunker.js)
  const semanticUnits = splitIntoSemanticUnits(cleanText).filter(s => s.length >= 10);
  const slidingChunks = recursiveSlidingWindowChunk(cleanText);
  const clauses = semanticUnits.length > 0 ? semanticUnits : slidingChunks;

  const fullSearchLines = clauses.length > 0 ? clauses : [cleanText];
  const matchedBySkillId = new Map();
  const unmatchedClauses = [];

  for (const clause of fullSearchLines) {
    const normClause = normalizeViText(clause);
    const clauseTokens = normClause.split(' ').filter(w => w.length >= 3);
    if (clauseTokens.length === 0) continue;

    let bestSkill = null;
    let bestScore = 0;

    for (const sk of existingSkills) {
      const skKeywords = (sk.keywords || []).map(normalizeViText);
      const normNameVi = normalizeViText(sk.nameVi);
      const normDesc = normalizeViText(sk.description);

      let score = 0;
      for (const kw of skKeywords) {
        if (kw && normClause.includes(kw)) score += kw.includes(' ') ? 3.2 : 2.0;
      }
      if (normClause.includes(normNameVi)) score += 4.0;
      for (const tk of clauseTokens) {
        if (tk.length >= 4 && normNameVi.includes(tk)) score += 0.9;
        else if (tk.length >= 5 && normDesc.includes(tk)) score += 0.35;
      }
      if (score > 0 && (sk.majorId === majorId || sk.majorId === 'ALL')) {
        score *= 1.25;
      }

      if (score > bestScore) {
        bestScore = score;
        bestSkill = sk;
      }
    }

    const isEssentialHint = /thanh thao|bat buoc|cot loi|kinh nghiem|vung|chuyen sau|strong|must|required|nam vung/i.test(normClause);
    const reqLevel = isEssentialHint ? 2.4 : 2.0;

    if (bestSkill && bestScore >= 2.0) {
      const prev = matchedBySkillId.get(bestSkill.id);
      const conf = Math.min(0.96, +(0.74 + Math.min(0.22, bestScore * 0.03)).toFixed(2));
      if (!prev || conf > prev.confidence) {
        matchedBySkillId.set(bestSkill.id, {
          skillId: bestSkill.id,
          skill: bestSkill,
          requiredLevel: prev ? Math.max(prev.requiredLevel, reqLevel) : reqLevel,
          prevalence: isEssentialHint ? 88 : 70,
          essential: prev ? (prev.essential || isEssentialHint) : isEssentialHint,
          confidence: conf,
          sentence: clause,
          reason: `AI đối chiếu câu yêu cầu trong JD với kỹ năng chuẩn "${bestSkill.nameVi}" (${bestSkill.framework}).`
        });
      }
    } else if (clause.length >= 18 && clause.length <= 160) {
      unmatchedClauses.push({ clause, isEssentialHint });
    }
  }

  const newlyCreatedSkills = [];
  const maxNewSkills = matchedBySkillId.size < 3 ? 4 : 2;

  for (const item of unmatchedClauses.slice(0, maxNewSkills)) {
    const shortClean = item.clause.length > 72 ? item.clause.slice(0, 69).trim() + '...' : item.clause;
    const words = normalizeViText(item.clause).split(' ').filter(w => w.length >= 4).slice(0, 6);
    if (words.length < 2) continue;

    const newId = `ESCO_${majorId.slice(0, 4).toUpperCase()}_${String(Date.now() + newlyCreatedSkills.length).slice(-4)}`;
    const newSkill = {
      id: newId,
      majorId: majorId === 'ALL' ? 'nn_luat_khac' : majorId,
      framework: 'ESCO',
      domain: guessDomainFromText(item.clause),
      nameVi: shortClean.charAt(0).toUpperCase() + shortClean.slice(1),
      nameEn: `Specialized Competency (${cleanTitle})`,
      description: `Năng lực chuyên môn được AI trích xuất và chuẩn hóa trực tiếp từ yêu cầu tuyển dụng vị trí ${cleanTitle}: "${item.clause}"`,
      marketDemandPct: item.isEssentialHint ? 75 : 55,
      keywords: words
    };
    newlyCreatedSkills.push(newSkill);
    matchedBySkillId.set(newId, {
      skillId: newId,
      skill: newSkill,
      requiredLevel: item.isEssentialHint ? 2.3 : 2.0,
      prevalence: item.isEssentialHint ? 84 : 66,
      essential: item.isEssentialHint || matchedBySkillId.size < 2,
      confidence: 0.84,
      sentence: item.clause,
      reason: `AI phát hiện yêu cầu chuyên ngành mới từ JD "${cleanTitle}" và chuẩn hóa thành kỹ năng mới chờ Chuyên gia duyệt.`
    });
  }

  const extractedReqs = Array.from(matchedBySkillId.values());
  if (extractedReqs.length > 0 && !extractedReqs.some(r => r.essential)) {
    extractedReqs[0].essential = true;
  }

  return {
    method: 'Local Multi-Major AI Semantic Mapper',
    extractedReqs,
    newlyCreatedSkills
  };
}

async function tryGeminiJdExtraction(jdText, jobTitle, majorId, existingSkills, config) {
  try {
    const candidateCatalog = existingSkills
      .filter(s => !s.majorId || s.majorId === 'cntt_httt' || s.majorId === majorId || s.majorId === 'ALL' || majorId === 'ALL')
      .slice(0, 65)
      .map(s => ({ id: s.id, nameVi: s.nameVi, domain: s.domain }));

    const prompt = buildJdSkillExtractionPrompt(jobTitle, majorId, candidateCatalog, jdText);

    const gem = await callGeminiWithAutoModel(config.geminiApiKey, config.geminiModel || 'gemini-3.8-flash', {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.15, maxOutputTokens: 4096 }
    });
    if (!gem.ok) return null;

    const rawText = gem.text || '';
    const providerLabel = gem.provider;

    const jsonMatch = rawText.match(/\[[\s\S]*\]/);
    if (!jsonMatch) return null;
    const arr = JSON.parse(jsonMatch[0]);
    if (!Array.isArray(arr) || arr.length === 0) return null;

    const skillById = Object.fromEntries(existingSkills.map(s => [s.id, s]));
    const newlyCreatedSkills = [];
    const extractedReqs = [];
    const usedIds = new Set();

    for (const item of arr) {
      let skill = skillById[item.skillId];
      if (!skill && item.newSkillNameVi) {
        const newId = `ESCO_${majorId.slice(0, 4).toUpperCase()}_${String(Date.now() + newlyCreatedSkills.length).slice(-4)}`;
        skill = {
          id: newId,
          majorId: majorId === 'ALL' ? 'nn_luat_khac' : majorId,
          framework: 'ESCO',
          domain: item.domain || guessDomainFromText(item.newSkillNameVi),
          nameVi: String(item.newSkillNameVi).trim(),
          nameEn: String(item.newSkillNameEn || item.newSkillNameVi).trim(),
          description: `Kỹ năng chuẩn do ${providerLabel} trích xuất từ JD vị trí ${jobTitle}.`,
          marketDemandPct: Number(item.prevalence) || 75,
          keywords: Array.isArray(item.keywords) ? item.keywords.map(String) : normalizeViText(item.newSkillNameVi).split(' ').filter(w => w.length >= 3)
        };
        newlyCreatedSkills.push(skill);
      }
      if (!skill || usedIds.has(skill.id)) continue;
      usedIds.add(skill.id);

      extractedReqs.push({
        skillId: skill.id,
        skill,
        requiredLevel: Math.max(1.2, Math.min(3.0, Number(item.requiredLevel) || 2.2)),
        prevalence: Math.max(40, Math.min(99, Math.round(Number(item.prevalence) || 80))),
        essential: Boolean(item.essential),
        confidence: Math.max(0.6, Math.min(0.99, Number(item.confidence) || 0.90)),
        sentence: String(item.sentence || jdText.slice(0, 120)),
        reason: String(item.reason || `${providerLabel} ánh xạ yêu cầu JD sang kỹ năng chuẩn.`)
      });
    }

    if (extractedReqs.length > 0 && !extractedReqs.some(r => r.essential)) {
      extractedReqs[0].essential = true;
    }

    return {
      method: providerLabel,
      extractedReqs,
      newlyCreatedSkills
    };
  } catch (e) {
    console.warn('Gemini JD extraction fallback to local semantic mapper:', e);
    return null;
  }
}

export function inferContributionsFromCourseName(row, allSkills, studentMajorId = null) {
  const normCourse = normalizeViText(row.name);
  const upperCode = String(row.code || '').trim().toUpperCase();
  if (!normCourse || row.grade === null || row.grade === undefined || row.grade < 4.0) return [];

  if (/^\d{2}(NAD|PE[A-Z]{1,2}|POL[A-Z]?|ENVH)\d+/i.test(upperCode)) return [];
  if (/\b(gdqp|quan su|the chat|futsal|boi loi|co vua|triet hoc|mac lenin|kinh te chinh tri|chu nghia xa hoi|tu tuong ho chi minh|lich su dang|moi truong va con nguoi)\b/.test(normCourse)) {
    return [];
  }

  const skillById = Object.fromEntries((allSkills || []).map(s => [s.id, s]));
  for (const rule of VLU_DIRECT_SKILL_RULES) {
    if (rule.pattern.test(normCourse)) {
      const valid = rule.skills.filter(x => skillById[x.id]);
      if (valid.length > 0) {
        return valid.map(x => ({
          skillId: x.id,
          level: x.level,
          bloom: 'Vận dụng',
          bloomWeight: 0.90,
          confidence: 0.86,
          cloId: `${upperCode || 'VLU'}.AUTO`,
          cloText: `Đối chiếu ngữ nghĩa học phần VLU "${row.name}" (${upperCode}) từ bảng điểm PDF.`,
          mappingStatus: 'approved'
        }));
      }
    }
  }

  const tokens = normCourse.split(' ').filter(w => w.length >= 3);
  const candidates = [];

  for (const sk of allSkills) {
    let score = 0;
    const kws = (sk.keywords || []).map(normalizeViText);
    const normSkName = normalizeViText(sk.nameVi);

    for (const kw of kws) {
      if (kw && normCourse.includes(kw)) score += kw.includes(' ') ? 3.5 : 2.2;
    }
    for (const tk of tokens) {
      if (tk.length >= 4 && normSkName.includes(tk)) score += 1.1;
    }
    if (score > 0 && studentMajorId && (sk.majorId === studentMajorId || sk.majorId === 'ALL')) {
      score *= 1.3;
    }
    if (score >= 2.2) {
      candidates.push({ skill: sk, score });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates.slice(0, 2).map(c => ({
    skillId: c.skill.id,
    level: c.score >= 4.0 ? 3 : 2,
    bloom: 'Vận dụng',
    bloomWeight: 0.90,
    confidence: Math.min(0.90, +(0.72 + c.score * 0.03).toFixed(2)),
    cloId: `${row.code}.AUTO`,
    cloText: `Suy luận ngữ nghĩa tự động từ học phần "${row.name}" trong bảng điểm PDF đã xác nhận.`,
    mappingStatus: 'approved'
  }));
}

export function mapJdAgainstStudentProfiles(jobRoleObj, state, computeCompetencyFn, computeJobsFn, targetStudentId = null) {
  const studentsWithTranscript = state.users.filter(u =>
    u.role === 'student' &&
    (!targetStudentId || u.id === targetStudentId) &&
    Array.isArray(u.transcriptHistory) &&
    u.transcriptHistory.length > 0 &&
    u.transcriptHistory[0]?.confirmed &&
    (u.transcriptHistory[0]?.rows?.length || 0) > 0
  );

  const activeCloMappings = (state.cloMappings || []).filter(m => m.status !== 'deprecated');
  const evaluations = studentsWithTranscript.map(stu => {
    const rows = stu.transcriptHistory[0].rows;
    const comp = computeCompetencyFn(rows, state.courses, activeCloMappings, state.config, state.skills, stu.majorId);
    applyEquivalences(comp.profileMap, state.skillEquivalences || [], [jobRoleObj]);
    const [rec] = computeJobsFn(comp.profileMap, [jobRoleObj], state.config, state.skills, stu.majorId);
    return {
      student: {
        id: stu.id,
        name: stu.name,
        mssv: stu.mssv,
        major: stu.major,
        majorId: stu.majorId || 'cntt_httt',
        faculty: stu.faculty,
        className: stu.className,
        transcriptFile: stu.transcriptHistory[0].fileName,
        courseCount: rows.length
      },
      fitScore: rec.fitScore,
      fitRounded: rec.fitRounded,
      verdict: rec.verdict,
      verdictSummary: rec.verdictSummary,
      essentialMetCount: rec.essentialMetCount,
      essentialTotal: rec.essentialTotal,
      suitabilityReasons: rec.suitabilityReasons,
      nonSuitabilityReasons: rec.nonSuitabilityReasons,
      skillComparisons: rec.skillComparisons
    };
  });

  evaluations.sort((a, b) => b.fitScore - a.fitScore);
  return evaluations;
}
