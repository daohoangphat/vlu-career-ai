// Bộ điều phối chính của Ứng dụng Web Năng Lực Nghề — Trường Đại học Văn Lang (SPA Router + Reactive State + Event Wiring)

import { store, downloadCSV } from './engine/store.js';
import {
  computeTranscriptSummary,
  computeCompetencyProfile,
  computeDomainScores,
  computeJobRecommendations,
  computeRoadmap,
  computeCurriculumAnalytics
} from './engine/scoring.js';
import {
  applyEquivalences,
  syncCompetencyAfterEquivalences
} from './engine/equivalence.js';
import {
  buildEvidenceRegistry,
  generateJobExplanation,
  askCareerChatbot,
  testAIConnection,
  hasLiveAIConfigured,
  probeServerGeminiStatus,
  getE5Health,
  e5Reindex,
  e5RebuildEquivalences,
  e5SuggestCloSkills,
  suggestMappingsForUnmappedClos
} from './engine/rag.js';
import {
  extractTranscriptFromPDF,
  generateSampleTranscriptPDF
} from './engine/parser.js';
import {
  extractCoursesAndClosFromPdf,
  generateSampleCloPdf,
  VALID_BLOOM_LEVELS
} from './nlp/clo_pdf_parser.js';
import {
  computeLongitudinalProgress,
  extractStudentMemoryInsights
} from './engine/memory.js';

import {
  renderAppSidebar,
  renderTopbar,
  renderFooter,
  showToast,
  openEvidenceDrawer,
  openModal,
  closeModal,
  escapeHtml,
  renderMajorOptgroups,
  svgIcon
} from './components/layout.js';

import { renderLoginPage } from './pages/login.js';
import {
  renderStudentOverview,
  renderStudentTranscript,
  renderStudentProfile,
  renderStudentJobs,
  renderStudentJobDetail,
  renderStudentRoadmap,
  renderStudentChatbot,
  renderStudentFeedback,
  renderStudentAccount
} from './pages/student.js';
import {
  getExpertScope,
  renderExpertOverview,
  renderExpertCloReview,
  renderExpertJdReview,
  renderExpertEquivalences,
  renderExpertResources,
  renderExpertFeedback
} from './pages/expert.js';
import {
  renderAdminOverview,
  renderAdminAnalytics,
  renderAdminData,
  renderAdminConfig,
  renderAdminUsers,
  renderAdminFeedback
} from './pages/admin.js';
import {
  extractSkillsFromJdAI,
  mapJdAgainstStudentProfiles
} from './engine/jd_mapper.js';

// Trạng thái giao diện tạm thời (lọc, chọn kỹ năng, bảng điểm đang sửa...)
const uiState = {
  route: 'login',
  sidebarOpen: false,
  theme: document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light',
  authTab: 'login',
  authEmailDraft: '',
  regRole: 'student',
  regMajorId: 'cntt_httt',
  transcriptDraft: null,
  transcriptDraftName: null,
  transcriptDirty: false,
  pdfLoading: false,
  pdfExtractMeta: null,
  profileFramework: 'ALL',
  profileSearch: '',
  showZeroSkills: false,
  selectedSkillId: null,
  jobSearch: '',
  jobLevel: 'ALL',
  jobVerdict: 'ALL',
  jobMajorScope: 'MY_MAJOR',
  studentCustomJdResult: null,
  jobExplanations: {},
  loadingJobExp: null,
  chatLoading: false,
  expCourseFilter: 'ALL',
  expCourseSearch: '',
  expCloSearch: '',
  expStatusFilter: 'pending',
  expLowConfOnly: false,
  expCloIndex: 0,
  expAiSuggesting: false,
  expAiSuggestProgress: '',
  expEqStatusFilter: 'ALL',
  expEqRoleFilter: 'ALL',
  expEqSearch: '',
  expFbTab: 'pending',
  adminMajorFilter: 'ALL',
  adminDataMajorFilter: 'ALL',
  adminMajorBlockFilter: 'ALL',
  adminMajorSearch: '',
  adminDataTab: 'jobs',
  adminJobSourceFilter: 'ALL',
  adminJobSearch: '',
  adminCourseSearch: '',
  adminCloHistorySearch: '',
  adminSkillFwFilter: 'ALL',
  adminSkillSearch: '',
  adminDbTable: 'users',
  adminFbTab: 'pending',
  adminFbRatingFilter: 'ALL',
  adminFbSearch: '',
  adminUserRoleFilter: 'ALL',
  adminUserSearch: '',
  studentFbRating: 5,
  lastJdMappingReport: null,
  aiTesting: false,
  aiTestResult: null,
  e5Health: null,
  e5Checking: false,
  e5Reindexing: false,
  e5ReindexResult: null,
  e5RebuildingEq: false,
  e5RebuildEqResult: null
};

let latestEvidenceRegistry = {};

function defaultRouteForRole(role, user = null) {
  if (role === 'student') {
    return (user && !store.hasConfirmedTranscript(user)) ? 'student/transcript' : 'student/overview';
  }
  if (role === 'expert') return 'expert/overview';
  if (role === 'admin') return 'admin/overview';
  return 'login';
}

function enforceRoleRoute(user, route) {
  if (!user) return 'login';
  if (!route || route === 'login') return defaultRouteForRole(user.role, user);
  if (user.role === 'student' && !route.startsWith('student/')) {
    return defaultRouteForRole('student', user);
  }
  if (user.role === 'expert' && !route.startsWith('expert/')) {
    return 'expert/overview';
  }
  if (user.role === 'admin' && !route.startsWith('admin/')) {
    return 'admin/overview';
  }
  return route;
}

function buildContext() {
  const state = store.state;
  const user = store.getCurrentUser();
  const allSkills = state.skills || [];
  // Lọc bỏ ánh xạ lỗi thời (status === 'deprecated', trỏ tới 53 mã tự đặt cũ) trước khi tính điểm — KHÔNG sửa công thức scoring.js
  const activeCloMappings = (state.cloMappings || []).filter(m => m.status !== 'deprecated');
  const selectedAdminMajor = (state.majors || []).find(m => m.id === uiState.adminMajorFilter);
  const adminHasDirectData = selectedAdminMajor && (
    state.courses.some(c => c.majorId === selectedAdminMajor.id) ||
    state.jobRoles.some(r => r.majorId === selectedAdminMajor.id)
  );
  const effectiveAdminMajorFilter = (uiState.adminMajorFilter && uiState.adminMajorFilter !== 'ALL' && !adminHasDirectData && selectedAdminMajor?.seedGroupId)
    ? selectedAdminMajor.seedGroupId
    : (uiState.adminMajorFilter || 'ALL');

  const analytics = computeCurriculumAnalytics(
    state.courses,
    activeCloMappings,
    state.jobRoles,
    allSkills,
    effectiveAdminMajorFilter
  );
  const hasConfirmedTranscript = user?.role === 'student' ? store.hasConfirmedTranscript(user) : true;

  // Dữ liệu tính toán cho sinh viên theo đúng Khoa / Ngành của sinh viên đó (liên kết seedGroupId cho 64 ngành)
  const activeStudent = user?.role === 'student' ? user : state.users.find(u => u.role === 'student');
  const studentMajorObj = (state.majors || []).find(m => m.id === activeStudent?.majorId)
    || (state.majors || []).find(m => m.id === 'cntt_httt')
    || (state.majors || [])[0];
  const studentHasDirectJobs = studentMajorObj && state.jobRoles.some(r => r.majorId === studentMajorObj.id);
  const effectiveStudentMajorId = (!studentHasDirectJobs && studentMajorObj?.seedGroupId)
    ? studentMajorObj.seedGroupId
    : (activeStudent?.majorId || 'cntt_httt');
  const activeTr = store.getActiveTranscript(activeStudent);
  const rowsToScore = (user?.role === 'student' && uiState.transcriptDraft) ? uiState.transcriptDraft : (activeTr?.rows || []);
  const confirmedRows = hasConfirmedTranscript ? (activeTr?.rows || []) : [];

  const transcriptSummary = computeTranscriptSummary(rowsToScore, state.courses);
  const confirmedSummary = computeTranscriptSummary(confirmedRows, state.courses);
  const competency = computeCompetencyProfile(
    confirmedRows,
    state.courses,
    activeCloMappings,
    state.config,
    allSkills,
    effectiveStudentMajorId
  );
  // Bước chuẩn bị trước khi chấm nghề (không sửa scoring.js): quy đổi một bước S -> T theo bảng kỹ năng tương đương
  applyEquivalences(competency.profileMap, state.skillEquivalences || [], state.jobRoles);
  syncCompetencyAfterEquivalences(competency);

  const jobRecs = computeJobRecommendations(
    competency.profileMap,
    state.jobRoles,
    state.config,
    allSkills,
    effectiveStudentMajorId
  );

  const sameMajorRecs = jobRecs.filter(r => r.isSameMajor);
  const defaultTargetId = activeStudent?.targetRoleId || sameMajorRecs[0]?.role.id || jobRecs[0]?.role.id;
  const targetJobRec = jobRecs.find(r => r.role.id === defaultTargetId) || sameMajorRecs[0] || jobRecs[0];
  const domainScores = computeDomainScores(competency.profileMap, targetJobRec?.role, allSkills, studentMajorObj);
  const progressMap = state.roadmapProgress[activeStudent?.id] || {};
  const roadmap = computeRoadmap(targetJobRec, state.resources, progressMap);
  const studentMemory = store.getStudentMemory(activeStudent?.id);
  const longitudinalProgress = computeLongitudinalProgress(activeStudent, roadmap, confirmedSummary);

  latestEvidenceRegistry = buildEvidenceRegistry(
    state.courses,
    state.cloMappings,
    state.jobRoles,
    confirmedRows,
    competency.profileMap,
    allSkills,
    state.jdMappings
  );

  return {
    state,
    user,
    hasConfirmedTranscript,
    courses: state.courses,
    transcriptSummary: uiState.route === 'student/transcript' ? transcriptSummary : confirmedSummary,
    competency,
    domainScores,
    jobRecs,
    roadmap,
    studentMemory,
    longitudinalProgress,
    analytics,
    registry: latestEvidenceRegistry,
    uiState
  };
}

