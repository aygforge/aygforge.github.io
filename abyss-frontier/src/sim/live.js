// Read-only quest progress for the dive HUD.
import { questOf } from '../data/catalog.js';
import { cargoGross } from './dive.js';
import { questProgress } from './economy.js';
/** Returns [{q, cur, max, unit, ok, bad}] for the quests snapshotted at dive start. */
export function liveQuests(S, d) {
  const oil = Object.values(d.stats.oil).reduce((a, b) => a + b, 0), hz = Object.values(d.stats.hz).reduce((a, b) => a + b, 0), has = (o) => d.cargo.filter((c) => c.o === o).length;
  return d.snapshot.map((id) => {
    const q = questOf(id), base = questProgress(S, q), r = (cur, max, unit = '', bad = false) => ({ q, cur: Math.min(max, Math.floor(cur)), max, unit, ok: !bad && cur >= max, bad });
    if (q.type === 'sell') return r(base + has(q.ore), q.n); if (q.type === 'oil') return r(base + oil, q.n); if (q.type === 'level' || q.type === 'repair') return { ...r(base + (q.type === 'repair' ? d.stats.kit : 0), q.n), port: true };
    if (q.type === 'streak') return r(base + (d.stats.maxDepth >= 20 ? 1 : 0), q.n, '', d.stats.kit > 0);
    const c = q.c, L = []; if (c.fuelMax && d.stats.startPct > c.fuelMax) return r(0, 1, 'fuel', true); if (c.minHp && d.stats.minHp * 100 < c.minHp) return r(0, 1, 'hp', true);
    if (c.oil) L.push(r(oil, c.oil)); if (c.oilAnt) L.push(r(d.stats.oil.antique_oil || 0, c.oilAnt)); if (c.hazard) L.push(r(hz > 0 ? 1 : 0, 1)); if (c.depth) L.push(r(d.stats.maxDepth, c.depth, 'm')); if (c.sold) for (const k in c.sold) L.push(r(has(k), c.sold[k])); if (c.low) L.push(r(d.cargo.filter((x) => x.o === c.low && x.l).length, 1));
    if (c.count) L.push(r(d.cargo.length, c.count)); if (c.gross) L.push(r(cargoGross(d), c.gross)); if (c.full) L.push(r(d.cargo.length, d.baseCargo)); if (c.exitMax) { const p = (100 * d.hp) / d.hpMax; L.push({ q, cur: Math.round(p), max: c.exitMax, unit: '%', ok: p <= c.exitMax, low: true }); }
    if (q.type === 'dives') L.push(r(d.stats.maxDepth, 20, 'm')); return L.find((x) => !x.ok) || L[L.length - 1];
  });
}
