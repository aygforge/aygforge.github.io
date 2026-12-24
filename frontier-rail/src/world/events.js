// Seasonal and economic events. The active set is folded into S.wx once per change so readers stay cheap.
import { EVENTS, evById, REGIONS } from '../data/registries.js';
import { DAY, dayOf, rnd, rndInt, seasonOf, monthOf } from '../core/util.js';
export function foldEvents(S) {
  const w = { energy: 1, pax: {}, out: {}, need: {}, dwell: {}, fx: {} }; for (const r of REGIONS) w[r.id] = { v: 1, wear: 1 };
  for (const e of S.ev) { if (S.tick < e.from) continue; const d = evById[e.id]; if (d.energy) w.energy *= d.energy; for (const r of e.reg) { for (const k of ['pax', 'out', 'need']) if (d[k]) (w[k][r] = w[k][r] || []).push(d[k]); if (d.dwell) w.dwell[r] = d.dwell; if (d.v) w[r].v *= d.v; if (d.wear) w[r].wear *= d.wear; if (d.wx) w.fx[r] = d.wx; } } S.wx = w;
}
export function tickEvents(S) { let ch = false; for (const e of S.ev) if (e.from === S.tick) ch = true; const n = S.ev.filter(e => e.to > S.tick); if (n.length !== S.ev.length) { S.ev = n; ch = true; } if (ch) foldEvents(S); }
export function rollEvent(S) { // every 48 h
  if (rnd(S.rng, 'events') >= 0.25) return; const day = dayOf(S.tick), sea = seasonOf(S.tick), L = [];
  for (const e of EVENTS) { if (S.evLast[e.id] !== undefined && day - S.evLast[e.id] < 20) continue; if (e.season && e.season !== sea) continue; if (e.months && !e.months.includes(monthOf(S.tick))) continue; if (day < 5 + S.day0 && !e.wx) continue; const rs = e.global ? S.open.slice() : S.open.filter(r => (!e.regions || e.regions.includes(r)) && (!e.not || !e.not.includes(r))); const ok = rs.filter(r => S.ev.filter(x => x.reg.includes(r)).length < 2 && (S.evReg[r] === undefined || day - S.evReg[r] >= 2)); if (e.global ? ok.length === S.open.length : ok.length) L.push([e, ok]); }
  if (!L.length) return; const [e, ok] = L[rndInt(S.rng, 'events', L.length)], reg = e.global ? ok : [ok[rndInt(S.rng, 'events', ok.length)]]; startEvent(S, e.id, reg);
}
export function startEvent(S, id, reg, now) { const e = evById[id]; let lead = e.wx ? 720 : DAY; if (e.weekend) { const d = dayOf(S.tick) % 7; lead = ((5 - d + 7) % 7 || 7) * DAY; } const from = now ? S.tick : S.tick + lead, to = from + e.days * DAY; S.ev.push({ id, reg, from, to }); S.evLast[id] = dayOf(from); for (const r of reg) S.evReg[r] = dayOf(to); S.news.push({ t: S.tick, k: 'event', a: { ev: id, reg: reg[0], n: reg.length, from, to } }); if (now) foldEvents(S); }
