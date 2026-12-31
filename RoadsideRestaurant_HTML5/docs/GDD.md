# ROADSIDE RESTAURANT
## Tam Sürüm Oyun Tasarım Belgesi — HTML5 Edition

**Stüdyo:** AygForge  
**Sürüm:** GDD 2.0 • 31 Aralık 2026  
**Hedef:** Tam özellikli, tek oyunculu, çevrimdışı çalışabilen cozy restoran ve hafif yaşam simülasyonu  
**Teknoloji:** HTML5, modern JavaScript, Canvas 2D; modüler kaynak + bağımsız HTML  
**Platform:** Öncelik Android/iOS yatay mobil ve masaüstü tarayıcı; sonradan native kabuk/PC dağıtımı  
**Çalışma adı:** Roadside Restaurant (TR: Yol Üstü Restoran)

---

## 0. Kaynak ve karar statüsü

Bu belge, 16 Eylül 2026 tarihli AygForge `RoadsideRestaurant_Starter.zip` içindeki `docs/GDD.md`, `docs/DECISIONS.md`, `docs/CONTENT_DATA.md` ve `data/` tablolarının HTML5 tam sürüm için yeniden tasarlanmasıdır. Arşiv başlangıç sürümüdür; sonraki Godot geliştirme kayıtlarına göre M01–M06 ilerlemesi olsa da güncel kaynak kod bulunmadığından port yapılmaz. Yeni oyun sıfırdan geliştirilir.

**Kullanıcıdan gelen, korunacak çekirdek:** Ön yol/yan bahçe + salon/yemek barı + arka mutfak + özel oda; satın alınabilir/yetiştirilebilir malzeme; posta kutusundan ertesi sabaha sipariş; odunla çalışan ocak; partiler ve fiziksel porsiyon taşıma; müşteriyi bizzat oturtma, yemek verip hesabı alma; yenilenen ağaçlar; mobilya satın alma veya üretme; düşük baskılı cozy tempo. Liman/sahil/balıkçılık artık tam sürümde açılacaktır.

**Bu belgedeki yeni tasarım kararları:** Mobil yatay öncelik, özgün prosedürel pixel art, daha geniş içerik, personel, dört mevsim, müdavim hikâyeleri, etkinlik, restoran dereceleri ve premium monetizasyon önerisi. Bunlar önceki onaylanmış kararlar olarak sunulmaz. Tüm fiyatlar, süreler ve ilerleme hedefleri ilk denge değeridir; otomatik simülasyon ve gerçek playtest ile doğrulanmalıdır. Kullanıcı ayrıca görsel el çizimi vermediğinden yerleşim bu belgede belirlenmiştir.

Godot, GDScript, MaeveDevs atlasları veya herhangi bir üçüncü taraf oyunun görselleri, haritası, diyalogları, müziği ve kodu kullanılmayacaktır. Benzer türün genel mekanikleri serbest; özgün sahneler, tasarım, varlıklar ve kimlik zorunlu.

## 1. Ürün vizyonu

**Tek cümle:** Yol kenarında unutulmuş küçük bir restoranı sıcak bir uğrak noktasına dönüştür; bahçenden ve çevrenden malzeme getir, odun ateşinde yemek pişir, yolcuların ihtiyaçlarını öğren ve zamanla bölgenin en sevilen sofrasını kur.

**İmza sistemi — Yoldan Sofraya (Road to Hearth):** Günün yolcu profili ve hava durumu, hangi yemeklerin ilgi göreceğine dair ipucu verir. Oyuncu bunu posta kutusundaki günlük yol çizelgesinden ve müdavimlerden öğrenir, menüsünü seçer, partileri hazırlar ve fiziki olarak servis eder. Sıcaklık, yemek çeşitliliği ve kişisel ilgi müşterilerin hikâyelerini açar; onların teşekkürleri yeni tarifler/dekorlar getirir. Aynı restoranın küçük değişimleri sahnede görünür.

**Tasarım direkleri**
1. Restoran merkezde: bahçe, odun, balık ve atölye masaya döner.
2. Sakin aktif oyun: masa servisinde eylem vardır, refleks/kombo zorunluluğu yoktur.
3. Her kaynak satın alınabilir; tarım ve balıkçılık isteğe bağlıdır.
4. Fiziksel tatmin: yemeği tencereden al, bara koy, tabakla masaya git.
5. Mekân büyür, insanlar geri döner; sadece rakam büyüten idle değildir.
6. Oyuncu zamanını yönetir; iflas, borç, açlık, enerji/araç dayanıklılığı veya zorunlu reklam yoktur.
7. Oyun en kısa oturumda bile ilerler; günü istediği zaman güvenli biçimde kapatır.

**Hedef kitle:** Cozy, restoran, çiftçilik ve küçük işletme yönetimi seven oyuncular. İçerik aile dostu, kurgusal ve içecekler alkolsüzdür. Hedef ilk müşteri hesabı 5 dakika içinde; tipik gün aktif 7–10 dakika, menülerle 8–15 dakika; ana hedeflere yaklaşık 10–18 saat ve sonrasında sınırsız sandbox (doğrulanmamış tasarım hedefleri).

## 2. Tam sürüm kapsamı ve yayın tanımı

| Sistem | Hedef |
|---|---|
| Dünya | 6 tamamen oynanabilir alan; genişlemeli restoran, bahçe ve kıyı |
| Tarif | 48: 8 ateş başı, 8 ana yemek, 8 hamur/atıştırmalık, 8 kıyı, 8 içecek, 8 tatlı |
| Tarım | 15 ürün; 12→24→36 hücre, 4 mevsim |
| Balıkçılık | 8 ayrı tür; 2 su alanı, kamış geliştirme |
| Personel | 4 işe alınabilir rol; gerçek görev kuyruğu |
| Müşteri | 12 gezgin profili, 10 isimli müdavim, 30 hikâye bölümü |
| Restoran | 6 itibar basamağı, 5 mekân büyüklüğü, 4→8→12→16→24 koltuk sınırı |
| Mobilya | 36 katalog varlığı (12 işlevli + 24 dekor), satın alma/uygun olanı üretme |
| Olay | 16 kısa gün olayı; 8 mevsim festivali; 24 pano görevi |
| İlerleme | 5 bölümlü ana hedefler; koleksiyon ve 36 başarı; sonsuz devam |
| Sunum | Menü, oyun, tarif defteri, katalog, pano, personel, koleksiyon, harita, günlük rapor, ayarlar, kayıt yönetimi |
| Yerelleştirme | TR ve EN tüm metinler; dil anında değişebilir |
| Asset | %100 özgün kodla üretilen dünya/karakter/arayüz/efekt/ses, bağımsız Asset Viewer |

Tam sürüm, her katalog girdisinin gerçek mekanikte kullanılabildiği, ilk günden final derecesine kadar ilerlenebilen bir ürün anlamına gelir. Sadece başlangıç günü, maket menüler, kilitli dekorlar, görünmez NPC'ler veya geleceğe bırakılan kıyı alanı kabul edilmez. Geniş çevrimiçi dünya, PvP, combat, dungeon, kiralık odalar, hayvan kesme, derin alkollü içki üretimi ve gerçek zamanlı canlı servis kapsam dışıdır.

## 3. Dünya, kamera ve mekân

Kamera 2D üstten/3⁄4; güney cepheleri görünür, karakter ayak çizgisine göre Y-sort. Dünya 16 px temel ızgara; yerel karakterler 24×32 / 32×40, ölçek tutarlı. Varsayılan oyun viewport'u 640×360 dünya pikseli, ekran UI 1280×720 mantıksal ölçü; 16:9 yatay, farklı oranlarda güvenli alan ve ölçek. Kamera karakteri yumuşak izler, dünya sınırına clamp; karakterin önündeki çatı/duvar gerektiğinde fade. Harita yükleme ekranı yerine kısa geçiş, her portal spawn ve geri dönüşü güvenli.

| ID / alan | Önerilen grid | İçerik ve yerleşim | Açılış |
|---|---:|---|---|
| inn | 40×30 azami | Kuzey mutfak/kiler; merkez bar; güney salon/giriş; doğuda özel oda; batıda büyütme odası; sonradan veranda bağlantısı. Başlangıç 24×20 erişilebilir; geri kalanı fiziksel duvarla kapalı. | R0 |
| homestead | 48×36 | Güney doğu yolu, restoran önü, posta kutusu, teslimat sandığı, yan bahçe, dal yığını ve 3 kesilebilir ağaç; veranda ve marangoz alanı. | R0 |
| village | 48×36 | Taş meydan, duyuru panosu, tohum ve malzeme tezgâhı, dekor atölyesi, kasaba insanları; gerçek satın alma ekranı. | R1 |
| woodland | 48×40 | 5 ağaç, mevsimsel mantar/meyve/ot noktası, piknik alanı, kısa patikalar. | R2 |
| riverbank | 48×32 | 2 balık noktası, köprü, sazlık, su kenarı malzeme, balıkçı müdavim. | R3 |
| harbor | 56×36 | 3 iskele balık noktası, kıyı pazarı, fener, manzara ve festival meydanı. | R3 |

Portal topolojisi: inn↔homestead; homestead↔village; homestead↔woodland; village↔riverbank; village↔harbor. Her alan iki yönlü; kilitli yol neden/şart metni gösterir. Harita yalnızca gerçek açılmış güzergâhları gösterir, restoran kapalıyken haritadan açık bölgeye hızlı seyahat (süre 8 oyun dakikası); açıkken dışarı çıkılabilir fakat servis simülasyonu çalışır, isteğe göre UI “Müşteriler bekliyor” bildirir. İlk kez girilen alanın özgün manzarası, bitkileri, dekorları, işlevli kaynakları ve işaretleri olmalıdır; recolor edilmiş aynı harita değildir.

## 4. Kontroller ve oturum akışı

| Girdi | İşlev |
|---|---|
| Mobil | Sürüklenebilir/opsiyonel sabit sol joystick; sağ bağlamsal Eylem, tepsi hızlı seçici; nesneye dokununca ulaşılabilir etkileşim noktasına yürü; aynı anda çakışan giriş, iki kere işlem yok |
| PC | WASD/yön; E etkileşim; sol tık hedef/arayüz; Q tepsi; Tab çanta; R mobilya döndürme; Esc geri/menü; fare ile click-to-move opsiyonel |
| Opsiyonel | Hedefe yönlenme ve yakın nesne seçimi; basılı tuşun eylem spam'i üretmemesi; motor erişilebilirliği için otomatik yürüme |

Etkileşim kısa menzilli (ör. 1,35 grid), uygun yaklaşım hücresi ve yön kontrolü. Tık/ dokunma UI üstündeyse dünyaya sızmaz; panelde ikincil parmak joystick'i hareket ettirmez; pointer cancel'da temizlenir. Tüm satın alma, yatma, reset gibi aksiyonlarda net doğrulama. Sistem paneli açıkken hareket, saat, pişirme, müşteri, personel ve olaylar birlikte durur. Arka plana gidince de aynı şekilde durur.

