# Ladle Master V1.5 — Phase 06 Raporu (Monetizasyon ve etkinlik uyumu)

Tarih: 12 Aralık 2026 · Temel: Phase 05 (commit `3ba8b3e`, `LadleMaster_V1.5_Phase05_Source.zip` sha256 `5fdbcff0…f08f`) · Durum: **CONDITIONAL — kod hazır; gerçek ürün kurulumu, 5 yeni AdMob ID'si ve gerçek cihaz satın alma testi eksik.** Phase 07 başlamadı.

## 0. Kullanıcı kararları (bu faz başında)

| Konu | Karar |
|---|---|
| Yılbaşı Mutfağı | **Kapalı kalsın** (`enabled: false`, tarihler 24.12.2026–08.01.2027 değişmedi) |
| 5 yeni ödüllü AdMob birimi | **Henüz yok** → test/demo birimde kaldı |
| Play ürün kimlikleri | **Önerilen ID'ler kullanılsın**, Play Console'da aynı adlarla açılacak (liste §2) |

## 1. Yapılanlar

| Alan | Dosya | Değişiklik |
|---|---|---|
| Önemli bulgu | — | V1.4.9 kaynağındaki `PurchaseService`, projede **hiç kurulu olmayan** `cordova-plugin-purchase` eklentisine bağlıydı: yayınlanmış sürümde gerçek satın alma hiç çalışmıyordu (her şey "Play sürümünde / kapalı"). Bu yüzden "mevcut billing'i koru" yerine gerçek entegrasyon kuruldu |
| Native Play Billing | `android/.../GameBillingPlugin.java` (yeni), `MainActivity.java`, `app/build.gradle` | Yerel Capacitor eklentisi `GameBilling`, **Play Billing Library 8.0.0** (yalnız uygulama içi ürün, abonelik yok). `initialize`, `getProducts` (yerel fiyat), `purchase`, `finish` (acknowledge / consume), `queryPurchases`, `purchasesUpdated` olayı. Bekleyen ödeme desteği açık (`enablePendingPurchases`) |
| Satın alma adaptörü | `src/platform/PurchaseService.js` (yeniden yazıldı), `src/platform/StoreFlow.js` (yeni) | Sıra her zaman: **token başına tek grant → kaydet → acknowledge/consume.** `pending`, `cancelled`, `failed`, `owned`, köprü hatası → hiçbir şey verilmez. Uygulama kapalıyken tamamlanan (ör. bekleyen ödeme onaylandı) satın alma, menü açılışında **bir kez** teslim edilir. Uygulama açıkken onaylanan bekleyen ödeme `purchasesUpdated` ile teslim edilir. Web/standalone: fiyat yok, satın alma yok |
| Ürün kataloğu | `src/data/v15/store_p06.json` (yeni), `monetization.config.js` | 13 görünür ürün + 1 eski gizli ürün (§2). **Fiyat kodda yok**: oyun yalnız Google Play'in döndürdüğü yerel fiyatı gösterir; USD değerleri yalnız onay için aday |
| Satın alma kuralları | `src/systems/Store.js` (yeni), `Monetization.js` | Kalıcı ürün bir kez (başka token ile ikinci kez gelirse yalnız kaydedilir). Tüketilebilir bahşiş/malzeme paketleri oyuncunun ilerlemesine göre ölçeklenir (kumbara/görev ödülleriyle aynı `scaled`). Enerji paketleri kapasiteyi aşabilir. Kozmetik paketlerinde sahip olunan parça bahşişe döner |
| Geri yükleme | `Store.reconcile`, `Monetization.restorePurchases` | Google Play'in listesi: **onaylanmamış** satın alma = tam teslim (bir kez) + finish; **onaylanmış** kalıcı ürün = yalnız hak + kozmetik geri gelir (Başlangıç Paketi'nin tek seferlik kaynakları tekrar verilmez). **Geri yükleme artık hak silmiyor**: boş/eksik liste (başka hesap, ağ) eski reklamsız hakkını kaldırmaz. İade iptali sunucu gerektirir (açık kalan) |
| Başlangıç Paketi | `store_p06.json` | Menemen chapter 3 açılınca (L2 geçilince) görünür, tek seferlik, yapay geri sayım yok |
| Şef Gelişim Paketi | `Store.js`, `CosmeticShop.shopGrowth` | Tek seferlik; 12 bölüm bitirme ödülü, **geriye dönük** (paketten önce bitmiş bölümler hemen alınabilir), her ödül bir kez; 12. ödülde Büyücü Şef kıyafeti. Ana ekrandaki Mağaza butonunda ve Gelişim sekmesinde yalnız alınabilir ödül varsa nokta |
| Reklamsız | `Monetization.interstitialDue` (değişmedi) | Kalıcı; yalnız geçiş reklamı kalkar, ödüllü reklamlar isteğe bağlı kalır. Eski `remove_ads` hakkı korunur |
| Mağaza ekranı | `src/scenes/CosmeticShop.js` | Sekmeler: **Kozmetikler** (altınla, değişmedi) · **Paketler** (Teklifler / Bahşiş / Enerji / Malzeme / Kozmetik / Sezon; boş grup gösterilmez) · **Gelişim**. Her üründe içerik satırı ve Google Play fiyatı; mağazada kurulmamış ürün "Mağazada yok", web'de "Play sürümünde" (kapalı). Satın alma sonucu mesajı: tamamlandı / zaten işlendi / ödeme bekliyor / iptal / tamamlanmadı. SATIN ALIMLARI GERİ YÜKLE. Eski `openShop('gold' / 'premium')` çağrıları yeni sekmelere gider. MenuScene'deki kullanılmayan eski mağaza kodu kaldırıldı |
| Reklamlar | `monetization.config.js`, `GameAdsPlugin.java` | Toplam 10 yerleşim: mevcut 5 production birimi **aynen** (revive, bahşiş +%40, kart yenileme, enerji +10, geçiş); 5 yeni ödüllü yerleşim (PatrolDouble, QuickPatrol, DailyGiftDouble, DungeonEntry, BossEntry) ID gelmediği için **yalnız test/demo**, production derlemesinde "unavailable". ID'ler gelince tek adımda canlıya alınacak şekilde not ve tutarlılık testi eklendi (JS ↔ Java) |
| Etkinlik uyumu | `EventManager`, `winter_fest_2027.config.json` (değişmedi) | Yılbaşı Mutfağı yapılandırması, tarihleri ve kayıtları korunur; karar gereği kapalı. Etkinlik para birimi satılmaz (`purchasable: false`, hiçbir ürün kar tanesi vermez). **Yılbaşı Paketi 2027** yalnız etkinlik aktifken görünür; etkinlik kapalı olduğu için şu an hiç görünmez. Etkinlik savaşları V1.5 kayıt v12 ve ortak motorla çalışıyor (winterfest-smoke) |
| Test kancaları | `src/boot.js` | Yalnız test derlemesinde `__KEPCE__.billing` / `storeFlow` (mock köprü için) |
| Dokümantasyon | `README_RELEASE.md` | Play Billing kurulum ve test notları |

