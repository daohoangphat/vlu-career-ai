// Toàn bộ 5 màn hình dành cho vai trò GIẢNG VIÊN (Chuyên gia Thẩm định Học thuật — HITL):
// 1. Bảng điều khiển Giảng viên (Tiến độ thẩm định theo học phần)
// 2. Duyệt CLO → Kỹ năng chuẩn (Chấp nhận, Hiệu chỉnh, Từ chối, Bổ sung kỹ năng)
// 3. Duyệt JD → Kỹ năng chuẩn (Kiểm định & lọc nhiễu các trích xuất JD)
// 4. Tài nguyên & Học phần gợi ý cho Lộ trình học tập
// 5. Phản hồi sinh viên & Đánh giá chất lượng XAI

import { escapeHtml, svgIcon } from '../components/layout.js';

/**
 * Xác định phạm vi dữ liệu nghiêm ngặt theo đúng ngành mà Giảng viên Chủ nhiệm phụ trách.
 * Mỗi giảng viên chỉ xem và thẩm định học phần/CLO, JD, kỹ năng tương đương, tài nguyên và phản hồi thuộc ngành của mình.
 */
export function getExpertScope(user, state) {
  const majorId = user?.majorId || 'cntt_httt';
  const majors = state.majors || [];
  const majorObj = majors.find(m => m.id === majorId) || null;
  const majorName = majorObj?.name || user?.major || 'Hệ thống Thông tin';
  const shortName = majorObj?.shortName || majorName;
  const majorCode = majorObj?.majorCode || user?.majorCode || '';
  const facultyName = user?.faculty || majorObj?.faculty || 'Trường Đại học Văn Lang';
  const blockName = user?.block || majorObj?.block || '';

  const courses = (state.courses || []).filter(c => c.majorId === majorId);
  const cloIdSet = new Set();
  for (const c of courses) {
    for (const cl of (c.clos || [])) cloIdSet.add(cl.id);
  }
  const cloMappings = (state.cloMappings || []).filter(m => cloIdSet.has(m.cloId));

  const jobRoles = (state.jobRoles || []).filter(r => r.majorId === majorId);
  const roleIdSet = new Set(jobRoles.map(r => r.id));
  const jdMappings = (state.jdMappings || []).filter(
    jm => jm.majorId === majorId || (!jm.majorId && roleIdSet.has(jm.jobRoleId))
  );

  const skillsById = Object.fromEntries((state.skills || []).map(s => [s.id, s]));
  const scopedSkillIds = new Set([
    ...jobRoles.flatMap(r => (r.requiredSkills || []).map(rq => rq.skillId)),
    ...cloMappings.filter(m => m.status !== 'deprecated').map(m => m.skillId)
  ]);
  const scopedGroupIds = new Set();
  for (const sid of scopedSkillIds) {
    const gid = skillsById[sid]?.groupId;
    if (gid) scopedGroupIds.add(gid);
  }

  const equivalences = (state.skillEquivalences || []).filter(
    eq => scopedSkillIds.has(eq.targetId) || scopedSkillIds.has(eq.sourceId)
  );

  const resources = (state.resources || []).filter(
    rs => rs.majorId === majorId || (!rs.majorId && (scopedSkillIds.has(rs.skillId) || scopedGroupIds.has(rs.skillId)))
  );

  const userById = Object.fromEntries((state.users || []).map(u => [u.id, u]));
  const feedbacks = (state.feedbacks || []).filter(fb => userById[fb.studentId]?.majorId === majorId);

  return {
    majorId,
    majorObj,
    majorName,
    shortName,
    majorCode,
    facultyName,
    blockName,
    courses,
    cloMappings,
    jobRoles,
    jdMappings,
    equivalences,
    resources,
    feedbacks
  };
}

