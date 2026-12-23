// Tầng Trích xuất Đề cương Học phần & Chuẩn đầu ra (CLO) từ file PDF / Word (.docx, .doc) cho Quản trị viên (Admin)
// Hỗ trợ:
//  - Word hiện đại (.docx): Giải nén ZIP thuần trình duyệt (DecompressionStream deflate-raw) + phân tích bảng/đoạn OOXML
//  - Word cũ (.doc / RTF / Word XML): Trích xuất văn bản UTF-16LE / RTF / XML
//  - PDF văn bản (xuất từ Word / Cổng đào tạo VLU) lẫn PDF dạng ảnh scan
//  - File đề cương 1 học phần lẫn file bảng tổng hợp CLO nhiều học phần
// Đường ống dự phòng:
//  - Word/PDF văn bản -> Google Gemini Structured JSON (ưu tiên) -> Local VLU CLO Parser (dự phòng ngoại tuyến)
//  - PDF ảnh scan -> Gemini Multimodal Vision OCR -> Tesseract.js WASM (vie+eng)

import { ensurePdfJs, renderPdfPagesToImages } from '../ocr/image_preprocessing.js';
import { extractTextViaPdfJs, extractRawTextFromPdfBuffer } from '../ocr/pdf_stream_reader.js';
import { ensureTesseract } from '../ocr/tesseract_engine.js';
import { hasLiveAIConfigured, callGeminiWithAutoModel } from '../llm/gemini_client.js';
import { buildCloPdfExtractionPrompt, buildVisionCloPdfPrompt } from '../llm/prompts.js';
import { normalizeViText } from './transcript_parser.js';

export const VALID_BLOOM_LEVELS = ['Nhớ', 'Hiểu', 'Vận dụng', 'Phân tích', 'Đánh giá', 'Sáng tạo'];

/**
 * Giải nén 1 mục từ tệp ZIP (.docx) thuần JavaScript trình duyệt (không cần thư viện ngoài)
 */
async function unzipDocxXmlEntries(arrayBuffer, entryFilter) {
  const bytes = new Uint8Array(arrayBuffer);
  const view = new DataView(arrayBuffer);
  const len = bytes.length;
  if (len < 22) return [];

  // Tìm End of Central Directory (signature 0x06054b50) quét ngược tối đa 65KB cuối file
  let eocdOffset = -1;
  const minScan = Math.max(0, len - 65557);
  for (let i = len - 22; i >= minScan; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) return [];

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  const utf8 = new TextDecoder('utf-8');
  const results = [];

  let ptr = cdOffset;
  for (let idx = 0; idx < totalEntries && ptr + 46 <= len; idx++) {
    if (view.getUint32(ptr, true) !== 0x02014b50) break;
    const method = view.getUint16(ptr + 10, true);
    const compSize = view.getUint32(ptr + 20, true);
    const nameLen = view.getUint16(ptr + 28, true);
    const extraLen = view.getUint16(ptr + 30, true);
    const commentLen = view.getUint16(ptr + 32, true);
    const localHeaderOffset = view.getUint32(ptr + 42, true);
    const name = utf8.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));
    ptr += 46 + nameLen + extraLen + commentLen;

    if (!entryFilter(name)) continue;
    if (localHeaderOffset + 30 > len || view.getUint32(localHeaderOffset, true) !== 0x04034b50) continue;

    const lNameLen = view.getUint16(localHeaderOffset + 26, true);
    const lExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + lNameLen + lExtraLen;
    if (dataStart + compSize > len) continue;
    const compBytes = bytes.subarray(dataStart, dataStart + compSize);

    try {
      let rawBytes = null;
      if (method === 0) {
        rawBytes = compBytes;
      } else if (method === 8 && typeof DecompressionStream !== 'undefined') {
        const decompStream = new Blob([compBytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
        const decompBuf = await new Response(decompStream).arrayBuffer();
        rawBytes = new Uint8Array(decompBuf);
      }
      if (rawBytes) {
        results.push({ name, xml: utf8.decode(rawBytes) });
      }
    } catch (e) {
      console.warn('DOCX unzip entry warning:', name, e);
    }
  }
  return results;
}

/**
 * Chuyển XML OOXML (word/document.xml, header*.xml) sang văn bản có cấu trúc giữ nguyên hàng/cột bảng Word
 */
function parseDocxXmlToStructuredText(xmlStr) {
  if (!xmlStr) return '';
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlStr, 'application/xml');
  if (doc.querySelector('parsererror')) {
    // Fallback strip tags nếu XML có lỗi nhẹ
    return xmlStr.replace(/<w:p[^>]*>/g, '\n').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  const getParagraphText = (pNode) => {
    const parts = [];
    const walk = (node) => {
      if (!node) return;
      const ln = node.localName;
      if (ln === 't') {
        parts.push(node.textContent || '');
        return;
      }
      if (ln === 'tab') {
        parts.push(' ');
        return;
      }
      if (ln === 'br' || ln === 'cr') {
        parts.push('\n');
        return;
      }
      // Bỏ qua nội dung đã bị xóa trong Track Changes (<w:del>)
      if (ln === 'del' || ln === 'instrText') return;
      for (const ch of node.childNodes) {
        if (ch.nodeType === 1) walk(ch);
      }
    };
    walk(pNode);
    return parts.join('').replace(/[ \t]+/g, ' ').trim();
  };

  const lines = [];
  const processContainer = (containerNode) => {
    if (!containerNode) return;
    for (const child of containerNode.childNodes) {
      if (child.nodeType !== 1) continue;
      const ln = child.localName;
      if (ln === 'p') {
        const txt = getParagraphText(child);
        if (txt) lines.push(txt);
      } else if (ln === 'tbl') {
        for (const row of child.childNodes) {
          if (row.nodeType !== 1 || row.localName !== 'tr') continue;
          const cellTexts = [];
          for (const cell of row.childNodes) {
            if (cell.nodeType !== 1 || cell.localName !== 'tc') continue;
            const pTexts = [];
            for (const cNode of cell.childNodes) {
              if (cNode.nodeType !== 1) continue;
              if (cNode.localName === 'p') {
                const t = getParagraphText(cNode);
                if (t) pTexts.push(t);
              } else if (cNode.localName === 'tbl') {
                // Bảng lồng trong ô bảng
                const nested = [];
                cNode.querySelectorAll('*').forEach(el => {
                  if (el.localName === 't' && el.textContent) nested.push(el.textContent);
                });
                const nt = nested.join(' ').replace(/\s+/g, ' ').trim();
                if (nt) pTexts.push(nt);
              }
            }
            const cellStr = pTexts.join(' ').replace(/\s+/g, ' ').trim();
            if (cellStr) cellTexts.push(cellStr);
          }
          if (cellTexts.length > 0) {
            lines.push(cellTexts.join(' | '));
          }
        }
      } else if (ln === 'sdt') {
        // Content Controls trong mẫu Word hiện đại
        for (const sub of child.childNodes) {
          if (sub.nodeType === 1 && sub.localName === 'sdtContent') processContainer(sub);
        }
      }
    }
  };

  const body = Array.from(doc.getElementsByTagName('*')).find(el => el.localName === 'body') || doc.documentElement;
  processContainer(body);
  return lines.join('\n').trim();
}

/**
 * Đọc toàn bộ nội dung văn bản + bảng từ file Word .docx
 */
export async function extractTextFromDocxBuffer(arrayBuffer) {
  const entries = await unzipDocxXmlEntries(
    arrayBuffer,
    (name) => name === 'word/document.xml' || /^word\/header\d*\.xml$/i.test(name)
  );
  if (entries.length === 0) return '';

  // Đưa header lên trước, document.xml chính ngay sau để giữ trọn thông tin môn ở đầu tài liệu
  entries.sort((a, b) => {
    const aMain = a.name === 'word/document.xml' ? 1 : 0;
    const bMain = b.name === 'word/document.xml' ? 1 : 0;
    return aMain - bMain || a.name.localeCompare(b.name);
  });

  const sections = entries
    .map(e => parseDocxXmlToStructuredText(e.xml))
    .filter(Boolean);
  return sections.join('\n').trim();
}

/**
 * Đọc văn bản từ file Word cũ .doc (hỗ trợ cả RTF, Word XML/HTML lưu đuôi .doc và nhị phân OLE2 UTF-16LE)
 */
