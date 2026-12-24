// Everything drawn over the world: sharp labels, selection, routes, overlays with patterns and build previews.
import { A, layout, top } from './app.js';
import { CITIES, FACILITIES, siteById, regById, regionOrigin, RW, RH, STATIONS } from '../data/registries.js';
import { geo } from '../rail/graph.js';
import { routeInfo } from '../operations/ops.js';
import { findPath } from '../rail/graph.js';
import { site, stName, kg, num, _, trName, money } from './i18n.js';
import { icon } from '../art/icons.js';
import { potential } from '../operations/pax.js';
export const RCOL = ['#4aa3ff', '#ffb347', '#7ddc7a', '#ff7f9f', '#c79bff', '#4fd6c9', '#ffe066', '#ff9a5c'];
export const OVER = {
  pax: { tr: 'Yolcu akışı', en: 'Passenger flow', i: 'pax' }, freight: { tr: 'Yük akışı', en: 'Freight flow', i: 'freight' }, jam: { tr: 'Tıkanıklık', en: 'Congestion', i: 'warn' }, profit: { tr: 'Hat kârı', en: 'Route profit', i: 'cash' }, owner: { tr: 'Sahiplik', en: 'Ownership', i: 'company' }, wire: { tr: 'Elektrik', en: 'Electrification', i: 'wire' },
};
const pathC = new WeakMap(); // route -> edge/node ids for the current topology
export function routeEdges(S, r) { let c = pathC.get(r); const k = S.rev + ':' + S.svcRev + r.stops.join() + r.ring; if (c && c.k === k) return c.E; const E = [], n = r.stops.length; for (let i = 0; i < (r.ring ? n : n - 1); i++) { const f = findPath(S, r.stops[i], r.stops[(i + 1) % n], { co: r.co, pw: 'D', v: 120, grade: 45, len: 0, fr: r.kind === 'freight', anyOwner: true }); if (f) for (const s of f.steps) E.push(s.e); } c = { k, E: [...new Set(E)] }; pathC.set(r, c); return c.E; }
const line = (g, P, w, col, dash, cap) => { if (P.length < 2) return; g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) g.lineTo(P[i][0], P[i][1]); g.lineWidth = w; g.strokeStyle = col; g.setLineDash(dash || []); g.lineCap = cap || (dash ? 'butt' : 'round'); g.lineJoin = 'round'; g.stroke(); g.setLineDash([]); };
export const ring = (g, x, y, r, col, w = 2.5) => { g.beginPath(); g.ellipse(x, y, r, r * 0.55, 0, 0, 7); g.lineWidth = w + 2; g.strokeStyle = 'rgba(10,16,28,.7)'; g.stroke(); g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
const NEEDLE = 7;
export function pill(g, x, y, s, o = {}) { // text label with plate; returns its box
  g.font = `${o.b ? 700 : 600} ${o.fs || 12}px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif`; const w = Math.ceil(g.measureText(s).width) + 12 + (o.i ? 18 : 0) + (o.bar ? 5 : 0), h = (o.fs || 12) + 8, X = Math.round(x - w / 2), Y = Math.round(y - h); if (o.test) return [X, Y, w, h]; g.fillStyle = o.bg || 'rgba(15,23,38,.86)'; g.fillRect(X + 1, Y, w - 2, h); g.fillRect(X, Y + 1, w, h - 2); if (o.bar) { g.fillStyle = o.bar; g.fillRect(X, Y + 1, 4, h - 2); } if (o.i) { g.imageSmoothingEnabled = false; g.drawImage(o.i, X + 5 + (o.bar ? 4 : 0), Y + (h - 16) / 2, 16, 16); } g.fillStyle = o.fg || '#eef2f7'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(s, X + 6 + (o.i ? 18 : 0) + (o.bar ? 4 : 0), Y + h / 2 + 0.5); return [X, Y, w, h];
}
const hit = (a, b) => a[0] < b[0] + b[2] + 2 && b[0] < a[0] + a[2] + 2 && a[1] < b[1] + b[3] + 2 && b[1] < a[1] + a[3] + 2;
export function draw(g, sc, al) {
  const S = A.S, d = sc.dpr; g.save(); g.setTransform(d, 0, 0, d, 0, 0); const z = sc.view().TW, tile = z * sc.view().k / d, W = A.w, H = A.hh, on = p => p[0] > -60 && p[0] < W + 60 && p[1] > -30 && p[1] < H + 60;
  locked(g, sc); if (A.overlay) overlay(g, sc, A.overlay); const sel = A.sel, p = top();
  if (sel && sel.k === 'route' && S.routes[sel.id]) drawRoute(g, sc, S.routes[sel.id]); if (sel && sel.k === 'train' && S.trains[sel.id]) { const t = S.trains[sel.id], r = S.routes[t.route]; if (r) drawRoute(g, sc, r, 0.55); const q = sc.trainPos(t.id, al); if (q) { const w = sc.w2s(q.x, q.y, q.z); ring(g, w[0], w[1], Math.max(16, tile * 0.55), '#ffd166'); } } if (sel && sel.k === 'edge' && S.edges[sel.id]) { const P = sc.edgeLine(sel.id); line(g, P, 7, 'rgba(10,16,28,.6)'); line(g, P, 3.5, '#ffd166'); }
  if (p && A.defs[p.name].mapDraw) A.defs[p.name].mapDraw(g, sc, p, { line, ring, pill }); if (A.tool && A.tool.draw) A.tool.draw(g, sc, { line, ring, pill, tile });
  // labels, most important first; colliding ones are skipped
  const box = [], put = (x, y, s, o) => { const b = pill(g, x, y, s, { ...o, test: 1 }); if (b[0] + b[2] < 0 || b[0] > W || b[1] > H || b[1] + b[3] < 0) return; if (!o.force && box.some(q => hit(q, b))) return; box.push(b); pill(g, x, y, s, o); };
  const own = {}; for (const id in S.nodes) { const n = S.nodes[id]; if (n.t === 'st' && n.owner === 'me') own[n.site] = 1; } const isSel = id => sel && sel.id === id;
  if (z >= 32) for (const id in S.nodes) { const n = S.nodes[id]; if (n.t !== 'st' || (n.owner !== 'me' && !isSel(id) && z < 64)) continue; const w = sc.w2s(n.x, n.y); if (!on(w)) continue; const fr = n.fam === 'F', cap = STATIONS[n.fam][n.lvl], full = fr ? (n.stock || 0) / (cap.dep * 1000) : (n.wait || 0) / cap.cap; put(w[0], w[1] - tile * 0.42 - 2, fr ? kg(n.stock || 0) : num(n.wait || 0), { i: icon(fr ? 'freight' : 'pax'), bar: S.cos[n.owner].c1, fg: full > 0.9 ? '#ffb4a4' : '#eef2f7', b: isSel(id), force: isSel(id) }); }
  for (const c of CITIES) { if (!S.open.includes(c.region) && z >= 16) continue; const w = sc.w2s(c.x, c.y); if (!on(w)) continue; const u = own[c.id]; if (z < 16 && !u && c.pop < 40 && !isSel(c.id)) continue; put(w[0], w[1] + tile * (z >= 32 ? 1.25 : 1.1) + (z < 16 ? 20 : 6), site(c.id), { b: u || c.pop > 80, fs: z >= 32 ? 13 : 12, bar: u ? S.cos.me.c1 : null, bg: isSel(c.id) ? 'rgba(122,84,20,.95)' : undefined, force: isSel(c.id) }); }
  if (z >= 16) for (const f of FACILITIES) { if (!S.open.includes(f.region)) continue; const w = sc.w2s(f.x, f.y); if (!on(w)) continue; put(w[0], w[1] + tile * 0.8 + 8, site(f.id), { fg: '#ffdf9e', bar: own[f.id] ? S.cos.me.c1 : null, bg: isSel(f.id) ? 'rgba(122,84,20,.95)' : undefined, force: isSel(f.id) }); }
  if (z >= 32) for (const t of S.tl) { if (t.co !== 'me' || !t.segs.length || !(t.cause && t.waitT > 20)) continue; const q = sc.trainPos(t.id, al); if (!q) continue; const w = sc.w2s(q.x, q.y, q.z); if (on(w)) { g.imageSmoothingEnabled = false; g.drawImage(icon('clock'), w[0] - 8, w[1] - tile * 0.35 - 16, 16, 16); } }
  void NEEDLE; void layout; void trName; void money; g.restore();
}
function locked(g, sc) { // closed regions stay visible but muted, with their name and a padlock
  const S = A.S; for (const id in regById) { if (S.open.includes(id)) continue; const o = regionOrigin(regById[id]), m = 0.6, P = [[-m, -m], [RW + m, -m], [RW + m, RH + m], [-m, RH + m]].map(q => sc.w2s(o[0] + q[0], o[1] + q[1], 0)); g.beginPath(); P.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fillStyle = 'rgba(14,21,36,.5)'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = 'rgba(170,190,215,.45)'; g.setLineDash([8, 6]); g.stroke(); g.setLineDash([]); const c = sc.w2s(o[0] + RW / 2, o[1] + RH / 2, 0); if (c[0] > -100 && c[0] < A.w + 100 && c[1] > 0 && c[1] < A.hh + 40) pill(g, c[0], c[1], regById[id][document.documentElement.lang] || regById[id].tr, { i: icon('lock'), b: 1, fs: 13, bg: 'rgba(32,42,62,.95)' }); }
}
export function drawRoute(g, sc, r, a = 1) { const S = A.S, col = RCOL[r.col % 8]; g.globalAlpha = a; for (const e of routeEdges(S, r)) { if (!S.edges[e]) continue; const P = sc.edgeLine(e); line(g, P, 7, 'rgba(10,16,28,.55)'); line(g, P, 4, col); } r.stops.forEach((n, i) => { const q = S.nodes[n]; if (!q) return; const w = sc.w2s(q.x, q.y); stopDot(g, w[0], w[1], i + 1, col); }); g.globalAlpha = 1; }
export function stopDot(g, x, y, n, col) { g.beginPath(); g.arc(x, y, 11, 0, 7); g.fillStyle = '#0f1726'; g.fill(); g.beginPath(); g.arc(x, y, 9, 0, 7); g.fillStyle = col; g.fill(); g.fillStyle = '#0f1726'; g.font = '700 12px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), x, y + 0.5); }
// ---------- overlays: each state has colour + dash pattern + legend text
export function legend(k) {
  const S = A.S; if (k === 'pax' || k === 'freight') return [{ w: 2, col: '#4aa3ff', s: _('Az', 'Low') }, { w: 5, col: '#4aa3ff', s: _('Orta', 'Medium') }, { w: 9, col: '#4aa3ff', s: _('Yoğun', 'High') }, { dot: 1, col: '#ffd166', s: k === 'pax' ? _('Daire: şehrin yolcu talebi', 'Circle: city passenger demand') : _('Daire: istasyondaki yük', 'Circle: cargo at the station') }];
  if (k === 'jam') return [{ w: 4, col: '#5fc98a', s: _('Akıcı', 'Free flowing') }, { w: 5, col: '#ffc247', dash: [10, 5], s: _('Bekleme var', 'Some waiting') }, { w: 6, col: '#ff6b57', dash: [4, 4], s: _('Tıkalı', 'Congested') }];
  if (k === 'profit') return [{ w: 5, col: '#5fc98a', s: _('Kâr ediyor', 'Profitable') }, { w: 5, col: '#ff8a5c', dash: [6, 5], s: _('Zarar ediyor', 'Losing money') }, { w: 4, col: '#9fb0c6', dash: [2, 5], s: _('Henüz veri yok', 'No data yet') }];
  if (k === 'wire') return [{ w: 5, col: '#7fd3ff', s: _('Elektrikli', 'Electrified') }, { w: 4, col: '#c9a36a', dash: [6, 5], s: _('Yalnız dizel', 'Diesel only') }]; return Object.values(S.cos).filter(c => Object.values(S.edges).some(e => e.owner === c.id)).map((c, i) => ({ w: 5, col: c.c1, dash: [null, [12, 4], [6, 4], [3, 4], [9, 3, 2, 3]][Object.keys(S.cos).indexOf(c.id)], s: c.name, i }));
}
export const flow = (S, r, k) => { let v = 0; for (const d of [...r.h.slice(-3), r.d]) v += d[k]; return v / Math.max(1, Math.min(4, r.h.length + 1)); };
function overlay(g, sc, k) {
  const S = A.S; if (k === 'pax' || k === 'freight') { const L = {}; for (const r of Object.values(S.routes)) { if ((r.kind === 'freight') !== (k === 'freight')) continue; const v = flow(S, r, k === 'pax' ? 'pax' : 'kg') / (k === 'pax' ? 1 : 250); for (const e of routeEdges(S, r)) L[e] = (L[e] || 0) + v; } for (const e in L) if (S.edges[e]) { const w = L[e] < 200 ? 2.5 : L[e] < 900 ? 5 : 9, P = sc.edgeLine(e); line(g, P, w + 3, 'rgba(10,16,28,.55)'); line(g, P, w, '#4aa3ff'); }
    if (k === 'pax') for (const c of CITIES) { if (!S.open.includes(c.region)) continue; const w = sc.w2s(c.x, c.y); disc(g, w, Math.sqrt(potential(S, c.id)) * 0.55); } else for (const n of Object.values(S.nodes)) if (n.t === 'st' && n.stock) disc(g, sc.w2s(n.x, n.y), 5 + Math.sqrt(n.stock / 1000) * 1.6); return; }
  const LG = legend(k), prof = {}; if (k === 'profit') for (const r of Object.values(S.routes)) { if (r.co !== 'me') continue; let v = 0, n = 0; for (const d of [...r.h.slice(-7), r.d]) { v += d.rev - d.cost; n += d.trips; } for (const e of routeEdges(S, r)) { const q = (prof[e] = prof[e] || [0, 0]); q[0] += v; q[1] += n; } }
  for (const id in S.edges) { const e = S.edges[id]; let q; if (k === 'jam') { const w = (e.wait[0] + e.wait[1]) / 2; q = LG[w > 240 ? 2 : w > 45 ? 1 : 0]; } else if (k === 'wire') q = LG[e.elec ? 0 : 1]; else if (k === 'profit') { if (e.owner !== 'me') continue; const v = prof[id]; q = LG[!v || !v[1] ? 2 : v[0] >= 0 ? 0 : 1]; } else q = LG.find(x => x.s === S.cos[e.owner].name); if (!q) continue; const P = sc.edgeLine(id); line(g, P, q.w + 3, 'rgba(10,16,28,.6)'); line(g, P, q.w, q.col, q.dash); }
}
const disc = (g, w, r) => { g.beginPath(); g.arc(w[0], w[1], r, 0, 7); g.fillStyle = 'rgba(255,209,102,.30)'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#ffd166'; g.stroke(); };
export { line, geo, stName, routeInfo, siteById };
