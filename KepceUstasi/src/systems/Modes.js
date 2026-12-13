// V1.5 Phase 05 — alternative modes: Recipe Challenges (180 stages, stars + milestones), dungeons and Boss Kitchen
// (daily entries, no energy), Cauldron Tower (100 floors, 5 energy). Stage content: src/data/modeStages.js;
// values: src/data/v15/modes_p05.json. Rules used everywhere here:
//  - one result per runId (save.claimedRuns); the whole result is ONE object change, persisted in one write
//  - a star / first win / tower first clear / milestone is recorded once and paid once
//  - an entry is spent when the battle is launched (once per runId); a start that never reached the battle is
//    refunded by the menu exactly like energy (pendingEntry); a revive costs nothing extra
//  - an ad entry is granted only after a verified reward (Monetization.consumeAdReward); a failed ad changes nothing
//  - the shared interstitial counter is untouched here (GameScene counts every finished run the same way)
import { MODES, CH, DG, BK, TW, EPISODES, BOSS_LEVELS, famById, challengeId, dungeonStageId, bossStageId, towerStageId, ALL_CHALLENGE_IDS } from '../data/modeStages.js';
import { findChapter, stageByLevel, dungeonById } from '../data/stages.js';
import { utcDay } from './EnergyService.js';
import { consumeAdReward } from './Monetization.js';
import { grantBundle } from './Rewards.js';
import { SETS, grantSet } from '../events/Cosmetics.js';
import { scaledDungeonReward, highestCleared } from './V1Modes.js';
import { killTips } from './Progression.js';
import { trackRun, rollQuests, jarSettle } from './Daily.js';
import { p03State } from './Counters.js';
import { LM_EN } from '../lang.js';
import { defaultP05, migrateToP05 } from './SaveService.js';

export { MODES, CH, DG, BK, TW, BOSS_LEVELS, ALL_CHALLENGE_IDS, challengeId, dungeonStageId, bossStageId, towerStageId };
const T = (tr, en) => (LM_EN ? en : tr);
const cleared = (save, l) => !!save.stageProgress?.levels?.[l]?.cleared;
export const DUNGEON_IDS = Object.keys(DG.unlock);

// the two special cosmetic sets (existing cosmetics, grouped; never sold as a set)
for (const [id, s] of Object.entries(MODES.sets)) if (!SETS[id]) SETS[id] = { name: T(s.tr, s.en), rarity: 'legendary', pieces: [...s.pieces] };

// ---------------------------------------------------------------- save
export function p05State(save) {
  const d = defaultP05();
  const p = (save.p05 ||= d);
  for (const k of Object.keys(d)) if (p[k] === undefined) p[k] = d[k];
  for (const k of Object.keys(d.ch)) p.ch[k] ||= d.ch[k];
  for (const k of Object.keys(d.dg)) p.dg[k] ??= d.dg[k];
  for (const k of Object.keys(d.bk)) p.bk[k] ??= d.bk[k];
  for (const k of Object.keys(d.tw)) p.tw[k] ??= d.tw[k];
  return p;
}
export { migrateToP05 };

// ---------------------------------------------------------------- unlocks
export const challengesUnlocked = (save) => cleared(save, CH.unlockAfterLevel);
export const challengeEpisodeOpen = (save, ep) => challengesUnlocked(save) && cleared(save, ep * 10);
export const dungeonUnlocked = (save, id) => cleared(save, DG.unlock[id]);
export const bossKitchenUnlocked = (save) => cleared(save, BK.unlockAfterLevel);
export const towerUnlocked = (save) => cleared(save, TW.unlockAfterLevel);
export const modesUnlocked = (save) => DUNGEON_IDS.some((id) => dungeonUnlocked(save, id)) || challengesUnlocked(save) || bossKitchenUnlocked(save) || towerUnlocked(save);

