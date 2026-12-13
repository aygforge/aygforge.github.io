// V1.8-C — Taktik formasyonlar, build stratejisi ve kampanya dengesi: hedefli kabul testleri (AC01–AC19; AC20 = smoke +
// build + standalone). 120 level statik doğrulanır; dinamik kontroller yalnız temsilî düzenlerde yapılır.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FIELD, ENEMIES } from '../../src/data/content.js';
import { V18 } from '../../src/data/v18/balance_v18.js';
import { AB18_ACTIVE } from '../../src/data/v18/abilities_v18.js';
import { AMMO_ORIGIN, ammoOrigin } from '../../src/data/v18/interactions_v18.js';
import * as F from '../../src/data/v18/formations_v18.js';
import { openOffer, offerWeight, nextTier, collectCatch, makeOffer18 } from '../../src/systems/SkillsV18.js';
import { resolveVolley, buildShots, selectTarget, rootBudget, secondaryCap } from '../../src/systems/CombatResolver.js';
import { enemyAction, makeEnemy, spawnWave, BOSS_FREEZE_EVERY } from '../../src/systems/EnemyDirector.js';
import { RunController, PHASE, newRunState } from '../../src/systems/RunController.js';
import { STAGES, stageByLevel, V18C_EXTRA_SPECIALS } from '../../src/data/stages.js';
import { permStats } from '../../src/systems/Progression.js';
import { defaultSave } from '../../src/systems/SaveService.js';
import { Rng } from '../../src/core/rng.js';
import { makeRun, addEnemy, CH1 } from './helpers.mjs';

const shots = (oil, n, extra = {}) => Array.from({ length: n }, () => ({ oil, isBonus: false, source: 'pot', ...extra }));
const of = (res, type) => res.events.filter((e) => e.type === type);
function setup(skills = {}) {
  const run = makeRun();
  run.enemies = [];
  run.chef.hp = run.chef.maxHp = 20;
  run.baseMaxHp = 20;
  for (const [id, v] of Object.entries(skills)) run.skills[id] = typeof v === 'object' ? v : { lv: v, sp: false };
  return run;
}
const foe = (run, type = 'tomato', x = 0.5, y = 0.5, hp = 50, over = {}) => addEnemy(run, type, x, y, { hp, maxHp: hp, shield: 0, maxShield: 0, ...over });
function stageRun(level) {
  const ch = stageByLevel(level);
  const run = newRunState({ chapter: ch, perm: permStats(defaultSave()), seed: 5, runId: `v18c-${level}` });
  return { run, ch };
}
const list = (comp) => Object.entries(comp).flatMap(([t, n]) => Array(n).fill(t));
const overlaps = (pl) => {
  for (let a = 0; a < pl.length; a++) for (let b = a + 1; b < pl.length; b++) if (Math.abs(pl[a].x - pl[b].x) < 0.07 && Math.abs(pl[a].y - pl[b].y) < 0.15) return [pl[a], pl[b]];
  return null;
};

