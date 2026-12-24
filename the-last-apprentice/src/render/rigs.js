// Creature rigs: animation curves, quadruped and humanoid skeletons, death treatments. Creatures are authored facing right and mirrored.
import { Pix, ik, ease, easeOut, lerp, clamp01, hex, mix, noise } from './pix.js';
import { gait, strideOf, hipBob, boot, hand, shade, shadeHex } from './body.js';
const W2 = Math.PI * 2;
export const EN_ANIMS = { idle: 6, move: 8, attack: 8, cast: 8, hurt: 3, death: 8 };
export function animState(anim, t) {
  const A = { anim, t, s: Math.sin(t * W2), c: Math.cos(t * W2), mv: 0, w: 0, wu: 0, st: 0, hu: 0, die: 0, ca: 0, lx: 0 };
  if (anim === 'move') { A.mv = 1; A.w = t * W2; A.s = Math.sin(t * W2 * 2) * 0.7; }
  if (anim === 'attack' || anim === 'cast') { const S = easeOut((t - 0.5) / 0.13), r = ease((t - 0.72) / 0.28); A.wu = ease(t / 0.45) * (1 - S); A.st = S * (1 - r); A.s *= 0.3; if (anim === 'cast') A.ca = Math.max(A.wu, A.st * 0.8); }
  if (anim === 'hurt') { A.hu = Math.sin(clamp01(t * 0.8 + 0.2) * Math.PI); }
  if (anim === 'death') A.die = ease(t / 0.8);
  return A;
}
export const eye = (g, x, y, c, w) => { g.px(x, y, c); if (w) g.px(x + 1, y, c); };

// s: len,h,br,rx,col,belly,lr(leg radius),st(stride),head(g,A),tail(g,A),over(g,A),foot colour
export function quad(g, A, s) {
  const L = s.len / 2, H = s.h, d = A.die, lung = s.lunge || 7;
  const x0 = A.st * lung - A.wu * 3 - A.hu * 3, y0 = -H - A.s * 0.5 * (1 - d) + A.wu * H * 0.2 - A.st * 1.5 + d * (H - s.br * 0.75);
  const pit = (A.wu * 0.13 - A.st * 0.15 - A.hu * 0.12) * (1 - d) - d * 0.04, ca = Math.cos(pit), sa = Math.sin(pit), at = (x, y) => [x0 + x * ca - y * sa, y0 + x * sa + y * ca];
  const lr = s.lr || 2.2, st = s.st || 6, l1 = s.l1 || H * 0.56, l2 = s.l2 || H * 0.56, lc = s.legc || s.col, fc = s.foot || lc;
  g.stride = strideOf(st);
  const leg = (hx, ph, far, back) => {
    const h = at(hx, s.br * 0.35), q = A.mv ? gait(A.t + ph / W2, st, H * 0.34) : null, wx = q ? q.x : 0, wy = q ? q.y : 0;
    let fx = hx + (s.splay || 0) * (back ? -1 : 1) + wx + (far ? 2 : 0), fy = -wy; if (!A.mv) { if (!back) { fx += A.st * (lung + 5); fy -= A.st * H * 0.35 + A.wu * 1; } else fx -= A.st * 1; }
    fx += d * (back ? -2 : 9); fy = lerp(fy, far ? -4 : -1.4, d); const b = far ? -1.2 : 0, k = ik(h[0], h[1], fx, fy - lr * 0.5, l1, l2, back ? 1 : (s.kneeF || -1));
    g.cap(h[0], h[1], lr * (back ? 1.7 : 1.35), k.jx, k.jy, lr, lc, { b }); g.cap(k.jx, k.jy, lr * 0.95, k.x, k.y, lr * 0.8, lc, { b }); g.ell(k.x + lr * 0.5, k.y + lr * 0.1, lr * 1.35, lr * 0.85, fc, { b });
  };
  if (s.tail) { const q = at(-L, -s.br * 0.2); g.push(q[0], q[1], pit); s.tail(g, A); g.pop(); }
  leg(-L * 0.85, Math.PI, true, true); leg(L * 0.8, 0, true, false);
  g.push(x0, y0, pit); s.body(g, A); g.pop();
  leg(-L * 0.85, 0, false, true); leg(L * 0.8, Math.PI, false, false);
  if (s.over) { g.push(x0, y0, pit); s.over(g, A); g.pop(); }
  const n = at(L, -s.br * 0.5); g.push(n[0], n[1] + d * s.br * 0.5, pit * 0.5 + (s.headRot || 0) - A.wu * 0.18 + A.st * 0.12 + d * 0.5 + A.s * 0.03); s.head(g, A); g.pop();
}

