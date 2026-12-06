# The Forgotten Workshop — Phase 05 Balance Report

Build v0.5.0 · content p05.1 · generated 2026-12-06T13:07:59.054Z

## 1. Method

* **Full Storage Halls runs with the Workshop:** 5 seeds (`FULL-0 … FULL-4`) × 5 strategies = 25 runs (`npm run balance:fullrun`, bot `tests/sim/fullRunBot.js` + `tests/sim/workshopBot.js`).
* **Same-seed control without the Workshop:** 5 × 5 = 25 runs (`TFW_NO_WORKSHOP=1`).
* **Phase 04 baseline:** the v0.4.0 100-seed × 5-strategy audit (`fullrun_balance_phase04_baseline.json`). Different seed set and sample size — a reference level, not a paired comparison.
* Every run starts from `createRun` (Tailor, 80 HP) and issues only **player commands** through the production `GameController`: movement, combat, salvage, rewards, rooms, and every Workshop operation (`CMD.WORKSHOP` craft / craft_module / equip / upgrade / install / card_upgrade / convert / expand / repair / dismantle, `CMD.USE_CONSUMABLE` in combat and outside). Materials come only from the bot's own salvage, caches and events. **No debug HP, free materials, unlimited energy or fake equipment.**
* Workshop policy of the bot (per strategy weights): craft a better product and equip it into the weakest slot → convert only when that alone unlocks the best item → upgrade equipped items → repair → up to 2 card upgrades per visit → modules (socket / slot / unique checks first) → consumables → expand the Satchel at ≥70% fill. It detours to a Workshop when it is worthwhile and ≤7 steps away.
* Sample size was kept proportionate (25 + 25 runs) as the specification asks; no 500-run sweep. **Disclosure:** while diagnosing the result in §4, about 175 additional cheap diagnostic runs were executed with the `TFW_WS_ABLATE` switch (subsets of the Workshop toolkit disabled). They are not part of the reported numbers.
* Numbers are bot behaviour — **manual playtest NOT RUN**.

## 2. With Workshop · without (same seeds) · Phase 04 baseline

| Metric (Workshop · control · P04) | Body Rush | Defensive / Balanced | Selective Part Break | Selective Dismantle | Adaptive Hybrid |
|---|---|---|---|---|---|
| Biome completion | 100% · 20% · 53% | 100% · 40% · 59% | 80% · 20% · 39% | 60% · 0% · 31% | 80% · 40% · 35% |
| Elite (Toy Captain) win | 100% · 80% · 87% | 100% · 40% · 77% | 100% · 100% · 75% | 100% · 50% · 81% | 100% · 60% · 57% |
| Boss reach | 100% · 60% · 80% | 100% · 40% · 74% | 80% · 80% · 58% | 60% · 20% · 56% | 80% · 60% · 48% |
| Boss victory (when reached) | 100% · 33% · 66% | 100% · 100% · 80% | 100% · 25% · 67% | 100% · 0% · 55% | 100% · 67% · 73% |
| Avg HP at boss start | 49.4 · 25 · 38.34 | 61 · 43 · 47.38 | 51.5 · 23.5 · 38.98 | 52.67 · 7 · 33.98 | 57.25 · 26.33 · 41.4 |

## 3. Run-level results with the Workshop