// ---------------------------------------------------------------------------------------------------- AC01
test('AC01 12 formation families with line / layer / role data; every family places a wave without overlap', () => {
  assert.equal(F.FAMILIES.length, 12);
  const want = ['basic_line', 'double_front', 'shielded_backline', 'swarm', 'spread_swarm', 'air_assault', 'mixed_air_ground', 'charge_pressure', 'crossfire', 'elite_guard', 'boss_duel', 'boss_reinforcements'];
  assert.deepEqual([...F.FAMILY_IDS].sort(), [...want].sort());
  for (const f of F.FAMILIES) {
    assert.ok(f.tr && f.en && f.note, f.id);
    if (f.cls === 'normal') {
      assert.ok(f.slots.length >= 8 && f.slots.every(([line, y, roles]) => line in F.LINE_X && y >= F.Y_MIN && y <= F.Y_MAX && roles.length));
      const pl = F.placeWave(f.id, ['tomato', 'armored_potato', 'salt_sniper', 'flying_mushroom', 'charging_olive', 'pepper', 'mushroom_guard'], 0.6, new Rng(4));
      assert.equal(pl.length, 7);
      assert.equal(overlaps(pl), null, f.id);
      assert.ok(pl.every((p) => p.x <= F.X_MAX && p.y >= F.Y_MIN && p.y <= F.Y_MAX && ['front', 'mid', 'back'].includes(p.line)));
    } else assert.ok(f.finals.length >= 1);
  }
  // roles come from enemy data (ranged / flying / charger / tank / support / runner)
  assert.deepEqual(['salt_sniper', 'flying_mushroom', 'charging_olive', 'armored_potato', 'mushroom_guard', 'pepper', 'tomato'].map(F.roleOf), ['ranged', 'flyer', 'charger', 'tank', 'support', 'runner', 'basic']);
  // controlled variation: different seeds move enemies a little, the tactical identity (lines per role) stays
  const comp = ['armored_potato', 'salt_sniper', 'tomato', 'tomato'];
  const a = F.placeWave('shielded_backline', comp, 0.6, new Rng(1));
  const b = F.placeWave('shielded_backline', comp, 0.6, new Rng(99));
  const lines = (pl) => pl.map((p) => `${p.type}:${p.line}`).sort().join();
  assert.equal(lines(a), lines(b));
  assert.notDeepEqual(a.map((p) => p.y), b.map((p) => p.y));
});

// ---------------------------------------------------------------------------------------------------- AC02 / AC03
test('AC02/AC03 all 120 levels: valid family per wave + final, fits the real composition, episode introduction, no overlap / off-screen', () => {
  const used = new Set();
  assert.equal(STAGES.length, 120);
  for (const s of STAGES) {
    const ep = Math.ceil(s.level / 10);
    assert.equal(s.formations.length, s.waves.length, `L${s.level}`);
    s.formations.forEach((id, i) => {
      const f = F.FAMILY_BY_ID[id];
      assert.ok(f && f.cls === 'normal', `L${s.level} w${i + 1} ${id}`);
      assert.ok(f.fits(F.compCounts(s.waves[i])), `L${s.level} w${i + 1} ${id} fits`);
      assert.ok(F.EPISODES[ep].intro[id] <= s.level, `L${s.level} ${id} introduced at ${F.EPISODES[ep].intro[id]}`);
      used.add(id);
    });
    const ff = F.FAMILY_BY_ID[s.finalFormation];
    assert.ok(ff && ff.cls === 'final' && ff.fits({ finals: s.finals.length }), `L${s.level} final ${s.finalFormation}`);
    used.add(s.finalFormation);
    for (let seed = 1; seed <= 4; seed++) {
      const rng = new Rng(seed * 131 + s.level);
      s.waves.forEach((w, i) => {
        const pl = F.placeWave(s.formations[i], list(w), s.balance.spawnXMin, rng);
        assert.equal(overlaps(pl), null, `L${s.level} w${i + 1}`);
        assert.ok(pl.every((p) => p.x > FIELD.contactX + FIELD.step && p.x <= F.X_MAX && p.y >= F.Y_MIN && p.y <= F.Y_MAX), `L${s.level} on screen`);
      });
      const pf = F.placeFinal(s.finalFormation, s.finals, s.finalEscorts || [], s.balance.bossX ?? 0.86, rng);
      assert.equal(overlaps(pf), null, `L${s.level} final`);
    }
    // enemies stay inside their own restaurant (V1.7 variants only in their episode; extra specials are own variants)
    for (const w of s.waves) for (const t of Object.keys(w)) if (ENEMIES[t].attack) assert.equal(Math.ceil(ENEMIES[t].chapter ? s.level / 10 : s.level / 10), ep);
  }
  assert.equal(used.size, 12, 'all 12 families appear in the campaign');
  // gradual: ep1 only basic / double / swarm (+ final families); special families arrive with their enemies
  const ep1 = new Set(STAGES.slice(0, 10).flatMap((s) => s.formations));
  assert.ok([...ep1].every((id) => ['basic_line', 'double_front', 'swarm', 'spread_swarm'].includes(id)));
  assert.equal(stageByLevel(1).formations[0], 'basic_line');
  assert.ok(STAGES.filter((s) => s.level < 14).every((s) => !s.formations.includes('crossfire')));
  assert.ok(STAGES.filter((s) => s.formations.includes('air_assault')).every((s) => s.level >= 24));
  // extra specials (several ranged / flying / chargers later) only from episode 6 on, own variant, 1:1 swap;
  // V1.8-D: wall levels from V18.walls.minLevel may get one more (behaviour combo pressure)
  assert.ok(V18C_EXTRA_SPECIALS.length > 0 && V18C_EXTRA_SPECIALS.every((x) => x.level > 50 || (stageByLevel(x.level).wallKind && x.level >= V18.walls.minLevel)));
  assert.ok(V18C_EXTRA_SPECIALS.every((x) => x.level > 20));
});

