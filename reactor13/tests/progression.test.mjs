import test from 'node:test';
import assert from 'node:assert/strict';
import { execute } from '../src/core/commands.js';
import { newState } from '../src/core/state.js';
import * as prog from '../src/core/progression.js';
import { contractView } from '../src/core/contractView.js';
import { validateRegistries } from '../src/core/validators.js';
import { CONTRACTS } from '../src/data/contracts.js';
import { BLUEPRINTS } from '../src/data/blueprints.js';
import { MODIFIERS } from '../src/data/modifiers.js';
import { ACHIEVEMENT_IDS } from '../src/data/achievements.js';
import { playContract, careerFor } from '../scripts/policies.mjs';
import { ok, refuse, stateIn } from './helpers.mjs';

const winRun = (s, over = {}) => {
  const c = contractView(s.run.contractId, s.run.modifier);
  Object.assign(s.run, { generated: Math.max(1, c.target), energy: 0, turn: c.minPulses, telemetry: 12, reserve: 8, shield: 6, ...over });
  Object.assign(s.run.counters, { coolantRoutes: 5, ranksBought: 9, resonances: 6, trims: 1 });
  return ok(s, { type: 'FINISH' });
};

test('P01 all registries validate', () => assert.deepEqual(validateRegistries(), []));
test('P02 FINISH needs every objective', () => {
  const s = stateIn('C1C', { run: { turn: 14, generated: 5000, integrity: 34 } });
  refuse(s, { type: 'FINISH' }, 'objectivesOpen');
  s.run.integrity = 35;
  assert.equal(ok(s, { type: 'FINISH' }).run.result.success, true);
});
test('P03 each contract fails without, and passes with, its extra objective', () => {
  for (const c of CONTRACTS) for (const o of c.objectives) {
    const s = stateIn(c.id, { run: { turn: c.minPulses, generated: c.target, telemetry: 99, reserve: 12, shield: 8 } });
    Object.assign(s.run.counters, { coolantRoutes: 99, ranksBought: 99, resonances: 99, trims: 99 });
    assert.equal(prog.objectivesMet(s.run), true, c.id);
    const key = { moduleRanks: 'ranksBought' }[o.type] ?? o.type;
    if (key in s.run.counters) s.run.counters[key] = o.value - 1; else s.run[key] = o.value - 1;
    assert.equal(prog.objectivesMet(s.run), false, `${c.id} ${o.type}`);
  }
});
test('P04 pulse limit: success when objectives are met, failure otherwise', () => {
  for (const [generated, want] of [[1e6, true], [0, false]]) {
    let s = stateIn('C1A', { run: { turn: 23, generated, energy: 0 } });
    s = ok(ok(s, { type: 'SCAN' }), { type: 'COMMIT_GATE', gate: 0 });
    assert.equal(s.run.phase, 'RESULT'); assert.equal(s.run.result.success, want);
    if (!want) { assert.equal(s.run.result.reason, 'pulses'); assert.ok(s.run.result.tip); }
  }
});
test('P05 medal formula', () => {
  const s = stateIn('C1A', { run: { turn: 8, integrity: 100 } });
  s.run.counters.resonances = 5;
  assert.deepEqual(prog.medalScore(s.run), { score: 100, parts: { success: 50, integrity: 20, speed: 15, resonance: 15 }, medal: 'gold' });
  s.run.turn = 24; s.run.integrity = 50; s.run.counters.resonances = 0;
  assert.equal(prog.medalScore(s.run).score, 60); assert.equal(prog.medalScore(s.run).medal, 'bronze');
});
test('P06 rewards are paid once per flag', () => {
  let s = winRun(stateIn('C1A'));
  assert.equal(s.run.result.bp, 4); // 2 clear + telemetry + gold
  s = winRun(ok(s, { type: 'RESTART', seed: 3 }));
  assert.equal(s.run.result.bp, 0); assert.equal(s.career.bp, 4); assert.equal(s.career.contracts.C1A.clears, 2);
  let t = winRun(stateIn('C1A'), { telemetry: 0, integrity: 10, turn: 23 });
  Object.assign(t, {}); assert.equal(t.run.result.bp, 2);
  t = winRun(ok(t, { type: 'RESTART', seed: 3 }));
  assert.equal(t.run.result.bp, 2); // late telemetry and gold flags only
});
test('P07 full career by legal unlock order: 48 logs, 81+ BP, all 18 clears, 32 nodes affordable', () => {
  let s = newState();
  for (const c of CONTRACTS) {
    const later = CONTRACTS[CONTRACTS.indexOf(c) + 1];
    if (later) refuse(s, { type: 'NEW_RUN', contractId: later.id, seed: 1 }, 'contractLocked');
    s = winRun(ok(s, { type: 'NEW_RUN', contractId: c.id, seed: 1 }));
  }
  assert.equal(new Set(s.career.logs).size, 48);
  assert.equal(prog.campaignComplete(s.career), true);
  assert.equal(CONTRACTS.reduce((a, c) => a + c.reward, 0), 81);
  assert.equal(BLUEPRINTS.reduce((a, n) => a + n.cost, 0), 80);
  for (const n of BLUEPRINTS) s = ok(s, { type: 'UNLOCK_BLUEPRINT', id: n.id });
  assert.equal(s.career.tech.length, 32);
  for (const e of ['grid', 'signal', 'dawn']) {
    s = ok(s, { type: 'CHOOSE_ENDING', ending: e });
    refuse(s, { type: 'CHOOSE_ENDING', ending: e }, 'noEnding');
    s = winRun(ok(s, { type: 'NEW_RUN', contractId: 'C6C', seed: 2 }));
  }
  const missing = ACHIEVEMENT_IDS.filter((id) => !s.career.achievements.includes(id));
  assert.deepEqual(missing, ['first_resonance', 'first_vent', 'first_hold', 'first_trim', 'first_tier', 'first_patch', 'ten_thousand', 'million_pulse'].filter((id) => missing.includes(id)));
  assert.ok(s.career.achievements.includes('career_complete') && s.career.achievements.includes('gold_6'));
});
test('P08 system achievements fire on the real action', () => {
  const got = (s) => s.career.achievements;
  let s = ok(stateIn('C3A', { run: { reserve: 12, energy: 9999, generated: 9999, integrity: 50, heat: 50 } }), { type: 'VENT' });
  assert.ok(got(s).includes('first_vent'));
  s = ok(s, { type: 'PATCH' }); assert.ok(got(s).includes('first_patch'));
  s = ok(s, { type: 'BUY_TIER' }); assert.ok(got(s).includes('first_tier'));
  s = ok(s, { type: 'HOLD', ring: 0 }); assert.ok(!got(s).includes('first_hold'));
  s = ok(s, { type: 'SCAN' }); assert.ok(got(s).includes('first_hold'));
  s = ok(s, { type: 'TRIM', ring: 1, dir: 1 }); assert.ok(got(s).includes('first_trim'));
  s.run.tier = 4; s.run.rings.forEach((r) => { r.tiles.fill('P'); });
  s = ok(s, { type: 'COMMIT_GATE', gate: 0 });
  assert.ok(got(s).includes('first_resonance'));
  let m = stateIn('C6C', { run: { tier: 8 } }); m.run.rings.forEach((r) => r.tiles.fill('P'));
  m = ok(ok(m, { type: 'SCAN' }), { type: 'COMMIT_GATE', gate: 1 });
  assert.ok(got(m).includes('ten_thousand') && got(m).includes('million_pulse'));
});
test('P09 blueprints: prerequisites, first-clear gate, BP cost, run snapshot', () => {
  refuse(newState(), { type: 'UNLOCK_BLUEPRINT', id: 'A1' }, 'needFirstClear');
  let s = stateIn('C1B'); s.career.bp = 3;
  refuse(s, { type: 'UNLOCK_BLUEPRINT', id: 'A2' }, 'needNode');
  s = ok(ok(s, { type: 'UNLOCK_BLUEPRINT', id: 'A1' }), { type: 'UNLOCK_BLUEPRINT', id: 'A2' });
  refuse(s, { type: 'UNLOCK_BLUEPRINT', id: 'A1' }, 'nodeOwned');
  refuse(s, { type: 'UNLOCK_BLUEPRINT', id: 'A3' }, 'needBp');
  assert.deepEqual(s.run.tech, []); // the active run keeps its snapshot
  assert.deepEqual(ok(s, { type: 'RESTART' }).run.tech, ['A1', 'A2']);
});
test('P10 start-of-run blueprint effects', () => {
  const all = BLUEPRINTS.map((n) => n.id);
  const { run } = stateIn('C6C', { tech: all });
  assert.equal(run.heat, 9); assert.equal(run.reserve, 2); assert.equal(run.shield, 1); assert.equal(run.telemetry, 1); assert.equal(run.maxIntegrity, 105); assert.equal(run.integrity, 105);
});
test('P11 mastery: campaign gate, each modifier playable, never pays BP, keeps best record', () => {
  refuse(stateIn('C6C'), { type: 'START_MASTERY', contractId: 'C1A', modifier: 'hot_grid', seed: 1 }, 'needCampaign');
  let s = newState(); s.career = careerFor('C6C', ['B1', 'B2', 'B3', 'B4', 'B5', 'B6']);
  s.career.contracts.C6C = { ...s.career.contracts.C6B };
  refuse(s, { type: 'START_MASTERY', contractId: 'C1A', modifier: 'dense_signals', seed: 1 }, 'modifierUnavailable');
  for (const m of MODIFIERS) {
    s = ok(s, { type: 'START_MASTERY', contractId: 'C1B', modifier: m.id, seed: 4 });
    const bp = s.career.bp;
    s = winRun(s);
    assert.equal(s.run.result.success, true, m.id); assert.equal(s.career.bp, bp); assert.ok(s.career.mastery[`C1B|${m.id}`]);
  }
  assert.equal(contractView('C1B', 'dense_signals').objectives[0].value, 3);
  assert.equal(contractView('C1B', 'short_window').maxPulses, 24);
  const frugal = ok(s, { type: 'START_MASTERY', contractId: 'C1B', modifier: 'frugal_start', seed: 4 });
  frugal.run.energy = 50; frugal.run.generated = 50;
  assert.equal(ok(frugal, { type: 'BUY_TIER' }).run.energy, 0);
});
test('P12 stress test is bounded at 100 dispatches and records a score', () => {
  let s = newState(); s.career = careerFor('C6C'); s.career.contracts.C6C = { ...s.career.contracts.C6B };
  s = ok(s, { type: 'START_MASTERY', stress: true, seed: 8 });
  let n = 0;
  while (s.run.phase !== 'RESULT') { s.run.integrity = 100; s = ok(ok(s, { type: 'SCAN' }), { type: 'COMMIT_GATE', gate: n % 3 }); n += 1; }
  assert.equal(n, 100); assert.equal(s.run.result.success, true); assert.equal(s.career.stress.best, s.run.generated); assert.equal(s.career.bp, 0);
});
test('P13 every contract is winnable by the bots without any blueprint', () => {
  for (const c of CONTRACTS) assert.ok([1, 2, 3].some((k) => playContract({ contractId: c.id, seed: 100 + k, policy: 'COMBO' }).result.success), c.id);
});
test('P14 execute never mutates its input', () => {
  const s = stateIn('C2A', { run: { reserve: 9, energy: 500, generated: 500 } });
  const before = JSON.stringify(s);
  for (const cmd of [{ type: 'SCAN' }, { type: 'BOOST' }, { type: 'HOLD', ring: 0 }, { type: 'BUY_TIER' }, { type: 'RESTART' }, { type: 'NEW_CAREER' }]) execute(s, cmd);
  assert.equal(JSON.stringify(s), before);
});
