// V1.8-A — Çekirdek sistemler ve yıldız ekonomisi: kabul testleri (AC01–AC18).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as CONTENT from '../../src/data/content.js';
import { OILS, AMMO_TYPES, BONUS_TYPES, CHAPTERS } from '../../src/data/content.js';
import { V18 } from '../../src/data/v18/balance_v18.js';
import { AB18, AB18_ACTIVE, AB18_BY_ID, tierText } from '../../src/data/v18/abilities_v18.js';
import {
  initV18, openOffer, offerView, buyCard, skipOffer, collectCatch, ladleParams, attackMult, recomputeMaxHp, nextTier, getAllAvailable,
} from '../../src/systems/SkillsV18.js';
import { resolveVolley, buildShots } from '../../src/systems/CombatResolver.js';
import { enemyAction } from '../../src/systems/EnemyDirector.js';
import { RunController, PHASE } from '../../src/systems/RunController.js';
import { PotPhysics, STEP_MS } from '../../src/systems/PotPhysics.js';
import { permStats } from '../../src/systems/Progression.js';
import { defaultSave, SaveService } from '../../src/systems/SaveService.js';
import { retireLegacyRun } from '../../src/systems/V18Migration.js';
import { V17_IDS } from '../../src/data/v17_enemies.js';
import { q, fmt, add, qpos } from '../../src/core/fixed.js';
import { APP_VERSION } from '../../src/lang.js';
import { Rng } from '../../src/core/rng.js';
import { simulateRun } from '../sim/simlib.mjs';
import { makeRun, addEnemy, normal, big, memStorage, CH1 } from './helpers.mjs';

const ROOT = new URL('../../', import.meta.url).pathname;
const BOSS = { hp: 999, maxHp: 999 };
const bomb = (n) => Array.from({ length: n }, () => ({ oil: 'bomb', isBonus: false, source: 'pot' }));
const cold = (n) => Array.from({ length: n }, () => ({ oil: 'cold', isBonus: false, source: 'pot' }));
function ctl(seed = 5, chapterId = CH1.id, save = defaultSave()) {
  const c = new RunController({ chapterId, perm: permStats(save), seed, runId: `v18-${seed}`, autoAck: true });
  const ev = [];
  c.on((e) => ev.push(e));
  c.start();
  for (let i = 0; i < 50 && c.phase === PHASE.WAVE_PREP; i++) c.update(STEP_MS + 0.0001); // formation shown -> start pick
  return { c, ev };
}
const fakeCatch = (c, list) => {
  c.ladle.resolveCatch = () => ({ caught: list.map(([id, type]) => ({ id, type })), load: list.length });
  c.doCatch();
};
// put a run into a fresh card offer whose cards are exactly `ids`
function offerOf(run, ids) {
  openOffer(run, 'wave');
  run.offer.cards = ids.map((id) => {
    const tier = nextTier(run, id);
    return { id, tier, price: { ...V18.prices[tier] } };
  });
  return run.offer;
}
const buy = (run, id) => buyCard(run, offerOf(run, [id]).seq, id);

// ---------------------------------------------------------------------------------------------------- AC01
test('AC01 old ability system is gone: no module, no catalog export, no old ids/effects in the source', () => {
  assert.equal(existsSync(join(ROOT, 'src/systems/Abilities.js')), false);
  assert.equal(existsSync(join(ROOT, 'src/data/skills.js')), false);
  for (const k of ['ABILITIES', 'ABILITY_BY_ID', 'ABILITY_VALUES', 'EVOLUTIONS', 'SET_BONUSES', 'BRANCHES', 'BASE_ABILITIES']) assert.equal(CONTENT[k], undefined, k);
  const old = /\b(double_shot|pan_burst|critical_fry|spiked_apron|pot_shuffle|tomato_splash|explosive_oil|piercing_oil|chain_cooking|wide_ladle|heavy_oil|masters_ladle)\b/;
  const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
  const hits = walk(join(ROOT, 'src')).filter((f) => f.endsWith('.js') && old.test(readFileSync(f, 'utf8')));
  assert.deepEqual(hits, []);
  const run = makeRun();
  assert.equal(run.abilities, undefined, 'a new battle has no old ability map');
  // permanent equipment is still there
  assert.ok(run.perm.equip && 'eqCrit' in run.perm);
});