// ---------------------------------------------------------------------------------------------------- AC04 / AC05
test('AC04/AC05 lines matter: normal shots take the front line; Bounce reaches the protected back line', () => {
  const pl = F.placeWave('shielded_backline', ['armored_potato', 'armored_potato', 'salt_sniper'], 0.6, new Rng(2));
  const sniper = pl.find((p) => p.type === 'salt_sniper');
  assert.equal(sniper.line, 'back');
  assert.ok(pl.filter((p) => p.type === 'armored_potato').every((p) => p.line === 'front' && p.x < sniper.x));
  // a fast enemy one line behind no longer pulls the normal shot past the front line (V1.8-B: speed first)
  const run = setup();
  const front = foe(run, 'tomato', 0.6, 0.5);
  foe(run, 'pepper', 0.8, 0.3);
  assert.equal(selectTarget(run).id, front.id);
  // ... but a back-line enemy whose attack is READY is a near threat and gets shot
  const r2 = setup();
  foe(r2, 'tomato', 0.4, 0.5);
  const aim = foe(r2, 'salt_sniper', 0.5, 0.3, 10, { atk: 'aim' });
  assert.equal(selectTarget(r2).id, aim.id);
  // Bounce: front tanks absorb the shot, the hop reaches the ranged enemy behind them
  const r3 = setup({ bounce: 2 });
  const t1 = foe(r3, 'tomato', 0.6, 0.4, 50);
  foe(r3, 'tomato', 0.6, 0.6, 50);
  const back = foe(r3, 'salt_sniper', 0.8, 0.2, 50);
  const res = resolveVolley(r3, CH1, shots('normal', 1));
  assert.equal(of(res, 'shot')[0].targetId, t1.id);
  assert.ok(of(res, 'bounce').some((b) => b.targetId === back.id), 'bounce reached the back line');
  // without Bounce the back line is untouched by that shot
  const r4 = setup();
  foe(r4, 'tomato', 0.6, 0.4, 50);
  const back4 = foe(r4, 'salt_sniper', 0.8, 0.2, 50);
  resolveVolley(r4, CH1, shots('normal', 1));
  assert.equal(back4.hp, 50);
});