// ---------------------------------------------------------------- Recipe Challenges
export const hasStar = (save, id) => !!p05State(save).ch.stars[id];
export const challengeStars = (save) => Object.keys(p05State(save).ch.stars).filter((id) => ALL_CHALLENGE_IDS.includes(id)).length;
export const episodeStars = (save, ep) => CH.families.reduce((a, f) => a + [0, 1, 2].filter((d) => hasStar(save, challengeId(f.id, ep, d))).length, 0);
// Normal -> Hard -> Master in order, per episode and family
export function challengeState(save, fam, ep, d) {
  if (!challengeEpisodeOpen(save, ep)) return 'locked';
  if (hasStar(save, challengeId(fam, ep, d))) return 'done';
  if (d > 0 && !hasStar(save, challengeId(fam, ep, d - 1))) return 'locked';
  return 'open';
}
export const starMilestoneState = (save, m) => (p05State(save).ch.ms.includes(m.stars) ? 'claimed' : challengeStars(save) >= m.stars ? 'ready' : 'locked');
export const readyStarMilestones = (save) => CH.starMilestones.filter((m) => starMilestoneState(save, m) === 'ready');
export function claimStarMilestone(save, stars, now = Date.now()) {
  const m = CH.starMilestones.find((x) => x.stars === stars);
  if (!m) return { ok: false, reason: 'none' };
  const st = starMilestoneState(save, m);
  if (st !== 'ready') return { ok: false, reason: st };
  p05State(save).ch.ms.push(stars); // recorded before paying
  const granted = grantBundle(save, m, `challenge_stars_${stars}`, now);
  if (m.set) granted.set = grantSet(save, m.set, `challenge_stars_${stars}`, now);
  return { ok: true, granted };
}

// ---------------------------------------------------------------- daily entries (dungeons, Boss Kitchen)
function rollDay(save, now) {
  const p = p05State(save);
  const day = utcDay(now);
  if (p.dg.day !== day) Object.assign(p.dg, { day, used: {}, ad: {}, bank: {} });
  if (p.bk.day !== day) Object.assign(p.bk, { day, picks: [], used: 0, ad: 0, bank: 0 });
  return p;
}
export function dungeonEntries(save, id, now = Date.now()) {
  const p = rollDay(save, now);
  const free = Math.max(0, DG.freePerDay - (p.dg.used[id] || 0));
  const ad = p.dg.ad[id] || 0;
  return { free, bank: p.dg.bank[id] || 0, adLeft: Math.max(0, DG.adPerDay - ad), left: free + (p.dg.bank[id] || 0) + Math.max(0, DG.adPerDay - ad) };
}
export function bossEntries(save, now = Date.now()) {
  const p = rollDay(save, now);
  const free = Math.max(0, BK.freePerDay - p.bk.used);
  return { free, bank: p.bk.bank, adLeft: Math.max(0, BK.adPerDay - p.bk.ad), left: free + p.bk.bank + Math.max(0, BK.adPerDay - p.bk.ad) };
}
// an ad entry can be watched only when the free entries are used up and none is waiting
export const canWatchDungeonAd = (save, id, now = Date.now()) => { const e = dungeonEntries(save, id, now); return dungeonUnlocked(save, id) && e.free === 0 && e.bank === 0 && e.adLeft > 0; };
export const canWatchBossAd = (save, now = Date.now()) => { const e = bossEntries(save, now); return bossKitchenUnlocked(save) && e.free === 0 && e.bank === 0 && e.adLeft > 0; };
export function grantAdEntry(save, kind, id, adResult, now = Date.now()) {
  const ok = kind === 'boss' ? canWatchBossAd(save, now) : canWatchDungeonAd(save, id, now);
  if (!ok) return { ok: false, reason: 'limit' };
  if (!consumeAdReward(save, adResult)) return { ok: false, reason: 'ad' }; // failed / cancelled / unverified: nothing used
  const p = rollDay(save, now);
  if (kind === 'boss') {
    p.bk.ad++;
    p.bk.bank++;
  } else {
    p.dg.ad[id] = (p.dg.ad[id] || 0) + 1;
    p.dg.bank[id] = (p.dg.bank[id] || 0) + 1;
  }
  return { ok: true };
}
// spends one entry for runId (free first, then an ad entry); idempotent for the same runId
export function spendEntry(save, kind, id, runId, now = Date.now()) {
  const p = rollDay(save, now);
  if (p.pendingEntry?.runId === runId) return { ok: true };
  const e = kind === 'boss' ? bossEntries(save, now) : dungeonEntries(save, id, now);
  let source;
  if (e.free > 0) source = 'free';
  else if (e.bank > 0) source = 'ad';
  else return { ok: false, reason: e.adLeft > 0 ? 'entries_ad' : 'entries' };
  if (kind === 'boss') source === 'free' ? p.bk.used++ : p.bk.bank--;
  else if (source === 'free') p.dg.used[id] = (p.dg.used[id] || 0) + 1;
  else p.dg.bank[id]--;
  p.pendingEntry = { runId, kind, id, source, day: p.dg.day };
  return { ok: true, source };
}
export function confirmEntry(save, runId) {
  const p = p05State(save);
  if (p.pendingEntry?.runId !== runId) return false;
  p.pendingEntry = null;
  return true;
}
// the menu opened while an entry was spent but its battle never started: give it back (same UTC day only)
export function settlePendingEntry(save, now = Date.now()) {
  const p = rollDay(save, now);
  const pe = p.pendingEntry;
  if (!pe) return null;
  p.pendingEntry = null;
  if (pe.day !== p.dg.day) return null;
  if (pe.kind === 'boss') pe.source === 'free' ? (p.bk.used = Math.max(0, p.bk.used - 1)) : p.bk.bank++;
  else if (pe.source === 'free') p.dg.used[pe.id] = Math.max(0, (p.dg.used[pe.id] || 0) - 1);
  else p.dg.bank[pe.id] = (p.dg.bank[pe.id] || 0) + 1;
  return pe;
}

