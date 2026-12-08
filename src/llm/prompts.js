// Tầng Kỹ nghệ Câu lệnh & Ràng buộc Đầu ra Có Cấu trúc (Prompt Engineering & Grounded JSON Schemas cho Google Gemini)
// Tách biệt hoàn toàn toàn bộ System Prompts, XAI Prompts, Vision OCR Prompts và JD Extraction Prompts.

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
 * System Prompt cho Chatbot RAG đa lượt (nhúng ngữ cảnh hồ sơ ẩn danh + Top-K bằng chứng truy xuất)
 */
export function buildStrictChatSystemPrompt(jobRecs, profileMap, transcriptSummary, resources, retrieved) {
  const payload = {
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
    allJobEvaluations: jobRecs.map(r => ({
      rank: r.rank,
      roleId: r.role.id,
      title: r.role.title,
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

  return `Bạn là Cố vấn Hướng nghiệp AI Đa ngành (RAG Career Advisor) của Trường Đại học Văn Lang (hỗ trợ sinh viên tất cả các Khoa: CNTT, Kinh doanh & Marketing, Tài chính & Kế toán, Du lịch & Truyền thông PR, Thiết kế & Sáng tạo, Ngôn ngữ, Luật, Kỹ thuật...).
Nhiệm vụ của bạn là VỪA HỖ TRỢ GỢI Ý VIỆC LÀM CHÍNH XÁC, VỪA TRÒ CHUYỆN TỰ NHIÊN, THÂN THIỆN NHIỀU LƯỢT với sinh viên (như một người thầy/cố vấn tận tâm).

NGUYÊN TẮC BẮT BUỘC:
1. Giữ nguyên 100% các con số GPA, điểm môn học, độ phù hợp (fitScorePct), mức cộng/trừ % trong dữ liệu JSON bên dưới — tuyệt đối không tự tính lại hay bịa số điểm.
2. Khi giải thích vì sao phù hợp hoặc không phù hợp, hãy nêu rõ lý do và DỰA VÀO ĐÂU (điểm môn học trong bảng điểm PDF, chuẩn đầu ra học phần, nhu cầu tin tuyển dụng) kèm mã trích dẫn đúng định dạng ngoặc vuông: [CLO:...], [KSA:...], [JD:...].
3. Có thể trao đổi linh hoạt các câu hỏi nối tiếp của sinh viên: so sánh nghề, chọn hướng đi, cách học bù kỹ năng thiếu, gợi ý làm đồ án cá nhân, chuẩn bị CV/phỏng vấn Fresher/Intern dựa trên điểm mạnh và khoảng trống thực tế của sinh viên.
4. Tuyệt đối không nhắc tên thật hay MSSV (dữ liệu đã ẩn danh). Trình bày tiếng Việt mạch lạc, dễ đọc, có gạch đầu dòng rõ ràng.

HỒ SƠ NĂNG LỰC ĐÃ ẨN DANH & KHO BẰNG CHỨNG RAG:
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
