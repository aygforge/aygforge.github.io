# Winter Fest 2027 — Phase 1 Report (Yılbaşı Mutfağı 2027 / Holiday Kitchen 2027)

Base: Ladle Master V1.4 (AdMob) source, branch `ccr-7f1e58ef-ivufd8`. Engine, physics, combat authority, 120 normal levels,
enemy stats, economy, ads/AdMob, package id and signing are unchanged.

## Completed systems
| System | Where |
|---|---|
| Event Manager / Configuration / State (disabled · upcoming · active · ended, separate shop close, debug override, clock-rollback guard) | `src/events/EventManager.js`, `src/events/winter_fest_2027.config.json` |
| Event Enemy & Boss Registry (data-driven, registered into the existing `ENEMIES`) | `EventManager.js` |
| Event Level System (10 levels, sequential unlock, replayable, standard starting power) | `EventManager.js`, `StageLauncher.launchEventLevel`, `EventProgress.eventPerm` |
| Event Save Data (`save.events[eventId]`, dataVersion 7) + Cosmetic Inventory (`save.cosmetics`) | `EventProgress.js`, `SaveService.js` |
| Event Currency & Rewards (atomic, runId ledger, first/replay wins, boss bonuses, final set once) | `EventProgress.js` |
| Event Shop | `EventProgress.buyItem`, `EventMenus.openEventShop` |
| Event Daily Quests (3/day from a data pool, catch-up backlog, unclaimed rewards delivered at the end) | `EventProgress.js`, `EventMenus.openEventQuests` |
| Cosmetic System + Renderer (hat/apron/outfit/ladle/cauldron/projectile/kitchen; render priority; sets) | `src/events/Cosmetics.js`, `GameScene`, `MenuScene` |
| Seasonal Visual Overlay (holiday hats/boss accessories with per-type anchors, kitchen lights, decorations, menu snow, kill snow/confetti, alt music slot) | `GameScene.holidayAccessory / buildSeasonalKitchen / burst`, `EventMenus.addSeasonalMenu` |
| Event Asset Registry (manifest-driven, separate PNGs) | `src/events/EventAssets.js`, `public/assets/events/winter_fest_2027/` |
| Golden Bell + Snowstorm | `OILS.bell`, `PotPhysics.refill(…, bellRate)`, `RunController.doCatch / useSnowstorm`, event HUD |
| Secret Santa Potato + pity | `EventProgress.rollSanta`, `RunController` (spawn), `CombatResolver` (kill flag), `onNormalStageResult` (hat) |
| Main menu entry + event hub, level map, shop, quests, wardrobe (also from Equipment) | `src/scenes/EventMenus.js` |
| Asset Preview + debug panel (debug builds only) | `src/scenes/AssetPreviewScene.js`, `EventMenus.openDebugPanel`, `src/debugFlag.js` |

Gameplay notes
- Enemies: Rebel Gingerbread (fast `[1,2]`), Candy Cane (every 3rd move is a 2-step dash, announced one action before),
  Chocolate Monster (splits once into 2 Little Chocolates that never split, recipe value 0), Surprise Box (opens once:
  +1 snowflake up to 3 per run — paid only on victory — then a small cookie; open-animation hook `giftOpen`), Ice Cube
  (3-point ice shield, break effect + indicator). All reuse the existing shield / split / telegraph / movement code.
- Bosses (existing phase engine, every threshold once, nothing after death): Gingerbread King 70 HP + 2 shield — 75 %
  summons 2 cookies, 50 % sugar glaze +3 shield, 35 % speeds up. Holiday Feast Monster 130 HP + 3 shield — P1 (90 %)
  summons gingerbread + candy cane, P2 (66 %) ice shield +5 and a Surprise Box, P3 (33 %) rage: faster steps and +1
  contact damage. Defeat → confetti, celebration, "Event complete" screen, legendary set (once per save).
- Golden Bell: real Matter.js ball (radius 12 = oil ball), max one in the pot, only in event levels; caught bells go to a
  0/3 counter (never fired). 3 bells → SNOWSTORM button: all living enemies skip their next move, no damage; boss phase
  events still run (they are processed before the frozen-move check).
- Standard event power: every player enters event levels with all permanent upgrades at Lv3, common gear, no
  enhancement (run cards and ladle physics unchanged). Cosmetics are visible in event levels too.
- Event entry costs the standard **5 energy** (configurable `energyCost`; the brief did not specify).
- Daily reset at 00:00 Turkey time (`dailyResetUtcOffsetMinutes: 180`).