// s: leg, tor(so length), sh(oulder half width), lr, ar, upper/lower arm, robe, legc, boot, armc, skin,
//    atk: slash|thrust|bow|staff|punch|cast, torso(g,A), head(g,A), wep(g,A), off(g,A), back(g,A), rest/arm targets
export function human(g, A, s) {
  const H = s.leg, d = A.die, T = s.tor, hunch = s.hunch || 0, sc = T / 14;
  const bob = A.mv ? hipBob(A.t, H * 0.09) + 0.2 : A.s * 0.5, lunge = (s.lunge || 4) * A.st - A.wu * 2 - A.hu * 3;
  const kneel = d * (H - 4), hip = [lunge * 0.8 - d * 2, -H + kneel - bob * (1 - d) + A.wu * 1 + A.st * 1.2], lean = hunch - A.wu * 0.16 + A.st * 0.28 - A.hu * 0.28 + (A.mv ? 0.06 : 0) + d * (s.fall || -1.15);
  const ca = Math.cos(lean), sa = Math.sin(lean), at = (x, y) => [hip[0] + x * ca - y * sa, hip[1] + x * sa + y * ca];
  const lr = s.lr || 2.6, ar = s.ar || 2.2, ua = s.ua || T * 0.52, la = s.la || T * 0.54, sh = s.sh || 4, stp = s.step || 6;
  const br = lr * 0.38, an = 2.9 * br, seg = (H - an) * 0.525; g.stride = strideOf(stp); // boots scale with the leg; knees stay soft, not crouched
  const leg = (hx, ph, far) => {
    const h = at(hx, 0), q = A.mv ? gait(A.t + ph / W2, stp, H * 0.27) : null, b = far ? -1 : 0, c = s.legc || s.col, sc2 = s.shin || c;
    const fx = hx * 1.5 + (q ? q.x : 0) + (far ? 1 : -1) * (A.wu + A.st) * 2.5 + (far ? A.st * 4 : 0) + d * (far ? 7 : 3), k = ik(h[0], h[1], fx, -(q ? q.y : 0) - an, seg, seg, -1);
    g.cap(h[0], h[1], lr * 1.25, k.jx, k.jy, lr, c, { b }); g.cap(k.jx, k.jy, lr * (s.shin ? 1.05 : 1), k.x, k.y - 1, lr * 0.78, sc2, { b });
    if (!far && lr > 1.9) { g.px(k.jx - lr * 0.5, k.jy, shade(c, -0.32)); g.px(k.jx, k.jy + 0.6, shade(c, -0.32)); }
    boot(g, k.x, k.y, q ? q.a : 0, br, s.boot || '#4a3a36', { b, shaft: s.shaft || 3.2, cuff: s.cuff, strap: s.strap });
  };
  const sN = at(-sh * 0.8, -T * 0.82), sF = at(sh * 0.9, -T * 0.82), ch = at(0, -T * 0.6);
  const R = s.rest || { n: [6, 2], f: [7, -1], a: 0.9 }, wu = A.wu, st = A.st; let n, f, wa = R.a, pull = 0, arrow = false;
  n = [R.n[0], R.n[1] - A.s * 0.5]; f = [R.f[0], R.f[1] - A.s * 0.4]; const sw = A.mv ? Math.cos(A.w) * 3 : 0; n[0] += sw; f[0] -= sw;
  const L = (p, q, k) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
  const kind = A.anim === 'cast' && s.castAs ? s.castAs : s.atk;
  if (kind === 'slash') { n = L(L(n, [-6 * sc, -13 * sc], wu), [13 * sc, 4 * sc], st); f = L(f, [-2, 2], st); wa = lerp(lerp(R.a, -1.0, wu), 2.0, st); }
  else if (kind === 'thrust') { n = L(L(n, [-7 * sc, 0], wu), [16 * sc, -2], st); wa = lerp(lerp(R.a, 1.4, wu), 1.62, st); f = L(f, [9, -3], wu); }
  else if (kind === 'bow') { f = L(f, [12 * sc, -4], Math.max(wu, st)); n = L(L(n, [12 * sc - 10, -4], wu), [-6, -2], st); wa = lerp(R.a, 0, Math.max(wu, st)); pull = 10 * wu; arrow = wu > 0.15; }
  else if (kind === 'staff') { n = L(L(n, [2, -10 * sc], wu), [13 * sc, -2], st); wa = lerp(lerp(R.a, -0.35, wu), 0.95, st); f = L(f, [8, -9 * sc], wu); }
  else if (kind === 'punch') { n = L(L(n, [-7 * sc, -2], wu), [17 * sc, -4], st); f = L(L(f, [8, -7], wu), [-3, 1], st); }
  else if (kind === 'cast') { n = L(L(n, [4, -13 * sc], wu), [14 * sc, -5], st); f = L(L(f, [9, -13 * sc], wu), [15 * sc, -2], st); }
  if (A.hu) { n = L(n, [2, 4], A.hu); f = L(f, [3, 5], A.hu); }
  if (d) { n = L(n, [4, 8], d); f = L(f, [2, 9], d); wa = lerp(wa, 1.6, d); }
  const tg = (p) => [ch[0] + p[0], ch[1] + p[1]];
  const palm = (x, y, b) => hand(g, x, y, ar * 1.02, s.glove || s.skin || '#d9a27c', { b });
  const arm = (S, p, far) => { const q = tg(p), k = ik(S[0], S[1], q[0], q[1], ua, la, 1), b = far ? -1 : 0, c = s.armc || s.col; g.cap(k.jx, k.jy, ar, k.x, k.y, ar * 0.85, s.fore || c, { b }); g.cap(S[0], S[1], ar * 1.3, k.jx, k.jy, ar * 1.02, c, { b }); if (!far && ar > 1.7) g.line(k.jx - 1, k.jy - ar * 0.6, k.jx + 0.6, k.jy, shade(c, -0.3)); if (s.sleeve) { const q = 0.62; g.ell(lerp(k.jx, k.x, q), lerp(k.jy, k.y, q), ar * 1.08, ar * 1.08, s.sleeve, { b }); } palm(k.x, k.y, b); if (s.pad) { g.push(S[0], S[1] - ar * 0.2); s.pad(g, b); g.pop(); } return [k.x, k.y]; };
  if (s.back) { g.push(hip[0], hip[1], lean); s.back(g, A); g.pop(); }
  const wep = (h) => { if (!s.wep) return; g.push(h[0], h[1], wa + lean * 0.3 * (1 - d)); s.wep(g, A, { pull, arrow }); g.pop(); };
  const hf = arm(sF, f, true); if (s.atk === 'bow') wep(hf); if (s.off) { g.push(hf[0], hf[1], lean * 0.4); s.off(g, A); g.pop(); }
  if (!s.robe) { leg(sh * 0.4, 0, true); leg(-sh * 0.35, Math.PI, false); }
  g.push(hip[0], hip[1], lean * (s.robe ? 0.7 : 1)); s.torso(g, A); g.pop();
  const nk = at(s.nx || 0.6, -T); if (s.neck) g.cap(nk[0] - 0.4, nk[1] + 1, ar * 1.05, nk[0] + 0.2, nk[1] - 2.4, ar * 0.95, s.neck, { b: -1.2 }); g.push(nk[0], nk[1], lean * 0.5 + (A.hu ? -0.2 * A.hu : 0) + (s.headRot || 0) + A.s * 0.02 + d * 0.3); s.head(g, A); g.pop();
  const hn = arm(sN, n, false); if (s.atk !== 'bow') { wep(hn); palm(hn[0], hn[1], 0); }
  if (s.front) { g.push(hip[0], hip[1], lean); s.front(g, A); g.pop(); }
}
// tattered robe hem that sways; w = half width at the hem, y = hem offset below the hip
export function robe(g, A, w0, w1, top, y, col, o) {
  const f = A.mv ? Math.sin(A.w) * 2 : A.s * 0.8, n = (o && o.n) || 5, p = [[-w0, top], [w0, top], [w1, y * 0.6]]; for (let i = 0; i <= n; i++) { const x = lerp(w1, -w1, i / n); p.push([x - f * 0.8, y + ((o && o.tat) ? (i % 2 ? -o.tat : 0) : 0)]); } p.push([-w1, y * 0.6]); g.poly(p, col, Object.assign({ bev: 3 }, o));
}

