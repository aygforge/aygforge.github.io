// V1.5 Phase 07 — career simulation of a FREE, NO-ADS player (central economy calibration).
// Real systems only: real battles (RunController + Matter.js pot via simlib), real rewards (applyStageResult,
// applyModeResult), real energy (debit / regen / rank capacity), Tip Jar, 28-day gift, quests + activity chests,
// chapter / milestone rewards, dungeons and Boss Kitchen (free daily entries), main upgrades, specializations,
// equipment. No ad, no purchase. A virtual clock drives time; nothing is persisted.
//
// Usage: node tests/sim/career.mjs [profile=regular] [maxLevel=120] [seed=1] [out=path.json]
// Profiles: sessions per day x minutes per session. One battle ~2.5 min of play.
import { writeFileSync } from 'node:fs';
import { simulateRun } from './simlib.mjs';
import { STEP_MS } from '../../src/systems/PotPhysics.js';
import { defaultSave } from '../../src/systems/SaveService.js';
import { stageByLevel, findChapter, LEVEL_COUNT } from '../../src/data/stages.js';
import { applyStageResult, purchaseUpgrade, upgradeCost, chefPower } from '../../src/systems/Progression.js';
import { debitForRun, confirmStart, tickEnergy } from '../../src/systems/EnergyService.js';
import { MAIN_IDS, mainCost, buyMain, mainTotal, syncEnergyCap, mainLevel } from '../../src/systems/MainUpgrades.js';
import { readyChapterRewards, claimChapterReward, readyMilestones, claimMilestoneReward } from '../../src/systems/Rewards.js';
import { claimJar, claimGift, questView, claimQuest, claimActivity } from '../../src/systems/Daily.js';
import { enhance, enhanceInfo, craft, craftInfo, EQUIP } from '../../src/systems/Equipment.js';
import { dungeonStageId, bossStageId } from '../../src/data/modeStages.js';
import { dungeonUnlocked, bossKitchenUnlocked, dungeonEntries, bossEntries, bossChoices, spendEntry, confirmEntry, applyModeResult, dungeonDiffState } from '../../src/systems/Modes.js';

const [profileArg = 'regular', maxLevelArg = '120', seedArg = '1', outArg = ''] = process.argv.slice(2);
export const PROFILES = {
  casual: { sessions: [9], minutes: 15, modes: false },
  regular: { sessions: [8, 20], minutes: 17, modes: true },
  active: { sessions: [8, 13, 20], minutes: 22, modes: true },
};
const P = PROFILES[profileArg] || PROFILES.regular;
const MAX_LEVEL = Math.min(LEVEL_COUNT, Number(maxLevelArg) || LEVEL_COUNT);
const BATTLE_MS = 150000;
const POLICY = process.env.KU_POLICY || 'average'; // aim noise: average = calibration player (matches the hand-tuned Menemen), good = skilled
const H = 3600000;
const T0 = Date.UTC(2027, 0, 4, 0, 0, 0); // a Monday
let seed = Number(seedArg) * 1000;
let rid = 0;

const save = defaultSave(T0);
save.tutorialDone = true;
const ep = (l) => Math.ceil(l / 10);
const income = {}; // tips by source
let lastSteps = 0;
const firstWinPower = {}; // level -> chef power at its first clear
const parts = {};
const add = (src, t0, p0) => {
  income[src] = (income[src] || 0) + Math.max(0, save.tips - t0);
  parts[src] = (parts[src] || 0) + Math.max(0, save.currencyParts - p0);
};
const by = (src, fn) => { const t0 = save.tips; const p0 = save.currencyParts; const r = fn(); add(src, t0, p0); return r; };
const perEp = {};
const epRow = (e) => (perEp[e] ||= { battles: 0, wins: 0, losses: 0, farm: 0, startDay: null, endDay: null, startPower: null, recPower: null, endMain: null, endEquip: null });

