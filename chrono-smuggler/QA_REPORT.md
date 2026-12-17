# QA Report — Chrono Smuggler 1.0.0

Statuses: **PASS** means checked and met. **FAIL** means checked and not met. **NOT RUN** means
not checked in this environment. **DEVIATION** means it works, but differs from the brief.

Test environment: Linux container, Node 22, Playwright + Chromium (headless). Build under test:
`dist/ChronoSmuggler_Standalone.html` (about 496 KB, one file).

## 1. Automated logic tests — `node tests/run.js` → 25/25 PASS

| # | Test | Result |
|---|---|---|
| 1 | 270 items: 6 eras × 40 + 30 Easter eggs, unique ids | PASS |
| 2 | Every era has Common / Uncommon / Rare / Artifact items | PASS |
| 3 | Every item has EN+TR name and lore | PASS |
| 4 | 40 normal customers in 8 archetypes; 20 special customers | PASS |
| 5 | 20 stories × 3 stages; 320 story lines per language (≥300 required) | PASS |
| 6 | Basil Crowe: 104 lines per language (≥100 required) | PASS |
| 7 | 60 world events, 17 rift modifiers, 8 in-rift events | PASS |
| 8 | 48 achievements, 24 daily-goal templates | PASS |
| 9 | EN and TR have identical key sets (1,569 keys), no empty strings | PASS |
| 10 | `{placeholders}` match between EN and TR for every key | PASS |
| 11 | Every literal `t('key')` in the source exists (240 keys) | PASS |
| 12 | Start: 50 coin, 3 crystals, Rusty Horseshoe 12 / Old Whisky Bottle 10 / Small Bar Chit 7 | PASS |
| 13 | Research 100/250/500/900/1500; upgrades + research total 6,550 | PASS |
| 14 | Rift crystal cost per era 1/2, 1/2, 2/4, 2/4, 3/6, 3/6; Emergency free | PASS |
| 15 | Crystal exchange 25, +5 per purchase in the same day | PASS |
| 16 | Paradox chance 5 / 12 / 25 % | PASS |
| 17 | Same seed → identical 15-day run (determinism) | PASS |
| 18 | 60-day economy run: never negative or NaN; first upgrade day 3, Rome day 5, Far Future day 27 | PASS |
| 19 | Seeds 101/202/303 at skill 0.2/0.8/0.5: Rome day 5, Far Future days 24–25 | PASS |
| 20 | Save round-trip preserves the whole state | PASS |
| 21 | A/B slots: corrupting the newest slot loads the previous save and flags recovery | PASS |
| 22 | Tampered checksum rejected; schema v1 save migrates to v3 and is sanitised | PASS |
| 23 | Export/import code round-trips | PASS |
| 24 | A failed purchase rolls back and charges nothing | PASS |
| 25 | "Suggest another item" costs 1 patience, swaps the item when compatible, refuses repeats (7 swaps, 1 refusal across seeds) | PASS |

Raw output: `tests/results.json`.

## 2. Browser end-to-end tests — `node tests/e2e.js` → 5/5 viewports, 24/24 checks each, PASS

Each viewport plays a full loop on the built standalone file with real clicks and key presses.
Viewports: 1920×1080, 1280×720, 960×540, 800×450, and mobile landscape (iPhone 13 emulation:
844×390, touch, DPR 3).

Checks run at every viewport:
- **Menu:** renders, boot overlay is removed, New Career button is fully inside the viewport.
- **Morning:** newspaper opens automatically. Tutorial "Got it" and "Skip tutorial" both work.
- **Start values:** 50 coin, 3 crystals, 3 items.
- **Day:** negotiation controls (Accept, Counter, Decline, price box) are inside the viewport. The
  price box is typed into and countered; offers are accepted. The day ends through Close shop
  with at least one sale (3 sales in the recorded run).
- **Night:** prep phase shows, Open rift button is inside the viewport. Opening a rift charges
  exactly 1 crystal (Wild West, Stable).
- **Rift:**
  - The GRAB button is inside the viewport. Clicking a target on the canvas extends the claw.
  - **Background-tab rule:** while the page is hidden, rift time does not advance (0.87 s → 0.87 s
    over 1.5 s). The rift auto-pauses and resumes after the pause window is closed.
  - The rift ends in the night summary with loot recorded (10 objects at 1920×1080).
- **Next day:** day 2 starts only after the explicit button press. The daily free crystal is
  granted.
- **Persistence:** after a page reload, Continue is offered and day, coin and inventory are
  restored exactly.
