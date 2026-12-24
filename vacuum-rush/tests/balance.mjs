// Economy measurement: plays the whole campaign with the real simulation and spends coins between levels.
// node tests/balance.mjs [--quick]   Results are written to docs/data/balance.json
import fs from 'node:fs'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { buildLevel } from '../src/content/levels.js'; import { Sim, equipment } from '../src/game/sim.js'; import { autoplay } from '../src/game/bot.js'; import * as P from '../src/meta/profile.js'; import { STATS, ECO } from '../src/content/economy.js';
const CAMPAIGNS = [['balanced', 'direct', 1], ['balanced', 'average', 0.9], ['power', 'direct', 1], ['range', 'direct', 1], ['speed', 'direct', 1], ['none', 'direct', 0.9]];
const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)], p90 = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length * 0.9)];
function spend(p, how) {
  let n = 0; if (how === 'none') return 0;
  for (;;) { const order = [...STATS].sort((a, b) => p.stats[a] - p.stats[b]); let s = order[0]; if (how !== 'balanced') { const lead = p.stats[how] - Math.min(...STATS.filter((k) => k !== how).map((k) => p.stats[k])); s = lead < 25 && p.stats[how] < ECO.maxStat ? how : order.find((k) => k !== how); } if (p.stats[s] >= ECO.maxStat) s = order.find((k) => p.stats[k] < ECO.maxStat); if (!s || !P.buyStat(p, s)) return n; n++; }
}
function campaign([how, style, goal]) {
  const p = P.newProfile('en'), rows = [], t0 = Date.now(); let stuck = 0;
  for (let id = 1; id <= 200; id++) { const at = P.newAttempt(p, 'level', id, id), sim = new Sim(buildLevel(id), equipment(at.stats, at.model)); autoplay(sim, style, goal, 60 * 60 * 30); at.secs = sim.tick / 60; if (sim.stars < 2) { stuck = id;  } const r = P.settle(p, at, sim); if (!r) break; const buys = spend(p, how); rows.push({ id, secs: Math.round(at.secs), stars: r.stars, coins: r.total, buys, ...p.stats, wallet: p.coins }); }
  const seg = (w, f) => rows.filter((r) => Math.ceil(r.id / 10) === w && f((r.id - 1) % 10 + 1)).map((r) => r.secs), tab = [1, 5, 10, 15, 20].map((w) => { const first = seg(w, (l) => l === 1)[0], n = seg(w, (l) => l !== 10), row = rows[w * 10 - 1]; return { w, first, median: med(n), p90: p90(n), mega: seg(w, (l) => l === 10)[0], stats: `${row.power}/${row.range}/${row.speed}`, wallet: row.wallet }; });
  const hours = rows.reduce((a, r) => a + r.secs, 0) / 3600; const title = (`\n${how} / ${style} / ${goal * 100}%  total ${hours.toFixed(2)} h  first5 buys ${rows.slice(0, 5).reduce((a, r) => a + r.buys, 0)}  found ${P.collected(p)} gold ${P.goldCollected(p)} stars ${P.starTotal(p)} stuck ${stuck}  (${((Date.now() - t0) / 1000).toFixed(0)} s)`); 
  return { title, how, style, goal, hours, first5: rows.slice(0, 5).reduce((a, r) => a + r.buys, 0), found: P.collected(p), gold: P.goldCollected(p), stars: P.starTotal(p), stuck, tab, rows };
}
if (!isMainThread) parentPort.postMessage(campaign(workerData)); else {
const out = await Promise.all(CAMPAIGNS.map((c) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: c }); w.on('message', ok); w.on('error', no); })));
for (const o of out) { console.log(o.title); console.table(o.tab); delete o.title; }
fs.mkdirSync('docs/data', { recursive: true }); fs.writeFileSync('docs/data/balance.json', JSON.stringify(out));
}
