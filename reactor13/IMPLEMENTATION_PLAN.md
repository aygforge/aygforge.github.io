# REACTOR 13 - Implementation plan and traceability

`done`: built and covered by a check that was run. `partial`: built, with the missing part named. `deferred`: needs something outside the project.

## Milestones
| # | Milestone | Exit check | Status |
|---|---|---|---|
| M0 | Rules, data, generator, solver, commands | validator and unit tests | done |
| M1 | District 1 playable in the browser | U01, screenshots | done |
| M2 | 18 contracts, blueprints, mastery, story, saves | unit tests, bot career | done |
| M3 | Art, effects, sound, accessibility, EN and TR | asset viewer, U06, U07, U14 | done, sound not reviewed by ear |
| M4 | Simulator, tuning, QA | balance and QA reports | done, no human playtest |
| M5 | Standalone, source, desktop, documents | archive unpacked and rebuilt | done, Windows build not started on Windows |

## Traceability
Test IDs: R generator, S solver, C commands, P progression, V saves, L text, T tutorial, D desktop files, Z archive (`npm test`); U interface (`npm run test:ui`).

| GDD section | Where | Checks | Status |
|---|---|---|---|
| 2.1 Premise, 2.2 districts | `data/contracts.js`, `i18n/narrative.js`, `render/districtMap.js` | L01, P07, U06 | done |
| 2.3 Three chosen endings | `core/commands.js`, `ui/screens/overlays.js`, `render/backdrops.js` | P07, U11 | done |
| 3.1 Pulse loop | `core/commands.js`, `core/solver.js` | C01, S18, U01, U03 | done |
| 3.2 Controls | `ui/input.js`, `core/commands.js` | C04-C09, U04, U05, U08 | done |
| 4.1 Rings and gates | `data/glyphs.js`, `core/solver.js`, `render/ringGeometry.js` | C04, S17 | done |
| 4.2 Seven glyphs | `data/glyphs.js`, `render/sprites.js` | P01, S05 | done |
| 4.3 Dispatch math | `core/solver.js` | S01, S02, S06-S11 | done |
| 4.4 Modifier order | `core/solver.js` | S10, S11, S14 | done |
| 4.5 14 resonances | `data/resonances.js` | S03, S04, S05, T03 | done |
| 4.6 Hold, Trim, Overdrive, Vent, Patch, Workshop | `core/commands.js`, `core/economy.js` | C04-C09, C15, S19, U05 | done |
| 5.1 Resources | `core/state.js`, `core/solver.js` | S05, S11, C18 | done |
| 5.2 Contract economy | `core/economy.js`, `data/tiers.js` | C11-C14, balance report | done, tier prices changed |
| 5.3 18 contracts | `data/contracts.js` | P02, P03, P04, P13 | done, targets changed |
| 5.4 Rewards and medals | `core/progression.js` | P05, P06, P11 | done |
| 6.1 24 modules | `data/modules.js` | C12, C13, S14 | done |
| 6.2 32 blueprints | `data/blueprints.js` | P07, P09, P10, S15 | done |
| 7.1 10 incidents | `data/incidents.js`, `core/incidents.js` | S08, S09, S12, S13, C05, C16 | done |
| 7.2 Schedules | `data/contracts.js` | P01, S13, C16 | done |
| 7.3 8 mastery modifiers | `data/modifiers.js`, `core/contractView.js` | P11, S16, U12 | done |
| 8.1 Layout, 80-140% size | `styles/main.css`, `ui/screens/reactor.js` | U14, U15 | done |
| 8.2 Screen flow | `ui/app.js`, `ui/screens/` | U01, U06, U10 | done, one profile plus export and import |
| 8.3 Art bible | `render/`, `viewer.js` | asset viewer run, screenshots reviewed | done |
| 8.4 Sound | `platform/audio.js` | start after input and volume settings only (U07) | partial: nobody has listened to the mix. No music |
| 9.1 Architecture | whole `src/` | P14, D02, `test:electron` | done |
| 9.2 Saves | `core/saveSchema.js`, `platform/`, `electron/saveFiles.cjs` | V01-V07, D01-D04, U02, U09 | done |
| 9.3 Performance | `render/` | QA report measurements, U13, U16 | partial: measured on one machine without a GPU, not on a player PC |
| 9.4 Localization | `i18n/` | L01-L06, U06, U14 | done |
| 9.5 24 achievements | `data/achievements.js`, `core/progression.js` | P07, P08 | done, local only |
| 9.5 Steamworks | `platform/steamAdapter.js` | none | deferred: needs an App ID and the SDK |
| 10 Tutorial | `ui/tutorial.js` | T01, T02, U01 | partial: timing goals need human testers |
| 12.1 Tests | `tests/`, `scripts/ui-smoke.mjs` | all | done, except playtests with people |
| 12.2 Simulator | `scripts/simulate.mjs`, `scripts/policies.mjs` | balance report | done. GREEDY and COMBO are above the target bands |
| 12.3 Offline single file | `scripts/build-standalone.mjs` | every U test runs from `file://` with the network off | done |
| 12.3 Windows build | `scripts/package-desktop.mjs` | same code tested on Linux only | partial: unsigned, never started on Windows |
| Stress test (optional) | `core/commands.js` | P12, U12 | done |
| Controller, Steam Deck (optional) | none | none | not included |
