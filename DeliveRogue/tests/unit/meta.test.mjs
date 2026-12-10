// tests/unit/meta.test.mjs — Phase 11 Complete MetaHub: exact counts (100/7/60/60/216/36/12/30/25), canonical
// telemetry commit (idempotent), daily/weekly periods (rollover, pending, clock rollback), contracts in order,
// events (rotation + one bonus per run), milestones, Courier Book, Trophy Room, legacy save seeding.
import './_storage.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Save } from '../../src/core/SaveManager.js';
import { Clock } from '../../src/core/Clock.js';
import { Progression } from '../../src/systems/Progression.js';
import { Modes } from '../../src/systems/GameModeController.js';
import { Meta } from '../../src/systems/Meta.js';
import { CHAPTERS, EPISODE_ORDER, EPISODE_KEY } from '../../src/data/chapters.js';
import { goalId } from '../../src/data/goals.js';
import { MM_BASE, TIME_TRIALS } from '../../src/data/modes.js';
import { ENEMY_ORDER } from '../../src/data/enemies.js';
import { SKILLS, EVOLUTIONS } from '../../src/data/skills.js';
import { PACKAGE_IDS } from '../../src/data/packages.js';
import { SKIN_IDS } from '../../src/data/cosmetics.js';
import { GARAGE_ORDER } from '../../src/data/garage.js';
import { CAREER_MAX, RANKS, rankOf, DAILY_TEMPLATES, WEEKLY_TEMPLATES, CONTRACTS, MILESTONES, EVENTS, TROPHIES, BOOK_PARTS, levelReward } from '../../src/data/meta.js';

let seq = 90000;
const baseStats = o => Object.assign({ kills: 6, eliteKills: 1, pkgPct: 0.95, pkgDmg: 1, time: 20, playerDmg: 0, hp: 80, maxHp: 100, pkgHp: 95, pkgMax: 100, steamHits: 0, hazHits: 0, impacts: 0, risky: false, drops: 1, dropsTotal: 1, progress: 1 }, o);
const mk = (n, o = {}, extra = {}) => Object.assign({ id: 'm' + seq, seq: ++seq, ch: CHAPTERS[n - 1], n, mode: 'campaign', mm: Object.assign({}, MM_BASE), success: true, reason: null,
  stats: baseStats(o), skills: ['double_order'], evos: [], pickN: 2, level: 3, xp: 1, pendingPicks: 0, timer: CHAPTERS[n - 1].timer, pkg: { id: CHAPTERS[n - 1].pkg, ruleId: CHAPTERS[n - 1].pkg } }, extra);
let now = new Date(2026, 11, 10, 12); Clock.setClock(() => now);
function fresh() { Save.reset(); Meta.tick(); return Save.data; }
const lvlSum = () => Object.entries(Save.data.ledger.grants).filter(([k]) => k.startsWith('lvl:')).reduce((t, [, v]) => t + v, 0);

