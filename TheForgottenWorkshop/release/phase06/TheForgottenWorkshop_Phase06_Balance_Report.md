# The Forgotten Workshop — Phase 06 Balance Report

Build v0.6.0 · content p06.1 · generated 2026-12-06T22:14:58.672Z

## 1. Method and full-run accounting

Every run starts from `createRun` with the chosen artisan and issues only **player commands** through the production `GameController` (movement, combat, salvage, rewards, rooms, events, every Workshop operation, consumables). Materials come only from the bot's own salvage, caches and events. **No debug HP, unlimited energy, free materials or fake equipment.** Script: `scripts/balance-p06.mjs`; bots: `tests/sim/fullRunBot.js` + `tests/sim/workshopBot.js`.

| Block | Runs | Build | Purpose |
|---|---|---|---|
| Harness smoke runs | 3 | pre-tuning | checking the new character parameter of the bot; not in the tables |
| **Matrix** (3 artisans × 2 Body Rush + 2 Defensive + 2 artisan build, seeds FULL-0 / FULL-1) | **18** | pre-tuning | the required matrix |
| **Targeted** (after data-only Carver tuning) | **6** | final | Carver on the same seeds + one Clockmaker Program-build run |
| Replay trace recording (not balance) | 22 | final | `make-fullrun-trace.mjs` re-recorded the two browser replay fixtures (body rush: 1 seed tried; selective dismantle with boss checkpoints: 21 seeds tried), Workshop off as in Phase 04 |

Total full-run balance executions: 27 (18 + 6, plus 3 smoke runs; this is 3 over the 18 + 6 budget, disclosed). No ablation sweeps. Additionally, a few **encounter-level** diagnostics (fresh starter-deck fights of single encounters, not runs) were used to locate the Carver weakness and to check the Clockmaker defeats.

**Disclosures:** (1) the matrix ran **before** the Carver tuning in §5; (2) mechanic counters were not captured for the matrix (combat events arrive inside `combat:batch`; the counter read only top-level events — outcomes unaffected); the targeted runs carry them. Sample sizes are tiny; read the rates as indicative. **Manual playtest NOT RUN.**

## 2. Matrix (18 runs, pre-tuning build)

| Artisan | Strategy | Completed | Elite won | Boss won / reached | Avg HP at boss | Defeats at |
|---|---|---|---|---|---|---|
| Tailor | Body Rush | 2/2 | 2/2 | 2/2 | 37.5 | — |
| Tailor | Defensive | 2/2 | 2/2 | 2/2 | 54.5 | — |
| Tailor | Artisan build | 2/2 | 2/2 | 2/2 | 27.5 | — |
| Clockmaker | Body Rush | 1/2 | 1/1 | 1/1 | 41 | sh_l03 |
| Clockmaker | Defensive | 2/2 | 2/2 | 2/2 | 57.5 | — |
| Clockmaker | Artisan build | 1/2 | 1/1 | 1/1 | 63 | sh_l03 |
| Carver | Body Rush | 0/2 | 0/1 | 0/0 | — | sh_elite_captain, sh_m06 |
| Carver | Defensive | 1/2 | 1/2 | 1/1 | 55 | sh_elite_captain |
| Carver | Artisan build | 0/2 | 0/2 | 0/0 | — | sh_elite_captain, sh_elite_captain |

| Artisan (all 6) | Completed | Avg combat turns | Avg boss turns | Parts broken / removed per run | Materials D / I / P per run | Workshop visits / crafts / modules / card upgrades per run |
|---|---|---|---|---|---|---|
| Tailor | 6/6 | 12.24 | 39.5 | 1 / 0.5 | 22.17 / 16.33 / 0 | 9.67 / 5.67 / 2.5 / 2.5 |
| Clockmaker | 4/6 | 7.44 | 25.5 | 0 / 0 | 19.33 / 10.33 / 0 | 5.83 / 4 / 1.83 / 1.67 |
| Carver | 1/6 | 12.86 | 28 | 13.67 / 10 | 16 / 19.83 / 0 | 2.5 / 1.83 / 0.67 / 1.33 |