// ---------------------------------------------------------------------------------------------------- AC02
test('AC02 ammo types: Normal 1, Büyük 3, Patlayıcı 2.5 (+50 % AoE, no chain), Buzlu 1 + freeze; names TR/EN', () => {
  assert.deepEqual(AMMO_TYPES, ['normal', 'big', 'bomb', 'cold']);
  assert.deepEqual([V18.ammo.normal.damage, V18.ammo.big.damage, V18.ammo.bomb.damage, V18.ammo.bomb.aoeRatio, V18.ammo.cold.damage], [1, 3, 2.5, 0.5, 1]);
  for (const t of [...AMMO_TYPES, ...BONUS_TYPES]) assert.ok(OILS[t]?.name, t);
  for (const [shots, dmg] of [[normal(1), 1], [big(1), 3], [bomb(1), 2.5], [cold(1), 1]]) {
    const run = makeRun();
    const b = addEnemy(run, 'giant_tomato', 0.85, 0.5, { ...BOSS });
    resolveVolley(run, CH1, shots);
    assert.equal(q(999 - b.hp), dmg, shots[0].oil);
  }
  // bomb: main 2.5 to the target, 1.25 to a nearby enemy, one explosion per real shot
  const run = makeRun();
  const t = addEnemy(run, 'giant_tomato', 0.6, 0.5, { ...BOSS });
  const n = addEnemy(run, 'tomato', 0.62, 0.45, { hp: 50, maxHp: 50 });
  const far = addEnemy(run, 'tomato', 0.95, 0.95, { hp: 50, maxHp: 50 });
  const { events } = resolveVolley(run, CH1, bomb(1));
  const tookMain = q(999 - t.hp) === 2.5 ? t : n;
  const side = tookMain === t ? n : t;
  assert.equal(q(side.maxHp - side.hp), 1.25);
  assert.equal(far.hp, 50, 'far enemy untouched');
  assert.equal(events.filter((e) => e.type === 'explosion' && e.source === 'bomb').length, 1);
});

// ---------------------------------------------------------------------------------------------------- AC03
test('AC03 Buzlu Yağ freezes one enemy action; bosses resist repeated freezes', () => {
  const run = makeRun();
  const t = addEnemy(run, 'tomato', 0.6, 0.5, { ...BOSS });
  const ev = resolveVolley(run, CH1, cold(1)).events;
  assert.ok(ev.some((e) => e.type === 'freeze' && e.id === t.id));
  const rng = new Rng(1);
  assert.ok(enemyAction(run, rng).some((e) => e.type === 'frozenSkip'));
  assert.equal(t.x, 0.6);
  enemyAction(run, rng);
  assert.ok(t.x < 0.6, 'moves again the next action');
  const r2 = makeRun();
  const boss = addEnemy(r2, 'giant_tomato', 0.85, 0.5, { ...BOSS });
  let frozen = 0;
  for (let i = 0; i < 12; i++) {
    resolveVolley(r2, CH1, cold(2));
    if (enemyAction(r2, rng).some((e) => e.type === 'frozenSkip')) frozen++;
    boss.x = 0.85;
  }
  assert.ok(frozen >= 3 && frozen <= 4, `boss frozen ${frozen}/12`);
});

