// Tầng Quy đổi Kỹ năng Tương đương (Skill Equivalence Bridge — Bước chuẩn bị trước scoring.js)
// Nguyên tắc:
//   - KHÔNG sửa công thức xác định trong src/engine/scoring.js.
//   - Chỉ cho phép một bước nhảy trực tiếp (S -> T), tuyệt đối KHÔNG dây chuyền (S -> T -> U).
//   - Không bao giờ hạ điểm kỹ năng đích T và không thay đổi điểm kỹ năng nguồn S.
//   - Bỏ qua các cặp đã bị Chuyên gia từ chối (status === 'rejected').

export const EQUIVALENCE_PARAMS = {
  MAX_SCORE: 3.0,
  PROFIT_LABEL_STRONG: 2.3,
  PROFIT_LABEL_APPLY: 1.4
};

function computeLevelLabel(score) {
  if (score >= EQUIVALENCE_PARAMS.PROFIT_LABEL_STRONG) return 'Thành thạo';
  if (score >= EQUIVALENCE_PARAMS.PROFIT_LABEL_APPLY) return 'Vận dụng';
  if (score > 0) return 'Nhận biết';
  return 'Chưa tích lũy';
}

/**
 * Áp dụng bảng kỹ năng tương đương (S -> T) lên profileMap trước khi gọi computeJobRecommendations.
 *
 * @param {Record<string, any>} profileMap - Bản đồ skillId -> entry từ computeCompetencyProfile
 * @param {Array<any>} skillEquivalences - Mảng các cặp { targetId, targetName, sourceId, sourceName, cos, factor, status, ... }
 * @param {Array<any>} jobRoles - Danh sách nghề chứa requiredSkills để xác định tập đích T
 * @returns {Record<string, any>} chính profileMap đã cập nhật điểm cho các đích T đạt tốt hơn qua tương đương
 */
