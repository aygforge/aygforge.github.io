# DeliveRogue

Portrait mobile action roguelite — HTML5 Canvas, ES modules, Vite. **AYG FORGE**

Current state: **Phase 13 (batch 1) — real enemy art for COF / BRG / SUS / DON / DES** (45 animated enemies, procedural fallback for the rest), on top of **Phase 12 — Economy & Platform** (single-coin economy with the §15 reward formula and anti
fail-farming, 5 optional rewarded ads incl. emergency revival, 5 IAP products with a token ledger, platform bridge
contract with a debug-only stub, optional coin sinks — see `docs/ECONOMY.md`; on top of Phase 11 — Complete MetaHub (Courier Career 1–100 / 7 ranks, Daily 3 of 30, Weekly 5 of 25,
12 weekly Special Events, Delivery Board 12×5 contracts, 60 milestones, Courier Book 216, Trophy Room 36 — all fed by
one canonical run telemetry), on top of Phase 10 — 6 modes, 720 stars / 480 mastery — and Phases 01–09).
Coffee District gameplay (12 chapters) is unchanged; the UI is now 8 independent scenes with a persistent
TopBar / NavigationBar, transitions and a premium cartoon art direction. See `docs/MIGRATION.md` (Phase 01)
and `docs/SCENES.md` (Phase 02).

## Commands
```bash
npm install          # Vite (dev dependency only)
npm run dev          # dev server: http://localhost:5173  (window.__DR debug hook is available in dev)
npm run build        # production web build -> dist/ (offline, no CDN / remote fonts / APIs)
npm run preview      # serve dist/
npm test             # unit tests (node --test) against the real runtime modules
npm run test:smoke   # real-browser smoke test (Playwright + Chromium) against dist/
npm run test:skills  # engine-driven runtime check of all 60 skills + 20 evolutions (debug build)
npm run test:coffee  # Coffee C1–C12 playability sweep, boss arena, 12 package rules, Mystery, multi-drop
npm run test:campaign   # BRG / SUS / DON sweep, bosses, district unlock (Phase 06)
npm run test:campaign2  # DES / PIZ / VEG sweep, bosses, floor hazards, district unlock (Phase 07)
npm run test:campaign3  # FSH / KUM / TAC sweep, bosses, floor hazards, unlock + campaign complete (Phase 08)
npm run test:mastery    # 360 stars + 240 mastery goals reachable in real runs, star rewards claim once (Phase 09)
npm run test:modes   # 6 modes in the real engine: modifiers, Nightmare, Time Attack, Daily, Endless chain, Boss Rush (Phase 10)
npm run test:meta    # MetaHub in the real engine: telemetry from real runs, daily/weekly/event/contract claims, rollover, book, trophies (Phase 11)
npm run test:econ    # economy & platform in the real engine: revival, delivery double, rerolls, gift, garage bonus, store (Phase 12)
npm run econ:report  # income vs. sinks table from the live config (docs/ECONOMY.md)
npm run test:art     # enemy art: 45 atlases load, real sprites in runs per district, Walk/Attack/Dead, fallback (Phase 13)
npm run art:enemies -- <folder>...  # import delivered enemy PNG frames -> public/art/enemies/*.webp + src/data/enemyArt.js (needs Pillow)
npm run test:save    # garage 8×20 + skins via UI, save A/B recovery, migration, storage failure, no duplicate reward
node tests/smoke/baseline.mjs reference/DeliveRogue.html > a.json && node tests/smoke/baseline.mjs dist > b.json && cmp a.json b.json
```
`npm run test:smoke` needs Playwright + Chromium available (`npm i -D playwright` + `npx playwright install chromium`
on a fresh machine). Debug/test mode: append `?debug=1` (separate save namespace `debug__deliverogue_save`).

## Layout
```
index.html                 page shell (canvas + DOM UI layer)
src/main.js                entry: data validation -> GameEngine.init()
src/core/                  GameEngine (fixed 60 Hz loop), DistrictRuntimeCore (simulation authority),
                           InputManager, SaveManager, EventBus, AudioManager, Art + AssetManager, rng, i18n, DataValidator
src/systems/               Nav, MapBuilder, SkillMgr, Fx, Progression, GameModeController (Phase 10 modes), ModeHook,
                           Meta (Phase 11 telemetry, career, tasks, events, contracts, book, trophies),
                           Monetization (Phase 12 Ads / Store / Sinks, ledger-backed), ReviveHook
src/render/Render.js       canvas world + HUD renderer
src/core/SceneManager.js   scene lifecycle, transitions, input lock, back routing
src/scenes/                Boot, MainMenu, Garage, MetaHub, RunPrep, FightScene, RunSummary, Settings
src/ui/                    App (composition root), StoreUI (Phase 12), Chrome (TopBar + NavigationBar), Overlays, SceneArt,
                           RoutePreview, UITheme widgets, icons (inline SVG)
src/data/                  packages, player, enemies (+ canonical 100-enemy catalog), skills, garage, cosmetics,
                           chapters, episodes, quests, segments, ids, goals, modes (modes / modifiers / trials), meta (Phase 11 catalog),
                           economy (Phase 12 curve, reward formula, ads, IAP, sinks)
src/platform/              PlatformAdapter (native bridge contract; browser: ads/billing unavailable; debug-only stub), StorageAdapter, Haptics
src/locales/tr.js          TR source strings
src/styles/main.css, scenes.css
tests/unit, tests/smoke    unit + browser tests
public/art/enemies/        Phase 13 enemy atlases (generated, WebP)
docs/                      AssetManifest.json, MIGRATION.md, screenshots/
reference/                 legacy HTML5 source backup, enemy catalog JSON, 5 UI reference images
```

## Android WebView
`dist/` is static and relative-path (`base: './'`). It uses `<script type="module">`, so serve it over
http(s) (e.g. Android `WebViewAssetLoader` with `https://appassets.androidplatform.net/`), not raw `file://`.
