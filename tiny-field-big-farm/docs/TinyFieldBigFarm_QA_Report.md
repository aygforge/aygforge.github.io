# QA report – version 1.0.2, 30 December 2026

Everything here was run on the build machine: Linux, 4 CPU cores, no graphics card. Everything is automated or was checked by looking at real renders. **No person outside development has played the game.**

## Results

| Command | Result |
|---|---|
| `npm test` | 56 passed, 0 failed |
| `npm run test:browser` | 45 passed, 0 failed (the standalone file opened through `file://` in Chromium) |
| `npm run test:soak -- 40` | Passed: 40 farm minutes, 24,000 drawn frames |
| `xvfb-run -a npm run test:desktop` | 8 passed, 0 failed (Electron 45.8.3 on Linux) |
| Same test on the packaged Linux app | 8 passed, 0 failed |
| `npm run package:win` | Builds a Windows folder. **Never started**, so it is not delivered |
| Source zip → `npm ci` → `npm test` → `npm run build:standalone` | 56 passed; both pages byte-identical to the delivered ones |

`SHA256SUMS.txt` lists the hash of every delivered file.

## What the tests cover

- **Rules:** all prices, rewards, times and tool shapes against the GDD; every tool on every tile of every field; ripe-only harvest; one reward per tile; player before helper; locked, unaffordable and invalid purchases; coin limits; achievements and finale once; same commands, same farm.
- **Input:** every tile hit after each camera change; fast strokes leave no gaps; held button released by blur, Escape, hidden tab and dialogs; buttons never harvest; whole loop by keyboard; basic touch.
- **Time:** at most 5 ticks per frame; pause, hidden tab and closed game earn nothing.
- **Save:** exact resume, including half-grown crops and helper timers; damaged, future and impossible saves; backup, export, import, start over, restore; blocked storage is reported.
- **Layout:** 1280×720, 1600×900 and 1920×1080, in both languages, at 85, 100 and 135% scale: no clipped text, no overlap, no panel scrolling.
- **Phones and tablets:** 360×640, 390×760, 768×1024 and 844×390 with simulated touch: fields reachable by finger, cards usable, nothing cut off. No real phone was used here.
- **Viewers:** opens inside a restricted frame that adds its own code; shows an explanation where scripts are off.
- **Network:** zero requests and zero console errors in every browser test.
- **Desktop:** no Node access in the page, isolated context, bad file names and contents refused, new windows and outside links blocked, no server contacted (Chromium network log), farm kept after a restart.

## Long session

A scripted player finished the campaign through the real page with pointer events and card clicks. The page clock was advanced artificially, so 40 farm minutes ran in about two real minutes.

| Farm minute | 4 | 12 | 20 | 28 | 40 |
|---|---:|---:|---:|---:|---:|
| Memory, MB | 2.58 | 2.95 | 3.02 | 3.25 | 3.25 |
| Page elements | 137 | 147 | 147 | 147 | 147 |

Finale at 24:50, 87,606 crops, at most 174 effects at once (limit 180), 0.74 ms of script per frame. Memory levelled off. This was not a 40-minute session in real time.

## Frame rate

Measured with `node tests/browser/frames.mjs 8`, sweeping without pause, 8 seconds per scene. **The CPU drew everything**, so this is not a figure for a player's computer.

| Scene | Size | Average FPS | Median frame | 95% of frames within |
|---|---|---:|---:|---:|
| New game | 1280×720 | 60 | 16.7 ms | 16.7 ms |
| Full farm | 1280×720 | 60 | 16.7 ms | 16.8 ms |
| Full farm | 1920×1080 | 52 | 16.7 ms | 33.4 ms |

The 60 FPS goal at 1080p is therefore not proven. A graphics card should help, but nobody has measured it.

## Understanding the game: scripted check, not a human playtest

| Question (GDD 6.3) | What was checked | Open |
|---|---|---|
| Sees what to do in 10 s? | The first screen shows one sentence, a hand-drawn mouse sweep and ripe wheat | Whether people notice it |
| Links harvest and coins? | "+4" over the field, counter rises, hint "Harvest = coins" | Same |
| Notices 1 → 3 tiles? | The card says so, the outline grows, the next cut takes three | Same |
| Finds the next field? | Price and name are always in the first card; affordable cards turn green | Same |
| Harvests carrots without help? | Same gesture; the field opens ripe | Same |

## Visual check

The screenshots in `TinyFieldBigFarm_Screenshots.zip` come from the delivered page at double resolution. The first three were played live from a new game. The others continue farms that the active simulator bot had earned. They are not retouched. Problems found this way and fixed are in the changelog.

## Open: Android crash

Version 1.0.0 or 1.0.1 crashed on a real Android phone. 1.0.2 removes the suspected cause: tests confirm that no canvas uses the graphics chip on a phone and that the ground is drawn once. **Whether the crash is gone can only be confirmed on that phone.** With the CPU slowed down 4× and 6×, the full farm ran at 48 and 33 FPS on a phone-sized screen.

## Known limits

1. **Two open tabs share one save.** The last one to save wins. Play in one tab.
2. **Browser saves belong to that browser.** Clearing its data deletes the farm. Export a save to be safe.
3. **Windows is untested,** unsigned and still has Electron's default icon.
4. **Only Chromium was tested.** Firefox and Safari were not.
5. **Sound was checked by code only** (starts after a gesture, merges bursts, obeys mute). Nobody has listened to the mix.
6. **No screen reader session.** Labels and announcements exist, but were not tried with one.
7. **Achievements are local.** There is no Steam connection, cloud save or store approval.
