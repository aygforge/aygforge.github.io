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
  assassin: { hp: [150, 165, 185, 220], speed: 60, half: 9, act: 210, leash: 340, dmg: 16, range: 30, windup: 0.7, cd: 3.0, w: 30, h: 36, elite: true },
};
const EP_MUL = { BRG: { hp: 1.15, dmg: 1.08 }, SUS: { hp: 1.3, dmg: 1.16 }, DON: { hp: 1.45, dmg: 1.24 } };
function mk(id, short, name, role, arch, ai, intro, prof, desc, tweak = {}) {
  const ep = id.slice(0, 3), t = T[ai], m = EP_MUL[ep];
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
];

/** Bosses of Episodes 2–4 (runtime stats; attack profiles in data/bosses.js). */
export const BOSS_EXT = [
  { id: 'BRG_B_MegaboyburgerTitan', short: 'BMT', name: 'MegaBoyBurger Titan', role: 'Boss', arch: 'Boss', ai: 'boss', boss: true, ep: 'BRG', intro: 12, hp: [1500, 1500, 1500, 1500], speed: 32, half: 26, act: 9999, leash: 1e9, dmg: 0, range: 0, windup: 0, cd: 1, w: 88, h: 82,
    desc: 'Dev burger titanı. Oyuncunun üstüne zıplayıp ezer, sos yaylımı yapar ve peynir ordusu çağırır.' },
  { id: 'SUS_B_AsabiOniRoll', short: 'AOR', name: 'Asabi Oni Roll', role: 'Boss', arch: 'Boss', ai: 'boss', boss: true, ep: 'SUS', intro: 12, hp: [1450, 1450, 1450, 1450], speed: 40, half: 24, act: 9999, leash: 1e9, dmg: 0, range: 0, windup: 0, cd: 1, w: 82, h: 80,
    desc: 'Öfkeli oni suşi rulosu. Boşluklu wasabi dalgaları yayar, hattı işaretleyip atılır ve katanasıyla döner.' },
  { id: 'DON_B_DonerTornadoTitan', short: 'DTT', name: 'Doner Tornado Titan', role: 'Boss', arch: 'Boss', ai: 'boss', boss: true, ep: 'DON', intro: 12, hp: [1550, 1550, 1550, 1550], speed: 30, half: 26, act: 9999, leash: 1e9, dmg: 0, range: 0, windup: 0, cd: 1, w: 86, h: 88,
    desc: 'Döner hortumu titanı. Gezen bıçak hortumları, kızgın yağ gölleri ve baharat bulutlarıyla arenayı daraltır.' },
];
