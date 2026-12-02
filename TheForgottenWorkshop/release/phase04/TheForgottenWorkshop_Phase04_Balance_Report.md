# The Forgotten Workshop — Phase 04 Balance Report

Build v0.4.0 · content p04.1 · generated 2026-12-02T15:20:25.794Z

## 1. Method

* **Full Storage Halls runs**, 100 seeds (`FULL-0 … FULL-99`) × 5 strategies = 500 runs, produced by `npm run balance:fullrun` (`scripts/balance-fullrun.mjs`, bot in `tests/sim/fullRunBot.js`).
* Every run starts from `createRun` with the Tailor (80 HP) and only issues **player commands** through the production `GameController` (move/turn/interact, play card, end turn, claim/leave salvage, choose/skip card, claim cache, rest, event choice, discard, claim pending). Same EffectResolver, RewardAuthority, RNG streams and room services as the game. **No debug HP, free cards, energy or buffs.**
* The bot explores with BFS, resolves the quota rooms it reaches, reserves Safe Rooms for when it is hurt, takes card rewards by a per-strategy score, and must beat the Toy Captain to open the gate before facing the Keeper.
* Greedy bots issuing only player commands through GameController (no debug HP/cards/energy). Turns/actions are bot counts, not human play time.
* Wall time of the simulation: 4 s. Numbers are bot behaviour, **not human playtests** (manual playtest NOT RUN).

Strategies: **Body Rush** (always body damage), **Defensive/Balanced** (block first when threatened), **Selective Part Break** (breaks offensive parts first), **Selective Dismantle** (dismantles parts for Intact/Pristine salvage), **Adaptive Hybrid** (switches between body and part focus by intent and HP).

## 2. Run-level results

| Metric | Body Rush | Defensive / Balanced | Selective Part Break | Selective Dismantle | Adaptive Hybrid |
|---|---|---|---|---|---|
| Biome completion rate | 53.0% | 59.0% | 39.0% | 31.0% | 35.0% |
| Elite (Toy Captain) win rate | 86.7% | 77.0% | 74.7% | 80.5% | 57.0% |
| Boss reach rate | 80.0% | 74.0% | 58.0% | 56.0% | 48.0% |
| Avg HP at boss start | 38.34 | 47.38 | 38.98 | 33.98 | 41.4 |
| Boss victory rate (when reached) | 66.2% | 79.7% | 67.2% | 55.4% | 72.9% |
| Boss wins: body-only / part-focused | 30 / 23 | 58 / 1 | 22 / 17 | 0 / 29 | 31 / 4 |
| Avg turns per combat | 7.37 | 11.99 | 8.77 | 11.63 | 11.39 |
| Avg boss turns | 17.24 | 37.5 | 23.81 | 27.07 | 36.29 |
| Avg HP lost per combat | 12.14 | 10.94 | 12.56 | 13.02 | 12.71 |
| Combats per run | 8.22 | 7.86 | 7.91 | 7.77 | 7.76 |
| Safe Room uses per run | 1.78 | 1.57 | 1.69 | 1.59 | 1.49 |
| Final deck size | 16.94 | 16.25 | 17.46 | 17.24 | 17.26 |
| Satchel fill at end (0–1) | 0.99 | 0.99 | 0.97 | 0.97 | 0.98 |
| Parts broken / removed per run | 4.39 / 1.1 | 0.03 / 0.02 | 4.59 / 1.78 | 1.23 / 10.15 | 0.98 / 2.69 |
| Materials D / I / P per run | 21.61 / 13.48 / 0 | 17.21 / 12.65 / 0 | 20.46 / 12.89 / 0 | 17.62 / 26.75 / 0 | 18.36 / 13.61 / 0 |
| Card skips per run | 1.1 | 1.51 | 0.11 | 0.1 | 0.12 |
| Steps per run | 86.6 | 83.38 | 78.77 | 74.28 | 77.39 |

### Where runs end (defeats by encounter)

