# Sanat rehberi

Oyundaki her piksel koddan çiziliyor. Projede resim dosyası, dış yazı tipi, emoji veya gömülü bitmap yok; `npm test` kaynakta bunları arıyor.

## Çizim yöntemi
1. Şekiller (elips, çokgen, çizgi, yay) piksel ızgarasına hesaplanarak işlenir (`art/pix.js`).
2. Işık sol üstten gelir. Her renk için gölge ve parlak tonlar otomatik türetilir.
3. Dış hat düz siyah değil, komşu rengin koyusudur.
4. Dünya birimi başına 1,5 piksel çizilir, ekrana en yakın tam katla büyütülür.

| Parça | Dosya | Not |
|---|---|---|
| 400 eşya | `art/items/w01..w20.js` | Her eşya kendi çizim işlevine sahip; 400 farklı dış hat |
| 20 altın sürüm | `art/sprites.js` | Aynı eşya, altın renk rampası ve parıltı |
| 80 mobilya | `art/props.js` | Dünya başına 4 |
| 10 makine | `art/vacuum.js` | Yükseklik haritasından 32 yön × 2 tekerlek karesi |
| 20 kaplama | `art/vacuum.js` | Yalnız boya ve desen, gövde ölçüsü değişmez |
| 20 oda | `art/background.js` | Zemin, duvar, pencere ışığı, desen |
| Simgeler, yazı | `ui/icons.js`, `ui/font.js` | Başlık harfleri çizgilerden özgün çizildi |

Gövde metinleri cihazın sistem yazı tipini kullanır, bu yüzden telefondan telefona biraz farklı görünebilir.

## Yeni eşya eklerken
- Çizim ±20 birimlik alana sığmalı ve en az 5 ton içermeli.
- Dış hat, aynı gruptaki hiçbir eşyayla aynı olmamalı (test reddeder).
- Hem normal boyda hem yakından `VacuumRush_AssetViewer.html` içinde kontrol et.

## Görsel inceleyici
Eşyalar, 400'ün tamamı, makineler, kaplamalar, mobilya, 200 oda, simgeler ve gerçek fizikle çalışan canlı emiş sekmesi içerir. Yalnız geliştirici içindir.
