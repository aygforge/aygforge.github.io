// Alpha 0.3 — yakalama hissi (taban sırtları, döküm kümeleri, zamanlama değeri), tür bazlı denge, yıldız kuralı,
// ikincil zincir korumaları. V1.8-A: eski yetenek proc / pot_shuffle / pan_burst testleri eski yetenek sistemiyle
// birlikte kaldırıldı (pot_shuffle kartı artık yok); V1.8 kartları tests/unit/v18a.test.mjs içinde.
import test from 'node:test';
import assert from 'node:assert/strict';
import { POT, LADLE } from '../../src/data/content.js';
import { PotPhysics, POT_GEOM, floorY } from '../../src/systems/PotPhysics.js';
import { LadleController } from '../../src/systems/LadleController.js';
import { resolveVolley } from '../../src/systems/CombatResolver.js';
import { spawnWave, stepsFor } from '../../src/systems/EnemyDirector.js';
import { starsFor, STAR2_MAX_HP_LOSS } from '../../src/systems/RecipeTracker.js';
import { RunController, PHASE } from '../../src/systems/RunController.js';
import { permStats } from '../../src/systems/Progression.js';
import { defaultSave } from '../../src/systems/SaveService.js';
import { STEP_MS } from '../../src/systems/PotPhysics.js';
import { Rng } from '../../src/core/rng.js';
import { simulateRun } from '../sim/simlib.mjs';
import { makeRun, addEnemy, normal, big, CH1, CH2 } from './helpers.mjs';

const PARAMS = { radius: LADLE.radius, rimLift: LADLE.rimBase, capacity: LADLE.capacity, period: LADLE.swingPeriod };

test('pot floor has low ridges that split a centre pool from two side pools', () => {
  const c = POT_GEOM.W / 2;
  for (const r of POT_GEOM.ridges) {
    assert.ok(floorY(c + r.x) < floorY(c) - 15, 'ridge is higher than the centre pool');
    assert.ok(floorY(c + r.x) < floorY(c + r.x + Math.sign(r.x) * 30) - 5, 'ridge is higher than the side pool');
  }
  assert.deepEqual([POT.startCount, POT.minTarget, POT.maxCount, POT.minAdd], [24, 20, 30, 5]);
  assert.equal(LADLE.radius, 42);
  assert.equal(LADLE.swingPeriod, 1.7);
});

test('refill pours new oil as a seeded clump: deterministic, different spots between refills, ids preserved', () => {
  const make = () => {
    const pot = new PotPhysics(new Rng(42));
    pot.fillInitial(POT.startCount, 0.05);
    const pours = [];
    for (let i = 0; i < 6; i++) {
      for (const b of [...pot.balls.values()].slice(0, 5)) pot.removeBall(b);
      pot.refill(0.05, 0);
      pours.push(Math.round(pot.pourX));
      pot.settle(45);
    }
    return { pours, ids: [...pot.balls.keys()].join(','), xs: [...pot.balls.values()].map((b) => b.position.x.toFixed(2)).join(',') };
  };
  const a = make();
  const b = make();
  assert.deepEqual(a, b, 'same seed, same pot');
  assert.ok(new Set(a.pours.map((x) => Math.round(x / 40))).size >= 3, `pour spots vary: ${a.pours}`);
});

function catchAt(snap, tapStep, params = PARAMS) {
  const pot = new PotPhysics(new Rng(1));
  pot.restore(snap);
  const l = new LadleController(pot);
  l.configure(params);
  l.startSwing();
  for (let i = 0; i < tapStep; i++) l.step();
  l.drop();
  while (l.step() !== 'CAUGHT');
  return l.resolveCatch().load;
}

