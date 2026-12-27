// Lõi tính điểm xác định (Deterministic Weighted Scoring Engine)
// Nguyên tắc kiến trúc đồ án: Toàn bộ điểm năng lực P, độ phù hợp Fit và khoảng trống kỹ năng do mã nguồn tính xác định;
// AI (LLM) tuyệt đối không tự tính lại điểm mà chỉ diễn giải dựa trên kết quả từ module này.

import { BLOOM_WEIGHTS } from '../data/curriculum.js';
import { SKILLS, COMPETENCY_DOMAINS } from '../data/skills.js';
import { JOB_ROLES } from '../data/jobs.js';
import { inferContributionsFromCourseName } from './jd_mapper.js';
import { VLU_COURSE_CODE_ALIASES, isConditionalVluCourse } from './parser.js';

export const DEFAULT_CONFIG = {
  essentialWeight: 1.5,
  optionalWeight: 0.75,
  reinforcementFactor: 0.25,
  onlyApprovedMappings: false, // false = dùng cả đã duyệt + chờ duyệt (để sinh viên thấy ngay, chuyên gia từ chối sẽ lập tức loại bỏ)
  e5Threshold: 0.72,
  anonymizeBeforeLLM: true,
  strictCitations: true,
  aiProvider: 'gemini', // 'gemini' | 'local' (Chỉ sử dụng duy nhất nền tảng Google Gemini AI)
  geminiApiKey: '',
  geminiModel: 'gemini-3.5-flash-lite'
};

/**
 * Định dạng gọn danh sách nguồn tin tuyển dụng thực tế của vị trí nghề (tránh 'undefined VietJobs')
 */
export function formatRoleSourcesSummary(role) {
  const src = role?.sources || {};
  const parts = [];
  if (Number(src.vietnamworks) > 0) parts.push(`${src.vietnamworks} VietnamWorks`);
  if (Number(src.topdev) > 0) parts.push(`${src.topdev} TopDev`);
  if (Number(src.vietjobs) > 0) parts.push(`${src.vietjobs} VietJobs`);
  if (Number(src.custom) > 0) {
    parts.push(parts.length === 0 && Number(src.custom) === 1 ? 'JD bạn vừa dán' : `${src.custom} JD trực tiếp`);
  }
  if (parts.length === 0 && Array.isArray(role?.sampleJDs) && role.sampleJDs.length > 0) {
    const counts = new Map();
    for (const jd of role.sampleJDs) {
      const lbl = String(jd?.source || 'Thực tế').trim();
      counts.set(lbl, (counts.get(lbl) || 0) + 1);
    }
    for (const [lbl, cnt] of counts.entries()) parts.push(`${cnt} ${lbl}`);
  }
  return parts.length > 0 ? parts.join(', ') : 'dữ liệu tuyển dụng thực tế';
}

/**
 * Tính GPA hệ 10, GPA hệ 4 và tổng tín chỉ từ bảng điểm sinh viên
 */
export function computeTranscriptSummary(rows, courses) {
  const courseMap = Object.fromEntries(courses.map(c => [c.code.toUpperCase(), c]));
  const safeRows = rows || [];
  const hasNonConditional = safeRows.some(r => {
    const st = r.rowStatus || 'graded';
    return st === 'graded' && r.grade !== null && r.grade !== undefined && !isConditionalVluCourse(r.code, r.name, r.credits);
  });

  let totalCredits = 0;
  let weightedSum10 = 0;
  let weightedSum4 = 0;
  let matchedCoursesCount = 0;

  const enrichedRows = safeRows.map(r => {
    const code = String(r.code || '').trim().toUpperCase();
    const canonicalCode = VLU_COURSE_CODE_ALIASES[code] || code;
    const rowStatus = r.rowStatus || ((r.grade === null || r.grade === undefined || r.grade === '') ? 'in_progress' : 'graded');
    const isUngraded = rowStatus === 'in_progress' || rowStatus === 'exempt' || rowStatus === 'absent' || r.grade === null || r.grade === undefined || r.grade === '';
    const grade = isUngraded ? null : Math.max(0, Math.min(10, Number(r.grade) || 0));
    const credits = r.credits === 0 ? 0 : Math.max(1, Number(r.credits) || 3);
    const course = courseMap[code] || courseMap[canonicalCode] || null;
    const isConditional = isConditionalVluCourse(code, r.name, credits);

    if (course) matchedCoursesCount++;

    // Theo đúng quy chế Cổng đào tạo ĐH Văn Lang: chỉ các môn đã có điểm đạt >= 4.0, tín chỉ > 0 và không phải môn điều kiện (*) mới cộng vào GPA tích lũy
    if (!isUngraded && credits > 0 && (!isConditional || !hasNonConditional) && grade >= 4.0) {
      totalCredits += credits;
      weightedSum10 += grade * credits;
      weightedSum4 += grade10To4(grade) * credits;
    }

    return {
      ...r,
      code,
      grade,
      credits,
      rowStatus,
      isConditional,
      hasSyllabus: !!course,
      cloCount: course ? course.clos.length : 0
    };
  });

  const gpa10 = totalCredits > 0 ? +(weightedSum10 / totalCredits).toFixed(2) : 0;
  const gpa4 = totalCredits > 0 ? +(weightedSum4 / totalCredits).toFixed(2) : 0;

  return {
    rows: enrichedRows,
    totalCourses: enrichedRows.length,
    matchedCoursesCount,
    totalCredits,
    gpa10,
    gpa4
  };
}

