# TINY FIELD, BIG FARM
## Game Design Document (GDD) — v1.0
**Stüdyo:** AygForge | **Tarih:** 30 Aralık 2026 | **Platform:** PC / Steam
**Tür:** Cozy Active Incremental + Farming + Light Automation
**Çalışma adı:** Tiny Field, Big Farm (mağaza adı uygunluğu yayın öncesi kontrol edilecek)
**Teknoloji:** HTML5 + JavaScript + Canvas 2D + Electron
**Satış modeli:** Tek seferlik ücretli, reklamsız; 4,99 USD başlangıç fiyatı önerisi, prototip ve pazar testlerine bağlı.
**Diller:** Türkçe ve İngilizce; diğer dillere hazır veri mimarisi.

> Küçük bir tarlayla başla, farenle ekinleri biç, daha büyük aletler ve yeni araziler satın al, birkaç dönümlük bir çiftliği devasa bir hasat makinesine dönüştür.
>
> **Plant less. Harvest more. Grow big.**
>
> Oyuncunun ilk bakışta anlaması gereken üç fiil: **Biç → Kazan → Büyüt.**

## 1. Neden bu oyun?

REACTOR 13'teki gibi çoklu kaynaklar, risk göstergeleri, karmaşık kombinasyonlar, karar tabloları ve anlaşılması zor sistemler burada kesinlikle yok. Tiny Field, Big Farm'ın bütün ana oynanışı bir tarlaya fareyle dokunup ekin biçme üzerine kuruludur. Oyun dünyası gerçek zamanlı çalışır, fakat oyuncudan hiçbir zaman koşturması veya süreyle yarışması istenmez.

Oyuncu başlangıçta bir avuç buğdayı küçük orakla biçer. Birkaç saniye sonra ilk alet geliştirmesini satın alır; artık aynı hareketle daha fazla bitki biçebilir. Kazancı arttıkça araziler, daha değerli ürünler, çiftlik evi, küçük yardımcı işçiler ve daha büyük hasat araçları görünür. Sayılar büyürken ekranın kendisi de dönüşür.

**Ana kanca:** Yetişmiş ekinlerin üzerinden tek bir geniş fare hareketi geçirerek tarlanın büyük bölümünü aynı anda hasat etmek, ekinlerin küçük parçalar ve sepet animasyonu halinde kaybolduğunu görmek ve yeni mahsullerin hızla büyümesi.

### 1.1 Tasarım ilkeleri
1. İlk 10 saniyede anlaşılabilir, ilk 30 saniyede ilk geliştirme hedefi.
2. Bir ana kaynak: **Altın / Coins**. Envanter, ayrı mahsul parası, enerji, deneyim puanı, tohum satın alma, ayrı araştırma parası yok.
3. Ekinler biçildiğinde doğrudan satılır; otomatik yeniden ekilir. Oyuncu bunları taşımak, sulamak, hasat menüsü açmak veya teslim etmek zorunda değildir.
4. Kaybetme, hasar, ölüm, günlük zorunluluk, bekleme süresi için para ödeme, reklam ya da premium para yok.
5. Aktif hasat oyunun ana üretim yöntemi. Otomasyon geçişi rahatlatır ama elle hasat daha hızlı büyütür.
6. Görsel ilerleme: küçük tarla → geniş çiftlik → rengârenk verimli tarım alanı → gelişmiş çiftlik merkezi.
7. Her işlevin ekranda açıklaması ve doğrudan geri bildirimi bulunur. İlk açılışta bütün sistemleri gösterme.
8. Premium kompakt oyun. Önce küçük bir oynanabilir prototipin gerçekten eğlenceli olduğunu doğrula; içerik sayısından önce oyun hissi.

### 1.2 Oyunun olmadığı şeyler
Farm/life sim RPG, karakter kontrolü, köyde gezme, ilişki sistemi, görev zinciri, hayvan bakım simülasyonu, crafting, stok, ticaret simülasyonu, roguelite, sezonluk canlı servis, PvP, multiplayer, slot/gacha, gerçek para ile şans sistemi, detaylı tarım gerçekçiliği değil. Mevcut bir oyunun arayüzü, karakterleri veya assetleri yeniden yapılmayacaktır.

## 2. Oynanış

### 2.1 İlk 60 saniye
- Açılış: küçük, güneşli ve sıcak renkli çiftlik, içinde 4×4 olgun buğday tarlası. Sol üstte altın: 0. Sağda yalnızca üç basit eylem: Hasat Aletini Büyüt, Daha Hızlı Büyüme, Araziyi Genişlet (henüz pahalı). Yardımcı ve Pazar kartları ilerledikçe açılır.
- Kısa görsel ipucu: "Fareyi buğday üzerinde basılı tut ve sürükle." İlk hasatta altın sayısı artar, olgun buğday toplanır ve küçük yeni filiz görünür. İkinci kez açılan öğretici yazı "Hasat = altın" olabilir; ayrı bir pop-up akışı yok.
- İlk 12 altın ile Hasat Aleti ilk seviyesi satın alınabilir. Tek karo yerine üç komşu karo hasat edilir; oyuncu bunu hemen, aynı tarlada deneyimler.
- İlk 18 altın ile büyüme hızlandırılır. Tarladan büyüyen mahsuller görünür.
- Oyuncu ne yapacağını bir dakika sonra kendi başına anlatabilmeli. Başlangıçta başka bir öğretici paneli açılmaz.

