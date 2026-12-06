# The Forgotten Workshop — Phase 06 Development Report

**Phase 06 — Three Artisans & Complete First Playable Edition** · build v0.6.0 · content p06.1 · 2026-12-06
**Durum / Status:** COMPLETE — all automated gates green

## 1. Özet

Phase 06, v0.5.0 modüler kodunun üzerine kuruldu; proje sıfırdan yazılmadı. Phase 01–05'ten gelen her şey korunuyor:
- 3D koridor ve seed üretimi; generator değişmedi.
- Tek bir GameController, EffectResolver, RewardAuthority ve RNG ağacı.
- Gövde HP'si ile parça dayanıklılığı ayrı; HP eşiğiyle parça kırılması yok. Quick Kill ve Tactical Salvage ikisi de geçerli.
- Slay the Spire tarzı el ve eğri hedefleme oku; gerçek Three.js.
- Storage Halls'un 16 encounter'ı, Toy Captain ve iki fazlı Grand Toy Keeper. Boss sadeleştirilmedi, düşman HP'leri toplu artırılmadı.
- Workshop ekonomisi.

Yeni olanlar:
- Üç oynanabilir zanaatkâr: **Terzi (Tailor), Saatçi (Clockmaker), Oymacı (Carver)**.
- Hepsi tek bir genel karakter mimarisi üzerinde çalışıyor; karaktere özel bir resolver yok.
- 210 benzersiz kart.
- 60 Blueprint ve 30 modül.
- Karakter seçimi ve karaktere göre HUD.

Standalone dosya 1391 KiB.

Test özeti: unit/integration 209/209 passed (exit 0) · tarayıcı 91/91 scenarios, 857/857 checks · generator 120 seeds, 0 failed.

## 2. Çalışma paketleri

| Paket | Kapsam | Durum |
|---|---|---|
| A — Stabilizasyon | Önizleme ile işleme aynı düşman UID'sini ve PartInstance id'sini kullanıyor (6 kart/hedef durumu birebir karşılaştırıldı). Parça listesi hedeflenen gövdeyi kapatmıyor; 360 px yükseklikte sıkışık moda geçip ele de inmiyor. SmartPreview gerçek resolver'ı bir kopya üzerinde çalıştırıyor: durum, RNG, kart ve ödül değişmiyor. Nötr vuruş, çoklu vuruş, bölgesel tepki ve söküm doğrulandı. | Tamam |
| B — Genel CharacterDef | Enerji 3 / çekiş 5 / el 10 / 10 kartlık başlangıç destesi. Kaynak tanımı: başlangıç, max, tur başı, taşma, sıfırlama. Başlangıç Blueprint'leri, build aileleri, güçlü yanlar ve art id'leri. Durum RunState/CombatState'te. | Tamam |
| C — Terzi | 50 kart: Thread, Stitch Doll yardımcı, hızlı kesik, savunma dikişi | Oynanabilir |
| D — Saatçi | 50 kart, 15 Blueprint. Wind-Up, Program Queue, Ana Mekanizma (sıkışma/onarım), Stuck Gear, Mechanical hasar | Oynanabilir |
| E — Oymacı | 50 kart, 15 Blueprint. Sharpness (yalnız Keen), Carve Mark (PartInstance üstünde), Precision Salvage | Oynanabilir |
| F — Kartlar | 210 benzersiz kart: 50/50/50 + 20 ortak + 30 crafted + 10 durum/lanet/özel. Ulaşılabilirlik denetimi var. Ödül havuzu filtreli: 3 seçenek + Atla. | Tamam |
| G — Workshop | 60 Blueprint/Recipe/Ürün, 30 modül, 30 Bound Card. Başka zanaatkârın keşfi asla sunulmuyor. Filtreler: Tümü / Benim / Ortak. | Tamam |
| H — Arayüz | Karakter seçimi, karaktere göre HUD, eller, portreler, kaynak ikonları | Tamam; 3 viewport'ta test edildi |
| I — Denge | 18 koşuluk matris + 6 hedefli koşu (+3 duman koşusu, açıkça belirtildi) | Tamam; riskler raporlandı (§9) |
| Kayıt | Schema 6, göç 5→6. Eski kayıtlar Terzi olarak kalıyor; hiçbir şey bedava verilmiyor. | Tamam |

