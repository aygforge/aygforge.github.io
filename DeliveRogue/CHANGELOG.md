# Changelog

## 0.14.2-phase13c — Courier: 4 static views
- Courier art replaced by the new 4-view sheet (front / right / left / rear, one frame each, no frame animation);
  the earlier 24-frame sheet is dropped. `pack_courier_art.py` defaults to this layout (`layout: views`), the runtime
  supports any frame count per view; optional riding bob in `artConfig.courier.bob` (off).

## 0.14.1-phase13b — Real courier art (default skin)
- `tools/pack_courier_art.py`: cuts the courier sheet (4 views × 3 idle + 3 ride frames), removes the black background
  with a gap-safe flood fill + soft fringe, packs `public/art/courier/SKIN_DEFAULT.webp` + `src/data/courierArt.js`.
- `core/CourierSprites.js` + `Art.courier` / renderer: front / rear / left / right rows (right row used directly, no
  mirroring), idle cycle while standing, ride cycle while moving; Garage, avatar and menu previews use it too.
  On-screen height 48 (`artConfig.courier`, NEW DESIGN). Other skins keep the procedural courier for now.
- The sheet's FRONT ride frames are side views, so riding down cycles the front idle frames.
- Standalone build embeds the courier atlas too. `test:modes`: pinned test day (the Daily rollback check assumed the
  real date was 2026-12-10).

## 0.14.0-phase13a — Asset integration, batch 1: enemies of COF / BRG / SUS / DON / DES
- **Importer** `tools/pack_enemy_art.py` (`npm run art:enemies -- <folders>`, Pillow): validates file names
  (`<EP>_<N|E>_<Name>_<W|A|D> (1-4).png`), catalog ids, 12 frames per enemy and the pixel size per role, then packs one
  WebP atlas per enemy (4 × 3 cells: Walk / Attack / Dead, frames bottom-centred) into `public/art/enemies/` and
  generates `src/data/enemyArt.js`. 540 PNG (19 MB) → 45 atlases (4.6 MB).
- **Runtime** `core/EnemySprites.js`: lazy, non-blocking atlas loading; each frame sliced once at on-screen resolution
  (lower in low-quality mode). Enemies without art (bosses, PIZ…TAC) or a failed load keep the procedural sprites.
- **Renderer**: Walk while moving (idle cycles slowly), Attack during wind-up / strike / charge states, Dead frames
  inside the existing 0.35 s death window with a fade at the end; soft ground shadow; health bar / markers follow the
  real art height. Hitboxes, AI and timings unchanged (visual state kept outside the simulated entities).
- On-screen size = procedural height × 1.6, Normal ≥ 30, Elite ≥ 64 logical px (`src/data/artConfig.js`, NEW DESIGN).
- Portraits (RunPrep threats, fight intro, Courier Book) switch to the real art as soon as it is loaded.
- Tests: `tests/smoke/art_runtime.mjs` (`npm run test:art`), screenshots `docs/screenshots/phase13`.

## 0.13.0-phase12 — Economy & Platform
- **Economy config** `src/data/economy.js` (single source): episode start / boss values E1 100/400 … E10 370/1500,
  rising chapter base (+7 %/chapter, district final ×1.9, NEW DESIGN; old table kept as `legacyCoins`), §15 formula
  `round(base × (1 + first .5 + perf 2★ .15 / 3★ .30 + package + risk .10) × mode)`, Nightmare ×2.
- **Anti fail-farming**: consolation only with ≥ 30 % progress and ≥ 15 s, decays ×1 / ×0.5 / ×0.25 / 0 on repeated
  fails of the same chapter (XP too), reset by a success (`save.econ.fails`).
- **Platform adapter** rewritten as the native bridge contract (`ads.showRewarded`, `billing.products / purchase /
  restore / finish`, `window.DeliveRogueOnPurchase`). Browser build: no provider → no ad / store UI, nothing granted.
  Test stub only in `?debug=1` / unit tests, never persisted.
