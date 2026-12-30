// Transactional command reducer. execute(state, cmd) returns a NEW state plus presentation events, or an error and the untouched state.
import { GATES, NOISE_STEPS, RING_IDS, SECTORS, STEPS, GLYPHS } from '../data/glyphs.js';
import { MODULE_BY_ID } from '../data/modules.js';
import { BLUEPRINT_BY_ID } from '../data/blueprints.js';
import { CONTRACT_BY_ID } from '../data/contracts.js';
import { MODIFIER_BY_ID } from '../data/modifiers.js';
import { ENDINGS } from '../data/achievements.js';
import { RULES } from '../data/tiers.js';
import { contractOf } from './contractView.js';
import { activeIncident } from './incidents.js';
import { isRngState, nextInt } from './prng.js';
import { projectGate, reserveCap, shieldCap, trimmedRings } from './solver.js';
import * as eco from './economy.js';
import * as prog from './progression.js';
import { createRun, newCareer, defaultSettings } from './state.js';

class Illegal extends Error {
  constructor(code, params = {}) { super(code); this.code = code; this.params = params; }
}
const need = (cond, code, params) => { if (!cond) throw new Illegal(code, params); };
const isIndex = (v, n) => Number.isInteger(v) && v >= 0 && v < n;

function requireRun(s, phase) {
  need(s.run, 'noRun');
  need(s.run.phase !== 'RESULT', 'runOver');
  if (phase) need(s.run.phase === phase, phase === 'PREP' ? 'needPrep' : 'needSelect');
  return s.run;
}
function payEnergy(run, cost) {
  need(run.energy >= cost, 'needEnergy', { need: cost, have: run.energy });
  run.energy -= cost;
}
function payReserve(run, cost) {
  need(run.reserve >= cost, 'needReserve', { need: cost, have: run.reserve });
  run.reserve -= cost;
}

function startRun(s, opts, ev) {
  need(isRngState(opts.seed), 'badSeed');
  s.run = createRun({ ...opts, tech: s.career.tech, access: Math.max(prog.highestUnlocked(s.career), createAccess(opts.contractId)) });
  s.career.stats.runs += 1;
  ev.push({ type: 'runStart', contractId: opts.contractId });
}
const createAccess = (id) => createRun({ contractId: id, seed: 1 }).access;

function settle(s, success, reason, ev) {
  const { run, career } = s;
  run.phase = 'RESULT';
  const stress = run.mode === 'stress';
  const base = { success, reason, turn: run.turn, objectives: prog.objectiveStatus(run) };
  if (stress) {
    const record = run.generated > career.stress.best;
    if (record) career.stress = { best: run.generated, pulses: run.turn };
    run.result = { ...base, medal: null, score: 0, parts: null, bp: 0, bpParts: [], logs: [], record, stress: true };
  } else if (success) {
    const m = prog.medalScore(run);
    const reward = prog.rewardFor(career, run, m.medal);
    const firstClear = run.mode === 'career' && !career.contracts[run.contractId]?.cleared;
    let record = false;
    if (run.mode === 'career') {
      const old = career.contracts[run.contractId] ?? { cleared: false, medal: null, score: 0, clears: 0, bestTurns: null, bestEnergy: 0, telemetryBonus: false, goldBonus: false };
      record = !firstClear && m.score > old.score;
      const rec = { ...old, clears: old.clears + 1, score: Math.max(old.score, m.score), bestEnergy: Math.max(old.bestEnergy, run.generated), bestTurns: old.bestTurns ? Math.min(old.bestTurns, run.turn) : run.turn };
      if (prog.medalRank(m.medal) > prog.medalRank(old.medal)) rec.medal = m.medal;
      for (const p of reward.parts) rec[p.flag] = true;
      career.contracts[run.contractId] = rec;
      career.bp += reward.bp;
      career.bpEarned += reward.bp;
    } else {
      const key = `${run.contractId}|${run.modifier}`;
      const old = career.mastery[key];
      record = !old || m.score > old.score;
      if (record) career.mastery[key] = { score: m.score, medal: m.medal, seed: run.seed, turns: run.turn, energy: run.generated };
    }
    const logs = firstClear ? prog.logsFor(run.contractId) : [];
    career.logs.push(...logs);
    run.result = { ...base, ...m, bp: reward.bp, bpParts: reward.parts, logs, firstClear, record, district: firstClear && run.contractId.endsWith('C'), endingPending: run.contractId === 'C6C' };
  } else {
    run.result = { ...base, medal: null, score: 0, parts: null, bp: 0, bpParts: [], logs: [], tip: failureTip(run) };
  }
  career.stats[success ? 'wins' : 'losses'] += 1;
  if (run.tutorial) career.tutorialDone = true;
  ev.push({ type: 'result', success, district: Boolean(run.result.district) });
}
function failureTip(run) {
  const k = run.counters;
  if (run.integrity <= 0) return k.thermalDamage >= k.shockDamage ? 'thermal' : 'shock';
  const missing = prog.objectiveStatus(run).filter((o) => !o.done && o.type !== 'pulses');
  if (missing[0]?.type !== 'energy') return 'objective';
  if (run.tier < contractOf(run).maxTier) return 'tier';
  return k.resonances < 3 ? 'resonance' : 'energy';
}

