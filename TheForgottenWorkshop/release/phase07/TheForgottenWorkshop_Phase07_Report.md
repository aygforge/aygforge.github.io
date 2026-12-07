# The Forgotten Workshop — Phase 07 Development Report

**ASSEMBLY FLOOR & CONTINUOUS BIOME PROGRESSION**

build v0.7.0 · content `p07` · save schema **7** (değişmedi) · 2026-12-07

> * Phase 07 tamamlandı; **burada durduruldu**.
> * Phase 08 (Prototype Wing) **başlatılmadı**. Prototype Wing ve Making Room yalnız metadata olarak var ve kilitli.
> * **NOT RUN:**
>   * Fiziksel Android
>   * Gerçek GPU
>   * İnsan playtest'i ve run süresi ölçümü
>   * Ses dinleme testi

---

## 1. Özet

* **Biome ilerlemesi:** Tek bir run artık iki oynanabilir biome'dan geçiyor: Storage Halls (1/4) → Assembly Floor (2/4).
* **Taşınanlar:** Karakter, HP, deste ve yükseltmeler, ekipman, Belt, Blueprint'ler, materyaller ve istatistikler aynen taşınır.
* **Arşiv:** Bitirilen biome `run.biomeArchive` altında arşivlenir.
* **Geçiş komutu:** `CMD.ADVANCE_BIOME` tek bir domain komutudur ve defterle (ledger) korunur. Çift Continue, yeniden yükleme veya tekrar dokunma geçişi, ödülü ya da iyileşmeyi **çoğaltamaz**.
* **Assembly Floor içeriği:**
  * 10 normal düşman
  * 20 encounter (6 early / 8 mid / 6 late)
  * 4 destek (aynı anda en çok 2 canlı)
  * 2 elite
  * **Assembly Foreman** (3 faz, 4 mekanizma, Production Queue)
  * 8 event
  * 25 dekor türü
  * Ayrı cache tablosu
  * 3 müzik parçası ve ambiyans
* **Toplam içerik:** 18 normal düşman · 36 normal encounter · 3 elite · 2 boss · 8 destek · 14 event · 50 dekor · 210 kart (değişmedi) · 60 BP / reçete / ürün · 6 materyal. Hepsi brief hedefleriyle aynı (`validate:content` 0 hata).
* **Kayıt uyumu:**
  * Save şeması 7 kaldı; yeni alanlar yalnız ekleme.
  * Phase 06.1 kayıtları (SH Complete dahil) yeniden dövüş veya yeniden ödül olmadan AF'ye devam eder.
  * Bilinen Blueprint'ler hiçbir göçte silinmez.

## 2. Çalışma paketleri

| Paket | Durum | Not |
|---|---|---|
| **A** Snapshot ve stabilite | Tamam (bir not var) | Etiket `phase06.1-v0.6.1` **yalnız yerelde**: uzak depo etiket push'unu reddediyor. Ayrıntılar aşağıda. |
| **B** Genel çoklu-biome çalışma zamanı | Tamam | Detaylar aşağıda. |
| **C** AF ortamı | Tamam | Detaylar aşağıda. |
| **D–H** Savaş içeriği | Tamam | Detaylar aşağıda; Foreman ayarı Balance Report §3'te. |
| **I** 8 event | Tamam | Detaylar aşağıda. |
| **J** Loot ve Blueprint | Tamam | Detaylar aşağıda. |
| **K** Workshop | Tamam | Aynı servis, aynı 3 sekme, tam aktarım. Workshop'a geri dönmek serbest, zorunlu değil. |
| **L** SH → AF geçişi | Tamam | Sıra ve korumalar aşağıda. |
| **M** AF tamamlanması | Tamam | Detaylar aşağıda. |
| **N** HUD | Tamam | "1 / 4", "2 / 4"; geçiş ekranı biten ve sıradaki biome'u gösterir. |
| **O** Oyun hissi | Tamam (insan değerlendirmesi NOT RUN) | Detaylar aşağıda. |
| Ses | Tamam (dinleme NOT RUN) | Detaylar aşağıda. |
| Performans | Tamam (headless) | Biome değişiminde eski prop/düşman atlasları ve dünya dışındaki yüzey dokuları dispose edilir (`assetRegistry.setBiome`). |
| Denge | Kısmen | Bkz. Balance Report: 9/12 full-run kullanıldı. Clockmaker'ın iki biome'u full-run ile bitirdiği **gösterilemedi**. |

