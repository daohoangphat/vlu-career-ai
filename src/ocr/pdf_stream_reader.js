// Tầng Đọc Luồng Nhị phân PDF & Khởi tạo Tài liệu PDF 1.4 Chuẩn (PDF.js Text Layer + FlateDecode DecompressionStream + PDF 1.4 Generator)

import { SAMPLE_TRANSCRIPT_PROFILES } from '../data/vlu_transcript_dict.js';
import { normalizeViText } from '../nlp/transcript_parser.js';

/**
 * Đọc lớp văn bản Unicode trực tiếp từ đối tượng tài liệu PDF.js (nhóm theo tọa độ Y-X)
 */
export async function extractTextViaPdfJs(pdfDoc) {
  const pageLines = [];
  for (let p = 1; p <= pdfDoc.numPages; p++) {
    const page = await pdfDoc.getPage(p);
    const content = await page.getTextContent();
    const rowsByY = [];
    for (const item of content.items) {
      const str = String(item.str || '').trim();
      if (!str) continue;
      const y = Math.round((item.transform?.[5] || 0) / 3) * 3;
      const x = item.transform?.[4] || 0;
      let bucket = rowsByY.find(b => Math.abs(b.y - y) <= 4);
      if (!bucket) {
        bucket = { y, cells: [] };
        rowsByY.push(bucket);
      }
      bucket.cells.push({ x, str });
    }
    rowsByY.sort((a, b) => b.y - a.y);
    for (const row of rowsByY) {
      row.cells.sort((a, b) => a.x - b.x);
      pageLines.push(row.cells.map(c => c.str).join('  '));
    }
  }
  return pageLines.join('\n').trim();
}

/**
 * Bộ giải nén luồng nhị phân PDF thuần JavaScript ngoại tuyến (FlateDecode + toán tử văn bản BT..ET Tj/TJ)
 */
export async function extractRawTextFromPdfBuffer(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  const latin1 = new TextDecoder('latin1').decode(bytes);
  const pageMatches = latin1.match(/\/Type\s*\/Page\b/g);
  const pageCount = pageMatches ? pageMatches.length : 1;

  const collectedChunks = [];
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match;

  while ((match = streamRegex.exec(latin1)) !== null) {
    const startIdx = match.index;
    const headerSlice = latin1.slice(Math.max(0, startIdx - 220), startIdx);
    const streamBody = match[1];

    let contentStr = streamBody;
    if (/\/FlateDecode\b/.test(headerSlice) && typeof DecompressionStream !== 'undefined') {
      try {
        const rawBytes = new Uint8Array(streamBody.length);
        for (let k = 0; k < streamBody.length; k++) rawBytes[k] = streamBody.charCodeAt(k) & 0xff;
        const ds = new DecompressionStream('deflate');
        const writer = ds.writable.getWriter();
        writer.write(rawBytes);
        writer.close();
        const decompressed = await new Response(ds.readable).arrayBuffer();
        contentStr = new TextDecoder('latin1').decode(new Uint8Array(decompressed));
      } catch {
        continue;
      }
    }

    const lines = extractPdfTextOperators(contentStr);
    if (lines.length > 0) collectedChunks.push(lines.join('\n'));
  }

  return {
    text: collectedChunks.join('\n').trim(),
    pageCount
  };
}

function extractPdfTextOperators(streamStr) {
  const lines = [];
  const btRegex = /BT([\s\S]*?)ET/g;
  let bt;
  while ((bt = btRegex.exec(streamStr)) !== null) {
    const block = bt[1];
    const parts = [];
    const tokenRegex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj|\[([^\]]+)\]\s*TJ/g;
    let t;
    while ((t = tokenRegex.exec(block)) !== null) {
      if (t[1] !== undefined) {
        parts.push(unescapePdfString(t[1]));
      } else if (t[2] !== undefined) {
        const inner = [...t[2].matchAll(/\(([^()\\]*(?:\\.[^()\\]*)*)\)/g)].map(m => unescapePdfString(m[1])).join('');
        if (inner) parts.push(inner);
      }
    }
    const line = parts.join(' ').replace(/\s+/g, ' ').trim();
    if (line) lines.push(line);
  }
  return lines;
}

function unescapePdfString(s) {
  return s
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\');
}

/**
 * Bộ tạo file Bảng điểm PDF thật (PDF 1.4 chuẩn với bảng xref chính xác theo byte)
 */
export function generateSampleTranscriptPDF(profileType = 'cntt_web', student = null) {
  const chosen = SAMPLE_TRANSCRIPT_PROFILES[profileType] || SAMPLE_TRANSCRIPT_PROFILES.cntt_web;
  const studentLine = student
    ? `Ho va ten: ${normalizeViText(student.name).toUpperCase()} | MSSV: ${student.mssv || '2374801040199'} | Lop: ${student.className || 'K29VLU01'}`
    : 'Ho va ten: SINH VIEN MAU VLU | MSSV: 2374801040199 | Lop: K29VLU01';

  const escapePdf = (s) => String(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

  const ops = [];
  const addLine = (x, y, size, text, bold = false) => {
    ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${x} ${y} Td (${escapePdf(text)}) Tj ET`);
  };

  addLine(45, 795, 12.5, chosen.facultyHeader, true);
  addLine(45, 775, 11, chosen.title, true);
  addLine(45, 755, 9.5, studentLine, false);
  addLine(45, 738, 9, `${chosen.majorHeader} - He thong Nang Luc Nghe Da Nganh VLU`, false);

  ops.push('0.8 w 45 724 m 550 724 l S');
  addLine(48, 708, 9.5, 'MA HP', true);
  addLine(145, 708, 9.5, 'TEN HOC PHAN', true);
  addLine(455, 708, 9.5, 'TC', true);
  addLine(495, 708, 9.5, 'DIEM HE 10', true);
  ops.push('0.8 w 45 700 m 550 700 l S');

  let y = 682;
  for (const [code, name, tc, grade] of chosen.rows) {
    const paddedCode = code.padEnd(14, ' ');
    const paddedName = name.padEnd(45, ' ');
    addLine(48, y, 9.5, `${paddedCode} ${paddedName} ${String(tc).padStart(2, ' ')}    ${grade}`, false);
    y -= 22;
  }

  ops.push(`0.6 w 45 ${y + 6} m 550 ${y + 6} l S`);
  addLine(45, y - 14, 9, 'Luu y: He thong se tu dong loc bo dong Ho ten / MSSV (PII) khi trich xuat phan tich AI.', false);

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

  const blob = new Blob([pdf], { type: 'application/pdf' });
  return { blob, fileName: chosen.fileName };
}
