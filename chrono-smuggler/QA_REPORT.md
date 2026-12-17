# QA Report — Chrono Smuggler 2.0.0

Statuses: **PASS** means checked and met. **FAIL** means checked and not met. **NOT RUN** means
not checked in this environment. **DEVIATION** means it works, but differs from the brief.

Test environment: Linux container, Node 22, Playwright + Chromium (headless). Build under test:
`dist/ChronoSmuggler_Standalone.html` (about 552 KB, one file).

The 1.0.0 report is in git history (commit `cd4652f`).

## 1. Automated logic tests — `node tests/run.js` → 41/41 PASS

| # | Test | Result |
|---|---|---|
| 1 | 270 items: 6 eras × 40 + 30 Easter eggs, unique ids | PASS |
| 2 | Every era has Common / Uncommon / Rare / Artifact items | PASS |
| 3 | Every item has EN+TR name and lore | PASS |
| 4 | 40 normal customers in 8 archetypes; 20 special customers | PASS |
| 5 | 20 stories × 3 stages; 320 story lines per language | PASS |
| 6 | Basil Crowe: 104 lines per language | PASS |
| 7 | 60 world events, 17 rift modifiers, 8 in-rift events | PASS |
| 8 | 48 achievements, 24 daily-goal templates | PASS |
| 9 | EN and TR have identical key sets (1,673 keys), no empty strings | PASS |
| 10 | `{placeholders}` match between EN and TR for every key | PASS |
| 11 | Every literal `t('key')` in the source exists (307 keys) | PASS |
| 12 | Start: 40 coin, 2 crystals, Rusty Horseshoe 12 / Old Whisky Bottle 10 / Small Bar Chit 7 | PASS |
| 13 | Research 180/500/850/1300/1900; upgrades + research total 11,890 | PASS |
| 14 | Crystal exchange and Emergency rift are gone; rift types have no timer | PASS |
| 15 | Opening a rift is free; each pull costs exactly 1 crystal, misses included | PASS |
| 16 | A rift cannot open with 0 crystals; one rift per night | PASS |
| 17 | Crystal fragments are free; Second Chance refunds the first miss | PASS |
| 18 | Stable widens the green zone, Unstable narrows it; claw level reduces slips (Rare: 0.25 → 0.06) | PASS |
| 19 | In-rift events fire after the k-th pull, not on a clock | PASS |
| 20 | 2 free crystals each morning, only below the cap of 10 | PASS |
| 21 | Gold Pass adds +2 per morning on top of the cap while active | PASS |
| 22 | Reward ads: at most 3 crystals per in-game day; counter resets next morning | PASS |
| 23 | Interstitial every 3rd day, once, never with Remove Ads | PASS |
| 24 | Purchases credited once per receipt; entitlements survive a save wipe | PASS |
| 25 | About half of ordinary visitors are sellers (92 of 172 across 40 seeds) | PASS |
| 26 | Day 1 opens with a buyer and includes a seller (200 seeds) | PASS |
| 27 | Seller haggling: low offers cost patience and lower the ask; a deal pays coin and stocks the item | PASS |
| 28 | Insulting lowball costs 2 patience; cannot offer more coin than you have | PASS |
| 29 | Inspection reveals layers in order, limited by shop level, and exposes overstated condition | PASS |
| 30 | Replicas: low value, look genuine until a buyer notices; never discovered, restored or delivered | PASS |
| 31 | Doubtful goods: report +1 rep; buying knowingly −1 rep; may be confiscated in the morning | PASS |
| 32 | A schema-3 save made mid-rift (timed 1.0.0 rift) loads into V2 | PASS |
| 33 | "Suggest another item" costs 1 patience, swaps when compatible, never repeats | PASS |
| 34 | Same seed → identical 15-day run (determinism) | PASS |
| 35 | 100-day economy run, no ads: never negative or NaN; first upgrade day 3, Rome day 9, Far Future day 81; 106 items bought from sellers | PASS |
| 36 | Seeds 101/202/303, skill 0.2/0.8/0.5, 0/1/3 ads a day: Rome days 7–10, Viking days 19–24 | PASS |
| 37 | Save round-trip preserves the whole state | PASS |
| 38 | A/B slots: corrupting the newest slot loads the previous save and flags recovery | PASS |
| 39 | Tampered checksum rejected; old schema migrates and is sanitised | PASS |
| 40 | Export/import code round-trips | PASS |
| 41 | A failed purchase rolls back and charges nothing | PASS |

Raw output: `tests/results.json`.

## 2. Browser end-to-end tests — `node tests/e2e.js` → 5/5 viewports, 35/35 checks each, PASS

