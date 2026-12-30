// One command release: validate, test, build, copy documents, write the source archive and checksums.
// The archive holds exactly the files this build was made from. Archive dates are fixed, so equal sources give an equal file.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { crc32, deflateRawSync } from 'node:zlib';

const root = fileURLToPath(new URL('..', import.meta.url)); const at = (p) => `${root}/${p}`; const { version } = JSON.parse(readFileSync(at('package.json')));
const run = (...a) => execFileSync(process.execPath, a, { cwd: root, stdio: 'inherit' });

/** Minimal ZIP writer (deflate, UTF-8 names, no dates). entries: [name, Buffer][] */
export function zip(entries) {
  const parts = []; const dir = []; let offset = 0;
  for (const [name, data] of entries) {
    const n = Buffer.from(name); const packed = deflateRawSync(data, { level: 9 }); const head = Buffer.alloc(26);
    head.writeUInt16LE(20, 0); head.writeUInt16LE(0x800, 2); head.writeUInt16LE(8, 4); head.writeUInt16LE(0, 6); head.writeUInt16LE(0x5a21, 8);
    head.writeUInt32LE(crc32(data), 10); head.writeUInt32LE(packed.length, 14); head.writeUInt32LE(data.length, 18); head.writeUInt16LE(n.length, 22);
    parts.push(Buffer.from('504b0304', 'hex'), head, n, packed);
    const tail = Buffer.alloc(14); tail.writeUInt32LE((0o100644 << 16) >>> 0, 6); tail.writeUInt32LE(offset, 10);
    dir.push(Buffer.from('504b01021403', 'hex'), head, tail, n); offset += 30 + n.length + packed.length;
  }
  const index = Buffer.concat(dir); const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(index.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, index, end]);
}
const TOP = ['.gitignore', 'DESIGN_DECISIONS.md', 'IMPLEMENTATION_PLAN.md', 'README.md', 'index.html', 'package.json', 'package-lock.json', 'vite.config.js']; const DIRS = ['docs', 'electron', 'scripts', 'src', 'tests'];
const walk = (p) => readdirSync(at(p)).sort().flatMap((f) => { const q = `${p}/${f}`; return statSync(at(q)).isDirectory() ? walk(q) : [q]; });
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  run('scripts/validate-data.mjs'); run('--test', '--test-reporter=dot', 'tests/*.test.mjs'); run('scripts/build-standalone.mjs');
  const docs = readdirSync(at('docs')).filter((f) => f.startsWith('Reactor13_')); for (const f of docs) copyFileSync(at(`docs/${f}`), at(`release/${f}`)); for (const f of ['DESIGN_DECISIONS.md', 'IMPLEMENTATION_PLAN.md']) copyFileSync(at(f), at(`release/${f}`));
  const files = [...TOP, ...DIRS.flatMap(walk)].filter((f) => f !== 'electron/game.html' && !/(^|\/)(\.env|\.DS_Store)|\.(log|pem|pfx|key)$/.test(f));
  writeFileSync(at('release/Reactor13_Source.zip'), zip(files.map((f) => [`reactor13/${f}`, readFileSync(at(f))])));
  if (existsSync(at('release/screenshots'))) writeFileSync(at('release/Reactor13_Screenshots.zip'), zip(walk('release/screenshots').map((f) => [f.replace('release/screenshots/', ''), readFileSync(at(f))])));
  const out = readdirSync(at('release')).filter((f) => f !== 'SHA256SUMS.txt' && statSync(at(`release/${f}`)).isFile()).sort();
  writeFileSync(at('release/SHA256SUMS.txt'), out.map((f) => `${createHash('sha256').update(readFileSync(at(`release/${f}`))).digest('hex')}  ${f}\n`).join(''));
  console.log(`Reactor 13 ${version}: ${files.length} source files`); for (const f of out) console.log(`${(statSync(at(`release/${f}`)).size / 1024).toFixed(0).padStart(7)} KB  ${f}`);
}
