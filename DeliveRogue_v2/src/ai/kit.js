// Attack kit: the small vocabulary every elite signature and boss attack is composed from.
import { TAU } from '../core/math.js';
import { stop, setState, hitDash, summon } from './common.js';
export function makeKit(sim, e, tele) {
  const p = sim.player, dm = e.dmg, rnd = () => sim.rng.fight.next();
  const Z = o => sim.zone({ delay: tele, dur: .16, dmg: dm, src: e, x: e.x, y: e.y, ...o });
  const k = {
    sim, e, p, dm, tele, rnd, ph: e.phase || 1, rep: e.rep || 0, aim: Math.atan2(p.y - e.y, p.x - e.x), cx: 180, cy: 276, Z,
    circle: (x, y, r, o) => Z({ shape: 'circle', x, y, r, ...o }), ring: (x, y, r0, r, o) => Z({ shape: 'ring', x, y, r0, r, ...o }),
    cone: (a, r, arc, o) => Z({ shape: 'cone', ang: a, r, arc, ...o }), lane: (x, y, a, len, w, o) => Z({ shape: 'rect', x, y, ang: a, len, w, ...o }),
    row: (y, h, o) => Z({ shape: 'rect0', x: 24, y, w: 312, h, ...o }), col: (x, w, o) => Z({ shape: 'rect0', x, y: 48, w, h: 456, ...o }), box: (x, y, w, h, o) => Z({ shape: 'rect0', x, y, w, h, ...o }),
    cross: (x, y, r, w, a, o) => Z({ shape: 'cross', x, y, r, w, ang: a, ...o }), bar: (x, y, r, w, a, om, o) => Z({ shape: 'bar', x, y, r, w, ang: a, om, ...o }),
    lob: (x, y, r, o) => Z({ shape: 'circle', x, y, r, lob: { x: e.x, y: e.y - e.r, id: e.id }, kind: 'lob', ...o }),
    hint: o => Z({ dmg: 0, dur: .02, cosmetic: 1, kind: 'lane', ...o }),
    shot: (a, v, o) => sim.bullet({ x: e.x + Math.cos(a) * e.r * .8, y: e.y - 8 + Math.sin(a) * e.r * .8, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dmg: dm * .75, r: 5, kind: e.id, ...o }),
    fan: (a, n, sp, v, o) => { for (let i = 0; i < n; i++) k.shot(a + (n > 1 ? (i / (n - 1) - .5) * sp : 0), v, o); }, radial: (n, v, off = 0, o) => { for (let i = 0; i < n; i++) k.shot(off + i / n * TAU, v, o); },
    dashHint: (a, len, w = e.r * 1.9) => k.hint({ shape: 'rect', ang: a, len, w }), dash: (a, v) => { e.dashing = true; e.did = false; e.vx = Math.cos(a) * v; e.vy = Math.sin(a) * v; e.face = a; sim.fx('dash', e); },
    leap: (x, y) => { e.leap = { x0: e.x, y0: e.y, x1: Math.max(50, Math.min(310, x)), y1: Math.max(80, Math.min(478, y)) }; }, summon: (n, cap = 4) => summon(sim, e, n, cap),
    around: r => { const a = rnd() * TAU, d = Math.sqrt(rnd()) * r; return [Math.max(40, Math.min(320, p.x + Math.cos(a) * d)), Math.max(66, Math.min(486, p.y + Math.sin(a) * d))]; }, rx: () => 40 + rnd() * 280, ry: () => 66 + rnd() * 420, fx: (t, a, b) => sim.fx(t, a, b),
    pool: (x, y, r, dur, kind, o) => sim.zone({ shape: 'circle', x, y, r, delay: .5, dur, kind, dmg: dm * .35, tick: .7, ...o }),
  };
  return k;
}
export function beginAttack(sim, e, A, rep = 0) {
  e.rep = rep; const tele = (typeof A.tele === 'function' ? A.tele(e.phase || 1, rep) : A.tele) * (rep ? (A.repTele || .7) : 1); setState(e, 'tele'); e.kit = makeKit(sim, e, tele); e.leap = null; e.face = e.kit.aim; if (A.start) A.start(e.kit); sim.fx('btele', e);
}
// Returns true once recovery has finished.
export function runAttack(sim, e, A, dt) {
  const k = e.kit, tm = sim.cfg.teleMul || 1;
  if (e.state === 'tele') {
    stop(e, .2); const T = k.tele * tm; if (e.leap) { const q = Math.max(0, (e.st / T - .45) / .55), s = q * q * (3 - 2 * q); e.x = e.leap.x0 + (e.leap.x1 - e.leap.x0) * s; e.y = e.leap.y0 + (e.leap.y1 - e.leap.y0) * s; e.z = Math.sin(Math.min(1, q) * Math.PI) * 46; }
    if (e.st >= T) { setState(e, 'act'); e.did = false; e.z = 0; if (e.leap) { sim.fx('land', e); e.leap = null; } if (A.go) A.go(k); }
  } else if (e.state === 'act') {
    if (A.tick) A.tick(k, e.st, dt); let end = e.st >= (typeof A.act === 'function' ? A.act(k.ph) : A.act);
    if (e.dashing) { hitDash(sim, e, k.dm); if (e.wall && e.st > .1) { if (A.wall) A.wall(k); if (!A.bounce) { end = true; sim.fx('bump', e); } } } else if (!A.move) stop(e, .15);
    if (end) { e.dashing = false; if (A.end) A.end(k); const n = A.reps ? A.reps(k.ph) : 1; if (e.rep + 1 < n) beginAttack(sim, e, A, e.rep + 1); else { setState(e, 'rec'); e.recT = typeof A.rec === 'function' ? A.rec(k.ph) : A.rec; } }
  } else if (e.state === 'rec') { stop(e, .15); return e.st >= e.recT; }
  return false;
}
