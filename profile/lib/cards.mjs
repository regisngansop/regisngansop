// One function per card. Each returns a complete SVG string for one theme.
import { W, HALF, esc, fmt, wrap, rng, shortHash, icon, pixelWord, frame, typed } from './svg.mjs';

const prompt = (t, x, y, cmd, delay = 0, user = 'regis@dev') =>
  `<text x="${x}" y="${y}" font-size="13"><tspan class="ok">${user}</tspan><tspan class="t2"> ~ </tspan><tspan class="ac">$</tspan></text>` +
  typed(t, { x: x + (user.length + 5) * 7.8, y, text: cmd, size: 13, delay });

export function header({ cfg, t }) {
  const { cells, cols } = pixelWord(cfg.pixelName);
  const step = 13, size = 11, ox = 30, oy = 96;
  const r = rng(cfg.username);
  const lit = new Set(cells.map((c) => `${c.x},${c.y}`));
  let grid = '';
  for (let x = 0; x < cols; x++) {
    for (let y = 0; y < 7; y++) {
      const on = lit.has(`${x},${y}`);
      if (x % 6 === 5) continue;
      const fill = on ? t.levels[3 + Math.floor(r() * 2)] : t.levels[0];
      const delay = (0.9 + x * 0.035 + r() * 0.25).toFixed(2);
      grid += `<rect class="pop" style="animation-delay:${delay}s" x="${ox + x * step}" y="${oy + y * step}" width="${size}" height="${size}" rx="2.5" fill="${fill}"/>`;
    }
  }
  const rx = ox + cols * step + 40;
  const body = `
${prompt(t, 28, 72, 'whoami')}
${grid}
<g class="rise" style="animation-delay:1.6s">
  <text x="${rx}" y="112" font-size="27" font-weight="700">${esc(cfg.fullName)}</text>
  <text x="${rx}" y="138" font-size="14" class="ac">${esc(cfg.role)}</text>
</g>
<g class="rise" style="animation-delay:1.9s">
  ${wrap(cfg.tagline, 13, W - rx - 30, 2).map((l, i) => `<text x="${rx}" y="${166 + i * 18}" font-size="13" class="t2">${esc(l)}</text>`).join('')}
</g>
<g class="rise" style="animation-delay:2.2s">
  <text x="${rx}" y="${206}" font-size="12.5" class="t2">⌖ ${esc(cfg.location)}</text>
</g>
<g class="fade" style="animation-delay:2.5s">
  <rect x="28" y="${215}" width="${cfg.status.length * 7.3 + 42}" height="26" rx="13" fill="${t.panel}" stroke="${t.border}"/>
  <circle cx="45" cy="${228}" r="4" fill="${t.ok}"/><circle class="pulse" cx="45" cy="${228}" r="4" fill="${t.ok}"/>
  <text x="58" y="${232}" font-size="12">${esc(cfg.status)}</text>
</g>
<rect class="blink" x="${28 + 20 * 7.8 + 4}" y="61" width="8" height="14" fill="${t.accent}"/>`;
  return frame(t, { h: 262, title: `~/${cfg.username}`, body, label: `${cfg.fullName} : ${cfg.role}, ${cfg.location}` });
}

const TYPE_COLOR = (t) => ({ feat: t.accent, fix: t.ok, learn: t.accent2, share: t.ok, ship: t.accent, init: t.text2 });

