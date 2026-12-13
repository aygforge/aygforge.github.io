# Kepçe Ustası / Ladle Master — V1.2

Temel: kullanıcının gönderdiği **V1.1 imzalı AAB** (`com.aygforge.ladlemaster`, versionName 1.1, versionCode 2).
V1.1 yalnız derlenmiş paket olarak geldiği için içindeki web derlemesi V1.0 kaynağıyla karşılaştırıldı ve bütün V1.1
değişiklikleri kaynağa taşındı; ardından V1.2 değişiklikleri eklendi.

## V1.1 → kaynak (doğrulandı)
- ~470 metnin İngilizce karşılığı (`LM_EN ? en : tr`), `src/lang.js` dili açılışta doğrulanmış kayıttan okur; dil değişince sayfa yenilenir, sıfırlama dili korur.
- JSON verilerindeki adlar (level, boss, bölüm, ekipman, dungeon) için İngilizce yamalar: `src/data/lang_en_patches.json` + `langPatch.js`.
- Bölüm 4–12 malzeme adları tarif etiketlerine eklendi (V1.0'da eksikti), düğme etiketleri sığmazsa küçülür.
- Paket kimliği `com.aygforge.ladlemaster`, oyun adı EN'de "Ladle Master".
- Doğrulama: dil TR/EN sabitlenerek alınan iki derlemenin metin kümeleri V1.1 paketiyle karşılaştırıldı (TR tarafı birebir; farklar yalnız sürüm metni / yazı tipi).

## V1.2
1. **Tam ekran:** Android'de durum ve gezinme çubukları gizli (sürükleyici mod, kaydırınca kısa süre görünür), çentik alanı kullanılır, ekran açık kalır. Oyun yüksekliği sistem çubukları kalktıktan sonra hesaplanır (en fazla 22:9), ekran boyutu sonradan değişirse menü yeniden ölçeklenir; koşu hiçbir zaman yeniden başlatılmaz.
2. **Titreşim:** WebView'da `navigator.vibrate` çalışmadığı için native `@capacitor/haptics` + `VIBRATE` izni. Her atışta hafif, büyük yağ/kritikte orta, öldürmede orta, boss ölümü ve boss fazında güçlü titreşim (Ayarlar → Titreşim ile kapatılabilir; sürekli vızıltı engellenir).
3. **Yeni arayüz:** yuvarlak, kalın konturlu "casual mobil" stil — Fredoka yazı tipi (yerel paket, çevrimdışı), 3B şeker butonlar, üstte para/parça/mühür/enerji kapsülleri ve ayar çarkı, bölüm başlığı + level kapsülü, şef ile sıradaki final düşmanını gösteren sahne kartı, büyük kırmızı OYNA, yan kısayollar (Görevler, Kule; ödül varsa kırmızı nokta), ikonlu 5 karolu alt menü (Mağaza, Geliştir, Leveller, Ekipman, Dungeon), şeritli başlık ve kırmızı yuvarlak X ile kapanan paneller. 13 yeni özgün pixel ikon. Savaş ekranı ve sonuç/yetenek panelleri aynı kitle otomatik yenilendi.
- Debug derlemesi `com.aygforge.ladlemaster.debug` adıyla kurulur; imzalı Play sürümünün yanına yüklenebilir.
- Sürüm: versionName 1.2, versionCode 3.

## V1.2.1 (versionCode 4)
- **Kaydet ve çık sonrası donma düzeltildi.** Duraklatma menüsü sahne saatini durduruyordu; "Kaydet ve çık" saati açmadan çıkıyordu ve Phaser aynı sahneyi yeniden başlatınca bu durdurulmuş saati koruyordu. Devam edince ilk salvonun bitiş zamanlayıcısı hiç çalışmadığı için oyun `VOLLEY` aşamasında donuyor, şef ateş etmiyordu. Saat artık her başlangıçta ve çıkışta açılıyor. Regresyon testi: `tests/e2e/resume-smoke.mjs` (düzeltmesiz kodda FAIL, düzeltmeyle PASS).
- **Titreşim:** uygulamaya özel native eklenti `GameHapticsPlugin` (MainActivity'de kayıtlı). Titreşimleri Android 13+'ta MEDIA, 8–12'de GAME kullanım türüyle gönderir; böylece MIUI/HyperOS/One UI gibi sistemlerin "dokunma titreşimi kapalı" veya Rahatsız Etmeyin ayarında sessizce düşürmesi engellenir. Atış/öldürme/boss titreşimleri daha uzun ve güçlü (28/42/70 ms). Ayarlar → Titreşim yanında **DENE** düğmesi: güçlü bir titreşim gönderir ve cihaz titreşim motoru bildirmiyorsa / sistem reddederse bunu söyler.

## V1.3 (versionCode 5) — oyuncu geri bildirimleri
- **"Dili okuyamadım":** oyun ilk açılışta **dil seçim ekranı** gösterir (Türkçe / English, bayraklı büyük düğmeler); telefonun diline göre doğru seçenek önerili (yeşil) gelir. Seçim kaydedilir; Ayarlar → Dil aynı ekranı açar. Kayıt yokken ilk açılış da cihaz dilini kullanır (Türkçe dışındaki her dil → İngilizce). Mevcut oyunculara bu ekran bir kez gösterilir. İngilizce modda ekrana gelen 272 metnin tamamının İngilizce olduğu tarayıcıda denetlendi; L31+ giriş başlığındaki boş kural etiketi düzeltildi.
- **"Tencere ve kepçe için kısa bir görsel ipucu":** ilk koşuda (Ayarlar → Eğitimi tekrarla ile yeniden) gerçek öğeleri gösteren kısa, oyunu durdurmayan ipuçları: 1) tencere çerçevelenir, kepçeyi takip eden **dokunan el** + "DOKUN!"; 2) ilk yakalamadan sonra şefin altındaki mühimmat sırası işaretlenir ("her topçuk = 1 atış, şef kendisi ateş eder, altın = güçlü"); 3) düşmanların her tur yaklaştığı; 4) ikinci turda kalabalık topçuklara nişan alma; 5) ilk kart seçiminde kartların ne yaptığı.
- Testler: `tests/e2e/first-run-smoke.mjs` (en-US ve tr-TR: dil önerisi, gerçek tıklamayla seçim, 4 eğitim adımı) — ikisi de PASS.

## V1.4 (versionCode 6) — AdMob (kullanıcının kaynağı)
- Kaynak: `LadleMaster_V1.4_AdMob_Source.zip` (V1.3 + `GameAdsPlugin` / Google Mobile Ads 25.5.0 + UMP 4.0.0). Burada derlendi: `npm test` 136/136, web build, `assembleDebug` + `bundleRelease` (test reklam) + `bundleRelease -PproductionAds=true` (gerçek reklam) — hepsi başarılı; dex içinde `PRODUCTION_ADS` değeri sırasıyla false / true doğrulandı. AAB'ler imzasız.
