# v0.9.2 (VC28) — Yakında açılacak bölgeler · 28.12.2026

- Başak Kasabası ve Pusula Adaları şimdilik kapalı. Düğmeleri (alt çubuk, kasaba haritası, pencereler) soluk görünür; dokununca 6 dilde "Çok yakında bir sonraki güncellemede" yazar. Ana kasaba (dükkân içleri, damga defteri, dostlar), evdeki odalar, tekneler ve Yılbaşı kasabası açık.
- Yayınlamak için `src/release/coming_soon.js` içindeki `state = { farm: true, isles: true }` değerlerini `false` yapıp yeni sürüm almak yeterli.
- Hiçbir ilerleme silinmez: alınmış eşyalar, sedefler, kiler ve bahçe kayıtta durur. Kaydı kapalı bir bölgede kalmış oyuncu ana kasabada açılır. Ocağı ya da fırını olan oyuncu evde pişirmeye devam eder; olmayanda mutfak düğmesi soluktur.
- Yalnız ada balıklarına yarayan üç yem (krill, sedef kaşık, ışıklı yem) kapalıyken satışta görünmez; elinde olan kullanabilir. Liman rehberi kasaba haritasına taşındı.
- Düzeltme: balık hali içine girilen bir oda olunca yeni oyuncu rehberi orada susuyordu; artık Victor düğmesini gösterir.
- Testler: yeni `tests/coming-soon.js`; dükkân odaları ve yeni kayıt yuvası (`…_kiyi`) için eski testler güncellendi. Gerçek cihazda denenmedi.

# v0.9.1 (VC27) — Kıyı Hikâyeleri · dışarıda hazırlanan sürümün kaynağa alınması

- VC25–27 değişiklikleri tek dosyalık `CozFis_Kiyi_VC27.html` dosyasından kaynak ağacına aktarıldı: `src/compass/index.js`, `css/compass.css` ve değişen çizim, sahne, arayüz modülleri. Kayıt şeması 7; eski kayıtlar ilk açılışta yeni yuvaya kopyalanır, eskisi değişmeden kalır.

# v0.7.0 (VC24) — Yeni kasaba: Başak Kasabası · 24.12.2026

