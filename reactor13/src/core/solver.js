// The only place dispatch math exists. `projectTriple` is pure: previews and commits both call it.
import { GLYPHS, GATES, SECTORS } from '../data/glyphs.js';
import { findResonance } from '../data/resonances.js';
import { MODULES, HOT_THRESHOLD } from '../data/modules.js';
import { BLUEPRINT_BY_ID } from '../data/blueprints.js';
import { RULES, tierFactor } from '../data/tiers.js';
import { contractOf } from './contractView.js';
import { activeIncident } from './incidents.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const mod8 = (n) => ((n % SECTORS) + SECTORS) % SECTORS;

/** Glyph read at physical sector `gate` (GDD 4.1). */
export const readTile = (ring, gate) => ring.tiles[mod8(gate - ring.offset)];
export const readGate = (rings, gateIndex) => rings.map((ring) => readTile(ring, GATES[gateIndex]));

/** Sum of a numeric technology stat over owned blueprint nodes. */
export function techSum(tech, stat) {
  let sum = 0;
  for (const id of tech) sum += BLUEPRINT_BY_ID[id].mod?.[stat] ?? 0;
  return Math.round(sum * 100) / 100;
}
export const hasFlag = (tech, flag) => tech.some((id) => BLUEPRINT_BY_ID[id].flag === flag);

export function reserveCap(run) {
  const cap = RULES.reserveCap + 4 * (run.ranks.sto_cap ?? 0);
  return Math.floor(cap * (contractOf(run).mod.reserveCapMult ?? 1));
}
export function shieldCap(run) {
  const { mod } = contractOf(run);
  const cap = RULES.shieldCap + 2 * (run.ranks.prot_plate ?? 0);
  return mod.shieldCap ? Math.max(mod.shieldCapMin, cap + mod.shieldCap) : cap;
}

/** Additional contract heat for the current dispatch (stress test ramps up). */
export function contractHeat(run) {
  const c = contractOf(run);
  return c.heat + (c.heatRampEvery ? Math.floor(run.turn / c.heatRampEvery) : 0);
}

function moduleBonuses(run, triple, resonance) {
  const has = (g) => triple.includes(g);
  const met = {
    undefined: true, P: has('P'), A: has('A'), C: has('C'), B: has('B'), T: has('T'), S: has('S'), X: has('X'),
    XC: has('X') && has('C'), resonance: Boolean(resonance), hot: run.heat >= HOT_THRESHOLD,
  };
  const sum = { flat: 0, amp: 0, cooling: 0, heat: 0, reserve: 0, shield: 0, telemetry: 0, damper: 0 };
  for (const def of MODULES) {
    const rank = run.ranks[def.id];
    if (!rank || !met[def.when]) continue;
    if (def.stat in sum) sum[def.stat] += def.per * rank;
    if (def.heatPer) sum.heat += def.heatPer * rank;
  }
  return sum;
}

/**
 * Projects the complete result of dispatching `triple` from `run`.
 * Never mutates `run`, never reads or advances the RNG.
 */
