// Passenger OD demand, itinerary choice against road, cohorts, boarding, transfers and final settlement.
import { CITIES, cityById, ROLES, SERVICES, STATIONS, TRAINS, BAL } from '../data/registries.js';
import { routeInfo } from './ops.js';
import { findPath } from '../rail/graph.js';
import { post, diffOf } from '../business/ledger.js';
import { hyp, rnd, clamp, hourOf, dayOf, seasonOf } from '../core/util.js';
import { onPax } from '../business/contracts.js';

const net = new WeakMap();
export const openCities = S => CITIES.filter(c => S.open.includes(c.region));
export const cityDist = (a, b) => hyp(cityById[a].x - cityById[b].x, cityById[a].y - cityById[b].y);
export const roadGC = d => Math.max(8, 10 + d * 0.34 + (d / 0.9) * 0.12);
export const fareOf = (kind, km, price) => { const s = SERVICES[kind]; return Math.round((s.base + s.km * km) * price / 100); }; // cents
export function legsOfRoute(S, r) { // every ordered stop pair a passenger can ride, with planned km and minutes
  const inf = routeInfo(S, r), out = []; if (!inf.ok || !inf.trains || !r.on || inf.head === Infinity) return out; const n = r.stops.length, L = inf.legs;
  const add = (a, b, km, min) => { const ca = S.nodes[r.stops[a]].cities[0], cb = S.nodes[r.stops[b]].cities[0]; out.push({ r: r.id, co: r.co, a: r.stops[a], b: r.stops[b], ca, cb, km, min, head: inf.head }); };
  if (r.ring) { for (let a = 0; a < n; a++) { let km = 0, min = 0; for (let j = 1; j < n; j++) { const l = L[(a + j - 1) % n]; km += l.km; min += l.min + (j > 1 ? 3 : 0); add(a, (a + j) % n, km, min); } } }
  else for (let a = 0; a < n; a++) { let km = 0, min = 0; for (let b = a + 1; b < n; b++) { km += L[b - 1].km; min += L[b - 1].min + (b > a + 1 ? 3 : 0); add(a, b, km, min); add(b, a, km, min); } } return out;
}
const freeT = (S, co) => S.cos[co].res.P3 ? 4 : 8;
export function network(S) { // city-level choice sets, rebuilt only when services or topology change
  const key = S.rev + ':' + S.svcRev; let c = net.get(S); if (c && c.key === key) return c; const links = {}, opts = {}; let count = 0;
  for (const id in S.routes) { const r = S.routes[id]; if (r.kind === 'freight') continue; for (const l of legsOfRoute(S, r)) { if (!l.ca || !l.cb || l.ca === l.cb) continue; const dir = directKm(S, l); l.fare = fareOf(r.kind, Math.min(l.km, dir * 1.2), r.price); l.rel = r.rel; (links[l.ca] = links[l.ca] || []).push(l); count++; } }
  const gc = (legs) => { let p = 0, j = 0, w = 0, rel = 1, bonus = 0; legs.forEach((l, i) => { p += l.fare / 100; j += l.min; w += Math.min(l.head / 2, 90) * (i ? 0.7 : 1); if (i) j += freeT(S, l.co); rel = Math.min(rel, l.rel); if (S.cos[l.co].res.P4) bonus = 1; }); return { gc: p + j * 0.12 + w * 0.09 + (legs.length - 1) * 3 + 8 * (1 - rel) - bonus, price: p, min: j + w }; };
  const put = (o, d, legs) => { const v = gc(legs), L = ((opts[o] = opts[o] || {})[d] = opts[o][d] || []); v.legs = legs; if (L.length < 3 || v.gc < L[L.length - 1].gc) { const same = L.find(q => q.legs.length === legs.length && q.legs.every((x, i) => x.r === legs[i].r)); if (same) { if (v.gc < same.gc) Object.assign(same, v); else return; } else L.push(v); L.sort((a, b) => a.gc - b.gc); if (L.length > 3) L.pop(); } };
  for (const o in links) for (const l1 of links[o]) {
    put(o, l1.cb, [l1]); for (const l2 of links[l1.cb] || []) { if (l2.r === l1.r || l2.cb === o) continue; if (l1.km + l2.km > cityDist(o, l2.cb) * 2.6 + 15) continue; put(o, l2.cb, [l1, l2]); }
  }
  for (const o in links) for (const l1 of links[o]) for (const l2 of links[l1.cb] || []) { if (l2.r === l1.r || l2.cb === o) continue; for (const l3 of links[l2.cb] || []) { if (l3.r === l2.r || l3.cb === o || l3.cb === l1.cb) continue; if (opts[o][l3.cb] && opts[o][l3.cb].some(q => q.legs.length < 3)) continue; if (l1.km + l2.km + l3.km > cityDist(o, l3.cb) * 2.2 + 15) continue; put(o, l3.cb, [l1, l2, l3]); } }
  for (const o in opts) for (const d in opts[o]) { const L = opts[o][d], b = L[0].gc; opts[o][d] = L.filter(q => q.gc < b + 14); }
  c = { key, opts, links, count }; net.set(S, c); return c;
}
function directKm(S, l) { const f = findPath(S, l.a, l.b, { co: l.co, pw: 'D', v: 120, grade: 45, len: 0, fr: false, anyOwner: true }); return f ? f.km : l.km; }
export function shares(S, o, d) { // probability of each rail option; the remainder stays on the road
  const L = (network(S).opts[o] || {})[d]; const road = Math.exp(-roadGC(cityDist(o, d)) / 20); if (!L || !L.length) return { road: 1, rail: [] }; const e = L.map(q => Math.exp(-q.gc / 20)), s = e.reduce((a, b) => a + b, road); return { road: road / s, rail: L.map((q, i) => ({ p: e[i] / s, q })) };
}
const PEAK = [6, 7, 8, 16, 17, 18];
export const hourShare = (role, h) => (role === 'P' || role === 'U' || role === 'I' ? (PEAK.includes(h) ? 0.55 / 6 : 0.45 / 18) : 1 / 24);
export function cityMul(S, id) { // season x event, clamped as specified
  const c = cityById[id]; let m = 1; const wk = dayOf(S.tick) % 7 >= 5; if (c.role === 'T') { m *= wk ? 1.35 : 1; const s = seasonOf(S.tick); if (s === 'autumn' || (s === 'winter' && c.region !== 'C03')) m *= 0.75; } let ev = 1; for (const e of S.wx.pax[c.region] || []) if (e[c.role]) ev *= e[c.role]; return m * clamp(ev, 0.55, 1.6);
}
export function potential(S, id) { const c = cityById[id], p = S.city[id].pop / c.pop; return c.pax * BAL.pax * clamp(Math.pow(p, 0.65) * cityMul(S, id), 0.5, 3); }
const wc = new WeakMap();
export function weights(S, o) { const k = S.popRev + ':' + S.open.length; let c = wc.get(S); if (!c || c.k !== k) { c = { k, m: {} }; wc.set(S, c); } if (c.m[o]) return c.m[o]; const L = []; let s = 0; for (const d of openCities(S)) if (d.id !== o) { const w = ROLES[d.role].attr * Math.pow(S.city[d.id].pop, 0.7) / Math.pow(1 + cityDist(o, d.id) / 25, 1.45); s += w; L.push([d.id, w]); } L.forEach(x => (x[1] /= s)); return (c.m[o] = L); }
export function hourlyPax(S) {
  const h = hourOf(S.tick), N = network(S);
  for (const c of openCities(S)) {
    const st = S.city[c.id], p = potential(S, c.id) * hourShare(c.role, h); st.d.pot += p; const W = weights(S, c.id), ops = N.opts[c.id];
    for (const [d, w] of W) {
      const k = d, x = (st.od[k] || 0) + p * w, n = Math.floor(x); st.od[k] = Math.round((x - n) * 1e6) / 1e6; if (!n) continue; S.hour.gen += n; st.d.gen += n;
      if (!ops || !ops[d]) { st.d.road += n; S.hour.road += n; continue; } const sh = shares(S, c.id, d), cnt = sh.rail.map(() => 0); let road = 0;
      for (let i = 0; i < n; i++) { let u = rnd(S.rng, 'eco'), j = 0; for (; j < sh.rail.length; j++) { u -= sh.rail[j].p; if (u < 0) break; } if (j < sh.rail.length) cnt[j]++; else road++; }
      st.d.road += road; S.hour.road += road; sh.rail.forEach((q, j) => { if (cnt[j]) spawn(S, c.id, d, cnt[j], q.q); });
    }
  }
}
function spawn(S, o, d, n, q) {
  const l = q.legs[0], nd = S.nodes[l.a], cap = STATIONS[nd.fam][nd.lvl].cap, room = Math.max(0, cap - nd.wait), k = Math.min(n, room); if (k < n) { nd.over += n - k; nd.st.un += n - k; S.city[o].d.over += n - k; S.hour.over += n - k; } if (!k) return;
  const id = 'p' + S.nid++; S.coh[id] = { id, o, d, n: k, legs: q.legs.map(x => [x.r, x.a, x.b, x.fare, Math.round(x.km * 100) / 100, x.co, Math.round(x.min), Math.min(x.head, 240)]), i: 0, born: S.tick, exp: S.tick + 240, av: S.tick, at: l.a, eta: 0, el: 0, km: 0 }; (nd.q = nd.q || []).push(id); nd.wait += k; S.hour.rail += k;
}
export const paxLoad = (S, t) => t.pax.reduce((a, id) => a + S.coh[id].n, 0);
function rate(S, n) { const r = S.cos[n.owner].res; return STATIONS[n.fam][n.lvl].pr * Math.min(1.25, (r.P2 ? 1.08 : 1) * (r.P5 ? 1.1 : 1)); }
function dirOk(r, t, to) { const j = r.stops.indexOf(to); if (j < 0) return false; if (r.ring) return j !== t.stop; return (j - t.stop) * t.dir > 0; }
export function paxArrive(S, t, n, r, all) {
  let off = 0, on = 0; const keep = [];
  for (const id of t.pax) { const c = S.coh[id], l = c.legs[c.i]; if (l[2] === t.at) { off += c.n; c.km += l[4]; if (TRAINS[t.model].pw === 'E' || t.elec) c.el += l[4]; c.i++; if (c.i >= c.legs.length) settle(S, c, t); else transfer(S, c); } else if (all || !r || !r.stops.includes(l[2])) { off += c.n; reroute(S, c, n); } else keep.push(id); } t.pax = keep;
  if (r) for (const id of n.q || []) { const c = S.coh[id]; if (c.legs[c.i][0] === r.id && c.av <= S.tick + 2 && dirOk(r, t, c.legs[c.i][2])) on += c.n; } on = Math.min(on, TRAINS[t.model].cap - paxLoad(S, t)); if (r) paxTake(S, t, n, r); return Math.max(2, Math.ceil((off + on) / rate(S, n)));
}
export const noBoard = (S, t, r) => { if (!t.order) return false; const d = S.depots[t.order.d]; return (d && d.n === t.at) || (r.ring ? t.stop === 0 : t.stop === 0 || t.stop === r.stops.length - 1); }; // a train called to the workshop empties at its terminal or at the depot station
function paxTake(S, t, n, r) {
  let free = TRAINS[t.model].cap - paxLoad(S, t), got = 0; if (free <= 0 || !n.q || noBoard(S, t, r)) return 0; const q = [];
  for (const id of n.q) { const c = S.coh[id]; if (free > 0 && c.at === n.id && c.legs[c.i][0] === r.id && c.av <= S.tick && dirOk(r, t, c.legs[c.i][2])) { let b = c; if (c.n > free) { const x = 'p' + S.nid++; S.coh[x] = b = { ...c, id: x, n: free, legs: c.legs }; c.n -= free; q.push(id); } if (!b.eta) { let e = 0; b.legs.forEach((l, i) => { if (i >= b.i) e += l[6] + (i > b.i ? l[7] + 12 : 0); }); b.eta = S.tick + e + 6; } b.at = null; t.pax.push(b.id); free -= b.n; got += b.n; n.wait -= b.n; } else q.push(id); } n.q = q; return got;
}
export function paxBoard(S, t, n, r) { const g = paxTake(S, t, n, r); return g ? Math.ceil(g / rate(S, n)) : 0; }
function toQueue(S, c, node, tol) { const n = S.nodes[node], cap = STATIONS[n.fam][n.lvl].cap; if (n.wait + c.n > cap * 1.0 + 1e-9) { n.over += c.n; n.st.un += c.n; S.hour.lost += c.n; delete S.coh[c.id]; return; } c.at = node; c.av = S.tick + Math.max(2, freeT(S, n.owner) - 2); c.exp = S.tick + tol; n.wait += c.n; (n.q = n.q || []).push(c.id); }
function transfer(S, c) { const l = c.legs[c.i]; if (!S.nodes[l[1]] || !S.routes[l[0]]) { reroute(S, c, S.nodes[c.legs[c.i - 1][2]]); return; } S.stat.xfer += c.n; toQueue(S, c, l[1], 30 + l[7]); }
function reroute(S, c, n) { // service vanished: rebook from here if a real itinerary exists, otherwise alternative transport and no fare
  const city = n && n.cities[0]; if (city === c.d) { S.hour.lost += c.n; delete S.coh[c.id]; return; } const L = city && c.legs.length < 5 && (network(S).opts[city] || {})[c.d]; if (!L || !L.length || c.re) { S.hour.lost += c.n; if (S.city[c.o]) S.city[c.o].d.lost += c.n; delete S.coh[c.id]; return; }
  c.legs = L[0].legs.map(x => [x.r, x.a, x.b, x.fare, Math.round(x.km * 100) / 100, x.co, Math.round(x.min), Math.min(x.head, 240)]); c.i = 0; c.re = 1; c.eta = c.eta || S.tick; toQueue(S, c, c.legs[0][1], 240);
}
function settle(S, c, t) { // single origin-to-destination transaction, split by the operator of each leg
  const last = c.legs[c.legs.length - 1], late = S.tick - c.eta, ot = late <= 15; let own = last[5];
  c.legs.forEach((l, i) => { const v = Math.round(l[3] * c.n * diffOf(S, l[5]).rev); post(S, l[5], 'pax', v, 'c' + c.id + ':' + i, { route: l[0] }); const r = S.routes[l[0]]; if (r) r.d.pax += c.n; });
  const co = S.cos[own], kind = S.routes[last[0]] ? S.routes[last[0]].kind : 'regional'; co.k.pax += c.n; co.k[kind] = (co.k[kind] || 0) + c.n; co.k.ekm += Math.round(c.el * c.n); co.dd.pax += c.n; co.dd.pkm += Math.round(c.km * c.n); if (ot) co.dd.ot += c.n; co.dd.on += c.n; if (kind === 'highspeed') co.k.hs += c.n;
  const O = S.city[c.o].d, D = S.city[c.d].d; O.del += c.n; O.otn += ot ? c.n : 0; O.fare += c.legs.reduce((a, l) => a + l[3], 0) * c.n; O.base += Math.round(c.legs.reduce((a, l) => a + 300 + 24 * l[4], 0) * c.n); O.by[own] = (O.by[own] || 0) + c.n; D.by[own] = (D.by[own] || 0) + c.n; O.to[c.d] = 1; S.hour.done += c.n;
  onPax(S, { co: own, o: c.o, d: c.d, n: c.n, kind, ot, el: c.km ? c.el / c.km : 0, solo: c.legs.every(l => l[5] === own), route: last[0], t }); delete S.coh[c.id];
}
export function expirePax(S) { for (const id in S.nodes) { const n = S.nodes[id]; if (!n.q || !n.q.length) continue; let ch = false; for (const p of n.q) { const c = S.coh[p]; if (c.exp <= S.tick) { n.wait -= c.n; n.st.un += c.n; S.city[c.o].d.lost += c.n; S.hour.lost += c.n; delete S.coh[p]; ch = true; } } if (ch) n.q = n.q.filter(p => S.coh[p]); } }
export function dropRoutePax(S, rid) { for (const id in S.nodes) { const n = S.nodes[id]; if (!n.q) continue; const q = n.q; for (const p of q) { const c = S.coh[p]; if (c.legs.some((l, i) => i >= c.i && l[0] === rid)) { n.wait -= c.n; S.city[c.o].d.lost += c.n; S.hour.lost += c.n; delete S.coh[p]; } } n.q = q.filter(p => S.coh[p]); } }
export function forecast(S, o, d, gc) { const p = potential(S, o), w = weights(S, o).find(x => x[0] === d); if (!w) return 0; const r = Math.exp(-roadGC(cityDist(o, d)) / 20), e = Math.exp(-gc / 20); return p * w[1] * e / (e + r); }