export function extractTextFromLegacyDocBuffer(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  const headAscii = String.fromCharCode(...bytes.subarray(0, Math.min(256, bytes.length)));

  // Trường hợp 1: File .doc thực chất là RTF ({\rtf...)
  if (headAscii.trimStart().startsWith('{\\rtf')) {
    const raw = new TextDecoder('latin1').decode(bytes);
    const decoded = raw
      .replace(/\\u(-?\d+)\??/g, (_, n) => {
        const code = Number(n);
        return String.fromCharCode(code < 0 ? code + 65536 : code);
      })
      .replace(/\\par\b|\\line\b/g, '\n')
      .replace(/\\cell\b/g, ' | ')
      .replace(/\\row\b/g, '\n')
      .replace(/\\[a-z]+-?\d*\s?/gi, '')
      .replace(/[{}]/g, '')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    return decoded;
  }

  // Trường hợp 2: File .doc là Word XML hoặc HTML xuất từ cổng đào tạo
  if (/^\s*(?:<\?xml|<html|<!doctype|<w:wordDocument)/i.test(headAscii)) {
    const raw = new TextDecoder('utf-8').decode(bytes);
    if (raw.includes('w:body') || raw.includes('<w:p')) {
      return parseDocxXmlToStructuredText(raw);
    }
    return raw
      .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<\/(?:p|div|tr|li|h[1-6]|br)>/gi, '\n')
      .replace(/<\/t[dh]>/gi, ' | ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/[ \t]+/g, ' ')
      .trim();
  }

  // Trường hợp 3: File .doc nhị phân OLE2 (Word 97-2003, header D0 CF 11 E0) -> trích các chuỗi UTF-16LE tiếng Việt
  const isValidViWordChar = (c) => (
    (c >= 0x20 && c <= 0x7E) ||
    (c >= 0x00C0 && c <= 0x024F) || // Latin Extended (tiếng Việt)
    (c >= 0x1E00 && c <= 0x1EFF) || // Latin Extended Additional (tiếng Việt có dấu kép)
    c === 0x2013 || c === 0x2014 || c === 0x201C || c === 0x201D || c === 0x2022 ||
    c === 0x000D || c === 0x000A || c === 0x0009 || c === 0x0007
  );

  const chunks = [];
  const view = new DataView(arrayBuffer);
  let buf = [];
  let letterCount = 0;

  const flush = () => {
    if (letterCount >= 8 && buf.length >= 12) {
      const s = buf.join('').replace(/[ \t]+/g, ' ').replace(/\s*\|\s*/g, ' | ').trim();
      if (s.length >= 10 && !/^(Root Entry|WordDocument|1Table|0Table|SummaryInformation|CompObj|Microsoft Word)/i.test(s)) {
        chunks.push(s);
      }
    }
    buf = [];
    letterCount = 0;
  };

  for (let i = 0; i + 1 < bytes.length; i += 2) {
    const code = view.getUint16(i, true);
    if (isValidViWordChar(code)) {
      if (code === 0x0007) {
        buf.push(' | ');
      } else if (code === 0x000D || code === 0x000A) {
        buf.push('\n');
      } else if (code === 0x0009) {
        buf.push(' ');
      } else {
        const ch = String.fromCharCode(code);
        buf.push(ch);
        if (/[a-zA-Z0-9\u00C0-\u024F\u1E00-\u1EFF]/.test(ch)) letterCount++;
      }
    } else {
      flush();
    }
  }
  flush();

  return chunks.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Chuẩn hóa mức nhận thức Bloom từ nhãn tường minh hoặc động từ hành động tiếng Việt/Anh
 */
export function normalizeBloomLevel(rawBloom, cloText = '') {
  const b = normalizeViText(rawBloom || '');
  if (b) {
    if (/\b(sang tao|create|creating|tong hop|b6|c6|muc 6|bac 6|level 6)\b/.test(b)) return 'Sáng tạo';
    if (/\b(danh gia|evaluate|evaluating|tham dinh|kiem dinh|b5|c5|muc 5|bac 5|level 5)\b/.test(b)) return 'Đánh giá';
    if (/\b(phan tich|analyze|analyse|analyzing|b4|c4|muc 4|bac 4|level 4)\b/.test(b)) return 'Phân tích';
    if (/\b(van dung|ap dung|apply|applying|thuc hanh|b3|c3|muc 3|bac 3|level 3)\b/.test(b)) return 'Vận dụng';
    if (/\b(hieu|understand|understanding|giai thich|trinh bay|b2|c2|muc 2|bac 2|level 2)\b/.test(b)) return 'Hiểu';
    if (/\b(nho|ghi nho|remember|remembering|biet|nhan biet|b1|c1|muc 1|bac 1|level 1)\b/.test(b)) return 'Nhớ';
  }
  return inferBloomFromCloText(cloText);
}

export function inferBloomFromCloText(cloText = '') {
  const t = normalizeViText(cloText);
  if (/\b(thiet ke|sang tao|de xuat|xay dung hoan chinh|phat trien he thong|hoach dinh|tong hop|create|design|architect|propose)\b/.test(t)) {
    return 'Sáng tạo';
  }
  if (/\b(danh gia|tham dinh|kiem dinh|toi uu|lua chon giai phap|phan bien|evaluate|assess|justify|critique|optimize)\b/.test(t)) {
    return 'Đánh giá';
  }
  if (/\b(phan tich|so sanh|phan biet|mo hinh hoa|chuan hoa|kiem thu|dieu tra|analyze|analyse|compare|differentiate|model)\b/.test(t)) {
    return 'Phân tích';
  }
  if (/\b(van dung|ap dung|trien khai|su dung|xay dung|lap trinh|thuc hien|cai dat|viet|truy van|apply|implement|use|develop|build)\b/.test(t)) {
    return 'Vận dụng';
  }
  if (/\b(giai thich|trinh bay|mo ta|tom tat|dien giai|phan loai|hieu|explain|describe|summarize|classify|understand)\b/.test(t)) {
    return 'Hiểu';
  }
  if (/\b(liet ke|nhan biet|nho|ke ten|neu duoc|xac dinh duoc|remember|list|define|recall|identify)\b/.test(t)) {
    return 'Nhớ';
  }
  return 'Vận dụng';
}

function parseJsonCoursesArray(rawText) {
  const cleaned = String(rawText || '')
    .replace(/```json|```/gi, '')
    .trim();
  if (!cleaned) return null;
  try {
    const direct = JSON.parse(cleaned);
    if (Array.isArray(direct)) return direct;
    if (direct && typeof direct === 'object') {
      if (Array.isArray(direct.courses)) return direct.courses;
      if (Array.isArray(direct.clos)) return [direct];
    }
  } catch {}

  const s = cleaned.indexOf('[');
  const e = cleaned.lastIndexOf(']');
  if (s !== -1 && e > s) {
    try {
      const arr = JSON.parse(cleaned.slice(s, e + 1));
      if (Array.isArray(arr)) return arr;
    } catch {}
  }

  const os = cleaned.indexOf('{');
  const oe = cleaned.lastIndexOf('}');
  if (os !== -1 && oe > os) {
    try {
      const obj = JSON.parse(cleaned.slice(os, oe + 1));
      if (Array.isArray(obj.courses)) return obj.courses;
      if (Array.isArray(obj.clos)) return [obj];
    } catch {}
  }
  return null;
}

function sanitizeCourseCode(rawCode, fallbackName = '', index = 1) {
  const clean = String(rawCode || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .trim();
  if (clean.length >= 5) return clean.slice(0, 14);
  const stem = normalizeViText(fallbackName)
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 4)
    .toUpperCase() || 'VLU';
  return `71${stem}${String(100 + index).slice(-3)}`;
}

function escapeRegexStr(str) {
  return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeMajorKey(str) {
  return normalizeViText(String(str || '').replace(/&/g, ' va '))
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripVaWord(key) {
  return String(key || '').replace(/\bva\b/g, ' ').replace(/\s+/g, ' ').trim();
}

// Bảng từ viết tắt / tên tiếng Anh phổ biến trong đề cương VLU (chỉ dùng trong mệnh đề Ngành / Chuyên ngành)
const VLU_MAJOR_ALIAS_MAP = {
  'cntt': 'vlu_7480201',
  'information technology': 'vlu_7480201',
  'ktpm': 'vlu_7480103',
  'software engineering': 'vlu_7480103',
  'httt': 'cntt_httt',
  'htttql': 'cntt_httt',
  'he thong thong tin quan ly': 'cntt_httt',
  'information systems': 'cntt_httt',
  'management information systems': 'cntt_httt',
  'khdl': 'vlu_7460108',
  'data science': 'vlu_7460108',
  'ttnt': 'vlu_7480107',
  'artificial intelligence': 'vlu_7480107',
  'mmt': 'vlu_7480102',
  'mang may tinh': 'vlu_7480102',
  'computer networks': 'vlu_7480102',
  'qtkd': 'qtkd_mkt',
  'business administration': 'qtkd_mkt',
  'mkt': 'vlu_7340115',
  'digital marketing': 'vlu_7340115',
  'tmdt': 'vlu_7340122',
  'e commerce': 'vlu_7340122',
  'ecommerce': 'vlu_7340122',
  'tcnh': 'tc_kt',
  'finance and banking': 'tc_kt',
  'fintech': 'vlu_7340205',
  'financial technology': 'vlu_7340205',
  'qhcc': 'vlu_7320108',
  'public relations': 'vlu_7320108',
  'ttdpt': 'vlu_7320104',
  'multimedia communications': 'vlu_7320104',
  'tkdh': 'tk_nt',
  'graphic design': 'tk_nt',
  'tknt': 'vlu_7580108',
  'interior design': 'vlu_7580108',
  'tktt': 'vlu_7210404',
  'fashion design': 'vlu_7210404',
  'nna': 'vlu_7220201',
  'english language': 'vlu_7220201',
  'nntq': 'vlu_7220204',
  'chinese language': 'vlu_7220204',
  'nnhq': 'vlu_7220210',
  'korean language': 'vlu_7220210',
  'logistics': 'vlu_7510605',
  'rhm': 'vlu_7720501',
  'rang ham mat': 'vlu_7720501',
  'cnkt o to': 'vlu_7510205',
  'ky thuat o to': 'vlu_7510205',
  'cnsh': 'vlu_7420201',
  'cntp': 'vlu_7540101',
  'qtkh': 'vlu_7810201',
  'qdlh': 'dl_tt',
  'quan tri lu hanh': 'dl_tt'
};

/**
 * So khớp danh sách Ngành đào tạo VLU trong 1 mệnh đề văn bản (ưu tiên tên dài nhất, tránh khớp chồng lấn)
 */
export function matchMajorsInClause(clauseText, majors = [], { allowAliases = true } = {}) {
  const raw = String(clauseText || '').trim();
  if (!raw || !Array.isArray(majors) || majors.length === 0) {
    return { isAll: false, matched: [] };
  }

  const normKey = normalizeMajorKey(raw);
  if (!normKey) return { isAll: false, matched: [] };

  // 1. Kiểm tra học phần dạy chung toàn trường / tất cả các ngành
  if (
    normKey === 'all' ||
    /\b(tat ca cac nganh|toan truong|moi nganh|chung toan truong|tat ca nganh|cac nganh dao tao|cac nganh bac dai hoc|all majors?)\b/.test(normKey)
  ) {
    return { isAll: true, matched: [] };
  }

  const foundHits = []; // [{ major, pos }]
  const seenIds = new Set();

  // 2. Khớp mã ngành 7 số (vd: 7480201, 7480103, 7480104)
  const codeMatches = raw.matchAll(/\b(7\d{6})\b/g);
  for (const cm of codeMatches) {
    const m = majors.find(x => String(x.majorCode || '') === cm[1]);
    if (m && !seenIds.has(m.id)) {
      seenIds.add(m.id);
      foundHits.push({ major: m, pos: cm.index ?? 0 });
    }
  }

  // 3. Khớp tên ngành chính thức (tên dài trước + đánh dấu vùng đã khớp để "Luật Kinh tế" không khớp nhầm thêm "Luật")
  const paddedNorm = ` ${normKey} `;
  const normNoVa = ` ${stripVaWord(normKey)} `;
  const claimedRanges = [];
  const isOverlapping = (start, end) => claimedRanges.some(([s, e]) => start < e && end > s);

  const sortedMajors = [...majors].sort((a, b) => normalizeMajorKey(b.name).length - normalizeMajorKey(a.name).length);
  for (const m of sortedMajors) {
    if (seenIds.has(m.id)) continue;
    const mk = normalizeMajorKey(m.name);
    if (mk.length < 3) continue;

    let hitIdx = paddedNorm.indexOf(` ${mk} `);
    let hitLen = mk.length;
    if (hitIdx !== -1 && !isOverlapping(hitIdx, hitIdx + hitLen)) {
      claimedRanges.push([hitIdx, hitIdx + hitLen]);
      seenIds.add(m.id);
      foundHits.push({ major: m, pos: hitIdx });
      continue;
    }

    const mkNoVa = stripVaWord(mk);
    if (mkNoVa && mkNoVa !== mk && mkNoVa.length >= 4) {
      const idx2 = normNoVa.indexOf(` ${mkNoVa} `);
      if (idx2 !== -1 && !isOverlapping(idx2, idx2 + mkNoVa.length)) {
        claimedRanges.push([idx2, idx2 + mkNoVa.length]);
        seenIds.add(m.id);
        foundHits.push({ major: m, pos: idx2 });
      }
    }
  }

  // 4. Khớp từ viết tắt / tên tiếng Anh phổ biến trong từng phân đoạn mệnh đề
  if (allowAliases) {
    const aliasEntries = Object.entries(VLU_MAJOR_ALIAS_MAP).sort((a, b) => b[0].length - a[0].length);
    for (const [alias, mId] of aliasEntries) {
      if (seenIds.has(mId)) continue;
      const idx = paddedNorm.indexOf(` ${alias} `);
      if (idx !== -1 && !isOverlapping(idx, idx + alias.length)) {
        const m = majors.find(x => x.id === mId);
        if (m) {
          claimedRanges.push([idx, idx + alias.length]);
          seenIds.add(m.id);
          foundHits.push({ major: m, pos: idx });
        }
      }
    }
  }

  // Giữ đúng thứ tự xuất hiện từ trái sang phải trong đề cương
  foundHits.sort((a, b) => a.pos - b.pos);
  return {
    isAll: false,
    matched: foundHits.map(h => h.major)
  };
}

/**
 * So khớp tên Khoa chính thức của VLU trong mệnh đề (hỗ trợ có hoặc không có chữ "Khoa" đứng trước)
 */
export function matchFacultyInClause(clauseText, majors = []) {
  const raw = String(clauseText || '').trim();
  if (!raw || !Array.isArray(majors) || majors.length === 0) return null;

  const normKey = normalizeMajorKey(raw);
  if (!normKey) return null;
  const paddedNorm = ` ${normKey} `;
  const normNoVa = ` ${stripVaWord(normKey)} `;

  // Gom danh sách Khoa duy nhất từ 64 ngành VLU
  const facultyMap = new Map();
  for (const m of majors) {
    const fn = String(m.faculty || '').trim();
    if (!fn) continue;
    if (!facultyMap.has(fn)) facultyMap.set(fn, []);
    facultyMap.get(fn).push(m);
  }

  const faculties = Array.from(facultyMap.keys()).sort((a, b) => normalizeMajorKey(b).length - normalizeMajorKey(a).length);

  for (const facName of faculties) {
    const fullKey = normalizeMajorKey(facName);
    const bareKey = fullKey.replace(/^(?:khoa|vien|truong)\s+/, '').trim();
    const candidates = [fullKey, stripVaWord(fullKey), bareKey, stripVaWord(bareKey)].filter(k => k.length >= 4);

    for (const key of candidates) {
      if (paddedNorm.includes(` ${key} `) || normNoVa.includes(` ${key} `)) {
        return {
          facultyName: facName,
          bareKey,
          majorsInFaculty: facultyMap.get(facName) || []
        };
      }
    }
  }

  // Trường hợp đặc biệt tên ngắn ("Khoa Y") — chỉ khớp khi có chữ "khoa y" rõ ràng
  if (/\bkhoa y\b/.test(normKey)) {
    const facY = faculties.find(f => normalizeMajorKey(f) === 'khoa y');
    if (facY) {
      return { facultyName: facY, bareKey: 'y', majorsInFaculty: facultyMap.get(facY) || [] };
    }
  }

  return null;
}

/**
 * Làm sạch phần Bộ môn còn lại sau khi tách tên Khoa khỏi dòng mục 1.7a
 * VD: "Công nghệ thông tin, Kỹ thuật Phần mềm" -> Khoa = "Khoa Công nghệ Thông tin", Bộ môn = "Kỹ thuật Phần mềm"
 */
function extractDepartmentRemainder(rawText, matchedFaculty) {
  const raw = String(rawText || '').trim();
  if (!raw) return '';
  if (!matchedFaculty) {
    const parts = raw.split(/\s*[,;/|]\s*/).map(s => s.trim()).filter(Boolean);
    return parts.length >= 2 ? parts.slice(1).join(', ') : '';
  }

  // Tách theo dấu phẩy / chấm phẩy / gạch đứng rồi lọc bỏ phân đoạn đã là tên Khoa
  const parts = raw.split(/\s*[,;/|]\s*/).map(s => s.trim()).filter(Boolean);
  if (parts.length >= 2) {
    const facBare = matchedFaculty.bareKey;
    const facFull = normalizeMajorKey(matchedFaculty.facultyName);
    const remaining = parts.filter(seg => {
      const sk = normalizeMajorKey(seg).replace(/^(?:khoa|vien|bo mon)\s+/, '').trim();
      return sk && sk !== facBare && sk !== facFull && stripVaWord(sk) !== stripVaWord(facBare);
    });
    if (remaining.length > 0) {
      return remaining.join(', ').replace(/^(?:bộ\s*môn|bm)\s*[:\-–]?\s*/i, '').trim();
    }
  }

  // Trường hợp viết nối bằng " - " (VD: "Khoa Công nghệ Thông tin - Bộ môn Kỹ thuật Phần mềm")
  const bmMatch = raw.match(/(?:bộ\s*môn|bm)\s*[:\-–]?\s*([^|\n]+)/i);
  if (bmMatch && bmMatch[1].trim()) {
    return bmMatch[1].trim();
  }
  return '';
}

function buildMajorDetectionResult({
  major = null,
  isAll = false,
  faculty = '',
  department = '',
  confidence = 'none',
  source = '',
  extraMajorIds = [],
  facultyMajorCandidates = []
} = {}) {
  if (isAll) {
    return {
      majorId: 'ALL',
      majorName: 'Toàn trường (Môn bắt buộc chung)',
      majorCode: '',
      faculty: faculty || 'Đào tạo Đại cương / Toàn trường',
      block: 'Bắt buộc toàn trường',
      department: department || '',
      confidence: confidence === 'none' ? 'high' : confidence,
      source,
      extraMajorIds: [],
      facultyMajorCandidates: []
    };
  }
  if (major) {
    return {
      majorId: major.id,
      majorName: major.name,
      majorCode: major.majorCode || '',
      faculty: faculty || major.faculty || '',
      block: major.block || '',
      department: department || '',
      confidence,
      source,
      extraMajorIds: extraMajorIds.filter(id => id && id !== major.id),
      facultyMajorCandidates: []
    };
  }
  return {
    majorId: null,
    majorName: '',
    majorCode: '',
    faculty: faculty || '',
    block: '',
    department: department || '',
    confidence,
    source,
    extraMajorIds: [],
    facultyMajorCandidates
  };
}

/**
 * Bỏ dấu tiếng Việt và viết thường nhưng GIỮ NGUYÊN 1-1 vị trí ký tự (index) và dấu câu (: | - ,)
 * để cắt trích chính xác giá trị tiếng Việt có dấu ngay sau nhãn trong chuỗi gốc.
 */
function foldViPreserveLength(str) {
  return Array.from(String(str || ''), ch => {
    const base = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
    return (base[0] || ch).toLowerCase();
  }).join('');
}

/**
 * Tự động nhận diện Khoa, Bộ môn và Ngành đào tạo VLU từ văn bản đề cương chi tiết (ưu tiên chuẩn mục 1.7 VLU)
 * Thứ tự ưu tiên:
 *  1. Mục 1.7b ("Học phần giảng dạy cho ngành: ...") / "Ngành đào tạo:" / "Chương trình đào tạo:"
 *  2. Mã ngành 7 chữ số chính thức của VLU (vd: 7480201, 7480103, 7480104)
 *  3. Mục 1.7a ("Khoa và Bộ môn phụ trách biên soạn: ...") -> khớp Bộ môn với Ngành, hoặc Khoa 1-ngành duy nhất
 */
export function detectMajorAndFacultyFromSyllabusText(rawText, majors = []) {
  if (!rawText || !Array.isArray(majors) || majors.length === 0) {
    return buildMajorDetectionResult();
  }

  const head = String(rawText).replace(/\r\n/g, '\n').replace(/\r/g, '\n').slice(0, 12000);
  const rawLines = head.split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);

  // Tách nhãn & giá trị trên từng dòng (giữ nguyên 1-1 chỉ số để trích đúng tiếng Việt có dấu)
  const extractClauseAfterLabel = (lineIdx, foldedPattern) => {
    const orig = rawLines[lineIdx];
    const folded = foldViPreserveLength(orig);
    const m = folded.match(foldedPattern);
    if (!m) return null;

    const endIdx = (m.index ?? 0) + m[0].length;
    let val = orig.slice(endIdx).replace(/^[\s:|–—\-]+/, '').trim();

    // Nếu giá trị nằm ở dòng ngay bên dưới (trường hợp bảng Word hoặc xuống dòng sau dấu ':')
    if (!val && lineIdx + 1 < rawLines.length) {
      const nextLine = rawLines[lineIdx + 1];
      const nextNorm = normalizeViText(nextLine);
      if (
        nextLine.length >= 2 &&
        nextLine.length <= 140 &&
        !/^(?:\d+\.|[a-d]\s*[.)]|muc\s*tieu|chuan\s*dau\s*ra|don\s*vi|hoc\s*phan|khoa\s*va\s*bo\s*mon)/i.test(nextNorm)
      ) {
        val = nextLine.trim();
      }
    }

    // Cắt bỏ cột rác phía sau nếu là bảng nhiều cột nhưng giữ dấu phẩy liệt kê nhiều ngành
    val = val.replace(/\s*\|\s*(?:mã\s*ngành|trình\s*độ|hệ\s*đào\s*tạo|số\s*tín\s*chỉ).*$/i, '').trim();
    return val || null;
  };

  let targetMajorRaw = '';
  let targetMajorTag = '';
  let facultyDeptRaw = '';
  let facultyOnlyRaw = '';
  let departmentOnlyRaw = '';
  let headerFacultyRaw = '';

  const re17b = /(?:^|\b)(?:[a-d]\s*[.)]\s*)?(?:hoc\s*phan\s*)?(?:duoc\s*)?(?:giang\s*day|day|dao\s*tao|ap\s*dung)\s*cho\s*(?:cac\s*)?(?:nganh|chuyen\s*nganh)(?:\s*dao\s*tao)?\s*[:\-–|]/;
  const reMajorLabel = /(?:^|\b)(?:[a-d]\s*[.)]\s*)?(?:ten\s*nganh|nganh\s*dao\s*tao|nganh\s*hoc|thuoc\s*nganh|chuyen\s*nganh(?:\s*dao\s*tao)?|chuong\s*trinh\s*dao\s*tao(?:\s*nganh)?)\s*[:\-–|]/;
  const re17a = /(?:^|\b)(?:[a-d]\s*[.)]\s*)?khoa\s*(?:va|&|,|\/)\s*bo\s*mon(?:\s*phu\s*trach)?(?:\s*bien\s*soan|\s*quan\s*ly)?\s*[:\-–|]/;
  const reFacultyLabel = /(?:^|\b)(?:[a-d]\s*[.)]\s*)?(?:don\s*vi\s*(?:phu\s*trach|quan\s*ly|bien\s*soan)|khoa\s*(?:phu\s*trach|quan\s*ly|chuyen\s*mon|dao\s*tao|bien\s*soan)?)\s*[:\-–|]/;
  const reDeptLabel = /(?:^|\b)(?:[a-d]\s*[.)]\s*)?bo\s*mon(?:\s*phu\s*trach|\s*bien\s*soan|\s*quan\s*ly)?\s*[:\-–|]/;

  for (let i = 0; i < rawLines.length; i++) {
    const orig = rawLines[i];
    const folded = foldViPreserveLength(orig);

    if (!targetMajorRaw && re17b.test(folded)) {
      const val = extractClauseAfterLabel(i, re17b);
      if (val) {
        targetMajorRaw = val;
        targetMajorTag = 'Mục 1.7b — Học phần giảng dạy cho ngành';
      }
      continue;
    }

    if (!facultyDeptRaw && re17a.test(folded)) {
      const val = extractClauseAfterLabel(i, re17a);
      if (val) facultyDeptRaw = val;
      continue;
    }

    if (!targetMajorRaw && reMajorLabel.test(folded)) {
      const val = extractClauseAfterLabel(i, reMajorLabel);
      if (val) {
        targetMajorRaw = val;
        targetMajorTag = 'Ngành đào tạo trong đề cương';
      }
      continue;
    }

    if (!departmentOnlyRaw && reDeptLabel.test(folded)) {
      const val = extractClauseAfterLabel(i, reDeptLabel);
      if (val) departmentOnlyRaw = val;
      continue;
    }

    if (!facultyOnlyRaw && reFacultyLabel.test(folded)) {
      const val = extractClauseAfterLabel(i, reFacultyLabel);
      // Bỏ qua dòng tiêu đề rỗng "1.7. Đơn vị phụ trách:" nếu ngay sau nó là a) Khoa và Bộ môn...
      if (val && !/^(?:[a-c]\s*[.)]|khoa\s*va\s*bo\s*mon)/i.test(foldViPreserveLength(val))) {
        facultyOnlyRaw = val;
      }
      continue;
    }

    // Dòng đầu trang bìa: "KHOA CÔNG NGHỆ THÔNG TIN"
    if (!headerFacultyRaw && i < 20 && /^khoa\s+[a-z0-9]/.test(folded) && orig.length <= 75) {
      headerFacultyRaw = orig;
    }
  }

  // Phân tích Khoa & Bộ môn từ mục 1.7a / dòng Khoa / trang bìa
  const facCandidateText = facultyDeptRaw || facultyOnlyRaw || headerFacultyRaw;
  const matchedFaculty = matchFacultyInClause(facCandidateText, majors);
  const detectedFaculty = matchedFaculty
    ? matchedFaculty.facultyName
    : (facultyOnlyRaw || (facultyDeptRaw ? facultyDeptRaw.split(/\s*[,;/|]\s*/)[0].trim() : ''));
  const detectedDepartment = departmentOnlyRaw || (facultyDeptRaw ? extractDepartmentRemainder(facultyDeptRaw, matchedFaculty) : '');

  // ƯU TIÊN 1: Khớp chính xác từ mục 1.7b ("Học phần giảng dạy cho ngành") hoặc "Ngành đào tạo"
  if (targetMajorRaw) {
    const mRes = matchMajorsInClause(targetMajorRaw, majors, { allowAliases: true });
    if (mRes.isAll) {
      return buildMajorDetectionResult({
        isAll: true,
        faculty: detectedFaculty,
        department: detectedDepartment,
        confidence: 'high',
        source: `${targetMajorTag}: "${targetMajorRaw}"`
      });
    }
    if (mRes.matched.length > 0) {
      return buildMajorDetectionResult({
        major: mRes.matched[0],
        faculty: detectedFaculty || mRes.matched[0].faculty,
        department: detectedDepartment,
        confidence: 'high',
        source: `${targetMajorTag}: "${targetMajorRaw}"`,
        extraMajorIds: mRes.matched.slice(1).map(m => m.id)
      });
    }
  }

  // ƯU TIÊN 2: Khớp mã ngành 7 chữ số chính thức trong phần đầu đề cương (vd: 7480201)
  for (const m of majors) {
    if (m.majorCode && new RegExp(`\\b${m.majorCode}\\b`).test(head)) {
      return buildMajorDetectionResult({
        major: m,
        faculty: detectedFaculty || m.faculty,
        department: detectedDepartment,
        confidence: 'high',
        source: `Mã ngành ${m.majorCode} trong đề cương`
      });
    }
  }

  // ƯU TIÊN 3: Nếu không có mục 1.7b, dùng Bộ môn (mục 1.7a) hoặc Khoa 1-ngành duy nhất
  if (detectedDepartment) {
    const deptMatch = matchMajorsInClause(detectedDepartment, majors, { allowAliases: true });
    if (deptMatch.matched.length > 0) {
      return buildMajorDetectionResult({
        major: deptMatch.matched[0],
        faculty: detectedFaculty || deptMatch.matched[0].faculty,
        department: detectedDepartment,
        confidence: 'medium',
        source: `Bộ môn phụ trách (mục 1.7a): "${detectedDepartment}"`,
        extraMajorIds: deptMatch.matched.slice(1).map(m => m.id)
      });
    }
  }

  if (matchedFaculty) {
    if (matchedFaculty.majorsInFaculty.length === 1) {
      const onlyMajor = matchedFaculty.majorsInFaculty[0];
      return buildMajorDetectionResult({
        major: onlyMajor,
        faculty: matchedFaculty.facultyName,
        department: detectedDepartment,
        confidence: 'medium',
        source: `Khoa phụ trách (${matchedFaculty.facultyName} — 1 ngành đào tạo)`
      });
    }
    // Khoa có nhiều ngành (vd Khoa CNTT có 6 ngành) nhưng file không ghi rõ ngành -> báo Khoa + gợi ý chọn nhanh ngành thuộc Khoa đó
    return buildMajorDetectionResult({
      major: null,
      faculty: matchedFaculty.facultyName,
      department: detectedDepartment,
      confidence: 'faculty_only',
      source: `Đã nhận diện ${matchedFaculty.facultyName} (có ${matchedFaculty.majorsInFaculty.length} ngành) — chưa thấy dòng ghi rõ tên ngành`,
      facultyMajorCandidates: matchedFaculty.majorsInFaculty.map(m => m.id)
    });
  }

  return buildMajorDetectionResult({
    faculty: detectedFaculty,
    department: detectedDepartment,
    confidence: 'none',
    source: ''
  });
}

