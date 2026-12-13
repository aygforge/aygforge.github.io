# Ladle Master V1.5 — Phase 04 Raporu (Ekipman ve yetenek sistemi)

Tarih: 11 Aralık 2026 · Temel: Phase 03 (commit `9d5d436`) · Durum: **manuel test için hazır, Phase 05 başlamadı.**

## 1. Yapılanlar

| Alan | Dosya | Değişiklik |
|---|---|---|
| Yetenek kataloğu | `src/data/skills.js` (yeni), `src/data/content.js` | 48 temel + 12 evrim = **60 benzersiz kart**. 6 dal × 8 temel: Savaş Ustası, Kepçe Ustası, Demir Şef, Element Şefi, Kaos Aşçısı, Simyacı. Rarity: Normal 24 / Sıra Dışı 18 / Epik 6 / Efsanevi 12 (yalnız evrimler). Her temel **Lv3**, evrim tek seviye. `ABILITY_VALUES` = seviye/etki kataloğu, `LIMITS` = ortak sınırlar. `content.js` eski API'yi yeniden ihraç eder |
| Eski 24 yetenek | `skills.js` (`LEGACY_IDS`, `old`) | 24 eski kimlik aynen korunur (kayıt/test/sayaçlar bozulmaz), dallara dağıtıldı; maks. seviye 3'e çıkarıldı. Yeniden adlandırılanlar `old` alanında (ör. Kalın Önlük → Çelik Önlük, Tuz Kalkanı → Koruyucu Kalkan, Kızgın Yağ Ustalığı → Güçlü Atış) |
| 24 yeni temel | `skills.js`, `CombatResolver.js`, `EnemyDirector.js`, `RunController.js` | Zırh Kırıcı, Öfke, Altın Yağ, Kusursuz Yakalama, Ekstra Porsiyon, Sağlam Duruş, Son Direniş, Karşı Saldırı, İkinci Şans, Ateşli/Elektrikli Yağ, Zehirli Baharat, Alev Dalgası, Derin Dondurma, Şimşek Zinciri, Element Gücü, Kaos Atışı, Şifalı Yağ, Can Çalma, Enerjik Şef, Şef Nefesi, Bereketli, Şifalı Tarif, Usta Hazırlık … (tam liste `skills.js`) |
| 12 evrim | `skills.js → EVOLUTIONS` | Her dalda 2 tarif (2 temel Lv2+). Örn. Ölümcül Tarif = Güçlü Atış + Kritik Kızartma, Element Fırtınası = Elektrikli + Soğuk Yağ, Hayat İksiri = Şifalı Yağ + Şifalı Tarif. Evrim kartı temel kartları tüketmez; temeller kalır |
| Kart seçimi | `src/systems/Abilities.js` | Ağırlık: rarity (60/30/10) × dal yoğunluğu (+%25/kart, en çok 4) × sahip olunan ×2 × eksik tarif ortağı ×3. Teklif: 3 farklı kart, ≥2 dal, maks./kopya kart yok, evrim **rastgele gelmez**. "Yön yuvası": bir kart sahip olunan geliştirilebilir kartlardan veya eksik tarif ortaklarından. Evrim hazırsa **sonraki teklifte garanti** (normal seçim hakkını kullanır), birden fazla hazırsa sıraya girer, her teklifte bir |
| 6 set / 12 bonus | `skills.js → SET_BONUSES`, `Abilities.activateSets` | Aynı daldan 2 ve 4 farklı **temel** kart. Evrimler set sayımına girmez → set+evrim çift bonusu yok. Tek seferlik etkiler (Demir 2: +1 tuz, Simya 2: +1 maks. can) yalnız bir kez |
| Dinamik savaş ağacı | `src/scenes/SkillTreeUI.js` (yeni), `GameScene.js` | Kart seçiminde **AĞAÇ** butonu ve duraklat menüsünde **YETENEK AĞACI**: dallar, seviye noktaları, aktif setler, hazır/sıradaki evrimler |
| Kart görünümü | `GameScene.showSkillChoice` | Dal rengi + ikon, rarity çerçevesi/etiketi, EVRİM rozeti ve tarif satırı, kalan yenileme hakkı |
| Tarif Defteri | `src/scenes/SkillMenus.js` (yeni) | 6 dal sekmesi; görülmemiş temel `???`, evrim tarifleri, set metinleri, DETAY kartı. İlerleme gerçek koşulardan (`Daily.recordBook`: görülen / seçilen en yüksek seviye / evrimleşen) |
| Ekipman | `src/systems/Equipment.js`, `SkillMenus.openEquipment` | 4 yuva, **5 kalite** (Normal/Sıra Dışı/Nadir/Epik/Efsanevi), **20 seviye**, üretim ve güçlendirme **%100 başarılı**. Kalite kapısı: Sıra Dışı L10, Nadir L30, Epik L60, Efsanevi L90 (sahip olunan kalite korunur). Seviye etkileri: silah ⌊3l/10⌋ hasar, kepçe ⌊3l/20⌋ kapasite, önlük ⌊3l/20⌋ can, tava ⌊l/10⌋ aralık |
| Ustalık 5/10/15/20 | `Equipment.MASTERY`, `Progression.permStats`, `RunController`, `CombatResolver` | Silah: kritik %3/6/9/12 (+1 kritik hasar 20'de). Kepçe: tam dolu kepçe +1 yağ (5'te 2 seferde 1, 15'ten itibaren %90 dolu yeter, 20'de +2). Önlük: başlangıç kalkanı +1/+1/+2/+2, dalga kalkan tavanı 0/1/1/2. Tava: her 10/8/6/6 öldürmede 1/1/1/2 alan hasarı. Hepsi savaşta gerçek etki |
| Eski ekipman | `Equipment.migrateEquipLevels` | 0–30 eski seviye → yeni 0–20 **kayıpsız**: harcanan toplam korunur, en yakın alt seviyeye eşlenir, artan bahşiş/malzeme iade edilir. Bir kez (`p04.equipMigrated`), menüde tek seferlik bilgi |
| Malzeme çantası (A) | `Equipment.bagItems`, `SkillMenus.openBag` | Yalnız üretim malzemeleri: parça ve boss mührü, adetleriyle. Kozmetik/para/enerji yok |
| Ortak savaş API'si | `RunController.js`, `CombatResolver.js`, `EnemyDirector.js` | Hikâye, zindan, Boss Mutfağı, Kule ve etkinlik aynı `RunController` / `CombatResolver` üzerinden çalışır; yetenekler tüm modlarda aynı kodla uygulanır. Durum etkileri (yanma/zehir/dondurma), zincir, patlama, iyileşme tek yerde |
| Görev sayaçları | `Daily.js`, `daily_p03.json` | Gerçek olaylara bağlandı: `cards`, `skillMax` (evrimler hariç), yeni `evolutions`, `sets`. d20 → "1 set bonusu aç", w12 → "1 evrim yap", yeni başarım serisi evrim 1/10/50; ekipman seviye eşikleri 20 seviyeye göre (1/10/25/50/80). Toplam yine 100 başarım |
| Kayıt | `SaveService.js` | dataVersion **11**, `save.p04` (`book`, `equipMigrated`, `equipReport`), idempotent `migrateToP04` |
| PotPhysics | `PotPhysics.refill` | Bereketli / dalga başı ek yağ için `extra` parametresi (tavan maksimum +4) |