- **5 rewarded ads** (`systems/Monetization.js`): delivery double (once per run), emergency revival (Campaign /
  Nightmare, HP or timer fail, once per run: 50 % HP, package +30 %, +15 s, 3 s invulnerability, boss / spawns not
  reset, offered before settlement, no mastery / no-damage record), extra skill reroll, daily gift 250 (1/day),
  garage bonus 500 (2/day). Earned + unseen token only; cancel / fail / no fill pay nothing; one ad at a time.
- **5 IAP products** with a purchase-token ledger: verified-only grant, duplicate / retry / late callbacks pay once,
  pending → purchased, canceled / failed / unverified nothing, non-consumables once + restore, refund removes the
  supporter badge, consumables consumed / non-consumables acknowledged. Store modal (`ui/StoreUI.js`) from the coin "+".
- **Optional coin sinks**: extra skill reroll 100 / 250 (Campaign / Nightmare), daily task refresh 150 (1/day,
  unfinished tasks only).
- UI: revive overlay, extra reroll buttons, RunSummary double row + risk / fail-streak badges, Garage and MetaHub ad
  rows, supporter ♥ on the profile chip.
- Tests: `tests/unit/economy.test.mjs` (9), `tests/smoke/econ_runtime.mjs` (`npm run test:econ`, 26 checks,
  screenshots `docs/screenshots/phase12`). `tools/economy_report.mjs` → `docs/ECONOMY.md`.

## 0.12.0-phase11 — Complete MetaHub
- **Canonical telemetry** (`systems/Meta.js` → `save.tele`): one commit per settled run (campaign + all 5 endgame modes,
  same path), guarded by the run sequence + run id list; counters for deliveries (by mode / district / package),
  kills, elites, bosses, package quality 70/90/100, fast, hazard routes, no-damage, multi-drop, risky, picks, drops,
  run coins, new stars / mastery, evolutions, Boss Rush steps. Every task, contract and milestone reads it (or real
  save state) — never UI counters. Typed `RUN_SETTLED` / `REWARD_CLAIMED` events on the EventBus. Older saves seed the
  telemetry from their lifetime stats (contracts keep earlier progress).
- **Courier Career**: levels 1–100 (`100 + 60·(L−1)` XP, hard cap), 7 ranks (Rookie 1 · Street 10 · Express Rider 20 ·
  Elite 35 · Master 50 · Legendary 75 · Delivery Grandmaster 100), no stat bonus, no campaign gate. Level rewards
  5 × level coins, +300 on a new rank (NEW DESIGN), paid once per level (ledger `lvl:<n>`, also retroactively).
  Successful endgame-mode deliveries give courier XP (TA 30 / Daily 60 / Endless 25 / Boss Rush 40, NEW DESIGN; failed
  runs keep the existing limited rule). Profile screen with 12 real stats.
- **Daily** 3 tasks/day from **30** templates, **Weekly** 5/week from **25** templates (local midnight / Monday),
  deterministic per period, only templates whose content is open (no impossible locked task), progress = telemetry −
  period snapshot, set bonus 250 / 1000, task XP 20 / 60 (NEW DESIGN). Periods only move forward (clock rollback keeps
  the current one); finished-but-unclaimed tasks / set bonus / event tiers move to a **pending list** on rollover —
  rewards are never lost, no streak penalty.
- **Special Events**: 12 calendar events (Coffee Festival … Nightmare Week), one per week, rotation skips events whose
  content is locked; each has a run-coin bonus for matching deliveries (paid once per run, ledger `evb:<seq>`) and a
  3-tier task (400 / 800 / 1500, NEW DESIGN). No server, not a mode.
- **Delivery Board**: 12 contracts × 5 tiers = **60**, claimed in order (ledger `contract:<id>:<tier>`); thresholds /
  Professional rewards from the master prompt, other rewards scaled (NEW DESIGN). The 8 original board quests stay as
  "Starter Tasks" with their claim state.
- **60 milestones** (10 delivery · 10 combat · 10 boss · 8 garage/economy · 8 skill/evolution · 8 endgame · 6 hidden);
  the 19 earlier ids keep id / name / reward / claim state. Hidden ones show ??? until earned.
