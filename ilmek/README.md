# İLMEK (demo)

Slot makinesi gibi çekilen, eski sıraları unutmayan bir kilim tezgâhı ve kendi kendine savaşan motifler. Saf JavaScript ve WebGL2, dış bağımlılık yok.

- `index.html`: oyunun tamamı, tek dosya. `build.mjs` üretir, elle düzenlenmez.
- `src/`: kaynak. `loom.js` ve `sim.js` çizimden bağımsızdır.
- `node build.mjs`: `index.html` dosyasını yeniden üretir.
- `node test/bot.mjs [koşu] [kilim|-] [kalıcı güç 0..1] [beceri 0..1] [dalga] [dikey|yatay]`: denge ölçümü.
- Yazı tipleri: Handjet ve Alegreya Sans, SIL OFL 1.1 (`fonts/`). Handjet alt kümesinde i, j, İ, ö, ü, ğ, ! ve ? işaretlerinin noktaları okunurluk için yukarı alındı.
