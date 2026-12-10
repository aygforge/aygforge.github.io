// tests/unit/modes.test.mjs — Phase 10 Complete Endgame: 6 modes, 30 trials, 20 modifiers, 120 Nightmare chapters,
// 720 / 480 totals, independent records, chain resume, one-time rewards, daily clock rollback.
import './_storage.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Save } from '../../src/core/SaveManager.js';
import { Progression } from '../../src/systems/Progression.js';
import { Modes } from '../../src/systems/GameModeController.js';
import { CHAPTERS, EPISODE_ORDER, epFirst } from '../../src/data/chapters.js';
import { CONFIG } from '../../src/data/config.js';
import { BOSS_RUSH_TIERS, MM_BASE, MODES, MODIFIERS, MODIFIER_CONFLICTS, TIME_TRIALS, compatible, endlessCurve, modifierMM, nightmareMM } from '../../src/data/modes.js';
import { nightmareDef } from '../../src/systems/BossArena.js';
import { BOSSES } from '../../src/data/bosses.js';

let seq = 50000;
const baseStats = o => Object.assign({ kills: 4, eliteKills: 0, pkgPct: 0.9, pkgDmg: 2, time: 30, playerDmg: 10, hp: 60, maxHp: 100, pkgHp: 90, pkgMax: 100, steamHits: 0, hazHits: 0, impacts: 0, risky: false, drops: 1, dropsTotal: 1 }, o);
const mk = (n, mode, ctx, o = {}, extra = {}) => Object.assign({ id: 'u' + seq, seq: ++seq, ch: CHAPTERS[n - 1], n, mode, ctx, mm: Object.assign({}, MM_BASE, extra.mm || {}), success: true, reason: null,
  stats: baseStats(o), skills: ['double_order'], evos: [], level: 3, xp: 1.5, pendingPicks: 0, timer: CHAPTERS[n - 1].timer }, extra);
function fresh(beaten = 10) { Save.reset(); const s = Save.data; EPISODE_ORDER.slice(0, beaten).forEach(ep => { s.bossClears[ep] = true; }); s.unlocked = Math.min(120, beaten * 12 + 1); Save.write(); return s; }

test('6 modes, 20 modifiers, 30 trials, 3 boss rush tiers; unlock rules (E1 / E3 / E10)', () => {
  assert.equal(MODES.length, 6); assert.ok(MODES.every(m => m.implemented));
  assert.equal(MODIFIERS.length, 20); assert.equal(new Set(MODIFIERS.map(m => m.id)).size, 20);
  assert.equal(TIME_TRIALS.length, 30); assert.equal(new Set(TIME_TRIALS.map(t => t.id)).size, 30);
  EPISODE_ORDER.forEach(ep => assert.equal(TIME_TRIALS.filter(t => t.ep === ep).length, 3));
  assert.equal(TIME_TRIALS.length * 4, 120); // 120 one-time grade rewards
  for (const t of TIME_TRIALS) { assert.ok(!CHAPTERS[t.n - 1].boss); assert.ok(t.t[0] < t.t[1] && t.t[1] < t.t[2] && t.t[2] <= t.t[3] && t.t[3] < CHAPTERS[t.n - 1].timer, t.id); }
  assert.equal(BOSS_RUSH_TIERS.length, 3);
  fresh(0); assert.ok(Modes.unlocked('campaign')); ['endless', 'timeAttack', 'daily', 'bossRush', 'nightmare'].forEach(m => assert.ok(!Modes.unlocked(m), m));
  fresh(1); assert.ok(Modes.unlocked('timeAttack') && Modes.unlocked('daily') && !Modes.unlocked('endless'));
  fresh(3); assert.ok(Modes.unlocked('endless') && Modes.unlocked('bossRush') && Modes.rushUnlocked('mini') && !Modes.rushUnlocked('adv') && !Modes.unlocked('nightmare'));
  fresh(10); assert.ok(Modes.unlocked('nightmare') && Modes.rushUnlocked('grand'));
});

