// One async function per card; each returns a complete SVG string for one theme.
import { Card, CW, fmtNum, wrap, rng, hash7, icon, pixelWord } from './core.mjs';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const shortDate = (d) => `${MONTHS[+d.slice(5, 7) - 1]} ${+d.slice(8, 10)}`;
const longDate = (d) => `${shortDate(d)}, ${d.slice(0, 4)}`;

// A shell prompt followed by a command typed one character at a time.
function prompt(card, x, y, cfg, cmd, { size = 17, delay = 0.1 } = {}) {
  const user = `${cfg.pixelName.toLowerCase()}@softly`;
  let b = card.runs(x, y, [{ s: user, cls: 'ok', weight: 700 }, { s: ' ~ ', cls: 't2' }, { s: '$', cls: 'ac', weight: 700 }], { size, anim: card.anim('fade', delay) });
  b += card.typed(x + (user.length + 5) * size * CW, y, cmd, { size, delay: delay + 0.3 });
  return b;
}

// ---------------------------------------------------------------- 1. header
export async function header({ cfg, t }) {
  const card = new Card({ w: 1280, h: 430, theme: t, T: 13, label: `${cfg.fullName}, ${cfg.role}. ${cfg.location}.` });
  let b = card.frame(`~/${cfg.username}`);
  b += prompt(card, 40, 100, cfg, 'whoami');

  // A contribution graph that spells the name.
  const GX = 40, GY = 128, P = 17, COLS = 71;
  const { cells, width } = pixelWord(cfg.pixelName);
  const off = Math.floor((COLS - width) / 2);
  const isName = new Set(cells.map((c) => `${c.col + off},${c.row}`));
  const r = rng(cfg.username + 'graph');
  for (let c = 0; c < COLS; c++)
    for (let row = 0; row < 7; row++) {
      const v = r();
      const lvl = isName.has(`${c},${row}`) ? 1 : v < 0.72 ? 0 : v < 0.95 ? 1 : 2;
      b += card.rect(GX + c * P, GY + row * P, 14, 14, { cls: 'c' + lvl, rx: 3, anim: card.anim('pop', 0.6 + c * 0.022 + row * 0.01, { dur: 0.3 }) });
    }
  cells.forEach(({ col, row }) => {
    const x = GX + (col + off) * P, y = GY + row * P;
    b += card.rect(x, y, 14, 14, { cls: (col + row) % 5 === 0 ? 'gold' : 'c4', rx: 3, anim: card.anim('pop', 2.4 + col * 0.04, { dur: 0.3 }) });
  });
  // a soft light sweeps across the name once it is lit
  cells.forEach(({ col, row }) => {
    b += card.rect(GX + (col + off) * P, GY + row * P, 14, 14, { cls: 'wh gl', rx: 3, anim: card.anim('glow', 4.4 + col * 0.03, { dur: 0.8, max: 0.55 }) });
  });

  // Who: name, role, tagline.
  const ty = 300;
  b += card.text(40, ty, cfg.fullName, { size: 34, weight: 700, anim: card.anim('rise', 3.2) });
  b += card.text(40, ty + 36, cfg.role, { size: 19, weight: 700, cls: 'ac', anim: card.anim('rise', 3.4) });
  wrap(cfg.tagline, 62).slice(0, 2).forEach((l, i) => (b += card.text(40, ty + 70 + i * 24, l, { size: 16, cls: 't2', anim: card.anim('rise', 3.6 + i * 0.1) })));

  // Right: a small status panel.
  const PX = 800, PW = 440;
  b += card.rect(PX, ty - 30, PW, 136, { cls: 'pn bd', rx: 12, extra: 'stroke-width="1.2"', anim: card.anim('fade', 3.3) });
  const rows = [
    ['location', cfg.location, 'tx'],
    ['building', cfg.building || cfg.projects[0].name, 'ac'],
    ['status', cfg.status, 'ok'],
  ];
  rows.forEach(([k, v, cls], i) => {
    const y = ty + 2 + i * 34, d = 3.6 + i * 0.25;
    b += card.text(PX + 22, y, k, { size: 14, cls: 't2', anim: card.anim('rise', d) });
    const max = Math.floor((PW - 150) / (14 * CW));
    b += card.text(PX + 112, y, v.length > max ? v.slice(0, max - 1) + '…' : v, { size: 14, weight: 700, cls, anim: card.anim('rise', d) });
  });
  b += `<circle class="ok" cx="${PX + PW - 22}" cy="${ty + 63}" r="5"/><circle class="ok pulse" cx="${PX + PW - 22}" cy="${ty + 63}" r="5"/>`;
  return card.build(b);
}

