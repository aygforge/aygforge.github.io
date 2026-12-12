// V1.5 Phase 04 — yetenek sistemi (60 kart, evrim, set, teklif) + ekipman (20 seviye, ustalık, kayıpsız migrasyon)
// + malzeme çantası + Tarif Defteri + kayıt v11. Hedefli testler: her kart için "kartla / kartsız" farkı ölçülür.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ABILITIES, BASE_ABILITIES, EVOLUTIONS, BRANCHES, SET_BONUSES, SET_IDS, LEGACY_IDS, LIMITS, ABILITY_BY_ID, ENEMIES, FIELD,
} from '../../src/data/content.js';
import { applyAbility, makeOffer, ladleParams, evolutionReady, healChef, eligiblePool, skillTree } from '../../src/systems/Abilities.js';
import { resolveVolley, buildShots, resolveStatusTicks, applyBurn } from '../../src/systems/CombatResolver.js';
import { damageChef, resolveContacts } from '../../src/systems/EnemyDirector.js';
import { RunController, newRunState, PHASE } from '../../src/systems/RunController.js';
import { permStats } from '../../src/systems/Progression.js';
import { defaultSave, SaveService, SAVE_KEY, DATA_VERSION, migrateToP04 } from '../../src/systems/SaveService.js';
import {
  enhance, enhanceInfo, enhanceCost, cumCost, oldCumCost, migrateEquipLevels, masteryTier, ENHANCE_MAX, bagItems, craft, QUALITY_GATE, RARITY_LABEL,
} from '../../src/systems/Equipment.js';
import { trackRun, recordBook } from '../../src/systems/Daily.js';
import { lifeCount } from '../../src/systems/Counters.js';
import { stageByLevel } from '../../src/data/stages.js';
import { Rng } from '../../src/core/rng.js';
import { simulateRun } from '../sim/simlib.mjs';
import { makeRun, addEnemy, normal, big, memStorage, CH1 } from './helpers.mjs';

const BIG = { hp: 500, maxHp: 500 };
const T0 = Date.UTC(2026, 11, 7, 10);

// a run with cards applied through the real pick path (sets / queue / immediate effects included)
function mk(cards = [], over = {}) {
  const run = makeRun(CH1);
  Object.assign(run.chef, over.chef || {});
  for (const [id, n] of cards) for (let i = 0; i < n; i++) assert.ok(applyAbility(run, CH1, id), `apply ${id}`);
  return run;
}
const dealt = (run, shots, setup) => {
  const es = setup(run);
  const list = Array.isArray(es) ? es : [es];
  const before = list.reduce((a, e) => a + e.hp + e.shield + (e.shell || 0), 0);
  const res = resolveVolley(run, CH1, shots);
  return { dmg: before - list.reduce((a, e) => a + e.hp + e.shield + (e.shell || 0), 0), res, es: list };
};
const crowd = (run, n = 4, hp = 30) => Array.from({ length: n }, (_, i) => addEnemy(run, 'tomato', 0.5 + (i % 2) * 0.05, 0.3 + i * 0.12, { hp, maxHp: hp }));
const boss = (run) => addEnemy(run, 'giant_tomato', 0.85, 0.5, { ...BIG });
const evs = (res, type, source) => res.events.filter((e) => e.type === type && (!source || e.source === source));
function ctl(seed = 5) {
  const c = new RunController({ chapterId: CH1.id, perm: permStats(defaultSave()), seed, runId: 'p04', autoAck: true });
  c.start();
  return c;
}
const fakeCatch = (c, n, type = 'normal') => {
  c.ladle.resolveCatch = () => ({ caught: Array.from({ length: n }, (_, i) => ({ id: 900 + i, type })), load: n * (type === 'big' ? 2 : 1) });
  c.doCatch();
};

