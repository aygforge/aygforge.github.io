# The Forgotten Workshop — Phase 06.1 QA Report

* **Build:** v0.6.1 · içerik `p06.1` · save schema 7
* **Tarih:** 2026-12-07
* **Ortam:**
  * Linux container
  * Node + Vitest
  * Playwright Chromium (headless, SwiftShader, yazılım GL)

Bu rapor, bu fazda **gerçekten çalıştırılan** testleri listeler. Çalıştırılmayan hiçbir şey PASS olarak yazılmamıştır; o testler **NOT RUN** olarak işaretlidir.

Kurallar:

* Bot turları insan süresi değildir.
* Probe dövüşleri full-run sayılmaz.

## 1. Özet tablo

| Alan | Sonuç | Durum |
|---|---|---|
| Unit / integration (Vitest) | 16 dosya / 169 test PASS, 0 hata | **PASS** |
| İçerik doğrulama (`npm run validate:content`) | 0 hata (kart, düşman, workshop, loc, mekanizma ve cooldown korumaları) | **PASS** |
| Loc taraması (eksik ya da eski anahtar) | Temiz; bilinen 1 sahte pozitif dışında | **PASS** |
| Tarayıcı paketi (13 senaryo) | 13/13 senaryo PASS · 112/112 kontrol · NOT RUN 0 | **PASS** |
| Ekran görüntüleri | 12 PNG | **PASS** (8–12 aralığında) |
| Offline standalone (`file://`) | Tarayıcı S13 | **PASS** |
| Dungeon üreteci (yönlendirme) | 30 seed, 0 doğrulama hatası | **PASS** |
| Full-run (bot) | **18 / 18 bütçe kullanıldı.** 15 tamamlandı, 2 boss yenilgisi (ayar öncesi), 1 fixture. | Bilgi (Balance Report) |
| Boss / elite probe | 72 boss dövüşü (66 zafer), 48 elite dövüşü (48 zafer) | Bilgi (full-run değil) |
| Göç (schema 6 → 7) | Gerçek v0.6.0 dışa aktarımı: unit ve tarayıcı (S12) | **PASS** |
| Fiziksel Android cihaz | — | **NOT RUN** |
| İnsan playtest'i, 65–90 dk süre | — | **NOT RUN** |
| Gerçek GPU / FPS ölçümü | — | **NOT RUN** |
| Video kaydı | Opsiyoneldi, üretilmedi | **NOT RUN** |

## 2. Unit / integration testleri

* **Komut:** `npx vitest run`
* **Sonuç:** 16 dosya / 169 test PASS, 0 hata

Bu fazda yeni yazılan veya baştan yazılan testler:

* `phase061.test.js` (23 test)
  * Tek hedef ve `validatePlay` nedenleri
  * Mekanizma bozma: hamle sayısıyla süre
  * Salvage tavanı
  * Boss mekanizma koruması
  * RewardAuthority bir kez verme
  * Blueprint: kendi zanaatkârı, tekrar yok
  * Craft / Upgrade / Recycle iadesi
  * Belt: enerji, tüketim, doluyken Değiştir / İptal
  * Program UID hedefi ve `target_gone`
  * Carver düşman seviyesi Mark / Keen
  * Boss geçişi: %30 iyileşme, completion bir kez
  * Yönlendirme kontrolleri
* `deckLifecycle.test.js`: el / çekme / ıskarta / tükenme yaşam döngüsü. **Düzeltme (Phase 07 denetimi):** bu satır önceden "Bound / Belt kartları çekme destesine girmez" diyordu. Bu yanlıştı: Bound kartlar normal deste kartıdır ve çekme destesine girer; bu dosyada da böyle bir test yoktu. Bound kart regresyon testi Phase 07'de eklendi (`phase07.test.js` › Bound Cards). Belt eşyaları deste kartı değildir; Belt üzerinden kullanılır.
* `save.test.js`
  * Schema 6 → 7 göçü (gerçek v0.6.0 dışa aktarımı)
  * Kalite değeri korunur
  * Modül → dal veya iade
  * Bound Card tekrarlanmaz
  * Süren savaş eşlenir
  * Bildirim bir kez
  * 0–5 zinciri
