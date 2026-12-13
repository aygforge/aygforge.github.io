// Alpha 0.2 — dondurma zamanlaması (Buzlu Yağ), kayıt geçişi (Alpha 0.1 → 0.2) ve deterministik tekrar.
// V1.8-A: the Alpha 0.2 ability tests (8 old abilities, multi-shot, shuffle, offers, maxStack, spiked apron reflect)
// were retired together with the old ability system; the V1.8 cards are covered by tests/unit/v18a.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { OILS } from '../../src/data/content.js';
import { resolveVolley, buildShots } from '../../src/systems/CombatResolver.js';
import { enemyAction } from '../../src/systems/EnemyDirector.js';
import { RunController, PHASE, migrateRunState } from '../../src/systems/RunController.js';
import { PotPhysics, STEP_MS } from '../../src/systems/PotPhysics.js';
import { SaveService, defaultSave } from '../../src/systems/SaveService.js';
import { Rng } from '../../src/core/rng.js';
import { simulateRun } from '../sim/simlib.mjs';
import { makeRun, addEnemy, CH1, memStorage } from './helpers.mjs';

const BIG = { hp: 999, maxHp: 999 };

test('Buzlu Yağ (V1.8-A): a natural physical pot ball type (no card needed); freezes the hit enemy for exactly one move', () => {
  const pot2 = new PotPhysics(new Rng(3));
  pot2.fillInitial(24, 0.08);
  let added = pot2.count;
  for (let i = 0; i < 8; i++) {
    added += pot2.refill(0.08, 0).add;
    pot2.settle(60);
  }
  const cold = [...pot2.balls.values()].filter((b) => b.oilType === 'cold');
  assert.ok(cold.length > 0 && cold.length < added, 'some balls are cold without any card');
  assert.equal(cold[0].circleRadius, OILS.cold.radius);
  assert.equal(OILS.cold.load, 1);

  const run = makeRun();
  const t = addEnemy(run, 'tomato', 0.6, 0.5, BIG);
  const ev = resolveVolley(run, CH1, buildShots(run, [{ id: 1, type: 'cold' }])).events;
  assert.ok(ev.some((e) => e.type === 'freeze' && e.id === t.id));
  assert.equal(t.hp, t.maxHp - 1);
  const rng = new Rng(1);
  let a = enemyAction(run, rng);
  assert.ok(a.some((e) => e.type === 'frozenSkip'));
  assert.equal(t.x, 0.6);
  assert.equal(t.moveOpp, 0, 'the skipped opportunity does not count');
  a = enemyAction(run, rng);
  assert.equal(+t.x.toFixed(2), 0.5, 'moves again the next phase');
});

test('cold_oil vs boss: at most one freeze per 3 boss actions (no permanent lock)', () => {
  const run = makeRun();
  const boss = addEnemy(run, 'giant_tomato', 0.85, 0.5, { hp: 999, maxHp: 999 });
  const rng = new Rng(2);
  let frozenTurns = 0;
  for (let turn = 0; turn < 12; turn++) {
    resolveVolley(run, CH1, buildShots(run, [{ id: 1, type: 'cold' }, { id: 2, type: 'cold' }]));
    const ev = enemyAction(run, rng);
    if (ev.some((e) => e.type === 'frozenSkip')) frozenTurns++;
    boss.x = 0.85;
  }
  assert.ok(frozenTurns >= 3 && frozenTurns <= 4, `frozen ${frozenTurns}/12`);
});

test('snapshot/restore is deterministic: two restores with the same taps give identical runs', () => {
  const save = defaultSave();
  const first = simulateRun({ chapterId: 'fries', seed: 9, snapshotAt: 9, pickPolicy: 'random' });
  const snap = first.log.checkpoints.find((x) => x.resume === 'swing' && x.run.wave >= 2);
  const play = () => {
    const c = new RunController({ snapshot: JSON.parse(JSON.stringify(snap)), autoAck: true });
    const picks = new Rng(5);
    c.start();
    let i = 0;
    while (!c.finished && i++ < 200000) {
      if (c.phase === PHASE.SWING_WAIT && c.ladle.swingStep === 47) c.tap();
      if (c.phase === PHASE.SKILL_CHOICE) {
        const ok = c.choiceInfo().offer.filter((x) => x.affordable);
        if (ok.length) c.chooseSkill(picks.pick(ok).id);
        else c.skipSkill();
        continue;
      }
      c.update(STEP_MS + 0.0001);
    }
    return JSON.stringify({ r: c.run.result, s: c.run.stats, a: c.run.skills, y: [c.run.yellowStars, c.run.redStars], crit: c.run.critRng, rec: c.run.recipe });
  };
  void save;
  assert.equal(play(), play());
});

test('Alpha 0.1 save with an old wave snapshot loads, migrates and can be played to the end', () => {
  // build a snapshot, then strip every Alpha 0.2 field to imitate an Alpha 0.1 save
  const first = simulateRun({ chapterId: 'menemen', seed: 12, snapshotAt: 6 });
  const snap = JSON.parse(JSON.stringify(first.log.checkpoints.find((x) => x.resume === 'swing')));
  for (const k of ['pierce', 'explode', 'knock', 'healDmg', 'shuffleUsedThisWave']) delete snap.run.counters[k];
  for (const k of ['crits', 'cappedEvents', 'heals', 'shuffles', 'bossStartTurn']) delete snap.run.stats[k];
  delete snap.run.critRng;
  delete snap.run.offerSeq;
  delete snap.run.lastOffer;
  delete snap.run.stats.procs; // Alpha 0.3 field
  for (const e of snap.run.enemies) {
    delete e.frozen;
    delete e.lastFrozenAction;
    delete e.move; // Alpha 0.3 field
  }
  const st = memStorage();
  const save = defaultSave();
  save.activeRun = snap;
  new SaveService(st).save(save);
  const loaded = new SaveService(st).load();
  assert.ok(loaded.activeRun);
  const c = new RunController({ snapshot: loaded.activeRun, autoAck: true });
  c.start();
  assert.equal(c.run.counters.pierce, 0);
  assert.ok(c.run.critRng > 0);
  assert.equal(c.run.enemies.every((e) => e.frozen === false), true);
  let i = 0;
  while (!c.finished && i++ < 200000) {
    if (c.phase === PHASE.SWING_WAIT && c.ladle.swingStep === 50) c.tap();
    if (c.phase === PHASE.SKILL_CHOICE) {
      c.skipSkill();
      continue;
    }
    c.update(STEP_MS + 0.0001);
  }
  assert.ok(c.finished);
  assert.deepEqual(migrateRunState(JSON.parse(JSON.stringify(c.run))).counters, c.run.counters, 'migration is idempotent');
});