// ---------------------------------------------------------------- 2. about (git log --graph)
export async function about({ cfg, t }) {
  const rows = cfg.about.slice(0, 6);
  const n = rows.length, pitch = 58, cy0 = 146;
  const card = new Card({ w: 1280, h: cy0 + (n - 1) * pitch + 52, theme: t, T: 12, label: `About ${cfg.fullName}, as a git log: ` + rows.map((r) => `${r.type}: ${r.message}`).join('; ') });
  let b = card.frame(`~/${cfg.username}/about`);
  b += prompt(card, 40, 100, cfg, 'git log --graph --oneline');
  const at = (i) => 1.6 + (n > 1 ? (2.2 * i) / (n - 1) : 0);
  if (n > 1) b += card.rect(62, cy0, 4, (n - 1) * pitch, { cls: 'c2', anim: card.anim('growY', 1.5, { dur: 2.3 }) });
  const colors = { feat: 'ac', fix: 'ok', ship: 'ok', learn: 'ac2', share: 'ac2', init: 't2' };
  rows.forEach((row, i) => {
    const cy = cy0 + i * pitch, d = at(i);
    b += card.rect(56, cy - 8, 16, 16, { cls: i === 0 ? 'gold' : 'c3', rx: 4, anim: card.anim('pop', d, { dur: 0.35 }) });
    b += card.text(96, cy + 6, hash7(row.message), { size: 17, weight: 700, cls: 'ac2', anim: card.anim('rise', d) });
    let x = 96 + 8 * 17 * CW;
    if (i === 0) {
      const label = 'HEAD -> main';
      const pw = label.length * 13 * CW + 20;
      b += `<g class="${card.anim('pop', d + 0.1)}">${card.rect(x, cy - 13, pw, 26, { cls: 'pn bd', rx: 13, extra: 'stroke-width="1.2"' })}${card.text(x + pw / 2, cy + 5, label, { size: 13, weight: 700, cls: 'gold', anchor: 'middle' })}</g>`;
      x += pw + 14;
    }
    b += card.runs(x, cy + 6, [{ s: row.type + ': ', cls: colors[row.type] || 'ac', weight: 700 }, { s: row.message, cls: 'tx' }], { size: 17, anim: card.anim('rise', d + 0.1) });
    b += card.text(1240, cy + 6, row.date, { size: 15, cls: 't2', anchor: 'end', anim: card.anim('rise', d + 0.15) });
  });
  return card.build(b);
}

// ---------------------------------------------------------------- 3. stack
export async function stack({ cfg, t }) {
  const tools = cfg.stack.slice(0, 16);
  const rowsN = Math.ceil(tools.length / 8);
  const TW = 136, TH = 112, GAP = 16, X0 = 40, Y0 = 128;
  const card = new Card({ w: 1280, h: Y0 + rowsN * TH + (rowsN - 1) * GAP + 36, theme: t, T: 12, label: 'Tech stack: ' + tools.map((s) => s.name).join(', ') });
  let b = card.frame(`~/${cfg.username}/stack`);
  b += prompt(card, 40, 100, cfg, 'ls ~/stack');
  b += card.text(1240, 100, `${tools.length} tools`, { size: 14, cls: 't2', anchor: 'end', anim: card.anim('fade', 1) });
  tools.forEach((tool, i) => {
    const x = X0 + (i % 8) * (TW + GAP), y = Y0 + Math.floor(i / 8) * (TH + GAP);
    b += `<g class="${card.anim('flip', 1.1 + i * 0.12, { dur: 0.4 })}">`;
    b += card.rect(x, y, TW, TH, { cls: 'pn bd', rx: 14, extra: 'stroke-width="1.2"' });
    b += card.rect(x + TW - 20, y + 12, 8, 8, { cls: 'c' + (2 + (i % 3)), rx: 2 });
    b += icon(tool.icon, x + TW / 2 - 19, y + 18, 38, t);
    b += card.text(x + TW / 2, y + 90, tool.name, { size: 14, weight: 700, anchor: 'middle' });
    b += '</g>';
  });
  return card.build(b);
}