**Gün döngüsü:** 08:00 uyan → teslimat/duyuru → bahçe/tedarik opsiyonel → yakıt/parti → bar/menü → Açık tabela → oturtma, servis, hesap → kapat ve misafirleri bitir → temizlik/teslimat siparişi/dekor → yat ve özet → ertesi sabah.
- 1 gerçek aktif saniye = 2 oyun dakikası; 08–22 yaklaşık 7 dakika. Açılış oyuncuya ait; kapasite ≥1, en az bir porsiyon, giriş yolu geçerli. 22:00'de giriş otomatik kapanır, saat geceye sabitlenir; içeridekiler tamamlanır. Pişirme/servis devam eder, yeni geliş yok.
- Kapanışta bekleyen giriş müşterileri nezaketle ayrılır; oturan müşteri kaybolmaz. Yeniden açılabilir (22:00 öncesi).
- Yatak yalnız kapalı, müşteri yok, aktif üretim bitmiş, eldeki yemek/tepsi güvenli saklanmış ve devam eden NPC görevleri sonuçlanmışsa çalışır. Doğrudan teleport ederek müşteri silme yok. Temizlik hesap alma ile basitleştirilir; isteğe bağlı görsel silme animasyonu.
- Gün atlamak ücretsiz; ödemeden itibar, para/ödül yok. Çevrimdışı ilerleme yok. Her gün tekrar oynanabilir; mevsim tarihi oyun saati ile ilerler.
- Gün 1 bağlamsal öğretici: teslimat → ocağa odun → sebze çorbası → kaba al → bara götür → tabelayı aç → müşteri oturt → tabak al → servis → hesap → ertesi güne sipariş. İlk müşteri 3–5 saniye içinde gelir; ilk servis kolay. Öğretici atlanabilir; önceden yapılan iş yeniden istenmez.

## 5. Stok, tedarik ve malzeme ekonomisi

Tek kaynak tanımları ve kurallı envanter servisi. Stok konumları: çanta (24 slot; R2 30, R4 36; stack 99), kiler (sınırsız), teslimat sandığı (sınırsız), istasyon yakıt/çıktı, oyuncu/çalışan parti kabı, yemek barı, oyuncu/personel tepsisi, mobilya deposu. Bütün sayılar negatif olamaz. Malzemeler bozulmaz; ürünler fiziksel olarak çanta aracılığıyla kilere taşınır. Tarif/kiler yakınındaki istasyon önce kilerden sonra çantadan tüketir. Eşya bir yerden diğerine güvenli taşınır; bir kısmı sığmazsa kalanı kaynakta kalır.

**Posta kutusu:** Malzeme, tohum, balık/diğer yiyecek, mobilya, araç/istasyon sekmeleri; miktar +/− ve sepet toplamı; onay atomik, para hemen düşer. Sipariş benzersiz ID, `dueDay = currentDay + 1`. Aynı gün birden fazla sipariş. Ertesi sabah ücretsiz teslim; kapasite baskısı yok. Teslimattan al butonu tek seferli teslim statüsünü korur. Kasaba tezgâhında aynı açılmış malzemelerin sınırlı acil stoğu +%15 yuvarlanarak, R1'den itibaren anında alınabilir; posta her zaman standart ve sınırsız yoldur. Temel malzemelerde fiyat değişimi yok. İki yol da her sistemin ihtiyaçlarını satın alarak karşılayabilmeli; balık R3'te katalog ve kıyı pazarında açıktır.

**Başlangıç:** 120 G + teslimat sandığı 2 patates, 2 havuç, 3 soğan, 2 domates, 6 odun; 1 masa/4 tabure, 1 ocak, kiler, bar, gömme posta/teslimat, balta-çapa-sulama kabı. Bedelsiz ilk teslimat 12 porsiyon; 76 G potansiyel gelir. İlk 6 eski tarif ve fiyatlarına sadık kal.

### Malzeme sözlüğü (fiyat G/adet, açılım)
| ID | Türkçe | Fiyat | Açık |
|---|---|---:|---|
| potato | Patates | 3 | R0 |
| carrot | Havuç | 3 | R0 |
| onion | Soğan | 2 | R0 |
| tomato | Domates | 4 | R0 |
| cabbage | Lahana | 4 | R0 |
| pumpkin | Bal kabağı | 5 | R0 |
| pepper | Biber | 5 | R0 |
| eggplant | Patlıcan | 5 | R0 |
| corn | Mısır | 4 | R0 |
| broccoli | Brokoli | 5 | R0 |
| chicken | Tavuk eti | 10 | R0 |
| beef | Dana eti | 14 | R0 |
| wood | Odun | 2 | R0 |
| wheat | Buğday | 3 | R1 |
| milk | Süt | 5 | R1 |
| egg | Yumurta | 4 | R1 |
| butter | Tereyağı | 5 | R1 |
| honey | Bal | 6 | R1 |
| sugar | Şeker | 3 | R1 |
| cheese | Peynir | 7 | R1 |
| strawberry | Çilek | 5 | R1 |
| mint | Nane | 3 | R1 |
| tea | Çay yaprağı | 4 | R1 |
| basil | Fesleğen | 3 | R1 |
| apple | Elma | 4 | R2 |
| berry | Orman meyvesi | 5 | R2 |
| mushroom | Mantar | 5 | R2 |
| lemon | Limon | 5 | R2 |
| cocoa | Kakao | 7 | R2 |
| trout | Alabalık | 10 | R3 |
| perch | Tatlı su levreği | 8 | R3 |
| carp | Sazan | 9 | R3 |
| catfish | Yayın | 12 | R3 |
| sardine | Sardalya | 7 | R3 |
| sea_bass | Deniz levreği | 14 | R3 |
| mackerel | Uskumru | 11 | R3 |
| mullet | Kefal | 9 | R3 |

Su, tuz, sıvı yağ gibi temel gereçler soyutlanır. Buğday öğütme ayrı zincir değildir. Tohumlar ayrı ID (`{crop}_seed`), fiyat §10. Bal/et/süt gibi malzeme üretim zinciri simüle edilmez. Oyuncu ürünleri doğrudan fahiş fiyatla satamaz; gelir servis, görev ve sınırlı festival ödüllerinden gelir.

## 6. Mutfak, tarif ve menü

İstasyonlar:
- **Ocak/Tencere (pot):** R0, 1 iş, 12 odun haznesi (geliştirmeyle 20). Girdi + yakıt başlangıçta atomik tüketilir; yakıt boşta yanmaz. Bitmiş çıktı alınıncaya kadar yeni iş yok.
- **Hazırlık tezgâhı (prep):** R1, 1 iş, yakıtsız salata/soğuk tarif, doğrama animasyonu; 65 G.
- **Fırın (oven):** R2, 1 iş, odunlu, 12 odun kap.; 130 G.
- **Izgara (grill):** R3, 1 iş, odunlu kıyı tarifleri; 185 G.
- **İçecek ünitesi (drinks):** R1, 1 iş, sıcak/soğuk alkolsüz içecek; 75 G, sıcak tarifler yakıt ister. Soğuk içecek için odun gerekmez.
- **Gelişmiş ocak:** R4, 240 G; eski ocaktan ayrı ikinci tencere veya upgrade olarak satın alınır (aynı anda en çok 2 pot, diğer türlerden 1). %20 süre iyileşmesi yalnız yükseltilen ocakta; min 4 sn. Her iş kendi yakıt ve çıktı durumunu tutar.

Tarif ekranı içerik, mevcut/eksik miktar, gerekli yakıt, porsiyon, süre, satış fiyatını gösterir; stok yetmezse başlat düğmesi kapalı ve gerekçe görünür. İsteğe bağlı hızlı sıralama: pişirilebilir, kategori, fiyat, günlük talep. İş ilerlerken oyuncu yürüyebilir. Tek seferlik parti kabı taşıma; tepsi doluysa kap alınamaz, kap eldeyken servis tepsisine yeni tabak alınamaz. Bar doluysa kap/çıktı korunur. Kap kısmi boşaltılabilir; geri kalan elde kalır; iş istasyonuna veya çıktı rafına güvenle geri bırakılabilir. Kap/tepsi zemin düşürerek item çoğaltmaz.

**Bar:** 4 farklı tarif yuvası, 20 porsiyon/yuvaya; R2/R4 bar upgrade ile 6/8 yuva, 30/40 kapasite. Aynı tarif yığılır. Bir yuvada ürün/rezervasyon/iade hakkı varsa türü değişmez. Hazır fakat menüye kapalı yemek görünür ve yeni sipariş almaz; mevcut rezervasyon korunur. Stok kartlarında toplam/ayrılmış/serbest ve beklenen iade kapasitesi. Menüde sadece gerçekten stoklanmış açık yemek. Oyuncu çeşidi kapatabilir; girişte günlük “Bugünün önerisi” 1 tarif seçilebilir, sadece sipariş ağırlığını +%25 artırır, garanti satış değildir. İçecek ve tatlı opsiyonel ek sipariş (R2, ana yemek siparişinin yanında ayrı kalem; tek seferde en çok 2 kalem); ilk gün yalnız ana yemek.

**Kalite:** Yemeği yakma yok; standart kalite 1.0. Günlük öneriyle uyum, dekor, müdavim favorisi ve hızlı servis müşteri memnuniyetini etkiler, porsiyon fiyatını değiştirmez. Oyun içinde fiyat ayarı R4 sonrası isteğe bağlı ±%10 (varsayılan sabit; fiyat çarpanı ödeme sipariş rezervasyonunda kilitlenir; yüksek fiyat tip olasılığını azaltır). İlk 6 tarif orijinal fiyat; diğerleri aşağıdaki formülle hesaplanır:
`C = sum(qty * baseBuyPrice) + woodUnits * 2`
`P = max(4, ceil(2.15 * C / portions))`
P sabit başlangıç satış fiyatı; her tarifte brüt katkı pozitif. Mevsimsel/etkinlik buff'ları fiyatı artırmaz (etkinlik ödülü ayrı). İlk 6 tarifin sabit P'si formülü ezer. Personel ve yatırımlar günlük gelirden ayrı giderdir.

### 6.1. 48 tarif — açık içerik kataloğu

Her satır benzersiz id, isim, istasyon, malzeme, odun, süre (gerçek aktif sn), çıktı (porsiyon), açılım. İlk altı için fiyat sabit; diğerleri formülle. R eşiği + ilgili istasyonun sahipliği ve yerleşimi gerekir. R0'da ilk 2; 8 ödeme ile pumpkin_soup/chicken_stew; 20 ödeme ile beef_stew/country_vegetables. R seviyesi fiyat dışında tarif erişimini belirler. Türkçe ve İngilizce isim/ açıklama UI sözlüğüne.

#### A. Ateş başı 8
| ID | Tarif | Girdi | İstasyon | Odun / sn / porsiyon | Açılım | Sabit P |
|---|---|---|---|---|---|---:|
| vegetable_soup | Sebze çorbası | potato1 carrot1 onion1 | pot | 1/12/4 | 0 ödeme | 6 |
| tomato_soup | Domates çorbası | tomato2 onion1 | pot | 1/12/4 | 0 ödeme | 7 |
| pumpkin_soup | Bal kabağı çorbası | pumpkin2 onion1 | pot | 1/14/4 | 8 ödeme | 8 |
| chicken_stew | Tavuk güveç | chicken1 potato1 carrot1 | pot | 2/20/4 | 8 ödeme | 11 |
| beef_stew | Dana yahni | beef1 onion1 pepper1 | pot | 2/24/4 | 20 ödeme | 13 |
| country_vegetables | Kır sebzeleri | cabbage1 eggplant1 corn1 broccoli1 | pot | 1/16/4 | 20 ödeme | 9 |
| mushroom_pot | Orman mantarı tenceresi | mushroom2 onion1 milk1 | pot | 1/18/4 | R2 | — |
| hearth_feast | Ocakbaşı ziyafeti | beef1 chicken1 potato2 mushroom1 | pot | 3/26/6 | R5 | — |

