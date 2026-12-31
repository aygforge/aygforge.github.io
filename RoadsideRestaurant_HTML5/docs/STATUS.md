# Durum

**Sürüm 1.0.0: tam kapsam bitti.** 31 Aralık 2026. Dal: `claude/blissful-shannon-rdp3ar`.

## Test durumu
- Geçen: birim 45, senaryo 7, tarayıcı testlerinin tamamı, 140 denge koşusu.
- Kalan: yok.
- Atlanan: Safari, Firefox, gerçek Android ve iOS telefon, dış oyuncu testi, sesin kulakla dinlenmesi.

Ayrıntı: `QA_REPORT.md`, `BALANCE_REPORT.md`, `docs/TEST_MATRIX.md`.

## Eksik özellik
GDD kapsamında eksik özellik yok. İsteğe bağlı tanıtım videosu (MP4) yapılmadı.

## Sıradaki iş
1. Oyunu gerçek bir Android telefon ve iPhone'da denemek: dokunma, kare hızı, ses, çentik boşluğu.
2. Birkaç kişiyle oynayış testi: ilk 10 günün hızı ve finale ulaşma süresi.
3. Finalden sonra biriken altına harcama yeri eklemek (denge raporundaki açık konu).

## Devam komutu
```
cd RoadsideRestaurant_HTML5
node scripts/build.mjs && npm test && node tests/e2e/run.mjs
```
Teslim dosyalarını yenilemek: `node scripts/images.mjs && node tools/report.mjs && node scripts/package.mjs`.