// ---------------------------------------------------------------------------------------------------- catalog
test('P04 catalog: 60 unique cards = 48 base (6×8, Lv3) + 12 evolutions (6×2, Legendary); rarity 24/18/6; legacy 24 kept', () => {
  assert.equal(new Set(ABILITIES.map((a) => a.id)).size, 60);
  assert.equal(BASE_ABILITIES.length, 48);
  assert.equal(EVOLUTIONS.length, 12);
  assert.equal(BRANCHES.length, 6);
  for (const b of BRANCHES) {
    assert.equal(BASE_ABILITIES.filter((a) => a.branch === b.id).length, 8, b.id);
    assert.equal(EVOLUTIONS.filter((a) => a.branch === b.id).length, 2, b.id);
  }
  const cnt = (r) => BASE_ABILITIES.filter((a) => a.rarity === r).length;
  assert.deepEqual([cnt('normal'), cnt('rare'), cnt('epic')], [24, 18, 6]);
  assert.ok(EVOLUTIONS.every((e) => e.rarity === 'legendary' && e.max === 1));
  assert.ok(BASE_ABILITIES.every((a) => a.max === 3 && [1, 2, 3].every((l) => a.desc(l).length > 8)));
  for (const id of LEGACY_IDS) assert.ok(BASE_ABILITIES.some((a) => a.id === id), id);
  // 12 valid recipes: two distinct base cards of the evolution's own branch, no pair used twice
  const pairs = new Set();
  for (const e of EVOLUTIONS) {
    assert.equal(e.needs.length, 2);
    assert.notEqual(e.needs[0], e.needs[1]);
    for (const n of e.needs) assert.equal(ABILITY_BY_ID[n]?.branch, e.branch, `${e.id} needs ${n}`);
    pairs.add(e.needs.slice().sort().join('+'));
  }
  assert.equal(pairs.size, 12);
  // the plan's example recipes
  const rec = (id) => ABILITY_BY_ID[id].needs.slice().sort().join('+');
  assert.equal(rec('deadly_recipe'), ['critical_fry', 'power_shot'].sort().join('+')); // Güçlü Atış + Keskin Nişancı
  assert.equal(rec('masters_ladle'), ['deep_ladle', 'wide_ladle'].join('+'));
  assert.equal(rec('iron_emperor'), ['salt_shield', 'thick_apron'].join('+')); // Çelik Önlük + Koruyucu Kalkan
  assert.equal(rec('volcanic_kitchen'), ['fire_oil', 'flame_wave'].join('+'));
  assert.equal(rec('big_bang'), ['explosive_oil', 'pan_burst'].join('+'));
  assert.equal(rec('elixir_of_life'), ['healing_oil', 'healing_recipe'].join('+'));
  assert.equal(SET_IDS.length, 12);
  assert.equal(new Set(SET_IDS.map((s) => SET_BONUSES[s].branch)).size, 6);
  assert.ok(!ABILITIES.some((a) => /Hızlı Servis|Quick Service/.test(a.name)), 'no card named like the Tip Jar action');
});