#### B. Ana yemek 8
| ID | Tarif | Girdi | İstasyon | Odun/sn/porsiyon | Açılım |
|---|---|---|---|---|---|
| garden_salad | Bahçe salatası | tomato1 cabbage1 carrot1 | prep | 0/8/4 | R1 |
| pepper_salad | Biberli yaz salatası | pepper1 tomato1 basil1 | prep | 0/9/4 | R1 |
| corn_cheese_bowl | Peynirli mısır kasesi | corn2 cheese1 | pot | 1/14/4 | R1 |
| herb_chicken | Otlu tavuk | chicken1 basil1 butter1 | pot | 2/18/4 | R1 |
| stuffed_peppers | Dolma biber | pepper2 wheat1 beef1 | oven | 2/22/4 | R2 |
| eggplant_bake | Fırın patlıcan | eggplant2 tomato1 cheese1 | oven | 2/20/4 | R2 |
| mushroom_roast | Mantarlı rosto | beef1 mushroom2 onion1 | oven | 2/24/4 | R2 |
| road_platter | Gezgin tabağı | chicken1 beef1 broccoli1 cheese1 | grill | 2/24/4 | R4 |

#### C. Hamur ve atıştırmalık 8
| ID | Tarif | Girdi | İstasyon | Odun/sn/porsiyon | Açılım |
|---|---|---|---|---|---|
| cheese_bites | Peynir lokmaları | cheese1 wheat1 | prep | 0/8/4 | R1 |
| herb_flatbread | Otlu pide | wheat2 basil1 butter1 | oven | 1/17/4 | R2 |
| corn_loaf | Mısır ekmeği | corn1 wheat2 milk1 | oven | 1/18/4 | R2 |
| onion_tart | Soğan tartı | onion2 wheat1 egg1 | oven | 1/20/4 | R2 |
| garden_pie | Bahçe böreği | wheat2 carrot1 cabbage1 | oven | 2/21/4 | R2 |
| chicken_pie | Tavuklu börek | wheat2 chicken1 egg1 | oven | 2/24/4 | R3 |
| mushroom_toast | Mantarlı tost | wheat1 mushroom1 cheese1 | grill | 1/14/4 | R3 |
| hearth_breadbasket | Ocak ekmek sepeti | wheat3 butter2 honey1 | oven | 2/24/6 | R4 |

#### D. Kıyı 8
| ID | Tarif | Girdi | İstasyon | Odun/sn/porsiyon | Açılım |
|---|---|---|---|---|---|
| grilled_trout | Izgara alabalık | trout1 lemon1 basil1 | grill | 2/19/4 | R3 |
| perch_soup | Levrek çorbası | perch1 carrot1 onion1 | pot | 1/17/4 | R3 |
| carp_stew | Sazan güveç | carp1 potato1 tomato1 | pot | 2/20/4 | R3 |
| catfish_roast | Fırın yayın | catfish1 butter1 pepper1 | oven | 2/22/4 | R3 |
| sardine_toasts | Sardalya ekmeği | sardine1 wheat1 lemon1 | grill | 1/14/4 | R3 |
| bass_citrus | Limonlu deniz levreği | sea_bass1 lemon2 butter1 | grill | 2/22/4 | R4 |
| mackerel_plate | Uskumru tabağı | mackerel1 tomato1 mint1 | grill | 2/20/4 | R4 |
| mullet_lighthouse | Fener usulü kefal | mullet1 potato1 basil1 | grill | 2/21/4 | R4 |

#### E. Alkolsüz içecek 8
| ID | Tarif | Girdi | İstasyon | Odun/sn/porsiyon | Açılım |
|---|---|---|---|---|---|
| mint_tea | Nane çayı | mint1 tea1 | drinks | 1/8/4 | R1 |
| warm_milk | Ballı sıcak süt | milk2 honey1 | drinks | 1/10/4 | R1 |
| strawberry_cooler | Çilek serinliği | strawberry2 sugar1 | drinks | 0/8/4 | R1 |
| lemon_sherbet | Limon şerbeti | lemon2 sugar1 mint1 | drinks | 0/8/4 | R2 |
| apple_cider_zero | Elma şırası | apple2 honey1 | drinks | 0/9/4 | R2 |
| berry_cup | Orman meyvesi içeceği | berry2 milk1 | drinks | 0/9/4 | R2 |
| cocoa_mug | Sıcak kakao | cocoa1 milk2 sugar1 | drinks | 1/10/4 | R2 |
| travelers_blend | Yolcu harmanı | tea2 lemon1 honey1 | drinks | 1/12/6 | R4 |

#### F. Tatlı 8
| ID | Tarif | Girdi | İstasyon | Odun/sn/porsiyon | Açılım |
|---|---|---|---|---|---|
| berry_yogurt | Meyveli süt kasesi | strawberry1 milk2 honey1 | prep | 0/10/4 | R1 |
| honey_pudding | Ballı puding | milk2 egg1 honey1 | pot | 1/14/4 | R1 |
| apple_crumble | Elmalı kırıntı tatlısı | apple2 wheat1 butter1 | oven | 1/18/4 | R2 |
| pumpkin_cake | Bal kabaklı kek | pumpkin1 wheat2 egg1 | oven | 1/20/4 | R2 |
| berry_tart | Orman meyveli tart | berry2 wheat1 sugar1 | oven | 1/20/4 | R2 |
| cocoa_cookies | Kakaolu kurabiye | cocoa1 wheat2 butter1 | oven | 1/18/4 | R2 |
| coastal_lemon_cake | Kıyı limon keki | lemon2 wheat2 egg1 | oven | 1/22/4 | R3 |
| festival_honey_cake | Şenlik bal keki | honey2 wheat2 milk1 egg1 | oven | 2/24/6 | R5 |

Her tarifin rolü (meal/drink/dessert), hava etiketi (warm/fresh/neutral), müşteri favori tag'leri, özel tabak/kupa silüeti ve açıklaması olmalı. Hamur grubu meal olarak çalışır. Tatlı/içecek yalnız ek kalem; ana yemek olmadan restoran açılamaz ve yalnız içecek geldiğinde tek sipariş verilemez. Koleksiyon, alışveriş rotasıyla 48 tarifi pişirebilir; hiçbir tarif festivalin kaçırılması nedeniyle kalıcı kilitli kalmaz.

## 7. Müşteri, sipariş ve servis — oyunun kalbi

### 7.1. Gerçek servis durum makinesi

Her müşteri ve koltuk benzersiz ID; entity görünümü modelin yansımasıdır. Yolculuk/animasyon modeli para/stok değiştirmez. Müşteri:
`APPROACH → WAIT_ENTRANCE → SEAT_RESERVED → WALK_TO_SEAT → SEATED → ORDER_RESERVED → WAIT_FOOD → EATING → BILL_READY → PAID → EXITING → EXITED`.
`WAIT_MENU`: geçerli ana yemek yoksa SEATED'dan geçilir, stok geldiğinde yeniden sipariş denenir. Kapanışta hiç sipariş vermemiş WAIT_MENU misafiri onaylı “Özür dile ve uğurla” eylemiyle çıkar; mevcut siparişler korunur. Onaylanan teknik iptal rezervasyonu serbest bırakır ve tepsideki kalemleri iade eder. Hiçbir ücret alınmaz. Müşteri modeli, ressam/ses/arayüzden bağımsız tick alır.

1. Açık tabela ve en az bir erişilebilir boş koltuk + bir serbest ana yemek birimi olduğunda geliş planlanır. İlk ziyaretçiler tek kişilik. 12 gezgin profilinden ağırlıkla seçilir. R2+ iki kişilik grup ihtimali %15; aynı zamanda iki erişilebilir koltuğa rezervasyon yapılabilir, ayrı order/receipt; güvenli değilse tek kişi olarak spawn et. Kuyruk kapasitesi R0–R1 2, R2–R3 4, R4–R5 6; dışarıda görünür.
2. Müşteriye yaklaş ve Eylem; boş erişilebilir koltuklar vurgulanır. Oyuncu seçer, koltuk anında kilitlenir ve yol hesaplanır. NPC kendi yürür. Boş sandalye animasyon için görünmez olamaz.
3. Oturunca mevcut serbest ana yemeklerden tercihe göre ağırlıklı seçim (favori ×2, gün önerisi ×1.25, sıcak/soğuk etiketi ×1.4; stok yoksa sıfır). Sipariş kalemi bar stoğunda rezerve edilir; sipariş balonu gerçek tabak ikonu ve sabır ipucu gösterir. R2+ token başına deterministik %25 içecek, %15 tatlı (ikisi çıkarsa birini seç; maks. 2 kalem/kişi; stok yetersizse yalnız ana yemek).
4. Bara yaklaşınca görev listesinden müşteri/kalem seç; servis tepsisi R0 2, R3 upgrade 3, R5 4 kalem. Alımda bar toplamı ve rezervasyon bir azalır, kalem tepsiye geçer, iade hakkı korunur. Bir partiyi barda saklamak porsiyon kopyalamaz.
5. Masaya doğru kalemi getir. Doğru orderId/lineId olmadan tüketme yok; yanlış tabak kısa bilgi verir. Birden fazla kalem varsa her biri teslim edilene kadar EATING başlamaz. “Sıradaki aynı masadan” hızlı hedef; gerçek taşıma.
6. Yemek 18–28 aktif sn; animasyon ve azalan tabak doluluğu. Müşteri bitirince hesap balonu. Eylem ile öde; toplam satır fiyatı + gerçek bahşiş bir kere nakit, servis sayacı +1 kişi, ilişki +1; tabaklar temizlenir, koltuk NPC kalkınca boşalır, müşteri çıkışa yürür. Personel de aynı transaction'ı kullanır.
7. Kapanış yeni müşteri engeller; gelen ancak oturmamış müşteri çıkışa döner. Yürüyerek koltuğa gidenler ve oturanlar mevcut servis döngüsünü bitirir. 22 sonrası normal akış devam eder.

**Açık durum ve kapasite:** R0 18–28 sn (ilk misafir istisnası); R1 16–25; R2 14–22; R3 12–20; R4 10–18; R5 8–16. Aralığı seçilebilir “Sakin / Normal” modda ×1.35 veya ×1; Normal varsayılan. Talep ve mevsimle toplam geliş aralığı en fazla ±20%, alt sınır 8 sn. Aynı anda canlı müşteri ≤ koltuk + giriş kuyruğu + en fazla 4 çıkış animasyonu; çıkışlar blok oluşturmaz. Giriş planı dolu koltuk/ana yemek yoksa iptal edilir. Dışarıda oturan/ayrılan misafir takılmaz. Sıkışma: dinamik blokta tekrar rota, NPC'ler birbirine yumuşak geçiş/rezervasyon; statik blok varsa güvenli konuma yeniden rota, hata raporu. Mobilya doğrulaması kilitlenmeyi baştan önler.

