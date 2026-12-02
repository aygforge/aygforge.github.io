# The Forgotten Workshop — Phase 04 Development Report

**Phase 04 — Storage Halls Complete & Balance Stabilization** · build v0.4.0 · content p04.1 · 2026-12-02
**Durum / Status:** COMPLETE — all automated gates green

## 1. Özet

v0.3.0 üzerine, sıfırdan yazmadan inşa edildi. Phase 01–03 sistemlerinin tamamı korunuyor (3D koridor motoru, seed üretimi,
koridordan savaşa geçiş, GameController hattı, tek EffectResolver, tek RewardAuthority, tek RNG ağacı, kart/parça/söküm,
kavisli ok, materyaller, Çanta, Material Cache, A/B kayıt, TR/EN, offline standalone). Yeni paralel combat resolver, ödül
otoritesi veya RNG yok; boss/düşman kimliğine bağlı dağınık kod yok — tüm yeni davranış veri + genel aktör sözleşmeleriyle.

Storage Halls artık girişten boss'a kadar oynanabilir: 8 normal düşman, 16 normal encounter şablonu, Toy Captain elite,
iki fazlı Grand Toy Keeper, 4 destek oyuncağı, Safe Room, 6 olay, Workshop kabuğu, 25 dekor türü ve **Storage Halls Complete**
özeti. Standalone dosya 1021 KiB.

Test özeti: unit/integration 143/143 passed (exit 0) · tarayıcı 65/65 scenarios, 604/604 checks · generator 120 seeds, 0 failed.

## 2. A — Stabilizasyon

* **Vite dep-scan hataları (kök neden):** Node yardımcı betikleri (içerik doğrulama, seed bulucu, eski kayıt fikstürü) modülleri
  yüklemek için tam bir Vite geliştirme sunucusu başlatıyordu; sunucunun bağımlılık tarayıcısı `release/` ve `dist/` altındaki
  standalone HTML'leri de tarıyordu ve betik sunucuyu tarama bitmeden kapatınca bekleyen dönüşümler "Request is outdated" ile
  düşüyordu. **Çözüm:** tek ortak SSR yükleyici `scripts/lib/viteNode.mjs` (`configFile:false`, `optimizeDeps.noDiscovery`, HMR/izleme
  yok, `finally` içinde kapanış), geliştirme sunucusunda `optimizeDeps.entries` yalnız iki gerçek giriş sayfası, izleyici derleme
  çıktılarını yok sayıyor. Log filtresi yok; regresyon testi betikleri çalıştırıp hata metninin hiç çıkmadığını doğruluyor.
* **Kart muhasebesi:** `validate:content` kategorilere göre sayıyor (temel tanım, toplanabilir Terzi kartı, başlangıç, ödül havuzu
  ve nadirlik, durum/lanet, token, yükseltme varyantı, 210 hedefine ilerleme). QA raporu §2.

## 3. Genel aktör sözleşmeleri (`src/combat/actorRules.js`)

Roller (primary/support) ve destek sınırı, çağırma dizileri (yaşayan kopyayı atlar), yalnız planlı turda azalan bekleme süreleri,
fazlar (tek sefer, aktörde saklı), etkin maksimumlu kaynaklar, bayraklar, koşul dili (HP %, faz, bayrak, tur modu, kaynak,
destek, parça durumu, oyuncu Bloğu/HP…), faz başına öncelik AI'ı ve faz yedekleri, anında müttefik eylemleri (özyineleme koruması,
niyet yeniden doğrulama, oyuncu ölürse durma), hasar yakalayıcı (bir tam gövde hasarı), yenilgi tetikleri (bir kez) ve zaferde
desteklerin sahneden çekilmesi. Parça modifikatörleri hamle, bekleme süresi, kaynak maksimumu/kazancı ve bayrak temizliğini değiştirir.

## 4. B/C — Yeni düşmanlar ve 16 encounter

| Düşman | Can | Parçalar | Kimlik |
|---|---|---|---|
| Düğme Gözlü Bebek | 34 | 3 | Çift iğne dikişi, söküm; parçası kırılınca hamleleri zayıflar |
| Blok Tırtıl | 42 | 3 | Kıvrılıp yüksek Blok, kafa vuruşu |
| Kurmalı Ördek | 36 | 3 | Kurma → büyük salınım (telgraflı), gaga |
| Pelüş Ayı | 52 | 3 | Ağır pençe, sarılma |
| Oyuncak Sandığı Taklitçisi | 44 | 3 | Isırık, çoklu vuruş, gıcırtı ile Gergin |

16 normal şablon (5 erken / 6 orta / 5 geç), her biri kararlı kimlik, kademe, kompozisyon, sahneleme, ağırlık, zorluk; en fazla 3
birincil; seed + oda ile deterministik bağlama (odanın keşif sırasından bağımsız). Tarayıcıda 16 şablonun her biri gerçek bir
seed/odada yürünerek açıldı (QA raporu §5b).

## 5. D/E — Toy Captain ve Grand Toy Keeper

* **Toy Captain** (86 Can, 8 Blok; Command Drum, Tin Sword, Rank Badge): Tin Recruit çağırır (14 Can, saldırı 4, her ikinci planlı
  turda Kaptan'a 3 Blok, destek sınırı 2). **Command:** 12 hasar, ardından yaşayan müttefikler anında hareket eder (tur/bekleme
  tüketmez). Elite zaferi Keeper's Gate'i açar (portcullis animasyonu, ses, bildirim).
