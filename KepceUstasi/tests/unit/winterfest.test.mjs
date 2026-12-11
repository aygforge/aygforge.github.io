// Winter Fest 2027 (Yılbaşı Mutfağı 2027) — hedefli fonksiyonel testler.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EVENT_CONFIGS, eventById, eventState, shopOpen, eventStage, isEventUnlocked, debugOverride } from '../../src/events/EventManager.js';
import { eventSave, applyEventStageResult, onNormalStageResult, ensureQuests, questView, recordQuest, claimQuest, buyItem, shopItems, rollSanta, levelUnlocked, eventPerm } from '../../src/events/EventProgress.js';
import { COSMETICS, SETS, owns, equip, equipSet, equippedId, grantCosmetic } from '../../src/events/Cosmetics.js';
import { DEBUG_TOOLS } from '../../src/debugFlag.js';
import { ENEMIES, OILS } from '../../src/data/content.js';
import { findChapter, stageByLevel } from '../../src/data/stages.js';
import { spawnWave, enemyAction, stepsFor } from '../../src/systems/EnemyDirector.js';
import { resolveVolley } from '../../src/systems/CombatResolver.js';
import { newRunState, RunController, PHASE } from '../../src/systems/RunController.js';
import { PotPhysics } from '../../src/systems/PotPhysics.js';
import { permStats, applyStageResult } from '../../src/systems/Progression.js';
import { defaultSave, SaveService } from '../../src/systems/SaveService.js';
import { Rng } from '../../src/core/rng.js';
import { normal, memStorage } from './helpers.mjs';

const BASE = eventById('winter_fest_2027');
const T = (iso) => new Date(iso).getTime();
const ON = T('2026-12-26T12:00:00+03:00');
// production config stays disabled; tests use an enabled copy
const CFG = { ...BASE, enabled: true };
const run = (stage, id = 'r') => newRunState({ chapter: stage, perm: eventPerm(CFG), seed: 3, runId: id });
const st = (n) => eventStage('winter_fest_2027', n);
const unlockedSave = () => {
  const s = defaultSave();
  for (let l = 1; l <= 30; l++) s.stageProgress.levels[l] = { cleared: true, stars: 1, plays: 1 };
  return s;
};
const only = (r, keep) => r.enemies.forEach((e) => { if (!keep.includes(e)) e.dead = true; });
const enemyOf = (r, stage, type) => {
  const saved = stage.waves[0];
  stage.waves[0] = { [type]: 1 };
  r.wave = 1;
  const [e] = spawnWave(r, stage, new Rng(1));
  stage.waves[0] = saved;
  return e;
};

test('config: production disabled; disabled / upcoming / active / ended by date; shop close separate; no debug in prod/node', () => {
  assert.equal(BASE.enabled, false);
  assert.deepEqual([DEBUG_TOOLS, debugOverride('winter_fest_2027')], [false, null]);
  for (const k of ['eventId', 'enabled', 'startAt', 'endAt', 'shopCloseAt', 'unlockLevel', 'currencyId', 'levels', 'enemies', 'bosses', 'rewards', 'shopItems', 'dailyQuests', 'visualTheme', 'assetManifest', 'schemaVersion']) assert.ok(k in BASE, k);
  assert.equal(eventState(BASE, ON), 'disabled');
  assert.equal(eventState(CFG, T('2026-12-23T23:00:00+03:00')), 'upcoming');
  assert.equal(eventState(CFG, ON), 'active');
  assert.equal(eventState(CFG, T('2027-01-07T23:59:00+03:00')), 'active');
  assert.equal(eventState(CFG, T('2027-01-08T00:00:00+03:00')), 'ended');
  const late = { ...CFG, shopCloseAt: '2027-01-10T00:00:00+03:00' };
  assert.equal(shopOpen(late, T('2027-01-09T00:00:00+03:00')), true);
  assert.equal(shopOpen(CFG, T('2027-01-09T00:00:00+03:00')), false);
});

