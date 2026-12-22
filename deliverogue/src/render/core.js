/*
 * PixelRenderer core: one art pixel is one logical pixel. The backing store is an exact integer multiple (k) of the
 * 360 px logical width, so every sprite pixel covers k x k device pixels and nothing is ever blur-scaled.
 */
import { canvas, uiCache } from "../art/index.js";

export const R = {
  c: null, cv: null, k: 2, w: 360, h: 640,
  t: 0, dt: 1 / 60, now: 0,          // t: gameplay clock, now: wall clock seconds (menus, UI pulses)
  low: false, calm: false,           // low graphics / reduced motion
  camY: 0, tx: 0, ty: 0,             // world transform in device pixels
  G: null, A: null,                  // 1x effect layers: ground (under actors) and air (over actors)
  lights: [],                        // additive glows collected during a frame
};
/** Visual-only random stream. Gameplay streams (run.rng / run.crng) are never touched by rendering. */
let seed = 0x2f6e2b1;
export const vr = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const vrange = (a, b) => a + (b - a) * vr();

class Layer {
  constructor() { this.cv = canvas(4, 4); this.g = this.cv.getContext("2d"); this.used = false; this.oy = 0; this.a = 1e9; this.b = -1e9; }
  size(w, h) { if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } }
  /** rows of the layer touched this frame */
  band() { return [Math.max(0, Math.floor(this.a - this.oy)), Math.min(this.cv.height, Math.ceil(this.b - this.oy))]; }
  begin(oy) { const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); if (this.used) { const [a, b] = this.band(); if (b > a) g.clearRect(0, a, this.cv.width, b - a); } this.used = false; this.a = 1e9; this.b = -1e9; this.oy = oy; g.setTransform(1, 0, 0, 1, 0, -oy); g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; return this; }
  /** context for drawing anywhere (whole layer becomes dirty) */
  get c() { this.used = true; this.a = -1e9; this.b = 1e9; return this.g; }
  /** context for drawing within r of row y: only the touched band is cleared and composited */
  at(y, r) { this.used = true; if (y - r < this.a) this.a = y - r; if (y + r > this.b) this.b = y + r; return this.g; }
  flush() { if (!this.used) return; const [a, b] = this.band(); if (b > a) R.c.drawImage(this.cv, 0, a, this.cv.width, b - a, 0, this.oy + a, this.cv.width, b - a); }
}
export function initCore(cv) { R.cv = cv; R.c = cv.getContext("2d", { alpha: false }); R.G = new Layer(); R.A = new Layer(); }
/** Backing store resolution for a CSS scale and device pixel ratio. */
export function pickK(scale, dpr, low) { const f = scale * dpr; let k = f <= 1.02 ? 1 : f <= 2.12 ? 2 : 3; if (low) k = Math.min(k, f > 2.2 ? 2 : 1); return k; }

export function screenSpace() { const c = R.c, k = R.k; R.tx = 0; R.ty = 0; c.setTransform(k, 0, 0, k, 0, 0); c.imageSmoothingEnabled = false; c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; }
export function worldSpace(camY, ox = 0, oy = 0) {
  const c = R.c, k = R.k; R.camY = Math.round(camY * k) / k; R.tx = Math.round(ox * k); R.ty = Math.round((oy - R.camY) * k);
  c.setTransform(k, 0, 0, k, R.tx, R.ty); c.imageSmoothingEnabled = false; c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  R.G.size(R.w, R.h + 2); R.A.size(R.w, R.h + 2); const oy1 = Math.floor(R.camY); R.G.begin(oy1); R.A.begin(oy1);
}
const q = (v) => Math.round(v * R.k) / R.k;
/** Draw a sprite with its anchor at x, y. img overrides the bitmap (flash / tint variants share the geometry). */
export function bl(s, x, y, img) { if (s) R.c.drawImage(img || s.img, q(x) - s.ax, q(y) - s.ay); }
export function blA(s, x, y, a, img) { if (!s || a <= 0) return; const c = R.c, o = c.globalAlpha; c.globalAlpha = o * Math.min(1, a); c.drawImage(img || s.img, q(x) - s.ax, q(y) - s.ay); c.globalAlpha = o; }
/** Integer or half-step scaled blit (UI portraits, pop animations). */
export function blS(s, x, y, sc, img) { if (s) R.c.drawImage(img || s.img, q(x - s.ax * sc), q(y - s.ay * sc), q(s.w * sc), q(s.h * sc)); }
/** Blit on a 1x effect layer. */
export function lbl(g, s, x, y) { if (s) g.drawImage(s.img, Math.round(x) - s.ax, Math.round(y) - s.ay); }
/** Blit with the sprite's own light sources registered. */
export function blL(s, x, y, img, m = 1) { bl(s, x, y, img); if (s && s.glows.length && !R.low) for (const g of s.glows) R.lights.push(x + g[0], y + g[1], g[2], g[3], g[4] * m); }
export function light(x, y, r, col, a) { if (!R.low && a > 0.01) R.lights.push(x, y, r, col, a); }

