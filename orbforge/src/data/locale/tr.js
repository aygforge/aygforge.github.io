// Turkish. '#' grid: values in fixed data order separated by ' / '. '@' single lines: key text. '@@' pairs: key name | description.
export const TR = `
#el Ateş / Buz / Şimşek / Doğa / Toprak / Su / Işık / Gölge
#elp Kor / Kırağı / Ark / Diken / Kaya / Gelgit / Şafak / Gece
#role Muhafız / Savaşçı / Nişancı / Büyücü / Suikastçı / Destekçi
#u.guard Cüruf Nöbetçisi / Kırağı Kalkanı / Paratoner / Kabuk Muhafızı / Bazalt Siper / Gelgit Siperi / Safir Mihrabı / Gece Siperi
#u.warrior Kor Balta / Don Pençe / Ark Kesici / Diken Kılıcı / Kaya Yaran / Akıntı Kılıcı / Şafak Ustası / Gece Bıçağı
#u.archer Kor Okçu / Buz İğnesi / Volt Mızrak / Tohum Atıcı / Çakıl Sapan / Dalga Okçusu / Işın Avcısı / Sis Okçu
#u.mage Alev Dokuyucu / Kırağı Mühendisi / Fırtına Kâhini / Spor Örücü / Kristal Ustası / Gelgit Bilgesi / Prizma Kâhini / Gölge Örücü
#u.assassin Kömür Hayaleti / Soğuk İz / Kıvılcım İzci / Diken Gölgesi / Kırık Taş / Akış Hayaleti / Parıltı Bıçağı / Alacakaranlık
#u.support Kor Şifacı / Buz Örtüsü / Volt Teknisyeni / Filiz Bekçisi / Runik Tamirci / Su Doktoru / Fener Taşıyıcı / Gece Rahibi
#skn {e} Siperi / {e} Yarması / {e} Atışı / {e} Patlaması / {e} Sıçrayışı / {e} Şifası
#diff Kolay / Normal / Zor / Kâbus / Tufan
#r İletim / Parçalanma / Yaban Ateşi / Derin Don / Güneş Patlaması / Çürüme / Buhar / Tutulma
#st Yanık / Üşüme / Şok / Zehir / Çatlak / Islak / Lanet / Işık İzi / Buhar / Çürüme / Tutulma
#title Çırak / Kalfa / Kürekçi / Döküm Ustası / Rün İşçisi / Usta Dövücü / Aether Mimarı / Son Dövücü
#arch Piyade / Ağır / Menzilli / Koşucu / Büyücü / Destek
#fam Kristal / Enerji / Geometri / Döngü / Dönüşüm / Taktik
#pfam Ekonomi / Enerji / Fizik / Element üretimi / Birleştirme / Sınıf savaşı / Element savaşı / Savunma / Arkana / Hibrit
#doc Dengeli / Zırhlılar önce / Menzilliler önce
#wk Normal / Elit / Boss
#m Kor Kristali / Kırağı Kristali / Kıvılcım Kristali / Çiçek Kristali / Taş Kristali / Gelgit Kristali / Şafak Kristali / Gölge Kristali / Çift Mercek / Nötrleyici / Kapasitör / Rezonatör / Dinamo / Karşı Ağırlık / Ark Bobini / Yoğunlaştırıcı / Batarya / Taşma Kabı / Şarj Bankası / Temperleyici / Sol Kanat / Sağ Kanat / Sektirici / Yastık / Mıknatıs / İtici / Rampa / Silindir / Tek Yön Kapı / Fren / Ayırıcı / İkiz Ayna / Yankı Kapısı / Asansör / Dönüş Yayı / Kuluçka / Röle / Kardeş Bağı / Süzgeç / Kurtarma Merceği / Kor Aşılayıcı / Kırağı Aşılayıcı / Fırtına Aşılayıcı / Çiçek Aşılayıcı / Taş Aşılayıcı / Gelgit Aşılayıcı / Şafak Aşılayıcı / Gölge Aşılayıcı / Prizma Karıştırıcı / Odak Merceği / Hurda Çipi / Döküm Mührü / Gözcü Feneri / Zanaatkâr İşareti / Muhafız Anahtarı / Nişancı Anahtarı / Destek Anahtarı / Yaban Rölesi / Birleşme Feneri / Aşırı Yük
@mt
crystal Çarpınca +{v} {el} yükü ve +2 enerji.
secondEl Kürenin ikinci güçlü elementine +{v} yük.
neutralize En zayıf element yükünü enerjiye çevirir (en çok {v}).
energy Çarpınca +{v} enerji.
resonate Art arda gelen her kristal teması +{v} enerji.
fastE Küre hızlı çarparsa +{v} enerji.
heavyE Ağır küre çarparsa +{v} enerji.
metalE Metal modüle her temasta +{v} enerji.
slowE Küre yavaş geçerse +{v} enerji.
batteryE Dalganın ilk küresi +{v} enerjiyle başlar.
overflowE Kürenin enerjisi {min} üstündeyse +{v} enerji.
bankE Önceki atışın artan enerjisinden en çok {v} enerjiyi sonrakine taşır.
tripleE Küre 3 farklı kristale değince +{v} enerji.
pushL Küreyi sola fırlatır.
pushR Küreyi sağa fırlatır.
bounceUp Küreyi yukarı sektirir.
cushion Küreyi yavaşlatır; portala nişan almak kolaylaşır.
attract Yakındaki küreyi kendine çeker.
repel Yakındaki küreyi iter.
ramp Küreyi panonun ortasına doğru kaydırır.
roller Küreyi gittiği yönde hızlandırır.
gate Yalnız yukarıdan geçilir; alttan gelen küre döner. Geçen küre +{v} enerji.
brake Hızlı küreyi en çok {v} hıza indirir.
split Küreden enerjisinin %{share} kadarını alan bir kardeş çıkarır.
mirror Küreyi iki eşit yarıya böler; ayrı yönlere giderler.
echoUp Küreyi bir kez yukarı geri gönderir.
lift Enerjisi {v} altındaki küreyi yukarı taşır.
spring Küreyi yay gibi yukarı atar.
hatch Biraz sonra küçük bir kardeş küre doğurur.
relayE Bölünmeyle doğan her küreye +{v} enerji.
sibling İki kardeş küre de portala ulaşınca +{v} enerji.
decantE Küre her geri dönüşünde +{v} enerji.
rescueE Takılan küre hedef rolüne yönlendirilir ve +{v} enerji alır.
infuse Kürenin en zayıf element yükünü {el} yüküne çevirir ve +{v} ekler.
prismMix En güçlü iki elemente +{v} yük.
focus Seçili elementine +{v} yük.
salvage İlk iki farklı temasta +{v} Altın.
seal {min} veya daha çok enerjiyle inen küre +{v} Altın verir.
scout Hedef role inen küre +{v} Altın verir.
artisan Elit yendikten sonraki ilk atış +{v} Arkana (bölümde bir).
keyRole {role} portalına inen küre +{v} enerji alır.
wildPush Küreyi en az sahip olduğun role doğru iter.
mergeBeacon Kadronda aynı birlik varsa inen küre +{v} enerji alır.
overload {min} çarpışmadan sonra küre +{v} enerji alır ve iner.
@@orb
ORB01 Normal Küre | Sade ve güvenilir. Her dalgada biri ücretsiz.
ORB02 Ağır Küre | Ağırdır, az seker. Taşları kırar: kırılan taş +5 enerji.
ORB03 Yankı Küresi | Değdiği ilk kristal veya döngü modülünde bir kardeş küre doğurur.
ORB04 Hayalet Küre | İlk iki pimin içinden geçer, kristalleri yine toplar.
ORB05 Manyetik Küre | Yakınındaki metal modüllere çekilir.
ORB06 Ateş Küresi | 8 ateş yüküyle başlar.
ORB07 Prizmatik Küre | İnerken en güçlü iki elementin için +2 enerji alır.
ORB08 Kaos Küresi | Ağır ya da taşkın davranır. Hangisi olduğu atıştan önce yazar.
ORB09 Buz Küresi | 8 buz yüküyle başlar, daha yavaş düşer.
ORB10 Taşkın Küre | İlk üç kristal temasının her biri +2 enerji.
ORB11 Çapa Küresi | Çok az sapar. Yön kanatları onu daha güçlü iter.
ORB12 İkiz Küre | İki küçük kardeş olarak düşer, enerjiyi paylaşırlar.
@@f
F01 Kadim Ocak | Dengeli pano. Kapasitör, Sol Kanat ve Odak Merceği ile başlar.
F02 Magma Ocağı | Ağır küreler +4 enerji alır. Ortada yumuşak bir düşüş yatağı var.
F03 Fırtına Ocağı | Her bölünmede yeni küre +4 enerji alır. Atış rayı dardır.
F04 Hiçlik Ocağı | Geri dönen küre +1 enerji alır. Yol uzun ve dolambaçlıdır.
F05 Yaşam Ocağı | İlk küre +2 doğa yüküyle başlar. Pim çoktur, hız düşüktür.
F06 Kristal Ocağı | Küreler daha az sapar ve daha az seker.
F07 Güneş Ocağı | İlk küre +2 ışık yüküyle başlar. Ortada ters bir kapı var.
F08 Kaos Ocağı | En güçlü iki elemente +1 yük. Açılar düzensiz, isabet zordur.
@@b
garden Unutulmuş Bahçeler | Kökler dişlileri sarmış. Ocağın ilk kıvılcımı burada yandı.
ash Kül Dökümhaneleri | Kazanlar hâlâ kaynıyor, ama başlarında kimse yok.
frost Donmuş Hisar | Son yoldaşların nefesi buzun içinde asılı kalmış.
storm Fırtına Adaları | Kopan köprülerin arasında yalnız yıldırım dolaşıyor.
void Hiçlik Şehri | Burada unutulan her isim, bir maskenin ardında bekliyor.
core Dünyanın Çekirdeği | Aether’in kalbi hâlâ atıyor. Onu yeniden dövme zamanı.
@@mode
campaign Sefer | Üç bölge, otuz dalga, üç boss.
endless Sonsuz | Hiç bitmeyen dalgalar. Rekorunu ne kadar ileri taşıyabilirsin?
daily Günlük Koşu | Bugünün sabit panosu ve kuralları. Gün UTC saatine göre değişir, rekor bu cihazda tutulur.
mastery Ustalık | 30 kısa sınav. Her birinin tek bir hedefi var.
sandbox Deneme Alanı | Sınırsız kaynak, serbest deneme. İlerleme kazandırmaz.
@@s
S01 İlk Nöbet | 5 dalgayı kazan.
S02 Üçü Bir | 3 birleştirme yap ve 6. dalgayı geç.
S03 İki Kök | Aynı anda 2 element bağını etkinleştir.
S04 Sağlam Çit | 5 dalgayı çekirdeğe hiç hasar almadan kazan.
S05 Dört Nöbetçi | Sahada en çok 4 birlikle boss’u yen.
S06 Dört Alev | Sahaya 4 farklı ateş birliği koy.
S07 Ağır El | Ağır Küre’yi 5 kez at.
S08 Kazan Dairesi | Buhar tepkimesini 3 kez tetikle.
S09 İnce İşçilik | Bir modülü 3. kademeye yükselt.
S10 Zamana Karşı | Boss’u 60 saniye içinde yen.
S11 Çift Kırağı | Sahaya 2 farklı buz birliği koy ve 7. dalgayı geç.
S12 Cam Fırtınası | Parçalanma tepkimesini 5 kez tetikle.
S13 Sıcak El | Destekçilerle 3 kez iyileştir.
S14 Kırılmaz | 5. dalgayı en az 80 çekirdek canıyla bitir.
S15 Sade Ordu | 2 yıldızdan yüksek birlik kullanmadan boss’u yen.
S16 Yağmur | Tek atıştan 6 küre indir. Küreler +18 enerjiyle başlar.
S17 İletken | İletim tepkimesini 5 kez tetikle.
S18 Dört Yay | Sahaya 4 nişancı koy.
S19 Çok Yönlü | 3 farklı modül ailesini aynı anda kullan.
S20 İki Kapı | Boss dalgasında en az 2 şeridi sızdırma.
S21 Bumerang | Küreleri 5 kez geri döndür.
S22 Fısıltı | 4 kez lanet uygula.
S23 Kara Güneş | Tutulma tepkimesini 3 kez tetikle.
S24 Boş Kese | 6 dalgayı en çok 100 Altın harcayarak kazan.
S25 Alacakaranlık | Boss’u sahada 3 gölge ve 2 ışık birliğiyle yen.
S26 Dört Zanaat | Aynı anda 4 sınıf bağını etkinleştir.
S27 Beş Renk | Sahada 5 farklı element bulundur.
S28 Dördüncü Yıldız | Birleştirerek 4 yıldızlı bir birlik yap.
S29 Dolu Küre | Tek küreyle 50 enerjiye ulaş. Küreler +18 enerjiyle başlar.
S30 Son Dörtlü | Sahada en çok 4 birlikle son boss’u yen.
@@p
P001 Serbest Ticaret | Normal Küre {v} Altın daha ucuz.
P002 Bakırcı | Her dalga +{v} Altın.
P003 Elit Ücreti | Elit dalgası kazanınca +{v} Altın.
P004 Boss Payı | Boss yenince +{v} Altın.
P005 Kurtarma | Birlik satışları %{v} daha değerli.
P006 Temiz Zafer | Çekirdek hasar almazsa +{v} Altın.
P007 Ölçülü Harcama | Dalgada en çok bir ücretli atış yaparsan +{v} Altın.
P008 Tezgâh Turu | Her dalga bir mağaza yenilemesi ücretsiz.
P009 Birikim | Dalga sonunda 100 Altının varsa +{v} Altın.
P010 Usta Alıcı | Dalganın ilk ücretli küresi {v} Altın daha ucuz.
P011 İlk Kıvılcım | Her küre +{v} enerjiyle başlar.
P012 Hızlı Temas | İlk iki hızlı pim çarpışmasının her biri +{v} enerji.
P013 Yavaş Temas | İlk yavaş pim çarpışması +{v} enerji.
P014 Yüksek Gerilim | Küre 25 enerjiye ulaşınca +{v} enerji.
P015 Üçlü Akort | Küre 3 kristale değince +{v} enerji.
P016 İlk Kapı | Dalganın ilk inen küresi +{v} enerji.
P017 Zayıf Akım | 12 enerjinin altında inen küre +{v} enerji alır.
P018 Erken Ateş | Dalganın ilk atışı +{v} enerjiyle başlar.
P019 Ağır Sanayi | Ağır küreler +{v} enerji alır.
P020 Dönen Akım | Küre her geri dönüşünde +{v} enerji.
P021 Sakin El | Atıştaki sapma %{v} azalır.
P022 Geniş Ray | Atış rayına iki yeni konum eklenir.
P023 Canlı Sekme | Kürenin ilk sekmesi %{v} daha güçlü.
P024 Yağlı Gövde | Ağır küreler havada %{v} daha az yavaşlar.
P025 İnce Perde | Hayalet Küre bir pimin daha içinden geçer.
P026 Güçlü Alan | Mıknatıslar %{v} daha güçlü çeker.
P027 İlk İtki | İlk modül teması küreyi %{v} hızlandırır.
P028 Çabuk Kurtarma | Takılan küre daha erken yönlendirilir.
P029 Genç Kardeş | İlk bölünmede doğan küre +{v} enerji alır.
P030 Kapalı Devre | Her geri dönüş ek +{v} enerji verir.
P031 Ateş Damarı | İlk ateş kristali teması +{v} yük.
P032 Buz Damarı | İlk buz kristali teması +{v} yük.
P033 Şimşek Damarı | İlk şimşek kristali teması +{v} yük.
P034 Doğa Damarı | İlk doğa kristali teması +{v} yük.
P035 Toprak Damarı | İlk toprak kristali teması +{v} yük.
P036 Su Damarı | İlk su kristali teması +{v} yük.
P037 Işık Damarı | İlk ışık kristali teması +{v} yük.
P038 Gölge Damarı | İlk gölge kristali teması +{v} yük.
P039 İkili Rezonans | İki element birbirine yakınsa küre +{v} enerji alır.
P040 Odak | Her küre seçili elementinden {v} yükle başlar.
P041 Ek Kışla | Yedeğe +{v} yer.
P042 Birleşme Primi | Her dalganın ilk birleştirmesi +{v} Altın.
P043 Üçüncü Yıldız | İlk 3 yıldızlı birleştirme +{v} Arkana.
P044 Dördüncü Yıldız | İlk 4 yıldızlı birleştirme +{v} Altın.
P045 Beşinci Yıldız | İlk 5 yıldızlı birleştirme çekirdeği {v} onarır.
P046 Aile Çağrısı | Kadrondaki bir birlikle eşleşen küre +{v} enerji alır.
P047 İlk Pazarlık | Her dalganın ilk satışı +{v} Altın.
P048 Üç Zanaat | Sahada 3 farklı sınıf olunca saha kapasitesi +{v}.
P049 Altı Renk | Sahada 6 farklı element olunca yedeğe +{v} yer.
P050 Kıdemli | 2 yıldızlı birliklerin canı +%{v}.
P051 Kalın Zırh | Muhafızların canı +%{v}.
P052 Hazır Kalkan | Muhafızlar savaşa {v} kalkanla başlar.
P053 Bilenmiş Çelik | Savaşçıların saldırısı +%{v}.
P054 İlk Darbe | Savaşçıların ilk vuruşu +%{v} hasar.
P055 Uzun Menzil | Nişancıların menzili +{v}.
P056 Keskin Göz | Nişancıların kritik şansı +{v} puan.
P057 Hızlı Büyü | Büyücü yetenekleri %{v} daha sık.
P058 Geniş Patlama | Büyücü alanları %{v} daha geniş.
P059 Gölge Adımı | Suikastçılar %{v} daha hızlı saldırır.
P060 Usta Şifacı | Destekçi iyileştirmesi +%{v}.
P061 Kızgın Kor | Yanık hasarı +%{v}.
P062 Sert Ayaz | Üşüme yavaşlatması +{v} puan.
P063 Uzun Zincir | Zincir şimşek +{v} hedefe daha sıçrar.
P064 Derin Zehir | Zehir hasarı +%{v}.
P065 Taş Deri | Toprak birliklerinin zırhı +{v}.
P066 İlk Yağmur | Suyun dalgadaki ilk iyileştirmesi +{v}.
P067 Parlak Kalkan | Işık bariyerleri +%{v}.
P068 Gece Beslenir | Gölge birlikleri verdiği hasarın %{v} kadarını can olarak alır.
P069 Hızlı Tepkime | Tepkimeler %{v} daha sık olur.
P070 İlk Tepkime | Savaşın ilk tepkimesi +%{v} hasar.
P071 Güçlü Çekirdek | Çekirdeğin en yüksek canı +{v}.
P072 Bölüm Onarımı | Yeni bölgede çekirdek {v} fazla onarılır.
P073 Hazır Saf | Ön hat savaşa {v} kalkanla başlar.
P074 Çift Sürgü | Dalgadaki ilk sızıntı %{v} daha az hasar verir.
P075 Son Perde | Çekirdek yarının altındaysa dalgaya {v} kalkanla başlar.
P076 Dev Avcısı | Boss’lardan %{v} daha az hasar.
P077 Elit Bilgisi | Elitin her birliğe ilk vuruşu %{v} daha zayıf.
P078 Temiz Eller | Destekçi her dalgada {v} kez olumsuz etki siler.
P079 Düşen Bayrak | Ön hattan biri düşünce diğerlerine {v} kalkan.
P080 Son Nöbetçi | Ayakta tek birlik kalırsa saldırısı +%{v}.
P081 Elit Damarı | Elit dalgası kazanınca +{v} Arkana.
P082 Boss Damarı | Boss yenince +{v} Arkana.
P083 İlk Sipariş | Her bölgede ilk modül {v} Arkana daha ucuz.
P084 İlk Yükseltme | Her bölgede ilk yükseltme {v} Arkana daha ucuz.
P085 İlk Yuva | Her bölgede ilk yuva {v} Arkana daha ucuz.
P086 İkinci El | Modül satışı {v} puan daha değerli.
P087 Üç Aile | 3 farklı modül ailesiyle dalganın ilk küresi +{v} enerji.
P088 Boş Yuva | Boş yuvan varsa ücretsiz küre +{v} enerji alır.
P089 Usta İşi | 3. kademe modülün ilk teması +{v} enerji.
P090 Taze Takım | Yeni takılan modülün ilk teması +{v} enerji.
P091 Yıldız Işığı | 3 yıldızlı birliğin varsa her dalga çekirdek {v} onarılır.
P092 Dört Sınıf | Sahada 4 farklı sınıfla saldırı +%{v}.
P093 Dört Element | Sahada 4 farklı elementle can +%{v}.
P094 Tekil Ekip | Sahada kopya birlik yoksa hareket +%{v}.
P095 Düzenli Saf | 2 ön ve 2 arka birlikle ön hatta canının %{v} kadarı kalkan.
P096 İlk Av | Koşudaki ilk elit +{v} Altın.
P097 Boss Teması | Boss’un ilk vurduğu birlik {v} kalkan kazanır.
P098 Taşan Bereket | 50 enerjiyle inen küre +{v} Altın verir.
P099 Zayıfı Koru | En az canlı birlik savaşa {v} kalkanla başlar.
P100 Üçlü Tepkime | Bir savaşta 3 farklı tepkime olursa sonraki ilk küre +{v} enerji.
@tw
burn2 Vurduğu düşmanı yakar. 3 yıldızda çift yanık, 4 yıldızda ateş alanı bırakır.
chill Vurduğu düşmanı üşütür. Üç üşüme düşmanı dondurur.
chain Şimşek yakındaki düşmana sıçrar ve şok uygular.
poison Vurduğu düşmanı zehirler. 3 yıldızda çift zehir.
fracture Vurduğu düşmanın zırhını çatlatır.
tide Düşmanı ıslatır, en yaralı dostu biraz iyileştirir.
barrier Işık izi bırakır, en yaralı dosta bariyer verir.
drain Lanetler ve verdiği hasarın bir kısmını can olarak alır.
zeal İyileşen dostun saldırısı 4 saniye artar.
frostveil İyileşen dosta bariyer verir, çevresindeki düşmanları üşütür.
overclock İyileşen dost 4 saniye daha hızlı saldırır.
regrowth İyileştirme 3 saniye daha sürer.
harden İyileşen dostun zırhı 4 saniye artar.
twinheal İkinci bir yaralı dostu da iyileştirir.
halo İyileşen dosta ışık bariyeri verir.
siphon En öndeki düşmandan can çalıp dosta aktarır.
@skd
guard Çevredeki düşmanları üzerine çeker ve kalkan kazanır.
warrior Önündeki iki düşmanı birden keser.
archer Uzaktaki hedefe güçlü bir atış yapar.
mage Hedefin çevresinde patlama yaratır.
assassin Arkadaki büyücü, destek ve menzillilere sıçrar, sonraki 3 vuruştan kaçar.
support En yaralı dostu iyileştirir.
@sk3
guard 3 yıldız: yakındaki dostlara da kalkan verir.
warrior 3 yıldız: üç düşmanı birden keser.
archer 3 yıldız: ok iki düşmanı daha deler.
mage 3 yıldız: patlama bir kez yankılanır.
assassin 3 yıldız: canı az düşmanı öne alır.
support 3 yıldız: dostun olumsuz etkilerini siler.
@sk5
guard 5 yıldız: yakındaki dostlara 3 saniye koruma verir.
warrior 5 yıldız: ileri doğru bir şok dalgası yollar.
archer 5 yıldız: beş hedefe ok yağdırır.
mage 5 yıldız: en kalabalık yere dev bir patlama indirir.
assassin 5 yıldız: üç hızlı darbe indirip geri çekilir.
support 5 yıldız: bütün dostlara bariyer ve can verir.
@esyn
fire.0 Hasar +%10
fire.1 Yanık 1 sn uzar
fire.2 8 sn’de bir küçük patlama
ice.0 Yavaşlatma +5 puan
ice.1 Donma %15 daha çabuk
ice.2 12 sn’de bir geniş yavaşlatma
volt.0 Saldırı hızı +%8
volt.1 Zincir +1 hedef
volt.2 10 sn’de bir fırtına vuruşu
nature.0 İyileştirme +%8
nature.1 Zehir 1 sn uzar
nature.2 15 sn’de bir kök yardımcısı
earth.0 Zırh +5
earth.1 12 başlangıç kalkanı
earth.2 12 sn’de bir yer sarsıntısı
water.0 İyileştirme +%10
water.1 Dalgada 1 temizleme
water.2 12 sn’de bir gelgit şifası
light.0 8 başlangıç kalkanı
light.1 Hasar +%5
light.2 15 sn’de bir 15 kalkan
shadow.0 Can çalma +%5
shadow.1 Lanet +5 puan
shadow.2 12 sn’de bir hayalet patlaması
@rsyn
guard Muhafız canı +%{v}
warrior Savaşçı saldırısı +%{v}
archer Nişancı kritiği +{v} puan
mage Büyücü bekleme süresi −%{v}
assassin İlk hedefe hasar +%{v}
support İyileştirme +%{v}
@rd
conduct Islak + Şok: yakındaki iki düşmana elektrik sıçrar.
shatter Üşüme + Çatlak: büyük ek hasar, buz kırılır.
wildfire Zehir + Yanık: alev iki düşmana yayılır.
deepfreeze Islak + Üşüme: düşman 1 saniye donar.
sunburst Işık İzi + Yanık: çevreye ışık hasarı.
decay Lanet + Zehir: hasar verir, zırhı 3 saniye düşürür.
steam Yanık + Islak: düşman 2 saniye daha sık ıska geçer.
eclipse Işık İzi + Lanet: düşman 2 saniye %10 fazla hasar alır.
@ab
pack Üç piyade bir aradayken hızlanırlar.
taunt Yakın dövüşçüleri kendine çeker.
statusHit Vuruşu {st} bırakır.
sprint Ara ara hızla koşar.
deathZone Ölünce zehirli bir alan bırakır.
doubleShot Her 4. atışta iki ok atar.
snare Her 5. vuruşta birliği yerine bağlar.
frontArmor Önden gelen saldırılara karşı zırhlıdır.
heal Yaralı düşmanları iyileştirir.
heavy Ağır vurur, yavaş kalkar.
rage Vuruldukça saldırısı artar.
resist {el} hasarının yarısını yok sayar.
plated Zırhı kalındır.
zone Birliklerin altına zararlı alan bırakır.
area Saldırısı küçük bir alana vurur.
shieldSelf Düzenli aralıkla kendine kalkan açar.
evade İlk vuruşu savuşturur.
repair Makineleri onarır.
knockback Her 3. vuruşta geri iter.
slowAura Yakınındaki birlikleri yavaşlatır.
slick Üşümeden etkilenmez.
hitShield İlk iki vuruşu tamamen engeller.
cone Önündeki geniş açıya soğuk üfler.
deathBurst Ölünce çevresine parça saçar.
charge İşaretli şeritte hücuma kalkar.
cleanse Düşmanların olumsuz etkilerini siler.
quick Daha hızlı saldırır.
chain Atışı ikinci bir birliğe sıçrar.
tailwind Yakındaki düşmanları hızlandırır.
flank Ön hattı aşıp arkaya saldırır.
strike İşaretlediği yere yıldırım düşürür.
stun Her 4. vuruşta kısa süre sersemletir.
buff Yakındaki düşmanların saldırısını hızlandırır.
aoeHeavy Yavaş ama geniş alana vurur.
mist Uzaktan gelen hasarın bir kısmını emer.
curseAura Yakınındaki birlikleri lanetler.
phase Canı azaldıkça iki kez kısa süre kaybolur.
bigBolt Yavaş uçan ağır bir mermi atar.
lowHpSprint Canı yarıya inince hızlanır.
spawnShield Savaşa kalkanla girer.
prismShot Her atışı başka bir element taşır.
dash Boşta kalınca ileri atılır.
twoStatus Sırayla yanık ve üşüme bırakır.
twoLane İki şeride birden ışın yollar.
slowHit Vuruşu yavaşlatır.
@sa
shield Kendine kalkan açar.
zone Yere zararlı alan bırakır.
charge İşaretli şeritte hücum eder.
summon Yanına iki düşman çağırır.
cone Önüne geniş açıyla püskürtür.
slam İşaretli alana ağır bir darbe indirir.
toggle Zırhını açıp kapatır. Kapalıyken vur.
push Önündekileri geri iter.
aura Yakınındaki birlikleri yavaşlatır.
wall Önüne yıkılabilir bir engel kurar.
chain Birlikler arasında sıçrayan şimşek atar.
snipe En arkadaki birliği işaretleyip vurur.
lane İşaretli şeridi baştan başa vurur.
curse Birkaç birliği birden lanetler.
phase Kısa süre hedef alınamaz.
execute Canı en az birliği işaretleyip vurur.
prism İki elementi sırayla kullanır.
allyShield Yakındaki düşmanlara kalkan verir.
silence Destekçileri kısa süre susturur.
volley Birkaç birliğe birden atış yapar.
pulse Bütün alana yayılan bir dalga salar.
rotate Zırhının elementi değişir. Dayandığı element işe yaramaz.
medics Onu onaran iki makine çağırır.
armordrop Zırhı kısa süre düşer. O anda yüklen.
@bt
B01 İşaretli şeritten kök dalgası gelir. Alan hasarı ve dengeli dizilim iyi iş görür.
B02 Kristal zırhı sık yenilenir. Ara vermeden, düzenli vur.
B03 Ağır darbeleri muhafızla karşıla, uzaktan vur.
B04 Buhar iki şeridi kaplar. Dizilimi geniş tut, destek bulundur.
B05 Buz nefesi ön hattı yavaşlatır. Temizleyen destek ve sağlam muhafız al.
B06 Buz duvarı yolu keser. Menzilli ve alan hasarı duvarı aşar.
B07 Şimşek yan yana duranlara sıçrar. Birlikleri şeritlere yay.
B08 Güçlü rüzgâr ön hattı iter. Muhafız ve şifacı saklı dursun.
B09 Laneti temizle, yaralıları iyileştir. İkinci evrede en zayıfı hedefler.
B10 İki kez kaybolur ve yardım çağırır. Farklı sınıfları birlikte kullan.
B11 Zırhının elementi değişir. Tek elemente güvenme.
B12 Onarım makinelerini düşür, zırhı inince yüklen.
@e
N01 Yosun Akıncısı
N02 Kök Kalkanı
N03 Spor Saçıcı
N04 Diken Koşucusu
N05 Mantarcık
N06 Filiz Okçusu
N07 Sarmaşık Avcısı
N08 Kabuk Böceği
N09 Yaban Çobanı
N10 Kütük Kırıcı
N11 Kül İşçisi
N12 Cüruf Tankı
N13 Kor Sapanı
N14 Çelik Koşucu
N15 Buhar Örümceği
N16 Fırın Gözcüsü
N17 Perçin Muhafızı
N18 Isı Gölgesi
N19 Lehimci
N20 Vinç Kolu
N21 Kar Muhafızı
N22 Kırağı Golemi
N23 Buz İğnecisi
N24 Ayaz Tilkisi
N25 Kristal Kabuk
N26 Don Dokuyucu
N27 Çatlak Heykel
N28 Kızakçı
N29 Kar Feneri
N30 Donmuş Miğfer
N31 Ark Askeri
N32 Paratoner Golem
N33 Volt Atıcı
N34 Yel Akıncısı
N35 Yıldırım Martısı
N36 Bulut Kâhini
N37 Rüzgâr Kabuk
N38 Şimşek Böceği
N39 Statik Tamirci
N40 Fırtına Çanı
N41 Sis Nöbetçisi
N42 Lanet Kulesi
N43 Gölge Okçusu
N44 Gece İzci
N45 Hayalet Kırık
N46 Boşluk Ruhu
N47 Maske Taşıyıcı
N48 Alacakaranlık Hücumu
N49 Ruh Bağlayıcı
N50 Yansıtıcı
N51 Aether Piyon
N52 Çekirdek Kabuk
N53 Prizma Oku
N54 Akış Ulağı
N55 Füzyon Canavarı
N56 Bozulmuş Prizma
N57 Enerji Paraziti
N58 Çekirdek Avcı
N59 Onarım Dronu
N60 Rezonans Bekçisi
EL01 Kök Zırhı
EL02 Zehir Çanağı
EL03 Diken Tazısı
EL04 Koru Rahibi
EL05 Kor Dövücüsü
EL06 Vinç Golem
EL07 Ocak Bekçisi
EL08 Basınç Tankı
EL09 Kırağı General
EL10 Kristal Canavar
EL11 Kış Kâhini
EL12 Ayaz Mızrak
EL13 Manyetik Bekçi
EL14 Ark Fırtına
EL15 Gökyüzü Avcısı
EL16 Yıldırım Çanı
EL17 Maskeli Kont
EL18 Ruh Girdabı
EL19 Boşluk Celladı
EL20 Yitmiş Dövücü
EL21 Prizma Sentineli
EL22 Enerji Devriyesi
EL23 Füzyon Kırıcı
EL24 Aether Paraziti
B01 Köklerin Hükümdarı
B02 Bahçe Prizması
B03 Erimiş Titan
B04 Ocağın Gözü
B05 Buz Ejderi
B06 Kırağı Kraliçesi
B07 Gök Çanı
B08 Yel Değirmeni
B09 Maskeli Dövücü
B10 Boşluk Yutucusu
B11 Aether Çekirdeği
B12 Son Sentineli
@@pact
calm Sakin Yol | Ek kural yok.
rush Acele Yol | +20 Arkana. İlk iki dalgada düşmanlar daha hızlı.
repair Onarım Yolu | Çekirdek +12 can kazanır.
bounty Ödül Yolu | +70 Altın. İlk üç dalgada düşmanların canı %8 fazla.
forge Usta Yolu | +25 Altın ve +8 Arkana.
@why
orb Kürenin kendi enerjisi
level Ocak seviyesi
crystal Kristaller
surge Taşkın Küre
forge Ocak özelliği
stone Kırılan taş
twin İkiz payı
split Bölünme payı
prism Prizma
@err
phase Şu an yapılamaz.
gold Altının yetmiyor.
arkana Arkanan yetmiyor.
orbCap Bu dalganın ücretli atış sınırı doldu.
inbox Önce bekleyen birlikleri yerleştir, birleştir ya da sat.
noFree Bu dalganın ücretsiz küresini attın.
gone Bu artık mümkün değil.
max En üst seviyede.
bag Modül çantan dolu. Birini sat ya da tak.
affUsed Elementi bu dalgada bir kez değiştirdin.
rule Bu sınavın kuralı buna izin vermiyor.
slot Bu yer henüz kapalı.
fieldFull Saha dolu. Bir birliği yedeğe al.
reserveFull Yedek dolu.
limit Bu dalgadaki hakkın bitti.
locked Bu yuva kapalı.
three Birleştirmek için üç aynı birlik seç.
mismatch Üç birlik de aynı isimde ve aynı yıldızda olmalı.
last Son birliğini satamazsın.
noUnits Sahaya en az bir birlik koy.
loc Buraya konamaz.
@line
base Dalga ödülü
even Savunma payı
elite Elit
boss Boss
clean Temiz savunma
@res
clear Bütün düşmanlar yenildi.
core Çekirdek yıkıldı.
boss Boss ayakta kaldı.
timeout Süre doldu, kalanlar çekirdeğe ulaştı.
wipe Sahada birlik kalmadı, kalanlar çekirdeğe ulaştı.
win Otuz dalga geride kaldı.
demo Deneme sürümünün son dalgasını geçtin.
quit Koşuyu bıraktın.
@ach
bestWave {n}. dalgaya ulaş
runsDone {n} sefer tamamla
merges {n} birleştirme yap
maxOrbsCast Tek atıştan {n} küre indir
unitsFound {n} farklı birlik keşfet
orbsTotal Toplam {n} küre indir
bossKinds {n} farklı boss yen
tier3Kinds {n} farklı modülü 3. kademeye çıkar
star2Made 2 yıldızlı birliğe ulaş
star3Made 3 yıldızlı birliğe ulaş
star4Made 4 yıldızlı birliğe ulaş
star5Made 5 yıldızlı birliğe ulaş
star4Kinds {n} farklı birliği 4 yıldıza çıkar
runStar4 Tek koşuda {n} tane 4 yıldızlı birlik yap
runStar5 Tek koşuda {n} tane 5 yıldızlı birlik yap
star5Kinds {n} farklı birliği 5 yıldıza çıkar
win_easy Seferi Kolay’da tamamla
win_normal Seferi Normal’de tamamla
win_hard Seferi Zor’da tamamla
win_nightmare Seferi Kâbus’ta tamamla
win_cataclysm Seferi Tufan’da tamamla
forgeWins {n} farklı ocakla sefer tamamla
forgesOpen {n} ocağın hepsini aç
mastery {n} ustalık sınavını geç
@unl
chain6 Tek kürede 6 kristale değ.
elite2 2 elit yen.
boss1 Bir boss yen.
boss3 3 farklı boss yen.
boss5 5 farklı boss yen.
star3 3 yıldızlı bir birliğe ulaş.
star4 4 yıldızlı bir birliğe ulaş.
units10 10 farklı birlik keşfet.
units20 20 farklı birlik keşfet.
voltSyn Şimşek bağını etkinleştir.
merge10 10 birleştirme yap.
wave3 3. dalgaya ulaş.
wave6 6. dalgaya ulaş.
wave10 10. dalgaya ulaş.
wave15 15. dalgaya ulaş.
wave20 20. dalgaya ulaş.
bossAsh Kül Dökümhaneleri’nde bir boss yen.
orbs6 Tek atıştan 6 küre indir ya da 15 koşu oyna.
returns20 Küreleri 20 kez geri döndür ya da Hiçlik’te bir boss yen.
merge20 20 birleştirme yap ve Bahçeler’de bir boss yen.
bossFrost Donmuş Hisar’da bir boss yen.
syn5run10 5 farklı bağ etkinleştir ve 10 koşu oyna.
forge3win 3 farklı ocakla sefer tamamla.
win1 Bir sefer tamamla.
biomeAsh Bir boss yen ya da 3 koşu oyna.
biomeStorm 2 farklı boss yen ya da 5 koşu oyna.
biomeVoid 21. dalgaya ulaş ya da 8 koşu oyna.
diff Seferi {d} zorluğunda tamamla.
scen Önce {n} sınav geç ya da {w}. dalgaya ulaş.
@ui
tagline Küreleri bırak. Birlikleri birleştir. Çekirdeği koru.
continue Devam Et
newRun Yeni Koşu
collection Koleksiyon
mastery Ustalık
settings Ayarlar
credits Hakkında
help Nasıl Oynanır
back Geri
close Kapat
ok Tamam
cancel Vazgeç
confirm Onayla
next İleri
skip Geç
start Başla
on Açık
off Kapalı
free Ücretsiz
new Yeni
locked Kilitli
maxed En üst
level Seviye {n}
xp {a} / {b} XP
offline Çevrimdışı oynanır
waveN Dalga {n}
waveOf Dalga {n} / {m}
core Çekirdek
gold Altın
arkana Arkana
pause Duraklat
paused Duraklatıldı
resume Sürdür
quitRun Koşuyu Bırak
saveExit Kaydet ve Çık
quitAsk Koşu bitecek ve sonuçların kaydedilecek. Bırakmak istiyor musun?
speed Hız {n}×
speedTip Savaş hızı. Sonucu değiştirmez.
chooseMode Mod seç
difficulty Zorluk
forge Ocak
affinity Element
affinityTip Kristale değmeyen küre bu elementten birlik çağırır. Dalgada bir kez değiştirebilirsin.
strategy Hedef rol
strategyTip Başlangıç birliğini belirler. Panoda bu rolün portalı parlar.
seed Koşu kodu
seedTip Aynı kod aynı dalgaları ve mağazayı verir. Boş bırakırsan rastgele olur.
startRun Seferi Başlat
overwrite Kayıtlı bir koşun var. Yeni koşu başlatırsan o koşu biter.
tutorialRun Eğitimle başla
enemies Düşman: {n}
enemiesTitle Bu dalga
nextWave Sıradaki dalga
flankWarn Arkadan saldıran düşman var
bossIn Boss: {n}
launch Küreyi Bırak
aimHint Rayda sürükle, sonra bırak
oddsTitle Tahmini sonuç
oddsNote Bu nişandan 60 deneme atışı. Gerçek sonuç küçük sapmaya bağlı.
energy Enerji
energyRange Enerji {a}–{b}
orbsLeft Ücretli atış {n}/{m}
noOrbs Atılacak küre kalmadı. Mağazadan alabilirsin.
chaosHeavy Bu küre ağır davranacak
chaosSurge Bu küre taşkın davranacak
castResult Çağrılanlar
castReason Neden bu sonuç?
whyCharge En yüksek yük: {el}
whyTie Eşitlikte seçili element öne geçti
whyAff Kristale değmedi: seçili element
energyTable 18 altı: 1 birlik. 18: 2 birlik. 32: 2★. 50: 2★ ve 2 birlik. 76: 3★ (2. bölgeden sonra).
skipCast Sonuca Geç
battle Savaşı Başlat
battleOn Savaş sürüyor
shop Mağaza
tabOrb Küre
tabUnit Birlik
tabMod Modül
tabUp Yükselt
buy Al
sell Sat
sellFor Sat: {n} Altın
sellForA Sat: {n} Arkana
refresh Yenile
refreshLeft Yenileme {n}/{m}
roleFilter Rol süz (dalgada bir)
allRoles Hepsi
soldOut Alındı
owned Sende {n} tane
upgrade Yükselt
upgradeTo {n}. kademeye yükselt
openSlot Yeni modül yuvası aç
moreField Saha kapasitesi +1
moreReserve Yedek kapasitesi +2
placeMod Yuva seç
bagTitle Çanta
bagEmpty Çanta boş
perOrb Küre başına {n}
perCast Atış başına {n}
perWave Dalga başına {n}
modTier Kademe {n}
field Saha {n}/{m}
reserve Yedek {n}/{m}
inbox Bekleyenler
inboxHint Yedek doldu. Birleştir, sat ya da yer aç.
merge Birleştir
mergeAll Hepsini Birleştir
mergeAsk {n} birlik kullanılacak, {m} yeni birlik oluşacak.
mergeReady Birleşebilir: {n}
mergePick Kalacağı yeri seç
toField Sahaya Koy
toReserve Yedeğe Al
pickSlot Sahada bir yer seç
undo Yerleşimi Geri Al
hp Can
atk Saldırı
rate Hız
armor Zırh
range Menzil
move Yürüyüş
dps Saniyede hasar
skill Yetenek
bonds Bağlar
bondsTip Sahadaki farklı birlikler sayılır, kopyalar sayılmaz.
noBonds Aynı elementten ya da sınıftan iki farklı birlik koy.
doctrine Saldırı önceliği
starN {n} yıldız
perSec sn’de {n}
cooldown {n} sn’de bir
result Koşu bitti
won Dalga kazanıldı
lostWave Dalga geçti, çekirdek hasar aldı
runLost Çekirdek düştü
bossLost Boss durdurulamadı
runWon Sefer tamamlandı
demoWon Deneme bölümü tamamlandı
coreLoss Çekirdek −{n}
coreHeal Çekirdek +{n}
time Süre {n} sn
dealt Verdiği hasar
taken Aldığı hasar
healed İyileştirme
kills Yenilen
uptime Ayakta
reactions Tepkimeler
total Toplam
unitReport Birlik raporu
choosePassive Bir güç seç
choosePassiveTip Koşu sonuna kadar seninle kalır.
stackN {n}/{m}
rel Kadronla uyumlu
chooseChapter Yolunu seç
chapterTip Çekirdek onarılır, yeni bölgeye geçilir.
goEndless Sonsuza Devam Et
finish Ödülleri Al
again Yeni Koşu
sameSeed Aynı Kodla Dene
toMenu Ana Menü
bestUnit En güçlü birlik
bestStar En yüksek yıldız
mergesN Birleştirme {n}
orbsN İnen küre {n}
waveReached Ulaşılan dalga
newRecord Yeni rekor
newUnlock Yeni açılanlar
newAch Yeni başarımlar
newAch1 Yeni başarım
rewards Ödüller
goal Hedef
goalDone Hedef tamam
goalFail Hedef tamamlanmadı
passed Geçildi
units Birlikler
orbs Küreler
modules Modüller
passives Güçler
foes Düşmanlar
forges Ocaklar
achievements Başarımlar
records Rekorlar
profile Profil
unknown Henüz keşfedilmedi
bestWave En iyi dalga
playedRuns Oynanan koşu
wonRuns Tamamlanan sefer
timePlayed Savaşta geçen süre
filterAll Tümü
abilities Özellikler
phase1 1. evre
phase2 2. evre
appears Bölge
usedN {n} kez
today Bugün: {d}
bestToday Bugünkü en iyi: {n}
tries Deneme: {n}
sfx Efekt sesi
music Müzik
mute Sesi kapat
fsOn Tam ekran
fsOff Tam ekrandan çık
fsNo Bu tarayıcı tam ekrana izin vermiyor. Oyun bir web adresinden açıldıysa Ana Ekrana Ekle ile tam ekran oynayabilirsin.
motion Hareketi azalt
motionSys Sistem ayarı
shake Ekran sarsıntısı
flash Vuruş parlaması
dmgNums Hasar sayıları
contrast Yüksek karşıtlık
autoMerge Otomatik birleştir
amOff Kapalı
amReserve Yalnız yedek
amAll Saha dahil
quality Görüntü kalitesi
qAuto Otomatik
qLow Düşük
qMid Orta
qHigh Yüksek
language Dil
controls Tuşlar
pressKey Bir tuşa bas
resetKeys Tuşları Sıfırla
k.cast Küreyi bırak
k.battle Savaşı başlat
k.pause Duraklat
k.left Nişan sola
k.right Nişan sağa
k.s1 Hız 1×
k.s2 Hız 2×
k.s3 Hız 3×
k.shop Mağaza
k.merge Hepsini birleştir
data Kayıt
export Dışa Aktar
import İçe Aktar
exportDone Kayıt dosyası hazır.
saveTextTip Dosya kaydetmek engelliyse bu metni kopyalayıp sakla.
copy Kopyala
copied Kopyalandı.
saveFile Dosyaya Kaydet
pickFile Dosya Seç
loadTextTip Kaydettiğin metni buraya yapıştır ya da dosyayı seç.
importAsk Şu anki ilerlemen dosyadakiyle değişecek. Devam edilsin mi?
importBad Bu dosya okunamadı. İlerlemen değişmedi.
importDone Kayıt yüklendi.
resetAll İlerlemeyi Sıfırla
reset1 Bütün ilerlemen, koleksiyonun ve kayıtlı koşun silinecek.
reset2 Son kez soruyoruz: her şey silinsin mi?
saveOff Bu tarayıcıda kayıt tutulamıyor. Sayfa kapanınca ilerleme silinir.
saveFixed Kayıt bozuktu, son yedek geri yüklendi.
saveLost Kayıt okunamadı. Yeni bir profil açıldı.
fullGame Tam Oyun
demoLabel Deneme Sürümü
demoGate Bu bölüm tam oyunda açılır.
demoEnd İlk on dalgayı bitirdin. Tam oyunda beş yeni bölge, sekiz ocak ve bütün modlar seni bekliyor.
buyFull Tam Oyunu Aç
restore Satın Alımı Geri Yükle
noStore Bu sürümde bağlı bir mağaza yok.
storePending Satın alma onay bekliyor.
storeCancelled Satın alma tamamlanmadı.
storeNothing Geri yüklenecek bir satın alma bulunamadı.
storeError Mağazaya ulaşılamadı. Biraz sonra yeniden dene.
devBuild GELİŞTİRME SÜRÜMÜ
devDemo Deneme sürümü gibi davran
creditsBody Tasarım, kod, çizim ve sesler bu oyun için üretildi. Dışarıdan görsel, yazı tipi, müzik ya da ses kaydı kullanılmadı. Kişisel veri toplanmaz; ilerlemen yalnız bu cihazda durur.
rotate Oynamak için cihazını yatay çevir.
sandbox Deneme Alanı
sbSkip Dalgaya git
sbBoss Boss dalgası
sbBiome Bölge
sbReset Alanı Sıfırla
sbInfo Ölçümler
sbAll Bütün küreler
sbFoe Düşman seç
miss Iska
block Engellendi
phaseUp İKİNCİ EVRE
eliteIn ELİT
bossComing BOSS
readyBoss {b} geliyor
hintMerge Üç aynı birlik hazır
tut1 Rayda sürükleyip nişan al, sonra küreyi bırak. İlk küre bizden.
tut2 Küre hangi portala inerse o sınıf gelir. Değdiği kristaller elementi, topladığı enerji yıldızı belirler.
tut2b Bir küre daha bırak. Üçüncü eşin gelsin.
tut3 Üç aynı birlik, bir yıldız üstüne dönüşür. Birleştir!
tut4 Birliği sahadaki parlayan yerlere sürükle ya da dokunup yer seç. Muhafız önde, menzilliler arkada durur.
tut5 Savaşı başlat. Birlikler kendi savaşır; sen izle ve hızı seç.
tut6 Mağazada küre, birlik ve modül var. Modüller panonu, Altın ise ordunu büyütür.
tut7 Arkana ile bir modülü yükselt ya da yeni yuva aç. Artık ocak senin.
tutSkip Eğitimi Geç
tutReplay Eğitimi Tekrarla
tutDone Eğitim bitti. İyi dövmeler!
help1 Küreyi bırak: portal sınıfı, kristaller elementi, enerji yıldızı belirler.
help2 Aynı isim ve yıldızdaki üç birliği birleştir. En yüksek seviye 5 yıldız.
help3 Aynı elementten ya da sınıftan farklı birlikler bağ kurar.
help4 İki farklı durum aynı düşmanda buluşunca tepkime doğar.
help5 Kırmızı alanlar vurmadan önce görünür. Dizilimini ona göre kur.
help6 Çekirdek canı dalgalar arasında dolmaz. Boss ve yeni bölge onu onarır.
fps Kare {n} ms
power Güç {n}
plusE +{n} enerji
bootErr Oyun başlatılamadı. Sayfayı yenilemeyi dene.
discovered Keşfedilen {n}/{m}
stat.speed Hız
stat.role Sınıf
`;
