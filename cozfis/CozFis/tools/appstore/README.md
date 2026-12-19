# App Store ekran görüntüleri

1. `node tools/build/build.js`
2. `node tools/appstore/capture.js all` — oyunu her cihazın oyun alanı boyutunda (deviceScaleFactor 2) açar, 8 sahneyi `raw/` altına kaydeder.
3. `python3 tools/appstore/compose.py <çıktı>` — arka plan, piksel çerçeve ve İngilizce başlık ekler. Oyun görüntüsü ölçeklenmez, 1:1 yapıştırılır.

Cihazlar ve yerleşim: `layout.json`. Başlık yazı tipi Pixelify Sans (SIL OFL, `fonts/OFL.txt`).
