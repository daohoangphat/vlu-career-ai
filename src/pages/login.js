// Màn hình Đăng nhập & Tạo tài khoản mới — Phân quyền 3 vai trò: Sinh viên · Giảng viên · Quản trị viên
import { escapeHtml, svgIcon, renderMajorOptgroups } from '../components/layout.js';

export function renderLoginPage(state, uiState = {}) {
  const students = state.users.filter(u => u.role === 'student');
  const courses = state.courses || [];
  const experts = (state.users || [])
    .filter(u => u.role === 'expert')
    .map(ex => ({
      ...ex,
      courseCount: courses.filter(c => c.majorId === ex.majorId).length
    }))
    .sort((a, b) => b.courseCount - a.courseCount || (a.id === 'EXP01' ? -1 : b.id === 'EXP01' ? 1 : a.id.localeCompare(b.id)));
  const majors = state.majors || [];
  const blockCount = new Set(majors.map(m => m.block || m.faculty).filter(Boolean)).size;
  const totalJds = (state.jobRoles || []).reduce((s, r) => s + (r.jdCount || 0), 0);
  const totalClos = (state.courses || []).reduce((s, c) => s + (c.clos?.length || 0), 0);
  const authTab = uiState.authTab === 'register' ? 'register' : 'login';
  const regRole = uiState.regRole || 'student';
  const regMajorId = uiState.regMajorId || 'cntt_httt';
  const selectedMajorObj = majors.find(m => m.id === regMajorId) || majors[0];
  const loginEmail = uiState.authEmailDraft !== undefined && uiState.authEmailDraft !== ''
    ? uiState.authEmailDraft
    : 'sv101@vanlanguni.vn';
  const defaultPw = uiState.authEmailDraft ? '' : '123';

  return `
    <div class="login-page">
      <div class="login-grid">
        <!-- Cột trái: Nhận diện học thuật Đại học Văn Lang & Giá trị 3 vai trò -->
        <div class="login-hero">
          <h1>Hệ thống <span>Năng Lực Nghề</span> — Định hướng Việc làm dựa trên hồ sơ năng lực học tập của sinh viên</h1>

          <p class="text-secondary" style="font-size:15px;margin:0;line-height:1.68;max-width:560px;">
            Đối chiếu <strong>Bảng điểm học tập (PDF)</strong> của sinh viên với Chuẩn đầu ra (CLO), khung năng lực quốc tế (ESCO · O*NET · IS2020) và nhu cầu tuyển dụng thực tế — giải thích minh bạch từng căn cứ bằng trí tuệ nhân tạo.
          </p>

          <div class="login-stats-strip">
            <div class="login-stat-box">
              <div class="login-stat-val">${majors.length} ngành</div>
              <div class="login-stat-lbl">${blockCount} khối ngành đào tạo VLU</div>
            </div>
            <div class="login-stat-box">
              <div class="login-stat-val">${state.courses.length} HP · ${totalClos} CLO</div>
              <div class="login-stat-lbl">Học phần &amp; Chuẩn CLO</div>
            </div>
            <div class="login-stat-box">
              <div class="login-stat-val">${totalJds}+ JD</div>
              <div class="login-stat-lbl">${state.jobRoles.length} nhóm vị trí tuyển dụng</div>
            </div>
          </div>

          <div class="feature-pill-grid">
            <div class="feature-mini">
              <div class="feature-mini-icon">${svgIcon('award', 16)}</div>
              <strong>Sinh viên</strong>
              <span>Tải bảng điểm PDF, xem bản đồ năng lực, đối chiếu JD trực tiếp, lộ trình học &amp; Cố vấn AI.</span>
            </div>
            <div class="feature-mini">
              <div class="feature-mini-icon">${svgIcon('checkSquare', 16)}</div>
              <strong>Giảng viên</strong>
              <span>Thẩm định học thuật HITL cho ánh xạ CLO &amp; JD, chuẩn hóa tài nguyên và theo dõi phản hồi.</span>
            </div>
            <div class="feature-mini">
              <div class="feature-mini-icon">${svgIcon('shield', 16)}</div>
              <strong>Quản trị viên</strong>
              <span>Quản trị kho dữ liệu đa ngành, thống kê độ phủ CTĐT, cấu hình Hệ thống AI &amp; phân quyền.</span>
            </div>
          </div>
        </div>

        <!-- Cột phải: Khung Đăng nhập / Đăng ký thanh lịch -->
        <div class="auth-card">
          <div class="tabs mb-2" style="width:100%;display:grid;grid-template-columns:1fr 1fr;">
            <button type="button" class="tab-btn ${authTab === 'login' ? 'active' : ''}" data-auth-tab="login">Đăng nhập</button>
            <button type="button" class="tab-btn ${authTab === 'register' ? 'active' : ''}" data-auth-tab="register">Tạo tài khoản</button>
          </div>

          ${authTab === 'login' ? `
            <h2 style="margin:10px 0 4px;font-size:20px;font-weight:800;color:var(--heading);">Đăng nhập tài khoản</h2>
            <p class="text-xs text-muted" style="margin:0 0 18px;">Sử dụng tài khoản Văn Lang đã đăng ký hoặc chọn tài khoản trải nghiệm nhanh bên dưới.</p>

            <form id="login-form" class="stack-sm">
              <div class="field" style="margin-bottom:8px;">
                <label for="login-email">Email đăng nhập</label>
                <input id="login-email" name="email" class="input" type="email" autocomplete="username" placeholder="sv101@vanlanguni.vn" value="${escapeHtml(loginEmail)}" required />
              </div>
              <div class="field" style="margin-bottom:10px;">
                <label for="login-password">Mật khẩu</label>
                <input id="login-password" name="password" class="input" type="password" autocomplete="current-password" placeholder="Nhập mật khẩu..." value="${escapeHtml(defaultPw)}" required />
              </div>
              <div class="flex-between" style="flex-wrap:wrap;gap:8px;">
                <span class="text-xs text-muted">Mật khẩu demo mặc định: <code class="mono">123</code></span>
                <button type="submit" class="btn btn-crimson">
                  <span>Đăng nhập</span>
                  ${svgIcon('arrowRight', 15)}
                </button>
              </div>
            </form>
          ` : `
            <h2 style="margin:10px 0 4px;font-size:20px;font-weight:800;color:var(--heading);">Tạo tài khoản mới</h2>
            <p class="text-xs text-muted" style="margin:0 0 14px;">Chọn đúng vai trò và Khoa/Ngành đào tạo để mở không gian làm việc phù hợp.</p>

            <form id="register-form" class="stack-sm">
              <div class="grid-2" style="gap:10px;">
                <div class="field" style="margin-bottom:4px;">
                  <label for="reg-name">Họ và tên *</label>
                  <input id="reg-name" class="input input-sm" name="name" placeholder="Nguyễn Văn A" required />
                </div>
                <div class="field" style="margin-bottom:4px;">
                  <label for="reg-role">Vai trò *</label>
                  <select id="reg-role" class="select select-sm" name="role">
                    <option value="student" ${regRole === 'student' ? 'selected' : ''}>Sinh viên</option>
                    <option value="expert" ${regRole === 'expert' ? 'selected' : ''}>Giảng viên (Chuyên gia)</option>
                    <option value="admin" ${regRole === 'admin' ? 'selected' : ''}>Quản trị viên (Admin)</option>
                  </select>
                </div>
              </div>

              <div class="field" style="margin-bottom:4px;">
                <label for="reg-email">Email đăng nhập *</label>
                <input id="reg-email" class="input input-sm" type="email" name="email" placeholder="ten.ban@vanlanguni.vn" required />
              </div>

              <div class="grid-2" style="gap:10px;">
                <div class="field" style="margin-bottom:4px;">
                  <label for="reg-password">Mật khẩu *</label>
                  <input id="reg-password" class="input input-sm" type="password" name="password" autocomplete="new-password" minlength="3" placeholder="Tối thiểu 3 ký tự" required />
                </div>
                <div class="field" style="margin-bottom:4px;">
                  <label for="reg-confirm">Xác nhận mật khẩu *</label>
                  <input id="reg-confirm" class="input input-sm" type="password" name="confirmPassword" autocomplete="new-password" minlength="3" placeholder="Nhập lại mật khẩu" required />
                </div>
              </div>

              ${regRole !== 'admin' ? `
                <div class="field" style="margin-bottom:4px;">
                  <label for="reg-major-id">Khối ngành &amp; Ngành đào tạo VLU (${majors.length} ngành) *</label>
                  <select id="reg-major-id" class="select select-sm" name="majorId">
                    ${renderMajorOptgroups(majors, regMajorId)}
                  </select>
                </div>
              ` : `
                <div class="privacy-callout" style="padding:8px 12px;font-size:12px;margin-bottom:4px;">
                  <strong>Phạm vi Quản trị viên:</strong> Quản trị toàn bộ ${majors.length} ngành đào tạo, kho dữ liệu JD/CLO và cấu hình Hệ thống AI.
                </div>
              `}

              ${regRole === 'student' ? `
                <div class="grid-2" style="gap:10px;">
                  <div class="field" style="margin-bottom:4px;">
                    <label for="reg-mssv">MSSV (tùy chọn)</label>
                    <input id="reg-mssv" class="input input-sm mono" name="mssv" placeholder="237..." />
                  </div>
                  <div class="field" style="margin-bottom:4px;">
                    <label for="reg-class">Lớp hành chính</label>
                    <input id="reg-class" class="input input-sm" name="className" placeholder="K29..." value="K29VLU01" />
                  </div>
                </div>
                <div class="field" style="margin-bottom:4px;">
                  <label for="reg-major">Tên chuyên ngành cụ thể</label>
                  <input id="reg-major" class="input input-sm" name="major" value="${escapeHtml(selectedMajorObj?.name || '')}" placeholder="Nhập tên ngành đào tạo..." />
                </div>
                <div class="privacy-callout" style="padding:9px 12px;font-size:12px;">
                  <strong>Quy trình sinh viên:</strong> Tài khoản mới hoàn toàn trống dữ liệu điểm. Sau khi đăng nhập, bạn tải lên <strong>Bảng điểm PDF (.pdf)</strong> để hệ thống phân tích năng lực.
                </div>
              ` : `
                <div class="field" style="margin-bottom:4px;">
                  <label for="reg-title">Chức danh / Đơn vị công tác</label>
                  <input id="reg-title" class="input input-sm" name="className" value="${regRole === 'expert' ? `Giảng viên · ${escapeHtml(selectedMajorObj?.faculty || 'Đại học Văn Lang')}` : 'Quản trị viên · Trường Đại học Văn Lang'}" />
                </div>
              `}

              <label for="reg-auto-login" class="flex-center text-xs text-secondary" style="cursor:pointer;margin-top:2px;">
                <input id="reg-auto-login" type="checkbox" name="autoLogin" checked />
                Tự động đăng nhập sau khi tạo tài khoản
              </label>

              <div class="flex-between mt-1">
                <button type="button" class="btn btn-sm btn-ghost" data-auth-tab="login">${svgIcon('arrowLeft', 14)} Quay lại</button>
                <button type="submit" class="btn btn-crimson">Tạo tài khoản ${svgIcon('arrowRight', 14)}</button>
              </div>
            </form>
          `}

          <div class="divider"></div>

          <div class="text-xs font-bold text-muted" style="letter-spacing:0.06em;text-transform:uppercase;margin-bottom:10px;">
            Trải nghiệm nhanh theo 3 vai trò
          </div>

          <div class="demo-role-grid">
            <button type="button" class="demo-role-btn" data-quick-login="SV101">
              <span class="role-pill role-student" style="padding:2px 8px;">Sinh viên</span>
              <strong>SV101</strong>
              <span>Hồ sơ có sẵn</span>
            </button>
            <button type="button" class="demo-role-btn" data-quick-login="EXP01">
              <span class="role-pill role-expert" style="padding:2px 8px;">Giảng viên</span>
              <strong>EXP01</strong>
              <span>HTTT · Cô Quỳnh Mi</span>
            </button>
            <button type="button" class="demo-role-btn" data-quick-login="ADM01">
              <span class="role-pill role-admin" style="padding:2px 8px;">Quản trị viên</span>
              <strong>ADM01</strong>
              <span>Vận hành &amp; AI</span>
            </button>
          </div>

          <details class="demo-details">
            <summary>
              <span>Chọn Giảng viên Chủ nhiệm theo ngành (${experts.length} ngành VLU)</span>
              ${svgIcon('chevronDown', 14)}
            </summary>
            <div class="demo-details-list">
              ${experts.map(ex => `
                <button type="button" class="btn btn-xs flex-between" style="width:100%;justify-content:space-between;font-weight:500;" data-quick-login="${ex.id}">
                  <span style="text-align:left;overflow:hidden;text-overflow:ellipsis;"><strong>${escapeHtml(ex.id)}</strong> · ${escapeHtml(ex.major || ex.name)} <span class="text-muted">(${escapeHtml(ex.name)})</span></span>
                  <span class="badge ${ex.courseCount > 0 ? 'badge-emerald' : 'badge-slate'}">${ex.courseCount} HP</span>
                </button>
              `).join('')}
            </div>
          </details>

          <details class="demo-details">
            <summary>
              <span>Chọn tài khoản sinh viên khác (${students.length} hồ sơ · ${majors.length} ngành)</span>
              ${svgIcon('chevronDown', 14)}
            </summary>
            <div class="demo-details-list">
              ${(() => {
                const majorById = Object.fromEntries(majors.map(m => [m.id, m]));
                const hasConfirmedPdf = (s) => Array.isArray(s.transcriptHistory) && s.transcriptHistory.some(t => t && t.confirmed && Array.isArray(t.rows) && t.rows.length > 0);
                const sortedStudents = [...students].sort((a, b) => Number(hasConfirmedPdf(b)) - Number(hasConfirmedPdf(a)));
                return sortedStudents.map(s => {
                  const hasPdf = hasConfirmedPdf(s);
                  const majorLabel = majorById[s.majorId]?.name || s.major || 'Chưa chọn ngành';
                  return `
                    <button type="button" class="btn btn-xs flex-between" style="width:100%;justify-content:space-between;font-weight:500;" data-quick-login="${s.id}">
                      <span style="text-align:left;overflow:hidden;text-overflow:ellipsis;"><strong>${escapeHtml(s.id)}</strong> · ${escapeHtml(s.name)}${!hasPdf ? ` <span class="text-muted">(${escapeHtml(majorLabel)})</span>` : ''}</span>
                      <span class="badge ${hasPdf ? 'badge-slate' : 'badge-amber'}">${escapeHtml(hasPdf ? majorLabel : 'Chưa nộp bảng điểm PDF')}</span>
                    </button>
                  `;
                }).join('');
              })()}
            </div>
          </details>
        </div>
      </div>
    </div>
  `;
}
