# Architecture (Phase 01 baseline, extended through Phase 04)

## Single gameplay authority

```
touch / keyboard / world tap
        │  (command id)
        ▼
  InputRouter ── only the top layer receives input: modal(50) > reward(40) > combat(30) > pause(20) > exploration(10) > menu(5)
        │
        ▼
  GameController.dispatch(cmd)        validate → compute → commit (RunState) → events
        │                              illegal input = no mutation, no commit event
        ├─ DungeonGridService           edge legality, sealed gates, fog-of-war
        └─ events: pose:moved / pose:turned / move:blocked / room:entered / interact:* / objective:completed / domain:commit
                 │                                  │
                 ▼                                  ▼
  RenderBridge / HUD / Audio (presentation)    SaveManager.save(profile)  (every domain commit; coalesced, serialized)
```

* `RunState` is plain serializable JSON: seed, packed topology (+hash), pose/facing, fog, player HP,
  RNG stream states, ledgers, stats. Presentation never copies it into a second model.
* Animation, FPS, audio and presentation RNG cannot change outcomes: the domain commits first,
  the camera tween replays it. Reloading mid-tween resumes at the committed tile.
* `Math.random` is not used anywhere in `src/` or `assets/` (enforced by a unit test).

## Determinism

* `deriveSeed(seed, ...labels)` separates streams: `topology`, `binding`, `decorPresentation`, `gameplay`, art and audio presentation.
* Topology: structural graph → room-kind quota binding → validation; deterministic retries (attempt index in the seed); hard failure (`GenerationError`) instead of a silent fallback.
* Room & decor binding depend only on `(seed, biome, x, y)` → exploration order never changes content (tested with shuffled orders over 100 seeds).

## World rendering

* Tile = 4 m, wall height 3.2 m, eye 1.55 m. Camera at true world coordinates; forward/back interpolate position,
  turns interpolate yaw by exactly 90°. Head bob / sway / FOV kick / bump nudge are offsets only and are disabled by reduced motion.
* Every tile builds floor/ceiling/walls (vertex AO), corner posts, crown/base trims, ceiling beams. Boundaries build
  lintel beams (corridor↔corridor) or full door thresholds (side panels, lintel, frame, door leaves/curtain/arch/gate)
  with painted route badges facing the approaching side.
* Geometry is merged per `(3×3 tile chunk, material)` → ~60–100 draw calls for a whole biome with per-chunk frustum culling.
* Light budget: hemisphere + player lantern + a pool of 2–4 point lights re-assigned (with fades) to the nearest wall lanterns.

## Extension points for later phases

| Phase | Hook already in place |
|---|---|
| 02 Combat | `InputRouter` `combat` layer; `RunState.combat/deck/rngStates.gameplay`; room kinds + combat tiers bound per tile; `GameController` command pipeline/event bus |
| 03 Salvage & inventory | `RunState.inventory/pending`; SaveManager exact-once ledger pattern (`ledgers`) |
| 04 Storage Halls | boss gate data (`topology.gates`, `opensInPhase`), decor registry (`targetCount: 25`), centerpieces per room kind |
| 05 Workshop | `workshop` room kind + centerpiece; Satchel modal slot |
| 07–09 Biomes | biome JSON drives generator params/quota/palette/audio; WorldBuilder consumes decor sets by id |
| 10 Meta | `profile.meta`, `profile.ledger.claims`, run-vs-profile save scopes |
| 12 Audio/polish | `AudioManager` buses + replaceable bank IDs; quality profiles |
| 13 Android | `BrowserPlatform` surface (fullscreen, orientation, lifecycle, storage, files) → Capacitor adapter |

## Phase 02 — combat in the same pipeline

```
HUD tap/drag ──► App.combatCommand ──► InputRouter('combat' top) ──► GameController.dispatch(PLAY_CARD|END_TURN|CHOOSE_REWARD|SKIP_REWARD)
                                                                     │ validatePlay (pure)  → reject = no mutation, 'command:rejected'
                                                                     │ CombatService → EffectResolver (single interpreter) → events[]
                                                                     │ victory → ledger + RewardAuthority.offer (exact-once) / defeat → run.status
                                                                     └► 'combat:batch' + 'domain:commit' (save)
'combat:batch' ──► CombatPresenter (timed replay of events; display advanced from payloads; re-synced to RunState at the end)
```

* **Entering combat** is part of the traversal command: arriving on an unresolved combat tile commits the pose AND the new
  `run.combat` in the same command. Presentation: `RenderBridge.animateCombatEntry` walks the camera through the door to
  the staging pose while `ActorStage.beginCombat` walks the idle billboards into a line; the HUD swap and card deal happen
  when the camera arrives.
* **Atomic enemy turn**: `END_TURN` resolves the whole enemy action queue in one commit; the presenter only replays it.
  Killing the app mid-animation reloads the committed state — damage/actions are never re-executed.
* **Exactly-once**: `combat.status` gates victory/defeat; `run.ledgers.combats[room]` and `run.ledgers.rewards[id]` gate
  reward creation/claiming; `run.resolvedRooms` gates re-entering a cleared room.
* **Phase 03 hooks**: damage events carry `dmgType` (cut/impact/mechanical/neutral/thorns); EnemyDef has `parts`/`loot`
  (null until Phase 03); RewardAuthority already models pending records with revisions.

## Phase 03 — salvage, inventory and the gesture layer

