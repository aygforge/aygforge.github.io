# The Forgotten Workshop — Phase 07 QA Report

build v0.7.0 · content `p07` · save schema 7 · 2026-12-07

## 0. NOT RUN

Bu maddeler **yapılmadı**. PASS olarak sayılmaz:

| Madde | Durum |
|---|---|
| Fiziksel Android cihaz | **NOT RUN** |
| Gerçek GPU (tüm tarayıcı testleri headless SwiftShader yazılım WebGL'de) | **NOT RUN** |
| İnsan playtest'i | **NOT RUN** |
| Run süresi ölçümü (insan dakikası) | **NOT RUN** — tüm tur sayıları bot turlarıdır |
| Ses dinleme testi (müzik, crossfade, SFX kulakla) | **NOT RUN** — yalnız ses kimliklerinin varlığı ve seçimi otomatik denetlendi |
| Video kaydı | **NOT RUN** |

## 1. Özet

| Katman | Sonuç |
|---|---|
| Unit + integration (`npx vitest run`) | **17 dosya / 195 test PASS** (Phase 07: `tests/unit/phase07.test.js`, 26 test) |
| İçerik doğrulama (`validate:content`) | **OK**, 0 hata, 0 uyarı |
| Phase 07 tarayıcı paketi (`scripts/browser-tests-p07.mjs`) | **12/12 senaryo, 85/85 kontrol, 10 ekran görüntüsü**, 0 NOT RUN |
| Phase 06.1 tarayıcı paketi (regresyon, `scripts/browser-tests.mjs`) | 12/13 tam koşu → S09'daki eskimiş 06.1 kontrolü Phase 07 kuralına göre güncellendi → S08+S09 2/2 (bkz. §4) |
| AF üreteci | 20 seed (unit test): bütçe, kimlik önekleri, determinizm, ritim, event bağlama, SH izolasyonu |
| Full-run | **9 / 12** bütçe (Balance Report §1) |
| Probe | 10 (3 encounter + 5 Foreman + 1 Keeper + 1 AF elite). Full-run değil. |

## 2. Unit testler (Phase 07)

`tests/unit/phase07.test.js`:

* **İçerik hedefleri:** 18 / 36 / 3 / 2 / 8 / 14 / 50 / 210 / 60 / 6. Doğrulayıcı geçer.
* **Biome sırası:** SH 1/4, AF 2/4. Prototype Wing ve Making Room yalnız metadata.
* **Ses:** her biome ses kimliği bankada var.
* **`tb()`:** biome'a özel metin, yoksa ortak anahtara düşer.
* **AF üreteci (20 seed):**
  * Geçerli, bütçe içinde, deterministik, SH kimliklerinden ayrık.
  * Ritim: erken ve geç Workshop, hedef elite rotada.
  * 3 farklı AF event'i bağlanır; SH üretimi ve bağlamaları AF akışından etkilenmez.
* **Production Queue:**
  * Sınır 2, kopya yok, yeni iş bir aksiyon bekler, tam bir kez çözülür.
  * Kayıt / yükleme sonrası aynı geri sayım.
  * Bozulmuş Pressure Chamber Heavy Press'i erteler ve önizleme bunu söyler.
  * Devre dışı bırakma işi bir kez iptal eder; ölüm kuyruğu temizler.
* **Foreman:**
  * 4 mekanizma, kuyruk sınırı 2, faz eşikleri 70/35, BP alternatifi. HP Keeper'dan yüksek.
  * Tek büyük vuruş faz 2 ve 3'e girer, her `onEnter` tam bir kez çalışır.
  * Faz 1'de yalnız bozma; faz 2'den itibaren en çok 2 devre dışı; her zaman yasal bir hamle var.
* **AF event'leri:**
  * Atomik maliyet, öldürmeyen HP maliyeti.
  * Karşılanamayan seçenek eksik materyalle birlikte devre dışı gösterilir ve hiçbir şeyi değiştirmez.
  * BP seçeneği bilinmeyen bir BP'yi bir kez verir; yükseltme deterministik.
* **Cache ve BP:**
  * AF cache yalnız düz materyal verir; ağırlık toplamı 14, Cloth > Mechanism.
  * Her BP availability metadata'sı taşır; sayılar 60/60/60.
* **Geçiş:**
  * Sıra: zafer → ödül → %30 iyileşme → tamamlanma → (hazırlık) → tek geçiş.
  * Tam aktarım ve idempotent.
  * Tamamlanmadan, savaşta veya bekleyen ödül varken geçiş yok.
* **Kayıt uyumu:**
  * 06.1 SH-Complete kaydı yeniden dövüş veya ödül olmadan AF'ye devam eder.
  * `validateBiomeChain`: SH tamamlanmadan, geçilmeden ve arşivlenmeden AF iddia edilemez.
* **AF tamamlanması:** bayrak bir kez yazılır; Prototype Wing kilitli; otomatik geçiş yok; final zafer değil; devam ettirilebilir.
* **Bound Card regresyonu:** Bound kart deste uid'iyle savaş çekme destesine girer. 06.1 QA raporundaki yanlış satır düzeltildi.
* **Yeni — sahne adaptörü:** presenter'ın çağırdığı her sahne metodu `App` adaptöründe bağlı olmalı (bkz. §5, hata 2).

Önceki fazların testleri (deste yaşam döngüsü, kayıt göçleri, üreteç, Workshop, kart jesti, 06.1 kuralları) değişmeden geçer. 06.1 event testleri SH event setiyle sınırlandı.

## 3. Phase 07 tarayıcı senaryoları

**Ortam:**

* Chromium 158 headless, SwiftShader. Dokunmatik mobil bağlam.
* Görünüm alanları: 640×360, 844×390, 880×360.
* `?qa=1` QA köprüsü kullanıldı (aynı UI yolları).
* Fixture'lar hedefli koşu 8'in (carver:adaptive_hybrid@P07-C) **gerçek** dışa aktarımları: `tests/fixtures/save_p07_*_carver.json`.
* Ayrıca 06.1 kaydı kullanıldı: `save_p061_boss_tailor.json`.
* QA-only `teleport`, yalnız event ve savaş odalarının önüne gelmek için kullanıldı.
* Debug HP, bedava materyal veya ekstra enerji yok.

| # | Senaryo | Görünüm | Sonuç | Ekran görüntüsü |
|---|---|---|---|---|
| P01 | Yeni sefer; HUD SH "1 / 4"; konsol hatası yok; dış istek yok | 640×360 | PASS | — |
| P02 | **06.1 kaydı** (Keeper savaşı) → QA politikasıyla zafer → tamamlanma (1/4 ✓, 2/4 →; Workshop hazırlığı seçeneği) → geçiş ekranı → AF "2 / 4"; geçiş HP değiştirmez | 844×390 | PASS | `p07_01_sh_complete_modal`, `p07_02_biome_transition` |
| P03 | Phase 07 SH-Complete kaydı; Continue butonuna **çift tıklama** → tam bir geçiş; deste, materyal, HP, ekipman, Belt, BP aynen; SH arşivlendi; renderer eski atlasları dispose etti; yeniden yükle + Continue → AF'de, ikinci geçiş, iyileşme veya ödül yok | 880×360 | PASS | — |
| P04 | AF koridoru üç görünümde: HUD 2/4, dünya kuruldu, ≥48 px kontroller, sayfa kaydırması yok, ham anahtar yok, AF ambiyansı | 3 görünüm | PASS | `p07_03_af_corridor_844x390`, `p07_04_af_corridor_640x360` |
| P05 | Foreman 240 HP, 4 mekanizma; Production Queue satırı (1–2 iş, sayısal geri sayım); domain kuyruğu ≤2; Foreman HUD'unda ham anahtar yok; kuyruk yeniden yüklemeden sonra aynı | 844×390 | PASS | `p07_05_foreman_queue` |
| P06 | Foreman savaşı UI üzerinden sonuna kadar (Chisel Pry önce, sonra açgözlü politika): fazlar 1, 2, 3; kuyruk hiç >2 değil; domain'de bozulan her mekanizma canlı Foreman'da sahnede **"disrupted" maskesiyle** göründü (20/20); domain karşılığı olmayan maske yok; sonuç zafer | 880×360 | PASS | `p07_06_foreman_disrupted` |
| P07 | AF event'inde devre dışı seçenek ("Not enough materials (Wood ×2)"): buton devre dışı; bedava seçenek var; dokunmak hiçbir şey harcamaz | 640×360 | PASS | `p07_07_af_event_disabled_option` |
| P08 | AF tamamlandı: otomatik geçiş yok; run aktif (final zafer değil); tamamlanma ekranı 2/4 ✓, 3/4 🔒; "sonraki biome" butonu yok; menüye dön → Continue var | 844×390 | PASS | `p07_08_af_complete_locked` |
| P09 | Reduced Motion + sarsıntı kapalı vs normal: geçiş kartı 1571 ms vs 2334 ms (bekleme 700 vs 1500 ms + aynı biome inşası); `intent.incoming` animasyonu RM'de `none`; domain sonucu aynı | 640×360 | PASS | — |
| P10 | Koridordan AF savaşına giriş: `af_` encounter; HP, enerji, el ve End Turn görünür; ≥48 px; QA politikası savaşı çözer | 880×360 | PASS | `p07_09_af_combat` |
| P11 | Standalone `file://`, **ağ kapalı**: AF kaydı içe aktarılır ve çizilir; sıfır ağ isteği | 640×360 | PASS | `p07_10_standalone_offline_af` |
| P12 | Dil TR: AF tamamlanma ekranında ham anahtar / NaN yok | 844×390 | PASS | — |

## 4. Phase 06.1 tarayıcı paketi (regresyon)

13 senaryo; SH, targeting, ödüller, Workshop, göç, standalone.

**Tam koşu (son build): 12/13.** Tek başarısız kontrol S09'daki "no Assembly Floor entry offered" idi.

* Bu, 06.1'in kuralıydı. Phase 07 bu kuralı **bilerek** değiştirdi: SH tamamlanınca Assembly Floor sunulur.
* Kontrol yeni kurala göre güncellendi: Assembly Floor sunulur, geçiş ayrı ve açık bir adımdır.
* S08 + S09 aynı sayfada yeniden koşuldu: **2/2 PASS.**
* Diğer 11 senaryo tam koşuda zaten geçti: S01–S07, S10–S13 (targeting, Smart Preview, ödüller, Program Queue, Carve Mark, Belt, Workshop, eğitim, 06→07 göçü, çevrimdışı standalone).
* **Etkin sonuç: 13/13.**

## 5. Phase 07 sırasında bulunan ve düzeltilen hatalar

1. **Ham loc anahtarı `⟦combat.pressure⟧`** — Foreman'ın "Pressure" kaynak etiketi.
   * Nasıl bulundu: P05 ekran görüntüsü.
   * Düzeltme: anahtar EN/TR eklendi.
   * Kalıcı önlem: doğrulayıcı her düşman kaynağı için `combat.<id>` anahtarını zorunlu tutuyor; P05'e ham-anahtar kontrolü eklendi.
2. **Bozulmuş mekanizma görünümü ve saldırı hazırlığı gerçek oyunda çalışmıyordu.**
   * Nasıl bulundu: P06; domain'de "disrupted" vardı, sahnede maske yoktu.
   * Neden: `App`'in sahne adaptörü `setPartDisrupted` ve `windup` metotlarını geçirmiyordu, presenter ise `?.()` ile çağırıyordu.
   * Düzeltme: iki metot adaptöre eklendi.
   * Regresyon: yeni unit test. Eski kodda bu iki metodu tam olarak yakalar.
3. **Test hatası (oyun hatası değil): P09 ilk sürümde ayarları içe aktarmadan önce açıyordu.** Kayıt içe aktarmak profil ayarlarını da getirir, bu yüzden ayarlar içe aktarmadan sonra açılacak şekilde düzeltildi.
   * Not: bu ürün davranışı (içe aktarma cihaz ayarlarını değiştirir) Phase 07'den önce de vardı ve **değiştirilmedi** (Report §6/8).
4. **Denge betiği etiketi:** yenilgiler defterde "stopped in …" yazıyordu (`defeated` ve `defeat` uyuşmazlığı). Düzeltildi. Gerçek sonuçlar JSON'da doğruydu.

## 6. Bilinen açık maddeler

* Clockmaker'ın iki biome'u full-run ile bitirmesi gösterilemedi (Balance §2c).
* 640×360'ta event seçenekleri kaydırmalı listede; ilk seçenek görünür, diğerleri kaydırmayla görünür.
* Headless performans değerleri (FPS, çizim çağrısı) fiziksel cihaz ölçümü **değildir**.
* Biome değişiminde dispose işlemi denetlendi (`biome` olayı, `freedSurfaces`), ancak bellek profili GPU'da ölçülmedi.
