# The Forgotten Workshop — Complete Mobile HTML5 Edition

Ayg Forge · first-person dungeon crawler × roguelite deckbuilder × salvage/crafting RPG.
Three.js/WebGL, JavaScript ES modules, Vite. Android-first, landscape, touch-first, offline.

**Current build: Phase 06 — Three Artisans & Complete First Playable Edition (v0.6.0)** (see `docs/PHASE_STATUS.json`).
Phases 01–05 (3D dungeon, card combat, drag-to-target with enemy parts and quality salvage, the complete Storage Halls
with the Toy Captain and the two-phase Grand Toy Keeper, the Workshop crafting economy) + Phase 06: three playable
artisans on one generic character architecture — the **Tailor** (Thread, Stitch Doll), the **Clockmaker** (Wind-Up,
Program Queue, a Main Mechanism that can jam) and the **Carver** (Sharpness on Keen cards, Carve Marks on enemy parts,
Precision Salvage) — 210 unique cards, 60 Blueprints and 30 modules, a character select screen and a per-character HUD.
Storage Halls Complete is not the end of the game: the next biome is recorded but locked, and meta progression is a
later phase. Nothing in this build fakes those systems.

## Play on a phone

* **Offline single file:** copy `TheForgottenWorkshop_Phase06_Standalone.html` (latest phase) to the phone and
  open it in Chrome (Files app → open with Chrome). No internet, no install.
* **Any static host:** the same file works over HTTP (e.g. GitHub Pages). An HTTP origin gives
  browsers the most reliable save storage.
* **New Expedition** opens the character select: pick the Tailor, the Clockmaker or the Carver (fixed for that run).
* Turn the phone sideways. Left D-pad: ↑ forward one tile, ↓ step back, ↶/↷ turn 90°.
  Hold ↑ to keep walking. Right: **Interact** (glows when something is here) and **Satchel**.
  Tap the minimap for the full map, ‖ for pause/settings/export. Tap a visible doorway to walk/turn toward it.
* Walk into a room with the crossed-swords badge to fight. **Drag a card**: a curved arrow follows your finger and
  snaps to the body or to a part (shield, arm, key…); a tooltip previews body damage, part durability, dismantle
  progress, weakness and break/remove. Release to play, release anywhere else to cancel. Self/no-target cards are
  released in the dashed play zone. Tap-to-target still works (tap card → tap enemy or part). **End Turn** when done.
* After a win: take the salvaged materials (or leave them pending), then pick 1 of 3 cards or Skip. The Satchel
  (right button) shows 8 slots, filters, inspection, confirmed discard and pending loot. Chests in Material Cache
  rooms open with **Open**.
* Safe Rooms (bed badge) heal 20 % of max HP once (disabled, and not used up, while you are at full HP). Event rooms
  show an illustrated choice with exact costs/rewards; Workshops craft, upgrade and convert with your own salvage.
* The Keeper's Gate stays sealed until you defeat the **Toy Captain** in the elite room. Beyond it the Grand Toy
  Keeper rings its bell for support toys, collects (Collection 0/6) and, below half HP, prepares *Perfect Order* —
  break the Making Core or the Collection Drawer to blunt it.

## Commands

| Command | What it does |
|---|---|
| `npm ci` (or `npm install`) | install pinned dependencies (`.npmrc` sets `legacy-peer-deps` for an npm 10 peer-resolution bug) |
| `npm run dev` | Vite dev server (`--host`, test from a phone on the same Wi-Fi) |
| `npm run build` | multi-file web build → `dist/web/` (HTTP/Android packaging later) |
| `npm run standalone` | single-file offline build → `dist/TheForgottenWorkshop_Standalone.html` (inline CSS + classic IIFE script, no module imports/fetch/CDN) |
| `npm run test` | Vitest unit + integration suites (generator 120 seeds, binding 100 seeds, traversal, combat rules/edge cases + balance bot, save/migration, router, content, audio) |
| `npm run test:browser` | Playwright/Chromium runtime suite over `dist/web` (HTTP) and the standalone (file:// offline + HTTP); writes `tests/browser/output/` |
| `npm run validate:content` | content audit (IDs, references, art IDs, TR/EN keys, counts, card accounting by category) |
| `npm run balance:fullrun` | full Storage Halls runs through the production GameController: 5 bot strategies × 100 seeds → `tests/output/fullrun_balance.json` |
| `node scripts/make-fullrun-trace.mjs` | record a completing full-biome command trace (seed + commands) for the browser replays (`TFW_STRATEGY`, `TFW_REQUIRE`, `TFW_TRACE_OUT`) |
| `npm run package:phase` | assembles `release/phaseNN/` for the phase in `data/content_manifest.json` (standalone, source ZIP, reports, visual evidence ZIP) |
| `npm run release` | all of the above in order |

Query flags: `?debug=1` debug panel (seed/graph/FPS/draw calls/save tests — debug profile only),
`?qa=1` exposes test hooks on `window.__TFW__`.

## Layout

```
src/core        app/scene flow, commands (validate→compute→commit→events), RNG, events, RunState, InputRouter, content registry/validator
src/cards       CardDef registry, CardInstance helpers, card text derived from effect data
src/combat      CombatService (turns, piles, AI/intents), actorRules (roles, supports, cooldowns, phases, resources, conditions), EffectResolver, status rules, RewardAuthority (battle salvage, pending loot, caches), damage preview
src/rooms       RoomService (Safe Room rest, deterministic event binding + atomic choices, Workshop visits)
src/salvage     PartRules (part instances, weakness/exposed math, state modifiers)
src/inventory   InventoryService (atomic bundles, stacks, discard, inspection)
src/enemies     enemy + encounter registry, deterministic encounter binding
src/engine      quality profiles, frame monitor
src/dungeon     seeded grid generator, binding (room/decor from seed+coord), traversal + fog authority
src/rendering   RenderBridge (camera, tweens, combat staging, lights, picking, loop), WorldBuilder, ActorStage (billboard enemies/helper), AssetRegistry
src/audio       AudioManager (buses, unlock, crossfade, spatial), procedural replaceable bank
src/ui          exploration HUD, combat HUD (CardGesture + targeting arrow), card views, CombatPresenter timeline, Satchel/loot/cache views, hands overlay, minimap, screens/modals, styles
src/save        SaveManager (A/B, revision, checksum, read-back, migration, export/import), backends, profile
src/platform    BrowserPlatform (fullscreen/orientation, lifecycle, storage persist, files) — Android adapter in Phase 13
src/localization TR/EN catalog
src/debug       debug panel
assets/generators  procedural art generators (surfaces, prop/badge atlas, hands, enemies/helper, card illustrations) — the source of every image
data/           JSON content (biome, quota, rooms, decor, character, cards, enemies/encounters, statuses, localisation)
tests/          unit, integration, fixtures, browser output
scripts/        standalone packer, browser tests, content validation, phase packaging
docs/           GDD, development prompt, architecture, phase status, QA
```

Three.js `0.186.1` is pinned and bundled locally (MIT licence notice is embedded in the standalone header).
