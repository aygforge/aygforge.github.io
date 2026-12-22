/*
 * AnimationController – pose generation, faces and death effects.
 * A creature is redrawn for every frame from a pose (P), never just rotated or scaled as a bitmap.
 */
import { TAU, abs, clamp, cos, ease, floor, hash, lerp, max, min, pack, packHex, round, sin } from "./engine.js";

/** state -> [frame count, frames per second (0 = driven by gameplay progress), loops] */
export const ANIM = {
  idle: [6, 7, 1], walk: [8, 11, 1], alert: [4, 11, 0], windup: [5, 0, 0], attack: [6, 0, 0], recover: [4, 0, 0],
  hit: [3, 0, 0], stun: [6, 9, 1], death: [8, 0, 0], special: [6, 10, 1], return: [8, 9, 1],
};
export const STATES = Object.keys(ANIM);

/** Build the pose for a state frame. `style` tweaks the generic motion (see EnemyArt definitions). */
export function pose(state, f, style = {}) {
  const n = (ANIM[state] || ANIM.idle)[0], t = (f % n) / n, u = n > 1 ? f / (n - 1) : 0, a = TAU * t;
  const P = { s: state, f, n, t, u, a, bob: 0, sx: 1, sy: 1, lean: 0, lx: 0, L: 0, R: 0, lL: 0, lR: 0, arm: 0, ch: 0, br: 0, mood: "a", open: 0, d: 0, hurt: 0, k: 0, jump: 0 };
  const gait = style.gait || "step", amp = style.amp == null ? 1 : style.amp, LE = style.lean == null ? 0.08 : style.lean;
  switch (state) {
    case "idle":
      P.br = sin(a); P.sy = 1 + 0.025 * sin(a); P.sx = 1 - 0.018 * sin(a); P.mood = f === 4 && style.blink !== 0 ? "b" : "n"; P.arm = 0.06 * sin(a); if (gait === "float" || gait === "fly") P.bob = -2 - 1.6 * sin(a); break;
    case "walk": case "return": {
      P.mood = state === "walk" ? "a" : "n"; P.L = sin(a); P.R = -P.L; P.lL = max(0, cos(a)); P.lR = max(0, -cos(a)); P.lean = LE * (state === "walk" ? 1 : 0.5); P.k = 1;
      if (gait === "step") { P.bob = -1.7 * amp * abs(sin(a)); P.arm = 0.25 * sin(a); P.sy = 1 + 0.03 * cos(2 * a); }
      else if (gait === "hop") { const j = abs(sin(a / 1)); P.bob = -6.5 * amp * j; P.sy = lerp(0.84, 1.1, min(1, j * 1.8)); P.sx = 2 - P.sy; P.jump = j; }
      else if (gait === "slime") { P.sy = 1 + 0.13 * amp * sin(a); P.sx = 1 - 0.13 * amp * sin(a); P.lx = 1.5 * cos(a); }
      else if (gait === "float" || gait === "fly") { P.bob = -3 - 2 * amp * sin(a); P.lean = LE * 1.2; }
      else if (gait === "heavy") { P.bob = -1.2 * abs(sin(a)); P.lean = LE * 0.5 + 0.05 * sin(a); P.arm = 0.2 * sin(a); }
      else if (gait === "glide") { P.bob = -0.6 * abs(sin(a)); P.lean = LE * 1.6; }
      break;
    }
    case "alert": P.mood = "w"; P.bob = -4 * ease.bump(u); P.sy = 1 + 0.1 * ease.bump(u); P.sx = 1 - 0.06 * ease.bump(u); P.open = 0.6 * ease.bump(u); break;
    case "windup": P.ch = u; P.mood = "a"; P.arm = -ease.out(u); P.lean = -0.13 * ease.out(u); P.lx = -2.4 * ease.out(u); P.sy = 1 - 0.09 * u; P.sx = 1 + 0.07 * u; if (u > 0.55) P.lx += f & 1 ? 0.5 : -0.5; P.open = 0.35 * u; break;
    case "attack": { const g = clamp(u * 2.2, 0, 1), r = clamp((u - 0.55) / 0.45, 0, 1); P.ch = 1 - u; P.mood = "a"; P.arm = lerp(-1, 1, ease.out(g)) * (1 - 0.35 * r); P.lean = lerp(-0.12, 0.24, ease.out(g)) * (1 - 0.6 * r); P.lx = lerp(-2, 5, ease.out(g)) * (1 - 0.6 * r); P.sx = 1 + 0.09 * ease.bump(g); P.sy = 1 - 0.07 * ease.bump(g); P.open = 1 - 0.5 * r; P.L = 0.7; P.R = -0.7; break; }
    case "recover": P.mood = "t"; P.arm = 0.65 * (1 - u); P.lean = 0.12 * (1 - u); P.sy = 0.95 + 0.05 * u; P.open = 0.3; P.br = 1; P.lx = 1.5 * (1 - u); break;
    case "hit": P.mood = "h"; P.hurt = 1 - u * 0.6; P.lean = -0.2 * P.hurt; P.lx = -2.5 * P.hurt; P.sx = 1.1 - 0.1 * u; P.sy = 0.88 + 0.12 * u; P.open = 0.8; P.arm = -0.4 * P.hurt; break;
    case "stun": P.mood = "s"; P.lean = 0.09 * sin(a); P.br = sin(a); P.sy = 0.96; P.arm = -0.15; P.open = 0.4; P.stun = 1; break;
    case "death": P.mood = f < 2 ? "h" : "d"; P.d = u; P.hurt = 1; P.lean = -0.2 * min(1, u * 3); P.bob = -3.5 * ease.bump(min(1, u * 2.6)); P.lx = -2.5 * min(1, u * 3); P.open = 0.9; P.arm = -0.6; P.sy = f === 0 ? 0.86 : 1; P.sx = f === 0 ? 1.12 : 1; break;
    case "special": P.mood = "a"; P.ch = 0.5 + 0.5 * sin(a); P.arm = 0.7 + 0.2 * sin(a); P.k = 1; P.lean = 0.16; P.L = 0.8; P.R = -0.8; P.open = 0.7; if (gait === "float" || gait === "fly") P.bob = -4; break;
  }
  if (style.fx) style.fx(P);
  return P;
}
/** Apply the pose's body transform. Shapes drawn afterwards move, lean and squash with the body. */
export function body(p, P, o = {}) { const k = o.k == null ? 1 : o.k; p.tr(P.lx * k, P.bob * k); if (o.py) p.tr(0, -o.py); p.rot(P.lean * k); p.sc(lerp(1, P.sx, k), lerp(1, P.sy, k)); if (o.py) p.tr(0, o.py); return p; }