export function grade10To4(g) {
  // Quy đổi chuẩn Cổng thông tin đào tạo ĐH Văn Lang (online.vlu.edu.vn/Home/Marks): Hệ 4 = Hệ 10 × 0.4 (đạt từ 4.0 trở lên)
  if (g < 4.0) return 0.0;
  return Math.min(4.0, +(g * 0.4).toFixed(2));
}

/**
 * Bước 1 & 2: Quy đổi bảng điểm + CLO + Ánh xạ -> Hồ sơ năng lực (thang 0.0 - 3.0) kèm truy vết nguồn gốc
 */
export function computeCompetencyProfile(transcriptRows, courses, cloMappings, config = DEFAULT_CONFIG, allSkills = SKILLS, studentMajorId = null) {
  const cfg = { ...DEFAULT_CONFIG, ...config };
  const cloLookup = {};
  for (const c of courses) {
    for (const clo of c.clos) {
      cloLookup[clo.id] = { ...clo, courseCode: c.code, courseName: c.name, credits: c.credits };
    }
  }

  // Lọc ánh xạ hợp lệ theo cấu hình HITL
  const activeMappings = cloMappings.filter(m => {
    if (m.status === 'rejected' || m.status === 'deprecated') return false;
    if (cfg.onlyApprovedMappings && m.status !== 'approved') return false;
    return true;
  });

  // Map grade theo mã học phần (bỏ qua các môn đang học chưa có điểm / miễn trừ MT / vắng thi VT / 0 TC)
  const gradeByCourse = {};
  const studentCourseDisplay = {};
  for (const row of (transcriptRows || [])) {
    const st = row.rowStatus || 'graded';
    if (st === 'in_progress' || st === 'exempt' || st === 'absent' || row.grade === null || row.grade === undefined || row.grade === '') {
      continue;
    }
    const code = String(row.code || '').trim().toUpperCase();
    const canonical = VLU_COURSE_CODE_ALIASES[code] || code;
    const g = Math.max(0, Math.min(10, Number(row.grade) || 0));
    if (code) {
      gradeByCourse[code] = Math.max(gradeByCourse[code] ?? -1, g);
      gradeByCourse[canonical] = Math.max(gradeByCourse[canonical] ?? -1, g);
      studentCourseDisplay[canonical] = { code, name: row.name || '' };
    }
  }

  // Gom đóng góp theo từng skillId
  const skillBuckets = {};
  const coursesCoveredByOfficialClo = new Set();

  for (const mapping of activeMappings) {
    const clo = cloLookup[mapping.cloId];
    if (!clo) continue;
    const upperCode = clo.courseCode.toUpperCase();
    const grade = gradeByCourse[upperCode];
    if (grade === undefined || grade < 4.0) continue; // Chưa học hoặc chưa đạt (< 4.0)

    coursesCoveredByOfficialClo.add(upperCode);
    const displayInfo = studentCourseDisplay[upperCode];
    if (displayInfo?.code) coursesCoveredByOfficialClo.add(displayInfo.code);

    const bloomWeight = BLOOM_WEIGHTS[clo.bloom] || 0.85;
    const normGrade = grade / 10.0;
    const rawContribution = normGrade * mapping.level * bloomWeight;

    if (!skillBuckets[mapping.skillId]) {
      skillBuckets[mapping.skillId] = [];
    }
    skillBuckets[mapping.skillId].push({
      mappingId: mapping.id,
      courseCode: displayInfo?.code || clo.courseCode,
      courseName: displayInfo?.name || clo.courseName,
      grade,
      cloId: clo.id,
      cloText: clo.text,
      bloom: clo.bloom,
      bloomWeight,
      mappingLevel: mapping.level,
      mappingStatus: mapping.status,
      confidence: mapping.confidence,
      reason: mapping.reason,
      contribution: +rawContribution.toFixed(3)
    });
  }

  // Hỗ trợ Đa ngành mở rộng: Với học phần đạt >= 4.0 chưa có đề cương CLO chi tiết, tự động suy luận ngữ nghĩa theo tên môn!
  // Khi bật chế độ Strict HITL (onlyApprovedMappings === true), tắt nhánh suy luận tên môn để bảo đảm 100% kết quả xuất phát từ ánh xạ CLO đã duyệt.
  if (!cfg.onlyApprovedMappings) {
    for (const row of (transcriptRows || [])) {
      const st = row.rowStatus || 'graded';
      if (st === 'in_progress' || st === 'exempt' || st === 'absent' || row.grade === null || row.grade === undefined || row.grade === '' || Number(row.credits) === 0) {
        continue;
      }
      const code = String(row.code || '').trim().toUpperCase();
      const grade = Math.max(0, Math.min(10, Number(row.grade) || 0));
      if (!code || grade < 4.0 || coursesCoveredByOfficialClo.has(code)) continue;

      const inferredList = inferContributionsFromCourseName(row, allSkills, studentMajorId);
      for (const inf of inferredList) {
        const rawContribution = (grade / 10.0) * inf.level * inf.bloomWeight;
        if (!skillBuckets[inf.skillId]) skillBuckets[inf.skillId] = [];
        skillBuckets[inf.skillId].push({
          mappingId: `AUTO_${code}_${inf.skillId}`,
          courseCode: code,
          courseName: row.name,
          grade,
          cloId: inf.cloId,
          cloText: inf.cloText,
          bloom: inf.bloom,
          bloomWeight: inf.bloomWeight,
          mappingLevel: inf.level,
          mappingStatus: 'approved',
          confidence: inf.confidence,
          reason: inf.cloText,
          contribution: +rawContribution.toFixed(3)
        });
      }
    }
  }

  // Tổng hợp điểm mức năng lực P_k trên thang 0.0 -> 3.0 (có cộng thưởng củng cố khi nhiều học phần cùng rèn)
  const profileMap = {};
  const profileList = [];

  for (const skill of allSkills) {
    const sources = (skillBuckets[skill.id] || []).sort((a, b) => b.contribution - a.contribution);
    let score = 0;
    if (sources.length > 0) {
      const top = sources[0].contribution;
      const bonus = sources.slice(1).reduce((acc, s) => acc + s.contribution * cfg.reinforcementFactor, 0);
      score = Math.min(3.0, +(top + bonus).toFixed(2));
    }

    const entry = {
      skillId: skill.id,
      skill,
      score, // 0.00 - 3.00
      normalized: +(score / 3.0).toFixed(2), // 0.00 - 1.00
      levelLabel: score >= 2.3 ? 'Thành thạo' : score >= 1.4 ? 'Vận dụng' : score > 0 ? 'Nhận biết' : 'Chưa tích lũy',
      sources,
      contributingCourseCount: new Set(sources.map(s => s.courseCode)).size,
      approvedSourceCount: sources.filter(s => s.mappingStatus === 'approved').length
    };
    profileMap[skill.id] = entry;
    profileList.push(entry);
  }

  profileList.sort((a, b) => b.score - a.score || a.skill.nameVi.localeCompare(b.skill.nameVi));

  return {
    profileMap,
    profileList,
    acquiredSkills: profileList.filter(p => p.score > 0),
    strongSkills: profileList.filter(p => p.score >= 2.0)
  };
}

