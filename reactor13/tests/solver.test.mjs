import test from 'node:test';
import assert from 'node:assert/strict';
import { projectTriple, projectGate, projectAll, readGate, previewTrim, reserveCap, shieldCap } from '../src/core/solver.js';
import { execute } from '../src/core/commands.js';
import { RESONANCES, findResonance } from '../src/data/resonances.js';
import { GLYPH_CODES, GATES } from '../src/data/glyphs.js';
import { BLUEPRINTS } from '../src/data/blueprints.js';
import { runWith, stateIn, ok } from './helpers.mjs';

const T = (s) => s.split('');
const go = (triple, over, opts) => projectTriple(runWith(over, opts), T(triple));
// Dispatch 8 of C1A carries a Heat Wave, dispatch 14 a Grid Surge.
const HEATWAVE = 7; const SURGE = 13;

test('S01 GDD reference: P,P,C is 9 Energy and zero heat', () => {
  const o = go('PPC'); assert.equal(o.generated, 9); assert.equal(o.heatDelta, 0); assert.equal(o.resonance, null);
});
test('S02 GDD reference: P,A,C is 6 Energy, +1 heat, no resonance', () => {
  const o = go('PAC'); assert.equal(o.generated, 6); assert.equal(o.heatDelta, 1); assert.equal(o.resonance, null);
});
test('S03 recipes are ordered: P,C,A is Clean Drive, other orders are not', () => {
  assert.equal(go('PCA').resonance, 'clean_drive');
  for (const t of ['PAC', 'CPA', 'CAP', 'APC', 'ACP']) assert.equal(go(t).resonance, null);
});
test('S04 each of the 14 recipes applies its exact numbers', () => {
  for (const r of RESONANCES) {
    const n = Object.fromEntries(GLYPH_CODES.map((g) => [g, r.triple.filter((x) => x === g).length]));
    const o = projectTriple(runWith({ heat: 50 }), [...r.triple]);
    assert.equal(o.resonance, r.id);
    assert.equal(o.generated, Math.max(1, Math.floor((1 + 4 * n.P + 2 * n.X + r.flat) * (1 + 0.25 * n.A + r.amp))), r.id);
    assert.equal(o.heatDelta, 3 + n.P + 2 * n.A + 3 * n.X - 5 * n.C + r.heat, r.id);
    assert.equal(o.reserveGain, 3 * n.B + r.reserve, r.id);
    assert.equal(o.shieldGain, 2 * n.S + r.shield, r.id);
    assert.equal(o.telemetryGain, n.T + r.telemetry, r.id);
  }
});
test('S05 all 343 triples: at most one recipe, finite integers, no negatives, caps respected', () => {
  let fired = 0;
  for (const a of GLYPH_CODES) for (const b of GLYPH_CODES) for (const c of GLYPH_CODES) {
    const run = runWith({ heat: 60, integrity: 50 });
    const o = projectTriple(run, [a, b, c]);
    if (findResonance([a, b, c])) fired += 1;
    assert.ok(o.generated >= 1);
    for (const v of Object.values(o.after)) assert.ok(Number.isInteger(v) && v >= 0, `${a}${b}${c}`);
    assert.ok(o.after.heat <= 120 && o.after.reserve <= reserveCap(run) && o.after.shield <= shieldCap(run));
  }
  assert.equal(fired, 14);
});
test('S06 heat thresholds 99 / 100 / 120 and damage formula', () => {
  // SSS: heat +3, shield only.
  assert.equal(go('SSS', { heat: 96 }).thermalDamage, 0);
  assert.equal(go('SSS', { heat: 96 }).after.heat, 99);
  const at100 = go('SSS', { heat: 97 });
  assert.equal(at100.thermalDamage, 8); assert.equal(at100.after.heat, 85); assert.equal(at100.after.integrity, 92);
  const at120 = go('PPP', { heat: 119 });
  assert.equal(at120.heatBeforeOverload, 120); assert.equal(at120.thermalDamage, 12);
});
test('S07 thermal damage bypasses Shield', () => {
  const o = go('SSS', { heat: 97, shield: 8 });
  assert.equal(o.after.integrity, 92); assert.equal(o.after.shield, 8);
});
test('S08 shock is absorbed by Shield first, including shield gained this dispatch', () => {
  const base = go('PPB', { turn: SURGE });
  assert.equal(base.shock, 4); assert.equal(base.shockDamage, 4); assert.equal(base.after.integrity, 96);
  const s = go('PPS', { turn: SURGE });
  assert.equal(s.absorbed, 2); assert.equal(s.shockDamage, 2); assert.equal(s.after.shield, 0);
  assert.equal(go('PPB', { turn: SURGE, shield: 6 }).after.shield, 2);
});
test('S09 incident heat overloads only when no overload happened this dispatch', () => {
  const a = go('SSS', { heat: 94, turn: HEATWAVE }); // 97 then 101
  assert.equal(a.thermalDamage, 8); assert.equal(a.after.heat, 85);
  const b = go('SSS', { heat: 98, turn: HEATWAVE }); // 101 overloads to 85, then 89
  assert.equal(b.thermalDamage, 8); assert.equal(b.after.heat, 89); assert.equal(b.after.integrity, 92);
});
test('S10 damage, vent, boost, load and tier multipliers', () => {
  assert.equal(go('PPC', { integrity: 34 }).generated, 6); // 9 * .75
  assert.equal(go('PPC', { integrity: 35 }).generated, 9);
  assert.equal(go('PPC', { vent: true }).generated, 7); // 9 * .8
  const boosted = go('PPC', { boost: true });
  assert.equal(boosted.generated, 13); assert.equal(boosted.heatDelta, 2); // 9 * 1.5
  assert.equal(go('PPC', { tier: 8 }).generated, 9 * 150000);
  assert.equal(go('PPC', { turn: 19 }, { contractId: 'C1B' }).generated, 7); // Load Spike at 20: 9 * .85
});
test('S11 Energy is floored once and capped at 1e12', () => {
  const o = go('PPC', { tier: 8, integrity: 10, vent: true });
  assert.equal(o.generated, Math.floor(9 * 0.75 * 0.8 * 150000));
  assert.equal(go('PPP', { tier: 8, energy: 1e12 - 5, generated: 1e12 - 5 }).after.energy, 1e12);
});
test('S12 Coolant Leak, Data Interference, Capacitor Drain, Anomaly Echo', () => {
  assert.equal(go('PPC', { turn: 4 }, { contractId: 'C2A' }).heatParts.cooling, 2);
  assert.equal(go('PPT', { turn: 4 }, { contractId: 'C4A' }).telemetryGain, 0);
  assert.equal(go('PPC', { turn: 4 }, { contractId: 'C4A' }).telemetryGain, 0); // never negative
  assert.equal(go('PPC', { turn: 5, reserve: 2 }, { contractId: 'C2B' }).after.reserve, 0);
  assert.equal(go('PPC', { turn: 5, reserve: 9 }, { contractId: 'C2B' }).after.reserve, 6);
  const plain = go('XPC', { turn: 0 }, { contractId: 'C4C' }); const echo = go('XPC', { turn: 4 }, { contractId: 'C4C' });
  assert.equal(echo.heatDelta - plain.heatDelta, 2); assert.equal(echo.telemetryGain - plain.telemetryGain, 1);
  assert.equal(go('PPC', { turn: 4 }, { contractId: 'C4C' }).telemetryGain, 0);
});
test('S13 Final Synchronization runs Heat Wave, Insulation Fault, Load Spike at 37-39', () => {
  const at = (turn) => go('PPC', { turn }, { contractId: 'C6C' });
  assert.equal(at(36).incidentHeat, 4); assert.equal(at(37).shock, 6); assert.equal(at(38).mult.environment, 0.85);
  assert.ok([36, 37, 38].every((t) => at(t).incident === 'final_sync'));
});
test('S14 every module changes the simulation exactly as listed', () => {
  const d = (id, triple, over = {}, pick, opts) => pick(go(triple, { ...over, ranks: { [id]: 1 } }, opts)) - pick(go(triple, over, opts));
  const flat = (o) => o.baseEnergy; const amp = (o) => Math.round(o.amp * 100); const heat = (o) => o.heatDelta; const T_ = (o) => o.telemetryGain;
  assert.equal(d('out_coil', 'CCS', {}, flat), 2);
  assert.equal(d('out_bus', 'PCS', {}, flat), 1); assert.equal(d('out_bus', 'CCS', {}, flat), 0);
  assert.equal(d('out_amp', 'CCS', {}, amp), 15);
  assert.equal(d('out_focus', 'PCA', {}, amp), 10); assert.equal(d('out_focus', 'PAC', {}, amp), 0);
  assert.equal(d('out_turbo', 'CCS', {}, flat), 2); assert.equal(d('out_turbo', 'CCS', {}, heat), 1);
  assert.equal(d('out_dark', 'XPC', {}, amp), 25); assert.equal(d('out_dark', 'PPC', {}, amp), 0);
  assert.equal(d('cool_sink', 'PPB', {}, heat), -1);
  assert.equal(d('cool_pump', 'PPC', {}, heat), -2); assert.equal(d('cool_pump', 'PPB', {}, heat), 0);
  assert.equal(d('cool_chill', 'PPB', { heat: 70 }, heat), -3); assert.equal(d('cool_chill', 'PPB', { heat: 69 }, heat), 0);
  assert.equal(d('sto_cell', 'PPB', {}, (o) => o.reserveGain), 1); assert.equal(d('sto_cell', 'PPC', {}, (o) => o.reserveGain), 0);
  assert.equal(d('sto_recycle', 'PAC', {}, (o) => o.reserveGain), 1); assert.equal(d('sto_recycle', 'PPC', {}, (o) => o.reserveGain), 0);
  assert.equal(d('prot_field', 'PPS', {}, (o) => o.shieldGain), 1); assert.equal(d('prot_field', 'PPC', {}, (o) => o.shieldGain), 0);
  assert.equal(d('prot_damp', 'PPB', { turn: SURGE }, (o) => o.shock), -1);
  assert.equal(d('res_array', 'PPT', {}, T_), 1); assert.equal(d('res_array', 'PPC', {}, T_), 0);
  assert.equal(d('res_signal', 'PCA', {}, T_), 1); assert.equal(d('res_signal', 'PAC', {}, T_), 0);
  assert.equal(d('res_contain', 'XCP', {}, T_), 1); assert.equal(d('res_contain', 'XPP', {}, T_), 0);
  assert.equal(reserveCap(runWith({ ranks: { sto_cap: 2 } })), 20);
  assert.equal(shieldCap(runWith({ ranks: { prot_plate: 3 } })), 14);
});
test('S15 blueprint numeric nodes feed the same accumulators', () => {
  const all = BLUEPRINTS.map((n) => n.id);
  assert.equal(go('PPC', {}, { tech: ['A1', 'A2'] }).baseEnergy, 10);
  const o = go('PCA', {}, { tech: all });
  assert.equal(o.baseEnergy, 1 + 4 + 3);
  assert.equal(o.amp, 1 + 0.25 + 0.25 + 0.25);
  assert.equal(o.heatParts.cooling, -1);
  assert.equal(o.telemetryGain, 2); // D7 first resonance + D8 coolant resonance
  assert.equal(go('PCA', { counters: { resonances: 1 } }, { tech: all }).telemetryGain, 1);
  assert.equal(go('PTA', { counters: { resonances: 1 } }, { tech: all }).telemetryGain, 3); // no C or X
});
test('S16 mastery modifiers reach the solver', () => {
  assert.equal(go('PPC', {}, { modifier: 'hot_grid', mode: 'mastery' }).heatDelta, 2);
  assert.equal(go('PPT', { ranks: { res_array: 2 } }, { modifier: 'silent_sensors', mode: 'mastery' }).telemetryGain, 1);
  assert.equal(reserveCap(runWith({}, { modifier: 'low_reserve', mode: 'mastery' })), 9);
  assert.equal(shieldCap(runWith({}, { modifier: 'bare_frame', mode: 'mastery' })), 6);
});
test('S17 gate reading follows tiles[(g - offset + 8) % 8]', () => {
  const run = runWith(); run.rings = run.rings.map((r, i) => ({ ...r, offset: [0, 5, 7][i] }));
  GATES.forEach((g, i) => assert.deepEqual(readGate(run.rings, i), run.rings.map((r) => r.tiles[(g - r.offset + 8) % 8])));
});
test('S18 preview is pure and commit applies exactly the previewed outcome', () => {
  for (const contractId of ['C1A', 'C3C', 'C6C']) for (let seed = 1; seed <= 12; seed += 1) {
    let s = stateIn(contractId, { seed, tech: ['A1', 'A2', 'C1', 'C2', 'D1', 'D2', 'D3'] });
    for (let k = 0; k < 16 && s.run.phase !== 'RESULT'; k += 1) {
      s = ok(s, { type: 'SCAN' });
      const frozen = JSON.stringify(s);
      const previews = projectAll(s.run);
      assert.deepEqual(projectAll(s.run), previews);
      assert.equal(JSON.stringify(s), frozen);
      const g = (seed + k) % 3;
      const r = execute(s, { type: 'COMMIT_GATE', gate: g });
      assert.deepEqual(r.events.find((e) => e.type === 'dispatch').outcome, previews[g]);
      for (const [key, v] of Object.entries(previews[g].after)) assert.equal(r.state.run[key], v, key);
      s = r.state;
    }
  }
});
test('S19 trim preview equals the state after TRIM', () => {
  let s = stateIn('C3A', { run: { reserve: 9 } });
  s = ok(s, { type: 'SCAN' });
  for (let ring = 0; ring < 3; ring += 1) for (const dir of [1, -1]) {
    const p = previewTrim(s.run, ring, dir);
    assert.deepEqual(p.map((o) => o.generated), projectAll(ok(s, { type: 'TRIM', ring, dir }).run).map((o) => o.generated));
  }
  assert.equal(projectGate(s.run, 0).after.reserve >= 9, true);
});
