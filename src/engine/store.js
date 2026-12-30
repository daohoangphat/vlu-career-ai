// Quản lý trạng thái bền vững (LocalStorage Persistence) + Xác thực phân quyền 3 vai trò + Nhật ký kiểm duyệt & Xuất báo cáo CSV

import { COURSES, INITIAL_CLO_MAPPINGS } from '../data/curriculum.js';
import { JOB_ROLES, INITIAL_JD_MAPPINGS } from '../data/jobs.js';
import { INITIAL_RESOURCES } from '../data/resources.js';
import { INITIAL_USERS, buildMajorLecturers, buildMajorStudents } from '../data/users.js';
import { SKILLS } from '../data/skills.js';
import { INITIAL_MAJORS } from '../data/majors.js';
import {
  EXTRA_MAJOR_SKILLS,
  EXTRA_MAJOR_COURSES,
  EXTRA_CLO_MAPPINGS,
  EXTRA_JOB_ROLES,
  EXTRA_RESOURCES,
  EXTRA_DEMO_USERS,
  INITIAL_FEEDBACKS
} from '../data/multi_major_seed.js';
import { DEFAULT_CONFIG } from './scoring.js';
import { loadDatasetsFromCSV, serializeToCSV } from '../data/csv_loader.js';
import { normalizeStudentMemory, sanitizeMemoryText, isDuplicateMemoryNote } from './memory.js';

const STORAGE_KEY = 'vlu_career_ai_state_v1';
const SESSION_USER_KEY = 'vlu_career_ai_session_user_v1';

function readSessionUserId() {
  try {
    const val = localStorage.getItem(SESSION_USER_KEY);
    return val ? String(val) : null;
  } catch {
    return null;
  }
}

function writeSessionUserId(userId) {
  try {
    if (userId) localStorage.setItem(SESSION_USER_KEY, String(userId));
    else localStorage.removeItem(SESSION_USER_KEY);
  } catch {}
}

function dedupeCloImportHistory(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const key = String(item.courseCode || '').trim().toUpperCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out.slice(0, 200);
}

function formatVnDateTimeParts(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  const timeStr = `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  const dateStr = `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
  return {
    timeStr,
    dateStr,
    importedAt: `${timeStr} · ${dateStr}`,
    timestamp: date.getTime()
  };
}

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function buildDefaultSkills() {
  const base = clone(SKILLS).map(s => ({
    ...s,
    majorId: s.id.startsWith('ONET_') ? 'ALL' : 'cntt_httt'
  }));
  return [...base, ...clone(EXTRA_MAJOR_SKILLS)];
}

function mergeByKey(targetArr, additions, keyField) {
  const seen = new Set((targetArr || []).map(x => String(x[keyField]).toUpperCase()));
  const out = [...(targetArr || [])];
  for (const item of additions) {
    const k = String(item[keyField]).toUpperCase();
    if (!seen.has(k)) {
      seen.add(k);
      out.push(clone(item));
    }
  }
  return out;
}