export function about({ cfg, t }) {
  const rows = cfg.about;
  const top = 92, gap = 32;
  const colors = TYPE_COLOR(t);
  const items = rows
    .map((c, i) => {
      const y = top + i * gap;
      const d = (0.9 + i * 0.25).toFixed(2);
      const col = colors[c.type] || t.accent;
      const head = i === 0 ? `<tspan class="ac2"> (HEAD → main)</tspan>` : '';
      return `<g class="rise" style="animation-delay:${d}s">
  <circle cx="40" cy="${y - 4}" r="5.5" fill="${t.bg}" stroke="${col}" stroke-width="2.5"/>
  <text x="58" y="${y}" font-size="13"><tspan class="ac2">${shortHash(c.message)}</tspan>${head} <tspan fill="${col}" font-weight="700">${esc(c.type)}:</tspan> ${esc(c.message)}</text>
  <text x="${W - 28}" y="${y}" font-size="12" class="t2" text-anchor="end">${esc(c.date)}</text>
</g>`;
    })
    .join('\n');
  const h = top + rows.length * gap + 10;
  const body = `
${prompt(t, 28, 66, 'git log --graph --oneline')}
<line class="grow" style="animation-delay:.8s;transform-origin:top;transform:scaleY(0);animation-name:growY" x1="40" y1="${top - 4}" x2="40" y2="${top + (rows.length - 1) * gap - 4}" stroke="${t.border}" stroke-width="2"/>
${items}`;
  return frame(t, {
    h,
    title: `~/${cfg.username}/about`,
    body,
    extraStyle: '@keyframes growY{to{transform:scaleY(1)}}',
    label: 'À propos, façon git log : ' + rows.map((r) => `${r.type}: ${r.message}`).join(' ; '),
  });
}

export function stack({ cfg, t }) {
  const perRow = 8, cw = 94, ch = 78, gap = 8, ox = 16 + (W - 32 - (perRow * cw + (perRow - 1) * gap)) / 2, oy = 86;
  const chips = cfg.stack
    .map((s, i) => {
      const x = ox + (i % perRow) * (cw + gap);
      const y = oy + Math.floor(i / perRow) * (ch + gap);
      const ic = icon(s.icon, t);
      const d = (0.8 + i * 0.06).toFixed(2);
      return `<g class="pop" style="animation-delay:${d}s">
  <rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="10" fill="${t.panel}" stroke="${t.border}"/>
  <g transform="translate(${x + cw / 2 - 13} ${y + 14}) scale(${26 / 24})"><path d="${ic.path}" fill="${ic.color}"/></g>
  <text x="${x + cw / 2}" y="${y + 64}" font-size="11" text-anchor="middle">${esc(s.name)}</text>
</g>`;
    })
    .join('\n');
  const rowsN = Math.ceil(cfg.stack.length / perRow);
  const body = `${prompt(t, 28, 66, 'ls ~/stack')}\n${chips}`;
  return frame(t, { h: oy + rowsN * (ch + gap) + 12, title: `~/${cfg.username}/stack`, body, label: 'Stack : ' + cfg.stack.map((s) => s.name).join(', ') });
}

export function stats({ cfg, data, t }) {
  const s = data.stats;
  const rows = [
    ['Contributions (12 mois)', s.contributions],
    ['Commits', s.commits],
    ['Pull requests', s.prs],
    ['Issues', s.issues],
    ['Repos', s.repos],
    ['Étoiles reçues', s.stars],
  ];
  const max = Math.max(...rows.map((r) => r[1]), 1);
  const items = rows
    .map(([label, v], i) => {
      const y = 92 + i * 33;
      const d = (0.7 + i * 0.12).toFixed(2);
      const bw = Math.max(4, (Math.log10(v + 1) / Math.log10(max + 1)) * (HALF - 56));
      return `<g class="fade" style="animation-delay:${d}s">
  <text x="28" y="${y}" font-size="12.5" class="t2">${esc(label)}</text>
  <text x="${HALF - 28}" y="${y}" font-size="15" font-weight="700" class="ac" text-anchor="end">${fmt(v)}</text>
  <rect x="28" y="${y + 8}" width="${HALF - 56}" height="4" rx="2" fill="${t.panel}"/>
  <rect class="grow" style="animation-delay:${d}s" x="28" y="${y + 8}" width="${bw.toFixed(1)}" height="4" rx="2" fill="${t.accent}"/>
</g>`;
    })
    .join('\n');
  const body = `${prompt(t, 28, 64, 'gh stats', 0, 'regis')}\n${items}${sampleTag(data, t, HALF)}`;
  return frame(t, { w: HALF, h: 300, title: '~/stats', body, label: 'Statistiques GitHub : ' + rows.map((r) => `${r[0]} ${r[1]}`).join(', ') });
}