// ---------------------------------------------------------------- 4. stats (block bars)
export async function stats({ cfg, data, t }) {
  const s = data.stats;
  const items = [
    ['contributions', s.contributions],
    ['commits', s.commits],
    ['pull requests', s.prs],
    ['issues', s.issues],
    ['repositories', s.repos],
    ['stars', s.stars],
  ];
  const card = new Card({ w: 630, h: 420, theme: t, T: 11, label: 'GitHub stats: ' + items.map(([k, v]) => `${v} ${k}`).join(', ') });
  let b = card.frame(`~/${cfg.username}/stats`);
  if (data.sample) b += card.text(590, 35, 'sample data', { size: 12, cls: 't2', anchor: 'end' });
  b += prompt(card, 40, 100, cfg, 'gh stats --year');
  const max = Math.max(...items.map(([, v]) => v), 1);
  const N = 16, BS = 15, BP = 19;
  items.forEach(([label, v], i) => {
    const y = 140 + i * 44, base = 1.2 + i * 0.25;
    const lit = v <= 0 ? 0 : Math.max(1, Math.round((Math.log10(1 + v) / Math.log10(1 + max)) * N));
    b += card.text(40, y + 12, label, { size: 15, cls: 't2', anim: card.anim('rise', base) });
    for (let k = 0; k < N; k++) {
      const on = k < lit;
      const cls = !on ? 'c0' : k === lit - 1 ? 'c4' : 'c' + Math.min(3, 1 + Math.floor((k / lit) * 3));
      b += card.rect(200 + k * BP, y, BS, BS, { cls, rx: 3.5, anim: card.anim('pop', base + k * 0.04, { dur: 0.25 }) });
    }
    b += card.text(590, y + 13, fmtNum(v), { size: 19, weight: 700, cls: i === 0 ? 'gold' : 'ac', anchor: 'end', anim: card.anim('rise', base + lit * 0.04 + 0.1) });
  });
  b += card.text(590, 404, 'bar length: log scale', { size: 11, cls: 't2', anchor: 'end' });
  return card.build(b);
}

// ---------------------------------------------------------------- 5. languages (donut)
export async function languages({ cfg, data, t }) {
  const all = [...data.languages].sort((a, b) => b.size - a.size);
  const top = all.slice(0, 5);
  const rest = all.slice(5).reduce((a, l) => a + l.size, 0);
  if (rest > 0) top.push({ name: 'Other', size: rest });
  const total = top.reduce((a, l) => a + l.size, 0) || 1;
  const card = new Card({ w: 630, h: 420, theme: t, T: 12, label: 'Top languages: ' + top.map((l) => `${l.name} ${((l.size / total) * 100).toFixed(1)}%`).join(', ') });
  let b = card.frame(`~/${cfg.username}/languages`);
  if (data.sample) b += card.text(590, 35, 'sample data', { size: 12, cls: 't2', anchor: 'end' });
  b += prompt(card, 40, 100, cfg, 'langs --top');
  const cx = 160, cy = 262, R = 92, SW = 34, C = 2 * Math.PI * R;
  b += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${t.levels[0]}" stroke-width="${SW}"/>`;
  let acc = 0;
  top.forEach((l, i) => {
    const frac = l.size / total, len = Math.max(frac * C - 3, 0.5);
    const d = 1.2 + (acc / total) * 1.6;
    b += `<g transform="rotate(${(-90 + (acc / total) * 360).toFixed(2)} ${cx} ${cy})"><circle class="${card.anim('dash', d, { dur: Math.max(0.3, frac * 1.6), len: len.toFixed(1) })}" cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${t.langs[i % t.langs.length]}" stroke-width="${SW}" stroke-dasharray="${len.toFixed(1)} ${C.toFixed(1)}"/></g>`;
    acc += l.size;
  });
  b += card.text(cx, cy + 4, (((top[0]?.size || 0) / total) * 100).toFixed(0) + '%', { size: 30, weight: 700, cls: 'tx', anchor: 'middle', anim: card.anim('pop', 2.9) });
  b += card.text(cx, cy + 28, top[0]?.name || '', { size: 13, cls: 't2', anchor: 'middle', anim: card.anim('fade', 3.0) });
  top.forEach((l, i) => {
    const y = 160 + i * 40, d = 1.4 + i * 0.25;
    b += card.rect(330, y - 14, 16, 16, { rx: 4, extra: `fill="${t.langs[i % t.langs.length]}"`, anim: card.anim('pop', d) });
    b += card.text(358, y, l.name, { size: 16, anim: card.anim('rise', d) });
    b += card.text(590, y, ((l.size / total) * 100).toFixed(1) + '%', { size: 16, weight: 700, cls: 'ac', anchor: 'end', anim: card.anim('rise', d) });
  });
  b += card.text(590, 404, 'by bytes of code, all repos', { size: 11, cls: 't2', anchor: 'end' });
  return card.build(b);
}

