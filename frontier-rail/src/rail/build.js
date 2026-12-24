// Track surveying (A*), previews and infrastructure commands. A preview never mutates state.
import { WORLD_W as W, WORLD_H as H, INFRA, STATIONS, DEPOTS, VIS, siteById, CITIES, FACILITIES, CORRIDORS, maxStationLevel, cityById, ST_FAM } from '../data/registries.js';
import { terrain, T, TMUL, elevAt, typeAt, regionAt, SITES } from '../world/terrain.js';
import { geo, at, cutPts, adjacency, edgeElevProfile, visLen } from './graph.js';
import { Heap, hyp, clamp, hashInt } from '../core/util.js';
import { postR as post, canPay, infraMul } from '../business/ledger.js';

const DX = [1, 1, 0, -1, -1, -1, 0, 1], DY = [0, 1, 1, 1, 0, -1, -1, -1];
export const LEAD = 4.5; // tiles from station centre reserved for later platform extension
export const SLOT_OFF = [2.5, -2.5, 4.5, -4.5];
const fail = (err, x) => ({ ok: false, err, ...x });
const nid = (S, p) => p + S.nid++;

const axC = new Map();
export function siteAxis(S, id) { // 0: along x, 1: along y; the axis with the freer leads wins
  const k = S.seed + id; if (axC.has(k)) return axC.get(k); const s = siteById[id], t = terrain(S.seed), sc = [0, 0];
  for (const ax of [0, 1]) for (const off of SLOT_OFF) for (let q = -10; q <= 10; q++) { const x = s.x + (ax ? off : q), y = s.y + (ax ? q : off), ty = typeAt(t, x, y); if (ty === T.SEA) sc[ax] += 4; else if (ty === T.RIVER) sc[ax] += 1.5; else if (ty === T.MOUNT) sc[ax] += 1.2; if (x < 2 || y < 2 || x > W - 2 || y > H - 2) sc[ax] += 5; for (const o of SITES) if (o !== s && hyp(o.x - x, o.y - y) < 5) sc[ax] += 1; }
  const r = Math.abs(sc[0] - sc[1]) < 2 ? hashInt(id.charCodeAt(2), id.charCodeAt(3), 5) & 1 : sc[0] <= sc[1] ? 0 : 1; axC.set(k, r); return r;
}
export function slotPos(S, site, slot) { const s = siteById[site], ax = siteAxis(S, site), o = SLOT_OFF[slot]; return ax ? { x: s.x + o, y: s.y, ax } : { x: s.x, y: s.y + o, ax }; }
export function slotUsed(S, site) { const u = {}; for (const id in S.nodes) { const n = S.nodes[id]; if (n.t === 'st' && n.site === site) u[n.slot] = n; } return u; }
export function freeSlot(S, site, co) { const u = slotUsed(S, site); let own = 0; for (const k in u) if (u[k].owner === co) own++; if (own >= (siteById[site].role ? 3 : 2)) return -1; const lim = siteById[site].role ? 4 : 3; for (let i = 0; i < lim; i++) if (!u[i] && slotClear(S, site, i)) return i; return -1; }
export function slotClear(S, site, slot) { const p = slotPos(S, site, slot), tm = trackMap(S); for (let q = -LEAD; q <= LEAD; q += 0.5) { const x = p.ax ? p.x : p.x + q, y = p.ax ? p.y + q : p.y; if (tm[(y | 0) * W + (x | 0)] & 1) return false; } return true; }
export function stationPts(x, y, ax, m) { const h = m * VIS / 2 * 100; return ax ? [x * 100, Math.round(y * 100 - h), x * 100, Math.round(y * 100 + h)] : [Math.round(x * 100 - h), y * 100, Math.round(x * 100 + h), y * 100]; }
export function linksOf(x, y) { // service area, 4 km from the platform edge
  const c = CITIES.filter(c => hyp(c.x - x, c.y - y) < 4.76).map(c => c.id), f = FACILITIES.filter(c => hyp(c.x - x, c.y - y) < 4.76).map(c => c.id); return { cities: c, facs: f };
}
export function stationCost(S, co, fam, lvl) { return Math.round(STATIONS[fam][lvl].cost * infraMul(S, co) * (S.cos[co].res.I2 ? 0.95 : 1)); }
export function makeTracks(fam, lvl) { const d = STATIONS[fam][lvl], out = []; for (let i = 0; i < d.p; i++) out.push({ k: 'P', t: 0 }); for (let i = 0; i < d.f; i++) out.push({ k: 'F', t: 0 }); out.push({ k: 'H', t: 0 }); return out; }

