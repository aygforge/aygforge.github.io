import { newGame, cmd, tick, stateHash, serialize, hydrate } from '../src/core/sim.js';
import { previewTrack } from '../src/rail/build.js';
import { visLen, geo } from '../src/rail/graph.js';
export { newGame, cmd, tick, stateHash, serialize, hydrate, previewTrack, visLen, geo };
export const must = (r, m = '') => { if (!r.ok) throw new Error('command failed ' + m + ' ' + JSON.stringify(r)); return r; };
export const run = (S, n, f) => { for (let i = 0; i < n && !S.over; i++) { tick(S); if (f) f(S); } return S; };
export const st = (S, site, fam = 'P', co = 'me') => must(cmd(S, 'station', { site, fam }, co), 'station ' + site).id;
export const track = (S, a, b, o = {}, co = 'me') => { let r; const p = previewTrack(S, co, { a: typeof a === 'string' ? { n: a } : a, b: typeof b === 'string' ? { n: b } : b, ...o }); must(p, 'preview'); const q = p.opts.filter(x => !x.bad && x.grade <= (o.maxGrade || 25)).sort((x, y) => x.cost - y.cost)[0] || p.opts.find(x => !x.bad) || p.opts[0]; r = must(cmd(S, 'track', { a: typeof a === 'string' ? { n: a } : a, b: typeof b === 'string' ? { n: b } : b, ...o, mode: q.mode, cost: q.cost }, co), 'track'); return { ...r, opt: q }; };
export const line = (S, kind, stops, model, n = 1, o = {}, wag, co = 'me') => { const r = must(cmd(S, 'route', { kind, stops, model, wag, ...o }, co), 'route').id; const ts = []; for (let i = 0; i < n; i++) { const t = must(cmd(S, 'buy', { model, wag, at: stops[o.spread ? i % stops.length : 0] }, co), 'buy').id; must(cmd(S, 'assign', { id: t, route: r }, co), 'assign'); ts.push(t); } return { r, ts }; };
export const rich = (S, r = 5e8, lic = 6, co = 'me') => { const c = S.cos[co]; c.cash = c.open = r * 100; c.sum = 0; c.lic = lic; };
// ---- invariants on live state
export function traffic(S) {
  for (const id in S.edges) { const e = S.edges[id], dirs = new Set(); for (const o of e.occ) { const t = S.trains[o.t]; if (!t || !t.segs.some(s => s.k === 'e' && s.id === id)) throw new Error('leaked edge reservation ' + id + ' ' + o.t); dirs.add(o.d); } if (e.lanes < 2 && dirs.size > 1) throw new Error('head-on on single track ' + id); for (const d of [0, 1]) { const ps = e.occ.filter(o => o.d === d && o.o0 !== null).map(o => { const t = S.trains[o.t]; return [t.odo - o.o0, visLen(t), o.t]; }).sort((a, b) => b[0] - a[0]); for (let i = 1; i < ps.length; i++) if (ps[i][0] > ps[i - 1][0] - ps[i - 1][1] + 1e-6 && ps[i - 1][0] - ps[i - 1][1] < geo(e).L) throw new Error(`rear collision ${id} ${ps[i][2]} into ${ps[i - 1][2]}`); } }
  for (const id in S.nodes) { const n = S.nodes[id]; if (n.tr) n.tr.forEach((k, i) => { if (k.t) { const t = S.trains[k.t]; if (!t || !t.segs.some(s => s.k === 'n' && s.id === id && s.b === i)) throw new Error('leaked berth ' + id + '/' + i); } }); if (n.occ) for (const o of n.occ) { const t = S.trains[o.t]; if (!t || !t.segs.some(s => s.id === o.i) && !t.segs.some(s => s.id === o.o)) throw new Error('leaked junction ' + id); } if (n.t === 'st') { const q = (n.q || []).reduce((a, p) => a + S.coh[p].n, 0); if (q !== (n.wait || 0)) throw new Error('waiting count ' + id); const k = (n.sq || []).reduce((a, p) => a + S.batch[p].kg, 0); if (k !== (n.stock || 0)) throw new Error('stock count ' + id); } }
  const berth = {}; for (const t of Object.values(S.trains)) for (const s of t.segs) if (s.k === 'n') { const k = s.id + '/' + s.b; if (berth[k]) throw new Error('two trains in berth ' + k); berth[k] = t.id; }
}
export function finite(o, p = '') { for (const k in o) { const v = o[k]; if (typeof v === 'number') { if (!Number.isFinite(v)) throw new Error('non-finite ' + p + '.' + k); } else if (v && typeof v === 'object') finite(v, p + '.' + k); } }
export function mass(S) { // kg by place, for conservation checks
  const m = {}; const add = (c, k) => { m[c] = (m[c] || 0) + k; }; for (const f of Object.values(S.fac)) { for (const c in f.out) add(c, f.out[c]); } for (const b of Object.values(S.batch)) add(b.c, b.kg); return m;
}
