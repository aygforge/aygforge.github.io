import test from 'node:test';
import assert from 'node:assert/strict';
import { seedToState, nextU32, nextInt, parseSeed, isRngState } from '../src/core/prng.js';

test('R01 same seed gives the same stream, different seeds differ', () => {
  const seq = (seed) => { let s = seedToState(seed); return Array.from({ length: 50 }, () => { let v; [v, s] = nextU32(s); return v; }); };
  assert.deepEqual(seq(42), seq(42));
  assert.notDeepEqual(seq(42), seq(43));
});
test('R02 zero seed is remapped, zero state is legal', () => {
  assert.equal(seedToState(0), 0x9e3779b9);
  assert.equal(isRngState(0), true);
  assert.doesNotThrow(() => nextU32(0));
});
test('R03 invalid seeds and states are rejected', () => {
  for (const bad of [-1, 1.5, NaN, Infinity, 2 ** 32, '5', null, undefined]) {
    assert.throws(() => seedToState(bad), RangeError);
    assert.throws(() => nextU32(bad), RangeError);
  }
});
test('R04 state survives a JSON round trip mid-stream', () => {
  let [, s] = nextU32(seedToState(9));
  const restored = JSON.parse(JSON.stringify(s));
  assert.deepEqual(nextU32(s), nextU32(restored));
});
test('R05 nextInt is in range and roughly uniform', () => {
  let s = seedToState(123); const n = Array(6).fill(0);
  for (let k = 0; k < 60000; k += 1) { let v; [v, s] = nextInt(s, 6); n[v] += 1; }
  for (const c of n) assert.ok(Math.abs(c - 10000) < 500, String(n));
});
test('R06 seed text parsing', () => {
  assert.equal(parseSeed(''), null);
  assert.equal(parseSeed(' 77 '), 77);
  assert.equal(parseSeed('orion'), parseSeed('orion'));
  assert.ok(isRngState(parseSeed('99999999999')));
});
