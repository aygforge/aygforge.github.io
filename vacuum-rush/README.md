# Vacuum Rush

Ayg Forge Studios için dikey ekran, çevrimdışı temizlik oyunu. Bağımlılık yok: Canvas 2D ve saf JavaScript.

Oynamak için `dist/VacuumRush_Standalone.html` dosyasını tarayıcıda aç.

## Derleme ve testler
Node.js 22 ile denendi. Derleme ve başsız testler paket kurulumu istemez.

| Komut | İş |
|---|---|
| `npm run build` | `dist/` içine oyunu ve görsel inceleyiciyi, `build/` içine test sürümünü yazar |
| `npm test` | Kayıtlar, bölümler, fizik, ilerleme, ekonomi, kayıt (32 kontrol, yaklaşık 3 sn) |
| `npm run sweep` | 200 bölümü gerçek fizikle %100 temizler (`node tests/sweep.mjs zero`: sıfır geliştirme) |
| `npm run balance` | Reklamsız 6 kampanyayı baştan sona oynar |
| `npm run e2e` | Tarayıcı testleri (Playwright ve Chromium gerekir). Parçalar: `flow`, `ui0`..`ui3`, `release` |
| `node tests/perf.cjs` | Kare süresi, açılış ve bellek. Tek başına çalıştır |
| `npm run shots` | `build/previews/` içine gerçek ekran görüntüleri |
| `node tools/package.mjs` | ZIP dosyalarını üretir ve kaynaktan yeniden derleme eşitliğini doğrular |

## Klasörler
`src/content` veriler ve bölüm planları, `src/game` simülasyon ve çizim, `src/art` kodla çizilen sanat, `src/meta` ilerleme ve ekonomi, `src/save` kayıt, `src/ui` ekranlar, `docs` raporlar. Denge sayılarının tamamı `src/content/economy.js` içinde.
