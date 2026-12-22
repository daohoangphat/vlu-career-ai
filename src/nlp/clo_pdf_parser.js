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

/**
 * Tự động nhận diện ngành đào tạo VLU từ văn bản đầu đề cương (theo mã ngành 7 số hoặc tên ngành chính thức)
 */
function detectMajorFromSyllabusText(rawText, majors = []) {
  if (!rawText || !Array.isArray(majors) || majors.length === 0) return null;
  const head = String(rawText).slice(0, 4000);
  // 1. Ưu tiên khớp chính xác mã ngành 7 số (vd: 7480103 -> Kỹ thuật Phần mềm)
  for (const m of majors) {
    if (m.majorCode && new RegExp(`\\b${m.majorCode}\\b`).test(head)) {
      return m.id;
    }
  }
  // 2. Khớp tên ngành sau từ khóa "Ngành" / "Chuyên ngành" (ưu tiên tên dài trước để tránh khớp nhầm)
  const normHead = normalizeViText(head);
  const sortedMajors = [...majors].sort((a, b) => (b.name || '').length - (a.name || '').length);
  for (const m of sortedMajors) {
    const nm = normalizeViText(m.name || '');
    if (nm.length < 5) continue;
    if (new RegExp(`(?:nganh|chuyen nganh|chuong trinh)\\s*[:\\-|]?\\s*${nm}`).test(normHead)) {
      return m.id;
    }
  }
  return null;
}

/**
 * Chuẩn hóa danh sách học phần & CLO trích xuất về cấu trúc chuẩn của VLU CareerAI
 */
