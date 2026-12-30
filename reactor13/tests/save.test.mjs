import test from 'node:test';
import assert from 'node:assert/strict';
import { serializeSave, parseSave } from '../src/core/saveSchema.js';
import { execute } from '../src/core/commands.js';
import { projectAll } from '../src/core/solver.js';
import { newState, defaultSettings, SAVE_VERSION } from '../src/core/state.js';
import { BLUEPRINTS } from '../src/data/blueprints.js';
import { createSaveStore } from '../src/platform/browserSave.js';
import { ok, stateIn } from './helpers.mjs';

const trip = (s) => { const r = parseSave(serializeSave(s, 1)); assert.equal(r.ok, true); assert.equal(r.runDropped, false); return r.state; };
const same = (a, b) => assert.deepEqual({ ...a, timestamp: 0 }, { ...JSON.parse(JSON.stringify(b)), timestamp: 0 });

test('V01 round trip in PREP, held PREP, SELECT, trimmed SELECT and RESULT', () => {
  let s = stateIn('C3A', { tech: ['A1'], run: { reserve: 9, energy: 900, generated: 900 } });
  s.career.bpEarned = 15; s.career.bp = 14;
  const check = () => { same(trip(s), s); };
  check();
  s = ok(s, { type: 'BUY_MODULE', id: 'out_coil' }); s = ok(s, { type: 'HOLD', ring: 1 }); check();
  s = ok(s, { type: 'SCAN' }); check();
  s = ok(s, { type: 'TRIM', ring: 0, dir: 1 }); check();
  s = ok(s, { type: 'COMMIT_GATE', gate: 2 }); check();
  s.run.turn = 31; s = ok(ok(s, { type: 'SCAN' }), { type: 'COMMIT_GATE', gate: 0 });
  assert.equal(s.run.phase, 'RESULT'); check();
});
test('V02 reloading after SCAN cannot reroll: same candidates, same future', () => {
  let a = ok(stateIn('C4A', { run: { reserve: 6 } }), { type: 'SCAN' });
  let b = trip(a);
  assert.deepEqual(projectAll(b.run), projectAll(a.run));
  for (let k = 0; k < 6; k += 1) { a = ok(ok(a, { type: 'COMMIT_GATE', gate: k % 3 }), { type: 'SCAN' }); b = ok(trip(ok(b, { type: 'COMMIT_GATE', gate: k % 3 })), { type: 'SCAN' }); }
  assert.deepEqual(b.run.rings, a.run.rings); assert.equal(b.run.rng, a.run.rng);
});
test('V03 truncated, foreign and future saves are refused with a reason', () => {
  const text = serializeSave(newState());
  assert.equal(parseSave(text.slice(0, 90)).error, 'saveCorrupt');
  assert.equal(parseSave('').error, 'saveCorrupt');
  assert.equal(parseSave('[]').error, 'saveNotOurs');
  assert.equal(parseSave('{"game":"other","version":1}').error, 'saveNotOurs');
  assert.equal(parseSave(JSON.stringify({ ...JSON.parse(text), version: SAVE_VERSION + 1 })).error, 'saveFuture');
  assert.equal(parseSave(JSON.stringify({ game: 'reactor13', version: 2 })).error, 'saveCorrupt');
});
test('V04 version 1 saves migrate', () => {
  const s = stateIn('C1B'); const raw = JSON.parse(serializeSave(s));
  raw.version = 1; raw.settings.volume = 33; delete raw.settings.volMaster; delete raw.career.stats; delete raw.career.mastery; delete raw.career.stress;
  const r = parseSave(JSON.stringify(raw));
  assert.equal(r.ok, true); assert.equal(r.state.version, SAVE_VERSION); assert.equal(r.state.settings.volMaster, 33);
  assert.deepEqual(r.state.career.stress, { best: 0, pulses: 0 }); assert.equal(r.state.run.contractId, 'C1B');
});
test('V05 tampered careers are normalised, damaged runs are dropped without losing the career', () => {
  const raw = JSON.parse(serializeSave(stateIn('C1C')));
  raw.career.bp = 9999; raw.career.tech = BLUEPRINTS.map((n) => n.id); raw.career.contracts.C5A = { cleared: true };
  raw.settings.uiScale = 9000; raw.settings.lang = 'xx';
  let r = parseSave(JSON.stringify(raw));
  assert.equal(r.state.career.contracts.C5A, undefined);
  assert.ok(r.state.career.bp >= 0 && r.state.career.bp < 5);
  assert.equal(r.state.settings.uiScale, 140); assert.equal(r.state.settings.lang, 'en');
  const bads = [(x) => { x.rings[0].tiles[0] = 'Z'; }, (x) => { x.rings[1].offset = 8; }, (x) => { x.rng = -4; }, (x) => { x.energy = 5; }, (x) => { x.phase = 'WARP'; }, (x) => { x.tier = 8; }, (x) => { x.ranks = { out_coil: 9 }; }, (x) => { x.contractId = '__proto__'; }, (x) => { x.rings.pop(); }, (x) => { x.heat = 'hot'; }];
  for (const bad of bads) { const c = JSON.parse(serializeSave(stateIn('C1C'))); bad(c.run); r = parseSave(JSON.stringify(c)); assert.equal(r.ok, true); assert.equal(r.runDropped, true, String(bad)); assert.equal(r.state.run, null); assert.ok(r.state.career.contracts.C1B); }
});
test('V06 browser store: backup, recovery from corruption, no overwrite of a good save, quota errors reported', async () => {
  const mem = new Map(); let full = false;
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => { if (full) throw new Error('quota'); mem.set(k, v); }, removeItem: (k) => mem.delete(k) };
  const store = createSaveStore(storage);
  assert.equal((await store.load()).status, 'empty');
  const a = stateIn('C1A'); await store.save(a);
  const b = ok(a, { type: 'SCAN' }); await store.save(b);
  assert.equal((await store.load()).state.run.phase, 'SELECT');
  mem.set(store.keys.main, '{"broken');
  const rec = await store.load();
  assert.equal(rec.status, 'recovered'); assert.equal(rec.state.run.phase, 'PREP');
  await store.save(rec.state); // the corrupt main copy must not replace the good backup
  assert.equal(parseSave(mem.get(store.keys.backup)).ok, true);
  mem.set(store.keys.main, 'x'); mem.set(store.keys.backup, 'y');
  const lost = await store.load();
  assert.equal(lost.status, 'corrupt'); assert.equal(mem.get(store.keys.quarantine), 'x');
  full = true; assert.equal((await store.save(a)).ok, false);
});
test('V07 settings defaults are all serialisable and typed', () => {
  same({ ...trip({ ...newState(), settings: defaultSettings() }) }, newState());
  assert.equal(execute(newState(), { type: 'SCAN' }).error, 'noRun');
});
