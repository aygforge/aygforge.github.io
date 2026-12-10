// data/bosses.js — boss definitions. Runtime stats + attack profiles are added fields; identity
// (id/name/role/archetype) stays the canonical enemy catalog entry.
// Each attack: `type` (mechanic) + warn (telegraph) / active / recover seconds and a damage mask (courier dmg / package pkg).
// Mechanics (Phase 06 generalisation, shared by every boss):
//   cone   – breath cone toward the courier          sweep  – cone that sweeps an arc, ticking
//   circles– target circles around the courier        rain   – falling shadows anywhere in the arena
//   summon – helper wave (cap / perSummon)             slam   – ground pound radius around the boss
//   ring   – spinning ring (inner/outer radius), ticks wave   – full-width bands with one safe gap each
//   dash   – telegraphed charge to the courier's spot  chase  – moving vortex that follows the courier
//   disc   – bouncing projectiles (Phase 07)            lines  – vertical strike columns, one on the courier (Phase 07)
// `pud` leaves a persistent floor zone (shared puddle system: slows; `dot` burns) after the hit.
// `time` = boss arena timer for that boss (default CONFIG.bossArenaTime = 90 s, Coffee).
// Pool entries ending in a digit repeat that attack N times (e.g. 'steam3').
// Coffee boss = Phase 04 values, unchanged. BRG / SUS / DON bosses = NEW DESIGN (Phase 06); DES / PIZ / VEG = NEW DESIGN
// (Phase 07) built on the master-prompt attack lists (Gateau Queen / Stardough Volcano / Greenhouse Hydra).
export const BOSSES = {
  COF_B_LatteArtDragon: {
    id: 'COF_B_LatteArtDragon', episode: 'COF', hp: 1400, half: 24, w: 84, h: 78, phases: [1, 0.7, 0.3], icon: '🐉',
    helper: { short: 'SS', cap: 4, perSummon: 2 },
    attacks: {
      breath: { type: 'cone', warn: 0.9, active: 0.5, recover: 0.8, range: 250, half: 0.42, dmg: 14, pkg: 8 },
      sweep:  { type: 'sweep', warn: 0.8, active: 1.6, recover: 0.9, range: 250, half: 0.32, dmg: 12, pkg: 6, arc: 1.2, tick: 0.4 },
      steam:  { type: 'circles', warn: 1.0, active: 0.35, recover: 0.7, r: 26, dmg: 12, pkg: 8, steam: true },
      rain:   { type: 'rain', warn: 1.2, active: 0.2, recover: 0.6, r: 16, dmg: 10, pkg: 0, col: '#7a4a28' },
      summon: { type: 'summon', warn: 0.8, active: 0.1, recover: 0.6 },
    },
    // phase pools (index = phase 0..2); combos run back to back
    pools: [['breath', 'steam', 'rain'], ['breath+rain', 'steam', 'summon', 'rain'], ['sweep', 'steam3', 'rain', 'breath+steam']],
    counts: { steam: [3, 4, 5], rain: [6, 8, 10] },
    cadence: [1.0, 0.85, 0.7], // multiplier on warn/recover per phase
  },
  BRG_B_MegaboyburgerTitan: {
    id: 'BRG_B_MegaboyburgerTitan', episode: 'BRG', hp: 1500, time: 95, half: 26, w: 88, h: 82, phases: [1, 0.7, 0.3], icon: '🍔',
    helper: { short: 'CHR', cap: 4, perSummon: 2 },
    attacks: {
      slam:    { type: 'slam', warn: 1.0, active: 0.3, recover: 0.9, r: 92, dmg: 15, pkg: 10 },
      barrage: { type: 'rain', warn: 1.1, active: 0.2, recover: 0.6, r: 18, dmg: 11, pkg: 4, col: '#b5532a' },
      grease:  { type: 'circles', warn: 0.9, active: 0.3, recover: 0.6, r: 24, dmg: 8, pkg: 6, pud: { r: 26, dur: 5, col: '#e0b060' } },
      charge:  { type: 'dash', warn: 0.9, active: 0.55, recover: 0.9, r: 40, dmg: 16, pkg: 10 },
      summon:  { type: 'summon', warn: 0.8, active: 0.1, recover: 0.6 },
    },
    pools: [['slam', 'barrage', 'grease'], ['slam+barrage', 'charge', 'summon', 'grease'], ['charge+slam', 'barrage', 'grease3', 'summon']],
    counts: { barrage: [6, 8, 11], grease: [2, 3, 4] },
    cadence: [1.0, 0.85, 0.7],
  },
  SUS_B_AsabiOniRoll: {
    id: 'SUS_B_AsabiOniRoll', episode: 'SUS', hp: 1450, time: 100, half: 24, w: 82, h: 80, phases: [1, 0.7, 0.3], icon: '🍣',
    helper: { short: 'TMP', cap: 4, perSummon: 2, hpMul: 0.5 }, // fast swarm helpers: half HP so they do not wall the boss
    attacks: {
      wave:   { type: 'wave', warn: 1.0, active: 0.3, recover: 0.6, h: 26, gap: 70, dmg: 12, pkg: 8 },
      roll:   { type: 'dash', warn: 0.8, active: 0.5, recover: 0.8, r: 38, dmg: 14, pkg: 8 },
      spin:   { type: 'ring', warn: 0.8, active: 1.6, recover: 0.8, r0: 60, r1: 120, dmg: 9, pkg: 5, tick: 0.4 },
      wasabi: { type: 'circles', warn: 0.9, active: 0.3, recover: 0.6, r: 24, dmg: 9, pkg: 5, pud: { r: 24, dur: 4, col: '#8ccf4d', dot: 2 } },
      summon: { type: 'summon', warn: 0.8, active: 0.1, recover: 0.6 },
    },
    pools: [['wave', 'roll', 'wasabi'], ['wave2', 'spin', 'summon', 'roll+wasabi'], ['wave3', 'spin+roll', 'wasabi3', 'roll+wave2']],
    counts: { wave: [2, 2, 3], wasabi: [2, 3, 4] },
    cadence: [1.0, 0.85, 0.72],
  },
  DON_B_DonerTornadoTitan: {
    id: 'DON_B_DonerTornadoTitan', episode: 'DON', hp: 1550, time: 110, half: 26, w: 86, h: 88, phases: [1, 0.7, 0.3], icon: '🥙',
    helper: { short: 'PIT', cap: 5, perSummon: 2 },
    attacks: {
      tornado: { type: 'chase', warn: 0.8, active: 3.0, recover: 0.8, r: 30, speed: 70, dmg: 8, pkg: 5, tick: 0.5 },
      oil:     { type: 'circles', warn: 0.9, active: 0.3, recover: 0.6, r: 26, dmg: 8, pkg: 6, pud: { r: 28, dur: 6, col: '#e0b060' } },
      spice:   { type: 'rain', warn: 1.1, active: 0.2, recover: 0.6, r: 22, dmg: 7, pkg: 3, col: '#c0392b', pud: { r: 22, dur: 3, col: 'rgba(214,80,40,.85)', dot: 3 } },
      spin:    { type: 'ring', warn: 0.8, active: 1.8, recover: 0.8, r0: 50, r1: 115, dmg: 10, pkg: 6, tick: 0.4 },
      summon:  { type: 'summon', warn: 0.8, active: 0.1, recover: 0.6 },
    },
    pools: [['tornado', 'oil', 'spice'], ['tornado+oil', 'spin', 'summon', 'spice'], ['tornado+spin', 'spice+oil', 'oil3', 'summon']],
    counts: { oil: [2, 3, 4], spice: [5, 7, 9] },
    cadence: [1.0, 0.85, 0.7],
  },
  // Gateau Queen: Sugar Bomb, Caramel Trap, Royal Guard; advanced phase = bombardment + Candy Gremlin guards
  DES_B_GateauQueen: {
    id: 'DES_B_GateauQueen', episode: 'DES', hp: 1600, time: 114, half: 25, w: 84, h: 90, phases: [1, 0.7, 0.3], icon: '🎂',
    helper: { short: 'CGR', cap: 5, perSummon: 2, hpMul: 0.6 },
    attacks: {
      bomb:    { type: 'rain', warn: 1.1, active: 0.2, recover: 0.6, r: 22, dmg: 11, pkg: 5, col: '#ff8fbf' },
      caramel: { type: 'circles', warn: 0.9, active: 0.3, recover: 0.6, r: 26, dmg: 8, pkg: 4, pud: { r: 30, dur: 6, col: 'rgba(200,138,58,.9)' } },
      guard:   { type: 'summon', warn: 0.8, active: 0.1, recover: 0.6 },
      twirl:   { type: 'ring', warn: 0.85, active: 1.4, recover: 0.8, r0: 55, r1: 112, dmg: 10, pkg: 6, tick: 0.4 },
    },
    pools: [['bomb', 'caramel', 'bomb+caramel'], ['bomb2', 'caramel', 'guard', 'twirl'], ['bomb3', 'caramel+bomb2', 'guard+twirl', 'caramel3']],
    counts: { bomb: [7, 9, 12], caramel: [2, 3, 4] },
    cadence: [1.0, 0.85, 0.72],
  },
  // Stardough Volcano: Dough Eruption, Oven Flame, Pizza Disc; advanced phase = chain eruption
  PIZ_B_StardoughVolcano: {
    id: 'PIZ_B_StardoughVolcano', episode: 'PIZ', hp: 1650, time: 118, half: 27, w: 90, h: 86, phases: [1, 0.7, 0.3], icon: '🌋',
    helper: { short: 'OLV', cap: 4, perSummon: 2, hpMul: 0.6 },
    attacks: {
      erupt:  { type: 'circles', warn: 0.95, active: 0.3, recover: 0.6, r: 28, dmg: 11, pkg: 6, col: '#f2c14e', pud: { r: 26, dur: 3.5, col: 'rgba(255,140,50,.85)', dot: 3 } },
      flame:  { type: 'sweep', warn: 0.85, active: 1.5, recover: 0.9, range: 240, half: 0.3, dmg: 11, pkg: 7, arc: 1.1, tick: 0.4 },
      disc:   { type: 'disc', warn: 0.85, active: 2.6, recover: 0.7, r: 13, speed: 190, bounces: 3, spread: 0.55, dmg: 12, pkg: 6 },
      blast:  { type: 'slam', warn: 1.0, active: 0.3, recover: 0.9, r: 96, dmg: 14, pkg: 9 },
      summon: { type: 'summon', warn: 0.8, active: 0.1, recover: 0.6 },
    },
    pools: [['erupt', 'flame', 'disc'], ['erupt2', 'disc+flame', 'summon', 'blast'], ['erupt3', 'blast+erupt2', 'disc+erupt', 'flame+disc']],
    counts: { erupt: [3, 4, 5], disc: [2, 3, 4] },
    cadence: [1.0, 0.85, 0.7],
  },
  // Greenhouse Hydra: Vine Strike, Toxic Seed, Root Trap; advanced phase = multi-head attacks (stacked combos)
  VEG_B_GreenhouseHydra: {
    id: 'VEG_B_GreenhouseHydra', episode: 'VEG', hp: 1700, time: 122, half: 27, w: 92, h: 90, phases: [1, 0.7, 0.3], icon: '🌿',
    helper: { short: 'SSP', cap: 4, perSummon: 2, hpMul: 0.5 },
    attacks: {
      vine:   { type: 'lines', warn: 1.0, active: 0.3, recover: 0.6, w: 30, dmg: 12, pkg: 6, col: '#5fbf4a' },
      seed:   { type: 'rain', warn: 1.1, active: 0.2, recover: 0.6, r: 20, dmg: 7, pkg: 3, col: '#9bd34a', pud: { r: 22, dur: 3.5, col: 'rgba(150,200,60,.85)', dot: 2 } },
      root:   { type: 'circles', warn: 0.9, active: 0.3, recover: 0.7, r: 24, dmg: 9, pkg: 4, col: '#8a5a2a', pud: { r: 30, dur: 5, col: 'rgba(110,80,40,.9)' } },
      heads:  { type: 'cone', warn: 0.9, active: 0.5, recover: 0.8, range: 230, half: 0.4, dmg: 12, pkg: 7 },
      summon: { type: 'summon', warn: 0.8, active: 0.1, recover: 0.6 },
    },
    pools: [['vine', 'seed', 'root'], ['vine2', 'seed+root', 'summon', 'heads'], ['vine+heads', 'seed+vine2', 'root3', 'heads+vine+seed']],
    counts: { vine: [2, 3, 4], seed: [5, 7, 9], root: [2, 3, 3] },
    cadence: [1.0, 0.85, 0.7],
  },
  // ---- Phase 08 (NEW DESIGN numbers; attack names from master prompt §E8–E10) ----
  FSH_B_LeviathanFishFryer: { // Tidal Wave / Tentacle Smash / Boiling Water -> phase 3 "birleşik dalgalar"
    id: 'FSH_B_LeviathanFishFryer', episode: 'FSH', hp: 1750, time: 126, half: 28, w: 92, h: 88, phases: [1, 0.7, 0.3], icon: '🐙',
    helper: { short: 'ELS', cap: 4, perSummon: 2, hpMul: 0.5 },
    attacks: {
      tidal:    { type: 'wave', warn: 1.0, active: 0.3, recover: 0.6, h: 26, gap: 72, dmg: 12, pkg: 8 },
      tentacle: { type: 'lines', warn: 0.95, active: 0.3, recover: 0.6, w: 28, dmg: 13, pkg: 7, col: '#c0507a' },
      boil:     { type: 'circles', warn: 0.9, active: 0.3, recover: 0.7, r: 24, dmg: 9, pkg: 5, col: '#7fd0f0', pud: { r: 28, dur: 4, col: 'rgba(150,220,250,.85)', dot: 2 } },
      summon:   { type: 'summon', warn: 0.8, active: 0.1, recover: 0.6 },
    },
    pools: [['tidal', 'tentacle', 'boil'], ['tidal2', 'tentacle+boil', 'summon', 'tentacle2'], ['tidal+tentacle', 'tidal3', 'boil+tidal', 'tentacle+boil+tidal']],
    counts: { tidal: [2, 2, 3], tentacle: [2, 3, 4], boil: [2, 3, 4] },
    cadence: [1.0, 0.85, 0.7],
  },
  KUM_B_KumpirGeneralIronSpud: { // Potato Artillery / Armored Charge / Reinforcements -> phase 3 "zırh kırılması ve hızlı hücum"
    id: 'KUM_B_KumpirGeneralIronSpud', episode: 'KUM', hp: 1800, time: 130, half: 28, w: 90, h: 90, phases: [1, 0.7, 0.3], icon: '🥔',
    armor: [0.9, 0.9, 1.25], // damage taken per phase: armored until the armor breaks in phase 3
    helper: { short: 'CRN', cap: 5, perSummon: 2, hpMul: 0.5 },
    attacks: {
      artillery: { type: 'rain', warn: 1.1, active: 0.2, recover: 0.6, r: 22, dmg: 9, pkg: 5, col: '#c9a05a', pud: { r: 24, dur: 3.5, col: 'rgba(240,200,90,.85)' } },
      charge:    { type: 'dash', warn: 0.85, active: 0.5, recover: 0.85, r: 42, dmg: 16, pkg: 10 },
      reinforce: { type: 'summon', warn: 0.8, active: 0.1, recover: 0.6 },
      stomp:     { type: 'slam', warn: 1.0, active: 0.3, recover: 0.9, r: 90, dmg: 13, pkg: 8 },
    },
    pools: [['artillery', 'charge', 'reinforce'], ['artillery+stomp', 'charge', 'reinforce', 'artillery2'], ['charge+artillery', 'charge2', 'stomp+charge', 'artillery+reinforce']],
    counts: { artillery: [5, 7, 9] },
    cadence: [1.0, 0.85, 0.62],
  },
  TAC_B_TornadoOverlord: { // Salsa Tornado / Jalapeno Rain / Inferno Wave -> phase 3 "kombine faz finali"
    id: 'TAC_B_TornadoOverlord', episode: 'TAC', hp: 1900, time: 135, half: 29, w: 94, h: 94, phases: [1, 0.7, 0.3], icon: '🌪️',
    helper: { short: 'JAL', cap: 4, perSummon: 2, hpMul: 0.5 },
    attacks: {
      tornado:  { type: 'chase', warn: 0.8, active: 3.0, recover: 0.8, r: 32, speed: 75, dmg: 8, pkg: 5, tick: 0.5 },
      jalapeno: { type: 'rain', warn: 1.05, active: 0.2, recover: 0.6, r: 20, dmg: 8, pkg: 4, col: '#4aa83a', pud: { r: 22, dur: 3.5, col: 'rgba(220,80,40,.85)', dot: 2 } },
      inferno:  { type: 'wave', warn: 1.0, active: 0.3, recover: 0.6, h: 28, gap: 72, dmg: 13, pkg: 8 },
      flare:    { type: 'ring', warn: 0.85, active: 1.5, recover: 0.8, r0: 55, r1: 118, dmg: 10, pkg: 6, tick: 0.4 },
      summon:   { type: 'summon', warn: 0.8, active: 0.1, recover: 0.6 },
    },
    pools: [['tornado', 'jalapeno', 'inferno'], ['inferno2', 'tornado+jalapeno', 'flare', 'summon'], ['tornado+inferno', 'jalapeno+flare', 'inferno3', 'tornado+jalapeno+inferno']],
    counts: { jalapeno: [5, 7, 9], inferno: [2, 2, 3] },
    cadence: [1.0, 0.85, 0.68],
  },
};
