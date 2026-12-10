// data/enemies_ext.js — runtime profiles for Episodes 2–4 (Phase 06): MegaBoyBurger (BRG), Asabi Sushi (SUS),
// Dönerse Senindir (DON). Identity fields (id / name / role / arch) come verbatim from the canonical enemy catalog;
// everything else (AI, stats, attack profile, intro chapter, 3-letter short code) is added runtime data.
// Stats come from archetype templates × episode multipliers; `prof` holds per-enemy attack differences so no two
// enemies share an identical attack profile. `intro` = local chapter of first appearance in its district.
const T = {
  runner:   { hp: [26, 32, 38, 46], speed: 72, half: 7, act: 175, leash: 300, dmg: 8, range: 22, windup: 0.28, cd: 1.0, w: 22, h: 24 },
  swarm:    { hp: [24, 28, 34, 42], speed: 74, half: 5, act: 170, leash: 280, dmg: 4, range: 12, windup: 0, cd: 0.8, w: 16, h: 18 },
  imp:      { hp: [28, 34, 40, 48], speed: 54, half: 7, act: 185, leash: 300, dmg: 4, range: 150, windup: 0.4, cd: 2.6, w: 22, h: 24 },
  caster:   { hp: [30, 36, 44, 52], speed: 44, half: 7, act: 200, leash: 320, dmg: 7, range: 175, windup: 0.35, cd: 1.8, w: 22, h: 28 },
  tank:     { hp: [50, 56, 64, 74], speed: 30, half: 13, act: 160, leash: 240, dmg: 10, range: 16, windup: 0, cd: 1.0, w: 40, h: 34 },
  mimic:    { hp: [34, 38, 42, 50], speed: 62, half: 7, act: 64, leash: 260, dmg: 10, range: 20, windup: 0.5, cd: 1.1, w: 22, h: 22 },
  ranged:   { hp: [28, 34, 40, 48], speed: 50, half: 7, act: 195, leash: 320, dmg: 6, range: 190, windup: 0.45, cd: 1.6, w: 22, h: 26 },
  roller:   { hp: [36, 42, 50, 60], speed: 95, half: 8, act: 170, leash: 320, dmg: 9, range: 0, windup: 0.6, cd: 1.2, w: 24, h: 22 },
  trapper:  { hp: [30, 36, 42, 50], speed: 48, half: 7, act: 185, leash: 300, dmg: 5, range: 160, windup: 0.5, cd: 2.8, w: 24, h: 26 },
  knight:   { hp: [160, 170, 190, 230], speed: 44, half: 11, act: 210, leash: 340, dmg: 18, range: 32, windup: 0.6, cd: 1.4, w: 36, h: 42, elite: true },
  jugger:   { hp: [240, 250, 260, 280], speed: 26, half: 14, act: 220, leash: 320, dmg: 12, range: 34, windup: 0.8, cd: 3.4, w: 46, h: 46, elite: true },
  bruiser:  { hp: [36, 42, 50, 60], speed: 46, half: 8, act: 170, leash: 280, dmg: 14, range: 30, windup: 0.7, cd: 1.6, w: 26, h: 28 },
  warlock:  { hp: [150, 160, 180, 215], speed: 40, half: 10, act: 220, leash: 340, dmg: 11, range: 200, windup: 0.45, cd: 1.5, w: 30, h: 38, elite: true },
  assassin: { hp: [150, 165, 185, 220], speed: 60, half: 9, act: 210, leash: 340, dmg: 16, range: 30, windup: 0.7, cd: 3.0, w: 30, h: 36, elite: true },
};
const EP_MUL = { BRG: { hp: 1.15, dmg: 1.08 }, SUS: { hp: 1.3, dmg: 1.16 }, DON: { hp: 1.45, dmg: 1.24 },
  DES: { hp: 1.55, dmg: 1.28 }, PIZ: { hp: 1.65, dmg: 1.32 }, VEG: { hp: 1.75, dmg: 1.36 }, // Phase 07 multipliers: new design
  FSH: { hp: 1.85, dmg: 1.4 }, KUM: { hp: 1.95, dmg: 1.44 }, TAC: { hp: 2.05, dmg: 1.48 } }; // Phase 08 multipliers: new design