Kayıt: yeni alan `save.iap.growthClaimed` (mevcut `iap` nesnesinin içinde, varsayılanı boş); **dataVersion 12 değişmedi**, migration gerekmedi. Yeni asset yok.

## 2. Play Console'da açılacak ürünler (kullanıcı onayına sunulan adaylar)

Hepsi **uygulama içi ürün** (abonelik değil). Kimlikler birebir aynı olmalı. Fiyatlar aday; oyun Google Play'deki fiyatı gösterir.

| Ürün ID | Tür | Grup | Aday USD | İçerik (aday) |
|---|---|---|---|---|
| `starter_pack` | kalıcı (bir kez) | Teklif | 1.99 | 1500 bahşiş, 40 malzeme, 30 enerji · L2 sonrası görünür |
| `chef_growth_pack` | kalıcı | Teklif | 4.99 | 12 bölüm ödülü (toplam ~303.700 bahşiş, 610 malzeme, 250 enerji, 5 mühür) + Büyücü Şef |
| `remove_ads` | kalıcı | Teklif | 2.99 | Geçiş reklamı yok (mevcut ID) |
| `tip_pack` | tüketilebilir | Bahşiş | 0.99 | 25 × bahşiş birimi: L3 1.750 · L30 3.825 · L60 10.600 · L120 70.050 |
| `tip_pack_medium` | tüketilebilir | Bahşiş | 2.99 | 90 × birim: L3 6.300 · L60 38.160 · L120 252.180 |
| `tip_pack_large` | tüketilebilir | Bahşiş | 4.99 | 170 × birim: L3 11.900 · L60 72.080 · L120 476.340 |
| `energy_pack_small` | tüketilebilir | Enerji | 0.99 | 40 enerji |
| `energy_pack_medium` | tüketilebilir | Enerji | 1.99 | 100 enerji |
| `energy_pack_large` | tüketilebilir | Enerji | 3.99 | 240 enerji |
| `parts_pack` | tüketilebilir | Malzeme | 1.99 | 120 malzeme (bölüme göre ×; L120: 450) + 2 boss mührü |
| `cosmetic_pack_pirate` | kalıcı | Kozmetik | 1.99 | Korsan Şef + Korsan Şapkası |
| `cosmetic_pack_royal` | kalıcı | Kozmetik | 2.99 | Kraliyet Mutfağı + Altın Kepçe + Mutfak Kralının Tacı |
| `winter_fest_pack_2027` | kalıcı | Sezon | 2.99 | 4000 bahşiş, 60 malzeme, 60 enerji · yalnız etkinlik aktifken |
| `apron_cosmetic` | kalıcı | (gizli) | — | Eski kimlik; satılmaz, yalnız uyumluluk için tanınır |