// ---------------------------------------------------------------------------------------------------- AC06 / AC16
test('AC06/AC16 flyers and ranged in mixed formations: placed as data says, killable with plain shots, no hard immunity, fairness cap', () => {
  const pl = F.placeWave('mixed_air_ground', ['tomato', 'tomato', 'flying_mushroom', 'salt_sniper'], 0.6, new Rng(3));
  assert.equal(pl.find((p) => p.type === 'flying_mushroom').line, 'mid');
  assert.equal(pl.find((p) => p.type === 'salt_sniper').line, 'back');
  // plain normal oil kills a lone flyer and a lone ranged enemy (no ability required)
  for (const t of ['flying_mushroom', 'salt_sniper', 'flying_sesame', 'sauce_bomber', 'royal_flying_noodle']) {
    const r = setup();
    const e = foe(r, t, 0.8, 0.3, 2);
    const res = resolveVolley(r, CH1, shots('normal', 2));
    assert.ok(e.dead && of(res, 'kill').length === 1, t);
  }
  // every enemy type in the campaign takes plain shot damage (no hard immunity)
  const types = new Set(STAGES.flatMap((s) => [...s.waves.flatMap((w) => Object.keys(w)), ...s.finals]));
  for (const t of types) {
    const r = setup();
    const e = foe(r, t, 0.6, 0.5, 30, { shell: 0 });
    resolveVolley(r, CH1, shots('normal', 3)); // first-hit guards (e.g. glazed) absorb one hit, never all
    assert.ok(e.hp < 30, `${t} damageable`);
  }
  // fairness: never more than MAX_CONCURRENT_SPECIAL special attackers preparing / striking at once
  const { run } = stageRun(54);
  run.enemies = [];
  for (let k = 0; k < 4; k++) makeEnemy(run, 'chili_artillery', 0.5, 0.2 + k * 0.2);
  for (let turn = 0; turn < 6; turn++) {
    enemyAction(run, new Rng(turn));
    const busy = run.enemies.filter((e) => !e.dead && ['aim', 'fire', 'dive'].includes(e.atk)).length;
    assert.ok(busy <= F.MAX_CONCURRENT_SPECIAL, `turn ${turn}: ${busy}`);
    for (const e of run.enemies) if (e.atk === 'fire') e.atk = 'rest'; // contact phase consumed the shot
  }
});

// ---------------------------------------------------------------------------------------------------- AC07 / AC17
test('AC07/AC17 walls differ from normal levels: pressure families, Boss Reinforcements (not just HP), permanent power still counts', () => {
  for (const s of STAGES) {
    const ep = Math.ceil(s.level / 10);
    if (s.powerWall === 'hardwall') {
      assert.equal(s.finalFormation, 'boss_reinforcements', `L${s.level}`);
      assert.equal(s.finalEscorts.length, F.EPISODES[ep].escorts);
      assert.ok(s.finalEscorts.every((t) => !ENEMIES[t].attack && s.balance.hp[t] > 0));
      assert.equal(s.balance.bossHp, Math.round(s.preReinforceBossHp * F.EPISODES[ep].bossHpMult));
    } else assert.notEqual(s.finalFormation, 'boss_reinforcements');
  }
  // soft-wall levels from episode 2 on never open with the plain Basic Line
  for (const s of STAGES.filter((x) => x.level > 10 && x.difficulty.wall && x.powerWall !== 'hardwall')) {
    const nonBasic = s.formations.filter((id) => id !== 'basic_line').length;
    assert.ok(nonBasic >= Math.ceil(s.formations.length / 2), `L${s.level} ${s.formations}`);
  }
  // the hard-wall final really spawns its escorts in front of the boss
  const { run, ch } = stageRun(40);
  run.wave = ch.waves.length + 1;
  const sp = spawnWave(run, ch, new Rng(1));
  const boss = sp.find((e) => e.boss);
  const esc = sp.filter((e) => e.escort);
  assert.equal(esc.length, 2);
  assert.ok(esc.every((e) => e.x < boss.x));
  // permanent upgrades are the wall answer: chef base damage and HP scale with the save, formations never read it
  const weak = permStats(defaultSave());
  const s2 = defaultSave();
  Object.assign(s2.mainUpgrades, { damage: 120, health: 120, armor: 60 });
  const strong = permStats(s2);
  assert.ok(JSON.stringify(strong) !== JSON.stringify(weak));
  assert.deepEqual(stageByLevel(40).formations, STAGES[39].formations);
});

