# Bilinen sorunlar

## Bilinen sorunlar ve sınırlar
- **Ses kulakla dinlenmedi.** Efektler ve müzik çalışırken üretiliyor; testler sesin başladığını, ayarlara uyduğunu ve hata vermediğini doğruluyor, kulağa hoş gelip gelmediğini doğrulamıyor.
- **Denge ölçümü insan verisi değildir.** Kurallı bir deneme oyuncusu oynadı. Bitirme oranı gerçek oyuncularda farklı çıkabilir.
- **Tufan zorluğunu deneme oyuncusu hiç bitiremedi** (40 koşuda 0). Uzman bir insanın bitirip bitiremeyeceği bilinmiyor; buna bağlı bir başarım var.
- **100. dalga başarımı doğrudan görülmedi.** Deneme oyuncusunun Kolay'daki en iyi sonsuz koşusu 89. dalgaydı.
- **Kare süresi yalnız ekran kartsız kapta ölçüldü.** 1.1.0'da %95'lik değer iki ayarda da dört ölçümün dördünde 16,7–16,8 ms (1.0.1'de yüksek ayar 16,8 ile 33 ms arasında oynuyordu). Gerçek telefonda ölçülmedi. Tam ekran düğmesi de gerçek telefonda denenmedi.
- **Piksel boyu her ekranda tam sayı olamıyor.** Küçük pencerede veya yüzde büyütmeli ekranda sahne pikselleri bir ekran pikseli farkla değişen boyda görünebilir. Arayüz pikselleri mümkün olan en yakın tam sayıya oturtulur.
- **Element odakları eşit değil.** Tek elementle Normal'de bitirme %50 (Toprak) ile %83 (Ateş) arasında; tablo denge raporunda. Kaos Ocağı da öbür ocaklardan zor (%40).
- **Yeni profil biraz dezavantajlı olabilir.** Kilitler sayısal güç vermez, ama deneme oyuncusu bütün içerikle Normal'i %62, yalnız başlangıç içeriğiyle %53 bitirdi (200 eşleştirilmiş tohum, fark 9 ± 9 puan). Kesin değil; ayrıntı denge raporunda.
- **Almanca, Fransızca, İspanyolca ve Portekizce metinler anadili konuşan biri tarafından okunmadı.**
- **Yarım koşu dışa aktarılmaz.** Dosyaya yalnız profil yazılır.
- `file://` ile açılan dosyada kayıt tarayıcıya bağlıdır. Dosyayı taşımak veya gizli pencere kullanmak kaydı görünmez yapabilir; Dışa Aktar bunun içindir.

## Denenmeyenler
| Konu | Neden |
|---|---|
| Firefox, Safari, eski Chrome | Bu kapta yalnız Chromium var |
| Gerçek telefon, tablet, dokunmatik ekran | Cihaz yok; dokunma tarayıcıda benzetildi |
| Gerçek gamepad | Cihaz yok; tarayıcı arayüzü benzetildi |
| Ekran kartıyla veya telefonda kare süresi, ısınma, pil | Ölçümler ekran kartsız kapta yapıldı |
| Ekran okuyucuyla oynama | Yalnız etiketlerin varlığı denendi |
| İnsan oyuncuyla oynanış testi | Yapılmadı |

## Paket şablonları
- **Electron:** şablon bir kez kuruldu ve sanal ekranda açıldı. Mağaza yapısı menüye geldi, sayfanın Node erişimi yoktu, adaptör olmadığı için demoda kaldı. Kurulum dosyası üretilmedi, imzalanmadı.
- **Capacitor:** paketler kuruldu ve Android projesi oluşturuldu. APK derlenmedi (Android SDK gerekir). iOS denenmedi (macOS ve Xcode gerekir).
- **Satın alma:** yalnız sahte adaptörle iptal, bekleme, hata, doğrulanmamış, doğrulanmış ve geri yükleme durumları denendi. Gerçek mağazayla hiçbir işlem yapılmadı.

## Yayın kontrol listesi
| İş | Durum |
|---|---|
| Oyun, görüntüleyici, manifest, kaynak ZIP | hazır |
| Birim ve tarayıcı testleri | bu raporda |
| Gerçek cihazlarda ve diğer tarayıcılarda deneme | **yapılacak** |
| İnsan oyuncularla denge ve ses değerlendirmesi | **yapılacak** |
| Uygulama kimliği, imza anahtarları, mağaza hesapları | **sahibinden** |
| Fiyat ve ürün kimliği, gerçek satın alma adaptörü, makbuz doğrulama | **sahibinden** |
| Gizlilik metni, yaş derecelendirmesi, mağaza görselleri | **sahibinden** |
| "Orbforge" ve "Aetherfall" adları için marka araştırması | **yapılmadı** |