test('10 event levels, own ids, sequential unlock after L30, normal campaign untouched; standard power', () => {
  for (let n = 1; n <= 10; n++) assert.equal(findChapter(`E_winter_fest_2027:${n}`), st(n));
  assert.deepEqual([st(5).finals, st(10).finals], [['winter_gingerbread_king'], ['winter_feast_monster']]);
  const s = defaultSave();
  assert.equal(isEventUnlocked(s, CFG), false);
  const u = unlockedSave();
  assert.equal(isEventUnlocked(u, CFG), true);
  assert.ok(levelUnlocked(u, CFG, 1) && !levelUnlocked(u, CFG, 2));
  const before = JSON.stringify(u.stageProgress);
  const r = run(st(1));
  r.result = { stars: 3 };
  applyEventStageResult(u, CFG, st(1), r, { victory: true }, ON);
  assert.ok(levelUnlocked(u, CFG, 2));
  assert.equal(JSON.stringify(u.stageProgress), before, 'normal progress unaffected');
  const rich = unlockedSave();
  rich.upgrades = { capacity: 6, width: 6, toughness: 6, mastery: 6, pan: 6, spice: 6 };
  rich.equipment = { weapon: 'legendary', ladle: 'legendary', apron: 'legendary', pan: 'legendary' };
  assert.deepEqual(eventPerm(CFG), eventPerm(CFG));
  assert.notDeepEqual(permStats(rich), eventPerm(CFG));
  assert.equal(eventPerm(CFG).weaponBase, 0);
});

test('enemies: fast cookie, telegraphed candy cane, chocolate splits once, ice shield, gift box loot capped', () => {
  assert.deepEqual([1, 2, 3, 4].map((o) => stepsFor({ type: 'winter_gingerbread' }, o)), [1, 2, 1, 2]);
  assert.deepEqual([1, 2, 3].map((o) => stepsFor({ type: 'winter_candy_cane' }, o)), [1, 1, 2]);
  const r = run(st(3));
  const c = enemyOf(r, st(3), 'winter_candy_cane');
  only(r, [c]);
  c.x = 0.9;
  const ev1 = enemyAction(r, new Rng(1));
  assert.ok(!ev1.some((e) => e.type === 'telegraph'));
  const ev2 = enemyAction(r, new Rng(1));
  assert.ok(ev2.some((e) => e.type === 'telegraph'), 'the 2-step move is announced one action before');
  // chocolate
  const r6 = run(st(6));
  const ch = enemyOf(r6, st(6), 'winter_chocolate');
  only(r6, [ch]);
  ch.hp = 1;
  const res = resolveVolley(r6, st(6), normal(1));
  const minis = r6.enemies.filter((e) => e.type === 'winter_chocolate_mini' && !e.dead);
  assert.equal(minis.length, 2);
  minis.forEach((m) => (m.hp = 1));
  const res2 = resolveVolley(r6, st(6), normal(2));
  assert.equal(res2.events.filter((e) => e.type === 'split').length, 0, 'minis never split');
  assert.equal(res.events.filter((e) => e.type === 'split').length, 1);
  // ice cube
  const r4 = run(st(4));
  const ice = enemyOf(r4, st(4), 'winter_ice_cube');
  only(r4, [ice]);
  const hp0 = ice.hp;
  resolveVolley(r4, st(4), normal(3));
  assert.deepEqual([ice.shield, ice.hp], [0, hp0]);
  // gift: 3 snowflakes per run, then a small cookie
  const r7 = run(st(7));
  for (let i = 0; i < 4; i++) {
    const g = enemyOf(r7, st(7), 'winter_gift_mimic');
    only(r7, [g]);
    g.hp = 1;
    resolveVolley(r7, st(7), normal(1));
  }
  assert.deepEqual([r7.eventLoot.snowflakes, r7.eventLoot.gifts], [3, 4]);
  assert.equal(r7.enemies.filter((e) => e.type === 'winter_gingerbread' && !e.dead).length, 1);
});

