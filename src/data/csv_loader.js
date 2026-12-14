// Bộ Đọc & Phân tích Dữ liệu Bảng Chuẩn RFC-4180 CSV (CSV Dataset Loader & Serializer)
// Liên kết trực tiếp kho dữ liệu .csv trong thư mục src/data/csv/ (CLOs, JDs, Skills, Mappings, Resources) với ứng dụng.

export const CSV_DATASET_PATHS = {
  vluMajors: './src/data/csv/vlu_majors.csv',
  closCurriculum: './src/data/csv/clos_curriculum.csv',
  cloSkillMappings: './src/data/csv/clo_skill_mappings.csv',
  jobDescriptions: './src/data/csv/job_descriptions_jds.csv',
  jobRoleRequirements: './src/data/csv/job_role_requirements.csv',
  jdSkillMappings: './src/data/csv/jd_skill_mappings.csv',
  skillsTaxonomy: './src/data/csv/skills_taxonomy.csv',
  learningResources: './src/data/csv/learning_resources.csv',
  ragChunks: './src/data/csv/rag_chunks.csv'
};

/**
 * Phân tích nội dung file .csv chuẩn RFC-4180 (hỗ trợ dấu phẩy, xuống dòng và dấu ngoặc kép "" bên trong ô tiếng Việt)
 */
export function parseCSVText(csvText) {
  const clean = String(csvText || '').replace(/^\uFEFF/, '').trim();
  if (!clean) return [];

  const rows = [];
  let currentRow = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        currentRow.push(currentCell);
        currentCell = '';
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentCell);
        rows.push(currentRow);
        currentRow = [];
        currentCell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentCell);
        rows.push(currentRow);
        currentRow = [];
        currentCell = '';
      } else {
        currentCell += ch;
      }
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell);
    rows.push(currentRow);
  }

  if (rows.length < 2) return [];
  const headers = rows[0].map(h => h.trim());

  return rows.slice(1).map(cells => {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = cells[idx] !== undefined ? cells[idx] : '';
    });
    return obj;
  });
}

/**
 * Đóng gói mảng dữ liệu sang chuỗi CSV chuẩn UTF-8 BOM (mở trực tiếp trên Microsoft Excel không lỗi font tiếng Việt)
 */
export function serializeToCSV(headers, rows) {
  const escapeCell = (val) => {
    const s = String(val ?? '');
    if (/[",\r\n]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map(r => r.map(escapeCell).join(','))
  ];
  return '\uFEFF' + lines.join('\r\n');
}

async function fetchCsvRecords(url) {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) return null;
  const text = await res.text();
  return parseCSVText(text);
}

/**
 * Nạp đồng bộ các tập dữ liệu gốc (CLO, JD, Kỹ năng, Ánh xạ, Tài nguyên) trực tiếp từ các file .csv trong src/data/csv/
 */
export async function loadDatasetsFromCSV() {
  try {
    const [
      cloRows,
      cloMapRows,
      jdRows,
      roleReqRows,
      jdMapRows,
      skillRows,
      resRows
    ] = await Promise.all([
      fetchCsvRecords(CSV_DATASET_PATHS.closCurriculum),
      fetchCsvRecords(CSV_DATASET_PATHS.cloSkillMappings),
      fetchCsvRecords(CSV_DATASET_PATHS.jobDescriptions),
      fetchCsvRecords(CSV_DATASET_PATHS.jobRoleRequirements),
      fetchCsvRecords(CSV_DATASET_PATHS.jdSkillMappings),
      fetchCsvRecords(CSV_DATASET_PATHS.skillsTaxonomy),
      fetchCsvRecords(CSV_DATASET_PATHS.learningResources)
    ]);

    if (!cloRows || !jdRows || !skillRows) return null;

    // 1. Khôi phục cấu trúc Học phần & danh sách CLO từ clos_curriculum.csv
    const courseByCode = new Map();
    for (const r of cloRows) {
      const code = String(r.course_code || '').trim();
      if (!code) continue;
      if (!courseByCode.has(code)) {
        courseByCode.set(code, {
          code,
          majorId: r.major_id || 'cntt_httt',
          name: r.course_name,
          credits: Number(r.credits) || 3,
          semester: r.semester || 'HK1',
          group: r.course_group || 'Chuyên ngành',
          clos: []
        });
      }
      if (r.clo_id) {
        courseByCode.get(code).clos.push({
          id: r.clo_id,
          bloom: r.bloom_level || 'Vận dụng',
          text: r.clo_text || ''
        });
      }
    }

    // 2. Khôi phục Ma trận ánh xạ CLO -> Kỹ năng từ clo_skill_mappings.csv
    const cloMappings = (cloMapRows || []).map(r => ({
      id: r.mapping_id,
      cloId: r.clo_id,
      skillId: r.skill_id,
      level: Number(r.proficiency_level) || 2,
      confidence: Number(r.confidence) || 0.85,
      model: r.ai_model || 'seed',
      status: r.status || 'approved',
      reason: r.reason || ''
    }));

    // 3. Khôi phục Khung kỹ năng từ skills_taxonomy.csv
    const skills = (skillRows || []).map(r => ({
      id: r.skill_id,
      majorId: r.major_id || 'cntt_httt',
      framework: r.framework || 'ESCO',
      domain: r.domain || 'web_dev',
      nameVi: r.name_vi || '',
      nameEn: r.name_en || '',
      marketDemandPct: Number(r.market_demand_pct) || 50,
      keywords: String(r.keywords || '').split('|').map(s => s.trim()).filter(Boolean),
      description: r.description || ''
    }));

    // 4. Khôi phục các cặp câu bằng chứng JD -> Kỹ năng từ jd_skill_mappings.csv
    const jdMappings = (jdMapRows || []).map(r => ({
      id: r.mapping_id,
      jdId: r.jd_id,
      jobRoleId: r.job_role_id,
      majorId: r.major_id || 'cntt_httt',
      source: r.source || 'VietJobs',
      jobTitle: r.job_title || '',
      sentence: r.sentence || '',
      skillId: r.skill_id,
      level: Number(r.level) || 2,
      confidence: Number(r.confidence) || 0.88,
      model: r.ai_model || 'seed',
      status: r.status || 'approved',
      reason: r.reason || ''
    }));

    // 5. Khôi phục Tài nguyên học tập từ learning_resources.csv
    const resources = (resRows || []).map(r => ({
      id: r.resource_id,
      skillId: r.skill_id,
      title: r.title || '',
      type: r.type || 'Khóa học',
      provider: r.provider || '',
      duration: r.duration || '',
      vluElective: r.vlu_elective || '',
      approvedBy: r.approved_by || '',
      url: r.url || ''
    }));

    return {
      courses: Array.from(courseByCode.values()),
      cloMappings,
      skills,
      jdRows,
      roleReqRows: roleReqRows || [],
      jdMappings,
      resources
    };
  } catch (e) {
    console.warn('CSV dataset loader fallback to JS modules:', e);
    return null;
  }
}
