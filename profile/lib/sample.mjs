// Plausible fake data so the cards can be drawn before the first fetch.
import { rng } from './core.mjs';

export function sampleData() {
  const r = rng('sample');
  const calendar = [];
  const today = new Date();
  for (let i = 370; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(d.getUTCDate() - i);
    const v = r();
    calendar.push({ date: d.toISOString().slice(0, 10), count: v < 0.35 ? 0 : Math.floor(v * v * 14) });
  }
  return {
    sample: true,
    stats: { contributions: 1240, commits: 980, prs: 64, issues: 21, repos: 16, stars: 12 },
    languages: [
      { name: 'TypeScript', size: 720 },
      { name: 'PHP', size: 120 },
      { name: 'Python', size: 60 },
      { name: 'CSS', size: 50 },
      { name: 'JavaScript', size: 30 },
      { name: 'Shell', size: 10 },
    ],
    calendar,
    streak: streakOf(calendar),
  };
}

export function streakOf(calendar) {
  let longest = 0, run = 0, total = 0;
  for (const d of calendar) {
    total += d.count;
    run = d.count > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  // Today with no contribution yet doesn't break the current streak.
  let current = 0;
  const days = [...calendar];
  if (days.length && days[days.length - 1].count === 0) days.pop();
  for (let i = days.length - 1; i >= 0 && days[i].count > 0; i--) current++;
  return { total, current, longest };
}
