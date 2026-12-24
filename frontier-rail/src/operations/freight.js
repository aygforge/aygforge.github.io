// Freight: stock and demand reservation, load choice, transfers, spoilage and settlement. Mass in integer kg.
import { CARGO, WAGONS, RECIPES, CITY_USE, ROLE_USE, STATIONS, TRAINS, cityById, facById, siteById, BAL } from '../data/registries.js';
import { routeInfo, consistOf } from './ops.js';
import { findPath, haulCap } from '../rail/graph.js';
import { post, diffOf } from '../business/ledger.js';
import { clamp, dayOf, seasonOf } from '../core/util.js';
import { onFreight } from '../business/contracts.js';
import { noBoard } from './pax.js';

export function evMul(S, kind, reg, c) { let m = 1; for (const e of S.wx[kind][reg] || []) if (e[c]) m *= e[c]; return clamp(m, 0.55, 1.6); }
export function cityUse(S, id) { // kg per day by cargo
  const c = cityById[id], k = Math.max(0.25, S.city[id].pop / 100), o = {}; for (const g in CITY_USE) o[g] = CITY_USE[g]; for (const g in ROLE_USE[c.role]) { let v = ROLE_USE[c.role][g]; if (g === 'RF') { const s = seasonOf(S.tick); v = s === 'summer' || (s === 'winter' && c.region === 'C03') ? v : 0; } o[g] = (o[g] || 0) + v; } for (const g in o) o[g] = Math.round(o[g] * k * evMul(S, 'need', c.region, g) * 1000); return o;
}
export function facIn(S, id) { const f = S.fac[id], r = RECIPES[f.type], o = {}; for (const g in r.in) o[g] = Math.round(r.in[g] * f.k * 1000); return o; }
export function facOut(S, id) { const f = S.fac[id], r = RECIPES[f.type], o = {}; for (const g in r.out) o[g] = Math.round(r.out[g] * f.k * evMul(S, 'out', facById[id].region, g) * 1000); if (f.xout) for (const g in f.xout) o[g] = (o[g] || 0) + f.xout[g]; return o; }
export function facExp(S, id) { const f = S.fac[id], r = RECIPES[f.type], o = {}; for (const g in r.exp || {}) o[g] = Math.round(r.exp[g] * f.k * evMul(S, 'need', facById[id].region, g) * 1000); return o; }
export function needOf(S, site, c) { // unreserved, still acceptable kg
  if (S.city[site]) { const x = S.city[site]; return Math.max(0, Math.floor((x.need[c] || 0) - (x.res[c] || 0))); } const f = S.fac[site]; if (!f) return 0; const r = RECIPES[f.type]; let v = 0; if (r.in[c]) v += Math.max(0, r.in[c] * f.k * 3000 - (f.inp[c] || 0)); if (f.exp[c]) v += f.exp[c]; return Math.max(0, Math.floor(v - (f.res[c] || 0)));
}
export const acceptsCargo = (S, site, c) => { const x = cityById[site]; if (x) return !!(CITY_USE[c] || ROLE_USE[x.role][c]); const r = RECIPES[facById[site].type]; return !!(r.in[c] || (r.exp && r.exp[c])); };
function deliver(S, site, c, kg) { const x = S.city[site]; if (x) { x.need[c] -= kg; x.d.fdel += kg; x.dc[c] = (x.dc[c] || 0) + kg; return; } const f = S.fac[site], r = RECIPES[f.type]; let a = kg; if (r.in[c]) { const room = Math.max(0, Math.round(r.in[c] * f.k * 3000) - (f.inp[c] || 0)); const q = Math.min(a, r.exp && r.exp[c] ? room : a); f.inp[c] = (f.inp[c] || 0) + q; a -= q; f.d.in[c] = (f.d.in[c] || 0) + q; } if (a > 0) { f.exp[c] = (f.exp[c] || 0) - a; f.d.ex[c] = (f.d.ex[c] || 0) + a; } f.lastIn = S.tick; }
const resOf = (S, site) => (S.city[site] || S.fac[site]).res;
// ---- service plan
const fc = new WeakMap();
const wagT = (S, r) => { const s = new Set(); for (const t of Object.values(S.trains)) if (t.route === r.id && !t.paused) for (const [w] of t.wag) for (const c of WAGONS[w].cargo) if (r.cargo === '*' || r.cargo === c) s.add(c); return s; };
export function frNet(S) {
  const key = S.rev + ':' + S.svcRev; let c = fc.get(S); if (c && c.key === key) return c; const at = {}, cargo = {}, src = {};
  for (const id in S.routes) { const r = S.routes[id]; if (r.kind !== 'freight' || !r.on) continue; const inf = routeInfo(S, r); if (!inf.ok || !inf.trains) continue; cargo[id] = wagT(S, r); const n = r.stops.length;
    for (let a = 0; a < n; a++) { const links = []; if (r.ring) { let km = 0, min = 0; for (let j = 1; j < n; j++) { const l = inf.legs[(a + j - 1) % n]; km += l.km; min += l.min + (j > 1 ? 8 : 0); links.push({ r: id, co: r.co, a: r.stops[a], b: r.stops[(a + j) % n], km, min, head: inf.head }); } } else for (const d of [1, -1]) { let km = 0, min = 0; for (let b = a + d; b >= 0 && b < n; b += d) { const l = inf.legs[d > 0 ? b - 1 : b]; km += l.km; min += l.min + 8; links.push({ r: id, co: r.co, a: r.stops[a], b: r.stops[b], km, min, head: inf.head }); } }
      for (const l of links) { const f = findPath(S, l.a, l.b, { co: r.co, pw: 'D', v: 120, grade: 45, len: 0, fr: true, anyOwner: true }); l.fkm = Math.min(l.km, f ? f.km * 1.2 : l.km); (at[l.a] = at[l.a] || []).push(l); }
      for (const f of S.nodes[r.stops[a]].facs) for (const g of cargo[id]) if (RECIPES[facById[f].type].out[g] || (S.fac[f].xout && S.fac[f].xout[g])) { const k = f + g; (src[k] = src[k] || {})[r.co] = Math.max((src[k] || {})[r.co] || 0, r.rel / (r.price / 100)); } } }
  c = { key, at, cargo, src, dest: new Map() }; fc.set(S, c); return c;
}
const sitesOf = n => [...n.facs, ...n.cities];
export function dests(S, rid, node) { // reachable receivers by cargo from a stop on this route, up to two transfers
  const N = frNet(S), k = rid + '@' + node; if (N.dest.has(k)) return N.dest.get(k); const out = [], best = {}; const cs = N.cargo[rid]; if (cs) for (const c of cs) {
    let front = (N.at[node] || []).filter(l => l.r === rid).map(l => [l]);
    for (let depth = 0; depth < 3; depth++) { const nx = []; for (const p of front) { const l = p[p.length - 1], n = S.nodes[l.b]; for (const s of sitesOf(n)) if (acceptsCargo(S, s, c) && !sitesOf(S.nodes[node]).includes(s)) { const q = c + s; if (best[q] === undefined || (depth === best[q] && p.reduce((a, z) => a + z.fkm, 0) < out.find(o => o.c === c && o.s === s).km)) { if (best[q] !== undefined) out.splice(out.findIndex(o => o.c === c && o.s === s), 1); best[q] = depth; out.push({ c, s, legs: p, km: p.reduce((a, z) => a + z.fkm, 0), min: p.reduce((a, z) => a + z.min, 0) }); } } if (depth < 2) for (const m of N.at[l.b] || []) if (m.r !== l.r && N.cargo[m.r].has(c) && !p.some(z => z.r === m.r || z.a === m.b)) nx.push([...p, m]); } front = nx; }
  } N.dest.set(k, out); return out;
}
// ---- on-train operations
export const frLoadKg = (S, t) => t.bat.reduce((a, id) => a + S.batch[id].kg, 0);
function space(S, t, w, r) { const cnt = (t.wag.find(q => q[0] === w) || [0, 0])[1]; if (!cnt) return 0; let used = 0, tot = 0; for (const id of t.bat) { const b = S.batch[id]; tot += b.kg; if (CARGO[b.c].w === w) used += b.kg; } const g = routeInfo(S, r).grade; return Math.max(0, Math.min(cnt * WAGONS[w].cap * 1000 - used, Math.floor(haulCap(t, g) * 1000) - tot)); }
function rate(S, n, w) { const r = S.cos[n.owner].res, d = n.cities.concat(n.facs).some(s => siteById[s]) && S.wx.dwell[siteById[n.site].region] || 1; return STATIONS[n.fam][n.lvl].fr * Math.min(1.25, (r.F3 ? 1.08 : 1) * (w === 'BOX' && r.F2 ? 1.08 : 1)) / d; }
export function frFill(S, t, n, r) { const N = frNet(S); const src = dests(S, r.id, n.id).some(d => n.facs.some(f => (S.fac[f].out[d.c] !== undefined))) || (n.sq || []).some(b => S.batch[b].legs[S.batch[b].i][0] === r.id); if (!src || !N) return null; const sp = consistOf(t.model, t.wag).cap * 1000; return sp ? frLoadKg(S, t) / sp : null; }
export const roomAt = n => Math.max(0, STATIONS[n.fam][n.lvl].dep * 1000 - (n.stock || 0));
export function frArrive(S, t, n, r, all) {
  let kg = 0; const keep = [];
  for (const id of t.bat) { const b = S.batch[id], l = b.legs[b.i]; if (!l) { keep.push(id); continue; }
    if (l[2] === t.at) { if (b.i + 1 >= b.legs.length) { kg += b.kg; b.i++; settle(S, b, t, n); } else if (roomAt(n) >= b.kg) { kg += b.kg; b.i++; store(S, b, n, t); } else keep.push(id); }
    else if (all || !r || !r.stops.includes(l[2])) { if (roomAt(n) >= b.kg) { kg += b.kg; rebook(S, b, n, t); } else { dispose(S, b); } } else keep.push(id); }
  t.bat = keep; const u = kg ? Math.max(4, Math.ceil(kg / 1000 / rate(S, n))) : 4; if (!r) return u; const q = frLoad(S, t, n, r); return u + q;
}
function store(S, b, n, t) { b.at = n.id; b.on = null; b.av = S.tick + 5; n.stock = (n.stock || 0) + b.kg; (n.sq = n.sq || []).push(b.id); const c = Math.round(b.kg / 1000 * 45 * (S.cos[b.co].res.F4 ? 0.9 : 1)); post(S, b.co, 'handling', -c, 'h' + b.id + ':' + b.i, { route: t.route }); S.stat.frx += b.kg; }
function rebook(S, b, n, t) { unres(S, b); b.dst = null; b.legs = []; b.i = 0; store(S, b, n, t); }
const unres = (S, b) => { if (b.dst) { const r = resOf(S, b.dst); r[b.c] = Math.max(0, (r[b.c] || 0) - b.kg); } };
function dispose(S, b) { unres(S, b); S.stat.lostKg[b.c] = (S.stat.lostKg[b.c] || 0) + b.kg; S.cos[b.co].k.spoil += b.kg; post(S, b.co, 'handling', -Math.round(b.kg / 1000 * 200), 'dsp' + b.id, null); delete S.batch[b.id]; }
export function frLoad(S, t, n, r) { // returns loading minutes
  if (noBoard(S, t, r)) return 0;
  let kg = 0, min = 0; const W = t.wag.map(w => w[0]);
  if (n.sq) for (const id of n.sq.slice()) { const b = S.batch[id]; if (b.av > S.tick || b.co !== t.co) continue; const w = CARGO[b.c].w; if (!W.includes(w)) continue; if (!b.dst) { const d = pick(S, t, n, r, b.c, b.kg); if (!d || needOf(S, d.s, b.c) < b.kg) continue; b.dst = d.s; b.legs = d.legs.map(legA); b.i = 0; b.em = eta(d.legs); b.eta = S.tick + b.em; b.dep = 0; resOf(S, d.s)[b.c] = (resOf(S, d.s)[b.c] || 0) + b.kg; } const l = b.legs[b.i]; if (!l || l[0] !== r.id || l[1] !== n.id) continue; if (!r.ring && (r.stops.indexOf(l[2]) - t.stop) * t.dir <= 0) continue; if (space(S, t, w, r) < b.kg) continue; n.sq.splice(n.sq.indexOf(id), 1); n.stock -= b.kg; b.at = null; b.on = t.id; t.bat.push(id); kg += b.kg; min += b.kg / 1000 / rate(S, n, w); }
  const D = dests(S, r.id, n.id); if (D.length && n.facs.length) {
    const cand = []; for (const f of n.facs) for (const d of D) { const st = S.fac[f].out[d.c]; if (!st || st < 1000) continue; const l = d.legs[0]; if (!r.ring && (r.stops.indexOf(l.b) - t.stop) * t.dir <= 0) continue; const con = S.cons.find(k => k.st === 'on' && k.co === t.co && k.cargo && k.cargo.includes(d.c) && (!k.site || k.site === d.s)); cand.push({ f, d, v: CARGO[d.c].rate * d.km / (1 + d.min / 600) + BAL.handling + (con ? 1e6 : 0) }); }
    cand.sort((a, b) => b.v - a.v || (a.d.s < b.d.s ? -1 : 1));
    for (const { f, d } of cand) { const w = CARGO[d.c].w, sp = space(S, t, w, r); if (sp < 1000) continue; const F = S.fac[f]; let av = F.out[d.c]; const comp = frNet(S).src[f + d.c]; if (comp) { const ks = Object.keys(comp); if (ks.length > 1) { const s = ks.reduce((a, k) => a + comp[k], 0); av = Math.max(Math.min(av, 8000), Math.floor(av * (comp[t.co] || 0) / s)); } } const pr = clamp(1.6 - 0.6 * r.price / 100, 0.4, 1); let need = Math.floor(needOf(S, d.s, d.c) * pr);
      if (d.legs.length > 1 && roomAt(S.nodes[d.legs[0].b]) < Math.min(av, need, sp)) need = Math.min(need, roomAt(S.nodes[d.legs[0].b])); const q = Math.min(av, need, sp); if (q < 1000) continue;
      F.out[d.c] -= q; F.d.sh[d.c] = (F.d.sh[d.c] || 0) + q; F.lastOut = S.tick; const rs = resOf(S, d.s); rs[d.c] = (rs[d.c] || 0) + q; const id = 'b' + S.nid++; S.batch[id] = { id, c: d.c, kg: q, src: f, dst: d.s, legs: d.legs.map(legA), i: 0, co: t.co, on: t.id, at: null, born: S.tick, eta: S.tick + eta(d.legs), em: eta(d.legs), deg: 0, km: Math.round(d.km * 100) / 100, av: 0 }; t.bat.push(id); kg += q; min += q / 1000 / rate(S, n, w); }
  } if (kg) n.loadT = S.tick; return kg ? Math.ceil(min) : 0;
}
const legA = l => [l.r, l.a, l.b, Math.round(l.fkm * 100) / 100, l.co, Math.round(l.min), Math.min(l.head, 720)];
const eta = L => Math.ceil(L.reduce((a, l, i) => a + l.min + (i ? Math.min(l.head, 720) + 30 : 0), 0)) + 5;
function pick(S, t, n, r, c, kg) { return dests(S, r.id, n.id).filter(d => d.c === c && needOf(S, d.s, c) >= kg).sort((a, b) => b.km - a.km)[0]; }
function settle(S, b, t, n) {
  unres(S, b); const need = needOf(S, b.dst, b.c) + 0; const take = Math.min(b.kg, Math.max(need, 0)), rest = b.kg - take, late = S.tick - b.eta, ot = late <= 30; if (take > 0) deliver(S, b.dst, b.c, take);
  const tot = b.legs.reduce((a, l) => a + l[3], 0) || 1; b.legs.forEach((l, i) => { const r = S.routes[l[0]], v = (CARGO[b.c].rate * BAL.freight * l[3] * (r ? r.price : 100) / 100 + BAL.handling * l[3] / tot) * take / 1000 * (b.deg ? 0.6 : 1) * diffOf(S, l[4]).rev; post(S, l[4], 'freight', Math.round(v), 'b' + b.id + ':' + i, { route: l[0] }); if (r) r.d.kg += take; });
  const k = S.cos[b.co]; k.k.kg += take; k.k.cargo[b.c] = (k.k.cargo[b.c] || 0) + take; if (b.c === 'RF' && !b.deg) k.k.rfok += take; k.dd.kg += take; k.dd.tkm += Math.round(take / 1000 * tot); k.dd.bon += 1; if (ot) k.dd.bot += 1; S.stat.delKg[b.c] = (S.stat.delKg[b.c] || 0) + take;
  const c = S.city[b.dst]; if (c) c.d.fby[b.co] = (c.d.fby[b.co] || 0) + take; else { const f = S.fac[b.dst]; f.by[b.co] = (f.by[b.co] || 0) + take; for (const q of n.cities) S.city[q].d.fby[b.co] = (S.city[q].d.fby[b.co] || 0) + take; } const sf = S.fac[b.src]; if (sf) sf.by[b.co] = (sf.by[b.co] || 0) + take;
  onFreight(S, { co: b.co, c: b.c, kg: take, src: b.src, dst: b.dst, ot, intact: !b.deg, id: b.id, t, elec: TRAINS[t.model].pw !== 'D' }); if (TRAINS[t.model].pw === 'E') k.k.elDel = 1;
  if (rest > 0) { S.stat.lostKg[b.c] = (S.stat.lostKg[b.c] || 0) + rest; k.k.spoil += rest; } delete S.batch[b.id];
}
export function spoil(S) { for (const id in S.batch) { const b = S.batch[id]; if (b.c === 'RF' && !b.deg && S.tick - b.born > (S.cos[b.co].res.F5 ? 900 : 720)) { b.deg = 1; S.cos[b.co].k.degKg += b.kg; } } }
export function dropRouteFreight(S, rid) { for (const id in S.nodes) { const n = S.nodes[id]; if (!n.sq) continue; for (const x of n.sq) { const b = S.batch[x]; if (b.legs.some((l, i) => i >= b.i && l[0] === rid)) { unres(S, b); b.dst = null; b.legs = []; b.i = 0; } } } }
export function disposeStock(S, co, { n: id }) { const n = S.nodes[id]; if (!n || n.owner !== co) return { ok: false, err: 'anchor' }; for (const x of (n.sq || []).slice()) { const b = S.batch[x]; n.stock -= b.kg; dispose(S, b); } n.sq = []; return { ok: true }; }
export const dayOfTick = dayOf;
