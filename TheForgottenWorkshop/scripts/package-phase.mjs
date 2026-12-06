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
  4: [
    'Stabilization: Vite dep-scan "Request is outdated" root-caused (Node scripts started a dev server that crawled release HTML and was closed mid-scan) and fixed with one shared SSR loader (scripts/lib/viteNode.mjs, regression-tested); card accounting by category in content validation',
    'Generic actor contracts (no boss-ID code): primary/support roles, support cap, summon sequences with duplicate skip, cooldowns ticked on scheduled planning, phases, resources with effective max, flags, condition language, priority AI per phase with fallbacks, immediate ally actions with recursion guard, damage interceptor, defeat triggers, support dismissal on victory',
    '5 new Storage Halls enemies (Button-Eyed Doll 34, Block Caterpillar 42, Wind-up Duck 36, Plush Bear 52, Toy Box Mimic 44) with unique AI, 3 parts each, layered sprites, loot, TR/EN, SFX; 16 normal encounter templates (5 early / 6 mid / 5 late) with weight, difficulty, staging and deterministic seed+room binding',
    'Toy Captain elite (86 HP, 8 Block, Command Drum / Tin Sword / Rank Badge, Command = 12 damage + immediate ally actions, Tin Recruit 14 HP support, cap 2); elite victory opens the Keeper\'s Gate (animated portcullis)',
    'Grand Toy Keeper boss (220 HP, 15 Block, 4 parts, Collection 0/6 with effective max, phase 2 at ≤50% exactly once, Bell cycle Tinling → Blockling → Plush, Perfect Order Prepare/Execute, Reassemble, Support Absorb interceptor, canonical loot and boss reward), arena geometry, boss/elite music, completion flag exact-once and Storage Halls Complete summary (next biome assembly_floor, no auto transition)',
    'Non-combat rooms: Safe Room (heal max(1, floor(MaxHP×20%)), disabled and not consumed at full HP, one use), revisitable Workshop shell, 6 events with original art, exact previews, atomic exact-once choices and pending-on-full-Satchel',
    'Storage Halls decor 25/25 unique types; biome progression quota and gate rule; Phase 01 gate objective demoted to a discovery (never a victory)',
    'Save schema 4 + migration 3→4 with an explicit legacy policy; full-run balance simulation through the production GameController (5 strategies × 100 seeds); merged per-actor meshes + idle distance culling + pick-plane leak fix',
  ],
  5: [
    'Workshop data layers: 30 blueprints / 30 recipes / 30 products (23 equipment, 7 consumables; 15 Tailor, 15 common), 16 modules, 6 Bound Cards, planned Phase 06 IDs reserved; validator checks every reference',
    'WorkshopService atomic operations through GameController (craft, craft module, equip/unequip, upgrade, install/uninstall module, dismantle with confirm, repair, convert 3:1, Satchel expansion 12/16/20/24, card upgrade by type affinity, track recipe, use consumable) — one transaction id, exact-once, nothing partial on failure; equipment modifiers enter the central combat pipeline (no parallel resolver)',
    'Workshop mobile UI (8 tabs) with material allocation preview and explicit quality choice, before/after comparison, Satchel equipment tab, 3-slot combat consumable belt, tracked recipe HUD + part crafting hints, Workshop audio families',
    'Reward screen grouped by source (standard / broken / removed / Precision Salvage) with tracked + craftable summary; progression strip (elite / gate / boss) from real state; hidden seed (no seed UI outside the ?qa=1 / debug profile)',
    'Salvage onboarding coach (3 steps advanced only by committed events, skippable, stored in the profile, reopenable from Help)',
    'Combat feel: 3D targeting states (body silhouette rim vs part-layer mask; eligible / hover / selected / invalid / committed), smart body/part preview equal to the committed result (data-driven tactical consequences, loot, Pristine rule, tracked recipe), damage-type FX + typed enemy reactions; release commits exactly the previewed target',
    'Traversal: hold-to-walk guard (stops at forks, interactable rooms, unresolved fights ahead, sealed gates, bends, dead ends, modals, release) with HUD reason + route hints from seen state only; accelerate / cruise / decelerate step profiles; physical turn pivot; per-room-kind lighting ambience',
    'Asset registry metadata manifest (226 procedural entries: id, atlas region, size, anchor, mask, layer order, pivot, variants) ready for the Phase 12 art swap; save schema 5 + migration 4→5 that grants nothing',
  ],
  6: [
    'Stabilization: preview and commit resolve the same enemy UID + PartInstance id (6 card/target cases asserted equal); the part list never covers the aimed enemy and compacts on 360 px-high screens so it never reaches the hand; SmartPreview runs the real resolver on a clone (no state/RNG/card/reward change)',
    'Generic CharacterDef (data/characters/*.json): energy 3, draw 5, hand 10, 10-card starter deck, resource definition (start/max/turn-start/overflow/reset), starter Blueprints, build families, strengths, art ids; one generic resource on the combat player (no per-character resolver); new opcodes gainRes/spendRes/program/triggerProgram/advanceProgram/cancelProgram/repairMechanism/jamMechanism/markPart/clearMarks',
    'Tailor 50 cards (Thread + Stitch Doll helper); Clockmaker 50 cards (Wind-Up resource with jam-on-overflow, Program Queue with stable id/source/target/delay/trigger/order/cancel/early fire/fallback/exactly-once after reload, Main Mechanism that jams and is repaired, Stuck Gear jam card, Mechanical damage); Carver 50 cards (Sharpness only on Keen effects, dulls by 1; Carve Mark as a central status on the PartInstance, max 3, +2 part damage / +1 dismantle per mark; Precision Salvage keeps Pristine conditional)',
    '210 unique cards (50/50/50 + 20 common + 30 crafted + 10 status/curse/special; Scrap Patch token not counted) with per-language text validation and a reachability audit; reward pools filtered to own + common, 3 options + Skip',
    'Workshop: 60 Blueprints / 60 recipes / 60 products (15 per artisan + 15 common), 30 modules, 30 Bound Cards; another artisan\'s discoveries are never offered; All / Mine / Common filters; 18 materials, Satchel 8→24, no new currency',
    'Character select (portrait, story, HP, resource, playstyle, builds, strengths, starter deck, starter Blueprints), choice remembered in the profile and fixed for the run, seed still hidden; per-character HUD (resource label + value + pips, Mechanism state text, Program Queue chips with delay, Carve Mark pips on parts) that never covers the hand, intents or End Turn',
    'Procedural art for the artisans (portraits, select images, first-person hands per character, resource icons, 30 product icons, 14 emblems, card art for every new card); asset manifest extended beyond the 226 Phase 05 entries; 9 new audio cues',
    'Save schema 6 + migration 5→6 (Phase 01–05 saves load as the Tailor; never converted to another artisan; nothing granted); 18-run artisan balance matrix + 6 targeted runs through the production GameController',
  ],
};
const PHASE_META = {
  1: { name: '3D Dungeon Foundation', next: 'PHASE 02 — Tactical Combat Engine', video: 'phase01_walk_turn_backtrack.webm' },
  2: { name: 'Tactical Combat Engine', next: 'PHASE 03 — Salvage & Inventory', video: 'phase02_corridor_combat_reward.webm' },
  3: { name: 'Salvage, Inventory & Combat UX Upgrade', next: 'PHASE 04 — Storage Halls Complete', video: 'phase03_drag_salvage_loot.webm', extraVideos: ['phase02_corridor_combat_reward.webm'] },
  4: { name: 'Storage Halls Complete & Balance Stabilization', next: 'PHASE 05 — Workshop & Crafting', video: 'phase04_keeper_boss_complete.webm', extraVideos: ['phase03_drag_salvage_loot.webm', 'phase02_corridor_combat_reward.webm'] },
  5: { name: 'Workshop, Crafting, Salvage UX & Game Feel Upgrade', next: 'PHASE 06 — (awaiting the Phase 06 specification)', video: 'phase05_workshop_combat.webm', extraVideos: ['phase04_keeper_boss_complete.webm', 'phase03_drag_salvage_loot.webm'] },
  6: { name: 'Three Artisans & Complete First Playable Edition', next: 'PHASE 07 — (awaiting the Phase 07 specification; not started)', video: 'phase05_workshop_combat.webm', extraVideos: ['phase04_keeper_boss_complete.webm'] },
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

const fcPath = path.join(root, 'tests/output/final_bundle_check.json');
const finalCheck = fs.existsSync(fcPath) ? JSON.parse(fs.readFileSync(fcPath, 'utf8')) : null;
const histPath = path.join(root, 'tests/output/browser_run_history.json');
const runHistory = fs.existsSync(histPath) ? JSON.parse(fs.readFileSync(histPath, 'utf8')) : null;

// 4) phase status
const allGreen = unit.failed === 0 && vt.status === 0 && br.failed === 0 && cv.status === 0 && (!finalCheck || finalCheck.failed === 0);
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
  openIssues: manifest0.phase >= 6 ? [
    'Physical Android device testing and GPU performance measurement NOT RUN (no device in this environment).',
    'Manual human playtest NOT RUN. Balance numbers are 18 matrix + 6 targeted bot runs (plus 3 harness smoke runs) through the production GameController — a small sample, indicative only.',
    'Audio (including the 9 new artisan cues) was exercised only as API/play counters in headless Chromium; real listening NOT RUN.',
    'Balance risk — Carver: the 18-run matrix ran on the pre-tuning build (Carver 1/6 completions, 4 of 5 defeats at the Toy Captain). After data-only tuning of two Carver starter cards the same seeds gave 2/5 in targeted runs; still the weakest artisan for the bots.',
    'Balance risk — Clockmaker: 4/6 completions in the matrix (both defeats at the late encounter sh_l03 after attrition; 75 max HP); 0/1 in the one targeted Program-build run. From full HP the Clockmaker wins sh_l03 4/4 in encounter diagnostics. No further tuning: the targeted-run budget was spent.',
    'Mechanic counters were not captured for the 18 matrix runs (instrumentation bug found afterwards; outcomes unaffected); the 6 targeted runs carry them.',
    'Satchel expansion and Pristine-by-conversion were not chosen by the bots in any balance run (expansion 0, conversion→Pristine 0). Both operations are proven by unit tests and the Phase 05 Workshop UI scenario; Pristine was reached through precision dismantle once (Carver).',
    'Workshop UI scenarios grant materials with the QA-only qaFillInventory fixture (unreachable without ?qa=1); balance bots never use it.',
    'Final art is not integrated (Phase 12): portraits, hands, icons and card art are procedural placeholders addressed by stable asset ids.',
    'Saves made from a file:// copy are tied to that file origin; use Export/Import to move between builds. Storage Halls Complete is not the end of the game; the Assembly Floor is recorded but locked.',
  ] : manifest0.phase >= 5 ? [
    'Physical Android device testing and GPU performance measurement NOT RUN (no device in this environment).',
    'Audio (including the new Workshop sound families) was exercised only as API/unlock state and play counters in headless Chromium; real listening NOT RUN.',
    'Manual human playtest NOT RUN; balance numbers come from five automated bot strategies (5 seeds each) through the production GameController, not from people.',
    'Balance risk: with the Workshop the bots complete Storage Halls far more often (60–100%) than the same seeds without it (0–40%) and than the Phase 04 100-seed baseline (31–59%). Diagnostic ablation shows that any half of the Workshop toolkit alone flips most runs, i.e. the base biome sits on a narrow edge and the Workshop is a large power step. Only data-side tuning was applied (card upgrade cost +1 Damaged, Padded Vest / Apron max HP trimmed); no canonical value or enemy part mechanic was changed. A sample of 5 seeds per strategy is small — treat the rates as indicative.',
    'Final art is not integrated (Phase 12): all Workshop products, modules, icons and enemy layers are procedural placeholders; the asset manifest describes the slots the final assets will fill.',
    'Workshop UI scenarios grant materials with the QA-only qaFillInventory fixture (unreachable without ?qa=1) so every operation can be exercised by touch; the balance bots never use it and only spend their own salvage.',
    'Hand-size layout screenshots still use the QA-only qaSetHand fixture; one event scenario fills the Satchel with qaFillInventory to exercise the full-inventory pending path.',
    'Blueprints/products reach 30 of the 60 full-game target, modules 16 of 30, crafted cards 6 of 30 (Phase 05 scope); the next biome (Assembly Floor) is recorded but locked.',
    'Saves made from a file:// copy are tied to that file origin; use Export/Import to move between builds.',
  ] : manifest0.phase >= 4 ? [
    'Physical Android device testing and GPU performance measurement NOT RUN (no device in this environment).',
    'Audio playback was exercised only as API/unlock state and play counters in headless Chromium; real listening NOT RUN.',
    'Manual human playtest NOT RUN; balance numbers come from five automated bot strategies through the production GameController (see Balance Report), not from people.',
    'Balance: the Selective Part Break / Selective Dismantle / Adaptive Hybrid bots complete the biome less often than Body Rush; boss fights of the Defensive and Dismantle bots are long. Reported, not hidden; no canonical value was changed to mask it.',
    'Hand-size layout screenshots (1/4/5/7/10) still use the QA-only qaSetHand fixture in the browser; the same sizes are reached with real cards through the production deck lifecycle in a unit test.',
    'One event scenario fills the Satchel with the QA-only qaFillInventory fixture to exercise the full-inventory pending path (no HP, card, energy or flag is touched).',
    'Workshop is a revisitable shell: crafting, research and Satchel upgrades are Phase 05. Next biome (Assembly Floor) is recorded but locked.',
    'Saves made from a file:// copy are tied to that file origin; use Export/Import to move between builds.',
  ] : [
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
${finalCheck ? `| Final release bundle re-check (\`${finalCheck.filter}\`) | ${finalCheck.failed ? 1 : 0} | ${finalCheck.passed}/${finalCheck.total} scenarios · ${finalCheck.checks - finalCheck.failedChecks}/${finalCheck.checks} checks — ${finalCheck.reason} |\n` : ''}| Physical Android device | — | **NOT RUN** (no device/emulator in this environment) |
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

${(br.reruns || []).length ? `### Scenarios re-run (original failures kept on record)\n\n| Scenario | Original | Original failed checks / errors | Re-run | Reason |\n|---|---|---|---|---|\n${br.reruns.map((r) => `| ${r.name.replace(/\|/g, '/')} | ${r.originalStatus} | ${[...r.originalFailedChecks, ...r.originalErrors].join('; ').replace(/\|/g, '/').replace(/\n/g, ' ').slice(0, 300)} | ${r.rerunStatus} | ${r.reason} |`).join('\n')}\n\nThe product build was not changed between the full run and these re-runs; the reason column says what, if anything, changed (test scripts only) and why each was re-run.\n` : ''}
${runHistory ? `### Browser run history this phase (earlier runs kept on record)\n\n| # | Build | Result | What happened |\n|---|---|---|---|\n${runHistory.runs.map((h, i) => `| ${i + 1} | ${h.build} | ${h.result} | ${h.note.replace(/\|/g, '/')} |`).join('\n')}\n\n${runHistory.summary}\n\n` : ''}### Motion evidence (camera probe during one forward move, sequential frames)

| frame | animating | camera x | camera z | yaw |
|---|---|---|---|---|
${(ev.moveFrames || []).map((f) => `| ${f.i} | ${f.animating} | ${f.camera.x} | ${f.camera.z} | ${f.camera.yaw} |`).join('\n')}

Screenshots at 2× DPR take longer than one 0.44 s move under software GL, so only the first captured frame is mid-move; the camera probe confirms interpolation (value strictly between tiles). For continuous motion see the recorded video and \`motion_strip_from_video_4fps.png\` (12 consecutive frames at 4 fps from the same session).

Route walked by touch to the Keeper's Gate (seed ${br.seeds?.MAIN?.seed || '-'}): ${br.pathLog.length} tile moves, camera verified at \`tile×4 m\` after each arrival.

${combatSection()}

${p04Section()}

${p05Section()}

${p06Section()}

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

// 6b) Phase 04+: balance report (full-run simulation through the production GameController)
if (manifest0.phase >= 4) fs.writeFileSync(path.join(REL, `TheForgottenWorkshop_${P}_Balance_Report.md`), manifest0.phase >= 6 ? balanceReportP06() : manifest0.phase >= 5 ? balanceReportP05() : balanceReport());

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
  .replace(/\{\{BALANCE\}\}/g, () => { const f = path.join(root, 'tests/output/fullrun_balance.json'); if (!fs.existsSync(f)) return ''; const S = JSON.parse(fs.readFileSync(f, 'utf8')).strategies; return `\n| Strateji | Tamamlama | Elite zaferi | Boss'a ulaşma | Boss zaferi |\n|---|---|---|---|---|\n${Object.entries(S).map(([k, v]) => `| ${k} | ${(v.completionRate * 100).toFixed(0)}% | ${(v.eliteWinRate * 100).toFixed(0)}% | ${(v.bossReachRate * 100).toFixed(0)}% | ${(v.bossVictoryRate * 100).toFixed(0)}% |`).join('\n')}\n`; })
  .replace(/\{\{BALANCE_CMP\}\}/g, () => { const rd = (f) => { const q = path.join(root, 'tests/output', f); return fs.existsSync(q) ? JSON.parse(fs.readFileSync(q, 'utf8')).strategies : null; }; const W = rd('fullrun_balance.json'), C = rd('fullrun_balance_control.json'), B = rd('fullrun_balance_phase04.json'); if (!W) return ''; const f = (x) => (x == null ? '—' : `${(x * 100).toFixed(0)}%`); return `\n| Strateji | Workshop'lu | Kontrol (Workshop'suz) | Phase 04 referansı |\n|---|---|---|---|\n${Object.keys(W).map((k) => `| ${k} | ${f(W[k].completionRate)} | ${f(C?.[k]?.completionRate)} | ${f(B?.[k]?.completionRate)} |`).join('\n')}\n`; })
  .replace(/\{\{BALANCE_P06\}\}/g, () => { const f = path.join(root, 'tests/output/fullrun_balance_p06.json'); if (!fs.existsSync(f)) return ''; const o = JSON.parse(fs.readFileSync(f, 'utf8')); const N = { tailor: 'Terzi', clockmaker: 'Saatçi', carver: 'Oymacı' }; return `\n| Zanaatkâr | Matris tamamlama (18, ayar öncesi) | Elite zaferi | Boss zaferi / ulaşma | Hedefli koşular (son build) |\n|---|---|---|---|---|\n${Object.keys(N).map((ch) => { const a = o.byCharacter[ch].all; const t = o.targetedByCharacter[ch]; return `| ${N[ch]} | ${a.completed}/${a.runs} | ${a.eliteWins} | ${a.bossWins}/${a.bossReached} | ${t.runs ? `${t.completed}/${t.runs}` : '—'} |`; }).join('\n')}\n`; })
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
const extraEv = [];
if (manifest0.phase >= 4) {
  for (const [src, dst] of [['tests/output/fullrun_balance.json', 'fullrun_balance.json'], ['tests/output/fullrun_balance_control.json', 'fullrun_balance_control_no_workshop.json'], ['tests/output/fullrun_balance_phase04.json', 'fullrun_balance_phase04_baseline.json'], ['tests/output/fullrun_balance_p06.json', 'fullrun_balance_p06.json'], ['tests/fixtures/traces/fullrun_body_rush.json', 'traces/fullrun_body_rush.json'], ['tests/fixtures/traces/fullrun_selective_dismantle.json', 'traces/fullrun_selective_dismantle.json']]) {
    if (!fs.existsSync(path.join(root, src))) continue;
    fs.mkdirSync(path.dirname(path.join(evDir, dst)), { recursive: true });
    fs.copyFileSync(path.join(root, src), path.join(evDir, dst));
    extraEv.push(dst);
  }
}
// Real 2x-DPR PNG captures are converted to high-quality JPEG (same frames) to keep the download phone-friendly.
const jpgDir = path.join(evDir, 'screens_jpg');
fs.rmSync(jpgDir, { recursive: true, force: true });
fs.mkdirSync(jpgDir);
for (const f of fs.readdirSync(path.join(evDir, 'screens')).filter((x) => x.endsWith('.png'))) {
  const r = sh(`ffmpeg -loglevel error -y -i "${evDir}/screens/${f}" -q:v 2 "${jpgDir}/${f.replace(/\.png$/, '.jpg')}"`);
  if (r.status !== 0) fs.copyFileSync(path.join(evDir, 'screens', f), path.join(jpgDir, f));
}
execSync(`cd "${evDir}" && zip -qr "${evZip}" screens_jpg ${PM.video} ${(PM.extraVideos || []).filter((v) => fs.existsSync(path.join(evDir, v))).join(' ')} results.json seed-audit.json ${extraEv.join(' ')} ${fs.existsSync(path.join(evDir, 'balance.json')) ? 'balance.json' : ''} ${fs.existsSync(path.join(evDir, 'motion_strip_from_video.png')) ? 'motion_strip_from_video.png' : ''}`);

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

function balanceReport() {
  const fr = JSON.parse(fs.readFileSync(path.join(root, 'tests/output/fullrun_balance.json'), 'utf8'));
  const S = fr.strategies;
  const NAMES = { body_rush: 'Body Rush', defensive: 'Defensive / Balanced', selective_part_break: 'Selective Part Break', selective_dismantle: 'Selective Dismantle', adaptive_hybrid: 'Adaptive Hybrid' };
  const pct = (x) => `${(x * 100).toFixed(1)}%`;
  const row = (label, f) => `| ${label} | ${Object.keys(S).map((k) => f(S[k])).join(' | ')} |`;
  const head = `| Metric | ${Object.keys(S).map((k) => NAMES[k] || k).join(' | ')} |\n|---|${Object.keys(S).map(() => '---').join('|')}|`;
  const ord = (x) => (x.includes('elite') ? 3 : x.includes('boss') ? 4 : /^sh_e0/.test(x) ? 0 : /^sh_m0/.test(x) ? 1 : 2);
  const encIds = [...new Set(Object.values(S).flatMap((v) => Object.keys(v.encounters)))].sort((a, b) => ord(a) - ord(b) || a.localeCompare(b));
  const picks = {};
  for (const v of Object.values(S)) for (const [c, n] of Object.entries(v.cardPicks || {})) picks[c] = (picks[c] || 0) + n;
  const topPicks = Object.entries(picks).sort((a, b) => b[1] - a[1]);
  const isoPath = path.join(root, 'tests/output/balance.json');
  const iso = fs.existsSync(isoPath) ? JSON.parse(fs.readFileSync(isoPath, 'utf8')) : null;
  return `# The Forgotten Workshop — Phase ${PP} Balance Report

Build v${pkg.version} · content ${manifest.contentVersion} · generated ${new Date().toISOString()}

## 1. Method

* **Full Storage Halls runs**, ${fr.runsPerStrategy || 100} seeds (\`${fr.seeds}\`) × ${Object.keys(S).length} strategies = ${(fr.runsPerStrategy || 100) * Object.keys(S).length} runs, produced by \`npm run balance:fullrun\` (\`scripts/balance-fullrun.mjs\`, bot in \`tests/sim/fullRunBot.js\`).
* Every run starts from \`createRun\` with the Tailor (80 HP) and only issues **player commands** through the production \`GameController\` (move/turn/interact, play card, end turn, claim/leave salvage, choose/skip card, claim cache, rest, event choice, discard, claim pending). Same EffectResolver, RewardAuthority, RNG streams and room services as the game. **No debug HP, free cards, energy or buffs.**
* The bot explores with BFS, resolves the quota rooms it reaches, reserves Safe Rooms for when it is hurt, takes card rewards by a per-strategy score, and must beat the Toy Captain to open the gate before facing the Keeper.
* ${fr.method || ''}
* Wall time of the simulation: ${Math.round((fr.wallMs || 0) / 1000)} s. Numbers are bot behaviour, **not human playtests** (manual playtest NOT RUN).

Strategies: **Body Rush** (always body damage), **Defensive/Balanced** (block first when threatened), **Selective Part Break** (breaks offensive parts first), **Selective Dismantle** (dismantles parts for Intact/Pristine salvage), **Adaptive Hybrid** (switches between body and part focus by intent and HP).

## 2. Run-level results

${head}
${row('Biome completion rate', (v) => pct(v.completionRate))}
${row('Elite (Toy Captain) win rate', (v) => pct(v.eliteWinRate))}
${row('Boss reach rate', (v) => pct(v.bossReachRate))}
${row('Avg HP at boss start', (v) => v.avgHpAtBoss)}
${row('Boss victory rate (when reached)', (v) => pct(v.bossVictoryRate))}
${row('Boss wins: body-only / part-focused', (v) => `${v.bossVictories.bodyOnly} / ${v.bossVictories.partFocused}`)}
${row('Avg turns per combat', (v) => v.avgCombatTurns)}
${row('Avg boss turns', (v) => v.avgBossTurns)}
${row('Avg HP lost per combat', (v) => v.avgHpLostPerCombat)}
${row('Combats per run', (v) => v.combatsPerRun)}
${row('Safe Room uses per run', (v) => v.safeRoomUsesPerRun)}
${row('Final deck size', (v) => v.finalDeckSize)}
${row('Satchel fill at end (0–1)', (v) => v.inventoryFill)}
${row('Parts broken / removed per run', (v) => `${v.partsPerRun.broken} / ${v.partsPerRun.removed}`)}
${row('Materials D / I / P per run', (v) => `${v.qualityPerRun.damaged} / ${v.qualityPerRun.intact} / ${v.qualityPerRun.pristine}`)}
${row('Card skips per run', (v) => v.skipsPerRun)}
${row('Steps per run', (v) => v.stepsPerRun)}

### Where runs end (defeats by encounter)

${head.replace('Metric', 'Encounter')}
${[...new Set(Object.values(S).flatMap((v) => Object.keys(v.defeatCauses)))].sort().map((e) => `| ${e} | ${Object.keys(S).map((k) => S[k].defeatCauses[e] || 0).join(' | ')} |`).join('\n')}

## 3. Encounter-level results (win rate · avg turns · avg HP lost)

${head.replace('Metric', 'Encounter')}
${encIds.map((e) => `| ${e} | ${Object.keys(S).map((k) => { const x = S[k].encounters[e]; return x ? `${pct(x.winRate)} · ${x.avgTurns} · ${x.avgHpLost} (n=${x.fights})` : '—'; }).join(' | ')} |`).join('\n')}

## 4. Card economy

Picks over all strategies (top 20): ${topPicks.slice(0, 20).map(([c, n]) => `${c} ${n}`).join(', ')}.
Never picked: ${['tl_basting', 'tl_lockstitch', 'tl_threading', 'tl_measuring_tape', 'tl_mend', 'tl_tailors_chalk', 'tl_unpick', 'tl_measure_twice', 'tl_cutting_table', 'tl_patient_hem', 'tl_scrap_bin', 'tl_reinforced_seam'].filter((c) => !picks[c]).join(', ') || 'none of the checked commons'} (bot scoring, not a player-preference measurement).
Reward card rarity weights after Phase 04: common 3 / uncommon 1.2 / rare 0.45 (normal fights); elite and boss use the context weights from \`data/enemies/storage_halls.json\` (common 2 / uncommon 2 / rare 1).

## 5. Canonical values and deviations

**No canonical value was changed.** Canonical numbers asserted by unit tests (\`tests/unit/phase04.test.js\`): enemy HP (Doll 34, Caterpillar 42, Duck 36, Bear 52, Mimic 44, Captain 86, Tin Recruit 14, Keeper 220, Tinling 12, Blockling 18, Plush 16), Captain 8 Block / Command 12 / cap 2, Keeper 15 Block / phase 2 at ≤50% / Collection 0–6 / cap 2, all four Keeper part numbers and broken/removed effects, Perfect Order 20 (16 with broken Making Core), Reassemble +3/+1 cd 3, Support Absorb cd 2, Safe Room 20%, boss reward 3 cards + 2 Mechanism + 1 Wood + 1 Ornament.

Authored (non-canonical, GDD gives no number) values tuned in Phase 04 from the simulation:

| Item | Phase 04 value | Why |
|---|---|---|
| Tailor max HP | 72 → **80** | GDD Ek B lists no canonical Tailor HP; with 6–8 fights + elite + boss per biome, 72 HP made full runs fail before the boss for every strategy (0% completion in the first audit) |
| Patched Rabbit nibble / hop | 6 · 3×2 | early-fight pressure aligned with the new early templates |
| Wooden Sentry thrust / rattle | 8 · 5 | — |
| Tin Mouse gnaw | 4 | triple-mouse late template was the top killer |
| Button-Eyed Doll needle / unpick | 3×2 · 5 | — |
| Block Caterpillar headbutt / curl-up block | 9 · 10 | — |
| Wind-up Duck release / peck | 13 · 6 | wind-up telegraph pays off without one-shotting |
| Plush Bear maul / hug | 11 · 7 | — |
| Toy Box Mimic bite / barrage / creak taut | 11 · 2×3 · 1 | — |
| Toy Captain saber / Command cd / summon cd / Parade Guard | 7 · 4 · 5 · 6 every 3rd turn | Command damage stays canonical 12 |
| Keeper claw / stomp / sweep / Prepare block | 9 · 7 · 3×3 · 6 | Perfect Order Execute keeps the canonical 20 |
| New Tailor cards | Stuffing Salve, Reinforced Seam, Shearing Flurry, Pull Taut, Frayed Edge | give part-focused and defensive decks real options (card pool 29 → 34 collectible) |

## 6. Findings (honest)

1. **Defensive/Balanced and Body Rush are the most reliable full-run strategies** (${pct(S.defensive.completionRate)} and ${pct(S.body_rush.completionRate)} completion; Defensive wins the Keeper more often once it gets there, ${pct(S.defensive.bossVictoryRate)} vs ${pct(S.body_rush.bossVictoryRate)}, Body Rush reaches the boss more often, ${pct(S.body_rush.bossReachRate)} vs ${pct(S.defensive.bossReachRate)}). Part-focused bots (${pct(S.selective_part_break.completionRate)} / ${pct(S.selective_dismantle.completionRate)}) and the hybrid (${pct(S.adaptive_hybrid.completionRate)}) finish less often, mostly because they spend more turns per fight and lose more runs before or at the Toy Captain.
2. **Salvage pays in materials, not survival:** Selective Dismantle removes ${S.selective_dismantle.partsPerRun.removed} parts and gets ${S.selective_dismantle.qualityPerRun.intact} Intact materials per run vs ${S.body_rush.qualityPerRun.intact} for Body Rush. Pristine stays at 0 for the bots (requires removing an Exposed, never-broken part — the bots do not plan Expose → Dismantle).
3. **Boss fights are long for the Defensive (${S.defensive.avgBossTurns} turns) and Dismantle bots;** the Keeper is beaten ${S.defensive.bossVictories.bodyOnly} times body-only vs ${S.defensive.bossVictories.partFocused} part-focused by Defensive, while Dismantle wins are all part-focused (${S.selective_dismantle.bossVictories.partFocused}).
4. **The elite is the main wall for the Adaptive Hybrid bot** (${S.adaptive_hybrid.defeatCauses.sh_elite_captain || 0} of its defeats). Command (12 + immediate recruit attacks) punishes slow fights.
5. Every normal template is beaten by every strategy most of the time: early 100%, mid ≥97%, late ${(() => { const v = Object.values(S).flatMap((x) => Object.entries(x.encounters).filter(([k]) => /^sh_l0/.test(k)).map(([, y]) => y.winRate)); return `${pct(Math.min(...v))}–${pct(Math.max(...v))}`; })()} win rate (weakest: ${(() => { let w = null; for (const [k, x] of Object.entries(S)) for (const [e, y] of Object.entries(x.encounters)) if (/^sh_l0/.test(e) && (!w || y.winRate < w.r)) w = { k, e, r: y.winRate }; return `${w.e} for ${NAMES[w.k]}`; })()}). Losses come from accumulated HP attrition, which is the intended roguelite pressure.
6. The Satchel is ~full at the end of a run for every strategy (crafting/upgrades arrive in Phase 05), so late salvage is often left pending.

${iso ? `## 7. Isolated encounter matrix (fresh HP, starter deck)\n\n${iso.method}\n\n${Object.entries(iso.decks).map(([deck, strats]) => `#### ${deck}\n\n| Strategy | Encounter | Tier | Win | Avg turns | Avg HP lost |\n|---|---|---|---|---|---|\n${Object.entries(strats).flatMap(([st, per]) => Object.entries(per).map(([k, v]) => `| ${st} | ${k} | ${v.tier} | ${(v.winRate * 100).toFixed(0)}% | ${v.avgTurns} | ${v.avgHpLost} |`)).join('\n')}`).join('\n\n')}\n` : ''}
`;
}

function p04Section() {
  if (manifest0.phase < 4) return '';
  const e = br.evidence.p04 || {};
  const pf = br.performanceP4 || {};
  const rh = e.replayHttp || {}, rf = e.replayFile || {};
  const enc = e.encounters || {};
  const encSeeds = br.p04EncounterSeeds || {};
  const evs = e.events || {};
  const states = pf.states || {};
  return `## 5b. Phase 04 runtime evidence

### Stabilization (work package A)

* **Vite dep-scan errors — root cause:** the Node helper scripts (content validation, seed finder, legacy fixture) each started a full Vite dev server only to SSR-load modules. That server's dependency optimizer crawled every HTML file under the project (including \`release/*/…Standalone.html\` and \`dist/\`), and the scripts closed the server while the scan was still running, which aborted pending transforms with "Request is outdated". **Fix (not a log filter):** one shared loader \`scripts/lib/viteNode.mjs\` (\`configFile:false\`, \`optimizeDeps.noDiscovery\`, no HMR/watch, closed in \`finally\`), the dev server's \`optimizeDeps.entries\` restricted to the two real entry pages and its watcher ignoring build outputs. A unit test runs the scripts and asserts the error text never appears.
* **Card accounting** is printed by \`validate:content\` (section 2 above) by category: base definitions, collectible Tailor cards, starter, reward-eligible by rarity, status/curse, tokens, upgrade variants, progress toward the 210-card target.

### 16 normal encounter templates (walked into by touch, one enemy turn each)

| Template | Seed · room · steps | Enemies | Intents shown | HP lost after 1 enemy turn |
|---|---|---|---|---|
${Object.entries(enc).filter(([, v]) => v && v.defs).map(([k, v]) => `| ${k} | ${encSeeds[k] ? `${encSeeds[k].seed} · ${encSeeds[k].room} · ${encSeeds[k].steps}` : '-'} | ${v.defs.join(' + ')} | ${v.intents.join(', ')} | ${v.hpLost} |`).join('\n')}

### Six events (runtime)

| Event | Seed · room | Option taken | Result (HP loss / heal / materials / card) |
|---|---|---|---|
${Object.entries(evs).map(([k, v]) => `| ${k} | ${v.seed} · ${v.room} | ${v.choice} | ${v.result.hpLoss} / ${v.result.heal} / ${v.result.materials.map((m) => `${m.mat}×${m.qty}`).join(', ') || '—'} / ${v.result.card || '—'} |`).join('\n')}

### Full-biome runtime replays (seed + command trace)

| Run | Build | Trace | Commands | Result | Wall time |
|---|---|---|---|---|---|
| HTTP + 12 reload checkpoints | web | \`${rh.seed}\` (${rh.strategy}) | ${rh.commands} | Storage Halls Complete, HP ${rh.hp} | ${rh.seconds} s |
| file:// **offline** standalone | standalone | \`${rf.seed}\` (${rf.strategy}) | ${rf.commands} | Storage Halls Complete, HP ${rf.hp} | ${rf.seconds} s |

Traces: \`tests/fixtures/traces/\` (also in the VisualEvidence ZIP). They were produced by \`scripts/make-fullrun-trace.mjs\` (bot through the production GameController, then re-executed independently to prove the commands alone reproduce the completion) and replayed in the browser through \`__TFW__.qaCommand\`, which routes each recorded command through the same input router / combat command / controller path as the UI. No state is written by the harness.

Reload checkpoints in the HTTP replay (flush → reload → Continue → domain state compared byte-for-byte):
${Object.entries(rh.reloads || {}).map(([k, v]) => `- ${v ? '✅' : '❌'} ${k} (command ${rh.checkpoints?.[k]})`).join('\n')}

Safe Room rests observed in the replay: ${(rh.rests || []).map((r) => `${r.before}→${r.after}/${r.max}`).join(', ') || 'none'} (expected heal = min(missing, max(1, floor(MaxHP × 0.20)))).

### Performance states (SwiftShader software GL, 844×390 @1×, NOT a device)

| State | Draw calls | Triangles | Avg frame ms | p95 ms | Geometries | Textures |
|---|---|---|---|---|---|---|
${Object.entries(states).map(([k, v]) => `| ${k} | ${v.drawCalls} | ${v.triangles} | ${v.frameMsAvg} | ${v.frameMsP95} | ${v.geometries} | ${v.textures} |`).join('\n')}

Reference (earlier QA reports, same harness): Phase 02 exploration / combat draw calls 36 / 51; Phase 03 42 / 78. Phase 04 optimizations: one merged mesh per actor (base + part layers in one draw call, the per-layer quads kept only for debris and hit probes), distance culling of idle room actors, shared pick-plane geometry/material (was leaking one geometry per rebuild). Physical Android FPS/thermal/memory: **NOT RUN**.`;
}

function p05Section() {
  if (manifest0.phase < 5) return '';
  const p5 = br.results.filter((r) => /^P05 /.test(r.name));
  return `## 5c. Phase 05 runtime scenarios (touch, real build)

| Result | Scenario | Checks |
|---|---|---|
${p5.map((r) => `| ${r.status === 'passed' ? 'PASS' : 'FAIL'} | ${r.name.replace(/\|/g, '/')} | ${r.checks.filter((c) => c.ok).length}/${r.checks.length} |`).join('\n')}

Viewports for targeting / smart preview: 640×360, 844×390, 880×360. Every Workshop operation is issued by tapping the real UI; the domain result is read back from the run state and compared with the preview. The Phase 04 schema-4 mid-boss export (\`tests/fixtures/save_phase04_boss_export.json\`) is imported in the browser and migrated to schema 5 without any free equipment, materials or completed blueprints.`;
}

function balanceReportP05() {
  const rd = (f) => { const p = path.join(root, 'tests/output', f); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null; };
  const fr = rd('fullrun_balance.json'), ctl = rd('fullrun_balance_control.json'), p4 = rd('fullrun_balance_phase04.json');
  const S = fr.strategies;
  const K = Object.keys(S);
  const NAMES = { body_rush: 'Body Rush', defensive: 'Defensive / Balanced', selective_part_break: 'Selective Part Break', selective_dismantle: 'Selective Dismantle', adaptive_hybrid: 'Adaptive Hybrid' };
  const pct = (x) => (x == null ? '—' : `${(x * 100).toFixed(0)}%`);
  const head = (m) => `| ${m} | ${K.map((k) => NAMES[k] || k).join(' | ')} |\n|---|${K.map(() => '---').join('|')}|`;
  const row = (label, f) => `| ${label} | ${K.map((k) => f(S[k], k)).join(' | ')} |`;
  const cmp = (label, key) => `| ${label} | ${K.map((k) => `${pct(S[k][key])} · ${pct(ctl?.strategies[k]?.[key])} · ${pct(p4?.strategies[k]?.[key])}`).join(' | ')} |`;
  const ops = ['craft', 'equip', 'upgrade', 'craft_module', 'install', 'card_upgrade', 'convert', 'expand', 'repair', 'dismantle'];
  const prods = {};
  for (const v of Object.values(S)) for (const [p, n] of Object.entries(v.workshop?.equippedProducts || {})) prods[p] = (prods[p] || 0) + n;
  return `# The Forgotten Workshop — Phase ${PP} Balance Report

Build v${pkg.version} · content ${manifest.contentVersion} · generated ${new Date().toISOString()}

## 1. Method

* **Full Storage Halls runs with the Workshop:** ${fr.runsPerStrategy} seeds (\`${fr.seeds}\`) × ${K.length} strategies = ${fr.runsPerStrategy * K.length} runs (\`npm run balance:fullrun\`, bot \`tests/sim/fullRunBot.js\` + \`tests/sim/workshopBot.js\`).
* **Same-seed control without the Workshop:** ${ctl ? `${ctl.runsPerStrategy} × ${Object.keys(ctl.strategies).length} = ${ctl.runsPerStrategy * Object.keys(ctl.strategies).length} runs (\`TFW_NO_WORKSHOP=1\`)` : 'not available'}.
* **Phase 04 baseline:** the v0.4.0 100-seed × 5-strategy audit (\`fullrun_balance_phase04_baseline.json\`). Different seed set and sample size — a reference level, not a paired comparison.
* Every run starts from \`createRun\` (Tailor, 80 HP) and issues only **player commands** through the production \`GameController\`: movement, combat, salvage, rewards, rooms, and every Workshop operation (\`CMD.WORKSHOP\` craft / craft_module / equip / upgrade / install / card_upgrade / convert / expand / repair / dismantle, \`CMD.USE_CONSUMABLE\` in combat and outside). Materials come only from the bot's own salvage, caches and events. **No debug HP, free materials, unlimited energy or fake equipment.**
* Workshop policy of the bot (per strategy weights): craft a better product and equip it into the weakest slot → convert only when that alone unlocks the best item → upgrade equipped items → repair → up to 2 card upgrades per visit → modules (socket / slot / unique checks first) → consumables → expand the Satchel at ≥70% fill. It detours to a Workshop when it is worthwhile and ≤7 steps away.
* Sample size was kept proportionate (25 + 25 runs) as the specification asks; no 500-run sweep. **Disclosure:** while diagnosing the result in §4, about 175 additional cheap diagnostic runs were executed with the \`TFW_WS_ABLATE\` switch (subsets of the Workshop toolkit disabled). They are not part of the reported numbers.
* Numbers are bot behaviour — **manual playtest NOT RUN**.

## 2. With Workshop · without (same seeds) · Phase 04 baseline

${head('Metric (Workshop · control · P04)')}
${cmp('Biome completion', 'completionRate')}
${cmp('Elite (Toy Captain) win', 'eliteWinRate')}
${cmp('Boss reach', 'bossReachRate')}
${cmp('Boss victory (when reached)', 'bossVictoryRate')}
| Avg HP at boss start | ${K.map((k) => `${S[k].avgHpAtBoss ?? '—'} · ${ctl?.strategies[k]?.avgHpAtBoss ?? '—'} · ${p4?.strategies[k]?.avgHpAtBoss ?? '—'}`).join(' | ')} |

## 3. Run-level results with the Workshop

${head('Metric')}
${row('Avg turns per combat', (v) => v.avgCombatTurns)}
${row('Avg boss turns', (v) => v.avgBossTurns)}
${row('Avg HP lost per combat', (v) => v.avgHpLostPerCombat)}
${row('Combats per run', (v) => v.combatsPerRun)}
${row('Safe Room uses per run', (v) => v.safeRoomUsesPerRun)}
${row('Final deck size', (v) => v.finalDeckSize)}
${row('Parts broken / removed per run', (v) => `${v.partsPerRun.broken} / ${v.partsPerRun.removed}`)}
${row('Materials D / I / P per run', (v) => `${v.qualityPerRun.damaged} / ${v.qualityPerRun.intact} / ${v.qualityPerRun.pristine}`)}
${row('Workshop visits per run', (v) => v.workshop?.visitsPerRun ?? '—')}
${ops.map((o) => row(`Workshop ${o} per run`, (v) => v.workshop?.opsPerRun?.[o] ?? 0)).join('\n')}
${row('Consumables used per run', (v) => v.workshop?.consumablesUsedPerRun ?? '—')}
${row('Equipped items at end / avg level index', (v) => `${v.workshop?.equippedPerRun ?? '—'} / ${v.workshop?.avgEquipLevel ?? '—'}`)}
${row('Modules installed per run', (v) => v.workshop?.modulesInstalledPerRun ?? '—')}
${row('Upgraded cards / Bound Cards per run', (v) => `${v.workshop?.upgradedCardsPerRun ?? '—'} / ${v.workshop?.boundCardsPerRun ?? '—'}`)}
${row('Blueprints known at end', (v) => v.workshop?.blueprintsKnown ?? '—')}
${row('Final max HP', (v) => v.workshop?.finalMaxHp ?? '—')}

Equipped at the end of runs (all strategies): ${Object.entries(prods).sort((a, b) => b[1] - a[1]).map(([p, n]) => `${p} ×${n}`).join(', ') || '—'}.

### Where runs end (defeats by encounter, with Workshop)

${head('Encounter')}
${[...new Set(Object.values(S).flatMap((v) => Object.keys(v.defeatCauses)))].sort().map((e) => `| ${e} | ${K.map((k) => S[k].defeatCauses[e] || 0).join(' | ')} |`).join('\n') || '| — | ' + K.map(() => '0').join(' | ') + ' |'}

## 4. Reading the result

1. The Workshop is a large power step for the bots: completion rises from ${K.map((k) => pct(ctl?.strategies[k]?.completionRate)).join(' / ')} (no Workshop, same seeds) to ${K.map((k) => pct(S[k].completionRate)).join(' / ')}.
2. The diagnostic ablation (disclosed in §1) showed that disabling any half of the toolkit (cards+consumables or equipment+upgrades+modules) still flips most of the same runs, and disabling everything reproduces the control. The base biome therefore sits on a narrow edge where a few points of Block / damage / max HP decide the boss fight.
3. Tactical play remains viable: Selective Part Break, Selective Dismantle and Adaptive Hybrid win every boss fight they reach; their lower completion comes from earlier HP attrition, not from the Keeper.
4. **Decision:** keep moderate, data-only tuning (below) and report the remaining power level as a known risk for later biomes / human playtest, instead of nerfing canonical numbers or the part system.

## 5. Tuning applied in Phase 05 (data only, authored non-canonical values)

| Value | Before | After | Why |
|---|---|---|---|
| Card upgrade cost — starter | 1 Damaged (affinity) | 2 Damaged | card upgrades were the cheapest power per material |
| Card upgrade cost — common | 2 Damaged | 3 Damaged | same |
| Card upgrade cost — uncommon | 1 Intact + 1 Damaged | 1 Intact + 2 Damaged | same |
| Card upgrade cost — rare | 2 Intact | 2 Intact + 1 Damaged | same |
| Card upgrade cost — crafted | 1 Intact | 1 Intact + 1 Damaged | same |
| Padded Vest max HP per level | 6 / 10 / 14 | 4 / 7 / 10 | flat max HP stacked with Safe Rooms |
| Tailor's Apron max HP per level | 4 / 8 / 8 | 3 / 5 / 6 | same |

**No canonical value was changed** (enemy HP / Block / moves, Keeper phases and parts, Safe Room 20%, rewards — asserted by \`tests/unit/phase04.test.js\`), and no part mechanic was removed or simplified.
`;
}

function p06Section() {
  if (manifest0.phase < 6) return '';
  const p6 = br.results.filter((r) => /^P06 /.test(r.name));
  return `## 5d. Phase 06 runtime scenarios (touch, real build)

| Result | Scenario | Checks |
|---|---|---|
${p6.map((r) => `| ${r.status === 'passed' ? 'PASS' : 'FAIL'} | ${r.name.replace(/\|/g, '/')} | ${r.checks.filter((c) => c.ok).length}/${r.checks.length} |`).join('\n')}

Viewports: 640×360, 844×390, 880×360. The Clockmaker and Carver scenarios use **no** QA hand, energy or HP fixture: with a 10-card starter deck and 5 draws every starter card is in hand on turn 1 or 2, so the scenario simply waits for it. The program-queue scenario reloads the page mid-combat with an entry queued and then counts the presented \`program:executed\`/\`program:fizzled\` events (exactly one). Only the Workshop filter scenario uses the QA-only \`qaFillInventory\` material grant (UI coverage, as in Phase 05).`;
}

function balanceReportP06() {
  const o = JSON.parse(fs.readFileSync(path.join(root, 'tests/output/fullrun_balance_p06.json'), 'utf8'));
  const CH = ['tailor', 'clockmaker', 'carver'];
  const ST = ['body_rush', 'defensive', 'artisan_build'];
  const NM = { tailor: 'Tailor', clockmaker: 'Clockmaker', carver: 'Carver', body_rush: 'Body Rush', defensive: 'Defensive', artisan_build: 'Artisan build' };
  const BUILD = { tailor: 'Tailor: helper/Stitch Doll + Thread', clockmaker: 'Clockmaker: Program Queue + Mechanism', carver: 'Carver: Carve Mark + precision dismantle' };
  const runs = o.runs;
  const mx = runs.filter((r) => r.tag === 'matrix');
  const tg = runs.filter((r) => r.tag === 'targeted');
  const combLine = (r) => r.combats.map((c) => `${c.enc.replace('sh_', '')} ${c.result === 'victory' ? 'W' : 'L'}−${c.hpLost}`).join(', ');
  const m = o.targeted.mechanics;
  const tbc = o.targetedByCharacter;
  return `# The Forgotten Workshop — Phase ${PP} Balance Report

Build v${pkg.version} · content ${manifest.contentVersion} · generated ${new Date().toISOString()}

## 1. Method and full-run accounting

Every run starts from \`createRun\` with the chosen artisan and issues only **player commands** through the production \`GameController\` (movement, combat, salvage, rewards, rooms, events, every Workshop operation, consumables). Materials come only from the bot's own salvage, caches and events. **No debug HP, unlimited energy, free materials or fake equipment.** Script: \`scripts/balance-p06.mjs\`; bots: \`tests/sim/fullRunBot.js\` + \`tests/sim/workshopBot.js\`.

| Block | Runs | Build | Purpose |
|---|---|---|---|
| Harness smoke runs | 3 | pre-tuning | checking the new character parameter of the bot; not in the tables |
| **Matrix** (3 artisans × 2 Body Rush + 2 Defensive + 2 artisan build, seeds FULL-0 / FULL-1) | **18** | pre-tuning | the required matrix |
| **Targeted** (after data-only Carver tuning) | **6** | final | Carver on the same seeds + one Clockmaker Program-build run |
| Replay trace recording (not balance) | 22 | final | \`make-fullrun-trace.mjs\` re-recorded the two browser replay fixtures (body rush: 1 seed tried; selective dismantle with boss checkpoints: 21 seeds tried), Workshop off as in Phase 04 |

Total full-run balance executions: 27 (18 + 6, plus 3 smoke runs; this is 3 over the 18 + 6 budget, disclosed). No ablation sweeps. Additionally, a few **encounter-level** diagnostics (fresh starter-deck fights of single encounters, not runs) were used to locate the Carver weakness and to check the Clockmaker defeats.

**Disclosures:** (1) the matrix ran **before** the Carver tuning in §5; (2) mechanic counters were not captured for the matrix (combat events arrive inside \`combat:batch\`; the counter read only top-level events — outcomes unaffected); the targeted runs carry them. Sample sizes are tiny; read the rates as indicative. **Manual playtest NOT RUN.**

## 2. Matrix (18 runs, pre-tuning build)

| Artisan | Strategy | Completed | Elite won | Boss won / reached | Avg HP at boss | Defeats at |
|---|---|---|---|---|---|---|
${CH.flatMap((ch) => ST.map((s) => { const a = o.byCharacter[ch].byStrategy[s]; return `| ${NM[ch]} | ${NM[s]} | ${a.completed}/${a.runs} | ${a.eliteWins} | ${a.bossWins}/${a.bossReached} | ${a.avgHpAtBoss || '—'} | ${a.defeats.join(', ') || '—'} |`; })).join('\n')}

| Artisan (all 6) | Completed | Avg combat turns | Avg boss turns | Parts broken / removed per run | Materials D / I / P per run | Workshop visits / crafts / modules / card upgrades per run |
|---|---|---|---|---|---|---|
${CH.map((ch) => { const a = o.byCharacter[ch].all; return `| ${NM[ch]} | ${a.completed}/${a.runs} | ${a.avgCombatTurns} | ${a.avgBossTurns} | ${a.partsPerRun.broken} / ${a.partsPerRun.removed} | ${a.qualityPerRun.damaged} / ${a.qualityPerRun.intact} / ${a.qualityPerRun.pristine} | ${a.workshop.visitsPerRun} / ${a.workshop.craftsPerRun} / ${a.workshop.modulesPerRun} / ${a.workshop.cardUpgradesPerRun} |`; }).join('\n')}

Build families played by the "artisan build" bot: ${CH.map((c) => BUILD[c]).join(' · ')}. Most-picked cards: ${CH.map((ch) => `${NM[ch]} — ${o.byCharacter[ch].all.cardPicks.slice(0, 5).map(([k, n]) => `${k} ×${n}`).join(', ')}`).join('; ')}.

## 3. Targeted runs (6, final build)

| Artisan | Strategy | Seed | Result | HP at end | Combats (encounter, W/L, HP lost) |
|---|---|---|---|---|---|
${tg.map((r) => `| ${NM[r.character]} | ${NM[r.strategy]} | ${r.seed} | ${r.completed ? 'COMPLETE' : `defeat at ${r.defeatBy}`} | ${r.hp} | ${combLine(r)} |`).join('\n')}

Same seeds, Carver before → after tuning: Body Rush FULL-0 elite defeat → elite defeat (first fight −69 → −39 HP), Body Rush FULL-1 defeat at sh_m06 → reached and lost the boss, Defensive FULL-0 elite defeat → **complete**, Artisan build FULL-0 elite defeat → defeat at sh_m02, Artisan build FULL-1 elite defeat → **complete**. Carver: ${tbc.carver.completed}/${tbc.carver.runs} completions after tuning (matrix: ${o.byCharacter.carver.all.completed}/6).

### Mechanics measured in the targeted runs (per run)

| Artisan | Resource gained | Overflow | Programs set / fired / fizzled | Jams | Marks placed / spent | Keen plays | Parts broken / removed |
|---|---|---|---|---|---|---|---|
${['clockmaker', 'carver'].map((ch) => { const a = tbc[ch]; const x = a.mechanics; return `| ${NM[ch]} | ${x.resourceGained} | ${x.resourceOverflow} | ${x.programsSet} / ${x.programsFired} / ${x.programsFizzled} | ${x.jams} | ${x.marksPlaced} / ${x.marksSpent} | ${x.keenPlays} | ${a.partsPerRun.broken} / ${a.partsPerRun.removed} |`; }).join('\n')}

Every scheduled program resolved (no fizzles in these runs); the Clockmaker build jammed its own Mechanism 4 times in one run (over-winding is a real cost). Carve Marks and Keen cards are used and the Carver removes far more parts than the other artisans.

## 4. Required proofs

| Requirement | Evidence |
|---|---|
| Convert works | unit \`phase05.test.js\` "3 Damaged -> 1 Intact and 3 Intact -> 1 Pristine, same type, atomic…"; browser scenario "P05 Workshop UI by touch" converts through the UI |
| Convert helps | unit \`phase06.test.js\` "3 Damaged cloth -> 1 Intact unlocks a recipe that needs Intact…": Silk Reel is not craftable from Damaged cloth, one conversion makes it craftable; 3 Intact → 1 Pristine is the only Pristine source besides precision dismantle |
| Satchel expansion works | unit \`phase05.test.js\` (12/16/20/24 tiers) and the P05 Workshop UI scenario (expand by touch, atomic + reload) |
| Satchel expansion helps | same Phase 06 unit test: salvage of a new kind is refused whole by a full 8-slot Satchel (no partial insert) and fits after expanding to 12 with real materials |
| Pristine via precision dismantle | unit \`phase06.test.js\` "Pristine stays conditional…" and **1 Pristine in a real bot run** (Carver artisan build, FULL-0) |
| Pristine via conversion | unit test above (deterministic) |
| Bot usage | across all 24 balance runs the bots chose **expansion 0 times and conversion 0 times**. The bot expands only at ≥ 75% Satchel fill or after salvage was left behind; in every run that visited a Workshop no salvage was ever left behind. Why the fill stayed below the trigger at visits was not isolated (no further runs). It is listed as a known issue rather than hidden. |

## 5. Tuning applied (data only)

| Card | Before | After | Why |
|---|---|---|---|
| \`cv_mallet_tap\` (Carver starter attack) | 6 Impact (upgrade 9) | 7 (upgrade 10) | Carver needed ~2× the turns of the Tailor in encounter diagnostics |
| \`cv_precise_cut\` (Carver starter, Keen) | part only, 7 Cut (upgrade 10) | body or part, 8 (upgrade 11) | the starter deck had a single body attack; Keen now has a body use |
| Flywheel status text | "4 Block per stack" | "3 Block per stack" | text corrected to the real hook value (no rule change) |

**Not changed:** enemy HP/Block/moves (no bulk HP raise), Toy Captain, the two-phase Grand Toy Keeper (not simplified), Safe Room 20%, rewards, the part system. Canonical values remain asserted by \`tests/unit/phase04.test.js\`.

## 6. Reading the result

1. **Tailor** is the reference: 6/6 in the matrix with every strategy.
2. **Clockmaker** completes 4/6; both defeats are the late encounter sh_l03 on seed FULL-0 after seven earlier fights and no Workshop visit. From full HP the Clockmaker wins sh_l03 4/4 in encounter diagnostics (−11 to −24 HP), so the loss is attrition. The one targeted Program-build run (FULL-0) lost there again. No further tuning was made because the targeted-run budget was spent; it is a known balance risk.
3. **Carver** was the weakest (1/6, four defeats at the Toy Captain). After two starter-card tunings: 2/5 on the same seeds, 1 Pristine through precision dismantle, ~5.6 parts removed per run. Still the weakest artisan for these bots.
4. **Seed FULL-0** puts a late-tier fight one tile from the entrance (all artisans open with sh_l04), with the first Workshop 3 tiles away. Runs that lose a lot of HP there reach the Workshop later or not at all.

## 7. Workshop backtracking (investigation)

| Artisan | Matrix runs: steps per run | Workshop visits per run |
|---|---|---|
${CH.map((ch) => { const rs = mx.filter((r) => r.character === ch); return `| ${NM[ch]} | ${rs.map((r) => r.steps).join(', ')} | ${rs.map((r) => r.workshopVisits).join(', ')} |`; }).join('\n')}

* The bot first fights its quota of normal combats (5–6), then detours to the nearest Workshop when the Satchel changed and a better item / consumable / upgrade is affordable and the Workshop is ≤ 7 steps away.
* The Tailor revisits often (8–12 visits) because her starter Blueprints are cheap. Each revisit is a short detour; steps per run stay around 100–130 and no run ran out of steps or looped.
* The Clockmaker and Carver runs that died early made **0** visits. That is not backtracking. They died before the combat quota was met. A careful human would likely visit the Workshop at distance 3 earlier.
* **Conclusion:** no runaway backtracking in Phase 06. The detour rule is a bot policy and was left unchanged, because changing it would have needed new runs.
`;
}
