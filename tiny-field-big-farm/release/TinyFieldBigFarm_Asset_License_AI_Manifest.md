# Asset, license and AI manifest

## What is in the game

| Asset | Where | Origin | Rights |
|---|---|---|---|
| 24 crop stages and variants, 6 harvested products | `src/render/crops.js` | Drawn by project code on Canvas | AygForge project code |
| 7 harvest tools | `src/render/tools.js` | Same | Same |
| 6 farmhouse stages, barn, mill, silo, well | `src/render/buildings.js` | Same | Same |
| 8 helpers | `src/render/workers.js` | Same | Same |
| 6 field signs, upgrade and interface icons | `src/render/icons.js` | Same | Same |
| Grass, paths, soil, fences, trees, pond | `src/render/scenery.js` | Same | Same |
| Particles and celebration effects | `src/render/effects.js` | Same | Same |
| All sound effects | `src/platform/audio.js` | Synthesised live with Web Audio; no recordings, no melody quoted | Same |
| Music | – | None included | – |
| Fredoka (variable, Latin) | `src/assets/fonts/` | npm `@fontsource-variable/fredoka` | SIL OFL 1.1, `OFL-fredoka.txt` |
| Nunito (variable, Latin) | `src/assets/fonts/` | npm `@fontsource-variable/nunito` | SIL OFL 1.1, `OFL-nunito.txt` |

The two fonts are the only third-party files in the game. There are no downloaded images, sounds, asset packs or remote addresses.

## Tools, not part of the web game

Vite (MIT), Electron (MIT; the desktop build also contains Chromium and its notices), @electron/packager (BSD-2-Clause), Playwright for tests (Apache-2.0, installed separately).

## AI disclosure

The code, the code-drawn art, the sound code, the English and Turkish texts and these documents were produced with an AI coding assistant (Claude) from AygForge's design document and brief. No image, audio or video generation model was used. The running game contains no AI and makes no network requests.

Before release on a store, AygForge should answer that store's AI questions from this section, check its current rules, and take its own legal advice on ownership of AI-assisted work. This page is a record, not a legal opinion.
