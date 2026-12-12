// V1.5 Phase 02: chapter rewards (60), milestone rewards (45), ranks, episodes, save p02 migration.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CHAPTER_REWARD_LEVELS, chapterReward, chapterRewardId, chapterRewardState, claimChapterReward, MILESTONE_REWARDS, milestoneReward,
  milestoneState, claimMilestoneReward, readyChapterRewards, readyMilestones, pendingCelebrations, markCelebrated, episodeOf, EPISODES,
} from '../../src/systems/Rewards.js';
import { MILESTONES, buyMain, syncEnergyCap, rankOf, mainTotal } from '../../src/systems/MainUpgrades.js';
import { SaveService, defaultSave, migrateToP02, SAVE_KEY, DATA_VERSION } from '../../src/systems/SaveService.js';
import { applyStageResult, permStats, isStageUnlocked } from '../../src/systems/Progression.js';
import { stageByLevel, LEVEL_COUNT } from '../../src/data/stages.js';
import { owns, COSMETICS } from '../../src/events/Cosmetics.js';
import { memStorage } from './helpers.mjs';

const clear = (s, l) => {
  s.stageProgress.levels[l] = { stars: 3, cleared: true, plays: 1 };
  s.stageProgress.highestUnlocked = Math.max(s.stageProgress.highestUnlocked, Math.min(LEVEL_COUNT, l + 1));
};

test('P02 data: 12 episodes / 120 chapters, 60 chapter rewards on 1/3/5/8/10, 45 milestones, unique ids', () => {
  assert.deepEqual([EPISODES, LEVEL_COUNT], [12, 120]);
  assert.equal(CHAPTER_REWARD_LEVELS.length, 60);
  for (const l of CHAPTER_REWARD_LEVELS) assert.ok([1, 3, 5, 8, 10].includes(((l - 1) % 10) + 1));
  const ids = [...CHAPTER_REWARD_LEVELS.map(chapterRewardId), ...MILESTONE_REWARDS.map((r) => r.id)];
  assert.equal(new Set(ids).size, 105);
  assert.ok(!ids.some((id) => /first/i.test(id)), 'separate from first-clear ids');
  assert.equal(MILESTONE_REWARDS.length, 45);
  for (const l of CHAPTER_REWARD_LEVELS) {
    const r = chapterReward(l);
    assert.ok(r.tips + r.parts + r.energy + r.seals > 0 || r.cosmetic, `L${l} has a reward`);
    if (r.cosmetic) assert.ok(COSMETICS[r.cosmetic], r.cosmetic);
  }
  for (const r of MILESTONE_REWARDS) assert.ok(r.tips > 0 && r.parts > 0 && (!r.cosmetic || COSMETICS[r.cosmetic]));
  assert.equal(chapterReward(2), null);
});

test('P02 chapter rewards: locked until cleared, claim once, double tap safe, cosmetic or tips fallback', () => {
  const s = defaultSave();
  assert.equal(chapterRewardState(s, 1), 'locked');
  assert.deepEqual(claimChapterReward(s, 1), { ok: false, reason: 'locked' });
  clear(s, 1);
  assert.deepEqual(readyChapterRewards(s), [1]);
  const t0 = s.tips;
  const r = claimChapterReward(s, 1);
  assert.ok(r.ok);
  assert.equal(s.tips, t0 + chapterReward(1).tips);
  assert.deepEqual(claimChapterReward(s, 1), { ok: false, reason: 'claimed' });
  assert.equal(s.tips, t0 + chapterReward(1).tips, 'paid once');
  // L5 energy: may go above the capacity
  clear(s, 5);
  const e0 = s.energy.value;
  claimChapterReward(s, 5);
  assert.equal(s.energy.value, e0 + 10);
  assert.ok(s.energy.value > 30);
  // L10: cosmetic + seal; an owned cosmetic is paid as tips instead
  clear(s, 10);
  const seals = s.bossSeals || 0;
  claimChapterReward(s, 10);
  assert.ok(owns(s, 'regular_hat_master'));
  assert.equal(s.bossSeals, seals + 1);
  const s2 = defaultSave();
  s2.cosmetics = { owned: { regular_hat_master: { at: 1, source: 'shop' } }, equipped: {} };
  clear(s2, 10);
  const b = s2.tips;
  const g = claimChapterReward(s2, 10).granted;
  assert.equal(g.cosmeticTips, Math.round(COSMETICS.regular_hat_master.price * 0.5));
  assert.equal(s2.tips, b + chapterReward(10).tips + g.cosmeticTips);
});