/**
 * Hợp nhất kết quả nhận diện Khoa & Ngành cho từng học phần từ:
 *  - Bộ đọc xác định văn bản (mục 1.7a/1.7b)
 *  - Thông tin Khoa/Bộ môn/Ngành do Google Gemini trích xuất (hỗ trợ cả PDF ảnh scan Vision & file nhiều môn)
 *  - Học phần sẵn có trong CSDL & tiền tố mã học phần đặc trưng
 */
function resolveCourseMajorDetection(item, fileDetection, { majors = [], existing = null, code = '', isMultiCourseFile = false } = {}) {
  const aiTarget = String(item?.targetMajor || item?.majorName || '').trim();
  const aiTargetCode = String(item?.targetMajorCode || item?.majorCode || '').trim();
  const aiFacultyRaw = String(item?.faculty || '').trim();
  const aiDeptRaw = String(item?.department || '').trim();

  // Phân tích metadata Khoa / Ngành do Gemini trích xuất cho riêng học phần này
  const aiFacMatched = matchFacultyInClause(aiFacultyRaw, majors);
  const resolvedFaculty = fileDetection?.faculty || aiFacMatched?.facultyName || aiFacultyRaw || '';
  const resolvedDept = fileDetection?.department || aiDeptRaw || '';

  let aiDetection = null;
  if (aiTargetCode) {
    const byCode = majors.find(m => String(m.majorCode || '') === aiTargetCode.replace(/\D/g, ''));
    if (byCode) {
      aiDetection = buildMajorDetectionResult({
        major: byCode,
        faculty: resolvedFaculty || byCode.faculty,
        department: resolvedDept,
        confidence: 'high',
        source: `AI nhận diện mã ngành ${byCode.majorCode} từ đề cương`
      });
    }
  }
  if (!aiDetection && aiTarget) {
    const mRes = matchMajorsInClause(aiTarget, majors, { allowAliases: true });
    if (mRes.isAll) {
      aiDetection = buildMajorDetectionResult({
        isAll: true,
        faculty: resolvedFaculty,
        department: resolvedDept,
        confidence: 'high',
        source: `AI nhận diện mục Ngành giảng dạy: "${aiTarget}"`
      });
    } else if (mRes.matched.length > 0) {
      aiDetection = buildMajorDetectionResult({
        major: mRes.matched[0],
        faculty: resolvedFaculty || mRes.matched[0].faculty,
        department: resolvedDept,
        confidence: 'high',
        source: `AI nhận diện mục Ngành giảng dạy: "${aiTarget}"`,
        extraMajorIds: mRes.matched.slice(1).map(m => m.id)
      });
    }
  }
  if (!aiDetection && aiDeptRaw) {
    const dRes = matchMajorsInClause(aiDeptRaw, majors, { allowAliases: true });
    if (dRes.matched.length > 0) {
      aiDetection = buildMajorDetectionResult({
        major: dRes.matched[0],
        faculty: resolvedFaculty || dRes.matched[0].faculty,
        department: aiDeptRaw,
        confidence: 'medium',
        source: `AI nhận diện Bộ môn phụ trách: "${aiDeptRaw}"`,
        extraMajorIds: dRes.matched.slice(1).map(m => m.id)
      });
    }
  }
  if (!aiDetection && aiFacMatched) {
    if (aiFacMatched.majorsInFaculty.length === 1) {
      aiDetection = buildMajorDetectionResult({
        major: aiFacMatched.majorsInFaculty[0],
        faculty: aiFacMatched.facultyName,
        department: resolvedDept,
        confidence: 'medium',
        source: `AI nhận diện Khoa phụ trách: ${aiFacMatched.facultyName}`
      });
    } else {
      aiDetection = buildMajorDetectionResult({
        major: null,
        faculty: aiFacMatched.facultyName,
        department: resolvedDept,
        confidence: 'faculty_only',
        source: `AI nhận diện ${aiFacMatched.facultyName} (có ${aiFacMatched.majorsInFaculty.length} ngành) — chưa thấy dòng ghi rõ tên ngành`,
        facultyMajorCandidates: aiFacMatched.majorsInFaculty.map(m => m.id)
      });
    }
  }

  // Hợp nhất ưu tiên:
  // 1. Trong file nhiều học phần: ưu tiên kết quả theo từng môn của AI nếu đạt độ tin cậy cao
  if (isMultiCourseFile && aiDetection?.confidence === 'high') {
    return aiDetection;
  }
  // 2. Kết quả xác định độ tin cậy cao trực tiếp từ văn bản mục 1.7b / Mã ngành 7 số
  if (fileDetection?.confidence === 'high') {
    return {
      ...fileDetection,
      faculty: fileDetection.faculty || resolvedFaculty,
      department: fileDetection.department || resolvedDept
    };
  }
  // 3. Kết quả độ tin cậy cao từ Google Gemini (đặc biệt hữu ích cho PDF ảnh scan Vision hoặc bảng phức tạp)
  if (aiDetection?.confidence === 'high') {
    return aiDetection;
  }
  // 4. Kết quả độ tin cậy trung bình từ mục 1.7a (Bộ môn / Khoa 1 ngành)
  if (fileDetection?.confidence === 'medium') {
    return { ...fileDetection, faculty: fileDetection.faculty || resolvedFaculty, department: fileDetection.department || resolvedDept };
  }
  if (aiDetection?.confidence === 'medium') {
    return aiDetection;
  }
  // 5. Khớp mã học phần đã tồn tại trong CSDL
  if (existing?.majorId) {
    if (existing.majorId === 'ALL') {
      return buildMajorDetectionResult({
        isAll: true,
        faculty: resolvedFaculty,
        department: resolvedDept,
        confidence: 'medium',
        source: `Khớp mã học phần ${code} đã có trong CSDL (Toàn trường)`
      });
    }
    const exMajor = majors.find(m => m.id === existing.majorId);
    if (exMajor) {
      return buildMajorDetectionResult({
        major: exMajor,
        faculty: resolvedFaculty || exMajor.faculty,
        department: resolvedDept,
        confidence: 'medium',
        source: `Khớp mã học phần ${code} đã có trong CSDL (${exMajor.name})`
      });
    }
  }
  // 6. Khớp tiền tố mã học phần bắt buộc toàn trường (Anh văn, Chính trị, Thể chất, GDQP)
  if (/^71(?:ENG|POL|PES|DEF|GEN)/i.test(code)) {
    return buildMajorDetectionResult({
      isAll: true,
      faculty: resolvedFaculty,
      department: resolvedDept,
      confidence: 'medium',
      source: `Tiền tố mã học phần ${code.slice(0, 5)} thuộc nhóm bắt buộc toàn trường`
    });
  }
  // 7. Khớp tiền tố 4 ký tự duy nhất chỉ thuộc đúng 1 ngành VLU (không đoán bừa các tiền tố chung như 71IT/71DE/71TR)
  const prefix4 = String(code || '').slice(0, 4).toUpperCase();
  if (prefix4.length === 4 && /^71[A-Z]{2}$/.test(prefix4)) {
    const owners = majors.filter(m => String(m.codePrefix || '').toUpperCase() === prefix4);
    if (owners.length === 1) {
      return buildMajorDetectionResult({
        major: owners[0],
        faculty: resolvedFaculty || owners[0].faculty,
        department: resolvedDept,
        confidence: 'low',
        source: `Gợi ý theo tiền tố mã HP ${prefix4} (chỉ thuộc ngành ${owners[0].name})`
      });
    }
  }
  // 8. Giữ thông tin Khoa (nếu chỉ nhận diện được Khoa có nhiều ngành) để giao diện hiện nút chọn nhanh ngành thuộc Khoa đó
  if (fileDetection?.confidence === 'faculty_only') return fileDetection;
  if (aiDetection?.confidence === 'faculty_only') return aiDetection;

  return buildMajorDetectionResult({
    faculty: resolvedFaculty,
    department: resolvedDept,
    confidence: 'none',
    source: ''
  });
}