Bahşiş birimi = oyuncunun en ileri geçtiği aşamanın temel bahşişi (L1 60 → L120 2.802).

## 3. Kabul kriterleri

| Kriter | Sonuç | Kanıt / not |
|---|---|---|
| Gerçek test satın alma success / pending / cancel / duplicate / restore | **NOT RUN** (gerçek) · **PASS** (mock) | Gerçek Google Play testi için Play Console ürünleri + lisans test hesabı + cihaz gerekir; yapılmadı. Aynı akış **mock köprüyle** birim testi ve tarayıcı smoke'unda doğrulandı (gerçek doğrulama sayılmaz) |
| Eski no-ads hakkı | **PASS** | Eski kayıttaki `remove_ads` boş/eksik geri yüklemede silinmiyor; geçiş reklamı yok, ödüllü reklam çalışıyor (test 4) |
| Reklam callback ve fail | **PASS** (birim) | Doğrulanmamış / başarısız / iptal / bilinmeyen yerleşim → ödül yok (test 7, önceki faz testleri) |
| Limitler, ortak geçiş reklamı | **PASS** | 120 sn aralık, ödüllü sonrası 180 sn koruma, sonuç ekranı kapısı değişmedi (recovery149 + v1 + phase05 testleri) |
| 5 yeni gerçek rewarded ID | **CONDITIONAL** | Kullanıcı ID sağlamadı; test/demo birimde. Uydurma production ID yok |
| Mağaza kurulumu (ürünler) | **CONDITIONAL** | Ürünler Play Console'da açılmadı; açılmayan ürün oyunda "Mağazada yok" görünür, satın alınamaz |
| Etkinlik: mevcut tarih/ilerleme, bağımsız ekonomi, TR/EN | **PASS** | Config, tarih ve kayıt değişmedi; kar tanesi satılmıyor; sezon paketi yalnız aktif etkinlikte; winterfest-smoke §5 |
| Android derleme | Bkz. §5 | Debug APK (yalnız derleme doğrulaması, teslim dosyası değil). Test AAB üretilmedi: imzalama ve gerçek ürünler olmadan anlamlı değil |
| iOS / App Store | **NOT RUN** | JS adaptörü platformdan bağımsız (`GameBilling` arayüzü); iOS eklentisi yazılmadı, iddia edilmiyor |

## 4. Gerçek test çıktısı

```
npm test                              → tests 212 · pass 212 · fail 0
node --test v15phase06.test.mjs       → tests 8 · pass 8 · fail 0
v15-phase06-smoke (TR 360x640, EN 360x640, TR 412x915; MOCK billing köprüsü) → ALL PASS (30 kontrol)
  web: fiyat yok, satın alma kapalı · yerel fiyat (₺34,99) · pending/cancelled/failed: 0 grant, 0 finish ·
  success: 1 grant (+3.825 bahşiş @L30) + consume · Gelişim Paketi: 1. bölüm bir kez ·
  kapalıyken biten satın alma: bir kez (+40 enerji), ikinci senkronda 0 · hata yok
./gradlew :app:compileDebugJavaWithJavac → exit 0 (Billing 8.0.0 ile)
```

## 5. Regresyon ve teslim