Each viewport plays the loop on the built standalone file with real clicks and key presses.
Viewports: 1920×1080, 1280×720, 960×540, 800×450, and mobile landscape (iPhone 13 emulation:
844×390, touch, DPR 3). The suite passed 5 consecutive runs (with `--shots`) after the last
fixes.

Checks run at every viewport:
- **Menu:** renders, boot overlay is removed, New Career button is fully inside the viewport.
- **Morning:** newspaper opens automatically. Tutorial "Got it" and "Skip tutorial" both work.
- **Start values:** 40 coin, 2 crystals, 3 items.
- **Day:** buyer controls (Accept, Counter, Decline, price box) and seller controls (Pay, Make
  offer, Inspect, Pass, price box) are inside the viewport. Sellers are inspected, offered 70 % of
  the ask, then paid or passed. The day ends through Close shop with at least one sale (recorded
  run at 1920×1080: 2 sales, 3 sellers, 3 purchases).
- **Night:** prep phase shows, Open rift button is inside the viewport. Opening is free.
- **Rift:**
  - The GRAB button is inside the viewport. Clicking a target on the canvas extends the claw.
  - **Background-tab rule:** while the page is hidden, rift time does not advance (0.88 s → 0.88 s
    over 1.5 s). The rift auto-pauses and resumes after the pause window is closed.
  - One pull spends exactly one crystal (2 → 1).
  - Pulling until empty shows the out-of-crystals panel; the rift does not end on its own.
  - The panel offers Watch ad and Leave. The web test-ad placeholder is labelled as a test ad;
    claiming after 3 s grants exactly 1 crystal (0 → 1).
  - Leaving opens the night summary with loot recorded.
- **Next day:** day 2 starts only after the explicit button press, with +2 free crystals (0 → 2).
- **Store:** lists 5 products; the web build offers no way to charge.
- **Persistence:** after a page reload, Continue is offered and day, coin and inventory are
  restored exactly.
- **Interstitial:** closing day 3 shows the interstitial placeholder over the closing report; after
  it, the night begins.
- **Language:** switching EN↔TR updates the document. No missing translation lookups during play.
- **No console errors** and **no network requests.** Every non-`file:`/`data:` request is blocked
  and recorded; none occurred.

Raw output: `tests/e2e_results.json`.

## 3. Acceptance criteria

### V2 decisions (`DESIGN_V2.md`)

| Criterion | Status | Notes |
|---|---|---|
| Rift: no timer, 1 crystal = 1 pull, 6–8 objects | PASS | tests 14–16, e2e |
| 2 free crystals a day, cap 10 for free crystals only | PASS | test 20, e2e (day 2: 0 → 2) |
| No coin → crystal exchange | PASS | test 14; Services screen no longer offers it |
| Claw upgrades: wider green, fewer slips on rare items, extra loot; sync mini-game kept | PASS | test 18, config |
| Rift types are a free difficulty choice | PASS | tests 15, 18; night-prep screenshot |
| 5–6 customers a day (up to 8), about half sellers | PASS | test 25 (53 % sellers), config |
| Sellers: haggling, hidden condition, replicas, doubtful goods, inspection | PASS | tests 27–31, e2e, screenshot `03b_seller` |
| Day trading is the main economy | PASS (sim) | 100-day run: 106 items bought from sellers; rift pulls are limited to 2–5 a day |
| Reward ad +1 crystal, max 3 a day | PASS (logic, web placeholder) / NOT RUN (AdMob) | test 22, e2e |
| Interstitial at day end every 3 days; Remove Ads removes it | PASS (logic, web placeholder) / NOT RUN (AdMob) | test 23, e2e |
| Remove Ads, crystal packs, Gold Pass 30 days non-renewing | PASS (logic) / NOT RUN (store) | test 24; screenshot `12_store` |
| Consent before personalised ads (UMP) | NOT RUN | Code calls `requestConsentInfo` / `showConsentForm` on device; no device here |
| Old saves keep working | PASS | test 32 (schema 3 mid-rift → schema 4) |
| First upgrade within a few days | PASS (sim) | Day 3 |
| Rome research | PASS (sim, estimate) | Day 9 (7–10 across seeds). At 3–5 min a day: about 27–45 min |
| Far Future research at 75–120 days (5–8 h) | PASS (sim, estimate) | Day 81 with no ads, about 70 with 3 ads a day. Not measured with real players |
| 20–30 h of total progression | NOT RUN | Needs real-player data; the bot only measures research milestones |

### Original brief (still valid)

