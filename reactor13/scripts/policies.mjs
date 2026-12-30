// Scripted bot policies. They only read public state and issue legal commands; they are not human players.
import { execute } from '../src/core/commands.js';
import { projectAll, previewTrim, reserveCap } from '../src/core/solver.js';
import * as eco from '../src/core/economy.js';
import { objectiveStatus, objectivesMet } from '../src/core/progression.js';
import { contractOf } from '../src/core/contractView.js';
import { newState, newCareer } from '../src/core/state.js';
import { CONTRACTS, contractOrder } from '../src/data/contracts.js';
import { DEFAULT_RINGS } from '../src/data/glyphs.js';

export const POLICIES = {
  // Highest visible output. Vents only at the edge of overload, patches late, ignores combos and stored tools.
  GREEDY: { energy: 1, heatSoft: 88, heatPain: 0.02, dmg: 0.012, res: 0, ventAt: 92, patchAt: 40, order: ['tier', 'out_coil', 'out_amp', 'out_bus', 'out_turbo', 'out_focus'], tools: false },
  // Low heat, shield and integrity first; output second.
  SAFE: { energy: 0.7, heatSoft: 45, heatPain: 0.035, dmg: 0.05, res: 0, ventAt: 60, patchAt: 75, order: ['cool_sink', 'tier', 'out_coil', 'cool_pump', 'prot_plate', 'prot_field', 'out_amp', 'out_bus', 'prot_damp'], tools: false },
  // Values recipes, uses Hold / Trim / Overdrive and buys what feeds them.
  COMBO: { energy: 1, heatSoft: 68, heatPain: 0.03, dmg: 0.03, res: 0.25, ventAt: 78, patchAt: 55, order: ['tier', 'out_coil', 'cool_sink', 'out_amp', 'out_focus', 'out_bus', 'sto_cell', 'ctrl_trim', 'cool_pump', 'ctrl_hold'], tools: true },
};

export function careerFor(contractId, tech = []) {
  const career = newCareer();
  for (const c of CONTRACTS.slice(0, contractOrder(contractId))) career.contracts[c.id] = { cleared: true, medal: 'bronze', score: 60, clears: 1, bestTurns: c.maxPulses, bestEnergy: c.target, telemetryBonus: false, goldBonus: false };
  career.tech = tech;
  career.tutorialDone = true;
  return career;
}

const needOf = (run) => Object.fromEntries(objectiveStatus(run).map((o) => [o.type, o]));

/** Policy value of one projected outcome, in units of "typical pulse output". */
export function valueOf(run, p, out, best) {
  const need = needOf(run);
  const c = contractOf(run);
  const left = c.maxPulses - run.turn;
  if (out.fatal) return -1e6;
  let v = p.energy * (need.energy?.done ? 0.3 : 1) * (out.generated / Math.max(1, best));
  const h = out.after.heat;
  v -= Math.max(0, h - p.heatSoft) * p.heatPain;
  v -= p.dmg * (out.thermalDamage + out.shockDamage) * (out.after.integrity < 45 ? 2 : 1);
  if (h < p.heatSoft && out.heatDelta < 0) v += 0.004 * Math.min(-out.heatDelta, run.heat);
  if (out.resonance) v += p.res;
  if (need.integrity && out.after.integrity < need.integrity.value + 8) v -= 0.06 * (out.thermalDamage + out.shockDamage);
  const urgent = (o) => (o && !o.done ? Math.min(2, 0.35 + (4 * (o.value - o.current)) / Math.max(1, left)) : 0);
  if (out.telemetryGain) v += out.telemetryGain * urgent(need.telemetry);
  if (out.resonance) v += urgent(need.resonances);
  if (out.coolantRoute) v += 0.5 * urgent(need.coolantRoutes);
  const store = (key) => { const o = need[key]; if (o && need.energy?.done) v += 0.5 * (Math.min(o.value, out.after[key]) - Math.min(o.value, run[key])); };
  store('reserve'); store('shield');
  if (p.tools) v += 0.03 * (out.after.reserve - run.reserve);
  if (p === POLICIES.SAFE) v += 0.05 * (out.after.shield - run.shield);
  return v;
}
const pick = (run, p, outs) => {
  const best = Math.max(...outs.map((o) => o.generated));
  const vals = outs.map((o) => valueOf(run, p, o, best));
  const i = vals.indexOf(Math.max(...vals));
  return { i, v: vals[i] };
};

