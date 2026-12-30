# Design decisions

Where the GDD was silent, ambiguous or a first hypothesis, this is what was chosen and why. Evidence is a test ID (see `IMPLEMENTATION_PLAN.md`) or the balance report.

## Changed values
| Value | OLD (GDD) | NEW | Evidence |
|---|---|---|---|
| Tier upgrade base price | 25 | 40 | First tier came on pulse 3-4, target 4-9. Now 5-8 for GREEDY and COMBO |
| Tier upgrade growth | 1.30 | 1.60 | Consecutive tiers were free of any choice |
| Contract heat per pulse | not given | 0 to 6 by contract | Passive cooling alone won every contract |
| Energy targets | 100 ... 1.5M | 350 ... 62M | 98-100% bot wins at the minimum pulse count before tuning. Full table in the balance report |

Minimum and maximum pulses, tiers, extra objectives and incident schedules are the GDD's. The original targets stay in the data as `gddTarget`.

## Rules
- **Order inside a dispatch:** output, resonance, shield gain, shock, Heat, overload, drain. Shield gained by a route protects against the shock of the same dispatch (S08). At most one overload per dispatch (S09).
- **Incidents** apply to the exact dispatch index listed, including Load Spike. The forecast and every card show them before the choice.
- **Coolant Leak** removes 2 from passive cooling, which can go below zero (S12).
- **Final Synchronization** (code Y) is three stages on pulses 37, 38 and 39: Heat Wave, Insulation Fault, Load Spike. It is announced as one sequence (S13).
- **A held ring still uses its random draw.** Holding never shifts the future of the other rings, so it cannot be used to fish for results (C04).
- **Reloading cannot reroll.** The generator state is saved before the cards appear (V02, U02).
- **Finish** appears once all objectives and the minimum pulses are met. At the pulse limit the contract closes by itself as a success if they are met (P04).
- **Recipe D8** counts any resonance whose triple holds an Anomaly or a Coolant.
- **Ring fittings** last for one contract. Each ring keeps at least one Power and the reactor keeps at least one Coolant, so no fitting can cause a dead end (C15).
- **Emergency Patch** uses the price of the next tier, also at the highest tier, so it never becomes free (C09).
- **Blueprints are fixed when a contract starts.** Buying one mid-run affects the next contract (P09).
- **Replays** use the modules and tools of the furthest contract reached. Practice and mastery never pay blueprint points (P06, P11).
- **Archive records:** 2, 3 and 3 for the three contracts of a district, 48 in total (P07).

## Interface
- Gates are lettered in the order they are seen, left to right, so key 1 is the left gate, 2 the top, 3 the lower right. The simulation keeps the GDD sectors 0, 3 and 6.
- The rings are drawn as turning machinery with fixed gates and three known results. Nothing spins to a hidden payout, there are no reels, bets or jackpots.
- Number format follows the language: 62M in English, 62 mn in Turkish. Exact values are in tooltips.
- Tips in the side columns open towards the stage, so they never cover a neighbouring value. They open only on a real pointer move.
- At 140% interface size on small windows, secondary marks (key caps, tool icons) are dropped before any value is.

## Scope
- **One profile with export and import**, not three profiles. The GDD allows this fallback. One reliable save came first.
- **Stress test** ends at 100 dispatches with rising Heat and damage (P12, U12).
- **No music.** All sounds are synthesised effects. A soundtrack needs a commission or a licence.
- **No controller support and no Steam Deck claim.** Neither was tested, so neither is offered.
- **Steam is not integrated.** `src/platform/steamAdapter.js` is a disabled seam. The 24 achievements are local and are called that in the game.
- **Playwright is not a dependency.** Only the interface tests use it, and it downloads a browser.
