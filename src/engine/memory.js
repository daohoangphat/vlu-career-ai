// Tầng Trí nhớ Dài hạn & Theo dõi Tiến bộ Sinh viên theo Thời gian (Longitudinal Student Companion Engine)
// Mục tiêu: Giúp Cố vấn AI thấu hiểu sở thích, mục tiêu, tiến độ lộ trình và đường cong tiến bộ qua các học kỳ,
// đồng thời đảm bảo ẩn danh tuyệt đối (không lưu hay gửi Họ tên, MSSV, Email, SĐT lên AI).

import { hasLiveAIConfigured, callGeminiWithAutoModel } from '../llm/gemini_client.js';
import { grade10To4 } from './scoring.js';

export const DEFAULT_STUDENT_PREFS = {
  shortTermGoal: 'intern_3m',       // 'intern_3m' | 'graduate_ready' | 'boost_gpa' | 'explore_switch'
  learningStyle: 'project_based',   // 'project_based' | 'course_cert' | 'interview_cv'
  mentorTone: 'friendly',           // 'friendly' | 'concise' | 'academic'
  weeklyHours: '6_10h',             // '3_5h' | '6_10h' | '10h_plus'
  englishLevel: 'intermediate',     // 'basic' | 'intermediate' | 'advanced'
  careerNote: ''                    // Mong muốn/lưu ý cá nhân (tùy chọn)
};

export const PREF_OPTIONS = {
  shortTermGoal: [
    { id: 'intern_3m', label: 'Tìm nơi thực tập trong 3–6 tháng tới' },
    { id: 'graduate_ready', label: 'Chuẩn bị tốt nghiệp & ứng tuyển Fresher' },
    { id: 'boost_gpa', label: 'Nâng GPA & củng cố nền tảng môn học' },
    { id: 'explore_switch', label: 'Khám phá đa hướng / cân nhắc chuyển mảng' }
  ],
  learningStyle: [
    { id: 'project_based', label: 'Làm đồ án / mini-project thực chiến bỏ CV' },
    { id: 'course_cert', label: 'Học có lộ trình, khóa ngắn & lấy chứng chỉ' },
    { id: 'interview_cv', label: 'Tập trung tối ưu CV & luyện phỏng vấn' }
  ],
  mentorTone: [
    { id: 'friendly', label: 'Thân thiện, gần gũi như anh/chị cố vấn' },
    { id: 'concise', label: 'Ngắn gọn, thực tế, đi thẳng vào hành động' },
    { id: 'academic', label: 'Chuẩn mực học thuật, phân tích chuyên sâu' }
  ],
  weeklyHours: [
    { id: '3_5h', label: '3 – 5 giờ / tuần (bận lịch học/làm thêm)' },
    { id: '6_10h', label: '6 – 10 giờ / tuần (ổn định)' },
    { id: '10h_plus', label: 'Trên 10 giờ / tuần (tăng tốc cao)' }
  ],
  englishLevel: [
    { id: 'basic', label: 'Cơ bản (đọc tài liệu chậm, cần cải thiện)' },
    { id: 'intermediate', label: 'Trung bình – Khá (đọc tài liệu kỹ thuật ổn)' },
    { id: 'advanced', label: 'Tốt / Thành thạo (giao tiếp & phỏng vấn tiếng Anh)' }
  ]
};

export function getPrefLabel(groupKey, value) {
  const list = PREF_OPTIONS[groupKey] || [];
  const found = list.find(x => x.id === value);
  return found ? found.label : String(value || '');
}

export function normalizeStudentMemory(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const prefs = { ...DEFAULT_STUDENT_PREFS, ...(src.preferences || {}) };
  const notes = Array.isArray(src.notes)
    ? src.notes.filter(n => n && n.text).slice(0, 20)
    : [];
  return {
    preferences: prefs,
    notes,
    sessionCount: Number(src.sessionCount) || 0,
    lastInteractionAt: src.lastInteractionAt || null,
    updatedAt: src.updatedAt || null
  };
}

/**
 * Loại bỏ thông tin định danh cá nhân (Email, SĐT, MSSV dài) trước khi lưu ghi chú trí nhớ
 */