function nextPurchase(run, p) {
  const need = needOf(run);
  const c = contractOf(run);
  const left = c.maxPulses - run.turn;
  const avg = run.turn ? run.generated / run.turn : 5;
  if (run.integrity <= p.patchAt && run.patches < 2 && run.integrity <= run.maxIntegrity - eco.patchAmount(run) && run.energy >= eco.patchCost(run)) return { type: 'PATCH' };
  if (need.moduleRanks && !need.moduleRanks.done) {
    const cheap = eco.availableModules(run).filter((m) => ['out_coil', 'out_bus', 'cool_sink', 'out_amp', 'cool_pump'].includes(m.id)).map((m) => ({ m, cost: eco.moduleCost(run, m.id) })).filter((x) => x.cost !== null).sort((a, b) => a.cost - b.cost)[0];
    if (cheap && run.energy >= cheap.cost && (cheap.cost < avg * 2 || left < 12)) return { type: 'BUY_MODULE', id: cheap.m.id };
  }
  for (const key of p.order) {
    if (key === 'tier') {
      const cost = eco.tierCost(run);
      if (cost === null) continue;
      if (run.energy >= cost) return { type: 'BUY_TIER' };
      if (cost < avg * 6 + run.energy) { // saving for the tier: only trivial purchases allowed meanwhile
        const cheap = eco.availableModules(run).find((m) => p.order.includes(m.id) && (eco.moduleCost(run, m.id) ?? Infinity) <= run.energy * 0.25);
        return cheap ? { type: 'BUY_MODULE', id: cheap.id } : null;
      }
      continue;
    }
    if (!eco.moduleUnlocked(run, key)) continue;
    const cost = eco.moduleCost(run, key);
    if (cost !== null && run.energy >= cost && cost < avg * Math.max(2, left * 0.6)) return { type: 'BUY_MODULE', id: key };
  }
  return null;
}

/** Plays one contract. Returns the final run. */
export function playContract({ contractId, seed, policy, tech = [], onStep }) {
  const s = newState();
  s.career = careerFor(contractId, tech);
  return playState(s, { contractId, seed, policy, onStep }).run;
}
/** Same bot on an existing save state. `until(state)` may stop it mid-contract. Returns the new state. */
export function playState(start, { contractId, seed, policy, onStep, until }) {
  const p = POLICIES[policy];
  let s = start;
  const go = (cmd) => {
    const r = execute(s, cmd);
    if (!r.ok) throw new Error(`${contractId} ${policy} seed ${seed}: ${cmd.type} -> ${r.error}`);
    s = r.state;
    onStep?.(s, cmd);
  };
  go({ type: 'NEW_RUN', contractId, seed });
  for (let guard = 0; guard < 2000 && s.run.phase !== 'RESULT' && !until?.(s); guard += 1) {
    if (objectivesMet(s.run)) { go({ type: 'FINISH' }); break; }
    for (let b = 0; b < 20; b += 1) {
      const buy = nextPurchase(s.run, p);
      if (!buy) break;
      go(buy);
    }
    const run = s.run;
    if (run.ventCd === 0 && run.heat >= p.ventAt) go({ type: 'VENT' });
    if (p.tools) {
      const need = needOf(run);
      const keep = need.reserve ? need.reserve.value : 0;
      if (eco.toolUnlocked(run, 'boost') && s.run.reserve - keep >= 8 && s.run.heat < 70) go({ type: 'BOOST' });
      else if (eco.toolUnlocked(run, 'hold') && s.run.reserve - keep >= reserveCap(run) - 2) go({ type: 'HOLD', ring: 0 });
    }
    go({ type: 'SCAN' });
    if (until?.(s)) break;
    let choice = pick(s.run, p, projectAll(s.run));
    const needTrim = needOf(s.run).trims;
    if (eco.toolUnlocked(s.run, 'trim') && s.run.reserve >= eco.trimCost(s.run) && (p.tools || (needTrim && !needTrim.done))) {
      let bestTrim = null;
      for (let ring = 0; ring < 3; ring += 1) for (const dir of [1, -1]) {
        const t = pick(s.run, p, previewTrim(s.run, ring, dir));
        if (!bestTrim || t.v > bestTrim.v) bestTrim = { ...t, ring, dir };
      }
      if (bestTrim.v > choice.v + 0.25 || (needTrim && !needTrim.done)) {
        go({ type: 'TRIM', ring: bestTrim.ring, dir: bestTrim.dir });
        choice = pick(s.run, p, projectAll(s.run));
      }
    }
    go({ type: 'COMMIT_GATE', gate: choice.i });
  }
  return s;
}
export { DEFAULT_RINGS };