| Encounter | Body Rush | Defensive / Balanced | Selective Part Break | Selective Dismantle | Adaptive Hybrid |
|---|---|---|---|---|---|
| sh_boss_keeper | 27 | 13 | 19 | 25 | 13 |
| sh_elite_captain | 13 | 23 | 23 | 17 | 40 |
| sh_l01 | 1 | 2 | 4 | 6 | 1 |
| sh_l02 | 1 | 1 | 3 | 5 | 3 |
| sh_l03 | 1 | 0 | 1 | 3 | 2 |
| sh_l04 | 2 | 0 | 5 | 8 | 5 |
| sh_l05 | 2 | 0 | 4 | 3 | 1 |
| sh_m02 | 0 | 0 | 1 | 1 | 0 |
| sh_m03 | 0 | 0 | 1 | 0 | 0 |
| sh_m06 | 0 | 0 | 0 | 1 | 0 |

## 3. Encounter-level results (win rate · avg turns · avg HP lost)

| Encounter | Body Rush | Defensive / Balanced | Selective Part Break | Selective Dismantle | Adaptive Hybrid |
|---|---|---|---|---|---|
| sh_e01 | 100.0% · 3.45 · 1.87 (n=60) | 100.0% · 4.34 · 0.25 (n=59) | 100.0% · 3.78 · 1.12 (n=60) | 100.0% · 5.34 · 0.74 (n=58) | 100.0% · 5.17 · 0.29 (n=59) |
| sh_e02 | 100.0% · 4.17 · 8.96 (n=53) | 100.0% · 5.11 · 4.04 (n=54) | 100.0% · 4.51 · 8.64 (n=53) | 100.0% · 6.48 · 5.26 (n=54) | 100.0% · 6.23 · 4.87 (n=53) |
| sh_e03 | 100.0% · 5.44 · 5.76 (n=63) | 100.0% · 6.94 · 3.13 (n=63) | 100.0% · 5.92 · 5.52 (n=63) | 100.0% · 8.19 · 4.21 (n=63) | 100.0% · 6.81 · 4.56 (n=63) |
| sh_e04 | 100.0% · 3.74 · 2.15 (n=47) | 100.0% · 4.28 · 2.15 (n=47) | 100.0% · 4 · 2.3 (n=47) | 100.0% · 5.17 · 3.02 (n=46) | 100.0% · 5.13 · 3.17 (n=46) |
| sh_e05 | 100.0% · 4.07 · 3.02 (n=43) | 100.0% · 5.02 · 1.59 (n=44) | 100.0% · 4.61 · 3.25 (n=44) | 100.0% · 6.23 · 2.59 (n=44) | 100.0% · 6.02 · 2.41 (n=44) |
| sh_m01 | 100.0% · 5.65 · 8.03 (n=37) | 100.0% · 9 · 4.83 (n=35) | 100.0% · 6.92 · 7.37 (n=38) | 100.0% · 10.94 · 9.31 (n=36) | 100.0% · 9.03 · 6.78 (n=37) |
| sh_m02 | 100.0% · 6.48 · 11.29 (n=42) | 100.0% · 8.84 · 5.8 (n=44) | 97.7% · 7.32 · 11.66 (n=44) | 97.8% · 10.56 · 8.98 (n=45) | 100.0% · 9.36 · 7.36 (n=44) |
| sh_m03 | 100.0% · 4.26 · 3.97 (n=35) | 100.0% · 5.94 · 1.09 (n=33) | 97.3% · 5.24 · 4.54 (n=37) | 100.0% · 7.17 · 3.72 (n=36) | 100.0% · 7.11 · 2 (n=37) |
| sh_m04 | 100.0% · 4.61 · 2.64 (n=44) | 100.0% · 5.93 · 1 (n=41) | 100.0% · 5.26 · 3.07 (n=43) | 100.0% · 7.1 · 2.66 (n=41) | 100.0% · 6.8 · 1.63 (n=41) |
| sh_m05 | 100.0% · 6.18 · 8.16 (n=51) | 100.0% · 9.04 · 7.5 (n=46) | 100.0% · 7.86 · 8.39 (n=49) | 100.0% · 11.33 · 7.58 (n=52) | 100.0% · 8.84 · 8.73 (n=49) |
| sh_m06 | 100.0% · 7.92 · 14.86 (n=37) | 100.0% · 11.51 · 13.81 (n=37) | 100.0% · 9.08 · 14.69 (n=36) | 97.2% · 13.36 · 25.19 (n=36) | 100.0% · 11.44 · 16.03 (n=36) |
| sh_l01 | 96.0% · 9.16 · 24.4 (n=25) | 90.9% · 12.5 · 13.68 (n=22) | 83.3% · 11.58 · 23.83 (n=24) | 76.0% · 13.56 · 24.96 (n=25) | 95.8% · 13.46 · 19.92 (n=24) |
| sh_l02 | 94.7% · 11.68 · 31 (n=19) | 93.8% · 14.63 · 25.31 (n=16) | 84.2% · 11.58 · 29.32 (n=19) | 72.2% · 14.39 · 36.06 (n=18) | 83.3% · 13.39 · 28.06 (n=18) |
| sh_l03 | 96.2% · 9.42 · 13.88 (n=26) | 100.0% · 15.39 · 9.48 (n=23) | 96.0% · 12.4 · 17.72 (n=25) | 87.5% · 16.75 · 20.5 (n=24) | 92.0% · 16.76 · 15.04 (n=25) |
| sh_l04 | 93.8% · 8.69 · 20.38 (n=32) | 100.0% · 14.12 · 20.32 (n=25) | 84.4% · 9.97 · 21.66 (n=32) | 74.2% · 14.97 · 32.16 (n=31) | 83.9% · 14.1 · 23.74 (n=31) |
| sh_l05 | 93.3% · 8.17 · 17.6 (n=30) | 100.0% · 11.74 · 13.3 (n=23) | 85.7% · 10.43 · 19.5 (n=28) | 88.0% · 16.04 · 22.44 (n=25) | 96.4% · 13.29 · 20.39 (n=28) |
| sh_elite_captain | 86.7% · 9.17 · 22.26 (n=98) | 77.0% · 17.84 · 34.02 (n=100) | 74.7% · 13.09 · 29.69 (n=91) | 80.5% · 17.01 · 28.17 (n=87) | 57.0% · 17.27 · 37.01 (n=93) |
| sh_boss_keeper | 66.2% · 17.24 · 23.52 (n=80) | 79.7% · 37.5 · 20.32 (n=74) | 67.2% · 23.81 · 21.83 (n=58) | 55.4% · 27.07 · 21.66 (n=56) | 72.9% · 36.29 · 25.38 (n=48) |