test('every modifier changes at least one runtime parameter or settlement goal; conflict matrix is symmetric', () => {
  for (const m of MODIFIERS) {
    const mm = modifierMM([m.id]), changed = Object.keys(MM_BASE).filter(k => mm[k] !== MM_BASE[k]);
    assert.ok(changed.length >= 1, m.id);
  }
  for (const [a, b] of MODIFIER_CONFLICTS) { assert.ok(!compatible(a, b) && !compatible(b, a)); assert.ok(MODIFIERS.some(x => x.id === a) && MODIFIERS.some(x => x.id === b)); }
  const mm = modifierMM(['luckyDelivery', 'shieldedElites']); assert.ok(Math.abs(mm.reward - 1.21) < 1e-9); assert.ok(Math.abs(mm.crit - 0.1) < 1e-9);
  const n = nightmareMM(); assert.deepEqual([n.ehp, n.edmg, n.espd, n.haz, n.reward], [1.6, 1.4, 1.15, 1.35, 2]);
  assert.deepEqual([1, 5, 10, 20, 30].map(k => { const c = endlessCurve(k); return [+c.hp.toFixed(2), +c.dmg.toFixed(2)]; }), [[1, 1], [1.3, 1.2], [1.7, 1.45], [2.5, 1.95], [3.3, 2.45]]);
});

test('Nightmare: own 120 chapters / 360 stars / 240 mastery; campaign + nightmare totals 720 / 480; ×2 reward; isolated', () => {
  const s = fresh(10);
  const t0 = Modes.totals(); assert.equal(t0.starsMax, 720); assert.equal(t0.masteryMax, 480);
  const camp = JSON.stringify({ c: s.completed, st: s.stars, u: s.unlocked, b: s.bossClears, m: s.mastery2 });
  assert.ok(Modes.nmOpen(1) && !Modes.nmOpen(2));
  const ch = CHAPTERS[0], coins0 = s.coins;
  const r = Modes.settle(mk(1, 'nightmare', { n: 1 }, { time: 1, pkgPct: 1, playerDmg: 0 }, { mm: nightmareMM() }));
  assert.ok(r.success && r.stars >= 1 && s.nm.completed[0] && s.nm.unlocked === 2);
  assert.equal(JSON.stringify({ c: s.completed, st: s.stars, u: s.unlocked, b: s.bossClears, m: s.mastery2 }), camp); // campaign untouched
  assert.ok(s.coins - coins0 >= ch.coins * 2, 'reward ×2');
  // nightmare boss gate: chapter 13 stays locked until the nightmare Coffee boss is beaten
  for (let n = 2; n <= 12; n++) Modes.settle(mk(n, 'nightmare', { n }, {}, { mm: nightmareMM() }));
  assert.equal(s.nm.unlocked, 12);
  Modes.settle(mk(12, 'nightmare', { n: 12 }, { bossKill: true }, { mm: nightmareMM() }));
  assert.ok(s.nm.bossClears.COF && s.nm.unlocked === 13 && Modes.nmOpen(13));
  // a duplicate settlement (same run id / seq) never pays twice
  const dup = mk(3, 'nightmare', { n: 3 }); const c1 = Modes.settle(dup), coins1 = s.coins; dup.settled = c1; Modes.settle(dup); assert.equal(s.coins, coins1);
  // save round trip keeps the namespace
  const v = Save.validate(JSON.parse(JSON.stringify(s))); assert.equal(v.nm.unlocked, 13); assert.ok(v.nm.bossClears.COF && v.nm.completed[11]);
});

test('Nightmare boss combos differ from the campaign pools for every boss', () => {
  for (const id in BOSSES) { const d = BOSSES[id], n = nightmareDef(d); assert.notDeepEqual(n.pools, d.pools, id); n.pools.forEach(p => p.forEach(x => x.split('+').forEach(a => assert.ok(d.attacks[a.replace(/\d+$/, '')], id + ' ' + a)))); }
});

test('Time Attack: failed run is no record; grades pay once (120 one-time rewards); records independent', () => {
  const s = fresh(10), t = TIME_TRIALS[0], camp = JSON.stringify(s.stars);
  const coins0 = s.coins; Modes.settle(mk(t.n, 'timeAttack', { trial: t.id }, { time: 5 }, { success: false, reason: 'hp' }));
  assert.equal(s.modes.ta.best[t.id], undefined); assert.equal(s.coins, coins0);
  const r = Modes.settle(mk(t.n, 'timeAttack', { trial: t.id }, { time: t.t[2] })); // silver -> silver + bronze
  assert.equal(r.grade, 2); assert.deepEqual(r.grades.sort(), [2, 3]); assert.equal(s.coins - coins0, CONFIG.modes.timeAttack.coins[2] + CONFIG.modes.timeAttack.coins[3]);
  const r2 = Modes.settle(mk(t.n, 'timeAttack', { trial: t.id }, { time: t.t[0] })); // platinum -> gold + platinum only
  assert.deepEqual(r2.grades.sort(), [0, 1]); assert.equal(s.modes.ta.best[t.id], t.t[0]);
  const c2 = s.coins; Modes.settle(mk(t.n, 'timeAttack', { trial: t.id }, { time: t.t[0] - 1 })); assert.equal(s.coins, c2, 'no grade pays twice');
  assert.equal(Modes.taRewardsClaimed(), 4); assert.equal(JSON.stringify(s.stars), camp);
});

