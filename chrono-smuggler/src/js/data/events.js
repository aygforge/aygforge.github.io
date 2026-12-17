/* TemporalEventSystem data — 60 world events.
 * id|type|trigger|fx(era:amt:days;...)|visualKey|cooldown|headlineEN|headlineTR|bodyEN|bodyTR */
(function (G) {
  'use strict';
  const CS = G.CS;
  const RAW = `
p_ww_a01|artifact|ww_a01|home:0.20:3|carriage|99|Taxis Replaced by Horse Carriages Overnight|Taksiler Bir Gecede At Arabasına Döndü|Drivers report "a strong smell of hay" and a sudden love of spurs. Western antiques are suddenly fashionable.|Şoförler "yoğun bir saman kokusu" ve ani bir mahmuz sevgisi bildiriyor. Vahşi Batı antikaları birden moda oldu.
p_ww_a02|artifact|ww_a02|home:0.15:2;*:0.05:1|clocktower|99|Every Clock in Town Stops at High Noon|Kasabadaki Bütün Saatler Öğle Vaktinde Durdu|Citizens are having a very long lunch. Duel-themed brunches sell out by ten past twelve, forever.|Vatandaşlar çok uzun bir öğle yemeği yiyor. Düello temalı kahvaltılar on iki geçe, sonsuza dek tükeniyor.
p_ww_a03|artifact|ww_a03|home:0.25:2|cards|99|Bank Replaces Credit Cards with Playing Cards|Banka Kredi Kartlarını İskambil Kartlarıyla Değiştirdi|Customers now pay with aces. The manager insists it was always like this.|Müşteriler artık aslarla ödüyor. Müdür hep böyle olduğunu iddia ediyor.
p_rome_a01|artifact|rome_a01|home:0.20:3|column|99|City Hall Rebuilt in Roman Style|Belediye Binası Roma Tarzında Yeniden Yapıldı|The mayor now wears a toga to meetings. Nobody remembers voting for columns.|Belediye başkanı toplantılara toga giyiyor. Sütunlara oy veren kimseyi hatırlamıyor.
p_rome_a02|artifact|rome_a02|home:0.15:3|laurel|99|Laurel Wreaths Become Mandatory Office Wear|Defne Taçları Zorunlu Ofis Kıyafeti Oldu|HR has issued a memo titled "Leaf It Be". Productivity: smug.|İnsan Kaynakları "Yaprağı Bırak" başlıklı bir genelge yayınladı. Verimlilik: kendinden memnun.
p_rome_a03|artifact|rome_a03|home:0.25:2;*:-0.05:1|column|99|Lost Decree Declares Tuesday a Senate Holiday|Kayıp Ferman Salıyı Senato Tatili İlan Etti|Schools close, chariot traffic soars. Roman relics are the talk of every café.|Okullar kapandı, araba trafiği patladı. Roma kalıntıları her kafede konuşuluyor.
p_viking_a01|artifact|viking_a01|home:0.20:3|banner|99|Spontaneous Viking Festival Sweeps the City|Kenti Kendiliğinden Bir Viking Festivali Sardı|A giant ash tree has sprouted in the main square. It hums. Mead sales triple.|Ana meydanda dev bir dişbudak ağacı filizlendi. Mırıldanıyor. Bal likörü satışları üçe katlandı.
p_viking_a02|artifact|viking_a02|home:0.15:2|snow|99|Snow Falls Only on Rooftops|Kar Yalnızca Çatılara Yağıyor|Meteorologists blame "a horn". Fur mittens are back in fashion.|Meteorologlar "bir boynuzu" suçluyor. Kürk eldivenler yeniden moda.
p_viking_a03|artifact|viking_a03|home:0.25:2|crow|99|Ravens Begin Reading the News Aloud|Kuzgunlar Haberleri Yüksek Sesle Okumaya Başladı|They skip the sports section. Norse collectors are thrilled.|Spor sayfasını atlıyorlar. İskandinav koleksiyoncular çok heyecanlı.
p_egypt_a01|artifact|egypt_a01|home:0.20:3|pyramid|99|Tax Office Now a Pyramid, Charges Nothing|Vergi Dairesi Artık Bir Piramit, Hiçbir Şey Talep Etmiyor|The building has no doors but excellent acoustics. No real taxes were harmed.|Binanın kapısı yok ama akustiği mükemmel. Gerçek hiçbir vergiye zarar gelmedi.
p_egypt_a02|artifact|egypt_a02|home:0.15:3|sand|99|Morning Rush Hour Rolled by Giant Scarab|Sabah Trafiğini Dev Bir Bok Böceği Yuvarlıyor|Commuters arrive on time for the first time in history.|Yolcular tarihte ilk kez işe zamanında varıyor.
p_egypt_a03|artifact|egypt_a03|home:0.25:2;*:0.05:1|sand|99|Hourglasses Replace Parking Meters|Parkmetrelerin Yerini Kum Saatleri Aldı|Nobody can tell whether they've overstayed. Egyptian antiques soar.|Kimse süresini aşıp aşmadığını bilemiyor. Mısır antikaları uçuşta.
p_japan_a01|artifact|japan_a01|home:0.20:3|samurai|99|Couriers Now Arrive as Samurai|Kuryeler Artık Samuray Olarak Geliyor|Packages delivered with a bow and a dramatic sheathing sound.|Paketler bir selam ve dramatik bir kınlama sesiyle teslim ediliyor.
p_japan_a02|artifact|japan_a02|home:0.15:2|fog|99|Whispers Heard in Every Library|Her Kütüphanede Fısıltılar Duyuluyor|Librarians approve. Masks and scrolls fly off the shelves.|Kütüphaneciler onaylıyor. Maskeler ve rulolar raflardan uçuyor.
p_japan_a03|artifact|japan_a03|home:0.25:3|sakura|99|Cherry Blossoms Bloom in Winter|Kiraz Çiçekleri Kışın Açtı|Picnic blankets everywhere. Japanese antiques enjoy a golden season.|Her yerde piknik örtüsü. Japon antikaları altın bir sezon yaşıyor.
p_future_a01|artifact|future_a01|home:0.20:3|holo|99|Basil Crowe Appears as a Giant Hologram|Basil Crowe Dev Bir Hologram Olarak Belirdi|His face now advertises "the finest curiosities" above the bridge. He denies everything.|Yüzü artık köprünün üstünde "en iyi tuhaflıkların" reklamını yapıyor. Her şeyi inkâr ediyor.
p_future_a02|artifact|future_a02|home:0.15:2;*:0.05:2|neon|99|City Remembers Tomorrow's Weather|Şehir Yarının Havasını Hatırlıyor|Umbrellas sell out a day early. Future tech is suddenly very trendy.|Şemsiyeler bir gün önceden tükendi. Gelecek teknolojisi birden çok moda.
p_future_a03|artifact|future_a03|home:0.30:2;*:-0.05:1|neon|99|Every Button in Town Now Says "Don't"|Kentteki Her Düğmede Artık "Basma" Yazıyor|Elevators are a mess. Collectors line up for futuristic relics.|Asansörler karman çorman. Koleksiyoncular fütüristik kalıntılar için sıraya girdi.
an_pigeons|anomaly||rand:0.15:2|gears|8|Pigeons Spotted Wearing Tiny Pocket Watches|Minik Cep Saati Takan Güvercinler Görüldü|Ornithologists call it "punctual nesting". Old timepieces are in demand.|Ornitologlar buna "dakik yuvalama" diyor. Eski saatlere talep var.
an_rain|anomaly||rand:-0.10:1;*:0.05:1|rain|8|It Rained Upwards for Eleven Minutes|On Bir Dakika Boyunca Yukarı Yağmur Yağdı|Puddles now on ceilings. Some collectors stayed home to dry off.|Su birikintileri artık tavanda. Bazı koleksiyoncular kurulanmak için evde kaldı.
an_statue|anomaly||rand:0.20:2|crowd|8|Statue in the Park Swaps Places with Its Pigeon|Parktaki Heykel Güvercinle Yer Değiştirdi|The pigeon is very proud. Antique figurines are trending.|Güvercin çok gururlu. Antika biblolar gündemde.
an_deja|anomaly||*:0.05:2|fog|8|Entire Neighbourhood Experiences Déjà Vu|Bütün Mahalle Déjà Vu Yaşadı|Residents report reading this headline yesterday. Nostalgia drives sales.|Sakinler bu manşeti dün okuduklarını söylüyor. Nostalji satışları artırıyor.
an_music|anomaly||rand:0.15:2|balloon|8|Street Lamps Hum an Ancient Melody|Sokak Lambaları Antik Bir Melodi Mırıldanıyor|Musicians follow the lamps all night. Old instruments sell well.|Müzisyenler bütün gece lambaları takip ediyor. Eski çalgılar iyi satıyor.
an_moon|anomaly||rand:-0.12:2|comet|8|The Moon Rose Twice|Ay İki Kez Doğdu|Astronomers are tired. Buyers are cautious until it decides.|Gökbilimciler yorgun. Alıcılar o karar verene kadar temkinli.
an_shadows|anomaly||rand:0.10:1;rand:-0.08:1|fog|8|Shadows Arrive Five Minutes Late|Gölgeler Beş Dakika Geç Geliyor|People keep waiting for them. Markets wobble.|İnsanlar onları beklemeye devam ediyor. Piyasalar sallanıyor.
an_bakery|anomaly||rand:0.18:2|crowd|8|Bakery Sells Bread from Last Century|Fırın Geçen Yüzyıldan Ekmek Satıyor|Still warm. Customers crave anything vintage.|Hâlâ sıcak. Müşteriler eski olan her şeyi istiyor.
an_cats|anomaly||rand:0.12:3|sand|8|All Cats Face East at Sunrise|Bütün Kediler Gün Doğumunda Doğuya Bakıyor|Scholars nod knowingly. Ancient trinkets rise.|Âlimler bilmiş bilmiş başını sallıyor. Antik biblolar yükselişte.
an_clock|anomaly||rand:-0.10:2;rand:0.15:2|clocktower|8|Town Clock Strikes Thirteen|Kasaba Saati On Üçü Vurdu|The thirteenth hour is quite pleasant, reportedly. Prices shuffle.|On üçüncü saat oldukça hoşmuş. Fiyatlar karıştı.
an_fog|anomaly||rand:-0.15:1|fog|8|Fog Rolls In Speaking Latin|Latince Konuşan Bir Sis Çöktü|Mostly complaints about the weather. Shoppers stay in.|Çoğunlukla havadan şikâyet ediyor. Müşteriler evde kaldı.
an_balloons|anomaly||*:0.08:1|balloon|8|Hot-Air Balloons from 1890 Drift Overhead|1890'dan Kalma Sıcak Hava Balonları Süzülüyor|Passengers wave and ask for directions. Everyone feels festive.|Yolcular el sallayıp yol soruyor. Herkes bayram havasında.
mk_collectors|market||rand:0.20:2||6|Collectors' Convention Arrives in Town|Koleksiyoncular Kongresi Kente Geldi|Badges, lanyards and very deep pockets.|Yaka kartları, boyunluklar ve çok derin cepler.
mk_museum|market||rand:0.15:3||6|Museum Announces New Wing|Müze Yeni Kanat Açtığını Duyurdu|Curators shop around for period pieces.|Küratörler dönem eserleri için piyasayı geziyor.
mk_glut|market||rand:-0.15:2||6|Attic Sale Floods the Market|Tavan Arası Satışı Piyasayı Doldurdu|Grandparents everywhere declutter at once.|Her yerde büyükanneler aynı anda eşya ayıklıyor.
mk_tv|market||rand:0.25:1||6|TV Show "Antique Hunters" Films Nearby|"Antika Avcıları" Programı Yakında Çekim Yaptı|One episode and everyone wants that era.|Tek bölüm, herkes o dönemi istiyor.
mk_rain|market||*:-0.08:1||6|Heavy Rain Keeps Shoppers Indoors|Şiddetli Yağmur Alışverişçileri Evde Tuttu|Umbrella stocks rise, everything else dips.|Şemsiye stokları yükseldi, geri kalan her şey düştü.
mk_festival|market||*:0.10:1|balloon|6|Street Festival Brings Big Crowds|Sokak Festivali Kalabalık Getirdi|Lanterns, music and wallets left wide open.|Fenerler, müzik ve sonuna kadar açık cüzdanlar.
mk_tourists|market||rand:0.18:2|crowd|6|Tour Bus Takes a Wrong Turn into Town|Tur Otobüsü Yanlış Sapıp Kente Girdi|The guide pretends it was planned. Souvenirs sell fast.|Rehber planlıymış gibi yapıyor. Hediyelikler hızla satılıyor.
mk_wedding|market||rand:0.12:2||6|Society Wedding Seeks Vintage Gifts|Sosyete Düğünü Eski Hediyeler Arıyor|Guests compete for the most unusual present.|Davetliler en sıra dışı hediye için yarışıyor.
mk_scholar|market||rand:0.15:2||6|University Publishes Dazzling New Study|Üniversite Göz Kamaştırıcı Bir Araştırma Yayımladı|Footnotes have never been this exciting.|Dipnotlar hiç bu kadar heyecanlı olmamıştı.
mk_fakes|market||rand:-0.12:2||6|Counterfeit Scare Makes Buyers Wary|Sahte Eser Paniği Alıcıları Tedirgin Etti|Everyone suddenly owns a magnifying glass.|Herkesin birden bir büyüteci oldu.
mk_heat|market||*:-0.06:2||6|Heatwave Slows the High Street|Sıcak Dalgası Çarşıyı Yavaşlattı|Ice cream up, antiques down.|Dondurma yukarı, antikalar aşağı.
mk_auction|market||rand:0.22:1||6|Famous Auction House Sets a Record|Ünlü Müzayede Evi Rekor Kırdı|A paperweight sold for the price of a house.|Bir kâğıt ağırlığı bir ev fiyatına satıldı.
r_pricewar|rival||rand:-0.08:2|crow|5|Crowe's Curiosities Declares a Price War|Crowe'un Tuhaflıkları Fiyat Savaşı İlan Etti|Basil slashes prices with a theatrical pair of golden scissors.|Basil fiyatları teatral bir altın makasla kırpıyor.
r_fakescandal|rival||rand:-0.10:1|crow|7|Fake Antique Scandal Rocks the Street|Sahte Antika Skandalı Çarşıyı Salladı|A "Viking smartphone" was traced to Basil's back room. He calls it "experimental history".|Bir "Viking akıllı telefonu" Basil'in arka odasına kadar izlendi. O buna "deneysel tarih" diyor.
r_falsead|rival||rand:-0.06:2|crow|6|Crowe Runs Misleading Advertisement|Crowe Yanıltıcı Reklam Yayınladı|"Older than time itself!" Regulators disagree.|"Zamanın kendisinden bile eski!" Denetçiler aynı fikirde değil.
r_confusion|rival||rand:-0.05:1||6|Customers Confuse the Two Shops|Müşteriler İki Dükkânı Karıştırıyor|Basil's new sign looks suspiciously like yours.|Basil'in yeni tabelası şüpheli derecede seninkine benziyor.
r_lost|rival|free|rand:-0.05:1||8|Basil's Delivery Lost in 1850|Basil'in Teslimatı 1850'de Kayboldu|A crate of clocks is somewhere in Kansas. Basil is livid.|Bir sandık saat Kansas'ta bir yerlerde. Basil küplere biniyor.
r_auction|rival||rand:-0.07:2|crow|6|Basil Outbids Everyone at Auction|Basil Müzayedede Herkesi Geride Bıraktı|He bought a chair. He says it's "the chair".|Bir sandalye aldı. "O sandalye" olduğunu söylüyor.
r_duel|rival||rand:-0.06:2|crow|6|Collection Duel: Crowe Challenges the Town|Koleksiyon Düellosu: Crowe Kente Meydan Okudu|His display window now has a velvet rope and a tiny drum roll.|Vitrininde artık kadife bir kordon ve minik bir trampet var.
r_breakdown|rival|free|*:0.04:1||8|Crowe's Time Machine Breaks Down|Crowe'un Zaman Makinesi Bozuldu|Smoke, sparks and a very offended Basil. Shoppers wander your way.|Duman, kıvılcım ve çok alınmış bir Basil. Müşteriler senin tarafa kayıyor.
r_coop|rival|free|*:0.05:1||10|Shops Cooperate on a Charity Exhibit|Dükkânlar Hayır Sergisi İçin İşbirliği Yaptı|Basil donated a spoon. He wants credit for the spoon.|Basil bir kaşık bağışladı. Kaşık için takdir bekliyor.
r_discovery|rival||rand:-0.05:1|crow|6|Basil Claims a Breakthrough Discovery|Basil Çığır Açan Bir Keşif İddia Ediyor|"A Roman toaster!" It is a roof tile.|"Bir Roma tost makinesi!" Bir kiremit.
r_sign|rival|free|rand:0.06:1|crow|8|Crowe's Shop Sign Changes Every Hour|Crowe'un Tabelası Her Saat Değişiyor|Currently: "Crowe's Curious Crows". Customers are confused but amused.|Şu an: "Crowe'un Tuhaf Kargaları". Müşteriler şaşkın ama eğleniyor.
r_truce|rival||*:0.05:1||6|Basil Proposes a Friendly Truce|Basil Dostane Bir Ateşkes Öneriyor|He sent a fruit basket. Every fruit is from a different century.|Bir meyve sepeti gönderdi. Her meyve başka bir yüzyıldan.
st_buckley|story|s01|ww:0.25:3|carriage|99|Buckley Museum of the Wild West Opens|Buckley Vahşi Batı Müzesi Açıldı|The professor cut the ribbon with a lasso. Western pieces are the talk of the town.|Profesör kurdeleyi bir kementle kesti. Batı eserleri kentin gündeminde.
st_claudia|story|s04|rome:0.25:3|column|99|Claudia's Forum Restored Downtown|Claudia'nın Forumu Kent Merkezinde Restore Edildi|Debates now held in Latin on Thursdays. Roman relics boom.|Perşembeleri tartışmalar Latince yapılıyor. Roma kalıntıları patlamada.
st_bjorn|story|s05|viking:0.25:3|banner|99|Bjørn's Longship Docks in the Harbour|Bjørn'ün Uzun Gemisi Limana Yanaştı|It arrived from the year 950 with a sunburn. Norse goods sell out.|950 yılından güneş yanığıyla geldi. İskandinav ürünleri tükendi.
st_nadia|story|s07|egypt:0.25:3|pyramid|99|Dr. Karim's Discovery Makes Headlines|Dr. Karim'in Keşfi Manşetlerde|A tomb with a gift shop. Egyptian antiques are in demand.|Hediyelik eşya dükkânlı bir mezar. Mısır antikalarına talep var.
st_nova|story|s11|future:0.25:3|neon|99|Nova Vector Opens the Time Gate Exhibit|Nova Vector Zaman Kapısı Sergisini Açtı|Visitors from 2300 queue next to visitors from 1910.|2300'den gelen ziyaretçiler 1910'dan gelenlerin yanında sıraya girdi.
st_meridian|story|s13|*:0.10:2|holo|99|Time Police Thank Local Antique Dealer|Zaman Polisi Yerel Antikacıya Teşekkür Etti|"For services to the continuity of everything." Business is booming.|"Her şeyin sürekliliğine hizmetlerinden ötürü." İşler çok iyi.`;

  const list = [], byId = {}, en = {}, tr = {};
  RAW.trim().split('\n').forEach((l) => {
    const p = l.split('|');
    const fx = p[3] ? p[3].split(';').map((f) => { const q = f.split(':'); return { era: q[0], amt: +q[1], days: +q[2] }; }) : [];
    const ev = { id: p[0], type: p[1], trig: p[2] && p[2] !== 'free' ? p[2] : null, free: p[2] === 'free', fx, vis: p[4] || null, cd: +p[5] || 6 };
    list.push(ev); byId[ev.id] = ev;
    en['ev.' + ev.id] = p[6]; tr['ev.' + ev.id] = p[7]; en['ev.' + ev.id + '.b'] = p[8]; tr['ev.' + ev.id + '.b'] = p[9];
  });
  CS.i18n.add('en', en); CS.i18n.add('tr', tr);
  CS.EventsData = { list, byId };

  CS.RivalStrategies = {
    price_war: { rev: 1.1, aggr: 1, event: 'r_pricewar' },
    collector_hunt: { rev: 1.15, aggr: 0.6, event: 'r_auction' },
    advertisement: { rev: 1.25, aggr: 0.5, event: 'r_falsead' },
    luxury_focus: { rev: 1.2, aggr: 0.4, event: 'r_duel' },
    budget_deals: { rev: 1.05, aggr: 0.7, event: 'r_confusion' },
    research_investment: { rev: 0.9, aggr: 0.2, event: 'r_discovery' },
    false_history: { rev: 1.1, aggr: 1.2, event: 'r_fakescandal' },
    friendly_truce: { rev: 1.0, aggr: -0.5, event: 'r_truce' },
  };
})(typeof window !== 'undefined' ? window : globalThis);
