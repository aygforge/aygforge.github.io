// V1.5 Phase 02: one-time chapter rewards (60) and main-upgrade milestone rewards (45), episode completion state.
// Data: src/data/v15/rewards_p02.json. Every reward has its own id and is granted once (id recorded first, then paid).
//  - chapter reward id `chapter_L<level>` is separate from the first-clear bonus (stageProgress); clears from older
//    versions make the reward claimable (no double first-clear payment, the reward itself only once)
//  - milestone ids are MainUpgrades.milestoneId(v) = `main_<v>` (claim bookkeeping from Phase 01)
// Ranks give no battle stats; they only raise the energy capacity (MainUpgrades.syncEnergyCap).
import DATA from '../data/v15/rewards_p02.json' with { type: 'json' };
import { stageByLevel, LEVEL_COUNT } from '../data/stages.js';
import { COSMETICS, grantCosmetic, owns } from '../events/Cosmetics.js';
import { grantEnergy } from './EnergyService.js';
import { MILESTONES, milestoneId, claimMilestone, mainCostTable, mainTotal, RANKS } from './MainUpgrades.js';

export const REWARDS02 = DATA;
export const EPISODES = Math.ceil(LEVEL_COUNT / 10); // 12
export const episodeOf = (level) => Math.ceil(level / 10);
export const chapterInEpisode = (level) => ((level - 1) % 10) + 1;
export const episodeColor = (e) => DATA.episodeColors[(e - 1) % DATA.episodeColors.length];

const lvState = (save, l) => save.stageProgress?.levels?.[l] || null;
const cleared = (save, l) => !!lvState(save, l)?.cleared;

export function p02State(save) {
  const p = (save.p02 ||= { chapterRewards: [], celebrated: [] });
  if (!Array.isArray(p.chapterRewards)) p.chapterRewards = [];
  if (!Array.isArray(p.celebrated)) p.celebrated = [];
  return p;
}

// ---------------------------------------------------------------- chapter rewards
export const CHAPTER_REWARD_LEVELS = (() => {
  const out = [];
  for (let e = 1; e <= EPISODES; e++) for (const c of DATA.chapterRewards.chapters) if ((e - 1) * 10 + c <= LEVEL_COUNT) out.push((e - 1) * 10 + c);
  return out;
})();
export const chapterRewardId = (level) => `chapter_L${level}`;
export const isChapterRewardLevel = (level) => CHAPTER_REWARD_LEVELS.includes(level);

export function chapterReward(level) {
  if (!isChapterRewardLevel(level)) return null;
  const e = episodeOf(level);
  const c = chapterInEpisode(level);
  const slot = DATA.chapterRewards.slots[c];
  const base = stageByLevel(level).baseTip;
  const r = { id: chapterRewardId(level), level, episode: e, chapter: c, tips: 0, parts: 0, energy: 0, seals: 0, cosmetic: null };
  if (slot.tipsXBase) r.tips = Math.round(base * slot.tipsXBase);
  if (slot.partsBase) r.parts = slot.partsBase + (slot.partsPerEpisode || 0) * (e - 1);
  if (slot.energy) r.energy = slot.energy;
  if (slot.seals) r.seals = slot.seals;
  if (c === 10) r.cosmetic = DATA.chapterRewards.cosmeticAtChapter10[e] || null;
  return r;
}

export function chapterRewardState(save, level) {
  if (!isChapterRewardLevel(level)) return 'none';
  if (p02State(save).chapterRewards.includes(chapterRewardId(level))) return 'claimed';
  return cleared(save, level) ? 'ready' : 'locked';
}

// ---------------------------------------------------------------- milestone rewards
const RANK_AT = new Set(RANKS.map((r) => r.minTotal).filter((v) => v > 0));
export function milestoneReward(v) {
  const M = DATA.milestoneRewards;
  const costs = mainCostTable();
  const per = Math.min(costs.length - 1, Math.max(1, Math.ceil(v / 3)));
  return {
    id: milestoneId(v),
    value: v,
    tips: Math.round(costs[per] * M.tipsShareOfLevelCost),
    parts: M.partsBase + Math.floor(v / 5) * M.partsPerFiveLevels,
    energy: RANK_AT.has(v) ? M.energyAtRankThresholds : 0,
    seals: 0,
    cosmetic: M.cosmetics[v] || null,
  };
}
export const MILESTONE_REWARDS = MILESTONES.map(milestoneReward);

export function milestoneState(save, v) {
  if ((save.mainUpgrades?.milestonesClaimed || []).includes(milestoneId(v))) return 'claimed';
  return mainTotal(save) >= v ? 'ready' : 'locked';
}

// ---------------------------------------------------------------- grant (one bundle)
// A cosmetic that is already owned (bought in the shop) is paid as tips instead, so nothing is lost.
export function grantBundle(save, r, source, now = Date.now()) {
  const out = { tips: r.tips || 0, parts: r.parts || 0, energy: r.energy || 0, seals: r.seals || 0, cosmetic: null, cosmeticTips: 0 };
  if (r.cosmetic && COSMETICS[r.cosmetic]) {
    if (!owns(save, r.cosmetic) && grantCosmetic(save, r.cosmetic, source, now)) out.cosmetic = r.cosmetic;
    else out.cosmeticTips = Math.round((COSMETICS[r.cosmetic].price || 0) * DATA.ownedCosmeticTipsShare);
  }
  save.tips = (Number.isFinite(save.tips) ? save.tips : 0) + out.tips + out.cosmeticTips;
  save.currencyParts = (Number.isFinite(save.currencyParts) ? save.currencyParts : 0) + out.parts;
  save.bossSeals = (Number.isFinite(save.bossSeals) ? save.bossSeals : 0) + out.seals;
  if (out.energy && save.energy) grantEnergy(save.energy, out.energy, now);
  return out;
}

export function claimChapterReward(save, level, now = Date.now()) {
  const st = chapterRewardState(save, level);
  if (st !== 'ready') return { ok: false, reason: st };
  const r = chapterReward(level);
  p02State(save).chapterRewards.push(r.id); // recorded before paying: a second tap / callback finds 'claimed'
  return { ok: true, granted: grantBundle(save, r, r.id, now) };
}

export function claimMilestoneReward(save, v, now = Date.now()) {
  if (!MILESTONES.includes(v)) return { ok: false, reason: 'none' };
  let granted = null;
  const res = claimMilestone(save, milestoneId(v), (s) => (granted = grantBundle(s, milestoneReward(v), milestoneId(v), now)));
  return res.ok ? { ok: true, granted } : res;
}

// ---------------------------------------------------------------- notification counts (only real claimable rewards)
export const readyChapterRewards = (save) => CHAPTER_REWARD_LEVELS.filter((l) => chapterRewardState(save, l) === 'ready');
export const readyMilestones = (save) => MILESTONES.filter((v) => milestoneState(save, v) === 'ready');

// ---------------------------------------------------------------- episodes
export const episodeComplete = (save, e) => cleared(save, Math.min(LEVEL_COUNT, e * 10));
export const completedEpisodes = (save) => Array.from({ length: EPISODES }, (_, i) => i + 1).filter((e) => episodeComplete(save, e));
// episodes completed but not celebrated yet (an old save's past episodes are marked celebrated by the migration)
export const pendingCelebrations = (save) => completedEpisodes(save).filter((e) => !p02State(save).celebrated.includes(e));
export function markCelebrated(save, e) {
  const p = p02State(save);
  if (p.celebrated.includes(e)) return false;
  p.celebrated.push(e);
  return true;
}
