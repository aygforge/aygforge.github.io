# TEST REPORT — Phase 10 Complete Endgame

Environment: Linux container, Node 22, Vite 5, Playwright Chromium (headless). **No physical Android device.**
FPS / memory **not measured**. Runtime checks use a steering bot (flow field + held fire, debug invulnerability), not a
human player: they prove the content and the code paths work, not difficulty / balance.

## Commands actually run
| Command | Result |
|---|---|
| `npm run build` | OK |
| `npm test` | **67/67 pass** (+9 new `tests/unit/modes.test.mjs`) |
| `npm run test:modes` (`tests/smoke/modes_runtime.mjs dist`, new) | **24/24 pass**, no console errors |
| `npm run test:mastery` / `campaign3` / `campaign2` / `campaign` | **10/10 · 60/60 · 58/58 · 57/57** |
| `npm run test:coffee` / `test:skills` / `test:save` / `test:smoke` | **44/44 · 28/28 · 17/17 · 49/49** |
| Clean room: unzip source ZIP → `npm ci` → build → `npm test` → `check:episodes` | build OK, 67/67, deterministic |

## Acceptance (Master Prompt Faz 10 — "6 mods, 30 trials, 20 modifiers, 120 Nightmare, independent records, chain resume, 720/480 totals")
| Criterion | Evidence |
|---|---|
| 6 modes | Unit: 6 modes, all implemented; unlocks E1 (Time Attack, Daily), E3 (Endless, Boss Rush Mini), E5 (Advanced), E10 (Nightmare, Grand). Runtime: fresh save shows 5 locked chips with reason; every mode panel renders and starts a real run from RunPrep |
| 30 trials | Unit: 30 unique trials, 3 per district, non-boss, thresholds P < G < S ≤ B < timer; 120 grade rewards. Runtime: TA_COF_1 started twice → identical seed + enemy layout, garage 0, one fixed skill, no picks; bot clear 44.5 s = Platinum → best + grade recorded, 4 grade rewards; failed run: no record, 0 coins |
| 20 modifiers | Unit: 20 unique, each changes the modifier block; conflict matrix. Runtime: each one applied to COF C10 changes measured values (table below); settlement modifiers pay more than the same run without them |
| 120 Nightmare | Unit: own namespace, ×2 reward, linear unlock + boss gate (C13 only after the Nightmare COF boss), campaign untouched, save round trip. Runtime: NM C1 from RunPrep → enemy HP ×1.6 / speed ×1.15 / non-canonical variants / garage active; bot clear → `nm` completed + unlock, campaign unchanged, ×2 coins; NM boss = combo pools, HP 1400 → 2240 |
| Independent records | Unit: a campaign settle never changes `modes` / `nm`; mode settles never change campaign completed / stars / unlocks / boss clears; damaged chains dropped. Runtime: records persist after reload |
| Chain resume | Unit + runtime: Endless delivery 1 → boundary save, support choice required (3 options, one only) → **page reload** → delivery 2 with the same skills / run level / HP. Deliveries 2–5 cleared, 5th = boss delivery at HP ×1.3; death ends the chain and records 5 deliveries / 1 boss / score / build. Boss Rush Mini: start below the arena, 3 bosses in a row with choices, tier reward once, death ends the chain, Advanced locked at E3 |
| 720 / 480 totals | Unit + runtime: `Modes.totals()` = 720 stars / 480 mastery (campaign 360/240 + Nightmare 360/240) |
| Daily | Unit + runtime: same chapter / seed / modifiers for the date, fixed on first entry (also across reload), special reward once (second clear 0), clock set back → last seen day kept, no reopening; 20 dates → 20 different seeds |

Modifier effects measured in the real engine (COF C10, same seed, base → with modifier):
```
doubleTrouble  enemies 24→33, enemy HP 1150→1586, reward ×1.25     expressDay     timer 140→119, reward ×1.2
glassCourier   max HP 100→60, damage 12→15.6                       elementalChaos +toxic_payment, steam hit 10→12
luckyDelivery  crit 0.05→0.15, reward ×1.1                         slipperyRoads  control loss ×1.6
rapidPayment   fast-goal bonus +30 % (paid more)                   perfectOrder   package 100→60, reward ×1.3
heavyTraffic   cart speed 52→83, enemy HP ×1.1                     shieldedElites elite HP 280→420
steamAlert     steam idle 1.6→0.96 s, steam hit 10→12              tightCorners   range 172→138
fragileCargo   package hit 15→23                                   highVoltage    fire interval 0.6→0.51, enemy hit 10→12
frostRoute     courier 85→76.5, enemy speed ×0.85                  longHaul       timer 140→175, enemy HP ×1.15
swiftEnemies   enemy speed ×1.25                                   slowSteady     courier 85→72, damage ×1.2
bonusBounty    kill bonus ×2 (paid more)                           cleanRoute     no-damage goal +50 % (paid more)
```

## Changes made because of test results
- Boss Rush start teleported the courier past the checkpoint / heal station → it healed and got checkpoint XP; now the
  route's heals and checkpoint are spent at an arena start, so the support choice is the only heal ("limited heal").
- Boss Rush chain ids could repeat (same run counter) and block step coins → id now includes the monotonic run sequence.
- Mode icons rendered unsized on the new panels → Phase 10 CSS; disabled "next delivery" button uses the theme button.

## Not verified / limits
- Balance of modifiers, Endless curve beyond delivery 5 and Grand Boss Rush with a real player (bot uses invulnerability).
- Daily cohort is one global cohort; no server time (device clock, monotonic guard only).
- No physical device, FPS or memory measurement.

## Screenshots
`docs/screenshots/phase10/` (21, 390×844 @2×): locked modes, the 5 mode panels, Nightmare intro / result, Time Attack
intro / result with grades, Daily prep / intro / result, Endless intro / support choice / chain resume / chain over,
Boss Rush prep / intro / choice / tier cleared.
