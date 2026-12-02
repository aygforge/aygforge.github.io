// npm run balance:fullrun — full-biome balance audit through the PRODUCTION GameController.
// 5 strategies × N seeds (default 100), each a complete Storage Halls run: real topology and routing,
// persistent HP, real card rewards, Satchel, caches, Safe Rooms, events, elite and boss. Strategies
// run in parallel child processes; output: tests/output/fullrun_balance.json (raw + aggregates).
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { withViteNode } from './lib/viteNode.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const N = Number(process.env.TFW_RUNS || 100);
const STRATS = ['body_rush', 'defensive', 'selective_part_break', 'selective_dismantle', 'adaptive_hybrid'];

if (process.env.TFW_STRAT) {
  // worker: one strategy
  await withViteNode(root, async (load) => {
    const { playFullRun } = await load('/tests/sim/fullRunBot.js');
    const runs = [];
    for (let i = 0; i < N; i++) {
      const r = playFullRun(`FULL-${i}`, process.env.TFW_STRAT);
      delete r.trace;
      runs.push(r);
    }
    fs.writeFileSync(path.join(root, `tests/output/fullrun_${process.env.TFW_STRAT}.json`), JSON.stringify(runs));
  });
  process.exit(0);
}

fs.mkdirSync(path.join(root, 'tests/output'), { recursive: true });
const t0 = Date.now();
await Promise.all(STRATS.map((s) => new Promise((res, rej) => {
  const p = spawn(process.execPath, [new URL(import.meta.url).pathname], { env: { ...process.env, TFW_STRAT: s }, stdio: 'inherit' });
  p.on('exit', (c) => (c === 0 ? res() : rej(new Error(`${s} exited ${c}`))));
})));

const pct = (a, b) => (b ? +(a / b).toFixed(3) : 0);
const avg = (xs) => (xs.length ? +(xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(2) : 0);
const out = { generatedAt: new Date().toISOString(), runsPerStrategy: N, seeds: `FULL-0 … FULL-${N - 1}`, wallMs: Date.now() - t0, method: 'Greedy bots issuing only player commands through GameController (no debug HP/cards/energy). Turns/actions are bot counts, not human play time.', strategies: {} };
for (const s of STRATS) {
  const runs = JSON.parse(fs.readFileSync(path.join(root, `tests/output/fullrun_${s}.json`), 'utf8'));
  const combats = runs.flatMap((r) => r.combats);
  const byEnc = {};
  for (const c of combats) { const e = (byEnc[c.enc] = byEnc[c.enc] || { n: 0, win: 0, turns: [], hp: [] }); e.n++; e.win += c.result === 'victory'; e.turns.push(c.turns); e.hp.push(c.hpLost); }
  const boss = runs.filter((r) => r.reachedBoss);
  const bossFights = combats.filter((c) => c.context === 'boss');
  const bossWins = bossFights.filter((c) => c.result === 'victory');
  const elite = combats.filter((c) => c.context === 'elite');
  const picks = {}; for (const r of runs) for (const [k, v] of Object.entries(r.cardPicks)) picks[k] = (picks[k] || 0) + v;
  const defeats = {}; for (const r of runs) if (r.defeatBy) defeats[r.defeatBy] = (defeats[r.defeatBy] || 0) + 1;
  const q = { damaged: 0, intact: 0, pristine: 0 }; for (const r of runs) for (const k of Object.keys(q)) q[k] += r.quality[k] || 0;
  out.strategies[s] = {
    completionRate: pct(runs.filter((r) => r.completed).length, runs.length),
    eliteWinRate: pct(elite.filter((c) => c.result === 'victory').length, elite.length),
    bossReachRate: pct(boss.length, runs.length),
    avgHpAtBoss: avg(boss.map((r) => r.bossReachedHp)),
    bossVictoryRate: pct(bossWins.length, bossFights.length),
    bossVictories: { bodyOnly: bossWins.filter((c) => c.broken + c.removed === 0).length, partFocused: bossWins.filter((c) => c.broken + c.removed >= 2).length, total: bossWins.length },
    avgCombatTurns: avg(combats.map((c) => c.turns)),
    avgBossTurns: avg(bossFights.map((c) => c.turns)),
    avgHpLostPerCombat: avg(combats.map((c) => c.hpLost)),
    combatsPerRun: avg(runs.map((r) => r.combats.length)),
    safeRoomUsesPerRun: avg(runs.map((r) => r.safeUsed)),
    finalDeckSize: avg(runs.map((r) => r.deck)),
    inventoryFill: avg(runs.map((r) => r.invUsed / r.invCap)),
    partsPerRun: { broken: avg(runs.map((r) => r.parts.broken || 0)), removed: avg(runs.map((r) => r.parts.removed || 0)) },
    qualityPerRun: Object.fromEntries(Object.entries(q).map(([k, v]) => [k, +(v / runs.length).toFixed(2)])),
    stepsPerRun: avg(runs.map((r) => r.steps)),
    cardPicks: Object.fromEntries(Object.entries(picks).sort((a, b) => b[1] - a[1])),
    skipsPerRun: avg(runs.map((r) => r.skips)),
    defeatCauses: Object.fromEntries(Object.entries(defeats).sort((a, b) => b[1] - a[1])),
    encounters: Object.fromEntries(Object.entries(byEnc).sort().map(([k, v]) => [k, { fights: v.n, winRate: pct(v.win, v.n), avgTurns: avg(v.turns), avgHpLost: avg(v.hp) }])),
  };
  fs.rmSync(path.join(root, `tests/output/fullrun_${s}.json`));
}
fs.writeFileSync(path.join(root, 'tests/output/fullrun_balance.json'), JSON.stringify(out, null, 1));
for (const [s, v] of Object.entries(out.strategies)) console.log(s.padEnd(22), 'complete', v.completionRate, 'elite', v.eliteWinRate, 'bossReach', v.bossReachRate, 'hp@boss', v.avgHpAtBoss, 'bossWin', v.bossVictoryRate, JSON.stringify(v.bossVictories), 'bossTurns', v.avgBossTurns);
console.log('wall', Math.round(out.wallMs / 1000), 's');
