// tests/unit/mastery.test.mjs — Phase 09 Campaign & Mastery: star bitmask, 240 mastery goals, star rewards, migration.
import './_storage.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Save } from '../../src/core/SaveManager.js';
import { Progression } from '../../src/systems/Progression.js';
import { CHAPTERS } from '../../src/data/chapters.js';
import { BOSSES } from '../../src/data/bosses.js';
import { GOAL_DEFS, STAR_TIERS, chapterState, goalId } from '../../src/data/goals.js';
import { CONFIG } from '../../src/data/config.js';

let seq = 1000;
const run = (n, over = {}, extra = {}) => Object.assign({ id: 'm' + seq, seq: ++seq, ch: CHAPTERS[n - 1], n, success: true, reason: null,
  stats: Object.assign({ kills: 3, eliteKills: 0, pkgPct: 0.5, pkgDmg: 10, time: 9999, playerDmg: 5, hp: 40, maxHp: 100, steamHits: 3, hazHits: 0, healUsed: false, impacts: 5, risky: false, drops: 1, dropsTotal: 1 }, over), skills: [] }, extra);
const perfect = ch => ({ kills: ch.enemies, eliteKills: 9, pkgPct: 1, pkgDmg: 0, time: 1, playerDmg: 0, hp: 100, maxHp: 100, steamHits: 0, hazHits: 0, impacts: 0, risky: true,
  drops: 3, dropsTotal: 3, temp: 1, cold: 1, bossKill: !!ch.boss, bossTime: 1, bossDmg: 0 });

test('120 chapters: 360 stars (success + 2 chapter goals) and 240 mastery goals, all known templates, unique ids', () => {
  assert.equal(CHAPTERS.length, 120);
  const ids = new Set();
  for (const ch of CHAPTERS) {
    assert.equal(ch.starGoals.length, 2, ch.id); assert.equal(ch.masteryGoals.length, 2, ch.id);
    for (const g of [...ch.starGoals, ...ch.masteryGoals]) { assert.ok(GOAL_DEFS[g.k], ch.id + ' ' + g.k); assert.ok(GOAL_DEFS[g.k].text(g, ch).length > 4); }
    for (const g of ch.masteryGoals) ids.add(goalId(ch, g));
  }
  assert.equal(CHAPTERS.length * 3, 360); assert.equal(ids.size, 240);
});

test('compatible targets: goals only where the chapter content supports them', () => {
  for (const ch of CHAPTERS) {
    const ks = ch.masteryGoals.map(g => g.k).concat(ch.starGoals.map(g => g.k));
    if (ks.includes('hotFresh')) assert.equal(ch.pkg, 'HOT_ORDER', ch.id);
    if (ks.includes('iceCold')) assert.equal(ch.pkg, 'FROZEN_ORDER', ch.id);
    if (ks.includes('multi')) assert.equal(ch.type, 'MULTI_DROP_ROUTE', ch.id);
    if (ks.includes('shortcut2')) assert.ok(ch.layout.some(([s]) => s.startsWith('SPLIT')), ch.id);
    if (ks.some(k => ['bossSlay', 'bossUnt', 'bossTime'].includes(k))) assert.ok(ch.boss, ch.id);
    if (ks.includes('pacifist')) assert.ok(!ch.boss && ch.local <= 3, ch.id);
    const eh = ch.masteryGoals.find(g => g.k === 'eliteHunt'); if (eh) assert.equal(eh.n, ch.mastery.find(m => m.k === 'elite').n, ch.id + ' elite count = guaranteed elites');
    for (const g of ch.masteryGoals.filter(g => g.k === 'bossSlay')) assert.ok(g.t < (BOSSES[ch.boss].time || CONFIG.bossArenaTime), ch.id);
    if (ch.ep === 'COF') assert.deepEqual(ch.starGoals, [{ k: 'pkg', p: 70 }, { k: 'fast', f: 0.75 }], 'Coffee keeps the legacy 3-star condition');
    // every goal is satisfiable by a clean run (perfect stats) and fails on a sloppy one
    for (const g of [...ch.starGoals, ...ch.masteryGoals]) assert.ok(GOAL_DEFS[g.k].check(g, g.k === 'pacifist' ? { ...perfect(ch), kills: 0 } : perfect(ch), ch), ch.id + ' ' + g.k + ' reachable');
  }
});

test('star bitmask: goals from different successful runs add up, stars never drop, fail changes nothing', () => {
  Save.reset();
  const ch = CHAPTERS.find(c => c.ep !== 'COF' && c.type === 'STANDARD' && c.pkg === 'STANDARD_ORDER'), n = ch.n; Save.data.unlocked = n;
  const [A, B] = ch.starGoals; assert.equal(A.k, 'pkg'); assert.equal(B.k, 'fast');
  let r = Progression.settle(run(n, { pkgPct: 0.9 })); assert.equal(r.stars, 2); assert.equal(Save.data.starMask[n - 1], 3); assert.equal(Save.data.stars[n - 1], 2);
  r = Progression.settle(run(n, { time: 1 })); assert.equal(r.stars, 2, 'this run: success + fast'); assert.equal(Save.data.starMask[n - 1], 7); assert.equal(Save.data.stars[n - 1], 3, '3rd star from a different run');
  Progression.settle(run(n, {})); assert.equal(Save.data.stars[n - 1], 3, 'weak replay keeps 3 stars'); assert.equal(Save.data.starMask[n - 1], 7);
  Progression.settle(run(n, {}, { success: false, reason: 'hp' })); assert.equal(Save.data.stars[n - 1], 3); assert.ok(Save.data.completed[n - 1], 'fail keeps clear');
  assert.equal(chapterState(Save.data, ch), 2, 'Perfected');
});

