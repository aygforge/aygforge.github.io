# Çizim rehberi

Bütün görseller `src/art` içindeki özgün koddan gelir. Projede resim, sprite sayfası, yazı tipi dosyası, emoji veya base64 görsel yoktur; görsel üreten yapay zekâ aracı kullanılmadı.

- `raster.js`: küçük bir model tanımı (`box`, prizma, silindir, çatı) ve onu piksele çeviren çizici. Işık sol üstten gelir. Her malzeme 7 basamaklı renk rampası kullanır: gölgeler soğuk, parlaklar sıcak. Dış çizgi ve temas gölgesi burada eklenir.
- `ground.js`: arazi 128×128 piksellik bloklar halinde sütun sütun, önden arkaya çizilir. Kıyı, tarla, yol, sokak, balast, travers ve ray aynı geometriden türetilir. Ağaçlar raydan ve binadan uzak durur.
- `buildings.js`: bina aileleri, 6 rol × 5 aşama şehir yerleşimi, 14 tesis × 3 durum, 12 istasyon, 3 depo ve vinç.
- `trains.js`: 18 model ve 8 vagon tipi. Şirket renkleri modele uygulanır.
- `icons.js`: 16×16 arayüz simgeleri, yükler, 24 araştırma, 40 başarı, 12 mühür, armalar, amblem ve logo yazısı.
- `scene.js`: kamera, blok önbelleği, derinlik sıralaması, tren duruşu, hava, gece ve seçim.

Yakınlıklar: karo genişliği 8, 16, 32, 64, 128 piksel. Görüntü tam sayı ölçekle, yumuşatma olmadan büyütülür. Metin ayrı ve keskin katmandadır. Tren yönleri 32 açıya yuvarlanır. Her vagon rayın yay uzunluğu üzerinde ayrı konumlanır; bağlantı aralığı testte 2.097 bağlantıda en çok 0,001 karo saptı.

Yeni model eklemek: `registries.js` içine kayıt, ilgili dosyaya çizim işlevi ekleyin, `npm run build` sonrası `FrontierRail_AssetViewer.html` içinde kontrol edin.

Yapılmayan süslemeler: dönen tekerlek kareleri, vagon salınımı ve forklift animasyonu yoktur.
