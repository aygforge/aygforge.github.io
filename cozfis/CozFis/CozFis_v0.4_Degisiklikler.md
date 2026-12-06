# CozFis v0.4.x — Oyuncu Geri Bildirimi Düzeltmeleri

v0.4.0 = versionCode 2 · v0.4.1 = versionCode 3 (karakter unvanları kaldırıldı) · v0.4.2 = versionCode 4 (okunaklı konum etiketi, titreşim) · v0.4.3 = versionCode 5 (arka plan karanlık ekranı, takılan yürüme)

Değişikliklerin tamamı tek bir modülde, oyunun kendi katmanlama düzeniyle (v2/v3/v4 gibi) yapıldı:
`src/core/13_v5_polish.js` + `css/v5.css`. Önceki modüller yerinde duruyor. Bunun iki istisnası var:
- iki kabul testi yeni kurallara uyarlandı (§Testler);
- metinler, yalnızca ad kelimeleri ve yeni mesajlar değişecek şekilde güncellendi.

Kayıt şeması (5), kayıt anahtarları, ekonomi, balık olasılıkları ve mücadele kuralları **değişmedi**.

## 1. Görevler kaldırıldı

Oyuncunun "görev" olarak gördüğü iki sistem kapatıldı:

- **Kasaba Hikâyeleri:** ekrandaki "HİKÂYELER — … ile konuş" kutusu, NPC görev adımları, inceleme düğmesi ve
  menü/kişiler panelindeki Hikâyeler düğmeleri.
- **Balıkçı Birliği haftalık görevleri:** Birlik panosu, kasabadaki Birlik girişi, görev bildirimleri ve "Birlik panosu açıldı" duyurusu.

Korunanlar:
- **İlanlar (Sipariş Panosu):** balık satmanın temel yoludur, görev değildir.
- **Filo görevlendirme:** tekne otomasyonudur.
- **Hatıra Albümü:** trofeleri gösterir.

Eski kayıtlardaki hikâye/birlik verileri silinmez, yalnızca kullanılmaz. Daha önce kazanılmış ödüller oyuncuda kalır.
Kasabadaki Birlik panosu tabelası çizimin parçası olarak görünmeye devam eder, ancak etkileşimi yoktur.

## 2. Yeni rehber (eski öğretici kaldırıldı)

Eski tek satırlık "İskeleye yürü ve Efe ile tanış ✕" şeridi kaldırıldı. Yerine **8 adımlı, düğmeleri parlatarak gösteren**
bir rehber geldi. Rehber ekranın üst ortasında okunaklı bir kartta görünür; kartta adım sayacı, ilerleme noktaları ve kapatma (✕) düğmesi vardır.

| Adım | Oyuncuya söylenen | Parlayan öğe | Ne zaman geçer |
|---|---|---|---|
| 1 | ◀ ▶ düğmelerine basılı tutarak yürü | Yürü düğmeleri | 60 px yürüyünce |
| 2 | Sağa, limana yürü; iskele ucunda çıkan "İskele Ucu – Balık Tut" düğmesine dokun | Sağ düğme → iskeleye gelince yeşil düğme | İskelede |
| 3 | OLTA AT'a basılı tut, güç dolunca bırak | OLTA AT | Olta suya atılınca |
| 4 | Şamandıra batınca (!) hemen dokun | OLTA AT | Balık takılınca |
| 5 | Basılı tutarak sar; misina kırmızıya yaklaşınca bırak | OLTA AT | İlk balık tutulunca |
| 6 | ◀ ▶ yandaki noktalara götürür; satmak için "Kasabaya dön" | Kasabaya dön | Kasabaya dönünce |
| 7 | Victor'un Balık Hali'ne yürü ve sat | Doğru yöndeki Yürü düğmesi → kapıda yeşil düğme → Sat düğmeleri | İlk satışta |
| 8 | Temel döngü özeti (tut → sat → geliştir), yardımın yeri | — | "Tamam" |

