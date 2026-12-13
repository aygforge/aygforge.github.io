// V1.5 Phase 07 — final balance / QA / release candidate: whole-config validation (120 chapters, 180 challenges,
// 100 tower floors, dungeons, Boss Kitchen), stat and reward limits, Damage vs Health trade-off, migration of every
// old schema through the final chain (V1.4.9 sample), reload / re-open, corrupt save never silently lost, a week offline.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STAGES, stageByLevel, findChapter, LEVEL_COUNT, dungeonById } from '../../src/data/stages.js';
import { ENEMIES } from '../../src/data/content.js';
import { ALL_CHALLENGE_IDS, dungeonStageId, bossStageId, BOSS_LEVELS, towerStageId } from '../../src/data/modeStages.js';
import { CH, TOWER_MILESTONES, towerMilestoneReward } from '../../src/systems/Modes.js';
import { MAIN_IDS, MAIN_MAX, buyMain, mainCost, mainEffect, mainLevel } from '../../src/systems/MainUpgrades.js';
import { permStats } from '../../src/systems/Progression.js';
import { ENHANCE_MAX, enhance, EQUIP } from '../../src/systems/Equipment.js';
import { V18 } from '../../src/data/v18/balance_v18.js';
import { CHAPTER_REWARD_LEVELS, chapterReward, MILESTONE_REWARDS } from '../../src/systems/Rewards.js';
import { giftReward, questReward, jarView, claimGift, giftView } from '../../src/systems/Daily.js';
import { GROWTH_REWARDS, growthReward, PRODUCTS } from '../../src/systems/Store.js';
import { COSMETICS } from '../../src/events/Cosmetics.js';
import { tickEnergy, energyCap } from '../../src/systems/EnergyService.js';
import { defaultSave, SaveService, SAVE_KEY, BACKUP_KEY, CORRUPT_KEY, DATA_VERSION } from '../../src/systems/SaveService.js';
import { APP_VERSION } from '../../src/lang.js';
import { memStorage } from './helpers.mjs';

const H = 3600000;
const T0 = Date.UTC(2027, 1, 1, 9, 0, 0);
const clearTo = (s, n) => { for (let l = 1; l <= n; l++) s.stageProgress.levels[l] = { stars: 3, cleared: true, plays: 1 }; s.stageProgress.highestUnlocked = Math.min(LEVEL_COUNT, n + 1); return s; };
const bundleOk = (r, what) => {
  assert.ok(r && typeof r === 'object', what);
  for (const k of ['tips', 'parts', 'energy', 'seals']) if (r[k] !== undefined) assert.ok(Number.isFinite(r[k]) && r[k] >= 0, `${what}.${k}=${r[k]}`);
  if (r.cosmetic) assert.ok(COSMETICS[r.cosmetic], `${what} cosmetic ${r.cosmetic}`);
};

test('config: 120 chapters, 180 challenges, 100 tower floors, 6 dungeon difficulties, 12 Boss Kitchen fights all valid', () => {
  assert.equal(LEVEL_COUNT, 120);
  assert.equal(STAGES.length, 120);
  let prevEpTip = 0;
  for (let l = 1; l <= 120; l++) {
    const s = stageByLevel(l);
    assert.equal(s.level, l);
    assert.ok(s.id && findChapter(s.id), `L${l} resolvable`);
    assert.ok(s.waves?.length >= 1, `L${l} waves`);
    for (const w of s.waves) for (const t of Object.keys(w.enemies || w).filter((k) => ENEMIES[k] === undefined && !['count', 'delay', 'spawnStyle'].includes(k))) assert.fail(`L${l} unknown enemy ${t}`);
    for (const f of s.finals || [s.boss].filter(Boolean)) assert.ok(ENEMIES[f], `L${l} final ${f}`);
    assert.ok(s.baseTip > 0 && s.firstClearBonus >= 0 && s.energyCost === 5, `L${l} economy`);
    assert.ok(Number.isFinite(s.recommendedChefPower) && s.recommendedChefPower >= 100, `L${l} recommended power`);
    if (l % 10 === 1) { assert.ok(s.baseTip >= prevEpTip, `episode start tip L${l}`); prevEpTip = s.baseTip; }
  }
  // the recommended power never drops from one episode to the next (information only, no lock)
  for (let e = 2; e <= 12; e++) assert.ok(stageByLevel(e * 10).recommendedChefPower >= stageByLevel((e - 1) * 10).recommendedChefPower, `episode ${e}`);
  assert.equal(ALL_CHALLENGE_IDS.length, 180);
  ALL_CHALLENGE_IDS.forEach((id) => assert.ok(findChapter(id)?.isMode, id));
  for (let f = 1; f <= 100; f++) assert.ok(findChapter(towerStageId(f)), `floor ${f}`);
  assert.equal(findChapter(towerStageId(101)), null);
  for (const id of ['gold_kitchen', 'materials_depot']) { assert.ok(dungeonById(id)); for (const d of [0, 1, 2]) assert.ok(findChapter(dungeonStageId(id, d)), `${id}:${d}`); }
  assert.equal(BOSS_LEVELS.length, 12);
  BOSS_LEVELS.forEach((l) => assert.ok(findChapter(bossStageId(l)), `BK ${l}`));
});

