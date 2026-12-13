// V1.7 Enemy Diversity & Combat Expansion — targeted checks (no long simulations).
import { EPISODES as FORM_EPISODES } from '../../src/data/v18/formations_v18.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { ENEMIES, FIELD } from '../../src/data/content.js';
import { STAGES, stageByLevel, findChapter, V17_SCHEDULE, maxSpecialFor } from '../../src/data/stages.js';
import { V17_ENEMIES, V17_IDS, ATTACK_CLASS } from '../../src/data/v17_enemies.js';
import { enemyAction, resolveContacts, makeEnemy, wavesFor, living } from '../../src/systems/EnemyDirector.js';
import { resolveVolley, selectTarget, threatScore } from '../../src/systems/CombatResolver.js';
import { newRunState, migrateRunState } from '../../src/systems/RunController.js';
import { onDisplaced } from '../../src/systems/EnemyBehaviors.js';
import { buildShots } from '../../src/systems/CombatResolver.js';
import { spawnWave } from '../../src/systems/EnemyDirector.js';
import { readFileSync } from 'node:fs';
import { permStats, stagePlan, killTips, applyStageResult } from '../../src/systems/Progression.js';
import { defaultSave } from '../../src/systems/SaveService.js';
import { buildChallenge, buildBossStage, buildTowerFloor, CH } from '../../src/data/modeStages.js';
import { Rng } from '../../src/core/rng.js';
import { normal } from './helpers.mjs';
import { q } from '../../src/core/fixed.js';
// V1.8-A: the episode damage multiplier is exact to 2 decimals (no carried fraction): L14 ×1.1 -> 1.1 per hit

const RNG = () => new Rng(7);
function runOn(level, save = defaultSave()) {
  const ch = stageByLevel(level);
  const run = newRunState({ chapter: ch, perm: permStats(save), seed: 3, runId: `v17-${level}` });
  run.chef.hp = run.chef.maxHp = 20;
  run.chef.shield = 0;
  run.chef.saltCharges = 0; // the default perm starts with one Guard Shield charge
  return { run, ch };
}
const spawn = (run, type, x, y = 0.5, hp) => {
  const e = makeEnemy(run, type, x, y);
  if (hp != null) e.hp = e.maxHp = hp;
  return e;
};
// one enemy turn + contact phase, like RunController (ENEMY_ACTION -> CONTACT_RESOLVE)
function turn(run, ch) {
  const act = enemyAction(run, RNG());
  const con = resolveContacts(run, ch);
  return { act, con, hits: con.filter((c) => c.type === 'contact') };
}

test('V1.7 catalog: 8 new ids, TR/EN names, base recipe, class shares, no copied traits, base enemies unchanged', () => {
  assert.equal(V17_ENEMIES.length, 14); // V1.7: 8, V1.8-D: +6 (episode 4 / 8 / 11)
  const expect = {
    salt_sniper: ['ranged', 'salt', 14], flying_mushroom: ['flying', 'mushroom', 24], charging_olive: ['charger', 'olive', 44],
    chili_artillery: ['ranged', 'chili', 54], charging_carrot: ['charger', 'carrot', 64], flying_sesame: ['flying', 'sesame', 84],
    sauce_bomber: ['ranged', 'sauce', 94], royal_flying_noodle: ['flying', 'royal_noodle', 114],
    garlic_slinger: ['ranged', 'garlic', 32], charging_broccoli: ['charger', 'broccoli', 34], flying_tomato: ['flying', 'glazed_tomato', 72],
    charging_potato: ['charger', 'armored_potato', 74], flying_rice: ['flying', 'rice', 102], spice_dart: ['ranged', 'spice', 104],
  };
  for (const v of V17_ENEMIES) {
    const d = ENEMIES[v.id];
    const [kind, base, lv] = expect[v.id];
    assert.deepEqual([d.attack.kind, d.baseType, v.level], [kind, base, lv], v.id);
    assert.ok(v.tr && v.en && d.nameTr === v.tr && d.nameEn === v.en);
    assert.equal(d.recipe, ENEMIES[base].recipe, `${v.id} recipe = base recipe`);
    assert.deepEqual([d.shield, d.shell, d.contactDamage, d.move, d.attack.damage], [0, 0, 1, 'one', 1]);
    for (const k of ['trait', 'guardPulse', 'stepPulse', 'healPulse', 'shieldRefresh', 'split', 'taunt', 'shellLayer']) assert.equal(d[k], undefined, `${v.id} no ${k}`);
  }
  assert.equal(ENEMIES.royal_flying_noodle.recipe, 'noodle');
  assert.deepEqual([ENEMIES.salt.hp, ENEMIES.chili.contactDamage, ENEMIES.carrot.shieldRefresh, ENEMIES.attack], [2, 2, 2, undefined]);
  for (const id of ['salt', 'mushroom', 'olive', 'chili', 'carrot', 'sesame', 'sauce', 'royal_noodle']) assert.equal(ENEMIES[id].attack, undefined);
  assert.deepEqual([ATTACK_CLASS.ranged.hpPct, ATTACK_CLASS.flying.hpPct, ATTACK_CLASS.charger.hpPct], [0.8, 0.9, 1]);
});

