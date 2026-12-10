# DeliveRogue — Economy & Platform (Phase 12)

Single currency (coins). No energy, no premium currency, no forced ads. IAP only speeds progress up; max power is the same for everyone.
All numbers live in `src/data/economy.js` (NEW DESIGN values are marked there). Regenerate the tables below with `npm run econ:report`.

## Reward formula (master prompt §15)

`coins = round(base × (1 + first 0.5 + perf (2★ 0.15 | 3★ 0.30) + package + risk 0.10) × modeMul)`
plus separate items: kill bonus (capped at 10 % of base), economy skills, boss first clear, mastery goals, weekly event.
Nightmare `modeMul = 2`. The chapter base rises inside each district from the episode start value (E1 100 … E10 370) by +7 %/chapter, the district final ×1.9 (NEW DESIGN), rounded to 5.

**Fail:** consolation only with ≥ 30 % progress and ≥ 15 s played: `base × 15 % × progress`, and it decays on repeated fails of the same chapter (×1, ×0.5, ×0.25, then 0); XP decays the same way. A success resets the streak (anti fail-farming).

## Income vs. sinks (live config)

| Income source | Coins |
|---|---:|
| Campaign first clears (2★ avg, 120 chapters) | 64,985 |
| Boss first clears (10) | 8,700 |
| Episode star rewards (10 × 12/24/36) | 42,500 |
| Mastery goals (360 × 40) | 14,400 |
| = Campaign total (no ads, no IAP) | 130,585 |
| Nightmare first clears (×2) | 129,966 |
| One 3★ replay of every chapter | 51,216 |

| Sink | Coins |
|---|---:|
| Garage: 8 parts × 20 levels (growth ×1.20) | 181,087 |
| Skins (5) | 5,000 |
| Optional: extra coin reroll (per run) | 100 / 250 |
| Optional: daily task refresh (1/day) | 150 |

Campaign covers **70 %** of garage + skins; Nightmare first clears bring it to **140 %**. Optional rewarded ads add at most 1,250 coins/day.

| District | Chapter base (first → last) | First-clear income (2★) | Boss |
|---|---|---:|---:|
| COF | 100 → 190 | 2,766 | 400 |
| BRG | 130 → 245 | 3,590 | 500 |
| SUS | 160 → 305 | 4,415 | 600 |
| DON | 190 → 360 | 5,257 | 700 |
| DES | 220 → 420 | 6,082 | 800 |
| PIZ | 250 → 475 | 6,932 | 900 |
| VEG | 280 → 530 | 7,740 | 1,000 |
| FSH | 310 → 590 | 8,565 | 1,100 |
| KUM | 340 → 645 | 9,406 | 1,200 |
| TAC | 370 → 705 | 10,232 | 1,500 |

| Garage level (all 8 parts) | Cost of that step |
|---|---:|
| 0 → 1 | 970 |
| 4 → 5 | 2,011 |
| 9 → 10 | 5,006 |
| 14 → 15 | 12,454 |
| 19 → 20 | 30,989 |

| IAP | Coins | USD ref | Coins / USD |
|---|---:|---:|---:|
| coins_small | 1,000 | 0.99 | 1,010 |
| starter_pack (once) | 2,000 | 1.99 | 1,005 |
| coins_medium | 4,000 | 2.99 | 1,338 |
| coins_large | 10,000 | 5.99 | 1,669 |
| supporter_pack (once) | 3,000 | 4.99 | 601 |

## Rewarded ads (5 placements, optional)

| Placement | Reward | Limit |
|---|---|---|
| delivery_double | + chapter base | once per run, successful delivery |
| emergency_revival | 50 % HP, package +30 %, +15 s, 3 s invulnerability | once per run, Campaign / Nightmare, HP or timer fail only |
| extra_skill_reroll | one more reroll | once per run, after the free reroll, Campaign / Nightmare |
| daily_gift | 250 coins | 1 per day |
| garage_bonus | 500 coins | 2 per day |

A reward is granted only on an `earned` callback carrying a token that has never been seen (`adtok:<token>` in the RewardLedger). Cancel / fail / no fill = no reward. Revival never resets boss HP or spawns, is offered before settlement (declining = normal fail), and a revived run can succeed and unlock but earns no mastery / no-damage record.

## IAP (5 products)

Grant only on `purchased` + `verified: true` (store receipt verification is the native / backend duty). Each purchase token is recorded once (`iaptok:<token>`); duplicate, retried or late callbacks never pay twice. `pending` is stored and paid when the later `purchased` callback arrives; `canceled` / `failed` pay nothing; `refunded` removes the supporter badge. Non-consumables (`starter_pack`, `supporter_pack`) are owned once (`iapnc:<id>`), acknowledged (not consumed) and restorable; consumables are consumed via `billing.finish(token, true)`.

## Platform adapter

`src/platform/PlatformAdapter.js` is the bridge contract (`ads.showRewarded`, `billing.products/purchase/restore/finish`). Native code calls `window.DeliveRogueOnPurchase(tx)` for out-of-band transactions. Without a provider (browser build) no ad or store UI is shown and nothing is granted. The test stub installs only in `?debug=1` or unit tests and never survives a reload.

## Known limits

- No real ad / billing SDK yet: the contract is ready, the native implementation is a later integration task.
- Balance is calculated, not playtested. There are no in-run coin pickups; income comes from settlement.
- Optional Endless recovery sink is not implemented (Endless keeps its record rules).
