/* Canvas gauges and plates for the HUD (pixel aligned, no gradients or anti-aliasing). */
import { R } from "./core.js";
import { gaugeBase, GAUGE, plate } from "../art/index.js";
const ghost = new Map();
/** Pixel gauge. kind selects the colour ramp; id enables the delayed "damage ghost". */
export function hpBar(x, y, w, h, v, kind = "hp", o = {}) {
  const c = R.c; x = Math.round(x); y = Math.round(y); v = v < 0 ? 0 : v > 1 ? 1 : v; const b = gaugeBase(w, h); c.drawImage(b.img, x, y); const col = Array.isArray(kind) ? kind : GAUGE[kind], iw = w - 2, ih = h - 2, f = v > 0 ? Math.max(1, Math.round(iw * v)) : 0;
  if (o.id) { let g = ghost.get(o.id) ?? v; if (g < v) g = v; else g = Math.max(v, g - R.dt * 0.38 * (0.25 + g - v)); ghost.set(o.id, g); const q = Math.round(iw * g); if (q > f) { c.fillStyle = "#fff0d0"; c.fillRect(x + 1 + f, y + 1, q - f, ih); } }
  if (f) { c.fillStyle = col[1]; c.fillRect(x + 1, y + 1, f, ih); c.fillStyle = col[0]; c.fillRect(x + 1, y + 1, f, Math.max(1, Math.floor(ih * 0.34))); if (ih > 2) { c.fillStyle = col[2]; c.fillRect(x + 1, y + 1 + ih - Math.max(1, Math.floor(ih * 0.28)), f, Math.max(1, Math.floor(ih * 0.28))); } if (ih > 5 && f > 4) { c.fillStyle = "rgba(255,255,255,.75)"; c.fillRect(x + 2, y + 2, Math.min(f - 2, 3), 1); } if (f < iw) { c.fillStyle = "rgba(255,255,255,.7)"; c.fillRect(x + f, y + 1, 1, ih); } }
  if (o.ticks) { c.fillStyle = "rgba(10,8,24,.4)"; for (let i = 1; i < o.ticks; i++) c.fillRect(x + 1 + Math.round((iw * i) / o.ticks), y + 1, 1, ih); } if (o.flash) { c.fillStyle = "rgba(255,255,255,.55)"; c.fillRect(x + 1, y + 1, iw, ih); }
}
export const resetGhosts = () => ghost.clear();
export function panel(x, y, w, h, style = "dark", o) { const p = plate(w, h, style, o); R.c.drawImage(p.img, Math.round(x), Math.round(y)); }
