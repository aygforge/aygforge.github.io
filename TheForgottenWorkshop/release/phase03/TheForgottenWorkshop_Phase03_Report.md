# The Forgotten Workshop — Phase 03 Development Report

**Phase 03 — Salvage, Inventory & Combat UX Upgrade** · build v0.3.0 · content p03.1 · 2026-12-01
**Durum / Status:** COMPLETE — all automated gates green

## 1. Özet

v0.2.0 üzerine sıfırdan yazmadan inşa edildi. Phase 01–02 sistemlerinin tamamı korunuyor: 3D koridor motoru,
kalıcı dünya, seed üretimi, koridordan savaşa fiziksel geçiş, GameController hattı, tek EffectResolver, CardDef/Instance
ayrımı, İplik, Dikiş Bebeği, intent'ler, tekli/ikili/üçlü encounter'lar, A/B kayıt, dışa/içe aktarma, TR/EN, Web Audio,
offline standalone, debug/QA profilleri. 20 eski kart, 3 düşman ve 7 encounter aynen duruyor.

Bu phase dört paket ekledi: **(A)** dinamik deste/el, **(B)** kavisli okla sürükle-hedefle kontrolü, **(C)** düşman
parçaları ve söküm, **(D)** kaliteli materyaller, atomik Çanta ve Material Cache odaları. Standalone dosya 897 KiB.

Test özeti: unit/integration 104/104 passed (exit 0) · tarayıcı 56/56 scenarios, 326/326 checks · generator 120 seeds, 0 failed.

## 2. A — Dinamik deste ve el

