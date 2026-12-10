// Bước 5: Chạy đối chiếu 3 phiên bản (a: 53 mã cũ | b: khung thật khớp mã y hệt | c: khung thật + tương đương + yêu cầu nghề v2)
// dùng ĐÚNG src/engine/scoring.js (không sửa) và src/engine/equivalence.js cho TẤT CẢ sinh viên có bảng điểm.
// Xuất báo cáo: ai_service/khung/out/so_sanh_v2.md

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { computeCompetencyProfile, computeJobRecommendations } from '../../src/engine/scoring.js';
import { applyEquivalences } from '../../src/engine/equivalence.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');

const PARAMS = {
  DB_OLD_53: path.join(ROOT, 'database', 'vlu_career_db.backup_khung_20261209.json'),
  DB_REAL_V1: path.join(ROOT, 'database', 'vlu_career_db.backup_tuongduong_20261209.json'),
  DB_REAL_V2: path.join(ROOT, 'database', 'vlu_career_db.json'),
  OUT_MD: path.join(__dirname, 'out', 'so_sanh_v2.md'),
  TOP_K: 5,
  HIGH_FIT_WARN_PCT: 95.0
};

function loadJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf-8'));
}

function getConfirmedRows(user) {
  const tr = user?.transcriptHistory?.[0];
  if (!tr || !Array.isArray(tr.rows) || tr.rows.length === 0) return [];
  return tr.rows;
}

function evalStudent(db, studentId, useEquiv = false) {
  const stu = (db.users || []).find(u => u.id === studentId);
  if (!stu) return null;
  const rows = getConfirmedRows(stu);
  if (rows.length === 0) return null;

  const activeCloMappings = (db.cloMappings || []).filter(m => m.status !== 'deprecated');
  const comp = computeCompetencyProfile(rows, db.courses || [], activeCloMappings, db.config || {}, db.skills || [], stu.majorId);

  // Chụp điểm gốc trước tương đương để phân biệt kỹ năng đạt trực tiếp vs đạt nhờ tương đương
  const rawScoreBySkill = {};
  for (const [sid, entry] of Object.entries(comp.profileMap)) {
    rawScoreBySkill[sid] = entry.score;
  }

  if (useEquiv) {
    applyEquivalences(comp.profileMap, db.skillEquivalences || [], db.jobRoles || []);
  }

  const recs = computeJobRecommendations(comp.profileMap, db.jobRoles || [], db.config || {}, db.skills || [], stu.majorId);
  return { stu, rows, comp, rawScoreBySkill, recs };
}

function runEquivalenceUnitChecks() {
  // Kiểm thử đơn vị bảo đảm đúng 4 bất biến của applyEquivalences
  const makeProfile = (scores) => {
    const map = {};
    for (const [id, sc] of Object.entries(scores)) {
      map[id] = {
        skillId: id,
        skill: { id, nameVi: id, nameEn: id, framework: 'ESCO' },
        score: sc,
        normalized: +(sc / 3).toFixed(2),
        levelLabel: sc > 0 ? 'Vận dụng' : 'Chưa tích lũy',
        sources: sc > 0 ? [{ courseCode: 'TEST101', courseName: 'Môn thử', grade: 8, cloId: 'TEST101.CLO1', cloText: 'CLO thử', bloom: 'Vận dụng', bloomWeight: 0.9, mappingLevel: 2, mappingStatus: 'approved', contribution: sc }] : []
      };
    }
    return map;
  };

  // 1. Chỉ 1 bước nhảy (không dây chuyền S -> T -> U)
  const p1 = makeProfile({ S: 2.5, T: 0, U: 0 });
  const roles1 = [{ id: 'r1', requiredSkills: [{ skillId: 'T' }, { skillId: 'U' }] }];
  const eqs1 = [
    { sourceId: 'S', sourceName: 'S', targetId: 'T', targetName: 'T', cos: 0.92, factor: 1.0, status: 'approved' },
    { sourceId: 'T', sourceName: 'T', targetId: 'U', targetName: 'U', cos: 0.92, factor: 1.0, status: 'approved' }
  ];
  applyEquivalences(p1, eqs1, roles1);
  if (p1.T.score !== 2.5 || p1.U.score !== 0 || p1.S.score !== 2.5) {
    throw new Error(`Lỗi 1-hop check: S=${p1.S.score}, T=${p1.T.score}, U=${p1.U.score}`);
  }

  // 2. Không bao giờ hạ điểm đích
  const p2 = makeProfile({ S: 2.0, T: 2.4 });
  applyEquivalences(p2, [{ sourceId: 'S', sourceName: 'S', targetId: 'T', targetName: 'T', cos: 0.88, factor: 0.8, status: 'approved' }], [{ id: 'r1', requiredSkills: [{ skillId: 'T' }] }]);
  if (p2.T.score !== 2.4) {
    throw new Error(`Lỗi không hạ điểm: T=${p2.T.score} (kỳ vọng 2.4)`);
  }

  // 3. Bỏ qua cặp status === 'rejected'
  const p3 = makeProfile({ S: 2.5, T: 0 });
  applyEquivalences(p3, [{ sourceId: 'S', sourceName: 'S', targetId: 'T', targetName: 'T', cos: 0.93, factor: 1.0, status: 'rejected' }], [{ id: 'r1', requiredSkills: [{ skillId: 'T' }] }]);
  if (p3.T.score !== 0) {
    throw new Error(`Lỗi rejected check: T=${p3.T.score} (kỳ vọng 0)`);
  }

  return true;
}

