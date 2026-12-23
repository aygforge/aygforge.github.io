// Dev tool: turns Pix buffers into PNG contact sheets for review.
import zlib from 'node:zlib'; import fs from 'node:fs';
const T = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xFFFFFFFF; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const b = Buffer.concat([Buffer.from(t), d]), c = Buffer.alloc(4); c.writeUInt32BE(crc(b)); return Buffer.concat([l, b, c]); };
export function png(file, w, h, px, scale = 1) { // px Uint32Array ABGR
  const W = w * scale, H = h * scale, raw = Buffer.alloc((W * 4 + 1) * H); const src = new Uint8Array(px.buffer, px.byteOffset, px.byteLength);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = ((y / scale | 0) * w + (x / scale | 0)) * 4, d = y * (W * 4 + 1) + 1 + x * 4; raw[d] = src[s]; raw[d + 1] = src[s + 1]; raw[d + 2] = src[s + 2]; raw[d + 3] = src[s + 3]; }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 6;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
export function sheet(file, cells, cols, scale, bg = 0xFF4a3c3a) { const cw = Math.max(...cells.map(c => c.w)) + 2, ch = Math.max(...cells.map(c => c.h)) + 2, rows = Math.ceil(cells.length / cols), W = cw * cols, H = ch * rows, o = new Uint32Array(W * H).fill(bg >>> 0); cells.forEach((c, i) => { const ox = (i % cols) * cw + 1, oy = (i / cols | 0) * ch + 1; for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) { const v = c.c[y * c.w + x]; if (v) o[(oy + y) * W + ox + x] = v; } }); png(file, W, H, o, scale); }
