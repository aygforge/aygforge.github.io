# Frontier Rail 1.0.0

Ayg Forge Studios. Modern, savaşsız demiryolu şirketi yönetimi. Çevrimdışı, tek dosya, Türkçe ve İngilizce.

- Oyna: `dist/FrontierRail_Standalone.html` dosyasını tarayıcıda açın. Kurulum, sunucu, hesap ve internet gerekmez.
- Telefonda yatay tutun. Fare, dokunmatik ve klavye desteklenir (Boşluk, 1/2/3, 0, B, R, V, F, Esc).
- Bu sürümde ses yoktur; onaylı ses dosyası verilmediği için ses ayarı da gösterilmez.

## Derleme ve test

Node 20+ gerekir. Oyunun kendisinin çalışma zamanı bağımlılığı yoktur; tek geliştirme aracı esbuild'dir.

```
npm install
npm run build          # dist/FrontierRail_Standalone.html ve dist/FrontierRail_AssetViewer.html
npm test               # motor testleri, sonuç: docs/test-results.json
node tools/build.mjs --test && npm run test:ui   # tarayıcı testleri (Playwright + Chromium kurulu olmalı)
npm run memory         # uzun oyun bellek ölçümü
npm run previews       # gerçek oyundan ekran görüntüleri
npm run pack           # zip dosyaları (zip programı ve git gerekir)
```

`tests/ui.mjs`, `tests/memory.mjs` ve `tools/previews.mjs` Playwright'ı `/opt` altından yükler; başka makinede dosyaların başındaki yolu kendi kurulumunuza göre değiştirin.

## Klasörler

`src/core` saat, komutlar, rastgelelik · `src/world` arazi, şehir, olay · `src/rail` graf, inşaat, sevk · `src/operations` tren, yolcu, yük · `src/business` defter, finans, sözleşme, lisans, rakip · `src/modes` öğretici, senaryo, başarı · `src/art` bütün çizimler · `src/ui` arayüz ve metinler · `src/save` kayıt · `src/data/registries.js` içerik tabloları · `tests` · `tools`

Raporlar `docs/` klasöründedir.
