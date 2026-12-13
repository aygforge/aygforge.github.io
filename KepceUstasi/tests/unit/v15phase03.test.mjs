// V1.5 Phase 03: tip jar, 28-day gifts, 40/30 quest pools with activity rewards, 100 achievements, shared counters,
// save migration v10. Ad results here are plain objects shaped like a verified native reward (unit-level stand-ins).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DAILY03, jarView, jarSettle, claimJar, claimQuick, quickLeft, jarRate, JAR_CAP_MS, giftView, giftReward, claimGift, giftCosmeticFor,
  questView, claimQuest, claimActivity, rollQuests, takeCarryover, pickQuests, questEligible, QUEST_TEMPLATES, ACHIEVEMENTS,
  achievementList, claimAchievement, trackRun, tipUnit,
} from '../../src/systems/Daily.js';
import { track, utcWeekKey, utcDayKey, lifeCount } from '../../src/systems/Counters.js';
import { SaveService, defaultSave, migrateToP03, SAVE_KEY, DATA_VERSION } from '../../src/systems/SaveService.js';
import { applyStageResult } from '../../src/systems/Progression.js';
import { buyMain, undoBuyMain, mainCostTable } from '../../src/systems/MainUpgrades.js';
import { stageByLevel, LEVEL_COUNT } from '../../src/data/stages.js';
import { owns, grantCosmetic, COSMETICS } from '../../src/events/Cosmetics.js';
import { memStorage } from './helpers.mjs';

const H = 3600000;
const D = 24 * H;
const T0 = Date.UTC(2026, 11, 7, 10, 0, 0); // Monday 10:00 UTC
let adSeq = 0;
const AD_OK = () => ({ status: 'rewarded', verified: true, rewardId: `t-${adSeq++}`, kind: 'x', rewarded: true });
const AD_FAIL = { status: 'failed', rewarded: false };
const clear = (s, l) => {
  s.stageProgress.levels[l] = { stars: 3, cleared: true, plays: 1 };
  s.stageProgress.highestUnlocked = Math.max(s.stageProgress.highestUnlocked, Math.min(LEVEL_COUNT, l + 1));
};
const upTo = (s, n) => { for (let l = 1; l <= n; l++) clear(s, l); };
const win = (s, level, now, id = `r${level}-${now}`) => applyStageResult(s, stageByLevel(level), { runId: id, stats: { kills: 10, killsByType: {}, catches: [3, 4], completedWaves: 6, hpLost: 0 }, abilities: {} }, { victory: true, stars: 3 }, now);

test('P03 data: 40 daily / 30 weekly templates, 100 achievements in 7 categories, 28 gift days', () => {
  assert.deepEqual([QUEST_TEMPLATES.daily.length, QUEST_TEMPLATES.weekly.length], [40, 30]);
  assert.equal(new Set([...QUEST_TEMPLATES.daily, ...QUEST_TEMPLATES.weekly].map((q) => q.id)).size, 70);
  assert.equal(ACHIEVEMENTS.length, 100);
  assert.equal(new Set(ACHIEVEMENTS.map((a) => a.id)).size, 100);
  const by = {};
  for (const a of ACHIEVEMENTS) by[a.cat] = (by[a.cat] || 0) + 1;
  assert.deepEqual(by, { battle: 20, episode: 15, chef: 15, equipment: 10, skill: 15, modes: 20, loyalty: 5 });
  assert.equal(DAILY03.dailyGift.days.length, 28);
  assert.deepEqual(DAILY03.dailyGift.days.map((d, i) => (d.big ? i + 1 : 0)).filter(Boolean), [7, 14, 21, 28]);
  assert.ok(DAILY03.dailyGift.days[27].special);
  for (const id of DAILY03.dailyGift.specialCosmetics) assert.ok(COSMETICS[id], id);
  assert.deepEqual(DAILY03.quests.activity.daily.map((a) => a.at), [30, 60, 90, 120]);
  assert.deepEqual(DAILY03.quests.activity.weekly.map((a) => a.at), [40, 80, 120, 160]);
});

