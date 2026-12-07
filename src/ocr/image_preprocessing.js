// Tầng Thị giác Máy tính & Tiền xử lý Ảnh Hình thái học (Computer Vision & 2-Pass Morphological Line Removal)
// Sử dụng HTML5 Canvas 2D + PDF.js Rasterizer để dựng ảnh trang PDF độ phân giải cao và xóa sạch đường kẻ ô bảng.

export async function loadExternalScript(src) {
  if (typeof document === 'undefined') return false;
  const existing = [...document.scripts].find(s => s.src === src);
  if (existing) return true;
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

export async function ensurePdfJs() {
  if (typeof window === 'undefined') return null;
  if (!window.pdfjsLib) {
    await loadExternalScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');
  }
  if (!window.pdfjsLib) {
    await loadExternalScript('https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.min.js');
  }
  if (window.pdfjsLib && !window.pdfjsLib.GlobalWorkerOptions.workerSrc) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  }
  return window.pdfjsLib || null;
}

/**
 * Dựng từng trang của PDF dạng ảnh ra:
 * 1) Ảnh JPEG chuẩn cho Google Gemini Multimodal Vision
 * 2) Ảnh nhị phân đã xóa sạch đường kẻ khung bảng ngang/dọc cho Tesseract WASM OCR
 */
export async function renderPdfPagesToImages(pdfDoc, reportProgress) {
  const maxPages = Math.min(pdfDoc.numPages, 12);
  const pages = [];

  for (let p = 1; p <= maxPages; p++) {
    reportProgress(`Phát hiện PDF dạng ảnh — đang dựng ảnh sắc nét trang ${p}/${maxPages}...`);
    const page = await pdfDoc.getPage(p);

    const viewport = page.getViewport({ scale: 2.35 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport }).promise;

    const visionScale = 0.78;
    const vCanvas = document.createElement('canvas');
    vCanvas.width = Math.round(canvas.width * visionScale);
    vCanvas.height = Math.round(canvas.height * visionScale);
    const vctx = vCanvas.getContext('2d');
    vctx.fillStyle = '#FFFFFF';
    vctx.fillRect(0, 0, vCanvas.width, vCanvas.height);
    vctx.drawImage(canvas, 0, 0, vCanvas.width, vCanvas.height);
    const jpegDataUrl = vCanvas.toDataURL('image/jpeg', 0.85);

    const ocrCanvas = preprocessAndRemoveTableGridLines(canvas);

    pages.push({
      pageNum: p,
      width: ocrCanvas.width,
      height: ocrCanvas.height,
      jpegBase64: jpegDataUrl.split(',')[1] || '',
      ocrCanvas
    });
  }

  return pages;
}

/**
 * Thuật toán Xử lý Hình thái học 2 chiều (2-Pass Morphological Table Grid Line Removal):
 * - Lọc màu bão hòa (loại bỏ dấu tích xanh / chữ X đỏ ở cột Kết quả)
 * - Xóa các đoạn thẳng đen ngang (>= 9% rộng trang) & dọc (>= 2.8% cao trang) của khung bảng nhưng bảo toàn nét chữ tiếng Việt
 */
export function preprocessAndRemoveTableGridLines(srcCanvas) {
  const W = srcCanvas.width;
  const H = srcCanvas.height;
  const out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  const octx = out.getContext('2d', { willReadFrequently: true });
  octx.drawImage(srcCanvas, 0, 0);

  const imgData = octx.getImageData(0, 0, W, H);
  const d = imgData.data;
  const isDark = new Uint8Array(W * H);

  for (let idx = 0, p = 0; idx < W * H; idx++, p += 4) {
    const r = d[p];
    const g = d[p + 1];
    const b = d[p + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    if (maxC - minC > 50 && maxC > 105) {
      isDark[idx] = 0;
      continue;
    }
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    isDark[idx] = lum < 185 ? 1 : 0;
  }

  const toErase = new Uint8Array(W * H);

  const minHorizRun = Math.max(90, Math.round(W * 0.09));
  for (let y = 2; y < H - 2; y++) {
    const rowOffset = y * W;
    let runStart = -1;
    for (let x = 0; x <= W; x++) {
      const dark = x < W ? isDark[rowOffset + x] : 0;
      if (dark) {
        if (runStart === -1) runStart = x;
      } else if (runStart !== -1) {
        const runLen = x - runStart;
        if (runLen >= minHorizRun) {
          for (let rx = runStart; rx < x; rx++) {
            for (let dy = -2; dy <= 2; dy++) {
              const ny = y + dy;
              if (ny < 4 || ny >= H - 4) continue;
              const hasStrokeAbove = isDark[(ny - 4) * W + rx] || isDark[(ny - 3) * W + rx];
              const hasStrokeBelow = isDark[(ny + 4) * W + rx] || isDark[(ny + 3) * W + rx];
              if (!(hasStrokeAbove && hasStrokeBelow)) {
                toErase[ny * W + rx] = 1;
              }
            }
          }
        }
        runStart = -1;
      }
    }
  }

  const minVertRun = Math.max(48, Math.round(H * 0.028));
  for (let x = 2; x < W - 2; x++) {
    let runStart = -1;
    for (let y = 0; y <= H; y++) {
      const dark = y < H ? isDark[y * W + x] : 0;
      if (dark) {
        if (runStart === -1) runStart = y;
      } else if (runStart !== -1) {
        const runLen = y - runStart;
        if (runLen >= minVertRun) {
          for (let ry = runStart; ry < y; ry++) {
            for (let dx = -2; dx <= 2; dx++) {
              const nx = x + dx;
              if (nx < 4 || nx >= W - 4) continue;
              const hasStrokeLeft = isDark[ry * W + (nx - 4)] || isDark[ry * W + (nx - 3)];
              const hasStrokeRight = isDark[ry * W + (nx + 4)] || isDark[ry * W + (nx + 3)];
              if (!(hasStrokeLeft && hasStrokeRight)) {
                toErase[ry * W + nx] = 1;
              }
            }
          }
        }
        runStart = -1;
      }
    }
  }

  for (let idx = 0, p = 0; idx < W * H; idx++, p += 4) {
    const val = (isDark[idx] && !toErase[idx]) ? 0 : 255;
    d[p] = val;
    d[p + 1] = val;
    d[p + 2] = val;
    d[p + 3] = 255;
  }

  octx.putImageData(imgData, 0, 0);
  return out;
}