test('timing is worth something: an exact drop over the centre pool beats a 133 ms sloppy drop on average', () => {
  let exact = 0;
  let sloppy = 0;
  let n = 0;
  for (let s = 1; s <= 4; s++) {
    const pot = new PotPhysics(new Rng(100 + s));
    pot.fillInitial(POT.startCount, 0.05);
    pot.settle(60);
    const snap = pot.serialize();
    const T = Math.round((LADLE.swingPeriod * 1000) / STEP_MS);
    const centre = Math.round(T / 2); // the swing passes the centre every half period
    exact += catchAt(snap, centre);
    for (const off of [-8, 8]) {
      sloppy += catchAt(snap, centre + off) / 2;
    }
    n++;
  }
  assert.ok(exact / n >= sloppy / n + 0.8, `exact ${exact / n} vs sloppy ${sloppy / n}`);
  assert.ok(exact / n >= 5, 'a perfect drop still feels strong');
});

test('star rule: 1★ boss only; 2★ full recipe and HP loss ≤ 3; 3★ HP loss ≤ 1', () => {
  const run = makeRun();
  run.recipe = { tomato: 3, pepper: 2, egg: 1 };
  run.stats.hpLost = STAR2_MAX_HP_LOSS + 1;
  assert.equal(starsFor(run, CH1, true), 1, 'a narrow victory is 1★ even with the full recipe');
  run.stats.hpLost = STAR2_MAX_HP_LOSS;
  assert.equal(starsFor(run, CH1, true), 2);
  run.stats.hpLost = 1;
  assert.equal(starsFor(run, CH1, true), 3);
  run.recipe = { tomato: 2, pepper: 2, egg: 1 };
  assert.equal(starsFor(run, CH1, true), 1);
  assert.equal(starsFor(run, CH1, false), 0);
});

test('Patates balance: per-type HP and quick salt (moves like a pepper), Menemen unchanged', () => {
  const run = makeRun(CH2);
  run.wave = 6;
  const sp = spawnWave(run, CH2, new Rng(3));
  for (const e of sp) assert.equal(e.hp, CH2.balance.hp[e.type]);
  const salt = sp.find((e) => e.type === 'salt');
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((o) => stepsFor(salt, o)), [1, 1, 2, 1, 1, 2]);
  const r1 = makeRun(CH1);
  const m = spawnWave(r1, CH1, new Rng(3));
  for (const e of m) assert.equal(e.move, { tomato: 'one', pepper: 'pepper', egg: 'one' }[e.type]);
});

test('chain safety regression (V1.8-A): every pilot maxed + Special, bombs on a crowd: terminates, respects the cap, kills/recipe once', () => {
  const run = makeRun();
  for (const id of ['attack_damage', 'claw_size', 'health_boost', 'power_duo']) run.skills[id] = { lv: 3, sp: true };
  for (let i = 0; i < 8; i++) addEnemy(run, i % 2 ? 'tomato' : 'tomato_minion', 0.4 + (i % 4) * 0.05, 0.15 + i * 0.1, { hp: 2 + (i % 3) });
  addEnemy(run, 'giant_tomato', 0.9, 0.5, { hp: 999, maxHp: 999 });
  const bombs = Array.from({ length: 4 }, () => ({ oil: 'bomb', isBonus: false, source: 'pot' }));
  const { events } = resolveVolley(run, CH1, [...normal(12), ...big(3), ...bombs]);
  const kills = events.filter((e) => e.type === 'kill').map((e) => e.id);
  assert.equal(new Set(kills).size, kills.length);
  assert.ok(run.turnSecondary <= 60);
  assert.ok(run.enemies.every((e) => e.hp >= 0 && e.shield >= 0));
  assert.equal(run.recipe.tomato, kills.filter((id) => run.enemies.find((e) => e.id === id).type !== 'giant_tomato').length);
});

test('reader bots: same seed and decisions -> identical runs (incl. shuffle, crits, cold oil)', () => {
  const a = simulateRun({ chapterId: 'fries', seed: 77, policy: 'good', pickPolicy: 'control' });
  const b = simulateRun({ chapterId: 'fries', seed: 77, policy: 'good', pickPolicy: 'control' });
  assert.equal(JSON.stringify(a.run.stats), JSON.stringify(b.run.stats));
  assert.equal(a.run.critRng, b.run.critRng);
});

