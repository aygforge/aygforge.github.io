// V1.8-D hedefli duvar kontrolü (kariyer simülasyonu değil). Kullanım: node tests/sim/v18d-walls.mjs [out.json] [episodes]
// Her seçili episode için: iki normal referans (x4, x9), yumuşak duvar (x5) ve sert duvar (x0) — seviyeye uygun
// ortalama kayıt (ana geliştirmeler 10×e, önceki episode sonu). Sert duvar ayrıca −10 / +10 ana geliştirme ile.
// 4. argüman career.mjs JSON'u ise profil = o oyuncunun bir önceki episode sonu kaydı (± ana geliştirme).
// 3 tohum; oyuncu 'average', kartlar gerçek tekliflerden yıldızla alınır (pickPolicy 'focus').
import { writeFileSync } from 'node:fs';
import { simulateRun } from './simlib.mjs';
import { defaultSave } from '../../src/systems/SaveService.js';
import { stageByLevel } from '../../src/data/stages.js';

const SEEDS = [1, 2, 3];
// Gerçek profil: tests/sim/career.mjs (ücretsiz, reklamsız) çıktısındaki bir önceki episode sonu kaydı.
let CAREER = null;
export function useCareer(json) {
  CAREER = json;
}
function careerSave(level, delta) {
  // the player who reaches level x of episode e: between the end of episode e-1 and the end of episode e
  // (x / 10 of the way — L15 halfway, L20 at 90 %); rarity switches at the halfway point
  const e = Math.ceil(level / 10);
  const a = CAREER.episodes[String(Math.max(1, e - 1))];
  const b = CAREER.episodes[String(e)] || a;
  const f = e === 1 ? 0 : ((level - 1) % 10) / 10;
  const mix = (x, y) => Math.round((x ?? 1) + ((y ?? x ?? 1) - (x ?? 1)) * f);
  const s = defaultSave(Date.UTC(2027, 0, 4));
  s.tutorialDone = true;
  for (const k of ['damage', 'health', 'armor']) s.mainUpgrades[k] = Math.max(1, mix(a.endMains?.[k], b.endMains?.[k]) + delta);
  for (const k of Object.keys(s.upgrades)) s.upgrades[k] = mix(a.endSpec?.[k], b.endSpec?.[k]);
  for (const k of Object.keys(s.equipLevels)) s.equipLevels[k] = mix(a.endEquip?.[k], b.endEquip?.[k]);
  Object.assign(s.equipment, (f >= 0.5 ? b : a).endRarity || {});
  return s;
}
export function saveFor(level, delta = 0) {
  if (CAREER) return careerSave(level, delta);
  const e = Math.ceil(level / 10);
  const s = defaultSave(Date.UTC(2027, 0, 4));
  s.tutorialDone = true;
  const m = Math.max(1, Math.round(10 * e) + delta);
  Object.assign(s.mainUpgrades, { damage: m, health: m, armor: m });
  for (const k of Object.keys(s.upgrades)) s.upgrades[k] = Math.min(6, 1 + Math.floor(e / 2));
  for (const slot of Object.keys(s.equipLevels)) {
    s.equipLevels[slot] = Math.min(20, Math.round(1.5 * e));
    s.equipment[slot] = e <= 3 ? 'common' : e <= 6 ? 'uncommon' : e <= 9 ? 'rare' : 'epic';
  }
  return s;
}
export function measure(level, delta = 0, seeds = SEEDS) {
  const st = stageByLevel(level);
  const a = { win: 0, turns: 0, hpLost: 0, hpLeft: 0, n: 0 };
  for (const sd of seeds) {
    const r = simulateRun({ chapterId: st.id, seed: sd * 31 + level, save: saveFor(level, delta), policy: 'average', pickPolicy: 'focus' });
    a.n++;
    if (r.result?.victory) a.win++;
    a.turns += r.run.turn;
    a.hpLost += r.run.stats.hpLost || 0;
    a.hpLeft += Math.max(0, r.run.chef.hp) / r.run.chef.maxHp;
  }
  const f = (v) => +(v / a.n).toFixed(1);
  return { win: `${a.win}/${a.n}`, turns: f(a.turns), hpLost: f(a.hpLost), hpLeftPct: Math.round((100 * a.hpLeft) / a.n) };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  if (process.argv[4]) useCareer(JSON.parse((await import('node:fs')).readFileSync(process.argv[4], 'utf8')));
  const eps = (process.argv[3] || '2,4,6,8,10,12').split(',').map(Number);
  const out = {};
  for (const e of eps) {
    for (const [x, kind] of [[4, 'normal'], [9, 'normal'], [5, 'soft'], [10, 'hard']]) {
      const l = e * 10 - 10 + x;
      const st = stageByLevel(l);
      const k = st.powerWall === 'hardwall' ? 'hard' : st.difficulty.wall ? 'soft' : 'normal';
      const row = { kind: k, avg: measure(l) };
      if (kind === 'hard') Object.assign(row, { below: measure(l, -10), above: measure(l, 10) });
      out[`L${l}`] = row;
      console.log(`L${l}`, JSON.stringify(row));
    }
  }
  if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
}
