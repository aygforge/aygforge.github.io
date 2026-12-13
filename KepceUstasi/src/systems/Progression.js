// Progression — bahşiş, kalıcı geliştirmeler, chapter açılımı ve koşu ödülü.
import { UPGRADES, UPGRADE_BY_ID, MAX_UPGRADE_LEVEL, CHAPTERS, ECONOMY, NORMAL_WAVES, ENEMIES as ENEMIES_REF } from '../data/content.js';
import { apronHpBonus, defaultEquipment, defaultEquipLevels, weaponBaseBonus, ladleCapacityBonus, V1_POWER, masteryOf } from './Equipment.js';
import { mainLevel, damageBonusPct, healthBonusHp, armorReduction, MAIN_IDS, ECONOMY15 } from './MainUpgrades.js';

export function upgradeValue(save, id) {
  const u = UPGRADE_BY_ID[id];
  const lvl = Math.max(1, Math.min(MAX_UPGRADE_LEVEL, save.upgrades[id] || 1));
  return u.values[lvl - 1];
}

export function upgradeCost(save, id) {
  const lvl = save.upgrades[id] || 1;
  if (lvl >= MAX_UPGRADE_LEVEL) return null;
  return UPGRADE_BY_ID[id].costs[lvl - 1];
}

// Atomic purchase: check -> subtract -> level up. Caller persists immediately after success.
export function purchaseUpgrade(save, id) {
  if (!UPGRADE_BY_ID[id]) return { ok: false, reason: 'unknown' };
  const cost = upgradeCost(save, id);
  if (cost == null) return { ok: false, reason: 'max' };
  if (save.tips < cost) return { ok: false, reason: 'funds' };
  save.tips -= cost;
  save.upgrades[id] = (save.upgrades[id] || 1) + 1;
  track(save, 'specUpg', 1);
  return { ok: true, cost, level: save.upgrades[id] };
}

export function permStats(save) {
  const tough = upgradeValue(save, 'toughness');
  return {
    capacity: Math.min(15, upgradeValue(save, 'capacity') + ladleCapacityBonus(save.equipLevels)), // V1 enhance, cap 15
    width: upgradeValue(save, 'width'),
    // V1.5: + main Health (+1 heart / 3 levels). Specialization (toughness) and equipment keep their own share.
    hp: tough.hp + apronHpBonus(save.equipment, save.equipLevels) + healthBonusHp(mainLevel(save, 'health')),
    // V1.5 Phase 04 equipment mastery (5/10/15/20): own effects, never a copy of a main upgrade / specialization
    shield: tough.shield + (masteryOf(save.equipLevels, 'apron')?.startShield || 0),
    apronShieldCap: masteryOf(save.equipLevels, 'apron')?.cap || 0,
    eqCrit: masteryOf(save.equipLevels, 'weapon')?.crit || 0,
    eqCritDmg: masteryOf(save.equipLevels, 'weapon')?.critDmg || 0,
    ladleMastery: masteryOf(save.equipLevels, 'ladle') || null,
    panArea: masteryOf(save.equipLevels, 'pan') || null,
    mastery: upgradeValue(save, 'mastery'),
    pan: upgradeValue(save, 'pan'),
    spice: upgradeValue(save, 'spice'),
    equip: { ...defaultEquipment(), ...(save.equipment || {}) }, // copied into the run (snapshot-safe)
    equipLevels: { ...defaultEquipLevels(), ...(save.equipLevels || {}) },
    weaponBase: weaponBaseBonus(save.equipment, save.equipLevels), // V1: real +damage on every real normal oil
    // V1.5 main upgrades (one shared calculation; CombatResolver / EnemyDirector consume these through meters)
    mainDamagePct: damageBonusPct(mainLevel(save, 'damage')),
    mainArmor: armorReduction(mainLevel(save, 'armor')),
  };
}

export function isUnlocked(save, chapterIndex) {
  return chapterIndex <= (save.highestUnlocked || 1);
}

/**
 * Run reward (GDD §13).
 * victory: base + quality bonus (2★ +15 %, 3★ +30 %) + first clear bonus once.
 * defeat: floor(base * 0.70 * completedNormalWaves / 6).
 */
