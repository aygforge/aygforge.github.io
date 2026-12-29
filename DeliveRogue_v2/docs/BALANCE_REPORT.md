# Balance report

Simulated on 2026-12-29. **All results come from bots, not people.** 1254 separate runs plus 7 campaigns, 0 timeouts.

## Summary

- Episode 1 is won by 97 % of novice runs. Target 70–90 %.
- Episode 12, the first main boss, is won by 73 % of intermediate runs. Target 35–65 %.
- Middle episodes for the intermediate bot: EP6 100 %, EP24 73 %, EP60 47 %, EP120 80 %. Target 50–75 %.
- Novice campaigns needed 26, 30, 33, 37 runs to finish the first 24 episodes (four seeds); the other bots finished all 120.
- Episode 60 is a wall for the novice bot: 3 % won. A weak player must upgrade more or lower the risk there.
- The targets are hypotheses from the design document. Only play sessions with people can confirm them.

## Method

1. Bots play the campaign from an empty save. They collect rewards and buy upgrades like a careful player. This gives realistic equipment for every episode.
2. For each cell, 30 new runs start from the save that fits the episode, with fresh seeds and rotating weapons and couriers.
3. The game code is the shipping simulation at 60 steps per second. Bots have no invulnerability and see only what is on the field.

| Bot | Behaviour |
|---|---|
| novice | Reacts late, often fails to dodge, walks too much, picks cards at random |
| intermediate | Dodges most attacks, stops to shoot, picks sensible cards |
| expert | Reacts fast, plans builds and evolutions |

Repeat with `node tools/balance.mjs 30 && node tools/balance-report.mjs`. Raw data: `reports/balance.json`.

## Clear rate and run shape

The range is the 95 % interval; with 30 runs it is wide.

| Episode | Bot | Won % | Range | Median s | Damage taken / max health | Cards | Evolutions | First card s | Boss fight s | Tips |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | novice | 97 | 83–99 | 169 | 0.42 | 6.1 | 0.0 | 19 | – | 300 |
| 1 | intermediate | 100 | 89–100 | 157 | 0.33 | 6.2 | 0.1 | 17 | – | 325 |
| 1 | expert | 100 | 89–100 | 151 | 0.25 | 6.5 | 0.5 | 18 | – | 338 |
| 6 | novice | 53 | 36–70 | 227 | 0.90 | 7.1 | 0.0 | 17 | 31 | 398 |
| 6 | intermediate | 100 | 89–100 | 217 | 0.47 | 7.4 | 0.3 | 19 | 31 | 500 |
| 6 | expert | 100 | 89–100 | 237 | 0.51 | 8.2 | 1.1 | 19 | 34 | 499 |
| 12 | novice | 33 | 19–51 | 395 | 1.09 | 9.3 | 0.2 | 23 | 62 | 753 |
| 12 | intermediate | 73 | 56–86 | 394 | 0.73 | 10.4 | 0.6 | 20 | 49 | 989 |
| 12 | expert | 90 | 74–97 | 351 | 0.60 | 11.3 | 1.4 | 23 | 38 | 1068 |
| 24 | novice | 50 | 33–67 | 347 | 0.94 | 9.3 | 0.2 | 17 | 52 | 742 |
| 24 | intermediate | 73 | 56–86 | 330 | 0.68 | 10.2 | 0.7 | 18 | 45 | 900 |
| 24 | expert | 73 | 56–86 | 331 | 0.64 | 11.2 | 1.5 | 17 | 38 | 955 |
| 60 | novice | 3 | 1–17 | 261 | 1.09 | 8.2 | 0.0 | 19 | 47 | 501 |
| 60 | intermediate | 47 | 30–64 | 309 | 0.93 | 10.1 | 0.5 | 16 | 43 | 810 |
| 60 | expert | 67 | 49–81 | 302 | 0.80 | 11.3 | 1.4 | 17 | 35 | 893 |
| 120 | novice | 60 | 42–75 | 421 | 0.92 | 11.0 | 0.2 | 21 | 50 | 925 |
| 120 | intermediate | 80 | 63–90 | 360 | 0.69 | 11.8 | 0.8 | 24 | 43 | 1134 |
| 120 | expert | 87 | 70–95 | 314 | 0.50 | 12.9 | 1.8 | 23 | 30 | 1187 |

Lost runs end, as a median, at 100 % of the waves. The median wave lasts 23 s, 95 % are under 48 s.

## Weapons

Episode 60, intermediate bot, same save, 48 runs each.

