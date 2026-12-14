// Toàn bộ 5 màn hình dành cho vai trò QUẢN TRỊ VIÊN (ADMIN) — Vận hành Toàn trường Đại học Văn Lang:
// 1. Tổng quan Hệ thống, Kiến trúc 5 tầng & Giám sát tiến độ HITL
// 2. Thống kê CTĐT đáp ứng Thị trường theo từng Khoa / Ngành + Xuất CSV
// 3. Kho dữ liệu Đa ngành & Nạp JD (Vị trí/JD, Khoa/Ngành, Học phần/CLO, Kỹ năng, CSDL JSON/CSV)
// 4. Cấu hình Mô hình Google Gemini AI (Dành riêng cho Admin) & Trọng số Công thức xác định
// 5. Quản lý Người dùng & Phân quyền 3 vai trò

import { escapeHtml, svgIcon, getInitials, renderMajorOptgroups } from '../components/layout.js';
import { TAXONOMY_STATS } from '../data/skills.js';
import { INITIAL_USERS } from '../data/users.js';
import { store } from '../engine/store.js';
import { hasLiveAIConfigured, getActiveAIProviderLabel } from '../engine/rag.js';

// === 1. TỔNG QUAN HỆ THỐNG ===
export function renderAdminOverview(ctx) {
  const { state, analytics } = ctx;
  const totalClos = state.courses.reduce((s, c) => s + c.clos.length, 0);
  const majorsCount = (state.majors || []).length;
  const blocksCount = new Set((state.majors || []).map(m => m.block || m.faculty).filter(Boolean)).size;
  const facultiesCount = new Set((state.majors || []).map(m => m.faculty).filter(Boolean)).size;
  const cloApproved = state.cloMappings.filter(m => m.status === 'approved').length;
  const cloPending = state.cloMappings.filter(m => m.status === 'pending').length;
  const jdApproved = state.jdMappings.filter(m => m.status === 'approved').length;
  const jdPending = state.jdMappings.filter(m => m.status === 'pending').length;
  const aiLive = hasLiveAIConfigured(state.config);
  const e5 = ctx.uiState?.e5Health;
  const e5Ready = Boolean(e5 && e5.ok);

  return `
    <div class="page-header">
      <div>
        <div class="page-eyebrow">${svgIcon('shield', 14)}<span>Quản trị Hệ thống Đa ngành · Trường Đại học Văn Lang</span></div>
        <h1 class="page-title">Tổng quan Vận hành Hệ thống</h1>
        <p class="page-subtitle">Giám sát độ phủ chương trình đào tạo toàn trường, quản trị kho JD đa ngành, theo dõi tiến độ thẩm định HITL và vận hành kết nối Google Gemini AI.</p>
      </div>
      <div class="toolbar">
        <button class="btn btn-sm" data-nav="admin/config">
          ${svgIcon('sliders', 14)}
          <span>Cấu hình Gemini AI</span>
        </button>
        <button class="btn btn-crimson btn-sm" data-action="open-add-jd-modal">
          ${svgIcon('plus', 14)}
          <span>Nạp JD &amp; AI Mapping SV</span>
        </button>
      </div>
    </div>

    <div class="grid-4 mb-3">
      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Khoa &amp; Khối ngành</span>
          <span class="kpi-icon crimson">${svgIcon('building', 15)}</span>
        </div>
        <div class="kpi-value crimson">${majorsCount} <span style="font-size:14px;color:var(--text-muted);font-weight:600;">ngành</span></div>
        <div class="kpi-meta">${blocksCount} khối ngành · ${facultiesCount} khoa · ${state.courses.length} HP (${totalClos} CLO)</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Khung kỹ năng chuẩn</span>
          <span class="kpi-icon blue">${svgIcon('layers', 15)}</span>
        </div>
        <div class="kpi-value blue">${state.skills.length} <span style="font-size:13px;color:var(--text-muted);font-weight:600;">/ ${TAXONOMY_STATS.total}+</span></div>
        <div class="kpi-meta">ESCO · O*NET · Khung chuyên ngành</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Kho vị trí &amp; JD</span>
          <span class="kpi-icon emerald">${svgIcon('briefcase', 15)}</span>
        </div>
        <div class="kpi-value emerald">${analytics.totalJDs} <span style="font-size:14px;color:var(--text-muted);font-weight:600;">JD</span></div>
        <div class="kpi-meta">Trên ${state.jobRoles.length} nhóm vị trí đa ngành</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Đáp ứng CTĐT / Thị trường</span>
          <span class="kpi-icon amber">${svgIcon('barChart', 15)}</span>
        </div>
        <div class="kpi-value">${analytics.coverageScore}%</div>
        <div class="kpi-meta">${analytics.zeroCourseGaps.length} khoảng trống cần bổ sung học phần</div>
      </div>
    </div>

    <div class="grid-sidebar-right">
      <!-- Kiến trúc 5 tầng -->
      <div class="card">
        <div class="section-header">
          <h3 class="section-title" style="margin:0;">Kiến trúc 5 tầng Hệ thống</h3>
          <span class="badge badge-emerald">Trực tuyến</span>
        </div>
        <div class="stack-sm">
          ${[
            { layer: '1. Giao diện & Phân quyền (SPA RBAC)', tech: '3 không gian tách biệt: Sinh viên · Giảng viên · Quản trị viên', status: 'Hoạt động', cls: 'badge-emerald' },
            { layer: '2. Nghiệp vụ & Chấm điểm Xác định', tech: `Deterministic Weighted Scoring (Essential ×${state.config.essentialWeight}, Optional ×${state.config.optionalWeight})`, status: 'Xác định 100%', cls: 'badge-blue' },
            {
              layer: '3. Truy xuất Bằng chứng (Hybrid RAG)',
              tech: e5Ready
                ? `Hybrid BM25 + ${e5.model || 'multilingual-e5'} (${e5.dim || 1024} chiều · ${e5.chunks || 0} mảnh RAG · ${e5.skills || 0} kỹ năng)`
                : 'Chunker + BM25/IDF cục bộ (bật ai_service\\chay_e5.bat để kích hoạt vector E5)',
              status: e5Ready ? 'E5 Hybrid Live' : 'BM25 dự phòng',
              cls: e5Ready ? 'badge-emerald' : 'badge-amber'
            },
            { layer: '4. Mô hình AI duy nhất (Google Gemini)', tech: aiLive ? `Đang kết nối: ${getActiveAIProviderLabel(state.config)} (Quản lý tập trung tại Admin)` : 'Local Deterministic RAG dự phòng (Chờ Admin nhập Gemini API Key)', status: aiLive ? 'Gemini Live' : 'Local Engine', cls: aiLive ? 'badge-emerald' : 'badge-purple' },
            { layer: '5. Kho dữ liệu JSON & 8 File CSV', tech: 'JSON Relational Store + 8 tập CSV chuẩn (CLO, JD, Skills, Chunks)', status: store.serverSyncStatus === 'synced' ? 'Đã đồng bộ' : 'LocalStorage', cls: 'badge-slate' }
          ].map(row => `
            <div class="card card-compact card-soft flex-between flex-wrap" style="gap:10px;">
              <div>
                <strong class="text-sm" style="color:var(--heading);">${row.layer}</strong>
                <div class="text-xs text-muted mt-1">${escapeHtml(row.tech)}</div>
              </div>
              <span class="badge ${row.cls}">${row.status}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Giám sát tiến độ Thẩm định Học thuật (do Giảng viên phụ trách) -->
      <div class="stack-md">
        <div class="card">
          <h3 class="section-title">Giám sát Thẩm định HITL</h3>
          <p class="text-xs text-muted" style="margin:-6px 0 12px;">
            Tiến độ thẩm định chuyên môn do Hội đồng <strong>Giảng viên</strong> thực hiện.
          </p>
          <div class="stack-sm">
            <div class="card card-compact card-soft">
              <div class="flex-between text-xs mb-1">
                <span class="font-bold">Ánh xạ CLO → Kỹ năng</span>
                <span class="tabular-nums font-bold">${cloApproved}/${state.cloMappings.length}</span>
              </div>
              <div class="bar-track" style="height:7px;">
                <div class="bar-fill emerald" style="width:${state.cloMappings.length ? Math.round((cloApproved / state.cloMappings.length) * 100) : 0}%;"></div>
              </div>
              <div class="text-xs text-muted mt-1">${cloPending} mục đang chờ Giảng viên duyệt</div>
            </div>

            <div class="card card-compact card-soft">
              <div class="flex-between text-xs mb-1">
                <span class="font-bold">Ánh xạ JD → Kỹ năng</span>
                <span class="tabular-nums font-bold">${jdApproved}/${state.jdMappings.length}</span>
              </div>
              <div class="bar-track" style="height:7px;">
                <div class="bar-fill" style="width:${state.jdMappings.length ? Math.round((jdApproved / state.jdMappings.length) * 100) : 0}%;"></div>
              </div>
              <div class="text-xs text-muted mt-1">${jdPending} cặp JD đang chờ kiểm định nhiễu</div>
            </div>
          </div>
        </div>

        <div class="card">
          <h3 class="section-title">Thao tác quản trị nhanh</h3>
          <div class="stack-sm">
            <button class="btn btn-sm" style="width:100%;justify-content:flex-start;" data-nav="admin/analytics">
              ${svgIcon('barChart', 14)} Xem báo cáo độ phủ CTĐT
            </button>
            <button class="btn btn-sm" style="width:100%;justify-content:flex-start;" data-nav="admin/data">
              ${svgIcon('database', 14)} Quản trị Kho dữ liệu &amp; CSV/JSON
            </button>
            <button class="btn btn-sm" style="width:100%;justify-content:flex-start;" data-nav="admin/users">
              ${svgIcon('users', 14)} Quản lý Tài khoản (${state.users.length})
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

// === 2. THỐNG KÊ CTĐT ĐÁP ỨNG THỊ TRƯỜNG ===
export function renderAdminAnalytics(ctx) {
  const { state, analytics, uiState } = ctx;
  const majors = state.majors || [];
  const majorFilter = uiState.adminMajorFilter || 'ALL';
  const currentMajor = majors.find(m => m.id === majorFilter);
  const skillGroups = Array.isArray(state.skillGroups) && state.skillGroups.length > 0 ? state.skillGroups : null;

  // Nếu có state.skillGroups -> gom thống kê theo nhóm hiển thị (nhu cầu nhóm = TB top-3 kỹ năng thật trong nhóm)
  let groupedCoverageRows = null;
  if (skillGroups) {
    const groupById = Object.fromEntries(skillGroups.map(g => [g.id, g]));
    const bucket = new Map();
    for (const r of analytics.skillCoverageRows) {
      const gid = r.skill.groupId;
      if (!gid || !groupById[gid]) continue;
      if (!bucket.has(gid)) bucket.set(gid, []);
      bucket.get(gid).push(r);
    }
    groupedCoverageRows = Array.from(bucket.entries()).map(([gid, items]) => {
      const sorted = [...items].sort((a, b) => b.jdPct - a.jdPct || b.courseCount - a.courseCount);
      const top3 = sorted.slice(0, Math.min(3, sorted.length));
      const avgJdPct = top3.length ? Math.round(top3.reduce((s, x) => s + x.jdPct, 0) / top3.length) : 0;
      const allCourseCodes = [...new Set(items.flatMap(x => x.courseCodes || []))];
      return {
        group: groupById[gid],
        jdPct: avgJdPct,
        courseCount: allCourseCodes.length,
        courseCodes: allCourseCodes,
        members: sorted
      };
    }).sort((a, b) => b.jdPct - a.jdPct || a.courseCount - b.courseCount);
  }

  const dynamicGaps = groupedCoverageRows
    ? groupedCoverageRows.filter(g => g.jdPct >= 25 && g.courseCount <= 1).slice(0, 6)
    : analytics.lowCoverageGaps.slice(0, 6);

  return `
    <div class="page-header">
      <div>
        <div class="page-eyebrow">${svgIcon('barChart', 14)}<span>Phân tích độ phủ Chương trình đào tạo</span></div>
        <h1 class="page-title">Thống kê CTĐT &amp; Thị trường (${escapeHtml(currentMajor ? currentMajor.shortName : 'Toàn trường')})</h1>
        <p class="page-subtitle">Đối sánh kỹ năng doanh nghiệp đòi hỏi trên ${analytics.totalJDs} tin tuyển dụng với độ phủ học phần của từng Khoa / Ngành đào tạo.</p>
      </div>
      <div class="toolbar">
        <select class="select select-sm" style="min-width:255px;" id="admin-major-filter">
          <option value="ALL" ${majorFilter === 'ALL' ? 'selected' : ''}>Tất cả Khoa &amp; Ngành (${majors.length} ngành)</option>
          ${renderMajorOptgroups(majors, majorFilter)}
        </select>
        <button class="btn btn-primary btn-sm" data-action="export-analytics-csv">
          ${svgIcon('download', 14)}
          <span>Xuất CSV</span>
        </button>
      </div>
    </div>

    <div class="grid-3 mb-3">
      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Độ phủ CTĐT (có trọng số)</span>
          <span class="kpi-icon blue">${svgIcon('award', 15)}</span>
        </div>
        <div class="kpi-value blue">${analytics.coverageScore}%</div>
        <div class="kpi-meta">${escapeHtml(currentMajor ? currentMajor.name : 'Toàn bộ các Khoa / Ngành VLU')}</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Tin tuyển dụng đối chiếu</span>
          <span class="kpi-icon">${svgIcon('briefcase', 15)}</span>
        </div>
        <div class="kpi-value">${analytics.totalJDs} JD</div>
        <div class="kpi-meta">${analytics.approvedMappingsCount} ánh xạ đã duyệt · ${analytics.pendingMappingsCount} chờ duyệt</div>
      </div>

      <div class="kpi-card" style="border-color:var(--amber-border);background:var(--amber-soft);">
        <div class="kpi-top">
          <span class="kpi-label" style="color:var(--amber);">Khoảng trống cần chú ý</span>
          <span class="kpi-icon amber">${svgIcon('alert', 15)}</span>
        </div>
        <div class="kpi-value amber">${dynamicGaps.length} <span style="font-size:14px;font-weight:600;">kỹ năng</span></div>
        <div class="kpi-meta">Nhu cầu ≥ 25% JD nhưng ≤ 1 học phần rèn luyện</div>
      </div>
    </div>

    <div class="grid-split-equal">
      <div class="card">
        <h3 class="section-title">Kỹ năng thị trường đòi hỏi nhiều nhất</h3>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Kỹ năng chuẩn</th>
                <th style="width:120px;">% JD đòi hỏi</th>
                <th style="width:74px;">Số HP</th>
              </tr>
            </thead>
            <tbody>
              ${groupedCoverageRows
                ? groupedCoverageRows.slice(0, 14).map(r => `
                  <tr>
                    <td>
                      <details>
                        <summary style="cursor:pointer;list-style:none;">
                          <div class="font-bold text-sm" style="color:var(--heading);">${escapeHtml(r.group.nameVi)} <span class="badge badge-slate" style="font-size:10px;">${r.members.length} KN thật</span></div>
                          <div class="text-xs text-muted">${r.courseCodes.length ? r.courseCodes.slice(0, 5).join(', ') : 'Chưa có học phần rèn'} · <em>Bấm xem kỹ năng thật</em></div>
                        </summary>
                        <div class="mt-2 stack-sm" style="gap:4px;padding-left:8px;border-left:2px solid var(--border);">
                          ${r.members.slice(0, 10).map(m => `
                            <div class="text-xs">
                              <span class="mono font-bold">${escapeHtml(m.skill.id)}</span>
                              <span class="badge badge-slate" style="font-size:9px;">${escapeHtml(m.skill.framework === 'ONET' ? 'O*NET' : m.skill.framework)}</span>
                              ${escapeHtml(m.skill.nameVi || m.skill.nameEn)}
                              ${m.skill.uri ? `<a href="${escapeHtml(m.skill.uri)}" target="_blank" rel="noopener noreferrer" class="text-blue">URI ↗</a>` : ''}
                            </div>
                          `).join('')}
                        </div>
                      </details>
                    </td>
                    <td>
                      <div class="bar-track" style="height:6px;margin-bottom:4px;">
                        <div class="bar-fill ${r.courseCount === 0 ? 'crimson' : ''}" style="width:${Math.min(100, r.jdPct)}%;"></div>
                      </div>
                      <span class="text-xs font-bold tabular-nums">${r.jdPct}%</span>
                    </td>
                    <td>
                      <span class="badge ${r.courseCount === 0 ? 'badge-amber' : 'badge-emerald'}">${r.courseCount} HP</span>
                    </td>
                  </tr>
                `).join('')
                : analytics.skillCoverageRows.slice(0, 14).map(r => `
                  <tr>
                    <td>
                      <div class="font-bold text-sm" style="color:var(--heading);">${escapeHtml(r.skill.nameVi || r.skill.nameEn)}</div>
                      <div class="text-xs text-muted">${r.skill.framework} · ${r.courseCodes.length ? r.courseCodes.join(', ') : 'Chưa có học phần rèn'}</div>
                    </td>
                    <td>
                      <div class="bar-track" style="height:6px;margin-bottom:4px;">
                        <div class="bar-fill ${r.courseCount === 0 ? 'crimson' : ''}" style="width:${r.jdPct}%;"></div>
                      </div>
                      <span class="text-xs font-bold tabular-nums">${r.jdPct}%</span>
                    </td>
                    <td>
                      <span class="badge ${r.courseCount === 0 ? 'badge-amber' : 'badge-emerald'}">${r.courseCount} HP</span>
                    </td>
                  </tr>
                `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <h3 class="section-title" style="color:var(--vlu-red);">Khoảng trống &amp; Khuyến nghị cập nhật CTĐT</h3>
        <div class="stack-sm">
          ${dynamicGaps.length === 0 ? `
            <div class="card card-compact card-soft text-sm text-emerald">
              Các kỹ năng trọng yếu của khối ngành này đều đã có từ 2 học phần trở lên rèn luyện.
            </div>
          ` : dynamicGaps.map(g => `
            <div class="card card-compact card-soft" style="border-left:3.5px solid ${g.courseCount === 0 ? 'var(--vlu-red)' : 'var(--amber)'};">
              <div class="flex-between">
                <strong class="text-sm text-crimson">${escapeHtml(g.group ? g.group.nameVi : (g.skill.nameVi || g.skill.nameEn))}</strong>
                <span class="badge ${g.courseCount === 0 ? 'badge-crimson' : 'badge-amber'}">${g.courseCount} HP</span>
              </div>
              <div class="text-xs font-bold text-secondary mt-1 tabular-nums">${g.jdPct}% tin tuyển dụng trong nhóm ngành đòi hỏi</div>
              <div class="text-xs text-muted mt-1">Khuyến nghị mở học phần tự chọn hoặc tăng thực hành cho nhóm vị trí: ${escapeHtml(g.demandingRoles.join(', ') || 'Chuyên ngành')}</div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}

// === 3. KHO DỮ LIỆU ĐA NGÀNH & NẠP JD ===
export function renderAdminData(ctx) {
  const { state, uiState } = ctx;
  const tab = uiState.adminDataTab || 'jobs';
  const majors = state.majors || [];
  const majorById = Object.fromEntries(majors.map(m => [m.id, m]));
  const majorFilter = uiState.adminDataMajorFilter || 'ALL';
  const selectedFilterMajor = majorById[majorFilter] || null;
  const matchMajorItem = (itemMajorId, allowAll = false) => {
    if (majorFilter === 'ALL') return true;
    if (majorFilter === 'COMMON') return itemMajorId === 'ALL';
    if (allowAll && itemMajorId === 'ALL') return true;
    if (itemMajorId === majorFilter) return true;
    return Boolean(selectedFilterMajor?.seedGroupId && itemMajorId === selectedFilterMajor.seedGroupId);
  };

  const filteredCourses = state.courses.filter(c => matchMajorItem(c.majorId, true));
  const commonCoursesCount = state.courses.filter(c => c.majorId === 'ALL').length;
  const filteredSkills = state.skills.filter(s => matchMajorItem(s.majorId, true));
  const filteredJobs = state.jobRoles.filter(r => matchMajorItem(r.majorId, true));
  const jdReport = uiState.lastJdMappingReport || null;

  return `
    <div class="page-header">
      <div>
        <div class="page-eyebrow">${svgIcon('database', 14)}<span>Quản trị Kho tri thức &amp; Dữ liệu Đa ngành</span></div>
        <h1 class="page-title">Kho Dữ liệu Đa ngành &amp; Nạp JD</h1>
        <p class="page-subtitle">Quản lý đầy đủ ${majors.length} ngành thuộc 9 khối ngành VLU, Đề cương học phần, Khung kỹ năng, Kho JD tuyển dụng và CSDL hệ thống (đồng bộ JSON &amp; 9 tệp CSV).</p>
      </div>
      <div class="toolbar">
        <button class="btn btn-sm" data-action="open-add-major-modal">${svgIcon('plus', 14)} Khoa / Ngành</button>
        <button class="btn btn-sm" data-action="open-add-course-modal">${svgIcon('plus', 14)} Đề cương HP</button>
        <button class="btn btn-crimson btn-sm" data-action="open-add-jd-modal">${svgIcon('sparkles', 14)} Nạp JD &amp; AI Mapping SV</button>
      </div>
    </div>

    ${jdReport ? renderLiveJdMappingReportCard(jdReport, majorById) : ''}

    <div class="card card-compact mb-3">
      <div class="flex-between flex-wrap" style="gap:12px;">
        <div class="tabs" style="flex-wrap:wrap;">
          <button class="tab-btn ${tab === 'jobs' ? 'active' : ''}" data-admin-datatab="jobs">${svgIcon('briefcase', 13)} Vị trí &amp; JD (${filteredJobs.length})</button>
          <button class="tab-btn ${tab === 'majors' ? 'active' : ''}" data-admin-datatab="majors">${svgIcon('building', 13)} Khoa &amp; Ngành (${majors.length})</button>
          <button class="tab-btn ${tab === 'courses' ? 'active' : ''}" data-admin-datatab="courses">${svgIcon('book', 13)} Học phần &amp; CLO (${filteredCourses.length})</button>
          <button class="tab-btn ${tab === 'skills' ? 'active' : ''}" data-admin-datatab="skills">${svgIcon('layers', 13)} Khung năng lực (${filteredSkills.length})</button>
          <button class="tab-btn ${tab === 'database' ? 'active' : ''}" data-admin-datatab="database">${svgIcon('database', 13)} CSDL (JSON/CSV)</button>
        </div>
        ${tab !== 'majors' && tab !== 'database' ? `
          <select class="select select-sm" style="min-width:270px;" id="admin-data-major-filter">
            <option value="ALL" ${majorFilter === 'ALL' ? 'selected' : ''}>Tất cả khối ngành (${majors.length} ngành)</option>
            <option value="COMMON" ${majorFilter === 'COMMON' ? 'selected' : ''}>Môn / Kỹ năng bắt buộc toàn trường (${commonCoursesCount} HP)</option>
            ${renderMajorOptgroups(majors, majorFilter)}
          </select>
        ` : ''}
      </div>
    </div>

    ${tab === 'majors' ? (() => {
      const blockFilter = uiState.adminMajorBlockFilter || 'ALL';
      const majorSearch = (uiState.adminMajorSearch || '').trim().toLowerCase();
      const allBlocks = [];
      const seenB = new Set();
      for (const m of majors) {
        const b = m.block || m.faculty || 'Khối ngành khác';
        if (!seenB.has(b)) { seenB.add(b); allBlocks.push(b); }
      }
      const shownMajors = majors.filter(m => {
        const b = m.block || m.faculty || 'Khối ngành khác';
        if (blockFilter !== 'ALL' && b !== blockFilter) return false;
        if (majorSearch) {
          const hay = `${m.majorCode || ''} ${m.name || ''} ${m.faculty || ''} ${b} ${m.codePrefix || ''}`.toLowerCase();
          if (!hay.includes(majorSearch)) return false;
        }
        return true;
      });
      const grouped = new Map();
      for (const m of shownMajors) {
        const b = m.block || m.faculty || 'Khối ngành khác';
        if (!grouped.has(b)) grouped.set(b, []);
        grouped.get(b).push(m);
      }
      return `
        <div class="card card-compact mb-3">
          <div class="toolbar">
            <select class="select select-sm" id="admin-major-block-filter" style="min-width:280px;">
              <option value="ALL" ${blockFilter === 'ALL' ? 'selected' : ''}>Tất cả ${allBlocks.length} khối ngành (${majors.length} ngành)</option>
              ${allBlocks.map(b => `<option value="${escapeHtml(b)}" ${blockFilter === b ? 'selected' : ''}>${escapeHtml(b)} (${majors.filter(m => (m.block || m.faculty) === b).length})</option>`).join('')}
            </select>
            <input class="input input-sm" id="admin-major-search" style="width:270px;" placeholder="Tìm mã ngành (7480201), tên ngành, khoa..." value="${escapeHtml(uiState.adminMajorSearch || '')}" />
            <span class="badge badge-emerald tabular-nums" title="Thể chất (Bơi lội) & Anh văn bắt buộc cho mọi khối ngành">+${commonCoursesCount} HP bắt buộc toàn trường</span>
            <span class="badge badge-slate tabular-nums" style="margin-left:auto;">Hiển thị ${shownMajors.length} / ${majors.length} ngành VLU</span>
          </div>
        </div>

        ${shownMajors.length === 0 ? `
          <div class="card" style="text-align:center;padding:36px;">
            <div class="text-muted">Không tìm thấy ngành đào tạo khớp từ khóa lọc.</div>
          </div>
        ` : `
          <div class="stack-md">
            ${Array.from(grouped.entries()).map(([blockName, items]) => `
              <div class="card">
                <div class="section-header" style="margin-bottom:10px;">
                  <div class="flex-center flex-wrap" style="gap:8px;">
                    <h3 class="section-title" style="margin:0;">${escapeHtml(blockName)}</h3>
                    <span class="badge badge-crimson tabular-nums">${items.length} ngành</span>
                  </div>
                  <span class="text-xs text-muted">Nguồn chính thức: vlu.edu.vn (2026)</span>
                </div>
                <div class="table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th style="width:105px;">Mã ngành</th>
                        <th>Tên ngành đào tạo</th>
                        <th>Khoa quản lý</th>
                        <th style="width:155px;">Chương trình</th>
                        <th style="width:165px;">Dữ liệu (HP · JD · SV)</th>
                        <th style="width:82px;">VLU</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${items.map(m => {
                        const cCount = state.courses.filter(c => c.majorId === m.id).length;
                        const jCount = state.jobRoles.filter(j => j.majorId === m.id).length;
                        const uCount = state.users.filter(u => u.role === 'student' && u.majorId === m.id).length;
                        return `
                          <tr>
                            <td class="mono font-bold text-crimson">${escapeHtml(m.majorCode || m.codePrefix || '—')}</td>
                            <td>
                              <div class="font-bold text-sm" style="color:var(--heading);">${escapeHtml(m.name)}</div>
                              ${m.seedGroupId && m.seedGroupId !== m.id ? `<div class="text-xs text-muted">Liên kết nhóm dữ liệu: <span class="mono">${escapeHtml(m.seedGroupId)}</span></div>` : ''}
                            </td>
                            <td class="text-xs text-secondary">${escapeHtml(m.faculty)}</td>
                            <td>
                              <div class="flex-center flex-wrap" style="gap:4px;">
                                ${m.standardProgram !== false ? `<span class="badge badge-slate" style="font-size:10.5px;">Tiêu chuẩn</span>` : ''}
                                ${m.specialProgram ? `<span class="badge badge-purple" style="font-size:10.5px;">Đặc biệt</span>` : ''}
                              </div>
                            </td>
                            <td class="text-xs tabular-nums">
                              <span class="badge ${cCount > 0 ? 'badge-blue' : 'badge-slate'}" style="font-size:10.5px;">${cCount} HP</span>
                              <span class="badge ${jCount > 0 ? 'badge-emerald' : 'badge-slate'}" style="font-size:10.5px;">${jCount} JD</span>
                              <span class="badge badge-slate" style="font-size:10.5px;">${uCount} SV</span>
                            </td>
                            <td>
                              ${m.url ? `<a href="${escapeHtml(m.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-xs">Xem ↗</a>` : '<span class="text-xs text-muted">—</span>'}
                            </td>
                          </tr>
                        `;
                      }).join('')}
                    </tbody>
                  </table>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      `;
    })() : tab === 'courses' ? (() => {
      const majorSpecificCount = filteredCourses.filter(c => c.majorId !== 'ALL').length;
      const mandatoryAllCount = filteredCourses.filter(c => c.majorId === 'ALL').length;
      return `
      <div class="card">
        <div class="flex-between flex-wrap mb-2" style="gap:8px;">
          <div class="text-xs text-secondary">
            Hiển thị <strong>${filteredCourses.length}</strong> học phần (${majorSpecificCount} học phần thuộc Khoa/Ngành · <strong>${mandatoryAllCount}</strong> học phần bắt buộc toàn trường như Thể chất &amp; Anh văn).
          </div>
          <span class="badge badge-emerald">Thể chất &amp; Anh văn áp dụng cho tất cả ${majors.length} ngành</span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Mã HP</th>
                <th>Tên học phần</th>
                <th>Phạm vi / Khoa ngành</th>
                <th>Học kỳ</th>
                <th>TC</th>
                <th>CLO &amp; Ánh xạ</th>
              </tr>
            </thead>
            <tbody>
              ${filteredCourses.map(c => {
                const cloIds = new Set(c.clos.map(x => x.id));
                const mapCount = state.cloMappings.filter(m => cloIds.has(m.cloId) && m.status !== 'rejected' && m.status !== 'deprecated').length;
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
                    <td><span class="badge badge-slate">${escapeHtml(c.semester)}</span></td>
                    <td>${c.credits}</td>
                    <td><span class="badge badge-blue">${c.clos.length} CLO → ${mapCount} kỹ năng</span></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    })() : tab === 'skills' ? (() => {
      const fwFilter = uiState.adminSkillFwFilter || 'ALL';
      const skSearch = (uiState.adminSkillSearch || '').trim().toLowerCase();
      const groupById = Object.fromEntries((state.skillGroups || []).map(g => [g.id, g]));
      let shownSkills = filteredSkills.filter(s => {
        if (fwFilter === 'ALL') return true;
        if (fwFilter === 'ONET') return s.framework === 'ONET' || s.framework === 'O*NET';
        return s.framework === fwFilter;
      });
      if (skSearch) {
        shownSkills = shownSkills.filter(s =>
          (s.id || '').toLowerCase().includes(skSearch) ||
          (s.nameEn || '').toLowerCase().includes(skSearch) ||
          (s.nameVi || '').toLowerCase().includes(skSearch)
        );
      }
      const cap = 200;
      return `
      <div class="card">
        <div class="flex-between flex-wrap mb-2" style="gap:10px;">
          <div class="toolbar">
            <select class="select select-sm" id="admin-skill-fw-filter" style="min-width:170px;">
              <option value="ALL" ${fwFilter === 'ALL' ? 'selected' : ''}>Tất cả khung (${filteredSkills.length})</option>
              <option value="ESCO" ${fwFilter === 'ESCO' ? 'selected' : ''}>ESCO</option>
              <option value="ONET" ${fwFilter === 'ONET' ? 'selected' : ''}>O*NET 31.0</option>
              <option value="IS2020" ${fwFilter === 'IS2020' ? 'selected' : ''}>IS2020</option>
            </select>
            <input class="input input-sm" id="admin-skill-search" style="width:240px;" placeholder="Tìm mã gốc, tên EN hoặc tên VI..." value="${escapeHtml(uiState.adminSkillSearch || '')}" />
          </div>
          <span class="text-xs text-muted tabular-nums">Hiển thị ${Math.min(cap, shownSkills.length)} / ${shownSkills.length} kỹ năng thật</span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Mã gốc</th>
                <th>Khung / Loại</th>
                <th>Ngành</th>
                <th>Tên EN (gốc)</th>
                <th>Tên VI (dịch)</th>
                <th>Link URI</th>
              </tr>
            </thead>
            <tbody>
              ${shownSkills.slice(0, cap).map(s => {
                const mj = majorById[s.majorId];
                const grp = s.groupId ? groupById[s.groupId] : null;
                const fwText = s.framework === 'ONET' ? 'O*NET' : s.framework;
                return `
                  <tr>
                    <td class="mono text-xs">${escapeHtml(s.id)}</td>
                    <td>
                      <span class="badge ${s.framework === 'ESCO' ? 'badge-blue' : s.framework === 'IS2020' ? 'badge-crimson' : 'badge-emerald'}">${escapeHtml(fwText)}</span>
                      ${s.type ? `<span class="badge badge-slate" style="font-size:10px;">${escapeHtml(s.type)}</span>` : ''}
                    </td>
                    <td><span class="badge badge-slate">${escapeHtml(s.majorId === 'ALL' ? 'Liên ngành' : (mj ? mj.shortName : s.majorId))}</span></td>
                    <td>
                      <div class="text-sm font-bold" style="color:var(--heading);">${escapeHtml(s.nameEn || 'chưa có')}</div>
                      ${grp ? `<div class="text-xs text-muted">Nhóm: ${escapeHtml(grp.nameVi)}</div>` : ''}
                    </td>
                    <td>
                      <div class="text-sm">${s.nameVi ? escapeHtml(s.nameVi) : '<span class="text-muted">chưa có</span>'}</div>
                      ${s.nameViSource ? `<div class="text-xs text-muted">${escapeHtml(s.nameViSource)}</div>` : ''}
                    </td>
                    <td class="text-xs">
                      ${s.uri
                        ? `<a href="${escapeHtml(s.uri)}" target="_blank" rel="noopener noreferrer" class="text-blue font-bold">Mở URI ↗</a>`
                        : '<span class="text-muted">chưa có</span>'}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    })() : tab === 'jobs' ? `
      <div class="card">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Vị trí việc làm / Nhóm nghề</th>
                <th>Khoa / Ngành</th>
                <th>Số JD</th>
                <th>Kỹ năng chuẩn hóa</th>
                <th>Lương tham khảo</th>
                <th style="width:170px;">AI Mapping Sinh viên</th>
              </tr>
            </thead>
            <tbody>
              ${filteredJobs.map(r => {
                const mj = majorById[r.majorId];
                return `
                  <tr>
                    <td class="font-bold" style="color:var(--heading);">${escapeHtml(r.title)}</td>
                    <td><span class="badge badge-purple">${escapeHtml(mj ? mj.shortName : 'Liên ngành')}</span></td>
                    <td>
                      ${r.jdCount > 0
                        ? `<span class="badge badge-blue">${r.jdCount} JD thật</span>`
                        : `<span class="badge badge-amber" title="Chưa có dữ liệu JD, yêu cầu lấy theo khung chuẩn ESCO/O*NET">Chưa có JD (ESCO/O*NET)</span>`}
                    </td>
                    <td>${r.requiredSkills.length} kỹ năng</td>
                    <td class="text-xs font-bold">${escapeHtml(r.salaryRange)}</td>
                    <td>
                      <button class="btn btn-xs btn-primary" data-inspect-role-mapping="${r.id}">
                        ${svgIcon('target', 12)} Đối chiếu Hồ sơ SV
                      </button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    ` : renderAdminDatabaseTab(state, uiState)}
  `;
}

function renderLiveJdMappingReportCard(report, majorById) {
  const mj = majorById[report.role.majorId];
  return `
    <div class="verdict-banner suitable mb-3">
      <div class="flex-between flex-wrap mb-2">
        <div>
          <div class="flex-center flex-wrap mb-1" style="gap:6px;">
            <span class="badge badge-emerald">Kết quả AI Mapping JD ↔ Hồ sơ Sinh viên</span>
            <span class="badge badge-purple">${escapeHtml(mj ? `${mj.faculty} · ${mj.shortName}` : 'Đa ngành')}</span>
            <span class="text-xs text-muted">Bộ máy: <strong>${escapeHtml(report.method)}</strong></span>
          </div>
          <h3 style="margin:4px 0 2px;font-size:18px;font-weight:800;color:var(--heading);">Vị trí đối chiếu: ${escapeHtml(report.role.title)}</h3>
          <div class="text-xs text-secondary">
            Chuẩn hóa <strong>${report.role.requiredSkills.length} kỹ năng yêu cầu</strong> và đối chiếu với <strong>${report.evaluations.length} sinh viên đã nộp Bảng điểm PDF</strong>.
          </div>
        </div>
        <button class="btn btn-xs" data-action="close-jd-report">Đóng ${svgIcon('x', 12)}</button>
      </div>

      ${report.extractedReqs?.length ? `
        <div class="mb-2">
          <div class="text-xs font-bold text-muted mb-1">KỸ NĂNG AI TRÍCH XUẤT TỪ JD:</div>
          <div class="flex flex-wrap" style="gap:6px;">
            ${report.extractedReqs.map(rq => `
              <span class="badge ${rq.essential ? 'badge-crimson' : 'badge-blue'}">
                ${escapeHtml(rq.skill?.nameVi || rq.skillId)} (YC ${rq.requiredLevel}/3 · ${rq.confidence})
              </span>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <div class="table-wrap mt-2">
        <table class="data-table">
          <thead>
            <tr>
              <th>Sinh viên</th>
              <th>Khoa / Ngành</th>
              <th style="width:120px;">Độ phù hợp</th>
              <th>Kỹ năng KHỚP</th>
              <th>Kỹ năng THIẾU</th>
            </tr>
          </thead>
          <tbody>
            ${report.evaluations.length === 0 ? `
              <tr><td colspan="5" class="text-muted text-sm" style="text-align:center;padding:18px;">Chưa có sinh viên nào xác nhận bảng điểm PDF để đối chiếu.</td></tr>
            ` : report.evaluations.slice(0, 8).map(ev => `
              <tr>
                <td>
                  <div class="font-bold">${escapeHtml(ev.student.id)} · ${escapeHtml(ev.student.name)}</div>
                  <div class="text-xs text-muted">${escapeHtml(ev.student.transcriptFile)} (${ev.student.courseCount} HP)</div>
                </td>
                <td><span class="badge badge-slate">${escapeHtml(majorById[ev.student.majorId]?.shortName || ev.student.major)}</span></td>
                <td>
                  <div class="tabular-nums" style="font-size:18px;font-weight:800;color:${ev.verdict.accent};">${ev.fitScore}%</div>
                  <span class="badge ${ev.verdict.cls}">${ev.verdict.shortLabel}</span>
                </td>
                <td class="text-xs">
                  ${ev.suitabilityReasons.length > 0
                    ? ev.suitabilityReasons.slice(0, 3).map(s => `<div class="mb-1"><strong class="text-emerald">${escapeHtml(s.skillName)}</strong> (${s.currentLevel}/${s.requiredLevel})</div>`).join('')
                    : '<span class="text-muted">Chưa khớp kỹ năng chuyên môn</span>'}
                </td>
                <td class="text-xs">
                  ${ev.nonSuitabilityReasons.length > 0
                    ? ev.nonSuitabilityReasons.slice(0, 3).map(g => `<div class="mb-1"><strong class="text-crimson">${escapeHtml(g.skillName)}</strong> (-${g.fitPenaltyPct}%)</div>`).join('')
                    : '<span class="text-emerald font-bold">Đáp ứng đầy đủ</span>'}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderAdminDatabaseTab(state, uiState) {
  const selectedTable = uiState.adminDbTable || 'users';
  const tables = [
    { id: 'majors', label: `Khoa & Ngành đào tạo (${(state.majors || []).length})`, data: state.majors },
    { id: 'users', label: `Tài khoản & Bảng điểm (${state.users.length})`, data: state.users },
    { id: 'courses', label: `Đề cương học phần & CLO (${state.courses.length})`, data: state.courses },
    { id: 'skills', label: `Khung kỹ năng đa ngành (${(state.skills || []).length})`, data: state.skills },
    { id: 'cloMappings', label: `Ánh xạ CLO → Kỹ năng (${state.cloMappings.length})`, data: state.cloMappings },
    { id: 'skillEquivalences', label: `Bảng Kỹ năng Tương đương (${(state.skillEquivalences || []).length})`, data: state.skillEquivalences || [] },
    { id: 'jobRoles', label: `Nhóm nghề & Tin tuyển dụng (${state.jobRoles.length})`, data: state.jobRoles },
    { id: 'jdMappings', label: `Ánh xạ JD → Kỹ năng (${state.jdMappings.length})`, data: state.jdMappings },
    { id: 'resources', label: `Tài nguyên Lộ trình (${state.resources.length})`, data: state.resources },
    { id: 'roadmapProgress', label: `Tiến độ học tập SV (${Object.keys(state.roadmapProgress || {}).length})`, data: state.roadmapProgress },
    { id: 'chatHistory', label: `Lịch sử Chatbot RAG (${Object.keys(state.chatHistory || {}).length})`, data: state.chatHistory },
    { id: 'feedbacks', label: `Phản hồi sinh viên (${state.feedbacks.length})`, data: state.feedbacks },
    { id: 'config', label: `Cấu hình AI & Trọng số`, data: state.config },
    { id: 'ALL', label: `Toàn bộ CSDL hệ thống (Full JSON)`, data: state }
  ];
  const current = tables.find(t => t.id === selectedTable) || tables[0];
  const jsonStr = JSON.stringify(current.data, null, 2);
  const synced = store.serverSyncStatus === 'synced';

  return `
    <div class="stack-md">
      <div class="card card-soft" style="border-left:3.5px solid ${synced ? 'var(--emerald)' : 'var(--amber)'};">
        <div class="flex-between flex-wrap" style="gap:10px;">
          <div>
            <div class="flex-center flex-wrap mb-1">
              <strong style="font-size:15px;color:var(--heading);">Kho lưu trữ Dữ liệu (Live Database Inspector)</strong>
              <span class="badge ${synced ? 'badge-emerald' : 'badge-amber'}">
                ${synced ? 'Đã đồng bộ JSON & 8 file CSV' : 'Lưu cục bộ LocalStorage'}
              </span>
            </div>
            <div class="text-xs text-secondary">
              Dữ liệu được lưu tại <code class="mono">database/vlu_career_db.json</code> và tự động đồng bộ 8 tập CSV chuẩn trong <code class="mono">src/data/csv/</code> (CLO, JD, Skills, RAG Chunks).
            </div>
          </div>
          <div class="toolbar">
            <button class="btn btn-primary btn-sm" data-action="export-db-json">
              ${svgIcon('download', 14)} Xuất sao lưu JSON
            </button>
            <label class="btn btn-sm" style="cursor:pointer;">
              ${svgIcon('upload', 14)} Khôi phục JSON
              <input type="file" id="admin-db-import-input" accept=".json,application/json" style="display:none;" />
            </label>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="flex-between flex-wrap mb-2" style="gap:10px;">
          <div class="flex-center flex-wrap">
            <label for="admin-db-table-select" class="text-sm font-bold">Bảng dữ liệu:</label>
            <select id="admin-db-table-select" class="select select-sm" style="min-width:290px;">
              ${tables.map(t => `<option value="${t.id}" ${t.id === current.id ? 'selected' : ''}>${escapeHtml(t.label)}</option>`).join('')}
            </select>
          </div>
          <span class="text-xs mono text-muted">Kích thước: ${(jsonStr.length / 1024).toFixed(1)} KB</span>
        </div>

        <pre class="mono" style="margin:0;padding:16px;background:#0B1120;color:#E2E8F0;border-radius:var(--radius-md);max-height:500px;overflow:auto;font-size:12px;line-height:1.55;">${escapeHtml(jsonStr)}</pre>
      </div>
    </div>
  `;
}

// === 4. CẤU HÌNH GOOGLE GEMINI AI (CHỈ ADMIN) & TRỌNG SỐ ===
export function renderAdminConfig(ctx) {
  const { state } = ctx;
  const cfg = state.config;
  const rawKey = String(cfg.geminiApiKey || '').trim();
  const hasInvalidKeyFormat = rawKey.length > 0 && !(rawKey.startsWith('AQ.') || rawKey.startsWith('AIza') || rawKey.length >= 25);

  return `
    <div class="page-header">
      <div>
        <div class="page-eyebrow">${svgIcon('lock', 14)}<span>Phân quyền Quản trị · Chỉ Admin cấu hình API AI</span></div>
        <h1 class="page-title">Cấu hình Google Gemini AI &amp; Trọng số</h1>
        <p class="page-subtitle">Quản lý tập trung khóa kết nối mô hình duy nhất <strong>Google Gemini</strong> cho toàn hệ thống và tinh chỉnh tham số chấm điểm xác định.</p>
      </div>
      <button class="btn btn-danger-outline btn-sm" data-action="reset-demo-data">
        ${svgIcon('refresh', 14)}
        <span>Khôi phục dữ liệu mẫu</span>
      </button>
    </div>

    <form id="admin-config-form" class="grid-2">
      <!-- Cột trái: Công thức xác định & Trạng thái Service e5 -->
      <div class="stack-md">
      <div class="card">
        <h3 class="section-title">1. Tham số Chấm điểm Xác định</h3>
        <div class="field">
          <label>Trọng số kỹ năng cốt lõi (Essential Weight): <strong id="lbl-ess" class="tabular-nums">${cfg.essentialWeight}</strong></label>
          <input type="range" name="essentialWeight" min="1.0" max="2.5" step="0.1" value="${cfg.essentialWeight}" style="width:100%;" oninput="document.getElementById('lbl-ess').textContent=this.value" />
        </div>
        <div class="field">
          <label>Trọng số kỹ năng bổ trợ (Optional Weight): <strong id="lbl-opt" class="tabular-nums">${cfg.optionalWeight}</strong></label>
          <input type="range" name="optionalWeight" min="0.3" max="1.2" step="0.05" value="${cfg.optionalWeight}" style="width:100%;" oninput="document.getElementById('lbl-opt').textContent=this.value" />
        </div>
        <div class="field">
          <label>Hệ số củng cố đa học phần: <strong id="lbl-reinf" class="tabular-nums">${cfg.reinforcementFactor}</strong></label>
          <input type="range" name="reinforcementFactor" min="0.0" max="0.5" step="0.05" value="${cfg.reinforcementFactor}" style="width:100%;" oninput="document.getElementById('lbl-reinf').textContent=this.value" />
        </div>
        <div class="field">
          <label>Ngưỡng tương đồng ngữ nghĩa e5 (Cosine): <strong id="lbl-e5" class="tabular-nums">${cfg.e5Threshold}</strong></label>
          <input type="range" name="e5Threshold" min="0.55" max="0.90" step="0.01" value="${cfg.e5Threshold}" style="width:100%;" oninput="document.getElementById('lbl-e5').textContent=this.value" />
        </div>
        <div class="field">
          <label class="flex-center" style="cursor:pointer;font-weight:600;">
            <input type="checkbox" name="onlyApprovedMappings" ${cfg.onlyApprovedMappings ? 'checked' : ''} />
            Chỉ tính điểm từ các ánh xạ CLO đã được Giảng viên duyệt (Strict HITL)
          </label>
        </div>
        <div class="field">
          <label class="flex-center" style="cursor:pointer;font-weight:600;">
            <input type="checkbox" name="anonymizeBeforeLLM" ${cfg.anonymizeBeforeLLM ? 'checked' : ''} />
            Bắt buộc ẩn danh Họ tên, MSSV, Email trước khi gọi Google Gemini
          </label>
        </div>
        <button type="submit" class="btn btn-crimson">Lưu cấu hình &amp; Tính lại toàn hệ thống</button>
      </div>

      <!-- Trạng thái Service Embedding e5 & Nút Index lại kho RAG -->
      <div class="card">
        ${(() => {
          const e5 = ctx.uiState.e5Health;
          const e5Checking = !!ctx.uiState.e5Checking;
          const e5Reindexing = !!ctx.uiState.e5Reindexing;
          const e5ReindexRes = ctx.uiState.e5ReindexResult;
          const e5RebuildingEq = !!ctx.uiState.e5RebuildingEq;
          const e5RebuildEqRes = ctx.uiState.e5RebuildEqResult;
          const eqAll = state.skillEquivalences || [];
          const eqActive = eqAll.filter(x => x.status !== 'rejected').length;
          const isRunning = Boolean(e5 && e5.ok);
          const isLoading = Boolean(e5 && !e5.ok && (e5.phase === 'loading_model' || e5.phase === 'indexing' || e5.phase === 'starting'));
          const badgeCls = isRunning ? 'badge-emerald' : (isLoading ? 'badge-amber' : 'badge-slate');
          const statusLabel = e5Checking
            ? 'Đang kiểm tra...'
            : isRunning
              ? 'Service e5: đang chạy'
              : isLoading
                ? 'Service e5: đang nạp mô hình...'
                : 'Service e5: tắt';
          return `
            <div class="flex-between flex-wrap mb-1" style="gap:8px;">
              <h3 class="section-title" style="margin:0;">3. Service Embedding e5 (RAG Hybrid)</h3>
              <span class="badge ${badgeCls}">${statusLabel}</span>
            </div>
            <p class="text-xs text-muted" style="margin:6px 0 12px;">
              Dịch vụ vector cục bộ (<code class="mono">localhost:8090</code>) kết hợp cùng BM25 bằng Reciprocal Rank Fusion. Khi tắt, hệ thống tự quay về BM25.
            </p>
            <div class="card card-compact card-soft mb-2 text-xs" style="line-height:1.7;">
              <div><strong>Trạng thái:</strong> ${isRunning ? 'Đang hoạt động (Hybrid BM25 + e5)' : isLoading ? 'Đang khởi tạo mô hình / chỉ mục...' : 'Chưa bật (đang dùng BM25 dự phòng)'}</div>
              <div><strong>Số mảnh đã index:</strong> <strong class="tabular-nums">${e5?.chunks ?? 0}</strong> mảnh RAG${e5?.skills ? ` · <strong class="tabular-nums">${e5.skills}</strong> kỹ năng` : ''}</div>
              <div><strong>Bảng kỹ năng tương đương:</strong> <strong class="tabular-nums">${eqActive}</strong> cặp đang dùng / ${eqAll.length} tổng</div>
              ${isRunning ? `<div><strong>Mô hình:</strong> <code class="mono">${escapeHtml(e5.model || '')}</code> (${e5.dim || 1024} chiều)</div>` : ''}
              ${!isRunning && !isLoading ? `<div class="text-muted">Mở <code class="mono">ai_service\\chay_e5.bat</code> (hoặc <code class="mono">start.bat</code>) để bật e5.</div>` : ''}
            </div>
            ${e5ReindexRes ? `
              <div class="card card-compact mb-2 text-xs" style="border-color:${e5ReindexRes.ok ? 'var(--emerald-border)' : 'var(--vlu-red-border)'};background:${e5ReindexRes.ok ? 'var(--emerald-soft)' : 'var(--vlu-red-soft)'};">
                <strong style="color:${e5ReindexRes.ok ? 'var(--emerald)' : 'var(--vlu-red)'};">
                  ${e5ReindexRes.ok
                    ? `Index xong ${e5ReindexRes.chunks?.total ?? e5ReindexRes.chunks_total ?? 0} mảnh (mã hóa mới: ${e5ReindexRes.chunks?.encoded ?? 0}, dùng lại cache: ${e5ReindexRes.chunks?.reused ?? 0}, ${e5ReindexRes.chunks?.seconds ?? 0}s).`
                    : `Lỗi index: ${escapeHtml(e5ReindexRes.error || 'Không kết nối được service e5')}`}
                </strong>
              </div>
            ` : ''}
            ${e5RebuildEqRes ? `
              <div class="card card-compact mb-2 text-xs" style="border-color:${e5RebuildEqRes.ok ? 'var(--emerald-border)' : 'var(--vlu-red-border)'};background:${e5RebuildEqRes.ok ? 'var(--emerald-soft)' : 'var(--vlu-red-soft)'};">
                <strong style="color:${e5RebuildEqRes.ok ? 'var(--emerald)' : 'var(--vlu-red)'};">
                  ${e5RebuildEqRes.ok
                    ? `Đã cập nhật bảng tương đương: ${e5RebuildEqRes.count ?? 0} cặp (đích T: ${e5RebuildEqRes.stats?.targets_with_source ?? 0}/${e5RebuildEqRes.stats?.targets_total ?? 0}, ${e5RebuildEqRes.stats?.seconds ?? 0}s).`
                    : `Không thể cập nhật bảng tương đương: ${escapeHtml(e5RebuildEqRes.error || 'Service e5 đang tắt — đã giữ bảng cũ.')}`}
                </strong>
              </div>
            ` : ''}
            <div class="flex-between flex-wrap" style="gap:8px;">
              <button type="button" class="btn btn-sm" data-action="refresh-e5-health" ${e5Checking ? 'disabled' : ''}>
                ${svgIcon('refresh', 14)}
                <span>${e5Checking ? 'Đang kiểm tra...' : 'Kiểm tra trạng thái'}</span>
              </button>
              <button type="button" class="btn btn-primary btn-sm" data-action="reindex-e5" ${e5Reindexing || !isRunning ? 'disabled' : ''}>
                ${svgIcon('database', 14)}
                <span>${e5Reindexing ? 'Đang index kho RAG...' : 'Index lại kho RAG'}</span>
              </button>
              <button type="button" class="btn btn-sm" data-action="rebuild-equivalences" ${e5RebuildingEq ? 'disabled' : ''}>
                ${svgIcon('layers', 14)}
                <span>${e5RebuildingEq ? 'Đang tính lại tương đương...' : 'Cập nhật bảng kỹ năng tương đương'}</span>
              </button>
            </div>
          `;
        })()}
      </div>
      </div>

      <!-- Cột phải: Kết nối duy nhất Google Gemini API -->
      <div class="card">
        <div class="flex-between flex-wrap mb-1" style="gap:8px;">
          <h3 class="section-title" style="margin:0;">2. Kết nối API Google Gemini</h3>
          <span class="badge ${hasLiveAIConfigured(cfg) && !hasInvalidKeyFormat ? 'badge-emerald' : 'badge-slate'}">
            ${hasLiveAIConfigured(cfg) && !hasInvalidKeyFormat ? escapeHtml(getActiveAIProviderLabel(cfg)) : 'Local RAG dự phòng'}
          </span>
        </div>
        <p class="text-xs text-muted" style="margin:6px 0 14px;">
          Hệ thống thống nhất sử dụng một nền tảng AI duy nhất là <strong>Google Gemini</strong>. Sinh viên và Giảng viên sử dụng tính năng AI trực tiếp mà không được xem hay thay đổi API Key.
        </p>

        <div class="field">
          <label>Chế độ vận hành AI</label>
          <select class="select select-sm" name="aiProvider">
            <option value="gemini" ${cfg.aiProvider !== 'local' ? 'selected' : ''}>Google Gemini AI (Tự động dự phòng Local Engine nếu gián đoạn)</option>
            <option value="local" ${cfg.aiProvider === 'local' ? 'selected' : ''}>Chỉ dùng Local Deterministic RAG &amp; OCR cục bộ</option>
          </select>
        </div>

        <div class="card card-compact card-soft mb-2" style="border-left:3.5px solid var(--blue);">
          <div class="flex-between mb-1">
            <strong class="text-xs text-blue">GOOGLE AI STUDIO · GEMINI API KEY</strong>
            <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" class="text-xs font-bold">Lấy khóa miễn phí ↗</a>
          </div>
          <div class="field" style="margin-bottom:10px;">
            <label>API Key (Hỗ trợ chuẩn mới <code class="mono">AQ....</code> và <code class="mono">AIza...</code>)</label>
            <input class="input input-sm mono" type="password" name="geminiApiKey" placeholder="AQ.Ab8RN6... hoặc AIzaSy..." value="${escapeHtml(cfg.geminiApiKey || '')}" />
            ${hasInvalidKeyFormat ? `
              <div class="text-xs mt-1 text-crimson font-bold">
                Khóa chưa đúng định dạng Google Gemini API Key (<code>AQ....</code> hoặc <code>AIza...</code>).
              </div>
            ` : ''}
          </div>
          <div class="field" style="margin-bottom:0;">
            <label>Phiên bản Model Gemini</label>
            <input class="input input-sm mono" name="geminiModel" list="gemini-models-datalist" value="${escapeHtml(cfg.geminiModel || 'gemini-3.8-flash')}" placeholder="gemini-3.8-flash" />
            <datalist id="gemini-models-datalist">
              <option value="gemini-3.8-flash"></option>
              <option value="gemini-3.8-flash-lite"></option>
              <option value="gemini-3.8-pro"></option>
              <option value="gemini-flash-latest"></option>
            </datalist>
          </div>
        </div>

        <div class="card card-compact card-soft mb-2">
          <div class="text-xs font-bold text-muted mb-1">4 CHỨC NĂNG DO GOOGLE GEMINI ĐẢM NHIỆM:</div>
          <div class="text-xs text-secondary" style="line-height:1.65;">
            1. <strong>Chatbot RAG Tư vấn Hướng nghiệp</strong> (Hội thoại nhiều lượt kèm trích dẫn nguồn).<br/>
            2. <strong>Báo cáo Diễn giải XAI</strong> (Giải thích lý do Phù hợp / Chưa phù hợp 3 tầng).<br/>
            3. <strong>Gemini Vision OCR Bảng điểm PDF ảnh</strong> (Đọc bảng điểm từ <code>online.vlu.edu.vn</code>).<br/>
            4. <strong>AI Bóc tách &amp; Mapping JD Đa ngành</strong> (Trích xuất kỹ năng và đối chiếu sinh viên).
          </div>
        </div>

        ${ctx.uiState.aiTestResult ? `
          <div class="card card-compact mb-2" style="border-color:${ctx.uiState.aiTestResult.ok ? 'var(--emerald-border)' : 'var(--vlu-red-border)'};background:${ctx.uiState.aiTestResult.ok ? 'var(--emerald-soft)' : 'var(--vlu-red-soft)'};">
            <div class="text-xs font-bold" style="color:${ctx.uiState.aiTestResult.ok ? 'var(--emerald)' : 'var(--vlu-red)'};">
              ${ctx.uiState.aiTestResult.ok
                ? `Kết nối thành công: ${escapeHtml(ctx.uiState.aiTestResult.provider)} (${ctx.uiState.aiTestResult.latencyMs} ms)`
                : `Lỗi kết nối: ${escapeHtml(ctx.uiState.aiTestResult.error)}`}
            </div>
            ${ctx.uiState.aiTestResult.sampleReply ? `<div class="text-xs text-secondary mt-1">Phản hồi thử: "${escapeHtml(ctx.uiState.aiTestResult.sampleReply)}"</div>` : ''}
          </div>
        ` : ''}

        <div class="flex-between flex-wrap" style="gap:8px;">
          <button type="button" class="btn btn-sm" data-action="test-ai-connection" ${ctx.uiState.aiTesting ? 'disabled' : ''}>
            ${svgIcon('cpu', 14)}
            <span>${ctx.uiState.aiTesting ? 'Đang kiểm tra Gemini...' : 'Kiểm tra kết nối API'}</span>
          </button>
          <button type="submit" class="btn btn-primary btn-sm">Lưu khóa Gemini &amp; Kích hoạt</button>
        </div>
      </div>
    </form>
  `;
}

// === 5. QUẢN LÝ NGƯỜI DÙNG & PHÂN QUYỀN ===
export function renderAdminUsers(ctx) {
  const { state } = ctx;
  const roleMap = {
    student: { label: 'Sinh viên', cls: 'badge-blue', avatar: 'avatar-student' },
    expert:  { label: 'Giảng viên', cls: 'badge-purple', avatar: 'avatar-expert' },
    admin:   { label: 'Quản trị viên', cls: 'badge-crimson', avatar: 'avatar-admin' }
  };
  const initialIds = new Set(INITIAL_USERS.map(u => u.id));
  const studentCount = state.users.filter(u => u.role === 'student').length;
  const newRegisteredCount = state.users.filter(u => !initialIds.has(u.id)).length;
  const lockedCount = state.users.filter(u => u.status === 'locked').length;
  const synced = store.serverSyncStatus === 'synced';

  return `
    <div class="page-header">
      <div>
        <div class="page-eyebrow">${svgIcon('users', 14)}<span>Phân quyền 3 vai trò hệ thống</span></div>
        <h1 class="page-title">Người dùng &amp; Phân quyền</h1>
        <p class="page-subtitle">Quản trị toàn bộ tài khoản Sinh viên, Giảng viên và Quản trị viên: tạo mới, đổi mật khẩu, tạm khóa hoặc xóa vĩnh viễn.</p>
      </div>
      <div class="toolbar">
        <button class="btn btn-sm" data-nav="admin/data" data-open-db-tab="true">
          ${svgIcon('database', 14)} Xem CSDL
        </button>
        <button class="btn btn-crimson btn-sm" data-action="open-add-user-modal">
          ${svgIcon('plus', 14)} Tạo tài khoản mới
        </button>
      </div>
    </div>

    <div class="grid-4 mb-3">
      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Tổng tài khoản</span>
          <span class="kpi-icon">${svgIcon('users', 15)}</span>
        </div>
        <div class="kpi-value">${state.users.length}</div>
        <div class="kpi-meta">${studentCount} sinh viên · ${state.users.length - studentCount} GV / Admin</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Đăng ký mới</span>
          <span class="kpi-icon blue">${svgIcon('user', 15)}</span>
        </div>
        <div class="kpi-value blue">${newRegisteredCount}</div>
        <div class="kpi-meta">Tạo trực tiếp trên giao diện</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Đang tạm khóa</span>
          <span class="kpi-icon amber">${svgIcon('lock', 15)}</span>
        </div>
        <div class="kpi-value amber">${lockedCount}</div>
        <div class="kpi-meta">Tạm ngưng quyền đăng nhập</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Đồng bộ CSDL</span>
          <span class="kpi-icon emerald">${svgIcon('database', 15)}</span>
        </div>
        <div class="kpi-value ${synced ? 'emerald' : 'amber'}" style="font-size:17px;margin-top:4px;">${synced ? 'JSON + 8 CSV' : 'LocalStorage'}</div>
        <div class="kpi-meta">Tự động lưu khi thêm / sửa / xóa</div>
      </div>
    </div>

    <div class="card">
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Người dùng</th>
              <th>Email</th>
              <th>Vai trò</th>
              <th>Hồ sơ / Đơn vị</th>
              <th>Trạng thái</th>
              <th style="width:230px;">Thao tác quản trị</th>
            </tr>
          </thead>
          <tbody>
            ${state.users.map(u => {
              const rm = roleMap[u.role] || roleMap.student;
              const isNew = !initialIds.has(u.id);
              const isSelf = u.id === state.currentUserId;
              const hasTr = u.role === 'student' && (u.transcriptHistory?.length || 0) > 0;
              return `
                <tr>
                  <td>
                    <div class="flex-center" style="gap:10px;">
                      <div class="avatar-circle ${rm.avatar}" style="width:30px;height:30px;font-size:11px;border-radius:8px;">${escapeHtml(getInitials(u.name))}</div>
                      <div>
                        <div class="font-bold" style="color:var(--heading);">${escapeHtml(u.name)}</div>
                        <div class="text-xs text-muted mono">${escapeHtml(u.id)}${isNew ? ' · Mới tạo' : ''}</div>
                      </div>
                    </div>
                  </td>
                  <td class="text-sm">${escapeHtml(u.email)}</td>
                  <td><span class="badge ${rm.cls}">${rm.label}</span></td>
                  <td class="text-xs text-muted">
                    ${u.role === 'student'
                      ? (hasTr
                          ? `<span class="text-emerald font-bold">${u.transcriptHistory.length} bảng điểm PDF</span> · ${escapeHtml(u.className || '')}`
                          : `<span class="text-crimson font-bold">Chưa nộp PDF</span> · ${escapeHtml(u.className || '')}`)
                      : escapeHtml(u.title || u.faculty || '')}
                  </td>
                  <td>
                    ${u.status === 'locked'
                      ? `<span class="badge badge-crimson">Đã khóa</span>`
                      : `<span class="badge badge-emerald">Hoạt động</span>`}
                  </td>
                  <td>
                    <div class="flex-center flex-wrap" style="gap:5px;">
                      <button class="btn btn-xs" data-change-pw="${u.id}" title="Đổi mật khẩu">
                        ${svgIcon('key', 11)} Đổi MK
                      </button>
                      ${!isSelf ? `
                        <button class="btn btn-xs ${u.status === 'locked' ? 'btn-emerald' : ''}" data-toggle-user="${u.id}">
                          ${u.status === 'locked' ? 'Mở khóa' : 'Khóa'}
                        </button>
                        <button class="btn btn-xs btn-danger-outline" data-delete-user="${u.id}" title="Xóa vĩnh viễn">
                          ${svgIcon('trash', 11)} Xóa
                        </button>
                      ` : `<span class="text-xs text-muted">Đang dùng</span>`}
                    </div>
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