// ---------------------------------------------------------------------------------------------------- AC04
test('AC04 damage precision: 0.10 / 0.30 / 2.50 exact, small hit never 0, clean display, no low cap blocking 10x', () => {
  assert.equal(add(0.1, 0.2), 0.3);
  assert.equal(q(0.1 * 3), 0.3);
  assert.equal(qpos(0.001), 0.01);
  assert.equal(qpos(0), 0);
  assert.deepEqual([fmt(1), fmt(0.1), fmt(0.3), fmt(2.5), fmt(12.25), fmt(1.15)], ['1', '0.1', '0.3', '2.5', '12.25', '1.15']);
  assert.ok(V18.precision.decimals >= 2);
  assert.ok(V18.limits.shotDamageMax >= 9999, 'future 10x execute is not blocked by a small cap');
  // Attack Damage L1 on a normal oil: 1.15 exactly (not rounded to 1)
  const run = makeRun();
  run.skills.attack_damage = { lv: 1, sp: false };
  const b = addEnemy(run, 'giant_tomato', 0.85, 0.5, { ...BOSS });
  resolveVolley(run, CH1, normal(2));
  assert.equal(q(999 - b.hp), 2.3);
});

// ---------------------------------------------------------------------------------------------------- AC05
test('AC05 bonus objects are real pot bodies (load 1), counted only on a real catch, never fired, never twice', () => {
  const pot = new PotPhysics(new Rng(4));
  pot._makeBall('yellow_star', 200, 300);
  pot._makeBall('red_star', 240, 300);
  pot._makeBall('health_pickup', 280, 300);
  const types = [...pot.balls.values()].map((b) => b.oilType);
  assert.deepEqual(types.sort(), ['health_pickup', 'red_star', 'yellow_star']);
  for (const t of BONUS_TYPES) assert.equal(OILS[t].load, 1);
  const { c, ev } = ctl(5);
  c.skipSkill();
  const y0 = c.run.yellowStars;
  fakeCatch(c, [[501, 'yellow_star'], [502, 'red_star'], [503, 'normal'], [504, 'bell']]);
  assert.deepEqual([c.run.yellowStars - y0, c.run.redStars], [1, 1]);
  assert.deepEqual(c.run.pendingAmmo.map((a) => a.oil), ['normal'], 'stars / bell never enter the ammo queue');
  const cat = ev.filter((e) => e.kind === 'catch').at(-1);
  assert.deepEqual([cat.stars.yellow, cat.stars.red], [1, 1]);
  // the same ball id can never pay twice (replayed catch / restore)
  const got = collectCatch(c.run, [{ id: 501, type: 'yellow_star' }, { id: 502, type: 'red_star' }]);
  assert.deepEqual([got.yellow, got.red, c.run.yellowStars - y0, c.run.redStars], [0, 0, 1, 1]);
  // Golden Bell still works
  assert.equal(c.run.stats.bellsCaught, 1);
});

// ---------------------------------------------------------------------------------------------------- AC06
test('AC06 health pickup heals 10 % of max HP (precise), capped at max HP; never fired', () => {
  const run = makeRun();
  run.chef.maxHp = 7;
  run.chef.hp = 3;
  const got = collectCatch(run, [{ id: 1, type: 'health_pickup' }]);
  assert.deepEqual([got.heal, run.chef.hp, got.ammo.length], [0.7, 3.7, 0]);
  run.chef.hp = 6.9;
  collectCatch(run, [{ id: 2, type: 'health_pickup' }]);
  assert.equal(run.chef.hp, 7, 'never above max HP');
  assert.equal(run.stats.healPickups, 2);
});

