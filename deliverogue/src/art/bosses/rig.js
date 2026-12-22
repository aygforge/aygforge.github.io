/*
 * BossArt / BossPhaseArt – shared pose system for the ten bosses.
 * A boss is drawn from a pose P that knows the phase (0..2), the running attack and its stage, so every
 * attack gets its own anticipation, active and recovery drawing, and each phase its own body.
 */
import { cos, sin, abs, lerp, max, min, TAU, clamp, ease, hash, round, floor } from "../engine.js";
import { deathPost } from "../anim.js";
export * from "../enemies/rig.js";

/** state -> [frames, fps when looping (0 = follows progress)] */
export const BOSS_ANIM = { idle: [8, 8], walk: [8, 9], turn: [3, 0], intro: [12, 0], warn: [6, 0], act: [6, 12], rec: [4, 0], hit: [3, 0], shift: [12, 0], stagger: [4, 7], defeat: [16, 0], victory: [8, 6] };
/** Attack types whose active stage loops instead of playing once. */
export const LOOPING = new Set(["sweep", "ring", "chase", "dash"]);

export function bossPose(state, f, ph, atk, type) {
  const n = (BOSS_ANIM[state] || BOSS_ANIM.idle)[0], t = (f % n) / n, u = n > 1 ? f / (n - 1) : 0, a = TAU * t;
  const P = { boss: 1, s: state, f, n, t, u, a, ph, atk: atk || "", type: type || "", bob: 0, sx: 1, sy: 1, lean: 0, lx: 0, L: 0, R: 0, lL: 0, lR: 0, aL: 0, aR: 0, arm: 0, ch: 0, br: 0, open: 0, mood: "a", hurt: 0, k: 0, jump: 0, spin: 0, roll: null, tr: 0, d: 0, look: 0, stun: 0, hot: ph * 0.3 };
  const wild = 1 + ph * 0.35;
  switch (state) {
    case "idle": case "victory": P.br = sin(a); P.sy = 1 + 0.022 * wild * sin(a); P.sx = 1 - 0.014 * wild * sin(a); P.aL = 0.07 * wild * sin(a + 0.6); P.aR = 0.07 * wild * sin(a); P.mood = f === 5 && ph === 0 ? "b" : ph === 0 ? "n" : "a"; P.open = ph === 2 ? 0.35 + 0.15 * sin(a) : 0; if (ph === 2) P.lx = (f & 1) * 0.5; break;
    case "walk": P.k = 1; P.L = sin(a); P.R = -P.L; P.lL = max(0, cos(a)); P.lR = max(0, -cos(a)); P.bob = -1.8 * abs(sin(a)); P.lean = 0.05 * sin(a) + 0.03; P.aL = 0.22 * sin(a); P.aR = -0.22 * sin(a); P.br = sin(a); P.open = ph * 0.15; break;
    case "turn": P.sx = [0.8, 0.52, 0.8][f]; P.lean = [-0.05, 0, 0.05][f]; P.bob = -1; P.sy = 1.03; break;
    case "intro": { const q = ease.out(min(1, u * 1.5)); P.bob = 26 * (1 - q); P.sy = u < 0.66 ? 0.8 + 0.25 * q : 1 + 0.05 * sin(a * 2); P.sx = 2 - P.sy; const r = clamp((u - 0.45) / 0.4, 0, 1); P.open = ease.bump(r) > 0.3 ? 1 : 0; P.aL = P.aR = -0.9 * ease.bump(r); P.ch = ease.bump(r); P.mood = u < 0.4 ? "b" : "a"; P.lx = r > 0 && r < 1 ? (f & 1 ? 0.8 : -0.8) : 0; break; }
    case "warn": {
      P.ch = u; const e = ease.out(u), j = u > 0.5 ? (f & 1 ? 0.7 : -0.7) : 0; P.lx = j;
      switch (type) {
        case "cone": P.lean = -0.13 * e; P.sy = 1 + 0.06 * e; P.sx = 1 + 0.05 * e; P.aL = P.aR = -0.35 * e; P.open = u > 0.8 ? 0.5 : 0; P.look = -0.6 * e; break;
        case "sweep": P.lean = -0.15 * e; P.lx = -4 * e + j; P.aL = -0.5 * e; P.aR = 0.3 * e; P.open = u > 0.8 ? 0.5 : 0; P.look = -1 * e; break;
        case "circles": P.aL = P.aR = -0.75 * e; P.sy = 1 - 0.05 * e; P.look = -0.4 * e; P.open = 0.2; break;
        case "rain": P.aL = P.aR = -1 * e; P.lean = -0.05 * e; P.sy = 1 - 0.09 * e; P.sx = 1 + 0.07 * e; P.look = -1 * e; P.open = 0.3 * e; break;
        case "slam": P.aL = P.aR = -1 * e; P.sy = u < 0.55 ? 1 - 0.12 * u * 2 : 1.08; P.sx = 2 - P.sy; P.bob = u > 0.55 ? -10 * ease.out((u - 0.55) / 0.45) : 0; P.jump = u > 0.55 ? 1 : 0; break;
        case "dash": P.lean = -0.16 * e; P.sy = 1 - 0.12 * e; P.sx = 1 + 0.09 * e; P.aL = P.aR = 0.5 * e; P.lx = -5 * e + j; P.L = 0.8 * e; P.R = -0.8 * e; break;
        case "ring": P.lean = -0.1 * e; P.aL = 0.7 * e; P.aR = -0.8 * e; P.sx = 1 - 0.1 * e; P.sy = 1 - 0.04 * e; break;
        case "chase": P.aL = -0.4 * e; P.aR = -1 * e; P.lean = 0.04 * e; break;
        case "wave": P.aR = -0.9 * e; P.aL = 0.4 * e; P.lean = -0.12 * e; P.look = 0.3; break;
        case "disc": P.aR = -0.95 * e; P.aL = -0.2 * e; P.lean = -0.14 * e; P.lx = -3 * e + j; break;
        case "lines": P.aL = P.aR = 0.95 * e; P.sy = 1 - 0.1 * e; P.sx = 1 + 0.07 * e; P.lean = 0.05 * e; P.look = 0.5; break;
        default: P.aL = P.aR = -0.8 * e; P.open = 0.5 * e; P.look = -0.7 * e; P.sy = 1 + 0.04 * e;
      }
      break;
    }
    case "act": {
      const q = LOOPING.has(type) ? 1 : ease.out(min(1, u * 2.4)), r = LOOPING.has(type) ? 0 : clamp((u - 0.5) * 2, 0, 1); P.ch = 1 - 0.6 * r; P.open = 1 - 0.4 * r; P.lx = f & 1 ? 0.6 : -0.6; P.act = 1;
      switch (type) {
        case "cone": P.lean = lerp(-0.13, 0.14, q) * (1 - r * 0.4); P.lx += 4 * q; P.aL = P.aR = 0.35 * q; P.look = 0.8 * q; P.sx = 1.03; P.sy = 0.97; break;
        case "sweep": P.lean = 0.1 + 0.05 * sin(a); P.lx += 3 * sin(a); P.look = 0.8; P.aL = 0.3; P.aR = 0.3; break;
        case "circles": P.aL = P.aR = lerp(-0.75, 0.8, q); P.sy = 1 - 0.1 * ease.bump(q); P.sx = 2 - P.sy; P.look = 0.6; break;
        case "rain": P.aL = P.aR = -1 + 0.2 * r; P.sy = 1.08 - 0.06 * r; P.sx = 0.96; P.bob = -3 * (1 - r); P.look = -1; break;
        case "slam": P.aL = P.aR = lerp(-1, 1, q); P.bob = q < 1 ? -10 * (1 - q) : 0; P.sy = 1 - 0.18 * (1 - r) * q; P.sx = 1 + 0.13 * (1 - r) * q; P.look = 0.7; break;
        case "dash": P.lean = 0.26; P.k = 2; P.L = sin(a); P.R = -P.L; P.lL = max(0, cos(a)); P.lR = max(0, -cos(a)); P.bob = -2.4 * abs(sin(a)); P.aL = -0.2 + 0.4 * sin(a); P.aR = 0.75; P.roll = a; break;
        case "ring": P.spin = a; P.k = 2; P.aL = 0.05; P.aR = 0.05; P.bob = -2 - sin(a * 2); break;
        case "chase": P.aL = -0.5 + 0.35 * sin(a); P.aR = -0.6 + 0.35 * cos(a); P.br = sin(a); P.lean = 0.05 * sin(a); break;
        case "wave": P.aR = lerp(-0.9, 1, q); P.aL = 0.4 - 0.6 * q; P.lean = lerp(-0.12, 0.16, q); P.lx += 4 * q; break;
        case "disc": P.aR = lerp(-0.95, 0.75, q); P.aL = -0.2; P.lean = lerp(-0.14, 0.18, q) * (1 - r * 0.5); P.lx += 4 * q; break;
        case "lines": P.aL = P.aR = lerp(0.95, -0.8, q); P.sy = 1 + 0.08 * ease.bump(q); P.look = 0; break;
        default: P.aL = P.aR = -1; P.look = -0.3; P.sy = 1 + 0.05 * (1 - r);
      }
      break;
    }
    case "rec": P.mood = "t"; P.aL = P.aR = 0.45 * (1 - u); P.sy = 0.95 + 0.05 * u; P.sx = 1.03 - 0.03 * u; P.br = sin(u * 6); P.open = 0.35; P.lean = 0.05 * (1 - u); break;
    case "hit": P.mood = "h"; P.hurt = 1 - u * 0.6; P.lean = -0.1 * P.hurt; P.lx = -3 * P.hurt; P.sx = 1.05 - 0.05 * u; P.sy = 0.94 + 0.06 * u; P.open = 0.8; P.aL = P.aR = -0.3 * P.hurt; break;
    case "stagger": P.mood = "t"; P.lean = 0.06 * sin(a); P.br = sin(a); P.sy = 0.95; P.open = 0.4; P.aL = P.aR = 0.35; break;
    case "shift": { // phase change: buckle, build pressure, burst open in the new form
      P.tr = u; if (u < 0.5) { const q = u * 2; P.ph = ph - 1; P.mood = "h"; P.sy = 1 - 0.14 * ease.out(q); P.sx = 1 + 0.09 * q; P.aL = P.aR = 0.6 * q; P.lx = (f & 1 ? 1.4 : -1.4) * q; P.lean = -0.06; P.ch = q; P.open = 0.5; P.hot = (ph - 1) * 0.3 + q * 0.3; } else { const q = (u - 0.5) * 2; P.mood = "a"; P.sy = 1 + 0.13 * ease.bump(min(1, q * 1.3)); P.sx = 1 - 0.05 * ease.bump(q); P.aL = P.aR = -1 * (1 - ease.in(q)); P.open = 1 - q * 0.5; P.ch = 1 - q; P.bob = -5 * ease.bump(min(1, q * 1.6)); P.look = -0.6 * (1 - q); } break; }
    case "defeat": { P.mood = u < 0.45 ? "h" : "d"; P.d = u; P.hurt = 1; const q = min(1, u / 0.45); P.lx = (f & 1 ? 1.6 : -1.6) * (1 - max(0, u - 0.6) * 2.5); P.lean = -0.1 * q; P.sy = 1 - 0.1 * q; P.aL = P.aR = -0.5 * (1 - q) + 0.5 * q; P.open = 0.8; P.ch = q; break; }
  }
  return P;
}
/** Boss body transform: like body() but around the pelvis. */
export function bbody(p, P, o = {}) { p.tr(P.lx, P.bob); p.rot(P.lean * (o.k || 1)); p.sc(P.sx, P.sy); return p; }
/** Arm angle helper: v -1 overhead .. 0 rest .. 1 forward/down strike. */
export const reach = (v, rest, up, hit) => (v < 0 ? lerp(rest, up, min(1, -v)) : lerp(rest, hit, min(1, v)));
/** Glowing fissures over a part: poly-lines with a hot core. */
export function cracks(p, on, L, col = "#ff9a2a", core = "#ffe9a0") { for (const q of L) for (let i = 0; i + 3 < q.length; i += 2) { p.line(q[i], q[i + 1], q[i + 2], q[i + 3], i ? col : core, { on }); if (q.length > 4 && i === 0) p.line(q[0] + 1, q[1], q[2] + 1, q[3], col, { on }); } }
/** Little flames along a line. */
export function flames(p, P, x0, y0, x1, y1, n, h, o = {}) { for (let i = 0; i < n; i++) { const q = n > 1 ? i / (n - 1) : 0.5, x = lerp(x0, x1, q), y = lerp(y0, y1, q), k = h * (0.55 + 0.45 * hash(i, P.f, 7)) * (o.arch ? 1 - abs(q - 0.5) : 1), s = sin(P.a + i * 1.7) * 1.6, w = o.w || 2.6; p.poly([x - w, y + 1, x - w * 0.6 + s * 0.4, y - k * 0.5, x + s, y - k, x + w * 0.7 + s * 0.3, y - k * 0.45, x + w, y + 1], (o.c || "#ff7a1e") + "/f", { sm: 1, puff: 1.6 }); p.poly([x - w * 0.5, y + 1, x + s * 0.6, y - k * 0.6, x + w * 0.5, y + 1], (o.c2 || "#ffd84a") + "/e", { nl: 1 }); } }
/** Bosses registry. */
export const BOSSES = {};
export function boss(short, o) { BOSSES[short] = Object.assign({ w: 236, h: 178, die: "crumble" }, o); }
/** Pixel-level defeat: shaking body first, then the boss specific break-up. */
export function defeatPost(style, u) { const k = clamp((u - 0.42) / 0.58, 0, 1); return k <= 0 ? null : deathPost(style, k); }