function navigate(route) {
  const user = store.getCurrentUser();
  uiState.route = user ? enforceRoleRoute(user, route) : (route === 'login' ? 'login' : 'login');
  uiState.sidebarOpen = false;
  render();
  if (
    uiState.route === 'admin/config' ||
    uiState.route === 'admin/overview' ||
    uiState.route === 'expert/overview' ||
    uiState.route === 'expert/clo' ||
    uiState.route === 'student/chatbot'
  ) {
    refreshE5Status(false);
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
}

async function refreshE5Status(forceRefresh = false) {
  if (uiState.e5Checking) return uiState.e5Health;
  uiState.e5Checking = true;
  if (uiState.route === 'admin/config') render();
  const health = await getE5Health(forceRefresh);
  uiState.e5Health = health;
  uiState.e5Checking = false;
  render();
  return health;
}

function render() {
  const appEl = document.getElementById('app');
  if (!appEl) return;

  const ctx = buildContext();
  const { user, state } = ctx;

  if (!user) {
    uiState.route = 'login';
  } else {
    uiState.route = enforceRoleRoute(user, uiState.route);
  }

  const expertScope = user?.role === 'expert' ? getExpertScope(user, state) : null;
  const badges = {
    pendingClo: expertScope
      ? expertScope.cloMappings.filter(m => m.status === 'pending').length
      : state.cloMappings.filter(m => m.status === 'pending').length,
    pendingJd: expertScope
      ? expertScope.jdMappings.filter(m => m.status === 'pending').length
      : state.jdMappings.filter(m => m.status === 'pending').length,
    activeEquivalences: expertScope
      ? expertScope.equivalences.filter(x => x.status !== 'rejected').length
      : (state.skillEquivalences || []).filter(x => x.status !== 'rejected').length,
    feedbackCount: expertScope
      ? expertScope.feedbacks.filter(fb => fb.status !== 'reviewed').length
      : (state.feedbacks || []).filter(fb => fb.status !== 'reviewed').length,
    needsTranscript: user?.role === 'student' && !ctx.hasConfirmedTranscript,
    aiLive: hasLiveAIConfigured(state.config),
    e5Health: uiState.e5Health
  };

  let bodyHtml = '';
  if (!user || uiState.route === 'login') {
    bodyHtml = renderLoginPage(state, uiState);
  } else if (uiState.route === 'student/overview') {
    bodyHtml = renderStudentOverview(ctx);
  } else if (uiState.route === 'student/transcript') {
    bodyHtml = renderStudentTranscript(ctx);
  } else if (uiState.route === 'student/profile') {
    bodyHtml = renderStudentProfile(ctx);
  } else if (uiState.route === 'student/jobs') {
    bodyHtml = renderStudentJobs(ctx);
  } else if (uiState.route.startsWith('student/job/')) {
    const roleId = uiState.route.replace('student/job/', '');
    bodyHtml = renderStudentJobDetail(ctx, roleId);
  } else if (uiState.route === 'student/roadmap') {
    bodyHtml = renderStudentRoadmap(ctx);
  } else if (uiState.route === 'student/chatbot') {
    bodyHtml = renderStudentChatbot(ctx);
  } else if (uiState.route === 'student/feedback') {
    bodyHtml = renderStudentFeedback(ctx);
  } else if (uiState.route === 'student/account') {
    bodyHtml = renderStudentAccount(ctx);
  } else if (uiState.route === 'expert/overview') {
    bodyHtml = renderExpertOverview(ctx);
  } else if (uiState.route === 'expert/clo') {
    bodyHtml = renderExpertCloReview(ctx);
  } else if (uiState.route === 'expert/jd') {
    bodyHtml = renderExpertJdReview(ctx);
  } else if (uiState.route === 'expert/equivalences') {
    bodyHtml = renderExpertEquivalences(ctx);
  } else if (uiState.route === 'expert/resources') {
    bodyHtml = renderExpertResources(ctx);
  } else if (uiState.route === 'expert/feedback') {
    bodyHtml = renderExpertFeedback(ctx);
  } else if (uiState.route === 'admin/overview') {
    bodyHtml = renderAdminOverview(ctx);
  } else if (uiState.route === 'admin/analytics') {
    bodyHtml = renderAdminAnalytics(ctx);
  } else if (uiState.route === 'admin/feedback') {
    bodyHtml = renderAdminFeedback(ctx);
  } else if (uiState.route === 'admin/data') {
    bodyHtml = renderAdminData(ctx);
  } else if (uiState.route === 'admin/config') {
    bodyHtml = renderAdminConfig(ctx);
  } else if (uiState.route === 'admin/users') {
    bodyHtml = renderAdminUsers(ctx);
  } else {
    bodyHtml = renderStudentOverview(ctx);
  }

  if (!user || uiState.route === 'login') {
    appEl.innerHTML = `
      <div class="app-shell">
        ${renderTopbar(null, 'login', badges, uiState.theme)}
        ${bodyHtml}
        ${renderFooter()}
      </div>
    `;
  } else {
    appEl.innerHTML = `
      <div class="workspace-shell ${uiState.sidebarOpen ? 'sidebar-open' : ''}">
        ${renderAppSidebar(user, uiState.route, badges)}
        <div class="sidebar-backdrop" data-action="close-sidebar"></div>
        <div class="workspace-main">
          ${renderTopbar(user, uiState.route, badges, uiState.theme)}
          <main class="main-container">${bodyHtml}</main>
          ${renderFooter()}
        </div>
      </div>
    `;
  }

  bindPageListeners(ctx);

  // Tự động cuộn cuối khung chat
  const chatBox = document.getElementById('chat-messages-box');
  if (chatBox) chatBox.scrollTop = chatBox.scrollHeight;
}

function resetStudentDraft(user) {
  const tr = store.getActiveTranscript(user);
  uiState.transcriptDraft = tr ? JSON.parse(JSON.stringify(tr.rows)) : [];
  uiState.transcriptDraftName = tr ? tr.fileName : '';
  uiState.transcriptDirty = false;
  uiState.pdfLoading = false;
  uiState.pdfExtractMeta = null;
  uiState.jobExplanations = {};
  uiState.jobVerdict = 'ALL';
  uiState.jobMajorScope = 'MY_MAJOR';
  uiState.studentCustomJdResult = null;
  uiState.selectedSkillId = null;
}

function bindPageListeners(ctx) {
  const { user, state } = ctx;

  // === LOGIN FORM ===
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('login-email').value;
      const pw = document.getElementById('login-password').value;
      const res = store.loginWithCredentials(email, pw);
      if (!res.ok) {
        showToast(res.error, 'error');
        return;
      }
      uiState.authEmailDraft = '';
      if (res.user.role === 'student') resetStudentDraft(res.user);
      if (res.user.role === 'expert') {
        uiState.expCourseFilter = 'ALL';
        uiState.expStatusFilter = 'pending';
        uiState.expCloIndex = 0;
        uiState.expEqRoleFilter = 'ALL';
        uiState.expFbTab = 'pending';
      }
      showToast(`Chào mừng ${res.user.name}!`, 'success');
      navigate(defaultRouteForRole(res.user.role, res.user));
    });
  }

  // === REGISTER FORM ===
  const regRoleSel = document.getElementById('reg-role');
  if (regRoleSel) {
    regRoleSel.addEventListener('change', (e) => {
      const savedName = document.getElementById('reg-name')?.value || '';
      const savedEmail = document.getElementById('reg-email')?.value || '';
      const savedPw = document.getElementById('reg-password')?.value || '';
      const savedConfirm = document.getElementById('reg-confirm')?.value || '';
      uiState.regRole = e.target.value;
      render();
      if (document.getElementById('reg-name')) document.getElementById('reg-name').value = savedName;
      if (document.getElementById('reg-email')) document.getElementById('reg-email').value = savedEmail;
      if (document.getElementById('reg-password')) document.getElementById('reg-password').value = savedPw;
      if (document.getElementById('reg-confirm')) document.getElementById('reg-confirm').value = savedConfirm;
    });
  }

  const regMajorSel = document.getElementById('reg-major-id');
  if (regMajorSel) {
    regMajorSel.addEventListener('change', (e) => {
      const savedName = document.getElementById('reg-name')?.value || '';
      const savedEmail = document.getElementById('reg-email')?.value || '';
      const savedPw = document.getElementById('reg-password')?.value || '';
      const savedConfirm = document.getElementById('reg-confirm')?.value || '';
      uiState.regMajorId = e.target.value;
      render();
      if (document.getElementById('reg-name')) document.getElementById('reg-name').value = savedName;
      if (document.getElementById('reg-email')) document.getElementById('reg-email').value = savedEmail;
      if (document.getElementById('reg-password')) document.getElementById('reg-password').value = savedPw;
      if (document.getElementById('reg-confirm')) document.getElementById('reg-confirm').value = savedConfirm;
    });
  }

  const registerForm = document.getElementById('register-form');
  if (registerForm) {
    registerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(registerForm);
      const password = String(fd.get('password') || '');
      const confirmPassword = String(fd.get('confirmPassword') || '');
      if (password !== confirmPassword) {
        showToast('Mật khẩu xác nhận không khớp. Vui lòng kiểm tra lại!', 'error');
        return;
      }

      const autoLogin = !!registerForm.querySelector('[name="autoLogin"]')?.checked;
      // Đăng ký công khai ngoài trang đăng nhập chỉ cho phép tạo tài khoản Sinh viên
      const roleVal = 'student';
      const rawMajorId = fd.get('majorId') || 'cntt_httt';
      const chosenMajorObj = (state.majors || []).find(m => m.id === rawMajorId);

      const res = store.registerUser({
        name: fd.get('name'),
        role: roleVal,
        email: fd.get('email'),
        password,
        majorId: rawMajorId,
        faculty: chosenMajorObj?.faculty,
        mssv: fd.get('mssv'),
        className: fd.get('className'),
        major: fd.get('major')
      });

      if (!res.ok) {
        showToast(res.error, 'error');
        return;
      }

      if (autoLogin) {
        const loginRes = store.loginById(res.user.id);
        if (loginRes.ok) {
          uiState.authTab = 'login';
          uiState.authEmailDraft = '';
          if (loginRes.user.role === 'student') resetStudentDraft(loginRes.user);
          const msg = loginRes.user.role === 'student'
            ? `Tạo tài khoản ${loginRes.user.id} thành công! Hãy tải lên file Bảng điểm PDF để bắt đầu phân tích.`
            : `Tạo tài khoản ${loginRes.user.id} thành công! Chào mừng ${loginRes.user.name}.`;
          showToast(msg, 'success');
          navigate(defaultRouteForRole(loginRes.user.role, loginRes.user));
        }
      } else {
        uiState.authTab = 'login';
        uiState.authEmailDraft = res.user.email;
        showToast(`Đã tạo tài khoản ${res.user.id} (${res.user.email})! Hãy nhập mật khẩu để đăng nhập.`, 'success');
        render();
        const pwEl = document.getElementById('login-password');
        if (pwEl) pwEl.focus();
      }
    });
  }

  // === TRANSCRIPT DROPZONE & FILE INPUT (CHỈ CHẤP NHẬN PDF) ===
  const fileInput = document.getElementById('transcript-file-input');
  const dropzone = document.getElementById('transcript-dropzone');
  const chooseBtn = document.getElementById('btn-choose-transcript');
  const chooseBtnAlt = document.getElementById('btn-choose-transcript-alt');
  if (chooseBtn && fileInput) {
    chooseBtn.addEventListener('click', (e) => { e.stopPropagation(); fileInput.click(); });
  }
  if (chooseBtnAlt && fileInput) {
    chooseBtnAlt.addEventListener('click', (e) => { e.stopPropagation(); fileInput.click(); });
  }
  if (dropzone && fileInput) {
    dropzone.addEventListener('click', () => fileInput.click());
    dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('dragover'); });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      if (e.dataTransfer.files?.[0]) handleTranscriptFile(e.dataTransfer.files[0], ctx);
    });
    fileInput.addEventListener('change', () => {
      if (fileInput.files?.[0]) handleTranscriptFile(fileInput.files[0], ctx);
    });
  }

  // === INLINE TRANSCRIPT EDITS ===
  document.querySelectorAll('[data-tr-field]').forEach(input => {
    input.addEventListener('change', (e) => {
      const idx = Number(e.target.dataset.trIdx);
      const field = e.target.dataset.trField;
      if (!uiState.transcriptDraft) resetStudentDraft(user);
      const row = uiState.transcriptDraft[idx];
      if (!row) return;

      if (field === 'code') {
        row.code = e.target.value.trim().toUpperCase();
        const found = state.courses.find(c => c.code.toUpperCase() === row.code);
        if (found) {
          row.name = found.name;
          row.credits = found.credits;
        }
      } else if (field === 'name') {
        row.name = e.target.value;
      } else if (field === 'credits') {
        const rawCr = Number(e.target.value);
        row.credits = rawCr === 0 ? 0 : Math.max(1, rawCr || 3);
      } else if (field === 'grade') {
        const rawVal = String(e.target.value ?? '').trim();
        if (rawVal === '') {
          row.grade = null;
          row.rowStatus = 'in_progress';
        } else {
          row.grade = Math.max(0, Math.min(10, Number(rawVal) || 0));
          row.rowStatus = row.credits === 0 ? 'zero_credit' : 'graded';
        }
        row.needsReview = false;
      }
      uiState.transcriptDirty = true;
      render();
    });
  });

  // === PROFILE SEARCH & TOGGLES ===
  const profSearch = document.getElementById('profile-search-input');
  if (profSearch) {
    profSearch.addEventListener('input', (e) => {
      uiState.profileSearch = e.target.value;
      render();
      const el = document.getElementById('profile-search-input');
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    });
  }
  const zeroToggle = document.getElementById('toggle-zero-skills');
  if (zeroToggle) {
    zeroToggle.addEventListener('change', (e) => { uiState.showZeroSkills = e.target.checked; render(); });
  }

  // === JOB FILTERS ===
  const jobSearch = document.getElementById('job-search-input');
  if (jobSearch) {
    jobSearch.addEventListener('input', (e) => {
      uiState.jobSearch = e.target.value;
      render();
      const el = document.getElementById('job-search-input');
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    });
  }
  const jobLevel = document.getElementById('job-level-filter');
  if (jobLevel) {
    jobLevel.addEventListener('change', (e) => { uiState.jobLevel = e.target.value; render(); });
  }
  const jobMajorScope = document.getElementById('job-major-scope');
  if (jobMajorScope) {
    jobMajorScope.addEventListener('change', (e) => { uiState.jobMajorScope = e.target.value; render(); });
  }

  // === ROADMAP ROLE SELECT & STEP STATUS ===
  const rmRole = document.getElementById('roadmap-role-select');
  if (rmRole) {
    rmRole.addEventListener('change', (e) => {
      store.setTargetRole(user.id, e.target.value);
      showToast('Đã cập nhật nghề mục tiêu và lập lại lộ trình học!', 'success');
    });
  }
  document.querySelectorAll('[data-roadmap-status]').forEach(sel => {
    sel.addEventListener('change', (e) => {
      store.setRoadmapStepStatus(user.id, sel.dataset.roleId, sel.dataset.roadmapStatus, e.target.value);
      showToast('Đã cập nhật tiến độ lộ trình học!', 'success');
    });
  });

  // === CHATBOT SUBMIT ===
  const chatForm = document.getElementById('chat-form');
  if (chatForm) {
    chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('chat-input');
      const q = input?.value?.trim();
      if (q) sendChatQuestion(q, ctx);
    });
  }

  // === STUDENT ACCOUNT FORM ===
  const profForm = document.getElementById('student-profile-form');
  if (profForm) {
    profForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(profForm);
      const majorId = fd.get('majorId') || user.majorId;
      const majorObj = (state.majors || []).find(m => m.id === majorId);
      store.updateStudentProfile(user.id, {
        name: fd.get('name'),
        mssv: fd.get('mssv'),
        className: fd.get('className'),
        majorId,
        faculty: majorObj?.faculty || user.faculty,
        major: fd.get('major')
      });
      showToast('Đã cập nhật thông tin Khoa / Ngành và hồ sơ sinh viên!', 'success');
    });
  }

  const stuFbForm = document.getElementById('student-feedback-form');
  if (stuFbForm) {
    stuFbForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(stuFbForm);
      const comment = String(fd.get('comment') || '').trim();
      if (!comment) {
        showToast('Vui lòng nhập nhận xét chi tiết trước khi gửi.', 'warning');
        return;
      }
      store.addFeedback(user.id, fd.get('target'), fd.get('rating'), comment);
      uiState.studentFbRating = 5;
      showToast('Cảm ơn bạn! Đánh giá đã được gửi tới Giảng viên và Quản trị viên.', 'success');
    });
  }

  // === ADMIN MAJOR FILTERS ===
  const admMajor = document.getElementById('admin-major-filter');
  if (admMajor) {
    admMajor.addEventListener('change', (e) => { uiState.adminMajorFilter = e.target.value; render(); });
  }
  const admDataMajor = document.getElementById('admin-data-major-filter');
  if (admDataMajor) {
    admDataMajor.addEventListener('change', (e) => { uiState.adminDataMajorFilter = e.target.value; render(); });
  }
  const admMajorBlock = document.getElementById('admin-major-block-filter');
  if (admMajorBlock) {
    admMajorBlock.addEventListener('change', (e) => { uiState.adminMajorBlockFilter = e.target.value; render(); });
  }
  const admMajorSearch = document.getElementById('admin-major-search');
  if (admMajorSearch) {
    admMajorSearch.addEventListener('input', (e) => {
      uiState.adminMajorSearch = e.target.value;
      render();
      const inp = document.getElementById('admin-major-search');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
  }
  const admJobSource = document.getElementById('admin-job-source-filter');
  if (admJobSource) {
    admJobSource.addEventListener('change', (e) => { uiState.adminJobSourceFilter = e.target.value; render(); });
  }
  const admJobSearch = document.getElementById('admin-job-search');
  if (admJobSearch) {
    admJobSearch.addEventListener('input', (e) => {
      uiState.adminJobSearch = e.target.value;
      render();
      const inp = document.getElementById('admin-job-search');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
  }
  const admCourseSearch = document.getElementById('admin-course-search');
  if (admCourseSearch) {
    admCourseSearch.addEventListener('input', (e) => {
      uiState.adminCourseSearch = e.target.value;
      render();
      const inp = document.getElementById('admin-course-search');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
  }
  const admCloHistorySearch = document.getElementById('admin-clo-history-search');
  if (admCloHistorySearch) {
    admCloHistorySearch.addEventListener('input', (e) => {
      uiState.adminCloHistorySearch = e.target.value;
      render();
      const inp = document.getElementById('admin-clo-history-search');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
  }
  const admSkillFw = document.getElementById('admin-skill-fw-filter');
  if (admSkillFw) {
    admSkillFw.addEventListener('change', (e) => { uiState.adminSkillFwFilter = e.target.value; render(); });
  }
  const admSkillSearch = document.getElementById('admin-skill-search');
  if (admSkillSearch) {
    admSkillSearch.addEventListener('input', (e) => {
      uiState.adminSkillSearch = e.target.value;
      render();
      const inp = document.getElementById('admin-skill-search');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
  }
  const admFbRating = document.getElementById('admin-fb-rating-filter');
  if (admFbRating) {
    admFbRating.addEventListener('change', (e) => { uiState.adminFbRatingFilter = e.target.value; render(); });
  }
  const admFbSearch = document.getElementById('admin-fb-search');
  if (admFbSearch) {
    admFbSearch.addEventListener('input', (e) => {
      uiState.adminFbSearch = e.target.value;
      render();
      const inp = document.getElementById('admin-fb-search');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
  }
  const admUserRole = document.getElementById('admin-user-role-filter');
  if (admUserRole) {
    admUserRole.addEventListener('change', (e) => { uiState.adminUserRoleFilter = e.target.value; render(); });
  }
  const admUserSearch = document.getElementById('admin-user-search');
  if (admUserSearch) {
    admUserSearch.addEventListener('input', (e) => {
      uiState.adminUserSearch = e.target.value;
      render();
      const inp = document.getElementById('admin-user-search');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
  }

  // === EXPERT FILTERS ===
  const expCourseSearch = document.getElementById('exp-course-search');
  if (expCourseSearch) {
    expCourseSearch.addEventListener('input', (e) => {
      uiState.expCourseSearch = e.target.value;
      render();
      const inp = document.getElementById('exp-course-search');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
  }
  const expCloSearch = document.getElementById('exp-clo-search');
  if (expCloSearch) {
    expCloSearch.addEventListener('input', (e) => {
      uiState.expCloSearch = e.target.value;
      uiState.expCloIndex = 0;
      render();
      const inp = document.getElementById('exp-clo-search');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
  }
  const expCourse = document.getElementById('exp-course-filter');
  if (expCourse) expCourse.addEventListener('change', (e) => { uiState.expCourseFilter = e.target.value; uiState.expCloIndex = 0; render(); });
  const expStatus = document.getElementById('exp-status-filter');
  if (expStatus) expStatus.addEventListener('change', (e) => { uiState.expStatusFilter = e.target.value; uiState.expCloIndex = 0; render(); });
  const expLowConf = document.getElementById('exp-lowconf-toggle');
  if (expLowConf) expLowConf.addEventListener('change', (e) => { uiState.expLowConfOnly = e.target.checked; uiState.expCloIndex = 0; render(); });
  const expEqStatus = document.getElementById('exp-eq-status-filter');
  if (expEqStatus) expEqStatus.addEventListener('change', (e) => { uiState.expEqStatusFilter = e.target.value; render(); });
  const expEqRole = document.getElementById('exp-eq-role-filter');
  if (expEqRole) expEqRole.addEventListener('change', (e) => { uiState.expEqRoleFilter = e.target.value; render(); });
  const expEqSearch = document.getElementById('exp-eq-search');
  if (expEqSearch) {
    expEqSearch.addEventListener('input', (e) => {
      uiState.expEqSearch = e.target.value;
      render();
      const inp = document.getElementById('exp-eq-search');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
  }

  // === ADMIN DATABASE INSPECTOR & IMPORT ===
  const dbSelect = document.getElementById('admin-db-table-select');
  if (dbSelect) {
    dbSelect.addEventListener('change', (e) => {
      uiState.adminDbTable = e.target.value;
      render();
    });
  }
  const dbImport = document.getElementById('admin-db-import-input');
  if (dbImport) {
    dbImport.addEventListener('change', async () => {
      const file = dbImport.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        const res = store.importFullDatabase(parsed);
        if (!res.ok) {
          showToast(res.error, 'error');
        } else {
          showToast('Đã khôi phục toàn bộ CSDL từ file JSON thành công!', 'success');
        }
      } catch {
        showToast('File JSON không hợp lệ, không thể khôi phục CSDL.', 'error');
      }
    });
  }

  // === ADMIN CONFIG FORM (Chỉ Admin mới có quyền cập nhật cấu hình Google Gemini AI) ===
  const cfgForm = document.getElementById('admin-config-form');
  if (cfgForm) {
    cfgForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (user?.role !== 'admin') {
        showToast('Chỉ Quản trị viên (Admin) mới có quyền kết nối và thay đổi cấu hình Google Gemini API!', 'error');
        return;
      }
      const fd = new FormData(cfgForm);
      const res = store.updateConfig({
        essentialWeight: Number(fd.get('essentialWeight')),
        optionalWeight: Number(fd.get('optionalWeight')),
        reinforcementFactor: Number(fd.get('reinforcementFactor')),
        e5Threshold: Number(fd.get('e5Threshold')),
        onlyApprovedMappings: cfgForm.querySelector('[name="onlyApprovedMappings"]').checked,
        anonymizeBeforeLLM: cfgForm.querySelector('[name="anonymizeBeforeLLM"]').checked,
        aiProvider: String(fd.get('aiProvider') || 'gemini') === 'local' ? 'local' : 'gemini',
        geminiApiKey: String(fd.get('geminiApiKey') || '').trim(),
        geminiModel: String(fd.get('geminiModel') || 'gemini-3.8-flash').replace(/^models\//i, '').trim()
      });
      if (res && !res.ok) {
        showToast(res.error, 'error');
        return;
      }
      uiState.jobExplanations = {};
      uiState.aiTestResult = null;
      showToast('Đã lưu cấu hình Google Gemini AI & trọng số toàn hệ thống!', 'success');
    });
  }
}

async function handleTranscriptFile(file, ctx) {
  uiState.pdfLoading = true;
  uiState.pdfProgressText = 'Đang bắt đầu đọc file PDF bảng điểm...';
  render();

  const result = await extractTranscriptFromPDF(file, ctx.courses, ctx.state.config, (progressMsg) => {
    uiState.pdfProgressText = progressMsg;
    const progressEl = document.getElementById('pdf-live-progress-text');
    if (progressEl) {
      progressEl.textContent = progressMsg;
    }
  });
  uiState.pdfLoading = false;
  uiState.pdfProgressText = '';

  if (!result.ok) {
    showToast(result.error, 'error');
    render();
    return;
  }

  uiState.transcriptDraft = result.rows;
  uiState.transcriptDraftName = file.name;
  uiState.transcriptDirty = true;
  uiState.pdfExtractMeta = {
    method: result.method,
    pageCount: result.pageCount,
    piiStrippedCount: result.piiStrippedCount,
    warnings: result.warnings
  };

  showToast(`Đọc PDF thành công (${result.rows.length} học phần)! Hãy kiểm tra rồi bấm "Xác nhận & Phân tích năng lực".`, 'success');
  render();
}

async function sendChatQuestion(question, ctx) {
  const { user, state } = ctx;
  const priorHistory = [...(state.chatHistory[user.id] || [])];
  const nowStr = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  store.appendChatMessage(user.id, { role: 'user', text: question, time: nowStr });
  uiState.chatLoading = true;
  render();

  const currentMemory = store.getStudentMemory(user.id);
  const studentMajorObj = (state.majors || []).find(m => m.id === user.majorId);
  const companionCtx = {
    memory: currentMemory,
    progress: ctx.longitudinalProgress,
    targetRoleId: user.targetRoleId || ctx.roadmap?.role?.id || null,
    majorName: studentMajorObj?.name || user.major || ''
  };

  const reply = await askCareerChatbot(question, {
    jobRecs: ctx.jobRecs,
    profileMap: ctx.competency.profileMap,
    transcriptSummary: ctx.transcriptSummary,
    resources: ctx.state.resources,
    registry: ctx.registry,
    config: ctx.state.config,
    chatHistory: priorHistory,
    companionCtx
  });

  uiState.chatLoading = false;
  store.appendChatMessage(user.id, {
    role: 'ai',
    text: reply.text,
    provider: reply.provider,
    retrievedCount: reply.retrievedCount,
    retrievalMode: reply.retrievalMode || 'bm25',
    time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
  });

  // Rút trích trí nhớ dài hạn chạy ngầm hoàn toàn (không làm phiền giao diện)
  extractStudentMemoryInsights(question, reply.text, currentMemory.notes, ctx.state.config)
    .then(newNotes => {
      for (const note of (newNotes || [])) {
        store.addStudentMemoryNote(user.id, note);
      }
    })
    .catch(() => {});
}

// === GLOBAL EVENT DELEGATION ===
document.addEventListener('click', async (e) => {
  const btn = e.target.closest('button, [data-action], [data-nav], [data-open-job], [data-select-skill], [data-select-history], [data-cite], [data-quick-login], [data-toggle-password]');
  if (!btn) return;

  // Toggle Hiện / Ẩn mật khẩu (icon con mắt) — không re-render toàn trang để giữ nguyên nội dung đang gõ
  if (btn.dataset.togglePassword) {
    const input = document.getElementById(btn.dataset.togglePassword);
    if (input) {
      const reveal = input.type === 'password';
      input.type = reveal ? 'text' : 'password';
      btn.setAttribute('aria-pressed', reveal ? 'true' : 'false');
      btn.setAttribute('aria-label', reveal ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
      btn.setAttribute('title', reveal ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
      btn.innerHTML = svgIcon(reveal ? 'eyeOff' : 'eye', input.classList.contains('input-sm') ? 16 : 17);
      input.focus();
    }
    return;
  }

  const ctx = buildContext();
  const { user, state } = ctx;

  // Citation Drawer (hoạt động trên mọi trang!)
  if (btn.dataset.cite) {
    openEvidenceDrawer(btn.dataset.cite, latestEvidenceRegistry);
    return;
  }

  // Auth Tab Switch (Đăng nhập / Tạo tài khoản mới)
  if (btn.dataset.authTab) {
    uiState.authTab = btn.dataset.authTab;
    render();
    return;
  }

  // Quick Demo Login (chỉ mở cho tài khoản mẫu Sinh viên; Giảng viên và Quản trị viên bắt buộc đăng nhập bằng tài khoản/mật khẩu)
  if (btn.dataset.quickLogin) {
    const targetUser = (state.users || []).find(u => u.id === btn.dataset.quickLogin);
    if (!targetUser || targetUser.role !== 'student') {
      showToast('Tài khoản Giảng viên và Quản trị viên yêu cầu đăng nhập bằng Email và Mật khẩu.', 'warning');
      return;
    }
    const res = store.loginById(btn.dataset.quickLogin);
    if (res.ok) {
      resetStudentDraft(res.user);
      showToast(`Đã vào nhanh tài khoản ${res.user.name} (${res.user.id}${res.user.major ? ` · ${res.user.major}` : ''})`, 'success');
      navigate(defaultRouteForRole(res.user.role, res.user));
    }
    return;
  }

  // Download Sample Valid PDF Transcript (Web / Data / BA)
  if (btn.dataset.downloadSamplePdf) {
    const { blob, fileName } = generateSampleTranscriptPDF(btn.dataset.downloadSamplePdf, user);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Đã tải file PDF mẫu "${fileName}"! Hãy kéo thả file PDF này vào ô tải lên để phân tích.`, 'success');
    return;
  }

  // Filter Jobs by Suitability Verdict
  if (btn.dataset.jobVerdict) {
    uiState.jobVerdict = btn.dataset.jobVerdict;
    render();
    return;
  }

  // Navigation (hỗ trợ mở đúng tab / bộ lọc mục tiêu khi bấm trực tiếp vào thẻ KPI)
  if (btn.dataset.nav) {
    if (btn.dataset.openDbTab) uiState.adminDataTab = 'database';
    if (btn.dataset.openDataTab) {
      uiState.adminDataTab = btn.dataset.openDataTab;
      uiState.adminDataMajorFilter = 'ALL';
    }
    if (btn.dataset.expStatus) {
      uiState.expCourseFilter = 'ALL';
      uiState.expStatusFilter = btn.dataset.expStatus;
      uiState.expLowConfOnly = false;
      uiState.expCloIndex = 0;
    }
    navigate(btn.dataset.nav);
    return;
  }

  // Open Job Detail
  if (btn.dataset.openJob) {
    navigate(`student/job/${btn.dataset.openJob}`);
    return;
  }

  // Go to Roadmap for specific Role
  if (btn.dataset.gotoRoadmap) {
    store.setTargetRole(user.id, btn.dataset.gotoRoadmap);
    navigate('student/roadmap');
    return;
  }

  // Ask Chatbot shortcut from Roadmap
  if (btn.dataset.askChatbot) {
    const q = btn.dataset.askChatbot;
    navigate('student/chatbot');
    setTimeout(() => sendChatQuestion(q, buildContext()), 120);
    return;
  }

  // Suggested prompt chip in Chatbot
  if (btn.dataset.askPrompt) {
    sendChatQuestion(btn.dataset.askPrompt, ctx);
    return;
  }

  // Profile Framework Tab & Select Skill
  if (btn.dataset.profileFw) {
    uiState.profileFramework = btn.dataset.profileFw;
    uiState.selectedSkillId = null;
    render();
    return;
  }
  if (btn.dataset.selectSkill) {
    uiState.selectedSkillId = btn.dataset.selectSkill;
    render();
    return;
  }

  // Transcript History Select & Row Delete
  if (btn.dataset.selectHistory) {
    store.selectHistoryTranscript(user.id, btn.dataset.selectHistory);
    resetStudentDraft(store.getCurrentUser());
    showToast('Đã chuyển sang bản ghi bảng điểm đã chọn!', 'info');
    render();
    return;
  }
  if (btn.dataset.deleteTrRow !== undefined) {
    if (!uiState.transcriptDraft) resetStudentDraft(user);
    uiState.transcriptDraft.splice(Number(btn.dataset.deleteTrRow), 1);
    uiState.transcriptDirty = true;
    render();
    return;
  }

  // Expert actions
  if (btn.dataset.expertCourse) {
    uiState.expCourseFilter = btn.dataset.expertCourse;
    uiState.expStatusFilter = 'ALL';
    uiState.expCloIndex = 0;
    navigate('expert/clo');
    return;
  }
  if (btn.dataset.expStep !== undefined) {
    uiState.expCloIndex = Number(btn.dataset.expStep);
    render();
    return;
  }
  if (btn.hasAttribute('data-reset-exp-filter')) {
    uiState.expCourseFilter = 'ALL';
    uiState.expCloSearch = '';
    uiState.expStatusFilter = 'ALL';
    uiState.expLowConfOnly = false;
    uiState.expCloIndex = 0;
    render();
    return;
  }
  if (btn.dataset.cloApprove) {
    store.updateCloMapping(btn.dataset.cloApprove, { status: 'approved' });
    showToast('Đã chấp nhận ánh xạ CLO → Kỹ năng! Hồ sơ năng lực sinh viên đã tự động cập nhật.', 'success');
    return;
  }
  if (btn.dataset.cloReject) {
    store.updateCloMapping(btn.dataset.cloReject, { status: 'rejected' });
    showToast('Đã từ chối ánh xạ CLO sai ngữ cảnh.', 'warning');
    return;
  }
  if (btn.dataset.cloEdit) {
    openEditCloMappingModal(btn.dataset.cloEdit, state);
    return;
  }
  if (btn.dataset.jdApprove) {
    store.updateJdMapping(btn.dataset.jdApprove, { status: 'approved' });
    showToast('Đã chấp nhận cặp ánh xạ JD → Kỹ năng!', 'success');
    return;
  }
  if (btn.dataset.jdReject) {
    store.updateJdMapping(btn.dataset.jdReject, { status: 'rejected' });
    showToast('Đã loại bỏ cặp JD ghép nhiễu khỏi kho dữ liệu chuẩn!', 'warning');
    return;
  }
  if (btn.dataset.eqRejectSrc && btn.dataset.eqRejectTgt) {
    store.updateSkillEquivalence(btn.dataset.eqRejectSrc, btn.dataset.eqRejectTgt, { status: 'rejected' });
    uiState.jobExplanations = {};
    showToast('Đã loại bỏ cặp tương đương — hệ thống ngừng sử dụng ngay khi tính điểm!', 'warning');
    return;
  }
  if (btn.dataset.eqRestoreSrc && btn.dataset.eqRestoreTgt) {
    store.updateSkillEquivalence(btn.dataset.eqRestoreSrc, btn.dataset.eqRestoreTgt, { status: 'approved' });
    uiState.jobExplanations = {};
    showToast('Đã khôi phục cặp kỹ năng tương đương!', 'success');
    return;
  }
  if (btn.dataset.deleteResource) {
    store.deleteResource(btn.dataset.deleteResource);
    showToast('Đã xóa tài nguyên học tập.', 'info');
    return;
  }

  // Student Star Rating Picker & Admin Feedback Moderation
  if (btn.dataset.fbStar) {
    const chosen = Math.max(1, Math.min(5, Number(btn.dataset.fbStar) || 5));
    uiState.studentFbRating = chosen;
    const ratingInput = document.getElementById('stu-fb-rating-input');
    const ratingLabel = document.getElementById('stu-fb-rating-label');
    const labels = {
      5: 'Rất hài lòng — Chính xác và hữu ích',
      4: 'Hài lòng — Khá sát với năng lực thực tế',
      3: 'Bình thường — Cần cải thiện thêm chi tiết',
      2: 'Chưa hài lòng — Kết quả còn chưa sát',
      1: 'Không hài lòng — Cần điều chỉnh nhiều'
    };
    if (ratingInput) ratingInput.value = String(chosen);
    if (ratingLabel) {
      ratingLabel.innerHTML = `<strong style="color:var(--amber);letter-spacing:1px;">${'★'.repeat(chosen)}${'☆'.repeat(5 - chosen)}</strong> · ${labels[chosen]}`;
    }
    document.querySelectorAll('[data-fb-star]').forEach(el => {
      const isSelected = Number(el.dataset.fbStar) === chosen;
      el.classList.toggle('btn-crimson', isSelected);
      el.setAttribute('aria-pressed', String(isSelected));
    });
    return;
  }
  if (btn.dataset.fbToggleStatus) {
    const nextStatus = btn.dataset.nextStatus || 'reviewed';
    store.updateFeedbackStatus(btn.dataset.fbToggleStatus, nextStatus);
    showToast(
      nextStatus === 'reviewed'
        ? 'Đã ghi nhận phản hồi và chuyển sang mục Đã ghi nhận.'
        : 'Đã chuyển phản hồi về mục Chưa ghi nhận.',
      'success'
    );
    return;
  }
  if (btn.dataset.adminFbtab) {
    uiState.adminFbTab = btn.dataset.adminFbtab === 'reviewed' ? 'reviewed' : 'pending';
    render();
    return;
  }
  if (btn.dataset.expFbtab) {
    uiState.expFbTab = btn.dataset.expFbtab === 'reviewed' ? 'reviewed' : 'pending';
    render();
    return;
  }
  if (btn.dataset.deleteFeedback) {
    store.deleteFeedback(btn.dataset.deleteFeedback);
    showToast('Đã xóa phản hồi khỏi danh sách.', 'info');
    return;
  }

  // Admin Data Tab & User Management (Toggle / Change Password / Delete)
  if (btn.dataset.adminDatatab) {
    uiState.adminDataTab = btn.dataset.adminDatatab;
    render();
    return;
  }
  if (btn.dataset.viewImportedCourse) {
    uiState.adminDataMajorFilter = 'ALL';
    uiState.adminCourseSearch = btn.dataset.viewImportedCourse;
    uiState.adminDataTab = 'courses';
    render();
    return;
  }
  if (btn.dataset.deleteCloHistory) {
    store.deleteCloImportHistoryItem(btn.dataset.deleteCloHistory);
    showToast('Đã xóa dòng nhật ký khỏi lịch sử nhập CLO.', 'info');
    return;
  }
  if (btn.dataset.toggleUser) {
    store.toggleUserStatus(btn.dataset.toggleUser);
    showToast('Đã cập nhật trạng thái tài khoản!', 'success');
    return;
  }
  if (btn.dataset.changePw) {
    openChangePasswordModal(btn.dataset.changePw, state);
    return;
  }
  if (btn.dataset.deleteUser) {
    openDeleteUserModal(btn.dataset.deleteUser, state);
    return;
  }
  if (btn.dataset.inspectRoleMapping) {
    const roleObj = state.jobRoles.find(r => r.id === btn.dataset.inspectRoleMapping);
    if (roleObj) {
      const evaluations = mapJdAgainstStudentProfiles(roleObj, state, computeCompetencyProfile, computeJobRecommendations);
      uiState.lastJdMappingReport = {
        role: roleObj,
        method: 'Đối chiếu trực tiếp Hồ sơ Sinh viên từ CSDL',
        extractedReqs: [],
        evaluations
      };
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    return;
  }

  // Named Actions
  const action = btn.dataset.action;
  if (!action) return;

  if (action === 'toggle-sidebar') {
    uiState.sidebarOpen = !uiState.sidebarOpen;
    render();
    return;
  }

  if (action === 'close-sidebar') {
    if (uiState.sidebarOpen) {
      uiState.sidebarOpen = false;
      render();
    }
    return;
  }

  if (action === 'toggle-theme') {
    uiState.theme = uiState.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', uiState.theme);
    try { localStorage.setItem('vlu_theme', uiState.theme); } catch {}
    render();
    return;
  }

  if (action === 'logout') {
    const lastEmail = user?.email || '';
    store.logout();
    uiState.authTab = 'login';
    uiState.authEmailDraft = lastEmail;
    uiState.transcriptDraft = null;
    uiState.pdfExtractMeta = null;
    uiState.jobExplanations = {};
    navigate('login');
    showToast('Đã đăng xuất khỏi hệ thống.', 'info');
  } else if (action === 'add-transcript-row') {
    if (!uiState.transcriptDraft) resetStudentDraft(user);
    const taken = new Set(uiState.transcriptDraft.map(r => r.code.toUpperCase()));
    const nextCourse =
      state.courses.find(c => (!user.majorId || c.majorId === user.majorId) && !taken.has(c.code.toUpperCase())) ||
      state.courses.find(c => !taken.has(c.code.toUpperCase())) ||
      state.courses[0];
    uiState.transcriptDraft.push({
      code: nextCourse.code,
      name: nextCourse.name,
      credits: nextCourse.credits,
      grade: 8.0,
      needsReview: false
    });
    uiState.transcriptDirty = true;
    render();
  } else if (action === 'confirm-transcript') {
    if (!uiState.transcriptDraft) resetStudentDraft(user);
    if (!uiState.transcriptDraft || uiState.transcriptDraft.length === 0) {
      showToast('Bạn chưa tải file Bảng điểm PDF! Vui lòng tải file .pdf trước khi xác nhận phân tích.', 'warning');
      return;
    }
    const wasPreviouslyConfirmed = store.hasConfirmedTranscript(user);
    const cleanRows = uiState.transcriptDraft.map(r => {
      const hasNumericGrade = r.grade !== null && r.grade !== undefined && String(r.grade).trim() !== '';
      const cleanCredits = r.credits === 0 ? 0 : (Number(r.credits) || 3);
      return {
        code: String(r.code || '').trim().toUpperCase(),
        name: String(r.name || ''),
        credits: cleanCredits,
        grade: hasNumericGrade ? Math.max(0, Math.min(10, Number(r.grade) || 0)) : null,
        rowStatus: hasNumericGrade
          ? (cleanCredits === 0 ? 'zero_credit' : 'graded')
          : (r.rowStatus || 'in_progress')
      };
    });

    // Tính ngay nghề phù hợp nhất theo đúng chuyên ngành & bộ kỹ năng đa ngành của hệ thống
    const activeCloMappings = (state.cloMappings || []).filter(m => m.status !== 'deprecated');
    const freshComp = computeCompetencyProfile(cleanRows, state.courses, activeCloMappings, state.config, state.skills, user.majorId);
    applyEquivalences(freshComp.profileMap, state.skillEquivalences || [], state.jobRoles);
    const freshRecs = computeJobRecommendations(freshComp.profileMap, state.jobRoles, state.config, state.skills, user.majorId);
    const sameMajorRecs = freshRecs.filter(r => r.isSameMajor);
    const topRec = sameMajorRecs[0] || freshRecs[0];

    const newTr = {
      id: 'TR_' + Date.now(),
      fileName: uiState.transcriptDraftName || 'BangDiem_VLU.pdf',
      uploadedAt: new Date().toLocaleString('vi-VN'),
      confirmed: true,
      method: uiState.pdfExtractMeta?.method || 'PDF Verified',
      rows: cleanRows
    };
    const wasDirty = uiState.transcriptDirty;
    uiState.transcriptDirty = false;
    uiState.transcriptDraft = cleanRows;
    uiState.jobExplanations = {};

    if (!user.targetRoleId && topRec) {
      store.setTargetRole(user.id, topRec.role.id);
    }
    store.saveStudentTranscript(user.id, newTr, wasDirty, topRec?.role.shortTitle || null);

    showToast('Đã xác nhận bảng điểm PDF & hoàn tất phân tích năng lực, lý do phù hợp / không phù hợp!', 'success');
    if (!wasPreviouslyConfirmed) {
      navigate('student/overview');
    }
  } else if (action === 'explain-job') {
    const roleId = btn.dataset.roleId;
    const rec = ctx.jobRecs.find(r => r.role.id === roleId);
    if (!rec) return;
    uiState.loadingJobExp = roleId;
    render();
    const exp = await generateJobExplanation(rec, ctx.competency.profileMap, ctx.registry, state.config);
    uiState.loadingJobExp = null;
    uiState.jobExplanations[roleId] = exp;
    render();
  } else if (action === 'clear-chat') {
    store.clearChatHistory(user.id);
    showToast('Đã xóa lịch sử hội thoại.', 'info');
  } else if (action === 'print-portfolio') {
    window.print();
  } else if (action === 'export-analytics-csv') {
    const headers = ['MaKyNang', 'KhungChuan', 'TenKyNang', 'TyLeJD_PhanTram', 'SoHocPhanVLU', 'CacHocPhanDaoTao'];
    const rows = ctx.analytics.skillCoverageRows.map(r => [
      r.skill.id,
      r.skill.framework,
      r.skill.nameVi,
      `${r.jdPct}%`,
      r.courseCount,
      r.courseCodes.join(' | ') || 'Chưa có'
    ]);
    downloadCSV('VLU_ThongKe_CTDT_ThiTruong_2026.csv', headers, rows);
    showToast('Đã xuất báo cáo thống kê CTĐT so với thị trường (CSV)!', 'success');
  } else if (action === 'export-db-json') {
    const json = JSON.stringify(state, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `VLU_CareerAI_Database_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Đã xuất bản sao lưu toàn bộ CSDL hệ thống (.json)!', 'success');
  } else if (action === 'reset-demo-data') {
    store.resetAll();
    showToast('Đã khôi phục toàn bộ dữ liệu mẫu ban đầu!', 'success');
    navigate('login');
  } else if (action === 'test-ai-connection') {
    if (user?.role !== 'admin') {
      showToast('Chỉ Quản trị viên (Admin) mới có quyền kiểm tra và kết nối Google Gemini API!', 'error');
      return;
    }
    const cfgForm = document.getElementById('admin-config-form');
    let candidateConfig = { ...state.config };
    if (cfgForm) {
      const fd = new FormData(cfgForm);
      candidateConfig = {
        ...candidateConfig,
        aiProvider: String(fd.get('aiProvider') || 'gemini') === 'local' ? 'local' : 'gemini',
        geminiApiKey: String(fd.get('geminiApiKey') || '').trim(),
        geminiModel: String(fd.get('geminiModel') || 'gemini-3.8-flash').replace(/^models\//i, '').trim()
      };
    }
    store.updateConfig(candidateConfig);
    uiState.aiTesting = true;
    uiState.aiTestResult = null;
    render();
    const res = await testAIConnection(candidateConfig);
    uiState.aiTesting = false;
    uiState.aiTestResult = res;
    if (res.ok) {
      if (res.resolvedGeminiModel && res.resolvedGeminiModel !== candidateConfig.geminiModel) {
        store.updateConfig({ geminiModel: res.resolvedGeminiModel });
      }
      showToast(`Kết nối & lưu thành công: ${res.provider} (${res.latencyMs}ms)!`, 'success');
    } else {
      showToast(res.error, 'error');
    }
    render();
  } else if (action === 'refresh-e5-health') {
    const h = await refreshE5Status(true);
    if (h?.ok) {
      showToast(`Service e5 đang chạy (${h.chunks || 0} mảnh đã index).`, 'success');
    } else {
      showToast('Service e5 hiện chưa bật (web đang dùng BM25 dự phòng).', 'warning');
    }
  } else if (action === 'reindex-e5') {
    if (user?.role !== 'admin') {
      showToast('Chỉ Quản trị viên (Admin) mới có quyền index lại kho RAG!', 'error');
      return;
    }
    uiState.e5Reindexing = true;
    uiState.e5ReindexResult = null;
    render();
    const res = await e5Reindex();
    uiState.e5Reindexing = false;
    uiState.e5ReindexResult = res;
    const h = await getE5Health(true);
    uiState.e5Health = h;
    render();
    if (res.ok) {
      const total = res.chunks?.total ?? res.chunks_total ?? h?.chunks ?? 0;
      showToast(`Đã index lại kho RAG thành công (${total} mảnh)!`, 'success');
    } else {
      showToast(res.error || 'Không thể index lại kho RAG.', 'error');
    }
  } else if (action === 'rebuild-equivalences') {
    if (user?.role !== 'admin') {
      showToast('Chỉ Quản trị viên (Admin) mới có quyền cập nhật bảng kỹ năng tương đương!', 'error');
      return;
    }
    uiState.e5RebuildingEq = true;
    uiState.e5RebuildEqResult = null;
    render();
    const res = await e5RebuildEquivalences(true);
    uiState.e5RebuildingEq = false;
    if (res.ok && Array.isArray(res.equivalences)) {
      const saved = store.replaceSkillEquivalences(res.equivalences);
      uiState.jobExplanations = {};
      uiState.e5RebuildEqResult = { ok: true, count: saved.count, stats: res.stats || {} };
      showToast(`Đã cập nhật bảng tương đương (${saved.count} cặp; giữ nguyên ${saved.preservedRejected} cặp chuyên gia đã loại)!`, 'success');
    } else {
      // Nếu e5 tắt hoặc lỗi -> giữ nguyên bảng cũ, báo lỗi rõ ràng
      uiState.e5RebuildEqResult = { ok: false, error: res.error || 'Service e5 đang tắt — đã giữ nguyên bảng cũ.' };
      showToast(uiState.e5RebuildEqResult.error, 'error');
    }
    render();
  } else if (action === 'close-jd-report') {
    uiState.lastJdMappingReport = null;
    render();
  } else if (action === 'close-student-jd-match') {
    uiState.studentCustomJdResult = null;
    render();
  } else if (action === 'open-student-jd-matcher') {
    openStudentJdMatcherModal(ctx);
  } else if (action === 'open-add-major-modal') {
    if (user?.role !== 'admin') { showToast('Chỉ Quản trị viên mới có quyền thêm Khoa / Ngành.', 'error'); return; }
    openAddMajorModal();
  } else if (action === 'open-import-clo-pdf-modal') {
    if (user?.role !== 'admin') { showToast('Chỉ Quản trị viên mới có quyền nhập CLO từ PDF.', 'error'); return; }
    openImportCloPdfModal(state);
  } else if (action === 'clear-clo-history') {
    if (user?.role !== 'admin') { showToast('Chỉ Quản trị viên mới có quyền xóa nhật ký nhập CLO.', 'error'); return; }
    store.clearCloImportHistory();
    showToast('Đã xóa toàn bộ nhật ký lịch sử nhập CLO (các học phần & CLO trong CSDL vẫn được giữ nguyên).', 'info');
  } else if (action === 'open-feedback-modal') {
    openFeedbackModal(user, btn.dataset.target);
  } else if (action === 'open-add-clo-mapping') {
    if (user?.role !== 'expert') { showToast('Chỉ Giảng viên chuyên môn mới có quyền thẩm định CLO.', 'error'); return; }
    openAddCloMappingModal(btn.dataset.cloId, state);
  } else if (action === 'ai-suggest-unmapped-clos') {
    if (user?.role !== 'expert') { showToast('Chỉ Giảng viên chuyên môn mới có quyền chạy đề xuất CLO.', 'error'); return; }
    if (uiState.expAiSuggesting) return;
    const scope = getExpertScope(user, state);
    if (scope.courses.length === 0) {
      showToast(`Ngành ${scope.majorName} hiện chưa có học phần/CLO nào để AI đề xuất.`, 'warning');
      return;
    }
    uiState.expAiSuggesting = true;
    uiState.expAiSuggestProgress = 'Đang kiểm tra service e5...';
    render();
    const res = await suggestMappingsForUnmappedClos({
      courses: scope.courses,
      cloMappings: scope.cloMappings,
      config: state.config,
      onProgress: (msg) => {
        uiState.expAiSuggestProgress = msg;
        const lbl = document.getElementById('exp-ai-suggest-btn-label');
        if (lbl) lbl.textContent = msg;
      }
    });
    uiState.expAiSuggesting = false;
    uiState.expAiSuggestProgress = '';
    if (!res.ok) {
      showToast(res.error || 'Không thể chạy đề xuất ánh xạ CLO.', 'error');
      render();
      return;
    }
    if (res.unmappedCount === 0) {
      showToast('Tất cả các CLO hiện đều đã có ánh xạ kỹ năng.', 'info');
      render();
      return;
    }
    const added = store.addCloMappingsBatch(res.mappings);
    if (added > 0) {
      uiState.expStatusFilter = 'pending';
      uiState.expCloIndex = 0;
      const modeDesc = res.geminiUsedCount > 0 && res.e5OnlyCount > 0
        ? `e5+gemini (${res.geminiUsedCount} CLO) & e5 (${res.e5OnlyCount} CLO)`
        : (res.geminiUsedCount > 0 ? 'e5+gemini' : 'e5');
      showToast(`Đã tạo ${added} ánh xạ chờ duyệt cho ${res.mappedCloCount}/${res.unmappedCount} CLO bằng ${modeDesc}!`, 'success');
    } else {
      showToast(`Không có ứng viên nào đạt ngưỡng cosine ≥ ${state.config.e5Threshold} cho ${res.unmappedCount} CLO chưa có ánh xạ.`, 'warning');
    }
    render();
  } else if (action === 'open-add-resource-modal') {
    if (user?.role !== 'expert') { showToast('Chỉ Giảng viên chuyên môn mới có quyền quản lý tài nguyên lộ trình.', 'error'); return; }
    openAddResourceModal(user, state);
  } else if (action === 'open-add-course-modal') {
    if (user?.role !== 'admin') { showToast('Chỉ Quản trị viên mới có quyền nạp Đề cương học phần.', 'error'); return; }
    openAddCourseModal(state);
  } else if (action === 'open-add-jd-modal') {
    if (user?.role !== 'admin') { showToast('Chỉ Quản trị viên mới có quyền nạp kho JD hệ thống.', 'error'); return; }
    openAddJdModal(state);
  } else if (action === 'open-add-user-modal') {
    if (user?.role !== 'admin') { showToast('Chỉ Quản trị viên mới có quyền tạo tài khoản mới.', 'error'); return; }
    openAddUserModal(state);
  }
});

// === MODALS ===
function openEditCloMappingModal(mappingId, state) {
  const m = state.cloMappings.find(x => x.id === mappingId);
  if (!m) return;
  const allSkills = state.skills || [];
  const root = openModal(
    'Chỉnh sửa ánh xạ CLO → Kỹ năng',
    `
      <form id="modal-edit-clo" class="stack-sm">
        <div class="field">
          <label>Kỹ năng chuẩn đích (Đa ngành ESCO / O*NET)</label>
          <select class="select" name="skillId">
            ${allSkills.map(s => `<option value="${s.id}" ${s.id === m.skillId ? 'selected' : ''}>[${s.framework}] ${escapeHtml(s.nameVi)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>Mức độ rèn luyện của CLO (1 = Nhận biết · 2 = Vận dụng · 3 = Thành thạo)</label>
          <select class="select" name="level">
            <option value="1" ${m.level === 1 ? 'selected' : ''}>Mức 1 / 3 (Nhận biết)</option>
            <option value="2" ${m.level === 2 ? 'selected' : ''}>Mức 2 / 3 (Vận dụng)</option>
            <option value="3" ${m.level === 3 ? 'selected' : ''}>Mức 3 / 3 (Thành thạo)</option>
          </select>
        </div>
        <div class="field">
          <label>Ghi chú / Lý do chuyên gia</label>
          <textarea class="textarea" name="reason" rows="3">${escapeHtml(m.reason)}</textarea>
        </div>
        <button type="submit" class="btn btn-emerald">Lưu hiệu chỉnh & Chấp nhận</button>
      </form>
    `
  );
  root.querySelector('#modal-edit-clo').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    store.updateCloMapping(mappingId, {
      skillId: fd.get('skillId'),
      level: Number(fd.get('level')),
      reason: fd.get('reason'),
      status: 'approved'
    });
    closeModal();
    showToast('Đã hiệu chỉnh và duyệt ánh xạ CLO!', 'success');
  });
}

function openAddCloMappingModal(cloId, state) {
  const allSkills = state.skills || [];
  const root = openModal(
    `Thêm kỹ năng cho ${escapeHtml(cloId)}`,
    `
      <form id="modal-add-clo-map" class="stack-sm">
        <div class="field">
          <label>Chọn kỹ năng chuẩn đa ngành</label>
          <select class="select" name="skillId">
            ${allSkills.map(s => `<option value="${s.id}">[${s.framework}] ${escapeHtml(s.nameVi)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>Mức độ rèn luyện (1–3)</label>
          <select class="select" name="level">
            <option value="2">Mức 2 / 3 (Vận dụng)</option>
            <option value="3">Mức 3 / 3 (Thành thạo)</option>
            <option value="1">Mức 1 / 3 (Nhận biết)</option>
          </select>
        </div>
        <div class="field">
          <label>Lý do bổ sung</label>
          <textarea class="textarea" name="reason" rows="2" placeholder="Ví dụ: Học phần có bài tập thực hành rèn kỹ năng này..."></textarea>
        </div>
        <button type="submit" class="btn btn-crimson">Thêm & Duyệt ngay</button>
      </form>
    `
  );
  root.querySelector('#modal-add-clo-map').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    store.addCloMapping(cloId, fd.get('skillId'), fd.get('level'), fd.get('reason'));
    closeModal();
    showToast('Đã bổ sung ánh xạ kỹ năng mới cho CLO!', 'success');
  });
}

function openAddResourceModal(user, state) {
  const allSkills = state.skills || [];
  const root = openModal(
    'Thêm tài nguyên học tập cho Lộ trình đa ngành',
    `
      <form id="modal-add-res" class="stack-sm">
        <div class="field">
          <label>Kỹ năng chuẩn đích</label>
          <select class="select" name="skillId">
            ${allSkills.map(s => `<option value="${s.id}">[${s.framework}] ${escapeHtml(s.nameVi)}</option>`).join('')}
          </select>
        </div>
        <div class="field"><label>Tên khóa học / Tài liệu</label><input class="input" name="title" required placeholder="Ví dụ: Thực hành nghiệp vụ chuyên ngành" /></div>
        <div class="grid-2">
          <div class="field"><label>Loại tài nguyên</label><input class="input" name="type" value="Khóa học thực hành" /></div>
          <div class="field"><label>Thời lượng dự kiến</label><input class="input" name="duration" value="4 tuần" /></div>
        </div>
        <div class="field"><label>Đơn vị cung cấp</label><input class="input" name="provider" value="Trường Đại học Văn Lang / Coursera" /></div>
        <div class="field"><label>Học phần tự chọn VLU tương ứng</label><input class="input" name="vluElective" placeholder="Mã HP · Tên học phần tự chọn" /></div>
        <div class="field"><label>Đường dẫn tài liệu (URL)</label><input class="input" name="url" type="url" value="https://www.coursera.org/" required /></div>
        <button type="submit" class="btn btn-crimson">Lưu & Duyệt tài nguyên</button>
      </form>
    `
  );
  root.querySelector('#modal-add-res').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    store.addResource({
      majorId: user?.majorId || 'cntt_httt',
      skillId: fd.get('skillId'),
      title: fd.get('title'),
      type: fd.get('type'),
      duration: fd.get('duration'),
      provider: fd.get('provider'),
      vluElective: fd.get('vluElective'),
      url: fd.get('url'),
      approvedBy: user.name
    });
    closeModal();
    showToast('Đã thêm tài nguyên mới vào hệ thống Lộ trình!', 'success');
  });
}

function openFeedbackModal(user, target) {
  const root = openModal(
    'Gửi phản hồi về kết quả gợi ý AI',
    `
      <form id="modal-fb" class="stack-sm">
        <div class="field"><label>Nội dung đánh giá</label><input class="input" name="target" value="${escapeHtml(target)}" readonly /></div>
        <div class="field">
          <label>Mức độ hài lòng (1–5 sao)</label>
          <select class="select" name="rating">
            <option value="5">★★★★★ (5/5 — Rất chính xác và hữu ích)</option>
            <option value="4">★★★★☆ (4/5 — Khá sát năng lực)</option>
            <option value="3">★★★☆☆ (3/5 — Bình thường)</option>
            <option value="2">★★☆☆☆ (2/5 — Cần cải thiện)</option>
            <option value="1">★☆☆☆☆ (1/5 — Chưa hài lòng)</option>
          </select>
        </div>
        <div class="field"><label>Nhận xét chi tiết</label><textarea class="textarea" name="comment" rows="3" required placeholder="Chia sẻ cảm nhận về điểm phù hợp, trích dẫn CLO hoặc lộ trình..."></textarea></div>
        <button type="submit" class="btn btn-crimson">Gửi phản hồi cho Giảng viên &amp; Quản trị viên</button>
      </form>
    `
  );
  root.querySelector('#modal-fb').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    store.addFeedback(user.id, fd.get('target'), fd.get('rating'), fd.get('comment'));
    closeModal();
    showToast('Cảm ơn bạn! Phản hồi đã được gửi tới Giảng viên và Quản trị viên.', 'success');
  });
}

function openAddMajorModal() {
  const root = openModal(
    'Thêm Khối ngành / Ngành đào tạo mới vào Hệ thống',
    `
      <form id="modal-add-major" class="stack-sm">
        <div class="grid-2">
          <div class="field">
            <label>Khối ngành *</label>
            <input class="input" name="block" required placeholder="VD: Khối ngành Công nghệ - Kỹ thuật" list="vlu-blocks-datalist" />
            <datalist id="vlu-blocks-datalist">
              <option value="Khối ngành Nghệ thuật"></option>
              <option value="Khối ngành Thiết kế"></option>
              <option value="Khối ngành Xã hội Nhân văn - Ngôn ngữ"></option>
              <option value="Khối ngành Truyền thông"></option>
              <option value="Khối ngành Kinh doanh - Quản lý"></option>
              <option value="Khối ngành Công nghệ - Kỹ thuật"></option>
              <option value="Khối ngành Kiến trúc"></option>
              <option value="Khối ngành Khoa học Sức khỏe"></option>
              <option value="Khối ngành Du lịch"></option>
            </datalist>
          </div>
          <div class="field">
            <label>Mã ngành (7 chữ số) *</label>
            <input class="input mono" name="majorCode" required placeholder="VD: 7480201" />
          </div>
        </div>
        <div class="field">
          <label>Tên Ngành đào tạo *</label>
          <input class="input" name="name" required placeholder="VD: Công nghệ Thông tin / Dược học / Luật Kinh tế" />
        </div>
        <div class="field">
          <label>Tên Khoa quản lý *</label>
          <input class="input" name="faculty" required placeholder="VD: Khoa Công nghệ Thông tin / Khoa Dược / Khoa Luật" />
        </div>
        <div class="grid-2">
          <div class="field">
            <label>Tên hiển thị ngắn</label>
            <input class="input" name="shortName" placeholder="VD: Luật Kinh tế" />
          </div>
          <div class="field">
            <label>Tiền tố Mã học phần</label>
            <input class="input mono" name="codePrefix" value="71VL" placeholder="71LA" />
          </div>
        </div>
        <button type="submit" class="btn btn-crimson">+ Tạo Ngành đào tạo mới</button>
      </form>
    `
  );
  root.querySelector('#modal-add-major').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const res = store.addMajor({
      block: fd.get('block'),
      majorCode: fd.get('majorCode'),
      faculty: fd.get('faculty'),
      name: fd.get('name'),
      shortName: fd.get('shortName'),
      codePrefix: fd.get('codePrefix')
    });
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    closeModal();
    uiState.adminDataTab = 'majors';
    render();
    showToast(`Đã tạo thành công ngành ${res.major.majorCode ? res.major.majorCode + ' · ' : ''}"${res.major.name}"!`, 'success');
  });
}

function openAddCourseModal(state) {
  const majors = state.majors || [];
  const root = openModal(
    'Nạp Đề cương Học phần Đa ngành (AI Tự động ánh xạ kỹ năng)',
    `
      <form id="modal-add-course" class="stack-sm">
        <div class="field">
          <label>Phạm vi áp dụng (Toàn trường hoặc Khoa / Ngành cụ thể) *</label>
          <select class="select" name="majorId">
            <option value="ALL">Toàn trường — Môn bắt buộc chung (Thể chất, Anh văn, Đại cương)</option>
            ${renderMajorOptgroups(majors, 'cntt_httt')}
          </select>
        </div>
        <div class="grid-2">
          <div class="field"><label>Mã học phần VLU *</label><input class="input mono" name="code" placeholder="71MKTG40803" required /></div>
          <div class="field"><label>Số tín chỉ</label><input class="input" name="credits" type="number" value="3" min="1" max="6" /></div>
        </div>
        <div class="field"><label>Tên học phần *</label><input class="input" name="name" placeholder="Ví dụ: Quản trị Thương hiệu Số / Luật Thương mại..." required /></div>
        <div class="field">
          <label>Nội dung Chuẩn đầu ra (CLO1) — AI tự ánh xạ hoặc mở rộng kỹ năng cho ngành *</label>
          <textarea class="textarea" name="cloText" rows="3" required placeholder="Mô tả năng lực sinh viên đạt được sau khi hoàn thành học phần này..."></textarea>
        </div>
        <div class="field">
          <label>Mức nhận thức Bloom</label>
          <select class="select" name="bloom">
            <option value="Vận dụng">Vận dụng</option>
            <option value="Phân tích">Phân tích</option>
            <option value="Sáng tạo">Sáng tạo</option>
            <option value="Đánh giá">Đánh giá</option>
            <option value="Hiểu">Hiểu</option>
          </select>
        </div>
        <button type="submit" class="btn btn-crimson">Nạp đề cương & Chạy AI ánh xạ kỹ năng</button>
      </form>
    `
  );
  root.querySelector('#modal-add-course').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const majorId = fd.get('majorId');
    const code = String(fd.get('code')).trim().toUpperCase();
    const courseName = String(fd.get('name') || '').trim();
    const cloText = String(fd.get('cloText')).trim();

    // Sàng lọc ngay trước khi gọi AI: chặn tuyệt đối trùng mã học phần đã có trong CSDL
    const duplicateInDb = (store.state.courses || []).find(
      c => String(c.code || '').trim().toUpperCase() === code
    );
    if (duplicateInDb) {
      showToast(`Mã học phần ${code} đã tồn tại.`, 'error');
      return;
    }

    const submitBtn = e.target.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = '⏳ AI đang phân tích CLO & ánh xạ kỹ năng...';

    const cloId = `${code}.CLO1`;

    let proposedMappings = [];
    let newlyCreatedSkills = [];
    let usedMethod = '';

    // Ưu tiên gọi trực tiếp service E5 (/suggest_clo_skills) nếu đang chạy để lấy điểm cosine thực
    const e5Hits = await e5SuggestCloSkills(cloText, courseName, 6, majorId);
    const threshold = Number(state.config?.e5Threshold ?? 0.72);
    const validE5 = Array.isArray(e5Hits)
      ? e5Hits.filter(h => Number(h.score) >= threshold).slice(0, 3)
      : [];

    if (validE5.length > 0) {
      usedMethod = 'e5';
      proposedMappings = validE5.map((h, i) => ({
        id: `ME5_${String(Date.now()).slice(-5)}_${i}`,
        cloId,
        skillId: h.skill_id,
        level: Number(h.score) >= 0.88 ? 3 : 2,
        confidence: +Number(h.score).toFixed(4),
        model: 'e5',
        status: 'pending',
        reason: `Vector ngữ nghĩa E5 đối chiếu CLO học phần "${courseName}" sang kỹ năng "${h.name_vi || h.skill_id}" (cosine = ${Number(h.score).toFixed(3)}).`
      }));
    } else {
      const aiRes = await extractSkillsFromJdAI({
        jdText: `${courseName}. ${cloText}`,
        jobTitle: courseName,
        majorId,
        existingSkills: state.skills || [],
        config: state.config
      });
      usedMethod = aiRes.method;
      newlyCreatedSkills = aiRes.newlyCreatedSkills || [];
      proposedMappings = (aiRes.extractedReqs || []).slice(0, 3).map((rq, i) => ({
        id: `M_${String(Date.now()).slice(-5)}_${i}`,
        cloId,
        skillId: rq.skillId,
        level: Math.round(rq.requiredLevel),
        confidence: rq.confidence,
        model: aiRes.method,
        status: 'pending',
        reason: `AI đối chiếu chuẩn đầu ra học phần "${courseName}" sang kỹ năng "${rq.skill?.nameVi || rq.skillId}".`
      }));
    }

    const addRes = store.addCourseWithClos(
      {
        code,
        majorId,
        name: courseName,
        credits: Number(fd.get('credits')) || 3,
        group: majorId === 'ALL' ? 'Bắt buộc toàn trường' : 'Chuyên ngành',
        clos: [{ id: cloId, bloom: fd.get('bloom'), text: cloText }]
      },
      proposedMappings,
      newlyCreatedSkills,
      { method: usedMethod ? `Nhập tay + AI (${usedMethod})` : 'Nhập tay' }
    );
    if (!addRes?.ok) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Nạp đề cương & Chạy AI ánh xạ kỹ năng';
      showToast(addRes?.error || `Mã học phần ${code} đã tồn tại.`, 'error');
      return;
    }
    closeModal();
    uiState.adminDataMajorFilter = 'ALL';
    uiState.adminCloHistorySearch = '';
    uiState.adminDataTab = 'clo_history';
    navigate('admin/data');
    showToast(`Đã nạp học phần ${code} và sinh ${proposedMappings.length} ánh xạ kỹ năng (${usedMethod || 'AI'})!`, 'success');
  });
}

function openImportCloPdfModal(state) {
  const majors = state.majors || [];

  const draft = {
    majorId: 'AUTO',
    userSelectedMajor: false,
    loading: false,
    progress: '',
    error: '',
    methods: [],
    courses: [], // [{ code, name, credits, group, majorId, majorDetection, isExisting, existingCloCount, sourceFile, clos: [{ id, bloom, text }] }]
    autoMapAI: true,
    saving: false
  };

  const root = openModal(
    'Nhập Chuẩn đầu ra Học phần (CLO) từ PDF / Word',
    `<div id="clo-pdf-modal-content"></div>`,
    '',
    'modal-lg'
  );
  if (!root) return;

  const container = root.querySelector('#clo-pdf-modal-content');

  const getMajorLabel = (mId) => {
    if (mId === 'AUTO') return '';
    if (mId === 'ALL') return 'Toàn trường (Môn bắt buộc chung)';
    const m = majors.find(x => x.id === mId);
    return m ? `${m.majorCode ? m.majorCode + ' · ' : ''}${m.name}` : mId;
  };

  const renderMajorDetectionCallout = (course, ci) => {
    const det = course.majorDetection;
    const isLockedMode = draft.userSelectedMajor && draft.majorId !== 'AUTO';

    // Trường hợp 1: Tự nhận diện được Ngành (hoặc Toàn trường)
    if (det && det.majorId) {
      const overridden = course.majorId && course.majorId !== det.majorId;
      const facText = det.faculty || '';
      const deptText = det.department ? ` · Bộ môn: ${det.department}` : '';
      const majorDisplay = det.majorId === 'ALL'
        ? 'Toàn trường (Bắt buộc chung)'
        : `${det.majorCode ? det.majorCode + ' · ' : ''}${det.majorName}`;
      const quickIds = det.extraMajorIds?.length ? [det.majorId, ...det.extraMajorIds] : [];

      return `
        <div class="inset-panel ${overridden ? '' : 'inset-panel-blue'}" style="padding:9px 12px;margin-bottom:10px;">
          <div class="flex-center flex-wrap" style="gap:6px;">
            <span class="badge ${det.confidence === 'high' ? 'badge-emerald' : 'badge-blue'}">
              ${det.confidence === 'high' ? 'Tự nhận diện Khoa & Ngành' : 'Gợi ý Khoa & Ngành'}
            </span>
            ${facText ? `<span class="text-xs font-bold" style="color:var(--heading);">${escapeHtml(facText)}</span>` : ''}
            <span class="text-xs font-bold text-blue">→ ${escapeHtml(majorDisplay)}</span>
            ${deptText ? `<span class="text-xs text-muted">${escapeHtml(deptText)}</span>` : ''}
          </div>
          ${det.source ? `
            <div class="text-xs text-muted mt-1">
              Căn cứ: ${escapeHtml(det.source)}${overridden ? ` · <strong style="color:var(--heading);">Đang áp dụng: ${escapeHtml(getMajorLabel(course.majorId))}</strong>` : (isLockedMode ? ' (đang ưu tiên ngành cố định phía trên)' : '')}
            </div>
          ` : ''}
          ${quickIds.length > 1 ? `
            <div class="flex-center flex-wrap mt-2" style="gap:6px;">
              <span class="text-xs text-muted">Đề cương ghi nhiều ngành, chọn nhanh:</span>
              ${quickIds.map(mId => {
                const mObj = majors.find(x => x.id === mId);
                if (!mObj) return '';
                const active = course.majorId === mId;
                return `<button type="button" class="btn btn-xs ${active ? 'btn-crimson' : ''}" data-cp-quick-major="${ci}:${escapeHtml(mId)}" ${draft.saving ? 'disabled' : ''}>${escapeHtml(mObj.name)}</button>`;
              }).join('')}
            </div>
          ` : ''}
        </div>
      `;
    }

    // Trường hợp 2: Chỉ nhận diện được Khoa (Khoa có nhiều ngành) nhưng file không ghi tên ngành cụ thể
    if (det && det.confidence === 'faculty_only' && det.faculty) {
      const candidates = (det.facultyMajorCandidates || [])
        .map(id => majors.find(m => m.id === id))
        .filter(Boolean);
      return `
        <div class="inset-panel" style="padding:9px 12px;margin-bottom:10px;background:var(--amber-soft);border-color:var(--amber-border);">
          <div class="flex-center flex-wrap" style="gap:6px;">
            <span class="badge badge-amber">Đã nhận diện Khoa</span>
            <span class="text-xs font-bold" style="color:var(--heading);">${escapeHtml(det.faculty)}</span>
            ${det.department ? `<span class="text-xs text-muted">· Bộ môn: ${escapeHtml(det.department)}</span>` : ''}
          </div>
          <div class="text-xs text-secondary mt-1">
            Đề cương chưa ghi rõ tên ngành ở mục 1.7b — hãy chọn nhanh 1 ngành thuộc ${escapeHtml(det.faculty)}:
          </div>
          ${candidates.length > 0 ? `
            <div class="flex-center flex-wrap mt-2" style="gap:6px;">
              ${candidates.map(mObj => {
                const active = course.majorId === mObj.id;
                return `<button type="button" class="btn btn-xs ${active ? 'btn-crimson' : ''}" data-cp-quick-major="${ci}:${escapeHtml(mObj.id)}" ${draft.saving ? 'disabled' : ''}>${escapeHtml(mObj.name)}</button>`;
              }).join('')}
            </div>
          ` : ''}
        </div>
      `;
    }

    // Trường hợp 3: Không tìm thấy Khoa/Ngành trong tệp và chưa chọn ngành
    if (!course.majorId) {
      return `
        <div class="inset-panel" style="padding:8px 12px;margin-bottom:10px;background:var(--amber-soft);border-color:var(--amber-border);">
          <div class="text-xs text-amber font-bold">Chưa tìm thấy thông tin Khoa / Ngành trong tệp đề cương — vui lòng chọn Ngành đào tạo bên dưới trước khi lưu.</div>
        </div>
      `;
    }
    return '';
  };

  const getExistingCourseByCode = (rawCode) => {
    const code = String(rawCode || '').trim().toUpperCase();
    if (!code) return null;
    return (store.state.courses || []).find(
      c => String(c.code || '').trim().toUpperCase() === code
    ) || null;
  };

  const getCourseCodeConflict = (rawCode, currentIdx = -1) => {
    const code = String(rawCode || '').trim().toUpperCase();
    if (!code) return null;
    const existing = getExistingCourseByCode(code);
    if (existing) {
      return {
        type: 'db',
        code,
        existing,
        message: `Mã học phần ${code} đã tồn tại.`
      };
    }
    const dupIdx = draft.courses.findIndex(
      (c, idx) => idx !== currentIdx && String(c.code || '').trim().toUpperCase() === code
    );
    if (dupIdx !== -1) {
      return {
        type: 'draft',
        code,
        message: `Mã học phần ${code} bị trùng trong danh sách.`
      };
    }
    return null;
  };

  const syncDomEditsToDraft = () => {
    container.querySelectorAll('[data-cp-course-field]').forEach(el => {
      const ci = Number(el.dataset.cpCidx);
      const field = el.dataset.cpCourseField;
      if (!draft.courses[ci]) return;
      if (field === 'credits') {
        draft.courses[ci].credits = Math.max(0, Math.min(12, Number(el.value) || 0));
      } else if (field === 'code') {
        const oldCode = draft.courses[ci].code;
        const nextCode = String(el.value || '').trim().toUpperCase();
        draft.courses[ci].code = nextCode;
        if (nextCode && oldCode && nextCode !== oldCode) {
          draft.courses[ci].clos.forEach((cl, idx) => {
            const suffix = cl.id.includes('.CLO') ? cl.id.slice(cl.id.indexOf('.CLO')) : `.CLO${idx + 1}`;
            cl.id = `${nextCode}${suffix}`;
          });
        }
        draft.courses[ci].isExisting = Boolean(getExistingCourseByCode(nextCode));
      } else {
        draft.courses[ci][field] = el.value;
      }
    });
    container.querySelectorAll('[data-cp-clo-field]').forEach(el => {
      const ci = Number(el.dataset.cpCidx);
      const li = Number(el.dataset.cpLidx);
      const field = el.dataset.cpCloField;
      if (draft.courses[ci]?.clos?.[li]) {
        draft.courses[ci].clos[li][field] = el.value;
      }
    });
    const majorSel = container.querySelector('#cp-major-select');
    if (majorSel) draft.majorId = majorSel.value;
    const autoMapCb = container.querySelector('#cp-auto-map-ai');
    if (autoMapCb) draft.autoMapAI = autoMapCb.checked;
  };

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter(Boolean);
    if (files.length === 0) return;
    syncDomEditsToDraft();

    draft.loading = true;
    draft.error = '';
    draft.progress = `Đang chuẩn bị đọc ${files.length} tệp đề cương...`;
    renderModalBody();

    const errors = [];
    const blockedDuplicates = [];
    let addedCourseCount = 0;
    const isAutoMode = draft.majorId === 'AUTO' || !draft.userSelectedMajor;
    const majorName = isAutoMode ? '' : getMajorLabel(draft.majorId);

    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const res = await extractCoursesAndClosFromPdf(f, {
        defaultMajorId: isAutoMode ? 'AUTO' : draft.majorId,
        majorName,
        majors,
        preferDetectedMajor: isAutoMode,
        existingCourses: store.state.courses,
        config: store.state.config,
        onProgress: (msg) => {
          draft.progress = files.length > 1 ? `[Tệp ${i + 1}/${files.length}] ${msg}` : msg;
          const pEl = container.querySelector('#cp-live-progress');
          if (pEl) pEl.textContent = draft.progress;
        }
      });

      if (!res.ok) {
        errors.push(res.error);
        continue;
      }

      let fileAcceptedAny = false;
      for (const course of res.courses) {
        const cleanCode = String(course.code || '').trim().toUpperCase();
        // 1. Sàng lọc trùng mã HP đã có sẵn trong CSDL -> CHẶN NGAY, không cho nạp lặp
        const existingInDb = getExistingCourseByCode(cleanCode);
        if (existingInDb) {
          blockedDuplicates.push(`Mã học phần ${cleanCode} đã tồn tại.`);
          continue;
        }
        // 2. Sàng lọc trùng mã HP trong cùng đợt kéo thả -> CHỈ GIỮ 1 BẢN DUY NHẤT
        const dupInDraft = draft.courses.some(
          c => String(c.code || '').trim().toUpperCase() === cleanCode
        );
        if (dupInDraft) {
          blockedDuplicates.push(`Mã học phần ${cleanCode} bị trùng.`);
          continue;
        }

        const chosenMajorId = isAutoMode
          ? (course.majorId || '')
          : draft.majorId;
        draft.courses.push({ ...course, code: cleanCode, isExisting: false, majorId: chosenMajorId });
        addedCourseCount++;
        fileAcceptedAny = true;
      }

      if (fileAcceptedAny && res.method && !draft.methods.includes(res.method)) {
        draft.methods.push(res.method);
      }
    }

    draft.loading = false;
    draft.progress = '';
    const allNotices = [...blockedDuplicates, ...errors];
    if (allNotices.length > 0) {
      draft.error = allNotices.join(' ');
    }
    renderModalBody();
    if (addedCourseCount > 0) {
      const totalClos = draft.courses.reduce((s, c) => s + c.clos.length, 0);
      const detectedCount = draft.courses.filter(c => c.majorDetection?.majorId).length;
      const detectMsg = detectedCount > 0 ? ` · Tự nhận diện Khoa/Ngành cho ${detectedCount}/${draft.courses.length} HP` : '';
      const skipMsg = blockedDuplicates.length > 0 ? ` (đã chặn ${blockedDuplicates.length} mã HP trùng)` : '';
      showToast(`Đã trích xuất ${addedCourseCount} học phần mới (${totalClos} CLO)${detectMsg}${skipMsg}!`, 'success');
    } else if (blockedDuplicates.length > 0) {
      showToast(blockedDuplicates[0], 'error');
    } else if (errors.length > 0) {
      showToast(errors[0], 'error');
    }
  };

  const renderModalBody = () => {
    const totalClos = draft.courses.reduce((s, c) => s + c.clos.length, 0);
    const conflictMap = draft.courses.map((c, ci) => getCourseCodeConflict(c.code, ci));
    const hasAnyConflict = conflictMap.some(Boolean);

    container.innerHTML = `
      <div class="stack-md">
        <div class="grid-2" style="gap:12px;align-items:end;">
          <div class="field" style="margin:0;">
            <label for="cp-major-select">Chế độ gán Khoa &amp; Ngành đào tạo</label>
            <select id="cp-major-select" class="select select-sm" ${draft.loading || draft.saving ? 'disabled' : ''}>
              <option value="AUTO" ${draft.majorId === 'AUTO' ? 'selected' : ''}>Tự động nhận diện Khoa &amp; Ngành từ nội dung đề cương (Khuyên dùng)</option>
              <option value="ALL" ${draft.majorId === 'ALL' ? 'selected' : ''}>Cố định: Toàn trường — Môn bắt buộc chung (Thể chất, Anh văn, Đại cương)</option>
              ${renderMajorOptgroups(majors, draft.majorId)}
            </select>
          </div>
          <div class="flex-between" style="gap:8px;justify-content:flex-end;">
            <button type="button" class="btn btn-sm" id="btn-download-sample-clo-pdf" ${draft.loading || draft.saving ? 'disabled' : ''}>
              ${svgIcon('download', 14)}
              <span>Tải PDF CLO mẫu</span>
            </button>
          </div>
        </div>

        <div id="cp-dropzone" class="dropzone" style="padding:20px 16px;">
          <div class="dropzone-icon" style="width:42px;height:42px;margin-bottom:8px;">${svgIcon(draft.loading ? 'refresh' : 'upload', 20)}</div>
          <div class="font-bold text-sm" style="color:var(--heading);">
            ${draft.loading ? 'Đang trích xuất Khoa/Ngành, Học phần &amp; CLO...' : 'Kéo thả 1 hoặc nhiều file PDF / Word (.docx, .doc) Đề cương CLO vào đây'}
          </div>
          ${draft.loading ? `
            <div id="cp-live-progress" class="text-xs font-bold text-blue mt-1 mb-2">${escapeHtml(draft.progress)}</div>
          ` : `
            <div class="text-xs text-muted mt-1 mb-2">Hỗ trợ Word (.docx, .doc), PDF văn bản và PDF scan ảnh · Tự động nhận diện Khoa/Ngành (mục 1.7), Mã HP, Tên HP, Tín chỉ, tất cả CLO và mức Bloom</div>
          `}
          <input id="cp-file-input" type="file" accept=".pdf,.docx,.doc,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword" multiple style="display:none;" />
          <button type="button" class="btn btn-crimson btn-sm" id="btn-choose-clo-pdf" ${draft.loading || draft.saving ? 'disabled' : ''}>
            ${draft.loading ? 'Đang xử lý tệp...' : (draft.courses.length > 0 ? 'Chọn thêm file PDF / Word khác' : 'Chọn file PDF / Word từ máy tính')}
          </button>
        </div>

        ${draft.error ? `
          <div class="inset-panel inset-panel-crimson text-xs text-crimson font-bold">${escapeHtml(draft.error)}</div>
        ` : ''}

        ${draft.courses.length > 0 ? `
          <div class="flex-between flex-wrap" style="gap:8px;">
            <div class="flex-center flex-wrap" style="gap:6px;">
              <span class="badge badge-emerald tabular-nums">${draft.courses.length} học phần · ${totalClos} CLO</span>
              ${draft.methods.length ? `<span class="badge badge-blue">${escapeHtml(draft.methods.join(' · '))}</span>` : ''}
            </div>
            <button type="button" class="btn btn-xs btn-ghost text-crimson" id="btn-clear-clo-draft" ${draft.saving ? 'disabled' : ''}>
              ${svgIcon('trash', 12)} Xóa nháp
            </button>
          </div>

          <div class="stack-md" style="max-height:380px;overflow-y:auto;padding-right:4px;">
            ${draft.courses.map((course, ci) => {
              const conflict = conflictMap[ci];
              return `
              <div class="inset-panel" style="padding:14px;${conflict ? 'border-color:var(--vlu-red-border);' : ''}">
                <div class="flex-between flex-wrap mb-2" style="gap:8px;">
                  <div class="flex-center flex-wrap" style="gap:6px;">
                    <span class="badge ${conflict ? 'badge-crimson' : 'badge-emerald'}">
                      ${conflict ? 'Trùng mã HP — Không thể lưu' : 'Học phần mới (Duy nhất)'}
                    </span>
                    ${course.sourceFile ? `<span class="text-xs text-muted mono">${escapeHtml(course.sourceFile)}</span>` : ''}
                  </div>
                  <button type="button" class="btn btn-xs btn-danger-outline" data-cp-remove-course="${ci}" ${draft.saving ? 'disabled' : ''}>
                    ${svgIcon('x', 12)} Bỏ HP này
                  </button>
                </div>

                ${conflict ? `
                  <div class="inset-panel inset-panel-crimson text-xs text-crimson font-bold mb-2" style="padding:8px 12px;">
                    ${escapeHtml(conflict.message)}
                  </div>
                ` : ''}

                ${renderMajorDetectionCallout(course, ci)}

                <div class="clo-pdf-course-grid">
                  <div class="field" style="margin:0;">
                    <label style="font-size:11px;">Mã HP *</label>
                    <input class="input input-sm mono" data-cp-course-field="code" data-cp-cidx="${ci}" value="${escapeHtml(course.code)}" ${draft.saving ? 'disabled' : ''} />
                  </div>
                  <div class="field" style="margin:0;">
                    <label style="font-size:11px;">Tên học phần *</label>
                    <input class="input input-sm" data-cp-course-field="name" data-cp-cidx="${ci}" value="${escapeHtml(course.name)}" ${draft.saving ? 'disabled' : ''} />
                  </div>
                  <div class="field" style="margin:0;">
                    <label style="font-size:11px;">Tín chỉ</label>
                    <input class="input input-sm tabular-nums" type="number" min="0" max="12" data-cp-course-field="credits" data-cp-cidx="${ci}" value="${course.credits}" ${draft.saving ? 'disabled' : ''} />
                  </div>
                  <div class="field" style="margin:0;">
                    <label style="font-size:11px;">Nhóm học phần</label>
                    <input class="input input-sm" data-cp-course-field="group" data-cp-cidx="${ci}" value="${escapeHtml(course.group || '')}" ${draft.saving ? 'disabled' : ''} />
                  </div>
                </div>

                <div class="field" style="margin:0 0 10px;">
                  <label style="font-size:11px;">Ngành đào tạo của học phần này *</label>
                  <select class="select select-sm" data-cp-course-field="majorId" data-cp-cidx="${ci}" ${draft.saving ? 'disabled' : ''}>
                    ${!course.majorId ? '<option value="" selected disabled>— Chưa tự nhận diện được, vui lòng chọn Ngành đào tạo —</option>' : ''}
                    <option value="ALL" ${course.majorId === 'ALL' ? 'selected' : ''}>Toàn trường — Môn bắt buộc chung (Thể chất, Anh văn, Đại cương)</option>
                    ${renderMajorOptgroups(majors, course.majorId || '')}
                  </select>
                </div>

                <div class="table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th style="width:142px;">Mã CLO</th>
                        <th style="width:128px;">Mức Bloom</th>
                        <th>Nội dung Chuẩn đầu ra (CLO)</th>
                        <th style="width:40px;"></th>
                      </tr>
                    </thead>
                    <tbody>
                      ${course.clos.map((cl, li) => `
                        <tr>
                          <td>
                            <input class="input input-sm mono" data-cp-clo-field="id" data-cp-cidx="${ci}" data-cp-lidx="${li}" value="${escapeHtml(cl.id)}" ${draft.saving ? 'disabled' : ''} />
                          </td>
                          <td>
                            <select class="select select-sm" data-cp-clo-field="bloom" data-cp-cidx="${ci}" data-cp-lidx="${li}" ${draft.saving ? 'disabled' : ''}>
                              ${VALID_BLOOM_LEVELS.map(lv => `<option value="${lv}" ${cl.bloom === lv ? 'selected' : ''}>${lv}</option>`).join('')}
                            </select>
                          </td>
                          <td>
                            <textarea class="textarea" rows="2" style="min-height:46px;font-size:12.5px;" data-cp-clo-field="text" data-cp-cidx="${ci}" data-cp-lidx="${li}" ${draft.saving ? 'disabled' : ''}>${escapeHtml(cl.text)}</textarea>
                          </td>
                          <td>
                            <button type="button" class="btn btn-xs btn-ghost" data-cp-remove-clo="${ci}:${li}" title="Xóa CLO" ${draft.saving ? 'disabled' : ''}>${svgIcon('x', 13)}</button>
                          </td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>

                <div class="mt-2">
                  <button type="button" class="btn btn-xs" data-cp-add-clo="${ci}" ${draft.saving ? 'disabled' : ''}>
                    ${svgIcon('plus', 12)} Thêm dòng CLO
                  </button>
                </div>
              </div>
            `;
            }).join('')}
          </div>

          <div class="inset-panel inset-panel-blue" style="padding:12px 14px;">
            <label for="cp-auto-map-ai" class="flex-center text-xs" style="cursor:pointer;font-weight:600;gap:8px;">
              <input id="cp-auto-map-ai" type="checkbox" ${draft.autoMapAI ? 'checked' : ''} ${draft.saving ? 'disabled' : ''} />
              <span>Tự động chạy AI (E5 + Google Gemini) đề xuất ánh xạ CLO → Kỹ năng chuẩn ngay sau khi lưu (đẩy vào hàng chờ Giảng viên duyệt)</span>
            </label>
            ${draft.saving && draft.progress ? `
              <div id="cp-save-progress" class="text-xs font-bold text-blue mt-2">${escapeHtml(draft.progress)}</div>
            ` : ''}
          </div>

          <div class="flex-between flex-wrap" style="gap:10px;padding-top:6px;">
            <span class="text-xs ${hasAnyConflict ? 'text-crimson font-bold' : 'text-muted'}">
              ${hasAnyConflict
                ? 'Đang có Mã HP trùng với CSDL hoặc trùng trong danh sách — hãy sửa Mã HP hoặc bấm "Bỏ HP này" để lưu.'
                : 'Lưu trực tiếp vào CSDL JSON, đồng bộ 9 tệp CSV & cập nhật chỉ mục E5.'}
            </span>
            <div class="toolbar">
              <button type="button" class="btn btn-sm" id="btn-cancel-clo-pdf" ${draft.saving ? 'disabled' : ''}>Hủy</button>
              <button type="button" class="btn btn-crimson" id="btn-save-clo-pdf" ${draft.saving || hasAnyConflict ? 'disabled' : ''}>
                ${svgIcon('check', 15)}
                <span>${draft.saving ? 'Đang lưu &amp; chạy AI ánh xạ...' : `Lưu ${draft.courses.length} học phần (${totalClos} CLO) vào CSDL`}</span>
              </button>
            </div>
          </div>
        ` : ''}
      </div>
    `;

    // Bind events inside modal
    const majorSel = container.querySelector('#cp-major-select');
    if (majorSel) {
      majorSel.addEventListener('change', () => {
        syncDomEditsToDraft();
        draft.majorId = majorSel.value;
        draft.userSelectedMajor = draft.majorId !== 'AUTO';
        if (draft.majorId === 'AUTO') {
          // Khôi phục lại ngành tự nhận diện của từng học phần nếu chuyển về chế độ AUTO
          draft.courses.forEach(c => {
            if (c.majorDetection?.majorId) c.majorId = c.majorDetection.majorId;
          });
        } else {
          draft.courses.forEach(c => {
            c.majorId = draft.majorId;
          });
        }
        if (draft.courses.length > 0) renderModalBody();
      });
    }

    // Nút chọn nhanh ngành (khi đề cương ghi nhiều ngành ở mục 1.7b hoặc chỉ nhận diện được Khoa)
    container.querySelectorAll('[data-cp-quick-major]').forEach(btn => {
      btn.addEventListener('click', () => {
        syncDomEditsToDraft();
        const [ciStr, mId] = btn.dataset.cpQuickMajor.split(':');
        const ci = Number(ciStr);
        if (draft.courses[ci] && mId) {
          draft.courses[ci].majorId = mId;
          renderModalBody();
        }
      });
    });

    // Cập nhật callout khi Admin chỉnh tay dropdown ngành riêng của từng học phần
    container.querySelectorAll('select[data-cp-course-field="majorId"]').forEach(sel => {
      sel.addEventListener('change', () => {
        syncDomEditsToDraft();
        renderModalBody();
      });
    });

    // Kiểm tra trùng mã HP ngay khi Admin sửa tay ô Mã HP
    container.querySelectorAll('input[data-cp-course-field="code"]').forEach(inp => {
      inp.addEventListener('change', () => {
        syncDomEditsToDraft();
        renderModalBody();
      });
    });

    const fileInput = container.querySelector('#cp-file-input');
    const chooseBtn = container.querySelector('#btn-choose-clo-pdf');
    const dropzone = container.querySelector('#cp-dropzone');
    if (chooseBtn && fileInput) {
      chooseBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        fileInput.click();
      });
      fileInput.addEventListener('change', (e) => {
        if (e.target.files?.length) {
          handleFiles(e.target.files);
          fileInput.value = '';
        }
      });
    }
    if (dropzone) {
      dropzone.style.cursor = 'pointer';
      dropzone.addEventListener('click', (e) => {
        if (draft.loading || draft.saving) return;
        if (e.target.closest('button') || e.target === fileInput) return;
        fileInput?.click();
      });
      dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('dragover'); });
      dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        if (e.dataTransfer?.files?.length) handleFiles(e.dataTransfer.files);
      });
    }

    const sampleBtn = container.querySelector('#btn-download-sample-clo-pdf');
    if (sampleBtn) {
      sampleBtn.addEventListener('click', () => {
        const { blob, fileName } = generateSampleCloPdf();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast(`Đã tải xuống tệp PDF mẫu "${fileName}". Hãy kéo thả tệp này vào khung để thử ngay!`, 'info');
      });
    }

    container.querySelector('#btn-clear-clo-draft')?.addEventListener('click', () => {
      draft.courses = [];
      draft.methods = [];
      draft.error = '';
      renderModalBody();
    });

    container.querySelector('#btn-cancel-clo-pdf')?.addEventListener('click', () => closeModal());

    container.querySelectorAll('[data-cp-remove-course]').forEach(b => {
      b.addEventListener('click', () => {
        syncDomEditsToDraft();
        draft.courses.splice(Number(b.dataset.cpRemoveCourse), 1);
        renderModalBody();
      });
    });

    container.querySelectorAll('[data-cp-remove-clo]').forEach(b => {
      b.addEventListener('click', () => {
        syncDomEditsToDraft();
        const [ci, li] = b.dataset.cpRemoveClo.split(':').map(Number);
        if (draft.courses[ci]?.clos) {
          draft.courses[ci].clos.splice(li, 1);
          if (draft.courses[ci].clos.length === 0) draft.courses.splice(ci, 1);
        }
        renderModalBody();
      });
    });

    container.querySelectorAll('[data-cp-add-clo]').forEach(b => {
      b.addEventListener('click', () => {
        syncDomEditsToDraft();
        const ci = Number(b.dataset.cpAddClo);
        const c = draft.courses[ci];
        if (c) {
          c.clos.push({
            id: `${c.code}.CLO${c.clos.length + 1}`,
            bloom: 'Vận dụng',
            text: ''
          });
        }
        renderModalBody();
      });
    });

    container.querySelector('#btn-save-clo-pdf')?.addEventListener('click', async () => {
      syncDomEditsToDraft();
      const validCourses = draft.courses
        .map(c => ({
          ...c,
          code: String(c.code || '').trim().toUpperCase(),
          name: String(c.name || '').trim(),
          majorId: (c.majorId && c.majorId !== 'AUTO') ? c.majorId : (draft.majorId !== 'AUTO' ? draft.majorId : ''),
          clos: (c.clos || []).filter(cl => String(cl.text || '').trim().length > 0)
        }))
        .filter(c => c.code && c.clos.length > 0);

      if (validCourses.length === 0) {
        showToast('Vui lòng điền đầy đủ Mã HP và ít nhất 1 nội dung CLO hợp lệ.', 'error');
        return;
      }

      const missingMajorCourse = validCourses.find(c => !c.majorId);
      if (missingMajorCourse) {
        showToast(`Vui lòng chọn Ngành đào tạo cho học phần ${missingMajorCourse.code} trước khi lưu.`, 'error');
        return;
      }

      const firstConflict = validCourses
        .map((c, idx) => getCourseCodeConflict(c.code, idx))
        .find(Boolean);
      if (firstConflict) {
        draft.error = firstConflict.message;
        renderModalBody();
        showToast(firstConflict.message, 'error');
        return;
      }

      draft.saving = true;
      draft.progress = 'Đang lưu Học phần & CLO vào CSDL...';
      renderModalBody();

      const saveRes = store.importCoursesAndClos(validCourses, {
        method: draft.methods.join(' · ') || 'Nhập từ PDF / Word'
      });
      if (!saveRes.ok) {
        draft.saving = false;
        draft.progress = '';
        draft.error = saveRes.error;
        renderModalBody();
        return;
      }

      let mappedAdded = 0;
      let mappingNote = '';
      if (draft.autoMapAI && saveRes.courses.length > 0) {
        draft.progress = 'Đang chạy AI (E5 + Gemini) đề xuất ánh xạ CLO → Kỹ năng chuẩn...';
        const sp = container.querySelector('#cp-save-progress');
        if (sp) sp.textContent = draft.progress;

        const mapRes = await suggestMappingsForUnmappedClos({
          courses: saveRes.courses,
          cloMappings: store.state.cloMappings,
          config: store.state.config,
          onProgress: (msg) => {
            draft.progress = msg;
            const el = container.querySelector('#cp-save-progress');
            if (el) el.textContent = msg;
          }
        });
        if (mapRes.ok && mapRes.mappings?.length > 0) {
          mappedAdded = store.addCloMappingsBatch(mapRes.mappings);
          store.updateCloImportHistoryMappings(saveRes.historyIds, mapRes.mappings);
          mappingNote = ` Đã tạo ${mappedAdded} đề xuất ánh xạ kỹ năng chờ Giảng viên duyệt.`;
        } else if (!mapRes.ok) {
          mappingNote = ' (Chưa tự ánh xạ do Service E5 đang tắt — Giảng viên có thể chạy đề xuất sau.)';
        }
      }

      closeModal();
      uiState.adminDataMajorFilter = 'ALL';
      uiState.adminCloHistorySearch = '';
      uiState.adminDataTab = 'clo_history';
      navigate('admin/data');
      showToast(
        `Đã nhập thành công ${saveRes.addedCourses} học phần mới (${saveRes.totalClos} CLO).${mappingNote}`,
        'success'
      );
    });
  };

  renderModalBody();
}

function openAddJdModal(state) {
  const majors = state.majors || [];
  const jobRoles = state.jobRoles || [];
  const root = openModal(
    'Nạp JD Tuyển dụng Đa ngành & AI Mapping Hồ sơ Sinh viên',
    `
      <form id="modal-add-jd" class="stack-sm">
        <p class="text-xs text-secondary" style="margin:0 0 4px;">
          Hỗ trợ nạp JD của <strong>mọi ngành nghề</strong>. AI tự động trích xuất kỹ năng yêu cầu từ JD và <strong>đối chiếu tức thì với toàn bộ hồ sơ năng lực sinh viên đã tải bảng điểm PDF</strong>.
        </p>

        <div class="grid-2">
          <div class="field" style="margin-bottom:6px;">
            <label>Thuộc Khối ngành &amp; Ngành đào tạo *</label>
            <select class="select select-sm" name="majorId" id="jd-modal-major">
              ${renderMajorOptgroups(majors, 'cntt_httt')}
            </select>
          </div>
          <div class="field" style="margin-bottom:6px;">
            <label>Gắn vào Vị trí nghề nghiệp *</label>
            <select class="select select-sm" name="roleId" id="jd-modal-role">
              <option value="__NEW__">+ Tạo vị trí nghề nghiệp mới từ JD này</option>
              ${jobRoles.map(r => `<option value="${r.id}">${escapeHtml(r.title)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="field" style="margin-bottom:6px;">
          <label>Tiêu đề tin tuyển dụng / Tên vị trí *</label>
          <input class="input input-sm" name="title" required placeholder="VD: Chuyên viên Digital Marketing / Kế toán tổng hợp / Dược sĩ lâm sàng..." />
        </div>

        <div class="grid-3" style="gap:8px;">
          <div class="field" style="margin-bottom:6px;">
            <label>Nguồn tuyển dụng</label>
            <select class="select select-sm" name="source">
              <option>VietnamWorks</option>
              <option>TopCV</option>
              <option>LinkedIn</option>
              <option>VietJobs</option>
              <option>TopDev</option>
              <option>Doanh nghiệp đối tác VLU</option>
            </select>
          </div>
          <div class="field" style="margin-bottom:6px;">
            <label>Mức lương</label>
            <input class="input input-sm" name="salary" value="12 – 22 triệu VNĐ" />
          </div>
          <div class="field" style="margin-bottom:6px;">
            <label>Doanh nghiệp</label>
            <input class="input input-sm" name="company" value="Doanh nghiệp Đối tác VLU" />
          </div>
        </div>

        <div class="field" style="margin-bottom:6px;">
          <label>Toàn văn Mô tả công việc &amp; Yêu cầu năng lực (JD) *</label>
          <textarea class="textarea" name="evidence" rows="5" required placeholder="Dán các yêu cầu chuyên môn, kỹ năng công cụ, ngoại ngữ của vị trí tuyển dụng vào đây..."></textarea>
        </div>

        <button type="submit" class="btn btn-crimson">Chạy AI Trích xuất &amp; Đối chiếu Hồ sơ Sinh viên →</button>
      </form>
    `
  );

  root.querySelector('#modal-add-jd').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = '⏳ AI đang trích xuất kỹ năng JD & quét đối chiếu hồ sơ sinh viên...';

    const fd = new FormData(e.target);
    const majorId = fd.get('majorId');
    const roleId = fd.get('roleId');
    const title = String(fd.get('title')).trim();
    const evidence = String(fd.get('evidence')).trim();

    const aiExtracted = await extractSkillsFromJdAI({
      jdText: evidence,
      jobTitle: title,
      majorId,
      existingSkills: state.skills || [],
      config: state.config
    });

    const jdObj = {
      id: `JD:VLU_${String(Date.now()).slice(-4)}`,
      source: fd.get('source'),
      title,
      company: fd.get('company'),
      level: 'Fresher / Junior',
      salary: fd.get('salary'),
      evidence
    };

    const updatedRole = store.ingestJdWithAIMapping({
      roleId,
      newRoleTitle: title,
      majorId,
      salaryRange: fd.get('salary'),
      jdObj,
      extractedReqs: aiExtracted.extractedReqs,
      newlyCreatedSkills: aiExtracted.newlyCreatedSkills,
      aiMethod: aiExtracted.method
    });

    const evaluations = mapJdAgainstStudentProfiles(
      updatedRole,
      store.state,
      computeCompetencyProfile,
      computeJobRecommendations
    );

    uiState.lastJdMappingReport = {
      role: updatedRole,
      method: aiExtracted.method,
      extractedReqs: aiExtracted.extractedReqs,
      evaluations
    };
    uiState.adminDataTab = 'jobs';

    closeModal();
    if (store.getCurrentUser()?.role === 'admin') {
      navigate('admin/data');
    } else {
      render();
    }
    showToast(`AI đã trích xuất ${aiExtracted.extractedReqs.length} kỹ năng từ JD & đối chiếu xong với ${evaluations.length} hồ sơ sinh viên!`, 'success');
  });
}

function openStudentJdMatcherModal(ctx) {
  const { user, state } = ctx;
  if (!store.hasConfirmedTranscript(user)) {
    showToast('Bạn cần tải lên và xác nhận Bảng điểm PDF trước khi đối chiếu với JD!', 'warning');
    navigate('student/transcript');
    return;
  }

  const root = openModal(
    'AI Đối chiếu Trực tiếp JD Việc làm với Hồ sơ của bạn',
    `
      <form id="modal-student-jd" class="stack-sm">
        <p class="text-xs text-secondary" style="margin:0 0 6px;">
          Dán bất kỳ tin tuyển dụng (JD) thực tế nào từ TopCV, VietnamWorks hoặc LinkedIn. AI sẽ bóc tách kỹ năng yêu cầu và đối chiếu 1–1 với <strong>Bảng điểm PDF</strong> của bạn.
        </p>
        <div class="field">
          <label>Tên vị trí ứng tuyển *</label>
          <input class="input input-sm" name="jobTitle" required placeholder="VD: Marketing Executive / Kế toán viên / Thiết kế đồ họa / Thực tập sinh Nhân sự..." />
        </div>
        <div class="field">
          <label>Nội dung Yêu cầu công việc (JD) *</label>
          <textarea class="textarea" name="jdText" rows="6" required placeholder="Dán mô tả công việc và yêu cầu kỹ năng ứng viên vào đây..."></textarea>
        </div>
        <button type="submit" class="btn btn-crimson">Phân tích JD &amp; Đối chiếu Hồ sơ của tôi →</button>
      </form>
    `
  );

  root.querySelector('#modal-student-jd').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = '⏳ AI đang trích xuất JD & đối chiếu bảng điểm của bạn...';

    const fd = new FormData(e.target);
    const jobTitle = String(fd.get('jobTitle')).trim();
    const jdText = String(fd.get('jdText')).trim();

    const aiRes = await extractSkillsFromJdAI({
      jdText,
      jobTitle,
      majorId: user.majorId || 'ALL',
      existingSkills: state.skills || [],
      config: state.config
    });

    const combinedSkills = [...(state.skills || []), ...(aiRes.newlyCreatedSkills || [])];
    const tempRole = {
      id: 'custom_jd_eval',
      majorId: user.majorId || 'ALL',
      title: jobTitle,
      shortTitle: jobTitle,
      jdCount: 1,
      sources: { custom: 1 },
      levelTags: ['Fresher'],
      salaryRange: 'Theo JD ứng tuyển',
      description: jdText,
      requiredSkills: aiRes.extractedReqs.map(r => ({
        skillId: r.skillId,
        requiredLevel: r.requiredLevel,
        prevalence: r.prevalence,
        essential: r.essential
      })),
      sampleJDs: [{ id: 'JD:CUSTOM', source: 'JD bạn vừa dán', title: jobTitle, company: 'Nhà tuyển dụng', level: 'Fresher', salary: 'Thỏa thuận', evidence: jdText }]
    };

    const tempState = { ...state, skills: combinedSkills };
    const [evalItem] = mapJdAgainstStudentProfiles(tempRole, tempState, computeCompetencyProfile, computeJobRecommendations, user.id);

    uiState.studentCustomJdResult = {
      jobTitle,
      method: aiRes.method,
      extractedReqs: aiRes.extractedReqs,
      evalItem
    };

    closeModal();
    navigate('student/jobs');
    showToast(`AI đã đối chiếu xong JD "${jobTitle}" — Độ phù hợp của bạn: ${evalItem.fitScore}%!`, 'success');
  });
}

function openAddUserModal(state) {
  const majors = state?.majors || [];
  const root = openModal(
    'Tạo tài khoản người dùng mới (Đa ngành)',
    `
      <form id="modal-add-user" class="stack-sm">
        <div class="grid-2">
          <div class="field"><label>Mã tài khoản</label><input class="input mono" name="id" placeholder="SV401" required /></div>
          <div class="field">
            <label>Vai trò</label>
            <select class="select" name="role">
              <option value="student">Sinh viên</option>
              <option value="expert">Giảng viên (Chuyên gia)</option>
              <option value="admin">Quản trị viên (Admin)</option>
            </select>
          </div>
        </div>
        <div class="field"><label>Họ và tên</label><input class="input" name="name" required placeholder="Nguyễn Văn A" /></div>
        <div class="field">
          <label>Thuộc Khối ngành &amp; Ngành đào tạo</label>
          <select class="select" name="majorId">
            ${renderMajorOptgroups(majors, 'cntt_httt')}
          </select>
        </div>
        <div class="grid-2">
          <div class="field"><label>Email đăng nhập</label><input class="input" type="email" name="email" required placeholder="sv401@vanlanguni.vn" /></div>
          <div class="field"><label>Mật khẩu</label><input class="input" type="password" name="password" value="123" minlength="3" required /></div>
        </div>
        <div class="field"><label>Lớp / Đơn vị</label><input class="input" name="className" value="K29VLU01" /></div>
        <button type="submit" class="btn btn-crimson">Tạo tài khoản</button>
      </form>
    `
  );
  root.querySelector('#modal-add-user').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const role = fd.get('role');
    const majorId = fd.get('majorId');
    const majorObj = majors.find(m => m.id === majorId);
    const res = store.addUser({
      id: String(fd.get('id')).trim().toUpperCase(),
      role,
      name: fd.get('name'),
      email: fd.get('email'),
      password: String(fd.get('password') || '123'),
      majorId: (role === 'student' || role === 'expert') ? majorId : undefined,
      majorCode: majorObj?.majorCode || '',
      block: majorObj?.block || '',
      className: fd.get('className'),
      title: role === 'expert' ? `Giảng viên Chủ nhiệm · Ngành ${majorObj?.name || ''}` : (role !== 'student' ? fd.get('className') : undefined),
      profileTag: role === 'student' ? 'Chưa nộp bảng điểm PDF' : undefined,
      targetRoleId: null,
      faculty: majorObj?.faculty || 'Trường Đại học Văn Lang',
      major: majorObj?.name || 'Đa ngành Văn Lang',
      mssv: '237480104' + String(Date.now()).slice(-4)
    });
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    closeModal();
    showToast(`Đã tạo tài khoản ${res.user.id} (${majorObj?.shortName || ''}) thành công!`, 'success');
  });
}

function openChangePasswordModal(userId, state) {
  const targetUser = state.users.find(u => u.id === userId);
  if (!targetUser) return;
  const root = openModal(
    `Đổi mật khẩu tài khoản ${escapeHtml(targetUser.id)}`,
    `
      <form id="modal-change-pw" class="stack-sm">
        <div class="inset-panel text-sm">
          <div><strong>${escapeHtml(targetUser.name)}</strong> (<span class="mono">${escapeHtml(targetUser.email)}</span>)</div>
          <div class="text-xs text-muted mt-1">Mật khẩu hiện tại: <code class="mono">${escapeHtml(targetUser.password)}</code></div>
        </div>
        <div class="field">
          <label>Mật khẩu mới (tối thiểu 3 ký tự)</label>
          <input class="input" type="text" name="newPassword" minlength="3" required placeholder="Nhập mật khẩu mới..." autocomplete="off" />
        </div>
        <div class="field">
          <label>Nhập lại mật khẩu mới</label>
          <input class="input" type="text" name="confirmPassword" minlength="3" required placeholder="Xác nhận mật khẩu mới..." autocomplete="off" />
        </div>
        <button type="submit" class="btn btn-crimson">Lưu mật khẩu mới</button>
      </form>
    `
  );
  root.querySelector('#modal-change-pw').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const pw = String(fd.get('newPassword') || '');
    const cf = String(fd.get('confirmPassword') || '');
    if (pw !== cf) {
      showToast('Mật khẩu nhập lại không khớp!', 'error');
      return;
    }
    const res = store.changeUserPassword(userId, pw);
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    closeModal();
    showToast(`Đã đổi mật khẩu cho tài khoản ${targetUser.id} (${targetUser.email})!`, 'success');
  });
}

function openDeleteUserModal(userId, state) {
  const targetUser = state.users.find(u => u.id === userId);
  if (!targetUser) return;
  const root = openModal(
    `Xác nhận xóa tài khoản ${escapeHtml(targetUser.id)}`,
    `
      <div class="stack-md">
        <div class="card card-crimson">
          <strong style="color:var(--vlu-red);">⚠ Hành động này sẽ xóa vĩnh viễn tài khoản khỏi hệ thống!</strong>
          <div class="text-sm mt-1">
            • Họ tên: <strong>${escapeHtml(targetUser.name)}</strong><br/>
            • Email: <span class="mono">${escapeHtml(targetUser.email)}</span><br/>
            • Dữ liệu liên quan (bảng điểm PDF, lịch sử chat RAG, tiến độ lộ trình) của tài khoản này cũng sẽ bị xóa.
          </div>
        </div>
        <div class="flex-between">
          <button type="button" class="btn" data-close-modal-btn>Hủy bỏ</button>
          <button type="button" class="btn btn-crimson" id="btn-confirm-delete-user">Xác nhận xóa vĩnh viễn</button>
        </div>
      </div>
    `
  );
  root.querySelector('[data-close-modal-btn]').addEventListener('click', () => closeModal());
  root.querySelector('#btn-confirm-delete-user').addEventListener('click', () => {
    const res = store.deleteUser(userId);
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    closeModal();
    showToast(`Đã xóa vĩnh viễn tài khoản ${targetUser.id} (${targetUser.name}) khỏi CSDL!`, 'warning');
  });
}

// Đóng Modal / Evidence Drawer bằng phím Escape để tối ưu trải nghiệm bàn phím
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const modalRoot = document.getElementById('modal-root');
  if (modalRoot && modalRoot.innerHTML.trim()) {
    modalRoot.innerHTML = '';
    return;
  }
  const drawerRoot = document.getElementById('drawer-root');
  if (drawerRoot && drawerRoot.innerHTML.trim()) {
    drawerRoot.innerHTML = '';
  }
});

// Khởi chạy ứng dụng & đăng ký lắng nghe store + đồng bộ file CSDL database/vlu_career_db.json + kiểm tra service E5
store.subscribe(() => render());
render();
store.syncFromServer();
refreshE5Status(false);
probeServerGeminiStatus(false).then((ok) => { if (ok) render(); });