/**
 * Chuẩn hóa danh sách học phần & CLO trích xuất về cấu trúc chuẩn của VLU CareerAI
 */
export function normalizeExtractedCourses(
  rawList = [],
  { defaultMajorId = 'AUTO', majors = [], fileDetection = null, preferDetectedMajor = true, fileName = '', existingCourses = [] } = {}
) {
  const existingByCode = Object.fromEntries((existingCourses || []).map(c => [String(c.code || '').toUpperCase(), c]));
  const mergedByCode = new Map();
  const baseFileName = String(fileName || '').replace(/\.(?:pdf|docx|doc)$/i, '').replace(/[_-]+/g, ' ').trim();
  const isMultiCourseFile = (rawList || []).filter(x => x && Array.isArray(x.clos) && x.clos.length > 0).length > 1;

  (rawList || []).forEach((item, idx) => {
    if (!item || typeof item !== 'object') return;
    const rawClos = Array.isArray(item.clos) ? item.clos : [];
    const validClos = rawClos
      .map((cl, cIdx) => {
        const text = String(typeof cl === 'string' ? cl : (cl?.text || cl?.description || cl?.content || '')).replace(/\s+/g, ' ').trim();
        if (text.length < 8) return null;
        const rawNum = typeof cl === 'object' ? (cl.cloNum ?? cl.num ?? cl.id) : null;
        const numMatch = String(rawNum || '').match(/(\d+)\s*$/);
        const cloNum = numMatch ? Number(numMatch[1]) : (cIdx + 1);
        const bloom = normalizeBloomLevel(typeof cl === 'object' ? (cl.bloom || cl.bloomLevel || cl.level) : '', text);
        return { cloNum, bloom, text };
      })
      .filter(Boolean);

    if (validClos.length === 0) return;

    const code = sanitizeCourseCode(item.code || item.courseCode, item.name || baseFileName, idx + 1);
    const existing = existingByCode[code];
    const name = String(item.name || item.courseName || existing?.name || baseFileName || `Học phần ${code}`).replace(/\s+/g, ' ').trim();
    const credits = Math.max(0, Math.min(12, Number(item.credits) || existing?.credits || 3));

    const majorDetection = resolveCourseMajorDetection(item, fileDetection, {
      majors,
      existing,
      code,
      isMultiCourseFile
    });

    const isAutoMode = preferDetectedMajor || !defaultMajorId || defaultMajorId === 'AUTO';
    const majorId = isAutoMode
      ? (majorDetection.majorId || '')
      : defaultMajorId;

    const group = String(item.group || existing?.group || (majorId === 'ALL' ? 'Bắt buộc toàn trường' : 'Chuyên ngành')).trim();

    if (!mergedByCode.has(code)) {
      mergedByCode.set(code, {
        code,
        name,
        credits,
        group,
        majorId,
        majorDetection,
        isExisting: Boolean(existing),
        existingCloCount: existing?.clos?.length || 0,
        sourceFile: fileName,
        clos: []
      });
    }

    const bucket = mergedByCode.get(code);
    const seenNormTexts = new Set(bucket.clos.map(x => normalizeViText(x.text)));
    for (const cl of validClos) {
      const normKey = normalizeViText(cl.text);
      if (seenNormTexts.has(normKey)) continue;
      seenNormTexts.add(normKey);
      const nextNum = bucket.clos.length + 1;
      const useNum = (cl.cloNum > 0 && !bucket.clos.some(x => x.id === `${code}.CLO${cl.cloNum}`)) ? cl.cloNum : nextNum;
      bucket.clos.push({
        id: `${code}.CLO${useNum}`,
        bloom: cl.bloom,
        text: cl.text
      });
    }
  });

  return Array.from(mergedByCode.values()).filter(c => c.clos.length > 0);
}

