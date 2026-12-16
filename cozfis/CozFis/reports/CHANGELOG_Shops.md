# CozFis · Fırın ve Olta Dükkânı

Ev ve çarşı pilotunun devamı. Android sürüm adı 0.4.6, sürüm kodu 8. Bu görsel pilot için AAB oluşturulmadı.

- **Olta Dükkânı** — Olta ve şamandıra amblemi, turkuaz tente, ahşap kamış fıçısı, makaralar ve iki ışıklı vitrin. Tabelada oyunun mevcut tam mağaza adı kullanılıyor.
- **Fırın** — Buğday başaklı ekmek amblemi, kiremit çatı, tuğla cephe, ekmek sepeti, raflar ve hafif köz animasyonlu kemerli taş fırın. Duman yeni bacayla hizalandı.
- **Kasaba** — Kapılar mevcut giriş noktalarına taşındı. Şenlik bayrakları sokak boyunca çatı amblemlerinin üzerine alındı. Dükkân işlevleri, fiyatlar, kayıtlar ve çeviriler korunuyor.

İki cephe de diğer dükkânlarla aynı PB çizim yardımcılarını ve mevsim atlaslarını kullanıyor. Harici görsel ve yeni bağımlılık eklenmedi. Kaynak kökünde `node tools/build/build.js` tek dosyalık sürümü oluşturur. Çizim kodunu değiştirirseniz önce Playwright ve Chromium kurulu ortamda `npm run export-assets` çalıştırın.

## Kontrol

Chromium'da tek dosya çevrimdışı açıldı. 139 dahili kontrolde hata görülmedi. Altı dilde iki dükkâna da giriş düğmesiyle ulaşıldı. Dört mevsim ve altı dil için cephelerin prosedürel ve atlas pikselleri eşleşti. Şenlik günlerindeki üst çubukta yer açmak için hava ve günlük etkinlik düğmeleri simgeyle gösteriliyor. Önce ve sonra arşivinde aynı kamera ve oyun koşullarıyla oluşturulmuş sekiz çift gerçek ekran var. Fiziksel Android cihazda test yapılmadı.

# CozFis · Ev ve çarşı pilotu

Önceki A–F pilotunun üzerine uygulandı. Android 0.4.6 (versionCode 8) ve paket adı `com.aygforge.cozfis` korundu. Bu aşamada AAB üretilmedi.

- Ev yandan görünüşle çizildi. Mobilyalar, desenli kilimler, pencere ve mevsimlik koy manzarası aynı odada birleşiyor. Masa, raf ve pencere dekorlarının şeffaf kenarları hesaba katılıyor. Kupa sıraları ve rekor çerçeveleri ayrıldı. Karakter akvaryumların önünden geçiyor.
- Balık Hali buzlu satış tezgâhları, Butik elbise vitrinleri, Tekne Atölyesi palanga ve kızak, Ev Eşyaları koltuk ve seramiklerle yenilendi. Çay Bahçesi fincan tabelalı kafe, Lokanta kemerli pencereli ve kareli masa örtülü restoran olarak çizildi. Sipariş panosu aynı yerde.
- Tüm çizimler mevcut PB ve atlas sistemiyle üretildi. Çizim modülü `src/rendering/06_waterfront.js` dosyasında. Çeviriler, kayıtlar, ekonomi, etkileşim noktaları ve Android kodu korunuyor. Dar ekranlarda ev düğmesi ve iki dilde üst çubuğun boşlukları düzenlendi.

## Kontroller

Chromium'da çevrimdışı tek dosya 139/139 dahili kontrolden geçti. 40 dekorun ikonları ve yüzeylere oturanların alt sınırları kontrol edildi. Altı dil ve dört mevsimde ev ile kasaba ana katmanının atlas ve kod çıktıları eşleşti. Beş yatay ekran ölçüsünde seçili ev ve kasaba kontrollerinde son testte yatay taşma saptanmadı. Projenin eski örnek kayıt testi iki yönde geçti.

Modüler HTTP sürümünde ağ sonradan kesilince Yeşil Koy atlası için istek hatası önceki pilotta ve bu sürümde tekrarlandı. Sahne her iki koşuda da açıldı. Teslim edilen gömülü HTML’de aynı çevrimdışı testte istek hatası yoktu. Fiziksel Android cihaz, pil ve reklam çalışması test edilmedi.

Kaynak kökünde `node tools/build/build.js` ile tek dosya yeniden üretilebilir. Çizim değişirse önce Playwright ve Chromium ile `npm run export-assets` çalıştırın. Karşılaştırma için 17 çift gerçek oyun görüntüsü alındı. Bunlarda kullanılan örnek kayıtlar oyuna eklenmedi.
 
# CozFis · Görsel pilot A–F

Android sürümü 0.4.6 (8), paket `com.aygforge.cozfis`. Kaynak ZIP ile yüklenen AAB’nin 82 web dosyası eşleşti. Sürüm ve imzalama ayarları korunuyor. Bu pilot için AAB üretilmedi.

- **Menü ve navigasyon** — Piksel logo, kayıtlı oyuna devam düzeni, ikonlar, kaynak göstergeleri, düğme yüzeyleri ve ortak panel stilleri.
- **Kasaba** — Ev, olta dükkânı, fırın, ağaçlar, sokak lambaları, yol ve mevsim renkleri. Kapı konumları aynı.
- **Sakin Liman** — Kıyı, İskele Ucu, yelkenliler, fener, deniz yansımaları, şamandıra ve av göstergeleri.
- **Balıklar** — Sardalya, istavrit, kefal, zargana, sarpan, iskorpit, lüfer ve yelken balığı. Yönler ve silüetler aynı çizimden üretiliyor. Ansiklopedi ve sonuç kartı yenilendi.
- **Ekipman ve karakter** — Beş olta, temel yem, solucan, karides, klasik şapka, bere, mavi tişört, yelek ve portre ayrıntıları.

## Doğrulama

Chromium’da standalone çevrimdışı açıldı ve 139/139 dahili kontrol geçti. 70 balığın iki yönü ve 231 ikon, kod ile atlas arasında piksel düzeyinde eşleşti. 104 karakter pozu ve görünüm birleşiminde boyutlar ve el konumu korundu. Örnek 0.4.6 kaydı iki yönde okundu.

Altı dilde beş yatay boyutta seçili ekranların taşma kontrolleri yürütüldü. Paralel testler sırasında bir koşuda yürüme adımı süresinde tamamlanmadı ve altı bağlantılı rehber kontrolü başarısız oldu. Tek başına tekrarlandığında 24/24 geçti. Modüler HTTP testinde bağlantı kesildiğinde bir kez kaynak yükleme hatası görüldü, son koşuda tekrarlanmadı. Gömülü standalone için çevrimdışı istek hatası görülmedi.

Karşılaştırmalarda oyun içi test durumları kullanıldı. Oynanabilir dosya test kaydı içermez. Android cihaz performansı, pil, reklam ve yerel köprü çalışma zamanı doğrulanmadı. Kaynakta Yılbaşı Fenerleri 2027 veya etkin bir AdMob yapılandırması tespit edilmedi.

## Kaynak

Yeni çizim yardımcıları `src/rendering/06_harbour.js` içinde, arayüz kuralları `css/harbour.css` içinde. Paket güncel atlasları içerir. Tek dosyayı proje kökünde `node tools/build/build.js` ile yeniden üretin. Çizim kodu değişirse önce Playwright ve Chromium kurulu ortamda `npm run export-assets` çalıştırın. Eski referans ve geçmiş raporlar orijinal proje belgeleridir.