- Balık kaçarsa 3–5. adımlarda metin kendiliğinden "Balık kaçtı, sorun değil! Tekrar olta at" olur.
- Kart; panel, onay penceresi ya da fotoğraf modu açıkken gizlenir. Balık halinde satış adımında görünür kalır.
- **Ayarlar › Rehber › Rehberi baştan başlat** düğmesi rehberi yeniden başlatır.
- Eski kayıtlarda satış yapılmışsa rehber "tamamlandı" sayılır ve gösterilmez.
- Rehberin tüm metinleri 6 dilde yazıldı.

## 3. Hareket yalnız düğmelerle

- Sahneye dokunarak yürüme kasabada ve evde kaldırıldı.
- Teknede şamandıraya dokunarak sürme de kaldırıldı; A/B/C nokta düğmeleri duruyor. Dürbünle kaydırma korundu.
- Yürüme düğmeleri büyütüldü, maviye boyandı ve "Yürü" yazısı eklendi.
- Kasabadaki ipucu artık şunu söylüyor: "◀ ▶ ile yürü · Kapıya gelince yeşil düğmeye dokun".
- Yardım metnindeki iki eski cümle de 6 dilde güncellendi.

## 4. Telefonlarda tam ekran (siyah kenar yok)

- Oyun 640×360 mantıksal çözünürlüğü ve 16:9 oranını korur, ama artık ekranın tamamını **kaplar**.
- Geniş telefonlarda (19,5:9 – 20:9) fazla kalan yükseklik sahneye göre kırpılır. Kırpma çoğunlukla gökyüzünden yapılır:
  - Kasaba ve iskele: çoğunlukla üstten.
  - Ana menü ve karakter oluşturma: alttan; logo ve portre görünür kalır.
- Arayüz (üst bilgi çubuğu, alt düğmeler) güvenli alanın tamamına yayılır. Çentik veya kamera deliği arayüzü kesmez; canvas onların altına da uzanır.
- Av ekranındaki canvas göstergeleri (mesafe/gerilim çubuğu, nokta adı satırı) kırpılan bölgenin altına kaydırılır, kesilmez.
- Fotoğraf modu, kadrajın tamamı görünsün diye eski (kenar boşluklu) görünümü kullanır.
- Piksel grafik keskin kalır (yumuşatma kapalı).

## 5. Av noktası geçişleri ve çıkış

- İskelede ◀ ▶ düğmelerinin üzerinde **gidilecek noktanın adı** yazar ("◀ Kumlu Kıyı", "Dalgakıran ▶"). Gidilecek nokta yoksa o düğme gizlenir.
  Teknede de aynı şekilde çalışır ("Kayalık Kıyı ▶").
- Mücadele sırasında bu düğmeler eskisi gibi yön okuna döner.
- Çıkış düğmesi artık yeşil ve **"Kasabaya dön" / "Limana dön"** yazılıdır. Eskiden yalnızca bir kapı simgesiydi.
- İlk 6 avda, balık tutulduktan sonra çıkış düğmesi birkaç saniye parlar. Rehberin 6. adımı da bunu anlatır.

## 6. İskele geçişinde havada yürüme düzeltildi

- Nokta değiştirirken karakter artık bulunduğu platformun **gerçek zemininde** yürür (iskele tahtası, eğimli kum, dalgakıran)
  ve platformun ucunda durur.
- Basılan yönde yer yoksa (ör. iskele ucunda sağa basılınca) karakter suya yürümez; karaya doğru yürür ve kararan geçişle yeni noktada belirir.

## 7. Limandaki martılar

- İki duran martı, iskele babalarının (bollard) arasında havada duruyordu. Artık iki babanın tam üstüne oturuyorlar (x 2430 ve 2910).
- Uçan martılar değişmedi.

## 8. Karakter adları ve boş ad alanı

Bütün karakter adları uluslararası adlarla değiştirildi. Değişiklik 6 dilde, her dilde 91 metin parçasında yapıldı;
Türkçe ekler ve Almanca iyelik ekleri yeni ada göre ayarlandı (`tools/i18n/rename-characters.js`).

