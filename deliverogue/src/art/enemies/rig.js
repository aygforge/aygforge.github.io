/* Shared rig parts for EnemyArt / EliteArt / BossArt. All coordinates: 1 unit = 1 art pixel, (0,0) = ground contact, y up is negative, facing right. */
import { cos, sin, abs, lerp, max, min, TAU, clamp, ease, hash, round, floor } from "../engine.js";
import { body, eye, eyes, mouth, dizzy } from "../anim.js";
export { cos, sin, abs, lerp, max, min, TAU, clamp, ease, hash, round, floor, body, eye, eyes, mouth, dizzy };

/** Two jointed walking legs. hip height h, stance width s. Back leg first. */
export function legs(p, P, o) {
  const h = o.h || 8, s = o.s || 4, st = o.st || 5, r = o.r || 1.8, m = o.m, sh = o.shoe, sz = o.sz || 3, x0 = o.x || 0, up = o.up || 4, by = P.bob || 0;
  const one = (x, sw, lf, tn) => {
    const fx = x + sw * st, fy = -lf * up - (o.fy || 1.4), hx = x + P.lx * 0.6, hy = -h + by * 0.8, kx = (hx + fx) / 2 + 1.4, ky = (hy + fy) / 2 - 0.4;
    const id = p.limb(hx, hy, kx, ky, r, r * 0.95, m, { t: tn, nl: 1 }); p.limb(kx, ky, fx, fy, r * 0.95, r * 0.85, m, { id, t: tn });
    if (sh) { p.push().tr(fx, fy).rot(lf * 0.5 * (sw < 0 ? 1 : -0.4)); p.ell(sz * 0.32, 0, sz, sz * 0.6, sh, { t: tn, n: 2.6 }); if (o.sole) p.box(sz * 0.32, sz * 0.5, sz * 1.8, 1, o.sole, { t: tn, bv: 0 }); p.pop(); }
  };
  if (o.only !== 1) one(-s, P.L, P.lL, (o.tn || 0) - 0.9);
  if (o.only !== 0) one(s, P.R, P.lR, o.tn || 0);
}
/** Arm from shoulder, angle in radians (0 = right, -PI/2 = up), bend adds elbow. Returns hand position [x,y,angle]. */
export function arm(p, x, y, a, len, m, o = {}) {
  const b = o.bend == null ? 0.5 : o.bend, r = o.r || 1.8, l1 = len * 0.5, ex = x + cos(a + b) * l1, ey = y + sin(a + b) * l1, hx = ex + cos(a - b) * l1, hy = ey + sin(a - b) * l1;
  const id = p.limb(x, y, ex, ey, r * 1.05, r, m, { t: o.t || 0 }); p.limb(ex, ey, hx, hy, r, r * 0.9, m, { id, t: o.t || 0 });
  if (o.hand) p.ell(hx + cos(a - b) * 0.8, hy + sin(a - b) * 0.8, o.hr || r * 1.35, o.hr || r * 1.35, o.hand, { t: o.t || 0 });
  return [hx, hy, a - b];
}
/** Weapon helper: draws fn in a frame whose x axis points along angle a from (x,y). */
export function held(p, h, da, fn) { p.push().tr(h[0], h[1]).rot(h[2] + (da || 0)); fn(p); p.pop(); }
/** Common swing: arm angle from the pose's `arm` value (-1 wound back .. 1 struck). */
export const swing = (P, rest, back, hit) => (P.arm < 0 ? lerp(rest, back, min(1, -P.arm)) : lerp(rest, hit, min(1, P.arm)));
/** Waving ribbon / scarf / tail. */
export function ribbon(p, P, x, y, len, m, o = {}) {
  const n = 6, pts = [], a0 = o.a == null ? Math.PI : o.a, w = o.w || 1.6, sp = o.sp || 1, fl = (o.fl || 1.6) * (P.k ? 1.4 : 0.8);
  for (let i = 0; i <= n; i++) { const t = i / n, q = sin(P.a * sp + t * 4 + (o.ph || 0)) * fl * t; pts.push(x + cos(a0) * len * t - sin(a0) * q, y + sin(a0) * len * t + cos(a0) * q + (o.g || 0) * t * t); }
  return p.tube(pts, w, o.w1 == null ? w * 0.6 : o.w1, m, o);
}
/** Motion streaks behind fast creatures. */
export function streaks(p, P, x, y, h, col = "#ffffff", n = 3) { for (let i = 0; i < n; i++) { const yy = y - (h * i) / n, l = 5 + hash(i, P.f) * 7; p.box(x - l / 2 - hash(i, P.f, 2) * 4, yy, l, 1, col, { a: 0.55, bv: 0 }); } }
/** Charge glints gathering at a point during wind-up. */
export function charge(p, P, x, y, col, r = 9) { if (P.s !== "windup" && P.s !== "special") return; const c = P.ch; for (let i = 0; i < 5; i++) { const a = i * 1.257 + P.f * 0.7, d = r * (1.15 - c) + 1; p.px(x + cos(a) * d, y + sin(a) * d, col); } if (c > 0.4) p.ell(x, y, 1 + 2.4 * c, 1 + 2.4 * c, col + "/e", { a: 0.85 }); p.glow(x, y, 6 + 10 * c, col, 0.55 * c); }
/** Soft steam puffs rising from a point (visual frame-loop). */
export function puffs(p, P, x, y, n = 3, o = {}) { for (let i = 0; i < n; i++) { const t = (P.t + i / n + (o.ph || 0)) % 1, r = (o.r || 2.2) * (0.5 + t * 0.9); p.ell(x + sin(t * 5 + i) * 2 * (o.sw == null ? 1 : o.sw) + (o.dx || 0) * t, y - t * (o.h || 10), r, r * 0.85, o.c || "#f4f0ff", { a: (o.al || 0.75) * (1 - t) }); } }
/** Drip hanging from an edge: grows and falls with the loop. */
export function drip(p, P, x, y, m, ph = 0, l = 4) { const t = (P.t + ph) % 1, k = min(1, t * 1.6); p.limb(x, y, x, y + l * k, 1.5, 1.2 + k * 0.4, m, { nl: 1 }); if (t > 0.65) p.ell(x, y + l + (t - 0.65) * 14, 1.1, 1.5, m, { nl: 1 }); }
export const moodMouth = (P, rest = "k") => (P.s === "attack" || P.s === "special" ? "y" : P.s === "hit" || P.s === "death" ? "o" : P.s === "stun" ? "z" : P.s === "alert" ? "o" : P.s === "windup" ? "g" : P.s === "idle" ? rest : "g");
/** Registry */
export const DEFS = {};
export function def(short, o) { DEFS[short] = Object.assign({ w: 72, h: 64, die: "crumble", gait: "step" }, o); }