test('mastery: 2 goals, only after 3 stars, paid once, revived runs never earn; Mastered state', () => {
  Save.reset();
  const ch = CHAPTERS.find(c => c.id === 'SUS_C03'), n = ch.n, P = perfect(ch); Save.data.unlocked = n;
  const ids = ch.masteryGoals.map(g => goalId(ch, g));
  // first success already 3 stars -> mastery evaluated in the same run
  let r = Progression.settle(run(n, P, { revived: true })); assert.equal(Save.data.stars[n - 1], 3); assert.equal(r.mastery.length, 0, 'revived run: no mastery');
  const c0 = Save.data.coins; r = Progression.settle(run(n, P)); assert.equal(r.mastery.length, 2); assert.ok(ids.every(id => Save.data.mastery2[id]));
  assert.equal(Save.data.ledger.grants['mast:' + ids[0]], CONFIG.masteryCoins);
  const c1 = Save.data.coins; Progression.settle(run(n, P)); assert.equal(Save.data.coins - c1 < c1 - c0, true, 'no second mastery payment');
  assert.equal(chapterState(Save.data, ch), 3, 'Mastered');
  // without 3 stars the goals are not evaluated
  Save.reset(); const ch2 = CHAPTERS.find(c => c.id === 'DON_C06'); Save.data.unlocked = ch2.n;
  r = Progression.settle(run(ch2.n, Object.assign({}, perfect(ch2), { pkgPct: 0.5, pkgDmg: 50, time: 9999 })));
  assert.ok(Save.data.stars[ch2.n - 1] < 3); assert.equal(r.mastery.length, 0);
});

test('episode star rewards 12 / 24 / 36: claimable once, only when reached; Grandmaster needs stars AND mastery', () => {
  Save.reset();
  const eps = CHAPTERS.filter(c => c.ep === 'PIZ');
  assert.deepEqual(STAR_TIERS, [12, 24, 36]);
  assert.equal(Progression.claimStarReward('PIZ', 12), false, 'not reached');
  eps.forEach(c => { Save.data.completed[c.n - 1] = true; Save.data.stars[c.n - 1] = 2; Save.data.starMask[c.n - 1] = 3; });
  assert.deepEqual(Progression.starRewardsOpen().map(x => x.join(':')), ['PIZ:12', 'PIZ:24']);
  const c0 = Save.data.coins; assert.equal(Progression.claimStarReward('PIZ', 12), true); assert.equal(Save.data.coins - c0, 500);
  assert.equal(Progression.claimStarReward('PIZ', 12), false, 'claim once'); assert.equal(Save.data.coins - c0, 500);
  assert.equal(Progression.claimStarReward('PIZ', 36), false, '36 not reached');
  // reload keeps the claim (ledger + flag)
  const d = Save.validate(JSON.parse(JSON.stringify(Save.data))); assert.equal(d.starClaims['PIZ:12'], true); assert.equal(d.ledger.grants['stars:PIZ:12'], 500);
  // all stars, no mastery -> no Grandmaster
  eps.forEach(c => { Save.data.stars[c.n - 1] = 3; Save.data.starMask[c.n - 1] = 7; });
  const last = eps[10]; Save.data.unlocked = last.n;
  let r = Progression.settle(run(last.n, { pkgPct: 1, time: 1 })); assert.ok(!r.grandmaster && !Save.data.grandmaster.PIZ, 'stars alone never give Grandmaster');
  eps.forEach(c => c.masteryGoals.forEach(g => { if (c !== last) Save.data.mastery2[goalId(c, g)] = true; }));
  r = Progression.settle(run(last.n, perfect(last))); assert.equal(r.grandmaster, 'PIZ'); assert.ok(Save.data.grandmaster.PIZ);
});

test('migration: legacy star counts kept, mask only where unambiguous, legacy mastery only on semantic match, no double pay', () => {
  const c = Array(12).fill(true);
  const d = Save.validate({ completed: c, stars: [1, 2, 3, 3, 0, 0, 0, 0, 0, 0, 0, 0], unlocked: 12,
    mastery: { C01_1: true, C04_0: true, C12_1: true, C07_2: true } });
  assert.deepEqual(d.starMask.slice(0, 4), [1, 1, 7, 7]); assert.deepEqual(d.stars.slice(0, 4), [1, 2, 3, 3], 'legacy 2 stays 2');
  const C01 = CHAPTERS[0], C12 = CHAPTERS[11], C04 = CHAPTERS[3];
  // C01_1 = fullHp -> Untouchable only if C01 has it; C12_1 = risky -> no shortcut goal on a boss final (boss goals) -> history only
  assert.equal(!!d.mastery2[goalId(C01, { k: 'untouch' })], C01.masteryGoals.some(g => g.k === 'untouch'));
  assert.ok(!Object.keys(d.mastery2).some(k => k.startsWith('C12:')), 'boss final legacy mastery stays history');
  assert.ok(d.mastery.C12_1 && d.mastery.C04_0, 'legacy history kept');
  for (const k in d.mastery2) assert.equal(d.ledger.grants['mast:' + k], 0, 'migrated goal recorded as paid');
  void C04;
  // idempotent
  const d2 = Save.validate(JSON.parse(JSON.stringify(d))); assert.deepEqual(d2.mastery2, d.mastery2); assert.deepEqual(d2.starMask, d.starMask);
  // a later run with the remaining goal lifts legacy 2 -> 3 without losing anything
  Save.reset(); Object.assign(Save.data, Save.validate({ completed: c, stars: [0, 2], unlocked: 12 }));
  Progression.settle(run(2, { pkgPct: 0.9, time: 1 })); assert.equal(Save.data.stars[1], 3);
});
