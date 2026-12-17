# Changelog

## 1.0.0 — first complete build

The first playable release of Chrono Smuggler: a complete day/night loop, all content systems, and
TR/EN localisation, built into one offline HTML file.

### Decisions taken without the GDD

The master prompt refers to `Chrono_Smuggler_Master_GDD.md`, but that file was not supplied. The
master prompt says to decide open details without asking. These decisions were made and kept
consistent across the game:

- **Item roster.** All 270 antiques (names in both languages, lore, rarity, weight, fragility,
  instability, base value and pixel-art recipe) were written from scratch. The only names fixed by
  the brief are the three starting items: Rusty Horseshoe 12, Old Whisky Bottle 10, Small Bar Chit 7.
  - Each era has 40 items: 20 Common, 10 Uncommon, 7 Rare, 3 Artifact.
  - Plus 30 Easter eggs that can appear in any era.
- **Customers.**
  - 8 archetypes, each with its own patience, haggling tolerance, rarity interest and wallet size:
    collector, historian, haggler, wealthy, techie, mystery, hasty, nostalgic.
  - 40 named normal customers (5 per archetype).
  - 20 special customers, each with a 3-chapter story (intro, waiting and delivery lines per chapter).
  - Basil Crowe is the rival, with 8 strategies that shift the market and his weekly score:
    price war, collector hunt, advertisement, luxury focus, budget deals, research investment,
    false history, friendly truce.
- **Era behaviours in rifts.**
  - Wild West: dust gusts push objects sideways.
  - Rome: heavy relics drift and retract more slowly.
  - Viking: icy currents make objects slide.
  - Egypt: fragile goods lose more condition on a yellow grab.
  - Japan: gentle waves bob objects up and down.
  - Far Future: glitches make objects blink to new spots.
- **Rift sync.**
  - A marker sweeps a bar. The result is decided when you press GRAB, so lag during the retract
    animation cannot change it.
  - Green zone: perfect catch, 100% condition.
  - Yellow zone: damaged catch, 85% / 70% / 55% condition depending on fragility.
  - Red zone: the object slips and cannot be targeted for 2.2 s.
  - Green width depends on rarity, claw level and modifiers, clamped to 8–65% of the bar.
- **Negotiation.**
  - Each customer has a hidden budget, limited by their archetype wallet, shop level and
    reputation.
  - Counter-offers within their tolerance are accepted. Greedy counters (≥130% of the offer)
    cost patience faster.
  - The interest hint (keen / open / tight / final) is the only window into their budget.
  - "Suggest another item" works when the alternative is the same era, or a rarity they want.
- **Reputation.** Starts at 10.
  - +1 for every 8 fair sales, −1 when a customer storms out.
  - +1 per order (+2 for hard orders), +1 per story chapter (+3 for the last), +2 for winning
    the weekly contest.
  - Titles change at 0, 20, 40, 60, 80 and 100.
- **Unlocks.**
  - Standard rifts unlock after the first rift.
  - Unstable rifts need claw level 3 and 10 normal rifts.
  - The Emergency rift is free, short and plain. It is offered only when you cannot afford any
    rift, so you can never get stuck.
- **Research gates.** Each era needs:
  - the previous era researched;
  - shop level = era number and claw level = era number;
  - 8 / 10 / 12 / 14 / 16 discoveries from the previous era;
  - the coin cost from the brief.

### Balance tuning (from the headless economy simulator, `tools/sim.js`)

The first tuning pass was far too generous: an average bot reached shop level 5 by day 6 and
maxed everything by day 17. These changes slowed it down:

- **Customer wallets** are capped by archetype: collector 28, historian 20, haggler 11,
  wealthy 50, techie 22, mystery 25, hasty 14, nostalgic 14.
  - Wallets scale by +25% per shop level and by reputation (÷250).
  - Customers prefer items they can afford: weighted by (wallet / price)², so a poor customer
    rarely asks for an artifact.
- **Item values.** Uncommon base values cut by about 28% and Rare by about 25%.
- **Reputation from fair sales.** Was +1 per sale; now +1 per 8 fair sales.
- **Rewards.**
  - Story delivery: 30% of the listed coin reward plus the item's market value; crystals halved,
    rounded up.
  - Orders: crystals only for hard orders.
  - Daily goal coin ×0.6.
  - Milestone rewards reduced (see `config.js`).

Results with the bot at average skill (seed 777, skill 0.5):

| Milestone | Day |
|---|---|
| First upgrade | 3 |
| Ancient Rome researched | 5 |
| Shop level 6 | 13 |
| Claw level 6 | 18 |
| Far Future researched | 27 |

Other seeds and skill levels gave Rome on day 5 and Far Future on days 23–25. A human day (news,
4–10 customers, night prep, a 40–65 s rift) takes roughly 6–10 minutes. That puts Rome at about
30–50 minutes and Far Future at about 3–4.5 hours for an efficient player. This is near the brief's
targets of 20–35 minutes and 5–8 hours, and a careful player will be slower than the bot. It is
recorded as a known deviation in `QA_REPORT.md`.

### Engineering

- **Scripts and saves.**
  - Plain ES2020 scripts in a global `CS` namespace. No frameworks, no build-time dependencies.
  - The logic layer has no DOM access and runs in Node for tests.
  - Seeded RNG everywhere. No RNG state is stored, so a reload replays the same customers and
    rift layout.
  - Every state change goes through `Game.act`: snapshot, run, roll back on failure, invariant
    check, save. A failed purchase can never charge.
  - A/B save slots with sequence numbers and checksums, schema migration (v1→v3), and
    export/import.
- **Visuals and audio.**
  - All visuals are procedural: a 64×64 item renderer with 270 recipes, layered portraits,
    raster scenes at 480×270 scaled with nearest-neighbour, and a 5×7 pixel font (incl. ÇĞİÖŞÜ)
    used only for headings.
  - All audio is procedural WebAudio. Nine seeded loops (each with its own BPM, mode, chord
    progression and drum pattern) and about 23 synthesised SFX. Audio starts on the first user
    gesture and is suspended when the tab is hidden.
- **Timing and layout.**
  - The rift clock only advances in the render loop while visible and unpaused. Frame delta is
    clamped to 0.1 s. Hiding the tab or losing focus auto-pauses the rift.
  - A fixed 1920×1080 UI stage is scaled to fit any viewport. A rotate-device notice appears in
    portrait on small screens.

### Fixes during integration

- The rift HUD hid the claw. The rift HUD now sits top-left, and the main HUD is reduced to a
  pause button during rifts.
- A CSS class collision (`.night`) moved the day badge into the night panel.
- Space or the GRAB button with no target selected did nothing. It now auto-targets the hovered
  object, or the one nearest the claw.
- New-game discovery toasts for the starting items were suppressed.
- Panel tutorial tips are held back while a modal is open, so the welcome tip shows over the
  newspaper.
- The pixel font upper-cased English with Turkish rules ("NİGHT"). Casing now follows the active
  language.
- An empty "no hint" string was filled in, and a "1 crystals" plural fixed.
- A warning toast now appears when the browser blocks `localStorage`.
