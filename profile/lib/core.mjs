// Shared building blocks: embedded font, icons, pixel font, text helpers and
// the looping animation engine used by every card.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import subsetFont from 'subset-font';
import * as si from 'simple-icons';

const require = createRequire(import.meta.url);
export const CW = 0.6; // JetBrains Mono advance width, in em

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const fmtNum = (n) => Number(n).toLocaleString('en-US');

export function wrap(text, maxChars) {
  const lines = [];
  let cur = '';
  for (const w of String(text).split(/\s+/)) {
    if ((cur ? cur + ' ' + w : w).length > maxChars) {
      if (cur) lines.push(cur);
      cur = w;
    } else cur = cur ? cur + ' ' + w : w;
  }
  if (cur) lines.push(cur);
  return lines;
}

// Deterministic randomness so cards only change when the data changes.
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
export const hash7 = (s) => {
  const r = rng(s);
  return Array.from({ length: 7 }, () => Math.floor(r() * 16).toString(16)).join('');
};

// ---------------------------------------------------------------- icons
const CUSTOM = {
  mail: 'M2 5h20v14H2V5zm2 2v.4l8 5.2 8-5.2V7H4zm16 2.8-8 5.2-8-5.2V17h16V9.8z',
  globe: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.9 9h-3a15 15 0 0 0-1.3-6 8 8 0 0 1 4.3 6zM12 4c.9 1.2 1.8 3.6 2 7h-4c.2-3.4 1.1-5.8 2-7zM9.4 5a15 15 0 0 0-1.3 6h-3a8 8 0 0 1 4.3-6zm-4.3 8h3a15 15 0 0 0 1.3 6 8 8 0 0 1-4.3-6zM12 20c-.9-1.2-1.8-3.6-2-7h4c-.2 3.4-1.1 5.8-2 7zm2.6-1a15 15 0 0 0 1.3-6h3a8 8 0 0 1-4.3 6z',
  linkedin: 'M3 3h18v18H3V3zm4 7v8h2.5v-8H7zm1.25-4a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8zM11 10v8h2.5v-4.2c0-1.1.5-1.8 1.4-1.8.9 0 1.3.6 1.3 1.8V18h2.5v-4.9c0-2.3-1.2-3.3-2.9-3.3-1.1 0-1.9.5-2.3 1.2V10H11z',
  pin: 'M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z',
};