- **Courier Book 216** = 10 districts + 100 monsters (encounters / defeats / boss best time) + 8 upgrades + 60 skills +
  20 evolutions (recipe hidden until discovered, hint shows the first ingredient) + 12 packages + 6 skins; unknown
  entries are silhouettes / ???.
- **Trophy Room 36** = 10 Restaurant Champions + 10 District Grandmasters (36★ badge) + 10 Nightmare Champions + 6
  endgame (Endless 25 / 50, all 30 trials Gold+, 7 Daily clears, Grand Boss Rush, Nightmare complete); visual only.
  The Garage trophy door shows the same room.
- MetaHub UI: live Daily / Weekly / Event panels (no more "coming soon"), career strip, trophy button, board with
  pending rewards + contracts + starter tasks, milestone category tabs, book tabs with counts; RunSummary shows the
  event bonus, level rewards and new milestones (campaign + modes).
- `core/Clock.js`: one injectable local clock for Daily mode, tasks and events.
- Tests: `tests/unit/meta.test.mjs` (9), `tests/smoke/meta_runtime.mjs` (`npm run test:meta`, screenshots
  `docs/screenshots/phase11/`).

## 0.11.0-phase10 — Complete Endgame
- **GameModeController** (`src/systems/GameModeController.js`): unlock rules, start config (`spec` → `Game.start` opts),
  chains, records, reward rules for the 5 endgame modes. Campaign settlement unchanged; mode runs settle through
  `ModeHook` and never write campaign completion / stars / unlocks / boss clears / Mystery state.
- Runtime hooks in `DistrictRuntimeCore.start(n, opts)`: `mode`, `mm` (modifier block: enemy HP / dmg / speed, hazard,
  elite / boss HP, timer, courier HP / dmg / speed / fire interval / range / crit, package HP / dmg, cart speed, steam
  idle, control loss, extra enemies, reward goals), `seed`, `nm`, `noGarage`, `picks`, `noLevelPicks`, `carry`,
  `skills`, `startAt: 'arena'`. All defaults = campaign behaviour (regressions unchanged).
- **Nightmare** (E10): own save namespace `nm` (120 chapters, 360 stars, 240 mastery, own unlock + boss gate); enemy HP
  ×1.60, dmg ×1.40, speed ×1.15, hazard ×1.35, reward ×2 (master prompt); every variant-safe segment uses a
  non-canonical variant; bosses draw from the next phase's pool plus chained pairs (different combos); garage active.
  Campaign + Nightmare = **720 stars / 480 mastery**.
- **Time Attack** (E1): 30 trials (chapters 3 / 7 / 10 of each district), fixed seed, base stats (no garage), one fixed
  skill, no level-up picks; Platinum / Gold / Silver / Bronze = fast target × 0.75 / 0.9 / 1.05 / 1.3 (NEW DESIGN);
  4 grade rewards per trial = **120 one-time rewards** (250 / 150 / 100 / 50, NEW DESIGN); failed run is no record.
- **Daily** (E1): seed from date + config version + cohort, fixed in the save on first entry, 0–2 compatible modifiers,
  one special reward per day (300 + run coins with modifier goals, NEW DESIGN), monotonic last-seen date (clock rollback
  reopens nothing), daily best score.
- **Endless** (E3): chain of deliveries, HP / run XP / skills persist, every 5th delivery is a beaten boss, difficulty
  curve HP ×1/1.3/1.7/2.5/3.3 and dmg ×1/1.2/1.45/1.95/2.45 at deliveries 1/5/10/20/30 (master prompt), support choice
  +15 % HP / +1 skill / +150 coins, saved at every delivery boundary (resume after reload), death or quit ends and
  records longest chain / score / bosses / build. Delivery coins 60 +8 %/delivery, boss ×3 (NEW DESIGN).
- **Boss Rush**: Mini 3 (E3) / Advanced 5 (E5) / Grand 10 (E10) beaten bosses; each step starts just below the arena
  (route before it skipped, its heals spent), short delivery after the arena, one choice between arenas (heal 25 % or
  +1 skill), death ends the chain, tier reward once (1500 / 3000 / 7500, NEW DESIGN), best time per tier.
