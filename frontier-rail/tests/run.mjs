// Runs every engine suite in its own process (4 at a time) and writes docs/test-results.json.
//   node tests/run.mjs            all suites      node tests/run.mjs pax,save   selected suites
import { spawn } from 'child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import os from 'os';
import { SUITES } from './suites.mjs';
const pick = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : Object.keys(SUITES), t0 = Date.now(), out = {}, here = new URL('.', import.meta.url).pathname;
const one = id => new Promise(ok => { const p = spawn(process.execPath, [here + 'suite.mjs', id], { stdio: ['ignore', 'pipe', 'pipe'] }); let s = '', e = ''; p.stdout.on('data', d => (s += d)); p.stderr.on('data', d => (e += d)); p.on('close', () => { let r; try { r = JSON.parse(s.slice(s.lastIndexOf('\n@@') + 3)); } catch (x) { r = { ms: 0, tests: [{ name: 'suite start', ok: false, info: (e || s).slice(0, 900) }] }; } out[id] = r; const bad = r.tests.filter(t => !t.ok); console.log(`${bad.length ? 'FAIL' : 'ok  '} ${id.padEnd(12)} ${r.tests.length - bad.length}/${r.tests.length}  ${(r.ms / 1000).toFixed(1)} s`); for (const b of bad) console.log('     x ' + b.name + ' :: ' + b.info); ok(); }); });
const q = pick.slice(), n = Math.min(4, os.cpus().length); await Promise.all(Array.from({ length: n }, async () => { while (q.length) await one(q.shift()); }));
const all = Object.values(out).flatMap(r => r.tests), fail = all.filter(t => !t.ok).length; console.log(`${all.length - fail} passed, ${fail} failed, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
mkdirSync(here + '../docs', { recursive: true }); const f = here + '../docs/test-results.json'; let old = {}; try { old = JSON.parse(readFileSync(f)).suites; } catch (e) { /* first run */ }
const keep = {}; for (const id in SUITES) if (out[id] || old[id]) keep[id] = out[id] || old[id]; writeFileSync(f, JSON.stringify({ node: process.version, cpu: os.cpus()[0].model, suites: keep }, null, 1)); process.exit(fail ? 1 : 0);