test('exact catalog counts: career 100 / 7 ranks, 30 daily, 25 weekly, 12×5 contracts, 60 milestones, 216 book, 36 trophies, 12 events', () => {
  assert.equal(CAREER_MAX, 100); assert.equal(RANKS.length, 7); assert.deepEqual(RANKS.map(r => r.from), [1, 10, 20, 35, 50, 75, 100]);
  assert.equal(DAILY_TEMPLATES.length, 30); assert.equal(new Set(DAILY_TEMPLATES.map(t => t.id)).size, 30);
  assert.equal(WEEKLY_TEMPLATES.length, 25); assert.equal(new Set(WEEKLY_TEMPLATES.map(t => t.id)).size, 25);
  assert.equal(CONTRACTS.length, 12); assert.equal(CONTRACTS.reduce((a, c) => a + c.t.length, 0), 60);
  CONTRACTS.forEach(c => { assert.equal(c.r.length, 5); for (let i = 1; i < 5; i++) assert.ok(c.t[i] > c.t[i - 1] && c.r[i] > c.r[i - 1], c.id); });
  assert.deepEqual(CONTRACTS.find(c => c.id === 'pro').t, [10, 25, 50, 100, 250]); assert.deepEqual(CONTRACTS.find(c => c.id === 'pro').r, [250, 500, 1000, 2000, 4000]);
  assert.deepEqual(CONTRACTS.find(c => c.id === 'stars').t, [12, 36, 120, 360, 720]); assert.deepEqual(CONTRACTS.find(c => c.id === 'mastery').t, [5, 20, 60, 120, 480]);
  assert.equal(MILESTONES.length, 60); assert.equal(new Set(MILESTONES.map(m => m.id)).size, 60);
  const split = {}; MILESTONES.forEach(m => { split[m.cat] = (split[m.cat] || 0) + 1; });
  assert.deepEqual(split, { delivery: 10, combat: 10, boss: 10, garage: 8, skill: 8, endgame: 8, hidden: 6 });
  ['m_first', 'm_five', 'm_ten', 'm_elite', 'm_3star', 'm_ch7', 'm_coffee', 'm_burger', 'm_sushi', 'm_doner', 'm_dessert', 'm_pizza', 'm_veg', 'm_fish', 'm_kumpir', 'm_taco', 'm_campaign', 'm_18', 'm_36']
    .forEach(id => assert.ok(MILESTONES.some(m => m.id === id), 'legacy id kept: ' + id));
  assert.ok(MILESTONES.filter(m => m.cat === 'hidden').every(m => m.hidden));
  assert.deepEqual(BOOK_PARTS, { district: 10, monster: 100, upgrade: 8, skill: 60, evo: 20, package: 12, skin: 6 });
  assert.equal(Object.values(BOOK_PARTS).reduce((a, b) => a + b, 0), 216);
  assert.equal(ENEMY_ORDER.length, 100); assert.equal(SKILLS.length, 60); assert.equal(EVOLUTIONS.length, 20); assert.equal(PACKAGE_IDS.length, 12); assert.equal(SKIN_IDS.length, 6); assert.equal(GARAGE_ORDER.length, 8);
  assert.equal(TROPHIES.length, 36); assert.equal(new Set(TROPHIES.map(t => t.id)).size, 36);
  assert.deepEqual(['champion', 'grandmaster', 'nightmare', 'endgame'].map(c => TROPHIES.filter(t => t.cat === c).length), [10, 10, 10, 6]);
  assert.equal(EVENTS.length, 12); assert.equal(new Set(EVENTS.map(e => e.id)).size, 12);
});

test('career: 100 + 60·(L−1) XP, hard cap at 100, ranks, level rewards paid exactly once', () => {
  const s = fresh(); assert.equal(rankOf(1).id, 'rookie'); assert.equal(rankOf(9).id, 'rookie'); assert.equal(rankOf(10).id, 'street'); assert.equal(rankOf(34).id, 'express');
  assert.equal(rankOf(35).id, 'elite'); assert.equal(rankOf(74).id, 'master'); assert.equal(rankOf(99).id, 'legendary'); assert.equal(rankOf(100).id, 'grandmaster');
  assert.equal(Meta.addXp(s, 100), 1); assert.equal(s.level, 2); assert.equal(s.xp, 0);
  Meta.addXp(s, 1e9); assert.equal(s.level, 100); assert.equal(s.xp, 0); assert.equal(Meta.addXp(s, 500), 0); assert.equal(s.level, 100);
  const c0 = s.coins, paid = Meta.levelRewards(s); assert.ok(paid > 0); assert.equal(s.coins - c0, paid);
  let exp = 0; for (let l = 2; l <= 100; l++) exp += levelReward(l); assert.equal(paid, exp); assert.equal(levelReward(10), 350); assert.equal(levelReward(11), 55);
  assert.equal(Meta.levelRewards(s), 0, 'never twice');
  assert.equal(Meta.career(s).need, 0); assert.equal(Meta.career(s).rank, 'grandmaster');
});