| Kontrol | Sonuç |
|---|---|
| `npm test` (tüm birim testleri) | **PASS** 212/212 |
| `v15-phase06-smoke` (test derlemesi, MOCK billing köprüsü) | **PASS** 30/0 |
| `v15-phase05` / `04` / `03` / `02` / `01` smoke | **PASS** 61/0 · 34/0 · 64/0 · 33/0 · 15/0 |
| `resume-smoke`, `first-run-smoke`, `v1-ui-smoke` | **PASS** |
| `recovery-smoke` (release derlemesi; eski Altın/Premium sekme çağrıları dahil) | **PASS** 13/0 |
| `winterfest-smoke` (eventdebug derlemesi) | **PASS** `ok: true`, hata yok |
| Android `:app:compileDebugJavaWithJavac` ve `:app:assembleDebug` | **PASS** exit 0; birleşik manifestte `com.android.vending.BILLING` var. APK yalnız derleme doğrulaması, teslim edilmedi; cihazda çalıştırılmadı |
| Standalone `file://` TR/EN | **PASS** canvas var, konsol hatası yok |
| Source ZIP temiz açma (`npm ci`, `npm test`, `npx vite build`) | **PASS** ci 0 · tests 212/212 · build 0 |
| Gerçek Google Play satın alma, gerçek AdMob, gerçek cihaz | **NOT RUN** |

Ekran görüntüleri: `tests/e2e/screenshots/v15p06/` (web paketleri, mock fiyatlı bahşiş, bekleyen ödeme mesajı, satın alma sonrası, Gelişim, etkinlik sekmesi, ana ekran).

## 6. Açık kalanlar

1. **Play Console:** §2'deki ürünleri aynı ID'lerle aç, fiyatları belirle, lisans test hesabıyla dahili test kanalında gerçek test satın alma (success / pending — "yavaş test kartı" / cancel / restore / yeniden kurulum) yap. Bu yapılmadan satın alma "çalışıyor" sayılmamalı.
2. **5 yeni AdMob ödüllü birimi:** ID'ler geldiğinde `monetization.config.js → units` ve `GameAdsPlugin.adUnit` aynı anda güncellenmeli (test bunu kontrol eder).
3. **Sunucu doğrulaması yok:** satın alma imzası/sunucu kontrolü ve iade (Voided Purchases) iptali yapılmıyor; hileli istemciye karşı koruma sınırlı. Tüketilebilir ürünler yalnız yerel kayıtta; cihaz değişiminde geri gelmez (Google Play tüketilmiş ürünü listelemez). Kalıcı haklar ve kozmetikler geri yüklenir.
4. Kozmetik paketleri altınla da alınabilen mevcut kozmetiklerden oluşuyor (yeni asset yok); sahip olunan parça bahşişe döner. Ayrı/özel premium kozmetik istenirse asset işi gerekir.
5. Paket miktarları adaydır (özellikle L120'de bahşiş paketleri büyük sayılar veriyor); Phase 07 merkezi dengede kalibre edilmeli.
6. Yılbaşı Mutfağı kapalı. Açılması istenirse yalnız `enabled: true` yeterli; Yılbaşı Paketi o zaman etkinlik süresince görünür.
7. Gerçek cihazda performans, AdMob ve satın alma testleri yapılmadı.

## 7. Kısa manuel test önerileri

1. Tarayıcıda (standalone): Mağaza → Paketler: fiyat yok, butonlar "Play sürümünde" kapalı.
2. Mağaza → Gelişim: paket yokken ödüller "Paket gerekli"; bitmemiş bölümler "Kilitli".
3. Android dahili test: lisans test hesabıyla `tip_pack` al → bahşiş bir kez artar; uygulamayı kapat/aç → tekrar artmaz.
4. "Yavaş test kartı" ile bekleyen ödeme: hiçbir şey verilmez; onaylanınca menüde "Satın alman teslim edildi".
5. `remove_ads` al, uygulamayı silip kur → Geri yükle: reklamsız geri gelir.

## 8. Teslim dosyaları

- `release/LadleMaster_V1.5_Phase06_Source.zip` — kaynak (Android projesi dahil), testler, dokümanlar, ekran görüntüleri (599 dosya; node_modules, build çıktısı, APK, keystore, `local.properties`, şifre yok)
- `release/LadleMaster_V1.5_Phase06_Standalone.html` — tek dosya tarayıcı sürümü (satın alma ve reklam yok; test hook'u yok)
- `release/LadleMaster_V1.5_Phase06.sha256`
- AAB/APK teslim edilmedi. Önceki fazların ZIP'leri değiştirilmedi.
