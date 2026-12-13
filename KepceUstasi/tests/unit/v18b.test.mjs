// V1.8-B — Bütün yetenek sistemi ve mermi sinerjileri: hedefli kabul testleri (AC01–AC28; AC29 = smoke + build).
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { FIELD, ENEMIES } from '../../src/data/content.js';
import { V18 } from '../../src/data/v18/balance_v18.js';
import { AB18, AB18_ACTIVE, AB18_BY_ID, AB18_TIERS, tierText } from '../../src/data/v18/abilities_v18.js';
import { INTERACTIONS, SOURCE, allowance } from '../../src/data/v18/interactions_v18.js';
import { attackMult, critChance, critMult, starPowerPct, openOffer, buyCard, nextTier, initV18 } from '../../src/systems/SkillsV18.js';
import { resolveVolley, buildShots, pickBounceTarget, isBigEnemy } from '../../src/systems/CombatResolver.js';
import { enemyAction, resolveContacts, makeEnemy, living } from '../../src/systems/EnemyDirector.js';
import { RunController, PHASE, newRunState, migrateRunState } from '../../src/systems/RunController.js';
import { stageByLevel } from '../../src/data/stages.js';
import { permStats } from '../../src/systems/Progression.js';
import { defaultSave } from '../../src/systems/SaveService.js';
import { STEP_MS } from '../../src/systems/PotPhysics.js';
import { Rng } from '../../src/core/rng.js';
import { makeRun, addEnemy, normal, big, CH1 } from './helpers.mjs';
import { simulateRun } from '../sim/simlib.mjs';

const shots = (oil, n) => Array.from({ length: n }, () => ({ oil, isBonus: false, source: 'pot' }));
const of = (res, type) => res.events.filter((e) => e.type === type);
const near = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;
function setup(skills = {}, { hp = 50 } = {}) {
  const run = makeRun();
  run.enemies = [];
  run.chef.hp = run.chef.maxHp = 20;
  run.baseMaxHp = 20;
  for (const [id, v] of Object.entries(skills)) run.skills[id] = typeof v === 'object' ? v : { lv: v, sp: false };
  run.__hp = hp;
  return run;
}
const foe = (run, type = 'tomato', x = 0.5, y = 0.5, hp = run.__hp ?? 50, over = {}) => addEnemy(run, type, x, y, { hp, maxHp: hp, shield: 0, maxShield: 0, ...over });
const full = { lv: 3, sp: true };
// V1.7 helpers: a stage run with a real enemy factory
function stageRun(level, skills = {}) {
  const ch = stageByLevel(level);
  const run = newRunState({ chapter: ch, perm: permStats(defaultSave()), seed: 3, runId: `v18b-${level}` });
  run.chef.hp = run.chef.maxHp = 20;
  run.chef.shield = 0;
  run.chef.saltCharges = 0;
  run.rules = null;
  for (const [id, v] of Object.entries(skills)) run.skills[id] = typeof v === 'object' ? v : { lv: v, sp: false };
  return { run, ch };
}
const spawn = (run, type, x, y = 0.5, hp = 50) => {
  const e = makeEnemy(run, type, x, y);
  e.hp = e.maxHp = hp;
  e.shield = e.maxShield = 0;
  e.shell = 0;
  return e;
};

// ---------------------------------------------------------------------------------------------------- AC01 / AC02
test('AC01/AC02 all 16 abilities active; every tier (48 levels + 16 specials) has data, text and runs in a battle', () => {
  assert.equal(AB18.length, 16);
  assert.equal(AB18_ACTIVE.length, 16);
  for (const id of AB18_ACTIVE) {
    for (const t of AB18_TIERS) {
      assert.ok(tierText(id, t).length > 10, `${id} ${t}`);
      const run = setup({ [id]: t === 'special' ? full : { lv: t, sp: false } });
      run.yellowStars = 2;
      foe(run, 'tomato', 0.4, 0.4);
      foe(run, 'tomato', 0.6, 0.6);
      foe(run, 'pepper', 0.8, 0.3);
      const res = resolveVolley(run, CH1, [...shots('normal', 3), ...shots('big', 1), ...shots('bomb', 1), ...shots('cold', 1)]);
      assert.ok(res.events.length > 0 && res.realFired >= 1, `${id} ${t}`);
      for (const ev of res.events) for (const k of ['damage', 'hpDmg']) if (ev[k] != null) assert.ok(Number.isFinite(ev[k]) && ev[k] >= 0, `${id} ${t} ${ev.type}`);
    }
  }
  // the old 48 abilities / 12 evolutions never come back (AC01 of V1.8-A scans the sources)
  assert.equal(AB18.filter((a) => a.evolution || a.evo).length, 0);
});

// ---------------------------------------------------------------------------------------------------- AC03
test('AC03 Bounce L1/L2/L3: 1×30 %, 2×30 %, 2×50 % of the root damage, distinct new targets every hop', () => {
  for (const [lv, n, dmg] of [[1, 1, 0.3], [2, 2, 0.3], [3, 2, 0.5]]) {
    const run = setup({ bounce: lv });
    const a = foe(run, 'tomato', 0.3, 0.5);
    foe(run, 'tomato', 0.5, 0.3);
    foe(run, 'tomato', 0.7, 0.7);
    foe(run, 'tomato', 0.8, 0.2);
    const res = resolveVolley(run, CH1, normal(1));
    const b = of(res, 'bounce');
    assert.equal(b.length, n, `L${lv}`);
    assert.ok(b.every((x) => near(x.damage, dmg)), `L${lv} damage`);
    const ids = [of(res, 'shot')[0].targetId, ...b.map((x) => x.targetId)];
    assert.equal(new Set(ids).size, ids.length, 'never the same enemy twice');
    assert.equal(ids[0], a.id);
    // the projectile really travels from enemy to enemy (start = previous hit position)
    assert.ok(near(b[0].fromX, 0.3) && near(b[0].fromY, 0.5));
    if (n === 2) assert.equal(b[1].fromId, b[0].targetId);
  }
  // damage is based on the root's computed damage (Attack Damage L3 → 1.5 root → 0.45 / 0.75), not diminishing
  const run = setup({ bounce: 3, attack_damage: 3 });
  foe(run, 'tomato', 0.3, 0.5);
  foe(run, 'tomato', 0.5, 0.3);
  foe(run, 'tomato', 0.7, 0.7);
  const res = resolveVolley(run, CH1, normal(1));
  assert.deepEqual(of(res, 'bounce').map((x) => x.damage), [0.75, 0.75]);
  // large oil does not bounce without the Special
  const r2 = setup({ bounce: 3 });
  foe(r2, 'tomato', 0.3);
  foe(r2, 'tomato', 0.6);
  assert.equal(of(resolveVolley(r2, CH1, big(1)), 'bounce').length, 0);
});