export function normalizeExtractedCourses(rawList = [], { defaultMajorId = 'cntt_httt', detectedMajorId = null, preferDetectedMajor = false, fileName = '', existingCourses = [] } = {}) {
  const existingByCode = Object.fromEntries((existingCourses || []).map(c => [String(c.code || '').toUpperCase(), c]));
  const mergedByCode = new Map();
  const baseFileName = String(fileName || '').replace(/\.(?:pdf|docx|doc)$/i, '').replace(/[_-]+/g, ' ').trim();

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
    const group = String(item.group || existing?.group || (defaultMajorId === 'ALL' ? 'Bắt buộc toàn trường' : 'Chuyên ngành')).trim();
    const majorId = preferDetectedMajor
      ? (detectedMajorId || existing?.majorId || defaultMajorId || 'cntt_httt')
      : (defaultMajorId || existing?.majorId || 'cntt_httt');

    if (!mergedByCode.has(code)) {
      mergedByCode.set(code, {
        code,
        name,
        credits,
        group,
        majorId,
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
export function parseCloSyllabusTextLocal(rawText, { defaultMajorId = 'cntt_httt', detectedMajorId = null, preferDetectedMajor = false, fileName = '', existingCourses = [] } = {}) {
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

  return normalizeExtractedCourses(detectedCourses, { defaultMajorId, detectedMajorId, preferDetectedMajor, fileName, existingCourses });
}

/**
 * Dùng Google Gemini đọc văn bản đề cương PDF và bóc tách JSON cấu trúc Học phần & CLO
 */
async function tryGeminiExtractCloFromText(rawText, { fileName, majorName, defaultMajorId, detectedMajorId = null, preferDetectedMajor = false, existingCourses, config, reportProgress, sourceLabel = 'PDF.js' }) {
  if (!hasLiveAIConfigured(config)) return null;
  reportProgress(`Google Gemini đang phân tích cấu trúc học phần & CLO trong "${fileName}"...`);

  // Cắt lát thông minh nếu đề cương quá dài (> 24.000 ký tự): giữ 5.500 ký tự đầu (thông tin HP) + 18.500 ký tự quanh mục Chuẩn đầu ra / CLO
  let workingText = String(rawText || '').trim();
  if (workingText.length > 24000) {
    const cloIdx = workingText.search(/chuẩn\s*đầu\s*ra\s*(?:của\s*)?học\s*phần|course\s*learning\s*outcomes|\bCLO\s*1\b|\bCĐR\s*1\b/i);
    const head = workingText.slice(0, 5500);
    const focus = cloIdx > 4500
      ? workingText.slice(Math.max(5500, cloIdx - 800), cloIdx + 18500)
      : workingText.slice(5500, 24000);
    workingText = `${head}\n\n[...]\n\n${focus}`;
  }

  const prompt = buildCloPdfExtractionPrompt(workingText, fileName, majorName);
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

  const normalized = normalizeExtractedCourses(parsed, { defaultMajorId, detectedMajorId, preferDetectedMajor, fileName, existingCourses });
  if (normalized.length === 0) return null;

  return {
    courses: normalized,
    method: `Google Gemini + ${sourceLabel}`
  };
}

/**
 * Dùng Google Gemini Multimodal Vision đọc PDF đề cương dạng ảnh/scan song song từng trang
 */
async function tryGeminiVisionCloPdf(renderedPages, { fileName, majorName, defaultMajorId, existingCourses, config, reportProgress }) {
  if (!hasLiveAIConfigured(config) || !renderedPages.length) return null;
  const prompt = buildVisionCloPdfPrompt(fileName, majorName);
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

  const normalized = normalizeExtractedCourses(combined, { defaultMajorId, fileName, existingCourses });
  if (normalized.length === 0) return null;

  return {
    courses: normalized,
    method: `Google Gemini Vision (${maxVisionPages} trang ảnh)`
  };
}

/**
 * Dự phòng cuối cùng: OCR cục bộ Tesseract.js WASM (vie+eng) cho PDF scan khi không có Gemini
 */
async function tryLocalTesseractCloPdf(renderedPages, { defaultMajorId, fileName, existingCourses, reportProgress }) {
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
    const courses = parseCloSyllabusTextLocal(mergedText, { defaultMajorId, fileName, existingCourses });
    if (courses.length === 0) return null;
    return {
      courses,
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
  { defaultMajorId = 'cntt_httt', majorName = '', majors = [], preferDetectedMajor = false, existingCourses = [], config = {}, onProgress = null } = {}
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

    const detectedMajorId = detectMajorFromSyllabusText(wordText, majors);
    const gemRes = await tryGeminiExtractCloFromText(wordText, {
      fileName,
      majorName,
      defaultMajorId,
      detectedMajorId,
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
        detectedMajorId,
        courses: gemRes.courses
      };
    }

    reportProgress(`Đang phân tích cấu trúc CLO cục bộ cho "${fileName}"...`);
    const localCourses = parseCloSyllabusTextLocal(wordText, {
      defaultMajorId,
      detectedMajorId,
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
        detectedMajorId,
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
    const detectedMajorId = detectMajorFromSyllabusText(extractedText, majors);
    const gemRes = await tryGeminiExtractCloFromText(extractedText, {
      fileName,
      majorName,
      defaultMajorId,
      detectedMajorId,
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
        detectedMajorId,
        courses: gemRes.courses
      };
    }

    reportProgress(`Đang phân tích cấu trúc CLO cục bộ cho "${fileName}"...`);
    const localCourses = parseCloSyllabusTextLocal(extractedText, {
      defaultMajorId,
      detectedMajorId,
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
        detectedMajorId,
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
          courses: visionRes.courses
        };
      }

      const ocrRes = await tryLocalTesseractCloPdf(renderedPages, {
        defaultMajorId,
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
  addLine(45, 708, 10, 'So tin chi: 3', false);
  addLine(45, 691, 10, 'Khoi kien thuc: Chuyen nganh He thong Thong tin', false);

  ops.push('0.6 w 45 676 m 550 676 l S');
  addLine(45, 658, 11, 'CHUAN DAU RA HOC PHAN (COURSE LEARNING OUTCOMES - CLO)', true);

  const sampleClos = [
    ['CLO1', 'Hieu', 'Trinh bay kien truc kho du lieu (Data Warehouse), mo hinh luoc do sao (Star Schema) va vai tro cua BI trong ra quyet dinh doanh nghiep.'],
    ['CLO2', 'Van dung', 'Xay dung quy trinh ETL thu thap, lam sach va tich hop du lieu tu nhieu nguon bang SQL va Python de phuc vu phan tich.'],
    ['CLO3', 'Phan tich', 'Phan tich chi so KPI nghiep vu va thiet ke Dashboard tuong tac tren Power BI/Tableau de phat hien xu huong kinh doanh.'],
    ['CLO4', 'Danh gia', 'Danh gia chat luong du lieu, tinh bao mat va de xuat giai phap toi uu hoa he thong bao cao BI cho bai toan thuc te.']
  ];

  let y = 632;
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