test('canonical telemetry commit: real counters from a settled run; repeated settle / commit never double counts', () => {
  const s = fresh();
  const run = mk(1, { kills: 9, eliteKills: 2, time: 10 }); run.settled = Progression.settle(run);
  const t = Object.assign({}, s.tele);
  assert.equal(t.del, 1); assert.equal(t.kill, 9); assert.equal(t.elite, 2); assert.equal(t['del:mode:campaign'], 1); assert.equal(t['del:ep:COF'], 1);
  assert.equal(t.nodmg, 1); assert.equal(t.pkg90, 1); assert.equal(t.fast, 1); assert.equal(t.skillPick, 2); assert.ok(t.star >= 1); assert.ok(t.coinsRun > 0);
  assert.ok(s.meta.codex.skill.double_order); assert.ok(s.meta.codex.pkg[CHAPTERS[0].pkg]);
  Progression.settle(run); Meta.commitRun(run, { coins: 100 }); assert.deepEqual(s.tele, t, 'idempotent');
  const fail = mk(2, { kills: 3, playerDmg: 50 }, { success: false, reason: 'hp' }); fail.settled = Progression.settle(fail);
  assert.equal(s.tele.fail, 1); assert.equal(s.tele.del, 1); assert.equal(s.tele.kill, 12); assert.equal(s.tele.run, 2);
  const quit = mk(2, {}, { success: false, reason: 'quit', skills: ['rapid_payment'] }); Progression.settle(quit);
  assert.equal(s.tele.run, 2, 'quit counts no run'); assert.ok(s.meta.codex.skill.rapid_payment, 'but the codex records what was picked');
  // endgame modes commit through the same path and earn courier XP
  EPISODE_ORDER.forEach(ep => { s.bossClears[ep] = true; }); s.unlocked = 120;
  const lv = s.level, xp = s.xp, tr = TIME_TRIALS[0], ta = mk(tr.n, { time: tr.t[3] - 1 }, { mode: 'timeAttack', ctx: { trial: tr.id } });
  ta.settled = Modes.settle(ta); assert.equal(s.tele['del:mode:timeAttack'], 1); assert.ok(s.level > lv || s.xp > xp);
  Modes.settle(ta); assert.equal(s.tele['del:mode:timeAttack'], 1);
});

test('daily (3/day from 30) and weekly (5/week from 25): deterministic, only available content, progress from telemetry, claim once', () => {
  const s = fresh(); const d = Meta.tasks('daily'), w = Meta.tasks('weekly');
  assert.equal(d.length, 3); assert.equal(w.length, 5); assert.equal(s.meta.daily.key, '2026-12-10'); assert.equal(s.meta.weekly.key, '2026-12-07');
  // a fresh save never gets a task whose content is locked (no Endless / Nightmare / Boss Rush / elite chapter yet)
  for (let day = 1; day <= 60; day++) {
    now = new Date(2027, 0, day, 10); Meta.refresh(s);
    for (const k of ['daily', 'weekly']) for (const id of s.meta[k].ids) { const tpl = (k === 'daily' ? DAILY_TEMPLATES : WEEKLY_TEMPLATES).find(x => x.id === id); assert.ok(tpl.avail(s), id); }
  }
  assert.ok(!DAILY_TEMPLATES.find(x => x.id === 'd_nm').avail(s) && !DAILY_TEMPLATES.find(x => x.id === 'd_endless').avail(s));
  // same date → same set (deterministic)
  const a = fresh(); now = new Date(2027, 2, 3, 9); Meta.refresh(a); const ids = a.meta.daily.ids.slice(); const b = fresh(); Meta.refresh(b); assert.deepEqual(b.meta.daily.ids, ids);
  // progress + claim
  const t = Meta.tasks('daily')[0];
  assert.equal(Meta.claimTask('daily', t.id), false, 'not done yet'); const s2 = Save.data; // a refused transaction rolls back to a fresh object
  s2.tele[t.m] = (s2.tele[t.m] || 0) + t.n; Save.write();
  const c0 = Save.data.coins, l0 = lvlSum(); assert.ok(Meta.claimTask('daily', t.id)); assert.equal(Save.data.coins - (lvlSum() - l0), c0 + t.r);
  assert.equal(Meta.claimTask('daily', t.id), false, 'claim once'); assert.equal(Meta.claimSet('daily'), false, 'set needs all three');
  for (const x of Meta.tasks('daily')) { Save.data.tele[x.m] = (Save.data.tele[x.m] || 0) + x.n * 2; } Save.write();
  for (const x of Meta.tasks('daily')) Meta.claimTask('daily', x.id);
  const c1 = Save.data.coins; assert.ok(Meta.claimSet('daily')); assert.equal(Save.data.coins, c1 + 250); assert.equal(Meta.claimSet('daily'), false);
});