* **Grand Toy Keeper** (220 Can, 15 Blok): Sorting Claw, Collection Drawer, Bell Collar, Making Core (canonical dayanıklılık/söküm/
  zayıflık ve kırık/sökülmüş etkileri). Faz 1: çan ile destek çağırma (Tinling → Blockling → Plush, yaşayanı atlar), her ikinci turda
  çekmece (+2 Collection), pençe. Faz 2 (≤%50, tek sefer): Perfect Order Execute → etkin maksimumda Prepare → Reassemble (cd 3) →
  Support Absorb (cd 2) → çoklu vuruş yedeği. Collection 0/6 (Drawer sökülünce maksimum 4'e iner ve kısılır). Boss ödülü 3 kart +
  2 Mekanizma, 1 Ahşap, 1 Süs; `storage_halls_complete` tek sefer; sonraki biyom `assembly_floor`, otomatik geçiş yok.
* Sunum: boss arenası (kürsü, halka, blok sütunlar, çan çerçevesi, raflar), destek slotları, faz 2 katmanı, Collection segmentleri,
  faz etiketi, rol etiketleri, Perfect Order/Absorb/Reassemble bannerları, boss/elite müziği.

## 6. F/G — Odalar ve dekor

* **Safe Room:** max(1, floor(MaxHP×0.20)) iyileşme, eksik Canla sınırlı; tam Canda buton kapalı ve oda tüketilmez; tek kullanım.
* **Workshop:** tekrar ziyaret edilebilir kabuk (ziyaret sayısı, Çanta görünümü); crafting Phase 05.
* **Olaylar:** Jammed Drawer, Soft Nest, Faded Music Box (canonical) + Sewing Kit, Whispering Chest, Forgotten Pattern (özgün). Her biri
  özgün illüstrasyon, kesin önizleme (UI'nin gösterdiği = uygulanan), atomik ve tek seferlik seçim; Çanta doluysa hiçbir şey
  uygulanmaz, seçim beklemede kalır.
* **Dekor:** 18 → 25 benzersiz tür (dikiş makinesi, soytarı kukla, kurmalı kutu, kumaş askısı, kırık araba, oyuncak sandığı, alet panosu).

## 7. H — İlerleme ve kayıt

Kota: 6–8 savaş, 1 elite, 2 workshop, 2 safe, 3 cache, 2 olay, 1 boss. Kapı ön koşulu: elite zaferi. HUD hedefi aşamaya göre
(elite'i yen → Keeper'la yüzleş → tamamlandı). Tamamlanma özeti: karakter, seed, süre, tur, savaş sayıları, kırılan/sökülen parça,
materyaller ve kalite, alınan kartlar, deste, Can. Kayıt şeması 4 ve 3→4 migrasyonu (eski kayıt politikası: topoloji korunur, eski
kapı hedefi zafer sayılmaz, aktif savaş aktörlerine nötr genel alanlar).

## 8. I — Denge ve performans

Tam biyom simülasyonu: 5 strateji × 100 seed, üretim GameController'ı, debug buff yok — ayrıntı **Balance Report**.

| Strateji | Tamamlama | Elite zaferi | Boss'a ulaşma | Boss zaferi |
|---|---|---|---|---|
| body_rush | 53% | 87% | 80% | 66% |
| defensive | 59% | 77% | 74% | 80% |
| selective_part_break | 39% | 75% | 58% | 67% |
| selective_dismantle | 31% | 81% | 56% | 55% |
| adaptive_hybrid | 35% | 57% | 48% | 73% |


Performans: 98.6 ms avg / 39 draw calls / 7788 triangles (SwiftShader software GL, not a phone). Phase 04 optimizasyonları: aktör başına tek birleşik mesh, boşta oda aktörlerinde mesafe kırpma, paylaşılan
seçim düzlemi (her yeniden kurulumda sızan geometri giderildi). Fiziksel Android ölçümü: **NOT RUN**.

## 9. Telefonla hızlı test

1. `TheForgottenWorkshop_Phase04_Standalone.html` dosyasını Chrome'da aç, yan çevir, **Yeni Keşif**, seed boş bırak veya `RPL-2` yaz.
2. Haritadan (minimap'e dokun) yatak rozetli Safe Room'u, soru işaretli olay odalarını ve çekiç rozetli Workshop'u bul; **Etkileşim**.
3. Kapıya git: mühürlü ve "önce Toy Captain" yazar. Elite odasına gir, Kaptan'ı ve Tin Recruit'leri yen → kapı yükselir.
4. Keeper'a gir: çan destek çağırır; bir kartı Making Core veya Collection Drawer'a sürükle. Can yarıya inince faz 2 başlar.
5. Zaferde ganimet → 3 kart → **Storage Halls Complete** özeti.

## 10. Bilinen sınırlar

- Fiziksel cihaz testi, gerçek ses dinleme ve manuel insan oyun testi NOT RUN.
- Seçici parça/söküm/hibrit botlar biyomu Body Rush'tan daha az tamamlıyor; Defensive ve Dismantle boss savaşları uzun (Balance Report §6).
- El boyutu ekran görüntüleri tarayıcıda hâlâ `qaSetHand` QA fikstürüyle alınıyor; aynı boyutlar gerçek kartlarla unit testte doğrulandı.
- Workshop crafting, araştırma, Çanta yükseltmeleri, ikinci biyom (Assembly Floor) Phase 05+.

## 11. Sonraki phase

**PHASE 05 — Workshop & Crafting.** Hazır kancalar: Workshop oda kaydı ve ziyaret kabuğu, kaliteli materyal ekonomisi, bekleyen
loot ledger'ı, `ledgers.biomes` ve sonraki biyom kaydı.
