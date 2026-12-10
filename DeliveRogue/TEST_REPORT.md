# TEST REPORT — Phase 13 batch 1: enemy art (COF / BRG / SUS / DON / DES)

Environment: Linux container, Node 22, Vite 5, Playwright Chromium (headless), Pillow 13. **No physical Android device**;
FPS / memory not measured.

## Commands actually run
| Command | Result |
|---|---|
| `python3 tools/pack_enemy_art.py <5 delivered folders>` | 540 frames → 45 atlases, 4.6 MB; 2 size warnings (below) |
| `npm run build` / `npm test` | OK / **85/85** |
| `npm run test:art` (new) | **12/12**, no console errors, 14 screenshots |
| `test:econ` / `meta` / `modes` / `mastery` / `campaign3` / `campaign2` / `campaign` | **26 · 18 · 24 · 10 · 60 · 58 · 57** all pass |
| `test:coffee` / `skills` / `save` / `smoke` | **44 · 28 · 17 · 49** all pass |

## Checks
- All 45 atlases load and give Walk / Attack / Dead × 4 frames; real runs in all 5 districts draw the delivered art for
  their enemies; Walk, Attack and Dead frames are used; RunPrep and Courier Book portraits use the real art.
- Bosses and PIZ…TAC enemies stay procedural; gameplay (hitboxes, AI, timings, saves) unchanged — all earlier suites pass.

## Delivery notes (input files)
- `SUS_E_EelAssassin` arrived at 128 px (Elite should be 256) — upscaled; `SUS_N_SushiRollGolem` at 256 px (Normal
  should be 128) — downscaled. Both work; a 256 px re-export of EelAssassin would look sharper.
- Each frame is fitted to 128 / 256 on its own, so the body size can change between frames when an effect (splash,
  swing, puddle) widens the frame. Packed bottom-centred as delivered; same canvas / same character scale for all 12
  frames would remove the jumps.

---

# (previous) TEST REPORT — Phase 12 Economy & Platform

Environment: Linux container, Node 22, Vite 5, Playwright Chromium (headless). **No physical Android device, no real
ad / billing SDK.** Ads and IAP are tested through the debug-only stub provider (never active in a normal build).
FPS / memory **not measured**. Runtime checks use the steering bot (flow field + held fire) and a fixed injected clock.

## Commands actually run
| Command | Result |
|---|---|
| `npm run build` | OK |
| `npm test` | **85/85 pass** (+9 new `tests/unit/economy.test.mjs`) |
| `npm run test:econ` (`tests/smoke/econ_runtime.mjs dist`, new) | **26/26 pass**, no console errors, 12 screenshots |
| `npm run test:meta` / `modes` / `mastery` / `campaign3` / `campaign2` / `campaign` | **18/18 · 24/24 · 10/10 · 60/60 · 58/58 · 57/57** |
| `npm run test:coffee` / `test:skills` / `test:save` / `test:smoke` | **44/44 · 28/28 · 17/17 · 49/49** |

`test:coffee` had one check with the old C1 coin value (60) hard-coded; it now derives the package bonus from the
chapter base (new curve: C1 = 100), the rule itself (+25 / +50 / +20 %) is unchanged.

## Acceptance (Master Prompt Faz 12 — "balance, reward ledger, 5 ads + 5 IAP config, platform adapter")
| Criterion | Evidence |
|---|---|
| Balance | Unit: E1 100/400 … E10 370/1500, base rises every chapter, boss values = config, garage ×1.20, skins 5000, Nightmare ×2. `npm run econ:report` → `docs/ECONOMY.md` (campaign ≈ 131k vs garage + skins 186k; with Nightmare 140 %) |
| Reward formula | Unit: `round(base×(1+first+perf+pkg+risk)×mode)`, 2★/3★ not additive; a real C1 settle matches the formula + separate items |
| Fail / anti-abuse | Unit: consolation only with progress, ×1 / ×0.5 / ×0.25 / 0 on the same chapter, reset by success |
| 5 ads | Unit: earned pays once; canceled / failed / no_fill nothing; replayed token refused; gift 1/day, garage 2/day, double once per run, concurrent taps → busy. Runtime: revive overlay → 50 % HP, +15 s, invulnerability, package +30 %; revived run succeeds + unlocks, no mastery; once per run; give up / cancelled ad = normal fail; double, ad reroll, gift, garage bonus via the UI |
| 5 IAP | Unit + runtime: verified grant, duplicate callback, canceled / unverified nothing, pending → later purchased once, non-consumables once (acknowledged, not consumed), supporter badge, restore adds nothing on the same save, refund removes the badge, hostile `econ` save data sanitized |
| Platform adapter | Unit: production refuses the stub. Runtime: browser build shows no store / ad UI and a fail settles directly; stub only in `?debug=1`, gone after reload |
| Offline free progression | Every reward path works without a provider; ads / IAP only add optional coins |
| Coin sinks | Unit + runtime: coin reroll 100 → 250 (max 2, Campaign / Nightmare), daily task refresh 150 once per day, never for a finished task |

