// Progression — bahşiş, kalıcı geliştirmeler, chapter açılımı ve koşu ödülü.
import { UPGRADES, UPGRADE_BY_ID, MAX_UPGRADE_LEVEL, CHAPTERS, ECONOMY, NORMAL_WAVES } from '../data/content.js';
import { apronHpBonus, defaultEquipment, defaultEquipLevels, weaponBaseBonus, ladleCapacityBonus, V1_POWER } from './Equipment.js';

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
  return { ok: true, cost, level: save.upgrades[id] };
}

export function permStats(save) {
  const tough = upgradeValue(save, 'toughness');
  return {
    capacity: Math.min(15, upgradeValue(save, 'capacity') + ladleCapacityBonus(save.equipLevels)), // V1 enhance, cap 15
    width: upgradeValue(save, 'width'),
    hp: tough.hp + apronHpBonus(save.equipment, save.equipLevels), // Önlük rarity + V1 enhance
    shield: tough.shield,
    mastery: upgradeValue(save, 'mastery'),
    pan: upgradeValue(save, 'pan'),
    spice: upgradeValue(save, 'spice'),
    equip: { ...defaultEquipment(), ...(save.equipment || {}) }, // copied into the run (snapshot-safe)
    equipLevels: { ...defaultEquipLevels(), ...(save.equipLevels || {}) },
    weaponBase: weaponBaseBonus(save.equipment, save.equipLevels), // V1: real +damage on every real normal oil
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

// Stage reward from the JSON: round(baseTips * starMultiplier[stars]) + firstClearTips once.
// Failure keeps the Alpha 0.1 partial formula on the stage's base tips.
export function computeStageReward(stage, { victory, stars, completedWaves, firstClear }) {
  if (!victory) {
    const nw = stage.waves?.length || NORMAL_WAVES; // Alpha 0.4C: 3–6 waves per level
    const w = Math.max(0, Math.min(nw, completedWaves));
    const fail = Math.floor((stage.baseTip * ECONOMY.failFactor * w) / nw);
    return { base: 0, quality: 0, firstBonus: 0, failReward: fail, total: fail };
  }
  const mult = stage.starMultipliers?.[String(stars)] ?? 1;
  const withStars = Math.round(stage.baseTip * mult);
  const firstBonus = firstClear ? stage.firstClearBonus : 0;
  return { base: stage.baseTip, quality: withStars - stage.baseTip, firstBonus, failReward: 0, total: withStars + firstBonus };
}

// Applies a finished campaign run EXACTLY once (runId guard). Everything (tips, stars, unlocks, energy refund,
// unlock events, cleared snapshot) changes in this one object, which the caller persists in a single write.
export function applyStageResult(save, stage, run, { victory, stars }, now = Date.now()) {
  if (save.claimedRuns.includes(run.runId)) return { duplicate: true, reward: null };
  recordQuest(save, 'runs', 1, now);
  recordQuest(save, 'kills', run.stats?.kills || 0, now);
  const st = { ...stageState(save, stage.level) };
  const firstClear = victory && !st.cleared;
  const nw = stage.waves?.length || NORMAL_WAVES;
  const completedWaves = run.wave > nw ? nw : run.stats.completedWaves;
  const reward = computeStageReward(stage, { victory, stars, completedWaves, firstClear });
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
import { scaledDungeonReward, applyBossKitchenResult, applyTowerResult, recordQuest } from './V1Modes.js';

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
  recordQuest(save, 'runs', 1, now);
  recordQuest(save, 'kills', run.stats?.kills || 0, now);
  if (victory) recordQuest(save, 'dungeonWins', 1, now);
  if (dg.dungeonId === 'boss_kitchen' || dg.dungeonId === 'tower') {
    // V1.0 modes: weekly boss seals / tower milestones (each once), same single-write result
    const reward = dg.dungeonId === 'boss_kitchen' ? applyBossKitchenResult(save, run, victory, now) : applyTowerResult(save, dg.towerBlock, victory);
    if (victory) recordQuest(save, dg.dungeonId === 'boss_kitchen' ? 'bossKitchenWins' : 'towerBlocks', 1, now);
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
  save.claimedRuns.push(run.runId);
  if (save.claimedRuns.length > 50) save.claimedRuns.splice(0, save.claimedRuns.length - 50);
  save.activeRun = null;
  save.stats.runs++;
  if (victory) save.stats.wins++;
  return { duplicate: false, reward };
}