const HANDLERS = {
  NEW_RUN(s, c, ev) {
    need(CONTRACT_BY_ID[c.contractId] && c.contractId !== 'STRESS', 'badContract');
    need(prog.isUnlocked(s.career, c.contractId), 'contractLocked');
    startRun(s, { contractId: c.contractId, seed: c.seed, tutorial: Boolean(c.tutorial) && c.contractId === 'C1A' }, ev);
  },
  START_MASTERY(s, c, ev) {
    need(prog.campaignComplete(s.career), 'needCampaign');
    if (c.stress) { startRun(s, { contractId: 'STRESS', seed: c.seed, mode: 'stress' }, ev); return; }
    need(CONTRACT_BY_ID[c.contractId] && c.contractId !== 'STRESS', 'badContract');
    need(MODIFIER_BY_ID[c.modifier], 'badModifier');
    need(prog.modifierAvailable(s.career, c.contractId, c.modifier), 'modifierUnavailable');
    startRun(s, { contractId: c.contractId, seed: c.seed, mode: 'mastery', modifier: c.modifier }, ev);
  },
  RESTART(s, c, ev) {
    need(s.run, 'noRun');
    const { contractId, mode, modifier, tutorial } = s.run;
    startRun(s, { contractId, mode, modifier, tutorial: tutorial && s.run.phase !== 'RESULT', seed: c.seed ?? s.run.seed }, ev);
  },
  ABANDON(s) {
    need(s.run, 'noRun');
    s.run = null;
  },
  SCAN(s, c, ev) {
    const run = requireRun(s, 'PREP');
    const steps = activeIncident(run)?.noise ? NOISE_STEPS : STEPS;
    const held = run.held?.ring ?? -1;
    const moved = run.rings.map((ring, i) => {
      // A held ring still consumes its draw, so Hold never changes what the other rings do.
      const [k, next] = nextInt(run.rng, steps.length);
      run.rng = next;
      if (i === held) return 0;
      ring.offset = (ring.offset + steps[k] + SECTORS) % SECTORS;
      return steps[k];
    });
    run.held = null;
    run.trimUsed = false;
    run.phase = 'SELECT';
    ev.push({ type: 'scan', steps: moved, held });
  },
  TRIM(s, c, ev) {
    const run = requireRun(s, 'SELECT');
    need(eco.toolUnlocked(run, 'trim'), 'toolLocked');
    need(isIndex(c.ring, 3) && (c.dir === 1 || c.dir === -1), 'badIndex');
    need(!run.trimUsed, 'trimUsed');
    payReserve(run, eco.trimCost(run));
    run.rings = trimmedRings(run.rings, c.ring, c.dir);
    run.trimUsed = true;
    run.counters.trims += 1;
    ev.push({ type: 'trim', ring: c.ring, dir: c.dir });
  },
  COMMIT_GATE(s, c, ev) {
    const run = requireRun(s, 'SELECT');
    need(isIndex(c.gate, GATES.length), 'badIndex');
    const out = projectGate(run, c.gate);
    const st = s.career.stats;
    Object.assign(run, out.after);
    run.turn += 1;
    run.boost = false;
    run.vent = false;
    run.ventCd = Math.max(0, run.ventCd - 1);
    run.phase = 'PREP';
    const k = run.counters;
    if (out.coolantRoute) { k.coolantRoutes += 1; st.coolantRoutes += 1; }
    if (out.resonance) {
      k.resonances += 1;
      run.seen[out.resonance] = (run.seen[out.resonance] ?? 0) + 1;
      st.resonances[out.resonance] = (st.resonances[out.resonance] ?? 0) + 1;
    }
    if (out.thermalDamage) { k.overheats += 1; st.overheats += 1; }
    k.thermalDamage += out.thermalDamage;
    k.shockDamage += out.shockDamage;
    k.peakPulse = Math.max(k.peakPulse, out.generated);
    k.peakHeat = Math.max(k.peakHeat, out.heatBeforeOverload, out.after.heat);
    st.pulses += 1;
    st.energy = Math.min(Number.MAX_SAFE_INTEGER, st.energy + out.generated);
    st.peakPulse = Math.max(st.peakPulse, out.generated);
    run.last = { gate: c.gate, ...out };
    run.history.push(out.generated);
    run.heatHistory.push(out.after.heat);
    ev.push({ type: 'dispatch', gate: c.gate, outcome: out });
    if (run.integrity <= 0) settle(s, false, 'integrity', ev);
    else if (run.turn >= contractOf(run).maxPulses) {
      const ok = prog.objectivesMet(run);
      settle(s, ok, ok ? 'complete' : 'pulses', ev);
    } else if (prog.objectivesMet(run) && !run.metAnnounced) {
      run.metAnnounced = true;
      ev.push({ type: 'objectivesMet' });
    }
  },
  FINISH(s, c, ev) {
    const run = requireRun(s, 'PREP');
    need(prog.objectivesMet(run), 'objectivesOpen');
    settle(s, true, 'complete', ev);
  },
  HOLD(s, c, ev) {
    const run = requireRun(s, 'PREP');
    need(eco.toolUnlocked(run, 'hold'), 'toolLocked');
    need(isIndex(c.ring, 3), 'badIndex');
    need(!run.held, 'holdActive');
    const cost = eco.holdCost(run);
    payReserve(run, cost);
    run.held = { ring: c.ring, cost };
    run.counters.holds += 1;
    ev.push({ type: 'hold', ring: c.ring });
  },
  UNHOLD(s, c, ev) {
    const run = requireRun(s, 'PREP');
    need(run.held, 'noHold');
    run.reserve = Math.min(reserveCap(run), run.reserve + run.held.cost);
    run.held = null;
    run.counters.holds -= 1;
    ev.push({ type: 'unhold' });
  },
  BOOST(s, c, ev) {
    const run = requireRun(s, 'PREP');
    need(eco.toolUnlocked(run, 'boost'), 'toolLocked');
    need(!run.boost, 'boostActive');
    payReserve(run, RULES.boostCost);
    run.boost = true;
    run.counters.boosts += 1;
    ev.push({ type: 'boost' });
  },
  VENT(s, c, ev) {
    const run = requireRun(s, 'PREP');
    need(run.ventCd === 0, 'ventCooldown', { n: run.ventCd });
    need(run.heat > 0, 'heatZero');
    const removed = Math.min(run.heat, eco.ventAmount(run));
    run.heat -= removed;
    run.vent = true;
    run.ventCd = RULES.ventCooldown;
    run.counters.vents += 1;
    ev.push({ type: 'vent', removed });
  },
  PATCH(s, c, ev) {
    const run = requireRun(s, 'PREP');
    need(run.patches < RULES.patchMax, 'patchMax');
    need(run.integrity < run.maxIntegrity, 'integrityFull');
    payEnergy(run, eco.patchCost(run));
    const before = run.integrity;
    run.integrity = Math.min(run.maxIntegrity, run.integrity + eco.patchAmount(run));
    run.patches += 1;
    ev.push({ type: 'patch', restored: run.integrity - before });
  },
  BUY_MODULE(s, c, ev) {
    const run = requireRun(s, 'PREP');
    need(MODULE_BY_ID[c.id], 'badIndex');
    need(eco.moduleUnlocked(run, c.id), 'moduleLocked', { contract: MODULE_BY_ID[c.id].unlock });
    const cost = eco.moduleCost(run, c.id);
    need(cost !== null, 'rankMax');
    payEnergy(run, cost);
    run.ranks[c.id] = (run.ranks[c.id] ?? 0) + 1;
    run.counters.ranksBought += 1;
    run.counters.firstBuyTurn ??= run.turn;
    run.shield = Math.min(run.shield, shieldCap(run));
    s.career.stats.modules += 1;
    ev.push({ type: 'module', id: c.id, rank: run.ranks[c.id] });
  },
  BUY_TIER(s, c, ev) {
    const run = requireRun(s, 'PREP');
    const cost = eco.tierCost(run);
    need(cost !== null, 'tierMax');
    payEnergy(run, cost);
    run.tier += 1;
    run.counters.tierUps += 1;
    run.tierTurns.push(run.turn);
    s.career.stats.tiers += 1;
    ev.push({ type: 'tier', tier: run.tier });
  },
  FIT_GLYPH(s, c, ev) {
    const run = requireRun(s, 'PREP');
    need(eco.toolUnlocked(run, 'fit'), 'toolLocked');
    need(isIndex(c.ring, 3) && isIndex(c.index, SECTORS) && Object.hasOwn(GLYPHS, c.glyph), 'badIndex');
    need(eco.fittableGlyphs(run).includes(c.glyph), 'glyphLocked');
    const ring = run.rings[c.ring];
    need(ring.fits < eco.fitCap(run), 'fitMax');
    need(ring.tiles[c.index] !== c.glyph, 'sameGlyph');
    const sets = run.rings.map((r, i) => (i === c.ring ? r.tiles.map((t, k) => (k === c.index ? c.glyph : t)) : r.tiles));
    need(eco.ringsValid(sets), 'ringInvalid');
    payEnergy(run, eco.fitCost(run, c.ring));
    ring.tiles = sets[c.ring];
    ring.fits += 1;
    run.counters.fits += 1;
    ev.push({ type: 'fit', ring: c.ring, index: c.index, glyph: c.glyph, id: RING_IDS[c.ring] });
  },
  UNLOCK_BLUEPRINT(s, c, ev) {
    const node = BLUEPRINT_BY_ID[c.id];
    need(node, 'badIndex');
    const st = prog.blueprintStatus(s.career, c.id);
    need(st !== 'owned', 'nodeOwned');
    need(st !== 'noClear', 'needFirstClear');
    need(st !== 'requires', 'needNode', { node: node.requires });
    need(st === 'available', 'needBp', { need: node.cost, have: s.career.bp });
    s.career.bp -= node.cost;
    s.career.tech.push(c.id);
    ev.push({ type: 'blueprint', id: c.id });
  },
  CHOOSE_ENDING(s, c, ev) {
    need(s.run?.result?.endingPending, 'noEnding');
    need(ENDINGS.includes(c.ending), 'badIndex');
    s.run.result.endingPending = false;
    s.run.result.ending = c.ending;
    if (!s.career.endings.includes(c.ending)) s.career.endings.push(c.ending);
    ev.push({ type: 'ending', ending: c.ending });
  },
  READ_LOG(s, c) {
    need(s.career.logs.includes(c.id), 'badIndex');
    if (!s.career.logsRead.includes(c.id)) s.career.logsRead.push(c.id);
  },
  END_TUTORIAL(s) {
    s.career.tutorialDone = true;
    if (s.run) s.run.tutorial = false;
  },
  REPLAY_TUTORIAL(s) {
    need(!s.run || s.run.phase === 'RESULT', 'runActive');
    s.career.tutorialDone = false;
  },
  NEW_CAREER(s) {
    s.career = newCareer();
    s.run = null;
  },
  SET_SETTINGS(s, c) {
    const known = defaultSettings();
    for (const [k, v] of Object.entries(c.patch ?? {})) {
      need(Object.hasOwn(known, k) && typeof v === typeof known[k], 'badSetting', { k });
      s.settings[k] = v;
    }
  },
};
export const COMMAND_TYPES = Object.freeze(Object.keys(HANDLERS));