- **20 modifiers** (`data/modes.js`, names from the master prompt, values NEW DESIGN) with a conflict matrix; each
  changes a measured runtime value or a settlement goal (runtime test prints every effect).
- UI: RunPrep mode chips (lock reasons), Nightmare chapter screen on its own namespace, panels for Time Attack
  (district trials + grades), Daily (chapter, modifiers, reward), Endless (records, chain, choice), Boss Rush (tiers);
  intro card mode line; RunSummary mode results with support choices. Chains have no restart (pause → end chain).
- Save: `nm` + `modes` validated field by field; damaged chains are dropped, never half-resumed; mode ledger keys.
- Tests: `tests/unit/modes.test.mjs` (9), `tests/smoke/modes_runtime.mjs` (`test:modes`, 24 checks), screenshots in
  `docs/screenshots/phase10/`.

## 0.10.0-phase09 — Campaign & Mastery
- **Star bitmask** (`save.starMask`, bit 0 success, bits 1 / 2 chapter star goals): stars 2 and 3 can be earned in
  different successful runs and never drop; weak replays / fails change nothing. Displayed stars = max(legacy count,
  bits). Coffee keeps the legacy 3-star condition (package ≥ 70 %, time ≤ 75 % of the timer); later districts get
  chapter-type goals (NEW DESIGN): Rush = fast + courier HP ≥ 50 %, Fragile = package ≥ 70 % + ≤ 1 hard impact,
  Hazard = ≤ 2 steam / grate hits + package ≥ 70 %, Final = package ≥ 70 % + boss within 85 % of its timer.
  → **360 stars** (120 × 3), all goals shown in RunPrep with earned / open state.
- **240 mastery goals** (2 per chapter, `data/goals.js`), evaluated once a chapter has 3 stars, paid once
  (`CONFIG.masteryCoins` 40, ledger key `mast:<chapter>:<goal>`), never from a revived run. Templates from the master
  prompt: Perfect Delivery, Untouchable, Speed Demon, Pacifist, Elite Hunter, Hazard Master, Combat Master, Shortcut
  Specialist, Hot & Fresh, Ice Cold, Smooth Ride, Boss Slayer, Boss Untouchable, Full Health, Multi Delivery Master.
  Compatible targets only: package goals only with that package, shortcut only with a split route, elite goal = the
  chapter's guaranteed elites, boss goals only on finals, Pacifist only on chapters 1–3, no zero-damage goals in
  districts whose floor burns (PIZ hot floor, TAC salsa).
- Chapter states **Completed / Perfected (3★) / Mastered (3★ + 2 mastery)** on RunPrep cards and in RunSummary.
- **Episode star rewards** 12 / 24 / 36 stars → 500 / 1250 / 2500 coins per district, claimed once from RunPrep
  (ledger `stars:<EP>:<tier>`); RunSummary announces a ready reward. **Grandmaster** record per district only with all
  36 stars AND all 24 mastery goals (stars alone never).
- Migration: legacy star counts kept; mask only where unambiguous (1 → success, 3 → all; a legacy 2 keeps its count and
  shows "eski kayıttan" until the bits are earned). Legacy 3-slot mastery stays as history; it carries over to a new
  goal only on an exact semantic match (fullHp → Untouchable, noImpact → Smooth Ride, noSteam → Hazard Master,
  risky → Shortcut, elite / kills / fast when at least as strict) and is recorded as already paid. Idempotent.
- Run stats added for goals: floor-hazard hits, boss-fight damage, final package temperature / coldness.

## 0.9.0-phase08 — Episode Expansion III (Dümen Restoran, Kumpir Komutanlığı, Taco Tornado)
- Campaign grows from 84 to **120 chapters / 10 districts**: FSH (global 85–96), KUM (97–108), TAC (109–120).
  Coffee and BRG … VEG chapter data are byte-identical (generator output checked against Phase 07).
- No source manifest exists for FSH / KUM / TAC: every chapter is `new_design`. Plans follow the master-prompt chapter
  type pattern and package themes (FSH Frozen / VIP, KUM Heavy / Reinforced, TAC Premium / Mystery); finals avoid
  Hot / Frozen / Fizzy / Mystery / VIP (FSH Standard, KUM Reinforced, TAC Premium). Coins continue the ladder (+50 / district).
