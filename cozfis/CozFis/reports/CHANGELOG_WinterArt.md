# CozFis · Yılbaşı Fenerleri 2027

Temel sürüm 0.5.0 (VC10) · com.aygforge.cozfis

- 57 etkinlik görseli mevcut PB ve Atlas sistemiyle yeniden çizildi. Kasaba cepheleri, lambalar, panolar, geçitler, Kayıp Hediye Bürosu, vitrinler ve beş aşamalı ağaç ortak çarşı çizimlerini kullanıyor.
- Donmuş İskele, Fenerli Sahil ve Kuzey Yıldızı Suları farklı kıyılara kavuştu. Su yansımaları, kar, kuzey ışıkları ve fener ışığı hareketli. Av noktaları arasında yürüyen karakter kıyıda kalıyor.
- Altı tür ve gizli Noel Baba Balığı, yakalama ve koleksiyon ekranlarında aynı merkezi çiziciyi kullanıyor. Kayıp hediye, dokuz ev dekoru, iki tekne boyası, giysiler, başlıklar, atkı ve şeker kamışı oltası yenilendi.
- Etkinlik menüsüne küçük manzaralar, mağazaya ürün önizlemeleri, koleksiyona geniş balık kartları eklendi. Mevcut metinler, tarihler, ödüller ve olasılıklar korundu.

## Oynama

Preview dosyası yatay ekranda doğrudan meydanı açar. Sağ alttaki fenerden Kayıp Hediyeler ekranına girip 25 hediyeyi teslim ederek ağacı tamamlayabilirsin. Örnek oturum bellekte çalışır, yenilenince başa döner. Standalone dosyası normal menüyü açar. Etkinliğin kaynak ayarı olan `enabled: false` korunur.

## Kaynak ve doğrulama

0.5.0 kaynak ZIP’i bulunmadığından VC10 AAB içindeki web kaynakları önceki çarşı projesinin Android ve geliştirme dosyalarıyla birleştirildi. VC10 etkinlik yapılandırması ve çeviri dosyası birebir korundu. Özgün VC10 geliştirme araçlarının tümü AAB içinde yoktu. Görsel envanteri, önizleme üreticisi ve hedefli etkinlik testi bu pakette yer alıyor.

- Çevrimdışı Chromium’da 57 kayıt iki kez çizildi. Hepsi dolu, tekrarlanabilir ve eski çizimden farklı. Diğer 70 balığın piksel çıktısı, 60 karakter pozu için el konumları ve sekiz tekne/boya eşleşmesinde temel ölçüler önceki sürümle aynı.
- Altı dilde oyunun yerleşik testleri dil başına 139/139 geçti. 740×320 boyutunda altı dil, 844×390 boyutunda önizleme ve 1280×720 boyutunda 23 karşılaştırma kontrol edildi. Görüntüler, aynı koşulları sağlamak için örnek oyun durumlarıyla çalışan sahnelerden alındı. Yakalama kartları oyunun kendi sonuç işleviyle açıldı.
- VC10’da oluşturulan örnek kayıt yeni kodda açıldı. Önizlemede hediye teslimi, ağaç ilerlemesi, koya geçiş, olta atışı ve yenileme denendi.
- Fiziksel Android, uzun süreli performans, AdMob ve imzalı AAB sınanmadı. VC10 raporundaki özgün 21 maddelik test dosyası pakette bulunmadığından tekrar çalıştırılmadı. Bu teslim yeni bir Android sürümü içermez.