**Sabır ve sıcaklık:** İlk tasarımdaki gibi oturmuş müşteriler süre dolunca kaçmaz; 60 aktif sn nazik hatırlatma. Hizmet 90 sn içinde tamamlanırsa +1 G/tip (R0 temel); sonraki seviyelerde hesap `tip = clamp(floor(totalPrice * 0.10 + ambience/35 + preferenceBonus), 1, 6)`, yalnız ≤90 sn ve geçerli servis; 90 üzeri 0. Ambience 0..100; preferenceBonus 1 favori, aksi 0. Müşteri memnuniyeti (istatistik) `clamp(55 + 0.25*ambience + 10*favorite + 10*quick - 10*late,0,100)`. R derecesi ve kazanılmış tarif geri düşmez; menüde güler yüz, “biraz bekledim” gibi yumuşak geri bildirim. Sakin mod ödülü azaltmaz. Zor müşteri/kovma, servis cezaları ve hijyen puanından iflas yok.

### 7.2. Porsiyon ve ödeme invariants
`bar.free = bar.total - bar.reserved`; `bar.total + returnCredits <= capacity` (returnCredits sadece tepsideki ve henüz sunulmamış kalemler); nonnegative. Reserve yalnız stok yeterliyse atomik. Bar→tray: total--, reserved--, returnCredits++; Tray→serve: tray--, returnCredits--; geri koy: tray--, total++, returnCredits--; aktif sipariş varsa reserved++ ve orderLine WAIT_PICKUP, iptal ise rezervasyon yok. Her line tek sahip (bar rezervasyonu veya tepsi veya served). Kap ve bar ayrı fiziksel sahip. Ödeme `receiptId` ile tek sefer: gold, ledger, paidServices, lifetime revenue, milestone ve ilişki **tek commit**. Save/load ortasında ikileme yok. UI ve personel aynı domain komutlarını çağırır; yarışa dayanıklı. Debug invariant tarayıcı her tick (dev), release önemli transaction sonrası; sorun güvenli önceki state, hata bildirimi.

### 7.3. 12 müşteri profili
| Profil ID | Davranış/tercih | Görsel ayırt edici |
|---|---|---|
| farmer | Uygun fiyatlı sebze, sabah | iş önlüğü, hasır şapka |
| courier | Hızlı sıcak çorba, öğle | omuz çantası |
| merchant | Çeşitli yemek, gün boyu | bordo yelek, kese |
| lumberer | Et/sıcak yahni | ekose gömlek, oduncu başlığı |
| fisher | Balık veya şerbet | bere, olta çantası |
| sailor | Deniz menüsü, akşam | çizgili atkı, denizci şapkası |
| artisan | Hamur işlerini sever | önlük, rulo |
| scholar | Çay ve hafif yemek | gözlük, defter |
| traveler | Menü önerisini seçer | pelerin, sırt çantası |
| gardener | Taze/salata | yeşil şapka |
| musician | Tatlı ve içecek | kumaş çanta, süslü şapka (müzik çalması gerekmez) |
| villager | Karışık, müdavime dönüşebilir | renkli gündelik kıyafet |

Profil ağırlıkları sabah (farmer, courier, gardener ×1.5), öğle (artisan, merchant, lumberer ×1.5), akşam (traveler, scholar, musician ×1.5); kıyı açılınca fisher/sailor; diğerleri 1. Yağmurda warm, yazda fresh; profil seçimi mevcut menüye bağlı olmadan olabilir, sipariş seçimi stokla kısıtlı. En az 3 giyim paleti × 4 baş/saç × 3 cilt tonu gibi özgün katmanlı kombinasyonlar; isimler havuzdan. Her profil gerçek kontur/silüet, animasyon ve etiket. İsimli müdavimler ayrı sabit sprite ve ilişkidir.

## 8. Personel ve otomasyon (R2–R5)

Amaç restoran büyüyünce tekrarlı hareketi azaltmak, oyuncuyu pasif izleyiciye dönüştürmemek. 4 çalışan; her biri benzersiz görünüm, rol, ücret, görev göstergesi ve işe alma paneli:
| ID / rol | R | İşe alım | Açık gün ücreti | Yetki |
|---|---|---:|---:|---|
| mina_host | R2 | 85 | 8 | Giriş müşterisine koltuk seç, gerçek yürüt |
| oren_server | R2 | 110 | 10 | Rezerve yemeği bardan al ve masaya taşı; uygun tepsi |
| lale_cashier | R3 | 120 | 10 | Hazır hesap al, temizle, çıkışı başlat |
| teo_cook | R4 | 180 | 14 | Oyuncunun tanımladığı 1–3 tarif/ hedef stok için açık veya kapalı restoranda otomatik parti hazırla ve bara götür |

Çalışanlar istenen role atanır ama role özel izinler dışında davranmaz; tek kişi birden fazla slotu işgal edemez. Vardiya başlatma oyuncunun onayı ile gün başına bir kez kesinti; para yetersizse vardiya kapalı, borç yok, çalışan kovulmaz. Teo'ya yetki yalnız seçili tarif, maksimum hedef porsiyon ve izin verilen malzeme ile; envanterden çalmadan çalışır, satın alma yapmaz. Vardiya 22:00 kapanışında yeni görev almaz; mevcut işleri bitirir. Kapanış sonrası elle durdurulabilir (taşınan yemek güvenli bırakılır). Bugünkü ücret iade edilmez; gündüz tekrar etkinleştirme ek ücret yaratmaz. Bos gün otomasyon kapalı, bedelsiz üretim yok.

Personel görev motoru: `IDLE → CLAIM_TASK → WALK → ACTION → CARRY / WORK → DELIVER → RELEASE`; en yakın uygun hedef, oldest task önceliği, görev lockId + owner, timeout yeniden deneme. Oyuncu görev tamamladıysa çalışan kilidi bırakır; oyuncu isteğe bağlı öncelik alabilir ancak tepsi/rezervasyon aktarımı atomik. NPC'ler görünür biçimde taşır ve çalışır, arka planda teleport yok. Otomasyonla tüm 24 koltukta 1 günlük işleyiş test edilir. Oyuncu istediği çalışanı kapatıp %100 manuel ilerleyebilir. Personel ile yemek, hesap ve görev sayımı eşit kurallar.

## 9. İtibar, ana ilerleme ve ekonomi

**R = kümülatif benzersiz ödenmiş müşteri sayısı**, geri düşmez. Her eşik bildirim/ödül; mekanik açılım eşik ve sahiplik ayrı. Gün atlama tek başına ilerleme vermez. “Tam servis” = tüm kalemler teslim + receipt; iki kalemli müşteri 1 sayı. R basamakları:
| Derece | Ödeme eşiği | Açılanlar | Azami koltuk (mekân yatırımı gerekir) |
|---|---:|---|---:|
| R0 Yol Kenarı | 0 | Ocak, 4 bar/tepsi2, posta, bahçe12, başlangıç tarifler | 4 |
| R1 Mahalle Sofrası | 12 | Kasaba, dekor/atölye, prep/drinks, tohumlar, Genişleme I | 8 |
| R2 Gezgin Durağı | 70 | Orman, fırın, 2 personel, 6 bar, 24 bahçe, ek sipariş, Genişleme II | 12 |
| R3 Kıyıya Açılan Sofra | 140 | Nehir/liman, ızgara, balık, kasiyer, veranda, tepsi3 | 16 |
| R4 Bölgenin Uğrağı | 260 | Mutfak şefi, gelişmiş ocak, 8 bar, 36 bahçe, Genişleme IV | 24 |
| R5 Altın Fener | 420 | Son iki imza tarif, tepsi4, Altın Fener kupası, final kutlaması | 24 |

Eski 8/20 ödeme tarif eşikleri R'den bağımsızdır. R1'de önceki 12 ödeme mobilya sınırı korunur. 6→48 tarifin erişimi tabloda; yerleşim yatırımının bitişi ertesi sabah. R5 zorunlu süre şartı yok; oyuncu yavaş ilerleyebilir.
- Mekân genişletme 4 adet, her biri bir kez: I 100 G (salon batı, 8 koltuk), II 230 G (salon ek oda + mutfak alanı, 12), III 420 G (veranda fiziksel alanı, 16), IV 760 G (büyük salon/teras, 24). Açılım seviye + önceki genişletme; katalogdan öde, ertesi sabah fiziksel yapı açılır. Mobilya ayrı; satın alma kapasiteyi tek başına artırmaz.
- Bar yükseltme R2 100 G, R4 220 G; bahçe 12→24 R2 85 G, 24→36 R4 165 G; tepsi 3 R3 70 G, 4 R5 110 G; çanta kapasitesi seviye ile bedelsiz. Araçlar kalıcı, dayanıklılık yok. Olta başlangıç bedelsiz R3, geliştirme 90 G R4.
- Ambiyans 0..100 = başlangıç 20 + en çok 45 gerçek **farklı** yerleştirilmiş dekor tipinden (her 3 puan, cap45) + 15 şömine açık + 10 veranda (açık) + 10 mevsim teması (en az 2 aynı mevsim dekoru). Aynı eşyayı yığmak sınırsız çarpan yaratmaz. Oyuncu ücretsiz başlangıç dekoruyla düşük değerde de ilerler. Sadece bahşiş/memnuniyet ve görev/öyküler. Şömine çalıştırma ücretsiz toggle, yemek yakıt haznesinden ayrı, görsel sıcaklık; dekorun işlevi yalnız bu buff.
- Gelir: satış, bahşiş, görev ödülü, festival tamamlaması. Gider: posta, anlık pazar, mobilya, istasyon, genişletme, ücret. Vergi/kira/borç yok. İki ayrı ölçü: nakit değişimi = gelir − nakit gider; COGS = satılan kalemlerin kaydedilen girdilerinden (free harvest için fiili maliyet 0/seed apportioned; opsiyonel stok maliyeti tahmini ayrı, net kâr diye sunulmaz). Dönem başı/sonu toplamla ledger uzlaşmalı. G tamsayı; maliyet netliği için stok lotu veya integer milli-G ortalama maliyet; negatif/NaN yok. Gün özetinde satış, bahşiş, görev, alışveriş, maaş, yatırımlar, gün başı/sonu G, en sevilen 3 tarif, memnuniyet, yeni açılımlar; haftalık son 7 gün grafiği.
- Toparlanma: para 10 G altı + hiçbir hazır yemek/tepsi/aktif iş/kilitli menü stoğu + elde/kiler/teslimatta pişirilebilir tarif yok + bekleyen teslimat yoksa posta “Komşu mutfak paketi” (1 potato/carrot/onion/wood) günde 1, ücretsiz. Hiçbir hesap-çiftçilik exploit'i yok. Kayıp veri/bozuk rezervasyon varsa otomatik selamlayıp silme değil doğrulanmış yedek/onarım akışı.
- Satın alma rotası: ilk elde 12 yemek sonrası standart girdi fiyatıyla kârlı; oyuncu 4–8 müşteri servisinden ertesi gün için malzeme ayırabilir. Uyarı “Yarın için malzemen kalmadı” isteğe bağlı. Denge testi satın alma-only, çiftçilik, balık ve personelli yolları kapsamalı. Hedefler: normal oyun ilk genişleme gün 2–5, 70 ödeme gün 7–14, 420 ödeme gün 25–55; hızlı uyuma veya idealize edilen otomatik politika gerçek playtest değildir.

