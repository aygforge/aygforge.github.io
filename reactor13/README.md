# REACTOR 13

An active-incremental engineering roguelite for PC by AygForge. Spin three phase rings, pick one of three gates, keep the machine cool, and power six districts.

Play now: open `release/Reactor13_Standalone.html` with a double click. It is one file and never uses the network.

## Controls
| Key | Action | Key | Action |
|---|---|---|---|
| Space | Pulse | H | Hold a ring |
| 1 / 2 / 3 | Choose gate A / B / C | T | Phase Trim |
| V | Vent | F | Patch |
| O | Overdrive | Q | Workshop |
| R | Show the calculation | Esc | Pause, close |

Every key can be changed in Settings. The whole game also works with the mouse alone.

## Build
Needs Node.js 22 or newer.

```
npm ci
npm run dev               # live development server
npm run validate          # check the data registries
npm test                  # rule, save, text and desktop file tests
npm run build             # browser build in dist/
npm run build:standalone  # single-file game and asset viewer in release/
npm run simulate -- --seeds 100 --tech none,build --csv docs/Reactor13_Balance_Results.csv
npm run release           # tests, build, documents, Reactor13_Source.zip, checksums
```

Interface and desktop tests need Playwright, which is not a project dependency:

```
npm install --no-save playwright && npx playwright install chromium
npm run test:ui
npm run test:electron     # Linux without a display: xvfb-run -a npm run test:electron
npm run screenshots
```

## Windows desktop build
```
npm ci
npm run desktop           # run the desktop version from source
npm run package:win       # dist/desktop/Reactor13-win32-x64/Reactor13.exe
```
The result is **unsigned**, so Windows SmartScreen will warn about it. Sign it with your own certificate before you distribute it outside Steam. The save file is `%APPDATA%\Reactor 13\reactor13-save.json`, with `reactor13-save.backup.json` next to it.

## Documents
- `docs/Reactor13_Architecture.md`: modules, rules engine, saves
- `docs/Reactor13_QA_Report.md`: what was tested, results, known limits
- `docs/Reactor13_Balance_Report.md`: simulator results
- `docs/Reactor13_Asset_License_AI_Manifest.md`: origin of every asset
- `DESIGN_DECISIONS.md`, `IMPLEMENTATION_PLAN.md`: choices and the GDD traceability matrix
