// npm run package:phase — assemble release/phaseNN deliverables from REAL test outputs.
// Re-runs unit tests (JSON reporter) and content validation, reads browser results, then writes:
//   TheForgottenWorkshop_Phase01_Standalone.html, _Source.zip, _QA_Report.md, _Report.md, _VisualEvidence.zip
import fs from 'node:fs';
import path from 'node:path';
import { execSync, spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const manifest0 = JSON.parse(fs.readFileSync(path.join(root, 'data/content_manifest.json'), 'utf8'));
const PP = String(manifest0.phase).padStart(2, '0');
const P = `Phase${PP}`;
const REL = path.join(root, 'release', `phase${PP}`);
const DOCS = path.join(root, 'docs', `phase${PP}`);
fs.mkdirSync(DOCS, { recursive: true });
const PHASE_SYSTEMS = {
  1: [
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
    'AudioManager (Web Audio buses, unlock, crossfade, suspend/resume, spatial emitter) + procedural bank',
    'SaveManager: IndexedDB→localStorage→memory probe, A/B slots, revision, checksum, read-back, migrations, export/import with confirmation',
    'Quality profiles (low/medium/high/auto), DPR clamp, 30fps cap on low, context loss/restore, background suspend',
    'Debug panel (?debug=1) and QA probe (?qa=1)',
  ],
  2: [
    'CardDef/CardInstance registry, data-driven upgrade patches, card text derived from effect parameters (TR/EN)',
    'Central EffectResolver (14 opcodes incl. conditional), status lifecycle (Frayed/Slack/Taut/Splinters), damage pipeline (Taut→Slack→Frayed→Block→helper share→HP→thorns)',
    'CombatService: 3 energy / 5 draw / hand cap 10, draw/discard/exhaust/powers piles, deterministic shuffle, turn lifecycle, enemy action queue, intents with exact previews, victory/defeat exact-once',
    'Tailor: Thread resource (start 1, cap 5), starter deck (Snip×4, Patch×4, Running Stitch, Stitch Doll), Stitch Doll helper (damage sharing, end-of-turn snip, repair, command), 14-card reward pool + Tangle status + Moth-Eaten curse',
    'Storage Halls production enemies: Patched Rabbit 32, Wooden Sentry 38, Tin Mouse 24 — distinct AI/intents; 7 encounter templates (single/dual/triple, early/mid/late) bound per combat room by seed',
    'RewardAuthority: seeded canonical 3-card offer, pick or Skip, exact-once ledger, tile completion',
    'Persistent corridor-to-combat: idle billboard enemies in rooms, physical camera approach to a kneeling staging pose, enemies step into line, HUD swap, dealt hand; return to the same tile on foot',
    'ActorStage billboards: idle bob, lunge, hit flash, defeat fade/shrink, shadow squash, helper billboard',
    'Mobile combat HUD: HP/Block/Energy/Thread/statuses, enemy HP/Block/intent/statuses, piles + viewers, tap-preview-target, drag-and-drop, explanatory invalid feedback, End Turn, turn banners',
    'Combat presentation timeline: deal/play/discard animations, damage numbers, block absorb, Cut slash FX, hands recoil, screen shake, hurt vignette, victory/defeat; reduced motion/flashes and 1×/1.5×/2× never change results',
    'Original card illustrations (20) and enemy/helper sprites (4); combat music + 25 new SFX ids',
    'Save schema 2 + migration 1→2 (real Phase 01 export), mid-combat / mid-action / pending-reward resume',
  ],
  3: [
    'Dynamic deck & hand: never refilled on play, draw 5 / cap 10 / overflow to discard, Innate opening hand, Retain, Ethereal (wins over Retain), Temporary cards, Draw X / Discard X / Exhaust, next-turn draw & energy modifiers, per-turn cost modifiers (11 new Tailor cards + Scrap Patch token)',
    'CardGesture state machine (Idle/Pressed/Dragging/Targeting/Valid/Invalid/Commit/Cancelled) with curved SVG bezier targeting arrow, snap, valid/invalid styles, play zone for self/no-target cards, pointercancel/resize/orientation/pause/hidden cancellation, multi-touch guard, one commit per drag; tap-to-target kept on the same validator',
    'Damage preview on hover: body HP/Block, part durability, dismantle progress, weakness/exposed bonus, break/remove/lethal flags — computed by playing the card on a deep clone through the real resolver (no RNG/state touched)',
    'Enemy parts: 3 per enemy (9 PartDefs) with durability/dismantle resistance/weakness/hit regions/state modifiers; active/broken/removed + exposed/loose/secured; four damage types, weakness ×1.25 floor on part damage only; opcodes damage-part, dismantle, expose, loosen, secure, repair; intent revalidation when a move is disabled',
    'Layered 3D enemy billboards: base + part layers, broken damage layer, removed layer really hidden, wobble/debris animations; projected part hit regions (≥48 px) + accessible part list with deterministic overlap resolution',
    '18 material variants (6 types × Damaged/Intact/Pristine, stack 20, procedural icons); loot by source (body table, broken → Damaged, removed → Intact, removed while Exposed and never broken → Pristine); battle salvage ledger committed only on victory',
    'InventoryService (8 slots, future 12/16/20/24): CanAddBundle, AddBundleAtomic, RemoveBundleAtomic, StackMerge, Inspection, ConfirmedDiscard, PendingRewardClaim — no partial insertion, no silent discard',
    'Victory flow: salvage overlay (Take all / Leave for later) → card pick/Skip → tile complete → same corridor; pending loot kept separately and claimable from the Satchel',
    'Satchel UI: 8 slots, icons, quantities, quality letter + frame pattern (not colour alone), slot counter, inspection, type/quality filters, confirmed discard, pending list, deck tab; read-only in combat',
    'Material Cache rooms: GDD weights 3/3/3/3/1/1, Intact quality, deterministic seed+room roll bound on first open, never rerolled, stays pending when full, exhausted only after a successful claim',
    'Save schema 3 + migration 2→3 (active Phase 02 combats get parts/modifiers/card RNG); drag state never saved; 14 new SFX ids',
  ],
};
const PHASE_META = {
  1: { name: '3D Dungeon Foundation', next: 'PHASE 02 — Tactical Combat Engine', video: 'phase01_walk_turn_backtrack.webm' },
  2: { name: 'Tactical Combat Engine', next: 'PHASE 03 — Salvage & Inventory', video: 'phase02_corridor_combat_reward.webm' },
  3: { name: 'Salvage, Inventory & Combat UX Upgrade', next: 'PHASE 04 — Storage Halls Complete', video: 'phase03_drag_salvage_loot.webm', extraVideos: ['phase02_corridor_combat_reward.webm'] },
};
const PM = PHASE_META[manifest0.phase];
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
  phase: manifest0.phase,
  name: PM.name,
  buildVersion: pkg.version,
  contentSchemaVersion: manifest.schemaVersion,
  contentVersion: manifest.contentVersion,
  saveSchemaVersion: manifest.schemaVersion,
  generatorVersion: 1,
  three: JSON.parse(fs.readFileSync(path.join(root, 'node_modules/three/package.json'), 'utf8')).version,
  completed: allGreen,
  completedSystems: Object.entries(PHASE_SYSTEMS).filter(([k]) => Number(k) <= manifest0.phase).flatMap(([k, v]) => v.map((x) => `P${String(k).padStart(2, '0')}: ${x}`)),
  openIssues: [
    'Physical Android device testing and GPU performance measurement NOT RUN (no device in this environment).',
    'Audio playback was exercised only as API/unlock state in headless Chromium; real listening NOT RUN.',
    'Storage Halls decor at 18/25 (25 required by Phase 04 scope).',
    ...(manifest0.phase >= 3
      ? ['Elite/event/safe/workshop rooms are explorable but sealed (Phases 04–05); Material Cache rooms are live.', 'Crafting, research, inventory upgrades, conversion and the Clockmaker/Carver are out of Phase 03 scope; materials only accumulate.', 'Hand-size layout tests (1/4/5/7/10 cards) use a QA-only fixture (qaSetHand) that deals cards between piles and, when the deck is smaller, adds QA copies of Snip; it is unreachable without ?qa=1.']
      : ['Elite/cache/event/safe/workshop rooms are explorable but sealed; their content arrives in Phases 03–05. Enemy parts/salvage and materials are Phase 03.']),
    'Storage Halls encounters: 7 of the 16 templates (remaining templates, 5 more normals, Toy Captain and the Keeper are Phase 04).',
    'Balance numbers come from an automated greedy bot (tests/output/balance.json), not from human playtests.',
    'Saves made from a file:// copy are tied to that file origin; use Export/Import to move between builds.',
  ],
  testStatus: {
    unit: { command: 'npm run test', exit: vt.status, total: unit.total, passed: unit.passed, failed: unit.failed, skipped: unit.skipped },
    browser: { command: 'npm run test:browser', total: br.total, passed: br.passed, failed: br.failed, checks: br.checks, failedChecks: br.failedChecks, browser: br.browser },
    content: { command: 'npm run validate:content', exit: cv.status },
    generatorSeeds: { seeds: seedAudit.seeds.length, failed: seedAudit.seeds.filter((s) => !s.ok).length },
    physicalDevice: 'NOT RUN',
  },
  nextPhase: PM.next,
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
const qa = `# The Forgotten Workshop — Phase ${PP} QA Report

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

Route walked by touch to the Keeper's Gate (seed ${br.seeds?.MAIN?.seed || '-'}): ${br.pathLog.length} tile moves, camera verified at \`tile×4 m\` after each arrival.

${combatSection()}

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
| combat (3D staging, enemies on screen): draw calls / triangles / avg frame | ${perf.combatDrawCalls ?? '-'} / ${perf.combatTriangles ?? '-'} / ${perf.combatFrameMsAvg ?? '-'} ms |

Physical Android FPS/thermal/memory: **NOT RUN**.

## 10. Screenshots (real runtime captures)

${shotList.map((f) => `- \`screens_jpg/${f.replace(/\.png$/, ".jpg")}\``).join("\n")}\n\nScreenshots were captured as 2x-DPR PNG by Playwright and stored in the ZIP as high-quality JPEG (ffmpeg q=2) — same frames.
- \`${PM.video}\` — recorded browser session (real runtime).${(PM.extraVideos || []).map((v) => `\n- \`${v}\` — regression video from the same run.`).join('')}
- \`motion_strip_from_video.png\` — 12 evenly spaced frames from that recording.

## 11. Known issues

${status.openIssues.map((i) => `- ${i}`).join('\n')}
${br.results.filter((r) => r.status !== 'passed').map((r) => `- FAILED scenario: ${r.name}`).join('\n')}
`;
fs.writeFileSync(path.join(REL, `TheForgottenWorkshop_${P}_QA_Report.md`), qa);

