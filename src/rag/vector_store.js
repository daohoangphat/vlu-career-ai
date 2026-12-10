// Tầng Lập chỉ mục Mảnh Văn bản & Truy xuất Ngữ nghĩa Lai BM25 + IDF cho RAG (Chunk-based Hybrid Vector / Lexical Store)
// Quy trình chuẩn RAG 4 bước:
// [Raw Documents (Courses, Skills, JDs)] -> [Chunker (chunker.js)] -> [Inverted IDF & Chunk Index] -> [BM25 + Contextual Top-K Retrieval]

import { SKILLS } from '../data/skills.js';
import { RAG_RETRIEVAL_CONFIG } from '../data/rag_knowledge_config.js';
import { buildRagCorpusChunks, computeRagChunkStats } from './chunker.js';
import { isE5Available, e5Search } from './e5_client.js';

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
        uri: ch.uri || '',
        url: ch.url || '',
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

/**
 * Truy xuất lai (Hybrid Retrieval) kết hợp BM25 từ khóa + Embedding e5 ngữ nghĩa bằng Reciprocal Rank Fusion (RRF):
 *   1. Lấy top 20 mảnh theo BM25 (dùng lại retrieveEvidence hiện có).
 *   2. Nếu service e5 sẵn sàng: lấy top 20 theo e5Search, lọc bỏ kết quả có cosine < config.e5Threshold (mặc định 0.72).
 *   3. Gộp bằng công thức RRF: score = Σ 1 / (60 + hạng), trả về topK kèm nguồn khớp ('bm25' | 'e5' | 'ca_hai') và điểm cosine.
 *   4. Nếu service e5 tắt hoặc lỗi: tự quay về kết quả BM25 như cũ để web hoạt động bình thường.
 *
 * Lưu ý: Mảng kết quả có đính kèm thuộc tính `mode` ('hybrid' | 'bm25') và `e5Available` (boolean).
 */
