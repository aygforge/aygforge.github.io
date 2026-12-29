// What is claimable or affordable right now. Pure reads.
import { ACHIEVEMENTS, MILESTONES } from '../content/meta.js';
import { metric, dailyTasks, weeklyTasks, loginReady, mergeable, isEquipped, itemById, upgradeCost, levelXp, levelCost } from '../progression/economy.js';
export function badges(app) {
  const s = app.save, T = (l, p, d) => l.some(q => !d.includes(q.id) && (p[q.stat] || 0) >= q.goal), msSt = m => s.claimed.ms.includes(m.id) ? 'got' : s.maxEp >= m.ep ? 'ready' : 'no'; const c = s.couriers[s.courier];
  return { tasks: loginReady(s, app.today()) || T(dailyTasks(s), s.tasks.dayProg, s.tasks.dayDone) || T(weeklyTasks(s), s.tasks.weekProg, s.tasks.weekDone), goals: ACHIEVEMENTS.some(a => !s.claimed.ach.includes(a.id) && metric(s, a.stat) >= a.goal), map: MILESTONES.some(m => msSt(m) === 'ready'), ms: r => MILESTONES.some(m => m.r === r && msSt(m) === 'ready'), msList: r => MILESTONES.filter(m => m.r === r).map(m => ({ ...m, st: msSt(m) })), academy: s.points > 0 && s.academy.length < 60, couriers: c.lvl < 50 && c.xp >= levelXp(c.lvl) && s.tips >= levelCost(c.lvl), gear: Object.values(s.equip).some(u => { const it = itemById(s, u), q = upgradeCost(it.lvl); return it.lvl < 30 && s.tips >= q.tips && s.parts >= q.parts; }) || s.items.some(i => i.rar < 5 && !isEquipped(s, i.uid) && mergeable(s, i).length >= 3) };
}
