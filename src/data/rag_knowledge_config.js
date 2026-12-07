// Tầng Cấu hình Kho Tri thức RAG (Chunking Hyperparameters, BM25 Retrieval Config & Luật Ẩn danh PII)
// Định nghĩa chiến lược phân mảnh dữ liệu (Hybrid Chunking), 3 Collection (CLO, KSA, JD) và siêu tham số truy xuất BM25 + Cosine.

export const RAG_COLLECTIONS_SPEC = {
  CLO: {
    prefix: 'CLO:',
    name: 'Course Learning Outcomes Collection',
    strategy: 'atomic_proposition_with_context',
    description: 'Chuẩn đầu ra học phần theo thang nhận thức Bloom của các Khoa đào tạo ĐH Văn Lang.'
  },
  KSA: {
    prefix: 'KSA:',
    name: 'International Competency Taxonomy Collection',
    strategy: 'taxonomy_entity_profile',
    description: 'Khung năng lực chuẩn quốc tế liên thông ESCO (Châu Âu), O*NET (Hoa Kỳ) và IS2020.'
  },
  JD: {
    prefix: 'JD:',
    name: 'Real-world Job Description Evidence Collection',
    strategy: 'recursive_sentence_sliding_window',
    description: 'Mảnh văn bản yêu cầu tuyển dụng thực tế được cắt theo cửa sổ trượt có gối đầu ngữ cảnh (Overlap).'
  }
};

// Siêu tham số Phân mảnh Dữ liệu RAG (Chunking Hyperparameters)
export const RAG_CHUNKING_CONFIG = {
  jdChunkSizeChars: 220,       // Độ dài mục tiêu mỗi chunk JD (~40–50 từ tiếng Việt) để tối ưu độ chính xác truy xuất từng ý
  jdChunkOverlapChars: 45,     // Độ gối đầu ngữ cảnh (Sliding-Window Overlap ~20%) giữa 2 chunk liên tiếp chống đứt câu
  jdMinChunkChars: 18,         // Ngưỡng lọc bỏ mảnh nhiễu quá ngắn
  separators: ['\n\n', '\n', '•', '●', '▪', '; ', '. ', ', ', ' '], // Thứ tự ưu tiên cắt đệ quy (Recursive Character Splitter)
  avgCharsPerTokenVi: 4.2      // Hệ số ước lượng subword token tiếng Việt trên tokenizer đa ngữ (multilingual-e5 / Gemini)
};

// Siêu tham số Truy xuất Ngữ nghĩa Lai (Hybrid BM25 + Lexical-Semantic Scoring)
export const RAG_RETRIEVAL_CONFIG = {
  defaultTopK: 6,
  chatTopK: 8,
  guardrailCheckTopK: 3,
  minSimilarityScore: 0.15,
  bm25K1: 1.5,                 // Hệ số bão hòa tần suất từ khóa BM25
  bm25B: 0.75,                 // Hệ số chuẩn hóa độ dài chunk BM25
  exactTokenWeight: 1.6,
  substringTokenWeight: 0.65,
  contextualHeaderBoost: 1.2,  // Tăng trọng số khi câu hỏi khớp trực tiếp ngữ cảnh tiêu đề học phần / tên vị trí nghề
  maxChatHistoryTurns: 8
};

export const PII_REDACTION_REGEX = /(ho\s*va\s*ten|ho\s*ten|ma\s*so\s*sv|mssv|ngay\s*sinh|noi\s*sinh|cccd|cmnd|dien\s*thoai)/i;

export const VLU_PORTAL_HEADER_REGEX = /(bang\s*diem|cong\s*thong\s*tin\s*dao\s*tao|online\.vlu\.edu\.vn|diem\s*bao\s*luu|nam\s*hoc\s*:|hoc\s*ky\s*:|so\s*tin\s*chi\s*dat|diem\s*tb\s*hoc\s*ky|xep\s*loai\s*hoc\s*tap|diem\s*ren\s*luyen|tong\s*so\s*tin\s*chi|diem\s*tb\s*tich\s*luy|nhung\s*mon\s*co\s*dau|hoc\s*phan\s*dau|hoc\s*phan\s*rot|ma\s*hp\s+ten|stt\s+ma\s+mon)/i;

export const ROLE_INTENT_KEYWORDS = [
  { roleId: 'it_ba', keywords: ['ba', 'nghiep vu', 'business analyst'] },
  { roleId: 'data_analyst', keywords: ['data analyst', 'phan tich du lieu'] },
  { roleId: 'data_eng', keywords: ['data engineer', 'ky su du lieu'] },
  { roleId: 'web_dev', keywords: ['web', 'fullstack', 'backend', 'frontend'] },
  { roleId: 'mobile_dev', keywords: ['mobile', 'flutter', 'android', 'ios'] },
  { roleId: 'qa_tester', keywords: ['qa', 'qc', 'kiem thu'] },
  { roleId: 'digital_marketing', keywords: ['marketing', 'seo', 'content', 'digital'] },
  { roleId: 'biz_dev_sales', keywords: ['kinh doanh', 'sales', 'crm'] },
  { roleId: 'fin_accountant', keywords: ['ke toan', 'kiem toan', 'thue', 'accounting', 'tai chinh', 'dau tu', 'ngan hang', 'finance'] },
  { roleId: 'tour_pr_event', keywords: ['pr', 'su kien', 'truyen thong', 'du lich', 'khach san'] },
  { roleId: 'graphic_multimedia', keywords: ['do hoa', 'thiet ke', 'graphic', 'multimedia', 'branding'] }
];
