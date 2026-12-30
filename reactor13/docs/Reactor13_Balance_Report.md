# Reactor 13 balance report

These are scripted policies, not human players. No human playtest has been run. The rates say how the numbers behave, not how hard the game feels.

## Reproduce
```
npm run simulate -- --seeds 100 --tech none,build --csv docs/Reactor13_Balance_Results.csv
node scripts/balance-report.mjs
```
10,800 runs: 18 contracts, 3 policies, 2 blueprint setups, seeds 1000-1099. The simulator drives the shipped command reducer and solver (`scripts/policies.mjs`), so a bot can only do what a player can do. The result is identical on every run.

- **GREEDY** takes the most Energy, buys output first, vents only when it must.
- **SAFE** keeps Heat low, buys cooling and protection first, upgrades tiers late.
- **COMBO** scores resonances, Heat and Energy together, and uses Hold, Trim and Overdrive.
- Setup `none` owns no blueprint. Setup `build` spends only the first-clear points earned before that contract, on Generation and Resilience first.

## Result against the GDD target bands
| GDD 12.2 target | GREEDY | SAFE | COMBO | Met? |
|---|---|---|---|---|
| C1A at least 90% | 100-100% | 100-100% | 100-100% | yes |
| Standard contracts 70-90% | 99-100% | 70-100% | 100-100% | SAFE on 9 of 11 (C1B 100% and C6A 94% are above); GREEDY and COMBO are above the band |
| Challenge contracts (C) 55-80% | 100-100% | 60-91% | 100-100% | SAFE yes except C1C; GREEDY and COMBO are above the band |

The bands are **not** met for GREEDY and COMBO. Both read the exact preview of every gate, never misjudge a price, and have up to 48 pulses. Raising targets until they fail would put SAFE, the policy closest to a careful beginner, far below the band. The targets were therefore tuned around SAFE. Skill shows in the medal instead: without blueprints COMBO takes Gold on 76-100% of runs and SAFE on 27-82%.

With a career build every policy wins 95-100%. Blueprints are optional help, and they do remove most of the risk. COMBO takes at least as many Gold medals as GREEDY on every contract, so engaging with resonances pays. GREEDY is faster but ends late contracts at about half Integrity.

## What changed and why
The first simulation used the GDD numbers (60 seeds, no blueprints, `docs/balance-before-tuning.csv`). Nearly every contract was won at its minimum pulse count with a Gold medal, so upgrades and cooling did not matter.

| Value | GDD | Shipped | Reason |
|---|---|---|---|
| Tier upgrade base price | 25 | 40 | First tier arrived on pulse 3-4; the GDD asks for 4-9 |
| Tier upgrade growth | 1.30 | 1.60 | Later tiers were bought back to back |
| Contract heat | 0 implied | 0 to 6 per pulse, see below | Cooling had no value while passive cooling won every time |
| Energy targets | initial hypotheses | see below | Set to about 0.80 / 0.88 / 0.94 of the median SAFE total at the pulse limit for slots A / B / C |

