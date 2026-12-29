// Every drawable content id in one list. The gallery, the art scan and the contact sheets all read from here.
import { NORMALS, ELITES, MINIS, MAINS, MINIONS } from '../content/enemies.js';
import { COURIERS, WEAPONS, BAGS, SKINS } from '../content/couriers.js';
import { SKILLS, RECIPES, MASTERIES } from '../content/skills.js';
import { ITEM_BASES, ACADEMY, ACHIEVEMENTS, MILESTONES, TROPHIES, MODES } from '../content/meta.js';
import { RESTAURANTS, EPISODES } from '../content/restaurants.js';
import { LAYOUTS, PROPS } from '../world/layouts.js';
import { buildArena } from '../world/arena.js';
import { PROJ, PICKUP, FX } from '../art/proj.js';
import { HAZ, HAZ_ANIM } from '../art/tiles.js';
import { propAnimated } from '../art/props.js';
import { UI_ICONS } from '../art/icons.js';
import { POSES, CPOSES, mk } from '../render/sprites.js';
import { t } from '../i18n/index.js';
const rid = r => 'r' + String(r).padStart(2, '0'), KINDS = ['salon', 'kitchen', 'storage', 'boss'], DIRS = ['front', 'side', 'back'];
const mob = (e, cat) => ({ id: e.id, cat, r: e.restaurant, role: e.role || e.kind, name: () => t('en.' + e.slug), poses: POSES, dirs: DIRS, phases: e.phases || 1, attacks: e.attacks, draw: (sp, s) => sp.enemy(e.id, s.pose, s.f, s.d, s.ph) });
const icon = (key, cat, name, ctx, r) => ({ id: key, cat, r, name, icon: 1, poses: { still: 1 }, dirs: null, phases: 1, draw: sp => sp.icon(key, ctx) });
const still = (id, cat, n, draw, o = {}) => ({ id, cat, name: () => id, poses: { loop: n }, dirs: null, phases: 1, draw, ...o });
// whole maps are composed from the same floor, prop and hazard sprites the renderer uses
export function drawMap(sp, r, kind, f = 0) {
  const a = buildArena(r, kind, 11 + kind, 0), c = mk(360, 528), g = c.getContext('2d'); g.drawImage(sp.arena(r, a.floor, a.wall, 11 + kind).c, 0, 0);
  for (const h of a.hazards) { const s = sp.hazard(h.kind, h.w * 24, h.h * 24, 1, f, h.dir); g.drawImage(s.c, h.x * 24, h.y * 24); }
  for (const o of [...a.props].sort((p, q) => p.y + p.h - q.y - q.h)) { const s = sp.prop(r, o.prop, f); g.drawImage(s.c, o.x * 24 - s.ax, (o.y + o.h) * 24 - 2 - s.ay); }
  return { c, w: 360, h: 528, ax: 180, ay: 520 };
}
export const CATS = ['couriers', 'normals', 'elites', 'minis', 'mains', 'minions', 'maps', 'props', 'hazards', 'skills', 'evolutions', 'masteries', 'gear', 'academy', 'goals', 'trophies', 'icons', 'projectiles', 'effects'];
export const REGISTRY = [
  ...SKINS.map(k => ({ id: 'courier:' + k.id, cat: 'couriers', name: () => t('c.' + k.courier + '.n') + ' · ' + t('skin.' + k.n), poses: CPOSES, dirs: DIRS, phases: 1, equip: 1, draw: (sp, s) => sp.courier(k.courier, k.n, s.d, s.pose, s.f, s.d === 0 ? 1.2 : s.d === 1 ? 0 : -1.57, s.weapon || 'cans', s.bag || 'standard') })),
  ...NORMALS.map(e => mob(e, 'normals')), ...ELITES.map(e => mob(e, 'elites')), ...MINIS.map(e => mob(e, 'minis')), ...MAINS.map(e => mob(e, 'mains')),
  ...MINIONS.map(e => ({ ...mob(e, 'minions'), name: () => e.id })),
  ...RESTAURANTS.flatMap(r => KINDS.map((k, i) => ({ id: 'map:' + r.id + '_' + k, cat: 'maps', r: r.id, role: k, map: 1, name: () => t('r.' + r.key) + ' · ' + k, poses: { loop: 4 }, dirs: null, phases: 1, draw: (sp, s) => drawMap(sp, r.id, i, s.f) }))),
  ...Object.keys(PROPS).flatMap(r => Object.keys(PROPS[r]).map(id => still('prop:' + r + ':' + id, 'props', propAnimated(r, id) ? 4 : 1, (sp, s) => sp.prop(r, id, s.f), { r, name: () => id.replace(/_/g, ' ') }))),
  ...Object.keys(HAZ).map(k => { const long = ['belt', 'boost', 'laser', 'flame'].includes(k), w = long ? 96 : k === 'skewer' || k === 'whirl' ? 24 : 72, h = long ? 24 : k === 'skewer' || k === 'whirl' ? 24 : 48; return { ...still('hazard:' + k, 'hazards', HAZ_ANIM.has(k) ? 4 : 1, (sp, s) => { const q = sp.hazard(k, w, h, s.pose === 'active' ? 1 : 0, s.f, 'r'); return { ...q, ax: w / 2, ay: h / 2 }; }), poses: { rest: HAZ_ANIM.has(k) ? 4 : 1, active: HAZ_ANIM.has(k) ? 4 : 1 }, name: () => k }; }),
  ...SKILLS.map(s => icon('skill:' + s.id, 'skills', () => s.id + ' ' + t('sk.' + s.id + '.n'))),
  ...RECIPES.map(s => icon('evo:' + s.id, 'evolutions', () => t('ev.' + s.id + '.n'))), ...MASTERIES.map(s => icon('mastery:' + s.id, 'masteries', () => t('ma.' + s.id + '.n'))),
  ...ITEM_BASES.map(b => icon('item:' + b.id, 'gear', () => t('it.' + b.id))), ...ACADEMY.map(n => icon('acad:' + n.id, 'academy', () => n.id, n)),
  ...ACHIEVEMENTS.map(a => icon('ach:' + a.id, 'goals', () => a.id)), ...MILESTONES.map(a => icon('ms:' + a.id, 'goals', () => a.id, undefined, rid(a.r))),
  ...TROPHIES.map(q => q.boss ? { id: 'trophy:' + q.id, cat: 'trophies', r: q.boss.slice(0, 3), name: () => q.id, poses: { idle: 4 }, dirs: null, phases: 1, draw: (sp, s) => sp.enemy(q.boss, 'idle', s.f, 0, 1) } : icon('trophy:' + q.id, 'trophies', () => q.id, { ...q, r: rid(q.r) })),
  ...UI_ICONS.map(u => icon('ui:' + u, 'icons', () => u)), ...MODES.map(m => icon('mode:' + m.id, 'icons', () => t('mode.' + m.id + '.n'))), ...['standard', 'rush', 'dangerous', 'hazard', 'careful'].map(c => icon('contract:' + c, 'icons', () => t('con.' + c + '.n'))), ...RESTAURANTS.map(r => icon('emblem:' + r.id, 'icons', () => t('r.' + r.key), undefined, r.id)),
  ...Object.keys(PROJ).map(k => still('proj:' + k, 'projectiles', 8, (sp, s) => sp.proj(k, 0, s.f / 8 + .001, 1.4))), ...Object.keys(PICKUP).map(k => still('pickup:' + k, 'projectiles', 8, (sp, s) => sp.pickup(k, s.f))),
  ...Object.keys(FX).map(k => still('fx:' + k, 'effects', Math.max(1, FX[k][2]), (sp, s) => sp.fx(k, (s.f + .01) / Math.max(1, FX[k][2])))),
];
export const COUNTS = () => ({ restaurants: RESTAURANTS.length, layouts: LAYOUTS.length, episodes: EPISODES.length, waves: EPISODES.reduce((n, e) => n + e.waveCount, 0), normals: NORMALS.length, elites: ELITES.length, miniBosses: MINIS.length, mainBosses: MAINS.length, bossPhases: [...MINIS, ...MAINS].reduce((n, b) => n + b.phases, 0), mainAttacks: MAINS.reduce((n, b) => n + b.attacks.length, 0), miniAttacks: MINIS.reduce((n, b) => n + b.attacks.length, 0), couriers: COURIERS.length, courierLooks: SKINS.length, weapons: WEAPONS.length, bags: BAGS.length, equipmentSlots: 6, itemBases: ITEM_BASES.length, skills: SKILLS.length, evolutions: RECIPES.length, masteries: MASTERIES.length, academyNodes: ACADEMY.length, modes: MODES.length, achievements: ACHIEVEMENTS.length, milestones: MILESTONES.length, trophies: TROPHIES.length, journal: NORMALS.length + ELITES.length + MINIS.length + MAINS.length });
export { WEAPONS, BAGS };