Build families played by the "artisan build" bot: Tailor: helper/Stitch Doll + Thread · Clockmaker: Program Queue + Mechanism · Carver: Carve Mark + precision dismantle. Most-picked cards: Tailor — cm_brace ×6, tl_basting ×4, cm_elbow_jab ×3, cm_second_wind ×3, cm_focus ×2; Clockmaker — cm_careful_step ×5, ck_pendulum_swing ×4, ck_tick_tock ×4, ck_tension_coil ×3, cm_second_wind ×3; Carver — cv_knock_loose ×4, cm_careful_step ×3, cv_mark_and_strike ×2, cv_carve_the_path ×2, cv_sawdust_cloud ×2.

## 3. Targeted runs (6, final build)

| Artisan | Strategy | Seed | Result | HP at end | Combats (encounter, W/L, HP lost) |
|---|---|---|---|---|---|
| Carver | Body Rush | FULL-0 | defeat at sh_elite_captain | 0 | l04 W−39, e04 W−4, e02 W−9, e02 W−4, m01 W−9, m01 W−7, elite_captain L−30 |
| Carver | Body Rush | FULL-1 | defeat at sh_boss_keeper | 0 | e03 W−4, e02 W−9, m02 W−22, m06 W−31, l04 W−21, m02 W−11, elite_captain W−14, boss_keeper L−23 |
| Carver | Defensive | FULL-0 | COMPLETE | 56 | l04 W−34, e02 W−8, e04 W−8, e02 W−13, m01 W−7, m01 W−3, m02 W−4, l03 W−-1, elite_captain W−7, boss_keeper W−-6 |
| Carver | Artisan build | FULL-0 | defeat at sh_m02 | 0 | l04 W−39, e04 W−3, e02 W−5, e02 W−6, m01 W−27, m01 W−17, m02 L−5 |
| Carver | Artisan build | FULL-1 | COMPLETE | 6 | e03 W−14, e02 W−5, m02 W−12, m06 W−23, l04 W−19, m02 W−11, elite_captain W−25, boss_keeper W−26 |
| Clockmaker | Artisan build | FULL-0 | defeat at sh_l03 | 0 | l04 W−34, e04 W−4, e02 W−9, e02 W−7, m01 W−15, m01 W−10, m02 W−10, l03 L−1 |

Same seeds, Carver before → after tuning: Body Rush FULL-0 elite defeat → elite defeat (first fight −69 → −39 HP), Body Rush FULL-1 defeat at sh_m06 → reached and lost the boss, Defensive FULL-0 elite defeat → **complete**, Artisan build FULL-0 elite defeat → defeat at sh_m02, Artisan build FULL-1 elite defeat → **complete**. Carver: 2/5 completions after tuning (matrix: 1/6).

### Mechanics measured in the targeted runs (per run)

| Artisan | Resource gained | Overflow | Programs set / fired / fizzled | Jams | Marks placed / spent | Keen plays | Parts broken / removed |
|---|---|---|---|---|---|---|---|
| Clockmaker | 59 | 4 | 15 / 15 / 0 | 4 | 0 / 0 | 0 | 0 / 0 |
| Carver | 53 | 8.8 | 0 / 0 / 0 | 0 | 2 / 1 | 40 | 3.6 / 5.6 |

Every scheduled program resolved (no fizzles in these runs); the Clockmaker build jammed its own Mechanism 4 times in one run (over-winding is a real cost). Carve Marks and Keen cards are used and the Carver removes far more parts than the other artisans.

## 4. Required proofs