// ---------- death treatments on finished pixels
export function shatter(g, k, gy, seed, size) { // solid bodies break into chunks and drop
  if (k <= 0) return; const s = size || 7, src = g.c.slice(), w = g.w, h = g.h, cx = w / 2; g.c.fill(0); const N = noise(seed || 3, 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = src[y * w + x]; if (!v) continue; const off = (y / s | 0) % 2 * (s >> 1), bx = (x + off) / s | 0, by = y / s | 0, n = N(bx, by), m = N(bx + 40, by); const tt = clamp01(k * 1.5 - (by * s / gy) * 0.35), dx = ((bx * s - cx) * 0.35 + n * 16) * tt, fall = (gy - by * s - s * 0.8 - (m + 0.5) * 5) * tt * tt; const Y = Math.round(y + Math.max(0, fall)), X = Math.round(x + dx); if (Y < h && X >= 0 && X < w) g.c[Y * w + X] = v; }
}
export function dissolve(g, k, seed, col) { // spirits unravel upward into motes
  if (k <= 0) return; const src = g.c.slice(), w = g.w, h = g.h, N = noise(seed || 5, 2), c = col ? hex(col) : 0; g.c.fill(0);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = src[y * w + x]; if (!v) continue; const n = N(x, y) + 0.5, e = k * 1.35 - (1 - y / h) * 0.30; if (n > e) { g.c[y * w + x] = c && n < e + 0.16 ? mix(v, c, 0.7) : v; } else if (n > e - 0.18) { const Y = y - Math.round((e - n) * 60), X = x + Math.round(Math.sin(y * 0.4 + n * 9) * 3); if (Y >= 0 && X >= 0 && X < w) g.c[Y * w + X] = c || v; } }
}
export function melt(g, k, gy) { // soft bodies slump into a puddle
  if (k <= 0) return; const src = g.c.slice(), w = g.w, h = g.h; g.c.fill(0); const sy = 1 - 0.78 * k, sx = 1 + 0.45 * k, cx = w / 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = Math.round((x - cx) / sx + cx), Y = Math.round(gy - (gy - y) / sy); if (X >= 0 && X < w && Y >= 0 && Y < h) { const v = src[Y * w + X]; if (v) g.c[y * w + x] = v; } }
}
export function canvasFor(boss) { return boss ? new Pix(168, 136) : new Pix(100, 84); }