// ---------------------------------------------------------------- 6. streak
function levelOf(counts) {
  const nz = counts.filter((c) => c > 0).sort((a, b) => a - b);
  const q = (p) => nz[Math.min(nz.length - 1, Math.floor(nz.length * p))] ?? 1;
  const [a, m, c] = [q(0.25), q(0.5), q(0.75)];
  return (v) => (v <= 0 ? 0 : v <= a ? 1 : v <= m ? 2 : v <= c ? 3 : 4);
}
function streaks(days) {
  let best = { len: 0, start: 0, end: -1 }, run = null;
  days.forEach((d, i) => {
    if (d.count > 0) {
      run = run ? { ...run, end: i } : { start: i, end: i };
      if (run.end - run.start + 1 >= best.len) best = { len: run.end - run.start + 1, ...run };
    } else run = null;
  });
  let end = days.length - 1;
  if (end >= 0 && days[end].count === 0) end--;
  let i = end;
  while (i >= 0 && days[i].count > 0) i--;
  return { best, current: end >= 0 && days[end].count > 0 ? { len: end - i, start: i + 1, end } : { len: 0, start: 0, end: -1 } };
}

export async function streak({ cfg, data, t }) {
  const days = data.calendar.slice(-371);
  const level = levelOf(days.map((d) => d.count));
  const wd0 = new Date(days[0].date + 'T00:00:00Z').getUTCDay();
  const total = days.reduce((a, d) => a + d.count, 0);
  const { best, current } = streaks(days);
  const card = new Card({ w: 1280, h: 380, theme: t, T: 14, label: `${fmtNum(total)} contributions in the last year. Current streak ${current.len} days, longest streak ${best.len} days.` });
  let b = card.frame(`~/${cfg.username}/contributions`);
  if (data.sample) b += card.text(1240, 35, 'sample data', { size: 12, cls: 't2', anchor: 'end' });
  b += prompt(card, 40, 100, cfg, 'git log --since="1 year ago" | heatmap');
  const X0 = 40, Y0 = 150, P = 14;
  const at = (i) => [X0 + Math.floor((i + wd0) / 7) * P, Y0 + ((i + wd0) % 7) * P];
  days.forEach((d, i) => {
    const [x, y] = at(i);
    const col = Math.floor((i + wd0) / 7);
    b += card.rect(x, y, 11, 11, { cls: 'c' + level(d.count), rx: 2.5, anim: card.anim('pop', 1.2 + col * 0.03 + ((i + wd0) % 7) * 0.01, { dur: 0.3 }) });
  });
  let last = -1, lastCol = -9;
  days.forEach((d, i) => {
    const col = Math.floor((i + wd0) / 7), m = +d.date.slice(5, 7) - 1;
    if ((i + wd0) % 7 === 0 && m !== last && col - lastCol >= 3 && col < 51) {
      b += card.text(X0 + col * P, Y0 - 10, MONTHS[m], { size: 12, cls: 't2', anim: card.anim('fade', 1.2 + col * 0.03) });
      last = m, lastCol = col;
    }
  });
  // the longest streak lights up in gold, one day at a time
  if (best.len > 0) {
    const pace = Math.min(0.06, 3 / best.len);
    for (let i = best.start; i <= best.end; i++) {
      const [x, y] = at(i);
      b += card.rect(x - 1, y - 1, 13, 13, { cls: 'gold', rx: 3, anim: card.anim('pop', 3.4 + (i - best.start) * pace, { dur: 0.25 }) });
    }
  }
  const LY = Y0 + 7 * P + 26;
  b += card.text(X0, LY + 10, 'Less', { size: 12, cls: 't2' });
  for (let l = 0; l < 5; l++) b += card.rect(X0 + 40 + l * 16, LY, 11, 11, { cls: 'c' + l, rx: 2.5 });
  b += card.text(X0 + 124, LY + 10, 'More', { size: 12, cls: 't2' });
  b += card.rect(X0 + 210, LY - 1, 13, 13, { cls: 'gold', rx: 3 });
  b += card.text(X0 + 232, LY + 10, 'longest streak', { size: 12, cls: 't2' });

  b += `<rect class="ln" x="822" y="80" width="1.5" height="270"/>`;
  const PX = 856;
  const range = (s) => (s.len > 0 ? `${shortDate(days[s.start].date)} - ${shortDate(days[s.end].date)}` : 'no active streak');
  [
    ['TOTAL CONTRIBUTIONS', fmtNum(total), '', `${longDate(days[0].date)} - ${longDate(days.at(-1).date)}`, 'tx'],
    ['CURRENT STREAK', String(current.len), 'days', range(current), 'ac'],
    ['LONGEST STREAK', String(best.len), 'days', range(best), 'gold'],
  ].forEach(([label, num, unit, sub, cls], i) => {
    const top = 84 + i * 90, d = 1.0 + i * 0.4;
    b += card.text(PX, top + 14, label, { size: 12, cls: 't2', anim: card.anim('rise', d) });
    b += card.text(PX, top + 54, num, { size: 38, weight: 700, cls, anim: card.anim('rise', d + 0.1) });
    if (unit) b += card.text(PX + num.length * 38 * CW + 10, top + 54, unit, { size: 16, cls: 't2', anim: card.anim('rise', d + 0.1) });
    b += card.text(PX, top + 76, sub, { size: 13, cls: 't2', anim: card.anim('rise', d + 0.2) });
  });
  return card.build(b);
}

