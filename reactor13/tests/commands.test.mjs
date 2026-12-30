import test from 'node:test';
import assert from 'node:assert/strict';
import { execute, COMMAND_TYPES } from '../src/core/commands.js';
import { newState } from '../src/core/state.js';
import * as eco from '../src/core/economy.js';
import { forecast } from '../src/core/incidents.js';
import { MODULES } from '../src/data/modules.js';
import { CONTRACTS } from '../src/data/contracts.js';
import { ok, refuse, stateIn } from './helpers.mjs';

test('C01 phases: no double scan, no commit in PREP, no purchase in SELECT', () => {
  let s = stateIn('C1A', { run: { energy: 500 } });
  refuse(s, { type: 'COMMIT_GATE', gate: 0 }, 'needSelect');
  s = ok(s, { type: 'SCAN' });
  refuse(s, { type: 'SCAN' }, 'needPrep');
  refuse(s, { type: 'BUY_MODULE', id: 'out_coil' }, 'needPrep');
  refuse(s, { type: 'BUY_TIER' }, 'needPrep');
  refuse(s, { type: 'VENT' }, 'needPrep');
  refuse(s, { type: 'FINISH' }, 'needPrep');
  assert.equal(s.run.turn, 0);
  s = ok(s, { type: 'COMMIT_GATE', gate: 1 });
  assert.equal(s.run.turn, 1);
  refuse(s, { type: 'COMMIT_GATE', gate: 1 }, 'needSelect');
});
test('C02 bad indices, unknown commands and stale revisions are refused', () => {
  let s = ok(stateIn('C1A'), { type: 'SCAN' });
  for (const gate of [-1, 3, 1.5, '0', undefined, NaN]) refuse(s, { type: 'COMMIT_GATE', gate }, 'badIndex');
  refuse(s, { type: 'NOPE' }, 'unknownCommand');
  refuse(s, { type: 'constructor' }, 'unknownCommand');
  refuse(s, { type: 'COMMIT_GATE', gate: 0, rev: s.run.rev - 1 }, 'stale');
  const rev = s.run.rev;
  s = ok(s, { type: 'COMMIT_GATE', gate: 0, rev });
  refuse(s, { type: 'SCAN', rev }, 'stale');
});
test('C03 same seed and commands replay identically; different seeds diverge', () => {
  const play = (seed) => { let s = stateIn('C2C', { seed }); for (let k = 0; k < 12; k += 1) { s = ok(s, { type: 'SCAN' }); s = ok(s, { type: 'COMMIT_GATE', gate: k % 3 }); } return s.run; };
  assert.deepEqual(play(5), play(5));
  assert.notDeepEqual(play(5).history, play(6).history);
});
test('C04 rings always move 1-3 sectors; Hold stops exactly one ring and leaves the others unchanged', () => {
  for (let seed = 1; seed < 60; seed += 1) {
    const s = stateIn('C2A', { seed, run: { reserve: 5 } });
    const free = execute(s, { type: 'SCAN' });
    const steps = free.events[0].steps;
    assert.ok(steps.every((k) => Math.abs(k) >= 1 && Math.abs(k) <= 3));
    const h = ok(s, { type: 'HOLD', ring: 1 });
    assert.equal(h.run.reserve, 3);
    refuse(h, { type: 'HOLD', ring: 0 }, 'holdActive');
    const r = execute(h, { type: 'SCAN' });
    assert.deepEqual(r.events[0].steps, [steps[0], 0, steps[2]]);
    assert.equal(r.state.run.held, null);
    assert.equal(ok(h, { type: 'UNHOLD' }).run.reserve, 5);
  }
});
test('C05 Phase Noise restricts steps to -2 / +2 and respects Hold', () => {
  for (let seed = 1; seed < 60; seed += 1) {
    const s = stateIn('C4A', { seed, run: { turn: 9, reserve: 4 } });
    assert.ok(execute(s, { type: 'SCAN' }).events[0].steps.every((k) => Math.abs(k) === 2));
    const held = execute(ok(s, { type: 'HOLD', ring: 2 }), { type: 'SCAN' }).events[0].steps;
    assert.equal(held[2], 0); assert.ok(Math.abs(held[0]) === 2 && Math.abs(held[1]) === 2);
  }
});
test('C06 Trim: one per dispatch, costs Reserve, consumes no RNG', () => {
  let s = ok(stateIn('C3A', { run: { reserve: 8 } }), { type: 'SCAN' });
  const { rng, rings } = s.run;
  refuse(s, { type: 'TRIM', ring: 0, dir: 2 }, 'badIndex');
  s = ok(s, { type: 'TRIM', ring: 0, dir: -1 });
  assert.equal(s.run.reserve, 5); assert.equal(s.run.rng, rng);
  assert.equal(s.run.rings[0].offset, (rings[0].offset + 7) % 8);
  refuse(s, { type: 'TRIM', ring: 1, dir: 1 }, 'trimUsed');
  s = ok(ok(s, { type: 'COMMIT_GATE', gate: 0 }), { type: 'SCAN' });
  assert.equal(s.run.trimUsed, false);
});
test('C07 Overdrive: 4 Reserve, no double activation, cleared after one dispatch', () => {
  let s = stateIn('C2A', { run: { reserve: 9 } });
  s = ok(s, { type: 'BOOST' });
  assert.equal(s.run.reserve, 5);
  refuse(s, { type: 'BOOST' }, 'boostActive');
  s = ok(ok(s, { type: 'SCAN' }), { type: 'COMMIT_GATE', gate: 0 });
  assert.equal(s.run.boost, false); assert.equal(s.run.last.ampParts.boost, 0.5);
});
test('C08 Vent: -15 heat, floor 0, three-dispatch cooldown', () => {
  let s = stateIn('C1A', { run: { heat: 40 } });
  s = ok(s, { type: 'VENT' });
  assert.equal(s.run.heat, 25); assert.equal(s.run.vent, true);
  refuse(s, { type: 'VENT' }, 'ventCooldown');
  for (let k = 0; k < 3; k += 1) { refuse(s, { type: 'VENT' }, 'ventCooldown'); s = ok(ok(s, { type: 'SCAN' }), { type: 'COMMIT_GATE', gate: 0 }); if (k === 0) assert.equal(s.run.last.mult.vent, 0.8); }
  s.run.heat = 6;
  assert.equal(ok(s, { type: 'VENT' }).run.heat, 0);
  s.run.heat = 0;
  refuse(s, { type: 'VENT' }, 'heatZero');
  assert.equal(ok(stateIn('C2A', { run: { heat: 60, ranks: { cool_vent: 2 } } }), { type: 'VENT' }).run.heat, 35);
});
test('C09 Emergency Patch: price, amount, limits', () => {
  let s = stateIn('C1A', { run: { energy: 100, integrity: 60 } });
  assert.equal(eco.patchCost(s.run), 5); // 12% of 40, rounded up
  s = ok(s, { type: 'PATCH' }); assert.equal(s.run.integrity, 75); assert.equal(s.run.energy, 95);
  s = ok(s, { type: 'PATCH' }); refuse(s, { type: 'PATCH' }, 'patchMax');
  refuse(stateIn('C1A', { run: { energy: 100 } }), { type: 'PATCH' }, 'integrityFull');
  assert.equal(ok(stateIn('C2C', { run: { energy: 100, integrity: 50, ranks: { prot_patch: 2 } } }), { type: 'PATCH' }).run.integrity, 71);
});
test('C10 locked tools are refused before their chapter', () => {
  const s = stateIn('C1A', { run: { reserve: 12, energy: 999 } });
  refuse(s, { type: 'HOLD', ring: 0 }, 'toolLocked');
  refuse(s, { type: 'BOOST' }, 'toolLocked');
  refuse(s, { type: 'FIT_GLYPH', ring: 0, index: 0, glyph: 'C' }, 'toolLocked');
  refuse(ok(stateIn('C2C', { run: { reserve: 12 } }), { type: 'SCAN' }), { type: 'TRIM', ring: 0, dir: 1 }, 'toolLocked');
});
test('C11 module prices, rank caps, locks, spending never lowers delivered Energy', () => {
  let s = stateIn('C1A', { run: { energy: 60, generated: 60 } });
  assert.equal(eco.moduleCost(s.run, 'out_coil'), 8);
  s = ok(s, { type: 'BUY_MODULE', id: 'out_coil' });
  assert.equal(s.run.energy, 52); assert.equal(s.run.generated, 60);
  assert.equal(eco.moduleCost(s.run, 'out_coil'), 15); // ceil(14.4)
  s = ok(ok(s, { type: 'BUY_MODULE', id: 'out_coil' }), { type: 'BUY_MODULE', id: 'out_coil' });
  refuse(s, { type: 'BUY_MODULE', id: 'out_coil' }, 'rankMax');
  refuse(s, { type: 'BUY_MODULE', id: 'out_amp' }, 'moduleLocked');
  refuse(stateIn('C1A', { run: { energy: 7 } }), { type: 'BUY_MODULE', id: 'out_coil' }, 'needEnergy');
  assert.equal(eco.moduleCost(stateIn('C3A').run, 'out_coil'), 24); // start tier 2 scales by 3
});
test('C12 every module is purchasable to its cap once unlocked, and refused before', () => {
  for (const m of MODULES) {
    let s = stateIn(m.unlock, { run: { energy: 1e12, generated: 1e12 } });
    for (let k = 0; k < m.max; k += 1) s = ok(s, { type: 'BUY_MODULE', id: m.id });
    refuse(s, { type: 'BUY_MODULE', id: m.id }, 'rankMax');
    const before = CONTRACTS[CONTRACTS.findIndex((c) => c.id === m.unlock) - 1];
    if (before) refuse(stateIn(before.id, { run: { energy: 1e12, generated: 1e12 } }), { type: 'BUY_MODULE', id: m.id }, 'moduleLocked');
  }
});
test('C13 control modules lower tool costs, permits discount 10% once', () => {
  assert.equal(eco.holdCost(stateIn('C2B', { run: { ranks: { ctrl_hold: 1 } } }).run), 1);
  assert.equal(eco.trimCost(stateIn('C3A', { run: { ranks: { ctrl_trim: 1 } } }).run), 2);
  assert.equal(eco.moduleCost(stateIn('C1B', { tech: ['A1'] }).run, 'out_amp'), 15); // ceil(14.4)
  assert.equal(eco.moduleCost(stateIn('C1B').run, 'out_amp'), 16);
});
test('C14 tier upgrades: price ladder and contract ceiling', () => {
  let s = stateIn('C2A', { run: { energy: 1e6, generated: 1e6 } });
  assert.equal(eco.tierCost(s.run), 40);
  s = ok(s, { type: 'BUY_TIER' });
  assert.equal(eco.tierCost(s.run), 192); // 40 * 3 * 1.6
  s = ok(s, { type: 'BUY_TIER' });
  refuse(s, { type: 'BUY_TIER' }, 'tierMax');
});
test('C15 workshop: price growth, cap, coupler, X gate, softlock guard', () => {
  let s = stateIn('C2A', { run: { energy: 1e6, generated: 1e6 } });
  assert.equal(eco.fitCost(s.run, 0), 12);
  refuse(s, { type: 'FIT_GLYPH', ring: 0, index: 0, glyph: 'P' }, 'sameGlyph');
  refuse(s, { type: 'FIT_GLYPH', ring: 0, index: 1, glyph: 'X' }, 'glyphLocked');
  refuse(s, { type: 'FIT_GLYPH', ring: 0, index: 8, glyph: 'P' }, 'badIndex');
  s = ok(s, { type: 'FIT_GLYPH', ring: 0, index: 1, glyph: 'P' });
  assert.equal(s.run.rings[0].tiles[1], 'P'); assert.equal(eco.fitCost(s.run, 0), 18);
  refuse(s, { type: 'FIT_GLYPH', ring: 0, index: 2, glyph: 'C' }, 'fitMax');
  assert.equal(eco.fitCap(stateIn('C2A', { tech: ['B1'] }).run), 2);
  const full = stateIn('C4A', { tech: ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8'], run: { energy: 1e9, generated: 1e9, ranks: { ctrl_fit: 1 } } });
  assert.equal(eco.fitCap(full.run), 3);
  assert.equal(ok(full, { type: 'FIT_GLYPH', ring: 2, index: 1, glyph: 'X' }).run.rings[2].tiles[1], 'X');
  let m = ok(full, { type: 'FIT_GLYPH', ring: 1, index: 0, glyph: 'C' });
  refuse(m, { type: 'FIT_GLYPH', ring: 1, index: 4, glyph: 'C' }, 'ringInvalid'); // would remove the last P
});
test('C16 forecast shows one incident, two with the antenna, and all sync stages', () => {
  const s = stateIn('C4A'); assert.deepEqual(forecast(s.run).map((f) => f.at), [5]);
  s.run.ranks.res_forecast = 1; assert.deepEqual(forecast(s.run).map((f) => f.at), [5, 10]);
  const f = stateIn('C6C', { run: { turn: 36 } }); assert.deepEqual(forecast(f.run).map((x) => x.at), [37, 38, 39]);
});
test('C17 terminal states accept no further run commands', () => {
  let s = stateIn('C1A', { run: { integrity: 1, heat: 119 } });
  s = ok(s, { type: 'SCAN' });
  const g = [0, 1, 2].find((i) => execute(s, { type: 'COMMIT_GATE', gate: i }).state.run.integrity === 0);
  s = ok(s, { type: 'COMMIT_GATE', gate: g });
  assert.equal(s.run.phase, 'RESULT'); assert.equal(s.run.result.success, false); assert.equal(s.run.result.reason, 'integrity');
  for (const type of ['SCAN', 'VENT', 'PATCH', 'BUY_TIER', 'FINISH', 'BOOST']) refuse(s, { type }, 'runOver');
  assert.equal(s.career.bp, 0);
});
test('C18 fuzz: 4000 random commands never throw, never corrupt numbers', () => {
  let s = stateIn('C4C', { run: { energy: 5000, generated: 5000, reserve: 12 } }); let x = 99;
  const rnd = (n) => { x = (Math.imul(x, 1103515245) + 12345) >>> 0; return (x >>> 8) % n; };
  const types = COMMAND_TYPES.filter((t) => !['NEW_CAREER', 'ABANDON', 'RESTART'].includes(t));
  for (let k = 0; k < 4000; k += 1) {
    const r = execute(s, { type: types[rnd(types.length)], gate: rnd(4), ring: rnd(4), dir: rnd(2) ? 1 : -1, index: rnd(9), glyph: 'PACBTSX'[rnd(7)], id: rnd(2) ? MODULES[rnd(24)].id : 'A1', seed: rnd(9999), contractId: 'C4C', patch: {} });
    s = r.state;
    if (s.run.phase === 'RESULT') s = ok(s, { type: 'RESTART', seed: rnd(9999) });
    for (const key of ['energy', 'generated', 'heat', 'integrity', 'reserve', 'shield', 'telemetry']) assert.ok(Number.isInteger(s.run[key]) && s.run[key] >= 0, key);
  }
});
test('C19 unknown setting keys and types are refused', () => {
  const s = newState();
  refuse(s, { type: 'SET_SETTINGS', patch: { nope: 1 } }, 'badSetting');
  refuse(s, { type: 'SET_SETTINGS', patch: { uiScale: '100' } }, 'badSetting');
  assert.equal(ok(s, { type: 'SET_SETTINGS', patch: { lang: 'tr' } }).settings.lang, 'tr');
});
