// Part-based rigs. Every part is painted once in full detail into its own bitmap, then posed with cheap transforms.
import { mk } from './gfx.js';
// cut the empty margin off a painted part: less to blend in every frame and less memory
function snug(c) {
  const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1; for (let y = 0, i = 3; y < h; y++) for (let x = 0; x < w; x++, i += 4) if (d[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
  if (x1 < 0) return { c: mk(1, 1), x: 0, y: 0 }; x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(w, x1 + 2); y1 = Math.min(h, y1 + 2); if ((x1 - x0) * (y1 - y0) > w * h * 0.85) return { c, x: 0, y: 0 };
  const o = mk(x1 - x0, y1 - y0); o.getContext('2d').drawImage(c, -x0, -y0); return { c: o, x: x0, y: y0 };
}
const cache = new Map(); let bytes = 0; const LIMIT = 90e6;
export const rigStats = () => ({ rigs: cache.size, mb: +(bytes / 1e6).toFixed(1) });
export function clearRigs() { cache.clear(); bytes = 0; }
export function bakeRig(key, scale, build) {
  const k = key + '@' + scale.toFixed(2); let r = cache.get(k); if (r) { r.used = performance.now(); return r; }
  const parts = build(); r = { parts: [], used: performance.now(), size: 0 };
  for (const p of parts) {
    const [x0, y0, x1, y1] = p.box, w = x1 - x0, h = y1 - y0, c = mk(w * scale + 4, h * scale + 4), g = c.getContext('2d'); g.translate(2, 2); g.scale(scale, scale); g.translate(-x0, -y0); p.draw(g);
    const q = snug(c), z = q.c; r.parts.push({ n: p.n, j: p.j, x0: x0 + q.x / scale, y0: y0 + q.y / scale, w: z.width / scale, h: z.height / scale, off: 2 / scale, img: z, add: p.add || false, par: p.par || null }); r.size += z.width * z.height * 4;
  }
  bytes += r.size; cache.set(k, r);
  if (bytes > LIMIT) { const old = [...cache.entries()].sort((a, b) => a[1].used - b[1].used); for (const [ok, or] of old) { if (bytes < LIMIT * 0.7) break; if (or === r) continue; cache.delete(ok); bytes -= or.size; } }
  return r;
}
// pose: { x,y,r,sx,sy (root), parts: {name:{r,x,y,s,a}} }
export function drawRig(g, rig, pose, alpha = 1, tint = 0) {
  g.save(); g.translate(pose.x || 0, pose.y || 0); if (pose.r) g.rotate(pose.r); g.scale(pose.sx || 1, pose.sy || 1);
  for (const p of rig.parts) {
    const q = pose.parts[p.n]; if (q && q.hide) continue; const a = alpha * (q && q.a !== undefined ? q.a : 1); if (a <= 0.01) continue;
    const base = p.par ? pose.parts[p.par] : null; g.save();
    if (base) g.translate(base.x || 0, base.y || 0);
    g.translate(p.j[0] + (q ? q.x || 0 : 0), p.j[1] + (q ? q.y || 0 : 0)); if (q && q.r) g.rotate(q.r); if (q && q.s) g.scale(q.s, q.sy || q.s);
    g.globalAlpha = a; if (p.add) g.globalCompositeOperation = 'lighter'; g.drawImage(p.img, p.x0 - p.off, p.y0 - p.off, p.w, p.h);
    if (tint > 0 && !p.add) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * tint; g.drawImage(p.img, p.x0 - p.off, p.y0 - p.off, p.w, p.h); }
    g.restore();
  }
  g.restore();
}
