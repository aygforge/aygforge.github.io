// Long-term content tables: equipment, academy, achievements, milestones, trophies, tasks, login, shop, seasons.
import { WEAPONS, BAGS } from './couriers.js';
import { RESTAURANTS } from './restaurants.js';
import { MINIS, MAINS } from './enemies.js';
export const SLOTS = ['weapon', 'helmet', 'bag', 'jacket', 'shoes', 'accessory'];
export const ITEM_RARITY = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];
export const RARITY_SCALE = [1, 1.10, 1.22, 1.36, 1.52, 1.70];
const I = (id, slot, stat, v, up) => ({ id, slot, stat, v, up });
export const ITEM_BASES = [
  ...WEAPONS.map(w => I('w_' + w.id, 'weapon', 'dmg', .03, .009)), ...BAGS.map(b => I('b_' + b.id, 'bag', 'hp', .015, .0035)),
  I('h_courier', 'helmet', 'hp', .03, .0045), I('h_visor', 'helmet', 'crit', .010, .0010), I('j_weather', 'jacket', 'hp', .035, .0050), I('j_armored', 'jacket', 'dr', .015, .0014),
  I('s_sprint', 'shoes', 'speed', .015, .0014), I('s_grip', 'shoes', 'hazardDR', .04, .0040), I('a_watch', 'accessory', 'charge', .05, .0050), I('a_charm', 'accessory', 'tips', .03, .0030),
];
export const ITEM_BASE = Object.fromEntries(ITEM_BASES.map(b => [b.id, b]));
export const AFFIXES = [['dmg', .02], ['aps', .02], ['crit', .01], ['hp', .03], ['pickup', .06], ['range', .03], ['area', .03], ['heal', .04], ['charge', .04], ['projSpeed', .04]];