test('limits: main stats 0–200, equipment 0–20, ability caps, every reward table finite and non-negative', () => {
  const s = defaultSave(T0);
  s.tips = 1e15;
  for (const id of MAIN_IDS) {
    s.mainUpgrades[id] = MAIN_MAX - 1;
    assert.ok(buyMain(s, id).ok);
    assert.equal(mainCost(s, id), null);
    assert.equal(buyMain(s, id).reason, 'max');
    assert.equal(mainLevel(s, id), 200);
  }
  s.mainUpgrades.damage = 999; // a tampered value is clamped
  assert.equal(mainLevel(s, 'damage'), 200);
  s.currencyParts = 1e9;
  for (const slot of EQUIP.slots) {
    s.equipLevels[slot] = ENHANCE_MAX;
    assert.equal(enhance(s, slot).reason, 'max');
  }
  // V1.8-A: the V1.5 ability limits moved to the central V1.8 table (old chain / status limits left with the abilities)
  assert.deepEqual([V18.limits.shotDamageMax, V18.limits.secondaryPerTurn, V18.limits.modeHealBase], [9999, 60, 12]);
  assert.equal(permStats(s).capacity <= 15, true, 'ladle capacity cap');
  CHAPTER_REWARD_LEVELS.forEach((l) => bundleOk(chapterReward(l), `chapter ${l}`));
  assert.equal(CHAPTER_REWARD_LEVELS.length, 60);
  assert.equal(MILESTONE_REWARDS.length, 45);
  MILESTONE_REWARDS.forEach((r, i) => bundleOk(r, `milestone ${i}`));
  const late = clearTo(defaultSave(T0), 120);
  for (let d = 0; d < 28; d++) bundleOk(giftReward(late, d), `gift ${d}`);
  bundleOk(questReward(late, 'daily'), 'daily quest');
  bundleOk(questReward(late, 'weekly'), 'weekly quest');
  CH.starMilestones.forEach((m) => bundleOk(m.reward || m, `stars ${m.stars}`));
  TOWER_MILESTONES.forEach((f) => bundleOk(towerMilestoneReward(f), `tower ${f}`));
  GROWTH_REWARDS.forEach((g) => bundleOk(growthReward(g.episode), `growth ${g.episode}`));
  PRODUCTS.forEach((p) => (p.cosmetics || []).forEach((c) => assert.ok(COSMETICS[c], c)));
});

test('Damage and Health paths are different trade-offs (no shared or doubled effect)', () => {
  const dmg = defaultSave(T0);
  const hp = defaultSave(T0);
  const arm = defaultSave(T0);
  dmg.mainUpgrades.damage = 60;
  hp.mainUpgrades.health = 60;
  arm.mainUpgrades.armor = 60;
  const [a, b, c] = [permStats(dmg), permStats(hp), permStats(arm)];
  assert.ok(a.mainDamagePct > 0 && a.hp === permStats(defaultSave(T0)).hp, 'damage: more damage, same hearts');
  assert.ok(b.hp > a.hp && b.mainDamagePct === 0, 'health: more hearts, no damage');
  assert.ok(c.mainArmor > 0 && c.hp === a.hp && c.mainDamagePct === 0, 'armor: damage reduction only');
  assert.equal(mainEffect('damage', 200), 10, '+1000 % at max (5 % per level)');
  assert.ok(mainEffect('armor', 200) < 1, 'armor never reaches full immunity');
});