export function languages({ data, t }) {
  const langs = data.languages;
  const total = langs.reduce((a, l) => a + l.size, 0) || 1;
  const top = langs.slice(0, 5);
  const rest = langs.slice(5).reduce((a, l) => a + l.size, 0);
  if (rest > 0) top.push({ name: 'Autres', size: rest });
  let x = 28;
  const bw = HALF - 56;
  const bar = top
    .map((l, i) => {
      const w = (l.size / total) * bw;
      const seg = `<rect x="${x.toFixed(1)}" y="80" width="${Math.max(w - 2, 1).toFixed(1)}" height="12" rx="3" fill="${t.langs[i % t.langs.length]}"/>`;
      x += w;
      return seg;
    })
    .join('');
  const legend = top
    .map((l, i) => {
      const y = 126 + i * 27;
      const pct = ((l.size / total) * 100).toFixed(1);
      const d = (1.1 + i * 0.1).toFixed(2);
      return `<g class="fade" style="animation-delay:${d}s">
  <rect x="28" y="${y - 10}" width="11" height="11" rx="3" fill="${t.langs[i % t.langs.length]}"/>
  <text x="48" y="${y}" font-size="12.5">${esc(l.name)}</text>
  <text x="${HALF - 28}" y="${y}" font-size="12.5" class="t2" text-anchor="end">${pct}%</text>
</g>`;
    })
    .join('\n');
  const body = `${prompt(t, 28, 64, 'langs --top', 0, 'regis')}
<g class="grow" style="animation-delay:.6s">${bar}</g>
${legend}${sampleTag(data, t, HALF)}`;
  return frame(t, { w: HALF, h: 300, title: '~/languages', body, label: 'Langages les plus utilisés : ' + top.map((l) => `${l.name} ${((l.size / total) * 100).toFixed(0)}%`).join(', ') });
}

const MONTHS = ['janv', 'févr', 'mars', 'avr', 'mai', 'juin', 'juil', 'août', 'sept', 'oct', 'nov', 'déc'];

export function streak({ data, t }) {
  const days = data.calendar.slice(-53 * 7);
  // Align the first column on Sunday like GitHub does.
  const firstDow = new Date(days[0].date + 'T00:00:00Z').getUTCDay();
  const step = 14, size = 11, ox = 58, oy = 152;
  const max = Math.max(...days.map((d) => d.count), 1);
  const level = (c) => (c === 0 ? 0 : Math.min(4, Math.ceil((c / max) * 4)));
  let cells = '', months = '', lastMonth = -1, lastCol = -9;
  days.forEach((d, i) => {
    const idx = i + firstDow;
    const col = Math.floor(idx / 7), row = idx % 7;
    if (col > 52) return;
    const x = ox + col * step, y = oy + row * step;
    cells += `<rect class="fade" style="animation-delay:${(0.8 + col * 0.018).toFixed(2)}s" x="${x}" y="${y}" width="${size}" height="${size}" rx="2.5" fill="${t.levels[level(d.count)]}"><title>${d.date} : ${d.count}</title></rect>`;
    const m = new Date(d.date + 'T00:00:00Z').getUTCMonth();
    if (row === 0 && m !== lastMonth && col < 51 && col - lastCol >= 3) {
      lastCol = col;
      months += `<text x="${x}" y="${oy - 8}" font-size="10.5" class="t2">${MONTHS[m]}</text>`;
      lastMonth = m;
    }
  });
  const dows = [['lun', 1], ['mer', 3], ['ven', 5]].map(([n, r]) => `<text x="${ox - 8}" y="${oy + r * step + 9}" font-size="10" class="t2" text-anchor="end">${n}</text>`).join('');
  const s = data.streak;
  const big = [
    [fmt(s.total), 'contributions sur 12 mois'],
    [`${s.current} j`, 'série en cours'],
    [`${s.longest} j`, 'plus longue série'],
  ]
    .map(([v, l], i) => {
      const x = 28 + i * 270;
      return `<g class="rise" style="animation-delay:${(0.5 + i * 0.15).toFixed(2)}s">
  <text x="${x}" y="98" font-size="26" font-weight="700" class="${i === 1 ? 'ac2' : 'ac'}">${esc(v)}</text>
  <text x="${x}" y="118" font-size="12" class="t2">${esc(l)}</text>
</g>`;
    })
    .join('');
  const legendX = W - 28 - 5 * 14 - 70;
  const legend = `<text x="${legendX - 8}" y="${oy + 7 * step + 22}" font-size="10.5" class="t2" text-anchor="end">moins</text>` +
    t.levels.map((c, i) => `<rect x="${legendX + i * 14}" y="${oy + 7 * step + 12}" width="11" height="11" rx="2.5" fill="${c}"/>`).join('') +
    `<text x="${legendX + 5 * 14 + 4}" y="${oy + 7 * step + 22}" font-size="10.5" class="t2">plus</text>`;
  const body = `${prompt(t, 28, 64, 'git log --since="1 year ago" | heatmap')}
${big}${months}${dows}${cells}${legend}${sampleTag(data, t, W)}`;
  return frame(t, { h: oy + 7 * step + 40, title: '~/contributions', body, label: `${s.total} contributions sur 12 mois, série en cours ${s.current} jours, plus longue série ${s.longest} jours` });
}

