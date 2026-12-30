// Toàn bộ 7 màn hình dành cho vai trò SINH VIÊN — Bố cục Editorial Học thuật Tinh gọn:
// 1. Tổng quan năng lực & Định hướng
// 2. Bảng điểm học tập (PDF) — Hỗ trợ PDF văn bản & PDF ảnh VLU Portal, hiển thị 100% học phần
// 3. Hồ sơ năng lực & Truy vết CLO
// 4. Gợi ý việc làm & Đối chiếu JD trực tiếp (Danh sách + Chi tiết 3 tầng căn cứ XAI)
// 5. Lộ trình học tập cá nhân hóa
// 6. Cố vấn AI (Chatbot RAG — sử dụng Google Gemini do Admin cấu hình tập trung)
// 7. Tài khoản sinh viên

import { escapeHtml, formatGroundedMarkdown, svgIcon, renderMajorOptgroups } from '../components/layout.js';
import { renderRadarChart, renderSkillRequirementBar } from '../components/charts.js';
import { hasLiveAIConfigured, getActiveAIProviderLabel } from '../engine/rag.js';
import { VLU_COURSE_CODE_ALIASES, isConditionalVluCourse } from '../engine/parser.js';
import { inferContributionsFromCourseName } from '../engine/jd_mapper.js';
import {
  normalizeStudentMemory,
  buildProactiveCompanionBrief
} from '../engine/memory.js';

/**
 * Màn hình cổng yêu cầu tải Bảng điểm PDF cho tài khoản sinh viên mới
 */
function renderPdfRequiredGate(user, featureName) {
  return `
    <div class="card pdf-gate-card">
      <div class="flex-center" style="justify-content:center;margin-bottom:12px;">
        <span class="badge badge-crimson">${svgIcon('lock', 12)} Chưa có dữ liệu bảng điểm</span>
        <span class="badge badge-slate">${escapeHtml(user.id)} · ${escapeHtml(user.name)}</span>
      </div>
      <h1 style="margin:6px 0 10px;font-size:24px;font-weight:800;color:var(--heading);letter-spacing:-0.025em;">
        Tải lên Bảng điểm PDF để mở khóa "${escapeHtml(featureName)}"
      </h1>
      <p class="text-secondary" style="max-width:620px;margin:0 auto;font-size:14px;line-height:1.65;">
        Tài khoản mới khởi tạo chưa có dữ liệu học phần hay điểm số. Hãy tải lên và xác nhận <strong>Bảng điểm PDF (.pdf)</strong> từ Cổng đào tạo VLU để hệ thống xây dựng hồ sơ năng lực và gợi ý việc làm minh bạch.
      </p>

      <div class="step-grid-3">
        <div class="step-box">
          <div class="step-num">1</div>
          <strong style="display:block;margin-bottom:4px;font-size:13.5px;">Tải lên Bảng điểm PDF</strong>
          <span class="text-xs text-muted">Hỗ trợ cả file PDF văn bản và PDF ảnh lưu từ <code>online.vlu.edu.vn/Home/Marks</code>.</span>
        </div>
        <div class="step-box">
          <div class="step-num">2</div>
          <strong style="display:block;margin-bottom:4px;font-size:13.5px;">Kiểm tra &amp; Xác nhận môn học</strong>
          <span class="text-xs text-muted">Tự động ẩn danh PII, hiển thị đầy đủ các môn đã học và đang học để bạn rà soát trước khi phân tích.</span>
        </div>
        <div class="step-box">
          <div class="step-num">3</div>
          <strong style="display:block;margin-bottom:4px;font-size:13.5px;">Phân tích &amp; Định hướng nghề</strong>
          <span class="text-xs text-muted">Mở khóa Bản đồ năng lực, Báo cáo Phù hợp / Chưa phù hợp kèm trích dẫn [CLO], [KSA], [JD] và Cố vấn AI.</span>
        </div>
      </div>

      <div class="flex-center" style="justify-content:center;">
        <button class="btn btn-crimson btn-lg" data-nav="student/transcript">
          ${svgIcon('upload', 16)}
          <span>Tải lên Bảng điểm PDF ngay</span>
          ${svgIcon('arrowRight', 16)}
        </button>
      </div>
    </div>
  `;
}