export function computeReward(chapter, { victory, stars, completedWaves, firstClear }) {
  const base = chapter.baseTip;
  if (!victory) {
    const w = Math.max(0, Math.min(NORMAL_WAVES, completedWaves));
    return { base: 0, quality: 0, firstBonus: 0, failReward: Math.floor((base * ECONOMY.failFactor * w) / NORMAL_WAVES), total: Math.floor((base * ECONOMY.failFactor * w) / NORMAL_WAVES) };
  }
  const quality = stars >= 3 ? Math.round(base * ECONOMY.star3Bonus) : stars === 2 ? Math.round(base * ECONOMY.star2Bonus) : 0;
  const firstBonus = firstClear ? chapter.firstClearBonus : 0;
  return { base, quality, firstBonus, failReward: 0, total: base + quality + firstBonus };
}

// Applies a finished run to the save exactly once (guarded by runId).
export function applyRunResult(save, chapter, run, { victory, stars }) {
  if (save.claimedRuns.includes(run.runId)) return { duplicate: true, reward: null };
  const chapState = save.chapters[chapter.id] || { stars: 0, cleared: false, plays: 0 };
  const firstClear = victory && !chapState.cleared;
  const completedWaves = run.wave > NORMAL_WAVES ? NORMAL_WAVES : run.stats.completedWaves;
  const reward = computeReward(chapter, { victory, stars, completedWaves, firstClear });
  save.tips += reward.total;
  chapState.plays++;
  if (victory) {
    chapState.cleared = true;
    chapState.stars = Math.max(chapState.stars, stars);
    const next = CHAPTERS.find((c) => c.index === chapter.index + 1);
    if (next) save.highestUnlocked = Math.max(save.highestUnlocked, next.index);
  }
  save.chapters[chapter.id] = chapState;
  save.claimedRuns.push(run.runId);
  if (save.claimedRuns.length > 50) save.claimedRuns.splice(0, save.claimedRuns.length - 50);
  save.activeRun = null; // the snapshot is cleared in the same atomic write
  save.stats.runs++;
  if (victory) save.stats.wins++;
  return { duplicate: false, reward, firstClear };
}

export { UPGRADES };

// ---------------------------------------------------------------- Alpha 0.4A campaign levels
import { refundFirstClear } from './EnergyService.js';
import { LEVEL_COUNT } from '../data/stages.js';

export function stageState(save, level) {
  return save.stageProgress.levels[level] || { stars: 0, cleared: false, plays: 0 };
}
export const isStageUnlocked = (save, level) => level >= 1 && level <= LEVEL_COUNT && level <= save.stageProgress.highestUnlocked;
// "current" level for the main menu: the first unlocked level that is not cleared yet (or the last one)
export function currentLevel(save) {
  const h = Math.min(LEVEL_COUNT, save.stageProgress.highestUnlocked);
  for (let l = 1; l <= h; l++) if (!stageState(save, l).cleared) return l;
  return h;
}

// V1.5 Phase 01 stage reward (economy_v15.json -> tips):
//  - kill tips: killPoolShare × baseTip, paid per planned enemy killed (weight = its HP); kept on a normal defeat
//  - victory bonus: round(baseTip × starMultiplier) − kill pool (so a full win pays the same as V1.4.9)
//  - first clear bonus: separate, once per level (never again for a level cleared before)
//  - voluntary abandon: 0 tips
// tipBonusBase = what the rewarded "+40 % tips" ad may multiply (kills + victory, never the one-time first clear bonus).
export function stagePlan(stage) {
  const plan = {};
  for (const w of stage.waves || []) for (const [t, n] of Object.entries(w)) plan[t] = (plan[t] || 0) + n;
  for (const t of stage.finals || [stage.boss]) if (t) plan[t] = (plan[t] || 0) + 1;
  return plan;
}
function enemyWeight(stage, type) {
  if (stage.balance?.hp?.[type] != null) return stage.balance.hp[type];
  if ((stage.finals || [stage.boss]).includes(type)) return stage.balance?.bossHp ?? ENEMIES_REF[type]?.hp ?? 1;
  return ENEMIES_REF[type]?.hp ?? 1;
}
export function killTips(stage, killsByType = {}) {
  const pool = Math.round(stage.baseTip * ECONOMY15.tips.killPoolShare);
  const plan = stagePlan(stage);
  let total = 0;
  let got = 0;
  for (const [t, n] of Object.entries(plan)) {
    const w = enemyWeight(stage, t) * n;
    total += w;
    got += enemyWeight(stage, t) * Math.min(n, Math.max(0, killsByType[t] || 0));
  }
  return { pool, earned: total ? Math.floor((pool * got) / total) : 0 };
}
export function computeStageReward(stage, { victory, stars, firstClear, killsByType = {}, abandoned = false }) {
  const none = { base: 0, quality: 0, firstBonus: 0, failReward: 0, kills: 0, victoryBonus: 0, total: 0, tipBonusBase: 0, abandoned };
  if (abandoned && !victory) return none;
  const k = killTips(stage, killsByType);
  if (!victory) return { ...none, failReward: k.earned, kills: k.earned, total: k.earned, tipBonusBase: k.earned };
  const mult = stage.starMultipliers?.[String(stars)] ?? 1;
  const withStars = Math.round(stage.baseTip * mult);
  const firstBonus = firstClear ? stage.firstClearBonus : 0;
  return {
    base: stage.baseTip, quality: withStars - stage.baseTip, firstBonus, failReward: 0,
    kills: k.pool, victoryBonus: withStars - k.pool, total: withStars + firstBonus, tipBonusBase: withStars, abandoned: false,
  };
}

