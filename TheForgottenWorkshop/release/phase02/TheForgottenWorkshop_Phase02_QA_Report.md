# The Forgotten Workshop — Phase 02 QA Report

Build v0.2.0 · content p02.1 · schema 2 · generated 2026-12-01T17:42:33.179Z
Overall: **ALL AUTOMATED GATES PASSED**

## 1. Commands and exit status

| Command | Exit | Result |
|---|---|---|
| `npm run validate:content` | 0 | OK |
| `npm run test` (Vitest 4.1.12) | 0 | 69 passed / 0 failed / 0 skipped of 69 |
| `npm run test:browser` (Playwright, chromium 158.0.8127.36 headless (SwiftShader software WebGL)) | 0 | 43 passed / 0 failed of 43 scenarios · 209/209 checks |
| Physical Android device | — | **NOT RUN** (no device/emulator in this environment) |
| Real audio listening | — | **NOT RUN** (headless; Web Audio unlock/state only) |

## 2. Content validation output

```
Content counts: {"roomKinds":9,"biomes":1,"decorStorageHalls":18,"atlasSprites":30,"surfaceTextures":9,"locKeys":299,"characters":1,"cards":20,"tailorCards":18,"enemies":3,"encounters":7,"statuses":4,"cardArt":20}
WARN decor storage_halls_decor: 18/25 (target completed in Phase 04)
validate:content OK (0 errors, 1 warnings)
```

## 3. Unit & integration tests

### tests/integration/runFlow.test.js — passed
- ✅ resumes the exact pose/facing/fog/ledgers after a simulated kill at any checkpoint (18 ms)
- ✅ restart creates a new seed/topology; abandoned run is not completed (8 ms)

### tests/unit/audio.test.js — passed
- ✅ spatialize: pan follows relative direction, attenuation falls with distance (2 ms)
- ✅ never throws without an AudioContext (gameplay is never blocked by audio) (1 ms)

### tests/unit/binding.test.js — passed
- ✅ is identical for any exploration order (100 seeds, 3 random orders each) (498 ms)
- ✅ depends only on (seed, coordinate): a room binds the same regardless of other rooms (7 ms)
- ✅ places decor only on closed walls / fully closed corners and never duplicates a decor on one tile (152 ms)
- ✅ uses real variety: most decor types appear across a dungeon set (33 ms)
- ✅ special rooms get a lantern and a centerpiece (2 ms)

### tests/unit/combat.test.js — passed
- ✅ starter deck: 10 instances with unique uids, deterministic shuffle per seed+room (16 ms)
- ✅ turn 1: 3 energy, 5 cards drawn, Thread starts at 1, enemy intents planned (4 ms)
- ✅ hand cap 10: extra draws stay in the draw pile (5 ms)
- ✅ illegal plays never mutate state (wrong turn, no energy, bad target, not in hand, unplayable) (5 ms)
- ✅ energy is consumed exactly; damage and block resolve through Block (3 ms)
- ✅ damage pipeline: Taut adds per hit, Slack x0.75 floor, Frayed x1.5 floor (0 ms)
- ✅ Thread: gained, capped at 5, spent by thread costs, validated before mutation (6 ms)
- ✅ helper: Stitch Doll summon, shares damage, attacks at end of turn, repair & command (3 ms)
- ✅ status lifecycle: Frayed/Slack count down at owner turn end; Taut/Splinters persist (4 ms)
- ✅ intent preview equals the damage the enemy actually deals (84 ms)
- ✅ single, dual and triple encounters build independent actors with unique uids and slots (6 ms)
- ✅ dead actors leave the queue and intents; first kill is not victory; last kill is victory exactly once (2 ms)
- ✅ lethal player damage -> defeat in the same cycle, no reward, run defeated (2 ms)
- ✅ reward: choose adds exactly one card; skip is valid; duplicates are impossible; room resolved (4 ms)
- ✅ reward offer is canonical (same seed/room -> same options, no re-roll) (3 ms)
- ✅ draw/discard/exhaust lifecycle: ethereal Tangle exhausts, powers leave the deck cycle, discard reshuffles (3 ms)
- ✅ curse lifecycle: Moth-Eaten in hand at end of turn costs 1 HP (2 ms)
- ✅ deterministic replay: seed + command script -> identical state hash (6 ms)
- ✅ card text is derived from effect values (TR/EN) (2 ms)
- ✅ balance simulation (greedy bot, starter deck, full HP): reports win rates per encounter (870 ms)