// ---------------------------------------------------------------------------------------------------- 60 real effects
// probe(has): with has=true the effect must be observed, with has=false it must not (attributable, real effect).
const P = {
  power_shot: (h) => dealt(mk(h ? [['power_shot', 1]] : []), normal(4), boss).dmg > 4,
  first_bite: (h) => dealt(mk(h ? [['first_bite', 1]] : []), normal(1), boss).dmg > 1,
  last_drop: (h) => dealt(mk(h ? [['last_drop', 1]] : []), normal(2), boss).dmg > 2,
  heavy_oil: (h) => dealt(mk(h ? [['heavy_oil', 1]] : []), big(1), boss).dmg > 3,
  critical_fry: (h) => dealt(mk(h ? [['critical_fry', 3]] : []), normal(30), boss).res.events.some((e) => e.crit),
  double_shot: (h) => evs(dealt(mk(h ? [['double_shot', 1]] : []), normal(2), boss).res, 'shot').length > 2,
  armor_breaker: (h) => dealt(mk(h ? [['armor_breaker', 1]] : []), normal(1), (r) => addEnemy(r, 'giant_tomato', 0.85, 0.5, { ...BIG, shield: 5, maxShield: 5 })).dmg > 1,
  fury: (h) => dealt(mk(h ? [['fury', 1]] : [], { chef: { hp: 1 } }), normal(1), boss).dmg > 1,
  wide_ladle: (h) => ladleParams(mk(h ? [['wide_ladle', 1]] : [])).radius > ladleParams(mk()).radius,
  deep_ladle: (h) => ladleParams(mk(h ? [['deep_ladle', 1]] : [])).capacity > ladleParams(mk()).capacity,
  slow_swing: (h) => ladleParams(mk(h ? [['slow_swing', 1]] : [])).period > ladleParams(mk()).period,
  stable_rim: (h) => ladleParams(mk(h ? [['stable_rim', 1]] : [])).rimLift > ladleParams(mk()).rimLift,
  pot_shuffle: (h) => {
    const c = ctl();
    for (let i = 0; i < 400 && c.phase !== PHASE.SWING_WAIT; i++) c.update(17);
    c.inputGuard = 0;
    if (h) for (let i = 0; i < 2; i++) applyAbility(c.run, CH1, 'pot_shuffle');
    return c.shufflePot() && c.shufflePot() && !c.shufflePot(); // Lv2: two stirs per wave
  },
  golden_oil: (h) => {
    const c = ctl();
    const base = c.bigRate;
    if (h) applyAbility(c.run, CH1, 'golden_oil');
    return c.bigRate > base;
  },
  perfect_catch: (h) => {
    const c = ctl();
    if (h) applyAbility(c.run, CH1, 'perfect_catch');
    fakeCatch(c, 7);
    return buildShots(c.run, [], c.run.pendingAmmo).some((s) => s.source === 'perfect_catch');
  },
  extra_portion: (h) => {
    const run = mk(h ? [['extra_portion', 1]] : []);
    let n = 0;
    for (let v = 0; v < 3; v++) n += buildShots(run, [], [{ oil: 'normal', ballId: v }]).filter((s) => s.source === 'extra_portion').length;
    return n > 0;
  },
  thick_apron: (h) => mk(h ? [['thick_apron', 1]] : []).chef.maxHp > mk().chef.maxHp,
  first_aid: (h) => {
    const run = mk([], { chef: { hp: 1 } });
    if (h) applyAbility(run, CH1, 'first_aid');
    return run.chef.hp > 1;
  },
  salt_shield: (h) => mk(h ? [['salt_shield', 1]] : []).chef.saltCharges > 0,
  steady_stance: (h) => {
    const run = mk(h ? [['steady_stance', 3]] : []);
    damageChef(run, 1);
    return damageChef(run, 2).reduced > 0; // Lv3: every 2nd contact -1
  },
  spiked_apron: (h) => {
    const run = mk(h ? [['spiked_apron', 1]] : []);
    addEnemy(run, 'tomato', FIELD.contactX, 0.5, { hp: 10, maxHp: 10 });
    return resolveContacts(run, CH1).some((e) => e.type === 'reflect');
  },
  last_stand: (h) => damageChef(mk(h ? [['last_stand', 1]] : [], { chef: { hp: 2 } }), 1).hpLoss === 0,
  counter_attack: (h) => {
    const run = mk(h ? [['counter_attack', 1]] : []);
    addEnemy(run, 'tomato', FIELD.contactX, 0.5, { hp: 10, maxHp: 10 });
    resolveContacts(run, CH1);
    return buildShots(run, [], []).some((s) => s.source === 'counter_attack');
  },
  second_chance: (h) => {
    const run = mk(h ? [['second_chance', 1]] : [], { chef: { hp: 2 } });
    damageChef(run, 9);
    return run.chef.hp > 0;
  },
  cold_oil: (h) => {
    const c = ctl();
    if (h) applyAbility(c.run, CH1, 'cold_oil');
    return c.coldRate > 0;
  },
  fire_oil: (h) => {
    const run = mk(h ? [['fire_oil', 3]] : []);
    const b = boss(run);
    resolveVolley(run, CH1, normal(2));
    const hp = b.hp;
    resolveStatusTicks(run, CH1);
    return b.hp < hp;
  },
  electric_oil: (h) => evs(dealt(mk(h ? [['electric_oil', 3]] : []), normal(3), (r) => crowd(r)).res, 'area', 'electric_oil').length > 0,
  poison_spice: (h) => {
    const run = mk(h ? [['poison_spice', 3]] : []);
    const b = boss(run);
    resolveVolley(run, CH1, normal(2));
    const hp = b.hp;
    resolveStatusTicks(run, CH1);
    return b.hp < hp && b.poison >= 0;
  },
  flame_wave: (h) => {
    const c = ctl();
    if (h) applyAbility(c.run, CH1, 'flame_wave');
    return c.waveStartEffects().some((f) => f.type === 'burn');
  },
  deep_freeze: (h) => dealt(mk(h ? [['deep_freeze', 1]] : []), normal(1), (r) => addEnemy(r, 'tomato', 0.6, 0.5, { hp: 30, maxHp: 30, frozen: true })).dmg > 1,
  lightning_chain: (h) => evs(dealt(mk(h ? [['lightning_chain', 3]] : []), normal(1), (r) => [addEnemy(r, 'tomato', 0.4, 0.5, { hp: 1, maxHp: 1 }), ...crowd(r, 3, 5)]).res, 'area', 'lightning_chain').length > 0,
  element_power: (h) => {
    const run = mk([['fire_oil', 1], ...(h ? [['element_power', 1]] : [])]);
    const b = boss(run);
    applyBurn(run, b, 'fire_oil');
    const hp = b.hp;
    resolveStatusTicks(run, CH1);
    return hp - b.hp > 1;
  },
  pan_burst: (h) => evs(dealt(mk(h ? [['pan_burst', 1]] : []), normal(2), (r) => [addEnemy(r, 'tomato', 0.4, 0.5, { hp: 1, maxHp: 1 }), addEnemy(r, 'tomato', 0.42, 0.55, { hp: 1, maxHp: 1 }), addEnemy(r, 'tomato', 0.45, 0.6, { hp: 9, maxHp: 9 })]).res, 'area', 'pan_burst').length > 0,
  tomato_splash: (h) => evs(dealt(mk(h ? [['tomato_splash', 1]] : []), normal(1), (r) => [addEnemy(r, 'tomato', 0.4, 0.5, { hp: 1, maxHp: 1 }), addEnemy(r, 'tomato', 0.5, 0.6, { hp: 9, maxHp: 9 })]).res, 'area', 'tomato_splash').length > 0,
  pan_echo: (h) => evs(dealt(mk(h ? [['pan_echo', 2]] : []), normal(2), (r) => [addEnemy(r, 'tomato', 0.4, 0.5, { hp: 1, maxHp: 1 }), addEnemy(r, 'tomato', 0.42, 0.55, { hp: 1, maxHp: 1 }), addEnemy(r, 'tomato', 0.6, 0.6, { hp: 20, maxHp: 20 })]).res, 'area', 'pan_echo').length === 2,
  piercing_oil: (h) => evs(dealt(mk(h ? [['piercing_oil', 3]] : []), normal(2), (r) => [addEnemy(r, 'tomato', 0.3, 0.5, { hp: 30, maxHp: 30 }), addEnemy(r, 'tomato', 0.7, 0.5, { hp: 30, maxHp: 30 })]).res, 'area', 'piercing_oil').length > 0,
  explosive_oil: (h) => evs(dealt(mk(h ? [['explosive_oil', 3]] : []), normal(2), (r) => crowd(r)).res, 'explosion').length > 0,
  chain_cooking: (h) => {
    const run = mk(h ? [['chain_cooking', 1]] : []);
    dealt(run, normal(2), (r) => [addEnemy(r, 'tomato', 0.4, 0.5, { hp: 1, maxHp: 1 }), addEnemy(r, 'tomato', 0.5, 0.6, { hp: 1, maxHp: 1 }), addEnemy(r, 'tomato', 0.7, 0.6, { hp: 20, maxHp: 20 })]);
    return buildShots(run, [], []).some((s) => s.source === 'chain_cooking');
  },
  oil_knockback: (h) => evs(dealt(mk(h ? [['oil_knockback', 3]] : []), normal(3), (r) => addEnemy(r, 'tomato', 0.5, 0.5, { hp: 30, maxHp: 30 })).res, 'knockback').length > 0,
  chaos_shot: (h) => evs(dealt(mk(h ? [['chaos_shot', 3]] : []), normal(2), (r) => crowd(r)).res, 'area', 'chaos_shot').length > 0,
  tasty_heal: (h) => evs(dealt(mk(h ? [['tasty_heal', 3]] : [], { chef: { hp: 1 } }), normal(8), boss).res, 'heal').length > 0,
  healing_oil: (h) => {
    const c = ctl();
    c.run.chef.hp = 1;
    if (h) applyAbility(c.run, CH1, 'healing_oil');
    c.run.wave = 99; // no card choice after this clear
    c.waveCleared();
    return c.run.chef.hp > 1;
  },
  life_steal: (h) => evs(dealt(mk(h ? [['life_steal', 3]] : [], { chef: { hp: 1 } }), normal(4), (r) => [0, 1, 2, 3].map((i) => addEnemy(r, 'tomato', 0.4 + i * 0.05, 0.5, { hp: 1, maxHp: 1 }))).res, 'heal', 'life_steal').length > 0,
  energetic_chef: (h) => (mk(h ? [['energetic_chef', 1]] : []).rerollBank || 0) > 0,
  chef_breath: (h) => {
    const c = ctl();
    if (h) applyAbility(c.run, CH1, 'chef_breath');
    return c.waveStartEffects().some((f) => f.type === 'shield');
  },
  bountiful: (h) => {
    const c = ctl();
    if (h) applyAbility(c.run, CH1, 'bountiful');
    c.enterPotRefill(true);
    return c.pot.pendingAdds.length + c.pot.count > 0 && (c.run.stats.procs.bountiful || 0) > 0;
  },
  healing_recipe: (h) => evs(dealt(mk(h ? [['healing_recipe', 3]] : [], { chef: { hp: 1 } }), normal(3), (r) => [0, 1, 2].map((i) => addEnemy(r, 'tomato', 0.4 + i * 0.05, 0.5, { hp: 1, maxHp: 1 }))).res, 'heal', 'healing_recipe').length > 0,
  master_prep: (h) => buildShots(mk(h ? [['master_prep', 1]] : []), [], [{ oil: 'normal', ballId: 1 }]).some((s) => s.source === 'master_prep'),
  // evolutions: bases at Lv2 in both runs; only the evolution differs
  deadly_recipe: (h) => {
    const base = [['power_shot', 2], ['critical_fry', 2]];
    const a = dealt(mk([...base, ...(h ? [['deadly_recipe', 1]] : [])]), normal(40), boss);
    return a.res.events.some((e) => e.crit && e.bonusParts.length === 0 && e.damage === 3);
  },
  chef_wrath: (h) => dealt(mk([['first_bite', 2], ['fury', 2], ...(h ? [['chef_wrath', 1]] : [])]), normal(1), boss).dmg > 3,
  masters_ladle: (h) => ladleParams(mk([['wide_ladle', 2], ['deep_ladle', 2], ...(h ? [['masters_ladle', 1]] : [])])).capacity > ladleParams(mk([['wide_ladle', 2], ['deep_ladle', 2]])).capacity,
  perfect_service: (h) => {
    const run = mk([['perfect_catch', 2], ['extra_portion', 2], ...(h ? [['perfect_service', 1]] : [])]);
    run.pending.perfect = 1;
    return buildShots(run, [], []).some((s) => s.source === 'perfect_catch' && s.bonusDmg === 1);
  },
  iron_emperor: (h) => {
    const c = ctl();
    for (const [id, n] of [['thick_apron', 2], ['salt_shield', 2], ...(h ? [['iron_emperor', 1]] : [])]) for (let i = 0; i < n; i++) applyAbility(c.run, CH1, id);
    return c.waveStartEffects().some((f) => f.type === 'salt');
  },
  unbreakable_chef: (h) => damageChef(mk([['steady_stance', 2], ['spiked_apron', 2], ...(h ? [['unbreakable_chef', 1]] : [])], { chef: { hp: 50, maxHp: 50 } }), 6).hpLoss <= 2,
  element_storm: (h) => evs(dealt(mk([['electric_oil', 2], ['cold_oil', 2], ...(h ? [['element_storm', 1]] : [])]), normal(3), (r) => crowd(r)).res, 'freeze', 'element_storm').length > 0,
  volcanic_kitchen: (h) => {
    const run = mk([['fire_oil', 2], ['flame_wave', 2], ...(h ? [['volcanic_kitchen', 1]] : [])]);
    const [a] = crowd(run, 3, 5);
    a.hp = 1;
    a.x = 0.2;
    applyBurn(run, a, 'fire_oil');
    return evs(resolveVolley(run, CH1, normal(1)), 'area', 'volcanic_kitchen').length > 0;
  },
  big_bang: (h) => evs(dealt(mk([['explosive_oil', 2], ['pan_burst', 2], ...(h ? [['big_bang', 1]] : [])]), normal(3), (r) => crowd(r, 5)).res, 'area', 'explosive_oil').some((e) => e.damage >= 2),
  kitchen_apocalypse: (h) => evs(dealt(mk([['chaos_shot', 2], ['piercing_oil', 2], ...(h ? [['kitchen_apocalypse', 1]] : [])]), normal(6), (r) => [0.3, 0.45, 0.6, 0.75].map((x, i) => addEnemy(r, 'tomato', x, 0.5 + (i % 2) * 0.01, { hp: 30, maxHp: 30 }))).res, 'area', 'kitchen_apocalypse').length > 0,
  elixir_of_life: (h) => mk([['healing_oil', 2], ['healing_recipe', 2], ...(h ? [['elixir_of_life', 1]] : [])]).chef.maxHp > mk([['healing_oil', 2], ['healing_recipe', 2]]).chef.maxHp,
  endless_service: (h) => {
    const run = mk([['master_prep', 2], ['bountiful', 2], ...(h ? [['endless_service', 1]] : [])]);
    buildShots(run, [], [{ oil: 'normal', ballId: 1 }]);
    return buildShots(run, [], [{ oil: 'normal', ballId: 2 }]).some((s) => s.source === 'master_prep');
  },
};

