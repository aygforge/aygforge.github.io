import { CFG } from '../core/config.js';
import { ELEMENTS, ROLES, EL_STEPS, ROLE_STEPS, EL_SYN, ROLE_SYN } from '../data/elements.js';
import { PASSIVE_BY_ID } from '../data/passives.js';
import { UNIT_BY_KEY } from '../data/units.js';

// Passive aggregator: one place that turns owned passives into numbers.
export function makeAgg(passives) {
  const m = {}; for (const id in passives) { const p = PASSIVE_BY_ID[id]; if (p) m[p.fx] = (m[p.fx] || 0) + p.v * passives[id]; }
  return k => m[k] || 0;
}
export const isFrontSlot = s => s === 0 || s === 1 || s === 2 || s === 6 || s === 7;
// Distinct unitKeys only: copies, summons and reserve never count.
export function computeSynergy(units) {
  const keys = new Set(units.map(u => u.key)), el = {}, role = {};
  for (const e of ELEMENTS) el[e] = 0; for (const r of ROLES) role[r] = 0;
  for (const k of keys) { const u = UNIT_BY_KEY[k]; el[u.element]++; role[u.role]++; }
  const add = {}; const bonus = (k, v) => { add[k] = (add[k] || 0) + v; };
  const active = [];
  for (const e of ELEMENTS) EL_STEPS.forEach((n, i) => { if (el[e] >= n) { const s = EL_SYN[e][i]; if (s.k.startsWith('pulse')) add[s.k] = s.v; else bonus(s.k === 'elDmg' ? 'elDmg_' + e : s.k, s.v); active.push({ t: 'el', id: e, step: n }); } });
  for (const r of ROLES) { let i = -1; ROLE_STEPS.forEach((n, k) => { if (role[r] >= n) i = k; }); if (i >= 0) { bonus(ROLE_SYN[r].k, ROLE_SYN[r].v[i]); active.push({ t: 'role', id: r, step: ROLE_STEPS[i] }); } }
  return { el, role, bonus: add, active, distinct: keys.size };
}
// final 1..5 star stats for a unit; ctx = { agg, syn, front, first2Star, last }
export function unitStats(key, star, ctx) {
  const u = UNIT_BY_KEY[key], b = u.baseStats, S = CFG.star, a = ctx.agg, sy = k => (ctx.syn && ctx.syn.bonus[k]) || 0, i = star - 1, pct = v => v / 100;
  let hpM = 1, dmg = 0, haste = 0, dr = 0, armor = b.armor + S.armor[i], crit = 0.05, cdr = 0, heal = 0, leech = 0, range = b.range, shield = 0, radius = 1, first = 0, move = 0;
  if (u.role === 'guard') { hpM += pct(sy('guardHp') + a('guardHp')); shield += a('guardShield'); }
  if (u.role === 'warrior') { dmg += pct(sy('warriorAtk') + a('warriorAtk')); first += a('warriorFirst'); }
  if (u.role === 'archer') { crit += pct(sy('archerCrit') + a('archerCrit')); range += a('archerRange'); }
  if (u.role === 'mage') { cdr += pct(sy('mageCdr') + a('mageCdr')); radius += pct(a('mageRadius')); }
  if (u.role === 'assassin') { first += sy('assassinFirst'); haste += pct(a('assassinHaste')); crit += 0.12; }
  if (u.role === 'support') heal += pct(sy('supportHeal') + a('supportHeal'));
  dmg += pct(sy('elDmg_' + u.element) + sy('dmg')); haste += pct(sy('haste')); armor += sy('armor'); shield += sy('startShield'); heal += pct(sy('heal')); leech += pct(sy('leech'));
  if (u.element === 'earth') armor += a('earthArmor');
  if (u.element === 'shadow') leech += pct(3 + a('shadowLeech'));
  if (ctx.first2Star && star >= 2) hpM += pct(a('star2Hp'));
  if (ctx.roles4) dmg += pct(a('roles4Atk'));
  if (ctx.els4) hpM += pct(a('els4Hp'));
  if (ctx.noDup) move += pct(a('noDupMove'));
  const hp = Math.round(b.hp * S.hp[i] * hpM);
  if (ctx.front) shield += a('frontShield') + (ctx.formation ? hp * pct(a('formShield')) / (ctx.flat || 1) : 0);
  return { role: u.role, element: u.element, hp, atk: b.atk * S.atk[i], interval: b.iv, armor, speed: b.speed * (1 + move), range, crit: Math.min(CFG.battle.critCap, crit), dmg: Math.min(CFG.battle.dmgCap, dmg), haste: Math.min(CFG.battle.hasteCap, haste), dr, cdr: Math.min(0.4, cdr), heal, leech, shield, radius, first, skill: S.skill[i] };
}
export function teamContext(units, agg, flat = 1) {
  const syn = computeSynergy(units);
  const fronts = units.filter(u => isFrontSlot(u.slot)).length;
  const roles = ROLES.filter(r => syn.role[r] > 0).length, els = ELEMENTS.filter(e => syn.el[e] > 0).length;
  const seen = new Set(), first2 = new Set();
  for (const u of units) if (u.star >= 2) { const r = u.key.split(':')[0]; if (!seen.has(r)) { seen.add(r); first2.add(u.iid); } }
  return { syn, roles, els, roles4: roles >= 4, els4: els >= 4, noDup: units.length >= 4 && syn.distinct === units.length, formation: fronts >= 2 && units.length - fronts >= 2, first2, agg, flat };
}
export function statsFor(u, team) {
  return unitStats(u.key, u.star, { agg: team.agg, syn: team.syn, front: isFrontSlot(u.slot), first2Star: team.first2.has(u.iid), roles4: team.roles4, els4: team.els4, noDup: team.noDup, formation: team.formation, flat: team.flat });
}