* `phase06.test.js`: pasif kurma sınırda durur ve kilitlenmez (yeni test). Diğer testler 06.1 kurallarına uyarlandı.
* `combat.test.js` ve `phase04.test.js`: Keeper 200 HP ve Stitch Doll 4 hasar için beklentiler güncellendi. Değişikliklerin gerekçesi Balance Report §6'da.

## 3. Tarayıcı senaryoları

* **Komut:** `node scripts/browser-tests.mjs`
* **Çalıştırılan build:** final (`npx vite build` + standalone)
* **Kayıt:** `tests/browser/output/results.json` (VisualEvidence.zip içinde `browser_results.json`)

Bir kontrol koşulamazsa (ör. bot elinde uygun kart yoksa) **NOT RUN** sayılır ve PASS'e eklenmez.

| ID | Senaryo | Kontrol | Sonuç |
|---|---|---|---|
| S01 | boot + new expedition @640x360 (normal profile): 3 artisans, seed hidden everywhere, no console errors, no external requests | 8/8 | **PASS** |
| S02 | corridor progression + HUD audit on 640x360 / 844x390 / 880x360: essentials visible, ≥48 px targets, no legacy HUD | 27/27 | **PASS** |
| S03 | single-target touch drag @844x390: snap to the enemy, Smart Preview == committed HP loss, exactly one commit | 7/7 | **PASS** |
| S04 | reward sections after a normal victory: base materials (+ Smart Salvage line), card 1 of 3, materials granted exactly once | 8/8 | **PASS** |
| S05 | multi-enemy tap-card → tap-enemy @880x360: only the tapped enemy is hit; mechanism disruption + info modal | 8/8 | **PASS** |
| S06 | Clockmaker Program Queue @844x390: Set Timer schedules on an EnemyInstance, HUD shows the entry, it resolves once | 5/5 | **PASS** |
| S07 | Carver Sharpness + enemy-level Carve Mark @880x360: Hone raises Sharpness, Mark Grain marks the enemy, a Keen hit consumes the Marks | 6/6 | **PASS** |
| S08 | boss save import (real export, Phase 06.1 data) @844x390 + Mechanism Belt: item costs Energy, consumed for the run, never in the draw pile | 5/5 | **PASS** |
| S09 | boss victory → reward (boss materials, unique Blueprint, 30% missing-HP heal, card 1 of 3) → transition: no Assembly Floor, Workshop prep, saved | 11/11 | **PASS** |
| S10 | Workshop prep (real boss materials): branch upgrade, craft with replace confirm (cancel + confirm), recycle confirm | 11/11 | **PASS** |
| S11 | first Workshop visit (?tutorial=1) @640x360: intro shown once, versioned, not shown again; unaffordable craft disabled | 6/6 | **PASS** |
| S12 | Phase 06 (v0.6.0) save import → schema 7: migration notice, combat continues with mechanisms, materials pooled | 6/6 | **PASS** |
| S13 | standalone file:// with the network OFF @640x360: boots, starts an expedition, enters a fight, zero requests | 4/4 | **PASS** |

**Notlar:**

* Görünümler 640×360, 844×390 ve 880×360'tır (yatay mobil).
* Dokunma testleri `hasTouch` + `isMobile` bağlamında gerçek pointer olaylarıyla yapıldı (S03, S05).
* Bazı ara savaş turları QA replay komutuyla oynandı. Bu komut UI ile aynı komut yolunu kullanır. Bu, cihaz testi değildir.
* 48 px ölçümü görünür tüm etkileşimli öğelerin `getBoundingClientRect` değerleriyle yapıldı.
  * İlk çalıştırmada S11, Workshop sekmelerinde ve tanıtım butonlarında **44 px** buldu.
  * CSS düzeltildi; tekrar çalıştırmada PASS.
* İlk tam çalıştırmada S10'un dal upgrade adımı **NOT RUN** kaldı. Sebebi: craft adımı materyali önce harcıyordu.
  * Senaryo sırası düzeltildi (önce upgrade).
  * NOT RUN artık ayrıca kaydediliyor.
  * Final çalıştırma sonucu yukarıdaki tabloda.