/**
 * Bộ phân tích cục bộ xác định (Deterministic Local VLU CLO Parser — không cần API Key)
 * Hỗ trợ:
 *  - Đề cương 1 học phần VLU (Mã HP, Tên HP, Tín chỉ, bảng CLO1..CLOn / CĐR1..CĐRn / G1..Gn)
 *  - Tài liệu tổng hợp nhiều học phần (tự tách theo từng mã học phần 71XXXX12345)
 */
export function parseCloSyllabusTextLocal(
  rawText,
  { defaultMajorId = 'AUTO', majors = [], fileDetection = null, preferDetectedMajor = true, fileName = '', existingCourses = [] } = {}
) {
  const cleanText = String(rawText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = cleanText.split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);

  const courseCodeRegex = /\b(71[A-Z]{2,5}\d{4,7}|\d{2}[A-Z]{2,5}\d{4,6})\b/;
  const cloStartRegex = /^(?:\d{1,2}\s*[|.)]\s*)?(?:(?:71[A-Z]{2,5}\d{4,7})\s*[._-]?\s*)?(?:CLO|CĐR|CDR|LO|G)\s*[._-]?(\d{1,2})\b(?:\s*[:.)\-–—|]|\s+)/i;

  // Tìm xem tài liệu có chứa nhiều mã học phần khác nhau kèm CLO hay chỉ là 1 đề cương đơn
  const detectedCourses = [];
  let current = {
    code: '',
    name: '',
    credits: 3,
    group: defaultMajorId === 'ALL' ? 'Bắt buộc toàn trường' : 'Chuyên ngành',
    clos: []
  };

  // Kiểm tra tên file xem có sẵn mã học phần (vd: 71ITSE40903_KiemThu.pdf / .docx)
  const fileCodeMatch = String(fileName || '').toUpperCase().match(courseCodeRegex);
  if (fileCodeMatch) current.code = fileCodeMatch[1];

  const pushCurrentIfValid = () => {
    if (current.clos.length > 0) {
      detectedCourses.push({ ...current, clos: [...current.clos] });
    }
  };

  const metadataCodeRe = /(?:mã\s*(?:học\s*phần|môn\s*học|hp)|course\s*code)\s*[:\-–|]?\s*([A-Z0-9]{5,14})/i;
  const metadataNameRe = /(?:tên\s*(?:học\s*phần|môn\s*học)|course\s*(?:title|name))\s*(?:\(tiếng\s*việt\))?\s*[:\-–|]\s*([^|\n]+)/i;
  const metadataCreditsRe = /(?:số\s*tín\s*chỉ|tín\s*chỉ|credits?)\s*[:\-–|]?\s*(\d{1,2})\b/i;
  const metadataGroupRe = /(?:khối\s*kiến\s*thức|nhóm\s*học\s*phần|loại\s*học\s*phần)\s*[:\-–|]\s*([^|\n]+)/i;
  const bloomInlineRe = /(?:\[\s*|\(\s*|\|\s*|bloom\s*[:\-–]\s*|mức\s*(?:độ\s*)?bloom\s*[:\-–]\s*|bậc\s*[:\-–]?\s*)(nhớ|ghi nhớ|hiểu|vận dụng|áp dụng|phân tích|đánh giá|sáng tạo|remember|understand|apply|analy[sz]e|evaluate|create|b[1-6]|c[1-6])(?:\s*[\]\)|])?/i;

  let activeClo = null;
  const flushActiveClo = () => {
    if (!activeClo) return;
    let body = activeClo.text.replace(/\s+/g, ' ').trim();
    let bloom = activeClo.bloom || '';
    const bm = body.match(bloomInlineRe);
    if (bm) {
      if (!bloom) bloom = bm[1];
      body = body.replace(bm[0], ' ').replace(/\s+/g, ' ').replace(/^[:\-–•|\s]+|[\s\-–|]+$/g, '').trim();
    }
    // Bỏ các cột ma trận PLO/PI/điểm số ở cuối dòng bảng Word (vd: "| PLO1, PLO3 | 3.0")
    body = body.replace(/(?:\s*\|\s*|\s+)(?:PLO\d+(?:\s*[,;/|]\s*PLO\d+)*|PI\s*\d+(?:\.\d+)?(?:\s*[,;/|]\s*PI\s*\d+(?:\.\d+)?)*)(?:[\s|]+[A-Z0-9.,/]+){0,4}\s*$/i, '').replace(/\s*\|\s*$/, '').trim();
    if (body.length >= 10) {
      current.clos.push({
        cloNum: activeClo.cloNum,
        bloom: normalizeBloomLevel(bloom, body),
        text: body
      });
    }
    activeClo = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // 1. Metadata tên học phần / mã HP / tín chỉ
    const mCode = line.match(metadataCodeRe);
    if (mCode) {
      const nextCode = mCode[1].toUpperCase();
      if (current.code && current.code !== nextCode && current.clos.length > 0) {
        flushActiveClo();
        pushCurrentIfValid();
        current = { code: nextCode, name: '', credits: 3, group: defaultMajorId === 'ALL' ? 'Bắt buộc toàn trường' : 'Chuyên ngành', clos: [] };
      } else if (!current.code) {
        current.code = nextCode;
      }
    }

    const mName = line.match(metadataNameRe);
    if (mName) {
      const candidateName = mName[1].replace(/\s*\(tiếng\s*anh.*$/i, '').trim();
      if (candidateName.length >= 3 && !current.name) {
        current.name = candidateName;
      }
    }

    const mCred = line.match(metadataCreditsRe);
    if (mCred) {
      const cVal = Number(mCred[1]);
      if (cVal >= 1 && cVal <= 10) current.credits = cVal;
    }

    const mGrp = line.match(metadataGroupRe);
    if (mGrp && mGrp[1].trim().length >= 3) {
      current.group = mGrp[1].trim().slice(0, 60);
    }

    // Phát hiện dòng tiêu đề môn mới trong PDF đa môn (vd: "71ITSE40903 - Kiểm thử phần mềm (3 TC)")
    const lineCode = line.match(courseCodeRegex);
    const isCloLine = cloStartRegex.test(line);
    if (lineCode && !isCloLine) {
      const foundCode = lineCode[1].toUpperCase();
      if (current.code && current.code !== foundCode && current.clos.length > 0) {
        flushActiveClo();
        pushCurrentIfValid();
        current = { code: foundCode, name: '', credits: 3, group: defaultMajorId === 'ALL' ? 'Bắt buộc toàn trường' : 'Chuyên ngành', clos: [] };
      } else if (!current.code) {
        current.code = foundCode;
      }
      if (!current.name) {
        const afterCode = line
          .slice(line.indexOf(lineCode[1]) + lineCode[1].length)
          .replace(/^[\s\-–—:|.]+/, '')
          .replace(/\(\s*\d+\s*(?:tc|tín\s*chỉ).*?\)/i, '')
          .trim();
        if (afterCode.length >= 4 && !/^(clo|cđr|mã|học kỳ|năm học)/i.test(afterCode)) {
          current.name = afterCode;
        }
      }
    }

    // 2. Dòng bắt đầu 1 CLO mới
    const cm = line.match(cloStartRegex);
    if (cm) {
      flushActiveClo();
      // Nếu dòng CLO gắn mã học phần khác ở đầu (vd: 71ISDT40203.CLO1 ...)
      const prefixCourse = line.match(/^(71[A-Z]{2,5}\d{4,7})\s*[._-]?\s*(?:CLO|CĐR)/i);
      if (prefixCourse) {
        const pCode = prefixCourse[1].toUpperCase();
        if (current.code && current.code !== pCode && current.clos.length > 0) {
          pushCurrentIfValid();
          current = { code: pCode, name: '', credits: 3, group: defaultMajorId === 'ALL' ? 'Bắt buộc toàn trường' : 'Chuyên ngành', clos: [] };
        } else if (!current.code) {
          current.code = pCode;
        }
      }
      const rest = line.slice(cm[0].length).trim();
      activeClo = {
        cloNum: Number(cm[1]) || (current.clos.length + 1),
        bloom: '',
        text: rest
      };
      continue;
    }

    // 3. Nếu đang gom nội dung nhiều dòng của 1 CLO
    if (activeClo) {
      const isSectionStop = /^(?:\d+\.\s*(?:mô tả|nội dung|phương pháp|tài liệu|đánh giá|kế hoạch|ma trận|quy định|nhiệm vụ)|mục tiêu|chuẩn đầu ra chương trình|bảng\s+\d+|ghi chú|---)/i.test(line);
      if (isSectionStop) {
        flushActiveClo();
      } else if (activeClo.text.length < 420 && line.length >= 3) {
        activeClo.text += ' ' + line;
      }
    }
  }

  flushActiveClo();
  pushCurrentIfValid();

  return normalizeExtractedCourses(detectedCourses, { defaultMajorId, majors, fileDetection, preferDetectedMajor, fileName, existingCourses });
}

