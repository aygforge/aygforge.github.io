# Chrono Smuggler

**AygForge Studios** — an original single-player HTML5 game. By day you run a small antique shop and
trade with customers: some come to buy, others come to sell you their finds, and not every find is
what it seems. By night you open a rift into history and spend time crystals, one per pull, to
smuggle antiques out of six eras with a mechanical claw.

Version 2.0.0 reworks the core loop around buying and selling (see `DESIGN_V2.md` and
`CHANGELOG.md`).

> **Türkçe özet:** Gündüz antika dükkânı, gece zaman kaçakçılığı. Tek dosyalık, çevrimdışı çalışan
> HTML5 oyunu. Müşterilerin yarısı alıcı, yarısı satıcı: pazarlık, sahte ve kaynağı şüpheli mallar.
> Yarıkta her çekme 1 kristal, her sabah 2 ücretsiz kristal. `dist/ChronoSmuggler_Standalone.html`
> dosyasını herhangi bir tarayıcıda açmanız yeterli: kurulum ve internet gerekmez. Oyun Türkçe ve
> İngilizce oynanabilir (Ayarlar → Dil). Mobil (AdMob + mağaza) katmanı hazır ama cihazda denenmedi.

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
| Grab when the marker is in the green zone (costs 1 crystal) | GRAB button or the canvas | Space |
| Cancel aiming (free) | Cancel button or right-click | Esc |
| Counter-offer to a buyer | Type a price, or use −5 / +1 / +10 % buttons | Enter in the price box |
| Offer to a seller | Type a price, or use ±1 / ±5 and 50 / 70 / 90 % of the ask | Enter in the price box |
| Close window / pause | ✕ button / ⚙ button | Esc |

### Game loop

1. **Morning:** 2 free crystals (only while you hold fewer than 10). *The Chrono Times* reports
   world events, market moves for each era, Basil Crowe's latest jab, weekly contest results and a
   forecast.
2. **Day (3–5 minutes):** 5–8 customers come in one at a time, about half buyers and half sellers.
   There is no clock.
   - **Buyers** pick something from your shelves. Accept, counter, suggest another item, or decline.
   - **Sellers** bring an item and an asking price. Pay it, make an offer (lowballs cost patience),
     inspect, or pass. What you see is what they claim: condition is often exaggerated, some items
     are replicas, and some are of doubtful origin. Inspection (1 patience each) reveals condition,
     then authenticity, then provenance; better shop levels unlock deeper checks. Doubtful goods
     can be reported (+1 reputation); buying them knowingly costs reputation and they may be
     confiscated in the morning. Replicas look genuine on your shelf until a buyer notices.
   - Special customers follow three-chapter stories and ask for specific antiques. Basil Crowe, the
     rival shopkeeper, drops by now and then.
3. **Close shop → Night prep:** choose an era and a rift type (Stable / Standard / Unstable: a free
   difficulty choice that trades green-zone width for better finds and paradox risk). Check the
   forecast modifiers, buy upgrades and research new eras.
4. **Rift:** opening is free and there is no timer. 6–8 objects drift past; **each pull costs one
   crystal, misses included**, so you choose what is worth it. Press GRAB while the marker is in
   the green zone for a clean catch, yellow for a damaged one; red means it slips. Claw upgrades
   widen the green zone, cut slips on rare items and add a chance of extra loot. Out of crystals:
   watch a reward ad for +1 (3 a day) or leave with your loot.
5. **Night report → next day:** the next day starts only when you press the button. Every third
   day ends with an interstitial ad (none with Remove Ads).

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
| Rift types / modifiers / in-rift events | 3 / 17 / 8 (events trigger after the k-th pull) |
| Seller dialogue | 12 reaction pools per language (pitch, haggle, insult, inspect, nervous, reported…) |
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
  src/js/data/       items, customers, riftdata, events, stories, progress, dialogue, sellers, strings + strings_v2 (UI TR/EN)
  src/js/systems/    state (save/load/atomic actions), shop (day: buyers, sellers, inspection), rift (night pulls),
                     world (news, rival, orders, goals), monet (crystals, ad limits, entitlements, purchases)
  src/js/art/        pixel (item renderer), icons (270 item recipes), characters, paint, scenes, uiart (pixel font + UI icons)
  src/js/audio/      audio.js (WebAudio music + SFX)
  src/js/platform/   ads.js (CS.Ads / CS.IAP: AdMob + store adapters, web test placeholders)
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
node tools/sim.js 100 777 0.5 0   # 100-day economy bot (days, seed, skill 0..1, reward ads per day)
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

## Monetization (mobile)

The game logic only talks to `CS.Ads` and `CS.IAP` (`src/js/platform/ads.js`). Rewards are granted
only after the provider reports a finished rewarded ad or a verified purchase.

| | |
|---|---|
| Free crystals | 2 every morning while the balance is below 10 |
| Reward ad | +1 crystal, at most 3 per in-game day |
| Interstitial | at the end of every 3rd day, never during a rift or a negotiation |
| `cs_remove_ads` | $2.99, one-time: removes interstitials (reward ads stay optional) |
| `cs_gold_pass_30` | $3.99, one-time, 30 days, does not renew: +2 crystals every morning, on top of the cap |
| `cs_crystals_10 / _35 / _80` | $0.99 / $2.99 / $5.99 |

- **Native (Capacitor):** `@capacitor-community/admob` (with Google UMP consent) and
  `cordova-plugin-purchase`. Ad unit ids in `CS.AdConfig` are Google's public **test** units until
  real units exist for the publisher in `/app-ads.txt`. Store prices come from the store.
- **Web build:** a clearly labelled test-ad placeholder (3 s) and no real purchases. `?test=1`
  enables simulated purchases for testing.
- Entitlements (Remove Ads, Gold Pass, receipts) are kept apart from the save
  (`chronoSmuggler.ent`), so wiping a career does not remove what was paid for; on device, Restore
  Purchases re-reads them from the store.
- **Not done here:** the Capacitor project, store listings, real ad units, receipt validation on a
  server, iOS ATT prompt, and any test on a device.

See `CHANGELOG.md` for design decisions and `QA_REPORT.md` for test results.