test('bosses: Gingerbread King (summon 75 %, +3 shield 50 %, speed 35 %); Feast Monster 3 phases + rage; each once', () => {
  const r = run(st(5));
  r.wave = st(5).waves.length + 1;
  const [k] = spawnWave(r, st(5), new Rng(1));
  assert.deepEqual([k.hp, k.shield], [70, 2]);
  k.hp = 52;
  let ev = enemyAction(r, new Rng(1));
  assert.equal(ev.find((e) => e.type === 'summon').minions.length, 2);
  k.hp = 35;
  ev = enemyAction(r, new Rng(1));
  assert.ok(k.shield >= 3);
  k.hp = 20;
  enemyAction(r, new Rng(1));
  assert.ok(k.altFrom != null, 'sped up');
  assert.equal(r.enemies.filter((e) => e.summonedBy === k.id).length, 2, 'summoned once');
  const f = run(st(10));
  f.wave = st(10).waves.length + 1;
  const [m] = spawnWave(f, st(10), new Rng(1));
  const phases = [];
  for (const hp of [120, 80, 40, 30]) {
    m.hp = hp;
    phases.push(...enemyAction(f, new Rng(1)).filter((e) => e.type === 'bossPhase').map((e) => e.kind));
  }
  assert.deepEqual(phases, ['summon', 'shield', 'summon', 'enrage']);
  assert.equal(m.contactBonus, 1);
  assert.ok(f.enemies.some((e) => e.type === 'winter_gift_mimic'));
  m.hp = 1;
  m.shield = 0;
  f.enemies.forEach((e) => { if (e !== m) e.x = 0.99; });
  m.x = 0.3;
  const v = resolveVolley(f, st(10), normal(3));
  assert.equal(v.victory, true);
  assert.equal(v.events.filter((e) => e.type === 'victory').length, 1);
});

test('Golden Bell: ≤1 in the pot, caught = counter not ammo; 3 bells -> Snowstorm freezes all one move; resets; only in event levels', () => {
  const pot = new PotPhysics(new Rng(5));
  pot.fillInitial(10, 0);
  for (let i = 0; i < 20; i++) pot.refill(0, 0, 1);
  assert.ok([...pot.balls.values()].filter((b) => b.oilType === 'bell').length + pot.pendingAdds.filter((t) => t === 'bell').length <= 1);
  assert.equal(OILS.bell.damage, 0);
  const c = new RunController({ chapterId: st(2).id, perm: eventPerm(CFG), seed: 2, runId: 'b', autoAck: true });
  c.start();
  c.update(17);
  c.ladle.resolveCatch = () => ({ caught: [{ id: 1, type: 'bell' }, { id: 2, type: 'normal' }], load: 2, capacity: 7, spilled: [] });
  c.doCatch();
  assert.deepEqual([c.run.bells, c.run.pendingAmmo.map((a) => a.oil)], [1, ['normal']]);
  c.run.bells = 3;
  c.phase = PHASE.SWING_WAIT;
  assert.equal(c.useSnowstorm(), true);
  assert.equal(c.run.bells, 0);
  const xs = c.run.enemies.filter((e) => !e.dead).map((e) => e.x);
  enemyAction(c.run, new Rng(1));
  assert.deepEqual(c.run.enemies.filter((e) => !e.dead).map((e) => e.x), xs, 'nobody moved');
  assert.equal(c.useSnowstorm(), false);
  const normalLevel = new RunController({ chapterId: 'L1', perm: permStats(defaultSave()), seed: 2, runId: 'n', autoAck: true });
  normalLevel.start();
  normalLevel.run.bells = 3;
  assert.equal(normalLevel.canSnowstorm(), false);
});

test('rewards: first 25 (+50 L5 / +100 L10), replay 10, gifts capped, duplicate run 0, final set once; normal win +5 only active+unlocked', () => {
  const s = unlockedSave();
  const win = (n, id, extra = {}) => {
    const r = Object.assign(run(st(n), id), extra);
    r.result = { stars: 2 };
    return applyEventStageResult(s, CFG, st(n), r, { victory: true }, ON);
  };
  assert.equal(win(1, 'a').reward.snowflakes, 25);
  assert.equal(win(1, 'b').reward.snowflakes, 10);
  assert.equal(win(1, 'b').duplicate, true);
  assert.equal(win(5, 'k').reward.snowflakes, 75);
  assert.equal(win(7, 'g', { eventLoot: { snowflakes: 9, gifts: 9 } }).reward.snowflakes, 25 + 3);
  const fin = win(10, 'f');
  assert.equal(fin.reward.snowflakes, 125);
  assert.equal(fin.reward.finalSet.length, 4);
  assert.ok(SETS.winter_2027_legendary_chef_set.pieces.every((p) => owns(s, p)));
  assert.equal(win(10, 'f2').reward.finalSet.length, 0, 'set only once');
  assert.ok(eventSave(s, CFG).finalReward.at);
  assert.equal(eventSave(s, CFG).snowflakes, 25 + 10 + 75 + 28 + 125 + 10);
  // normal campaign
  const n = unlockedSave();
  const nr = Object.assign(newRunState({ chapter: stageByLevel(3), perm: permStats(n), seed: 1, runId: 'n1' }), {});
  assert.equal(onNormalStageResult(n, CFG, nr, true, ON).snowflakes, 5);
  assert.equal(onNormalStageResult(n, BASE, nr, true, ON).snowflakes, 0, 'disabled: nothing');
  const fresh = defaultSave();
  assert.equal(onNormalStageResult(fresh, CFG, nr, true, ON).snowflakes, 0, 'not unlocked: nothing');
  const tips = n.tips;
  applyStageResult(n, stageByLevel(3), Object.assign(newRunState({ chapter: stageByLevel(3), perm: permStats(n), seed: 1, runId: 'n2' })), { victory: true, stars: 1 }, ON);
  assert.ok(n.tips > tips, 'normal tips still paid as before');
});