### 2.2 Tek ana döngü
1. Olgun ekinleri hasat et.
2. Altını otomatik al.
3. Altınla alet büyüt, büyümeyi hızlandır, yardımcı işe al, daha yüksek satış fiyatı aç veya yeni arazi satın al.
4. Daha fazla/değerli mahsul hasat et.
5. Çiftliğin tamamını satın al ve final hedefine ulaş.

Oyun sürekli aynı ana ekranda oynanır. Menüler oyunu bölmez. Satın alım, hasat ve yeni alan açılması anında uygulanır.

### 2.3 Hasat kontrolü (PC)
- Sol fare tuşuna basılı tut ve sürükle: imlecin hasat alanındaki olgun ekinler toplanır.
- Tek sol tık: o konumdaki olgun ekin(ler)i bir kez hasat eder.
- Sadece fare üzerinde gezinmek hasat yapmaz; oyuncu bilinçli basmalı. Gölgeli, henüz büyüyen ekini biçemez ve zarar veremez.
- Olgun ekine gelindiğinde imleç halka/alet göstergesi açık renk alır. Olgun olmayan ekin soluk; fare ile vurgulandığında "Büyüyor..." ve küçük ilerleme halkası.
- Klavye erişilebilirliği: yön tuşları ile tarla odağı, Space hasat. Basılı Space ile odaklanan karoda normal hasat hızı; Tab ile geliştirmelere geçiş; Esc duraklat. Kısayollar görünür ama zorunlu değil.
- İmleç tarla dışında ise hasat yapılmaz. Arayüz butonuna basmak tarla hasadı tetiklemez. Pencere odağı kaybolduğunda, mouseup, pointercancel ve Escape ile held-input sıfırlanır.
- Dokunmatik tarayıcı best-effort: pointer events ile bas/sürükle; mobil yayın bu kapsamda değil.

### 2.4 Bir hasadın kesin kuralları
Her ürün karosu bir plotId, cellId, cropId, growthProgress (0–1) ve ready durumuyla tanımlanır. %100 büyüyen ekin olgundur. Hasat yalnızca olgun ekin için legal. Aynı karoyu aynı anda oyuncu ve yardımcı biçse bile tek ödül verilir; state işlemi atomiktir.

- Başarılı hasat: kazanç = cropReward(crop, marketRank), cüzdan += kazanç, lifetimeCoins += kazanç, harvestCount +=1; karo progress=0. Otomatik yeniden ekim gerçekleşir.
- Olgun olmayan, kilitli, geçersiz veya ekranda olmayan işlem sıfır kazanç; hiçbir kaynak harcamaz.
- Hasat aracı, imlecin altında bulunan karoyu merkez kabul eder ve o alet seviyesine ait **sabit komşu karo desenini** uygular. Her aday, sadece aynı açılmış parsel içinde ve olgun olmalıdır. Parsel sınırını atlayan komşular yok sayılır. Kamera çizim pozisyonundan mantıksal grid pozisyonuna dönüşüm doğru yapılır.
- İmleç sürükleme: 20 Hz sabit oyun tick'inde pointer örnekleri arası kesişen karolar grid traversal ile sıraya alınır; frame rate'e bağlı mahsul atlanmaz. Maksimum 12 merkez/tick ve her merkez bir defa; aşırı hızlı sürükleme bir sınırsız kazanç hilesi değildir. Her tick içinde benzersiz karo seti; hasat edilmiş karo olgun olana dek tekrar ödül yok.
- Aktif alan highlight, gerçek footprint ile birebir eşleşir. Geliştirmeden sonra yeni desen hemen görünür. İlk alet küçük orak, ileride daha geniş tırpan, geniş biçer başlığı, minik traktör/biçerdöver temalı imleç veya makine animasyonu. Bunlar gerçek araç sürüş simülasyonu değildir.
- Hasat sonucu küçük, net +altın sayı animasyonu, mahsul parçacıkları ve sepet yönüne çekilme. Bir anda çok sayıda mahsul: tek toplu +X sayısı, ayrı 25 sayı ile ekranı kirletme. Kazanç simülasyonda hemen gerçekleşir; animasyon gecikmesi bir ikinci kazanç yaratmaz.