/**
 * Dùng Google Gemini đọc văn bản đề cương PDF / Word và bóc tách JSON cấu trúc Học phần, Khoa/Ngành & CLO
 */
async function tryGeminiExtractCloFromText(
  rawText,
  { fileName, majorName, defaultMajorId, majors = [], fileDetection = null, preferDetectedMajor = true, existingCourses, config, reportProgress, sourceLabel = 'PDF.js' }
) {
  if (!hasLiveAIConfigured(config)) return null;
  reportProgress(`Google Gemini đang phân tích Khoa/Ngành, Học phần & CLO trong "${fileName}"...`);

  // Cắt lát thông minh nếu đề cương quá dài (> 24.000 ký tự): giữ 6.500 ký tự đầu (thông tin HP + mục 1.7) + 17.500 ký tự quanh mục Chuẩn đầu ra / CLO
  let workingText = String(rawText || '').trim();
  if (workingText.length > 24000) {
    const cloIdx = workingText.search(/chuẩn\s*đầu\s*ra\s*(?:của\s*)?học\s*phần|course\s*learning\s*outcomes|\bCLO\s*1\b|\bCĐR\s*1\b/i);
    const head = workingText.slice(0, 6500);
    const focus = cloIdx > 5500
      ? workingText.slice(Math.max(6500, cloIdx - 800), cloIdx + 17500)
      : workingText.slice(6500, 24000);
    workingText = `${head}\n\n[...]\n\n${focus}`;
  }

  const prompt = buildCloPdfExtractionPrompt(workingText, fileName, preferDetectedMajor ? '' : majorName);
  const res = await callGeminiWithAutoModel(
    config.geminiApiKey,
    config.geminiModel || 'gemini-3.5-flash-lite',
    {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.05, maxOutputTokens: 8192 }
    }
  );
  if (!res.ok) return null;

  const parsed = parseJsonCoursesArray(res.text);
  if (!parsed || parsed.length === 0) return null;

  const normalized = normalizeExtractedCourses(parsed, { defaultMajorId, majors, fileDetection, preferDetectedMajor, fileName, existingCourses });
  if (normalized.length === 0) return null;

  return {
    courses: normalized,
    method: `Google Gemini + ${sourceLabel}`
  };
}