test('P04: every one of the 60 cards has a real, attributable effect (with card: observed · without: not)', () => {
  assert.deepEqual(Object.keys(P).sort(), ABILITIES.map((a) => a.id).sort(), 'one probe per card');
  const fails = [];
  for (const a of ABILITIES) {
    if (!P[a.id](true)) fails.push(`${a.id}: no effect`);
    if (P[a.id](false)) fails.push(`${a.id}: effect without the card`);
  }
  assert.deepEqual(fails, []);
});

// ---------------------------------------------------------------------------------------------------- offers
test('P04 offers: 3 different cards, never maxed / duplicate / random evolution; weights favour Normal > Rare > Epic', () => {
  const rng = new Rng(9);
  const seen = { normal: 0, rare: 0, epic: 0 };
  for (let i = 0; i < 400; i++) {
    const run = makeRun(CH1);
    run.abilities.power_shot = 3;
    run.abilities.deep_ladle = 1; // Lv1 only: no evolution ready
    const o = makeOffer(run, CH1, rng);
    assert.equal(o.length, 3);
    assert.equal(new Set(o).size, 3);
    assert.ok(!o.includes('power_shot'), 'maxed never offered');
    assert.ok(o.every((id) => !ABILITY_BY_ID[id].evolution), 'legendary never random');
    for (const id of o) seen[ABILITY_BY_ID[id].rarity]++;
  }
  assert.ok(seen.normal > seen.rare && seen.rare > seen.epic && seen.epic > 0, JSON.stringify(seen));
});

