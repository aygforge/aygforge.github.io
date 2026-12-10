# TEST REPORT — Phase 07 Episode Expansion II (Çok Şeker Patisserie, Ekşimaya, Fazla Yeşil)

Environment: Linux container, Node 22, Vite 5, Playwright Chromium (headless). **No physical Android device.**
FPS / memory **not measured**. Sweeps use a steering bot (flow field + held fire), not a human player.

## Commands actually run
| Command | Result |
|---|---|
| `npm run check:episodes` | chapters_ext.js identical to generator output (deterministic); BRG / SUS / DON entries byte-identical to Phase 06 |
| `npm run build` | OK |
| `npm test` | **51/51 pass** (Phase 06 episode tests generalised to 6 districts; +1 Phase 07 test) |
| `node tests/smoke/campaign_runtime.mjs dist --p07` (`npm run test:campaign2`) | **55/55 pass** (new set) |
| `node tests/smoke/campaign_runtime.mjs dist` | **54/54 pass** (Phase 06 set, after the DON timer change below) |
| `node tests/smoke/coffee_runtime.mjs dist` | **44/44 pass** |
| `node tests/smoke/smoke.mjs dist` | **49/49 pass** |
| `node tests/smoke/skills_runtime.mjs dist` | **28/28 pass** |
| `node tests/smoke/garage_save.mjs dist` | **17/17 pass** |
| `baseline.mjs --geometry` legacy vs `dist` | C1–C6, C8–C10 identical (unchanged since Phase 05) |
| `node tests/smoke/shots_phase07.mjs dist` | 14 screenshots + 2 from the campaign UI check, no console errors |
| Clean room: unzip source ZIP → `npm ci` → build → `npm test` → `check:episodes` | 51/51, deterministic |

## Acceptance (Master Prompt Faz 07 — "aynı kabul kriteri, restaurant-specific hazard/art")
| Criterion | Evidence |
|---|---|
| Canonical roster | Unit: all 30 DES / PIZ / VEG catalog entries in the runtime DB with catalog id / name / role; 70 entries in the courier book; unique shorts; every normal / elite first appears in its `intro` chapter with an intro card; no foreign-district enemy; bosses only on their own final. Runtime: all 27 new normal / elites spawned, moved and ran their attack states, no NaN positions |
| Full 12 chapters each | 36 new chapters, 84 total. Validator: numbering, boss only on local 12, source label, segments / enemies / packages, counts, reachability. Runtime sweep: **63 / 63 runs delivered** (2 variant seeds from chapter 4); multi-drop 2–3 drops in order; all finals boss → delivery |
| Source manifest mapping | No DES / PIZ / VEG manifest exists → every chapter `new_design` (unit-checked, shown in RunPrep). Plans follow the master-prompt type pattern exactly (unit) and the package themes DES Frozen / Fragile, PIZ XL / Hot, VEG Lightweight / Premium; finals avoid forbidden packages |
| District unlock | Unit: forged `unlocked: 84` capped at the first missing boss; PIZ clear without DES boss keeps PIZ / VEG closed (`epOpen` now needs every earlier boss). Runtime: first clear 800 / 900 / 1000 once, replay pays nothing, DES → PIZ 1 → VEG 1, VEG is the last chapter, boss timeout keeps the next district locked. **Real UI:** DES chip locked with "Dönerse Senindir boss'unu yen" toast → after DON boss: Main Menu shows Çok Şeker Patisserie, DES chip open, PIZ / VEG locked, "İlk Kurabiye" + "Yeni tasarım" label → intro introduces Jelly Jester |
| 3 bosses | Per boss: dormant before arena, gate closes, phases at 70 / 30 %, every defined mechanic used (DES rain / circles / ring / summon; PIZ circles / sweep / **disc** / slam / summon; VEG **lines** / rain / circles / cone / summon), hits on courier and package, persistent pools, helpers within cap, single death event. Bot kill times: DES 45–67 s / 114, PIZ 45–59 s / 118, VEG 38–88 s / 122 |
| Restaurant-specific hazard | Runtime, real spill tiles: DES caramel max speed 85 → 47 (no slide); PIZ hot floor −4.5 HP / 1.5 s and Hot package temp rises (+0.008 vs −0.008 off it); VEG mud speed 95 → 69 and looser steering. Hazard chapters always contain the district hazard segment (unit) |
| Restaurant-specific art | 30 new procedural sprites, candy / brick / plank floors, district props and box labels, hazard tile art (screenshots 07–13) |

## Changes made because of test results
- PIZ final, one seed: courier pressed against the closed exit gate could not shoot (muzzle inside the wall).
  **Engine fix:** shots spawn from the body when the muzzle point is solid.
- DES C11 (Frozen) melted on both seeds in boiling-caramel zones → package changed to Fragile (new design).
- DES C05 "Karamel Bataklığı" had no caramel segment → generator now forces the own hazard segment into Phase 07
  hazard chapters (BRG / SUS / DON output unchanged).
- Regression: DON final, seed 701 finished 92 HP short at 105 s (Phase 06 margin was already the tightest) →
  Döner Tornado Titan timer 105 → 110 s; Phase 07 timers set to 114 / 118 / 122 s.

## Known limitations / deferred
- All DES / PIZ / VEG chapter data, enemy runtime profiles and boss move sets are **new design** (catalog gives only
  names / roles; master prompt gives the boss attack names).
- Sprites and tiles are procedural; no source art exists for these districts (`docs/AssetManifest.json`).
- Difficulty verified by bot only; DON final remains the tightest boss (106 s of 110 on one seed). FPS / memory not
  measured. Remaining 3 restaurants (FSH / KUM / TAC, Phase 08) show as locked "yakında" chips.