test('(1)+(2) ranged: stops at x=0.50, never contacts, aim -> fire -> rest cycle, 1 base damage per shot', () => {
  const { run, ch } = runOn(14);
  const e = spawn(run, 'salt_sniper', 0.9, 0.5, 50);
  const log = [];
  for (let i = 0; i < 12; i++) {
    const hp = run.chef.hp;
    const r = turn(run, ch);
    assert.ok(e.x >= ATTACK_CLASS.ranged.stopX - 1e-9, 'never past the stop line');
    log.push(`${e.atk || '-'}:${q(hp - run.chef.hp)}`);
    if (r.hits.length) assert.deepEqual([r.hits[0].attack, r.hits[0].damage, r.hits[0].projectile], ['shot', 1, 'salt']);
  }
  // 0.9 -> 0.5 in 4 walking turns, then aim / fire(+rest state) / rest / aim / fire …
  assert.deepEqual(log, ['-:0', '-:0', '-:0', '-:0', 'aim:0', 'rest:1.1', '-:0', 'aim:0', 'rest:1.1', '-:0', 'aim:0', 'rest:1.1']);
  assert.equal(e.x, 0.5);
  assert.equal(e.contactState, null);
});

test('(3) flying: stops at x=0.40, dive warning, dive hits once and returns home, rests, warns again', () => {
  const { run, ch } = runOn(24);
  const e = spawn(run, 'flying_mushroom', 0.7, 0.5, 80);
  const seq = [];
  for (let i = 0; i < 9; i++) {
    const r = turn(run, ch);
    seq.push(r.act.find((a) => a.id === e.id)?.type + (r.hits.length ? `/${r.hits[0].attack}` : ''));
    assert.ok(e.x >= 0.4 - 1e-9);
  }
  assert.deepEqual(seq, ['move', 'move', 'move', 'specialPrep', 'diveStart/dive', 'rest', 'specialPrep', 'diveStart/dive', 'rest']);
  assert.equal(e.x, 0.4, 'logical position unchanged after the dive (returns home)');
  assert.equal(run.chef.hp, 17.6); // 2 dives × 1 × 1.2 (L24 episode multiplier)
});

test('(4) charger: walks, prepares within 3 steps, charges 3 steps into the chef (1 dmg) once, then normal contact loop', () => {
  const { run, ch } = runOn(44);
  const e = spawn(run, 'charging_olive', 0.6, 0.5, 80);
  const r1 = turn(run, ch);
  assert.equal(e.x, 0.5); // normal walk
  assert.equal(r1.act[0].type, 'move');
  const r2 = turn(run, ch);
  assert.deepEqual([r2.act[0].type, e.atk, r2.hits.length], ['specialPrep', 'aim', 0]);
  assert.equal(threatScore(e), 1, 'charge ready is a real threat');
  const r3 = turn(run, ch);
  assert.deepEqual([r3.act[0].type, r3.act[0].steps, r3.act[0].toX], ['charge', 3, FIELD.contactX]);
  assert.deepEqual([r3.hits.length, r3.hits[0].attack, r3.hits[0].damage, run.chef.hp], [1, 'charge', 1, 18.6]); // 1 × 1.4 (L44 episode multiplier)
  assert.ok(e.chargeUsed);
  assert.equal(e.contactState, 'retreated'); // existing melee loop from now on
  const later = [];
  for (let i = 0; i < 6; i++) later.push(turn(run, ch).act[0].type);
  assert.ok(!later.includes('specialPrep') && !later.includes('charge'), 'one special charge per life');
});

