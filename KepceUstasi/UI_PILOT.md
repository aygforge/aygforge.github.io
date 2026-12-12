# Kepçe Ustası V1.6 · Arayüz pilotu

**Kapsam** — V1.5 Phase 07 tabanlı ana menü, ekipman ve ortak alt navigasyon. Diğer ekranlar ve Android sürüm bilgileri korunuyor. Bu paket üretim sürümü değildir.

- Ana menüde bölüm okları restoran tabelasının yanına taşındı. Seviye, önerilen güç ve enerji maliyeti savaş düğmesinin çevresinde toplandı. Mevcut rütbe, ödül, etkinlik ve devam etme akışları korundu.
- Ekipmanda üst raftan bir eşya seçilir. Seviye, kalite, ustalık, bir sonraki kalite etkisi ve maliyetler alttaki alanda görünür. Yuva seçimi kayıt dosyasına yazılmaz. Üretim ve güçlendirme mevcut oyun fonksiyonlarını kullanır.
- Mevcut Px üreticisinden türetilen 26 ikon, restoranın iki yükseklik için düzenlenmiş görünümü ve temaya göre renklenen tente tek bir Phaser atlasında yüklenir. Kaynak çizimler `tools/gen-pilot.mjs`, ortak bileşenler `src/ui/pilot.js` içindedir. Özgün şef, yemekler, rakipler, sesler ve diğer ekranların ikonları korunmuştur.

## Derleme

Node.js 24 ile proje kökünde çalıştırın. Pilot atlası pakete dahildir. Yalnızca çizimleri değiştirdiğinizde `npm run assets:pilot` ile tekrar üretmeniz yeterli.

```sh
npm ci
npm run assets:pilot
npm run build:pilot
```

Çıktı `LadleMaster_V1.6_UI_Pilot_Standalone.html` dosyasıdır. Tarayıcıda çevrimdışı çalışır. Tarayıcı kaydı telefondaki Android uygulamasından ayrıdır. Android reklamları ve satın almaları bu önizlemede çalışmaz.

## Kontroller

- `tests/e2e/screenshots/v16pilot/` içinde orijinal ve pilot sürümlerin aynı başlangıç durumundan alınmış gerçek ekran görüntüleri var.
- `npm run build:test` ardından Playwright ve Chromium bulunan ortamda `node tests/e2e/v16-pilot-smoke.mjs` çalıştırılır. Dokunma, menüler, kilitler, üretim, güçlendirme, kaydı yeniden açma, düşük hareket ve savaş devamı Türkçe ve İngilizce geçti. Fiziksel cihaz testi yapılmadı.
- `npm test` sonucunda 219 testin 218’i geçti. Orijinal kaynakta ve pilotta `tests/unit/alpha03.test.mjs` zamanlama testi aynı sonucu verdi. Tespit edilen ortalama fark 0,75 ve beklenen en düşük fark 0,80. Test ve fizik kodu değiştirilmedi.
