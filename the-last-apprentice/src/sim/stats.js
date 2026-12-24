import { HERO_BASE, HERO_GROW, REGEN, CAPS, STYLES, RARITY_MUL, UPGRADE, TPS, MU, BAG, OFFLINE, MP_SCALE, MEAL } from '../data/balance.js';
import { GEARS, IMPRINT, FLAT_STATS, DECI_STATS, SLOTS } from '../data/gear.js';
import { TREE_NODE, fxAt, NOTES, SKILL, START_SKILLS } from '../data/skills.js';
import { MEM } from '../data/meta.js';
import { ENEMY, NORMALS } from '../data/enemies.js';
import { PAGE, NODE } from '../data/world.js';

export function itemStats(it) {
  const g = GEARS[it.b], m = RARITY_MUL[it.q] * (1 + UPGRADE.per * it.k), out = {};
  for (const k in g.stats) {
    const v = FLAT_STATS.includes(k) ? g.stats[k] : g.stats[k] * m;
    out[k] = DECI_STATS.includes(k) ? Math.round(v * 10) / 10 : Math.round(v);
  }
  return out;
}
export const findItem = (S, u) => S.bag.find(i => i.u === u) || S.inbox.find(i => i.u === u) || null;
export function equipped(S) { const o = {}; for (const s of SLOTS) if (S.eq[s]) { const it = S.bag.find(i => i.u === S.eq[s]); if (it) o[s] = it; } return o; }
export const styleOf = (S) => { const it = S.bag.find(i => i.u === S.eq.main); return it ? GEARS[it.b].type : 'blade'; };
export const chaptersDone = (S) => { let n = 0; for (let r = 1; r <= 8; r++) if (S.pages['page_r0' + r + '_c']) n = r; return n; };

export function skillUnlocked(S, id) {
  const s = SKILL[id];
  if (START_SKILLS.includes(id)) return true;
  return !!S.pages['page_r0' + s.row + '_c'] && (!s.node || !!S.tree[s.node]);
}
export function skillUsable(S, id, style) { const s = SKILL[id]; return skillUnlocked(S, id) && (s.style === 'any' || s.style === style); }