// ---------------------------------------------------------------- spending (no ads / no IAP)
const spendLog = { main: 0, equip: 0, spec: 0 };
function spend() {
  for (let guard = 0; guard < 3000; guard++) {
    const opts = []; // { k, tips (real cost), w (priority weight), go }
    const low = [...MAIN_IDS].sort((a, b) => mainLevel(save, a) - mainLevel(save, b))[0];
    const mc = mainCost(save, low);
    if (mc != null) opts.push({ k: 'main', tips: mc, w: mc, go: () => buyMain(save, low) });
    for (const slot of EQUIP.slots) {
      const c = craftInfo(save, slot);
      if (c.next && c.unlocked && c.affordable) opts.push({ k: 'equip', tips: c.cost.tips, w: c.cost.tips * 0.6, go: () => craft(save, slot) });
      const e = enhanceInfo(save, slot);
      if (!e.max && e.affordable) opts.push({ k: 'equip', tips: e.cost.tips, w: e.cost.tips * 0.8, go: () => enhance(save, slot) });
    }
    for (const id of Object.keys(save.upgrades || {})) {
      const c = upgradeCost(save, id);
      if (c != null && (mc == null || c <= mc * 0.5)) opts.push({ k: 'spec', tips: c, w: c * 1.5, go: () => purchaseUpgrade(save, id) });
    }
    const pick = opts.filter((o) => save.tips >= o.tips).sort((a, b) => a.w - b.w)[0];
    if (!pick) break;
    const t0 = save.tips;
    if (!pick.go()?.ok) break;
    spendLog[pick.k] += t0 - save.tips;
  }
  syncEnergyCap(save, now);
}
function claims() {
  for (const l of readyChapterRewards(save)) by('chapterRewards', () => claimChapterReward(save, l, now));
  for (const v of readyMilestones(save)) by('milestones', () => claimMilestoneReward(save, v, now));
}
function daily() {
  by('jar', () => claimJar(save, null, now));
  by('gift', () => claimGift(save, null, now));
  for (const kind of ['daily', 'weekly']) {
    const v = questView(save, kind, now);
    if (!v) continue;
    for (const q of v.list) if (q.done && !q.claimed) by('quests', () => claimQuest(save, kind, q.id, now));
    for (const a of questView(save, kind, now).acts) if (a.ready) by('quests', () => claimActivity(save, kind, a.at, now));
  }
}

// ---------------------------------------------------------------- battles
function battle(chapterId, apply) {
  const r = simulateRun({ chapterId, seed: seed++, save, policy: POLICY, pickPolicy: 'first' });
  r.run.runId = `car-${rid++}`;
  lastSteps = r.steps;
  return { victory: !!r.result?.victory, stars: r.result?.stars || 0, run: r.run, out: apply(r) };
}
function campaign(level, farm = false) {
  const st = stageByLevel(level);
  const runId = `cr-${rid}`;
  const d = debitForRun(save.energy, runId, now, st.energyCost, { freeLevel: level });
  if (!d.ok) return null;
  confirmStart(save.energy, runId);
  const row = epRow(ep(level));
  if (row.startPower == null) {
    Object.assign(row, { startPower: chefPower(save), recPower: st.recommendedChefPower, startDay: day });
    if (process.env.KU_SNAP) writeFileSync(`${process.env.KU_SNAP}/ep${ep(level)}.json`, JSON.stringify(save)); // calibration probe input
  }
  const b = battle(st.id, (r) => by(farm ? 'farm' : level >= 0 && st.stageType === 'chapter_boss' ? 'boss' : 'story', () => applyStageResult(save, st, { ...r.run, runId }, { victory: !!r.result?.victory, stars: r.result?.stars || 0 }, now)));
  row.battles++;
  row.gameSeconds = (row.gameSeconds || 0) + Math.round((lastSteps * STEP_MS) / 1000); // simulated battle time
  if (farm) row.farm++;
  if (b.victory) row.wins++;
  if (b.victory && !farm && firstWinPower[level] == null) firstWinPower[level] = chefPower(save); // power that cleared the level
  else row.losses++;
  now += BATTLE_MS;
  return b;
}
function modes() {
  if (!P.modes) return 0;
  let n = 0;
  for (const id of ['gold_kitchen', 'materials_depot']) {
    if (!dungeonUnlocked(save, id)) continue;
    while (dungeonEntries(save, id, now).free > 0) {
      const d = [2, 1, 0].find((x) => dungeonDiffState(save, id, x) !== 'locked' && (x === 0 || dungeonDiffState(save, id, x - 1) === 'cleared')) ?? 0;
      const chId = dungeonStageId(id, d);
      const runId = `dg-${rid}`;
      if (!spendEntry(save, 'dungeon', id, runId, now).ok) break;
      confirmEntry(save, runId);
      const ch = findChapter(chId);
      battle(chId, (r) => by('dungeons', () => applyModeResult(save, ch, { ...r.run, runId }, { victory: !!r.result?.victory }, now)));
      now += BATTLE_MS;
      n++;
    }
  }
  if (bossKitchenUnlocked(save)) {
    while (bossEntries(save, now).free > 0) {
      const lv = bossChoices(save, now)[0];
      if (!lv) break;
      const chId = bossStageId(lv);
      const runId = `bk-${rid}`;
      if (!spendEntry(save, 'boss', 'boss', runId, now).ok) break;
      confirmEntry(save, runId);
      const ch = findChapter(chId);
      battle(chId, (r) => by('bossKitchen', () => applyModeResult(save, ch, { ...r.run, runId }, { victory: !!r.result?.victory }, now)));
      now += BATTLE_MS;
      n++;
    }
  }
  return n;
}

