// Bộ Điều phối Đường ống Đọc Bảng điểm PDF 4 Tầng (Document Ingestion Pipeline Orchestrator):
// Phối hợp các mô-đun công nghệ đã được tách độc lập:
// - ../ocr/image_preprocessing.js : PDF.js Rasterizer & Xử lý hình thái học xóa đường kẻ khung bảng (Computer Vision)
// - ../ocr/pdf_stream_reader.js   : PDF.js Text Layer, Bộ giải nén nhị phân FlateDecode & Khởi tạo PDF 1.4
// - ../ocr/gemini_vision_ocr.js   : Google Gemini Multimodal Vision OCR song song từng trang
// - ../ocr/tesseract_engine.js    : Tesseract.js WebAssembly OCR Tiếng Việt & Khôi phục bảng tọa độ X-Y
// - ../nlp/transcript_parser.js   : Ẩn danh PII, Khớp mờ Levenshtein & Phân tích cấu trúc học vụ VLU

import { ensurePdfJs, renderPdfPagesToImages } from '../ocr/image_preprocessing.js';
import { extractTextViaPdfJs, extractRawTextFromPdfBuffer, generateSampleTranscriptPDF } from '../ocr/pdf_stream_reader.js';
import { tryGeminiVisionOCR } from '../ocr/gemini_vision_ocr.js';
import { extractViaLocalTesseractOCR } from '../ocr/tesseract_engine.js';
import {
  isConditionalVluCourse,
  healVluCourseCode,
  parseTranscriptTextFromPDF,
  mergeExtractedCourseLists
} from '../nlp/transcript_parser.js';
import { VLU_COURSE_CODE_ALIASES } from '../data/vlu_transcript_dict.js';

export {
  VLU_COURSE_CODE_ALIASES,
  isConditionalVluCourse,
  healVluCourseCode,
  parseTranscriptTextFromPDF,
  generateSampleTranscriptPDF
};