## 4. Card economy

Picks over all strategies (top 20): tl_reinforced_seam 292, tl_basting 265, tl_lockstitch 243, tl_patient_hem 228, tl_stuffing_salve 210, tl_tailors_chalk 180, tl_whipstitch 173, tl_careful_cut 170, tl_unpick 167, tl_bolt_wall 157, tl_pull_taut 131, tl_seam_ripper 116, tl_snip_snip 105, tl_hemline_slash 98, tl_frayed_edge 92, tl_quick_fix 72, tl_cutting_table 70, tl_taut_line 67, tl_measuring_tape 65, tl_threading 64.
Never picked: none of the checked commons (bot scoring, not a player-preference measurement).
Reward card rarity weights after Phase 04: common 3 / uncommon 1.2 / rare 0.45 (normal fights); elite and boss use the context weights from `data/enemies/storage_halls.json` (common 2 / uncommon 2 / rare 1).

## 5. Canonical values and deviations

**No canonical value was changed.** Canonical numbers asserted by unit tests (`tests/unit/phase04.test.js`): enemy HP (Doll 34, Caterpillar 42, Duck 36, Bear 52, Mimic 44, Captain 86, Tin Recruit 14, Keeper 220, Tinling 12, Blockling 18, Plush 16), Captain 8 Block / Command 12 / cap 2, Keeper 15 Block / phase 2 at ≤50% / Collection 0–6 / cap 2, all four Keeper part numbers and broken/removed effects, Perfect Order 20 (16 with broken Making Core), Reassemble +3/+1 cd 3, Support Absorb cd 2, Safe Room 20%, boss reward 3 cards + 2 Mechanism + 1 Wood + 1 Ornament.