function mk(id, short, name, role, arch, ai, intro, prof, desc, tweak = {}) {
  const ep = id.slice(0, 3), t = T[tweak.tpl || ai], m = EP_MUL[ep];
  return Object.assign({ id, short, name, role, arch, ai, ep, intro, prof, desc }, t, {
    hp: t.hp.map(v => Math.round(v * m.hp * (tweak.hp || 1))), dmg: Math.round(t.dmg * m.dmg * (tweak.dmg || 1)), speed: Math.round(t.speed * (tweak.speed || 1)),
  }, tweak.extra || {});
}

export const ENEMY_EXT = [
  // ---- E02 MegaBoyBurger (BRG) ----
  mk('BRG_N_FryThief', 'FRY', 'Fry Thief', 'Normal', 'Runner', 'runner', 1, { lunge: 220 }, 'Patates çubuğu hırsızı. Hızlı yaklaşır, kısa bir atılımla vurur; yana kaçınca boşa düşer.'),
  mk('BRG_N_CheeseRaider', 'CHR', 'Cheese Raider', 'Normal', 'Swarm', 'swarm', 2, { wobble: 30 }, 'Peynir dilimi akıncıları. Küçük gruplar halinde dolanarak kuşatır.'),
  mk('BRG_N_SodaSprayer', 'SOD', 'Soda Sprayer', 'Normal', 'Ranged', 'ranged', 3, { n: 3, spread: 0.22, sp: 150, slow: 1.0, col: '#7fd0ff', keep: [110, 170] }, 'Gazoz bardağı. Mesafeyi korur, yavaşlatan üçlü köpük spreyi atar.'),
  mk('BRG_N_PickleRoller', 'PCK', 'Pickle Roller', 'Normal', 'Disruptor', 'roller', 4, { roll: 150, bounces: 3 }, 'Turşu dilimi. Hedefe nişan alıp duvarlardan seken bir yuvarlanma yapar; çizgiden çekil.'),
  mk('BRG_N_TrayTroll', 'TRY', 'Tray Troll', 'Normal', 'Disruptor', 'trapper', 5, { trap: 'grease', r: 22, dur: 5 }, 'Tepsi trolü. Önüne kaygan yağlı tepsiler fırlatıp rotayı yavaşlatır.'),
  mk('BRG_N_MayoBlop', 'MAY', 'Mayo Blop', 'Normal', 'Caster', 'caster', 6, { col: '#fff3c4', triple: 3 }, 'Mayonez damlası. Uzaktan mayonez topları atar; her üçüncüsü yelpaze.'),
  mk('BRG_N_NuggetNinja', 'NUG', 'Nugget Ninja', 'Normal', 'Runner', 'runner', 8, { lunge: 280, quick: true }, 'Nugget ninjası. Çok kısa hazırlıkla uzun atılım yapar.', { speed: 1.1 }),
  mk('BRG_E_SesameBruiser', 'SES', 'Sesame Bruiser', 'Elite', 'Bruiser', 'knight', 7, { lane: 210, stunWall: true }, 'Susamlı ekmek dövüşçüsü. Hücum şeridini işaretler; duvara çarparsa sersemler.'),
  mk('BRG_E_DeepFryJuggernaut', 'DFJ', 'Deep Fry Juggernaut', 'Elite', 'Tank', 'jugger', 10, { zone: 'oil', zones: 3 }, 'Kızartma kazanı devi. İşaretli alanlara kızgın yağ sıçratır — yağ kuryeyi ve paketi yakar.'),
  // ---- E03 Asabi Sushi (SUS) ----
  mk('SUS_N_GingerNinja', 'GIN', 'Ginger Ninja', 'Normal', 'Runner', 'runner', 1, { lunge: 240, quick: true }, 'Zencefil ninjası. Sessizce yaklaşır, keskin bir atılım yapar.'),
  mk('SUS_N_TempuraRoach', 'TMP', 'Tempura Roach', 'Normal', 'Swarm', 'swarm', 2, { wobble: 18 }, 'Tempura hamamböceği. Sıkı sürü halinde dar koridorları doldurur.', { speed: 1.08 }),
  mk('SUS_N_ChopstickBandit', 'CHP', 'Chopstick Bandit', 'Normal', 'Ranged', 'ranged', 3, { n: 1, spread: 0, sp: 250, col: '#d9a066', keep: [130, 190], pierceLine: true }, 'Yemek çubuğu haydudu. Uzaktan çok hızlı tek çubuk fırlatır.'),
  mk('SUS_N_WasabiWisp', 'WAS', 'Wasabi Wisp', 'Normal', 'Disruptor', 'imp', 4, { lob: 'wasabi', burn: 2 }, 'Wasabi ruhu. Önüne yakan ve yavaşlatan wasabi topakları atar.'),
  mk('SUS_N_SoySauceSlime', 'SOY', 'Soy Sauce Slime', 'Normal', 'Disruptor', 'trapper', 5, { trap: 'soy', r: 26, dur: 6, trail: true }, 'Soya sosu balçığı. Arkasında kaygan soya izi bırakır ve önüne sos dökümü atar.'),
  mk('SUS_N_MisoMonk', 'MIS', 'Miso Monk', 'Normal', 'Caster', 'caster', 6, { col: '#e8c38a', triple: 4, slowOrb: true }, 'Miso keşişi. Mesafe korur; her dördüncü atışı yavaşlatan dörtlü küre.'),
  mk('SUS_N_SushiRollGolem', 'SRG', 'Sushi Roll Golem', 'Normal', 'Tank', 'tank', 8, { shove: 1.3 }, 'Suşi rulo golemi. Yavaş ama çok dayanıklı; koridoru kapatır, temasla iter.', { hp: 1.1 }),
  mk('SUS_E_KatanaChef', 'KAT', 'Katana Chef', 'Elite', 'Bruiser', 'knight', 7, { lane: 240, slash: true }, 'Katana şefi. Uzun bir kesik hattı işaretler ve şimşek gibi geçer.'),
  mk('SUS_E_EelAssassin', 'EEL', 'Eel Assassin', 'Elite', 'Disruptor', 'assassin', 10, { blink: 70, poison: 3 }, 'Yılanbalığı suikastçısı. Hedef işaretler, arkana ışınlanıp zehirli darbe indirir.'),
  // ---- E04 Dönerse Senindir (DON) ----
  mk('DON_N_SumacSneak', 'SUM', 'Sumac Sneak', 'Normal', 'Runner', 'runner', 1, { lunge: 230 }, 'Sumak sinsisi. Yanlardan yaklaşıp hızlı atılım yapar.'),
  mk('DON_N_PitaPirate', 'PIT', 'Pita Pirate', 'Normal', 'Swarm', 'swarm', 2, { wobble: 36 }, 'Pide korsanları. Geniş daireler çizerek sarar.'),
  mk('DON_N_AyranSlosher', 'AYR', 'Ayran Slosher', 'Normal', 'Ranged', 'ranged', 3, { n: 1, spread: 0, sp: 120, r: 6, slow: 1.4, col: '#f4f8ff', keep: [100, 160] }, 'Ayran çalkalayıcı. Yavaş ama iri, yavaşlatan ayran dalgası atar.'),
  mk('DON_N_LavaLahmacunImp', 'LAV', 'Lava Lahmacun Imp', 'Normal', 'Disruptor', 'imp', 4, { lob: 'lava', burn: 4 }, 'Lav lahmacun cini. Kızgın lahmacun fırlatır; düştüğü yer bir süre yakar.'),
  mk('DON_N_OnionDjinn', 'ONY', 'Onion Djinn', 'Normal', 'Disruptor', 'trapper', 5, { trap: 'tear', r: 34, dur: 4.5 }, 'Soğan cini. Göz yakan soğan bulutları bırakır; bulutta hareket yavaşlar.'),
  mk('DON_N_YogurtSplash', 'YOG', 'Yogurt Splash', 'Normal', 'Ranged', 'ranged', 6, { n: 2, spread: 0.32, sp: 165, col: '#ffffff', keep: [110, 170] }, 'Yoğurt sıçratan. Çift yoğurt damlası atar.'),
  mk('DON_N_GarlicVampire', 'GRL', 'Garlic Vampire', 'Normal', 'Disruptor', 'mimic', 8, { leap: 0.45 }, 'Sarımsak vampiri. Sarımsak yığını gibi saklanır; yaklaşınca ünlemle sıçrar.'),
  mk('DON_E_UstaOcakbasi', 'UST', 'Usta Ocakbasi', 'Elite', 'Bruiser', 'knight', 7, { lane: 220, fire: true }, 'Ocakbaşı ustası. Şişlerle hücum hattı açar; duvara çarparsa sersemler.'),
  mk('DON_E_SpiceEnforcer', 'SPC', 'Spice Enforcer', 'Elite', 'Disruptor', 'assassin', 10, { blink: 80, slow: 1.4 }, 'Baharat tahsildarı. Işınlanıp baharat darbesiyle yavaşlatır.'),
  // ---- E05 Çok Şeker Patisserie (DES) — Phase 07, runtime data = new design ----
  mk('DES_N_JellyJester', 'JLY', 'Jelly Jester', 'Normal', 'Runner', 'runner', 1, { lunge: 250, quick: true }, 'Jöle soytarı. Zıplaya zıplaya yaklaşır, kısa hazırlıkla atılır.'),
  mk('DES_N_CandyGremlin', 'CGR', 'Candy Gremlin', 'Normal', 'Swarm', 'swarm', 2, { wobble: 22 }, 'Şeker gremlinleri. Küçük, hızlı sürüler; Gateau Queen bunları muhafız olarak çağırır.', { speed: 1.05 }),
  mk('DES_N_MacaronBomber', 'MAC', 'Macaron Bomber', 'Normal', 'Disruptor', 'imp', 3, { lob: 'macaron' }, 'Makaron bombacısı. Rotanın önüne patlayan makaronlar atar; isabet sert ama iz kısa sürer.'),
  mk('DES_N_DonutRoller', 'DNT', 'Donut Roller', 'Normal', 'Runner', 'roller', 4, { roll: 175, bounces: 2 }, 'Donut tekerleği. Nişan alıp hızla yuvarlanır, iki kez seker.'),
  mk('DES_N_ChocolateDripper', 'CHD', 'Chocolate Dripper', 'Normal', 'Disruptor', 'trapper', 5, { trap: 'choco', r: 26, dur: 5.5, trail: 'choco' }, 'Çikolata damlatan. Yapışkan çikolata izi bırakır, önüne çikolata dökümü atar.'),
  mk('DES_N_CupcakeCrab', 'CUP', 'Cupcake Crab', 'Normal', 'Bruiser', 'bruiser', 6, { r: 30 }, 'Cupcake yengeci. Kıskaçlarını kaldırıp geniş bir alana vurur; vuruştan sonra savunmasız.', { tpl: 'bruiser' }),
  mk('DES_N_SugarcubeGolem', 'SGC', 'Sugarcube Golem', 'Normal', 'Tank', 'tank', 8, { shove: 1.4 }, 'Kesme şeker golemi. Koridoru tıkar, temasla sertçe iter.', { hp: 1.05 }),
  mk('DES_E_PastryDuelist', 'PDU', 'Pastry Duelist', 'Elite', 'Bruiser', 'knight', 7, { lane: 230, riposte: true }, 'Hamur işi düellocusu. Şeridini işaretleyip kılıç gibi hücum eder; duvara çarparsa sersemler.'),
  mk('DES_E_CaramelCrusher', 'CCR', 'Caramel Crusher', 'Elite', 'Tank', 'jugger', 10, { zone: 'caramel', zones: 3 }, 'Karamel ezici. İşaretli alanlara kaynar karamel döker; karamel bir süre yapışkan kalır.'),
  // ---- E06 Ekşimaya (PIZ) ----
  mk('PIZ_N_PepperoniPiranha', 'PEP', 'Pepperoni Piranha', 'Normal', 'Runner', 'runner', 1, { lunge: 270 }, 'Sucuk pirana. Dişlerini gösterip uzun bir ısırık atılımı yapar.'),
  mk('PIZ_N_BasiliskLeaf', 'BAS', 'Basilisk Leaf', 'Normal', 'Swarm', 'swarm', 2, { wobble: 40 }, 'Fesleğen yaprakları. Geniş kavislerle süzülüp kuşatır.'),
  mk('PIZ_N_SliceShruken', 'SLC', 'Slice Shruken', 'Normal', 'Ranged', 'ranged', 3, { n: 3, spread: 0.45, sp: 200, col: '#f2c14e', keep: [120, 180] }, 'Pizza dilimi shurikeni. Geniş yelpazede üç dilim fırlatır.'),
  mk('PIZ_N_DoughDodger', 'DGH', 'Dough Dodger', 'Normal', 'Disruptor', 'mimic', 4, { leap: 0.5 }, 'Hamur kaçağı. Hamur topu gibi saklanır, yaklaşınca üstüne sıçrar.'),
  mk('PIZ_N_OliveGremlin', 'OLV', 'Olive Gremlin', 'Normal', 'Runner', 'runner', 5, { lunge: 200, quick: true }, 'Zeytin gremlini. Çok hızlı koşar, kısa ama sık atılır.', { speed: 1.15 }),
  mk('PIZ_N_CheeseStretch', 'CHS', 'Cheese Stretch', 'Normal', 'Bruiser', 'bruiser', 6, { r: 36 }, 'Uzayan peynir. Kollarını uzatıp çok geniş bir alana vurur.', { tpl: 'bruiser', hp: 1.08 }),
  mk('PIZ_N_AnchovyAssassin', 'ANC', 'Anchovy Assassin', 'Normal', 'Runner', 'runner', 8, { lunge: 320, quick: true }, 'Hamsi suikastçısı. Neredeyse hazırlıksız, çok uzun atılım.', { speed: 1.08, dmg: 1.1 }),
  mk('PIZ_E_PizzacutterKnight', 'PZK', 'Pizzacutter Knight', 'Elite', 'Bruiser', 'knight', 7, { lane: 260, wheel: true }, 'Pizza kesici şövalye. Uzun bir kesim hattı açar ve tekerlek gibi geçer.'),
  mk('PIZ_E_OvenBrute', 'OVB', 'Oven Brute', 'Elite', 'Tank', 'jugger', 10, { zone: 'oven', zones: 4 }, 'Fırın kabadayısı. Dört noktaya fırın alevi işaretler; alev kuryeyi ve paketi yakar.'),
  // ---- E07 Fazla Yeşil (VEG) ----
  mk('VEG_N_AvocadoBandit', 'AVO', 'Avocado Bandit', 'Normal', 'Runner', 'runner', 1, { lunge: 235 }, 'Avokado haydudu. Çekirdeğini kalkan gibi tutup atılır.'),
  mk('VEG_N_SeedSwarmPixie', 'SSP', 'Seed Swarm Pixie', 'Normal', 'Swarm', 'swarm', 2, { wobble: 34 }, 'Tohum perileri. Dağınık bulut halinde vızıldar.', { speed: 1.1 }),
  mk('VEG_N_CeleryStabber', 'CEL', 'Celery Stabber', 'Normal', 'Runner', 'runner', 3, { lunge: 300 }, 'Kereviz bıçakçısı. Uzun sapıyla uzaktan saplar.', { dmg: 1.1 }),
  mk('VEG_N_SmoothieSlime', 'SMO', 'Smoothie Slime', 'Normal', 'Disruptor', 'imp', 4, { lob: 'smoothie' }, 'Smoothie balçığı. Geniş, yavaşlatan smoothie birikintileri fırlatır.'),
  mk('VEG_N_KaleCrusader', 'KAL', 'Kale Crusader', 'Normal', 'Bruiser', 'bruiser', 5, { r: 26 }, 'Karalahana haçlısı. Kalkanlı, dar ama sert darbe.', { tpl: 'bruiser', hp: 1.12 }),
  mk('VEG_N_BeetBerserker', 'BET', 'Beet Berserker', 'Normal', 'Bruiser', 'bruiser', 6, { r: 28, rage: true }, 'Pancar çılgını. Hızlı yaklaşır, kısa hazırlıkla vurur.', { tpl: 'bruiser', speed: 1.3, extra: { windup: 0.5 } }),
  mk('VEG_N_TofuTotem', 'TOF', 'Tofu Totem', 'Normal', 'Tank', 'tank', 8, { shove: 1.2 }, 'Tofu totemi. Çok dayanıklı blok; dar yolları kapatır.', { hp: 1.2 }),
  mk('VEG_E_SaladKnight', 'SLK', 'Salad Knight', 'Elite', 'Tank', 'jugger', 7, { zone: 'spore', zones: 3 }, 'Salata şövalyesi. Zehirli sos bulutları işaretler; bulut sonra zehirli birikinti bırakır.'),
  mk('VEG_E_KombuchaWarlock', 'KOM', 'Kombucha Warlock', 'Elite', 'Caster', 'caster', 10, { col: '#d9a441', triple: 2, slowOrb: true }, 'Kombucha büyücüsü. Mesafeyi korur; her ikinci atışı yavaşlatan üçlü fermente küre.', { tpl: 'warlock' }),
 // ---- E08 Dümen Restoran (FSH) — Phase 08, runtime data = new design ----
  mk('FSH_N_EelSprinter', 'ELS', 'Eel Sprinter', 'Normal', 'Runner', 'runner', 1, { lunge: 290, quick: true }, 'Yılanbalığı koşucu. Kaygan gövdesiyle süzülüp uzun atılır.', { speed: 1.08 }),
  mk('FSH_N_ShrimpShiv', 'SHV', 'Shrimp Shiv', 'Normal', 'Runner', 'runner', 2, { lunge: 215 }, 'Karides bıçakçı. Kısa ve sık bıçak darbeleri.', { dmg: 0.9, extra: { cd: 0.7 } }),
  mk('FSH_N_KelpCreeper', 'KLP', 'Kelp Creeper', 'Normal', 'Disruptor', 'imp', 3, { lob: 'kelp' }, 'Yosun sürüngeni. Yolu kaygan yosun yumaklarıyla kaplar; içinde hareket yavaşlar.'),
  mk('FSH_N_SquidTrickster', 'SQD', 'Squid Trickster', 'Normal', 'Disruptor', 'trapper', 4, { trap: 'ink', r: 32, dur: 4, trail: 'ink' }, 'Kalamar düzenbaz. Mürekkep bulutu atar, arkasında mürekkep izi bırakır.'),
  mk('FSH_N_CrabCrusher', 'CRB', 'Crab Crusher', 'Normal', 'Bruiser', 'bruiser', 5, { r: 32 }, 'Yengeç ezici. Dev kıskacını kaldırıp geniş alana indirir.', { tpl: 'bruiser', hp: 1.1 }),
  mk('FSH_N_PufferPunk', 'PUF', 'Puffer Punk', 'Normal', 'Tank', 'tank', 6, { shove: 1.6 }, 'Balon balığı. Şişip temasla kuryeyi sertçe savurur.', { hp: 0.9, speed: 1.2 }),
  mk('FSH_N_ShellShieldSnail', 'SNL', 'ShellShield Snail', 'Normal', 'Tank', 'tank', 8, { shove: 1.1 }, 'Kabuk kalkanlı salyangoz. Çok yavaş, çok dayanıklı; dar geçitleri kapatır.', { hp: 1.35, speed: 0.75 }),
  mk('FSH_E_HarpoonCaptain', 'HRP', 'Harpoon Captain', 'Elite', 'Bruiser', 'knight', 7, { lane: 280, harpoon: true }, 'Zıpkın kaptanı. Çok uzun bir hücum hattı işaretler; duvara saplanırsa sersemler.'),
  mk('FSH_E_SharkApronEnforcer', 'SHK', 'Shark Apron Enforcer', 'Elite', 'Tank', 'jugger', 10, { zone: 'boil', zones: 3 }, 'Köpekbalığı önlüklü tahsildar. Kaynar su alanları işaretler; su kısa süre haşlar.'),
  // ---- E09 Kumpir Komutanlığı (KUM) ----
  mk('KUM_N_CornCadet', 'CRN', 'Corn Cadet', 'Normal', 'Runner', 'runner', 1, { lunge: 240 }, 'Mısır harbiyeli. Tören adımıyla yaklaşıp süngü atılımı yapar.'),
  mk('KUM_N_PotatoPirate', 'POT', 'Potato Pirate', 'Normal', 'Swarm', 'swarm', 2, { wobble: 28 }, 'Patates korsanları. Kalabalık tayfa halinde sarar.', { hp: 1.1 }),
  mk('KUM_N_SauceSniper', 'SNP', 'Sauce Sniper', 'Normal', 'Ranged', 'ranged', 3, { n: 1, spread: 0, sp: 300, col: '#e5533d', keep: [150, 200], r: 3 }, 'Sos keskin nişancısı. Çok uzaktan, çok hızlı tek atış.', { extra: { windup: 0.7, range: 230 } }),
  mk('KUM_N_ButterBomber', 'BTR', 'Butter Bomber', 'Normal', 'Disruptor', 'imp', 4, { lob: 'butter' }, 'Tereyağı bombacısı. Kaygan tereyağı topakları fırlatır.'),
  mk('KUM_N_PickleSergeant', 'PSG', 'Pickle Sergeant', 'Normal', 'Bruiser', 'bruiser', 5, { r: 26 }, 'Turşu çavuş. Kısa hazırlıkla sert dipçik darbesi.', { tpl: 'bruiser', extra: { windup: 0.55 } }),
  mk('KUM_N_OliveOperative', 'OPR', 'Olive Operative', 'Normal', 'Runner', 'runner', 6, { lunge: 300, quick: true }, 'Zeytin ajan. Gölgeden çıkıp çok uzun atılım yapar.', { speed: 1.12 }),
  mk('KUM_N_CheddarCorporal', 'CHC', 'Cheddar Corporal', 'Normal', 'Tank', 'tank', 8, { shove: 1.3 }, 'Çedar onbaşı. Peynir zırhıyla koridoru tutar.', { hp: 1.2 }),
  mk('KUM_E_MashMajor', 'MSH', 'Mash Major', 'Elite', 'Tank', 'jugger', 7, { zone: 'mash', zones: 3 }, 'Püre binbaşı. İşaretli alanlara sıcak püre bombası; püre yapışkan kalır.'),
  mk('KUM_E_ToppingTactician', 'TOP', 'Topping Tactician', 'Elite', 'Caster', 'caster', 10, { col: '#ffd166', triple: 3, slowOrb: true }, 'Malzeme taktisyeni. Mesafe korur; her üçüncü atışı yavaşlatan üçlü malzeme yaylımı.', { tpl: 'warlock' }),
  // ---- E10 Taco Tornado (TAC) ----
  mk('TAC_N_TortillaThief', 'TRT', 'Tortilla Thief', 'Normal', 'Runner', 'runner', 1, { lunge: 255 }, 'Tortilla hırsızı. Hızla yaklaşıp kapıp kaçar gibi atılır.'),
  mk('TAC_N_CactusCritter', 'CAC', 'Cactus Critter', 'Normal', 'Swarm', 'swarm', 2, { wobble: 24 }, 'Kaktüs yaratıkları. Dikenli küçük sürü.', { dmg: 1.2 }),
  mk('TAC_N_SalsaSkater', 'SKT', 'Salsa Skater', 'Normal', 'Runner', 'roller', 3, { roll: 200, bounces: 4 }, 'Salsa patenci. Nişan alıp hızla kayar, dört kez seker.'),
  mk('TAC_N_GuacGoo', 'GUA', 'Guac Goo', 'Normal', 'Disruptor', 'trapper', 4, { trap: 'guac', r: 30, dur: 6, trail: 'guac' }, 'Guakamole balçığı. Yeşil, yavaşlatan iz ve birikintiler bırakır.'),
  mk('TAC_N_BeanBrawler', 'BEN', 'Bean Brawler', 'Normal', 'Bruiser', 'bruiser', 5, { r: 28 }, 'Fasulye kavgacı. Ağır yumruk, uzun hazırlık.', { tpl: 'bruiser', hp: 1.15, dmg: 1.1 }),
  mk('TAC_N_JalapenoJabber', 'JAL', 'Jalapeno Jabber', 'Normal', 'Runner', 'runner', 6, { lunge: 230, quick: true }, 'Jalapeno vurucu. Çok hızlı, acı ve sık darbeler.', { speed: 1.15, dmg: 1.15 }),
  mk('TAC_N_QuesoDrifter', 'QSO', 'Queso Drifter', 'Normal', 'Tank', 'tank', 8, { shove: 1.25 }, 'Erimiş peynir sürüklenen. Yavaş, iri, temasla iter.', { hp: 1.25 }),
  mk('TAC_E_ChiliLuchador', 'LUC', 'Chili Luchador', 'Elite', 'Bruiser', 'knight', 7, { lane: 250, suplex: true }, 'Acı biber güreşçisi. Ring ipinden fırlar gibi hücum eder; duvara çarparsa sersemler.'),
  mk('TAC_E_FajitaPhantom', 'FAJ', 'Fajita Phantom', 'Elite', 'Disruptor', 'assassin', 10, { blink: 90, poison: 3.5 }, 'Fajita hayaleti. Işınlanıp kızgın tavayla vurur; yanık zamanla can yakar.'),
];