// ---------------------------------------------------------------------------------------------------- AC04
test('AC04 Bounce reaches back-line ranged and flying enemies (real coordinates, threat-aware scoring)', () => {
  const { run, ch } = stageRun(84, { bounce: 3 });
  const front = spawn(run, 'salt', 0.3, 0.5);
  const sniper = spawn(run, 'salt_sniper', 0.85, 0.2);
  const flyer = spawn(run, 'flying_sesame', 0.8, 0.8);
  sniper.atk = 'aim';
  const res = resolveVolley(run, ch, normal(1));
  assert.equal(of(res, 'shot')[0].targetId, front.id);
  const hit = of(res, 'bounce').map((b) => b.targetId).sort();
  assert.deepEqual(hit, [sniper.id, flyer.id].sort());
  // scoring prefers a ranged back-liner over an equally far melee enemy
  const r2 = stageRun(84, {}).run;
  const m = spawn(r2, 'salt', 0.6, 0.5);
  const s = spawn(r2, 'salt_sniper', 0.6, 0.5);
  assert.equal(pickBounceTarget(r2, { x: 0.3, y: 0.5 }, new Set()).id, s.id);
  assert.ok(m.id !== s.id);
});

// ---------------------------------------------------------------------------------------------------- AC05
test('AC05 Bounce never fakes a hop on a lone boss (or the only living enemy)', () => {
  const run = setup({ bounce: 3, multishot: 3, split_shot: 3 });
  const boss = foe(run, 'giant_tomato', 0.5, 0.5, 900, { boss: true });
  const res = resolveVolley(run, CH1, normal(5));
  assert.equal(of(res, 'bounce').length, 0);
  assert.ok(of(res, 'multishot').every((m) => m.targetId === boss.id));
  // when the primary dies, the next hop still never re-hits it
  const r2 = setup({ bounce: 3 });
  const weak = foe(r2, 'tomato', 0.3, 0.5, 1);
  const other = foe(r2, 'tomato', 0.6, 0.5, 50);
  const res2 = resolveVolley(r2, CH1, normal(1));
  assert.ok(weak.dead);
  assert.deepEqual(of(res2, 'bounce').map((b) => b.targetId), [other.id]);
});

// ---------------------------------------------------------------------------------------------------- AC06 / AC22
test('AC06/AC22 Bounce Special: every ammo bounces; large keeps its multiplier, explosive explodes, frost freezes', () => {
  const mk = () => {
    const run = setup({ bounce: full });
    foe(run, 'tomato', 0.3, 0.5, 80);
    foe(run, 'tomato', 0.45, 0.45, 80);
    foe(run, 'tomato', 0.6, 0.55, 80);
    foe(run, 'tomato', 0.75, 0.5, 80);
    return run;
  };
  let run = mk();
  let res = resolveVolley(run, CH1, big(1));
  assert.deepEqual(of(res, 'bounce').map((b) => b.damage), [1.5, 1.5]); // 3 × 50 %
  run = mk();
  res = resolveVolley(run, CH1, shots('bomb', 1));
  const ex = of(res, 'explosion');
  assert.equal(ex.length, 3, 'root + 2 bounce explosions');
  assert.equal(ex.filter((e) => e.bounce).length, 2);
  // bounce explosion scaled to the bounce damage (2.5 × 0.5 = 1.25 → AoE 0.63), AoE never bounces again
  const bounceAoe = of(res, 'area').filter((a) => a.source === 'bomb' && !near(a.damage, 1.25));
  assert.ok(bounceAoe.length > 0 && bounceAoe.every((a) => near(a.damage, 0.63)));
  assert.equal(of(res, 'bounce').length, 2);
  run = mk();
  res = resolveVolley(run, CH1, shots('cold', 1));
  const fr = of(res, 'freeze').map((f) => f.id);
  assert.deepEqual(fr.sort(), [of(res, 'shot')[0].targetId, ...of(res, 'bounce').map((b) => b.targetId)].sort());
  // boss resistance kept on bounce freezes
  const r3 = setup({ bounce: full });
  foe(r3, 'tomato', 0.3);
  const boss = foe(r3, 'giant_tomato', 0.6, 0.5, 900, { boss: true, lastFrozenAction: 0, actionCount: 1 });
  const rb = resolveVolley(r3, CH1, shots('cold', 1));
  assert.ok(!boss.frozen && of(rb, 'freezeResisted').some((f) => f.id === boss.id));
});

// ---------------------------------------------------------------------------------------------------- AC07
test('AC07 Crit Chance +5/7/10 % (total ≤ 100 %) and Crit Damage 2.4/2.6/3.0×; Crit Damage Special primary history', () => {
  for (const [lv, c] of [[1, 0.05], [2, 0.07], [3, 0.1]]) assert.ok(near(critChance(setup({ crit_chance: lv })), c));
  const capped = setup({ crit_chance: 3 });
  capped.perm.eqCrit = 0.97;
  assert.equal(critChance(capped), 1);
  for (const [lv, m] of [[0, 2], [1, 2.4], [2, 2.6], [3, 3]]) assert.ok(near(critMult(setup(lv ? { crit_damage: lv } : {})), m));
  const run = setup({ crit_chance: 3, crit_damage: 3 });
  run.perm.eqCrit = 0.95;
  foe(run, 'tomato', 0.5, 0.5, 500);
  const res = resolveVolley(run, CH1, normal(4));
  assert.ok(of(res, 'shot').every((s) => s.crit && s.damage === 3));
  // measured crit rate ≈ 10 % over many seeded shots
  const r = setup({ crit_chance: 3 });
  foe(r, 'tomato', 0.5, 0.5, 99999);
  const many = resolveVolley(r, CH1, normal(2000));
  const rate = of(many, 'shot').filter((s) => s.crit).length / 2000;
  assert.ok(rate > 0.07 && rate < 0.13, `rate ${rate}`);
  // Special: guaranteed crit only on the first direct attack after the primary target changed (lone boss ≠ always)
  const s = setup({ crit_damage: full });
  const boss = foe(s, 'giant_tomato', 0.5, 0.5, 900, { boss: true });
  const rs = resolveVolley(s, CH1, normal(5));
  assert.deepEqual(of(rs, 'shot').map((x) => x.crit), [true, false, false, false, false]);
  assert.equal(s.critPrimaryId, boss.id);
  // secondary hits (bounce / extra) never change the primary history
  const t = setup({ crit_damage: full, bounce: 3, multishot: 3 });
  const p = foe(t, 'tomato', 0.3, 0.5, 900);
  foe(t, 'tomato', 0.6, 0.5, 900);
  const rt = resolveVolley(t, CH1, normal(3));
  assert.deepEqual(of(rt, 'shot').map((x) => x.crit), [true, false, false]);
  assert.equal(t.critPrimaryId, p.id);
});

