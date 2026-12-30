// Thành phần giao diện dùng chung: Biểu trưng Đại học Văn Lang, Bộ icon SVG tinh gọn,
// Thanh Sidebar phân nhóm logic theo 3 vai trò (Sinh viên · Giảng viên · Quản trị viên),
// Thanh Utility Topbar, Footer, Trích dẫn RAG bấm được, Evidence Drawer, Modal & Toast.

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Render danh sách <optgroup> theo 9 Khối ngành VLU kèm Mã ngành 7 số cho tất cả <select> chọn ngành
 */
export function renderMajorOptgroups(majors = [], selectedId = '') {
  const groups = new Map();
  for (const m of (majors || [])) {
    const blockLabel = m.block || m.faculty || 'Khối ngành khác';
    if (!groups.has(blockLabel)) groups.set(blockLabel, []);
    groups.get(blockLabel).push(m);
  }
  return Array.from(groups.entries()).map(([blockLabel, items]) => `
    <optgroup label="${escapeHtml(blockLabel)} (${items.length})">
      ${items.map(m => {
        const codePart = m.majorCode ? `${m.majorCode} · ` : '';
        return `<option value="${escapeHtml(m.id)}" ${m.id === selectedId ? 'selected' : ''}>${escapeHtml(codePart + m.name)}</option>`;
      }).join('')}
    </optgroup>
  `).join('');
}

const ICON_PATHS = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
  award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
  briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  map: '<polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/>',
  sparkles: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  checkSquare: '<polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
  filter: '<polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  messageSquare: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  barChart: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
  sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="2" y1="14" x2="6" y2="14"/><line x1="10" y1="8" x2="14" y2="8"/><line x1="18" y1="16" x2="22" y2="16"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  menu: '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
  printer: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  cpu: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/>',
  graduationCap: '<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
  building: '<rect x="4" y="2" width="16" height="20" rx="2"/><line x1="9" y1="6" x2="9.01" y2="6"/><line x1="15" y1="6" x2="15.01" y2="6"/><line x1="9" y1="10" x2="9.01" y2="10"/><line x1="15" y1="10" x2="15.01" y2="10"/><line x1="9" y1="14" x2="9.01" y2="14"/><line x1="15" y1="14" x2="15.01" y2="14"/><path d="M9 22v-4h6v4"/>',
  layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  alert: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
  refresh: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  arrowRight: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
  arrowLeft: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
  edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
  chevronDown: '<polyline points="6 9 12 15 18 9"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>'
};

