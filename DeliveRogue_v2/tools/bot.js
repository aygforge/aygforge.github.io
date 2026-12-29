// Player policies for headless balance runs and for driving real browser input in dev builds.
import { inside } from '../src/combat/zones.js';
import { solidAt, los } from '../src/world/arena.js';
import { SKILL, RECIPES } from '../src/content/skills.js';
const DIRS = [[0, 0]]; for (let i = 0; i < 16; i++) DIRS.push([Math.cos(i / 16 * 6.283), Math.sin(i / 16 * 6.283)]);
export const POLICY = {
  novice: { react: .44, look: [.18, .4], care: .45, stop: .35, wander: .55, pick: 'random' },
  intermediate: { react: .17, look: [.15, .35, .6], care: 1, stop: .8, wander: .12, pick: 'tag' },
  expert: { react: .08, look: [.12, .25, .45, .75], care: 1.35, stop: 1, wander: 0, pick: 'evo' },
};
export class Bot {
  constructor(kind, rng) { this.k = POLICY[kind]; this.kind = kind; this.rng = rng; this.t = 0; this.d = [0, 0]; this.wt = 0; }
  score(sim, dx, dy) {
    const p = sim.player, k = this.k, v = p.speedNow || 110; let s = 0;
    for (const t of k.look) {
      const x = p.x + dx * v * t, y = p.y + dy * v * t; if (x < 33 || x > 327 || y < 56 || y > 496) s -= 30; if (solidAt(sim.grid, x, y)) s -= 60;
      for (const z of sim.zones) { if (z.owner === 'p' || z.owner === 'px' || (!z.dmg && !z.slow) || (z.dmg === 0 && z.cosmetic && !z.slow)) continue; const left = z.delay - z.t; if (left > 1.1) continue; const zz = z.mvx !== undefined ? { ...z, x: z.x + z.mvx * t, y: z.y + z.mvy * t } : z.vx || z.vy ? { ...z, x: z.x + (z.vx || 0) * t, y: z.y + (z.vy || 0) * t } : z.om ? { ...z, ang: z.ang + z.om * t } : z; if (inside(zz, x, y, p.r + 4)) s -= (z.dmg ? 48 : 7) * k.care * (left > t + .5 ? .5 : 1); }
      for (const b of sim.bullets) { const d = Math.hypot(b.x + b.vx * t - x, b.y + b.vy * t - y); if (d < b.r + p.r + 6) s -= 40 * k.care; else if (d < 30) s -= 5 * k.care; }
      for (const e of sim.enemies) { if (e.state === 'spawn') continue; const d = Math.hypot(e.x + e.vx * t - x, e.y + e.vy * t - y) - e.r; const dang = e.state === 'tele' || e.state === 'act' || e.dashing; if (d < 14) s -= (dang ? 45 : 22) * k.care; else if (d < 42) s -= (dang ? 18 : 8) * k.care; if (e.state === 'tele' && e.role === 'charger') { const a = e.aim, u = (x - e.x) * Math.cos(a) + (y - e.y) * Math.sin(a), w = Math.abs(-(x - e.x) * Math.sin(a) + (y - e.y) * Math.cos(a)); if (u > 0 && u < 210 && w < 20) s -= 26 * k.care; } }
    }
    return s;
  }
  input(sim, dt) {
    this.t -= dt; const p = sim.player; if (this.t > 0) return this.cur || { mx: 0, my: 0 }; this.t = this.k.react * (.8 + this.rng.next() * .4); this.wt -= this.k.react;
    let best = null, bs = -1e9; const melee = sim.weapon.id === 'baguette', range = sim.st.range;
    let tgt = null, td = 1e9; for (const e of sim.enemies) if (e.state !== 'spawn') { const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < td) { td = d; tgt = e; } }
    for (const d of DIRS) {
      let s = this.score(sim, d[0], d[1]); if (d[0] === 0 && d[1] === 0) s += 9 * this.k.stop + (sim.target ? 9 * this.k.stop : 0) - (this.wt > 0 ? 25 : 0);
      const x = p.x + d[0] * 45, y = p.y + d[1] * 45; if (tgt) { const nd = Math.hypot(tgt.x - x, tgt.y - y), ideal = melee ? 42 : range * .62; s -= Math.abs(nd - ideal) * (sim.target ? .06 : melee ? .7 : .3); if (!melee && !solidAt(sim.grid, x, y) && !sim.target && los(sim.grid, x, y, tgt.x, tgt.y)) s += 14; }
      const o = sim.orbs[0]; if (o && (td > 80 || !tgt)) s -= Math.hypot(o.x - x, o.y - y) * .05; if (!melee) s -= Math.hypot(x - 180, y - 290) * .025; s += this.rng.next() * (this.kind === 'novice' ? 9 : 2);
      if (s > bs) { bs = s; best = d; }
    }
    if (this.wt < -2 && this.rng.next() < this.k.wander * .3) this.wt = 1.2;
    this.cur = { mx: best[0], my: best[1] }; return this.cur;
  }
  choose(sim) { // returns offer index
    const c = sim.choice; if (c.type !== 'level') return 0; if (this.k.pick === 'random') return this.rng.int(3);
    let b = 0, bs = -1; c.offers.forEach((id, i) => { const s = SKILL[id]; let v = this.rng.next(); if (!s) v += .2; else { const r = sim.rk(id); v += r ? 1.2 : 0; for (const t of s.tags) for (const o in sim.skills) if (SKILL[o].tags.includes(t)) v += .15; if (['D01', 'D02', 'A01', 'A02', 'A03', 'D05'].includes(id)) v += .6; if (s.cat === 'P' || s.cat === 'X') v -= .4; if (this.k.pick === 'evo') for (const q of RECIPES) if ((!q.weapon || q.weapon === sim.cfg.weapon) && ((q.a === id && r < 3) || (q.b === id && r < 2))) v += .5 + (sim.rk(q.a) + sim.rk(q.b)) * .5; } if (v > bs) { bs = v; b = i; } }); return b;
  }
}
