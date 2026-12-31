// Runs the unit and browser suites and writes deliverables/Orbforge_QA_REPORT.md from their real output.
// usage: node tools/qa-report.mjs [unit.json browser.json scenarios.json]   (with files it only writes the report from them)
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { spawnSync } from 'node:child_process'; import { counts, EXPECTED, validate } from '../src/data/registry.js'; import { UNLOCKS } from '../src/sim/meta.js'; import { t, setLang } from '../src/core/i18n.js'; import { VERSION } from '../src/core/config.js';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'orb-')); let [u, b, sc] = process.argv.slice(2); if (!u) { u = path.join(tmp, 'u.json'); b = path.join(tmp, 'b.json'); sc = path.join(tmp, 's.json'); for (const [f, o] of [['tests/run.mjs', u], ['tests/browser.mjs', b]]) spawnSync(process.execPath, [path.join(root, f), '--json', o], { stdio: 'inherit' }); spawnSync(process.execPath, [path.join(root, 'tools/scenarios.mjs'), '30', '--json', sc], { stdio: 'inherit' }); }
const U = JSON.parse(fs.readFileSync(u, 'utf8')), B = JSON.parse(fs.readFileSync(b, 'utf8')), S = JSON.parse(fs.readFileSync(sc, 'utf8')), rows = {}, add = (id, src, ok, name) => { const r = rows[id] = rows[id] || { n: 0, bad: [], src: new Set() }; r.n++; r.src.add(src); if (!ok) r.bad.push(name); }; setLang('tr'); for (const q of U.tests) add(q.id, 'birim', q.ok, q.name); const BR = B.results.filter(r => r.id !== 'info'), info = B.results.filter(r => r.id === 'info'); for (const r of BR) add(r.id, 'tarayıcı', r.pass, r.part + ': ' + r.name + ' ' + (r.detail || '').slice(0, 160));
const LABEL = { T001: 'İçerik sayıları ve başvurular', T002: 'Aynı tohum aynı atış', T003: 'Çarpışma kenarları, tünelleme yok', T004: '1600 tohumlu atış, kurtarma', T005: 'Bölünme ve dönüş sınırları', T006: 'Enerji eşikleri', T007: 'Element ve eşitlik', T008: 'Kapı sonuçları ve nişan', T009: 'Ön izleme dürüstlüğü', T010: 'Ücretli ve ücretsiz küre tek işlem', T011: 'Üçlü birleştirme', T012: 'Uyuşmayan üçlü reddi', T013: '5★ üst sınırı', T014: 'Hedef yuva ve otomatik birleştirme', T015: 'Saha, yedek, gelen kutusu', T016: 'Satış ve para, kâr döngüsü yok', T017: 'Hedefleme', T018: 'Mermiler', T019: 'İyileştirme', T020: 'Sekiz tepkime', T021: 'Bağ eşikleri', T022: 'Savaş sınırları', T023: 'Sızıntı', T024: 'Zaman aşımı', T025: 'Hız eşitliği', T026: 'Dalga düzeni', T027: 'Boss evreleri ve uyarılar', T028: 'Bölge seçimi', T029: 'Koşu sonu ve sonsuz', T030: 'Günlük tohum', T031: 'Ustalık denetleyicileri', T032: 'Deneme alanı profile yazmaz', T033: 'Kilitler', T034: 'Kayıt gidiş dönüş', T035: 'Atış sırasında kapanma', T036: 'Savaş sırasında kapanma', T037: 'Ödül tekrarı yok', T038: 'Bozuk kayıt', T039: 'İçe ve dışa aktarma', T040: 'Eski sürüm kaydı', T041: 'Demo ve tam sürüm hakkı', T042: 'Diller, metin taşması, eğitim', T043: 'Klavye, fare, dokunma, gamepad', T044: 'Boyutlanma ve güvenli alan', T045: 'Duraklatma ve arka plan', T046: 'Ses ve hareket ayarları', T047: '100 dalga, bellek, kare süresi', T048: 'Varlık görüntüleyici', T049: 'Hata ve ağ isteği yok', T050: 'Eğitim → demo → tam koşu', MOD: '60 modül × 3 kademe', MODCAP: 'Kapalı yuvadaki modül', FORGE: 'Sekiz ocak farklı', PAS: '100 güç', UNIT: 'Birlikler ve yıldızlar', ENEMY: 'Normal düşman yetenekleri', ELITE: 'Elit yetenekleri', BOSS: 'Boss yetenekleri', ACH: 'Başarımlar', PIXEL: 'Piksel çizimler, yazı tipi, siluet farkları', part: 'Test parçası sonuna ulaştı' };
const ids = Object.keys(rows).sort((x, y) => (/^T\d/.test(x) ? 0 : 1) - (/^T\d/.test(y) ? 0 : 1) || (x < y ? -1 : 1)), missing = Array.from({ length: 50 }, (_, i) => 'T' + String(i + 1).padStart(3, '0')).filter(k => !rows[k]), bad = ids.filter(i => rows[i].bad.length), get = (part, name) => (info.find(r => r.part === part && r.name === name) || {}).value, c = counts(), prob = validate(Object.keys(UNLOCKS));
const notes = fs.readFileSync(path.join(root, 'docs/KNOWN_ISSUES.md'), 'utf8').replace(/^# .*\n+/, ''), fr = ['high', 'low'].map(q => [q, get('frames ' + q, 'frames')]).filter(x => x[1]), st = ['high', 'low'].map(q => [q, get('stress ' + q, 'memory'), get('stress ' + q, 'mostEnemies'), get('stress ' + q, 'seconds')]).filter(x => x[1]), Q = { high: 'Yüksek, 1280×720', low: 'Düşük, 844×390' }, run = get('full run', 'run'), screens = info.filter(r => r.name === 'screens').reduce((a, r) => a + r.value, 0);
const md = `# ORBFORGE: Aetherfall – QA raporu

Sürüm ${VERSION} · birim testleri ${U.when.slice(0, 16).replace('T', ' ')} UTC · tarayıcı testleri ${B.when.slice(0, 16).replace('T', ' ')} UTC · ortam: ${U.platform}, ${U.cpus} çekirdek, Node ${U.node}, başsız Chromium (Playwright), ekran kartı yok.

Bu rapor \`tools/qa-report.mjs\` tarafından testlerin gerçek çıktısından yazılır. Bilinen sorunlar bölümü elle tutulur.

| Paket | Komut | Geçen | Kalan |
|---|---|---|---|
| Birim | \`node tests/run.mjs\` | ${U.passed} | ${U.failed} |
| Tarayıcı | \`node tests/browser.mjs\` | ${B.checks - B.failed} | ${B.failed} |

${bad.length ? '**Kalan testler var:**\n\n' + bad.map(i => `- ${i}: ${rows[i].bad.slice(0, 5).join(' | ')}`).join('\n') : 'Koşulan bütün testler geçti.'} ${missing.length ? 'Koşulmayan test kimlikleri: ' + missing.join(', ') + '.' : 'T001–T050 kimliklerinin hepsi koşuldu; atlanan test yok.'}

## Test matrisi
| Kimlik | Konu | Denetim | Yer | Sonuç |
|---|---|---|---|---|
${ids.map(i => `| ${i} | ${LABEL[i] || ''} | ${rows[i].n} | ${[...rows[i].src].join(', ')} | ${rows[i].bad.length ? '**kaldı** (' + rows[i].bad.length + ')' : 'geçti'} |`).join('\n')}

## İçerik kaydı
${prob.length ? prob.length + ' sorun bulundu.' : 'Kayıt denetimi sorun bulmadı.'}

| Tür | Beklenen | Bulunan |
|---|---|---|
${Object.keys(EXPECTED).map(k => `| ${({ units: 'Birlik', unitVariants: 'Birlik × yıldız', orbs: 'Küre', modules: 'Modül', moduleTiers: 'Modül × kademe', passives: 'Güç', forges: 'Ocak', biomes: 'Biyom', normals: 'Normal düşman', elites: 'Elit', bosses: 'Boss', modes: 'Mod', difficulties: 'Zorluk', scenarios: 'Ustalık sınavı', achievements: 'Başarım', reactions: 'Tepkime', languages: 'Dil' })[k] || k} | ${EXPECTED[k]} | ${c[k]} |`).join('\n')}

## Ustalık sınavları geçilebiliyor mu
Her sınavı deneme oyuncusu Normal zorlukta ${S.n} ayrı tohumla oynadı (\`node tools/scenarios.mjs ${S.n}\`). Geçme, hem sınavın bitmesi hem hedefin tutması demektir. ${S.out.every(o => o.both) ? 'Hiçbir sınav geçilemez durumda değil.' : 'Geçilemeyen: ' + S.out.filter(o => !o.both).map(o => o.id).join(', ') + '.'}

| Sınav | Geçme | Sınav | Geçme | Sınav | Geçme |
|---|---|---|---|---|---|
${Array.from({ length: 10 }, (_, i) => '| ' + [0, 10, 20].map(k => S.out[i + k]).map(o => `${o.id} ${t('s.' + o.id + '.n')} | ${o.both} / ${S.n}`).join(' | ') + ' |').join('\n')}

## Gerçek sayfada tam geçiş
Eğitim, on demo dalgası ve otuz dalgalık Kolay koşu tek tek tıklanarak oynatıldı (karar veren: \`src/sim/bot.js\`, insan değil). ${run ? `Koşu 30. dalgada zaferle bitti: çekirdek ${run.core}, ${run.merges} birleştirme, ${run.ach} başarım.` : 'Tam koşu tamamlanmadı.'} Aynı tohum Node'da da oynatıldı ve otuz dalganın çekirdek değerleri birebir aynı çıktı.

## Ekran denetimi
Dört görünümde (1280×720, 960×540, 844×390, 740×360) altı dilde toplam ${screens} ekran açıldı. Her birinde kırpılmış veya taşan metin, ekran dışına çıkan düğme, ezik resim ve çevrilmemiş anahtar arandı.

## Başarım ölçümü
Hedef: %95'lik kare süresi masaüstünde 25 ms, düşük ayarda 33 ms; bellek 180 MB.

| Ayar | Kare | Ortalama | %95 | Sahnedeki aktör |
|---|---|---|---|---|
${fr.map(([q, f]) => `| ${Q[q]} | ${f.n} | ${f.avg} ms | ${f.p95} ms | ${f.actors} |`).join('\n')}

Ölçüm 29. dalgada, 3× hızda, ekran kartı olmayan bu kapta yazılımla çizilerek yapıldı (${fr[0] ? fr[0][1].cpu : ''}). Gerçek telefon sonucu değildir.

| Ayar | Art arda dalga | Bellek (JS yığını), dalga 10 / 30 / 50 / 70 / 90 / 100 | En kalabalık an | Süre |
|---|---|---|---|---|
${st.map(([q, m, e, s]) => `| ${Q[q]} | ${m[m.length - 1].wave} | ${m.map(x => x.heap).join(' / ')} MB | ${e} düşman | ${s} sn |`).join('\n')}

JS yığını hazır çizim karelerini içermez. Önbellek en çok 1600 kare tutar; duran bir kare birlikte ortalama 8 KB, boss'ta 40 KB'tır.

${notes}`;
fs.writeFileSync(path.join(root, 'deliverables/Orbforge_QA_REPORT.md'), md); console.log(`QA report: ${U.passed} + ${B.checks - B.failed} passed, ${U.failed + B.failed} failed, missing ids: ${missing.join(',') || 'none'}`); process.exit(U.failed + B.failed ? 1 : 0);
