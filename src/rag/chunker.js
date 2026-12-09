// Tầng Phân mảnh Dữ liệu Tri thức cho RAG (Hybrid Domain-Aware & Recursive Sliding-Window Chunker)
// Áp dụng kết hợp 3 kỹ thuật Chunking hiện đại trong kiến trúc RAG học thuật & công nghiệp:
// 1. Contextual Atomic Chunking cho Đề cương học phần (1 CLO = 1 Chunk gắn kèm Contextual Header của môn học)
// 2. Structured Entity Chunking cho Khung năng lực quốc tế (ESCO / O*NET / IS2020)
// 3. Recursive Sentence-Aware Sliding-Window Chunking (có chunkSize & chunkOverlap gối đầu ngữ cảnh) cho văn bản Tin tuyển dụng (JD).

import { RAG_CHUNKING_CONFIG } from '../data/rag_knowledge_config.js';
import { VLU_COURSE_CODE_ALIASES } from '../data/vlu_transcript_dict.js';

/**
 * Ước lượng số lượng subword tokens của một mảnh văn bản tiếng Việt / song ngữ
 */
export function estimateTokenCount(text) {
  const clean = String(text || '').trim();
  if (!clean) return 0;
  const wordCount = clean.split(/\s+/).length;
  const byChars = Math.ceil(clean.length / RAG_CHUNKING_CONFIG.avgCharsPerTokenVi);
  return Math.max(wordCount, byChars);
}

/**
 * Chia nhỏ văn bản dài thành các đơn vị câu / mệnh đề tự nhiên theo danh sách dấu phân tách ưu tiên (Recursive Split)
 */
export function splitIntoSemanticUnits(rawText, separators = RAG_CHUNKING_CONFIG.separators) {
  const clean = String(rawText || '').replace(/\r\n/g, '\n').trim();
  if (!clean) return [];

  // Tách sơ cấp theo dòng, gạch đầu dòng, dấu chấm câu, chấm phẩy
  const segments = clean
    .split(/(?:\n+|[•●▪◦]|\.\s+|;\s+)/g)
    .map(s => s.replace(/^[-*+\d.)\s]+/, '').trim())
    .filter(Boolean);

  const fineSegments = [];
  const maxUnit = RAG_CHUNKING_CONFIG.jdChunkSizeChars;

  for (const seg of segments) {
    if (seg.length <= maxUnit) {
      fineSegments.push(seg);
    } else {
      // Nếu 1 câu quá dài (> chunkSize), tiếp tục tách đệ quy theo dấu phẩy rồi khoảng trắng
      const subParts = seg.split(/,\s+/g).map(s => s.trim()).filter(Boolean);
      for (const sp of subParts) {
        if (sp.length <= maxUnit) {
          fineSegments.push(sp);
        } else {
          const words = sp.split(/\s+/);
          let buf = '';
          for (const w of words) {
            if ((buf + ' ' + w).trim().length > maxUnit && buf) {
              fineSegments.push(buf.trim());
              buf = w;
            } else {
              buf = (buf + ' ' + w).trim();
            }
          }
          if (buf) fineSegments.push(buf.trim());
        }
      }
    }
  }

  return fineSegments;
}

/**
 * Thuật toán Cắt mảnh Cửa sổ trượt có Gối đầu ngữ cảnh (Recursive Sentence-Aware Sliding-Window Chunker):
 * Ghép các mệnh đề ngữ nghĩa cho tới ngưỡng `chunkSize`, sau đó giữ lại phần đuôi `chunkOverlap` ký tự
 * chuyển sang đầu chunk tiếp theo để không làm đứt mạch ngữ cảnh giữa hai mảnh liên tiếp.
 */