| Contract | GDD target | Shipped target | Heat per pulse | SAFE win rate before / after | SAFE median pulses before / after | GREEDY first tier before / after |
|---|---|---|---|---|---|---|
| C1A | 100 | 350 | +0 | 100% / 100% | 9 / 18 | 3 / 6 |
| C1B | 180 | 750 | +1 | 100% / 100% | 11 / 24 | 4 / 6 |
| C1C | 350 | 1,200 | +2 | 100% / 91% | 14 / 30 | 3 / 6 |
| C2A | 240 | 1,900 | +2 | 100% / 82% | 13 / 28 | 3 / 6 |
| C2B | 500 | 3,200 | +3 | 100% / 70% | 15 / 33 | 3 / 6 |
| C2C | 900 | 4,000 | +3 | 100% / 60% | 16 / 35 | 3 / 6 |
| C3A | 1,800 | 15,000 | +3 | 100% / 90% | 13 / 30 | 6 / 7 |
| C3B | 3,300 | 18,500 | +4 | 98% / 73% | 15 / 34 | 4 / 6 |
| C3C | 5,600 | 25,000 | +4 | 100% / 64% | 16 / 39 | 3 / 6 |
| C4A | 7,000 | 72,000 | +4 | 100% / 87% | 15 / 32 | 4 / 7 |
| C4B | 14,000 | 130,000 | +4 | 98% / 78% | 15 / 36 | 4 / 5 |
| C4C | 27,000 | 165,000 | +5 | 100% / 74% | 17 / 40 | 4 / 6 |
| C5A | 42,000 | 800,000 | +4 | 100% / 87% | 14 / 34 | 3 / 6 |
| C5B | 80,000 | 1,050,000 | +5 | 100% / 80% | 16 / 39 | 3 / 6 |
| C5C | 150,000 | 1,150,000 | +5 | 100% / 68% | 18 / 43 | 5 / 7 |
| C6A | 300,000 | 44,000,000 | +5 | 100% / 94% | 16 / 36 | 7 / 8 |
| C6B | 700,000 | 62,000,000 | +5 | 100% / 82% | 19 / 42 | 4 / 6 |
| C6C | 1,500,000 | 62,000,000 | +6 | 100% / 74% | 20 / 47 | 5 / 7 |

## Known balance limits
- SAFE buys its first tier on pulse 12-17, later than the 4-9 the GDD asks of a competent route. GREEDY and COMBO buy it on pulse 5-8.
- Every loss in these runs is the pulse limit, nearly always with Energy short. No bot died from Integrity, because they always see an overload coming. The losing path itself is covered by tests P04 and U11.
- Targets rise faster between chapters than the GDD table. They follow the shipped tier multipliers (up to x150,000), which the GDD also defines.

