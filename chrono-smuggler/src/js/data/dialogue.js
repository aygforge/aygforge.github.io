/* Dialogue pools: customer archetype lines, Basil Crowe (100+ lines),
 * The Chrono Times fillers. All lines are original. Keys hold arrays. */
(function (G) {
  'use strict';
  const CS = G.CS;
  const en = {}, tr = {};
  const L = (key, e, t) => { en[key] = e; tr[key] = t; };

  /* ---- archetype greetings & offers ({item}, {price}) ---- */
  const ARCH = {
    collector: {
      greet: [['I collect the things other people forget. Show me something forgotten.', 'Başkalarının unuttuğu şeyleri toplarım. Bana unutulmuş bir şey göster.'],
        ['My cabinet has one empty shelf. I am here to fix that.', 'Vitrinimde tek bir boş raf kaldı. Onu doldurmaya geldim.'],
        ['Good day. I hear your stock changes every night.', 'İyi günler. Stoğunuzun her gece değiştiğini duydum.']],
      offer: [['That {item} would complete a set of mine. {price} coins.', 'Şu {item} bir setimi tamamlar. {price} coin.'],
        ['I can offer {price} for the {item}. Collector\'s honour.', '{item} için {price} verebilirim. Koleksiyoncu sözü.'],
        ['{item}… yes. {price} coins, and I\'ll dust it myself.', '{item}… evet. {price} coin, tozunu da ben alırım.']],
    },
    historian: {
      greet: [['Every object is a footnote. I am writing the book.', 'Her nesne bir dipnottur. Ben kitabı yazıyorum.'],
        ['Fascinating little shop. The provenance must be… unusual.', 'Ne ilginç bir dükkân. Menşeleri… sıra dışı olmalı.'],
        ['I need a primary source. A real one, preferably.', 'Birincil bir kaynağa ihtiyacım var. Tercihen gerçek olanına.']],
      offer: [['The {item} is period-correct. I can justify {price} to my faculty.', '{item} döneme uygun. Fakülteme {price} coini açıklayabilirim.'],
        ['For research purposes: {price} coins for the {item}.', 'Araştırma amacıyla: {item} için {price} coin.'],
        ['I\'ll cite you in my paper. And pay {price} for the {item}.', 'Makalemde size atıf yaparım. Bir de {item} için {price} öderim.']],
    },
    haggler: {
      greet: [['Let\'s be honest: everything here is overpriced. Prove me wrong.', 'Dürüst olalım: buradaki her şey fazla pahalı. Aksini kanıtla.'],
        ['I never pay the first price. Or the second.', 'İlk fiyatı asla ödemem. İkinciyi de.'],
        ['Hello! I brought exact change. Very little of it.', 'Merhaba! Bozuk para getirdim. Çok az.']],
      offer: [['{price} for the {item}. It has a scratch. Somewhere. Probably.', '{item} için {price}. Bir çizik var. Bir yerde. Galiba.'],
        ['I\'ll do you a favour and take the {item} for {price}.', 'Sana iyilik yapıp {item}i {price} coine alayım.'],
        ['{price}. Final offer. Well — first final offer.', '{price}. Son teklif. Yani — ilk son teklif.']],
    },
    wealthy: {
      greet: [['Darling, I\'m bored. Sell me something that isn\'t.', 'Canım, sıkıldım. Bana sıkıcı olmayan bir şey sat.'],
        ['My chauffeur is circling the block. Let\'s be quick.', 'Şoförüm mahallede tur atıyor. Çabuk olalım.'],
        ['Money is no object. Taste, however, is.', 'Para sorun değil. Zevk ise sorun.']],
      offer: [['The {item} would look divine in the east wing. {price}.', '{item} doğu kanadında harika durur. {price}.'],
        ['{price} for the {item}. Don\'t make me count it.', '{item} için {price}. Saydırmayın bana.'],
        ['I\'ll take the {item}. {price}, and gift-wrap it.', '{item}i alıyorum. {price}, bir de hediye paketi.']],
    },
    techie: {
      greet: [['Your shop has a weird temporal signature. I love it.', 'Dükkânınızın tuhaf bir zamansal imzası var. Bayıldım.'],
        ['Do you have anything that blinks? Or should blink?', 'Yanıp sönen bir şeyiniz var mı? Ya da sönmesi gereken?'],
        ['I\'m here for the hardware. Future hardware, ideally.', 'Donanım için geldim. Tercihen gelecekten.']],
      offer: [['That {item}\'s firmware is ancient. Or not yet written. {price}.', 'O {item}in yazılımı çok eski. Ya da henüz yazılmadı. {price}.'],
        ['I can flash it at home. {price} coins for the {item}.', 'Evde güncellerim. {item} için {price} coin.'],
        ['{price} for the {item}. I\'ll void the warranty myself.', '{item} için {price}. Garantiyi kendim bozarım.']],
    },
    mystery: {
      greet: [['…', '…'],
        ['You did not see me come in. Good.', 'İçeri girdiğimi görmedin. Güzel.'],
        ['I was told to ask for the thing behind the thing.', 'Bana şeyin arkasındaki şeyi sormam söylendi.']],
      offer: [['The {item}. {price}. No receipt.', '{item}. {price}. Fiş yok.'],
        ['{price} for the {item}. Ask me nothing.', '{item} için {price}. Bana bir şey sorma.'],
        ['I have been sent for the {item}. {price} is what they gave me.', '{item} için gönderildim. Bana verdikleri {price}.']],
    },
    hasty: {
      greet: [['Hi-hello-quick-question — what\'s good?', 'Merhaba-çabucak-bir-soru — iyi ne var?'],
        ['Meter\'s running! Literally, I parked badly.', 'Saat işliyor! Gerçekten, kötü park ettim.'],
        ['Got five minutes. Make it four.', 'Beş dakikam var. Dört yapalım.']],
      offer: [['{item}, {price}, deal? Deal?', '{item}, {price}, anlaştık mı? Anlaştık mı?'],
        ['{price} for the {item} and I\'m gone.', '{item} için {price}, sonra yokum.'],
        ['I\'ll take the {item}. {price}. Go go go.', '{item}i alırım. {price}. Hadi hadi.']],
    },
    nostalgic: {
      greet: [['My grandmother had a shop like this. It smelled like this too.', 'Büyükannemin de böyle bir dükkânı vardı. Böyle de kokardı.'],
        ['Oh… things used to be made to last, didn\'t they?', 'Ah… eskiden her şey dayanıklı yapılırdı, değil mi?'],
        ['I\'m looking for a feeling, not an object. But an object helps.', 'Bir nesne değil, bir his arıyorum. Ama nesne yardımcı olur.']],
      offer: [['That {item} reminds me of summers. {price} coins?', 'O {item} bana yazları hatırlatıyor. {price} coin?'],
        ['I\'d give {price} for the {item}. For the memories.', '{item} için {price} veririm. Anılar için.'],
        ['{price}. The {item} deserves a warm home.', '{price}. {item} sıcak bir yuvayı hak ediyor.']],
    },
  };
  for (const a in ARCH) {
    for (const k in ARCH[a]) L('dlg.' + a + '.' + k, ARCH[a][k].map((p) => p[0]), ARCH[a][k].map((p) => p[1]));
  }

  /* ---- generic negotiation reactions ---- */
  L('dlg.accept', ['Pleasure doing business.', 'Wonderful. I\'ll treasure it.', 'Done! Wrap it up.', 'A fair deal. I\'ll be back.', 'Splendid.'],
    ['Sizinle iş yapmak bir zevkti.', 'Harika. Gözüm gibi bakacağım.', 'Tamam! Paketleyin.', 'Adil bir anlaşma. Yine gelirim.', 'Mükemmel.']);
  L('dlg.counterOk', ['Hm. Fine — {price} it is.', 'You drive a hard bargain. {price}.', 'Alright, alright. {price}.', 'I suppose it\'s worth {price}.'],
    ['Hmm. Peki — {price} olsun.', 'Sıkı pazarlık yapıyorsun. {price}.', 'Tamam, tamam. {price}.', 'Sanırım {price} eder.']);
  L('dlg.raise', ['Too much. But I could go to {price}.', 'Let\'s meet halfway: {price}.', 'I can stretch to {price}.', 'How about {price}?'],
    ['Çok fazla. Ama {price}e çıkabilirim.', 'Ortada buluşalım: {price}.', '{price}e kadar zorlayabilirim.', '{price} nasıl?']);
  L('dlg.final', ['{price}. That\'s truly all I have.', 'I can\'t go higher than {price}.', '{price} — my last word.'],
    ['{price}. Gerçekten bütün param bu.', '{price}den yukarı çıkamam.', '{price} — son sözüm.']);
  L('dlg.greedy', ['Are you joking? That\'s robbery!', 'For that price I\'d want the whole shop.', 'My patience has a price too, you know.'],
    ['Şaka mı yapıyorsun? Bu soygun!', 'O fiyata bütün dükkânı isterim.', 'Benim sabrımın da bir fiyatı var, biliyorsun.']);
  L('dlg.leave', ['Forget it. I\'m leaving.', 'Good day — elsewhere.', 'I\'ll try Basil Crowe\'s shop. Hmph.'],
    ['Boş ver. Gidiyorum.', 'İyi günler — başka yerde.', 'Basil Crowe\'un dükkânına bakacağım. Hıh.']);
  L('dlg.reject', ['Oh. Another time, then.', 'Not for sale? Pity.', 'I understand. Goodbye.'],
    ['Ah. Başka zaman o hâlde.', 'Satılık değil mi? Yazık.', 'Anlıyorum. Hoşça kalın.']);
  L('dlg.altYes', ['Ooh, now that\'s interesting. {price} for it?', 'Hm! I hadn\'t considered that. {price}.', 'Better! I\'d pay {price}.'],
    ['Ooo, işte bu ilginç. Ona {price}?', 'Hm! Bunu düşünmemiştim. {price}.', 'Daha iyi! {price} öderim.']);
  L('dlg.altNo', ['That\'s not really my thing.', 'Hmm, no. Anything else?', 'I\'ll pass on that one.'],
    ['Pek bana göre değil.', 'Hmm, yok. Başka?', 'Onu geçeyim.']);
  L('dlg.browse', ['Hmm, your shelves are rather empty today.', 'Nothing for me today. Restock soon!'],
    ['Hmm, rafların bugün epey boş.', 'Bugün bana göre bir şey yok. Yakında doldur!']);
  L('dlg.returning', ['Back again! You treated me well last time.', 'Me again — I trust your taste.', 'Hello again, friend.'],
    ['Yine ben! Geçen sefer bana iyi davrandın.', 'Yine ben — zevkine güvenirim.', 'Tekrar merhaba, dostum.']);
  L('dlg.closed', ['Closing already? Oh well.'], ['Kapatıyor musun? Neyse.']);

  /* ---- Basil Crowe (rival) ---- */
  const strat = {
    price_war: [['Prices at Crowe\'s Curiosities are now so low, even I\'m nervous.', 'Crowe\'s Curiosities\'de fiyatlar o kadar düştü ki ben bile tedirginim.'],
      ['A price war? Darling, I prefer to call it a "generosity offensive".', 'Fiyat savaşı mı? Ben ona "cömertlik taarruzu" diyorum, canım.'],
      ['Half price on all Western wares. Your move, shopkeeper.', 'Tüm Batı mallarında yarı fiyat. Sıra sende, dükkâncı.']],
    collector_hunt: [['I\'ve hired three collectors to sniff out every Rare in town.', 'Kentteki her Rare\'i koklamaları için üç koleksiyoncu tuttum.'],
      ['If it\'s Rare, it\'s mine. Eventually. Legally. Mostly.', 'Rare ise benimdir. Er geç. Yasal yoldan. Çoğunlukla.'],
      ['My vault has room for exactly everything you own.', 'Kasamda tam olarak senin sahip olduğun her şeye yer var.']],
    advertisement: [['Have you seen my billboard? It has my best side. Both of them.', 'İlan panomu gördün mü? En iyi profilim var. İkisi birden.'],
      ['"Crowe\'s: Antiques Without the Awkward Time Travel." Catchy, no?', '"Crowe\'s: Tuhaf Zaman Yolculuğu Olmadan Antika." Akılda kalıcı, değil mi?'],
      ['I\'ve bought every radio slot until Thursday. Enjoy the silence.', 'Perşembeye kadar bütün radyo kuşaklarını aldım. Sessizliğin tadını çıkar.']],
    luxury_focus: [['I am going upmarket. Velvet ropes. A doorman named Gerald.', 'Lüks segmente geçiyorum. Kadife kordonlar. Gerald adında bir kapıcı.'],
      ['Only Rare and finer at Crowe\'s now. Commons are for… other shops.', 'Crowe\'s\'ta artık yalnızca Rare ve üstü. Common\'lar… diğer dükkânlar için.'],
      ['My new display case is bulletproof. And smug.', 'Yeni vitrinim kurşun geçirmez. Ve kendini beğenmiş.']],
    budget_deals: [['Bargain bins! Bargain bins for everyone!', 'İndirim sepetleri! Herkese indirim sepeti!'],
      ['Buy two rusty things, get a third rusty thing free.', 'İki paslı şey al, üçüncü paslı şey bedava.'],
      ['Volume, my friend. Volume is the soul of commerce.', 'Hacim, dostum. Hacim ticaretin ruhudur.']],
    research_investment: [['I\'m investing in research. Very scientific. Lots of goggles.', 'Araştırmaya yatırım yapıyorum. Çok bilimsel. Bol gözlüklü.'],
      ['My lab assistant says we\'re "close". Close to what, he won\'t say.', 'Laboratuvar asistanım "yaklaştık" diyor. Neye yaklaştığımızı söylemiyor.'],
      ['Soon, Crowe\'s will open its own rift. Probably. Maybe a small one.', 'Yakında Crowe\'s kendi yarığını açacak. Muhtemelen. Belki küçük bir tane.']],
    false_history: [['I may have slightly embellished some provenance. History is a draft.', 'Bazı menşeleri biraz süslemiş olabilirim. Tarih bir taslaktır.'],
      ['This spoon belonged to Napoleon. Probably. A Napoleon.', 'Bu kaşık Napolyon\'undu. Muhtemelen. Bir Napolyon\'un.'],
      ['Certificates of authenticity, freshly printed, still warm.', 'Orijinallik sertifikaları, taze basılmış, hâlâ sıcak.']],
    friendly_truce: [['Let\'s not fight this week. I\'ve brought biscuits. They\'re antiques.', 'Bu hafta kavga etmeyelim. Bisküvi getirdim. Antika.'],
      ['A truce, shopkeeper. Even rivals need a day off.', 'Ateşkes, dükkâncı. Rakiplerin de tatile ihtiyacı var.'],
      ['I\'ll send customers your way. Don\'t tell anyone I\'m nice.', 'Sana müşteri yollayacağım. İyi biri olduğumu kimseye söyleme.']],
  };
  for (const s in strat) L('basil.strat.' + s, strat[s].map((p) => p[0]), strat[s].map((p) => p[1]));
  L('basil.win', ['Another week, another trophy for Crowe\'s. I\'m running out of shelf space.', 'Don\'t feel bad. Losing to me is a privilege.',
    'Victory tastes like old money and fresh polish.', 'Better luck next week. Not too much better, though.', 'I\'d send you flowers, but they\'d be antiques and you\'d sell them.',
    'Numbers don\'t lie. Mine, especially, are very honest numbers.', 'Crowe\'s wins! Please hold your applause. No, really, hold it.', 'Ah, the sweet sound of a cash register — mine.'],
  ['Bir hafta daha, Crowe\'s\'a bir kupa daha. Raf yerim tükeniyor.', 'Üzülme. Bana kaybetmek bir ayrıcalıktır.',
    'Zafer eski para ve taze cila tadında.', 'Gelecek hafta bol şans. Çok bol değil ama.', 'Sana çiçek yollardım ama antika olurlardı ve satardın.',
    'Rakamlar yalan söylemez. Özellikle benimkiler çok dürüst rakamlardır.', 'Crowe\'s kazandı! Lütfen alkışlarınızı tutun. Hayır, cidden tutun.', 'Ah, yazar kasanın tatlı sesi — benimkinin.']);
  L('basil.lose', ['A fluke. A statistical hiccup. A temporal anomaly, surely.', 'Enjoy it. I\'m already plotting.', 'You won? I demand a recount. With a different abacus.',
    'Fine. FINE. Take your little trophy.', 'I let you win. For morale. Yours.', 'My accountant has fainted. Thank you very much.',
    'Next week, shopkeeper. Next week I bring the good brooch.', 'Hmph. Even the ravens are laughing at me.'],
  ['Tesadüf. İstatistiksel bir hıçkırık. Zamansal bir anomali, kesin.', 'Tadını çıkar. Ben şimdiden plan kuruyorum.', 'Kazandın mı? Yeniden sayım istiyorum. Başka bir abaküsle.',
    'Peki. PEKİ. Al küçük kupanı.', 'Kazanmana izin verdim. Moral için. Senin moralin.', 'Muhasebecim bayıldı. Çok teşekkürler.',
    'Gelecek hafta, dükkâncı. Gelecek hafta iyi broşu getiriyorum.', 'Hıh. Kuzgunlar bile bana gülüyor.']);
  L('basil.level', ['Crowe\'s Curiosities has expanded! A second floor. With stairs.', 'New display cases. Mahogany. You wouldn\'t understand.',
    'I\'ve hired an assistant. He\'s mostly moustache, but he\'s loyal.', 'My shop now has a fountain. Indoors. It\'s a statement.',
    'Crowe\'s just bought the building next door. And its pigeons.', 'Behold: the Crowe Grand Emporium. Try to keep up.'],
  ['Crowe\'s Curiosities büyüdü! İkinci kat. Merdivenli.', 'Yeni vitrinler. Maun. Sen anlamazsın.',
    'Bir asistan tuttum. Çoğu bıyık ama sadık.', 'Dükkânımda artık bir fıskiye var. İçeride. Bir duruş bu.',
    'Crowe\'s yan binayı satın aldı. Güvercinleriyle birlikte.', 'İşte: Crowe Büyük Mağazası. Yetişmeye çalış.']);
  L('basil.taunt', ['Lovely weather for selling antiques. At my shop.', 'I hear your horseshoe is still on the shelf. Poor thing.', 'Time is money, shopkeeper. And I have more of both.',
    'My window display made a tourist cry. Happy tears, I assume.', 'Is that a crack in your sign, or a design choice?', 'Rumour says you dig through time for your stock. How… manual.',
    'I polish my brass every morning. Metaphorically and literally.', 'Customers keep asking me where the "other shop" is. I point vaguely.', 'You have charm. I have inventory.',
    'A word of advice: never sell a clock at midnight. Bad luck. For you.', 'My cat has better taste than half your customers. She\'s also a customer.', 'I bought a time machine once. It was a toaster. Still a great toaster.',
    'Your counter is very… rustic. Is that the word? Let\'s say rustic.', 'Even my mistakes are collectible.', 'I\'ve framed my first coin. You should frame yours while you still have it.',
    'Every great shop has a rival. You\'re welcome.', 'The trick, dear shopkeeper, is to look expensive.', 'I don\'t follow trends. Trends follow me, then I sell them.',
    'Busy morning? Mine too. Mostly counting.', 'If history repeats itself, I\'ll be selling it twice.', 'They say I\'m ruthless. I prefer "decisively charming".',
    'My shop smells of cedar and victory.', 'Remember: the customer is always right, unless they\'re in your shop.', 'Some collect antiques. I collect market share.'],
  ['Antika satmak için güzel bir hava. Benim dükkânımda.', 'At nalın hâlâ rafta duruyormuş. Zavallı şey.', 'Vakit nakittir, dükkâncı. Bende ikisi de daha çok.',
    'Vitrinim bir turisti ağlattı. Mutluluk gözyaşları herhâlde.', 'Tabelandaki çatlak mı o, yoksa tasarım tercihi mi?', 'Stoğunu zamanın içinde kazarak bulduğunu söylüyorlar. Ne kadar… elle.',
    'Pirinçlerimi her sabah parlatırım. Mecazen ve gerçekten.', 'Müşteriler bana sürekli "öbür dükkânın" nerede olduğunu soruyor. Belirsizce işaret ediyorum.', 'Sende çekicilik var. Bende stok.',
    'Bir tavsiye: gece yarısı asla saat satma. Uğursuzluk getirir. Sana.', 'Kedimin zevki müşterilerinin yarısından iyi. O da müşteri zaten.', 'Bir kez zaman makinesi aldım. Ekmek kızartma makinesiydi. Hâlâ harika bir makine.',
    'Tezgâhın çok… rustik. Doğru kelime bu mu? Rustik diyelim.', 'Benim hatalarım bile koleksiyonluk.', 'İlk coinimi çerçeveledim. Sen de hâlâ varken seninkini çerçevele.',
    'Her büyük dükkânın bir rakibi vardır. Rica ederim.', 'İşin sırrı, sevgili dükkâncı, pahalı görünmektir.', 'Ben trendleri takip etmem. Trendler beni takip eder, sonra onları satarım.',
    'Yoğun bir sabah mı? Benimki de. Çoğunlukla sayıyorum.', 'Tarih tekerrür ederse onu iki kez satarım.', 'Acımasız olduğumu söylüyorlar. Ben "kararlılıkla çekici" demeyi tercih ederim.',
    'Dükkânım sedir ve zafer kokuyor.', 'Unutma: müşteri her zaman haklıdır, senin dükkânında değilse.', 'Kimi antika toplar. Ben pazar payı toplarım.']);
  L('basil.truce', ['I\'ve sent you two of my nicer customers. Consider it a loan.', 'Truce or not, I\'m still watching your prices.',
    'If anyone asks, we hate each other. Publicly.', 'I fixed your doorbell while you were out. It plays my jingle now.',
    'Our feud is good for business. Let\'s keep it civil-ish.', 'Peace suits me. Briefly.'],
  ['Sana en kibar müşterilerimden ikisini yolladım. Borç say.', 'Ateşkes olsun ya da olmasın, fiyatlarını izliyorum.',
    'Biri sorarsa birbirimizden nefret ediyoruz. Herkesin önünde.', 'Sen yokken kapı zilini tamir ettim. Artık benim reklam müziğimi çalıyor.',
    'Rekabetimiz işe yarıyor. Medeni sayılır şekilde sürdürelim.', 'Barış bana yakışıyor. Kısa süreliğine.']);
  L('basil.cameo', ['Just browsing. Purely professional curiosity.', 'So THIS is where the magic happens. Cosy. Small. Cosy.',
    'Don\'t mind me. I\'m only memorising your prices.', 'Nice place. I\'d buy it, but I already have a better one.',
    'I came to see if the rumours were true. Your shop does smell of ozone.', 'Lovely shelf. Shame about what\'s on it.',
    'I wanted to wish you luck. In a competitive, slightly menacing way.', 'Your customers seem happy. Unsettling.',
    'Is that a temporal scorch mark on the floor? Charming.', 'I bring greetings from Crowe\'s Curiosities. And a coupon. For my shop.',
    'Mind if I look at your claw? No? Pity.', 'One day, we\'ll laugh about this. Mostly me.'],
  ['Sadece bakıyorum. Tamamen mesleki merak.', 'Demek sihir BURADA oluyor. Sıcacık. Küçük. Sıcacık.',
    'Bana aldırma. Sadece fiyatlarını ezberliyorum.', 'Güzel yer. Alırdım ama daha iyisi zaten bende var.',
    'Söylentiler doğru mu diye bakmaya geldim. Dükkânın gerçekten ozon kokuyor.', 'Güzel raf. Üstündekiler yazık.',
    'Sana bol şans dilemek istedim. Rekabetçi, biraz da tehditkâr bir şekilde.', 'Müşterilerin mutlu görünüyor. Rahatsız edici.',
    'Yerdeki zamansal yanık izi mi? Sevimli.', 'Crowe\'s Curiosities\'den selamlar. Bir de kupon. Benim dükkânım için.',
    'Kıskacına bakabilir miyim? Hayır mı? Yazık.', 'Bir gün buna güleceğiz. Çoğunlukla ben.']);
  L('basil.bye', ['Toodle-oo. Mind the time.', 'Until next week, shopkeeper.', 'Ta-ta. Don\'t sell anything I\'d want.',
    'I\'ll see myself out. Through the expensive door.', 'Farewell! Your bell is out of tune, by the way.', 'Off I go. Crowe\'s doesn\'t run itself. Gerald runs it.'],
  ['Hoşça kal. Zamana dikkat et.', 'Gelecek haftaya dek, dükkâncı.', 'Görüşürüz. İsteyeceğim bir şeyi satma.',
    'Kendim çıkarım. Pahalı kapıdan.', 'Elveda! Bu arada zilin akort dışı.', 'Gidiyorum. Crowe\'s kendi kendine dönmüyor. Gerald döndürüyor.']);
  L('basil.streak', ['Three weeks in a row? I\'m starting to take you seriously. Starting.', 'Alright, you have my full attention. Mostly.',
    'I\'ve put your portrait on my dartboard. It\'s a compliment.', 'My aggressive phase begins now. Prepare your shelves.',
    'You keep winning. I keep raising my game. Lovely cycle.', 'I respect you. Don\'t quote me.'],
  ['Üç hafta üst üste mi? Seni ciddiye almaya başlıyorum. Başlıyorum.', 'Tamam, tüm dikkatim sende. Çoğunlukla.',
    'Portreni dart tahtama astım. Bu bir iltifat.', 'Saldırgan dönemim şimdi başlıyor. Raflarını hazırla.',
    'Sen kazanıyorsun, ben oyunumu yükseltiyorum. Güzel bir döngü.', 'Sana saygı duyuyorum. Benden alıntı yapma.']);
  L('basil.endgame', ['You\'ve built something remarkable. I hate it. I admire it. I hate admiring it.',
    'The Chrono Exchange, the Eternity Claw… fine. You\'re a legend. A very annoying legend.',
    'Let\'s keep competing forever. It\'s the only thing that keeps me young.', 'Someday they\'ll put us both in a museum. Your wing will be smaller.'],
  ['Olağanüstü bir şey inşa ettin. Nefret ediyorum. Hayranım. Hayran olmaktan nefret ediyorum.',
    'Krono Borsası, Eternity Claw… peki. Sen bir efsanesin. Çok sinir bozucu bir efsane.',
    'Sonsuza dek yarışalım. Beni genç tutan tek şey bu.', 'Bir gün ikimizi de müzeye koyacaklar. Senin kanadın daha küçük olacak.']);

  /* ---- Chrono Times fillers / small columns ---- */
  L('news.filler', ['Local Cat Elected Honorary Clock-Winder', 'Bakery Sells "Yesterday\'s Bread" at Tomorrow\'s Prices', 'Town Council Debates Whether Thursday Is Necessary',
    'Lost Umbrella Returns After 40 Years, Asks for Its Old Job Back', 'Pigeon Union Demands Better Statues', 'Bridge Repainted the Same Colour, Celebrated Anyway',
    'Man Insists He Has Already Read Today\'s Paper', 'Chess Club Match Ends in a Draw After Nine Days', 'Fountain Coins Appraised: Mostly Buttons',
    'Library Late Fee Waived for Book Returned From the Future', 'Annual Moustache Parade Postponed Due to Wind', 'Tea Shop Introduces "Time-Steeped" Blend; Nobody Can Taste the Difference'],
  ['Mahalle Kedisi Fahri Saat Kurucusu Seçildi', 'Fırın "Dünün Ekmeğini" Yarının Fiyatına Satıyor', 'Belediye Meclisi Perşembenin Gerekli Olup Olmadığını Tartışıyor',
    'Kayıp Şemsiye 40 Yıl Sonra Döndü, Eski İşini Geri İstiyor', 'Güvercin Sendikası Daha İyi Heykeller İstiyor', 'Köprü Aynı Renge Boyandı, Yine de Kutlandı',
    'Adam Bugünün Gazetesini Zaten Okuduğunu İddia Ediyor', 'Satranç Kulübü Maçı Dokuz Gün Sonra Beraberlikle Bitti', 'Fıskiyedeki Paralar Değerlendirildi: Çoğu Düğme',
    'Gelecekten İade Edilen Kitaba Gecikme Cezası Uygulanmadı', 'Yıllık Bıyık Geçidi Rüzgâr Nedeniyle Ertelendi', 'Çaycı "Zamanda Demlenmiş" Harmanı Tanıttı; Kimse Farkı Anlamıyor']);
  L('news.quiet', ['A quiet morning. The market holds steady.', 'Nothing unusual today — which, in this town, is unusual.'],
    ['Sakin bir sabah. Piyasa dengede.', 'Bugün olağandışı bir şey yok — ki bu kasabada bu olağandışı.']);

  CS.i18n.add('en', en); CS.i18n.add('tr', tr);
})(typeof window !== 'undefined' ? window : globalThis);
