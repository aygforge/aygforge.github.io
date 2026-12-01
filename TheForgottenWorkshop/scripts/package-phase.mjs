// npm run package:phase — assemble release/phase01 deliverables from REAL test outputs.
// Re-runs unit tests (JSON reporter) and content validation, reads browser results, then writes:
//   TheForgottenWorkshop_Phase01_Standalone.html, _Source.zip, _QA_Report.md, _Report.md, _VisualEvidence.zip
import fs from 'node:fs';
import path from 'node:path';
import { execSync, spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const P = 'Phase01';
const REL = path.join(root, 'release', 'phase01');
fs.mkdirSync(REL, { recursive: true });
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'data/content_manifest.json'), 'utf8'));
const sh = (cmd) => spawnSync('bash', ['-lc', cmd], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

// 1) unit/integration tests (JSON)
fs.mkdirSync(path.join(root, 'tests/output'), { recursive: true });
const vt = sh('npx vitest run --reporter=default --reporter=json --outputFile=tests/output/vitest.json');
const vitest = JSON.parse(fs.readFileSync(path.join(root, 'tests/output/vitest.json'), 'utf8'));
const unit = { exit: vt.status, total: vitest.numTotalTests, passed: vitest.numPassedTests, failed: vitest.numFailedTests, skipped: vitest.numPendingTests + (vitest.numTodoTests || 0), suites: vitest.testResults.map((s) => ({ file: path.relative(root, s.name), status: s.status, tests: s.assertionResults.map((a) => ({ title: a.title, status: a.status, ms: Math.round(a.duration || 0) })) })) };

// 2) content validation
const cv = sh('node scripts/validate-content.mjs');
const contentOut = (cv.stdout + cv.stderr).trim();

// 3) browser results
const brPath = path.join(root, 'tests/browser/output/results.json');
if (!fs.existsSync(brPath)) throw new Error('Run npm run test:browser first');
const br = JSON.parse(fs.readFileSync(brPath, 'utf8'));
const seedAudit = JSON.parse(fs.readFileSync(path.join(root, 'tests/output/seed-audit.json'), 'utf8'));

// 4) phase status
const allGreen = unit.failed === 0 && vt.status === 0 && br.failed === 0 && cv.status === 0;
const status = {
  phase: 1,
  name: '3D Dungeon Foundation',
  buildVersion: pkg.version,
  contentSchemaVersion: manifest.schemaVersion,
  contentVersion: manifest.contentVersion,
  saveSchemaVersion: manifest.schemaVersion,
  generatorVersion: 1,
  three: JSON.parse(fs.readFileSync(path.join(root, 'node_modules/three/package.json'), 'utf8')).version,
  completed: allGreen,
  completedSystems: [
    'Vite project, pinned three.js, offline standalone packer (classic IIFE, inline CSS)',
    'App/SceneFlow, GameController command pipeline, EventBus, InputRouter layers',
    'Serializable RunState, deterministic sfc32 RNG with derived streams',
    'Seeded square-grid generator with B1 quota, loops, branches, dead ends, sealed boss gate, validation & deterministic retry',
    'Seed+coordinate room/decor binding (exploration-order independent)',
    'DungeonGridService traversal + fog-of-war',
    'Three.js modular world: floors/walls/ceilings, posts/beams, door thresholds (5 door styles), route badges, 18 Storage Halls decor types',
    'RenderBridge: perspective camera at world coordinates, eased tile moves, 90° yaw turns, head bob/sway/FOV offsets, bump, lantern light pool, door tap picking',
    'Procedural art generators: 9 seamless surfaces, 30-sprite prop/badge atlas, persistent Tailor hands',
    'Landscape touch HUD: D-pad (hold-to-walk), interact/satchel, minimap + full map, pause, settings, left-handed mirror, TR/EN',
    'AudioManager (Web Audio buses, unlock, crossfade, suspend/resume, spatial emitter) + procedural bank: 2 music, 1 ambience, 11 SFX ids / 21 variants',
    'SaveManager: IndexedDB→localStorage→memory probe, A/B slots, revision, checksum, read-back, migration 0→1, export/import with confirmation',
    'Quality profiles (low/medium/high/auto), DPR clamp, 30fps cap on low, context loss/restore, background suspend',
    'Debug panel (?debug=1) and QA probe (?qa=1)',
  ],
  openIssues: [
    'Physical Android device testing and GPU performance measurement NOT RUN (no device in this environment).',
    'Audio playback was exercised only as API/unlock state in headless Chromium; real listening NOT RUN.',
    'Storage Halls decor at 18/25 (25 required by Phase 04 scope).',
    'Combat/elite/cache/event/safe/workshop rooms are explorable but sealed; their content arrives in Phases 02–05.',
    'Saves made from a file:// copy are tied to that file origin; use Export/Import to move between builds.',
  ],
  testStatus: {
    unit: { command: 'npm run test', exit: vt.status, total: unit.total, passed: unit.passed, failed: unit.failed, skipped: unit.skipped },
    browser: { command: 'npm run test:browser', total: br.total, passed: br.passed, failed: br.failed, checks: br.checks, failedChecks: br.failedChecks, browser: br.browser },
    content: { command: 'npm run validate:content', exit: cv.status },
    generatorSeeds: { seeds: seedAudit.seeds.length, failed: seedAudit.seeds.filter((s) => !s.ok).length },
    physicalDevice: 'NOT RUN',
  },
  nextPhase: 'PHASE 02 — Tactical Combat Engine',
  generatedAt: new Date().toISOString(),
};
fs.writeFileSync(path.join(root, 'docs/PHASE_STATUS.json'), JSON.stringify(status, null, 2));

// 5) standalone copy
fs.copyFileSync(path.join(root, 'dist/TheForgottenWorkshop_Standalone.html'), path.join(REL, `TheForgottenWorkshop_${P}_Standalone.html`));

// 6) QA report
const fmtRes = (r) => `| ${r.status === 'passed' ? 'PASS' : 'FAIL'} | ${r.name.replace(/\|/g, '/')} | ${r.checks.filter((c) => c.ok).length}/${r.checks.length} | ${r.ms ?? ''} |`;
const ev = br.evidence;
const shotList = fs.readdirSync(path.join(root, 'tests/browser/output/screens')).sort();
const seeds = seedAudit.seeds;
const avg = (k) => (seeds.reduce((a, s) => a + (s[k] || 0), 0) / seeds.length).toFixed(1);
const minOf = (k) => Math.min(...seeds.map((s) => s[k]));
const perf = br.performance || {};
const qa = `# The Forgotten Workshop — Phase 01 QA Report

Build v${pkg.version} · content ${manifest.contentVersion} · schema ${manifest.schemaVersion} · generated ${new Date().toISOString()}
Overall: **${allGreen ? 'ALL AUTOMATED GATES PASSED' : 'FAILURES PRESENT — see below'}**

## 1. Commands and exit status

| Command | Exit | Result |
|---|---|---|
| \`npm run validate:content\` | ${cv.status} | ${cv.status === 0 ? 'OK' : 'FAILED'} |
| \`npm run test\` (Vitest ${'4.1.12'}) | ${vt.status} | ${unit.passed} passed / ${unit.failed} failed / ${unit.skipped} skipped of ${unit.total} |
| \`npm run test:browser\` (Playwright, ${br.browser}) | ${br.failed ? 1 : 0} | ${br.passed} passed / ${br.failed} failed of ${br.total} scenarios · ${br.checks - br.failedChecks}/${br.checks} checks |
| Physical Android device | — | **NOT RUN** (no device/emulator in this environment) |
| Real audio listening | — | **NOT RUN** (headless; Web Audio unlock/state only) |

## 2. Content validation output

\`\`\`
${contentOut}
\`\`\`

## 3. Unit & integration tests

${unit.suites.map((s) => `### ${s.file} — ${s.status}\n${s.tests.map((t) => `- ${t.status === 'passed' ? '✅' : '❌'} ${t.title} (${t.ms} ms)`).join('\n')}`).join('\n\n')}

## 4. Generator acceptance (${seeds.length} seeds: QA-000 … QA-${String(seeds.length - 1).padStart(3, '0')})

* Failed seeds: **${seeds.filter((s) => !s.ok).length}** (log: \`tests/output/seed-audit.json\`, included in VisualEvidence ZIP)
* Average tiles ${avg('tiles')}, edges ${avg('edges')}, independent loops ${avg('cycles')} (min ${minOf('cycles')}), branch tiles ${avg('branches')} (min ${minOf('branches')})
* Retries used: ${seeds.filter((s) => s.attempt > 0).length} seeds needed ≥1 deterministic retry (max attempt ${Math.max(...seeds.map((s) => s.attempt))})
* Checked per seed: edge parity, unique in-bounds coordinates, full reachability, only boss behind sealed gate, ≥2 loops, ≥3 dead ends, straight/L/T shapes, B1 quota (combat 6–8, elite 1, workshop 2, safe 2, cache 3, event 2, boss 1), early/mid/late tiers, determinism (same seed → same hash), pack/unpack hash tamper detection.
* Binding: 100 seeds × 3 shuffled exploration orders → byte-identical room/decor binding.

## 5. Browser runtime scenarios

| Result | Scenario | Checks | ms |
|---|---|---|---|
${br.results.map(fmtRes).join('\n')}

${br.results.filter((r) => r.status !== 'passed').map((r) => `### FAILED: ${r.name}\n${r.checks.filter((c) => !c.ok).map((c) => `- ${c.msg}: \`${JSON.stringify(c.detail ?? '').slice(0, 400)}\``).join('\n')}\n${r.errors.join('\n')}`).join('\n\n')}

### Motion evidence (camera probe during one forward move, sequential frames)

| frame | animating | camera x | camera z | yaw |
|---|---|---|---|---|
${(ev.moveFrames || []).map((f) => `| ${f.i} | ${f.animating} | ${f.camera.x} | ${f.camera.z} | ${f.camera.yaw} |`).join('\n')}

Screenshots at 2× DPR take longer than one 0.44 s move under software GL, so only the first captured frame is mid-move; the camera probe confirms interpolation (value strictly between tiles). For continuous motion see the recorded video and \`motion_strip_from_video_4fps.png\` (12 consecutive frames at 4 fps from the same session).

Route walked by touch to the Keeper's Gate (seed AYG-P01): ${br.pathLog.length} tile moves, camera verified at \`tile×4 m\` after each arrival.

## 6. Viewports & input

Landscape CSS viewports tested: 640×360, 844×390, 960×432, 880×360 (22:9) with \`hasTouch\`/\`isMobile\`; portrait 390×844 (orientation prompt).
Checks: every control ≥ 48 CSS px, inside viewport, no overlaps, no page scroll, pause modal unclipped; left-handed mirror; modal backdrop covers the D-pad (no tap-through); keyboard/back routed to the top layer only; 5 rapid taps → one committed step per animation; touch hold walks and release stops.

## 7. Save / recovery

Covered in browser: reload → Continue restores pose/facing/fog/objective; newest slot corrupted → previous revision loads with \`recovered\` status; export downloads a valid envelope; invalid import changes nothing; valid import replaces only after explicit confirmation; settings persist. Unit: A/B alternation, monotonic revision, checksum, read-back failure, both-corrupt (data kept), coalescing, migration 0→1 fixture, newer-schema rejection, localStorage fallback probe.
Standalone \`file://\` save backend observed: **${br.standaloneFileBackend || 'n/a'}**. Browsers may scope file:// storage per file path — moving progress between different HTML files is not guaranteed; Export/Import is provided and the pause menu warns when running from a file.

## 8. Offline / network

* Standalone over \`file://\` with the browser context **offline**: boot, new expedition, movement, save, reload — zero network requests, zero console errors.
* Standalone over HTTP: exactly one request (the HTML document).
* Web build over HTTP: only same-origin requests.

## 9. Performance (conditions stated — NOT a device benchmark)

Environment: ${perf.environment || br.browser}; viewport ${perf.viewport}; quality ${perf.profile}.
Software-rasterised WebGL (SwiftShader, CPU) — frame rate here says nothing about phone GPUs.

| metric | value |
|---|---|
| avg frame time | ${perf.frameMsAvg} ms (${perf.fps} fps) |
| p95 frame time | ${perf.frameMsP95} ms |
| draw calls (visible) | ${perf.drawCalls} |
| triangles (visible) | ${perf.triangles} |
| textures / geometries | ${perf.textures} / ${perf.geometries} |
| world build | ${perf.worldBuildMs} ms |
| procedural asset build | ${perf.assetsBuildMs} ms |
| render pixel ratio | ${perf.pixelRatio} |

Physical Android FPS/thermal/memory: **NOT RUN**.

## 10. Screenshots (real runtime captures)

${shotList.map((f) => `- \`screens/${f}\``).join('\n')}
- \`phase01_walk_turn_backtrack.webm\` — recorded browser session: walking, turning at forks, turning around and backtracking.

## 11. Known issues

${status.openIssues.map((i) => `- ${i}`).join('\n')}
${br.results.filter((r) => r.status !== 'passed').map((r) => `- FAILED scenario: ${r.name}`).join('\n')}
`;
fs.writeFileSync(path.join(REL, `TheForgottenWorkshop_${P}_QA_Report.md`), qa);

