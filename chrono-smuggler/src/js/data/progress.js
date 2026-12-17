/* 24 daily goal templates and 48 achievements (6 categories x 8). */
(function (G) {
  'use strict';
  const CS = G.CS;
  const nonRed = (d) => (d.zone && d.zone !== 'red' ? 1 : 0);
  CS.Goals = [
    { id: 'sell_n', ev: 'sale', n: [2, 3], coin: 10, per: 5, t: ['Sell {n} items', '{n} eşya sat'] },
    { id: 'earn', ev: 'sale', n: [40, 100], coin: 15, inc: (d) => d.price, t: ['Earn {n} coins from sales', 'Satışlardan {n} coin kazan'] },
    { id: 'counter', ev: 'sale', n: [1, 2], coin: 15, per: 5, inc: (d) => (d.how === 'counter' ? 1 : 0), t: ['Close {n} deals with a counter-offer', '{n} anlaşmayı karşı teklifle kapat'] },
    { id: 'flip', ev: 'sale', n: [1, 1], coin: 20, inc: (d) => (d.profit !== null && d.profit !== undefined && d.profit > 0 ? 1 : 0), t: ['Resell a bought item at a profit', 'Satın aldığın bir eşyayı kârla sat'] },
    { id: 'sell_unc', ev: 'sale', n: [1, 2], coin: 15, per: 8, inc: (d) => (d.rarity !== 'C' ? 1 : 0), t: ['Sell {n} Uncommon-or-better items', '{n} Uncommon veya daha iyi eşya sat'] },
    { id: 'sell_era', ev: 'sale', n: [1, 3], coin: 12, per: 6, era: true, inc: (d, g) => (d.era === g.era ? 1 : 0), t: ['Sell {n} items from {era}', '{era} döneminden {n} eşya sat'] },
    { id: 'fair', ev: 'sale', n: [1, 3], coin: 10, per: 6, inc: (d) => (d.price >= d.fair ? 1 : 0), t: ['Sell {n} items at or above market value', '{n} eşyayı piyasa değerinde veya üstünde sat'] },
    { id: 'serve', ev: 'serve', n: [3, 5], coin: 10, per: 4, t: ['Serve {n} customers', '{n} müşteriye hizmet ver'] },
    { id: 'capture', ev: 'capture', n: [2, 3], coin: 10, per: 4, inc: nonRed, t: ['Grab {n} objects in a rift', 'Yarıkta {n} nesne yakala'] },
    { id: 'green', ev: 'capture', n: [1, 2], coin: 10, per: 6, inc: (d) => (d.zone === 'green' ? 1 : 0), t: ['Make {n} perfect (green) grabs', '{n} kusursuz (yeşil) yakalama yap'] },
    { id: 'rare', ev: 'capture', n: [1, 1], coin: 30, inc: (d) => (nonRed(d) && ['R', 'A', 'E'].includes(d.rarity) ? 1 : 0), t: ['Grab a Rare-or-better object', 'Rare veya daha iyi bir nesne yakala'] },
    { id: 'newdisc', ev: 'capture', n: [1, 2], coin: 15, per: 8, inc: (d) => (d.isNew ? 1 : 0), t: ['Discover {n} new items', '{n} yeni eşya keşfet'] },
    { id: 'rift', ev: 'riftOpen', n: [1, 1], coin: 10, t: ['Open a rift tonight', 'Bu gece bir yarık aç'] },
    { id: 'rift_era', ev: 'riftOpen', n: [1, 1], coin: 15, era: true, inc: (d, g) => (d.era === g.era ? 1 : 0), t: ['Open a rift to {era}', '{era} dönemine bir yarık aç'] },
    { id: 'unstable', ev: 'riftOpen', n: [1, 1], coin: 30, req: (S) => CS.Game.riftTypeUnlocked(S, 'unstable'), inc: (d) => (d.type === 'unstable' ? 1 : 0), t: ['Brave an Unstable rift', 'Bir Unstable yarığa cesaret et'] },
    { id: 'restore', ev: 'restore', n: [1, 2], coin: 12, per: 6, req: (S) => S.shopLv >= 2, t: ['Restore {n} items', '{n} eşya restore et'] },
    { id: 'order', ev: 'order', n: [1, 1], coin: 25, req: (S) => S.orders.active.length > 0, t: ['Deliver an order', 'Bir sipariş teslim et'] },
    { id: 'rep', ev: 'rep', n: [2, 4], coin: 12, per: 4, inc: (d) => Math.max(0, d.n), t: ['Gain {n} reputation', '{n} itibar kazan'] },
    { id: 'discover', ev: 'discover', n: [1, 2], coin: 12, per: 8, t: ['Add {n} new entries to the Chronopedia', 'Chronopedia\'ya {n} yeni kayıt ekle'] },
    { id: 'story', ev: 'story', n: [1, 1], coin: 25, t: ['Advance a special customer\'s story', 'Bir özel müşterinin hikâyesini ilerlet'] },
    { id: 'buy', ev: 'purchase', n: [1, 2], coin: 10, per: 5, t: ['Buy {n} items from sellers', 'Satıcılardan {n} eşya al'] },
    { id: 'loot', ev: 'riftEnd', n: [25, 60], coin: 15, inc: (d) => d.value, t: ['Haul {n} coins of loot in one night', 'Bir gecede {n} coinlik ganimet topla'] },
    { id: 'perfect', ev: 'riftEnd', n: [1, 1], coin: 35, crystal: 1, inc: (d) => (d.perfect ? 1 : 0), t: ['Finish a rift with 3+ grabs, all green', '3+ yakalamalı, hepsi yeşil bir yarık bitir'] },
    { id: 'upgrade', ev: 'upgrade', n: [1, 1], coin: 20, req: (S) => S.shopLv < 6 || S.clawLv < 6, t: ['Buy an upgrade', 'Bir geliştirme satın al'] },
  ];

  const disc = (S) => Object.keys(S.disc).length;
  const seenType = (S, type) => Object.keys(S.events.seen).filter((id) => CS.EventsData.byId[id] && CS.EventsData.byId[id].type === type).length;
  const A = [
    // economy
    ['first_sale', 'eco', (S) => S.stats.sold >= 1, 10, 0, 'First Coin', 'İlk Kuruş', 'Make your first sale.', 'İlk satışını yap.'],
    ['sales_50', 'eco', (S) => S.stats.sold >= 50, 40, 1, 'Regular Trade', 'Düzenli Ticaret', 'Sell 50 items.', '50 eşya sat.'],
    ['sales_250', 'eco', (S) => S.stats.sold >= 250, 100, 2, 'Merchant Prince', 'Tüccar Prens', 'Sell 250 items.', '250 eşya sat.'],
    ['earn_1k', 'eco', (S) => S.stats.coinEarned >= 1000, 30, 1, 'Thousandaire', 'Binlik', 'Earn 1,000 coins in total.', 'Toplam 1.000 coin kazan.'],
    ['earn_10k', 'eco', (S) => S.stats.coinEarned >= 10000, 150, 3, 'Ten Thousand Ticks', 'On Bin Tik', 'Earn 10,000 coins in total.', 'Toplam 10.000 coin kazan.'],
    ['best_100', 'eco', (S) => S.stats.bestSale >= 100, 40, 1, 'Big Ticket', 'Büyük Bilet', 'Make a single sale of 100+ coins.', 'Tek seferde 100+ coinlik satış yap.'],
    ['buy_25', 'eco', (S) => S.stats.bought >= 25, 30, 1, 'Picker', 'Toplayıcı', 'Buy 25 items from sellers.', 'Satıcılardan 25 eşya al.'],
    ['restore_10', 'eco', (S) => S.stats.restored >= 10, 40, 1, 'Good as New', 'Yepyeni Gibi', 'Restore 10 items.', '10 eşya restore et.'],
    // claw
    ['first_rift', 'claw', (S) => S.stats.rifts >= 1, 10, 0, 'Through the Rift', 'Yarıktan Geçiş', 'Open your first rift.', 'İlk yarığını aç.'],
    ['rifts_25', 'claw', (S) => S.stats.rifts >= 25, 50, 1, 'Night Shift', 'Gece Vardiyası', 'Open 25 rifts.', '25 yarık aç.'],
    ['rifts_100', 'claw', (S) => S.stats.rifts >= 100, 150, 3, 'Rift Veteran', 'Yarık Gazisi', 'Open 100 rifts.', '100 yarık aç.'],
    ['green_100', 'claw', (S) => S.stats.green >= 100, 60, 1, 'Green Thumb', 'Yeşil Parmak', 'Make 100 green grabs.', '100 yeşil yakalama yap.'],
    ['streak_10', 'claw', (S) => S.stats.bestGreenStreak >= 10, 60, 1, 'In the Zone', 'Tam Odak', 'Make 10 green grabs in a row.', 'Arka arkaya 10 yeşil yakalama yap.'],
    ['perfect_rift', 'claw', (S) => S.stats.perfectRifts >= 1, 40, 1, 'Flawless Night', 'Kusursuz Gece', 'Finish a rift with 3+ grabs, all green.', '3+ yakalamalı, hepsi yeşil bir yarık bitir.'],
    ['unstable_10', 'claw', (S) => S.stats.unstable >= 10, 80, 2, 'Storm Chaser', 'Fırtına Avcısı', 'Brave 10 Unstable rifts.', '10 Unstable yarığa cesaret et.'],
    ['claw_max', 'claw', (S) => S.clawLv >= 6, 100, 2, 'Eternity in Hand', 'Avuçta Sonsuzluk', 'Build the Eternity Claw.', 'Eternity Claw\'u inşa et.'],
    // collection
    ['disc_25', 'col', (S) => disc(S) >= 25, 30, 1, 'Curious Mind', 'Meraklı Zihin', 'Discover 25 items.', '25 eşya keşfet.'],
    ['disc_100', 'col', (S) => disc(S) >= 100, 80, 2, 'Archivist', 'Arşivci', 'Discover 100 items.', '100 eşya keşfet.'],
    ['disc_200', 'col', (S) => disc(S) >= 200, 150, 3, 'Living Museum', 'Yaşayan Müze', 'Discover 200 items.', '200 eşya keşfet.'],
    ['disc_270', 'col', (S) => disc(S) >= 270, 400, 6, 'The Complete Chronopedia', 'Eksiksiz Chronopedia', 'Discover all 270 items.', '270 eşyanın hepsini keşfet.'],
    ['art_1', 'col', (S) => CS.Items.artifacts().some((x) => S.disc[x.id]), 40, 1, 'Touched by Legend', 'Efsaneye Dokunuş', 'Discover an Artifact.', 'Bir Artifact keşfet.'],
    ['art_18', 'col', (S) => CS.Items.artifacts().every((x) => S.disc[x.id]), 300, 5, 'Keeper of Legends', 'Efsanelerin Bekçisi', 'Discover all 18 Artifacts.', '18 Artifact\'ın hepsini keşfet.'],
    ['egg_10', 'col', (S) => CS.Items.eggs().filter((x) => S.disc[x.id]).length >= 10, 80, 2, 'Egg Hunter', 'Yumurta Avcısı', 'Discover 10 Easter Eggs.', '10 Easter Egg keşfet.'],
    ['era_full', 'col', (S) => CS.ERAS.some((e) => CS.Game.eraDiscovered(S, e) >= 40), 120, 3, 'Era Complete', 'Dönem Tamam', 'Discover every item of one era.', 'Bir dönemin tüm eşyalarını keşfet.'],
    // customers
    ['served_50', 'cust', (S) => S.stats.served >= 50, 30, 1, 'Open for Business', 'İşe Açığız', 'Serve 50 customers.', '50 müşteriye hizmet ver.'],
    ['served_300', 'cust', (S) => S.stats.served >= 300, 120, 2, 'Pillar of the Street', 'Çarşının Direği', 'Serve 300 customers.', '300 müşteriye hizmet ver.'],
    ['counter_25', 'cust', (S) => S.stats.counterSales >= 25, 60, 1, 'Silver Tongue', 'Tatlı Dil', 'Close 25 deals with counter-offers.', '25 anlaşmayı karşı teklifle kapat.'],
    ['alt_10', 'cust', (S) => S.stats.altSales >= 10, 60, 1, 'Have You Considered…', 'Şuna da Baktınız mı…', 'Sell 10 suggested alternatives.', '10 alternatif öneriyi sat.'],
    ['rep_50', 'cust', (S) => S.rep >= 50, 50, 1, 'Respected Dealer', 'Saygın Satıcı', 'Reach 50 reputation.', '50 itibara ulaş.'],
    ['rep_100', 'cust', (S) => S.rep >= 100, 150, 3, 'Legend of the Street', 'Çarşının Efsanesi', 'Reach 100 reputation.', '100 itibara ulaş.'],
    ['story_1', 'cust', (S) => S.stats.storyStages >= 1, 20, 1, 'A Story Begins', 'Bir Hikâye Başlıyor', 'Complete a story stage.', 'Bir hikâye aşamasını tamamla.'],
    ['stories_20', 'cust', (S) => S.stats.storiesDone >= 20, 300, 5, 'Keeper of Tales', 'Hikâyelerin Bekçisi', 'Complete all 20 special stories.', '20 özel hikâyenin hepsini tamamla.'],
    // paradox
    ['par_1', 'par', (S) => Object.keys(S.events.seen).length >= 1, 15, 0, 'Something Changed', 'Bir Şey Değişti', 'Witness your first world event.', 'İlk dünya olayına tanık ol.'],
    ['par_10', 'par', (S) => Object.keys(S.events.seen).length >= 10, 40, 1, 'Ripple Effect', 'Dalga Etkisi', 'Witness 10 world events.', '10 dünya olayına tanık ol.'],
    ['par_30', 'par', (S) => Object.keys(S.events.seen).length >= 30, 100, 2, 'Butterfly Wings', 'Kelebek Kanatları', 'Witness 30 world events.', '30 dünya olayına tanık ol.'],
    ['par_60', 'par', (S) => Object.keys(S.events.seen).length >= 60, 300, 5, 'Master of Paradox', 'Paradoks Ustası', 'Witness all 60 world events.', '60 dünya olayının hepsine tanık ol.'],
    ['par_art6', 'par', (S) => seenType(S, 'artifact') >= 6, 80, 2, 'History Rewritten', 'Yeniden Yazılan Tarih', 'Trigger 6 Artifact paradoxes.', '6 Artifact paradoksu tetikle.'],
    ['par_story3', 'par', (S) => seenType(S, 'story') >= 3, 80, 2, 'Making Headlines', 'Manşetlerde', 'Cause 3 story world events.', '3 hikâye dünya olayına sebep ol.'],
    ['par_anom', 'par', (S) => seenType(S, 'anomaly') >= 12, 120, 2, 'Weird Weather', 'Tuhaf Hava', 'See all 12 temporal anomalies.', '12 zamansal anomalinin hepsini gör.'],
    ['par_rival6', 'par', (S) => seenType(S, 'rival') >= 6, 60, 1, 'Crowe Watcher', 'Crowe Gözlemcisi', 'See 6 rival events.', '6 rakip olayı gör.'],
    // career & rivalry
    ['shop_max', 'car', (S) => S.shopLv >= 6, 100, 2, 'Chrono Exchange', 'Krono Borsası', 'Upgrade your shop to level 6.', 'Dükkânını 6. seviyeye yükselt.'],
    ['eras_all', 'car', (S) => CS.ERAS.every((e) => S.research[e]), 150, 3, 'All of Time', 'Zamanın Tamamı', 'Research all six eras.', 'Altı dönemin hepsini araştır.'],
    ['endgame', 'car', (S) => !!S.flags.endgame, 200, 4, 'Endless Career', 'Sonsuz Kariyer', 'Reach the career milestone.', 'Kariyer dönüm noktasına ulaş.'],
    ['rival_1', 'car', (S) => S.stats.rivalWins >= 1, 30, 1, 'Ruffled Feathers', 'Kabarmış Tüyler', 'Win a weekly contest against Basil.', 'Basil\'e karşı bir haftalık yarışma kazan.'],
    ['rival_5', 'car', (S) => S.stats.rivalWins >= 5, 80, 2, 'Crowe\'s Nemesis', 'Crowe\'un Baş Düşmanı', 'Win 5 weekly contests.', '5 haftalık yarışma kazan.'],
    ['rival_25', 'car', (S) => S.stats.rivalWins >= 25, 250, 5, 'Undisputed', 'Tartışmasız', 'Win 25 weekly contests.', '25 haftalık yarışma kazan.'],
    ['orders_25', 'car', (S) => S.stats.ordersDone >= 25, 100, 2, 'Reliable Supplier', 'Güvenilir Tedarikçi', 'Deliver 25 orders.', '25 sipariş teslim et.'],
    ['day_100', 'car', (S) => S.day >= 100, 150, 3, 'A Hundred Days of Time', 'Yüz Günlük Zaman', 'Reach day 100.', '100. güne ulaş.'],
  ];
  CS.Achievements = A.map((a) => ({ id: a[0], cat: a[1], check: a[2], coin: Math.max(5, Math.round(a[3] * 0.2 / 5) * 5), crystal: a[4] >= 2 ? 1 : 0 }));
  const en = {}, tr = {};
  A.forEach((a) => { en['ach.' + a[0]] = a[5]; tr['ach.' + a[0]] = a[6]; en['ach.' + a[0] + '.d'] = a[7]; tr['ach.' + a[0] + '.d'] = a[8]; });
  CS.Goals.forEach((g) => { en['goal.' + g.id] = g.t[0]; tr['goal.' + g.id] = g.t[1]; });
  CS.i18n.add('en', en); CS.i18n.add('tr', tr);
})(typeof window !== 'undefined' ? window : globalThis);