/**
 * Tính điểm trung bình theo 6 nhóm năng lực lớn (tự động đổi nhãn miền theo từng Khoa / Ngành đào tạo)
 */
export function computeDomainScores(profileMap, targetRole = null, allSkills = SKILLS, majorObj = null) {
  const skillsById = Object.fromEntries(allSkills.map(s => [s.id, s]));
  const majorId = majorObj?.id || null;

  return COMPETENCY_DOMAINS.map(domain => {
    const domainSkills = allSkills.filter(s =>
      s.domain === domain.id && (!majorId || !s.majorId || s.majorId === majorId || s.majorId === 'ALL')
    );
    const activeScores = (domainSkills.length > 0 ? domainSkills : allSkills.filter(s => s.domain === domain.id))
      .map(s => profileMap[s.id]?.score || 0);

    const sorted = [...activeScores].sort((a, b) => b - a);
    const topK = sorted.slice(0, Math.min(3, sorted.length));
    const studentAvg = topK.length ? +(topK.reduce((a, b) => a + b, 0) / topK.length).toFixed(2) : 0;

    let targetAvg = 2.0;
    if (targetRole) {
      const reqInDomain = targetRole.requiredSkills.filter(r => skillsById[r.skillId]?.domain === domain.id);
      if (reqInDomain.length > 0) {
        targetAvg = +(reqInDomain.reduce((a, r) => a + r.requiredLevel, 0) / reqInDomain.length).toFixed(2);
      } else {
        targetAvg = 1.0;
      }
    }

    const customLabel = majorObj?.domainLabels?.[domain.id];
    return {
      ...domain,
      shortName: customLabel || domain.shortName,
      studentScore: studentAvg, // 0..3
      targetScore: targetAvg    // 0..3
    };
  });
}

