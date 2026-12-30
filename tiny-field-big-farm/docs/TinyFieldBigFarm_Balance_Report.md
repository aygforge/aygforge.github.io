# Balance report

**These are scripted bots, not people.** They run the game's real rules (`dispatch`, `SweepQueue`, field geometry) at 20 ticks per second. No separate formulas are used. The run has no randomness, so it gives the same result every time:

```
npm run simulate -- --out .sim
```

The full log, with every purchase and the income of every minute, is in `TinyFieldBigFarm_Balance_Results.csv`.

## Result

| Milestone (min:s) | GDD goal | Active | Mixed | Helpers only |
|---|---|---:|---:|---:|
| First harvest | 0–0:10 | 0:01 | 0:01 | 0:01 |
| First upgrade | by 0:45 | 0:04 | 0:06 | 0:06 |
| Carrot Patch | 2–4 min | 1:46 | 2:56 | 1:58 |
| First helper | – | 1:49 | 3:01 | 2:03 |
| Berry Garden | – | 4:57 | 8:22 | 36:05 |
| Pumpkin Fields | – | 9:53 | 17:41 | 84:56 |
| Sunflower Meadow | – | 16:52 | 30:08 | 162:27 |
| Orchard | – | 25:39 | 45:47 | 307:19 |
| Grand Harvest | 35–75 min | **27:25** | **48:59** | 339:02 |
| Every upgrade at MAX | 1–3 h | 30:33 | 55:57 | 394:52 |
| Longest wait between purchases | – | 3:40 | 7:37 | 65:52 |
| Coins earned by hand | – | 94% | 88% | ~0% |

Every profile finishes, so there is no dead end.

### Hand against helpers

Coins per minute with the same farm, measured over five minutes:

| Farm | Active | Helpers only | Ratio |
|---|---:|---:|---:|
| After the first helper | 1,486 | 27 | 54.6× |
| Middle | 46,681 | 4,520 | 10.3× |
| Late | 1,443,730 | 103,161 | 14.0× |

## How the bots play

| | Active | Mixed | Helpers only |
|---|---|---|---|
| Sweep speed (world units per second) | 620 | 480 | 480, start only |
| Pause between strokes | 0.35 s | 0.7 s | 0.7 s |
| Sweeps a field when ripe | 60% | 70% | 70% |
| Time to press a card | 1.6 s | 2.4 s | 2.4 s |
| Hands on | Always | 90 s on, 60 s off | Until the first helper |

They buy the next field as soon as they can afford it. Otherwise they buy the cheapest upgrade. Once half the price of the next field is saved, they only buy small upgrades (12% of that price or less).

## Reading

- **No value was changed.** All prices, rewards and times are those of the GDD.
- **The active bot is faster than the goal.** It never hesitates, looks around or misses. The mixed bot is probably nearer to a relaxed player, but that is an assumption until people play.
- **The first field arrives slightly early** for the active bot (1:46 against 2–4 minutes). An early first field helps understanding, so it was left alone.
- **Helpers alone are slow on purpose.** They support the player and do not replace the sweep.
- **If human sessions feel short,** the field prices of P3–P5 are the first thing to try. If the Sunflower-to-Orchard stretch feels long (8:47 for the active bot, 15:39 for the mixed one), lower the P5 price.
