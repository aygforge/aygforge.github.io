// Writes dist/AbyssFrontier_Source.zip (deflate, no dependency). Excludes dist, node_modules and other archives.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateRawSync, crc32 } from 'node:zlib';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), files = [];
(function walk(d) { for (const e of readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) { if (e.name.startsWith('.') || ['dist', 'node_modules'].includes(e.name)) continue; const f = join(d, e.name); e.isDirectory() ? walk(f) : files.push(f); } })(root);
const parts = [], dir = []; let off = 0;
for (const f of files) {
  const name = Buffer.from('abyss-frontier/' + relative(root, f).split('\\').join('/')), raw = readFileSync(f), z = deflateRawSync(raw, { level: 9 }), h = Buffer.alloc(30), c = Buffer.alloc(46), crc = crc32(raw) >>> 0;
  h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x800, 6); h.writeUInt16LE(8, 8); h.writeUInt16LE(0, 10); h.writeUInt16LE(0x5a21, 12); h.writeUInt32LE(crc, 14); h.writeUInt32LE(z.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(name.length, 26);
  c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); h.copy(c, 6, 4, 30); c.writeUInt32LE(off, 42); parts.push(h, name, z); dir.push(c, name); off += 30 + name.length + z.length;
}
const cd = Buffer.concat(dir), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
const out = join(root, 'dist/AbyssFrontier_Source.zip'); writeFileSync(out, Buffer.concat([...parts, cd, end])); console.log(`packed ${files.length} files, ${((off + cd.length) / 1024).toFixed(0)} KB`);
