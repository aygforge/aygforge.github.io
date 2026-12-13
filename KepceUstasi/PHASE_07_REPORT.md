# PHASE 07 RAPORU — Final denge, QA ve yayın adayı (V1.5.0 · VC19 · RC1)

- Başlangıç: `77c5681` (Phase 06). Dal: `ccr-7f1e58ef-ivufd8`.
- Durum: **RELEASE CANDIDATE — CONDITIONAL.** Otomatik testler ve simülasyonlar geçti; gerçek cihaz oynanışı, native
  reklam ve gerçek Play Billing testleri **NOT RUN** (kullanıcıya ait). AAB **imzasız** — yüklenebilir olduğu iddia edilmez.
  Mağazaya yükleme yapılmadı; ayrıca kullanıcı onayı gerekir.

## 1. Yapılanlar

### 1.1 Kariyer simülasyonu (yeni, `tests/sim/career.mjs`)
Ücretsiz, reklamsız oyuncu; yalnız gerçek sistemler: gerçek savaş (RunController + Matter.js, `simlib`), `applyStageResult`,
enerji (harcama/yenilenme/rütbe kapasitesi), Bahşiş Kumbarası, 28 gün hediye, görev + aktivite sandıkları, bölüm/milestone
ödülleri, zindan ve Boss Mutfağı ücretsiz girişleri, ana gelişim, uzmanlıklar, ekipman. Sanal saat; reklam/satın alma yok.
Profiller: casual (1 oturum × 15 dk, mod yok), regular (2 × 17 dk), active (3 × 22 dk); savaş ≈ 2,5 dk sayılır.
Nişan politikası `average` (σ=8): elle ayarlanmış Menemen'de 11–16 savaş verdiği için kalibrasyon oyuncusu seçildi
(`good` politikası Menemen'i 10–11 savaşta bitiriyor → insan oyuncudan güçlü).

### 1.2 Bulgu (kalibrasyondan önce)
Regular oyuncu **120 level'ı 17 günde, 121 savaşta** bitiriyordu: bölüm 2–12'nin her biri tam 10 savaş, 0 yenilgi;
savaşlar 25–40 sn (oyuncu her şeyi eziyor). Hedef (plan §3.1) 275–385 savaş. Ek bulgular (prob ölçümleri):
- Yalnız düşman HP'si ile yetişmek ×8–18 HP gerektiriyor ve duvar savaşlarını 4–9 dk'ya uzatıyor; oyuncunun hasar
  gelişimi savaş süresini çok az kısaltıyor (×1 HP'de max-stat 73 sn, ep12 kaydı 81 sn).
- Temas hasarı tek başına etkisiz (×25'te bile geç bölümler 3/3 kazanılıyor) — can havuzu çok büyük.
- Maliyet artışı tek başına etkisiz (ılımlı HP'de 1.03 maliyet büyümesinde bile bölüm başına 10 savaş).

### 1.3 Merkezi kalibrasyon (sabit veri, oyuncu gücüne asla bakmaz) — `src/data/v15/economy_v15.json`
| Kol | Değer | Etki |
|---|---|---|
| `difficulty.episodeHpMult` | ep2 5 · ep3 5.5 · ep4 5.1 · ep5 9 · ep6 7 · ep7 7.3 · ep8 8.2 · ep9 8 · ep10 7 · ep11 6.5 · ep12 5 | L11–L120 normal düşman + final HP (bölüm içi dalga şekli korunur) |
| `difficulty.episodeDmgMult` | ep2 1.1 → ep12 2.1 (+0.1/bölüm) | düşman temas hasarı (kesir tam taşınır); Can/Zırh'ı geç oyunda anlamlı kılar |
| `difficulty.episodeFinalMult` | ep12 ×0.7 | L115/L120 finalleri (final boss 100+ savaşlık duvar olmasın) |
| `difficulty.episodeRecPowerMult` | ep2 3.56 … ep12 1.74 | yalnız gösterilen **önerilen Şef Gücü** (kariyer sim'inin gerçek geçiş gücü × 0.95) |
| `mainUpgrades.cost.midGrowth/midFrom/midTo` | 1.04 / 12 / 45 | L13+ ana gelişim fiyatı × 1.04^(min(L,45)−12), en fazla ≈ ×3.6 |

- **Menemen L1–L10 değişmedi** (tablo, düşmanlar, maliyetler L1–12 aynı; birim testle korunuyor).
- Bölüm çarpanı ve hasar adımı story aşamasından türeyen tüm modlara geçer: Tarif Mücadelesi (kendi zorluk hasarıyla
  çarpılır), Kazan Kulesi, Boss Mutfağı. Zindanlar (Menemen/Patates tabanı) değişmedi.
- Kod: `stages.js` (`difficultyMult`, yeni `finalDifficultyMult`, `rules.dmgMult`, `baseRecommendedChefPower`),
  `modeStages.js` (`fromStage` kuralı taşır), `MainUpgrades.js` (sınırlı orta büyüme).

### 1.4 QA / RC
- **Kayıt:** bozuk ana kayıt artık sessizce kaybolmuyor — ham veri bir kez `kepceUstasi.save.v1.corrupt`
  anahtarına karantinaya alınır (asla üzerine yazılmaz), yedekten açılır; yedek de yoksa yeni kayıt başlar ama ham veri
  korunur (`SaveService._quarantine`).
- **Sürüm:** `APP_VERSION V1.5.0`, `versionName 1.5.0`, **`versionCode 19`** (yayımlanan en yüksek VC18 = V1.4.9),
  package.json 1.5.0. Paket `com.aygforge.ladlemaster` aynı.
- Yeni testler: `tests/unit/v15phase07.test.mjs` (7 test), `tests/e2e/v15-phase07-smoke.mjs`,
  `tests/sim/acceptance07.mjs`, `tests/sim/career.mjs`. Ham sonuçlar: `reports/v15p07/*.json`.

## 2. Kariyer sonuçları (son config, gerçek çıktı)

| Profil (seed) | Toplam savaş | Gün | Takılma | Ep1 | Ep2 | Ep3 | Ep4 | Ep5 | Ep6 | Ep7 | Ep8 | Ep9 | Ep10 | Ep11 | Ep12 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Önce: regular (1) | 121 | 17 | hayır | 11 | 10 | 10 | 10 | 10 | 10 | 10 | 10 | 10 | 10 | 10 | 10 |
| regular (1) | **277** | 39 | hayır | 11 | 21 | 11 | 11 | 14 | 11 | 29 | 13 | 35 | 47 | 11 | 63 |
| regular (2) | **320** | 45 | hayır | 16 | 18 | 11 | 11 | 11 | 22 | 28 | 11 | 41 | 25 | 25 | 101 |
| active (1) | 638 | 32 | hayır | 12 | 29 | 28 | 41 | 14 | 42 | 57 | 11 | 39 | 103 | 20 | 242 |
| casual (1) | 620 | 104 | hayır | 15 | 34 | 37 | 23 | 25 | 45 | 32 | 62 | 46 | 136 | 10 | 155 |

- Regular toplamları **275–385 hedefinde**; dört profil de 120'yi bitirdi, hiçbiri 30 gün takılmadı → **ücretsiz/reklamsız
  ana ilerleme mümkün**.
- Bölüm başına dağılım hedef bantta değil: dalgalı (kolay bölüm → duvar bölüm). Ep10 ve ep12 (L120 final boss) active ve
  casual için uzun duvar. Active/casual'da savaş başına gelir (günlük kaynaklar sabit) daha düşük olduğu için toplam savaş
  daha yüksek — gün olarak casual 104, active 32, regular 39–45 gün.
- Simüle savaş süresi (yenilgiler dahil ortalama): ep1 73–84 sn, ep2–12 108–219 sn (önce 25–40 sn).
- Gelir payı (regular): kumbara 17–19 %, görev 24–26 %, story 13–16 %, farm 9–11 %, boss 8–9 %, bölüm ödülü 7–9 %,
  zindan 5 %, hediye 3–5 %, milestone 3–4 %, Boss Mutfağı 3–4 %. Plan hipotezinden (story 45 %) farklı: savaş sayısı arttığı
  için zamana bağlı kaynaklar baskın. Mücadele modu sim'de oynanmıyor.

## 3. Kabul örnekleri (`tests/sim/acceptance07.mjs`, `average` nişan, gerçek çıktı)
- **Menemen geliştirmesiz:** L3 4/6, L5 4/6, L8 1/6, L10 0/6 → zor. **Dengeli** (ana 8/8/8, ekipman +2): L3 6/6, L5 6/6,
  L8 3/6, L10 3/6 → zafer mümkün.
- **Aynı 60 ana seviye, ep3 başı (L21/L23/L25):** yalnız Hasar 6/6 · 6/6 · 4/6 (32–96 sn, hızlı ama ince marj);
  yalnız Can 6/6 · 0/6 · 0/6 (98–150 sn, uzun dayanıyor, DPS duvarını geçemiyor); dengeli 6/6 · 5/6 · 0/6.
  Farklı tradeoff var; ancak bu aşamada **yalnız Can açıkça zayıf** (bkz. §6).
- **Kart seçimi (L23/L25):** odaklı hasar build 6/6 · 3/6, ilk teklif 6/6 · 3/6, sustain 6/6 · 2/6, rastgele 6/6 · 1/6 →
  iyi kombinasyon faydalı. Kart sınırları (`LIMITS` 30/40/3/12/3) ve tek kullanımlıklar birim testte; limitsiz tetikleme yok.
- **Örnek kayıtlar:** ep1 sonu (güç 361) L10 3/3 · ep6 sonu tahmini kayıt (1400) L60 0/3 · ep12 sonu tahmini (2533) L120 1/3
  · **max stat** (ana 200×3, efsanevi +20, uzmanlık 6; güç 3765, can 81, zırh %48, hasar +%1000) L120 **3/3** (ort. 305 sn).
- **Sınırlar (birim test):** ana 0–200 kenetli, ekipman 0–20, kapasite ≤ 15, tüm ödül tabloları sonlu ve negatif değil
  (60 bölüm, 45 milestone, 28 hediye, görevler, yıldız/kule ödülleri, Gelişim Paketi).

## 4. Kabul kriterleri

| Kriter | Sonuç |
|---|---|
| Merkezi ekonomi kalibrasyonu, erken/orta/geç/endgame örnekleri | **PASS (sim)** — §2–3; bölüm başı dağılım hedef bandında değil (§6) |
| 120 chapter, 180 challenge, 100 kule, 6 zindan zorluğu, 12 Boss Mutfağı config doğrulaması | **PASS** (birim test, hepsi kurulur ve geçerli) |
| Kayıt migration (V1.4.9 örneği → v12), tekrar açılış ×3, bozuk kayıt | **PASS** (birim + phase01 browser smoke) |
| Offline zaman (1 hafta: enerji kapasite, taşma korunur, kumbara 12 sa sınırı, günde tek hediye) | **PASS** (birim) |
| TR/EN taşma (360×640, 26 ekran ×2 dil) | **PASS** (v15-phase07 smoke) |
| Mobil performans | **PASS (gösterge)** — headless ~60 fps; gerçek cihaz **NOT RUN** |
| Mevcut oyun ve reklam regresyonu (browser) | **PASS** — tüm smoke'lar §5 |
| Ücretsiz/reklamsız ana ilerleme mümkün | **PASS (sim)** — 4 profil 120'yi bitirdi, takılma yok |
| Geliştirmesiz Menemen'de zorluk, dengeli sonrası zafer | **PASS (sim)** |
| Hasar/Can yollarının farklı tradeoff'u | **PARTIAL** — farklı profiller; yalnız Can orta oyunda zayıf |
| İyi kart kombinasyonu faydalı, limitsiz tetikleme yok | **PASS** (sim + birim) |
| Episode 1/6/12 ve max stat örnekleri, stat/ödül sınırları | **PASS** (§3) |
| VersionCode > yayımlanan en yüksek (18) | **PASS** — 19 |
| Mevcut paket + doğru imza | **CONDITIONAL** — paket aynı; AAB **imzasız** (imza anahtarı yok, istenmedi) |
| Gerçek cihazda manuel oynanış, native reklam ve IAP testi | **NOT RUN** (kullanıcı) |
| Mağazaya yükleme | **NOT RUN** — ayrı kullanıcı onayı gerekir |

## 5. Gerçek test çıktısı (özet)
- `npm test`: **219/219 pass** (Phase 07 testleri dahil; zorluk/maliyet değişikliğine göre 5 eski test ölçekli değerlere
  çevrildi: v15phase01 AC06, v1 boss eşikleri ve acı biber hasarı, alpha05a soğan HP'si, v15phase03 kumbara/maliyet oranı,
  alpha04b önerilen güç taban değeri).
- Temiz açılmış Source ZIP (`npm ci && npm test && npx vite build`): ilk koşu 218/219 (1 test başarısız; çıktı
  kaydedilmediği için hangisi olduğu belirlenemedi — gerçek saate bağlı enerji testleri olası şüpheli), ardından iki tekrar
  **219/219**; build başarılı. **Aralıklı (flaky) bir test olabilir — açık madde.**
- Browser (`npm run build:test`): v15-phase07, 06, 05, 04, 03, 02, 01 smoke **ALL PASS**; resume, first-run, v1-ui PASS;
  recovery (`dist-release`) PASS (release derlemede `?dev=1` yok); winterfest (`build:eventdebug`) ok, hata yok.
- Standalone `file://` (tr-TR, en-US): canvas var, sayfa hatası yok.
- Android: `npx cap sync android` + `./gradlew bundleRelease -PproductionAds=true` başarılı;
  `release/LadleMaster_V1.5.0_VC19_RC1_PRODUCTION_ADS_UNSIGNED.aab` (imza dosyası yok, versionName 1.5.0, 5 production
  reklam birimi JS içinde, Google test birimi yok).

## 6. Açık kalanlar / bilinen sınırlamalar
1. **İmza:** AAB imzasız; kullanıcı mevcut upload anahtarıyla imzalamalı. Yüklenebilirlik doğrulanmadı.
2. **Gerçek cihaz:** oynanış hissi, performans, native AdMob (5 production birim + 5 yeni yerleşim test/demo birimde) ve
   gerçek Play Billing satın alma/geri yükleme test edilmedi.
3. **Play Console:** 14 ürün kimliği açılmalı (Phase 06 §2); 5 yeni ödüllü reklam birimi için production ID yok.
   Sunucu tarafı satın alma doğrulaması yok.
4. **Denge:** bölüm başına savaş dağılımı dalgalı (bazı bölümler 10–11 savaş, ep10/ep12 duvarları active/casual için
   100–240 savaş). Simülasyon gürültüsü yüksek (aynı config, seed'e göre ±%30). Gerçek oyuncu verisiyle
   `episodeHpMult` ince ayarı önerilir.
5. **Savaş süresi:** duvar savaşları 2–4 dk; max stat ile L120 ≈ 5 dk (sim). Kısa savaş için ileride düşman sayısı/dalga
   temposu kolu düşünülebilir.
6. **Yalnız Can yolu** orta oyunda zayıf; Can daha çok hasar adımı yüksek geç bölümlerde değer kazanıyor.
7. Temiz ZIP testinde bir kez görülen, tekrarlanamayan 1 test hatası (§5).
8. Yılbaşı Mutfağı kullanıcı kararıyla kapalı (tarihler değişmedi). Gelir payı plan hipotezinden farklı (§2).

## 7. Kısa manuel test önerileri (gerçek cihaz, kendi test cihazında, reklamlara tıklamadan)
1. V1.4.9 kaydı olan cihazda güncelleme: ilerleme, bahşiş, kozmetik ve reklamsız hakkı korunuyor mu.
2. L11–L13 ve L20: zor ama birkaç geliştirmeyle geçilebiliyor mu; önerilen Şef Gücü mantıklı mı.
3. Bir bölüm duvarında 20–30 dk oyna: savaş süresi ve ilerleme hissi.
4. Test hesabıyla bir ürün satın al → uygulamayı kapat/aç → tek teslim; geri yükleme.
5. Ödüllü reklam: test cihazında "Test Ad" etiketini doğrula; 120 sn geçiş aralığı ve ödüllü sonrası 180 sn koruma.

## 8. Teslim dosyaları
- `release/LadleMaster_V1.5_Phase07_Source.zip`, `release/LadleMaster_V1.5_Phase07_Standalone.html`,
  `release/LadleMaster_V1.5.0_VC19_RC1_PRODUCTION_ADS_UNSIGNED.aab`, `release/LadleMaster_V1.5_Phase07.sha256`
- SHA-256 değerleri `release/LadleMaster_V1.5_Phase07.sha256` dosyasında.
