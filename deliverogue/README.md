# DeliveRogue – Premium Visual Overhaul (kaynak paket)

Oyundaki bütün görseller bu klasördeki JavaScript ve CSS ile çalışma anında çizilir. Pakette görsel dosya, harici font veya CDN bağlantısı yoktur.

## Derleme

Node.js 20 veya üzeri gerekir.

```bash
npm install
npm run build
```

Çıktılar `dist/` klasörüne yazılır:

- `DeliveRogue_PremiumVisualOverhaul_Standalone.html`: oyunun tamamı, tek dosya
- `DeliveRogue_PremiumArt_AssetViewer.html`: asset viewer, tek dosya

`node tools/build.mjs --dev` okunabilir (sıkıştırılmamış) sürüm üretir. Oyun adresine `?debug=1` eklenirse `window.__DR` test arayüzü açılır; normal kullanımda kapalıdır.

## Testler

Testler Chromium ile çalışır, bu yüzden bir kez Playwright kurulmalıdır:

```bash
npm install --no-save playwright
npx playwright install chromium
npm test                                          # bütün gruplar
node tests/run.mjs /yol/DeliveRogue_Phase13a_Standalone.html   # orijinalle karşılaştırma testleri dahil
```

| Dosya | Ne denetler |
|---|---|
| `tests/static.mjs` | Çıktıda raster görsel, uzak adres, harici font ve emoji olmadığı |
| `tests/art.mjs` | Her asset çiziliyor mu, birbirinden farklı mı, animasyonlar hareket ediyor mu |
| `tests/core-diff.mjs` | Oyun mantığı fonksiyonları orijinalle aynı mı |
| `tests/parity.mjs` | Aynı girdiyle iki sürüm adım adım aynı sonucu veriyor mu |
| `tests/parity-boss.mjs` | 10 boss baştan sona, üç evreyle, iki sürümde adım adım aynı mı |
| `tests/parity-meta.mjs` | Kayıt, migration ve ekonomi eşliği |
| `tests/modes.mjs` | Bütün oyun modları başlıyor, bitiyor ve ödülü bir kez veriyor mu |
| `tests/flows.mjs` | Duraklatma, arka plan, revive, ayarlar, dokunmatik kontroller, offline |
| `tests/ui.mjs` | Altı ekran oranında taşma, küçük buton, ekran dışı panel |
| `tests/tele.mjs` | Boss uyarı alanı gerçek hasar alanını kapsıyor mu |
| `tests/viewer.mjs` | Asset viewer'ın bütün sayfaları |

## Klasörler

| Klasör | İçerik |
|---|---|
| `src/art/engine.js` | Piksel çizim çekirdeği, malzemeler, ışık, kontur, önbellek |
| `src/art/anim.js` | Düşman pozları ve animasyon zamanlaması |
| `src/art/courier.js` | Kurye, motosiklet ve altı kostüm |
| `src/art/enemies/`, `src/art/bosses/` | Restoran başına düşman ve boss çizimleri |
| `src/art/env/` | Zemin, duvar, mobilya, dekor, istasyon, boss arenası |
| `src/art/icons/` | Yetenek, evrim, ekipman, paket, başarım ve arayüz simgeleri |
| `src/art/{vfx,uikit,controls,font,logo,scenes,portraits}.js` | Efektler, paneller, HUD parçaları, yazı tipi, logo, menü sahneleri |
| `src/render/` | Sahne çizimi, HUD, savaş efektleri, ön üretim işçisi (Web Worker) |
| `src/ui/` | Ekranlar ve stil dosyası |
| `src/core/`, `src/data/` | Oyun mantığı ve veriler (orijinalden modüllere ayrıldı, davranış değişmedi) |
| `src/viewer/` | Asset viewer |
| `tools/build.mjs` | Derleyici |
| `tools/docs.mjs` | Manifesto ve kapsama tablolarını koddan üretir |

## Yeni görsel eklemek

- **Düşman:** `src/art/enemies/<restoran>.js` içinde `def("KOD", { draw(p, P) { … } })`. `P` o karenin pozudur; tek çizim fonksiyonu bütün durumları üretir.
- **Mobilya:** `src/art/env/props_a.js` veya `props_b.js` içindeki `KITS` listesine yeni bir çizim fonksiyonu.
- **İkon:** `src/art/icons/` altındaki ilgili tabloya yeni bir satır.
- Ardından `npm run build` ve `node tools/docs.mjs`.