### 2.5 Büyüme
- Her parselde mahsuller otomatik yeniden filizlenir; oyuncu tohum, su, gübre stoklamaz.
- 0–25%: tohum/filiz; 25–65%: genç bitki; 65–99%: gelişen; 100%: renkli, dolgun hasat edilebilir.
- Etkin büyüme süresi = max(1.8 saniye, taban süre × 0.90^soilRank). Tick: progress=min(1, progress+dt/effectiveTime). Hazır karolar stabil kalır; mahsul çürümesi yok.
- Oyuncu arazi satın aldığında yeni parselin mahsulleri hemen olgun olarak doğar; satın alımın ilk ödülü anında görünür.
- Oyun duraklatılmışken, pencere gizlenmişken veya kapalıyken büyüme, yardımcı hasadı, kazanç yok. Resume delta'sı 0'a alınır; zaman atlama yok. Arka plan geliri gizlice hesaplanmaz. Foreground'da yardımcılar çalışmaya devam edebilir.
- Beklemeyi azaltmak için ana tarla hızlı büyür ve sonraki arazilerde her zaman farklı olgun ürünler vardır. Oyuncu boş yerde tıklamak zorunda kalmaz.

## 3. Çiftlik, mahsuller ve genişleme

### 3.1 Altı parsel, tek çiftlik
Tüm araziler aynı çiftlik sahnesinde fiziksel olarak açılır; harita/menü değiştirmeye gerek yok. Başlangıç parseli açık, diğerleri çayırlık, hafif ayırıcılar ve anlaşılır kilit işareti. Sadece sıradaki parselin satın alma maliyeti açıkça gösterilir. Kilitli alanların içinde sahte ekin görselleri kullanma.

| ID | Parsel adı | Ürün | Karo | Taban büyüme | Taban kazanç/ürün | Açma ücreti |
|---|---|---|---:|---:|---:|---:|
| P0 | Küçük Tarla / Starter Field | Buğday / Wheat | 4×4 (16) | 4 sn | 1 | 0 |
| P1 | Havuç Bahçesi / Carrot Patch | Havuç | 5×4 (20) | 5 sn | 5 | 240 |
| P2 | Çilek Bahçesi / Berry Garden | Çilek | 5×5 (25) | 6 sn | 20 | 2.500 |
| P3 | Kabak Tarlası / Pumpkin Fields | Kabak | 6×5 (30) | 7 sn | 85 | 24.000 |
| P4 | Ayçiçeği Ovası / Sunflower Meadow | Ayçiçeği | 6×6 (36) | 8 sn | 330 | 220.000 |
| P5 | Meyve Bahçesi / Orchard | Elma ağacı (meyve hasadı) | 7×6 (42) | 10 sn | 1.400 | 1.750.000 |

Toplam 169 gerçek, tekrar hasat edilebilir karo. P5 elma ağacı hasatta yok olmaz: meyvesi toplanır, gövde ve yapraklar kalır; aynı büyüme modeli meyveleri yeniden oluşturur. Bu görsel fark haricinde yeni karmaşık mekanik yoktur.

- Parseller sırayla açılır. Her açma işlemi bir defalık altın bedeli; yeterli altın yoksa buton pasif, mevcut/istenen coin görünür.
- Satın alım sonrası arazi net bir kısa açılma animasyonu, büyüyen çiftlik evi/çit, yeni mahsul adı, ilk hasada teşvik. Zorunlu hikâye penceresi yok.
- Daha önceki parseller hasat edilebilir kalır; ürün tipi oyuncuya göre değişmez. Her ürünün tek, anlaşılır kazancı ve büyüme süresi vardır.
- Bir parsel açıldığında kamera kısa yumuşak geçişle tüm açık çiftliği ve sıradaki kilitli alanı rahat sığdırır. İlk P0 ekranda büyük görünür; son çiftlik küçük ikon yığınına dönüşmemeli. Arazi planını baştan görsel ölçülerle tasarla. 1280×720 ve 1920×1080 doğrulanmalı.
- Çiftlik evinin görünümü P0–P5 ilerlemesine göre 6 aşamada yükselir. Dekorasyonlar otomatik görsel ödül, ek satın alma menüsü yok.

### 3.2 Dünya düzeni
Açılan parselleri 3 sütun × 2 sıra düzeninde yan yana, arada taş/patika, çit ve gölge ile ayır. Mantıksal pozisyonların grid koordinatlarını data ile belirle, çelişen alanlar yok. Başlangıç: P0 sol/orta; P1 bitişik sağ veya aşağı; P2 yan; P3–P5 boş alanları doldurur. Evin ekran konumu arazilerle çakışmayacak şekilde üst kenar/kenar dekoru. Kamera sabit bir oyun dünyasına bakar, başka bir mekana geçmez. Görsel perspektif 2.5D hissi (gölge ve hafif üstten/önden çizim), hit-test ise düzgün 2D grid; kafa karıştıran izometrik tıklama geometrisi yok.

## 4. Geliştirme ekonomisi

