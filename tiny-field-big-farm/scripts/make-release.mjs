// Builds release/ from this source tree: pages, simulator CSV, screenshots, documents and two zips. Run the tests first; this script does not claim them.
import { createHash } from 'node:crypto'; import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'; import { join, relative, dirname } from 'node:path'; import { fileURLToPath } from 'node:url'; import { execFileSync } from 'node:child_process'; import { crc32, deflateRawSync } from 'node:zlib';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), out = join(root, 'release'), tmp = join(root, '.sim/release'), node = (...a) => execFileSync(process.execPath, a, { cwd: root, stdio: 'inherit' });
const walk = (dir, skip = []) => readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1)).flatMap((e) => (skip.includes(e.name) ? [] : e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
/** Plain zip with fixed timestamps, so the same source always gives the same archive. */
function zip(file, entries) {
  const body = [], index = []; let offset = 0;
  for (const [name, data] of entries) {
    const n = Buffer.from(name), z = deflateRawSync(data, { level: 9 }), meta = Buffer.alloc(26);
    meta.writeUInt16LE(20, 0); meta.writeUInt16LE(0x800, 2); meta.writeUInt16LE(8, 4); meta.writeUInt16LE(0, 6); meta.writeUInt16LE((46 << 9) | (12 << 5) | 30, 8); meta.writeUInt32LE(crc32(data), 10); meta.writeUInt32LE(z.length, 14); meta.writeUInt32LE(data.length, 18); meta.writeUInt16LE(n.length, 22);
    const local = Buffer.concat([Buffer.from('PK\x03\x04', 'latin1'), meta, n]), tail = Buffer.alloc(14); tail.writeUInt32LE((0o100644 << 16) >>> 0, 6); tail.writeUInt32LE(offset, 10);
    index.push(Buffer.from('PK\x01\x02', 'latin1'), Buffer.from([20, 3]), meta, tail, n); body.push(local, z); offset += local.length + z.length;
  }
  const dir = Buffer.concat(index), end = Buffer.alloc(22); end.write('PK\x05\x06', 'latin1'); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(offset, 16);
  writeFileSync(file, Buffer.concat([...body, dir, end])); console.log(relative(root, file), entries.length, 'files');
}
rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
node('scripts/build-standalone.mjs'); node('scripts/simulate.mjs', '--out', tmp); node('scripts/screenshots.mjs', join(tmp, 'shots'));
rmSync(out, { recursive: true, force: true }); mkdirSync(out);
for (const f of ['Standalone', 'AssetViewer']) copyFileSync(join(root, `dist/TinyFieldBigFarm_${f}.html`), join(out, `TinyFieldBigFarm_${f}.html`));
copyFileSync(join(tmp, 'TinyFieldBigFarm_Balance_Results.csv'), join(out, 'TinyFieldBigFarm_Balance_Results.csv')); copyFileSync(join(root, 'README.md'), join(out, 'README.md'));
for (const f of readdirSync(join(root, 'docs'))) if (f.endsWith('.md') && !f.includes('_GDD_')) copyFileSync(join(root, 'docs', f), join(out, f));
zip(join(out, 'TinyFieldBigFarm_Source.zip'), walk(root, ['node_modules', 'dist', '.sim', 'release', '.git', '.env']).map((f) => [`tiny-field-big-farm/${relative(root, f).replaceAll('\\', '/')}`, readFileSync(f)]));
zip(join(out, 'TinyFieldBigFarm_Screenshots.zip'), walk(join(tmp, 'shots')).map((f) => [relative(join(tmp, 'shots'), f), readFileSync(f)]));
writeFileSync(join(out, 'SHA256SUMS.txt'), readdirSync(out).sort().map((f) => `${createHash('sha256').update(readFileSync(join(out, f))).digest('hex')}  ${f}\n`).join(''));
for (const f of readdirSync(out)) console.log(String(statSync(join(out, f)).size).padStart(9), f);