// ---------------------------------------------------------------- dungeons
export const dungeonCleared = (save, id, d) => !!p05State(save).dg.cleared[id]?.[d];
export function dungeonDiffState(save, id, d) {
  if (!dungeonUnlocked(save, id)) return 'locked';
  if (d > 0 && !dungeonCleared(save, id, d - 1)) return 'locked';
  return dungeonCleared(save, id, d) ? 'done' : 'open';
}
// full reward of one difficulty (tips or parts, by dungeon), grows with the highest cleared level as before
export function dungeonReward(save, id, d) {
  const dg = dungeonById(id);
  const def = scaledDungeonReward(save, id, dg.reward);
  const m = DG.difficulties[d].reward;
  return { tips: Math.round((def.fullRewardTips || 0) * m), parts: Math.round((def.fullRewardParts || 0) * m) };
}

// ---------------------------------------------------------------- Boss Kitchen
export const beatenBosses = (save) => BOSS_LEVELS.filter((l) => cleared(save, l));
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}
// today's choice: up to 3 different bosses the player has ALREADY beaten (deterministic per UTC day)
export function bossChoices(save, now = Date.now()) {
  const p = rollDay(save, now);
  const pool = beatenBosses(save);
  if (p.bk.picks.length < Math.min(BK.choices, pool.length) || p.bk.picks.some((l) => !pool.includes(l))) {
    const seed = `${p03State(save).seed || 'p05'}:boss:${p.bk.day}`;
    p.bk.picks = [...pool].sort((a, b) => hash(`${seed}:${a}`) - hash(`${seed}:${b}`)).slice(0, BK.choices).sort((a, b) => a - b);
  }
  return [...p.bk.picks];
}
export function bossReward(level) {
  const st = stageByLevel(level);
  const ep = level / 10;
  return { tips: Math.round(st.baseTip * BK.tipsXBase), parts: BK.partsBase + BK.partsPerEpisode * ep, seals: BK.seals, firstTips: Math.round(st.firstClearBonus * BK.firstWin.tipsXFirstClear), firstSeals: BK.firstWin.seals };
}