test('P04 evolution: both bases Lv2 -> guaranteed next offer (uses the normal pick); several ready -> queued one per offer', () => {
  const run = mk([['wide_ladle', 2], ['deep_ladle', 1]]);
  assert.deepEqual(run.evoQueue, []);
  applyAbility(run, CH1, 'deep_ladle');
  assert.deepEqual(run.lastPick.queued, ['masters_ladle']);
  const rng = new Rng(3);
  for (let i = 0; i < 20; i++) {
    const o = makeOffer(run, CH1, rng);
    assert.equal(o.length, 3);
    assert.equal(o[0], 'masters_ladle', 'guaranteed');
  }
  // a second evolution becomes ready too: still exactly one evolution per offer, the other waits
  for (const [id, n] of [['power_shot', 2], ['critical_fry', 2]]) for (let i = 0; i < n; i++) applyAbility(run, CH1, id);
  assert.deepEqual(run.evoQueue, ['masters_ladle', 'deadly_recipe']);
  const o = makeOffer(run, CH1, rng);
  assert.equal(o.filter((id) => ABILITY_BY_ID[id].evolution).length, 1);
  const before = { ...run.abilities };
  assert.ok(applyAbility(run, CH1, 'masters_ladle'));
  assert.equal(run.abilities.wide_ladle, before.wide_ladle, 'bases stay');
  assert.equal(makeOffer(run, CH1, rng)[0], 'deadly_recipe', 'queued one comes next');
  assert.equal(applyAbility(run, CH1, 'masters_ladle'), false, 'no duplicate evolution');
  const r2 = mk([['fire_oil', 1]]);
  assert.equal(applyAbility(r2, CH1, 'volcanic_kitchen'), false, 'not ready');
  assert.ok(!evolutionReady(r2, ABILITY_BY_ID.volcanic_kitchen));
});