- Canonical rosters: 27 normal / elite enemies + 3 bosses → **100 enemies** in the runtime DB / courier book; original
  procedural sprites in `core/ArtEnemiesExt3.js`. New lob / zone kinds: kelp, ink, butter, guac, boiling water (dot), mash.
- Restaurant floor hazards (`CONFIG.floorHaz`): FSH **ice** (slides; cools Hot, re-chills Frozen packages),
  KUM **melted butter** (speed ×1.18 but slides hard), TAC **salsa** (speed ×0.8, burns 2 HP/s). Own hints / tile art.
- District art: ship-deck, camo and talavera floors, props, box labels (BUZ / PATATES / FASULYE); 12 new segments.
- Bosses (new design on the master-prompt attack lists):
  Leviathan Fish Fryer (Tidal Wave bands, Tentacle Smash columns, Boiling Water pools; phase 3 combined waves),
  Kumpir General Iron Spud (Potato Artillery rain, Armored Charge, Reinforcements = Corn Cadets; **armor** per phase:
  damage taken ×0.9 / ×0.9, then the armor breaks → ×1.25 and faster cadence), Tornado Overlord (Salsa Tornado chase,
  Jalapeño Rain with burning pools, Inferno Wave, flare ring; phase 3 combined finale). Timers 126 / 130 / 135 s;
  first clear 1100 / 1200 / 1500 once.
- **Final unlock:** Taco Tornado final is the last campaign chapter; settling it with all 10 districts done flags
  `campaignComplete` (RunSummary badge "KAMPANYA TAMAMLANDI!"); Main Menu shows "Kampanya tamamlandı" + "Efsane Kurye"
  instead of "N restoran daha yolda"; all 10 district chips open, no "yakında" chips left. Milestones m_fish / m_kumpir
  / m_taco (1100 / 1200 / 1500) + m_campaign (2500, all 10 districts).
- Validator: 120 chapters, 100-enemy roster, 10 unique district bosses.
- Fix (found by the new floor-hazard test): the floor-hazard assignment had slipped behind a comment during the
  hazard refactor; restored before commit (no released build affected).

## 0.8.0-phase07 — Episode Expansion II (Çok Şeker Patisserie, Ekşimaya, Fazla Yeşil)
- Campaign grows from 48 to 84 chapters / 7 districts: DES (global 49–60), PIZ (61–72), VEG (73–84). Coffee and
  BRG / SUS / DON chapter data are byte-identical (generator output checked against Phase 06).
- No source manifest exists for DES / PIZ / VEG: every chapter is labelled `new_design`. Plans follow the master
  prompt chapter type pattern (C1–2 Standard, C3 Rush, C4 Fragile, C5 Hazard, C6 Standard, C7 Multi-drop, C8 Rush,
  C9 Hazard, C10 Fragile, C11 Multi-drop, C12 Final Rush) and package themes (DES Frozen / Fragile, PIZ XL / Hot,
  VEG Lightweight / Premium; finals avoid Hot / Frozen / Fizzy / Mystery / VIP). Coins continue the DON ladder.
- Canonical rosters (catalog names / roles): 27 normal / elite enemies + 3 bosses, original procedural sprites in
  `core/ArtEnemiesExt2.js`. New runtime pieces: normal Bruiser template with per-enemy swing radius, elite Caster
  (Kombucha Warlock), lob / zone kinds macaron (hard pop), chocolate trail, caramel and spore zones that linger as
  puddles, Oven Brute 4th fire zone, smoothie slow pools.
- Restaurant floor hazards (district `theme.spillMode`, numbers in `CONFIG.floorHaz`): DES sticky caramel (no slide,
  speed ×0.55), PIZ hot cheese / oven floor (burns 3 HP/s, warms Hot and melts Frozen like steam), VEG compost mud
  (speed ×0.72, loose steering). Own hints, own tile art; slow resistance / brakes / balance still apply.
- District art: candy-stripe, oven-brick and greenhouse-plank floors, district props, box labels; 12 new segments
  (cake counter, caramel flow, display case, proof room, oven row, cheese lane, dough tables, loading bay, greenhouse,
  mud beds, sprinklers, compost).
