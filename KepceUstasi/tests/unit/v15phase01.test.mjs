// V1.5 Phase 01 — main upgrades, ranks, energy, tip flow, fixed difficulty profile and save migration (targeted tests).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  MAIN_IDS, MAIN_MAX, MILESTONES, RANKS, mainCost, buyMain, undoBuyMain, mainTotal, rankOf, energyCapFor, damageBonusPct,
  healthBonusHp, armorReduction, boostedDamage, armoredDamage, reachedMilestones, claimMilestone, mainCostTable, syncEnergyCap,
} from '../../src/systems/MainUpgrades.js';
import { permStats, applyStageResult, computeStageReward, killTips, stagePlan, purchaseUpgrade, chefPower } from '../../src/systems/Progression.js';
import { SaveService, defaultSave, SAVE_KEY, PRE15_KEY, DATA_VERSION } from '../../src/systems/SaveService.js';
import { debitForRun, tickEnergy, applyAdRefill, confirmStart, energyCap } from '../../src/systems/EnergyService.js';
import { STAGES, stageByLevel, difficultyMult, finalDifficultyMult, menemenTuning, findChapter, LEVEL_COUNT } from '../../src/data/stages.js';
import { ENEMIES } from '../../src/data/content.js';
import { applyTipBonus } from '../../src/systems/Monetization.js';
const EPI_HP = JSON.parse(readFileSync(new URL('../../src/data/v15/economy_v15.json', import.meta.url), 'utf8')).difficulty.episodeHpMult; // Phase 07
import { damageChef, spawnWave, enemyAction } from '../../src/systems/EnemyDirector.js';
import { Rng } from '../../src/core/rng.js';
import { makeRun, memStorage } from './helpers.mjs';

const T0 = Date.UTC(2026, 11, 11, 10);
const MIN = 60000;
const rich = (tips = 1e12) => Object.assign(defaultSave(), { tips });

test('AC03 main upgrades: 3 × 0–200 (600), real costs, MAX / funds / NaN guards, atomic undo', () => {
  assert.deepEqual(MAIN_IDS, ['damage', 'health', 'armor']);
  assert.equal(MAIN_MAX, 200);
  const costs = mainCostTable();
  assert.equal(costs.length, 201);
  for (let L = 2; L <= 200; L++) assert.ok(costs[L] > costs[L - 1], `cost rises at ${L}`);
  assert.deepEqual(costs.slice(1, 4), [51, 54, 58]);
  const s = rich();
  for (const id of MAIN_IDS) for (let i = 0; i < 200; i++) assert.ok(buyMain(s, id).ok);
  assert.equal(mainTotal(s), 600);
  for (const id of MAIN_IDS) assert.deepEqual(buyMain(s, id), { ok: false, reason: 'max' });
  const poor = Object.assign(defaultSave(), { tips: 50 });
  assert.equal(buyMain(poor, 'damage').reason, 'funds');
  assert.equal(poor.tips, 50);
  assert.equal(buyMain(Object.assign(defaultSave(), { tips: NaN }), 'armor').reason, 'funds');
  assert.equal(buyMain(Object.assign(defaultSave(), { tips: 1e9 }), 'speed').reason, 'unknown');
  const u = Object.assign(defaultSave(), { tips: 100 });
  const r = buyMain(u, 'health');
  undoBuyMain(u, 'health', r.cost); // e.g. the save could not be written
  assert.deepEqual([u.tips, u.mainUpgrades.health], [100, 0]);
  s.mainUpgrades.damage = -3; // corrupt values are clamped, never negative / NaN
  s.mainUpgrades.armor = 'x';
  assert.equal(mainTotal(s), 200);
});

