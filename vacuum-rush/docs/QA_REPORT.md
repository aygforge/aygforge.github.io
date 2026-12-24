# QA raporu

**Ortam:** Node 22.24, Playwright ile Chromium (bulut, ekran kartsız). Safari, Firefox ve fiziksel telefon **denenmedi**. Dokunma, tarayıcının dokunma olaylarıyla benzetildi.

## Sonuç
| Paket | Geçen | Kalan |
|---|---:|---:|
| `npm test` | 33 | 0 |
| `e2e flow` (oynanış, kayıt, modlar, joystick) | 25 | 0 |
| `e2e ui0..ui3` (8 boyut × 2 dil) | 16 | 0 |
| `e2e release` (çevrimdışı, masaüstü, inceleyici, bellek) | 4 | 0 |
| `sweep` normal ve sıfır geliştirme (1.0) | 400 bölüm oynanışı | 0 |
| `balance` (1.0) | 6 kampanya, 1.200 bölüm | 0 |

1.1 fizik, bölüm ve ekonomi dosyalarını değiştirmedi; bu yüzden `sweep` ve `balance` sonuçları 1.0'dan taşındı, yeniden koşulmadı.

## Tamamı denenenler
- 200 bölümün kurulumu, adetleri, erişilebilirliği ve gerçek fizikle %100 temizlenmesi.
- 400 eşyanın, 10 makinenin ve 20 kaplamanın farklı çizilmesi (altın sürümler 20/20).
- Her metnin iki dilde bulunması.
- 16 ekran ve pencere durumu, 320×568'den 768×1024'e ve 1280×720 masaüstünde; en küçük düğme 44 piksel.

## Örneklenenler
- Tünelleme: 3 bölüm, en yüksek hızla 4.000'er adım.
- Günlük oda: 40 gün. Sonsuz mod: ilk 60 kat.
- Ekran görüntüsü: her dünyadan bir bölüm, önce, sırasında, sonra. 200 oda tek tek gözle incelenmedi.
- Performans: bölüm 1 ve 200.

## Denenmeyenler
- Gerçek telefon, Safari, Firefox.
- İnsan oyuncularla süre ve keyif ölçümü.
- Çentikli ekranda güvenli alan (kod var, cihazda görülmedi).
- Titreşim.
- Joystickin gerçek başparmakla rahatlığı; yalnız benzetilmiş dokunma ile denendi.
- Ekran okuyucu ile kullanım.

## Bilinen sınırlar
- Yavaş işlemci benzetiminde en kalabalık bölüm yüksek ayarda 22-27 kare/sn (`PERFORMANCE_REPORT.md`).
- Geç dünyaların ilk bölümleri kısa, geliştirmesiz geç bölümler uzun (`BALANCE_REPORT.md`).
- Çok küçük ekranda sonuç penceresi içerik artınca kaydırılabilir.
