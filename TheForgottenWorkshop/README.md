# The Forgotten Workshop — Complete Mobile HTML5 Edition

Ayg Forge · first-person dungeon crawler × roguelite deckbuilder × salvage/crafting RPG.
Three.js/WebGL, JavaScript ES modules, Vite. Android-first, landscape, touch-first, offline.

**Current build: Phase 01 — 3D Dungeon Foundation** (see `docs/PHASE_STATUS.json`).
Card combat, salvage, crafting, meta and the other biomes are later phases and are shown as
explicitly locked in-game; nothing in this build fakes those systems.

## Play on a phone

* **Offline single file:** copy `TheForgottenWorkshop_Phase01_Standalone.html` to the phone and
  open it in Chrome (Files app → open with Chrome). No internet, no install.
* **Any static host:** the same file works over HTTP (e.g. GitHub Pages). An HTTP origin gives
  browsers the most reliable save storage.
* Turn the phone sideways. Left D-pad: ↑ forward one tile, ↓ step back, ↶/↷ turn 90°.
  Hold ↑ to keep walking. Right: **Interact** (glows when something is here) and **Satchel**.
  Tap the minimap for the full map, ‖ for pause/settings/export. Tap a visible doorway to walk/turn toward it.

## Commands

| Command | What it does |
|---|---|
| `npm ci` (or `npm install`) | install pinned dependencies (`.npmrc` sets `legacy-peer-deps` for an npm 10 peer-resolution bug) |
| `npm run dev` | Vite dev server (`--host`, test from a phone on the same Wi-Fi) |
| `npm run build` | multi-file web build → `dist/web/` (HTTP/Android packaging later) |
| `npm run standalone` | single-file offline build → `dist/TheForgottenWorkshop_Standalone.html` (inline CSS + classic IIFE script, no module imports/fetch/CDN) |
| `npm run test` | Vitest unit + integration suites (generator 120 seeds, binding 100 seeds, traversal, save, router, content, audio) |
| `npm run test:browser` | Playwright/Chromium runtime suite over `dist/web` (HTTP) and the standalone (file:// offline + HTTP); writes `tests/browser/output/` |
| `npm run validate:content` | content audit (IDs, references, art IDs, TR/EN keys, counts) |
| `npm run package:phase` | assembles `release/phase01/` (standalone, source ZIP, reports, visual evidence ZIP) |
| `npm run release` | all of the above in order |

Query flags: `?debug=1` debug panel (seed/graph/FPS/draw calls/save tests — debug profile only),
`?qa=1` exposes test hooks on `window.__TFW__`.

## Layout

```
src/core        app/scene flow, commands (validate→compute→commit→events), RNG, events, RunState, InputRouter, content registry
src/engine      quality profiles, frame monitor
src/dungeon     seeded grid generator, binding (room/decor from seed+coord), traversal + fog authority
src/rendering   RenderBridge (camera, tweens, lights, picking, loop), WorldBuilder (modular tiles, doors, decor, chunk merge), AssetRegistry
src/audio       AudioManager (buses, unlock, crossfade, spatial), procedural replaceable bank
src/ui          HUD, hands overlay, minimap, screens/modals, styles
src/save        SaveManager (A/B, revision, checksum, read-back, migration, export/import), backends, profile
src/platform    BrowserPlatform (fullscreen/orientation, lifecycle, storage persist, files) — Android adapter in Phase 13
src/localization TR/EN catalog
src/debug       debug panel
assets/generators  procedural art generators (surfaces, prop/badge atlas, hands) — the source of every image
data/           JSON content (biome, quota, rooms, decor, character, localisation)
tests/          unit, integration, fixtures, browser output
scripts/        standalone packer, browser tests, content validation, phase packaging
docs/           GDD, development prompt, architecture, phase status, QA
```

Three.js `0.186.1` is pinned and bundled locally (MIT licence notice is embedded in the standalone header).