Sadece Altın tutulur. Altın harcama mevcut cüzdanı azaltır, lifetimeCoins toplam kazanılan altını azaltmaz. LifetimeCoins görünür final amaç ve kayıt içindir; ayrı para değildir. Sayılar tam sayı, güvenli üst sınır 10^12; beklenen v1.0 değerleri bunun çok altında. Satın alma sonucu ve yeni etki açıkça gösterilir. Negatif kazanç ya da borç yok.

### 4.1 Hasat aleti — 6 satın alınabilir seviye
Oyuncu başlangıçta level 0. Her seviye gerçek alanı yükseltir; oyunda aynı alet kartı kullanılır. Kostüm seçimi yok.

| Level | Görsel ad | Gerçek footprint | Maliyet |
|---:|---|---|---:|
| 0 | El Orağı | Merkez, 1 karo | Açık |
| 1 | Geniş Orak | Yatay üçlü, 3 karo | 12 |
| 2 | Tırpan | Merkez+4 komşu, 5 karo | 90 |
| 3 | Mini Biçer | Merkez 3×3, 9 karo | 650 |
| 4 | Hasat Bıçağı | Manhattan mesafesi ≤2, 13 karo | 4.500 |
| 5 | Biçer Motoru | Merkez 5×5, köşeler hariç, 21 karo | 34.000 |
| 6 | Büyük Hasat Makinesi | Merkez 5×5, 25 karo | 250.000 |

Footprint merkez etrafında tam olarak uygula; çift tıklama, ek ödül çarpanı, yanlış kapsama yok. Makinenin silueti ve hasat efekti seviye değişince net farklılaşır. Arayüz: "1 → 3 karo", "3 → 5 karo" gibi gerçek sayıları göster. Rank 6'da "Maksimum".

### 4.2 Bereketli Toprak — 9 seviye
Her satın alım bütün açılmış ve gelecekteki parsellerin büyüme süresini çarpanlı %10 kısaltır. Alt sınır 1.8 sn.
Rank 1..9 maliyet dizisi: [18, 65, 240, 850, 3000, 11000, 39000, 140000, 500000].
- Örnek buğday: rank0 4.00 sn, rank1 3.60 sn, rank2 3.24 sn. Rank9'da alt sınır uygulanabilir.
- İlk kartta "Daha hızlı büyüme". Detay tooltip/odak açıklaması mevcut ilk ürünün/yüksek seviye mahsulün gerçek süresini ve sonraki değeri gösterir. Oyuncunun çarpan hesaplaması gerekmez.
- Upgrade mevcut karoların growthProgress değerini korur, sonraki tick yeni hızla ilerler. Mevcut hazır mahsul yeniden büyümeye dönmez.

### 4.3 Yardımcılar — 8 işe alım
P1 (Havuç Bahçesi) açılınca görünür. Her yeni yardımcı saniyede ortalama 1/2.2 ürün biçer (her 2.2 saniyede tek karo), pazar çarpanı uygulanır, tohum yeniden ekilir. Yardımcılar dekor değil, gerçek hasat yapar.
Maliyetler: [70, 220, 700, 2200, 7200, 23000, 75000, 245000].
- Bir yardımcı için gerçek scheduler, her 2.2 saniyelik aktif oyun süresinde bir olgun karo hedefler. Yardımcıları ilk açıktan itibaren açılan parseller arasında round-robin paylaştır; yeni arazi açılınca yeniden dağıt. Eğer atanmış parselle olgun ürün yoksa sıradaki parsellerde ilk olgun karoyu arar. Eşit adaylar sabit cellId sırası ile seçilir. Hedefin durumu değişirse tekrar legal seçim yap; aynı ürüne iki ödül yok. Oyuncu işçi atama, vardiya, maaş, açlık yönetmez.
- Bir tick'inde player ve yardımcı çakışırsa player öncelikli, yardımcı ardından hâlâ olgun başka hedef seçebilir. Hazır ürün yoksa başarılı kazanç olmaz, timer bir sonraki planlı denemeye kurulur.
- Her yardımcı küçük stilize işçi/biçer karakteri; gerçek hedefe kısa görsel yürüyüş/biçme gösterimi. İşçi animation state matematiksel kazancı geciktirmez. Uzak hedefe fiziksel ajan navigasyonu yok.
- P1 açılmadan helper butonu görünmez. Sonrasında kart "1 → 2 yardımcı" ve "Otomatik hasat" gösterir. 8'de "Maksimum".
- Helpers sadece açık ve aktif oyun sırasında işler; offline gelir yok. Çiftlikte bir süre durup rahatlamak serbest. Aktif hasat ile daha yüksek throughput değerlendirilmeli.

