// Arena hazards. Every damaging hazard goes warn (>=0.8s) -> active -> rest. Inactive during wave preparation.
import { TILE } from './layouts.js';
import { TAU } from '../core/math.js';
export const HAZARDS = {
  grill: { warn: 1.0, on: 2.2, rest: 3.6, dmg: 8, tick: .6, fire: 1 }, flame: { warn: 1.0, on: 1.0, rest: 4.2, dmg: 12, fire: 1 }, steam: { warn: .9, on: .9, rest: 3.2, dmg: 9, push: 1 },
  freeze: { warn: 1.1, on: 1.4, rest: 3.8, dmg: 6, slow: .45 }, powder: { warn: 1.0, on: .5, rest: 4.0, dmg: 8, slow: .30 }, salsa: { warn: 1.0, on: 3.0, rest: 3.2, dmg: 5, tick: .6, fire: 1 },
  laser: { warn: 1.1, on: .7, rest: 4.4, dmg: 13 }, ember: { rest: 3.6, dmg: 9, fire: 1 }, heat: { warn: 1.1, on: 2.0, rest: 1.6, dmg: 7, tick: .6, fire: 1 },
  skewer: { spin: 1, dmg: 10 }, whirl: { orbit: 1, dmg: 6 },
  oil: { floor: 1, slow: .25, slip: .35 }, dough: { floor: 1, slow: .40 }, wet: { floor: 1, slip: .22 }, ice: { floor: 1, slip: .10 }, boost: { floor: 1, boost: .25 }, belt: { floor: 1, belt: 40 },
};
export const isFloor = k => !!HAZARDS[k].floor;
const DIRS = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] };
export function initHazards(sim) {
  sim.hz = sim.arena.hazards.map(h => ({ ...h, def: HAZARDS[h.kind], px: h.x * TILE, py: h.y * TILE, pw: h.w * TILE, ph: h.h * TILE, t: -(h.offset % 3) - 1.2, state: 'rest', side: 0, dirv: DIRS[h.dir] || null, ang: h.offset }));
}
const rectZone = (sim, h, o = {}) => sim.zone({ shape: 'rect0', owner: 'n', x: h.px, y: h.py, w: h.pw, h: h.ph, delay: h.def.warn, dur: h.def.on, dmg: h.def.dmg, tick: h.def.tick || 0, kind: 'hz_' + h.kind, slow: h.def.slow || 0, fire: h.def.fire, push: h.def.push, hz: h, ...o });
export function updateHazards(sim, dt) {
  const active = sim.phase === 'combat', rate = 1 / (sim.contractFx.hazard || 1) * (sim.cfg.hazardRate || 1);
  for (const h of sim.hz) {
    const d = h.def; if (h.reversing > 0) { h.reversing -= dt; if (h.reversing <= 0) h.dirv = [-h.dirv[0], -h.dirv[1]]; }
    if (!active) { h.live = false; continue; }
    h.t += dt * rate;
    if (d.floor) { if (h.kind === 'belt' && h.t > 9) { h.t = 0; h.reversing = 1.0; } continue; }
    if (d.spin || d.orbit) { // continuous movers: 1.2s visible warm-up before damage
      if (!h.zone || h.zone.dead) h.zone = sim.zone({ shape: d.spin ? 'bar' : 'circle', owner: 'n', x: h.px + h.pw / 2, y: h.py + h.ph / 2, r: d.spin ? 50 : 20, w: 9, ang: h.ang, om: d.spin ? 1.15 : 0, delay: 1.3, dur: 1e9, dmg: d.dmg, tick: .8, kind: 'hz_' + h.kind, hz: h });
      if (d.orbit) { h.ang += dt * .95 * rate; h.zone.x = h.px + h.pw / 2 + Math.cos(h.ang) * 46; h.zone.y = h.py + h.ph / 2 + Math.sin(h.ang) * 40; h.zone.mvx = -Math.sin(h.ang) * 44 * rate; h.zone.mvy = Math.cos(h.ang) * 38 * rate; }
      continue;
    }
    if (h.t > (h.busy || d.rest)) {
      h.t = 0;
      if (h.kind === 'ember') { h.busy = d.rest + 1; for (let i = 0; i < 3; i++) sim.zone({ shape: 'circle', owner: 'n', x: h.px + sim.rng.fight.next() * h.pw, y: h.py + sim.rng.fight.next() * h.ph, r: 17, delay: .95 + i * .25, dur: 1.2, dmg: d.dmg, tick: .7, kind: 'hz_ember', fire: 1 }); }
      else if (h.kind === 'heat') { h.busy = d.warn + d.on + d.rest; const hw = h.pw / 2; h.side ^= 1; rectZone(sim, h, { x: h.px + (h.side ? hw : 0), w: hw }); }
      else { h.busy = d.warn + d.on + d.rest; rectZone(sim, h); }
    }
  }
}
// Terrain influence at a point (belts, slippery and sticky floors).
export function terrain(sim, x, y, out) {
  out.slow = 0; out.slip = 1; out.bx = 0; out.by = 0; out.boost = 0;
  for (const h of sim.hz) if (h.def.floor && x >= h.px && x < h.px + h.pw && y >= h.py && y < h.py + h.ph) {
    if (h.def.slow) out.slow = Math.max(out.slow, h.def.slow); if (h.def.slip) out.slip = Math.min(out.slip, h.def.slip); if (h.def.boost) out.boost = h.def.boost;
    if (h.def.belt && h.dirv) { const k = h.reversing > 0 ? 0 : 1; out.bx += h.dirv[0] * h.def.belt * k; out.by += h.dirv[1] * h.def.belt * k; }
  }
  return out;
}
export { TAU };