// ---------------------------------------------------------------------------------------------------- AC08
test('AC08 Execution: Large oil, 10× real damage, never multiplied by crit again, bosses included', () => {
  const sp = AB18_BY_ID.crit_chance.special;
  const keep = sp.executeChance;
  sp.executeChance = 1;
  try {
    const run = setup({ crit_chance: full, crit_damage: 3 });
    run.perm.eqCrit = 1; // a crit would be certain — execution still never takes the crit multiplier
    const boss = foe(run, 'giant_tomato', 0.5, 0.5, 900, { boss: true });
    const res = resolveVolley(run, CH1, [...big(1), ...normal(1)]);
    const [b, n] = of(res, 'shot');
    assert.ok(b.execution && !b.crit && b.damage === 30, JSON.stringify(b));
    assert.ok(!n.execution && n.crit, 'normal oil never executes');
    assert.equal(boss.hp, 900 - 30 - n.damage);
    // with Attack Damage the global % is applied ONCE: 3 × 10 × 1.5 = 45
    const r2 = setup({ crit_chance: full, attack_damage: 3 });
    foe(r2, 'tomato', 0.5, 0.5, 900);
    assert.equal(of(resolveVolley(r2, CH1, big(1)), 'shot')[0].damage, 45);
  } finally {
    sp.executeChance = keep;
  }
  // configured chance (10 %) is really rolled
  const r = setup({ crit_chance: full });
  foe(r, 'tomato', 0.5, 0.5, 999999);
  const many = resolveVolley(r, CH1, big(1500));
  const rate = of(many, 'shot').filter((s) => s.execution).length / 1500;
  assert.ok(rate > 0.07 && rate < 0.13, `exec rate ${rate}`);
});

// ---------------------------------------------------------------------------------------------------- AC09
test('AC09 Floor is Lava: per standard step really moved; wounded ground only; flyers / stationary / unwounded immune', () => {
  for (const [lv, d] of [[1, 0.5], [2, 0.75], [3, 1]]) {
    const { run, ch } = stageRun(14, { floor_is_lava: lv });
    const w = spawn(run, 'salt', 0.7, 0.5, 50);
    w.wounded = true;
    const fresh = spawn(run, 'salt', 0.7, 0.3, 50);
    const ev = enemyAction(run, new Rng(1));
    const lava = ev.filter((e) => e.type === 'lava');
    assert.deepEqual(lava.map((l) => [l.id, l.damage]), [[w.id, d]], `L${lv}`);
    assert.ok(near(w.hp, 50 - d) && fresh.hp === 50);
    void ch;
  }
  // 2-step move → double damage; frozen (stationary) → nothing; flying → immune
  const { run } = stageRun(84, { floor_is_lava: 3 });
  const fast = spawn(run, 'salt', 0.8, 0.5, 50);
  fast.wounded = true;
  fast.bonusStep = 1;
  const frozen = spawn(run, 'salt', 0.8, 0.2, 50);
  frozen.wounded = true;
  frozen.frozen = true;
  const fly = spawn(run, 'flying_sesame', 0.8, 0.8, 50);
  fly.wounded = true;
  const ev = enemyAction(run, new Rng(1)).filter((e) => e.type === 'lava');
  assert.deepEqual(ev.map((l) => [l.id, l.damage]), [[fast.id, 2]]);
  // forced knockback counts as movement (real displacement only)
  const r = setup({ floor_is_lava: 3, knockback: 3 });
  const t = foe(r, 'tomato', 0.5, 0.5, 50, { wounded: true });
  const res = resolveVolley(r, CH1, normal(1));
  const kb = of(res, 'knockback')[0];
  const lv = of(res, 'lava')[0];
  assert.ok(kb && lv && lv.forced && near(lv.damage, Math.round((kb.moved / FIELD.step) * 2 * 100) / 100 / 2 + 0, 0.011) && t.hp < 49);
  // a lava kill of the last enemy clears the wave through the controller path (victory gate for bosses)
  const { run: rb, ch: cb } = stageRun(14, { floor_is_lava: 3 });
  const bossT = Object.keys(ENEMIES).find((k) => ENEMIES[k].boss && !ENEMIES[k].attack && ENEMIES[k].speed === 1 && !ENEMIES[k].phases?.length && ENEMIES[k].chapterBoss);
  const b = spawn(rb, bossT, 0.7, 0.5, 0.5);
  b.wounded = true;
  const evb = enemyAction(rb, new Rng(1));
  assert.ok(b.dead && evb.some((e) => e.type === 'victory'), 'boss burned down → victory');
  void cb;
});

// ---------------------------------------------------------------------------------------------------- AC10
test('AC10 Frostbite: +35/50/80 % only on targets frozen BEFORE the hit; Special burst only for Frost on frozen', () => {
  for (const [lv, d] of [[1, 1.35], [2, 1.5], [3, 1.8]]) {
    const run = setup({ frostbite: lv });
    foe(run, 'tomato', 0.5, 0.5, 50, { frozen: true });
    assert.equal(of(resolveVolley(run, CH1, normal(1)), 'shot')[0].damage, d);
  }
  const run = setup({ frostbite: 3 });
  foe(run, 'tomato', 0.5, 0.5, 50);
  const res = resolveVolley(run, CH1, shots('cold', 2));
  const [a, b] = of(res, 'shot');
  assert.ok(a.damage === 1 && b.damage === 1.8, 'first frost hit freezes (no bonus), second hits a frozen target');
  assert.equal(of(res, 'frostburst').length, 0, 'no Special yet');
  // Special: frost on an already-frozen enemy bursts for 50 % of that hit; bursts never chain
  const s = setup({ frostbite: full });
  const t = foe(s, 'tomato', 0.5, 0.5, 50, { frozen: true });
  const n1 = foe(s, 'tomato', 0.6, 0.5, 50, { frozen: true });
  const n2 = foe(s, 'tomato', 0.55, 0.6, 50, { frozen: true });
  const rs = resolveVolley(s, CH1, shots('cold', 1));
  assert.equal(of(rs, 'frostburst').length, 1);
  const area = of(rs, 'area').filter((x) => x.source === 'frostbite');
  assert.deepEqual(area.map((x) => x.targetId).sort(), [n1.id, n2.id].sort());
  assert.equal(of(rs, 'shot')[0].targetId, t.id);
  // 1.8 × 50 % = 0.9, the frozen neighbours take Frostbite on the AoE hit too (0.9 × 1.8 = 1.62)
  assert.deepEqual(area.map((x) => x.damage), [1.62, 1.62]);
  assert.ok(t.hp === 50 - 1.8);
});