test('AC03 effects: damage +5 %/lvl (meter), +1 HP / 3 lvls, armor r = 0.6·L/(L+50) (meter); six specializations kept', () => {
  assert.deepEqual([damageBonusPct(0), damageBonusPct(1), damageBonusPct(200)], [0, 0.05, 10]);
  assert.deepEqual([healthBonusHp(2), healthBonusHp(3), healthBonusHp(200)], [0, 1, 66]);
  assert.deepEqual([armorReduction(0), armorReduction(50), armorReduction(200)], [0, 0.3, 0.48]);
  const s = defaultSave();
  s.upgrades.toughness = 3; // specialization: 6 HP + 1 shield (unchanged)
  s.mainUpgrades.health = 9;
  s.mainUpgrades.damage = 4;
  s.mainUpgrades.armor = 50;
  const p = permStats(s);
  assert.deepEqual([p.hp, p.shield, p.mainDamagePct, p.mainArmor, p.capacity], [9, 1, 0.2, 0.3, 7]);
  // damage meter: +20 % -> 1 extra point every 5 damage points, deterministic
  const run = makeRun(undefined, s);
  const dealt = Array.from({ length: 10 }, () => boostedDamage(run, 1));
  // V1.8-A: exact 2-decimal damage (1.2 per hit) instead of the old integer meter; same total
  assert.ok(dealt.every((d) => d === 1.2));
  assert.equal(Math.round(dealt.reduce((a, b) => a + b, 0) * 100) / 100, 12);
  // armor meter: 30 % -> 3 of 10 contact points absorbed; never more than the hit
  const run2 = makeRun(undefined, s);
  run2.chef.hp = 50;
  run2.chef.shield = 0;
  let lost = 0;
  for (let i = 0; i < 10; i++) lost += damageChef(run2, 1).hpLoss;
  assert.equal(Math.round(lost * 100) / 100, 7); // exact 0.7 per hit (V1.8-A precision)
  assert.equal(armoredDamage({ perm: { mainArmor: 0.48 } }, 0).dmg, 0);
  // zero main levels change nothing (event levels use standard power without main stats)
  const base = permStats(defaultSave());
  assert.deepEqual([base.mainDamagePct, base.mainArmor, base.hp], [0, 0, 5]);
  assert.equal(purchaseUpgrade(rich(), 'capacity').ok, true, 'specializations still purchasable');
  assert.ok(chefPower(s) > chefPower(defaultSave()));
});

test('AC04 ranks: 0/10/25/50/100/200/300/600 -> 30/35/40/45/50/55/60/75; no battle stat; 45 milestones claim once', () => {
  assert.deepEqual(RANKS.map((r) => [r.minTotal, r.energyCap]), [[0, 30], [10, 35], [25, 40], [50, 45], [100, 50], [200, 55], [300, 60], [600, 75]]);
  assert.deepEqual([energyCapFor(9), energyCapFor(10), energyCapFor(599), energyCapFor(600)], [30, 35, 60, 75]);
  assert.equal(MILESTONES.length, 45);
  assert.deepEqual([MILESTONES[0], MILESTONES[9], MILESTONES[10], MILESTONES[24], MILESTONES[25], MILESTONES[44]], [5, 50, 60, 200, 220, 600]);
  const s = rich();
  for (let i = 0; i < 10; i++) buyMain(s, 'armor');
  assert.equal(rankOf(s).id, 'apprentice');
  assert.equal(s.energy.cap, 35);
  assert.deepEqual(reachedMilestones(s), ['main_5', 'main_10']);
  assert.deepEqual(claimMilestone(s, 'main_5'), { ok: true });
  assert.equal(claimMilestone(s, 'main_5').reason, 'claimed');
  assert.equal(claimMilestone(s, 'main_15').reason, 'not_reached');
  const p = permStats(s);
  const p0 = permStats(Object.assign(defaultSave(), { mainUpgrades: { damage: 0, health: 0, armor: 10 } }));
  assert.deepEqual(p, p0, 'rank adds nothing to battle stats');
});

test('AC04 energy: 30 start, 5 per battle, L1–L3 free once, 3 min offline regen to the rank cap, overflow kept, +10 ads ×5', () => {
  const s = defaultSave();
  const e = s.energy;
  e.lastRegenAt = T0;
  for (const l of [1, 2, 3]) {
    assert.equal(debitForRun(e, `free${l}`, T0, 5, { freeLevel: l }).charged, 0);
    confirmStart(e, `free${l}`);
  }
  assert.equal(e.value, 30);
  assert.equal(debitForRun(e, 'retry1', T0, 5, { freeLevel: 1 }).charged, 5, 'retry paid');
  confirmStart(e, 'retry1');
  for (let i = 0; i < 5; i++) debitForRun(e, `r${i}`, T0, 5, { freeLevel: 4 });
  assert.equal(e.value, 0);
  tickEnergy(e, T0 + 60 * MIN); // offline hour: 20 points
  assert.equal(e.value, 20);
  tickEnergy(e, T0 + 24 * 60 * MIN);
  assert.equal(e.value, 30, 'stops at the cap');
  s.mainUpgrades.damage = 25; // rank Commis -> cap 40
  syncEnergyCap(s, T0 + 24 * 60 * MIN); // bought while full
  tickEnergy(e, T0 + 24 * 60 * MIN + 15 * MIN);
  assert.deepEqual([energyCap(e), e.value], [40, 35], 'regen restarts at the purchase; time at the old cap is not stored up');
  tickEnergy(e, T0 + 24 * 60 * MIN + 60 * MIN);
  assert.equal(e.value, 40);
  for (let i = 0; i < 5; i++) assert.ok(applyAdRefill(e, { status: 'rewarded', verified: true }, T0 + 25 * 60 * MIN).ok);
  assert.equal(e.value, 90, 'reward energy above the cap');
  assert.equal(applyAdRefill(e, { status: 'rewarded', verified: true }, T0 + 25 * 60 * MIN).reason, 'daily_limit');
  tickEnergy(e, T0 + 30 * 60 * MIN);
  assert.equal(e.value, 90, 'overflow never deleted');
});

