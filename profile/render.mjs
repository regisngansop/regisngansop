// Draws every card (dark + light) into profile/cards/ and writes README.md.
// Edit profile/config.json, then run `npm run render`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cards from './lib/cards.mjs';
import { sampleData } from './lib/sample.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'profile/config.json'), 'utf8'));
const dataFile = path.join(ROOT, 'profile/data/github.json');
const data = fs.existsSync(dataFile) ? { ...JSON.parse(fs.readFileSync(dataFile, 'utf8')), sample: false } : sampleData();
if (data.sample) console.log('No profile/data/github.json yet: drawing sample data.');

const out = path.join(ROOT, 'profile/cards');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const projects = cfg.projects.slice(0, 4);
const links = cfg.links.slice(0, 4);
const jobs = [
  ['header', (c) => cards.header(c)],
  ['about', (c) => cards.about(c)],
  ['stack', (c) => cards.stack(c)],
  ['stats', (c) => cards.stats(c)],
  ['languages', (c) => cards.languages(c)],
  ['streak', (c) => cards.streak(c)],
  ['projects', (c) => cards.projectsHead(c)],
  ...projects.map((p, i) => [`project-${i + 1}`, (c) => cards.project(c, p, i)]),
  ...links.map((l, i) => [`link-${i + 1}`, (c) => cards.link(c, l)]),
  ['footer', (c) => cards.footer(c)],
];
for (const mode of ['dark', 'light']) {
  const ctx = { cfg, data, t: cfg.theme[mode], mode };
  for (const [name, fn] of jobs) fs.writeFileSync(path.join(out, `${name}-${mode}.svg`), fn(ctx));
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const pic = (name, alt, width) => `<picture>
    <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg">
    <img src="profile/cards/${name}-dark.svg" alt="${esc(alt)}" width="${width}">
  </picture>`;
const linked = (url, inner) => (url ? `<a href="${esc(url)}">${inner}</a>` : inner);
const row = (...items) => `<p align="center">\n  ${items.join('\n  ')}\n</p>\n`;
const projectUrl = (p) => (p.private ? '' : p.url || `https://github.com/${cfg.username}/${p.repo}`);

let md = `<!-- Généré par profile/render.mjs : modifiez profile/config.json, pas ce fichier. -->\n\n`;
md += row(pic('header', `${cfg.fullName} : ${cfg.role}`, '100%'));
md += row(pic('about', 'À propos, façon git log : ' + cfg.about.map((a) => `${a.type}: ${a.message}`).join(' ; '), '100%'));
md += row(pic('stack', 'Stack : ' + cfg.stack.map((s) => s.name).join(', '), '100%'));
md += row(pic('stats', 'Statistiques GitHub', '49%'), pic('languages', 'Langages les plus utilisés', '49%'));
md += row(pic('streak', 'Contributions des 12 derniers mois et séries', '100%'));
md += row(pic('projects', 'Projets en vedette', '100%'));
for (let i = 0; i < projects.length; i += 2) {
  md += row(...projects.slice(i, i + 2).map((p, k) => linked(projectUrl(p), pic(`project-${i + k + 1}`, `${p.name} : ${p.description}`, '49%'))));
}
md += row(...links.map((l, i) => linked(l.url, pic(`link-${i + 1}`, `${l.label} : ${l.handle}`, '24%'))));
md += row(pic('footer', 'git push origin main. Everything up-to-date.', '100%'));
fs.writeFileSync(path.join(ROOT, 'README.md'), md);
console.log(`Wrote ${jobs.length * 2} cards and README.md`);
