# QA Raporu

Sürüm 1.0.0, 31 Aralık 2026. Tüm sonuçlar bu kaynakla çalıştırılmış testlerden gelir. Ortam: Linux, Node 22, Chromium (Playwright, ekransız, yazılımsal çizim).

## Özet

| Grup | Geçen | Kalan | Atlanan |
|---|---:|---:|---:|
| Birim (`tests/unit`) | 45 | 0 | 0 |
| Senaryo (`tests/scenario`) | 7 | 0 | 0 |
| Tarayıcı (`tests/e2e`) | <!-- e2eN -->30<!-- /e2eN --> | <!-- e2eF -->0<!-- /e2eF --> | 0 |
| Denge simülasyonu (140 koşu × 100 gün) | 140 | 0 | 0 |

**Atlananlar:** Safari ve Firefox (bu ortamda yok), gerçek Android ve iOS telefon (cihaz yok), dış oyuncu testi (yapılmadı), sesin kulakla dinlenmesi (yalnız sinyal ölçüldü).

## Tarayıcı testleri

Öğretici testleri üretim HTML'sini `file://` ile, ağ kapalıyken ve yalnız ekrandaki düğmelerle oynar. Diğerleri aynı kaynağın geliştirici kopyasını kullanır; bu kopya teslim edilmez.

<!-- e2e -->
| Test | Ne sınandı | Sonuç | Süre |
|---|---|---|---:|
| audio | Ses: ilk dokunuşta açılır, sessize alınır, sekme gizlenince durur, dönünce sürer | PASS | 4,3 sn |
| controls | WASD, ok, fareyle yürüme, E eylem, Q/Tab/M/J/Esc panelleri, odak tuzağı | PASS | 6,7 sn |
| day-cycle | Gün sonu: uyku onayı → rapor → 2. gün teslimat sandığı → sabah kaydı | PASS | 5,1 sn |
| finale | 5. bölüm ödülü → kutlama → final → serbest oyun; duraklat menüsünden yeniden izlenir | PASS | 5,1 sn |
| furniture | Depodan yerleştir, geçersiz yer reddi, taşı, geri al, depoya koy; hepsi ekran düğmeleriyle, düzenlerken zaman durur | PASS | 6,9 sn |
| garden-forest-fish | Bahçe, odun, toplama ve balık gerçek tıklama/E ile; envantere girer | PASS | 15,5 sn |
| http | Yerel http sunucusundan açılış ve oynanış, dışarı istek yok | PASS | 3,3 sn |
| import-export | Dışa aktarılan dosya başka yuvaya alınır; bozuk dosya ve dolu yuva doğru karşılanır (üretim yapısı) | PASS | 5,5 sn |
| lang-switch | Oyun içinde TR ↔ EN: HUD, hedef, paneller ve belge dili anında değişir | PASS | 1,8 sn |
| layout-1280x720 | Tüm paneller 1280×720 DPR1 tr-TR: taşma, kesik yazı, yazı ≥12 px, eksik metin | PASS | 20,3 sn |
| layout-1920x1080 | Tüm paneller 1920×1080 DPR1 en-US: taşma, kesik yazı, yazı ≥12 px, eksik metin | PASS | 24,0 sn |
| layout-740x360 | Tüm paneller 740×360 DPR1 tr-TR: taşma, kesik yazı, yazı ≥12 px, dokunma hedefi ≥44 px, eksik metin | PASS | 19,6 sn |
| layout-844x390 | Tüm paneller 844×390 DPR2 en-US: taşma, kesik yazı, yazı ≥12 px, dokunma hedefi ≥44 px, eksik metin | PASS | 22,7 sn |
| maps-seasons | 6 harita × 4 mevsim: öğle, gece, akşam, sabah; güneş, yağmur, sis, kar | PASS | 29,0 sn |
| multi-tab | Aynı yuvayı açan ikinci sekme uyarılır; devralınca ilki kaydı bozmadan bırakır | PASS | 6,2 sn |
| no-click-through | Panel açıkken tık ve tuş dünyaya geçmez; ardışık çift tık tek işlem yapar | PASS | 3,0 sn |
| pause-10s | Panel açık 10 sn, sekme gizli ve pencere odaksızken saat ilerlemez | PASS | 18,3 sn |
| perf | 24 koltuklu R5 salonu, 20+ müşteri, 1920×1080: tik ve kare süreleri | PASS | 38,9 sn |
| perf-mobile | Telefon benzetimi 844×390 DPR3, işlemci 4 kat yavaş (gerçek cihaz değildir): kare süresi | PASS | 8,9 sn |
| quota | Kota dolunca kullanıcı uyarılır, oyun sürer; depolama kapalıysa bellek uyarısı | PASS | 6,1 sn |
| rotate | Dikey telefonda döndürme ekranı, oyun durur, yataya dönünce sürer | PASS | 4,7 sn |
| save-recovery | Kayıt: bozuk birincil → yedek; ikisi bozuk → açıklama + ham dışa aktarma; silme onayı | PASS | 4,1 sn |
| staff-hire | Çalışan mesaisi defterden başlatılır; ücret bir kez kesilir ve çalışan mesaiye geçer | PASS | 2,9 sn |
| static-scan | Teslim HTML ve JS: dış adres, fetch/XHR/WebSocket/eval, geliştirici kancası ve emoji yok | PASS | 0,0 sn |
| touch-joystick | Dokunmatik: sol yarıda joystick yürütür, sağda Eylem düğmesi, hedefe dokununca gidip yapar | PASS | 3,1 sn |
| tutorial-1280x720 | Üretim HTML’si, file://, ağ kapalı: yeni oyun → öğretici → servis → ödeme → posta siparişi (fare+klavye, DPR1) | PASS | 72,2 sn |
| tutorial-740x360 | Üretim HTML’si, file://, ağ kapalı: yeni oyun → öğretici → servis → ödeme → posta siparişi (dokunma, DPR2) | PASS | 69,2 sn |
| tutorial-844x390 | Üretim HTML’si, file://, ağ kapalı: yeni oyun → öğretici → servis → ödeme → posta siparişi (dokunma, DPR1) | PASS | 70,9 sn |
| viewer | Varlık görüntüleyici: kapsam %100, eksik/boş/kopya 0, arama, PNG dışa aktarma, ağ yok | PASS | 2,4 sn |
| web-zip | Web.zip açılır: file:// ve http ile çalışır, dış istek yok, tek HTML ile aynı kayıt biçimi | PASS | 3,7 sn |
<!-- /e2e -->

