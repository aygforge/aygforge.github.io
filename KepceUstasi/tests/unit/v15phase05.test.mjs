// V1.5 Phase 05: alternative modes — 180 parametric Recipe Challenges (stars + milestones), dungeons / Boss Kitchen
// with daily entries (+1 ad entry), the 100-floor Cauldron Tower, mode rules in the shared engine, save v12.
// Ad results here are plain objects shaped like a verified native reward (unit-level stand-ins, never real ads).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CH, DG, BK, TW, ALL_CHALLENGE_IDS, challengeId, challengeState, challengeStars, claimStarMilestone, starMilestoneState, dungeonEntries,
  spendEntry, grantAdEntry, confirmEntry, settlePendingEntry, bossEntries, bossChoices, beatenBosses, modeStartCheck, applyModeResult,
  towerNext, towerFloorOpen, towerMilestoneState, claimTowerMilestone, TOWER_MILESTONES, p05State, dungeonDiffState, modesUnlocked,
  challengesUnlocked, towerUnlocked, bossKitchenUnlocked, dungeonUnlocked,
} from '../../src/systems/Modes.js';
import { findChapter, stageByLevel, LEVEL_COUNT } from '../../src/data/stages.js';
import { ENEMIES } from '../../src/data/content.js';
import { RunController } from '../../src/systems/RunController.js';
import { permStats } from '../../src/systems/Progression.js';
import { ladleParams, healLimit } from '../../src/systems/SkillsV18.js';
import { damageChef, makeEnemy } from '../../src/systems/EnemyDirector.js';
import { defaultSave, SaveService, DATA_VERSION, migrateToP05, SAVE_KEY } from '../../src/systems/SaveService.js';
import { noteRunCompleted } from '../../src/systems/Monetization.js';
import { questEligible, QUEST_TEMPLATES, ACHIEVEMENTS } from '../../src/systems/Daily.js';
import { lifeCount } from '../../src/systems/Counters.js';
import { owns, SETS } from '../../src/events/Cosmetics.js';
import { MONETIZATION } from '../../src/platform/monetization.config.js';
import { simulateRun } from '../sim/simlib.mjs';
import { memStorage } from './helpers.mjs';

const H = 3600000;
const D = 24 * H;
const T0 = Date.UTC(2026, 11, 7, 10, 0, 0);
let adSeq = 0;
const AD_OK = () => ({ status: 'rewarded', verified: true, rewardId: `p05-${adSeq++}`, rewarded: true });
const AD_FAIL = { status: 'failed', rewarded: false };
const AD_UNVERIFIED = () => ({ status: 'rewarded', verified: false, rewardId: `p05u-${adSeq++}` });
const clear = (s, l) => {
  s.stageProgress.levels[l] = { stars: 3, cleared: true, plays: 1 };
  s.stageProgress.highestUnlocked = Math.max(s.stageProgress.highestUnlocked, Math.min(LEVEL_COUNT, l + 1));
};
const upTo = (s, n) => { for (let l = 1; l <= n; l++) clear(s, l); };
const saveAt = (n) => { const s = defaultSave(); upTo(s, n); return s; };
let rid = 0;
const runOf = (over = {}) => ({ runId: `p05r-${rid++}`, stats: { kills: 6, killsByType: {}, catches: [3], completedWaves: 2, hpLost: 1, ...over }, abilities: {}, sets: {} });
const win = (s, id, now = T0) => applyModeResult(s, findChapter(id), runOf({ completedWaves: 9 }), { victory: true }, now);