/**
 * Bước 3: Thuật toán tính điểm có trọng số xác định (Deterministic Weighted Scoring) — Đa ngành
 */
export function computeJobRecommendations(profileMap, jobRoles = JOB_ROLES, config = DEFAULT_CONFIG, allSkills = SKILLS, studentMajorId = null) {
  const cfg = { ...DEFAULT_CONFIG, ...config };
  const skillsById = Object.fromEntries(allSkills.map(s => [s.id, s]));

  const results = jobRoles.map(role => {
    let totalWeight = 0;
    let earnedWeight = 0;
    let lostEssentialWeight = 0;
    let lostOptionalWeight = 0;

    const skillComparisons = role.requiredSkills.map(req => {
      const skill = skillsById[req.skillId] || {
        id: req.skillId,
        nameVi: req.skillId,
        nameEn: req.skillId,
        framework: 'ESCO',
        domain: 'web_dev',
        description: ''
      };
      const studentEntry = profileMap[req.skillId];
      const currentLevel = studentEntry ? studentEntry.score : 0;
      const requiredLevel = req.requiredLevel;
      const weight = (req.prevalence / 100) * (req.essential ? cfg.essentialWeight : cfg.optionalWeight);
      const attainment = requiredLevel > 0 ? Math.min(1.0, currentLevel / requiredLevel) : 1.0;
      const gap = Math.max(0, +(requiredLevel - currentLevel).toFixed(2));
      const earnedSkillWeight = weight * attainment;
      const impactWeight = weight * (1.0 - attainment);

      totalWeight += weight;
      earnedWeight += earnedSkillWeight;
      if (req.essential) lostEssentialWeight += impactWeight;
      else lostOptionalWeight += impactWeight;

      const status = currentLevel >= requiredLevel
        ? 'met'
        : currentLevel >= requiredLevel * 0.72
          ? 'near'
          : currentLevel === 0
            ? 'missing_course'
            : 'low_proficiency';

      return {
        skillId: req.skillId,
        skill,
        currentLevel,
        requiredLevel,
        prevalence: req.prevalence,
        essential: req.essential,
        weight: +weight.toFixed(3),
        earnedSkillWeight: +earnedSkillWeight.toFixed(3),
        attainment: +attainment.toFixed(3),
        gap,
        impactWeight: +impactWeight.toFixed(3),
        status,
        sources: studentEntry ? studentEntry.sources : []
      };
    });

    const fitScore = totalWeight > 0 ? +((earnedWeight / totalWeight) * 100).toFixed(1) : 0;
    const lostEssentialPct = totalWeight > 0 ? +((lostEssentialWeight / totalWeight) * 100).toFixed(1) : 0;
    const lostOptionalPct = totalWeight > 0 ? +((lostOptionalWeight / totalWeight) * 100).toFixed(1) : 0;

    // Tính đóng góp (+) và mức mất điểm (-) tính theo % Fit cụ thể cho từng kỹ năng
    for (const sc of skillComparisons) {
      sc.fitContributionPct = totalWeight > 0 ? +((sc.earnedSkillWeight / totalWeight) * 100).toFixed(1) : 0;
      sc.fitGainIfClosed = totalWeight > 0 ? +((sc.impactWeight / totalWeight) * 100).toFixed(1) : 0;
    }

    const essentialSkills = skillComparisons.filter(s => s.essential);
    const essentialMetCount = essentialSkills.filter(s => s.attainment >= 0.72).length;
    const essentialMissingCount = essentialSkills.filter(s => s.attainment < 0.6).length;
    const essentialCoveragePct = essentialSkills.length > 0
      ? Math.round((essentialMetCount / essentialSkills.length) * 100)
      : 100;

    const strengths = skillComparisons
      .filter(s => s.currentLevel >= 1.2 && s.attainment >= 0.65)
      .sort((a, b) => b.fitContributionPct - a.fitContributionPct || b.currentLevel - a.currentLevel);

    const gaps = skillComparisons
      .filter(s => s.gap >= 0.2)
      .sort((a, b) => b.impactWeight - a.impactWeight);

    // Kết luận phân loại rõ ràng: PHÙ HỢP CAO / PHÙ HỢP MỘT PHẦN / KHÔNG PHÙ HỢP HIỆN TẠI
    let verdict;
    if (fitScore >= 72 && essentialCoveragePct >= 60) {
      verdict = {
        status: 'suitable',
        label: 'Phù hợp cao',
        shortLabel: 'Phù hợp',
        cls: 'badge-emerald',
        accent: 'var(--emerald)'
      };
    } else if (fitScore >= 52 && essentialCoveragePct >= 35) {
      verdict = {
        status: 'partial',
        label: 'Phù hợp một phần (Cần bổ sung)',
        shortLabel: 'Tiềm năng',
        cls: 'badge-blue',
        accent: 'var(--blue)'
      };
    } else {
      verdict = {
        status: 'not_suitable',
        label: 'Chưa phù hợp hiện tại',
        shortLabel: 'Không phù hợp',
        cls: 'badge-crimson',
        accent: 'var(--vlu-red)'
      };
    }

    const sampleJd = role.sampleJDs?.[0] || null;
    const sourcesSummary = formatRoleSourcesSummary(role);

    // Xây danh sách LÝ DO PHÙ HỢP (Yếu tố cộng điểm) kèm căn cứ 3 tầng
    const suitabilityReasons = strengths.map(st => {
      const topSrc = st.sources[0] || null;
      const seenCourseCodes = new Set(topSrc?.courseCode ? [topSrc.courseCode] : []);
      const uniqueReinforcing = [];
      for (const s of st.sources.slice(1)) {
        const key = s.courseCode || s.courseName;
        if (!key || seenCourseCodes.has(key)) continue;
        seenCourseCodes.add(key);
        uniqueReinforcing.push(`${s.courseName} (${s.grade}/10)`);
      }
      const otherCourses = uniqueReinforcing.join(', ');
      return {
        skillId: st.skillId,
        skillName: st.skill.nameVi,
        framework: st.skill.framework,
        essential: st.essential,
        currentLevel: st.currentLevel,
        requiredLevel: st.requiredLevel,
        attainmentPct: Math.round(st.attainment * 100),
        fitContributionPct: st.fitContributionPct,
        prevalence: st.prevalence,
        reasonTitle: st.currentLevel >= st.requiredLevel
          ? `Đạt chuẩn kỹ năng ${st.essential ? 'cốt lõi ' : ''}"${st.skill.nameVi}" (+${st.fitContributionPct}% Fit)`
          : `Tiệm cận yêu cầu "${st.skill.nameVi}" (${st.currentLevel}/${st.requiredLevel} · +${st.fitContributionPct}% Fit)`,
        basisTranscript: topSrc
          ? `Học phần ${topSrc.courseCode} — ${topSrc.courseName} trong bảng điểm PDF đạt ${topSrc.grade}/10 (mức Bloom "${topSrc.bloom}" ×${topSrc.bloomWeight}, mức CLO ${topSrc.mappingLevel}/3 → đóng góp ${topSrc.contribution}${otherCourses ? `; củng cố thêm từ: ${otherCourses}` : ''}).`
          : `Năng lực tổng hợp đạt ${st.currentLevel}/3.0 từ các học phần liên quan trong bảng điểm PDF.`,
        basisClo: topSrc ? {
          cloId: topSrc.cloId,
          cloText: topSrc.cloText,
          bloom: topSrc.bloom,
          mappingStatus: topSrc.mappingStatus
        } : null,
        basisMarket: `${st.prevalence}% trong tổng ${role.jdCount} tin tuyển dụng thực tế (${sourcesSummary}) & chuẩn ${st.skill.framework} yêu cầu kỹ năng này ở mức ${st.requiredLevel}/3.0.`,
        sampleJdId: sampleJd?.id || null
      };
    });

    // Xây danh sách LÝ DO KHÔNG PHÙ HỢP / RÀO CẢN (Yếu tố trừ điểm) kèm căn cứ 3 tầng
    const nonSuitabilityReasons = gaps.map(g => {
      const topSrc = g.sources[0] || null;
      const isMissing = g.currentLevel === 0;
      return {
        skillId: g.skillId,
        skillName: g.skill.nameVi,
        framework: g.skill.framework,
        essential: g.essential,
        currentLevel: g.currentLevel,
        requiredLevel: g.requiredLevel,
        gap: g.gap,
        fitPenaltyPct: g.fitGainIfClosed,
        prevalence: g.prevalence,
        failureType: isMissing ? 'missing_course' : 'low_proficiency',
        failureLabel: isMissing ? 'Chưa có học phần rèn trong PDF' : 'Điểm học phần / mức CLO chưa đủ chuẩn',
        reasonTitle: isMissing
          ? `Thiếu hoàn toàn kỹ năng ${g.essential ? 'cốt lõi ' : ''}"${g.skill.nameVi}" (mất -${g.fitGainIfClosed}% Fit)`
          : `Năng lực "${g.skill.nameVi}" còn hụt ${g.gap} bậc so với yêu cầu (${g.currentLevel} vs ${g.requiredLevel} · mất -${g.fitGainIfClosed}% Fit)`,
        basisTranscript: isMissing
          ? `Trong file bảng điểm PDF bạn tải lên, chưa có học phần nào đạt điểm ≥ 4.0 liên kết với chuẩn đầu ra (CLO) đào tạo kỹ năng này (điểm năng lực = 0.0/3.0).`
          : `Dựa trên bảng điểm PDF của bạn, học phần đóng góp cao nhất là ${topSrc.courseCode} — ${topSrc.courseName} đạt ${topSrc.grade}/10 (Bloom "${topSrc.bloom}" ×${topSrc.bloomWeight}, CLO mức ${topSrc.mappingLevel}/3), quy đổi chỉ đạt ${g.currentLevel}/3.0 trong khi vị trí yêu cầu tối thiểu ${g.requiredLevel}/3.0.`,
        basisClo: topSrc ? {
          cloId: topSrc.cloId,
          cloText: topSrc.cloText,
          bloom: topSrc.bloom,
          mappingStatus: topSrc.mappingStatus
        } : null,
        basisMarket: `Tổng hợp từ ${role.jdCount} tin tuyển dụng thực tế (${sourcesSummary}) & hồ sơ nghề chuẩn ${g.skill.framework}: có ${g.prevalence}% doanh nghiệp đòi hỏi kỹ năng này (nhóm ${g.essential ? `Cốt lõi ×${cfg.essentialWeight}` : `Bổ trợ ×${cfg.optionalWeight}`}).`,
        sampleJdId: sampleJd?.id || null,
        sampleJdTitle: sampleJd?.title || null,
        sampleJdQuote: sampleJd?.evidence || null
      };
    });

    // Tóm tắt kết luận giải thích rõ "vì sao" và "dựa vào đâu"
    let verdictSummary = '';
    if (verdict.status === 'suitable') {
      const topNames = suitabilityReasons.slice(0, 2).map(r => r.skillName).join(', ');
      verdictSummary = `Bạn ĐẠT MỨC PHÙ HỢP CAO (${fitScore}%) vì đáp ứng ${essentialMetCount}/${essentialSkills.length} kỹ năng cốt lõi (${essentialCoveragePct}%), nổi bật nhất là ${topNames || 'nhóm kỹ năng nền tảng'} được chứng minh trực tiếp từ điểm học phần trong bảng điểm PDF và đối chiếu với ${role.jdCount} tin tuyển dụng thực tế.`;
    } else if (verdict.status === 'partial') {
      const topGapNames = nonSuitabilityReasons.slice(0, 2).map(r => r.skillName).join(', ');
      verdictSummary = `Bạn PHÙ HỢP MỘT PHẦN (${fitScore}%) — đã đạt ${essentialMetCount}/${essentialSkills.length} kỹ năng cốt lõi, nhưng bị kéo giảm -${lostEssentialPct}% điểm từ các kỹ năng cốt lõi còn thiếu/yếu (chính là: ${topGapNames || 'các kỹ năng chuyên sâu'}) theo đối chiếu từ ${role.jdCount} tin tuyển dụng thực tế (${sourcesSummary}).`;
    } else {
      const topGapNames = nonSuitabilityReasons.slice(0, 2).map(r => r.skillName).join(', ');
      verdictSummary = `Bạn CHƯA PHÙ HỢP HIỆN TẠI (${fitScore}%) vì chỉ mới đáp ứng ${essentialMetCount}/${essentialSkills.length} kỹ năng cốt lõi (${essentialCoveragePct}%). Bảng điểm PDF của bạn đang thiếu hoặc chưa đạt ngưỡng ở các kỹ năng bắt buộc hàng đầu (${topGapNames || 'kỹ năng chuyên môn'}) — gây hụt -${lostEssentialPct}% điểm trọng số cốt lõi so với ${role.jdCount} JD thị trường.`;
    }

    return {
      role,
      isSameMajor: !studentMajorId || !role.majorId || role.majorId === studentMajorId || role.majorId === 'ALL',
      fitScore,
      fitRounded: Math.round(fitScore),
      matchTier: { label: verdict.label, cls: verdict.cls },
      verdict,
      verdictSummary,
      totalWeight: +totalWeight.toFixed(3),
      earnedWeight: +earnedWeight.toFixed(3),
      lostEssentialPct,
      lostOptionalPct,
      essentialTotal: essentialSkills.length,
      essentialMetCount,
      essentialMissingCount,
      essentialCoveragePct,
      skillComparisons: skillComparisons.sort((a, b) => (b.essential - a.essential) || (b.prevalence - a.prevalence)),
      strengths,
      gaps,
      suitabilityReasons,
      nonSuitabilityReasons
    };
  });

  results.sort((a, b) => b.fitScore - a.fitScore || b.role.jdCount - a.role.jdCount);
  results.forEach((item, idx) => { item.rank = idx + 1; });
  return results;
}

