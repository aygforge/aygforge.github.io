# The Forgotten Workshop — Phase 01 QA Report

Build v0.1.0 · content p01.1 · schema 1 · generated 2026-12-01T12:58:56.942Z
Overall: **ALL AUTOMATED GATES PASSED**

## 1. Commands and exit status

| Command | Exit | Result |
|---|---|---|
| `npm run validate:content` | 0 | OK |
| `npm run test` (Vitest 4.1.12) | 0 | 48 passed / 0 failed / 0 skipped of 48 |
| `npm run test:browser` (Playwright, chromium 158.0.8127.36 headless (SwiftShader software WebGL)) | 0 | 27 passed / 0 failed of 27 scenarios · 116/116 checks |
| Physical Android device | — | **NOT RUN** (no device/emulator in this environment) |
| Real audio listening | — | **NOT RUN** (headless; Web Audio unlock/state only) |

## 2. Content validation output

```
Content counts: {"roomKinds":9,"biomes":1,"decorStorageHalls":18,"atlasSprites":30,"surfaceTextures":9,"locKeys":159,"characters":1}
WARN decor storage_halls_decor: 18/25 (target completed in Phase 04)
validate:content OK (0 errors, 1 warnings)
```

## 3. Unit & integration tests

### tests/integration/runFlow.test.js — passed
- ✅ resumes the exact pose/facing/fog/ledgers after a simulated kill at any checkpoint (23 ms)
- ✅ restart creates a new seed/topology; abandoned run is not completed (5 ms)

### tests/unit/audio.test.js — passed
- ✅ spatialize: pan follows relative direction, attenuation falls with distance (2 ms)
- ✅ never throws without an AudioContext (gameplay is never blocked by audio) (1 ms)

### tests/unit/binding.test.js — passed
- ✅ is identical for any exploration order (100 seeds, 3 random orders each) (400 ms)
- ✅ depends only on (seed, coordinate): a room binds the same regardless of other rooms (3 ms)
- ✅ places decor only on closed walls / fully closed corners and never duplicates a decor on one tile (126 ms)
- ✅ uses real variety: most decor types appear across a dungeon set (29 ms)
- ✅ special rooms get a lantern and a centerpiece (1 ms)

### tests/unit/content.test.js — passed
- ✅ has no schema/reference/localization errors (3 ms)
- ✅ TR/EN catalogs have identical key sets and interpolate params (1 ms)
- ✅ audio bank exposes replaceable IDs used by content (1 ms)

### tests/unit/generator.test.js — passed
- ✅ every seed generates a valid topology (failed seeds are logged) (9 ms)
- ✅ edges are consistent (parity), no duplicate or out-of-bounds coordinates (234 ms)
- ✅ every room and the boss are reachable; only the boss lies behind the sealed gate (21 ms)
- ✅ has loops, branches, dead ends and all required tile shapes (9 ms)
- ✅ meets the Storage Halls room quota (B1) with early/mid/late combat tiers (20 ms)
- ✅ is deterministic: same seed -> identical topology hash; seeds differ (36 ms)
- ✅ pack/unpack round-trips and detects tampering (9 ms)
- ✅ fails loudly (no silent fallback) when constraints are impossible (0 ms)

### tests/unit/inputRouter.test.js — passed
- ✅ routes only to the top-most layer (modal exclusivity) (2 ms)
- ✅ locks are visible to handlers and layers can be removed in any order (0 ms)
- ✅ rejects unknown layers (1 ms)

### tests/unit/rng.test.js — passed
- ✅ is deterministic for the same seed (30 ms)
- ✅ serializes and resumes state exactly (5 ms)
- ✅ int() stays in range and covers it (82 ms)
- ✅ derived streams are separated and stable (1 ms)
- ✅ weighted() respects weights roughly (8 ms)
- ✅ seed strings are 6 readable chars (0 ms)
- ✅ stable hashing ignores key order (0 ms)
- ✅ gameplay source never uses Math.random (2 ms)

### tests/unit/save.test.js — passed
- ✅ alternates slots with monotonic revisions and loads the newest (19 ms)
- ✅ falls back to the previous valid slot when the newest is corrupt (no silent wipe) (6 ms)
- ✅ reports corrupt (not empty) when both slots are invalid, keeping raw data (11 ms)
- ✅ read-back failure leaves the previous save as latest (3 ms)
- ✅ coalesces rapid saves and serializes writes (3 ms)
- ✅ rejects invalid payloads before writing (2 ms)
- ✅ export -> import round-trips; invalid import does not touch storage (7 ms)
- ✅ migrates schema 0 saves (fixture) to schema 1 (2 ms)
- ✅ localStorage backend + probe work with a Storage-like object (1 ms)
- ✅ normalizes settings into safe ranges (1 ms)