// ---------------------------------------------------------------------------------------------------- config
test('P05 config: 180 challenge stages (12 × 5 × 3) all valid; dungeons 6, Boss Kitchen 12, tower 1..100 (101 none)', () => {
  assert.equal(ALL_CHALLENGE_IDS.length, 180);
  assert.equal(new Set(ALL_CHALLENGE_IDS).size, 180);
  assert.equal(CH.families.length, 5);
  assert.equal(CH.difficulties.length, 3);
  const check = (ch, id) => {
    assert.ok(ch, id);
    assert.equal(ch.id, id);
    assert.ok(ch.isMode && ch.waves.length > 0, id);
    for (const w of ch.waves) for (const [t, n] of Object.entries(w)) assert.ok(ENEMIES[t] && n > 0 && Number.isInteger(n), `${id} ${t}`);
    for (const f of ch.finals) assert.ok(ENEMIES[f], `${id} final ${f}`);
    for (const f of ch.finals) assert.ok(ch.balance.bossHpByType[f] > 0, `${id} final hp`);
    assert.ok(ch.skillWaves.length >= 1 && ch.skillWaves.every((w) => w <= ch.waves.length), id);
  };
  for (const id of ALL_CHALLENGE_IDS) {
    const ch = findChapter(id);
    check(ch, id);
    assert.equal(ch.energyCost, 5);
    const r = ch.rules;
    assert.ok(r.dmgMult > 1);
    if (ch.family === 'last_stand') assert.deepEqual([r.startHpFrac, r.healMult], [0.5, 0.5]);
    if (ch.family === 'tough_shell') assert.equal(r.shieldAdd, [1, 2, 2][ch.difficulty]);
    if (ch.family === 'limited_ladle') assert.equal(r.capDelta, [-1, -2, -2][ch.difficulty]);
    if (ch.family === 'kitchen_frenzy') assert.ok(ch.waves.every((w) => Object.values(w).reduce((a, b) => a + b, 0) <= 7));
    if (ch.family === 'chefs_trial') assert.ok(ch.waves.length === 3 && ENEMIES[ch.finals[0]].boss);
  }
  // difficulty grows: HP, damage and tips Normal < Hard < Master for the same stage
  for (let ep = 1; ep <= 12; ep++) for (const f of CH.families) {
    const [n, h, m] = [0, 1, 2].map((d) => findChapter(challengeId(f.id, ep, d)));
    const fhp = (c) => c.balance.bossHpByType[c.finals[0]];
    assert.ok(fhp(n) < fhp(h) && fhp(h) < fhp(m), `${f.id} ${ep}`);
    assert.ok(n.rules.dmgMult < h.rules.dmgMult && h.rules.dmgMult < m.rules.dmgMult);
    assert.ok(n.baseTip < h.baseTip && h.baseTip < m.baseTip);
  }
  for (const id of ['gold_kitchen', 'materials_depot']) for (let d = 0; d < 3; d++) check(findChapter(`DG_${id}:${d}`), `DG_${id}:${d}`);
  for (let l = 10; l <= 120; l += 10) check(findChapter(`BK_${l}`), `BK_${l}`);
  for (let f = 1; f <= 100; f++) check(findChapter(`TF_${f}`), `TF_${f}`);
  for (const bad of ['TF_0', 'TF_101', 'C_last_stand:13:0', 'C_last_stand:1:3', 'C_nope:1:0', 'BK_15', 'DG_x:0']) assert.equal(findChapter(bad), null, bad);
  // the source campaign stage is untouched by the mode copies
  assert.equal(findChapter('C_last_stand:1:2').balance.hp.tomato, Math.round(stageByLevel(7).balance.hp.tomato * 2.5));
  assert.equal(stageByLevel(7).rules, undefined);
  assert.ok(!stageByLevel(7).isMode);
});

// ---------------------------------------------------------------------------------------------------- engine rules
test('P05 rules in the shared engine: half HP start, heal limit, extra shields, ladle capacity, exact damage multiplier', () => {
  const save = saveAt(10);
  const mk = (id) => {
    const c = new RunController({ chapterId: id, perm: permStats(save), seed: 3, runId: `rules-${id}`, autoAck: true });
    c.start();
    return c;
  };
  const ls = mk('C_last_stand:1:0').run;
  assert.equal(ls.chef.hp, Math.ceil(ls.chef.maxHp / 2));
  assert.equal(healLimit(ls), 6);
  const ll = mk('C_limited_ladle:1:1');
  const plain = mk('TF_1');
  assert.equal(ladleParams(ll.run).capacity, Math.max(2, ladleParams(plain.run).capacity - 2));
  const ts = mk('C_tough_shell:1:1').run;
  const e = makeEnemy(ts, 'tomato', 0.8, 0.5);
  assert.equal(e.shield, (ENEMIES.tomato.shield || 0) + 2);
  const bossE = makeEnemy(ts, 'giant_tomato', 0.85, 0.5);
  const bal = findChapter('C_tough_shell:1:1').balance;
  assert.equal(bossE.shield, (bal.bossShieldByType?.giant_tomato ?? bal.bossShield ?? ENEMIES.giant_tomato.shield) || 0, 'boss shield not changed by the rule');
  // ×1.15 over 20 single hits = exactly 23 (fraction carried, no randomness); ×2 doubles
  const n = mk('C_kitchen_frenzy:1:0').run;
  Object.assign(n.chef, { hp: 999, maxHp: 999, shield: 0 });
  n.perm.armor = 0;
  let lost = 0;
  for (let i = 0; i < 20; i++) {
    const before = n.chef.hp;
    damageChef(n, 1);
    lost += before - n.chef.hp;
  }
  assert.equal(lost, 23);
  assert.equal(plain.run.rules, null, 'tower floors have no extra rule');
});