### Ana hedef kitabı (5 bölüm)
1. **İlk ışık:** İlk hesap + ilk posta siparişi + ikinci gün teslimatı; 25 G, yerel çerçeve.
2. **Mahalle sofrası:** R1, Genişleme I, 4 ayrı tarif sat; 50 G.
3. **Orman yolları:** R2, 8 erişilebilir koltuk, 10 farklı tarif kümülatif sat; 90 G; orman ziyareti opsiyonel, personel şart değil.
4. **Kıyının kokusu:** R3, 12 koltuk, 50 porsiyon toplam R3 sonrası servis; 140 G; balık tarifini satın alarak pişirmek dahil seçenekli “Kıyıdan 1 yemek sat veya 3 farklı sıcak yemek sat” koşulu. Balık tutmak zorunlu değil.
5. **Altın Fener:** R5, Genişleme IV, en az 16 erişilebilir koltuk, 24 farklı tarif sat, 3 müdavim hikâye zincirini bitir (satın alma-only mümkün), 350 G + kupa + otomatik kapanış kutlaması ve özet. Finalden sonra sonsuz gün/mevsim, diğer tarifler/koleksiyonlar; kredi ve devam. Hedefler geçmiş state ile tamamlanabilir, bir kez ödül. Final başka sistemleri kilitlemez.

## 10. Bahçe, orman ve balıkçılık

Tarım tamamen opsiyonel. Ekim alanı 12 hücre, iki yükseltme ile 24/36. Çapa→tohum ek→günde 1 sula→sulanmış gece +1 stage→olgun→hasat, yeniden ekim. Tohum ID ayrı; su sınırsız, enerji yok, tekrar sulama + büyüme yok. Yağmur sulanmış sayılır (sabah flag). Hasat çanta doluysa bitki yerinde, tam/izinli kısmi alım güvenli. Kışta büyüme durmaz: soğuk gün yalnız mevsim bonusunu kaybeder. Her mevsimde her ürün yaşayabilir; uygun mevsimde +1 ürün (taban hasat +1). Stage asset minimum toprak/filiz/genç/olgun; asıl büyüme geceleri. 
| Ürün | Tohum G | Gece | Hasat | Mevsim bonusu | Açılım |
|---|---:|---:|---:|---|---|
| potato | 2 | 2 | 3 | İlkbahar | R0 |
| carrot | 2 | 2 | 3 | İlkbahar | R0 |
| tomato | 3 | 3 | 3 | Yaz | R0 |
| onion | 2 | 2 | 3 | İlkbahar | R1 |
| cabbage | 3 | 3 | 3 | Kış | R1 |
| pumpkin | 4 | 4 | 4 | Sonbahar | R1 |
| pepper | 4 | 3 | 3 | Yaz | R1 |
| eggplant | 4 | 3 | 3 | Yaz | R1 |
| corn | 3 | 3 | 4 | Yaz | R1 |
| broccoli | 4 | 3 | 3 | Kış | R1 |
| wheat | 2 | 2 | 4 | Sonbahar | R1 |
| strawberry | 4 | 3 | 4 | İlkbahar | R1 |
| mint | 2 | 2 | 3 | Yaz | R1 |
| tea | 3 | 3 | 4 | Sonbahar | R1 |
| basil | 2 | 2 | 3 | İlkbahar | R1 |

**Odunculuk:** 3 çiftlik + 5 orman ağacı; 3 vuruş, ~2 sn iş, 8 odun, kütük görünümü; kesimden 3 sabah sonra yeniden çıkar. Her sabah dal noktası 3 odun, sadece bir kez; mevsim rengi değişir ama gelir aynı. Çanta doluysa ağaç kesimi başlamaz veya gerçek kalan miktar yerde güvenli sabit kayıt olarak durur. Oyuncu satın alarak tamamen kaçınabilir.

**Toplama:** ormanda 3 mantar, 2 berry, 2 apple noktası; nehir kenarında 2 mint/tea noktası; 1–2 birim/nokta, bir gece sonra yenilenir, uygun mevsimde +1. Noktalar günlük seed deterministik; nesne görsel durumuna yansır.

**Balıkçılık:** R3, oltayı kuşan → erişilebilir su noktasına gel → 2–4 sn bekleme → yüzeyde halka + titreşimsiz işaret → 3 sn içerisinde Eylem (erişilebilir otomatik modda 1.5 sn sonra otomatik yakala) → 1 balık. Kaçırma cezası/enerji yok, yeniden dene. Su noktası 3 av/gün, ertesi sabah reset. Rastgele tür yer/ hava ağırlığı, yalnız balık liste türleri. 2 nehir ×3 + 3 kıyı ×3 av/gün; geliştirme R4 bekleme -%20 ve her gün ilk başarılı avda +1 balık, kapasite sayımı yine bir eylem. Pazar tüm balıkları R3 açar.
| Alan | 4 tür ID / ağırlık (normal) |
|---|---|
| riverbank | trout 30, perch 35, carp 25, catfish 10 |
| harbor | sardine 35, sea_bass 15, mackerel 25, mullet 25 |
Yağmurda catfish ve sea_bass ağırlığı ×1.5 (normalize); ikon, boy varyasyonu kozmetik, kalite/fiyat değişmez. Özelleştirme: bütün 8 türü satın alıp yemek yapılabilir; koleksiyonda “yakalanan” ve “pişirilen” ayrı.

## 11. Mobilya, iş istasyonları ve dekorasyon

36 kalem katalog: 12 işlevli + 24 dekor. Sabit dünya varlıkları (posta, kiler, teslimat, bar, yatak, kapılar, tabela) ayrıca asset ama satın alınan 36 sayısına dahil değil. İşlevlilerin upgrade'leri ayrı sistem yatırımları. Grid footprint tabloya göre; masa anchor'ları dış komşu hücrelerde, taburenin yan/ön geçiş noktası erişilebilir olmalı. Istasyonun etkileşim noktası footprint dışında. Duvar dekoru wall socket, halı zeminde yürünebilir. Bir nesne envanterde veya dünyada, ikisi aynı anda değil.
| ID | İsim | G | Craft wood / sn | Grid | R |
|---|---|---:|---|---|---|
| table_small | Küçük masa (4 anchor) | 36 | 8/8 | 2×2 | R1 |
| stool | Tabure | 8 | 2/4 | 1×1 | R1 |
| workbench | Marangoz tezgâhı | 40 | — | 2×1 | R1 |
| prep | Hazırlık masası | 65 | — | 2×1 | R1 |
| drinks | İçecek ünitesi | 75 | — | 2×1 | R1 |
| oven | Fırın | 130 | — | 2×2 | R2 |
| table_long | Uzun masa (6 anchor) | 70 | 14/14 | 3×2 | R2 |
| chair | Sırtlıklı sandalye | 14 | 3/5 | 1×1 | R2 |
| grill | Izgara | 185 | — | 2×2 | R3 |
| patio_table | Veranda masası (4 anchor) | 56 | 12/12 | 2×2 | R3 |
| advanced_pot | Gelişmiş ocak | 240 | — | 2×2 | R4 |
| service_shelf | Servis rafı (kap iade yeri) | 45 | 8/8 | 2×1 | R2 |

| ID | Dekor | G | R | Yer |
|---|---|---:|---|---|
| plant | Saksı | 8 | R1 | 1×1 |
| picture | Duvar resmi | 10 | R1 | duvar |
| candle | Mum | 6 | R1 | yüzey |
| rug | Halı | 12 | R1 | 2×2 yürünebilir |
| shelf_ornament | Raf süsü | 8 | R1 | duvar |
| lamp | Lamba | 14 | R1 | 1×1 |
| hearth | Şömine | 48 | R2 | 2×1 |
| bookcase | Kitaplık | 28 | R2 | 2×1 |
| clock | Duvar saati | 18 | R2 | duvar |
| vase | Çiçek vazosu | 15 | R1 | yüzey |
| curtain | Perde | 16 | R1 | duvar |
| woven_basket | Hasır sepet | 12 | R1 | 1×1 |
| barrel | Ahşap fıçı | 18 | R2 | 1×1 |
| menu_board | Dekor menü panosu | 20 | R2 | duvar |
| lantern | Fener | 24 | R3 | 1×1 |
| oar | Kürek süsü | 22 | R3 | duvar |
| shell | Deniz kabuğu kavanozu | 16 | R3 | yüzey |
| ship_model | Tekne maketi | 32 | R3 | yüzey |
| spring_wreath | Bahar çelengi | 22 | R1 | duvar |
| summer_fan | Yaz yelpazesi | 24 | R1 | duvar |
| harvest_bundle | Hasat demeti | 24 | R2 | 1×1 |
| winter_garland | Kış süsü | 22 | R2 | duvar |
| wind_chime | Rüzgâr çanı | 25 | R3 | duvar |
| golden_lantern | Altın Fener kupası | ödül, 0 | R5 final | yüzey |

Duvar/yüzey mount seçenekleri belirgin; mevsim etiketleri spring_wreath/plant, summer_fan/vase, harvest_bundle/woven_basket, winter_garland/candle; kopyalar bonus vermez. Belirtilen craft olanlar satın alınabilir veya atölyede tek girdi odun ile üretilir; atölye 1 aktif job, tamamlandığında mobilya deposuna. Alış posta ertesi güne, craft tamamlanınca hemen depoya. Düzenleme yalnız restoran kapalı ve müşteri/personel işi yokken; mobilya seç, snap, görünür footprint/anchor, rotate 90° destekleniyorsa, ghost, yerleştir, taşı, depoya kaldır, geri al (son işlem). Düzenleme önizlemesinde clock pause. `ConfirmPlacement` grid, çakışma, mount, kapasite, bütün portal/bar/ocak/kiler/yatak/masa yaklaşım noktası ve girişten her erişilebilir koltuğa BFS/A* connectivity doğrular; en az bir açık koridor. Mevcut bar/istasyon doluysa kaldırma olmaz. R seviyesi/konstrüksiyon kapasite sınırını aşan sandalyeler dekor kabul edilir, bağlam etiketi servis dışı; oyuncu seçebilir. Bina front/çatı fiziksel yükseltme ve görünür veranda, sadece UI kapasite sayısı artışı değil.

## 12. Mevsim, hava, olay, festival

1 oyun yılı 56 gün: 14 ilkbahar, 14 yaz, 14 sonbahar, 14 kış. Day1 spring1; gün kimliğinden türetilir, 57 spring1/year2. Gerçek dünya takvimi veya bekleme yok. Gün başında bağımsız seeded weather; kullanıcıya önceden görünür yarın tahmini (ertesi gün aynı seed). Hava 5 durum (sunny, cloudy, rain, fog, snow); kış snow mümkün, diğer mevsimlerde yok. Temel ağırlık: spring 45/25/25/5/0, summer 65/20/10/5/0, autumn 35/25/30/10/0, winter 30/20/5/10/35. Yağmur bahçe sulanmış, balık ağırlığı; kar görsel zemin/nefes, sıcak yemek tercihleri; sis görüş/oyun zorluğu bozmaz. Sabah serin, gündüz parlak, gün batımı amber, gece sıcak lamba/firelight; müşteri ve UI her saatte okunur.
- Daily road chart: üç profil ve iki tarif etiketi önerisi, kesin sayıyı garanti etmez. O günün olay/etkinlik etiketi, tavsiye edilen stok/“istersen bugün kapalı kalabilirsin”.
- Günlük olay: R1 sonrası festival olmayan günlerde %35 (seed day), max 1, tekrar 3 gün yok, 16 aday içinden bölge/itibar şartı uygun. Oyuncu görür, ister yapar, hiçbirini yapmazsa ceza yok. Talep değişimi ±20% limit, her olay için ölçülebilir görev ve bir kez ödül. Malzeme/para ödülü claim idyle; olay süresi gün sonu, başarısızlık sıfır ceza.

