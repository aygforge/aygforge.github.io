# Tanıtım videosu üretici

1. `node director.js <çıktı_klasörü> full tr` — oyunu tarayıcıda oynatıp kareleri ve `timeline.json` dosyasını kaydeder (önce `node tools/build/build.js`).
2. `python3 compose.py <kareler> <çıktı> tr` — çerçeve, arka plan ve altyazıları ekler (Fredoka fontları `fonts/` altında olmalı, Google Fonts'tan indirilir).
3. `python3 music.py music.wav <süre> <etkinlik_bitiş_sn>` — özgün sentezlenmiş müzik.
4. `ffmpeg -framerate 30 -i comp/%05d.jpg -i music.wav -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -af loudnorm=I=-14:TP=-1.5 -shortest out.mp4`