// ---------------------------------------------------------------------------------------------------- real battles
test('P05 sample battles: one challenge in all 3 difficulties + dungeon + Boss Kitchen + tower floors, real physics, finish once', () => {
  const save = saveAt(20);
  save.upgrades = { capacity: 5, width: 5, toughness: 5, mastery: 5, pan: 5, spice: 5 };
  save.mainUpgrades = { damage: 40, health: 40, armor: 20, milestonesClaimed: [] };
  const out = [];
  for (const id of ['C_tough_shell:1:0', 'C_tough_shell:1:1', 'C_tough_shell:1:2', 'DG_gold_kitchen:0', 'BK_10', 'TF_1', 'TF_5', 'TF_10']) {
    const r = simulateRun({ chapterId: id, seed: 40 + out.length, save, policy: 'good', pickPolicy: 'first' });
    assert.deepEqual(r.log.errors, [], id);
    assert.equal(r.log.results, 1, `${id} finished exactly once`);
    out.push({ id, victory: r.result.victory, picks: r.run.purchases.length, waves: r.run.stats.completedWaves, hpLost: r.run.stats.hpLost });
  }
  console.log('# battles', JSON.stringify(out));
  assert.ok(out.filter((o) => o.id.startsWith('C_')).some((o) => o.victory), 'a challenge can be won');
  assert.ok(out.every((o) => o.picks >= 1), "every battle has at least the free start pick (V1.8-A)");
});

// ---------------------------------------------------------------------------------------------------- stars
test('P05 challenges: order N→H→M, star + first bonus once, replay paid separately, defeat keeps kill tips, milestones once', () => {
  const s = saveAt(9);
  assert.equal(challengesUnlocked(s), false);
  assert.equal(modeStartCheck(s, 'C_last_stand:1:0').ok, false);
  clear(s, 10);
  assert.equal(challengeState(s, 'last_stand', 1, 0), 'open');
  assert.equal(challengeState(s, 'last_stand', 1, 1), 'locked');
  assert.equal(challengeState(s, 'last_stand', 2, 0), 'locked', 'episode 2 opens after L20');
  const ch = findChapter('C_last_stand:1:0');
  const tips0 = s.tips;
  const a = win(s, ch.id);
  assert.ok(a.reward.star && a.reward.first);
  assert.equal(a.reward.tips, ch.baseTip + ch.firstClearBonus);
  assert.equal(a.reward.tipBonusBase, ch.baseTip, 'ad bonus base excludes the one-time bonus');
  assert.equal(s.tips - tips0, ch.baseTip + ch.firstClearBonus);
  assert.equal(challengeStars(s), 1);
  const b = win(s, ch.id);
  assert.ok(!b.reward.star && !b.reward.first);
  assert.equal(b.reward.tips, ch.baseTip);
  assert.equal(challengeStars(s), 1, 'replay never adds a star');
  // same runId twice -> applied once
  const run = runOf();
  const r1 = applyModeResult(s, ch, run, { victory: true });
  const r2 = applyModeResult(s, ch, run, { victory: true });
  assert.ok(!r1.duplicate && r2.duplicate);
  assert.equal(challengeState(s, 'last_stand', 1, 1), 'open');
  // defeat: kill tips kept; abandon: nothing
  const lossRun = runOf({ killsByType: { tomato: 3, egg: 2 } });
  const l = applyModeResult(s, findChapter('C_last_stand:1:1'), lossRun, { victory: false });
  assert.ok(l.reward.tips > 0 && !l.reward.star);
  const ab = applyModeResult(s, findChapter('C_last_stand:1:1'), runOf({ killsByType: { tomato: 3 } }), { victory: false, abandoned: true });
  assert.equal(ab.reward.tips, 0);
  assert.equal(challengeStars(s), 1, 'defeats never give a star');
  // quests / achievements count real challenge runs
  assert.deepEqual([lifeCount(s, 'challengeRuns'), lifeCount(s, 'challengeWins')], [4, 3], 'abandoned defeat not counted');
  // star milestones: claim once, only when reached
  assert.equal(claimStarMilestone(s, 5).reason, 'locked');
  for (const id of ALL_CHALLENGE_IDS.slice(0, 30)) p05State(s).ch.stars[id] = 1;
  assert.equal(challengeStars(s), 30);
  const c5 = claimStarMilestone(s, 5);
  assert.ok(c5.ok);
  assert.equal(claimStarMilestone(s, 5).reason, 'claimed');
  assert.ok(claimStarMilestone(s, 30).ok && owns(s, 'regular_outfit_knight'));
  for (const id of ALL_CHALLENGE_IDS) p05State(s).ch.stars[id] = 1;
  assert.equal(challengeStars(s), 180);
  const last = claimStarMilestone(s, 180);
  assert.ok(last.ok && SETS.challenge_master_set.pieces.every((id) => owns(s, id)));
  assert.equal(starMilestoneState(s, CH.starMilestones.at(-1)), 'claimed');
});