export async function extractTranscriptFromPDF(file, courses, config, onProgress = null) {
  const reportProgress = (msg) => {
    if (typeof onProgress === 'function') {
      try { onProgress(msg); } catch {}
    }
  };

  const fileName = String(file?.name || '');
  const isPdf = fileName.toLowerCase().endsWith('.pdf') || file?.type === 'application/pdf';
  if (!isPdf) {
    return {
      ok: false,
      error: 'Hệ thống chỉ chấp nhận file bảng điểm định dạng PDF (.pdf). Vui lòng tải lên đúng file PDF!'
    };
  }

  reportProgress('Đang kiểm tra cấu trúc file PDF...');
  let arrayBuffer;
  try {
    arrayBuffer = await file.arrayBuffer();
  } catch {
    return { ok: false, error: 'Không thể đọc dữ liệu file PDF từ thiết bị của bạn.' };
  }

  const headBytes = new Uint8Array(arrayBuffer.slice(0, 8));
  const headStr = String.fromCharCode(...headBytes);
  if (!headStr.startsWith('%PDF-')) {
    return {
      ok: false,
      error: 'Tệp tải lên không phải cấu trúc PDF hợp lệ (thiếu header %PDF-). Vui lòng xuất lại file PDF chuẩn.'
    };
  }

  let extractedText = '';
  let pageCount = 0;
  let method = '';
  let pdfDoc = null;

  // Tầng 1: Đọc lớp văn bản Unicode trực tiếp bằng PDF.js
  const pdfjs = await ensurePdfJs();
  if (pdfjs) {
    try {
      reportProgress('Đang kiểm tra lớp văn bản trong PDF...');
      pdfDoc = await pdfjs.getDocument({ data: arrayBuffer.slice(0) }).promise;
      pageCount = pdfDoc.numPages;
      extractedText = await extractTextViaPdfJs(pdfDoc);
      method = `Trích xuất văn bản PDF trực tiếp (PDF.js · ${pageCount} trang)`;
    } catch (e) {
      console.warn('PDF.js text extraction warning:', e);
    }
  }

  // Tầng 2: Giải nén luồng nhị phân FlateDecode thuần JS ngoại tuyến
  if (!extractedText) {
    try {
      const fallback = await extractRawTextFromPdfBuffer(arrayBuffer);
      extractedText = fallback.text;
      if (!pageCount) pageCount = fallback.pageCount || 1;
      method = `Trích xuất PDF cục bộ ngoại tuyến (${pageCount} trang)`;
    } catch (e) {
      console.warn('Offline PDF stream parser warning:', e);
    }
  }

  if (extractedText && extractedText.length >= 20) {
    const parsed = parseTranscriptTextFromPDF(extractedText, courses);
    if (parsed.rows.length > 0) {
      return {
        ok: true,
        method,
        pageCount,
        extractedCharCount: extractedText.length,
        piiStrippedCount: parsed.piiStrippedCount,
        rows: parsed.rows,
        warnings: parsed.warnings
      };
    }
  }

  // Phát hiện PDF dạng ảnh -> Chuyển qua đường ống Thị giác máy tính & OCR
  if (!pdfDoc && pdfjs) {
    try {
      pdfDoc = await pdfjs.getDocument({ data: arrayBuffer.slice(0) }).promise;
      pageCount = pdfDoc.numPages;
    } catch (e) {
      console.warn('Could not open PDF for image rendering:', e);
    }
  }

  if (pdfDoc) {
    const renderedPages = await renderPdfPagesToImages(pdfDoc, reportProgress);

    if (renderedPages.length > 0) {
      // Tầng 3: Google Gemini Multimodal Vision OCR theo từng trang song song
      let geminiResult = null;
      if (config?.aiProvider !== 'local' && config?.geminiApiKey?.trim()) {
        geminiResult = await tryGeminiVisionOCR(renderedPages, courses, config, reportProgress);
        if (geminiResult && geminiResult.rows.length >= Math.max(4, renderedPages.length * 3)) {
          return {
            ok: true,
            method: `${geminiResult.provider} (${renderedPages.length} trang PDF ảnh)`,
            pageCount: renderedPages.length,
            extractedCharCount: geminiResult.charCount,
            piiStrippedCount: 1,
            rows: geminiResult.rows,
            warnings: geminiResult.warnings
          };
        }
      }

      // Tầng 4: Tesseract.js WebAssembly OCR Tiếng Việt trên trình duyệt (đã xóa đường kẻ ô bảng)
      const localOcrResult = await extractViaLocalTesseractOCR(renderedPages, courses, reportProgress);

      if (geminiResult && localOcrResult) {
        const merged = mergeExtractedCourseLists(geminiResult.rows, localOcrResult.rows);
        if (merged.length > 0) {
          return {
            ok: true,
            method: `${geminiResult.provider} + OCR Trình duyệt (${renderedPages.length} trang)`,
            pageCount: renderedPages.length,
            extractedCharCount: geminiResult.charCount + localOcrResult.charCount,
            piiStrippedCount: Math.max(1, localOcrResult.piiStrippedCount),
            rows: merged,
            warnings: geminiResult.warnings.length ? geminiResult.warnings : localOcrResult.warnings
          };
        }
      }

      if (geminiResult && geminiResult.rows.length > 0) {
        return {
          ok: true,
          method: `${geminiResult.provider} (${renderedPages.length} trang PDF ảnh)`,
          pageCount: renderedPages.length,
          extractedCharCount: geminiResult.charCount,
          piiStrippedCount: 1,
          rows: geminiResult.rows,
          warnings: geminiResult.warnings
        };
      }

      if (localOcrResult && localOcrResult.rows.length > 0) {
        return {
          ok: true,
          method: `OCR Bảng điểm Ảnh trên trình duyệt (${renderedPages.length} trang)`,
          pageCount: renderedPages.length,
          extractedCharCount: localOcrResult.charCount,
          piiStrippedCount: localOcrResult.piiStrippedCount,
          rows: localOcrResult.rows,
          warnings: localOcrResult.warnings
        };
      }
    }
  }

  return {
    ok: false,
    error: 'Không tìm thấy dữ liệu bảng điểm học phần hợp lệ trong file PDF này. Hãy kiểm tra file PDF có rõ nét và chứa cột Mã môn học / Tên môn học / Điểm (Hệ 10) hay không.'
  };
}