// ---------------------------------------------------------------- 7. projects
export async function projectsHead({ cfg, t }) {
  const card = new Card({ w: 1280, h: 170, theme: t, T: 11, label: 'Selected work' });
  let b = card.frame(`~/${cfg.username}/projects`);
  b += card.text(40, 112, 'Selected work', { size: 34, weight: 700, anim: card.anim('rise', 0.2) });
  b += card.text(40, 144, 'Products I designed, built and run. Click a card to visit it.', { size: 16, cls: 't2', anim: card.anim('rise', 0.5) });
  for (let l = 0; l < 5; l++) b += card.rect(1240 - 150 + l * 30 + 4, 96, 22, 22, { cls: l === 4 ? 'gold' : 'c' + l, rx: 5, anim: card.anim('pop', 0.5 + l * 0.12) });
  return card.build(b);
}

export async function project({ t }, p, idx) {
  const card = new Card({ w: 630, h: 280, theme: t, T: 11, label: `${p.name}: ${p.description} (${p.language})` });
  let b = card.frame();
  b += card.text(36, 72, p.name, { size: 26, weight: 700, cls: 'ac', anim: card.anim('rise', 0.2 + idx * 0.1) });
  const domain = p.url ? p.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '') : '';
  const badge = domain ? `live · ${domain}` : p.private ? 'private' : 'open source';
  const bw = badge.length * 12 * CW + 34;
  b += `<g class="${card.anim('pop', 0.5)}">${card.rect(594 - bw, 50, bw, 28, { cls: 'pn bd', rx: 14, extra: 'stroke-width="1.2"' })}<circle class="${domain ? 'ok' : 't2'}" cx="${594 - bw + 15}" cy="64" r="4"/>${card.text(594 - bw + 26, 68, badge, { size: 12, cls: domain ? 'ok' : 't2' })}</g>`;
  wrap(p.description, 56).slice(0, 3).forEach((line, i) => (b += card.text(36, 116 + i * 26, line, { size: 16, anim: card.anim('rise', 0.5 + i * 0.12) })));
  let tx = 36;
  p.tags.slice(0, 3).forEach((tag, i) => {
    const w = Math.round(tag.length * 13 * CW + 26);
    b += `<g class="${card.anim('pop', 1.0 + i * 0.15)}">${card.rect(tx, 198, w, 26, { cls: 'pn bd', rx: 13, extra: 'stroke-width="1"' })}${card.text(tx + w / 2, 216, tag, { size: 13, cls: 'ac2', anchor: 'middle' })}</g>`;
    tx += w + 10;
  });
  b += `<rect class="ln" x="36" y="238" width="558" height="1.5"/>`;
  b += card.rect(36, 251, 12, 12, { cls: 'g' + (idx % 6), rx: 3, anim: card.anim('pop', 1.5) });
  b += card.text(58, 262, p.language, { size: 14, cls: 't2', anim: card.anim('rise', 1.5) });
  b += card.text(594, 262, domain ? 'visit  ->' : 'private repo', { size: 14, weight: 700, cls: domain ? 'ac' : 't2', anchor: 'end', anim: card.anim('rise', 1.7) });
  return card.build(b);
}

