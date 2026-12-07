# The Forgotten Workshop — Phase 07 Balance Report

build v0.7.0 · content `p07` · save schema 7 · 2026-12-07

> **Önemli:** Buradaki tüm tur sayıları **bot turlarıdır, insan süresi değildir.**
> * Run süresi hedefi: **DOĞRULANMADI** (insan playtest'i **NOT RUN**).
> * Fiziksel Android cihaz: **NOT RUN**.
> * Gerçek GPU: **NOT RUN**.
> * Ses dinleme testi: **NOT RUN**.

---

## 1. Full-run bütçesi (mutlak bütçe: 12)

Tek full-run betiği `scripts/balance-p07.mjs`'dir.

* Her koşu **başlamadan önce** `tests/output/p07_fullrun_budget.json` defterine yazılır. Çöken koşu da bütçeden düşer.
* Betik 12'yi aşacak bir planı başlatmaz (`REFUSED`).
* Her koşu `GameController` üzerinden yalnız oyuncu komutları verir:
  * Debug HP, bedava ekipman, bedava materyal veya ekstra enerji yoktur.
  * Materyal yalnız botun kendi kazancından gelir.
* Tarayıcı fixture'ları ve boss probe kayıtları **aynı koşulardan** dışa aktarıldı. Bunlar için ek koşu yapılmadı.

| # | Çalıştırma | Kod | Amaç |
|---|---|---|---|
| 1–6 | Matris | v0.7.0, Foreman ayarı **öncesi** (HP 300) | 3 zanaatkâr × (1 dengeli `adaptive_hybrid` @P07-A + 1 uzmanlık `artisan_build` @P07-B), iki biome |
| 7–9 | Hedefli | v0.7.0, Foreman ayarı **sonrası** (HP 240) | Clockmaker ve Carver'ın iki biome'u bitirip bitiremediğini görmek (@P07-C) |

* **Toplam: 9 / 12.** Brief'teki "6 + en çok 3 hedefli" sınırına uyuldu. Kalan 3 hak bilinçli olarak **kullanılmadı**.
* Defterdeki 1–9 numaralı kayıtların `result` metni bazı yenilgileri "stopped in …" diye yazıyor. Neden: betik `status === 'defeat'` bekliyordu, oysa durum `defeated`. Etiket düzeltildi (`74915a4`). Gerçek sonuçlar `p07_balance_{matrix,targeted}.json` içindedir ve aşağıdaki tablo onlardan üretildi.

**Full-run olmayan ölçümler (bütçeye sayılmaz) — toplam 10 probe:**

| Probe | Betik | Kapsam | Sayı |
|---|---|---|---|
| Encounter probe | `scripts/p07/encounter-probe.mjs` | 23 AF encounter (20 normal + 2 elite + boss) × 3 zanaatkâr × 2 seed. Başlangıç destesi, tam HP, ekipmansız (tur sayısı için **üst sınır**). | 3 (1: tümü, 2: encounter ayarı sonrası, 3: elite ayarı sonrası) |
| Foreman probe | `scripts/p07/boss-probe.mjs boss 8` | Matrisin **gerçek** AF-boss tur-1 kayıtları, savaş RNG'si 8 farklı karıştırma | 5 (taban + 3 ayar adımı + son kayıt) |
| Keeper probe | `scripts/p07/boss-probe.mjs boss 6 storage_halls` | SH boss kayıtları × 6 | 1 |
| AF elite probe | `scripts/p07/boss-probe.mjs elite 4` | AF elite kayıtları × 4 | 1 |

---

## 2. Full-run sonuçları

### 2a. Matris (koşu 1–6, Foreman HP 300)

| # | Zanaatkâr | Strateji | Seed | Sonuç | SH HP giriş→çıkış | SH elite / boss tur | SH mat. | AF HP giriş→çıkış | AF elite / boss tur | AF boss'a giriş HP | AF mat. |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Tailor | adaptive_hybrid | P07-A | AF boss'ta yenildi | 80→57/89 | 14 / 23 | 70 | 57→0/92 | 15 / 26 (yenilgi) | 70 | 36 |
| 2 | Tailor | artisan_build | P07-B | **iki biome tamam** | 80→66/86 | 11 / 22 | 62 | 66→30/89 | 12 / 30 | 78 | 56 |
| 3 | Clockmaker | adaptive_hybrid | P07-A | AF boss'ta yenildi | 75→51/79 | 6 / 18 | 67 | 51→0/83 | 11 / 19 (yenilgi) | 65 | 46 |
| 4 | Clockmaker | artisan_build | P07-B | AF boss'ta yenildi | 75→48/78 | 11 / 22 | 67 | 48→0/78 | 11 / 20 (yenilgi) | 47 | 41 |
| 5 | Carver | adaptive_hybrid | P07-A | AF boss'ta yenildi | 85→56/88 | 11 / 15 | 75 | 56→0/95 | 7 / 19 (yenilgi) | 64 | 48 |
| 6 | Carver | artisan_build | P07-B | SH `sh_l01`'de yenildi | 85→0/85 | — | 40 | — | — | — | — |

* **Matris özeti:**
  * SH: 5/6 tamamlandı.
  * SH → AF geçişi: 5/5 sorunsuz (çift Continue her seferinde reddedildi, `doubleContinueRejected: true`).
  * AF: 1/5 tamamlandı. **4 yenilginin 4'ü de Foreman'da.**
  * Foreman'a giriş HP'si 47–78 idi; savaşlar 19–30 tur sürdü. Yani yenilgiler düşük girişten değil, Foreman'ın kendisinden geldi.

### 2b. Hedefli koşular (koşu 7–9, Foreman HP 240)

| # | Zanaatkâr | Strateji | Seed | Sonuç | SH HP giriş→çıkış | SH elite / boss tur | SH mat. | AF HP giriş→çıkış | AF elite / boss tur | AF boss'a giriş HP | AF mat. |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 7 | Clockmaker | adaptive_hybrid | P07-C | SH Keeper'da yenildi | 75→0/75 | 15 / 19 (yenilgi) | 52 | — | — | — | — |
| 8 | Carver | adaptive_hybrid | P07-C | **iki biome tamam** | 85→73/92 | 7 / 24 | 68 | 73→46/92 | 11 / 20 | 77 | 64 |
| 9 | Carver | artisan_build | P07-C | SH Keeper'da yenildi | 85→0/92 | 12 / 20 (yenilgi) | 60 | — | — | — | — |

**Koşu 7 ve 9'un nedeni** (dışa aktarılan SH-boss kayıtlarından):

* İki koşuda da bot **iki Safe Room'u da elite'ten önce** kullandı.
* Ardından Toy Captain elite'i 37 / 43 HP aldı.
* Keeper'a 1 HP ve 25 HP ile girildi.
* Aynı kayıtların Keeper probe'u: 0/6 ve 0/6.
* Karşılaştırma: matris kayıtlarından Keeper probe'u **30/30** zafer (giriş 50–66 HP).

Yani bu yenilgiler botun Safe Room rota politikasından ve P07-C yerleşiminden geliyor. Keeper'ın gücü değişmedi; Phase 07'de SH dövüşlerine dokunulmadı.

### 2c. "Her zanaatkâr iki biome'u bitirebilir" kanıtı

| Zanaatkâr | Full-run ile iki biome | Ek kanıt (full-run değil) |
|---|---|---|
| Tailor | **EVET** (koşu 2, artisan_build) | Foreman probe (son ayar): artisan_build 8/8, adaptive_hybrid 0/8 (bkz. §3) |
| Carver | **EVET** (koşu 8, adaptive_hybrid) | Foreman probe: adaptive_hybrid 6/8 (matris kaydı), 8/8 (hedefli kaydı) |
| Clockmaker | **HAYIR — full-run ile GÖSTERİLEMEDİ** | SH'yi 3 koşunun 2'sinde bitirdi. Kendi gerçek AF-boss kayıtlarıyla Foreman probe'u (ayar sonrası): adaptive_hybrid 7/8, artisan_build 7/8. |

* Clockmaker'ın iki AF denemesi (koşu 3–4) Foreman **ayarından önceydi**.
* Ayardan sonra Clockmaker için yapılan tek hedefli koşu (7) SH'de bitti.
* Hedefli koşu hakkı (3) tükendiği için başka koşu yapılmadı. Bu madde **açık** bırakıldı.

---

## 3. Assembly Foreman ayarı

Brief "~340 HP (gerekçeyle ayarlanabilir)" diyordu.

**Başlangıç tanımı (HP 300):**

* `assembly_strike` 11
* `mechanical_slam` 6×2
* `heavy_press` 22 (kuyrukta, 2 tur geri sayım)
* `steam_burst` 9
* `overdrive_slam` 8×2
* `emergency_vent` 13
* `pressure_build` +8 blok
* `schedule_support` bekleme süresi 4

**Foreman probe sonuçları** (8 karıştırma × matris kayıtları; aynı tur-1 durumundan yeniden dövüş):

| Adım | Değişiklik | Carver AH | Clock AH | Clock AB | Tailor AH | Tailor AB | **Toplam** |
|---|---|---|---|---|---|---|---|
| Taban | HP 300 | 1/8 | 0/8 | 2/8 | 0/8 | 6/8 | **9/40** |
| v1 | HP 260; strike 11→9, slam 6×2→5×2, press 22→18, vent 13→10, overdrive 8×2→7×2, burst 9→8 | 5/8 | 4/8 | 6/8 | 3/8 | 8/8 | **26/40** |
| v2 | HP 240; schedule_support bekleme süresi 4→5 | 5/8 | 6/8 | 6/8 | 0/8 | 8/8 | **25/40** |
| v3 (**son**) | pressure_build bloğu 8→6 | 6/8 | 7/8 | 7/8 | 0/8 | 8/8 | **28/40** |
| Son + hedefli kayıt | + Carver AH (koşu 8'in kaydı) | | | | | | **36/48** (Carver AH@C 8/8) |

* **Son tur sayıları:** 15–23 (Tailor AH hariç). Bu, SH Keeper'ın 15–27 tur aralığıyla aynı bantta.
* **HP gerekçesi (240 < ~340):**
  * Keeper 200 HP'dir.
  * Bot desteleri SH sonrası tur başına ~9–13 hasar veriyor.
  * 300 HP'de dövüşler 19–35 tur sürdü ve probe'ların %22'si kazanıldı.
  * 340 HP aynı oranla 30–40 tura çıkardı.
  * 240 HP, Keeper'ın 1,2 katıdır ve ikinci biome boss'u için bir adım yukarıdır.
* **Tailor adaptive_hybrid kaydı (0/8):**
  * Destesi düşük hasarlı: 4× `tl_patch`, 3× `tl_snip`, 2× `cm_defend`. 28–34 turda bile Foreman 27–84 HP'de kaldı.
  * Bu bir **açık risk**: düşük hasarlı bir Tailor destesi Foreman'ı geçemeyebilir.
  * Foreman'ı bu desteye göre daha da zayıflatmadık; uzmanlık destesi zaten 8/8 kazanıyor.
* **Korumalar değişmedi:**
  * Faz 1: yalnız bozma.
  * Faz 2'den itibaren devre dışı bırakma açılır; en çok 2 mekanizma devre dışı olabilir.
  * Kurtarılan mekanizma 1 aksiyon Guarded kalır.
  * Her fazda fallback saldırısı vardır.
  * Kuyruk en çok 2 iştir.

**Diğer probe'lar:**

* **AF elite probe (ayar yok):** 24/24 zafer. Supervisor 9–12 tur, Warden 7–18 tur.
* **Keeper probe:** matris kayıtları 30/30 zafer; hedefli düşük-HP kayıtları 6/18.

---

## 4. Assembly Floor encounter ayarı (encounter probe)

* **Probe 1** (tüm encounter'lar, başlangıç destesi):
  * SH: 18/18 encounter 6/6.
  * AF'de aykırı olanlar:
    * `af_m07` 1/6
    * `af_l05` 1/6
    * Supervisor 1/6
    * Foreman 0/6
* **Değişiklikler:**
  * `af_m07` → `spring_hopper + gear_technician`. Doğrulayıcı da eski hâlini "yalnız düşman sırası farklı" diye reddetmişti.
  * `af_l05` → `pressure_doll + stitching_automaton`.
  * Line Supervisor:
    * HP 112
    * `call_the_line` bekleme süresi 5
    * `heavy_baton` 12
    * `line_command` 7
  * Press Warden: HP 134.
* **Probe 3** (son durum, başlangıç destesi, tam HP, ekipmansız):

| Encounter grubu | Zafer | Ort. tur | Ort. HP kaybı |
|---|---|---|---|
| Early (af_e01–e06) | 36/36 | 4.2–8.8 | 4.5–22.5 |
| Mid (af_m01–m08) | 48/48 | 5.8–13.2 | 6.5–39.5 |
| Late (af_l01–l06) | 33/36 | 8.5–14.5 | 18.5–65.5 |
| Supervisor | 4/6 | 16.5 | 67.3 |
| Warden | 6/6 | 16.8 | 28.8 |
| Foreman (HP 300, başlangıç destesi) | 0/6 | 20.5 | — |

Late grubu ve elite'ler başlangıç destesiyle zorludur. Bu bilinçli: gerçek koşularda AF'ye SH sonrası güçle girilir.

---

## 5. Ekonomi (A maddesi: Cloth kıt / Mechanism fazla)

**Değişiklikler** (yeni dönüşüm sistemi ve 7. materyal yok):

* SH elite ödülü: `mechanism 1, metal 2, cloth 1`.
* SH boss ödülü: `mechanism 2, cloth 2, wood 2, ornament 2`.
* SH cache ağırlıkları: Cloth 3→4, Stuffing 3→2 (toplam 14).
* AF cache ağırlıkları: cloth 4, stuffing 2, wood 2, metal 3, mechanism 1, ornament 2.
* AF event'leri Cloth kaynağı ve Mechanism harcaması sunar:
  * `parts_exchange`: Mechanism 2 → Cloth 3.
  * `inspection_bench`: Mechanism 2 → kart yükseltme.

**SH bitişinde kalan materyal:**

| Ölçüm | Phase 06.1 (rapor §8) | Phase 07 (6 tamamlanan SH) |
|---|---|---|
| Kalan Cloth | "çoğunlukla 0" | 2–9 (hiçbir koşuda 0 değil) |
| Kalan Mechanism | 3–20, ort. ~10 | 4–14, ort. ~8 |

* **AF bitişi / yenilgisi:**
  * Cloth 0–4.
  * Mechanism 3–23.
  * Mechanism hâlâ birikebiliyor, özellikle uzun AF koşularında.
* **Kazanılan materyal:**
  * SH 52–75.
  * AF 36–64. Tam AF: 56 ve 64; yenilen koşular 36–48, çünkü erken bittiler.
* **Sonuç:** Cloth darboğazı açıldı. Mechanism fazlası azaldı ama tamamen çözülmedi (açık madde).

---

## 6. Mekanizma, Production Queue ve event kullanımı (AF, bot)

| Koşu | AF bozma | AF devre dışı | AF salvage | Foreman (bozma, devre dışı, salvage) |
|---|---|---|---|---|
| 1 Tailor AH | 13 | 0 | 9 | 8, 0, 4 |
| 2 Tailor AB | 11 | 0 | 13 | 6, 0, 4 |
| 3 Clock AH | 12 | 0 | 10 | 5, 0, 4 |
| 4 Clock AB | 24 | 2 | 12 | 13, 1, 4 |
| 5 Carver AH | 11 | 0 | 13 | 4, 0, 4 |
| 8 Carver AH | 12 | 0 | 17 | 5, 0, 4 |

* Botlar Foreman'da büyük ölçüde **bozma** kullanıyor; devre dışı bırakma nadir (1 kez).
* Bu, Foreman korumasının (Faz 1'de devre dışı yok, en çok 2) beklenen sonucudur.
* İnsan oyuncunun davranışı ölçülmedi.
* **Seçilen AF event seçenekleri:**
  * wrench ×3, clear ×2, springs_for_cloth ×4, brass ×2, tools ×2, warm ×1, copy_schedule ×1, leave ×1.
  * 8 event'in 7'si en az bir koşuda görüldü. `mannequin_line` bot koşularında görülmedi (unit testte kapsandı).

---

## 7. Açık maddeler

1. **Clockmaker iki biome:** full-run ile gösterilemedi (bkz. §2c). Probe kanıtı var; full-run kanıtı yok.
2. **Düşük hasarlı Tailor destesi** ayar sonrası Foreman'ı 0/8 geçti (§3).
3. **SH Safe Room rota politikası** (bot): elite'ten önce iki Safe Room'u da kullanınca Keeper'a düşük HP ile giriliyor. Oyun kuralı değil, bot davranışı; ancak insan oyuncu için de bir tuzak olabilir.
4. **Mechanism fazlası** azaldı, çözülmedi (§5).
5. **Ayar sonrası matris yeniden koşulmadı:** 6 matris çiftinin 5'i Foreman ayarından önceki koddadır. Ayar sonrası kanıt = 3 hedefli koşu + 10 probe.