test('AC05 tips: defeat keeps kill tips, abandon 0, victory = V1.4.9 total, first clear once, +40 % ad never doubles it', () => {
  const st = stageByLevel(3);
  const plan = stagePlan(st);
  const allNormal = Object.fromEntries(Object.entries(plan).filter(([t]) => !st.finals.includes(t)));
  const k = killTips(st, allNormal);
  assert.ok(k.earned > 0 && k.earned < k.pool);
  assert.equal(killTips(st, plan).earned, k.pool, 'all planned kills = full kill pool');
  assert.equal(killTips(st, { [Object.keys(allNormal)[0]]: 999 }).earned <= k.pool, true, 'summons / extra kills capped by the plan');
  const lose = computeStageReward(st, { victory: false, killsByType: allNormal });
  assert.equal(lose.total, k.earned);
  assert.equal(computeStageReward(st, { victory: false, killsByType: allNormal, abandoned: true }).total, 0);
  const win = computeStageReward(st, { victory: true, stars: 3, firstClear: true, killsByType: plan });
  assert.equal(win.total, Math.round(st.baseTip * 1.3) + st.firstClearBonus);
  assert.equal(win.kills + win.victoryBonus, Math.round(st.baseTip * 1.3));
  assert.equal(win.tipBonusBase, Math.round(st.baseTip * 1.3));
  // through the real result writer: first clear once, duplicate runId ignored, replay paid normally
  const s = defaultSave();
  const run = (id, kills) => Object.assign(makeRun(), { runId: id, wave: 9, stats: { ...makeRun().stats, killsByType: kills } });
  const a = applyStageResult(s, st, run('w1', plan), { victory: true, stars: 3 }, T0);
  assert.equal(a.reward.firstBonus, st.firstClearBonus);
  assert.equal(applyStageResult(s, st, run('w1', plan), { victory: true, stars: 3 }, T0).duplicate, true);
  const b = applyStageResult(s, st, run('w2', plan), { victory: true, stars: 3 }, T0);
  assert.deepEqual([b.reward.firstBonus, b.firstClear], [0, false]);
  const tips = s.tips;
  const c = applyStageResult(s, st, run('l1', allNormal), { victory: false, stars: 0 }, T0);
  assert.equal(s.tips, tips + c.reward.total);
  const d = applyStageResult(s, st, run('ab', allNormal), { victory: false, stars: 0, abandoned: true }, T0);
  assert.equal(d.reward.total, 0);
  assert.equal(applyTipBonus(s, 'w1', a.reward.tipBonusBase, { status: 'rewarded', verified: true, rewardId: 'ad1' }), Math.round(a.reward.tipBonusBase * 0.4));
  assert.equal(applyTipBonus(s, 'w1', a.reward.tipBonusBase, { status: 'rewarded', verified: true, rewardId: 'ad2' }), 0, 'once per run');
});

