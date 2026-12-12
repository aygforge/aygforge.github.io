// Alpha 0.4A — stage adaptörü, enerji, kayıt migrasyonu, level ödülleri (hedefli, hızlı testler).
import test from 'node:test';
import assert from 'node:assert/strict';
import { difficultyMult, menemenTuning, STAGES, IDENTITY, stageByLevel, findChapter } from '../../src/data/stages.js';
import { ENEMIES } from '../../src/data/content.js';
import { defaultEnergy, tickEnergy, debitForRun, applyAdRefill, refundFirstClear, confirmStart, settlePendingStart } from '../../src/systems/EnergyService.js';
import { SaveService, defaultSave, migrateToAlpha04, SAVE_KEY } from '../../src/systems/SaveService.js';
import { applyStageResult, currentLevel, isStageUnlocked } from '../../src/systems/Progression.js';
import { makeRun, memStorage } from './helpers.mjs';

const MIN = 60000;
const T0 = Date.UTC(2026, 10, 21, 10, 0, 0);

test('adapter: L1–20 from the 0.4C identity JSON (waves, recipes, HP, rewards); bosses 42/54 kept', () => {
  assert.equal(STAGES.length, 120); // Alpha 0.5A adds L21–30, V1.0 L31–120
  for (const L of IDENTITY.levels) {
    const s = stageByLevel(L.level);
    assert.deepEqual(s.legacyWaves || s.waves, menemenTuning(L.level)?.waves ?? L.waves); // V1.5 Phase 01.1: L3 composition tuned; V1.7 keeps the V1.6 waves in legacyWaves
    assert.equal(s.waves.length, L.waveCount);
    for (const [t, v] of Object.entries(L.enemyBalance.alpha03BaseHpById)) assert.equal(s.baseHp[t], Math.round(v * L.enemyBalance.hpScale)); // V1.5: s.balance.hp = baseHp × fixed difficulty profile
    assert.deepEqual(s.recipe, L.recipe);
    assert.equal(s.baseTip, Math.round(L.rewards.baseTips * (s.difficulty.wall ? 1.1 : 1))); // V1.5 wall tip bonus
    assert.equal(findChapter(s.id), s);
  }
  assert.equal(stageByLevel(10).boss, 'giant_tomato');
  assert.deepEqual([stageByLevel(10).baseBossHp, stageByLevel(20).baseBossHp, stageByLevel(20).boss], [42, 54, 'potato_king']);
  const mini = ENEMIES[stageByLevel(5).boss];
  assert.deepEqual([mini.boss, mini.recipe, mini.sprite, mini.hp], [true, null, 'giant_tomato', Math.round(28 * menemenTuning(5).final.hpMult)]); // V1.5 Phase 01.1 mini boss
  assert.equal(stageByLevel(15).stageType, 'mini_boss');
  assert.ok(findChapter('menemen') && findChapter('fries'), 'legacy chapters still resolvable');
});

test('energy (V1.5): +1 per 3 min with remainder carried, stops at the cap, clock going back gives nothing', () => {
  const e = defaultEnergy(T0);
  assert.deepEqual([e.value, e.cap], [30, 30]);
  debitForRun(e, 'a', T0);
  assert.equal(e.value, 25);
  tickEnergy(e, T0 + 7 * MIN); // 2 points, 1 min carried
  assert.equal(e.value, 27);
  tickEnergy(e, T0 + 9 * MIN);
  assert.equal(e.value, 28);
  tickEnergy(e, T0 + 2 * MIN); // clock moved backwards
  assert.equal(e.value, 28);
  tickEnergy(e, T0 + 100 * 24 * 60 * MIN);
  assert.equal(e.value, 30);
  e.value = 42; // above the cap (reward): kept, no regen, cap time is not stored up
  tickEnergy(e, T0 + 101 * 24 * 60 * MIN);
  assert.equal(e.value, 42);
  e.value = 29;
  tickEnergy(e, T0 + 101 * 24 * 60 * MIN + 1 * MIN);
  assert.equal(e.value, 29, 'no stockpiled regen from the time spent at the cap');
});

test('energy: one debit per runId (resume/reload never charges again), refused when short', () => {
  const e = defaultEnergy(T0);
  assert.deepEqual(debitForRun(e, 'run1', T0), { ok: true, charged: 5, free: false });
  assert.deepEqual(debitForRun(e, 'run1', T0 + 1000), { ok: true, charged: 0 });
  assert.equal(e.value, 25);
  debitForRun(e, 'run2', T0);
  assert.equal(e.value, 20, '30 -> 25 -> 20');
  for (let i = 3; i <= 6; i++) debitForRun(e, `run${i}`, T0);
  assert.equal(e.value, 0);
  assert.equal(debitForRun(e, 'run7', T0).ok, false);
});

test('energy (V1.5): rewarded ad +10 only when verified, may exceed the cap, 5 per UTC day, resets next UTC day', () => {
  const e = defaultEnergy(T0);
  debitForRun(e, 'a', T0);
  assert.equal(applyAdRefill(e, { status: 'unavailable', rewarded: false }, T0).ok, false);
  assert.equal(applyAdRefill(e, { status: 'rewarded', verified: false }, T0).ok, false);
  assert.equal(e.adUsed, 0, 'unverified attempts do not use a right');
  const ok = { status: 'rewarded', verified: true };
  assert.ok(applyAdRefill(e, ok, T0).ok);
  assert.equal(e.value, 35);
  for (let i = 0; i < 4; i++) assert.ok(applyAdRefill(e, ok, T0).ok);
  assert.equal(e.value, 75);
  assert.equal(applyAdRefill(e, ok, T0).reason, 'daily_limit');
  assert.ok(applyAdRefill(e, ok, Date.UTC(2026, 10, 22, 0, 1)).ok, 'new UTC day');
});