/**
 * Dùng Google Gemini Multimodal Vision đọc PDF đề cương dạng ảnh/scan song song từng trang
 */
async function tryGeminiVisionCloPdf(renderedPages, { fileName, majorName, defaultMajorId, majors = [], preferDetectedMajor = true, existingCourses, config, reportProgress }) {
  if (!hasLiveAIConfigured(config) || !renderedPages.length) return null;
  const prompt = buildVisionCloPdfPrompt(fileName, preferDetectedMajor ? '' : majorName);
  const maxVisionPages = Math.min(renderedPages.length, 8);

  reportProgress(`Google Gemini Vision đang đọc ${maxVisionPages} trang PDF ảnh của "${fileName}"...`);
  const extractPage = async (p) => {
    const res = await callGeminiWithAutoModel(
      config.geminiApiKey,
      config.geminiModel || 'gemini-3.5-flash-lite',
      {
        contents: [{
          role: 'user',
          parts: [
            { text: prompt },
            { inlineData: { mimeType: 'image/jpeg', data: p.jpegBase64 } }
          ]
        }],
        generationConfig: { temperature: 0.05, maxOutputTokens: 8192 }
      }
    );
    if (!res.ok) return [];
    return parseJsonCoursesArray(res.text) || [];
  };

  const first = await extractPage(renderedPages[0]);
  const rest = maxVisionPages > 1
    ? (await Promise.all(renderedPages.slice(1, maxVisionPages).map(extractPage))).flat()
    : [];
  const combined = [...first, ...rest];
  if (combined.length === 0) return null;

  // Ghép metadata (Mã HP, Tên HP, Khoa, Bộ môn, Ngành từ trang 1 / mục 1.7) sang các trang bảng CLO phía sau
  const sharedMeta = {};
  for (const item of combined) {
    if (!item || typeof item !== 'object') continue;
    for (const k of ['code', 'name', 'credits', 'group', 'faculty', 'department', 'targetMajor', 'targetMajorCode']) {
      if (!sharedMeta[k] && item[k]) sharedMeta[k] = item[k];
    }
  }
  const enriched = combined.map(item => ({
    ...sharedMeta,
    ...item,
    code: item?.code || sharedMeta.code || '',
    name: item?.name || sharedMeta.name || '',
    faculty: item?.faculty || sharedMeta.faculty || '',
    department: item?.department || sharedMeta.department || '',
    targetMajor: item?.targetMajor || sharedMeta.targetMajor || '',
    targetMajorCode: item?.targetMajorCode || sharedMeta.targetMajorCode || ''
  }));

  const normalized = normalizeExtractedCourses(enriched, { defaultMajorId, majors, fileDetection: null, preferDetectedMajor, fileName, existingCourses });
  if (normalized.length === 0) return null;

  return {
    courses: normalized,
    method: `Google Gemini Vision (${maxVisionPages} trang ảnh)`
  };
}

/**
 * Dự phòng cuối cùng: OCR cục bộ Tesseract.js WASM (vie+eng) cho PDF scan khi không có Gemini
 */
async function tryLocalTesseractCloPdf(renderedPages, { defaultMajorId, majors = [], preferDetectedMajor = true, fileName, existingCourses, reportProgress }) {
  const Tesseract = await ensureTesseract();
  if (!Tesseract || !renderedPages.length) return null;

  const maxPages = Math.min(renderedPages.length, 6);
  reportProgress(`Đang chạy OCR trình duyệt (Tesseract Tiếng Việt) cho ${maxPages} trang "${fileName}"...`);
  const worker = await Tesseract.createWorker(['vie', 'eng'], 1);
  try {
    const texts = [];
    for (let i = 0; i < maxPages; i++) {
      reportProgress(`OCR trang ${i + 1}/${maxPages} của "${fileName}"...`);
      const { data } = await worker.recognize(renderedPages[i].ocrCanvas);
      if (data?.text) texts.push(data.text);
    }
    const mergedText = texts.join('\n');
    const fileDetection = detectMajorAndFacultyFromSyllabusText(mergedText, majors);
    const courses = parseCloSyllabusTextLocal(mergedText, { defaultMajorId, majors, fileDetection, preferDetectedMajor, fileName, existingCourses });
    if (courses.length === 0) return null;
    return {
      courses,
      fileDetection,
      method: `OCR Trình duyệt Tesseract (${maxPages} trang)`
    };
  } finally {
    try { await worker.terminate(); } catch {}
  }
}

/**
 * Hàm chính trích xuất Học phần & toàn bộ CLO từ 1 file Đề cương PDF hoặc Word (.docx, .doc)
 */
