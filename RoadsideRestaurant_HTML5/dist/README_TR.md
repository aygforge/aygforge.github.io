# Yol Üstü Restoran — Roadside Restaurant

AygForge'un çevrimdışı, tarayıcıda çalışan restoran oyunu. Türkçe ve İngilizce.

## Oynamak

`RoadsideRestaurant_Standalone.html` dosyasına çift tıklayın. Kurulum ve internet gerekmez.

Telefonda dosyayı cihaza indirip tarayıcıyla açın ve ekranı yatay tutun. Bazı telefonlar yerel HTML dosyasını yalnız önizler; o durumda `RoadsideRestaurant_Web.zip` içeriğini bir siteye koyup adresinden açın.

## Kontroller

| İş | Klavye ve fare | Dokunma |
|---|---|---|
| Yürü | WASD, ok tuşları ya da tıkla | Sol yarıda parmağı sürükle ya da dokun |
| Eylem | E, Boşluk, Enter ya da hedefe tıkla | Eylem düğmesi ya da hedefe dokun |
| İkinci eylem | F | Üstteki küçük düğme |
| Bar ve tepsi | Q | Tepsi düğmesi |
| Çanta | Tab | Çanta düğmesi |
| Harita, defter | M, J | Sağ üst düğmeler |
| Eşyayı döndür | R | Döndür düğmesi |
| Geri, duraklat | Esc | Duraklat düğmesi |

İlk gün 11 adımlık bir öğretici eşlik eder; duraklat menüsünden atlanabilir.

## Kayıt

- Üç yuva vardır. Oyun kendiliğinden kaydeder; her yuvanın bir de yedek kopyası tutulur.
- Kayıtlar tarayıcıdadır. Tarayıcı verisini silmek kayıtları da siler. **Kayıtlar → Dışa Aktar** ile dosya olarak saklayın, **İçe Aktar** ile başka cihaza taşıyın.
- Çift tıklanan dosya ile web adresinden açılan oyun ayrı kayıt tutar.

## Bir siteye koymak

`RoadsideRestaurant_Web.zip` içindekileri statik bir klasöre açın; sunucu tarafında bir şey gerekmez. Yerelde denemek için klasörün içinde:

```
python3 -m http.server 8080
```

Sonra `http://localhost:8080` adresini açın.

## Kaynaktan derlemek

Node.js 22.2 ya da üstü yeterlidir; oyunun bağımlılığı yoktur.

```
node scripts/build.mjs      # tek dosyalık oyun ve varlık görüntüleyici → dist/
npm test                    # birim ve senaryo testleri
node tools/simulate.mjs 20 100 all docs/balance_data.json   # denge simülasyonu
node tools/report.mjs       # içerik sayıları, varlık listesi, denge tabloları
```

Playwright ve Chromium kuruluysa: `node scripts/images.mjs` (simge ve tanıtım görseli), `node tests/e2e/run.mjs` (tarayıcı testleri), `node scripts/package.mjs` (zip'ler ve özetler; önce derleme ve görseller gerekir).

Geliştirmeye dönerken önce `docs/STATUS.md`, sonra `docs/GDD.md` ve `docs/TEST_MATRIX.md` okunmalı.

## Bilinen sınırlar

- Yalnız Chromium'da sınandı. Safari, Firefox ve gerçek Android/iOS telefon denenmedi; telefon ölçüleri Chromium benzetimidir.
- Müzik ve sesler kulakla dinlenmedi; yalnız çaldığı, sessize alındığı ve taşmadığı ölçüldü.
- Dış oyuncu testi yapılmadı. İlerleme hızı bot simülasyonuna dayanır.
- Oyunun sonlarında para birikir; 5. bölümden sonra harcanacak yer azdır.
- Uygulama paketi (AAB/IPA), reklam, bulut kaydı ve mağaza bağlantısı yoktur.

## Dosya özetleri

<!-- karma:bas -->
| Dosya | Bayt | SHA-256 |
|---|---:|---|
| `RoadsideRestaurant_Standalone.html` | 730.930 | `a5c964185c415b285a4949010d440c91e63a1ba6858d1d1443352fed39bebafa` |
| `RoadsideRestaurant_Web.zip` | 235.402 | `8bc0def20794bee9efee2aaf7a0a88d97a7dd0db0d4110bb7945c650ff965f56` |
| `RoadsideRestaurant_AssetViewer.html` | 532.057 | `b75936aba2ff6bb3aec1e5a2a84a97dda6d216886a3113bae16ef80d14fd71c5` |
| `RoadsideRestaurant_Icon.png` | 19.967 | `493a97e09852c4f8ff432267696825ac87e03a7857343578fd9c732811f1d07e` |
| `RoadsideRestaurant_KeyArt.png` | 469.592 | `16bcd4b10ee2db858676684e1de970e808e08b9a3ce479f5a0f6a01764cd5991` |
<!-- karma:son -->

`RoadsideRestaurant_Source.zip` bu dosyayı da içerdiği için onun özeti yalnız `SHA256SUMS.txt` içindedir.