// 7) development report from template
const tpl = fs.readFileSync(path.join(DOCS, 'DEVELOPMENT_REPORT.template.md'), 'utf8');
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
fs.copyFileSync(path.join(REL, `TheForgottenWorkshop_${P}_QA_Report.md`), path.join(DOCS, 'QA_Report.md'));
fs.copyFileSync(path.join(REL, `TheForgottenWorkshop_${P}_Report.md`), path.join(DOCS, 'Report.md'));

// 8) visual evidence zip
const evDir = path.join(root, 'tests/browser/output');
const evZip = path.join(REL, `TheForgottenWorkshop_${P}_VisualEvidence.zip`);
fs.rmSync(evZip, { force: true });
fs.copyFileSync(path.join(root, 'tests/browser/output/../../output/seed-audit.json'), path.join(evDir, 'seed-audit.json'));
// Consecutive real frames from the recorded session (walk + turn segment), 4 fps contact sheet.
const dur = parseFloat(sh(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${evDir}/${PM.video}"`).stdout) || 30;
const strip = sh(`ffmpeg -loglevel error -y -i "${evDir}/${PM.video}" -vf "fps=${(12 / dur).toFixed(4)},scale=640:-1,tile=4x3" -frames:v 1 "${evDir}/motion_strip_from_video.png"`);
if (strip.status !== 0) console.warn('ffmpeg strip skipped:', strip.stderr);
if (fs.existsSync(path.join(root, 'tests/output/balance.json'))) fs.copyFileSync(path.join(root, 'tests/output/balance.json'), path.join(evDir, 'balance.json'));
// Real 2x-DPR PNG captures are converted to high-quality JPEG (same frames) to keep the download phone-friendly.
const jpgDir = path.join(evDir, 'screens_jpg');
fs.rmSync(jpgDir, { recursive: true, force: true });
fs.mkdirSync(jpgDir);
for (const f of fs.readdirSync(path.join(evDir, 'screens')).filter((x) => x.endsWith('.png'))) {
  const r = sh(`ffmpeg -loglevel error -y -i "${evDir}/screens/${f}" -q:v 2 "${jpgDir}/${f.replace(/\.png$/, '.jpg')}"`);
  if (r.status !== 0) fs.copyFileSync(path.join(evDir, 'screens', f), path.join(jpgDir, f));
}
execSync(`cd "${evDir}" && zip -qr "${evZip}" screens_jpg ${PM.video} ${(PM.extraVideos || []).filter((v) => fs.existsSync(path.join(evDir, v))).join(' ')} results.json seed-audit.json ${fs.existsSync(path.join(evDir, 'balance.json')) ? 'balance.json' : ''} ${fs.existsSync(path.join(evDir, 'motion_strip_from_video.png')) ? 'motion_strip_from_video.png' : ''}`);

// 9) source zip (no node_modules, dist, release archives, outputs)
const srcZip = path.join(REL, `TheForgottenWorkshop_${P}_Source.zip`);
fs.rmSync(srcZip, { force: true });
const include = ['index.html', 'package.json', 'package-lock.json', '.npmrc', '.gitignore', 'vite.config.js', 'vitest.config.js', 'README.md', 'src', 'assets', 'data', 'tests/unit', 'tests/integration', 'tests/fixtures', 'scripts', 'docs', 'tools'];
execSync(`cd "${root}" && zip -qr "${srcZip}" ${include.join(' ')} -x '*/node_modules/*' '*.DS_Store'`);
console.log('Release written to', path.relative(root, REL));
for (const f of fs.readdirSync(REL)) console.log(' -', f, (fs.statSync(path.join(REL, f)).size / 1024).toFixed(0), 'KiB');
console.log('All gates green:', allGreen);

function combatSection() {
  const balPath = path.join(root, 'tests/output/balance.json');
  if (manifest0.phase < 2 || !fs.existsSync(balPath)) return '';
  const bal = JSON.parse(fs.readFileSync(balPath, 'utf8'));
  const frames = br.evidence.p2_approachFrames || [];
  return `### Corridor-to-combat approach (camera probe, consecutive samples)

| # | state | camera x | camera z | eye height |
|---|---|---|---|---|
${frames.map((f, i) => `| ${i} | ${f.state} | ${f.camera.x} | ${f.camera.z} | ${f.eye.toFixed(3)} |`).join('\n')}

### Combat balance (automated greedy bots through GameController)

${bal.method || ''}

${bal.decks ? Object.entries(bal.decks).map(([deck, strats]) => `#### Deck: ${deck}

| Strategy | Encounter | Tier | Enemies | Win | Avg turns | Avg HP lost | Avg energy | Broken | Removed | Materials/win | D / I / P per win |
|---|---|---|---|---|---|---|---|---|---|---|---|
${Object.entries(strats).flatMap(([st, per]) => Object.entries(per).map(([k, v]) => `| ${st} | ${k} | ${v.tier} | ${v.enemies} | ${(v.winRate * 100).toFixed(0)}% | ${v.avgTurns} | ${v.avgHpLost} | ${v.avgEnergy} | ${v.avgBroken} | ${v.avgRemoved} | ${v.avgMaterials} | ${v.qualityPerWin.damaged} / ${v.qualityPerWin.intact} / ${v.qualityPerWin.pristine} |`)).join('\n')}
`).join('\n') : Object.entries(bal).map(([k, v]) => `| ${k} | ${v.tier} | ${v.enemies} | ${(v.winRate * 100).toFixed(0)}% | ${v.avgHpLeft} | ${v.avgTurns} |`).join('\n')}

Browser test seeds (chosen deterministically by \`scripts/find-test-seeds.mjs\` from real generator output): \`${JSON.stringify(br.seeds || {})}\`
`;
}