export function buildStation(S, co, { site, fam, lvl = 1, slot }, free) {
  const c = S.cos[co], s = siteById[site]; if (!s) return fail('site'); if (!S.open.includes(s.region)) return fail('regionLocked');
  if (!s.role && fam === 'P') return fail('famFac'); if (lvl > maxStationLevel(c.lic) && !free) return fail('license');
  if (slot === undefined || slot === null) slot = freeSlot(S, site, co); const u = slotUsed(S, site); if (slot < 0 || u[slot]) return fail('slotFull');
  const p = slotPos(S, site, slot), cost = stationCost(S, co, fam, lvl);
  if (!slotClear(S, site, slot)) return fail('trackInWay');
  if (!free && !canPay(S, co, cost)) return fail('cash', { cost });
  const def = STATIONS[fam][lvl], id = nid(S, 'n'), same = Object.values(S.nodes).filter(n => n.t === 'st' && n.site === site && n.owner === co).length;
  const cx = p.x, cy = p.y, L = linksOf(cx, cy);
  S.nodes[id] = { id, t: 'st', x: cx, y: cy, ax: p.ax, pts: stationPts(cx, cy, p.ax, def.m), owner: co, site, slot, fam, lvl, m: def.m, tr: makeTracks(fam, lvl), thr: [-9, -9], ...L, capex: cost, built: S.tick, num: same + 1, wait: 0, over: 0, stock: 0, loadT: 0, st: { arr: 0, dep: 0, un: 0 } };
  if (!free) post(S, co, 'capex', -cost, 'st:' + id, { station: id }); S.rev++; S.svcRev++;
  return { ok: true, id, cost };
}
export function upgradeStationCost(S, co, n) { if (n.lvl >= 4) return null; const a = STATIONS[n.fam][n.lvl].cost, b = STATIONS[n.fam][n.lvl + 1].cost; return Math.round((b - a) * 1.1 * infraMul(S, co) * (S.cos[co].res.I2 ? 0.95 : 1)); }

// ---- occupancy map: bit0 track, bit1 station body/lead
const tmC = new WeakMap();
export function trackMap(S) {
  let c = tmC.get(S); if (c && c.rev === S.rev) return c.m; const m = new Uint8Array(W * H), own = {};
  for (const id in S.edges) { const g = geo(S.edges[id]); for (let i = 0; i < g.n; i++) m[(g.Y[i] | 0) * W + (g.X[i] | 0)] |= 1; }
  for (const id in S.nodes) { const n = S.nodes[id]; if (n.t === 'st') { for (let q = -LEAD; q <= LEAD; q += 0.5) for (const o of [-0.7, 0, 0.7]) { const x = n.ax ? n.x + o : n.x + q, y = n.ax ? n.y + q : n.y + o; if (x >= 0 && y >= 0 && x < W && y < H) m[(y | 0) * W + (x | 0)] |= 2; } } else if (n.pts) { const g = geo(n); for (let i = 0; i < g.n; i++) m[(g.Y[i] | 0) * W + (g.X[i] | 0)] |= 3; } }
  tmC.set(S, { rev: S.rev, m, own }); return m;
}
export function resolveAnchor(S, co, a) { // -> {n, starts:[{x,y,h,lead:[..],end}]}
  if (a.n) {
    const n = S.nodes[a.n]; if (!n) return null; if (n.owner && n.owner !== co) return null;
    if (n.t === 'st') return { n: a.n, starts: [0, 1].filter(e => a.end === undefined || a.end === e).map(e => { const sg = e ? 1 : -1, h = n.ax ? (e ? 2 : 6) : e ? 0 : 4, g = geo(n), L = g.L / 2; return { x: n.ax ? n.x : n.x + sg * LEAD, y: n.ax ? n.y + sg * LEAD : n.y, h, lead: n.ax ? [n.x, n.y + sg * L] : [n.x + sg * L, n.y], end: e }; }) };
    if (n.t === 'bd') return { n: a.n, starts: [{ x: clamp(n.x, 0.5, W - 0.5) + DX[n.h] * 0.5, y: clamp(n.y, 0.5, H - 0.5) + DY[n.h] * 0.5, h: n.h, lead: [n.x, n.y], end: 0 }] };
    if (n.t === 'jn') { const used = adjacency(S)[a.n].map(l => { const g = geo(S.edges[l.e]), p = at(g, l.d ? g.L - 1 : 1); return Math.atan2(p.y - n.y, p.x - n.x); }); return { n: a.n, starts: jStarts(n.x, n.y, used) }; }
    return null;
  }
  const e = S.edges[a.e]; if (!e || e.owner !== co) return null; const g = geo(e); if (a.s < 2 || a.s > g.L - 2) return { bad: 'nearEnd' };
  for (const [s0, s1] of e.spans) if (a.s > s0 - 0.6 && a.s < s1 + 0.6) return { bad: 'onSpan' };
  const p = at(g, a.s), th = Math.atan2(p.ty, p.tx); return { e: a.e, s: a.s, x: p.x, y: p.y, starts: jStarts(p.x, p.y, [th, th + Math.PI]) };
}
function leadFree(S, n, sg) { const t = terrain(S.seed), tm = trackMap(S); for (const q of [LEAD + 1, LEAD + 2, LEAD + 3]) { const x = n.ax ? n.x : n.x + sg * q, y = n.ax ? n.y + sg * q : n.y; if (x < 1 || y < 1 || x > W - 1 || y > H - 1) return false; const i = (y | 0) * W + (x | 0); if (t.type[i] === T.SEA || t.type[i] === T.RIVER || t.obst[i] || tm[i] & 2) return false; } return true; }
function jStarts(x, y, used) { const out = []; for (let h = 0; h < 8; h++) { const a = Math.atan2(DY[h], DX[h]); let m = 9; for (const u of used) { let d = Math.abs(a - u) % (2 * Math.PI); if (d > Math.PI) d = 2 * Math.PI - d; m = Math.min(m, d); } if (m > 0.5) out.push({ x: Math.floor(x) + 0.5, y: Math.floor(y) + 0.5, h, lead: [x, y], end: 0, pen: m > 1.2 ? 1.2 : 0 }); } return out; }

