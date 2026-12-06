# The Forgotten Workshop — Phase 06 QA Report

Build v0.6.0 · content p06.1 · schema 6 · generated 2026-12-06T22:14:58.666Z
Overall: **ALL AUTOMATED GATES PASSED**

## 1. Commands and exit status

| Command | Exit | Result |
|---|---|---|
| `npm run validate:content` | 0 | OK |
| `npm run test` (Vitest 4.1.12) | 0 | 209 passed / 0 failed / 0 skipped of 209 |
| `npm run test:browser` (Playwright, chromium 158.0.8127.36 headless (SwiftShader software WebGL)) | 0 | 91 passed / 0 failed of 91 scenarios · 857/857 checks |
| Physical Android device | — | **NOT RUN** (no device/emulator in this environment) |
| Real audio listening | — | **NOT RUN** (headless; Web Audio unlock/state only) |

## 2. Content validation output

```
Content counts: {"roomKinds":9,"biomes":1,"decorStorageHalls":25,"atlasSprites":37,"surfaceTextures":9,"locKeys":1485,"characters":3,"cards":211,"tailorCards":54,"enemies":14,"normalEnemies":8,"elites":1,"bosses":1,"supports":4,"normalEncounters":16,"encounters":18,"statuses":12,"cardArt":211,"parts":31,"materials":18,"workshop":{"blueprints":60,"recipes":60,"products":60,"modules":30,"byCharacter":{"tailor":15,"clockmaker":15,"carver":15,"common":15},"byKind":{"equipment":47,"consumable":13},"boundCards":30,"planned":{"blueprints":0,"modules":0},"fullGameTargets":{"blueprints":60,"products":60,"modules":30}}}
Card accounting: {"baseDefs":211,"unique210":210,"byCategory":{"tailor":50,"clockmaker":50,"carver":50,"common":20,"crafted":30,"statusCurseSpecial":10},"tokens":1,"tokenIds":["sp_scrap_patch"],"starterDefinitions":17,"rewardEligible":153,"rewardByCharacter":{"tailor":65,"clockmaker":64,"carver":64},"rewardByRarity":{"common":75,"uncommon":58,"rare":20},"boundCards":30,"statusCurse":10,"upgradeVariants":200,"starterDeckInstances":{"tailor":10,"clockmaker":10,"carver":10},"unreachable":[]}
validate:content OK (0 errors, 0 warnings)
```

## 3. Unit & integration tests

### tests/integration/runFlow.test.js — passed
- ✅ resumes the exact pose/facing/fog/ledgers after a simulated kill at any checkpoint (22 ms)
- ✅ restart creates a new seed/topology; abandoned run is not completed (11 ms)

### tests/unit/audio.test.js — passed
- ✅ spatialize: pan follows relative direction, attenuation falls with distance (2 ms)
- ✅ never throws without an AudioContext (gameplay is never blocked by audio) (1 ms)

### tests/unit/balance.test.js — passed
- ✅ runs all strategies on all encounters and keeps Body Rush viable while salvage pays more (8546 ms)

### tests/unit/binding.test.js — passed
- ✅ is identical for any exploration order (100 seeds, 3 random orders each) (448 ms)
- ✅ depends only on (seed, coordinate): a room binds the same regardless of other rooms (3 ms)
- ✅ places decor only on closed walls / fully closed corners and never duplicates a decor on one tile (185 ms)
- ✅ uses real variety: most decor types appear across a dungeon set (28 ms)
- ✅ special rooms get a lantern and a centerpiece (2 ms)

### tests/unit/cardGesture.test.js — passed
- ✅ a stationary release commits exactly the previewed target, even if an overlay changed the hit-test since (2 ms)
- ✅ drag to an enemy body: Pressed -> Dragging -> Valid -> Commit, exactly one commit (2 ms)
- ✅ drag to a part region inside the body targets the part (region wins over body) (0 ms)
- ✅ self card commits only in the play zone; invalid target shows InvalidTarget and cancels on release (0 ms)
- ✅ release over nothing cancels; neutral Targeting state while over empty space (0 ms)
- ✅ pointer cancel / external cancel (resize, pause) never commit (1 ms)
- ✅ multi-touch: a second pointer cannot start or steer a gesture (0 ms)
- ✅ a press without movement is a tap (tap-to-target alternative), not a commit (0 ms)
- ✅ preview of every playable card/target equals the real resolution and leaves the run untouched (47 ms)

### tests/unit/combat.test.js — passed
- ✅ starter deck: 10 instances with unique uids, deterministic shuffle per seed+room (24 ms)
- ✅ turn 1: 3 energy, 5 cards drawn, Thread starts at 1, enemy intents planned (6 ms)
- ✅ hand cap 10: extra draws stay in the draw pile (5 ms)
- ✅ illegal plays never mutate state (wrong turn, no energy, bad target, not in hand, unplayable) (6 ms)
- ✅ energy is consumed exactly; damage and block resolve through Block (6 ms)
- ✅ damage pipeline: Taut adds per hit, Slack x0.75 floor, Frayed x1.5 floor (0 ms)
- ✅ Thread: gained, capped at 5, spent by thread costs, validated before mutation (3 ms)
- ✅ helper: Stitch Doll summon, shares damage, attacks at end of turn, repair & command (3 ms)
- ✅ status lifecycle: Frayed/Slack count down at owner turn end; Taut/Splinters persist (4 ms)
- ✅ intent preview equals the damage the enemy actually deals (128 ms)
- ✅ single, dual and triple encounters build independent actors with unique uids and slots (13 ms)
- ✅ dead actors leave the queue and intents; first kill is not victory; last kill is victory exactly once (19 ms)
- ✅ lethal player damage -> defeat in the same cycle, no reward, run defeated (2 ms)
- ✅ reward: choose adds exactly one card; skip is valid; duplicates are impossible; room resolved (4 ms)
- ✅ reward offer is canonical (same seed/room -> same options, no re-roll) (3 ms)
- ✅ draw/discard/exhaust lifecycle: ethereal Tangle exhausts, powers leave the deck cycle, discard reshuffles (2 ms)
- ✅ curse lifecycle: Moth-Eaten in hand at end of turn costs 1 HP (2 ms)
- ✅ deterministic replay: seed + command script -> identical state hash (7 ms)
- ✅ card text is derived from effect values (TR/EN) (22 ms)

### tests/unit/content.test.js — passed
- ✅ has no schema/reference/localization errors (43 ms)
- ✅ TR/EN catalogs have identical key sets and interpolate params (4 ms)
- ✅ audio bank exposes replaceable IDs used by content (2 ms)

### tests/unit/generator.test.js — passed
- ✅ every seed generates a valid topology (failed seeds are logged) (10 ms)
- ✅ edges are consistent (parity), no duplicate or out-of-bounds coordinates (239 ms)
- ✅ every room and the boss are reachable; only the boss lies behind the sealed gate (16 ms)
- ✅ has loops, branches, dead ends and all required tile shapes (10 ms)
- ✅ meets the Storage Halls room quota (B1) with early/mid/late combat tiers (58 ms)
- ✅ is deterministic: same seed -> identical topology hash; seeds differ (57 ms)
- ✅ pack/unpack round-trips and detects tampering (15 ms)
- ✅ fails loudly (no silent fallback) when constraints are impossible (0 ms)

### tests/unit/inputRouter.test.js — passed
- ✅ routes only to the top-most layer (modal exclusivity) (2 ms)
- ✅ locks are visible to handlers and layers can be removed in any order (0 ms)
- ✅ rejects unknown layers (1 ms)

### tests/unit/phase03.test.js — passed
- ✅ playing cards never refills the hand; hand size is the real state (5 -> 4 -> 3) (14 ms)
- ✅ zone exclusivity + unique runtime UIDs hold across many turns (7 ms)
- ✅ draw pile exhaustion triggers one deterministic discard reshuffle; exhaust pile never reshuffles (14 ms)
- ✅ Draw X, Draw Modifier +X and -X change the real number of cards drawn next turn (2 ms)
- ✅ Retain keeps the card across turns and normal draw still applies (up to hand cap) (4 ms)
- ✅ Ethereal + Retain: Ethereal wins (exhausted at end of turn) (4 ms)
- ✅ Innate cards are in the opening hand deterministically; many innates grow the opening draw (cap 10) (8 ms)
- ✅ discard X (random, deterministic), cost modifier this turn, temporary cards to hand respect the cap (8 ms)
- ✅ hand size can be anything from 0 to 10 (3 ms)
- ✅ target validation: body-only, part-only, either, removed part, wrong actor, dead enemy, no-target (2 ms)
- ✅ body HP and part durability are separate; weakness = floor(base x 1.25) on part damage only (3 ms)
- ✅ Active -> Broken -> Removed transitions are one-way and recorded exactly once (3 ms)
- ✅ Exposed (x1.5, consumed), Loose (adds to every dismantle), Secured (negates one dismantle) (2 ms)
- ✅ part modifiers change real enemy behaviour and intents are recalculated (disabled move replanned) (4 ms)
- ✅ an enemy whose parts are all removed still acts with its fallback move (2 ms)
- ✅ multi-enemy parts are independent (same partId on two mice) (2 ms)
- ✅ victory: body + part loot by FINAL state (no double loot), Pristine only by the explicit rule (10 ms)
- ✅ loot is deterministic and not re-rolled (9 ms)
- ✅ claim is atomic and exact-once; full inventory -> pending, nothing lost; claim after freeing space (3 ms)
- ✅ defeat gives no salvage and no reward (1 ms)
- ✅ 8 slots, stack limit 20, stack merge, quality separation (1 ms)
- ✅ atomic bundles: all or nothing (no partial insertion), removeBundleAtomic likewise (0 ms)
- ✅ deterministic per seed+room (GDD table, Intact); open binds once; claim exhausts only on success (66 ms)
- ✅ a Phase 02 active-combat save migrates: HP/turn/intent/piles kept, parts initialised fresh, no retroactive loot (8 ms)
- ✅ same deterministic state hash after a save/load round trip mid-combat (14 ms)

### tests/unit/phase04.test.js — passed
- ✅ content scripts load modules without Vite dependency-scan errors (server lifecycle fixed at the root) (784 ms)
- ✅ card accounting separates collectible, starter, reward-eligible, status/curse, tokens and upgrade variants (45 ms)
- ✅ 8 normal enemies with canonical HP, >=3 parts, distinct move sets (no HP-swapped copies) (1 ms)
- ✅ every part of every enemy changes behaviour when broken AND when removed (3 ms)
- ✅ Button-Eyed Doll unpicks the player guard: Block stripped before the stab (17 ms)
- ✅ Wind-up Duck: Wind Up telegraphs, the next intent is the heavy Release; removing the key cancels it (10 ms)
- ✅ Toy Box Mimic: lid cycle lock -> creak open -> bite; Spring Tongue removal disables the bite (16 ms)
- ✅ Plush Bear re-stuffs itself; a broken Stitched Heart stops that (8 ms)
- ✅ Block Caterpillar cycles guard / multi-hit / headbutt; middle segment broken = one hit fewer (4 ms)
- ✅ every encounter: intent preview == real damage taken (first enemy turn, no Block) (180 ms)
- ✅ tier binding is deterministic per (seed, room) and uses only normal encounters of the room tier (7 ms)
- ✅ 86 HP, 8 starting Block, support cap 2, primary; first action summons a Tin Recruit (support_only, non-primary) (2 ms)
- ✅ Command: 12 damage, then each living recruit acts immediately without consuming its turn counter or cooldowns (2 ms)
- ✅ Command never recurses and stops if the player falls (3 ms)
- ✅ dead allies are re-validated: a recruit killed before the Command never acts (2 ms)
- ✅ support cap 2 is never exceeded across a long fight; Tin Recruit guards the Captain every second scheduled turn (4 ms)
- ✅ Captain defeat: victory exactly once, remaining recruits dismissed, elite reward once, supports give no loot (11 ms)
- ✅ canonical 220 HP / 15 Block / 4 parts / Collection 0/6 / cap 2 / phase 1 (2 ms)
- ✅ Phase 2 at HP <= 50% exactly once; never re-triggered by later damage or a save/reload (3 ms)
- ✅ Collection: Drawer +2 (active), +1 (broken); removed -> generation disabled, max 6 -> 4 and the value clamps (2 ms)
- ✅ Bell summon cycle Tinling -> Blockling -> Plush, duplicates skipped, cap 2, cooldown 3 (broken: 4), removed: no summons (11 ms)
- ✅ Sorting Claw: broken -4 damage, removed -> never chosen again (intent revalidated) (12 ms)
- ✅ Perfect Order: Prepare at effective max, Execute next turn (authored damage), Making Core broken -> 16 (canonical), removed -> prepared flag cancelled (12 ms)
- ✅ Support Absorb: the first full body-damage instance goes to Blockling (priority), once; part damage is not intercepted (4 ms)
- ✅ Reassemble: lowest-ratio ACTIVE part +3 (capped at max), Collection +1; never revives broken/removed; not chosen without a target (11 ms)
- ✅ Lost Plush defeat trigger gives 3 Block to the boss exactly once (3 ms)
- ✅ boss victory: supports cleaned up, canonical part loot by FINAL state (no double), boss reward bundle, storage_halls_complete exactly once (8 ms)
- ✅ defeat by the boss: no reward, no completion (3 ms)
- ✅ heal = max(1, floor(MaxHP*0.20)), MaxHP clamp, one successful use; full HP: disabled and NOT consumed; no refresh (4 ms)
- ✅ 6 unique events (3 canonical), >=2 options each, art + loc ids, deterministic binding without repeats (58 ms)
- ✅ Jammed Drawer: Pry = 6 nonlethal HP + 1 Mechanism; Leave = valid no-op; full inventory -> NO HP loss, transaction pending (3 ms)
- ✅ every option of every event applies exactly its previewed effect (23 ms)
- ✅ event binding survives reload; a revisit never re-rolls or re-opens a resolved event (1 ms)
- ✅ revisitable, never exhausted, crafting not active (1 ms)
- ✅ the boss gate stays sealed until the elite is defeated, then opens exactly once (and survives reload) (2 ms)
- ✅ legacy Phase 01-03 "reached the gate" objective is never a boss victory or biome completion (17 ms)
- ✅ a run is deterministic for a seed, never stalls, and a sample of body-rush runs can complete the biome (667 ms)
- ✅ Innate opening hand reaches the cap, Exhaust plays shrink it, next-turn draw refills it — no hand injection (2 ms)
- ✅ replaying the recorded body-rush trace emits biome:completed exactly once and BEFORE the boss combat:closed (8 ms)

