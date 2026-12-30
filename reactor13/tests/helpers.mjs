import assert from 'node:assert/strict';
import { execute } from '../src/core/commands.js';
import { newState, createRun } from '../src/core/state.js';
import { careerFor } from '../scripts/policies.mjs';

/** Runs a command that must succeed. */
export function ok(state, cmd) {
  const r = execute(state, cmd);
  assert.equal(r.ok, true, `${cmd.type} failed: ${r.error}`);
  return r.state;
}
/** Runs a command that must be refused with `code` and must not touch the state. */
export function refuse(state, cmd, code) {
  const before = JSON.stringify(state);
  const r = execute(state, cmd);
  assert.equal(r.ok, false, `${cmd.type} should be refused`);
  assert.equal(r.error, code);
  assert.equal(r.state, state);
  assert.equal(JSON.stringify(state), before);
}
export function stateIn(contractId, { tech = [], seed = 7, run = {} } = {}) {
  const s = newState();
  s.career = careerFor(contractId, tech);
  const next = ok(s, { type: 'NEW_RUN', contractId, seed });
  Object.assign(next.run, run);
  return next;
}
export function runWith(over = {}, opts = {}) {
  const run = createRun({ contractId: 'C1A', seed: 1, ...opts });
  return { ...run, ...over, counters: { ...run.counters, ...over.counters }, ranks: { ...over.ranks } };
}