**A — Snapshot ve stabilite**

* Bound Card denetimi: çalışma zamanı doğru.
  * 06.1 QA raporundaki yanlış satır düzeltildi.
  * Regresyon testi eklendi: Bound kart deste uid'iyle çekme destesine ya da ele girer.
* SH ekonomi düzeltmesi: Cloth kıt / Mechanism fazla (Balance Report §5).
* Yalnız hedefli SH düzeltmeleri yapıldı.

**B — Çoklu-biome çalışma zamanı**

* `BIOME_ORDER` ve `isPlayableBiome` tanımlandı; Prototype Wing ve Making Room yalnız metadata olarak (`future_biomes.json`).
* Biome başına dünya durumu ve arşiv tutulur.
* Topoloji, biome kimliğini içeren ayrı bir RNG alt akışından üretilir.
* `validateBiomeChain` zincir bütünlüğünü denetler.

**C — AF ortamı**

* Stil: Dark Whimsical Illustrated (perçinli zemin plakaları, buhar boruları, konveyörler, sıcak lamba ışığı). Bilim kurgu değil.
* 25 dekor türü.
* Rehberli üretim bütçesi (20 seed'de doğrulandı):

  | Oda türü | Adet |
  |---|---|
  | combat | 7–9 |
  | elite | 1–2 |
  | workshop | 2 |
  | safe | 2 |
  | cache | 3 |
  | event | 3 |
  | boss | 1 |

* Workshop yerleşimi: biri erken (derinlik ≤0.45), biri geç (≥0.55, elite/boss öncesi hazırlık).
* Boss kapısı veriyle tanımlı (`opensOn: anyElite`) ve soft-lock yok.

**D–H — Savaş içeriği**

* Production Queue:
  * En çok 2 iş, görünür geri sayım, kompakt HUD satırı.
  * Oyuncu kuyruğu yalnız Smart Salvage ile etkiler: bozma → erteleme, devre dışı → iptal, hasar düşürme. Etkisi önizlemede gösterilir.
* Foreman fazları ve korumaları:
  * Faz 1: yalnız bozma.
  * Faz 2 (%70): devre dışı bırakma açılır.
  * Faz 3 (%35): Emergency Overdrive.
  * Aynı anda en çok 2 mekanizma devre dışı; her fazda fallback saldırısı.
* Foreman HP'si 240 (brief ~340). Gerekçe Balance Report §3'te.

**I — 8 event**

* Her biri tam bir kez çözülür; maliyet atomik düşer.
* HP maliyeti öldürmez; sonuçlar deterministik.
* Karşılanamayan seçenek devre dışı görünür ve gerekçesini gösterir.
* Her event'te en az bir bedava seçenek var. Yeni para birimi yok.

**J — Loot ve Blueprint**

* 60 BP / reçete / ürün korundu.
* Her BP'ye `availability {biomes, sources, firstBiome}` metadata'sı eklendi.
* Foreman BP'si zaten biliniyorsa alternatif ödül verilir (`mechanism 2, ornament 1`).
* Event BP keşfi: `eventFind` kuralı.

**L — SH → AF geçişi, sıra**

1. Zafer
2. Ödüller
3. İyileşme: `floor(eksik HP × 0.30)`, en az 1
4. İsteğe bağlı Workshop hazırlığı
5. Checkpoint
6. Fiziksel geçiş (asansör kapısı, biome kartları)
7. AF girişi

Geçişin kendisi HP değiştirmez.

**M — AF tamamlanması**

* `assembly_floor_complete` defter bayrağı yazılır.
* Prototype Wing 🔒 kalır; otomatik geçiş yok.
* Run aktif ve devam ettirilebilir kalır; final zafer **değildir**.

**O — Oyun hissi**

* Hasar türüne göre geri bildirim zinciri (CUT / IMPACT / MECHANICAL / NEUTRAL, ~120–400 ms).
* Bozulmuş ve devre dışı mekanizma farklı görünür:
  * Bozulmuş: turuncu titreyen maske.
  * Devre dışı: kırık katman.
* Düşman saldırısından önce hazırlık (wind-up) ve niyet nabzı.
* Reduced Motion ve ekran sarsıntısı ayarlarına uyulur.

**Ses**

* AF ses aileleri: metal adım, pres gümlemesi, buhar, kuyruk sesleri.
* 3 müzik parçası (keşif / savaş / boss) crossfade ile.
* Ses dinleme testi NOT RUN.

## 3. Değişen modüller (seçme)

| Alan | Dosyalar |
|---|---|
| Biome ilerlemesi | `src/progression/biomeProgression.js`, `src/core/runState.js` (`validateBiomeChain`), `src/core/commands.js` (`ADVANCE_BIOME`, geçiş etkileşimi), `src/core/contentRegistry.js` (`BIOME_ORDER`, `tb`) |
| Production Queue | `src/combat/actorRules.js`, düşman AI / etki çözümleyicileri, `src/combat/smartPreview.js` (kuyruk sonuçları), `src/ui/combatHud.js` (kuyruk satırı, `intentPulse`), `src/ui/combatPresenter.js` |
| İçerik | `data/enemies/assembly_floor.json`, `data/biomes/assembly_floor*.json`, `data/biomes/future_biomes.json`, `data/events/assembly_floor.json`, `data/loot/assembly_floor_cache.json`. Yazar betikleri: `scripts/p07/author-*.mjs` |
| Event / oda | `src/rooms/roomService.js` (`EVENT_SETS`, atomik maliyet, devre dışı gerekçeleri, BP keşfi, kart yükseltme), `src/ui/roomViews.js` |
| Ödül | `src/combat/rewardAuthority.js` (`CACHE_TABLES`, `blueprintCandidates`, `availableIn`) |
| Görsel | `assets/generators/eventsAF.js`, AF atlas / dekor jeneratörleri, `assets/assetManifest.js` (v2, biome başına atlas), `src/rendering/actorStage.js` (bozulmuş maske, wind-up), `src/rendering/assetRegistry.js` (biome değişiminde dispose) |
| Ses | `src/audio/bank.js` (`composeAssembly`, `mus_assembly_*`, `amb_assembly_floor`) |
| Doğrulama | `src/core/contentValidator.js` (biome başına cache / event / BP availability; **yeni:** düşman kaynak etiketlerinin loc anahtarları) |
| Test / araç | `tests/unit/phase07.test.js` (25 test), `tests/sim/fullRunBot.js` (iki biome), `scripts/balance-p07.mjs` (bütçeli), `scripts/p07/encounter-probe.mjs`, `scripts/p07/boss-probe.mjs`, `scripts/browser-tests-p07.mjs` |

## 4. Kural uyumu (brief'in sabit kuralları)

| Kural | Durum |
|---|---|
| Phase 07 bitince dur; Phase 08'e geçme | Uyuldu. Prototype Wing kilitli metadata. |
| Gerçekleştirilmeyen testi PASS raporlama | Uyuldu. NOT RUN maddeleri her raporda ayrı. |
| Botlara debug HP / bedava ekipman / materyal / enerji verme | Uyuldu. Tüm koşular `GameController` oyuncu komutlarıyla. |
| Full-run bütçesini başka betik adlarıyla aşma | Uyuldu. Tek full-run betiği ve kalıcı defter: 9/12. Probe'lar yalnız tek savaş, ayrıca sayıldı. |
| 06.1'de kaldırılan mekanikleri geri getirme | Uyuldu. Parça hedefleme, Satchel, modüller, 7. materyal veya dönüşüm sistemi yok. |

## 5. Varsayımlar

1. **Foreman HP'si 240** (brief ~340). Ölçümle gerekçelendirildi (Balance Report §3).
2. **Biome sırası:** HUD'da 4 biome sayılır ("n / 4"). 3. ve 4. biome yalnız ad ve kilit olarak var.
3. **AF tamamlanınca "devam" yolu:** run aktif kalır, oyuncu menüye dönebilir. Phase 08 bu kaydı Prototype Wing'e taşıyacak (`ledgers.biomes.assembly_floor`).
4. **Biome kimliği önekleri:**
   * AF oda, encounter ve event kimlikleri `af_` önekiyle başlar.
   * SH kimlikleri değişmedi. Bu yüzden 06.1 kayıtları ve testleri birebir geçerli.
5. **Tarayıcı fixture'ları:** hedefli koşu 8'den (carver:adaptive_hybrid@P07-C) dışa aktarılan **gerçek** kayıtlardır. Fixture için ek koşu yapılmadı.

## 6. Bilinen sorunlar / açık maddeler

1. Clockmaker için iki biome full-run kanıtı yok (Balance Report §2c).
2. Düşük hasarlı Tailor destesi Foreman'a karşı zayıf (Balance §3).
3. Mechanism fazlası azaldı, çözülmedi (Balance §5).
4. Bot, iki SH Safe Room'unu elite'ten önce harcayınca Keeper'a düşük HP ile giriyor (Balance §2b).
5. Etiket `phase06.1-v0.6.1` uzak depoya gönderilemedi (sunucu etiket push'unu reddediyor). Etiket yerel depoda; commit `phase06.1-v0.6.1` → 06.1 son commit'i.
6. Bulunan ve düzeltilen hata: Foreman'ın "Pressure" kaynak etiketi ham loc anahtarı olarak görünüyordu (`⟦combat.pressure⟧`, tarayıcı ekran görüntüsünde fark edildi).
   * Anahtar eklendi.
   * Doğrulayıcı artık her düşman kaynağı için `combat.<id>` anahtarını zorunlu tutuyor.
   * Tarayıcı P05'e ham-anahtar kontrolü eklendi.
7. Bulunan ve düzeltilen hata (tarayıcı P06): `App` içindeki sahne adaptörü `setPartDisrupted` ve `windup` metotlarını geçirmiyordu.
   * Presenter bu metotları `?.()` ile çağırdığı için gerçek oyunda **sessizce hiçbir şey olmuyordu**: bozulmuş mekanizma görünümü ve saldırı hazırlığı çalışmıyordu. Unit testler bunu göremedi, çünkü sahneyi doğrudan çağırıyorlar.
   * Düzeltme: iki metot adaptöre eklendi.
   * Kanıt: tarayıcıda bozulan mekanizma, canlı Foreman'da her örnekte "disrupted" maskesiyle görüldü (20/20).
   * Yeni unit test: presenter'ın çağırdığı her sahne metodunun adaptörde olması zorunlu. Eski kodda bu test tam bu iki metodu yakalar.
8. Kayıt içe aktarmak, cihazın ayarlarını kayıttaki profil ayarlarıyla değiştirir (örneğin Reduced Motion). Bu Phase 07'den önce de böyleydi; değiştirilmedi.
9. 640×360'ta event penceresi seçenekleri kaydırmalı gösteriyor: ilk seçenek görünür, diğerleri aşağıda. İşlev doğru, ancak keşfedilebilirlik zayıf.
