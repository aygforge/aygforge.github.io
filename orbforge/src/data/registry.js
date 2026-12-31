// One catalogue for the game, the asset viewer, the manifest and the tests. Counts are derived from the tables, never typed in.
import { ELEMENTS, ROLES, EL, EL_STEPS, ROLE_STEPS, EL_SYN, ROLE_SYN, REACTIONS, REACT_PAIR } from './elements.js';
import { UNITS, TWIST_HANDLERS } from './units.js';
import { ORBS } from './orbs.js';
import { MODS, MOD_FX, FAMILIES, tierValue } from './mods.js';
import { PASSIVES, PASSIVE_FAMILIES } from './passives.js';
import { FORGES } from './forges.js';
import { BIOMES } from './biomes.js';
import { NORMALS, ELITES, BOSSES, ENEMY_BY_ID, SKILL_FX, NORMAL_FX } from './enemies.js';
import { MODES, DIFFICULTIES, SCENARIOS, GOALS } from './modes.js';
import { ACHIEVEMENTS } from './achievements.js';
import { LANGS, allKeys, rawText } from '../core/i18n.js';
export const EXPECTED = { units: 48, unitVariants: 240, orbs: 12, modules: 60, moduleTiers: 180, passives: 100, forges: 8, biomes: 6, normals: 60, elites: 24, bosses: 12, modes: 5, difficulties: 5, scenarios: 30, achievements: 100, reactions: 8, languages: 6 };
export const VARIANTS = UNITS.flatMap(u => [1, 2, 3, 4, 5].map(star => ({ id: u.id + '_' + star, key: u.key, star, assetId: u.assetId + '/' + star })));
export const counts = () => ({ units: UNITS.length, unitVariants: VARIANTS.length, orbs: ORBS.length, modules: MODS.length, moduleTiers: MODS.length * 3, passives: PASSIVES.length, forges: FORGES.length, biomes: BIOMES.length, normals: NORMALS.length, elites: ELITES.length, bosses: BOSSES.length, modes: MODES.length, difficulties: DIFFICULTIES.length, scenarios: SCENARIOS.length, achievements: ACHIEVEMENTS.length, reactions: REACTIONS.length, languages: LANGS.length });
export const CATALOG = { units: UNITS, orbs: ORBS, modules: MODS, passives: PASSIVES, forges: FORGES, biomes: BIOMES, normals: NORMALS, elites: ELITES, bosses: BOSSES, modes: MODES, scenarios: SCENARIOS, achievements: ACHIEVEMENTS };
export const NEEDED_TEXT = [
  ...UNITS.flatMap(u => [u.nameKey, u.skillKey]), ...ORBS.flatMap(o => [o.nameKey, o.descKey]), ...MODS.flatMap(m => ['m.' + m.id + '.n', 'm.' + m.id + '.d']), ...PASSIVES.flatMap(p => [p.nameKey, p.descKey]), ...FORGES.flatMap(f => [f.nameKey, f.descKey]),
  ...BIOMES.flatMap(b => [b.nameKey, b.introKey]), ...NORMALS.flatMap(e => [e.nameKey, e.abilityKey]), ...ELITES.flatMap(e => [e.nameKey, e.abilityKey]), ...BOSSES.flatMap(b => [b.nameKey, b.tipKey, ...[...b.p1, ...b.p2].map(s => 'sa.' + s.k)]), ...MODES.flatMap(m => [m.nameKey, m.descKey]),
  ...SCENARIOS.flatMap(s => [s.nameKey, s.descKey]), ...ACHIEVEMENTS.map(a => a.textKey), ...ELEMENTS.map(e => 'el.' + e), ...ROLES.map(r => 'role.' + r), ...REACTIONS.flatMap(r => ['r.' + r, 'rd.' + r]), ...DIFFICULTIES.map(d => 'diff.' + d), ...FAMILIES.map(f => 'fam.' + f), ...PASSIVE_FAMILIES.map(f => 'pfam.' + f)
];
export function validate(unlockIds) { // returns a list of problems; empty means the catalogue is sound
  const bad = [], c = counts(); for (const k in EXPECTED) if (c[k] !== EXPECTED[k]) bad.push(`count ${k}: ${c[k]} != ${EXPECTED[k]}`);
  const ids = new Set(), assets = new Set(); for (const k in CATALOG) for (const x of CATALOG[k]) { if (ids.has(x.id)) bad.push('duplicate id ' + x.id); ids.add(x.id); if (x.assetId) { if (assets.has(x.assetId)) bad.push('duplicate asset ' + x.assetId); assets.add(x.assetId); } if (x.unlock && unlockIds && k !== 'scenarios' && !unlockIds.includes(x.unlock)) bad.push(`unlock ${x.id}: ${x.unlock}`); }
  for (const u of UNITS) { if (!TWIST_HANDLERS.includes(u.skillIds[1])) bad.push('twist ' + u.id); if (!EL[u.element].status) bad.push('status ' + u.id); for (const k in u.baseStats) if (!(u.baseStats[k] >= 0)) bad.push('stat ' + u.id + k); }
  for (const o of ORBS) if (!(o.price > 0 && o.mass > 0 && o.radius > 0)) bad.push('orb numbers ' + o.id);
  for (const m of MODS) { if (!MOD_FX.includes(m.fx)) bad.push('module effect ' + m.id); if (!(m.price > 0)) bad.push('module price ' + m.id); for (const t of [1, 2, 3]) if (!isFinite(tierValue(m, t))) bad.push('module tier ' + m.id + t); if (!m.trig) bad.push('module trigger ' + m.id); }
  if (new Set(PASSIVES.map(p => p.fx)).size !== PASSIVES.length) bad.push('passive effects are not unique'); for (const p of PASSIVES) if (!(p.v > 0 && p.max >= 1)) bad.push('passive numbers ' + p.id);
  for (const f of FORGES) { for (const m of f.start) if (!MODS.some(x => x.id === m)) bad.push('forge start ' + f.id); if (f.slots.length !== 8) bad.push('forge slots ' + f.id); if (f.portals.length !== 6 || new Set(f.portals).size !== 6 || f.portals.some(r => !ROLES.includes(r))) bad.push('forge portals ' + f.id); if (f.launch.length < 5) bad.push('forge aim points ' + f.id); }
  for (const b of BIOMES) { if (b.bosses.length !== 2 || b.bosses.some(x => !ENEMY_BY_ID[x] || ENEMY_BY_ID[x].biome !== b.id)) bad.push('biome bosses ' + b.id); if (NORMALS.filter(e => e.biome === b.id).length !== 10) bad.push('biome enemies ' + b.id); if (ELITES.filter(e => e.biome === b.id).length !== 4) bad.push('biome elites ' + b.id); if (b.els.some(e => !EL[e])) bad.push('biome elements ' + b.id); }
  for (const e of [...ELITES, ...BOSSES]) for (const s of e.ability ? [e.ability] : [...e.p1, ...e.p2]) { if (!SKILL_FX.includes(s.k)) bad.push('skill ' + e.id + s.k); if (!(s.cd > 0)) bad.push('cooldown ' + e.id); if (s.id && !ENEMY_BY_ID[s.id]) bad.push('summon ' + e.id); }
  for (const e of NORMALS) if (!NORMAL_FX.includes(e.mod.k)) bad.push('trait ' + e.id);
  for (const s of SCENARIOS) { if (!BIOMES.some(b => b.id === s.biome)) bad.push('scenario biome ' + s.id); if (!GOALS.includes(s.goal.t)) bad.push('scenario goal ' + s.id); if (s.goal.orb && !ORBS.some(o => o.id === s.goal.orb)) bad.push('scenario orb ' + s.id); if (s.goal.r && !REACT_PAIR[s.goal.r]) bad.push('scenario reaction ' + s.id); }
  for (const e of ELEMENTS) if (EL_SYN[e].length !== EL_STEPS.length) bad.push('element bond ' + e); for (const r of ROLES) if (ROLE_SYN[r].v.length !== ROLE_STEPS.length) bad.push('role bond ' + r);
  const base = new Set(allKeys('en')), ph = s => (s.match(/\{\w+\}/g) || []).sort().join(); for (const l of LANGS) { const k = new Set(allKeys(l.id)); for (const x of base) { if (!k.has(x)) bad.push(`text ${l.id}: missing ${x}`); else { const v = rawText(l.id, x); if (!v || !v.trim()) bad.push(`text ${l.id}: empty ${x}`); else if (ph(v) !== ph(rawText('en', x))) bad.push(`text ${l.id}: placeholders ${x}`); } } for (const x of k) if (!base.has(x)) bad.push(`text ${l.id}: extra ${x}`); for (const x of NEEDED_TEXT) if (!k.has(x)) bad.push(`text ${l.id}: needed ${x}`); }
  return bad;
}