export function recursiveSlidingWindowChunk(
  rawText,
  {
    chunkSize = RAG_CHUNKING_CONFIG.jdChunkSizeChars,
    chunkOverlap = RAG_CHUNKING_CONFIG.jdChunkOverlapChars,
    minChunkChars = RAG_CHUNKING_CONFIG.jdMinChunkChars
  } = {}
) {
  const clean = String(rawText || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= chunkSize) {
    return [clean];
  }

  const units = splitIntoSemanticUnits(rawText);
  if (units.length <= 1) {
    // Cắt trực tiếp theo cửa sổ trượt trên từ nếu văn bản không có dấu câu
    const chunks = [];
    let start = 0;
    const step = Math.max(30, chunkSize - chunkOverlap);
    while (start < clean.length) {
      let end = Math.min(clean.length, start + chunkSize);
      if (end < clean.length) {
        const lastSpace = clean.lastIndexOf(' ', end);
        if (lastSpace > start + step / 2) end = lastSpace;
      }
      const slice = clean.slice(start, end).trim();
      if (slice.length >= minChunkChars) chunks.push(slice);
      if (end >= clean.length) break;
      start = Math.max(start + 1, end - chunkOverlap);
      const nextSpace = clean.indexOf(' ', start);
      if (nextSpace !== -1 && nextSpace < start + 18) start = nextSpace + 1;
    }
    return chunks;
  }

  const chunks = [];
  let currentUnits = [];
  let currentLen = 0;

  for (const unit of units) {
    const addedLen = currentLen === 0 ? unit.length : currentLen + 2 + unit.length;
    if (addedLen > chunkSize && currentUnits.length > 0) {
      chunks.push(currentUnits.join('. ').replace(/\.\./g, '.'));

      // Giữ lại các mệnh đề cuối làm phần gối đầu ngữ cảnh (Sliding-Window Overlap)
      const overlapUnits = [];
      let overlapLen = 0;
      for (let i = currentUnits.length - 1; i >= 0; i--) {
        const u = currentUnits[i];
        if (overlapLen + u.length <= chunkOverlap || (overlapUnits.length === 0 && u.length <= chunkOverlap * 1.8)) {
          overlapUnits.unshift(u);
          overlapLen += u.length + 2;
        } else {
          break;
        }
      }
      currentUnits = [...overlapUnits];
      currentLen = currentUnits.join('. ').length;
    }

    currentUnits.push(unit);
    currentLen = currentUnits.join('. ').length;
  }

  if (currentUnits.length > 0) {
    const tail = currentUnits.join('. ').replace(/\.\./g, '.').trim();
    if (tail.length >= minChunkChars || chunks.length === 0) {
      chunks.push(tail);
    } else if (chunks.length > 0) {
      chunks[chunks.length - 1] = `${chunks[chunks.length - 1]}. ${tail}`;
    }
  }

  return chunks;
}

/**
 * 1. Phân mảnh Đề cương Học phần sang các Contextual CLO Chunks (Anthropic-style Contextual Retrieval Header)
 */
export function chunkCourseSyllabi(courses = [], studentRows = []) {
  const gradeMap = {};
  for (const r of (studentRows || [])) {
    const c = String(r.code || '').toUpperCase();
    gradeMap[c] = r.grade;
    if (VLU_COURSE_CODE_ALIASES[c]) gradeMap[VLU_COURSE_CODE_ALIASES[c]] = r.grade;
  }

  const chunks = [];

  for (const course of courses) {
    const clos = course.clos || [];
    const majorId = course.majorId || 'cntt_httt';
    const svGrade = gradeMap[course.code.toUpperCase()];

    clos.forEach((clo, idx) => {
      const citationTag = `CLO:${clo.id}`;
      const contextHeader = `Học phần ${course.code} - ${course.name} (${course.credits} TC, Mức Bloom: ${clo.bloom}${svGrade !== undefined && svGrade !== null ? `, Điểm SV: ${svGrade}/10` : ''})`;
      const contextualizedText = `[${contextHeader}] ${clo.text}`;

      chunks.push({
        chunkId: `${citationTag}#C0`,
        citationTag,
        collection: 'CLO',
        parentDocId: course.code,
        majorId,
        chunkIndex: idx,
        totalChunksInDoc: clos.length,
        strategy: 'atomic_proposition_with_context',
        title: `${clo.id} · ${course.name}`,
        subtitle: `Học phần ${course.code} (${course.credits} TC) · Mức Bloom: ${clo.bloom}${svGrade !== undefined && svGrade !== null ? ` · Điểm SV: ${svGrade}/10` : ''}`,
        contextHeader,
        rawContent: clo.text,
        contextualizedText,
        charLength: clo.text.length,
        tokenCount: estimateTokenCount(contextualizedText)
      });
    });
  }

  // Bổ sung mảnh ngữ nghĩa tự động cho các học phần trong PDF ngoài danh mục CLO cố định
  for (const row of (studentRows || [])) {
    const upperCode = String(row.code || '').toUpperCase();
    const citationTag = `CLO:${upperCode}.AUTO`;
    if (chunks.some(c => c.citationTag === citationTag)) continue;

    const rawContent = `Học phần "${row.name}" trong bảng điểm PDF được AI đối chiếu ngữ nghĩa sang khung kỹ năng chuyên ngành tương ứng.`;
    const contextHeader = `Học phần PDF ${upperCode} - ${row.name} (${row.credits} TC, Điểm SV: ${row.grade ?? 'Đang học'}/10)`;
    const contextualizedText = `[${contextHeader}] ${rawContent}`;

    chunks.push({
      chunkId: `${citationTag}#C0`,
      citationTag,
      collection: 'CLO',
      parentDocId: upperCode,
      majorId: 'ALL',
      chunkIndex: 0,
      totalChunksInDoc: 1,
      strategy: 'inferred_course_chunk',
      title: `${upperCode}.AUTO · ${row.name}`,
      subtitle: `Học phần trong bảng điểm PDF (${row.credits} TC · Điểm SV: ${row.grade ?? 'Đang học'}/10) · Suy luận ngữ nghĩa đa ngành`,
      contextHeader,
      rawContent,
      contextualizedText,
      charLength: rawContent.length,
      tokenCount: estimateTokenCount(contextualizedText)
    });
  }

  return chunks;
}

