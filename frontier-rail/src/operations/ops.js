// Routes, trains, dwell/departure logic, running cost, wear and workshop orders.
import { TRAINS, WAGONS, SERVICES, STATIONS, DEPOTS, LICENSES, HEADWAYS, BAL } from '../data/registries.js';
import { geo, findPath, profile, trainLenM, visLen, canUse, haulCap, nodeElec } from '../rail/graph.js';
import { placeAt, clearTrack, tryGrant } from '../rail/dispatch.js';
import { post, postR, canPay, diffOf } from '../business/ledger.js';
import { paxArrive, paxBoard, paxLoad, dropRoutePax } from './pax.js';
import { frArrive, frLoad, frFill, dropRouteFreight, frLoadKg } from './freight.js';
import { DAY, clamp, rnd, hourOf } from '../core/util.js';
const fail = (err, x) => ({ ok: false, err, ...x });
export const newDay = () => ({ rev: 0, cost: 0, pax: 0, kg: 0, trips: 0, on: 0, ot: 0, km: 0, seatKm: 0, usedKm: 0, wait: 0 });
export function regionsCross(S, r) { const a = new Set(r.stops.map(n => S.nodes[n] && S.nodes[n].site.slice(1, 3))); return a.size > 1; }
// ---- route planning
const rc = new WeakMap();
export function routeInfo(S, r) { // planned legs for the current topology; cached by revision
  let c = rc.get(S); const k0 = S.rev + ':' + S.svcRev; if (!c || c.k !== k0) { c = { k: k0, m: new Map() }; rc.set(S, c); } if (c.m.has(r.id)) return c.m.get(r.id);
  const ts = Object.values(S.trains).filter(t => t.route === r.id), act = ts.filter(t => !t.paused); let t = ts[0]; const probe = t || { model: r.kind === 'freight' ? 'F01' : r.kind === 'highspeed' ? 'P08' : r.kind === 'commuter' ? 'P02' : 'P01', wag: [['HOP', 2]], co: r.co };
  const o = planStops(S, r.co, r.stops, r.ring, probe, r.lay); o.trains = act.length; o.cap = t ? (TRAINS[t.model].fr ? 0 : Math.min(...ts.map(q => TRAINS[q.model].cap))) : 0; o.head = act.length && o.ok ? Math.max(r.head, Math.ceil(o.rtt / act.length)) : Infinity; c.m.set(r.id, o); return o;
}
export function planStops(S, co, stops, ring, train, lay = 5, anyOwner) {
  const p = profile(S, { ...train, co }, anyOwner), legs = []; let rtt = 0, km = 0, ok = stops.length > 1, bad = null, tol = 0, own = null, grade = 0; const n = stops.length, cnt = ring ? n : n - 1;
  for (let i = 0; i < cnt; i++) { const a = stops[i], b = stops[(i + 1) % n], f = findPath(S, a, b, p); if (!f) { ok = false; bad = bad || { i, a, b }; legs.push(null); continue; } const min = f.min * 1.12 + geo(S.nodes[b]).L * 0.9 + 1; legs.push({ km: f.km, min, grade: f.grade, tol: f.tol }); rtt += min + 4; km += f.km; tol += f.tol; own = own || f.own; grade = Math.max(grade, f.grade); }
  if (!ring) { rtt *= 2; rtt += lay * 2; } else rtt += lay; return { ok, legs, rtt: Math.ceil(rtt), km, bad, tol, own, grade };
}
export function checkRoute(S, co, o, train) {
  const svc = SERVICES[o.kind]; if (!svc) return fail('kind'); if (o.stops.length < 2 || o.stops.length > svc.stops) return fail('stopCount', { max: svc.stops });
  for (let i = 0; i < o.stops.length; i++) { const n = S.nodes[o.stops[i]]; if (!n || n.t !== 'st') return fail('anchor'); if (!canUse(S, co, n.owner)) return fail('access', { owner: n.owner }); if (o.kind === 'freight' ? n.fam === 'P' : n.fam === 'F') return fail('wrongStation'); if (o.stops[i] === o.stops[(i + 1) % o.stops.length]) return fail('dupStop'); }
  if (!o.ring && new Set(o.stops).size !== o.stops.length) return fail('dupStop');
  const probe = train || { model: { freight: 'F01', highspeed: 'P08', commuter: 'P02', regional: 'P01' }[o.kind], wag: [['HOP', 1]] }; const info = planStops(S, co, o.stops, o.ring, probe, o.lay);
  if (!info.ok) { const any = planStops(S, co, o.stops, o.ring, probe, o.lay, true); return fail(any.ok ? 'access' : 'noRoute', { ...info.bad, owner: any.own }); }
  if (info.km < svc.dmin) return fail('tooShort', { min: svc.dmin }); if (info.km > svc.dmax) return fail('tooLong', { max: svc.dmax }); return { ok: true, info };
}
export function createRoute(S, co, o) {
  const c = checkRoute(S, co, o); if (!c.ok && c.err !== 'noRoute') return c; if (!c.ok && !o.model) return c; if (o.model) { const d = checkRoute(S, co, o, { model: o.model, wag: o.wag || [['HOP', 1]] }); if (!d.ok) return d; }
  const id = 'r' + S.nid++, sv = SERVICES[o.kind]; const num = ++S.cos[co].rn;
  S.routes[id] = { id, co, kind: o.kind, stops: o.stops.slice(), ring: !!o.ring, price: clamp(Math.round(o.price || 100), sv.min, sv.max), head: HEADWAYS.includes(o.head) ? o.head : 120, lay: clamp(o.lay || 5, 2, 15), cargo: o.cargo || '*', load: o.load || 'now', pw: o.pw || 0, pr: o.pr ? 1 : 0, on: true, dep: {}, d: newDay(), h: [], rel: 0.9, name: o.name || '', num, col: num % 8, born: S.tick };
  S.svcRev++; return { ok: true, id };
}
export function editRoute(S, co, { id, ...x }) {
  const r = S.routes[id]; if (!r || r.co !== co) return fail('route'); const sv = SERVICES[r.kind];
  if (x.stops) { const ts = Object.values(S.trains).filter(t => t.route === id); for (const t of ts.length ? ts : [null]) { const c = checkRoute(S, co, { ...r, stops: x.stops, ring: x.ring !== undefined ? x.ring : r.ring }, t); if (!c.ok) return c; } r.stops = x.stops.slice(); for (const t of ts) { t.stop = t.at && r.stops.includes(t.at) ? r.stops.indexOf(t.at) : Math.min(t.stop, r.stops.length - 1); if (t.st === 'wait') { t.dst = r.stops[t.stop]; t.plan = null; if (t.dst === t.at) { t.st = 'dwell'; t.ready = S.tick + 2; } } } r.dep = {}; }
  if (x.ring !== undefined) r.ring = !!x.ring; if (x.price !== undefined) r.price = clamp(Math.round(x.price), sv.min, sv.max); if (x.head !== undefined && HEADWAYS.includes(x.head)) r.head = x.head; if (x.lay !== undefined) r.lay = clamp(x.lay, 2, 15);
  for (const k of ['cargo', 'load', 'pw', 'name']) if (x[k] !== undefined) r[k] = k === 'pw' ? clamp(+x.pw || 0, 0, 50) : x[k]; if (x.pr !== undefined) r.pr = x.pr ? 1 : 0; if (x.on !== undefined) r.on = !!x.on; S.svcRev++; return { ok: true };
}
export function deleteRoute(S, co, { id }) { const r = S.routes[id]; if (!r || r.co !== co) return fail('route'); for (const t of Object.values(S.trains)) if (t.route === id) return fail('routeHasTrains'); dropRoutePax(S, id); dropRouteFreight(S, id); delete S.routes[id]; S.svcRev++; return { ok: true }; }
export function routeBerths(S, co, stops, kind) { // capacity guard: trains sharing these stops may not exceed usable berths
  const set = new Set(stops); let b = 0; for (const n of set) if (S.nodes[n]) b += S.nodes[n].tr.filter(k => k.k === (kind === 'freight' ? 'F' : 'P')).length; let used = 0; for (const t of Object.values(S.trains)) { const r = S.routes[t.route]; if (r && !t.paused && (r.kind === 'freight') === (kind === 'freight') && r.stops.some(s => set.has(s))) used++; }
  let loops = 0; for (const id in S.nodes) { const n = S.nodes[id]; if (n.t === 'sd' && n.owner === co) loops++; } return { berths: b, used, loops };
}
// ---- fleet
export function consistOf(model, wag) { const m = TRAINS[model]; if (!m.fr) return { n: 0, len: m.len, cap: m.cap, cost: m.price * 1000, km: m.km }; let n = 0, cap = 0, cost = m.price * 1000, km = m.km; for (const [w, c] of wag) { n += c; cap += WAGONS[w].cap * c; cost += WAGONS[w].cost * 1000 * c; km += WAGONS[w].km * c; } return { n, len: trainLenM({ model, wag }), cap: Math.min(cap, m.cap), sum: cap, cost, km }; }
export function buyTrain(S, co, { model, wag = [], at, n = 1 }, free) {
  const m = TRAINS[model], c = S.cos[co], nd = S.nodes[at]; if (!m) return fail('model'); if (!free && c.lic < m.lic) return fail('license'); if (!nd || nd.t !== 'st' || !canUse(S, co, nd.owner)) return fail('needStation'); if (m.fr ? nd.fam === 'P' : nd.fam === 'F') return fail('wrongStation');
  if (m.fr) { wag = wag.filter(w => w[1] > 0); const k = consistOf(model, wag); if (!k.n) return fail('needWagon'); if (k.n > m.len) return fail('tooManyWagons', { max: m.len }); if (!free) for (const [w] of wag) if (WAGONS[w].lic > c.lic) return fail('license'); } else wag = [];
  const k = consistOf(model, wag); if (k.len > nd.m) return fail('tooLongTrain', { m: k.len, max: nd.m }); if (!free && !canPay(S, co, k.cost)) return fail('cash', { cost: k.cost });
  const id = 't' + S.nid++; const num = ++c.tn;
  S.trains[id] = { id, co, model, wag: wag.map(w => w.slice()), route: null, st: 'park', at, dst: null, stop: 0, dir: 1, segs: [], odo: 0, v: 0, plan: null, ready: 0, cause: null, waitT: 0, cond: 100, wf: 1, born: S.tick, km: 0, svcKm: 0, svcT: S.tick, trips: 0, acc: 0, rev: 0, cost: 0, pax: [], bat: [], load: 0, num, order: null, auto: true, ovh: -999, pr: 0, price: k.cost };
  if (!free) postR(S, co, 'capex', -k.cost, 'tr:' + id, { train: id }); S.tl = Object.values(S.trains); return { ok: true, id, cost: k.cost };
}
export function setWagons(S, co, { id, wag }) {
  const t = S.trains[id]; if (!t || t.co !== co) return fail('train'); const m = TRAINS[t.model]; if (!m.fr) return fail('model'); if (t.st !== 'park' || t.bat.length) return fail('mustPark'); wag = wag.filter(w => w[1] > 0); const k = consistOf(t.model, wag); if (!k.n) return fail('needWagon'); if (k.n > m.len) return fail('tooManyWagons', { max: m.len }); if (k.len > S.nodes[t.at].m) return fail('tooLongTrain', { m: k.len, max: S.nodes[t.at].m });
  let d = 0; const get = (l, w) => (l.find(q => q[0] === w) || [0, 0])[1]; for (const w in WAGONS) { const x = get(wag, w) - get(t.wag, w); if (x > 0) { if (WAGONS[w].lic > S.cos[co].lic) return fail('license'); d += x * WAGONS[w].cost * 1000; } else d += x * WAGONS[w].cost * 550; } if (d > 0 && !canPay(S, co, d)) return fail('cash', { cost: d });
  postR(S, co, d > 0 ? 'capex' : 'sale', -d, null); t.wag = wag.map(w => w.slice()); t.price = k.cost; S.svcRev++; return { ok: true, cost: d };
}
export const ageY = (S, t) => (S.tick - t.born) / (360 * DAY);
export function saleValue(S, t) { const m = TRAINS[t.model], a = Math.pow(0.94, ageY(S, t)); return Math.round(m.price * 1000 * 0.6 * Math.max(0.3, t.cond / 100) * a + t.wag.reduce((s, w) => s + WAGONS[w[0]].cost * 550 * w[1], 0) * Math.max(0.3, t.cond / 100) * a); }
export function sellTrain(S, co, { id }) { const t = S.trains[id]; if (!t || t.co !== co) return fail('train'); if (t.st !== 'park' || t.pax.length || t.bat.length) return fail('mustPark'); const v = saleValue(S, t); postR(S, co, 'sale', v, 'ts:' + id); delete S.trains[id]; S.tl = Object.values(S.trains); S.svcRev++; return { ok: true, value: v }; }
export function assignTrain(S, co, { id, route }) {
  const t = S.trains[id]; if (!t || t.co !== co) return fail('train'); if (route === null) { t.leave = true; if (t.st === 'park') { t.route = null; t.leave = false; S.svcRev++; } return { ok: true }; }
  const r = S.routes[route]; if (!r || r.co !== co) return fail('route'); if (t.st !== 'park') return fail('mustPark'); const m = TRAINS[t.model]; if (m.svc !== r.kind) return fail('serviceType'); if (t.cond < 25) return fail('needService');
  const len = trainLenM(t); for (const s of r.stops) if (S.nodes[s].m < len) return fail('tooLongTrain', { m: len, max: S.nodes[s].m }); if (m.pw === 'E') for (const s of r.stops) if (!nodeElec(S, s)) return fail('noWire');
  const c = checkRoute(S, co, r, t); if (!c.ok) return c.err === 'noRoute' && m.pw === 'E' ? fail('noWire') : c.err === 'noRoute' ? fail('grade') : c;
  const q = routeBerths(S, co, r.stops, r.kind); if (q.used + 1 > q.berths + q.loops) return fail('noBerth', q);
  let k = r.stops.indexOf(t.at); if (k < 0) { k = -1; let bd = 1e9; r.stops.forEach((s, i) => { const f = findPath(S, t.at, s, profile(S, t)); if (f && f.min < bd) { bd = f.min; k = i; } }); if (k < 0) return fail('cantReach'); }
  t.route = route; t.stop = k; t.dir = k === r.stops.length - 1 && !r.ring ? -1 : 1; t.leave = false; t.paused = false; t.st = 'enter'; t.pr = r.pr + (r.kind === 'freight' ? 1 : r.kind === 'highspeed' ? 3 : 2); t.waitT = 0; S.svcRev++; return { ok: true };
}
export function pauseTrain(S, co, { id, on }) { const t = S.trains[id]; if (!t || t.co !== co) return fail('train'); if (on) { t.paused = true; t.hold = true; } else { t.paused = false; t.hold = false; if (t.st === 'park' && t.route) { t.st = 'enter'; } } S.svcRev++; return { ok: true }; }
// ---- workshop
export function serviceCost(S, t, lvl) { const c = S.cos[t.co], p = consistOf(t.model, t.wag).cost, y = Math.min(1.6, 1 + 0.04 * ageY(S, t)); const g = S.ev.some(e => e.id === 'E14' && !e.used && e.co !== 0) && !c.ai ? 0.85 : 1; return Math.round(p * [0, 0.03, 0.1, 0.2][lvl] * y * (c.res.M3 ? 0.94 : 1) * (lvl === 3 && c.res.M5 ? 0.93 : 1) * g); }
export const serviceHours = (S, t, lvl) => [0, 4, 12, 24][lvl] * (S.cos[t.co].res.M4 ? 0.9 : 1);
export function depotFor(S, t, lvl) { let b = null, bm = 1e9; for (const id in S.depots) { const d = S.depots[id]; if (d.owner !== t.co || (lvl > 1 && !DEPOTS[d.lvl].heavy)) continue; const at = t.at || t.dst; if (d.n === at) return d; const f = findPath(S, at, d.n, profile(S, t)); if (f && f.min < bm && S.nodes[d.n].m >= trainLenM(t)) { bm = f.min; b = d; } } return b; }
export function orderService(S, co, { id, lvl }) { const t = S.trains[id]; if (!t || t.co !== co) return fail('train'); if (lvl === 0) { t.order = null; return { ok: true }; } if (lvl === 3 && S.tick - t.ovh < 360 * DAY && t.ovh > 0) return fail('ovhYear'); const d = depotFor(S, t, lvl); if (!d) return fail(lvl > 1 ? 'noHeavyDepot' : 'noDepot'); const cost = serviceCost(S, t, lvl); if (!canPay(S, co, cost)) return fail('cash', { cost }); t.order = { lvl, d: d.id }; if (t.st === 'park') startService(S, t); return { ok: true, cost }; }
function startService(S, t) {
  const o = t.order, d = o && S.depots[o.d]; if (!d) { t.order = null; return false; } if (d.n !== t.at) { if (t.st === 'park') { t.st = 'enter'; } return false; }
  d.busy = d.busy.filter(b => b[1] > S.tick); if (d.busy.length >= DEPOTS[d.lvl].slots) return false; const cost = serviceCost(S, t, o.lvl); if (S.cos[t.co].cash < cost * 100) { t.order = null; return false; }
  postR(S, t.co, 'service', -cost, 'svc:' + t.id + ':' + S.tick, { route: t.route }); const g = S.ev.find(e => e.id === 'E14' && !e.used); if (g && !S.cos[t.co].ai) g.used = true;
  const end = S.tick + Math.round(serviceHours(S, t, o.lvl) * 60); d.busy.push([t.id, end]); if (t.segs.length) clearTrack(S, t); t.st = 'service'; t.svcEnd = end; t.depotRun = false; return true;
}
function endService(S, t) { const l = t.order ? t.order.lvl : 1; if (l === 1) t.cond = Math.min(100, t.cond + 30); else t.cond = 100; if (l === 3) { t.wf = Math.max(0.5, Math.round(t.wf * 80) / 100); t.ovh = S.tick; } if (l > 1) S.cos[t.co].k.heavy++; t.svcKm = 0; t.svcT = S.tick; t.order = null; t.warn = 0; t.st = t.route && !t.paused ? 'enter' : 'park'; }
// ---- running
export const trainVmax = (S, t) => TRAINS[t.model].v * (t.cond < 45 ? 0.75 : 1);
export function runCost(S, t, km) {
  const m = TRAINS[t.model], r = S.cos[t.co].res; let c = m.km; for (const [w, n] of t.wag) c += WAGONS[w].km * n; let f = BAL.run * S.wx.energy * (t.cond < 65 ? 1 + (65 - t.cond) * 0.004 : 1);
  const s = t.segs.find(z => z.k === 'e' && z.o0 + z.len >= t.odo - 1e-6), e = s && S.edges[s.id]; if (m.pw === 'B' && e && !e.elec) f *= 1.2; if (r.M2) f *= 0.96; if (r.M6 && (m.pw === 'E' || (m.pw === 'B' && e && e.elec))) f *= 0.92; if (m.fr ? r.F6 : r.P6) f *= 0.92;
  const w = S.wx[e ? e.reg : 'C01']; t.acc += c * km * f; t.km = Math.round((t.km + km) * 1000) / 1000; t.svcKm = Math.round((t.svcKm + km) * 1000) / 1000; t.cond = Math.max(5, Math.round((t.cond - km * 0.0015 * t.wf * (r.M1 ? 0.95 : 1) * (w ? w.wear : 1)) * 1e6) / 1e6);
  const rt = S.routes[t.route]; if (rt) { rt.d.km = Math.round((rt.d.km + km) * 1000) / 1000; const cap = m.fr ? consistOf(t.model, t.wag).cap * 1000 : m.cap; rt.d.seatKm = Math.round(rt.d.seatKm + cap * km); rt.d.usedKm = Math.round(rt.d.usedKm + (t.load || 0) * km); }
}
export function hourlyCosts(S) { for (const t of S.tl) { if (t.acc >= 1) { const c = Math.floor(t.acc); t.acc -= c; t.cost += c; post(S, t.co, 'energy', -c, null, { route: t.route }); } if (t.wacc >= 1) { const c = Math.floor(t.wacc); t.wacc -= c; post(S, t.co, 'wait', -c, null, { route: t.route }); } if (t.tollKm > 0.001) { const own = tollOwner(S, t); const c = Math.round(t.tollKm * 120); t.tollKm = 0; if (own && c) { post(S, t.co, 'toll', -c, null, { route: t.route }); post(S, own, 'access', c, null); } } } }
function tollOwner(S, t) { for (const z of t.segs) if (z.k === 'e' && S.edges[z.id].owner !== t.co) t.tOwn = S.edges[z.id].owner; return t.tOwn && S.cos[t.tOwn] ? t.tOwn : (S.deals.find(d => d.user === t.co) || {}).owner; }
export function nextStop(r, t) { const n = r.stops.length; if (r.ring) return { stop: (t.stop + 1) % n, dir: 1 }; let d = t.dir; if (t.stop + d < 0 || t.stop + d >= n) d = -d; return { stop: t.stop + d, dir: d }; }
export function arrive(S, t) { // called by dispatch once the whole train stands at its platform
  const r = S.routes[t.route], n = S.nodes[t.at]; n.st.arr++;
  if (n.owner !== t.co) { const c = Math.round(Math.max(1, (t.load || 0) / (TRAINS[t.model].fr ? 1000 : 10)) * 50); post(S, t.co, 'toll', -c, null, { route: t.route }); post(S, n.owner, 'access', c, null); }
  if (t.depotRun) { t.depotRun = false; t.st = 'dwell'; t.ready = S.tick + 1; return; } if (!r) { park(S, t); return; }
  t.stop = r.stops.indexOf(t.at) >= 0 && r.stops[t.stop] !== t.at ? r.stops.indexOf(t.at) : t.stop; const ns = nextStop(r, t); t.dir = ns.dir; r.d.trips++; t.trips++;
  const late = S.tick - (t.eta || S.tick); r.d.on++; if (late <= (r.kind === 'freight' ? 30 : 15)) r.d.ot++; t.late = Math.max(0, late); S.hour.trips++;
  t.st = 'dwell'; t.arrT = S.tick; t.topped = false; t.fillT = S.tick; const fr = TRAINS[t.model].fr; const a = fr ? frArrive(S, t, n, r) : paxArrive(S, t, n, r); setLoad(S, t);
  let ready = S.tick + a; const end = r.ring ? t.stop === 0 : t.stop === 0 || t.stop === r.stops.length - 1; if (end) { ready = Math.max(ready, S.tick + r.lay); if (t.cond < 45 && rnd(S.rng, 'eco') < 0.2) { ready += 40; t.brk = S.tick; if (!S.cos[t.co].ai) S.news.push({ t: S.tick, k: 'breakdown', co: t.co, a: { train: t.id } }); } } t.ready = ready;
}
export function setLoad(S, t) { t.load = TRAINS[t.model].fr ? frLoadKg(S, t) : paxLoad(S, t); }
export function park(S, t) { if (t.pax.length) { paxArrive(S, t, S.nodes[t.at], null, true); } if (t.bat.length) frArrive(S, t, S.nodes[t.at], null, true); setLoad(S, t); clearTrack(S, t); t.st = 'park'; t.plan = null; t.cause = null; }
const empty = t => !t.pax.length && !t.bat.length;
export function operate(S) { // dwell / enter / service state machine, one pass per tick
  const hr = hourOf(S.tick);
  for (const t of S.tl) {
    const m = TRAINS[t.model]; if (t.st === 'dwell' || t.st === 'wait' || (t.st === 'run' && t.v === 0)) t.wacc = (t.wacc || 0) + m.km * 0.015;
    if (t.st === 'service') { if (S.tick >= t.svcEnd) endService(S, t); continue; }
    if (t.st === 'park') { if (t.order) startService(S, t); continue; }
    if (t.st === 'enter') { const n = S.nodes[t.at], L = trainLenM(t); if (n.cl || L > n.m) continue; let k = n.tr.findIndex(q => q.k === (m.fr ? 'F' : 'P') && !q.t && !q.pr); if (k < 0 && t.order) k = n.tr.findIndex(q => q.k !== 'H' && !q.t && !q.pr); if (k < 0) { t.cause = 'berth'; t.waitT++; continue; } placeAt(S, t, t.at, k); t.cause = null; t.st = 'dwell'; t.arrT = S.tick; t.topped = false; t.fillT = S.tick; t.ready = S.tick + 2; const r = S.routes[t.route]; if (r && r.stops[t.stop] === t.at) { if (m.fr) t.ready = S.tick + 4; } continue; }
    if (t.st !== 'dwell' || S.tick < t.ready) continue;
    const r = S.routes[t.route];
    if (t.hold || t.leave || !r) { if (S.nodes[t.at].owner === t.co || !r) { park(S, t); if (t.leave || !r) { t.route = null; t.leave = false; S.svcRev++; } continue; } }
    const stopN = r.stops[t.stop], here = stopN === t.at; if (!here && empty(t) && t.order === null) { depart(S, t, r, stopN, false); continue; }
    if (t.order && !empty(t) && S.depots[t.order.d] && S.depots[t.order.d].n === t.at && S.depots[t.order.d].busy.filter(b => b[1] > S.tick).length < DEPOTS[S.depots[t.order.d].lvl].slots) { if (t.pax.length) paxArrive(S, t, S.nodes[t.at], null, true); if (t.bat.length) frArrive(S, t, S.nodes[t.at], null, true); setLoad(S, t); }
    if (t.order && empty(t)) { const d = S.depots[t.order.d]; if (!d) { t.order = null; continue; } if (d.n === t.at) { if (startService(S, t)) continue; t.ready = S.tick + 5; if (S.tick - t.arrT > 240) t.order = null; continue; } t.dst = d.n; t.depotRun = true; t.st = 'wait'; t.waitT = 0; t.plan = null; t.eta = S.tick + 600; tryGrant(S, t, null, false); continue; }
    if (t.cond < 25 && empty(t)) { park(S, t); t.paused = true; t.hold = true; S.svcRev++; if (!S.cos[t.co].ai) S.news.push({ t: S.tick, k: 'grounded', co: t.co, a: { train: t.id } }); continue; }
    if (!r.on && here) { t.ready = S.tick + 10; continue; }
    const end = r.ring ? t.stop === 0 : t.stop === 0 || t.stop === r.stops.length - 1;
    if (!m.fr && end && (hr >= 23 || hr < 5)) { t.ready = S.tick + 5; continue; }
    if (end && S.tl.some(q => q !== t && q.st === 'dwell' && q.at === t.at && q.route === t.route && q.stop === t.stop && !q.order && !q.hold && !q.leave && q.arrT < t.arrT)) { continue; } // first in, first out
    if (end) { const last = r.dep[t.stop]; if (last !== undefined && S.tick < last + r.head) { if (m.fr) { if (S.tick - t.fillT >= 10) { t.fillT = S.tick; const q = frLoad(S, t, S.nodes[t.at], r); if (q) t.ready = S.tick + q; setLoad(S, t); } } continue; } }
    if (!m.fr) { const q = paxBoard(S, t, S.nodes[t.at], r); setLoad(S, t); if (q > 0 && !t.topped) { t.topped = true; t.ready = S.tick + Math.min(12, q); continue; } if (r.pw && t.load < m.cap * r.pw / 100 && S.tick - t.arrT < 20 + r.lay) { t.ready = S.tick + 2; continue; } }
    else { if (S.tick - t.fillT >= 10 || t.fillT === t.arrT) { t.fillT = S.tick; const q = frLoad(S, t, S.nodes[t.at], r); setLoad(S, t); if (q) { t.ready = S.tick + q; continue; } } const f = frFill(S, t, S.nodes[t.at], r), W = r.load === '80' ? [0.8, 120] : r.load === '50' ? [0.5, 60] : [0, 0]; if (f !== null && f < W[0] && S.tick - t.arrT < (f < 0.4 ? 720 : W[1])) { t.ready = S.tick + 5; t.cause = f < 0.4 ? 'noCargo' : 'filling'; continue; } t.cause = null; }
    if (end) r.dep[t.stop] = S.tick; const nx = nextStop(r, t), to = r.stops[nx.stop]; t.dir = nx.dir; t.stop = nx.stop; autoService(S, t); depart(S, t, r, to, true);
  }
}
function depart(S, t, r, to, rev) { const f = findPath(S, t.at, to, profile(S, t)); t.dst = to; t.st = 'wait'; t.waitT = 0; t.plan = null; for (const x of t.bat) { const b = S.batch[x]; if (b.i === 0 && !b.dep) { b.dep = 1; b.eta = S.tick + b.em; } } t.eta = S.tick + (f ? Math.ceil(f.min * 1.12 + geo(S.nodes[to]).L * 0.9 + 1) : 60); t.depT = S.tick; S.nodes[t.at].st.dep++; if (t.at === to) { t.st = 'dwell'; t.arrT = S.tick; t.ready = S.tick + 1; return; } tryGrant(S, t, null, false); }
function autoService(S, t) {
  if (t.order || !t.auto) return; const need = S.tick - t.svcT > 30 * DAY || t.svcKm > BAL.svcKm || t.cond < 60; if (!need) return; if (t.chk && S.tick - t.chk < 360) return; t.chk = S.tick; let lvl = t.cond < 50 ? 2 : 1; let d = depotFor(S, t, lvl); if (!d && lvl === 2) { lvl = 1; d = depotFor(S, t, 1); }
  if (!d) { if (!S.cos[t.co].ai && (!t.warn || S.tick - t.warn > 5 * DAY)) { t.warn = S.tick; S.news.push({ t: S.tick, k: 'noDepot', co: t.co, a: { train: t.id } }); } return; }
  const c = serviceCost(S, t, lvl); if (S.cos[t.co].cash > (c + 15000) * 100) t.order = { lvl, d: d.id };
}
export { STATIONS, LICENSES, visLen, haulCap };