/**
 * Lập lộ trình học tập cá nhân hóa theo học kỳ dựa trên khoảng trống kỹ năng của nghề mục tiêu
 */
export function computeRoadmap(jobRec, resources, progressMap = {}) {
  if (!jobRec) return null;

  const prioritizedGaps = jobRec.gaps.slice(0, 8);
  let completedGain = 0;
  let totalPotentialGain = 0;

  const steps = prioritizedGaps.map((g, index) => {
    let matchedResources = resources.filter(
      r => r.skillId === g.skillId || (g.skill?.groupId && r.skillId === g.skill.groupId)
    );
    if (matchedResources.length === 0 && g.skill?.domain) {
      const sameDomain = resources.filter(r => r.domain === g.skill.domain);
      if (sameDomain.length > 0) matchedResources = [sameDomain[index % sameDomain.length]];
    }
    const status = progressMap[`${jobRec.role.id}:${g.skillId}`] || 'not_started'; // not_started | in_progress | done
    totalPotentialGain += g.fitGainIfClosed;
    if (status === 'done') completedGain += g.fitGainIfClosed;
    else if (status === 'in_progress') completedGain += g.fitGainIfClosed * 0.4;

    const semester = index < 2
      ? 'Học kỳ 1 (sắp tới — Ưu tiên cao)'
      : index < 5
        ? 'Học kỳ 2 (Phát triển chuyên sâu)'
        : 'Trước kỳ thực tập / Tự học dự án';

    return {
      order: index + 1,
      semester,
      skillId: g.skillId,
      skill: g.skill,
      currentLevel: g.currentLevel,
      targetLevel: g.requiredLevel,
      prevalence: g.prevalence,
      essential: g.essential,
      fitGain: g.fitGainIfClosed,
      status,
      resources: matchedResources
    };
  });

  const currentFit = jobRec.fitScore;
  const effectiveFitNow = Math.min(99, +(currentFit + completedGain).toFixed(1));
  const projectedFitAfter = Math.min(99, +(currentFit + totalPotentialGain).toFixed(1));

  // Gom theo học kỳ
  const grouped = {};
  for (const s of steps) {
    if (!grouped[s.semester]) grouped[s.semester] = [];
    grouped[s.semester].push(s);
  }

  return {
    role: jobRec.role,
    currentFit,
    effectiveFitNow,
    projectedFitAfter,
    steps,
    grouped,
    doneCount: steps.filter(s => s.status === 'done').length,
    inProgressCount: steps.filter(s => s.status === 'in_progress').length
  };
}

