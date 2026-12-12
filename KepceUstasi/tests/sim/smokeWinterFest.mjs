// Winter Fest 2027: 10 etkinlik bölümü × 1 kısa başsız koşu (standart başlangıç gücü = tüm kalıcı geliştirmeler Lv3,
// common ekipman). Amaç oynanabilirlik ve bariz denge hatası; denge taraması değildir.
import { simulateRun } from './simlib.mjs';
import { defaultSave } from '../../src/systems/SaveService.js';
import { eventById } from '../../src/events/EventManager.js';

const cfg = eventById('winter_fest_2027');
const standard = () => {
  const s = defaultSave();
  for (const k of Object.keys(s.upgrades)) s.upgrades[k] = cfg.standardPower.upgradeLevel; // == eventPerm(cfg)
  return s;
};
for (let n = 1; n <= 10; n++) {
  const r = simulateRun({ chapterId: `E_winter_fest_2027:${n}`, seed: 2700 + n, policy: 'good', pickPolicy: 'random', save: standard() });
  const run = r.run;
  const fin = run.enemies.filter((e) => e.boss);
  console.log(JSON.stringify({ level: n, finished: r.ctl.finished, victory: r.result?.victory, stars: r.result?.stars, turns: run.turn, waves: run.stats.completedWaves, bells: run.stats.bellsCaught, gifts: run.eventLoot.gifts, finals: fin.map((f) => [f.type.replace('winter_', ''), f.maxHp, f.dead]), phases: fin.flatMap((f) => f.phasesDone || []).length, hpLost: run.stats.hpLost, errors: r.log.errors.length }));
}