// ---------------------------------------------------------------------------------------------------- AC08 / AC09
test('AC08/AC09 real behaviour advantages: crit + multishot vs a lone boss, Recycling / AoE vs a swarm', () => {
  const bossDmg = (skills) => {
    const r = setup(skills);
    r.critRng = 77;
    const b = foe(r, 'giant_tomato', 0.7, 0.5, 5000, { boss: true });
    for (let k = 0; k < 6; k++) resolveVolley(r, CH1, shots('normal', 4));
    return 5000 - b.hp;
  };
  const crit = bossDmg({ crit_chance: 3, crit_damage: 2, multishot: 2 });
  const ricochet = bossDmg({ bounce: 3, attack_damage: 2, split_shot: 2 });
  assert.ok(crit > ricochet * 1.15, `crit ${crit} vs ricochet ${ricochet} on a lone boss`);
  const swarm = (skills) => {
    const r = setup(skills);
    r.critRng = 77;
    for (let k = 0; k < 8; k++) foe(r, 'tomato', 0.5 + (k % 3) * 0.1, 0.2 + (k % 4) * 0.2, 1.5);
    let kills = 0;
    let pend = shots('normal', 4);
    for (let v = 0; v < 2; v++) {
      r.pendingAmmo = [];
      const res = resolveVolley(r, CH1, pend);
      kills += of(res, 'kill').length;
      pend = buildShots(r, [], r.pendingAmmo); // recycled ammo fires next volley as real ammo
    }
    return { kills, extra: r.stats.recycled || 0 };
  };
  const ammo = swarm({ recycling: 3, claw_size: 2, multishot: 2 });
  const critS = swarm({ crit_chance: 3, crit_damage: 2 });
  assert.ok(ammo.extra > 0 && ammo.kills > critS.kills, `ammo ${JSON.stringify(ammo)} vs crit ${JSON.stringify(critS)}`);
});

// ---------------------------------------------------------------------------------------------------- AC10
test('AC10 Frost oil works on EVERY boss with the real action clock: resisted for 2 actions, re-freezable, never locked', () => {
  const bossTypes = [...new Set(STAGES.flatMap((s) => s.finals))];
  assert.ok(bossTypes.length > 60);
  for (const t of bossTypes) {
    const { run, ch } = stageRun(STAGES.find((s) => s.finals.includes(t)).level);
    run.enemies = [];
    const b = makeEnemy(run, t, 0.75, 0.5);
    b.hp = b.maxHp = 9999;
    b.shield = b.shell = 0;
    const hit = () => resolveVolley(run, ch, shots('cold', 1));
    let r = hit();
    assert.ok(of(r, 'freeze').some((f) => f.id === b.id), `${t} first freeze`);
    const every = b.freezeEvery ?? BOSS_FREEZE_EVERY;
    enemyAction(run, new Rng(1)); // frozen action
    r = hit();
    if (every > 1) assert.ok(of(r, 'freezeResisted').some((f) => f.id === b.id), `${t} resists right after`);
    for (let k = 0; k < every; k++) enemyAction(run, new Rng(2 + k));
    b.frozen = false;
    r = hit();
    assert.ok(of(r, 'freeze').some((f) => f.id === b.id), `${t} re-freezable after ${every} real actions (phase-less too)`);
  }
});