// ---------------------------------------------------------------------------------------------------- entries
test('P05 dungeon entries: 2 free + 1 ad per dungeon per UTC day, ad fail uses nothing, refund of a start that never ran', () => {
  const s = saveAt(5);
  assert.ok(dungeonUnlocked(s, 'gold_kitchen') && !dungeonUnlocked(s, 'materials_depot'));
  assert.equal(modeStartCheck(s, 'DG_gold_kitchen:1').ok, false, 'Hard needs a Normal win');
  assert.equal(dungeonEntries(s, 'gold_kitchen', T0).free, 2);
  assert.ok(spendEntry(s, 'dungeon', 'gold_kitchen', 'a', T0).ok);
  assert.ok(spendEntry(s, 'dungeon', 'gold_kitchen', 'a', T0).ok, 'same runId: idempotent');
  assert.equal(dungeonEntries(s, 'gold_kitchen', T0).free, 1);
  assert.ok(confirmEntry(s, 'a'));
  assert.ok(spendEntry(s, 'dungeon', 'gold_kitchen', 'b', T0).ok);
  // battle never started (app closed on the way) -> the menu gives it back once
  assert.ok(settlePendingEntry(s, T0 + 1000));
  assert.equal(settlePendingEntry(s, T0 + 1000), null);
  assert.equal(dungeonEntries(s, 'gold_kitchen', T0).free, 1);
  assert.ok(spendEntry(s, 'dungeon', 'gold_kitchen', 'c', T0).ok);
  confirmEntry(s, 'c');
  assert.equal(spendEntry(s, 'dungeon', 'gold_kitchen', 'd', T0).reason, 'entries_ad');
  // failed / unverified / replayed ads: nothing granted, nothing used
  assert.equal(grantAdEntry(s, 'dungeon', 'gold_kitchen', AD_FAIL, T0).reason, 'ad');
  assert.equal(grantAdEntry(s, 'dungeon', 'gold_kitchen', AD_UNVERIFIED(), T0).reason, 'ad');
  assert.equal(dungeonEntries(s, 'gold_kitchen', T0).adLeft, 1);
  const ad = AD_OK();
  assert.ok(grantAdEntry(s, 'dungeon', 'gold_kitchen', ad, T0).ok);
  assert.equal(grantAdEntry(s, 'dungeon', 'gold_kitchen', ad, T0).reason, 'limit', 'one ad entry, the same reward never counts twice');
  assert.equal(dungeonEntries(s, 'gold_kitchen', T0).bank, 1);
  assert.equal(spendEntry(s, 'dungeon', 'gold_kitchen', 'e', T0).source, 'ad');
  confirmEntry(s, 'e');
  assert.equal(spendEntry(s, 'dungeon', 'gold_kitchen', 'f', T0).reason, 'entries');
  assert.equal(grantAdEntry(s, 'dungeon', 'gold_kitchen', AD_OK(), T0).reason, 'limit');
  // the other dungeon has its own entries once unlocked; a new UTC day resets everything
  upTo(s, 15);
  assert.equal(dungeonEntries(s, 'materials_depot', T0).free, 2);
  assert.equal(dungeonEntries(s, 'gold_kitchen', T0 + D).free, 2);
  // rewards: Normal win unlocks Hard, first clear bonus once; defeat keeps a wave share
  const w1 = win(s, 'DG_gold_kitchen:0', T0 + D);
  const w2 = win(s, 'DG_gold_kitchen:0', T0 + D);
  assert.ok(w1.reward.first && !w2.reward.first && w1.reward.tips > w2.reward.tips);
  assert.equal(dungeonDiffState(s, 'gold_kitchen', 1), 'open');
  const loss = applyModeResult(s, findChapter('DG_gold_kitchen:1'), runOf({ completedWaves: 2 }), { victory: false });
  assert.ok(loss.reward.tips > 0 && loss.reward.tips < w2.reward.tips * 1.6);
  assert.ok(lifeCount(s, 'dungeonRuns') >= 3);
  assert.equal(MONETIZATION.admob.units.rewarded_dungeon_entry, 'ca-app-pub-4335865220444326/5741050171');
  assert.ok(!MONETIZATION.admob.testOnlyUnits.rewarded_dungeon_entry, 'production placement');
});