test('shop + cosmetics: buy once, funds, closed after shop close, equip / set / outfit; cosmetics survive the end', () => {
  const s = unlockedSave();
  eventSave(s, CFG).snowflakes = 200;
  assert.equal(buyItem(s, CFG, 'winter_2027_kitchen', ON).ok, true);
  assert.equal(buyItem(s, CFG, 'winter_2027_kitchen', ON).reason, 'owned');
  assert.equal(buyItem(s, CFG, 'winter_2027_ice_cauldron', ON).reason, 'funds');
  assert.equal(eventSave(s, CFG).snowflakes, 0);
  eventSave(s, CFG).snowflakes = 500;
  assert.equal(buyItem(s, CFG, 'winter_2027_apron', T('2027-01-09T00:00:00+03:00')).reason, 'closed');
  assert.equal(CFG.shopItems.reduce((a, b) => a + b.price, 0), 650);
  assert.ok(!shopItems(s, CFG).some((i) => i.id.includes('legendary') || i.id.includes('golden') || i.id.includes('reindeer')));
  assert.ok(equip(s, 'winter_2027_kitchen'));
  assert.equal(equip(s, 'winter_2027_apron'), false, 'not owned');
  grantCosmetic(s, 'winter_2027_apron', 'test');
  equip(s, 'winter_2027_apron');
  assert.equal(equipSet(s, 'winter_2027_legendary_chef_set'), false);
  const st2 = new SaveService(memStorage());
  st2.save(s);
  const back = st2.load();
  assert.deepEqual([equippedId(back, 'kitchen'), equippedId(back, 'apron')], ['winter_2027_kitchen', 'winter_2027_apron']);
  assert.equal(eventState(CFG, T('2027-02-01T00:00:00Z')), 'ended');
  assert.ok(owns(back, 'winter_2027_kitchen'), 'kept after the event');
  for (const d of Object.values(COSMETICS)) assert.ok(!('damage' in d) && !('hp' in d) && !('capacity' in d));
});

test('daily quests: 3/day from unlocked content, 30 once, first claim = chef hat, rollover keeps progress data, catch-up ≤ 3, no regen on clock rollback', () => {
  const s = unlockedSave();
  const q = ensureQuests(s, CFG, ON);
  assert.equal(q.list.length, 3);
  assert.ok(q.list.every((x) => !['cookie_hunter', 'ice_cold'].includes(x.quest)), 'no quests for unseen enemies (event L1 only)');
  const first = q.list[0];
  recordQuest(s, CFG, first.metric, 99, ON);
  const c = claimQuest(s, CFG, first.id, ON);
  assert.deepEqual([c.ok, c.snowflakes, c.cosmetic], [true, 30, 'winter_2027_chef_hat']);
  assert.equal(claimQuest(s, CFG, first.id, ON).reason, 'claimed');
  const ids = q.list.map((x) => x.id).join();
  ensureQuests(s, CFG, ON - 5 * 86400000); // device clock moved back
  assert.equal(eventSave(s, CFG).quests.list.map((x) => x.id).join(), ids);
  ensureQuests(s, CFG, ON + 5 * 86400000); // 4 missed days
  const ev = eventSave(s, CFG);
  assert.equal(ev.quests.list.length, 3);
  assert.ok(ev.quests.backlog.length <= 3 && ev.quests.backlog.length >= 1);
  assert.equal(ev.snowflakes, 30, 'rollover never touches snowflakes');
  assert.ok(owns(s, 'winter_2027_chef_hat'));
  assert.ok(questView(s, CFG, ON + 5 * 86400000).resetInMs > 0);
});