// ---------------------------------------------------------------------------------------------------- AC11
test('AC11 Knockback: real position change by force (10/15/30 %), heavy half, field bound, prep cancel threshold', () => {
  const c = V18.combat.knockback;
  for (const [lv, f] of [[1, 0.1], [2, 0.15], [3, 0.3]]) {
    const run = setup({ knockback: lv });
    const t = foe(run, 'tomato', 0.5, 0.5);
    const res = resolveVolley(run, CH1, normal(1));
    const want = +(f * FIELD.step * c.stepMult).toFixed(4);
    assert.ok(near(t.x, 0.5 + want, 1e-4), `L${lv} x=${t.x}`);
    assert.equal(of(res, 'knockback')[0].toX, t.x);
  }
  const run = setup({ knockback: 3 });
  const heavy = foe(run, 'armored_potato', 0.5, 0.5);
  resolveVolley(run, CH1, normal(1));
  assert.ok(near(heavy.x, 0.5 + 0.3 * FIELD.step * c.stepMult * c.heavyMult, 1e-4));
  const edge = setup({ knockback: 3 });
  const e = foe(edge, 'tomato', 0.92, 0.5);
  resolveVolley(edge, CH1, normal(3));
  assert.ok(e.x <= FIELD.knockbackMaxX);
  // per-volley cap: no permanent lock
  const lock = setup({ knockback: 3 });
  const l = foe(lock, 'tomato', 0.4, 0.5, 999);
  resolveVolley(lock, CH1, normal(20));
  assert.ok(l.x - 0.4 <= c.volleyMaxSteps * FIELD.step + 1e-6);
  // a ranged prep is cancelled only when really pushed out of range
  const { run: rr, ch } = stageRun(14, { knockback: 3 });
  const sn = spawn(rr, 'salt_sniper', 0.5, 0.5, 50);
  sn.atk = 'aim';
  const res = resolveVolley(rr, ch, normal(1));
  assert.ok(sn.x > 0.5 && sn.atk === null && of(res, 'specialCancel').length === 1);
  const { run: r1 } = stageRun(14, { knockback: 1 });
  const sn1 = spawn(r1, 'salt_sniper', 0.48, 0.5, 50);
  sn1.atk = 'aim';
  resolveVolley(r1, ch, normal(1));
  assert.equal(sn1.atk, 'aim', 'a push below the threshold keeps the prep');
  // Lava Special doubles the force
  const lv = setup({ knockback: 3, floor_is_lava: full });
  const t2 = foe(lv, 'tomato', 0.5, 0.5);
  resolveVolley(lv, CH1, normal(1));
  assert.ok(near(t2.x, 0.5 + 2 * 0.3 * FIELD.step * c.stepMult, 1e-4));
});

// ---------------------------------------------------------------------------------------------------- AC12
test('AC12 bosses never enter an endless control loop (knockback window, special-freeze resistance)', () => {
  const { run, ch } = stageRun(14, { knockback: full, floor_is_lava: full });
  const bossT = Object.keys(ENEMIES).find((k) => ENEMIES[k].chapterBoss && !ENEMIES[k].phases?.length && !ENEMIES[k].attack);
  const b = spawn(run, bossT, 0.8, 0.5, 9999);
  const startX = b.x;
  let frozenTurns = 0;
  let pushes = 0;
  for (let turn = 0; turn < 12; turn++) {
    const res = resolveVolley(run, ch, normal(6));
    pushes += of(res, 'knockback').length;
    if (b.frozen) frozenTurns++;
    enemyAction(run, new Rng(turn));
    if (b.x <= FIELD.contactX + 1e-6) break;
  }
  assert.ok(pushes <= 5, `boss pushed ${pushes}× in 12 turns`);
  assert.ok(frozenTurns <= 5, `boss frozen ${frozenTurns}/12`);
  assert.ok(b.x < startX, 'the boss still advances');
  // normal enemy: special freeze at most every 2nd own action
  const r = setup({ knockback: full });
  const t = foe(r, 'tomato', 0.6, 0.5, 9999);
  let fz = 0;
  for (let i = 0; i < 10; i++) {
    resolveVolley(r, CH1, normal(1));
    if (t.frozen) fz++;
    enemyAction(r, new Rng(i));
  }
  assert.ok(fz <= 5 && fz >= 3, `frozen ${fz}/10`);
});

// ---------------------------------------------------------------------------------------------------- AC13 / AC14
test('AC13 Lifesteal: 3/5/10 % max HP per kill, once per enemy (any source), never above max HP', () => {
  for (const [lv, pct] of [[1, 0.03], [2, 0.05], [3, 0.1]]) {
    const run = setup({ lifesteal: lv, bounce: 3, multishot: 3 });
    run.chef.hp = 10;
    foe(run, 'tomato', 0.4, 0.5, 1);
    foe(run, 'tomato', 0.6, 0.5, 1);
    const res = resolveVolley(run, CH1, normal(4));
    const ls = of(res, 'lifesteal');
    assert.equal(ls.length, 2, 'two kills → two heals, overkill never pays twice');
    assert.ok(near(run.chef.hp, 10 + 2 * 20 * pct), `L${lv} hp ${run.chef.hp}`);
  }
  const top = setup({ lifesteal: 3 });
  foe(top, 'tomato', 0.4, 0.5, 1);
  resolveVolley(top, CH1, normal(1));
  assert.equal(top.chef.hp, 20);
  // reflect kill heals too
  const { run, ch } = stageRun(14, { lifesteal: 3, spiked_armor: 3 });
  run.chef.hp = 10;
  const e = spawn(run, 'salt', FIELD.contactX, 0.5, 1);
  e.contactState = null;
  const con = resolveContacts(run, ch);
  assert.ok(e.dead && con.some((x) => x.type === 'lifesteal'));
  // adjustable battle cap (max HP × battleCapMaxHp) instead of the blind 999
  const capRun = setup({ lifesteal: 3 });
  capRun.lifestealHealed = capRun.chef.maxHp * V18.combat.lifesteal.battleCapMaxHp;
  capRun.chef.hp = 5;
  foe(capRun, 'tomato', 0.4, 0.5, 1);
  assert.equal(of(resolveVolley(capRun, CH1, normal(1)), 'lifesteal').length, 0);
  // Son Nefes (mode heal rule) still limits it
  const sn = setup({ lifesteal: 3 });
  sn.rules = { healMult: 0.1 };
  sn.chef.hp = 5;
  for (let i = 0; i < 6; i++) foe(sn, 'tomato', 0.4 + i * 0.05, 0.5, 1);
  resolveVolley(sn, CH1, normal(6));
  assert.ok(sn.healed <= Math.floor(12 * 0.1));
});