### tests/unit/content.test.js — passed
- ✅ has no schema/reference/localization errors (7 ms)
- ✅ TR/EN catalogs have identical key sets and interpolate params (1 ms)
- ✅ audio bank exposes replaceable IDs used by content (1 ms)

### tests/unit/generator.test.js — passed
- ✅ every seed generates a valid topology (failed seeds are logged) (9 ms)
- ✅ edges are consistent (parity), no duplicate or out-of-bounds coordinates (270 ms)
- ✅ every room and the boss are reachable; only the boss lies behind the sealed gate (21 ms)
- ✅ has loops, branches, dead ends and all required tile shapes (12 ms)
- ✅ meets the Storage Halls room quota (B1) with early/mid/late combat tiers (24 ms)
- ✅ is deterministic: same seed -> identical topology hash; seeds differ (45 ms)
- ✅ pack/unpack round-trips and detects tampering (14 ms)
- ✅ fails loudly (no silent fallback) when constraints are impossible (0 ms)

### tests/unit/inputRouter.test.js — passed
- ✅ routes only to the top-most layer (modal exclusivity) (2 ms)
- ✅ locks are visible to handlers and layers can be removed in any order (0 ms)
- ✅ rejects unknown layers (1 ms)

### tests/unit/rng.test.js — passed
- ✅ is deterministic for the same seed (35 ms)
- ✅ serializes and resumes state exactly (22 ms)
- ✅ int() stays in range and covers it (174 ms)
- ✅ derived streams are separated and stable (1 ms)
- ✅ weighted() respects weights roughly (20 ms)
- ✅ seed strings are 6 readable chars (0 ms)
- ✅ stable hashing ignores key order (0 ms)
- ✅ gameplay source never uses Math.random (3 ms)

### tests/unit/save.test.js — passed
- ✅ alternates slots with monotonic revisions and loads the newest (14 ms)
- ✅ falls back to the previous valid slot when the newest is corrupt (no silent wipe) (9 ms)
- ✅ reports corrupt (not empty) when both slots are invalid, keeping raw data (7 ms)
- ✅ read-back failure leaves the previous save as latest (7 ms)
- ✅ coalesces rapid saves and serializes writes (3 ms)
- ✅ rejects invalid payloads before writing (3 ms)
- ✅ export -> import round-trips; invalid import does not touch storage (8 ms)
- ✅ migrates schema 0 saves (fixture) through 1 to schema 2 (2 ms)
- ✅ localStorage backend + probe work with a Storage-like object (1 ms)
- ✅ normalizes settings into safe ranges (1 ms)
- ✅ a real Phase 01 export imports into schema 2 with a starter deck and ledgers, keeping pose/fog/objectives (17 ms)

### tests/unit/traversal.test.js — passed
- ✅ forward moves exactly one tile along facing; back moves one tile opposite without turning (11 ms)
- ✅ turns are exact 90 degree steps and four turns return to the same facing (6 ms)
- ✅ blocked edges (walls) cannot be crossed and cause no domain mutation or commit (82 ms)
- ✅ the sealed boss gate blocks movement but is reachable and completes the objective exactly once (6 ms)
- ✅ a loop can be walked physically and returns to the starting tile (forward + backtrack) (51 ms)
- ✅ fog reveals current tile, open neighbours and line of sight; never shrinks (3 ms)
- ✅ deterministic command replay: seed + commands -> identical state hash (8 ms)

## 4. Generator acceptance (120 seeds: QA-000 … QA-119)

* Failed seeds: **0** (log: `tests/output/seed-audit.json`, included in VisualEvidence ZIP)
* Average tiles 45.5, edges 47.1, independent loops 2.6 (min 2), branch tiles 11.7 (min 7)
* Retries used: 0 seeds needed ≥1 deterministic retry (max attempt 0)
* Checked per seed: edge parity, unique in-bounds coordinates, full reachability, only boss behind sealed gate, ≥2 loops, ≥3 dead ends, straight/L/T shapes, B1 quota (combat 6–8, elite 1, workshop 2, safe 2, cache 3, event 2, boss 1), early/mid/late tiers, determinism (same seed → same hash), pack/unpack hash tamper detection.
* Binding: 100 seeds × 3 shuffled exploration orders → byte-identical room/decor binding.

## 5. Browser runtime scenarios