| Weapon | Damage | Shots/s | Range | Won % | Range | Median s |
|---|---|---|---|---|---|---|
| cans | 14.5 | 1.6 | 220 | 52 | 38–66 | 333 |
| pizza | 15 | 1.35 | 195 | 44 | 31–58 | 324 |
| hot_sauce | 11.3 | 1.65 | 205 | 29 | 18–43 | 335 |
| soda | 24 | 0.9 | 200 | 42 | 29–56 | 329 |
| baguette | 32 | 1.28 | 70 | 44 | 31–58 | 263 |
| spice | 9.5 | 1.35 | 170 | 54 | 40–67 | 309 |
| electric | 16.5 | 1.25 | 190 | 56 | 42–69 | 291 |
| drone | 12 | 1.65 | 205 | 31 | 20–45 | 374 |

## Couriers

Episode 60, intermediate bot, same save, 30 runs each.

| Courier | Health | Speed | Won % | Range | Median s |
|---|---|---|---|---|---|
| rookie | 110 | 112 | 43 | 27–61 | 355 |
| dash | 90 | 112 | 60 | 42–75 | 357 |
| atlas | 118 | 105 | 63 | 46–78 | 386 |
| ghost | 95 | 116 | 67 | 49–81 | 362 |
| spark | 105 | 108 | 50 | 33–67 | 320 |
| blitz | 100 | 115 | 73 | 56–86 | 299 |

No weapon dominates and none is useless, but the intervals overlap, so small differences mean nothing. Passives that need a matching build (Spark) look weaker here because every courier used cans.

## Contracts

Episode 24, intermediate bot, cans.

| Contract | Won | Won and fulfilled |
|---|---|---|
| standard | 20/30 | 20/30 |
| rush | 24/30 | 24/30 |
| dangerous | 18/30 | 18/30 |
| hazard | 19/30 | 19/30 |
| careful | 20/30 | 10/30 |

## Campaign pace

| Bot | Seed | Reached | Runs | Fighting hours | Item levels at EP 12 / 24 / 60 / 120 |
|---|---|---|---|---|---|
| novice | 14 | 24 | 26 | 2.0 | 12 / 15 / – / – |
| novice | 15 | 24 | 37 | 2.9 | 14 / 16 / – / – |
| novice | 16 | 24 | 30 | 2.3 | 12 / 15 / – / – |
| novice | 17 | 24 | 33 | 2.7 | 13 / 17 / – / – |
| intermediate | 12 | 120 | 121 | 7.8 | 12 / 15 / 20 / 30 |
| intermediate | 11 | 120 | 128 | 8.8 | 12 / 15 / 20 / 30 |
| expert | 13 | 120 | 122 | 7.7 | 11 / 14 / 23 / 30 |

Equipped items reach level 3 to 5 after the first run, so the first upgrades come at once. Hours count fighting only, without menus.

## Parameters

| Parameter | Value |
|---|---|
| Enemy health | (1 + 0.024 per episode in the restaurant + 0.066 per restaurant + 0.028 per wave) |
| Enemy damage | (1.12 + 0.015 + 0.038 + 0.012, same order) |
| Damage in episodes 1–6 | ×1.15, ×0.92, ×0.88, ×0.86, ×0.86, ×0.78 |
| Director `base` | 6 |
| Director `wave` | 0.25 |
| Director `local` | 0.08 |
| Director `rest` | 0.23 |
| Director `budgetMult` | 1.75 |
| Director `liveCap` | 28 |
| Director `minionCap` | 6 |
| Director `wavesSoft` | 32 |

The full before/after list is in `CHANGELOG.md`.

## Why it was tuned

| Pass | Episode 12 | 24 | 60 | 120 | Note |
|---|---|---|---|---|---|
| First formulas | 60 | 27 | 10 | 17 | Several weapons never won at EP 60 |
| Weapons up, scaling down | 93 | 87 | 50 | 83 | Too easy early |
| Scaling up again | 77 | 70 | 40 | 67 | |
| Weapons, Spark | 73 | 73 | 47 | 80 | Episode 6 was a wall for the novice bot: 27 % |
| Final | 73 | 73 | 47 | 80 | Table above |

Percentages are wins of the intermediate bot, 30 runs each.

## Limits

- Bots do not get tired, confused or bored. Whether the game feels fair and fun is untested.
- Ad and purchase pressure was not simulated; neither exists in this build.
- Nightmare, Endless, Rush Hour, Boss Rush and Daily were tested for function, not tuned by simulation.

## Telemetry to collect after launch (opt-in only)

- Clear rate on first and later tries per episode, and the wave where runs end
- Damage by source, picks and win rate per card, weapon and courier
- Time to first card, run length, share of quits during a run
- Upgrade level per episode, tips earned and spent
- Next-day return after the first loss at EP 12