/**
 * Thống kê quản trị: So sánh Chương trình đào tạo (CTĐT) với nhu cầu thị trường tuyển dụng (397 JD)
 */
export function computeCurriculumAnalytics(courses, cloMappings, jobRoles = JOB_ROLES, allSkills = SKILLS, majorFilter = 'ALL') {
  const filteredCourses = majorFilter === 'ALL' ? courses : courses.filter(c => c.majorId === majorFilter || c.majorId === 'ALL');
  const filteredRoles = majorFilter === 'ALL' ? jobRoles : jobRoles.filter(r => r.majorId === majorFilter || r.majorId === 'ALL');
  const filteredSkills = majorFilter === 'ALL'
    ? allSkills
    : allSkills.filter(s => s.majorId === majorFilter || s.majorId === 'ALL' || filteredRoles.some(r => r.requiredSkills.some(rq => rq.skillId === s.id)));

  const cloToCourse = {};
  for (const c of filteredCourses) {
    for (const clo of c.clos) cloToCourse[clo.id] = c.code;
  }

  const activeMappings = cloMappings.filter(m => m.status !== 'rejected');

  // Số học phần rèn luyện mỗi kỹ năng
  const coursesPerSkill = {};
  for (const m of activeMappings) {
    const courseCode = cloToCourse[m.cloId];
    if (!courseCode) continue;
    if (!coursesPerSkill[m.skillId]) coursesPerSkill[m.skillId] = new Set();
    coursesPerSkill[m.skillId].add(courseCode);
  }

  // Tính nhu cầu có trọng số trên toàn bộ JD của phạm vi ngành đang chọn
  const totalJDs = Math.max(1, filteredRoles.reduce((sum, r) => sum + r.jdCount, 0));
  const skillMarketMap = {};

  for (const role of filteredRoles) {
    for (const req of role.requiredSkills) {
      if (!skillMarketMap[req.skillId]) {
        skillMarketMap[req.skillId] = { jdWeightedCount: 0, roles: [] };
      }
      skillMarketMap[req.skillId].jdWeightedCount += role.jdCount * (req.prevalence / 100);
      skillMarketMap[req.skillId].roles.push(role.shortTitle);
    }
  }

  let totalDemandWeight = 0;
  let coveredDemandWeight = 0;

  const skillCoverageRows = filteredSkills.map(skill => {
    const marketInfo = skillMarketMap[skill.id];
    const jdPct = marketInfo ? Math.min(98, Math.round((marketInfo.jdWeightedCount / totalJDs) * 100)) : (Number(skill.marketDemandPct) || 0);
    const courseSet = coursesPerSkill[skill.id] || new Set();
    const courseCount = courseSet.size;
    totalDemandWeight += jdPct;
    if (courseCount > 0) {
      coveredDemandWeight += jdPct * Math.min(1, courseCount / 2);
    }

    return {
      skill,
      jdPct,
      courseCount,
      courseCodes: Array.from(courseSet),
      demandingRoles: marketInfo ? marketInfo.roles : []
    };
  }).sort((a, b) => b.jdPct - a.jdPct);

  const coverageScore = totalDemandWeight > 0 ? Math.round((coveredDemandWeight / totalDemandWeight) * 100) : 0;
  const zeroCourseGaps = skillCoverageRows.filter(r => r.courseCount === 0 && r.jdPct >= 10);
  const lowCoverageGaps = skillCoverageRows.filter(r => (r.courseCount === 0 && r.jdPct >= 5) || (r.courseCount <= 1 && r.jdPct >= 15));

  return {
    totalJDs,
    coverageScore,
    skillCoverageRows,
    zeroCourseGaps,
    lowCoverageGaps,
    approvedMappingsCount: cloMappings.filter(m => m.status === 'approved').length,
    pendingMappingsCount: cloMappings.filter(m => m.status === 'pending').length,
    rejectedMappingsCount: cloMappings.filter(m => m.status === 'rejected').length
  };
}