test('AC14 Lifesteal Special: one revive per battle at 25 % HP, saved, separate from the ad revive', () => {
  const { run, ch } = stageRun(14, { lifesteal: full });
  run.chef.hp = 1;
  const a = spawn(run, 'salt', FIELD.contactX, 0.5, 50);
  a.contactState = null;
  const con = resolveContacts(run, ch);
  assert.ok(con.some((x) => x.type === 'lsRevive') && !con.some((x) => x.type === 'chefDown'));
  assert.equal(run.chef.hp, 5);
  assert.equal(run.lsReviveUsed, true);
  // survives a save/load: a second lethal hit is final
  const back = migrateRunState(JSON.parse(JSON.stringify(run)));
  back.chef.hp = 1;
  const b = back.enemies.find((e) => !e.dead);
  b.x = FIELD.contactX;
  b.contactState = null;
  const con2 = resolveContacts(back, ch);
  assert.ok(!con2.some((x) => x.type === 'lsRevive') && con2.some((x) => x.type === 'chefDown'));
  assert.ok(!back.revived, 'the rewarded-ad revive is still available');
});

// ---------------------------------------------------------------------------------------------------- AC15
test('AC15 Multishot: 1/2/2 extras at 30/30/50 %, no ammo used, normal oil only, re-target, Special +30 % vs big', () => {
  for (const [lv, n, d] of [[1, 1, 0.3], [2, 2, 0.3], [3, 2, 0.5]]) {
    const run = setup({ multishot: lv });
    foe(run, 'tomato', 0.5, 0.5);
    const res = resolveVolley(run, CH1, normal(2));
    const m = of(res, 'multishot');
    assert.equal(m.length, 2 * n, `L${lv}`);
    assert.ok(m.every((x) => x.damage === d));
    assert.equal(res.realFired, 2, 'extras never use ammo');
  }
  const run = setup({ multishot: 3 });
  foe(run, 'tomato', 0.5, 0.5);
  const res = resolveVolley(run, CH1, [...big(1), ...shots('bomb', 1), ...shots('cold', 1), { oil: 'normal', isBonus: true, canProc: false, source: 'pan_mastery' }]);
  assert.equal(of(res, 'multishot').length, 0, 'only real normal oil');
  const rt = setup({ multishot: 3 });
  const weak = foe(rt, 'tomato', 0.3, 0.5, 1);
  const other = foe(rt, 'tomato', 0.6, 0.5);
  const rr = resolveVolley(rt, CH1, normal(1));
  assert.ok(weak.dead && of(rr, 'multishot').every((x) => x.targetId === other.id && x.retarget));
  // Special: +30 % vs big enemies / bosses only
  const sp = setup({ multishot: full });
  foe(sp, 'giant_tomato', 0.5, 0.5, 900, { boss: true });
  assert.ok(of(resolveVolley(sp, CH1, normal(1)), 'multishot').every((x) => x.damage === 0.65));
  const sp2 = setup({ multishot: full });
  foe(sp2, 'tomato', 0.5, 0.5);
  assert.ok(of(resolveVolley(sp2, CH1, normal(1)), 'multishot').every((x) => x.damage === 0.5));
  assert.ok(isBigEnemy({ type: 'armored_potato' }) && !isBigEnemy({ type: 'tomato' }));
});

// ---------------------------------------------------------------------------------------------------- AC16
test('AC16 Recycling: 1/2/3 normal oils per kill into the NEXT volley (never the same), Special big oil, cap', () => {
  for (const lv of [1, 2, 3]) {
    const run = setup({ recycling: lv });
    foe(run, 'tomato', 0.4, 0.5, 1);
    foe(run, 'tomato', 0.6, 0.5, 50);
    run.pendingAmmo = [{ oil: 'normal', ballId: 1 }, { oil: 'normal', ballId: 2 }];
    const res = resolveVolley(run, CH1, buildShots(run, [], run.pendingAmmo));
    run.pendingAmmo.splice(0, res.realFired);
    assert.equal(of(res, 'shot').length, 2, 'the same volley never fires recycled ammo');
    assert.deepEqual(run.pendingAmmo.map((a) => [a.oil, a.recycled]), Array.from({ length: lv }, () => ['normal', true]));
    const next = resolveVolley(run, CH1, buildShots(run, [], run.pendingAmmo));
    assert.equal(of(next, 'shot').filter((s) => s.recycled).length, lv, 'fired in the next volley');
  }
  const sp = setup({ recycling: full });
  foe(sp, 'armored_potato', 0.4, 0.5, 1);
  foe(sp, 'tomato', 0.6, 0.5, 50, { frozen: true });
  resolveVolley(sp, CH1, normal(1));
  assert.deepEqual(sp.pendingAmmo.map((a) => a.oil), ['normal', 'normal', 'normal', 'big']);
  const cap = setup({ recycling: 3 });
  cap.pendingAmmo = Array.from({ length: V18.combat.recycling.cap - 1 }, () => ({ oil: 'normal', recycled: true }));
  foe(cap, 'tomato', 0.4, 0.5, 1);
  foe(cap, 'tomato', 0.6, 0.5);
  const rc = resolveVolley(cap, CH1, normal(1));
  assert.equal(cap.pendingAmmo.filter((a) => a.recycled).length, V18.combat.recycling.cap);
  assert.ok(of(rc, 'recycleCap').length === 1);
});

