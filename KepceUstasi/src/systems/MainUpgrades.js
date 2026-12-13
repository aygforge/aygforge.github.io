// V1.5 Phase 01 — main progression: Damage / Health / Armor (0–200 each, 600 total), ranks and milestone state.
// Values come from data/v15/economy_v15.json (single source). The six V1.4 upgrades stay as Chef Specializations
// (save.upgrades, unchanged ids/effects) and are NOT counted in the 600 total.
import { q, qpos, sub } from '../core/fixed.js';
import ECO from '../data/v15/economy_v15.json' with { type: 'json' };
import { tickEnergy } from './EnergyService.js';
import { track } from './Counters.js';

export const ECONOMY15 = ECO;
export const MAIN_IDS = ECO.mainUpgrades.order; // ['damage', 'health', 'armor']
export const MAIN_MAX = ECO.mainUpgrades.maxLevel;
export const RANKS = ECO.ranks;

const C = ECO.mainUpgrades.cost;
const COSTS = (() => {
  const out = [0]; // out[L] = cost to go from L-1 to L
  for (let L = 1; L <= MAIN_MAX; L++) {
    const early = Math.min(L, C.softcapLevel);
    const late = Math.max(0, L - C.softcapLevel);
    const mid = (C.midGrowth ?? 1) ** Math.max(0, Math.min(early, C.midTo ?? early) - (C.midFrom ?? early)); // V1.5 Phase 07: steeper after Menemen, capped
    out.push(Math.round(C.base * C.growth ** (early - 1) * mid * C.lateGrowth ** late * (1 + L / C.linearDiv)));
  }
  return out;
})();
export const mainCostTable = () => COSTS.slice();

export const MILESTONES = (() => {
  const t = [];
  for (const r of ECO.milestones.ranges) for (let v = r.from; v <= r.to; v += r.step) t.push(v);
  return t;
})();

const lv = (n) => (Number.isInteger(n) && n >= 0 ? Math.min(MAIN_MAX, n) : 0);

export function mainState(save) {
  const m = (save.mainUpgrades ||= { damage: 0, health: 0, armor: 0, milestonesClaimed: [] });
  for (const id of MAIN_IDS) m[id] = lv(m[id]);
  if (!Array.isArray(m.milestonesClaimed)) m.milestonesClaimed = [];
  return m;
}
export const mainLevel = (save, id) => lv(save.mainUpgrades?.[id]);
export const mainTotal = (save) => MAIN_IDS.reduce((a, id) => a + mainLevel(save, id), 0);

// ---- effects (pure, by level)
export const damageBonusPct = (L) => lv(L) * ECO.mainUpgrades.damage.pctPerLevel; // 0.05 per level
export const healthBonusHp = (L) => Math.floor(lv(L) / ECO.mainUpgrades.health.levelsPerHeart);
export function armorReduction(L) {
  const a = ECO.mainUpgrades.armor;
  const l = lv(L);
  return l ? +((a.maxReduction * l) / (l + a.halfLevel)).toFixed(4) : 0;
}
export function mainEffect(id, L) {
  if (id === 'damage') return damageBonusPct(L);
  if (id === 'health') return healthBonusHp(L);
  return armorReduction(L);
}
export function mainCost(save, id) {
  const L = mainLevel(save, id);
  return L >= MAIN_MAX ? null : COSTS[L + 1];
}

// Atomic purchase: validates id, level, funds (finite, non-negative); changes tips + level together.
// The caller persists right after a success (and rolls back with the returned values if the write fails).
export function buyMain(save, id) {
  if (!MAIN_IDS.includes(id)) return { ok: false, reason: 'unknown' };
  const m = mainState(save);
  const cost = mainCost(save, id);
  if (cost == null) return { ok: false, reason: 'max' };
  const tips = Number(save.tips);
  if (!Number.isFinite(tips) || tips < cost) return { ok: false, reason: 'funds' };
  save.tips = tips - cost;
  m[id] += 1;
  syncEnergyCap(save);
  track(save, 'mainUpg', 1);
  return { ok: true, cost, level: m[id] };
}
export function undoBuyMain(save, id, cost) {
  const m = mainState(save);
  if (m[id] > 0) m[id] -= 1;
  save.tips += cost;
  track(save, 'mainUpg', -1); // the purchase was not saved: take back exactly what it counted
  syncEnergyCap(save);
}

// ---- ranks (no battle bonus: they only raise the energy capacity)
export function rankFor(total) {
  let r = RANKS[0];
  for (const k of RANKS) if (total >= k.minTotal) r = k;
  return r;
}
export const rankOf = (save) => rankFor(mainTotal(save));
export const energyCapFor = (total) => rankFor(total).energyCap;
export function nextRank(save) {
  const t = mainTotal(save);
  return RANKS.find((k) => k.minTotal > t) || null;
}
// Settles regeneration at the OLD capacity first, so time already spent at the old cap is never paid out later.
export function syncEnergyCap(save, now = Date.now()) {
  const e = save.energy;
  if (!e) return undefined;
  const cap = energyCapFor(mainTotal(save));
  if (e.cap !== cap) {
    if (Number.isFinite(e.lastRegenAt)) tickEnergy(e, now);
    e.cap = cap;
  }
  return e.cap;
}

// ---- milestones (45 thresholds). Phase 01: reach state + one-time claim bookkeeping only; rewards come in Phase 02.
export const milestoneId = (v) => `main_${v}`;
export const reachedMilestones = (save) => MILESTONES.filter((v) => mainTotal(save) >= v).map(milestoneId);
export function claimMilestone(save, id, grant = null) {
  const m = mainState(save);
  if (!reachedMilestones(save).includes(id)) return { ok: false, reason: 'not_reached' };
  if (m.milestonesClaimed.includes(id)) return { ok: false, reason: 'claimed' };
  m.milestonesClaimed.push(id);
  if (grant) grant(save, id);
  return { ok: true };
}

// ---- in-battle meters (deterministic, snapshot-safe: plain numbers in run.carry)
// Damage: adds the fractional bonus through a meter, e.g. +5 % -> every 20th damage point one extra.
// V1.8-A: precise 2-decimal arithmetic (src/core/fixed.js) replaces the V1.5 floor-carry meters. The long-run
// total is identical (+20 % of 10 hits = 12 either way), each hit simply carries its exact share now.
export function boostedDamage(run, dmg) {
  const pct = run.perm?.mainDamagePct || 0;
  if (!pct || dmg <= 0) return dmg;
  return qpos(dmg * (1 + pct));
}
// Armor: the reduction share of every incoming hit is absorbed (2 decimals), never more than the hit itself.
export function armoredDamage(run, dmg) {
  const r = run.perm?.mainArmor || 0;
  if (!r || dmg <= 0) return { dmg, absorbed: 0 };
  const absorbed = Math.min(q(dmg), q(dmg * r));
  return { dmg: sub(dmg, absorbed), absorbed };
}
