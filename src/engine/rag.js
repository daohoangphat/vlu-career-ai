// Cổng giao tiếp thống nhất (Facade Barrel) cho tầng LLM & RAG:
// - LLM Gateway & Connection: ../llm/gemini_client.js & ../llm/prompts.js
// - RAG Hybrid Chunker:       ../rag/chunker.js
// - RAG BM25 + Vector Store:  ../rag/vector_store.js
// - Explainable AI (XAI):     ../rag/xai_explainer.js
// - Conversational Chatbot:   ../rag/career_chatbot.js

export {
  hasLiveAIConfigured,
  probeServerGeminiStatus,
  isServerGeminiConfigured,
  getActiveAIProviderLabel,
  callGeminiWithAutoModel,
  callGeminiChat,
  testAIConnection
} from '../llm/gemini_client.js';

export {
  estimateTokenCount,
  splitIntoSemanticUnits,
  recursiveSlidingWindowChunk,
  chunkCourseSyllabi,
  chunkSkillTaxonomy,
  chunkJobDescriptions,
  buildRagCorpusChunks,
  computeRagChunkStats
} from '../rag/chunker.js';

export {
  normalizeRagText,
  buildEvidenceRegistry,
  retrieveEvidence,
  retrieveEvidenceHybrid
} from '../rag/vector_store.js';

export {
  isE5Available,
  getE5Health,
  invalidateE5HealthCache,
  e5Search,
  e5Reindex,
  e5RebuildEquivalences,
  e5SuggestCloSkills,
  e5SuggestCloSkillsBatch,
  e5SuggestJdSkillsBatch
} from '../rag/e5_client.js';

export {
  generateJobExplanation
} from '../rag/xai_explainer.js';

export {
  askCareerChatbot
} from '../rag/career_chatbot.js';

export {
  findUnmappedClos,
  suggestMappingsForUnmappedClos
} from '../rag/clo_mapper.js';
