# TEST REPORT — Phase 06 Episode Expansion I (MegaBoyBurger, Asabi Sushi, Dönerse Senindir)

Environment: Linux container, Node 22, Vite 5, Playwright Chromium (headless). **No physical Android device.**
FPS / memory **not measured**. Sweeps use a steering bot (flow field + held fire), not a human player.

## Commands actually run
| Command | Result |
|---|---|
| `npm run check:episodes` | chapters_ext.js identical to generator output (deterministic) |
| `npm run build` | OK |
| `npm test` | **50/50 pass** (44 existing, Coffee-only assertions now filter `ep === 'COF'`; Run XP budget test now covers all 48 chapters; 6 new in `episodes.test.mjs`) |
| `node tests/smoke/campaign_runtime.mjs dist` | **54/54 pass** (new) |
| `node tests/smoke/coffee_runtime.mjs dist` | **44/44 pass** (Coffee boss through the generalised BossArena) |
| `node tests/smoke/smoke.mjs dist` | **49/49 pass** |
| `node tests/smoke/skills_runtime.mjs dist` | **28/28 pass** |
| `node tests/smoke/garage_save.mjs dist` | **17/17 pass** |
| `baseline.mjs --geometry` legacy vs `dist` | C1–C6, C8–C10 identical (same as Phase 05; C7 / C11 / C12 differ by the Phase 04 multi-drop / boss changes) |
| `node tests/smoke/shots_phase06.mjs dist` | 14 screenshots, no console errors |

## Acceptance (Master Prompt Faz 06)
| Criterion | Evidence |
|---|---|
| Canonical roster | unit: all 30 BRG / SUS / DON catalog entries are in the runtime DB with catalog id / name / role; 40 entries in the courier book; unique shorts. Every new normal / elite appears first in its `intro` chapter with an intro card; no foreign-district enemy in any layout; each boss only on its own final. Runtime: all 27 new normal / elites spawned, moved and ran their attack states (states logged per enemy), no NaN positions |
| Full 12 chapters each | 36 new chapters, 48 total; validator checks numbering (global `n`, local 1–12, ids), boss only on local 12, source label, segment / enemy / package validity, enemy count, reachability, pickup distance. Runtime sweep: **63 / 63 runs delivered** (all 36 chapters, 2 variant seeds from chapter 4); multi-drop 2–3 drops in order; all finals boss → delivery. Mean time used 42–46 % of the timer. Each combat segment × variants 1 / 2 and 5 seeds validate (unit) |
| Source manifest mapping | `reference/manifests/gdevelop_chapter_manifest.json` (from DR2(21).json). Unit: BRG / SUS title, type, coins, `sourceTimer`, checkpoint rule and package (manifest or the documented theme mapping on STANDARD slots) match the manifest per chapter; DON = `new_design`, no manifest. Source shown in RunPrep |
| District unlock | Unit: Coffee complete without its boss → capped at 12; with boss → 13; forged `unlocked: 48` → 12; BRG final completed without BRG boss → 24; mastery key format; pre-ledger boss clears recorded. Runtime: each new boss first clear pays 500 / 600 / 700 once, replay pays nothing, BRG → SUS 1 and SUS → DON 1 unlock, DON is the last chapter, boss timeout fails and keeps the next district locked. **Real UI:** BRG chip locked with reason toast → real Coffee boss win → RunSummary "MegaBoyBurger açıldı!" → chip open → tap selects Bun Run → start → intro "MEGABOYBURGER · BÖLÜM 1" introduces Fry Thief → Main Menu shows MegaBoyBurger |
| 3 bosses | Runtime per boss: dormant before the arena, gate closes, intro, phase 2 at 70 % / phase 3 at 30 %, every defined mechanic telegraphed and used (BRG slam / rain / circles / dash / summon; SUS wave / dash / ring / circles / summon; DON chase / circles / rain / ring / summon), hits on courier **and** package, persistent floor zones, helpers within cap, single death event, exit opens. Bot kill times: BRG 66–86 s / 95, SUS 74 s / 100, DON 90–93 s / 105 |

## Balance changes made because of test results
- First sweep: the bot could not finish SUS and DON finals inside 90 s. Changed (new design values): boss HP BRG
  1500 / SUS 1450 / DON 1550, per-boss arena timers 95 / 100 / 105 s, SUS helpers cap 4 / 2 per summon / half HP, SUS
  phase-3 pool without summon. After the change all finals pass on both seeds. DON stays the tightest fight.

## Known limitations / deferred
- DON chapter data and all three boss move sets are **new design** (no source manifest / boss spec existed).
- GDevelop obstacle bitmaps (TraySlider, ConveyorPlate, …) were not supplied: district hazards reuse the shared
  mechanics with district names / colours; sprites and tiles are procedural (listed in `docs/AssetManifest.json`).
- Difficulty was verified with a bot (invulnerable traversal, focused boss fights); real-hand tuning on a device is
  still open. FPS / memory not measured.
- Remaining 6 restaurants (Phases 07–08) show as locked "yakında" chips.

## Screenshots (`docs/screenshots/phase06/`, real build)
01 Main Menu on Dönerse Senindir · 02 RunPrep Asabi Sushi · 03 RunPrep with MegaBoyBurger just opened ·
04 RunSummary "MegaBoyBurger açıldı!" · 05 BRG chapter 1 intro · 06 RunPrep Dönerse Senindir (new-design label) ·
07 BRG gameplay · 08 SUS gameplay (Katana elite) · 09 DON gameplay (Hot package) · 10 MegaBoyBurger Titan slam
telegraph · 11 Asabi Oni Roll spin ring · 12 Döner Tornado Titan spin ring · 13 courier book districts ·
14 courier book new enemies.