test('P04 sets: 2 and 4 distinct base cards; one-time effects applied once; evolutions never count (no set+evo double)', () => {
  const run = mk([['thick_apron', 1]]);
  const salt0 = run.chef.saltCharges;
  applyAbility(run, CH1, 'steady_stance');
  assert.ok(run.sets.demir2);
  assert.equal(run.chef.saltCharges, salt0 + 1);
  applyAbility(run, CH1, 'steady_stance');
  assert.equal(run.chef.saltCharges, salt0 + 1, 're-picking a card never re-applies a set');
  applyAbility(run, CH1, 'first_aid'); // not injured -> refused
  run.chef.hp = 1;
  applyAbility(run, CH1, 'first_aid');
  assert.ok(!run.sets.demir4);
  applyAbility(run, CH1, 'spiked_apron');
  assert.ok(run.sets.demir4);
  // evolution does not count as a distinct base
  const k = mk([['wide_ladle', 2], ['deep_ladle', 2], ['masters_ladle', 1]]);
  assert.ok(k.sets.kepce2 && !k.sets.kepce4);
  const tree = skillTree(k).find((b) => b.id === 'kepce');
  assert.equal(tree.count, 2);
  assert.ok(tree.evos.find((e) => e.id === 'masters_ladle').owned);
  // kepce2 capacity +1 and masters_ladle +2 are separate effects, each once
  const cap0 = ladleParams(mk()).capacity;
  assert.equal(ladleParams(k).capacity, cap0 + 2 + 2 + 1);
});

// ---------------------------------------------------------------------------------------------------- limits
test('P04 limits: battle heal cap, chain depth, single-shot damage cap, everything maxed terminates', () => {
  const run = mk([], { chef: { hp: 1, maxHp: 99 } });
  let healed = 0;
  for (let i = 0; i < 50; i++) healed += healChef(run, 3);
  assert.equal(healed, LIMITS.healPerBattle);
  const r3 = mk([['lightning_chain', 3]]);
  addEnemy(r3, 'tomato', 0.3, 0.5, { hp: 1, maxHp: 1 });
  crowd(r3, 6, 20);
  const lr = resolveVolley(r3, CH1, normal(1));
  assert.ok(evs(lr, 'area', 'lightning_chain').length <= LIMITS.chainDepth);
  const r4 = mk([['heavy_oil', 3], ['critical_fry', 3], ['power_shot', 2]]);
  r4.perm.mainDamagePct = 500;
  const b = boss(r4);
  const vr = resolveVolley(r4, CH1, big(20));
  assert.ok(vr.events.filter((e) => e.type === 'shot').every((e) => e.damage <= LIMITS.shotDamageMax));
  assert.ok(b.hp >= 0);
  // every base + evolution maxed on a crowd: terminates, secondary cap respected, each kill once
  const all = makeRun(CH1);
  for (const a of ABILITIES) all.abilities[a.id] = a.max;
  all.sets = Object.fromEntries(SET_IDS.map((s) => [s, true]));
  const es = crowd(all, 8, 6);
  const big3 = resolveVolley(all, CH1, normal(12));
  assert.ok(evs(big3, 'area').length <= LIMITS.secondaryPerTurn);
  const kills = evs(big3, 'kill').map((e) => e.id);
  assert.equal(new Set(kills).size, kills.length);
  const tick = resolveStatusTicks(all, CH1);
  assert.ok(tick.events.length < 200);
  assert.ok(es.every((e) => e.hp >= 0));
});