/** Bosses of Episodes 2–4 (runtime stats; attack profiles in data/bosses.js). */
export const BOSS_EXT = [
  { id: 'BRG_B_MegaboyburgerTitan', short: 'BMT', name: 'MegaBoyBurger Titan', role: 'Boss', arch: 'Boss', ai: 'boss', boss: true, ep: 'BRG', intro: 12, hp: [1500, 1500, 1500, 1500], speed: 32, half: 26, act: 9999, leash: 1e9, dmg: 0, range: 0, windup: 0, cd: 1, w: 88, h: 82,
    desc: 'Dev burger titanı. Oyuncunun üstüne zıplayıp ezer, sos yaylımı yapar ve peynir ordusu çağırır.' },
  { id: 'SUS_B_AsabiOniRoll', short: 'AOR', name: 'Asabi Oni Roll', role: 'Boss', arch: 'Boss', ai: 'boss', boss: true, ep: 'SUS', intro: 12, hp: [1450, 1450, 1450, 1450], speed: 40, half: 24, act: 9999, leash: 1e9, dmg: 0, range: 0, windup: 0, cd: 1, w: 82, h: 80,
    desc: 'Öfkeli oni suşi rulosu. Boşluklu wasabi dalgaları yayar, hattı işaretleyip atılır ve katanasıyla döner.' },
  { id: 'DON_B_DonerTornadoTitan', short: 'DTT', name: 'Doner Tornado Titan', role: 'Boss', arch: 'Boss', ai: 'boss', boss: true, ep: 'DON', intro: 12, hp: [1550, 1550, 1550, 1550], speed: 30, half: 26, act: 9999, leash: 1e9, dmg: 0, range: 0, windup: 0, cd: 1, w: 86, h: 88,
    desc: 'Döner hortumu titanı. Gezen bıçak hortumları, kızgın yağ gölleri ve baharat bulutlarıyla arenayı daraltır.' },
  { id: 'DES_B_GateauQueen', short: 'GQN', name: 'Gateau Queen', role: 'Boss', arch: 'Boss', ai: 'boss', boss: true, ep: 'DES', intro: 12, hp: [1600, 1600, 1600, 1600], speed: 34, half: 25, act: 9999, leash: 1e9, dmg: 0, range: 0, windup: 0, cd: 1, w: 84, h: 90,
    desc: 'Pasta kraliçesi. Şeker bombaları yağdırır, yapışkan karamel tuzakları kurar ve şeker gremlini muhafızları çağırır.' },
  { id: 'PIZ_B_StardoughVolcano', short: 'SDV', name: 'Stardough Volcano', role: 'Boss', arch: 'Boss', ai: 'boss', boss: true, ep: 'PIZ', intro: 12, hp: [1650, 1650, 1650, 1650], speed: 28, half: 27, act: 9999, leash: 1e9, dmg: 0, range: 0, windup: 0, cd: 1, w: 90, h: 86,
    desc: 'Hamur yanardağı. Hamur püskürtür, fırın alevi savurur ve seken pizza diskleri fırlatır; son evrede zincirleme patlar.' },
  { id: 'VEG_B_GreenhouseHydra', short: 'GHH', name: 'Greenhouse Hydra', role: 'Boss', arch: 'Boss', ai: 'boss', boss: true, ep: 'VEG', intro: 12, hp: [1700, 1700, 1700, 1700], speed: 26, half: 27, act: 9999, leash: 1e9, dmg: 0, range: 0, windup: 0, cd: 1, w: 92, h: 90,
    desc: 'Sera hidrası. Sarmaşık darbeleri, zehirli tohum yağmuru ve kök tuzaklarıyla saldırır; son evrede tüm başlar birlikte vurur.' },
  { id: 'FSH_B_LeviathanFishFryer', short: 'LFF', name: 'Leviathan Fish Fryer', role: 'Boss', arch: 'Boss', ai: 'boss', boss: true, ep: 'FSH', intro: 12, hp: [1750, 1750, 1750, 1750], speed: 30, half: 27, act: 9999, leash: 1e9, dmg: 0, range: 0, windup: 0, cd: 1, w: 92, h: 88,
    desc: 'Dev deniz canavarı fritözcü. Gelgit dalgaları, dokunaç darbeleri ve kaynar su; son evrede dalgaları birleştirir.' },
  { id: 'KUM_B_KumpirGeneralIronSpud', short: 'KGI', name: 'Kumpir General Iron Spud', role: 'Boss', arch: 'Boss', ai: 'boss', boss: true, ep: 'KUM', intro: 12, hp: [1800, 1800, 1800, 1800], speed: 30, half: 27, act: 9999, leash: 1e9, dmg: 0, range: 0, windup: 0, cd: 1, w: 90, h: 90,
    desc: 'Zırhlı kumpir generali. Patates topçusu, zırhlı hücum ve takviye birlikler; zırhı kırılınca hızlanır.' },
  { id: 'TAC_B_TornadoOverlord', short: 'TOV', name: 'Tornado Overlord', role: 'Boss', arch: 'Boss', ai: 'boss', boss: true, ep: 'TAC', intro: 12, hp: [1900, 1900, 1900, 1900], speed: 30, half: 28, act: 9999, leash: 1e9, dmg: 0, range: 0, windup: 0, cd: 1, w: 94, h: 94,
    desc: 'Kampanyanın son bossu. Salsa hortumu, jalapeno yağmuru ve alev dalgası; final evrede hepsini birleştirir.' },
];