/* ------------------------------ faces ------------------------------ */
const K = "#1b1220";
/**
 * Eye of width s at local x,y (centre). mood: n neutral, a angry, h hurt, d dead, s stunned, b blink, w wide, y happy, t tired, e evil glow.
 * inner: +1 when the nose is to the right of the eye, -1 when to the left.
 */
export function eye(p, x, y, s, mood, inner = 1, o = {}) {
  const [cx, cy] = p.at(x, y), f = p.flip, h = o.h || s + 1, X = round(cx - s / 2), Y = round(cy - h / 2), ink = packHex(o.k || K), w = packHex(o.w || "#fff8ec"), sh = packHex(o.ws || "#d9cfe0"), ir = packHex(o.c || o.k || K), hi = packHex(o.hi || "#ffffff");
  const put = (ix, iy, c) => { if (f < 0) ix = s - 1 - ix; const a = X + ix, b = Y + iy; if (a < 0 || b < 0 || a >= p.w || b >= p.h) return; const i = b * p.w + a; if (!p.I[i]) { if (o.in !== 0) return; p.I[i] = p.n || 1; } p.C[i] = c; if (p.OA) p.OA[i] = 0; };
  const inR = inner > 0;
  if (mood === "b") { const m = floor(h / 2); for (let i = 0; i < s; i++) put(i, m, ink); return; }
  if (mood === "y") { const m = floor(h / 2); for (let i = 0; i < s; i++) put(i, m + (i === 0 || i === s - 1 ? 1 : 0), ink); return; }
  if (mood === "h") { const m = floor(h / 2), q = max(1, floor(s / 2)); for (let d = -q; d <= q; d++) { const i = inR ? s - 1 - abs(d) : abs(d); put(i, m + d, ink); put(i + (inR ? -1 : 1), m + d, s > 3 ? ink : 0 || ink); } return; }
  if (mood === "d") { for (let i = 0; i < s; i++) { const j = round((i * (h - 1)) / max(1, s - 1)); put(i, j, ink); put(s - 1 - i, j, ink); } return; }
  const cut = (i, j) => s > 3 && (i === 0 || i === s - 1) && (j === 0 || j === h - 1);
  for (let j = 0; j < h; j++) for (let i = 0; i < s; i++) if (!cut(i, j)) put(i, j, j === 0 && s > 2 && mood !== "w" ? sh : w);
  if (mood === "s") { const m = floor(h / 2), c = floor(s / 2); for (let j = 0; j < h; j++) for (let i = 0; i < s; i++) { if (cut(i, j)) continue; const r = Math.hypot(i - c, j - m); if (round(r + (o.f || 0)) % 2 === 0) put(i, j, ir); } return; }
  const pw = mood === "w" ? max(1, floor(s / 3)) : max(1, Math.ceil(s / 2)), phh = mood === "w" ? max(1, floor(h / 3)) : max(2, Math.ceil(h * 0.6)), lx = o.lx == null ? 0.75 : o.lx, ox = clamp(round((s - pw) * lx), 0, s - pw), oy = clamp(round((h - phh) * (o.ly == null ? 0.6 : o.ly)), 0, h - phh);
  for (let j = 0; j < phh; j++) for (let i = 0; i < pw; i++) put(ox + i, oy + j, ir);
  if (o.c && pw > 1) for (let j = 1; j < phh; j++) put(ox + (pw > 2 ? 1 : pw - 1), oy + j, ink);
  if (pw > 1 && phh > 1) put(ox, oy, hi);
  if (mood === "a" || mood === "e") { for (let i = 0; i < s; i++) { const q = inR ? i : s - 1 - i, j = floor((q * (s > 3 ? 2 : 1.35)) / max(1, s - 1)); for (let z = -1; z <= j - 1; z++) put(i, z, o.lid ? packHex(o.lid) : ink); put(i, j - 1, ink); if (s > 4) put(i, j, ink); } }
  if (mood === "t") for (let i = 0; i < s; i++) { put(i, 0, o.lid ? packHex(o.lid) : ink); put(i, 1, ink); }
}
/** Both eyes, facing right by default (gap = distance between centres). */
export function eyes(p, x, y, gap, s, mood, o = {}) { eye(p, x - gap / 2, y, o.s2 || s, mood, 1, o); eye(p, x + gap / 2, y, s, mood, -1, o); }
/** Mouth of pixel width w. kinds: n line, g grin with teeth, o round, y yell, f frown, k smirk with fang, z zigzag, h hurt */
export function mouth(p, x, y, w, kind, o = {}) {
  const [cx, cy] = p.at(x, y), f = p.flip, X = round(cx - w / 2), Y = round(cy), ink = packHex(o.k || K), red = packHex(o.r || "#a8283c"), tng = packHex("#ef6d6d"), tee = packHex(o.t || "#fff6e2");
  const put = (i, j, c) => { if (f < 0) i = w - 1 - i; const a = X + i, b = Y + j; if (a < 0 || b < 0 || a >= p.w || b >= p.h) return; const q = b * p.w + a; if (!p.I[q]) return; p.C[q] = c; if (p.OA) p.OA[q] = 0; };
  const H = o.h || max(2, round(w * 0.55));
  switch (kind) {
    case "n": for (let i = 0; i < w; i++) put(i, 0, ink); break;
    case "f": for (let i = 0; i < w; i++) put(i, i === 0 || i === w - 1 ? 1 : 0, ink); break;
    case "k": for (let i = 0; i < w; i++) put(i, i > w - 2 ? -1 : 0, ink); put(w - 3, 1, tee); if (w > 6) put(1, 1, tee); break;
    case "z": case "h": for (let i = 0; i < w; i++) put(i, i & 1, ink); break;
    case "g": for (let i = 0; i < w; i++) { put(i, 0, ink); put(i, 1, i === 0 || i === w - 1 ? ink : (o.sharp && (i & 1)) ? red : tee); if (H > 3) put(i, 2, i === 0 || i === w - 1 ? ink : o.sharp && !(i & 1) ? red : tee); put(i, H > 3 ? 3 : 2, i > 0 && i < w - 1 ? ink : 0 || ink); } put(0, -1, ink); put(w - 1, -1, ink); break;
    case "o": case "y":
      for (let j = 0; j < H; j++) for (let i = 0; i < w; i++) {
        const e = (i === 0 || i === w - 1) && (j === 0 || j === H - 1); if (e) continue;
        const bd = i === 0 || i === w - 1 || j === 0 || j === H - 1;
        put(i, j, bd ? ink : kind === "y" && j === 1 ? (o.sharp && (i & 1) ? red : tee) : j >= H - 2 ? tng : red);
      }
      break;
  }
}
/** Dizzy stars that orbit a stunned head. */
export function dizzy(p, P, x, y, r = 9) { if (!P.stun) return; for (let i = 0; i < 3; i++) { const a = P.a + (i * TAU) / 3, X = x + cos(a) * r, Y = y + sin(a) * r * 0.32, c = i === 1 ? "#fff3b0" : "#ffd23f"; p.px(X, Y, c); p.px(X, Y, c, 1, 0); p.px(X, Y, c, -1, 0); p.px(X, Y, "#fff9dc", 0, -1); p.px(X, Y, c, 0, 1); } }