| Eski | Yeni | Rol |
|---|---|---|
| Efe | **Leo** | Deneyimli balıkçı |
| Zeynep | **Mia** | Olta dükkânı |
| Nihat | **Victor** | Balık hali |
| Bora | **Hugo** | Tekne atölyesi |
| Bahar | **Lily** | Lokanta |
| Fatma Teyze | **Rosa** | Fırın |
| Selin | **Nora** | Butik |
| Kerem | **Tim** | Ev eşyaları |
| Muhtar Hasan | **Oscar** | Şenlik meydanı |
| Halil Usta | **Otto** | Çay bahçesi |
| Ali Dayı | **Nico** | İskele balıkçısı |
| Mert | **Noah** | İskele balıkçısı |
| Elif | **Emma** | İskele balıkçısı |
| Selçuk (rakip) | **Marco** | Yarışma şampiyonu |
| Filo: Tuna, Selin, Ozan, Melis, Rıza, Duru, Kemal, Nil | **Kai, Lena, Ivan, Ella, Paul, Zoe, Omar, Ava** | Ücretli balıkçılar |

- **v0.4.1:** Unvanlar kaldırıldı; karakterler yalnız adlarıyla anılır (Teyze, Dayı, Usta, Muhtar, Balıkçı ve diğer dillerdeki karşılıkları: Auntie/Uncle/Master/Mayor, Tía/Tío/Maestro/Alcalde, Tante/Onkel/Meister/Bürgermeister, Tata/Tonton/Maître/Maire, Tia/Tio/Mestre/Prefeito). 6 dilde 18'er yer; ekler ve edatlar düzeltildi (Rosa'nın Fırını, Otto'ya, d'Otto, de Rosa). Kaynak: `tools/i18n/v5_remove_titles.json`.
- "Bahar Balık Şenliği" (mevsim) ve "Deniz" (deniz) kelimeleri ad olmadığı için değişmedi.
- Karakter oluşturma ekranında ad alanı artık **boş** gelir; içinde "Adını yaz" ipucu görünür. Ad yazılmadan oyun başlamaz.
- Eski kayıtlarda oyuncunun kendi adı aynen kalır.

## Testler (bu sürümde çalıştırıldı)

| Test | Sonuç |
|---|---|
| Kabul testleri (6 dil) | **139/139** her dilde |
| Faz 4 akış testi (`tests/v5-flow.js`, 915×412 dokunmatik) | **24/24**. Kapsam: boş ad koruması, 8 rehber adımı gerçek tıklamalarla, dokunarak yürüme kapalı, görevler kapalı, yeni adlar, nokta etiketleri, tam ekran, 6 dil |
| Atlas ↔ prosedürel piksel doğrulama (6 dil) | 9.071/9.071 önbellek, 2.976/2.976 data-URL, 258/258 sahne karesi aynı |
| Faz 1 v1 ile karşılaştırma | Yalnızca beklenen farklar: 18 kasaba karesi (martılar) |

Kabul testlerindeki değişiklikler:
- 149 testten 10'u kaldırılan Birlik/Hikâye sistemlerini sınıyordu (v4-45…62) ve listeden çıkarıldı.
- Test 15 ("Ölçekleme") artık yeni tam ekran kuralını sınıyor: 16:9 korunur ve ekran kaplanır.
- Test v4-63, Birlik kapısının artık olmamasını sınıyor.

Bilinen sınırlar:
- Rehber kartı, iskelede canvas'a yazılan nokta bilgisi satırının üstüne gelebilir. Kart okunur, satır kısmen örtülür.
- Teknede kırpma, gökyüzünü ve en alttaki deniz tabanının birkaç satırını gizler.
- Bu sürüm de yalnızca masaüstü Chromium'un mobil öykünmesinde test edildi. Gerçek telefon testi için `CozFis_Android_Test_Checklist.md` kullanılmalı.

## v0.4.2 (versionCode 4) — oyuncu geri bildirimi: konum yazısı ve titreşim

**Konum yazısı:** İskele, tekne ve Kıyı Keşfi sahnelerinde sol üstteki "SAKİN LİMAN · İSKELE UCU · …" satırı oyunun 3×5 piksellik
bitmap fontuyla canvas'a çiziliyordu ve telefonda okunmuyordu. Artık üst çubuğun hemen altında, koyu zeminli ve normal yazı boyutunda
bir HTML etiketi olarak görünür; örnek: "Sakin Liman · İskele Ucu · Gündüz · Şamandıra". Rehber kartı açıksa etiketin altına iner.

