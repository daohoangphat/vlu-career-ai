// Toàn bộ 5 màn hình dành cho vai trò GIẢNG VIÊN (Chuyên gia Thẩm định Học thuật — HITL):
// 1. Bảng điều khiển Giảng viên (Tiến độ thẩm định theo học phần)
// 2. Duyệt CLO → Kỹ năng chuẩn (Chấp nhận, Hiệu chỉnh, Từ chối, Bổ sung kỹ năng)
// 3. Duyệt JD → Kỹ năng chuẩn (Kiểm định & lọc nhiễu các trích xuất JD)
// 4. Tài nguyên & Học phần gợi ý cho Lộ trình học tập
// 5. Phản hồi sinh viên & Đánh giá chất lượng XAI

import { escapeHtml, svgIcon } from '../components/layout.js';

// === 1. BẢNG ĐIỀU KHIỂN GIẢNG VIÊN ===
export function renderExpertOverview(ctx) {
  const { state } = ctx;
  const majorById = Object.fromEntries((state.majors || []).map(m => [m.id, m]));
  const activeClosMap = (state.cloMappings || []).filter(m => m.status !== 'deprecated');
  const cloApproved = activeClosMap.filter(m => m.status === 'approved').length;
  const cloPending = activeClosMap.filter(m => m.status === 'pending').length;
  const cloRejected = activeClosMap.filter(m => m.status === 'rejected').length;
  const totalReviewed = cloApproved + cloRejected;
  const precisionPct = totalReviewed > 0 ? Math.round((cloApproved / totalReviewed) * 100) : 100;
  const jdPending = state.jdMappings.filter(m => m.status === 'pending').length;
  const avgRating = state.feedbacks.length
    ? (state.feedbacks.reduce((s, f) => s + f.rating, 0) / state.feedbacks.length).toFixed(1)
    : '5.0';

  return `
    <div class="page-header">
      <div>
        <div class="page-eyebrow">${svgIcon('checkSquare', 14)}<span>Hội đồng Chuyên môn · Thẩm định Học thuật (HITL)</span></div>
        <h1 class="page-title">Bảng điều khiển Giảng viên</h1>
        <p class="page-subtitle">Thẩm định ánh xạ CLO → Kỹ năng và kiểm định chất lượng trích xuất JD đa ngành. Mọi quyết định duyệt cập nhật tức thì vào hồ sơ năng lực sinh viên.</p>
      </div>
      <div class="toolbar">
        <button class="btn btn-sm" data-nav="expert/equivalences">
          ${svgIcon('layers', 14)}
          <span>Kỹ năng tương đương (${(state.skillEquivalences || []).filter(x => x.status !== 'rejected').length})</span>
        </button>
        <button class="btn btn-sm" data-nav="expert/jd">
          ${svgIcon('filter', 14)}
          <span>Duyệt JD (${jdPending} chờ)</span>
        </button>
        <button class="btn btn-crimson btn-sm" data-nav="expert/clo">
          ${svgIcon('checkSquare', 14)}
          <span>Duyệt CLO ngay (${cloPending} chờ)</span>
        </button>
      </div>
    </div>

    <div class="grid-4 mb-3">
      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Ánh xạ CLO đã duyệt</span>
          <span class="kpi-icon emerald">${svgIcon('check', 15)}</span>
        </div>
        <div class="kpi-value emerald">${cloApproved}</div>
        <div class="kpi-meta">Trên tổng ${state.cloMappings.length} đề xuất đa ngành</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">CLO đang chờ duyệt</span>
          <span class="kpi-icon amber">${svgIcon('alert', 15)}</span>
        </div>
        <div class="kpi-value amber">${cloPending}</div>
        <div class="kpi-meta">${jdPending} ánh xạ JD cũng đang chờ kiểm định</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Độ chính xác AI (Precision)</span>
          <span class="kpi-icon blue">${svgIcon('award', 15)}</span>
        </div>
        <div class="kpi-value blue">${precisionPct}%</div>
        <div class="kpi-meta">${cloRejected} đề xuất sai ngữ cảnh đã loại bỏ</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Tài nguyên &amp; Phản hồi</span>
          <span class="kpi-icon">${svgIcon('book', 15)}</span>
        </div>
        <div class="kpi-value">${state.resources.length} <span style="font-size:14px;color:var(--text-muted);font-weight:600;">tài liệu</span></div>
        <div class="kpi-meta">Đánh giá sinh viên: <strong>${avgRating} / 5.0</strong></div>
      </div>
    </div>

    <div class="card">
      <div class="section-header">
        <div>
          <h3 class="section-title" style="margin:0;">Tiến độ thẩm định theo ${state.courses.length} học phần</h3>
          <div class="text-xs text-muted mt-1">Chọn học phần để mở trực tiếp bàn duyệt chuẩn đầu ra (CLO)</div>
        </div>
        <button class="btn btn-xs" data-nav="expert/resources">Quản lý tài nguyên lộ trình</button>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Mã HP</th>
              <th>Tên học phần</th>
              <th>Khoa / Ngành</th>
              <th style="width:76px;">Số CLO</th>
              <th style="width:92px;">Đã duyệt</th>
              <th style="width:105px;">Chờ duyệt</th>
              <th style="width:116px;">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${state.courses.map(c => {
    const ids = new Set(c.clos.map(x => x.id));
    const maps = state.cloMappings.filter(m => ids.has(m.cloId) && m.status !== 'deprecated');
    const app = maps.filter(m => m.status === 'approved').length;
    const pen = maps.filter(m => m.status === 'pending').length;
    const isAll = c.majorId === 'ALL';
    const mj = majorById[c.majorId];
    return `
                <tr>
                  <td class="mono font-bold">${escapeHtml(c.code)}</td>
                  <td>
                    <div class="font-bold" style="color:var(--heading);">${escapeHtml(c.name)}</div>
                    ${c.group ? `<div class="text-xs text-muted mt-1">${escapeHtml(c.group)}</div>` : ''}
                  </td>
                  <td>
                    ${isAll
                      ? `<span class="badge badge-emerald" title="Học phần bắt buộc chung cho tất cả khối ngành trong trường">Toàn trường (Bắt buộc)</span>`
                      : `<span class="badge badge-purple">${escapeHtml(mj ? mj.shortName : 'Đa ngành')}</span>`}
                  </td>
                  <td>${c.clos.length}</td>
                  <td><span class="badge badge-emerald">${app}</span></td>
                  <td>${pen > 0 ? `<span class="badge badge-amber">${pen} chờ</span>` : `<span class="text-xs text-muted">Hoàn tất</span>`}</td>
                  <td>
                    <button class="btn btn-xs btn-primary" data-expert-course="${c.code}">Duyệt HP ${svgIcon('arrowRight', 12)}</button>
                  </td>
                </tr>
              `;
  }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// === 2. DUYỆT CLO -> KỸ NĂNG CHUẨN ===
export function renderExpertCloReview(ctx) {
  const { state, uiState } = ctx;
  const skillsById = Object.fromEntries((state.skills || []).map(s => [s.id, s]));
  const courseFilter = uiState.expCourseFilter || 'ALL';
  const statusFilter = uiState.expStatusFilter || 'pending';
  const lowConfOnly = !!uiState.expLowConfOnly;

  const allClos = [];
  let unmappedClosCount = 0;
  for (const c of state.courses) {
    for (const clo of c.clos) {
      const allMaps = state.cloMappings.filter(m => m.cloId === clo.id);
      const activeMaps = allMaps.filter(m => m.status !== 'deprecated');
      const mappings = statusFilter === 'deprecated' ? allMaps.filter(m => m.status === 'deprecated') : activeMaps;
      if (activeMaps.length === 0) unmappedClosCount++;
      if (courseFilter !== 'ALL' && c.code !== courseFilter) continue;
      const matchesStatus = statusFilter === 'ALL'
        ? activeMaps.length > 0
        : statusFilter === 'unmapped'
          ? activeMaps.length === 0
          : statusFilter === 'deprecated'
            ? mappings.length > 0
            : activeMaps.some(m => m.status === statusFilter);
      const matchesConf = !lowConfOnly || mappings.some(m => m.confidence < 0.82);
      if (matchesStatus && matchesConf) {
        allClos.push({ ...clo, courseCode: c.code, courseName: c.name, courseMajorId: c.majorId, courseGroup: c.group || '', mappings });
      }
    }
  }

  let curIdx = uiState.expCloIndex || 0;
  if (curIdx >= allClos.length) curIdx = 0;
  if (curIdx < 0) curIdx = Math.max(0, allClos.length - 1);
  const currentClo = allClos[curIdx] || null;
  const aiBusy = !!uiState.expAiSuggesting;

  return `
    <div class="page-header">
      <div>
        <div class="page-eyebrow">${svgIcon('checkSquare', 14)}<span>Bàn thẩm định học thuật (HITL)</span></div>
        <h1 class="page-title">Thẩm định CLO → Kỹ năng chuẩn</h1>
        <p class="page-subtitle">Xem xét đề xuất kỹ năng từ AI cho từng chuẩn đầu ra học phần. Chấp nhận, hiệu chỉnh mức độ (1–3) hoặc từ chối đề xuất sai ngữ cảnh.</p>
      </div>
      <div class="toolbar">
        <button class="btn btn-primary btn-sm" data-action="ai-suggest-unmapped-clos" ${aiBusy ? 'disabled' : ''}>
          ${svgIcon('sparkles', 14)}
          <span id="exp-ai-suggest-btn-label">${aiBusy ? escapeHtml(uiState.expAiSuggestProgress || 'Đang chạy e5...') : `AI đề xuất cho CLO chưa có ánh xạ${unmappedClosCount > 0 ? ` (${unmappedClosCount})` : ''}`}</span>
        </button>
        <span class="badge badge-emerald">${svgIcon('check', 12)} Đồng bộ tức thì vào hồ sơ sinh viên</span>
      </div>
    </div>

    <!-- Thanh bộ lọc -->
    <div class="card card-compact mb-3">
      <div class="toolbar">
        <select class="select select-sm" style="width:270px;" id="exp-course-filter">
          <option value="ALL" ${courseFilter === 'ALL' ? 'selected' : ''}>Tất cả học phần (${state.courses.length} HP)</option>
          ${state.courses.map(c => `<option value="${c.code}" ${courseFilter === c.code ? 'selected' : ''}>${escapeHtml(c.code)} · ${escapeHtml(c.name)}</option>`).join('')}
        </select>

        <select class="select select-sm" style="width:185px;" id="exp-status-filter">
          <option value="pending" ${statusFilter === 'pending' ? 'selected' : ''}>Chờ duyệt</option>
          <option value="unmapped" ${statusFilter === 'unmapped' ? 'selected' : ''}>Chưa có ánh xạ (${unmappedClosCount})</option>
          <option value="ALL" ${statusFilter === 'ALL' ? 'selected' : ''}>Tất cả trạng thái</option>
          <option value="approved" ${statusFilter === 'approved' ? 'selected' : ''}>Đã duyệt</option>
          <option value="rejected" ${statusFilter === 'rejected' ? 'selected' : ''}>Đã từ chối</option>
          <option value="deprecated" ${statusFilter === 'deprecated' ? 'selected' : ''}>Mã cũ (deprecated)</option>
        </select>

        <label class="flex-center text-sm text-secondary" style="cursor:pointer;">
          <input type="checkbox" id="exp-lowconf-toggle" ${lowConfOnly ? 'checked' : ''} />
          Chỉ hiện độ tin cậy thấp (&lt; 0.82)
        </label>

        <span class="badge badge-slate tabular-nums" style="margin-left:auto;">${allClos.length} CLO phù hợp</span>
      </div>
    </div>

    ${!currentClo ? `
      <div class="card" style="text-align:center;padding:48px 24px;">
        <div class="dropzone-icon" style="width:52px;height:52px;margin-bottom:14px;color:var(--emerald);">${svgIcon('check', 24)}</div>
        <h3 style="margin:0 0 6px;color:var(--heading);">Không còn CLO nào khớp bộ lọc hiện tại</h3>
        <p class="text-muted text-sm" style="margin:0 0 16px;">Bạn đã hoàn thành toàn bộ danh sách chờ duyệt hoặc có thể chuyển bộ lọc sang "Tất cả trạng thái".</p>
        <button class="btn btn-primary btn-sm" data-reset-exp-filter>Xem tất cả CLO</button>
      </div>
    ` : `
      <div class="grid-split-equal">
        <!-- Cột trái: Thông tin CLO -->
        <div class="card">
          <div class="flex-between mb-2">
            <span class="badge badge-slate tabular-nums">CLO ${curIdx + 1} / ${allClos.length}</span>
            <div class="toolbar">
              <button class="btn btn-sm" data-exp-step="${curIdx - 1}" ${curIdx <= 0 ? 'disabled' : ''}>${svgIcon('arrowLeft', 13)} Trước</button>
              <button class="btn btn-primary btn-sm" data-exp-step="${curIdx + 1}" ${curIdx >= allClos.length - 1 ? 'disabled' : ''}>Tiếp ${svgIcon('arrowRight', 13)}</button>
            </div>
          </div>

          <div class="flex-center flex-wrap mt-2" style="gap:6px;">
            <span class="text-xs text-muted font-bold">${escapeHtml(currentClo.courseName)} (${escapeHtml(currentClo.courseCode)})</span>
            ${currentClo.courseMajorId === 'ALL'
              ? `<span class="badge badge-emerald" style="font-size:10.5px;">Toàn trường (Bắt buộc)</span>`
              : ''}
          </div>
          <div class="mono font-bold text-blue mt-1" style="font-size:15px;">${escapeHtml(currentClo.id)}</div>

          <div class="card card-compact card-soft mt-2" style="border-left:3.5px solid var(--vlu-red);">
            <p style="margin:0;font-size:15px;font-weight:600;line-height:1.65;color:var(--heading);">"${escapeHtml(currentClo.text)}"</p>
          </div>

          <div class="flex-center mt-2">
            <span class="badge badge-crimson">Bloom: ${escapeHtml(currentClo.bloom)}</span>
            <span class="text-xs text-muted">· ${currentClo.mappings.length} ánh xạ kỹ năng liên kết</span>
          </div>

          <div class="divider"></div>
          <div class="text-xs font-bold text-muted mb-1" style="text-transform:uppercase;letter-spacing:0.05em;">Chuyển nhanh trong danh sách</div>
          <div class="flex flex-wrap" style="gap:5px;max-height:170px;overflow-y:auto;">
            ${allClos.map((item, i) => `
              <button class="btn btn-xs ${i === curIdx ? 'btn-crimson' : ''}" data-exp-step="${i}">
                ${escapeHtml(item.id.split('.')[1] || item.id)} (${escapeHtml(item.courseCode.slice(-5))})
              </button>
            `).join('')}
          </div>
        </div>

        <!-- Cột phải: Danh sách kỹ năng đề xuất -->
        <div class="stack-md">
          <div class="flex-between">
            <h3 class="section-title" style="margin:0;">Kỹ năng đề xuất (${currentClo.mappings.length})</h3>
            <button class="btn btn-sm" data-action="open-add-clo-mapping" data-clo-id="${escapeHtml(currentClo.id)}">
              ${svgIcon('plus', 14)} Thêm kỹ năng
            </button>
          </div>

          ${currentClo.mappings.map(m => {
    const skill = skillsById[m.skillId] || (state.skillGroups || []).find(g => g.id === m.skillId);
    const statusBadge = m.status === 'approved'
      ? `<span class="badge badge-emerald">Đã duyệt</span>`
      : m.status === 'rejected'
        ? `<span class="badge badge-crimson">Đã từ chối</span>`
        : m.status === 'deprecated'
          ? `<span class="badge badge-slate">Đã lỗi thời (mã cũ)</span>`
          : `<span class="badge badge-amber">Chờ duyệt</span>`;
    return `
              <div class="card" style="border-color:${m.status === 'approved' ? 'var(--emerald-border)' : m.status === 'rejected' ? 'var(--vlu-red-border)' : m.status === 'deprecated' ? 'var(--border)' : 'var(--amber-border)'};">
                <div class="flex-between mb-1">
                  <div>
                    <strong style="font-size:15px;color:var(--heading);">${escapeHtml(skill?.nameVi || skill?.nameEn || m.skillId)}</strong>
                    <div class="text-xs text-muted mt-1">
                      ${escapeHtml(skill?.nameEn || '')} · <strong>${escapeHtml(skill?.framework === 'ONET' ? 'O*NET' : (skill?.framework || ''))}</strong> · <span class="mono">${escapeHtml(m.skillId)}</span> · Mức <strong>${m.level}/3</strong> · ${String(m.model || '').startsWith('e5') ? 'e5' : 'Tin cậy'}: <strong class="tabular-nums">${m.confidence}</strong>
                      ${skill?.uri ? ` · <a href="${escapeHtml(skill.uri)}" target="_blank" rel="noopener noreferrer" class="text-blue font-bold">URI ↗</a>` : ''}
                    </div>
                  </div>
                  ${statusBadge}
                </div>

                <div class="card card-compact card-soft mt-2 mb-2 text-sm">
                  <div class="text-xs font-bold text-muted">CĂN CỨ ĐỀ XUẤT (${escapeHtml(m.model)}):</div>
                  <div class="mt-1 text-secondary">${escapeHtml(m.reason)}</div>
                </div>

                <div class="toolbar">
                  <button class="btn btn-emerald btn-sm" data-clo-approve="${m.id}" ${m.status === 'approved' ? 'disabled' : ''}>
                    ${svgIcon('check', 14)} Chấp nhận
                  </button>
                  <button class="btn btn-sm" data-clo-edit="${m.id}">
                    ${svgIcon('edit', 13)} Sửa kỹ năng / mức
                  </button>
                  <button class="btn btn-danger-outline btn-sm" data-clo-reject="${m.id}" ${m.status === 'rejected' ? 'disabled' : ''}>
                    ${svgIcon('x', 14)} Từ chối
                  </button>
                </div>
              </div>
            `;
  }).join('')}
        </div>
      </div>
    `}
  `;
}

// === 3. DUYỆT JD -> KỸ NĂNG CHUẨN ===
export function renderExpertJdReview(ctx) {
  const { state } = ctx;
  const skillsById = Object.fromEntries((state.skills || []).map(s => [s.id, s]));
  const pendingCount = state.jdMappings.filter(m => m.status === 'pending').length;

  return `
    <div class="page-header">
      <div>
        <div class="page-eyebrow">${svgIcon('filter', 14)}<span>Kiểm định trích xuất tin tuyển dụng</span></div>
        <h1 class="page-title">Thẩm định JD → Kỹ năng chuẩn</h1>
        <p class="page-subtitle">Xác nhận các cặp yêu cầu kỹ năng AI trích xuất từ JD doanh nghiệp do Quản trị viên nạp vào, loại bỏ câu nhiễu và giữ nguyên câu gốc làm bằng chứng.</p>
      </div>
      <span class="badge badge-amber tabular-nums">${pendingCount} cặp JD chờ thẩm định</span>
    </div>

    <div class="stack-md">
      ${state.jdMappings.map(m => {
    const skill = skillsById[m.skillId];
    const statusBadge = m.status === 'approved'
      ? `<span class="badge badge-emerald">Đã duyệt</span>`
      : m.status === 'rejected'
        ? `<span class="badge badge-crimson">Đã loại nhiễu</span>`
        : `<span class="badge badge-amber">Chờ kiểm định</span>`;
    const isLow = m.confidence < 0.75;
    return `
          <div class="card" style="${isLow && m.status === 'pending' ? 'border-color:var(--vlu-red-border);background:var(--vlu-red-soft);' : ''}">
            <div class="flex-between flex-wrap mb-2">
              <div class="flex-center flex-wrap" style="gap:7px;">
                <span class="badge badge-blue">${escapeHtml(m.source)}</span>
                <span class="mono font-bold text-xs">${escapeHtml(m.jdId)}</span>
                <strong style="color:var(--heading);">${escapeHtml(m.jobTitle)}</strong>
                ${isLow
        ? `<span class="badge badge-crimson">Cảnh báo nhiễu · ${String(m.model || '').startsWith('e5') ? 'e5' : 'Tin cậy'} = ${m.confidence}</span>`
        : `<span class="badge badge-slate tabular-nums">${String(m.model || '').startsWith('e5') ? 'e5' : 'Tin cậy'} = ${m.confidence}</span>`}
              </div>
              ${statusBadge}
            </div>

            <div class="grid-2" style="gap:14px;">
              <div class="card card-compact card-soft">
                <div class="text-xs font-bold text-muted mb-1">CÂU GỐC TRONG JD (BẰNG CHỨNG)</div>
                <p class="text-sm" style="margin:0;font-style:italic;">"${escapeHtml(m.sentence)}"</p>
              </div>
              <div class="card card-compact card-soft">
                <div class="text-xs font-bold text-muted mb-1">KỸ NĂNG ĐỀ XUẤT (${escapeHtml(skill?.framework || '')})</div>
                <div class="font-bold text-blue">${escapeHtml(skill?.nameVi || m.skillId)} · Mức yêu cầu ${m.level}/3</div>
                <div class="text-xs text-secondary mt-1">${escapeHtml(m.reason)}</div>
              </div>
            </div>

            <div class="toolbar mt-2">
              <button class="btn btn-emerald btn-sm" data-jd-approve="${m.id}" ${m.status === 'approved' ? 'disabled' : ''}>
                ${svgIcon('check', 14)} Chấp nhận
              </button>
              <button class="btn btn-danger-outline btn-sm" data-jd-reject="${m.id}" ${m.status === 'rejected' ? 'disabled' : ''}>
                ${svgIcon('x', 14)} Loại nhiễu
              </button>
            </div>
          </div>
        `;
  }).join('')}
    </div>
  `;
}

// === 3B. XEM / LOẠI BỎ CẶP KỸ NĂNG TƯƠNG ĐƯƠNG (S -> T) ===
export function renderExpertEquivalences(ctx) {
  const { state, uiState } = ctx;
  const allEq = state.skillEquivalences || [];
  const skillsById = Object.fromEntries((state.skills || []).map(s => [s.id, s]));
  const statusFilter = uiState.expEqStatusFilter || 'ALL';
  const roleFilter = uiState.expEqRoleFilter || 'ALL';
  const search = (uiState.expEqSearch || '').trim().toLowerCase();

  let roleTargetIds = null;
  if (roleFilter !== 'ALL') {
    const role = (state.jobRoles || []).find(r => r.id === roleFilter);
    roleTargetIds = new Set((role?.requiredSkills || []).map(rq => rq.skillId));
  }

  const activeCount = allEq.filter(x => x.status !== 'rejected').length;
  const rejectedCount = allEq.filter(x => x.status === 'rejected').length;

  let filtered = allEq.filter(x => {
    const isRej = x.status === 'rejected';
    if (statusFilter === 'active' && isRej) return false;
    if (statusFilter === 'rejected' && !isRej) return false;
    if (roleTargetIds && !roleTargetIds.has(x.targetId)) return false;
    if (search) {
      const hay = `${x.sourceId} ${x.sourceName} ${x.targetId} ${x.targetName} ${x.ly_do || ''} ${skillsById[x.sourceId]?.nameEn || ''} ${skillsById[x.targetId]?.nameEn || ''}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  const cap = 200;

  return `
    <div class="page-header">
      <div>
        <div class="page-eyebrow">${svgIcon('layers', 14)}<span>Thẩm định HITL · Bảng Kỹ năng Tương đương (e5 + Gemini)</span></div>
        <h1 class="page-title">Kiểm duyệt Cặp Kỹ năng Tương đương</h1>
        <p class="page-subtitle">Xem các cặp quy đổi một bước (S → T) dùng để nối hồ sơ CLO với yêu cầu nghề nghiệp. Khi loại bỏ (<code>rejected</code>), hệ thống ngừng sử dụng cặp đó ngay lập tức.</p>
      </div>
      <div class="toolbar">
        <span class="badge badge-emerald tabular-nums">${activeCount} cặp đang dùng</span>
        <span class="badge badge-crimson tabular-nums">${rejectedCount} cặp đã loại</span>
      </div>
    </div>

    <div class="card card-compact mb-3">
      <div class="toolbar">
        <select class="select select-sm" id="exp-eq-status-filter" style="width:185px;">
          <option value="ALL" ${statusFilter === 'ALL' ? 'selected' : ''}>Tất cả (${allEq.length} cặp)</option>
          <option value="active" ${statusFilter === 'active' ? 'selected' : ''}>Đang dùng (${activeCount})</option>
          <option value="rejected" ${statusFilter === 'rejected' ? 'selected' : ''}>Đã loại bỏ (${rejectedCount})</option>
        </select>

        <select class="select select-sm" id="exp-eq-role-filter" style="width:240px;">
          <option value="ALL" ${roleFilter === 'ALL' ? 'selected' : ''}>Tất cả 13 nhóm nghề</option>
          ${(state.jobRoles || []).map(r => `<option value="${r.id}" ${roleFilter === r.id ? 'selected' : ''}>${escapeHtml(r.shortTitle || r.title)}</option>`).join('')}
        </select>

        <input class="input input-sm" id="exp-eq-search" style="width:250px;" placeholder="Tìm mã hoặc tên kỹ năng S, T..." value="${escapeHtml(uiState.expEqSearch || '')}" />

        <span class="badge badge-slate tabular-nums" style="margin-left:auto;">Hiển thị ${Math.min(cap, filtered.length)} / ${filtered.length} cặp</span>
      </div>
    </div>

    ${filtered.length === 0 ? `
      <div class="card" style="text-align:center;padding:42px 24px;">
        <h3 style="margin:0 0 6px;color:var(--heading);">Không có cặp kỹ năng tương đương nào khớp bộ lọc</h3>
        <p class="text-muted text-sm" style="margin:0;">Hãy điều chỉnh bộ lọc hoặc cập nhật bảng tương đương từ trang Quản trị.</p>
      </div>
    ` : `
      <div class="card">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Kỹ năng nguồn S (SV có)</th>
                <th>Kỹ năng đích T (Nghề yêu cầu)</th>
                <th style="width:92px;">Cos / Factor</th>
                <th>Kiểm tra &amp; Lý do</th>
                <th style="width:105px;">Trạng thái</th>
                <th style="width:110px;">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.slice(0, cap).map(eq => {
    const isRej = eq.status === 'rejected';
    const sEn = skillsById[eq.sourceId]?.nameEn || '';
    const tEn = skillsById[eq.targetId]?.nameEn || '';
    return `
                  <tr style="${isRej ? 'opacity:0.65;background:var(--vlu-red-soft);' : ''}">
                    <td>
                      <div class="font-bold text-sm" style="color:var(--heading);">${escapeHtml(eq.sourceName || eq.sourceId)}</div>
                      <div class="text-xs text-muted"><span class="mono">${escapeHtml(eq.sourceId)}</span>${sEn ? ` · ${escapeHtml(sEn)}` : ''}</div>
                    </td>
                    <td>
                      <div class="font-bold text-sm text-blue">${escapeHtml(eq.targetName || eq.targetId)}</div>
                      <div class="text-xs text-muted"><span class="mono">${escapeHtml(eq.targetId)}</span>${tEn ? ` · ${escapeHtml(tEn)}` : ''}</div>
                    </td>
                    <td class="mono text-xs tabular-nums">
                      <div>cos: <strong>${Number(eq.cos).toFixed(3)}</strong></div>
                      <div class="text-muted">f: ${Number(eq.factor).toFixed(2)}</div>
                    </td>
                    <td class="text-xs">
                      <span class="badge ${eq.nguon_kiem_tra === 'e5+gemini' ? 'badge-blue' : 'badge-amber'}" style="font-size:10px;">${escapeHtml(eq.nguon_kiem_tra || 'e5')}</span>
                      <div class="text-secondary mt-1">${escapeHtml(eq.ly_do || '')}</div>
                    </td>
                    <td>
                      ${isRej
        ? `<span class="badge badge-crimson">Đã loại bỏ</span>`
        : `<span class="badge badge-emerald">Đang dùng</span>`}
                    </td>
                    <td>
                      ${isRej ? `
                        <button type="button" class="btn btn-xs btn-emerald" data-eq-restore-src="${escapeHtml(eq.sourceId)}" data-eq-restore-tgt="${escapeHtml(eq.targetId)}">
                          ${svgIcon('check', 12)} Khôi phục
                        </button>
                      ` : `
                        <button type="button" class="btn btn-xs btn-danger-outline" data-eq-reject-src="${escapeHtml(eq.sourceId)}" data-eq-reject-tgt="${escapeHtml(eq.targetId)}">
                          ${svgIcon('x', 12)} Loại bỏ
                        </button>
                      `}
                    </td>
                  </tr>
                `;
  }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `}
  `;
}

// === 4. TÀI NGUYÊN & HỌC PHẦN GỢI Ý CHO LỘ TRÌNH ===
export function renderExpertResources(ctx) {
  const { state } = ctx;
  const skillsById = Object.fromEntries((state.skills || []).map(s => [s.id, s]));
  return `
    <div class="page-header">
      <div>
        <div class="page-eyebrow">${svgIcon('book', 14)}<span>Thư viện học liệu thẩm định</span></div>
        <h1 class="page-title">Tài nguyên &amp; Học phần Lộ trình</h1>
        <p class="page-subtitle">Gắn học phần tự chọn VLU và khóa học thực hành uy tín vào từng kỹ năng chuẩn để hệ thống gợi ý chính xác trên Lộ trình sinh viên.</p>
      </div>
      <button class="btn btn-crimson btn-sm" data-action="open-add-resource-modal">
        ${svgIcon('plus', 15)}
        <span>Thêm tài nguyên</span>
      </button>
    </div>

    <div class="card">
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Kỹ năng chuẩn đích</th>
              <th>Tài nguyên / Khóa học</th>
              <th>Học phần tự chọn VLU</th>
              <th style="width:92px;">Thời lượng</th>
              <th style="width:140px;">Giảng viên duyệt</th>
              <th style="width:74px;">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${state.resources.map(res => {
    const skill = skillsById[res.skillId];
    return `
                <tr>
                  <td>
                    <div class="font-bold text-sm" style="color:var(--heading);">${escapeHtml(skill?.nameVi || res.skillId)}</div>
                    <span class="badge badge-slate" style="font-size:10px;margin-top:3px;">${escapeHtml(skill?.framework || '')}</span>
                  </td>
                  <td>
                    <a href="${escapeHtml(res.url)}" target="_blank" rel="noopener noreferrer" class="font-bold">${escapeHtml(res.title)} ↗</a>
                    <div class="text-xs text-muted mt-1">${escapeHtml(res.type)} · ${escapeHtml(res.provider)}</div>
                  </td>
                  <td class="text-xs text-crimson font-bold">${escapeHtml(res.vluElective || '—')}</td>
                  <td class="text-xs">${escapeHtml(res.duration)}</td>
                  <td class="text-xs text-emerald font-bold">${escapeHtml(res.approvedBy)}</td>
                  <td>
                    <button class="btn btn-xs btn-danger-outline" data-delete-resource="${res.id}">Xóa</button>
                  </td>
                </tr>
              `;
  }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// === 5. PHẢN HỒI SINH VIÊN & CHẤT LƯỢNG XAI ===
export function renderExpertFeedback(ctx) {
  const { state } = ctx;
  const avgRating = state.feedbacks.length
    ? (state.feedbacks.reduce((s, f) => s + f.rating, 0) / state.feedbacks.length).toFixed(1)
    : '5.0';

  return `
    <div class="page-header">
      <div>
        <div class="page-eyebrow">${svgIcon('messageSquare', 14)}<span>Đánh giá từ người học</span></div>
        <h1 class="page-title">Phản hồi Sinh viên &amp; Kiểm định XAI</h1>
        <p class="page-subtitle">Ghi nhận đánh giá của sinh viên về tính thuyết phục của lời giải thích trích dẫn và mức độ sát thực của gợi ý nghề nghiệp.</p>
      </div>
      <span class="badge badge-emerald tabular-nums">${svgIcon('star', 12)} Trung bình ${avgRating} / 5.0 (${state.feedbacks.length} đánh giá)</span>
    </div>

    <div class="stack-md">
      ${state.feedbacks.map(fb => `
        <div class="card">
          <div class="flex-between mb-1 flex-wrap" style="gap:8px;">
            <div class="flex-center">
              <span class="badge badge-blue">${escapeHtml(fb.studentId)}</span>
              <strong style="color:var(--heading);">${escapeHtml(fb.target)}</strong>
            </div>
            <div class="flex-center">
              <span style="color:var(--amber);font-weight:700;letter-spacing:1px;">${'★'.repeat(fb.rating)}${'☆'.repeat(5 - fb.rating)}</span>
              <span class="text-xs text-muted tabular-nums">${escapeHtml(fb.createdAt)}</span>
            </div>
          </div>
          <p class="text-sm text-secondary" style="margin:8px 0 0;line-height:1.6;">"${escapeHtml(fb.comment)}"</p>
        </div>
      `).join('')}
    </div>
  `;
}