| Metric | Body Rush | Defensive / Balanced | Selective Part Break | Selective Dismantle | Adaptive Hybrid |
|---|---|---|---|---|---|
| Avg turns per combat | 7.57 | 10.84 | 8.76 | 11.88 | 10.26 |
| Avg boss turns | 17.2 | 28.4 | 22.5 | 28.33 | 23.75 |
| Avg HP lost per combat | 10 | 7.11 | 10.52 | 10.78 | 8.81 |
| Combats per run | 8.8 | 8.8 | 8.4 | 8.2 | 8.6 |
| Safe Room uses per run | 2 | 1.8 | 2 | 1.8 | 1.8 |
| Final deck size | 18.2 | 17.8 | 18.4 | 18.4 | 18.8 |
| Parts broken / removed per run | 8 / 2 | 2.4 / 0.8 | 3.4 / 2.6 | 1.6 / 18.2 | 0.6 / 3.2 |
| Materials D / I / P per run | 26.6 / 19 / 0 | 22 / 16.6 / 0 | 20.4 / 17.2 / 0 | 19.4 / 42.6 / 0.2 | 19.8 / 20 / 0 |
| Workshop visits per run | 7.8 | 9.8 | 6.8 | 6.4 | 8 |
| Workshop craft per run | 6 | 6.8 | 5.2 | 4.6 | 5.4 |
| Workshop equip per run | 0.6 | 1.2 | 0.2 | 1 | 0.6 |
| Workshop upgrade per run | 1.8 | 0.8 | 1.4 | 2.4 | 1.8 |
| Workshop craft_module per run | 1 | 0.8 | 0.6 | 2 | 1.4 |
| Workshop install per run | 1 | 0.8 | 0.6 | 2 | 1.4 |
| Workshop card_upgrade per run | 3.2 | 3 | 2.2 | 3.6 | 3 |
| Workshop convert per run | 0 | 0 | 0 | 0 | 0 |
| Workshop expand per run | 0 | 0 | 0 | 0 | 0 |
| Workshop repair per run | 0 | 0 | 0 | 0 | 0.2 |
| Workshop dismantle per run | 0 | 0 | 0 | 0 | 0 |
| Consumables used per run | 2.4 | 2 | 2 | 1.4 | 2 |
| Equipped items at end / avg level index | 3 / 0.53 | 2.8 / 0.29 | 3 / 0.47 | 2.4 / 1 | 3 / 0.6 |
| Modules installed per run | 1 | 0.8 | 0.6 | 1.4 | 1.4 |
| Upgraded cards / Bound Cards per run | 3.2 / 0 | 3 / 0 | 2.2 / 0.4 | 3.6 / 0.4 | 3 / 0.2 |
| Blueprints known at end | 16.8 | 16.8 | 15.6 | 15.2 | 16.6 |
| Final max HP | 83.2 | 84.6 | 83.2 | 84.6 | 84.2 |

Equipped at the end of runs (all strategies): pr_tl_apron ×15, pr_tl_shears ×13, pr_cm_padded_vest ×8, pr_cm_sturdy_boots ×7, pr_cm_clamp ×6, pr_cm_mallet ×6, pr_cm_pocket_watch ×3, pr_tl_pinking_shears ×3, pr_tl_patchwork_cloak ×2, pr_cm_lantern ×2, pr_cm_lucky_button ×2, pr_cm_salvager_toolkit ×2, pr_tl_thread_spool ×1, pr_tl_precision_needle ×1.

### Where runs end (defeats by encounter, with Workshop)

| Encounter | Body Rush | Defensive / Balanced | Selective Part Break | Selective Dismantle | Adaptive Hybrid |
|---|---|---|---|---|---|
| sh_l02 | 0 | 0 | 0 | 1 | 1 |
| sh_l04 | 0 | 0 | 1 | 0 | 0 |
| sh_l05 | 0 | 0 | 0 | 1 | 0 |

## 4. Reading the result

1. The Workshop is a large power step for the bots: completion rises from 20% / 40% / 20% / 0% / 40% (no Workshop, same seeds) to 100% / 100% / 80% / 60% / 80%.
2. The diagnostic ablation (disclosed in §1) showed that disabling any half of the toolkit (cards+consumables or equipment+upgrades+modules) still flips most of the same runs, and disabling everything reproduces the control. The base biome therefore sits on a narrow edge where a few points of Block / damage / max HP decide the boss fight.
3. Tactical play remains viable: Selective Part Break, Selective Dismantle and Adaptive Hybrid win every boss fight they reach; their lower completion comes from earlier HP attrition, not from the Keeper.
4. **Decision:** keep moderate, data-only tuning (below) and report the remaining power level as a known risk for later biomes / human playtest, instead of nerfing canonical numbers or the part system.

## 5. Tuning applied in Phase 05 (data only, authored non-canonical values)

| Value | Before | After | Why |
|---|---|---|---|
| Card upgrade cost — starter | 1 Damaged (affinity) | 2 Damaged | card upgrades were the cheapest power per material |
| Card upgrade cost — common | 2 Damaged | 3 Damaged | same |
| Card upgrade cost — uncommon | 1 Intact + 1 Damaged | 1 Intact + 2 Damaged | same |
| Card upgrade cost — rare | 2 Intact | 2 Intact + 1 Damaged | same |
| Card upgrade cost — crafted | 1 Intact | 1 Intact + 1 Damaged | same |
| Padded Vest max HP per level | 6 / 10 / 14 | 4 / 7 / 10 | flat max HP stacked with Safe Rooms |
| Tailor's Apron max HP per level | 4 / 8 / 8 | 3 / 5 / 6 | same |

**No canonical value was changed** (enemy HP / Block / moves, Keeper phases and parts, Safe Room 20%, rewards — asserted by `tests/unit/phase04.test.js`), and no part mechanic was removed or simplified.