/**
 * 2. Phân mảnh Khung năng lực chuẩn quốc tế (ESCO / O*NET / IS2020) sang các Taxonomy Entity Chunks
 */
export function chunkSkillTaxonomy(allSkills = [], profileMap = {}) {
  return (allSkills || []).map((skill) => {
    const citationTag = `KSA:${skill.id}`;
    const p = profileMap?.[skill.id];
    const kwStr = (skill.keywords || []).join(', ');
    const displayName = skill.nameVi || skill.nameEn || skill.id;
    const fwLabel = skill.framework === 'ONET' ? 'O*NET' : (skill.framework || '');
    const contextHeader = `Kỹ năng ${fwLabel} (${skill.id}) - ${displayName}${skill.nameEn && skill.nameEn !== displayName ? ` | ${skill.nameEn}` : ''}`;
    const desc = skill.description || '';
    const contextualizedText = `[${contextHeader}] ${desc}${kwStr ? ` Từ khóa chuyên môn: ${kwStr}.` : ''}`;

    return {
      chunkId: `${citationTag}#C0`,
      citationTag,
      collection: 'KSA',
      parentDocId: skill.id,
      majorId: skill.majorId || 'cntt_httt',
      chunkIndex: 0,
      totalChunksInDoc: 1,
      strategy: 'taxonomy_entity_profile',
      title: `${displayName} (${fwLabel})`,
      subtitle: `${skill.nameEn || ''} · Mã chuẩn: ${skill.id}${p ? ` · Năng lực SV: ${p.score}/3.0 (P=${p.normalized})` : ''}`,
      uri: skill.uri || '',
      contextHeader,
      rawContent: desc,
      contextualizedText,
      charLength: desc.length,
      tokenCount: estimateTokenCount(contextualizedText)
    };
  });
}

/**
 * 3. Phân mảnh Kho Tin tuyển dụng (JD) bằng Recursive Sliding-Window Chunker (có chunkSize & chunkOverlap)
 * Mỗi JD dài được cắt thành nhiều mảnh chồng lấp ngữ cảnh (#C0, #C1, #C2...) nhưng cùng liên kết về mã trích dẫn gốc `citationTag = jd.id`
 */
