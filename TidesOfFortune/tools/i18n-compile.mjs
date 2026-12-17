// İş dosyalarındaki çevirileri (i18n/work/NNN.en.tsv) i18n/en.json'a işler ve denetler.
// Satır biçimi: "<id>\t<İngilizce>"   ("=" → aynen kalır, "#" ile başlayan satır yorum)
// Denetim: her {n} yer tutucusu korunmuş mu, eksik satır var mı.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'i18n');
const src = JSON.parse(fs.readFileSync(path.join(dir, 'source.json'), 'utf8'));
const byId = new Map(src.map((x) => [x.id, x]));
const enPath = path.join(dir, 'en.json');
const en = fs.existsSync(enPath) ? JSON.parse(fs.readFileSync(enPath, 'utf8')) : {};
const unesc = (s) => s.replace(/\\(n|t|\\)/g, (_, c) => (c === 'n' ? '\n' : c === 't' ? '\t' : '\\'));
const ph = (s) => [...s.matchAll(/\{(\d+)\}/g)].map((m) => m[1]).sort().join(',');
const errs = [];
let added = 0;
const work = path.join(dir, 'work');
for (const f of fs.readdirSync(work).filter((f) => f.endsWith('.en.tsv')).sort()) {
  const trIds = fs.readFileSync(path.join(work, f.replace('.en.', '.tr.')), 'utf8').split('\n').filter((l) => /^\d+\t/.test(l)).map((l) => Number(l.split('\t')[0]));
  const seen = new Set();
  for (const line of fs.readFileSync(path.join(work, f), 'utf8').split('\n')) {
    if (!/^\d+\t/.test(line)) continue;
    const i = line.indexOf('\t');
    const id = Number(line.slice(0, i));
    const val = line.slice(i + 1);
    const s = byId.get(id);
    if (!s) { errs.push(`${f}: bilinmeyen id ${id}`); continue; }
    seen.add(id);
    // Kaynağın baş/son boşlukları korunur (birleştirilen parçalar için önemli).
    const ws = s.key.match(/^(\s*)[\s\S]*?(\s*)$/);
    const out = val === '=' ? s.key : ws[1] + unesc(val).trim() + ws[2];
    if (s.kind === 't' && ph(out) !== ph(s.key)) { errs.push(`${f}: ${id} yer tutucu uyuşmuyor: "${s.key}" → "${out}"`); continue; }
    if (en[s.key] !== out) added++;
    en[s.key] = out;
  }
  const miss = trIds.filter((id) => !seen.has(id));
  if (miss.length) errs.push(`${f}: çevrilmemiş ${miss.length} satır (ilk: ${miss.slice(0, 5).join(', ')})`);
}
// Elle eklenen ya da aracın kaçırdığı metinler: "Türkçe<TAB>English" ("=" aynen bırakır)
const manualPath = path.join(dir, 'manual.tsv');
if (fs.existsSync(manualPath)) {
  for (const line of fs.readFileSync(manualPath, 'utf8').split('\n')) {
    if (!line.trim() || line.startsWith('#')) continue;
    const [k, v] = line.split('\t');
    if (v == null) { errs.push(`manual.tsv: sekme yok: ${line}`); continue; }
    const key = unesc(k), val = v === '=' ? key : unesc(v);
    if (en[key] !== val) added++;
    en[key] = val;
  }
}
fs.writeFileSync(enPath, JSON.stringify(en, null, 1) + '\n');
const total = src.length, done = src.filter((x) => en[x.key] != null).length;
console.log(`en.json: ${Object.keys(en).length} kayıt (+${added}); kaynak kapsamı ${done}/${total}`);
if (errs.length) { console.log('SORUNLAR:\n' + errs.join('\n')); process.exitCode = 1; }