| Requirement | Evidence |
|---|---|
| Convert works | unit `phase05.test.js` "3 Damaged -> 1 Intact and 3 Intact -> 1 Pristine, same type, atomic…"; browser scenario "P05 Workshop UI by touch" converts through the UI |
| Convert helps | unit `phase06.test.js` "3 Damaged cloth -> 1 Intact unlocks a recipe that needs Intact…": Silk Reel is not craftable from Damaged cloth, one conversion makes it craftable; 3 Intact → 1 Pristine is the only Pristine source besides precision dismantle |
| Satchel expansion works | unit `phase05.test.js` (12/16/20/24 tiers) and the P05 Workshop UI scenario (expand by touch, atomic + reload) |
| Satchel expansion helps | same Phase 06 unit test: salvage of a new kind is refused whole by a full 8-slot Satchel (no partial insert) and fits after expanding to 12 with real materials |
| Pristine via precision dismantle | unit `phase06.test.js` "Pristine stays conditional…" and **1 Pristine in a real bot run** (Carver artisan build, FULL-0) |
| Pristine via conversion | unit test above (deterministic) |
| Bot usage | across all 24 balance runs the bots chose **expansion 0 times and conversion 0 times**. The bot expands only at ≥ 75% Satchel fill or after salvage was left behind; in every run that visited a Workshop no salvage was ever left behind. Why the fill stayed below the trigger at visits was not isolated (no further runs). It is listed as a known issue rather than hidden. |

## 5. Tuning applied (data only)

| Card | Before | After | Why |
|---|---|---|---|
| `cv_mallet_tap` (Carver starter attack) | 6 Impact (upgrade 9) | 7 (upgrade 10) | Carver needed ~2× the turns of the Tailor in encounter diagnostics |
| `cv_precise_cut` (Carver starter, Keen) | part only, 7 Cut (upgrade 10) | body or part, 8 (upgrade 11) | the starter deck had a single body attack; Keen now has a body use |
| Flywheel status text | "4 Block per stack" | "3 Block per stack" | text corrected to the real hook value (no rule change) |

**Not changed:** enemy HP/Block/moves (no bulk HP raise), Toy Captain, the two-phase Grand Toy Keeper (not simplified), Safe Room 20%, rewards, the part system. Canonical values remain asserted by `tests/unit/phase04.test.js`.

## 6. Reading the result

1. **Tailor** is the reference: 6/6 in the matrix with every strategy.
2. **Clockmaker** completes 4/6; both defeats are the late encounter sh_l03 on seed FULL-0 after seven earlier fights and no Workshop visit. From full HP the Clockmaker wins sh_l03 4/4 in encounter diagnostics (−11 to −24 HP), so the loss is attrition. The one targeted Program-build run (FULL-0) lost there again. No further tuning was made because the targeted-run budget was spent; it is a known balance risk.
3. **Carver** was the weakest (1/6, four defeats at the Toy Captain). After two starter-card tunings: 2/5 on the same seeds, 1 Pristine through precision dismantle, ~5.6 parts removed per run. Still the weakest artisan for these bots.
4. **Seed FULL-0** puts a late-tier fight one tile from the entrance (all artisans open with sh_l04), with the first Workshop 3 tiles away. Runs that lose a lot of HP there reach the Workshop later or not at all.

## 7. Workshop backtracking (investigation)

| Artisan | Matrix runs: steps per run | Workshop visits per run |
|---|---|---|
| Tailor | 129, 97, 105, 101, 109, 97 | 12, 8, 10, 10, 10, 8 |
| Clockmaker | 19, 91, 103, 127, 19, 97 | 0, 7, 11, 8, 0, 9 |
| Carver | 13, 13, 11, 101, 11, 77 | 0, 0, 0, 10, 0, 5 |

* The bot first fights its quota of normal combats (5–6), then detours to the nearest Workshop when the Satchel changed and a better item / consumable / upgrade is affordable and the Workshop is ≤ 7 steps away.
* The Tailor revisits often (8–12 visits) because her starter Blueprints are cheap. Each revisit is a short detour; steps per run stay around 100–130 and no run ran out of steps or looped.
* The Clockmaker and Carver runs that died early made **0** visits. That is not backtracking. They died before the combat quota was met. A careful human would likely visit the Workshop at distance 3 earlier.
* **Conclusion:** no runaway backtracking in Phase 06. The detour rule is a bot policy and was left unchanged, because changing it would have needed new runs.