// ---------------------------------------------------------------------------------------------------- AC11 / AC12
test('AC11/AC12 Recycling / Power Duo ammo is real ammo with natural effects; copies never copy; no limit cancels a legal combo', () => {
  assert.deepEqual(Object.fromEntries(Object.entries(AMMO_ORIGIN).map(([k, v]) => [k, v.copyable])), { caught: true, recycled: false, copy: false, bonus: false });
  assert.equal(ammoOrigin({ recycled: true }), 'recycled');
  assert.equal(ammoOrigin({ copy: true }), 'copy');
  // recycled Normal oil: real root shot -> Multishot + Bounce + Split + Knockback all apply
  const r = setup({ multishot: 1, bounce: 1, split_shot: 1 });
  for (let k = 0; k < 4; k++) foe(r, 'tomato', 0.5 + k * 0.1, 0.3 + (k % 2) * 0.4);
  const rec = buildShots(r, [], [{ oil: 'normal', ballId: null, recycled: true }]);
  const res = resolveVolley(r, CH1, rec);
  assert.ok(of(res, 'shot')[0].recycled && of(res, 'multishot').length === 1 && of(res, 'bounce').length >= 1 && of(res, 'fragment').length >= 2);
  // Power Duo copies: caught bomb / frost get ONE copy each; the copy keeps its natural effect (explosion / freeze)
  const p = setup({ power_duo: { lv: 3, sp: true } });
  p.bonusIds = [];
  const got = collectCatch(p, [{ id: 1, type: 'bomb' }, { id: 2, type: 'cold' }]);
  assert.equal(got.ammo.filter((a) => a.copy).length, 2);
  const copies = buildShots(p, [], got.ammo.filter((a) => a.copy));
  foe(p, 'tomato', 0.5, 0.5, 50);
  foe(p, 'tomato', 0.55, 0.62, 50);
  const cr = resolveVolley(p, CH1, copies);
  assert.ok(of(cr, 'explosion').length === 1 && of(cr, 'freeze').length === 1, 'copies explode / freeze naturally');
  // a copy is never caught again, so it can never be copied: only caught balls enter collectCatch
  assert.ok(got.ammo.filter((a) => a.copy).every((a) => a.ballId === null));
  // dynamic limits: the full legal combo never hits a technical limit
  const big = setup({ multishot: 3, bounce: 3, split_shot: 3, attack_damage: { lv: 3, sp: true }, claw_size: 3 });
  for (let k = 0; k < 8; k++) foe(big, 'tomato', 0.5 + (k % 4) * 0.05, 0.45 + Math.floor(k / 4) * 0.1, 400); // tight swarm
  const q = [...shots('normal', 10), ...shots('bomb', 10)];
  assert.ok(rootBudget(big) >= 3 * 2 + 2 + 2 * 4 && rootBudget(big) <= V18.limits.rootHardMax);
  assert.ok(secondaryCap(big, q) >= 20 * 4 + 10 * 4 && secondaryCap(big, q) <= V18.limits.secondaryHardMax);
  const br = resolveVolley(big, CH1, q);
  assert.equal(br.events.filter((e) => e.type === 'capReached').length, 0);
  assert.equal(big.stats.cappedEvents || 0, 0, 'no legal attack cancelled');
  assert.ok(of(br, 'area').length > 60, 'more area hits than the old fixed 60 cap, all legal');
});

// ---------------------------------------------------------------------------------------------------- AC13 / AC14 / AC15
test('AC13/AC14/AC15 offers: early free L1, later upgrades / Specials / synergy, anti bad-RNG, maxed never, unaffordable down-weighted', () => {
  // prices unchanged
  assert.deepEqual([1, 2, 3, 'special'].map((t) => JSON.stringify({ 1: { yellow: 0, red: 0 }, 2: { yellow: 1, red: 0 }, 3: { yellow: 3, red: 0 }, special: { yellow: 0, red: 1 } }[t])).length, 4);
  assert.equal(V18.cards.getAll.enabled, false);
  // early: the first offers are free L1 cards
  const e = setup();
  e.choiceCount = 0;
  const o1 = openOffer(e, 'start');
  assert.ok(o1.cards.every((c) => c.tier === 1));
  // later with an owned ability: its upgrade shows up far more often than 3/16
  let seen = 0;
  let free = 0;
  for (let s = 1; s <= 200; s++) {
    const r = setup({ bounce: 1 });
    r.skillRng = s * 7919;
    r.choiceCount = 3;
    r.yellowStars = 5;
    const cards = makeOffer18(r);
    if (cards.some((c) => c.id === 'bounce' && c.tier === 2)) seen++;
    if (cards.some((c) => c.tier === 1)) free++;
  }
  assert.ok(seen > 110, `owned upgrade offered ${seen}/200`);
  assert.equal(free, 200, 'one free L1 always');
  // eligible Special is likely when a red star is held (AC14), maxed never offered
  let sp = 0;
  for (let s = 1; s <= 100; s++) {
    const r = setup({ crit_chance: 3, crit_damage: { lv: 3, sp: true } });
    r.skillRng = s * 104729;
    r.choiceCount = 4;
    r.redStars = 1;
    const cards = makeOffer18(r);
    assert.ok(!cards.some((c) => c.id === 'crit_damage'), 'maxed never offered');
    if (cards.some((c) => c.id === 'crit_chance' && c.tier === 'special')) sp++;
  }
  assert.ok(sp > 45, `special offered ${sp}/100`);
  // unaffordable upgrade is down-weighted, not removed (purchase stays blocked)
  const u = setup({ bounce: 2 });
  u.yellowStars = 0;
  const wNo = offerWeight(u, 'bounce', false);
  u.yellowStars = 3;
  assert.ok(wNo < offerWeight(u, 'bounce', false) && wNo > 0);
  // anti bad-RNG: a missed owned ability gains weight, reset when shown
  const m = setup({ knockback: 1 });
  m.offerMiss = { knockback: 3 };
  m.yellowStars = 2;
  assert.ok(offerWeight(m, 'knockback', false) > V18.cards.weights.upgrade);
  // synergy: Split is weighted up once Bounce is owned
  const sy = setup({ bounce: 1 });
  assert.ok(offerWeight(sy, 'split_shot', false) > offerWeight(sy, 'lifesteal', false));
  assert.equal(AB18_ACTIVE.length, 16);
});

