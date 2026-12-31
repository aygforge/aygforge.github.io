// Minimal ZIP writer (deflate, UTF-8 names, fixed dates so the same source gives the same archive). No dependencies.
import zlib from 'node:zlib';
export function zip(files) { // [{name, data:Buffer}]
  const parts = [], dir = []; let off = 0; const DATE = ((2026 - 1980) << 9) | (1 << 5) | 1; for (const f of files) {
    const n = Buffer.from(f.name, 'utf8'), crc = zlib.crc32(f.data) >>> 0, z = zlib.deflateRawSync(f.data, { level: 9 }), h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x800, 6); h.writeUInt16LE(8, 8); h.writeUInt16LE(0, 10); h.writeUInt16LE(DATE, 12); h.writeUInt32LE(crc, 14); h.writeUInt32LE(z.length, 18); h.writeUInt32LE(f.data.length, 22); h.writeUInt16LE(n.length, 26); parts.push(h, n, z);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x800, 8); c.writeUInt16LE(8, 10); c.writeUInt16LE(DATE, 14); c.writeUInt32LE(crc, 16); c.writeUInt32LE(z.length, 20); c.writeUInt32LE(f.data.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(off, 42); dir.push(c, n); off += 30 + n.length + z.length;
  }
  const d = Buffer.concat(dir), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(d.length, 12); e.writeUInt32LE(off, 16); return Buffer.concat([...parts, d, e]);
}
