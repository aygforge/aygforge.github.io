# Implementation plan and traceability

Source of truth: `docs/TinyFieldBigFarm_GDD_v1.0.md`. The GDD numbers its sections but gives no system IDs, so the `SYS-` IDs below are ours.

## Phases

| Phase | Result |
|---|---|
| 1. Playable slice (wheat, sweep, growth, coins, first upgrades, save) | Done |
| 2. Six fields, all ranks, helpers, market, finale, achievements, Electron | Done |
| 3. Art, feel, sound, EN/TR, accessibility, asset viewer | Done |
| 4. Simulator, balance report, automated QA | Done, without human testers |
| 5. Delivery | Done, except a tested Windows build (see "Open") |

The rule core for all six fields was written in one go; the first field was the first thing rendered, played and corrected.

## Traceability

Tests: **U** = `npm test` (file in `tests/unit`), **B** = `npm run test:browser`, **S** = soak, **D** = desktop test, **V** = looked at in real renders.

| ID | GDD | Requirement | Source | Verified by | Status |
|---|---|---|---|---|---|
| SYS-LOOP | 2.1, 2.2 | Sweep → coins → upgrade on one screen; one-line hint, then gone | `ui/app.js`, `ui/tutorial.js` | B first minute, V | Done |
| SYS-INPUT | 2.3 | Hold and drag, click, keyboard; release on up, cancel, blur, Escape, hidden tab, dialog | `ui/input.js`, `core/sweep.js` | B held mouse, keyboard, touch; U input | Done |
| SYS-HARVEST | 2.4 | Ripe only, one reward per tile, atomic | `core/harvest.js`, `core/actions.js` | U harvest | Done |
| SYS-SWEEP | 2.4 | 20 Hz grid traversal, 12 unique centres per tick | `core/sweep.js` | U input, harvest | Done |
| SYS-FOOTPRINT | 2.4, 4.1 | Highlight equals real harvest, clipped to the field | `core/harvest.js`, `render/field.js` | U harvest; B first minute, expansion | Done |
| SYS-GROWTH | 2.5 | Automatic regrowth, four looks, no decay, nothing while away | `core/growth.js`, `core/clock.js` | U harvest, input; B pause | Done |
| SYS-PLOTS | 3.1 | P0–P5, 169 tiles, bought in order, open fully ripe | `data/plots.js`, `core/economy.js` | U data, economy; B expansion | Done |
| SYS-WORLD | 3.2 | 3×2 layout, no overlap, camera fits open fields and the next | `render/camera.js`, `render/scenery.js` | U data; B every tile hit; V | Done |
| SYS-HOUSE | 3.1 | Farmhouse in six stages | `render/buildings.js` | B asset viewer, V | Done |
| SYS-COINS | 4 | Integer wallet and lifetime total, limit 10^12 | `core/economy.js`, `core/validation.js` | U economy, save | Done |
| SYS-TOOL | 4.1 | Ranks 0–6: 1, 3, 5, 9, 13, 21, 25 tiles | `data/toolPatterns.js`, `data/upgrades.js` | U data, harvest; B largest tool | Done |
| SYS-SOIL | 4.2 | Ranks 0–9, ×0.90 each, never under 1.8 s, progress kept | `core/economy.js`, `core/growth.js` | U harvest | Done |
| SYS-HELPER | 4.3 | Ranks 0–8, one crop per 2.2 s, round-robin and fallback, player first | `core/helpers.js`, `render/workerActors.js` | U helpers; B helpers | Done |
| SYS-MARKET | 4.4 | Ranks 0–10, `ceil(base × (100 + 15r) / 100)` | `core/economy.js` | U harvest, helpers | Done |
| SYS-BALANCE | 4.5 | Three bot profiles on the production reducer | `scripts/simulate.mjs` | U simulation; Balance Report | Done |
| SYS-GOAL | 5.1 | Next field and price always visible | `ui/panels.js` | U i18n; V | Done |
| SYS-FINALE | 5.2 | All fields and 8,000,000 lifetime coins; once; keep playing | `core/progression.js`, `ui/settings.js` | U economy; B finale; S | Done |
| SYS-ACH | 5.2 | 12 local achievements, once each | `data/achievements.js`, `core/progression.js` | U data, economy | Done |
| SYS-UI | 6.1 | Three cards at first, five later, disabled reasons, MAX | `ui/panels.js` | U i18n; B buttons, layouts; V | Done |
| SYS-SETTINGS | 6.1 | Language, sound, scale 85–135%, motion, full screen, save tools | `ui/settings.js` | B settings, export and import | Done |
| SYS-A11Y | 6.2 | Real buttons, focus, labels, live region, ripeness by shape | `ui/accessibility.js`, `ui/dom.js` | B keyboard, layouts; V | Done; no screen reader session |
| SYS-UXTEST | 6.3 | Five comprehension questions | – | Scripted only, see QA Report | **Human test open** |
| SYS-ART | 7.1 | 24 crop stages, 7 tools, 6 houses, 6 signs, 8 helpers, icons | `render/*.js`, `ui/assetViewer.js` | U data; B asset viewer; V | Done |
| SYS-FX | 7.2 | Cut, particles, basket flight, one summed +X, limit 180/60 | `render/effects.js` | S, V | Done |
| SYS-AUDIO | 7.3 | Original generated effects, merged bursts, mute | `platform/audio.js` | B sound (events only) | Done; not judged by ear |
| SYS-TICK | 8.1 | 20 Hz, at most 5 ticks per frame, deterministic | `core/clock.js`, `core/actions.js` | U input, save (replay) | Done |
| SYS-SAVE | 8.2 | Versioned, validated, backup, import, export, errors shown | `core/saveSchema.js`, `platform/saveManager.js` | U save; B save cases | Done |
| SYS-DESKTOP | 8.2 | Isolated Electron shell, atomic files, narrow IPC | `electron/` | D | Done on Linux; **Windows open** |
| SYS-STEAM | 8.2 | Placeholder only | `platform/steamAdapter.js` | – | Not integrated, by design |
| SYS-PERF | 8.3 | 60 FPS goal at 1080p, bounded memory | `render/assetCache.js`, `render/effects.js` | S, `tests/browser/frames.mjs` | Measured without a GPU only |
| SYS-OFFLINE | 8.3 | One file from `file://`, no network | `scripts/build-standalone.mjs` | B (zero requests asserted) | Done |
| SYS-I18N | 8.3 | EN and TR complete | `i18n/` | U i18n; B layouts | Done; TR not proofread by a second person |

## Open

1. Run and test the Windows build on Windows; add a real program icon; sign it.
2. A session with first-time players on the five questions of GDD 6.3.
3. Frame rate on a normal gaming PC and a weak laptop.
4. Listen to the sound mix on speakers and headphones.
5. Steamworks, store page, name availability and the store's AI disclosure.
