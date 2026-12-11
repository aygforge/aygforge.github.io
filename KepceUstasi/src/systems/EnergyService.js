// EnergyService — V1.5 Phase 01 energy rules (data/v15/economy_v15.json -> energy; capacity from the rank).
// Pure functions: they take the save's energy object + a UTC timestamp (ms) and update it; persisting is the caller's job.
//  - start 30, entry 5, +1 every 3 min (offline too); natural regen stops at the capacity (rank: 30..75)
//  - energy above the capacity (rewards, ads, migration gift) is KEPT; time spent at/above the cap is not stored up
//  - ONE debit per runId (resume / reload never charges twice)
//  - first valid attempt of Menemen L1–L3 is free (once per level; restored if the start never happened)
//  - rewarded ad: +10, at most 5 per UTC day; an unverified ad gives nothing and uses no right
import ECO from '../data/v15/economy_v15.json' with { type: 'json' };

const E = ECO.energy;
export const RUN_ENERGY_COST = E.costPerRun;
export const ENERGY = {
  initial: E.initial,
  max: E.initial, // base capacity (rank 0); the live capacity is energy.cap (MainUpgrades.syncEnergyCap)
  costPerRun: E.costPerRun,
  regenMinutesPerPoint: E.regenMinutesPerPoint,
  adAmount: E.adRewardAmount,
  dailyAdFullRefills: E.adRewardsPerUtcDay, // name kept for the V1.4 UI: daily rewarded-energy rights
  freeFirstAttemptLevels: E.freeFirstAttemptLevels,
  firstClearRefundLevels: [], // V1.5: replaced by the free first attempt (no double benefit)
};
const MIN = 60 * 1000;
const INTERVAL = ENERGY.regenMinutesPerPoint * MIN;

export const utcDay = (now) => new Date(now).toISOString().slice(0, 10);
export const energyCap = (e) => (Number.isFinite(e?.cap) && e.cap >= ENERGY.max ? e.cap : ENERGY.max);

export function defaultEnergy(now) {
  return {
    value: ENERGY.initial, cap: ENERGY.max, lastRegenAt: now, adDay: utcDay(now), adUsed: 0,
    debitedRuns: [], refundedLevels: [], freeUsed: [], pendingStart: null,
  };
}

function sane(e, now) {
  if (!Number.isFinite(e.value) || e.value < 0) e.value = 0;
  e.value = Math.floor(e.value);
  if (!Number.isFinite(e.lastRegenAt) || now < e.lastRegenAt) e.lastRegenAt = now; // clock went back: no energy
  e.debitedRuns ||= [];
  e.freeUsed ||= [];
}

// Apply offline/online regeneration up to the capacity. Never removes energy above the capacity.
export function tickEnergy(e, now) {
  sane(e, now);
  const cap = energyCap(e);
  if (e.value >= cap) {
    e.lastRegenAt = now; // at/above the cap: no hidden stockpile
  } else {
    const n = Math.floor((now - e.lastRegenAt) / INTERVAL);
    if (n > 0) {
      e.value = Math.min(cap, e.value + n);
      e.lastRegenAt = e.value >= cap ? now : e.lastRegenAt + n * INTERVAL; // carry the remainder
    }
  }
  const day = utcDay(now);
  if (e.adDay !== day) {
    e.adDay = day;
    e.adUsed = 0;
  }
  return e;
}

export function msToNextPoint(e, now) {
  if (e.value >= energyCap(e)) return 0;
  return Math.max(0, e.lastRegenAt + INTERVAL - now);
}

export function msToUtcReset(now) {
  const d = new Date(now);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1) - now;
}

export const hasFreeAttempt = (e, level) => level != null && ENERGY.freeFirstAttemptLevels.includes(level) && !(e.freeUsed || []).includes(level);

// One debit per runId. opts.freeLevel: campaign level whose first valid attempt is free.
// The start is recorded as pending until the battle scene confirms it (confirmStart); an unconfirmed start is
// refunded once by settlePendingStart (technical start failure never costs energy or the free attempt).
export function debitForRun(e, runId, now, cost = ENERGY.costPerRun, opts = {}) {
  tickEnergy(e, now);
  if (e.debitedRuns.includes(runId)) return { ok: true, charged: 0 };
  const free = hasFreeAttempt(e, opts.freeLevel);
  const price = free ? 0 : cost;
  if (e.value < price) return { ok: false, charged: 0, reason: 'energy' };
  const wasFull = e.value >= energyCap(e);
  e.value -= price;
  if (wasFull && e.value < energyCap(e)) e.lastRegenAt = now; // regen starts when energy drops below the cap
  if (free) e.freeUsed.push(opts.freeLevel);
  e.debitedRuns.push(runId);
  if (e.debitedRuns.length > 60) e.debitedRuns.splice(0, e.debitedRuns.length - 60);
  e.pendingStart = { runId, charged: price, freeLevel: free ? opts.freeLevel : null, at: now };
  return { ok: true, charged: price, free };
}

export function confirmStart(e, runId) {
  if (e?.pendingStart && e.pendingStart.runId === runId) {
    e.pendingStart = null;
    return true;
  }
  return false;
}

// Called when the menu opens: a start that never reached the battle is refunded exactly once.
export function settlePendingStart(e) {
  const p = e?.pendingStart;
  if (!p) return null;
  e.pendingStart = null;
  e.value += p.charged || 0; // refund may exceed the cap (it was the player's energy)
  if (p.freeLevel != null) e.freeUsed = (e.freeUsed || []).filter((l) => l !== p.freeLevel);
  return { refunded: p.charged || 0, freeRestored: p.freeLevel };
}

export function adRefillsLeft(e, now) {
  tickEnergy(e, now);
  return Math.max(0, ENERGY.dailyAdFullRefills - e.adUsed);
}

// Only a VERIFIED rewarded-ad result grants +10 (may go above the capacity). Unavailable / failed / cancelled -> nothing.
export function applyAdRefill(e, adResult, now) {
  tickEnergy(e, now);
  if (!adResult || adResult.status !== 'rewarded' || adResult.verified !== true) return { ok: false, reason: 'not_verified' };
  if (e.adUsed >= ENERGY.dailyAdFullRefills) return { ok: false, reason: 'daily_limit' };
  e.adUsed++;
  e.value += ENERGY.adAmount;
  if (e.value >= energyCap(e)) e.lastRegenAt = now;
  return { ok: true, amount: ENERGY.adAmount };
}

// Reward energy (gifts etc.): added on top, never clipped.
export function grantEnergy(e, amount, now) {
  tickEnergy(e, now);
  const n = Math.max(0, Math.floor(Number(amount) || 0));
  e.value += n;
  if (e.value >= energyCap(e)) e.lastRegenAt = now;
  return n;
}

// V1.4 first-clear refund kept for old call sites; V1.5 has no refund levels (free first attempt instead) -> 0.
export function refundFirstClear(e, level, amount, now) {
  tickEnergy(e, now);
  if (!amount || !ENERGY.firstClearRefundLevels.includes(level) || e.refundedLevels.includes(level)) return 0;
  e.refundedLevels.push(level);
  e.value += amount;
  return amount;
}