### tests/unit/phase05.test.js — passed
- ✅ has the full Phase 06 production scope (60 blueprints/products, 30 modules, no reserved IDs left) (6 ms)
- ✅ dismantle never returns more than the craft cost (no craft/dismantle resource loop) (6 ms)
- ✅ Bound Cards are never in the normal reward pool (14 ms)
- ✅ insufficient materials: rejected with no mutation and no commit (12 ms)
- ✅ craft consumes exactly the previewed materials, auto-equips and the effect reaches combat (17 ms)
- ✅ quality: Damaged never satisfies an Intact line; higher quality may be used, lowest first, or explicitly chosen (6 ms)
- ✅ double tap: the same txId commits once (5 ms)
- ✅ crafting ops need a Workshop room and no combat; equip/track work anywhere outside combat (3 ms)
- ✅ 3 Damaged -> 1 Intact and 3 Intact -> 1 Pristine, same type, atomic; a full Satchel can still convert when a stack frees (14 ms)
- ✅ inventory 8 -> 12 -> 16 -> 20 -> 24 with real materials, then max (7 ms)
- ✅ equip/unequip swap: max HP from equipment never heals; unequipping clamps HP; slots full is explicit (4 ms)
- ✅ modules: incompatible rejected, unique counted once, install/uninstall loops never stack (4 ms)
- ✅ product upgrade keeps uid, slot, modules and bound card; atomic on missing materials (11 ms)
- ✅ Bound Card lifecycle: equip adds once, swap/unequip removes, upgrade survives, dismantle removes for good (4 ms)
- ✅ card upgrade: two copies of the same card upgrade independently (3 ms)
- ✅ repair: wear only at combat start (defined event), full-durability repair rejected, repair restores atomically (4 ms)
- ✅ dismantle returns the preview bundle and installed modules go back to the rack (4 ms)
- ✅ tracked recipe status + part guidance respects quality, support actors and RNG (5 ms)
- ✅ blueprint discovery is deterministic, exactly once per source, tier-bound (9 ms)
- ✅ battle loot lines always sum to the bundle (reward breakdown never changes amounts) (4 ms)
- ✅ a schema 4 run gains an empty workshop (starting blueprints only, nothing free) and stays valid (10 ms)
- ✅ the technical seed is shown only in debug/QA profiles (0 ms)

### tests/unit/phase05_feel.test.js — passed
- ✅ Making Core: breaking it drops Perfect Order to 16; removing it disables Perfect Order and interrupts it (5 ms)
- ✅ Bell: breaking sets the summon cooldown; Wind-up Duck key removal interrupts the wind-up (1 ms)
- ✅ already-applied modifiers are not repeated (a broken part only shows what removal adds) (1 ms)
- ✅ buildSmartPreview: body + part read-outs equal the real resolver result and mutate nothing (19 ms)
- ✅ advances only on committed events of the active step, in order (1 ms)
- ✅ starts only in the first normal combat and never again once completed/skipped (0 ms)

### tests/unit/phase05_traversal.test.js — passed
- ✅ keeps walking in a plain corridor, stops on release / modal (2 ms)
- ✅ stops at a fork, before an unresolved fight, at a sealed gate and at a dead end (1 ms)
- ✅ stops on interactable rooms only (workshop always; cache/safe/event once; cleared fights are walked through) (0 ms)
- ✅ backwards walking looks behind (came-from = facing) (0 ms)
- ✅ speed profile: accelerate, cruise, decelerate (0 ms)
- ✅ route reasons only use what the player has seen (1 ms)
- ✅ every room kind has a lighting ambience (1 ms)
- ✅ asset manifest: unique stable ids, regions inside [0,1], enemy part layers carry mask + pivot + variants (27 ms)

### tests/unit/phase06.test.js — passed
- ✅ three artisans: 10-card starter decks, energy 3 / draw 5 / hand 10, their own resource and no per-character resolver (29 ms)
- ✅ the profile remembers the last chosen artisan; a run keeps its character (no command changes it) (4 ms)
- ✅ starter Blueprints never include another artisan's designs (2 ms)
- ✅ Wind-Up is data-defined: starts 0, a running Mechanism winds +1 per turn, persists between turns (9 ms)
- ✅ winding past the cap JAMS the Mechanism and adds one Stuck Gear; Stuck Gear repairs it (6 ms)
- ✅ a resource cost is paid from Wind-Up and rejected without it (3 ms)
- ✅ Program Queue entry: stable id, source card, target ref, delay, trigger, order, payload — fires exactly once (8 ms)
- ✅ save/reload mid-queue: the restored run executes the entry once and never re-executes (6 ms)
- ✅ early activation fires the soonest entry now; cancellation refunds as written (4 ms)
- ✅ dead target: card-defined fallback (front enemy / fizzle + refund), never a silent random retarget (6 ms)
- ✅ Mechanical damage exploits Mechanical-weak parts (×1.25) (4 ms)
- ✅ Sharpness adds only to Keen effects on parts, then dulls by 1 (3 ms)
- ✅ Carve Mark is a part-scoped status bound to the PartInstance id; several parts can be marked; max 3 (6 ms)
- ✅ Pristine stays conditional: marks alone give Intact; removal while Exposed and never Broken gives Pristine (5 ms)
- ✅ 210 = 50+50+50+20+30+10; sp_scrap_patch is a token, never counted; every card reachable and validated (50 ms)
- ✅ every card text resolves (no missing loc, no unknown op) in TR and EN, for base and upgraded (26 ms)
- ✅ rewards: own pool + common only, 3 options, never Bound / Status / Curse / another artisan (61 ms)
- ✅ 60 blueprints (15 per artisan + 15 common), 30 modules; another artisan's product/module is refused (3 ms)
- ✅ crafting an artisan product with a Bound Card adds it once, owned by that artisan (19 ms)
- ✅ tailor tl_snip → body: same enemy UID / PartInstance pid / numbers; no state, RNG or card spent by preview (4 ms)
- ✅ clockmaker ck_gear_strike → part: same enemy UID / PartInstance pid / numbers; no state, RNG or card spent by preview (4 ms)
- ✅ clockmaker ck_set_timer → body: same enemy UID / PartInstance pid / numbers; no state, RNG or card spent by preview (3 ms)
- ✅ carver cv_precise_cut → part: same enemy UID / PartInstance pid / numbers; no state, RNG or card spent by preview (3 ms)
- ✅ carver cv_mark_grain → part: same enemy UID / PartInstance pid / numbers; no state, RNG or card spent by preview (3 ms)
- ✅ carver cv_hone → self: same enemy UID / PartInstance pid / numbers; no state, RNG or card spent by preview (4 ms)
- ✅ the part target list never covers the body: body and part targets resolve to different outcomes (3 ms)
- ✅ a schema 5 Tailor save stays Tailor: no conversion, no grants; only neutral combat fields are added (3 ms)
- ✅ every character art, card art and workshop icon used by content exists in the manifest (7 ms)
- ✅ 3 Damaged cloth -> 1 Intact unlocks a recipe that needs Intact; expanding 8 -> 12 lets in salvage a full Satchel refused (5 ms)

### tests/unit/rng.test.js — passed
- ✅ is deterministic for the same seed (24 ms)
- ✅ serializes and resumes state exactly (8 ms)
- ✅ int() stays in range and covers it (130 ms)
- ✅ derived streams are separated and stable (1 ms)
- ✅ weighted() respects weights roughly (21 ms)
- ✅ seed strings are 6 readable chars (1 ms)
- ✅ stable hashing ignores key order (1 ms)
- ✅ gameplay source never uses Math.random (5 ms)

### tests/unit/save.test.js — passed
- ✅ alternates slots with monotonic revisions and loads the newest (16 ms)
- ✅ falls back to the previous valid slot when the newest is corrupt (no silent wipe) (6 ms)
- ✅ reports corrupt (not empty) when both slots are invalid, keeping raw data (16 ms)
- ✅ read-back failure leaves the previous save as latest (5 ms)
- ✅ coalesces rapid saves and serializes writes (4 ms)
- ✅ rejects invalid payloads before writing (4 ms)
- ✅ export -> import round-trips; invalid import does not touch storage (7 ms)
- ✅ migrates schema 0 saves (fixture) through 1, 2 and 3 to schema 4 (4 ms)
- ✅ localStorage backend + probe work with a Storage-like object (1 ms)
- ✅ normalizes settings into safe ranges (1 ms)
- ✅ a real Phase 01 export imports into schema 4 (Phase 02 starter deck at migration time, empty 8-slot inventory), keeping pose/fog/objectives (10 ms)
- ✅ an ACTIVE Phase 02 combat resumes in Phase 03: same piles/HP/intents, parts at full durability, nextTurn + card RNG added (7 ms)
- ✅ a pending Phase 02 card reward stays claimable exactly once; materials record is "none" (no retroactive loot) (2 ms)

### tests/unit/traversal.test.js — passed
- ✅ forward moves exactly one tile along facing; back moves one tile opposite without turning (11 ms)
- ✅ turns are exact 90 degree steps and four turns return to the same facing (5 ms)
- ✅ blocked edges (walls) cannot be crossed and cause no domain mutation or commit (75 ms)
- ✅ the sealed boss gate blocks movement but is reachable and completes the objective exactly once (6 ms)
- ✅ a loop can be walked physically and returns to the starting tile (forward + backtrack) (74 ms)
- ✅ fog reveals current tile, open neighbours and line of sight; never shrinks (7 ms)
- ✅ deterministic command replay: seed + commands -> identical state hash (7 ms)

## 4. Generator acceptance (120 seeds: QA-000 … QA-119)

* Failed seeds: **0** (log: `tests/output/seed-audit.json`, included in VisualEvidence ZIP)
* Average tiles 45.5, edges 47.1, independent loops 2.6 (min 2), branch tiles 11.7 (min 7)
* Retries used: 0 seeds needed ≥1 deterministic retry (max attempt 0)
* Checked per seed: edge parity, unique in-bounds coordinates, full reachability, only boss behind sealed gate, ≥2 loops, ≥3 dead ends, straight/L/T shapes, B1 quota (combat 6–8, elite 1, workshop 2, safe 2, cache 3, event 2, boss 1), early/mid/late tiers, determinism (same seed → same hash), pack/unpack hash tamper detection.
* Binding: 100 seeds × 3 shuffled exploration orders → byte-identical room/decor binding.