### 4.4 Pazar — 10 seviye
P2 (Çilek Bahçesi) açılınca görünür. Her rank ürün satış değerine taban fiyatın %15'i kadar **toplamsal** bonus ekler. Kazanç = ceil(baseReward × (100+15×rank) / 100). Tam sayı yukarı yuvarlanır; oyuncuya mevcut/sonraki gerçek ürün fiyatı gösterilir. Örnek rank 1: buğday 2, havuç 6, çilek 23. Yuvarlama özellikle düşük ürünlerde oranı fazla hissettirebilir; bu bilinçli basitlik tercihi ve testte kontrol edilir.
Maliyetler: [200, 650, 2100, 6800, 22000, 71000, 230000, 740000, 2400000, 7800000].
- Seçim, ayrı market/tüccar ekranı açmaz, tek upgrade kartı.
- Açık bütün parseller ve yardımcı ödülleri etkilenir.
- Yerel veride tek formül. UI başka yuvarlama yöntemi kullanmaz.

### 4.5 Denge hedefleri
Rakamlar v1.0 başlangıç değerleridir. Bunları oyuncuya sunmadan önce gerçek prototip/simülasyon ile dengele:
- İlk hasat: 0–10 sn; ilk alan upgrade'i: 10–45 sn.
- İlk yeni arazi: aktif yeni oyuncu yaklaşık 2–4 dk; oyuncu kısa sürede ilk mahsul farkını görmeli.
- Yeni parsel açılmaları 2–8 dk aralıklarla başlar, sonlarda 5–15 dk olabilir. Gereksiz bekleme veya sonsuz grind olmamalı.
- Ana bitiş hedefi: yaklaşık 35–75 dk aktif/rahat karışık ilk oynanış, 1–3 saat tüm geliştirmeleri tamamlama hedefi. Bunlar garanti edilen süreler değil. Daha kısa ama daha eğlenceli ise süreyi doldurmak için yapay grind ekleme.
- Yardımcı otomasyonu tek başına mümkün olmalı fakat aktif oynayan oyuncu eşit koşullarda belirgin daha hızlı gelir elde etmeli. Yeni raund/prestige zorunlu değildir.
- Her maliyet ve ödül data registry'de; UI maliyeti aynı fonksiyon/registry kullanır. Büyük sayılar yerelde 1,2 B/1.2K gibi okunur, hover/fokus tam miktarı verir.
- Başarısız satın alma altın kaybettirmez; açılmamış upgrade hilesi yapılamaz. Para, sıra, tile sınırları, NaN ve negatif sayılar doğrulanır.

## 5. Hedef, bitiş ve tekrar oynama

### 5.1 Oyuncunun gördüğü tek ana hedef
"Çiftliğini büyüt" — sıradaki parselin fiyatı ve hangi mahsulün açılacağı her zaman görünür. Çiftlik büyüme göstergesi "1/6 arazi". Para hedefi için zorunlu ayrı görev listesi, belirsiz ilerleme barı, araştırma ağacı yok.

### 5.2 Final ve bitiş sonrası
- Tüm 6 parsel açık ve lifetimeCoins ≥8.000.000 olduğunda "Büyük Hasat" finali açılır. P5 açılınca ekranda ilk kez final hedefi göster: "Büyük Hasat: toplam 8 milyon altın kazan." Hedef zaten doluysa final hemen etkinleşir.
- Final ekranı: güneşli çiftlik, tamamlanmış büyük ev/barn, 6 ürün, kısa teşekkür kutlaması ve toplam hasat/altın/geliştirme istatistikleri. Oyuncu "Çiftliğe devam et" diyerek kaldığı yerden oynayabilir; sıfırlama yok. Final bir kez işaretlenir, aynı bildirim tekrar gelmez.
- Bitirince kalan upgrade'leri tamamlama, toplam kazanç kaydı, dekor olarak 6 aşamalı ev, özgürce hasat. Zorunlu yeni bölüm yok. New Game silme onayı ve yedek.
- 12 yerel başarı: first_harvest (ilk geçerli hasat), first_upgrade, first_expand (P1), first_helper, five_hundred_crops, three_plots (P2), all_plots (P5), million_earned, master_tool (tool max), max_soil (soil max), all_upgrades (4 kategori max), grand_harvest (final). Başarımlar küçük toast, Steam SDK ayrı daha sonra; gerçek entegrasyon olmadan "Steam achievements aktif" deme.

## 6. Arayüz ve kullanıcı deneyimi