| Result | Scenario | Checks | ms |
|---|---|---|---|
| PASS | boot: title screen over HTTP, no console errors, no external requests | 3/3 | 5520 |
| PASS | new expedition: seeded world, camera at real tile coordinates | 4/4 | 18251 |
| PASS | forward: real camera translation with easing (sequential frames), arrival commit + save | 5/5 | 18322 |
| PASS | turn: animated 90° yaw (mid-turn frame), exact final yaw | 4/4 | 13792 |
| PASS | blocked edge: wall bump does not move pose or camera | 5/5 | 15075 |
| PASS | multi-tap: rapid taps during a move commit only one step (movement lock) | 2/2 | 16458 |
| PASS | hold-to-walk: touch hold chains steps, release stops (pointer capture/cancel safe) | 3/3 | 9320 |
| PASS | route to the Keeper's Gate by touch: forks, doors, loop/branch geometry, objective exact-once | 15/15 | 29022 |
| PASS | backtrack: walking back along the route returns through the same persistent corridor | 4/4 | 17350 |
| PASS | modal input lock: pause menu blocks movement taps (no tap-through) | 4/4 | 8856 |
| PASS | minimap & full map (fog of war, no teleport), satchel shows locked future content | 2/2 | 8098 |
| PASS | reload: continue restores seed, pose, facing, fog and objective from A/B save | 6/6 | 9469 |
| PASS | save corruption fallback: corrupt newest slot -> previous valid revision loads (recovered) | 3/3 | 16726 |
| PASS | export/import: download valid JSON; invalid import leaves profile untouched; valid import replaces | 3/3 | 26516 |
| PASS | settings: left-handed mirror + Turkish UI apply live and persist | 3/3 | 23861 |
| PASS | abandon + new expedition: new seed/topology persists across reload (old run never resurrected) | 2/2 | 15603 |
| PASS | WebGL context loss -> restore keeps rendering | 2/2 | 4880 |
| PASS | viewport 640x360: HUD fits, targets >= 48 CSS px, no overlap / horizontal scroll | 7/7 | 20232 |
| PASS | viewport 844x390: HUD fits, targets >= 48 CSS px, no overlap / horizontal scroll | 7/7 | 33552 |
| PASS | viewport 960x432: HUD fits, targets >= 48 CSS px, no overlap / horizontal scroll | 7/7 | 42201 |
| PASS | viewport 880x360_22by9: HUD fits, targets >= 48 CSS px, no overlap / horizontal scroll | 7/7 | 32196 |
| PASS | portrait: orientation prompt shown, game still running underneath | 2/2 | 3913 |
| PASS | P02 corridor-to-combat: enemy visible from the corridor, physical approach, staging, HUD swap, cards dealt | 10/10 | 40535 |
| PASS | P02 touch targeting: preview + legal targets highlighted, tap enemy to play, Block card by double tap | 7/7 | 22671 |
| PASS | P02 invalid card: not enough Energy -> explanatory feedback, no mutation | 2/2 | 8137 |
| PASS | P02 rapid double tap on End Turn resolves exactly one enemy turn | 1/1 | 4029 |
| PASS | P02 traversal locked during combat (keyboard + hidden D-pad) | 2/2 | 1202 |
| PASS | P02 reload mid-combat restores piles, actors, intents, energy, Thread and turn exactly | 2/2 | 10082 |
| PASS | P02 reload mid-action (during enemy turn animation): no repeated damage or enemy action | 3/3 | 14990 |
| PASS | P02 victory -> reward pending survives reload (same canonical offer) -> pick -> same corridor | 10/10 | 147690 |
| PASS | P02 dual encounter: 2 independent actors, first kill is not victory, victory exactly once | 9/9 | 158908 |
| PASS | P02 triple encounter: 3 independent actors, first kill is not victory, victory exactly once | 9/9 | 277365 |
| PASS | P02 defeat: lethal damage ends the run in the same cycle, no reward, no Continue | 3/3 | 56903 |
| PASS | P02 reduced motion + 2x speed vs normal 1x: identical combat domain state for the same touches | 2/2 | 83213 |
| PASS | P02 Turkish + left-handed combat HUD | 4/4 | 59412 |
| PASS | P02 combat viewport 640x360: cards/targets/buttons >= 48px, inside viewport, 10-card hand fits | 7/7 | 27335 |
| PASS | P02 combat viewport 844x390: cards/targets/buttons >= 48px, inside viewport, 10-card hand fits | 7/7 | 39084 |
| PASS | P02 combat viewport 960x432: cards/targets/buttons >= 48px, inside viewport, 10-card hand fits | 7/7 | 46640 |
| PASS | P02 combat viewport 880x360_22by9: cards/targets/buttons >= 48px, inside viewport, 10-card hand fits | 7/7 | 37347 |
| PASS | standalone file:// with network disabled: boots, explores, fights (combat), saves, zero external requests | 8/8 | 67489 |
| PASS | standalone over HTTP: boots and moves, only same-origin document request | 3/3 | 11974 |
| PASS | gameplay video: corridor -> combat approach -> card play -> enemy turn -> victory -> reward -> same corridor (+ frame-time sample) | 2/2 | 112229 |
| PASS | main session console & network audit | 4/4 |  |



