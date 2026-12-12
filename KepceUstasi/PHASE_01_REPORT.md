# Ladle Master V1.5 — Phase 01 Raporu

Tarih: 11 Aralık 2026 · Dal: `ccr-7f1e58ef-ivufd8` · Durum: **manuel oynanış testine hazır, Phase 02 başlamadı.**

## 1. Başlangıç kaynağı

| | |
|---|---|
| Kaynak | `LadleMaster_V1.4.9_VC18_Recovered_Source.zip` (Phase 00, commit `affcb24`) |
| SHA-256 | `5b10fe62110fe68cf940b1c0c7ba3ea96aeb39636a27ac74fbc2246b3c992ea9` |
| Doğrulama | `package.json` 1.4.9, `android/app/build.gradle` versionCode 18 / 1.4.9, `APP_VERSION` "V1.4.9", AdMob production ID'leri ve reklam kapısı Phase 00 ile aynı; Phase 00 regresyon smoke'u (13 kontrol) PASS |
| Sürüm etiketi | Bilinçli olarak değiştirilmedi (V1.4.9 / 18). V1.5 sürüm adı ve versionCode yayın fazında verilmeli. |

## 2. Somut değişiklikler

| Alan | Dosya | Değişiklik |
|---|---|---|
| Merkezi veri | `src/data/v15/economy_v15.json` (yeni) | Ana gelişim maliyet/etki, rütbe, milestone, enerji, bahşiş, zorluk, geçiş hediyesi tabloları |
| Ana gelişim | `src/systems/MainUpgrades.js` (yeni) | Seviye/maliyet/satın alma/geri alma, rütbe → kapasite, milestone tek seferlik alma, hasar/savunma uygulama |
| Stat bağlama | `Progression.js`, `CombatResolver.js`, `EnemyDirector.js`, `RunController.js` | Can → `permStats.hp`; hasar ve savunma tek noktadan, snapshot-güvenli tam sayı "taşıma" sayaçlarıyla (`run.carry`) |
| Enerji | `EnergyService.js` (yeniden yazıldı), `StageLauncher.js`, `GameScene.js`, `MenuScene.js` | 30/5/3 dk/+10×5, kapasite, taşma, ücretsiz ilk deneme, `pendingStart` → `confirmStart` / `settlePendingStart` iadesi |
| Bahşiş | `Progression.js`, `GameScene.js` | Öldürme bahşişi havuzu, zafer bonusu, ilk clear ayrı; terk = 0; rewarded +%40 yalnız öldürme+zafer kısmına |
| Zorluk | `src/data/stages.js`, `V1Modes.js` | `difficultyMult(level)`; normal düşman + final boss HP; `baseHp/baseBossHp` saklanır; Boss Mutfağı eski taban HP'yi kullanır (mod değişmedi) |
| Kayıt | `SaveService.js` | dataVersion 8, `migrateToV15`, `PRE15_KEY` yedek, yeni alanlar |
| UI | `MenuScene.js`, `GameScene.js` | Geliştir ekranı: ANA GELİŞİM / UZMANLIKLAR sekmeleri, rütbe satırı; level seçimde ÜCRETSİZ etiketi; enerji `değer/kapasite`; reklam butonu "+10 enerji"; kompakt can HUD'ı; sonuç satırları |
| Testler | `tests/unit/v15phase01.test.mjs`, `tests/e2e/v15-phase01-smoke.mjs`, `tests/fixtures/v149_save_sample.json` + eski testlerde bilinçli kural güncellemeleri | |

Kapsam dışı bırakılanlar: menü yeniden tasarımı, milestone görselleri/ödülleri, Kumbara, günlük hediye, görev/başarım, ekipman/yetenek revizyonu, mod ekonomisi, yeni IAP/reklam birimi, event değişikliği.

## 3. Seçilen denge (Phase 04/07'de yeniden ayarlanacak aday değerler)

**Ana gelişim maliyeti** (her stat için ayrı): `round(50 · 1.035^(L−1) · (1 + L/40))`, L>100'de büyüme 1.02.

| Seviye | 1 | 2 | 3 | 5 | 10 | 25 | 50 | 75 | 100 | 150 | 200 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Maliyet | 51 | 54 | 58 | 65 | 85 | 186 | 607 | 1 833 | 5 274 | 19 265 | 65 499 |
| Kümülatif | 51 | 105 | 163 | 289 | 671 | 2 667 | 11 845 | 40 331 | 123 721 | 674 767 | 2 595 325 |

**Etkiler:** Hasar +%5/seviye (L200 = +%1000, yani ×11); Can her 3 seviyede +1 (L200 = +66; şef tabanı 5); Savunma `0,6·L/(L+50)` (L10 %10, L50 %30, L100 %40, L200 %48). Savaş tam sayı olduğu için kesirler sayaçta birikip ≥1 olunca uygulanır.