- Bosses (new design on the master-prompt attack lists): Gateau Queen (sugar bomb rain, sticky caramel traps, Royal
  Guard = Candy Gremlin helpers, twirl; phase 3 bombardment), Stardough Volcano (dough eruption with burning
  pools, oven flame sweep, bouncing pizza discs, blast; phase 3 chain eruption), Greenhouse Hydra (vine strike
  columns, toxic seed rain with poison pools, root traps, multi-head cone; 3 heads from phase 2). New shared
  mechanics `disc` and `lines`. Timers 114 / 118 / 122 s; first clear 800 / 900 / 1000 coins once.
- Unlock: `epOpen` now requires every earlier boss (a forged later clear cannot open a district); milestones for the
  three districts; save defaults for `dessert / pizza / veg` and `DES / PIZ / VEG` boss clears.
- Balance: Döner Tornado Titan timer 105 → 110 s (the Phase 07 regression run showed the bot finishing 92 HP short on
  one seed; Phase 06 margin was already the tightest).
- Fix: when the courier hugs a wall / closed arena gate, shots spawn from the body instead of inside the wall
  (before, a courier pressed against the exit gate could not shoot at all).
- Tests: unit +1 (Phase 07 plans / hazards / segments) and Phase 06 tests generalised to 6 districts;
  `campaign_runtime.mjs --p07` (`npm run test:campaign2`): 36-chapter sweep, 3 bosses, floor hazards, unlock UI.

## 0.7.0-phase06 — Episode Expansion I (MegaBoyBurger, Asabi Sushi, Dönerse Senindir)
- Campaign grows from 12 to 48 chapters: Coffee C01–C12 unchanged (ids, layouts, seeds, mastery keys), then
  BRG / SUS / DON with 12 chapters each. Global `n` (save arrays, linear unlock) + episode-local `local` (UI,
  difficulty tier, Run XP table, route variants from local chapter 4, Mystery key `campaign:<EP>:Cxx`).
- Chapter data is generated once by `tools/gen_episodes.mjs` into explicit, reviewable `src/data/chapters_ext.js`
  (deterministic; `npm run check:episodes`). Source labels on every chapter:
  - BRG / SUS `gdevelop_manifest`: title, chapter type, package, multi-drop count, checkpoint and coins come from
    the GDevelop manifest (`reference/manifests/gdevelop_chapter_manifest.json`, extracted from DR2(21).json);
    STANDARD_ORDER slots get the master-prompt package themes (BRG XL / Fizzy, SUS VIP). Manifest timers are kept
    as `sourceTimer`; timers are recomputed from the real route length. Legacy manifest enemy names are not used.
  - DON `new_design`: no source manifest exists; titles, types, Hot / Heavy themes and coins are new design.
- Canonical rosters: 27 new normal / elite enemies + 3 bosses (names / roles from DeliveRogue_Enemy_Listesi.json),
  district stat multipliers, original procedural sprites (`core/ArtEnemiesExt.js`). New AI archetypes: ranged
  (straight / slowing shots), roller (telegraphed line roll), trapper (lob + soy trail), assassin (mark → strike),
  plus profile variants of runner / swarm / imp / caster / jugger. New floor effects: wasabi / lava (burn), grease,
  soy, tear (slow); slowing and poison player debuffs.
- District identity (`data/districts.js`): tileset theme pass (hue, checker / tatami / mosaic floor, props),
  district hazard names, 12 new district segments (fryer line, drive-thru, conveyor, knife rail, spit row, …).
- Bosses (new design, shared BossArena): mechanics generalised into types (cone, sweep, circles, rain, summon,
  slam, ring, wave with safe gaps, dash, chase vortex) with persistent floor zones. MegaBoyBurger Titan (slam,
  patty barrage, grease, charge, Cheese Raider helpers), Asabi Oni Roll (rice waves, roll, spin, wasabi, Tempura
  Roach helpers at half HP), Döner Tornado Titan (tornado, oil, spice rain, spin, Pita Pirate helpers). Boss timers
  95 / 100 / 105 s; first clear 500 / 600 / 700 coins once (ledger `boss:<EP>`). Coffee boss unchanged.
