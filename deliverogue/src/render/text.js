/* Bitmap text for the canvas: glyph matrices are rasterised straight to device pixels, so digits stay razor sharp. */
import { glyph, canvas, tint } from "../art/index.js";
import { R } from "./core.js";
const memo = new Map(), GL = new Map(), g1 = (c) => { let g = GL.get(c); if (!g) { g = glyph(c); GL.set(c, g); } return g; };
/** width in font pixels */
export function textW(s, bold = 1) { let w = 0; for (const c of s) w += g1(c).w + 1 + (bold ? 0.5 : 0); return Math.max(0, w - 1); }
function build(s, fs, col, col2, out, bold, sh) {
  const b = bold ? Math.max(1, Math.round(fs / 2)) : 0, pad = out ? Math.max(1, Math.round(fs * 0.9)) : 0; let w = 0; const xs = []; for (const c of s) { xs.push(w); w += (g1(c).w + 1) * fs + b; }
  const W = Math.max(1, w - fs + b) + pad * 2 + 1, H = 11 * fs + pad * 2 + (sh ? fs : 0), m = canvas(W, H), g = m.getContext("2d"); g.fillStyle = "#fff"; let i = 0;
  for (const c of s) { for (const [x, y] of g1(c).px) g.fillRect(pad + xs[i] + x * fs, pad + y * fs, fs + b, fs); i++; }
  const dye = (c1, c2) => { const d = canvas(W, H), q = d.getContext("2d"); q.drawImage(m, 0, 0); q.globalCompositeOperation = "source-in"; q.fillStyle = c1; q.fillRect(0, 0, W, H); if (c2) { q.globalCompositeOperation = "source-atop"; q.fillStyle = c2; q.fillRect(0, pad + 6 * fs, W, H); } return d; };
  const r = canvas(W, H), q = r.getContext("2d"); if (out) { const o = dye(out); if (sh) for (const dx of [-pad, 0, pad]) q.drawImage(o, dx, pad + fs); for (let dy = -pad; dy <= pad; dy += pad) for (let dx = -pad; dx <= pad; dx += pad) q.drawImage(o, dx, dy); } q.drawImage(dye(col, col2), 0, 0); r.pad = pad; r.base = pad + 5.5 * fs; return r;
}
/**
 * Draw text. x, y is the anchor (vertical centre of capitals). size 10 = one font pixel per art pixel.
 * o: { a: align (0 left, .5 centre, 1 right), c2: lower half colour, out: outline, sh: drop, b: bold (default 1), al: alpha }
 */
export function T(s, x, y, size = 10, col = "#ffffff", o = {}) {
  s = String(s); if (!s) return 0; const k = R.k, fs = Math.max(1, Math.round((size * k) / 10)), bold = o.b ?? 1, out = o.out === undefined ? "#1a1430" : o.out, key = s + "|" + fs + col + (o.c2 || "") + (out || "-") + bold + (o.sh ? 1 : 0); let m = memo.get(key);
  if (m) { memo.delete(key); memo.set(key, m); } else { m = build(s, fs, col, o.c2, out, bold, o.sh); memo.set(key, m); if (memo.size > 420) memo.delete(memo.keys().next().value); }
  const c = R.c, al = o.a ?? 0.5, X = Math.round(x * k - (m.width - m.pad * 2) * al - m.pad), Y = Math.round(y * k - m.base), pa = c.globalAlpha; if (o.al !== undefined) c.globalAlpha = pa * Math.max(0, Math.min(1, o.al)); c.drawImage(m, X / k, Y / k, m.width / k, m.height / k); c.globalAlpha = pa; return (m.width - m.pad * 2) / k;
}
/** Shorten to a pixel width. */
export function fit(s, w, size = 10, bold = 1) { const f = Math.max(1, Math.round((size * R.k) / 10)) / R.k; if (textW(s, bold) * f <= w) return s; while (s.length > 2 && textW(s + "…", bold) * f > w) s = s.slice(0, -1); return s.trimEnd() + "…"; }
export const textCacheSize = () => memo.size;
