# The Forgotten Workshop — Phase 06.1 Balance Report

build v0.6.1 · content `p06.1` · save schema 7 · 2026-12-07

> **Önemli:** Buradaki tüm tur sayıları **bot turlarıdır, insan süresi değildir.**
> * 65–90 dakikalık run hedefi **DOĞRULANMADI**.
> * İnsan playtest'i: **NOT RUN**.
> * Fiziksel Android cihaz: **NOT RUN**.
> * Gerçek GPU: **NOT RUN**.

---

## 1. Çalıştırılan full-run sayısı (bütçe: en çok 18)

Her full-run çalıştırması bu listeye sayıldı: smoke, trace, replay ve fixture üretimi dahil.

| # | Çalıştırma | Kod | Amaç | Çıktı |
|---|---|---|---|---|
| 1 | Phase 06 fixture koşusu (1) | **v0.6.0** (worktree `1e2c790`) | Gerçek bir Phase 06 kaydı üretmek (migration testi için) | `tests/fixtures/save_phase06_workshop_export.json` |
| 2–13 | Denge matrisi (12) | v0.6.1, **ayar öncesi** | 3 zanaatkâr × 4 strateji | `tests/output/p061_balance_matrix.json` |
| 14–18 | Hedefli koşular (5) | v0.6.1, **ayar sonrası** | Ayarların etkisini doğrulamak | `tests/output/p061_balance_targeted.json` |

* **Toplam: 18 / 18.** Başka full-run yapılmadı.
* Eski unit testteki 12 full-run'lık blok ve trace replay testi kaldırıldı. Bu ikisi her `vitest` çalışmasında bütçeyi tüketiyordu.
* Phase 06.1'de tek full-run betiği `scripts/balance-p061.mjs`'dir. Her çalıştırma `GameController` üzerinden yalnız oyuncu komutları verir:
  * Debug HP, sınırsız enerji veya bedava materyal yoktur.
  * Materyal yalnız botun kendi kazancından gelir.

**Full-run olmayan ölçümler (bütçeye sayılmaz, ayrı raporlanır):**

* **Encounter probe** (`scripts/p061/encounter-probe.mjs`):
  * 18 encounter × 3 zanaatkâr × 3 seed = 162 tek savaş.
  * Her biri başlangıç destesi, tam HP ve ekipmansız oynandı.
  * Bu yüzden elite ve boss için tur sayısının **üst sınırı**dır.
* **Boss / elite probe** (`scripts/p061/boss-probe.mjs`):
  * Matristen alınan **gerçek** tur-1 kayıtlarındaki tek savaş yeniden oynandı.
  * Boss: 12 kayıt × 6 karıştırma = 72 savaş. Elite: 12 × 4 = 48 savaş.
  * Ayar değişikliklerini full-run harcamadan denemek için kullanıldı.
* **Üreteç taramaları** (yalnız topoloji, koşu değil):
  * 30 seed (unit test + `scripts/p061/generator-guide.mjs`).
  * Geliştirme sırasında bir kez 300 seed'lik tarama (`gen300.mjs`, yalnız topoloji).

## 2. Stratejiler

`tests/sim/fullRunBot.js` aynı oyuncu komutlarını kullanır; stratejiler yalnız karar politikasında ayrışır.

| Strateji | Savaş politikası | Workshop |
|---|---|---|
| `body_rush` | En yüksek hasar | Ana alet / hasar |
| `adaptive_hybrid` | Tek düşmanda bozma, çoklu savaşta hasar; HP < %40 ise savunma | Dengeli |
| `disrupt_salvage` | Önce tehdit eden mekanizmayı boz, salvage biriktir; HP < %30 ise savunma | Salvage / bozma ürünleri |
| `artisan_build` | Zanaatkârın imza build'i (Tailor Doll, Clockmaker Program, Carver Mark); HP < %35 ise savunma | İmza ekipmanı |

Seed'ler şöyle eşlendi:

* `P061-A` = body_rush ve disrupt_salvage.
* `P061-B` = adaptive_hybrid ve artisan_build.