// ---------------------------------------------------------------------------------------------------- AC07
test('AC07 pot distribution: configured weights, 24 at start with ≥1 yellow star, seeded, capped, chapter big rate respected', () => {
  assert.deepEqual(V18.pot.weights, { normal: 76, big: 8, bomb: 3, cold: 3, yellow_star: 7, red_star: 1, health_pickup: 2 });
  const counts = {};
  for (let s = 1; s <= 30; s++) {
    const pot = new PotPhysics(new Rng(s));
    pot.fillInitial(24, 0.08);
    const c = pot.countByType();
    assert.equal(pot.count, 24);
    assert.ok(c.yellow_star >= 1, `seed ${s}: a yellow star at start`);
    assert.ok(c.yellow_star <= V18.pot.caps.yellow_star && c.red_star <= V18.pot.caps.red_star && c.health_pickup <= V18.pot.caps.health_pickup, `caps seed ${s}`);
    for (const [k, v] of Object.entries(c)) counts[k] = (counts[k] || 0) + v;
  }
  assert.ok(counts.normal > counts.big && counts.big > 0 && counts.bomb > 0 && counts.cold > 0);
  // seeded: same seed -> same pot
  const a = new PotPhysics(new Rng(9));
  const b = new PotPhysics(new Rng(9));
  a.fillInitial(24, 0.08);
  b.fillInitial(24, 0.08);
  assert.deepEqual(a.countByType(), b.countByType());
  // the chapter big rate replaces the big weight
  const w = PotPhysics.weightsFor(0.2);
  assert.equal(w.big, 20);
});

// ---------------------------------------------------------------------------------------------------- AC08
test('AC08 stars are battle-only: start at 0, kept between waves, gone with the battle, not in the persistent save', () => {
  const { c } = ctl(7);
  assert.deepEqual([c.run.yellowStars, c.run.redStars], [0, 0]);
  c.skipSkill();
  fakeCatch(c, [[701, 'yellow_star'], [702, 'yellow_star']]);
  const snap = c.snapshot('swing');
  c.run.wave++;
  assert.equal(c.run.yellowStars, 2, 'kept across waves');
  assert.equal(snap.run.yellowStars, 2);
  const s = defaultSave();
  assert.equal(JSON.stringify(s).includes('yellowStars'), false, 'no persistent star currency');
  const next = ctl(8).c;
  assert.equal(next.run.yellowStars, 0, 'a new battle starts from 0');
});

// ---------------------------------------------------------------------------------------------------- AC09
test('AC09 prices: L1 free, L2 1 yellow, L3 3 yellow, Special 1 red after L3; order enforced', () => {
  assert.deepEqual([V18.prices[1], V18.prices[2], V18.prices[3], V18.prices.special], [{ yellow: 0, red: 0 }, { yellow: 1, red: 0 }, { yellow: 3, red: 0 }, { yellow: 0, red: 1 }]);
  const run = makeRun();
  assert.ok(buy(run, 'attack_damage').ok);
  assert.equal(buy(run, 'attack_damage').reason, 'funds', 'L2 needs 1 yellow');
  run.yellowStars = 1;
  assert.ok(buy(run, 'attack_damage').ok);
  run.yellowStars = 2;
  assert.equal(buy(run, 'attack_damage').reason, 'funds', 'L3 needs 3 yellow');
  run.yellowStars = 3;
  assert.ok(buy(run, 'attack_damage').ok);
  assert.equal(run.yellowStars, 0);
  assert.equal(nextTier(run, 'attack_damage'), 'special');
  assert.equal(buy(run, 'attack_damage').reason, 'funds', 'Special needs 1 red');
  run.redStars = 1;
  assert.ok(buy(run, 'attack_damage').ok);
  assert.deepEqual([run.redStars, nextTier(run, 'attack_damage')], [0, null]);
  // a Special card before L3 is refused
  const r2 = makeRun();
  r2.redStars = 5;
  openOffer(r2, 'wave');
  r2.offer.cards = [{ id: 'claw_size', tier: 'special', price: { yellow: 0, red: 1 } }];
  assert.equal(buyCard(r2, r2.offer.seq, 'claw_size').reason, 'tier');
  assert.equal(r2.redStars, 5);
});

