// Rail graph: geometry cache, legality and shortest paths. Edges carry real polylines; art uses the same data.
import { INFRA, TRAINS, WAGONS, VIS, LOCO_LEN, WORLD_W } from '../data/registries.js';
import { hyp, clamp, Heap } from '../core/util.js';
import { terrain, elevAt } from '../world/terrain.js';

const gc = new WeakMap(); // pts array -> dense geometry
export function geo(o) {
  const pts = o.pts; let g = gc.get(pts); if (g) return g;
  const X = [], Y = [], C = []; let c = 0;
  for (let i = 0; i < pts.length; i += 2) {
    const x = pts[i] / 100, y = pts[i + 1] / 100;
    if (i) { const px = X[X.length - 1], py = Y[Y.length - 1], d = hyp(x - px, y - py), k = Math.max(1, Math.ceil(d / 0.5)); for (let j = 1; j <= k; j++) { X.push(px + (x - px) * j / k); Y.push(py + (y - py) * j / k); C.push(c + d * j / k); } c += d; }
    else { X.push(x); Y.push(y); C.push(0); }
  }
  g = { X, Y, C, L: c, n: X.length }; gc.set(pts, g); return g;
}
export function at(g, s) { // position + unit tangent at arc length s
  s = clamp(s, 0, g.L); let lo = 0, hi = g.n - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (g.C[m] <= s) lo = m; else hi = m; }
  const d = g.C[hi] - g.C[lo] || 1, t = (s - g.C[lo]) / d, dx = g.X[hi] - g.X[lo], dy = g.Y[hi] - g.Y[lo], l = hyp(dx, dy) || 1;
  return { x: g.X[lo] + dx * t, y: g.Y[lo] + dy * t, tx: dx / l, ty: dy / l, i: lo };
}
export function cutPts(o, s0, s1) { // sub-polyline as new pts
  const g = geo(o), a = at(g, s0), b = at(g, s1), out = [Math.round(a.x * 100), Math.round(a.y * 100)];
  let c = 0; const p = o.pts;
  for (let i = 2; i < p.length - 1; i += 2) { c += hyp(p[i] - p[i - 2], p[i + 1] - p[i - 1]) / 100; if (c > s0 + 0.05 && c < s1 - 0.05) out.push(p[i], p[i + 1]); }
  out.push(Math.round(b.x * 100), Math.round(b.y * 100)); return out;
}
export const nodeEnd = (n, e) => (n.pts ? (e ? [n.pts[n.pts.length - 2] / 100, n.pts[n.pts.length - 1] / 100] : [n.pts[0] / 100, n.pts[1] / 100]) : [n.x, n.y]);
const adjC = new WeakMap();
export function adjacency(S) { // nodeId -> [{e, end, to, toEnd, d}]
  let c = adjC.get(S); if (c && c.rev === S.rev) return c.m;
  const m = {}; for (const id in S.nodes) m[id] = [];
  for (const id in S.edges) { const e = S.edges[id]; m[e.a].push({ e: id, end: e.ae, to: e.b, toEnd: e.be, d: 0 }); m[e.b].push({ e: id, end: e.be, to: e.a, toEnd: e.ae, d: 1 }); }
  adjC.set(S, { rev: S.rev, m }); return m;
}
export const isSafe = n => n.t === 'st' || n.t === 'sd';
export const isBridge = 'b', isTunnel = 't';
export function edgeV(e) { return e.hs ? INFRA.vHs : e.lanes > 1 ? INFRA.v2 : INFRA.v1; }
export function condF(e) { return e.cond >= 60 ? 1 : e.cond >= 35 ? 0.8 : 0.6; }
export function speedAt(S, e, s) { // km/h limit at arc s
  let v = edgeV(e) * condF(e), tun = false;
  for (const [a, b, k] of e.spans) if (s >= a && s <= b) { if (k === 't') tun = true; if (!e.hs) v = Math.min(v, k === 't' ? INFRA.vTunnel : INFRA.vBridge); }
  if (!tun) v *= S.wx[e.reg] ? S.wx[e.reg].v : 1; return v;
}
export const trainLenM = t => { const m = TRAINS[t.model]; return m.fr ? LOCO_LEN + t.wag.reduce((a, w) => a + WAGONS[w[0]].len * w[1], 0) : m.len; };
export const visLen = t => trainLenM(t) * VIS;
export function maxGrade(t) { const m = TRAINS[t.model]; return !m.fr ? 40 : m.id === 'F05' ? 30 : 25; } // per mille
export function haulCap(t, grade = 0) { const m = TRAINS[t.model]; return m.cap * (grade > 25 ? 0.7 : grade > 15 ? 0.85 : 1); }
export const nodeElec = (S, id) => adjacency(S)[id].some(l => S.edges[l.e].elec);
export function canUse(S, co, owner) { return !owner || owner === co || S.deals.some(d => d.owner === owner && d.user === co && d.until > S.tick); }
export function edgeOk(S, e, p) {
  if (e.grade > p.grade) return false; if (p.pw === 'E' && !e.elec) return false;
  return p.anyOwner || canUse(S, p.co, e.owner);
}
export function profile(S, t, anyOwner) { const m = TRAINS[t.model]; return { co: t.co, pw: m.pw, v: m.v, grade: maxGrade(t), len: trainLenM(t), fr: m.fr, anyOwner: !!anyOwner }; }
export function edgeMin(S, e, v) { const c = e.lanes > 1 ? 1 : 1.04; const g = geo(e); let sp = 0, t = 0; for (const [a, b, k] of e.spans) { const vv = Math.min(v, e.hs ? 999 : k === 't' ? INFRA.vTunnel : INFRA.vBridge, edgeV(e)); sp += b - a; t += (b - a) / vv * 60; } return (t + Math.max(0, g.L - sp) / Math.min(v, edgeV(e) * condF(e)) * 60) * c; }
const pathC = new WeakMap();
// Path between two station nodes. Returns {steps:[{e,d,to,toEnd}], km, min, rev, grade, tol} or null.
export function findPath(S, from, to, p, fromEnd = -1) {
  let c = pathC.get(S); if (!c || c.rev !== S.rev || c.dl !== S.deals.length || c.day !== Math.floor(S.tick / 1440)) { c = { rev: S.rev, dl: S.deals.length, day: Math.floor(S.tick / 1440), m: new Map() }; pathC.set(S, c); }
  const key = from + '>' + to + '|' + p.co + p.pw + p.v + '|' + p.grade + '|' + p.len + (p.fr ? 'f' : 'p') + (p.anyOwner ? '*' : '') + fromEnd;
  if (c.m.has(key)) return c.m.get(key);
  const A = adjacency(S), dist = {}, prev = {}, h = new Heap(); let res = null;
  if (S.nodes[from] && S.nodes[to] && from !== to) {
    // state: node + '|' + entry end (the end we arrived at)
    const push = (k, d, pv) => { if (dist[k] === undefined || d < dist[k] - 1e-9) { dist[k] = d; prev[k] = pv; h.push(d, k); } };
    for (const l of A[from]) { const e = S.edges[l.e]; if (!edgeOk(S, e, p)) continue; push(l.to + '|' + l.toEnd + '|' + l.e, edgeMin(S, e, p.v) + (fromEnd >= 0 && l.end === fromEnd ? 0.01 : 0), { l, k: null }); }
    const done = new Set();
    while (h.size) {
      const k = h.pop(), d = h.topKey; if (done.has(k)) continue; done.add(k);
      const [nid, end, via] = k.split('|'); if (nid === to) { res = k; break; }
      const n = S.nodes[nid]; let base = 0;
      if (n.t === 'st') { if (!canUse(S, p.co, n.owner) && !p.anyOwner) continue; if (p.len > n.m) continue; base = 2; }
      else if (n.t === 'sd') { if (p.len > n.m) continue; base = 0.6; }
      for (const l of A[nid]) {
        if (l.e === via && n.t !== 'st') continue; const e = S.edges[l.e]; if (!edgeOk(S, e, p)) continue;
        let extra = base; if (n.t === 'st' && l.end === +end) extra += 6; if (n.t === 'sd' && l.end === +end) continue;
        push(l.to + '|' + l.toEnd + '|' + l.e, d + edgeMin(S, e, p.v) + extra, { l, k });
      }
    }
  }
  let out = null;
  if (res) {
    const steps = []; let k = res, km = 0, grade = 0, tol = 0, own = null;
    while (k) { const { l, k: pk } = prev[k]; steps.push({ e: l.e, d: l.d, to: l.to, toEnd: l.toEnd, end: l.end }); const e = S.edges[l.e]; km += geo(e).L; const mid = S.nodes[l.to]; if (k !== res && mid.t === 'sd') km += geo(mid).L; grade = Math.max(grade, e.grade); if (e.owner !== p.co) { tol += geo(e).L; own = e.owner; } k = pk; }
    steps.reverse(); out = { steps, km, min: dist[res] + 3, rev: S.rev, grade, tol, own };
  }
  c.m.set(key, out); return out;
}
export function edgeElevProfile(S, o) { // smoothed track elevation at dense geometry points (bridges/tunnels interpolated)
  const g = geo(o); if (g.Z && g.zs === S.seed) return g.Z;
  const T = terrain(S.seed), z = g.X.map((x, i) => elevAt(T, x, g.Y[i])), fix = new Uint8Array(g.n), lift = new Float32Array(g.n);
  for (const [a, b, k] of o.spans || []) { let i0 = 0, i1 = g.n - 1; while (i0 < g.n - 1 && g.C[i0 + 1] < a) i0++; while (i1 > 0 && g.C[i1 - 1] > b) i1--; for (let i = i0; i <= i1; i++) { const t = (i - i0) / Math.max(1, i1 - i0); z[i] = z[i0] + (z[i1] - z[i0]) * t ; lift[i] = k === 'x' ? Math.sin(t * Math.PI) * 50 : k === 'b' ? 8 : 0; fix[i] = 1; } }
  const G = z.slice(); for (let it = 0; it < 10; it++) { const q = G.slice(); for (let i = 1; i < g.n - 1; i++) G[i] = (q[i - 1] + 2 * q[i] + q[i + 1]) / 4; } g.G = G; // engineered formation used for grades
  for (let i = 0; i < g.n; i++) z[i] += lift[i];
  for (let it = 0; it < 4; it++) { const q = z.slice(); for (let i = 1; i < g.n - 1; i++) if (!fix[i]) z[i] = (q[i - 1] + 2 * q[i] + q[i + 1]) / 4; }
  g.Z = z; g.zs = S.seed; return z;
}
export function worldBox() { return WORLD_W; }
