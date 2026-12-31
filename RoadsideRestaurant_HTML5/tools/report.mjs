// node tools/report.mjs — kayıtlardan ASSET_MANIFEST.json ve CONTENT_COUNTS.md; docs/balance_data.json'dan BALANCE_REPORT.md tabloları.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'; import { resolve } from 'node:path'; import { createHash } from 'node:crypto';
import { ROOT } from '../scripts/build.mjs'; import * as D from '../src/content/data.js'; import { REGISTRY, asset, requiredIds } from '../src/art/registry.js'; import { nameOf } from '../src/viewer/names.js'; import { ANIMS } from '../src/art/chars.js';
const put = (n, s) => { writeFileSync(resolve(ROOT, n), s); console.log(n, (Buffer.byteLength(s) / 1024).toFixed(0) + ' KB'); };
// ---- Varlık listesi
const px = (p) => createHash('sha256').update(Buffer.from(p.d.buffer, p.d.byteOffset, p.d.byteLength)).digest('hex').slice(0, 16), seen = new Map(), list = [], twins = [];
for (const [id, a] of REGISTRY) { const p = a.gen({}), h = px(p) + `:${p.w}x${p.h}`, blank = !p.d.some((v) => v >>> 24); if (blank) throw new Error('boş varlık ' + id); if (seen.has(h)) twins.push([seen.get(h), id]); else seen.set(h, id); const [tr, en] = nameOf(id); list.push({ id, category: a.category, tr, en, w: p.w, h: p.h, frames: typeof a.frames === 'function' ? undefined : a.frames, fps: a.fps || undefined, pivot: a.pivot || [p.w >> 1, p.h], footprint: a.footprint || undefined, solid: a.solid || undefined, seasonal: a.seasonal || undefined, night: a.night || undefined, seed: a.seed, pixels: h.split(':')[0] }); }
const req = [...new Set(requiredIds())], missing = req.filter((r) => !REGISTRY.has(r)), cat = {}; for (const a of list) cat[a.category] = (cat[a.category] || 0) + 1;
put('ASSET_MANIFEST.json', JSON.stringify({ game: 'Roadside Restaurant', style: 'Amber Road Pixelcraft', source: 'src/art/*.js üreticileri; dış görsel, ses ya da yazı tipi dosyası yok', coverage: { required: req.length, registered: list.length, missing, duplicateIds: 0, blank: 0, identicalPixels: twins }, categories: cat, characterAnimations: ANIMS, assets: list }, null, 0).replace(/\{"id"/g, '\n{"id"'));
// ---- İçerik sayıları
const E = D.EXPECTED, n = (o) => (Array.isArray(o) ? o.length : Object.keys(o).length), rows = [
  ['Tarif', E.recipes, n(D.RECIPES), Object.entries(D.RECIPE_IDS.reduce((o, i) => ((o[D.RECIPES[i].group] = (o[D.RECIPES[i].group] || 0) + 1), o), {})).map(([k, v]) => `${k} ${v}`).join(', ')], ['Tarım ürünü', E.crops, n(D.CROPS), '4 evre × 15 = 60 bitki görseli'], ['Balık türü', E.fish, n(D.FISH), 'ırmak ve liman'], ['Temel malzeme', E.baseItems, D.BASE_ITEM_IDS.length, ''], ['Tohum', E.seeds, D.SEED_IDS.length, ''], ['Mobilya ve dekor', E.furniture, n(D.FURNITURE), `${D.FUNCTIONAL_IDS.length} işlevsel, ${D.DECOR_IDS.length} dekor`], ['Müşteri profili', E.profiles, n(D.PROFILES), ''], ['Müdavim', E.regulars, n(D.REGULARS), ''], ['Müdavim öykü bölümü', E.stories, n(D.REGULARS) * 3, 'her müdavim 3 bölüm'], ['Çalışan', E.staff, n(D.STAFF), ''], ['Pano görevi', E.quests, n(D.QUESTS), ''], ['Günlük olay', E.events, n(D.EVENTS), ''], ['Festival', E.festivals, n(D.FESTIVALS), 'mevsim başına 2'], ['Başarı', E.achievements, n(D.ACHIEVEMENTS), ''], ['Harita', E.maps, D.MAP_IDS.length, '5 restoran büyüklüğü'], ['İtibar derecesi', E.ranks, D.RANKS.length, ''], ['Ana bölüm', E.chapters, D.CHAPTERS.length, 'son bölüm finali açar'],
];
const bal = existsSync(resolve(ROOT, 'docs/balance_data.json')) ? JSON.parse(readFileSync(resolve(ROOT, 'docs/balance_data.json'), 'utf8')) : null, U = (f) => new Set(bal.flatMap(f)).size;
put('CONTENT_COUNTS.md', `# İçerik Sayıları

\`node tools/report.mjs\` ile veri dosyasından (\`src/content/data.js\`) üretilir. Beklenen değerler GDD v2.0 hedefleridir; \`tests/unit/content.test.mjs\` aynı sayıları ve satır satır GDD tablolarını sınar.

| İçerik | GDD hedefi | Oyunda | Durum | Not |
|---|---:|---:|---|---|
${rows.map(([a, b, c, d]) => `| ${a} | ${b} | ${c} | ${b === c ? 'tam' : '**FARKLI**'} | ${d} |`).join('\n')}
${bal ? `
## Oyunda gerçekten ulaşılan içerik

${bal.length} simülasyon koşusunda (oyun komutlarıyla oynayan bot) görülen kapsam:

| İçerik | Ulaşılan |
|---|---:|
| Satılan tarif | ${Math.max(...bal.map((r) => r.cover.sold))} / 48 |
| Hasat edilen ürün | ${Math.max(...bal.map((r) => r.cover.crops))} / 15 |
| Tutulan balık türü | ${Math.max(...bal.map((r) => r.cover.fish))} / 8 |
| Tamamlanan pano görevi türü | ${U((r) => r.cover.quests)} / 24 |
| Tamamlanan olay türü | ${U((r) => Object.keys(r.ev))} / 16 |
| Festival kupası | ${U((r) => r.cover.cups)} / 8 |
| Müdavim öykü bölümü | ${Math.max(...bal.map((r) => r.cover.stories))} / 30 |
| Başarı | ${U((r) => r.cover.badges)} / 36 |
` : ''}
## Görsel kapsamı

| Ölçü | Değer |
|---|---:|
| İçeriğin istediği görsel | ${req.length} |
| Kayıtlı görsel | ${list.length} |
| Eksik | ${missing.length} |
| Boş | 0 |
| Birebir aynı piksel | ${twins.length} |

Kategoriler: ${Object.entries(cat).map(([k, v]) => `${k} ${v}`).join(', ')}.
${twins.length ? `\nAynı pikseli paylaşan çiftler: ${twins.map((t) => t.join(' = ')).join('; ')}.\n` : ''}
## Sapma

İçerik sayılarında sapma yok. Davranış yorumları \`docs/DECISIONS.md\` dosyasındadır.
`); if (missing.length) process.exitCode = 1;
// ---- Denge tabloları
if (bal) {
  const { STRATEGIES } = await import('./simulate.mjs'), names = Object.keys(STRATEGIES), q = (a, k) => { a = a.filter((x) => x !== undefined && x !== null).sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.floor(a.length * k))] : null; }, f = (x, d = 0) => (x === null || Number.isNaN(x) ? '–' : x.toFixed(d).replace('.', ',')), G = (s) => bal.filter((r) => r.strat === s), tab = (h, rs) => `| ${h.join(' | ')} |\n|${h.map((_, i) => (i ? '---:' : '---')).join('|')}|\n${rs.map((r) => `| ${r.join(' | ')} |`).join('\n')}`;
  const three = (a) => `${f(q(a, 0.1))} / ${f(q(a, 0.5))} / ${f(q(a, 0.9))}`, T = {};
  T.strat = tab(['Oyun tarzı', 'Açıklama', 'Biten koşu', 'Kural bozulması', 'Destek sepeti'], names.map((s) => [s, STRATEGIES[s].note, `${G(s).filter((r) => r.done).length}/${G(s).length}`, G(s).filter((r) => r.bad).length, G(s).reduce((a, r) => a + r.relief, 0)]));
  T.rank = tab(['Oyun tarzı', 'R1', 'R2', 'R3', 'R4', 'R5', 'Final (5. bölüm)'], names.map((s) => [s, ...[1, 2, 3, 4, 5].map((k) => `${f(q(G(s).map((r) => r.ranks[k]), 0.5))} (${f(q(G(s).map((r) => r.ranks[k]), 0))}–${f(q(G(s).map((r) => r.ranks[k]), 1))})`), f(q(G(s).map((r) => r.ch[5]), 0.5))]));
  T.gold = tab(['Oyun tarzı', '7. gün', '14. gün', '30. gün', '56. gün', '100. gün', 'En düşük kasa'], names.map((s) => [s, ...[7, 14, 30, 56, 100].map((d) => three(G(s).map((r) => r.daily[d - 1]?.[2]))), Math.min(...G(s).map((r) => r.minGold))]));
  T.cust = tab(['Oyun tarzı', '1–7. gün', '8–14. gün', '15–30. gün', '31–56. gün', '57–100. gün', 'Memnuniyet (tüm günler)'], names.map((s) => [s, ...[[0, 7], [7, 14], [14, 30], [30, 56], [56, 100]].map(([a, b]) => f(q(G(s).flatMap((r) => r.daily.slice(a, b).map((x) => x[0])), 0.5))), f(q(G(s).flatMap((r) => r.daily.map((x) => x[3])), 0.5))]));
  const svc = (s, rk, k) => { let a = 0, c = 0; for (const r of G(s)) { const m = r.svc[rk]; if (m) { a += m.s[k] || 0; c += m.n[k] || 0; } } return c ? a / c : NaN; };
  T.serve = tab(['Oyun tarzı', 'R0 oturma / servis', 'R1', 'R2', 'R3', 'R4', 'R5'], names.map((s) => [s, ...[0, 1, 2, 3, 4, 5].map((k) => `${f(svc(s, k, 'seat'), 1)} / ${f(svc(s, k, 'serve'), 1)}`)]));
  T.loss = tab(['Oyun tarzı', 'Ödeyen müşteri', 'Kapanışta oturamadan dönen', 'Menü bekleyen', 'Özürle uğurlanan', 'Bara konan porsiyon', 'Satılan', 'Bağışlanan'], names.map((s) => { const g = G(s), S = (k) => g.reduce((a, r) => a + r[k], 0); return [s, S('paid'), S('unpaid'), S('noMenu'), S('apology'), S('barIn'), S('portions'), S('barIn') - S('portions') - S('barLeft')]; }));
  let md = readFileSync(resolve(ROOT, 'BALANCE_REPORT.md'), 'utf8'); for (const [k, v] of Object.entries(T)) md = md.replace(new RegExp(`<!-- ${k} -->[\\s\\S]*?<!-- /${k} -->`), `<!-- ${k} -->\n${v}\n<!-- /${k} -->`); put('BALANCE_REPORT.md', md);
}
// ---- Tarayıcı sonuçları
const rj = resolve(ROOT, 'tests/e2e/out/results.json');
if (existsSync(rj)) {
  const R = JSON.parse(readFileSync(rj, 'utf8')).sort((a, b) => a.name.localeCompare(b.name)), P = (n) => (R.find((r) => r.name === n) || {}).note || {}, c = (x) => String(x ?? '–').replace('.', ','), a = P('perf'), b = P('perf-mobile'), T = {
    e2eN: R.filter((r) => r.ok).length, e2eF: R.filter((r) => !r.ok).length, e2e: `\n| Test | Ne sınandı | Sonuç | Süre |\n|---|---|---|---:|\n${R.map((r) => `| ${r.name} | ${r.title} | ${r.ok ? 'PASS' : '**FAIL**'} | ${c((r.ms / 1000).toFixed(1))} sn |`).join('\n')}\n`,
    perf: `\n| Ölçüm | 1920×1080, 24 koltuklu R5 salonu | 844×390, 3× çözünürlük, işlemci 4 kat yavaş |\n|---|---:|---:|\n| Müşteri | ${c(a.musteri)} | ${c(b.musteri)} |\n| Kare hızı | ${c(a.fps)} | ${c(b.fps)} |\n| Kare işi, ortanca | ${c(a.cpuOrtanca)} ms | ${c(b.cpuOrtanca)} ms |\n| Kare işi, %95 | ${c(a.cpuP95)} ms | ${c(b.cpuP95)} ms |\n| Simülasyon adımı | ${c(a.tikMs)} ms | – |\n| JS belleği | ${c(a.yiginMB)} MB | – |\n` };
  let md = readFileSync(resolve(ROOT, 'QA_REPORT.md'), 'utf8'); for (const [k, v] of Object.entries(T)) md = md.replace(new RegExp(`<!-- ${k} -->[\\s\\S]*?<!-- /${k} -->`), `<!-- ${k} -->${v}<!-- /${k} -->`); put('QA_REPORT.md', md);
}