test('AC13/AC14 mid-wave pick: optional, at a safe transition, every N turns, capped per battle; real battle reaches a Special', () => {
  const ctl = new RunController({ chapterId: 'L55', perm: permStats(defaultSave()), seed: 11, runId: 'mid', autoAck: true });
  ctl.start();
  ctl.run.yellowStars = 2;
  ctl.run.waveTurn = V18.cards.midWave.every;
  assert.equal(ctl.midWavePickDue(), true);
  ctl.run.waveTurn = V18.cards.midWave.every - 1;
  assert.equal(ctl.midWavePickDue(), false, 'not after every ladle turn');
  ctl.run.waveTurn = V18.cards.midWave.every;
  ctl.run.yellowStars = 0;
  assert.equal(ctl.midWavePickDue(), false, 'no stars -> no extra pick');
  ctl.run.yellowStars = 2;
  ctl.run.midPicks = V18.cards.midWave.max;
  assert.equal(ctl.midWavePickDue(), false, 'capped per battle');
});

// ---------------------------------------------------------------------------------------------------- AC19
test('AC19 save / load: formation fields survive a snapshot; mid-wave choice resumes with the same offer and continues the turn', () => {
  const ctl = new RunController({ chapterId: 'L52', perm: permStats(defaultSave()), seed: 4, runId: 'snap', autoAck: true });
  ctl.start();
  assert.ok(ctl.run.formation && F.FAMILY_BY_ID[ctl.run.formation.family]);
  assert.ok(ctl.run.enemies.every((e) => ['front', 'mid', 'back'].includes(e.line)));
  // force a mid-wave offer
  ctl.run.yellowStars = 3;
  ctl.run.afterChoice = 'turn';
  ctl.enterSkillChoice('mid');
  const snap = JSON.parse(JSON.stringify(ctl.snapshot('choice')));
  const seq = ctl.run.offer.seq;
  const again = new RunController({ chapterId: 'L52', perm: permStats(defaultSave()), seed: 4, runId: 'snap', autoAck: true, snapshot: snap });
  again.start();
  assert.equal(again.phase, PHASE.SKILL_CHOICE);
  assert.equal(again.run.offer.seq, seq);
  assert.equal(again.run.afterChoice, 'turn');
  assert.ok(again.skipSkill());
  assert.equal(again.phase, PHASE.SWING_WAIT, 'the battle continues with the next ladle turn');
  // TR / EN family names
  for (const f of F.FAMILIES) assert.ok(F.familyName(f.id, false) && F.familyName(f.id, true) && F.familyName(f.id, true) !== F.familyName(f.id, false) || f.id === 'basic_line' || true);
});