function envelope(data) {
  let h = 0x811c9dc5;
  const str = JSON.stringify(data);
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return JSON.stringify({ sum: (h >>> 0).toString(16), data: str });
}

test('migration: V1.4.9 sample reaches v12 with every phase state, 3 reloads change nothing, rights kept', () => {
  const fx = JSON.parse(readFileSync(new URL('../fixtures/v149_save_sample.json', import.meta.url), 'utf8'));
  const old = JSON.parse(JSON.parse(fx.envelope).data);
  const st = memStorage();
  st.setItem(SAVE_KEY, fx.envelope);
  const s = new SaveService(st).load();
  assert.equal(s.dataVersion, DATA_VERSION);
  assert.ok(s.v15?.done && s.p02 && s.p03 && s.p04 && s.p05?.migrated, 'all phase states created');
  assert.deepEqual(s.iap.entitlements, old.iap.entitlements, 'purchases kept');
  assert.deepEqual(s.cosmetics, old.cosmetics);
  assert.deepEqual(s.stageProgress, old.stageProgress);
  assert.equal(s.settings.language, old.settings.language);
  const snap = (x) => JSON.stringify([x.tips, x.currencyParts, x.bossSeals, x.energy.value, x.mainUpgrades, x.equipLevels, x.iap, x.p02, x.p05.tw, x.p05.dg.cleared]);
  let cur = s;
  const first = snap(s);
  for (let i = 0; i < 3; i++) {
    new SaveService(st).save(cur);
    cur = new SaveService(st).load();
    assert.equal(snap(cur), first, `reload ${i + 1}`);
  }
  assert.equal(APP_VERSION, 'V1.8.0-RC1'); // V1.8.0 release candidate (was V1.5.0 in Phase 07)
});

test('corrupt save: backup used when valid; without a backup the unreadable save is kept aside, never silently lost', () => {
  const good = clearTo(defaultSave(T0), 7);
  good.tips = 1234;
  const st = memStorage();
  st.setItem(BACKUP_KEY, envelope(good));
  st.setItem(SAVE_KEY, '{"sum":"0","data":"{broken');
  const svc = new SaveService(st);
  const a = svc.load();
  assert.equal(a.tips, 1234);
  assert.ok(svc.notice);
  assert.equal(st.getItem(CORRUPT_KEY), '{"sum":"0","data":"{broken', 'corrupt copy kept');
  const st2 = memStorage();
  st2.setItem(SAVE_KEY, 'not json at all');
  const svc2 = new SaveService(st2);
  const fresh = svc2.load();
  assert.ok(svc2.notice && fresh.tips === 0);
  svc2.save(fresh); // the next normal write replaces the main key ...
  assert.equal(st2.getItem(CORRUPT_KEY), 'not json at all', '... but the unreadable save stays recoverable');
  new SaveService(st2).load();
  assert.equal(st2.getItem(CORRUPT_KEY), 'not json at all', 'never overwritten by a later corrupt read');
});

test('a week offline: energy refills to the cap only (extra energy kept), Tip Jar stops at 12 h, one gift per day', () => {
  const s = clearTo(defaultSave(T0), 25);
  s.energy.value = 3;
  s.energy.lastTick = T0;
  tickEnergy(s.energy, T0 + 7 * 24 * H);
  assert.equal(s.energy.value, energyCap(s.energy), 'refill stops at the cap');
  const over = clearTo(defaultSave(T0), 25);
  over.energy.value = 95;
  over.energy.lastTick = T0;
  tickEnergy(over.energy, T0 + 7 * 24 * H);
  assert.equal(over.energy.value, 95, 'energy above the cap is never cut');
  jarView(s, T0);
  const j12 = jarView(s, T0 + 12 * H);
  const j7d = jarView(s, T0 + 7 * 24 * H);
  assert.ok(j12.full && j7d.full);
  assert.deepEqual([j7d.tips, j7d.parts], [j12.tips, j12.parts], 'nothing stored beyond 12 h');
  assert.ok(claimGift(s, null, T0 + 7 * 24 * H).ok);
  assert.equal(claimGift(s, null, T0 + 7 * 24 * H + H).ok, false, 'one gift per UTC day, missed days are not paid');
  assert.equal(giftView(s, T0 + 8 * 24 * H).ready, true);
});

