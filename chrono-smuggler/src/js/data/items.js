/* Handcrafted Temporal Collection — 6 eras x 40 + 30 global Easter Eggs = 270.
 * Line: code|rarity|baseValue|weight(1-3)|fragility(0-2)|instability(0-2)|movement|shape|materials|EN|TR|loreEN|loreTR */
(function (G) {
  'use strict';
  const CS = G.CS;
  const RAW = {};
  RAW.ww = `
c01|C|12|2|0|0|drift|horseshoe|rust,iron|Rusty Horseshoe|Paslı At Nalı|Still smells faintly of a stubborn mule.|Hâlâ inatçı bir katırın kokusunu taşıyor.
c02|C|10|2|2|0|bob|bottle|amber,parchment|Old Whisky Bottle|Eski Whisky Şişesi|Empty. The label promises "medicinal courage".|Boş. Etiket "tıbbi cesaret" vaat ediyor.
c03|C|7|1|0|0|drift|token|brass,dkwood|Small Bar Chit|Küçük Bar Fişi|Good for one sarsaparilla and one bad decision.|Bir kök birası ve bir kötü karar için geçerli.
c04|C|8|1|0|0|sway|cup|iron|Dented Tin Cup|Ezik Teneke Kupa|Survived three stampedes and one angry cook.|Üç sürü kaçışına ve bir sinirli aşçıya dayandı.
c05|C|9|1|0|1|zig|rope|straw|Frayed Lasso|Yıpranmış Kement|Caught exactly one cow and a lot of cacti.|Tam bir inek ve bolca kaktüs yakaladı.
c06|C|6|1|1|0|drift|card|parchment,red|Saloon Playing Card|Salon İskambil Kartı|A seven of hearts with a suspicious crease.|Şüpheli bir kırışığı olan kupa yedilisi.
c07|C|11|1|0|0|bob|badge|steel|Bent Tin Star|Bükük Teneke Yıldız|Deputised by a very tired sheriff.|Çok yorgun bir şerif tarafından verilmiş.
c08|C|14|1|0|1|sway|pouch|leather,gold|Gold-Dust Pouch|Altın Tozu Kesesi|Mostly sand. Optimistically labelled.|Çoğu kum. İyimser bir etiketle.
c09|C|13|2|2|0|bob|lantern|rust,amber|Cracked Oil Lantern|Çatlak Gaz Feneri|Lit the way to at least two wrong towns.|En az iki yanlış kasabanın yolunu aydınlattı.
c10|C|8|1|1|0|drift|poster|parchment,ink|Wanted Poster|Aranıyor Afişi|WANTED: Nobody in particular. Reward: a nod.|ARANIYOR: Özellikle kimse. Ödül: bir baş selamı.
c11|C|15|2|0|0|drift|boot|leather|Worn Cowboy Boot|Eskimiş Kovboy Çizmesi|The left one. The right one is still walking.|Sol teki. Sağ teki hâlâ yürüyor.
c12|C|6|1|0|0|zig|can|rust,red|Empty Bean Can|Boş Fasulye Konservesi|Campfire cuisine at its most musical.|Kamp ateşi mutfağının en müzikal hâli.
c13|C|16|1|0|0|sway|harmonica|steel,dkwood|Trail Harmonica|Yol Mızıkası|Plays one sad song, beautifully.|Tek bir hüzünlü şarkı çalar, ama güzel.
c14|C|10|2|0|0|drift|spike|iron|Railroad Spike|Demiryolu Çivisi|Hammered in by a crew that sang off-key.|Falso şarkı söyleyen bir ekip çakmış.
c15|C|18|1|0|0|bob|hat|leather,red|Dust-Bitten Hat|Toz Yemiş Şapka|Its brim has seen more sunsets than you.|Kenarı senden çok gün batımı görmüş.
c16|C|7|1|1|0|zig|letter|parchment,ink|Telegram Slip|Telgraf Kâğıdı|"ARRIVING TUESDAY STOP BRING PIE STOP"|"SALI GELİYORUM DUR TURTA GETİR DUR"
c17|C|12|1|2|1|bob|flask|gglass,parchment|Snake-Oil Flask|Yılanyağı Şişesi|Cures everything except gullibility.|Saflık dışında her şeyi iyileştirir.
c18|C|9|1|0|1|zig|dice|bone,ink|Bone Dice|Kemik Zar|Rolls a six whenever nobody is watching.|Kimse bakmadığında hep altı gelir.
c19|C|17|3|0|0|drift|pickaxe|iron,wood|Prospector's Pickaxe|Maden Arayıcı Kazması|Struck gold once. Struck a foot twice.|Bir kez altına, iki kez ayağa vurdu.
c20|C|11|2|0|0|sway|bell|brass|Cattle Bell|Sığır Çanı|Belonged to a cow named Duchess.|Düşes adlı bir ineğe aitti.
u01|U|20|1|0|0|bob|buckle|silver,turq|Silver Belt Buckle|Gümüş Kemer Tokası|Big enough to signal passing trains.|Geçen trenlere sinyal verecek kadar büyük.
u02|U|29|2|0|1|dash|nugget|gold|Gold Nugget|Altın Külçesi|Real gold. Possibly someone's tooth once.|Gerçek altın. Belki bir zamanlar birinin dişiydi.
u03|U|27|1|2|0|orbit|pocketwatch|brass,parchment|Engraved Pocket Watch|Oymalı Cep Saati|Always five minutes late, on principle.|Prensip gereği hep beş dakika geç kalır.
u04|U|22|1|0|0|bob|badge|silver,gold|Marshal's Star|Polis Şefi Yıldızı|Polished nightly by its proud owner.|Gururlu sahibi her gece parlatırdı.
u05|U|17|1|0|1|zig|coin|gold,ink|Gambler's Lucky Coin|Kumarbazın Uğurlu Parası|Two heads. Explains a lot.|İki tarafı da tura. Çok şeyi açıklıyor.
u06|U|24|2|2|0|sway|lantern|brass,amber|Stagecoach Lamp|Posta Arabası Lambası|Guided coaches through bandit country.|Arabaları haydut topraklarından geçirdi.
u07|U|16|1|1|0|drift|map|parchment,red|Railroad Pocket Map|Demiryolu Cep Haritası|The X marks a very good diner.|X işareti çok iyi bir lokantayı gösterir.
u08|U|25|1|0|0|orbit|bracelet|silver,turq|Turquoise Cuff|Turkuaz Bilezik|Handmade, heavy, and wonderfully blue.|El yapımı, ağır ve harika mavi.
u09|U|26|2|0|1|sway|horn|brass|Cavalry Bugle|Süvari Borazanı|Its "charge!" note is slightly flat.|"Hücum!" notası biraz pes.
u10|U|30|2|1|0|drift|spyglass|brass,leather|Marshal's Spyglass|Şerifin Dürbünü|Spotted trouble twelve miles off.|Belayı on iki mil öteden gördü.
r01|R|60|2|0|1|dash|revolver|gold,ivory|Golden Revolver|Altın Tabanca|Too pretty to fire. Never fired.|Ateşlenemeyecek kadar güzel. Hiç ateşlenmedi.
r02|R|41|2|0|0|bob|key|iron,brass|Bank Vault Key|Banka Kasası Anahtarı|The bank is gone. The key remains hopeful.|Banka yok oldu. Anahtar hâlâ umutlu.
r03|R|45|1|2|0|drift|scroll|parchment,gold|Gold Rush Deed|Altına Hücum Tapusu|Grants ownership of "the shiny hill".|"Parlak tepe"nin sahipliğini verir.
r04|R|52|2|0|1|orbit|spur|silver,steel|Silver Spurs|Gümüş Mahmuz|Jingle in perfect harmony.|Kusursuz bir uyumla şıngırdar.
r05|R|36|1|2|1|bob|bottle|purple,gold|Medicine Show Elixir|Gezici Şov İksiri|Glows faintly. Do not drink. Seriously.|Hafifçe parlıyor. İçme. Cidden.
r06|R|39|1|0|0|zig|bandana|red,ink|Train Robber's Bandana|Tren Soyguncusu Bandanası|Its owner robbed trains but returned the tickets.|Sahibi trenleri soydu ama biletleri iade etti.
r07|R|49|2|0|0|sway|pouch|leather,brass|Pony Express Satchel|Atlı Posta Çantası|Still holds one undelivered love letter.|Hâlâ teslim edilmemiş bir aşk mektubu taşıyor.
a01|A|95|2|0|2|dash|spur|crimson,gold|Demon's Spur|Şeytanın Mahmuzu|Leaves glowing hoofprints on any road.|Her yolda parlayan toynak izleri bırakır.
a02|A|125|1|2|2|orbit|pocketwatch|gold,ink|Outlaw's Last Hour|Kanun Kaçağının Son Saati|Stopped at high noon. Forever.|Tam öğle vaktinde durdu. Sonsuza dek.
a03|A|150|1|1|2|zig|card|ivory,ink|Deadman's Ace|Ölü Adamın Ası|Wins any hand, but loses your hat.|Her eli kazandırır ama şapkanı kaybettirir.`;

  RAW.rome = `
c01|C|10|1|2|0|drift|oillamp|clay|Clay Oil Lamp|Kil Kandil|Burned olive oil and midnight poetry.|Zeytinyağı ve gece yarısı şiiri yaktı.
c02|C|8|1|0|0|zig|coin|bronze,ink|Bronze As|Bronz As Sikkesi|Bought one loaf and one rumour.|Bir somun ekmek ve bir dedikodu aldı.
c03|C|9|1|1|0|drift|tablet|wood,amber|Wax Tablet|Balmumu Tablet|Homework: "Conjugate amare. Again."|Ödev: "Amare'yi çekimle. Tekrar."
c04|C|14|3|2|0|sway|amphora|clay,ink|Chipped Amphora|Kenarı Kırık Amfora|Held wine, then fish sauce, then regrets.|Önce şarap, sonra balık sosu, sonra pişmanlık.
c05|C|12|1|0|0|drift|sandal|leather|Legionary Sandal|Lejyoner Sandaleti|Marched 900 miles. Smells like it.|900 mil yürüdü. Kokusundan belli.
c06|C|6|1|0|0|zig|stylus|bronze|Bronze Stylus|Bronz Kalem|Wrote half a love poem, then a grocery list.|Yarım aşk şiiri, sonra alışveriş listesi yazdı.
c07|C|8|1|1|0|bob|token|clay,red|Theatre Token|Tiyatro Jetonu|Front row seat for a very long tragedy.|Çok uzun bir trajedi için ön sıra.
c08|C|11|1|2|0|bob|vial|bglass|Glass Unguent Vial|Cam Merhem Şişesi|Smelled of roses, once, briefly.|Bir zamanlar, kısa bir süre gül kokardı.
c09|C|9|2|0|0|drift|tablet|iron,ink|Lead Curse Tablet|Kurşun Lanet Tableti|"May my neighbour's goat never stop bleating."|"Komşumun keçisi hiç susmasın."
c10|C|7|2|1|0|sway|tile|marble,crimson|Mosaic Tile|Mozaik Taşı|One pixel of a famous floor.|Ünlü bir zeminin tek pikseli.
c11|C|9|1|0|0|zig|ticket|bone,ink|Arena Tessera|Arena Biletçiği|Admits one. No refunds for lions.|Tek kişiliktir. Aslanlar iade edilmez.
c12|C|13|1|0|0|bob|brooch|bronze,green|Bronze Fibula|Bronz Fibula|Pinned togas through many windy speeches.|Rüzgârlı nutuklarda togaları tuttu.
c13|C|12|2|1|0|drift|jar|clay,green|Olive Oil Jar|Zeytinyağı Küpü|Slippery history.|Kaygan bir tarih.
c14|C|8|1|0|1|zig|bone|ivory|Knucklebones|Aşık Kemikleri|Ancient fidget toy for bored senators.|Sıkılan senatörler için antik oyuncak.
c15|C|11|1|0|0|sway|strigil|bronze|Bath Strigil|Hamam Kazıyıcısı|Scraped off oil, sweat and gossip.|Yağı, teri ve dedikoduyu kazıdı.
c16|C|13|2|1|0|bob|goblet|bronze,crimson|Bronze Wine Cup|Bronz Şarap Kupası|Raised for many toasts, few sober ones.|Çok kadeh kaldırdı, azı ayıkken.
c17|C|9|1|1|0|drift|comb|ivory|Bath-House Comb|Hamam Tarağı|Missing three teeth, like its owner.|Sahibi gibi üç dişi eksik.
c18|C|10|2|0|0|drift|seal|clay,ink|Roof Tile Stamp|Kiremit Mührü|Marked tiles for the emperor's leaky roof.|İmparatorun akan çatısının kiremitlerini mühürledi.
c19|C|10|1|0|0|zig|pouch|leather,iron|Hobnail Pouch|Nal Çivisi Kesesi|Spare grip for marching on marble.|Mermerde yürümek için yedek tutunma.
c20|C|15|2|0|0|bob|helmet|iron|Dented Practice Helmet|Ezik Talim Miğferi|Took a hit for a clumsy recruit.|Sakar bir acemi için darbe aldı.
u01|U|19|1|0|0|zig|coin|silver,ink|Silver Denarius|Gümüş Dinar|A day's wage, and a tiny emperor's frown.|Bir günlük ücret ve minik bir imparator kaşı.
u02|U|27|1|0|0|orbit|ring|gold,ruby|Senator's Signet Ring|Senatör Mühür Yüzüğü|Sealed laws and lunch orders alike.|Kanunları da öğle yemeği siparişlerini de mühürledi.
u03|U|23|2|0|0|drift|sword|wood,bronze|Training Gladius|Talim Gladyusu|Wooden. Still hurts.|Tahtadan. Yine de acıtır.
u04|U|20|1|1|0|bob|laurel|bronze|Bronze Laurel Clasp|Bronz Defne Tokası|For people who almost won.|Neredeyse kazananlar için.
u05|U|22|2|2|0|sway|tile|marble,amber|Mosaic Cat Fragment|Mozaik Kedi Parçası|The cat's face survived. Of course it did.|Kedinin yüzü kurtuldu. Elbette.
u06|U|26|3|0|0|drift|shield|crimson,brass|Legion Shield Boss|Lejyon Kalkan Göbeği|Bounced off a thousand arrows.|Bin oku sektirdi.
u07|U|24|1|1|1|zig|mask|white,ink|Comedy Theatre Mask|Komedi Tiyatro Maskesi|Smiles at every joke, even bad ones.|Her şakaya güler, kötüsüne bile.
u08|U|16|1|2|0|bob|oillamp|bronze,amber|Votive Lamp|Adak Kandili|Lit for a lost sandal.|Kaybolmuş bir sandalet için yakıldı.
u09|U|18|1|2|1|orbit|flask|bglass,gold|Perfume Flask|Parfüm Şişesi|Eau de Forum, very fashionable.|Eau de Forum, çok moda.
u10|U|30|1|0|0|sway|medal|gold,green|Charioteer's Medal|Arabacı Madalyası|Won by a horse who refused to retire.|Emekli olmayı reddeden bir at kazandı.
r01|R|64|3|0|1|drift|helmet|bronze,crimson|Centurion Helmet|Yüzbaşı Miğferi|Its plume still salutes.|Tüyü hâlâ selam veriyor.
r02|R|52|3|2|0|sway|bust|marble|Bust of Nobody|Kimsenin Büstü|Nobody knows who this is. Very dignified.|Kim olduğunu kimse bilmiyor. Çok vakur.
r03|R|68|2|0|1|dash|eagle|gold|Aquila Finial|Aquila Sancak Başı|The legion's golden pride.|Lejyonun altın gururu.
r04|R|45|1|2|1|bob|scroll|parchment,purple|Sibyl's Scroll|Kâhin Parşömeni|Predicts rain. Accurately. Every Tuesday.|Yağmuru tahmin eder. İsabetle. Her salı.
r05|R|56|1|0|0|zig|coin|gold,crimson|Gold Aureus|Altın Aureus|So shiny the emperor checked his teeth in it.|O kadar parlak ki imparator dişlerine bakardı.
r06|R|41|3|2|0|sway|amphora|ink,amber|Painted Amphora|Boyalı Amfora|Depicts a hero arguing with a goat.|Bir keçiyle tartışan bir kahramanı tasvir eder.
r07|R|49|2|1|0|orbit|lyre|gold,wood|Lyre of the Muse|İlham Perisinin Lirı|Plays in tune even when you don't.|Sen detone olsan bile akortlu çalar.
a01|A|100|2|1|2|orbit|orb|gold,sapphire|Eye of Jupiter|Jüpiter'in Gözü|Watches the weather. And you.|Havayı izler. Seni de.
a02|A|135|1|1|2|bob|laurel|gold,green|Eternal Laurel|Ebedi Defne|Never wilts, never stops looking smug.|Hiç solmaz, kendini beğenmişlikten de vazgeçmez.
a03|A|165|1|2|2|zig|scroll|parchment,crimson,gold|Caesar's Lost Decree|Sezar'ın Kayıp Fermanı|Its first line: "Effective immediately…"|İlk satırı: "Derhal yürürlüğe girmek üzere…"`;

  RAW.viking = `
c01|C|7|1|0|0|zig|hook|iron|Iron Fish Hook|Demir Olta İğnesi|Caught a cod the size of a canoe. Allegedly.|Kano boyunda bir morina yakalamış. İddiaya göre.
c02|C|9|1|1|0|drift|comb|bone|Bone Comb|Kemik Tarak|Vikings were famously well-groomed.|Vikingler meşhur derecede bakımlıydı.
c03|C|6|1|0|0|sway|spoon|wood|Carved Wooden Spoon|Oyma Tahta Kaşık|Stirred a thousand pots of porridge.|Bin kazan yulaf lapası karıştırdı.
c04|C|8|1|0|0|zig|token|stone,ink|Soapstone Spindle Whorl|Sabuntaşı İğ Ağırşağı|Spun wool through endless winters.|Bitmeyen kışlarda yün eğirdi.
c05|C|10|1|1|0|drift|runestick|wood,red|Rune-Carved Stick|Runlu Çubuk|Says "Olaf owes me a goat."|"Olaf bana bir keçi borçlu" yazıyor.
c06|C|12|1|0|0|bob|glove|fur|Fur Mitten|Kürk Eldiven|Warm, mighty, slightly bitten.|Sıcak, güçlü, biraz ısırılmış.
c07|C|7|1|0|0|zig|tooth|ivory|Antler Toggle|Boynuz Düğme|Held a cloak shut against a blizzard.|Bir tipide pelerini kapalı tuttu.
c08|C|13|3|0|0|drift|cauldron|iron|Small Iron Pot|Küçük Demir Kazan|Seasoned by four generations of stew.|Dört kuşak güveçle demlenmiş.
c09|C|11|1|2|0|orbit|beads|bglass,amber|Glass Trade Beads|Cam Takas Boncukları|Traded for a sheep. Good deal.|Bir koyunla takas edildi. İyi anlaşma.
c10|C|8|2|0|0|drift|bar|stone|Whetstone|Bileği Taşı|Sharpened axes and wit.|Baltaları da zekâyı da biledi.
c11|C|14|1|1|0|bob|pawn|ivory|Ivory Game Piece|Fildişi Oyun Taşı|A warrior who always moves first.|Hep ilk hamleyi yapan bir savaşçı.
c12|C|10|1|0|0|sway|pouch|leather,bronze|Leather Belt Pouch|Deri Kemer Kesesi|Contains crumbs of a legendary flatbread.|Efsanevi bir yassı ekmeğin kırıntıları var.
c13|C|15|2|1|0|bob|horn|bone,bronze|Chipped Drinking Horn|Kenarı Kırık İçki Boynuzu|You cannot set it down. That's the point.|Masaya bırakamazsın. Mesele de bu.
c14|C|9|1|0|1|dash|arrow|iron,wood|Iron Arrowhead|Demir Ok Ucu|Missed a deer and hit a legend.|Geyiği ıskaladı, bir efsaneyi vurdu.
c15|C|16|1|1|0|bob|amulet|amber,bronze|Amber Pendant|Kehribar Kolye|A tiny bug inside is still annoyed.|İçindeki minik böcek hâlâ sinirli.
c16|C|13|1|0|0|drift|hat|fur,leather|Sealskin Cap|Fok Derisi Başlık|Keeps ears warm and opinions hot.|Kulakları sıcak, fikirleri ateşli tutar.
c17|C|12|1|0|0|zig|brooch|bronze,amber|Bronze Cloak Pin|Bronz Pelerin İğnesi|Shaped like a very confident squirrel.|Kendinden çok emin bir sincap şeklinde.
c18|C|6|1|1|0|sway|stylus|bone|Fishbone Needle|Balık Kılçığı İğne|Mended sails and broken hearts.|Yelkenleri ve kırık kalpleri onardı.
c19|C|10|3|0|0|drift|shield|wood,red|Shield Fragment|Kalkan Parçası|The rest of it is at the bottom of a fjord.|Geri kalanı bir fiyordun dibinde.
c20|C|8|2|0|1|zig|fish|stone|Petrified Herring|Taşlaşmış Ringa|Best before: the Bronze Age.|Son tüketim: Tunç Çağı.
u01|U|22|1|0|0|orbit|bracelet|silver|Silver Arm Ring|Gümüş Kol Halkası|Payment, jewellery and bragging rights.|Ödeme, takı ve hava atma hakkı.
u02|U|20|1|0|1|bob|hammer|silver,ink|Hammer Amulet|Çekiç Muskası|Wards off thunder and bad poetry.|Gök gürültüsünü ve kötü şiiri uzak tutar.
u03|U|18|3|1|0|drift|runestone|stone,red|Runestone Shard|Run Taşı Parçası|"…and then he fell in the lake."|"…ve sonra göle düştü."
u04|U|23|1|1|0|sway|pawn|amber,gold|Board-Game King|Oyun Tahtası Kralı|Hides in the corner and wins anyway.|Köşeye saklanır ve yine kazanır.
u05|U|29|3|0|0|drift|helmet|iron,leather|Iron Helm|Demir Miğfer|No horns. Historians insist.|Boynuz yok. Tarihçiler ısrarcı.
u06|U|26|3|0|1|dash|axe|iron,wood|Bearded Axe|Sakallı Balta|Its beard is better kept than its owner's.|Sakalı, sahibininkinden daha bakımlı.
u07|U|16|1|0|0|zig|coin|silver,ink|Silver Hack-Coin|Kesik Gümüş Sikke|Cut to exact change. Very fair.|Tam para üstü için kesilmiş. Çok adil.
u08|U|24|2|1|0|bob|scale|bronze|Folding Trade Scale|Katlanır Ticaret Terazisi|Weighed silver, never lied. Mostly.|Gümüş tarttı, hiç yalan söylemedi. Çoğunlukla.
u09|U|27|2|1|0|sway|tablet|bone,ink|Whalebone Plaque|Balina Kemiği Levha|Used for ironing linen, oddly enough.|Garip ama keten ütülemek için kullanılmış.
u10|U|32|1|2|1|orbit|gem|ice|Navigator's Sunstone|Denizci Güneş Taşı|Finds the sun through any fog.|Her siste güneşi bulur.
r01|R|56|2|0|1|dash|sword|silver,gold|Gilded Sword Hilt|Yaldızlı Kılıç Kabzası|Sang in battle, napped in peace.|Savaşta şarkı söyledi, barışta kestirdi.
r02|R|60|3|1|1|sway|dragonhead|wood,red|Dragon Prow Carving|Ejder Pruva Oyması|Scared sea monsters and seagulls.|Deniz canavarlarını ve martıları korkuttu.
r03|R|41|1|2|0|bob|flute|bone|Skald's Bone Flute|Ozanın Kemik Flütü|Tells sagas in three notes.|Destanları üç notada anlatır.
r04|R|49|1|0|0|orbit|brooch|gold,ruby|Jarl's Brooch|Jarl'ın Broşu|Too heavy for a cloak, perfect for ego.|Pelerin için ağır, ego için ideal.
r05|R|45|1|2|1|zig|feather|ice,silver|Storm-Raven Feather|Fırtına Kuzgunu Tüyü|Crackles before every storm.|Her fırtınadan önce çıtırdar.
r06|R|38|2|0|0|drift|tooth|ivory,ice|Frost Giant's Tooth|Buz Devinin Dişi|Needs a very big dentist.|Çok büyük bir dişçiye ihtiyacı var.
r07|R|52|3|0|0|sway|shield|crimson,steel|Shield-Maiden's Shield|Kalkan Kızının Kalkanı|Not a scratch, plenty of stories.|Tek çizik yok, bolca hikâye var.
a01|A|105|2|1|2|orbit|heartwood|green,wood|Heart of Yggdrasil|Yggdrasil'in Kalbi|Beats once per season.|Her mevsim bir kez atar.
a02|A|150|2|1|2|sway|horn|ice,silver|Horn of Winter|Kışın Boynuzu|One blow and the lake freezes.|Bir üfleyişte göl donar.
a03|A|180|1|1|2|dash|eagle|ink,silver|Odin's Echo|Odin'in Yankısı|A raven of shadow that repeats secrets.|Sırları tekrarlayan gölgeden bir kuzgun.`;

  RAW.egypt = `
c01|C|10|1|2|0|drift|idol|clay,turq|Clay Ushabti|Kil Uşebti|Afterlife servant. Currently on strike.|Öbür dünya hizmetkârı. Şu an grevde.
c02|C|7|1|2|0|sway|papyrus|parchment,ink|Papyrus Scrap|Papirüs Parçası|"Buy figs. Bury uncle. Buy more figs."|"İncir al. Amcayı göm. Daha çok incir al."
c03|C|9|1|2|0|orbit|beads|turq,gold|Faience Bead Strand|Fayans Boncuk Dizisi|Blue like the Nile at its best.|En güzel hâlindeki Nil kadar mavi.
c04|C|11|1|2|0|bob|vial|ink,gold|Kohl Pot|Sürme Kabı|For eyeliner sharp enough to cut papyrus.|Papirüsü kesecek kadar keskin sürme için.
c05|C|6|1|1|0|zig|brush|straw,ink|Reed Brush|Kamış Fırça|Painted ten thousand tiny birds.|On bin minik kuş çizdi.
c06|C|8|2|1|0|drift|bowl|clay|Bread Mold|Ekmek Kalıbı|Baked bread for the pyramid builders.|Piramit işçilerinin ekmeğini pişirdi.
c07|C|13|2|1|0|sway|headrest|wood|Wooden Headrest|Ahşap Baş Desteği|The pillow of the ancients. Ouch.|Antiklerin yastığı. Ah.
c08|C|12|1|1|0|zig|scarab|turq|Blue Scarab Seal|Mavi Bok Böceği Mührü|Stamps "approved" on everything.|Her şeye "onaylandı" basar.
c09|C|14|1|1|1|bob|sistrum|gold,bronze|Sistrum Rattle|Sistrum Çıngırağı|Shakes away bad spirits and naps.|Kötü ruhları ve şekerlemeleri kaçırır.
c10|C|15|2|1|0|drift|cat|sand|Sandstone Cat|Kumtaşı Kedi|Judging you since 1300 BC.|MÖ 1300'den beri seni yargılıyor.
c11|C|6|1|1|0|sway|scroll|white,parchment|Linen Bandage Roll|Keten Sargı Rulosu|Unused. Thankfully.|Kullanılmamış. Neyse ki.
c12|C|16|1|1|0|orbit|mirror|copper,wood|Copper Hand Mirror|Bakır El Aynası|Reflects you, but more royally.|Seni yansıtır, ama daha asil.
c13|C|10|2|2|0|bob|jar|clay,ink|Beer Jug|Bira Testisi|Pyramid workers' payday souvenir.|Piramit işçilerinin maaş günü hatırası.
c14|C|12|1|1|0|zig|ankh|turq|Faience Ankh Charm|Fayans Ankh Tılsımı|Wishes you a long life, politely.|Kibarca uzun ömür diler.
c15|C|9|2|1|0|drift|tablet|stone,green|Cosmetic Palette|Kozmetik Paleti|Ground malachite for green eyeshadow.|Yeşil far için malakit öğüttü.
c16|C|8|1|2|1|zig|feather|white|Ostrich Feather|Devekuşu Tüyü|Light as truth, supposedly.|Hakikat kadar hafif, sözde.
c17|C|7|1|1|0|orbit|beads|wood,red|Date-Pit Necklace|Hurma Çekirdeği Kolye|Fashion meets snack leftovers.|Moda, atıştırmalık artığıyla buluşuyor.
c18|C|8|2|1|0|drift|tablet|clay,ink|Grumpy Ostracon|Huysuz Ostrakon|A pottery shard complaining about a boss.|Patronundan şikâyet eden bir çömlek kırığı.
c19|C|11|1|1|0|sway|sandal|straw|Woven Sandal|Hasır Sandalet|Walked around a pyramid. Twice.|Bir piramidin etrafında dolaştı. İki kez.
c20|C|18|3|1|0|bob|obelisk|stone,gold|Obelisk Paperweight|Dikilitaş Kâğıt Ağırlığı|Holds down papyrus in desert winds.|Çöl rüzgârında papirüsleri tutar.
u01|U|22|1|2|0|orbit|eye|turq,gold|Watchful Eye Amulet|Gözcü Göz Muskası|Sees bad luck coming and sidesteps.|Kötü şansı görür ve yana çekilir.
u02|U|29|2|2|0|bob|canopic|stone,gold|Canopic Jar|Kanopik Kavanoz|Contents: classified. Lid: jackal.|İçeriği: gizli. Kapağı: çakal.
u03|U|25|1|1|0|zig|ankh|gold|Golden Ankh|Altın Ankh|Life, in a very shiny shape.|Çok parlak bir biçimde hayat.
u04|U|27|2|1|0|drift|cat|bronze,gold|Bronze Temple Cat|Bronz Tapınak Kedisi|Wears a gold earring. Deserves it.|Altın küpe takıyor. Hak ediyor.
u05|U|23|1|2|0|sway|goblet|turq|Lotus Chalice|Nilüfer Kadehi|Shaped like a blooming lotus.|Açan bir nilüfer şeklinde.
u06|U|18|1|1|0|drift|tablet|wood,red|Scribe's Palette|Katip Paleti|Red for headlines, black for the rest.|Kırmızı başlık için, siyah gerisi için.
u07|U|30|2|1|1|dash|scepter|gold,turq|Was Scepter Head|Was Asası Başlığı|Symbol of power, and good for reaching shelves.|Güç simgesi, raflara uzanmak için de iyi.
u08|U|20|2|2|0|bob|tile|gold,sapphire|Royal Cartouche Tile|Kraliyet Kartuş Çinisi|Spells a name. Nobody agrees whose.|Bir isim yazar. Kimin olduğunda anlaşılamıyor.
u09|U|14|1|0|0|zig|hook|bronze|Embalmer's Hook|Mumyacı Kancası|Let's not ask.|Sormayalım.
u10|U|32|1|2|1|sway|mask|gold,sapphire|Painted Funerary Mask|Boyalı Cenaze Maskesi|A calm face for a long journey.|Uzun bir yolculuk için sakin bir yüz.
r01|R|64|1|2|1|orbit|scarab|gold,turq|Scarab Pectoral|Bok Böceği Göğüslüğü|Pushes the sun across your chest.|Güneşi göğsünün üstünde yuvarlar.
r02|R|52|2|1|0|sway|crook|gold,sapphire|Pharaoh's Crook|Firavunun Çobanasası|Shepherds people. And snacks.|İnsanları güder. Atıştırmalıkları da.
r03|R|41|1|2|0|drift|papyrus|parchment,red|Afterlife Snack List|Öbür Dünya Atıştırma Listesi|Item 1: honey cakes. Item 2: more.|1. madde: ballı kek. 2. madde: daha fazlası.
r04|R|56|3|2|0|bob|sphinx|marble,gold|Alabaster Sphinx|Kaymaktaşı Sfenks|Asks riddles. Answers are always "cat".|Bilmece sorar. Cevap hep "kedi".
r05|R|49|1|2|1|orbit|collar|sapphire,gold|Lapis Broad Collar|Lapis Geniş Gerdanlık|Heavy with blue and confidence.|Mavilik ve özgüvenle ağır.
r06|R|68|2|1|1|dash|crown|gold,red|Sun-Disk Crown|Güneş Diskli Taç|Comes with a built-in halo.|Dahili bir haleyle gelir.
r07|R|45|2|1|0|drift|box|wood,ivory|Senet Game Box|Senet Oyun Kutusu|Board game of the afterlife. Cheating discouraged.|Öbür dünyanın masa oyunu. Hile hoş karşılanmaz.
a01|A|110|2|1|2|orbit|orb|gold,amber|Sun Core|Güneş Çekirdeği|Warm to the touch, always noon inside.|Dokununca sıcak, içinde hep öğle.
a02|A|165|1|2|2|zig|scarab|emerald,gold|Scarab of Eternity|Sonsuzluk Bok Böceği|Rolls time itself, very slowly.|Zamanın kendisini, çok yavaşça yuvarlar.
a03|A|200|2|2|2|sway|hourglass|gold,sand|Pharaoh's Last Sand|Firavunun Son Kumu|The final grains never quite fall.|Son taneler bir türlü düşmez.`;

  RAW.japan = `
c01|C|9|1|2|0|bob|paperlantern|red,parchment|Paper Lantern|Kâğıt Fener|Glows warmly at summer festivals.|Yaz festivallerinde sıcacık parlar.
c02|C|6|1|0|0|zig|chopsticks|lacquer|Lacquered Chopsticks|Cilalı Yemek Çubukları|Caught a slippery noodle on the first try.|Kaygan bir eriştesi ilk denemede yakaladı.
c03|C|8|1|2|0|drift|teacup|white,sapphire|Sake Cup|Sake Kadehi|Tiny cup, enormous toasts.|Minik kadeh, kocaman şerefe.
c04|C|12|2|0|0|sway|sandal|wood,red|Wooden Geta|Ahşap Geta|Clack-clack: the sound of summer.|Tak-tak: yazın sesi.
c05|C|14|1|1|0|orbit|fan|parchment,lacquer|Folding Fan|Yelpaze|Opens with drama, closes with sass.|Dramla açılır, edayla kapanır.
c06|C|11|1|1|0|bob|daruma|red,white|Daruma Doll|Daruma Bebeği|One eye painted. The wish is pending.|Bir gözü boyalı. Dilek beklemede.
c07|C|7|1|0|0|drift|bar|ink,gold|Ink Stick|Mürekkep Çubuğu|Ground into poems and tax forms.|Şiirlere ve vergi formlarına öğütüldü.
c08|C|10|1|1|0|zig|brush|wood,ink|Calligraphy Brush|Hat Fırçası|Its strokes are better than its owner's.|Fırça darbesi sahibininkinden iyi.
c09|C|9|1|1|0|sway|bowl|lacquer,gold|Lacquer Rice Bowl|Cilalı Pirinç Kâsesi|Never once dropped a grain.|Bir tane bile düşürmedi.
c10|C|10|1|2|0|bob|whisk|straw|Tea Whisk|Çay Çırpıcısı|Whisked matcha into perfect foam.|Matchayı kusursuz köpüğe çırptı.
c11|C|16|3|0|0|drift|teapot|iron|Cast-Iron Kettle|Döküm Demlik|Heavy enough to anchor a boat.|Bir tekneyi demirleyecek kadar ağır.
c12|C|7|1|1|0|zig|comb|wood|Boxwood Comb|Şimşir Tarak|Smooths hair and tempers.|Saçları ve öfkeleri yatıştırır.
c13|C|8|1|0|0|bob|pouch|red,gold|Omamori Charm|Omamori Tılsımı|For luck in exams and fishing.|Sınavda ve balıkçılıkta şans için.
c14|C|15|1|1|0|sway|flute|wood,ink|Bamboo Flute|Bambu Flüt|Sounds like wind over rice fields.|Pirinç tarlalarında esen rüzgâr gibi.
c15|C|12|1|0|0|drift|conehat|straw|Woven Straw Hat|Hasır Konik Şapka|Shades a whole thoughtful afternoon.|Koca bir düşünceli öğleden sonrayı gölgeler.
c16|C|17|2|1|0|bob|abacus|wood,dkwood|Soroban Abacus|Soroban Abaküs|Faster than your calculator.|Hesap makinenden hızlı.
c17|C|10|1|0|1|zig|fish|amber,white|Koi Charm|Koi Tılsımı|Swims upstream on principle.|Prensip gereği akıntıya karşı yüzer.
c18|C|14|2|0|0|sway|bell|bronze|Small Temple Bell|Küçük Tapınak Çanı|Rings once, echoes thoughtfully.|Bir kez çalar, düşünceli yankılanır.
c19|C|6|1|2|1|zig|crane|parchment|Paper Crane|Kâğıt Turna|One of a thousand. Its friends miss it.|Binde biri. Arkadaşları onu özlüyor.
c20|C|11|1|1|0|drift|stylus|lacquer,gold|Lacquered Hairpin|Cilalı Saç Tokası|Held up an elegant, gravity-defying bun.|Zarif, yerçekimine meydan okuyan bir topuzu tuttu.
u01|U|22|1|1|0|bob|rabbit|ivory|Rabbit Netsuke|Tavşan Netsuke|Tiny rabbit staring at a tiny moon.|Minik bir aya bakan minik tavşan.
u02|U|24|1|1|1|zig|mask|white,red|Kabuki Mask|Kabuki Maskesi|Its eyebrows do all the acting.|Bütün oyunculuğu kaşları yapıyor.
u03|U|20|2|0|0|orbit|tsuba|iron,gold|Sword Guard|Kılıç Siperliği|Engraved with waves that never break.|Hiç kırılmayan dalgalarla oyulmuş.
u04|U|26|2|1|0|drift|box|lacquer,gold|Lacquer Box|Cilalı Kutu|Holds letters too lovely to send.|Gönderilemeyecek kadar güzel mektupları saklar.
u05|U|14|1|0|0|zig|shogi|wood,ink|Shogi Piece|Shogi Taşı|A general who has seen things.|Çok şey görmüş bir general.
u06|U|27|2|1|0|orbit|mirror|bronze,ink|Bronze Mirror|Bronz Ayna|Shows your face and your posture problems.|Yüzünü ve duruş bozukluğunu gösterir.
u07|U|18|1|1|0|bob|jar|lacquer,ink|Tea Caddy|Çay Kutusu|Smells of a spring morning in Uji.|Uji'de bir bahar sabahı gibi kokar.
u08|U|16|1|0|1|dash|shuriken|steel|Blunt Throwing Star|Körelmiş Fırlatma Yıldızı|A training prop. Probably.|Bir eğitim aksesuarı. Muhtemelen.
u09|U|30|1|2|0|sway|scroll|parchment,ink|Ink-Wash Scroll|Mürekkep Resim Rulosu|A mountain painted in eleven strokes.|On bir fırça darbesiyle çizilmiş bir dağ.
u10|U|23|1|2|0|drift|teacup|silver,ink|Moon-Viewing Cup|Ay Seyri Kâsesi|Holds a full moon if you tilt it right.|Doğru eğersen dolunayı tutar.
r01|R|71|2|0|1|dash|katana|steel,ink|Ancestral Katana|Atadan Kalma Katana|Folded a thousand times, sheathed with respect.|Bin kez katlanmış, saygıyla kınlanmış.
r02|R|64|3|1|0|drift|helmet|ink,gold|Lacquered Kabuto|Cilalı Kabuto|Its crest shines like a crescent moon.|Arması hilal gibi parlar.
r03|R|45|2|2|0|sway|bowl|clay,amber|Tea Master's Bowl|Çay Ustasının Kâsesi|Imperfect on purpose. Perfectly.|Bilerek kusurlu. Kusursuzca.
r04|R|56|2|1|1|orbit|dragonhead|jade,gold|Jade Dragon Okimono|Yeşim Ejder Okimono|Coils around a pearl it refuses to share.|Paylaşmayı reddettiği bir incinin etrafına dolanır.
r05|R|41|1|1|1|zig|fish|gold,red|Golden Koi|Altın Koi|Became a dragon, then changed its mind.|Ejder oldu, sonra fikrini değiştirdi.
r06|R|36|1|1|0|bob|plectrum|ivory,gold|Biwa Plectrum|Biwa Mızrabı|Plucked ballads of fallen clans.|Düşmüş klanların baladlarını çaldı.
r07|R|49|1|2|1|sway|paperlantern|gold,amber|Firefly Lantern|Ateşböceği Feneri|Fireflies moved in and never left.|Ateşböcekleri yerleşti ve hiç gitmedi.
a01|A|115|1|1|2|dash|shard|silver,ice|Moonblade Shard|Ay Kılıcı Parçası|A sliver of a blade forged under moonlight.|Ay ışığında dövülmüş bir kılıcın kıymığı.
a02|A|180|1|2|2|zig|mask|white,purple|Mask of Nine Whispers|Dokuz Fısıltı Maskesi|Speaks in nine voices, all polite.|Dokuz sesle konuşur, hepsi kibar.
a03|A|220|2|2|2|orbit|bell|pink,gold|Eternal Sakura Bell|Ebedi Sakura Çanı|Every ring brings one petal down.|Her çalışta bir yaprak düşer.`;

  RAW.future = `
c01|C|9|1|1|1|dash|chip|green,gold|Burnt-Out Data Chip|Yanmış Veri Çipi|Last saved file: "cat_video_9001".|Son kayıtlı dosya: "kedi_video_9001".
c02|C|6|1|0|1|zig|can|chrome,cyan|Zero-G Soda Can|Sıfır-G Gazoz Kutusu|Fizzes sideways.|Yana doğru köpürür.
c03|C|8|1|0|1|orbit|coin|cyan,navy|Holo-Credit|Holo-Kredi|Worth one coffee on three moons.|Üç ayda bir kahve eder.
c04|C|10|2|0|1|drift|battery|steel,green|Spent Power Cell|Bitmiş Güç Hücresi|0% charge, 100% nostalgia.|%0 şarj, %100 nostalji.
c05|C|7|1|0|0|zig|spoon|chrome|Smart Spoon|Akıllı Kaşık|Counts calories and judges you.|Kalori sayar ve seni yargılar.
c06|C|12|1|1|1|orbit|propeller|steel,magenta|Drone Propeller|Drone Pervanesi|Still spins when nervous.|Gerginken hâlâ döner.
c07|C|9|1|0|1|bob|bracelet|neon|Neon Wristband|Neon Bileklik|Glows for every step you skip.|Atladığın her adım için parlar.
c08|C|6|1|1|1|zig|cube|magenta,pink|Synthetic Fruit Cube|Sentetik Meyve Küpü|Tastes like "berry 4.0".|"Böğürtlen 4.0" tadında.
c09|C|11|1|0|1|dash|finger|chrome,cyan|Robot Finger|Robot Parmağı|Points at things dramatically.|Her şeyi dramatik biçimde işaret eder.
c10|C|8|1|1|1|zig|keycard|cyan,white|Glitchy Keycard|Arızalı Anahtar Kart|Opens every door except yours.|Seninki hariç her kapıyı açar.
c11|C|16|1|1|1|orbit|gadget|chrome,cyan|Pocket Hologram|Cep Hologramı|Projects a tiny, enthusiastic dolphin.|Minik, coşkulu bir yunus yansıtır.
c12|C|10|1|1|2|dash|orb|purple,cyan|Antigrav Marble|Yerçekimsiz Bilye|Rolls uphill out of spite.|İnadına yokuş yukarı yuvarlanır.
c13|C|6|1|0|0|zig|tile|cyan,white|Nano-Bandage|Nano Yara Bandı|Heals scratches and feelings.|Çizikleri ve kırgınlıkları iyileştirir.
c14|C|12|1|1|1|bob|earbud|white,cyan|Lonely Earbud|Yalnız Kulaklık|Its partner is in another century.|Eşi başka bir yüzyılda.
c15|C|7|1|0|1|orbit|token|chrome,magenta|Vending-Bot Token|Otomat Jetonu|Redeemable for one polite robot.|Bir kibar robotla takas edilir.
c16|C|6|1|1|1|zig|letter|white,cyan|Self-Folding Napkin|Kendi Katlanan Peçete|Folds itself into tiny cranes.|Kendini minik turnalara katlar.
c17|C|18|2|0|1|dash|boot|chrome,cyan|Hover Shoe|Havada Süzülen Ayakkabı|Hovers two centimetres. Fashionably.|İki santim süzülür. Şıkça.
c18|C|9|1|1|1|bob|jar|white,red|Calorie Pill Jar|Kalori Hapı Kavanozu|Contains one full Sunday roast.|İçinde koca bir pazar rostosu var.
c19|C|14|1|1|1|sway|visor|magenta,chrome|Retro-Future Visor|Retro-Fütür Vizör|Shows the weather in three timelines.|Havayı üç zaman çizgisinde gösterir.
c20|C|15|1|0|1|dash|rocket|white,red|Mini Rocket Toy|Mini Roket Oyuncağı|Went to the moon. Came back bored.|Aya gitti. Sıkılarak döndü.
u01|U|22|1|0|2|zig|dice|neon,ink|Quantum Dice|Kuantum Zar|All numbers until you look.|Bakana dek bütün sayılar.
u02|U|19|1|0|1|orbit|bracelet|cyan,chrome|AI Pet Collar|Yapay Zekâ Evcil Tasması|Translates barks into haiku.|Havlamaları haikuya çevirir.
u03|U|25|1|1|1|bob|pocketwatch|chrome,cyan|Holo Pocketwatch|Holo Cep Saati|Shows the time in every timezone at once.|Bütün saat dilimlerini aynı anda gösterir.
u04|U|29|2|0|1|dash|raygun|chrome,magenta|Plasma Cutter|Plazma Kesici|For cutting metal and dramatic entrances.|Metal kesmek ve dramatik girişler için.
u05|U|27|1|2|1|orbit|gem|cyan,white|Memory Crystal|Hafıza Kristali|Holds one perfect afternoon.|Tek bir kusursuz öğleden sonrayı saklar.
u06|U|30|2|1|1|bob|robothead|chrome,red|Tiny Robot Head|Minik Robot Kafası|Still whispers "hello, friend".|Hâlâ "merhaba dostum" diye fısıldıyor.
u07|U|16|1|0|0|zig|buckle|chrome,neon|Gravity-Boot Buckle|Yerçekimi Botu Tokası|Click twice to stick to ceilings.|Tavana yapışmak için iki kez tıkla.
u08|U|14|2|0|0|drift|can|white,navy|Moon-Base Ration Tin|Ay Üssü Erzak Kutusu|Flavour: "Generic Stew 7".|Aroma: "Genel Güveç 7".
u09|U|23|1|1|1|sway|flute|neon,navy|Synth Flute|Sentez Flüt|Plays chords. Somehow.|Akor çalar. Bir şekilde.
u10|U|26|2|1|1|dash|drone|chrome,red|Drone Eye|Drone Gözü|Still curious. Still blinking.|Hâlâ meraklı. Hâlâ kırpışıyor.
r01|R|45|1|2|1|zig|ticket|neon,gold|Time-Traveller's Ticket Stub|Zaman Yolcusu Bilet Koçanı|Round trip, departure: tomorrow, 1903.|Gidiş-dönüş, kalkış: yarın, 1903.
r02|R|64|2|1|1|bob|mechheart|chrome,red|Android Heart|Android Kalbi|Beats at 72 BPM, with feeling.|Dakikada 72 atar, hissederek.
r03|R|56|1|1|1|orbit|cube|sapphire,cyan|Star Map Cube|Yıldız Haritası Küpü|Contains every star, alphabetised.|Bütün yıldızları alfabetik sırayla içerir.
r04|R|68|1|1|2|dash|crown|chrome,cyan|Neural Crown|Sinir Tacı|Think it, and it's done. Mostly.|Düşün, olsun. Çoğunlukla.
r05|R|52|2|1|2|zig|battery|neon,navy|Fusion Battery|Füzyon Bataryası|Powers a city or one very bright toaster.|Bir şehre ya da çok parlak bir tost makinesine yeter.
r06|R|71|1|2|2|orbit|orb|ink,purple|Pocket Black Hole|Cep Kara Deliği|Contained. Please don't shake.|Kontrol altında. Lütfen sallamayın.
r07|R|60|2|0|1|dash|katana|cyan,navy|Cyber Katana|Siber Katana|Hums a little tune when drawn.|Çekildiğinde küçük bir melodi mırıldanır.
a01|A|130|2|1|2|orbit|coil|copper,cyan|Chrono Coil|Krono Bobini|The spring that winds tomorrow.|Yarını kuran yay.
a02|A|200|1|2|2|zig|chip|gold,cyan|Quantum Memory|Kuantum Hafıza|Remembers things that haven't happened yet.|Henüz olmamış şeyleri hatırlar.
a03|A|250|1|2|2|dash|datapad|ink,red|Zero Hour Protocol|Sıfır Saat Protokolü|A single button labelled "Don't".|Üzerinde "Basma" yazan tek bir düğme.`;

  RAW.egg = `
e01|E|120|1|0|1|bob|hook|gold,cyan|CozFis Golden Hook|CozFis Altın Olta İğnesi|Catches fish, compliments and the occasional boot.|Balık, iltifat ve arada bir çizme yakalar.
e02|E|90|2|0|1|sway|ladle|silver,amber|Ladle Master's Ladle|Ladle Master'ın Kepçesi|Serves soup with legendary precision.|Çorbayı efsanevi bir hassasiyetle dağıtır.
e03|E|150|1|1|1|orbit|compass|brass,sapphire|Tides Navigator's Compass|Tides Kaşif Pusulası|Points toward the next good adventure.|Bir sonraki güzel maceraya işaret eder.
e04|E|80|1|0|1|zig|token|copper,cyan|DMT Faro Token|DMT Faro Jetonu|Glows like a tiny lighthouse at night.|Geceleri minik bir deniz feneri gibi parlar.
e05|E|60|1|1|1|zig|ticket|parchment,red|DeliveRogue Delivery Slip|DeliveRogue Teslimat Fişi|Signed: "Delivered. Mostly intact."|İmza: "Teslim edildi. Çoğunlukla sağlam."
e06|E|140|1|0|1|bob|key|brass,emerald|Forgotten Workshop Key|Unutulmuş Atölye Anahtarı|Opens a door nobody remembers building.|Kimsenin yaptığını hatırlamadığı bir kapıyı açar.
e07|E|110|2|1|1|dash|joystick|red,ink|Arcade Stick of '83|83 Model Atari Kolu|Still remembers someone's high score.|Hâlâ birinin rekorunu hatırlıyor.
e08|E|45|1|1|1|zig|floppy|navy,white|Floppy Labelled "DO NOT"|"YAPMA" Etiketli Disket|Nobody ever has.|Hiç kimse yapmadı.
e09|E|70|1|0|1|orbit|cartridge|ink,red|Label-less Cartridge|Etiketsiz Kartuş|Blow into it. It helps. It doesn't.|İçine üfle. İşe yarar. Yaramaz.
e10|E|55|1|0|1|bob|duck|amber,red|Cosmic Rubber Duck|Kozmik Lastik Ördek|Floats in bathtubs and nebulae.|Küvetlerde ve bulutsularda yüzer.
e11|E|65|1|1|1|sway|cassette|ink,white|Haunted Tape|Perili Kaset|Rewinds itself at midnight.|Gece yarısı kendini başa sarar.
e12|E|85|1|2|1|drift|photo|white,amber|Grandfather Paradox Photo|Büyükbaba Paradoksu Fotoğrafı|You're in it. You weren't born yet.|Sen de varsın. Henüz doğmamıştın.
e13|E|35|1|0|1|zig|comb|gold|Mustache Comb of Destiny|Kaderin Bıyık Tarağı|Grants dignity to any upper lip.|Her üst dudağa vakar katar.
e14|E|50|1|1|1|bob|cup|white,red|Bottomless Coffee Mug|Dipsiz Kahve Kupası|Refills itself. Never washes itself.|Kendini doldurur. Kendini yıkamaz.
e15|E|30|1|1|1|sway|banana|amber|Banana from Tomorrow|Yarından Gelen Muz|Already slightly overripe.|Şimdiden biraz fazla olgun.
e16|E|45|1|0|1|orbit|cheese|amber,gold|Moon Cheese Wedge|Ay Peyniri Dilimi|Confirms an old rumour.|Eski bir söylentiyi doğruluyor.
e17|E|30|1|0|1|zig|sock|red,white|The Last Sock|Son Çorap|Its partner is in a parallel dryer.|Eşi paralel bir kurutucuda.
e18|E|95|2|2|1|bob|globe|bglass,white,dkwood|Snow Globe of Day One|İlk Günün Kar Küresi|Shake it and it snows on the Big Bang.|Salla, Büyük Patlama'ya kar yağsın.
e19|E|75|1|1|1|drift|book|purple,gold|Self-Writing Diary|Kendi Yazan Günlük|Today's entry: "You picked me up."|Bugünkü not: "Beni eline aldın."
e20|E|85|2|2|1|sway|teapot|pink,gold|Sentient Teapot|Bilinçli Demlik|Has opinions on steeping time.|Demleme süresi hakkında fikirleri var.
e21|E|40|1|1|1|orbit|pretzel|amber|Paradox Pretzel|Paradoks Simidi|Has no beginning. Has no end. Has salt.|Başı yok. Sonu yok. Tuzu var.
e22|E|130|1|1|2|bob|orb|amber,pink|Pocket Sunset|Cep Gün Batımı|Seven minutes of golden hour, on demand.|İstediğin an yedi dakika altın saat.
e23|E|60|1|0|1|dash|mouse|steel,pink|Clockwork Mouse|Kurmalı Fare|Wind it up. It escapes. Every time.|Kur onu. Kaçar. Her seferinde.
e24|E|100|1|1|2|zig|ticket|gold,purple|Ticket to Yesterday|Düne Bilet|Non-refundable, obviously.|İade edilemez, belli ki.
e25|E|33|1|0|2|dash|pixel|cyan,magenta|Lucky Pixel|Şanslı Piksel|Fell out of an old screen. Still glowing.|Eski bir ekrandan düştü. Hâlâ parlıyor.
e26|E|65|1|2|1|bob|bottle|bglass,parchment|Message in a Time Bottle|Zaman Şişesinde Mesaj|"Dear future: please water my plants."|"Sevgili gelecek: lütfen çiçeklerimi sula."
e27|E|40|1|1|1|sway|crown|parchment,gold|Cardboard Crown of Destiny|Kaderin Karton Tacı|Rules a kingdom of one living room.|Tek bir oturma odasından oluşan krallığı yönetir.
e28|E|55|1|2|2|orbit|jelly|green,pink|Wobbly Time Jelly|Titrek Zaman Jölesi|Wobbles a second before you touch it.|Dokunmadan bir saniye önce titrer.
e29|E|200|3|0|1|drift|anvil|iron,amber|AygForge Anvil Pin|AygForge Örs Rozeti|Forged in the studio's very first spark.|Stüdyonun ilk kıvılcımında dövüldü.
e30|E|400|1|2|2|orbit|pocketwatch|white,gold|The First Second|İlk Saniye|Tick. Everything began here.|Tik. Her şey burada başladı.`;

  const items = [];
  const byId = {};
  const strEn = {}, strTr = {};
  for (const era in RAW) {
    RAW[era].trim().split('\n').forEach((line, i) => {
      const p = line.split('|');
      if (p.length < 13) throw new Error('Bad item line ' + era + ':' + i);
      const id = era + '_' + p[0];
      const it = {
        id, era: era === 'egg' ? 'egg' : era, rarity: p[1], base: +p[2], weight: +p[3], fragility: +p[4],
        instability: +p[5], move: p[6], shape: p[7], mats: p[8].split(','),
        spriteKey: id, nameKey: 'item.' + id + '.name', loreKey: 'item.' + id + '.lore', order: i,
      };
      items.push(it); byId[id] = it;
      strEn[it.nameKey] = p[9]; strTr[it.nameKey] = p[10];
      strEn[it.loreKey] = p[11]; strTr[it.loreKey] = p[12];
    });
  }
  CS.i18n.add('en', strEn); CS.i18n.add('tr', strTr);
  CS.Items = {
    all: items, byId,
    get: (id) => byId[id],
    ofEra: (era) => items.filter((x) => x.era === era),
    eggs: () => items.filter((x) => x.rarity === 'E'),
    artifacts: () => items.filter((x) => x.rarity === 'A'),
  };
})(typeof window !== 'undefined' ? window : globalThis);
