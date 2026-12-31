// Seeded batch runs with the real run/physics/combat code and the scripted player in src/sim/bot.js.
// node tools/balance.mjs '{"n":16,"diff":"normal","style":"mono","forge":"F01","cfg":{"battle.hpSlope":0.12}}' [--json out.json]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import os from 'node:os'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const EL = ['fire', 'ice', 'volt', 'nature', 'earth', 'water', 'light', 'shadow'], RO = ['warrior', 'archer', 'mage', 'assassin'];
export async function simOne(job) {
  const { CFG } = await import('../src/core/config.js'); for (const k in job.cfg || {}) { const p = k.split('.'); let o = CFG; while (p.length > 1) o = o[p.shift()]; o[p[0]] = job.cfg[k]; }
  const { newRun } = await import('../src/sim/run.js'); const { playRun } = await import('../src/sim/bot.js'); const { MODS } = await import('../src/data/mods.js');
  const s = job.seed, start = MODS.filter(m => !m.unlock).map(m => m.id), casts = [];
  const run = newRun({ seed: s * 7717 + 13, forge: job.forge || 'F01', affinity: job.aff || EL[s % 8], focusRole: RO[(s >> 1) % 4], difficulty: job.diff || 'normal', mode: job.maxWave > 30 ? 'endless' : 'campaign', biome: job.biome, pool: job.pool === 'start' ? { mods: start, orbs: ['ORB02', 'ORB06', 'ORB09', 'ORB11'], biomes: ['garden', 'frost', 'core'] } : {} });
  const r = playRun(run, { style: job.style, maxWave: job.maxWave || 30, trials: 10, onCast: (c, rn) => { for (const q of c.results) casts.push([rn.wave, q.E, q.role, q.el, c.t, c.collisions, c.returns, c.capHit ? 1 : 0, c.rescues]); } });
  const by = w => r.log.find(l => l.w === w), first = n => { const l = r.log.find(l => l.units.includes(String(n))); return l ? l.w : null; };
  return { seed: s, aff: run.home || run.affinity, win: r.win, reached: r.reached, why: run.outcome ? run.outcome.why : 'max', core: [10, 20, 30].map(w => by(w) ? by(w).core : null), log: r.log, first: { m: run.stats.firstMerge, s3: first(3), s4: first(4), s5: first(5) }, casts, made: run.stats.made, spent: run.stats.spent, goldIn: run.stats.goldIn, arkIn: run.stats.arkIn, arkOut: run.stats.arkOut, reactions: run.stats.reactions, bosses: run.stats.bosses, boss: run.boss, passives: Object.keys(run.passives).length, slots: run.slotsOpen };
}
if (!isMainThread) { parentPort.on('message', async ([k, j]) => parentPort.postMessage([k, await simOne(j)])); }
export function batch(jobs) { // results come back in the order of the jobs: sorting by finishing time would put early defeats first
  return new Promise((res, rej) => { const out = [], n = Math.min(os.cpus().length, jobs.length, 4); let i = 0, live = n; for (let k = 0; k < n; k++) { const w = new Worker(fileURLToPath(import.meta.url)); const next = () => { if (i < jobs.length) w.postMessage([i, jobs[i++]]); else { w.terminate(); if (--live === 0) res(out); } }; w.on('message', ([k, m]) => { out[k] = m; next(); }); w.on('error', rej); next(); } });
}
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : 0; };
export function digest(R) {
  const L = R.flatMap(r => r.log), N = L.filter(l => l.w % 5), B = L.filter(l => l.w % 10 === 0), C = R.flatMap(r => r.casts), ch = c => C.filter(x => Math.ceil(x[0] / 10) === c), hist = {}; for (const r of R) if (!r.win) hist[r.reached] = (hist[r.reached] || 0) + 1;
  const roles = {}; for (const c of C) roles[c[2]] = (roles[c[2]] || 0) + 1; for (const k in roles) roles[k] = Math.round(roles[k] / C.length * 100);
  return { n: R.length, win: R.filter(r => r.win).length / R.length, reach10: R.filter(r => r.reached >= 10 && r.log[9].win).length / R.length, reach20: R.filter(r => r.reached >= 20 && r.log[19].win).length / R.length, lostAt: hist, core: [0, 1, 2].map(i => Math.round(avg(R.map(r => r.core[i]).filter(v => v !== null)))), leakWaves: +(L.filter((l, i) => !l.win || (i && L[i - 1].w === l.w - 1 && l.core < L[i - 1].core)).length / L.length).toFixed(3), failWaves: +(L.filter(l => !l.win).length / L.length).toFixed(3), tNormal: +avg(N.map(l => l.t)).toFixed(1), tNormalP90: q(N.map(l => l.t), .9), tBoss: +avg(B.filter(l => l.bt).map(l => l.bt)).toFixed(1), E: [1, 2, 3].map(c => +avg(ch(c).map(x => x[1])).toFixed(1)), castT: +avg(C.map(c => c[4])).toFixed(2), castP95: +q(C.map(c => c[4]), .95).toFixed(2), first: ['m', 's3', 's4', 's5'].map(k => { const v = R.map(r => r.first[k]).filter(Boolean); return k + ':' + (v.length ? q(v, .5) + ' (' + v.length + ')' : '-'); }).join(' '), roles, raw30: Math.round(avg(R.filter(r => r.reached >= 30).map(r => r.log[29].raw))) };
}
if (isMainThread && process.argv[1] === fileURLToPath(import.meta.url)) {
  const o = JSON.parse(process.argv[2] || '{}'), n = o.n || 16, t = Date.now(); const R = await batch(Array.from({ length: n }, (_, i) => ({ ...o, seed: (o.from || 1) + i })));
  const d = digest(R); console.log(JSON.stringify(o), ((Date.now() - t) / 1000).toFixed(0) + 's'); console.log(JSON.stringify(d)); const i = process.argv.indexOf('--json'); if (i > 0) fs.writeFileSync(process.argv[i + 1], JSON.stringify({ o, d, R }));
}
