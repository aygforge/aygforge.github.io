/*
 * Telegraphs. All shapes are drawn on the 1x ground layer so their edges are art pixels, and their geometry is taken
 * straight from the collision code: what is painted is exactly what hits.
 * Stage language: WARNING = striped fill growing to full size + dashed rim, ACTIVE = bright solid fill, RECOVERY = fading scorch.
 */
import { R, rgba } from "./core.js";
import { canvas, warnBadge } from "../art/index.js";
const TAU = Math.PI * 2, pats = new Map();
function stripes(col, a, w = 8) { const k = col + a + w; let p = pats.get(k); if (!p) { const c = canvas(w, w), g = c.getContext("2d"); g.fillStyle = rgba(col, a); for (let y = 0; y < w; y++) for (let x = 0; x < w / 2; x++) g.fillRect((x + y) % w, y, 1, 1); p = R.G.g.createPattern(c, "repeat"); pats.set(k, p); } return p; }
export const HOT = "#ff4a34", AMB = "#ff9a2e", SAFE = "#6af0b0", VIO = "#a878ff";
const flow = (p) => { if (p.setTransform) p.setTransform(new DOMMatrix().translate(Math.floor(R.t * 14) % 8, 0)); return p; };
/** Generic painter. path(g, s) traces the outline scaled by s (0..1 progress for the growing core). */
export function area(path, q, col, stage = "warn", o = {}) {
  const g = R.G.c;
  if (stage === "warn") {
    g.fillStyle = rgba(col, 0.13 + q * 0.1); g.beginPath(); path(g, 1); g.fill(o.eo || "nonzero"); g.fillStyle = flow(stripes(col, 0.3)); g.beginPath(); path(g, 1); g.fill(o.eo || "nonzero");
    if (!o.noCore) { g.fillStyle = rgba(col, 0.2 + q * 0.2); g.beginPath(); path(g, Math.max(0.05, q)); g.fill(o.eo || "nonzero"); }
    rim(path, col, q > 0.72 && Math.floor(R.t * 16) & 1 ? "#ffffff" : col, 0.95, o.dash !== 0);
  } else if (stage === "active") { g.fillStyle = rgba(col, 0.42); g.beginPath(); path(g, 1); g.fill(o.eo || "nonzero"); g.fillStyle = rgba("#fff4d8", 0.3 + 0.16 * Math.sin(R.t * 40)); g.beginPath(); path(g, 1); g.fill(o.eo || "nonzero"); rim(path, col, "#fff4d8", 1, false); }
  else { g.fillStyle = `rgba(30,16,30,${0.26 * (1 - q)})`; g.beginPath(); path(g, 1); g.fill(o.eo || "nonzero"); }
}
function rim(path, col, top, a, dash) { const g = R.G.c; g.lineJoin = "round"; g.setLineDash([]); g.strokeStyle = "rgba(34,12,30,.55)"; g.lineWidth = 3.4; g.beginPath(); path(g, 1); g.stroke(); g.strokeStyle = rgba(top, a); g.lineWidth = 1.8; if (dash) { g.setLineDash([7, 3]); g.lineDashOffset = -R.t * 22; } g.beginPath(); path(g, 1); g.stroke(); g.setLineDash([]); }
export const circle = (x, y, r, q, col, st, o) => area((g, s) => { g.moveTo(x + r * s, y); g.arc(x, y, r * s, 0, TAU); }, q, col, st, o);
export const sector = (x, y, rg, a, half, q, col, st, o) => area((g, s) => { g.moveTo(x, y); g.arc(x, y, rg * s, a - half, a + half); g.closePath(); }, q, col, st, o);
export const rect = (x, y, w, h, q, col, st, o = {}) => area((g, s) => { if (o.fromX) g.rect(x, y, w * s, h); else g.rect(x + (w * (1 - s)) / 2, y, w * s, h); }, q, col, st, o);
export const column = (x, y, w, h, q, col, st, o = {}) => area((g, s) => g.rect(x, o.up ? y + h * (1 - s) : y, w, h * s), q, col, st, o);
export const ring = (x, y, r0, r1, q, col, st, o = {}) => area((g, s) => { const R1 = r0 + (r1 - r0) * s; g.moveTo(x + R1, y); g.arc(x, y, R1, 0, TAU); g.moveTo(x + r0, y); g.arc(x, y, r0, 0, TAU, true); }, q, col, st, { ...o, eo: "evenodd" });
export const capsule = (x0, y0, x1, y1, r, q, col, st, o) => { const a = Math.atan2(y1 - y0, x1 - x0); area((g, s) => { const X = x0 + (x1 - x0) * s, Y = y0 + (y1 - y0) * s; g.arc(x0, y0, r, a + Math.PI / 2, a + Math.PI * 1.5); g.arc(X, Y, r, a - Math.PI / 2, a + Math.PI / 2); g.closePath(); }, q, col, st, o); };
/** Oriented lane with direction chevrons. */
export function lane(x, y, a, len, w, q, col, st) { const c = Math.cos(a), s0 = Math.sin(a), h = w / 2; area((g, s) => { const L = len * s; g.moveTo(x - s0 * h, y + c * h); g.lineTo(x + c * L - s0 * h, y + s0 * L + c * h); g.lineTo(x + c * L + s0 * h, y + s0 * L - c * h); g.lineTo(x + s0 * h, y - c * h); g.closePath(); }, q, col, st); chevrons(x, y, a, len, Math.min(8, h * 0.8), col); }
export function chevrons(x, y, a, len, sz, col = "#ffe2a0") { const g = R.G.c, c = Math.cos(a), s = Math.sin(a), o = (R.t * 46) % 22; g.strokeStyle = rgba("#fff0c0", 0.8); g.lineWidth = 2.2; g.lineJoin = "miter"; for (let d = 10 + o; d < len - 6; d += 22) { const X = x + c * d, Y = y + s * d; g.beginPath(); g.moveTo(X - c * sz * 0.6 - s * sz * 0.7, Y - s * sz * 0.6 + c * sz * 0.7); g.lineTo(X + c * sz * 0.3, Y + s * sz * 0.3); g.lineTo(X - c * sz * 0.6 + s * sz * 0.7, Y - s * sz * 0.6 - c * sz * 0.7); g.stroke(); } }
/** Safe gap marker. */
export function safe(x, y, w, h) { const g = R.G.c, p = 0.5 + 0.5 * Math.sin(R.t * 9); g.fillStyle = rgba(SAFE, 0.2 + p * 0.12); g.fillRect(x, y, w, h); g.fillStyle = rgba(SAFE, 0.95); const t = 2, L = 9; for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { g.fillRect(Math.min(cx, cx + sx * L), Math.min(cy, cy + sy * t), L, t); g.fillRect(Math.min(cx, cx + sx * t), Math.min(cy, cy + sy * L), t, L); } }
export const badge = (x, y, hot = 0) => { const s = warnBadge(Math.floor(R.t * 8), hot); R.G.c.drawImage(s.img, Math.round(x) - s.ax, Math.round(y) - s.ay); };
export function dottedCircle(x, y, r, col, a = 0.8) { const g = R.G.c; g.strokeStyle = rgba(col, a); g.lineWidth = 1.4; g.setLineDash([3, 3]); g.lineDashOffset = -R.t * 12; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.setLineDash([]); }
export function arrowTrail(x0, y0, x1, y1, col) { chevrons(x0, y0, Math.atan2(y1 - y0, x1 - x0), Math.hypot(x1 - x0, y1 - y0), 5, col); }
