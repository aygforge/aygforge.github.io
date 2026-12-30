# Tiny Field, Big Farm

A cozy, offline farming incremental by AygForge. Hold the left mouse button, sweep across ripe crops, earn coins, grow from a 4×4 wheat patch to a six-field farm. One currency, one screen, three verbs: **harvest, earn, grow**.

## Play

Open `TinyFieldBigFarm_Standalone.html` with a double-click. It is one file, needs no install, no server and no internet. If you see only a green or blank preview, download the file and open it in a browser.

| Action | Mouse | Keyboard |
|---|---|---|
| Harvest | Hold left button (or finger) and sweep, or click | Arrows to move, Space (tap or hold) |
| Buy | Click a card | Tab, then Enter |
| Pause / back | Pause button | Esc |

The farm saves by itself: at once after every purchase, otherwise at most every five seconds. Nothing grows or earns while the game is paused, hidden or closed. In a browser the save lives in that browser on that computer; use Settings → Export save to move or keep it.

### Türkçe kısa rehber

`TinyFieldBigFarm_Standalone.html` dosyasına çift tıkla. Sol fare tuşunu basılı tutup olgun ekinlerin üzerinden geç, altın kazan, sağdaki kartlardan geliştirme ve yeni arazi al. Dil: Ayarlar (çark) → Türkçe. Oyun kendi kendine kaydeder; yedek için Ayarlar → Kaydı dışa aktar.

## Develop

Needs Node.js 22 or newer (developed on 22.24).

| Command | What it does |
|---|---|
| `npm ci` | Install the locked tools (Vite, Electron, packager). The game itself has no runtime dependencies. |
| `npm run dev` | Dev server on http://127.0.0.1:5199 (game at `/`, art at `/asset-viewer.html`) |
| `npm run build:standalone` | Both single-file pages into `dist/` |
| `npm run build` | Ordinary multi-file web build into `dist/web/` |
| `npm test` | Unit tests |
| `npm run test:browser` | Plays the built standalone in Chromium (needs Playwright, see below) |
| `npm run test:soak -- 40` | A scripted player runs 40 farm minutes through the real page |
| `node tests/browser/frames.mjs` | Frame pacing on this machine |
| `npm run simulate -- --out .sim` | Balance bots; writes the CSV |
| `npm run screenshots` | Real screenshots into `.sim/screenshots` |
| `npm run desktop` | Build, then open the Electron window |
| `npm run test:desktop` | Tests the Electron shell (on a Linux server: `xvfb-run -a npm run test:desktop`) |
| `npm run package:win` | Unsigned Windows folder in `dist/desktop/` |
| `npm run release` | Rebuilds everything in `release/` |

Browser and desktop tests use Playwright, which is not in the lockfile: `npm i -g playwright && npx playwright install chromium`.

## Layout

```
src/core      rules: one reducer, 20 Hz tick, economy, helpers, save format (no DOM)
src/data      every number of the design: fields, crops, tools, costs, achievements
src/render    original Canvas art, camera, effects
src/ui        page, input, cards, settings, asset viewer
src/platform  storage, sound, Electron bridge, disabled Steam placeholder
src/i18n      English and Turkish
electron      desktop shell
scripts       build, simulator, screenshots, packaging, release
tests         unit, browser, desktop
docs          design document, plan, decisions, reports
```

`docs/IMPLEMENTATION_PLAN.md` maps each design section to its source and tests. Copyright AygForge, all rights reserved; the two bundled fonts are under the SIL Open Font License (see the asset manifest).
