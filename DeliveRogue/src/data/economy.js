// data/economy.js — Phase 12 Economy & Platform (Master Prompt §15). Single currency: coins.
// Everything here is config: the chapter base curve, the delivery reward formula, the failure / repeat-fail rule,
// the optional coin sinks, the 5 rewarded-ad placements and the 5 IAP products. Numbers marked NEW DESIGN are not
// given by the master prompt.

/** Episode start base / first boss reward (master prompt §15: E1 100/400 … E10 370/1500). */
export const EPISODE_ECON = {
  COF: [100, 400], BRG: [130, 500], SUS: [160, 600], DON: [190, 700], DES: [220, 800],
  PIZ: [250, 900], VEG: [280, 1000], FSH: [310, 1100], KUM: [340, 1200], TAC: [370, 1500],
};
/** NEW DESIGN: chapter base inside a district = start × (1 + 7 % per chapter); the boss final = start × 1.9. Rounded to 5. */
export const CURVE = { perChapter: 0.07, final: 1.9 };
const r5 = v => Math.round(v / 5) * 5;
export function chapterBase(ch) {
  const start = (EPISODE_ECON[ch.ep] || EPISODE_ECON.COF)[0];
  return r5(ch.local >= 12 ? start * CURVE.final : start * (1 + CURVE.perChapter * (ch.local - 1)));
}

/** Delivery reward bonuses (§15): first clear +50 %, this run's 2★ +15 % / 3★ +30 % (not added together), package +%, risk +10 %. */
export const BONUS = { first: 0.5, perf2: 0.15, perf3: 0.3, risk: 0.1 };
/**
 * round(base × (1 + first + performance + package + risk) × mode). Returns the parts (each already × mode) so the
 * summary can show them; `total` is the delivery reward (kill / skill / boss / mastery coins are separate ledger items).
 */
export function deliveryReward(base, { first = false, stars = 0, pkgReward = 1, risky = false, modeMul = 1 } = {}) {
  const perf = stars >= 3 ? BONUS.perf3 : stars === 2 ? BONUS.perf2 : 0, pkg = Math.max(0, (pkgReward || 1) - 1), risk = risky ? BONUS.risk : 0, fb = first ? BONUS.first : 0;
  const part = p => Math.round(base * p * modeMul);
  const total = Math.round(base * (1 + fb + perf + pkg + risk) * modeMul);
  return { base: Math.round(base * modeMul), first: part(fb), perf: part(perf), pkg: part(pkg), risk: part(risk), total };
}

/** Failure (NEW DESIGN): consolation only with ≥30 % route progress and ≥15 s; repeated fails on the same chapter decay (anti fail-farming). */
export const FAIL = { minProgress: 0.3, minTime: 15, pct: 0.15, decay: [1, 0.5, 0.25, 0], xpDecay: [1, 0.5, 0.25, 0] };
export const failDecay = streak => FAIL.decay[Math.min(streak, FAIL.decay.length - 1)];

/** Optional coin sinks (NEW DESIGN costs). The free core never needs them. */
export const SINKS = {
  reroll: { costs: [100, 250], modes: ['campaign', 'nightmare'] },   // extra skill rerolls after the free ones, max 2 per run
  dailyRefresh: { cost: 150, perDay: 1 },                             // replace one unfinished, unclaimed daily task
};

/** Rewarded ads — 5 placements (§15). Limits are counted from successful, earned callbacks in the ledger. */
export const AD_PLACEMENTS = {
  delivery_double: { scene: 'RunSummary', limit: 'run' },              // + base reward once per run / delivery
  emergency_revival: { scene: 'FightScene', limit: 'run', modes: ['campaign', 'nightmare'] },
  extra_skill_reroll: { scene: 'FightScene', limit: 'run', modes: ['campaign', 'nightmare'] },
  daily_gift: { scene: 'MetaHub', coins: 250, perDay: 1 },
  garage_bonus: { scene: 'Garage', coins: 500, perDay: 2 },
};
/** Revival (§15): courier 50 % max HP, package +30 % max (positive, clamped), +15 s timer, 3 s invulnerability. */
export const REVIVE = { hp: 0.5, pkg: 0.3, time: 15, inv: 3, reasons: ['hp', 'time'] };

/** IAP — 5 products (USD reference only; the real store price string is read from the platform). */
export const IAP_PRODUCTS = [
  { id: 'coins_small', coins: 1000, usd: 0.99, type: 'consumable' },
  { id: 'starter_pack', coins: 2000, usd: 1.99, type: 'once' },
  { id: 'coins_medium', coins: 4000, usd: 2.99, type: 'consumable' },
  { id: 'coins_large', coins: 10000, usd: 5.99, type: 'consumable' },
  { id: 'supporter_pack', coins: 3000, usd: 4.99, type: 'once', badge: 'supporter' },
];
export const IAP_BY_ID = Object.fromEntries(IAP_PRODUCTS.map(p => [p.id, p]));