test('P05 Boss Kitchen: only beaten bosses, 3 daily picks, 3 free + 1 ad entry, first win per boss once', () => {
  const s = saveAt(9);
  assert.equal(bossKitchenUnlocked(s), false);
  clear(s, 10);
  assert.deepEqual(beatenBosses(s), [10]);
  assert.deepEqual(bossChoices(s, T0), [10], 'pool smaller than 3: the bosses that exist');
  upTo(s, 50);
  const pick = bossChoices(s, T0);
  assert.equal(pick.length, 3);
  assert.equal(new Set(pick).size, 3);
  assert.ok(pick.every((l) => [10, 20, 30, 40, 50].includes(l)), 'only beaten bosses');
  assert.deepEqual(bossChoices(s, T0 + H), pick, 'stable for the day');
  const other = [10, 20, 30, 40, 50].find((l) => !pick.includes(l));
  assert.equal(modeStartCheck(s, `BK_${other}`, T0).ok, false, 'not today');
  assert.equal(modeStartCheck(s, 'BK_60', T0).ok, false, 'never beaten');
  assert.ok(modeStartCheck(s, `BK_${pick[0]}`, T0).ok);
  for (let i = 0; i < 3; i++) {
    assert.ok(spendEntry(s, 'boss', 'boss', `bk${i}`, T0).ok);
    confirmEntry(s, `bk${i}`);
  }
  assert.equal(spendEntry(s, 'boss', 'boss', 'bk3', T0).reason, 'entries_ad');
  assert.equal(grantAdEntry(s, 'boss', 'boss', AD_FAIL, T0).reason, 'ad');
  assert.ok(grantAdEntry(s, 'boss', 'boss', AD_OK(), T0).ok);
  assert.ok(spendEntry(s, 'boss', 'boss', 'bk4', T0).ok);
  confirmEntry(s, 'bk4');
  assert.deepEqual([bossEntries(s, T0).left, spendEntry(s, 'boss', 'boss', 'bk5', T0).reason], [0, 'entries']);
  const seals = s.bossSeals || 0;
  const a = win(s, `BK_${pick[0]}`, T0);
  const b = win(s, `BK_${pick[0]}`, T0);
  assert.ok(a.reward.first && !b.reward.first);
  assert.equal(s.bossSeals - seals, BK.seals * 2 + BK.firstWin.seals);
  assert.equal(bossEntries(s, T0 + D).free, 3, 'new UTC day');
  assert.ok(lifeCount(s, 'bossKitchenWins') >= 2);
});

// ---------------------------------------------------------------------------------------------------- tower
test('P05 tower: L20 unlock, 1 floor = 1 battle (5 energy), sequential, floor 5 wall / 10 boss / 100 top, first reward once, milestones', () => {
  const s = saveAt(19);
  assert.equal(towerUnlocked(s), false);
  clear(s, 20);
  assert.ok(towerFloorOpen(s, 1) && !towerFloorOpen(s, 2) && !towerFloorOpen(s, 101));
  assert.deepEqual(modeStartCheck(s, 'TF_1').cost, { energy: 5 });
  assert.equal(modeStartCheck(s, 'TF_2').ok, false);
  assert.deepEqual([findChapter('TF_1').towerKind, findChapter('TF_5').towerKind, findChapter('TF_10').towerKind, findChapter('TF_100').towerKind], ['normal', 'wall', 'boss', 'boss']);
  assert.ok(ENEMIES[findChapter('TF_10').finals[0]].boss);
  const t1 = win(s, 'TF_1');
  const t1b = win(s, 'TF_1');
  assert.ok(t1.reward.first && t1.reward.parts > 0);
  assert.equal(t1b.reward.tips, TW.replayTips);
  assert.equal(t1b.reward.parts, 0);
  assert.equal(towerNext(s), 2);
  const lossBest = s.tower.best;
  applyModeResult(s, findChapter('TF_2'), runOf(), { victory: false });
  assert.equal(s.tower.best, lossBest, 'no reset on defeat');
  for (let f = 2; f <= 100; f++) win(s, `TF_${f}`);
  assert.equal(s.tower.best, 100);
  assert.equal(towerNext(s), 100);
  assert.equal(modeStartCheck(s, 'TF_101').ok, false);
  assert.equal(TOWER_MILESTONES.length, 20);
  for (const f of TOWER_MILESTONES) assert.ok(claimTowerMilestone(s, f).ok, `milestone ${f}`);
  assert.equal(claimTowerMilestone(s, 5).reason, 'claimed');
  assert.ok(['regular_outfit_samurai', 'regular_pot_volcano', 'regular_shot_lightning'].every((id) => owns(s, id)));
  assert.ok(SETS.tower_master_set.pieces.every((id) => owns(s, id)), '100: set');
  assert.ok(lifeCount(s, 'towerWins') >= 100);
});