export function chunkJobDescriptions(jobRoles = [], jdMappings = [], chunkOptions = {}) {
  const chunks = [];
  const seenSentencePerJd = new Set();

  for (const role of (jobRoles || [])) {
    const majorId = role.majorId || 'cntt_httt';
    for (const jd of (role.sampleJDs || [])) {
      const textSlices = recursiveSlidingWindowChunk(jd.evidence, chunkOptions);
      const total = Math.max(1, textSlices.length);

      textSlices.forEach((sliceText, idx) => {
        const contextHeader = `Tin tuyển dụng ${jd.id} (${jd.source}) - Vị trí: ${jd.title} (${role.shortTitle}, ${jd.company}, Lương: ${jd.salary})`;
        const contextualizedText = `[${contextHeader}] ${sliceText}`;
        seenSentencePerJd.add(`${jd.id}::${sliceText}`);

        chunks.push({
          chunkId: `${jd.id}#C${idx}`,
          citationTag: jd.id,
          collection: 'JD',
          parentDocId: jd.id,
          majorId,
          chunkIndex: idx,
          totalChunksInDoc: total,
          strategy: total > 1 ? 'recursive_sliding_window' : 'single_window_jd',
          title: jd.title,
          subtitle: `Nguồn: ${jd.source} · ${jd.company}${jd.level ? ` · Cấp bậc: ${jd.level}` : ''}${jd.salary ? ` · Lương: ${jd.salary}` : ''}`,
          url: jd.url || '',
          contextHeader,
          rawContent: sliceText,
          fullParentContent: jd.evidence,
          contextualizedText,
          charLength: sliceText.length,
          tokenCount: estimateTokenCount(contextualizedText)
        });
      });
    }
  }

  // Bổ sung các mảnh câu bằng chứng tinh lọc (Atomic JD Sentence Chunks) đã qua kiểm duyệt HITL trong jdMappings
  for (const jm of (jdMappings || [])) {
    if (jm.status === 'rejected' || !jm.sentence || !jm.jdId) continue;
    const dedupKey = `${jm.jdId}::${jm.sentence}`;
    if (seenSentencePerJd.has(dedupKey)) continue;
    seenSentencePerJd.add(dedupKey);

    const contextHeader = `Bằng chứng JD ${jm.jdId} (${jm.source || 'Doanh nghiệp'}) - ${jm.jobTitle || ''} -> Kỹ năng ${jm.skillId}`;
    const contextualizedText = `[${contextHeader}] ${jm.sentence}`;

    chunks.push({
      chunkId: `${jm.jdId}#M_${jm.id}`,
      citationTag: jm.jdId,
      collection: 'JD',
      parentDocId: jm.jdId,
      majorId: jm.majorId || 'cntt_httt',
      chunkIndex: 99,
      totalChunksInDoc: 1,
      strategy: 'verified_jd_sentence_chunk',
      title: jm.jobTitle || jm.jdId,
      subtitle: `Nguồn: ${jm.source || 'JD'} · Ánh xạ ${jm.skillId} (Tin cậy: ${jm.confidence})`,
      contextHeader,
      rawContent: jm.sentence,
      fullParentContent: jm.sentence,
      contextualizedText,
      charLength: jm.sentence.length,
      tokenCount: estimateTokenCount(contextualizedText)
    });
  }

  return chunks;
}

/**
 * Xây dựng toàn bộ Kho Mảnh Tri thức RAG hợp nhất (Unified RAG Chunk Corpus) trên cả 3 Collection (CLO + KSA + JD)
 */
export function buildRagCorpusChunks({
  courses = [],
  jobRoles = [],
  jdMappings = [],
  studentRows = [],
  profileMap = {},
  allSkills = []
} = {}) {
  const cloChunks = chunkCourseSyllabi(courses, studentRows);
  const ksaChunks = chunkSkillTaxonomy(allSkills, profileMap);
  const jdChunks = chunkJobDescriptions(jobRoles, jdMappings);
  return [...cloChunks, ...ksaChunks, ...jdChunks];
}

/**
 * Thống kê chi tiết kho mảnh dữ liệu RAG (số lượng chunks theo từng Collection, độ dài trung bình & tổng số tokens)
 */
export function computeRagChunkStats(chunks = []) {
  const totalChunks = chunks.length;
  const byCollection = { CLO: 0, KSA: 0, JD: 0 };
  let totalTokens = 0;
  let totalChars = 0;

  for (const ch of chunks) {
    byCollection[ch.collection] = (byCollection[ch.collection] || 0) + 1;
    totalTokens += ch.tokenCount || 0;
    totalChars += ch.charLength || 0;
  }

  return {
    totalChunks,
    byCollection,
    totalTokens,
    avgCharsPerChunk: totalChunks > 0 ? Math.round(totalChars / totalChunks) : 0,
    avgTokensPerChunk: totalChunks > 0 ? Math.round(totalTokens / totalChunks) : 0
  };
}