test('P03 tip jar: opens after L3, 12 h cap offline, one free claim, failed ad keeps it, verified ad doubles once', () => {
  const s = defaultSave();
  upTo(s, 2);
  assert.equal(claimJar(s, null, T0).reason, 'locked');
  upTo(s, 3);
  jarSettle(s, T0); // starts filling now (no back-pay)
  const v = jarView(s, T0 + 13 * H);
  assert.equal(v.accMs, JAR_CAP_MS, '13 h offline -> 12 h');
  assert.equal(v.tips, Math.floor(jarRate(s, 3).tips * JAR_CAP_MS));
  assert.ok(v.full && v.claimable);
  const tips = s.tips;
  assert.equal(claimJar(s, AD_FAIL, T0 + 13 * H).reason, 'ad', 'failed ad');
  assert.equal(s.tips, tips);
  assert.equal(jarView(s, T0 + 13 * H).tips, v.tips, 'jar intact after a failed ad');
  const r = claimJar(s, null, T0 + 13 * H);
  assert.ok(r.ok && !r.doubled);
  assert.equal(s.tips, tips + v.tips);
  assert.equal(claimJar(s, null, T0 + 13 * H).reason, 'empty', 'second tap');
  // ×2: one claim, double amount; the same ad reward id cannot be used again
  const t1 = T0 + 13 * H + 3 * H;
  const want = jarView(s, t1).tips;
  const ad = AD_OK();
  const before = s.tips;
  const d = claimJar(s, ad, t1);
  assert.ok(d.ok && d.doubled);
  assert.equal(s.tips - before, 2 * want);
  jarSettle(s, t1 + 2 * H);
  assert.equal(claimJar(s, ad, t1 + 2 * H).reason, 'ad', 'replayed ad reward');
});

test('P03 tip jar: chapter progress keeps old income at the old rate; clock set back pays nothing', () => {
  const s = defaultSave();
  upTo(s, 3);
  jarSettle(s, T0);
  const t1 = T0 + 2 * H;
  const old = jarRate(s, 3).tips * 2 * H;
  for (let l = 4; l <= 10; l++) clear(s, l - 1);
  win(s, 10, t1); // the result settles the jar before and after the progress change
  const t2 = t1 + 2 * H;
  const fresh = jarRate(s, 10).tips * 2 * H;
  const v = jarView(s, t2);
  assert.equal(v.tips, Math.floor(old + fresh));
  assert.ok(jarRate(s, 10).tips > jarRate(s, 3).tips);
  // clock back 5 h: no accrual, no negative; real time must pass t2 again before it fills
  const back = jarView(s, t2 - 5 * H);
  assert.equal(back.accMs, v.accMs);
  assert.equal(jarView(s, t2 + H).accMs, v.accMs + H, 'only time after the last settle counts');
});

test('P03 quick service: verified ad pays 120 min, 2 per UTC day, jar untouched, failed ad uses nothing', () => {
  const s = defaultSave();
  upTo(s, 5);
  jarSettle(s, T0);
  const acc = jarView(s, T0 + H).accMs;
  assert.equal(claimQuick(s, AD_FAIL, T0 + H).reason, 'ad');
  assert.equal(quickLeft(s, T0 + H), 2);
  const tips = s.tips;
  assert.ok(claimQuick(s, AD_OK(), T0 + H).ok);
  assert.equal(s.tips - tips, Math.floor(jarRate(s, 5).tips * 120 * 60000));
  assert.ok(claimQuick(s, AD_OK(), T0 + H).ok);
  assert.equal(claimQuick(s, AD_OK(), T0 + H).reason, 'limit');
  assert.equal(jarView(s, T0 + H).accMs, acc, 'normal filling not consumed');
  assert.equal(quickLeft(s, T0 + D), 2, 'next UTC day');
  assert.equal(s.energy.value, 30, 'no energy involved');
});