/**
 * Gom thống kê độ phủ theo nhóm kỹ năng & tính danh sách khoảng trống thống nhất giữa Tổng quan Admin và Thống kê CTĐT
 */
export function buildGroupedCurriculumAnalytics(analytics, skillGroups = []) {
  if (!Array.isArray(skillGroups) || skillGroups.length === 0) {
    return {
      groupedCoverageRows: null,
      gaps: analytics.lowCoverageGaps || []
    };
  }
  const groupById = Object.fromEntries(skillGroups.map(g => [g.id, g]));
  const bucket = new Map();
  for (const r of (analytics.skillCoverageRows || [])) {
    const gid = r.skill.groupId;
    if (!gid || !groupById[gid]) continue;
    if (!bucket.has(gid)) bucket.set(gid, []);
    bucket.get(gid).push(r);
  }
  const groupedCoverageRows = Array.from(bucket.entries()).map(([gid, items]) => {
    const sorted = [...items].sort((a, b) => b.jdPct - a.jdPct || b.courseCount - a.courseCount);
    const top3 = sorted.slice(0, Math.min(3, sorted.length));
    const avgJdPct = top3.length ? Math.round(top3.reduce((s, x) => s + x.jdPct, 0) / top3.length) : 0;
    const allCourseCodes = [...new Set(items.flatMap(x => x.courseCodes || []))];
    const demandingRoles = [...new Set(items.flatMap(x => x.demandingRoles || []))].slice(0, 5);
    return {
      group: groupById[gid],
      jdPct: avgJdPct,
      courseCount: allCourseCodes.length,
      courseCodes: allCourseCodes,
      demandingRoles,
      members: sorted
    };
  }).sort((a, b) => b.jdPct - a.jdPct || a.courseCount - b.courseCount);

  const gaps = groupedCoverageRows.filter(
    g => (g.courseCount === 0 && g.jdPct >= 5) || (g.courseCount <= 1 && g.jdPct >= 15)
  );
  return { groupedCoverageRows, gaps };
}