| Olay | Etki / başarı koşulu | Ödül |
|---|---|---:|
| potato_cart | 2 ek patates teslim; 3 sebze yemeği sat | 12 G |
| rainy_wayfarers | sıcak yemek ağırlığı; 4 sıcak yemek sat | 16 G |
| early_mail | kurye profili ağırlığı; 2 kurye servis | 12 G |
| caravan_day | merchant/traveler ağırlığı; 6 müşteri | 22 G |
| garden_walk | fresh ağırlığı; 3 taze yemek | 15 G |
| wood_gift | 3 ücretsiz odun teslim; 2 odunlu tarif partisi | 12 G |
| artisan_lunch | artisan ağırlığı; 3 ana yemek | 15 G |
| sweet_tooth | tatlı ek sipariş +%15 puan, cap 50%; 3 tatlı | 18 G |
| tea_break | içecek ek sipariş +%15 puan cap 50%; 3 içecek | 18 G |
| forest_basket | R2, 2 berry + 1 mushroom; 2 mantarlı veya meyveli tarif sat | 20 G |
| travelers_note | gün önerisi iki kat ağırlık; 3 önerilen porsiyon | 16 G |
| lantern_evening | akşam warm, 3 akşam servisi | 20 G |
| fishing_story | R3, fisher ağırlığı; 3 balık yemeği sat (satın al olabilir) | 22 G |
| coastal_market | R3, 1 sardine armağan; 3 kıyı tarifi porsiyonu | 20 G |
| craft_fair | 1 dekor yerleştir veya 6 müşteri; R1 | 16 G |
| cozy_table | ambiyans≥35 iken 4 müşteri | 20 G |

sweet_tooth/tea_break R2; diğerleri temel uygun tarif/rol varsa. wood_gift/forest_basket gibi ücretsiz girdiler gün başında deliveryId ile bir kez; ödül tamamlanmayabilir. Olay eventId = yıl-gün + aday ID. Yarınki hava/gün tablosu reload ile değişmez.

**8 tekrar eden festival:** Mevsimin 7. ve 14. günü; R1+ otomatik tabela/afiş, düşük basamakta yapılabilir hedef; asla ayrı gerçek tarih FOMO yok. Festival koşullu panelde hazırlan, servis sırasında özel görsel/konuk havuzu, gün bitiminde benzersiz cup/sticker ilk tamamlama, 40–90 G; sonraki yıllarda G en çok bir kez festival occurrence. 5 gün üst üste görev yapma zorunlu değil. Satın alınabilir malzemelerle tamamlanır, hiçbir tarif festival arkasında kilitli değil. 
| Mevsim/gün | Ad | Gerçek koşul | G |
|---|---|---|---:|
| İlkbahar 7 | Bahar Sofrası | 6 müşteri + 2 farklı meal | 40 |
| İlkbahar 14 | Çiçekli Yol | 8 müşteri + 2 fresh porsiyon | 50 |
| Yaz 7 | Serin Esinti | 8 müşteri; R2+ 3 içecek **veya** 2 çeşit taze yemek | 50 |
| Yaz 14 | Yolcu Şenliği | 10 müşteri + 3 farklı meal | 60 |
| Sonbahar 7 | Hasat Masası | 8 müşteri + 4 sebze temalı porsiyon | 55 |
| Sonbahar 14 | Uzun Sofra | 12 müşteri + 3 farklı meal | 70 |
| Kış 7 | Sıcak Ocak | 8 müşteri + 4 warm porsiyon | 60 |
| Kış 14 | Fenerler Gecesi | 12 müşteri + 6 warm porsiyon | 90 |

R0'da festival gözle görünür mevsim aksesuarı olabilir ama hedef aktif değil. Düşük kapasitede 12 müşteri mümkün ancak zor; başarısızlık cezası yok. Mevsim dekoru yerleştirmek isteğe bağlı. Festival süresi 1 tam oyun günü veya kapanış sonrası servis bitişine dek. Kış 14 gün sonunda final “Altın Fener” ile çakışırsa önce günlük festival, sonra ana final. 

## 13. Müdavimler ve görevler

İsimli 10 müdavim: bağımsız portre, dünya sprite'ı, favori genel tag (stok yoksa farklı meal kabul eder), kısa 3 bölümlü hikâye. Ziyaret: ilk açılış şartı sağlandıktan sonra en geç sonraki 3 aktif açık günde en az 1 müdavim adayı; sırayı round-robin ve öncelik ile seç; en çok 2 isimli müşteri/gün. Her başarıyla ödenen ziyaret ilişki +1, favori servis +1 (cap 2/visit). Story 1, 3, 6 ilişki puanı; her bölüm doğal servis bitişi/kapalıyken diyalog kutusunda, 2–5 özgün cümle ve tercih (iki seçenek, kozmetik farklılık; ilerlemeyi kilitlemez). Tetikler ayrı seen/claimed flag. Üçüncü bölüm bir kez ödül dekor koleksiyon kartı/25 G; tüm müdavimler satın alma-only ile tamamlanabilir.
| ID/isim | Açılım | Favori | Bölüm 1 → 2 → 3 anlatı çekirdeği |
|---|---|---|---|
| ada / Ada Fenerci | R0 | warm | Yol kenarı ışığını fark eder → eski bir fener öyküsü → teşekkür mektubu |
| cem / Cem Kurye | R0 | soup | Acele mektup güzergâhı → ilk düzenli molası → restoranı rota defterine yazar |
| miray / Miray Bahçıvan | R1 | vegetable | Tohum anısı → kendi bahçesinden söz → sofrayı renklendiren küçük hediye |
| boran / Boran Marangoz | R1 | hearty | İlk masa → eski ustanın öğüdü → güçlü bir işletme simgesi çizer |
| iris / Iris Gezgin | R1 | fresh | Çantasındaki harita → kayıp olmayan, değişen rotası → eve dönüş hikâyesi |
| nuri / Nuri Oduncu | R2 | stew | Orman patikası → yağmur barınağı → sıcak öğle molası geleneği |
| sela / Sela Kitapçı | R2 | tea veya light meal | Defterde tarif notu → çocukluk yemeği → tarif defterine önsöz |
| rami / Rami Balıkçı | R3 | fish | İskelede ilk gün → eski kayığının onarımı → kıyı sofrası müdavimi |
| deniz / Deniz Denizci | R3 | fish veya hearty | Uzun yolculuk → uzak memleketi anımsama → fener kartpostalı |
| vera / Vera Gezgin Sanatçı | R4 | dessert veya meal | Pencere manzarasını çizer → misafirlerin portreleri → restoran hatıra albümü |

Açılış ve ilişki UI'da progress; müdavim favorisine uygun yemek satışı story'yi hızlandırır ama zorunlu değildir. Görevler tekrar öldürme/fetch spam değil. Oyuncu pano panelinde üç aktif görev seçebilir, başka panelde tamamlanma koşulu/ödül okunur. İlerleme acceptedAt sonrasındaki olaylara bakar; açık kaldığı süre 7 aktif oyun günü; vazgeçme/bitmeme cezasız, tekrar seçilebilir sonraki rotasyonda; story/ana hedef farklıdır. R1 sonrası her sabah 3 uygun öneri rotating; tamamlanan tip yeniden gelebilir, occurrenceId tek claim. 24 görev:
| ID | R | Kriter | G |
|---|---|---|---:|
| serve4 | R1 | 4 ücretli müşteri | 14 |
| serve8 | R1 | 8 müşteri | 24 |
| serve12 | R2 | 12 müşteri | 36 |
| soup6 | R1 | 6 soup/stew porsiyon | 20 |
| veggie6 | R1 | 6 vegetable porsiyon | 20 |
| hearty6 | R1 | 6 hearty porsiyon | 26 |
| variety4 | R1 | 4 ayrı meal | 28 |
| early_orders | R1 | 3 posta siparişi teslim al (farklı gün) | 18 |
| home_cook | R1 | 4 parti üret | 18 |
| wood16 | R1 | 16 odun topla veya satın al | 16 |
| new_decor | R1 | 1 yeni dekor satın al/yerleştir | 16 |
| efficient | R1 | 5 hızlı servis | 22 |
| locals | R1 | 3 isimli müdavim hesabı | 25 |
| harvest6 | R1 | 6 ürün hasat veya 6 sebze satın al | 18 |
| oven3 | R2 | 3 oven partisi | 22 |
| sweet4 | R2 | 4 tatlı servis | 24 |
| drinks4 | R2 | 4 içecek servis | 22 |
| cozy35 | R2 | ambiyans≥35 iken 5 servis | 26 |
| forest_meal | R2 | 3 mantarlı/meyveli porsiyon | 24 |
| fish6 | R3 | 6 balıklı porsiyon | 32 |
| coastal3 | R3 | 3 farklı kıyı tarifi sat | 32 |
| big_table | R3 | 2 farklı masada toplam 8 servis | 28 |
| full_day | R4 | bir günde 16 müşteri | 40 |
| warm_night | R4 | 18:00 sonrası 6 sıcak porsiyon | 34 |

Oven/drinks gibi uygun istasyon yerleştirilmeden önerilmez; zaten yerleştirilmiş dekor görevi için yeni farklı tip yerleşimi ölçülür. Görev ödülleri, stok ve günlük rapor ledger'a tek işlem yazılır. Ekonomiyi kıran bedelsiz al-sat yok. 

## 14. Koleksiyon, başarı, uzun ömür

**Koleksiyon defteri:** 48 tarif (bilinen/pişirilen/servis edilen), 15 ürün (ekildi/hasat; satın alındı ayrı), 8 balık (yakalandı/pişirildi), 36 mobilya (elde edildi/yerleştirildi), 10 müdavim ×3 story, 8 festival hatırası, 36 başarı. Görseller otomatik Asset Registry'den; kilitli kart şartını, boş kart keşif ipucu gösterir. İlerleme sadece gerçek event/transaction.

**36 başarı (6×6 eşik):**
- C1..6 servis: 1/12/70/140/260/420 ödenmiş müşteri.
- K1..6 mutfak: 1/6/12/24/36/48 farklı tarif pişir.
- M1..6 mekân: 1 yeni dekor; 6 farklı dekor; 8/12/16/24 erişilebilir koltuk (her eşik bir kez).
- F1..6 doğa: ilk sulama; ilk hasat; 5 farklı ürün hasat; 15 farklı ürün hasat; ilk balık yakala; 8 farklı balık yakala.
- S1..6 sosyal: bir story bölümü; bir zincir bitir; 3/6/10 zincir bitir; 8 farklı festival tamamla.
- E1..6 işletme: ilk posta teslimi; 5 ayrı teslimat; 1 personel vardiyası; 10 günlük rapor; 10 farklı pano görev tipi; ana hedef final.
Koleksiyon başarıları opsiyonel, final şartı yalnız §9. Ödüller görsel badge; satın alma-only koşu doğa/personel başarısı eksik tamamlayabilir fakat ana hikâye tamamlanabilir. İleriye dönük içerikler data registries'e yeni ID olarak eklenebilir; eski kayıt korunur. Etkinlik/regional recipe yeni paketleri save schema bozmadan açılabilir.