## 5. Browser runtime scenarios

| Result | Scenario | Checks | ms |
|---|---|---|---|
| PASS | boot: title screen over HTTP, no console errors, no external requests | 3/3 | 3786 |
| PASS | new expedition: seeded world, camera at real tile coordinates | 4/4 | 11772 |
| PASS | forward: real camera translation with easing (sequential frames), arrival commit + save | 5/5 | 13116 |
| PASS | turn: animated 90° yaw (mid-turn frame), exact final yaw | 4/4 | 8751 |
| PASS | blocked edge: wall bump does not move pose or camera | 5/5 | 5531 |
| PASS | multi-tap: rapid taps during a move commit only one step (movement lock) | 2/2 | 8192 |
| PASS | hold-to-walk: touch hold chains steps, release stops (pointer capture/cancel safe) | 3/3 | 3974 |
| PASS | route to the Keeper's Gate by touch: forks, doors, loop/branch geometry, objective exact-once | 19/19 | 24768 |
| PASS | backtrack: walking back along the route returns through the same persistent corridor | 4/4 | 10808 |
| PASS | modal input lock: pause menu blocks movement taps (no tap-through) | 4/4 | 6482 |
| PASS | minimap & full map (fog of war, no teleport), satchel shows locked future content | 3/3 | 7544 |
| PASS | reload: continue restores seed, pose, facing, fog and objective from A/B save | 6/6 | 6616 |
| PASS | save corruption fallback: corrupt newest slot -> previous valid revision loads (recovered) | 3/3 | 10985 |
| PASS | export/import: download valid JSON; invalid import leaves profile untouched; valid import replaces | 3/3 | 20700 |
| PASS | settings: left-handed mirror + Turkish UI apply live and persist | 3/3 | 18483 |
| PASS | abandon + new expedition: new seed/topology persists across reload (old run never resurrected) | 2/2 | 10275 |
| PASS | WebGL context loss -> restore keeps rendering | 2/2 | 3348 |
| PASS | viewport 640x360: HUD fits, targets >= 48 CSS px, no overlap / horizontal scroll | 7/7 | 13675 |
| PASS | viewport 844x390: HUD fits, targets >= 48 CSS px, no overlap / horizontal scroll | 7/7 | 22234 |
| PASS | viewport 960x432: HUD fits, targets >= 48 CSS px, no overlap / horizontal scroll | 7/7 | 27636 |
| PASS | viewport 880x360_22by9: HUD fits, targets >= 48 CSS px, no overlap / horizontal scroll | 7/7 | 21263 |
| PASS | portrait: orientation prompt shown, game still running underneath | 2/2 | 3288 |
| PASS | P02 corridor-to-combat: enemy visible from the corridor, physical approach, staging, HUD swap, cards dealt | 10/10 | 26145 |
| PASS | P02 touch targeting: preview + legal targets highlighted, tap enemy to play, Block card by double tap | 7/7 | 18828 |
| PASS | P02 invalid card: not enough Energy -> explanatory feedback, no mutation | 2/2 | 39368 |
| PASS | P02 rapid double tap on End Turn resolves exactly one enemy turn | 1/1 | 3966 |
| PASS | P02 traversal locked during combat (keyboard + hidden D-pad) | 2/2 | 971 |
| PASS | P02 reload mid-combat restores piles, actors, intents, energy, Thread and turn exactly | 2/2 | 7035 |
| PASS | P02 reload mid-action (during enemy turn animation): no repeated damage or enemy action | 3/3 | 10334 |
| PASS | P02 victory -> reward pending survives reload (same canonical offer) -> pick -> same corridor | 11/11 | 127360 |
| PASS | P02 dual encounter: 2 independent actors, first kill is not victory, victory exactly once | 9/9 | 112497 |
| PASS | P02 triple encounter: 3 independent actors, first kill is not victory, victory exactly once | 9/9 | 210019 |
| PASS | P02 defeat: lethal damage ends the run in the same cycle, no reward, no Continue | 3/3 | 40648 |
| PASS | P02 reduced motion + 2x speed vs normal 1x: identical combat domain state for the same touches | 2/2 | 54836 |
| PASS | P02 Turkish + left-handed combat HUD | 4/4 | 38856 |
| PASS | P02 combat viewport 640x360: cards/targets/buttons >= 48px, inside viewport, 10-card hand fits | 7/7 | 18792 |
| PASS | P02 combat viewport 844x390: cards/targets/buttons >= 48px, inside viewport, 10-card hand fits | 7/7 | 25925 |
| PASS | P02 combat viewport 960x432: cards/targets/buttons >= 48px, inside viewport, 10-card hand fits | 7/7 | 31099 |
| PASS | P02 combat viewport 880x360_22by9: cards/targets/buttons >= 48px, inside viewport, 10-card hand fits | 7/7 | 22075 |
| PASS | P03 drag targeting: curved arrow to a PART, damage preview == resolution, exactly one commit | 10/10 | 36948 |
| PASS | P03 drag to BODY, self card to play zone, invalid target cancel, empty release cancel | 6/6 | 12906 |
| PASS | P03 gesture safety: pointercancel, second finger, resize, pause, reload during drag never commit | 8/8 | 15049 |
| PASS | P03 combat Satchel is read-only (no discard/claim, no tap-through) | 3/3 | 10958 |
| PASS | P03 part break + removal: layered visuals, notices, intent HUD update; victory -> salvage overlay -> card -> same corridor | 19/19 | 95172 |
| PASS | P03 full Satchel: salvage left pending (no partial insert), survives reload, claimed after confirmed discard | 9/9 | 151027 |
| PASS | P03 Material Cache room: deterministic Intact bundle, no reroll, pending when full, exhausted only after claim | 8/8 | 69797 |
| PASS | P03 save migration in the browser: real Phase 02 runtime export (active combat) imports, resumes, parts targetable | 7/7 | 7673 |
| PASS | P03 hand layouts 640x360: 1/4/5/7/10 cards fit, fan readable, real drag works on each of 3 enemies with 10 cards | 9/9 | 36284 |
| PASS | P03 hand layouts 844x390: 1/4/5/7/10 cards fit, fan readable, real drag works on each of 3 enemies with 10 cards | 9/9 | 50786 |
| PASS | P03 hand layouts 960x432: 1/4/5/7/10 cards fit, fan readable, real drag works on each of 3 enemies with 10 cards | 9/9 | 61599 |
| PASS | P03 hand layouts 880x360_22by9: 1/4/5/7/10 cards fit, fan readable, real drag works on each of 3 enemies with 10 cards | 9/9 | 48882 |
| PASS | standalone file:// with network disabled: boots, explores, fights (combat), saves, zero external requests | 8/8 | 45839 |
| PASS | standalone over HTTP: boots and moves, only same-origin document request | 3/3 | 8382 |
| PASS | P03 standalone file:// offline: explore -> combat -> arrow drag -> part break/removal -> victory -> salvage -> Satchel -> save -> reload | 6/6 | 91091 |
| PASS | P04 all 16 normal encounter templates at runtime: seed+room binding, walked in by touch, staged, intents, one enemy turn | 98/98 | 359899 |
| PASS | P04 Toy Captain elite: entered by touch, recruit summon, Command = immediate ally actions, roles/cap HUD, reload mid-elite and after Command | 14/14 | 57780 |
| PASS | P04 Grand Toy Keeper: arena + supports, part drag (preview == result), invalid cancel, Collection/phase HUD, 4 viewports | 23/23 | 36241 |
| PASS | P04 Safe Room / Workshop: modal layout on 4 viewports, full-HP rest disabled and not consumed, workshop revisitable, reload | 21/21 | 45766 |
| PASS | P04 six events at runtime: art + exact previews, choice == preview, exact-once across reload, full-inventory pending is atomic | 66/66 | 162090 |
| PASS | P04 full Storage Halls runtime replay over HTTP (selective-dismantle trace): elite -> gate -> Keeper both phases -> reward -> Storage Halls Complete, 12 reload checkpoints | 34/34 | 485319 |
| PASS | P04 standalone file:// OFFLINE full Storage Halls replay (body-rush trace): boot -> all rooms -> elite -> Keeper -> Complete, zero requests | 13/13 | 419922 |
| PASS | P04 performance states (SwiftShader, not a device): exploration, backtracking, elite + 2 recruits, boss + 2 supports, arrow drag, enemy-turn FX | 7/7 | 54508 |
| PASS | P04 gameplay video: Grand Toy Keeper fight (real recorded commands) -> boss reward -> Storage Halls Complete | 2/2 | 168969 |
| PASS | gameplay video: corridor -> combat approach -> card play -> enemy turn -> victory -> reward -> same corridor (+ frame-time sample) | 2/2 | 75913 |
| PASS | P05 hidden seed: no seed field / seed text in the normal UI, seed only in the QA profile | 6/6 | 8993 |
| PASS | P05 Workshop UI by touch: craft, track, equip, upgrade, module craft+install, card upgrade, convert, expand, dismantle (confirm), atomic + reload | 44/44 | 50555 |
| PASS | P05 Satchel equipment tab + consumable belt used in combat (Plank Shield = +10 Block through the combat pipeline) | 6/6 | 47627 |
| PASS | P05 salvage onboarding: 3 steps advance on committed events only, skippable, persisted in the profile, reopenable from Help | 8/8 | 22064 |
| PASS | P05 targeting + smart preview by touch @640x360: body silhouette vs part mask, only valid targets, preview == result, off-target cancels | 9/9 | 12922 |
| PASS | P05 targeting + smart preview by touch @844x390: body silhouette vs part mask, only valid targets, preview == result, off-target cancels | 9/9 | 17376 |
| PASS | P05 targeting + smart preview by touch @880x360: body silhouette vs part mask, only valid targets, preview == result, off-target cancels | 9/9 | 16642 |
| PASS | P05 damage-type feedback: typed FX + only the hit enemy reacts; part-only hit leaves body HP unchanged | 5/5 | 18355 |
| PASS | P05 hold-to-walk: accelerates/cruises, stops at forks / rooms / fights ahead / gates / bends with a HUD reason; release stops within one tile | 6/6 | 15852 |
| PASS | P05 reward screen by source: standard / broken / removed groups, tracked + craftable summary; progression strip from real state | 6/6 | 71291 |
| PASS | P05 save migration in the browser: real Phase 04 (schema 4) mid-boss export -> schema 5, no free equipment/materials/blueprints, resumes | 8/8 | 8099 |
| PASS | P05 environment identity + asset metadata: Workshop lighting mood on entry, manifest covers every registered asset | 3/3 | 14462 |
| PASS | P05 standalone file:// offline: hidden seed, explore, Workshop opens + crafts with salvage, zero external requests | 6/6 | 16528 |
| PASS | P05 video: Workshop craft/upgrade -> combat drag with smart preview -> typed hit (short combined clip) | 1/1 | 38099 |
| PASS | P06 character select @640x360: 3 artisans with portrait, story, HP, resource, playstyle, builds, strengths, starter deck + Blueprints; seed hidden; fits the screen | 17/17 | 6876 |
| PASS | P06 character select @844x390: 3 artisans with portrait, story, HP, resource, playstyle, builds, strengths, starter deck + Blueprints; seed hidden; fits the screen | 22/22 | 16893 |
| PASS | P06 character select @880x360: 3 artisans with portrait, story, HP, resource, playstyle, builds, strengths, starter deck + Blueprints; seed hidden; fits the screen | 17/17 | 8471 |
| PASS | P06 Clockmaker by touch @844x390: Wind-Up pips, Mechanism, Program Queue chip; preview == commit; reload keeps the queue; it fires exactly once | 14/14 | 29365 |
| PASS | P06 Carver by touch @640x360: Sharpness pips, Carve Mark on a PartInstance (pip + preview line), preview == commit, Keen dulls; reload keeps marks | 11/11 | 24670 |
| PASS | P06 HUD layout clockmaker @640x360: resource + artisan row never cover hand, intents, arrow start or End Turn; nothing off-screen | 6/6 | 12640 |
| PASS | P06 HUD layout carver @844x390: resource + artisan row never cover hand, intents, arrow start or End Turn; nothing off-screen | 6/6 | 16257 |
| PASS | P06 HUD layout clockmaker @880x360: resource + artisan row never cover hand, intents, arrow start or End Turn; nothing off-screen | 6/6 | 16178 |
| PASS | P06 HUD layout carver @880x360: resource + artisan row never cover hand, intents, arrow start or End Turn; nothing off-screen | 6/6 | 16078 |
| PASS | P06 Workshop as Clockmaker @640x360: only own + common discoveries; All / Mine / Common filters; character tag on details | 9/9 | 43467 |
| PASS | P06 save migration in the browser: real Phase 04 export -> schema 6, stays Tailor (never converted), no free cards/materials/equipment | 7/7 | 4854 |
| PASS | P06 standalone file:// offline @880x360: start as Clockmaker, Clockmaker hands, combat HUD, zero external requests | 5/5 | 16548 |
| PASS | main session console & network audit | 4/4 |  |



