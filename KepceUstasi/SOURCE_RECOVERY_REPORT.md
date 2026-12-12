# Ladle Master — PHASE 00 Source Recovery Report (V1.4.9 VC18)

Tarih: 11 Aralık 2026 · Dal: `recovery/v1.4.9-vc18` · Paket: `com.aygforge.ladlemaster`

## Sonuç: CONDITIONAL

Kod tarafında V1.4.1–V1.4.9 davranışı okunabilir kaynak modüllerinde yeniden oluşturuldu ve VC18 derlemesiyle
karşılaştırıldı. Kalan kod farkları yalnızca derleyici çıktısı düzeyinde (tanımlayıcı adları, kod sırası, JSON/literal biçimi).
Paylaşılan 226 web dosyası VC18 ile **bayt bayt aynı**. Durum CONDITIONAL, çünkü:

1. **Bu kaynak, orijinal kaynak değildir.** Aşağıda "yeniden oluşturuldu" olarak işaretlenen dosyalar VC18 derlenmiş
   paketindeki davranıştan yeniden yazıldı. Davranışın eşdeğerliği yapısal fark ve testlerle gösterildi, ama orijinal
   dosyalarla satır satır eşitlik kanıtlanamaz.
2. Gerçek cihazda test, gerçek AdMob reklamı ve imzalı derleme bu aşamada **NOT RUN** (talimat gereği: gerçek reklama
   tıklama yok, imza anahtarı yok).
3. Ara sürümlerin (V1.4.1–V1.4.7, VC7–VC16) tek tek geçmişi bilinmiyor; sadece V1.4, VC17 (1.4.8) ve VC18 (1.4.9) elimizde.

## 1. Başlangıç noktası ve referanslar

| Öğe | Kanıt |
|---|---|
| Okunabilir en güncel kaynak | Repo, dal `ccr-7f1e58ef-ivufd8` HEAD `502e48a` = V1.4 (`19b0074`) + Winter Fest Phase 1 (`695965a`) + şapka düzeltmesi (`eeabbd2`) |
| V1.4 prod AAB = repo V1.4 | `LadleMaster_V1.4_PRODUCTION_ADS_SIGNED.aab` içindeki `index-D3DWGm7E.js` sha256 `eeef2879…`, `19b0074` derlemesiyle **bayt bayt aynı** |
| Referans AAB'ler (salt okunur) | V1.4 `195b004e…`, VC17 `d53b6042…`, VC18 `24d6f2fc788816f9…` |
| Native kod | DEX (`classes.dex cd7896b6…`, `classes2.dex 384aee55…`) V1.4 prod, VC17, VC18'de **aynı** → V1.4.x'te native değişiklik yok |
| Android manifest | V1.4 → VC18 farkı yalnızca `versionCode 6→18`, `versionName 1.4→1.4.9`. `resources.pb` ve `base/res` aynı |
| VC17 → VC18 | Paketteki `vc17_to_vc18_compiled.diff` ve kendi yapısal farkımız: sürüm metni + sonuç ekranı ortak çıkış kapısı (`leaveResult`) |
| `LadleMaster_V1.4_AdMob_Source.zip` | Repo zaten bu sürümü içeriyor (hash eşleşmesi); eski ZIP repo üzerine yazılmadı |

Yöntem: minified paketler esbuild ile yeniden biçimlendirildi; kısa tanımlayıcılar normalize edilip satır/token bazlı
yapısal fark ve metin sabiti (string literal) küme farkı çıkarıldı. Derlenmiş JS kaynak olarak kopyalanmadı; her
değişiklik ilgili kaynak modülde elle yazıldı.

## 2. Yeniden uygulanan değişiklikler

