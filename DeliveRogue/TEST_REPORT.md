# TEST REPORT — Phase 09 Campaign & Mastery

Environment: Linux container, Node 22, Vite 5, Playwright Chromium (headless). **No physical Android device.**
FPS / memory **not measured**. Runtime checks use a steering bot, not a human player.

## Commands actually run
| Command | Result |
|---|---|
| `npm run build` | OK |
| `npm test` | **58/58 pass** (+6 new `tests/unit/mastery.test.mjs`) |
| `npm run test:mastery` (`tests/smoke/mastery_runtime.mjs dist`, new) | **10/10 pass** |
| `npm run test:campaign3` / `campaign2` / `campaign` | **60/60 · 58/58 · 57/57** |
| `npm run test:coffee` / `test:skills` / `test:save` | **44/44 · 28/28 · 17/17** |
| `npm run test:smoke` | **49/49** (after the garage-step fix below) |
| `npm run check:episodes` | chapter data unchanged (deterministic) |
| Clean room: unzip source ZIP → `npm ci` → build → `npm test` → `check:episodes` | 58/58, deterministic |

## Acceptance (Master Prompt Faz 09 — "Normal 360 stars, 240 goals, repeat clear/star no loss, compatible targets, claim once")
| Criterion | Evidence |
|---|---|
| 360 stars | Unit: every chapter has success + 2 star goals (120 × 3). Runtime: all 120 chapters delivered by the clean-play bot and **all 240 star goals met in real runs** |
| 240 goals | Unit: 2 mastery goals per chapter, 240 unique ids, all from the master-prompt templates. Runtime: **all 240 met in real runs** (see method below) |
| Repeat clear / star no loss | Unit: goals from two different runs → 3 stars (bitmask 7); weak replay and fail keep stars / mask / clear. Runtime: legacy-2-star Coffee C03 → real run → 3 stars + both mastery goals; weak replay (package 30 %) keeps everything |
| Compatible targets | Unit: Hot / Frozen goals only with that package, multi-drop only on multi-drop routes, shortcut only with a split segment, elite goal = guaranteed elite count, boss goals only on finals and below the boss timer, Pacifist only on non-boss chapters 1–3, no zero-damage goals where the floor burns (PIZ / TAC); Coffee keeps its legacy star goals |
| Claim once | Unit: 12 / 24 / 36 tiers pay 500 / 1250 / 2500 once, not before reached, survive reload (flag + ledger). Mastery paid once (ledger). Runtime UI: RunPrep tier "ready" → tap pays 500, a forced second tap pays 0, reload keeps the claim. Grandmaster only with all stars **and** all mastery (unit) |
| Migration | Unit: legacy 1 / 2 / 3 stars kept (mask 1 / 1 / 7), legacy mastery only on semantic match, recorded as paid, idempotent |

Runtime method (honest scope): the bot steers on the flow field with held fire and debug invulnerability ("clean
play"); it proves each goal's content exists and its stat path works, not difficulty. Extra runs where one goal needs
a different play style: Pacifist with fire off (17 chapters), Elite Hunter / Combat Master with debug positioning next
to the enemies and garage level 10 (30 goals, up to 3 seeds), Shortcut with one debug step onto the risky tile
(3 chapters), Boss Slayer with garage level 10 (4 finals: BRG 38 s, SUS 50 s, DON 52 s, KUM 66 s; others met in the
plain run).

## Changes made because of test results
- Runtime test showed burning floors (PIZ hot cheese, TAC salsa) hit even an invulnerable courier on forced routes →
  hazard star / Hazard Master count steam / grate hits only, and Untouchable / Full Health are not assigned there.
- Ice Cold 60 % unreachable on two Frozen chapters (bot 49–52 % at delivery) → 45 %.
- Boss Slayer 60 % of the boss timer → 65 %.
- Smoke test bought the 110-coin motor after the first C1 clear; with mastery now gated by 3 stars (master prompt)
  the first clear pays less → the test buys the first affordable upgrade at its real price.

## Known limitations / deferred
- Goal numbers (thresholds, star reward coins, mastery 40) are NEW DESIGN / master-prompt suggestions in
  `data/goals.js` and `CONFIG`; balance pass is Phase 12. No revive exists yet — `run.revived` already blocks mastery.
- Nightmare (240 more mastery / 360 stars) is Phase 10; trophies UI is Phase 11 (Grandmaster is recorded now).
