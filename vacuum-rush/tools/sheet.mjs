// node tools/sheet.mjs out.png w01 [w02 ...]  - contact sheet of object art, zoomed 3x plus 1x native.
import { Pix } from '../src/art/pix.js'; import { drawObject } from '../src/art/sprites.js'; import { writePng } from './png.mjs';
const [out, ...ws] = process.argv.slice(2), Z = 2, cell = 100;
const W = cell * Z * 10, H = ws.length * 2 * cell * Z, buf = new Uint32Array(W * H).fill(0xffc8d8e4);
const blit = (g, x0, y0, z) => { for (let y = 0; y < g.h * z; y++) for (let x = 0; x < g.w * z; x++) { const p = g.b[((y / z) | 0) * g.w + ((x / z) | 0)], a = (p >>> 24) / 255; if (!a) continue; const X = x0 + x, Y = y0 + y; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const q = buf[Y * W + X]; let r = 0; for (const s of [0, 8, 16]) r |= Math.round(((p >> s) & 255) * a + ((q >> s) & 255) * (1 - a)) << s; buf[Y * W + X] = (r | 0xff000000) >>> 0; } };
for (let w = 0; w < ws.length; w++) {
  const list = (await import(`../src/art/items/${ws[w]}.js`)).default;
  if (list.length !== 20) console.log(ws[w], 'has', list.length);
  list.forEach((fn, i) => {
    const grp = (i / 5) | 0, z = grp < 2 ? 4 : grp === 2 ? 3 : 2, cx = ((i % 10) + 0.5) * cell * Z, cy = (w * 2 + ((i / 10) | 0) + 0.5) * cell * Z;
    try { const g = drawObject(fn, grp); blit(g, Math.round(cx - (g.w * z) / 2), Math.round(cy - (g.h * z) / 2), z); if (grp < 3) blit(g, Math.round(cx - 98), Math.round(cy + 98 - g.h), 1); } catch (e) { console.log(ws[w], i + 1, e.message); }
  });
}
writePng(out, W, H, buf);