export function projectTriple(run, triple) {
  const n = { P: 0, A: 0, C: 0, B: 0, T: 0, S: 0, X: 0 };
  for (const g of triple) n[g] += 1;
  const contract = contractOf(run);
  const res = findResonance(triple);
  const R = res ?? { flat: 0, amp: 0, heat: 0, reserve: 0, shield: 0, telemetry: 0 };
  const inc = activeIncident(run);
  const M = moduleBonuses(run, triple, res);
  const passiveTelemetry = !contract.mod.noPassiveTelemetry;

  // 1. Energy: every amp bonus adds, every multiplier applies once, floor once.
  const flatBonus = M.flat + techSum(run.tech, 'flat');
  const baseEnergy = 1 + GLYPHS.P.energy * n.P + GLYPHS.X.energy * n.X + flatBonus + R.flat;
  const boostAmp = run.boost ? RULES.boostAmp : 0;
  const ampBonus = M.amp + techSum(run.tech, 'amp');
  // Rounded to 1e-6 so binary fractions such as 0.15 + 0.1 cannot push a whole product under its floor.
  const amp = Math.max(0, Math.round((1 + GLYPHS.A.amp * n.A + ampBonus + R.amp + boostAmp) * 1e6) / 1e6);
  const mult = {
    tier: tierFactor(run.tier),
    environment: contract.envMult * (inc?.loadMult ?? 1),
    damage: run.integrity < RULES.lowIntegrity ? RULES.lowIntegrityMult : 1,
    vent: run.vent ? RULES.ventMult : 1,
  };
  const product = Math.round(baseEnergy * amp * mult.environment * mult.damage * mult.vent * 1e6) / 1e6;
  const generated = Math.min(RULES.energyCap, Math.max(1, Math.floor(Math.round(product * mult.tier * 1e4) / 1e4)));

  // 2. Heat and thermal overload.
  const echo = Boolean(inc?.echo && n.X > 0);
  const cooling = M.cooling + techSum(run.tech, 'cooling') - (inc?.coolingLoss ?? 0);
  const boostHeat = run.boost ? RULES.boostHeat : 0;
  const heatParts = {
    base: RULES.baseHeat, glyphs: n.P + 2 * n.A + 3 * n.X - 5 * n.C, cooling: -cooling, resonance: R.heat,
    boost: boostHeat, modules: M.heat, contract: contractHeat(run), echo: echo ? inc.echoHeat : 0,
  };
  const heatDelta = Object.values(heatParts).reduce((a, b) => a + b, 0);
  let heat = clamp(run.heat + heatDelta, 0, RULES.heatMax);
  const heatBeforeOverload = heat;
  let integrity = run.integrity;
  let thermalDamage = 0;
  const overload = () => {
    if (thermalDamage || heat < RULES.heatCritical) return;
    thermalDamage = RULES.overheatBaseDamage + Math.floor((heat - RULES.heatCritical) / 5);
    integrity = Math.max(0, integrity - thermalDamage);
    heat = RULES.heatAfterOverheat;
  };
  overload();

  // 3. Stored resources. Shield gained by this route protects against this dispatch's shock.
  const rCap = reserveCap(run);
  const sCap = shieldCap(run);
  const reserveGain = GLYPHS.B.reserve * n.B + M.reserve + R.reserve;
  const shieldGain = GLYPHS.S.shield * n.S + M.shield + R.shield;
  let reserve = clamp(run.reserve + reserveGain, 0, rCap);
  let shield = clamp(run.shield + shieldGain, 0, sCap);

  // 4. Telemetry.
  let bonusT = 0;
  if (passiveTelemetry) {
    bonusT = M.telemetry;
    if (res && !run.counters.resonances && hasFlag(run.tech, 'signalMemory')) bonusT += 1;
    if (res && (n.X || n.C) && hasFlag(run.tech, 'advancedDiagnostics')) bonusT += 1;
  }
  const telemetryGain = Math.max(0, n.T + R.telemetry + bonusT + (echo ? inc.echoTelemetry : 0) - (inc?.telemetryLoss ?? 0));

  // 5. Post-dispatch incident: shock, then heat, then drain.
  let shock = 0;
  let absorbed = 0;
  let shockDamage = 0;
  if (inc?.shock) {
    shock = Math.max(0, inc.shock - M.damper);
    absorbed = Math.min(shield, shock);
    shield -= absorbed;
    shockDamage = shock - absorbed;
    integrity = Math.max(0, integrity - shockDamage);
  }
  if (inc?.heat) {
    heat = clamp(heat + inc.heat, 0, RULES.heatMax);
    overload();
  }
  const drained = inc?.drain ? Math.min(reserve, inc.drain) : 0;
  reserve -= drained;

  return {
    triple: [...triple], resonance: res?.id ?? null, incident: inc?.id ?? null, incidentEffect: inc?.effectId ?? inc?.id ?? null,
    baseEnergy, amp, mult, generated,
    ampParts: { glyphs: GLYPHS.A.amp * n.A, bonus: ampBonus, resonance: R.amp, boost: boostAmp },
    flatParts: { base: 1, glyphs: 4 * n.P + 2 * n.X, bonus: flatBonus, resonance: R.flat },
    heatParts, heatDelta, heatBeforeOverload, incidentHeat: inc?.heat ?? 0, thermalDamage,
    reserveGain, shieldGain, telemetryGain, shock, absorbed, shockDamage, drained,
    coolantRoute: n.C > 0,
    fatal: integrity <= 0,
    after: {
      energy: Math.min(RULES.energyCap, run.energy + generated),
      generated: Math.min(RULES.energyCap, run.generated + generated),
      heat, integrity, reserve, shield, telemetry: run.telemetry + telemetryGain,
    },
  };
}
export const projectGate = (run, gateIndex) => projectTriple(run, readGate(run.rings, gateIndex));
export const projectAll = (run) => GATES.map((_, i) => projectGate(run, i));

/** Rings after a hypothetical one-sector trim. Used by the trim preview and by the TRIM command. */
export const trimmedRings = (rings, ring, dir) => rings.map((r, i) => (i === ring ? { ...r, offset: mod8(r.offset + dir) } : r));
export const previewTrim = (run, ring, dir) => projectAll({ ...run, rings: trimmedRings(run.rings, ring, dir) });