// === 1. TỔNG QUAN SINH VIÊN ===
export function renderStudentOverview(ctx) {
  const { user, state, hasConfirmedTranscript, transcriptSummary, competency, domainScores, jobRecs, roadmap } = ctx;
  if (!hasConfirmedTranscript) {
    return renderPdfRequiredGate(user, 'Tổng quan năng lực & Định hướng nghề');
  }

  const sameMajorJobs = jobRecs.filter(r => r.isSameMajor);
  const primaryPool = sameMajorJobs.length > 0 ? sameMajorJobs : jobRecs;
  const top1 = primaryPool[0] || jobRecs[0];
  const top5 = primaryPool.slice(0, 5);
  const bottom2 = primaryPool.slice(-2).reverse();
  const suitableCount = primaryPool.filter(r => r.verdict.status === 'suitable').length;
  const notSuitableCount = primaryPool.filter(r => r.verdict.status === 'not_suitable').length;
  const activeTr = user.transcriptHistory?.[0];
  const majorObj = (state.majors || []).find(m => m.id === user.majorId);

  return `
    <div class="page-header">
      <div>
        <div class="page-eyebrow">
          ${svgIcon('graduationCap', 14)}
          <span>${escapeHtml(user.faculty || majorObj?.faculty || 'Đại học Văn Lang')}${majorObj?.majorCode ? ` · Mã ngành ${escapeHtml(majorObj.majorCode)}` : ''} · ${escapeHtml(user.className || '')} · MSSV ${escapeHtml(user.mssv || '')}</span>
        </div>
        <h1 class="page-title">Xin chào, ${escapeHtml(user.name)}</h1>
        <p class="page-subtitle">
          Bức tranh tổng quan năng lực học tập từ <strong>${escapeHtml(activeTr?.fileName || 'Bảng điểm PDF')}</strong> và kết quả đối chiếu vị trí tuyển dụng ngành ${escapeHtml(user.major || majorObj?.name || '')}.
        </p>
      </div>
      <div class="toolbar no-print">
        <button class="btn btn-sm" data-action="open-student-jd-matcher">
          ${svgIcon('target', 15)}
          <span>Đối chiếu JD bất kỳ</span>
        </button>
        <button class="btn btn-crimson btn-sm" data-nav="student/chatbot">
          ${svgIcon('sparkles', 15)}
          <span>Hỏi Cố vấn AI</span>
        </button>
      </div>
    </div>

    <!-- 4 KPI Cards tinh gọn (bấm trực tiếp để mở trang chi tiết) -->
    <div class="grid-4 mb-3">
      <button type="button" class="kpi-card kpi-card-link" data-nav="student/transcript">
        <div class="kpi-top">
          <span class="kpi-label">GPA Tích lũy</span>
          <span class="kpi-icon">${svgIcon('award', 15)}</span>
        </div>
        <div class="kpi-value">${transcriptSummary.gpa10}<span style="font-size:14px;color:var(--text-muted);font-weight:600;"> / 10</span></div>
        <div class="kpi-meta">Hệ 4: <strong>${transcriptSummary.gpa4}</strong> · ${transcriptSummary.totalCredits} tín chỉ</div>
        <span class="kpi-link-cue">Xem bảng điểm PDF ${svgIcon('arrowRight', 12)}</span>
      </button>

      <button type="button" class="kpi-card kpi-card-link" data-nav="student/transcript">
        <div class="kpi-top">
          <span class="kpi-label">Học phần đối chiếu</span>
          <span class="kpi-icon blue">${svgIcon('file', 15)}</span>
        </div>
        <div class="kpi-value blue">${transcriptSummary.totalCourses} <span style="font-size:14px;color:var(--text-muted);font-weight:600;">môn</span></div>
        <div class="kpi-meta">${transcriptSummary.matchedCoursesCount} môn khớp đề cương CLO</div>
        <span class="kpi-link-cue">Xem chi tiết các môn ${svgIcon('arrowRight', 12)}</span>
      </button>

      <button type="button" class="kpi-card kpi-card-link" data-nav="student/profile">
        <div class="kpi-top">
          <span class="kpi-label">Kỹ năng tích lũy</span>
          <span class="kpi-icon emerald">${svgIcon('layers', 15)}</span>
        </div>
        <div class="kpi-value emerald">${competency.acquiredSkills.length}</div>
        <div class="kpi-meta"><strong>${competency.strongSkills.length}</strong> kỹ năng mức mạnh (≥ 2.0/3)</div>
        <span class="kpi-link-cue">Mở hồ sơ năng lực ${svgIcon('arrowRight', 12)}</span>
      </button>

      <button type="button" class="kpi-card kpi-card-highlight kpi-card-link" ${top1 ? `data-open-job="${escapeHtml(top1.role.id)}"` : `data-nav="student/jobs"`}>
        <div class="kpi-top">
          <span class="kpi-label">Vị trí phù hợp #1</span>
          <span class="kpi-icon crimson">${svgIcon('briefcase', 15)}</span>
        </div>
        <div class="kpi-value crimson">${top1 ? top1.fitRounded : 0}%</div>
        <div class="kpi-meta"><strong>${suitableCount}</strong> phù hợp cao · <strong>${notSuitableCount}</strong> chưa phù hợp</div>
        <span class="kpi-link-cue">${top1 ? `Phân tích ${escapeHtml(top1.role.shortTitle || 'vị trí #1')}` : 'Xem gợi ý nghề'} ${svgIcon('arrowRight', 12)}</span>
      </button>
    </div>

    <div class="grid-split-equal mb-3" style="align-items:stretch;">
      <!-- Biểu đồ Radar 6 miền năng lực -->
      <div class="card" style="display:flex;flex-direction:column;">
        <div class="section-header">
          <div>
            <h2 class="section-title" style="margin:0;">Bản đồ 6 miền năng lực</h2>
            <div class="text-xs text-muted mt-1">So sánh với chuẩn nghề: <strong>${escapeHtml(roadmap?.role?.shortTitle || top1?.role?.shortTitle || '')}</strong></div>
          </div>
          <button class="btn btn-xs" data-nav="student/profile">Truy vết CLO</button>
        </div>
        <div style="margin:auto 0;">
          ${renderRadarChart(domainScores, 316)}
        </div>
      </div>

      <!-- Top 5 Nghề phù hợp (cân bằng chiều cao với ô Bản đồ 6 miền năng lực) -->
      <div class="card" style="display:flex;flex-direction:column;">
        <div class="section-header">
          <h2 class="section-title" style="margin:0;">Vị trí đề xuất hàng đầu</h2>
          <button class="btn btn-xs" data-nav="student/jobs">Xem tất cả ${svgIcon('arrowRight', 12)}</button>
        </div>
        <div class="list-divided">
          ${top5.map((rec, idx) => `
            <div class="list-row list-row-interactive flex-between" data-open-job="${rec.role.id}" style="padding:10px 4px;gap:12px;">
              <div style="min-width:0;flex:1;">
                <div style="display:flex;align-items:flex-start;gap:7px;">
                  <span class="badge badge-slate tabular-nums" style="flex-shrink:0;margin-top:1px;">#${idx + 1}</span>
                  <strong style="font-size:13.5px;color:var(--heading);line-height:1.35;">${escapeHtml(rec.role.title)}</strong>
                </div>
                <div class="text-xs text-muted mt-1">
                  Đạt <strong>${rec.essentialMetCount}/${rec.essentialTotal}</strong> kỹ năng cốt lõi · ${rec.role.jdCount} JD
                </div>
              </div>
              <div style="text-align:right;flex-shrink:0;">
                <div class="tabular-nums" style="font-size:20px;font-weight:800;color:${rec.verdict.accent};line-height:1.1;">${rec.fitRounded}%</div>
                <span class="badge ${rec.verdict.cls}" style="margin-top:4px;">${rec.verdict.shortLabel}</span>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>

    <!-- Phân tích 2 chiều gọn gàng: Phù hợp nhất vs Chưa phù hợp nhất -->
    <div class="grid-2 mb-3">
      <div class="card">
        <div class="section-header">
          <h2 class="section-title" style="margin:0;color:var(--emerald);">
            ${svgIcon('check', 16)}
            <span>Điểm mạnh với ${escapeHtml(top1?.role?.shortTitle || '')}</span>
          </h2>
          <button class="btn btn-xs" data-open-job="${top1?.role?.id || ''}">Chi tiết</button>
        </div>
        ${top1 ? `
          <div class="text-xs text-secondary mb-2">
            Đạt <strong>${top1.essentialMetCount}/${top1.essentialTotal}</strong> kỹ năng cốt lõi (${top1.essentialCoveragePct}%) · Phù hợp <strong class="text-emerald tabular-nums">${top1.fitRounded}%</strong>
          </div>
        ` : ''}
        <div class="list-divided">
          ${(top1?.strengths || []).slice(0, 3).map(st => {
            const topSrc = st.sources?.[0] || null;
            const uniqueCourses = new Set((st.sources || []).map(s => s.courseCode).filter(Boolean)).size;
            const extraCount = Math.max(0, uniqueCourses - 1);
            return `
              <div class="list-row">
                <div class="flex-between" style="gap:8px;">
                  <strong class="text-sm">${escapeHtml(st.skill.nameVi)}</strong>
                  <span class="badge badge-emerald tabular-nums">+${st.fitContributionPct}% Fit</span>
                </div>
                <div class="text-xs text-muted mt-1">
                  Mức <strong>${st.currentLevel}/${st.requiredLevel}</strong>${topSrc ? ` · ${escapeHtml(topSrc.courseName)} (${topSrc.grade}/10)${extraCount > 0 ? ` và +${extraCount} môn` : ''}` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="card">
        <div class="section-header">
          <h2 class="section-title" style="margin:0;color:var(--vlu-red);">
            ${svgIcon('alert', 16)}
            <span>Vị trí chưa phù hợp &amp; Rào cản chính</span>
          </h2>
          <button class="btn btn-xs" data-nav="student/jobs">Xem toàn bộ</button>
        </div>
        <div class="list-divided">
          ${bottom2.map(rec => {
            const topCon = rec.nonSuitabilityReasons?.[0];
            return `
              <div class="list-row list-row-interactive" data-open-job="${rec.role.id}">
                <div class="flex-between mb-1" style="gap:8px;">
                  <strong class="text-sm">${escapeHtml(rec.role.title)}</strong>
                  <span class="badge ${rec.verdict.cls} tabular-nums">${rec.fitRounded}%</span>
                </div>
                <div class="text-xs text-muted">
                  Đạt <strong>${rec.essentialMetCount}/${rec.essentialTotal}</strong> kỹ năng cốt lõi (${rec.essentialCoveragePct}%)
                </div>
                ${topCon ? `<div class="text-xs text-crimson mt-1">Thiếu chính: <strong>${escapeHtml(topCon.skillName)}</strong> (-${topCon.fitPenaltyPct}% Fit)</div>` : ''}
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </div>

    <!-- Top kỹ năng quy đổi -->
    <div class="card">
      <div class="section-header">
        <h2 class="section-title" style="margin:0;">Kỹ năng nổi bật nhất từ Bảng điểm PDF</h2>
        <button class="btn btn-xs" data-nav="student/profile">Mở hồ sơ đầy đủ</button>
      </div>
      <div class="grid-2" style="gap:14px;">
        ${competency.acquiredSkills.slice(0, 6).map(p => `
          <div>
            <div class="flex-between text-sm mb-1" style="gap:10px;align-items:flex-start;">
              <span style="min-width:0;line-height:1.35;"><strong>${escapeHtml(p.skill.nameVi)}</strong> <span class="badge badge-slate" style="margin-left:4px;">${p.skill.framework}</span></span>
              <span class="mono font-bold text-blue" style="white-space:nowrap;flex-shrink:0;">${p.score.toFixed(2)} / 3.0</span>
            </div>
            <div class="bar-track"><div class="bar-fill" style="width:${(p.score / 3) * 100}%;"></div></div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

// === 2. BẢNG ĐIỂM HỌC TẬP (PDF) ===
export function renderStudentTranscript(ctx) {
  const { user, hasConfirmedTranscript, transcriptSummary, courses, uiState, state } = ctx;
  const activeTr = user.transcriptHistory?.[0];
  const draftRows = uiState.transcriptDraft || activeTr?.rows || [];
  const draftName = uiState.transcriptDraftName || activeTr?.fileName || '';
  const isDirty = !!uiState.transcriptDirty;
  const pdfMeta = uiState.pdfExtractMeta || null;
  const isExtracting = !!uiState.pdfLoading;
  const needsReviewCount = draftRows.filter(r => r.needsReview).length;

  const courseMap = Object.fromEntries(courses.map(c => [c.code.toUpperCase(), c]));
  const resolveCourse = (rawCode) => {
    const c = String(rawCode || '').trim().toUpperCase();
    return courseMap[c] || courseMap[VLU_COURSE_CODE_ALIASES[c]] || null;
  };
  const matchedCount = draftRows.filter(r => resolveCourse(r.code)).length;
  const gradedRowsCount = draftRows.filter(r => r.grade !== null && r.grade !== undefined && String(r.grade).trim() !== '').length;
  const ungradedRowsCount = draftRows.length - gradedRowsCount;
  const hasAnyFileLoaded = draftRows.length > 0;

  return `
    <div class="page-header">
      <div>
        <div class="page-eyebrow">
          ${svgIcon('file', 14)}
          <span>${hasConfirmedTranscript ? 'Dữ liệu học tập đã xác nhận' : 'Bước 1 · Bắt buộc trước khi phân tích'}</span>
        </div>
        <h1 class="page-title">Bảng điểm học tập (PDF)</h1>
        <p class="page-subtitle">
          Đọc trực tiếp cả <strong>PDF văn bản</strong> lẫn <strong>PDF dạng ảnh lưu từ Cổng đào tạo VLU (online.vlu.edu.vn/Home/Marks)</strong>. Hiển thị đầy đủ mọi học phần (đã có điểm, đang học, MT, VT) và chỉ tính năng lực sau khi bạn bấm Xác nhận.
        </p>
      </div>
      <div class="toolbar">
        ${hasAnyFileLoaded ? `
          <button class="btn btn-crimson" data-action="confirm-transcript">
            ${svgIcon('check', 15)}
            <span>Xác nhận &amp; Phân tích năng lực</span>
          </button>
        ` : ''}
      </div>
    </div>

    <div class="grid-sidebar-left">
      <!-- Cột trái: Khu vực tải file + File mẫu + Lịch sử -->
      <div class="stack-md">
        <div class="card" style="${!hasConfirmedTranscript ? 'border-color:var(--vlu-red-border);' : ''}">
          <div id="transcript-dropzone" class="dropzone">
            <div class="dropzone-icon">${svgIcon(isExtracting ? 'refresh' : 'upload', 22)}</div>
            <div class="font-bold" style="color:var(--heading);font-size:14px;">
              ${isExtracting ? 'Đang trích xuất &amp; OCR bảng điểm...' : 'Kéo thả file Bảng điểm PDF vào đây'}
            </div>
            ${isExtracting ? `
              <div id="pdf-live-progress-text" class="text-xs font-bold mt-1 mb-2 text-blue" style="line-height:1.5;">
                ${escapeHtml(uiState.pdfProgressText || 'Đang xử lý các trang PDF...')}
              </div>
            ` : `
              <div class="text-xs text-muted mt-1 mb-2">Hỗ trợ PDF dạng ảnh (VLU Portal) &amp; PDF văn bản (≤ 15 MB)</div>
            `}
            <input id="transcript-file-input" type="file" accept=".pdf,application/pdf" style="display:none;" />
            <button type="button" class="btn btn-crimson btn-sm" id="btn-choose-transcript" ${isExtracting ? 'disabled' : ''}>
              ${isExtracting ? 'Đang nhận diện PDF...' : 'Chọn file PDF từ máy tính'}
            </button>
          </div>

          <div class="privacy-callout mt-2">
            <strong>Ẩn danh hóa dữ liệu cá nhân (PII):</strong> Hệ thống tự lọc bỏ Họ tên, MSSV và ngày sinh khi đọc PDF văn bản lẫn PDF ảnh (Gemini Vision / OCR trình duyệt).
          </div>

          <div class="divider"></div>
          <div class="text-xs font-bold text-muted mb-1" style="text-transform:uppercase;letter-spacing:0.05em;">File PDF mẫu đa ngành (Kiểm thử nhanh)</div>
          <div class="stack-sm" style="gap:6px;">
            <button type="button" class="btn btn-sm flex-between" style="width:100%;" data-download-sample-pdf="qtkd_mkt">
              <span class="flex-center" style="gap:6px;">${svgIcon('download', 13)} QTKD &amp; Digital Marketing</span>
              <span class="badge badge-crimson">.pdf</span>
            </button>
            <button type="button" class="btn btn-sm flex-between" style="width:100%;" data-download-sample-pdf="tc_kt">
              <span class="flex-center" style="gap:6px;">${svgIcon('download', 13)} Tài chính – Kế toán</span>
              <span class="badge badge-emerald">.pdf</span>
            </button>
            <button type="button" class="btn btn-sm flex-between" style="width:100%;" data-download-sample-pdf="tk_dl">
              <span class="flex-center" style="gap:6px;">${svgIcon('download', 13)} Thiết kế · PR · Du lịch</span>
              <span class="badge badge-purple">.pdf</span>
            </button>
            <button type="button" class="btn btn-sm flex-between" style="width:100%;" data-download-sample-pdf="cntt_web">
              <span class="flex-center" style="gap:6px;">${svgIcon('download', 13)} Khoa CNTT / HTTT</span>
              <span class="badge badge-blue">.pdf</span>
            </button>
          </div>
        </div>

        <div class="card">
          <h2 class="section-title" style="font-size:14.5px;">Lịch sử nộp bảng điểm</h2>
          <div class="list-divided">
            ${(user.transcriptHistory || []).length === 0 ? `
              <div class="text-xs text-muted">Chưa có bản ghi bảng điểm PDF nào được xác nhận.</div>
            ` : (user.transcriptHistory || []).map((tr, i) => `
              <div class="list-row list-row-interactive ${i === 0 ? 'inset-panel-blue' : ''}" style="${i === 0 ? 'border-radius:var(--radius-sm);' : ''}" data-select-history="${tr.id}">
                <div class="font-bold text-sm" style="word-break:break-all;">${escapeHtml(tr.fileName)}</div>
                <div class="text-xs text-muted mt-1">
                  ${escapeHtml(tr.uploadedAt)} · ${tr.rows.length} môn · ${tr.confirmed ? '<span class="text-emerald font-bold">Đã xác nhận</span>' : 'Chờ xác nhận'}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- Cột phải: Bảng kết quả trích xuất toàn bộ môn học -->
      <div class="card">
        ${!hasAnyFileLoaded ? `
          <div style="text-align:center;padding:56px 24px;">
            <div class="dropzone-icon" style="width:56px;height:56px;margin-bottom:14px;">${svgIcon('file', 26)}</div>
            <h2 style="margin:0 0 8px;font-size:18px;font-weight:800;color:var(--heading);">Chưa có bảng điểm PDF nào được tải lên</h2>
            <p class="text-sm text-muted" style="max-width:480px;margin:0 auto 18px;">
              Kéo thả file <strong>.pdf</strong> vào khung bên trái hoặc tải một bảng điểm mẫu của Văn Lang để kiểm thử quy trình trích xuất và phân tích năng lực.
            </p>
            <button type="button" class="btn btn-crimson" id="btn-choose-transcript-alt">
              ${svgIcon('upload', 15)}
              <span>Chọn file Bảng điểm PDF</span>
            </button>
          </div>
        ` : `
          <div class="flex-between flex-wrap mb-2" style="gap:10px;">
            <div>
              <div class="flex-center flex-wrap" style="gap:8px;">
                <h2 style="margin:0;font-size:16.5px;font-weight:800;color:var(--heading);">${escapeHtml(draftName || 'BangDiem.pdf')}</h2>
                ${isDirty
      ? `<span class="badge badge-amber">Chờ xác nhận</span>`
      : `<span class="badge badge-emerald">${svgIcon('check', 12)} Đã xác nhận</span>`}
              </div>
              <div class="text-xs text-muted mt-1">
                Tổng <strong>${draftRows.length} môn học</strong> (${gradedRowsCount} đã có điểm · ${ungradedRowsCount} đang học / MT / VT) · <strong>${matchedCount}</strong> khớp CLO trực tiếp${needsReviewCount > 0 ? ` · <strong class="text-amber">${needsReviewCount} dòng cần rà soát</strong>` : ''}
              </div>
            </div>
            <button class="btn btn-sm" data-action="add-transcript-row">
              ${svgIcon('plus', 14)}
              <span>Bổ sung dòng</span>
            </button>
          </div>

          ${pdfMeta ? `
            <div class="inset-panel inset-panel-blue mb-2">
              <div class="flex-between flex-wrap text-xs" style="gap:8px;">
                <span><strong>Phương thức đọc PDF:</strong> ${escapeHtml(pdfMeta.method)}</span>
                <span class="badge badge-emerald">${svgIcon('shield', 12)} Đã ẩn danh ${pdfMeta.piiStrippedCount || 0} dòng PII</span>
              </div>
              ${pdfMeta.warnings?.length ? `<div class="text-xs mt-1 text-amber">${escapeHtml(pdfMeta.warnings.join(' '))}</div>` : ''}
            </div>
          ` : ''}

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th style="width:158px;">Mã HP</th>
                  <th style="min-width:270px;">Tên học phần</th>
                  <th style="width:70px;">TC</th>
                  <th style="width:106px;">Điểm (10)</th>
                  <th style="width:132px;">Trạng thái / CLO</th>
                  <th style="width:44px;"></th>
                </tr>
              </thead>
              <tbody>
                ${draftRows.map((row, idx) => {
        const matchedCourse = resolveCourse(row.code);
        const rowStatus = row.rowStatus || ((row.grade === null || row.grade === undefined || row.grade === '') ? 'in_progress' : 'graded');
        const isSpecialUngraded = rowStatus === 'in_progress' || rowStatus === 'exempt' || rowStatus === 'absent';
        const isCond = isConditionalVluCourse(row.code, row.name, row.credits);
        const inferredSkills = !matchedCourse && !isCond && !isSpecialUngraded && row.grade !== null
          ? inferContributionsFromCourseName(row, state.skills || [], user.majorId)
          : [];
        const gradeDisplayVal = row.grade === null || row.grade === undefined ? '' : row.grade;
        const gradePlaceholder = rowStatus === 'exempt' ? 'MT' : rowStatus === 'absent' ? 'VT' : 'Đang học';
        return `
                    <tr class="${row.needsReview ? 'row-warning' : ''}">
                      <td>
                        <input class="input input-sm mono" style="min-width:138px;padding-left:8px;padding-right:8px;" data-tr-field="code" data-tr-idx="${idx}" value="${escapeHtml(row.code)}" list="vlu-courses-datalist" />
                      </td>
                      <td>
                        <input class="input input-sm" style="min-width:255px;" data-tr-field="name" data-tr-idx="${idx}" value="${escapeHtml(row.name)}" />
                        ${row.needsReview ? `<div class="text-xs text-amber mt-1">Cần kiểm tra lại mã HP hoặc tên môn</div>` : ''}
                      </td>
                      <td>
                        <input class="input input-sm tabular-nums" type="number" min="0" max="10" data-tr-field="credits" data-tr-idx="${idx}" value="${row.credits}" />
                      </td>
                      <td>
                        <input class="input input-sm font-bold tabular-nums" type="number" step="0.1" min="0" max="10" placeholder="${gradePlaceholder}" data-tr-field="grade" data-tr-idx="${idx}" value="${gradeDisplayVal}" />
                      </td>
                      <td>
                        ${rowStatus === 'exempt'
            ? `<span class="badge badge-slate" title="Môn được miễn trừ trên bảng điểm VLU">Miễn trừ (MT)</span>`
            : rowStatus === 'absent'
              ? `<span class="badge badge-amber" title="Vắng thi trên bảng điểm VLU">Vắng thi (VT)</span>`
              : rowStatus === 'in_progress'
                ? `<span class="badge badge-purple" title="Học phần đang học, chưa có điểm tổng kết">Đang học</span>`
                : matchedCourse && isCond
                  ? `<span class="badge badge-slate" title="Môn điều kiện Thể chất bắt buộc toàn trường · Không tính GPA tích lũy">Thể chất ĐK (*) · ${matchedCourse.clos.length} CLO</span>`
                  : matchedCourse && matchedCourse.majorId === 'ALL'
                    ? `<span class="badge badge-emerald" title="Học phần bắt buộc toàn trường VLU (${escapeHtml(matchedCourse.group || 'Môn chung')})">Toàn trường · ${matchedCourse.clos.length} CLO</span>`
                    : matchedCourse
                      ? `<span class="badge badge-emerald">${matchedCourse.clos.length} CLO chuẩn</span>`
                      : isCond
                        ? `<span class="badge badge-slate" title="Môn điều kiện không tính GPA tích lũy">Môn ĐK (*)</span>`
                    : inferredSkills.length > 0
                      ? `<span class="badge badge-blue" title="AI ánh xạ ngữ nghĩa sang ${inferredSkills.length} kỹ năng chuẩn">+${inferredSkills.length} Kỹ năng</span>`
                      : `<span class="badge badge-slate">Môn đại cương</span>`}
                      </td>
                      <td>
                        <button class="btn btn-xs btn-ghost" data-delete-tr-row="${idx}" title="Xóa dòng">${svgIcon('x', 13)}</button>
                      </td>
                    </tr>
                  `;
      }).join('')}
              </tbody>
            </table>
          </div>

          <datalist id="vlu-courses-datalist">
            ${courses.map(c => `<option value="${c.code}">${escapeHtml(c.name)} (${c.credits} TC)</option>`).join('')}
          </datalist>

          <div class="flex-between mt-3 flex-wrap" style="gap:12px;padding-top:14px;border-top:1px solid var(--border);">
            <div class="text-sm text-secondary tabular-nums">
              GPA tạm tính: <strong>${transcriptSummary.gpa10}/10</strong> (Hệ 4: <strong>${transcriptSummary.gpa4}</strong>) · <strong>${transcriptSummary.totalCredits}</strong> tín chỉ
            </div>
            <button class="btn btn-crimson" data-action="confirm-transcript">
              ${svgIcon('check', 15)}
              <span>Xác nhận bảng điểm &amp; Phân tích ngay</span>
            </button>
          </div>
        `}
      </div>
    </div>
  `;
}

// === 3. HỒ SƠ NĂNG LỰC + TRUY VẾT CLO ===
export function renderStudentProfile(ctx) {
  const { user, state, hasConfirmedTranscript, competency, uiState, jobRecs } = ctx;
  if (!hasConfirmedTranscript) {
    return renderPdfRequiredGate(user, 'Hồ sơ năng lực học tập & Truy vết CLO');
  }

  const fwFilter = uiState.profileFramework || 'ALL';
  const search = (uiState.profileSearch || '').toLowerCase();
  const fwMatch = (fw) => {
    if (fwFilter === 'ALL') return true;
    if (fwFilter === 'O*NET' || fwFilter === 'ONET') return fw === 'ONET' || fw === 'O*NET';
    return fw === fwFilter;
  };
  const fwLabel = (fw) => (fw === 'ONET' ? 'O*NET' : (fw || ''));
  const skillTitle = (sk) => sk?.nameVi || sk?.nameEn || sk?.id || '';

  const skillGroups = Array.isArray(state.skillGroups) && state.skillGroups.length > 0 ? state.skillGroups : null;

  // Chế độ khung năng lực THẬT: hiển thị theo nhóm hiển thị (điểm nhóm = trung bình top-3 kỹ năng thật trong nhóm)
  if (skillGroups) {
    const userMajor = user.majorId || 'cntt_httt';
    const membersByGroup = new Map();
    for (const entry of competency.profileList) {
      const gid = entry.skill.groupId;
      if (!gid) continue;
      if (!membersByGroup.has(gid)) membersByGroup.set(gid, []);
      membersByGroup.get(gid).push(entry);
    }

    let groupList = skillGroups
      .filter(g => !g.majorId || g.majorId === userMajor || g.majorId === 'ALL')
      .map(g => {
        const allMembers = (membersByGroup.get(g.id) || [])
          .filter(m => !m.skill.majorId || m.skill.majorId === userMajor || m.skill.majorId === 'ALL');
        const filteredMembers = allMembers.filter(m => fwMatch(m.skill.framework));
        // Điểm nhóm = trung bình top-3 kỹ năng thật trong nhóm
        const sorted = [...filteredMembers].sort((a, b) => b.score - a.score || skillTitle(a.skill).localeCompare(skillTitle(b.skill)));
        const top3 = sorted.slice(0, Math.min(3, sorted.length));
        const groupScore = top3.length
          ? +(top3.reduce((acc, x) => acc + x.score, 0) / top3.length).toFixed(2)
          : 0;
        const acquiredCount = sorted.filter(m => m.score > 0).length;
        const frameworks = [...new Set(sorted.map(m => fwLabel(m.skill.framework)).filter(Boolean))];
        return {
          group: g,
          groupId: g.id,
          score: groupScore,
          levelLabel: groupScore >= 2.3 ? 'Thành thạo' : groupScore >= 1.4 ? 'Vận dụng' : groupScore > 0 ? 'Nhận biết' : 'Chưa tích lũy',
          members: sorted,
          acquiredCount,
          frameworks
        };
      })
      .filter(item => item.members.length > 0)
      .filter(item => item.score > 0 || uiState.showZeroSkills);

    if (search) {
      groupList = groupList.filter(item =>
        (item.group.nameVi || '').toLowerCase().includes(search) ||
        (item.group.nameEn || '').toLowerCase().includes(search) ||
        item.members.some(m =>
          (m.skill.nameVi || '').toLowerCase().includes(search) ||
          (m.skill.nameEn || '').toLowerCase().includes(search) ||
          m.skillId.toLowerCase().includes(search)
        )
      );
    }

    groupList.sort((a, b) => b.score - a.score || b.acquiredCount - a.acquiredCount || (a.group.nameVi || '').localeCompare(b.group.nameVi || ''));

    const selectedId = uiState.selectedSkillId || groupList[0]?.groupId;
    const selectedGroup = groupList.find(g => g.groupId === selectedId) || groupList[0] || null;
    const activeGroupCount = groupList.filter(g => g.score > 0).length;

    return `
      <div class="page-header">
        <div>
          <div class="page-eyebrow">${svgIcon('award', 14)}<span>Chuẩn năng lực thật ESCO · IS2020 · O*NET (${(state.skills || []).length} kỹ năng)</span></div>
          <h1 class="page-title">Hồ sơ năng lực học tập (theo nhóm hiển thị)</h1>
          <p class="page-subtitle">Điểm mỗi nhóm = <strong>trung bình top-3 kỹ năng thật</strong> trong nhóm (thang 0.0 – 3.0). Bấm vào một nhóm để xem danh sách kỹ năng thật kèm mã gốc, khung chuẩn, link URI và truy vết CLO.</p>
        </div>
        <div class="toolbar no-print">
          <button class="btn btn-sm" data-action="print-portfolio">
            ${svgIcon('printer', 15)}
            <span>In / Xuất PDF Hồ sơ</span>
          </button>
        </div>
      </div>

      <div class="card card-compact mb-3">
        <div class="flex-between flex-wrap" style="gap:12px;">
          <div class="tabs">
            ${[
        { id: 'ALL', label: `Tất cả (${activeGroupCount} nhóm đạt điểm)` },
        { id: 'ESCO', label: 'ESCO' },
        { id: 'IS2020', label: 'IS2020' },
        { id: 'O*NET', label: 'O*NET' }
      ].map(t => `<button class="tab-btn ${fwFilter === t.id ? 'active' : ''}" data-profile-fw="${t.id}">${t.label}</button>`).join('')}
          </div>
          <div class="toolbar">
            <input class="input input-sm" style="width:230px;" placeholder="Tìm nhóm, kỹ năng thật hoặc mã..." value="${escapeHtml(uiState.profileSearch || '')}" id="profile-search-input" />
            <label class="flex-center text-xs text-secondary" style="cursor:pointer;">
              <input type="checkbox" id="toggle-zero-skills" ${uiState.showZeroSkills ? 'checked' : ''} />
              Hiện cả nhóm chưa có điểm (0/3)
            </label>
          </div>
        </div>
      </div>

      <div class="grid-split-equal">
        <!-- Cột trái: Danh sách nhóm hiển thị -->
        <div class="card" style="padding:14px;">
          <div class="flex-between mb-2" style="padding:0 8px;">
            <span class="text-xs font-bold text-muted" style="text-transform:uppercase;letter-spacing:0.05em;">Nhóm năng lực (${groupList.length})</span>
            <span class="text-xs text-muted">TB Top-3 (0.0 → 3.0)</span>
          </div>
          <div class="stack-sm" style="gap:4px;max-height:660px;overflow-y:auto;">
            ${groupList.length === 0 ? `<div class="text-muted text-sm" style="padding:24px;text-align:center;">Không tìm thấy nhóm năng lực phù hợp bộ lọc.</div>` : groupList.map(item => `
              <div class="skill-row ${selectedGroup?.groupId === item.groupId ? 'selected' : ''}" data-select-skill="${escapeHtml(item.groupId)}">
                <div class="flex-between mb-1">
                  <div class="flex-center flex-wrap" style="min-width:0;gap:5px;">
                    <span class="font-bold text-sm" style="color:var(--heading);">${escapeHtml(item.group.nameVi)}</span>
                    <span class="badge badge-slate">${item.acquiredCount}/${item.members.length} KN</span>
                  </div>
                  <span class="mono font-bold ${item.score >= 2.2 ? 'text-emerald' : item.score > 0 ? 'text-blue' : 'text-muted'}">${item.score.toFixed(2)}/3</span>
                </div>
                <div class="bar-track" style="height:6px;">
                  <div class="bar-fill ${item.score >= 2.2 ? 'emerald' : ''}" style="width:${(item.score / 3) * 100}%;"></div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Cột phải: Danh sách kỹ năng thật trong nhóm kèm mã, khung, link URI & truy vết CLO -->
        <div class="card" style="position:sticky;top:76px;max-height:740px;overflow-y:auto;">
          ${selectedGroup ? `
            <div class="flex-between mb-2">
              <div>
                <div class="flex-center flex-wrap mb-1" style="gap:5px;">
                  ${selectedGroup.frameworks.map(fw => `<span class="badge badge-blue">${escapeHtml(fw)}</span>`).join('')}
                  <span class="text-xs text-muted">${selectedGroup.members.length} kỹ năng thật (${selectedGroup.acquiredCount} có điểm)</span>
                </div>
                <h2 style="margin:0;font-size:18px;font-weight:800;color:var(--heading);">${escapeHtml(selectedGroup.group.nameVi)}</h2>
                <div class="text-xs text-muted mt-1">${escapeHtml(selectedGroup.group.nameEn || '')}</div>
              </div>
              <div style="text-align:right;">
                <div class="tabular-nums" style="font-size:26px;font-weight:800;color:var(--blue);line-height:1;">${selectedGroup.score.toFixed(2)}<span style="font-size:13px;color:var(--text-muted);">/3.0</span></div>
                <span class="badge ${selectedGroup.score >= 2.3 ? 'badge-emerald' : selectedGroup.score >= 1.4 ? 'badge-blue' : 'badge-slate'} mt-1">${selectedGroup.levelLabel}</span>
              </div>
            </div>

            <div class="divider"></div>
            <h3 class="section-title" style="font-size:13.5px;">Kỹ năng thật thuộc nhóm này (${selectedGroup.members.length})</h3>
            <div class="list-divided">
              ${selectedGroup.members.slice(0, 40).map(m => `
                <div class="list-row">
                  <div class="flex-between flex-wrap mb-1" style="gap:6px;">
                    <div class="flex-center flex-wrap" style="gap:5px;">
                      <strong class="text-sm" style="color:var(--heading);">${escapeHtml(skillTitle(m.skill))}</strong>
                      <span class="badge ${m.skill.framework === 'ESCO' ? 'badge-blue' : m.skill.framework === 'IS2020' ? 'badge-crimson' : 'badge-emerald'}">${escapeHtml(fwLabel(m.skill.framework))}</span>
                    </div>
                    <span class="mono font-bold text-sm ${m.score >= 2.2 ? 'text-emerald' : m.score > 0 ? 'text-blue' : 'text-muted'}">${m.score.toFixed(2)}/3.0</span>
                  </div>
                  ${m.skill.nameEn ? `<div class="text-xs text-muted">${escapeHtml(m.skill.nameEn)}</div>` : ''}
                  <div class="flex-center flex-wrap mt-1" style="gap:6px;">
                    <button class="cite-chip cite-ksa" data-cite="KSA:${escapeHtml(m.skillId)}">[KSA:${escapeHtml(m.skillId)}]</button>
                    ${m.skill.uri
          ? `<a href="${escapeHtml(m.skill.uri)}" target="_blank" rel="noopener noreferrer" class="text-xs font-bold text-blue">URI chuẩn gốc ↗</a>`
          : `<span class="text-xs text-muted">URI: chưa có</span>`}
                  </div>
                  ${m.sources.length > 0 ? `
                    <div class="mt-2 stack-sm" style="gap:4px;">
                      ${m.sources.slice(0, 3).map(src => `
                        <div class="text-xs text-secondary">
                          • <strong>${escapeHtml(src.courseCode)}</strong>${src.grade != null ? ` (${src.grade}/10)` : ''}
                          ${src.cloId ? `<button class="cite-chip cite-clo" data-cite="CLO:${escapeHtml(src.cloId)}">[CLO:${escapeHtml(src.cloId)}]</button>` : ''}
                          <span class="mono text-muted">Bloom: ${escapeHtml(src.bloom)} · đóng góp ${src.contribution}</span>
                          ${src.viaEquivalent ? `<div style="color:var(--blue);margin-left:10px;">Đạt nhờ kỹ năng tương đương: <strong>${escapeHtml(src.viaEquivalent.fromName)}</strong> (độ giống ${Number(src.viaEquivalent.cos).toFixed(2).replace('.', ',')})</div>` : ''}
                        </div>
                      `).join('')}
                    </div>
                  ` : ''}
                </div>
              `).join('')}
              ${selectedGroup.members.length > 40 ? `<div class="text-xs text-muted" style="text-align:center;">Đang hiển thị 40/${selectedGroup.members.length} kỹ năng có điểm cao nhất trong nhóm. Dùng ô tìm kiếm để lọc nhanh.</div>` : ''}
            </div>
          ` : `<div class="text-muted text-sm">Chọn một nhóm năng lực ở cột bên trái để xem danh sách kỹ năng thật.</div>`}
        </div>
      </div>
    `;
  }

  let list = competency.profileList.filter(p => p.score > 0 || uiState.showZeroSkills);
  if (fwFilter !== 'ALL') list = list.filter(p => fwMatch(p.skill.framework));
  if (search) {
    list = list.filter(p =>
      (p.skill.nameVi || '').toLowerCase().includes(search) ||
      (p.skill.nameEn || '').toLowerCase().includes(search) ||
      p.skillId.toLowerCase().includes(search)
    );
  }

  const selectedId = uiState.selectedSkillId || list[0]?.skillId;
  const selected = competency.profileMap[selectedId] || list[0] || null;
  const demandingJobs = selected
    ? jobRecs.filter(j => j.role.requiredSkills.some(r => r.skillId === selected.skillId))
    : [];

  return `
    <div class="page-header">
      <div>
        <div class="page-eyebrow">${svgIcon('award', 14)}<span>Chuẩn năng lực ESCO · IS2020 · O*NET</span></div>
        <h1 class="page-title">Hồ sơ năng lực học tập</h1>
        <p class="page-subtitle">Thang điểm 0.0 – 3.0 tính xác định từ điểm học phần trong PDF, thang Bloom và chuẩn đầu ra (CLO). Chọn một kỹ năng để truy vết nguồn gốc.</p>
      </div>
      <div class="toolbar no-print">
        <button class="btn btn-sm" data-action="print-portfolio">
          ${svgIcon('printer', 15)}
          <span>In / Xuất PDF Hồ sơ</span>
        </button>
      </div>
    </div>

    <div class="card card-compact mb-3">
      <div class="flex-between flex-wrap" style="gap:12px;">
        <div class="tabs">
          ${[
      { id: 'ALL', label: `Tất cả (${competency.acquiredSkills.length})` },
      { id: 'ESCO', label: 'ESCO' },
      { id: 'IS2020', label: 'IS2020' },
      { id: 'O*NET', label: 'O*NET' }
    ].map(t => `<button class="tab-btn ${fwFilter === t.id ? 'active' : ''}" data-profile-fw="${t.id}">${t.label}</button>`).join('')}
        </div>
        <div class="toolbar">
          <input class="input input-sm" style="width:220px;" placeholder="Tìm tên kỹ năng hoặc mã..." value="${escapeHtml(uiState.profileSearch || '')}" id="profile-search-input" />
          <label class="flex-center text-xs text-secondary" style="cursor:pointer;">
            <input type="checkbox" id="toggle-zero-skills" ${uiState.showZeroSkills ? 'checked' : ''} />
            Hiện cả kỹ năng chưa học (0/3)
          </label>
        </div>
      </div>
    </div>

    <div class="grid-split-equal">
      <!-- Danh sách kỹ năng -->
      <div class="card" style="padding:14px;">
        <div class="flex-between mb-2" style="padding:0 8px;">
          <span class="text-xs font-bold text-muted" style="text-transform:uppercase;letter-spacing:0.05em;">Danh mục kỹ năng (${list.length})</span>
          <span class="text-xs text-muted">Thang 0.0 → 3.0</span>
        </div>
        <div class="stack-sm" style="gap:4px;max-height:640px;overflow-y:auto;">
          ${list.length === 0 ? `<div class="text-muted text-sm" style="padding:24px;text-align:center;">Không tìm thấy kỹ năng phù hợp bộ lọc.</div>` : list.map(item => `
            <div class="skill-row ${selected?.skillId === item.skillId ? 'selected' : ''}" data-select-skill="${item.skillId}">
              <div class="flex-between mb-1">
                <div class="flex-center" style="min-width:0;">
                  <span class="font-bold text-sm" style="color:var(--heading);">${escapeHtml(item.skill.nameVi)}</span>
                  <span class="badge badge-slate">${item.skill.framework}</span>
                </div>
                <span class="mono font-bold ${item.score >= 2.2 ? 'text-emerald' : item.score > 0 ? 'text-blue' : 'text-muted'}">${item.score.toFixed(2)}/3</span>
              </div>
              <div class="bar-track" style="height:6px;">
                <div class="bar-fill ${item.score >= 2.2 ? 'emerald' : ''}" style="width:${(item.score / 3) * 100}%;"></div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Chi tiết truy vết CLO -->
      <div class="card" style="position:sticky;top:76px;">
        ${selected ? `
          <div class="flex-between mb-2">
            <div>
              <div class="flex-center mb-1">
                <span class="badge badge-blue">${selected.skill.framework}</span>
                <span class="mono text-xs text-muted">${escapeHtml(selected.skillId)}</span>
              </div>
              <h2 style="margin:0;font-size:19px;font-weight:800;color:var(--heading);">${escapeHtml(selected.skill.nameVi)}</h2>
              <div class="text-xs text-muted mt-1">${escapeHtml(selected.skill.nameEn)}</div>
            </div>
            <div style="text-align:right;">
              <div class="tabular-nums" style="font-size:28px;font-weight:800;color:var(--blue);line-height:1;">${selected.score.toFixed(2)}<span style="font-size:13px;color:var(--text-muted);">/3.0</span></div>
              <span class="badge ${selected.score >= 2.3 ? 'badge-emerald' : selected.score >= 1.4 ? 'badge-blue' : 'badge-slate'} mt-1">${selected.levelLabel}</span>
            </div>
          </div>

          <p class="text-sm text-secondary" style="margin:8px 0 14px;">${escapeHtml(selected.skill.description)}</p>

          <div class="divider"></div>

          <h3 class="section-title" style="font-size:14px;">Truy vết học phần &amp; Chuẩn đầu ra (CLO) đóng góp</h3>
          ${selected.sources.length === 0 ? `
            <div class="inset-panel text-sm text-muted">
              Chưa có học phần nào trong bảng điểm PDF đóng góp trực tiếp vào kỹ năng này.
            </div>
          ` : `
            <div class="list-divided">
              ${selected.sources.map((src, i) => `
                <div class="list-row">
                  <div class="flex-between mb-1">
                    <span class="font-bold text-sm">${escapeHtml(src.courseCode)} · ${escapeHtml(src.courseName)}</span>
                    <span class="badge badge-blue tabular-nums">${src.grade}/10</span>
                  </div>
                  <div class="flex-center flex-wrap mb-1" style="gap:5px;">
                    <button class="cite-chip cite-clo" data-cite="CLO:${escapeHtml(src.cloId)}">[CLO:${escapeHtml(src.cloId)}]</button>
                    <span class="badge badge-slate">Bloom: ${escapeHtml(src.bloom)} (×${src.bloomWeight})</span>
                    <span class="badge badge-slate">Mức CLO: ${src.mappingLevel}/3</span>
                    ${src.mappingStatus === 'approved'
        ? `<span class="badge badge-emerald">Đã duyệt HITL</span>`
        : `<span class="badge badge-amber">AI đề xuất</span>`}
                  </div>
                  <p class="text-xs text-secondary" style="margin:5px 0;">"${escapeHtml(src.cloText)}"</p>
                  <div class="text-xs mono text-muted">
                    Đóng góp: (${src.grade}/10) × ${src.mappingLevel} × ${src.bloomWeight} = <strong>${src.contribution}</strong> ${i > 0 ? `(×${ctx.state.config.reinforcementFactor} củng cố)` : '(nguồn chính)'}
                  </div>
                </div>
              `).join('')}
            </div>
          `}

          <div class="divider"></div>
          <h3 class="section-title" style="font-size:13.5px;">Vị trí việc làm yêu cầu kỹ năng này (${demandingJobs.length})</h3>
          <div class="flex flex-wrap" style="gap:6px;">
            ${demandingJobs.map(j => `
              <button class="btn btn-xs" data-open-job="${j.role.id}">
                ${escapeHtml(j.role.shortTitle)} · <strong class="tabular-nums">${j.fitRounded}%</strong>
              </button>
            `).join('')}
          </div>
        ` : `<div class="text-muted text-sm">Chọn một kỹ năng ở cột bên trái để xem chi tiết truy vết.</div>`}
      </div>
    </div>
  `;
}

// === 4A. GỢI Ý NGHỀ & AI MAPPING JD ===
export function renderStudentJobs(ctx) {
  const { user, hasConfirmedTranscript, jobRecs, uiState, state } = ctx;
  if (!hasConfirmedTranscript) {
    return renderPdfRequiredGate(user, 'Gợi ý nghề & Đối chiếu JD');
  }

  const majors = state.majors || [];
  const majorById = Object.fromEntries(majors.map(m => [m.id, m]));
  const majorScope = uiState.jobMajorScope || 'MY_MAJOR';
  const search = (uiState.jobSearch || '').toLowerCase();
  const levelFilter = uiState.jobLevel || 'ALL';
  const verdictFilter = uiState.jobVerdict || 'ALL';

  let scopedRecs = jobRecs;
  if (majorScope === 'MY_MAJOR') {
    const same = jobRecs.filter(j => j.isSameMajor);
    if (same.length > 0) scopedRecs = same;
  } else if (majorScope !== 'ALL') {
    const selectedMaj = majorById[majorScope];
    const seedId = selectedMaj?.seedGroupId;
    scopedRecs = jobRecs.filter(j =>
      j.role.majorId === majorScope ||
      (seedId && j.role.majorId === seedId) ||
      j.role.majorId === 'ALL'
    );
  }

  const countSuitable = scopedRecs.filter(j => j.verdict.status === 'suitable').length;
  const countPartial = scopedRecs.filter(j => j.verdict.status === 'partial').length;
  const countNotSuitable = scopedRecs.filter(j => j.verdict.status === 'not_suitable').length;

  let filtered = scopedRecs;
  if (verdictFilter !== 'ALL') filtered = filtered.filter(j => j.verdict.status === verdictFilter);
  if (search) {
    filtered = filtered.filter(j =>
      j.role.title.toLowerCase().includes(search) ||
      (j.role.sampleJDs || []).some(jd =>
        (jd.company || '').toLowerCase().includes(search) ||
        (jd.source || '').toLowerCase().includes(search)
      ) ||
      j.strengths.some(s => s.skill.nameVi.toLowerCase().includes(search)) ||
      j.gaps.some(g => g.skill.nameVi.toLowerCase().includes(search))
    );
  }
  if (levelFilter !== 'ALL') filtered = filtered.filter(j => j.role.levelTags.includes(levelFilter));

  const customMatch = uiState.studentCustomJdResult || null;

  return `
    <div class="page-header">
      <div>
        <div class="page-eyebrow">${svgIcon('briefcase', 14)}<span>Đối chiếu năng lực &amp; Thị trường tuyển dụng</span></div>
        <h1 class="page-title">Gợi ý Việc làm &amp; Đối chiếu JD</h1>
        <p class="page-subtitle">So sánh bảng điểm của bạn với vị trí thuộc chuyên ngành, liên ngành toàn trường hoặc dán bất kỳ JD thực tế nào để AI đánh giá tức thì.</p>
      </div>
      <div class="toolbar">
        <button class="btn btn-crimson" data-action="open-student-jd-matcher">
          ${svgIcon('target', 15)}
          <span>Dán JD thực tế để AI đối chiếu</span>
        </button>
      </div>
    </div>

    ${customMatch ? `
      <div class="verdict-banner ${customMatch.evalItem.verdict.status} mb-3">
        <div class="flex-between mb-2" style="gap:16px;align-items:flex-start;">
          <div style="flex:1;min-width:0;">
            <div class="flex-center flex-wrap mb-1" style="gap:6px;">
              <span class="badge badge-crimson">Kết quả đối chiếu JD vừa dán</span>
              <span class="badge ${customMatch.evalItem.verdict.cls}">${customMatch.evalItem.verdict.label}</span>
              <span class="text-xs text-muted">Bộ máy: <strong>${escapeHtml(customMatch.method)}</strong></span>
            </div>
            <h2 style="margin:4px 0 0;font-size:18px;font-weight:800;color:var(--heading);">${escapeHtml(customMatch.jobTitle)}</h2>
            <p class="text-xs text-secondary" style="margin:4px 0 0;line-height:1.55;">${escapeHtml(customMatch.evalItem.verdictSummary)}</p>
          </div>
          <div style="text-align:right;flex-shrink:0;">
            <div class="tabular-nums" style="font-size:36px;font-weight:800;line-height:1;color:${customMatch.evalItem.verdict.accent};">${customMatch.evalItem.fitScore}%</div>
            <button class="btn btn-xs mt-1" data-action="close-student-jd-match">Đóng ${svgIcon('x', 12)}</button>
          </div>
        </div>
        <div class="grid-2 mt-2" style="gap:12px;">
          <div class="inset-panel">
            <div class="text-xs font-bold text-emerald mb-1">KỸ NĂNG TRONG JD ĐÃ ĐÁP ỨNG (ĐẠT / TIỆM CẬN)</div>
            ${customMatch.evalItem.suitabilityReasons.length === 0
        ? `<div class="text-xs text-muted">Chưa có kỹ năng nào trong bảng điểm đạt ngưỡng cao với JD này.</div>`
        : customMatch.evalItem.suitabilityReasons.map(s => `
                  <div class="text-xs mb-1">
                    <strong>• ${escapeHtml(s.skillName)}</strong> (+${s.fitContributionPct}% Fit · ${s.currentLevel}/${s.requiredLevel}): ${escapeHtml(s.basisTranscript)}
                  </div>
                `).join('')}
          </div>
          <div class="inset-panel">
            <div class="text-xs font-bold text-crimson mb-1">KỸ NĂNG TRONG JD CÒN THIẾU / CHƯA ĐẠT NGƯỠNG</div>
            ${customMatch.evalItem.nonSuitabilityReasons.length === 0
        ? `<div class="text-xs text-emerald font-bold">Bạn đáp ứng hầu hết yêu cầu trong JD này.</div>`
        : customMatch.evalItem.nonSuitabilityReasons.map(g => `
                  <div class="text-xs mb-1">
                    <strong>• ${escapeHtml(g.skillName)}</strong> (${g.failureLabel} · -${g.fitPenaltyPct}% Fit · YC ${g.requiredLevel}/3.0)
                  </div>
                `).join('')}
          </div>
        </div>
      </div>
    ` : ''}

    <div class="card card-compact mb-3">
      <div class="flex-between flex-wrap" style="gap:10px;">
        <div class="tabs" style="flex-wrap:wrap;">
          <button class="tab-btn ${verdictFilter === 'ALL' ? 'active' : ''}" data-job-verdict="ALL">Tất cả (${scopedRecs.length})</button>
          <button class="tab-btn ${verdictFilter === 'suitable' ? 'active' : ''}" data-job-verdict="suitable">Phù hợp cao (${countSuitable})</button>
          <button class="tab-btn ${verdictFilter === 'partial' ? 'active' : ''}" data-job-verdict="partial">Tiềm năng (${countPartial})</button>
          <button class="tab-btn ${verdictFilter === 'not_suitable' ? 'active' : ''}" data-job-verdict="not_suitable">Chưa phù hợp (${countNotSuitable})</button>
        </div>
        <div class="toolbar">
          <select class="select select-sm" style="min-width:225px;" id="job-major-scope">
            <option value="MY_MAJOR" ${majorScope === 'MY_MAJOR' ? 'selected' : ''}>Ngành của tôi (${escapeHtml(majorById[user.majorId]?.shortName || user.major)})</option>
            <option value="ALL" ${majorScope === 'ALL' ? 'selected' : ''}>Toàn trường (${jobRecs.length} vị trí)</option>
            ${renderMajorOptgroups(majors, majorScope)}
          </select>
          <input class="input input-sm" style="width:175px;" id="job-search-input" placeholder="Tìm nghề / kỹ năng..." value="${escapeHtml(uiState.jobSearch || '')}" />
          <select class="select select-sm" style="width:120px;" id="job-level-filter">
            <option value="ALL" ${levelFilter === 'ALL' ? 'selected' : ''}>Mọi cấp bậc</option>
            <option value="Intern" ${levelFilter === 'Intern' ? 'selected' : ''}>Intern</option>
            <option value="Fresher" ${levelFilter === 'Fresher' ? 'selected' : ''}>Fresher</option>
            <option value="Junior" ${levelFilter === 'Junior' ? 'selected' : ''}>Junior</option>
            <option value="Senior" ${levelFilter === 'Senior' ? 'selected' : ''}>Senior</option>
          </select>
        </div>
      </div>
    </div>

    ${filtered.length === 0 ? `
      <div class="card" style="text-align:center;padding:40px;">
        <div class="text-muted">Không có nhóm nghề nào khớp bộ lọc hiện tại.</div>
      </div>
    ` : `
      <div class="grid-3">
        ${filtered.map((rec, idx) => {
          const topPro = rec.suitabilityReasons?.[0];
          const topCon = rec.nonSuitabilityReasons?.[0];
          const isNoJd = rec.role.requirementSource === 'khung_chuan_chua_co_JD' || !rec.role.jdCount;
          const sample0 = rec.role.sampleJDs?.[0] || null;
          const singleCompany = rec.role.jdCount === 1 && sample0?.company ? sample0.company : '';
          const singleSource = rec.role.jdCount === 1 && sample0?.source ? sample0.source : '';
          return `
            <div class="job-card">
              <div class="flex-between">
                <span class="text-xs font-bold text-muted tabular-nums">#${idx + 1} · ${isNoJd ? 'Khung chuẩn ESCO/O*NET' : singleSource ? `${escapeHtml(singleSource)} · 1 JD thật` : `${rec.role.jdCount} JD thật`}</span>
                <span class="badge ${rec.verdict.cls}">${rec.verdict.shortLabel}</span>
              </div>

              <div class="flex-between" style="align-items:flex-start;gap:10px;">
                <h2 class="job-card-title">${escapeHtml(rec.role.title)}</h2>
                <div class="job-fit-big" style="color:${rec.verdict.accent};">${rec.fitRounded}%</div>
              </div>
              ${singleCompany ? `<div class="text-xs text-secondary" style="margin-top:-6px;">${escapeHtml(singleCompany)}</div>` : ''}

              <div class="text-xs text-muted">
                Cốt lõi: <strong>${rec.essentialMetCount}/${rec.essentialTotal}</strong> (${rec.essentialCoveragePct}%) · <strong>${escapeHtml(rec.role.salaryRange)}</strong>
              </div>
              ${isNoJd ? `<div class="text-xs text-amber font-bold" style="margin-top:-2px;">Chưa có dữ liệu JD, yêu cầu lấy theo khung chuẩn ESCO/O*NET</div>` : ''}

              <div class="text-xs stack-sm" style="gap:7px;line-height:1.5;">
                <div class="inset-panel inset-panel-emerald" style="padding:8px 10px;">
                  <strong class="text-emerald">Điểm cộng:</strong>
                  ${topPro
              ? `${escapeHtml(topPro.skillName)} (+${topPro.fitContributionPct}% Fit · ${topPro.currentLevel}/${topPro.requiredLevel})`
              : `<span class="text-muted">Chưa có kỹ năng vượt ngưỡng trong PDF.</span>`}
                </div>
                <div class="inset-panel inset-panel-crimson" style="padding:8px 10px;">
                  <strong class="text-crimson">Cần bù đắp:</strong>
                  ${topCon
              ? `${escapeHtml(topCon.skillName)} (-${topCon.fitPenaltyPct}% Fit · ${topCon.prevalence}% JD)`
              : `<span class="text-emerald">Không có rào cản cốt lõi.</span>`}
                </div>
              </div>

              <div class="flex-between" style="margin-top:auto;padding-top:6px;">
                <button class="btn btn-primary btn-sm" data-open-job="${rec.role.id}">Xem phân tích ${svgIcon('arrowRight', 13)}</button>
                <button class="btn btn-sm" data-goto-roadmap="${rec.role.id}">Lộ trình</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;
}

// === 4B. CHI TIẾT NGHỀ — BÁO CÁO XAI 3 TẦNG CĂN CỨ ===
export function renderStudentJobDetail(ctx, roleId) {
  const { user, hasConfirmedTranscript, jobRecs, uiState, state } = ctx;
  if (!hasConfirmedTranscript) {
    return renderPdfRequiredGate(user, 'Báo cáo phân tích lý do Phù hợp / Không phù hợp');
  }

  const rec = jobRecs.find(j => j.role.id === roleId) || jobRecs[0];
  if (!rec) return '';

  const aiExp = uiState.jobExplanations?.[rec.role.id];
  const loadingExp = uiState.loadingJobExp === rec.role.id;
  const activeTr = user.transcriptHistory?.[0];
  const top3PotentialGain = rec.gaps.slice(0, 3).reduce((s, g) => s + g.fitGainIfClosed, 0);
  const projectedTop3Fit = Math.min(99, +(rec.fitScore + top3PotentialGain).toFixed(1));

  return `
    <div class="mb-2 flex-between flex-wrap" style="gap:10px;">
      <button class="btn btn-ghost btn-sm" data-nav="student/jobs">
        ${svgIcon('arrowLeft', 14)}
        <span>Quay lại danh sách gợi ý (${jobRecs.length} nhóm nghề)</span>
      </button>
      <span class="text-xs text-muted">Nguồn đối chiếu: <strong>${escapeHtml(activeTr?.fileName || 'PDF')}</strong></span>
    </div>

    <!-- Banner Kết luận tổng thể -->
    <div class="verdict-banner ${rec.verdict.status} mb-3">
      <div class="flex-between flex-wrap" style="gap:16px;">
        <div style="flex:1;min-width:260px;">
          <div class="flex-center flex-wrap mb-1" style="gap:6px;">
            <span class="badge ${rec.verdict.cls}">${escapeHtml(rec.verdict.label)}</span>
            <span class="badge badge-slate tabular-nums">Hạng #${rec.rank} / ${jobRecs.length} toàn trường</span>
            <span class="text-xs text-muted">Đối chiếu ${rec.role.jdCount} JD</span>
          </div>
          <h1 class="page-title" style="margin-top:4px;">${escapeHtml(rec.role.title)}</h1>
          <p class="text-sm text-secondary" style="margin:8px 0 0;line-height:1.65;">
            <strong>Tóm tắt đánh giá:</strong> ${escapeHtml(rec.verdictSummary)}
          </p>
        </div>
        <div style="text-align:right;flex-shrink:0;">
          <div class="tabular-nums" style="font-size:46px;font-weight:800;line-height:1;color:${rec.verdict.accent};">${rec.fitScore}%</div>
          <div class="text-xs text-muted font-bold mt-1">Độ phù hợp xác định</div>
        </div>
      </div>

      <div class="grid-4 mt-3" style="gap:10px;">
        <div class="stat-tile">
          <div class="text-xs text-muted font-bold">KỸ NĂNG CỐT LÕI ĐẠT</div>
          <div class="tabular-nums" style="font-size:18px;font-weight:800;color:${rec.essentialCoveragePct >= 60 ? 'var(--emerald)' : 'var(--vlu-red)'};">${rec.essentialMetCount}/${rec.essentialTotal} (${rec.essentialCoveragePct}%)</div>
        </div>
        <div class="stat-tile">
          <div class="text-xs text-muted font-bold">TRỌNG SỐ ĐẠT / TỔNG</div>
          <div class="tabular-nums" style="font-size:18px;font-weight:800;color:var(--blue);">${rec.earnedWeight} / ${rec.totalWeight}</div>
        </div>
        <div class="stat-tile">
          <div class="text-xs text-muted font-bold">ĐIỂM HỤT DO THIẾU CỐT LÕI</div>
          <div class="tabular-nums" style="font-size:18px;font-weight:800;color:var(--vlu-red);">-${rec.lostEssentialPct}% Fit</div>
        </div>
        <div class="stat-tile">
          <div class="text-xs text-muted font-bold">SAU KHI BÙ TOP 3 KỸ NĂNG</div>
          <div class="tabular-nums" style="font-size:18px;font-weight:800;color:var(--emerald);">${rec.fitScore}% → ${projectedTop3Fit}%</div>
        </div>
      </div>
    </div>

    <!-- Hai cột căn cứ Phù hợp vs Chưa phù hợp -->
    <div class="grid-2 mb-3">
      <div class="card">
        <div class="section-header">
          <h2 class="section-title" style="margin:0;color:var(--emerald);">${svgIcon('check', 16)} Lý do phù hợp (${rec.suitabilityReasons.length})</h2>
          <span class="badge badge-emerald">Cộng điểm</span>
        </div>
        ${rec.suitabilityReasons.length === 0 ? `
          <div class="inset-panel text-sm text-muted">
            Chưa có kỹ năng nào trong PDF đạt ngưỡng ≥ 65% yêu cầu của vị trí này.
          </div>
        ` : `
          <div class="stack-sm">
            ${rec.suitabilityReasons.map(r => `
              <div class="evidence-reason-card pro">
                <div class="flex-between flex-wrap" style="gap:6px;">
                  <strong class="text-sm">${escapeHtml(r.reasonTitle)}</strong>
                  <span class="badge badge-emerald tabular-nums">+${r.fitContributionPct}% Fit</span>
                </div>
                <div class="flex-center flex-wrap mt-1" style="gap:4px;">
                  <button class="cite-chip cite-ksa" data-cite="KSA:${r.skillId}">[KSA:${r.skillId}]</button>
                  ${r.basisClo ? `<button class="cite-chip cite-clo" data-cite="CLO:${escapeHtml(r.basisClo.cloId)}">[CLO:${escapeHtml(r.basisClo.cloId)}]</button>` : ''}
                  ${r.sampleJdId ? `<button class="cite-chip cite-jd" data-cite="${escapeHtml(r.sampleJdId)}">[${escapeHtml(r.sampleJdId)}]</button>` : ''}
                </div>
                <div class="basis-list">
                  <div class="basis-item"><span class="basis-tag">PDF</span><span>${escapeHtml(r.basisTranscript)}</span></div>
                  ${r.basisClo ? `<div class="basis-item"><span class="basis-tag">CLO</span><span>"${escapeHtml(r.basisClo.cloText)}"</span></div>` : ''}
                  <div class="basis-item"><span class="basis-tag">JD</span><span>${escapeHtml(r.basisMarket)}</span></div>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>

      <div class="card">
        <div class="section-header">
          <h2 class="section-title" style="margin:0;color:var(--vlu-red);">${svgIcon('alert', 16)} Rào cản &amp; Điểm thiếu (${rec.nonSuitabilityReasons.length})</h2>
          <span class="badge badge-crimson">Trừ điểm</span>
        </div>
        ${rec.nonSuitabilityReasons.length === 0 ? `
          <div class="inset-panel inset-panel-emerald text-emerald">
            Bảng điểm PDF của bạn không có khoảng trống kỹ năng đáng kể nào cho vị trí này.
          </div>
        ` : `
          <div class="stack-sm">
            ${rec.nonSuitabilityReasons.map(g => `
              <div class="evidence-reason-card ${g.failureType === 'missing_course' ? 'con' : 'con-warn'}">
                <div class="flex-between flex-wrap" style="gap:6px;">
                  <strong class="text-sm text-crimson">${escapeHtml(g.reasonTitle)}</strong>
                  <span class="badge badge-crimson tabular-nums">-${g.fitPenaltyPct}% Fit</span>
                </div>
                <div class="flex-center flex-wrap mt-1" style="gap:4px;">
                  <span class="badge ${g.failureType === 'missing_course' ? 'badge-crimson' : 'badge-amber'}">${escapeHtml(g.failureLabel)}</span>
                  ${g.essential ? `<span class="badge badge-crimson">Cốt lõi</span>` : `<span class="badge badge-slate">Bổ trợ</span>`}
                  <button class="cite-chip cite-ksa" data-cite="KSA:${g.skillId}">[KSA:${g.skillId}]</button>
                  ${g.basisClo ? `<button class="cite-chip cite-clo" data-cite="CLO:${escapeHtml(g.basisClo.cloId)}">[CLO:${escapeHtml(g.basisClo.cloId)}]</button>` : ''}
                  ${g.sampleJdId ? `<button class="cite-chip cite-jd" data-cite="${escapeHtml(g.sampleJdId)}">[${escapeHtml(g.sampleJdId)}]</button>` : ''}
                </div>
                <div class="basis-list">
                  <div class="basis-item"><span class="basis-tag">PDF</span><span>${escapeHtml(g.basisTranscript)}</span></div>
                  <div class="basis-item"><span class="basis-tag">JD</span><span>${escapeHtml(g.basisMarket)}</span></div>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    </div>

    <!-- Cơ sở 3 tầng minh bạch -->
    <div class="card card-soft mb-3">
      <h2 class="section-title" style="margin-bottom:10px;">Cơ sở phương pháp luận 3 tầng (XAI)</h2>
      <div class="grid-3" style="gap:12px;">
        <div class="stat-tile" style="background:var(--surface);">
          <div class="text-xs font-bold text-crimson mb-1">1. BẢNG ĐIỂM PDF ĐẦU VÀO</div>
          <p class="text-xs text-secondary" style="margin:0;">
            Trích xuất từ <strong>${escapeHtml(activeTr?.fileName || 'PDF')}</strong> (${ctx.transcriptSummary.totalCourses} môn, GPA ${ctx.transcriptSummary.gpa10}/10). Quy đổi: <code class="mono">(Điểm/10) × Mức CLO × Bloom</code>.
          </p>
        </div>
        <div class="stat-tile" style="background:var(--surface);">
          <div class="text-xs font-bold text-blue mb-1">2. CHUẨN ĐẦU RA CLO &amp; ESCO</div>
          <p class="text-xs text-secondary" style="margin:0;">
            Ánh xạ qua <strong>${state.courses.reduce((s, c) => s + (c.clos?.length || 0), 0)} CLO</strong> và chuẩn hóa sang <strong>${(state.skills || []).length} kỹ năng quốc tế</strong> có Giảng viên thẩm định (HITL).
          </p>
        </div>
        <div class="stat-tile" style="background:var(--surface);">
          <div class="text-xs font-bold text-emerald mb-1">3. CÔNG THỨC XÁC ĐỊNH &amp; ${rec.role.jdCount > 0 ? `${rec.role.jdCount} JD THẬT` : 'KHUNG CHUẨN ESCO/O*NET'}</div>
          <p class="text-xs text-secondary" style="margin:0;">
            <code class="mono">Fit = 100 × Σ(w_k × min(1, P_k/R_k)) / Σw_k</code> với trọng số cốt lõi <strong>×${state.config.essentialWeight}</strong>, bổ trợ <strong>×${state.config.optionalWeight}</strong>.${rec.role.jdCount === 0 ? ' <strong>Chưa có dữ liệu JD, yêu cầu lấy theo khung chuẩn ESCO/O*NET.</strong>' : ''}
          </p>
        </div>
      </div>
    </div>

    <div class="grid-sidebar-right">
      <div class="stack-md">
        <div class="card">
          <h2 class="section-title">Bảng đối chiếu từng kỹ năng</h2>
          <p class="text-xs text-muted" style="margin:-6px 0 14px;">
            Thanh màu là năng lực hiện có của bạn (0–3.0), <strong style="color:#EA580C;">vạch cam</strong> là chuẩn yêu cầu từ doanh nghiệp.
          </p>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Kỹ năng chuẩn</th>
                  <th style="width:70px;">% JD</th>
                  <th style="width:92px;">Tác động</th>
                  <th style="width:200px;">Bạn / Yêu cầu</th>
                </tr>
              </thead>
              <tbody>
                ${rec.skillComparisons.map(sc => {
    const eqSource = (sc.sources || []).find(s => s.viaEquivalent);
    const eqMeta = eqSource?.viaEquivalent || null;
    const cosText = eqMeta ? Number(eqMeta.cos).toFixed(2).replace('.', ',') : '';
    return `
                  <tr>
                    <td>
                      <div class="flex-center flex-wrap" style="gap:5px;">
                        <strong class="text-sm">${escapeHtml(sc.skill.nameVi || sc.skill.nameEn || sc.skillId)}</strong>
                        ${sc.essential ? `<span class="badge badge-crimson">Cốt lõi</span>` : `<span class="badge badge-slate">Bổ trợ</span>`}
                      </div>
                      ${eqMeta ? `
                        <div class="text-xs mt-1" style="color:var(--blue);">
                          Đạt nhờ kỹ năng tương đương: <strong>${escapeHtml(eqMeta.fromName)}</strong> (độ giống ${cosText})
                        </div>
                      ` : ''}
                      <div class="text-xs text-muted mt-1">
                        <button class="cite-chip cite-ksa" data-cite="KSA:${sc.skillId}">[KSA:${sc.skillId}]</button>
                        ${sc.sources[0]?.cloId ? `<button class="cite-chip cite-clo" data-cite="CLO:${sc.sources[0].cloId}">[CLO:${sc.sources[0].cloId}]</button>` : (eqMeta ? `<button class="cite-chip cite-ksa" data-cite="KSA:${escapeHtml(eqMeta.fromSkillId)}">[KSA:${escapeHtml(eqMeta.fromSkillId)}]</button>` : '<span class="text-xs text-crimson">Chưa có HP rèn</span>')}
                      </div>
                    </td>
                    <td class="font-bold text-sm">${sc.prevalence}%</td>
                    <td>
                      <div class="text-xs text-emerald font-bold">+${sc.fitContributionPct}%</div>
                      ${sc.fitGainIfClosed > 0 ? `<div class="text-xs text-crimson font-bold">-${sc.fitGainIfClosed}%</div>` : ''}
                    </td>
                    <td>
                      ${renderSkillRequirementBar(sc.currentLevel, sc.requiredLevel)}
                      <div class="flex-between text-xs mt-1">
                        <span class="mono"><strong>${sc.currentLevel.toFixed(1)}</strong> / ${sc.requiredLevel.toFixed(1)}</span>
                        ${sc.status === 'met'
        ? `<span class="text-emerald font-bold">Đạt</span>`
        : sc.status === 'missing_course'
          ? `<span class="text-crimson font-bold">Thiếu</span>`
          : `<span class="text-crimson font-bold">Hụt ${sc.gap.toFixed(1)}</span>`}
                      </div>
                    </td>
                  </tr>
                `;
  }).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <h2 class="section-title">Tin tuyển dụng tham chiếu</h2>
          <div class="list-divided">
            ${(rec.role.sampleJDs || []).length === 0 ? `
              <div class="inset-panel inset-panel-amber text-sm text-secondary">
                <strong>Chưa có dữ liệu JD, yêu cầu lấy theo khung chuẩn ESCO/O*NET.</strong>
              </div>
            ` : (rec.role.sampleJDs || []).map(jd => `
              <div class="list-row">
                <div class="flex-between mb-1" style="gap:6px;">
                  <strong>${escapeHtml(jd.title)}</strong>
                  <button class="cite-chip cite-jd" data-cite="${escapeHtml(jd.id)}">[${escapeHtml(jd.id)}]</button>
                </div>
                <div class="text-xs text-muted mb-1">
                  ${escapeHtml(jd.company || jd.source)}${jd.level ? ` · ${escapeHtml(jd.level)}` : ''}${jd.salary ? ` · <strong>${escapeHtml(jd.salary)}</strong>` : ''}
                  ${jd.url ? ` · <a href="${escapeHtml(jd.url)}" target="_blank" rel="noopener noreferrer" class="text-blue font-bold">Tin gốc ↗</a>` : ''}
                </div>
                <p class="text-sm text-secondary" style="margin:0;">"${escapeHtml(jd.evidence)}"</p>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- Cột phải: Diễn giải AI & Hành động -->
      <div class="stack-md">
        <div class="card" style="border-color:var(--blue-border);">
          <div class="flex-between mb-1">
            <h2 class="section-title" style="margin:0;">Diễn giải AI có trích dẫn</h2>
            <span class="badge badge-blue">RAG</span>
          </div>
          <p class="text-xs text-muted" style="margin:4px 0 12px;">
            Tổng hợp lời giải thích tự nhiên bằng tiếng Việt kèm thẻ trích dẫn nguồn gốc bấm được.
          </p>

          ${aiExp ? `
            <div class="inset-panel text-sm" style="line-height:1.68;">
              ${formatGroundedMarkdown(aiExp.text)}
              <div class="text-xs text-muted mt-2" style="padding-top:8px;border-top:1px dashed var(--border);">
                Nguồn: <strong>${escapeHtml(String(aiExp.provider || '').replace(/\s*\(gemini-[^)]+\)/gi, ''))}</strong>
                ${aiExp.retrievalMode ? ` · Truy xuất: <strong>${aiExp.retrievalMode === 'hybrid' ? `Hybrid BM25 + e5 (${aiExp.retrievedCount || 0} mảnh)` : `BM25 (${aiExp.retrievedCount || 0} mảnh)`}</strong>` : ''}
              </div>
            </div>
            <button class="btn btn-sm mt-2" style="width:100%;" data-action="explain-job" data-role-id="${rec.role.id}">
              ${svgIcon('refresh', 13)} Tạo lại diễn giải
            </button>
          ` : `
            <button class="btn btn-primary" style="width:100%;" data-action="explain-job" data-role-id="${rec.role.id}" ${loadingExp ? 'disabled' : ''}>
              ${svgIcon('sparkles', 15)}
              <span>${loadingExp ? 'Đang truy xuất RAG...' : 'Tổng hợp diễn giải AI'}</span>
            </button>
          `}
        </div>

        <div class="card">
          <h2 class="section-title">Bước tiếp theo</h2>
          <p class="text-xs text-secondary" style="margin:0 0 12px;">
            ${rec.gaps.length > 0
      ? `Hoàn thiện <strong>${Math.min(3, rec.gaps.length)} kỹ năng ưu tiên</strong> sẽ nâng độ phù hợp từ <strong>${rec.fitScore}%</strong> lên khoảng <strong class="text-emerald">${projectedTop3Fit}%</strong>.`
      : `Hồ sơ của bạn đã sẵn sàng cho vị trí này.`}
          </p>
          <div class="stack-sm">
            <button class="btn btn-crimson" style="width:100%;" data-goto-roadmap="${rec.role.id}">
              ${svgIcon('map', 15)}
              <span>Lập lộ trình cải thiện</span>
            </button>
            <button class="btn btn-sm" style="width:100%;" data-ask-chatbot="Hãy phân tích chi tiết vì sao tôi ${rec.verdict.status === 'not_suitable' ? 'chưa phù hợp' : 'phù hợp hoặc còn thiếu gì'} với nghề ${escapeHtml(rec.role.shortTitle)} và dựa vào đâu?">
              ${svgIcon('messageSquare', 14)}
              <span>Hỏi Cố vấn AI về nghề này</span>
            </button>
            <button class="btn btn-sm btn-ghost" style="width:100%;" data-action="open-feedback-modal" data-target="Phân tích nghề: ${escapeHtml(rec.role.shortTitle)}">
              ${svgIcon('star', 14)}
              <span>Đánh giá độ thuyết phục</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

// === 5. LỘ TRÌNH HỌC TẬP CÁ NHÂN HÓA ===
export function renderStudentRoadmap(ctx) {
  const { user, hasConfirmedTranscript, jobRecs, roadmap } = ctx;
  if (!hasConfirmedTranscript) {
    return renderPdfRequiredGate(user, 'Lộ trình học tập cá nhân hóa');
  }

  const targetRoleId = user.targetRoleId || jobRecs[0]?.role.id;

  return `
    <div class="page-header">
      <div>
        <div class="page-eyebrow">${svgIcon('map', 14)}<span>Kế hoạch cải thiện khoảng trống kỹ năng</span></div>
        <h1 class="page-title">Lộ trình học tập cá nhân hóa</h1>
        <p class="page-subtitle">Học phần tự chọn VLU và tài nguyên thực hành đã được Giảng viên chuyên môn thẩm định cho từng kỹ năng bạn cần bù đắp.</p>
      </div>
      <div class="toolbar">
        <select class="select select-sm" style="min-width:265px;" id="roadmap-role-select">
          ${jobRecs.map(r => `<option value="${r.role.id}" ${r.role.id === targetRoleId ? 'selected' : ''}>${escapeHtml(r.role.title)} (${r.fitRounded}%)</option>`).join('')}
        </select>
        <button class="btn btn-sm" data-action="open-feedback-modal" data-target="Lộ trình học: ${escapeHtml(roadmap?.role?.shortTitle || 'Cá nhân hóa')}">
          ${svgIcon('star', 14)} Đánh giá lộ trình
        </button>
      </div>
    </div>

    ${roadmap ? `
      <div class="verdict-banner suitable mb-3">
        <div class="flex-between flex-wrap" style="gap:16px;">
          <div>
            <div class="text-xs font-bold text-muted" style="text-transform:uppercase;letter-spacing:0.05em;">Nghề mục tiêu</div>
            <h2 style="margin:4px 0;font-size:20px;font-weight:800;color:var(--heading);">${escapeHtml(roadmap.role.title)}</h2>
            <div class="text-sm text-secondary">
              Tiến độ: <strong>${roadmap.doneCount}/${roadmap.steps.length}</strong> bước hoàn thành · <strong>${roadmap.inProgressCount}</strong> đang học
            </div>
          </div>
          <div class="flex-center" style="gap:16px;">
            <div style="text-align:center;">
              <div class="text-xs text-muted">Hiện tại</div>
              <div class="tabular-nums" style="font-size:26px;font-weight:800;color:var(--heading);">${roadmap.effectiveFitNow}%</div>
            </div>
            <div style="color:var(--emerald);">${svgIcon('arrowRight', 20)}</div>
            <div style="text-align:center;">
              <div class="text-xs text-muted">Sau lộ trình</div>
              <div class="tabular-nums" style="font-size:30px;font-weight:800;color:var(--emerald);">${roadmap.projectedFitAfter}%</div>
            </div>
          </div>
        </div>
      </div>

      ${roadmap.steps.length === 0 ? `
        <div class="card" style="text-align:center;padding:40px;">
          <h2 class="text-emerald" style="margin:0 0 6px;font-size:17px;">Hồ sơ của bạn đã đáp ứng đầy đủ các kỹ năng yêu cầu!</h2>
          <p class="text-muted text-sm" style="margin:0;">Bạn có thể chọn thử vị trí nâng cao hơn ở danh sách phía trên.</p>
        </div>
      ` : Object.entries(roadmap.grouped).map(([semesterTitle, steps]) => `
        <div class="mb-3">
          <h2 class="section-title">${escapeHtml(semesterTitle)}</h2>
          <div class="grid-2">
            ${steps.map(step => `
              <div class="card" style="border-color:${step.status === 'done' ? 'var(--emerald-border)' : step.status === 'in_progress' ? 'var(--blue-border)' : 'var(--border)'};">
                <div class="flex-between mb-1">
                  <div class="flex-center">
                    <span class="badge ${step.essential ? 'badge-crimson' : 'badge-slate'}">Bước ${step.order}</span>
                    <span class="badge badge-emerald tabular-nums">+${step.fitGain}% Fit</span>
                  </div>
                  <select class="select select-sm" style="width:130px;" data-roadmap-status="${step.skillId}" data-role-id="${roadmap.role.id}">
                    <option value="not_started" ${step.status === 'not_started' ? 'selected' : ''}>Chưa làm</option>
                    <option value="in_progress" ${step.status === 'in_progress' ? 'selected' : ''}>Đang học</option>
                    <option value="done" ${step.status === 'done' ? 'selected' : ''}>Hoàn thành</option>
                  </select>
                </div>

                <h3 style="margin:8px 0 4px;font-size:15px;font-weight:800;color:var(--heading);">${escapeHtml(step.skill.nameVi)}</h3>
                <div class="text-xs text-muted mb-2 tabular-nums">
                  Mức hiện tại <strong>${step.currentLevel}</strong> → Mục tiêu <strong>${step.targetLevel}/3.0</strong> · ${step.prevalence}% JD yêu cầu
                </div>
                <p class="text-xs text-secondary" style="margin:0 0 12px;">${escapeHtml(step.skill.description)}</p>

                ${step.resources.length > 0 ? `
                  <div class="list-divided">
                    ${step.resources.map(res => `
                      <div class="list-row">
                        <div class="flex-between">
                          <span class="badge badge-blue">${escapeHtml(res.type)} · ${escapeHtml(res.duration)}</span>
                          <span class="text-xs text-emerald font-bold">GV thẩm định</span>
                        </div>
                        <div class="font-bold text-sm mt-1">
                          <a href="${escapeHtml(res.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(res.title)} ↗</a>
                        </div>
                        <div class="text-xs text-muted mt-1">${escapeHtml(res.provider)}</div>
                        ${res.vluElective ? `<div class="text-xs text-crimson font-bold mt-1">Học phần gợi ý VLU: ${escapeHtml(res.vluElective)}</div>` : ''}
                      </div>
                    `).join('')}
                  </div>
                ` : `
                  <div class="inset-panel text-xs text-muted">
                    Chưa có tài nguyên riêng trong thư viện. Hãy hỏi Cố vấn AI để nhận gợi ý đồ án thực hành.
                  </div>
                `}

                <div class="mt-2">
                  <button class="btn btn-xs" data-ask-chatbot="Tôi muốn cải thiện kỹ năng ${escapeHtml(step.skill.nameVi)} cho nghề ${escapeHtml(roadmap.role.shortTitle)} thì nên học lộ trình ra sao?">
                    ${svgIcon('sparkles', 12)} Hỏi Cố vấn AI về kỹ năng này
                  </button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `).join('')}
    ` : ''}
  `;
}

// === 6. CỐ VẤN AI HƯỚNG NGHIỆP (CHATBOT RAG) ===
export function renderStudentChatbot(ctx) {
  const { user, hasConfirmedTranscript, state, uiState, jobRecs, studentMemory, longitudinalProgress } = ctx;
  if (!hasConfirmedTranscript) {
    return renderPdfRequiredGate(user, 'Cố vấn AI Hướng nghiệp (RAG)');
  }

  const messages = state.chatHistory[user.id] || [];
  const isLiveAI = hasLiveAIConfigured(state.config);
  const activeProviderLabel = getActiveAIProviderLabel(state.config);
  const mem = normalizeStudentMemory(studentMemory);
  const brief = buildProactiveCompanionBrief(user, mem, longitudinalProgress, jobRecs);
  const suggestedPrompts = brief.prompts;

  return `
    <div class="page-header" style="margin-bottom:12px;padding-bottom:12px;gap:12px;align-items:center;">
      <div>
        <div class="page-eyebrow">${svgIcon('sparkles', 14)}<span>Cố vấn Đồng hành cá nhân hóa · Bằng chứng RAG</span></div>
        <h1 class="page-title" style="font-size:22px;">Cố vấn AI Hướng nghiệp</h1>
        <p class="page-subtitle" style="margin-top:3px;">Bấm vào thẻ <code class="mono">[CLO]</code> <code class="mono">[KSA]</code> <code class="mono">[JD]</code> để kiểm chứng nguồn gốc câu trả lời.</p>
      </div>
      <div class="toolbar">
        ${uiState.e5Health?.ok ? `
          <span class="badge badge-emerald" title="Truy xuất ngữ nghĩa kết hợp BM25 và vector multilingual-e5">
            ${svgIcon('layers', 12)} Hybrid BM25 + e5
          </span>
        ` : ''}
        <span class="badge ${isLiveAI ? 'badge-emerald' : 'badge-blue'}" title="Kết nối mô hình Google Gemini được Quản trị viên vận hành tập trung">
          ${svgIcon('cpu', 12)} ${isLiveAI ? escapeHtml(activeProviderLabel) : 'Chế độ RAG Cục bộ'}
        </span>
        <button class="btn btn-sm" data-action="open-feedback-modal" data-target="Chatbot RAG tư vấn hướng nghiệp">
          ${svgIcon('star', 14)} Đánh giá AI
        </button>
        ${messages.length > 0 ? `<button class="btn btn-sm" data-action="clear-chat">Xóa hội thoại</button>` : ''}
      </div>
    </div>

    <div class="chat-shell">
      <div class="chat-messages" id="chat-messages-box">
        ${messages.length === 0 ? `
          <div style="margin:auto;text-align:center;max-width:680px;padding:24px;">
            <div class="dropzone-icon" style="width:52px;height:52px;margin-bottom:14px;">${svgIcon('sparkles', 24)}</div>
            <h2 style="margin:0 0 8px;font-size:18px;font-weight:800;color:var(--heading);">${escapeHtml(brief.headline)}</h2>
            <p class="text-sm text-secondary" style="margin:0 0 18px;line-height:1.65;">
              ${escapeHtml(brief.message)}
            </p>
            <div class="flex flex-wrap" style="justify-content:center;gap:8px;">
              ${suggestedPrompts.map(q => `<button class="prompt-chip" data-ask-prompt="${escapeHtml(q)}">${escapeHtml(q)}</button>`).join('')}
            </div>
          </div>
        ` : `
          ${messages.map(m => `
            <div class="chat-bubble ${m.role}">
              ${m.role === 'ai' ? formatGroundedMarkdown(m.text) : escapeHtml(m.text)}
              ${m.role === 'ai' ? `
                <div class="chat-meta">
                  <span>Nguồn: <strong>${escapeHtml(String(m.provider || 'RAG Engine').replace(/\s*\(gemini-[^)]+\)/gi, ''))}</strong> · ${m.retrievedCount || 0} bằng chứng đối chiếu</span>
                  <span class="tabular-nums">${escapeHtml(m.time || '')}</span>
                </div>
                <div class="text-xs text-muted" style="margin-top:3px;opacity:0.85;">
                  ${m.retrievalMode === 'hybrid'
        ? `Truy xuất: Hybrid BM25 + e5 (${m.retrievedCount || 0} mảnh)`
        : `Truy xuất: BM25 (e5 chưa bật)`}
                </div>
              ` : ''}
            </div>
          `).join('')}
          ${uiState.chatLoading ? `<div class="chat-bubble ai text-muted">Đang kết nối trí nhớ đồng hành, truy xuất bằng chứng và tổng hợp lời khuyên...</div>` : ''}
        `}
      </div>

      ${messages.length > 0 ? `
        <div style="padding:8px 16px;border-top:1px solid var(--border);background:var(--surface-alt);display:flex;flex-wrap:wrap;gap:6px;flex-shrink:0;">
          ${suggestedPrompts.slice(0, 4).map(q => `<button class="prompt-chip" style="padding:5px 11px;text-align:left;" data-ask-prompt="${escapeHtml(q)}">${escapeHtml(q)}</button>`).join('')}
        </div>
      ` : ''}

      <form class="chat-composer" id="chat-form">
        <input id="chat-input" class="input" placeholder="Chia sẻ mục tiêu, nỗi lo hoặc hỏi về nghề phù hợp, lộ trình học..." autocomplete="off" ${uiState.chatLoading ? 'disabled' : ''} />
        <button type="submit" class="btn btn-crimson" ${uiState.chatLoading ? 'disabled' : ''}>
          <span>Gửi</span>
          ${svgIcon('arrowRight', 14)}
        </button>
      </form>
    </div>
  `;
}

// === 7. TÀI KHOẢN SINH VIÊN ===
export function renderStudentAccount(ctx) {
  const { user, state, hasConfirmedTranscript, transcriptSummary, competency, jobRecs } = ctx;
  const majors = state.majors || [];
  return `
    <div class="page-header">
      <div>
        <div class="page-eyebrow">${svgIcon('user', 14)}<span>Thông tin cá nhân &amp; Quyền riêng tư</span></div>
        <h1 class="page-title">Tài khoản Sinh viên</h1>
        <p class="page-subtitle">Quản lý Khoa / Ngành đào tạo, tóm tắt hồ sơ năng lực và xuất bản in Hồ sơ sinh viên.</p>
      </div>
      ${hasConfirmedTranscript ? `
        <button class="btn btn-crimson no-print" data-action="print-portfolio">
          ${svgIcon('printer', 15)}
          <span>Xuất Hồ sơ Năng lực (PDF)</span>
        </button>
      ` : ''}
    </div>

    <div class="grid-2">
      <div class="card">
        <h2 class="section-title">Thông tin sinh viên Văn Lang</h2>
        <form id="student-profile-form" class="stack-sm">
          <div class="field">
            <label>Họ và tên</label>
            <input class="input" name="name" value="${escapeHtml(user.name)}" required />
          </div>
          <div class="grid-2">
            <div class="field">
              <label>MSSV</label>
              <input class="input mono" name="mssv" value="${escapeHtml(user.mssv || '')}" required />
            </div>
            <div class="field">
              <label>Lớp hành chính</label>
              <input class="input" name="className" value="${escapeHtml(user.className || '')}" />
            </div>
          </div>
          <div class="field">
            <label>Ngành đào tạo chính thức VLU (64 ngành · 9 khối ngành)</label>
            <select class="select" name="majorId">
              ${renderMajorOptgroups(majors, user.majorId)}
            </select>
          </div>
          <div class="field">
            <label>Chuyên ngành cụ thể</label>
            <input class="input" name="major" value="${escapeHtml(user.major || '')}" />
          </div>
          <div class="field">
            <label>Email đăng nhập</label>
            <input class="input" value="${escapeHtml(user.email)}" disabled />
          </div>
          <button type="submit" class="btn btn-primary">Lưu thay đổi</button>
        </form>
      </div>

      <div class="stack-md">
        <div class="card">
          <h2 class="section-title">Tóm tắt Hồ sơ Năng lực</h2>
          ${!hasConfirmedTranscript ? `
            <div class="inset-panel">
              <div class="font-bold text-crimson mb-1">Chưa có dữ liệu bảng điểm</div>
              <p class="text-xs text-secondary" style="margin:0 0 12px;">Bạn cần tải lên và xác nhận Bảng điểm PDF để hệ thống xây dựng hồ sơ năng lực.</p>
              <button class="btn btn-crimson btn-sm" data-nav="student/transcript">Tải lên Bảng điểm PDF ${svgIcon('arrowRight', 13)}</button>
            </div>
          ` : `
            <div class="stack-sm text-sm">
              ${(() => {
      const mObj = majors.find(m => m.id === user.majorId);
      const sameMajorJobs = (jobRecs || []).filter(r => r.isSameMajor);
      const top1 = sameMajorJobs[0] || jobRecs[0] || null;
      return `
                ${mObj ? `
                  <div class="flex-between" style="gap:12px;align-items:flex-start;"><span style="flex-shrink:0;">Khối ngành</span><strong style="text-align:right;">${escapeHtml(mObj.block || '')}</strong></div>
                  <div class="flex-between" style="gap:12px;align-items:flex-start;"><span style="flex-shrink:0;">Mã ngành · Tên ngành</span><strong style="text-align:right;"><span class="mono">${escapeHtml(mObj.majorCode || '')}</span> · ${escapeHtml(mObj.name)}</strong></div>
                ` : ''}
                <div class="flex-between" style="gap:12px;align-items:flex-start;"><span style="flex-shrink:0;">Khoa đào tạo</span><strong style="text-align:right;">${escapeHtml(user.faculty)}</strong></div>
                <div class="flex-between" style="gap:12px;align-items:flex-start;"><span style="flex-shrink:0;">GPA tích lũy</span><strong class="tabular-nums" style="text-align:right;">${transcriptSummary.gpa10}/10 (Hệ 4: ${transcriptSummary.gpa4})</strong></div>
                <div class="flex-between" style="gap:12px;align-items:flex-start;"><span style="flex-shrink:0;">Kỹ năng chuẩn đạt được</span><strong class="tabular-nums" style="text-align:right;">${competency.acquiredSkills.length} kỹ năng</strong></div>
                <div class="flex-between" style="gap:12px;align-items:flex-start;"><span style="flex-shrink:0;">Nghề phù hợp #1</span><strong class="text-emerald" style="text-align:right;">${escapeHtml(top1?.role.title || '')} (${top1?.fitRounded || 0}%)</strong></div>
                <div class="flex-between" style="gap:12px;align-items:flex-start;"><span style="flex-shrink:0;">Khung tham chiếu</span><strong style="text-align:right;">${(state.skills || []).length} kỹ năng quốc tế</strong></div>
              `;
    })()}
            </div>
          `}
        </div>

        <div class="card card-crimson">
          <h2 class="section-title" style="color:var(--vlu-red);">${svgIcon('shield', 16)} Cam kết bảo vệ quyền riêng tư</h2>
          <p class="text-sm text-secondary" style="margin:0;line-height:1.65;">
            Hệ thống tự động ẩn danh hóa thông tin định danh cá nhân (PII Stripping): Họ tên, MSSV, Email và ngày sinh được lọc bỏ khi đọc bảng điểm PDF và tuyệt đối không truyền lên mô hình AI bên ngoài.
          </p>
        </div>
      </div>
    </div>
  `;
}

// === 8. ĐÁNH GIÁ & PHẢN HỒI HỆ THỐNG (SINH VIÊN) ===
export function renderStudentFeedback(ctx) {
  const { user, state, jobRecs, uiState } = ctx;
  const myFeedbacks = (state.feedbacks || []).filter(fb => fb.studentId === user.id);
  const selectedRating = Number(uiState.studentFbRating || 5);
  const ratingLabels = {
    5: 'Rất hài lòng — Chính xác và hữu ích',
    4: 'Hài lòng — Khá sát với năng lực thực tế',
    3: 'Bình thường — Cần cải thiện thêm chi tiết',
    2: 'Chưa hài lòng — Kết quả còn chưa sát',
    1: 'Không hài lòng — Cần điều chỉnh nhiều'
  };

  const topRoles = (jobRecs || []).filter(r => r.isSameMajor).slice(0, 3);
  const topicOptions = [
    ...topRoles.map(r => `Gợi ý nghề: ${r.role.shortTitle}`),
    'Giải thích XAI & Trích dẫn nguồn [CLO/KSA/JD]',
    'Cố vấn AI (Chatbot RAG)',
    'Lộ trình học tập cá nhân hóa',
    'Đọc Bảng điểm PDF & Hồ sơ năng lực',
    'Trải nghiệm giao diện & Tính năng hệ thống'
  ];

  return `
    <div class="page-header">
      <div>
        <div class="page-eyebrow">${svgIcon('star', 14)}<span>Đóng góp cải thiện chất lượng AI &amp; Tư vấn</span></div>
        <h1 class="page-title">Đánh giá &amp; Phản hồi hệ thống</h1>
        <p class="page-subtitle">Gửi nhận xét của bạn về độ chính xác gợi ý nghề nghiệp, trích dẫn CLO, Cố vấn AI hoặc trải nghiệm sử dụng. Phản hồi sẽ được chuyển trực tiếp tới Giảng viên và Quản trị viên hệ thống.</p>
      </div>
      <span class="badge badge-blue tabular-nums">Bạn đã gửi ${myFeedbacks.length} đánh giá</span>
    </div>

    <div class="grid-split-equal">
      <!-- Cột trái: Biểu mẫu gửi đánh giá mới -->
      <div class="card">
        <h2 class="section-title">Gửi đánh giá mới</h2>
        <form id="student-feedback-form" class="stack-sm">
          <div class="field">
            <label for="stu-fb-target">Nội dung / Tính năng muốn đánh giá *</label>
            <select class="select" id="stu-fb-target" name="target">
              ${topicOptions.map(opt => `<option value="${escapeHtml(opt)}">${escapeHtml(opt)}</option>`).join('')}
            </select>
          </div>

          <div class="field">
            <label>Mức độ hài lòng (chọn từ 1 đến 5 sao) *</label>
            <input type="hidden" name="rating" id="stu-fb-rating-input" value="${selectedRating}" />
            <div class="toolbar" role="radiogroup" aria-label="Chọn số sao đánh giá">
              ${[1, 2, 3, 4, 5].map(star => `
                <button
                  type="button"
                  class="btn btn-sm ${selectedRating === star ? 'btn-crimson' : ''}"
                  data-fb-star="${star}"
                  aria-pressed="${selectedRating === star}"
                >
                  <span style="letter-spacing:0.5px;">${star} ★</span>
                </button>
              `).join('')}
            </div>
            <div class="text-xs text-muted mt-1" id="stu-fb-rating-label">
              <strong style="color:var(--amber);letter-spacing:1px;">${'★'.repeat(selectedRating)}${'☆'.repeat(5 - selectedRating)}</strong> · ${ratingLabels[selectedRating]}
            </div>
          </div>

          <div class="field">
            <label for="stu-fb-comment">Nhận xét chi tiết *</label>
            <textarea
              class="textarea"
              id="stu-fb-comment"
              name="comment"
              rows="4"
              required
              placeholder="Ví dụ: Gợi ý vị trí nghề sát với điểm học phần, phần trích dẫn [CLO] rõ ràng, hoặc đề xuất tính năng bạn muốn cải thiện..."
            ></textarea>
          </div>

          <button type="submit" class="btn btn-crimson">
            ${svgIcon('star', 15)}
            <span>Gửi đánh giá ngay</span>
          </button>
        </form>
      </div>

      <!-- Cột phải: Lịch sử đánh giá đã gửi -->
      <div class="card">
        <div class="section-header">
          <h2 class="section-title" style="margin:0;">Lịch sử đánh giá của bạn (${myFeedbacks.length})</h2>
          <span class="badge badge-slate">${escapeHtml(user.id)}</span>
        </div>

        ${myFeedbacks.length === 0 ? `
          <div class="inset-panel text-sm text-muted">
            Bạn chưa gửi đánh giá nào. Hãy chia sẻ trải nghiệm ở biểu mẫu bên trái để Giảng viên và Quản trị viên cải thiện hệ thống tốt hơn.
          </div>
        ` : `
          <div class="list-divided">
            ${myFeedbacks.map(fb => `
              <div class="list-row">
                <div class="flex-between flex-wrap mb-1" style="gap:6px;">
                  <strong class="text-sm" style="color:var(--heading);">${escapeHtml(fb.target)}</strong>
                  <div class="flex-center" style="gap:6px;">
                    <span style="color:var(--amber);font-weight:700;letter-spacing:1px;">${'★'.repeat(fb.rating)}${'☆'.repeat(5 - fb.rating)}</span>
                    <span class="badge ${fb.status === 'reviewed' ? 'badge-emerald' : 'badge-blue'}">
                      ${fb.status === 'reviewed' ? 'Đã ghi nhận' : 'Đã gửi'}
                    </span>
                  </div>
                </div>
                <p class="text-sm text-secondary" style="margin:4px 0 6px;line-height:1.6;">"${escapeHtml(fb.comment)}"</p>
                <div class="text-xs text-muted tabular-nums">${escapeHtml(fb.createdAt)}</div>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    </div>
  `;
}
