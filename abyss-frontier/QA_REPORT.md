# QA raporu – 1.0.1

Yeniden üretmek için `npm run verify`. Ham çıktı `test-results.json` içindedir.

## Sonuç

80 testin 80'i geçti: 47 motor testi (Node), 33 tarayıcı testi (Chromium, `file://` üzerinden gerçek `dist` dosyası). Tarayıcı ekranları emülasyondur, fiziksel cihaz değildir.

| Kapı | Nasıl doğrulandı |
|---|---|
| Katalog | 5 harita, 5 gemi, 25 maden (harita başına 8), 75 görev, 20 başarı, 8 eşya, 4×10 seviye; TR/EN metin ve bütün referanslar |
| Harita | 5 × 100 tohum: her madenin ve görev cevherinin varlığı, petrol, tehlike, tehlikesiz koridor, aynı tohum = aynı harita |
| 75 görev | Her biri için koşul sağlanınca tamamlanma, kaçırılınca tamamlanmama ve tek ödeme. Ayrıca bot 12 farklı profil tohumunda 75'ini de kendi oynayarak bitirdi |
| Derin dönüş | İlk ve son bölge, 20'şer tohum: ustalık seviyesindeki gemi tabana indi ve yüzeye döndü (en az 15 L yakıt kaldı) |
| Kriz | 0 coin + 0 yakıt + 1 HP: 5 bölge × 4 tohum hurda alanıyla kurtuldu; yarım borç taşınıyor, iki kez düşülmüyor |
| Ekonomi | Yakıtın her yüzdesi, tamir, yükseltme, eşya sınırı, gemi kilidi; reddedilen eylem durumu değiştirmiyor; coin eksiye düşmüyor |
| Tekrar | Dalış ve hurda hesabı tekrarlanınca veya eski kayıt geri konunca ikinci ödeme yok |
| Kayıt | Bozuk/yarım dosyada yedek yuva, geçersiz değerlerin sınırlanması, dalış ortasında yeniden yüklemede aynı sonuç |
| Zaman | 30, 60, 120 FPS ve düzensiz karelerde aynı dalış; uzun duraklama en çok 5 adım |
| Tarayıcı | Sıfırdan yakıt → dalış → satış → yükseltme → yeniden yükleme; 5 bölgede dokunmayla gidiş dönüş ve satış; hurda alanı; gizli sekme; yatay kapı; basılı tutarken sistem menüsü açılmaması |
| Düzen | 320×568, 360×640, 390×844, 412×915, 768×1024 × TR/EN: taşma yok, düğmeler en az 44 px |
| Yayın dosyası | Dış adres, ağ isteği, gömülü görsel/yazı tipi, emoji, hata ayıklama kapısı veya sahte reklam yok |

`screenshots/` çalışan yayın dosyasından alındı. Görüntüleri hazırlamak için ileri seviye test kayıtları yüklendi; dalış kareleri botun gerçekten oynadığı dalışlardan donduruldu.

## Test edilmedi

- Fiziksel Android/iOS cihazda sistemli test. 1.0.0'ı bir Android telefonda oyun sahibi açıp oynadı ve uzun basma menüsünü bildirdi; 1.0.1 düzeltmesi yalnız Chromium'da dokunma emülasyonuyla doğrulandı. Kare hızı hedefi (60 FPS) **ölçülmedi**.
- Safari/WebKit ve Firefox.
- İnsan oyuncu denemesi. 75 görevin tamamı bot ve motor testleriyle doğrulandı, elle oynanmadı.
- Gerçek reklam SDK'sı. Yalnız SDK yokken ödül verilmediği doğrulandı.

## Süre hedefi

Bot bütün oyunu ortalama 63 dalışta, yaklaşık 2,5 saat **dalış süresiyle** bitiriyor (Reef ~24 dk). Bot rotayı kusursuz hesaplar, liman süresi sayılmaz. GDD hedefi Reef 45–90 dk ve toplam 5–12 saat. İnsan süresinin bu aralığa girdiği **kanıtlanmadı**; kısa kalırsa ilk ayar `catalog.js` içindeki `up` ve `price` alanlarıdır.

İlk 15 dalışın dökümü: `docs/first-15-dives.md`.

## GDD'den denge sapmaları

GDD sabitleriyle 2. bölgeden sonra tek dalış bir geminin bedelini ödüyordu. Kurallar değil, yalnız sabitler değişti.

| Sabit | GDD | Oyun |
|---|---|---|
| Yükseltme çarpanı | 1 / 1,3 / 1,6 / 2 / 2,5 | 2,5 / 4 / 6 / 11 / 11 (tamir ve eşya GDD'deki gibi) |
| Gemi fiyatları | 1.500 / 4.000 / 9.000 / 18.000 | 3.500 / 12.000 / 28.000 / 65.000 |
| Petrol sıklığı | ~%1,8 / %0,5 | %1,0 / %0,3; petrol bloğu zeminden 2,5–3 kat sert |
| Kazı Darbesi | 1,5× temel güç | 1,5× temel güç × 5 sn |

## Yorumlanan kurallar

- "Başarılı dalış": en az 20 m'ye inip yüzeyden normal çıkış.
- Yakıt yüzdesi temel tanka göre hesaplanır; Ek Tank oranı düşürmez.
- "Dolu kargo": geminin temel kapasitesi kadar maden.
- Yüzey sırasında yakıt yanmaz.
- %10 HP ve altında %15'e kadar ücretsiz bakım; bakım tamir görevine sayılmaz, tamirsiz seriyi bozar.
- Eşyalar satın alındıkları gemide kalır.
