// Industry production, city consumption, daily metrics and monthly growth.
import { CITIES, FACILITIES, RECIPES, cityById, facById, CITY_USE, ROLE_USE, STATIONS, BAL } from '../data/registries.js';
import { cityUse, facIn, facOut, facExp } from '../operations/freight.js';
import { potential } from '../operations/pax.js';
import { clamp, dayOf, rnd } from '../core/util.js';
export const cityDay = () => ({ pot: 0, gen: 0, road: 0, over: 0, lost: 0, del: 0, otn: 0, fare: 0, base: 0, by: {}, fby: {}, to: {}, fneed: 0, fdel: 0 });
const facDay = () => ({ in: {}, ex: {}, sh: {}, made: {}, truck: {}, used: {}, road: {} });
export function initWorld(S) {
  S.city = {}; S.fac = {};
  for (const c of CITIES) { S.city[c.id] = { pop: c.pop, st: 1, need: {}, res: {}, od: {}, d: cityDay(), dc: {}, h: [], gr: null, last: 0, imp: {} }; const u = { ...CITY_USE, ...ROLE_USE[c.role] }; for (const g in u) { S.city[c.id].need[g] = 0; S.city[c.id].res[g] = 0; } }
  for (const f of FACILITIES) { const r = RECIPES[f.type], q = { type: f.type, k: 1, inp: {}, out: {}, exp: {}, res: {}, fr: {}, d: facDay(), h: [], by: {}, low: 0, lastIn: -9999, lastOut: -9999 }; for (const g in r.in) q.inp[g] = r.in[g] * 2000; for (const g in r.out) q.out[g] = r.out[g] * 1000; for (const g in r.exp || {}) q.exp[g] = r.exp[g] * 1000; S.fac[f.id] = q; }
  for (const c of CITIES) { const u = cityUse(S, c.id); for (const g in u) S.city[c.id].need[g] = u[g]; }
}
const carry = (o, k, v) => { const x = (o[k] || 0) + v, n = Math.floor(x + 1e-9); o[k] = Math.round((x - n) * 1e6) / 1e6; return n; };
export function hourlyIndustry(S) {
  for (const f of FACILITIES) {
    if (!S.open.includes(f.region)) continue; const q = S.fac[f.id], I = facIn(S, f.id), O = facOut(S, f.id), ins = Object.keys(I); let ratio = 1;
    if (ins.length) {
      for (const g of ins) { const want = I[g] / 24; if ((q.inp[g] || 0) < want) { const tr = carry(q.fr, 'k' + g, want * 0.25); q.inp[g] = (q.inp[g] || 0) + tr; q.d.truck[g] = (q.d.truck[g] || 0) + tr; } ratio = Math.min(ratio, clamp((q.inp[g] || 0) / want, 0, 1)); }
    }
    let room = 1; for (const g in O) { const cap = O[g] * 2; room = Math.min(room, clamp((cap - (q.out[g] || 0)) / (O[g] / 24), 0, 1)); } if (Object.keys(O).length > 1) { room = 0; for (const g in O) room = Math.max(room, clamp((O[g] * 2 - (q.out[g] || 0)) / (O[g] / 24), 0, 1)); } ratio = Math.min(ratio, room);
    if (ratio > 0) { for (const g of ins) { const u = Math.min(q.inp[g], carry(q.fr, 'i' + g, I[g] / 24 * ratio)); q.inp[g] -= u; q.d.used[g] = (q.d.used[g] || 0) + u; } for (const g in O) { const r = Math.min(ratio, clamp((O[g] * 2 - (q.out[g] || 0)) / (O[g] / 24), 0, 1)); const m = carry(q.fr, 'o' + g, O[g] / 24 * r); q.out[g] = (q.out[g] || 0) + m; q.d.made[g] = (q.d.made[g] || 0) + m; } }
    if (q.xin) for (const g in q.xin) { const cap = Math.round(I[g] * 3), v = Math.min(carry(q.fr, 'x' + g, q.xin[g] / 24), Math.max(0, cap - q.inp[g] - (q.res[g] || 0))); q.inp[g] += v; q.d.truck[g] = (q.d.truck[g] || 0) + v; }
    if (ins.length) for (const g in O) if (q.out[g] > O[g]) { const v = Math.min(q.out[g] - O[g], carry(q.fr, 'l' + g, O[g] / 24 * (q.loc || BAL.localRoad))); q.out[g] -= v; q.d.road[g] = (q.d.road[g] || 0) + v; } // local road distribution, nobody earns from it
    q.act = ratio > 0 ? 1 : 0; const E = facExp(S, f.id); for (const g in E) { const cap = E[g] * 3; if (q.exp[g] < cap) q.exp[g] = Math.min(cap, q.exp[g] + carry(q.fr, 'e' + g, E[g] / 24)); }
  }
  for (const c of CITIES) { if (!S.open.includes(c.region)) continue; const q = S.city[c.id], u = cityUse(S, c.id); for (const g in u) { const a = u[g] / 24, cap = u[g] * 3; q.d.fneed += a; if (q.need[g] < cap) q.need[g] = Math.min(cap, q.need[g] + carry(q.od, '#' + g, a)); } q.d.fneed = Math.round(q.d.fneed); }
}
export function dailyWorld(S) {
  const day = dayOf(S.tick) - 1;
  for (const c of CITIES) { if (!S.open.includes(c.region)) continue; const q = S.city[c.id], d = q.d; let wait = 0, cap = 0; for (const id in S.nodes) { const n = S.nodes[id]; if (n.t === 'st' && n.fam !== 'F' && n.cities.includes(c.id)) { wait += n.wait || 0; cap += STATIONS[n.fam][n.lvl].cap; } } q.h.push({ day, pot: Math.round(d.pot), del: d.del, otn: d.otn, fare: d.fare, base: d.base, by: d.by, fby: d.fby, to: Object.keys(d.to).length, fn: d.fneed, fd: Math.round(d.fdel), cg: cap ? Math.round(wait / cap * 100) / 100 : 0, lost: d.lost, over: d.over }); if (q.h.length > 30) q.h.shift(); q.d = cityDay(); }
  for (const f of FACILITIES) { const q = S.fac[f.id]; if (!S.open.includes(f.region)) continue; let i = 0, o = 0; for (const g in q.d.in) i += q.d.in[g]; for (const g in q.d.sh) o += q.d.sh[g]; const mk = Object.values(q.d.made).reduce((a, b) => a + b, 0); q.h.push([i, o, mk]); if (q.h.length > 90) q.h.shift(); q.d = facDay(); }
}
export function cityMetrics(S, id) { // 30-day window; unserved cities score zero
  const h = S.city[id].h, n = Math.max(1, h.length); let pot = 0, del = 0, ot = 0, fare = 0, base = 0, to = 0, fn = 0, fd = 0, cg = 0; for (const d of h) { pot += d.pot; del += d.del; ot += d.otn; fare += d.fare; base += d.base; to = Math.max(to, d.to); fn += d.fn; fd += d.fd; cg += d.cg; }
  const others = S.open.length * 6 - 1; return { access: clamp(to / Math.min(others, 8), 0, 1), pax: clamp(del / Math.max(1, pot * 0.45), 0, 1), freight: clamp(fd / Math.max(1, fn * 0.5), 0, 1), rel: del ? ot / del : 0, cong: Math.max(0, cg / n - 0.7), dear: base ? clamp((fare / base - 1) * 2, 0, 1) : 0, pot, del, fn, fd };
}
const RW = { P: [0.6, 0.4], U: [0.6, 0.4], I: [0.5, 0.5], T: [0.6, 0.4], H: [0.4, 0.6], A: [0.35, 0.65] };
export function growthOf(S, id) { const m = cityMetrics(S, id), w = RW[cityById[id].role]; const parts = { base: 0.001, access: 0.004 * m.access, pax: 0.004 * m.pax * w[0] * 2, freight: 0.003 * m.freight * w[1] * 2, rel: 0.002 * m.rel, cong: -0.004 * m.cong, dear: -0.002 * m.dear }; return { m, parts, g: clamp(Object.values(parts).reduce((a, b) => a + b, 0), -0.003, 0.014) * BAL.grow }; }
export const stageOf = r => (r >= 1.7 ? 5 : r >= 1.4 ? 4 : r >= 1.2 ? 3 : r >= 1.08 ? 2 : 1);
export function monthlyGrowth(S) {
  for (const c of CITIES) { if (!S.open.includes(c.region)) continue; const q = S.city[c.id], g = growthOf(S, c.id); q.last = Math.round(g.g * 1e5) / 1e5; q.gr = g.parts; q.pop = Math.round(clamp(q.pop * (1 + g.g), c.pop * 0.7, c.pop * 2.8) * 1e4) / 1e4; const st = stageOf(q.pop / c.pop); if (st !== q.st) { if (st > q.st) S.news.push({ t: S.tick, k: 'cityStage', a: { site: c.id, stage: st } }); q.st = st; } const by = {}; for (const d of q.h) for (const k in d.by) by[k] = (by[k] || 0) + d.by[k]; q.imp = by; }
  S.popRev++;
  if ((dayOf(S.tick) / 30) % 3 === 0) for (const f of FACILITIES) { if (!S.open.includes(f.region)) continue; const q = S.fac[f.id], h = q.h.slice(-90); if (!h.length) continue; const r = RECIPES[f.type], nIn = Object.values(r.in).reduce((a, b) => a + b, 0) * 1000 * q.k * h.length, nOut = Object.values(r.out).reduce((a, b) => a + b, 0) * 1000 * q.k * h.length; let i = 0, o = 0; for (const x of h) { i += x[0]; o += x[1]; } const a = nIn ? i / nIn : 1, b = o / nOut; if (a > 0.75 && b > 0.75) { q.k = Math.min(2, Math.round(q.k * 1030) / 1000); q.low = 0; S.news.push({ t: S.tick, k: 'facGrow', a: { site: f.id } }); } else if (Math.min(a, b) < 0.3) { q.k = Math.max(0.8, Math.round(q.k * 980) / 1000); } }
}
export { potential, facById, rnd };