export function sanitizeMemoryText(text) {
  return String(text || '')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email]')
    .replace(/\b0\d{8,10}\b/g, '[sdt]')
    .replace(/\b\d{9,13}\b/g, '[mssv]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180);
}

function normalizeForDedup(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isDuplicateMemoryNote(existingNotes, candidateText) {
  const normCand = normalizeForDedup(candidateText);
  if (!normCand || normCand.length < 10) return true;
  const candTokens = new Set(normCand.split(' ').filter(w => w.length > 2));
  for (const n of (existingNotes || [])) {
    const normOld = normalizeForDedup(n.text);
    if (normOld === normCand || normOld.includes(normCand) || normCand.includes(normOld)) return true;
    const oldTokens = new Set(normOld.split(' ').filter(w => w.length > 2));
    if (candTokens.size >= 4 && oldTokens.size >= 4) {
      let overlap = 0;
      for (const t of candTokens) if (oldTokens.has(t)) overlap++;
      if (overlap / Math.min(candTokens.size, oldTokens.size) >= 0.72) return true;
    }
  }
  return false;
}

function summarizeRowsQuick(rows = []) {
  let weighted = 0;
  let credits = 0;
  const byCode = new Map();
  for (const r of rows) {
    const st = r.rowStatus || 'graded';
    if (st === 'in_progress' || st === 'exempt' || st === 'absent' || r.grade === null || r.grade === undefined || r.grade === '') {
      continue;
    }
    const g = Number(r.grade);
    const cr = Number(r.credits) || 0;
    if (!Number.isFinite(g)) continue;
    const code = String(r.code || '').trim().toUpperCase();
    if (code) {
      const prev = byCode.get(code);
      if (!prev || g > prev.grade) byCode.set(code, { code, name: r.name || code, grade: g, credits: cr });
    }
    if (cr > 0) {
      weighted += g * cr;
      credits += cr;
    }
  }
  const gpa10 = credits > 0 ? +(weighted / credits).toFixed(2) : 0;
  return { gpa10, gpa4: grade10To4(gpa10), totalCredits: credits, courseMap: byCode };
}

/**
 * Tính toán đường cong tiến bộ theo thời gian (so sánh 2 lần nộp bảng điểm gần nhất + tiến độ lộ trình)
 */
export function computeLongitudinalProgress(user, roadmap, transcriptSummary) {
  const confirmedHistory = (user?.transcriptHistory || []).filter(t => t && t.confirmed && Array.isArray(t.rows));
  let transcriptDelta = null;

  if (confirmedHistory.length >= 2) {
    const latest = summarizeRowsQuick(confirmedHistory[0].rows);
    const prev = summarizeRowsQuick(confirmedHistory[1].rows);
    const newlyAdded = [];
    const improved = [];

    for (const [code, item] of latest.courseMap.entries()) {
      const old = prev.courseMap.get(code);
      if (!old) {
        newlyAdded.push({ code, name: item.name, grade: item.grade });
      } else if (item.grade - old.grade >= 0.3) {
        improved.push({ code, name: item.name, oldGrade: old.grade, newGrade: item.grade });
      }
    }

    newlyAdded.sort((a, b) => b.grade - a.grade);
    improved.sort((a, b) => (b.newGrade - b.oldGrade) - (a.newGrade - a.oldGrade));

    transcriptDelta = {
      snapshotCount: confirmedHistory.length,
      previousAt: confirmedHistory[1].uploadedAt || '',
      latestAt: confirmedHistory[0].uploadedAt || '',
      gpa10Delta: +(latest.gpa10 - prev.gpa10).toFixed(2),
      creditsDelta: latest.totalCredits - prev.totalCredits,
      newCourseCount: newlyAdded.length,
      newlyAddedTop: newlyAdded.slice(0, 5),
      improvedCourses: improved.slice(0, 4)
    };
  }

  const steps = roadmap?.steps || [];
  const doneSteps = steps.filter(s => s.status === 'done');
  const inProgressSteps = steps.filter(s => s.status === 'in_progress');
  const todoSteps = steps.filter(s => s.status !== 'done' && s.status !== 'in_progress');
  const nextStep = inProgressSteps[0] || todoSteps[0] || null;

  return {
    snapshotCount: confirmedHistory.length,
    currentGpa10: transcriptSummary?.gpa10 ?? 0,
    currentCredits: transcriptSummary?.totalCredits ?? 0,
    transcriptDelta,
    roadmapSummary: roadmap ? {
      targetRoleId: roadmap.role.id,
      targetRoleTitle: roadmap.role.title,
      targetRoleShort: roadmap.role.shortTitle,
      effectiveFitNow: roadmap.effectiveFitNow,
      projectedFitAfter: roadmap.projectedFitAfter,
      totalSteps: steps.length,
      doneCount: doneSteps.length,
      inProgressCount: inProgressSteps.length,
      doneSkills: doneSteps.map(s => s.skill.nameVi),
      inProgressSkills: inProgressSteps.map(s => s.skill.nameVi),
      nextPrioritySkill: nextStep ? nextStep.skill.nameVi : null,
      nextPriorityGainPct: nextStep ? nextStep.fitGainIfClosed : 0
    } : null
  };
}

/**
 * Dựng lời chào chủ động và bộ câu hỏi gợi ý thích ứng theo tiến độ thực tế của sinh viên
 */
export function buildProactiveCompanionBrief(user, memory, progress, jobRecs = []) {
  const mem = normalizeStudentMemory(memory);
  const rm = progress?.roadmapSummary;
  const delta = progress?.transcriptDelta;
  const sameMajorJobs = jobRecs.filter(r => r.isSameMajor);
  const top1 = sameMajorJobs[0] || jobRecs[0];
  const top2 = sameMajorJobs[1] || jobRecs[1];
  const firstName = String(user?.name || '').trim().split(/\s+/).slice(-1)[0] || 'bạn';

  let headline = `Chào ${firstName}, mình là Cố vấn Đồng hành AI của bạn`;
  let message = '';

  if (delta && (delta.newCourseCount > 0 || delta.gpa10Delta !== 0)) {
    const gpaSign = delta.gpa10Delta > 0 ? `+${delta.gpa10Delta}` : `${delta.gpa10Delta}`;
    headline = `Mừng ${firstName} quay lại với bảng điểm kỳ mới!`;
    message = `Mình thấy bảng điểm mới cập nhật có thêm ${delta.newCourseCount} học phần (GPA ${delta.gpa10Delta >= 0 ? 'tăng' : 'đổi'} ${gpaSign} điểm${delta.newlyAddedTop[0] ? `, nổi bật môn ${delta.newlyAddedTop[0].name} ${delta.newlyAddedTop[0].grade}/10` : ''}). Cùng xem bước tiến này mở rộng cơ hội nghề nào nhé!`;
  } else if (rm && rm.inProgressCount > 0) {
    headline = `Chào ${firstName}, tiến độ "${rm.inProgressSkills[0]}" sao rồi?`;
    message = `Mình nhớ bạn đang tập trung mục tiêu ${rm.targetRoleShort} (${rm.effectiveFitNow}% → dự kiến ${rm.projectedFitAfter}%) và đã hoàn thành ${rm.doneCount}/${rm.totalSteps} bước. Nếu đang vướng ở bước "${rm.inProgressSkills[0]}", cứ chia sẻ để mình gỡ cùng nhé.`;
  } else if (rm && rm.doneCount > 0) {
    headline = `Tuyệt lắm ${firstName} — đã xong ${rm.doneCount}/${rm.totalSteps} bước lộ trình!`;
    message = `Bạn đang tiến rất sát mục tiêu ${rm.targetRoleShort} (${rm.effectiveFitNow}% phù hợp). ${rm.nextPrioritySkill ? `Bước tiếp theo "${rm.nextPrioritySkill}" sẽ giúp tăng thêm khoảng +${rm.nextPriorityGainPct}% độ phù hợp.` : 'Mình có thể giúp bạn tổng hợp thành CV và luyện phỏng vấn ngay!'}`;
  } else if (mem.notes.length > 0) {
    headline = `Rất vui được gặp lại ${firstName}!`;
    message = `Mình vẫn lưu lại định hướng gần đây của bạn ("${mem.notes[0].text}") cùng mục tiêu "${getPrefLabel('shortTermGoal', mem.preferences.shortTermGoal)}". Hôm nay mình cùng tháo gỡ bước nào tiếp theo?`;
  } else {
    message = `Mình đã nắm hồ sơ năng lực ngành ${user?.major || user?.faculty || 'VLU'} của bạn${top1 ? ` (nổi bật nhất hiện tại là ${top1.role.shortTitle} – ${top1.fitRounded}%)` : ''}. Cứ trò chuyện thoải mái như với anh/chị cố vấn — mình sẽ ghi nhớ sở thích để đồng hành sát hơn qua từng học kỳ.`;
  }

  // Tạo 5 câu hỏi gợi ý động dựa đúng ngữ cảnh sinh viên lúc này
  const prompts = [];
  if (rm?.inProgressSkills?.[0]) {
    prompts.push(`Mình đang học "${rm.inProgressSkills[0]}" cho nghề ${rm.targetRoleShort}, gợi ý bài tập thực hành cụ thể trong ${getPrefLabel('weeklyHours', mem.preferences.weeklyHours).split('(')[0].trim()} nhé?`);
  } else if (rm?.nextPrioritySkill) {
    prompts.push(`Nên bắt đầu cải thiện "${rm.nextPrioritySkill}" cho mục tiêu ${rm.targetRoleShort} từ đâu để hiệu quả nhất?`);
  }

  if (delta && delta.newCourseCount > 0) {
    prompts.push('Các môn mới cập nhật trong bảng điểm giúp độ phù hợp nghề của mình thay đổi ra sao?');
  }

  prompts.push('Mình phù hợp nhất với vị trí nào hiện tại và vì sao?');

  if (top1 && top2 && top1.role.id !== top2.role.id) {
    prompts.push(`So sánh giữa ${top1.role.shortTitle} và ${top2.role.shortTitle} — hướng nào hợp với mục tiêu của mình hơn?`);
  }

  if (mem.preferences.shortTermGoal === 'intern_3m' || mem.preferences.shortTermGoal === 'graduate_ready') {
    prompts.push(`Giúp mình phác thảo CV và 5 câu hỏi phỏng vấn sát bảng điểm cho vị trí ${rm?.targetRoleShort || top1?.role.shortTitle || 'mục tiêu'}`);
  } else {
    prompts.push('Những nghề nào mình chưa phù hợp và cần bổ sung kỹ năng nào trước?');
  }

  return {
    headline,
    message,
    prompts: Array.from(new Set(prompts)).slice(0, 5)
  };
}

const GENERIC_CHIP_PREFIXES = [
  'toi phu hop voi nghe gi nhat',
  'minh phu hop nhat voi vi tri nao',
  'nhung nghe nao toi chua phu hop',
  'nhung nghe nao minh chua phu hop',
  'so sanh muc do phu hop',
  'so sanh giua',
  'cac mon trong bang diem pdf'
];

/**
 * Trích xuất ghi chú trí nhớ bền vững cục bộ (hoạt động cả khi Gemini tắt hoặc hết lượt)
 */
export function extractMemoryRuleBased(userQuestion, existingNotes = []) {
  const clean = sanitizeMemoryText(userQuestion);
  const norm = normalizeForDedup(clean);
  if (norm.length < 16) return [];
  if (GENERIC_CHIP_PREFIXES.some(p => norm.startsWith(p))) return [];

  const rules = [
    {
      category: 'Sở thích nghề nghiệp',
      re: /(thich lam|muon lam|huong toi|dinh huong|dam me|thien ve|quan tam den|phan van giua|chon giua)/i,
      prefix: 'Định hướng chia sẻ: '
    },
    {
      category: 'Khó khăn & nỗi lo',
      re: /(so phong van|yeu tieng anh|chua co kinh nghiem|chua co du an|mat goc|kho khan|ngai code|khong thich code|lo lang|bi vuong|khong ranh)/i,
      prefix: 'Điểm cần hỗ trợ: '
    },
    {
      category: 'Mục tiêu & kế hoạch',
      re: /(thuc tap|ra truong|tot nghiep|ky sau|thang toi|nam toi|muc tieu luong|lam remote|cong ty product|ngan hang|fintech|start ?up)/i,
      prefix: 'Kế hoạch cá nhân: '
    },
    {
      category: 'Thói quen học tập',
      re: /(chi ranh|gio moi tuan|di lam them|thich hoc qua|lam do an|luyen chung chi|tu hoc)/i,
      prefix: 'Điều kiện học tập: '
    }
  ];

  const found = [];
  for (const r of rules) {
    if (r.re.test(norm)) {
      const noteText = `${r.prefix}${clean.replace(/\?+$/, '')}`;
      if (!isDuplicateMemoryNote([...existingNotes, ...found], noteText)) {
        found.push({
          category: r.category,
          text: noteText.slice(0, 165),
          source: 'auto'
        });
      }
      break; // tối đa 1 ghi chú sắc nét mỗi lượt để tránh nhiễu
    }
  }
  return found;
}

/**
 * Rút trích trí nhớ dài hạn thông minh qua Gemini (chạy nền sau khi trả lời, không chặn UI).
 * Tự động rơi về extractMemoryRuleBased nếu Gemini không bật hoặc gặp lỗi.
 */
export async function extractStudentMemoryInsights(userQuestion, aiReply, existingNotes = [], config = null) {
  const cleanQ = sanitizeMemoryText(userQuestion);
  const normQ = normalizeForDedup(cleanQ);
  if (normQ.length < 18 || GENERIC_CHIP_PREFIXES.some(p => normQ.startsWith(p))) {
    return [];
  }

  // Chỉ gọi Gemini rút trích khi câu nói của sinh viên có dấu hiệu chia sẻ thông tin cá nhân/sở thích/kế hoạch
  const hasPersonalSignal = /(em |minh |toi |thich|muon|so |lo |ngai|khong thich|du dinh|thuc tap|ra truong|phan van|yeu |manh |ranh|ban |lam them|tieng anh|muc tieu|huong |ngan hang|product|outsource|remote|cv|phong van|do an)/i.test(normQ);
  if (!hasPersonalSignal) return [];

  if (hasLiveAIConfigured(config)) {
    const existingList = (existingNotes || []).slice(0, 10).map(n => `- ${n.text}`).join('\n') || '(Chưa có)';
    const prompt = `Bạn là bộ lọc Trí nhớ Dài hạn cho Cố vấn Hướng nghiệp Đại học.
Đọc câu sinh viên vừa nhắn và rút trích tối đa 1 ghi chú NGẮN GỌN (<= 22 từ) về sở thích nghề nghiệp, mục tiêu thời gian, khó khăn/nỗi lo, hoặc thói quen học tập ĐÁNG NHỚ cho các buổi tư vấn tuần sau.
QUY TẮC NGHIÊM NGẶT:
1. Nếu sinh viên chỉ hỏi câu tra cứu chung chung, KHÔNG tiết lộ sở thích/mục tiêu/khó khăn cá nhân mới, hoặc đã trùng với GHI CHÚ ĐÃ CÓ -> trả về [].
2. TUYỆT ĐỐI không lưu Họ tên, MSSV, Email, SĐT.
3. Trả về DUY NHẤT JSON array: [{"category":"Sở thích nghề nghiệp|Mục tiêu & kế hoạch|Khó khăn & nỗi lo|Thói quen học tập","text":"..."}]

GHI CHÚ ĐÃ CÓ:
${existingList}

CÂU SINH VIÊN VỪA NHẮN:
"${cleanQ}"`;

    try {
      const res = await callGeminiWithAutoModel(config.geminiApiKey, config.geminiModel, {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.1, maxOutputTokens: 256, responseMimeType: 'application/json' }
      });
      if (res.ok && res.text) {
        const raw = res.text.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) {
          const out = [];
          for (const item of arr.slice(0, 1)) {
            const txt = sanitizeMemoryText(item?.text || '');
            if (txt.length >= 10 && !isDuplicateMemoryNote([...existingNotes, ...out], txt)) {
              out.push({
                category: String(item?.category || 'Định hướng cá nhân').trim().slice(0, 40),
                text: txt,
                source: 'auto'
              });
            }
          }
          return out;
        }
      }
    } catch {
      // Im lặng rơi về bộ lọc cục bộ
    }
  }

  return extractMemoryRuleBased(cleanQ, existingNotes);
}