test('Daily: deterministic per date, fixed on first entry, one reward per day, clock rollback reopens nothing', () => {
  const s = fresh(10); let now = new Date(2026, 11, 10, 12); Modes.setClock(() => now);
  const a = Modes.dailyInfo(); assert.equal(a.date, '2026-12-10'); assert.ok(a.mods.length <= 2); if (a.mods.length === 2) assert.ok(compatible(a.mods[0], a.mods[1]));
  s.unlocked = 5; const a2 = Modes.dailyInfo(); assert.deepEqual([a2.n, a2.mods, a2.seed], [a.n, a.mods, a.seed]); // fixed on first entry
  const save = JSON.parse(JSON.stringify(s)); Save.reset(); Object.assign(Save.data, Save.validate(save)); assert.deepEqual(Modes.dailyInfo().mods, a.mods);
  const c0 = Save.data.coins, r = Modes.settle(mk(a.n, 'daily', { date: a.date, mods: a.mods }, {}, { mm: modifierMM(a.mods) }));
  assert.ok(r.special && Save.data.coins > c0); const c1 = Save.data.coins;
  const lv = () => Object.entries(Save.data.ledger.grants).filter(([k]) => k.startsWith('lvl:')).reduce((t, [, v]) => t + v, 0), l1 = lv();
  Modes.settle(mk(a.n, 'daily', { date: a.date, mods: a.mods })); assert.equal(Save.data.coins - (lv() - l1), c1, 'second clear same day: no reward (Phase 11 career level rewards aside)');
  now = new Date(2026, 11, 11, 9); const b = Modes.dailyInfo(); assert.equal(b.date, '2026-12-11'); assert.ok(!b.claimed);
  now = new Date(2026, 11, 9, 9); const back = Modes.dailyInfo(); assert.equal(back.date, '2026-12-11', 'clock set back: the last seen day stays'); // monotonic
  now = new Date(2026, 11, 10, 9); assert.equal(Modes.dailyInfo().date, '2026-12-11');
  // other dates differ deterministically
  const seeds = new Set(); for (let d = 1; d <= 20; d++) { now = new Date(2027, 0, d); seeds.add(Modes.dailyInfo().seed); } assert.equal(seeds.size, 20);
  Modes.setClock(null);
});

test('Endless: chain resumes at the delivery boundary, support choice once, boss every 5th, death records and ends', () => {
  fresh(10); const sp1 = Modes.spec({ mode: 'endless', fresh: true }); assert.ok(sp1 && sp1.opts.ctx.k === 1 && !sp1.opts.carry);
  const id = Save.data.modes.endless.chain.id;
  const run1 = mk(sp1.n, 'endless', sp1.opts.ctx, { hp: 50, maxHp: 100 }); Modes.settle(run1);
  assert.ok(Save.data.modes.endless.chain.pending && Save.data.modes.endless.chain.idx === 1);
  assert.equal(Modes.spec({ mode: 'endless' }), null, 'support choice comes first');
  // reload in between: chain survives validation
  const v = Save.validate(JSON.parse(JSON.stringify(Save.data))); assert.equal(v.modes.endless.chain.id, id); assert.ok(v.modes.endless.chain.pending);
  assert.ok(Modes.endlessChoice('heal')); assert.ok(!Modes.endlessChoice('coins'), 'one choice per boundary');
  assert.equal(Save.data.modes.endless.chain.carry.hpFrac, 0.65);
  for (let k = 2; k <= 5; k++) {
    const sp = Modes.spec({ mode: 'endless' }); assert.equal(sp.opts.ctx.k, k); assert.deepEqual(sp.opts.carry.skills, ['double_order']);
    if (k === 5) { assert.ok(CHAPTERS[sp.n - 1].boss, 'boss delivery'); assert.ok(sp.opts.mm.ehp > 1.29 && sp.opts.mm.edmg > 1.19); }
    else assert.ok(!CHAPTERS[sp.n - 1].boss);
    Modes.settle(mk(sp.n, 'endless', sp.opts.ctx, { bossKill: k === 5 })); assert.ok(Modes.endlessChoice('coins'));
  }
  const sp6 = Modes.spec({ mode: 'endless' }), r = Modes.settle(mk(sp6.n, 'endless', sp6.opts.ctx, {}, { success: false, reason: 'hp' }));
  assert.ok(!r.chainAlive && Save.data.modes.endless.chain === null); assert.equal(Save.data.modes.endless.best.deliveries, 5); assert.equal(Save.data.modes.endless.best.bosses, 1); assert.ok(Save.data.modes.endless.best.score > 0);
  // a stale settlement of an old chain pays nothing
  const c = Save.data.coins; Modes.settle(mk(sp6.n, 'endless', sp6.opts.ctx)); assert.equal(Save.data.coins, c);
});

