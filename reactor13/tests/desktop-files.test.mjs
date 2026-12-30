import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { newState } from '../src/core/state.js';
import { serializeSave } from '../src/core/saveSchema.js';
import { createDesktopStore } from '../src/platform/desktopBridge.js';

const { createSaveFiles } = createRequire(import.meta.url)('../electron/saveFiles.cjs');
const withDir = async (fn) => { const dir = mkdtempSync(join(tmpdir(), 'r13-')); try { await fn(dir, createSaveFiles(dir)); } finally { rmSync(dir, { recursive: true }); } };
const save = (n) => { const s = newState(); s.career.bp = 0; s.settings.volSfx = n; return serializeSave(s, n); };

test('D01 atomic write, backup of the previous save, no temp file left', () => withDir(async (dir, f) => {
  assert.deepEqual(await f.load(), { main: null, backup: null });
  assert.equal(await f.save(save(10)), true); assert.equal(await f.save(save(20)), true);
  const { main, backup } = await f.load(); assert.equal(main, save(20)); assert.equal(backup, save(10)); assert.equal(existsSync(f.files.temp), false);
}));
test('D02 main process refuses anything that is not a save', () => withDir(async (dir, f) => {
  await f.save(save(10));
  for (const bad of ['', 'x', '[]', '{}', '{"version":1}', 5, null, `{"version":1,"career":{},"pad":"${'a'.repeat(2 * 1024 * 1024)}"}`]) assert.equal(await f.save(bad), false);
  assert.equal((await f.load()).main, save(10));
}));
test('D03 an unreadable main save is kept aside and the backup is loaded', () => withDir(async (dir, f) => {
  await f.save(save(10)); await f.save(save(20)); writeFileSync(f.files.main, 'garbage');
  const store = createDesktopStore({ load: f.load, save: f.save }); const r = await store.load();
  assert.equal(r.status, 'recovered'); assert.equal(r.state.settings.volSfx, 10);
  assert.deepEqual(await store.save(r.state), { ok: true }); assert.equal(readFileSync(f.files.bad, 'utf8'), 'garbage');
}));
test('D04 parallel saves are applied in order', () => withDir(async (dir, f) => {
  await Promise.all(Array.from({ length: 20 }, (_, i) => f.save(save(i)))); const r = await f.load(); assert.equal(r.main, save(19)); assert.equal(r.backup, save(18));
}));
