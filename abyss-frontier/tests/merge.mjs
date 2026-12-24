// Joins the two suite outputs into test-results.json.
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
const at = (f) => new URL('../' + f, import.meta.url), S = ['rules', 'browser'].map((k) => JSON.parse(readFileSync(at(`tests/out-${k}.json`), 'utf8')));
const sum = (k) => S.reduce((a, s) => a + s[k], 0), html = readFileSync(at('dist/AbyssFrontier_Standalone.html'));
writeFileSync(at('test-results.json'), JSON.stringify({ project: 'Abyss Frontier', version: JSON.parse(readFileSync(at('package.json'), 'utf8')).version, date: new Date().toISOString(), build: { file: 'dist/AbyssFrontier_Standalone.html', bytes: html.length, sha256: createHash('sha256').update(html).digest('hex') }, passed: sum('passed'), failed: sum('failed'), notTested: ['physical Android/iOS devices and their frame rate', 'Safari/WebKit and Firefox', 'human pacing playtest', 'native ad SDK (none integrated)'], suites: S }, null, 1));
for (const k of ['rules', 'browser']) rmSync(at(`tests/out-${k}.json`)); console.log(`test-results.json: ${sum('passed')} passed, ${sum('failed')} failed`);