test('P03 daily gifts: once per UTC day, missed days keep the cycle, ×2 resources only, day 28 cosmetic then tips', () => {
  const s = defaultSave();
  assert.equal(claimGift(s, null, T0).reason, 'locked');
  upTo(s, 1);
  const r1 = claimGift(s, null, T0);
  assert.ok(r1.ok && r1.day === 1);
  assert.equal(r1.granted.tips, Math.round(DAILY03.dailyGift.days[0].tipsX * tipUnit(s)));
  assert.equal(claimGift(s, null, T0 + H).reason, 'claimed', 'same UTC day');
  assert.equal(claimGift(s, null, T0 - D).reason, 'claimed', 'clock set back');
  // 5 days missed: the cycle continues at day 2
  const r2 = claimGift(s, AD_FAIL, T0 + 6 * D);
  assert.equal(r2.reason, 'ad');
  assert.equal(giftView(s, T0 + 6 * D).ready, true, 'failed ad keeps the free claim');
  const r3 = claimGift(s, AD_OK(), T0 + 6 * D);
  assert.ok(r3.ok && r3.day === 2 && r3.doubled);
  assert.equal(r3.granted.parts, 2 * giftReward(s, 1).parts);
  // jump to day 28
  for (let i = 2; i < 27; i++) assert.ok(claimGift(s, null, T0 + (7 + i) * D).ok);
  const tips = s.tips;
  const r28 = claimGift(s, AD_OK(), T0 + 40 * D);
  assert.equal(r28.day, 28);
  assert.equal(r28.granted.cosmetic, giftCosmeticFor(0), 'cosmetic once (not doubled)');
  assert.ok(owns(s, giftCosmeticFor(0)));
  assert.equal(s.tips - tips, r28.granted.tips);
  assert.deepEqual([giftView(s, T0 + 41 * D).next, giftView(s, T0 + 41 * D).cycle], [0, 1], 'new cycle');
  assert.notEqual(giftCosmeticFor(1), giftCosmeticFor(0));
  // owned special cosmetic in a later cycle -> equivalent tips, no duplicate
  grantCosmetic(s, giftCosmeticFor(1), 'test', T0);
  for (let i = 0; i < 27; i++) claimGift(s, null, T0 + (41 + i) * D);
  const again = claimGift(s, null, T0 + 68 * D);
  assert.equal(again.day, 28);
  assert.equal(again.granted.cosmetic, null);
  assert.equal(again.granted.cosmeticTips, Math.round(COSMETICS[giftCosmeticFor(1)].price * 0.5));
});

test('P03 quests: open after L2, 6 daily / 8 weekly, lock-aware picks, same list after a restart', () => {
  const s = defaultSave();
  upTo(s, 1);
  assert.equal(questView(s, 'daily', T0), null, 'locked before L2');
  upTo(s, 2);
  const d = questView(s, 'daily', T0);
  const w = questView(s, 'weekly', T0);
  assert.deepEqual([d.list.length, w.list.length], [6, 8]);
  const bad = ['dungeon', 'bossKitchen', 'tower', 'challenges', 'craft', 'tipJar', 'enhance'];
  for (const q of [...d.list, ...w.list]) {
    const t = [...QUEST_TEMPLATES.daily, ...QUEST_TEMPLATES.weekly].find((x) => x.id === q.id);
    assert.ok(!bad.includes(t.needs), `${q.id} needs ${t.needs}`);
  }
  // reload from storage: same picks
  const st = memStorage();
  new SaveService(st).save(s);
  const r = new SaveService(st).load();
  assert.deepEqual(questView(r, 'daily', T0 + H).list.map((q) => q.id), d.list.map((q) => q.id));
  // eligibility follows the real state
  const hi = defaultSave();
  upTo(hi, 40);
  const tower = QUEST_TEMPLATES.weekly.find((q) => q.needs === 'tower');
  assert.ok(questEligible(hi, tower) && !questEligible(s, tower));
  const chq = QUEST_TEMPLATES.daily.find((q) => q.needs === 'challenges');
  assert.ok(questEligible(hi, chq) && !questEligible(s, chq), 'Phase 05: challenge quests only after L10');
  hi.mainUpgrades = { damage: 200, health: 200, armor: 200, milestonesClaimed: [] };
  assert.ok(!pickQuests(hi, 'weekly', 'k').some((q) => q.metric === 'mainUpg'), 'impossible upgrade quest not offered');
});