// ---------------------------------------------------------------------------------------------------- AC10
test('AC10 atomic purchase: double tap / stale offer / not offered / reopened offer never buys twice or spends twice', () => {
  const run = makeRun();
  run.yellowStars = 5;
  run.skills.claw_size = { lv: 1, sp: false };
  const o = offerOf(run, ['claw_size', 'attack_damage']);
  assert.equal(buyCard(run, o.seq, 'health_boost').reason, 'not_offered');
  assert.equal(buyCard(run, o.seq - 1, 'claw_size').reason, 'stale');
  assert.ok(buyCard(run, o.seq, 'claw_size').ok);
  assert.equal(buyCard(run, o.seq, 'claw_size').reason, 'no_offer', 'double tap');
  assert.equal(buyCard(run, o.seq, 'attack_damage').reason, 'no_offer', 'second card of the same offer');
  assert.deepEqual([run.yellowStars, run.skills.claw_size.lv, run.purchases.length], [4, 2, 1]);
  // reopened (restored) closed offer stays closed
  const copy = JSON.parse(JSON.stringify(run));
  assert.equal(buyCard(copy, o.seq, 'attack_damage').ok, false);
  assert.equal(skipOffer(copy, o.seq), false);
});

// ---------------------------------------------------------------------------------------------------- AC11
test('AC11 Attack Damage: 15/25/50 % (not cumulative); Special splashes 25 % of the hit nearby', () => {
  for (const [lv, dmg] of [[1, 1.15], [2, 1.25], [3, 1.5]]) {
    const run = makeRun();
    run.skills.attack_damage = { lv, sp: false };
    const b = addEnemy(run, 'giant_tomato', 0.85, 0.5, { ...BOSS });
    resolveVolley(run, CH1, normal(1));
    assert.equal(q(999 - b.hp), dmg, `L${lv}`);
  }
  const run = makeRun();
  run.skills.attack_damage = { lv: 3, sp: true };
  const t = addEnemy(run, 'giant_tomato', 0.6, 0.5, { ...BOSS });
  const n = addEnemy(run, 'tomato', 0.62, 0.45, { hp: 50, maxHp: 50 });
  const { events } = resolveVolley(run, CH1, normal(1));
  assert.ok(events.some((e) => e.type === 'splash' && e.source === 'attack_damage'));
  const main = q(999 - t.hp) === 1.5 ? t : n;
  const side = main === t ? n : t;
  assert.equal(q(side.maxHp - side.hp), 0.38, '25 % of 1.5 = 0.375 -> 0.38');
});

// ---------------------------------------------------------------------------------------------------- AC12
test('AC12 Claw Size: real ladle radius +7/10/15 %; Special turns 15 % of caught normals into bomb/cold (seeded)', () => {
  const run = makeRun();
  const r0 = ladleParams(run).radius;
  for (const [lv, pct] of [[1, 0.07], [2, 0.1], [3, 0.15]]) {
    run.skills.claw_size = { lv, sp: false };
    assert.ok(Math.abs(ladleParams(run).radius / r0 - (1 + pct)) < 0.002, `L${lv}`);
  }
  // the controller reconfigures the real collider after the purchase
  const { c } = ctl(11);
  const before = c.ladle.radius ?? c.ladle.params?.radius;
  const info = c.choiceInfo();
  c.run.offer.cards = [{ id: 'claw_size', tier: 1, price: { yellow: 0, red: 0 } }];
  assert.ok(c.chooseSkill('claw_size', info.offerSeq));
  const after = c.ladle.radius ?? c.ladle.params?.radius;
  assert.ok(before > 0 && after > before, 'collider grew');
  run.skills.claw_size = { lv: 3, sp: true };
  const caught = Array.from({ length: 400 }, (_, i) => ({ id: 1000 + i, type: 'normal' }));
  const got = collectCatch(run, caught);
  const share = got.converted.length / 400;
  assert.ok(share > 0.09 && share < 0.21, `converted ${share}`);
  assert.ok(got.converted.every((x) => x.to === 'bomb' || x.to === 'cold'));
  assert.ok(got.converted.some((x) => x.to === 'bomb') && got.converted.some((x) => x.to === 'cold'));
});