## Without blueprints
| Contract | Policy | Seeds | Wins | Rate | Median pulses (wins) | Median E | Peak E | Median Integrity | Peak Heat | Overloads per run | First buy / tier (pulse) | Median tier | Gold | Main failure | Shortfall | Note |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| C1A | GREEDY | 100 | 100 | 100% | 12 | 379 | 430 | 100 | 81 | 0 | 4 / 6 | 2 | 68 | - | - | - |
| C1A | SAFE | 100 | 100 | 100% | 18 | 377 | 440 | 100 | 64 | 0 | 2 / 12 | 2 | 39 | - | - | late tier |
| C1A | COMBO | 100 | 100 | 100% | 12 | 379 | 430 | 100 | 72 | 0 | 4 / 6 | 2 | 76 | - | - | - |
| C1B | GREEDY | 100 | 100 | 100% | 17 | 790 | 870 | 100 | 101 | 0 | 4 / 6 | 2 | 73 | - | - | - |
| C1B | SAFE | 100 | 100 | 100% | 24 | 790 | 869 | 100 | 63 | 0 | 2 / 13 | 2 | 48 | - | - | late tier |
| C1B | COMBO | 100 | 100 | 100% | 17 | 789 | 866 | 100 | 81 | 0 | 4 / 6 | 2 | 76 | - | - | - |
| C1C | GREEDY | 100 | 100 | 100% | 23 | 1,242 | 1,316 | 92 | 107 | 0.8 | 4 / 6 | 2 | 68 | - | - | - |
| C1C | SAFE | 100 | 91 | 91% | 30 | 1,236 | 1,310 | 100 | 68 | 0 | 2 / 13 | 2 | 45 | pulse limit (9) | energy (9) | late tier |
| C1C | COMBO | 100 | 100 | 100% | 23 | 1,243 | 1,319 | 100 | 87 | 0 | 4 / 6 | 2 | 83 | - | - | - |
| C2A | GREEDY | 100 | 100 | 100% | 18 | 2,102 | 2,459 | 100 | 105 | 0.2 | 4 / 6 | 3 | 76 | - | - | - |
| C2A | SAFE | 100 | 82 | 82% | 28 | 2,019 | 2,373 | 100 | 68 | 0 | 2 / 13 | 3 | 42 | pulse limit (18) | energy (18) | late tier |
| C2A | COMBO | 100 | 100 | 100% | 19 | 2,111 | 2,547 | 100 | 88 | 0 | 4 / 6 | 3 | 81 | - | - | - |
| C2B | GREEDY | 100 | 100 | 100% | 22 | 3,371 | 4,743 | 90 | 112 | 1.3 | 4 / 6 | 3 | 58 | - | - | - |
| C2B | SAFE | 100 | 70 | 70% | 33 | 3,320 | 4,003 | 100 | 67 | 0 | 2 / 13 | 3 | 44 | pulse limit (30) | energy (26) | late tier |
| C2B | COMBO | 100 | 100 | 100% | 23 | 3,381 | 3,890 | 100 | 92 | 0 | 4 / 6 | 3 | 84 | - | - | - |
| C2C | GREEDY | 100 | 100 | 100% | 24 | 4,166 | 4,521 | 84 | 110 | 1.6 | 4 / 6 | 3 | 70 | - | - | - |
| C2C | SAFE | 100 | 60 | 60% | 35 | 4,053 | 4,476 | 100 | 69 | 0 | 2 / 13 | 3 | 46 | pulse limit (40) | energy (40) | late tier |
| C2C | COMBO | 100 | 100 | 100% | 25 | 4,124 | 4,559 | 98 | 91 | 0 | 4 / 5 | 3 | 86 | - | - | - |
| C3A | GREEDY | 100 | 100 | 100% | 20 | 16,319 | 18,514 | 85 | 114 | 1.5 | 1 / 7 | 4 | 59 | - | - | - |
| C3A | SAFE | 100 | 90 | 90% | 30 | 15,667 | 17,403 | 100 | 71 | 0 | 1 / 12 | 4 | 42 | pulse limit (10) | energy (10) | late tier |
| C3A | COMBO | 100 | 100 | 100% | 23 | 15,844 | 18,549 | 98 | 87 | 0 | 1 / 7 | 4 | 97 | - | - | no pressure |
| C3B | GREEDY | 100 | 99 | 99% | 21 | 19,576 | 45,341 | 72 | 115 | 3.2 | 4 / 6 | 4 | 70 | pulse limit (1) | resonances (1) | - |
| C3B | SAFE | 100 | 73 | 73% | 34 | 18,986 | 20,497 | 98 | 72 | 0 | 2 / 13 | 4 | 47 | pulse limit (27) | energy (27) | late tier |
| C3B | COMBO | 100 | 100 | 100% | 24 | 19,395 | 22,027 | 96 | 90 | 0 | 4 / 5 | 4 | 100 | - | - | no pressure |
| C3C | GREEDY | 100 | 100 | 100% | 23 | 26,095 | 28,419 | 58 | 117 | 4.7 | 4 / 6 | 4 | 41 | - | - | wins by absorbing overloads |
| C3C | SAFE | 100 | 64 | 64% | 39 | 25,308 | 27,172 | 100 | 73 | 0 | 2 / 13 | 4 | 41 | pulse limit (36) | energy (36) | late tier |
| C3C | COMBO | 100 | 100 | 100% | 27 | 25,876 | 28,145 | 96 | 90 | 0 | 4 / 5 | 4 | 100 | - | - | no pressure |
| C4A | GREEDY | 100 | 100 | 100% | 19 | 78,139 | 92,413 | 83 | 113 | 2.2 | 4 / 7 | 5 | 57 | - | - | - |
| C4A | SAFE | 100 | 87 | 87% | 32 | 75,146 | 82,541 | 100 | 71 | 0 | 2 / 15 | 5 | 40 | pulse limit (13) | energy (13) | late tier |
| C4A | COMBO | 100 | 100 | 100% | 22 | 76,720 | 88,793 | 100 | 101 | 0 | 4 / 7 | 5 | 95 | - | - | no pressure |
| C4B | GREEDY | 100 | 100 | 100% | 22 | 136,673 | 350,004 | 67 | 114 | 3.7 | 4 / 5 | 5 | 54 | - | - | - |
| C4B | SAFE | 100 | 78 | 78% | 36 | 133,113 | 144,191 | 100 | 71 | 0 | 2 / 13 | 5 | 59 | pulse limit (22) | energy (22) | late tier |
| C4B | COMBO | 100 | 100 | 100% | 25 | 135,829 | 151,932 | 98 | 92 | 0 | 4 / 5 | 5 | 100 | - | - | no pressure |
| C4C | GREEDY | 100 | 100 | 100% | 25 | 171,722 | 270,414 | 51 | 117 | 5.5 | 4 / 6 | 5 | 39 | - | - | wins by absorbing overloads |
| C4C | SAFE | 100 | 74 | 74% | 40 | 167,551 | 178,658 | 100 | 80 | 0 | 2 / 13 | 5 | 65 | pulse limit (26) | energy (26) | late tier |
| C4C | COMBO | 100 | 100 | 100% | 28 | 170,301 | 186,310 | 96 | 102 | 0 | 4 / 5 | 5 | 100 | - | - | no pressure |
| C5A | GREEDY | 100 | 100 | 100% | 21 | 852,490 | 1,262,630 | 67 | 117 | 3.4 | 4 / 6 | 6 | 38 | - | - | - |
| C5A | SAFE | 100 | 87 | 87% | 34 | 827,110 | 901,497 | 96 | 70 | 0 | 2 / 13 | 6 | 35 | pulse limit (13) | energy (13) | late tier |
| C5A | COMBO | 100 | 100 | 100% | 24 | 852,207 | 971,421 | 94 | 91 | 0 | 4 / 5 | 6 | 100 | - | - | no pressure |
| C5B | GREEDY | 100 | 100 | 100% | 24 | 1,093,780 | 1,675,589 | 57 | 117 | 5 | 4 / 6 | 6 | 37 | - | - | wins by absorbing overloads |
| C5B | SAFE | 100 | 80 | 80% | 39 | 1,069,321 | 1,149,981 | 100 | 82 | 0 | 2 / 13 | 6 | 52 | pulse limit (20) | energy (20) | late tier |
| C5B | COMBO | 100 | 100 | 100% | 27 | 1,086,273 | 1,204,342 | 98 | 101 | 0 | 4 / 5 | 6 | 100 | - | - | no pressure |
| C5C | GREEDY | 100 | 100 | 100% | 27 | 1,196,171 | 1,295,942 | 48 | 117 | 6 | 4 / 7 | 6 | 20 | - | - | wins by absorbing overloads |
| C5C | SAFE | 100 | 68 | 68% | 43 | 1,163,011 | 1,249,426 | 98 | 79 | 0 | 2 / 16 | 6 | 27 | pulse limit (32) | energy (32) | late tier |
| C5C | COMBO | 100 | 100 | 100% | 31 | 1,187,101 | 1,305,471 | 94 | 103 | 0 | 4 / 7 | 6 | 99 | - | - | no pressure |
| C6A | GREEDY | 100 | 100 | 100% | 25 | 46,560,385 | 52,535,345 | 58 | 115 | 4.9 | 1 / 8 | 8 | 27 | - | - | wins by absorbing overloads |
| C6A | SAFE | 100 | 94 | 94% | 36 | 45,801,264 | 49,938,170 | 100 | 82 | 0 | 1 / 13 | 8 | 68 | pulse limit (6) | energy (6) | late tier |
| C6A | COMBO | 100 | 100 | 100% | 28 | 46,185,460 | 53,260,982 | 96 | 102 | 0 | 1 / 8 | 8 | 99 | - | - | no pressure |
| C6B | GREEDY | 100 | 99 | 99% | 27 | 65,116,712 | 148,594,524 | 49 | 117 | 6.3 | 4 / 6 | 8 | 40 | pulse limit (1) | resonances (1) | wins by absorbing overloads |
| C6B | SAFE | 100 | 82 | 82% | 42 | 63,412,327 | 69,735,494 | 100 | 89 | 0 | 2 / 13 | 8 | 82 | pulse limit (18) | energy (17) | late tier |
| C6B | COMBO | 100 | 100 | 100% | 29 | 64,505,536 | 69,216,574 | 98 | 100 | 0 | 4 / 5 | 8 | 100 | - | - | no pressure |
| C6C | GREEDY | 100 | 100 | 100% | 29 | 64,878,537 | 70,858,562 | 46 | 118 | 7.6 | 4 / 7 | 8 | 10 | - | - | wins by absorbing overloads |
| C6C | SAFE | 100 | 74 | 74% | 47 | 63,185,811 | 67,675,462 | 100 | 88 | 0 | 2 / 17 | 8 | 58 | pulse limit (26) | energy (26) | late tier |
| C6C | COMBO | 100 | 100 | 100% | 34 | 63,996,175 | 70,917,901 | 98 | 108 | 0.1 | 4 / 7 | 8 | 100 | - | - | no pressure |

