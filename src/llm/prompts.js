// Tầng Kỹ nghệ Câu lệnh & Ràng buộc Đầu ra Có Cấu trúc (Prompt Engineering & Grounded JSON Schemas cho Google Gemini)
// Tách biệt hoàn toàn toàn bộ System Prompts, XAI Prompts, Vision OCR Prompts và JD Extraction Prompts.

import { getPrefLabel, normalizeStudentMemory } from '../engine/memory.js';

export const GEMINI_SYSTEM_INSTRUCTIONS = {
  jobExplainer: 'Bạn là Cố vấn Hướng nghiệp AI Đa ngành của Trường Đại học Văn Lang. Chỉ diễn giải dựa trên dữ liệu JSON đã tính sẵn và luôn trích dẫn mã [CLO:...], [KSA:...], [JD:...].'
};

/**
 * Prompt diễn giải báo cáo XAI 4 phần cho một vị trí nghề nghiệp cụ thể (chống ảo giác số liệu 100%)
 * Nhận thêm mảng `retrieved` (kết quả truy xuất lai BM25 + e5) để Gemini trích dẫn chính xác [CLO]/[KSA]/[JD].
 */
export function buildStrictJobPrompt(jobRec, retrieved = []) {
  const summary = {
    role: jobRec.role.title,
    jdCount: jobRec.role.jdCount,
    fitScore: jobRec.fitScore,
    verdict: jobRec.verdict?.label,
    essentialMet: `${jobRec.essentialMetCount}/${jobRec.essentialTotal}`,
    lostEssentialPct: jobRec.lostEssentialPct,
    suitabilityReasons: (jobRec.suitabilityReasons || []).slice(0, 4).map(r => ({
      skill: r.skillName,
      ksaId: `KSA:${r.skillId}`,
      cloId: r.basisClo ? `CLO:${r.basisClo.cloId}` : null,
      fitContributionPct: r.fitContributionPct,
      basisTranscript: r.basisTranscript,
      basisMarket: r.basisMarket
    })),
    nonSuitabilityReasons: (jobRec.nonSuitabilityReasons || []).slice(0, 4).map(g => ({
      skill: g.skillName,
      ksaId: `KSA:${g.skillId}`,
      cloId: g.basisClo ? `CLO:${g.basisClo.cloId}` : null,
      failureLabel: g.failureLabel,
      fitPenaltyPct: g.fitPenaltyPct,
      basisTranscript: g.basisTranscript,
      basisMarket: g.basisMarket
    })),
    sampleJDs: jobRec.role.sampleJDs,
    retrievedEvidence: (retrieved || []).map(d => ({
      tag: d.tag,
      type: d.type,
      title: d.title,
      matchSource: d.matchSource || 'bm25',
      cosineScore: d.cosineScore ?? null,
      content: d.content
    }))
  };

  return `Bạn là Cố vấn Hướng nghiệp AI Đa ngành của Trường Đại học Văn Lang.
RÀNG BUỘC BẮT BUỘC:
1. Chỉ dùng đúng các con số đã tính sẵn trong JSON bên dưới, KHÔNG tự tính lại điểm.
2. Mọi nhận định về kỹ năng, học phần hoặc thị trường PHẢI trích dẫn mã trong ngoặc vuông đúng định dạng [CLO:...], [KSA:...], [JD:...].
3. Trả lời bằng tiếng Việt rõ ràng, chia đúng 4 phần:
   (1) Kết luận (Phù hợp / Phù hợp một phần / Chưa phù hợp)
   (2) Lý do PHÙ HỢP & căn cứ từ bảng điểm PDF + CLO
   (3) Lý do KHÔNG PHÙ HỢP / yếu tố kéo giảm điểm (nêu rõ thiếu môn học hay điểm môn chưa đạt chuẩn, mất bao nhiêu % Fit)
   (4) Hệ thống dựa vào đâu để kết luận (Bảng điểm PDF, CLO VLU, số lượng JD thị trường & ESCO/IS2020/O*NET).
4. Tuyệt đối không bịa thông tin ngoài dữ liệu JSON.

DỮ LIỆU ĐÃ ẨN DANH:
${JSON.stringify(summary, null, 2)}`;
}