// ---------------------------------------------------------------------------------------------------- save
test('P05 save v12: old v11 save keeps mode rights (dungeon clear, tower best, seals, Boss Kitchen data), migration once', () => {
  assert.equal(DATA_VERSION, 12);
  const fresh = defaultSave();
  assert.ok(fresh.p05 && fresh.p05.migrated);
  const old = saveAt(40);
  delete old.p05;
  old.dataVersion = 11;
  old.dungeonDaily = { day: '2026-12-01', fullUsed: { gold_kitchen: 2 }, cleared: { gold_kitchen: true, materials_depot: true } };
  old.tower = { best: 35, milestones: [5, 10, 15, 20, 25, 30, 35], weekBlocks: 0, week: '' };
  old.bossKitchen = { week: '2026-11-30', wins: 2, total: 9 };
  old.bossSeals = 7;
  const st = memStorage();
  new SaveService(st).save(old);
  const s = new SaveService(st).load();
  void SAVE_KEY;
  assert.equal(s.dataVersion, 12);
  assert.deepEqual([dungeonDiffState(s, 'gold_kitchen', 0), dungeonDiffState(s, 'gold_kitchen', 1), dungeonDiffState(s, 'materials_depot', 0)], ['done', 'open', 'done']);
  assert.deepEqual([s.tower.best, towerNext(s), p05State(s).tw.paidUpTo], [35, 36, 35]);
  assert.equal(win(s, 'TF_30').reward.tips, TW.replayTips, 'floors cleared before are not paid again');
  assert.ok(win(s, 'TF_36').reward.first);
  assert.equal(towerMilestoneState(s, 35), 'ready', 'new floor rewards for floors already reached are claimable once');
  assert.deepEqual([s.bossSeals, s.bossKitchen.total], [7, 9]);
  assert.ok(modesUnlocked(s) && challengesUnlocked(s) && bossKitchenUnlocked(s) && towerUnlocked(s));
  // migration once: a second load does not change p05
  new SaveService(st).save(s);
  const again = new SaveService(st).load();
  assert.deepEqual(again.p05, s.p05);
  const twice = migrateToP05(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(twice.p05, s.p05);
});

test('P05 shared ads / quests: results never touch the interstitial counter; quests and achievements follow the new modes', () => {
  const s = saveAt(20);
  noteRunCompleted(s);
  const monet = JSON.stringify(s.monet);
  win(s, 'TF_1');
  win(s, 'C_chefs_trial:1:0');
  applyModeResult(s, findChapter('DG_gold_kitchen:0'), runOf(), { victory: false });
  assert.equal(JSON.stringify(s.monet), monet, 'mode results do not change the shared interstitial counter');
  noteRunCompleted(s); // GameScene calls this the same way for every finished run of every mode
  assert.equal(s.monet.completedRuns, 2);
  const need = (n) => QUEST_TEMPLATES.daily.find((q) => q.needs === n);
  assert.ok(questEligible(s, need('challenges')) && questEligible(s, need('dungeon')) && questEligible(s, need('bossKitchen')));
  assert.ok(!questEligible(saveAt(4), need('dungeon')));
  assert.equal(ACHIEVEMENTS.length, 100);
  assert.equal(ACHIEVEMENTS.filter((a) => a.cat === 'modes').length, 20);
  assert.ok(ACHIEVEMENTS.some((a) => a.key === 'challengeStars'));
});
