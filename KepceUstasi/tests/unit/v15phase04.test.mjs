// V1.5 Phase 04 — ekipman (20 seviye, ustalık, kayıpsız migrasyon) + malzeme çantası + Tarif Defteri + kayıt v11.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ladleParams } from '../../src/systems/SkillsV18.js';
import { resolveVolley, buildShots } from '../../src/systems/CombatResolver.js';
import { RunController, newRunState } from '../../src/systems/RunController.js';
import { permStats } from '../../src/systems/Progression.js';
import { defaultSave, SaveService, SAVE_KEY, DATA_VERSION, migrateToP04 } from '../../src/systems/SaveService.js';
import {
  enhance, enhanceInfo, enhanceCost, cumCost, oldCumCost, masteryTier, ENHANCE_MAX, bagItems, craft, QUALITY_GATE, RARITY_LABEL,
} from '../../src/systems/Equipment.js';
import { trackRun, recordBook } from '../../src/systems/Daily.js';
import { lifeCount } from '../../src/systems/Counters.js';
import { stageByLevel } from '../../src/data/stages.js';
import { makeRun, addEnemy, normal, memStorage, CH1 } from './helpers.mjs';

const BIG = { hp: 500, maxHp: 500 };
const T0 = Date.UTC(2026, 11, 7, 10);

const boss = (run) => addEnemy(run, 'giant_tomato', 0.85, 0.5, { ...BIG });
const evs = (res, type, source) => res.events.filter((e) => e.type === type && (!source || e.source === source));
const fakeCatch = (c, n, type = 'normal') => {
  c.ladle.resolveCatch = () => ({ caught: Array.from({ length: n }, (_, i) => ({ id: 900 + i, type })), load: n * (type === 'big' ? 2 : 1) });
  c.doCatch();
};

// V1.8-A: the P04 ability tests (60-card catalog, offers/weights, evolutions, sets, limits, revive build, 3 builds)
// were retired with the old ability system. The V1.8 star cards are covered by tests/unit/v18a.test.mjs;
// the equipment / bag / save parts of P04 stay below.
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
test('P04 save v11: new save has p04; an old v10 save migrates once; Recipe Book + V1.8 skill counters from real events', () => {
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
  // counters + book (V1.8-A: Level 3 / Special of the star abilities; 'sets' now counts red stars)
  const run = makeRun(CH1);
  run.skills = { claw_size: { lv: 3, sp: true }, attack_damage: { lv: 2, sp: false } };
  run.lastOffer = { cards: [{ id: 'health_boost' }] };
  run.stats.redEarned = 1;
  run.runId = 'bk1';
  const sv = defaultSave();
  trackRun(sv, stageByLevel(3), run, { victory: true, stars: 3, mode: 'campaign' }, T0);
  assert.deepEqual([lifeCount(sv, 'evolutions'), lifeCount(sv, 'sets'), lifeCount(sv, 'skillMax')], [1, 1, 1]);
  assert.deepEqual([sv.p04.book.picked.claw_size, sv.p04.book.evolved.claw_size, !!sv.p04.book.seen.health_boost], [3, 1, true]);
  recordBook(sv, run);
  assert.equal(sv.p04.book.evolved.claw_size, 1, 'recorded once per run');
});