**Rütbe:** 0 Acemi (30) · 10 Çırak (35) · 25 Yardımcı (40) · 50 Usta (45) · 100 Baş Şef (50) · 200 Efsane (55) · 300 Büyük Şef (60) · 600 Mutfak İmparatoru (75). Milestone: 5–50 (5'er), 60–200 (10'ar), 220–600 (20'şer) = 45 eşik.

**Bahşiş:** zafer toplamı V1.4.9 ile aynı (taban + yıldız kalitesi); bunun %50'si düşmanlara HP oranında dağıtılır. Yenilgide öldürülenlerin payı kalır, terkte 0. Duvar level'larında taban ve ilk clear ×1,1.

**Zorluk (episode içi düşman HP çarpanı):**

| Chapter | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Menemen (genlik 1,0) | 1,00 | 1,05 | **1,40** | 1,10 | **1,55** | 1,20 | 1,25 | **1,60** | 1,30 | **1,60** |
| Episode 2–12 (genlik 0,5) | 1,00 | 1,025 | 1,20 | 1,05 | 1,275 | 1,10 | 1,125 | 1,30 | 1,15 | 1,30 |

Episode 6 örneği: L51 ×1,0 (bahşiş 290) → L58/L60 ×1,3 (397/424). Episode 12: L111 ×1,0 (1 918) → L118/L120 ×1,3 (2 631/2 802). Episode'lar arası mevcut V1.4.9 eğrisi aynen kalır.

**Geçiş hediyesi (yalnız eski, en az bir level'ı tamamlanmış kayıt):** tamamlanan level başına 100 bahşiş + 2 malzeme, +30 enerji (kapasite üstü olabilir). Örnek: 4 level → 400 bahşiş (Hasar ~L6 veya üç statta ~2'şer seviye), 8 malzeme, +30 enerji. Plan önerisi (chapter×100 / ×2 / +30) yeni maliyet eğrisiyle uyumlu bulunduğu için aynen alındı.

**Ekonomi kestirimi (varsayım, test edilmedi):** level başına ~2 savaş ile Menemen sonunda ~2,1 k, L120'de ~246 k kümülatif bahşiş → hikâye sonunda stat başına ~L75–85 civarı. 200. seviyeler bilinçli olarak hikâye sonrası (endgame) hedefidir.

## 4. Kabul kriterleri

| ID | Sonuç | Kanıt / not |
|---|---|---|
| AC01 | **PASS** | Başlangıç ZIP SHA-256 eşleşiyor; `recovery-smoke` 13/13 (reklam kapısı, 120/180 sn, no-ads, kozmetik, ses, release `?dev` yok sayma), `resume`, `first-run`, `v1-ui`, `winterfest` smoke PASS |
| AC02 | **PASS** (sınırlı) | Unit: V1.4.9 örnek kayıttan migration, ikinci migration/yeniden yüklemede hediye yok, yeni kurulumda hediye yok, bozuk kayıtta yedekten dönüş. Tarayıcı: örnek kayıt gerçek oyunda açıldı → 378+400 bahşiş, 63 enerji, `preV15` yedeği var, sayfa yenilemede değer aynı. **Sınır:** gerçek bir oyuncu cihazından alınmış kayıt yok; örnek, V1.4.9 kodu (affcb24) tarayıcıda oynatılarak üretildi |
| AC03 | **PASS** | Unit: maliyetler, MAX, yetersiz bahşiş, NaN/negatif, geri alma, gerçek hasar/can/savunma etkisi, 6 uzmanlık korunmuş. Tarayıcı: gerçek butonla Hasar L1 = 51 bahşiş |
| AC04 | **PASS** | Unit: 30 başlangıç, 5 maliyet, ücretsiz L1–3, offline regen, kapasitede durma, taşma, +10×5/gün, iade, rütbe kapasitesi. Tarayıcı: L1 ücretsiz başlatıldı ve onaylandı (30 kaldı), ikinci başlatma 5 düştü, toplam 10 seviyede kapasite 35. Retry/next/replay aynı `launchLevel` yolunu kullanır (kod incelemesi) |
| AC05 | **PASS** | Unit: yenilgi öldürme bahşişi, zafer bonusu, ilk clear tek sefer, tekrar oynama normal ödül, terk 0, rewarded taban ilk clear'ı içermez. Tarayıcı: terk → bahşiş değişmedi |
| AC06 | **PASS** | Unit: 120 level config geçerli, Menemen 3/5/8/10 duvar, episode 6/12 örnekleri |
| AC07 | **PARTIAL** | Kısa bot örneği (4 seed, "average" politika) aşağıda. **Gerçek oynanış hissi NOT RUN** — kullanıcı testine bırakıldı |
| AC08 | **PASS (mock)** | `recovery-smoke` + unit: ilk 2 savaş reklamsız, 3. fırsat, iki savaş aralığı, 120/180 sn, no-ads, başarısız callback/çift tık. **Gerçek AdMob cihaz testi NOT RUN** (talimat gereği gerçek reklam tetiklenmedi) |
| AC09 | **PASS** (tarayıcı) | TR/EN 360×640: menü, level seçim, geliştirme sekmeleri, savaş HUD, sonuç ekran görüntüleri (`tests/e2e/screenshots/v15/`), sayfa hatası yok. **Gerçek Android cihaz NOT RUN** |
| AC10 | **PASS** | `npm test` 164/164, `npm run build` ve `build:test` başarılı, standalone HTML `file://` ile TR/EN açıldı (hata yok), kaynak ZIP çıkarılıp `npm ci && npm test && npm run build` doğrulandı. AAB üretilmedi (zorunlu değil) |

**AC07 kısa bot örneği** (kazanılan/4, ortalama kalan can):

| Ana gelişim H/C/S | L1 | L3 | L5 | L8 | L10 |
|---|---|---|---|---|---|
| 0/0/0 | 4/4 · 5,0 | 4/4 · 4,5 | 4/4 · 4,3 | **0/4** · 0 | 2/4 · 2,0 |
| 10/6/4 (~900 bahşiş) | 4/4 · 7,0 | 4/4 · 7,0 | 4/4 · 7,3 | 2/4 · 0,5 | 3/4 · 4,8 |
| 25/15/10 (~5 k bahşiş) | 4/4 · 10 | 4/4 · 10 | 4/4 · 10,5 | 4/4 · 9,3 | 4/4 · 9,5 |

Yorum: geliştirmesiz bot Menemen'i bitiremiyor (L8 duvarı), orta düzey geliştirme duvarı yarıya indiriyor. Bot için L3/L5 duvarları hâlâ kolay; insan oyuncuda daha sert hissedilebilir. Bu, insan dengesine dair kanıt değildir.

## 5. Açık riskler

1. Duvar sertliği yalnız bot ile ölçüldü; L3/L5 insan için hafif, L8 sert olabilir. Ayar tek tabloda: `difficulty.withinChapterHpMult`.
2. Enerji: Menemen'de L4'ten itibaren 5/savaş; yeni oyuncu 30 enerjiyle 6 savaş + 3 ücretsiz deneme yapar. Ret döngüsünde 3 dk/enerji bekleme hissi manuel test edilmeli.
3. 200. seviye maliyetleri (stat başına ~2,6 M) hikâye ekonomisinin çok üstünde; bilinçli endgame, Phase 04/07'de yeniden ayarlanacak.
4. Gerçek oyuncu kaydıyla migration denenmedi (yalnız V1.4.9 kodunun ürettiği örnek). Yedek anahtar `kepceUstasi.save.v1.preV15` sorun durumunda geri dönüş sağlar.
5. Can 10'u geçince kalp ikonları yerine kompakt sayı gösterilir; görsel dil Phase 02 menü tasarımında ele alınabilir.
6. Gerçek Android cihaz, gerçek AdMob ve satın alma testleri yapılmadı.

## 6. Kısa manuel test listesi

1. **Yeni kurulum:** enerji 30/30, L1–L3 "ÜCRETSİZ" etiketli; bu denemeler enerji düşürmemeli. L4'ten itibaren −5.
2. **Geliştir → Ana Gelişim:** bahşişle Hasar/Can/Savunma al; maliyet artışı, yetersiz bahşişte buton pasif, rütbe satırı. 10 toplam seviyede kapasite 35.
3. **Uzmanlıklar sekmesi:** eski 6 geliştirme aynı seviyelerle duruyor mu?
4. **Savaş:** L3, L5, L8, L10 geliştirmesiz ve geliştirerek; farkın hissedilip hissedilmediği.
5. **Yenilgi:** öldürülen düşman bahşişi kalmalı. **Terk:** 0 bahşiş. **Zafer:** zafer + (ilk seferde) ilk clear satırları. Tekrar oynamada ilk clear yok.
6. **Enerji:** uygulamayı kapatıp ~10 dk sonra aç → +3 enerji; kapasitede beklemek fazladan enerji vermemeli.
7. **Eski kayıt (V1.4.9 cihazdan güncelleme):** bahşiş/ekipman/kozmetik/satın alma korunmuş, tek seferlik hediye; uygulamayı yeniden açınca hediye tekrar gelmemeli.
8. **Reklam (cihazda, test reklamlarıyla):** ilk iki savaş sonrası reklam yok; +10 enerji reklamı günde 5.

## 7. Teslimatlar

- `release/LadleMaster_V1.5_Phase01_Source.zip` (node_modules, build çıktısı, keystore, `local.properties`, imza bilgisi yok)
- `release/LadleMaster_V1.5_Phase01_Standalone.html` (tüm assetler gömülü, tek dosya)
- `PHASE_01_REPORT.md`, `CHANGELOG.md`, `NEXT_PHASE.md`