export function projectsHead({ cfg, t }) {
  const body = `${prompt(t, 28, 38, 'ls ~/projects --featured')}
<text class="fade" style="animation-delay:1.3s" x="${W - 28}" y="38" font-size="12" text-anchor="end"><tspan class="ac">${cfg.projects.length}</tspan><tspan class="t2"> projets en vedette</tspan></text>`;
  return frame(t, { h: 60, body, label: 'Projets en vedette' });
}

export function project({ cfg, t }, p, i) {
  const desc = wrap(p.description, 12.5, HALF - 56, 3)
    .map((l, k) => `<text x="28" y="${110 + k * 19}" font-size="12.5" class="t2">${esc(l)}</text>`)
    .join('');
  const badge = p.private ? 'privé · client' : 'public';
  const bw = badge.length * 6.6 + 18;
  const langColor = t.langs[i % t.langs.length];
  const tags = p.tags.map((tag) => `#${tag}`).join('  ');
  const body = `
<g class="rise" style="animation-delay:${(0.3 + i * 0.15).toFixed(2)}s">
  <text x="28" y="78" font-size="18" font-weight="700">${esc(p.name)}</text>
  <rect x="${HALF - 28 - bw}" y="62" width="${bw}" height="22" rx="11" fill="none" stroke="${p.private ? t.accent2 : t.ok}"/>
  <text x="${HALF - 28 - bw / 2}" y="77" font-size="11" text-anchor="middle" fill="${p.private ? t.accent2 : t.ok}">${badge}</text>
  ${desc}
  <circle cx="34" cy="183" r="5" fill="${langColor}"/>
  <text x="46" y="187" font-size="12">${esc(p.language)}</text>
  <text x="${HALF - 28}" y="187" font-size="11.5" class="ac" text-anchor="end">${esc(tags)}</text>
</g>`;
  return frame(t, { w: HALF, h: 210, title: `~/projects/${p.repo}`, body, label: `${p.name} : ${p.description} Langage : ${p.language}.` });
}

export function link({ t }, l) {
  const w = 200, ic = icon(l.icon, t);
  const body = `
<g transform="translate(18 21) scale(1)"><path d="${ic.path}" fill="${ic.color}"/></g>
<text x="54" y="31" font-size="13" font-weight="700">${esc(l.label)}</text>
<text x="54" y="49" font-size="11" class="t2">${esc(l.handle.length > 20 ? l.handle.slice(0, 19) + '…' : l.handle)}</text>
<text x="${w - 16}" y="31" font-size="13" class="ac" text-anchor="end">↗</text>`;
  return frame(t, { w, h: 66, body, label: `${l.label} : ${l.handle}` });
}

export function footer({ t }) {
  const body = `${prompt(t, 28, 34, 'git push origin main')}
<text class="fade t2" style="animation-delay:1.6s" x="28" y="58" font-size="13">Everything up-to-date. <tspan class="ac">Merci de la visite, à bientôt.</tspan></text>
<rect class="blink" x="${28 + 54 * 7.8}" y="47" width="8" height="14" fill="${t.accent}" style="animation-delay:2s"/>`;
  return frame(t, { h: 78, body, label: 'git push origin main. Everything up-to-date. Merci de la visite.' });
}

function sampleTag(data, t, w) {
  return data.sample ? `<text x="${w - 18}" y="25" font-size="10" class="t2" text-anchor="end">données d'exemple</text>` : '';
}