test('AC06 difficulty: 120 levels valid; fixed Menemen walls 3/5/8/10; episodes 6 and 12 bounded; never reads player power', () => {
  assert.equal(LEVEL_COUNT, 120);
  for (const s of STAGES) {
    assert.ok(s.difficulty.mult >= 1 && s.difficulty.mult <= 1.6 * (EPI_HP[Math.ceil(s.level / 10)] ?? 1), s.id); // Phase 07 episode step
    for (const [t, v] of Object.entries(s.balance.hp)) assert.ok(Number.isInteger(v) && v >= 1, `${s.id} ${t}`);
    if (s.balance.bossHp != null) assert.ok(Number.isInteger(s.balance.bossHp) && s.balance.bossHp > 0);
    for (const t of s.finals) assert.ok(ENEMIES[t] && ENEMIES[t].hp > 0, `${s.id} final ${t}`);
    assert.ok(s.baseTip > 0 && s.firstClearBonus > 0 && s.energyCost === 5);
  }
  const m = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(difficultyMult);
  assert.deepEqual(m, [1, 1.05, 1.5, 1, 1.35, 1.15, 1.35, 1.5, 1.1, 1.4]); // Phase 01.1 Menemen table (normal enemies)
  assert.ok(m[2] > m[1] && m[2] > m[3], 'L3 wall above L2 and L4 relief');
  assert.ok(m[7] > m[8], 'L9 below the L8 wall');
  assert.deepEqual([3, 5, 8, 10].map((l) => stageByLevel(l).difficulty.wall), [true, true, true, true]);
  assert.equal(difficultyMult(53), +(1.2 * EPI_HP[6]).toFixed(4)); // episode 6 wall: half amplitude × Phase 07 episode step
  assert.equal(difficultyMult(120), +(1.3 * EPI_HP[12]).toFixed(4)); // episode 12 boss
  assert.equal(stageByLevel(10).balance.bossHp, Math.round(42 * menemenTuning(10).final.hpMult));
  assert.equal(stageByLevel(120).preReinforceBossHp, Math.round(897 * finalDifficultyMult(120))); // Phase 07 final step
  assert.equal(stageByLevel(120).balance.bossHp, Math.round(stageByLevel(120).preReinforceBossHp * 0.85)); // V1.8-C Boss Takviyesi
  const src = readFileSync(new URL('../../src/data/stages.js', import.meta.url), 'utf8');
  const block = src.slice(src.indexOf('export function difficultyMult'), src.indexOf('// ---------------------------------------------------------------- Alpha 0.4B dungeons'));
  assert.ok(!/save|mainUpgrades|chefPower|permStats/.test(block), 'profile is fixed data');
});

test('Phase 01.1 Menemen: L3 recipe reachable, L5 mini boss rules, L8 spawn, L10 boss phases story-only (Boss Kitchen unchanged)', () => {
  for (let l = 1; l <= 10; l++) {
    const s = stageByLevel(l);
    const pool = {};
    for (const w of s.waves) for (const [t, n] of Object.entries(w)) pool[t] = (pool[t] || 0) + n;
    for (const [t, n] of Object.entries(s.recipe)) assert.ok((pool[t] || 0) >= n, `L${l} recipe ${t}`);
  }
  const mini = ENEMIES[stageByLevel(5).boss];
  assert.deepEqual([mini.shield, mini.contactDamage, mini.halfHpShield], [6, 2, { gain: 4, cap: 6 }]);
  assert.equal(stageByLevel(5).balance.bossX, 0.6);
  assert.equal(ENEMIES[stageByLevel(3).boss].contactDamage, 2);
  const s10 = stageByLevel(10);
  assert.deepEqual([s10.balance.bossShield, s10.balance.bossPhases.map((p) => p.kind)], [6, ['shield', 'summon', 'enrage']]);
  assert.equal(ENEMIES.giant_tomato.phases, undefined, 'shared boss definition untouched');
  const bk = findChapter('D_boss_kitchen:10,20,30');
  assert.deepEqual([bk.balance.bossHpByType.giant_tomato, bk.balance.bossShieldByType.giant_tomato, bk.balance.bossPhases], [42, 4, undefined]);
  // the story boss gets the phases on its instance; they fire once at their HP thresholds
  const run = makeRun(s10);
  run.wave = s10.waves.length + 1;
  const boss = spawnWave(run, s10, new Rng(1)).find((e) => e.type === 'giant_tomato');
  assert.deepEqual([boss.maxHp, boss.shield, boss.phases.length], [s10.balance.bossHp, 6, 3]);
  boss.hp = Math.floor(boss.maxHp * 0.45);
  boss.shield = 0;
  enemyAction(run, new Rng(2));
  assert.equal(boss.shield, 8);
  enemyAction(run, new Rng(3));
  assert.equal(boss.shield, 8, 'phase fires once');
});

function envelope(data) {
  let h = 0x811c9dc5;
  const str = JSON.stringify(data);
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return JSON.stringify({ sum: (h >>> 0).toString(16), data: str });
}