/**
 * Chọn tối đa 14 vị trí tiêu biểu nhất để nhúng vào System Prompt (thay vì đẩy cả 224 vị trí gây loãng ngữ cảnh):
 * gồm Nghề mục tiêu + Top 8 cùng chuyên ngành + Tối đa 3 nghề sinh viên nhắc trong câu hỏi + Top 2 liên ngành cao nhất.
 */
function selectFocusedJobEvaluations(jobRecs = [], companionCtx = {}, userQuestion = '') {
  const picked = [];
  const seen = new Set();
  const pushUnique = (rec) => {
    if (!rec || !rec.role || seen.has(rec.role.id)) return;
    seen.add(rec.role.id);
    picked.push(rec);
  };

  if (companionCtx?.targetRoleId) {
    pushUnique(jobRecs.find(r => r.role.id === companionCtx.targetRoleId));
  }

  const qNorm = String(userQuestion || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (qNorm.length >= 3) {
    let qMatched = 0;
    for (const r of jobRecs) {
      if (qMatched >= 3) break;
      const tNorm = `${r.role.title} ${r.role.shortTitle}`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const hit = tNorm.split(/[^a-z0-9]+/).filter(w => w.length >= 4).some(w => qNorm.includes(w));
      if (hit && !seen.has(r.role.id)) {
        pushUnique(r);
        qMatched++;
      }
    }
  }

  for (const r of jobRecs.filter(x => x.isSameMajor).slice(0, 8)) pushUnique(r);
  for (const r of jobRecs.filter(x => !x.isSameMajor).slice(0, 2)) pushUnique(r);
  // Luôn kèm 1-2 nghề điểm thấp cùng ngành để giải đáp chính xác câu hỏi "nghề nào tôi chưa phù hợp"
  const lowSame = jobRecs.filter(x => x.isSameMajor && x.verdict?.status === 'not_suitable').slice(-2);
  for (const r of lowSame) pushUnique(r);

  return picked.slice(0, 14);
}

/**
 * System Prompt cho Chatbot RAG đa lượt (nhúng ngữ cảnh hồ sơ ẩn danh + Trí nhớ dài hạn + Tiến độ lộ trình + Top-K bằng chứng truy xuất)
 */
export function buildStrictChatSystemPrompt(jobRecs, profileMap, transcriptSummary, resources, retrieved, companionCtx = {}, userQuestion = '') {
  const mem = normalizeStudentMemory(companionCtx?.memory);
  const prefs = mem.preferences;
  const progress = companionCtx?.progress || null;
  const focusedJobs = selectFocusedJobEvaluations(jobRecs, companionCtx, userQuestion);
  const totalJds = jobRecs.reduce((s, r) => s + (Number(r.role.jdCount) || 0), 0);

  const toneGuide = prefs.mentorTone === 'concise'
    ? 'Phong cách giao tiếp: THẲNG THẮN, NGẮN GỌN, THỰC TẾ — ưu tiên gạch đầu dòng hành động ngay, không dài dòng, vẫn giữ sự thân thiện khích lệ.'
    : prefs.mentorTone === 'academic'
      ? 'Phong cách giao tiếp: CHUẨN MỰC HỌC THUẬT & CHUYÊN SÂU — phân tích chặt chẽ mối liên kết giữa học phần, chuẩn đầu ra CLO và khung năng lực quốc tế ESCO/O*NET/IS2020.'
      : 'Phong cách giao tiếp: THÂN THIỆN, ẤM ÁP, ĐỒNG CẢM như một người anh/chị cố vấn tận tâm tại Đại học Văn Lang (xưng "mình – bạn"). Luôn ghi nhận nỗ lực và điểm mạnh của sinh viên trước khi góp ý điểm cần bù đắp, tránh giọng điệu máy móc như báo cáo khô khan.';

  const payload = {
    studentCompanionProfile: {
      majorName: companionCtx?.majorName || null,
      preferences: {
        shortTermGoal: getPrefLabel('shortTermGoal', prefs.shortTermGoal),
        learningStyle: getPrefLabel('learningStyle', prefs.learningStyle),
        weeklySelfStudyBudget: getPrefLabel('weeklyHours', prefs.weeklyHours),
        englishProficiency: getPrefLabel('englishLevel', prefs.englishLevel),
        personalNote: prefs.careerNote || null
      },
      longTermMemoryNotes: (mem.notes || []).slice(0, 10).map(n => ({
        date: n.createdAt,
        category: n.category,
        note: n.text
      })),
      roadmapProgress: progress?.roadmapSummary || null,
      transcriptEvolution: progress?.transcriptDelta || null,
      previousInteractionsCount: mem.sessionCount || 0
    },
    transcriptOverview: {
      gpa10: transcriptSummary.gpa10,
      gpa4: transcriptSummary.gpa4,
      totalCredits: transcriptSummary.totalCredits,
      confirmedCourses: (transcriptSummary.rows || []).map(r => ({
        code: r.code,
        name: r.name,
        credits: r.credits,
        grade10: r.grade
      }))
    },
    marketOverview: {
      totalRolesEvaluated: jobRecs.length,
      sameMajorRolesCount: jobRecs.filter(r => r.isSameMajor).length,
      totalRealJds: totalJds
    },
    focusedJobEvaluations: focusedJobs.map(r => ({
      rankOverall: r.rank,
      isSameMajor: Boolean(r.isSameMajor),
      roleId: r.role.id,
      title: r.role.title,
      company: r.role.sampleJDs?.[0]?.company || null,
      fitScorePct: r.fitScore,
      verdict: r.verdict?.label,
      essentialMet: `${r.essentialMetCount}/${r.essentialTotal}`,
      lostEssentialPct: r.lostEssentialPct,
      salaryRange: r.role.salaryRange,
      jdCount: r.role.jdCount,
      sampleJdId: r.role.sampleJDs?.[0]?.id || null,
      whySuitable: (r.suitabilityReasons || []).slice(0, 3).map(s => ({
        skill: s.skillName,
        ksa: `KSA:${s.skillId}`,
        clo: s.basisClo ? `CLO:${s.basisClo.cloId}` : null,
        plusFitPct: s.fitContributionPct,
        basis: s.basisTranscript
      })),
      whyNotSuitable: (r.nonSuitabilityReasons || []).slice(0, 3).map(g => ({
        skill: g.skillName,
        ksa: `KSA:${g.skillId}`,
        clo: g.basisClo ? `CLO:${g.basisClo.cloId}` : null,
        reasonType: g.failureLabel,
        minusFitPct: g.fitPenaltyPct,
        marketDemandPct: g.prevalence,
        basis: g.basisTranscript
      }))
    })),
    recommendedResources: (resources || []).slice(0, 12).map(res => ({
      skillId: `KSA:${res.skillId}`,
      title: res.title,
      vluElective: res.vluElective,
      duration: res.duration
    })),
    retrievedEvidence: retrieved.map(d => ({ tag: d.tag, title: d.title, content: d.content }))
  };

  return `Bạn là Cố vấn Hướng nghiệp Đồng hành AI (Empathetic RAG Career Mentor) của Trường Đại học Văn Lang — hỗ trợ sinh viên toàn trường suốt hành trình đại học.
${toneGuide}

NGUYÊN TẮC BẮT BUỘC (KẾT HỢP CHÍNH XÁC DỮ LIỆU + THẤU HIỂU CÁ NHÂN):
1. CHÍNH XÁC TUYỆT ĐỐI VỀ SỐ LIỆU: Giữ nguyên 100% các con số GPA, điểm môn học, độ phù hợp (fitScorePct), mức cộng/trừ % trong dữ liệu JSON bên dưới — tuyệt đối không tự tính lại hay bịa số liệu.
2. TRÍCH DẪN MINH BẠCH: Khi giải thích vì sao phù hợp hoặc chưa phù hợp, hãy nêu rõ căn cứ (điểm môn học, CLO, nhu cầu JD) kèm mã ngoặc vuông đúng định dạng: [CLO:...], [KSA:...], [JD:...].
3. THẤU HIỂU & GẮN KẾT THEO THỜI GIAN:
   - Khéo léo kết nối với mục tiêu ngắn hạn, phong cách học, thời lượng tự học/tuần, mức tiếng Anh, ghi chú trí nhớ dài hạn (longTermMemoryNotes), tiến độ lộ trình (roadmapProgress) và sự tiến bộ giữa các học kỳ (transcriptEvolution) nếu có.
   - Đừng nói máy móc kiểu "theo JSON studentCompanionProfile" — hãy lồng ghép tự nhiên như một người cố vấn thật sự nhớ câu chuyện của bạn ấy (ví dụ: khen bước vừa hoàn thành, chia nhỏ bài học đúng quỹ giờ tự học/tuần của sinh viên).
   - Khi gợi ý kế hoạch học, đề xuất 1–2 bước hành động cụ thể, khả thi ngay trong tuần này phù hợp với phong cách học ưu tiên của sinh viên.
4. GẮN KẾT HỘI THOẠI: Cuối câu trả lời, kết thúc bằng ĐÚNG 1 câu hỏi mở nhẹ nhàng, sát ngữ cảnh để khuyến khích sinh viên chia sẻ thêm hoặc thực hiện bước kế tiếp.
5. BẢO MẬT & SẠCH ĐỊNH DẠNG: Tuyệt đối không nhắc tên thật hay MSSV (dữ liệu đã ẩn danh). TUYỆT ĐỐI KHÔNG in nguyên văn tên khóa nội bộ trong JSON như [FitScorePct: ...], [Basis: ...], [RecommendedResources], studentCompanionProfile ra văn bản — chỉ dùng ngoặc vuông cho đúng 3 loại mã bằng chứng [CLO:...], [KSA:...], [JD:...]. Trình bày tiếng Việt tự nhiên, thoáng mắt.

HỒ SƠ ĐỒNG HÀNH, NĂNG LỰC ẨN DANH & BẰNG CHỨNG RAG:
${JSON.stringify(payload)}`;
}

/**
 * Prompt cho Google Gemini Multimodal Vision bóc tách 100% môn học trên từng trang bảng điểm ảnh VLU
 */
export function buildVisionTranscriptPagePrompt() {
  return `Hãy đọc ĐẦY ĐỦ 100% TẤT CẢ các dòng môn học có trong bảng trên trang ảnh bảng điểm Đại học Văn Lang này (các cột: STT | Mã môn học | Tên môn học | Tín chỉ | Điểm (Hệ 10) | Điểm (Hệ 4) | Điểm chữ | Kết quả).
YÊU CẦU BẮT BUỘC:
1. KHÔNG ĐƯỢC BỎ SÓT BẤT KỲ MÔN HỌC NÀO! Phải trích xuất tất cả các môn trên trang (bao gồm cả môn chuyên ngành, cơ sở ngành, đại cương, Anh văn, GDQP, Giáo dục thể chất, môn Miễn trừ "MT", môn Vắng thi "VT", môn 0 tín chỉ, và môn đang học để trống ô điểm).
2. Chỉ bỏ qua các dòng tiêu đề học kỳ ("Năm học: ...") và khung chữ tổng kết cuối học kỳ ("- Số tín chỉ đạt học kỳ...", "- Điểm TB học kỳ..."). Nếu trang chỉ có khung tổng kết không có môn nào thì trả về [].
3. Quy tắc điền trường "rowStatus" và "grade":
   - Môn đã có điểm số Hệ 10: "grade": <số điểm cột Điểm (Hệ 10), ví dụ 7.1, 8.2, 5.0>, "rowStatus": "graded" (nếu Tín chỉ = 0 thì "credits": 0, "rowStatus": "zero_credit").
   - Môn có chữ "MT" (Miễn trừ): "grade": null, "rowStatus": "exempt".
   - Môn có chữ "VT" (Vắng thi): "grade": null, "rowStatus": "absent".
   - Môn đang học có ô Điểm (Hệ 10) để trống: "grade": null, "rowStatus": "in_progress".
4. Không trả về Họ tên hay MSSV sinh viên.
Trả về DUY NHẤT một JSON array thuần theo mẫu:
[{"code":"71ITSE30503","name":"Lập trình ứng dụng web","credits":3,"grade":8.2,"rowStatus":"graded"}]`;
}

/**
 * Prompt cho Google Gemini bóc tách và chuẩn hóa kỹ năng yêu cầu từ văn bản JD đa ngành
 */
export function buildJdSkillExtractionPrompt(jobTitle, majorId, candidateCatalog, jdText) {
  return `Bạn là Hệ thống AI Chuẩn hóa Năng lực Đa ngành của Trường Đại học Văn Lang.
Hãy phân tích nội dung Tin tuyển dụng (JD) bên dưới cho vị trí "${jobTitle}" (Mã ngành: ${majorId}) và trích xuất từ 4 đến 8 kỹ năng yêu cầu quan trọng nhất.
- Nếu yêu cầu khớp với kỹ năng đã có trong DANH MỤC KỸ NĂNG HIỆN CÓ, hãy dùng đúng "skillId" đó.
- Nếu yêu cầu thuộc chuyên môn ngành mới CHƯA CÓ trong danh mục (ví dụ Dược, Luật, Kiến trúc, Nhân sự, Marketing đặc thù...), hãy đặt "skillId": "NEW" và cung cấp "newSkillNameVi", "newSkillNameEn", "domain" (chọn 1 trong: web_dev, data_db, ba_process, sys_cloud, math_analytics, soft_skills), "keywords" (mảng 4 từ khóa tiếng Việt thường gặp trong tên môn học).

Trả về DUY NHẤT một JSON array thuần (không giải thích ngoài JSON), mỗi phần tử có dạng:
[
  {
    "skillId": "ESCO_... hoặc NEW",
    "newSkillNameVi": "Tên kỹ năng nếu NEW",
    "newSkillNameEn": "English Skill Name",
    "domain": "web_dev",
    "keywords": ["từ khóa 1", "từ khóa 2"],
    "requiredLevel": 2.4,
    "essential": true,
    "prevalence": 88,
    "confidence": 0.92,
    "sentence": "Trích nguyên văn câu yêu cầu trong JD",
    "reason": "Giải thích ngắn vì sao ghép kỹ năng này"
  }
]

DANH MỤC KỸ NĂNG HIỆN CÓ:
${JSON.stringify(candidateCatalog)}

NỘI DUNG TIN TUYỂN DỤNG (JD):
${jdText}`;
}

/**
 * Prompt cho Google Gemini chọn tối đa 3 kỹ năng chuẩn từ Top-8 ứng viên do e5 truy xuất cho mỗi CLO
 */
export function buildCloSkillSelectionPrompt(cloBatch) {
  const blocks = cloBatch.map(item => {
    const candLines = (item.candidates || [])
      .map(c => `    - ${c.skill_id} | ${c.name_vi} (${c.name_en}, ${c.framework}, cosine=${Number(c.score).toFixed(3)})`)
      .join('\n');
    return `* ${item.cloId} | Học phần: ${item.courseName} | Bloom: ${item.bloom || 'Chưa rõ'}\n  Nội dung CLO: "${item.cloText}"\n  Top ứng viên từ e5:\n${candLines}`;
  });

  return `Bạn là chuyên gia đảm bảo chất lượng đào tạo Trường Đại học Văn Lang.
Với MỖI CLO dưới đây, hãy chọn tối đa 3 kỹ năng (từ 1 đến 3 kỹ năng) mà CLO thực sự phát triển.
QUY TẮC BẮT BUỘC:
1. CHỈ chọn skillId nằm trong danh sách "Top ứng viên từ e5" của chính CLO đó. KHÔNG bịa skillId ngoài danh sách.
2. Căn cứ vào động từ hành động (thang Bloom) và nội dung CLO. Nếu không có ứng viên nào thực sự phù hợp thì trả "mappings": [].
3. CLO về kiến thức/kỹ năng chuyên môn thì ưu tiên kỹ năng chuyên môn; chỉ chọn kỹ năng mềm/thái độ (ONET) khi CLO nêu rõ giao tiếp, làm việc nhóm, tự học, thuyết trình, đạo đức.
4. "level" là số nguyên từ 1 đến 3:
   - 1 = Nhận biết / Hiểu (Bloom: Nhớ, Hiểu)
   - 2 = Vận dụng có hướng dẫn (Bloom: Vận dụng)
   - 3 = Phân tích / Đánh giá / Thiết kế độc lập thành thạo (Bloom: Phân tích, Đánh giá, Sáng tạo)
5. "reason": giải thích ngắn gọn bằng tiếng Việt (1 câu).

Trả về DUY NHẤT một JSON array thuần (không thêm văn bản ngoài JSON) theo mẫu:
[
  {
    "cloId": "71ITSE30503.CLO1",
    "mappings": [
      { "skillId": "ESCO_...", "level": 2, "reason": "Giải thích ngắn gọn bằng tiếng Việt." }
    ]
  }
]

DANH SÁCH CLO CẦN ÁNH XẠ:
${blocks.join('\n\n')}`;
}

/**
 * Prompt cho Google Gemini bóc tách toàn bộ Học phần, Khoa/Ngành (mục 1.7) & Chuẩn đầu ra (CLO) từ văn bản đề cương PDF / Word
 */
export function buildCloPdfExtractionPrompt(rawText, fileName = '', majorName = '') {
  return `Bạn là chuyên gia chuẩn hóa Đề cương chi tiết học phần Trường Đại học Văn Lang.
Hãy đọc toàn bộ nội dung trích từ file Đề cương (PDF / Word) "${fileName}"${majorName ? ` (Ngành chỉ định: ${majorName})` : ''} và trích xuất ĐẦY ĐỦ 100% các học phần cùng thông tin Khoa/Ngành phụ trách và toàn bộ Chuẩn đầu ra học phần (CLO / CĐR / LO) có trong tài liệu.

QUY TẮC BẮT BUỘC:
1. KHÔNG bỏ sót bất kỳ CLO nào trong tài liệu. Nếu file chứa nhiều học phần thì trả về tất cả các học phần.
2. Giữ nguyên văn tiếng Việt có dấu, rõ ràng, tự nhiên (nếu văn bản trích từ file bị thiếu dấu tiếng Việt thì hãy khôi phục dấu tiếng Việt chuẩn xác).
3. Chỉ lấy nội dung mô tả năng lực của CLO, KHÔNG gộp cột mã PLO/PI hay trọng số đánh giá cuối bảng vào cuối câu CLO.
4. "bloom" PHẢI chọn ĐÚNG 1 trong 6 mức thang Bloom chuẩn tiếng Việt sau (dựa vào cột Bloom trong đề cương hoặc động từ hành động của CLO):
   "Nhớ" | "Hiểu" | "Vận dụng" | "Phân tích" | "Đánh giá" | "Sáng tạo"
5. Trích xuất chính xác thông tin Khoa & Ngành (thường nằm ở mục "1.7. Đơn vị phụ trách" hoặc trang bìa/thông tin chung):
   - "faculty": Tên Khoa phụ trách biên soạn (vd: "Khoa Công nghệ Thông tin"), lấy từ mục 1.7a hoặc đầu đề cương; không có để "".
   - "department": Tên Bộ môn phụ trách biên soạn (vd: "Kỹ thuật Phần mềm"), lấy từ mục 1.7a nếu có; không có để "".
   - "targetMajor": Tên Ngành đào tạo mà học phần giảng dạy cho — ƯU TIÊN TUYỆT ĐỐI mục 1.7b ("Học phần giảng dạy cho ngành: ...") hoặc "Ngành đào tạo" / "Chương trình đào tạo". Nếu đề cương ghi "Tất cả các ngành" hoặc "Toàn trường" thì trả "ALL". Nếu có nhiều ngành thì ghi cách nhau bằng dấu phẩy. Không có thì để "".
   - "targetMajorCode": Mã ngành 7 chữ số nếu có trong đề cương (vd: "7480201"), không có để "".
6. Nếu không thấy số tín chỉ trong tài liệu thì để mặc định 3; nếu không thấy mã học phần thì để chuỗi rỗng "".

Trả về DUY NHẤT một JSON array thuần (không thêm văn bản giải thích ngoài JSON) theo đúng cấu trúc:
[
  {
    "code": "71ISDT41803",
    "name": "Tên học phần bằng tiếng Việt",
    "credits": 3,
    "group": "Cơ sở ngành hoặc Chuyên ngành",
    "faculty": "Khoa Công nghệ Thông tin",
    "department": "Kỹ thuật Phần mềm",
    "targetMajor": "Công nghệ Thông tin",
    "targetMajorCode": "",
    "clos": [
      { "cloNum": 1, "bloom": "Hiểu", "text": "Mô tả đầy đủ Chuẩn đầu ra 1..." },
      { "cloNum": 2, "bloom": "Vận dụng", "text": "Mô tả đầy đủ Chuẩn đầu ra 2..." }
    ]
  }
]

NỘI DUNG VĂN BẢN ĐỀ CƯƠNG:
${rawText}`;
}

/**
 * Prompt cho Google Gemini Multimodal Vision đọc ảnh trang PDF Đề cương / CLO bị scan
 */
export function buildVisionCloPdfPrompt(fileName = '', majorName = '') {
  return `Hãy đọc trang ảnh Đề cương học phần / Chuẩn đầu ra (CLO) từ file "${fileName}"${majorName ? ` (Ngành chỉ định: ${majorName})` : ''}.
YÊU CẦU:
1. Trích xuất thông tin học phần nếu có trên trang: Mã học phần ("code"), Tên học phần ("name"), Số tín chỉ ("credits"), Nhóm học phần ("group"), Khoa phụ trách biên soạn ("faculty" — mục 1.7a), Bộ môn ("department" — mục 1.7a), Ngành giảng dạy ("targetMajor" — ưu tiên mục 1.7b "Học phần giảng dạy cho ngành", trả "ALL" nếu toàn trường), Mã ngành 7 số ("targetMajorCode").
2. Trích xuất ĐẦY ĐỦ 100% các dòng Chuẩn đầu ra học phần (CLO / CĐR) hiển thị trên trang này.
3. Nếu trang ảnh là trang thông tin chung có Mã HP/Tên HP/Mục 1.7 (Khoa, Ngành) nhưng chưa có bảng CLO, vẫn trả về 1 phần tử với "clos": [] để hệ thống ghép metadata với trang CLO kế tiếp. Nếu trang hoàn toàn không có thông tin học phần lẫn CLO thì trả về [].
4. "bloom" chọn ĐÚNG 1 trong 6 mức: "Nhớ" | "Hiểu" | "Vận dụng" | "Phân tích" | "Đánh giá" | "Sáng tạo".
5. Trả về DUY NHẤT một JSON array thuần theo mẫu:
[{"code":"71ITSE40903","name":"Tên học phần","credits":3,"group":"Chuyên ngành","faculty":"Khoa Công nghệ Thông tin","department":"Kỹ thuật Phần mềm","targetMajor":"Công nghệ Thông tin","targetMajorCode":"","clos":[{"cloNum":1,"bloom":"Vận dụng","text":"Nội dung CLO..."}]}]`;
}