// ---------------------------------------------------------------------------------------------------- AC17
test('AC17 Spiked Armor: 125/250/300 % of real HP lost back to melee, ranged, flying, charge, boss; shield blocks', () => {
  for (const [lv, pct] of [[1, 1.25], [2, 2.5], [3, 3]]) {
    const { run, ch } = stageRun(14, { spiked_armor: lv });
    const e = spawn(run, 'salt', FIELD.contactX, 0.5, 50);
    e.contactState = null;
    const con = resolveContacts(run, ch);
    const hpLoss = con.find((x) => x.type === 'contact').hpLoss;
    assert.equal(con.find((x) => x.type === 'reflect').damage, Math.round(hpLoss * pct * 100) / 100);
  }
  const cases = [[14, 'salt_sniper', 0.5, 'fire'], [24, 'flying_mushroom', 0.4, 'dive'], [44, 'charging_olive', 0.5, 'aim']];
  for (const [lv, type, x, st] of cases) {
    const { run, ch } = stageRun(lv, { spiked_armor: 1 });
    const e = spawn(run, type, x, 0.5, 50);
    e.atk = st;
    if (st === 'aim') enemyAction(run, new Rng(1)); // the charge move
    const con = resolveContacts(run, ch);
    assert.ok(con.some((c) => c.type === 'reflect' && c.id === e.id), type);
  }
  // boss attack
  const { run: rb, ch: cb } = stageRun(14, { spiked_armor: 3 });
  const bossT = Object.keys(ENEMIES).find((k) => ENEMIES[k].chapterBoss && !ENEMIES[k].phases?.length);
  const b = spawn(rb, bossT, FIELD.contactX, 0.5, 50);
  const cb2 = resolveContacts(rb, cb);
  assert.ok(cb2.some((c) => c.type === 'reflect' && c.id === b.id));
  // fully blocked by a shield → nothing
  const { run: rs, ch: cs } = stageRun(14, { spiked_armor: 3 });
  rs.chef.shield = 5;
  const s = spawn(rs, 'salt', FIELD.contactX, 0.5, 50);
  s.contactState = null;
  assert.ok(!resolveContacts(rs, cs).some((c) => c.type === 'reflect'));
  // Special: spikes to nearby enemies (real proximity), never the far ones, never reflected again
  const { run: sp, ch: csp } = stageRun(14, { spiked_armor: full });
  const att = spawn(sp, 'salt', FIELD.contactX, 0.5, 50);
  att.contactState = null;
  const nb = spawn(sp, 'salt', 0.3, 0.4, 50);
  nb.atk = null;
  const far = spawn(sp, 'salt', 0.85, 0.5, 50);
  const con = resolveContacts(sp, csp);
  const spikes = con.filter((c) => c.type === 'spike');
  assert.deepEqual(spikes.map((x) => x.id), [nb.id]);
  assert.ok(far.hp === 50 && near(spikes[0].damage, con.find((c) => c.type === 'contact').hpLoss * 1.5));
});

// ---------------------------------------------------------------------------------------------------- AC18 / AC19
test('AC18 Split Shot: 2/4/6 fragments at 10 %, real directions from the hit point, fragments can miss', () => {
  for (const [lv, n] of [[1, 2], [2, 4], [3, 6]]) {
    const run = setup({ split_shot: lv });
    foe(run, 'tomato', 0.5, 0.5);
    // a ring of frozen (lower-priority) enemies around the primary target
    for (let k = 0; k < 8; k++) foe(run, 'tomato', 0.5 + 0.15 * Math.cos((k * Math.PI) / 4), 0.5 + 0.15 * Math.sin((k * Math.PI) / 4), 50, { frozen: true });
    const res = resolveVolley(run, CH1, normal(1));
    const f = of(res, 'fragment');
    assert.equal(f.length, n, `L${lv}`);
    assert.ok(f.every((x) => x.fromX === 0.5 && x.fromY === 0.5));
    assert.ok(f.filter((x) => !x.miss).every((x) => x.damage === 0.1));
    assert.ok(f.filter((x) => !x.miss).length >= 1);
    // different directions
    const dirs = f.map((x) => x.dir);
    assert.equal(new Set(dirs).size, n);
    // a hit fragment really flew along its own direction (the enemy lies inside its corridor)
    for (const x of f.filter((y) => !y.miss)) {
      const along = (x.toX - x.fromX) * Math.cos(x.dir) + (x.toY - x.fromY) * Math.sin(x.dir);
      const perp = Math.abs((x.toX - x.fromX) * Math.sin(x.dir) - (x.toY - x.fromY) * Math.cos(x.dir));
      assert.ok(along > 0 && along <= V18.combat.split.range + 1e-9 && perp <= V18.combat.split.corridor + 1e-9);
    }
  }
  const lone = setup({ split_shot: 3 });
  foe(lone, 'tomato', 0.5, 0.5);
  const res = resolveVolley(lone, CH1, normal(1));
  assert.ok(of(res, 'fragment').every((x) => x.miss), 'nothing in the corridors → all miss (no fake hit)');
  assert.equal(of(res, 'bounce').length + of(res, 'multishot').length, 0);
});

test('AC19 Split Shot Special: fragments home onto the chef main target; re-target when it died', () => {
  const run = setup({ split_shot: full });
  const p = foe(run, 'tomato', 0.5, 0.5, 50);
  foe(run, 'tomato', 0.9, 0.9, 50);
  const res = resolveVolley(run, CH1, normal(1));
  const f = of(res, 'fragment');
  assert.ok(f.length === 6 && f.every((x) => x.targetId === p.id && x.homing));
  assert.ok(near(p.hp, 50 - 1 - 0.6));
  const r2 = setup({ split_shot: full });
  const weak = foe(r2, 'tomato', 0.3, 0.5, 1);
  const o = foe(r2, 'tomato', 0.9, 0.9, 50);
  const res2 = resolveVolley(r2, CH1, normal(1));
  assert.ok(weak.dead && of(res2, 'fragment').every((x) => x.targetId === o.id));
});

