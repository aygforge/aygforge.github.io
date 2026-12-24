import { Pix } from '../src/art/pix.js'; import { PROPS } from '../src/art/props.js'; import { WORLDS } from '../src/content/worlds.js'; import { writePng } from './png.mjs';
const [out, from = 1, to = 20] = process.argv.slice(2), S = 3, cw = 380, ch = 310, n = to - from + 1, cols = 2, W = cw * 4, H = ch * n, buf = new Uint32Array(W * H).fill(0xffc8d8e4);
for (let w = +from; w <= to; w++) Object.values(WORLDS[w - 1].props).forEach(([pw, ph], i) => {
  const g = new Pix(Math.ceil(pw * 1.5) + 6, Math.ceil(ph * 1.5) + 6, undefined, undefined, 1.5); PROPS[w][i](g); const b = g.bounds(); g.outline();
  const ex = [(b[0] - 3) / 1.5, (b[1] - 3) / 1.5, pw - (b[2] - 2) / 1.5, ph - (b[3] - 2) / 1.5].map((v) => v.toFixed(0)); if (ex.some((v) => Math.abs(v) > 4)) console.log(`W${w}${'abcd'[i]} slack`, ex.join(' '));
  const z = 2, X0 = Math.round((i + 0.5) * cw - g.w * z / 2), Y0 = Math.round((w - from + 0.5) * ch - g.h * z / 2);
  for (let y = 0; y < g.h * z; y++) for (let x = 0; x < g.w * z; x++) { const p = g.b[((y / z) | 0) * g.w + ((x / z) | 0)]; if (p >>> 24 > 100 && Y0 + y >= 0 && Y0 + y < H && X0 + x >= 0) buf[(Y0 + y) * W + X0 + x] = p; }
});
writePng(out, W, H, buf);
