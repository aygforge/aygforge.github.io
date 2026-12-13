# NEXT PHASE — V1.5.0 yayın adımları (kullanıcı onayı olmadan başlamaz)

Phase 07 son plan fazıydı. Aşağıdakiler kullanıcıya ait / kullanıcı onayı gerektirir; hiçbiri otomatik yapılmaz.

## Kanonik kaynak
- `release/LadleMaster_V1.5_Phase07_Source.zip` (SHA-256: `release/LadleMaster_V1.5_Phase07.sha256`)
- Git: dal `ccr-7f1e58ef-ivufd8`, Phase 07 commit'i (Phase 06 `77c5681`, Phase 05 `3ba8b3e`, Phase 04 `1e1d3c4`,
  Phase 03 `9d5d436`, Phase 02 `58616c4`, Phase 01.1 `adad6f2`, Phase 01 `b7be526`, Phase 00 `affcb24`)
- RC: `release/LadleMaster_V1.5.0_VC19_RC1_PRODUCTION_ADS_UNSIGNED.aab` — **imzasız**, versionCode 19, versionName 1.5.0.

## Yayın öncesi kontrol listesi
1. AAB'yi mevcut upload anahtarıyla imzala (anahtar/şifre repoya veya ZIP'e girmez).
2. Play Console'da Phase 06 §2'deki 14 ürünü aynı kimliklerle aç, fiyatları gir; lisans test hesabı ekle.
3. 5 yeni ödüllü reklam yerleşimi için production ID'leri oluştur (`monetization.config.js → testOnlyUnits`) veya
   bu yerleşimleri test/demo birimde bırak (production derlemede bu birimler için gerçek reklam yüklenmez).
4. Dahili/kapalı test kanalı: gerçek cihazda PHASE_07_REPORT.md §7 manuel testleri; native reklam ve Billing.
5. Gizlilik/Veri güvenliği formu (satın alma + reklam), sürüm notları TR/EN.
6. Mağazaya yükleme ve yayın — ayrı kullanıcı onayı.

## Denge ayarı (gerçek oyuncu verisi gelince)
- Tek yerden: `src/data/v15/economy_v15.json → difficulty.episodeHpMult / episodeDmgMult / episodeFinalMult /
  episodeRecPowerMult` ve `mainUpgrades.cost.midGrowth/midFrom/midTo`. Menemen: `difficulty.menemen`.
- Doğrulama: `node tests/sim/career.mjs regular 120 <seed> out.json` (≈15–40 dk), `node tests/sim/acceptance07.mjs`.
  Deneme için config'i değiştirmeden: `KU_DIFF='{"episodeHpMult":{...}}' node --import <override.mjs> tests/sim/career.mjs`
  (override script `economy_v15.json` modülünü import edip `difficulty` alanını değiştirir).

## Çalıştırma
`npm ci && npm test && npm run build` · test derlemesi `npm run build:test` · standalone `node tools/make-standalone.mjs <çıktı.html>`
· smoke: `tests/e2e/v15-phase0{1..7}-smoke.mjs`, `resume-smoke`, `first-run-smoke`, `v1-ui-smoke`, `recovery-smoke`
(`npx vite build --outDir dist-release`), `winterfest-smoke` (`npm run build:eventdebug`).
