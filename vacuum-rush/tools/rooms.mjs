// Room preview from Node: node tools/rooms.mjs out.png ids... (objects included)
import { buildLevel } from '../src/content/levels.js'; import { paintRoom, roomOrigin } from '../src/art/background.js'; import { drawObject } from '../src/art/sprites.js'; import { writePng } from './png.mjs';
const [out, ...ids] = process.argv.slice(2), cache = new Map(); const rooms = [];
for (const id of ids) {
  const L = buildLevel(+id), t = performance.now(), g = paintRoom(L); const ms = performance.now() - t; const I = (await import(`../src/art/items/w${String(L.world).padStart(2, '0')}.js`)); const A = Object.values(I)[0];
  for (const o of L.objs) { const k = L.world + '/' + o.t + '/' + o.gold; let s = cache.get(k); if (!s) cache.set(k, (s = drawObject(A[o.t], (o.t / 5) | 0, 1, o.gold))); const X = Math.round(roomOrigin.x + o.x * 1.5 - s.w / 2), Y = Math.round(roomOrigin.y + o.y * 1.5 - s.h / 2);
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const c = s.b[y * s.w + x], K = (Y + y) * g.w + X + x; if (c >>> 24 > 128 && Y + y >= 0 && Y + y < g.h) g.b[K] = c; } }
  rooms.push(g); console.log(id, g.w, g.h, ms.toFixed(0) + 'ms');
}
const W = rooms.reduce((a, r) => a + r.w + 8, 0), H = Math.max(...rooms.map((r) => r.h)), buf = new Uint32Array(W * H).fill(0xff302830); let X = 0;
for (const r of rooms) { for (let y = 0; y < r.h; y++) buf.set(r.b.subarray(y * r.w, (y + 1) * r.w), y * W + X); X += r.w + 8; } writePng(out, W, H, buf);
