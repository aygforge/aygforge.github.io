# Uygulama matrisi

Her satır bir gereksinimi, onu yapan dosyayı ve sınayan testi gösterir. Güncel geçti/kaldı sonucu QA raporundadır.

| Gereksinim | GDD | Dosya | Test |
|---|---|---|---|
| Sabit adım, süpürülmüş çarpışma, tünelleme yok | 4.1 | `src/sim/physics.js` | T002, T003 |
| Sınırlar: 12 küre, 70 çarpma, 2 nesil, 2 dönüş, 6 sn, kurtarma | 4.1 | `src/sim/physics.js` | T004, T005 |
| Enerji → adet ve yıldız | 4.2 | `src/sim/physics.js` | T006 |
| Kapı = sınıf, yük = element, eşitlikte odak | 4.2 | `src/sim/physics.js`, `src/ui/play.js` | T007, T008 |
| Dürüst ön izleme ve olasılıklar | 4.2 | `src/ui/play.js` | T009 |
| 12 küre, ücretsiz küre, ücretli sınır | 4.3 | `src/data/orbs.js`, `src/sim/run.js` | T010 |
| 60 modül × 3 kademe | 5 | `src/data/mods.js`, `src/sim/physics.js` | MOD, MODCAP |
| 100 güç | 5.1 | `src/data/passives.js` | PAS |
| Üçlü birleştirme, hedef yuva, otomatik seçenekler | 6 | `src/sim/inventory.js` | T011–T014 |
| Saha, yedek, gelen kutusu, satış | 6 | `src/sim/inventory.js` | T015, T016 |
| 48 birlik, yıldız yetenekleri | 6 | `src/data/units.js`, `src/sim/combat.js` | UNIT |
| Üç hat, hedefleme, mermi, iyileştirme | 7 | `src/sim/combat.js` | T017–T019 |
| Sekiz tepkime, bağ eşikleri | 8 | `src/data/elements.js`, `src/sim/synergy.js` | T020, T021 |
| Sınırlar, sızıntı, zaman aşımı, hız eşitliği | 7 | `src/sim/combat.js` | T022–T025 |
| Altın ve Arkana, mağaza, fiyatlar | 9 | `src/sim/run.js` | T010, T016 |
| 60 normal, 24 elit, 12 iki evreli boss | 10 | `src/data/enemies.js`, `src/sim/combat.js` | ENEMY, ELITE, T027 |
| 30 dalga, bölge seçimi, sonuç | 3 | `src/sim/waves.js`, `src/sim/run.js` | T026, T028, T029 |
| 8 ocak | 11 | `src/data/forges.js` | FORGE, T008, T050 |
| Beş mod, beş zorluk, 30 sınav, günlük, deneme alanı | 11 | `src/data/modes.js`, `src/sim/run.js` | T030–T032 |
| Kilitler, XP, 100 başarım | 11 | `src/sim/meta.js`, `src/data/achievements.js` | T001, T033, T037 |
| Kayıt, yedek, içe ve dışa aktarma, sürüm geçişi | 14 | `src/platform/storage.js`, `src/sim/meta.js` | T034–T040 |
| Demo / tam sürüm hakkı | 15 | `src/platform/entitlement.js` | T041 |
| Altı dil | 12 | `src/data/locale`, `src/core/i18n.js` | T042 |
| Klavye, fare, dokunma, gamepad | 12 | `src/ui/input.js`, `src/ui/play.js` | T043 |
| Boyutlanma, güvenli alan | 12 | `src/ui/app.js`, `src/ui/style.js` | T044 |
| Duraklatma, arka plan | 14 | `src/ui/app.js`, `src/core/clock.js` | T045 |
| Ses, hareket ve görünüm ayarları | 12, 13 | `src/audio/audio.js`, `src/ui/menus.js` | T046 |
| Kare süresi, bellek, 100 dalga | 14, 16 | `src/render/fx.js`, `src/render/rig.js` | T047 |
| Tutarlı görsel tarz, şekliyle ayrılan birlik ve düşman, boss ikinci evresi | 13 | `src/render/pix.js`, `src/render/pal.js`, `src/render/units.js`, `src/render/foes.js`, `src/render/bosses.js` | PIXEL |
| Altı dili kapsayan yazı tipi | 12, 13 | `src/render/font.js` | PIXEL, T042 |
| Varlık görüntüleyici, manifest | 13, 17 | `src/viewer.js`, `tools/package.mjs` | T048 |
| Çevrimdışı tek dosya | 14, 17 | `tools/build.mjs`, `tools/bundle.mjs` | T049 |
| Eğitim → demo → tam koşu | 16 | `tests/browser/full.mjs` | T050 |
| Özgün müzik ve efektler | 13 | `src/audio/score.js`, `src/audio/audio.js` | T046; kulakla dinleme yapılmadı |
| Capacitor ve Electron iskeleti | 14, 15 | `platform-templates/README.md` | elle: QA raporuna bakın |