test('AC02 migration: V1.4.9 save sample keeps everything, gift once, backup kept, reload / re-run give nothing more', () => {
  const fx = JSON.parse(readFileSync(new URL('../fixtures/v149_save_sample.json', import.meta.url), 'utf8'));
  const old = JSON.parse(JSON.parse(fx.envelope).data);
  assert.equal(old.v15, undefined);
  const st = memStorage();
  st.setItem(SAVE_KEY, fx.envelope);
  const svc = new SaveService(st);
  const s = svc.load();
  const cleared = Object.values(old.stageProgress.levels).filter((l) => l.cleared).length;
  assert.equal(cleared, 4);
  assert.deepEqual(s.v15.gift, { clearedLevels: 4, tips: 400, parts: 8, energy: 30 });
  // V1.5 Phase 04: old 0–30 equipment levels move to the 20-level scale; the remainder is refunded (lossless)
  const eq = s.p04.equipReport || { refund: { tips: 0, parts: 0 }, from: old.equipLevels, to: old.equipLevels };
  assert.deepEqual(eq.from, old.equipLevels);
  assert.equal(s.tips, old.tips + 400 + eq.refund.tips);
  assert.equal(s.currencyParts, old.currencyParts + 8 + eq.refund.parts);
  assert.equal(s.energy.value, old.energy.value + 30, 'old energy (33, above 30) kept + gift');
  assert.deepEqual(s.mainUpgrades, { damage: 0, health: 0, armor: 0, milestonesClaimed: [] });
  assert.deepEqual(s.upgrades, old.upgrades, 'six specializations unchanged');
  assert.deepEqual([s.equipment, s.equipLevels, s.cosmetics, s.iap, s.settings.music, s.settings.language], [old.equipment, eq.to, old.cosmetics, old.iap, false, old.settings.language]);
  assert.deepEqual(s.stageProgress, old.stageProgress, 'campaign progress / stars / plays untouched');
  assert.deepEqual(s.monet, old.monet, 'ad counters untouched');
  assert.deepEqual(s.energy.freeUsed.sort(), [1, 2, 3], 'L1–L3 already played: no free attempt again');
  assert.equal(s.dataVersion, DATA_VERSION);
  assert.equal(st.getItem(PRE15_KEY), fx.envelope, 'original pre-V1.5 save kept');
  svc.save(s);
  const again = new SaveService(st).load();
  assert.deepEqual([again.tips, again.currencyParts, again.energy.value], [s.tips, s.currencyParts, s.energy.value], 'reload: no second gift');
  // a replay of an already cleared level does not pay its first clear bonus again
  const r = applyStageResult(again, stageByLevel(2), Object.assign(makeRun(), { runId: 'replay2', wave: 9 }), { victory: true, stars: 1 }, T0);
  assert.equal(r.reward.firstBonus, 0);
  // running the loader again on an untouched old envelope still gives the gift only once per stored save
  new SaveService(st).save(again);
  assert.equal(new SaveService(st).load().v15.gift.tips, 400);
});

test('AC02 new install: no gift; corrupt save falls back to the backup, never silently reset when a valid copy exists', () => {
  const st = memStorage();
  const fresh = new SaveService(st).load();
  assert.deepEqual([fresh.tips, fresh.v15.newInstall, fresh.v15.gift, fresh.energy.value, fresh.dataVersion], [0, true, null, 30, DATA_VERSION]);
  new SaveService(st).save(fresh);
  assert.equal(new SaveService(st).load().tips, 0, 'fresh save reload: still no gift');
  assert.equal(st.getItem(PRE15_KEY), null);
  // an old save with nothing cleared: migrated, no gift
  const old = defaultSave();
  delete old.v15;
  delete old.mainUpgrades;
  old.dataVersion = 7;
  old.tips = 55;
  const st2 = memStorage();
  st2.setItem(SAVE_KEY, envelope(old));
  const m = new SaveService(st2).load();
  assert.deepEqual([m.tips, m.v15.gift, m.v15.done], [55, null, true]);
  // corrupt main + valid backup -> backup is used (with notice)
  const st3 = memStorage();
  const good = defaultSave();
  good.tips = 999;
  st3.setItem('kepceUstasi.save.v1.bak', envelope(good));
  st3.setItem(SAVE_KEY, '{"sum":"0","data":"{}"}');
  const svc = new SaveService(st3);
  assert.equal(svc.load().tips, 999);
  assert.ok(svc.notice);
});