/* ------------------------------ death / phase post effects (pixel level) ------------------------------ */
const G = (h, ay) => min(h - 1, ay - 1);
/** Move whole blocks by integer offsets so shards stay solid. mv(bx,by,r,out) sets out.dx/out.dy or out.skip. */
function blocks(px, w, h, p, id, mv) {
  const o = new Uint32Array(w * h), g = G(h, p.ay), seen = new Map(), e = { dx: 0, dy: 0, skip: false };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = px[y * w + x]; if (!(c >>> 24)) continue;
    const [bx, by] = id(x, y), k = bx * 512 + by; let q = seen.get(k);
    if (!q) { e.dx = e.dy = 0; e.skip = false; mv(x, y, hash(bx, by, 1), hash(bx, by, 2), e, g); q = { dx: round(e.dx), dy: round(e.dy), skip: e.skip }; seen.set(k, q); }
    if (q.skip) continue;
    const nx = x + q.dx, ny = min(g, y + q.dy); if (nx >= 0 && nx < w && ny >= 0) o[ny * w + nx] = c;
  }
  return o;
}
/** Inverse mapped warp: src(x,y,s) writes the source pixel to s. */
function warp(px, w, h, src) { const o = new Uint32Array(w * h), s = [0, 0]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { src(x, y, s); const X = round(s[0]), Y = round(s[1]); if (X >= 0 && X < w && Y >= 0 && Y < h) o[y * w + x] = px[Y * w + X]; } return o; }
export const DEATH = {
  /** columns sag into a puddle */
  melt(px, w, h, p, k) { const g = G(h, p.ay); return warp(px, w, h, (x, y, s) => { const q = max(0.12, 1 - k * (0.84 + 0.12 * sin(x * 0.9))), dy = g - y; s[1] = g - dy / q; const t = 1 - clamp(dy / (h * 0.5 * q + 2), 0, 1); s[0] = p.ax + (x - p.ax) / (1 + 0.6 * k * t); }); },
  /** falls apart into crumbs that pile up on the floor */
  crumble(px, w, h, p, k) { return blocks(px, w, h, p, (x, y) => [floor((x + (floor(y / 4) & 1) * 2) / 5), floor(y / 4)], (x, y, r, r2, e, g) => { const d = clamp(k * 1.9 - ((g - y) / h) * 0.7 - r * 0.45, 0, 1); e.dx = (x - p.ax) * 0.35 * d + (r2 - 0.5) * 16 * d; e.dy = d * d * (g - y + 3) - 6 * ease.bump(d) * r2; e.skip = k > 0.78 && r2 < (k - 0.78) * 3.4; }); },
  /** bursts into droplets */
  pop(px, w, h, p, k) { const cx = p.ax, cy = p.ay - h * 0.36; return blocks(px, w, h, p, (x, y) => [floor(x / 4), floor(y / 4)], (x, y, r, r2, e) => { const q = ease.out(k) * (0.7 + r * 0.8); e.dx = (x - cx) * q; e.dy = (y - cy) * q + 30 * k * k * r2; e.skip = r2 < k * 0.72; }); },
  /** hard shards fly apart */
  shatter(px, w, h, p, k) { const cx = p.ax, cy = p.ay - h * 0.3; return blocks(px, w, h, p, (x, y) => [floor((x + floor(y / 3)) / 8), floor((y - floor(x / 4)) / 7)], (x, y, r, r2, e, g) => { const a = Math.atan2(y - cy, x - cx) + (r - 0.5) * 0.8, v = 17 * ease.out(k) * (0.5 + r); e.dx = cos(a) * v; e.dy = sin(a) * v * 0.6 + (g - y) * k * k * (0.7 + 0.4 * r2); e.skip = k > 0.72 && r < (k - 0.72) * 3.4; }); },
  /** vanishes in a dissolving puff */
  poof(px, w, h, p, k) { return blocks(px, w, h, p, (x, y) => [x >> 1, y >> 1], (x, y, r, r2, e) => { e.dy = -12 * k * r; e.dx = sin(y * 0.4 + k * 5) * 3 * k; e.skip = r2 < k * 1.1; }); },
  /** cut in two, halves slide apart */
  split(px, w, h, p, k) { const my = p.ay - h * 0.3; return blocks(px, w, h, p, (x, y) => [y < my + (x - p.ax) * 0.45 ? 1 : 2, k > 0.72 ? floor(x / 3) * 40 + floor(y / 3) : 0], (x, y, r, r2, e) => { const t = y < my + (x - p.ax) * 0.45; e.dx = (t ? 11 : -4) * ease.out(k); e.dy = t ? 24 * k * k : 5 * k * k; e.skip = k > 0.72 && r2 < (k - 0.72) * 3.8; }); },
  /** air escapes: sinks and wobbles flat */
  deflate(px, w, h, p, k) { const g = G(h, p.ay), q = 1 - 0.84 * ease.out(k); return warp(px, w, h, (x, y, s) => { s[1] = g - (g - y) / q; s[0] = p.ax + (x - p.ax - sin(s[1] * 0.4 + k * 9) * 2.4 * k) / (1 + 0.18 * k); }); },
};
export function deathPost(style, u) { const k = clamp((u - 0.22) / 0.78, 0, 1), fn = DEATH[style] || DEATH.crumble; return k > 0 ? (px, w, h, p) => fn(px, w, h, p, k) : null; }