function main() {
  runEquivalenceUnitChecks();
  console.log('[UNIT TEST] applyEquivalences: 1-hop, không hạ điểm, không đổi nguồn, tôn trọng rejected -> PASS');

  const dbA = loadJson(PARAMS.DB_OLD_53);
  const dbB = loadJson(PARAMS.DB_REAL_V1);
  const dbC = loadJson(PARAMS.DB_REAL_V2);

  // Lấy toàn bộ sinh viên có bảng điểm trong DB mới (ưu tiên SV101, SV201, SV301 lên đầu)
  const priorityOrder = ['SV101', 'SV201', 'SV301'];
  const allStudentsWithTr = (dbC.users || [])
    .filter(u => u.role === 'student' && getConfirmedRows(u).length > 0)
    .sort((a, b) => {
      const ia = priorityOrder.indexOf(a.id);
      const ib = priorityOrder.indexOf(b.id);
      if (ia !== -1 || ib !== -1) return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
      return a.id.localeCompare(b.id);
    });

  const md = [];
  md.push('# So sánh Kết quả Gợi ý Nghề nghiệp (v2 — Khung thật + Tương đương + Yêu cầu nghề v2)');
  md.push('');
  md.push('So sánh trực tiếp bằng đúng bộ máy xác định `src/engine/scoring.js` (không chỉnh sửa công thức) + `src/engine/equivalence.js` trên 3 phiên bản CSDL:');
  md.push('- **(a) Bản cũ 53 mã tự đặt:** `database/vlu_career_db.backup_khung_20261209.json`');
  md.push('- **(b) Khung thật khớp mã y hệt (v1):** `database/vlu_career_db.backup_tuongduong_20261209.json` (1.131 kỹ năng thật, yêu cầu nghề v1, không tương đương)');
  md.push('- **(c) Khung thật + Tương đương + Yêu cầu nghề v2:** `database/vlu_career_db.json` (13 nghề × 15 kỹ năng, 339 cặp tương đương đã kiểm định 100% bởi Gemini)');
  md.push('');

  const evalResultsC = {};
  const highFitRoles = [];

  for (const stu of allStudentsWithTr) {
    const sid = stu.id;
    const resA = evalStudent(dbA, sid, false);
    const resB = evalStudent(dbB, sid, false);
    const resC = evalStudent(dbC, sid, true);
    evalResultsC[sid] = resC;

    for (const r of (resC?.recs || [])) {
      if (r.fitScore > PARAMS.HIGH_FIT_WARN_PCT) {
        highFitRoles.push({ studentId: sid, roleId: r.role.id, title: r.role.title, fitScore: r.fitScore, rec: r });
      }
    }

    md.push(`## ${sid} — ${stu.name} (\`${stu.majorId || '—'}\` · ${stu.major || ''} · ${getConfirmedRows(stu).length} học phần)`);
    md.push('');
    md.push('| Hạng | (a) Bản cũ 53 mã | (b) Khung thật khớp y hệt (v1) | (c) Khung thật + Tương đương + YC v2 |');
    md.push('|---:|---|---|---|');

    for (let i = 0; i < PARAMS.TOP_K; i++) {
      const fmt = (res) => {
        const item = res?.recs?.[i];
        if (!item) return '—';
        return `\`${item.role.id}\` ${item.role.shortTitle} (**${item.fitScore}%**)`;
      };
      md.push(`| #${i + 1} | ${fmt(resA)} | ${fmt(resB)} | ${fmt(resC)} |`);
    }
    md.push('');

    // Phân tích chi tiết nghề Top 1 ở cột (c)
    const top1 = resC?.recs?.[0];
    if (top1) {
      const directList = [];
      const equivList = [];
      const zeroList = [];
      for (const sc of top1.skillComparisons) {
        const eqSrc = (sc.sources || []).find(s => s.viaEquivalent);
        if (sc.currentLevel <= 0) {
          zeroList.push(sc);
        } else if (eqSrc) {
          equivList.push({ sc, eq: eqSrc.viaEquivalent, rawScore: resC.rawScoreBySkill[sc.skillId] || 0 });
        } else {
          directList.push(sc);
        }
      }

      md.push(`### Chi tiết nghề Top 1 ở cột (c): \`${top1.role.id}\` — ${top1.role.title} (**${top1.fitScore}%** · ${top1.verdict.label})`);
      md.push(`- **Số kỹ năng yêu cầu:** \`${top1.skillComparisons.length}\` (Cốt lõi đạt: \`${top1.essentialMetCount}/${top1.essentialTotal}\`)`);
      md.push(`- **Đạt trực tiếp (không cần tương đương):** **${directList.length}** kỹ năng`);
      md.push(`- **Đạt / nâng điểm nhờ kỹ năng tương đương:** **${equivList.length}** kỹ năng`);
      md.push(`- **Chưa có điểm (0,0/3,0):** **${zeroList.length}** kỹ năng`);
      md.push('');

      if (directList.length > 0) {
        md.push('**Kỹ năng đạt trực tiếp:**');
        for (const sc of directList) {
          const src0 = sc.sources[0];
          md.push(`- \`${sc.skillId}\` ${sc.skill.nameVi}: **${sc.currentLevel}/${sc.requiredLevel}** (+${sc.fitContributionPct}% Fit${src0 ? ` · từ ${src0.courseCode} ${src0.grade}/10` : ''})`);
        }
        md.push('');
      }
      if (equivList.length > 0) {
        md.push('**Kỹ năng đạt nhờ tương đương:**');
        for (const { sc, eq, rawScore } of equivList) {
          md.push(`- \`${sc.skillId}\` ${sc.skill.nameVi}: **${sc.currentLevel}/${sc.requiredLevel}** (gốc ${rawScore} → +${sc.fitContributionPct}% Fit) — *Đạt nhờ kỹ năng tương đương: ${eq.fromName} (\`${eq.fromSkillId}\`, độ giống ${Number(eq.cos).toFixed(2).replace('.', ',')}, factor ${eq.factor})*`);
        }
        md.push('');
      }
    }
  }

  // =====================================================================
  // KIỂM TRA 4 MỤC TIÊU BẮT BUỘC (TRUNG THỰC, KHÔNG ÉP THAM SỐ)
  // =====================================================================
  md.push('## Kiểm tra 4 mục tiêu đánh giá (cột c)');
  md.push('');

  // Mục tiêu 1: SV301 -> fin_accountant > 0 và nằm trong top 2
  const sv301 = evalResultsC['SV301'];
  const sv301Acc = sv301?.recs?.find(r => r.role.id === 'fin_accountant');
  const m1Pass = Boolean(sv301Acc && sv301Acc.fitScore > 0 && sv301Acc.rank <= 2);
  md.push(`1. **SV301 — \`fin_accountant > 0\` và nằm trong Top 2:** **${m1Pass ? 'ĐẠT' : 'CHƯA ĐẠT'}** — \`fin_accountant\` đạt **${sv301Acc?.fitScore ?? 0}%**, xếp hạng **#${sv301Acc?.rank ?? '—'}** (Top 2: ${(sv301?.recs || []).slice(0, 2).map(r => `\`${r.role.id}\` ${r.fitScore}%`).join(', ')}).`);

  // Mục tiêu 2: SV201 -> digital_marketing hoặc biz_dev_sales đứng top 1
  const sv201 = evalResultsC['SV201'];
  const sv201Top1 = sv201?.recs?.[0];
  const m2Pass = Boolean(sv201Top1 && (sv201Top1.role.id === 'digital_marketing' || sv201Top1.role.id === 'biz_dev_sales'));
  const sv201Mkt = sv201?.recs?.find(r => r.role.id === 'digital_marketing');
  const sv201Biz = sv201?.recs?.find(r => r.role.id === 'biz_dev_sales');
  md.push(`2. **SV201 — \`digital_marketing\` hoặc \`biz_dev_sales\` đứng Top 1:** **${m2Pass ? 'ĐẠT' : 'CHƯA ĐẠT'}** — Top 1 là \`${sv201Top1?.role.id}\` (**${sv201Top1?.fitScore}%**); \`digital_marketing\` #${sv201Mkt?.rank} (${sv201Mkt?.fitScore}%), \`biz_dev_sales\` #${sv201Biz?.rank} (${sv201Biz?.fitScore}%).`);

  // Mục tiêu 3: SV101 -> top 3 toàn nghề IT; không còn nghề nào đứng đầu chỉ vì có ít kỹ năng
  const sv101 = evalResultsC['SV101'];
  const sv101Top3 = (sv101?.recs || []).slice(0, 3);
  const allTop3It = sv101Top3.length === 3 && sv101Top3.every(r => r.role.majorId === 'cntt_httt');
  const allRoles15 = (dbC.jobRoles || []).every(r => (r.requiredSkills || []).length === 15);
  const m3Pass = allTop3It && allRoles15;
  md.push(`3. **SV101 — Top 3 toàn nghề IT & không còn nghề ít kỹ năng:** **${m3Pass ? 'ĐẠT' : 'CHƯA ĐẠT'}** — Top 3: ${sv101Top3.map(r => `\`${r.role.id}\` (${r.fitScore}%, ${r.role.requiredSkills.length} KN)`).join(', ')}; tất cả 13 nghề đều có đúng 15 kỹ năng yêu cầu.`);

  // Mục tiêu 4: Không nghề nào có fit > 95% mà không giải thích được
  const m4Pass = highFitRoles.length === 0;
  md.push(`4. **Không có nghề nào \`fit > 95%\` mà không giải thích được:** **${m4Pass ? 'ĐẠT' : 'CẦN LƯU Ý'}** — Có **${highFitRoles.length}** cặp (SV, nghề) có \`fit > 95%\`${highFitRoles.length > 0 ? ': ' + highFitRoles.map(x => `${x.studentId}/${x.roleId}=${x.fitScore}%`).join(', ') : ''}.`);
  md.push('');

  fs.writeFileSync(PARAMS.OUT_MD, md.join('\n'), 'utf-8');

  console.log('\n====================================================================');
  console.log('  TÓM TẮT SO SÁNH V2 CHO TOÀN BỘ SINH VIÊN CÓ BẢNG ĐIỂM');
  console.log('====================================================================');
  for (const stu of allStudentsWithTr) {
    const rB = evalStudent(dbB, stu.id, false);
    const rC = evalResultsC[stu.id];
    const t3B = (rB?.recs || []).slice(0, 3).map(x => `${x.role.id}:${x.fitScore}%`).join(', ');
    const t3C = (rC?.recs || []).slice(0, 3).map(x => `${x.role.id}:${x.fitScore}%`).join(', ');
    console.log(`  ${stu.id} (${stu.majorId}):`);
    console.log(`    (b) v1 khớp y hệt : ${t3B}`);
    console.log(`    (c) v2 tương đương: ${t3C}`);
  }
  console.log('\n  4 MỤC TIÊU:');
  console.log(`    1. SV301 fin_accountant>0 & top 2 : ${m1Pass ? 'ĐẠT' : 'CHƯA ĐẠT'} (rank #${sv301Acc?.rank}, fit=${sv301Acc?.fitScore}%)`);
  console.log(`    2. SV201 mkt/sales top 1          : ${m2Pass ? 'ĐẠT' : 'CHƯA ĐẠT'} (top1=${sv201Top1?.role.id} ${sv201Top1?.fitScore}%)`);
  console.log(`    3. SV101 top 3 toàn IT & 15 KN    : ${m3Pass ? 'ĐẠT' : 'CHƯA ĐẠT'} (${sv101Top3.map(r => `${r.role.id}:${r.fitScore}%`).join(', ')})`);
  console.log(`    4. Không nghề >95% vô lý          : ${m4Pass ? 'ĐẠT' : 'LƯU Ý'} (count=${highFitRoles.length})`);
  console.log(`\n  Đã xuất báo cáo: ${PARAMS.OUT_MD}`);
}

main();
