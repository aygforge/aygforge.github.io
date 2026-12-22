/*
 * Lettering engine: the DeliveRogue and AYG Forge logos are drawn from signed distance fields, one pixel at a time.
 * No font is involved. Every letter is a small union/difference of boxes and polygons that is then extruded, bevelled,
 * banded and outlined.
 */
import { Pix, uiCache, putPixels, pack, hexRGB, mix, canvas, hash, sin, cos, TAU } from "./engine.js";
import * as S from "./icons/sym.js";
const { min, max, hypot, abs } = Math;
/* box with one radius per corner: tl, tr, br, bl */
const rr = (x, y, x0, y0, x1, y1, r) => { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Array.isArray(r) ? r[x < cx ? (y < cy ? 0 : 3) : y < cy ? 1 : 2] : r, qx = abs(x - cx) - (x1 - x0) / 2 + R, qy = abs(y - cy) - (y1 - y0) / 2 + R; return min(max(qx, qy), 0) + hypot(max(qx, 0), max(qy, 0)) - R; };
const pg = (x, y, P) => { let d = 1e9, s = 1; const n = P.length / 2; for (let i = 0, j = n - 1; i < n; j = i++) { const ax = P[i * 2], ay = P[i * 2 + 1], bx = P[j * 2], by = P[j * 2 + 1], ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay, t = max(0, min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey))), dx = wx - ex * t, dy = wy - ey * t; d = min(d, dx * dx + dy * dy); const a = y >= ay, b = y < by, c = ex * wy > ey * wx; if ((a && b && c) || (!a && !b && !c)) s = -s; } return s * Math.sqrt(d); };
const L = {
  D: [0.72, (x, y, w, h, t) => max(rr(x, y, 0, 0, w, h, [2, h * 0.4, h * 0.4, 2]), -rr(x, y, t, t, w - t, h - t, [1, h * 0.22, h * 0.22, 1]))],
  E: [0.62, (x, y, w, h, t) => min(rr(x, y, 0, 0, t * 1.05, h, 1.4), rr(x, y, 0, 0, w, t * 0.94, 1.6), rr(x, y, 0, h / 2 - t * 0.46, w * 0.9, h / 2 + t * 0.46, 1.4), rr(x, y, 0, h - t * 0.94, w, h, 1.6))],
  F: [0.6, (x, y, w, h, t) => min(rr(x, y, 0, 0, t * 1.05, h, 1.4), rr(x, y, 0, 0, w, t * 0.94, 1.6), rr(x, y, 0, h / 2 - t * 0.5, w * 0.86, h / 2 + t * 0.42, 1.4))],
  L: [0.58, (x, y, w, h, t) => min(rr(x, y, 0, 0, t * 1.05, h, 1.4), rr(x, y, 0, h - t * 0.96, w, h, 1.6))],
  I: [0.27, (x, y, w, h) => rr(x, y, 0, 0, w, h, 1.6)],
  V: [0.8, (x, y, w, h, t) => pg(x, y, [0, 0, t * 1.12, 0, w / 2, h * 0.62, w - t * 1.12, 0, w, 0, w * 0.64, h, w * 0.36, h])],
  A: [0.8, (x, y, w, h, t) => min(max(pg(x, y, [w * 0.34, 0, w * 0.66, 0, w, h, w - t * 1.1, h, w / 2, h * 0.26, t * 1.1, h, 0, h]), -1e9), rr(x, y, w * 0.24, h * 0.58, w * 0.76, h * 0.58 + t * 0.8, 0.6))],
  Y: [0.78, (x, y, w, h, t) => min(pg(x, y, [0, 0, t * 1.16, 0, w / 2, h * 0.34, w - t * 1.16, 0, w, 0, w / 2 + t * 0.52, h * 0.62, w / 2 - t * 0.52, h * 0.62]), rr(x, y, w / 2 - t * 0.54, h * 0.44, w / 2 + t * 0.54, h, 1.2))],
  R: [0.74, (x, y, w, h, t) => min(max(rr(x, y, 0, 0, w, h * 0.62, [2, h * 0.3, h * 0.3, 1]), -rr(x, y, t, t * 0.9, w - t, h * 0.62 - t * 0.9, [1, h * 0.14, h * 0.14, 1])), rr(x, y, 0, 0, t * 1.05, h, 1.6), pg(x, y, [w * 0.36, h * 0.52, w * 0.74, h * 0.5, w + 1.4, h, w - t * 1.12, h]))],
  O: [0.8, (x, y, w, h, t) => max(rr(x, y, 0, 0, w, h, h * 0.4), -rr(x, y, t, t, w - t, h - t, h * 0.2))],
  G: [0.8, (x, y, w, h, t) => min(max(rr(x, y, 0, 0, w, h, h * 0.4), -rr(x, y, t, t, w - t, h - t, h * 0.2), -rr(x, y, w * 0.56, h * 0.3, w + 9, h * 0.48, 0)), rr(x, y, w * 0.5, h * 0.47, w, h * 0.47 + t * 0.86, 1), rr(x, y, w - t, h * 0.5, w, h * 0.8, 1))],
  U: [0.76, (x, y, w, h, t) => max(rr(x, y, 0, 0, w, h, [1.6, 1.6, h * 0.4, h * 0.4]), -rr(x, y, t, -9, w - t, h - t, [0, 0, h * 0.2, h * 0.2]))],
};
/** Lay out a word. Returns width and a distance function in local coordinates (0,0 = top left before slant). */
export function word(s, h, t, gap = 3, slant = 0.13, skip = "") { let X = 0; const G = [...s].map((c) => { const [k, f] = L[c], g = { x: X, w: k * h, f, c }; X += g.w + gap; return g; }); return { w: X - gap, G, d: (x, y) => { const u = x - (h - y) * slant; let d = 1e9; for (const g of G) if (!skip.includes(g.c) && u > g.x - 9 && u < g.x + g.w + 9) d = min(d, g.f(u - g.x, y, g.w, h, t)); return d; } }; }
/** Paint a word into a pixel buffer. sk: {bands:[...], hi, lo, ext:[light,dark], line, rim} */
function paint(px, W, H, wd, ox, oy, h, depth, sk) {
  const C = (c) => { const q = hexRGB(c); return pack(q[0], q[1], q[2]); }, B = sk.bands.map(C), hi = C(sk.hi), lo = C(sk.lo), e0 = C(sk.ext[0]), e1 = C(sk.ext[1]), ln = C(sk.line), rim = sk.rim && C(sk.rim), F = new Float32Array(W * H).fill(99);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) F[y * W + x] = wd.d(x + 0.5 - ox, y + 0.5 - oy);
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 99 : F[y * W + x]), solid = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (F[i] < 0) { solid[i] = 1; continue; } for (let k = 1; k <= depth; k++) if (at(x, y - k) < 0) { solid[i] = 1 + k; break; } }
  const R = sk.rim ? 3 : 2, near = (x, y, r) => { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (a * a + b * b <= r * r + 0.8 && x + a >= 0 && y + b >= 0 && x + a < W && y + b < H && solid[(y + b) * W + x + a]) return 1; return 0; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, s = solid[i]; if (!s) { if (near(x, y, 2)) px[i] = ln; else if (rim && near(x, y, 3)) px[i] = rim; else if (rim && near(x, y, 4)) px[i] = ln; continue; }
    if (s > 1) { px[i] = s - 1 >= depth - 1 ? e1 : at(x - 1, y) < 0 || (s > 3 && hash(x, 0, 3) > 0.8) ? e1 : e0; continue; }
    const d = -F[i]; if (d < 1.7) { const gx = at(x + 1, y) - at(x - 1, y), gy = at(x, y + 1) - at(x, y - 1), l = gx * -0.5 + gy * -0.86; if (l > 0.35) { px[i] = hi; continue; } if (l < -0.35) { px[i] = lo; continue; } }
    const q = (y + 0.5 - oy) / h, u = x - ox; let b = Math.floor(q * B.length); if (q > 0.44 && q < 0.44 + 1.6 / h) b = 0; if (((u + y * 0.6) % 90 + 90) % 90 < 7 && q < 0.92) b = max(0, b - 1); px[i] = B[max(0, min(B.length - 1, b))]; }
  void R;
}
const WHITE = { bands: ["#ffffff", "#f2f8ff", "#dcecff", "#bcd6f8", "#a4c2ee"], hi: "#ffffff", lo: "#7f9fd8", ext: ["#3f62b0", "#263f80"], line: "#0b1030", rim: "#4fb8ff" };
const GOLD = { bands: ["#fff3a8", "#ffe06a", "#ffc93a", "#ffab24", "#ff8f1e"], hi: "#fffbe0", lo: "#d8641c", ext: ["#c8481c", "#8a2618"], line: "#0b1030", rim: "#ff8a3a" };
const over = (a, b) => { for (let i = 0; i < a.length; i++) if (b[i]) a[i] = b[i]; };
/** Main logo. compact = single row for short screens. */
export const gameLogo = (compact = 0) => uiCache.get("logo:" + compact, () => {
  const W = 336, H = compact ? 62 : 112, px = new Uint32Array(W * H), wheel = (p, cx, cy, r) => { p.ell(cx, cy, r, r, "#262a44/l"); p.arc(cx, cy, r - 1.4, 1.6, 0, TAU, "#3f4668/l", { nl: 1 }); p.ell(cx, cy, r * 0.66, r * 0.66, "#ffd45a/x", { nl: 1 }); p.ell(cx, cy, r * 0.52, r * 0.52, "#31385e/l", { nl: 1 }); for (let i = 0; i < 5; i++) { const a = -1.4 + i * TAU / 5; p.limb(cx, cy, cx + cos(a) * r * 0.58, cy + sin(a) * r * 0.58, 1.7, 1.4, "#ffc23a/x", { nl: 1 }); } p.ell(cx, cy, r * 0.2, r * 0.2, "#fff2b8/x", { nl: 1 }); for (let i = 0; i < 16; i++) { const a = i * TAU / 16; p.px(cx + cos(a) * (r - 0.8), cy + sin(a) * (r - 0.8), "#4a5278"); } };
  let ox = 0, oy = 0, h2 = 0, og = null, x2 = 0, y2 = 0;
  if (compact) { const h = 33, a = word("DELIVE", h, 9.4, 2.4), b = word("ROGUE", h, 9.4, 2.4, 0.13, "O"), tot = a.w + 7 + b.w; ox = (W - tot) / 2 - 2; oy = 13; x2 = ox + a.w + 7; y2 = oy; h2 = h; const l = new Uint32Array(W * H), m = new Uint32Array(W * H); paint(l, W, H, a, ox, oy, h, 5, WHITE); paint(m, W, H, b, x2, y2, h, 5, GOLD); over(px, l); over(px, m); og = b.G.find((g) => g.c === "O"); }
  else { const h = 37, a = word("DELIVE", h, 10.6, 3), b = word("ROGUE", 45, 13, 3, 0.13, "O"); ox = 46; oy = 10; x2 = W - b.w - 42; y2 = 54; h2 = 45; const l = new Uint32Array(W * H), m = new Uint32Array(W * H); paint(l, W, H, a, ox, oy, h, 6, WHITE); paint(m, W, H, b, x2, y2, 45, 7, GOLD); over(px, l); over(px, m); og = b.G.find((g) => g.c === "O"); }
  const c = putPixels(px, W, H), g = c.getContext("2d"), p = new Pix(W, H, 0, 0), wx = x2 + og.x + og.w / 2 + h2 * 0.5 * 0.13, wy = y2 + h2 / 2 + 1.5;
  p.ell(wx, wy + 4, h2 * 0.5 + 2, h2 * 0.5 + 1, "#8a2618/m", { nl: 1 }); wheel(p, wx, wy, h2 * 0.5 + 1);
  if (!compact) { /* speed lines, flying card, parcel */ for (const [x, y, l, col] of [[8, 22, 34, "#7fe0ff"], [2, 30, 40, "#4fb8ff"], [14, 38, 24, "#7fe0ff"], [20, 66, 40, "#ffd45a"], [8, 76, 48, "#ff9a3a"], [26, 86, 26, "#ffd45a"]]) { p.box(x + l / 2, y, l, 3, col + "/e", { r: 1.4, bv: 0 }); p.box(x + l - 4, y - 0.6, 8, 1, "#ffffff/e", { r: 0.4, bv: 0, nl: 1 }); } S.card(p, 291, 26, -0.5, 1.5, "#35c4e8/g"); S.star(p, 313, 13, 5, "#fff3b0/e", 4, 0.3); S.star(p, 268, 9, 3.4, "#fff3b0/e", 4, 0.3); S.parcel(p, 318, 47, 1.05); }
  const s = p.sprite(); g.drawImage(s.img, -s.ax, -s.ay); return { img: c, w: W, h: H, ax: W / 2, ay: 0, glows: [] };
});
/** Studio mark: glowing billet on an anvil, hammer sparks, AYG FORGE lettering. */
export const forgeLogo = () => uiCache.get("logo:forge", () => {
  const W = 250, H = 150, c = canvas(W, H), g = c.getContext("2d"), p = new Pix(W, H, W / 2, 8);
  p.poly([-52, 32, 34, 32, 62, 24, 60, 36, 40, 46, 18, 48, 12, 58, 26, 66, 26, 74, -34, 74, -34, 66, -20, 58, -26, 48, -44, 46, -52, 40], "#46547c/x", { bv: 4 }); const a = p.n; p.box(-6, 34, 86, 4, "#8fa4d0/x", { on: a, bv: 0, sh: 0, t: 1 }); p.box(-4, 71, 58, 5, "#2c3658/x", { on: a, bv: 0, sh: 0, t: -1 }); p.box(6, 52, 30, 3, "#2c3658/x", { on: a, bv: 0, sh: 0, t: -0.6 });
  p.box(-14, 27, 44, 9, "#ff8a2a/e", { r: 2, bv: 2 }); p.box(-16, 25.4, 34, 3, "#ffe07a/e", { r: 1.4, bv: 0, nl: 1 }); p.push().tr(-6, 15).rot(-1.92); p.limb(0, 0, 0, 44, 2.6, 3, "#8a5634/w"); p.box(0, -2, 26, 14, "#7f90bc/x", { r: 2.4, bv: 2.4 }); p.box(-12, -2, 4, 17, "#b8c8ec/x", { r: 1.4, bv: 1.4 }); p.pop();
  for (let i = 0; i < 15; i++) { const t = -2.7 + i * 0.17, r = 15 + hash(i, 4) * 20, x = 8 + cos(t) * r * 1.5, y = 24 + sin(t) * r * 0.75; if (y > -5) { p.px(x, y, i % 3 ? "#ffc23a" : "#fff6c8"); p.px(x + (i % 2 ? 1 : -1), y + 1, "#ff7a2a"); } }
  const s = p.sprite(); g.drawImage(s.img, W / 2 - s.ax, 0 - s.ay); const px = new Uint32Array(W * 66), b = word("AYG", 31, 9, 3, 0.1), f = word("FORGE", 31, 9, 3, 0.1), tot = b.w + 12 + f.w, ox = (W - tot) / 2 - 1; const m = new Uint32Array(W * 66); paint(px, W, 66, b, ox, 10, 31, 5, { ...WHITE, rim: null }); paint(m, W, 66, f, ox + b.w + 12, 10, 31, 5, { ...GOLD, rim: null }); over(px, m); g.drawImage(putPixels(px, W, 66), 0, 82); return { img: c, w: W, h: H, ax: W / 2, ay: 0, glows: [] };
});
void mix;