// 7) development report from template
const tpl = fs.readFileSync(path.join(root, 'docs/phase01/DEVELOPMENT_REPORT.template.md'), 'utf8');
const report = tpl
  .replace(/\{\{VERSION\}\}/g, pkg.version)
  .replace(/\{\{CONTENT\}\}/g, manifest.contentVersion)
  .replace(/\{\{DATE\}\}/g, new Date().toISOString().slice(0, 10))
  .replace(/\{\{UNIT\}\}/g, `${unit.passed}/${unit.total} passed (exit ${vt.status})`)
  .replace(/\{\{BROWSER\}\}/g, `${br.passed}/${br.total} scenarios, ${br.checks - br.failedChecks}/${br.checks} checks`)
  .replace(/\{\{SEEDS\}\}/g, `${seeds.length} seeds, ${seeds.filter((s) => !s.ok).length} failed`)
  .replace(/\{\{STATUS\}\}/g, allGreen ? 'COMPLETE — all automated gates green' : 'INCOMPLETE — failing gates listed in QA report')
  .replace(/\{\{SIZE\}\}/g, `${(fs.statSync(path.join(REL, `TheForgottenWorkshop_${P}_Standalone.html`)).size / 1024).toFixed(0)} KiB`)
  .replace(/\{\{PERF\}\}/g, `${perf.frameMsAvg} ms avg / ${perf.drawCalls} draw calls / ${perf.triangles} triangles (SwiftShader software GL, not a phone)`);
