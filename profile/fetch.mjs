// Pulls stats, languages and the contribution calendar from the GitHub GraphQL
// API and saves them to profile/data/github.json for render.mjs.
// Token: PROFILE_TOKEN (a personal token, counts private work) or GITHUB_TOKEN.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { streakOf } from './lib/sample.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'profile/config.json'), 'utf8'));
const token = process.env.PROFILE_TOKEN || process.env.GITHUB_TOKEN;
if (!token) {
  console.error('Set PROFILE_TOKEN or GITHUB_TOKEN.');
  process.exit(1);
}

async function gql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-cards' },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors) throw new Error(JSON.stringify(json.errors));
  return json.data;
}

const to = new Date();
const from = new Date(to);
from.setUTCFullYear(from.getUTCFullYear() - 1);

const user = (await gql(
  `query($login:String!,$from:DateTime!,$to:DateTime!){
    user(login:$login){
      followers{totalCount}
      contributionsCollection(from:$from,to:$to){
        totalCommitContributions restrictedContributionsCount
        totalPullRequestContributions totalIssueContributions
        contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount } } }
      }
      pullRequests{totalCount}
      issues{totalCount}
    }
  }`,
  { login: cfg.username, from: from.toISOString(), to: to.toISOString() },
)).user;

// Repositories the token can see (private ones only with a personal token).
const repos = [];
let after = null;
do {
  const page = (await gql(
    `query($login:String!,$after:String){
      user(login:$login){ repositories(first:100, after:$after, ownerAffiliations:OWNER, isFork:false){
        pageInfo{hasNextPage endCursor}
        nodes{ stargazerCount languages(first:10, orderBy:{field:SIZE,direction:DESC}){ edges{ size node{name} } } }
      } }
    }`,
    { login: cfg.username, after },
  )).user.repositories;
  repos.push(...page.nodes);
  after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
} while (after);

const ignore = new Set(cfg.ignoreLanguages || ['HTML', 'Dockerfile', 'Makefile']);
const langs = {};
for (const r of repos) for (const e of r.languages.edges) if (!ignore.has(e.node.name)) langs[e.node.name] = (langs[e.node.name] || 0) + e.size;

const cc = user.contributionsCollection;
const calendar = cc.contributionCalendar.weeks.flatMap((w) => w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount })));
const data = {
  generatedAt: new Date().toISOString(),
  stats: {
    contributions: cc.contributionCalendar.totalContributions,
    commits: cc.totalCommitContributions + cc.restrictedContributionsCount,
    prs: user.pullRequests.totalCount,
    issues: user.issues.totalCount,
    repos: repos.length,
    stars: repos.reduce((a, r) => a + r.stargazerCount, 0),
  },
  languages: Object.entries(langs).map(([name, size]) => ({ name, size })).sort((a, b) => b.size - a.size),
  calendar,
  streak: streakOf(calendar),
};
fs.mkdirSync(path.join(ROOT, 'profile/data'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'profile/data/github.json'), JSON.stringify(data, null, 2));
console.log('Saved', data.stats, `${data.languages.length} languages`);