### tests/unit/traversal.test.js — passed
- ✅ forward moves exactly one tile along facing; back moves one tile opposite without turning (10 ms)
- ✅ turns are exact 90 degree steps and four turns return to the same facing (6 ms)
- ✅ blocked edges (walls) cannot be crossed and cause no domain mutation or commit (84 ms)
- ✅ the sealed boss gate blocks movement but is reachable and completes the objective exactly once (6 ms)
- ✅ a loop can be walked physically and returns to the starting tile (forward + backtrack) (64 ms)
- ✅ fog reveals current tile, open neighbours and line of sight; never shrinks (4 ms)
- ✅ deterministic command replay: seed + commands -> identical state hash (6 ms)

## 4. Generator acceptance (120 seeds: QA-000 … QA-119)

* Failed seeds: **0** (log: `tests/output/seed-audit.json`, included in VisualEvidence ZIP)
* Average tiles 45.5, edges 47.1, independent loops 2.6 (min 2), branch tiles 11.7 (min 7)
* Retries used: 0 seeds needed ≥1 deterministic retry (max attempt 0)
* Checked per seed: edge parity, unique in-bounds coordinates, full reachability, only boss behind sealed gate, ≥2 loops, ≥3 dead ends, straight/L/T shapes, B1 quota (combat 6–8, elite 1, workshop 2, safe 2, cache 3, event 2, boss 1), early/mid/late tiers, determinism (same seed → same hash), pack/unpack hash tamper detection.
* Binding: 100 seeds × 3 shuffled exploration orders → byte-identical room/decor binding.

## 5. Browser runtime scenarios

| Result | Scenario | Checks | ms |
|---|---|---|---|
| PASS | boot: title screen over HTTP, no console errors, no external requests | 3/3 | 7090 |
| PASS | new expedition: seeded world, camera at real tile coordinates | 4/4 | 20470 |
| PASS | forward: real camera translation with easing (sequential frames), arrival commit + save | 5/5 | 21629 |
| PASS | turn: animated 90° yaw (mid-turn frame), exact final yaw | 4/4 | 13945 |
| PASS | blocked edge: wall bump does not move pose or camera | 5/5 | 16277 |
| PASS | multi-tap: rapid taps during a move commit only one step (movement lock) | 2/2 | 12365 |
| PASS | hold-to-walk: touch hold chains steps, release stops (pointer capture/cancel safe) | 3/3 | 9103 |
| PASS | route to the Keeper's Gate by touch: forks, doors, loop/branch geometry, objective exact-once | 16/16 | 31441 |
| PASS | backtrack: walking back along the route returns through the same persistent corridor | 4/4 | 15270 |
| PASS | modal input lock: pause menu blocks movement taps (no tap-through) | 4/4 | 10778 |
| PASS | minimap & full map (fog of war, no teleport), satchel shows locked future content | 1/1 | 8693 |
| PASS | reload: continue restores seed, pose, facing, fog and objective from A/B save | 6/6 | 9806 |
| PASS | save corruption fallback: corrupt newest slot -> previous valid revision loads (recovered) | 3/3 | 16116 |
| PASS | export/import: download valid JSON; invalid import leaves profile untouched; valid import replaces | 3/3 | 31791 |
| PASS | settings: left-handed mirror + Turkish UI apply live and persist | 3/3 | 29546 |
| PASS | abandon + new expedition: new seed/topology persists across reload (old run never resurrected) | 2/2 | 15392 |
| PASS | WebGL context loss -> restore keeps rendering | 2/2 | 4369 |
| PASS | viewport 640x360: HUD fits, targets >= 48 CSS px, no overlap / horizontal scroll | 7/7 | 20465 |
| PASS | viewport 844x390: HUD fits, targets >= 48 CSS px, no overlap / horizontal scroll | 7/7 | 31680 |
| PASS | viewport 960x432: HUD fits, targets >= 48 CSS px, no overlap / horizontal scroll | 7/7 | 42364 |
| PASS | viewport 880x360_22by9: HUD fits, targets >= 48 CSS px, no overlap / horizontal scroll | 7/7 | 33863 |
| PASS | portrait: orientation prompt shown, game still running underneath | 2/2 | 3567 |
| PASS | reduced motion: real movement without head bob; animation speed 2x keeps identical gameplay result | 2/2 | 76542 |
| PASS | standalone file:// with network disabled: boots, plays, saves, zero external requests | 8/8 | 31761 |
| PASS | standalone over HTTP: boots and moves, only same-origin document request | 3/3 | 12377 |
| PASS | motion video evidence + frame-time sample (SwiftShader, not a device benchmark) | 1/1 | 46398 |
| PASS | main session console & network audit | 2/2 |  |



### Motion evidence (camera probe during one forward move, sequential frames)

| frame | animating | camera x | camera z | yaw |
|---|---|---|---|---|
| 0 | true | 8 | 30.3471 | 0 |
| 1 | false | 8 | 28 | 0 |
| 2 | false | 8 | 28 | 0 |
| 3 | false | 8 | 28 | 0 |
| 4 | false | 8 | 28 | 0 |

