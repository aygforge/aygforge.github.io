# ORBFORGE: Aetherfall – QA raporu

Sürüm 1.1.0 · birim testleri 2026-12-31 14:52 UTC · tarayıcı testleri 2026-12-31 14:51 UTC · ortam: linux 6.18.44-fc-v5796, 4 çekirdek, Node v22.24.0, başsız Chromium (Playwright), ekran kartı yok.

Bu rapor `tools/qa-report.mjs` tarafından testlerin gerçek çıktısından yazılır. Bilinen sorunlar bölümü elle tutulur.

| Paket | Komut | Geçen | Kalan |
|---|---|---|---|
| Birim | `node tests/run.mjs` | 364 | 0 |
| Tarayıcı | `node tests/browser.mjs` | 186 | 0 |

Koşulan bütün testler geçti. T001–T050 kimliklerinin hepsi koşuldu; atlanan test yok.

## Test matrisi
| Kimlik | Konu | Denetim | Yer | Sonuç |
|---|---|---|---|---|
| T001 | İçerik sayıları ve başvurular | 6 | birim | geçti |
| T002 | Aynı tohum aynı atış | 2 | birim | geçti |
| T003 | Çarpışma kenarları, tünelleme yok | 2 | birim | geçti |
| T004 | 1600 tohumlu atış, kurtarma | 1 | birim | geçti |
| T005 | Bölünme ve dönüş sınırları | 3 | birim | geçti |
| T006 | Enerji eşikleri | 2 | birim | geçti |
| T007 | Element ve eşitlik | 1 | birim | geçti |
| T008 | Kapı sonuçları ve nişan | 2 | birim | geçti |
| T009 | Ön izleme dürüstlüğü | 1 | birim | geçti |
| T010 | Ücretli ve ücretsiz küre tek işlem | 5 | birim | geçti |
| T011 | Üçlü birleştirme | 1 | birim | geçti |
| T012 | Uyuşmayan üçlü reddi | 1 | birim | geçti |
| T013 | 5★ üst sınırı | 1 | birim | geçti |
| T014 | Hedef yuva ve otomatik birleştirme | 2 | birim | geçti |
| T015 | Saha, yedek, gelen kutusu | 2 | birim | geçti |
| T016 | Satış ve para, kâr döngüsü yok | 3 | birim | geçti |
| T017 | Hedefleme | 2 | birim | geçti |
| T018 | Mermiler | 1 | birim | geçti |
| T019 | İyileştirme | 1 | birim | geçti |
| T020 | Sekiz tepkime | 2 | birim | geçti |
| T021 | Bağ eşikleri | 3 | birim | geçti |
| T022 | Savaş sınırları | 1 | birim | geçti |
| T023 | Sızıntı | 1 | birim | geçti |
| T024 | Zaman aşımı | 1 | birim | geçti |
| T025 | Hız eşitliği | 2 | birim | geçti |
| T026 | Dalga düzeni | 2 | birim | geçti |
| T027 | Boss evreleri ve uyarılar | 13 | birim | geçti |
| T028 | Bölge seçimi | 2 | birim | geçti |
| T029 | Koşu sonu ve sonsuz | 3 | birim | geçti |
| T030 | Günlük tohum | 1 | birim | geçti |
| T031 | Ustalık denetleyicileri | 2 | birim | geçti |
| T032 | Deneme alanı profile yazmaz | 1 | birim | geçti |
| T033 | Kilitler | 3 | birim | geçti |
| T034 | Kayıt gidiş dönüş | 4 | birim, tarayıcı | geçti |
| T035 | Atış sırasında kapanma | 1 | birim | geçti |
| T036 | Savaş sırasında kapanma | 3 | birim, tarayıcı | geçti |
| T037 | Ödül tekrarı yok | 2 | birim | geçti |
| T038 | Bozuk kayıt | 7 | birim, tarayıcı | geçti |
| T039 | İçe ve dışa aktarma | 11 | birim, tarayıcı | geçti |
| T040 | Eski sürüm kaydı | 1 | birim | geçti |
| T041 | Demo ve tam sürüm hakkı | 16 | birim, tarayıcı | geçti |
| T042 | Diller, metin taşması, eğitim | 18 | birim, tarayıcı | geçti |
| T043 | Klavye, fare, dokunma, gamepad | 41 | tarayıcı | geçti |
| T044 | Boyutlanma ve güvenli alan | 5 | tarayıcı | geçti |
| T045 | Duraklatma ve arka plan | 6 | tarayıcı | geçti |
| T046 | Ses ve hareket ayarları | 13 | tarayıcı | geçti |
| T047 | 100 dalga, bellek, kare süresi | 10 | tarayıcı | geçti |
| T048 | Varlık görüntüleyici | 24 | tarayıcı | geçti |
| T049 | Hata ve ağ isteği yok | 30 | tarayıcı | geçti |
| T050 | Eğitim → demo → tam koşu | 11 | birim, tarayıcı | geçti |
| ELITE | Elit yetenekleri | 24 | birim | geçti |
| ENEMY | Normal düşman yetenekleri | 60 | birim | geçti |
| FORGE | Sekiz ocak farklı | 1 | birim | geçti |
| MOD | 60 modül × 3 kademe | 60 | birim | geçti |
| MODCAP | Kapalı yuvadaki modül | 1 | birim | geçti |
| PAS | 100 güç | 103 | birim | geçti |
| PIXEL | Piksel çizimler, yazı tipi, siluet farkları | 13 | birim | geçti |
| UNIT | Birlikler ve yıldızlar | 9 | birim | geçti |

