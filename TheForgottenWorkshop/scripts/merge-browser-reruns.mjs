// Merge a targeted re-run (TFW_ONLY=… TFW_OUT=<dir> npm run test:browser) into tests/browser/output after a
// test-side fix or an aborted run, without hiding the original failure: every replaced scenario is recorded in
// results.reruns with its original status and failed checks, and the QA report lists them.
// Usage: node scripts/merge-browser-reruns.mjs <rerunOutDir> "<reason>"
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const MAIN = path.join(root, 'tests/browser/output');
const [dir, reason = 'test-side fix'] = process.argv.slice(2);
const main = JSON.parse(fs.readFileSync(path.join(MAIN, 'results.json'), 'utf8'));
const re = JSON.parse(fs.readFileSync(path.join(dir, 'results.json'), 'utf8'));
main.reruns = main.reruns || [];
for (const r of re.results) {
  if (r.name === 'main session console & network audit') continue;
  const i = main.results.findIndex((x) => x.name === r.name);
  const old = i >= 0 ? main.results[i] : null;
  main.reruns.push({ name: r.name, reason, at: re.finishedAt, originalStatus: old?.status || 'missing', originalFailedChecks: old ? old.checks.filter((c) => !c.ok).map((c) => c.msg) : [], originalErrors: old?.errors || [], rerunStatus: r.status });
  if (i >= 0) main.results[i] = r; else main.results.push(r);
}
for (const [k, v] of Object.entries(re.evidence?.p04 || {})) (main.evidence.p04 = main.evidence.p04 || {})[k] = v;
for (const k of ['performanceP4', 'performance', 'p05Walk', 'p05AssetManifest']) if (re[k]) main[k] = re[k];
for (const f of fs.readdirSync(path.join(dir, 'screens'))) fs.copyFileSync(path.join(dir, 'screens', f), path.join(MAIN, 'screens', f));
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.webm'))) fs.copyFileSync(path.join(dir, f), path.join(MAIN, f));
main.passed = main.results.filter((r) => r.status === 'passed').length;
main.failed = main.results.filter((r) => r.status === 'failed').length;
main.total = main.results.length;
main.checks = main.results.reduce((n, r) => n + r.checks.length, 0);
main.failedChecks = main.results.reduce((n, r) => n + r.checks.filter((c) => !c.ok).length, 0);
fs.writeFileSync(path.join(MAIN, 'results.json'), JSON.stringify(main, null, 1));
console.log(`merged ${re.results.length} re-run scenario(s): ${main.passed}/${main.total} passed, ${main.failedChecks} failed checks`);