- District unlock: linear inside a district; a district final opens the next district only after its boss is
  beaten (settlement + save validation cap; forged or legacy saves cannot skip). RunPrep district chips (open /
  locked with reason), district-aware RunPrep, intro, HUD, RunSummary ("<district> açıldı!"), Main Menu, courier
  book. New milestones: Burger / Sushi / Döner district complete. Courier XP base +30 per district (Coffee same).
- Tests: `tests/unit/episodes.test.mjs` (6), `tests/smoke/campaign_runtime.mjs` (54), screenshots script.

## 0.6.0-phase05 — Garage & Save System
- Garage 8 × 20 (motor, helmet, jacket, POS, bag, tires, brakes, battery), linear stats only, price
  round(base × 1.20^level), all available from the start; run-start garage snapshot (no in-run changes).
  New effects: bag +2 % package HP, tires −2 % slip, brakes −2 % impact package damage, battery +1.5 % attack
  frequency (interval / frequency). Caps unchanged (DR 80 %, interval .12 s, crit 100 %).
- 6 original skins (Default 0, Coffee 500, Farmer 750, Hazardous 1000, MonsterTR 1250, Neon 1500 = 5000), visual
  only, no level gate, re-equip free; GDevelop asset paths recorded, procedural fallback palettes.
- Save System 2.0: A/B slots + revision + checksum + commit pointer; write inactive slot → verify → commit;
  recovery to the last valid revision on corrupt slot / pointer; corrupt data backed up; write failures roll back
  transactions and warn the user (last valid save untouched).
- Migration: HTML5 v1 (`deliverogue_save`) and GDevelop `DR_SAVE_V1`; HTML5 chosen explicitly if both exist
  (GDevelop recorded, not merged); raw backups kept, legacy keys never deleted; idempotent. Legacy temporary skins:
  classic → Default, purchased mint/barista/midnight/golden refunded once at their original price.
- Reward ledger: unique one-time grant keys (run / quest / milestone / boss / legacy skin) + monotonic settled-run
  sequence; already-paid legacy claims are recorded so they never pay twice; reload never duplicates a reward.
- Export v2 bundles; v1 bundles are migrated on import; import keeps a backup of the current save.

## 0.5.0-phase04 — Coffee District Complete
- 12-package system (STANDARD, HEAVY, FRAGILE, XL, LIGHTWEIGHT, REINFORCED, PREMIUM, VIP, HOT, FROZEN, FIZZY,
  MYSTERY) with HP / speed / hazard / impact / package-damage / reward modifiers and special rules (temperature,
  coldness, pressure, VIP 80 % gate, Mystery rule fixed per attempt). Rules run only after pickup on simulation
  time; HUD meter only when needed. HEAVY_ORDER (HTML5) aliases HEAVY_PACKAGE; RUSH/FINAL became chapter types.
- 6 chapter types; Coffee table keeps every HTML5 name, layout, obstacle set, enemy count and timer. Themes:
  Hot (C4, C9), Fizzy (C8); multi-drop C7 and C11 (one CUSTOMER segment each, sequential real drops, XP once).
- Mandatory boss final C12: Latte Art Dragon in a fixed arena (entry gate closes, delivery timer pauses, 90 s boss
  timer, 3 phases at 70 % / 30 %, telegraphed Coffee Breath fan, Steam Burst, Caffeine Rain, phase-3 sweeping
  breath + serial steam, phase-2 Sugar Sprite helpers with cap 4 and no rewards, single death event, exit opens,
  delivery). First boss clear +400 coins once; episode completion requires boss + delivery.
- Seeded A/B/C combat-segment route variants (C4+; canonical, mirrored columns, mirrored rows) with map validation
  and canonical fallback; same seed + config version = same geometry and spawns.
- Save: boss clear flags, legacy C12 clear kept as legacy record (no invented boss victory), Mystery attempts.
- Settlement: package reward bonus, boss first-clear reward, economy skills; Mystery resets only after a real result.