// ---------------------------------------------------------------------------------------------------- AC13
test('AC13 Health Boost: max HP +20/50/100 %, only the added HP is filled; Special x2 damage below 50 % HP', () => {
  const run = makeRun();
  run.baseMaxHp = 10;
  run.chef.maxHp = 10;
  run.chef.hp = 6;
  run.yellowStars = 10;
  run.redStars = 1;
  assert.ok(buy(run, 'health_boost').ok);
  assert.deepEqual([run.chef.maxHp, run.chef.hp], [12, 8], 'L1: +2 max, +2 current (no full heal)');
  assert.ok(buy(run, 'health_boost').ok);
  assert.deepEqual([run.chef.maxHp, run.chef.hp], [15, 11], 'L2 replaces L1 (+50 %), adds only the delta 3');
  assert.ok(buy(run, 'health_boost').ok);
  assert.deepEqual([run.chef.maxHp, run.chef.hp], [20, 16]);
  assert.equal(recomputeMaxHp(run), 0, 'idempotent: no extra HP on a recompute / reload');
  assert.ok(buy(run, 'health_boost').ok);
  run.chef.hp = 9.99;
  assert.equal(attackMult(run), 2);
  run.chef.hp = 10;
  assert.equal(attackMult(run), 1);
});

// ---------------------------------------------------------------------------------------------------- AC14
test('AC14 Power Duo: dmg 10/15/25 % + HP 15/30/50 %; Special copies caught big/bomb/cold once (copies never copy, no star/heal copy)', () => {
  for (const [lv, dmg, hp] of [[1, 1.1, 0.15], [2, 1.15, 0.3], [3, 1.25, 0.5]]) {
    const run = makeRun();
    run.skills.power_duo = { lv, sp: false };
    const b = addEnemy(run, 'giant_tomato', 0.85, 0.5, { ...BOSS });
    resolveVolley(run, CH1, normal(1));
    assert.equal(q(999 - b.hp), dmg, `dmg L${lv}`);
    run.baseMaxHp = 10;
    run.chef.maxHp = 10;
    recomputeMaxHp(run);
    assert.equal(run.chef.maxHp, q(10 * (1 + hp)), `hp L${lv}`);
  }
  const run = makeRun();
  run.skills.power_duo = { lv: 3, sp: true };
  const got = collectCatch(run, ['big', 'bomb', 'cold', 'normal', 'yellow_star', 'health_pickup'].map((type, i) => ({ id: 50 + i, type })));
  assert.deepEqual(got.ammo.map((a) => a.oil + (a.copy ? '*' : '')), ['big', 'big*', 'bomb', 'bomb*', 'cold', 'cold*', 'normal']);
  assert.equal(got.yellow, 1);
  // copies fired as shots never create more copies
  const shots = buildShots(run, [], got.ammo);
  assert.equal(shots.filter((s) => s.copy).length, 3);
});