## 3. Değişen ve yeni modüller (neden)

- **Yeni:**
  - `data/characters/clockmaker.json`, `data/characters/carver.json`: karakter tanımları veri olarak.
  - `data/cards/clockmaker.json`, `data/cards/carver.json`: her biri 50 kart.
  - `src/characters/characterRules.js`: genel kaynak, Program Queue, Mekanizma ve Carve Mark kuralları. Tek bir yerde, karakter ID'sine göre dallanmadan.
  - `assets/generators/charactersArt.js`: portre, seçim görseli, el seti ve kaynak ikonu.
  - `scripts/balance-p06.mjs`: 18+6 koşuluk denge matrisi.
  - `tests/unit/phase06.test.js`.
- **Değişen:**
  - `effectResolver.js` / `combatService.js`: yeni opcode'lar (gainRes, spendRes, program, triggerProgram, advanceProgram, cancelProgram, repairMechanism, jamMechanism, markPart, clearMarks). Keen ve Mechanical hasar merkezî hasar pipeline'ında; paralel bir resolver yok.
  - `statusRules.js`, `data/combat/statuses.json`: Carve Mark parça kapsamlı bir durum. Rhythm, Flywheel, Whetstone, Momentum, Steady Hand eklendi.
  - `cardRegistry.js`, `cardText.js`: sahiplik denetimi, `resCost`; kart metni etki parametrelerinden ve her dilde türetiliyor.
  - `rewardAuthority.js`: ödül havuzu karakterin kendi kartları + ortak kartlarla sınırlı.
  - `contentValidator.js`: 210 kart hesabı, ulaşılabilirlik, dil başına metin denetimi, karakter tanımı ve Workshop sahipliği denetimleri.
  - `preview.js` / `smartPreview.js`: kaynak, program, mekanizma ve işaret değişimleri önizlemede de görünüyor.
  - `combatHud.js` / `combatPresenter.js` / `cardView.js`: karaktere göre kaynak (etiket + değer + pip), Mekanizma, Program Queue çipleri, parça işaretleri ve sıkışık parça listesi.
  - `screens.js` / `app.js` / `profile.js`: karakter seçimi profilde hatırlanıyor ve koşu boyunca sabit.
  - `hands.js` / `assetRegistry.js` / `renderBridge.js`: karaktere göre birinci şahıs eller.
  - `workshopView.js` / `workshopData.js` / `equipmentRules.js`: filtreler, karakter etiketi, `wrong_character` reddi.
  - `save/migrations.js`, `runState.js`: schema 6.
  - `audio/bank.js`: 9 yeni ses ipucu.
  - `assets/assetManifest.js`: manifest 226 → 450 kayıt.
  - Botlar (`tests/sim/*`): karakter parametresi, artisan_build stratejisi ve mekanik sayaçları.

## 4. Sayılar