| Criterion | Status | Notes |
|---|---|---|
| Fully playable, offline, standalone file | PASS | e2e: no network requests; one HTML file, no external assets |
| Phase flow BOOT → MENU → DAY → DAY CLOSE → NIGHT PREP → RIFT → SUMMARY → next day | PASS | e2e |
| No day timer; one rift per night; next day only on explicit action | PASS | e2e + test 16 |
| Nothing charged before confirmation | PASS | test 41; opening a rift is free, a pull is charged on GRAB |
| Background tab does not consume rift time | PASS | e2e |
| Skippable and replayable tutorial | PASS | e2e (Got it / Skip); Settings → Replay tutorial |
| Negotiation: accept / counter / suggest another / reject | PASS | e2e; test 33 covers suggest |
| 6 shop levels, 6 claw levels | PASS | config + test 13; screenshots `02_shop_lv1-6` (values changed for V2) |
| 6 era behaviours, 17 modifiers, 8 in-rift events | PASS | tests 7, 19; screenshots `10_rift_*` |
| 270 procedural items at 64×64 + atlases | PASS | test 1; `docs/screenshots/atlas_items_*.png` |
| Rival with 100+ lines and weekly contest, 60 world events, newspaper, Chronopedia | PASS | tests 6, 7, 35; screenshots `04`, `05`, `06` |
| 24 goals, 48 achievements, reputation 0–100 with titles | PASS | test 8 |
| WebAudio: 9 loops + SFX, separate music/SFX sliders | PASS (code) / NOT RUN (listening) | Nobody listened to it in this environment |
| Full TR + EN | PASS | tests 9–11, e2e |
| Saves with A/B slots, checksum, migration, recovery | PASS | tests 37–40 |
| Viewports 1920×1080, 1280×720, 960×540, 800×450, mobile landscape; no console errors | PASS | e2e at all five |

## 4. Visual review (manual, from screenshots)

PASS:
- Main menu (EN/TR), shop levels 1–6, buyer negotiation, seller after an inspection
  (`03b_seller`), newspaper, rival ledger, Chronopedia (items and customers), inventory, settings,
  store (`12_store`), night prep with the three rift types, all six era rifts, the
  out-of-crystals panel (`10b_rift_out_of_crystals`), night summary.
- The seller panel was also checked in Turkish with a doubtful item revealed (Report button
  shown). The row was too wide there; fixed, see `CHANGELOG.md`.
- Item atlases for all six eras plus Easter eggs, and the customer portrait atlas (40 normal,
  20 special, 6 Basil looks).
- Files are in `docs/screenshots/`.

Issues found and fixed during the review are listed in `CHANGELOG.md` ("Fixes during V2
integration", and "Fixes during integration" for 1.0.0).

## 5. Not run / known limitations

| Item | Status | Notes |
|---|---|---|
| Real devices (iOS Safari, Android Chrome), Firefox, Safari desktop | NOT RUN | Only Chromium is available. Mobile was emulated |
| Audio quality and mix | NOT RUN | Needs a listening test |
| Low-end device performance | NOT RUN | Scenes are cached canvases; per-frame work is small, but not profiled |
| Screen reader support | NOT RUN | Canvas game; buttons are real `<button>` elements with text |
| Touch target size at small viewports | KNOWN ISSUE | The fixed 1920×1080 stage scales down. At 844×390 a standard button is about 23 CSS px tall (GRAB is about 83 px). This is below the 44 px guideline. All controls are reachable and passed the e2e clicks. **Now that the target is a phone app, this should be fixed before a store release** (a phone layout, or larger controls below a width threshold) |
| AdMob on a device (rewarded, interstitial, UMP consent) | NOT RUN | No device or Capacitor project here. The adapter uses Google's public test ad units |
| Store purchases on a device (CdvPurchase) | NOT RUN | Products must be created in Play Console / App Store Connect with the ids in `src/js/systems/monet.js` |
| Server-side receipt validation | NOT DONE | Receipts are verified locally only; a validator is needed before release to resist tampering |
| iOS App Tracking Transparency prompt | NOT DONE | Needed if personalised ads are used on iOS |
| Capacitor project and store packaging | NOT DONE | Needs a local build machine and developer accounts |
| Rival balance | KNOWN ISSUE | In the bot runs Basil wins almost every weekly contest (0 of 17 with no ads, 3 of 17 with 3 ads a day). His sales target was not retuned for the lower V2 income |
| Real-player pacing | NOT RUN | The progression times above are estimates from the bot plus an assumed minutes-per-day |
| GDD conformance | NOT RUN | `Chrono_Smuggler_Master_GDD.md` was not supplied; decisions are listed in `CHANGELOG.md` |