## Performans

Ölçümler ekransız Chromium'un yazılımsal çizimiyle alındı; gerçek telefonu temsil etmez.

<!-- perf -->
| Ölçüm | 1920×1080, 24 koltuklu R5 salonu | 844×390, 3× çözünürlük, işlemci 4 kat yavaş |
|---|---:|---:|
| Müşteri | 23 | 6 |
| Kare hızı | 59,9 | 20,8 |
| Kare işi, ortanca | 0,9 ms | 4,4 ms |
| Kare işi, %95 | 1,6 ms | 10,3 ms |
| Simülasyon adımı | 0,017 ms | – |
| JS belleği | 13 MB | – |
<!-- /perf -->

Telefon benzetimindeki düşük kare hızı, 3 kat çözünürlükte ekran kartı olmadan çizimden gelir. Oyunun kendi kare işi 16,7 ms sınırının altındadır, ama akıcılık gerçek cihazda doğrulanmadı.

## Görsel inceleme

Ekran görüntüleri tek tek bakılarak incelendi: 26 panel dört çözünürlükte, 6 harita dört mevsim ve dört saatte, öğretici, kayıt hataları, dikey ekran, final. Örnekler `docs/screens/` klasöründedir.

Testlerin ve bu incelemenin bulduğu, düzeltilip yeniden sınanan hatalar `CHANGELOG.md` dosyasında listelidir.

## Bilinen açık hata

Yok.

## Yeniden çalıştırmak

```
node scripts/build.mjs && npm test && node tests/e2e/run.mjs
```
