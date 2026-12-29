# QA report

Tested 2026-12-29, Node v22.24.0, headless Chromium with software rendering on Linux.

## Result

| Check | Passed | Failed |
|---|---|---|
| Unit tests | 76 | 0 |
| Browser checks | 148 | 0 |
| Content validator | OK | |

**Release gate: passed for the browser build.** The store release is not cleared: no phone, native shell, live advertisement or store was tested, and no person has played it.

## What is real and what is simulated

| Evidence | Kind |
|---|---|
| Episode 1 win | A bot decides, but it plays through genuine mouse events at normal speed |
| Standalone run | Genuine key presses and clicks on the shipping file; it ended in a defeat, as blind play does |
| 20 boss fights | Genuine mouse events on a 2× clock. The save was given gear, five skills and a start at the boss wave. No invulnerability |
| Modes, defeat flow | Genuine clicks on a 3× clock with a prepared save. In the mode tests the final hit was forced |
| Touch | Genuine browser touch events, desktop Chromium |
| Balance | Bots without a screen. See BALANCE_REPORT.md |
| Human play, physical devices | **None** |

## Browser suites

| Suite | Checks | Failed | Seconds | Covers |
|---|---|---|---|---|
| flows.mjs meta | 13 | 0 | 7 | Equip, upgrade, merge, academy, courier, login, shop, case, settings, export/import |
| flows.mjs modes | 11 | 0 | 52 | Endless, Rush Hour, Boss Rush, Nightmare, Daily: start, play, end |
| flows.mjs save | 6 | 0 | 19 | Checkpoint after reload, damaged slot, damaged storage |
| launch.mjs | 3 | 0 | 22 | All 120 episodes start and draw; boot from localhost |
| play.mjs lose | 16 | 0 | 30 | Defeat, revive replies, double reward, retry, pause, background |
| play.mjs win | 5 | 0 | 152 | Episode 1 won with the mouse joystick at normal speed |
| screens.mjs a | 9 | 0 | 21 | 360×640, 360×800: every screen, German, Turkish, French, +30 % text |
| screens.mjs b | 9 | 0 | 33 | 390×844, 412×915: every screen, Turkish, Portuguese, Spanish, +30 % |
| screens.mjs c | 9 | 0 | 23 | 430×932, desktop: every screen, German, Turkish, Italian, English, +30 % |
| standalone.mjs | 13 | 0 | 42 | Shipping file offline from `file://`: language, tutorial, keyboard play to a result, reload |
| touch.mjs | 18 | 0 | 15 | Real touch events: walk in four directions, second finger, both hands |
| viewer.mjs | 6 | 0 | 17 | Every frame of every asset: not empty, not cut, anchor inside |

## Boss fights in the browser

| Boss | Won | Tries |
|---|---|---|
| r01_mini | yes | 1 |
| r01_boss | yes | 1 |
| r02_mini | yes | 1 |
| r02_boss | yes | 1 |
| r03_mini | yes | 1 |
| r03_boss | yes | 1 |
| r04_mini | yes | 1 |
| r04_boss | yes | 1 |
| r05_mini | yes | 1 |
| r05_boss | yes | 1 |
| r06_mini | yes | 1 |
| r06_boss | yes | 1 |
| r07_mini | yes | 1 |
| r07_boss | yes | 1 |
| r08_mini | yes | 1 |
| r08_boss | yes | 1 |
| r09_mini | yes | 1 |
| r09_boss | yes | 1 |
| r10_mini | yes | 1 |
| r10_boss | yes | 1 |

## Unit tests and validator

The unit tests cover movement and fire rate, targeting, collision, damage and status caps, spawn distance, telegraph order, every boss action, skill offers, all evolutions and masteries, the 48 weapon and courier pairs, contracts, economy transactions, date rules, saves and the advertisement and purchase adapter.

The validator compares every content count with the approved number, resolves all references, checks 1,110 arenas for reachability, and checks that all seven languages have the same keys.

## Commands

```sh
npm test                      # reports/unit.txt
node tools/validate.mjs       # reports/validate.txt, reports/content-manifest.json
npm run test:browser          # reports/browser-summary.json, reports/browser/*.json
node tools/package.mjs        # builds, zips, rebuilds from the zip, compares
```

## Pictures

In `docs/screenshots/`: `01`–`07` first session, `20`–`21` revive and resume, `boss_*` all 20 bosses, `mode_*` results, `ui_*` screens by size and language, `sheet_*` contact sheets, `perf_*` load scenes. Looked at by eye: the contact sheets of couriers, normal enemies, bosses, maps and skills, the first-session pictures, and samples of fights and screens. The rest was checked only by the automated audit.

## Known issues

| Level | Issue |
|---|---|
| P0 | None open |
| P1 | None open in the browser build |
| P2 | Balance is off target in places: episode 6 is easy for the intermediate bot, episode 60 very hard for the novice bot |
| P2 | Hot sauce and drone win less often than the other weapons at episode 60 |
| P2 | No refund message in the native bridge contract |
| P2 | No vibration on iOS until a native call exists |
| P2 | Translations were written without review by native speakers |

Defects found and fixed are listed in CHANGELOG.md. The most serious one, touch input being swallowed during combat, was found only by playing through the real input path.