// ---------------------------------------------------------------------------------------------------- AC20
test('AC20 Star Power: +5/7/10 % (Special +30 %) per unspent yellow+red star, instant, no cap', () => {
  const run = setup({ star_power: 1 });
  run.yellowStars = 3;
  run.redStars = 1;
  assert.ok(near(attackMult(run), 1.2));
  run.yellowStars = 0;
  assert.ok(near(attackMult(run), 1.05), 'spending updates immediately');
  run.skills.star_power = { lv: 3, sp: false };
  run.yellowStars = 40;
  assert.ok(near(starPowerPct(run), 4.1), 'no cap');
  run.skills.star_power = full;
  run.yellowStars = 2;
  run.redStars = 0;
  assert.ok(near(attackMult(run), 1.6));
  // a real purchase changes the multiplier on the spot (stars spent)
  const b = setup({ star_power: 1 });
  b.yellowStars = 3;
  const o = openOffer(b, 'wave');
  o.cards = [{ id: 'bounce', tier: 1, price: { yellow: 0, red: 0 } }, { id: 'star_power', tier: 2, price: { ...V18.prices[2] } }];
  const before = attackMult(b);
  assert.ok(buyCard(b, o.seq, 'star_power').ok);
  assert.ok(near(before, 1.15) && near(attackMult(b), 1 + 0.07 * 2));
});

// ---------------------------------------------------------------------------------------------------- AC21 / AC24
test('AC21/AC24 Multishot + Bounce + Split (all Specials) never loop; deaths mid-volley keep targeting and queue intact', () => {
  const all = Object.fromEntries(AB18_ACTIVE.map((id) => [id, full]));
  for (let seed = 1; seed <= 6; seed++) {
    const run = setup(all);
    run.critRng = seed;
    run.combatRng = seed * 7;
    run.yellowStars = 3;
    for (let k = 0; k < 8; k++) foe(run, k % 3 ? 'tomato' : 'pepper', 0.3 + 0.08 * k, 0.2 + ((k * 37) % 60) / 100, 3 + (k % 4) * 4);
    const res = resolveVolley(run, CH1, [...normal(10), ...big(2), ...shots('bomb', 2), ...shots('cold', 2)]);
    const kills = of(res, 'kill').map((k) => k.id);
    assert.equal(new Set(kills).size, kills.length, 'every enemy dies once');
    const perRoot = {};
    for (const e of res.events) if (e.rootShotId && e.type !== 'shot') perRoot[e.rootShotId] = (perRoot[e.rootShotId] || 0) + 1;
    for (const v of Object.values(perRoot)) assert.ok(v <= V18.limits.bounceQueue + 6);
    assert.ok(res.events.length < 2000);
    for (const e of res.events) if (e.hp != null) assert.ok(e.hp >= 0);
    // no direct hit is ever aimed at an enemy that was already dead
    const dead = new Set();
    for (const e of res.events) {
      if (['shot', 'multishot', 'bounce', 'fragment'].includes(e.type) && e.targetId != null) assert.ok(!dead.has(e.targetId), `${e.type} on a dead enemy`);
      if (e.type === 'kill') dead.add(e.id);
    }
    if (!living(run).length) assert.ok(of(res, 'fizzle').length <= 1);
  }
  // interaction table: the documented rules
  assert.equal(allowance(SOURCE.MULTISHOT, 'bounce', 2), 1);
  assert.equal(allowance(SOURCE.MULTISHOT, 'split', 6), 2);
  assert.equal(allowance(SOURCE.BOUNCE, 'split', 6), 0);
  assert.equal(allowance(SOURCE.SPLIT, 'bounce', 2), 0);
  assert.equal(INTERACTIONS.bounce.multishot, false);
  for (const k of ['bomb', 'attack_damage', 'frostbite', 'lava', 'reflect', 'spike']) assert.ok(Object.values(INTERACTIONS[k]).every((v) => v === false || v === 0), k);
});

// ---------------------------------------------------------------------------------------------------- AC23
test('AC23 Frost + Bounce + Frostbite + Knockback synergy', () => {
  const run = setup({ bounce: full, frostbite: full, knockback: full });
  const a = foe(run, 'tomato', 0.3, 0.5, 80, { frozen: true });
  const b = foe(run, 'tomato', 0.5, 0.5, 80, { frozen: true });
  const c = foe(run, 'tomato', 0.7, 0.5, 80);
  const res = resolveVolley(run, CH1, [...shots('cold', 1), ...normal(1)]);
  const [cold, nrm] = of(res, 'shot');
  // the unfrozen enemy is the primary threat: frost hits it (no bonus: not frozen BEFORE the hit) and freezes it
  assert.ok(cold.targetId === c.id && cold.damage === 1 && c.frozen);
  const hops = of(res, 'bounce').filter((x) => x.rootShotId === cold.rootShotId);
  assert.deepEqual(hops.map((h) => h.targetId).sort(), [a.id, b.id].sort());
  assert.ok(hops.every((h) => h.mods?.includes('frostbite') && h.damage === 0.9), 'bounces on frozen enemies get Frostbite');
  assert.equal(of(res, 'frostburst').length, 2, 'frost bounce on an already-frozen enemy bursts (Bounce Special × Frostbite Special)');
  assert.ok(of(res, 'area').filter((x) => x.source === 'frostbite').every((x) => x.damage === 0.81));
  // the normal shot: frozen target → Frostbite, then a real push
  assert.ok(nrm.mods?.includes('frostbite') && nrm.damage === 1.8);
  assert.ok(of(res, 'knockback').some((k) => k.rootShotId === nrm.rootShotId && k.toX > k.fromX));
});

// ---------------------------------------------------------------------------------------------------- AC25
test('AC25 every new ability is bought at the right price: L1 free, L2 1 yellow, L3 3 yellow, Special 1 red', () => {
  for (const id of AB18_ACTIVE.filter((x) => !['attack_damage', 'claw_size', 'health_boost', 'power_duo'].includes(x))) {
    const run = setup();
    run.yellowStars = 4;
    run.redStars = 1;
    const spent = [];
    for (const tier of [1, 2, 3, 'special']) {
      const o = openOffer(run, 'wave');
      o.cards = [{ id, tier: nextTier(run, id), price: { ...V18.prices[tier] } }];
      const y = run.yellowStars;
      const r = run.redStars;
      assert.ok(buyCard(run, o.seq, id).ok, `${id} ${tier}`);
      spent.push([y - run.yellowStars, r - run.redStars]);
    }
    assert.deepEqual(spent, [[0, 0], [1, 0], [3, 0], [0, 1]], id);
    assert.equal(nextTier(run, id), null);
    // unaffordable → refused, nothing spent
    const p = setup({ [id]: 1 });
    const o = openOffer(p, 'wave');
    o.cards = [{ id, tier: 2, price: { ...V18.prices[2] } }];
    assert.equal(buyCard(p, o.seq, id).reason, 'funds');
  }
});