### Scenarios re-run (original failures kept on record)

| Scenario | Original | Original failed checks / errors | Re-run | Reason |
|---|---|---|---|---|
| P04 gameplay video: Grand Toy Keeper fight (real recorded commands) -> boss reward -> Storage Halls Complete | failed | page.evaluate: Target page, context or browser has been closed     at replayTrace (/home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:2120:26)     at async file:///home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:2238:22     at async run (/home/us | passed | aborted, not failed: the session's 60-minute background time limit stopped the full run during the P04 Keeper video; the browser closed and this scenario never ran a check. Re-run unchanged on the same final v0.6.0 build (no product or test change). |
| gameplay video: corridor -> combat approach -> card play -> enemy turn -> victory -> reward -> same corridor (+ frame-time sample) | failed | browser.newContext: Target page, context or browser has been closed Browser logs:  [pid=11593][err] [1206/210314.761176:INFO:CONSOLE:5] "WebGL: INVALID_OPERATION: delete: object does not belong to this context", source: http://127.0.0.1:40417/assets/index-yi3pE7JG.js (5) [pid=11593][err] [1206/21031 | passed | aborted, not failed: the session's 60-minute background time limit stopped the full run during the P04 Keeper video; the browser closed and this scenario never ran a check. Re-run unchanged on the same final v0.6.0 build (no product or test change). |
| P05 hidden seed: no seed field / seed text in the normal UI, seed only in the QA profile | failed | browser.newContext: Target page, context or browser has been closed     at async newPage (/home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:66:19)     at async file:///home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:2308:13     at async run (/ho | passed | aborted, not failed: the session's 60-minute background time limit stopped the full run during the P04 Keeper video; the browser closed and this scenario never ran a check. Re-run unchanged on the same final v0.6.0 build (no product or test change). |
| P05 Workshop UI by touch: craft, track, equip, upgrade, module craft+install, card upgrade, convert, expand, dismantle (confirm), atomic + reload | failed | browser.newContext: Target page, context or browser has been closed     at async newPage (/home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:66:19)     at async file:///home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:2340:13     at async run (/ho | passed | aborted, not failed: the session's 60-minute background time limit stopped the full run during the P04 Keeper video; the browser closed and this scenario never ran a check. Re-run unchanged on the same final v0.6.0 build (no product or test change). |
| P05 Satchel equipment tab + consumable belt used in combat (Plank Shield = +10 Block through the combat pipeline) | failed | browser.newContext: Target page, context or browser has been closed     at async newPage (/home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:66:19)     at async file:///home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:2444:26     at async run (/ho | passed | aborted, not failed: the session's 60-minute background time limit stopped the full run during the P04 Keeper video; the browser closed and this scenario never ran a check. Re-run unchanged on the same final v0.6.0 build (no product or test change). |
| P05 salvage onboarding: 3 steps advance on committed events only, skippable, persisted in the profile, reopenable from Help | failed | browser.newContext: Target page, context or browser has been closed     at async newPage (/home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:66:19)     at async file:///home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:2490:13     at async run (/ho | passed | aborted, not failed: the session's 60-minute background time limit stopped the full run during the P04 Keeper video; the browser closed and this scenario never ran a check. Re-run unchanged on the same final v0.6.0 build (no product or test change). |
| P05 targeting + smart preview by touch @640x360: body silhouette vs part mask, only valid targets, preview == result, off-target cancels | failed | browser.newContext: Target page, context or browser has been closed     at async newPage (/home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:66:19)     at async file:///home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:2532:15     at async run (/ho | passed | aborted, not failed: the session's 60-minute background time limit stopped the full run during the P04 Keeper video; the browser closed and this scenario never ran a check. Re-run unchanged on the same final v0.6.0 build (no product or test change). |
| P05 targeting + smart preview by touch @844x390: body silhouette vs part mask, only valid targets, preview == result, off-target cancels | failed | browser.newContext: Target page, context or browser has been closed     at async newPage (/home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:66:19)     at async file:///home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:2532:15     at async run (/ho | passed | aborted, not failed: the session's 60-minute background time limit stopped the full run during the P04 Keeper video; the browser closed and this scenario never ran a check. Re-run unchanged on the same final v0.6.0 build (no product or test change). |
| P05 targeting + smart preview by touch @880x360: body silhouette vs part mask, only valid targets, preview == result, off-target cancels | failed | browser.newContext: Target page, context or browser has been closed     at async newPage (/home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:66:19)     at async file:///home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:2532:15     at async run (/ho | passed | aborted, not failed: the session's 60-minute background time limit stopped the full run during the P04 Keeper video; the browser closed and this scenario never ran a check. Re-run unchanged on the same final v0.6.0 build (no product or test change). |
| P05 damage-type feedback: typed FX + only the hit enemy reacts; part-only hit leaves body HP unchanged | failed | browser.newContext: Target page, context or browser has been closed     at async newPage (/home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:66:19)     at async file:///home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:2601:13     at async run (/ho | passed | aborted, not failed: the session's 60-minute background time limit stopped the full run during the P04 Keeper video; the browser closed and this scenario never ran a check. Re-run unchanged on the same final v0.6.0 build (no product or test change). |
| P05 hold-to-walk: accelerates/cruises, stops at forks / rooms / fights ahead / gates / bends with a HUD reason; release stops within one tile | failed | browser.newContext: Target page, context or browser has been closed     at async newPage (/home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:66:19)     at async file:///home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:2631:13     at async run (/ho | passed | aborted, not failed: the session's 60-minute background time limit stopped the full run during the P04 Keeper video; the browser closed and this scenario never ran a check. Re-run unchanged on the same final v0.6.0 build (no product or test change). |
| P05 reward screen by source: standard / broken / removed groups, tracked + craftable summary; progression strip from real state | failed | browser.newContext: Target page, context or browser has been closed     at async newPage (/home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:66:19)     at async file:///home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:2680:13     at async run (/ho | passed | aborted, not failed: the session's 60-minute background time limit stopped the full run during the P04 Keeper video; the browser closed and this scenario never ran a check. Re-run unchanged on the same final v0.6.0 build (no product or test change). |
| P05 save migration in the browser: real Phase 04 (schema 4) mid-boss export -> schema 5, no free equipment/materials/blueprints, resumes | failed | browser.newContext: Target page, context or browser has been closed     at async newPage (/home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:66:19)     at async file:///home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:2703:13     at async run (/ho | passed | aborted, not failed: the session's 60-minute background time limit stopped the full run during the P04 Keeper video; the browser closed and this scenario never ran a check. Re-run unchanged on the same final v0.6.0 build (no product or test change). |
| P05 environment identity + asset metadata: Workshop lighting mood on entry, manifest covers every registered asset | failed | browser.newContext: Target page, context or browser has been closed     at async newPage (/home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:66:19)     at async file:///home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:2723:13     at async run (/ho | passed | aborted, not failed: the session's 60-minute background time limit stopped the full run during the P04 Keeper video; the browser closed and this scenario never ran a check. Re-run unchanged on the same final v0.6.0 build (no product or test change). |
| P05 standalone file:// offline: hidden seed, explore, Workshop opens + crafts with salvage, zero external requests | failed | browser.newContext: Target page, context or browser has been closed     at async newPage (/home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:66:19)     at async file:///home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:2742:13     at async run (/ho | passed | aborted, not failed: the session's 60-minute background time limit stopped the full run during the P04 Keeper video; the browser closed and this scenario never ran a check. Re-run unchanged on the same final v0.6.0 build (no product or test change). |
| P05 video: Workshop craft/upgrade -> combat drag with smart preview -> typed hit (short combined clip) | failed | browser.newContext: Target page, context or browser has been closed     at async newPage (/home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:66:19)     at async file:///home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:2775:13     at async run (/ho | passed | aborted, not failed: the session's 60-minute background time limit stopped the full run during the P04 Keeper video; the browser closed and this scenario never ran a check. Re-run unchanged on the same final v0.6.0 build (no product or test change). |
| P06 character select @640x360: 3 artisans with portrait, story, HP, resource, playstyle, builds, strengths, starter deck + Blueprints; seed hidden; fits the screen | failed | browser.newContext: Target page, context or browser has been closed     at async newPage (/home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:66:19)     at async file:///home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:2874:15     at async run (/ho | passed | aborted, not failed: the session's 60-minute background time limit stopped the full run during the P04 Keeper video; the browser closed and this scenario never ran a check. Re-run unchanged on the same final v0.6.0 build (no product or test change). |
| P06 character select @844x390: 3 artisans with portrait, story, HP, resource, playstyle, builds, strengths, starter deck + Blueprints; seed hidden; fits the screen | failed | browser.newContext: Target page, context or browser has been closed     at async newPage (/home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:66:19)     at async file:///home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:2874:15     at async run (/ho | passed | aborted, not failed: the session's 60-minute background time limit stopped the full run during the P04 Keeper video; the browser closed and this scenario never ran a check. Re-run unchanged on the same final v0.6.0 build (no product or test change). |
| P06 character select @880x360: 3 artisans with portrait, story, HP, resource, playstyle, builds, strengths, starter deck + Blueprints; seed hidden; fits the screen | failed | browser.newContext: Target page, context or browser has been closed     at async newPage (/home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:66:19)     at async file:///home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:2874:15     at async run (/ho | passed | aborted, not failed: the session's 60-minute background time limit stopped the full run during the P04 Keeper video; the browser closed and this scenario never ran a check. Re-run unchanged on the same final v0.6.0 build (no product or test change). |
| P06 Clockmaker by touch @844x390: Wind-Up pips, Mechanism, Program Queue chip; preview == commit; reload keeps the queue; it fires exactly once | failed | browser.newContext: Target page, context or browser has been closed     at async newPage (/home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:66:19)     at async file:///home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:2935:13     at async run (/ho | passed | aborted, not failed: the session's 60-minute background time limit stopped the full run during the P04 Keeper video; the browser closed and this scenario never ran a check. Re-run unchanged on the same final v0.6.0 build (no product or test change). |
| P06 Carver by touch @640x360: Sharpness pips, Carve Mark on a PartInstance (pip + preview line), preview == commit, Keen dulls; reload keeps marks | failed | browser.newContext: Target page, context or browser has been closed     at async newPage (/home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:66:19)     at async file:///home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:2989:13     at async run (/ho | passed | aborted, not failed: the session's 60-minute background time limit stopped the full run during the P04 Keeper video; the browser closed and this scenario never ran a check. Re-run unchanged on the same final v0.6.0 build (no product or test change). |
| P06 HUD layout clockmaker @640x360: resource + artisan row never cover hand, intents, arrow start or End Turn; nothing off-screen | failed | browser.newContext: Target page, context or browser has been closed     at async newPage (/home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:66:19)     at async file:///home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:3054:15     at async run (/ho | passed | aborted, not failed: the session's 60-minute background time limit stopped the full run during the P04 Keeper video; the browser closed and this scenario never ran a check. Re-run unchanged on the same final v0.6.0 build (no product or test change). |
| P06 HUD layout carver @844x390: resource + artisan row never cover hand, intents, arrow start or End Turn; nothing off-screen | failed | browser.newContext: Target page, context or browser has been closed     at async newPage (/home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:66:19)     at async file:///home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:3054:15     at async run (/ho | passed | aborted, not failed: the session's 60-minute background time limit stopped the full run during the P04 Keeper video; the browser closed and this scenario never ran a check. Re-run unchanged on the same final v0.6.0 build (no product or test change). |
| P06 HUD layout clockmaker @880x360: resource + artisan row never cover hand, intents, arrow start or End Turn; nothing off-screen | failed | browser.newContext: Target page, context or browser has been closed     at async newPage (/home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:66:19)     at async file:///home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:3054:15     at async run (/ho | passed | aborted, not failed: the session's 60-minute background time limit stopped the full run during the P04 Keeper video; the browser closed and this scenario never ran a check. Re-run unchanged on the same final v0.6.0 build (no product or test change). |
| P06 HUD layout carver @880x360: resource + artisan row never cover hand, intents, arrow start or End Turn; nothing off-screen | failed | browser.newContext: Target page, context or browser has been closed     at async newPage (/home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:66:19)     at async file:///home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:3054:15     at async run (/ho | passed | aborted, not failed: the session's 60-minute background time limit stopped the full run during the P04 Keeper video; the browser closed and this scenario never ran a check. Re-run unchanged on the same final v0.6.0 build (no product or test change). |
| P06 Workshop as Clockmaker @640x360: only own + common discoveries; All / Mine / Common filters; character tag on details | failed | browser.newContext: Target page, context or browser has been closed     at async newPage (/home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:66:19)     at async file:///home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:3071:13     at async run (/ho | passed | aborted, not failed: the session's 60-minute background time limit stopped the full run during the P04 Keeper video; the browser closed and this scenario never ran a check. Re-run unchanged on the same final v0.6.0 build (no product or test change). |
| P06 save migration in the browser: real Phase 04 export -> schema 6, stays Tailor (never converted), no free cards/materials/equipment | failed | browser.newContext: Target page, context or browser has been closed     at async newPage (/home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:66:19)     at async file:///home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:3118:13     at async run (/ho | passed | aborted, not failed: the session's 60-minute background time limit stopped the full run during the P04 Keeper video; the browser closed and this scenario never ran a check. Re-run unchanged on the same final v0.6.0 build (no product or test change). |
| P06 standalone file:// offline @880x360: start as Clockmaker, Clockmaker hands, combat HUD, zero external requests | failed | browser.newContext: Target page, context or browser has been closed     at async newPage (/home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:66:19)     at async file:///home/user/aygforge.github.io/TheForgottenWorkshop/scripts/browser-tests.mjs:3138:13     at async run (/ho | passed | aborted, not failed: the session's 60-minute background time limit stopped the full run during the P04 Keeper video; the browser closed and this scenario never ran a check. Re-run unchanged on the same final v0.6.0 build (no product or test change). |

