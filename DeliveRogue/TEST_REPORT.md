# TEST REPORT — Phase 08 Episode Expansion III (Dümen Restoran, Kumpir Komutanlığı, Taco Tornado)

Environment: Linux container, Node 22, Vite 5, Playwright Chromium (headless). **No physical Android device.**
FPS / memory **not measured**. Sweeps use a steering bot (flow field + held fire), not a human player.

## Commands actually run
| Command | Result |
|---|---|
| `npm run check:episodes` | chapters_ext.js identical to generator output (deterministic); BRG … VEG entries byte-identical to Phase 07 (diff = header comment only) |
| `npm run build` | OK |
| `npm test` | **52/52 pass** (episode tests generalised to 9 districts; +1 Phase 08 test) |
| `node tests/smoke/campaign_runtime.mjs dist --p08` (`npm run test:campaign3`) | **60/60 pass** (new set) |
| `npm run test:campaign2` (Phase 07 set) | **58/58 pass** |
| `npm run test:campaign` (Phase 06 set) | **57/57 pass** |
| `npm run test:coffee` | **44/44 pass** |
| `npm run test:smoke` | **49/49 pass** |
| `npm run test:skills` | **28/28 pass** |
| `npm run test:save` | **17/17 pass** |
| `baseline.mjs --geometry` legacy vs `dist` | C1–C6, C8–C10 identical (unchanged since Phase 05) |
| `node tests/smoke/shots_phase08.mjs dist` | 15 screenshots + 3 from the campaign UI check, no console errors |
| Clean room: unzip source ZIP → `npm ci` → build → `npm test` → `check:episodes` | 52/52, deterministic |

## Acceptance (Master Prompt Faz 08 — "120 normal chapter, 100 enemy, 10 unique boss, final unlock tam")
| Criterion | Evidence |
|---|---|
| 120 chapters | Validator + unit: 120 chapters, 10 × 12, boss only on local 12. Runtime sweep FSH / KUM / TAC: **63 / 63 runs delivered** (2 seeds from chapter 4), multi-drop in order, every final boss → delivery |
| 100 enemies | Validator + unit: ENEMY_ORDER / DB = 100, catalog id / name / role for all 30 new entries. Runtime: all 27 new normal / elite enemies spawned, moved and ran their attack states, no NaN |
| 10 unique bosses | Validator + unit: one own boss per district final, 10 distinct ids, HP = DB, timers ascending (… 122 / 126 / 130 / 135). Runtime per new boss: dormant → gate closes → phases 70 / 30 % → every defined mechanic used, hits on courier + package, persistent pools, helpers within cap, single death event, first clear 1100 / 1200 / 1500 once, replay pays nothing |
| Final unlock | Unit: TAC stays locked until the Iron Spud falls (unlock capped at 108); all bosses → 120 open. Runtime: VEG → FSH 1 → KUM 1 → TAC 1; TAC final = last chapter, `campaignComplete` only after all 10 districts. **Real UI:** FSH chip locked with "Fazla Yeşil" toast → after VEG boss: Main Menu "Dümen Restoran · 2 restoran daha yolda", FSH open, KUM / TAC locked, "İlk Ağ" + "Yeni tasarım", intro introduces Eel Sprinter, no "yakında" chips left; after all 10: Main Menu "Kampanya tamamlandı" + "Efsane Kurye", all 10 chips open |
| Restaurant-specific hazard | Runtime, real spill tiles: FSH ice keeps speed and slides, re-chills a Frozen package; KUM butter max speed 85 → 100 and slides; TAC salsa speed 85 → 68 and −3 HP / 1.5 s. Hazard chapters always contain the own hazard segment (unit) |
| Restaurant-specific art | 30 new procedural sprites (`ArtEnemiesExt3.js`), deck / camo / talavera floors, props, box labels, hazard tiles (screenshots 07–13) |

Bot boss kill times: FSH 51–76 s / 126, KUM 99–113 s / 130, TAC 79–124 s / 135.

## Changes made because of test results
- New floor-hazard test caught that the `p.floorHaz` assignment had slipped behind a `//` comment in the hazard
  refactor (would have disabled all district floor effects) → fixed before commit.
- FSH C11 (Frozen, 3-drop route) melted on one seed → package changed to VIP (same pattern as DES C11 in Phase 07).
- KUM final, seed 701: boss timer ran out with armor ×0.8 / ×0.85 → armor ×0.9 / ×0.9 / ×1.25 (break in phase 3).
- FSH / KUM hazard chapters lost their own segment to elite / split overrides → generator re-inserts it for Phase 08
  districts only (earlier districts' output unchanged).

## Known limitations / deferred
- All FSH / KUM / TAC chapter data, enemy profiles and boss move sets are **new design** (catalog gives names / roles;
  master prompt gives boss attack names). Sprites / tiles are procedural.
- Difficulty verified by bot only; tightest margins: TAC final 124 s of 135 and DON 106 s of 110 on one seed each.
  FPS / memory not measured.