// ---------------------------------------------------------------------------------------------------- revive / reset / reroll
test('P04 revive keeps the temporary build (sets, queue, Second Chance used); a new battle resets it; Energetic Chef rerolls', () => {
  const c = ctl(11);
  for (const [id, n] of [['second_chance', 1], ['salt_shield', 1], ['thick_apron', 1], ['energetic_chef', 2]]) for (let i = 0; i < n; i++) applyAbility(c.run, CH1, id);
  c.run.chef.hp = 1;
  damageChef(c.run, 9);
  assert.equal(c.run.chef.hp, 1, 'Second Chance');
  assert.equal(c.run.secondChanceUsed, true);
  c.finish(false);
  assert.ok(c.revive(2));
  assert.deepEqual([c.run.abilities.second_chance, !!c.run.sets.demir2, c.run.secondChanceUsed], [1, true, true]);
  damageChef(c.run, 9);
  assert.equal(c.run.chef.hp, 0, 'Second Chance is once per battle, even after a revive');
  const fresh = newRunState({ chapter: CH1, perm: permStats(defaultSave()), seed: 2, runId: 'n' });
  assert.deepEqual([fresh.abilities, fresh.sets, fresh.evoQueue, fresh.secondChanceUsed, fresh.healed], [{}, {}, [], false, 0]);
  // rerolls: 1 free + Energetic Chef bank (Lv2 = 2), then the existing ad reroll path
  const d = ctl(12);
  for (let i = 0; i < 2; i++) applyAbility(d.run, CH1, 'energetic_chef');
  d.run.wave = 1;
  d.enterSkillChoice();
  assert.equal(d.rerollsLeft, 3);
  assert.ok(d.rerollSkills() && d.rerollSkills() && d.rerollSkills());
  assert.equal(d.rerollSkills(), false);
  assert.ok(d.grantAdReroll(), 'existing rewarded reroll still works once');
  assert.equal(d.grantAdReroll(), false);
});

// ---------------------------------------------------------------------------------------------------- builds in real battles
const BUILD_PICKS = {
  savas: ['deadly_recipe', 'power_shot', 'critical_fry', 'first_bite', 'heavy_oil'],
  element: ['volcanic_kitchen', 'element_storm', 'fire_oil', 'flame_wave', 'electric_oil', 'cold_oil'],
  demir: ['iron_emperor', 'thick_apron', 'salt_shield', 'spiked_apron', 'steady_stance'],
};
test('P04 builds: 3 builds in a short (L3) and a long (L10 boss) battle, real RunController + physics; no errors, sets/evolutions happen', () => {
  const out = [];
  for (const [name, list] of Object.entries(BUILD_PICKS)) {
    for (const lvl of [3, 10]) {
      const save = defaultSave();
      save.upgrades = { capacity: 4, width: 4, toughness: 4, mastery: 4, pan: 4, spice: 4 };
      const r = simulateRun({ chapterId: stageByLevel(lvl).id, seed: 21 + lvl, save, policy: 'good', pickPolicy: list });
      assert.deepEqual(r.log.errors, [], `${name} L${lvl}`);
      assert.equal(r.log.results, 1, `${name} L${lvl} finished once`);
      const sets = Object.keys(r.run.sets || {});
      const evo = EVOLUTIONS.filter((e) => r.run.abilities[e.id]).map((e) => e.id);
      out.push({ name, lvl, victory: r.result.victory, picks: r.run.picks.length, sets, evo });
    }
  }
  assert.ok(out.some((o) => o.evo.length > 0), JSON.stringify(out));
  assert.ok(out.some((o) => o.sets.length > 0), JSON.stringify(out));
  assert.ok(out.every((o) => o.picks <= 9));
  console.log('# builds', JSON.stringify(out));
});

// ---------------------------------------------------------------------------------------------------- equipment
test('P04 equipment: 20 levels, 100 % success, old 0–30 levels migrate losslessly (cost kept + remainder refunded)', () => {
  assert.equal(ENHANCE_MAX, 20);
  assert.deepEqual(cumCost(20), oldCumCost(30), 'full investment identical');
  for (let old = 0; old <= 30; old++) {
    const s = defaultSave();
    delete s.p04;
    s.equipLevels = { weapon: old, ladle: 0, apron: 0, pan: 0 };
    s.tips = 0;
    s.currencyParts = 0;
    migrateToP04(s);
    const nl = s.equipLevels.weapon;
    const kept = cumCost(nl);
    const spent = oldCumCost(old);
    assert.deepEqual([kept.tips + s.tips, kept.parts + s.currencyParts], [spent.tips, spent.parts], `old ${old}`);
    assert.ok(s.tips >= 0 && s.currencyParts >= 0);
    // effect never drops: new-level effect >= old-level effect at the same investment
    assert.ok(Math.floor((nl * 3) / 10) <= Math.floor(old / 5) && Math.floor((nl * 3) / 10) >= Math.floor(old / 5) - 1);
    const again = { tips: s.tips, lv: nl };
    migrateToP04(s);
    assert.deepEqual([s.tips, s.equipLevels.weapon], [again.tips, again.lv], 'idempotent');
  }
  const s = defaultSave();
  s.tips = 1e9;
  s.currencyParts = 1e6;
  for (let i = 0; i < 20; i++) assert.ok(enhance(s, 'ladle').ok, `level ${i + 1}: always succeeds`);
  assert.equal(enhance(s, 'ladle').reason, 'max');
  assert.equal(enhanceInfo(s, 'ladle').tier, 4);
  // quality change keeps the level (investment never lost)
  s.stageProgress.levels[QUALITY_GATE.uncommon] = { cleared: true, stars: 1, plays: 1 };
  assert.ok(craft(s, 'ladle').ok);
  assert.equal(s.equipLevels.ladle, 20);
  assert.deepEqual([RARITY_LABEL.common, RARITY_LABEL.uncommon].length, 2);
  assert.deepEqual(enhanceCost(0).tips > 0, true);
});