## 15. Görsel sanat yönü — özgün “Amber Road Pixelcraft”

**Amaç:** Gerçek, tutarlı, sıcak, gölgeli zengin pixel art; yalnız dikdörtgen placeholder veya CSS arayüzlü spreadsheet değil. 2D orthographic 3⁄4, 16 px tile, 32×40 karakter; sabit ışık sol üst, pixel-perfect. Dünya küçük ama ayrıntılı; taş yolun kenarı, ahşap lifleri, kırık renkli tuğla, çevresel otlar, raflarda şişe ve kavanoz, gölgeler. Her alan kendi palet/varyantı ve işlevli objesi; dekor silüetleri mobilde 2 saniyede tanınır.
- Palet ana: koyu kontur #292C32, kestane #77503A, sıcak ahşap #B78150, amber #E5AB55, krem #F4DFB4, yosun #69815A, su #537F94, gece #273549, erik #806477. Gölgeyi loşlaştır, tam siyah kontur yerine sıcak/koyu yakın ton; her malzemede 3–5 tonalite ve kontrollü dithering. Mevsim paletleri spring adaçayı/çiçek, summer canlı saman, autumn bakır, winter mavi-gri/saman. Yağmurda ıslak yüzey, kar birikimi; seed sabit.
- Perspektif/ölçek: kapı 2 grid genişliği; tabure 1 grid; ocak ≥2×2 footprint; beden/eller ve tepsi soketi doğru 4 yönde, ayak pivotu altta. NPC'ler mobilya arkasında y-sort; kapı/çatı maske; zeminde hafif contact shadow; sprite sheet frame hizası sabit. Ağaç taçları gövdeyi örtebilir, gölge ayrı.
- **Procedural üretim zorunlu:** Opus JavaScript Canvas offscreen generator'ları ile pixel path/pixel cluster, mask, gölge, seed noise ve atlas üretir. Vektör/generatif şekiller pixel grid'e rasterlanır; final görüntü dış paket, CDN, internet, AI image API, lisanslı üçüncü taraf atlas veya emoji ile çizilmez. Elle tasarlanmış şablonlar + kontrollü çeşitlendirme: random gürültü tek başına sanat değildir. Asset üretim tek kez yükleme/ilk kullanımla cache; `Math.random()` render loop yasak. Orijinal marka logosu, title key art, yemek ikonları, UI ikonları, dekor, portre, bölge haritaları ve uygulama ikonu procedurally üretilir. Logo: tahta tabela, buhar kıvrımı ve küçük fener (başka logo benzeri değil).
- Asset ID data ID ile eşleşir; asset atlas registry `id, category,w,h,pivot,frames,animationRates,palette,seed,footprint,solidMask,interactAnchors`. Sprite ile collision ayrı ama tutarlı. Aynı ID iki nesneye kopya sprite değil; dekor, yemek ve balık ayırt edilir. UI ikonları 24/32/48 px hücre; yüksek kontrast etiket. Çok fazla aynı kare yiyecek ikonu değil: tabak şekli, garnitür, çorba rengi, balık deseni, coupe/kupa.
- Dünya tile set: 4 mevsim × (çimen 8 varyant, kir 4, yol edge/corner/cross, taş, ahşap zemin/plank, duvar, çit, su kıyı ortası/edge/corner animasyon), tarla kuru/ıslak, kar ve çiçek varyantı; autotile komşuluk maskesi. 6 alan gerçek özgün layout; iç mekânda duvar vs zemin belirgin.
- Dünya prop'ları: restoran dışı 5 ayrı genişleme görünümü, giriş/ tabela açık-kapalı, posta, teslimat, ağaç/kütük/dal, 15 mahsul ×4+ stage, ocak idle/cook/complete, prep, fırın, ızgara, içecek, raf, kiler, 36 katalog, balık su halkası, iskele, palmiye/çam, köprü, taş, çalı ve en az 20 çevre prop tipi.
- Karakter: player 4 yön × idle/walk (4 frame) × kullanım katmanı (taşı tabak/kap, chop, sula, ek/hasat, olta, etkileşim/hesap). 12 profil × 4 yön walk/idle + sit/eat, 10 ayrı müdavim sprite ve 64×64 portre; 4 çalışan rolü ve araç katmanı. Oturma uygun y-pivot, tabak masanın üstünde, yeme sonunda boş kap. Animasyon 6–10 fps, karakter yürümesi 8 fps; mütevazı squash/stretches, UI geçiş 140–220 ms ve reduced motion.
- Efekt: ocak kıvılcım/alev, fırın sıcaklık, buhar, kaynama, su halka, yağmur ve kar, yaprak, ışık tozu, yumuşak lamba aura, başarı küçük ışıma; düşük profilde sayılar azaltılır ve bloom yok. Tehlikeli yanıp sönme yok. Efekt yalnız state ile (bitmiş ocak görsel durum).
- **Asset Viewer**: kategori filtreleri, tüm registry ID, isim/TR-EN, gerçek boyut, zoom nearest, animasyon play/pause, mevsim/ışık/karakter kombinasyonu, collision/anchors overlay, arama, eksik/duplicate raporu ve tek tek PNG veya contact sheet export (Canvas toBlob). Envanter/recipe/furniture kayıtlarıyla coverage test %100. Atlas canlı oyundaki generator'ın aynısı olmalı. Oyunun title scene'ı render edilen gerçek dünya + logo; bunların birleşiminden 1024×1024 ikon (okunur, dış varlık yok) ve 1280×720 key art export.

### 15.1. Ses tasarımı — kodla özgün üretim
WebAudio ile kısa özgün ses efektleri (gated envelope, filtre, seed noise): ayak (zemine göre), kapı, click, tabak, para, su, hasat, balta, pişirme tamam, hafif fokurdama, odun çıtırtısı, hava/yağmur, kıyı dalgası, görev/festival, UI hata. Çalma ilk kullanıcı hareketinden sonra AudioContext açılır; görünmezken suspend, duraklamada ambiyans ayara göre kısık, geri dönüşte tek resume. Master, FX, ambiyans ve isteğe bağlı müzik ayrı 0–100; mute. Telifli müzik/ses melodisi, hook, sample veya başka oyuna ait efekt kullanılmaz. Kullanıcının Opus + prosedürel workflow'u doğrultusunda tamamen özgün kısa ambient müzik üretilebiliyorsa özgün armoni/doku, sakin ve döngü izi gizlenmiş, sabah/akşam 2 varyant; yoksa başarılı özgün ambiyans + SFX ve muted music kapalı tercih edilir; bulunmayan ses müzik diye sunulmaz. Asset paketi bağımlılığı yok.
 
## 16. UX ekranları ve bilgi hiyerarşisi

Üst bar ince ahşap/keten çerçeve: gün, mevsim, saat (22:00 kapanış vurgusu), hava ikonu, G, R progress ve pause; gerekçesiz badge/filler yok. Alt sol joystick (yalnız touch), alt sağ büyük Eylem; hızlı akses tepsi/çanta (gerekirse gizlenebilir), sağ kenar kompakt sipariş listesi max 3 + “n tane daha”; dünya viewport'unun çoğu görünür, mobilde HUD kamerayı kapatmaz.
| Ekran | Gerçek içerik / eylem |
|---|---|
| Ana menü | animasyonlu restoran key art, Yeni, Devam (geçerli slot yoksa disabled), Kayıtlar, Ayarlar |
| Slotlar | 3 slot önizleme: gün, mevsim, G, R, son save; seç/yeniden adlandır, export/import, silme onayı, yedek geri yükle |
| Çanta/kiler | ızgaralı item slotları, miktar, araçlar, dokun transfer/tümü; doluluk, net “yer yok”; kategori |
| Posta | sekme, ürün/ikon/fiyat/giriş alanı, toplam, teslimat tarihi, kalıcı teslimat durumu; sipariş onayı |
| İstasyon | tarif seçimi, eksik girdiler ve odun haznesi, işlem süresi, progress, çıktı al; parti büyüklüğü |
| Bar ve servis | gerçek menü toplam/rezervasyon/serbest, açık/kapalı, seçili sipariş, tepsi iade, müşteri ID/ikon, günlük öneri |
| Oturtma | dünya üzeri seat anchor vurgusu, Erişilebilir/Kullanımda, iptal |
| Mobilya | katalog/depo, yerleştirme ghost/rotate/undo, rota bağlantı uyarısı; ambiyans değeri |
| Yükseltmeler | fiziksel önce/sonra küçük resim, G ve şart, tek onay, sonraki gün tarihi |
| Pano ve yol çizelgesi | hava/etkinlik/profil beklentisi, opsiyonel görev kabul/ödül, aktif görevler |
| Personel | 4 çalışan kartı, vardiya ücret ve durum, görev önceliği, şef tarif stoğu hedefi, kapat |
| Tarif & Koleksiyon | 48 recipe, filtre, unlock/stock; doğa/insan/mobilya/festival/başarı ve keşif sayıları |
| Harita | 6 bölgenin özgün minyatürü, işlevli yön, unlock, hızlı geçiş (kapalı) |
| Gün özeti & hedef | gün başı/sonu cash, ledger, müşteri/kalem, tip, 7 gün grafik, chapter claim, sonraki gün |
| Hikâye | portrait, okunur kısa diyalog, iki özgün seçim, geçmiş defter |
| Final | restoranın gerçek görünümü/Altın Fener, istatistik, teşekkür/kredi, sandbox devam |
| Ayarlar & pause | TR/EN, ses, hız modu, joystick tipi, click-to-move, UI scale, reduced motion, kalite, save/quit |