## 4. Dungeon üreteci

* `generator.test.js`: 30 seed, yönlendirme kuralları + topoloji doğrulaması.
* `scripts/p061/generator-guide.mjs`: aynı 30 seed'in ölçümü (`p061_generator_guide.json`).

| Ölçüm | Sonuç |
|---|---|
| İlk savaş `early` kademede | 30 / 30 |
| Açılışta `late` savaş | 0 |
| İlk Workshop'tan önceki en fazla savaş | 1 |
| İlk Workshop mesafe oranı | Ortalama 0,27, en fazla 0,44 (sınır 0,45) |
| Kademe mesafeyle doğru artıyor | 30 / 30 |
| Oda / döngü | Ortalama 45,1 oda, 2,57 döngü |
| En fazla yeniden deneme | 16 |

Geliştirme sırasında 300 seed'lik bir topoloji taraması da yapıldı. Bu tarama yalnızca geliştirme amaçlıydı; QA kanıtı olarak 30 seed kullanılıyor.

## 5. Full-run sayımı (bütçe 12–18, tüm çalıştırmalar sayılır)

| # | Ne | Sonuç |
|---|---|---|
| 1 | Phase 06 göç fixture'ı (v0.6.0 kodu, kayıt üretmek için) | Fixture üretildi |
| 2–13 | 3 karakter × 4 strateji matrisi, ayar öncesi | 10 / 12 tamamlandı. Clockmaker adaptive_hybrid ve artisan_build boss'ta yenildi. |
| 14–18 | Ayar sonrası hedefli koşular | 5 / 5 tamamlandı |

**Toplam: 18 / 18.** Bundan sonra full-run çalıştırılmadı.

* Ayar sonrası 12 çiftin 7'si full-run ile tekrar doğrulanmadı.
* Bell Collar düzeltmesi, hedefli koşulardan sonra yapıldı. Bu düzeltme yalnızca 72 dövüşlük boss probe'u ile doğrulandı.
* Ayrıntılar Balance Report'ta.

## 6. Bilinen sorunlar (QA bakışı)

1. `sh_l03` probe'da ortalama 11,6 tur sürüyor; hedef 5–9. Full-run'larda bu dövüşe hiç denk gelinmedi.
2. Bozma-öncelikli stratejilerde boss dövüşü 20–23 tur sürüyor; hedef 10–18.
3. Ekonomi: Cloth dar boğaz, Mechanism materyali birikiyor.
4. Standalone `file://` kaydı dosya başına ayrı tutuluyor (tarayıcı origin kuralı).
5. CSS'te ölü sınıflar kaldı; davranışa etkisi yok.
6. NOT RUN: Android cihaz, insan playtest'i, 65–90 dk süre, gerçek GPU, video.

## 7. Eski test sözleşmelerindeki değişiklikler

| Eski | Durum | Gerekçe |
|---|---|---|
| 73 Phase 03–06 tarayıcı senaryosu | Emekliye ayrıldı; yerine 13 senaryolu 06.1 paketi | Parça hedefleme, Satchel, kalite, modül ve 8 sekme artık yok |
| `balance.test.js`, `phase03.test.js`, `phase05.test.js`, `phase05_feel.test.js` | Silindi | Parça, durability ve kalite kurallarını test ediyorlardı |
| `phase04.test.js` içindeki 18 parça testi | Kaldırıldı; geri kalanı güncellendi | Parça sistemi kaldırıldı |
| 12 full-run unit testi ve trace replay (`replayCheckpoints`) | Kaldırıldı; fixture'lar `tests/fixtures/legacy/` altına taşındı | Eski trace'ler v0.6.0 kurallarına bağlı; 06.1'de yeniden oynatılamaz |
| `balance:fullrun` script'i | Kaldırıldı; yerine `balance:p061` | Yeni strateji ve ekonomi |
| Legacy script'ler (balance-fullrun, balance-p06, make-*, merge-browser-reruns, package-phase) | `scripts/legacy/` altına taşındı (README ile) | 06.1 kurallarıyla çalışmazlar |
| Göç testleri | Genişletildi | Schema 7 |