## Representative career build
| Contract | Policy | Seeds | Wins | Rate | Median pulses (wins) | Median E | Peak E | Median Integrity | Peak Heat | Overloads per run | First buy / tier (pulse) | Median tier | Gold | Main failure | Shortfall | Note |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| C1A | GREEDY | 100 | 100 | 100% | 12 | 379 | 430 | 100 | 81 | 0 | 4 / 6 | 2 | 68 | - | - | - |
| C1A | SAFE | 100 | 100 | 100% | 18 | 377 | 440 | 100 | 64 | 0 | 2 / 12 | 2 | 39 | - | - | late tier |
| C1A | COMBO | 100 | 100 | 100% | 12 | 379 | 430 | 100 | 72 | 0 | 4 / 6 | 2 | 76 | - | - | - |
| C1B | GREEDY | 100 | 100 | 100% | 17 | 792 | 870 | 100 | 101 | 0 | 4 / 6 | 2 | 73 | - | - | - |
| C1B | SAFE | 100 | 100 | 100% | 24 | 787 | 867 | 100 | 63 | 0 | 2 / 13 | 2 | 47 | - | - | late tier |
| C1B | COMBO | 100 | 100 | 100% | 17 | 791 | 867 | 100 | 81 | 0 | 4 / 6 | 2 | 76 | - | - | - |
| C1C | GREEDY | 100 | 100 | 100% | 21 | 1,241 | 1,321 | 92 | 108 | 0.7 | 4 / 5 | 2 | 77 | - | - | - |
| C1C | SAFE | 100 | 100 | 100% | 28 | 1,240 | 1,311 | 100 | 65 | 0 | 1 / 11 | 2 | 58 | - | - | late tier |
| C1C | COMBO | 100 | 100 | 100% | 21 | 1,248 | 1,316 | 100 | 88 | 0 | 4 / 5 | 2 | 86 | - | - | - |
| C2A | GREEDY | 100 | 100 | 100% | 16 | 2,051 | 2,490 | 100 | 104 | 0.1 | 4 / 5 | 3 | 80 | - | - | - |
| C2A | SAFE | 100 | 100 | 100% | 26 | 2,055 | 2,397 | 100 | 64 | 0 | 2 / 11 | 3 | 58 | - | - | late tier |
| C2A | COMBO | 100 | 100 | 100% | 17 | 2,081 | 2,660 | 100 | 84 | 0 | 4 / 5 | 3 | 86 | - | - | - |
| C2B | GREEDY | 100 | 100 | 100% | 21 | 3,419 | 4,997 | 92 | 110 | 0.9 | 4 / 5 | 3 | 73 | - | - | - |
| C2B | SAFE | 100 | 99 | 99% | 30 | 3,377 | 4,981 | 100 | 67 | 0 | 1 / 11 | 3 | 53 | pulse limit (1) | reserve (1) | late tier |
| C2B | COMBO | 100 | 100 | 100% | 22 | 3,404 | 3,768 | 100 | 92 | 0 | 4 / 5 | 3 | 86 | - | - | - |
| C2C | GREEDY | 100 | 100 | 100% | 23 | 4,142 | 4,590 | 88 | 110 | 1.3 | 4 / 5 | 3 | 78 | - | - | - |
| C2C | SAFE | 100 | 95 | 95% | 33 | 4,152 | 4,478 | 100 | 69 | 0 | 1 / 11 | 3 | 61 | pulse limit (5) | energy (5) | late tier |
| C2C | COMBO | 100 | 100 | 100% | 23 | 4,206 | 4,767 | 98 | 91 | 0 | 4 / 5 | 3 | 88 | - | - | - |
| C3A | GREEDY | 100 | 100 | 100% | 17 | 16,074 | 18,620 | 92 | 111 | 0.9 | 1 / 6 | 4 | 75 | - | - | - |
| C3A | SAFE | 100 | 100 | 100% | 26 | 15,999 | 17,685 | 100 | 67 | 0 | 1 / 10 | 4 | 60 | - | - | late tier |
| C3A | COMBO | 100 | 100 | 100% | 20 | 16,074 | 18,327 | 98 | 87 | 0 | 1 / 6 | 4 | 99 | - | - | no pressure |
| C3B | GREEDY | 100 | 99 | 99% | 18 | 19,839 | 54,101 | 79 | 115 | 2.6 | 4 / 4 | 4 | 86 | pulse limit (1) | resonances (1) | - |
| C3B | SAFE | 100 | 99 | 99% | 30 | 19,347 | 28,437 | 99 | 80 | 0 | 2 / 11 | 4 | 81 | pulse limit (1) | resonances (1) | late tier |
| C3B | COMBO | 100 | 100 | 100% | 21 | 19,642 | 22,125 | 99 | 90 | 0 | 3 / 4 | 4 | 100 | - | - | no pressure |
| C3C | GREEDY | 100 | 100 | 100% | 21 | 26,253 | 28,897 | 66 | 117 | 3.7 | 4 / 4 | 4 | 56 | - | - | - |
| C3C | SAFE | 100 | 100 | 100% | 34 | 25,732 | 27,263 | 100 | 68 | 0 | 1 / 11 | 4 | 71 | - | - | late tier |
| C3C | COMBO | 100 | 100 | 100% | 24 | 26,176 | 29,008 | 99 | 89 | 0 | 4 / 4 | 4 | 99 | - | - | no pressure |
| C4A | GREEDY | 100 | 100 | 100% | 17 | 79,876 | 115,007 | 90 | 115 | 1.5 | 4 / 6 | 5 | 70 | - | - | - |
| C4A | SAFE | 100 | 100 | 100% | 28 | 76,675 | 87,327 | 100 | 71 | 0 | 2 / 12 | 5 | 59 | - | - | late tier |
| C4A | COMBO | 100 | 100 | 100% | 19 | 77,285 | 94,433 | 100 | 93 | 0 | 4 / 5 | 5 | 97 | - | - | no pressure |
| C4B | GREEDY | 100 | 99 | 99% | 17 | 136,518 | 461,984 | 88 | 116 | 2.4 | 3 / 4 | 5 | 73 | pulse limit (1) | trims (1) | - |
| C4B | SAFE | 100 | 99 | 99% | 27 | 135,009 | 259,030 | 105 | 69 | 0 | 1 / 8 | 5 | 72 | pulse limit (1) | trims (1) | - |
| C4B | COMBO | 100 | 100 | 100% | 19 | 136,587 | 155,022 | 105 | 87 | 0 | 3 / 3 | 5 | 100 | - | - | no pressure |
| C4C | GREEDY | 100 | 100 | 100% | 18 | 178,009 | 433,033 | 78 | 116 | 3.5 | 3 / 3 | 5 | 84 | - | - | - |
| C4C | SAFE | 100 | 100 | 100% | 28 | 171,552 | 238,781 | 105 | 71 | 0 | 1 / 8 | 5 | 100 | - | - | no pressure |
| C4C | COMBO | 100 | 100 | 100% | 20 | 172,884 | 187,516 | 104 | 88 | 0 | 3 / 3 | 5 | 100 | - | - | no pressure |
| C5A | GREEDY | 100 | 100 | 100% | 15 | 927,831 | 1,403,032 | 91 | 113 | 1.2 | 3 / 3 | 6 | 84 | - | - | - |
| C5A | SAFE | 100 | 100 | 100% | 23 | 844,603 | 922,939 | 104 | 63 | 0 | 1 / 7 | 6 | 66 | - | - | - |
| C5A | COMBO | 100 | 100 | 100% | 17 | 885,292 | 1,017,081 | 99 | 82 | 0 | 3 / 3 | 6 | 99 | - | - | no pressure |
| C5B | GREEDY | 100 | 100 | 100% | 17 | 1,113,542 | 1,509,572 | 86 | 114 | 2.4 | 3 / 3 | 6 | 84 | - | - | - |
| C5B | SAFE | 100 | 100 | 100% | 26 | 1,106,016 | 1,180,221 | 105 | 65 | 0 | 1 / 7 | 6 | 81 | - | - | - |
| C5B | COMBO | 100 | 100 | 100% | 19 | 1,101,284 | 1,213,359 | 104 | 89 | 0 | 3 / 3 | 6 | 100 | - | - | no pressure |
| C5C | GREEDY | 100 | 100 | 100% | 19 | 1,212,251 | 1,362,834 | 78 | 116 | 3 | 3 / 4 | 6 | 70 | - | - | - |
| C5C | SAFE | 100 | 100 | 100% | 30 | 1,186,203 | 1,267,349 | 104 | 69 | 0 | 1 / 9 | 6 | 78 | - | - | - |
| C5C | COMBO | 100 | 100 | 100% | 22 | 1,210,015 | 1,342,771 | 102 | 87 | 0 | 3 / 4 | 6 | 100 | - | - | no pressure |
| C6A | GREEDY | 100 | 100 | 100% | 18 | 48,057,810 | 57,830,006 | 87 | 112 | 2.2 | 1 / 6 | 8 | 82 | - | - | - |
| C6A | SAFE | 100 | 100 | 100% | 25 | 46,916,437 | 51,284,424 | 105 | 68 | 0 | 1 / 8 | 8 | 79 | - | - | - |
| C6A | COMBO | 100 | 100 | 100% | 20 | 47,172,352 | 55,534,765 | 105 | 91 | 0 | 1 / 6 | 8 | 100 | - | - | no pressure |
| C6B | GREEDY | 100 | 99 | 99% | 20 | 72,907,250 | 218,050,000 | 73 | 116 | 3.8 | 3 / 3 | 8 | 82 | pulse limit (1) | resonances (1) | - |
| C6B | SAFE | 100 | 99 | 99% | 29 | 65,342,825 | 141,562,150 | 105 | 67 | 0 | 1 / 7 | 8 | 99 | pulse limit (1) | resonances (1) | - |
| C6B | COMBO | 100 | 100 | 100% | 21 | 64,747,000 | 72,473,325 | 105 | 86 | 0 | 3 / 3 | 8 | 100 | - | - | no pressure |
| C6C | GREEDY | 100 | 100 | 100% | 21 | 65,739,750 | 81,122,450 | 71 | 117 | 4 | 3 / 4 | 8 | 72 | - | - | wins by absorbing overloads |
| C6C | SAFE | 100 | 100 | 100% | 32 | 64,258,875 | 68,940,500 | 105 | 69 | 0 | 1 / 10 | 8 | 90 | - | - | late tier |
| C6C | COMBO | 100 | 100 | 100% | 24 | 65,171,425 | 73,149,600 | 104 | 90 | 0 | 3 / 4 | 8 | 99 | - | - | no pressure |