```
pointer/touch ──► CombatHud ──► CardGesture (pure state machine) ──hitTest──► part chips > part regions (smallest, then order) > body > play zone
                                    │ validate (same validatePlay as tap path)          ◄── stage.regionRect(uid, PartDef.hitRegion)
                                    │ hover ──► previewPlay(run clone) ── real playCard on a deep copy → diff (no RNG/state touched)
                                    └ commit (exactly once) ──► onPlay(uid, target, part) ──► GameController.dispatch(PLAY_CARD {uid,target,part})
EffectResolver: damage → partHit (weakness/exposed) | dismantlePart (loose/secured) → part:* events → afterPartTransition (modifiers, intent revalidation)
victory ──► RewardAuthority.offerCombatReward: computeBattleLoot(final part states) + card offer → pending {card, materials}
CLAIM_MATERIALS / LEAVE_MATERIALS / CLAIM_PENDING / DISCARD_MATERIAL / CLAIM_CACHE ──► InventoryService (plan → atomic commit) → 'loot:changed' + 'domain:commit'
```

* Gesture state is presentation-only and never saved; resize, orientation change, pause, app hidden and pointercancel
  cancel it. Tap-to-target and drag call the same validator, so both reject the same illegal plays.
* Part visuals: ActorStage builds each enemy from a base layer plus one layer per part (active / broken textures).
  `setPartState` swaps or hides the layer and plays wobble/debris; resume applies the saved states without animation.
* Ledgers: `run.ledgers.rewards['<id>:card']`, `['<id>:materials']`, `['cache_<room>']`, pending loot ids — every
  claim checks the ledger first, so reload/replay never double-pays.

## Phase 04 — generic actor contracts, progression and rooms

```
data/enemies/<biome>.json ── EnemyDef { role, resources, phases, supports, ai: { type: priority, phases: {n: [rule…]}, phaseFallback } }
                                │
CombatService.enemyTurn ──► planIntent(ctx, e, {tick}) ──► first rule whose `when` holds (condition language in actorRules.evalActorCond)
      │                         cooldowns tick only on scheduled planning; justSummoned actors skip their first plan
      ├─ EffectResolver ops: summonSupport (sequence, cap, duplicate skip) · commandAllies (immediate ally actions, depth guard,
      │   revalidated intents, stops if the player dies) · gainResource/spendResource (effective max) · setFlag/clearFlag ·
      │   interceptor (one full body-damage instance) · ifActor
      ├─ afterDamaged ──► checkPhase (exactly once, recorded on the actor) ──► boss:phase event
      └─ checkDeath ──► defeat triggers (ledger, once) · victory dismisses supports (no loot, no reward)
Part modifiers (partRules.MODIFIER_TYPES) change moves, cooldowns, resource max/gain and clear flags — no enemy-ID code anywhere.

GameController: entering a combat/elite/boss room starts its fight · elite victory opens run.gates (overlay on the topology) ·
boss reward with completion → ledgers.biomes[biome] (exact once) → 'biome:completed' → Storage Halls Complete summary
RoomService: rest (safe) · openEvent/chooseEvent (eventBindings: seed-wide draw without replacement; atomic, pending when the
Satchel is full, exact once) · visitWorkshop (revisitable shell)
```

* Progression stage (`controller.progression()`): `defeat_elite` → `face_keeper` → `complete`; the Phase 01 gate objective is a
  discovery only. Save schema 4 (`MIGRATIONS[3]`) adds biomes ledger, room state, gates and extended stats; legacy saves keep
  their topology and never count the old gate objective as a victory.
* Rendering: one merged mesh per actor (base + part layers), idle room actors culled by distance, support slots beside the
  primary, boss arena geometry and a separate portcullis mesh animated by `RenderBridge.openGate`.
* QA: `__TFW__.qaCommand` replays recorded player commands through the same input router / combat command / controller paths;
  `scripts/make-fullrun-trace.mjs` records traces, `scripts/make-stage-save.mjs` exports real saves at chosen fight states.

## Phase 06 — generic characters

```
data/characters/<id>.json ── CharacterDef { baseStats{maxHp, energyPerTurn 3, drawPerTurn 5, handCap 10}, resource{id, start, max,
                              turnStart, overflow cap|jam, reset}, starterDeck(10), starterBlueprints, rewardPools(own + common),
                              buildFamilies, strengths, art ids }
createRun({seed, character}) ──► run.character (fixed for the run) · profile.selectedCharacter (pre-selects the next run)
startCombat ──► c.rules.resource = <id> · c.player[<id>] (one generic value; Thread keeps its legacy event too)
EffectResolver ops ── gainRes / spendRes (+ card resCost) ── overflow 'jam' ──► jamMechanism (Stuck Gear into the deck)
                   ── program ──► c.player.program[] {id, defId, source, target, part, delay, trigger, order, fallback, payload}
                        turn_start / turn_end tick ──► execute once (dead target → card fallback, else fizzle + refund)
                        triggerProgram / advanceProgram / cancelProgram (refund) · entries are saved and run once after reload
                   ── markPart / clearMarks ──► part.statuses.carve_mark (PartInstance scoped, max 3; +2 part dmg, +1 dismantle)
                   ── damage {keen} ──► + Sharpness, then dull 1 (only Keen effects) · damage type 'mechanical'
```

* All rules live in `src/characters/characterRules.js` and the shared resolver; no code branches on a character id.
* Rewards: `rollCardOffer` draws from the run character's pool + common (3 options + Skip). Workshop: Blueprints and modules carry
  an owner; another artisan's designs are never discovered or offered, and a forced command returns `wrong_character`.
* Save schema 6 (`MIGRATIONS[5]`): pre-06 runs stay Tailor runs, combat gains neutral generic fields, nothing is granted.
