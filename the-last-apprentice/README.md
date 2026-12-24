# The Last Apprentice

Çevrimdışı oynanan, tek dosyalık idle RPG. Vanilla JavaScript, Canvas 2D ve DOM/CSS ile yazıldı. Çalışırken hiçbir kütüphane, CDN ya da ağ bağlantısı kullanmaz. Türkçe ve İngilizce.

## Oynamak

`TheLastApprentice_Full_v1.0_Standalone.html` dosyasını tarayıcıda aç (çift tıklamak yeter). Kurulum ve internet gerekmez.

- **Tarayıcı:** güncel Chrome, Edge, Firefox ya da Safari. Bu sürüm yalnızca Chromium'da test edildi (bkz. `QA_REPORT.md`).
- **Kayıt** tarayıcının kendi deposunda durur. Dosyayı başka klasöre taşımak ya da başka tarayıcıda açmak farklı bir depo anlamına gelebilir; kayıt oraya kendiliğinden geçmez.
- **Gizli pencerede oynama.** `file://` ile açılan gizli pencere, sayfa yenilenince kaydı silebiliyor (test edildi). Bu tarayıcının davranışıdır.
- Oyun aynı anda tek sekmede ilerler. İkinci sekme açılırsa oyun nerede sürdürüleceğini sorar.

**Klavye:** Tab ve Enter ile gezilir, Esc pencereyi kapatır ya da duraklatır. Savaş otomatiktir, elle kontrol yoktur.

## Klasörler

| Yol | İçerik |
|---|---|
| `src/data` | Bütün sayılar ve içerik: bölgeler, düşmanlar, ekipman, beceriler, görevler, Edition kuralları |
| `src/locale` | Bütün metinler; her kayıt `[Türkçe, İngilizce]` |
| `src/sim` | Savaş motoru, ilerleme, çevrimdışı hesap. DOM kullanmaz, Node içinde de çalışır |
| `src/render` | Çizim: piksel çizici, kahraman, yaratıklar, sahneler, ikonlar, efektler |
| `src/ui` | Ekranlar ve stil |
| `src/audio`, `src/platform` | Ses sentezi, kayıt, native köprü |
| `tests` | Kural testleri (Node) ve tarayıcı testleri |
| `tools` | Derleme, denge ölçümü, içerik denetimi, performans, paketleme |

## Derlemek

Node 20 ya da üstü yeterli; `npm install` gerekmez.

```
npm run build      # dist/ içine oyun ve animasyon görüntüleyici
npm test           # kural, veri, çevrimdışı ve kayıt testleri
npm run validate   # içeriği denetler, CONTENT_MANIFEST.json yazar
npm run balance    # 48 Edition oynatır, BALANCE_REPORT.md yazar
npm run pack       # kaynak ZIP'i yapar, açıp yeniden derler, aynı çıktığını doğrular
```

Derlemeden geliştirmek için `node tools/serve.mjs 8080` çalıştır ve `http://localhost:8080/` adresini aç. Modüller doğrudan `src/` içinden yüklenir.

Derleme tarih damgası koymaz: aynı kaynak her zaman bayt bayt aynı dosyayı verir. Betik ve stil, dosyadaki CSP etiketine SHA-256 özetiyle yazılır; `eval` ve `unsafe-inline` yoktur. **Çıktıyı elle düzenlersen özet tutmaz ve oyun açılmaz.** Kaynağı değiştirip yeniden derle.

## İçeriği değiştirmek

- **Denge sayıları:** `src/data/balance.js`. Boss gücü `TUNE`, seviye hızı `XP_PACE`. Edition farkları `src/data/enemies.js` içindeki `EDITIONS`.
- **Düşman, ekipman, beceri, görev:** `src/data` altındaki dosyalar. Kimlikler (`r02_wisp`, `BLD7` gibi) kayıtlarda geçer; yayınlanmış bir kimliği değiştirme.
- **Metin:** `src/locale`. Yeni bir anahtar iki dilde de yazılmalı; testler eksik olanı bulur.
- **Yeni içerik** bir çizim de ister (`src/render`). `npm run validate` metni, çizimi ya da yolu eksik olan her kimliği adıyla söyler.

Değişiklikten sonra sırayla `npm test`, `npm run validate`, `npm run build`. Sayı değiştiyse `npm run balance` da çalıştır.

## Tarayıcı testleri

Playwright ve Chromium kurulu olmalı; yalnızca test içindir, oyuna girmez.

```
npm run build
node tests/ui.mjs              # hepsi
node tests/ui.mjs layout       # yalnız yerleşim testleri
node tests/ui.mjs - 1/4        # dörtte biri; parçalar yan yana çalışabilir
node tests/ui.mjs '!layout'    # yerleşim dışındakiler
SHOTS=klasor node tests/ui.mjs study   # hata olursa ekran görüntüsü bırakır
```

Diğer ölçümler: `node tools/perf.mjs` (kare hızı, bellek, açılış süresi), `node tools/smoke.mjs 30` (uzun koşu), `node tools/shots.mjs klasor` (ekran görüntüleri), `node tools/video.mjs dosya.mp4` (ffmpeg gerekir).

`TheLastApprentice_AnimationViewer.html` her kahraman, yaratık, sahne ve ikonu kare kare gösterir.

## Kayıt biçimi

Üç kayıt yuvası vardır. Her yuva IndexedDB'de (`tla_v1`) ana ve yedek kopya, ayrıca sayfa kapanırken yazılan bir ayna (IndexedDB ve localStorage, `tla_v1_…`) tutar. Sekme kilidi de IndexedDB'dedir; her yazım kilidi aynı işlemde denetler. Kayıt sürüm, işlem numarası, zaman ve sağlama toplamı taşır. Açılışta geçerli olan en yeni kopya kullanılır; ana kopya bozuksa yedeğe dönülür ve oyuncuya söylenir.

Biçim değişirse `src/data/balance.js` içindeki `SCHEMA` artırılır ve eski kayıtlar açılmaz, yuvaları boş sayılır. Eski kayıtların sürmesi istenirse `src/platform/save.js` içine onları çeviren bir adım eklenir. `tla_v1` dışındaki anahtarlara dokunulmaz.

## Mobil ve masaüstü paketleri için

Bu sürümde mağaza paketi, imza, reklam, satın alma ya da Steam SDK'sı yoktur. Bağlantı noktası `src/platform/bridge.js` dosyasıdır. Web sürümünde her çağrı "kullanılamıyor" döner; oyun hiçbir yerde gerçekleşmemiş bir ödemeyi ya da eşitlemeyi olmuş gibi göstermez.

Sonraki aşamada yapılacaklar:

1. HTML dosyasını bir WebView kabuğuna koy (Android/iOS için Capacitor, masaüstü için Electron ya da Tauri uygundur).
2. `bridge` nesnesini kabuğun işlevleriyle değiştir: `unlockAchievement`, `haptic`, `lockPortrait`, `onBack`.
3. Başarım kimlikleri `src/data/meta.js` içindedir, mağaza tarafında aynı kimlikler kullanılabilir.
4. WebView'in IndexedDB'yi kalıcı tuttuğunu gerçek cihazda dene.
