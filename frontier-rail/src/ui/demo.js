// The scene behind the main menu is a real, running railway built with the same commands the player uses.
import { A } from './app.js';
import { newGame, cmd, tick } from '../core/sim.js';
import { previewTrack } from '../rail/build.js';
import { Scene } from '../art/scene.js';
import { siteById, regById, regionOrigin, RW, RH } from '../data/registries.js';
import { scnById } from '../modes/scenarios.js';
const ok = r => { if (!r.ok) throw new Error('demo ' + r.err); return r; };
export function buildDemo() {
  const S = newGame({ seed: 1, region: 'C02', rivals: 0, name: 'Frontier Rail' }), me = S.cos.me; me.cash = 1e12; me.lic = 4; // showcase only, never saved or offered to the player
  const st = (site, fam, lvl) => ok(cmd(S, 'station', { site, fam, lvl })).id, tr = (a, b, o) => { const p = ok(previewTrack(S, 'me', { a: { n: a }, b: { n: b }, ...o })), q = p.opts.slice().sort((x, y) => x.grade - y.grade)[0]; return ok(cmd(S, 'track', { a: { n: a }, b: { n: b }, mode: q.mode, ...o })).id; }, rt = (kind, stops, model, n, wag) => { const r = ok(cmd(S, 'route', { kind, stops, model, wag, head: 60 })).id; for (let i = 0; i < n; i++) ok(cmd(S, 'assign', { id: ok(cmd(S, 'buy', { model, wag, at: stops[i % 2 ? stops.length - 1 : 0] })).id, route: r })); };
  const a = st('C02A', 'P', 3), b = st('C02B', 'P', 2), d = st('C02D', 'P', 2), f = st('F02A', 'F', 2), g = st('F02B', 'F', 2); tr(a, b, { lanes: 2 }); tr(b, d, {}); tr(f, g, {}); rt('regional', [a, b, d], 'P03', 2); rt('freight', [f, g], 'F03', 1, [['INT', 6]]); for (let i = 0; i < 270 || (i < 700 && !S.tl.some(t => t.segs[0].id === a && t.segs.length > 1)); i++) tick(S); return S; // opens with a train leaving the main station
}
let at = 0; A.demoCam = () => { const s = siteById.C02A, z = A.hh < 420 ? 32 : 64; A.scene.focus(s.x - 2.5, s.y + 2.5, z, true); at = 0; };
A.demoTick = dt => { if (A.S !== A.demo || top()) return; at += dt; if (A.scene.reduced) return; const s = siteById.C02A, k = at * 0.045; A.scene.cam.x = s.x - 2.5 + Math.sin(k) * 5; A.scene.cam.y = s.y + 2.5 + Math.sin(k * 0.7) * 3; };
const top = () => A.stack.length;
// Region and scenario pictures: the engine renders the actual opening state into a small canvas, a slice at a time.
const T = new Map(); let job = null, th = null;
export function thumb(key) { const q = T.get(key); if (q && q.done) return q.c; if (!q) T.set(key, { done: false }); return null; }
export function thumbStep() {
  if (!job) { for (const [k, q] of T) if (!q.done) { const [t, id] = k.split(':'), d = scnById[id], S = newGame(t === 'S' ? { seed: 1, scenario: id } : { seed: 1, region: id, rivals: 0 }); S.tick = 720; if (!th) { th = new Scene(document.createElement('canvas')); th.reduced = true; } th.resize(300, 150, 1); th.setState(S); const r = regById[t === 'S' ? d.reg : id], o = regionOrigin(r); if (t === 'S') { const H = d.hint.map(i => siteById[i]), P = Math.hypot(H[0].x - H[1].x, H[0].y - H[1].y) > 16 ? H.slice(0, 1) : H; th.focus(P.reduce((a, p) => a + p.x, 0) / P.length, P.reduce((a, p) => a + p.y, 0) / P.length, d.all ? 16 : P.length < 2 ? 32 : 16, true); } else th.focus(o[0] + RW / 2, o[1] + RH / 2, 16, true); job = { k, q, n: 0 }; break; } if (!job) return false; }
  th.frame(0.016, 1, {}); job.n++; if ((job.n > 2 && !th.pending) || job.n > 90) { const c = document.createElement('canvas'); c.width = 300; c.height = 150; c.getContext('2d').drawImage(th.cv, 0, 0); job.q.c = c; job.q.done = true; job = null; A.dirty = true; } return true;
}
