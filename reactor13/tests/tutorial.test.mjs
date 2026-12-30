import test from 'node:test';
import assert from 'node:assert/strict';
import { newState, TUTORIAL_SEED } from '../src/core/state.js';
import { tutorialStep } from '../src/ui/tutorial.js';
import { resonanceOdds } from '../src/core/odds.js';
import { projectAll } from '../src/core/solver.js';
import { objectivesMet } from '../src/core/progression.js';
import * as eco from '../src/core/economy.js';
import { nextInt } from '../src/core/prng.js';
import { ok, runWith } from './helpers.mjs';

test('T01 the tutorial seed walks a careful player through every core lesson', () => {
  let s = ok(newState(), { type: 'NEW_RUN', contractId: 'C1A', seed: TUTORIAL_SEED, tutorial: true });
  const seen = []; const look = () => { const x = tutorialStep(s.run, true); if (x && seen.at(-1) !== x.id) seen.push(x.id); return x?.id; };
  while (s.run.phase !== 'RESULT') {
    const step = look();
    if (step === 'finish') { s = ok(s, { type: 'FINISH' }); break; }
    if (step === 'vent') s = ok(s, { type: 'VENT' });
    if (step === 'tier') s = ok(s, { type: 'BUY_TIER' });
    if (step === 'buy') { const m = eco.availableModules(s.run).find((x) => eco.moduleCost(s.run, x.id) <= s.run.energy); s = ok(s, { type: 'BUY_MODULE', id: m.id }); look(); }
    s = ok(s, { type: 'SCAN' }); look();
    const list = projectAll(s.run); const best = list.map((o, i) => [o.resonance ? 1e6 : o.generated - Math.max(0, o.after.heat - 60) * 3, i]).sort((a, b) => b[0] - a[0])[0][1];
    s = ok(s, { type: 'COMMIT_GATE', gate: best });
  }
  assert.equal(s.run.result.success, true);
  for (const id of ['pulse', 'choose', 'energy', 'coolant', 'buy', 'resonance', 'tier', 'finish']) assert.ok(seen.includes(id), `lesson ${id} never appeared: ${seen}`);
  assert.equal(s.career.tutorialDone, true);
});
test('T02 hints never appear outside a tutorial run and never while the rings turn', () => {
  assert.equal(tutorialStep(runWith({ tutorial: false }), true), null);
  assert.equal(tutorialStep(null, true), null);
  assert.equal(tutorialStep(runWith({ tutorial: true, phase: 'SELECT' }), false), null);
  assert.equal(objectivesMet(runWith({})), false);
});
test('T03 published resonance odds match a large sample of real scans', () => {
  const run = runWith({}); const odds = Object.fromEntries(resonanceOdds(run).map((x) => [x.id, x.p]));
  const rngBefore = JSON.stringify(run); let s = ok(newState(), { type: 'NEW_RUN', contractId: 'C1A', seed: 5 }); s.run.rings = run.rings;
  const N = 20000; const hits = {}; let rng = 12345;
  for (let i = 0; i < N; i += 1) { [, rng] = nextInt(rng, 2); const probe = structuredClone(s); probe.run.rng = rng; const after = ok(probe, { type: 'SCAN' }).run; for (const id of new Set(projectAll(after).map((o) => o.resonance).filter(Boolean))) hits[id] = (hits[id] ?? 0) + 1; }
  for (const id of new Set([...Object.keys(odds), ...Object.keys(hits)])) assert.ok(Math.abs((odds[id] ?? 0) - (hits[id] ?? 0) / N) < 0.012, `${id}: ${odds[id]} vs ${(hits[id] ?? 0) / N}`);
  assert.equal(JSON.stringify(run), rngBefore);
});
