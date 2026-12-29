// Wave Director: spends a threat budget on unlocked roles, then schedules safe spawn groups.
import { ENEMY, ROLE_BASE } from '../content/enemies.js';
export const TUNE = { base: 6, wave: .25, local: .08, rest: .23, budgetMult: 1.75, liveCap: 28, minionCap: 6, wavesSoft: 32 };
export const baseThreat = (wave, local, r) => TUNE.base + TUNE.wave * (wave - 1) + TUNE.local * (local - 1) + TUNE.rest * (r - 1);
// Role introduction schedule by local episode (warm-up episodes teach one idea at a time)
export const ROLE_UNLOCK = { chaser: 1, shooter: 1, tank: 2, charger: 3, bomber: 4, support: 7, summoner: 10 };
const LIMIT = { support: 1, summoner: 1 };
export const rolesFor = local => Object.keys(ROLE_UNLOCK).filter(k => ROLE_UNLOCK[k] <= local);
export function planWave(sim, w) { // w: {r, local, wave, budget, boss}
  const rng = sim.rng.spawn, rid = 'r' + String(w.r).padStart(2, '0'), fx = sim.contractFx;
  if (w.boss) return { boss: w.boss, groups: [], budget: 0 };
  let budget = Math.round(baseThreat(w.wave, w.local, w.r) * TUNE.budgetMult * (fx.budget || 1) * (sim.cfg.budgetMul || 1)); const total = budget;
  const roles = rolesFor(w.local), list = [], n = {};
  let elites = w.local >= 5 && (w.wave % 3 === 0 || w.wave === w.waves) ? 1 : 0; if (w.local >= 11 && w.wave >= w.waves - 1) elites = 2;
  if (w.eliteEvery && w.wave % w.eliteEvery === 0) elites = Math.max(elites, 1);
  if (fx.elite && w.wave % 3 === 2) elites++;
  for (let i = 0; i < elites; i++) { const id = rid + '_elite' + (w.local < 7 && w.r === 1 ? 1 : 1 + rng.int(2)), e = ENEMY[id]; if (budget >= e.threat + 2) { list.push(id); budget -= e.threat; } }
  // featured role rotates per wave so neighbouring waves never share a composition
  const feat = roles[(w.wave + w.local + w.r) % roles.length]; let guard = 80;
  while (budget > 0 && guard--) {
    const ok = roles.filter(k => ROLE_BASE[k].threat <= budget && (n[k] || 0) < (LIMIT[k] || 99) && !((k === 'bomber' || k === 'charger') && (n.bomber || 0) + (n.charger || 0) >= 3 + Math.floor(total / 14)) && !(k === 'tank' && (n.tank || 0) >= 2 + Math.floor(total / 14)));
    if (!ok.length) break;
    const k = rng.weighted(ok, x => (x === 'chaser' ? (w.twist === 'crowd' ? 4.5 : 2.4) : x === 'shooter' ? 1.6 : 1) * (x === feat ? 2 : 1));
    n[k] = (n[k] || 0) + 1; list.push(rid + '_' + k); budget -= ROLE_BASE[k].threat;
  }
  rng.shuffle(list);
  const gN = Math.min(4, Math.max(2, Math.ceil(list.length / 5))), iv = (fx.interval || 1) * (sim.cfg.intervalMul || 1), groups = [];
  const at = [0, 5, 12, 18]; for (let i = 0; i < gN; i++) groups.push({ t: at[i] * iv * (gN > 2 ? .9 : .8), ids: list.filter((_, j) => j % gN === i) });
  return { groups, budget: total, list };
}