Değişmeyenler: kepçe/savaş fiziği ve kontrol hissi, zorluk tabloları, enerji, ödül akışları, AdMob production ID'leri, 120 sn interstitial aralığı, 180 sn ödüllü sonrası koruma, reklam kapısı, satın almalar, 24 temel kozmetik, gardırop, Yılbaşı Mutfağı, TR/EN. **Yeni asset üretilmedi** (mevcut kategori ikonları, renkler ve mevcut VFX yeniden kullanıldı).

## 2. Sınırlar ve kurallar

- **Sınırlar (`LIMITS`):** tek atış hasarı ≤ 30; tur başına ikincil vuruş ≤ 40; zincir (Şimşek) derinliği ≤ 3, aynı düşmana tekrar yok; savaş başına iyileşme ≤ 12 (+4 Hayat İksiri); durum etkisi ≤ 3 tur; tuz yükü ≤ 4. Bütün iyileşmeler tek fonksiyondan (`healChef`).
- **Revive:** geçici build (kartlar, setler, evrim sırası, İkinci Şans kullanıldı bilgisi) aynen kalır. **Yeni savaş:** hepsi sıfırlanır.
- **Yenileme:** 1 ücretsiz + Enerjik Şef ile ek; reklam yenilemesi yalnız ücretsiz hak bittiğinde.
- **Reklam:** bu fazda yeni reklam yerleşimi eklenmedi.

## 3. Kabul kriterleri

| Kriter | Sonuç | Kanıt |
|---|---|---|
| 60 benzersiz gerçek etki | **PASS** | `v15phase04` test 2: 60 kartın her biri için kartla/kartsız deney, etki yalnız kartla gözleniyor |
| 12 geçerli tarif | **PASS** | test 1 + 4: her tarif 2 farklı mevcut temel, aynı dal |
| 6 set / 12 bonus | **PASS** | test 5 |
| Her temel Lv3 | **PASS** | test 1 |
| Kart havuzunda maks./kopya yok | **PASS** | test 3 (çok sayıda teklif) |
| Garanti evrim | **PASS** | test 4 |
| Set/evrim çift bonusu yok | **PASS** | test 5 |
| Revive ve reset davranışı | **PASS** | test 7 + Phase 01 smoke (revive akışı) |
| Sınırlı zincir/iyileşme | **PASS** | test 6 |
| Eski ekipman kayıpsız | **PASS** | test 9 (0..30 tüm seviyeler) + smoke |
| Üretim ve upgrade %100 | **PASS** | test 9 |
| Malzeme çantası yalnızca malzeme | **PASS** | test 11 + smoke |
| 2–3 build, kısa/uzun savaş | **PASS** | test 8 (gerçek RunController + fizik; aşağıda çıktı) |
| Ortak API tüm modlar | **PASS** (birim) | Tüm modlar aynı RunController; zindan/boss/kule/etkinlik mevcut testleri geçiyor |
| Performans ve kontrol hissi | **KISMİ** | Tarayıcıda hata yok, kepçe kodu değişmedi; gerçek cihazda FPS ölçümü **NOT RUN** |
| Gerçek cihaz / AdMob / IAP | **NOT RUN** | Bu fazda reklam/ödeme değişmedi |