| Öğe | Phase 06 |
|---|---|
| Oynanabilir karakter | 3 (Terzi 80 HP, Saatçi 75 HP, Oymacı 85 HP) |
| Benzersiz kart | 210 = 50 Terzi + 50 Saatçi + 50 Oymacı + 20 ortak + 30 crafted + 10 durum/lanet/özel (Scrap Patch token'ı sayılmadı) |
| Ödüle uygun kart | 153 (75 common / 58 uncommon / 20 rare); karakter başına 64–65 (kendi + ortak) |
| Yükseltme varyantı | 200 (tokenlar ve yükseltmeler 210'a dahil değil) |
| Blueprint / Recipe / Ürün | 60 / 60 / 60 (zanaatkâr başına 15 + 15 ortak) |
| Modül | 30 |
| Bound Card | 30 (her biri kendi zanaatkârının ürününe bağlı) |
| Materyal | 18 (6 tür × Damaged/Intact/Pristine); yeni para birimi yok |
| Çanta | 8 → 12 → 16 → 20 → 24 |
| Asset manifest | 450 kayıt; Phase 05'teki 226'nın üzerine eklendi (kart sanatı 211, Workshop ikonu 90, portre 3, seçim görseli 3, el seti 4, kaynak ikonu 3); hepsi prosedürel yer tutucu |

Kart hesabı `validate:content` çıktısında (QA raporu §2). `unreachable: []`: her kartın bir kaynağı var (başlangıç destesi, ödül havuzu, Bound Card ya da durum/lanet üreten bir etki/olay).

## 5. Zanaatkârlar

**Terzi — Thread (max 5).**
- Stitch Doll yardımcı hasarı paylaşır, tur sonunda keser ve komut alır.
- Build aileleri: hızlı kesik, yardımcı, savunma dikişi.

**Saatçi — Wind-Up (0'dan başlar, max 6).**
- Wind-Up bir Enerji kopyası değil. Turlar arasında kalır ve kart verisindeki `gainRes` / `resCost` ile kazanılıp harcanır.
- Kurma max'ı aşarsa Ana Mekanizma **sıkışır**: desteye Stuck Gear girer ve mekanizmaya bağlı bonuslar durur. Onarım kartla ya da Stuck Gear oynanarak yapılır.
- **Program Queue:** her kayıtta kararlı id, kaynak kart, hedef, gecikme, tetik (tur başı/sonu), sıra ve payload tutulur.
  - Kayıt iptal edilebilir (iade ile) ya da erken tetiklenebilir.
  - Hedef ölürse kartın fallback'i (ör. öndeki düşman) kullanılır; hedef yoksa kayıt "fizzle" olur ve iade alır.
  - Yeniden yüklemeden sonra kayıt bir kez ve yalnız bir kez çalışır. Bu, unit testte ve tarayıcıda sayfa yenilenerek doğrulandı.
- Mechanical hasar, Mechanical zayıflığı olan parçalara ×1.25 vurur.
- Build aileleri: Wind-Up patlaması, Program Queue, mekanik kontrol.

**Oymacı — Sharpness (1'den başlar, max 5).**
- Sharpness yalnız **Keen** etkilere eklenir ve her Keen oyunda 1 körelir. Keen olmayan kart ne yararlanır ne köreltir.
- **Carve Mark**, PartInstance üzerinde merkezî bir durumdur (max 3). İşaret başına +2 parça hasarı ve +1 söküm verir. Parça sökülünce kaybolur, düşman gövdesine asla geçmez.
- **Precision Salvage** kurallarını korur: Pristine yalnızca parça Exposed iken sökülür ve hiç kırılmamışsa gelir. İşaret tek başına Pristine vermez.
- Build aileleri: ağır darbe, parça kırma, hassas salvage.

## 6. Arayüz

- **Karakter seçimi:**
  - Portre, hikâye, HP, kaynak (ikon + ad + max), oyun stili, kaynak açıklaması, build aileleri, güçlü yanlar, başlangıç destesi ve başlangıç Blueprint'leri gösterilir.
  - Seçim profilde hatırlanır ve koşu boyunca değişmez; değiştirmek için yeni sefer gerekir.
  - Seed normal arayüzde hâlâ gizli.
- **Savaş HUD'ı:**
  - Kaynak etiket + sayı + pip ile gösterilir; Wind-Up yuvarlak, Sharpness üçgen pip kullanır. Bilgi yalnız renge bağlı değil.
  - Saatçi için Mekanizma durumu metinle, Program Queue ise gecikme sayılı çiplerle gösterilir.
  - Oymacı için parça pip'lerinde "✕n" işaret sayısı görünür.
  - HUD; eli, niyetleri, ok başlangıcını ve Tur Sonu düğmesini kapatmaz. Bu, 640×360, 844×390 ve 880×360'ta tarayıcıda ölçüldü.
- **Önizleme:** kaynak değişimi, kurulacak program, mekanizma sıkışması ve işaret sayısı da gösterilir.
- **Workshop:** Tümü / Benim / Ortak filtreleri ve ürün detayında zanaatkâr etiketi var. Başka zanaatkârın tasarımı listede hiç görünmez; komutla denenirse `wrong_character` ile reddedilir.

## 7. Kayıt göçü (schema 5 → 6)

**Politika: karakter korunur, hiçbir şey bedava verilmez.**
- Phase 01–05 kayıtlarının hepsi Terzi koşusudur ve Terzi olarak kalır. Başka bir zanaatkâra dönüştürülmez.
- Savaştaki duruma yalnız nötr alanlar eklenir: kaynak `thread` (mevcut Thread değeri korunur), boş Program Queue, mekanizma yok, sıfır sayaç, işaretsiz parçalar.
- Kart, materyal, ekipman ya da Blueprint eklenmez.
- Profil son seçilen karakteri hatırlar.
- Gerçek Phase 04 boss-ortası export'u tarayıcıda içe aktarıldı:
  - Terzi olarak kaldı ve deste boyutu değişmedi.
  - Materyal ve ekipman eklenmedi.
  - Boss savaşı sürdü ve sonraki kayıt schema 6 oldu.

## 8. Asset ve ses

- Prosedürel sanat:
  - Zanaatkâr portreleri ve seçim görselleri.
  - Karaktere göre birinci şahıs eller: Saatçi'de anahtar/somun anahtarı, Oymacı'da keski/tokmak.
  - Kaynak ikonları, 30 ürün ikonu, 14 amblem ve her yeni kartın illüstrasyonu.
- Görseller kararlı asset id'leriyle manifestte; Phase 12'de nihai sanatla değiştirilecek.
- 9 yeni ses ipucu: wind_tick, mech_jam, mech_repair, program_set, program_fire, program_fizzle, mark_carve, sharpen, dull.

## 9. Denge (I)

Botlar yalnız GameController komutlarını kullandı. Debug HP, bedava materyal, sınırsız enerji ya da sahte ekipman yok.

**Koşu hesabı:**
- 3 duman koşusu.
- **18 matris koşusu.** Oymacı ayarından önce koşuldu; mekanik sayaçları kaydedilemedi, sonuçlar etkilenmedi.
- **6 hedefli koşu.** Son build'de.

Bu, 18+6 bütçesini duman koşuları kadar (3) aşıyor; açıkça belirtildi. Ablasyon taraması yapılmadı.

| Zanaatkâr | Matris tamamlama (18, ayar öncesi) | Elite zaferi | Boss zaferi / ulaşma | Hedefli koşular (son build) |
|---|---|---|---|---|
| Terzi | 6/6 | 6/6 | 6/6 | — |
| Saatçi | 4/6 | 4/4 | 4/4 | 0/1 |
| Oymacı | 1/6 | 1/5 | 1/1 | 2/5 |

**Yorum:**
- **Terzi** referans: matriste 6/6.
- **Saatçi** 4/6 tamamladı.
  - İki yenilgi de aynı seed'de, geç karşılaşma sh_l03'te ve yıpranmayla geldi.
  - Tam HP'den sh_l03'ü 4/4 kazanıyor (encounter teşhisi).
  - Hedefli Program-build koşusu da orada kaybetti.
  - Bilinen risk olarak bırakıldı.
- **Oymacı** en zayıfıydı (1/6, dört yenilgi Toy Captain'da).
  - Yalnız veri tarafında iki başlangıç kartı ayarlandı:
    - `cv_mallet_tap` 6 → 7.
    - `cv_precise_cut` artık gövdeye de vurabiliyor, 7 → 8.
  - Aynı seed'lerde 2/5 tamamladı. Precision dismantle ile 1 Pristine elde etti.
  - Hâlâ en zayıf zanaatkâr.
- **Convert ve Expansion:**
  - İkisi de çalışıyor ve işe yarıyor (unit test).
  - Botlar bu koşularda ikisini de hiç seçmedi; raporlandı.
  - Pristine iki yoldan da ulaşılabilir: precision dismantle (bot koşusunda ve unit testte) ve dönüştürme (unit testte).
- **Workshop'a geri dönüş:**
  - Kontrolsüz geri dönüş yok.
  - Terzi kısa sapmalarla 8–12 kez uğruyor.
  - Erken ölen Saatçi/Oymacı koşuları Workshop'a hiç uğramadan bitti.
  - Ayrıntılar Balance Report §7'de.
- **Dokunulmayanlar:** düşman HP'leri, Toy Captain, iki fazlı Keeper, Safe Room %20 ve ödüller.

Performans: 51.8 ms avg / 39 draw calls / 7788 triangles (SwiftShader software GL, not a phone).

## 10. Telefonla hızlı test (Android Chrome, yatay)

1. `TheForgottenWorkshop_Phase06_Standalone.html` dosyasını telefona kopyalayıp Chrome'da açın. Dosya çevrimdışı çalışır.
2. **Yeni Sefer** penceresi:
   - Üç zanaatkârı sırayla seçin. Her birinde portre, HP, kaynak, hikâye, oyun stili, build'ler, güçlü yanlar, başlangıç destesi ve Blueprint'ler değişmeli.
   - Seed alanı görünmemeli.
   - Saatçi'yi seçip başlayın. Ekrandaki eller anahtarlı/somun anahtarlı olmalı.
3. İlk savaşta sol üstte **Wind-Up 0/6** ve 6 pip, yanında **Mekanizma: çalışıyor** görünmeli.
4. **Set Timer** kartını bir düşmana sürükleyip bekleyin:
   - Önizlemede ⏱ satırı çıkmalı.
   - Bırakınca HUD'da gecikmesi 1 olan bir program çipi belirmeli; o an hasar olmamalı.
   - Tur Sonu'na basın. Program bir sonraki tur başında bir kez çalışmalı.
5. Wind-Up kartlarıyla kurmayı 6'nın üstüne çıkarın:
   - Mekanizma **sıkıştı** olarak görünmeli ve desteye Stuck Gear girmeli.
   - Stuck Gear'ı oynayarak ya da onarım kartıyla düzeltin.
6. Duraklat → Ana Menü, sonra **Devam**: aynı savaş, aynı kuyruk ve aynı karakter gelmeli.
7. Yeni bir seferde Oymacı'yı seçin:
   - **Mark the Grain**'i bir parçaya sürükleyin. Önizlemede "✕ Marks" satırı, parça pip'inde ✕ sayısı görünmeli.
   - Keen bir kart (Precise Cut / Chisel Pry) oynayınca Sharpness 1 azalmalı.
8. Workshop'ta Craft sekmesinde **Benim / Ortak** filtrelerini deneyin. Başka zanaatkârın ürünü hiç görünmemeli.
9. Phase 05'ten kalma bir kaydı İçe Aktar ile yükleyin. Terzi olarak gelmeli; deste ve materyaller değişmemeli.

Fiziksel cihaz testi bu ortamda **NOT RUN**.

## 11. Bilinen sınırlar

Tam liste QA raporu §11'de. Öne çıkanlar:
- **NOT RUN:** fiziksel Android, gerçek ses dinleme ve insan playtest'i.
- **Denge riskleri:** Oymacı en zayıf, Saatçi geç karşılaşmalarda yıpranıyor (§9). Matris ayardan önce koşuldu.
- **Bot davranışı:** Expansion ve dönüştürmeyle Pristine bot koşularında 0 kez seçildi; ikisi de unit testlerle kanıtlandı.
- **Nihai sanat:** Phase 12'de gelecek.
- **Storage Halls Complete** oyunun sonu değil; Assembly Floor kayıtlı ama kilitli.

## 12. Sonraki phase

Phase 07'ye kendiliğinden geçilmedi. Yeni spesifikasyon bekleniyor.