// Applies a finished campaign run EXACTLY once (runId guard). Everything (tips, stars, unlocks, energy refund,
// unlock events, cleared snapshot) changes in this one object, which the caller persists in a single write.
export function applyStageResult(save, stage, run, { victory, stars, abandoned = false }, now = Date.now()) {
  const opts = { abandoned };
  if (save.claimedRuns.includes(run.runId)) return { duplicate: true, reward: null };
  jarSettle(save, now); // Phase 03: income so far keeps the old chapter rate
  rollQuests(save, now);
  const st = { ...stageState(save, stage.level) };
  const firstClear = victory && !st.cleared;
  // V1.7: a half battle saved before V1.7 was played with the V1.6 waves -> kill tips use that plan (no loss / double)
  const planStage = stage.legacyWaves && !(run.encounterV >= 2) ? { ...stage, waves: stage.legacyWaves } : stage;
  const reward = computeStageReward(planStage, { victory, stars, firstClear, killsByType: run.stats?.killsByType || {}, abandoned: !!opts.abandoned });
  save.tips += reward.total;
  st.plays++;
  let energyRefund = 0;
  const unlocked = [];
  if (victory) {
    st.cleared = true;
    st.stars = Math.max(st.stars, stars);
    if (stage.level < LEVEL_COUNT) save.stageProgress.highestUnlocked = Math.max(save.stageProgress.highestUnlocked, stage.level + 1);
    if (firstClear) {
      energyRefund = refundFirstClear(save.energy, stage.level, stage.firstClearEnergyRefund, now);
      for (const id of stage.unlocksOnFirstClear) {
        if (save.unlockEvents.some((u) => u.id === id)) continue;
        save.unlockEvents.push({ id, level: stage.level, at: now });
        unlocked.push(id);
        if (id.includes('_grant_') && !save.pendingGrants.includes(id)) save.pendingGrants.push(id);
      }
      settleGrants(save); // Alpha 0.4B: grants are paid in the same atomic result write
    }
  }
  save.stageProgress.levels[stage.level] = st;
  trackRun(save, stage, run, { victory, stars, abandoned: !!opts.abandoned, mode: 'campaign', tipsEarned: reward.total }, now);
  jarSettle(save, now); // the new rate applies only from now on
  rollQuests(save, now); // a quest unlock (L2) opens the first period right away
  save.claimedRuns.push(run.runId);
  if (save.claimedRuns.length > 50) save.claimedRuns.splice(0, save.claimedRuns.length - 50);
  save.activeRun = null;
  save.stats.runs++;
  if (victory) save.stats.wins++;
  // seasonal events: +snowflakes for normal wins, quest progress, the secret Santa Potato hat (never changes tips)
  const event = EVENT_CONFIGS.map((cfg) => ({ eventId: cfg.eventId, ...onNormalStageResult(save, cfg, run, victory, now) }));
  return { duplicate: false, reward, firstClear, energyRefund, unlocked, event };
}

// Şef Gücü (SG): a UI guide only — 100 + Σ weight*(upgradeLevel-1) + equipped item power. No hidden multiplier, no lock.
import { ECONOMY04 } from '../data/stages.js';
export function chefPower(save) {
  const w = ECONOMY04.chefPower.upgradeWeights;
  let p = 100;
  for (const [id, weight] of Object.entries(w)) p += weight * ((save.upgrades[id] || 1) - 1);
  for (const id of MAIN_IDS) p += ECONOMY15.mainUpgrades.chefPowerWeight[id] * mainLevel(save, id); // V1.5 main levels
  for (const item of ECONOMY04.equipment.items) {
    const rar = save.equipment?.[item.slot] || 'common';
    p += item.power[rar] ?? V1_POWER[rar]?.[item.slot] ?? 0;
    p += (save.equipLevels?.[item.slot] || 0) * V1_POWER.perEnhance[item.slot];
  }
  return p;
}