Her zanaatkâr aynı (seed, strateji) çiftini oynadı.

## 3. Karakter bazında sonuçlar

### 3a. Matris (12 koşu, ayar öncesi)

| Zanaatkâr | Strateji | Sonuç | Son HP | Savaş | Elite tur | Boss tur | Boss'a giriş HP | Bozma | Devre dışı | Salvage | Kazanılan mat. | Workshop ziyareti |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Tailor | body_rush | tamam | 65/86 | 8 | 6 | 12 | 71 | 7 | 0 | 10 | 59 | 12 |
| Tailor | adaptive_hybrid | tamam | 79/88 | 9 | 8 | 19 | 86 | 20 | 0 | 17 | 70 | 12 |
| Tailor | disrupt_salvage | tamam | 53/86 | 8 | **16** | **31** | 62 | 27 | 2 | 18 | 69 | 10 |
| Tailor | artisan_build | tamam | 76/86 | 10 | **14** | **23** | 71 | 20 | 0 | 24 | 83 | 16 |
| Clockmaker | body_rush | tamam | 44/79 | 8 | 8 | 11 | 45 | 9 | 0 | 9 | 54 | 8 |
| Clockmaker | adaptive_hybrid | **boss'ta yenildi** | 0/75 | 9 | 12 | 22 (yenilgi) | 34 | 19 | 0 | 16 | 56 | 16 |
| Clockmaker | disrupt_salvage | tamam | 63/85 | 8 | 10 | 21 | 69 | 23 | 1 | 20 | 68 | 10 |
| Clockmaker | artisan_build | **boss'ta yenildi** | 0/75 | 9 | 11 | 13 (yenilgi) | 20 | 23 | 1 | 20 | 56 | 15 |
| Carver | body_rush | tamam | 59/95 | 8 | 7 | 17 | 71 | 21 | 0 | 21 | 74 | 10 |
| Carver | adaptive_hybrid | tamam | 50/85 | 9 | 6 | 15 | 57 | 16 | 1 | 17 | 69 | 12 |
| Carver | disrupt_salvage | tamam | 40/95 | 8 | 7 | 22 | 41 | 53 | 11 | 25 | 78 | 12 |
| Carver | artisan_build | tamam | 39/92 | 9 | 7 | 16 | 44 | 30 | 6 | 23 | 78 | 16 |

**Matris özeti: 10/12 tamamlandı.**

* Tailor 4/4.
* Clockmaker 2/4: iki yenilgi de boss'ta.
* Carver 4/4.
* Phase 06 tabanı: normal savaş ortalaması 8, elite 12,1, boss 33,4 tur.

### 3b. Hedefli koşular (5 koşu, ayar sonrası, matrisle aynı seed ve strateji)

| Zanaatkâr | Strateji | Matris → Hedefli sonuç | Elite tur | Boss tur | Boss'a giriş HP | Son HP |
|---|---|---|---|---|---|---|
| Tailor | disrupt_salvage | tamam → **tamam** | 16 → **13** | 31 → **21** | 62 → 62 | 53 → 59 |
| Tailor | artisan_build | tamam → **tamam** | 14 → **9** | 23 → **20** | 71 → 85 | 76 → 85 |
| Clockmaker | adaptive_hybrid | **yenilgi → tamam** | 12 → 8 | 22 (yenilgi) → **18** | 34 → 51 | 0 → 49 |
| Clockmaker | artisan_build | **yenilgi → tamam** | 11 → 11 | 13 (yenilgi) → **15** | 20 → 26 | 0 → 28 |
| Carver | disrupt_salvage | tamam → **tamam** | 7 → 7 | 22 → **20** | 41 → 41 | 40 → 46 |

**Hedefli sonuç: 5/5 tamamlandı.** Matrisle birleşince en son build için bilinen durum:

* 12 (seed, strateji) çiftinin **5'i** ayar sonrası koşuldu ve hepsi tamamlandı.
* Kalan 7 çift en son build ile tam koşu olarak **tekrar koşulmadı**. Bütçe doldu.
  * Bu 7 çift için ayar sonrası kanıt yalnız boss / elite probe'larıdır (§5).
  * Probe'ları gerileme göstermiyor: aynı kayıtlarda body_rush 10–14 tur ve 6/6 zafer.

