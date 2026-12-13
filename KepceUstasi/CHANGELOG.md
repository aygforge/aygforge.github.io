# V1.8.0 VC21 — Production AdMob source configuration (2026-12-13)

- Five previously test-only rewarded placements now have user-supplied production IDs in JS and Android native configuration. Existing five production IDs and ad pacing preserved.
- Updated tests and added dependency-free mapping verification. No gameplay or version changes. Android build/signing pending toolchain; see `V1.8_VC21_PRODUCTION_ADS_REPORT.md`.

# CHANGELOG — Kepçe Ustası

## V1.5.0 Phase 07 — final denge, QA ve yayın adayı (VC19 RC1 · imzasız · yayınlanmadı · CONDITIONAL)

- **Merkezi kalibrasyon:** kariyer simülasyonu (`tests/sim/career.mjs`, ücretsiz/reklamsız oyuncu, gerçek sistemler)
  oyunun 120 level'ı 17 günde/121 savaşta bittiğini gösterdi. Bölüm 2–12 için sabit bölüm adımları: düşman HP
  (`episodeHpMult` ×5–9), temas hasarı (`episodeDmgMult` ×1.1–2.1), ep12 finalleri ×0.7; L13+ ana gelişim fiyatı
  ×1.04^(min(L,45)−12). Menemen L1–10 ve L1–12 maliyetleri değişmedi. Regular oyuncu: 277–320 savaş, 39–45 gün;
  dört profil de takılmadan bitiriyor. Önerilen Şef Gücü yeni eğriye göre güncellendi (yalnız gösterim).
- Bölüm adımı story'den türeyen modlara da geçer (Tarif Mücadelesi, Kazan Kulesi, Boss Mutfağı).
- **Kayıt güvenliği:** bozuk ana kayıt `kepceUstasi.save.v1.corrupt` anahtarına bir kez karantinaya alınır; sessiz kayıp yok.
- **Sürüm:** V1.5.0, versionCode 19, versionName 1.5.0; imzasız RC AAB (`release/LadleMaster_V1.5.0_VC19_RC1_PRODUCTION_ADS_UNSIGNED.aab`).
- QA: 120 bölüm/180 mücadele/100 kat/zindan/Boss Mutfağı config doğrulaması, sınırlar, V1.4.9 migration, haftalık
  offline, TR/EN 26 ekran taşma testi, tüm regresyon smoke'ları. Rapor: `PHASE_07_REPORT.md`.

## V1.5 Phase 06 — monetizasyon ve etkinlik uyumu (geliştirme derlemesi, yayınlanmadı · CONDITIONAL)

- **Gerçek Google Play Billing:** yerel Capacitor eklentisi `GameBilling` (Play Billing Library 8.0.0, yalnız uygulama içi
  ürün). V1.4.9'daki satın alma kodu kurulu olmayan bir eklentiye bağlıydı ve hiç çalışmıyordu.
- Kural: token başına tek grant → kaydet → acknowledge/consume. Bekleyen / iptal / başarısız ödeme hiçbir şey vermez;
  uygulama kapalıyken tamamlanan satın alma sonraki açılışta bir kez teslim edilir. Fiyat yalnız Google Play'den gelir.
- **Hibrit mağaza:** Paketler sekmesi (Teklifler, Bahşiş ×3, Enerji ×3, Malzeme, Kozmetik ×2, Sezon) ve Gelişim sekmesi.
  Başlangıç Paketi (L2 sonrası), **Şef Gelişim Paketi** (12 bölüm ödülü, geriye dönük, finalde kozmetik), Reklamsız.
  Bahşiş/malzeme paketleri ilerlemeye göre ölçeklenir. Ürün kimlikleri ve aday fiyatlar `PHASE_06_REPORT.md` §2.
- Geri yükleme kalıcı hakları ve kozmetikleri geri getirir; artık hak silmez (eski reklamsız hakkı korunur).
- Reklamlar: 5 mevcut production birimi aynen; 5 yeni ödüllü yerleşim gerçek ID verilmediği için test/demo birimde.
- Yılbaşı Mutfağı: yapılandırma, tarih ve kayıtlar korundu, kullanıcı kararıyla kapalı; kar tanesi satılmaz;
  Yılbaşı Paketi yalnız etkinlik aktifken görünür.