## 4. Gerçek test çıktısı

```
npm test                         → tests 195 · pass 195 · fail 0
node --test v15phase04.test.mjs  → tests 12 · pass 12 · fail 0
builds: savas L3 4 kart / L10 6 kart set savas2 evrim deadly_recipe
        element L3 4 kart set simya2 / L10 6 kart set element2 evrim element_storm
        demir L3 4 kart set demir2 / L10 6 kart set demir2
        hepsi zafer, hata yok
v15-phase04-smoke (TR 360x640, EN 360x640, TR 412x915) → ALL PASS
  (ekipman migrasyonu, güçlendirme, çanta, Tarif Defteri, evrim teklifi, seçimden ve duraklattan ağaç, sayfa hatası yok)
```

Regresyon smoke sonuçları için §7.

Evrim sıklığı (odaklı oyuncu, 6 seçimlik savaş, 200 tohum teklif simülasyonu): ~%41. Rastgele seçen oyuncuda belirgin şekilde düşük (tasarım: evrim yön gerektirir).

## 5. Açık kalanlar / plan sapmaları

1. Plan adaylarından bazıları (Hızlı Servis, Manyetik, Usta Atış, Büyük Porsiyon, Tava Fırtınası, Baharat Karışımı, Sarsılmaz) yerine eski 24 yeteneğin karşılıkları dallara yerleştirildi; toplam ve dal dağılımı planla aynı.
2. Kalite kapıları yeni 20 seviyelik ölçeğe göre (L10/30/60/90); eski kayıtta sahip olunan kalite korunur.
3. İkinci Şans, canı kart değerine kadar yükseltebilir (bir kez/savaş).
4. Yeni ikon/VFX üretilmedi; dal ikonları mevcut kategori ikonları. Gerekirse Phase 07'de görsel cila.
5. Değerler adaydır; final denge Phase 07.
6. Gerçek cihazda performans, uzun oturum ve kontrol hissi testi yapılmadı.

## 6. Kısa manuel test önerileri

1. Eski bir kayıtla aç: ekipman bilgisi bir kez çıkmalı, bahşiş/malzeme iadesi mantıklı olmalı.
2. Ekipman: bir yuvayı 5'e çıkar → ustalık bildirimi; savaşta etkiyi gör (ör. önlük kalkanı).
3. Bir savaşta aynı daldan 2 kart al → set bildirimi; tarifin iki temelini Lv2 yap → sonraki teklifte EVRİM kartı.
4. Kart seçiminde AĞAÇ ve duraklatta YETENEK AĞACI'nı aç/kapat.
5. Ölüp revive et: kartlar kalmalı; yeni savaşta sıfırlanmalı.
6. Tarif Defteri: seçtiğin kartlar açılmalı, görmediklerin `???`.

## 7. Regresyon ve teslim

Phase 04 kodu üzerinde çalıştırılan browser smoke'lar (hepsi gerçekten çalıştırıldı):

| Smoke | Derleme | Sonuç |
|---|---|---|
| `v15-phase04-smoke` | `build:test` | ALL PASS (3 yapılandırma) |
| `v15-phase03-smoke` | `build:test` | ALL PASS |
| `v15-phase02-smoke` | `build:test` | 33 PASS · 0 FAIL · exit 0 |
| `v15-phase01-smoke` | `build:test` | 15 PASS · 0 FAIL · exit 0 |
| `resume-smoke` | `build:test` | PASS |
| `first-run-smoke` | `build:test` | PASS |
| `v1-ui-smoke` | `build:test` | PASS (360×640, 390×844, 412×915) |
| `recovery-smoke` | release (`dist-release`) | 13 PASS · 0 FAIL · release `?dev=1` yok sayılıyor |
| `winterfest-smoke` | `build:eventdebug` | ok, errors [] |
| Standalone (file://) | `make-standalone` | tr-TR ve en-US: canvas var, sayfa hatası yok |
| Source ZIP temiz açma | `npm ci` + `npm test` + `vite build` | ci ok · 195/195 · build ok |

Teslim dosyaları: `release/LadleMaster_V1.5_Phase04_Source.zip` (531 dosya; node_modules, build çıktısı, keystore, local.properties, şifre yok),
`release/LadleMaster_V1.5_Phase04_Standalone.html`, `release/LadleMaster_V1.5_Phase04.sha256`. AAB üretilmedi.
Commit kimliği ve SHA-256 değerleri `.sha256` dosyasında ve teslim mesajında.
