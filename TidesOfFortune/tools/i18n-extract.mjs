// Kaynaktaki çevrilebilir metinleri toplar → i18n/source.json ve çeviri iş dosyaları (i18n/work/NNN.tr.tsv).
// Var olan çeviriler (i18n/en.json) korunur; iş dosyalarına yalnız çevrilmemiş metinler yazılır.
// Kullanım: node tools/i18n-extract.mjs [parça başına metin, varsayılan 180]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findTexts, findTurkishRegex } from './i18n-lib.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PER = Number(process.argv[2] || 180);
const files = [];
const walk = (d) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (p.endsWith('.js')) files.push(p); } };
walk(path.join(root, 'src'));
// veri dosyaları önce (bağlam), sonra sahneler, arayüz, sistemler
const rank = (f) => (f.includes('/data/') ? 0 : f.includes('/presentation/') ? 1 : f.includes('/ui/') ? 2 : 3);
files.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
const keys = new Map(); // anahtar → { kind, files:Set }
const regex = [];
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  const rel = path.relative(root, f);
  for (const t of findTexts(src)) {
    if (!keys.has(t.key)) keys.set(t.key, { kind: t.kind, files: new Set() });
    keys.get(t.key).files.add(rel);
  }
  for (const r of findTurkishRegex(src)) if (/[çğıöşüÇĞİÖŞÜ]|[a-z]{4,}/.test(r.pattern)) regex.push(`${rel}:${r.line} /${r.pattern}/`);
}
const dir = path.join(root, 'i18n');
fs.mkdirSync(path.join(dir, 'work'), { recursive: true });
const enPath = path.join(dir, 'en.json');
const en = fs.existsSync(enPath) ? JSON.parse(fs.readFileSync(enPath, 'utf8')) : {};
const list = [...keys.entries()].map(([key, v], i) => ({ id: i + 1, key, kind: v.kind, files: [...v.files] }));
fs.writeFileSync(path.join(dir, 'source.json'), JSON.stringify(list, null, 1));
const todo = list.filter((x) => en[x.key] == null);
const esc = (s) => s.replace(/\\/g, '\\\\').replace(/\t/g, '\\t').replace(/\n/g, '\\n');
let n = 0;
for (let i = 0; i < todo.length; i += PER) {
  n++;
  const part = todo.slice(i, i + PER);
  const lines = []; let lastFile = '';
  for (const x of part) { if (x.files[0] !== lastFile) { lines.push(`# ${x.files[0]}`); lastFile = x.files[0]; } lines.push(`${x.id}\t${esc(x.key)}`); }
  fs.writeFileSync(path.join(dir, 'work', `${String(n).padStart(3, '0')}.tr.tsv`), lines.join('\n') + '\n');
}
fs.writeFileSync(path.join(dir, 'regex.txt'), regex.join('\n') + '\n');
console.log(`${list.length} metin (${list.filter((x) => x.kind === 't').length} şablon), çevrilmemiş ${todo.length} → ${n} iş dosyası; Türkçe içeren düzenli ifade ${regex.length}`);
