// data/bosses.js — boss definitions. Runtime stats + attack profiles are added fields; identity
// (id/name/role/archetype) stays the canonical enemy catalog entry.
// Each attack: `type` (mechanic) + warn (telegraph) / active / recover seconds and a damage mask (courier dmg / package pkg).
// Mechanics (Phase 06 generalisation, shared by every boss):
//   cone   – breath cone toward the courier          sweep  – cone that sweeps an arc, ticking
//   circles– target circles around the courier        rain   – falling shadows anywhere in the arena
//   summon – helper wave (cap / perSummon)             slam   – ground pound radius around the boss
//   ring   – spinning ring (inner/outer radius), ticks wave   – full-width bands with one safe gap each
//   dash   – telegraphed charge to the courier's spot  chase  – moving vortex that follows the courier
// `pud` leaves a persistent floor zone (shared puddle system: slows; `dot` burns) after the hit.
// `time` = boss arena timer for that boss (default CONFIG.bossArenaTime = 90 s, Coffee).
// Pool entries ending in a digit repeat that attack N times (e.g. 'steam3').
// Coffee boss = Phase 04 values, unchanged. BRG / SUS / DON bosses = NEW DESIGN (Phase 06).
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
    id: 'DON_B_DonerTornadoTitan', episode: 'DON', hp: 1550, time: 105, half: 26, w: 86, h: 88, phases: [1, 0.7, 0.3], icon: '🥙',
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
};