test('P02 chapter reward is separate from the first clear: clearing pays first-clear once, the reward is claimed on its own', () => {
  const s = defaultSave();
  const st = stageByLevel(1);
  const run = { stats: { killsByType: {} }, chapterId: 'L1' };
  const t0 = s.tips;
  applyStageResult(s, st, run, { victory: true, stars: 3 });
  const afterClear = s.tips;
  assert.ok(afterClear > t0);
  assert.equal(chapterRewardState(s, 1), 'ready', 'clearing does not auto-claim');
  claimChapterReward(s, 1);
  assert.equal(s.tips, afterClear + chapterReward(1).tips);
  applyStageResult(s, st, run, { victory: true, stars: 3 }); // replay
  assert.equal(chapterRewardState(s, 1), 'claimed');
  assert.ok(isStageUnlocked(s, 2) && !isStageUnlocked(s, 3), 'sequential unlock');
});

test('P02 milestones + ranks: reach, claim once, rank capacity follows, no battle stat from rank', () => {
  const s = defaultSave();
  s.tips = 1e6;
  assert.deepEqual(readyMilestones(s), []);
  const base = permStats(s);
  for (let i = 0; i < 5; i++) buyMain(s, 'damage');
  assert.equal(milestoneState(s, 5), 'ready');
  assert.equal(milestoneState(s, 10), 'locked');
  const t = s.tips;
  assert.ok(claimMilestoneReward(s, 5).ok);
  assert.equal(s.tips, t + milestoneReward(5).tips);
  assert.equal(claimMilestoneReward(s, 5).ok, false);
  assert.equal(claimMilestoneReward(s, 10).ok, false);
  assert.equal(claimMilestoneReward(s, 7).ok, false, 'not a milestone');
  for (let i = 0; i < 5; i++) buyMain(s, 'health');
  assert.equal(rankOf(s).id, 'apprentice');
  assert.equal(s.energy.cap, 35);
  const e0 = s.energy.value;
  claimMilestoneReward(s, 10);
  assert.equal(s.energy.value, e0 + 10, 'rank-threshold milestone gives energy');
  // the rank adds nothing to battle stats beyond the bought levels themselves
  const p = permStats(s);
  const noRank = permStats({ ...s, mainUpgrades: { ...s.mainUpgrades } });
  assert.deepEqual(p, noRank);
  assert.equal(p.mainDamagePct, 0.25);
  assert.ok(base.hp < p.hp);
  assert.equal(MILESTONES.length, 45);
});

test('P02 episodes: completion pending once; migration marks past episodes celebrated (old saves), new install none', () => {
  const s = defaultSave();
  for (let l = 1; l <= 10; l++) clear(s, l);
  assert.deepEqual(pendingCelebrations(s), [1]);
  assert.ok(markCelebrated(s, 1));
  assert.equal(markCelebrated(s, 1), false);
  assert.deepEqual(pendingCelebrations(s), []);
  assert.ok(isStageUnlocked(s, 11), 'next episode unlocked');
  assert.equal(episodeOf(11), 2);
  // an old (dataVersion 8) save with episode 1 done: no celebration replay, rewards claimable once
  const old = defaultSave();
  delete old.p02;
  old.dataVersion = 8;
  for (let l = 1; l <= 12; l++) clear(old, l);
  migrateToP02(old);
  assert.deepEqual(old.p02.celebrated, [1]);
  assert.deepEqual(pendingCelebrations(old), []);
  assert.deepEqual(readyChapterRewards(old), [1, 3, 5, 8, 10, 11]);
  assert.equal(old.dataVersion, DATA_VERSION);
  const before = JSON.stringify(old.p02);
  migrateToP02(old);
  assert.equal(JSON.stringify(old.p02), before, 'idempotent');
});

test('P02 save: V1.4.9 sample loads through all migrations, p02 created once, reload keeps claims', () => {
  const fx = JSON.parse(readFileSync(new URL('../fixtures/v149_save_sample.json', import.meta.url), 'utf8'));
  const st = memStorage();
  st.setItem(SAVE_KEY, fx.envelope);
  const svc = new SaveService(st);
  const s = svc.load();
  assert.equal(s.dataVersion, 12); // V1.5 Phase 05
  assert.deepEqual(s.p02.celebrated, []);
  assert.deepEqual(readyChapterRewards(s), [1, 3], 'L1–L4 cleared -> chapter rewards L1 and L3 claimable');
  const tips = s.tips;
  claimChapterReward(s, 1);
  svc.save(s);
  const again = new SaveService(st).load();
  assert.equal(again.tips, tips + chapterReward(1).tips);
  assert.deepEqual(again.p02.chapterRewards, ['chapter_L1']);
  assert.equal(chapterRewardState(again, 1), 'claimed');
  assert.equal(again.v15.gift.tips, 400, 'Phase 01 gift not repeated');
  const fresh = new SaveService(memStorage()).load();
  assert.deepEqual([fresh.p02.newInstall, fresh.p02.chapterRewards, mainTotal(fresh)], [true, [], 0]);
  syncEnergyCap(fresh);
  assert.equal(fresh.energy.cap, 30);
});