Authored (non-canonical, GDD gives no number) values tuned in Phase 04 from the simulation:

| Item | Phase 04 value | Why |
|---|---|---|
| Tailor max HP | 72 → **80** | GDD Ek B lists no canonical Tailor HP; with 6–8 fights + elite + boss per biome, 72 HP made full runs fail before the boss for every strategy (0% completion in the first audit) |
| Patched Rabbit nibble / hop | 6 · 3×2 | early-fight pressure aligned with the new early templates |
| Wooden Sentry thrust / rattle | 8 · 5 | — |
| Tin Mouse gnaw | 4 | triple-mouse late template was the top killer |
| Button-Eyed Doll needle / unpick | 3×2 · 5 | — |
| Block Caterpillar headbutt / curl-up block | 9 · 10 | — |
| Wind-up Duck release / peck | 13 · 6 | wind-up telegraph pays off without one-shotting |
| Plush Bear maul / hug | 11 · 7 | — |
| Toy Box Mimic bite / barrage / creak taut | 11 · 2×3 · 1 | — |
| Toy Captain saber / Command cd / summon cd / Parade Guard | 7 · 4 · 5 · 6 every 3rd turn | Command damage stays canonical 12 |
| Keeper claw / stomp / sweep / Prepare block | 9 · 7 · 3×3 · 6 | Perfect Order Execute keeps the canonical 20 |
| New Tailor cards | Stuffing Salve, Reinforced Seam, Shearing Flurry, Pull Taut, Frayed Edge | give part-focused and defensive decks real options (card pool 29 → 34 collectible) |

## 6. Findings (honest)

1. **Defensive/Balanced and Body Rush are the most reliable full-run strategies** (59.0% and 53.0% completion; Defensive wins the Keeper more often once it gets there, 79.7% vs 66.2%, Body Rush reaches the boss more often, 80.0% vs 74.0%). Part-focused bots (39.0% / 31.0%) and the hybrid (35.0%) finish less often, mostly because they spend more turns per fight and lose more runs before or at the Toy Captain.
2. **Salvage pays in materials, not survival:** Selective Dismantle removes 10.15 parts and gets 26.75 Intact materials per run vs 13.48 for Body Rush. Pristine stays at 0 for the bots (requires removing an Exposed, never-broken part — the bots do not plan Expose → Dismantle).
3. **Boss fights are long for the Defensive (37.5 turns) and Dismantle bots;** the Keeper is beaten 58 times body-only vs 1 part-focused by Defensive, while Dismantle wins are all part-focused (29).
4. **The elite is the main wall for the Adaptive Hybrid bot** (40 of its defeats). Command (12 + immediate recruit attacks) punishes slow fights.
5. Every normal template is beaten by every strategy most of the time: early 100%, mid ≥97%, late 72.2%–100.0% win rate (weakest: sh_l02 for Selective Dismantle). Losses come from accumulated HP attrition, which is the intended roguelite pressure.
6. The Satchel is ~full at the end of a run for every strategy (crafting/upgrades arrive in Phase 05), so late salvage is often left pending.

## 7. Isolated encounter matrix (fresh HP, starter deck)

Greedy bots through GameController, 40 seeds per encounter, full HP, deck = Tailor starter (+ salvage kit variant). Time = turns/actions; wall-clock not simulated.

#### starter

