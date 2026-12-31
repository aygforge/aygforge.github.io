// Part-based figures drawn as sprite frames. Every key pose is rasterised again at pixel size:
// joints sit on whole pixels, turned parts are redrawn (never rotated bitmaps), then the figure gets one common outline.
import { Pix } from './pix.js';
import { COL, WHITE, BAYER } from './pal.js';
const STEP = Math.PI / 24, PAD = 2;
export function compose(parts, pose, K, o = {}) { // -> { pix, ox, oy }: ox,oy = where the feet are
  const sx = (pose.sx || 1) * K, sy = (pose.sy || 1) * K, rr = pose.r || 0, cs = Math.cos(rr), sn = Math.sin(rr), L = []; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of parts) {
    const q = pose.parts[p.n]; if (q && (q.hide || (q.a !== undefined && q.a < 0.5))) continue; const base = p.par ? pose.parts[p.par] : null; const lx = (p.j[0] + (q && q.x || 0) + (base && base.x || 0)) * sx, ly = (p.j[1] + (q && q.y || 0) + (base && base.y || 0)) * sy; const X = Math.round(cs * lx - sn * ly + (pose.x || 0) * K), Y = Math.round(sn * lx + cs * ly + (pose.y || 0) * K); let a = rr + (q && q.r || 0); a = Math.abs(a) < 0.055 ? 0 : Math.round(a / STEP) * STEP; const s = partOf(p, a, sx * (q && q.s || 1), sy * (q && (q.sy || q.s) || 1)); if (!s) continue; const L0 = X - s.ox, T0 = Y - s.oy; L.push([p, s.pix, L0, T0]); x0 = Math.min(x0, L0); y0 = Math.min(y0, T0); x1 = Math.max(x1, L0 + s.pix.w); y1 = Math.max(y1, T0 + s.pix.h);
  }
  if (!L.length) return { pix: new Pix(1, 1), ox: 0, oy: 0 }; x0 -= PAD; y0 -= PAD; x1 += PAD; y1 += PAD; const g = new Pix(x1 - x0, y1 - y0); for (const [p, s, x, y] of L) g.stamp(s, x - x0, y - y0, p.seam !== false); if (o.raw !== true) g.clean().outline(); return { pix: g, ox: -x0, oy: -y0 };
}
function partOf(p, a, sx, sy) { // one part, turned and scaled, cropped; cached on the part itself
  const c = p.c || (p.c = new Map()), k = a.toFixed(3) + '|' + sx.toFixed(3) + '|' + sy.toFixed(3); let r = c.get(k); if (r !== undefined) return r; const [bx0, by0, bx1, by1] = p.box, cs = Math.cos(a), sn = Math.sin(a); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of [[bx0, by0], [bx1, by0], [bx0, by1], [bx1, by1]]) { const X = x * sx, Y = y * sy, u = cs * X - sn * Y, v = sn * X + cs * Y; x0 = Math.min(x0, u); y0 = Math.min(y0, v); x1 = Math.max(x1, u); y1 = Math.max(y1, v); }
  const ox = Math.ceil(-x0) + 4, oy = Math.ceil(-y0) + 4, g = new Pix(Math.ceil(x1) + ox + 4, Math.ceil(y1) + oy + 4); g.translate(ox, oy).rotate(a).scale(sx, sy); p.draw(g); const b = g.bounds(); r = b ? { pix: g.crop(b), ox: ox - b[0], oy: oy - b[1] } : null; if (c.size > 60) c.clear(); c.set(k, r); return r;
}
// ---------- finished frames as small canvases, shared by every fighter that looks the same ----------
const frames = new Map(); let tick = 0, bakes = 0; const LIMIT = 1600;
export function frame(key, make) {
  let f = frames.get(key); if (f) { f.u = ++tick; return f; } const r = make(); bakes++; f = { c: r.pix.canvas(), ox: r.ox, oy: r.oy, w: r.pix.w, h: r.pix.h, u: ++tick, wh: null, d: null }; frames.set(key, f);
  if (frames.size > LIMIT) { const old = [...frames].sort((a, b) => a[1].u - b[1].u).slice(0, LIMIT >> 2); for (const [k] of old) frames.delete(k); } return f;
}
export const hasFrame = key => frames.has(key);
const copy = (f, fn) => { const c = document.createElement('canvas'); c.width = f.w; c.height = f.h; const g = c.getContext('2d'); g.drawImage(f.c, 0, 0); fn(g); return c; };
// the same frame as a flat silhouette, for hits
export const flashOf = f => f.wh || (f.wh = copy(f, g => { g.globalCompositeOperation = 'source-in'; g.fillStyle = COL[WHITE]; g.fillRect(0, 0, f.w, f.h); }));
export const litOf = f => f.li || (f.li = copy(f, g => { g.globalCompositeOperation = 'color-dodge'; g.fillStyle = '#8C8C8C'; g.fillRect(0, 0, f.w, f.h); g.globalCompositeOperation = 'destination-in'; g.drawImage(f.c, 0, 0); })); // struck: brighter, the drawing stays readable
// dissolving in an ordered pattern: level 1 (nearly whole) to 4 (nearly gone)
export function dissolve(f, lvl) { const d = f.d || (f.d = []); return d[lvl] || (d[lvl] = copy(f, g => { const im = g.getImageData(0, 0, f.w, f.h), a = im.data; for (let y = 0, i = 3; y < f.h; y++) for (let x = 0; x < f.w; x++, i += 4) if (BAYER[(y & 3) * 4 + (x & 3)] < lvl / 5) a[i] = 0; g.putImageData(im, 0, 0); })); }
export const rigStats = () => ({ n: frames.size, bakes });
export const clearRigs = () => { frames.clear(); };