// ---------------------------------------------------------------- Alpha 0.4B: parts grants + dungeons
import { utcDay } from './EnergyService.js';

// Pays recorded grants (e.g. "materials_starter_grant_18" from L15) exactly once.
export function settleGrants(save) {
  save.paidGrants ||= [];
  for (const id of save.pendingGrants || []) {
    if (save.paidGrants.includes(id)) continue;
    const m = /_grant_(\d+)$/.exec(id);
    if (m) save.currencyParts += Number(m[1]);
    save.paidGrants.push(id);
  }
  save.pendingGrants = [];
  return save;
}

import { EVENT_CONFIGS } from '../events/EventManager.js';
import { onNormalStageResult } from '../events/EventProgress.js';
import { scaledDungeonReward, applyBossKitchenResult, applyTowerResult } from './V1Modes.js';
import { jarSettle, rollQuests, trackRun } from './Daily.js';
import { track } from './Counters.js';

// UTC-day reset of dungeon full-reward rights.
export function dungeonDaily(save, now = Date.now()) {
  const d = (save.dungeonDaily ||= {});
  d.fullUsed ||= {};
  d.cleared ||= {};
  const day = utcDay(now);
  if (d.day !== day) {
    d.day = day;
    d.fullUsed = {};
  }
  return d;
}
export const isDungeonUnlocked = (save, dg) => !!stageState(save, dg.unlockedAfterLevel).cleared;
export function dungeonFullLeft(save, dg, now = Date.now()) {
  return Math.max(0, dg.reward.fullRewardRunsPerUtcDay - (dungeonDaily(save, now).fullUsed[dg.dungeonId] || 0));
}

// Dungeon result, once per runId. Win: full reward (2 per UTC day) else repeat reward; first clear bonus once.
// Loss: nothing (energy stays spent, no daily right used).
export function applyDungeonResult(save, dg, run, { victory }, now = Date.now()) {
  if (save.claimedRuns.includes(run.runId)) return { duplicate: true, reward: null };
  rollQuests(save, now);
  if (dg.dungeonId === 'boss_kitchen' || dg.dungeonId === 'tower') {
    // V1.0 modes: weekly boss seals / tower milestones (each once), same single-write result
    const reward = dg.dungeonId === 'boss_kitchen' ? applyBossKitchenResult(save, run, victory, now) : applyTowerResult(save, dg.towerBlock, victory);
    trackRun(save, dg, run, { victory, mode: dg.dungeonId, tipsEarned: reward?.tips || 0 }, now);
    save.claimedRuns.push(run.runId);
    if (save.claimedRuns.length > 50) save.claimedRuns.splice(0, save.claimedRuns.length - 50);
    save.activeRun = null;
    save.stats.runs++;
    if (victory) save.stats.wins++;
    return { duplicate: false, reward };
  }
  const d = dungeonDaily(save, now);
  const def = scaledDungeonReward(save, dg.dungeonId, dg.reward); // V1: grows with the highest cleared level (L1–30 unchanged)
  const reward = { tips: 0, parts: 0, full: false, firstBonus: 0, total: 0 };
  if (victory) {
    reward.full = (d.fullUsed[dg.dungeonId] || 0) < def.fullRewardRunsPerUtcDay;
    if (reward.full) d.fullUsed[dg.dungeonId] = (d.fullUsed[dg.dungeonId] || 0) + 1;
    reward.tips = (reward.full ? def.fullRewardTips : def.repeatRewardTips) || 0;
    reward.parts = (reward.full ? def.fullRewardParts : def.repeatRewardParts) || 0;
    if (!d.cleared[dg.dungeonId]) {
      d.cleared[dg.dungeonId] = true;
      reward.firstBonus = def.firstClearPartsBonus || def.firstClearExtraTips || 0;
      if (def.firstClearPartsBonus) reward.parts += def.firstClearPartsBonus;
      if (def.firstClearExtraTips) reward.tips += def.firstClearExtraTips;
    }
    save.tips += reward.tips;
    save.currencyParts += reward.parts;
    reward.total = reward.tips;
  }
  trackRun(save, dg, run, { victory, mode: 'dungeon', tipsEarned: reward.tips }, now);
  save.claimedRuns.push(run.runId);
  if (save.claimedRuns.length > 50) save.claimedRuns.splice(0, save.claimedRuns.length - 50);
  save.activeRun = null;
  save.stats.runs++;
  if (victory) save.stats.wins++;
  return { duplicate: false, reward };
}
