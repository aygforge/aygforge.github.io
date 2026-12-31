// node scripts/package.mjs — son teslim dosyaları: Web.zip, Source.zip, README karma tablosu, SHA256SUMS.txt. Bağımlılık yok.
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { resolve, relative, join } from 'node:path';
import { createHash } from 'node:crypto';
import { deflateRawSync, crc32 } from 'node:zlib';
import { ROOT, bundle, page } from './build.mjs';

const D = resolve(ROOT, 'dist'), sha = (b) => createHash('sha256').update(b).digest('hex');
function walk(dir, skip) { const out = []; for (const n of readdirSync(dir).sort()) { const p = join(dir, n), r = relative(ROOT, p).replace(/\\/g, '/'); if (skip.some((s) => r === s || n === s)) continue; if (statSync(p).isDirectory()) out.push(...walk(p, skip)); else out.push([r, readFileSync(p)]); } return out; }
// Küçük ZIP yazıcı: deflate, UTF-8 adlar, sabit tarih (aynı kaynak → aynı arşiv)
export function zip(files) {
  const parts = [], central = []; let off = 0; const TIME = 0, DATE = ((2026 - 1980) << 9) | (12 << 5) | 31;
  for (const [name, data] of files) {
    const nm = Buffer.from(name), z = deflateRawSync(data, { level: 9 }), crc = crc32(data) >>> 0, h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x800, 6); h.writeUInt16LE(8, 8); h.writeUInt16LE(TIME, 10); h.writeUInt16LE(DATE, 12); h.writeUInt32LE(crc, 14); h.writeUInt32LE(z.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(nm.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(0x314, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x800, 8); c.writeUInt16LE(8, 10); c.writeUInt16LE(TIME, 12); c.writeUInt16LE(DATE, 14); c.writeUInt32LE(crc, 16); c.writeUInt32LE(z.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(nm.length, 28); c.writeUInt32LE((0o100644 << 16) >>> 0, 38); c.writeUInt32LE(off, 42);
    parts.push(h, nm, z); central.push(c, nm); off += 30 + nm.length + z.length;
  }
  const cd = Buffer.concat(central), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16); return Buffer.concat([...parts, cd, e]);
}
const put = (n, b) => { writeFileSync(resolve(D, n), b); console.log(n, (b.length / 1024).toFixed(0) + ' KB'); };

// 1) Web klasörü: aynı oyun, ayrı yerel dosyalar
let html = readFileSync(resolve(ROOT, 'index.html'), 'utf8');
html = html.replace('<link rel="icon" href="data:,">\n', '').replace(/<link rel="stylesheet"[^>]*>/, '<link rel="stylesheet" href="game.css">\n<link rel="icon" type="image/png" href="icon.png">').replace(/<script type="module"[^>]*><\/script>/, '<script src="game.js"></script>')
  .replace('<head>', '<head>\n<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'self\' file:; style-src \'self\' \'unsafe-inline\' file:; img-src \'self\' data: blob: file:; connect-src \'none\'; form-action \'none\'; base-uri \'none\'">');
const web = [['index.html', Buffer.from(html)], ['game.css', readFileSync(resolve(ROOT, 'styles/game.css'))], ['game.js', Buffer.from(bundle('src/main.js'))], ['icon.png', readFileSync(resolve(D, 'RoadsideRestaurant_Icon.png'))], ['OKU.txt', Buffer.from('Roadside Restaurant / Yol Üstü Restoran - AygForge\nindex.html dosyasını açın ya da bu klasörü herhangi bir statik sunucuya koyun. İnternet gerekmez.\nOpen index.html, or put this folder on any static host. No internet needed.\n')]];
put('RoadsideRestaurant_Web.zip', zip(web));

// 2) README karma tablosu (kaynak arşivi README'yi içerdiği için kendi özeti yalnız SHA256SUMS.txt'dedir)
const OUT = ['RoadsideRestaurant_Standalone.html', 'RoadsideRestaurant_Web.zip', 'RoadsideRestaurant_AssetViewer.html', 'RoadsideRestaurant_Icon.png', 'RoadsideRestaurant_KeyArt.png'];
const row = (n) => { const b = readFileSync(resolve(D, n)); return `| \`${n}\` | ${b.length.toLocaleString('tr-TR')} | \`${sha(b)}\` |`; }, R = resolve(ROOT, 'README_TR.md');
writeFileSync(R, readFileSync(R, 'utf8').replace(/<!-- karma:bas -->[\s\S]*<!-- karma:son -->/, `<!-- karma:bas -->\n| Dosya | Bayt | SHA-256 |\n|---|---:|---|\n${OUT.map(row).join('\n')}\n<!-- karma:son -->`));

// 3) Kaynak arşivi
const src = walk(ROOT, ['dist', 'build', 'node_modules', 'test-results', 'tests/e2e/out', '.git', '.DS_Store']).map(([n, b]) => ['RoadsideRestaurant_HTML5/' + n, b]);
const leak = src.filter(([, b]) => /(ghp_|github_pat_|sk-[a-zA-Z0-9]{20}|AKIA[0-9A-Z]{16}|BEGIN [A-Z ]*PRIVATE KEY|@gmail\.com)/.test(b.toString('latin1'))); if (leak.some(([n]) => !n.endsWith('package.mjs'))) throw new Error('kimlik bilgisi benzeri metin: ' + leak.map((l) => l[0]));
put('RoadsideRestaurant_Source.zip', zip(src)); console.log(src.length + ' kaynak dosya');

// 4) Belgeler dist'e kopyalanır, tüm özetler yazılır
for (const n of ['README_TR.md', 'CHANGELOG.md', 'QA_REPORT.md', 'BALANCE_REPORT.md', 'ASSET_MANIFEST.json', 'CONTENT_COUNTS.md']) copyFileSync(resolve(ROOT, n), resolve(D, n));
const all = readdirSync(D).filter((n) => n !== 'SHA256SUMS.txt' && statSync(resolve(D, n)).isFile()).sort(); put('SHA256SUMS.txt', Buffer.from(all.map((n) => `${sha(readFileSync(resolve(D, n)))}  ${n}`).join('\n') + '\n'));