- Evin solundaki yoldan gidilen kalıcı tarım kasabası (ücretsiz, hep açık). 4560 birim genişlik (ilk kasaba 2960), 18 nokta, gündüz/akşam/gece görünümü, dokununca koşarak götüren rehber. Yılbaşı kasabasına dokunulmadı.
- Dükkânlar: manav, mandıra, değirmen (27 malzeme, günün indirimi), kafe (günde 2 ikram), ev eşyası, giyim, çiçekçi, kitapçı. 18 dekor, 6 kıyafet, 5 şapka; ilk kasabada satılmaz.
- Yemek: eve ocak, taş fırın, buzdolabı, döküm tava. Evin sağına mutfak eklendi. Günde 2 yemek, 27 tarif (13–42 enerji, zamanlama yıldızı +%20'ye kadar, günün yemeği +5). Enerji 200'ü aşacaksa pişmez, malzeme harcanmaz.
- 6 mini oyun: elma toplama, süt sağma, yumurta eşleştirme, köstebek kovalama, traktörle hasat, teneke devirme. Oyun başına günde 3 ödül, sonrası rekor için. Biletlerle panayır ödülleri.
- Göl: 3 nokta, 6 balık (tatlı su levreği, alabalık, sazan, turna, yayın, altın sazan) ve göl defteri. Ansiklopedi, trofe ve başarımlara karışmaz.
- Bahçe (4–6 tarla, gerçek saatle büyür) ve günlük köy siparişi.
- Eski kayıtlar değişmeden açılır; yeni alan (`S.farm`) ilk kullanımda oluşur. Kod `src/farm/`, metinler `tools/i18n/vc24-texts.js`, test `tests/farm-town.js`. Gerçek cihazda denenmedi.

# v0.6.2 (VC23) — Gece daha aydınlık karakterler · 24.12.2026

- Kasabada gece karakter ve kasabalılar biraz daha aydınlık; koyu arka planda seçiliyorlar.

# v0.6.1 (VC22) — Gece kasabası düzeltmesi · 24.12.2026

- Akşam ve gece, ışıklı nesneler (fırın rafları, bank, ev basamakları, pencereler) karakterlerin önünde görünüyordu; artık karakterler, kasabalılar, kedi ve süsler her zaman önde.

# v0.6.0 (VC21) — Gerçek zaman, kış kasabası ve yeni reklam düzeni · 23.12.2026

- Enerji 2 dakikada 1 kendiliğinden dolar (oyun kapalıyken de, sınır 100). Uyuma ve gün sonu ekranı kalktı. Olta enerji maliyeti 8 / 7 / 6 / 5 / 4.
- Yeni oyun günü gerçek takvimle gece yarısı başlar; atış, sefer ya da yarışma sürerken ertelenir. Girilmeyen günler ilan yakmaz. Saat geri alınırsa gün ve enerji yeniden verilmez (ileri almaya karşı koruma yok; oyun çevrimdışı).
- Mevsim hep kış; yeni mevsimler güncellemeyle gelir (`SEASON_NOW`). Gündüz 06–17, akşamüstü 17–20, gece 20–06; gece gökyüzü, yanan pencereler ve sokak lambaları, gece balıklarına +%20.
- Şenlik her hafta cuma–pazar; 4 yarışma türü sırayla. Haftada bir katılım. Filo görevleri 4–8 gerçek saat.
- Kasaba mini haritası: dokunulan yere otomatik yürüme.
- Reklam: geçiş reklamı yalnız avdan kasabaya dönerken (ilk 30 atışta yok; en az 5 atış ve 4 aktif dakika arayla; ödüllü reklamdan sonra 3 dakika yok). Ödüllü: enerji +50 (5/gün), kaçan balığı geri getir (3/gün), şanslı yem 10 dk (2/gün), filoyu hemen döndür (2/gün), hediye sandığı (1/gün). Gün sonu ×2 kalktı.
- `cozfis_remove_ads` artık CozFis Premium: zorunlu reklam yok, günde 5 enerji dolumu reklamsız, enerji sınırı 130. Eski alıcılar otomatik yararlanır.
- Gerçek güne uyarlanan sınırlar: otomatik olta 20 av/cihaz, çay bahçesi 12 balık, deniz canlısı 8 gözlem. Dört başarımın koşulu yenilendi (kimlikler aynı).
- Eski kayıtlar açılınca enerji bir kez dolar, süren filo görevleri saate çevrilir, tek sayfalık bilgi paneli çıkar.
- Düzeltme: ana menüde beklenince mağaza fiyatları bir dakikaya kadar yüklenmiyordu; artık menüde de yükleniyor.
- Testler: `tests/realtime.js`, `tests/ads-flow.js`; oyun içi testler 141. Gerçek cihazda ve gerçek reklam SDK'sıyla denenmedi.

# v0.5.8 (VC20) — Yılbaşı etkinliği denge ayarı · 19.12.2026

- Etkinlik ilerlemesi artık gerçek güne (Türkiye saati 00.00) bağlı; oyunda uyuyarak gün geçirmek ilerlemeyi hızlandırmaz. Günlük sınırlar: ağaç süsü 7 (balık + hediye teslimi + görev toplamı), turnuva puanı 300, yakalanan kayıp hediye 6. Düzenli oynayan oyuncu ağacı ~15., turnuvayı ve hediyeleri ~17. günde bitirir (etkinlik 23 gün).
- Ara veren ya da geç başlayan oyuncu bir günde en fazla 2 günlük sınır kadar kazanıp yetişebilir. Eski sürümde takvimin önüne geçmiş oyuncular günlük sınırın yarısıyla devam eder (ilerlemeleri silinmez).
- Kar tanesi: balıktan günlük tavan 60 → 30, günlük görev ödülleri yarıya indi; tüm mağaza ~17–18. günde alınabilir. Görev başına ağaç süsü 2 → 1. Turnuva puanı ve süs görevlerinin hedefleri günlük sınıra uyduruldu (puan 100/180/250, süs 4).
- Ağaç, turnuva ve hediye panellerinde "Bugün x/y" satırı; sınır dolunca günde bir kez bilgi mesajı ve av kartında "bugünlük sınır doldu" notu. 6 dilde metinler. Yeni test: tests/wf27-pace.js.

# v0.5.7 (VC19) — Mağaza düğmesi ve üst çubukta reklamla enerji · 19.12.2026

- Üst çubuğun sağına (fotoğraf düğmesinin yanına) kalıcı "Mağaza" düğmesi eklendi; "Bonuslar ve Mağaza" panelini açar. Panelde satın alınabilir ürünler (Reklamsız paket, Yılbaşı Paketi) artık en üstte, ücretsiz ödüllü bonuslar altta. Menüdeki bağlantı da duruyor.
- Enerji azalınca (25 veya altı ya da bir atışa yetmeyecek kadar) enerji göstergesinin yanında yeşil "▶ +25" düğmesi çıkar; ödüllü reklamla 25 enerji verir. Bu bonus artık iskelede ve teknede de (olta atılmamışken) kullanılabilir; günlük 2 hak aynı.
- Düğmeler yalnız Android sürümünde (reklam/ödeme eklentisi varken) görünür. 3 yeni birim testi (iskelede izin, olta atılıyken ret, oyun dışı sahnede ret).

# v0.5.6 (VC18) — Üstteki başlık çubuğu düzeltmesi · 19.12.2026

- v0.5.4'ten beri ekranın üstünde "CozFis" yazan koyu bir başlık çubuğu görünüyordu. Nedeni: `EdgeToEdge.enable()` Capacitor'un başlıksız temayı kurmasından önce çağrılıyordu, pencere açılış temasıyla oluşuyordu. Artık `super.onCreate` sonrasında çağrılıyor; açılış temasına da başlıksız ayarlar eklendi. Oyun kodu değişmedi.

# v0.5.5 (VC17) — Kullanıcının VC13 FINAL HTML'i temel alındı · 19.12.2026

- Web katmanı, kullanıcının verdiği `CozFis_v0.5.1_VC13_WinterFestival_FINAL_Standalone.html` dosyasından birebir geri çıkarıldı (yeniden derlenen tek dosya bayt düzeyinde aynı). Bu sürümle gelenler korunur: Yılbaşı Parti Gemisi ile etkinliğe ulaşım (`party_ship.js`, iskele x 2559), kayıt içe/dışa aktarma yok (kayıt yalnız cihazda).
- Bu tabanın üzerine yeniden uygulananlar: v0.5.3 reklam kuralları (ilk 2 oyun günü reklam yok; geçiş reklamı 3. günden itibaren her 2 günde bir, üst sınır/dakika aralığı yok; ödüllü: gün sonu ×2, günlük hediye sandığı, +25 enerji), Google Play Billing ile "Reklamsız paket" (cozfis_remove_ads) ve etkinlikten bağımsız "Yılbaşı Paketi" (cozfis_noel_pack), tam ekran düğmelerinin gizlenmesi. Etkinlik kozmetikleri yalnız kar tanesiyle alınır.
- Yeni: etkinlik açıkken oyuna ilk girişte bir kez "Yılbaşı etkinliği başladı!" paneli (gemi görseli, 7 Ocak'a kadar açık bilgisi, "Gemiye Yürü"). Eski 5 sayfalık tanıtım, üst "Yılbaşı" düğmesi ve bilgi paneli bu tabanda kullanılmıyor.
- Android: v0.5.4'teki EdgeToEdge.enable(), kendi SHORT_EDGES kullanımımızın kaldırılması ve R8 aynen sürüyor. Kalan iki SHORT_EDGES kaynağı Google Mobile Ads SDK 25.6.0 (ve onun getirdiği com.google.android.play:hsdp 2.2.0) içinde.

# v0.5.4 (VC16) — Play Console uyarıları · 19.12.2026

- Uçtan uca ekran: MainActivity androidx `EdgeToEdge.enable()` çağırıyor (Android 15 / SDK 35+ ile aynı davranış tüm sürümlerde). Güvenli alanlar SystemBars eklentisiyle CSS'e iletilmeye devam ediyor.
- Uygulamanın kendi kodundaki `LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES` kullanımı kaldırıldı. Play'in listelediği diğer iki kaynak (`gms.ads…zzm`, `play.core.hsdp`) Google Mobile Ads SDK 25.6.0 içinde; en güncel sürüm kullanılıyor, SDK güncellenince kalkacak.
- R8 açıldı (kod küçültme + optimizasyon + kaynak temizliği). Capacitor köprüsü ve yerel eklentiler için koruma kuralları eklendi; eşleme dosyası AAB içinde. AAB 11,8 → 10,9 MB.

# v0.5.3 (VC15) — Monetizasyon + Yılbaşı tanıtımı · 19.12.2026

- Geçiş reklamı (cozfis_interstitial_day_end): ilk 2 oyun günü yok; 3. gün bitiminde ilk reklam, sonra her 2 günde bir (3, 5, 7…) "Yeni güne başla" düğmesinde. Günlük üst sınır ve dakika aralığı kaldırıldı; aynı oyun günü için iki kez çıkmaz, panel açıkken/balık tutarken çıkmaz, reklam yüklenemezse sabah engellenmez.
- Ödüllü reklam (cozfis_rewarded_energy) üç türde: +25 enerji (günde 2), günlük hediye sandığı (günde 1; para + yem, etkinlikte +15 kar tanesi), gün sonu kazancı ×2 (her oyun günü 1 kez, gün özetinde). Her ödül benzersiz yerel makbuzla bir kez verilir.
- Google Play Billing 9.2.1: "Reklamsız paket" (cozfis_remove_ads; zorunlu reklamları kapatır, ödüllü bonuslar açık kalır, iade edilirse geri alınır) ve etkinlikten bağımsız kalıcı "Yılbaşı Paketi" (cozfis_noel_pack): Noel Baba Kostümü (kırmızı takım + sakallı başlık), Yılbaşı Çam Oltası, Yılbaşı Kızağı tekne boyası, Süslü Yılbaşı Ağacı (zemin) ve Yılbaşı Çorapları (duvar) dekorları, Yeşil Yılbaşı Atkısı, 500 para yılbaşı hediyesi. Yılbaşı etkinliği kozmetikleri yalnız kar tanesiyle alınır. Satın alımları geri yükleme Ayarlar ve Bonuslar panelinde.
- Tüm tam ekran düğmeleri kaldırıldı (HUD, ana menü, ayarlar, döndürme ekranı).
- Yılbaşı etkinliği: ilk girişte 5 sayfalık tanıtım paneli; üstte sürekli duran "Yılbaşı" düğmesi (kalan süre + bekleyen ödül sayısı) → durum ve "neler yapabilirsin" paneli.
- 68 yeni metin, 6 dilde. Testler: 53 Node VM doğrulaması (reklam takvimi, ödül türleri, satın alma/iade akışı).

# v0.5.1 (VC13) — Production preparation · 16.12.2026

- Launcher and store icon replaced using supplied fish artwork (5 legacy, 5 round, 5 adaptive foreground PNGs).
- Winter Fest 2027 enabled, start moved to December 16, 2026; original January 7 earning / January 14 shop end days retained. Event ID, contents, progression, normal-town sign/gate and saved data unchanged.
- Native Android AdMob bridge, Mobile Ads SDK 25.6.0 and UMP 4.0.0. Optional 25 energy reward (2/day), sparse interstitial at explicit Wake after every third completed day with native session/cooldown/real-day caps.
- Privacy options when required; no remote web dependencies; offline/no-fill skips ads. Debug demo IDs; release disabled unless configured with valid live ad IDs.
- Six-language ads UI, persisted native reward receipt, exact-once grant on successful native callback, save compatibility.
- Tests: 23 Node VM assertions passed; static web offline check and icon dimensions/XML passed. Real Android build and device validation pending (SDK/toolchain unavailable here).
- Intentionally NOT implemented: party ship/gate redesign (Astra), Play Billing / cosmetic products. No signed AAB produced yet.

--- Previous changes ---

# CozFis 0.5.0 · VC12 · 15 Aralık 2026

Son imzalı WinterArt VC11 paketinin oyun dosyaları ve bunlarla eşleşen kaynak proje temel alındı. Yılbaşı Fenerleri kapalı kaldı. Bu derlemede başlangıç tarihi geldiğinde de kendiliğinden açılmaz.

## Görseller

- Balıkçı ve 14 NPC için yüz, saç, giysi, ayakkabı, el ve portre ayrıntıları yenilendi. Meslekleri ayırt etmek için önlük cepleri, gözlükler, fularlar ve rozetler kullanıldı.
- 13 ana kıyafet, 9 giyilebilir ana şapka, şapkasız görünüm ve 8 saç modeli işlendi. Önceki kış kozmetiklerinin özel katmanları korundu. Gardırop ve butik, kıyafetleri oyuncunun üzerinde, şapkaları portrede gösteriyor.
- Meydan, saat kulesi, fıskiyeli havuz, ilan ve birlik panoları, liman ve arka planlar yenilendi. Meydan, butik ve gardırop ikonları yeniden çizildi. Düşük hareket ayarı fıskiye animasyonunu durdurur.
- 7 ana bölgede 21 av noktasının kıyıları ve sualtı ayrıntıları işlendi. Sakin Liman'da ahşap iskele, Yeşil Koy'da şelale, Kayalık Adalar'da kemer ve değirmenler, Serin Akıntılar'da fener ve yelkenliler, Sisli Kuzey'de kazıklı evler, Güneş Adaları'nda bungalovlar, Derin Mavi'de açık deniz trafiği öne çıkıyor.
- Çizimler mevcut PB, Canvas ve atlas sistemiyle üretildi. Yeni görsel bağımlılığı, eşya, oyun bölgesi veya kayıt anahtarı eklenmedi.

## Doğrulama

- 1.337 görsel, 249 dil yaması ve 42 atlas sayfası. Çevrimdışı taramada sorun bulunmadı.
- TR, EN, ES, DE, FR ve PT-BR için ayrı ayrı 139/139 yerleşik test geçti. Gardırop ve butik için 640×360, 844×390 ve 1024×768 çözünürlüklerde toplam 36 kontrolde önizlemeler yüklendi, ölçülen kartlarda yatay taşma saptanmadı.
- 124 çevre katmanı ve 50 görünüm için atlas ve kod çizimlerinin piksel özetleri eşleşti. 13 pozda toplam 650 el bağlantı noktası VC11 ile aynıydı.
- İzole tarayıcıda VC11 test kaydı VC12'de korundu, VC12'de kaydedilen ilerleme de VC11'de açıldı. Üretim sürümünde kapalı etkinlik ve ayrı test önizlemesinin senaryoları geçti.
- Karşılaştırma arşivindeki 50 çift, iki AAB'den çıkartılan oyunların Chromium'da eş koşullarla çalıştırılmasından alındı. 36 ekranda yeni standalone ile paket içindeki oyun aynı PNG çıktısını verdi. Şampiyon Selçuk, her iki sürümde de genel konuşma paneli yerine Kasabalılar içindeki rakipler listesinden görüntülendi. Genel konuşma panelini bu karakter için test koduyla zorla açmak iki sürümde de hata verdi. Diyalog mantığına müdahale edilmedi.

## Android

Paket com.aygforge.cozfis, versionName 0.5.0, versionCode 12. Android SDK ile sıfırdan Gradle derlemesi yapılmadı. Kaynak projeden yeniden üretilen web içeriği VC11'in native katmanıyla paketlendi. Manifestin sürüm kodu güncellendi. Mevcut yükleme anahtarıyla imzalandı. 445 native ve paket dosyası aynı kaldı. 94 web çıktısı ve 2 Cordova dosyası doğrulandı. Bundletool doğrulaması ve JAR imza kontrolü geçti. Sertifika parmak izi VC11 ile aynı. Jarsigner güven zinciri, kendinden imzalı sertifika, zaman damgası ve POSIX üstverisi uyarıları verdi.

AAB SHA-256 `31d2752ef62d83b2b6a6322944691a4c39f39ad0c060d25ed2c8d408a4b9e6fe`

Play Console kabulü, fiziksel cihaz performansı, pil, ısınma ve canlı reklam gösterimi test edilmedi. İmzalama anahtarı ve parolası kaynak arşivine dahil edilmedi.
