// Derived stats are always recomputed from immutable bases + selected effects (never cumulatively re-multiplied).
import { courier, weapon, bag } from '../content/couriers.js';
import { SKILL, MASTERIES } from '../content/skills.js';
import { clamp } from '../core/math.js';
export const CAPS = { aps: 2.5, crit: .65, critMult: 2.5, dr: .55, slow: .60, lifesteal: .08, speed: .60, tips: .60 };
export const KEYS = ['dmg', 'aps', 'crit', 'critMult', 'range', 'projSpeed', 'area', 'hp', 'dr', 'speed', 'pickup', 'tips', 'charge', 'heal', 'shieldCap', 'hazardDR', 'fireDR', 'slowRes', 'dotRes', 'chainDmg', 'dotDmg', 'compDmg', 'compRange', 'elemDmg', 'elecDmg', 'reach', 'xp', 'turn', 'staggerRes', 'lifesteal', 'slowDur', 'potency', 'iframe', 'parts', 'contract'];
export const emptyStats = () => Object.fromEntries(KEYS.map(k => [k, 0]));
export function addStats(a, b, m = 1) { for (const k in b) if (k in a && Number.isFinite(b[k])) a[k] += b[k] * m; return a; }
export function derive({ courierId, weaponId, bagId, perm, skills = {}, masteries = [], evos = [] }) {
  const c = courier(courierId), w = weapon(weaponId), a = emptyStats();
  addStats(a, c.passive); if (bagId) addStats(a, bag(bagId).fx); if (perm) addStats(a, perm);
  for (const id in skills) { const s = SKILL[id], r = skills[id]; if (!s || !s.fx || !r) continue; s.fx.forEach((k, i) => { const neg = k[0] === '-'; a[neg ? k.slice(1) : k] += (neg ? -1 : 1) * s.vals[i][r - 1] / 100; }); }
  for (const m of masteries) { const d = MASTERIES.find(x => x.id === m.id); if (d) a[d.stat] += d.v[m.tier - 1]; }
  if (evos.includes('EV16')) a.shieldCap += .30;
  const melee = w.id === 'baguette';
  return {
    add: a, base: w.dmg, dmgAdd: a.dmg, apsBase: w.aps, apsAdd: a.aps,
    crit: clamp(.05 + a.crit, 0, CAPS.crit), critMult: clamp(1.5 + a.critMult, 1, CAPS.critMult),
    range: w.range * (1 + a.range + (melee ? a.reach : 0)), projSpeed: w.spd * (1 + a.projSpeed), area: 1 + a.area,
    maxHp: Math.max(20, Math.round(c.hp * (1 + a.hp))), dr: clamp(a.dr, -.5, CAPS.dr), speed: c.speed * clamp(1 + a.speed, .5, 1 + CAPS.speed), speedAdd: a.speed, baseSpeed: c.speed,
    pickup: 50 * (1 + a.pickup), tips: clamp(a.tips, 0, CAPS.tips), charge: 1 + a.charge, heal: 1 + a.heal, shieldCap: 1 + a.shieldCap, hazardDR: clamp(a.hazardDR, 0, .5), fireDR: clamp(a.fireDR, 0, .5),
    slowRes: clamp(a.slowRes, 0, .75), dotRes: clamp(a.dotRes, 0, .6), chain: 1 + a.chainDmg + a.elecDmg * (w.id === 'electric' ? 1 : 0), dot: 1 + a.dotDmg + a.elemDmg, elem: 1 + a.elemDmg,
    comp: 1 + a.compDmg, compRange: 1 + a.compRange, xp: 1 + a.xp, turn: 1 + a.turn, stagger: clamp(1 - a.staggerRes, .2, 1), lifesteal: clamp(a.lifesteal, 0, CAPS.lifesteal), slowDur: 1 + a.slowDur, potency: 1 + a.potency, iframe: .6 + a.iframe,
  };
}