### 6.1 Ana ekran (oyunun %95'i burada)
Mantıksal boyut 1600×900, 1280×720 minimum ve 1920×1080 hedef.
- Üst sol: büyük altın rakamı ve altın ikonu; son kazanç animasyonu. Üst orta: "Arazi 1/6" ve sıradaki parselin kısa adı. Üst sağ: ayarlar + duraklat. FPS, debug, gereksiz kaynak göstergeleri yok.
- Sol/orta ana alan (yaklaşık %72): canlı çiftlik/bitkiler, patikalar, ev, hasat alanı footprint. Ekranın en büyük kısmı oyun alanı. Açık araziler tam sığar, açık/fokus alanı ayrı renkle değil kenar + etiket ile anlaşılır.
- Sağda dar sabit upgrade paneli (%28): en üstte sıradaki arazi satın alma kartı, altına 4 küçük kategori kartı. Başlangıçta Arazi, Alet, Toprak görünür; Yardımcı P1'de, Pazar P2'de açılır. Sonra toplam 5 kart. Uzun açıklama metinleri yerine ikon+başlık+sonraki etki+fiyat. Örneğin "Hasat aleti — 1→3 karo — 12 Altın".
- Alt/kenar: ilk öğretici tek satır ve daha sonra gizlenir. Farenin üstünde gereksiz sabit metin, pop-up, çapraz menüler yok.
- Satın alınabilir kart belirgin kenar/vurgu; pasif kart net fiyat ve mevcut cüzdan; seviyeler maksimumda "MAX". Yeterli para olduğunda animasyon kısa ve sakin. Ekranı kaplayan konfeti her küçük ödülde kullanılmaz.
- Ayarlar: EN/TR, SFX, ses ana düzeyi, azaltılmış hareket, UI ölçeği (85–135%), tam ekran. İlerleme kaydet/dışa aktar/içe aktar, Başlangıca Dön (onay). Oyun pause gerçek zamanı durdurur.
- İstatistikler/başarılar sadece menü veya küçük isteğe bağlı panel. İlk açılışta bilinmesi gereken 3 eylemi değiştirmez.

### 6.2 UI erişilebilirliği
DOM semantik butonlar, klavye odağı, erişilebilir etiket, görünür disabled reason, menüde Escape geri, hareketi azaltma ve parlama sınırı. Olgunluk şekil ve doygunlukla da belli, renk körü kullanıcının kırmızı-yeşil farkına güvenme. Ölçek değişimi ve Türkçe uzun metinlerde taşma testi. Tam ekran istemci normal değişime dayanmalı. Canvas sadece görseller ve field interaction; önemli metinler DOM'da.

### 6.3 Kontrol testi (en önemli kabul)
Bir yeni kişi veya açıkça etiketlenmiş bağımsız kullanıcı testi ile şu soruları doğrula:
1. İlk 10 saniyede ne yapılacağını gördü mü?
2. Olgun ekini biçip para kazandığını anladı mı?
3. 1→3 alet satın alımının faydasını gözlemledi mi?
4. Daha büyük parsel hedefini anlayıp kendi başına satın alabildi mi?
5. İkinci mahsul açıldığında nasıl hasat edileceğini tekrar öğrenmesi gerekmedi mi?
Gerçek kişi yoksa scripted/heuristic UX testi olduğunu belirt. Bugünkü tasarımın amacı anlaşılabilirlik; gereksiz yeni mekanik eklemek başarı ölçütünü bozacaktır.

## 7. Görsel mimari ve oyun hissi

### 7.1 Stil
Isometric esintili ama grid etkileşimi net, sıcak ve yüksek kaliteli **stilize 2D / 2.5D cozy** çiftlik. Sevimli ama çocuk işi olmayan sanat yönetimi, küçük el yapımı detaylar, güzel güneş ışığı, yapraklar, gölgeli oluklar, toprağın organik kenarları, ağaç gövdeleri, çekici mahsul siluetleri. Pikselli placeholder kutuları, web admin dashboard'u, emoji assetleri, dümdüz renkli daireler yok.
Palet önerisi: çim #729A53, açık yaprak #A5CB70, toprak #80553C, altın #F4CD66, gökyüzü #C8DFE7, koyu yazı #312B25, sıcak panel #F5E5CA, çiftlik çatısı #A94D42. Erişilebilir kontrastı gerçek render ile doğrula.
- Dünya: katmanlı çim, taş patika, toprak kalınlığı, parsel köşe kazıkları, çitler, ev, barn, küçük kuşlar/rüzgar detayı (sadece performans uygunsa).
- Altı mahsulün 4 büyüme durumu: 24 ayrı özgün görsel (buğday sapı, yeşil havuç yaprağı + kök, çilek yaprak ve meyve, kabak sarmaşık, ayçiçeği, elma ağacında meyve). Ripe durumları uzak ölçekte ayırt edilmeli. Her parselin toprak görünümü aynı sanat dilinde, olgun mahsul renk farkı net.
- 7 alet seviyesi için özgün siluet/ikon ve footprint animasyonu; 8 yardımcı görsel varyantı (aynı stil, renklendirilebilir kostüm); 6 ev/barn aşaması; 6 parsel işareti; 4 upgrade ikonu; altın, sepet, kilit, ayarlar, başarı ve final efektleri. Toplam varlıklar bir ortak asset catalog içinde, kullanım noktası tanımlı.
- Arka plan, mahsul şekilleri, gölge, sprite atlası ve arayüz Canvas prosedürel çizim + CSS ile özgün üretilecek. Harici ağ görseli, kopya oyun çizimi, telifsizliği doğrulanmamış pack kullanımı yok. Kullanıcı görsel üretim mimarisiyle uyumlu, kolay değiştirilebilir kaynaklar.