test('period rollover keeps earned rewards (pending), clock rollback never re-rolls or reopens, no streak penalty', () => {
  now = new Date(2026, 11, 10, 23); const s = fresh();
  const day1 = s.meta.daily.key, t = Meta.tasks('daily')[1]; s.tele[t.m] = (s.tele[t.m] || 0) + t.n; Save.write();
  now = new Date(2026, 11, 11, 0, 5); Meta.tick();
  assert.notEqual(Save.data.meta.daily.key, day1); const p = Save.data.meta.pending.find(x => x.k === 'dq:' + day1 + ':' + t.id);
  assert.ok(p, 'finished-but-unclaimed task moved to pending'); assert.equal(p.r, t.r);
  const c0 = Save.data.coins, l0 = lvlSum(); assert.ok(Meta.claimPending(p.k)); assert.equal(Save.data.coins - (lvlSum() - l0), c0 + t.r); assert.equal(Meta.claimPending(p.k), false);
  // the new day's progress starts from the snapshot (old progress does not leak in)
  assert.ok(Meta.tasks('daily').every(x => x.v === 0));
  // clock set back: the current period stays, nothing is re-rolled or reopened
  const cur = Save.data.meta.daily.key, curIds = Save.data.meta.daily.ids.slice(); now = new Date(2026, 11, 9, 12); Meta.tick();
  assert.equal(Save.data.meta.daily.key, cur); assert.deepEqual(Save.data.meta.daily.ids, curIds);
  // skipping days only rolls once more; nothing is taken away
  const coins = Save.data.coins; now = new Date(2026, 11, 20, 12); Meta.tick(); assert.equal(Save.data.meta.daily.key, '2026-12-20'); assert.equal(Save.data.coins, coins);
  // weekly: Monday-based local week
  assert.equal(Clock.weekStr(new Date(2026, 11, 13, 23)), '2026-12-07'); assert.equal(Clock.weekStr(new Date(2026, 11, 14, 0, 1)), '2026-12-14');
  // validation survives a reload + a hostile pending entry is dropped
  const raw = JSON.parse(JSON.stringify(Save.data)); raw.meta.pending.push({ k: 'bad key!', r: 5 }, { k: 'dq:2026-12-01:d_del3', r: 1e9 });
  const v = Save.validate(raw); assert.ok(v.meta.pending.every(x => /^[a-z]+:/.test(x.k) && x.r <= 1e5)); assert.equal(v.meta.daily.key, '2026-12-20');
});