function grantAchievements(s, ev) {
  const { career, run } = s;
  const got = new Set(career.achievements);
  const want = [];
  for (let ch = 1; ch <= 6; ch += 1) if (prog.chapterCleared(career, ch)) want.push(`restore_${ch}`);
  for (const ch of prog.goldChapters(career)) want.push(`gold_${ch}`);
  if (Object.keys(career.stats.resonances).length) want.push('first_resonance');
  if (run?.counters.vents) want.push('first_vent');
  if (ev.some((e) => e.type === 'scan' && e.held >= 0)) want.push('first_hold');
  if (run?.counters.trims) want.push('first_trim');
  if (career.stats.tiers) want.push('first_tier');
  if (run?.patches) want.push('first_patch');
  if (career.stats.peakPulse >= 1e4) want.push('ten_thousand');
  if (career.stats.peakPulse >= 1e6) want.push('million_pulse');
  for (const e of career.endings) want.push(`ending_${e}`);
  if (prog.campaignComplete(career)) want.push('career_complete');
  for (const id of want) if (!got.has(id)) { career.achievements.push(id); ev.push({ type: 'achievement', id }); }
}

/**
 * @param {object} state full game state
 * @param {{type:string, rev?:number}} cmd `rev`, when given, must equal the run revision the player saw (stale input is rejected)
 */
export function execute(state, cmd) {
  const handler = Object.hasOwn(HANDLERS, cmd?.type ?? '') ? HANDLERS[cmd.type] : null;
  if (!handler) return { ok: false, state, error: 'unknownCommand', params: {}, events: [] };
  if (cmd.rev !== undefined && state.run && cmd.rev !== state.run.rev) return { ok: false, state, error: 'stale', params: {}, events: [] };
  const next = structuredClone(state);
  const events = [];
  try {
    handler(next, cmd, events);
  } catch (e) {
    if (e instanceof Illegal) return { ok: false, state, error: e.code, params: e.params, events: [] };
    throw e;
  }
  if (next.run) next.run.rev = (state.run?.rev ?? 0) + 1;
  grantAchievements(next, events);
  return { ok: true, state: next, events };
}