const MODES = { cheap: { k: 1, sl: 0.6, tun: 1 }, short: { k: 0.12, sl: 0.25, tun: 0.35 }, balanced: { k: 0.55, sl: 1.6, tun: 0.7 } };
function survey(S, starts, goals, mode, lic, tm, zn) {
  const t = terrain(S.seed), M = MODES[mode], best = new Map(), prev = new Map(), h = new Heap();
  const G = goals.map(g => ({ X: Math.floor(g.x), Y: Math.floor(g.y), h: (g.h + 4) % 8, g })); const heur = (x, y) => { let m = 1e9; for (const g of G) { const dx = Math.abs(g.X - x), dy = Math.abs(g.Y - y); m = Math.min(m, Math.max(dx, dy) + 0.414 * Math.min(dx, dy)); } return m * 0.985; };
  const key = (x, y, d) => (y * W + x) * 8 + d; const E = (x, y) => elevAt(t, x + 0.5, y + 0.5);
  starts.forEach((s, i) => { const x = Math.floor(s.x), y = Math.floor(s.y), k = key(x, y, s.h), c = s.pen || 0; if (!best.has(k) || best.get(k) > c) { best.set(k, c); prev.set(k, -1 - i); h.push(c + heur(x, y), k); } });
  const gset = new Map(G.map(g => [g.Y * W + g.X, g])); const done = new Set(); let it = 0;
  while (h.size) {
    const k = h.pop(); if (done.has(k)) continue; done.add(k); if (++it > 160000) break;
    const d = k & 7, q = k >> 3, x = q % W, y = (q / W) | 0, c = best.get(k);
    const gs = goals.length > 1 ? G.find(g => g.X === x && g.Y === y && (g.g.any || turn(g.h, d) <= 1)) : (gset.has(q) && (gset.get(q).g.any || turn(gset.get(q).h, d) <= 1) ? gset.get(q) : null);
    if (gs && prev.get(k) >= 0) { const path = []; let z = k; while (z >= 0) { path.push(z); z = prev.get(z); } return { path: path.reverse().map(z => [((z >> 3) % W) + 0.5, (((z >> 3) / W) | 0) + 0.5]), start: starts[-1 - z], goal: gs.g, dir: d, cost: c }; }
    const e0 = E(x, y);
    for (let td = -1; td <= 1; td++) {
      const nd = (d + td + 8) & 7, nx = x + DX[nd], ny = y + DY[nd]; if (nx < 1 || ny < 1 || nx >= W - 1 || ny >= H - 1) continue;
      const ni = ny * W + nx, ty = t.type[ni], isG = gset.has(ni); if (ty === T.SEA) continue; if (!isG && (t.obst[ni] || tm[ni] & 2)) continue;
      const len = nd & 1 ? 1.414 : 1, sl = Math.abs(E(nx, ny) - e0) / len; let u = TMUL[ty] - 1, st = 0, st0 = 0;
      if (ty === T.RIVER) u = 1.5; if (tm[ni] & 1 && !isG) u += 2.2; const zi = t.zone[ni]; if (zi && !zn.includes(zi)) st0 = 3; else st0 = 0;
      if (ty !== T.RIVER) { st = sl > 60 ? 99 : sl > 25 ? 4 * M.sl + (sl - 25) * 0.12 : sl > 13 ? 0.5 * M.sl : 0; if (lic >= 3 && sl > 22) st = Math.min(st, 2 * M.tun); if (st >= 99) continue; }
      const nc = c + len * (1 + u * M.k + st0) + st * len + (td ? 0.18 : 0), nk = key(nx, ny, nd); const b = best.get(nk);
      if (b === undefined || nc < b - 1e-9) { best.set(nk, nc); prev.set(nk, k); h.push(nc + heur(nx, ny), nk); }
    }
  }
  return null;
}
const turn = (a, b) => { const d = Math.abs(a - b) % 8; return d > 4 ? 8 - d : d; };
function dp(P, a, b, tol, keep) { let m = 0, k = -1; const [ax, ay] = P[a], [bx, by] = P[b], L = hyp(bx - ax, by - ay) || 1; for (let i = a + 1; i < b; i++) { const d = Math.abs((bx - ax) * (P[i][1] - ay) - (by - ay) * (P[i][0] - ax)) / L; if (d > m) { m = d; k = i; } } if (m > tol) { dp(P, a, k, tol, keep); keep.add(k); dp(P, k, b, tol, keep); } }
function shape(P, tol) { // simplify + fillet corners into large-radius curves
  const keep = new Set([0, 1, P.length - 2, P.length - 1]); if (P.length > 4) dp(P, 1, P.length - 2, tol, keep);
  const V = [...keep].sort((a, b) => a - b).map(i => P[i]).filter((p, i, a) => !i || hyp(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 0.01), out = [V[0]];
  for (let i = 1; i < V.length - 1; i++) {
    const a = V[i - 1], v = V[i], b = V[i + 1], la = hyp(v[0] - a[0], v[1] - a[1]), lb = hyp(b[0] - v[0], b[1] - v[1]), ca = (v[0] - a[0]) / la * (b[0] - v[0]) / lb + (v[1] - a[1]) / la * (b[1] - v[1]) / lb;
    if (ca > 0.9995) { continue; } const end = (l, f) => (f ? Math.max(0.6, Math.min(l * 0.95, 2.5)) : l * 0.5), t = Math.min(end(la, i === 1), end(lb, i === V.length - 2), 7);
    const p0 = [v[0] - (v[0] - a[0]) / la * t, v[1] - (v[1] - a[1]) / la * t], p1 = [v[0] + (b[0] - v[0]) / lb * t, v[1] + (b[1] - v[1]) / lb * t], n = Math.max(3, Math.ceil(t * 2.2));
    const th = Math.acos(clamp(ca, -1, 1)), R = t / Math.tan(th / 2), cr = (v[0] - a[0]) * (b[1] - v[1]) - (v[1] - a[1]) * (b[0] - v[0]) > 0 ? 1 : -1, ux = (v[0] - a[0]) / la, uy = (v[1] - a[1]) / la, ox = p0[0] - uy * R * cr, oy = p0[1] + ux * R * cr, a0 = Math.atan2(p0[1] - oy, p0[0] - ox);
    for (let j = 0; j <= n; j++) out.push([ox + R * Math.cos(a0 + cr * th * j / n), oy + R * Math.sin(a0 + cr * th * j / n)]);
  }
  out.push(V[V.length - 1]); return out;
}
const segX = (a, b, c, d) => { const r = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]); if (Math.abs(r) < 1e-9) return -1; const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / r, u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / r; return t > 0 && t < 1 && u > 0 && u < 1 ? t : -1; };
export function analyse(S, co, pts, lic) { // spans, grade, cost of a finished polyline
  const t = terrain(S.seed), o = { pts, spans: [] }, g = geo(o), tag = new Array(g.n).fill(0); let terr = 0, blocked = 0;
  for (let i = 0; i < g.n; i++) { const x = g.X[i], y = g.Y[i], ty = typeAt(t, x, y); if (ty === T.SEA) blocked++; if (ty === T.RIVER || ty === T.SEA) tag[i] = 'b'; }
  for (let i = 1; i < g.n; i++) { const d = g.C[i] - g.C[i - 1], ty = typeAt(t, (g.X[i] + g.X[i - 1]) / 2, (g.Y[i] + g.Y[i - 1]) / 2); terr += d * TMUL[ty]; }
  // steep ground -> tunnel (L3+)
  const z = g.X.map((x, i) => elevAt(t, x, g.Y[i]));
  for (let i = 2; i < g.n - 2; i++) if (!tag[i]) { const d = g.C[i + 2] - g.C[i - 2], s = Math.abs(z[i + 2] - z[i - 2]) / d; if (s > 24 && lic >= 3) { tag[i] = 't'; } }
  for (let i = 1; i < g.n; i++) if (tag[i] === 't') { let j = i; while (j < g.n && tag[j] === 't') j++; let k = j; while (k < g.n && k < j + 7 && tag[k] !== 't') k++; if (k < g.n && tag[k] === 't' && !tag.slice(j, k).includes('b')) for (let q = j; q < k; q++) tag[q] = 't'; }
  const raw = []; for (let i = 0; i < g.n; i++) if (tag[i]) { let j = i; while (j + 1 < g.n && tag[j + 1] === tag[i]) j++; const pad = tag[i] === 't' ? 0.5 : 0.35; raw.push([Math.max(0.05, g.C[i] - pad), Math.min(g.L - 0.05, g.C[j] + pad), tag[i]]); i = j; }
  // grade-separated crossings of existing track
  const P = []; for (let i = 0; i < g.n; i++) P.push([g.X[i], g.Y[i]]); let cross = 0;
  for (const id in S.edges) { const q = geo(S.edges[id]); for (let i = 0; i < g.n - 1; i++) for (let j = 0; j < q.n - 1; j++) { if (Math.abs(q.X[j] - P[i][0]) > 1.2 || Math.abs(q.Y[j] - P[i][1]) > 1.2) continue; const u = segX(P[i], P[i + 1], [q.X[j], q.Y[j]], [q.X[j + 1], q.Y[j + 1]]); if (u >= 0) { const s = g.C[i] + u * (g.C[i + 1] - g.C[i]); if (s > 1.4 && s < g.L - 1.4) { cross++; raw.push([s - 0.7, s + 0.7, 'x']); } } } }
  raw.sort((a, b) => a[0] - b[0]); const sp = []; for (const r of raw) { const l = sp[sp.length - 1]; if (l && r[0] < l[1] + 0.1) { l[1] = Math.max(l[1], r[1]); if (r[2] === 'x' && l[2] !== 't') l[2] = 'x'; } else sp.push(r.slice()); }
  o.spans = sp.map(([a, b, k]) => [Math.round(a * 100) / 100, Math.round(b * 100) / 100, k]);
  edgeElevProfile(S, o); const Z = g.G; let gr = 0; for (let i = 0; i < g.n; i++) { let j = i; while (j < g.n - 1 && g.C[j] - g.C[i] < 2) j++; const d = g.C[j] - g.C[i]; if (d > 1) gr = Math.max(gr, Math.abs(Z[j] - Z[i]) / d); }
  let br = 0, tn = 0; for (const [a, b, k] of o.spans) if (k === 't') tn += b - a; else br += b - a;
  let minR = 99; for (let i = 2; i < g.n - 2; i++) { const a1 = Math.atan2(g.Y[i] - g.Y[i - 2], g.X[i] - g.X[i - 2]), a2 = Math.atan2(g.Y[i + 2] - g.Y[i], g.X[i + 2] - g.X[i]); let d = Math.abs(a2 - a1); if (d > Math.PI) d = 2 * Math.PI - d; if (d > 0.02) minR = Math.min(minR, (g.C[i + 2] - g.C[i - 2]) / 2 / d); }
  return { pts, spans: o.spans, grade: Math.round(gr * 10) / 10, L: g.L, br, tn, terr, blocked, minR: Math.round(minR * 10) / 10, cross };
}
export function trackCost(S, co, a, opt = {}) {
  const m = infraMul(S, co), c = S.cos[co], i1 = c.res.I1 ? 0.97 : 1, i4 = c.res.I4 ? 0.94 : 1, R = v => Math.round(v * m);
  const parts = { track: R(INFRA.track * a.L * i1), terrain: R(INFRA.track * (a.terr - a.L) * i1), bridge: R(INFRA.bridge * a.br * i4), tunnel: R(INFRA.tunnel * a.tn * i4), ends: R(INFRA.junction * 2), dbl: opt.lanes > 1 || opt.hs ? R(INFRA.dbl * a.L) : 0, hs: opt.hs ? R(INFRA.hs * a.L) : 0, elec: opt.elec ? R(INFRA.elec * a.L) : 0 };
  return { parts, cost: Object.values(parts).reduce((x, y) => x + y, 0) };
}
export function previewTrack(S, co, { a, b, wps = [], lanes = 1, elec = false, hs = false, modes }) {
  const A = resolveAnchor(S, co, a), B = resolveAnchor(S, co, b), lic = S.cos[co].lic; if (!A || !B) return fail('anchor'); if (A.bad || B.bad) return fail(A.bad || B.bad);
  if ((A.n && A.n === B.n) || (A.e && A.e === B.e)) return fail('sameAnchor'); if ((lanes > 1 || elec) && lic < 2) return fail('license'); if (hs && lic < 5) return fail('license');
  const tm = trackMap(S), opts = [], zn = [A, B].map(q => q.n && S.nodes[q.n].site ? SITES.indexOf(siteById[S.nodes[q.n].site]) + 1 : -1); const goals = B.starts.map(s => ({ ...s, any: !B.n || S.nodes[B.n].t === 'jn' }));
  for (const mode of modes || ['balanced', 'cheap', 'short']) {
    let cur = A.starts, path = [], first = null, last = null, bad = false;
    const legs = [...wps.map(w => [{ x: Math.floor(w.x) + 0.5, y: Math.floor(w.y) + 0.5, h: 0, any: true }]), goals];
    for (const g of legs) { const r = survey(S, cur, g, mode, lic, tm, zn); if (!r) { bad = true; break; } if (!first) first = r.start; path.push(...(path.length ? r.path.slice(1) : r.path)); last = r.goal; cur = [{ x: r.path[r.path.length - 1][0], y: r.path[r.path.length - 1][1], h: r.dir }]; }
    if (bad) continue;
    const full = [first.lead, ...path, last.lead]; let best = null;
    if (A.starts.length > 2) full.splice(1, 1); if (B.starts.length > 2) full.splice(full.length - 2, 1);
    for (const tol of [1.9, 0.95, 0.6, 0.35, 0.05]) { const pts = shape(full, tol).flatMap(p => [Math.round(p[0] * 100), Math.round(p[1] * 100)]), r = analyse(S, co, pts, lic), t = terrain(S.seed); if (r.blocked) continue; const g = geo({ pts }); let hit = false; for (let i = 0; i < g.n; i++) if (t.obst[(g.Y[i] | 0) * W + (g.X[i] | 0)]) hit = true; if (hit) continue; if (!best || r.grade < best.grade) best = r; if (r.grade <= 24) break; }
    if (!best) continue; if (best.grade > 45) continue;
    const { parts, cost } = trackCost(S, co, best, { lanes, elec, hs }); const sig = best.pts.join(); if (opts.some(o => o.sig === sig)) continue;
    if (hs && (best.minR < 3.9 || best.grade > 15)) { opts.push({ mode, sig, ...best, parts, cost, ae: first.end, be: last.end, bad: best.minR < 3.9 ? 'hsRadius' : 'hsGrade' }); continue; }
    opts.push({ mode, sig, ...best, parts, cost, ae: first.end, be: last.end });
  }
  if (!opts.length) return fail('noPath'); return { ok: true, opts, A, B, rev: S.rev };
}
export function addEdge(S, co, a, ae, b, be, r, o) {
  const id = nid(S, 'e'), g = geo({ pts: r.pts }), m = at(g, g.L / 2);
  S.edges[id] = { id, a, ae, b, be, pts: r.pts, spans: r.spans, grade: r.grade, minR: r.minR, terr: r.terr, br: r.br, tn: r.tn, lanes: o.lanes || 1, hs: !!o.hs, elec: !!o.elec, owner: co, reg: regionAt(m.x, m.y), cond: 100, capex: o.capex || 0, occ: [], cl: 0, wait: [0, 0], cor: o.cor || null, built: S.tick };
  return id;
}
// Split an empty edge at arc s (or around a siding window) keeping geometry identical.
function splitEdge(S, id, s0, s1, node) {
  const e = S.edges[id], g = geo(e), f = [s0 / g.L, 1 - s1 / g.L], mk = (a, b, na, nae, nb, nbe, k) => { const r = analyse(S, e.owner, cutPts(e, a, b), 9); const sp = e.spans.filter(q => q[1] > a && q[0] < b).map(([x, y, t]) => [Math.max(0.05, Math.round((x - a) * 100) / 100), Math.min(Math.round((b - a) * 100) / 100 - 0.05, Math.round((y - a) * 100) / 100), t]); let br = 0, tn = 0; for (const [x, y, t] of sp) if (t === 't') tn += y - x; else br += y - x; const nid2 = addEdge(S, e.owner, na, nae, nb, nbe, { pts: r.pts, spans: sp, grade: Math.min(e.grade, Math.max(r.grade, 1)), minR: Math.max(e.minR, r.minR), terr: r.terr, br, tn }, { lanes: e.lanes, hs: e.hs, elec: e.elec, capex: Math.round(e.capex * k), cor: e.cor }); S.edges[nid2].cond = e.cond; S.edges[nid2].built = e.built; };
  mk(0, s0, e.a, e.ae, node, 0, f[0]); mk(s1, g.L, node, S.nodes[node].t === 'sd' ? 1 : 0, e.b, e.be, f[1]); delete S.edges[id];
}
export const edgeBusy = e => e.occ.length > 0;
// ---- Jobs: works on live track wait until reserved trains have drained; no new train may enter meanwhile.
export function queueJob(S, co, job, edges, cost, nodes = []) {
  job.id = nid(S, 'j'); job.co = co; job.edges = edges; job.nodes = nodes; job.cost = cost; job.t0 = S.tick; for (const e of edges) S.edges[e].cl = job.id; for (const n of nodes) S.nodes[n].cl = job.id;
  S.jobs.push(job); if (cost) post(S, co, 'capex', -cost, 'job:' + job.id, {}); runJobs(S); return { ok: true, job: job.id, done: !S.jobs.includes(job), cost, id: job.res };
}
export function runJobs(S) {
  for (const j of S.jobs.slice()) {
    if (j.edges.some(e => !S.edges[e] || edgeBusy(S.edges[e])) && j.edges.every(e => S.edges[e])) continue;
    if (j.nodes.some(n => S.nodes[n].tr.some(k => { const t = k.t && S.trains[k.t]; return t && !(t.segs.length === 1 && t.segs[0].id === n); }))) continue; // standing trains may stay, moving ones finish first
    for (const e of j.edges) if (S.edges[e]) S.edges[e].cl = 0; for (const n of j.nodes) S.nodes[n].cl = 0;
    S.jobs.splice(S.jobs.indexOf(j), 1); JOB[j.k](S, j); S.rev++; S.svcRev++; if (j.t0 !== S.tick) S.news.push({ t: S.tick, k: 'jobDone', co: j.co, a: { job: j.k } });
  }
}
export function cancelJob(S, co, id) { const j = S.jobs.find(j => j.id === id && j.co === co); if (!j) return fail('job'); for (const e of j.edges) if (S.edges[e]) S.edges[e].cl = 0; for (const n of j.nodes) S.nodes[n].cl = 0; S.jobs.splice(S.jobs.indexOf(j), 1); if (j.cost) post(S, co, 'capex', j.cost, 'jobr:' + id, {}); return { ok: true }; }
const JOB = {
  track(S, j) { const o = j.o; const mk = (A, busyE) => { if (A.n) return A.n; const id = nid(S, 'n'); S.nodes[id] = { id, t: 'jn', x: Math.round(A.x * 100) / 100, y: Math.round(A.y * 100) / 100, owner: j.co, occ: [], capex: 0 }; splitEdge(S, busyE, A.s, A.s, id); return id; }; const a = mk(j.A, j.A.e), b = mk(j.B, j.B.e); j.res = addEdge(S, j.co, a, o.ae, b, o.be, o, { ...j.opt, capex: j.cost }); },
  siding(S, j) { const e = S.edges[j.e], g = geo(e), id = nid(S, 'n'), L = (j.long ? INFRA.sidingLM : INFRA.sidingM) * VIS, s0 = j.s - L / 2, s1 = j.s + L / 2, m = at(g, j.s); S.nodes[id] = { id, t: 'sd', x: m.x, y: m.y, pts: cutPts(e, s0, s1), m: j.long ? INFRA.sidingLM : INFRA.sidingM, long: j.long, owner: j.co, tr: [{ k: 'S', t: 0 }, { k: 'S', t: 0 }], thr: [-9, -9], capex: j.cost, pass: 0 }; splitEdge(S, j.e, s0, s1, id); j.res = id; },
  edge(S, j) { for (const q of j.edges) { const e = S.edges[q]; if (j.up.lanes) e.lanes = 2; if (j.up.hs) e.hs = true; if (j.up.elec) e.elec = true; e.capex += Math.round(j.cost / j.edges.length); } },
  station(S, j) {
    const n = S.nodes[j.n], d = STATIONS[n.fam][n.lvl + 1], old = geo(n).L, was = n.tr; n.lvl++; n.m = d.m; n.pts = stationPts(n.x, n.y, n.ax, d.m); n.tr = makeTracks(n.fam, n.lvl); n.capex += j.cost;
    const nth = {}; for (const k of was) { const i = nth[k.k] = (nth[k.k] === undefined ? -1 : nth[k.k]) + 1, b = n.tr.findIndex((q, z) => q.k === k.k && n.tr.slice(0, z).filter(y => y.k === k.k).length === i); if (!k.t) continue; const t = S.trains[k.t], g = t.segs[0]; n.tr[b].t = k.t; g.b = b; g.o0 = 0; g.len = geo(n).L; t.odo = Math.round((g.len + visLen(t)) / 2 * 1e5) / 1e5; t.plan = null; } // standing trains keep their platform
    const ext = (geo(n).L - old) / 2;
    for (const id in S.edges) { const e = S.edges[id]; for (const side of [0, 1]) if ((side ? e.b : e.a) === j.n) { const L = geo(e).L, sh = side ? 0 : ext; e.pts = cutPts(e, side ? 0 : ext, side ? L - ext : L); e.spans = e.spans.map(([a, b, k]) => [Math.round((a - sh) * 100) / 100, Math.round((b - sh) * 100) / 100, k]); } }
  },
  sell(S, j) { let back = 0; for (const q of j.edges) { const e = S.edges[q]; back += Math.round(e.capex * 0.25); delete S.edges[q]; } post(S, j.co, 'sale', back, 'job:' + j.id + ':s', {}); cleanNodes(S); },
};
function cleanNodes(S) { S.rev++; const A = adjacency(S); for (const id in S.nodes) { const n = S.nodes[id]; if ((n.t === 'jn' || n.t === 'bd') && !A[id].length) delete S.nodes[id]; if (n.t === 'sd' && !A[id].length) delete S.nodes[id]; } S.rev++; }
export function buildTrack(S, co, o, free) {
  const p = previewTrack(S, co, { ...o, modes: o.mode ? [o.mode] : undefined }); if (!p.ok) return p; const opt = p.opts[0]; if (opt.bad) return fail(opt.bad);
  if (o.cost !== undefined && o.cost !== opt.cost) return fail('stale'); if (!free && !canPay(S, co, opt.cost)) return fail('cash', { cost: opt.cost });
  const busy = [p.A.e, p.B.e].filter(Boolean); if (busy.some(e => S.edges[e].cl)) return fail('works');
  return queueJob(S, co, { k: 'track', A: p.A.n ? { n: p.A.n } : { e: p.A.e, s: p.A.s, x: p.A.x, y: p.A.y }, B: p.B.n ? { n: p.B.n } : { e: p.B.e, s: p.B.s, x: p.B.x, y: p.B.y }, o: { pts: opt.pts, spans: opt.spans, grade: opt.grade, minR: opt.minR, terr: opt.terr, br: opt.br, tn: opt.tn, ae: opt.ae, be: opt.be }, opt: { lanes: o.lanes || (o.hs ? 2 : 1), elec: o.elec, hs: o.hs } }, busy, free ? 0 : opt.cost);
}
export function sidingSpot(S, co, eid, s, long) { // validates and nudges a passing loop onto usable plain track
  const e = S.edges[eid]; if (!e || e.owner !== co) return fail('anchor'); if (S.cos[co].lic < 2) return fail('license'); if (e.lanes > 1) return fail('already');
  const g = geo(e), L = (long ? INFRA.sidingLM : INFRA.sidingM) * VIS, okAt = q => q - L / 2 > 1.5 && q + L / 2 < g.L - 1.5 && !e.spans.some(([a, b]) => b > q - L / 2 - 0.2 && a < q + L / 2 + 0.2);
  for (let d = 0; d < g.L; d += 0.25) for (const q of [s + d, s - d]) if (okAt(q)) return { ok: true, s: Math.round(q * 100) / 100, cost: Math.round((long ? INFRA.sidingL : INFRA.siding) * infraMul(S, co)), L }; return fail('sidingSpace');
}
export function buildSiding(S, co, { e, s, long }, free) { const p = sidingSpot(S, co, e, s, long); if (!p.ok) return p; if (S.edges[e].cl) return fail('works'); if (!free && !canPay(S, co, p.cost)) return fail('cash', { cost: p.cost }); return queueJob(S, co, { k: 'siding', e, s: p.s, long: !!long }, [e], free ? 0 : p.cost); }
export function upgradePreview(S, co, eids, up) {
  const m = infraMul(S, co), lic = S.cos[co].lic; if (up.hs ? lic < 5 : lic < 2) return fail('license'); const list = []; let cost = 0;
  for (const id of eids) { const e = S.edges[id]; if (!e || e.owner !== co) return fail('anchor'); const L = geo(e).L; let c = 0; if (up.lanes && e.lanes < 2) c += INFRA.dbl * L; if (up.hs && !e.hs) { if (e.lanes < 2 && !up.lanes) return fail('needDouble'); if (e.minR < 3.9) return fail('hsRadius'); if (e.grade > 15) return fail('hsGrade'); c += INFRA.hs * L; } if (up.elec && !e.elec) c += INFRA.elec * L; if (c) { list.push(id); cost += Math.round(c * m); } }
  if (!list.length) return fail('already'); return { ok: true, list, cost };
}
export function upgradeEdges(S, co, { edges, up, cost }, free) { const p = upgradePreview(S, co, edges, up); if (!p.ok) return p; if (cost !== undefined && cost !== p.cost) return fail('stale'); if (p.list.some(e => S.edges[e].cl)) return fail('works'); if (!free && !canPay(S, co, p.cost)) return fail('cash', { cost: p.cost }); return queueJob(S, co, { k: 'edge', up }, p.list, free ? 0 : p.cost); }
export function upgradeStation(S, co, { n: id }, free) {
  const n = S.nodes[id]; if (!n || n.owner !== co || n.t !== 'st') return fail('anchor'); if (n.cl) return fail('works'); if (n.lvl >= 4) return fail('already'); if (n.lvl + 1 > maxStationLevel(S.cos[co].lic)) return fail('license');
  const cost = upgradeStationCost(S, co, n); if (!free && !canPay(S, co, cost)) return fail('cash', { cost }); const es = adjacency(S)[id].map(l => l.e).filter((e, i, a) => a.indexOf(e) === i); if (es.some(e => S.edges[e].cl)) return fail('works');
  return queueJob(S, co, { k: 'station', n: id }, es, free ? 0 : cost, [id]);
}
export function sellEdges(S, co, { edges }) { for (const id of edges) { const e = S.edges[id]; if (!e || e.owner !== co) return fail('anchor'); if (edgeBusy(e)) return fail('inUse'); if (e.cl) return fail('works'); } return queueJob(S, co, { k: 'sell' }, edges.slice(), 0); }
export function sellStation(S, co, { n: id }) {
  const n = S.nodes[id]; if (!n || n.t !== 'st' || n.owner !== co) return fail('anchor'); if (adjacency(S)[id].length) return fail('hasTrack'); if (n.tr.some(t => t.t) || Object.values(S.trains).some(t => t.at === id)) return fail('inUse');
  if (Object.values(S.routes).some(r => r.stops.includes(id))) return fail('inRoute'); if (n.wait || n.stock) return fail('notEmpty');
  post(S, co, 'sale', Math.round(n.capex * 0.25), 'sst:' + id, {}); for (const d in S.depots) if (S.depots[d].n === id) delete S.depots[d]; delete S.nodes[id]; S.rev++; S.svcRev++; return { ok: true };
}
export function corridorCost(S, co) { return Math.round((12 * INFRA.track + 2 * INFRA.junction) * infraMul(S, co) * (S.cos[co].res.I1 ? 0.97 : 1)); }
export function buildCorridor(S, co, { id }, free) {
  const c = CORRIDORS.find(q => q.id === id); if (!c) return fail('anchor'); if (!S.open.includes(c.a) || !S.open.includes(c.b)) return fail('regionLocked');
  if (Object.values(S.edges).some(e => e.cor === id && e.owner === co)) return fail('already'); const cost = corridorCost(S, co); if (!free && !canPay(S, co, cost)) return fail('cash', { cost });
  const k = [0, 1.5, -1.5, 3, -3][Object.keys(S.cos).indexOf(co)], hz = c.ay === c.by, o = hz ? [0, k] : [k, 0]; // each company gets its own parallel alignment
  const mk = (x, y, h) => { const q = nid(S, 'n'); S.nodes[q] = { id: q, t: 'bd', x: x + o[0] + (hz ? 0 : 0.5), y: y + o[1] + (hz ? 0.5 : 0), h, owner: co, occ: [], capex: 0, cor: id }; return q; };
  const a = mk(c.ax, c.ay, hz ? 4 : 6), b = mk(c.bx, c.by, hz ? 0 : 2), A = S.nodes[a], B = S.nodes[b], pts = [A.x, A.y, B.x, B.y].map(v => Math.round(v * 100)), r = analyse(S, co, pts, 9); if (r.grade > 15) r.grade = 15;
  const e = addEdge(S, co, a, 0, b, 0, r, { capex: cost, cor: id }); if (!free) post(S, co, 'capex', -cost, 'cor:' + e, {}); S.rev++; S.svcRev++; return { ok: true, id: e, a, b, cost };
}
export function buildDepot(S, co, { n: id }, free) {
  const n = S.nodes[id]; if (!n || n.t !== 'st' || n.owner !== co) return fail('anchor'); const ex = Object.values(S.depots).find(d => d.n === id), lvl = ex ? ex.lvl + 1 : 1; if (lvl > 3) return fail('already'); const d = DEPOTS[lvl]; if (S.cos[co].lic < d.lic && !free) return fail('license');
  const cost = Math.round((d.cost - (ex ? DEPOTS[ex.lvl].cost : 0)) * infraMul(S, co)); if (!free && !canPay(S, co, cost)) return fail('cash', { cost }); if (!free) post(S, co, 'capex', -cost, 'dep:' + id + ':' + lvl, {});
  if (ex) { ex.lvl = lvl; ex.capex += cost; return { ok: true, id: ex.id, cost }; } const q = nid(S, 'd'); S.depots[q] = { id: q, n: id, lvl, owner: co, capex: cost, busy: [] }; return { ok: true, id: q, cost };
}
export const depotCost = (S, co, id) => { const ex = Object.values(S.depots).find(d => d.n === id), lvl = ex ? ex.lvl + 1 : 1; return lvl > 3 ? null : Math.round((DEPOTS[lvl].cost - (ex ? DEPOTS[ex.lvl].cost : 0)) * infraMul(S, co)); };
export function edgeUpkeep(S, e) { const L = geo(e).L; return INFRA.mTrack * L + (e.lanes > 1 ? INFRA.mDbl * L : 0) + (e.hs ? INFRA.mHs * L : 0) + (e.elec ? INFRA.mElec * L : 0) + e.br * INFRA.mBridge + e.tn * INFRA.mTunnel; }
export function nodeUpkeep(n) { return n.t === 'st' ? STATIONS[n.fam][n.lvl].cost * ST_FAM[n.fam].mr / 10000 : n.t === 'sd' ? (n.long ? INFRA.mSidingL : INFRA.mSiding) : n.t === 'jn' ? INFRA.mJunction : 0; }
export const stationName = (S, n) => { const s = siteById[n.site]; return s; };
export { cityById };