test('(5) frozen special enemy does not attack that turn (keeps its prep, attacks after)', () => {
  for (const [lv, type, x] of [[14, 'salt_sniper', 0.5], [24, 'flying_mushroom', 0.4], [44, 'charging_olive', 0.5]]) {
    const { run, ch } = runOn(lv);
    const e = spawn(run, type, x, 0.5, 50);
    e.atk = 'aim';
    e.frozen = true;
    assert.equal(threatScore(e), 0, 'frozen: will not attack next phase');
    const r = turn(run, ch);
    assert.deepEqual([r.act[0].type, r.hits.length, run.chef.hp, e.atk], ['frozenSkip', 0, 20, 'aim'], type);
    const r2 = turn(run, ch);
    assert.equal(r2.hits.length, 1, `${type} attacks the turn after`);
  }
});

// V1.8-A: the V1.5 Güçlü Püskürtme card is gone (V1.8-B brings Knockback); the V1.7 displacement rule itself is kept
// and is tested directly through EnemyBehaviors.onDisplaced (the hook every future knockback source must call).
test('(6) knockback cancels a ranged / flying prep; the enemy re-approaches and must prep again', () => {
  for (const [lv, type, x] of [[14, 'salt_sniper', 0.5], [84, 'flying_sesame', 0.4]]) {
    const { run, ch } = runOn(lv);
    const e = spawn(run, type, x, 0.5, 500);
    e.atk = 'aim';
    e.x = +(e.x + 0.1).toFixed(4); // pushed one step back by a hit
    assert.ok(onDisplaced(e), `${type} knockback cancelled the prep`);
    assert.equal(e.atk, null);
    assert.equal(threatScore(e), 0);
    const r = turn(run, ch);
    assert.deepEqual([r.act[0].type, r.hits.length, e.x], ['move', 0, x], 'walks back to the line, no attack');
    assert.equal(turn(run, ch).act[0].type, 'specialPrep');
  }
  // charger knocked back during prep: distance re-evaluated (out of 3 steps -> walks)
  const { run, ch } = runOn(64);
  const c = spawn(run, 'charging_carrot', 0.5, 0.5, 500);
  c.atk = 'aim';
  c.x = 0.6; // pushed back by a hit
  const r = turn(run, ch);
  assert.deepEqual([r.act.map((a) => a.type).join(','), r.hits.length, c.chargeUsed], ['specialCancel,move', 0, false]);
});

test('(7) killed during prep never attacks; no pending attack survives the chef going down', () => {
  const { run, ch } = runOn(54);
  const e = spawn(run, 'chili_artillery', 0.5, 0.5, 1);
  e.atk = 'aim';
  resolveVolley(run, ch, normal(1));
  assert.ok(e.dead);
  const r = turn(run, ch);
  assert.deepEqual([r.act.length, r.hits.length, run.chef.hp], [0, 0, 20]);
  // chef dies to the first shot: the second shooter does not hit, and its state is not left pending
  const t2 = runOn(94);
  t2.run.chef.hp = 1;
  const a = spawn(t2.run, 'sauce_bomber', 0.5, 0.3, 50);
  const b = spawn(t2.run, 'sauce_bomber', 0.5, 0.7, 50);
  a.atk = b.atk = 'aim';
  const r2 = turn(t2.run, t2.ch);
  assert.equal(r2.hits.length, 1);
  assert.ok(r2.con.some((x) => x.type === 'chefDown'));
  assert.deepEqual([a.atk, b.atk], ['rest', 'rest'], 'no shot is replayed after a revive');
  assert.equal(t2.run.chef.hp, 0);
});