## 4. Encounter temposu

Matris ve hedefli koşulardaki zaferler aşağıda. Her satırda **n** savaş sayısıdır. "Zor normal" = `late` kademeli normal savaş.

| Sınıf | Hedef | Matris (ayar öncesi) ort / min–max tur | Hedefli (ayar sonrası) ort / min–max | Ort. HP kaybı (matris) |
|---|---|---|---|---|
| Kolay | 2–4 | 3,5 / 3–5 (n 36) | 3,6 / 3–5 (n 15) | 4,1 |
| Standart | 3–6 | 3,7 / 3–5 (n 6) | 4,0 / 3–5 (n 2) | 5,8 |
| Çoklu (early/mid) | 4–8 | 6,6 / 4–9 (n 19) | 6,8 / 4–9 (n 10) | 6,6 |
| Zor normal (late) | 5–9 | 7,6 / 5–13 (n 18) | 8,9 / 5–11 (n 7) | 16,4 |
| Elite | 7–12 | 9,3 / 6–16 (n 12) | 9,6 / 7–13 (n 5) | 3,8 |
| Boss | 10–18 | 18,7 / 11–31 (n 10) | 18,8 / 15–21 (n 5) | 4,9 |

**Encounter probe** (başlangıç destesi = üst sınır; en son data):

| Sınıf | n | Ort. tur | min–max | Ort. HP kaybı |
|---|---|---|---|---|
| Kolay | 36 | 3,67 | 3–6 | 5,6 |
| Standart | 18 | 4,94 | 3–6 | 6,0 |
| Çoklu (mid + late dahil) | 90 | 7,81 | 4–14 | 19,7 |
| Elite | 9 | 9,56 | 8–14 | 37,9 |
| Boss | 9 | 23,6 | 19–31 | 39,8 |

**Encounter bazında öne çıkanlar (probe):**

| Encounter | Tur | HP kaybı | Not |
|---|---|---|---|
| sh_l02 | 7,2 (önce 10,8) | 20,7 (önce 42,2) | Ayarlandı, §6 |
| sh_l01 | 9,7 | 28,9 | Tek 3 düşmanlı geç savaş |
| sh_l03 | 11,6 | 25,7 | **Hedef üstü**; full-run'larda hiç denk gelmedi, bilinen sorun |
| sh_l04 | 8,4 | 26,1 | |
| sh_l05 | 9,0 | 24,8 | |

## 5. Boss turları

| Kaynak | n | Zafer | Ort. tur | Medyan | 10–18 içinde | En uzun |
|---|---|---|---|---|---|---|
| Phase 06 tabanı | — | — | 33,4 | — | — | — |
| Matris (ayar öncesi) | 12 | 10 | 18,7 | 18 | 5/10 | 31 |
| Hedefli (ayar sonrası) | 5 | 5 | 18,8 | 20 | 2/5 | 21 |
| Boss probe (ayar sonrası data, 12 gerçek kayıt × 6) | 72 | 66 | 16,0 | 16 | 45/66 | 23 |

* Boss probe'unda en uzun savaşlar bozma-öncelikli stratejilerde: Tailor disrupt 20–23, Carver disrupt 16–21.
* Bu stratejiler boss'ta neredeyse hiç HP kaybetmiyor. Hasar yerine güvenliği seçiyorlar; bu bir oyuncu tercihi.
* Body rush 10–14 turda bitiyor.
* Clockmaker artisan_build kaydı boss'a 20/75 HP ile giriyor: probe'da 1/6 zafer. Sorun boss değil, ondan önceki yıpranma. Aynı seed'in ayar sonrası full-run'ı 26 HP ile girdi ve kazandı.

## 6. Ayar değişiklikleri (eski → yeni, gerekçe, kanıt)