// ---------------------------------------------------------------- Cauldron Tower
export const towerBest = (save) => Math.min(TW.floors, save.tower?.best || 0);
export const towerNext = (save) => Math.min(TW.floors, towerBest(save) + 1);
export const towerFloorOpen = (save, f) => towerUnlocked(save) && f >= 1 && f <= TW.floors && f <= towerBest(save) + 1;
export function towerFirstReward(f) {
  const r = TW.firstClear;
  return { tips: r.tipsBase + r.tipsPerFloor * f, parts: r.partsBase + r.partsPer10Floors * Math.floor(f / 10) };
}
export const TOWER_MILESTONES = Array.from({ length: TW.floors / TW.milestones.every }, (_, i) => (i + 1) * TW.milestones.every);
export function towerMilestoneReward(f) {
  const m = TW.milestones;
  const r = { parts: m.partsBase + m.partsPerMilestone * (f / m.every - 1), seals: f % 10 === 0 ? m.sealsEvery10 : 0 };
  if (m.cosmetics[String(f)]) r.cosmetic = m.cosmetics[String(f)];
  if (f === TW.floors) r.set = m.set100;
  return r;
}
export const towerMilestoneState = (save, f) => (p05State(save).tw.claimed.includes(f) ? 'claimed' : towerBest(save) >= f ? 'ready' : 'locked');
export const readyTowerMilestones = (save) => TOWER_MILESTONES.filter((f) => towerMilestoneState(save, f) === 'ready');
export function claimTowerMilestone(save, f, now = Date.now()) {
  if (!TOWER_MILESTONES.includes(f)) return { ok: false, reason: 'none' };
  const st = towerMilestoneState(save, f);
  if (st !== 'ready') return { ok: false, reason: st };
  p05State(save).tw.claimed.push(f);
  const r = towerMilestoneReward(f);
  const granted = grantBundle(save, r, `tower_floor_${f}`, now);
  if (r.set) granted.set = grantSet(save, r.set, `tower_floor_${f}`, now);
  return { ok: true, granted };
}

// ---------------------------------------------------------------- launch check (StageLauncher spends energy / entry)
// -> { ok, chapter, cost: { energy } | { entry: kind, id } } or { ok:false, reason }
export function modeStartCheck(save, chapterId, now = Date.now()) {
  const ch = findChapter(chapterId);
  if (!ch?.isMode) return { ok: false, reason: 'locked' };
  if (ch.modeKind === 'challenge') {
    if (challengeState(save, ch.family, ch.episode, ch.difficulty) === 'locked') return { ok: false, reason: 'locked' };
    return { ok: true, chapter: ch, cost: { energy: ch.energyCost } };
  }
  if (ch.modeKind === 'tower') {
    if (!towerFloorOpen(save, ch.floor)) return { ok: false, reason: 'locked' };
    return { ok: true, chapter: ch, cost: { energy: ch.energyCost } };
  }
  if (ch.modeKind === 'dungeon') {
    if (dungeonDiffState(save, ch.dungeonId, ch.difficulty) === 'locked') return { ok: false, reason: 'locked' };
    return { ok: true, chapter: ch, cost: { entry: 'dungeon', id: ch.dungeonId } };
  }
  if (ch.modeKind === 'boss') {
    if (!bossKitchenUnlocked(save) || !bossChoices(save, now).includes(ch.bossLevel)) return { ok: false, reason: 'locked' };
    return { ok: true, chapter: ch, cost: { entry: 'boss', id: 'boss' } };
  }
  return { ok: false, reason: 'locked' };
}