The product build was not changed between the full run and these re-runs; the reason column says what, if anything, changed (test scripts only) and why each was re-run.

### Browser run history this phase (earlier runs kept on record)

| # | Build | Result | What happened |
|---|---|---|---|
| 1 | v0.6.0 pre-release (before the screenshot fixes) | 90/91 scenarios | Full suite. P04 Toy Captain failed: the re-recorded Phase 06 body-rush trace reaches the Captain with less HP, so the 2-recruit stage save left the Tailor at 4 HP and the passive Command loop killed her (test-side cause). |
| 2 | same | 1/1 re-run passed | Test-side fix: the Command part continues from an earlier real save of the same fight (turn 2, 1 recruit, 48 HP). Product code unchanged. |
| 3 | v0.6.0 pre-release | 18/18 (159 checks) | P06 + standalone re-check on the bundle after the version bump. Superseded: the product changed afterwards (next row). |
| 4 | product fixes | 9/9 (67 checks) | Three PRODUCT bugs found by reviewing the screenshots, not by an automated check: raw Workshop loc keys (ws.fx.*, ws.use.*, ws.when.*) in Clockmaker/Carver product details; exploration HUD named every artisan 'The Tailor'; the Clockmaker Wind-Up/Program row sat under the pile buttons. All three fixed; the content validator and browser checks were extended so they now catch each of them. |
| 5 | FINAL v0.6.0 | 63/91 passed, 28 aborted (0 failed checks of 601) | Fresh full suite on the final build. The session's 60-minute background limit stopped it during the P04 Keeper video; the browser closed and the remaining scenarios aborted without running a single check (0 failed checks of the checks that ran). |
| 6 | FINAL v0.6.0 (same build) | 28/28 passed (+ console audit; 260 checks) → final 91/91, 857 checks, 0 failed | Exactly the aborted scenarios re-run on the same final build and merged; their aborted entries are kept in the re-run table below. |

The scenario table above is the final v0.6.0 build only: rows 5 and 6 together. No product code changed between rows 5 and 6.

### Motion evidence (camera probe during one forward move, sequential frames)

| frame | animating | camera x | camera z | yaw |
|---|---|---|---|---|
| 0 | true | 20 | 28.8099 | 0 |
| 1 | false | 20 | 28 | 0 |
| 2 | false | 20 | 28 | 0 |
| 3 | false | 20 | 28 | 0 |
| 4 | false | 20 | 28 | 0 |

Screenshots at 2× DPR take longer than one 0.44 s move under software GL, so only the first captured frame is mid-move; the camera probe confirms interpolation (value strictly between tiles). For continuous motion see the recorded video and `motion_strip_from_video_4fps.png` (12 consecutive frames at 4 fps from the same session).

Route walked by touch to the Keeper's Gate (seed P02-617): 10 tile moves, camera verified at `tile×4 m` after each arrival.

### Corridor-to-combat approach (camera probe, consecutive samples)

| # | state | camera x | camera z | eye height |
|---|---|---|---|---|
| 0 | exploration | 19.6082 | 32 | 1.452 |
| 1 | exploration | 19.3034 | 32 | 1.376 |
| 2 | exploration | 18.9116 | 32 | 1.278 |
| 3 | combat | 17.6 | 32 | 0.950 |
| 4 | combat | 17.6 | 32 | 0.950 |
| 5 | combat | 17.6 | 32 | 0.950 |
| 6 | combat | 17.6 | 32 | 0.950 |

### Combat balance (automated greedy bots through GameController)

Greedy bots through GameController, 40 seeds per encounter, full HP, deck = Tailor starter (+ salvage kit variant). Time = turns/actions; wall-clock not simulated.

#### Deck: starter

| Strategy | Encounter | Tier | Enemies | Win | Avg turns | Avg HP lost | Avg energy | Broken | Removed | Materials/win | D / I / P per win |
|---|---|---|---|---|---|---|---|---|---|---|---|
| body_rush | sh_e01 | early | patched_rabbit | 100% | 4.53 | -7.2 | 13.28 | 0 | 0 | 2 | 2 / 0 / 0 |
| body_rush | sh_e02 | early | wooden_sentry | 100% | 5.03 | -3.13 | 14.45 | 0 | 0 | 2 | 2 / 0 / 0 |
| body_rush | sh_e03 | early | tin_mouse+tin_mouse | 100% | 6.58 | -4.17 | 19.05 | 0 | 0 | 2 | 2 / 0 / 0 |
| body_rush | sh_m01 | mid | patched_rabbit+tin_mouse | 100% | 8.1 | 0.1 | 23.73 | 0 | 0 | 3 | 3 / 0 / 0 |
| body_rush | sh_m02 | mid | tin_mouse+wooden_sentry | 100% | 8.95 | -0.1 | 26.18 | 0 | 0 | 3 | 3 / 0 / 0 |
| body_rush | sh_l01 | late | tin_mouse+patched_rabbit+tin_mouse | 100% | 12.32 | 14.57 | 36.17 | 0 | 0 | 4 | 4 / 0 / 0 |
| body_rush | sh_l02 | late | patched_rabbit+wooden_sentry+tin_mouse | 100% | 14.55 | 24.93 | 42.85 | 0 | 0 | 5 | 5 / 0 / 0 |
| body_rush | sh_e04 | early | button_doll | 100% | 4.2 | -5.85 | 12.15 | 0 | 0 | 2 | 2 / 0 / 0 |
| body_rush | sh_e05 | early | windup_duck | 100% | 4.72 | -5.03 | 13.85 | 0 | 0 | 2 | 2 / 0 / 0 |
| body_rush | sh_m03 | mid | block_caterpillar | 100% | 5.88 | -5.8 | 17.18 | 0 | 0 | 2 | 2 / 0 / 0 |
| body_rush | sh_m04 | mid | toybox_mimic | 100% | 5.5 | -5.2 | 16.05 | 0 | 0 | 2 | 2 / 0 / 0 |
| body_rush | sh_m05 | mid | button_doll+tin_mouse | 100% | 8.63 | 3.25 | 24.98 | 0 | 0 | 3 | 3 / 0 / 0 |
| body_rush | sh_m06 | mid | windup_duck+patched_rabbit | 100% | 10.75 | 11 | 31.63 | 0 | 0 | 4 | 4 / 0 / 0 |
| body_rush | sh_l03 | late | plush_bear+button_doll | 100% | 13.9 | 7.17 | 40.9 | 0 | 0 | 5 | 5 / 0 / 0 |
| body_rush | sh_l04 | late | block_caterpillar+windup_duck | 100% | 12.8 | 17.15 | 37.8 | 0 | 0 | 4 | 4 / 0 / 0 |
| body_rush | sh_l05 | late | toybox_mimic+wooden_sentry | 100% | 12.57 | 17 | 37.05 | 0 | 0 | 4 | 4 / 0 / 0 |
| part_break | sh_e01 | early | patched_rabbit | 100% | 6.72 | -7.55 | 19.88 | 3 | 0 | 6 | 6 / 0 / 0 |
| part_break | sh_e02 | early | wooden_sentry | 100% | 7.55 | -4.25 | 22.18 | 3 | 0 | 6 | 6 / 0 / 0 |
| part_break | sh_e03 | early | tin_mouse+tin_mouse | 100% | 11.68 | -5.3 | 34.38 | 5.65 | 0 | 7.65 | 7.65 / 0 / 0 |
| part_break | sh_m01 | mid | patched_rabbit+tin_mouse | 100% | 12.6 | -2.1 | 37.33 | 5.8 | 0.07 | 9.85 | 9.7 / 0.15 / 0 |
| part_break | sh_m02 | mid | tin_mouse+wooden_sentry | 100% | 13.95 | -0.9 | 41.38 | 5.9 | 0 | 9.9 | 9.9 / 0 / 0 |
| part_break | sh_l01 | late | tin_mouse+patched_rabbit+tin_mouse | 100% | 20.5 | 17.52 | 60.9 | 8.13 | 0.03 | 13.15 | 13.1 / 0.05 / 0 |
| part_break | sh_l02 | late | patched_rabbit+wooden_sentry+tin_mouse | 100% | 23.75 | 27.38 | 70.45 | 8.6 | 0.03 | 15.28 | 15.22 / 0.05 / 0 |
| part_break | sh_e04 | early | button_doll | 100% | 6.55 | -4.83 | 18.93 | 2.92 | 0.07 | 5.08 | 4.92 / 0.15 / 0 |
| part_break | sh_e05 | early | windup_duck | 100% | 8.18 | -6.25 | 23.95 | 2.95 | 0.05 | 5 | 4.95 / 0.05 / 0 |
| part_break | sh_m03 | mid | block_caterpillar | 100% | 9.9 | -5.28 | 29.38 | 3 | 0 | 5 | 5 / 0 / 0 |
| part_break | sh_m04 | mid | toybox_mimic | 100% | 9.45 | -6.1 | 27.9 | 3 | 0 | 5 | 5 / 0 / 0 |
| part_break | sh_m05 | mid | button_doll+tin_mouse | 100% | 13.28 | 4.85 | 39.35 | 5.9 | 0.05 | 9 | 8.9 / 0.1 / 0 |
| part_break | sh_m06 | mid | windup_duck+patched_rabbit | 100% | 17.02 | 7.15 | 50.75 | 6 | 0 | 11 | 11 / 0 / 0 |
| part_break | sh_l03 | late | plush_bear+button_doll | 100% | 19.75 | 17.88 | 58.67 | 5.9 | 0.1 | 12.1 | 11.8 / 0.3 / 0 |
| part_break | sh_l04 | late | block_caterpillar+windup_duck | 100% | 20.25 | 19.5 | 60.3 | 5.92 | 0.05 | 10.03 | 9.93 / 0.1 / 0 |
| part_break | sh_l05 | late | toybox_mimic+wooden_sentry | 100% | 18.18 | 9.03 | 54.05 | 5.97 | 0.03 | 11.03 | 10.97 / 0.05 / 0 |
| dismantle | sh_e01 | early | patched_rabbit | 100% | 5.25 | -7.3 | 15.3 | 0 | 0.88 | 2.88 | 2 / 0.88 / 0 |
| dismantle | sh_e02 | early | wooden_sentry | 100% | 6.5 | -2.08 | 18.8 | 0 | 1.2 | 3.45 | 2 / 1.45 / 0 |
| dismantle | sh_e03 | early | tin_mouse+tin_mouse | 100% | 7.58 | -3.67 | 22.18 | 0 | 1.1 | 3.1 | 2 / 1.1 / 0 |
| dismantle | sh_m01 | mid | patched_rabbit+tin_mouse | 100% | 10.22 | 0.8 | 30.13 | 0 | 1.75 | 4.8 | 3 / 1.8 / 0 |
| dismantle | sh_m02 | mid | tin_mouse+wooden_sentry | 100% | 10.55 | 1.5 | 31.18 | 0 | 1.95 | 5.3 | 3 / 2.3 / 0 |
| dismantle | sh_l01 | late | tin_mouse+patched_rabbit+tin_mouse | 100% | 16.23 | 20.52 | 48.2 | 0 | 2.77 | 7 | 4 / 3 / 0 |
| dismantle | sh_l02 | late | patched_rabbit+wooden_sentry+tin_mouse | 100% | 18.88 | 34.38 | 55.88 | 0 | 3.33 | 8.97 | 5 / 3.98 / 0 |
| dismantle | sh_e04 | early | button_doll | 100% | 4.9 | -4.53 | 14.4 | 0 | 0.85 | 2.85 | 2 / 0.85 / 0 |
| dismantle | sh_e05 | early | windup_duck | 100% | 5.92 | -4.8 | 17.75 | 0 | 1 | 3.88 | 2 / 1.88 / 0 |
| dismantle | sh_m03 | mid | block_caterpillar | 100% | 6.38 | -5.55 | 18.57 | 0 | 0.85 | 3.7 | 2 / 1.7 / 0 |
| dismantle | sh_m04 | mid | toybox_mimic | 100% | 6.53 | -6.65 | 19.13 | 0 | 0.93 | 2.92 | 2 / 0.93 / 0 |
| dismantle | sh_m05 | mid | button_doll+tin_mouse | 100% | 10.88 | 5.67 | 32.23 | 0 | 1.73 | 4.75 | 3 / 1.75 / 0 |
| dismantle | sh_m06 | mid | windup_duck+patched_rabbit | 100% | 14.63 | 21.52 | 43.73 | 0 | 2.67 | 7.88 | 4 / 3.88 / 0 |
| dismantle | sh_l03 | late | plush_bear+button_doll | 100% | 17.77 | 16.7 | 52.83 | 0 | 2.55 | 9.05 | 5 / 4.05 / 0 |
| dismantle | sh_l04 | late | block_caterpillar+windup_duck | 100% | 17.2 | 36 | 51.17 | 0 | 2.98 | 9 | 4 / 5 / 0 |
| dismantle | sh_l05 | late | toybox_mimic+wooden_sentry | 100% | 14.78 | 15 | 43.67 | 0 | 2.15 | 6.5 | 4 / 2.5 / 0 |