test('P04 equipment mastery 5/10/15/20: real effects in battle (weapon crit, ladle full fill, apron shield, pan area)', () => {
  assert.deepEqual([0, 4, 5, 9, 10, 15, 19, 20].map(masteryTier), [0, 0, 1, 1, 2, 3, 3, 4]);
  const s = defaultSave();
  s.equipLevels = { weapon: 20, ladle: 10, apron: 15, pan: 15 };
  const p = permStats(s);
  assert.deepEqual([p.eqCrit, p.eqCritDmg, p.apronShieldCap], [0.12, 1, 1]);
  assert.ok(p.shield >= 2, 'battle start shield');
  const run = newRunState({ chapter: CH1, perm: p, seed: 3, runId: 'm' });
  const b = boss(run);
  const r = resolveVolley(run, CH1, normal(40));
  assert.ok(r.events.some((e) => e.crit), 'weapon mastery crits without any card');
  void b;
  // pan mastery Lv15: every 6th kill -> area damage
  const run2 = newRunState({ chapter: CH1, perm: p, seed: 3, runId: 'm2' });
  for (let i = 0; i < 6; i++) addEnemy(run2, 'tomato', 0.3 + i * 0.02, 0.5, { hp: 1, maxHp: 1 });
  addEnemy(run2, 'tomato', 0.45, 0.55, { hp: 20, maxHp: 20 });
  assert.ok(evs(resolveVolley(run2, CH1, normal(6)), 'area', 'eq_pan_area').length > 0);
  // ladle mastery Lv10: full ladle -> bonus oil
  const c = new RunController({ chapterId: CH1.id, perm: p, seed: 5, runId: 'lm', autoAck: true });
  c.start();
  fakeCatch(c, ladleParams(c.run).capacity);
  assert.ok(buildShots(c.run, [], c.run.pendingAmmo).some((x) => x.source === 'eq_ladle'));
});

test('P04 material bag: only production materials (parts, boss seals) with their counts', () => {
  const s = defaultSave();
  s.currencyParts = 37;
  s.bossSeals = 4;
  s.tips = 999;
  const bag = bagItems(s);
  assert.deepEqual(bag.map((b) => [b.id, b.count]), [['parts', 37], ['seals', 4]]);
});

// ---------------------------------------------------------------------------------------------------- save / counters / book
test('P04 save v11: new save has p04; an old v10 save migrates once; Recipe Book + evolution/set counters from real events', () => {
  assert.equal(DATA_VERSION, 12);
  const fresh = defaultSave();
  assert.equal(fresh.p04.equipMigrated, true);
  const old = defaultSave();
  delete old.p04;
  old.dataVersion = 10;
  old.equipLevels = { weapon: 30, ladle: 7, apron: 0, pan: 1 };
  const st = memStorage();
  const svc = new SaveService(st);
  svc.save(old);
  const s = new SaveService(st).load();
  assert.deepEqual(s.equipLevels, { weapon: 20, ladle: 4, apron: 0, pan: 0 });
  assert.equal(s.dataVersion, 12);
  assert.ok(s.p04.equipReport && s.p04.equipReport.refund.tips > 0);
  const tips = s.tips;
  new SaveService(st).save(s);
  assert.equal(new SaveService(st).load().tips, tips, 'refund once');
  void SAVE_KEY;
  // counters + book
  const run = mk([['wide_ladle', 2], ['deep_ladle', 2], ['masters_ladle', 1]]);
  run.seenCards = ['wide_ladle', 'deep_ladle', 'fury', 'masters_ladle'];
  run.runId = 'bk1';
  const sv = defaultSave();
  trackRun(sv, stageByLevel(3), run, { victory: true, stars: 3, mode: 'campaign' }, T0);
  assert.deepEqual([lifeCount(sv, 'evolutions'), lifeCount(sv, 'sets')], [1, 1]);
  assert.deepEqual([sv.p04.book.picked.wide_ladle, sv.p04.book.evolved.masters_ladle, !!sv.p04.book.seen.fury], [2, 1, true]);
  recordBook(sv, run);
  assert.equal(sv.p04.book.evolved.masters_ladle, 1, 'recorded once per run');
  assert.deepEqual(eligiblePool(makeRun(CH1), CH1).length > 40, true);
});