### 7.2 Hasat animasyonu
Olgun mahsul kısa kesilme/toplanma hareketi, küçük yaprak ve tahıl parçacığı, sepete doğru uçan 2–6 hasat token'ı, toplu +altın, yeni filiz. Halka gerçek etki alanını gösterir. Büyüme her karede animasyon, fakat simülasyon tick'i ayrı. Alet genişledikçe daha belirgin fışkırma, traktör biçer hissi, daha fazla coin toplamı; ekranın başka yerinde animasyon büyümesin.
- Normal hasat hafif; büyük toplu biçme kısa, tatmin edici efekt; yeni arazi açma daha büyük ve nadir kutlama. Her harekette ekran sarsıntısı yok. Hareket azaltılmışsa statik değişim/gain göster.
- Büyüme anında hazır ikonu kısa pırıldar; sürekli yanıp sönmez.
- VFX pool 180 normal/60 düşük, parçacık ömürleri kısa, UI güncellemeleri optimize. Çizim gerçek ödül sayısı ile tutarlı; sahte coin efekti yok.

### 7.3 Ses
Özgün oyun sesleri: orak hışırtısı, mahsul kopma sesi, küçük coin tınısı, yeni alet mekanik sesi, arazi açma kutlaması, işçi hafif adımı. Konforlu ses seviyesi ve rate-limit; 25 karolu biçmede 25 yüksek coin sesi yok. Kullanıcı etkileşimi sonrası ses aktif, mute bağımsız. Müzik zorunlu değil; telifli melodi/oyun müziği taklidi yok. Yalnızca ayrı sağlanmış orijinal/lisanslı müzik varsa entegre et, yoksa sessiz müzik kanalı. Telifsizliği doğrulanmamış ses/görsel kullanılmaz.

## 8. Teknik mimari ve kayıt

### 8.1 Yapı
HTML5 + Vanilla JS ES modules, Canvas 2D, semantic DOM/CSS. Vite + Electron PC wrapper. Standalone offline HTML final derleme. Harici CDN, runtime network, cloud account, live AI yok.
- core/: state, reducer/actions, economy, harvest footprint, growth tick, helper scheduling, progression, migration, validate
- data/: plots, crops, upgrades, toolPatterns, achievements, theme, i18n
- render/: grid geometry, camera, original sprites, field, workers, effects, assetCache
- ui/: app, controls, panels, tutorials, settings, end screen, focus/input
- platform/: browser/storage, Electron bridge, audio, optional verified Steam adapter
- tests/, scripts/, docs/, dist/

20 Hz sabit tick (50ms); elapsed accumulator ve max 5 tick/frame (catch-up sınırlı). Render requestAnimationFrame, interpolation görsel-only. Uzun frame/donma ya da gizli tab sonrası maksimum 250ms simülasyon, aradaki süre atlanır; offline üretim yok. Growth hesapları sabit tick, helper timer deterministik. Her render frame state mutation yapma. Hasat effect'leri reducer/eventlerden tetiklenir. Tüm para işlem ve harcamaları merkezi, atomik.

### 8.2 Save şeması
Versioned local JSON: saveVersion, profileId, settings, walletCoins, lifetimeCoins, harvestCount, unlockedPlotCount, ranks{tool,soil,helper,market}, plots[{id,cells[{id,progress}]}], helperSchedule, activeElapsedTicks, tutorialFlags, achievements, grandHarvestCompleted, timestamps. Kalıcı her değişiklikte dirty; otomatik kaydetme en çok 5 saniyede bir, arazi/upgrade/final anında hemen. Pause, çıkış ve pagehide güvenli flush. Save progress tick'lerini kaydet, reload büyümeyi gerçek dünya saatiyle ilerletmez.
- Browser LocalStorage + manuel JSON export/import. Hata halinde kullanıcıya kısa bilgi ve export olanağı; sessizce başarı gösterme.
- Electron userData'da atomic temporary + rename, backup, preload dar IPC, contextIsolation true, nodeIntegration false, izinli local file işlemleri. Harici link navigasyonu yok.
- Import doğrulaması: sonlu sayılar, pozitif/sınır, doğru sıra, known crop/plot IDs, cell count, rank sınırları, progress 0..1, helper timer bounds, achievement enum, wallet<=lifetime, yeni sürüm reddi, doğrulanabilen eski sürüm migrate. Import öncesi geçerli save yedeği. Save/load aynı altın ve büyüme durumunu korur, satın almalar/başarı tekrar etmez.
- Steam Cloud ve Steam achievements sadece sonradan gerçek Steamworks entegrasyonu sağlanırsa. Yerel achievement'lar Steam entegrasyonu diye gösterilmez. Mağaza AI açıklaması, kullanılan gerçek asset/kod yardımı ve geçerli Steam gereksinimlerine göre yayın öncesi ayrıca doğrulanır.

