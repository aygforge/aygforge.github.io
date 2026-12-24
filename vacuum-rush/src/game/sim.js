// Deterministic 60 Hz cleaning simulation. No DOM, no wall clock, no Math.random: usable headless.
import { clamp, makeRng, wrapAngle, hashStr } from '../core/util.js';
import { ECO, PHY, dwellTime, pullAccel, objectCoins } from '../content/economy.js';
import { objAt, RADIUS } from '../content/objects.js';
import { VACUUMS } from '../content/vacuums.js';
import { propDist, segHits } from '../content/levels.js';

export const ST = Object.freeze({ REST: 0, ATTRACT: 1, SWIRL: 2, INTAKE: 3, GONE: 4 });

/** Effective machine numbers from permanent stats and the chosen model. Frozen for a whole attempt. */
export function equipment(stats, modelIndex) {
  const v = VACUUMS[modelIndex] || VACUUMS[0];
  return Object.freeze({
    model: v.i,
    power: ECO.power(stats.power) * v.power,
    range: Math.min(ECO.rangeCap, ECO.range(stats.range) + v.range),
    speed: Math.min(ECO.speedCap, ECO.speed(stats.speed) * v.speed),
  });
}

const HC = 48;
export class Sim {
  constructor(level, eq) {
    this.level = level; this.eq = eq; this.tick = 0; this.captured = 0; this.total = level.objs.length; this.coins = 0;
    this.vac = { x: level.start.x, y: level.start.y, px: level.start.x, py: level.start.y, vx: 0, vy: 0, a: -Math.PI / 2, pa: -Math.PI / 2, wheel: 0, gulp: 0 };
    this.events = []; this.active = []; this.hash = new Map(); this.moved = 0;
    const mm = ECO.worldMass(level.world) * (level.massMul || 1), rng = makeRng(hashStr(`${level.key}/cosmetic`));
    this.ents = level.objs.map((o, i) => {
      const def = objAt(level.world, o.t), m = def.mass * mm;
      return { uid: i, def, gold: o.gold, m, r: o.r, x: o.x, y: o.y, px: o.x, py: o.y, vx: 0, vy: 0, rot: 0, prot: 0, spin: rng() < 0.5 ? 1 : -1, av: 0, st: ST.REST, dw: 0, need: dwellTime(m, eq.power), ct: 0, cd: 0, sx: 0, sy: 0, act: false, cell: -1, dirty: false, coin: objectCoins(def, level.world, o.gold) };
    });
    for (const e of this.ents) this.#put(e);
  }
  #key(x, y) { return Math.floor(x / HC) * 256 + Math.floor(y / HC); }
  #put(e) { const k = this.#key(e.x, e.y); if (k === e.cell) return; if (e.cell >= 0) { const a = this.hash.get(e.cell), i = a.indexOf(e); a[i] = a[a.length - 1]; a.pop(); } let b = this.hash.get(k); if (!b) this.hash.set(k, (b = [])); b.push(e); e.cell = k; }
  #drop(e) { const a = this.hash.get(e.cell), i = a.indexOf(e); a[i] = a[a.length - 1]; a.pop(); e.cell = -1; }
  query(x, y, r, fn) {
    const x0 = Math.max(0, Math.floor((x - r) / HC)), x1 = Math.floor((x + r) / HC), y0 = Math.max(0, Math.floor((y - r) / HC)), y1 = Math.floor((y + r) / HC);
    for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) { const b = this.hash.get(i * 256 + j); if (b) for (let n = 0; n < b.length; n++) fn(b[n]); }
  }
  blocked(ax, ay, bx, by) { const P = this.level.props; for (let i = 0; i < P.length; i++) if (segHits(P[i], ax, ay, bx, by)) return true; return false; }
  /** Push a circle out of walls and furniture. Returns true when it touched something. */
  collide(o, r, bounce) {
    const L = this.level; let hit = false;
    for (let it = 0; it < 3; it++) {
      let any = false;
      for (const p of L.props) {
        if (propDist(p, o.x, o.y) >= r) continue;
        let nx, ny, d;
        if (p.s === 'c') { nx = o.x - p.x; ny = o.y - p.y; const q = Math.hypot(nx, ny) || 1e-6; nx /= q; ny /= q; d = r - (q - p.w / 2); }
        else {
          const dx = o.x - p.x, dy = o.y - p.y, qx = clamp(dx, -p.w / 2, p.w / 2), qy = clamp(dy, -p.h / 2, p.h / 2);
          nx = dx - qx; ny = dy - qy; const q = Math.hypot(nx, ny);
          if (q > 1e-6) { nx /= q; ny /= q; d = r - q; }
          else { const ox = p.w / 2 - Math.abs(dx), oy = p.h / 2 - Math.abs(dy); if (ox < oy) { nx = dx < 0 ? -1 : 1; ny = 0; d = ox + r; } else { nx = 0; ny = dy < 0 ? -1 : 1; d = oy + r; } }
        }
        o.x += nx * d; o.y += ny * d; const vn = o.vx * nx + o.vy * ny; if (vn < 0) { o.vx -= nx * vn * (1 + bounce); o.vy -= ny * vn * (1 + bounce); }
        any = hit = true;
      }
      if (o.x < r) { o.x = r; if (o.vx < 0) o.vx *= -bounce; hit = true; } else if (o.x > L.w - r) { o.x = L.w - r; if (o.vx > 0) o.vx *= -bounce; hit = true; }
      if (o.y < r) { o.y = r; if (o.vy < 0) o.vy *= -bounce; hit = true; } else if (o.y > L.h - r) { o.y = L.h - r; if (o.vy > 0) o.vy *= -bounce; hit = true; }
      if (!any) break;
    }
    return hit;
  }
  intake(v = this.vac) { return { x: v.x + Math.cos(v.a) * 12, y: v.y + Math.sin(v.a) * 12 }; }

  /** One fixed step. cmd: null | {k:'to',x,y} | {k:'dir',x,y}. */
  step(cmd) {
    const dt = PHY.dt, V = this.vac, E = this.eq; this.tick++;
    // --- machine
    V.px = V.x; V.py = V.y; V.pa = V.a;
    let wx = 0, wy = 0;
    if (cmd) {
      if (cmd.k === 'dir') { const q = Math.hypot(cmd.x, cmd.y); if (q > 0.01) { const s = E.speed * Math.min(1, q) / q; wx = cmd.x * s; wy = cmd.y * s; } }
      else { const dx = cmd.x - V.x, dy = cmd.y - V.y, q = Math.hypot(dx, dy); if (q > 0.6) { const s = Math.min(E.speed, q * 11) / q; wx = dx * s; wy = dy * s; } }
    }
    const moving = wx || wy, k = 1 - Math.exp(-dt * (moving ? 14 : 5 / PHY.vacStop));
    V.vx += (wx - V.vx) * k; V.vy += (wy - V.vy) * k; if (!moving && V.vx * V.vx + V.vy * V.vy < 4) V.vx = V.vy = 0;
    V.x += V.vx * dt; V.y += V.vy * dt; this.collide(V, PHY.vacR, 0);
    const sx = V.x - V.px, sy = V.y - V.py, dist = Math.hypot(sx, sy); this.moved += dist; V.wheel += dist;
    if (dist > 0.12) V.a = wrapAngle(V.a + wrapAngle(Math.atan2(sy, sx) - V.a) * (1 - Math.exp(-dt * 13)));
    V.gulp = Math.max(0, V.gulp - dt * 4.5);
    // --- wake everything inside the field
    const R = E.range;
    this.query(V.x, V.y, R + 4, (e) => { if (!e.act && e.st < ST.INTAKE && (e.x - V.x) ** 2 + (e.y - V.y) ** 2 < R * R) { e.act = true; e.dirty = true; this.active.push(e); } });
    const A = this.active, nose = this.intake(), drag = Math.exp(-PHY.drag * dt);
    let w = 0;
    for (let i = 0; i < A.length; i++) {
      const e = A[i]; e.px = e.x; e.py = e.y; e.prot = e.rot;
      if (e.st === ST.INTAKE) { if (this.tick - e.ct >= e.cd) { e.st = ST.GONE; e.act = false; continue; } A[w++] = e; continue; }
      let dx = V.x - e.x, dy = V.y - e.y, d = Math.hypot(dx, dy) || 1e-6;
      const inR = d < R && !this.blocked(V.x, V.y, e.x, e.y);
      if (inR) {
        dx /= d; dy /= d;
        const t = 1 - d / R, contact = d <= PHY.vacR + e.r + PHY.grab, f = Math.min(1.6, Math.sqrt(E.power / e.m));
        const ac = pullAccel(e.m, E.power, t);
        if (!contact) {
          if (e.st !== ST.ATTRACT) e.st = ST.ATTRACT;
          e.vx += dx * ac * dt; e.vy += dy * ac * dt;
          const sw = (PHY.swirlFar + (PHY.swirlNear - PHY.swirlFar) * t) * Math.min(1.8, 0.5 + f) * e.spin; e.vx -= dy * sw * dt * 2; e.vy += dx * sw * dt * 2;
          e.vx *= drag; e.vy *= drag; const q = Math.hypot(e.vx, e.vy); if (q > PHY.maxPull) { e.vx *= PHY.maxPull / q; e.vy *= PHY.maxPull / q; }
          e.av += (e.spin * Math.min(14, q * 0.05 * Math.min(1.5, 0.35 + f)) - e.av) * 0.16;
        } else {
          // Held against the casing: slide round towards the nose while the motor wins it over.
          if (e.st !== ST.SWIRL) { e.st = ST.SWIRL; this.events.push({ k: 'touch', e }); }
          const rel = wrapAngle(V.a - Math.atan2(-dy, -dx)), hold = PHY.vacR + e.r * 0.55, orb = clamp(rel * 9, -7, 7) * Math.min(1, 0.35 + f * 0.5), follow = Math.min(1, 0.42 + 0.5 * f);
          const tx = V.vx * follow + dx * (d - hold) * 12 + dy * orb * hold, ty = V.vy * follow + dy * (d - hold) * 12 - dx * orb * hold, b = 1 - Math.exp(-dt * 16);
          e.vx += (tx - e.vx) * b; e.vy += (ty - e.vy) * b; e.dw += dt; e.av += (e.spin * 2.5 * Math.min(1.5, f) - e.av) * 0.12;
          if (e.dw >= e.need) { this.#capture(e, nose); A[w++] = e; continue; }
        }
      } else { e.st = ST.REST; e.vx *= drag; e.vy *= drag; e.av *= 0.86; }
      // Light separation between moving pieces keeps piles readable.
      const mv = e.vx * e.vx + e.vy * e.vy;
      if (inR || mv > 1) {
        let n = 0;
        this.query(e.x, e.y, 26, (o) => {
          if (o === e || !o.act || n > 6 || o.st >= ST.INTAKE) return; const ax = e.x - o.x, ay = e.y - o.y, q = Math.hypot(ax, ay), min = (e.r + o.r) * 0.66;
          if (q >= min || q < 1e-4) return; n++; const s = ((min - q) / q) * 0.16 * (o.m / (o.m + e.m)); e.x += ax * s; e.y += ay * s;
        });
        e.x += e.vx * dt; e.y += e.vy * dt;
        if (this.collide(e, e.r * 0.7, 0.25)) e.av *= 0.8;
        this.#put(e);
      }
      e.rot += e.av * dt;
      if (!inR && mv <= 1 && Math.abs(e.av) < 0.05) { e.vx = e.vy = e.av = 0; e.px = e.x; e.py = e.y; e.prot = e.rot; e.act = false; continue; }
      A[w++] = e;
    }
    A.length = w;
  }
  #capture(e, nose) {
    e.st = ST.INTAKE; e.ct = this.tick; e.cd = Math.round(60 * clamp(0.13 + e.r * 0.008, 0.15, 0.3)); e.sx = e.x; e.sy = e.y; this.#drop(e);
    this.captured++; this.coins += e.coin; this.vac.gulp = Math.min(1, this.vac.gulp + 0.45 + e.r * 0.02);
    this.events.push({ k: 'capture', e, x: nose.x, y: nose.y });
  }
  get percent() { return this.captured >= this.total ? 100 : Math.min(99, Math.floor((this.captured / this.total) * 100)); }
  get stars() { const p = this.captured / this.total; return p >= 1 ? 3 : p >= 0.9 ? 2 : p >= 0.8 ? 1 : 0; }

  /** Compact exact snapshot: only pieces that ever moved are listed. */
  snapshot() {
    const V = this.vac, n = (v) => Math.round(v * 1e4) / 1e4;
    return { t: this.tick, mv: n(this.moved), v: [V.x, V.y, V.vx, V.vy, V.a, V.wheel], act: this.active.map((e) => e.uid),
      e: this.ents.filter((e) => e.dirty).map((e) => (e.st >= ST.INTAKE ? [e.uid] : [e.uid, e.x, e.y, e.vx, e.vy, e.rot, e.av, e.st, e.dw])) };
  }
  static restore(level, eq, s) {
    const S = new Sim(level, eq), V = S.vac; S.tick = s.t; S.moved = s.mv; [V.x, V.y, V.vx, V.vy, V.a, V.wheel] = s.v; V.px = V.x; V.py = V.y; V.pa = V.a;
    if (!Array.isArray(s.e) || s.v.some((q) => !Number.isFinite(q))) throw new Error('bad snapshot');
    for (const q of s.e) {
      const e = S.ents[q[0]]; if (!e || e.dirty) throw new Error('bad snapshot entity'); e.dirty = true;
      if (q.length === 1) { S.#drop(e); e.st = ST.GONE; S.captured++; S.coins += e.coin; continue; }
      if (q.some((z) => !Number.isFinite(z))) throw new Error('bad snapshot value');
      [, e.x, e.y, e.vx, e.vy, e.rot, e.av, e.st, e.dw] = q; e.px = e.x; e.py = e.y; e.prot = e.rot; S.#put(e);
    }
    for (const u of s.act) { const e = S.ents[u]; if (e && e.st < ST.INTAKE && !e.act) { e.act = true; S.active.push(e); } }
    return S;
  }
}
export { RADIUS };