**Titreşim:** Oyunda zaten titreşim çağrıları ve Ayarlar'da bir "Titreşim" anahtarı vardı, fakat Android uygulamasında titreşim izni
olmadığı için hiç çalışmıyordu. Bu sürümde:

| An | Titreşim |
|---|---|
| Şamandıra batınca (vuruş) | Oyunun mevcut deseni (60-40-60 ms); dip oltasında 90-40-90 |
| Balık takılınca | Güçlü darbe (eskiden zayıf bir 30 ms'ydi) |
| Sararken (basılı tutarken) | Hafif makara tıkırtıları; gerilim arttıkça sıklaşır (0,26 → 0,12 sn) |
| Misina kopma sınırına yaklaşınca | Sert, hızlı tıkırtılar (0,09 sn) |
| Hızlı çekişte her dokunuş | Hafif tıkırtı |
| Balık çekişi, özel hamle uyarısı | Oyunun mevcut titreşimleri |
| Sıçrama uyarısı | Orta darbe |
| Yakalama | Başarı deseni |
| Balık kaçınca / misina kopunca | Uyarı deseni / uzun titreşim (320 ms) |

- **Ayar:** Mevcut **Ayarlar › Titreşim** anahtarı kullanılır; açıklaması 6 dilde güncellendi. Anahtar açılınca örnek bir titreşim çalar.
  Kapalıyken hiçbir titreşim çalmaz.
- **Çalışma şekli:** Android'de `@capacitor/haptics` 8.0.2 eklentisi kullanılır. Oyunun tüm `navigator.vibrate` çağrıları bu eklentiye
  yönlendirildiği için çift titreşim olmaz. Uygulama arka plandayken ve kabul testleri sırasında titreşim çalmaz.
- **İzin:** `android.permission.VIBRATE` eklendi. Bu "normal" bir izindir: kurulumda otomatik verilir, kullanıcıya soru sorulmaz ve
  Play'deki veri güvenliği formunu etkilemez.

**Testler:** Kabul testleri 139/139 × 6 dil · akış 24/24 · Android kabuk simülasyonu 16/16 · `tests/haptics.js` 20/20 ·
atlas↔prosedürel piksel eşitliği · çevrimdışı tarama.
`tests/haptics.js` vuruş → takılma → sarma → yakalama → kaçma/kopma akışını gerçek balık tutma koduyla sürer; hem Android eklenti
yolunu hem tarayıcı yolunu, ayar kapalıyken ve test sırasında sessizliği sınar.

## v0.4.3 (versionCode 5) — arka plan dönüşünde karanlık ekran ve takılan yürüme

**Karanlık ekran:** Uygulama arka plana alınıp geri açıldığında üst çubuk görünüyor ama oyun alanı koyu kalıyordu.
- **Sebep:** Android WebView, uygulama arka plandayken GPU'daki canvas içeriklerini atabiliyor. Oyun bütün sprite'ları ve sahne
  katmanlarını önbellek canvas'larında tutuyor. Dönüşte ana döngü çizmeye devam ediyordu ama kaynak canvas'lar boş olduğu için ekran
  zemin rengiyle dolu görünüyordu.
- **Düzeltme:** Uygulama öne dönünce (Android `resume`, tarayıcıda görünürlük olayı) ve tarayıcı canvas bağlamının kaybolup geri
  geldiğini bildirdiğinde bütün canvas önbellekleri (`Atlas.cache`, yazı önbelleği, akvaryum) boşaltılır ve ekran yeniden boyutlandırılır.
  Görseller PNG atlaslarından yeniden kesilir. Bu, dil değiştirmede zaten kullanılan güvenli yoldur.

**Takılan yürüme:** Karakter bazen düğme bırakıldığı hâlde yürümeye devam ediyordu.
- **Sebep:** Kasabada bir kapının önüne gelince alt çubuk yeniden çiziliyor ve basılı ◀ ▶ düğmesi DOM'dan siliniyordu. Parmak kalkınca
  "bırakıldı" olayı silinen düğmeye ulaşmıyordu. Yürürken uygulama arka plana alınınca da aynı durum oluşabiliyordu.
- **Düzeltme:** Basılışlar artık işaretçi kimliğiyle merkezde tutuluyor ve bırakma pencere düzeyinde yakalanıyor. Yeniden çizilen düğme
  basılı görünümünü koruyor. Arka plana geçişte, odak kaybında ve sahne değişiminde bütün basılışlar sıfırlanıyor.

**Testler:** `tests/resume-hold.js` 8/8. Canvas içeriğinin kaybı taklit edilince ekran gerçekten kararıyor (%0,1 aydınlık piksel); Android
`resume` ve tarayıcı görünürlük olayından sonra görüntü tamamen geri geliyor (%100). Gerçek dokunuşla basılı tutarken çubuğun yeniden
çizildiği durumda, arka plana geçişte ve odak kaybında karakter duruyor.
Kabul testleri 139/139 × 6 dil · akış · titreşim · Android kabuğu · kayıt uyumluluğu · çevrimdışı tarama.

## v0.4.4 (versionCode 6) — titreşim gerçek cihazda çalışmıyordu

**Olası neden:** v0.4.2'deki titreşim Capacitor Haptics eklentisiyle gönderiliyordu. Bu eklenti titreşimi *kullanım türü belirtmeden*
(USAGE_UNKNOWN) yollar; Android 13+ ve bazı üreticiler (ör. dokunma titreşimi kapalıysa ya da sessiz/rahatsız etme modunda) bu tür
titreşimleri sessizce bastırabiliyor. Ayrıca hatalar yutulduğu için sorun görünmüyordu ve Ayarlar'daki Titreşim anahtarı ilk açılışta
kapalı *görünüyordu* (ayar tanımsızdı).

**Düzeltme:**
- Yeni yerel eklenti `android/app/src/main/java/com/aygforge/cozfis/CozFisHapticsPlugin.java` (MainActivity'de kayıtlı):
  titreşimi açıkça oyun/medya türünde gönderir — API 33+ `VibrationAttributes.USAGE_MEDIA`, API 26–32 `AudioAttributes.USAGE_GAME`,
  daha eski sürümlerde eski desen API'si. Şiddet kontrolü olan cihazlarda olaya göre güç (tıkırtı 110, takılma 255, yakalama 230 …).
  Titreşim motoru yoksa dokunma geri bildirimine düşer. Her çağrı logcat'e yazılır (etiket `CozFisHaptics`).
- JS (`13_v5_polish.js` › Haptic): önce CozFisHaptics, yoksa Capacitor Haptics, en son `navigator.vibrate`. Hatalar `V5.Haptic.diag.lastError`'a yazılır.
- Titreşim ayarı varsayılan olarak **açık** kaydedilir; anahtar artık işaretli görünür.
- Ayarlar › Titreşim altında **"Titreşimi dene"** düğmesi: örnek titreşim gönderir ve durumu yazar (motor yok / telefon sessiz modda / hata) — 6 dil.
- Çok kısa tıkırtılar 8 ms → 14 ms (bazı motorlar 10 ms altını hiç hissettirmiyor).

**Testler:** `tests/haptics.js` artık üç yolu sınar (CozFisHaptics, yalnız Capacitor Haptics, web) + "Titreşimi dene" düğmesi — 30/30.
Desen→dalga biçimi dönüşümü için JVM birim testi `CozFisHapticsPatternTest` (3/3). `tests/run-all.sh` tamamı geçti.
Not: Bu ortamda gerçek cihaz yok; titreşimin elle hissedilmesi gerçek telefonda doğrulanmalı (Ayarlar › Titreşimi dene).

## v0.4.5 (versionCode 7) — oyuncu geri bildirimleri: pencereye ✕, klavye açılınca kırpılma

v0.4.4'teki titreşim düzeltmesi gerçek cihazda doğrulandı (geliştirici bildirimi).

**1. "add please cross for close window"** — Olta ayarları, yem seçimi, sefer raporu gibi pencereler (`UI.showModal`) sağ üstte
kapatma düğmesi olmadan açılıyordu; "Tamam" düğmesi kaydırılan içeriğin en altında kaldığı için küçük ekranda görünmüyordu.
Artık her pencerede sağ üstte, içerik kaydırılsa da yerinde kalan bir **✕** var (Geri/Escape ile aynı davranış; balık yakalama
penceresinde sonucu kapatır). Seçim zorunlu "sakla/sat" penceresinde ✕ gösterilmez.

**2. "it crops when keyboard on"** — Karakter oluşturmada isim alanına dokununca Android klavyesi pencereyi kısaltıyor, oyun bu
kısa alana yeniden ölçeklenip kırpılıyor ve isim alanı klavyenin altında kalıyordu. Artık bir metin alanı odaktayken pencere
yalnızca dikeyde kısalırsa düzen değişmez; alan, başlığı ("İsim") ve **Tamam** düğmesiyle birlikte ekranın üstündeki bir şeride
taşınır. Enter, Tamam ya da geri tuşuyla klavye kapanınca her şey eski yerine döner. Klavyenin pencereyi kaydırdığı cihazlar
(adjustPan) da `visualViewport` ile yakalanır; manifestte `windowSoftInputMode="adjustResize|stateHidden"` açıkça belirtildi.
Diğer metin alanlarında (takım adı, kayıt içe/dışa aktarma) da aynı davranış geçerli.

**Testler:** yeni `tests/kb-modal.js` (en + tr, 20/20; klavye, pencerenin kısaltılmasıyla taklit edildi), `tests/run-all.sh` tamamı geçti.
Gerçek cihazda klavye davranışı telefonda doğrulanmalı.

## v0.4.6 (versionCode 8) — "Devam et" sonrası takılma (kritik)

**Bildirim:** "tried to continue but an error came up and it's not going back to my last state" — ekranda
*A drawing error occurred: Cannot set properties of null (setting 'moving')*; oyun ana menüde donuk kalıyor, devam edilemiyor.

**Sebep:** `go()` sahneyi değiştirince önce arayüzü kurar (`UI.onScene` → HUD + rehber), sonra sahnenin `enter()`'ını çağırır.
v0.4.0'daki yeni rehberin "İskeleye git" / "Satış yerine git" adımları (1–6), hedef ok yönü için Kasaba'daki karakterin konumunu
(`Game.scene.p.x`) okuyordu. Uygulama yeniden açılıp "Devam et"e basıldığında Kasaba'ya o oturumda henüz girilmediği için `p = null`
→ arayüz kurulumu hata veriyor, `enter()` hiç çalışmıyor, karakter kurulmuyor ve sonraki her karede `update()` aynı hatayı veriyordu
(ekran son başarılı kareyi, yani menüyü gösterip donuyor). Oyun içi geçişlerde `p` önceki girişten kaldığı için görünmüyordu;
yalnızca **rehberi bitirmeden uygulamayı kapatıp Kasaba'dan devam eden** oyuncular etkileniyordu. Kayıtlar bozulmadı.

**Düzeltme (`13_v5_polish.js` › 10b):**
1. Rehber, karakter yokken hedef aramaz.
2. Arayüz kurulumu herhangi bir nedenle hata verse de sahnenin `enter()`'ı mutlaka çalışır, arayüz ardından yeniden kurulur.
3. Kasaba/Ev karakteri yoksa sahne kendini yeniden kurar (kayıt değişmez).

Güncelleme sonrası etkilenen oyuncular kayıtlarından kaldıkları yerden devam eder.

**Testler:** yeni `tests/continue-save.js` — kaydet → sayfayı yeniden aç → "Devam et", rehberin her adımı (0–8 + atlanmış) × Kasaba/Ev/İskele
= 30 durum hatasız; ayrıca arayüz hatası ve kayıp karakter onarımı. Düzeltme öncesi kodda 6 durum hatayı birebir üretiyordu.
`tests/run-all.sh` tamamı geçti.