export function svgIcon(name, size = 16) {
  const path = ICON_PATHS[name] || ICON_PATHS.sparkles;
  return `<svg class="svg-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

export function vluLogoSvg(size = 34) {
  return `
    <img
      src="./src/assets/vlu-logo.webp"
      alt="Logo Trường Đại học Văn Lang"
      width="${size}"
      style="width:${size}px;height:auto;object-fit:contain;display:block;flex-shrink:0;"
    />
  `;
}

export function getInitials(name = '') {
  const cleaned = String(name)
    .replace(/^(?:(?:GS|PGS|TS|ThS|KS|CN|BS|DS|BSCK[12]|Thầy|Cô)\.?\s*)+/i, '')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'VL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function getRoleMeta(role) {
  const map = {
    student: { text: 'Sinh viên', short: 'Sinh viên', cls: 'role-student', avatarCls: 'avatar-student', home: 'student/overview' },
    expert:  { text: 'Giảng viên', short: 'Giảng viên', cls: 'role-expert', avatarCls: 'avatar-expert', home: 'expert/overview' },
    admin:   { text: 'Quản trị viên', short: 'Admin', cls: 'role-admin', avatarCls: 'avatar-admin', home: 'admin/overview' }
  };
  return map[role] || map.student;
}

const ROUTE_TITLES = {
  'student/overview': 'Tổng quan năng lực',
  'student/transcript': 'Bảng điểm học tập (PDF)',
  'student/profile': 'Hồ sơ năng lực & Truy vết CLO',
  'student/jobs': 'Gợi ý việc làm & Đối chiếu JD',
  'student/roadmap': 'Lộ trình học tập cá nhân hóa',
  'student/chatbot': 'Cố vấn AI Hướng nghiệp (RAG)',
  'student/feedback': 'Đánh giá & Phản hồi hệ thống',
  'student/account': 'Hồ sơ tài khoản sinh viên',
  'expert/overview': 'Bảng điều khiển Giảng viên',
  'expert/clo': 'Thẩm định CLO → Kỹ năng',
  'expert/jd': 'Thẩm định JD → Kỹ năng',
  'expert/equivalences': 'Duyệt Kỹ năng Tương đương',
  'expert/resources': 'Tài nguyên & Học phần gợi ý',
  'expert/feedback': 'Phản hồi sinh viên & XAI',
  'admin/overview': 'Tổng quan vận hành hệ thống',
  'admin/analytics': 'Thống kê CTĐT & Thị trường',
  'admin/feedback': 'Phản hồi sinh viên & XAI',
  'admin/data': 'Kho dữ liệu Đa ngành & Nạp JD',
  'admin/config': 'Cấu hình Hệ thống AI & Trọng số',
  'admin/users': 'Quản lý người dùng & Phân quyền'
};

export function renderThemeToggle(theme = 'light') {
  const isDark = theme === 'dark';
  return `
    <button
      type="button"
      class="theme-switch"
      data-action="toggle-theme"
      role="switch"
      aria-checked="${isDark}"
      aria-label="Chuyển chế độ giao diện Sáng / Tối"
      title="${isDark ? 'Đang ở Chế độ Tối — Bấm để chuyển sang Sáng' : 'Đang ở Chế độ Sáng — Bấm để chuyển sang Tối'}"
    >
      <span class="theme-switch-icon" style="opacity:${isDark ? '0.65' : '0'};">${svgIcon('sun', 12)}</span>
      <span class="theme-switch-icon" style="opacity:${isDark ? '0' : '0.65'};">${svgIcon('moon', 12)}</span>
      <span class="theme-switch-thumb">${svgIcon(isDark ? 'moon' : 'sun', 13)}</span>
    </button>
  `;
}

/**
 * Thanh Sidebar điều hướng phân nhóm logic theo đúng 3 vai trò:
 * - Sinh viên: Hành trình 3 bước khép kín (Bảng điểm PDF -> Phân tích & Nghề -> Lộ trình & Cố vấn AI)
 * - Giảng viên: Bảng điều khiển -> Thẩm định Học thuật HITL (CLO & JD) -> Đào tạo & Phản hồi
 * - Quản trị viên: Giám sát & Phân tích -> Kho Dữ liệu Đa ngành -> Cấu hình Gemini AI & Người dùng
 */
export function renderAppSidebar(user, currentRoute, badges = {}) {
  if (!user) return '';
  const needsPdf = !!(user.role === 'student' && badges.needsTranscript);
  const roleMeta = getRoleMeta(user.role);

  const groupsByRole = {
    student: [
      {
        title: 'Bước 1 · Dữ liệu đầu vào',
        items: [
          {
            id: 'student/transcript',
            label: 'Bảng điểm PDF',
            icon: 'file',
            badgeText: needsPdf ? 'Bắt buộc' : '',
            badgeCls: 'crimson'
          }
        ]
      },
      {
        title: 'Bước 2 · Phân tích & Nghề nghiệp',
        items: [
          { id: 'student/overview', label: 'Tổng quan năng lực', icon: 'dashboard', locked: needsPdf },
          { id: 'student/profile', label: 'Hồ sơ năng lực', icon: 'award', locked: needsPdf },
          { id: 'student/jobs', label: 'Gợi ý nghề & JD', icon: 'briefcase', locked: needsPdf }
        ]
      },
      {
        title: 'Bước 3 · Hành động & Tư vấn',
        items: [
          { id: 'student/roadmap', label: 'Lộ trình học tập', icon: 'map', locked: needsPdf },
          { id: 'student/chatbot', label: 'Cố vấn AI (Chatbot)', icon: 'sparkles', locked: needsPdf }
        ]
      },
      {
        title: 'Cá nhân',
        items: [
          { id: 'student/feedback', label: 'Đánh giá & Phản hồi', icon: 'star' },
          { id: 'student/account', label: 'Tài khoản sinh viên', icon: 'user' }
        ]
      }
    ],
    expert: [
      {
        title: 'Chuyên môn học thuật',
        items: [
          { id: 'expert/overview', label: 'Bảng điều khiển', icon: 'dashboard' }
        ]
      },
      {
        title: 'Thẩm định HITL',
        items: [
          { id: 'expert/clo', label: 'Duyệt CLO → Kỹ năng', icon: 'checkSquare', badge: badges.pendingClo || 0, badgeCls: 'amber' },
          { id: 'expert/jd', label: 'Duyệt JD → Kỹ năng', icon: 'filter', badge: badges.pendingJd || 0, badgeCls: 'amber' },
          { id: 'expert/equivalences', label: 'Kỹ năng tương đương', icon: 'layers', badge: badges.activeEquivalences || 0, badgeCls: 'blue' }
        ]
      },
      {
        title: 'Đào tạo & Đồng hành',
        items: [
          { id: 'expert/resources', label: 'Tài nguyên & Học phần', icon: 'book' },
          { id: 'expert/feedback', label: 'Phản hồi sinh viên', icon: 'messageSquare', badge: badges.feedbackCount || 0, badgeCls: 'amber' }
        ]
      }
    ],
    admin: [
      {
        title: 'Giám sát & Phân tích',
        items: [
          { id: 'admin/overview', label: 'Tổng quan hệ thống', icon: 'dashboard' },
          { id: 'admin/analytics', label: 'Thống kê CTĐT', icon: 'barChart' },
          { id: 'admin/feedback', label: 'Phản hồi sinh viên', icon: 'messageSquare', badge: badges.feedbackCount || 0, badgeCls: 'amber' }
        ]
      },
      {
        title: 'Tri thức đa ngành',
        items: [
          { id: 'admin/data', label: 'Kho dữ liệu & Nạp JD', icon: 'database' }
        ]
      },
      {
        title: 'Hệ thống & Phân quyền',
        items: [
          { id: 'admin/config', label: 'Cấu hình Hệ thống AI', icon: 'sliders' },
          { id: 'admin/users', label: 'Người dùng & Vai trò', icon: 'users' }
        ]
      }
    ]
  };

  const groups = groupsByRole[user.role] || [];
  const homeRoute = user.role === 'student' && needsPdf ? 'student/transcript' : roleMeta.home;

  return `
    <aside class="sidebar" aria-label="Điều hướng chính theo vai trò">
      <div class="sidebar-accent-line"></div>
      <div class="sidebar-brand" data-nav="${homeRoute}">
        ${vluLogoSvg(32)}
        <div style="min-width:0;">
          <div class="brand-title">Năng Lực Nghề</div>
          <div class="brand-sub">Đại học Văn Lang</div>
        </div>
      </div>

      <div class="sidebar-profile">
        <div class="avatar-circle ${roleMeta.avatarCls}">${escapeHtml(getInitials(user.name))}</div>
        <div class="sidebar-profile-meta">
          <div class="sidebar-profile-name" title="${escapeHtml(user.name)}">${escapeHtml(user.name)}</div>
          <div class="sidebar-profile-sub" title="${escapeHtml(user.role === 'expert' ? `${user.title || roleMeta.text} · ${user.faculty || ''}` : user.email)}">${escapeHtml(user.role === 'student' ? `${user.id} · ${user.className || 'VLU'}` : user.role === 'expert' ? `GVCN · ${user.major || roleMeta.text}` : roleMeta.text)}</div>
        </div>
      </div>

      <nav class="sidebar-nav">
        ${groups.map(group => `
          <div>
            <div class="sidebar-group-title">${escapeHtml(group.title)}</div>
            <div class="sidebar-group-list">
              ${group.items.map(item => {
                const isActive = currentRoute === item.id || (item.id === 'student/jobs' && currentRoute.startsWith('student/job/'));
                return `
                  <button
                    type="button"
                    class="sidebar-item ${isActive ? 'active' : ''} ${item.locked ? 'locked' : ''}"
                    data-nav="${item.id}"
                  >
                    ${svgIcon(item.locked ? 'lock' : item.icon, 16)}
                    <span class="sidebar-item-label">${escapeHtml(item.label)}</span>
                    ${item.badge > 0 ? `<span class="sidebar-badge ${item.badgeCls || 'amber'}">${item.badge}</span>` : ''}
                    ${item.badgeText ? `<span class="sidebar-badge ${item.badgeCls || 'crimson'}">${escapeHtml(item.badgeText)}</span>` : ''}
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        `).join('')}
      </nav>

      <div class="sidebar-footer">
        <button type="button" class="btn btn-sm" style="width:100%;justify-content:center;" data-action="logout">
          ${svgIcon('logout', 14)}
          <span>Đăng xuất</span>
        </button>
      </div>
    </aside>
  `;
}

export function renderTopbar(user, currentRoute, badges = {}, theme = 'light') {
  // Màn hình Đăng nhập: Topbar tối giản, thanh lịch
  if (!user) {
    return `
      <header class="topbar-minimal">
        <div class="sidebar-accent-line"></div>
        <div class="topbar-minimal-inner">
          <div class="brand" data-nav="login">
            ${vluLogoSvg(32)}
            <div>
              <div class="brand-title">Năng Lực Nghề</div>
              <div class="brand-sub">Trường Đại học Văn Lang</div>
            </div>
          </div>
          <div class="utility-right">
            <span class="badge badge-slate">Nền tảng Định hướng Nghề nghiệp Đa ngành</span>
            ${renderThemeToggle(theme)}
          </div>
        </div>
      </header>
    `;
  }

  const roleMeta = getRoleMeta(user.role);
  const currentTitle = currentRoute.startsWith('student/job/')
    ? 'Chi tiết phân tích phù hợp JD'
    : (ROUTE_TITLES[currentRoute] || 'Không gian làm việc');

  return `
    <header class="utility-bar">
      <div class="utility-left">
        <button type="button" class="mobile-menu-btn" data-action="toggle-sidebar" aria-label="Mở menu điều hướng">
          ${svgIcon('menu', 18)}
        </button>
        <div class="breadcrumb">
          <span class="breadcrumb-root">${escapeHtml(roleMeta.text)}</span>
          <span class="breadcrumb-sep">/</span>
          <span class="breadcrumb-current">${escapeHtml(currentTitle)}</span>
        </div>
      </div>

      <div class="utility-right">
        ${user.role === 'student' && badges.needsTranscript ? `
          <button type="button" class="badge badge-crimson" style="cursor:pointer;" data-nav="student/transcript">
            ${svgIcon('upload', 12)} Cần tải lên Bảng điểm PDF
          </button>
        ` : ''}
        ${user.role === 'admin' ? `
          <button type="button" class="badge ${badges.e5Health?.ok ? 'badge-emerald' : 'badge-slate'}" style="cursor:pointer;" data-nav="admin/config" title="Trạng thái Service Embedding e5 (cổng 8090)">
            ${svgIcon('layers', 12)} ${badges.e5Health?.ok ? `E5 Hybrid (${badges.e5Health.chunks || 0})` : 'E5: Đang tắt'}
          </button>
          <button type="button" class="badge ${badges.aiLive ? 'badge-emerald' : 'badge-slate'}" style="cursor:pointer;" data-nav="admin/config" title="Cấu hình Hệ thống AI">
            ${svgIcon('cpu', 12)} ${badges.aiLive ? 'Gemini API: Đang bật' : 'Chế độ Local RAG'}
          </button>
        ` : ''}
        ${user.role === 'expert' && badges.e5Health?.ok ? `
          <span class="badge badge-emerald" title="Service Embedding e5 đang hoạt động hỗ trợ đề xuất CLO">
            ${svgIcon('layers', 12)} E5 Hybrid: Sẵn sàng
          </span>
        ` : ''}
        <span class="role-pill ${roleMeta.cls}">${escapeHtml(roleMeta.text)}</span>
        ${renderThemeToggle(theme)}
      </div>
    </header>
  `;
}

export function renderFooter() {
  return `
    <footer class="footer">
      <div class="footer-inner">
        <div>
          <strong style="color:var(--heading);">Năng Lực Nghề · Đại học Văn Lang</strong>
          <span> · Nền tảng đối chiếu Hồ sơ năng lực &amp; Tuyển dụng Đa ngành (ESCO · O*NET · IS2020 · RAG)</span>
        </div>
        <div>
          <span>Bảo mật ẩn danh dữ liệu cá nhân (PII) · Tư vấn học thuật &amp; định hướng nghề nghiệp</span>
        </div>
      </div>
    </footer>
  `;
}

/**
 * Chuyển văn bản phản hồi của AI thành HTML an toàn kèm các thẻ trích dẫn bấm được:
 * [CLO:71ITSE30503.CLO3], [KSA:ESCO_4350c38d], [JD:TOPDEV_012]
 */
export function formatGroundedMarkdown(text) {
  let html = escapeHtml(text || '');
  // 0. Làm sạch các nhãn metadata nội bộ nếu LLM vô tình lặp lại từ JSON prompt
  html = html.replace(/\[(?:Basis|Nguồn|Source)\s*:\s*((?:CLO|KSA|JD)\s*:[^\]]+)\]/gi, '[$1]');
  html = html.replace(/\[FitScorePct\s*:\s*([0-9.,]+)%?\]/gi, '($1%)');
  html = html.replace(/\[(?:SnapshotCount|SessionCount|TotalCredits|Gpa10|Gpa4)\s*:\s*[^\]]+\]/gi, '');
  html = html.replace(/\[(?:RecommendedResources|studentCompanionProfile|focusedJobEvaluations|retrievedEvidence|transcriptOverview|transcriptEvolution|roadmapProgress)\]/gi, '');
  // Tách các chuỗi trích dẫn gộp nhiều mã trong 1 ngoặc như [CLO: A, CLO: B] và chuẩn hóa bỏ khoảng trắng sau dấu hai chấm
  html = html.replace(/\[((?:CLO|KSA|JD)\s*:[^\]]+)\]/gi, (_, inner) => {
    const parts = inner.split(/\s*[,;]\s*(?=(?:CLO|KSA|JD)\s*:)/i);
    return parts.map(p => {
      const m = p.trim().match(/^(CLO|KSA|JD)\s*:\s*(.+)$/i);
      return m ? `[${m[1].toUpperCase()}:${m[2].trim()}]` : `[${p.trim()}]`;
    }).join(' ');
  });
  // 1. Bảo vệ inline code `...` trước khi xử lý in nghiêng/đậm (nhưng vẫn giữ nút trích dẫn nếu trong backtick là mã CLO/KSA/JD)
  const codeTokens = [];
  html = html.replace(/`([^`\n]+)`/g, (_, inner) => {
    const trimmed = inner.trim();
    const citeOnly = trimmed.match(/^\[?(CLO:[^\]]+|KSA:[^\]]+|JD:[^\]]+)\]?$/);
    if (citeOnly) return `[${citeOnly[1]}]`;
    const idx = codeTokens.length;
    codeTokens.push(
      `<code class="mono" style="font-size:0.88em;padding:1px 5px;border-radius:4px;background:var(--surface-alt);border:1px solid var(--border);">${inner}</code>`
    );
    return `\uE001CODE${idx}\uE002`;
  });
  // 2. Đường kẻ ngang --- hoặc *** trên dòng riêng
  html = html.replace(/^\s*(?:---+|___+|\*\*\*+)\s*$/gm, '<hr style="border:none;border-top:1px solid var(--border);margin:10px 0;"/>');
  // 3. Tiêu đề Markdown (# .. ######)
  html = html.replace(/^#{1,6}\s+(.+)$/gm, '<strong style="display:inline-block;margin-top:6px;color:var(--heading);">$1</strong>');
  // 4. Danh sách gạch đầu dòng (* hoặc - ở đầu dòng) -> chuyển sang • trước khi xử lý *in nghiêng*
  html = html.replace(/^(\s*)[-*]\s+/gm, '$1• ');
  // 5. Đậm **...** và nghiêng *...* (không bắt nhầm O*NET hay * đơn lẻ)
  html = html.replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/(^|[\s(>])\*([^*\n]+?)\*(?=[\s.,;:!?)]|$)/gm, '$1<em>$2</em>');
  // 6. Thẻ trích dẫn bằng chứng bấm được [CLO:...], [KSA:...], [JD:...]
  html = html.replace(/\[(CLO:[^\]]+|KSA:[^\]]+|JD:[^\]]+)\]/g, (_, code) => {
    const cls = code.startsWith('CLO:') ? 'cite-clo' : code.startsWith('KSA:') ? 'cite-ksa' : 'cite-jd';
    return `<button type="button" class="cite-chip ${cls}" data-cite="${escapeHtml(code)}" title="Bấm để xem bằng chứng gốc">[${escapeHtml(code)}]</button>`;
  });
  // 7. Khôi phục inline code đã bảo vệ và xuống dòng
  html = html.replace(/\uE001CODE(\d+)\uE002/g, (_, idx) => codeTokens[Number(idx)] || '');
  html = html.replace(/\n/g, '<br/>');
  html = html.replace(/<br\/>\s*(<hr[^>]*\/>)\s*<br\/>/g, '$1');
  return html;
}

export function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, 3400);
}

export function openEvidenceDrawer(citeKey, registry) {
  const root = document.getElementById('drawer-root');
  if (!root) return;
  const rawKey = String(citeKey || '').trim();
  const normalizedKey = rawKey.replace(/^(CLO|KSA|JD)\s*:\s*(?:(?:CLO|KSA|JD)\s*:\s*)?/i, (_, p) => `${p.toUpperCase()}:`);
  let doc = registry?.[normalizedKey] || registry?.[rawKey];
  if (!doc && registry) {
    const lowerTarget = normalizedKey.toLowerCase();
    const matchedKey = Object.keys(registry).find(k => k.toLowerCase() === lowerTarget);
    if (matchedKey) doc = registry[matchedKey];
  }
  const displayKey = doc?.tag || normalizedKey || rawKey;

  const typeLabel = displayKey.startsWith('CLO:')
    ? { text: 'Chuẩn đầu ra Học phần (CLO)', cls: 'badge-crimson' }
    : displayKey.startsWith('KSA:')
      ? { text: 'Kỹ năng chuẩn (ESCO / IS2020 / O*NET)', cls: 'badge-blue' }
      : { text: 'Bằng chứng Tin tuyển dụng (JD)', cls: 'badge-emerald' };

  root.innerHTML = `
    <div class="overlay" data-close-drawer>
      <aside class="drawer" role="dialog" aria-label="Đối chiếu bằng chứng RAG">
        <div class="drawer-header">
          <div>
            <span class="badge ${typeLabel.cls}">${typeLabel.text}</span>
            <h2 style="margin:6px 0 0;font-size:16px;font-weight:800;">Đối chiếu nguồn gốc XAI</h2>
          </div>
          <button class="btn btn-sm btn-ghost" data-close-drawer aria-label="Đóng">${svgIcon('x', 16)}</button>
        </div>
        <div class="drawer-body stack-md">
          <div class="inset-panel">
            <div class="text-xs text-muted font-bold">MÃ TRÍCH DẪN NGUỒN</div>
            <div class="mono font-bold mt-1" style="font-size:14px;color:var(--vlu-red);">${escapeHtml(displayKey)}</div>
          </div>
          ${doc ? `
            <div>
              <div class="text-xs text-muted font-bold">TIÊU ĐỀ BẰNG CHỨNG</div>
              <div style="font-size:15.5px;font-weight:700;margin-top:4px;color:var(--heading);">${escapeHtml(doc.title)}</div>
              <div class="text-sm text-secondary mt-1">${escapeHtml(doc.subtitle)}</div>
              ${(doc.uri || doc.url) ? `
                <div class="mt-2">
                  <a href="${escapeHtml(doc.uri || doc.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-xs btn-primary">
                    Mở nguồn chuẩn gốc (URI/URL) ↗
                  </a>
                  <div class="mono text-xs text-muted mt-1" style="word-break:break-all;">${escapeHtml(doc.uri || doc.url)}</div>
                </div>
              ` : ''}
            </div>
            <div class="inset-panel">
              <div class="text-xs text-muted font-bold mb-1">NỘI DUNG NGUYÊN VĂN TRONG KHO DỮ LIỆU</div>
              <p style="margin:0;font-size:13.5px;line-height:1.68;">"${escapeHtml(doc.content)}"</p>
            </div>
            <div class="inset-panel inset-panel-blue text-secondary" style="font-size:12.5px;">
              <strong style="color:var(--blue);">Cơ chế RAG chống ảo giác:</strong> Bằng chứng này được truy xuất trực tiếp từ cơ sở dữ liệu chuẩn hóa của hệ thống, giúp sinh viên và giảng viên kiểm chứng 100% nhận định.
            </div>
          ` : `
            <div class="inset-panel">Không tìm thấy hồ sơ chi tiết cho mã <strong>${escapeHtml(displayKey)}</strong>.</div>
          `}
        </div>
      </aside>
    </div>
  `;

  root.querySelectorAll('[data-close-drawer]').forEach(el => {
    el.addEventListener('click', (e) => {
      if (e.target === el || e.currentTarget.tagName === 'BUTTON') root.innerHTML = '';
    });
  });
}

export function openModal(title, bodyHtml, footerHtml = '', modalClass = '') {
  const root = document.getElementById('modal-root');
  if (!root) return;
  const cls = modalClass ? `modal ${modalClass}` : 'modal';
  root.innerHTML = `
    <div class="overlay center" data-close-modal>
      <div class="${cls}" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h2 style="margin:0;font-size:16.5px;font-weight:800;color:var(--heading);">${title}</h2>
          <button class="btn btn-sm btn-ghost" data-close-modal aria-label="Đóng">${svgIcon('x', 16)}</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
      </div>
    </div>
  `;
  root.querySelectorAll('[data-close-modal]').forEach(el => {
    el.addEventListener('click', (e) => {
      if (e.target === el || e.currentTarget.tagName === 'BUTTON') root.innerHTML = '';
    });
  });
  return root;
}

export function closeModal() {
  const root = document.getElementById('modal-root');
  if (root) root.innerHTML = '';
}
