// Phần 5: Tạo nháp ánh xạ CLO -> Kỹ năng THẬT (CHƯA ghi vào database/vlu_career_db.json)
//   1. 60 CLO HTTT: nạp từ D:\đồ án\khung-that\du_lieu\clo_ksa_HTTT.csv; thay nội dung CLO khác với clo_HTTT.csv và ghi danh sách đã thay.
//   2. Các CLO còn lại (mọi ngành): gọi trực tiếp suggestMappingsForUnmappedClos (src/rag/clo_mapper.js -> /suggest_clo_skills) trên bộ kỹ năng THẬT.
//   3. Đếm ánh xạ cũ trỏ tới 53 mã tự đặt sẽ chuyển sang status = "deprecated".
//   4. Ghi nháp ai_service/khung/out/clo_mapping_moi.csv (+ clo_mapping_moi.json, clo_thay_noi_dung.json) và in thống kê theo ngành.

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = 'd:/vlu-career-ai';
const SRC_DL = 'D:/đồ án/khung-that/du_lieu';
const OUT_DIR = `${ROOT}/ai_service/khung/out`;

const imp = (rel) => import(pathToFileURL(`${ROOT}/${rel}`).href);
const { suggestMappingsForUnmappedClos } = await imp('src/rag/clo_mapper.js');
const { DEFAULT_CONFIG } = await imp('src/engine/scoring.js');

/**
 * Parser CSV chuẩn (hỗ trợ dấu ngoặc kép, dấu phẩy trong ngoặc, xuống dòng trong cell, UTF-8 BOM)
 */
