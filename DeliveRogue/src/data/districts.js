// data/districts.js — per-restaurant identity: names, tileset theme, hazard library naming / colors, boss, rewards.
// Mechanics are shared (jets, grates, slick floor, carts, puddles); each district restyles and renames them.
export const DISTRICTS = {
  COF: { code: 'COF', ep: 1, name: 'Coffee District', icon: '☕', boss: 'COF_B_LatteArtDragon', bossCoins: 400,
    theme: { hue: null, floor: null, jet: '255,255,255', grate: '255,255,255', zone: '255,245,235', spill: '96,52,18' },
    hazards: { jet: 'haz_COF_jet', grate: 'haz_COF_grate', spill: 'haz_COF_spill', cart: 'haz_COF_cart' } },
  BRG: { code: 'BRG', ep: 2, name: 'MegaBoyBurger', icon: '🍔', boss: 'BRG_B_MegaboyburgerTitan', bossCoins: 500,
    theme: { hue: '#d8402a', hueAlpha: 0.55, floor: 'checker', jet: '255,205,110', grate: '255,170,70', zone: '255,200,90', spill: '214,160,60' },
    hazards: { jet: 'haz_BRG_jet', grate: 'haz_BRG_grate', spill: 'haz_BRG_spill', cart: 'haz_BRG_cart' } },
  SUS: { code: 'SUS', ep: 3, name: 'Asabi Sushi', icon: '🍣', boss: 'SUS_B_AsabiOniRoll', bossCoins: 600,
    theme: { hue: '#2f8f7a', hueAlpha: 0.6, floor: 'tatami', jet: '190,245,200', grate: '150,230,255', zone: '160,230,140', spill: '120,190,230' },
    hazards: { jet: 'haz_SUS_jet', grate: 'haz_SUS_grate', spill: 'haz_SUS_spill', cart: 'haz_SUS_cart' } },
  DON: { code: 'DON', ep: 4, name: 'Dönerse Senindir', icon: '🥙', boss: 'DON_B_DonerTornadoTitan', bossCoins: 700,
    theme: { hue: '#c8661e', hueAlpha: 0.5, floor: 'mosaic', jet: '255,150,70', grate: '255,110,50', zone: '255,170,80', spill: '200,140,40' },
    hazards: { jet: 'haz_DON_jet', grate: 'haz_DON_grate', spill: 'haz_DON_spill', cart: 'haz_DON_cart' } },
  // Phase 07 — NEW DESIGN themes; spillMode gives each restaurant its own floor hazard (CONFIG.floorHaz)
  DES: { code: 'DES', ep: 5, name: 'Çok Şeker Patisserie', icon: '🧁', boss: 'DES_B_GateauQueen', bossCoins: 800,
    theme: { hue: '#e06aa8', hueAlpha: 0.5, floor: 'candy', spillMode: 'sticky', jet: '255,220,240', grate: '255,170,210', zone: '255,200,230', spill: '176,98,40' },
    hazards: { jet: 'haz_DES_jet', grate: 'haz_DES_grate', spill: 'haz_DES_spill', cart: 'haz_DES_cart' } },
  PIZ: { code: 'PIZ', ep: 6, name: 'Ekşimaya', icon: '🍕', boss: 'PIZ_B_StardoughVolcano', bossCoins: 900,
    theme: { hue: '#b8461c', hueAlpha: 0.5, floor: 'brick', spillMode: 'hot', jet: '255,170,80', grate: '255,120,40', zone: '255,150,60', spill: '240,190,70' },
    hazards: { jet: 'haz_PIZ_jet', grate: 'haz_PIZ_grate', spill: 'haz_PIZ_spill', cart: 'haz_PIZ_cart' } },
  VEG: { code: 'VEG', ep: 7, name: 'Fazla Yeşil', icon: '🥗', boss: 'VEG_B_GreenhouseHydra', bossCoins: 1000,
    theme: { hue: '#4f9a3a', hueAlpha: 0.55, floor: 'planks', spillMode: 'mud', jet: '200,240,255', grate: '170,230,150', zone: '190,240,140', spill: '110,80,40' },
    hazards: { jet: 'haz_VEG_jet', grate: 'haz_VEG_grate', spill: 'haz_VEG_spill', cart: 'haz_VEG_cart' } },
};
export const PLAYABLE_EPISODES = ['COF', 'BRG', 'SUS', 'DON', 'DES', 'PIZ', 'VEG'];
export const districtOf = code => DISTRICTS[code] || DISTRICTS.COF;