#### Deck: starter+salvage_kit

| Strategy | Encounter | Tier | Enemies | Win | Avg turns | Avg HP lost | Avg energy | Broken | Removed | Materials/win | D / I / P per win |
|---|---|---|---|---|---|---|---|---|---|---|---|
| body_rush | sh_e01 | early | patched_rabbit | 100% | 4.17 | -5.6 | 11.55 | 0 | 0 | 2 | 2 / 0 / 0 |
| body_rush | sh_e02 | early | wooden_sentry | 100% | 5.47 | -1.6 | 15.05 | 0 | 0 | 2 | 2 / 0 / 0 |
| body_rush | sh_e03 | early | tin_mouse+tin_mouse | 100% | 6.67 | -1.07 | 18.18 | 0 | 0 | 2 | 2 / 0 / 0 |
| body_rush | sh_m01 | mid | patched_rabbit+tin_mouse | 100% | 8.2 | 3.67 | 22.55 | 0 | 0 | 3 | 3 / 0 / 0 |
| body_rush | sh_m02 | mid | tin_mouse+wooden_sentry | 100% | 9.03 | 5.08 | 24.7 | 0 | 0 | 3 | 3 / 0 / 0 |
| body_rush | sh_l01 | late | tin_mouse+patched_rabbit+tin_mouse | 100% | 11.88 | 22.4 | 32.45 | 0 | 0 | 4 | 4 / 0 / 0 |
| body_rush | sh_l02 | late | patched_rabbit+wooden_sentry+tin_mouse | 100% | 14.3 | 34.83 | 39.73 | 0 | 0 | 5 | 5 / 0 / 0 |
| body_rush | sh_e04 | early | button_doll | 100% | 4.6 | -5.1 | 12.43 | 0 | 0 | 2 | 2 / 0 / 0 |
| body_rush | sh_e05 | early | windup_duck | 100% | 5.25 | -2.92 | 14.63 | 0 | 0 | 2 | 2 / 0 / 0 |
| body_rush | sh_m03 | mid | block_caterpillar | 100% | 6.45 | -2.7 | 17.93 | 0 | 0 | 2 | 2 / 0 / 0 |
| body_rush | sh_m04 | mid | toybox_mimic | 100% | 6.25 | -3.58 | 17.3 | 0 | 0 | 2 | 2 / 0 / 0 |
| body_rush | sh_m05 | mid | button_doll+tin_mouse | 100% | 8.78 | 5.88 | 23.35 | 0 | 0 | 3 | 3 / 0 / 0 |
| body_rush | sh_m06 | mid | windup_duck+patched_rabbit | 100% | 9.8 | 16.32 | 27.43 | 0 | 0 | 4 | 4 / 0 / 0 |
| body_rush | sh_l03 | late | plush_bear+button_doll | 100% | 15.35 | 17.55 | 42.38 | 0 | 0 | 5 | 5 / 0 / 0 |
| body_rush | sh_l04 | late | block_caterpillar+windup_duck | 100% | 12.55 | 25.15 | 35.08 | 0 | 0 | 4 | 4 / 0 / 0 |
| body_rush | sh_l05 | late | toybox_mimic+wooden_sentry | 100% | 12.53 | 27.2 | 34.65 | 0 | 0 | 4 | 4 / 0 / 0 |
| part_break | sh_e01 | early | patched_rabbit | 100% | 6.13 | -5.97 | 17.5 | 2.95 | 0.05 | 6.05 | 5.92 / 0.13 / 0 |
| part_break | sh_e02 | early | wooden_sentry | 100% | 7.25 | -3.55 | 20.48 | 2.92 | 0.07 | 6 | 5.85 / 0.15 / 0 |
| part_break | sh_e03 | early | tin_mouse+tin_mouse | 100% | 10.57 | -2.38 | 30.52 | 5.6 | 0.3 | 8.03 | 7.6 / 0.25 / 0.17 |
| part_break | sh_m01 | mid | patched_rabbit+tin_mouse | 100% | 11.8 | 3.13 | 33.73 | 5.78 | 0.23 | 10.15 | 9.63 / 0.47 / 0.05 |
| part_break | sh_m02 | mid | tin_mouse+wooden_sentry | 100% | 12.6 | 5.22 | 36.3 | 5.9 | 0.07 | 10.03 | 9.9 / 0.1 / 0.03 |
| part_break | sh_l01 | late | tin_mouse+patched_rabbit+tin_mouse | 100% | 18.48 | 24.02 | 53.48 | 8.38 | 0.35 | 13.78 | 13.22 / 0.33 / 0.23 |
| part_break | sh_l02 | late | patched_rabbit+wooden_sentry+tin_mouse | 100% | 20.75 | 35.15 | 60 | 8.68 | 0.25 | 15.85 | 15.43 / 0.28 / 0.15 |
| part_break | sh_e04 | early | button_doll | 100% | 6.05 | -4.9 | 16.95 | 2.92 | 0.07 | 5.08 | 4.92 / 0.15 / 0 |
| part_break | sh_e05 | early | windup_duck | 100% | 7.05 | -5.28 | 20.2 | 2.77 | 0.23 | 5.1 | 4.78 / 0.25 / 0.07 |
| part_break | sh_m03 | mid | block_caterpillar | 100% | 8.82 | -2.95 | 25.38 | 2.92 | 0.07 | 5.08 | 4.92 / 0.1 / 0.05 |
| part_break | sh_m04 | mid | toybox_mimic | 100% | 8.2 | -5.03 | 23.25 | 2.83 | 0.17 | 5.17 | 4.83 / 0.28 / 0.07 |
| part_break | sh_m05 | mid | button_doll+tin_mouse | 100% | 12.82 | 5.72 | 36.15 | 5.88 | 0.13 | 9.13 | 8.88 / 0.23 / 0.03 |
| part_break | sh_m06 | mid | windup_duck+patched_rabbit | 100% | 14.32 | 8.4 | 41.05 | 5.88 | 0.13 | 10.97 | 10.85 / 0.03 / 0.1 |
| part_break | sh_l03 | late | plush_bear+button_doll | 100% | 17.07 | 23.52 | 48.92 | 5.5 | 0.5 | 12.5 | 11.03 / 1.07 / 0.4 |
| part_break | sh_l04 | late | block_caterpillar+windup_duck | 100% | 17.7 | 24.52 | 51.23 | 5.78 | 0.23 | 10.22 | 9.78 / 0.3 / 0.15 |
| part_break | sh_l05 | late | toybox_mimic+wooden_sentry | 100% | 16.07 | 13.75 | 45.73 | 5.8 | 0.2 | 11.2 | 10.8 / 0.3 / 0.1 |
| dismantle | sh_e01 | early | patched_rabbit | 100% | 5.2 | -6.53 | 15.25 | 0 | 1.7 | 4.33 | 2 / 1.52 / 0.8 |
| dismantle | sh_e02 | early | wooden_sentry | 100% | 8.93 | 1.98 | 26.4 | 0 | 2.27 | 4.88 | 2 / 1.85 / 1.02 |
| dismantle | sh_e03 | early | tin_mouse+tin_mouse | 100% | 8.63 | -2 | 25.38 | 0 | 3.27 | 5.72 | 2 / 1.35 / 2.38 |
| dismantle | sh_m01 | mid | patched_rabbit+tin_mouse | 100% | 10.75 | 1.05 | 31.7 | 0 | 3.7 | 7.88 | 3 / 2.7 / 2.17 |
| dismantle | sh_m02 | mid | tin_mouse+wooden_sentry | 100% | 13.1 | 8.3 | 38.88 | 0 | 3.85 | 7.7 | 3 / 2.52 / 2.17 |
| dismantle | sh_l01 | late | tin_mouse+patched_rabbit+tin_mouse | 100% | 16.75 | 25.77 | 49.17 | 0 | 5.78 | 11.72 | 4 / 4.4 / 3.33 |
| dismantle | sh_l02 | late | patched_rabbit+wooden_sentry+tin_mouse | 98% | 22.62 | 40.59 | 67.03 | 0 | 6.1 | 12.18 | 5 / 3.23 / 3.95 |
| dismantle | sh_e04 | early | button_doll | 100% | 5.42 | -2.52 | 16 | 0 | 1.85 | 4.7 | 2 / 1.98 / 0.72 |
| dismantle | sh_e05 | early | windup_duck | 100% | 6.53 | -4.13 | 19.4 | 0 | 2 | 5 | 2 / 2.02 / 0.97 |
| dismantle | sh_m03 | mid | block_caterpillar | 100% | 7.53 | -1.57 | 22.02 | 0 | 2.42 | 6.85 | 2 / 3.8 / 1.05 |
| dismantle | sh_m04 | mid | toybox_mimic | 100% | 7.42 | -5.8 | 21.77 | 0 | 2.13 | 5.28 | 2 / 1.82 / 1.45 |
| dismantle | sh_m05 | mid | button_doll+tin_mouse | 100% | 11.28 | 8.93 | 33.08 | 0 | 4.05 | 8.45 | 3 / 3.02 / 2.42 |
| dismantle | sh_m06 | mid | windup_duck+patched_rabbit | 100% | 14.25 | 25.4 | 42.27 | 0 | 4.63 | 10.4 | 4 / 3.83 / 2.58 |
| dismantle | sh_l03 | late | plush_bear+button_doll | 100% | 18 | 26.6 | 53.2 | 0 | 5.65 | 15.22 | 5 / 7.47 / 2.75 |
| dismantle | sh_l04 | late | block_caterpillar+windup_duck | 85% | 16.71 | 47.21 | 49.38 | 0 | 5.12 | 12.59 | 4 / 6.03 / 2.56 |
| dismantle | sh_l05 | late | toybox_mimic+wooden_sentry | 90% | 19.44 | 28.89 | 57.67 | 0 | 5.17 | 11.44 | 4 / 4.53 / 2.92 |