test('Delivery Board contracts: tiers claimed in order, each once; legacy starter tasks keep their claims', () => {
  const s = fresh();
  assert.equal(Meta.claimContract('pro'), false);
  Save.data.tele.del = 30; Save.write();
  const c0 = Save.data.coins; assert.ok(Meta.claimContract('pro')); assert.equal(Save.data.coins, c0 + 250); assert.ok(Meta.claimContract('pro')); assert.equal(Save.data.coins, c0 + 750);
  assert.equal(Meta.claimContract('pro'), false, 'tier 3 needs 50'); assert.equal(Save.data.meta.contracts.pro, 2);
  Save.data.tele.del = 1000; Save.write(); for (let i = 0; i < 5; i++) Meta.claimContract('pro'); assert.equal(Save.data.meta.contracts.pro, 5); assert.equal(Meta.claimContract('pro'), false);
  assert.ok(['contract:pro:0', 'contract:pro:4'].every(k => Save.data.ledger.grants[k] != null));
  // contract value sources: stars / mastery / garage / evolutions come from real state
  const s2 = Save.data; s2.garage.motor = 10; assert.equal(Meta.contracts().find(c => c.id === 'garage').v, 10);
  s2.meta.codex.evo.payment_storm = 1; assert.equal(Meta.contracts().find(c => c.id === 'evo').v, 1);
  // starter tasks (the 8 original board quests) still work
  s2.stats.deliveries = 3; Save.write(); assert.ok(Progression.claimQuest('q_3del')); assert.equal(Progression.claimQuest('q_3del'), false);
});

test('special events: calendar rotation, locked event replaced by the next open one, bonus once per run, 3 tiers in order', () => {
  const s = fresh(); now = new Date(2026, 11, 10, 12); // week index decides the rotation
  const wk = Clock.weekNo(); assert.ok(Number.isInteger(wk));
  // on a fresh save, a locked event (e.g. Nightmare Week / Endless Marathon) never shows
  const seen = new Set(); for (let w = 0; w < 24; w++) { now = new Date(2027, 0, 4 + w * 7, 12); Meta.refresh(s); seen.add(s.meta.event.id); assert.ok(EVENTS.find(e => e.id === s.meta.event.id).open(s), s.meta.event.id); }
  assert.ok(!seen.has('nightmareWeek') && !seen.has('endlessMarathon') && !seen.has('burgerMadness'));
  EPISODE_ORDER.forEach(ep => { s.bossClears[ep] = true; s.episodes[EPISODE_KEY[ep]] = true; }); s.unlocked = 120;
  const all = new Set(); for (let w = 0; w < 12; w++) { now = new Date(2028, 0, 3 + w * 7, 12); Meta.refresh(s); all.add(s.meta.event.id); } assert.equal(all.size, 12, 'all 12 events rotate once everything is open');
  // force the Golden Delivery week (every successful run matches)
  s.meta.event = { key: Clock.weekStr(), id: 'goldenDelivery', base: s.tele.coinsRun || 0, claimed: 0 }; Save.write();
  const run = mk(5); run.settled = Progression.settle(run); const r = run.settled;
  assert.ok(r.eventBonus > 0 && r.eventId === 'goldenDelivery'); assert.equal(Save.data.ledger.grants['evb:' + run.seq], r.eventBonus);
  const coins = Save.data.coins; Progression.settle(run); Meta.commitRun(run, { coins: 999 }); assert.equal(Save.data.coins, coins, 'bonus once');
  const e = Meta.event(); assert.ok(e.v > 0); Save.data.tele.coinsRun = Save.data.meta.event.base + 1e6; Save.write();
  const c0 = Save.data.coins; assert.ok(Meta.claimEvent()); assert.ok(Meta.claimEvent()); assert.ok(Meta.claimEvent()); assert.equal(Meta.claimEvent(), false); assert.equal(Save.data.coins, c0 + 400 + 800 + 1500);
});

