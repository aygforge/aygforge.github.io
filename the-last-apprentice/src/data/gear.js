import { REGIONS } from './world.js';
export const SLOTS = ['main', 'off', 'head', 'body', 'legs', 'boots', 'charm', 'ring'];
export const GEAR_TYPES = ['blade', 'bow', 'staff', 'shield', 'focus', 'head', 'body', 'legs', 'boots', 'charm', 'ring'];
export const TYPE_SLOT = { blade: 'main', bow: 'main', staff: 'main', shield: 'off', focus: 'off', head: 'head', body: 'body', legs: 'legs', boots: 'boots', charm: 'charm', ring: 'ring' };
const WP = [0, 8, 16, 28, 43, 61, 82, 108, 139];
const AT = [0, 3, 6, 10, 15, 20, 26, 33, 41];
// Base stats of a type at tier T before rarity, upgrade and imprint.
export function baseStats(type, T) {
  switch (type) {
    case 'blade': return { wp: WP[T], pow: AT[T] };
    case 'bow':   return { wp: WP[T], aim: AT[T] };
    case 'staff': return { wp: WP[T], arc: AT[T] };
    case 'shield':return { def: Math.round(4 + 2.8 * T), block: Math.min(5 + T, 13) };
    case 'focus': return { mp: 8 + 5 * T, arc: T, aim: T };
    case 'head':  return { def: 2 + 2 * T, res: 1 + T };
    case 'body':  return { def: 4 + 3 * T, res: 2 + 2 * T, hp: 3 * T };
    case 'legs':  return { def: 2 + 2 * T, res: 2 + T };
    case 'boots': return { def: 1 + T, res: 1 + T, move: 3 };
    case 'charm': return { hp: 8 + 7 * T, potency: 2 * T };
    case 'ring':  return { crit: 1 + 0.4 * T };
  }
  return {};
}
export const FLAT_STATS = ['move'];        // not scaled by rarity/upgrade
export const DECI_STATS = ['crit', 'block', 'potency', 'move']; // kept with one decimal
export const GEAR = []; export const GEARS = {};
for (const R of REGIONS) for (const t of GEAR_TYPES) {
  const g = { id: 'r0' + R.n + '_' + t, T: R.n, type: t, slot: TYPE_SLOT[t], lv: (R.n - 1) * 9 + 1, stats: baseStats(t, R.n) };
  GEAR.push(g); GEARS[g.id] = g;
}
const W = ['blade', 'bow', 'staff'];
// tier: first region whose drops may carry the imprint.
export const IMPRINTS = [
  { id: 'ember', on: ['blade', 'staff'], tier: 1, fx: { proc: 'burn', v: 15 } },
  { id: 'frost', on: W, tier: 1, fx: { proc: 'slow', v: 15 } },
  { id: 'venom', on: W, tier: 1, fx: { proc: 'poison', v: 15 } },
  { id: 'storm', on: W, tier: 1, fx: { proc: 'shock', v: 12 } },
  { id: 'silence', on: ['bow'], tier: 1, fx: { silence: 0.5 } },
  { id: 'focus', on: ['staff', 'focus'], tier: 1, fx: { blastMp: 2 } },
  { id: 'guard', on: ['shield'], tier: 1, fx: { block: 5 } },
  { id: 'fleet', on: ['boots'], tier: 1, fx: { haste: 4 } },
  { id: 'vital', on: ['body', 'head'], tier: 1, fx: { hpPct: 6 } },
  { id: 'scholar', on: ['charm'], tier: 1, fx: { xpPct: 8 } },
  { id: 'hunter', on: ['ring'], tier: 5, fx: { xpPct: 5, targetDrop: 0.5 } },
  { id: 'blood', on: ['blade'], tier: 3, fx: { leech: 2 } },
  { id: 'precision', on: ['bow', 'ring'], tier: 3, fx: { crit: 4 } },
  { id: 'aegis', on: ['shield', 'body'], tier: 5, fx: { wardPct: 10 } },
  { id: 'clean', on: ['legs'], tier: 3, fx: { poisonDur: 15 } },
  { id: 'thorns', on: ['shield'], tier: 5, fx: { thorns: 10 } },
  { id: 'renewal', on: ['focus'], tier: 3, fx: { mpRegen: 0.4 } },
  { id: 'echo', on: ['staff'], tier: 5, fx: { echo: 5 } },
  { id: 'dread', on: W, tier: 5, fx: { proc: 'curse', v: 12 } },
  { id: 'haste', on: ['ring'], tier: 5, fx: { chargePct: 4 } },
  { id: 'fortitude', on: ['head'], tier: 5, fx: { defPct: 6 } },
  { id: 'resolve', on: ['legs'], tier: 5, fx: { resPct: 6 } },
  { id: 'ledger', on: ['charm'], tier: 5, fx: { goldPct: 8 } },
  { id: 'forbidden', on: W, tier: 9, fx: { eliteDmg: 10 } }, // Edition III+ elites only
];
export const IMPRINT = {}; for (const i of IMPRINTS) IMPRINT[i.id] = i;

