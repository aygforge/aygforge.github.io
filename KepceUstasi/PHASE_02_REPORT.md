# Ladle Master V1.5 — Phase 02 Raporu (Ana menü ve chapter sistemi)

Tarih: 11 Aralık 2026 · Temel: Phase 01.1 (commit `adad6f2`, `LadleMaster_V1.5_Phase01.1_Source.zip` sha256 `b8cda3bf…af12`) · Durum: **manuel test için hazır, Phase 03 başlamadı.**

## 1. Yapılanlar

| Alan | Dosya | Değişiklik |
|---|---|---|
| Ana ekran (SAVAŞ sekmesi) | `src/scenes/HomeMenu.js` (yeni), `MenuScene.js` | Ortak restoran sahnesi + bölüm cephesi (bölüm renginde tente, bölüm tabelası, yemek, tema tonu), kozmetikli şef, seçili chapter'ın final düşmanı ve BOSS / MINI BOSS etiketi |
| Chapter bayrakları | `HomeMenu.js` | Bölüm başına 10 bayrak, ◀ ▶ ile 12 bölüm. Durumlar: geçildi (yeşil + yıldız), açık (bölüm rengi), kilitli (gri), seçili (beyaz çerçeve). Ödül chapter'larında (1/3/5/8/10) bahşiş ikonu; alınabilir ödülde kırmızı nokta |
| Savaş paneli | `HomeMenu.js` | Chapter adı, Şef gücü / önerilen güç (yeşil/turuncu), SAVAŞ butonu, enerji maliyeti (ÜCRETSİZ / 5 / tekrar). Yarım koşu varsa DEVAM. Kilitli bölümde açıklama + "Güncel chapter" |
| Alt menü (5 sekme) | `HomeMenu.js` | Mağaza · Ekipman · **Savaş** · Geliştir · Etkinlik. Geliştir'de alınabilir milestone varsa nokta; Etkinlik'te etkinlik görevi varsa nokta |
| Hızlı erişim | `HomeMenu.js` | Ödüller (chapter ödülleri), Görevler, Modlar (zindan/boss/kule), Gardırop. Yalnız çalışan özellikler |
| Üst çubuk | `MenuScene.js` | Bahşiş, malzeme, boss mührü, enerji (dokununca enerji ekranı), ayarlar; rütbe çipi (dokununca rütbe ekranı) |
| Rütbe + 45 milestone | `HomeMenu.openRanks` | 8 rütbe tablosu (eşik, kapasite, mevcut rütbe vurgulu); 45 milestone şeridi (4'erli sayfa), durum ALINDI / AL / kalan seviye |
| 60 chapter ödülü | `HomeMenu.openChapterRewards`, `src/systems/Rewards.js` (yeni) | Bölüm başına 5 ödül, ilk zafer bonusundan ayrı kimlik (`chapter_L<n>`), tek seferlik |
| Bölüm tamamlama | `HomeMenu.maybeCelebrate` | Menüye dönüşte bir kez: yemek animasyonu, konfeti (düşük hareket ayarında kapalı), sonraki bölümün açıldığı bilgisi; DEVAM yeni bölüme geçer |
| Enerji ekranı | `HomeMenu.openEnergy` | Değer/kapasite, sonraki +1, kurallar, rütbe kapasitesi, +10 reklam butonu (mevcut reklam akışı) |
| Etkinlik sekmesi | `EventMenus.openEventsTab` | Etkinlik açıksa mevcut etkinlik merkezi; değilse dürüst durum ekranı. V1.4.9 yapılandırmasında Yılbaşı Mutfağı `enabled: false` → "Şu anda etkinlik yok" |
| Veri | `src/data/v15/rewards_p02.json` (yeni) | Chapter ödül slotları, bölüm kozmetikleri, milestone ödül formülü, bölüm renkleri |
| Kayıt | `SaveService.js` | dataVersion 9, `save.p02 = { chapterRewards, celebrated, at, newInstall }`, idempotent `migrateToP02` |
| Geliştir ekranı | `MenuScene.openUpgrades` | "RÜTBE & ÖDÜLLER" butonu (milestone alınabilirse nokta) |

Değişmeyenler: savaş, kepçe fiziği, enerji ekonomisi, geliştirme formülleri, bahşiş/ilk zafer ödülleri, reklam kimlikleri ve kuralları (sonuç → retry/next/menü akışı aynı), satın almalar, kozmetik mağazası, gardırop, Yılbaşı Mutfağı içeriği, TR/EN. Yeni asset üretilmedi; tente ve bayraklar kodla çiziliyor.

## 2. Ödül değerleri (aday; final denge Phase 07)

**60 chapter ödülü** (`base` = o chapter'ın taban bahşişi, `e` = bölüm no):

| Chapter | Ödül |
|---|---|
| 1 | 1 × base bahşiş |
| 3 | 1,5 × base bahşiş + (2 + e) malzeme |
| 5 | +10 enerji (kapasiteyi aşabilir) + (2 + 2e) malzeme |
| 8 | 2 × base bahşiş + (4 + 2e) malzeme |
| 10 | 3 × base bahşiş + (5 + 3e) malzeme + 1 boss mührü + kozmetik (bölüm 1/2/3/5/7/9/12) |

- Bölüm 10 kozmetikleri: 1 Usta Şef Şapkası, 2 Tahta Kepçe, 3 Suşi şapkası, 5 Korsan şapkası, 7 Ateş atışı, 9 Korsan kıyafeti, 12 Taç.
- Kozmetik oyuncuda zaten varsa (mağazadan alınmışsa), fiyatın %50'si bahşiş olarak verilir.
- Örnek (Menemen): L1 60 · L3 105 + 3 malzeme · L5 4 malzeme + 10 enerji · L8 166 + 6 · L10 264 + 8 + 1 mühür + Usta Şef Şapkası.
- 60 ödülün toplamı ≈ 68,5 k bahşiş (hikâye gelirinin ~%28'i) ve 780 malzeme.
- L1 ödülü (60 bahşiş), Phase 01.1'deki L3 duvarından önce ek erken geliştirme sağlıyor.

**45 milestone ödülü** (`v` = toplam ana seviye eşiği):

- Bahşiş: bir statın `ceil(v/3)`. seviye maliyetinin %60'ı.
- Malzeme: 2 + v/5.
- Rütbe eşiklerinde (10/25/50/100/200/300/600) ayrıca +10 enerji.
- Kozmetik: 50 Bakır kazan, 100 Japon mutfağı, 200 Büyü atışı, 300 Ninja kıyafeti, 600 Kraliyet mutfağı.
- Örnek: 5 → 32 bahşiş + 3 malzeme; 10 → 37 + 4 + 10 enerji; 100 → 173 + 22 + 10 enerji + kozmetik.

**Rütbe:** stat bonusu yok; yalnız enerji kapasitesi (30…75, Phase 01 tablosu). Menü her açılışta kapasiteyi rütbeyle senkronlar.

**Eski kayıtlar:**
- Önceki sürümde geçilmiş chapter'ların özel ödülleri alınabilir; her biri bir kez.
- Eski ilk zafer bonusları tekrar ödenmez.
- Daha önce bitirilmiş bölümler "kutlandı" sayılır; animasyon tekrar oynamaz.
- Yeni kurulumda hiçbir şey önceden verilmez.

## 3. Kabul kriterleri (plan, Phase 02)

| Kriter | Sonuç | Kanıt |
|---|---|---|
| 12 bölüm / 120 chapter, sıralı açılma, tekrar oynama | **PASS** | Unit (bölüm/chapter sayısı, sıralı açılma, tekrar oynamada ödül tekrarı yok). Smoke: bayraktan L3 tekrar savaşı başlıyor |
| 60 + 45 tek seferlik ödül kimliği | **PASS** | Unit: 105 benzersiz kimlik, ilk zafer bonusundan ayrı; ikinci alma reddediliyor. Smoke: gerçek butonla alındı, tekrar basınca ödeme yok |
| Rütbe kapasite güncellemesi | **PASS** | Unit + smoke (toplam 10 seviye → kapasite 35) |
| Eski chapter hakları | **PASS** | Unit: V1.4.9 örnek kaydı → L1/L3 ödülleri alınabilir, Phase 01 hediyesi tekrar yok, yeniden yüklemede alınan ödül korunuyor. dataVersion 8 kaydında bitmiş bölüm kutlanmış sayılıyor |
| Sekmeler / savaştan dönüş | **PASS** | Smoke: savaştan menüye dönüşte aynı bölüm/chapter ile SAVAŞ sekmesi; savaş sahnesinde alt menü yok |
| Reklam akışı | **PASS (mock)** | `recovery-smoke` 13/13 (ilk 2 savaş, 3. fırsat, iki savaş aralığı, 120/180 sn, no-ads, sonuç kapısı). **Gerçek AdMob NOT RUN** |
| Okunabilir TR/EN, mobil dokunma | **PASS (tarayıcı)** | 360×640 TR/EN ve 412×915 ekran görüntüleri (`tests/e2e/screenshots/v15p02/`), sayfa hatası yok. **Gerçek cihazda dokunma NOT RUN** |
| Rütbe stat bonusu vermez | **PASS** | Unit: savaş statları yalnız satın alınan seviyelerden geliyor |

**Çalıştırılan testler:**

| Test | Sonuç |
|---|---|
| `npm test` | 171/171 (yeni: `v15phase02.test.mjs` 6 test) |
| `v15-phase02-smoke` | 33/33 (TR 360×640, EN 360×640, TR 412×915) |
| `v15-phase01-smoke` | 15/15 |
| `recovery-smoke` | 13/13 |
| `resume`, `first-run`, `v1-ui`, `winterfest` | PASS |
| Standalone (`file://`, TR/EN) | Hatasız açıldı |
| Kaynak ZIP | Temiz klasöre açılıp `npm ci && npm test && npm run build` |

`winterfest-smoke` testi, etkinlik butonunu yeni ana ekran konteynerinde bulacak şekilde güncellendi; davranış değişmedi.

## 4. Bilinen sınırlamalar / riskler

1. **Sekmeler mevcut tam ekran pencereleri açıyor.** Pencere açıkken alt menü görünmüyor; kapatınca SAVAŞ sekmesine dönülüyor. Mevcut 860–900 px'lik ekranlar 960 px yüksekliğe alt menüyle birlikte sığmadığı için bu seçildi. Kalıcı alt menü için bu ekranların yeniden düzeni gerekir.
2. Milestone şeridi kaydırma (drag) yerine ◀ ▶ sayfalama kullanıyor.
3. Bölüm kutlaması menüye dönüşte gösteriliyor. L10'dan sonra "Sonraki" ile doğrudan L11'e geçilirse kutlama bir sonraki menü açılışında çıkıyor.
4. Bölüm cephesi yeni çizim değil: ortak restoran arka planı + bölüm rengi tente + yemek. Bölüme özel dekor görselleri üretilmedi (asset üretimi kapsam dışı).
5. Ödül miktarları aday; Phase 07'de ekonomiyle birlikte kalibre edilecek. Ücretsiz kozmetik ödülleri mağaza gelirini biraz azaltabilir.
6. Yılbaşı Mutfağı yapılandırmada kapalı (`enabled: false`); Etkinlik sekmesi bunu dürüstçe gösteriyor. Etkinliğin açılması Phase 06 / kullanıcı kararıdır.
7. Gerçek Android cihaz (güvenli alan, dokunma), gerçek reklam ve satın alma testleri yapılmadı.

## 5. Kısa manuel test

1. Yeni kurulum: SAVAŞ sekmesi, Bölüm 1, Chapter 1 seçili, ÜCRETSİZ etiketi.
2. Bayraklara dokun: kilitli chapter uyarısı; açık chapter seçilince düşman, isim ve önerilen güç değişmeli.
3. L1'i geç → ÖDÜLLER'de nokta → Chapter 1 ödülünü al; tekrar basınca bir şey olmamalı.
4. Geliştir → ana gelişim al → 5. seviyede rütbe çipinde ve Geliştir sekmesinde nokta → Rütbe ekranından al.
5. 10 toplam seviyede rütbe Çırak, enerji kapasitesi 35.
6. L10'u geç → menüye dön → "Bölüm tamamlandı" bir kez → DEVAM ile Bölüm 2.
7. Enerji kapsülüne dokun: enerji ekranı. Etkinlik sekmesi: durum ekranı.
8. Savaştan çıkınca aynı chapter seçili SAVAŞ sekmesi; reklam akışı eskisi gibi.
9. Eski kayıtla güncelleme: geçilmiş chapter ödülleri alınabilir, kutlama animasyonu tekrar oynamaz.