// ---------------------------------------------------------------------------------------------------- AC15
test('AC15 offers: ≤3 distinct pilots, free card when possible, maxed never offered, other 12 never offered; reroll free once and never spends; Get All infra off', () => {
  assert.equal(AB18.length, 16);
  assert.deepEqual([...AB18_ACTIVE].sort(), ['attack_damage', 'claw_size', 'health_boost', 'power_duo']);
  for (const a of AB18) assert.ok(a.tr && a.en, a.id);
  for (const id of AB18_ACTIVE) for (const t of [1, 2, 3, 'special']) assert.ok(tierText(id, t), `${id} ${t}`);
  const run = makeRun();
  for (let i = 0; i < 40; i++) {
    const o = openOffer(run, 'wave');
    if (!o) break; // all 4 pilots are fully upgraded (16 purchases)
    const ids = o.cards.map((c) => c.id);
    assert.ok(ids.length <= 3 && new Set(ids).size === ids.length);
    assert.ok(ids.every((id) => AB18_BY_ID[id].active));
    if (AB18_ACTIVE.some((id) => nextTier(run, id) === 1)) assert.ok(o.cards.some((c) => c.tier === 1), 'a free option');
    run.yellowStars = 9;
    run.redStars = 9;
    buyCard(run, o.seq, ids[0]);
  }
  assert.ok(AB18_ACTIVE.every((id) => nextTier(run, id) === null), 'everything maxed after enough picks');
  assert.equal(openOffer(run, 'wave'), null, 'maxed abilities are never offered');
  assert.equal(getAllAvailable(makeRun()), false);
  // reroll in the real controller
  const { c } = ctl(12);
  assert.equal(c.phase, PHASE.SKILL_CHOICE);
  assert.equal(c.choiceInfo().choiceKind, 'start');
  c.run.yellowStars = 2;
  assert.ok(c.rerollSkills());
  assert.equal(c.run.yellowStars, 2);
  assert.equal(c.rerollSkills(), false);
  const v = offerView(c.run);
  assert.ok(v.cards.length >= 1);
});

// ---------------------------------------------------------------------------------------------------- AC16
test('AC16 timing: free pick at battle start after the first formation; between skill waves with a next-wave preview; battle frozen while open', () => {
  const { c, ev } = ctl(13);
  assert.equal(c.phase, PHASE.SKILL_CHOICE);
  assert.ok(ev.findIndex((e) => e.kind === 'wavePrep') < ev.findIndex((e) => e.kind === 'skillChoice'), 'formation first');
  const xs = c.run.enemies.map((e) => e.x);
  const pot = JSON.stringify(c.pot.serialize());
  for (let i = 0; i < 120; i++) c.update(STEP_MS + 0.0001);
  assert.equal(c.phase, PHASE.SKILL_CHOICE);
  assert.deepEqual(c.run.enemies.map((e) => e.x), xs, 'enemies frozen');
  assert.equal(JSON.stringify(c.pot.serialize()), pot, 'pot physics frozen');
  c.skipSkill();
  let wave = null;
  for (let i = 0; i < 200000 && !c.finished; i++) {
    if (c.phase === PHASE.SWING_WAIT && c.ladle.swingStep === 52) c.tap();
    if (c.phase === PHASE.SKILL_CHOICE) {
      wave = c.choiceInfo();
      break;
    }
    c.update(STEP_MS + 0.0001);
  }
  if (wave) {
    assert.equal(wave.choiceKind, 'wave');
    assert.ok(wave.preview && wave.preview.types, 'next-wave preview');
  }
});

// ---------------------------------------------------------------------------------------------------- AC17
test('AC17 save/load: stars, skills, pot bonus objects, offer id, rerolls, RNG and pending ammo restore exactly; no duplicate reward', () => {
  const { c } = ctl(14);
  c.skipSkill();
  fakeCatch(c, [[901, 'yellow_star'], [902, 'red_star'], [903, 'big']]);
  c.run.skills.claw_size = { lv: 2, sp: false };
  c.run.rerollUsed = true;
  c.run.afterChoice = 'nextWave';
  c.enterSkillChoice('wave');
  const offerId = c.run.offer.seq;
  const cards = JSON.stringify(c.run.offer.cards);
  const snap = c.snapshot('choice');
  const st = memStorage();
  const s = defaultSave();
  s.activeRun = snap;
  new SaveService(st).save(s);
  const loaded = new SaveService(st).load().activeRun;
  const c2 = new RunController({ snapshot: loaded, autoAck: true });
  c2.start();
  assert.equal(c2.phase, PHASE.SKILL_CHOICE);
  assert.deepEqual([c2.run.yellowStars, c2.run.redStars, c2.run.offer.seq, JSON.stringify(c2.run.offer.cards)], [1, 1, offerId, cards]);
  assert.deepEqual([c2.run.skills.claw_size.lv, c2.run.rerollUsed, c2.run.skillRng, c2.run.critRng], [2, true, snap.run.skillRng, snap.run.critRng]);
  assert.deepEqual(c2.run.pendingAmmo.map((a) => a.oil), c.run.pendingAmmo.map((a) => a.oil));
  assert.deepEqual(c2.pot.countByType(), c.pot.countByType(), 'pot bonus objects restored');
  // the already-collected star ids cannot pay again after reload
  const again = collectCatch(c2.run, [{ id: 901, type: 'yellow_star' }]);
  assert.equal(again.yellow, 0);
  // buy after reload, reload the 'continue' checkpoint: no refund, no second purchase
  const card = c2.choiceInfo().offer.find((x) => x.affordable);
  if (card) {
    const y = c2.run.yellowStars;
    assert.ok(c2.chooseSkill(card.id, offerId));
    const cont = c2.snapshot('continue');
    const c3 = new RunController({ snapshot: JSON.parse(JSON.stringify(cont)), autoAck: true });
    c3.start();
    assert.equal(c3.run.yellowStars, y - card.price.yellow);
    assert.equal(c3.run.purchases.length, c2.run.purchases.length);
    assert.equal(c3.chooseSkill(card.id, offerId), false);
  }
});

