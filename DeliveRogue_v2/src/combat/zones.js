// Zones unify telegraphs, area attacks, ground pools and hazards: delay (telegraph) -> dur (active).
import { angDiff } from '../core/math.js';
export function inside(z, x, y, r = 0) {
  if (z.shape === 'rect0') return x + r * .5 > z.x && x - r * .5 < z.x + z.w && y + r * .3 > z.y && y - r * .3 < z.y + z.h;
  const dx = x - z.x, dy = y - z.y, d = Math.hypot(dx, dy);
  switch (z.shape) {
    case 'circle': return d < z.r + r * .5;
    case 'ring': return d < z.r + r * .3 && d > z.r0 - r * .3;
    case 'cone': return d < z.r + r * .4 && (d < r || Math.abs(angDiff(Math.atan2(dy, dx), z.ang)) < z.arc / 2 + Math.min(.12, r * .4 / Math.max(d, 1)));
    case 'rect': { const c = Math.cos(z.ang), s = Math.sin(z.ang), u = dx * c + dy * s, v = -dx * s + dy * c; return u > -r * .3 && u < z.len + r * .3 && Math.abs(v) < z.w / 2 + r * .4; }
    case 'bar': { const c = Math.cos(z.ang), s = Math.sin(z.ang), u = dx * c + dy * s, v = -dx * s + dy * c; return Math.abs(u) < z.r + r * .3 && Math.abs(v) < z.w / 2 + r * .4; }
    case 'cross': { const c = Math.cos(z.ang), s = Math.sin(z.ang), u = dx * c + dy * s, v = -dx * s + dy * c; return (Math.abs(u) < z.r && Math.abs(v) < z.w / 2 + r * .4) || (Math.abs(v) < z.r && Math.abs(u) < z.w / 2 + r * .4); }
  }
  return false;
}
export function updateZones(sim, dt) {
  const p = sim.player;
  for (let i = sim.zones.length - 1; i >= 0; i--) {
    const z = sim.zones[i]; z.t += dt;
    if (z.follow) { if (z.follow.dead) { z.dead = true; } else { z.x = z.follow.x + (z.fx || 0); z.y = z.follow.y + (z.fy || 0); } }
    if (z.track && z.t < z.track) { z.x = p.x; z.y = p.y; }
    if (z.vx) z.x += z.vx * dt; if (z.vy) z.y += z.vy * dt;
    const act = z.t >= z.delay; if (z.om && (act || z.spinTele)) z.ang += z.om * dt; if (act && z.grow) z.r = Math.min(z.rMax, z.r + z.grow * dt);
    if (act && !z.fired) { z.fired = true; sim.fx('zone', z); if (z.onFire) z.onFire(z); }
    if (z.dead || z.t >= z.delay + z.dur) { if (z.onEnd && !z.dead) z.onEnd(z); sim.zones.splice(i, 1); z.dead = true; continue; }
    if (!act) continue;
    if (z.owner === 'p') { // player pools
      z.acc = (z.acc || 0) + dt; if (z.acc >= (z.tick || .5)) { z.acc -= z.tick || .5; for (const e of sim.enemies) if (inside(z, e.x, e.y, e.r)) { sim.hitEnemy(e, z.dmg, { dot: 1, elem: z.elem }); if (z.slow) sim.slowEnemy(e, z.slow, 1); } }
      continue;
    }
    if (inside(z, p.x, p.y, p.r)) {
      if (z.slow) sim.slowPlayer(z.slow, z.slowT || .35);
      if (z.dmg > 0) {
        if (z.tick) { z.pt = (z.pt ?? 0) - dt; if (z.pt <= 0) { z.pt = z.tick; sim.hurt(z.dmg, z.owner === 'n' ? 'hazard' : 'zone', z); } }
        else if (!z.hit) { z.hit = true; if (sim.hurt(z.dmg, z.owner === 'n' ? 'hazard' : 'zone', z) && (z.push || z.knock)) sim.shove(p, z, z.knock || 110); }
      }
    }
    if (z.owner === 'n') { // neutral hazards also affect enemies, capped, never lethal to bosses
      z.eacc = (z.eacc ?? .01) - dt;
      if (z.eacc <= 0) { z.eacc = z.tick || .7; for (const e of sim.enemies) if (e.kind !== 'mini' && e.kind !== 'main' && e.state !== 'spawn' && inside(z, e.x, e.y, e.r)) { sim.hitEnemy(e, Math.min(z.dmg * .8 / sim.dmgMul, e.maxHp * .08), { dot: 1, env: 1 }); if (z.slow) sim.slowEnemy(e, z.slow, 1); } }
    }
    if (z.healAllies) { z.ha = (z.ha || 0) - dt; if (z.ha <= 0) { z.ha = .5; for (const e of sim.enemies) if (inside(z, e.x, e.y, e.r)) sim.healEnemy(e, e.maxHp * z.healAllies * .5); } }
  }
}
