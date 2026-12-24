# Abyss Frontier

AygForge'un portre, tek elle oynanan, çevrimdışı denizaltı kazı oyunu. 5 bölge, 5 denizaltı, 25 maden, 75 görev, Türkçe ve İngilizce.

## Oynamak

`dist/AbyssFrontier_Standalone.html` dosyasını tarayıcıda aç. Sunucu, internet veya kurulum gerekmez. Kayıt o tarayıcıda durur.

| | Dokunma | Klavye |
|---|---|---|
| Hareket / kazı | Yön düğmesini basılı tut veya denizde sürükle | Ok tuşları, WASD |
| Dönüş rotası | Rota | R |
| Acil eşya | Sol iki düğme | 1, 2 |
| Yüzeyden çık | Çık (y=0'da) | Boşluk |
| Duraklat | Üst sağ | Esc, P |

Döngü: yakıt al → dal → kaz → yakıt bitmeden dön → sat → yükselt. Sonraki gemi için o bölgenin 15 görevi, Kazıcı Uç Sv 10 ve ustalık seviyeleri gerekir.

## Geliştirme (Node 22.2+, bağımlılık yok)

```
npm run build          # dist/AbyssFrontier_Standalone.html
npm test               # kural, harita, ekonomi, kayıt ve bot testleri (~10 sn)
npm run test:browser   # gerçek dist dosyası, Chromium (~40 sn, Playwright gerekir); --only=metin ile alt küme
npm run verify         # hepsi + test-results.json + kaynak ZIP
```

- `src/data` katalog ve görev metinleri. Denge sayıları `catalog.js` içindedir.
- `src/sim` saf, deterministik motor (1/30 sn sabit adım), harita üretimi, ekonomi, kayıt. DOM kullanmaz.
- `src/art` bütün görselleri çalışma anında çizen kod. Harici görsel, yazı tipi veya ses yoktur.
- `src/ui` ekranlar, dalış görünümü, giriş, yaşam döngüsü, reklam köprüsü arayüzü.
- `tests` test paketleri ve yalnız motorun açık eylemleriyle oynayan bot.

Reklam: yayın dosyasında SDK yoktur, köprü "kullanılamaz" döner, oyunda reklam düğmesi görünmez ve ödül verilmez. Native kabuk `src/ui/ads.js` sözleşmesini uygulamalıdır.
