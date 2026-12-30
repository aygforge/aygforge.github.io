# Reactor 13 architecture

JavaScript ES modules, Canvas 2D for the machine, DOM and CSS for the interface. No framework and no runtime dependency.

```
index.html, src/main.js
src/core/      rules. No DOM, no time, no Math.random
src/data/      frozen registries: contracts, modules, blueprints, resonances, incidents ...
src/i18n/      every text, English and Turkish side by side
src/render/    reactor, backdrops, map, sprites, particles
src/ui/        screens, input, tutorial, the App controller
src/platform/  browser save, desktop bridge, audio, disabled Steam seam
electron/      main process, preload, save files
scripts/       build, simulator, reports, interface tests, packaging
tests/         node:test suites
```

Dependencies point one way: `ui` and `render` read `core` and `data`; `core` reads only `data`.

## Rules engine
- `core/commands.js`: `execute(state, command)` returns `{ ok, state, events }` or `{ ok: false, error, params, state }`. It never changes its input. It is the only way to change a run or a career. A command may carry the expected revision, so a stale click is refused.
- `core/solver.js`: `projectGate(run, gate)` is the only dispatch calculation. Cards show it and COMMIT applies it, so a preview cannot differ from its result.
- `core/prng.js`: mulberry32. The whole state is one 32-bit integer inside the run. Visual effects use their own random source and never touch it.
- `core/contractView.js`: contract data with the mastery modifier applied.
- Phases: `PREP` -> SCAN -> `SELECT` -> COMMIT -> `PREP` or `RESULT`.

Animation only reads state. A dispatch is finished and saved before its effect is drawn, so frame rate, animation speed and closing the window cannot change a result.

## Data
Each registry is a frozen array with stable IDs. `npm run validate` checks counts, references, prerequisites and schedules. The tests check that every listed effect changes the simulation (S14, S15) and that every text exists (L01-L05). To change balance, edit `src/data/`, run `npm test`, then the simulator.

## Saves
- One JSON envelope: `game`, `version`, `profileId`, `settings`, `career`, `run`, `timestamp`. Current version is 2, with a migration from 1.
- `core/saveSchema.js` parses without throwing. It refuses truncated, foreign and newer files with a reason. Out-of-range career values are normalised. A damaged run is dropped and the career kept.
- Written after scan, trim, dispatch, purchase, result and career changes.
- Browser: `localStorage` keys `reactor13.save` and `reactor13.save.backup`. If storage is blocked or full, the game says so and offers export.
- Desktop: temporary file, sync, rename, previous save as backup. An unreadable main save is kept aside, never overwritten.

## Desktop security
`nodeIntegration` off, `contextIsolation` and `sandbox` on. The preload exposes `load`, `save` and `quit` and nothing else. The main process checks the sender and the text, and chooses the file name itself. Navigation, new windows, permissions and all non-file requests are blocked. The page has a content policy that allows only its own script by hash.

## Builds
- `build:standalone` uses esbuild to make one classic script and inlines script, styles and fonts. No module import or fetch remains, so `file://` works.
- `build` is the Vite browser build.
- The desktop version loads the same single file, copied to `electron/game.html`.
- `release` runs checks, builds, and writes `Reactor13_Source.zip` from the same files. Unpacking the zip and building again gives a byte-identical standalone.

`window.__reactor13` is a read-only view for the interface tests: state copy, screen name, frame counter. It cannot change anything.