| # | Değişiklik | Kaynak dosya | Referans kanıtı | Test | Durum |
|---|---|---|---|---|---|
| 1 | Sürüm V1.4.9 / VC18 | `src/lang.js`, `index.html`, `package.json`, `android/app/build.gradle` | VC18 `Ps="V1.4.9"`, manifest 18/1.4.9 | unit `version…`, e2e başlık, AAB manifest dump | PASS |
| 2 | Geçiş reklamı aralığı 5 dk → **120 sn**; ilk 2 savaş reklamsız; 3. savaştan itibaren her 2 savaşta bir kontrol; no-ads muaf | `src/systems/Monetization.js` (`INTERSTITIAL_MIN_GAP_MS`) | VC18 `…>=2&&e-(a.lastInterstitialAt\|\|0)>=12e4` (V1.4: `3e5`) | unit pacing + `adservice` | PASS |
| 3 | Ödüllü reklamdan sonra 180 sn geçiş reklamı koruması | `src/platform/AdService.js` (değişmedi) | VC18 `18e4`, V1.4 ile aynı | unit | PASS (zaten vardı) |
| 4 | Sonuç ekranı **ortak çıkış kapısı**: NEXT / TEKRAR / RESTORAN aynı `leaveResult` üzerinden; çift dokunma ve açık reklam engellenir; reklam sadece `shown` ise sayılır; reklam hatası geçişi engellemez | `src/scenes/GameScene.js` | `vc17_to_vc18_compiled.diff` satır 17–38 | unit kaynak kontrolü + e2e (sahte native, reklam başarısız → 1 geçiş, sayılmadı) | PASS |
| 5 | Savaş içinde reklam yok (sadece sonuç kapısı) | `GameScene.js` | VC18'de `show("interstitial")` tek çağrı noktası | kod incelemesi | PASS |
| 6 | Release derlemede `?dev`, `?test`, `?seed` yok sayılır | `src/game/AppState.js` (`DEV_QUERY`) | VC18 `dev` sabit `false` | e2e: release `?dev=1` → `__KEPCE__` yok | PASS |
| 7 | Ses yaşam döngüsü: sayfa gizli / pagehide / web blur / native App pause-resume-appStateChange → ses kapalı, müzik durur; dönünce devam; ses kilidi açılınca senkron | `src/platform/AudioService.js` (yeniden oluşturuldu) | VC18 AudioService gövdesi, `@capacitor/app` listener'ları | e2e: gizli → mute, görünür → unmute | PASS (cihazda NOT RUN) |
| 8 | Temel kozmetik koleksiyonu: 24 ürün (5 şapka, 7 kostüm, 3 kepçe, 3 kazan, 3 mutfak, 3 atış), fiyatlar, paletler, 7 kostüm imza atışı | `src/events/base_cosmetics.json` (VC18'den çıkarılan veri), `src/events/Cosmetics.js` | VC18 katalog literal'i | unit katalog + manifest | PASS |
| 9 | Kostüm giyilince şapka çıkar, şef dokusu değişir (`_bare` şapkalı), önlük katmanı gizlenir; şef anchor x=-4 | `Cosmetics.js` | VC18 `equip`/`chefLayers` | unit + e2e menü şefi | PASS |
| 10 | Kaldırılan önlükler (grill/berry/commando/flame/royal) bir kez bahşiş iadesi ile silinir | `Cosmetics.js` `retireBaseAprons` | VC18 `retiredAprons` | unit (tek sefer) + e2e (20000→20750) | PASS |
| 11 | Kozmetik mağazası (Kozmetik/Altın/Premium sekmeleri, filtre, sayfalama, ürün sayfası, önizleme), atomik satın alma (kayıt yazılamazsa geri alma), Gardırop (özel etkinlik kategorisi dahil); menüde GARDIROP butonu | `src/scenes/CosmeticShop.js` (yeni, yeniden oluşturuldu), `MenuScene.js` | VC18 mağaza/gardırop ekranları | unit atomik satın alma + e2e ekranlar (TR/EN, 360x640) | PASS |
| 12 | İmza atışı görselleri: dönme / yön, iz, çarpma efekti; mutfak `fullBackground` | `src/events/SignatureFx.js` (yeni), `GameScene.js` | VC18 `fireShot` / `buildSeasonalKitchen` | e2e: ninja imza atışı savaşta çizildi | PASS |
| 13 | Yılbaşı Mutfağı final görselleri + ses dosyaları | `public/assets/events/winter_fest_2027/**`, `winter_fest_2027_assets.json` | VC18 ile `diff -r` aynı | winterfest smoke | PASS |
| 14 | Temel kozmetik görselleri (41 dosya) | `public/assets/cosmetics/base/**`, `EventAssets.js` manifest yüklemesi | VC18 hash'leri | e2e | PASS |
| 15 | Placeholder üreticisi final görsellerin üzerine yazmaz (`--force-placeholders` gerekir) | `tools/gen-winter-placeholders.mjs` | koruma amaçlı yeni | elle: exit 1 | PASS |

Değişmeyen ve doğrulanan: production AdMob kimlikleri (App `~1287852195`, revive `/3340521659`, tips `/9714358311`,
reroll `/3666603525`, energy `/7414276849`, interstitial `/8769263101`) `monetization.config.js` ve
`AndroidManifest.xml` içinde VC18 ile aynı; UMP/consent akışı aynı; ödüllü reklamlar (revive 2 HP, bahşiş +%40, reroll,
enerji) ve ödülün bir kez verilmesi V1.4 ile aynı; kaydet-çık ve siparişi bırak akışı VC18 ile yapısal olarak aynı;
kayıt şeması değişmedi (yeni kozmetikler mevcut `cosmetics.owned/equipped` alanını kullanıyor); TR/EN metinleri VC18'den.

## 3. Derleme çıktısı karşılaştırması (VC18 `reference_manifest.json`)

| | Sayı |
|---|---|
| VC18 web dosyası | 233 |
| Bayt bayt aynı | **226** (tüm görseller, sesler, fontlar, CSS, Phaser ve matter-js parçaları dahil) |
| Farklı | 2: `index.html` (yalnızca bundle dosya adı), `sw.js` (önbellek adı + liste sırası; dosya kümesi aynı) |
| Bizde yok | `index-Collection18Ads.js`, 2× `web-*.js` (bizde farklı hash adıyla var), `cordova.js`, `cordova_plugins.js` (Capacitor sync ekler) |

Ana JS paketi (`index-*.js`) aynı değildir; yapısal farkta kalanlar Bölüm 4'te.

## 4. Doğrulanamayan / kalan farklar

| Fark | Açıklama | Etki |
|---|---|---|
| Kod aynı değil, davranış eşdeğer | CosmeticShop, AudioService, imza atışı ve mağaza kodu VC18 davranışından yeniden yazıldı; tanımlayıcı adları ve kod sırası farklı | Görsel yerleşim değerleri VC18'den alındı; ekran görüntüleri `tests/e2e/screenshots/recovery/` |
| `dev` bayrağı | VC18'de sabit `false`. Bizde `DEV_QUERY` ile yalnız dev / `build:test` / event-debug derlemelerinde açık; release'te sorgu okunmaz (test edildi) | Release davranışı aynı |
| Debug paneli metodu | VC18'de `openDebugPanel` silinmiş; bizde duruyor ama release'te erken dönüyor | Kullanıcıya görünmez |
| `lang.js` debug kayıt anahtarı satırı | VC18'de olmayan bir `typeof import.meta.env` kalıntısı var (yalnız debug derlemede etkili) | Yok |
| Eski `openShop` / `openWardrobe` | VC18 gibi eski metotlar "Superseded" olarak duruyor, yenileri mixin ile üstüne yazılıyor | Yok |
| `tools/gen-winter-final.py` | Final görsellerin manifesti bu araçla üretilmiş görünüyor; araç pakette yok | Görseller VC18'den kopyalandı, araç yeniden oluşturulmadı |
| Kaldırılan önlükler | İade mantığı, önlüklerin bir ara sürümde satıldığını gösteriyor; o sürüm ve fiyat geçmişi bilinmiyor | İade tutarları VC18'den |
| VC18 paketlenme biçimi | VC18 `BuildConfig.VERSION_CODE=6`, `sw.js` elle düzenlenmiş (`-ads`), bundle adı `index-Collection18Ads.js` → VC18 kaynaktan yeniden derlenmemiş, V1.4 AAB'si yamalanmış. Bizim derlememizde `BuildConfig.VERSION_CODE=18`, bu yüzden `classes.dex` hash'i farklı (`classes2.dex` aynı) | Yok; davranış aynı |
| Gerçek cihaz / gerçek reklam | NOT RUN | Phase 01 öncesi cihaz testi önerilir |

## 5. Test sonuçları

| Test | Sonuç |
|---|---|
| `npm ci` | PASS |
| `npm test` (birim, 156 test; yeni `tests/unit/recovery149.test.mjs` 9 test) | PASS 156/156 |
| `npm run build` | PASS |
| `tests/e2e/recovery-smoke.mjs` (TR + EN, 360x640): önlük iadesi, menü şef dokusu, imza atışı, sonuç kapısı (başarısız reklam sayılmaz, çift dokunma tek geçiş), arka plan sesi, hata yok, release `?dev` kilidi | PASS 13/13 |
| `resume-smoke` (kaydet-çık → devam) | PASS |
| `first-run-smoke` (dil seçimi, eğitim, EN) | PASS |
| `v1-ui-smoke` (360x640, 390x844, 412x915) | PASS |
| `winterfest-smoke` (event-debug derleme: mağaza, Altın Çan, Kar Fırtınası, boss) | PASS |
| Standalone HTML `file://` (TR + EN; dış istek yok, hata yok, release kancaları yok) | PASS |
| Android imzasız AAB (`bundleRelease -PproductionAds=true`): versionCode 18, 1.4.9, `PRODUCTION_ADS=true`, prod App ID | PASS |
| Gerçek cihaz, gerçek reklam, imzalı derleme | NOT RUN |
| Uzun simülasyon | NOT RUN (talimat gereği) |

## 6. Teslimat ve notlar

- `LadleMaster_V1.4.9_VC18_Recovered_Source.zip`: `src/`, `public/`, `android/` (build çıktısı, `local.properties`,
  `assets/public` ve anahtar yok), `tests/`, `tools/`, `package.json`, `package-lock.json`, vite yapılandırmaları,
  bu rapor ve CHANGELOG. `node_modules` ve imza dosyası yok.
- `LadleMaster_V1.4.9_Recovered_Standalone.html`: release derleme, tüm görsel/ses dosyaları gömülü
  (`node tools/make-standalone.mjs <çıktı>`). Tarayıcıda reklam ve satın alma kapalıdır.
- `release/LadleMaster_V1.4.9_VC18_Recovered_PRODUCTION_ADS_UNSIGNED.aab`: yalnızca doğrulama için. **versionCode 18
  Play'de zaten kullanılmış**; yeniden yüklemek için daha yüksek versionCode ve sizin imzanız gerekir.
- E2E testleri artık `npm run build:test` derlemesi ister (release `?dev=1` kabul etmez).
- V1.5 işine başlanmadı. Phase 01 için onay bekleniyor.