- **Language:** switching EN↔TR updates the document. No missing translation lookups during play.
- **No console errors** and **no network requests.** Every non-`file:`/`data:` request is blocked
  and recorded; none occurred.

Raw output: `tests/e2e_results.json`.

## 3. Brief acceptance criteria

| Criterion | Status | Notes |
|---|---|---|
| Fully playable, offline, standalone file | PASS | e2e: no network requests; one HTML file, no external assets |
| Phase flow BOOT → MENU → DAY → DAY CLOSE → NIGHT PREP → RIFT → SUMMARY → next day | PASS | e2e |
| No day timer; one rift per night; next day only on explicit action | PASS | e2e + code (`riftDone`) |
| Nothing charged before confirmation | PASS | Costs are taken inside `Rift.open` / upgrade actions only; test 24 |
| Background tab does not consume rift time | PASS | e2e |
| Skippable and replayable tutorial | PASS | e2e (Got it / Skip); Settings → Replay tutorial |
| Negotiation: accept / counter / suggest another / reject | PASS | e2e covers accept, counter and reject; logic test 25 covers suggest |
| 6 shop levels, 6 claw levels, values from the brief | PASS | config + test 13; screenshots `02_shop_lv1-6` |
| Rift types, 6 era behaviours, 17 modifiers, 8 in-rift events | PASS | tests 7, 14, 16; screenshots `10_rift_*` |
| 270 procedural items at 64×64 + atlases | PASS | test 1; `docs/screenshots/atlas_items_*.png` |
| 6 order types, rival with 100+ lines and weekly 50/25/25 contest | PASS | tests 6 and 18 (contest runs in the sim); screenshot `05_rival_ledger` |
| 60 world events, paradox 5/12/25 %, newspaper, Chronopedia | PASS | tests 7, 16; screenshots `04_newspaper`, `06_chronopedia*` |
| Milestones, 24 goals, 48 achievements, reputation 0–100 with titles, endgame without reset | PASS | tests 8, 18 (endgame flag reached on day 26 in the sim) |
| Pixel font for headings only, system font for body | PASS | Visual review |
| WebAudio: 9 loops + SFX, separate music/SFX sliders | PASS (code) / NOT RUN (listening) | Audio runs without errors headless; nobody listened to it in this environment |
| Full TR + EN | PASS | tests 9–11, e2e |
| Settings, saves with A/B slots, checksum, migration, recovery | PASS | tests 20–23 |
| Viewports 1920×1080, 1280×720, 960×540, 800×450, mobile landscape | PASS | e2e at all five |
| No console errors | PASS | e2e at all five |
| First upgrade within a few days | PASS | Day 3 (sim) |
| Rome research at 20–35 minutes | DEVIATION (estimate) | Sim reaches Rome on day 5. At about 6–10 real minutes per day that is about 30–50 min |
| Far Future research at 5–8 hours | DEVIATION (estimate) | Sim reaches Far Future on days 24–27, about 3–4.5 h for an efficient player. A slower human may land in range. Not measured with real players |

## 4. Visual review (manual, from screenshots)

PASS:
- Main menu (EN/TR), shop levels 1–6, negotiation, newspaper, rival ledger, Chronopedia (items
  and customers), inventory, settings, night prep, all six era rifts, night summary.
- Item atlases for all six eras plus Easter eggs, and the customer portrait atlas (40 normal,
  20 special, 6 Basil looks).
- Files are in `docs/screenshots/`.

Issues found and fixed during the review are listed in `CHANGELOG.md` ("Fixes during
integration").

## 5. Not run / known limitations

| Item | Status | Notes |
|---|---|---|
| Real devices (iOS Safari, Android Chrome), Firefox, Safari desktop | NOT RUN | Only Chromium is available. Mobile was emulated |
| Audio quality and mix | NOT RUN | Needs a listening test |
| Low-end device performance | NOT RUN | Scenes are cached canvases; per-frame work is small, but not profiled |
| Screen reader support | NOT RUN | Canvas game; buttons are real `<button>` elements with text |
| Touch target size at small viewports | KNOWN ISSUE | The fixed 1920×1080 stage scales down. At 844×390 a standard button is about 23 CSS px tall (GRAB is about 83 px). This is below the 44 px guideline. All controls are reachable and passed the e2e clicks |
| Real-player pacing | NOT RUN | The progression times above are estimates from the bot plus an assumed minutes-per-day |
| GDD conformance | NOT RUN | `Chrono_Smuggler_Master_GDD.md` was not supplied; decisions are listed in `CHANGELOG.md` |
