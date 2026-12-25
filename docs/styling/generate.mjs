// Generates the graphics used by project/docs/styling.md
// Run: node project/docs/styling/generate.mjs   (writes the SVGs next to this file)
// Keep the colour values below in sync with §3 of styling.md.
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = process.argv[2] ?? dirname(fileURLToPath(import.meta.url));
mkdirSync(OUT, { recursive: true });

const FONT = "'Plus Jakarta Sans','Segoe UI',Arial,sans-serif";
const C = {
  navy50: '#EEF2F8', navy100: '#D6E0EE', navy200: '#AFC2DD', navy300: '#7F9CC6', navy400: '#4F74A8',
  navy500: '#2C5288', navy600: '#1E4273', navy700: '#13315C', navy800: '#0F2749', navy900: '#0A1B33', navy950: '#06101F',
  amb50: '#FEF6E9', amb100: '#FDEBCB', amb200: '#FAD79A', amb300: '#F7C46A', amb400: '#F2A93B',
  amb500: '#E08F1A', amb600: '#B87212', amb700: '#8A5300', amb800: '#6B4100', amb900: '#4A2D00',
  n0: '#FFFFFF', n25: '#F7F8FA', n50: '#F1F3F6', n100: '#E4E8EE', n200: '#CDD4DE', n300: '#AAB4C3',
  n400: '#8290A4', n500: '#627085', n600: '#4A5668', n700: '#364152', n800: '#222C3B', n900: '#0E1A2B',
  ok: '#17784F', ok50: '#E8F5EE', bad: '#C2362B', bad50: '#FCECEA',
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const t = (x, y, s, o = {}) =>
  `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${o.size ?? 13}" font-weight="${o.w ?? 500}" fill="${o.fill ?? C.n900}"${o.anchor ? ` text-anchor="${o.anchor}"` : ''}${o.ls ? ` letter-spacing="${o.ls}"` : ''}${o.style ? ` style="${o.style}"` : ''}>${esc(s)}</text>`;
const r = (x, y, w, h, o = {}) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(o.rx ?? 0, h / 2, w / 2)}" fill="${o.fill ?? 'none'}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.sw ?? 1}"` : ''}${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}${o.filter ? ` filter="${o.filter}"` : ''}/>`;
const svg = (w, h, body, defs = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">\n<defs>${defs}</defs>\n${r(0, 0, w, h, { rx: 16, fill: C.n0, stroke: C.n100 })}\n${body}\n</svg>\n`;
const header = (title, sub) => t(28, 40, title, { size: 20, w: 800 }) + (sub ? t(28, 62, sub, { size: 13, fill: C.n500 }) : '');
// The tick mark, drawn at (x,y) with size s
const tick = (x, y, s, color = C.amb400) =>
  `<path transform="translate(${x} ${y}) scale(${s / 100})" d="M26 53 Q35 59 42 70 Q55 47 76 30" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`;
const mark = (x, y, s, bg = C.navy700, fg = C.amb400) =>
  r(x, y, s, s, { rx: s * 0.24, fill: bg }) + tick(x, y, s, fg);

const isLight = (hex) => {
  const [R, G, B] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * R + 0.7152 * G + 0.0722 * B > 0.18;
};

/* ---------------- 1. palette ---------------- */
{
  let b = header('Colour tokens', 'Four brand colours, three scales, four semantic roles. ★ = the exact brand value.');
  const brand = [
    ['Trust Navy', '#13315C', 'navy-700', 'Primary actions, headers, selected state'],
    ['Tick Amber', '#F2A93B', 'amber-400', 'Accent: marked-for-review, highlights'],
    ['Ink', '#0E1A2B', 'neutral-900', 'Body text, headings'],
    ['Paper', '#F7F8FA', 'neutral-25', 'App background'],
  ];
  brand.forEach(([name, hex, tok, use], i) => {
    const x = 28 + i * 230, y = 84;
    b += r(x, y, 214, 150, { rx: 14, fill: hex, stroke: hex === '#F7F8FA' ? C.n200 : undefined });
    const fg = isLight(hex) ? C.n900 : C.n0;
    b += t(x + 16, y + 30, name, { size: 16, w: 700, fill: fg });
    b += t(x + 16, y + 50, `${hex} · ${tok}`, { size: 12, w: 600, fill: fg });
    b += t(x + 16, y + 132, use, { size: 11, w: 500, fill: fg });
  });
  const scales = [
    ['Navy', [['50', C.navy50], ['100', C.navy100], ['200', C.navy200], ['300', C.navy300], ['400', C.navy400], ['500', C.navy500], ['600', C.navy600], ['700★', C.navy700], ['800', C.navy800], ['900', C.navy900], ['950', C.navy950]]],
    ['Amber', [['50', C.amb50], ['100', C.amb100], ['200', C.amb200], ['300', C.amb300], ['400★', C.amb400], ['500', C.amb500], ['600', C.amb600], ['700', C.amb700], ['800', C.amb800], ['900', C.amb900]]],
    ['Neutral', [['0', C.n0], ['25★', C.n25], ['50', C.n50], ['100', C.n100], ['200', C.n200], ['300', C.n300], ['400', C.n400], ['500', C.n500], ['600', C.n600], ['700', C.n700], ['800', C.n800], ['900★', C.n900]]],
  ];
  scales.forEach(([name, sw], row) => {
    const y = 270 + row * 96;
    b += t(28, y + 36, name, { size: 14, w: 700 });
    sw.forEach(([step, hex], i) => {
      const x = 118 + i * 68;
      b += r(x, y, 64, 64, { rx: 8, fill: hex, stroke: C.n100 });
      const fg = isLight(hex) ? C.n900 : C.n0;
      b += t(x + 8, y + 20, step, { size: 12, w: 700, fill: fg });
      b += t(x + 8, y + 56, hex.toUpperCase(), { size: 9.5, w: 600, fill: fg });
    });
  });
  const y = 560;
  b += t(28, y + 36, 'Semantic', { size: 14, w: 700 });
  [['Success', C.ok, C.ok50, 'Correct answer, approved'], ['Danger', C.bad, C.bad50, 'Wrong answer, rejected'], ['Warning', C.amb700, C.amb50, 'Timer < 10 min, pending'], ['Info', C.navy500, C.navy50, 'Tips, announcements']]
    .forEach(([name, fg, bg, use], i) => {
      const x = 118 + i * 204;
      b += r(x, y, 194, 64, { rx: 10, fill: bg });
      b += r(x, y, 6, 64, { rx: 3, fill: fg });
      b += t(x + 18, y + 24, `${name}  ${fg}`, { size: 13, w: 700, fill: fg });
      b += t(x + 18, y + 46, use, { size: 11, fill: C.n700 });
    });
  b += t(28, 670, 'Contrast on white: Navy 12.9:1 · Ink 17:1 · neutral-500 5.0:1 · success 5.5:1 · danger 5.5:1 · amber-700 6.3:1 · amber-400 only 2.0:1, never use it for text on light surfaces.', { size: 12, w: 600, fill: C.n600 });
  writeFileSync(join(OUT, 'palette.svg'), svg(960, 700, b));
}

/* ---------------- 2. type scale ---------------- */
{
  let b = header('Type scale: Plus Jakarta Sans', 'Base 16px. Sizes in px / line-height. Mobile sizes in brackets where they change.');
  const rows = [
    ['display', 48, 56, 800, '-0.02em', 'Pass IBA without a calculator', '[36/44]'],
    ['h1', 36, 44, 700, '-0.02em', 'Mock Exam 3 results', '[30/38]'],
    ['h2', 28, 36, 700, '-0.01em', 'Topic breakdown', '[24/32]'],
    ['h3', 22, 30, 600, '-0.01em', 'Algebra · Linear equations', ''],
    ['h4', 18, 26, 600, '0', 'Section B: English', ''],
    ['question', 18, 30, 500, '0', 'If 3x + 2 = 11, what is the value of 6x − 1?', '[17/28]'],
    ['body', 16, 24, 400, '0', 'Your payment is being verified. You will get an email.', ''],
    ['body-sm', 14, 20, 400, '0', 'Access expires on 14 June 2027', ''],
    ['caption', 12, 16, 500, '0.01em', 'Last practised 2 days ago', ''],
    ['overline', 12, 16, 700, '0.08em', 'QUESTION 12 OF 90', ''],
  ];
  let y = 100;
  rows.forEach(([tok, size, lh, w, ls, sample, mob]) => {
    b += t(28, y + size * 0.35, tok, { size: 12, w: 700, fill: C.navy500 });
    b += t(28, y + size * 0.35 + 16, `${size}/${lh} · ${w} ${mob}`, { size: 11, fill: C.n500 });
    b += t(190, y + size * 0.4, sample, { size, w, ls: ls === '0' ? undefined : ls });
    y += Math.max(lh, 34) + 18;
  });
  b += r(28, y, 904, 1, { fill: C.n100 });
  b += t(28, y + 30, 'Numbers that change (timer, scores, counts) use tabular figures:', { size: 13, w: 600, fill: C.n700 });
  b += t(470, y + 32, '02:44:59    240 / 360', { size: 22, w: 700, fill: C.navy700, style: 'font-variant-numeric:tabular-nums' });
  writeFileSync(join(OUT, 'type-scale.svg'), svg(960, y + 60, b));
}

/* ---------------- 3. spacing, radius, elevation ---------------- */
{
  let b = header('Spacing, radius, elevation', 'Everything sits on a 4px grid.');
  b += t(28, 104, 'Spacing', { size: 14, w: 700 });
  const sp = [[1, 4], [2, 8], [3, 12], [4, 16], [5, 20], [6, 24], [8, 32], [10, 40], [12, 48], [16, 64], [20, 80], [24, 96]];
  sp.forEach(([k, px], i) => {
    const y = 124 + i * 26;
    b += t(28, y + 13, `space-${k}`, { size: 12, w: 600, fill: C.n700 });
    b += t(110, y + 13, `${px}px`, { size: 12, fill: C.n500 });
    b += r(160, y + 2, px * 2.2, 14, { rx: 3, fill: C.navy200 });
  });
  b += t(500, 104, 'Radius', { size: 14, w: 700 });
  [['xs', 4, 'Chips inside inputs'], ['sm', 6, 'Palette cells, tags'], ['md', 10, 'Buttons, inputs, options'], ['lg', 14, 'Cards, panels'], ['xl', 20, 'Dialogs, sheets'], ['full', 999, 'Pills, avatars']]
    .forEach(([k, px, use], i) => {
      const x = 500 + (i % 3) * 150, y = 124 + Math.floor(i / 3) * 110;
      b += r(x, y, 64, 64, { rx: Math.min(px, 32), fill: C.navy50, stroke: C.navy700, sw: 2 });
      b += t(x, y + 84, `radius-${k} · ${px === 999 ? '9999' : px}px`, { size: 12, w: 600 });
      b += t(x, y + 99, use, { size: 11, fill: C.n500 });
    });
  b += t(500, 380, 'Elevation (navy-tinted shadows, never pure black)', { size: 14, w: 700 });
  const sh = [['shadow-sm', 'url(#s1)', 'Cards at rest'], ['shadow-md', 'url(#s2)', 'Hover, dropdowns'], ['shadow-lg', 'url(#s3)', 'Dialogs, sheets']];
  sh.forEach(([k, f, use], i) => {
    const x = 500 + i * 150;
    b += r(x, 400, 120, 72, { rx: 14, fill: C.n0, filter: f });
    b += t(x + 12, 432, k, { size: 12, w: 700 });
    b += t(x + 12, 452, use, { size: 11, fill: C.n500 });
  });
  const defs =
    `<filter id="s1" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="1" stdDeviation="1.5" flood-color="#0E1A2B" flood-opacity="0.10"/></filter>` +
    `<filter id="s2" x="-30%" y="-30%" width="160%" height="180%"><feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#0E1A2B" flood-opacity="0.12"/></filter>` +
    `<filter id="s3" x="-40%" y="-40%" width="180%" height="200%"><feDropShadow dx="0" dy="12" stdDeviation="14" flood-color="#13315C" flood-opacity="0.22"/></filter>`;
  writeFileSync(join(OUT, 'spacing-radius-elevation.svg'), svg(960, 500, b, defs));
}

/* ---------------- 4. component states ---------------- */
{
  let b = header('Component states', 'State is never shown by colour alone: every state also has an icon, a shape or a label.');
  // Options
  b += t(28, 100, 'Answer option (A–D)', { size: 14, w: 700 });
  const opts = [
    ['Default', C.n0, C.n200, 1, C.n0, C.n700, C.n300, null],
    ['Hover', C.n50, C.n300, 1, C.n0, C.n700, C.n400, null],
    ['Selected', C.navy50, C.navy700, 2, C.navy700, C.n0, C.navy700, null],
    ['Correct (review)', C.ok50, C.ok, 2, C.ok, C.n0, C.ok, 'ok'],
    ['Your wrong answer', C.bad50, C.bad, 2, C.bad, C.n0, C.bad, 'bad'],
  ];
  opts.forEach(([label, bg, border, bw, chipBg, chipFg, chipStroke, icon], i) => {
    const y = 116 + i * 62;
    b += r(28, y, 420, 50, { rx: 10, fill: bg, stroke: border, sw: bw });
    b += r(42, y + 11, 28, 28, { rx: 8, fill: chipBg, stroke: chipStroke, sw: 1.5 });
    b += t(56, y + 30, 'B', { size: 13, w: 700, fill: chipFg, anchor: 'middle' });
    b += t(84, y + 30, 'x = 3', { size: 15, w: 500 });
    if (icon === 'ok') b += `<circle cx="420" cy="${y + 25}" r="10" fill="${C.ok}"/><path d="M414 ${y + 25} l4 4 l7 -8" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/>` + t(404, y + 30, 'Correct', { size: 11, w: 700, fill: C.ok, anchor: 'end' });
    if (icon === 'bad') b += `<circle cx="420" cy="${y + 25}" r="10" fill="${C.bad}"/><path d="M415 ${y + 20} l10 10 M425 ${y + 20} l-10 10" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>` + t(404, y + 30, 'Your answer', { size: 11, w: 700, fill: C.bad, anchor: 'end' });
    b += t(462, y + 30, label, { size: 12, w: 600, fill: C.n600 });
  });
  // Palette cells
  b += t(620, 100, 'Question palette cell', { size: 14, w: 700 });
  const cells = [
    ['Not answered', C.n0, C.n200, 1, C.n700, null],
    ['Answered', C.navy700, C.navy700, 1, C.n0, null],
    ['Marked for review', C.amb400, C.amb400, 1, C.n900, 'flag'],
    ['Answered + marked', C.navy700, C.navy700, 1, C.n0, 'flag'],
    ['Current', C.n0, C.navy500, 2, C.n900, 'ring'],
  ];
  cells.forEach(([label, bg, border, bw, fg, extra], i) => {
    const y = 116 + i * 62, x = 620;
    if (extra === 'ring') b += r(x - 4, y - 4, 52, 52, { rx: 10, stroke: C.navy500, sw: 2 });
    b += r(x, y, 44, 44, { rx: 6, fill: bg, stroke: border, sw: bw });
    b += t(x + 22, y + 28, '12', { size: 14, w: 700, fill: fg, anchor: 'middle' });
    if (extra === 'flag') b += `<path d="M${x + 32} ${y - 2} h12 v14 l-6 -4 l-6 4 z" fill="${bg === C.amb400 ? C.navy700 : C.amb400}" stroke="${C.n0}" stroke-width="1.5"/>`;
    b += t(x + 64, y + 27, label, { size: 12, w: 600, fill: C.n600 });
  });
  // Timer
  const ty = 450;
  b += t(28, ty, 'Timer', { size: 14, w: 700 });
  [['> 10 min', C.n50, C.n900, C.n200, '01:12:40'], ['≤ 10 min', C.amb100, C.amb800, C.amb400, '00:09:58'], ['≤ 2 min', C.bad, C.n0, C.bad, '00:01:47']]
    .forEach(([label, bg, fg, border, time], i) => {
      const x = 28 + i * 160;
      b += r(x, ty + 16, 140, 40, { rx: 999, fill: bg, stroke: border });
      b += `<circle cx="${x + 22}" cy="${ty + 36}" r="7" fill="none" stroke="${fg}" stroke-width="1.8"/><path d="M${x + 22} ${ty + 32} v4 l3 2" stroke="${fg}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
      b += t(x + 38, ty + 42, time, { size: 16, w: 700, fill: fg, style: 'font-variant-numeric:tabular-nums' });
      b += t(x + 4, ty + 74, label, { size: 11, w: 600, fill: C.n500 });
    });
  // Buttons
  b += t(520, ty, 'Buttons', { size: 14, w: 700 });
  const btn = [['Primary', C.navy700, C.n0, null, 92], ['Secondary', C.n0, C.navy700, C.navy700, 108], ['Ghost', 'none', C.navy700, null, 76], ['Destructive', C.bad, C.n0, null, 112]];
  let bx = 520;
  btn.forEach(([label, bg, fg, stroke, w]) => {
    b += r(bx, ty + 16, w, 40, { rx: 10, fill: bg, stroke: stroke ?? undefined, sw: 1.5 });
    b += t(bx + w / 2, ty + 41, label, { size: 14, w: 600, fill: fg, anchor: 'middle' });
    bx += w + 12;
  });
  b += t(520, ty + 74, 'Accent (amber) button: landing page hero CTA only.', { size: 11, w: 600, fill: C.n500 });
  // Status badges
  const sy = 560;
  b += t(28, sy, 'Status badges', { size: 14, w: 700 });
  const badges = [['Pending', C.amb50, C.amb700, '◷'], ['Approved', C.ok50, C.ok, '✓'], ['Rejected', C.bad50, C.bad, '✕'], ['Suspended', C.n800, C.n0, '⏸'], ['Expired', C.n100, C.n700, '–'],
    ['Safe', C.ok50, C.ok, '▲'], ['Borderline', C.amb50, C.amb700, '●'], ['Below', C.bad50, C.bad, '▼']];
  let x = 28;
  badges.forEach(([label, bg, fg, ic], i) => {
    if (i === 5) { x += 24; }
    const w = label.length * 7.4 + 38;
    b += r(x, sy + 16, w, 28, { rx: 999, fill: bg });
    b += t(x + 12, sy + 35, `${ic}  ${label}`, { size: 12, w: 700, fill: fg });
    x += w + 8;
  });
  b += t(28, sy + 66, 'Account states', { size: 11, fill: C.n500 });
  b += t(570, sy + 66, 'Cut-off predictor', { size: 11, fill: C.n500 });
  writeFileSync(join(OUT, 'component-states.svg'), svg(960, 650, b));
}

/* ---------------- 5. exam screen anatomy ---------------- */
{
  let b = header('Test-taking screen anatomy', 'Desktop (≥1024px) on the left, mobile (360px) on the right. Numbered callouts are explained in the doc.');
  const callout = (x, y, n) => `<circle cx="${x}" cy="${y}" r="11" fill="${C.amb400}" stroke="${C.n0}" stroke-width="2"/>` + t(x, y + 4.5, n, { size: 12, w: 800, anchor: 'middle' });
  // Desktop frame
  const X = 28, Y = 84, W = 820, H = 520;
  b += r(X, Y, W, H, { rx: 14, fill: C.n25, stroke: C.n200 });
  // header
  b += r(X, Y, W, 56, { rx: 14, fill: C.n0 }) + r(X, Y + 42, W, 14, { fill: C.n0 }) + r(X, Y + 56, W, 1, { fill: C.n100 });
  b += mark(X + 16, Y + 12, 32);
  b += t(X + 60, Y + 26, 'Mock Exam 3', { size: 14, w: 700 }) + t(X + 60, Y + 42, 'Section: Maths', { size: 11, fill: C.n500 });
  b += r(X + 560, Y + 12, 128, 32, { rx: 999, fill: C.n50, stroke: C.n200 });
  b += t(X + 624, Y + 33, '01:12:40', { size: 15, w: 700, anchor: 'middle', style: 'font-variant-numeric:tabular-nums' });
  b += r(X + 704, Y + 12, 100, 32, { rx: 10, fill: C.navy700 }) + t(X + 754, Y + 33, 'Submit', { size: 13, w: 600, fill: C.n0, anchor: 'middle' });
  b += callout(X + 560, Y + 12, '1');
  // question area
  const qx = X + 24, qy = Y + 80;
  b += r(qx, qy, 500, 410, { rx: 14, fill: C.n0, stroke: C.n100 });
  b += t(qx + 24, qy + 34, 'QUESTION 12 OF 90 · MATHS · ALGEBRA', { size: 11, w: 700, fill: C.n500, ls: '0.08em' });
  b += t(qx + 24, qy + 70, 'If 3x + 2 = 11, what is the value of 6x − 1?', { size: 17, w: 500 });
  b += callout(qx + 4, qy + 66, '2');
  ['A   15', 'B   17', 'C   18', 'D   20'].forEach((o, i) => {
    const oy = qy + 96 + i * 58, sel = i === 1;
    b += r(qx + 24, oy, 452, 46, { rx: 10, fill: sel ? C.navy50 : C.n0, stroke: sel ? C.navy700 : C.n200, sw: sel ? 2 : 1 });
    b += r(qx + 36, oy + 10, 26, 26, { rx: 7, fill: sel ? C.navy700 : C.n0, stroke: sel ? C.navy700 : C.n300 });
    b += t(qx + 49, oy + 28, o[0], { size: 12, w: 700, fill: sel ? C.n0 : C.n700, anchor: 'middle' });
    b += t(qx + 76, oy + 28, o.slice(4), { size: 15 });
  });
  b += callout(qx + 484, qy + 96, '3');
  b += r(qx + 24, qy + 340, 150, 34, { rx: 999, fill: C.n0, stroke: C.n200 }) + `<path d="M${qx + 40} ${qy + 348} h10 v16 l-5 -4 l-5 4 z" fill="${C.amb400}"/>` + t(qx + 58, qy + 362, 'Mark for review', { size: 12, w: 600 });
  b += t(qx + 190, qy + 362, 'Report question', { size: 12, w: 600, fill: C.n500 });
  b += callout(qx + 24, qy + 340, '4');
  b += r(qx + 290, qy + 340, 90, 34, { rx: 10, fill: C.n0, stroke: C.navy700, sw: 1.5 }) + t(qx + 335, qy + 362, '← Previous', { size: 12, w: 600, fill: C.navy700, anchor: 'middle' });
  b += r(qx + 390, qy + 340, 86, 34, { rx: 10, fill: C.navy700 }) + t(qx + 433, qy + 362, 'Next →', { size: 12, w: 600, fill: C.n0, anchor: 'middle' });
  b += callout(qx + 476, qy + 340, '5');
  // palette
  const px = X + 548, py = Y + 80;
  b += r(px, py, 248, 410, { rx: 14, fill: C.n0, stroke: C.n100 });
  b += t(px + 18, py + 30, 'Questions', { size: 14, w: 700 });
  b += callout(px + 244, py + 4, '6');
  ['All', 'Unanswered', 'Marked'].forEach((f, i) => {
    const fx = px + 18 + [0, 44, 138][i], w = [36, 86, 62][i];
    b += r(fx, py + 44, w, 26, { rx: 999, fill: i === 0 ? C.navy700 : C.n50 });
    b += t(fx + w / 2, py + 61, f, { size: 11, w: 600, fill: i === 0 ? C.n0 : C.n700, anchor: 'middle' });
  });
  for (let i = 0; i < 30; i++) {
    const cx = px + 18 + (i % 5) * 44, cy = py + 86 + Math.floor(i / 5) * 44, n = i + 1;
    const state = n === 12 ? 'cur' : [3, 9, 17].includes(n) ? 'mark' : [5, 14].includes(n) ? 'both' : n < 12 || [13, 15, 16].includes(n) ? 'ans' : 'none';
    const bg = state === 'ans' || state === 'both' ? C.navy700 : state === 'mark' ? C.amb400 : C.n0;
    const fg = state === 'ans' || state === 'both' ? C.n0 : C.n900;
    if (state === 'cur') b += r(cx - 3, cy - 3, 42, 42, { rx: 9, stroke: C.navy500, sw: 2 });
    b += r(cx, cy, 36, 36, { rx: 6, fill: bg, stroke: state === 'none' || state === 'cur' ? C.n200 : bg });
    b += t(cx + 18, cy + 23, n, { size: 12, w: 700, fill: fg, anchor: 'middle' });
    if (state === 'both' || state === 'mark') b += `<path d="M${cx + 26} ${cy - 2} h9 v11 l-4.5 -3 l-4.5 3 z" fill="${state === 'mark' ? C.navy700 : C.amb400}" stroke="#fff" stroke-width="1.2"/>`;
  }
  b += t(px + 18, py + 370, '58 answered · 4 marked · 28 left', { size: 11, w: 600, fill: C.n600 });
  b += t(px + 18, py + 390, 'Keys: A–D select · ← → move · M mark', { size: 11, fill: C.n500 });
  b += callout(px + 232, py + 384, '7');

  // Mobile frame
  const MX = 880, MY = 84, MW = 300, MH = 520;
  b += r(MX, MY, MW, MH, { rx: 28, fill: C.n25, stroke: C.n300, sw: 2 });
  b += r(MX, MY, MW, 52, { rx: 28, fill: C.n0 }) + r(MX, MY + 30, MW, 22, { fill: C.n0 }) + r(MX, MY + 52, MW, 1, { fill: C.n100 });
  b += mark(MX + 14, MY + 12, 28);
  b += r(MX + 108, MY + 12, 94, 28, { rx: 999, fill: C.amb100, stroke: C.amb400 }) + t(MX + 155, MY + 31, '00:09:58', { size: 13, w: 700, fill: C.amb800, anchor: 'middle' });
  b += r(MX + 212, MY + 12, 74, 28, { rx: 9, fill: C.navy700 }) + t(MX + 249, MY + 31, 'Submit', { size: 12, w: 600, fill: C.n0, anchor: 'middle' });
  b += t(MX + 16, MY + 80, 'Q12 OF 90 · MATHS', { size: 10, w: 700, fill: C.n500, ls: '0.08em' });
  b += t(MX + 16, MY + 106, 'If 3x + 2 = 11, what is', { size: 15, w: 500 }) + t(MX + 16, MY + 126, 'the value of 6x − 1?', { size: 15, w: 500 });
  ['A   15', 'B   17', 'C   18', 'D   20'].forEach((o, i) => {
    const oy = MY + 146 + i * 62, sel = i === 1;
    b += r(MX + 16, oy, 268, 52, { rx: 10, fill: sel ? C.navy50 : C.n0, stroke: sel ? C.navy700 : C.n200, sw: sel ? 2 : 1 });
    b += r(MX + 28, oy + 13, 26, 26, { rx: 7, fill: sel ? C.navy700 : C.n0, stroke: sel ? C.navy700 : C.n300 });
    b += t(MX + 41, oy + 31, o[0], { size: 12, w: 700, fill: sel ? C.n0 : C.n700, anchor: 'middle' });
    b += t(MX + 66, oy + 31, o.slice(4), { size: 15 });
  });
  b += t(MX + 284, MY + 146 + 4 * 62 + 8, '52px tall: thumb-safe', { size: 10, w: 600, fill: C.n500, anchor: 'end' });
  // bottom bar
  const by = MY + MH - 76;
  b += r(MX, by, MW, 76, { fill: C.n0 }) + r(MX, by, MW, 1, { fill: C.n100 });
  b += r(MX + 16, by + 14, 44, 44, { rx: 10, fill: C.n0, stroke: C.n200 }) + t(MX + 38, by + 41, '←', { size: 16, w: 700, anchor: 'middle' });
  b += r(MX + 70, by + 14, 160, 44, { rx: 10, fill: C.n50 }) + t(MX + 150, by + 41, '▦  12 / 90', { size: 13, w: 700, anchor: 'middle' });
  b += r(MX + 240, by + 14, 44, 44, { rx: 10, fill: C.navy700 }) + t(MX + 262, by + 41, '→', { size: 16, w: 700, fill: C.n0, anchor: 'middle' });
  b += callout(MX + 150, by + 8, '8');
  writeFileSync(join(OUT, 'exam-screen.svg'), svg(1208, 630, b));
}

/* ---------------- 6. logo rules ---------------- */
{
  let b = header('Logo usage', 'Schematic only. Always use the master files from the logo sheet, never redraw the tick.');
  // clear space
  const x = 40, y = 100, s = 72;
  b += r(x - 4, y - 4, 400, 140, { rx: 6, stroke: C.amb400, sw: 1.5, dash: '6 5' });
  b += r(x + 18, y + 18, 356, 96, { rx: 4, stroke: C.n300, dash: '3 4' });
  b += mark(x + 36, y + 30, s);
  b += t(x + 126, y + 80, 'Shahkar', { size: 34, w: 800, fill: C.navy700 }) + t(x + 270, y + 80, 'Prep', { size: 34, w: 500, fill: C.navy700 });
  b += t(x, y + 164, 'Clear space = ¼ of the mark height on every side (dashed amber).', { size: 12, w: 600, fill: C.n600 });
  b += t(x, y + 182, 'Minimum size: mark 24px, lockup 120px wide. Favicon uses the mark alone.', { size: 12, w: 600, fill: C.n600 });
  // approved backgrounds
  b += t(500, 100, 'Approved backgrounds', { size: 14, w: 700 });
  [[C.n0, C.navy700, C.amb400, C.navy700, 'White / Paper'], [C.navy700, C.n0, C.navy700, C.n0, 'Trust Navy'], [C.n0, C.n900, C.n0, C.n900, 'One colour (ink)']]
    .forEach(([bg, markBg, tickC, word, label], i) => {
      const bx = 500 + i * 150;
      b += r(bx, 116, 136, 84, { rx: 12, fill: bg, stroke: C.n200 });
      b += r(bx + 14, 142, 30, 30, { rx: 7, fill: markBg }) + tick(bx + 14, 142, 30, i === 1 ? C.navy700 : tickC === C.n0 ? C.n0 : C.amb400);
      b += t(bx + 50, 162, 'Shahkar Prep', { size: 11.5, w: 800, fill: word });
      b += t(bx, 218, label, { size: 11, w: 600, fill: C.n500 });
    });
  // don'ts
  b += t(40, 330, "Don't", { size: 14, w: 700, fill: C.bad });
  const dont = (dx, label, inner) => {
    b += r(dx, 346, 200, 110, { rx: 12, fill: C.n25, stroke: C.n200 }) + inner;
    b += `<circle cx="${dx + 184}" cy="362" r="10" fill="${C.bad}"/><path d="M${dx + 179} 357 l10 10 M${dx + 189} 357 l-10 10" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`;
    b += t(dx, 476, label, { size: 11, w: 600, fill: C.n600 });
  };
  dont(40, 'Recolour the tick or the square', r(110, 370, 60, 60, { rx: 14, fill: '#7B3FA0' }) + tick(110, 370, 60, '#5BD18B'));
  dont(260, 'Stretch, skew or rotate', `<g transform="translate(330 400) rotate(-14) scale(1.5 0.8) translate(-30 -30)">${mark(0, 0, 60)}</g>`);
  dont(480, 'Place on busy photos or amber', r(482, 348, 196, 106, { rx: 12, fill: C.amb400 }) + mark(550, 370, 60));
  dont(700, 'Add effects (glow, outline, 3D)', `<g filter="url(#glow)">${mark(770, 370, 60)}</g>`);
  const defs = `<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="6" dy="8" stdDeviation="2" flood-color="#000" flood-opacity="0.6"/></filter>`;
  writeFileSync(join(OUT, 'logo-usage.svg'), svg(940, 500, b, defs));
}

console.log('done');
