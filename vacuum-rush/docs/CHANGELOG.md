# Değişiklik günlüğü

## 1.1.0 (24 Aralık 2026)
Daha güçlü görsel tatmin ve joystick.

### Kontrol
- Sağ altta joystick var ve varsayılan kontrol bu. Az eğince yavaş, tam eğince en yüksek hız; bırakınca süpürge durur.
- Ayarlardaki **Kontrol** satırından Joystick, Kaydır veya İzle seçilir. Bilgisayarda WASD ve ok tuşları her zaman çalışır.
- BİTİR düğmesi joystick modunda sola geçti. Odanın alt kenarı joystickin üstünde kalacak şekilde kayıyor.

### Görsel
- Zeminde yüzlerce küçük kırıntı var. Emiş alanına girince dönerek süpürgeye akıyorlar. Eşya sayısına, yüzdeye ve coine etkileri yok.
- Kir daha belirgin, temiz iz daha geniş; genişlik emiş menzilinin %42'si, 22-46 birim arası. Temizlenen bölge çevreye parlatma halkası yayar.
- Emiş alanında dönen rüzgâr çizgileri, çekilen eşyada gölge izi ve esneme.
- Yakalamada beyaz çekirdek, halka, ışın ve daha çok parça; süpürge geriye esner ve parlar.
- Süpürgenin üstünde toplanan coin yazısı, daha büyük uçan coinler.
- Ara vermeden toplandıkça emiş rengi değişir (5, 10, 18, 30 eşya) ve üstte övgü şeridi çıkar. Ödül çarpanı yoktur.
- %80, %90 ve %100'de yıldız patlaması; bitişte ağır çekim, havai fişek ve kalan tüm tozun toplanması.
- Eşyalar bölüm başında zıplayarak belirir; sonuç, geliştirme ve üst çubuk daha canlı.
- **Ekran sarsıntısı** seçeneği eklendi, kapalı gelir.
- Azaltılmış hareket açıkken bu efektlerin hareketli olanları kapanır. Kare hızı düşerse süs katmanları kendiliğinden azalır.

### Araçlar
- Paketleyici, dışa aktarılmamış bir ismin içe aktarılmasını artık derlemede yakalıyor.

## 1.0.0 (24 Aralık 2026)
İlk tam sürüm.

- 20 dünya, 200 bölüm, 400 eşya, 20 altın sürüm, 10 süpürge, 20 kaplama.
- Sabit 60 Hz fizik: çekim, dönme, ağıza giriş; mobilya arkasından emiş yok.
- 3 geliştirme, tek coin, 600 yıldız, günlük oda, sonsuz mod, koleksiyon.
- Türkçe ve İngilizce, çevrimdışı tek dosya, yedekli otomatik kayıt.

### Test sırasında bulunup düzeltilenler
- Bölümden çıkıldıktan sonra çalışan bildirim zamanlayıcısı hata veriyordu.
- 5 bölüm planı başka bir dünyadaki planın birebir aynısıydı; 11 plan yeniden yazıldı.
- 4 küçük eşya aynı yuvarlak dış hattı paylaşıyordu; 3'ü yeniden çizildi.
- "Düşük" grafik ayarı hız kazandırmıyordu; zemin tek katmana indirildi, son büyütme ekran kartına bırakıldı.
- 320 piksel genişlikte bazı düğmeler 44 pikselin altındaydı; dünya kartında ve bir etikette küçük taşma vardı.
- Paketleyici tek satırdaki birden çok `import` ifadesini sessizce bozuyordu; artık bozuk çıktı derlemeyi durduruyor.