export async function retrieveEvidenceHybrid(
  query,
  registry,
  topK = RAG_RETRIEVAL_CONFIG.defaultTopK,
  config = {}
) {
  const RRF_K = 60;
  const CANDIDATE_K = 20;
  const threshold = Number(config?.e5Threshold ?? 0.72);
  const collections = Array.isArray(config?.collections) ? config.collections : ['CLO', 'KSA', 'JD'];
  const majorId = config?.majorId && config.majorId !== 'ALL' ? config.majorId : null;

  const attachMeta = (arr, meta) => {
    Object.defineProperty(arr, 'mode', { value: meta.mode, enumerable: false });
    Object.defineProperty(arr, 'e5Available', { value: meta.e5Available, enumerable: false });
    Object.defineProperty(arr, 'bm25Count', { value: meta.bm25Count, enumerable: false });
    Object.defineProperty(arr, 'e5Count', { value: meta.e5Count, enumerable: false });
    return arr;
  };

  if (!query || !registry) {
    return attachMeta([], { mode: 'bm25', e5Available: false, bm25Count: 0, e5Count: 0 });
  }

  // Bước 1: Truy xuất Top 20 theo BM25 (từ khóa)
  const bm25Top = retrieveEvidence(query, registry, CANDIDATE_K);

  // Bước 2: Nếu service e5 sẵn sàng -> truy xuất Top 20 theo vector cosine
  const e5Ready = await isE5Available();
  if (!e5Ready) {
    const fallback = bm25Top.slice(0, topK).map((item, idx) => ({
      ...item,
      matchSource: 'bm25',
      cosineScore: null,
      bm25Score: item.score ?? null,
      bm25Rank: idx + 1,
      e5Rank: null
    }));
    return attachMeta(fallback, { mode: 'bm25', e5Available: false, bm25Count: bm25Top.length, e5Count: 0 });
  }

  const rawE5 = await e5Search(query, CANDIDATE_K, collections, majorId);
  if (rawE5 === null) {
    // Service e5 gặp sự cố trong lúc truy vấn -> fallback BM25 an toàn
    const fallback = bm25Top.slice(0, topK).map((item, idx) => ({
      ...item,
      matchSource: 'bm25',
      cosineScore: null,
      bm25Score: item.score ?? null,
      bm25Rank: idx + 1,
      e5Rank: null
    }));
    return attachMeta(fallback, { mode: 'bm25', e5Available: false, bm25Count: bm25Top.length, e5Count: 0 });
  }

  // Lọc kết quả e5 theo ngưỡng cosine (e5Threshold từ trang Admin, mặc định 0.72) và gom theo citation_tag
  const e5ByTag = new Map();
  for (const hit of rawE5) {
    const cos = Number(hit?.score ?? 0);
    const tag = String(hit?.citation_tag || '').trim();
    if (!tag || cos < threshold) continue;
    const prev = e5ByTag.get(tag);
    if (!prev || cos > prev.score) {
      e5ByTag.set(tag, {
        tag,
        chunkId: hit.chunk_id,
        collection: hit.collection,
        score: cos
      });
    }
  }
  const e5Ranked = Array.from(e5ByTag.values()).sort((a, b) => b.score - a.score);

  // Chuẩn bị bảng tra cứu nhanh từ registry để dựng đầy đủ nội dung mảnh khi chỉ e5 tìm thấy
  const chunkById = new Map();
  const chunkByTag = new Map();
  if (Array.isArray(registry.__ragChunks)) {
    for (const ch of registry.__ragChunks) {
      if (ch.chunkId && !chunkById.has(ch.chunkId)) chunkById.set(ch.chunkId, ch);
      if (ch.citationTag && !chunkByTag.has(ch.citationTag)) chunkByTag.set(ch.citationTag, ch);
    }
  }

  const resolveFromRegistry = (hit) => {
    const ch = (hit.chunkId && chunkById.get(hit.chunkId)) || chunkByTag.get(hit.tag);
    if (ch) {
      return {
        tag: ch.citationTag,
        chunkId: ch.chunkId,
        type: ch.collection,
        title: ch.title,
        subtitle: ch.subtitle,
        content: ch.rawContent,
        contextualizedText: ch.contextualizedText
      };
    }
    const regDoc = registry[hit.tag];
    if (regDoc) {
      return {
        tag: regDoc.tag,
        chunkId: hit.chunkId || `${regDoc.tag}#C0`,
        type: regDoc.type || hit.collection,
        title: regDoc.title,
        subtitle: regDoc.subtitle,
        content: regDoc.content,
        contextualizedText: `[${regDoc.title}] ${regDoc.content}`
      };
    }
    return null;
  };

  // Bước 3: Gộp kết quả BM25 + e5 bằng Reciprocal Rank Fusion: score = Σ 1/(60 + hạng)
  const fused = new Map();

  bm25Top.forEach((item, idx) => {
    const rank = idx + 1;
    const rrf = 1 / (RRF_K + rank);
    fused.set(item.tag, {
      ...item,
      rrfScore: rrf,
      bm25Score: item.score ?? null,
      bm25Rank: rank,
      cosineScore: null,
      e5Rank: null,
      hasBm25: true,
      hasE5: false
    });
  });

  e5Ranked.forEach((hit, idx) => {
    const rank = idx + 1;
    const rrf = 1 / (RRF_K + rank);
    const existing = fused.get(hit.tag);
    if (existing) {
      existing.rrfScore += rrf;
      existing.cosineScore = +hit.score.toFixed(4);
      existing.e5Rank = rank;
      existing.hasE5 = true;
    } else {
      const resolved = resolveFromRegistry(hit);
      if (!resolved) return;
      fused.set(hit.tag, {
        ...resolved,
        rrfScore: rrf,
        bm25Score: null,
        bm25Rank: null,
        cosineScore: +hit.score.toFixed(4),
        e5Rank: rank,
        hasBm25: false,
        hasE5: true
      });
    }
  });

  const merged = Array.from(fused.values())
    .sort((a, b) => {
      if (b.rrfScore !== a.rrfScore) return b.rrfScore - a.rrfScore;
      const cosDiff = (b.cosineScore ?? -1) - (a.cosineScore ?? -1);
      if (cosDiff !== 0) return cosDiff;
      return (b.bm25Score ?? -1) - (a.bm25Score ?? -1);
    })
    .slice(0, topK)
    .map(item => ({
      tag: item.tag,
      chunkId: item.chunkId,
      type: item.type,
      title: item.title,
      subtitle: item.subtitle,
      content: item.content,
      contextualizedText: item.contextualizedText,
      score: +item.rrfScore.toFixed(5),
      rrfScore: +item.rrfScore.toFixed(5),
      matchSource: item.hasBm25 && item.hasE5 ? 'ca_hai' : (item.hasE5 ? 'e5' : 'bm25'),
      cosineScore: item.cosineScore,
      bm25Score: item.bm25Score,
      bm25Rank: item.bm25Rank,
      e5Rank: item.e5Rank
    }));

  return attachMeta(merged, {
    mode: 'hybrid',
    e5Available: true,
    bm25Count: bm25Top.length,
    e5Count: e5Ranked.length
  });
}