// ---------------------------------------------------------------- the days
let now = T0;
let day = 0;
let lossStreak = 0;
let lastProgressDay = 0;
const lossesAt = {}; // V1.8-D: story losses per level (where a player is actually stopped)
const highest = () => { let h = 0; for (let l = 1; l <= LEVEL_COUNT; l++) if (save.stageProgress.levels[l]?.cleared) h = l; else break; return h; };
const t0real = Date.now();
while (highest() < MAX_LEVEL && day < 400 && day - lastProgressDay < 30) {
  for (const hour of P.sessions) {
    now = T0 + day * 24 * H + hour * H;
    tickEnergy(save.energy, now);
    const end = now + P.minutes * 60000;
    daily();
    claims();
    spend();
    modes();
    spend();
    while (now < end && highest() < MAX_LEVEL) {
      tickEnergy(save.energy, now);
      const cur = Math.min(MAX_LEVEL, highest() + 1);
      const farm = lossStreak >= 2 && cur > 1;
      const b = campaign(farm ? cur - 1 : cur, farm);
      if (!b) break; // no energy
      if (!farm) {
        lossesAt[cur] = (lossesAt[cur] || 0) + (b.victory ? 0 : 1);
        if (b.victory) { lossStreak = 0; lastProgressDay = day; } else lossStreak++;
      } else lossStreak = 0;
      if (b.victory && cur % 10 === 0 && !farm) Object.assign(epRow(ep(cur)), { endDay: day, endMain: mainTotal(save), endEquip: { ...save.equipLevels }, endRarity: { ...save.equipment }, endSpec: { ...save.upgrades }, endMains: { ...save.mainUpgrades } });
      if (b.victory && cur % 10 === 0 && !farm) process.stderr.write(`ep${ep(cur)} day ${day} battles ${epRow(ep(cur)).battles}\n`);
      claims();
      spend();
    }
  }
  day++;
}
const totalIncome = Object.values(income).reduce((a, b) => a + b, 0);
const out = {
  profile: profileArg, maxLevel: MAX_LEVEL, reached: highest(), days: day, stuck: day - lastProgressDay >= 30, realSeconds: Math.round((Date.now() - t0real) / 1000),
  battles: Object.values(perEp).reduce((a, r) => a + r.battles, 0), mainTotal: mainTotal(save), chefPower: chefPower(save),
  income, incomeShare: Object.fromEntries(Object.entries(income).map(([k, v]) => [k, Math.round((v / totalIncome) * 100)])), parts, spend: spendLog,
  episodes: perEp, firstWinPower, lossesAt,
};
console.log(JSON.stringify(out));
if (outArg) writeFileSync(outArg, JSON.stringify(out, null, 2));