### 8.3 Performans
- 1920×1080'de 60 FPS hedef, 1280×720 kullanılabilir. DPR cap 2, cached sprite atlasları, bounded particles, görünür sahne çizimi, UI metinlerini gerektiğinde güncelle. Gerçek ölçüm olmadan performans garantisi deme.
- 169 karo + 8 yardımcı + bounded FX maksimum ölçek; 30 dakika açık kaldığında bellek büyümesi kontrolü. Pause/resize sekme gizleme, Electron ile çıkış, alt-tab, uzun sürükleme test.
- Offline, tek HTML ile file:// double-click açılış; source zip ve standalone aynı revision.
- EN/TR bütün kullanıcı metinleri i18n registry. Sayı biçimi Intl veya deterministik fallback, compact + tam değer tooltip. No missing keys. Font yerel sistem veya hakları doğrulanmış gömülü font.

## 9. Geliştirme planı ve kabul kriteri

### Faz 1: En küçük eğlenceli prototip
Tek P0 gerçek buğday parseli, mouse hold drag, büyüme, altın, Alet rank 1, Toprak rank 1, gerçek kaydet, doğru hitbox ve ilk öğretici. 5 dakika kesintisiz oynanabilmeli. UI ve hasat efekti temel ticari kalite hissini göstermeli. ***Doğrudan başta bütün içeriği üretme; önce bu mekanik eğlenceli ve anlaşılır mı doğrula.***

### Faz 2: Çiftliğin büyümesi
P1–P5, tüm upgrade rangları, yardımcı programlama, pazar fiyatları, kamera ve 6 ev aşaması. Gerçek economy ve final. Tüm data registry.

### Faz 3: Görsel bütünlük ve polish
24 büyüme görseli, 7 alet, 6 ev, 6 parsel, worker/FX, ses, localization, erişilebilirlik, settings, achievements ve final. Procedural asset viewer.

### Faz 4: QA ve dengeleme
- Ürün: olgun değilken ödeme yok, tekrar hasat/yeniden büyüme, bütün crop ve rank fiyatları, purchase funds, slot/field boundaries, mouse/worker race, 20Hz deterministic.
- Footprint: her desen kardinalitesi [1,3,5,9,13,21,25], her border, corner, parsel edge ve kamera ölçekleri. Görsel highlight ve actual harvest eşit.
- Save/load: yarı büyümüş tile, yeni açılmış parsel, yeni upgrade, yardımcı zamanlaması, final, corrupt/future schema, backup/import. Offline time 0, hidden tab freeze, pointer stuck yok.
- UI: 1280×720, 1920×1080, EN/TR, değişik ölçekler, keyboard; gerçek screenshot; clipping, yanlış hitbox, okunmayan fiyat düzelt.
- Basit simulation: production sim gerçek tick/commands kullanır. Üç profil: aktif oyuncu (gerçekçi merkezler, dakikada sınırlı sweep), karma (aktif süreler + yardımcı), yalnız yardımcı (helper alındıktan sonra). Simüle edilen süre/earnings, satın alma milestone, plot unlock, son hedef. İlk 6 parselin her biri ilerlenebilir; deadlock yok; ilk upgrade ve ilk expansion hedef aralıklarına bak; aktif > pasif after first helper; gerekirse data üzerinden ayarla. Scripted oyuncuyu insan diye tanıtma. 15–30 dk gerçek gameplay/manual veya gerçek browser otomasyonuyla smoke. Gerçek kullanıcı yoksa bildir.
- Denge testi başta 1. fasıl, sonra tüm 6 patch. Oyun süresini uzatmak için yapay maliyetler koyma; birinci yükseltmede fayda açık ve tatmin edici olmalı.

### Faz 5: Teslim
TinyFieldBigFarm_Standalone.html (oynanabilir offline tek dosya), TinyFieldBigFarm_Source.zip (modüler JS, Electron, build script, tests), TinyFieldBigFarm_AssetViewer.html, QA_Report.md, Balance_Results.csv + Balance_Report.md, README, changelog, asset license/AI manifest, gerçek screenshots (ortam destekliyorsa). Windows paketleme mümkünse denenmiş binary; değilse kaynak ve gerçek komutlar. Steam onayı, SDK ya da doğrulanmamış test sonucu iddia etme.

**Kabul özeti:** Oyuncu küçük bir alanla başlar, fareyle ekini biçer, altın kazanır, aleti yükseltip hasat farkını görür ve aynı sahnede daha büyük tarlaya geçer. Bu döngü eğlenceli, anlaşılır ve görsel olarak tatmin edici değilse başka sistem ekleyerek sorunu kapatma; önce temel mekanik iyileştirilir.