- Kayıt şeması değişmedi (dataVersion 12; `iap.growthClaimed` eklendi). Yeni asset yok.
- Kod: `src/data/v15/store_p06.json`, `src/systems/Store.js`, `src/platform/PurchaseService.js`, `src/platform/StoreFlow.js`,
  `android/.../GameBillingPlugin.java`. Rapor: `PHASE_06_REPORT.md`.

## V1.5 Phase 05 — alternatif oyun modları (geliştirme derlemesi, yayınlanmadı)

- **Modlar merkezi** (ana ekran MODLAR): Tarif Mücadeleleri, Zindanlar, Boss Mutfağı, Kazan Kulesi. Açılış: zindan L5, Boss Mutfağı
  ve mücadeleler L10, kule L20. Hiçbir mod tekrar kilitlenmez.
- **Tarif Mücadeleleri:** 5 aile (Son Nefes, Sert Kabuk, Kızgın Mutfak, Kısıtlı Kepçe, Şefin Sınavı) × 12 bölüm × Normal/Zor/Usta =
  180 parametrik aşama, sırayla açılır, 5 enerji. İlk zafer 1 yıldız + tek seferlik bonus; tekrar ayrı ödül; yenilgide öldürme
  bahşişi korunur. 11 yıldız ödülü (5…180), 30'da kozmetik, 180'de Mücadele Ustası Seti.
- **Zindanlar:** Altın Mutfak ve Malzeme Deposu, Normal/Zor/Usta; zindan başına günde 2 ücretsiz + 1 reklamlı giriş, enerji yok;
  zorluk başına ilk zafer bonusu.
- **Boss Mutfağı:** her gün yalnız yenilmiş bosslardan 3 seçenek, toplam günde 3 ücretsiz + 1 reklamlı giriş, enerji yok;
  boss başına ilk zafer bonusu.