### Motion evidence (camera probe during one forward move, sequential frames)

| frame | animating | camera x | camera z | yaw |
|---|---|---|---|---|
| 0 | true | 20 | 28.8099 | 0 |
| 1 | false | 20 | 28 | 0 |
| 2 | false | 20 | 28 | 0 |
| 3 | false | 20 | 28 | 0 |
| 4 | false | 20 | 28 | 0 |

Screenshots at 2× DPR take longer than one 0.44 s move under software GL, so only the first captured frame is mid-move; the camera probe confirms interpolation (value strictly between tiles). For continuous motion see the recorded video and `motion_strip_from_video_4fps.png` (12 consecutive frames at 4 fps from the same session).

Route walked by touch to the Keeper's Gate (seed P02-75): 8 tile moves, camera verified at `tile×4 m` after each arrival.

### Corridor-to-combat approach (camera probe, consecutive samples)

| # | state | camera x | camera z | eye height |
|---|---|---|---|---|
| 0 | exploration | 20.3918 | 28 | 1.452 |
| 1 | exploration | 20.6966 | 28 | 1.376 |
| 2 | exploration | 21.0884 | 28 | 1.278 |
| 3 | combat | 22.4 | 28 | 0.950 |
| 4 | combat | 22.4 | 28 | 0.950 |
| 5 | combat | 22.4 | 28 | 0.950 |
| 6 | combat | 22.4 | 28 | 0.950 |

### Combat balance (automated greedy bot, Tailor starter deck, full HP, 60 seeds per encounter)

| Encounter | Tier | Enemies | Win rate | Avg HP left (of 72) | Avg turns |
|---|---|---|---|---|---|
| sh_e01 | early | patched_rabbit | 100% | 71 | 4.1 |
| sh_e02 | early | wooden_sentry | 100% | 65.9 | 5 |
| sh_e03 | early | tin_mouse+tin_mouse | 100% | 68.4 | 6.5 |
| sh_m01 | mid | patched_rabbit+tin_mouse | 100% | 62 | 7.7 |
| sh_m02 | mid | tin_mouse+wooden_sentry | 100% | 60.3 | 8.4 |
| sh_l01 | late | tin_mouse+patched_rabbit+tin_mouse | 100% | 39.9 | 12.5 |
| sh_l02 | late | patched_rabbit+wooden_sentry+tin_mouse | 93% | 19.3 | 15 |

Browser test seeds (chosen deterministically by `scripts/find-test-seeds.mjs` from real generator output): `{"DUAL":{"seed":"P02-0","room":"r_4_7","steps":2,"encounter":"sh_m01"},"TRIPLE":{"seed":"P02-3","room":"r_4_7","steps":1,"encounter":"sh_l01"},"MAIN":{"seed":"P02-75","room":"r_6_7","steps":2,"encounter":"sh_e02","gateSteps":10}}`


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
| avg frame time | 92.63 ms (10.8 fps) |
| p95 frame time | 100 ms |
| draw calls (visible) | 36 |
| triangles (visible) | 7608 |
| textures / geometries | 12 / 147 |
| world build | 42 ms |
| procedural asset build | 531 ms |
| render pixel ratio | 0.7 |
| combat (3D staging, enemies on screen): draw calls / triangles / avg frame | 51 / 6918 / 100 ms |

Physical Android FPS/thermal/memory: **NOT RUN**.

## 10. Screenshots (real runtime captures)