fs.writeFileSync(path.join(REL, `TheForgottenWorkshop_${P}_Report.md`), report);
fs.copyFileSync(path.join(REL, `TheForgottenWorkshop_${P}_QA_Report.md`), path.join(root, 'docs/phase01/QA_Report.md'));
fs.copyFileSync(path.join(REL, `TheForgottenWorkshop_${P}_Report.md`), path.join(root, 'docs/phase01/Report.md'));

// 8) visual evidence zip
const evDir = path.join(root, 'tests/browser/output');
const evZip = path.join(REL, `TheForgottenWorkshop_${P}_VisualEvidence.zip`);
fs.rmSync(evZip, { force: true });
fs.copyFileSync(path.join(root, 'tests/browser/output/../../output/seed-audit.json'), path.join(evDir, 'seed-audit.json'));
// Consecutive real frames from the recorded session (walk + turn segment), 4 fps contact sheet.
const strip = sh(`ffmpeg -loglevel error -y -ss 13 -t 3 -i "${evDir}/phase01_walk_turn_backtrack.webm" -vf "fps=4,scale=640:-1,tile=4x3" -frames:v 1 "${evDir}/motion_strip_from_video_4fps.png"`);
if (strip.status !== 0) console.warn('ffmpeg strip skipped:', strip.stderr);
execSync(`cd "${evDir}" && zip -qr "${evZip}" screens phase01_walk_turn_backtrack.webm results.json seed-audit.json ${fs.existsSync(path.join(evDir, 'motion_strip_from_video_4fps.png')) ? 'motion_strip_from_video_4fps.png' : ''}`);

// 9) source zip (no node_modules, dist, release archives, outputs)
const srcZip = path.join(REL, `TheForgottenWorkshop_${P}_Source.zip`);
fs.rmSync(srcZip, { force: true });
const include = ['index.html', 'package.json', 'package-lock.json', '.npmrc', '.gitignore', 'vite.config.js', 'vitest.config.js', 'README.md', 'src', 'assets', 'data', 'tests/unit', 'tests/integration', 'tests/fixtures', 'scripts', 'docs', 'tools'];
execSync(`cd "${root}" && zip -qr "${srcZip}" ${include.join(' ')} -x '*/node_modules/*' '*.DS_Store'`);
console.log('Release written to', path.relative(root, REL));
for (const f of fs.readdirSync(REL)) console.log(' -', f, (fs.statSync(path.join(REL, f)).size / 1024).toFixed(0), 'KiB');
console.log('All gates green:', allGreen);