Browser test seeds (chosen deterministically by `scripts/find-test-seeds.mjs` from real generator output): `{"EVENT":{"seed":"P02-0","room":"r_5_8","steps":2},"CACHE":{"seed":"P02-2","room":"r_0_8","steps":4},"SAFE":{"seed":"P02-2","room":"r_6_8","steps":4},"TRIPLE":{"seed":"P02-3","room":"r_4_7","steps":1,"encounter":"sh_l02"},"DUAL":{"seed":"P02-5","room":"r_4_7","steps":2,"encounter":"sh_m05"},"WORKSHOP":{"seed":"P02-8","room":"r_6_7","steps":5},"ELITE":{"seed":"P02-75","room":"r_4_0","steps":9},"MAIN":{"seed":"P02-617","room":"r_4_8","steps":1,"encounter":"sh_e04","gateSteps":11}}`


## 5b. Phase 04 runtime evidence

### Stabilization (work package A)

* **Vite dep-scan errors — root cause:** the Node helper scripts (content validation, seed finder, legacy fixture) each started a full Vite dev server only to SSR-load modules. That server's dependency optimizer crawled every HTML file under the project (including `release/*/…Standalone.html` and `dist/`), and the scripts closed the server while the scan was still running, which aborted pending transforms with "Request is outdated". **Fix (not a log filter):** one shared loader `scripts/lib/viteNode.mjs` (`configFile:false`, `optimizeDeps.noDiscovery`, no HMR/watch, closed in `finally`), the dev server's `optimizeDeps.entries` restricted to the two real entry pages and its watcher ignoring build outputs. A unit test runs the scripts and asserts the error text never appears.
* **Card accounting** is printed by `validate:content` (section 2 above) by category: base definitions, collectible Tailor cards, starter, reward-eligible by rarity, status/curse, tokens, upgrade variants, progress toward the 210-card target.

### 16 normal encounter templates (walked into by touch, one enemy turn each)

| Template | Seed · room · steps | Enemies | Intents shown | HP lost after 1 enemy turn |
|---|---|---|---|---|
| sh_e01 | P04-6 · r_6_7 · 2 | patched_rabbit | nibble(attack) | 6 |
| sh_e02 | P04-0 · r_5_8 · 1 | wooden_sentry | rattle(attack+debuff) | 5 |
| sh_e03 | P04-2 · r_8_6 · 4 | tin_mouse + tin_mouse | scurry(attack_multi), scurry(attack_multi) | 12 |
| sh_e04 | P04-5 · r_2_7 · 1 | button_doll | stitch_shut(debuff+status_card) | 0 |
| sh_e05 | P04-1 · r_2_6 · 2 | windup_duck | wind_up(prepare+block) | 0 |
| sh_l01 | P04-18 · r_4_7 · 3 | tin_mouse + patched_rabbit + tin_mouse | scurry(attack_multi), nibble(attack), scurry(attack_multi) | 18 |
| sh_l02 | P04-24 · r_4_5 · 3 | patched_rabbit + wooden_sentry + tin_mouse | nibble(attack), brace(block), scurry(attack_multi) | 12 |
| sh_l03 | P04-42 · r_5_6 · 2 | plush_bear + button_doll | soft_guard(block), stitch_shut(debuff+status_card) | 0 |
| sh_l04 | P04-30 · r_3_7 · 2 | block_caterpillar + windup_duck | segment_roll(attack_multi), wind_up(prepare+block) | 9 |
| sh_l05 | P04-2 · r_6_7 · 1 | toybox_mimic + wooden_sentry | lock_tight(block), brace(block) | 0 |
| sh_m01 | P04-90 · r_5_7 · 1 | patched_rabbit + tin_mouse | nibble(attack), scurry(attack_multi) | 12 |
| sh_m02 | P04-4 · r_4_5 · 5 | tin_mouse + wooden_sentry | scurry(attack_multi), brace(block) | 6 |
| sh_m03 | P04-26 · r_5_7 · 4 | block_caterpillar | headbutt(attack) | 9 |
| sh_m04 | P04-1 · r_4_7 · 3 | toybox_mimic | lock_tight(block) | 0 |
| sh_m05 | P04-48 · r_3_4 · 5 | button_doll + tin_mouse | stitch_shut(debuff+status_card), scurry(attack_multi) | 6 |
| sh_m06 | P04-8 · r_5_7 · 4 | windup_duck + patched_rabbit | wind_up(prepare+block), nibble(attack) | 6 |

### Six events (runtime)

| Event | Seed · room | Option taken | Result (HP loss / heal / materials / card) |
|---|---|---|---|
| ev_faded_music_box | P04E-25 · r_5_7 | strip | 4 / 0 / mechanism_intact×1, metal_intact×1 / — |
| ev_forgotten_pattern | P04E-5 · r_6_8 | study | 0 / 0 / — / tl_doll_command |
| ev_jammed_drawer | P04E-30 · r_0_6 | pry | 6 / 0 / mechanism_intact×1 / — |
| ev_sewing_kit | P04E-28 · r_7_8 | gather | 0 / 0 / cloth_intact×2, mechanism_damaged×1 / — |
| ev_soft_nest | P04E-8 · r_5_8 | rest | 0 / 0 / — / — |
| ev_whispering_chest | P04E-0 · r_3_8 | search | 8 / 0 / mechanism_intact×1, ornament_intact×1, stuffing_intact×2 / — |

### Full-biome runtime replays (seed + command trace)

| Run | Build | Trace | Commands | Result | Wall time |
|---|---|---|---|---|---|
| HTTP + 12 reload checkpoints | web | `RPL-65` (selective_dismantle) | 516 | Storage Halls Complete, HP 39 | 476 s |
| file:// **offline** standalone | standalone | `RPL-2` (body_rush) | 458 | Storage Halls Complete, HP 10 | 410 s |

Traces: `tests/fixtures/traces/` (also in the VisualEvidence ZIP). They were produced by `scripts/make-fullrun-trace.mjs` (bot through the production GameController, then re-executed independently to prove the commands alone reproduce the completion) and replayed in the browser through `__TFW__.qaCommand`, which routes each recorded command through the same input router / combat command / controller path as the UI. No state is written by the harness.

Reload checkpoints in the HTTP replay (flush → reload → Continue → domain state compared byte-for-byte):
- ✅ after_event (command 225)
- ✅ elite_mid (command 297)
- ✅ elite_after_command (command 301)
- ✅ after_safe_room (command 360)
- ✅ boss_mid (command 407)
- ✅ boss_support_defeated (command 420)
- ✅ boss_part_removed (command 435)
- ✅ boss_phase2 (command 474)
- ✅ boss_perfect_order_pending (command 474)
- ✅ boss_interceptor_active (command 482)
- ✅ boss_reward_pending (command 512)
- ✅ after_completion (command 514)

Safe Room rests observed in the replay: 35→51/80, 51→67/80 (expected heal = min(missing, max(1, floor(MaxHP × 0.20)))).

### Performance states (SwiftShader software GL, 844×390 @1×, NOT a device)

| State | Draw calls | Triangles | Avg frame ms | p95 ms | Geometries | Textures |
|---|---|---|---|---|---|---|
| exploration | 94 | 15174 | 87.66 | 100 | 87 | 12 |
| backtracking | 94 | 15174 | 65.97 | 100 | 93 | 12 |
| elite_captain_2_recruits | 24 | 2622 | 88.97 | 100 | 24 | 12 |
| boss_keeper_2_supports | 27 | 3064 | 79.3 | 100 | 26 | 12 |
| arrow_drag_active | 34 | 3086 | 83.47 | 100 | 30 | 12 |
| heavy_fx_enemy_turn | 27 | 3064 | 84.44 | 100 | 30 | 12 |

Reference (earlier QA reports, same harness): Phase 02 exploration / combat draw calls 36 / 51; Phase 03 42 / 78. Phase 04 optimizations: one merged mesh per actor (base + part layers in one draw call, the per-layer quads kept only for debris and hit probes), distance culling of idle room actors, shared pick-plane geometry/material (was leaking one geometry per rebuild). Physical Android FPS/thermal/memory: **NOT RUN**.

## 5c. Phase 05 runtime scenarios (touch, real build)

| Result | Scenario | Checks |
|---|---|---|
| PASS | P05 hidden seed: no seed field / seed text in the normal UI, seed only in the QA profile | 6/6 |
| PASS | P05 Workshop UI by touch: craft, track, equip, upgrade, module craft+install, card upgrade, convert, expand, dismantle (confirm), atomic + reload | 44/44 |
| PASS | P05 Satchel equipment tab + consumable belt used in combat (Plank Shield = +10 Block through the combat pipeline) | 6/6 |
| PASS | P05 salvage onboarding: 3 steps advance on committed events only, skippable, persisted in the profile, reopenable from Help | 8/8 |
| PASS | P05 targeting + smart preview by touch @640x360: body silhouette vs part mask, only valid targets, preview == result, off-target cancels | 9/9 |
| PASS | P05 targeting + smart preview by touch @844x390: body silhouette vs part mask, only valid targets, preview == result, off-target cancels | 9/9 |
| PASS | P05 targeting + smart preview by touch @880x360: body silhouette vs part mask, only valid targets, preview == result, off-target cancels | 9/9 |
| PASS | P05 damage-type feedback: typed FX + only the hit enemy reacts; part-only hit leaves body HP unchanged | 5/5 |
| PASS | P05 hold-to-walk: accelerates/cruises, stops at forks / rooms / fights ahead / gates / bends with a HUD reason; release stops within one tile | 6/6 |
| PASS | P05 reward screen by source: standard / broken / removed groups, tracked + craftable summary; progression strip from real state | 6/6 |
| PASS | P05 save migration in the browser: real Phase 04 (schema 4) mid-boss export -> schema 5, no free equipment/materials/blueprints, resumes | 8/8 |
| PASS | P05 environment identity + asset metadata: Workshop lighting mood on entry, manifest covers every registered asset | 3/3 |
| PASS | P05 standalone file:// offline: hidden seed, explore, Workshop opens + crafts with salvage, zero external requests | 6/6 |
| PASS | P05 video: Workshop craft/upgrade -> combat drag with smart preview -> typed hit (short combined clip) | 1/1 |

Viewports for targeting / smart preview: 640×360, 844×390, 880×360. Every Workshop operation is issued by tapping the real UI; the domain result is read back from the run state and compared with the preview. The Phase 04 schema-4 mid-boss export (`tests/fixtures/save_phase04_boss_export.json`) is imported in the browser and migrated to schema 5 without any free equipment, materials or completed blueprints.

## 5d. Phase 06 runtime scenarios (touch, real build)