// ---------------------------------------------------------------------------------------------------- AC18
test('AC18 V1.7 save: persistent progress kept; a V1.7 half battle is closed once (energy back once, no reward); version marker', () => {
  const s = defaultSave();
  s.tips = 1234;
  s.gems = 56;
  s.equipLevels = { weapon: 7, ladle: 3, apron: 0, pan: 1 };
  s.mainUpgrades.damage = 12;
  s.energy.value = 10;
  s.activeRun = { schema: 1, chapterId: CHAPTERS[0].id, run: { runId: 'old17', abilities: { double_shot: 2 }, wave: 3 }, runId: 'old17' };
  const st = memStorage();
  new SaveService(st).save(s);
  const l = new SaveService(st).load();
  assert.deepEqual([l.tips, l.gems, l.equipLevels.weapon, l.mainUpgrades.damage], [1234, 56, 7, 12]);
  const info = retireLegacyRun(l, (id) => CHAPTERS.find((c) => c.id === id) || { energyCost: 5 });
  assert.ok(info);
  assert.equal(l.activeRun, null);
  const e1 = l.energy.value;
  assert.equal(e1 - 10, info.refund);
  l.activeRun = { schema: 1, chapterId: CHAPTERS[0].id, runId: 'old17', run: {} };
  retireLegacyRun(l, () => ({ energyCost: 5 }));
  assert.equal(l.energy.value, e1, 'refund only once per runId');
  assert.equal(l.tips, 1234, 'no battle reward paid');
  // a V1.8 battle is never retired
  l.activeRun = { v18: 1, run: {} };
  assert.equal(retireLegacyRun(l, () => ({})), null);
  assert.ok(l.activeRun);
  assert.match(APP_VERSION, /1\.8\.0-A/);
});

// ---------------------------------------------------------------------------------------------------- extra: V1.7 enemies + full battles
test('V1.7 enemies and full battles still work with the V1.8-A systems (L44 / L84, real physics, finish once)', () => {
  assert.ok(V17_IDS.length >= 5);
  for (const [id, seed] of [['L44', 3], ['L84', 4], ['L1', 5]]) {
    const save = defaultSave();
    save.mainUpgrades = { damage: 60, health: 60, armor: 30, milestonesClaimed: [] };
    const r = simulateRun({ chapterId: id, seed, save, policy: 'good', pickPolicy: 'first' });
    assert.deepEqual(r.log.errors, [], id);
    assert.equal(r.log.results, 1, id);
    assert.ok(r.run.stats.yellowEarned >= 1, `${id}: stars were caught`);
    assert.equal(r.run.pendingAmmo.length, 0);
  }
});
