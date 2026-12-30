// Registry validation. Returns a list of problems; empty means valid.
import { GLYPHS, GLYPH_CODES, DEFAULT_RINGS, SECTORS, GATES } from '../data/glyphs.js';
import { RESONANCES } from '../data/resonances.js';
import { MODULES, MODULE_BY_ID, MODULE_BRANCHES } from '../data/modules.js';
import { CONTRACTS, CONTRACT_IDS, OBJECTIVE_TYPES } from '../data/contracts.js';
import { BLUEPRINTS, BLUEPRINT_BY_ID } from '../data/blueprints.js';
import { INCIDENTS, INCIDENT_BY_CODE } from '../data/incidents.js';
import { MODIFIERS } from '../data/modifiers.js';
import { ACHIEVEMENTS } from '../data/achievements.js';
import { RULES, TIER_FACTORS } from '../data/tiers.js';
import { ringsValid } from './economy.js';

export const EXPECTED_COUNTS = Object.freeze({ glyphs: 7, resonances: 14, modules: 24, contracts: 18, blueprints: 32, incidents: 10, tiers: 8, modifiers: 8, achievements: 24 });
export function registryCounts() {
  return { glyphs: GLYPH_CODES.length, resonances: RESONANCES.length, modules: MODULES.length, contracts: CONTRACTS.length, blueprints: BLUEPRINTS.length, incidents: INCIDENTS.length, tiers: TIER_FACTORS.length, modifiers: MODIFIERS.length, achievements: ACHIEVEMENTS.length };
}
export function validateRegistries() {
  const bad = [];
  const check = (cond, msg) => { if (!cond) bad.push(msg); };
  const counts = registryCounts();
  for (const [k, v] of Object.entries(EXPECTED_COUNTS)) check(counts[k] === v, `${k}: expected ${v}, found ${counts[k]}`);
  const unique = (list, name) => check(new Set(list).size === list.length, `duplicate id in ${name}`);
  for (const [name, list] of Object.entries({ RESONANCES, MODULES, CONTRACTS, BLUEPRINTS, INCIDENTS, MODIFIERS, ACHIEVEMENTS })) unique(list.map((x) => x.id), name);
  unique(RESONANCES.map((r) => r.triple.join('')), 'resonance triples');
  check(DEFAULT_RINGS.every((r) => r.length === SECTORS && r.every((g) => Object.hasOwn(GLYPHS, g))), 'ring layout');
  check(ringsValid(DEFAULT_RINGS), 'ring layout has softlock risk');
  check(GATES.join() === '0,3,6', 'gates');
  for (const r of RESONANCES) check(r.triple.length === 3 && r.triple.every((g) => Object.hasOwn(GLYPHS, g)), `resonance ${r.id} glyphs`);
  for (const m of MODULES) {
    check(CONTRACT_IDS.includes(m.unlock), `module ${m.id} unlock`);
    check(MODULE_BRANCHES.includes(m.branch), `module ${m.id} branch`);
    check(m.base > 0 && m.growth > 1 && m.max >= 1 && m.max <= 3 && m.per > 0, `module ${m.id} numbers`);
  }
  CONTRACTS.forEach((c, k) => {
    check(c.minPulses < c.maxPulses && c.target > 0 && c.startTier <= c.maxTier && c.maxTier <= TIER_FACTORS.length, `${c.id} limits`);
    const at = c.incidents.map((e) => e.at);
    check(new Set(at).size === at.length && at.every((n) => n >= 1 && n <= c.maxPulses), `${c.id} incident indices`);
    check(c.incidents.every((e) => INCIDENT_BY_CODE[e.code] && (e.code !== 'Y' || e.stage in INCIDENT_BY_CODE.Y.stages)), `${c.id} incident codes`);
    for (const o of c.objectives) {
      check(OBJECTIVE_TYPES.includes(o.type), `${c.id} objective type`);
      if (o.type === 'trims') check(c.chapter >= RULES.toolChapter.trim, `${c.id} needs Trim before it unlocks`);
      if (o.type === 'reserve') check(o.value <= RULES.reserveCap, `${c.id} reserve above base cap`);
      if (o.type === 'shield') check(o.value <= RULES.shieldCap, `${c.id} shield above base cap`);
      if (o.type === 'integrity') check(o.value <= RULES.baseIntegrity, `${c.id} integrity above base`);
      if (o.type === 'moduleRanks') check(MODULES.filter((m) => CONTRACT_IDS.indexOf(m.unlock) <= k).reduce((a, m) => a + m.max, 0) >= o.value, `${c.id} ranks unavailable`);
    }
  });
  for (const n of BLUEPRINTS) {
    check(!n.requires || BLUEPRINT_BY_ID[n.requires], `${n.id} prerequisite`);
    check(n.cost >= 1 && n.cost <= 4, `${n.id} cost`);
    check(Boolean(n.permit) + Boolean(n.mod) + Boolean(n.flag) === 1, `${n.id} effect`);
    if (n.permit) check(MODULE_BY_ID[n.permit], `${n.id} permit`);
  }
  unique(BLUEPRINTS.filter((n) => n.permit).map((n) => n.permit), 'blueprint permits');
  return bad;
}