test('P03 quests: shared counters, claim once (+20), activity 30 at 40 points, UTC day / Monday resets', () => {
  const s = defaultSave();
  upTo(s, 2);
  const v = questView(s, 'daily', T0);
  const [a, b] = v.list;
  assert.equal(claimQuest(s, 'daily', a.id, T0).reason, 'progress');
  track(s, a.metric, a.target, T0);
  track(s, b.metric, b.target, T0);
  assert.ok(claimQuest(s, 'daily', a.id, T0).ok);
  assert.equal(claimQuest(s, 'daily', a.id, T0).reason, 'claimed');
  assert.equal(claimActivity(s, 'daily', 30, T0).reason, 'points', '20 points < 30');
  assert.ok(claimQuest(s, 'daily', b.id, T0).ok);
  assert.equal(questView(s, 'daily', T0).points, 40);
  assert.ok(claimActivity(s, 'daily', 30, T0).ok, '30 reached at 40');
  assert.equal(claimActivity(s, 'daily', 30, T0).reason, 'claimed');
  // next UTC day: new list, counters start again; the weekly period stays until Monday 00:00 UTC
  const wk = questView(s, 'weekly', T0).key;
  assert.equal(questView(s, 'daily', T0 + D).points, 0);
  assert.equal(questView(s, 'weekly', T0 + 6 * D).key, wk, 'Sunday: same week');
  assert.notEqual(questView(s, 'weekly', T0 + 7 * D).key, wk, 'Monday: new week');
  assert.equal(utcWeekKey(T0), '2026-12-07');
  // the clock set back never re-opens an old period
  assert.equal(questView(s, 'daily', T0).key, utcDayKey(T0 + 7 * D));
});

test('P03 period end: completed-unclaimed quests + earned activity delivered once; unfinished quests reset', () => {
  const s = defaultSave();
  upTo(s, 2);
  const v = questView(s, 'daily', T0);
  // V1.8-B flaky root cause: defaultSave() draws a random quest seed, and quests can share a counter (e.g. two
  // `battles` quests). Tracking the "unfinished" quest's metric could then complete ANOTHER quest of the same
  // metric (≈10 % of seeds), so 3 quests were really done and the expected sum was wrong. The quests used here
  // now have counters no other listed quest uses, so exactly 2 are done and 1 stays unfinished for every seed.
  const uses = (m) => v.list.filter((q) => q.metric === m).length;
  const solo = v.list.filter((q) => uses(q.metric) === 1);
  assert.ok(solo.length >= 3, 'enough quests with their own counter');
  const [q0, q1, q2] = solo;
  for (const q of [q0, q1]) track(s, q.metric, q.target, T0); // 2 done, not claimed (40 points)
  track(s, q2.metric, Math.max(0, q2.target - 1), T0); // one unfinished
  const tips = s.tips;
  rollQuests(s, T0 + D);
  const got = takeCarryover(s).filter((c) => c.kind === 'daily');
  assert.equal(got.length, 1);
  assert.equal(got[0].granted.tips, q0.reward.tips + q1.reward.tips + Math.round(DAILY03.quests.activity.daily[0].tipsX * tipUnit(s)), '2 quests + the 30-chest');
  assert.equal(s.tips - tips >= got[0].granted.tips, true);
  assert.equal(questView(s, 'daily', T0 + D).points, 0, 'new period');
  const again = s.tips;
  rollQuests(s, T0 + D + H);
  assert.equal(takeCarryover(s).length, 0);
  assert.equal(s.tips, again, 'delivered once');
});

test('P03 battle events feed counters; unsaved purchase rollback takes back its count', () => {
  const s = defaultSave();
  upTo(s, 2);
  const run = { runId: 'x1', stats: { kills: 7, killsByType: { egg: 1 }, catches: [2, 3], normalShots: 5, completedWaves: 4, hpLost: 0, crits: 2 }, skills: { claw_size: { lv: 3 }, attack_damage: { lv: 2 } }, purchases: [1, 2, 3, 4, 5].map((i) => ({ seq: i })) }; // V1.8-A cards
  trackRun(s, stageByLevel(3), run, { victory: true, stars: 3, mode: 'campaign', tipsEarned: 50 }, T0);
  for (const [m, n] of Object.entries({ battles: 1, wins: 1, kills: 7, oilCaught: 5, oilShots: 5, cards: 5, skillMax: 1, waves: 4, flawless: 1, threeStars: 1, campaignWins: 1, tipsEarned: 50, crits: 2 })) assert.equal(lifeCount(s, m), n, m);
  trackRun(s, stageByLevel(3), { ...run, runId: 'x2' }, { victory: false, abandoned: true }, T0);
  assert.equal(lifeCount(s, 'battles'), 1, 'abandoned defeat counts nothing');
  s.tips = 1000;
  const r = buyMain(s, 'damage');
  assert.equal(lifeCount(s, 'mainUpg'), 1);
  undoBuyMain(s, 'damage', r.cost);
  assert.equal(lifeCount(s, 'mainUpg'), 0);
});

