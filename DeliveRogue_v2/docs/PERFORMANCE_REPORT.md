# Performance report

Measured on 2026-12-29 in a cloud container. **These numbers say nothing about phones.** A phone has a slower processor, a real GPU and heat limits; it must be profiled before a store release.

Every scenario met its frame interval target without script errors.

## Environment

| | |
|---|---|
| Processor | Intel(R) Xeon(R) Processor @ 2.10GHz, 4 cores |
| Memory | 15.7 GB |
| System | Linux 6.18.44-fc-v5796 |
| Browser | Chromium 159.0.8154.112, headless |
| Graphics | none (software rasteriser) |
| Viewport | 390x844, pixel ratio 1 |

Nothing else was running. The clock was normal. A bot chose the movement inside the page and health was topped up, so that scenes lasted. In the dense scenes enemies were refilled to 28, the director's live limit, and weapon damage was reduced.

## Frames

| Scenario | Seconds | Frames/s | Interval median ms | p95 | p99 | Max | Target p95 | Result |
|---|---|---|---|---|---|---|---|---|
| Episode 1, normal graphics | 60 | 59.9 | 16.7 | 16.7 | 16.8 | 116.8 | ≤ 20 | met |
| Dense late waves, low graphics, 30 fps mode | 60 | 30.1 | 33.3 | 33.4 | 33.4 | 149.9 | ≤ 40 | met |
| Dense late waves, normal graphics | 120 | 59.9 | 16.7 | 16.7 | 16.8 | 150.1 | ≤ 20 | met |
| Endless, normal graphics | 305 | 60 | 16.7 | 16.7 | 16.8 | 133.3 | ≤ 20 | met |

## Script time per frame

Simulation, drawing commands and interface together, including the bot. Rasterisation by the browser is not included.

| Scenario | Mean ms | p95 | p99 | Max | Enemies mean / max | Projectiles max | Highest wave |
|---|---|---|---|---|---|---|---|
| Episode 1, normal graphics | 1.32 | 2.1 | 2.8 | 20.3 | 3.7 / 9 | 5 | 3 |
| Dense late waves, low graphics, 30 fps mode | 3.21 | 4.7 | 6.6 | 14.7 | 26.5 / 28 | 28 | 9 |
| Dense late waves, normal graphics | 2.78 | 3.8 | 4.6 | 15.9 | 27.2 / 28 | 31 | 9 |
| Endless, normal graphics | 1.15 | 1.7 | 2.4 | 76.1 | 3.2 / 9 | 14 | 11 |

## Memory over time

Six samples per scenario, evenly spaced; the first is taken at the start. The heap includes the measuring arrays. The sprite cache is estimated from pixel sizes and is limited to 40 MB (24 MB in low graphics); the oldest sprites are dropped first.

| Scenario | JavaScript heap MB | Sprite cache MB | Sprites drawn in total |
|---|---|---|---|
| Episode 1, normal graphics | 11.8, 16.7, 19.9, 8.8, 11.6, 10 | 3.2, 7, 8.8, 15.4, 16.7, 18.3 | 713 |
| Dense late waves, low graphics, 30 fps mode | 13.2, 28.3, 9.9, 9, 9.3, 13.8 | 4.3, 15.1, 23.1, 20.5, 22.3, 21.6 | 1540 |
| Dense late waves, normal graphics | 14.1, 13.1, 9.2, 11, 16.2, 17.4 | 4.3, 25.1, 34.5, 39.2, 34.2, 36.8 | 1720 |
| Endless, normal graphics | 13.9, 8, 14.3, 15.3, 6.9, 17.5 | 3.9, 23.5, 32.5, 35.3, 36.8, 32.2 | 2696 |

## Start

| | |
|---|---|
| File size | 730 KB, no further downloads |
| Document ready, median of five | 110 ms |
| First picture, median of five | 128 ms |

## Not measured

Phones, a real GPU, battery, heat, 90/120 Hz screens, and sessions longer than about five minutes.

Repeat with `node tools/perf.mjs && node tools/perf-report.mjs`. Raw data: `reports/performance.json`. Two small picture fixes in the menus were made after this measurement.