| Strategy | Encounter | Tier | Win | Avg turns | Avg HP lost |
|---|---|---|---|---|---|
| body_rush | sh_e01 | early | 100% | 4.53 | -7.2 |
| body_rush | sh_e02 | early | 100% | 5.03 | -3.13 |
| body_rush | sh_e03 | early | 100% | 6.58 | -4.17 |
| body_rush | sh_m01 | mid | 100% | 8.1 | 0.1 |
| body_rush | sh_m02 | mid | 100% | 8.95 | -0.1 |
| body_rush | sh_l01 | late | 100% | 12.32 | 14.57 |
| body_rush | sh_l02 | late | 100% | 14.55 | 24.93 |
| body_rush | sh_e04 | early | 100% | 4.2 | -5.85 |
| body_rush | sh_e05 | early | 100% | 4.72 | -5.03 |
| body_rush | sh_m03 | mid | 100% | 5.88 | -5.8 |
| body_rush | sh_m04 | mid | 100% | 5.5 | -5.2 |
| body_rush | sh_m05 | mid | 100% | 8.63 | 3.25 |
| body_rush | sh_m06 | mid | 100% | 10.75 | 11 |
| body_rush | sh_l03 | late | 100% | 13.9 | 7.17 |
| body_rush | sh_l04 | late | 100% | 12.8 | 17.15 |
| body_rush | sh_l05 | late | 100% | 12.57 | 17 |
| part_break | sh_e01 | early | 100% | 6.72 | -7.55 |
| part_break | sh_e02 | early | 100% | 7.55 | -4.25 |
| part_break | sh_e03 | early | 100% | 11.68 | -5.3 |
| part_break | sh_m01 | mid | 100% | 12.6 | -2.1 |
| part_break | sh_m02 | mid | 100% | 13.95 | -0.9 |
| part_break | sh_l01 | late | 100% | 20.5 | 17.52 |
| part_break | sh_l02 | late | 100% | 23.75 | 27.38 |
| part_break | sh_e04 | early | 100% | 6.55 | -4.83 |
| part_break | sh_e05 | early | 100% | 8.18 | -6.25 |
| part_break | sh_m03 | mid | 100% | 9.9 | -5.28 |
| part_break | sh_m04 | mid | 100% | 9.45 | -6.1 |
| part_break | sh_m05 | mid | 100% | 13.28 | 4.85 |
| part_break | sh_m06 | mid | 100% | 17.02 | 7.15 |
| part_break | sh_l03 | late | 100% | 19.75 | 17.88 |
| part_break | sh_l04 | late | 100% | 20.25 | 19.5 |
| part_break | sh_l05 | late | 100% | 18.18 | 9.03 |
| dismantle | sh_e01 | early | 100% | 5.25 | -7.3 |
| dismantle | sh_e02 | early | 100% | 6.5 | -2.08 |
| dismantle | sh_e03 | early | 100% | 7.58 | -3.67 |
| dismantle | sh_m01 | mid | 100% | 10.22 | 0.8 |
| dismantle | sh_m02 | mid | 100% | 10.55 | 1.5 |
| dismantle | sh_l01 | late | 100% | 16.23 | 20.52 |
| dismantle | sh_l02 | late | 100% | 18.88 | 34.38 |
| dismantle | sh_e04 | early | 100% | 4.9 | -4.53 |
| dismantle | sh_e05 | early | 100% | 5.92 | -4.8 |
| dismantle | sh_m03 | mid | 100% | 6.38 | -5.55 |
| dismantle | sh_m04 | mid | 100% | 6.53 | -6.65 |
| dismantle | sh_m05 | mid | 100% | 10.88 | 5.67 |
| dismantle | sh_m06 | mid | 100% | 14.63 | 21.52 |
| dismantle | sh_l03 | late | 100% | 17.77 | 16.7 |
| dismantle | sh_l04 | late | 100% | 17.2 | 36 |
| dismantle | sh_l05 | late | 100% | 14.78 | 15 |

#### starter+salvage_kit

