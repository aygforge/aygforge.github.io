// Shared headless helpers: play one run with a bot policy, and spend earnings the way a sensible player would.
import { Sim, DT } from '../src/combat/sim.js'; import { val } from '../src/content/skills.js'; import { Rng } from '../src/core/rng.js'; import { Bot } from './bot.js'; import { buildRun } from '../src/progression/runs.js'; import * as E from '../src/progression/economy.js'; import { ACADEMY, ACHIEVEMENTS, MILESTONES } from '../src/content/meta.js'; import { newSave } from '../src/save/save.js';
export { newSave };
export const clone = o => JSON.parse(JSON.stringify(o));
export function play(save, opt, policy, seed, cap = 1500) {
  const cfg = { ...buildRun(save, { mode: 'campaign', contract: null, seed, day: 0, ...opt, runId: 'sim' + seed + '_' + save.counters.runs }), quiet: true }, sim = new Sim(cfg), bot = new Bot(policy, new Rng(seed + 7)); let n = 0, idle = 0, picks = 0;
  while (!sim.over && n++ < cap * 60) { if (sim.choice) { sim.pick(bot.choose(sim)); picks++; continue; } sim.step(bot.input(sim, DT)); if (sim.player.charge >= 100 && (sim.boss || sim.enemies.length > 3 || policy !== 'expert')) sim.useActive(); idle = n; }
  if (sim.over === 'down') sim.giveUp(); return { sim, cfg, picks, frames: idle, timeout: !sim.over, res: { ...sim.result(), tipRate: sim.st.tips, x09: val('X09', sim.rk('X09')) / 100 } };
}
export function autoSpend(s) {
  for (const a of ACHIEVEMENTS) E.claimAch(s, a.id); for (const m of MILESTONES) E.claimMilestone(s, m.id);
  for (const n of ACADEMY) if (E.nodeState(s, n.id) === 'open') E.buyNode(s, n.id); while (E.levelCourier(s, s.courier).ok); // academy + courier first, then the cheapest equipped upgrade
  for (const slot in s.equip) { const best = s.items.filter(i => E.itemById(s, s.equip[slot]) && slotOf(i) === slot && (slot !== 'weapon' || i.base === E.itemById(s, s.equip.weapon).base)).sort((a, b) => b.rar - a.rar || b.lvl - a.lvl)[0]; if (best && best.uid !== s.equip[slot] && best.rar > E.itemById(s, s.equip[slot]).rar) E.equip(s, best.uid); }
  for (let k = 0; k < 200; k++) { const l = Object.values(s.equip).map(u => E.itemById(s, u)).filter(i => i.lvl < 30).sort((a, b) => a.lvl - b.lvl); if (!l.length || !E.upgrade(s, l[0].uid).ok) break; }
  for (const i of [...s.items]) { if (E.isEquipped(s, i.uid) || i.lock) continue; const m = i.rar < 5 ? E.mergeable(s, i) : []; if (m.length >= 3) E.merge(s, m.slice(0, 3).map(x => x.uid)); } if (s.items.length > 60) for (const i of [...s.items].filter(q => !E.isEquipped(s, q.uid) && q.rar < 2).slice(0, 20)) E.salvage(s, i.uid);
}
import { ITEM_BASE } from '../src/content/meta.js'; const slotOf = i => ITEM_BASE[i.base].slot;
export const power = s => ({ gear: Object.values(s.equip).map(u => { const i = E.itemById(s, u); return i.lvl + 'r' + i.rar; }).join(' '), courier: s.couriers[s.courier].lvl, academy: s.academy.length, tips: s.tips, parts: s.parts });