function normalizeTextSimple(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const LEGACY_HTTT_CODE_MIGRATION = {
  '71ITSE30803': { code: '71ISBC30203', name: 'Phân tích và thiết kế hệ thống' },
  '71ISDT40903': { code: '71ISDT40403', name: 'Hoạch định nguồn lực doanh nghiệp' }
};

/**
 * Phân loại các học phần bắt buộc chung cho tất cả khối ngành VLU (Thể chất, Anh văn không chuyên, Lý luận chính trị, GDQP).
 * Không gắn vào riêng ngành CNTT / Hệ thống Thông tin.
 */
const EXACT_COURSE_MAJOR_MAP = {
  '71MKTG30103': 'vlu_7340115',
  '71MKTG40203': 'vlu_7340115',
  '71MKTG30503': 'vlu_7340115',
  '71ACCT30103': 'vlu_7340301',
  '71ACCT40303': 'vlu_7340301',
  '71HOSP30503': 'vlu_7810201',
  '71PRCO40103': 'vlu_7320108'
};

const RESOURCE_MAJOR_DEFAULTS = {
  RES_MKT01: 'vlu_7340115',
  RES_ACC01: 'vlu_7340301',
  RES_FIN01: 'tc_kt',
  RES_TOUR01: 'vlu_7320108',
  RES_DES01: 'tk_nt',
  RES_ENG01: 'ALL'
};

function normalizeCourseScope(course) {
  if (!course) return course;
  const rawCode = String(course.code || '').trim().toUpperCase();
  const migrated = LEGACY_HTTT_CODE_MIGRATION[rawCode];
  const baseCourse = migrated
    ? {
        ...course,
        code: migrated.code,
        name: migrated.name,
        clos: (course.clos || []).map(cl => ({
          ...cl,
          id: String(cl.id || '').toUpperCase().startsWith(rawCode + '.')
            ? migrated.code + String(cl.id).slice(rawCode.length)
            : cl.id
        }))
      }
    : course;

  const code = String(baseCourse.code || '').trim().toUpperCase();
  const normName = normalizeTextSimple(baseCourse.name || '');

  const isPeCourse =
    /^\d{2}PE[A-Z]{0,2}\d+/i.test(code) ||
    /\b(boi loi|giao duc the chat|the chat|futsal|bong chuyen|bong ro|cau long|co vua|vo thuat|aerobic)\b/.test(normName);

  if (isPeCourse) {
    return {
      ...baseCourse,
      majorId: 'ALL',
      group: 'Thể chất · Bắt buộc toàn trường (*)'
    };
  }

  const isGeneralEnglishCourse =
    /^\d{2}ENG\d+/i.test(code) ||
    /\b(anh van|kiem tra tieng anh dau khoa|tieng anh khong chuyen|tieng anh dai cuong)\b/.test(normName);

  if (isGeneralEnglishCourse) {
    return {
      ...baseCourse,
      majorId: 'ALL',
      group: 'Anh văn · Bắt buộc toàn trường'
    };
  }

  const isPoliticalOrDefenseCourse =
    /^\d{2}(POL[A-Z]?|NAD\d|LAWG|ENVH|SSK\d)\d+/i.test(code) ||
    /\b(triet hoc mac lenin|kinh te chinh tri mac lenin|chu nghia xa hoi khoa hoc|tu tuong ho chi minh|lich su dang|gdqp|quoc phong)\b/.test(normName);

  if (isPoliticalOrDefenseCourse) {
    return {
      ...baseCourse,
      majorId: 'ALL',
      group: /^\d{2}NAD/i.test(code) || /\b(gdqp|quoc phong)\b/.test(normName)
        ? 'Giáo dục QP-AN · Bắt buộc toàn trường (*)'
        : 'Lý luận chính trị · Bắt buộc toàn trường'
    };
  }

  if (EXACT_COURSE_MAJOR_MAP[code]) {
    return {
      ...baseCourse,
      majorId: EXACT_COURSE_MAJOR_MAP[code]
    };
  }

  return {
    majorId: baseCourse.majorId || 'cntt_httt',
    ...baseCourse
  };
}

export { normalizeCourseScope };

function ensureMultiMajorState(stateObj) {
  // Đồng bộ toàn bộ 64 ngành chính thức VLU (cập nhật đủ majorCode, block, faculty, url) và bảo toàn ngành tùy biến (maj_*)
  const officialIds = new Set(INITIAL_MAJORS.map(m => String(m.id).toUpperCase()));
  const existingCustom = (stateObj.majors || []).filter(m => {
    const k = String(m?.id || '').toUpperCase();
    return k && k !== 'NN_LUAT_KHAC' && !officialIds.has(k);
  });
  stateObj.majors = [...clone(INITIAL_MAJORS), ...existingCustom];

  // Chuẩn hóa mã học phần chuẩn HTTT (26 môn), tách môn chung toàn trường ('ALL') và loại trùng sau di chuyển mã cũ
  const normalizedCourses = [];
  const seenCourseCodes = new Set();
  for (const rawC of (stateObj.courses || [])) {
    const nc = normalizeCourseScope(rawC);
    const key = String(nc?.code || '').toUpperCase();
    if (!key || seenCourseCodes.has(key)) continue;
    seenCourseCodes.add(key);
    normalizedCourses.push(nc);
  }
  stateObj.courses = mergeByKey(normalizedCourses, COURSES, 'code');
  stateObj.courses = mergeByKey(stateObj.courses, EXTRA_MAJOR_COURSES, 'code').map(c => normalizeCourseScope(c));

  // Đồng bộ mã CLO của các ánh xạ cũ (71ITSE30803 -> 71ISBC30203, 71ISDT40903 -> 71ISDT40403)
  stateObj.cloMappings = (stateObj.cloMappings || []).map(m => {
    const cid = String(m?.cloId || '');
    for (const [oldCode, target] of Object.entries(LEGACY_HTTT_CODE_MIGRATION)) {
      if (cid.toUpperCase().startsWith(oldCode + '.')) {
        return { ...m, cloId: target.code + cid.slice(oldCode.length) };
      }
    }
    return m;
  });

  const seedSkills = buildDefaultSkills();
  // Nếu CSDL đã chuyển sang khung năng lực thật (có state.skillGroups), KHÔNG gộp 53 kỹ năng mã tự đặt vào skills nữa
  if (Array.isArray(stateObj.skillGroups) && stateObj.skillGroups.length > 0) {
    stateObj.skills = Array.isArray(stateObj.skills) ? stateObj.skills : [];
  } else {
    stateObj.skillGroups = Array.isArray(stateObj.skillGroups) ? stateObj.skillGroups : [];
    stateObj.skills = mergeByKey(stateObj.skills || [], seedSkills, 'id');
  }

  stateObj.cloMappings = mergeByKey(stateObj.cloMappings || [], EXTRA_CLO_MAPPINGS, 'id');

  stateObj.jobRoles = (stateObj.jobRoles || []).map(r => {
    if (r.id === 'digital_marketing') return { ...r, majorId: 'vlu_7340115' };
    return { majorId: r.majorId || 'cntt_httt', ...r };
  });
  stateObj.jobRoles = mergeByKey(stateObj.jobRoles, EXTRA_JOB_ROLES, 'id');
  stateObj.skillEquivalences = Array.isArray(stateObj.skillEquivalences) ? stateObj.skillEquivalences : [];

  stateObj.resources = mergeByKey(stateObj.resources || [], EXTRA_RESOURCES, 'id').map(rs => ({
    ...rs,
    majorId: rs.majorId || RESOURCE_MAJOR_DEFAULTS[rs.id] || 'cntt_httt'
  }));

  stateObj.users = (stateObj.users || []).map(u => {
    if (u.id === 'ADM01') {
      return {
        ...u,
        email: 'admin',
        password: '123'
      };
    }
    if (u.id === 'EXP01') {
      return {
        ...u,
        email: 'mi.ndq@vlu.edu.vn',
        password: '123',
        name: 'ThS. Nguyễn Đắc Quỳnh Mi',
        majorId: 'cntt_httt',
        major: 'Hệ thống Thông tin',
        majorCode: '7480104',
        block: 'Khối ngành Công nghệ - Kỹ thuật',
        faculty: 'Khoa Công nghệ - Kỹ thuật',
        title: 'Giảng viên Chủ nhiệm · Ngành Hệ thống Thông tin'
      };
    }
    if (u.id === 'SV201') {
      return { ...u, majorId: 'vlu_7340115', major: 'Marketing' };
    }
    if (u.role === 'student' && !u.majorId) {
      return { ...u, majorId: 'cntt_httt' };
    }
    if (u.role === 'expert' && !u.majorId) {
      return {
        ...u,
        majorId: 'cntt_httt',
        major: u.major || 'Hệ thống Thông tin',
        majorCode: u.majorCode || '7480104',
        block: u.block || 'Khối ngành Công nghệ - Kỹ thuật'
      };
    }
    return u;
  });
  stateObj.users = mergeByKey(stateObj.users, EXTRA_DEMO_USERS, 'id');
  // Bảo đảm mỗi ngành VLU (64 ngành) đều có 1 Giảng viên Chủ nhiệm riêng phụ trách CLO ngành đó
  const majorLecturers = buildMajorLecturers(stateObj.majors);
  const existingExpertMajors = new Set(
    stateObj.users.filter(u => u.role === 'expert' && u.majorId).map(u => String(u.majorId).toUpperCase())
  );
  const existingUserIds = new Set(stateObj.users.map(u => String(u.id).toUpperCase()));
  for (const lec of majorLecturers) {
    const mKey = String(lec.majorId).toUpperCase();
    const idKey = String(lec.id).toUpperCase();
    if (!existingExpertMajors.has(mKey) && !existingUserIds.has(idKey)) {
      stateObj.users.push(clone(lec));
      existingExpertMajors.add(mKey);
      existingUserIds.add(idKey);
    }
  }

  // Bảo đảm mỗi ngành VLU (64 ngành) đều có ít nhất 1 Sinh viên thuộc ngành đó
  const majorStudents = buildMajorStudents(stateObj.majors);
  const existingStudentMajors = new Set(
    stateObj.users.filter(u => u.role === 'student' && u.majorId).map(u => String(u.majorId).toUpperCase())
  );
  for (const stu of majorStudents) {
    const mKey = String(stu.majorId).toUpperCase();
    const idKey = String(stu.id).toUpperCase();
    if (!existingStudentMajors.has(mKey) && !existingUserIds.has(idKey)) {
      stateObj.users.push(clone(stu));
      existingStudentMajors.add(mKey);
      existingUserIds.add(idKey);
    }
  }

  if (!stateObj.studentMemory || typeof stateObj.studentMemory !== 'object') {
    stateObj.studentMemory = {};
  }
  stateObj.cloImportHistory = dedupeCloImportHistory(stateObj.cloImportHistory);

  // Tự động chuẩn hóa các mã kỹ năng cũ trong jdMappings & sửa chính tả/nhóm kỹ năng nếu còn lưu cache cũ
  const LEGACY_JDM_SKILL_MIGRATION = {
    ONET_2B1A: 'ESCO_b9f16465',
    ESCO_mob001: 'IS2020_MD_5',
    ESCO_da303: 'ESCO_348b74cd',
    ESCO_etl505: 'ESCO_9d0d89be',
    ESCO_qa001: 'ESCO_ce354460',
    ESCO_bpm01: 'ESCO_98301d4a',
    ESCO_24a9d801: 'ESCO_2b7a79e5'
  };
  if (Array.isArray(stateObj.jdMappings)) {
    stateObj.jdMappings = stateObj.jdMappings.map(m => (
      m && LEGACY_JDM_SKILL_MIGRATION[m.skillId]
        ? { ...m, skillId: LEGACY_JDM_SKILL_MIGRATION[m.skillId] }
        : m
    ));
  }
  if (Array.isArray(stateObj.skills)) {
    stateObj.skills = stateObj.skills.map(s => {
      if (!s) return s;
      const fixText = (t) => typeof t === 'string'
        ? t.replace(/danhportfolio/g, 'danh mục dự án (portfolio)').replace(/Hóa hình và truyền đạt yêu cầu/g, 'Chuẩn hóa và truyền đạt yêu cầu')
        : t;
      const next = {
        ...s,
        nameVi: fixText(s.nameVi),
        description: fixText(s.description)
      };
      if (next.id === 'ESCO_a8d07b5a' && next.groupId === 'ESCO_58e0c442') {
        next.groupId = 'ESCO_sql202';
        next.domain = 'data_db';
      }
      return next;
    });
  }

  return stateObj;
}

export function createInitialState() {
  return ensureMultiMajorState({
    currentUserId: null, // null -> màn hình đăng nhập
    majors: clone(INITIAL_MAJORS),
    skills: buildDefaultSkills(),
    skillGroups: [],
    skillEquivalences: [],
    users: clone(INITIAL_USERS),
    courses: clone(COURSES),
    cloMappings: clone(INITIAL_CLO_MAPPINGS),
    jobRoles: clone(JOB_ROLES),
    jdMappings: clone(INITIAL_JD_MAPPINGS),
    resources: clone(INITIAL_RESOURCES),
    config: clone(DEFAULT_CONFIG),
    roadmapProgress: {
      'SV101': { 'web_dev:ESCO_git001': 'in_progress' }
    },
    chatHistory: {}, // studentId -> [{ role: 'user'|'ai', text, provider, time }]
    studentMemory: {}, // studentId -> { preferences, notes, sessionCount, lastInteractionAt }
    cloImportHistory: [], // Lịch sử nhập Học phần & CLO của Quản trị viên (mới nhất lên đầu)
    feedbacks: clone(INITIAL_FEEDBACKS),
    lastUpdatedAt: new Date().toLocaleString('vi-VN')
  });
}

const RETIRED_GEMINI_MODELS = new Set([
  'gemini-1.5-flash',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-3.8-flash'
]);

function normalizeConfig(cfg) {
  const raw = cfg || {};
  const cleanModel = String(raw.geminiModel || '').replace(/^models\//i, '').trim();
  const resolvedModel = (!cleanModel || RETIRED_GEMINI_MODELS.has(cleanModel))
    ? DEFAULT_CONFIG.geminiModel
    : cleanModel;

  return {
    essentialWeight: Number(raw.essentialWeight ?? DEFAULT_CONFIG.essentialWeight),
    optionalWeight: Number(raw.optionalWeight ?? DEFAULT_CONFIG.optionalWeight),
    reinforcementFactor: Number(raw.reinforcementFactor ?? DEFAULT_CONFIG.reinforcementFactor),
    onlyApprovedMappings: Boolean(raw.onlyApprovedMappings ?? DEFAULT_CONFIG.onlyApprovedMappings),
    e5Threshold: Number(raw.e5Threshold ?? DEFAULT_CONFIG.e5Threshold),
    anonymizeBeforeLLM: raw.anonymizeBeforeLLM !== undefined ? Boolean(raw.anonymizeBeforeLLM) : true,
    strictCitations: raw.strictCitations !== undefined ? Boolean(raw.strictCitations) : true,
    aiProvider: raw.aiProvider === 'local' ? 'local' : 'gemini',
    geminiApiKey: String(raw.geminiApiKey || '').trim(),
    geminiModel: resolvedModel
  };
}

class Store {
  constructor() {
    this.state = this.load();
    this.listeners = new Set();
    this.serverSyncStatus = 'checking'; // 'checking' | 'synced' | 'local_only'
  }

  load() {
    const savedSessionId = readSessionUserId();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        parsed.config = normalizeConfig(parsed.config);
        const hydrated = ensureMultiMajorState(parsed);
        const candidateId = savedSessionId || hydrated.currentUserId || null;
        hydrated.currentUserId = candidateId && hydrated.users.some(u => u.id === candidateId) ? candidateId : null;
        return hydrated;
      }
    } catch (e) {
      console.warn('Could not load saved state, using fresh defaults:', e);
    }
    const fresh = createInitialState();
    if (savedSessionId && fresh.users.some(u => u.id === savedSessionId)) {
      fresh.currentUserId = savedSessionId;
    }
    return fresh;
  }

  async hydrateFromStaticDatabase() {
    try {
      const res = await fetch('./database/vlu_career_db.json', { cache: 'no-store' });
      if (!res.ok) return false;
      const data = await res.json();
      if (!data || !Array.isArray(data.users) || !Array.isArray(data.courses)) return false;

      const existingKey = String(this.state?.config?.geminiApiKey || '').trim();
      data.config = normalizeConfig(data.config);
      if (!data.config.geminiApiKey && existingKey) {
        data.config.geminiApiKey = existingKey;
      }
      ensureMultiMajorState(data);

      const hasLocal = !!localStorage.getItem(STORAGE_KEY);
      const staticTs = Number(data._updatedAtTs || 0);
      const localTs = Number(this.state._updatedAtTs || 0);
      const localLooksLikeOldSeed =
        (this.state.skills?.length || 0) < 200 ||
        (this.state.jobRoles?.length || 0) < 50;

      if (!hasLocal || localLooksLikeOldSeed || staticTs > localTs) {
        const activeSessionId = readSessionUserId() || this.state.currentUserId;
        data.currentUserId = (activeSessionId && data.users.some(u => u.id === activeSessionId))
          ? activeSessionId
          : null;
        this.state = data;
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
        } catch {}
      }
      return true;
    } catch {
      return false;
    }
  }

  async syncFromServer() {
    try {
      const res = await fetch('/api/state', { cache: 'no-store' });
      const ct = (res.headers?.get('content-type') || '').toLowerCase();
      if (!res.ok || !ct.includes('json')) {
        await this.hydrateFromStaticDatabase();
        this.serverSyncStatus = 'local_only';
        this.notify();
        return;
      }
      const data = await res.json();
      const hasLocal = !!localStorage.getItem(STORAGE_KEY);
      if (data && data.exists === false) {
        const csvSeed = await loadDatasetsFromCSV();
        if (csvSeed) {
          if (csvSeed.courses?.length) this.state.courses = mergeByKey(this.state.courses, csvSeed.courses, 'code');
          if (csvSeed.cloMappings?.length) this.state.cloMappings = mergeByKey(this.state.cloMappings, csvSeed.cloMappings, 'id');
          if (csvSeed.skills?.length) this.state.skills = mergeByKey(this.state.skills, csvSeed.skills, 'id');
          if (csvSeed.jdMappings?.length) this.state.jdMappings = mergeByKey(this.state.jdMappings, csvSeed.jdMappings, 'id');
          if (csvSeed.resources?.length) this.state.resources = mergeByKey(this.state.resources, csvSeed.resources, 'id');
        }
        this.serverSyncStatus = 'synced';
        await this.syncToServer();
        this.notify();
        return;
      }
      if (data && Array.isArray(data.users) && Array.isArray(data.courses)) {
        data.config = normalizeConfig(data.config);
        ensureMultiMajorState(data);
        const serverTs = Number(data._updatedAtTs || 0);
        const localTs = Number(this.state._updatedAtTs || 0);
        const activeSessionId = readSessionUserId() || this.state.currentUserId;
        if (!hasLocal || serverTs > localTs) {
          data.currentUserId = (activeSessionId && data.users.some(u => u.id === activeSessionId))
            ? activeSessionId
            : null;
          this.state = data;
          localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
        } else if (localTs > serverTs) {
          this.state.config = normalizeConfig(this.state.config);
          ensureMultiMajorState(this.state);
          await this.syncToServer();
        }
        this.serverSyncStatus = 'synced';
        this.notify();
      }
    } catch {
      await this.hydrateFromStaticDatabase();
      this.serverSyncStatus = 'local_only';
      this.notify();
    }
  }

  async syncToServer(opts = {}) {
    try {
      // Không lưu phiên đăng nhập cá nhân (currentUserId) vào file CSDL chung trên Git
      const serverPayload = { ...this.state, currentUserId: null };
      const url = opts?.skipCsv ? '/api/state?skipCsv=1' : '/api/state';
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(serverPayload, null, 2)
      });
      if (res.ok) {
        this.serverSyncStatus = 'synced';
      }
    } catch {
      this.serverSyncStatus = 'local_only';
    }
  }

  saveSessionOnly() {
    writeSessionUserId(this.state.currentUserId);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (e) {
      console.warn('Could not persist session:', e);
    }
    this.notify();
  }

  save(opts = {}) {
    writeSessionUserId(this.state.currentUserId);
    try {
      this.state._updatedAtTs = Date.now();
      this.state.lastUpdatedAt = new Date().toLocaleString('vi-VN');
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (e) {
      console.warn('Could not persist state:', e);
    }
    this.syncToServer(opts);
    this.notify();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    for (const fn of this.listeners) fn(this.state);
  }

  resetAll() {
    this.state = createInitialState();
    writeSessionUserId(null);
    localStorage.removeItem(STORAGE_KEY);
    fetch('/api/state', { method: 'DELETE' }).catch(() => {});
    this.notify();
  }

  getCurrentUser() {
    return this.state.users.find(u => u.id === this.state.currentUserId) || null;
  }

  loginById(userId) {
    const user = this.state.users.find(u => u.id === userId && u.status !== 'locked');
    if (!user) return { ok: false, error: 'Tài khoản không tồn tại hoặc đang bị khóa.' };
    this.state.currentUserId = user.id;
    this.saveSessionOnly();
    return { ok: true, user };
  }

  loginWithCredentials(email, password) {
    const user = this.state.users.find(
      u => u.email.toLowerCase() === String(email).trim().toLowerCase() && u.password === String(password)
    );
    if (!user) return { ok: false, error: 'Email hoặc mật khẩu không chính xác.' };
    if (user.status === 'locked') return { ok: false, error: 'Tài khoản này đã bị quản trị viên tạm khóa.' };
    this.state.currentUserId = user.id;
    this.saveSessionOnly();
    return { ok: true, user };
  }

  registerUser(payload) {
    const name = String(payload.name || '').trim();
    const email = String(payload.email || '').trim().toLowerCase();
    const password = String(payload.password || '');
    const role = ['student', 'expert', 'admin'].includes(payload.role) ? payload.role : 'student';

    if (!name) return { ok: false, error: 'Vui lòng nhập họ và tên.' };
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { ok: false, error: 'Vui lòng nhập địa chỉ email hợp lệ.' };
    }
    if (password.length < 3) {
      return { ok: false, error: 'Mật khẩu phải có ít nhất 3 ký tự.' };
    }
    if (this.state.users.some(u => u.email.toLowerCase() === email)) {
      return { ok: false, error: 'Email này đã được đăng ký trong hệ thống. Vui lòng dùng email khác hoặc đăng nhập.' };
    }

    // Tự sinh mã tài khoản không trùng theo vai trò
    const prefix = role === 'student' ? 'SV' : role === 'expert' ? 'EXP' : 'ADM';
    let nextNum = role === 'student' ? 101 : 1;
    let newId = '';
    do {
      const padded = role === 'student' ? String(nextNum) : String(nextNum).padStart(2, '0');
      newId = `${prefix}${padded}`;
      nextNum++;
    } while (this.state.users.some(u => u.id.toUpperCase() === newId));

    const selectedMajor = this.state.majors.find(m => m.id === payload.majorId) || this.state.majors[0];
    const facultyName = String(payload.faculty || '').trim() || selectedMajor?.faculty || 'Trường Đại học Văn Lang';

    const newUser = {
      id: newId,
      email,
      password,
      role,
      name,
      faculty: facultyName,
      status: 'active'
    };

    if (role === 'student') {
      newUser.majorId = selectedMajor?.id || 'cntt_httt';
      newUser.mssv = String(payload.mssv || '').trim() || ('237480104' + String(Date.now()).slice(-4));
      newUser.className = String(payload.className || '').trim() || 'K29VLU01';
      newUser.major = String(payload.major || '').trim() || selectedMajor?.name || 'Đa ngành Văn Lang';
      newUser.cohort = 'Khóa 29 (2023 – 2027)';
      newUser.profileTag = 'Chưa nộp bảng điểm PDF';
      newUser.targetRoleId = null;
      newUser.transcriptHistory = [];
    } else if (role === 'expert') {
      newUser.majorId = selectedMajor?.id || 'cntt_httt';
      newUser.major = selectedMajor?.name || 'Hệ thống Thông tin';
      newUser.majorCode = selectedMajor?.majorCode || '';
      newUser.block = selectedMajor?.block || '';
      newUser.title = String(payload.className || '').trim() || `Giảng viên Chủ nhiệm · Ngành ${newUser.major}`;
    } else {
      newUser.title = String(payload.className || '').trim() || 'Quản trị viên · Trường Đại học Văn Lang';
    }

    this.state.users.push(newUser);
    this.save();
    return { ok: true, user: newUser };
  }

  logout() {
    this.state.currentUserId = null;
    this.saveSessionOnly();
  }

  // === STUDENT ACTIONS ===
  getActiveTranscript(user) {
    if (!user || !user.transcriptHistory || user.transcriptHistory.length === 0) return null;
    return user.transcriptHistory[0];
  }

  hasConfirmedTranscript(user) {
    const tr = this.getActiveTranscript(user);
    return !!(tr && tr.confirmed && Array.isArray(tr.rows) && tr.rows.length > 0);
  }

  saveStudentTranscript(userId, transcriptObj, pushNew = false, topRoleTitle = null) {
    const user = this.state.users.find(u => u.id === userId);
    if (!user) return;
    if (!user.transcriptHistory) user.transcriptHistory = [];
    if (pushNew || user.transcriptHistory.length === 0) {
      user.transcriptHistory.unshift(transcriptObj);
    } else {
      user.transcriptHistory[0] = transcriptObj;
    }
    if (topRoleTitle) {
      user.profileTag = `Đã phân tích · ${topRoleTitle}`;
    }
    this.save();
  }

  selectHistoryTranscript(userId, transcriptId) {
    const user = this.state.users.find(u => u.id === userId);
    if (!user || !user.transcriptHistory) return;
    const idx = user.transcriptHistory.findIndex(t => t.id === transcriptId);
    if (idx > 0) {
      const [item] = user.transcriptHistory.splice(idx, 1);
      user.transcriptHistory.unshift(item);
      this.save();
    }
  }

  setTargetRole(userId, roleId) {
    const user = this.state.users.find(u => u.id === userId);
    if (!user) return;
    user.targetRoleId = roleId;
    this.save();
  }

  setRoadmapStepStatus(userId, roleId, skillId, status) {
    if (!this.state.roadmapProgress[userId]) this.state.roadmapProgress[userId] = {};
    this.state.roadmapProgress[userId][`${roleId}:${skillId}`] = status;
    this.save();
  }

  appendChatMessage(userId, msg) {
    if (!this.state.chatHistory[userId]) this.state.chatHistory[userId] = [];
    this.state.chatHistory[userId].push(msg);
    if (msg?.role === 'ai') {
      if (!this.state.studentMemory) this.state.studentMemory = {};
      const cur = normalizeStudentMemory(this.state.studentMemory[userId]);
      cur.sessionCount = (cur.sessionCount || 0) + 1;
      cur.lastInteractionAt = new Date().toLocaleString('vi-VN');
      this.state.studentMemory[userId] = cur;
    }
    this.save({ skipCsv: true });
  }

  clearChatHistory(userId) {
    this.state.chatHistory[userId] = [];
    this.save({ skipCsv: true });
  }

  // === STUDENT LONG-TERM MEMORY & COMPANION PREFERENCES ===
  getStudentMemory(userId) {
    if (!userId) return normalizeStudentMemory(null);
    if (!this.state.studentMemory) this.state.studentMemory = {};
    return normalizeStudentMemory(this.state.studentMemory[userId]);
  }

  updateStudentPreferences(userId, partialPrefs = {}) {
    if (!userId) return;
    if (!this.state.studentMemory) this.state.studentMemory = {};
    const cur = normalizeStudentMemory(this.state.studentMemory[userId]);
    const nextPrefs = {
      ...cur.preferences,
      ...partialPrefs,
      careerNote: sanitizeMemoryText(partialPrefs.careerNote !== undefined ? partialPrefs.careerNote : cur.preferences.careerNote)
    };
    this.state.studentMemory[userId] = {
      ...cur,
      preferences: nextPrefs,
      updatedAt: new Date().toLocaleString('vi-VN')
    };
    this.save({ skipCsv: true });
  }

  addStudentMemoryNote(userId, notePayload) {
    if (!userId || !notePayload?.text) return false;
    if (!this.state.studentMemory) this.state.studentMemory = {};
    const cur = normalizeStudentMemory(this.state.studentMemory[userId]);
    const cleanText = sanitizeMemoryText(notePayload.text);
    if (!cleanText || isDuplicateMemoryNote(cur.notes, cleanText)) return false;

    const newNote = {
      id: 'MEM_' + Date.now() + '_' + Math.floor(Math.random() * 900 + 100),
      category: String(notePayload.category || 'Định hướng cá nhân').trim().slice(0, 40),
      text: cleanText,
      source: notePayload.source === 'manual' ? 'manual' : 'auto',
      createdAt: new Date().toLocaleString('vi-VN')
    };
    cur.notes = [newNote, ...cur.notes].slice(0, 15);
    cur.lastInteractionAt = newNote.createdAt;
    cur.updatedAt = newNote.createdAt;
    this.state.studentMemory[userId] = cur;
    this.save({ skipCsv: true });
    return true;
  }

  removeStudentMemoryNote(userId, noteId) {
    if (!userId || !noteId || !this.state.studentMemory?.[userId]) return;
    const cur = normalizeStudentMemory(this.state.studentMemory[userId]);
    cur.notes = cur.notes.filter(n => n.id !== noteId);
    cur.updatedAt = new Date().toLocaleString('vi-VN');
    this.state.studentMemory[userId] = cur;
    this.save({ skipCsv: true });
  }

  clearStudentMemoryNotes(userId) {
    if (!userId || !this.state.studentMemory?.[userId]) return;
    const cur = normalizeStudentMemory(this.state.studentMemory[userId]);
    cur.notes = [];
    cur.updatedAt = new Date().toLocaleString('vi-VN');
    this.state.studentMemory[userId] = cur;
    this.save({ skipCsv: true });
  }

  touchStudentInteraction(userId) {
    if (!userId) return;
    if (!this.state.studentMemory) this.state.studentMemory = {};
    const cur = normalizeStudentMemory(this.state.studentMemory[userId]);
    cur.sessionCount = (cur.sessionCount || 0) + 1;
    cur.lastInteractionAt = new Date().toLocaleString('vi-VN');
    this.state.studentMemory[userId] = cur;
    this.save({ skipCsv: true });
  }

  addFeedback(studentId, target, rating, comment) {
    this.state.feedbacks.unshift({
      id: 'FB' + String(Date.now()).slice(-4),
      studentId,
      target: String(target || 'Trải nghiệm hệ thống').trim(),
      rating: Math.max(1, Math.min(5, Number(rating) || 5)),
      comment: String(comment || '').trim(),
      createdAt: new Date().toLocaleString('vi-VN'),
      status: 'new'
    });
    this.save();
  }

  updateFeedbackStatus(fbId, status) {
    const fb = (this.state.feedbacks || []).find(x => x.id === fbId);
    if (!fb) return;
    fb.status = status;
    this.save();
  }

  deleteFeedback(fbId) {
    this.state.feedbacks = (this.state.feedbacks || []).filter(x => x.id !== fbId);
    this.save();
  }

  updateStudentProfile(userId, updates) {
    const user = this.state.users.find(u => u.id === userId);
    if (!user) return;
    Object.assign(user, updates);
    this.save();
  }

  // === EXPERT HITL ACTIONS ===
  updateCloMapping(mappingId, updates) {
    const m = this.state.cloMappings.find(x => x.id === mappingId);
    if (!m) return;
    Object.assign(m, updates, { reviewedAt: new Date().toLocaleString('vi-VN') });
    this.save();
  }

  addCloMapping(cloId, skillId, level, reason) {
    this.state.cloMappings.push({
      id: 'M' + String(Date.now()).slice(-5),
      cloId,
      skillId,
      level: Number(level) || 2,
      confidence: 1.0,
      model: 'expert-manual',
      status: 'approved',
      reason: reason || 'Chuyên gia (Giảng viên) bổ sung ánh xạ trực tiếp.'
    });
    this.save();
  }

  addCloMappingsBatch(newMappings = []) {
    if (!Array.isArray(newMappings) || newMappings.length === 0) return 0;
    const pairSet = new Set(this.state.cloMappings.map(m => `${m.cloId}::${m.skillId}`));
    let added = 0;
    for (const item of newMappings) {
      if (!item || !item.cloId || !item.skillId) continue;
      const key = `${item.cloId}::${item.skillId}`;
      if (pairSet.has(key)) continue;
      pairSet.add(key);
      this.state.cloMappings.push(item);
      added++;
    }
    if (added > 0) this.save();
    return added;
  }

  updateJdMapping(jdmId, updates) {
    const m = this.state.jdMappings.find(x => x.id === jdmId);
    if (!m) return;
    Object.assign(m, updates);
    this.save();
  }

  updateSkillEquivalence(sourceId, targetId, updates) {
    const list = this.state.skillEquivalences || [];
    const item = list.find(x => x.sourceId === sourceId && x.targetId === targetId);
    if (!item) return false;
    Object.assign(item, updates, { reviewedAt: new Date().toLocaleString('vi-VN') });
    this.save();
    return true;
  }

  replaceSkillEquivalences(newEquivalences = []) {
    if (!Array.isArray(newEquivalences)) return { ok: false, error: 'Dữ liệu bảng tương đương không hợp lệ.' };
    // Bảo lưu trạng thái từ chối (rejected) mà Chuyên gia đã đánh dấu trước đó
    const rejectedKeys = new Set(
      (this.state.skillEquivalences || [])
        .filter(x => x && x.status === 'rejected')
        .map(x => `${x.sourceId}->${x.targetId}`)
    );
    this.state.skillEquivalences = newEquivalences.map(item => {
      const k = `${item.sourceId}->${item.targetId}`;
      return {
        ...item,
        status: rejectedKeys.has(k) ? 'rejected' : (item.status || 'approved')
      };
    });
    this.save();
    return { ok: true, count: this.state.skillEquivalences.length, preservedRejected: rejectedKeys.size };
  }

  addResource(resource) {
    this.state.resources.unshift({
      id: 'RES' + String(Date.now()).slice(-4),
      ...resource
    });
    this.save();
  }

  deleteResource(resId) {
    this.state.resources = this.state.resources.filter(r => r.id !== resId);
    this.save();
  }

  // === ADMIN ACTIONS (Chỉ Quản trị viên Admin mới có quyền thay đổi cấu hình AI & trọng số hệ thống) ===
  updateConfig(updates) {
    const curUser = this.getCurrentUser();
    if (!curUser || curUser.role !== 'admin') {
      return { ok: false, error: 'Chỉ Quản trị viên (Admin) mới có quyền kết nối và thay đổi cấu hình API Gemini!' };
    }
    this.state.config = normalizeConfig({ ...this.state.config, ...updates });
    this.save();
    return { ok: true };
  }

  addMajor(majorPayload) {
    const name = String(majorPayload.name || '').trim();
    const faculty = String(majorPayload.faculty || '').trim();
    const block = String(majorPayload.block || '').trim() || 'Khối ngành mở rộng';
    const majorCode = String(majorPayload.majorCode || '').trim();
    if (!name || !faculty) return { ok: false, error: 'Vui lòng nhập đầy đủ Tên Khoa và Tên Ngành.' };
    if (majorCode && this.state.majors.some(m => String(m.majorCode || '') === majorCode)) {
      return { ok: false, error: `Mã ngành ${majorCode} đã tồn tại trong hệ thống.` };
    }
    const id = 'maj_' + (majorCode || String(Date.now()).slice(-5));
    const shortName = String(majorPayload.shortName || name).trim().slice(0, 28);
    const codePrefix = String(majorPayload.codePrefix || '71VL').trim().toUpperCase();
    const newMajor = {
      id,
      majorCode: majorCode || '',
      block,
      blockId: block.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''),
      faculty,
      name,
      shortName,
      codePrefix,
      seedGroupId: null,
      standardProgram: true,
      specialProgram: false,
      url: 'https://www.vlu.edu.vn/dynamic/nganh-dao-tao',
      domainLabels: {
        web_dev: 'Nghiệp vụ Cốt lõi',
        data_db: 'Phân tích & Dữ liệu',
        ba_process: 'Quy trình & Thực hành',
        sys_cloud: 'Công cụ Chuyên ngành',
        math_analytics: 'Tư duy & Chiến lược',
        soft_skills: 'Kỹ năng mềm & Ngoại ngữ'
      }
    };
    this.state.majors.push(newMajor);
    this.save();
    return { ok: true, major: newMajor };
  }

  _buildCloHistoryEntry(courseObj, {
    actionType = 'added',
    addedClos = 0,
    updatedClos = 0,
    mappedSkillsCount = 0,
    sourceFile = '',
    method = 'Nhập PDF / Word',
    idx = 0
  } = {}) {
    const dt = formatVnDateTimeParts(new Date());
    const majorObj = courseObj.majorId === 'ALL'
      ? null
      : (this.state.majors || []).find(m => m.id === courseObj.majorId);
    const curUser = this.getCurrentUser();
    return {
      id: `CLOH_${dt.timestamp}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      importedAt: dt.importedAt,
      timeStr: dt.timeStr,
      dateStr: dt.dateStr,
      timestamp: dt.timestamp,
      courseCode: courseObj.code,
      courseName: courseObj.name,
      credits: Number(courseObj.credits) || 0,
      majorId: courseObj.majorId || 'cntt_httt',
      majorName: courseObj.majorId === 'ALL' ? 'Toàn trường (Bắt buộc chung)' : (majorObj?.name || courseObj.majorId || 'Chưa rõ'),
      majorCode: majorObj?.majorCode || '',
      faculty: courseObj.majorId === 'ALL' ? 'Bắt buộc toàn trường' : (majorObj?.faculty || ''),
      actionType,
      cloCount: (courseObj.clos || []).length,
      addedClos,
      updatedClos,
      mappedSkillsCount,
      sourceFile: String(sourceFile || '').trim() || 'Nhập tay',
      method: String(method || '').trim() || 'Nhập thủ công',
      importedBy: curUser?.name || 'Quản trị Hệ thống VLU',
      closPreview: (courseObj.clos || []).map(cl => ({
        id: cl.id,
        bloom: cl.bloom || 'Vận dụng',
        text: cl.text
      }))
    };
  }

  _prependCloImportHistory(entries = []) {
    if (!Array.isArray(entries) || entries.length === 0) return;
    if (!Array.isArray(this.state.cloImportHistory)) this.state.cloImportHistory = [];
    this.state.cloImportHistory = dedupeCloImportHistory([...entries, ...this.state.cloImportHistory]);
  }

  updateCloImportHistoryMappings(historyIds = [], newMappings = []) {
    if (!Array.isArray(historyIds) || historyIds.length === 0 || !Array.isArray(newMappings) || newMappings.length === 0) return;
    if (!Array.isArray(this.state.cloImportHistory)) return;
    const countByCourse = {};
    for (const m of newMappings) {
      const code = String(m?.cloId || '').split('.')[0].toUpperCase();
      if (code) countByCourse[code] = (countByCourse[code] || 0) + 1;
    }
    const idSet = new Set(historyIds);
    let changed = false;
    for (const item of this.state.cloImportHistory) {
      if (!idSet.has(item.id)) continue;
      const cnt = countByCourse[String(item.courseCode || '').toUpperCase()] || 0;
      if (cnt > 0) {
        item.mappedSkillsCount = (Number(item.mappedSkillsCount) || 0) + cnt;
        changed = true;
      }
    }
    if (changed) this.save();
  }

  deleteCloImportHistoryItem(historyId) {
    if (!Array.isArray(this.state.cloImportHistory)) return;
    this.state.cloImportHistory = this.state.cloImportHistory.filter(h => h.id !== historyId);
    this.save();
  }

  clearCloImportHistory() {
    this.state.cloImportHistory = [];
    this.save();
  }

  addCourseWithClos(courseObj, proposedMappings = [], newSkills = [], meta = {}) {
    const normalizedCourse = normalizeCourseScope(courseObj);
    const code = String(normalizedCourse?.code || '').trim().toUpperCase();
    if (!code) {
      return { ok: false, error: 'Vui lòng nhập Mã học phần hợp lệ.' };
    }
    const existing = this.state.courses.find(
      c => String(c.code || '').trim().toUpperCase() === code
    );
    if (existing) {
      return {
        ok: false,
        duplicateCode: code,
        error: `Mã học phần ${code} đã tồn tại.`
      };
    }

    for (const ns of newSkills) {
      if (!this.state.skills.some(s => s.id === ns.id)) {
        this.state.skills.push(ns);
      }
    }
    this.state.courses.push(normalizedCourse);
    for (const pm of proposedMappings) {
      this.state.cloMappings.push(pm);
    }
    const histEntry = this._buildCloHistoryEntry(normalizedCourse, {
      actionType: 'added',
      addedClos: (normalizedCourse.clos || []).length,
      updatedClos: 0,
      mappedSkillsCount: (proposedMappings || []).length,
      sourceFile: 'Nhập tay',
      method: meta.method || 'Nhập tay bởi Admin',
      idx: 0
    });
    this._prependCloImportHistory([histEntry]);
    this.save();
    return { ok: true, course: normalizedCourse, historyIds: [histEntry.id] };
  }

  /**
   * Nhập hàng loạt Học phần & Chuẩn đầu ra (CLO) từ file PDF / Word cho Quản trị viên:
   * - Sàng lọc nghiêm ngặt: CHẶN mọi mã học phần đã tồn tại trong CSDL hoặc trùng lặp ngay trong cùng đợt nhập
   * - Mỗi mã học phần chỉ được tồn tại duy nhất 1 bản trong CSDL và Lịch sử nhập CLO
   * - Đồng bộ 1 lần ra database/vlu_career_db.json, 9 tệp CSV và tự kích hoạt reindex E5 chạy nền
   */
  importCoursesAndClos(importedCourses = [], meta = {}) {
    if (!Array.isArray(importedCourses) || importedCourses.length === 0) {
      return { ok: false, error: 'Không có học phần/CLO nào để lưu.' };
    }

    const existingByCode = new Map(
      (this.state.courses || []).map(c => [String(c.code || '').trim().toUpperCase(), c])
    );
    const seenBatchCodes = new Set();
    const duplicateNotices = [];
    const duplicateCodes = [];
    const preparedCourses = [];

    for (let rawIdx = 0; rawIdx < importedCourses.length; rawIdx++) {
      const raw = importedCourses[rawIdx];
      const code = String(raw?.code || '').trim().toUpperCase();
      const rawClos = Array.isArray(raw?.clos) ? raw.clos : [];
      const cleanClos = rawClos
        .map((cl, idx) => {
          const text = String(cl?.text || '').replace(/\s+/g, ' ').trim();
          if (!text) return null;
          const rawId = String(cl?.id || '').trim().toUpperCase();
          const id = rawId.startsWith(`${code}.`) ? rawId : `${code}.CLO${idx + 1}`;
          return {
            id,
            bloom: String(cl?.bloom || 'Vận dụng').trim() || 'Vận dụng',
            text
          };
        })
        .filter(Boolean);

      if (!code || cleanClos.length === 0) continue;

      if (existingByCode.has(code)) {
        duplicateCodes.push(code);
        duplicateNotices.push(`Mã học phần ${code} đã tồn tại.`);
        continue;
      }
      if (seenBatchCodes.has(code)) {
        duplicateCodes.push(code);
        duplicateNotices.push(`Mã học phần ${code} bị trùng.`);
        continue;
      }
      seenBatchCodes.add(code);
      preparedCourses.push({ raw, rawIdx, code, cleanClos });
    }

    if (duplicateCodes.length > 0) {
      return {
        ok: false,
        duplicateCodes,
        error: duplicateNotices.join(' ')
      };
    }

    if (preparedCourses.length === 0) {
      return { ok: false, error: 'Chưa có học phần mới nào có đầy đủ Mã HP và nội dung CLO hợp lệ.' };
    }

    let addedCourses = 0;
    let addedClos = 0;
    const savedCourseObjects = [];
    const historyEntries = [];

    for (const { raw, rawIdx, code, cleanClos } of preparedCourses) {
      const created = normalizeCourseScope({
        code,
        majorId: raw.majorId || 'cntt_httt',
        name: String(raw.name || `Học phần ${code}`).trim(),
        credits: Math.max(0, Math.min(12, Number(raw.credits) || 3)),
        group: String(raw.group || (raw.majorId === 'ALL' ? 'Bắt buộc toàn trường' : 'Chuyên ngành')).trim(),
        clos: cleanClos
      });
      this.state.courses.push(created);
      savedCourseObjects.push(created);
      historyEntries.push(this._buildCloHistoryEntry(created, {
        actionType: 'added',
        addedClos: cleanClos.length,
        updatedClos: 0,
        mappedSkillsCount: 0,
        sourceFile: raw.sourceFile || meta.sourceFile || 'Tệp PDF / Word',
        method: meta.method || 'Nhập từ PDF / Word',
        idx: rawIdx
      }));
      addedCourses++;
      addedClos += cleanClos.length;
    }

    this._prependCloImportHistory(historyEntries);
    this.save();
    return {
      ok: true,
      addedCourses,
      updatedCourses: 0,
      addedClos,
      updatedClos: 0,
      totalClos: addedClos,
      courses: savedCourseObjects,
      historyIds: historyEntries.map(h => h.id)
    };
  }

  /**
   * Nạp JD mới kèm danh sách kỹ năng do AI trích xuất (hỗ trợ cả tạo nhóm vị trí nghề mới của bất kỳ ngành nào)
   */
  ingestJdWithAIMapping({ roleId, newRoleTitle, majorId, salaryRange, jdObj, extractedReqs = [], newlyCreatedSkills = [], aiMethod = 'AI Mapper' }) {
    for (const sk of newlyCreatedSkills) {
      if (!this.state.skills.some(s => s.id === sk.id)) {
        this.state.skills.push(sk);
      }
    }

    let role = roleId && roleId !== '__NEW__'
      ? this.state.jobRoles.find(r => r.id === roleId)
      : null;

    if (!role) {
      const cleanTitle = String(newRoleTitle || jdObj.title || 'Vị trí việc làm mới').trim();
      role = {
        id: 'role_' + String(Date.now()).slice(-6),
        majorId: majorId || 'ALL',
        title: cleanTitle,
        shortTitle: cleanTitle.length > 32 ? cleanTitle.slice(0, 30).trim() + '…' : cleanTitle,
        jdCount: 1,
        sources: { escoOnet: 1, topdev: jdObj.source === 'TopDev' ? 1 : 0, vietjobs: jdObj.source !== 'TopDev' ? 1 : 0 },
        levelTags: ['Intern', 'Fresher', 'Junior'],
        salaryRange: salaryRange || jdObj.salary || '10 – 20 triệu VNĐ',
        description: `Vị trí việc làm thuộc nhóm ngành được tạo và chuẩn hóa yêu cầu năng lực tự động bằng ${aiMethod}.`,
        requiredSkills: extractedReqs.map(r => ({
          skillId: r.skillId,
          requiredLevel: r.requiredLevel,
          prevalence: r.prevalence,
          essential: r.essential
        })),
        sampleJDs: [jdObj]
      };
      this.state.jobRoles.unshift(role);
    } else {
      role.jdCount += 1;
      if (!role.sampleJDs) role.sampleJDs = [];
      role.sampleJDs.unshift(jdObj);

      // Cập nhật / bổ sung các kỹ năng yêu cầu mới phát hiện từ JD vào nhóm vị trí này
      for (const req of extractedReqs) {
        const existingReq = role.requiredSkills.find(x => x.skillId === req.skillId);
        if (existingReq) {
          existingReq.prevalence = Math.min(99, Math.round((existingReq.prevalence * 2 + req.prevalence) / 3));
          existingReq.requiredLevel = +((existingReq.requiredLevel + req.requiredLevel) / 2).toFixed(1);
          if (req.essential) existingReq.essential = true;
        } else {
          role.requiredSkills.push({
            skillId: req.skillId,
            requiredLevel: req.requiredLevel,
            prevalence: req.prevalence,
            essential: req.essential
          });
        }
      }
    }

    // Lưu từng câu bằng chứng JD -> Kỹ năng vào kho kiểm duyệt HITL
    extractedReqs.forEach((req, idx) => {
      this.state.jdMappings.unshift({
        id: `JDM_${String(Date.now()).slice(-5)}_${idx}`,
        jdId: jdObj.id,
        jobRoleId: role.id,
        majorId: role.majorId || majorId,
        source: jdObj.source,
        jobTitle: jdObj.title,
        sentence: req.sentence,
        skillId: req.skillId,
        level: Math.round(req.requiredLevel),
        confidence: req.confidence,
        model: aiMethod,
        status: req.confidence >= 0.80 ? 'approved' : 'pending',
        reason: req.reason
      });
    });

    this.save();
    return role;
  }

  addJobPosting(roleId, jdObj) {
    const role = this.state.jobRoles.find(r => r.id === roleId);
    if (!role) return;
    role.jdCount += 1;
    role.sampleJDs.unshift(jdObj);
    this.save();
  }

  addUser(userObj) {
    const id = String(userObj.id || '').trim().toUpperCase();
    const email = String(userObj.email || '').trim().toLowerCase();
    if (!id || !email) return { ok: false, error: 'Vui lòng nhập đầy đủ mã tài khoản và email.' };
    if (this.state.users.some(u => u.id.toUpperCase() === id)) {
      return { ok: false, error: `Mã tài khoản ${id} đã tồn tại.` };
    }
    if (this.state.users.some(u => u.email.toLowerCase() === email)) {
      return { ok: false, error: `Email ${email} đã tồn tại trong hệ thống.` };
    }
    const created = {
      status: 'active',
      transcriptHistory: [],
      ...userObj,
      id,
      email
    };
    this.state.users.push(created);
    this.save();
    return { ok: true, user: created };
  }

  toggleUserStatus(userId) {
    const u = this.state.users.find(x => x.id === userId);
    if (!u || u.id === this.state.currentUserId) return;
    u.status = u.status === 'locked' ? 'active' : 'locked';
    this.save();
  }

  changeUserPassword(userId, newPassword) {
    const pw = String(newPassword || '');
    if (pw.length < 3) {
      return { ok: false, error: 'Mật khẩu mới phải có ít nhất 3 ký tự.' };
    }
    const u = this.state.users.find(x => x.id === userId);
    if (!u) return { ok: false, error: 'Không tìm thấy tài khoản cần đổi mật khẩu.' };
    u.password = pw;
    this.save();
    return { ok: true, user: u };
  }

  deleteUser(userId) {
    if (userId === this.state.currentUserId) {
      return { ok: false, error: 'Không thể tự xóa tài khoản Admin đang đăng nhập.' };
    }
    const idx = this.state.users.findIndex(x => x.id === userId);
    if (idx === -1) return { ok: false, error: 'Không tìm thấy tài khoản cần xóa.' };
    const [removed] = this.state.users.splice(idx, 1);
    delete this.state.roadmapProgress[userId];
    delete this.state.chatHistory[userId];
    this.save();
    return { ok: true, user: removed };
  }

  importFullDatabase(parsed) {
    if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.courses) || !Array.isArray(parsed.jobRoles)) {
      return { ok: false, error: 'File JSON không đúng cấu trúc CSDL của hệ thống Năng Lực Nghề.' };
    }
    const currentId = this.state.currentUserId;
    parsed.config = normalizeConfig(parsed.config);
    if (currentId && parsed.users.some(u => u.id === currentId)) {
      parsed.currentUserId = currentId;
    }
    this.state = parsed;
    this.save();
    return { ok: true };
  }
}

export const store = new Store();

/**
 * Helper xuất file CSV có UTF-8 BOM để mở tiếng Việt chuẩn trên Excel
 */
export function downloadCSV(filename, headers, rows) {
  const escapeCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map(r => r.map(escapeCell).join(','))
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
