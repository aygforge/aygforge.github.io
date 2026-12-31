// Bağımsız PNG kodlayıcı (yalnız node:zlib) — derleme/test/ihraç içindir.
import zlib from 'node:zlib';
import fs from 'node:fs';
const T = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
export const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4), b = Buffer.concat([Buffer.from(t), d]), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(crc32(b)); return Buffer.concat([l, b, c]); };
export function encodePNG(p) {
  const h = Buffer.alloc(13); h.writeUInt32BE(p.w, 0); h.writeUInt32BE(p.h, 4); h[8] = 8; h[9] = 6;
  const raw = Buffer.alloc((p.w * 4 + 1) * p.h), src = Buffer.from(p.d.buffer, p.d.byteOffset, p.d.byteLength);
  for (let y = 0; y < p.h; y++) src.copy(raw, y * (p.w * 4 + 1) + 1, y * p.w * 4, (y + 1) * p.w * 4);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
export const writePNG = (f, p) => fs.writeFileSync(f, encodePNG(p));