test('energy (V1.5): Menemen L1–L3 first attempt free once each, start failure restores it, L4 always paid', () => {
  const e = defaultEnergy(T0);
  assert.deepEqual(debitForRun(e, 'f1', T0, 5, { freeLevel: 1 }), { ok: true, charged: 0, free: true });
  assert.ok(confirmStart(e, 'f1'));
  assert.equal(debitForRun(e, 'f1b', T0, 5, { freeLevel: 1 }).charged, 5, 'second attempt paid');
  confirmStart(e, 'f1b');
  assert.equal(debitForRun(e, 'f2', T0, 5, { freeLevel: 2 }).charged, 0);
  // the battle never started (no confirm) -> the menu refunds once and the free attempt comes back
  assert.deepEqual(settlePendingStart(e), { refunded: 0, freeRestored: 2 });
  assert.equal(settlePendingStart(e), null, 'only once');
  assert.equal(debitForRun(e, 'f2b', T0, 5, { freeLevel: 2 }).charged, 0);
  confirmStart(e, 'f2b');
  const before = e.value;
  debitForRun(e, 'p4', T0, 5, { freeLevel: 4 });
  assert.equal(settlePendingStart(e).refunded, 5, 'paid start that never began is refunded');
  assert.equal(e.value, before);
  assert.equal(refundFirstClear(e, 1, 5, T0), 0, 'V1.4 first-clear refund retired (no double benefit)');
});

test('migration: Alpha 0.3 save keeps tips/upgrades/legacy stars, new track starts at L1, idempotent', () => {
  const st = memStorage();
  const old = defaultSave();
  for (const k of ['dataVersion', 'stageProgress', 'energy', 'equipment', 'dungeonDaily', 'currencyParts', 'legacyCompletedChapters', 'unlockEvents', 'pendingGrants']) delete old[k];
  Object.assign(old, { tips: 777, highestUnlocked: 2, chapters: { menemen: { stars: 3, cleared: true, plays: 4 } } });
  old.upgrades.capacity = 4;
  new SaveService(st).save(old);
  const s = new SaveService(st).load();
  assert.deepEqual([s.tips, s.upgrades.capacity, s.chapters.menemen.stars, s.highestUnlocked], [777, 4, 3, 2]);
  assert.deepEqual(s.legacyCompletedChapters, ['menemen']);
  assert.equal(s.stageProgress.highestUnlocked, 1);
  assert.equal(s.energy.value, 30);
  assert.deepEqual(s.equipment, { weapon: 'common', ladle: 'common', apron: 'common', pan: 'common' });
  const again = JSON.stringify(migrateToAlpha04(JSON.parse(JSON.stringify(s)), T0 + 99999));
  assert.equal(again, JSON.stringify(s), 'second migration changes nothing');
  new SaveService(st).save(s);
  assert.equal(JSON.parse(JSON.parse(st.getItem(SAVE_KEY)).data).tips, 777);
});

test('stage result: JSON rewards, first clear once, unlocks L7/L15/L16 recorded once, no double reward', () => {
  const s = defaultSave();
  const win = (lvl, id, stars = 3) => {
    const run = makeRun();
    run.runId = id;
    run.wave = 7;
    return applyStageResult(s, stageByLevel(lvl), run, { victory: true, stars }, T0);
  };
  debitForRun(s.energy, 'r1', T0);
  const a = win(1, 'r1');
  assert.equal(a.reward.total, Math.round(60 * 1.3) + 30);
  assert.equal(a.energyRefund, 0); // V1.5: free first attempt instead of a refund
  assert.equal(s.energy.value, 25);
  assert.equal(win(1, 'r1').duplicate, true);
  assert.equal(s.tips, 108);
  const b = win(1, 'r1b', 1);
  assert.deepEqual([b.reward.total, b.firstClear, b.energyRefund], [60, false, 0]);
  assert.equal(s.stageProgress.levels[1].stars, 3, 'best stars kept');
  for (let l = 2; l <= 16; l++) win(l, `w${l}`);
  assert.deepEqual(s.unlockEvents.map((u) => [u.id, u.level]), [['gold_kitchen', 7], ['chapter2_fries', 10], ['materials_depot', 15], ['materials_starter_grant_18', 15], ['rare_crafting', 16]]);
  // Alpha 0.4B: the L15 grant is paid in the same result write, exactly once
  assert.deepEqual([s.pendingGrants, s.paidGrants, s.currencyParts], [[], ['materials_starter_grant_18'], 18]);
  win(7, 'again7');
  assert.equal(s.unlockEvents.length, 5, 'replay does not re-record unlocks');
  assert.equal(s.stageProgress.highestUnlocked, 17);
  assert.equal(currentLevel(s), 17);
  assert.ok(isStageUnlocked(s, 17) && !isStageUnlocked(s, 18));
});