// Sums every passive source into additive buckets, then resolves final numbers once.
export function derive(S, over) {
  const eq = over || equipped(S), L = S.lv, lvl = L - 1;
  const main = eq.main, style = main ? GEARS[main.b].type : 'blade';
  const P = {}; // percent / flag buckets
  const add = (fx) => { for (const k in fx) P[k] = typeof fx[k] === 'number' ? (P[k] || 0) + fx[k] : fx[k]; };
  for (const id in S.tree) if (S.tree[id]) add(fxAt(TREE_NODE[id], S.tree[id]));
  if (S.mealT > S.tick) add(MEAL.fx);
  for (const id in S.mem) if (S.mem[id]) add(MEM[id].fx);
  const M = S.mast[style].lv;
  for (const n of NOTES) if (n.m === style && noteActive(S, n)) add(n.fx);
  const base = {};
  for (const k in HERO_GROW) base[k] = HERO_BASE[k] + HERO_GROW[k] * lvl;
  const g = { wp: 0, pow: 0, aim: 0, arc: 0, hp: 0, mp: 0, def: 0, res: 0, block: 0, crit: 0, potency: 0, move: 0 };
  const best = {}; // imprint id -> tier, one instance only
  const procs = { burn: P.procBurn || 0, slow: 0, poison: P.procPoison || 0, shock: P.procShock || 0, curse: 0 };
  let hasShield = false;
  for (const s in eq) {
    const it = eq[s]; if (!it) continue;
    const st = itemStats(it); for (const k in st) g[k] += st[k];
    if (GEARS[it.b].type === 'shield') hasShield = true;
    if (it.im && !(best[it.im] >= GEARS[it.b].T)) best[it.im] = GEARS[it.b].T;
  }
  for (const id in best) {
    const fx = IMPRINT[id].fx;
    if (fx.proc) procs[fx.proc] += fx.v; else add(fx);
  }
  const p = (k) => 1 + (P[k] || 0) / 100;
  const D = {
    L, style, M, shield: hasShield,
    hp: Math.round((base.hp + g.hp) * p('hpPct')), mp: Math.round((base.mp + g.mp) * p('mpPct')), st: Math.round(base.st * p('stPct')),
    pow: Math.round((base.pow + g.pow) * p('powPct')), aim: Math.round((base.aim + g.aim) * p('aimPct')), arc: Math.round((base.arc + g.arc) * p('arcPct')),
    def: Math.round((base.def + g.def) * p('defPct')), res: Math.round((base.res + g.res) * p('resPct')), wp: g.wp,
    crit: Math.min(CAPS.crit, Math.round((HERO_BASE.crit + g.crit + (P.crit || 0)) * 10) / 10), critDmg: Math.round((HERO_BASE.critDmg + (P.critDmg || 0)) * 100) / 100,
    haste: Math.min(CAPS.haste, P.haste || 0), evade: Math.min(CAPS.evade, P.evade || 0), block: Math.min(CAPS.block, Math.round((g.block + (P.block || 0)) * 10) / 10),
    potency: Math.round((g.potency + (P.potPct || 0)) * 10) / 10,
    reach: Math.round((STYLES[style].reach + (style === 'bow' ? P.range || 0 : 0)) * MU),
    move: 1 + (g.move + (P.movePct || 0)) / 100,
    charge: 1 - ((P.chargePct || 0) + (P[style + 'Charge'] || 0)) / 100,
    dmg: (P.dmgPct || 0) + Math.min(CAPS.mastery, 0.4 * M),
    echo: Math.min(CAPS.echo, P.echo || 0), procs, P,
  };
  const s = STYLES[style];
  D.base = 0.9 * D[s.attr] + D.wp + (style === 'blade' ? (P.meleeArc || 0) * D.arc : 0);
  D.rHp = Math.round(D.hp * MU * (REGEN.hpPct + (P.hpRegen || 0) / 100) / TPS);
  D.mpK = 1 + MP_SCALE * lvl;
  const fo = style === 'staff' ? 1 : REGEN.focus;
  D.rMp = Math.round((REGEN.mp * fo + (P.mpRegen || 0)) * D.mpK * MU / TPS);
  D.rSt = Math.round(REGEN.st * MU / TPS);
  const per = (v, k, x) => Math.round(v * MU * k * (1 + (x || 0) / 100) / TPS);
  D.wMp = per(D.mp, REGEN.walkMp * fo); D.wSt = per(D.st, REGEN.walkSt); // on the road
  D.cHp = per(D.hp, REGEN.campHp, P.campPct); D.cMp = per(D.mp, REGEN.campMp, P.campPct); D.cSt = per(D.st, REGEN.campSt); // at a camp
  D.tHp = per(D.hp, REGEN.townHp); D.tMp = per(D.mp, REGEN.townMp); D.tSt = per(D.st, REGEN.townSt); // in town
  return D;
}
export function noteActive(S, n) {
  const m = S.mast[n.m]; if (m.lv >= n.lv) return true;
  return n.lv === 5 && S.ed >= 2 && S.path === n.m; // Edition II+: first note of the chosen path
}
export function researchBonus(S, id) { // percent damage versus an enemy type
  const e = ENEMY[id]; let b = 0; const r = S.res[id];
  if (e.kind !== 'normal') return r && r.n >= 1000 ? 5 : 0;
  if (r && r.n >= 10000) b += 5;
  if (NORMALS.every(x => x.r !== e.r || (S.res[x.id] && S.res[x.id].n >= 10000))) b += 3;
  if (b > 0 && S.mem.mem_exp3) b += 2;
  return Math.min(S.mem.mem_exp3 ? 10 : 8, b);
}
export const bagSize = (S) => BAG.size + (S.tree.FBD5 || 0) * TREE_NODE.FBD5.fx.bag + (S.mem.mem_exp1 ? 12 : 0);
export function offlineCapH(S) {
  let h = S.ed >= 3 ? OFFLINE.capIII : OFFLINE.capH;
  if (S.mem.mem_exp2) h = Math.min(OFFLINE.capT2Max, h + OFFLINE.capT2);
  if (S.mem.mem_exp4 && S.ed >= 3) h = OFFLINE.capT4;
  return h;
}
// Displayed "power": sqrt(dps x effective hp) from the same numbers the damage engine uses.
export function powerScore(D) {
  const s = STYLES[D.style], T = s.charge * D.charge / (1 + D.haste / 100);
  const dps = D.base * (1 + D.dmg / 100) * (1 + D.crit / 100 * (D.critDmg - 1)) / T;
  const mit = 100 / (100 + (D.def * 0.6 + D.res * 0.4));
  const ehp = D.hp / Math.max(0.25, mit) / (1 - D.evade / 100) / (1 - D.block / 200);
  return Math.round(Math.sqrt(dps * ehp));
}
export function itemScore(S, it, D0) { // power delta when the item is worn
  const eq = equipped(S), slot = GEARS[it.b].slot;
  const base = D0 != null ? D0 : powerScore(derive(S, eq));
  return powerScore(derive(S, Object.assign({}, eq, { [slot]: it }))) - base;
}
export const pageOwned = (S, id) => !!S.pages[id] && !!PAGE[id];
export const nodeCleared = (S, id) => !!(S.nodes[id] && S.nodes[id].c);
export const nodeOpen = (S, id) => NODE[id].pre.every(p => nodeCleared(S, p)) || nodeCleared(S, id);
