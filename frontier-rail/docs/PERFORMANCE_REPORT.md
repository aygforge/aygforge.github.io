# Başarım raporu

Ortam: Intel(R) Xeon(R) Processor @ 2.30GHz, 4 çekirdekli Linux sanal makine, Chromium başsız, **ekran kartı yok, yazılımla çizim**. Bu ölçümler gerçek telefon sonucu değildir.

## Kare süreleri (kamera sürekli hareket halinde, 4x hız)

| Durum | Sonuç |
|---|---|
| desktop high | frame p50/p95 16.7/16.8 ms, drawing 1.4/3.6 ms, simulation 0.1/0.3 ms per frame, 18 trains, 4x speed, moving camera |
| phone size high | frame p50/p95 16.7/16.7 ms, drawing 1.4/3.1 ms, simulation 0.1/0.3 ms per frame, 18 trains, 4x speed, moving camera |
| phone size low | frame p50/p95 16.7/16.8 ms, drawing 1.1/2.8 ms, simulation 0.1/0.2 ms per frame, 18 trains, 4x speed, moving camera |
| phone size high, 4x slower CPU | frame p50/p95 16.7/50 ms, drawing 6.7/31.7 ms, simulation 0.3/1.4 ms per frame, 18 trains, 4x speed, moving camera |
| desktop high, largest network | frame p50/p95 16.7/16.7 ms, drawing 0.9/12.5 ms, simulation 0.1/0.3 ms per frame, 174 trains, 4x speed, moving camera |
| phone size low, largest network, 4x slower CPU | frame p50/p95 16.7/66.7 ms, drawing 5.9/50.3 ms, simulation 0.6/1.4 ms per frame, 174 trains, 4x speed, moving camera |

- Hedef olan 60 kare/sn (16,7 ms) bu bilgisayarda bütün boyutlarda, en büyük ağda da tutuldu.
- **Tutmayan hedef:** 4 kat yavaşlatılmış işlemcide medyan 16,7 ms kaldı, fakat karelerin en yavaş %5'i 50 ile 66,7 ms sürdü. Düşük seviye cihaz için istenen kararlı 30 kare/sn (33 ms) kamera sürekli kaydırılırken bu öykünmede sağlanmadı. Sebep yeni arazi bloklarının ilk kez çizilmesi. Kamera dururken veya aynı alanda gezerken bloklar bellekten gelir.

## Simülasyon

174 trains, 60 nodes, 126 edges, 11 passenger groups; 15.2 s for 365 days, tick mean per day p50 0.020 ms, p95 0.070 ms; save 1876 KB

## Açılış

Ana menü bu makinede yaklaşık 1,2 sn, 4 kat yavaş işlemcide yaklaşık 2,9 sn içinde göründü. Dünya üretimi 325 ms'den yaklaşık 110 ms'ye indirildi; altı tohumda üretilen dünyanın bit bit aynı kaldığı özet değerle doğrulandı.

## Bellek

`npm run memory`: 300. günden 380. güne, altı bölge ve üç yakınlık arasında gezinerek. Zorunlu çöp toplamadan sonra JavaScript belleği 23,2 MB'tan 23,9 MB'a çıktı, sızıntı görünmedi. Arazi önbelleği 146 blokta durdu. Sayı resim yüzeylerinin belleğini içermez. Kayıt boyutu 739 KB'tan 810 KB'a büyüdü.

## Dosya

`FrontierRail_Standalone.html` yaklaşık 452 KB, tek dosya, dış istek yok.