| # | Değişiklik | Eski | Yeni | Gerekçe | Kanıt |
|---|---|---|---|---|---|
| 1 | Clockmaker pasif kurma | Çalışan Mekanizma her tur +1 kurar. Sınırda fazlası kaybolur **ve kilitlenir**: her tur Stuck Gear, yani 1 Enerji. | Pasif kurma sınırda durur (`mechanism:idle`). Yalnız **aktif** aşırı kurma (kart veya etki) kilitler. | Boss izi (Clockmaker adaptive): 22 turun 10'unda Stuck Gear oynandı, enerjinin ~1/3'ü gitti. Brief: "Clockmaker HP kaybı". 2/4 boss yenilgisi. | Aynı boss kaydı: 0/6 → 4/6 zafer. Hedefli koşu: 2 yenilgi → 2 zafer. Unit test eklendi. |
| 2 | Grand Toy Keeper baseHP | 220 | **200** (−%9, yalnız boss) | Matris boss medyanı 18, ortalaması 18,7; 10 savaşın 5'i 18'in üstünde. Toplu kesinti değil, tek boss. | Probe ortalaması 16,0 tur. Hedefli 15–21 (önce 13–31). |
| 3 | Keeper `bell_summon` cooldown | 3 | **4** | Faz 1'de destekler hasarı emiyordu: Blockling her tur 5 Block, Plush, Tinling onarımı. İzde Keeper'ın hasar almadığı 3–4 tur var. Faz yapısı ve support cap 2 değişmedi. | Probe: Tailor artisan 24 → ~19 tur. |
| 4 | Bell Collar **bozulma** etkisi | cooldownSet 4 | **cooldownSet 5** | #3'ten sonra 4 artık taban cooldown'a eşitti, yani bozma **hiçbir şey yapmıyordu**. Rapor tablosu üretilirken bulundu. Validator'a "cooldownSet > taban cooldown" kontrolü eklendi. | 72 boss probe: ort. 16,0 tur. Hedefli koşular bu düzeltmeden **önce** koşuldu. |
| 5 | Stitch Doll tur sonu hasarı | 3 | **4** | Brief: "Tailor yardımcısı / iyileştirmesi uzun boss savaşı yaratmamalı". Tailor artisan boss 23–28 tur, ~0 HP kaybıyla güvenli ama yavaştı. | Hedefli Tailor artisan boss 23 → 20, elite 14 → 9. |
| 6 | `sh_l02` dizilimi | Patched Rabbit + Wooden Sentry + Tin Mouse (94 toplam HP) | **Patched Rabbit + Wooden Sentry** (70 HP) | Probe'da tüm normal savaşların en yüksek HP kaybı (42,2 ort., 61 en kötü) ve 10,8 tur; zor normal hedefi 5–9. sh_l01 tek 3 düşmanlı geç savaş olarak kaldı. | Probe: 7,2 tur ve 20,7 HP. |

* **Değişmeyenler:**
  * Diğer düşman HP'leri.
  * Toy Captain (86).
  * Kart değerleri (Phase 06.1 dönüşüm turu dışında).
  * Oyuncu max HP'leri (Tailor 80, Clockmaker 75, Carver 85).
* **Daha önce, dönüşüm sırasında** (raporlanması gereken, belt eşyası maliyetleri; her eşya en az 1 Enerji):
  * Silk Reel: 0 → 1 Enerji, Thread 3 → 4.
  * Spring Coil: 0 → 1 Enerji, "draw 2 + 1 Enerji" → "draw 3". İkinci bir enerji kaynağı yaratmasın diye.
  * Sanding Block: 0 → 1 Enerji.
  * Carve Mark Stamp: 0 → 1 Enerji.

## 7. Smart Salvage ve mekanizma kesintisi

Toplam 17 koşu (matris + hedefli) üzerinden:

| Zanaatkâr | Bozma / koşu | Devre dışı / koşu | Salvage / koşu | Not |
|---|---|---|---|---|
| Tailor | 7–27 | 0–2 | 10–24 | Pick Seam tek bozma kartı; Doll stratejisi salvage yapıyor |
| Clockmaker | 9–26 | 0–1 | 9–20 | Loosen Cog ve Program ile bozma |
| Carver | 16–53 | 0–11 | 17–25 | Chisel Pry ve Keen salvage; devre dışı bırakmada açık ara önde |

