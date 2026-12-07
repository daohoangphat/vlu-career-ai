// Tầng Xử lý Ngôn ngữ Tự nhiên, Khớp mờ Levenshtein & Ẩn danh PII cho Bảng điểm (Transcript NLP & Fuzzy Parser)
// Tách biệt hoàn toàn thuật toán phân tích cú pháp bảng điểm 8 cột VLU, tự sửa lỗi ký tự OCR và lọc bỏ PII.

import {
  VLU_COURSE_CODE_ALIASES,
  KNOWN_VLU_COURSE_TITLES,
  LETTER_GRADE_TO_10
} from '../data/vlu_transcript_dict.js';
import {
  PII_REDACTION_REGEX,
  VLU_PORTAL_HEADER_REGEX
} from '../data/rag_knowledge_config.js';

export function normalizeViText(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Kiểm tra môn điều kiện (*) của VLU (GDQP / Thể chất / 0 tín chỉ / Miễn trừ) không cộng vào GPA tích lũy
 */
export function isConditionalVluCourse(code, name = '', credits = 3) {
  const c = String(code || '').trim().toUpperCase();
  const n = normalizeViText(name);
  if (Number(credits) === 0) return true;
  if (/^\d{2}(NAD|PE[A-Z]{1,2})\d+/i.test(c)) return true;
  if (c === '71ENG010000' || c === '71ENG010012') return true;
  if (/\b(gdqp|quan su|the chat|futsal|boi loi|co vua|bong ro|bong chuyen|cau long|vo thuat|aerobic)\b/.test(n)) return true;
  return false;
}

export function isLikelyUniversityCourseCode(token) {
  return /^(71[A-Z]{3,4}\d{4,7}|\d{2}[A-Z]{2,5}\d{4,6}|[A-Z]{2,5}\d{3,6})$/i.test(token);
}

export function buildCourseLookupWithAliases(courses) {
  const map = {};
  for (const c of (courses || [])) {
    map[c.code.toUpperCase()] = c;
  }
  for (const [aliasCode, targetCode] of Object.entries(VLU_COURSE_CODE_ALIASES)) {
    if (!map[aliasCode] && map[targetCode]) {
      map[aliasCode] = map[targetCode];
    }
  }
  return map;
}

/**
 * Sửa lỗi nhầm ký tự OCR phổ biến trên mã học phần Đại học Văn Lang (vd: 711TBS10103 -> 71ITBS10103)
 */
export function healVluCourseCode(rawToken) {
  let s = String(rawToken || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');

  if (s.length < 5 || s.length > 13) return s;

  if (/^[7ZT][1IL7][A-Z0-9]{7,10}$/.test(s)) {
    s = '71' + s.slice(2);
  }

  if (s.startsWith('71') && s.length >= 9 && s.length <= 12) {
    s = s.replace(/^71[1LI](T|S)/, '71I$1');
    s = s.replace(/^71P0L/, '71POL');
    s = s.replace(/^7155K/, '71SSK');
    s = s.replace(/^715SK/, '71SSK');
    s = s.replace(/^71SSK[I1L]/, '71SSK1');

    const is3LetterPrefix = /^71(ENG|NAD|SSK)/.test(s);
    const digitStart = is3LetterPrefix ? 5 : 6;
    if (s.length > digitStart) {
      const prefix = s.slice(0, digitStart);
      const digits = s.slice(digitStart)
        .replace(/O/g, '0')
        .replace(/[IL]/g, '1')
        .replace(/Z/g, '2')
        .replace(/A/g, '4')
        .replace(/S/g, '5')
        .replace(/G/g, '6')
        .replace(/B/g, '8');
      s = prefix + digits;
    }
  }

  return s;
}

/**
 * Thuật toán khoảng cách chỉnh sửa Levenshtein phục vụ khớp mờ mã học phần VLU bị mất ký tự do OCR
 */
export function levenshteinDistance(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

export function snapToKnownVluCode(candidateCode, lineNameHint = '', courses = []) {
  const code = String(candidateCode || '').toUpperCase();
  if (!code) return code;
  if (KNOWN_VLU_COURSE_TITLES[code]) return code;
  if ((courses || []).some(c => c.code.toUpperCase() === code)) return code;
  if (!code.startsWith('71') || code.length < 9) return code;

  const catalog = { ...KNOWN_VLU_COURSE_TITLES };
  for (const c of (courses || [])) {
    catalog[c.code.toUpperCase()] = c.name;
  }

  const normHint = normalizeViText(lineNameHint);
  let bestCode = null;
  let bestScore = -1;

  for (const [knownCode, knownName] of Object.entries(catalog)) {
    if (!knownCode.startsWith('71')) continue;
    const dist = levenshteinDistance(code, knownCode);
    if (dist > 2) continue;

    let score = (3 - dist) * 10;
    if (normHint) {
      const normKnown = normalizeViText(knownName);
      if (normHint.includes(normKnown) || normKnown.includes(normHint)) {
        score += 25;
      } else {
        const words = normKnown.split(' ').filter(w => w.length >= 3);
        const hits = words.filter(w => normHint.includes(w)).length;
        score += hits * 6;
      }
    }
    if (dist === 1 && knownCode.startsWith(code)) {
      score += 15;
    }

    if (score > bestScore && (dist <= 1 || normHint.length >= 4)) {
      bestScore = score;
      bestCode = knownCode;
    }
  }

  return bestCode || code;
}

export function mergeExtractedCourseLists(primaryRows, secondaryRows) {
  const out = [...(primaryRows || [])];
  const seen = new Set(out.map(r => r.code));
  for (const r of (secondaryRows || [])) {
    if (!seen.has(r.code)) {
      seen.add(r.code);
      out.push(r);
    }
  }
  return out;
}

/**
 * Chuẩn hóa danh sách JSON môn học do Google Gemini Vision trả về (giữ đủ 100% môn học)
 */
export function normalizeVisionCourseRows(rawArr, courses) {
  const courseMap = buildCourseLookupWithAliases(courses);
  const rows = [];
  const seen = new Map();
  let retakenUpdatedCount = 0;

  for (const item of rawArr) {
    const rawNameHint = String(item.name || '').trim();
    const rawCode = snapToKnownVluCode(healVluCourseCode(String(item.code || '').trim()), rawNameHint, courses);
    if (!rawCode) continue;

    const rawCredits = item.credits === 0 || item.credits === '0' ? 0 : Number(item.credits);
    const gradeStr = String(item.grade ?? '').trim().toUpperCase();

    let rowStatus = item.rowStatus || 'graded';
    let cleanGrade = null;

    if (gradeStr === 'MT' || rowStatus === 'exempt') {
      rowStatus = 'exempt';
      cleanGrade = null;
    } else if (gradeStr === 'VT' || rowStatus === 'absent') {
      rowStatus = 'absent';
      cleanGrade = null;
    } else if (item.grade === null || item.grade === undefined || gradeStr === '' || Number.isNaN(Number(item.grade))) {
      rowStatus = 'in_progress';
      cleanGrade = null;
    } else {
      cleanGrade = Math.max(0, Math.min(10, +Number(item.grade).toFixed(1)));
      rowStatus = rawCredits === 0 ? 'zero_credit' : 'graded';
    }

    const matched = courseMap[rawCode] || null;
    const cleanName = KNOWN_VLU_COURSE_TITLES[rawCode] || (matched && matched.code.toUpperCase() === rawCode ? matched.name : rawNameHint || rawCode);
    const cleanCredits = rawCredits === 0
      ? 0
      : Math.max(1, Math.min(10, Math.round(rawCredits || matched?.credits || 3)));

    if (seen.has(rawCode)) {
      const idx = seen.get(rawCode);
      const prev = rows[idx];
      if (cleanGrade !== null && (prev.grade === null || cleanGrade >= prev.grade)) {
        if (prev.grade !== null && cleanGrade > prev.grade) {
          prev.name = cleanName.includes('Cải thiện') ? cleanName : `${cleanName} (Học cải thiện từ ${prev.grade})`;
          retakenUpdatedCount++;
        }
        prev.grade = cleanGrade;
        prev.rowStatus = cleanCredits === 0 ? 'zero_credit' : 'graded';
        prev.needsReview = false;
      }
      continue;
    }

    seen.set(rawCode, rows.length);
    rows.push({
      code: rawCode,
      name: cleanName,
      credits: cleanCredits,
      grade: cleanGrade,
      rowStatus,
      needsReview: false
    });
  }

  const warnings = [];
  if (retakenUpdatedCount > 0) {
    warnings.push(`Đã tự động gộp ${retakenUpdatedCount} môn học lại / cải thiện điểm sang mức điểm cao nhất.`);
  }
  return { rows, warnings };
}

/**
 * Phân tích văn bản bảng điểm (giữ lại ĐẦY ĐỦ 100% các môn học trên bảng điểm, bao gồm MT, VT, 0 TC và môn Đang học)
 */
export function parseTranscriptTextFromPDF(fullText, courses) {
  const courseMap = buildCourseLookupWithAliases(courses);
  const allKnownEntries = [
    ...(courses || []).map(c => ({ code: c.code.toUpperCase(), name: c.name, credits: c.credits, normName: normalizeViText(c.name) })),
    ...Object.entries(KNOWN_VLU_COURSE_TITLES).map(([code, name]) => ({ code, name, credits: 3, normName: normalizeViText(name) }))
  ];

  const rawLines = String(fullText || '')
    .split(/\r?\n/)
    .map(l => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  let piiStrippedCount = 0;
  let retakenCount = 0;
  const rows = [];
  const seenCodes = new Map();
  const warnings = [];

  for (let i = 0; i < rawLines.length; i++) {
    let line = rawLines[i];
    const normLine = normalizeViText(line);

    if (PII_REDACTION_REGEX.test(normLine)) {
      piiStrippedCount++;
      continue;
    }
    if (VLU_PORTAL_HEADER_REGEX.test(normLine)) {
      continue;
    }

    let extractedCode = '';
    let matchedRawToken = '';
    const tokens = line.split(/\s+/);
    for (const tk of tokens.slice(0, 5)) {
      const cleanedTk = tk.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '');
      const healed = healVluCourseCode(cleanedTk);
      if (isLikelyUniversityCourseCode(healed)) {
        extractedCode = healed;
        matchedRawToken = tk;
        break;
      }
    }

    if (!extractedCode) {
      for (const item of allKnownEntries) {
        if (item.normName.length >= 6 && normLine.includes(item.normName)) {
          extractedCode = item.code;
          break;
        }
      }
    }

    if (!extractedCode) continue;

    if (i + 1 < rawLines.length) {
      const nextLine = rawLines[i + 1];
      const normNext = normalizeViText(nextLine);
      const nextHasCode = nextLine.split(/\s+/).slice(0, 4).some(tk => isLikelyUniversityCourseCode(healVluCourseCode(tk)));
      if (!nextHasCode && !VLU_PORTAL_HEADER_REGEX.test(normNext) && !PII_REDACTION_REGEX.test(normNext) && nextLine.length <= 45) {
        line = `${line} ${nextLine}`;
        i++;
      }
    }

    let remainder = line;
    if (matchedRawToken) {
      const idx = remainder.indexOf(matchedRawToken);
      if (idx >= 0) {
        remainder = remainder.slice(idx + matchedRawToken.length).trim();
      }
    } else {
      remainder = remainder.replace(/^\d{1,2}\s+/, '').trim();
    }

    extractedCode = snapToKnownVluCode(extractedCode, remainder, courses);
    const matchedCourse = courseMap[extractedCode] || null;

    const cleanForNums = remainder
      .replace(/\(AV\d\)/gi, ' ')
      .replace(/\bGDQP\d\b/gi, ' ');

    const rawNums = [...cleanForNums.matchAll(/(?:^|\s)(\d{1,3}(?:[.,]\d{1,2})?)(?=\s|$|[A-DF✓✗×])/gi)]
      .map(m => ({
        raw: m[1],
        val: parseFloat(m[1].replace(',', '.')),
        hasDecimal: /[.,]/.test(m[1]),
        index: m.index
      }))
      .filter(n => !Number.isNaN(n.val));

    for (let k = 0; k < rawNums.length; k++) {
      const cur = rawNums[k];
      const nxt = rawNums[k + 1];
      const prv = rawNums[k - 1];
      if (!cur.hasDecimal && cur.val >= 40 && cur.val <= 100 && nxt && nxt.val <= 4.0) {
        if (Math.abs((cur.val / 10) * 0.4 - nxt.val) <= 0.35) {
          cur.val = +(cur.val / 10).toFixed(1);
          cur.hasDecimal = true;
        }
      }
      if (!cur.hasDecimal && cur.val >= 100 && cur.val <= 400 && prv && prv.val <= 10.0) {
        if (Math.abs(prv.val * 0.4 - cur.val / 100) <= 0.35) {
          cur.val = +(cur.val / 100).toFixed(2);
          cur.hasDecimal = true;
        }
      }
    }

    const numTokens = rawNums.filter(n => n.val >= 0 && n.val <= 10);

    let grade = null;
    let credits = matchedCourse ? matchedCourse.credits : 3;
    let rowStatus = 'graded';

    const hasMT = /\bMT\b/i.test(remainder) && !/\b\d{1,2}[.,]\d{1,2}\b/.test(cleanForNums);
    const hasVT = /\bVT\b/i.test(remainder) && !/\b\d{1,2}[.,]\d{1,2}\b/.test(cleanForNums);

    if (hasMT) {
      rowStatus = 'exempt';
      grade = null;
      if (numTokens.length >= 1 && Number.isInteger(numTokens[0].val)) credits = numTokens[0].val;
    } else if (hasVT) {
      rowStatus = 'absent';
      grade = null;
      if (numTokens.length >= 1 && Number.isInteger(numTokens[0].val)) credits = numTokens[0].val;
    } else if (numTokens.length >= 3) {
      const n3 = numTokens[numTokens.length - 1];
      const n2 = numTokens[numTokens.length - 2];
      const n1 = numTokens[numTokens.length - 3];

      const isVlu10And4Pair = n3.val <= 4.0 && n2.val <= 10.0 && (Math.abs(n2.val * 0.4 - n3.val) <= 0.4 || (n2.hasDecimal && n3.hasDecimal));
      if (isVlu10And4Pair) {
        if (Number.isInteger(n1.val) && n1.val >= 0 && n1.val <= 10) {
          credits = n1.val;
        }
        grade = n2.val;
        rowStatus = credits === 0 ? 'zero_credit' : 'graded';
      } else {
        if (Number.isInteger(n2.val) && n2.val >= 0 && n2.val <= 10) credits = n2.val;
        grade = n3.val;
        rowStatus = credits === 0 ? 'zero_credit' : 'graded';
      }
    } else if (numTokens.length === 2) {
      const first = numTokens[0];
      const second = numTokens[1];
      if (second.hasDecimal && second.val <= 4.0 && Math.abs(first.val * 0.4 - second.val) <= 0.25 && (first.hasDecimal || first.val >= 5)) {
        grade = first.val;
      } else {
        if (Number.isInteger(first.val) && first.val >= 0 && first.val <= 10) {
          credits = first.val;
        }
        grade = second.val;
        rowStatus = credits === 0 ? 'zero_credit' : 'graded';
      }
    } else if (numTokens.length === 1) {
      const only = numTokens[0];
      const letterAtEnd = remainder.match(/\b(A\+|A|B\+|B|C\+|C|D\+|D|F)\s*$/i);
      if (only.hasDecimal) {
        grade = only.val;
      } else if (letterAtEnd) {
        credits = only.val >= 0 && only.val <= 10 ? only.val : credits;
        grade = LETTER_GRADE_TO_10[letterAtEnd[1].toUpperCase()] ?? null;
        rowStatus = credits === 0 ? 'zero_credit' : 'graded';
      } else {
        credits = only.val >= 0 && only.val <= 10 ? only.val : credits;
        grade = null;
        rowStatus = 'in_progress';
      }
    } else {
      const letterMatch = remainder.match(/\b(A\+|A|B\+|B|C\+|C|D\+|D|F)\s*$/i);
      if (letterMatch) {
        grade = LETTER_GRADE_TO_10[letterMatch[1].toUpperCase()] ?? null;
      } else {
        rowStatus = 'in_progress';
        grade = null;
      }
    }

    let extractedName = KNOWN_VLU_COURSE_TITLES[extractedCode] || (matchedCourse && matchedCourse.code.toUpperCase() === extractedCode ? matchedCourse.name : '');
    if (!extractedName) {
      extractedName = remainder
        .replace(/\s+\d{1,2}(?:[.,]\d{1,2})?\s+\d{1,2}[.,]\d{1,2}(?:\s+[A-DF]\+?)?.*$/i, '')
        .replace(/\s+\d{1,2}\s+\d{1,2}(?:[.,]\d{1,2})?(?:\s+[A-DF]\+?)?.*$/i, '')
        .replace(/\s+\d{1,2}\s+(?:MT|VT).*$/i, '')
        .replace(/\s+\d{1,2}\s*$/, '')
        .replace(/\b(A\+|B\+|C\+|D\+)\b/g, ' ')
        .replace(/[✓✔✗✘×]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim() || (matchedCourse ? matchedCourse.name : extractedCode);
    }

    const codeKey = extractedCode.toUpperCase();
    if (seenCodes.has(codeKey)) {
      const idx = seenCodes.get(codeKey);
      const existing = rows[idx];
      if (grade !== null && (existing.grade === null || grade >= existing.grade)) {
        if (existing.grade !== null && grade > existing.grade) {
          existing.name = extractedName.includes('Cải thiện') ? extractedName : `${extractedName} (Học cải thiện từ ${existing.grade})`;
          retakenCount++;
        }
        existing.grade = +grade.toFixed(1);
        existing.rowStatus = credits === 0 ? 'zero_credit' : 'graded';
        existing.needsReview = false;
      }
      continue;
    }

    seenCodes.set(codeKey, rows.length);
    rows.push({
      code: codeKey,
      name: extractedName,
      credits: credits === 0 ? 0 : Math.max(1, Math.min(10, Math.round(credits))),
      grade: grade === null ? null : Math.max(0, Math.min(10, +grade.toFixed(1))),
      rowStatus,
      needsReview: extractedName === codeKey
    });
  }

  if (retakenCount > 0) {
    warnings.push(`Đã tự động cập nhật điểm cải thiện cao nhất cho ${retakenCount} môn học lại.`);
  }

  return { rows, piiStrippedCount, warnings };
}