function lum(hex) {
  const c = hex.replace('#', '').match(/../g).map((x) => {
    const v = parseInt(x, 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

// An icon drawn in a size x size box. Brand colour when it reads well, else `fallback`.
export function icon(name, x, y, size, theme, fallback = theme.accent, brand = true) {
  const s = si[name];
  const d = s ? s.path : CUSTOM[name] || CUSTOM.globe;
  let fill = s && brand ? `#${s.hex}` : fallback;
  if (contrast(fill, theme.panel) < 2.2) fill = theme.text;
  return `<g transform="translate(${x} ${y}) scale(${size / 24})"><path d="${d}" fill="${fill}"/></g>`;
}

// ---------------------------------------------------------------- pixel font (5x7)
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
  ' ': ['000', '000', '000', '000', '000', '000', '000'],
};
export function pixelWord(word) {
  const cells = [];
  let x = 0;
  for (const ch of word.toUpperCase()) {
    const g = GLYPHS[ch] || GLYPHS[' '];
    g.forEach((row, y) => [...row].forEach((v, i) => v === '1' && cells.push({ col: x + i, row: y })));
    x += g[0].length + 1;
  }
  return { cells, width: x - 1 };
}

// ---------------------------------------------------------------- font embedding
const fontFile = (w) => require.resolve(`@fontsource/jetbrains-mono/files/jetbrains-mono-latin-${w}-normal.woff2`);
const FONT_SRC = { 400: fs.readFileSync(fontFile(400)), 700: fs.readFileSync(fontFile(700)) };

async function fontFace(text) {
  const chars = [...new Set(text + ' 0123456789')].join('');
  let css = '';
  for (const w of [400, 700]) {
    const sub = await subsetFont(FONT_SRC[w], chars, { targetFormat: 'woff2' });
    css += `@font-face{font-family:'JBM';font-weight:${w};src:url(data:font/woff2;base64,${sub.toString('base64')}) format('woff2')}`;
  }
  return css;
}

// ---------------------------------------------------------------- the card + loop engine
// Every animated element gets keyframes baked for its own delay inside one loop of T
// seconds: build up, hold, clear, stay blank a moment, build again. All elements of a
// card share T, so the whole card replays in sync forever.
const CLEAR = 88; // % of the loop where the card starts clearing
const BLANK = 94; // % of the loop where it is fully blank

export class Card {
  constructor({ w, h, theme, T = 12, label = '' }) {
    Object.assign(this, { w, h, theme, T, label });
    this.kf = new Map();
    this.textSeen = '';
  }

  pc(sec) {
    return +Math.min(Math.max((sec / this.T) * 100, 0), CLEAR - 0.5).toFixed(2);
  }

  // type: fade | pop | rise | drop | flip | grow | growY | glow | dash
  anim(type, delay = 0, { dur = 0.45, max = 1, len = 0 } = {}) {
    const key = `a${type}${Math.round(delay * 100)}_${Math.round(dur * 100)}_${Math.round(max * 10)}_${Math.round(len)}`;
    if (!this.kf.has(key)) {
      const s = this.pc(delay), e = Math.max(this.pc(delay + dur), s + 0.1);
      const states = {
        fade: ['opacity:0', 'opacity:1'],
        pop: ['opacity:0;transform:scale(.25)', 'opacity:1;transform:scale(1)'],
        rise: ['opacity:0;transform:translateY(12px)', 'opacity:1;transform:translateY(0)'],
        drop: ['opacity:0;transform:translateY(-36px)', 'opacity:1;transform:translateY(0)'],
        flip: ['opacity:0;transform:scaleY(0)', 'opacity:1;transform:scaleY(1)'],
        grow: ['transform:scaleX(0)', 'transform:scaleX(1)'],
        growY: ['transform:scaleY(0)', 'transform:scaleY(1)'],
        dash: [`stroke-dashoffset:${len}`, 'stroke-dashoffset:0'],
      };
      const origin = { grow: 'left center', growY: 'center top' }[type] || 'center';
      let frames;
      if (type === 'glow') {
        const m = +((s + e) / 2).toFixed(2);
        frames = `0%,${s}%{opacity:0}${m}%{opacity:${max}}${e}%,100%{opacity:0}`;
      } else {
        const [from, to] = states[type];
        const hidden = type === 'grow' || type === 'growY' || type === 'dash' ? from : 'opacity:0';
        frames = `0%,${s}%{${from}}${e}%,${CLEAR}%{${to}}${BLANK}%,100%{${hidden}}`;
      }
      this.kf.set(key, `@keyframes ${key}{${frames}}.${key}{animation-name:${key};transform-origin:${origin}}`);
    }
    return 'an ' + key;
  }

  text(x, y, s, { size = 16, weight = 400, cls = 'tx', anchor = 'start', anim = '' } = {}) {
    this.textSeen += s;
    return `<text class="${cls}${anim ? ' ' + anim : ''}" x="${x}" y="${y}" font-size="${size}"${weight === 700 ? ' font-weight="700"' : ''}${
      anchor !== 'start' ? ` text-anchor="${anchor}"` : ''
    } xml:space="preserve">${esc(s)}</text>`;
  }

  // Several coloured runs on one line: [{ s, cls, weight }]
  runs(x, y, parts, { size = 16, anim = '', anchor = 'start' } = {}) {
    this.textSeen += parts.map((p) => p.s).join('');
    const inner = parts.map((p) => `<tspan class="${p.cls || 'tx'}"${p.weight === 700 ? ' font-weight="700"' : ''}>${esc(p.s)}</tspan>`).join('');
    return `<text${anim ? ` class="${anim}"` : ''} x="${x}" y="${y}" font-size="${size}"${anchor !== 'start' ? ` text-anchor="${anchor}"` : ''} xml:space="preserve">${inner}</text>`;
  }

  // Types a command one character at a time.
  typed(x, y, s, { size = 16, cls = 'tx', delay = 0, speed = 0.05, weight = 400 } = {}) {
    let out = '';
    [...s].forEach((ch, i) => {
      if (ch !== ' ') out += this.text(x + i * size * CW, y, ch, { size, cls, weight, anim: this.anim('fade', delay + i * speed, { dur: 0.04 }) });
    });
    return out;
  }

  rect(x, y, w, h, { cls = '', rx = 0, anim = '', extra = '' } = {}) {
    return `<rect class="${(cls + ' ' + anim).trim()}" x="${x}" y="${y}" width="${w}" height="${h}"${rx ? ` rx="${rx}"` : ''}${extra ? ' ' + extra : ''}/>`;
  }

  // The window: rounded card, three dots and an optional path.
  frame(title) {
    let b = this.rect(1, 1, this.w - 2, this.h - 2, { cls: 'bg bd', rx: 16, extra: 'stroke-width="1.5"' });
    if (title) {
      ['#FF5F57', '#FEBC2E', '#28C840'].forEach((c, i) => (b += `<circle cx="${30 + i * 22}" cy="30" r="6.5" fill="${c}"/>`));
      b += this.text(108, 35, title, { size: 14, cls: 't2' });
      b += `<rect class="ln" x="1" y="58" width="${this.w - 2}" height="1.5"/>`;
    }
    return b;
  }

  async build(body) {
    const t = this.theme;
    const lv = t.levels.map((c, i) => `.c${i}{fill:${c}}`).join('');
    const lg = t.langs.map((c, i) => `.g${i}{fill:${c}}`).join('');
    const css =
      (await fontFace(this.textSeen)) +
      `text{font-family:'JBM',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}` +
      `.bg{fill:${t.bg}}.pn{fill:${t.panel}}.bd{stroke:${t.border}}.ln{fill:${t.border}}` +
      `.tx{fill:${t.text}}.t2{fill:${t.text2}}.ac{fill:${t.accent}}.ac2{fill:${t.accent2}}.ok{fill:${t.ok}}.gold{fill:${t.gold}}.wh{fill:#fff}` +
      lv + lg +
      `.an{animation-duration:${this.T}s;animation-iteration-count:infinite;animation-fill-mode:both;animation-timing-function:cubic-bezier(.2,.8,.3,1);transform-box:fill-box}` +
      `.gl{opacity:0}` +
      `.blink{animation:blink 1.1s steps(1) infinite}@keyframes blink{50%{opacity:0}}` +
      `.pulse{transform-box:fill-box;transform-origin:center;animation:pulse 2s ease-out infinite}@keyframes pulse{0%{opacity:.8;transform:scale(1)}100%{opacity:0;transform:scale(3.2)}}` +
      [...this.kf.values()].join('') +
      `@media (prefers-reduced-motion:reduce){.an,.blink,.pulse{animation:none!important}.pulse{display:none}}`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${this.w}" height="${this.h}" viewBox="0 0 ${this.w} ${this.h}" role="img" aria-label="${esc(this.label)}"><title>${esc(this.label)}</title><style>${css}</style>${body}</svg>`;
  }
}