## Tests (all actually run)
- `npm test`: **147 / 147 pass** (136 existing + 11 new in `tests/unit/winterfest.test.mjs`). Two existing assertions
  changed only for the save data version (6 → 7). Covered: config fields + disabled/upcoming/active/ended + separate shop
  close; 10 levels, sequential unlock, normal progress untouched, standard power; every new enemy behaviour; both boss
  phase sets incl. rage and single victory; bell spawning/catching, Snowstorm freeze/reset, not available in normal
  levels; first/replay/boss/gift rewards, duplicate runs, final set once; normal win +5 only when active+unlocked (tips
  still paid); shop buy/owned/funds/closed + 650 total; equip/set + persistence through SaveService; cosmetics have no
  stat fields and survive the end; daily quests (3/day, unlocked content only, 30 once, first-claim chef hat, rollover,
  catch-up ≤ 3, no regeneration on clock rollback); Santa pity (guaranteed on the 30th opportunity), reward only on
  defeat, once, never after the end; save migration v7; ad config/AdService untouched; after the end: no levels,
  quests, currency or Santa, earned quests delivered once, cosmetics kept.
- Headless smoke: `tests/sim/smokeWinterFest.mjs` — all 10 event levels, 1 run each, standard power, no errors. Bot
  (does not use Snowstorm) won L1–L7 and L9; lost L8 (Midnight Rush) and L10 (final boss reached its rage phase).
- Browser (Playwright, `npm run build:eventdebug` + `tests/e2e/winterfest-smoke.mjs`): hub → shop purchase/equip →
  quests → wardrobe → level map → L1 (bell rate, standard power, Snowstorm, result +25) → L5 boss phase + summons →
  all 5 Asset Preview pages; **passed in tr-TR ×3, en-US ×1 at 390×844 and en-US at 360×640, no console errors**. One
  earlier run failed because of the test script (it waited for the ladle while a card choice was open) — fixed.
- Regression: production build `resume-smoke` (save & exit → continue) PASS, `first-run-smoke` (language + tutorial) PASS.
- Production build contains no debug strings / Asset Preview / override code (grep on `dist/`). Debug builds use a
  separate save key. `git diff` shows no change to `src/platform/*` (ads, purchases) or the Android project.

## Known limitations
- All visuals are placeholders (magenta corner mark); all 5 event sounds use existing fallback sounds.
- Production config has `enabled: false`. Set `enabled: true` and confirm `startAt / endAt / shopCloseAt` before release.
- Offline clock: rolling the device clock **back** cannot re-open days or regenerate quests (time never moves back for a
  save); moving it **forward** cannot be prevented without a trusted server time — none exists in the project.
- No cross-device / cloud save in the project, so event progress and cosmetics are per device (no new account system
  was added).
- New UI texts follow the codebase's existing inline TR/EN pattern (`LM_EN ? en : tr`, config `{tr, en}`) rather than a
  separate key file; every new string exists in both languages.
- Reindeer Antler Hat and Winter Chef Outfit are defined (assets, wardrobe compatible) but cannot be earned and are not
  in the shop.
- No Android AAB built in this phase (as requested); no native code changed.

## Main files changed
New: `src/events/*` (config, manager, progress, cosmetics, assets), `src/scenes/EventMenus.js`,
`src/scenes/AssetPreviewScene.js`, `src/debugFlag.js`, `tools/gen-winter-placeholders.mjs`, 46 placeholder PNGs + manifest,
tests. Edited (small hooks): `GameScene`, `MenuScene`, `BootScene`, `boot.js`, `RunController`, `EnemyDirector`,
`CombatResolver`, `PotPhysics`, `content.js` (`OILS.bell`), `stages.js` (`findChapter`), `Progression` (normal-result hook),
`SaveService` (v7), `StageLauncher`, `AudioService` (`setMusicKey`), `lang.js`, `package.json` (2 scripts).

## Asset manifest summary
46 images (7 enemies, 2 bosses, 6 accessories, 13 cosmetics, 6 environment, 5 effect strips, 7 UI) + 5 audio slots.
Details, sizes, anchors and the replacement procedure: `WINTER_FEST_2027_ASSET_INTEGRATION.md`.

## Balance
No existing value changed. Event start values are as briefed (normal win 5, event first 25, replay 10, quest 30,
King +50, final +100, shop 75/125/150/100/200 = 650). Quick check: a player clearing all 10 levels once earns
10×25 + 150 = 400 plus 90/day from quests, so the 650 shop collection is reachable in ~3 days of play (or later with
catch-up quests) — generous for a free event; tighten `dailyQuest` or `eventFirstWin` if desired. New values chosen here:
enemy/boss HP (see config), bell rate 35 % per refill, gift snowflakes max 3/run, Santa 5 % per opportunity / pity 30.

## Next phase (final assets)
Replace the PNGs listed in the integration guide (same ids/paths or manifest `path`), add the 5 audio files and set
their `path`, check everything in the Asset Preview, then set the real dates + `enabled: true`, build, sync Android.
