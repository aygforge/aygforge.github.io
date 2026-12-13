// V1.8-D hedefli Recycling / Star Power kontrolü. Kullanım: node tests/sim/v18d-ammo.mjs [out.json]
// Kartlar gerçek tekliflerden yıldızla alınır (pickPolicy = build listesi → bitince 'focus'); hazır yetenek verilmez.
// Seviyeler: sürü dalgalarından sonra boss gelen bölümler. Ölçüm: zafer, tur, boss turu, kayıp can, boss'a taşınan
// geri dönüşüm mühimmatı, boss başında elde tutulan yıldız, en yüksek Star Power bonusu.
import { writeFileSync } from 'node:fs';
import { simulateRun } from './simlib.mjs';
import { saveFor } from './v18d-walls.mjs';
import { stageByLevel } from '../../src/data/stages.js';

export const BUILDS = {
  recycling: ['recycling', 'claw_size', 'multishot', 'bounce', 'attack_damage', 'focus'],
  critical: ['crit_chance', 'crit_damage', 'multishot', 'attack_damage', 'focus'],
  ricochet: ['bounce', 'split_shot', 'attack_damage', 'claw_size', 'focus'],
  star: ['star_power', 'claw_size', 'attack_damage', 'focus'],
  frost: ['frostbite', 'knockback', 'bounce', 'focus'],
  survival: ['health_boost', 'lifesteal', 'spiked_armor', 'focus'],
};
const LEVELS = [34, 54, 74, 104];
const SEEDS = [1, 2, 3];
const out = {};
for (const l of LEVELS) {
  const st = stageByLevel(l);
  for (const [name, list] of Object.entries(BUILDS)) {
    const a = { win: 0, turns: 0, bossTurns: 0, hpLost: 0, recycled: 0, recAtBoss: 0, starsAtBoss: 0, spPeak: 0, owned: 0, n: 0 };
    for (const sd of SEEDS) {
      const r = simulateRun({ chapterId: st.id, seed: sd * 53 + l, save: saveFor(l), policy: 'average', pickPolicy: list });
      const run = r.run;
      a.n++;
      if (r.result?.victory) a.win++;
      a.turns += run.turn;
      a.bossTurns += run.stats.bossStartTurn != null ? run.turn - run.stats.bossStartTurn : 0;
      a.hpLost += run.stats.hpLost || 0;
      a.recycled += run.stats.recycled || 0;
      a.recAtBoss += run.stats.recycledAtBoss || 0;
      a.starsAtBoss += run.stats.starsAtBoss || 0;
      a.spPeak += run.stats.starPowerPeak || 0;
      a.owned += list.filter((id) => run.skills?.[id]?.lv).length;
    }
    const f = (v) => +(v / a.n).toFixed(1);
    out[`L${l}:${name}`] = { win: `${a.win}/${a.n}`, turns: f(a.turns), bossTurns: f(a.bossTurns), hpLost: f(a.hpLost), recycled: f(a.recycled), recAtBoss: f(a.recAtBoss), starsAtBoss: f(a.starsAtBoss), spPeakPct: Math.round((100 * a.spPeak) / a.n), ownedOfBuild: f(a.owned) };
    console.log(`L${l} ${name}`, JSON.stringify(out[`L${l}:${name}`]));
  }
}
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
