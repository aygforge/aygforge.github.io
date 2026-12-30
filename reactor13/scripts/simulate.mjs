// Balance simulator. Usage: node scripts/simulate.mjs [--seeds 100] [--tech none|build] [--only C1A,C1B] [--csv file] [--quiet]
import { writeFileSync } from 'node:fs';
import { fork } from 'node:child_process';
import { cpus } from 'node:os';
import { CONTRACTS } from '../src/data/contracts.js';
import { BLUEPRINTS } from '../src/data/blueprints.js';
import { playContract, POLICIES } from './policies.mjs';
import { contractOrder } from '../src/data/contracts.js';

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
const SEEDS = Number(arg('seeds', 100));
const only = arg('only', null)?.split(',');
const FIRST_SEED = 1000;

/** Representative career build: BP from first clears only, spent alternately on Generation and Resilience, then Control, then Analysis. */
export function buildFor(contractId) {
  let bp = CONTRACTS.slice(0, contractOrder(contractId)).reduce((a, c) => a + c.reward, 0);
  const order = [];
  for (let d = 1; d <= 8; d += 1) order.push(`A${d}`, `C${d}`);
  for (let d = 1; d <= 8; d += 1) order.push(`B${d}`);
  for (let d = 1; d <= 8; d += 1) order.push(`D${d}`);
  const out = [];
  for (const id of order) { const n = BLUEPRINTS.find((x) => x.id === id); if (n.cost > bp) break; bp -= n.cost; out.push(id); }
  return out;
}
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
const mode = (a) => { const m = {}; for (const x of a) m[x] = (m[x] ?? 0) + 1; const e = Object.entries(m).sort((x, y) => y[1] - x[1])[0]; return e ? `${e[0]} (${e[1]})` : ''; };

export function simulate({ seeds = SEEDS, tech = 'none', contracts = CONTRACTS.map((c) => c.id) }) {
  const rows = [];
  for (const id of contracts) for (const policy of Object.keys(POLICIES)) {
    const runs = [];
    const build = tech === 'build' ? buildFor(id) : [];
    for (let k = 0; k < seeds; k += 1) runs.push(playContract({ contractId: id, seed: FIRST_SEED + k, policy, tech: build }));
    const win = runs.filter((r) => r.result.success);
    const lose = runs.filter((r) => !r.result.success);
    rows.push({
      contract: id, policy, build: tech, seeds, wins: win.length, rate: Math.round((100 * win.length) / seeds),
      medTurns: median(win.map((r) => r.turn)), medEnergy: median(runs.map((r) => r.generated)), peakEnergy: Math.max(...runs.map((r) => r.generated)),
      medPeakPulse: median(runs.map((r) => r.counters.peakPulse)), medIntegrity: median(runs.map((r) => r.integrity)),
      peakHeat: Math.max(...runs.map((r) => r.counters.peakHeat)), avgOverheats: Math.round((10 * runs.reduce((a, r) => a + r.counters.overheats, 0)) / seeds) / 10,
      medFirstBuy: median(runs.map((r) => Math.min(r.counters.firstBuyTurn ?? 99, r.tierTurns[0] ?? 99))), medFirstTier: median(runs.map((r) => r.tierTurns[0] ?? 99)), medTier: median(runs.map((r) => r.tier)),
      gold: win.filter((r) => r.result.medal === 'gold').length, silver: win.filter((r) => r.result.medal === 'silver').length,
      failure: mode(lose.map((r) => (r.result.reason === 'integrity' ? 'integrity' : 'pulse limit'))),
      shortfall: mode(lose.filter((r) => r.result.reason === 'pulses').flatMap((r) => r.result.objectives.filter((o) => !o.done).map((o) => o.type))),
    });
  }
  return rows;
}
/** Splits the job list over worker processes. Every run is seeded, so the split never changes results. */
async function simulateParallel(jobs, seeds) {
  const n = Math.max(1, Math.min(cpus().length, jobs.length));
  const results = [];
  let cursor = 0;
  await Promise.all(Array.from({ length: n }, () => new Promise((resolve, reject) => {
    const child = fork(new URL(import.meta.url).pathname, ['--worker']);
    const feed = () => { if (cursor < jobs.length) { const i = cursor; cursor += 1; child.send({ i, seeds, ...jobs[i] }); } else { child.disconnect(); resolve(); } };
    child.on('message', (m) => { results[m.i] = m.rows; feed(); });
    child.on('error', reject);
    child.on('exit', (code) => { if (code) reject(new Error(`worker exited with ${code}`)); });
    feed();
  })));
  return results.flat();
}
if (process.argv.includes('--worker')) {
  process.on('message', (m) => process.send({ i: m.i, rows: simulate({ seeds: m.seeds, tech: m.tech, contracts: [m.id] }) }));
} else if (import.meta.url === `file://${process.argv[1]}`) {
  const t0 = Date.now();
  const jobs = arg('tech', 'none').split(',').flatMap((tech) => (only ?? CONTRACTS.map((c) => c.id)).map((id) => ({ tech, id })));
  const rows = await simulateParallel(jobs, SEEDS);
  if (!process.argv.includes('--quiet')) for (const r of rows) console.log([r.contract, r.policy.padEnd(6), r.build, `${r.rate}%`.padStart(4), `t${r.medTurns}`, `E${r.medEnergy}`, `pk${r.medPeakPulse}`, `int${r.medIntegrity}`, `oh${r.avgOverheats}`, `buy${r.medFirstBuy}`, `tier@${r.medFirstTier}->${r.medTier}`, `G${r.gold}`, r.failure, r.shortfall].join('  '));
  const csv = arg('csv', null);
  if (csv) {
    const cols = Object.keys(rows[0]);
    writeFileSync(csv, `${cols.join(',')}\n${rows.map((r) => cols.map((c) => JSON.stringify(r[c] ?? '')).join(',')).join('\n')}\n`);
  }
  console.error(`${rows.length} rows, ${rows.reduce((a, r) => a + r.seeds, 0)} runs, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}
