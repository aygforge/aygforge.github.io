// data/modes.js — the 6 game modes, 20 modifiers and the 30 Time Attack trials (Master Prompt §13, Phase 10).
// Unlock rule: `unlockEp` = that campaign district's boss beaten (E1 = Coffee … E10 = Taco). Boss Rush tiers have
// their own unlock (CONFIG.modes.bossRush.tiers[*].ep). Numbers without a master-prompt value are NEW DESIGN and live
// in CONFIG.modes; every modifier changes at least one real runtime parameter or a settlement goal (see MM_BASE).
import { CHAPTERS, EPISODE_ORDER } from './chapters.js';
import { CONFIG } from './config.js';

export const MODES = [
  { id: 'campaign', unlockEp: 0, implemented: true },
  { id: 'endless', unlockEp: 3, implemented: true },
  { id: 'timeAttack', unlockEp: 1, implemented: true },
  { id: 'daily', unlockEp: 1, implemented: true },
  { id: 'bossRush', unlockEp: 3, implemented: true },
  { id: 'nightmare', unlockEp: 10, implemented: true },
];

/** Run modifier block consumed by DistrictRuntimeCore (`run.mm`). Multipliers default 1, additive fields 0.
 *  ehp/edmg/espd: enemy HP / damage / speed · haz: hazard damage · eliteHp / bossHp · timer: delivery timer
 *  php/pdmg/pspd/interval/range/crit: courier · pkgHp / pkgDmg: package · cart: cart speed · steamIdle: steam idle phase
 *  slip: control loss (lower acceleration) · extra: share of extra non-elite enemies · reward / killMul / fastBonus /
 *  cleanBonus: settlement · freeSkill: 'elem' = one random element base skill at start. */
export const MM_BASE = Object.freeze({ ehp: 1, edmg: 1, espd: 1, haz: 1, eliteHp: 1, bossHp: 1, timer: 1, php: 1, pdmg: 1, pspd: 1, interval: 1, range: 1, crit: 0,
  pkgHp: 1, pkgDmg: 1, cart: 1, steamIdle: 1, slip: 1, extra: 0, reward: 1, killMul: 1, fastBonus: 0, cleanBonus: 0, freeSkill: null });
const ADD = ['crit', 'extra', 'fastBonus', 'cleanBonus'];

/** 20 modifiers (names = master prompt §13; effect values NEW DESIGN). */
export const MODIFIERS = [
  { id: 'doubleTrouble', eff: { extra: 0.5, reward: 1.25 } },
  { id: 'expressDay', eff: { timer: 0.85, reward: 1.2 } },
  { id: 'glassCourier', eff: { php: 0.6, pdmg: 1.3 } },
  { id: 'elementalChaos', eff: { freeSkill: 'elem', haz: 1.15 } },
  { id: 'luckyDelivery', eff: { crit: 0.10, reward: 1.1 } },
  { id: 'slipperyRoads', eff: { slip: 1.6 } },
  { id: 'rapidPayment', eff: { fastBonus: 0.3 } },
  { id: 'perfectOrder', eff: { pkgHp: 0.6, reward: 1.3 } },
  { id: 'heavyTraffic', eff: { cart: 1.6, ehp: 1.1 } },
  { id: 'shieldedElites', eff: { eliteHp: 1.5, reward: 1.1 } },
  { id: 'steamAlert', eff: { steamIdle: 0.6, haz: 1.2 } },
  { id: 'tightCorners', eff: { range: 0.8 } },
  { id: 'fragileCargo', eff: { pkgDmg: 1.5 } },
  { id: 'highVoltage', eff: { interval: 0.85, edmg: 1.15 } },
  { id: 'frostRoute', eff: { pspd: 0.9, espd: 0.85 } },
  { id: 'longHaul', eff: { timer: 1.25, ehp: 1.15 } },
  { id: 'swiftEnemies', eff: { espd: 1.25 } },
  { id: 'slowSteady', eff: { pspd: 0.85, pdmg: 1.2 } },
  { id: 'bonusBounty', eff: { killMul: 2 } },
  { id: 'cleanRoute', eff: { cleanBonus: 0.5 } },
];
export const MODIFIER_BY_ID = Object.fromEntries(MODIFIERS.map(m => [m.id, m]));
/** Compatibility matrix: pairs that cancel or stack unfairly never roll together. */
export const MODIFIER_CONFLICTS = [['expressDay', 'longHaul'], ['swiftEnemies', 'frostRoute'], ['fragileCargo', 'perfectOrder'], ['slowSteady', 'expressDay'], ['steamAlert', 'elementalChaos'], ['glassCourier', 'cleanRoute']];
export const compatible = (a, b) => a !== b && !MODIFIER_CONFLICTS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

/** Merge effect blocks (multiplicative, additive fields add). */
export function mergeMM(...parts) {
  const m = Object.assign({}, MM_BASE);
  for (const p of parts) if (p) for (const k in p) {
    if (!(k in MM_BASE)) continue;
    if (k === 'freeSkill') m[k] = p[k] || m[k];
    else if (ADD.includes(k)) m[k] += p[k]; else m[k] *= p[k];
  }
  return m;
}
export const modifierMM = ids => mergeMM(...ids.map(id => MODIFIER_BY_ID[id] && MODIFIER_BY_ID[id].eff));

/** Nightmare multiplier block (§13: HP ×1.60, dmg ×1.40, speed ×1.15, hazard ×1.35, reward ×2). */
export const nightmareMM = () => { const c = CONFIG.modes.nightmare; return mergeMM({ ehp: c.hp, edmg: c.dmg, espd: c.speed, haz: c.hazard, reward: c.reward }); };

/** Endless difficulty at delivery k (piecewise linear between the §13 points, flat after delivery 30). */
export function endlessCurve(k) {
  const c = CONFIG.modes.endless.curve; if (k <= c[0][0]) return { hp: c[0][1], dmg: c[0][2] };
  for (let i = 1; i < c.length; i++) if (k <= c[i][0]) { const [a, h0, d0] = c[i - 1], [b, h1, d1] = c[i], f = (k - a) / (b - a); return { hp: h0 + (h1 - h0) * f, dmg: d0 + (d1 - d0) * f }; }
  const l = c[c.length - 1]; return { hp: l[1], dmg: l[2] };
}

/** 30 Time Attack trials: 3 per restaurant (chapters 3 / 7 / 10), fixed seed, base stats (no garage), one fixed skill. */
const TRIAL_LOCALS = [3, 7, 10], TRIAL_SKILLS = ['double_order', 'rapid_payment', 'piercing_card'];
export const TIME_TRIALS = EPISODE_ORDER.flatMap((ep, ei) => TRIAL_LOCALS.map((local, k) => {
  const ch = CHAPTERS.find(c => c.ep === ep && c.local === local), g = CONFIG.modes.timeAttack.grades;
  return { id: `TA_${ep}_${k + 1}`, ep, epIdx: ei + 1, n: ch.n, k, skill: TRIAL_SKILLS[k], seed: 0x7A000000 + ei * 16 + k,
    // grade thresholds in seconds (index 0 = Platinum … 3 = Bronze); never above the chapter timer
    t: g.map(f => Math.min(ch.timer - 1, Math.round(ch.fast * f))) };
}));
export const TRIAL_BY_ID = Object.fromEntries(TIME_TRIALS.map(t => [t.id, t]));
export const GRADES = ['platinum', 'gold', 'silver', 'bronze'];
export const BOSS_RUSH_TIERS = ['mini', 'adv', 'grand'];