export async function extractCoursesAndClosFromPdf(
  file,
  { defaultMajorId = 'AUTO', majorName = '', majors = [], preferDetectedMajor = true, existingCourses = [], config = {}, onProgress = null } = {}
) {
  const reportProgress = (msg) => {
    if (typeof onProgress === 'function') {
      try { onProgress(msg); } catch {}
    }
  };

  const fileName = String(file?.name || 'DeCuong_CLO.pdf');
  const lowerName = fileName.toLowerCase();
  const mime = String(file?.type || '').toLowerCase();
  const isPdf = lowerName.endsWith('.pdf') || mime === 'application/pdf';
  const isDocx = lowerName.endsWith('.docx') || mime.includes('wordprocessingml');
  const isDoc = (lowerName.endsWith('.doc') && !isDocx) || mime === 'application/msword';

  if (!isPdf && !isDocx && !isDoc) {
    return { ok: false, error: `Tệp "${fileName}" không được hỗ trợ. Vui lòng chọn file PDF (.pdf) hoặc Word (.docx, .doc).` };
  }

  let arrayBuffer;
  try {
    arrayBuffer = await file.arrayBuffer();
  } catch {
    return { ok: false, error: `Không thể đọc nội dung tệp "${fileName}".` };
  }

  // === NHÁNH WORD (.docx / .doc) ===
  if (isDocx || isDoc) {
    const bytes = new Uint8Array(arrayBuffer);
    const isZipHeader = bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4B; // PK..
    let wordText = '';
    let sourceLabel = isDocx ? 'Word (.docx)' : 'Word (.doc)';

    if (isDocx || isZipHeader) {
      reportProgress(`Đang giải nén & đọc bảng/nội dung Word (.docx) "${fileName}"...`);
      wordText = await extractTextFromDocxBuffer(arrayBuffer);
      sourceLabel = 'Word (.docx)';
    } else {
      reportProgress(`Đang trích xuất văn bản từ file Word (.doc) "${fileName}"...`);
      wordText = extractTextFromLegacyDocBuffer(arrayBuffer);
      sourceLabel = 'Word (.doc)';
    }

    if (!wordText || wordText.length < 30) {
      return {
        ok: false,
        error: isDoc && !isZipHeader
          ? `Không đọc được văn bản trong file Word cũ "${fileName}" (có thể là định dạng nhị phân mã hóa). Hãy mở bằng Microsoft Word → Lưu dưới dạng .docx hoặc .pdf rồi tải lại.`
          : `Không tìm thấy nội dung văn bản hợp lệ trong file Word "${fileName}".`
      };
    }

    const fileDetection = detectMajorAndFacultyFromSyllabusText(wordText, majors);
    const gemRes = await tryGeminiExtractCloFromText(wordText, {
      fileName,
      majorName,
      defaultMajorId,
      majors,
      fileDetection,
      preferDetectedMajor,
      existingCourses,
      config,
      reportProgress,
      sourceLabel
    });
    if (gemRes && gemRes.courses.length > 0) {
      return {
        ok: true,
        fileName,
        pageCount: 1,
        method: gemRes.method,
        fileDetection,
        detectedMajorId: gemRes.courses[0]?.majorDetection?.majorId || fileDetection.majorId || null,
        courses: gemRes.courses
      };
    }

    reportProgress(`Đang phân tích cấu trúc CLO cục bộ cho "${fileName}"...`);
    const localCourses = parseCloSyllabusTextLocal(wordText, {
      defaultMajorId,
      majors,
      fileDetection,
      preferDetectedMajor,
      fileName,
      existingCourses
    });
    if (localCourses.length > 0) {
      return {
        ok: true,
        fileName,
        pageCount: 1,
        method: `Phân tích ${sourceLabel} cục bộ`,
        fileDetection,
        detectedMajorId: localCourses[0]?.majorDetection?.majorId || fileDetection.majorId || null,
        courses: localCourses
      };
    }

    return {
      ok: false,
      error: `Đã đọc file Word "${fileName}" nhưng không tìm thấy danh sách Chuẩn đầu ra (CLO1, CLO2...) hợp lệ.`
    };
  }

  // === NHÁNH PDF (.pdf) ===
  const headStr = String.fromCharCode(...new Uint8Array(arrayBuffer.slice(0, 8)));
  if (!headStr.startsWith('%PDF-')) {
    return { ok: false, error: `Tệp "${fileName}" không đúng định dạng PDF hợp lệ (thiếu %PDF-).` };
  }

  let extractedText = '';
  let pageCount = 0;
  let pdfDoc = null;

  // Tầng 1: PDF.js text layer
  const pdfjs = await ensurePdfJs();
  if (pdfjs) {
    try {
      reportProgress(`Đang đọc lớp văn bản PDF "${fileName}"...`);
      pdfDoc = await pdfjs.getDocument({ data: arrayBuffer.slice(0) }).promise;
      pageCount = pdfDoc.numPages;
      extractedText = await extractTextViaPdfJs(pdfDoc);
    } catch (e) {
      console.warn('PDF.js CLO read warning:', e);
    }
  }

  // Tầng 2: FlateDecode stream fallback
  if (!extractedText || extractedText.length < 30) {
    try {
      const raw = await extractRawTextFromPdfBuffer(arrayBuffer);
      if (raw.text && raw.text.length > extractedText.length) {
        extractedText = raw.text;
        if (!pageCount) pageCount = raw.pageCount || 1;
      }
    } catch {}
  }

  // Nhánh PDF văn bản: Ưu tiên Google Gemini (đọc chuẩn mọi mẫu đề cương VLU) -> dự phòng Local Parser
  if (extractedText && extractedText.length >= 30) {
    const fileDetection = detectMajorAndFacultyFromSyllabusText(extractedText, majors);
    const gemRes = await tryGeminiExtractCloFromText(extractedText, {
      fileName,
      majorName,
      defaultMajorId,
      majors,
      fileDetection,
      preferDetectedMajor,
      existingCourses,
      config,
      reportProgress,
      sourceLabel: 'PDF.js'
    });
    if (gemRes && gemRes.courses.length > 0) {
      return {
        ok: true,
        fileName,
        pageCount: pageCount || 1,
        method: gemRes.method,
        fileDetection,
        detectedMajorId: gemRes.courses[0]?.majorDetection?.majorId || fileDetection.majorId || null,
        courses: gemRes.courses
      };
    }

    reportProgress(`Đang phân tích cấu trúc CLO cục bộ cho "${fileName}"...`);
    const localCourses = parseCloSyllabusTextLocal(extractedText, {
      defaultMajorId,
      majors,
      fileDetection,
      preferDetectedMajor,
      fileName,
      existingCourses
    });
    if (localCourses.length > 0) {
      return {
        ok: true,
        fileName,
        pageCount: pageCount || 1,
        method: `Phân tích PDF cục bộ (${pageCount || 1} trang)`,
        fileDetection,
        detectedMajorId: localCourses[0]?.majorDetection?.majorId || fileDetection.majorId || null,
        courses: localCourses
      };
    }
  }

  // Nhánh PDF ảnh / scan: Dựng ảnh -> Tầng 3 Gemini Vision -> Tầng 4 Tesseract WASM
  if (!pdfDoc && pdfjs) {
    try {
      pdfDoc = await pdfjs.getDocument({ data: arrayBuffer.slice(0) }).promise;
      pageCount = pdfDoc.numPages;
    } catch {}
  }

  if (pdfDoc) {
    const renderedPages = await renderPdfPagesToImages(pdfDoc, reportProgress);
    if (renderedPages.length > 0) {
      const visionRes = await tryGeminiVisionCloPdf(renderedPages, {
        fileName,
        majorName,
        defaultMajorId,
        majors,
        preferDetectedMajor,
        existingCourses,
        config,
        reportProgress
      });
      if (visionRes && visionRes.courses.length > 0) {
        return {
          ok: true,
          fileName,
          pageCount: renderedPages.length,
          method: visionRes.method,
          detectedMajorId: visionRes.courses[0]?.majorDetection?.majorId || null,
          courses: visionRes.courses
        };
      }

      const ocrRes = await tryLocalTesseractCloPdf(renderedPages, {
        defaultMajorId,
        majors,
        preferDetectedMajor,
        fileName,
        existingCourses,
        reportProgress
      });
      if (ocrRes && ocrRes.courses.length > 0) {
        return {
          ok: true,
          fileName,
          pageCount: renderedPages.length,
          method: ocrRes.method,
          fileDetection: ocrRes.fileDetection,
          detectedMajorId: ocrRes.courses[0]?.majorDetection?.majorId || ocrRes.fileDetection?.majorId || null,
          courses: ocrRes.courses
        };
      }
    }
  }

  return {
    ok: false,
    error: `Không tìm thấy danh sách Chuẩn đầu ra (CLO) hợp lệ trong "${fileName}". Hãy kiểm tra tệp có phần Chuẩn đầu ra học phần (CLO1, CLO2...) rõ nét hay không.`
  };
}

/**
 * Tạo file PDF Đề cương CLO mẫu chuẩn PDF 1.4 để Quản trị viên kiểm thử nhanh tính năng nhập CLO từ PDF
 */
export function generateSampleCloPdf() {
  const escapePdf = (s) => String(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  const ops = [];
  const addLine = (x, y, size, text, bold = false) => {
    ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${x} ${y} Td (${escapePdf(text)}) Tj ET`);
  };

  addLine(45, 795, 13, 'TRUONG DAI HOC VAN LANG - KHOA CONG NGHE THONG TIN', true);
  addLine(45, 774, 11.5, 'DE CUONG CHI TIET HOC PHAN (MAU KIEM THU NHAP CLO PDF)', true);
  ops.push('0.8 w 45 762 m 550 762 l S');

  addLine(45, 742, 10, 'Ma hoc phan: 71ISDT41803', true);
  addLine(45, 725, 10, 'Ten hoc phan: Tri tue Kinh doanh va Truc quan hoa Du lieu (BI)', true);
  addLine(45, 708, 10, 'So tin chi: 3 | Khoi kien thuc: Chuyen nganh', false);
  addLine(45, 691, 10, '1.7. Don vi phu trach:', true);
  addLine(55, 675, 9.5, 'a) Khoa va Bo mon phu trach bien soan: Cong nghe Thong tin, He thong Thong tin', false);
  addLine(55, 659, 9.5, 'b) Hoc phan giang day cho nganh: He thong Thong tin', false);

  ops.push('0.6 w 45 645 m 550 645 l S');
  addLine(45, 628, 11, '2. CHUAN DAU RA HOC PHAN (COURSE LEARNING OUTCOMES - CLO)', true);

  const sampleClos = [
    ['CLO1', 'Hieu', 'Trinh bay kien truc kho du lieu (Data Warehouse), mo hinh luoc do sao (Star Schema) va vai tro cua BI trong ra quyet dinh doanh nghiep.'],
    ['CLO2', 'Van dung', 'Xay dung quy trinh ETL thu thap, lam sach va tich hop du lieu tu nhieu nguon bang SQL va Python de phuc vu phan tich.'],
    ['CLO3', 'Phan tich', 'Phan tich chi so KPI nghiep vu va thiet ke Dashboard tuong tac tren Power BI/Tableau de phat hien xu huong kinh doanh.'],
    ['CLO4', 'Danh gia', 'Danh gia chat luong du lieu, tinh bao mat va de xuat giai phap toi uu hoa he thong bao cao BI cho bai toan thuc te.']
  ];

  let y = 602;
  for (const [id, bloom, desc] of sampleClos) {
    addLine(45, y, 9.5, `${id} [Bloom: ${bloom}]:`, true);
    y -= 16;
    // Tự xuống dòng mỗi ~78 ký tự để hiển thị đẹp trên khổ A4
    const words = desc.split(' ');
    let buf = '';
    for (const w of words) {
      if ((buf + ' ' + w).trim().length > 78) {
        addLine(58, y, 9.2, buf.trim(), false);
        y -= 15;
        buf = w;
      } else {
        buf = (buf + ' ' + w).trim();
      }
    }
    if (buf.trim()) {
      addLine(58, y, 9.2, buf.trim(), false);
      y -= 24;
    }
  }

  ops.push(`0.6 w 45 ${y + 6} m 550 ${y + 6} l S`);
  addLine(45, y - 14, 8.8, 'File mau phuc vu kiem thu tinh nang Nhap CLO tu PDF - He thong Nang Luc Nghe VLU.', false);

  const streamContent = ops.join('\n') + '\n';
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}endstream\nendobj\n`
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return {
    blob: new Blob([pdf], { type: 'application/pdf' }),
    fileName: 'VLU_DeCuong_CLO_Mau_71ISDT41803.pdf'
  };
}