test('(8) auto-targeting: ready shooters / divers / chargers count as threats; resting ones do not; ties stay deterministic', () => {
  const { run, ch } = runOn(94);
  const far = spawn(run, 'sauce', 0.55, 0.2, 50); // walker, not a threat next move
  const shooter = spawn(run, 'sauce_bomber', 0.5, 0.5, 50);
  shooter.atk = 'aim';
  assert.equal(selectTarget(run).id, shooter.id, 'ready ranged attacker preferred over a non-threatening walker');
  shooter.atk = 'rest';
  assert.equal(threatScore(shooter), 0);
  const near = spawn(run, 'sauce', 0.3, 0.8, 50); // contact next move
  assert.equal(selectTarget(run).id, near.id);
  shooter.atk = 'aim';
  // both threats: existing tie-breakers (speed, then x closer to the chef) decide; deterministic
  assert.equal(selectTarget(run).id, near.id);
  near.dead = true;
  assert.equal(selectTarget(run).id, shooter.id, 'the back-line shooter is never permanently ignored');
  void far;
  // flying diver ready vs walker
  const f = runOn(114);
  const walker = spawn(f.run, 'royal_noodle', 0.6, 0.2, 50);
  const diver = spawn(f.run, 'royal_flying_noodle', 0.4, 0.6, 50);
  diver.atk = 'aim';
  assert.equal(selectTarget(f.run).id, diver.id);
  void walker;
  // taunt still wins among equal threats
  const g = runOn(84);
  const sh = spawn(g.run, 'flying_sesame', 0.4, 0.5, 50);
  sh.atk = 'aim';
  const wrap = makeEnemy(g.run, 'wrap', 0.3, 0.2);
  assert.ok(ENEMIES.wrap.taunt);
  assert.equal(selectTarget(g.run).id, wrap.id);
});

// V1.8-A: the V1.5 Dikenli Önlük / Karşı Saldırı cards are gone. The V1.7 contact rule (reflect only on physical
// hits) is kept behind the reflect hook run.reflectDamage that V1.8-B Spiked Armor will set.
test('(9) reflect hook: V1.8-B spikes reflect ranged shots, dives and charges; shield absorbs a shot', () => {
  const kinds = [
    [14, 'salt_sniper', 0.5, 'aim', true], // V1.8-B Dikenli Zırh: every attack kind that took HP is reflected
    [24, 'flying_mushroom', 0.4, 'aim', true],
  ];
  for (const [lv, type, x, st, reflects] of kinds) {
    const { run, ch } = runOn(lv);
    run.reflectDamage = 1;
    const e = spawn(run, type, x, 0.5, 50);
    e.atk = st;
    const r = turn(run, ch);
    assert.equal(r.con.some((c) => c.type === 'reflect'), reflects, type);
    assert.equal(e.hp, reflects ? 49 : 50);
    assert.ok(!r.con.some((c) => c.type === 'bonusReady'), 'no removed counter-attack card fires');
  }
  const { run, ch } = runOn(44);
  run.reflectDamage = 1;
  const c = spawn(run, 'charging_olive', 0.5, 0.5, 50);
  c.atk = 'aim';
  const r = turn(run, ch);
  assert.ok(r.hits[0].attack === 'charge' && r.con.some((x) => x.type === 'reflect'));
  // shield absorbs a shot: no HP lost -> no counter attack
  const s = runOn(14);
  s.run.chef.shield = 3;
  const sn = spawn(s.run, 'salt_sniper', 0.5, 0.5, 50);
  sn.atk = 'aim';
  const rs = turn(s.run, s.ch);
  assert.deepEqual([rs.hits[0].shield, rs.hits[0].hpLoss, rs.con.some((x) => x.type === 'bonusReady')], [1.1, 0, false]);
  // episode damage multiplier (story L54+) applies to the new attacks through damageChef
  const m = runOn(114);
  assert.ok(m.run.rules?.dmgMult > 1);
  const d = spawn(m.run, 'royal_flying_noodle', 0.4, 0.5, 50);
  let lost = 0;
  for (let i = 0; i < 12; i++) {
    d.atk = 'aim';
    const before = m.run.chef.hp;
    turn(m.run, m.ch);
    lost += before - m.run.chef.hp;
  }
  assert.ok(lost > 12, 'dmgMult carries extra damage exactly like contact');
});