- **Kazan Kulesi:** 100 kat, 5 enerji, sıralı, sıfırlanma yok; her 5 kat güç duvarı, her 10 kat boss; ilk kat ödülü bir kez,
  20 kat ödülü (25/50/75 kozmetik, 100'de Kule Efendisi Seti).
- Mod kuralları ortak motorda `run.rules` (can oranı, iyileşme, hasar çarpanı, ek kalkan, kepçe kapasitesi); kart/set/evrim/revive aynı.
- Giriş hakkı savaş başında bir kez harcanır, savaşa ulaşmayan başlatma menüde iade edilir.
- Yeni reklam yerleşimleri **DungeonEntry**, **BossEntry** yalnız test/demo (production ID Phase 06). Başarısız reklam hak vermez.
  Ortak interstitial sayacı ve kuralları değişmedi.
- Görevler: mücadele görevleri açıldı, mod görevi seviye eşikleri yeni açılışlara göre; başarım "modlar" serisine mücadele yıldızı eklendi.
- Kayıt: dataVersion 12, `save.p05`, idempotent `migrateToP05` (eski zindan geçişleri ve kule katı korunur). Yeni asset yok.
- Kod: `src/data/v15/modes_p05.json`, `src/data/modeStages.js`, `src/systems/Modes.js`, `src/scenes/ModeMenus.js`. Rapor: `PHASE_05_REPORT.md`.

## V1.5 Phase 04 — ekipman ve yetenek sistemi (geliştirme derlemesi, yayınlanmadı)

- **60 yetenek kartı:** 48 temel (6 dal × 8, hepsi Lv3) + 12 evrim (Efsanevi). Dallar: Savaş Ustası, Kepçe Ustası, Demir Şef,
  Element Şefi, Kaos Aşçısı, Simyacı. Rarity Normal/Sıra Dışı/Epik/Efsanevi. Eski 24 yetenek aynı kimlikle korunur, dallara dağıtıldı.
- **Evrim:** tarifin iki temeli Lv2+ olunca sonraki teklifte garanti EVRİM kartı (rastgele gelmez); birden fazla hazırsa sıra.
- **6 set / 12 bonus:** aynı daldan 2 ve 4 farklı temel kart; evrimler sayılmaz (çift bonus yok).
- Kart teklifi: 3 farklı kart, ≥2 dal, maks./kopya yok; dal ve tarif yönüne ağırlık. 1 ücretsiz yenileme (+Enerjik Şef).
- Ortak sınırlar: tek atış ≤30 hasar, tur başına ≤40 ikincil vuruş, zincir derinliği 3, savaş başına ≤12 iyileşme, durum ≤3 tur.
- **Dinamik savaş ağacı** (kart seçiminde AĞAÇ, duraklatta YETENEK AĞACI) ve **Tarif Defteri** (6 sekme, görülmemiş `???`).
- **Ekipman:** 5 kalite, 20 seviye, %100 üretim/güçlendirme, ustalık 5/10/15/20 (kritik, tam kepçe yağı, kalkan, tava alan hasarı).
  Eski 0–30 seviye kayıpsız taşınır (harcanan korunur, artan iade). **Malzeme çantası:** yalnız parça ve boss mührü.
- Görev/başarım sayaçları gerçek yetenek olaylarına bağlandı (kart, maks. yetenek, evrim, set).
- Tüm modlar (hikâye, zindan, Boss Mutfağı, Kule, etkinlik) aynı RunController/CombatResolver yetenek API'sini kullanır.
- Kayıt: dataVersion 11, `save.p04`, idempotent `migrateToP04`. Yeni asset yok.
- Kod: `src/data/skills.js`, `src/systems/Abilities.js`, `src/scenes/SkillTreeUI.js`, `src/scenes/SkillMenus.js`. Rapor: `PHASE_04_REPORT.md`.

## V1.5 Phase 03 — günlük geri dönüş sistemleri (geliştirme derlemesi, yayınlanmadı)

- **Bahşiş Kumbarası** (Menemen L3 sonrası): en ileri chapter'a göre bahşiş + malzeme biriktirir, çevrimdışı çalışır, 12 saat tavan.
  Ücretsiz TOPLA veya reklamla ×2 (tek ödül). **Hızlı Servis**: reklamla 120 dk gelir, UTC günde 2, kumbarayı boşaltmaz.
  Chapter ilerleyince eski birikim eski oranla korunur.
- **28 günlük hediye** (Menemen L1 sonrası): günde bir, gün kaçırmak sıfırlamaz; 7/14/21/28 büyük gün, 28. gün özel kozmetik
  (sahipsen bahşiş). Reklamla ×2 kaynak, kozmetik katlanmaz.
- **Görevler** (Menemen L2 sonrası): 40 günlük / 30 haftalık şablondan 6 / 8 aktif; kilitli mod, Phase 04 içerik, reklam/satın alma
  gerektiren veya imkânsız görev seçilmez. Görev başına 20 puan; aktivite sandıkları günlük 30/60/90/120, haftalık 40/80/120/160.
  Dönem sonunda tamamlanmış ama alınmamış ödüller bir kez otomatik teslim edilir. Reset: 00:00 UTC, haftalık Pazartesi 00:00 UTC.
- **100 başarım** (7 kategori), Görevler ekranında ayrı sekme; tek seferlik claim.
- **Ortak sayaç altyapısı** (`Counters.js`): savaş, düşman, yağ, kart, geliştirme, ekipman, kumbara, hediye, mod olayları tek yerden.
- Ana ekranda hızlı erişim 3+3: Hediye · Ödüller · Görevler / Kumbara · Modlar · Gardırop.
- Yeni ödüllü reklam yerleşimleri (PatrolDouble, QuickPatrol, DailyGiftDouble) **yalnız test/demo**; production ID yok (Phase 06).
  Başarısız reklam hiçbir hakkı tüketmez. Tarayıcıda reklam butonları kapalı.
- Eski sabit V1 günlük/haftalık görevleri kaldırıldı (etkinlik görevleri değişmedi).
- Kayıt: dataVersion 10, `save.p03`, idempotent `migrateToP03` (yalnız kanıtlanabilir sayaçlar taşınır).
- Veri: `src/data/v15/daily_p03.json`. Kod: `src/systems/Daily.js`, `src/systems/Counters.js`, `src/scenes/DailyMenus.js`.
- Rapor: `PHASE_03_REPORT.md`.

## V1.5 Phase 02 — ana menü ve chapter sistemi (geliştirme derlemesi, yayınlanmadı)

- **Yeni ana ekran (SAVAŞ sekmesi):** ortak restoran sahnesi + bölüm renginde tente/tabela, kozmetikli şef, seçili chapter'ın finali,
  10 chapter bayrağı ve ◀ ▶ ile 12 bölüm, önerilen güç, SAVAŞ butonu + enerji maliyeti (ÜCRETSİZ / tekrar), yarım koşuda DEVAM.
- **5 sekmeli alt menü:** Mağaza · Ekipman · Savaş · Geliştir · Etkinlik. Hızlı erişim: Ödüller, Görevler, Modlar, Gardırop.
  Bildirim noktaları yalnız gerçekten alınabilir ödüllerde.
- **Rütbe ekranı:** 8 rütbe ve 45 gelişim milestone'u; ödüller elle, tek seferlik. Rütbe savaş statı vermez, yalnız enerji kapasitesi.
- **60 chapter ödülü** (her bölümde 1/3/5/8/10): bahşiş, malzeme, enerji, boss mührü, 7 bölümde kozmetik. İlk zafer bonusundan ayrı kimlik;
  eski sürümde geçilmiş chapter'lar için alınabilir, her biri bir kez. Sahip olunan kozmetik yerine fiyatın %50'si bahşiş.
- **Bölüm tamamlama** kutlaması (bir kez) ve sonraki bölümün açıldığı bilgisi.
- **Enerji ekranı** (enerji kapsülüne dokununca) ve **Etkinlik sekmesi** (etkinlik yoksa dürüst durum ekranı).
- Kayıt: dataVersion 9, `save.p02` (`chapterRewards`, `celebrated`), idempotent `migrateToP02`.
  Daha önce bitirilmiş bölümler kutlanmış sayılır.
- Veri: `src/data/v15/rewards_p02.json`. Kod: `src/systems/Rewards.js`, `src/scenes/HomeMenu.js`.
- Rapor: `PHASE_02_REPORT.md`.

## V1.5 Phase 01.1 — Menemen zorluk ve oyun hissi revizyonu (geliştirme derlemesi, yayınlanmadı)

Manuel testte (ilk yenilgi L8, L1–7 geliştirmesiz rahat) dalgalı eğri oluşmadığı görüldü. Yalnız Menemen L1–L10 yeniden dengelendi;
merkezi tablo `economy_v15.json → difficulty.menemen`. Bölüm 2–12, ekonomi, enerji, kayıt, reklam ve fizik değişmedi.

- **L3 ilk duvar:** yumurta 3→5 can, daha kalabalık dalgalar (3/3/3/4 → 3/4/5/6 düşman, tarif aynı), daha yakın doğuş, final 25→36 can ve 2 temas hasarı.
- **L4 rahatlama:** ×1,1 → ×1,0.
- **L5 mini boss:** 45 can + 6 kalkan, 2 temas hasarı, yarı canda bir kez +4 kalkan (mevcut Elit Şapka kuralı), daha yakın başlar; normal düşmanlar ×1,55 → ×1,35.
- **L6–L7:** ×1,2 / ×1,25 → ×1,15 / ×1,35.
- **L8 duvar yumuşatıldı:** biber 8→7 can, doğuş 0,53–0,59 → 0,55–0,61, final 42→39, normal ×1,6 → ×1,5.
- **L9:** ×1,3 → ×1,1.
- **L10 boss:** 67→105 can, kalkan 4→6, mevcut boss fazları: %50'de +8 kalkan, %40'ta 2 domates, %30'da öfke (hız + temas +1); normal düşmanlar ×1,6 → ×1,4. Boss Mutfağı değerleri değişmedi.
- Rapor: `PHASE_01.1_REPORT.md` (önce/sonra tablosu ve hedefli bot testleri).

## V1.5 Phase 01 — ana gelişim, enerji, bahşiş, zorluk, migration (geliştirme derlemesi, yayınlanmadı)

Başlangıç: V1.4.9 VC18 kurtarılmış kaynak (commit affcb24, `LadleMaster_V1.4.9_VC18_Recovered_Source.zip`
sha256 `5b10fe62110fe68cf940b1c0c7ba3ea96aeb39636a27ac74fbc2246b3c992ea9`). Sürüm adı/versionCode değişmedi (V1.4.9 / 18).

- **Ana gelişim (3×200):** Hasar (+%5/seviye), Can (her 3 seviyede +1 maks. can), Savunma (alınan hasar −0,6·L/(L+50)).
  Bahşişle satın alınır; MAX, yetersiz bahşiş, NaN/negatif, kayıt yazma hatasında geri alma kontrolleri.
  Mevcut 6 geliştirme "Şef Uzmanlıkları" sekmesine taşındı (ID, etki, seviyeler aynı).
- **Rütbe:** toplam ana seviye 0/10/25/50/100/200/300/600 → enerji kapasitesi 30/35/40/45/50/55/60/75. Savaş bonusu yok.
  45 milestone eşiği ve tek seferlik alma altyapısı (ödül/görsel Phase 02).
- **Enerji:** başlangıç 30, savaş 5, 3 dk'da +1 (offline dahil, kapasitede durur, kapasitede geçen süre birikmez),
  ödül enerjisi kapasiteyi aşabilir, reklam +10 (günde 5). Menemen L1–L3 ilk geçerli deneme ücretsiz;
  ücretsiz hak/enerji, savaş sahnesi gerçekten başlamazsa menüye dönüşte iade edilir. Revive enerji harcamaz.
  Alternatif mod girişleri değişmedi.
- **Bahşiş:** level bahşişinin %50'si öldürülen düşmanlara (HP ağırlıklı) dağıtılır ve normal yenilgide korunur;
  zafer bonusu ve ilk clear bonusu ayrı alanlar. Gönüllü terk 0 bahşiş. Zafer toplamı V1.4.9 ile aynı. +%40 rewarded bonus korunur
  (ilk clear bonusu katlanmaz).
- **Zorluk:** her 10'luk episode içinde sabit dalga (düşman HP çarpanı); Menemen duvarları L3 ×1,4, L5 ×1,55, L8 ×1,6, L10 ×1,6;
  diğer episode'larda yarım genlik. Duvar level'larında bahşiş ×1,1. Oyuncu gücüne göre ölçekleme yok.
- **Kayıt:** dataVersion 8; idempotent `migrateToV15`, eski ham kayıt `…preV15` anahtarına bir kez yedeklenir.
  Eski kayıtta tamamlanan her level için 100 bahşiş + 2 malzeme, en az bir clear varsa +30 enerji tek seferlik geçiş hediyesi.
  Yeni kurulumda hediye yok.
- Savaş HUD'ı 10'dan fazla canda kompakt "♥ can/maks" gösterir. Sonuç ekranı öldürme bahşişi / zafer / ilk clear satırlarını ayırır.
- Testler: `tests/unit/v15phase01.test.mjs`, `tests/e2e/v15-phase01-smoke.mjs`, V1.4.9 kayıt örneği `tests/fixtures/v149_save_sample.json`.

## V1.4.9 (VC18) — kaynak kurtarma, 11 Aralık 2026

Bu bölüm V1.4.1–V1.4.9 değişikliklerini, VC17/VC18 production derlemelerinden kaynak koda yeniden uygulanmış
haliyle listeler. Ara sürümlerin tek tek tarihi bilinmiyor; ayrıntı ve kanıtlar: `SOURCE_RECOVERY_REPORT.md`.

### V1.4.9 (VC18)
- Sonuç ekranı ortak çıkış kapısı: SONRAKİ, TEKRAR ve RESTORAN aynı reklam kontrolünden geçer; çift dokunma ve açık
  reklam sırasında geçiş engellenir; reklam yalnızca gerçekten gösterildiyse sayılır; reklam hatası geçişi durdurmaz.

### V1.4.1–V1.4.8 (VC17'ye kadar)
- Geçiş reklamı: ilk iki savaş reklamsız, 3. savaştan sonra her iki savaşta bir kontrol, en az 120 sn aralık
  (önce 5 dk); ödüllü reklamdan sonra 180 sn koruma ve reklamsız paket muafiyeti korunuyor.
- Release derlemede `?dev`, `?test`, `?seed` sorgu parametreleri yok sayılır.
- Ses: uygulama arka plana geçince (sayfa gizli, pagehide, pencere odağı, Android pause/resume) ses kapanır ve müzik
  durur, geri gelince devam eder; ses kilidi açılınca müzik senkronlanır.
- Temel kozmetik koleksiyonu (24 ürün, bahşişle alınır, sadece görünüm): 5 şapka, 7 kostüm, 3 kepçe, 3 kazan,
  3 mutfak (tam arka plan), 3 özel atış. Kostümler şapkayı çıkarır ve kendi imza atışını getirir (dönme, iz, çarpma efekti).
- Yeni Mağaza (Kozmetik / Altın / Premium) ve sayfalı Gardırop (etkinlik ürünleri "Özel" sekmesinde); menüde GARDIROP.
- Kaldırılan beş önlük sahiplerine bir kez bahşiş olarak iade edilir.
- Yılbaşı Mutfağı (Winter Fest 2027) final görselleri ve sesleri.
- Sürüm V1.4.9, Android versionCode 18.

### Araçlar
- `npm run build:test`: test kancalı tarayıcı derlemesi (E2E testleri bunu kullanır).
- `node tools/make-standalone.mjs <çıktı.html>`: tek dosyalık tarayıcı sürümü.
- Placeholder üreticisi final etkinlik görsellerinin üzerine yazmaz (`--force-placeholders` gerekir).

## Alpha 0.1 — 20 Kasım 2026 (ilk oynanabilir sürüm)

### Eklendi
- Portrait iki yarılı oyun ekranı: üstte Şef + sebze düşmanlar, altta Matter.js fizikli tencere ve kepçe.
- Sağa-sola salınan, **tek dokunuşla** o anki konumundan inen, açılıp kapanan delikli kepçe (kevgir ağzı).
  Kepçenin her parçası gerçek bir çarpıştırıcıdır; yakalama yalnızca topçukların gerçek konumundan hesaplanır.
- Hibrit tencere: 30 topçukla başlar, yakalanmayanlar korunur, `add = min(36-remain, max(6, 24-remain))`
  ile yenilenir, hafif fiziksel karıştırma (impuls) uygulanır, yer yoksa topçuklar sıraya alınır.
- İki yağ: Normal (yük 1, hasar 1) ve Büyük (yük 2, tek atışta 3 hasar). Kapasite 7.
- Chapter 1 **Menemen** (6 dalga + Dev Domates 24 HP) ve Chapter 2 **Patates Kızartması**
  (6 dalga + Patates Kral 36 HP), GDD dalga tabloları, tarif sayaçları, servis sonucu.
- 6 normal düşman (domates, biber, yumurta, patates, zırhlı patates, tuz) + küçük domates minyonu + 2 boss.
- 16 koşu içi yetenek, dalga 1/3/5/6 sonunda 3 kartlık seçim, koşu başına 1 ücretsiz yeniden seçim.
- 6 kalıcı geliştirme hattı (GDD §12 maliyetleri ve değerleri), bahşiş ekonomisi, 1–3 yıldız, ilk servis bonusu,
  kısmi başarısızlık ödülü, chapter açılımı ve tekrar oynama.
- Sade restoran ana menüsü (OYNA/DEVAM ET, TARİFLER, GELİŞTİR, MAĞAZA, AYARLAR), oyun içi eğitim ipuçları,
  duraklatma, sonuç ekranı, ses/müzik/titreşim/düşük hareket/animasyon hızı ayarları.
- Sürümlü + sağlama toplamlı + yedekli kayıt, dalga başı checkpoint ve güvenli devam.
- Çevrimdışı service worker, `AdService` / `PurchaseService` soyutlamaları (tarayıcıda "unavailable").
- Özgün pixel art (30 PNG) ve sentez ses efektleri + döngüsel müzik (15 WAV), hepsi `tools/gen-assets.mjs` ile üretildi.
- Otomatik testler: birim/entegrasyon (Node), tohumlu toplu simülasyon, Playwright uçtan uca test.

### GDD'den sapmalar ve tasarım varsayımları (tamamı veri dosyasında tek yerden değiştirilebilir)

| Konu | GDD | Uygulama | Gerekçe |
|---|---|---|---|
| Tencere tabanı | Belirtilmemiş | Kavisli (ortası derin, kenarlar 120 px yüksek) tencere tabanı | Düz tabanda topçuklar eşit yayılıyor ve zamanlama önemsizleşiyordu (rastgele dokunuşla da 5–7 yük). Kavisli tabanda topçuklar ortada toplanır; kenarda 0–2, ortada 5–7 yük fiziksel olarak yakalanır. |
| Kepçe ağız yarıçapı | "Kapma collider geometrisi ayarlanır" | %100 genişlikte 44 px (oyun birimi); Kepçe Genişliği upgrade'i ve Geniş Kepçe yeteneği bu yarıçapı ölçekler | Ölçüm: iyi zamanlamada ~6,6 yük, rastgele dokunuşta ~3,4 yük. |
| Kepçe süreleri | 2,0 sn salınım; 1,2–1,6 sn iniş/kapanma/çıkış | Salınım 2,0 sn; iniş 0,50 + kapanma 0,37 + kaldırma 0,60 + bekleme 0,13 = **1,60 sn**; sonra 0,40 sn görsel geri dönüş | Kaldırma eğrisi yerçekiminden yavaş fren yapar; aksi halde topçuklar tepe noktasında kepçeden fırlıyordu. |
| Salınım genişliği | Erişilebilir genişliğin %80'i | `min(%80, duvara çarpmadan açık kepçenin sığdığı genişlik)` → temel kepçede ≈ %74 | Açık kepçe kanatlarının tencere duvarına girmemesi için. |
| Kapasite aşımı | "Alabildiği kadar" + kapasite | Kepçedeki topçuklar alttan üste sayılır; kapasiteyi aşan en üstteki topçuklar **fiziksel olarak tencereye geri dökülür** | Kapasite birimi ile topçuk adedi ayrı tutulur; rastgelelik yok. |
| Sağlam Kenar | "Fiziksel kenar +%10" | Kepçe kenar dudağının yüksekliği yarıçapın %30'u → %40 → %50; kaldırma sırasında hafif sarsıntı (±3 px) | Kenarın gerçekten dökülmeyi azaltması için kaldırmada hafif fiziksel salınım var. |
| Küçük domates minyonu | HP belirtilmemiş | 2 HP, normal domates hareketi, `tomato` tarifine sayılır, %80 ölçek | GDD: minyonlar tarifte tanımlıysa sayılabilir. |
| Dev Domates teması | "Boss için özel temas … olabilir" | 1 hasar + x=0,55'e güvenli geri çekilme, tur başına tek temas | Boss sahadan çıkmamalı. |
| Patates Kral teması | 2 HP hasar + geri çekilme | 2 hasar + x=0,60'a geri çekilme | Geri çekilme konumu varsayım. |
| Patates Kral ilk hareket | "Alpha testinde ayarlanır" | Hızlanmadan önce tek sayılı hareket fırsatlarında 1 adım (iki turda bir); %50 altında her tur 1 adım | GDD'deki örnek. |
| Dev Domates savunması | "Her üçüncü kendi aksiyonunda, ön uyarıdan sonra" | 2., 5., 8.… aksiyonda uyarı ("!"), 3., 6., 9.… aksiyonda savunma; savunma ilk gelen vuruşta 1 hasar emer | Ön uyarının bir tur önceden okunabilmesi için. |
| Dev Domates çağırma | Eşikte iki minyon, hareket eylemiyle | Çağırma o turun hareketinin yerine geçer; aktif düşman sınırı 8 | — |
| Tava Patlaması "yakına alan hasarı" | Yarıçap yok | 0,22 normalize yarıçaptaki tüm canlılar; kimse yoksa en yakın tek canlı | Kart hiçbir zaman etkisiz kalmasın. |
| Sos Sıçraması / Tava Yankısı "yakındaki" | Mesafe yok | En yakın canlı(lar), mesafeden bağımsız | Aynı gerekçe. |
| Atış sayaçları | "Her N. normal atış" | Koşu boyunca devam eden sayaçlar (tur başında sıfırlanmaz); geçici Güçlü Yağ ve kalıcı Atış Ustalığı ayrı sayaçlar | GDD: "sayaçlar birbirinden ayrı tutulur". |
| Tava Ustalığı | "Her N öldürmede sonraki salvolara +1; tur sayacı çift ödül üretmez" | Koşu boyu öldürme sayacı; turda en fazla 1 bonus yağ, artan sayaç devreder | — |
| Boş yakalama | ALPHA varsayımı | 1 normal "güvence damlası" (bonus, tencereden sayılmaz) | GDD önerisi aynen. |
| Kuyrukta hedef kalmazsa | "Mermi kuyruğu güvenle kapanır" | Kalan topçuklar harcanmaz ve kaybolur (tencereye dönmez) | Tencere zaten yenileniyor; tekrar sayım riski yok. |
| Boss ölümü | Anında zafer | Kalan mermiler de atılmaz; düşman eylemi/temas yok; sonuç tek kez | — |
| Siparişi bırakma | Belirtilmemiş | Duraklatma → "Siparişi bırak" = yenilgi, kısmi bahşiş formülü uygulanır | — |
| Checkpoint | "Son tutarlı wave checkpoint" | Her dalganın ilk kepçe turu başında snapshot; devam edilince o dalganın başı | Dalga içi ilerleme kasıtlı olarak saklanmaz → çift öldürme/ödül imkânsız. |
| Spawn | x≈0,90, y≈0,2–0,8 | x ∈ [0,86; 0,93], y ∈ [0,2; 0,8], en az ≈0,16 ayrım (yumuşatmalı) | HP barları üst üste binmesin. |
| Hedefleme "hız" | Belirtilmemiş | Biber 2, normal 1, zırhlı patates 0,5, Patates Kral 0,5 → hızlanınca 1 | — |
| Fizik motoru | Phaser 3 + Matter.js | Phaser 3.90 (sunum) + **bağımsız matter-js 0.20** (yalnızca tencere) | Aynı fizik kodu Node testlerinde başsız çalışabilsin; 60 Hz sabit adım, 3 alt adım. |
| Yatay tutma | "Dikey tut örtüsü" | Dokunmatik cihaz yatay + kısa yükseklikte örtü; masaüstünde ortalanmış portrait çerçeve | Masaüstü testi engellenmesin. |

### Değiştirilen sayılar
GDD tablolarındaki **hiçbir HP, dalga kompozisyonu, tarif hedefi, bahşiş, yetenek değeri veya upgrade maliyeti
değiştirilmedi.** Yalnızca GDD'nin açıkça "ayarlanır" dediği kepçe/tencere geometrisi yukarıdaki gibi belirlendi.

### Bilinen denge durumu
Simülasyonlar GDD sayılarıyla oyunun kolay olduğunu gösteriyor (ayrıntı: TEST_PLAN.md → Denge gözlemleri).
Sayılar bilinçli olarak korunmuştur; önerilen ayar seçenekleri TEST_PLAN.md'de listelenmiştir.

### Teknik notlar
- Çevrimdışı önbellek `ignoreVary` ile eşleşir (önizleme sunucusunun `Vary: Origin` başlığı modül betiklerinin
  önbellekten açılmasını engelliyordu; E2E testinde yakalandı ve düzeltildi).
- Ortak açılış `src/boot.js`; `src/main.js` yerel/itch.io derlemesi, `src/main.artifact.js` claude.ai önizleme
  derlemesi (Phaser/matter-js CDN'den, aynı oyun kodu).
- Uzun bilgi başlıkları ekran genişliğine sığacak şekilde ölçeklenir (dar ekranda taşma düzeltildi).
