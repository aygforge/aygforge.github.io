// Read-only estimates shown to the player. They use the same tables as the engine but never decide anything.
import { STYLES, gapOut, gapIn, gapXp } from '../data/balance.js';
import { NODE } from '../data/world.js';
import { ENEMY, enemyAt, bossAt, editionOf } from '../data/enemies.js';
import { SKILL } from '../data/skills.js';
import { derive } from '../sim/stats.js';
import { enemyStats, pickArrow, arrowWorth } from '../sim/engine.js';
import { HP_POTS, CONSUMABLE } from '../data/gear.js';
export const nodeFoes = (S, id) => { const n = NODE[id]; return n.kind === 'normal' ? n.spawn.map(x => enemyAt(n.r, x[0]).id) : [n.kind === 'mini' ? bossAt(n.r, 'mini').id : n.r === 8 ? editionOf(S.ed).boss : bossAt(n.r, 'main').id]; };
// lv: level of the place; the gap to the hero works exactly as in the engine
export function matchup(S, eid, o, D0, lv) {
  const D = D0 || derive(S), st = STYLES[D.style], e = ENEMY[eid], gap = lv == null ? 0 : S.lv - lv, E = enemyStats(S, eid, { lv, ...o }), T = st.charge * D.charge / (1 + D.haste / 100), phys = D.style !== 'staff';
  let sk = 1; for (const id of S.bar.slice(0, editionOf(S.ed).slots)) if (id && SKILL[id].m && (SKILL[id].style === 'any' || SKILL[id].style === D.style)) sk += Math.max(0, SKILL[id].m - 1) * T / Math.max(T, SKILL[id].cd); const el = phys ? 'phys' : 'arcane', w = e.weak.includes(el) ? 1.25 : e.res.includes(el) ? 0.75 : 1, ar = D.style === 'bow' ? pickArrow(S, e, E, 1) : null;
  const hitK = D.style === 'bow' ? (ar ? arrowWorth(ar, e, E) : st.tired * arrowWorth('arrow_steel', e, E)) : w * Math.max(0.25, 100 / (100 + (phys ? E.def : E.res)));
  const dps = gapOut(gap) * D.base * (1 + D.dmg / 100) * (1 + D.crit / 100 * (D.critDmg - 1)) / T * sk * hitK * (1 - (E.tr.evade || 0) / 100);
  const ph = e.el === 'phys', eb = gapIn(gap) * E.atk * Math.max(0.25, 100 / (100 + (ph ? D.def : D.res))) * (1 - D.evade / 100) * (ph ? 1 - D.block / 200 : 1) / E.int * (e.kind === 'normal' ? 1.1 : 1.3); let hp = D.hp;
  if (e.kind !== 'normal') { let n = 0; for (const id of HP_POTS) n += Math.min(4, S.items[id] || 0) * CONSUMABLE[id].hp / 100; hp *= 1 + Math.min(1.3, n) * 0.8; } const tk = E.hp / dps, td = hp / Math.max(0.1, eb - D.rHp / 50); return { tk, td, ratio: td < 0 ? 99 : td / tk };
}
// Normal places, measured with the autoplayer: 4.2 is about 10% HP lost per fight, 2 about 20%, below 1.3 more than 40%.
export function danger(S, id, D) { const l = nodeFoes(S, id); let r = 1e9; for (const e of l) r = Math.min(r, matchup(S, e, null, D, NODE[id].lv).ratio); const boss = NODE[id].kind !== 'normal'; return { r, k: boss ? (r >= 1.9 ? 0 : r >= 1.25 ? 1 : r >= 0.85 ? 2 : 3) : (r >= 4.2 ? 0 : r >= 2 ? 1 : r >= 1.3 ? 2 : 3) }; }
export const gapFacts = (S, lv) => { const g = S.lv - lv, p = (x) => Math.round((x - 1) * 100); return { g, out: p(gapOut(g)), inn: p(gapIn(g)), xp: p(gapXp(g)) }; };