// ---------------------------------------------------------------------------------------------------- AC26 / AC27
test('AC26/AC27 save/load: recycled ammo, stars, revive, crit history, RNG kept; no duplication; V1.8-A run opens', () => {
  const run = setup({ recycling: 2, lifesteal: full, crit_damage: full, split_shot: 1 });
  run.yellowStars = 2;
  run.redStars = 1;
  foe(run, 'tomato', 0.4, 0.5, 1);
  const keep = foe(run, 'tomato', 0.6, 0.5, 50);
  resolveVolley(run, CH1, normal(1));
  run.lsReviveUsed = true;
  const snap = JSON.parse(JSON.stringify(run));
  const back = migrateRunState(snap);
  assert.deepEqual(
    [back.pendingAmmo.length, back.yellowStars, back.redStars, back.lsReviveUsed, back.critPrimaryId, back.combatRng, back.critRng],
    [2, 2, 1, true, run.critPrimaryId, run.combatRng, run.critRng],
  );
  // the same continuation from the original and the restored run is identical (no extra ammo / no re-reward)
  const a = resolveVolley(run, CH1, buildShots(run, [], run.pendingAmmo));
  const b = resolveVolley(back, CH1, buildShots(back, [], back.pendingAmmo));
  assert.deepEqual(JSON.stringify(a.events), JSON.stringify(b.events));
  assert.ok(keep.hp < 50);
  // a V1.8-A run snapshot (no V1.8-B fields) opens with neutral defaults
  const old = makeRun();
  for (const k of ['critPrimaryId', 'lsReviveUsed', 'lifestealHealed', 'shotSeq', 'volleySeq', 'combatRng']) delete old[k];
  old.skills = { attack_damage: { lv: 2, sp: false } };
  const m = migrateRunState(JSON.parse(JSON.stringify(old)));
  assert.deepEqual([m.critPrimaryId, m.lsReviveUsed, m.lifestealHealed, m.skills.attack_damage.lv], [null, false, 0, 2]);
  assert.ok(m.combatRng > 0);
  // initV18 is idempotent (never resets a battle's ability state)
  const again = initV18(m);
  assert.equal(again.skills.attack_damage.lv, 2);
});

// ---------------------------------------------------------------------------------------------------- AC28
test('AC28 TR and EN card texts carry the real values of every tier', () => {
  const pctOf = (v) => `${Math.round(v * 100)}`;
  const check = (texts) => {
    for (const a of AB18) {
      for (let i = 0; i < 3; i++) {
        const v = a.levels[i];
        const t = texts[a.id][i];
        const nums = typeof v === 'object' ? Object.entries(v).map(([k, x]) => (k === 'n' ? String(x) : pctOf(x))) : [a.id === 'recycling' ? String(v) : pctOf(v)];
        for (const n of nums) assert.ok(t.includes(n) || (n === '1' && /\bonce\b/.test(t)), `${a.id} L${i + 1}: "${t}" lacks ${n}`);
      }
    }
  };
  const tr = Object.fromEntries(AB18.map((a) => [a.id, [1, 2, 3].map((t) => tierText(a.id, t))]));
  check(tr);
  assert.ok(!/%\d+'(nin|i)\b/.test(tr.bounce[0]) && tr.bounce[0].includes("%30'u"), 'Turkish suffix follows the number');
  assert.ok(tierText('crit_damage', 3).includes('3.0x') && tierText('spiked_armor', 2).includes("%250'si"));
  // English texts (a separate process with the language set to EN)
  const code = `
    const data = JSON.stringify({ settings: { language: 'en' } });
    let h = 0x811c9dc5; for (let i = 0; i < data.length; i++) { h ^= data.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    const env = JSON.stringify({ data, sum: (h >>> 0).toString(16) });
    globalThis.localStorage = { getItem: (k) => (k === 'kepceUstasi.save.v1' ? env : null), setItem() {}, removeItem() {} };
    const m = await import(${JSON.stringify(new URL('../../src/data/v18/abilities_v18.js', import.meta.url).href)});
    console.log(JSON.stringify(Object.fromEntries(m.AB18.map((a) => [a.id, [1, 2, 3, 'special'].map((t) => m.tierText(a.id, t))]))));`;
  const en = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8' }));
  check(en);
  assert.match(en.bounce[0], /bounces/i);
  assert.match(en.split_shot[0], /shard|fragment/i);
  assert.match(en.lifesteal[3], /return/i);
});

// ---------------------------------------------------------------------------------------------------- controlled battles
test('controlled full battles with the new abilities bought through real card offers (L14 / L44 / L84)', () => {
  const builds = {
    projectile: ['multishot', 'bounce', 'split_shot', 'attack_damage'],
    control: ['knockback', 'floor_is_lava', 'frostbite', 'crit_chance'],
    sustain: ['lifesteal', 'spiked_armor', 'recycling', 'star_power', 'crit_damage'],
  };
  const seen = [];
  let wins = 0;
  for (const [id, seed] of [['L14', 1], ['L44', 2], ['L84', 3]]) {
    for (const [name, list] of Object.entries(builds)) {
      const save = defaultSave();
      save.mainUpgrades = { damage: 60, health: 60, armor: 30, milestonesClaimed: [] };
      const r = simulateRun({ chapterId: id, seed, save, policy: 'good', pickPolicy: list });
      assert.deepEqual(r.log.errors, [], `${id} ${name}`);
      assert.equal(r.log.results, 1, `${id} ${name}: result opens once`);
      const owned = Object.keys(r.run.skills).filter((k) => r.run.skills[k].lv > 0);
      assert.ok(owned.length >= 1, `${id} ${name}: cards were bought (${owned})`);
      seen.push(...owned);
      wins += r.result?.victory ? 1 : 0;
      assert.ok(Number.isFinite(r.run.stats.damageDealt) && r.run.chef.hp >= 0);
      assert.equal(r.run.pendingAmmo.length, 0, 'leftover / recycled ammo ends with the run');
    }
  }
  const newOnes = new Set(seen.filter((k) => !['attack_damage', 'claw_size', 'health_boost', 'power_duo'].includes(k)));
  assert.ok(newOnes.size >= 6, `new V1.8-B abilities really bought in battles: ${[...newOnes]}`);
  console.log(`# controlled battles: ${wins}/9 wins, new abilities used: ${[...newOnes].join(',')}`);
});