function parseCsv(filePath) {
  const raw = fs.readFileSync(filePath, 'utf-8').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    const next = raw[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  if (rows.length === 0) return [];
  const headers = rows[0].map(h => h.trim());
  return rows.slice(1)
    .filter(r => r.some(v => String(v || '').trim() !== ''))
    .map(r => Object.fromEntries(headers.map((h, idx) => [h, String(r[idx] ?? '').trim()])));
}

function escapeCsvCell(val) {
  const s = String(val ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function normCloId(id) {
  return String(id || '').trim().replace(/\s+/g, '').toUpperCase();
}

const db = JSON.parse(fs.readFileSync(`${ROOT}/database/vlu_career_db.json`, 'utf-8'));
const skillsThat = JSON.parse(fs.readFileSync(`${OUT_DIR}/skills_that.json`, 'utf-8'));
const skillsById = Object.fromEntries(skillsThat.map(s => [s.id, s]));

const cloHtttRows = parseCsv(`${SRC_DL}/clo_HTTT.csv`);
const cloKsaRows = parseCsv(`${SRC_DL}/clo_ksa_HTTT.csv`);

const cloHtttByNorm = new Map();
for (const r of cloHtttRows) {
  cloHtttByNorm.set(normCloId(r.ma_clo), r);
}

// Bước 1A: So sánh và chuẩn bị bản coursesUpdated với nội dung đề cương thật trong clo_HTTT.csv
const coursesUpdated = JSON.parse(JSON.stringify(db.courses));
const cloThayNoiDung = [];
const cloMetaById = {};

for (const c of coursesUpdated) {
  for (const cl of c.clos || []) {
    const key = normCloId(cl.id);
    const official = cloHtttByNorm.get(key);
    if (official) {
      const oldText = String(cl.text || '').trim();
      const newText = String(official.noi_dung || '').trim();
      const oldBloom = String(cl.bloom || '').trim();
      const newBloom = String(official.muc_bloom || '').trim() || oldBloom;
      if (newText && (oldText !== newText || oldBloom !== newBloom)) {
        cloThayNoiDung.push({
          cloId: cl.id,
          courseCode: c.code,
          courseName: c.name,
          oldBloom,
          newBloom,
          oldText,
          newText,
          sourceFile: official.nguon || ''
        });
        cl.text = newText;
        cl.bloom = newBloom;
      }
    }
    cloMetaById[cl.id] = {
      majorId: c.majorId || 'cntt_httt',
      courseCode: c.code,
      courseName: c.name,
      bloom: cl.bloom || '',
      text: cl.text || ''
    };
  }
}

// Map chuẩn hóa normCloId -> id chính thức trong coursesUpdated
const normToCanonicalCloId = new Map();
for (const id of Object.keys(cloMetaById)) {
  normToCanonicalCloId.set(normCloId(id), id);
}

// Bước 1B: Nạp 60 ánh xạ CLO HTTT từ clo_ksa_HTTT.csv
const mappingsFromDatnAi = [];
let datnIdx = 0;
for (const r of cloKsaRows) {
  const sid = String(r.ma_ksa || '').trim();
  const canonicalCloId = normToCanonicalCloId.get(normCloId(r.ma_clo));
  if (!canonicalCloId || !sid || !skillsById[sid]) continue;
  datnIdx++;
  const conf = Number(r.diem_e5);
  const lvl = Math.max(1, Math.min(3, Math.round(Number(r.muc_do) || 2)));
  mappingsFromDatnAi.push({
    id: `MREAL_DATN_${String(datnIdx).padStart(3, '0')}`,
    cloId: canonicalCloId,
    skillId: sid,
    level: lvl,
    confidence: Number.isFinite(conf) ? +conf.toFixed(4) : 0,
    model: 'e5+gemini (datn-ai)',
    status: 'pending',
    reason: String(r.ly_do || '').trim()
  });
}

console.log(`[Phần 5.1] Đã khớp ${mappingsFromDatnAi.length} ánh xạ từ clo_ksa_HTTT.csv; thay nội dung ${cloThayNoiDung.length} CLO theo đề cương thật.`);

// Bước 2: Chạy src/rag/clo_mapper.js (suggestMappingsForUnmappedClos -> /suggest_clo_skills) cho các CLO còn lại
let apiKey = '';
const secretPath = `${ROOT}/database/secret.local.json`;
if (fs.existsSync(secretPath)) {
  try { apiKey = JSON.parse(fs.readFileSync(secretPath, 'utf-8'))?.geminiApiKey || ''; } catch {}
}

const mapperCfg = {
  ...DEFAULT_CONFIG,
  ...(db.config || {}),
  aiProvider: apiKey ? 'gemini' : 'local',
  geminiApiKey: apiKey
};

console.log(`[Phần 5.2] Chạy suggestMappingsForUnmappedClos cho các CLO còn lại (Gemini: ${apiKey ? 'BẬT' : 'TẮT'})...`);
const sug = await suggestMappingsForUnmappedClos({
  courses: coursesUpdated,
  cloMappings: mappingsFromDatnAi,
  config: mapperCfg,
  onProgress: (msg) => console.log('  [progress]', msg)
});

if (!sug.ok) {
  console.error('[LỖI] suggestMappingsForUnmappedClos thất bại:', sug.error);
  process.exit(1);
}

console.log('[Phần 5.2] Kết quả e5 đề xuất cho CLO còn lại:', {
  unmappedCount: sug.unmappedCount,
  mappedCloCount: sug.mappedCloCount,
  newMappingsCount: sug.mappings.length,
  geminiUsedCount: sug.geminiUsedCount,
  e5OnlyCount: sug.e5OnlyCount,
  skippedBelowThresholdCount: sug.skippedBelowThresholdCount
});

// Gộp toàn bộ ánh xạ mới (Phần 5.1 + Phần 5.2)
const newMappings = [...mappingsFromDatnAi, ...sug.mappings];

// Bước 3: Thống kê ánh xạ cũ sẽ chuyển sang deprecated
const deprecatedOldMappings = (db.cloMappings || []).filter(m => !skillsById[m.skillId]);

// Bước 5: Ghi nháp CSV + JSON + danh sách CLO đã thay nội dung
fs.mkdirSync(OUT_DIR, { recursive: true });

const csvHeaders = [
  'id', 'major_id', 'course_code', 'clo_id', 'skill_id',
  'framework', 'skill_name_en', 'skill_name_vi',
  'level', 'confidence', 'model', 'status', 'reason'
];
const csvLines = [csvHeaders.join(',')];
for (const m of newMappings) {
  const cm = cloMetaById[m.cloId] || {};
  const sk = skillsById[m.skillId] || {};
  csvLines.push([
    m.id,
    cm.majorId || '',
    cm.courseCode || '',
    m.cloId,
    m.skillId,
    sk.framework || '',
    sk.nameEn || '',
    sk.nameVi || '',
    m.level,
    m.confidence,
    m.model,
    m.status,
    m.reason
  ].map(escapeCsvCell).join(','));
}

const csvOutPath = `${OUT_DIR}/clo_mapping_moi.csv`;
const jsonOutPath = `${OUT_DIR}/clo_mapping_moi.json`;
const diffOutPath = `${OUT_DIR}/clo_thay_noi_dung.json`;

fs.writeFileSync(csvOutPath, '\uFEFF' + csvLines.join('\r\n'), 'utf-8');
fs.writeFileSync(diffOutPath, JSON.stringify(cloThayNoiDung, null, 2), 'utf-8');
fs.writeFileSync(jsonOutPath, JSON.stringify({
  generatedAt: new Date().toISOString(),
  summary: {
    totalClosInDb: Object.keys(cloMetaById).length,
    cloTextReplacedCount: cloThayNoiDung.length,
    fromDatnAiCount: mappingsFromDatnAi.length,
    fromCloMapperCount: sug.mappings.length,
    totalNewMappings: newMappings.length,
    deprecatedOldMappingsCount: deprecatedOldMappings.length
  },
  coursesUpdated,
  cloThayNoiDung,
  newMappings
}, null, 2), 'utf-8');

// In bảng thống kê theo từng ngành
const statsByMajor = {};
for (const [cid, cm] of Object.entries(cloMetaById)) {
  const mid = cm.majorId;
  if (!statsByMajor[mid]) {
    statsByMajor[mid] = { totalClos: 0, mappedClos: new Set(), totalMappings: 0, byModel: {} };
  }
  statsByMajor[mid].totalClos++;
}
for (const m of newMappings) {
  const mid = cloMetaById[m.cloId]?.majorId || 'unknown';
  if (!statsByMajor[mid]) {
    statsByMajor[mid] = { totalClos: 0, mappedClos: new Set(), totalMappings: 0, byModel: {} };
  }
  statsByMajor[mid].mappedClos.add(m.cloId);
  statsByMajor[mid].totalMappings++;
  statsByMajor[mid].byModel[m.model] = (statsByMajor[mid].byModel[m.model] || 0) + 1;
}

console.log('\n====================================================================');
console.log('  THỐNG KÊ ÁNH XẠ CLO -> KỸ NĂNG THẬT THEO NGÀNH (PHẦN 5 — NHÁP)');
console.log('====================================================================');
for (const [mid, st] of Object.entries(statsByMajor)) {
  const modelsStr = Object.entries(st.byModel).map(([k, v]) => `${k}:${v}`).join(', ');
  console.log(`  ${mid.padEnd(12)} | CLO: ${String(st.mappedClos.size).padStart(2)}/${String(st.totalClos).padStart(2)} có ánh xạ | Tổng ánh xạ: ${String(st.totalMappings).padStart(3)} | Nguồn: ${modelsStr}`);
}
console.log('--------------------------------------------------------------------');
console.log(`  CLO đã thay nội dung từ clo_HTTT.csv: ${cloThayNoiDung.length} CLO (-> ${diffOutPath})`);
console.log(`  Ánh xạ cũ trỏ mã tự đặt -> deprecated: ${deprecatedOldMappings.length} ánh xạ`);
console.log(`  File nháp CSV                        : ${csvOutPath}`);
console.log('  [CHƯA GHI database/vlu_career_db.json — chờ duyệt]');
