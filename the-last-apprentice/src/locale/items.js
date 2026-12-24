import { GEAR_TYPES } from '../data/gear.js';
const EN = `Rustless Blade|Hedge Bow|Ashwood Rod|Road Buckler|Apprentice Sigil|Linen Hood|Wayfarer Coat|Trail Leggings|Hide Boots|Edrin's Token|Copper Band
Ashen Blade|Ember Bow|Cinder Staff|Kiln Guard|Flame Lens|Soot Helm|Charcoal Vest|Furnace Greaves|Coal Treads|Cinder Charm|Flame Band
Mire Fang|Reed Bow|Witchroot Cane|Reed Shield|Venom Vial|Bog Mask|Mosscoat|Fen Leggings|Wader Boots|Mire Talisman|Serpent Coil
Rime Saber|Silverwood Bow|Frost Staff|Ice Bulwark|Stag Crystal|Pine Helm|Fur Mantle|Rime Greaves|Snowstep Boots|Antler Charm|Glacier Ring
Stormsteel|Relay Bow|Thunder Rod|Brass Guard|Charged Capacitor|Copper Visor|Storm Mail|Wire Greaves|Windstep Boots|Spark Amulet|Storm Coil
Echo Saber|Veil Bow|Chapel Crozier|Reliquary Shield|Hollow Lantern|Scribe Hood|Bell Vestment|Crypt Greaves|Chapel Boots|Soul Reliquary|Silent Ring
Glass Edge|Witchhunter Bow|Mirror Scepter|Prism Aegis|Mirror Lens|Prism Crown|Reflection Robe|Shard Greaves|Glassstep Boots|Silver Echo|Mirror Band
Archivist's Blade|Seal Bow|Scholar's Staff|Archive Aegis|Forbidden Grimoire Focus|Ink Crown|Last Mantle|Seal Greaves|Archive Boots|Edrin's Seal|Unwritten Ring`.split('\n').map(l => l.split('|'));
const TR = `Passız Kılıç|Çit Yayı|Dişbudak Asa|Yol Kalkanı|Çırak Nişanı|Keten Başlık|Yolcu Ceketi|Patika Pantolonu|Deri Çizme|Edrin'in Jetonu|Bakır Halka
Küllü Kılıç|Kor Yayı|Köz Asası|Fırın Siperi|Alev Merceği|İs Miğferi|Kömür Yelek|Ocak Dizliği|Kömür Çizme|Köz Tılsımı|Alev Halkası
Balçık Dişi|Kamış Yay|Cadıkökü Değneği|Kamış Kalkan|Zehir Şişesi|Batak Maskesi|Yosun Palto|Sazlık Pantolonu|Su Çizmesi|Balçık Muskası|Yılan Sarmalı
Kırağı Palası|Gümüşdal Yay|Ayaz Asası|Buz Siperi|Geyik Kristali|Çam Miğfer|Kürk Pelerin|Kırağı Dizliği|Karadım Çizme|Boynuz Tılsım|Buzul Yüzük
Fırtına Çeliği|Röle Yayı|Gökgürültüsü Asası|Pirinç Siper|Yüklü Kondansatör|Bakır Siperlik|Fırtına Zırhı|Tel Dizlik|Rüzgâradım Çizme|Kıvılcım Muskası|Fırtına Sarmalı
Yankı Palası|Peçe Yayı|Şapel Asası|Emanet Kalkanı|Oyuk Fener|Kâtip Başlığı|Çan Cübbesi|Mahzen Dizliği|Şapel Çizmesi|Ruh Emaneti|Sessiz Yüzük
Cam Ağız|Cadı Avcısı Yayı|Ayna Asası|Prizma Kalkanı|Ayna Merceği|Prizma Tacı|Yansıma Cübbesi|Kırık Cam Dizlik|Camadım Çizme|Gümüş Yankı|Ayna Halkası
Archivist'in Kılıcı|Mühür Yayı|Bilgin Asası|Arşiv Kalkanı|Yasak Grimoire|Mürekkep Tacı|Son Pelerin|Mühür Dizliği|Arşiv Çizmesi|Edrin'in Mührü|Yazılmamış Yüzük`.split('\n').map(l => l.split('|'));
const o = {};
for (let r = 0; r < 8; r++) GEAR_TYPES.forEach((t, i) => { o['gear.r0' + (r + 1) + '_' + t] = [TR[r][i], EN[r][i]]; });
const im = (id, tr, en, dtr, den) => { o['imp.' + id] = [tr, en]; o['imp.' + id + '.d'] = [dtr, den]; };
im('ember', 'Kor', 'Ember', 'Vuruşlar %15 olasılıkla yakar.', 'Hits have a 15% chance to burn.');
im('frost', 'Ayaz', 'Frost', 'Vuruşlar %15 olasılıkla yavaşlatır.', 'Hits have a 15% chance to slow.');
im('venom', 'Zehirli', 'Venom', 'Vuruşlar %15 olasılıkla zehirler.', 'Hits have a 15% chance to poison.');
im('storm', 'Fırtına', 'Storm', 'Vuruşlar %12 olasılıkla şok bırakır.', 'Hits have a 12% chance to shock.');
im('silence', 'Susturan', 'Silence', 'Kritik vuruş düşman büyüsünü 0,5 sn geciktirir (5 sn bekleme).', 'Critical hits delay an enemy cast by 0.5s (5s cooldown).');
im('focus', 'Odak', 'Focus', 'Güç Patlaması 2 daha az MP harcar.', 'Power Blast costs 2 less MP.');
im('guard', 'Koruyan', 'Guard', 'Blok +5 puan.', 'Block +5 points.');
im('fleet', 'Çevik', 'Fleet', 'Hız +%4.', 'Haste +4%.');
im('vital', 'Dirençli', 'Vital', 'Azami HP +%6.', 'Max HP +6%.');
im('scholar', 'Bilgin', 'Scholar', 'Kazanılan XP +%8.', 'XP gained +8%.');
im('hunter', 'Avcı', 'Hunter', 'XP +%5 ve hedef eşya şansı +0,5 puan (en çok %10).', 'XP +5% and target drop chance +0.5 points (up to 10%).');
im('blood', 'Kanlı', 'Blood', 'Verdiğin hasarın %2’si kadar iyileşirsin.', 'Heal for 2% of the damage you deal.');
im('precision', 'Keskin', 'Precision', 'Kritik şansı +4 puan.', 'Critical chance +4 points.');
im('aegis', 'Siperli', 'Aegis', 'Koruma kalkanların +%10.', 'Your wards are 10% stronger.');
im('clean', 'Arı', 'Clean', 'Üzerindeki zehir %15 daha kısa sürer.', 'Poison on you lasts 15% less.');
im('thorns', 'Dikenli', 'Thorns', 'Blokladığında gelen hasarın %10’unu geri verir (en çok POW kadar).', 'Blocking returns 10% of the incoming hit (up to your POW).');
im('renewal', 'Yenileyen', 'Renewal', 'MP yenilenmesi +0,4/sn.', 'MP regeneration +0.4/s.');
im('echo', 'Yankılı', 'Echo', 'Büyüler %5 olasılıkla ücretsiz tekrarlanır (toplam en çok %20).', 'Spells have a 5% chance to repeat for free (20% cap in total).');
im('dread', 'Ürkütücü', 'Dread', 'Vuruşlar %12 olasılıkla lanetler.', 'Hits have a 12% chance to curse.');
im('haste', 'Aceleci', 'Haste', 'Saldırı hazırlığı %4 kısalır.', 'Attack charge is 4% shorter.');
im('fortitude', 'Metin', 'Fortitude', 'DEF +%6.', 'DEF +6%.');
im('resolve', 'Kararlı', 'Resolve', 'RES +%6.', 'RES +6%.');
im('ledger', 'Uğurlu Defter', 'Lucky Ledger', 'Kazanılan altın +%8.', 'Gold gained +8%.');
im('forbidden', 'Yasak', 'Forbidden', 'Elit düşmanlara hasar +%10. Yalnız Baskı III ve sonrasında elitlerden düşer.', 'Damage to elites +10%. Drops only from elites in Edition III and later.');
const it = (id, tr, en, dtr, den) => { o['item.' + id] = [tr, en]; o['item.' + id + '.d'] = [dtr, den]; };
it('potion_hp_s', 'Küçük HP İksiri', 'Small HP Potion', 'Azami HP’nin %25’ini geri verir.', 'Restores 25% of max HP.');
it('potion_hp_m', 'Orta HP İksiri', 'Medium HP Potion', 'Azami HP’nin %38’ini geri verir.', 'Restores 38% of max HP.');
it('potion_hp_g', 'Büyük HP İksiri', 'Greater HP Potion', 'Azami HP’nin %55’ini geri verir.', 'Restores 55% of max HP.');
it('potion_mp_s', 'Küçük MP İksiri', 'Small MP Potion', 'Azami MP’nin %30’unu geri verir.', 'Restores 30% of max MP.');
it('potion_mp_m', 'Orta MP İksiri', 'Medium MP Potion', 'Azami MP’nin %45’ini geri verir.', 'Restores 45% of max MP.');
it('potion_mp_g', 'Büyük MP İksiri', 'Greater MP Potion', 'Azami MP’nin %60’ını geri verir.', 'Restores 60% of max MP.');
it('potion_antidote', 'Panzehir', 'Antidote', 'Üzerindeki zehri siler. 2 yük zehirde kendiliğinden içilir.', 'Removes poison. Drunk automatically at 2 poison stacks.');
it('potion_ward', 'Koruma Toniği', 'Ward Tonic', 'Azami HP’nin %20’si kadar koruma kalkanı. Bosslarda kendiliğinden içilir.', 'A ward worth 20% of max HP. Drunk automatically against bosses.');
it('arrow_steel', 'Çelik Ok', 'Steel Arrow', 'Sade ve ucuz. Her yayın ekmeği.', 'Plain and cheap. The daily bread of every bow.');
it('arrow_barbed', 'Dikenli Ok', 'Barbed Arrow', '%18 olasılıkla kanatır.', '18% chance to cause bleeding.');
it('arrow_frost', 'Ayaz Oku', 'Frost Arrow', 'Ayaz hasarı verir, %15 olasılıkla yavaşlatır.', 'Deals frost damage, 15% chance to slow.');
it('arrow_fire', 'Kor Ok', 'Ember Arrow', 'Ateş hasarı verir, %15 olasılıkla yakar.', 'Deals fire damage, 15% chance to burn.');
it('arrow_pierce', 'Zırh Delen Ok', 'Piercing Arrow', 'Hedefin DEF değerinin %40’ını yok sayar.', 'Ignores 40% of the target’s DEF.');
it('arrow_venom', 'Zehirli Ok', 'Venom Arrow', 'Zehir hasarı verir, %20 olasılıkla zehirler.', 'Deals venom damage, 20% chance to poison.');
it('arrow_silver', 'Gümüş Ok', 'Silver Arrow', 'Gizemli ve ölümsüz düşmanlara %20 fazla hasar verir.', '20% more damage to arcane and undead foes.');
it('arrow_storm', 'Yıldırım Oku', 'Lightning Arrow', 'Şok hasarı verir, %15 olasılıkla şoklar.', 'Deals shock damage, 15% chance to shock.');
it('elixir_study', 'Çalışma İksiri', 'Study Elixir', '5 dakika savaş süresi boyunca XP +%10. Dövüş dışında kullanılır.', 'XP +10% for 5 minutes of combat time. Use it between fights.');
it('scroll_recovery', 'Toparlanma Parşömeni', 'Recovery Scroll', 'HP, MP ve ST’yi doldurur. Dövüş dışında, 60 sn bekleme.', 'Fully restores HP, MP and ST. Between fights only, 60s cooldown.');
[['road_herbs', 'Yol Otları', 'Road Herbs'], ['ash_essence', 'Kül Özü', 'Ash Essence'], ['bog_resin', 'Batak Reçinesi', 'Bog Resin'], ['frost_shard', 'Ayaz Kırığı', 'Frost Shard'], ['storm_coil', 'Fırtına Bobini', 'Storm Coil'], ['echo_dust', 'Yankı Tozu', 'Echo Dust'], ['mirror_splinter', 'Ayna Kıymığı', 'Mirror Splinter'], ['archive_ink', 'Arşiv Mürekkebi', 'Archive Ink']].forEach(([id, tr, en], i) => { o['item.mat_' + id] = [tr, en]; o['item.mat_' + id + '.d'] = [`${i + 1}. bölge ekipmanını +3 ve üstüne yükseltmek için kullanılır.`, `Used to upgrade region ${i + 1} gear to +3 and above.`]; });
export const LOC_ITEMS = o;
