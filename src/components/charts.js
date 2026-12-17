// Biểu đồ SVG trực quan chuẩn Editorial — không phụ thuộc thư viện ngoài:
// 1. Radar Chart 6 miền năng lực đa ngành (Hồ sơ sinh viên vs Chuẩn nghề mục tiêu)
// 2. Thanh đối chiếu năng lực với vạch mục tiêu cam

export function renderRadarChart(domainScores, size = 320) {
  if (!domainScores || domainScores.length === 0) return '';
  const vbW = size + 130;
  const vbH = size + 40;
  const cx = vbW / 2;
  const cy = vbH / 2;
  const maxR = size * 0.34;
  const n = domainScores.length;
  const levels = [1, 2, 3];
  const uid = `radar_${Math.round(size)}_${n}`;

  const angleFor = (idx) => (Math.PI * 2 * idx) / n - Math.PI / 2;

  const polar = (idx, value) => {
    const angle = angleFor(idx);
    const r = (Math.min(3, Math.max(0, value)) / 3) * maxR;
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  };

  // Lưới đa giác 3 mức (1, 2, 3) kèm thang số đặt gọn giữa góc phần tư trên-phải (không đè lên đỉnh trên)
  const tickAngle = -Math.PI / 2 + Math.PI / 6;
  const gridPolygons = levels.map(lv => {
    const pts = domainScores.map((_, i) => {
      const p = polar(i, lv);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(' ');
    const rTick = (lv / 3) * maxR * Math.cos(Math.PI / 6) - 8;
    const tx = cx + rTick * Math.cos(tickAngle);
    const ty = cy + rTick * Math.sin(tickAngle);
    return `
      <polygon points="${pts}" fill="${lv === 3 ? 'rgba(148,163,184,0.04)' : 'none'}" stroke="var(--chart-grid)" stroke-width="1" />
      <text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-size="11.5" font-weight="600" style="fill:var(--text-muted);">${lv}</text>
    `;
  }).join('');

  // Trục và nhãn đặt tách biệt rõ ràng bên ngoài đỉnh lục giác (không bao giờ đè lên điểm dữ liệu hay số thang)
  const axes = domainScores.map((d, i) => {
    const outer = polar(i, 3);
    let lx = outer.x;
    let lyTitle = outer.y;
    let lyScore = outer.y;
    let anchor = 'middle';

    if (i === 0) {
      anchor = 'middle';
      lx = cx;
      lyTitle = outer.y - 30;
      lyScore = outer.y - 14;
    } else if (i === 3) {
      anchor = 'middle';
      lx = cx;
      lyTitle = outer.y + 18;
      lyScore = outer.y + 34;
    } else if (outer.x > cx) {
      anchor = 'start';
      lx = outer.x + 14;
      lyTitle = outer.y - 7;
      lyScore = outer.y + 9;
    } else {
      anchor = 'end';
      lx = outer.x - 14;
      lyTitle = outer.y - 7;
      lyScore = outer.y + 9;
    }

    return `
      <line x1="${cx}" y1="${cy}" x2="${outer.x.toFixed(1)}" y2="${outer.y.toFixed(1)}" stroke="var(--chart-grid)" stroke-width="1" />
      <text x="${lx.toFixed(1)}" y="${lyTitle.toFixed(1)}" text-anchor="${anchor}" dominant-baseline="middle"
        font-size="12" font-weight="700" style="fill:var(--heading);">${d.shortName}</text>
      <text x="${lx.toFixed(1)}" y="${lyScore.toFixed(1)}" text-anchor="${anchor}" dominant-baseline="middle"
        font-size="11.5" font-weight="700" style="fill:var(--blue);font-variant-numeric:tabular-nums;">${d.studentScore}/3</text>
    `;
  }).join('');

  // Đa giác chuẩn nghề mục tiêu (nét đứt đỏ VLU)
  const targetPts = domainScores.map((d, i) => {
    const p = polar(i, d.targetScore);
    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }).join(' ');

  // Đa giác năng lực sinh viên (gradient xanh mềm)
  const studentPts = domainScores.map((d, i) => {
    const p = polar(i, d.studentScore);
    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }).join(' ');

  const studentDots = domainScores.map((d, i) => {
    const p = polar(i, d.studentScore);
    return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.2" style="fill:var(--blue);stroke:var(--surface);" stroke-width="2" />`;
  }).join('');

  return `
    <div style="display:flex;flex-direction:column;align-items:center;width:100%;">
      <svg viewBox="0 0 ${vbW} ${vbH}" width="100%" style="max-width:${vbW}px;height:auto;overflow:visible;">
        <defs>
          <radialGradient id="${uid}_stu" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stop-color="#3B82F6" stop-opacity="0.14" />
            <stop offset="100%" stop-color="#2563EB" stop-opacity="0.30" />
          </radialGradient>
        </defs>
        ${gridPolygons}
        ${axes}
        <polygon points="${targetPts}" fill="rgba(200,16,46,0.07)" style="stroke:var(--vlu-red);" stroke-width="1.6" stroke-dasharray="5 3" />
        <polygon points="${studentPts}" fill="url(#${uid}_stu)" style="stroke:var(--blue);" stroke-width="2.2" stroke-linejoin="round" />
        ${studentDots}
      </svg>
      <div class="flex-center text-xs text-muted mt-1" style="gap:18px;">
        <span class="flex-center" style="gap:6px;">
          <span style="width:11px;height:11px;border-radius:3px;background:rgba(37,99,235,0.24);border:1.8px solid var(--blue);display:inline-block;"></span>
          Hồ sơ của bạn
        </span>
        <span class="flex-center" style="gap:6px;">
          <span style="width:14px;height:0;border-top:2px dashed var(--vlu-red);display:inline-block;"></span>
          Chuẩn nghề mục tiêu
        </span>
      </div>
    </div>
  `;
}

export function renderSkillRequirementBar(currentLevel, requiredLevel) {
  const curPct = Math.min(100, (currentLevel / 3.0) * 100);
  const reqPct = Math.min(100, (requiredLevel / 3.0) * 100);
  const fillClass = currentLevel >= requiredLevel ? 'emerald' : (currentLevel >= requiredLevel * 0.7 ? '' : 'amber');
  return `
    <div class="bar-track" style="height:9px;width:100%;">
      <div class="bar-fill ${fillClass}" style="width:${curPct.toFixed(1)}%;"></div>
      <div class="bar-marker" style="left:${reqPct.toFixed(1)}%;" title="Mức yêu cầu nghề: ${requiredLevel}/3.0"></div>
    </div>
  `;
}