Screenshots at 2× DPR take longer than one 0.44 s move under software GL, so only the first captured frame is mid-move; the camera probe confirms interpolation (value strictly between tiles). For continuous motion see the recorded video and `motion_strip_from_video_4fps.png` (12 consecutive frames at 4 fps from the same session).

Route walked by touch to the Keeper's Gate (seed AYG-P01): 9 tile moves, camera verified at `tile×4 m` after each arrival.

## 6. Viewports & input

Landscape CSS viewports tested: 640×360, 844×390, 960×432, 880×360 (22:9) with `hasTouch`/`isMobile`; portrait 390×844 (orientation prompt).
Checks: every control ≥ 48 CSS px, inside viewport, no overlaps, no page scroll, pause modal unclipped; left-handed mirror; modal backdrop covers the D-pad (no tap-through); keyboard/back routed to the top layer only; 5 rapid taps → one committed step per animation; touch hold walks and release stops.

## 7. Save / recovery

Covered in browser: reload → Continue restores pose/facing/fog/objective; newest slot corrupted → previous revision loads with `recovered` status; export downloads a valid envelope; invalid import changes nothing; valid import replaces only after explicit confirmation; settings persist. Unit: A/B alternation, monotonic revision, checksum, read-back failure, both-corrupt (data kept), coalescing, migration 0→1 fixture, newer-schema rejection, localStorage fallback probe.
Standalone `file://` save backend observed: **indexedDB**. Browsers may scope file:// storage per file path — moving progress between different HTML files is not guaranteed; Export/Import is provided and the pause menu warns when running from a file.

## 8. Offline / network

* Standalone over `file://` with the browser context **offline**: boot, new expedition, movement, save, reload — zero network requests, zero console errors.
* Standalone over HTTP: exactly one request (the HTML document).
* Web build over HTTP: only same-origin requests.

## 9. Performance (conditions stated — NOT a device benchmark)

Environment: chromium 158.0.8127.36 headless (SwiftShader software WebGL); viewport 844x390 @1x; quality auto(medium).
Software-rasterised WebGL (SwiftShader, CPU) — frame rate here says nothing about phone GPUs.

| metric | value |
|---|---|
| avg frame time | 72.22 ms (13.8 fps) |
| p95 frame time | 100 ms |
| draw calls (visible) | 32 |
| triangles (visible) | 6602 |
| textures / geometries | 10 / 147 |
| world build | 59 ms |
| procedural asset build | 321 ms |
| render pixel ratio | 0.7 |

Physical Android FPS/thermal/memory: **NOT RUN**.

## 10. Screenshots (real runtime captures)

- `screens/00_title_844x390.png`
- `screens/01_new_expedition.png`
- `screens/02_start_corridor.png`
- `screens/03_move_frame_0.png`
- `screens/03_move_frame_1.png`
- `screens/03_move_frame_2.png`
- `screens/03_move_frame_3.png`
- `screens/03_move_frame_4.png`
- `screens/04_turn_mid.png`
- `screens/05_turn_end.png`
- `screens/06_fork_choice.png`
- `screens/07_approach_room_door.png`
- `screens/08_keeper_gate_sealed.png`
- `screens/09_gate_objective_modal.png`
- `screens/10_backtrack_return.png`
- `screens/11_pause_menu.png`
- `screens/12_settings.png`
- `screens/13_full_map_fog.png`
- `screens/14_satchel_locked.png`
- `screens/15_recovered_after_corruption.png`
- `screens/16_import_invalid.png`
- `screens/17_left_handed_turkish.png`
- `screens/18_after_context_restore.png`
- `screens/19_title_640x360.png`
- `screens/19_title_844x390.png`
- `screens/19_title_880x360_22by9.png`
- `screens/19_title_960x432.png`
- `screens/20_viewport_640x360.png`
- `screens/20_viewport_844x390.png`
- `screens/20_viewport_880x360_22by9.png`
- `screens/20_viewport_960x432.png`
- `screens/21_viewport_640x360_pause.png`
- `screens/21_viewport_844x390_pause.png`
- `screens/21_viewport_880x360_22by9_pause.png`
- `screens/21_viewport_960x432_pause.png`
- `screens/22_portrait_prompt.png`
- `screens/30_standalone_file_offline.png`
- `phase01_walk_turn_backtrack.webm` — recorded browser session: walking, turning at forks, turning around and backtracking.

## 11. Known issues

- Physical Android device testing and GPU performance measurement NOT RUN (no device in this environment).
- Audio playback was exercised only as API/unlock state in headless Chromium; real listening NOT RUN.
- Storage Halls decor at 18/25 (25 required by Phase 04 scope).
- Combat/elite/cache/event/safe/workshop rooms are explorable but sealed; their content arrives in Phases 02–05.
- Saves made from a file:// copy are tied to that file origin; use Export/Import to move between builds.

