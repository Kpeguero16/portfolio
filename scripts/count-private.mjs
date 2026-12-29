// Writes data/private-count.json: how many PRs Khalil has merged into the private Swarms API repo.
// Only the number and the date are saved. Titles and links from that repo must never reach this public one.
// Then runs fetch-prs.mjs, which adds the number to the PR total.
// Run it on a machine whose gh login can read the repo; the scheduled workflow can't:
//   GITHUB_TOKEN=$(gh auth token) node scripts/count-private.mjs
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
if (!token) { console.error('Set GITHUB_TOKEN (or GH_TOKEN).'); process.exit(1); }

const query = `query {
  repository(owner: "The-Swarm-Corporation", name: "Swarms-API") { id }
  search(query: "author:Kpeguero16 is:pr is:merged repo:The-Swarm-Corporation/Swarms-API", type: ISSUE) { issueCount }
}`;
const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'portfolio-pr-refresh' },
  body: JSON.stringify({ query }),
});
const body = await res.json();
// a login that can't read the repo gets an error here, not a count of 0
if (!res.ok || body.errors || !body.data?.repository) { console.error(JSON.stringify(body.errors || body)); process.exit(1); }

const count = body.data.search.issueCount;
const outPath = new URL('../data/private-count.json', import.meta.url);
const before = existsSync(outPath) ? JSON.parse(readFileSync(outPath, 'utf8')).count : 0;
if (!count || count < before) {
  console.error(`Search returned ${count} PRs but data/private-count.json has ${before}. Leaving the file alone.`);
  process.exit(1);
}
writeFileSync(outPath, `${JSON.stringify({ count, asOf: new Date().toISOString().slice(0, 10) })}\n`);
console.log(`wrote private count ${count}`);
await import('./fetch-prs.mjs');