export function applyEquivalences(profileMap, skillEquivalences = [], jobRoles = []) {
  if (!profileMap || !Array.isArray(skillEquivalences) || skillEquivalences.length === 0) {
    return profileMap;
  }

  // 1. Chụp lại điểm gốc và nguồn gốc của mọi kỹ năng trước khi quy đổi (đảm bảo chỉ 1 bước nhảy, không dây chuyền)
  const originalSnapshot = {};
  for (const [sid, entry] of Object.entries(profileMap)) {
    if (!entry) continue;
    originalSnapshot[sid] = {
      score: Number(entry.score) || 0,
      name: entry.skill?.nameVi || entry.skill?.nameEn || sid,
      topSource: Array.isArray(entry.sources) && entry.sources.length > 0 ? entry.sources[0] : null
    };
  }

  // 2. Xác định tập kỹ năng đích T xuất hiện trong requiredSkills của các nghề (nếu truyền jobRoles)
  const targetSet = new Set();
  if (Array.isArray(jobRoles) && jobRoles.length > 0) {
    for (const role of jobRoles) {
      for (const req of (role?.requiredSkills || [])) {
        if (req?.skillId) targetSet.add(req.skillId);
      }
    }
  } else {
    for (const eq of skillEquivalences) {
      if (eq?.targetId) targetSet.add(eq.targetId);
    }
  }

  // 3. Gom các cặp hợp lệ (chưa bị chuyên gia loại bỏ) theo đích T
  const eqByTarget = new Map();
  for (const eq of skillEquivalences) {
    if (!eq || eq.status === 'rejected') continue;
    const tid = eq.targetId;
    const sid = eq.sourceId;
    if (!tid || !sid || tid === sid || !targetSet.has(tid)) continue;
    const factor = Number(eq.factor);
    if (!Number.isFinite(factor) || factor <= 0) continue;
    if (!eqByTarget.has(tid)) eqByTarget.set(tid, []);
    eqByTarget.get(tid).push(eq);
  }

  // 4. Với từng đích T trong các nghề, tính best = max(điểm gốc S * factor)
  for (const [tid, pairs] of eqByTarget.entries()) {
    const targetEntry = profileMap[tid];
    if (!targetEntry) continue;

    const currentScore = originalSnapshot[tid]?.score ?? (Number(targetEntry.score) || 0);
    const qualifying = [];

    for (const eq of pairs) {
      const snapS = originalSnapshot[eq.sourceId];
      if (!snapS || snapS.score <= 0) continue;
      const factor = Number(eq.factor);
      const cos = Number(eq.cos) || 0;
      const transferred = Math.min(EQUIVALENCE_PARAMS.MAX_SCORE, +(snapS.score * factor).toFixed(2));
      if (transferred > currentScore) {
        qualifying.push({
          eq,
          snapS,
          transferred,
          cos,
          factor
        });
      }
    }

    if (qualifying.length === 0) continue;

    // Sắp xếp nguồn tương đương tốt nhất lên đầu (best = max)
    qualifying.sort((a, b) => b.transferred - a.transferred || b.cos - a.cos);
    const best = qualifying[0].transferred;

    // Không bao giờ hạ điểm; chỉ nâng khi best > điểm hiện có
    if (best > currentScore) {
      targetEntry.score = Math.min(EQUIVALENCE_PARAMS.MAX_SCORE, best);
      targetEntry.normalized = +(targetEntry.score / EQUIVALENCE_PARAMS.MAX_SCORE).toFixed(2);
      targetEntry.levelLabel = computeLevelLabel(targetEntry.score);

      // Tạo các mục nguồn có cờ viaEquivalent, kế thừa căn cứ học phần/CLO từ nguồn S để XAI & Chatbot trích dẫn chuẩn
      const existingNonEq = (targetEntry.sources || []).filter(s => !s.viaEquivalent);
      const eqSources = qualifying.map(q => {
        const base = q.snapS.topSource;
        const fromName = q.eq.sourceName || q.snapS.name || q.eq.sourceId;
        return {
          mappingId: `EQ_${q.eq.sourceId}_${tid}`,
          courseCode: base?.courseCode || 'EQUIV',
          courseName: base?.courseName || fromName,
          grade: base?.grade ?? null,
          cloId: base?.cloId || '',
          cloText: base?.cloText || `Đạt thông qua kỹ năng tương đương: ${fromName}`,
          bloom: base?.bloom || 'Vận dụng',
          bloomWeight: base?.bloomWeight ?? 1.0,
          mappingLevel: base?.mappingLevel ?? 2,
          mappingStatus: base?.mappingStatus || 'approved',
          confidence: q.cos,
          reason: q.eq.ly_do || `Quy đổi từ kỹ năng tương đương ${fromName} (cosine ${q.cos.toFixed(2)}, hệ số ${q.factor}).`,
          contribution: q.transferred,
          viaEquivalent: {
            fromSkillId: q.eq.sourceId,
            fromName,
            cos: q.cos,
            factor: q.factor
          }
        };
      });

      targetEntry.sources = [...eqSources, ...existingNonEq];
      targetEntry.contributingCourseCount = new Set(
        targetEntry.sources.map(s => s.courseCode).filter(Boolean)
      ).size;
      targetEntry.approvedSourceCount = targetEntry.sources.filter(
        s => s.mappingStatus === 'approved'
      ).length;
    }
  }

  return profileMap;
}

/**
 * Đồng bộ lại các danh sách tổng hợp trên đối tượng competency sau khi gọi applyEquivalences
 */
export function syncCompetencyAfterEquivalences(competency) {
  if (!competency || !Array.isArray(competency.profileList)) return competency;
  competency.profileList.sort((a, b) => b.score - a.score || (a.skill?.nameVi || '').localeCompare(b.skill?.nameVi || ''));
  competency.acquiredSkills = competency.profileList.filter(p => p.score > 0);
  competency.strongSkills = competency.profileList.filter(p => p.score >= 2.0);
  return competency;
}