## Known limits
- No real AdMob / Play Billing integration: the bridge contract is ready; receipt verification is a native / backend duty.
- Balance is calculated, not playtested. No in-run coin pickups. Optional Endless recovery sink not implemented.

---

# (previous) TEST REPORT — Phase 11 Complete MetaHub

Environment: Linux container, Node 22, Vite 5, Playwright Chromium (headless). **No physical Android device.**
FPS / memory **not measured**. Runtime checks use a steering bot (flow field + held fire, debug invulnerability) and a
fixed injected clock; some late-game states (full book, all trophies, level 100) are set directly in the save to show
the screens, the rules that award them are covered by unit tests.

## Commands actually run
| Command | Result |
|---|---|
| `npm run build` | OK |
| `npm test` | **76/76 pass** (+9 new `tests/unit/meta.test.mjs`) |
| `npm run test:meta` (`tests/smoke/meta_runtime.mjs dist`, new) | **18/18 pass**, no console errors, 18 screenshots |
| `npm run test:modes` / `mastery` / `campaign3` / `campaign2` / `campaign` | **24/24 · 10/10 · 60/60 · 58/58 · 57/57** |
| `npm run test:coffee` / `test:skills` / `test:save` / `test:smoke` | **44/44 · 28/28 · 17/17 · 49/49** |

## Acceptance (Master Prompt Faz 11 — "100/7/60/60/216/36/12/30/25, real event triggers, no impossible locked quest")
| Criterion | Evidence |
|---|---|
| 100 levels / 7 ranks | Unit: `100+60·(L−1)`, cap at 100 (XP 0, no further level-ups), rank borders 1/10/20/35/50/75/100, level rewards once (ledger `lvl:n`). Runtime: career screen 7 ranks + 12 profile stats; full save shows level 100 / MAKS |
| 60 contract tiers | Unit: 12 contracts × 5, tiers in order, each once, values from telemetry / real state. Runtime: Professional tier 1 → 2 claimed in the UI (+250 +500), tier 3 locked at 30/50 |
| 60 milestones | Unit: split 10/10/10/8/8/8/6, 19 legacy ids kept, hidden ones unlock from real state, claim once. Runtime: 7 category tabs, hidden shown as ??? |
| 216 book | Unit: 10+100+8+60+20+12+6, full state = 216 → `bookFull` → hidden milestone. Runtime: tabs sum to 216, silhouettes, evolution hint |
| 36 trophies | Unit + runtime: 10/10/10/6, full state 36/36 in the UI (also via the Garage door) |
| 12 events | Unit: 12 unique, locked events skipped by the rotation, all 12 rotate once everything is open, 3 tiers in order. Runtime: real C2 delivery in Golden Delivery week → bonus paid once (ledger `evb:<seq>`) and shown on RunSummary |
| 30 daily / 25 weekly | Unit: 3 per day / 5 per week, deterministic, 60 dates on a fresh save never pick locked content. Runtime: 3 daily + set bonus claimed in the UI (each once), weekly claim |
| Real event triggers | Runtime: a real bot-played C1 run writes del / kills / district / package / picks telemetry once and emits one `RUN_SETTLED`; repeated settle / commit changes nothing; a Time Attack run commits through the same path + courier XP |
| Rewards never lost | Unit + runtime: day/week rollover moves finished-unclaimed tasks, set bonus and event tiers to pending; claimed once from the Board; clock set back keeps the current periods |
| Save | Unit: legacy save seeds telemetry from lifetime stats, old milestone / quest claims kept and never paid twice, hostile pending entries dropped. Runtime: tele + meta survive a reload unchanged |

## Known limits
- Balance of the NEW DESIGN rewards (level / task / event / contract coins) is not playtested by humans.
- Events and periods use the device's local clock (no server); a clock moved forward can skip ahead (never backwards).

---

# (previous) TEST REPORT — Phase 10 Complete Endgame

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