/* stepped radial glow, baked once per colour */
const GR = [6, 9, 13, 18, 25, 34, 46, 62, 84, 112];
export function glowSprite(col, r) {
  let b = GR[GR.length - 1]; for (const v of GR) if (v >= r - 1) { b = v; break; }
  return uiCache.get(`gl:${col}:${b}`, () => {
    const n = b * 2, cv = canvas(n, n), g = cv.getContext("2d"), gr = g.createRadialGradient(b, b, 0, b, b, b), m = /rgba?\(([^)]+)\)/.exec(col), c = m ? m[1].split(",").slice(0, 3).map(Number) : [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16));
    for (let i = 0; i <= 8; i++) gr.addColorStop(i / 8, `rgba(${c[0]},${c[1]},${c[2]},${Math.pow(1 - i / 8, 1.9)})`); g.fillStyle = gr; g.fillRect(0, 0, n, n);
    return { img: cv, w: n, h: n, ax: b, ay: b, glows: [] };
  });
}
/** Additive light pass. */
export function flushLights() {
  const L = R.lights; if (!L.length) return; const c = R.c; c.globalCompositeOperation = "lighter";
  for (let i = 0; i < L.length; i += 5) { const y = L[i + 1]; if (y < R.camY - 90 || y > R.camY + R.h + 90) continue; const s = glowSprite(L[i + 3], L[i + 2]); c.globalAlpha = Math.min(1, L[i + 4]) * 0.62; c.drawImage(s.img, q(L[i]) - s.ax, q(y) - s.ay); }
  c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; L.length = 0;
}
/** Pixel contact shadow. */
export function shadowSprite(rx, ry) {
  rx = Math.max(3, Math.round(rx)); ry = Math.max(2, Math.round(ry));
  return uiCache.get(`sh:${rx}:${ry}`, () => { const w = rx * 2 + 2, h = ry * 2 + 2, cv = canvas(w, h), g = cv.getContext("2d"); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = (x + 0.5 - w / 2) / rx, v = (y + 0.5 - h / 2) / ry, d = u * u + v * v; if (d < 1) { g.fillStyle = `rgba(16,10,30,${d < 0.55 ? 0.34 : 0.19})`; g.fillRect(x, y, 1, 1); } } return { img: cv, w, h, ax: w / 2, ay: h / 2, glows: [] }; });
}
export const shadow = (x, y, rx, ry = rx * 0.42, a = 1) => blA(shadowSprite(rx, ry), x, y, a);
export const rgba = (hex, a) => { if (hex[0] !== "#") return hex.replace(/rgba?\(([^,]+),([^,]+),([^,)]+)[^)]*\)/, `rgba($1,$2,$3,${a})`); return `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`; };
export const hexOf = (col) => { if (col[0] === "#") return col.length === 4 ? "#" + [1, 2, 3].map((i) => col[i] + col[i]).join("") : col; const m = /rgba?\(([^)]+)\)/.exec(col), c = m ? m[1].split(",").map(Number) : [255, 255, 255]; return "#" + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, "0")).join(""); };