test('(10) resume: V1.6 half battle (no encounterV) keeps V1.6 waves and kill-tip plan; new runs use V1.7 waves', () => {
  const s = stageByLevel(14);
  assert.ok(s.legacyWaves && s.waves.some((w) => w.salt_sniper));
  const fresh = newRunState({ chapter: s, perm: permStats(defaultSave()), seed: 1, runId: 'n' });
  assert.equal(fresh.encounterV, 2);
  assert.equal(wavesFor(s, fresh), s.waves);
  const old = JSON.parse(JSON.stringify(fresh));
  delete old.encounterV;
  migrateRunState(old);
  assert.equal(old.encounterV, 1);
  assert.equal(wavesFor(s, old), s.legacyWaves);
  // the spawner of a V1.6-shaped run (wave 2 of L14) uses the legacy composition, a V1.7 run the new one
  const spawnTypes = (encounterV) => {
    const r = newRunState({ chapter: s, perm: permStats(defaultSave()), seed: 1, runId: `w${encounterV}` });
    r.encounterV = encounterV;
    r.wave = 2;
    return spawnWave(r, s, RNG()).map((e) => e.type).sort();
  };
  assert.deepEqual(spawnTypes(1), ['potato', 'potato', 'potato', 'potato', 'salt']);
  assert.deepEqual(spawnTypes(2), ['potato', 'potato', 'potato', 'potato', 'salt_sniper']);
  // kill tips: old run killing every V1.6 enemy earns the full pool (no loss), V1.7 run the same pool (no double)
  const legacyKills = stagePlan({ ...s, waves: s.legacyWaves });
  const newKills = stagePlan(s);
  const save = defaultSave();
  save.stageProgress.highestUnlocked = 14;
  const finished = (runId, encounterV, kills) => {
    const r = newRunState({ chapter: s, perm: permStats(defaultSave()), seed: 1, runId });
    r.encounterV = encounterV;
    r.stats.killsByType = kills;
    return r;
  };
  const resOld = applyStageResult(save, s, finished('o1', 1, legacyKills), { victory: false });
  const save2 = defaultSave();
  save2.stageProgress.highestUnlocked = 14;
  const resNew = applyStageResult(save2, s, finished('n1', 2, newKills), { victory: false });
  // V1.7 kills counted against the legacy plan would lose the variant share: the plan follows the run version
  const save3 = defaultSave();
  save3.stageProgress.highestUnlocked = 14;
  const mixed = applyStageResult(save3, s, finished('m1', 1, newKills), { victory: false });
  assert.ok(mixed.reward.kills < killTips(s, {}).pool);
  const pool = killTips(s, {}).pool;
  assert.equal(resOld.reward.kills, pool);
  assert.equal(resNew.reward.kills, pool);
});