test('milestones (60) unlock from real state, hidden ones too; Courier Book 216 and Trophy Room 36 derive from real state', () => {
  const s = fresh(); assert.equal(Meta.book().have, 2, 'Coffee District + the default skin'); assert.equal(Meta.book().total, 216); assert.equal(Meta.trophies().filter(t => t.ok).length, 0);
  s.tele.fail = 10; assert.ok(Meta.evalMilestones(s).includes('İnatçı')); assert.ok(s.milestones.unlocked.h_stubborn);
  // everything earned → 216 / 36 / all non-trivial milestones
  s.unlocked = 120; EPISODE_ORDER.forEach(ep => { s.bossClears[ep] = true; s.episodes[EPISODE_KEY[ep]] = true; s.grandmaster[ep] = true; s.starClaims[ep + ':36'] = true; s.nm.bossClears[ep] = true; });
  ENEMY_ORDER.forEach(id => { s.book[id].seen = true; }); GARAGE_ORDER.forEach(id => { s.garage[id] = 20; });
  SKILLS.forEach(k => { s.meta.codex.skill[k.id] = 1; }); EVOLUTIONS.forEach(k => { s.meta.codex.evo[k.id] = 1; }); PACKAGE_IDS.forEach(id => { s.meta.codex.pkg[id] = 1; });
  s.cosmetics.owned = SKIN_IDS.slice(); s.stars.fill(3); s.nm.stars.fill(3); s.nm.completed.fill(true);
  CHAPTERS.forEach(ch => ch.masteryGoals.forEach(g => { s.mastery2[goalId(ch, g)] = true; s.nm.mastery2[goalId(ch, g)] = true; }));
  s.modes.endless.best.deliveries = 50; s.modes.rush.clears.grand = true; TIME_TRIALS.forEach(t => { s.modes.ta.grades[t.id] = 0; }); s.tele.dailyClear = 7;
  const b = Meta.book(s); assert.equal(b.have, 216); Object.entries(b.counts).forEach(([k, [h, n]]) => assert.equal(h, n, k));
  const tr = Meta.trophies(s); assert.equal(tr.filter(t => t.ok).length, 36); assert.ok(tr.filter(t => t.cat === 'grandmaster').every(t => t.badge));
  Meta.tick(); assert.ok(Save.data.meta.bookFull); assert.ok(Save.data.milestones.unlocked.h_book);
  ['m_campaign', 'e_endless50', 'e_rushGrand', 'e_nm', 'e_720', 'g_full', 'g_fashion', 's_evo20', 's_sk60'].forEach(id => assert.ok(Save.data.milestones.unlocked[id], id));
  const c0 = Save.data.coins; assert.ok(Progression.claimMilestone('e_720')); assert.equal(Save.data.coins, c0 + 5000); assert.equal(Progression.claimMilestone('e_720'), false);
});

test('legacy save: telemetry seeded from lifetime stats, old milestone / quest claims preserved and never paid twice', () => {
  Save.reset(); const raw = JSON.parse(JSON.stringify(Save.data)); delete raw.tele; delete raw.meta;
  Object.assign(raw.stats, { deliveries: 42, kills: 900, eliteKills: 30, failures: 5, bossKills: 4, upgrades: 12, runs: 47 });
  raw.milestones.unlocked = { m_first: true, m_ten: true }; raw.milestones.claimed = { m_first: true }; raw.quests.claimed = { q_3del: true };
  const v = Save.validate(raw);
  assert.equal(v.tele.del, 42); assert.equal(v.tele.kill, 900); assert.equal(v.tele.elite, 30); assert.equal(v.tele.boss, 4); assert.equal(v.tele.upgrade, 12);
  assert.ok(v.milestones.claimed.m_first && v.milestones.unlocked.m_ten && !v.milestones.claimed.m_ten); assert.equal(v.ledger.grants['ms:m_first'], 50);
  assert.ok(v.quests.claimed.q_3del); assert.equal(v.ledger.grants['quest:q_3del'], 100);
  // contracts show the earlier progress
  Save.reset(); Object.assign(Save.data, v); assert.equal(Meta.contracts().find(c => c.id === 'pro').v, 42); assert.equal(Meta.contracts().find(c => c.id === 'monster').v, 900 - 30 - 4);
  Clock.setClock(null);
});