* Bozma-öncelikli stratejiler daha uzun savaşıp daha az HP kaybediyor. Smart Salvage bir **seçim** olarak çalışıyor.
* Carver'ın "düşük başarı oranı" endişesi (brief) gerçekleşmedi:
  * Matriste 4/4 tamamladı.
  * Boss probe'unda 24/24 zafer.
* Boss koruması doğrulandı (unit testler):
  * Faz 1'de devre dışı bırakma yok.
  * Aynı anda en çok 2 devre dışı.
  * `guarded` penceresi var.

## 8. Materyaller ve ekonomi

| Ölçü | Değer (17 koşu) |
|---|---|
| Koşu başına kazanılan materyal | 54–83 (ort. ~69) |
| Koşu sonunda kalan **Mechanism** | 3–20 (ort. ~10) |
| Koşu sonunda kalan **Cloth** | çoğunlukla 0 |

* Ekonomide dar boğaz Cloth. Mechanism birikiyor.
* Bu Phase'de **değiştirilmedi**: doğrulamak için yeni full-run gerekirdi. Bilinen sorun olarak listelendi.
* Recycle döngüsü yok: geri ödeme floor(%50), maliyetten kesin olarak az. Unit testlerle doğrulandı.

## 9. Workshop ziyaretleri, upgrade seçimleri, Belt kullanımı

* **Workshop ziyareti / koşu:** 8–16. Workshop odası tekrar ziyaret edilebilir; bot her uygun fırsatta uğrar.
* **İşlemler / koşu:**
  * craft 2–4
  * replace 0–1
  * equipment upgrade 0–4
  * kart upgrade 4–10
  * belt doldurma 2–6
* **Takılı ekipman seviyesi** (koşu sonu, 50 eşya): L1 24, L2 15, L3 11.
* **Seçilen dallar:**

  | Dal | Seçim sayısı |
  |---|---|
  | `br_iron_plate` | 7 |
  | `br_chime_spring` | 5 |
  | `br_cog_tooth` | 4 |
  | `br_quilted_lining` | 4 |
  | `br_heartwood_inlay` | 3 |
  | `br_gear_train` | 2 |
  | `br_dovetail_lock` | 1 |

  Savunma dalları baskın. Bu bot politikasının bir sonucu; insan tercihleri ölçülmedi.
* **Blueprint / koşu:** 18–26. Bilinen 20 başlangıç Blueprint'i dahil; düşman ve elite Blueprint'leri ile keşif çalışıyor.
* **Belt:** Bot gelen hasar yüksekken Belt eşyası kullanıyor. Koşu sonunda Belt'te genelde 0–1 eşya kalıyor; eşyalar tüketiliyor. Belt eşyasının çekme destesine girmediği unit ve tarayıcı testinde doğrulandı.

## 10. Küçük örneklem sınırları

* Ayar öncesi 12, ayar sonrası 5 full-run vardır. İstatistiksel güven **düşüktür**.
* Her (zanaatkâr, strateji) için tek seed var; seed varyansı ölçülmedi. Probe'lar bunun yerine aynı kaydı 6 farklı karıştırmayla oynatarak savaş içi varyansı gösteriyor.
* Bot savaş politikası açgözlüdür. İnsan ise:
  * Wind-Up harcamayı daha iyi planlayabilir.
  * Bozma ile hasarı karıştırabilir.
  * Belt'i daha akıllı kullanabilir.
* **Bot turu insan süresi değildir.** 65–90 dk hedefi doğrulanmadı.
* Bell Collar düzeltmesi (#4) hedefli koşulardan sonra yapıldı. Etkisi yalnız 72 boss probe'u ile ölçüldü.
* sh_l03 ve sh_l01'in uzunluğu hiçbir full-run'da sınanmadı. sh_l03 hiç denk gelmedi; yalnız probe verisi var.