test('(11) 120-level data validation: counts, finals, recipes, one special per wave, first encounter, HP share, story only', () => {
  const first = {};
  for (const s of STAGES) {
    const waves = s.waves;
    if (s.level <= 10) assert.equal(s.legacyWaves, undefined, `L${s.level} untouched`);
    const cnt = (ws) => ws.reduce((a, w) => a + Object.values(w).reduce((p, q) => p + q, 0), 0);
    if (s.legacyWaves) {
      assert.equal(waves.length, s.legacyWaves.length);
      assert.equal(cnt(waves), cnt(s.legacyWaves), `L${s.level} enemy count`);
      waves.forEach((w, i) => assert.equal(Object.values(w).reduce((a, b) => a + b, 0), Object.values(s.legacyWaves[i]).reduce((a, b) => a + b, 0), `L${s.level} w${i + 1}`));
    }
    for (const [i, w] of waves.entries()) {
      const sp = Object.keys(w).filter((t) => ENEMIES[t]?.attack);
      // V1.8-C: late episodes allow more than one special of the restaurant's own variant per wave (EPISODES.maxSpecial)
      const maxSp = maxSpecialFor(s); // V1.8-D: + wall allowance
      assert.ok(sp.length <= 1 && (sp.length === 0 || (w[sp[0]] >= 1 && w[sp[0]] <= maxSp)), `L${s.level} wave ${i + 1}: max ${maxSp} special`);
      for (const t of sp) {
        const v = V17_ENEMIES.find((x) => x.id === t);
        assert.ok(s.level >= v.level && Math.ceil(s.level / 10) === Math.ceil(v.level / 10), `L${s.level} ${t} in its restaurant`);
        const lw = s.legacyWaves[i];
        assert.equal((lw[v.base] || 0) - (w[v.base] || 0), w[t], 'one-for-one replacement');
        const share = ATTACK_CLASS[ENEMIES[t].attack.kind].hpPct;
        assert.equal(s.balance.hp[t], Math.max(1, Math.round(s.balance.hp[v.base] * share)), `L${s.level} ${t} hp`);
        first[t] ??= { level: s.level, waves: 0 };
        if (first[t].level === s.level) first[t].waves++;
      }
    }
    assert.ok(s.finals.every((f) => !ENEMIES[f].attack), 'finals unchanged');
  }
  for (const v of V17_ENEMIES) assert.deepEqual(first[v.id], { level: v.level, waves: 1 }, `${v.id} first encounter: one enemy at L${v.level}`);
  assert.equal(V17_SCHEDULE.length, 56 + 47); // V1.8-D episode 4 / 8 / 11 pairs: 47 level entries
  // recipe stays reachable: every recipe key still has enough enemies (base + variant) in the waves
  for (const s of STAGES) {
    const have = {};
    for (const [t, n] of Object.entries(stagePlan(s))) if (ENEMIES[t]?.recipe) have[ENEMIES[t].recipe] = (have[ENEMIES[t].recipe] || 0) + n;
    for (const [k, need] of Object.entries(s.recipe)) assert.ok((have[k] || 0) >= need, `L${s.level} recipe ${k}`);
  }
  // alternative modes never get V1.7 enemies
  const modeWaves = [];
  for (const f of CH.families) for (let ep = 1; ep <= 12; ep++) modeWaves.push(...(buildChallenge(f.id, ep, 2, stageByLevel)?.waves || []));
  for (let l = 10; l <= 120; l += 10) modeWaves.push(...(buildBossStage(l, stageByLevel)?.waves || []));
  for (let fl = 1; fl <= 100; fl++) modeWaves.push(...(buildTowerFloor(fl, stageByLevel)?.waves || []));
  for (const id of ['D_boss_kitchen:10,20,30', 'T_tower:3']) modeWaves.push(...(findChapter(id)?.waves || []));
  assert.ok(modeWaves.length > 500);
  assert.ok(modeWaves.every((w) => !Object.keys(w).some((t) => V17_IDS.includes(t))), 'story only');
});

test('(12) TR/EN texts: names and defensive skill descriptions mention the new attacks', () => {
  for (const v of V17_ENEMIES) assert.ok(ENEMIES[v.id].name === v.tr || ENEMIES[v.id].name === v.en);
  // V1.8-A: the V1.5 defensive card texts were removed with the old ability system (no stale card text remains)
  const gs = readFileSync(new URL('../../src/scenes/GameScene.js', import.meta.url), 'utf8');
  for (const s of ["T('Nişan alıyor!', 'Taking aim!')", "T('Dalışa hazırlanıyor!', 'Preparing to dive!')", "T('Hücuma hazırlanıyor!', 'Preparing to charge!')", "T('Hazırlık bozuldu!', 'Attack cancelled!')", "T('Dinleniyor', 'Resting')"]) assert.ok(gs.includes(s), s);
});