// === 1. BẢNG ĐIỀU KHIỂN GIẢNG VIÊN ===
export function renderExpertOverview(ctx) {
  const { user, state, uiState = {} } = ctx;
  const scope = getExpertScope(user, state);
  const courseQ = (uiState.expCourseSearch || '').trim().toLowerCase();
  const shownCourses = courseQ
    ? scope.courses.filter(c => {
        const baseHay = `${c.code || ''} ${c.name || ''} ${c.group || ''}`.toLowerCase();
        if (baseHay.includes(courseQ)) return true;
        return (c.clos || []).some(cl =>
          `${cl.id || ''} ${cl.bloom || ''} ${cl.text || ''}`.toLowerCase().includes(courseQ)
        );
      })
    : scope.courses;
  const totalClosShown = shownCourses.reduce((s, c) => s + (c.clos?.length || 0), 0);
  const activeClosMap = scope.cloMappings.filter(m => m.status !== 'deprecated');
  const cloApproved = activeClosMap.filter(m => m.status === 'approved').length;
  const cloPending = activeClosMap.filter(m => m.status === 'pending').length;
  const cloRejected = activeClosMap.filter(m => m.status === 'rejected').length;
  const totalReviewed = cloApproved + cloRejected;
  const precisionPct = totalReviewed > 0 ? Math.round((cloApproved / totalReviewed) * 100) : null;
  const jdPending = scope.jdMappings.filter(m => m.status === 'pending').length;
  const avgRating = scope.feedbacks.length
    ? (scope.feedbacks.reduce((s, f) => s + Number(f.rating || 0), 0) / scope.feedbacks.length).toFixed(1)
    : '—';
  const unreadFbCount = scope.feedbacks.filter(f => f.status !== 'reviewed').length;
  const activeEqCount = scope.equivalences.filter(x => x.status !== 'rejected').length;

  return `
    <div class="page-header">
      <div>
        <div class="page-eyebrow">${svgIcon('checkSquare', 14)}<span>Giảng viên Chủ nhiệm · ${escapeHtml(scope.facultyName)}${scope.majorCode ? ` · Mã ngành ${escapeHtml(scope.majorCode)}` : ''}</span></div>
        <h1 class="page-title">Bảng điều khiển — Ngành ${escapeHtml(scope.majorName)}</h1>
        <p class="page-subtitle">Phạm vi phụ trách riêng của <strong>${escapeHtml(user?.name || 'Giảng viên')}</strong>: chỉ hiển thị và thẩm định học phần/CLO, JD và phản hồi sinh viên thuộc ngành <strong>${escapeHtml(scope.majorName)}</strong>.</p>
      </div>
      <div class="toolbar">
        <button class="btn btn-sm" data-nav="expert/equivalences">
          ${svgIcon('layers', 14)}
          <span>Kỹ năng tương đương (${activeEqCount})</span>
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
      <button type="button" class="kpi-card kpi-card-link" data-nav="expert/clo" data-exp-status="approved">
        <div class="kpi-top">
          <span class="kpi-label">Ánh xạ CLO đã duyệt</span>
          <span class="kpi-icon emerald">${svgIcon('check', 15)}</span>
        </div>
        <div class="kpi-value emerald">${cloApproved}</div>
        <div class="kpi-meta">Trên tổng ${activeClosMap.length} đề xuất ngành ${escapeHtml(scope.shortName)}</div>
        <span class="kpi-link-cue">Xem mục đã duyệt ${svgIcon('arrowRight', 12)}</span>
      </button>

      <button type="button" class="kpi-card kpi-card-link" data-nav="expert/clo" data-exp-status="pending">
        <div class="kpi-top">
          <span class="kpi-label">CLO đang chờ duyệt</span>
          <span class="kpi-icon amber">${svgIcon('alert', 15)}</span>
        </div>
        <div class="kpi-value amber">${cloPending}</div>
        <div class="kpi-meta">${jdPending} ánh xạ JD của ngành đang chờ kiểm định</div>
        <span class="kpi-link-cue">Mở hàng chờ duyệt ${svgIcon('arrowRight', 12)}</span>
      </button>

      <button type="button" class="kpi-card kpi-card-link" data-nav="expert/clo" data-exp-status="rejected">
        <div class="kpi-top">
          <span class="kpi-label">Độ chính xác AI (Precision)</span>
          <span class="kpi-icon blue">${svgIcon('award', 15)}</span>
        </div>
        <div class="kpi-value blue">${precisionPct !== null ? `${precisionPct}%` : '—'}</div>
        <div class="kpi-meta">${totalReviewed > 0 ? `${cloRejected} đề xuất sai ngữ cảnh đã loại bỏ` : 'Chưa có mục nào được thẩm định'}</div>
        <span class="kpi-link-cue">Xem mục đã từ chối ${svgIcon('arrowRight', 12)}</span>
      </button>

      <button type="button" class="kpi-card kpi-card-link" data-nav="expert/resources">
        <div class="kpi-top">
          <span class="kpi-label">Tài nguyên &amp; Phản hồi</span>
          <span class="kpi-icon">${svgIcon('book', 15)}</span>
        </div>
        <div class="kpi-value">${scope.resources.length} <span style="font-size:14px;color:var(--text-muted);font-weight:600;">tài liệu</span></div>
        <div class="kpi-meta">Đánh giá SV ngành: <strong>${avgRating}${scope.feedbacks.length ? ' / 5.0' : ''}</strong> (${unreadFbCount > 0 ? `${unreadFbCount} chưa ghi nhận / ` : ''}${scope.feedbacks.length} phản hồi)</div>
        <span class="kpi-link-cue">Mở thư viện tài nguyên ${svgIcon('arrowRight', 12)}</span>
      </button>
    </div>

    <div class="card">
      <div class="section-header">
        <div>
          <h2 class="section-title" style="margin:0;">Tiến độ thẩm định theo ${scope.courses.length} học phần — Ngành ${escapeHtml(scope.majorName)}</h2>
          <div class="text-xs text-muted mt-1">Chỉ hiển thị học phần thuộc ngành ${escapeHtml(scope.majorName)} · Bấm vào tên môn để xem chi tiết CLO hoặc bấm <em>Duyệt HP</em> để mở bàn thẩm định</div>
        </div>
        <button class="btn btn-xs" data-nav="expert/resources">Quản lý tài nguyên lộ trình</button>
      </div>
      ${scope.courses.length === 0 ? `
        <div class="inset-panel text-sm text-muted">
          Ngành <strong>${escapeHtml(scope.majorName)}</strong> hiện chưa có đề cương học phần/CLO được nạp vào hệ thống. Quản trị viên có thể nạp thêm đề cương cho ngành này tại mục <em>Kho dữ liệu &amp; Nạp JD</em>.
        </div>
      ` : `
        <div class="toolbar mb-2" style="gap:10px;">
          <input
            class="input input-sm"
            id="exp-course-search"
            style="width:100%;max-width:440px;"
            placeholder="Tìm mã HP, tên môn học, mã CLO hoặc nội dung CLO..."
            value="${escapeHtml(uiState.expCourseSearch || '')}"
          />
          <span class="badge badge-slate tabular-nums">
            Hiển thị ${shownCourses.length} / ${scope.courses.length} HP · ${totalClosShown} CLO
          </span>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th style="width:128px;">Mã HP</th>
                <th>Tên học phần &amp; Danh sách CLO</th>
                <th style="width:155px;">Ngành đào tạo</th>
                <th style="width:72px;">Số CLO</th>
                <th style="width:88px;">Đã duyệt</th>
                <th style="width:100px;">Chờ duyệt</th>
                <th style="width:116px;">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              ${shownCourses.length === 0 ? `
                <tr><td colspan="7" class="text-muted text-sm" style="text-align:center;padding:24px;">Không tìm thấy môn học hay CLO nào của ngành ${escapeHtml(scope.shortName)} khớp từ khóa "${escapeHtml(uiState.expCourseSearch || '')}".</td></tr>
              ` : shownCourses.map(c => {
      const ids = new Set(c.clos.map(x => x.id));
      const maps = scope.cloMappings.filter(m => ids.has(m.cloId) && m.status !== 'deprecated');
      const app = maps.filter(m => m.status === 'approved').length;
      const pen = maps.filter(m => m.status === 'pending').length;
      const matchedClo = courseQ && (c.clos || []).some(cl =>
        `${cl.id || ''} ${cl.bloom || ''} ${cl.text || ''}`.toLowerCase().includes(courseQ)
      );
      return `
                  <tr>
                    <td class="mono font-bold">${escapeHtml(c.code)}</td>
                    <td>
                      <details ${matchedClo ? 'open' : ''}>
                        <summary style="cursor:pointer;list-style:none;">
                          <div class="font-bold" style="color:var(--heading);">${escapeHtml(c.name)}</div>
                          <div class="text-xs text-muted mt-1">${c.group ? `${escapeHtml(c.group)} · ` : ''}<em>Bấm xem ${c.clos.length} CLO</em></div>
                        </summary>
                        <div class="stack-sm mt-2" style="gap:6px;padding-top:8px;border-top:1px dashed var(--border);">
                          ${(c.clos || []).map(cl => {
                            const isCloHit = courseQ && `${cl.id || ''} ${cl.bloom || ''} ${cl.text || ''}`.toLowerCase().includes(courseQ);
                            return `
                              <div class="text-xs" style="line-height:1.5;padding:6px 8px;border-radius:6px;background:${isCloHit ? 'var(--amber-soft)' : 'var(--surface-alt)'};border:1px solid ${isCloHit ? 'var(--amber-border)' : 'var(--border)'};">
                                <span class="mono font-bold text-crimson">${escapeHtml(cl.id)}</span>
                                <span class="badge badge-slate" style="margin:0 4px;">${escapeHtml(cl.bloom || 'Vận dụng')}</span>
                                <span class="text-secondary">${escapeHtml(cl.text)}</span>
                              </div>
                            `;
                          }).join('')}
                        </div>
                      </details>
                    </td>
                    <td><span class="badge badge-purple">${escapeHtml(scope.shortName)}</span></td>
                    <td class="tabular-nums">${c.clos.length}</td>
                    <td><span class="badge badge-emerald tabular-nums">${app}</span></td>
                    <td>${pen > 0 ? `<span class="badge badge-amber tabular-nums">${pen} chờ</span>` : `<span class="text-xs text-muted">Hoàn tất</span>`}</td>
                    <td>
                      <button class="btn btn-xs btn-primary" data-expert-course="${c.code}">Duyệt HP ${svgIcon('arrowRight', 12)}</button>
                    </td>
                  </tr>
                `;
    }).join('')}
            </tbody>
          </table>
        </div>
      `}
    </div>
  `;
}