test('Santa Potato: guaranteed by the 30th opportunity, reward only when defeated, once; never when ended/owned', () => {
  const s = unlockedSave();
  let k = 0;
  while (!rollSanta(s, CFG, stageByLevel(4), ON, () => 0.99)) k++;
  assert.equal(k, 29);
  const c = new RunController({ chapterId: 'L4', perm: permStats(s), seed: 9, runId: 'sp', santa: { wave: 1 }, autoAck: true });
  c.start();
  const santa = c.run.enemies.find((e) => e.type === 'winter_secret_santa_potato');
  assert.ok(santa && ENEMIES[santa.type].secret);
  only(c.run, [santa]);
  assert.equal(onNormalStageResult(s, CFG, c.run, false, ON).santaHat, false, 'appearing is not enough');
  santa.hp = 1;
  santa.shield = 0;
  resolveVolley(c.run, findChapter('L4'), normal(1));
  assert.equal(c.run.stats.santaKilled, true);
  assert.equal(onNormalStageResult(s, CFG, c.run, false, ON).santaHat, true, 'pays even if the run was lost');
  assert.equal(onNormalStageResult(s, CFG, c.run, true, ON).santaHat, false, 'once');
  assert.equal(rollSanta(s, CFG, stageByLevel(4), ON, () => 0), false, 'never after the hat');
  assert.equal(rollSanta(unlockedSave(), CFG, stageByLevel(4), T('2027-02-01T00:00:00Z'), () => 0), false, 'not after the event');
});

test('save migration v7 keeps old data; ad integration files untouched by the event', () => {
  const st = memStorage();
  const old = defaultSave();
  delete old.events;
  delete old.cosmetics;
  old.dataVersion = 6;
  old.tips = 777;
  old.stageProgress.levels[12] = { cleared: true, stars: 3, plays: 1 };
  new SaveService(st).save(old);
  const s = new SaveService(st).load();
  assert.deepEqual([s.tips, s.stageProgress.levels[12].stars, s.dataVersion, s.events, s.cosmetics.owned], [777, 3, 10, {}, {}]); // V1.5 Phase 03: dataVersion 10
  const ads = readFileSync(new URL('../../src/platform/monetization.config.js', import.meta.url), 'utf8');
  assert.ok(ads.includes('ca-app-pub-4335865220444326~1287852195') && !/winter_fest|snowflake|EventManager/i.test(ads));
  const adSvc = readFileSync(new URL('../../src/platform/AdService.js', import.meta.url), 'utf8');
  assert.ok(!/winter_fest|snowflake|EventManager/i.test(adSvc));
});

test('after the event: no levels / quests / currency / Santa / bells; earned quest rewards delivered once; cosmetics stay', async () => {
  const { settleEndedEvent } = await import('../../src/events/EventProgress.js');
  const s = unlockedSave();
  const q = ensureQuests(s, CFG, ON);
  recordQuest(s, CFG, q.list[0].metric, 99, ON);
  grantCosmetic(s, 'winter_2027_kitchen', 'test');
  const END = T('2027-01-09T12:00:00+03:00');
  const before = eventSave(s, CFG).snowflakes;
  const r = settleEndedEvent(s, CFG, END);
  assert.deepEqual([r.settled, r.snowflakes, r.cosmetics], [true, 30, ['winter_2027_chef_hat']]);
  assert.equal(settleEndedEvent(s, CFG, END).settled, false, 'once');
  assert.equal(eventSave(s, CFG).snowflakes, before + 30);
  const x = ensureQuests(s, CFG, END + 86400000);
  assert.equal(x.day, questDayOf(ON), 'no new quests after the end');
  const nr = newRunState({ chapter: stageByLevel(3), perm: permStats(s), seed: 1, runId: 'late' });
  assert.equal(onNormalStageResult(s, CFG, nr, true, END).snowflakes, 0);
  const r2 = run(st(1), 'late2');
  r2.result = { stars: 3 };
  assert.equal(applyEventStageResult(s, CFG, st(1), r2, { victory: true }, END).reward.snowflakes, 0);
  assert.ok(owns(s, 'winter_2027_kitchen') && owns(s, 'winter_2027_chef_hat'));
});
function questDayOf(t) {
  return new Date(t + 180 * 60000).toISOString().slice(0, 10);
}
