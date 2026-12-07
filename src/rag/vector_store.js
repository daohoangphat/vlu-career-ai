// Tầng Lập chỉ mục Mảnh Văn bản & Truy xuất Ngữ nghĩa Lai BM25 + IDF cho RAG (Chunk-based Hybrid Vector / Lexical Store)
// Quy trình chuẩn RAG 4 bước:
// [Raw Documents (Courses, Skills, JDs)] -> [Chunker (chunker.js)] -> [Inverted IDF & Chunk Index] -> [BM25 + Contextual Top-K Retrieval]

import { SKILLS } from '../data/skills.js';
import { RAG_RETRIEVAL_CONFIG } from '../data/rag_knowledge_config.js';
import { buildRagCorpusChunks, computeRagChunkStats } from './chunker.js';

export function normalizeRagText(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Xây dựng Kho bằng chứng RAG từ tập các mảnh văn bản đã Chunking:
 * - Giữ nguyên cấu trúc tra cứu O(1) theo mã trích dẫn `registry[citationTag]` cho Ngăn kéo Bằng chứng (Evidence Drawer)
 * - Đồng thời lưu trữ danh sách mảnh chi tiết (`__ragChunks`), bảng trọng số nghịch đảo tần suất tài liệu (`__idfMap`)
 *   và độ dài trung bình chunk (`__avgDocLen`) dưới dạng thuộc tính ẩn (non-enumerable) để truy xuất BM25 chính xác đến từng chunk con!
 */
export function buildEvidenceRegistry(courses, cloMappings, jobRoles, studentRows, profileMap, allSkills = SKILLS, jdMappings = []) {
  const registry = {};

  // Bước 1: Chạy đường ống Chunking trên toàn bộ 3 nguồn tri thức (CLO, KSA, JD)
  const rawChunks = buildRagCorpusChunks({
    courses,
    jobRoles,
    jdMappings,
    studentRows,
    profileMap,
    allSkills
  });

  // Bước 2: Tiền xử lý token & tính tần suất xuất hiện tài liệu (Document Frequency) cho công thức BM25 IDF
  const docFreq = new Map();
  let totalTokenLen = 0;

  const indexedChunks = rawChunks.map(ch => {
    const normBody = normalizeRagText(ch.contextualizedText);
    const normHeader = normalizeRagText(ch.contextHeader);
    const tokens = normBody.split(' ').filter(Boolean);
    const tokenFreq = new Map();
    for (const tk of tokens) {
      tokenFreq.set(tk, (tokenFreq.get(tk) || 0) + 1);
    }
    for (const uniqueTk of tokenFreq.keys()) {
      docFreq.set(uniqueTk, (docFreq.get(uniqueTk) || 0) + 1);
    }
    totalTokenLen += tokens.length;

    // Ghi nhận bản ghi gốc vào registry[citationTag] phục vụ đối chiếu nguyên văn khi bấm chip [CLO:...], [KSA:...], [JD:...]
    if (!registry[ch.citationTag]) {
      registry[ch.citationTag] = {
        tag: ch.citationTag,
        type: ch.collection,
        title: ch.title,
        subtitle: ch.subtitle,
        content: ch.fullParentContent || ch.rawContent,
        searchText: normBody
      };
    } else if (ch.collection === 'JD' && ch.rawContent && !registry[ch.citationTag].searchText.includes(normBody)) {
      registry[ch.citationTag].searchText += ' ' + normBody;
    }

    return {
      ...ch,
      normBody,
      normHeader,
      docLen: Math.max(1, tokens.length),
      tokenFreq
    };
  });

  const N = Math.max(1, indexedChunks.length);
  const idfMap = new Map();
  for (const [term, df] of docFreq.entries()) {
    // Công thức Robertson-Sparck Jones BM25 IDF chống nhiễu từ phổ biến
    const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
    idfMap.set(term, idf);
  }

  const avgDocLen = totalTokenLen / N;
  const stats = computeRagChunkStats(rawChunks);

  // Đính kèm chỉ mục Chunks & BM25 Metadata dưới dạng non-enumerable để giữ nguyên 100% tương thích ngược
  Object.defineProperty(registry, '__ragChunks', { value: indexedChunks, enumerable: false });
  Object.defineProperty(registry, '__idfMap', { value: idfMap, enumerable: false });
  Object.defineProperty(registry, '__avgDocLen', { value: avgDocLen, enumerable: false });
  Object.defineProperty(registry, '__chunkStats', { value: stats, enumerable: false });

  return registry;
}

/**
 * Truy xuất Top-K mảnh văn bản (Chunks) liên quan nhất bằng thuật toán Hybrid BM25 + Contextual Header Boost,
 * sau đó hợp nhất theo mã trích dẫn để cung cấp bằng chứng giàu ngữ cảnh nhất cho Google Gemini & Chatbot RAG.
 */
export function retrieveEvidence(query, registry, topK = RAG_RETRIEVAL_CONFIG.defaultTopK) {
  const qTokens = [...new Set(normalizeRagText(query).split(' ').filter(t => t.length > 1))];
  if (qTokens.length === 0 || !registry) return [];

  const indexedChunks = registry.__ragChunks;

  // Nếu truyền vào một registry đã lập chỉ mục Chunks -> Chấm điểm trực tiếp trên từng Chunk bằng Hybrid BM25 + IDF!
  if (Array.isArray(indexedChunks) && indexedChunks.length > 0) {
    const idfMap = registry.__idfMap || new Map();
    const avgDocLen = registry.__avgDocLen || 25;
    const {
      bm25K1,
      bm25B,
      substringTokenWeight,
      contextualHeaderBoost,
      minSimilarityScore
    } = RAG_RETRIEVAL_CONFIG;

    const scoredChunks = [];

    for (const ch of indexedChunks) {
      let bm25Score = 0;
      let matchedTerms = 0;

      for (const qt of qTokens) {
        const tf = ch.tokenFreq.get(qt) || 0;
        const idf = idfMap.get(qt) ?? 1.1;

        if (tf > 0) {
          matchedTerms++;
          const numerator = tf * (bm25K1 + 1);
          const denominator = tf + bm25K1 * (1 - bm25B + bm25B * (ch.docLen / avgDocLen));
          let termScore = idf * (numerator / denominator);

          // Cộng thưởng nếu từ khóa nằm ngay trong Contextual Header (tên môn học / tên nghề / mã chuẩn)
          if (ch.normHeader.includes(qt)) {
            termScore *= contextualHeaderBoost;
          }
          bm25Score += termScore;
        } else if (qt.length >= 4 && ch.normBody.includes(qt)) {
          matchedTerms += 0.5;
          bm25Score += substringTokenWeight;
        }
      }

      const normalizedScore = bm25Score / Math.sqrt(qTokens.length * 2.5);
      if (matchedTerms > 0 && normalizedScore > minSimilarityScore) {
        scoredChunks.push({ chunk: ch, score: normalizedScore });
      }
    }

    scoredChunks.sort((a, b) => b.score - a.score);

    // Chọn Top-K mảnh tốt nhất (ưu tiên đa dạng tài liệu trích dẫn, nếu cùng 1 JD dài có nhiều mảnh khớp thì gộp mảnh con)
    const selectedByTag = new Map();
    for (const item of scoredChunks) {
      const { chunk, score } = item;
      const existing = selectedByTag.get(chunk.citationTag);
      if (!existing) {
        if (selectedByTag.size >= topK) continue;
        selectedByTag.set(chunk.citationTag, {
          tag: chunk.citationTag,
          chunkId: chunk.chunkId,
          type: chunk.collection,
          title: chunk.title,
          subtitle: chunk.subtitle,
          content: chunk.rawContent,
          contextualizedText: chunk.contextualizedText,
          score: +score.toFixed(4)
        });
      } else if (chunk.collection === 'JD' && !existing.content.includes(chunk.rawContent)) {
        // Nối tối đa 2 mảnh con liên quan nhất của cùng 1 JD dài
        existing.content = `${existing.content} ... ${chunk.rawContent}`;
      }
    }

    return Array.from(selectedByTag.values());
  }

  // Fallback tương thích nếu truyền vào object phẳng thông thường
  const { exactTokenWeight, substringTokenWeight, minSimilarityScore } = RAG_RETRIEVAL_CONFIG;
  return Object.values(registry)
    .map(doc => {
      const docTokens = (doc.searchText || '').split(' ');
      let hits = 0;
      for (const t of qTokens) {
        if ((doc.searchText || '').includes(t)) {
          hits += docTokens.includes(t) ? exactTokenWeight : substringTokenWeight;
        }
      }
      const score = hits / Math.sqrt(qTokens.length * Math.max(4, docTokens.length / 4));
      return { doc, score };
    })
    .filter(x => x.score > minSimilarityScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .map(x => x.doc);
}