| Strategy | Encounter | Tier | Win | Avg turns | Avg HP lost |
|---|---|---|---|---|---|
| body_rush | sh_e01 | early | 100% | 4.17 | -5.6 |
| body_rush | sh_e02 | early | 100% | 5.47 | -1.6 |
| body_rush | sh_e03 | early | 100% | 6.67 | -1.07 |
| body_rush | sh_m01 | mid | 100% | 8.2 | 3.67 |
| body_rush | sh_m02 | mid | 100% | 9.03 | 5.08 |
| body_rush | sh_l01 | late | 100% | 11.88 | 22.4 |
| body_rush | sh_l02 | late | 100% | 14.3 | 34.83 |
| body_rush | sh_e04 | early | 100% | 4.6 | -5.1 |
| body_rush | sh_e05 | early | 100% | 5.25 | -2.92 |
| body_rush | sh_m03 | mid | 100% | 6.45 | -2.7 |
| body_rush | sh_m04 | mid | 100% | 6.25 | -3.58 |
| body_rush | sh_m05 | mid | 100% | 8.78 | 5.88 |
| body_rush | sh_m06 | mid | 100% | 9.8 | 16.32 |
| body_rush | sh_l03 | late | 100% | 15.35 | 17.55 |
| body_rush | sh_l04 | late | 100% | 12.55 | 25.15 |
| body_rush | sh_l05 | late | 100% | 12.53 | 27.2 |
| part_break | sh_e01 | early | 100% | 6.13 | -5.97 |
| part_break | sh_e02 | early | 100% | 7.25 | -3.55 |
| part_break | sh_e03 | early | 100% | 10.57 | -2.38 |
| part_break | sh_m01 | mid | 100% | 11.8 | 3.13 |
| part_break | sh_m02 | mid | 100% | 12.6 | 5.22 |
| part_break | sh_l01 | late | 100% | 18.48 | 24.02 |
| part_break | sh_l02 | late | 100% | 20.75 | 35.15 |
| part_break | sh_e04 | early | 100% | 6.05 | -4.9 |
| part_break | sh_e05 | early | 100% | 7.05 | -5.28 |
| part_break | sh_m03 | mid | 100% | 8.82 | -2.95 |
| part_break | sh_m04 | mid | 100% | 8.2 | -5.03 |
| part_break | sh_m05 | mid | 100% | 12.82 | 5.72 |
| part_break | sh_m06 | mid | 100% | 14.32 | 8.4 |
| part_break | sh_l03 | late | 100% | 17.07 | 23.52 |
| part_break | sh_l04 | late | 100% | 17.7 | 24.52 |
| part_break | sh_l05 | late | 100% | 16.07 | 13.75 |
| dismantle | sh_e01 | early | 100% | 5.2 | -6.53 |
| dismantle | sh_e02 | early | 100% | 8.93 | 1.98 |
| dismantle | sh_e03 | early | 100% | 8.63 | -2 |
| dismantle | sh_m01 | mid | 100% | 10.75 | 1.05 |
| dismantle | sh_m02 | mid | 100% | 13.1 | 8.3 |
| dismantle | sh_l01 | late | 100% | 16.75 | 25.77 |
| dismantle | sh_l02 | late | 98% | 22.62 | 40.59 |
| dismantle | sh_e04 | early | 100% | 5.42 | -2.52 |
| dismantle | sh_e05 | early | 100% | 6.53 | -4.13 |
| dismantle | sh_m03 | mid | 100% | 7.53 | -1.57 |
| dismantle | sh_m04 | mid | 100% | 7.42 | -5.8 |
| dismantle | sh_m05 | mid | 100% | 11.28 | 8.93 |
| dismantle | sh_m06 | mid | 100% | 14.25 | 25.4 |
| dismantle | sh_l03 | late | 100% | 18 | 26.6 |
| dismantle | sh_l04 | late | 85% | 16.71 | 47.21 |
| dismantle | sh_l05 | late | 90% | 19.44 | 28.89 |