- `screens_jpg/00_title_844x390.jpg`
- `screens_jpg/01_new_expedition.jpg`
- `screens_jpg/02_start_corridor.jpg`
- `screens_jpg/03_move_frame_0.jpg`
- `screens_jpg/03_move_frame_1.jpg`
- `screens_jpg/03_move_frame_2.jpg`
- `screens_jpg/03_move_frame_3.jpg`
- `screens_jpg/03_move_frame_4.jpg`
- `screens_jpg/04_turn_mid.jpg`
- `screens_jpg/05_turn_end.jpg`
- `screens_jpg/06_fork_choice.jpg`
- `screens_jpg/07_approach_room_door.jpg`
- `screens_jpg/08_keeper_gate_sealed.jpg`
- `screens_jpg/09_gate_objective_modal.jpg`
- `screens_jpg/10_backtrack_return.jpg`
- `screens_jpg/11_pause_menu.jpg`
- `screens_jpg/12_settings.jpg`
- `screens_jpg/13_full_map_fog.jpg`
- `screens_jpg/14_satchel_locked.jpg`
- `screens_jpg/15_recovered_after_corruption.jpg`
- `screens_jpg/16_import_invalid.jpg`
- `screens_jpg/17_left_handed_turkish.jpg`
- `screens_jpg/18_after_context_restore.jpg`
- `screens_jpg/19_title_640x360.jpg`
- `screens_jpg/19_title_844x390.jpg`
- `screens_jpg/19_title_880x360_22by9.jpg`
- `screens_jpg/19_title_960x432.jpg`
- `screens_jpg/20_viewport_640x360.jpg`
- `screens_jpg/20_viewport_844x390.jpg`
- `screens_jpg/20_viewport_880x360_22by9.jpg`
- `screens_jpg/20_viewport_960x432.jpg`
- `screens_jpg/21_viewport_640x360_pause.jpg`
- `screens_jpg/21_viewport_844x390_pause.jpg`
- `screens_jpg/21_viewport_880x360_22by9_pause.jpg`
- `screens_jpg/21_viewport_960x432_pause.jpg`
- `screens_jpg/22_portrait_prompt.jpg`
- `screens_jpg/30_standalone_file_offline_combat.jpg`
- `screens_jpg/p2_01_enemy_visible_from_corridor.jpg`
- `screens_jpg/p2_02_approach_2.jpg`
- `screens_jpg/p2_02_approach_5.jpg`
- `screens_jpg/p2_03_combat_staged_hand_dealt.jpg`
- `screens_jpg/p2_04_card_selected_targets.jpg`
- `screens_jpg/p2_05_card_played_damage.jpg`
- `screens_jpg/p2_06_invalid_card_feedback.jpg`
- `screens_jpg/p2_07_enemy_turn.jpg`
- `screens_jpg/p2_08_resumed_mid_combat.jpg`
- `screens_jpg/p2_09_reward_offer.jpg`
- `screens_jpg/p2_10_back_in_corridor.jpg`
- `screens_jpg/p2_11_dual_encounter.jpg`
- `screens_jpg/p2_11_triple_encounter.jpg`
- `screens_jpg/p2_12_defeat.jpg`
- `screens_jpg/p2_13_combat_tr_lefty.jpg`
- `screens_jpg/p2_14_combat_640x360.jpg`
- `screens_jpg/p2_14_combat_844x390.jpg`
- `screens_jpg/p2_14_combat_880x360_22by9.jpg`
- `screens_jpg/p2_14_combat_960x432.jpg`

Screenshots were captured as 2x-DPR PNG by Playwright and stored in the ZIP as high-quality JPEG (ffmpeg q=2) — same frames.
- `phase02_corridor_combat_reward.webm` — recorded browser session (real runtime).
- `motion_strip_from_video.png` — 12 evenly spaced frames from that recording.

## 11. Known issues

- Physical Android device testing and GPU performance measurement NOT RUN (no device in this environment).
- Audio playback was exercised only as API/unlock state in headless Chromium; real listening NOT RUN.
- Storage Halls decor at 18/25 (25 required by Phase 04 scope).
- Elite/cache/event/safe/workshop rooms are explorable but sealed; their content arrives in Phases 03–05. Enemy parts/salvage and materials are Phase 03.
- Phase 02 encounters: 7 of the 16 Storage Halls templates (remaining templates, 5 more normals, Toy Captain and the Keeper are Phase 04).
- Balance numbers come from an automated greedy bot (tests/output/balance.json), not from human playtests.
- Saves made from a file:// copy are tied to that file origin; use Export/Import to move between builds.