// ---------------------------------------------------------------- results (exactly once per runId)
const TRACK_MODE = { challenge: 'challenge', dungeon: 'dungeon', boss: 'boss_kitchen', tower: 'tower' };
export function applyModeResult(save, ch, run, { victory, abandoned = false }, now = Date.now()) {
  if (save.claimedRuns.includes(run.runId)) return { duplicate: true, reward: null };
  jarSettle(save, now);
  rollQuests(save, now);
  const p = p05State(save);
  const reward = { tips: 0, parts: 0, seals: 0, first: false, star: false, total: 0, tipBonusBase: 0, kind: ch.modeKind, lossTips: 0 };
  const lost = !victory && !abandoned;
  const waves = ch.waves.length + 1;
  const done = Math.min(waves, run.stats?.completedWaves || 0);
  if (ch.modeKind === 'challenge') {
    p.ch.plays[ch.id] = (p.ch.plays[ch.id] || 0) + 1;
    if (victory) {
      reward.tips = ch.baseTip;
      if (!p.ch.stars[ch.id]) {
        p.ch.stars[ch.id] = 1; // the star and the first-win bonus: once
        reward.star = reward.first = true;
        reward.tips += ch.firstClearBonus;
      }
      reward.tipBonusBase = ch.baseTip; // the ad bonus never doubles the one-time first-win bonus or the star
    } else if (lost) reward.tips = reward.lossTips = reward.tipBonusBase = killTips(ch, run.stats?.killsByType || {}).earned; // kill tips kept
  } else if (ch.modeKind === 'dungeon') {
    const full = dungeonReward(save, ch.dungeonId, ch.difficulty);
    if (victory) {
      reward.tips = full.tips;
      reward.parts = full.parts;
      const c = (p.dg.cleared[ch.dungeonId] ||= [false, false, false]);
      if (!c[ch.difficulty]) {
        c[ch.difficulty] = true;
        reward.first = true;
        const f = DG.firstClear[DG.difficulties[ch.difficulty].id] * 0.5;
        reward.tips += Math.round(full.tips * f);
        reward.parts += Math.round(full.parts * f);
      }
      reward.tipBonusBase = full.tips;
    } else if (lost) {
      // the normal defeat resources are kept: a share of the reward for the waves completed
      const share = (DG.lossShare * done) / waves;
      reward.tips = reward.lossTips = Math.floor(full.tips * share);
      reward.parts = Math.floor(full.parts * share);
      reward.tipBonusBase = reward.tips;
    }
  } else if (ch.modeKind === 'boss') {
    const r = bossReward(ch.bossLevel);
    if (victory) {
      reward.tips = r.tips;
      reward.parts = r.parts;
      reward.seals = r.seals;
      p.bk.wins++;
      if (!p.bk.firstWins.includes(ch.bossLevel)) {
        p.bk.firstWins.push(ch.bossLevel);
        reward.first = true;
        reward.tips += r.firstTips;
        reward.seals += r.firstSeals;
      }
      reward.tipBonusBase = r.tips;
    } else if (lost) reward.tips = reward.lossTips = reward.tipBonusBase = killTips(ch, run.stats?.killsByType || {}).earned;
  } else if (ch.modeKind === 'tower') {
    const tw = (save.tower ||= { best: 0, milestones: [], weekBlocks: 0, week: '' });
    if (victory) {
      if (ch.floor > p.tw.paidUpTo) {
        const r = towerFirstReward(ch.floor);
        reward.tips = r.tips;
        reward.parts = r.parts;
        reward.first = true;
        p.tw.paidUpTo = ch.floor; // floors are sequential: everything below is paid too
      } else reward.tips = TW.replayTips;
      tw.best = Math.max(tw.best || 0, ch.floor); // no reset
      reward.tipBonusBase = reward.tips;
    }
  }
  save.tips += reward.tips;
  save.currencyParts += reward.parts;
  save.bossSeals = (save.bossSeals || 0) + reward.seals;
  reward.total = reward.tips;
  trackRun(save, ch, run, { victory, abandoned, mode: TRACK_MODE[ch.modeKind], tipsEarned: reward.tips }, now);
  save.claimedRuns.push(run.runId);
  if (save.claimedRuns.length > 50) save.claimedRuns.splice(0, save.claimedRuns.length - 50);
  save.activeRun = null;
  save.stats.runs++;
  if (victory) save.stats.wins++;
  return { duplicate: false, reward };
}

// ---------------------------------------------------------------- notification count (only real claimable rewards)
export const modeRewardsReady = (save) => readyStarMilestones(save).length + readyTowerMilestones(save).length;
export const totalStars = () => ALL_CHALLENGE_IDS.length;
export { EPISODES, famById, highestCleared };