// === 2. DUYỆT CLO -> KỸ NĂNG CHUẨN ===
export function renderExpertCloReview(ctx) {
  const { user, state, uiState } = ctx;
  const scope = getExpertScope(user, state);
  const skillsById = Object.fromEntries((state.skills || []).map(s => [s.id, s]));
  const validCourseCodes = new Set(scope.courses.map(c => c.code));
  const courseFilter = (uiState.expCourseFilter && validCourseCodes.has(uiState.expCourseFilter)) ? uiState.expCourseFilter : 'ALL';
  const statusFilter = uiState.expStatusFilter || 'pending';
  const lowConfOnly = !!uiState.expLowConfOnly;
  const cloSearchQ = (uiState.expCloSearch || '').trim().toLowerCase();

  const allClos = [];
  let unmappedClosCount = 0;
  for (const c of scope.courses) {
    for (const clo of c.clos) {
      const allMaps = scope.cloMappings.filter(m => m.cloId === clo.id);
      const activeMaps = allMaps.filter(m => m.status !== 'deprecated');
      const mappings = statusFilter === 'deprecated' ? allMaps.filter(m => m.status === 'deprecated') : activeMaps;
      if (activeMaps.length === 0) unmappedClosCount++;
      if (courseFilter !== 'ALL' && c.code !== courseFilter) continue;
      if (cloSearchQ) {
        const hay = `${c.code || ''} ${c.name || ''} ${clo.id || ''} ${clo.bloom || ''} ${clo.text || ''}`.toLowerCase();
        if (!hay.includes(cloSearchQ)) continue;
      }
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
        <div class="page-eyebrow">${svgIcon('checkSquare', 14)}<span>Bàn thẩm định học thuật (HITL) · Ngành ${escapeHtml(scope.majorName)}</span></div>
        <h1 class="page-title">Thẩm định CLO → Kỹ năng chuẩn</h1>
        <p class="page-subtitle">Chỉ hiển thị học phần và chuẩn đầu ra (CLO) thuộc ngành <strong>${escapeHtml(scope.majorName)}</strong> (${scope.courses.length} học phần). Chấp nhận, hiệu chỉnh mức độ (1–3) hoặc từ chối đề xuất sai ngữ cảnh.</p>
      </div>
      <div class="toolbar">
        <button class="btn btn-primary btn-sm" data-action="ai-suggest-unmapped-clos" ${aiBusy || scope.courses.length === 0 ? 'disabled' : ''}>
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
          <option value="ALL" ${courseFilter === 'ALL' ? 'selected' : ''}>Tất cả học phần ngành ${escapeHtml(scope.shortName)} (${scope.courses.length} HP)</option>
          ${scope.courses.map(c => `<option value="${c.code}" ${courseFilter === c.code ? 'selected' : ''}>${escapeHtml(c.code)} · ${escapeHtml(c.name)}</option>`).join('')}
        </select>

        <select class="select select-sm" style="width:185px;" id="exp-status-filter">
          <option value="pending" ${statusFilter === 'pending' ? 'selected' : ''}>Chờ duyệt</option>
          <option value="unmapped" ${statusFilter === 'unmapped' ? 'selected' : ''}>Chưa có ánh xạ (${unmappedClosCount})</option>
          <option value="ALL" ${statusFilter === 'ALL' ? 'selected' : ''}>Tất cả trạng thái</option>
          <option value="approved" ${statusFilter === 'approved' ? 'selected' : ''}>Đã duyệt</option>
          <option value="rejected" ${statusFilter === 'rejected' ? 'selected' : ''}>Đã từ chối</option>
          <option value="deprecated" ${statusFilter === 'deprecated' ? 'selected' : ''}>Mã cũ (deprecated)</option>
        </select>

        <input
          class="input input-sm"
          id="exp-clo-search"
          style="width:240px;"
          placeholder="Tìm môn học, mã CLO, nội dung CLO..."
          value="${escapeHtml(uiState.expCloSearch || '')}"
        />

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
        <h2 style="margin:0 0 6px;font-size:17px;color:var(--heading);">Không còn CLO nào khớp bộ lọc hiện tại</h2>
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
              ? `<span class="badge badge-emerald">Toàn trường (Bắt buộc)</span>`
              : ''}
          </div>
          <div class="mono font-bold text-blue mt-1" style="font-size:15px;">${escapeHtml(currentClo.id)}</div>

          <div class="inset-panel mt-2">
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
            <h2 class="section-title" style="margin:0;">Kỹ năng đề xuất (${currentClo.mappings.length})</h2>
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

                <div class="inset-panel mt-2 mb-2 text-sm">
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
  const { user, state } = ctx;
  const scope = getExpertScope(user, state);
  const skillsById = Object.fromEntries((state.skills || []).map(s => [s.id, s]));
  const pendingCount = scope.jdMappings.filter(m => m.status === 'pending').length;

  const groupsById = Object.fromEntries((state.skillGroups || []).map(g => [g.id, g]));
  return `
    <div class="page-header">
      <div>
        <div class="page-eyebrow">${svgIcon('filter', 14)}<span>Kiểm định trích xuất tin tuyển dụng · Ngành ${escapeHtml(scope.majorName)}</span></div>
        <h1 class="page-title">Thẩm định JD → Kỹ năng chuẩn</h1>
        <p class="page-subtitle">Xác nhận các cặp yêu cầu kỹ năng AI trích xuất từ JD doanh nghiệp thuộc ngành <strong>${escapeHtml(scope.majorName)}</strong>, loại bỏ câu nhiễu và giữ nguyên câu gốc làm bằng chứng.</p>
      </div>
      <span class="badge badge-amber tabular-nums">${pendingCount} cặp JD chờ thẩm định</span>
    </div>

    ${scope.jdMappings.length === 0 ? `
      <div class="card" style="text-align:center;padding:42px 24px;">
        <h2 style="margin:0 0 6px;font-size:17px;color:var(--heading);">Chưa có cặp JD trích xuất nào thuộc ngành ${escapeHtml(scope.majorName)}</h2>
        <p class="text-sm text-muted" style="margin:0;">Khi Quản trị viên nạp JD tuyển dụng mới cho ngành này, các câu bằng chứng cần kiểm định sẽ xuất hiện tại đây.</p>
      </div>
    ` : `
    <div class="stack-md">
      ${scope.jdMappings.map(m => {
    const skill = skillsById[m.skillId];
    const group = groupsById[m.skillId];
    const fwLabel = skill?.framework === 'ONET' ? 'O*NET' : (skill?.framework || (group ? 'Nhóm kỹ năng' : 'Chuẩn'));
    const displayName = skill?.nameVi || group?.nameVi || m.skillId;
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
              <div class="inset-panel">
                <div class="text-xs font-bold text-muted mb-1">CÂU GỐC TRONG JD (BẰNG CHỨNG)</div>
                <p class="text-sm" style="margin:0;font-style:italic;">"${escapeHtml(m.sentence)}"</p>
              </div>
              <div class="inset-panel">
                <div class="text-xs font-bold text-muted mb-1">KỸ NĂNG ĐỀ XUẤT (${escapeHtml(fwLabel)})</div>
                <div class="font-bold text-blue">${escapeHtml(displayName)} · Mức yêu cầu ${m.level}/3</div>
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
    `}
  `;
}

// === 3B. XEM / LOẠI BỎ CẶP KỸ NĂNG TƯƠNG ĐƯƠNG (S -> T) ===
export function renderExpertEquivalences(ctx) {
  const { user, state, uiState } = ctx;
  const scope = getExpertScope(user, state);
  const allEq = scope.equivalences;
  const skillsById = Object.fromEntries((state.skills || []).map(s => [s.id, s]));
  const statusFilter = uiState.expEqStatusFilter || 'ALL';
  const validRoleIds = new Set(scope.jobRoles.map(r => r.id));
  const roleFilter = (uiState.expEqRoleFilter && validRoleIds.has(uiState.expEqRoleFilter)) ? uiState.expEqRoleFilter : 'ALL';
  const search = (uiState.expEqSearch || '').trim().toLowerCase();

  let roleTargetIds = null;
  if (roleFilter !== 'ALL') {
    const role = scope.jobRoles.find(r => r.id === roleFilter);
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
          <option value="ALL" ${roleFilter === 'ALL' ? 'selected' : ''}>Tất cả vị trí ngành ${escapeHtml(scope.shortName)} (${scope.jobRoles.length})</option>
          ${scope.jobRoles.map(r => `<option value="${r.id}" ${roleFilter === r.id ? 'selected' : ''}>${escapeHtml(r.shortTitle || r.title)}</option>`).join('')}
        </select>

        <input class="input input-sm" id="exp-eq-search" style="width:250px;" placeholder="Tìm mã hoặc tên kỹ năng S, T..." value="${escapeHtml(uiState.expEqSearch || '')}" />

        <span class="badge badge-slate tabular-nums" style="margin-left:auto;">Hiển thị ${Math.min(cap, filtered.length)} / ${filtered.length} cặp</span>
      </div>
    </div>

    ${filtered.length === 0 ? `
      <div class="card" style="text-align:center;padding:42px 24px;">
        <h2 style="margin:0 0 6px;font-size:17px;color:var(--heading);">Không có cặp kỹ năng tương đương nào khớp bộ lọc</h2>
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
                      <span class="badge ${eq.nguon_kiem_tra === 'e5+gemini' ? 'badge-blue' : 'badge-amber'}">${escapeHtml(eq.nguon_kiem_tra || 'e5')}</span>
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
  const { user, state } = ctx;
  const scope = getExpertScope(user, state);
  const skillsById = Object.fromEntries((state.skills || []).map(s => [s.id, s]));
  const groupsById = Object.fromEntries((state.skillGroups || []).map(g => [g.id, g]));
  return `
    <div class="page-header">
      <div>
        <div class="page-eyebrow">${svgIcon('book', 14)}<span>Thư viện học liệu thẩm định · Ngành ${escapeHtml(scope.majorName)}</span></div>
        <h1 class="page-title">Tài nguyên &amp; Học phần Lộ trình</h1>
        <p class="page-subtitle">Gắn học phần tự chọn VLU và khóa học thực hành uy tín vào từng kỹ năng chuẩn thuộc ngành <strong>${escapeHtml(scope.majorName)}</strong>.</p>
      </div>
      <button class="btn btn-crimson btn-sm" data-action="open-add-resource-modal">
        ${svgIcon('plus', 15)}
        <span>Thêm tài nguyên</span>
      </button>
    </div>

    ${scope.resources.length === 0 ? `
      <div class="card" style="text-align:center;padding:42px 24px;">
        <h2 style="margin:0 0 6px;font-size:17px;color:var(--heading);">Chưa có tài nguyên riêng cho ngành ${escapeHtml(scope.majorName)}</h2>
        <p class="text-sm text-muted" style="margin:0 0 14px;">Bấm "Thêm tài nguyên" ở góc trên để bổ sung học phần tự chọn hoặc khóa học thực hành cho sinh viên ngành này.</p>
      </div>
    ` : `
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
            ${scope.resources.map(res => {
    const skill = skillsById[res.skillId];
    const group = groupsById[res.skillId];
    const displayName = skill?.nameVi || group?.nameVi || res.skillId;
    const badgeLabel = skill?.framework
      ? (skill.framework === 'ONET' ? 'O*NET' : skill.framework)
      : (group ? 'Nhóm kỹ năng' : 'Kỹ năng chuẩn');
    return `
                <tr>
                  <td>
                    <div class="font-bold text-sm" style="color:var(--heading);">${escapeHtml(displayName)}</div>
                    <div class="flex-center" style="gap:6px;margin-top:4px;">
                      <span class="badge ${skill ? 'badge-slate' : 'badge-blue'}">${escapeHtml(badgeLabel)}</span>
                      <span class="mono text-xs text-muted">${escapeHtml(res.skillId)}</span>
                    </div>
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
    `}
  `;
}

// === 5. PHẢN HỒI SINH VIÊN & CHẤT LƯỢNG XAI ===
export function renderExpertFeedback(ctx) {
  const { user, state, uiState } = ctx;
  const scope = getExpertScope(user, state);
  const userById = Object.fromEntries((state.users || []).map(u => [u.id, u]));
  const feedbacks = scope.feedbacks;
  const unreadList = feedbacks.filter(f => f.status !== 'reviewed');
  const reviewedList = feedbacks.filter(f => f.status === 'reviewed');
  const activeTab = uiState?.expFbTab === 'reviewed' ? 'reviewed' : 'pending';
  const shownList = activeTab === 'reviewed' ? reviewedList : unreadList;
  const avgRating = feedbacks.length
    ? (feedbacks.reduce((s, f) => s + Number(f.rating || 0), 0) / feedbacks.length).toFixed(1)
    : '—';

  return `
    <div class="page-header">
      <div>
        <div class="page-eyebrow">${svgIcon('messageSquare', 14)}<span>Đánh giá từ sinh viên ngành ${escapeHtml(scope.majorName)}</span></div>
        <h1 class="page-title">Phản hồi Sinh viên &amp; Kiểm định XAI</h1>
        <p class="page-subtitle">Ghi nhận đánh giá của sinh viên ngành <strong>${escapeHtml(scope.majorName)}</strong>. Phản hồi đã ghi nhận sẽ tự động chuyển sang mục <strong>Đã ghi nhận</strong> để danh sách chờ luôn gọn gàng.</p>
      </div>
      <span class="badge badge-emerald tabular-nums">${svgIcon('star', 12)} Trung bình ${avgRating}${feedbacks.length ? ' / 5.0' : ''} (${feedbacks.length} đánh giá)</span>
    </div>

    <div class="card card-compact mb-3">
      <div class="flex-between flex-wrap" style="gap:10px;">
        <div class="tabs" style="flex-wrap:wrap;">
          <button type="button" class="tab-btn ${activeTab === 'pending' ? 'active' : ''}" data-exp-fbtab="pending">
            ${svgIcon('alert', 13)} Chưa ghi nhận (${unreadList.length})
          </button>
          <button type="button" class="tab-btn ${activeTab === 'reviewed' ? 'active' : ''}" data-exp-fbtab="reviewed">
            ${svgIcon('check', 13)} Đã ghi nhận (${reviewedList.length})
          </button>
        </div>
        <span class="badge badge-slate tabular-nums">Hiển thị ${shownList.length} mục</span>
      </div>
    </div>

    ${shownList.length === 0 ? `
      <div class="card" style="text-align:center;padding:42px 24px;">
        ${activeTab === 'pending' ? `
          <h2 style="margin:0 0 6px;font-size:17px;color:var(--heading);">${feedbacks.length === 0 ? 'Chưa có phản hồi nào từ sinh viên' : 'Tất cả phản hồi của sinh viên ngành đã được ghi nhận'}</h2>
          <p class="text-sm text-muted" style="margin:0${reviewedList.length > 0 ? ' 0 14px' : ''};">${feedbacks.length === 0 ? 'Khi sinh viên gửi đánh giá trong mục Đánh giá & Phản hồi, nội dung sẽ hiển thị ngay tại đây.' : 'Hiện không còn phản hồi mới nào chờ xử lý.'}</p>
          ${reviewedList.length > 0 ? `
            <button type="button" class="btn btn-sm" data-exp-fbtab="reviewed">
              ${svgIcon('check', 14)} Xem mục Đã ghi nhận (${reviewedList.length})
            </button>
          ` : ''}
        ` : `
          <h2 style="margin:0 0 6px;font-size:17px;color:var(--heading);">Chưa có phản hồi nào trong mục Đã ghi nhận</h2>
          <p class="text-sm text-muted" style="margin:0${unreadList.length > 0 ? ' 0 14px' : ''};">Bấm <strong>Đánh dấu đã ghi nhận</strong> ở mục Chưa ghi nhận để chuyển phản hồi vào đây.</p>
          ${unreadList.length > 0 ? `
            <button type="button" class="btn btn-sm" data-exp-fbtab="pending">
              ${svgIcon('alert', 14)} Mở mục Chưa ghi nhận (${unreadList.length})
            </button>
          ` : ''}
        `}
      </div>
    ` : `
      <div class="card">
        <div class="section-header">
          <h2 class="section-title" style="margin:0;">${activeTab === 'pending' ? 'Phản hồi chưa ghi nhận' : 'Phản hồi đã ghi nhận'} (${shownList.length})</h2>
          <span class="badge ${activeTab === 'pending' ? 'badge-amber' : 'badge-emerald'}">${activeTab === 'pending' ? 'Đang chờ ghi nhận' : 'Lưu trữ đã ghi nhận'}</span>
        </div>
        <div class="list-divided">
          ${shownList.map(fb => {
            const stu = userById[fb.studentId];
            const isReviewed = fb.status === 'reviewed';
            return `
              <div class="list-row">
                <div class="flex-between mb-1 flex-wrap" style="gap:8px;">
                  <div class="flex-center flex-wrap" style="gap:8px;">
                    <span class="badge badge-blue">${escapeHtml(fb.studentId)}</span>
                    ${stu ? `<span class="text-sm font-bold" style="color:var(--heading);">${escapeHtml(stu.name)}</span>` : ''}
                    ${stu?.className ? `<span class="text-xs text-muted">(${escapeHtml(stu.className)})</span>` : ''}
                    <span class="text-xs text-muted">·</span>
                    <strong class="text-sm" style="color:var(--heading);">${escapeHtml(fb.target)}</strong>
                  </div>
                  <div class="flex-center flex-wrap" style="gap:8px;">
                    <span style="color:var(--amber);font-weight:700;letter-spacing:1px;">${'★'.repeat(fb.rating)}${'☆'.repeat(5 - fb.rating)}</span>
                    <span class="badge ${isReviewed ? 'badge-emerald' : 'badge-amber'}">${isReviewed ? 'Đã ghi nhận' : 'Mới'}</span>
                    <span class="text-xs text-muted tabular-nums">${escapeHtml(fb.createdAt)}</span>
                  </div>
                </div>
                <p class="text-sm text-secondary" style="margin:6px 0 10px;line-height:1.6;">"${escapeHtml(fb.comment)}"</p>
                <div class="toolbar">
                  <button type="button" class="btn btn-xs ${isReviewed ? '' : 'btn-emerald'}" data-fb-toggle-status="${escapeHtml(fb.id)}" data-next-status="${isReviewed ? 'new' : 'reviewed'}">
                    ${svgIcon('check', 12)} ${isReviewed ? 'Chuyển lại chưa ghi nhận' : 'Đánh dấu đã ghi nhận'}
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
