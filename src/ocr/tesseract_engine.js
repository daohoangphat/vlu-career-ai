// Tầng Nhận diện Ký tự Quang học WebAssembly (Tesseract.js v5 vie+eng + Spatial X-Y Table Reconstructor)
// Đọc bảng điểm PDF dạng ảnh trực tiếp trên trình duyệt và khôi phục cấu trúc hàng nhiều dòng theo tọa độ bbox.

import { loadExternalScript } from './image_preprocessing.js';
import {
  normalizeViText,
  healVluCourseCode,
  snapToKnownVluCode,
  isLikelyUniversityCourseCode,
  parseTranscriptTextFromPDF,
  mergeExtractedCourseLists
} from '../nlp/transcript_parser.js';

let cachedTesseractWorker = null;

export async function ensureTesseract() {
  if (typeof window === 'undefined') return null;
  if (!window.Tesseract) {
    await loadExternalScript('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js');
  }
  if (!window.Tesseract) {
    await loadExternalScript('https://unpkg.com/tesseract.js@5/dist/tesseract.min.js');
  }
  return window.Tesseract || null;
}

export async function extractViaLocalTesseractOCR(renderedPages, courses, reportProgress) {
  const Tesseract = await ensureTesseract();
  if (!Tesseract) return null;

  let currentPageIdx = 1;
  const totalPages = renderedPages.length;

  try {
    if (!cachedTesseractWorker) {
      reportProgress('Đang khởi tạo bộ đọc ảnh OCR Tiếng Việt trên trình duyệt...');
      cachedTesseractWorker = await Tesseract.createWorker(['vie', 'eng'], 1, {
        logger: (m) => {
          if (m.status === 'recognizing text' && typeof m.progress === 'number') {
            const pct = Math.round(m.progress * 100);
            reportProgress(`Đang nhận diện toàn bộ môn học trang ${currentPageIdx}/${totalPages} (${pct}%)...`);
          }
        }
      });
      await cachedTesseractWorker.setParameters({
        tessedit_pageseg_mode: '6',
        preserve_interword_spaces: '1'
      });
    }

    const spatialLinesAllPages = [];
    const rawLinesAllPages = [];

    for (let i = 0; i < renderedPages.length; i++) {
      currentPageIdx = i + 1;
      const p = renderedPages[i];
      reportProgress(`Đang nhận diện toàn bộ môn học trang ${currentPageIdx}/${totalPages}...`);

      const { data } = await cachedTesseractWorker.recognize(p.ocrCanvas);
      const spatialLines = reconstructVluTableRowsFromWords(data, p.width, courses);
      spatialLinesAllPages.push(...spatialLines);

      if (data?.text) {
        rawLinesAllPages.push(data.text);
      }
    }

    const parsedSpatial = parseTranscriptTextFromPDF(spatialLinesAllPages.join('\n'), courses);
    const parsedRaw = parseTranscriptTextFromPDF(rawLinesAllPages.join('\n'), courses);
    const mergedRows = mergeExtractedCourseLists(parsedSpatial.rows, parsedRaw.rows);

    return {
      rows: mergedRows,
      charCount: spatialLinesAllPages.join('\n').length + rawLinesAllPages.join('\n').length,
      piiStrippedCount: Math.max(parsedSpatial.piiStrippedCount, parsedRaw.piiStrippedCount),
      warnings: parsedSpatial.warnings.length >= parsedRaw.warnings.length ? parsedSpatial.warnings : parsedRaw.warnings
    };
  } catch (e) {
    console.error('Local Tesseract OCR failed:', e);
    return null;
  }
}

/**
 * Thuật toán khôi phục từng hàng bảng điểm Cổng đào tạo VLU dựa trên mỏ neo tọa độ (X, Y) của từ nhận diện
 */