## 0.4.0-phase03 — Combat & Skill Expansion
- Manual Fire + Auto Aim: FIRE button (tap = one shot when ready, hold = repeat at attack interval, release
  stops), Space on desktop; aim auto-locks on the nearest live attackable target in range + line of sight
  (stable idx tie-break, small hysteresis), reticle on the target; with no target the shot follows the last aim /
  riding direction. No idle fire. Joystick and FIRE use independent pointerIds (multi-touch); pause, skill
  choice, blur, background and run end clear both.
- Settings: joystick size, FIRE size, control opacity, left-handed mode (all real).
- Hybrid Run XP (table §8): unique route segments + checkpoint share, normal/elite kills, one risky-route bonus;
  100 XP per run level; level-ups queue picks that open at the next safe frame (timer frozen). The checkpoint
  keeps its +15 HP heal and now grants XP instead of an extra independent pick.
- 60 skills (20 preserved + 40 new) and 20 evolutions, all with real runtime effects; rarity weights 55/30/12/3;
  filters for max rank, prerequisites, one base element, chapter context; evolution takes a slot when eligible;
  utility fallback when nothing is valid; 1 free reroll per run (+1 Second Choice); offers come from the
  engine-owned seeded stream `run.srng` and choices outside the offer are rejected.
- Caps: damage reduction 80 %, interval floor .12 s, crit 100 %, speed ×1.75; proc budget 14 per 0.5 s.
- Economy skills settle only on success, once, inside the existing settlement guard.
- HUD: Run XP bar + run level, FIRE button with cooldown ring, bottom skill / evolution strip.

## 0.3.0-phase02 — Premium Scene Framework
- 8 independent scene modules (Boot, MainMenu, Garage, MetaHub, RunPrep, FightScene, RunSummary, Settings) with
  enter/update/exit lifecycle and scene-scoped cleanup (`core/SceneManager.js`).
- Persistent TopBar (portrait, level, rank, XP, coins with count-up) and NavigationBar (Home | Garage | RunPrep |
  MetaHub | Settings) with real-state badges; hidden in Boot / FightScene / RunSummary.
- Transitions (slide/fade/launch/result), input lock, single-target navigation, 180 ms debounce, reduced motion.
- Back routing for ESC / hardware / browser back (overlay → sub-view → hub → MainMenu; pause inside a run).
- Layouts from the 5 references: Garage (88176), RunPrep (88174), MetaHub (88175 + 88173 milestone chain),
  RunSummary (88172); MainMenu / Settings / Boot in the same art direction.
- Procedural scene backdrops (`ui/SceneArt.js`), inline SVG icon set, premium cartoon CSS components.
- RunPrep real route preview: the actual built chapter world with hazards, pickup, checkpoint and drop, auto-panned.
- Settings: reduced motion, low graphics, fullscreen, save export / validated import (with backup + confirm),
  tutorial reset; corrupt saves are backed up on load instead of being silently overwritten.
- Boot: real save load / validation / asset warm-up progress; `#ui.compact` layout for short screens.
- Legacy single-module DOM UI removed (`ui/UI.js` is now a compatibility re-export of `ui/App.js`).

## 0.2.0-phase01 — Core Migration
- Split the single-file HTML5 game into 37 ES modules (verbatim code, generated imports/exports).
- Vite dev/build/preview; offline static `dist/` build with relative base.
- Fixed 60 Hz simulation tick with bounded catch-up (max 4 steps/frame); render once per frame.
- Seeded combat RNG stream (`run.crng`) for crit / electric chain / cashback; map & spawn RNG unchanged.
- EventBus with legacy API, isolated listener errors, typed canonical event catalog.
- Canonical 100-enemy catalog (`data/enemyCatalog.js`) + DataValidator (catalog, chapters, map reachability).
- Stable ID registry (`data/ids.js`), AssetManager adapter, PlatformAdapter / StorageAdapter skeletons.
- Debug hook `window.__DR` and debug save namespace only with `?debug=1` or the dev server.
- TR strings moved to `src/locales/tr.js`.
- Tests: 11 unit tests, 20-step browser smoke test, 12-chapter legacy-vs-modular baseline comparison.