export const CONSUMABLES = [
  { id: 'potion_hp_s', kind: 'potion', hp: 25, price: 12, r: 1 },
  { id: 'potion_hp_m', kind: 'potion', hp: 38, price: 42, r: 2 },
  { id: 'potion_hp_g', kind: 'potion', hp: 55, price: 110, r: 5 },
  { id: 'potion_mp_s', kind: 'potion', mp: 30, price: 10, r: 1 },
  { id: 'potion_mp_m', kind: 'potion', mp: 45, price: 36, r: 2 },
  { id: 'potion_mp_g', kind: 'potion', mp: 60, price: 95, r: 5 },
  { id: 'potion_antidote', kind: 'potion', cure: 'poison', price: 40, r: 3 },
  { id: 'potion_ward', kind: 'potion', ward: 20, price: 90, r: 4 },
  // el: damage element of plain shots, hit: [status, chance %], pierce: % of DEF ignored, bonus: % against the families in vs
  { id: 'arrow_steel', kind: 'arrow', pack: 20, price: 12, r: 1 },
  { id: 'arrow_barbed', kind: 'arrow', pack: 20, price: 20, r: 1, hit: ['bleed', 18] },
  { id: 'arrow_frost', kind: 'arrow', pack: 20, price: 26, r: 2, el: 'frost', hit: ['slow', 15] },
  { id: 'arrow_fire', kind: 'arrow', pack: 20, price: 32, r: 3, el: 'fire', hit: ['burn', 15] },
  { id: 'arrow_pierce', kind: 'arrow', pack: 20, price: 30, r: 3, pierce: 40 },
  { id: 'arrow_venom', kind: 'arrow', pack: 20, price: 38, r: 4, el: 'venom', hit: ['poison', 20] },
  { id: 'arrow_silver', kind: 'arrow', pack: 20, price: 35, r: 4, bonus: 20, vs: ['arcane', 'undead'] },
  { id: 'arrow_storm', kind: 'arrow', pack: 20, price: 46, r: 5, el: 'shock', hit: ['shock', 15] },
  { id: 'elixir_study', kind: 'elixir', xp: 10, dur: 300, price: 80, r: 3 },
  { id: 'scroll_recovery', kind: 'scroll', price: 100, r: 2 },
];
export const CONSUMABLE = {}; for (const c of CONSUMABLES) CONSUMABLE[c.id] = c;
export const ARROWS = CONSUMABLES.filter(c => c.kind === 'arrow').map(c => c.id);
export const HP_POTS = ['potion_hp_s', 'potion_hp_m', 'potion_hp_g'];
export const MP_POTS = ['potion_mp_s', 'potion_mp_m', 'potion_mp_g'];
export const MATERIALS = REGIONS.map(R => ({ id: R.mat, r: R.n, sell: 3 * R.n }));
export const MATERIAL = {}; for (const m of MATERIALS) MATERIAL[m.id] = m;