## İçerik kaydı
Kayıt denetimi sorun bulmadı.

| Tür | Beklenen | Bulunan |
|---|---|---|
| Birlik | 48 | 48 |
| Birlik × yıldız | 240 | 240 |
| Küre | 12 | 12 |
| Modül | 60 | 60 |
| Modül × kademe | 180 | 180 |
| Güç | 100 | 100 |
| Ocak | 8 | 8 |
| Biyom | 6 | 6 |
| Normal düşman | 60 | 60 |
| Elit | 24 | 24 |
| Boss | 12 | 12 |
| Mod | 5 | 5 |
| Zorluk | 5 | 5 |
| Ustalık sınavı | 30 | 30 |
| Başarım | 100 | 100 |
| Tepkime | 8 | 8 |
| Dil | 6 | 6 |

## Ustalık sınavları geçilebiliyor mu
Her sınavı deneme oyuncusu Normal zorlukta 30 ayrı tohumla oynadı (`node tools/scenarios.mjs 30`). Geçme, hem sınavın bitmesi hem hedefin tutması demektir. Hiçbir sınav geçilemez durumda değil.

| Sınav | Geçme | Sınav | Geçme | Sınav | Geçme |
|---|---|---|---|---|---|
| S01 İlk Nöbet | 30 / 30 | S11 Çift Kırağı | 30 / 30 | S21 Bumerang | 27 / 30 |
| S02 Üçü Bir | 29 / 30 | S12 Cam Fırtınası | 30 / 30 | S22 Fısıltı | 30 / 30 |
| S03 İki Kök | 30 / 30 | S13 Sıcak El | 28 / 30 | S23 Kara Güneş | 29 / 30 |
| S04 Sağlam Çit | 29 / 30 | S14 Kırılmaz | 30 / 30 | S24 Boş Kese | 30 / 30 |
| S05 Dört Nöbetçi | 14 / 30 | S15 Sade Ordu | 28 / 30 | S25 Alacakaranlık | 29 / 30 |
| S06 Dört Alev | 30 / 30 | S16 Yağmur | 15 / 30 | S26 Dört Zanaat | 20 / 30 |
| S07 Ağır El | 30 / 30 | S17 İletken | 28 / 30 | S27 Beş Renk | 30 / 30 |
| S08 Kazan Dairesi | 30 / 30 | S18 Dört Yay | 30 / 30 | S28 Dördüncü Yıldız | 15 / 30 |
| S09 İnce İşçilik | 30 / 30 | S19 Çok Yönlü | 30 / 30 | S29 Dolu Küre | 9 / 30 |
| S10 Zamana Karşı | 18 / 30 | S20 İki Kapı | 28 / 30 | S30 Son Dörtlü | 12 / 30 |

## Gerçek sayfada tam geçiş
Eğitim, on demo dalgası ve otuz dalgalık Kolay koşu tek tek tıklanarak oynatıldı (karar veren: `src/sim/bot.js`, insan değil). Koşu 30. dalgada zaferle bitti: çekirdek 112, 43 birleştirme, 31 başarım. Aynı tohum Node'da da oynatıldı ve otuz dalganın çekirdek değerleri birebir aynı çıktı.

## Ekran denetimi
Dört görünümde (1280×720, 960×540, 844×390, 740×360) altı dilde toplam 846 ekran açıldı. Her birinde kırpılmış veya taşan metin, ekran dışına çıkan düğme, ezik resim ve çevrilmemiş anahtar arandı.

## Başarım ölçümü
Hedef: %95'lik kare süresi masaüstünde 25 ms, düşük ayarda 33 ms; bellek 180 MB.

| Ayar | Kare | Ortalama | %95 | Sahnedeki aktör |
|---|---|---|---|---|
| Yüksek, 1280×720 | 371 | 16.7 ms | 16.8 ms | 24 |
| Düşük, 844×390 | 370 | 16.7 ms | 16.8 ms | 24 |

Ölçüm 29. dalgada, 3× hızda, ekran kartı olmayan bu kapta yazılımla çizilerek yapıldı (Intel(R) Xeon(R) Processor @ 2.30GHz). Gerçek telefon sonucu değildir.

| Ayar | Art arda dalga | Bellek (JS yığını), dalga 10 / 30 / 50 / 70 / 90 / 100 | En kalabalık an | Süre |
|---|---|---|---|---|
| Yüksek, 1280×720 | 100 | 17.2 / 20.4 / 20 / 19.6 / 21 / 20.5 MB | 20 düşman | 62 sn |
| Düşük, 844×390 | 100 | 16.9 / 20.1 / 19.9 / 19.4 / 20.7 / 20.2 MB | 20 düşman | 82 sn |

JS yığını hazır çizim karelerini içermez. Önbellek en çok 1600 kare tutar; duran bir kare birlikte ortalama 8 KB, boss'ta 40 KB'tır.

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
