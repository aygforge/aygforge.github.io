// V1.5 Phase 07 — targeted acceptance samples (no thousands of sims): real RunController battles via simlib.
//  A. Menemen without upgrades vs a balanced build (plan: "geliştirmesiz Menemen'de zorluk, dengeli geliştirme sonrası zafer")
//  B. Damage-only vs Health-only vs balanced with the same number of main levels (different trade-off)
//  C. Card picks: first offered vs a focused build vs random (good combos help; caps are unit-tested in v15phase07)
//  D. Episode 1 / 6 / 12 / max-stat samples (permStats + chef power + a battle on that episode's boss level)
// Usage: node tests/sim/acceptance07.mjs [out.json]   (aim policy 'average' = the calibration player)
import { writeFileSync } from 'node:fs';
import { simulateRun } from './simlib.mjs';
import { STEP_MS } from '../../src/systems/PotPhysics.js';
import { defaultSave } from '../../src/systems/SaveService.js';
import { stageByLevel } from '../../src/data/stages.js';
import { permStats, chefPower } from '../../src/systems/Progression.js';

const SEEDS = [1, 2, 3, 4, 5, 6];
function mk({ damage = 0, health = 0, armor = 0, equip = 0, rarity = 'common', spec = 1 } = {}) {
  const s = defaultSave(Date.UTC(2027, 0, 4));
  s.tutorialDone = true;
  Object.assign(s.mainUpgrades, { damage, health, armor });
  for (const k of Object.keys(s.upgrades)) s.upgrades[k] = spec; // V1 specializations (1–6)
  for (const slot of Object.keys(s.equipLevels || { weapon: 0, ladle: 0, apron: 0, pan: 0 })) {
    s.equipLevels[slot] = equip;
    s.equipment[slot] = rarity;
  }
  return s;
}
function play(save, level, { pickPolicy = 'first', seeds = SEEDS } = {}) {
  const st = stageByLevel(level);
  let wins = 0, secs = 0, hpLeft = 0;
  for (const sd of seeds) {
    const r = simulateRun({ chapterId: st.id, seed: sd * 31 + level, save, policy: 'average', pickPolicy });
    const v = !!r.result?.victory;
    wins += v ? 1 : 0;
    secs += (r.steps * STEP_MS) / 1000;
    if (v) hpLeft += r.run.chef.hp / r.run.chef.maxHp;
  }
  return { level, wins, of: seeds.length, avgSec: Math.round(secs / seeds.length), hpLeftOnWin: wins ? +(hpLeft / wins).toFixed(2) : null };
}
const out = {};
const ONLY = process.env.ACC_ONLY ? process.env.ACC_ONLY.split(',') : null; // e.g. ACC_ONLY=samples
const on = (k) => !ONLY || ONLY.includes(k);
const t0 = Date.now();

// A. Menemen walls
const noUp = mk();
const balanced = mk({ damage: 8, health: 8, armor: 8, equip: 2 });
if (on('menemen')) out.menemen = { none: [3, 5, 8, 10].map((l) => play(noUp, l)), balanced: [3, 5, 8, 10].map((l) => play(balanced, l)) };

// B. same 60 main levels, three ways (equipment as an average player entering episode 3)
const eq = { equip: 5, rarity: 'uncommon' };
const builds = { damageOnly: mk({ damage: 60, ...eq }), healthOnly: mk({ health: 60, ...eq }), balanced: mk({ damage: 20, health: 20, armor: 20, ...eq }) };
if (on('tradeoff')) out.tradeoff = {};
if (on('tradeoff')) for (const [k, s] of Object.entries(builds)) out.tradeoff[k] = { perm: pick(permStats(s)), power: chefPower(s), runs: [21, 23, 25].map((l) => play(s, l)) };

// C. card policy on one mid save
const mid = mk({ damage: 25, health: 25, armor: 20, equip: 6, rarity: 'uncommon' });
if (on('cards')) out.cards = {};
if (on('cards')) for (const p of ['first', 'random', 'dmg', 'sustain']) out.cards[p] = [23, 25].map((l) => play(mid, l, { pickPolicy: p }));

// D. samples
const samples = {
  ep1_end: mk({ damage: 11, health: 11, armor: 11, equip: 2, spec: 2 }),
  ep6_end: mk({ damage: 62, health: 62, armor: 62, equip: 9, rarity: 'rare', spec: 4 }),
  ep12_end: mk({ damage: 112, health: 112, armor: 112, equip: 17, rarity: 'epic', spec: 6 }),
  max: mk({ damage: 200, health: 200, armor: 200, equip: 20, rarity: 'legendary', spec: 6 }),
};
if (on('samples')) out.samples = {};
if (on('samples')) for (const [k, s] of Object.entries(samples)) {
  const lv = k === 'ep1_end' ? 10 : k === 'ep6_end' ? 60 : 120;
  out.samples[k] = { perm: pick(permStats(s)), power: chefPower(s), boss: play(s, lv, { seeds: [1, 2, 3] }) };
}
out.realSeconds = Math.round((Date.now() - t0) / 1000);
function pick(p) {
  return Object.fromEntries(['hp', 'shield', 'capacity', 'mainDamagePct', 'mainArmor', 'weaponBase'].filter((k) => p[k] != null).map((k) => [k, p[k]]));
}
console.log(JSON.stringify(out, null, 1));
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(out, null, 2));
