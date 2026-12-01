# Architecture (Phase 01 baseline)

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