| Kural | Uygulama |
|---|---|
| Temel | 10 kartlık başlangıç destesi (Kırpma×3, Söküm İğnesi, Yama×4, Teyel Dikişi, Dikiş Bebeği), 5 çekiş, el sınırı 10, 3 enerji, deterministik karıştırma, benzersiz UID'ler |
| El doldurma yok | Kart oynanınca el 5'e tamamlanmaz; sabit slot yok. Çekiş sadece tur başında ve kart efektleriyle |
| Desteler | Çekme boşalınca ıskarta karıştırılır; tüketilenler asla geri karışmaz; bölgeler birbirini dışlar (testli) |
| Yeni anahtar kelimeler | Draw X, Discard X (rastgele, kart RNG akışı), Exhaust, Ethereal, Retain, Innate, Temporary, sonraki tur Çekiş/Enerji modifikatörü, Maliyet modifikatörü, Unplayable, Status, Curse |
| Öncelikler | Innate → açılış elinde (deste sırasıyla en üste; gerekirse 5'ten fazla çekilir). Ethereal + Retain → Ethereal kazanır. Retain kart elde kalır ve normal 5 çekiş yine yapılır. Taşma asla kaybolmaz |
| Yeni kartlar | Söküm İğnesi (başlangıç), Terzi Tebeşiri, Sökmek, Dikkatli Kesim, İki Kere Ölç, Yedek Masura, Kesim Masası, Sabırlı Baskı, Hızlı Onarım, Fazla Mesai, Hurda Kutusu + Hurda Yaması (geçici token) |
| El sunumu | Yelpaze, yeniden ortalama, oynanan kartın boşluğu kapanır, seçili kart yükselip büyür, çekilen kart Çekme destesi butonundan uçar, atılan kart Iskartaya, tüketilen kart mor çözülme ile Tüketilene uçar, Retain etiketi, sonraki tur modifikatörü rozeti, maliyeti düşen kartın yeşil maliyet dairesi |

## 3. B — Kavisli okla sürükle-hedefle (ana kontrol)

* **Durum makinesi** (`src/ui/cardGesture.js`, DOM'suz, unit testli): Idle → CardPressed → CardDragging → Targeting →
  ValidTarget / InvalidTarget → CommitPending → Idle; Cancelled. Her sürüklemede en fazla bir commit; ikinci parmak yok sayılır.
* **Ok:** karttan parmağa SVG kübik bezier, ok başı, geçerli hedefte merkeze yapışma; geçerli (altın, düz), geçersiz
  (kırmızı kesikli + ✕ ve sebep), nötr (akan kesikli) stiller. Reduced motion'da akış animasyonu kapalı.
* **İptal:** pointercancel, yeniden boyutlandırma, yön değişimi, duraklatma/modal, uygulama arka plana — hiçbiri commit etmez.
  Sürükleme durumu kayda yazılmaz; sürükleme sırasında yeniden yükleme Idle'a döner, oyun durumu birebir aynıdır.
* **Hedef sınıfları:** gövde, parça, gövde-veya-parça, kendisi, tüm düşmanlar, rastgele, hedefsiz. Kendi/hedefsiz kartlar
  kesikli **oyun bölgesine** bırakılır. Yalnız-gövde ve yalnız-parça kuralları ayrı sebeplerle reddedilir.
* **Vuruş testi (deterministik):** parça listesi çipleri > parça bölgeleri (en küçük alan, sonra parça sırası) > gövde > oyun
  bölgesi. Parça bölgeleri sprite'ın 3D köşelerinden ekrana projekte edilir ve en az 48 px'e büyütülür. Parça kartında gövde
  üzerinde beklerken 48 px'lik erişilebilir **parça listesi** açılır (diğer düşmanlarla çakışmayan tarafa yerleşir).
* **Önizleme:** gövde hasarı, Blok kaybı, parça dayanıklılığı, söküm ilerlemesi, zayıflık/açıkta bonusu, kırılır/sökülür/öldürür
  etiketleri. Kart gerçek `playCard` ile çalışma durumunun derin kopyasında oynanıp fark alınır → aynı kurallar, gerçek RNG ve
  durum dokunulmaz (unit testte 4 encounter'daki tüm kart/hedef çiftleri için önizleme = çözüm).
* **Dokun-hedefle** alternatifi aynı doğrulayıcıyı kullanır (karta dokun → düşmana veya parçaya dokun).

## 4. C — Parçalar ve söküm

| Düşman | Parçalar (dayanıklılık / söküm / zayıflık) | Kırık / sökülmüş etkisi |
|---|---|---|
| Yamalı Tavşan | Yamalı Kol 9/8 Kesme · Doldurulmuş Göbek Yaması 12/10 Kesme · Düğme Göz 5/7 Darbe | Zıplama vuruşu −1 / devre dışı · Kabarma bloğu −3 / devre dışı · saldırılar −1 / −2 |
| Tahta Nöbetçi | Tahta Kalkan 14/12 Darbe · Kalem Mızrak 10/9 Kesme · Menteşe 6/8 Mekanik | Siper bloğu −5 / Siper kapalı + Kıymık kalkar · Mızrak −4 / kapalı · Takırtı Yıpratma −1 / kapalı |
| Teneke Fare | Yaylı Kuyruk 6/6 Kesme · Kurma Anahtarı 7/7 Mekanik · Teneke Kabuk 10/10 Darbe | Koşturma −1 vuruş / kapalı · saldırılar −1 / −1 + Cıyaklama kapalı · Cıyaklama bloğu −2 / gövde ×1.5 hasar alır |

* Durumlar active / broken / removed + exposed / loose / secured; gövde Canı ile parça dayanıklılığı ayrı.
* Opcode'lar: gövdeye hasar, parçaya hasar, söküm, açığa çıkar, gevşet, sabitle (Nöbetçi'nin Siper'i kalkanını sabitler),
  parça onar, koşullu. Geçişler exact-once; sökülen parça hedeflenemez; loot son durumdan bir kez hesaplanır.
* Parça durumuna göre intent HUD'u anında yenilenir; devre dışı kalan hamle hemen geçerli bir hamleyle değiştirilir.
* **Görsel:** her düşman taban + parça katmanlarından oluşan 3D billboard. Kırılınca hasarlı katman, sökülünce katman gerçekten
  kaybolur; sallanma, kıvılcım/kırıntı, banner, ses ve plaka üzerinde parça durum pipleri.

## 5. D — Materyaller, ganimet ve Çanta

* 6 tür × 3 kalite = 18 varyant (Kumaş, Dolgu, Ahşap, Metal, Mekanizma, Süs; Damaged/Intact/Pristine), yığın 20, özgün ikonlar;
  kalite harf rozeti + çerçeve deseniyle de gösterilir (yalnız renk değil).
* Kaynağa göre loot: gövde öldürme (tablo), kırık parça (Damaged), sökülmüş parça (Intact), Pristine yalnız Açıkta iken sökülen ve
  hiç kırılmamış parçada. Yenilgide loot yok; zafer ganimeti ledger ile bir kez işlenir.
* Zafer akışı: **Savaş Ganimeti** ekranı (Hepsini al / Sonraya bırak) → kart seçimi/Geç → karo tamam → aynı koridor.
  Çanta doluysa "Hepsini al" kilitlenir, eksik slot sayısı yazılır; ganimet bekleyen loot olur ve Çanta'dan alınabilir.
* InventoryService: CanAddBundle, AddBundleAtomic, RemoveBundleAtomic, StackMerge, Inspection, ConfirmedDiscard,
  PendingRewardClaim. Kısmi ekleme yok, sessiz atma yok, depo yok.
* Çanta UI: 8 slot, ikon, adet, kalite, slot sayacı, açıklama, tür/kalite filtreleri, onaylı atma, bekleyen loot, deste sekmesi;
  savaşta salt okunur; modal arkasına dokunma geçmez.
* Material Cache: GDD ağırlıkları 3/3/3/3/1/1, Intact kalite, seed + oda ile ilk açılışta bağlanır ve asla yeniden zarlanmaz;
  Çanta doluysa sandık bekler, ancak başarılı alımdan sonra tükenir. Keşif HUD'unda **Aç** etiketi.

## 6. Kayıt ve ses

* Şema 3, 1→2→3 migrasyonları (gerçek Phase 01/02 kayıt fikstürleriyle testli). Aktif Phase 02 savaşı: parçalar tam dayanıklılıkla
  eklenir, `nextTurn` ve kart RNG akışı türetilir; bekleyen Phase 02 kart ödülü korunur (materyal kaydı "yok"). Sürükleme durumu asla kaydedilmez.
* Yeni SFX aileleri: hedefleme başla/geçerli/geçersiz/iptal, Retain, Exhaust, mekanik vuruş, parça hasar/kırık/söküm, materyal alma,
  kalite ortaya çıkma, Çanta dolu/atma, sandık açma (hepsi prosedürel Web Audio).

## 7. Telefonla hızlı test

1. `TheForgottenWorkshop_Phase03_Standalone.html` dosyasını Chrome'da aç, yan çevir, **Yeni Keşif** → seed `P02-75`.
2. İleri yürü ve Tahta Nöbetçi'nin odasına gir. **Kırpma**'yı sürükle: ok parmağını takip eder; Nöbetçi'nin mızrağına götür → ipucu
   "Dur −7 · zayıf ×1.25" gösterir. Bırak. Gövdenin boş bir yerine bırakırsan gövdeye vurur.
3. **Söküm İğnesi**'ni menteşeye sürükle (söküm ilerlemesi). Gövdeye bırakmayı dene → kırmızı ok, sebep, iptal.
4. **Yama**'yı yukarı, kesikli oyun bölgesine sürükle. Bir kartı boşluğa bırak → iptal.
5. Kazanınca **Savaş Ganimeti** → Hepsini al → kart seç. Sağdaki **Çanta**: slotlar, filtreler, inceleme, atma.
6. Seed `P02-2`: girişten 4 adımda Material Cache odası → **Aç** → Al.

## 8. Denge

Üç otomatik strateji (Gövde Saldırısı, Parça Kırma, Söküm) × iki deste (başlangıç, başlangıç + salvage kiti) × 7 encounter × 40 seed —
tablo QA raporunda. Gövde Saldırısı geçerli kalır (erken/orta %90+), salvage stratejileri daha fazla materyal ve daha iyi kalite
getirir ama daha uzun sürer ve daha fazla can kaybettirir. İnsan oyun testi yapılmadı.

## 9. Performans

85.69 ms avg / 42 draw calls / 7620 triangles (SwiftShader software GL, not a phone). Fiziksel Android ölçümü: **NOT RUN**.

## 10. Bilinen sınırlar

- Fiziksel cihaz ve gerçek ses dinleme testi NOT RUN.
- El boyutu yerleşim testleri (1/4/5/7/10 kart) yalnızca `?qa=1` ile erişilebilen bir QA fikstürü kullanır (kartları desteler arasında
  dağıtır, deste yetmezse QA Kırpma kopyaları ekler). Gerçek oyunda 10 kartlık el yalnız kart efektleriyle oluşur.
- Crafting, araştırma, envanter yükseltmeleri, dönüştürme, Saatçi/Oymacı, kalan 5 normal düşman, 16 encounter'ın tamamı, Toy Captain,
  Keeper, güvenli/olay odası içerikleri ve diğer biyomlar kapsam dışı (Phase 04+).

## 11. Sonraki phase

**PHASE 04 — Storage Halls Complete:** kalan normal düşmanlar ve encounter şablonları, Toy Captain elite, Grand Toy Keeper boss,
güvenli/olay odaları, Storage Halls dekorunun 25'e tamamlanması. Hazır kancalar: PartDef/loot şeması, envanter servisi, bekleyen
loot ve sandık ledger desenleri, CardGesture hedef sınıfları.
