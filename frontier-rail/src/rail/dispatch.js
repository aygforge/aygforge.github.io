// Automatic dispatch. Invariant: a train leaves a safe place (platform or passing loop) only after atomically
// reserving every edge, junction and the berth at the next safe place, so nothing can stop between them for good.
import { geo, at, findPath, profile, isSafe, visLen, trainLenM, speedAt, edgeOk } from './graph.js';
import { TRAINS } from '../data/registries.js';
import { runJobs } from './build.js';
import { arrive, runCost, trainVmax } from '../operations/ops.js';

const FOLLOW = 1.2, GAP_KM = 0.7;
export const trainsOf = S => S.tl || Object.values(S.trains);
export function targetNode(S, t) { return t.dst || null; }
function ahead(S, e, d, pos, me) { // tail position of the nearest same-direction train ahead on an edge
  let m = Infinity; for (const o of e.occ) { if (o.t === me || o.d !== d) continue; const q = S.trains[o.t]; if (o.o0 === null) continue; const hp = q.odo - o.o0; if (hp <= pos) continue; m = Math.min(m, hp - visLen(q)); } return m;
}
export function pickTrack(S, n, t, d, final) {
  if (n.t === 'sd') return n.tr[d].t ? -1 : d; const fr = TRAINS[t.model].fr, any = !final || t.depotRun;
  for (let i = 0; i < n.tr.length; i++) { const k = n.tr[i]; if (k.k === 'H' || k.t || (k.pr && k.pr !== t.id && S.trains[k.pr])) continue; if (any || k.k === (fr ? 'F' : 'P')) return i; } return -1;
}
export function tryGrant(S, t, claims, moving, force) {
  const cur = t.segs[t.segs.length - 1], N = S.nodes[cur.id];
  if (!t.plan || t.plan.rev !== S.rev) {
    const p = profile(S, t); if (t.at === t.dst && !moving) { return false; }
    const f = findPath(S, cur.id, t.dst, p, cur.d ? 0 : 1); if (!f) { t.cause = 'noPath'; return false; } t.plan = { steps: f.steps, i: 0, rev: S.rev };
  }
  const st = t.plan.steps; let i = t.plan.i; if (i >= st.length) { t.plan = null; return false; }
  const chain = []; for (;;) { const s = st[i++]; chain.push(s); if (isSafe(S.nodes[s.to]) || i >= st.length) break; }
  const exit = cur.d ? 0 : 1, rev = chain[0].end !== exit; if (moving && rev) return false;
  const M = S.nodes[chain[chain.length - 1].to], d2 = chain[chain.length - 1].toEnd === 1 ? 1 : 0, fin = i >= st.length && M.id === t.dst;
  if (M.cl) { t.cause = 'works'; return false; }
  let trk = force ? M.tr.findIndex(q => q.k === 'H') : pickTrack(S, M, t, d2, fin); if (force && M.tr[trk].t) return false;
  if (trk < 0) { t.cause = 'berth'; t.cn = M.id; t.cd = d2; return false; }
  let bad = null;
  for (let k = 0; k < chain.length; k++) {
    const s = chain[k], e = S.edges[s.e]; if (!e) { t.plan = null; return false; } if (e.cl) { bad = 'works'; break; }
    if (!edgeOk(S, e, profile(S, t))) { bad = 'noPath'; t.plan = null; break; }
    const c = claims && claims[s.e]; if (e.lanes < 2 && c && c.t !== t.id && c.d !== s.d) { bad = 'yield'; t.ce = s.e; break; }
    for (const o of e.occ) {
      if (e.lanes < 2 && o.d !== s.d) { bad = 'opposing'; t.ce = s.e; break; }
      if (o.d === s.d && k === 0) { const q = S.trains[o.t]; if (o.o0 === null || q.odo - o.o0 - visLen(q) < FOLLOW) { bad = 'block'; t.ce = s.e; break; } }
    }
    if (bad) break;
    if (k < chain.length - 1) { const J = S.nodes[s.to], out = chain[k + 1].e; for (const o of J.occ) { if (o.i === s.e) continue; if (o.i === out && o.o === s.e && e.lanes > 1 && S.edges[out].lanes > 1) continue; bad = 'junction'; t.ce = s.e; break; } if (bad) break; }
  }
  if (!bad && S.tick - N.thr[chain[0].end] < 1 && !moving) { bad = 'throat'; }
  if (bad) {
    t.cause = bad; if ((bad === 'opposing' || bad === 'block' || bad === 'junction' || bad === 'yield') && S.edges[t.ce]) S.edges[t.ce].wait[0]++;
    if (claims && t.waitT > 20 && (bad === 'opposing' || bad === 'yield')) for (const s of chain) if (!claims[s.e]) claims[s.e] = { t: t.id, d: s.d }; return false;
  }
  // commit
  const L = visLen(t); if (rev) { cur.d = cur.d ? 0 : 1; cur.o0 = t.odo - (cur.len + L) / 2; }
  let o = cur.o0 + cur.len; N.thr[chain[0].end] = S.tick;
  chain.forEach((s, k) => { const e = S.edges[s.e], len = geo(e).L; e.occ.push({ t: t.id, d: s.d, o0: null }); t.segs.push({ k: 'e', id: s.e, d: s.d, o0: o, len }); o += len; if (k < chain.length - 1) S.nodes[s.to].occ.push({ t: t.id, i: s.e, o: chain[k + 1].e }); });
  if (M.tr[trk].pr === t.id) M.tr[trk].pr = 0; M.tr[trk].t = t.id; t.segs.push({ k: 'n', id: M.id, d: d2, b: trk, o0: o, len: geo(M).L }); t.plan.i = i; t.pass = !fin; t.st = 'run'; t.at = null; t.cause = null; t.stopO = o + (geo(M).L + L) / 2; if (!moving) t.waitT = 0;
  return true;
}
const prioOf = t => (t.depotRun ? 5 : 0) + (t.pr || 0) + Math.floor(t.waitT / 20);
export function dispatch(S) {
  if (S.jobs.length) runJobs(S);
  const list = trainsOf(S), claims = {}, w = []; for (const t of list) if (t.st === 'wait') w.push(t);
  w.sort((a, b) => prioOf(b) - prioOf(a) || (a.id.length - b.id.length) || (a.id < b.id ? -1 : 1));
  for (const t of w) { t.waitT++; if (!S.cos[t.co].res.I5 && t.waitT > 2 && S.tick & 1) continue; tryGrant(S, t, claims, false); }
  if (S.tick % 4 === 0 && w.length > 1) resolve(S, w);
  for (const t of list) if (t.st === 'run') move(S, t, claims);
}
export function deadlocked(S, w) { // AND/OR elimination: trains whose every possible berth is held by another blocked train
  let D = w.filter(t => t.st === 'wait' && t.cause === 'berth' && S.nodes[t.cn]); let ch = true;
  while (ch && D.length) { ch = false; const ids = new Set(D.map(t => t.id)); D = D.filter(t => { const n = S.nodes[t.cn], fr = TRAINS[t.model].fr; for (const k of n.t === 'sd' ? [n.tr[t.cd]] : n.tr) { if (k.k === 'H') continue; if (n.t === 'st' && n.id === t.dst && !t.depotRun && k.k !== (fr ? 'F' : 'P')) continue; if (!k.t && !k.pr) { ch = true; return false; } if (k.t && !ids.has(k.t)) { ch = true; return false; } } return true; }); }
  return D;
}
function resolve(S, w) { // controlled release through the holding track that every station keeps free
  const D = deadlocked(S, w); if (!D.length) return; D.sort((a, b) => b.waitT - a.waitT || (a.id < b.id ? -1 : 1));
  for (const t of D) { const n = S.nodes[t.cn]; if (n.t !== 'st') continue; const h = n.tr.find(k => k.k === 'H'); if (!h || h.t) continue; const from = t.segs[t.segs.length - 1], N = S.nodes[from.id]; const nx = D.find(q => q !== t && q.cn === N.id); if (tryGrant(S, t, null, false, true)) { S.stat.resolved++; if (nx && N.tr[from.b].k !== 'H') N.tr[from.b].pr = nx.id; return; } }
}
export function release(S, t, s, next) {
  if (s.k === 'e') { const e = S.edges[s.id]; if (e) { const i = e.occ.findIndex(o => o.t === t.id); if (i >= 0) e.occ.splice(i, 1); } if (next && next.k === 'e') { const E = S.edges[s.id]; const j = E && S.nodes[s.d ? E.a : E.b]; if (j && j.occ) { const i = j.occ.findIndex(o => o.t === t.id); if (i >= 0) j.occ.splice(i, 1); } } }
  else { const n = S.nodes[s.id]; if (n && n.tr[s.b] && n.tr[s.b].t === t.id) n.tr[s.b].t = 0; }
}
function move(S, t, claims) {
  const L = visLen(t), last = t.segs[t.segs.length - 1]; let R = t.stopO - t.odo;
  if (t.pass && R < 3.2) { if (tryGrant(S, t, claims, true)) R = t.stopO - t.odo; }
  let h = t.segs.length - 1; while (h > 0 && t.segs[h].o0 > t.odo + 1e-9) h--;
  const s = t.segs[h], m = TRAINS[t.model]; let lim = trainVmax(S, t), pos = t.odo - s.o0;
  if (s.k === 'e') { const e = S.edges[s.id], g = geo(e); lim = Math.min(lim, speedAt(S, e, s.d ? g.L - pos : pos)); if (m.fr && e.grade > 15) lim *= 0.85; } else lim = Math.min(lim, s === last && !t.pass ? 70 : 110);
  let v = Math.min(lim, t.v + (m.fr ? 38 : 65)); v = Math.min(v, 24 + 62 * Math.sqrt(Math.max(0, R)));
  let ds = Math.min(v / 60, R);
  // keep clear of the train ahead, including across the next edge
  let gap = Infinity; if (s.k === 'e') gap = ahead(S, S.edges[s.id], s.d, pos, t.id) - pos; let acc = s.o0 + s.len - t.odo;
  for (let q = h + 1; q < t.segs.length && acc < 6 && gap === Infinity; q++) { const z = t.segs[q]; if (z.k === 'e') gap = acc + ahead(S, S.edges[z.id], z.d, -1, t.id); acc += z.len; }
  if (gap < Infinity) { ds = Math.min(ds, Math.max(0, gap - GAP_KM)); if (ds < v / 120) t.slow = (t.slow || 0) + 1; }
  t.v = Math.round(ds * 6000) / 100; const o1 = t.odo; t.odo = Math.round((t.odo + ds) * 1e5) / 1e5;
  let km = 0; for (const z of t.segs) { const a = Math.max(o1, z.o0), b = Math.min(t.odo, z.o0 + z.len); if (z.k === 'e') { if (b > a) { km += b - a; const e = S.edges[z.id]; if (e.owner !== t.co) t.tollKm = (t.tollKm || 0) + b - a; } if (t.odo > z.o0) { const oc = S.edges[z.id].occ.find(o => o.t === t.id); if (oc && oc.o0 === null) { oc.o0 = z.o0; if (S.edges[z.id].spans.length) spanUse(S, t, S.edges[z.id]); } } } else if (b > a && S.nodes[z.id].t === 'sd') { km += b - a; if (o1 <= z.o0 + z.len / 2 && t.odo > z.o0 + z.len / 2) { const n = S.nodes[z.id]; if (n.tr[1 - z.b].t && n.owner === t.co) { n.pass++; S.cos[t.co].k.pass++; } } } }
  if (km) runCost(S, t, km);
  while (t.segs.length > 1 && t.segs[0].o0 + t.segs[0].len <= t.odo - L + 1e-6) { release(S, t, t.segs[0], t.segs[1]); t.segs.shift(); }
  if (R - ds <= 0.02) { t.v = 0; if (t.segs.length > 1) { while (t.segs.length > 1) { release(S, t, t.segs[0], t.segs[1]); t.segs.shift(); } } const n = t.segs[0]; t.odo = Math.round((n.o0 + (n.len + L) / 2) * 1e5) / 1e5; t.at = n.id; if (t.pass) { t.st = 'wait'; t.pass = false; t.waitT = 0; } else { t.plan = null; arrive(S, t); } }
}
function spanUse(S, t, e) { const k = S.cos[t.co].k, load = t.load || 0; for (const [, , b] of e.spans) if (b === 't') { if (TRAINS[t.model].fr) k.tunT += load / 1000; else k.tunP += load; } else if (load > 0) k.bridge++; }
export function placeAt(S, t, nodeId, trk) { const n = S.nodes[nodeId], L = visLen(t), len = geo(n).L; n.tr[trk].t = t.id; t.at = nodeId; t.segs = [{ k: 'n', id: nodeId, d: t.lastD || 0, b: trk, o0: 0, len }]; t.odo = Math.round((len + L) / 2 * 1e5) / 1e5; t.v = 0; t.plan = null; }
export function clearTrack(S, t) { for (let i = 0; i < t.segs.length; i++) release(S, t, t.segs[i], t.segs[i + 1]); if (t.segs[0]) t.lastD = t.segs[0].d; t.segs = []; }
export { trainLenM, at };