// ---------------------------------------------------------------- 8. links
export async function link({ t }, l, idx) {
  const card = new Card({ w: 300, h: 100, theme: t, T: 10, label: `${l.label}: ${l.handle}` });
  let b = card.frame();
  const d = idx * 0.18;
  b += card.rect(20, 20, 60, 60, { cls: 'pn bd', rx: 14, extra: 'stroke-width="1.2"', anim: card.anim('pop', d + 0.1) });
  b += `<g class="${card.anim('fade', d + 0.3)}">${icon(l.icon, 36, 36, 28, t, t.accent, false)}</g>`;
  b += card.text(98, 47, l.label, { size: 19, weight: 700, anim: card.anim('rise', d + 0.35) });
  const max = Math.floor((300 - 98 - 12) / (13 * CW));
  b += card.text(98, 70, l.handle.length > max ? l.handle.slice(0, max - 1) + '…' : l.handle, { size: 13, cls: 't2', anim: card.anim('rise', d + 0.45) });
  [2, 3, 4].forEach((lv, i) => (b += card.rect(300 - 22 - i * 9, 18, 6, 6, { cls: 'c' + lv, rx: 1.5, anim: card.anim('pop', d + 0.5 + i * 0.1) })));
  return card.build(b);
}

// ---------------------------------------------------------------- 9. footer
export async function footer({ cfg, t }) {
  const card = new Card({ w: 1280, h: 240, theme: t, T: 12, label: 'git push origin main. Everything up-to-date.' });
  let b = card.frame(`~/${cfg.username}/push`);
  const S = 20;
  b += prompt(card, 40, 110, cfg, 'git push origin main', { size: S, delay: 0.2 });
  const user = `${cfg.pixelName.toLowerCase()}@softly`;
  const endX = 40 + (user.length + 5 + 'git push origin main'.length) * S * CW;
  b += `<g class="${card.anim('fade', 1.6)}"><rect class="ac blink" x="${endX + 4}" y="93" width="${S * CW}" height="22" rx="2"/></g>`;
  b += card.text(40, 160, 'Writing objects:', { size: 16, cls: 't2', anim: card.anim('rise', 1.8) });
  const N = 40;
  for (let i = 0; i < N; i++) b += card.rect(250 + i * 22, 144, 18, 18, { cls: 'c' + (1 + Math.min(3, Math.floor((i / N) * 4))), rx: 4, anim: card.anim('pop', 2.0 + i * 0.045, { dur: 0.25 }) });
  b += card.text(1240, 160, '100%', { size: 16, weight: 700, cls: 'gold', anchor: 'end', anim: card.anim('rise', 3.9) });
  b += `<path class="${card.anim('pop', 4.2)}" d="M42 202l7 7 14-15" fill="none" stroke="${t.ok}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
  b += card.text(76, 210, 'Everything up-to-date', { size: 22, weight: 700, cls: 'ok', anim: card.anim('rise', 4.3) });
  b += card.text(1240, 210, "Thanks for stopping by. Let's build something together.", { size: 16, cls: 't2', anchor: 'end', anim: card.anim('rise', 4.6) });
  return card.build(b);
}