export function reconstructVluTableRowsFromWords(ocrData, pageWidth, courses = []) {
  const words = (ocrData?.words || [])
    .map(w => {
      const text = String(w.text || '').replace(/[|¦│┃—_]/g, ' ').trim();
      if (!text) return null;
      const b = w.bbox || {};
      const x0 = Number(b.x0) || 0;
      const x1 = Number(b.x1) || x0;
      const y0 = Number(b.y0) || 0;
      const y1 = Number(b.y1) || y0;
      return {
        text,
        x0,
        x1,
        y0,
        y1,
        cy: (y0 + y1) / 2,
        h: Math.max(8, y1 - y0)
      };
    })
    .filter(Boolean);

  if (words.length === 0) {
    return String(ocrData?.text || '').split(/\r?\n/);
  }

  const anchors = [];
  for (const w of words) {
    if (w.x0 > pageWidth * 0.36) continue;
    const healed = healVluCourseCode(w.text);
    const snapped = snapToKnownVluCode(healed, '', courses);
    if (isLikelyUniversityCourseCode(snapped)) {
      anchors.push({ word: w, code: snapped, cy: w.cy, h: w.h });
    }
  }

  anchors.sort((a, b) => a.cy - b.cy);

  const uniqueAnchors = [];
  for (const a of anchors) {
    if (!uniqueAnchors.some(u => Math.abs(u.cy - a.cy) <= Math.max(12, a.h * 0.8))) {
      uniqueAnchors.push(a);
    }
  }

  if (uniqueAnchors.length === 0) {
    const buckets = [];
    for (const w of words) {
      let b = buckets.find(row => Math.abs(row.cy - w.cy) <= Math.max(12, w.h * 0.55));
      if (!b) {
        b = { cy: w.cy, items: [] };
        buckets.push(b);
      }
      b.items.push(w);
    }
    buckets.sort((a, b) => a.cy - b.cy);
    return buckets.map(b => {
      b.items.sort((x, y) => x.x0 - y.x0);
      return b.items.map(i => i.text).join('  ');
    });
  }

  const assembledRows = [];
  const nameZoneRightX = pageWidth * 0.535;

  for (let i = 0; i < uniqueAnchors.length; i++) {
    const cur = uniqueAnchors[i];
    const prev = uniqueAnchors[i - 1];
    const next = uniqueAnchors[i + 1];

    const maxHalfSpan = Math.max(32, cur.h * 2.05);
    const topBound = prev ? Math.max(cur.cy - maxHalfSpan, (prev.cy + cur.cy) / 2 + 2) : cur.cy - maxHalfSpan;
    const botBound = next ? Math.min(cur.cy + maxHalfSpan, (cur.cy + next.cy) / 2 - 2) : cur.cy + maxHalfSpan;

    const rowWords = words.filter(w => w.cy >= topBound && w.cy <= botBound);
    const nameWords = rowWords.filter(w =>
      w !== cur.word &&
      w.x0 >= cur.word.x1 - 8 &&
      w.x0 < nameZoneRightX
    );

    const nameSubLines = [];
    for (const nw of nameWords) {
      let sl = nameSubLines.find(s => Math.abs(s.cy - nw.cy) <= Math.max(10, cur.h * 0.52));
      if (!sl) {
        sl = { cy: nw.cy, items: [] };
        nameSubLines.push(sl);
      }
      sl.items.push(nw);
    }
    nameSubLines.sort((a, b) => a.cy - b.cy);

    const validNameParts = [];
    for (const sl of nameSubLines) {
      sl.items.sort((a, b) => a.x0 - b.x0);
      const lineStr = sl.items.map(x => x.text).join(' ');
      const normSub = normalizeViText(lineStr);
      if (/(nam hoc|hoc ky|so tin chi|diem tb|xep loai|diem ren luyen|tong so|diem bao luu|stt\s+ma)/i.test(normSub)) {
        continue;
      }
      validNameParts.push(lineStr);
    }

    const joinedName = validNameParts.join(' ');
    const finalCode = snapToKnownVluCode(cur.code, joinedName, courses);

    const rightCells = words
      .filter(w => w.x0 >= nameZoneRightX && Math.abs(w.cy - cur.cy) <= Math.max(20, cur.h * 1.25))
      .sort((a, b) => a.x0 - b.x0)
      .map(w => w.text);

    assembledRows.push(`${finalCode}  ${joinedName}  ${rightCells.join('  ')}`);
  }

  return assembledRows;
}
