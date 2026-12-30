# Reactor 13 QA report

Version 1.0.0-rc.1. Every result below comes from a run on the machine described here. All testing was automated. **No person has playtested the game yet.**

**Machine:** Linux cloud container, 4 cores (Intel Xeon), 15 GB RAM, no GPU. Node 22.24. Chromium 159.0.8154.112 headless. Electron 45.8.3.

## Results
| Check | Command | Result |
|---|---|---|
| Data registries | `npm run validate` | valid, all counts match the GDD |
| Rules, saves, text, desktop files, archive | `npm test` | 79 passed, 0 failed |
| Interface, on the finished single file, `file://`, network off | `npm run test:ui` | 16 passed, 0 failed |
| Desktop version on Linux, from source and packaged | `npm run test:electron` | 7 checks passed in both |
| Browser build | `npm run build` | built |
| Source archive | unpacked, `npm ci`, tests, build | 79 passed, standalone and viewer byte-identical |
| Asset viewer, offline | every section opened | no errors |
| Bot career through the real command system | `node scripts/make-save.mjs out.json end` | 18 of 18 contracts won |
| Balance | see the balance report | 10,800 runs |

The interface tests also fail on any console error, console warning or network request. There were none. Details are in `docs/ui-smoke-results.json`.

## Interface tests
| ID | Covers |
|---|---|
| U01 | New career, tutorial, purchases, pause, first win, next contract |
| U02 | Reload in SELECT keeps the same three routes |
| U03 | The result equals the clicked card |
| U04 | 40 fast clicks and a held key never skip or repeat a step |
| U05 | Tier, Vent, Overdrive, Hold, Trim, Workshop, Patch from their buttons |
| U06 | All menu screens in Turkish, no English left |
| U07 | Settings, reduced motion, instant speed and key binding survive a reload |
| U08 | Keyboard only, focus stays inside dialogs |
| U09 | Damaged, foreign and newer saves, export and import |
| U10 | New career, restart and leave ask first |
| U11 | Loss screen and all three endings |
| U12 | 100 dispatches in the stress test |
| U13 | 25 new runs from the menu |
| U14 | 7 window sizes x 2 languages x 3 interface sizes, no cut text or lost control on the reactor screen |
| U15 | Resizing during a choice |
| U16 | Processor slowed 6 times |

Window sizes: 1024x768, 1280x720, 1366x768, 1600x900, 1920x1080, 2560x1080, 2560x1440. Screenshots of the reactor, workshop, map, menu and result were also reviewed by eye.

Text contrast, calculated against the darkest and lightest panel colours: body text 12.1 to 16.7, secondary text 6.0 to 8.2, the lowest accent (critical red) 4.7 to 6.5. All meet WCAG AA (4.5).

## Performance
Chromium drew in software, so this says little about a gaming PC. It shows no slow path at 1920x1080.

| Measure | Result |
|---|---|
| Frame time idle, 2.5 s | median 16.7 ms, worst 16.8 ms |
| Frame time during three full pulses | median 16.7 ms, 95% under 16.8 ms, worst 33.4 ms |
| Script memory after play | about 7 MB |
| Script memory after 25 new runs | no growth |
| Standalone file | 539 KB |

Animation frames run at 60 per second in this browser, so faster rates were not measured.

## Defects found and fixed during QA
Listed in the changelog. The most serious one: restarting from the result screen raised an error and left the old screen up. U10 and U11 now cover it.

One test failure was the test's fault. Chromium lost browser storage on `file://` when the test script wrote to it before the page loaded. Ordinary play and reload kept the save in 32 of 32 trials.

## Known limits and risks
1. **No human playtest.** Tutorial timing, difficulty and fun are unproven.
2. **The Windows package was never started on Windows** and is unsigned. The same application code passed on Linux.
3. **Balance:** two of the three bots win practically every contract, above the GDD target bands.
4. **Sound was not reviewed by ear.** There is no music.
5. **Not tested:** controllers, Steam Deck, macOS, Firefox, Safari, screen readers, real graphics cards, displays above 60 Hz.
6. **Browser saves** belong to one browser and are lost when its site data is cleared. Export a copy before moving the file. The desktop version uses a normal file.
7. **Steam:** no SDK, achievements, cloud or store features.
8. **Turkish text** needs a native editor's final read.