test('P03 achievements: 100, state + lifetime, claim once; migration carries only provable counters', () => {
  const old = defaultSave();
  delete old.p03;
  old.stats = { runs: 57, wins: 40 };
  upTo(old, 12);
  migrateToP03(old, T0);
  assert.deepEqual([lifeCount(old, 'battles'), lifeCount(old, 'wins'), lifeCount(old, 'kills')], [57, 40, 0]);
  const seed = old.p03.seed;
  migrateToP03(old, T0 + H);
  assert.equal(old.p03.seed, seed, 'idempotent');
  const list = achievementList(old);
  assert.equal(list.length, 100);
  const ready = list.filter((a) => a.done).map((a) => a.id);
  assert.ok(ready.includes('ach_battles_50') && ready.includes('ach_wins_25') && ready.includes('ach_episodes_1'));
  assert.ok(!ready.includes('ach_kills_100'), 'unknown history is not invented');
  const tips = old.tips;
  const r = claimAchievement(old, 'ach_episodes_1', T0);
  assert.ok(r.ok);
  assert.equal(claimAchievement(old, 'ach_episodes_1', T0).reason, 'claimed');
  assert.equal(old.tips, tips + r.granted.tips);
  assert.equal(claimAchievement(old, 'ach_episodes_2', T0).reason, 'progress');
});

test('P03 save v10: a Phase 02 save loads with p03 created once; jar/gift/quest state survives a restart', () => {
  const st = memStorage();
  const s = defaultSave();
  delete s.p03;
  s.dataVersion = 9;
  upTo(s, 5);
  st.setItem(SAVE_KEY, JSON.stringify({ data: JSON.stringify(s), sum: 0 }));
  const svc = new SaveService(st);
  svc.save(s);
  const a = new SaveService(st).load();
  assert.equal(a.dataVersion, DATA_VERSION);
  assert.equal(DATA_VERSION, 12); // Phase 05
  assert.ok(Number.isInteger(a.p03.seed));
  jarSettle(a, T0);
  assert.ok(claimGift(a, null, T0).ok);
  new SaveService(st).save(a);
  const b = new SaveService(st).load();
  assert.equal(b.p03.seed, a.p03.seed);
  assert.equal(claimGift(b, null, T0 + H).reason, 'claimed', 'no second gift after a restart');
  assert.equal(jarView(b, T0 + 2 * H).accMs, 2 * H, 'offline filling from the saved timestamp');
});

test('P03 balance: 12 h tip jar ≈ 1–2 main upgrades at the expected stat level', () => {
  const cost = mainCostTable();
  // expected average stat level by chapter (Phase 07 career sim, free no-ads regular player: ~12 at L10, ~88 at L120)
  const rows = [[3, 4], [10, 12], [30, 28], [60, 41], [90, 59], [120, 88]].map(([lvl, stat]) => {
    const s = defaultSave();
    upTo(s, lvl);
    const jar = Math.floor(jarRate(s, lvl).tips * JAR_CAP_MS);
    return { lvl, jar, upgrades: +(jar / cost[stat + 1]).toFixed(2) };
  });
  console.log('jar 12 h vs main upgrade:', JSON.stringify(rows));
  // Phase 07: post-Menemen main costs grow faster (midGrowth), so a full jar is ~0.3–1 upgrade there (jar ≈ 17–19 % of income)
  for (const r of rows) assert.ok(r.upgrades >= (r.lvl <= 10 ? 0.9 : 0.25) && r.upgrades <= 2.5, JSON.stringify(r));
});
