# Changelog

## 2.0.0 release candidate

### Phases

| Phase | Result |
|---|---|
| 01 Core | Fixed 60 Hz step, seeded random streams, collision, touch/keyboard input, A/B save |
| 02 Burger Boulevard | First restaurant playable from start to boss with skills, contracts and rewards |
| 03 Director and AI | Seven enemy roles, elites, hazards, boss engine with telegraph, active and recovery states |
| 04 Skills | 80 skills, 24 evolutions, 6 masteries |
| 05 Couriers and gear | 6 couriers, 18 looks, 8 weapons, 8 bags, six slots, upgrade, merge, salvage |
| 06 World | 10 restaurants, 40 layouts, 120 episodes, 1,000 waves, 70 normal enemies, 20 elites, 20 bosses |
| 07 Progression | Garage, academy, contracts, shop, ad and purchase adapter (no live service) |
| 08 Long-term goals | Six modes, achievements, milestones, trophies, tasks, login calendar, season schema |
| 09 Presentation | Procedural sound, seven languages, Asset Viewer, contact sheets |
| 10 Verification | Validator, unit, browser, balance and performance runs, packaging |

### Notable defects found by testing and fixed

| Defect | Found by | Fix |
|---|---|---|
| An invisible interface layer swallowed every touch and mouse press during combat, so the joystick did not work at all | Boss fights with real pointer input | Layer lets pointers through; `touch.mjs` now covers it with real touch events |
| Some runs never ended: ranged enemies hid in corners | Balance bots | Enemies close in after 35 s of a wave |
| Bosses looked plain white while being hit often | Screenshot review | Shorter, weaker flash, at most about three times a second |
| Boss name was hard to read over wall decoration | Screenshot review | Dark plate behind name and health bar |
| Trophies on the result screen had no portrait | Screenshot review | Same drawing as in the trophy room |
| Two healer enemies wore a red cross, a protected emblem | Contact sheet review | Blue mark |
| Sprites were cut at the edge of their buffer | Frame scan of the viewer | Larger buffers, new anchors |
| Claim and price buttons narrower than 44 px | Layout audit | Minimum width |
| A store sheet open for more than 45 s counted as failed | Writing the bridge contract | About 10 min for purchases |

### Tuning after simulation

| Value | Before | Now |
|---|---|---|
| Enemy health growth per episode in a restaurant / restaurant / wave | .045 / .16 / .035 | .024 / .066 / .028 |
| Enemy damage: base, then growth in the same order | 1; .025 / .10 / .02 | 1.12; .015 / .038 / .012 |
| Damage in episodes 1 to 6 | same formula | times 1.15, .92, .88, .86, .86, .78 |
| Mini boss health / damage | 550 / 13 | 600 / 15 |
| Main boss health / damage | 1000 / 15 | 900 / 13 |
| Spin hazard damage | 9 | 6 |

Weapon base values (damage / shots per second):

| Weapon | Before | Now |
|---|---|---|
| Cans | 12 / 1.55 | 14.5 / 1.6 |
| Pizza | 10 / 1.25 | 15 / 1.35 |
| Hot sauce | 8 / 1.65 | 11.3 / 1.65 |
| Soda | 20 / .85 | 24 / .9 |
| Baguette | 24 / 1.15 | 32 / 1.28 |
| Spice | 5 / 1.2 | 9.5 / 1.35 |
| Electric | 11 / 1.05 | 16.5 / 1.25 |
| Drone | 9 / 1.65 | 12 / 1.65 |

### Deviations from the design document

- Threat budget and enemy scaling use the tuned formulas above, not the proposed ones.
- Upgrade cost for level *l* is `20 + 8l + 1.5l²` tips and `ceil(l/2)` parts. The proposal, `20 + 8l` and `ceil(l/4)`, made upgrades almost free later on.
- Spark's short circuit reaches 125 px, deals 3.5 times weapon damage and stuns for 1 s, instead of 100 px, 2 times and 0.6 s.
- Atlas starts with 118 health and 105 speed instead of 110 and 100.
- Some charger dashes are faster than 145 px/s. They always show a telegraph first.
- Status effects apply with a base chance of 55 %.
- Added: the 35 s rule for ranged enemies.
- Source folders follow the proposed areas, but several small files are merged. Contact sheets come from `tests/browser/viewer.mjs`.

### Not done

- No native shell, live advertisement, store or receipt check. See NATIVE_INTEGRATION.md.
- No test on a physical phone and no session with human players.
