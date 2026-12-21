// Small SVG toolkit shared by every card: escaping, text wrapping, the
// terminal window frame, a 5x7 pixel font and icon lookup.
import * as si from 'simple-icons';

export const W = 840; // width of a full-width card
export const HALF = 412; // width of a half-width card
export const FONT = "ui-monospace, 'SF Mono', SFMono-Regular, 'JetBrains Mono', Menlo, Consolas, 'Liberation Mono', monospace";

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const fmt = (n) => (n >= 10000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : n.toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' '));

// Monospace glyphs are ~0.6em wide, which is good enough to wrap lines.
export function wrap(text, size, maxWidth, maxLines = 3) {
  const perLine = Math.floor(maxWidth / (size * 0.6));
  const words = String(text).split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > perLine) {
      lines.push(cur.trim());
      cur = w;
    } else cur += ' ' + w;
  }
  if (cur.trim()) lines.push(cur.trim());
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = lines[maxLines - 1].replace(/.{0,2}$/, '…');
  }
  return lines;
}

// Deterministic pseudo random numbers so cards don't change between runs.
export function rng(seed) {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const shortHash = (s) => {
  const r = rng(s);
  return Array.from({ length: 7 }, () => Math.floor(r() * 16).toString(16)).join('');
};

function luminance(hex) {
  const c = hex.replace('#', '').match(/../g).map((x) => {
    const v = parseInt(x, 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

// Custom icons for things simple-icons doesn't ship (24x24 paths).
const CUSTOM = {
  mail: 'M2 5h20v14H2V5zm2 2v.4l8 5.2 8-5.2V7H4zm16 2.8-8 5.2-8-5.2V17h16V9.8z',
  globe: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.9 9h-3a15 15 0 0 0-1.3-6 8 8 0 0 1 4.3 6zM12 4c.9 1.2 1.8 3.6 2 7h-4c.2-3.4 1.1-5.8 2-7zM9.4 5a15 15 0 0 0-1.3 6h-3a8 8 0 0 1 4.3-6zm-4.3 8h3a15 15 0 0 0 1.3 6 8 8 0 0 1-4.3-6zM12 20c-.9-1.2-1.8-3.6-2-7h4c-.2 3.4-1.1 5.8-2 7zm2.6-1a15 15 0 0 0 1.3-6h3a8 8 0 0 1-4.3 6z',
  linkedin: 'M3 3h18v18H3V3zm4 7v8h2.5v-8H7zm1.25-4a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8zM11 10v8h2.5v-4.2c0-1.1.5-1.8 1.4-1.8.9 0 1.3.6 1.3 1.8V18h2.5v-4.9c0-2.3-1.2-3.3-2.9-3.3-1.1 0-1.9.5-2.3 1.2V10H11z',
};

// Returns { path, hex } for an icon name, picking a colour that stays readable.
export function icon(name, t) {
  const s = si[name];
  const path = s ? s.path : CUSTOM[name] || CUSTOM.globe;
  let color = s ? `#${s.hex}` : t.accent;
  if (contrast(color, t.panel) < 2.2) color = t.text;
  return { path, color };
}

// 5x7 pixel font, enough letters for names.
const GLYPHS = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10011', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

// Returns the lit cells of a word as [{x, y}] in grid units plus its size.
export function pixelWord(word) {
  const cells = [];
  let x = 0;
  for (const ch of word.toUpperCase()) {
    const g = GLYPHS[ch] || GLYPHS[' '];
    g.forEach((row, y) => [...row].forEach((v, i) => v === '1' && cells.push({ x: x + i, y })));
    x += 6;
  }
  return { cells, cols: x - 1, rows: 7 };
}

// Shared <style>: fonts, colours and the animations every card can use.
export function style(t, extra = '') {
  return `<style>
  text{font-family:${FONT};fill:${t.text}}
  .t2{fill:${t.text2}} .ac{fill:${t.accent}} .ac2{fill:${t.accent2}} .ok{fill:${t.ok}}
  .fade{opacity:0;animation:fade .5s ease-out forwards}
  .pop{opacity:0;transform-box:fill-box;transform-origin:center;animation:pop .45s cubic-bezier(.2,.9,.3,1.4) forwards}
  .rise{opacity:0;animation:rise .6s ease-out forwards}
  .grow{transform-box:fill-box;transform-origin:left;transform:scaleX(0);animation:grow 1s cubic-bezier(.3,.8,.3,1) forwards}
  .blink{animation:blink 1s steps(1) infinite}
  .pulse{transform-box:fill-box;transform-origin:center;animation:pulse 2s ease-out infinite}
  @keyframes fade{to{opacity:1}}
  @keyframes pop{0%{opacity:0;transform:scale(.2)}100%{opacity:1;transform:scale(1)}}
  @keyframes rise{0%{opacity:0;transform:translateY(8px)}100%{opacity:1;transform:translateY(0)}}
  @keyframes grow{to{transform:scaleX(1)}}
  @keyframes blink{50%{opacity:0}}
  @keyframes pulse{0%{opacity:.7;transform:scale(1)}100%{opacity:0;transform:scale(3)}}
  @media (prefers-reduced-motion:reduce){.fade,.pop,.rise,.grow,.blink,.type{animation:none!important;opacity:1!important;transform:none!important}.pulse{display:none}}
  ${extra}
</style>`;
}

// A terminal window: rounded card, traffic-light dots and a path in the title bar.
export function frame(t, { w = W, h, title, body, extraStyle = '', label }) {
  const bar = title
    ? `<g>
    <circle cx="22" cy="20" r="5" fill="#FF5F57"/><circle cx="40" cy="20" r="5" fill="#FEBC2E"/><circle cx="58" cy="20" r="5" fill="#28C840"/>
    <text x="78" y="24.5" font-size="12" class="t2">${esc(title)}</text>
    <line x1="0" y1="40" x2="${w}" y2="40" stroke="${t.border}"/>
  </g>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label || title || '')}">
${style(t, extraStyle)}
<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="14" fill="${t.bg}" stroke="${t.border}"/>
${bar}
${body}
</svg>`;
}

// Typing effect: text revealed by a growing clip rectangle.
let clipId = 0;
export function typed(t, { x, y, text, size = 14, delay = 0, dur, cls = '' }) {
  const id = `c${++clipId}`;
  const width = Math.ceil(text.length * size * 0.6) + 4;
  const d = dur ?? Math.min(1.6, 0.04 * text.length);
  return `<clipPath id="${id}"><rect class="type" x="${x}" y="${y - size}" width="${width}" height="${size * 1.5}" style="transform-box:fill-box;transform-origin:left;transform:scaleX(0);animation:grow ${d}s steps(${Math.max(text.length, 1)}) ${delay}s forwards"/></clipPath>
<text x="${x}" y="${y}" font-size="${size}" class="${cls}" clip-path="url(#${id})">${esc(text)}</text>`;
}