Her menü açılır kapanır, aynı anda bir modal; Esc/back/touch X; önceki state korunur. Metin yerelleştirmeleri uzadığında scroll/wrap; 44 CSS px minimum dokunma target (alan yetersizse düzeni değiştirme), safe-area ve landscape rotate kolaylığı. Portre cihazda okunur “yatay çevir” ekranı, ayarlar/menüye geri; pause. Renk tek kanal değil, icon+text. DOM/CSS semantik kontroller, keyboard focus, contrast, screenreader mümkün olduğunca; pixel world text UI ayrı, anti-alias yazı okunur. En küçük metin 12 CSS px, ana bilgi 14–18 (viewport 1280×720'de ölçekli). TR özel karakterler, EN uzun etiketler; dil anahtarından dinamik üretim. Hiçbir placeholder, emoji, İngilizce fallback veya debug id kullanıcıya görünmez; hata mesajı ve erişilebilir açıklama.

## 17. Teknoloji, mimari, kayıt ve performans

**Statik HTML5:** İçerik, JS ve prosedürel varlıklar tamamen yerel. Vanilla modern JS + Canvas 2D ayrık katman, HTML/CSS UI; TypeScript gerekmez. ESM kaynakta mümkün, fakat dağıtımda bundler/inline IIFE ile tek HTML file:// açılabilir olmalı; runtime import/fetch/XHR/CDN/WebSocket/harici font/uzaktan varlık yasak. Kaynak paketinde offline web klasörü (index.html + local JS/CSS ve opsiyonel icon manifest), tek HTML alternatif. Node yalnız build/test için, dağıtım çalışmak için Node istemez. Canvas okuma aşaması ekran DPR ≤2; piksel doku nearest. 
- `src/core`: Clock/fixed tick, RNG(seed stream), commands/atomic transaction, state machine, EventBus, diagnostics.
- `src/content`: item/recipe/crop/fish/furniture/customer/staff/story/quest/event/festival/loc dictionaries; stable ids; validate references/unlocks/assets/economy.
- `src/domain`: inventory, kitchen, service, orders, customer, navigation, farming, gathering, fishing, placement, construction, workforce, reputation, quests, season, economy ledger, saves.
- `src/world`: maps, collisions/portals, spatial hash + tile A*, entity renderer; map editing data.
- `src/art`: palette, pixel primitives, sprites/tiles/recipe icons/portrait generators, atlas/cache, effects, viewer, PNG export.
- `src/audio`: ambient/sfx/optional music, mix.
- `src/ui`: input/adapters, screen stack, hud, panel state, locale, accessibility; view model, UI domain mutation only commands.
- `src/platform`: browser storage, bridges, lifecycle, input/safe area, build meta.
- `tests/`, `tools/`, `docs/`, `dist/`.

Fixed simulation 20 Hz (50ms), `requestAnimationFrame` interpolated draw 60 fps target. Accumulator clamp 250 ms, no catch-up on pause/tab hidden; lifecycle reset keys/pointers. NPC AI decisions scheduled ~5–10 Hz with per-frame path budget, static nav cache invalidated on build/layout; no A* every render. A* walkable nodes, deterministic tie breakers, diagonal olmadan veya corner-cut engelli; player/npc proper collisions. Objects pooling; active scene tiles/tints cached chunks, cull viewport, atlas blit; UI update on state event or throttled 5 Hz not DOM rebuild per frame. Art generation staged progress; offscreen fallback ordinary hidden canvas. Max 2 DPR, effect pool ≤150 high/60 low, max 40 customer+staff active, off-map NPC state tick with no rendering. Test targets mid-range mobile 30+ steady fps (60 target), startup offline <5 sec on typical modern device (measure and report hardware), JS heap stable <150 MB when possible, standalone <15 MB goal; no crashes/perf claims unmeasured. 5+ day stress.

**Kayıt (kritik):** 3 bağımsız slot; payload schemaVersion 1 (HTML edition, eski Godot save import yok), buildVersion, contentVersion; `day, tick, rng streams, phase/open, player position/map/held container/tepsi/tools, inventories/lot costs, deliveries IDs incl claimed, jobs remaining+output, bar reservations and iade rights, furniture IDs/grid, expansions, fields/stages/water flags, tree/gather regrow, weather/event daily seed/claims, customers positions/seats/orders/payment/exit, staff shifts/tasks, gold/ledger/paidReceipts, progress/quests/stories/achievement/seen/tutorial, settings`. Save includes queues or rebuild consistently; world path can repath from safe coordinates, no lost orders. Plain JSON integer tick/duration; validate structure + referenced IDs + finite nonnegative quantities/slots. Checksum detects corruption (not cryptographic trust). localStorage two rotating verified records per slot with newest valid revision, metadata pointer update after readback validation; quota/disabled handling retains last verified record and gives explicit export. IndexedDB optional adapter, not required. Entire day boundary as single transaction; delivery, payday, growth, story/festival claims idempotent. Autosave transaction burst debounced max 2s, explicit save/quit, every meaningful milestone/day transition, before visibilitychange best-effort (not guaranteed). Save mid service including exact reservation/receipt/tepsi/remaining seconds; no real-world time accrual. 
- Import/export JSON with checksum/version validation, unknown versions safe reject, migrations explicit. Import preview before replacing slot, backup prior, no silent reset. Fresh slot reset explicit. Corrupt primary fallback backup, clear user notice. Race multi tabs: local lock/lease or read-only alert when revision differs; no last-write silent loss. Import untrusted: size limit 5 MB, whitelist fields/IDs, bounds, reject malformed or duplicate receipt; no eval/HTML injection. File:// storage may be blocked/isolation; fallback in-memory + explicit warning/export, never promise native cloud save. Native bridge future, no production SDK/credentials.
- TR/EN complete dictionary; item/story/quest/notification all `t(key, params)`; tests missing keys, non-ASCII. Date in game not device locale; G no real money.
- Monetizasyon kararı (öneri): premium tek seferlik satın alma modeli; bağımsız HTML test sürümü ücretsiz erişim, tüm içerik açık ve reklam yok. Gerçek mağaza fiyatı seçilmedi. Store purchase/paywall SDK, AdMob vb. bu aşamada yok. Native adapter yalnız safe interface (haptics, suspend, save export), herhangi reklam/billing scaffold'u kullanıcı akışına ekleme; ileride fikir değişirse ayrı değişiklik.

## 18. QA, denge, teslim kriterleri

**Fonksiyonel zorunluluklar:** 
- İlk yeni kayıt ilk 5 dk servis/ödeme, 2. gün tam teslimat; aynı anda birden çok müşteri; tepsi yanlış masa, son porsiyona yarış, iptal/iade full bar, çift tık hesap, chef + player yarış; her birinde stok/para invariants.
- İlk 6 recipe eski tabloyla eşleşir. 48 tarifin tamamı gerçek istasyonda pişer, doğru icon/kalem/satış, pozitif markup; tüm içerik R5 fixture ve normal progression. Kategori/istasyon açılış reachable; satın alınan malzemelerle tüm 48 ve final. 
- Her 36 katalog öğesi satın alınabilir/ödül veya craft, yerleşim/rotate/remove/undo; 5 restaurant görünümü, portal/duvar, kapı bloklaması reddedilir. 24 koltuk gerçek path ve personel ile test. Sandalyeler yığarak kapasite/ambiyans hilesi yok.
- 15 crop × tüm stage, yağmur/sulanmama/gece, 3 gece ağaç, 8 fish, her alan portalı/fast travel ve dönüş, mevsim 56→57, 8 festival ve 16 olay recurrence; 24 pano görev tipinin kabul/ilerleme/claim/expire; 10×3 story ve 36 başarı; gerçek UI.
- Save/load during cooking, carry batch, bar reserved, plate tray, walk/seated, eating, bill ready, already paid, worker assigned, pending delivery, day boundary, festival claim, placement; corrupt primary backup, import invalid, low storage warning. Multi-tab and file:// offline. Reload ile RNG spawn, hava, olay, fish reroll yok.
- Mobil pointer/safe inset/rotasyon, PC keyboard & mouse; pause/background ve 10 sn gerçek bekleme state ilerletmez; UI uzun TR/EN metin, focus/back. Panel no input propagation; browser zoom/size edge. Audio first gesture/mute/tab resume.
- Asset Viewer gerçek oynanış asset registry coverage %100 (her entity/use, tarif, ürün, balık, mobilya, UI), animate all, screenshot 6 alan 4 mevsim (temsil), ilk/son restoran, menü ve 6 önemli UI. No missing/placeholder/duplicate asset ID; no external requests.
- Denge: seeded simulations en az 30/56/100 gün, 20 seed; satın alma-only, gathering/farm, 4 worker, aşırı yavaş/erken kapama, 0 G recovery. R0→R5 tam geçiş; oyuncu olmadan gelir üretme exploit'i yok. Simülasyon botu gerçek command/domain API kullanır, UI testinden ayrı. Rapor cash quantiles/gün, ilerleme günü, servis, stok kaybı, fail, darboğaz, yapılan tuning; gerçek dış oyuncu testi yoksa açıkça “yapılmadı”. 
- Görsel QA: 1280×720, 1920×1080 ve en az 844×390/740×360 CSS yatay; DPR1/2, portre uyarısı; menü/gün1/bar/placement/garden/village/forest/river/harbor/finale screenshot. Her birini gör, kırpılma, çakışma, taşma, bozuk sprite/pivot düzelt. En az Chromium; WebKit/Android/iOS fiziksel test yoksa pending. 
- Kritik/blocker sıfır hedefi. Tahmini olmayan, çalıştırılmış testler PASS/FAIL/SKIP ve kanıt. Test fixture/cheat menü yalnız dev build (üretim HTML'de yok); QA fixture save ayrı, normal oyuncu kayıtları etkilenmez.

**Kabul tanımı:** Oyuncuya `RoadsideRestaurant_Standalone.html` çift tıklanarak (veya yerel statik sunucuda) açılan, internet istemeyen, 6 alanı, 48 tarifi, kalıcı ilerlemeyi, 36 mobilyayı, gerçek sprites/animasyonu ve finali bulunan tam oyun teslim. Kaynak `RoadsideRestaurant_Source.zip`, `RoadsideRestaurant_Web.zip` (native wrapper/web deployment için local static), `RoadsideRestaurant_AssetViewer.html`, `RoadsideRestaurant_Icon.png`, `RoadsideRestaurant_KeyArt.png`, `README_TR.md`, `CHANGELOG.md`, `QA_REPORT.md`, `BALANCE_REPORT.md`, `ASSET_MANIFEST.json`, `CONTENT_COUNTS.md`. Varsa doğrulanmış kısa gameplay MP4 (opsiyonel; dekoratif montaj değil). Gerçek native AAB/IPA/Steam build veya mağaza incelemesi teslimin parçası değil.

## 19. Uygulama kilometre taşları (pilot değil tam ürün)

Her milestone bitiminde kendi unit/integration testleri; çalışır ara build ve `STATUS.md`. Model bağlamı bitiyorsa diske gerçek dosya, net NEXT, boş başarı iddiası yok. Alt sistem sayısını artırmak yerine tüm loop'un ilk gün oynanması öncelik.
- H00: bootstrap, content schema/validation, quick test, build pipeline.
- H01: pixel pipeline, player, inn/homestead, collision/portals/input/HUD, save shell.
- H02: inventory, posta, 6 başlangıç tarif+ocak, kap/bar, tutorial giriş.
- H03: müşteri/seat/order/reserve/tray/bill/closing day, recovery, save exact. Tam günlük loop.
- H04: layout+craft+upgrades, bahçe/orman, village, maps + store.
- H05: kalan istasyon ve 48 tarif, river/harbor/fishing, R1..R5, staff, mevsim.
- H06: 10 müdavim ×3, 24 görev, 16 olay, 8 festival, 36 achievements, 5 ana chapter, finale ve sandbox.
- H07: bütün özgün varlık/animasyon/ses, UI lokalizasyon, viewer, mobil ve performans polish.
- H08: data coverage, seeded balance + e2e, save/transaction stress, ekran görsel QA, paketler/raporlar.

**Son not:** Öncelik gerçek işleyen tam sürüm. İlk GDD'nin sakin, anlaşılır servis ruhunu koru; çok sayıda sistem eşzamanlı zorunlu değil. Geri kalan kapsam, implementasyon kalitesi ve dengeyle değerlendirilecek. Asla ticari başarı veya gerçek cihaz testini varsayma.