const A = (branch, list) => list.map(([stat, v], i) => { const tier = Math.floor(i / 5) + 1; return { id: branch + String(i + 1).padStart(2, '0'), branch, n: i + 1, tier, cost: [1, 1, 2, 2][tier - 1], stat, v }; });
export const ACADEMY = [
  ...A('atk', [['dmg', .02], ['aps', .02], ['range', .03], ['projSpeed', .03], ['crit', .01], ['critMult', .03], ['area', .03], ['dotDmg', .02], ['chainDmg', .02], ['compDmg', .02], ['crit', .01], ['dmg', .03], ['aps', .03], ['area', .03], ['reach', .03], ['dmg', .03], ['critMult', .04], ['elemDmg', .03], ['compDmg', .03], ['dmg', .04]]),
  ...A('sur', [['hp', .03], ['speed', .02], ['heal', .03], ['dr', .01], ['iframe', .018], ['hp', .03], ['hazardDR', .02], ['shieldCap', .02], ['heal', .03], ['speed', .02], ['hp', .04], ['dr', .01], ['shieldCap', .03], ['slowRes', .03], ['heal', .03], ['hp', .04], ['speed', .02], ['dr', .02], ['hazardDR', .02], ['hp', .06]]),
  ...A('del', [['tips', .03], ['pickup', .05], ['xp', .03], ['parts', .03], ['preview', 1], ['tips', .03], ['pickup', .05], ['xp', .03], ['parts', .03], ['contract', .02], ['tips', .03], ['salvage', .02], ['charge', .02], ['xp', .03], ['mergefee', .03], ['tips', .04], ['pickup', .05], ['parts', .04], ['contract', .03], ['firstwin', .05]]),
];
export const ACADEMY_NODE = Object.fromEntries(ACADEMY.map(n => [n.id, n]));
const F = (id, stat, tiers) => tiers.map((goal, i) => ({ id: id + '_' + (i + 1), family: id, tier: i + 1, stat, goal, reward: { tips: 40 * (i + 1) * (i + 1), parts: 3 * (i + 1) } }));
export const ACHIEVEMENTS = [
  ...F('kills', 'kills', [25, 100, 500, 1500, 5000, 10000]), ...F('elites', 'elites', [1, 5, 20, 50, 100, 250]), ...F('bosses', 'bosses', [1, 3, 10, 20, 50, 100]), ...F('campaign', 'cleared', [1, 6, 12, 36, 72, 120]), ...F('nohit', 'noHitWaves', [1, 5, 15, 40, 100, 250]),
  ...F('skills', 'skillsFound', [5, 15, 30, 45, 60, 80]), ...F('evolutions', 'evosFound', [1, 4, 8, 12, 18, 24]), ...F('gear', 'gearTypes', [2, 4, 8, 12, 16, 24]), ...F('contracts', 'contracts', [1, 5, 15, 30, 60, 120]), ...F('endless', 'endlessBest', [5, 10, 15, 20, 30, 50]),
];
export const MILESTONES = RESTAURANTS.flatMap(r => [2, 4, 6, 8, 10, 12].map((l, i) => ({ id: 'ms_' + r.id + '_' + l, r: r.index, local: l, ep: (r.index - 1) * 12 + l, reward: [{ parts: 6 }, { tips: 80 + r.index * 20 }, { points: 1 }, { parts: 10 }, { tips: 140 + r.index * 30 }, { points: 1, parts: 15 }][i] })));
export const RUSH_TROPHY_SCORE = 900;
export const TROPHIES = [
  ...MINIS.map(b => ({ id: 'tr_' + b.id, kind: 'mini', boss: b.id })), ...MAINS.map(b => ({ id: 'tr_' + b.id, kind: 'main', boss: b.id })), ...RESTAURANTS.map(r => ({ id: 'tr_mastery_' + r.id, kind: 'mastery', r: r.index })),
  ...['campaign', 'endless', 'daily', 'bossrush', 'nightmare', 'rush'].map(m => ({ id: 'tr_mode_' + m, kind: 'mode', mode: m })),
];
export const MODES = [
  { id: 'campaign', unlock: 0 }, { id: 'daily', unlock: 6 }, { id: 'endless', unlock: 12 }, { id: 'rush', unlock: 18 }, { id: 'bossrush', unlock: 24 }, { id: 'nightmare', unlock: 60 },
];
const T = (id, stat, goal, reward) => ({ id, stat, goal, reward });
export const DAILY_POOL = [T('d_kills', 'kills', 60, { tips: 80 }), T('d_waves', 'waves', 12, { tips: 80 }), T('d_picks', 'picks', 12, { tips: 70 }), T('d_elites', 'elites', 3, { parts: 4 }), T('d_nohit', 'noHitWaves', 3, { parts: 4 }), T('d_runs', 'runs', 2, { tips: 60 }), T('d_level', 'runLevel', 6, { tips: 70 }), T('d_combo', 'combo', 16, { parts: 4 }), T('d_upgrade', 'upgrades', 1, { parts: 3 })];
export const WEEKLY_POOL = [T('w_kills', 'kills', 400, { tips: 300 }), T('w_bosses', 'bosses', 3, { parts: 15 }), T('w_contracts', 'contracts', 4, { tips: 250 }), T('w_nohit', 'noHitWaves', 15, { parts: 15 }), T('w_waves', 'waves', 70, { tips: 280 }), T('w_picks', 'picks', 60, { tips: 220 }), T('w_runs', 'runs', 8, { parts: 12 }), T('w_elites', 'elites', 15, { parts: 14 })];
export const LOGIN = Array.from({ length: 28 }, (_, i) => { const d = i + 1; return { day: d, reward: d === 28 ? { skin: 'rookie_2', parts: 40 } : d % 7 === 0 ? { item: d >= 21 ? 3 : 2 } : d % 3 === 0 ? { parts: 3 + Math.floor(d / 4) } : { tips: 40 + d * 6 } }; });
export const PRODUCTS = [ // real prices only ever come from the native store provider
  { sku: 'dr_adfree', kind: 'entitlement', grant: { adfree: true } }, { sku: 'dr_starter', kind: 'once', grant: { tips: 1200, parts: 60, item: ['w_cans', 2] } }, { sku: 'dr_gear', kind: 'consumable', grant: { parts: 120, item: ['j_armored', 3] } }, { sku: 'dr_skins', kind: 'once', grant: { skins: ['dash_2', 'atlas_2'] } },
];
// Season schema. The sample is intentionally disabled: it documents the format and is used by validators.
export const SEASONS = [{ eventId: 'sample_lantern_week', version: 1, enabled: false, start: '2099-01-01', end: '2099-01-08', copyKey: 'season.sample', unlock: { cleared: 12 }, overrides: { restaurant: 'r09', budgetMul: 1.1 }, rewards: [{ goal: 5, reward: { parts: 10 } }] }];
