# Platform şablonları

Bu klasör **imzalı veya mağazaya hazır bir paket değildir**. `node tools/build.mjs --channel store` komutu `www/index.html` dosyasını üretir. Bu yapıda:

- Doğrulanmış bir mağaza adaptörü yoksa oyun yalnızca demo açar (Sefer, Kadim Ocak, ilk 10 dalga).
- Geliştirici anahtarı, sorgu parametresiyle açma ve sahte satın alma yoktur.
- Oyun fiyat göstermez. Fiyatı mağaza SDK'sı biçimlendirmelidir.

## Adaptör sözleşmesi
Oyun yüklenmeden önce `window.OrbforgeStore` tanımlanmalıdır:

| İşlev | Dönüş | Anlam |
|---|---|---|
| `query()` | `true` / `false` | Kullanıcının doğrulanmış tam sürüm hakkı var mı |
| `purchase()` | `{ verified: true }`, `{ pending: true }` veya `{ verified: false }` | Tek seferlik tam sürüm satın alma |
| `restore()` | `{ verified: true }` veya `{ verified: false }` | Satın almayı geri yükle |

`verified: true` yalnızca mağazanın makbuzu doğrulandığında dönmelidir. `entitlement-adapter.example.js` bu sözleşmenin boş iskeletidir ve bilerek her zaman "hak yok" döner.

## Capacitor (Android / iOS)
```
node tools/build.mjs --channel store
cd platform-templates/capacitor
# capacitor.config.json içindeki appId ve appName değerlerini kendi değerlerinizle değiştirin
npm install
npx cap add android      # Android Studio + SDK gerekir
npx cap add ios          # macOS + Xcode gerekir
npx cap sync
npx cap open android     # imzalama ve yayın Android Studio'da
```
Ekran yönü yatay olmalıdır: Android'de `AndroidManifest.xml` içinde etkinliğe `android:screenOrientation="sensorLandscape"`, iOS'ta hedefin "Deployment Info" bölümünde yalnızca Landscape Left / Right.

## Electron (Windows / macOS / Linux)
```
node tools/build.mjs --channel store
cd platform-templates/electron
npm install
npm start
```
Kurulum dosyası için sahibi bir paketleyici (örneğin electron-builder veya Electron Forge) seçip kod imzalama sertifikasını eklemelidir. Steam başarımları ve hak denetimi `preload.cjs` içinden aynı adaptör sözleşmesiyle bağlanır.

## Sahibinin sağlaması gerekenler
Uygulama kimliği, imzalama anahtarları, mağaza ürün kimliği ve fiyatı, mağaza SDK'sı ve makbuz doğrulaması, gizlilik metni, yaş derecelendirmesi, isim ve marka denetimi. Bunların hiçbiri bu depoda yoktur ve uydurulmamıştır.