test('Boss Rush: beaten bosses only, choice between arenas, death ends, tier reward once; campaign untouched', () => {
  fresh(3); const camp = JSON.stringify({ b: Save.data.bossClears, st: Save.data.stars });
  assert.equal(Modes.spec({ mode: 'bossRush', tier: 'adv', fresh: true }), null, 'advanced locked at E3');
  const sp = Modes.spec({ mode: 'bossRush', tier: 'mini', fresh: true }); assert.equal(sp.opts.startAt, 'arena'); assert.equal(sp.n, epFirst('COF') + 11);
  assert.deepEqual(Save.data.modes.rush.chain.list, ['COF', 'BRG', 'SUS']);
  const c0 = Save.data.coins;
  for (let i = 0; i < 3; i++) {
    const p = Modes.spec({ mode: 'bossRush' }); assert.equal(p.opts.ctx.i, i);
    const r = Modes.settle(mk(p.n, 'bossRush', p.opts.ctx, { bossKill: true, time: 10 }));
    if (i < 2) { assert.ok(r.chainAlive); assert.ok(Modes.rushChoice(i ? 'skill' : 'heal')); } else { assert.ok(r.cleared && r.tierReward === CONFIG.modes.bossRush.tiers.mini.coins); }
  }
  assert.ok(Save.data.modes.rush.clears.mini && Save.data.modes.rush.best.mini > 0); const c1 = Save.data.coins; assert.ok(c1 - c0 >= CONFIG.modes.bossRush.tiers.mini.coins);
  // second clear: step coins only, tier reward never again
  for (let i = 0; i < 3; i++) { const p = Modes.spec({ mode: 'bossRush', tier: i ? undefined : 'mini', fresh: !i }); Modes.settle(mk(p.n, 'bossRush', p.opts.ctx, { bossKill: true })); if (i < 2) Modes.rushChoice('heal'); }
  assert.equal(Save.data.coins - c1, CONFIG.modes.bossRush.stepCoins * 3);
  // death ends the chain
  const p = Modes.spec({ mode: 'bossRush', tier: 'mini', fresh: true }); Modes.settle(mk(p.n, 'bossRush', p.opts.ctx, {}, { success: false, reason: 'bossTime' }));
  assert.equal(Save.data.modes.rush.chain, null);
  assert.equal(JSON.stringify({ b: Save.data.bossClears, st: Save.data.stars }), camp);
});

test('mode records are independent and survive validation; a campaign settle never touches mode data', () => {
  const s = fresh(10); s.modes.ta.best.TA_COF_1 = 33.3; s.modes.endless.best.score = 999; s.modes.rush.best.mini = 120; s.nm.stars[0] = 2; s.nm.completed[0] = true; s.nm.starMask[0] = 3;
  const before = JSON.stringify({ m: s.modes, nm: s.nm });
  Progression.settle({ id: 'cmp' + seq, seq: ++seq, ch: CHAPTERS[0], n: 1, success: true, reason: null, stats: baseStats({}), skills: [], mods: {} });
  assert.equal(JSON.stringify({ m: s.modes, nm: s.nm }), before);
  const v = Save.validate(JSON.parse(JSON.stringify(s))); assert.equal(v.modes.ta.best.TA_COF_1, 33.3); assert.equal(v.modes.endless.best.score, 999); assert.equal(v.nm.stars[0], 2);
  // damaged chains are dropped, never half-resumed
  const bad = JSON.parse(JSON.stringify(s)); bad.modes.endless.chain = { id: 'x', seed: 1, pending: true, carry: null }; bad.modes.rush.chain = { id: 'y', tier: 'mini', list: ['XXX'] };
  const v2 = Save.validate(bad); assert.equal(v2.modes.endless.chain, null); assert.equal(v2.modes.rush.chain, null);
});