| Result | Scenario | Checks |
|---|---|---|
| PASS | P06 character select @640x360: 3 artisans with portrait, story, HP, resource, playstyle, builds, strengths, starter deck + Blueprints; seed hidden; fits the screen | 17/17 |
| PASS | P06 character select @844x390: 3 artisans with portrait, story, HP, resource, playstyle, builds, strengths, starter deck + Blueprints; seed hidden; fits the screen | 22/22 |
| PASS | P06 character select @880x360: 3 artisans with portrait, story, HP, resource, playstyle, builds, strengths, starter deck + Blueprints; seed hidden; fits the screen | 17/17 |
| PASS | P06 Clockmaker by touch @844x390: Wind-Up pips, Mechanism, Program Queue chip; preview == commit; reload keeps the queue; it fires exactly once | 14/14 |
| PASS | P06 Carver by touch @640x360: Sharpness pips, Carve Mark on a PartInstance (pip + preview line), preview == commit, Keen dulls; reload keeps marks | 11/11 |
| PASS | P06 HUD layout clockmaker @640x360: resource + artisan row never cover hand, intents, arrow start or End Turn; nothing off-screen | 6/6 |
| PASS | P06 HUD layout carver @844x390: resource + artisan row never cover hand, intents, arrow start or End Turn; nothing off-screen | 6/6 |
| PASS | P06 HUD layout clockmaker @880x360: resource + artisan row never cover hand, intents, arrow start or End Turn; nothing off-screen | 6/6 |
| PASS | P06 HUD layout carver @880x360: resource + artisan row never cover hand, intents, arrow start or End Turn; nothing off-screen | 6/6 |
| PASS | P06 Workshop as Clockmaker @640x360: only own + common discoveries; All / Mine / Common filters; character tag on details | 9/9 |
| PASS | P06 save migration in the browser: real Phase 04 export -> schema 6, stays Tailor (never converted), no free cards/materials/equipment | 7/7 |
| PASS | P06 standalone file:// offline @880x360: start as Clockmaker, Clockmaker hands, combat HUD, zero external requests | 5/5 |

Viewports: 640×360, 844×390, 880×360. The Clockmaker and Carver scenarios use **no** QA hand, energy or HP fixture: with a 10-card starter deck and 5 draws every starter card is in hand on turn 1 or 2, so the scenario simply waits for it. The program-queue scenario reloads the page mid-combat with an entry queued and then counts the presented `program:executed`/`program:fizzled` events (exactly one). Only the Workshop filter scenario uses the QA-only `qaFillInventory` material grant (UI coverage, as in Phase 05).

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
| avg frame time | 51.8 ms (19.3 fps) |
| p95 frame time | 83.4 ms |
| draw calls (visible) | 39 |
| triangles (visible) | 7788 |
| textures / geometries | 12 / 110 |
| world build | 55 ms |
| procedural asset build | 589 ms |
| render pixel ratio | 0.7 |
| combat (3D staging, enemies on screen): draw calls / triangles / avg frame | 30 / 4512 / 79.91 ms |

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
- `screens_jpg/14_satchel.jpg`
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
- `screens_jpg/p3_01_drag_start.jpg`
- `screens_jpg/p3_02_arrow_part_valid_preview.jpg`
- `screens_jpg/p3_03_arrow_body_valid_preview.jpg`
- `screens_jpg/p3_05_self_card_play_zone.jpg`
- `screens_jpg/p3_06_satchel_readonly_in_combat.jpg`
- `screens_jpg/p3_07_part_broken.jpg`
- `screens_jpg/p3_08_part_removed.jpg`
- `screens_jpg/p3_09_material_reward.jpg`
- `screens_jpg/p3_10_card_reward_after_loot.jpg`
- `screens_jpg/p3_11_same_corridor_after_loot.jpg`
- `screens_jpg/p3_12_inventory.jpg`
- `screens_jpg/p3_12b_inventory_deck_tab.jpg`
- `screens_jpg/p3_13_full_inventory_loot.jpg`
- `screens_jpg/p3_14_pending_claim.jpg`
- `screens_jpg/p3_15_discard_confirm.jpg`
- `screens_jpg/p3_16_pending_claimed.jpg`
- `screens_jpg/p3_17_cache_room.jpg`
- `screens_jpg/p3_18_cache_empty.jpg`
- `screens_jpg/p3_19_cache_full.jpg`
- `screens_jpg/p3_20_hand_640x360_1.jpg`
- `screens_jpg/p3_20_hand_640x360_10.jpg`
- `screens_jpg/p3_20_hand_640x360_4.jpg`
- `screens_jpg/p3_20_hand_640x360_5.jpg`
- `screens_jpg/p3_20_hand_640x360_7.jpg`
- `screens_jpg/p3_20_hand_844x390_1.jpg`
- `screens_jpg/p3_20_hand_844x390_10.jpg`
- `screens_jpg/p3_20_hand_844x390_4.jpg`
- `screens_jpg/p3_20_hand_844x390_5.jpg`
- `screens_jpg/p3_20_hand_844x390_7.jpg`
- `screens_jpg/p3_20_hand_880x360_22by9_1.jpg`
- `screens_jpg/p3_20_hand_880x360_22by9_10.jpg`
- `screens_jpg/p3_20_hand_880x360_22by9_4.jpg`
- `screens_jpg/p3_20_hand_880x360_22by9_5.jpg`
- `screens_jpg/p3_20_hand_880x360_22by9_7.jpg`
- `screens_jpg/p3_20_hand_960x432_1.jpg`
- `screens_jpg/p3_20_hand_960x432_10.jpg`
- `screens_jpg/p3_20_hand_960x432_4.jpg`
- `screens_jpg/p3_20_hand_960x432_5.jpg`
- `screens_jpg/p3_20_hand_960x432_7.jpg`
- `screens_jpg/p3_21_phase02_save_resumed.jpg`
- `screens_jpg/p3_30_file_inventory.jpg`
- `screens_jpg/p4_captain_2_recruits.jpg`
- `screens_jpg/p4_captain_after_command.jpg`
- `screens_jpg/p4_captain_start.jpg`
- `screens_jpg/p4_elite_room_front.jpg`
- `screens_jpg/p4_enc_sh_e01.jpg`
- `screens_jpg/p4_enc_sh_e04.jpg`
- `screens_jpg/p4_enc_sh_e05.jpg`
- `screens_jpg/p4_enc_sh_l03.jpg`
- `screens_jpg/p4_enc_sh_l05.jpg`
- `screens_jpg/p4_enc_sh_m03.jpg`
- `screens_jpg/p4_enc_sh_m04.jpg`
- `screens_jpg/p4_enc_sh_m05.jpg`
- `screens_jpg/p4_event_ev_faded_music_box.jpg`
- `screens_jpg/p4_event_ev_forgotten_pattern.jpg`
- `screens_jpg/p4_event_ev_jammed_drawer.jpg`
- `screens_jpg/p4_event_ev_sewing_kit.jpg`
- `screens_jpg/p4_event_ev_soft_nest.jpg`
- `screens_jpg/p4_event_ev_whispering_chest.jpg`
- `screens_jpg/p4_event_pending_full_satchel.jpg`
- `screens_jpg/p4_keeper_640x360.jpg`
- `screens_jpg/p4_keeper_844x390.jpg`
- `screens_jpg/p4_keeper_880x360_22by9.jpg`
- `screens_jpg/p4_keeper_960x432.jpg`
- `screens_jpg/p4_keeper_part_targeting.jpg`
- `screens_jpg/p4_keeper_phase1_2_supports.jpg`
- `screens_jpg/p4_replay_boss_reward_file.jpg`
- `screens_jpg/p4_replay_boss_reward_http.jpg`
- `screens_jpg/p4_replay_boss_reward_video.jpg`
- `screens_jpg/p4_replay_captain_command_file.jpg`
- `screens_jpg/p4_replay_captain_command_http.jpg`
- `screens_jpg/p4_replay_elite_recruit_file.jpg`
- `screens_jpg/p4_replay_elite_recruit_http.jpg`
- `screens_jpg/p4_replay_keeper_part_removed_http.jpg`
- `screens_jpg/p4_replay_keeper_phase1_file.jpg`
- `screens_jpg/p4_replay_keeper_phase1_http.jpg`
- `screens_jpg/p4_replay_keeper_phase1_video.jpg`
- `screens_jpg/p4_replay_keeper_phase2_file.jpg`
- `screens_jpg/p4_replay_keeper_phase2_http.jpg`
- `screens_jpg/p4_replay_keeper_phase2_video.jpg`
- `screens_jpg/p4_replay_perfect_order_prepare_file.jpg`
- `screens_jpg/p4_replay_perfect_order_prepare_http.jpg`
- `screens_jpg/p4_replay_perfect_order_prepare_video.jpg`
- `screens_jpg/p4_replay_support_absorb_http.jpg`
- `screens_jpg/p4_safe_room_640x360.jpg`
- `screens_jpg/p4_safe_room_844x390.jpg`
- `screens_jpg/p4_safe_room_880x360_22by9.jpg`
- `screens_jpg/p4_safe_room_960x432.jpg`
- `screens_jpg/p4_storage_halls_complete.jpg`
- `screens_jpg/p4_storage_halls_complete_file.jpg`
- `screens_jpg/p4_workshop_640x360.jpg`
- `screens_jpg/p4_workshop_844x390.jpg`
- `screens_jpg/p4_workshop_880x360_22by9.jpg`
- `screens_jpg/p4_workshop_960x432.jpg`
- `screens_jpg/p5_combat_belt_640x360.jpg`
- `screens_jpg/p5_new_expedition_hidden_seed_640x360.jpg`
- `screens_jpg/p5_preview_body_844x390.jpg`
- `screens_jpg/p5_reward_groups_880x360.jpg`
- `screens_jpg/p5_satchel_equipment_640x360.jpg`
- `screens_jpg/p5_tutorial_step1_844x390.jpg`
- `screens_jpg/p5_walk_stop_844x390.jpg`
- `screens_jpg/p5_workshop_640x360.jpg`
- `screens_jpg/p5_workshop_844x390.jpg`
- `screens_jpg/p5_workshop_880x360.jpg`
- `screens_jpg/p5_workshop_craft_640x360.jpg`
- `screens_jpg/p5_workshop_modules_640x360.jpg`
- `screens_jpg/p5_workshop_room_lighting_844x390.jpg`
- `screens_jpg/p6_carver_exploration_844x390.jpg`
- `screens_jpg/p6_carver_mark_preview_640x360.jpg`
- `screens_jpg/p6_carver_marked_part_640x360.jpg`
- `screens_jpg/p6_character_select_640x360.jpg`
- `screens_jpg/p6_character_select_844x390.jpg`
- `screens_jpg/p6_character_select_880x360.jpg`
- `screens_jpg/p6_clockmaker_exploration_880x360.jpg`
- `screens_jpg/p6_clockmaker_program_preview_844x390.jpg`
- `screens_jpg/p6_clockmaker_program_queued_844x390.jpg`
- `screens_jpg/p6_hud_carver_880x360.jpg`
- `screens_jpg/p6_hud_clockmaker_880x360.jpg`
- `screens_jpg/p6_workshop_filter_mine_640x360.jpg`

Screenshots were captured as 2x-DPR PNG by Playwright and stored in the ZIP as high-quality JPEG (ffmpeg q=2) — same frames.
- `phase05_workshop_combat.webm` — recorded browser session (real runtime).
- `phase04_keeper_boss_complete.webm` — regression video from the same run.
- `motion_strip_from_video.png` — 12 evenly spaced frames from that recording.

## 11. Known issues

- Physical Android device testing and GPU performance measurement NOT RUN (no device in this environment).
- Manual human playtest NOT RUN. Balance numbers are 18 matrix + 6 targeted bot runs (plus 3 harness smoke runs) through the production GameController — a small sample, indicative only.
- Audio (including the 9 new artisan cues) was exercised only as API/play counters in headless Chromium; real listening NOT RUN.
- Balance risk — Carver: the 18-run matrix ran on the pre-tuning build (Carver 1/6 completions, 4 of 5 defeats at the Toy Captain). After data-only tuning of two Carver starter cards the same seeds gave 2/5 in targeted runs; still the weakest artisan for the bots.
- Balance risk — Clockmaker: 4/6 completions in the matrix (both defeats at the late encounter sh_l03 after attrition; 75 max HP); 0/1 in the one targeted Program-build run. From full HP the Clockmaker wins sh_l03 4/4 in encounter diagnostics. No further tuning: the targeted-run budget was spent.
- Mechanic counters were not captured for the 18 matrix runs (instrumentation bug found afterwards; outcomes unaffected); the 6 targeted runs carry them.
- Satchel expansion and Pristine-by-conversion were not chosen by the bots in any balance run (expansion 0, conversion→Pristine 0). Both operations are proven by unit tests and the Phase 05 Workshop UI scenario; Pristine was reached through precision dismantle once (Carver).
- Workshop UI scenarios grant materials with the QA-only qaFillInventory fixture (unreachable without ?qa=1); balance bots never use it.
- Final art is not integrated (Phase 12): portraits, hands, icons and card art are procedural placeholders addressed by stable asset ids.
- Saves made from a file:// copy are tied to that file origin; use Export/Import to move between builds. Storage Halls Complete is not the end of the game; the Assembly Floor is recorded but locked.

