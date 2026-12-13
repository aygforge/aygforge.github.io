// V1.7 targeted balance sample (no large sims): the same save / seeds on a few changed story levels, once with the
// V1.6 waves (legacyWaves) and once with the V1.7 waves. Aim policy 'average' (the Phase 07 calibration player).
// Usage: node tests/sim/v17-balance.mjs [out.json]
import { writeFileSync } from 'node:fs';
import { simulateRun } from './simlib.mjs';
import { defaultSave } from '../../src/systems/SaveService.js';
import { stageByLevel } from '../../src/data/stages.js';

const LEVELS = [14, 20, 24, 30, 44, 54, 64, 84, 94, 114, 120];
const SEEDS = [1, 2, 3];
function saveFor(level) {
  const e = Math.ceil(level / 10);
  const s = defaultSave(Date.UTC(2027, 0, 4));
  s.tutorialDone = true;
  const m = Math.round(10 * e); // roughly an average player at the end of the previous episode (Phase 07 samples)
  Object.assign(s.mainUpgrades, { damage: m, health: m, armor: m });
  for (const k of Object.keys(s.upgrades)) s.upgrades[k] = Math.min(6, 1 + Math.floor(e / 2));
  for (const slot of Object.keys(s.equipLevels)) {
    s.equipLevels[slot] = Math.min(20, Math.round(1.5 * e));
    s.equipment[slot] = e <= 3 ? 'common' : e <= 6 ? 'uncommon' : e <= 9 ? 'rare' : 'epic';
  }
  return s;
}
function play(level, legacy) {
  const st = stageByLevel(level);
  const keep = st.waves;
  if (legacy) st.waves = st.legacyWaves;
  let wins = 0, hpLost = 0;
  try {
    for (const sd of SEEDS) {
      const r = simulateRun({ chapterId: st.id, seed: sd * 31 + level, save: saveFor(level), policy: 'average' });
      if (r.result?.victory) wins++;
      hpLost += r.run.stats.hpLost;
    }
  } finally {
    st.waves = keep;
  }
  return { wins, of: SEEDS.length, avgHpLost: +(hpLost / SEEDS.length).toFixed(1) };
}
const out = {};
for (const l of LEVELS) {
  out[`L${l}`] = { v16: play(l, true), v17: play(l, false) };
  console.log(`L${l}`, JSON.stringify(out[`L${l}`]));
}
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(out, null, 2));