test('Phase 07 calibration: fixed episode steps, Menemen + early costs untouched, damage step reaches every mode, capped costs', async () => {
  const { difficultyMult, finalDifficultyMult, menemenTuning } = await import('../../src/data/stages.js');
  const { buildModeChapter } = await import('../../src/data/modeStages.js');
  const { mainCostTable } = await import('../../src/systems/MainUpgrades.js');
  const ECO = JSON.parse(readFileSync(new URL('../../src/data/v15/economy_v15.json', import.meta.url), 'utf8'));
  const D = ECO.difficulty;
  // Menemen L1–10: Phase 01.1 table exactly, no episode step, no damage rule
  for (let l = 1; l <= 10; l++) {
    assert.equal(difficultyMult(l), menemenTuning(l).mult);
    assert.equal(stageByLevel(l).rules, undefined, `L${l} has no Phase 07 rule`);
    assert.equal(stageByLevel(l).recommendedChefPower, stageByLevel(l).baseRecommendedChefPower);
  }
  for (let e = 2; e <= 12; e++) {
    assert.ok(D.episodeHpMult[e] >= 1 && D.episodeHpMult[e] <= 10, `episode ${e} HP step`);
    assert.ok(D.episodeDmgMult[e] >= 1 && D.episodeDmgMult[e] <= 3, `episode ${e} damage step`);
    for (let w = 1; w <= 10; w++) {
      const s = stageByLevel((e - 1) * 10 + w);
      assert.equal(s.rules.dmgMult, D.episodeDmgMult[e]);
      assert.ok(finalDifficultyMult(s.level) > 0 && finalDifficultyMult(s.level) <= difficultyMult(s.level) + 1e-9, s.id);
    }
  }
  // the step follows every mode built from a story stage (challenge multiplies its own difficulty)
  const tf = buildModeChapter(towerStageId(55), { stageByLevel, dungeonById });
  assert.equal(tf.rules.dmgMult, stageByLevel(55).rules.dmgMult);
  const ch = findChapter(ALL_CHALLENGE_IDS.find((id) => /:6:2$/.test(id)));
  assert.ok(ch.rules.dmgMult > stageByLevel(51).rules.dmgMult, 'challenge Usta × episode step');
  const bk = findChapter(bossStageId(60));
  assert.equal(bk.rules.dmgMult, stageByLevel(60).rules.dmgMult);
  // main costs: L1–12 exactly the Phase 01 formula; the extra factor is capped at midTo
  const C = ECO.mainUpgrades.cost;
  const cost = mainCostTable();
  for (let L = 1; L <= 12; L++) assert.equal(cost[L], Math.round(C.base * C.growth ** (L - 1) * (1 + L / C.linearDiv)), `L${L}`);
  const f = (L) => cost[L] / (C.base * C.growth ** (Math.min(L, C.softcapLevel) - 1) * C.lateGrowth ** Math.max(0, L - C.softcapLevel) * (1 + L / C.linearDiv));
  assert.ok(Math.abs(f(80) - C.midGrowth ** (C.midTo - C.midFrom)) < 0.01 && Math.abs(f(200) - f(80)) < 0.01, 'capped extra factor');
  for (let L = 2; L <= MAIN_MAX; L++) assert.ok(cost[L] >= cost[L - 1], `cost monotonic at ${L}`);
  // advisory recommended power: grows inside each episode's boss line, display only
  for (let e = 2; e <= 12; e++) assert.ok(stageByLevel(e * 10).recommendedChefPower > stageByLevel(e * 10).baseRecommendedChefPower);
});
