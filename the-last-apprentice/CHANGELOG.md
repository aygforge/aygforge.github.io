# Değişiklik günlüğü

## 1.4.0

- **Eski kayıtlar açılmaz (geliştirici isteği).** Kayıt biçimi 3 oldu; 1.3.0 ve öncesinin kayıtları yüklenmez, yuva boş sayılır ve nedenini yazar. O yuvada yeni oyun başlatınca eski kayıt silinir. Ayarlar korunur. Eski kayıtları dönüştüren kod kaldırıldı.
- **Tayf okları artık kısa bir yedek.** Gizem Sadağı'nda ok başına bedel 2 MP yerine 6 MP'dir ve büyüler gibi seviyeyle artar; tayf oku %25 daha az hasar verir. Dolu mana yaklaşık 13–17 ok eder. Önceden mana hiç azalmıyordu, ok almak gereksizdi.
- **Sadağın sınırı var:** bütün türler birlikte en çok 500 ok. Tezgâhta 20, 100 ya da dolduracak kadar alınır. Yola çıkarken stoğu tamamlama ayarı artık yalnızca iksir alır; ok kasabadan alınır.
- **MP yenilenmesi:** kılıç ve yay, dövüşte ve yürürken mananın yalnızca %30'unu geri kazanır. Asanın dövüş ve yol yenilenmesi değişmedi. Kampta saniyede %4 yerine %3, kasabada %10 yerine %5 dolar.
- **ST yenilenmesi:** dövüşte saniyede 5 yerine 3, yürürken %10 yerine %3, kampta %20 yerine %6, kasabada %25 yerine %8. ST %15'in altına inince kamp düğmesi yanıp söner. Kamp artık ST'yi de tamamlar.
- Başlık ekranındaki sürüm numarası artık gerçek sürümü gösterir (1.1.0'da kalmıştı).
- GDD'den sapma: tayf oku bedeli (2 MP), düz MP/ST yenilenmesi ve sınırsız ok taşıma.

## 1.3.0

- **Kendiliğinden kamp kalktı (oyuncu isteği).** Oyun açıkken kampı yalnızca oyuncu kurar; yenilgi sonrası ve boss öncesi de buna dahildir. "Canı bunun altına inince kamp kur" ayarı kaldırıldı. Can %35'in altına inince kamp düğmesi yanıp söner, ilk seferinde kısa bir not çıkar. Yaralıyken boss penceresi uyarır.
- Yenilgiden sonra çırak %30 canla uyanır ve yola devam eder. Kamp kurulmazsa ya da iksir içilmezse yaralı dövüşür.
- **Çevrimdışı sefer çok daha az kazandırır (oyuncu isteği).** Oyun kapalıyken ya da arka plandayken yol, 1x hızda oynanan zamanın %20'si kadar ilerler: 8 saat uzakta kalmak 1 saat 36 dakika oynamak kadardır. XP, altın, eşya, ustalık, araştırma, iksir ve ok harcaması birlikte azalır. Süre sınırı (8–24 saat) değişmedi.
- Çırak yalnızca oyuncu yokken canı %30'un altına inince ya da yenilince kendi dinlenir; yoksa sefer birkaç dakikada biterdi. Oyuncu dönünce bu dinlenme sona erer.
- GDD'den sapma: GDD'de sefer aktif oyunla aynı hızda ilerler ve dinlenme otomatiktir.

## 1.2.0

Oyuncu geri bildirimi: oklar görünmüyor, azaldığı anlaşılmıyor ve nereden alınacağı belli değildi.

- **Sekiz ok türü.** Çelik (sade), Dikenli (kanatır), Ayaz (yavaşlatır), Kor (yakar), Zırh Delen (DEF'in %40'ını yok sayar), Zehirli (zehirler), Gümüş (gizemli ve ölümsüzlere +%20), Yıldırım (şoklar). Ayaz, Kor, Zehirli ve Yıldırım kendi elementiyle vurur; düşmanın zayıflığı ve direnci hesaba girer. Yeni türler bölgeler ilerledikçe satışa çıkar. Her okun kendi çizimi ve simgesi var.
- **Oklar Silah ustasında.** Torvak'ın "Oklar" sekmesinde 20, 200 ya da 1.000'lik desteler satılır. Simyacı artık ok satmaz.
- **Sadak.** Savaş düğmelerinin yanında atılan okun simgesi ve sayısı durur, her atışta azalır. Dokununca ok seçilir. "Duruma göre" seçiliyse özel ok yalnızca belirgin üstünlük sağladığı düşmana atılır.
- Kazanılan dövüşte atılan okların yaklaşık %30'u geri toplanır. 40 ok kalınca ve ok bitince uyarı çıkar. Sefer penceresi eldeki oku ve saatlik tahmini harcamayı gösterir.
- "Yola çıkarken stoğu tamamla" ayarı seçili ok türünü alır.
- Başlangıçta 200 çelik ok verilir (önce 60). Eski kayıtlara bir kez 200 çelik ok eklenir, eldeki oklar korunur.
- Tehlike tahmini sadaktaki oku hesaba katar.
- GDD'den sapma: GDD'de iki ok türü ve toplam 12 sarf eşyası var; şimdi sekiz ok türü ve 18 sarf eşyası var. Gümüş okun bonusu %5 yerine %20. Okların geri toplanması GDD'de yok.

## 1.1.1

- **Düşman seçimi kaldırıldı (oyuncu isteği).** Bir durakta karşına kimin çıkacağı her dövüşte durağın yüzdelerine göre rastgele belirlenir. Durak penceresi düşmanları ve gelme oranlarını bilgi olarak gösterir; Çalışma Seferi'ndeki "Hedef" seçeneği ve yaratık sayfasındaki "Bunu avla" düğmesi de kalktı.
- Eski kayıtta seçili kalmış bir düşman artık dikkate alınmaz.
- GDD'den sapma: GDD'deki hedef seçimi yok. Hedef eşyaların 100. galibiyet güvencesi sürüyor.

## 1.1.0

Oyuncu geri bildirimi: oyun fazla kolaydı, can kendiliğinden doluyordu, iksirler gereksiz kalıyordu ve oyun yalnızca panellerden oluşuyordu.

### Can, iksir ve kamp

- **Yolda can kendiliğinden dolmaz.** Can yalnızca kasabada, kampta ya da iksirle geri gelir. Can yenileme veren ekipman ve düğümler istisnadır.
- **Kamp:** savaş ekranındaki ateş düğmesi yolculuğu durdurur, çırak ateş başında yavaşça toparlanır. Karşıdaki düşman gider, ödül vermez. Boss dövüşünde kamp kurulamaz. Can belli bir oranın altına inince kendiliğinden kamp kurma ayarı sefer penceresindedir.
- HP ve MP iksirlerine savaş sırasında dokunarak içilebilir.

### Kasaba

- Kulübe ekranının yerini çizilmiş, içinde yürünen bir kasaba aldı. Sekiz kişi var: Bilge, Hancı, Muhtar, Simyacı, Silah ustası, Zırhçı, Gezgin tüccar, Öncü. Birine dokununca kahraman yanına yürür ve konuşma açılır.
- Alışveriş yalnızca kasabada yapılır. Yoldan yalnızca iksir ısmarlanabilir, %25 pahalıya gelir.
- Yeni bölgenin malları bölüm bossu yenilince, sıra dışı parçaları mini boss yenilince tezgâha gelir. Yeni mal gelen dükkân işaretlenir.
- Gezgin tüccar beş nadir parça getirir ve 40 dakikalık savaş süresinde bir malını yeniler. Handa oda (canı doldurur) ve sıcak yemek (20 dakika azami HP +%10) vardır.

### Denge

- Bütün bölgelerde normal düşmanlar, mini bosslar ve bölüm bossları yeniden ayarlandı. Denk bölgede bir dövüş canın yaklaşık %18–31'ini götürür (otomatik oyuncu, `BALANCE_REPORT.md`).
- **Seviye farkı kuralı:** her durağın bir seviyesi var. Üstündeysen daha çok vurur, daha az hasar alırsın ama 3 seviyeden sonra XP azalır; altındaysan tersi olur. Durağın 6 seviye üstünde dövüş başına kayıp yaklaşık %4–9'a iner; harita ve Öncü o durağı "rahat sefer" olarak gösterir.
- Seviye atlamak yavaşladı. İlk altı seviyede yumuşak bir başlangıç rampası var.
- Tehlike etiketleri (Kolay, Dengeli, Zorlu, Tehlikeli) ölçülen can kaybına göre yeniden ayarlandı.

### Bilgi Ağacı

- 90 düğümün hepsi artık kademeli: toplam 312 kademe. Her düğüm şimdiki, sonraki ve son kademedeki değerini gösterir.
- Her seviye ve her bölüm bossu 2 puan verir. Ağacın tamamı 495 puan tutar; seviye 80'de bunun yarısından azı alınabilir.

### Eski kayıtlar

- 1.0.2 kaydı açılır. Seviye, altın, ekipman ve ilerleme korunur. Alınmış düğümler 1. kademeden sürer, yeni puanlar eklenir ve bir sıfırlama ücretsizdir.

### GDD'den sapmalar

- GDD'nin dövüşler arası dinlenmesi kaldırıldı, yerine kamp ve kasaba geldi (oyuncu isteği).
- GDD'nin seviye başına 1 puanı ve tek seferlik düğümleri yerine 2 puan ve kademeler var (oyuncu isteği).
- Kasaba, sekiz kişi, gezgin tüccar ve han GDD'de yoktu (oyuncu isteği). Üretim (crafting) ve gerçek para eklenmedi.
- GDD'nin 15–25 saatlik ilk kampanya hedefinin altında kalan yapılar var; ölçümler `BALANCE_REPORT.md` içinde.

## 1.0.2

- **"Tam ekran" bazı telefonlarda oyunu boş bırakıyordu.** Brave'de indirilen dosyadan açılan oyunda düğmeye basınca yalnızca zemin rengi kaldı. En olası neden, dosya görüntüleyicinin isteği kabul edip geçişi tamamlamaması; o telefonda ayrıca doğrulanmadı. Android'de dosyadan açılan oyunda düğme artık gösterilmez. İnternet adresinden açılınca düğme durur; ekran büyümezse oyun tam ekrandan kendisi çıkar ve bunu bildirir.
- Bu davranış için bir tarayıcı testi eklendi.

## 1.0.1

### Düzeltilen hatalar

- **Yatay telefonda oyun dar bir sütuna sıkışıyordu.** Yatay düzen 760 pikselden geniş ekranlarda açılıyor, ama kısa ekran kuralları 640 pikselden başlıyordu; aradaki genişliklerde sütunlar çöküyordu. Tarayıcı çubukları açıkken 757×290 gibi bir alan kalan telefonlar tam bu aralığa düşüyordu. 1.0.0'da yatayda yalnızca 844×390 denenmişti. Yatay düzen artık 480 pikselden başlıyor, 568×256'ya kadar deneniyor.
- **Yürüyüş ters çalışıyordu.** Ayak geriye giderken havada, ileri giderken yerdeydi; ayrıca adım hızı zamana bağlı olduğu için ayaklar kayıyordu. Yere basan ayak artık zeminle aynı hızda geri gider, havadaki ayak öne savrulur, adım alınan yola bağlıdır. Dört ayaklılar ile Fırın Golemi, Kırağı Böceği, Emanet Şövalyesi ve Kapı Ağzı'nda da aynı hata düzeltildi.
- Yenilen insan düşmanların pelerini zeminin altına sarkıyordu.
- Kısa yatay ekranda boss'un sözü dövüşü örtüyordu; artık yan panelin altında çıkar.
- Paketleyici, aynı satıra yazılmış ikinci bir `import`'u sessizce atlayabiliyordu; artık derleme durur.

### Görsel

- Kahraman yeniden çizildi: daha uzun gövde, gerçek yüz (göz, kaş, burun, ağız, kulak, ifade), kumaş kıvrımları, 8 zırh ve başlık kademesinin hepsi.
- 11 insan düşman ve 8 insan boss formu yeniden çizildi: yüz, saç, sakal, bot, kol, omuzluk, kemer. İnsansı düşmanların bacakları artık sürekli bükük durmaz.

### Eklenen

- Dokunmatik cihazda, tarayıcı destekliyorsa başlık ekranında "Tam ekran" düğmesi.
- Testler: yürüyüş için 3 kural testi, 6 yeni ekran boyutu.

## 1.0.0

İlk tam sürüm. Tek HTML dosyası, Türkçe ve İngilizce, çevrimdışı.

### İçerik

- 8 bölge, 48 durak, kulübe
- 40 normal düşman, 8 mini boss, 8 bölüm bossu, son bossun 2 ek formu
- Üç savaş biçimi (kılıç, yay, asa), 24 etkin beceri, 90 düğümlü bilgi ağacı, silah ustalığı
- 88 ekipman, 24 iz, 12 sarf malzemesi, 8 malzeme, 16 Grimoire sayfası
- 8 ana ve 24 yan görev, 40 başarım, yaratık araştırması
- Dört Edition, 12 düğümlü Hafıza Dizini, 8 mutasyon, 3 sınav, tek gerçek son
- Çalışma Seferi: oyun kapalıyken aynı motorla ilerleme ve ayrıntılı rapor
- Üç kayıt yuvası, yedekten kurtarma, sekme kilidi

### GDD'nin açık bıraktığı yerlerde verilen kararlar

İçerik sayıları azaltılmadı. Aşağıdakiler metnin birden fazla okunabildiği ya da sayı vermediği yerlerdir.

| Konu | Karar |
|---|---|
| Bilgi ağacındaki köprü düğümler | İki koşul birlikte aranır |
| Arşiv Tozu ne zaman verilir | I, II ve III'te yeni baskı onaylanınca; IV'te Bağsız Archivist ilk kez yenilince |
| Tekrar yenilen boss | XP ve altının %35'ini verir; ekipman güvencesi 10. galibiyettedir |
| İyileşme büyüsünün bozulması | Tek vuruş en az azami HP'nin %5'i ise bozulur |
| Kalkanlı hedefe ek hasar becerisi (W08) | İki taraftan birinde koruma varsa çalışır |
| Ustalık XP'si | O an takılı ana silahın dalına gider |
| Savaşırken ekipman değiştirme | Bir sonraki dövüşte geçerli olur; boss dövüşünde kilitlidir |
| Bossa giriş | HP en az %90'a dolmadan dövüş başlamaz |
| Yasak iz | Edition III'ten sonra elit düşmandan düşen Nadir ve üstü silahta %25 |
| Sınavların gücü | 8. bölge tabanına göre ölçeklenir |
| Çalışma Seferi | Açık ve duraklatılmamış bir durak ister; Çalışma açılmadan işlemez |
| Boss sırasında kapatma | Dövüş kaldığı yerde durur, kapalıyken ilerlemez |
| Bir dakikadan kısa aralar | Hesaplanır ama rapor açılmaz |
| Seviye sınırı | 80 |
| Çırağın adı | En çok 16 karakter; `<` ve `>` silinir |

### GDD sayılarından sapmalar

GDD tabloları koda olduğu gibi yazıldı, üzerlerine ayar çarpanları kondu. Hepsi ve nedenleri `BALANCE_REPORT.md` içindedir: düşman HP ve saldırısı ileri bölgelerde biraz artar, boss HP çarpanları bölgeye göre ayarlanır, XP eğrisi 5. seviyeden sonra dikleşir.

### Son testlerde bulunup düzeltilenler

- Derleyici, tek satırda birden fazla değer dışa aktaran modüllerin yalnızca ilkini alıyordu; derlenmiş dosyada kahraman çizimi çöküyordu. Derleme artık eksik dışa aktarımı hata sayar.
- Kayıt denetimi 75. seviyenin üstünü bozuk kayıt sayacaktı; sınır oyunla aynı oldu.
- Son boss zaferinde sayfa yenilenirse kapanış sahnesi ve kazanılan sayfa tanıtımı atlanıyordu.
- İkinci sekme durumunda iki uyarı üst üste açılabiliyordu.
- Telefonda uzun bossların başı can kartının ve konuşma balonunun arkasında kalıyordu; kart kısaldı, bildirimler savaş alanının dışına alındı.
- Bildirimler açık pencerenin düğmesini örtebiliyordu; artık üstte çıkar.
- Küçük ekranda iksir sayaçları üst üste biniyordu; Edrin'in Notları'nda açık renkli yazı okunmuyordu.
- Sefer raporu aynı eşyayı tek tek listeliyordu; artık gruplar.
- Açılışa gerçek ilerleme çubuğu ve hata olursa "Tekrar dene" eklendi.
- İkinci sekme ilkinden hemen sonra açılırsa iki sekme aynı kaydı açabiliyordu. Kilit artık IndexedDB'de tutulur ve her kayıt yazımı kilidi aynı işlemde denetler.
- Ayar değiştirip ya da oynayıp hemen sayfayı yenileyen oyuncu son birkaç saniyeyi kaybedebiliyordu. Sayfa kapanırken son durum ve ayarlar IndexedDB'ye de yazılır.
- Alt sekmeler, filtreler ve en küçük telefonlardaki savaş düğmeleri 40–42 pikseldi; artık her düğme en az 44 piksel.
