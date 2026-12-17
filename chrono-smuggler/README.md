# Chrono Smuggler

**AygForge Studios** — an original single-player HTML5 game. By day you run a small antique shop and
haggle with customers. By night you open a rift into history and use a mechanical claw to smuggle
new antiques out of six eras.

> **Türkçe özet:** Gündüz antika dükkânı, gece zaman kaçakçılığı. Tek dosyalık, çevrimdışı çalışan
> HTML5 oyunu. `dist/ChronoSmuggler_Standalone.html` dosyasını herhangi bir tarayıcıda açmanız
> yeterli: kurulum ve internet gerekmez. Oyun Türkçe ve İngilizce oynanabilir (Ayarlar → Dil).

## Play

Open **`dist/ChronoSmuggler_Standalone.html`** in a current desktop or mobile browser (Chrome, Edge,
Firefox, Safari). It is a single offline file: no server, install, network access or external
assets are needed. Progress is saved in the browser's `localStorage`.

The same file is copied to `chrono-smuggler/index.html`, so if this folder is served by GitHub
Pages, the game opens at `/chrono-smuggler/`.

### Controls

| Action | Mouse / touch | Keyboard |
|---|---|---|
| Choose a target in a rift | Click / tap the object | — (Space auto-targets) |
| Grab when the marker is in the green zone | GRAB button or the canvas | Space |
| Counter-offer | Type a price, or use −5 / +1 / +10 % buttons | Enter in the price box |
| Close window / pause | ✕ button / ⚙ button | Esc |

### Game loop

1. **Morning:** *The Chrono Times* reports world events, market moves for each era, Basil Crowe's
   latest jab, weekly contest results and a forecast.
2. **Day:** customers come in one at a time. There is no clock. Accept their offer, counter,
   suggest another item, or decline. Special customers follow three-chapter stories and ask for
   specific antiques. Basil Crowe, the rival shopkeeper, drops by now and then.
3. **Close shop → Night prep:** choose an era and a rift type (Stable / Standard / Unstable, plus a
   free Emergency rift if you are broke). Check the forecast modifiers, buy upgrades and research
   new eras. Nothing is charged until you press *Open rift*.
4. **Rift:** pick an object and the claw extends. Press GRAB while the marker is in the green zone
   for a perfect catch, yellow for a damaged one; red means it slips. Eras behave differently
   (dust gusts, heavy relics, icy currents, fragile sand-worn goods, waves, glitches).
5. **Night report → next day:** the next day starts only when you press the button.

The game has no reset and no ending wall. After the Far Future and the last story it continues
as an endgame sandbox with collection, contest and achievement goals.

## Content

| | Count |
|---|---|
| Antiques (procedural 64×64 pixel art) | 270: 6 eras × 40, plus 30 Easter eggs |
| Rarities | Common, Uncommon, Rare, Artifact, Easter egg |
| Normal customers | 40 in 8 archetypes (collector, historian, haggler, wealthy, techie, mystery, hasty, nostalgic) |
| Special customers | 20, each with a 3-chapter story (320 lines per language) |
| Rival | Basil Crowe: 8 strategies, 104 lines, weekly contest (sales 50 % / orders 25 % / reputation 25 %) |
| World events | 60 (artifact paradoxes, anomalies, market, rival, story) |
| Rift modifiers / in-rift events | 17 / 8 |
| Orders | 6 dynamic types |
| Daily goal templates / achievements | 24 / 48 |
| Shop levels / claw levels | 6 / 6 |
| Music | 9 procedural WebAudio loops (menu, shop, night, one per era), plus about 23 SFX |
| Languages | Turkish and English, full coverage (tested) |

Accessibility options: separate master/music/SFX volume, mute, reduced motion, screen shake and
flash toggles, a larger readable text mode, colour-blind rarity symbols, and a replayable tutorial.

## Project layout

```
chrono-smuggler/
  dist/ChronoSmuggler_Standalone.html   ← the game (built)
  dist/ChronoSmuggler_Source.zip        ← this source tree
  index.html                            ← same build, for GitHub Pages
  src/index.html                        ← dev loader (one <script> per file)
  src/css/style.css
  src/js/core/       core.js (namespace, RNG, events, utils), config.js (every tunable number), i18n.js
  src/js/data/       items, customers, riftdata, events, stories, progress, dialogue, strings (UI TR/EN)
  src/js/systems/    state (save/load/atomic actions), shop (day + negotiation), rift (night), world (news, rival, orders, goals)
  src/js/art/        pixel (item renderer), icons (270 item recipes), characters, paint, scenes, uiart (pixel font + UI icons)
  src/js/audio/      audio.js (WebAudio music + SFX)
  src/js/ui/         ui.js (HUD, panels, helpers), screens.js (modals + actions)
  src/js/main.js     boot, render loop, claw controller, input
  tools/             build.js, manifest.js (script order), sim.js (economy bot), loadlogic.js, preview pages
  tests/             run.js (logic tests), e2e.js (browser tests)
  docs/screenshots/  screenshots and art contact sheets
```

The logic layer (`core`, `data`, `systems`) has no DOM access, so the tests and the economy
simulator run it directly in Node. All randomness is seeded (mulberry32), so a career replays
exactly.

## Build and test

Requires Node 18+. There are no npm dependencies. The browser tests use Playwright with Chromium.

```bash
node tools/build.js          # → dist/ChronoSmuggler_Standalone.html + dist/ChronoSmuggler_Source.zip
node tests/run.js            # logic tests (content counts, i18n, config tables, economy, saves)
node tests/e2e.js            # browser tests of the built file at 5 viewports
node tests/e2e.js --shots    # also writes docs/screenshots/*.png
node tools/sim.js 60 777 0.5 # print a 60-day economy simulation (days, seed, skill 0..1)
```

During development, open `src/index.html` directly. Preview pages: `tools/scenes.html`
(`?set=shop|lab|rift|menu`), `tools/contact.html` (item atlas, `?s=64&era=ww`), `tools/faces.html`
(customer portraits).

## Saves

- Two alternating `localStorage` slots (`chronoSmuggler.save.A` / `.B`), each with a sequence
  number and checksum. If the newest slot is damaged, the game loads the other one and says so.
- Saves are versioned with schema migration. Values are sanitised on load (no negative or NaN
  balances).
- Every action is atomic: it is snapshotted, run, and rolled back if it fails.
- Settings → Save offers export and import (a text code) and wipe.
- If storage is unavailable (private mode), the game still runs and warns that progress will not
  persist.

See `CHANGELOG.md` for design decisions and `QA_REPORT.md` for test results.
