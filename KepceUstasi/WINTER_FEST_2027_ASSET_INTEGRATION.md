# Winter Fest 2027 — Asset Integration Guide

Event: `winter_fest_2027` (TR: Yılbaşı Mutfağı 2027 · EN: Holiday Kitchen 2027). Phase 1 ships **placeholders only**;
every placeholder carries a 3-pixel magenta mark in its top-left corner.

## 1. Where things live
| What | Path |
|---|---|
| Asset files | `public/assets/events/winter_fest_2027/{enemies,bosses,accessories,cosmetics/{hats,aprons,chef_sets,ladles,cauldrons,projectiles,kitchen},backgrounds,decorations,effects,ui,audio}/` |
| Asset manifest | `public/assets/events/winter_fest_2027/winter_fest_2027_assets.json` (loaded at boot, served at `assets/events/winter_fest_2027/...`) |
| Gameplay config (anchors/offsets for hats, rewards, levels…) | `src/events/winter_fest_2027.config.json` |
| Cosmetic definitions (layers, anchors, ladle palettes) | `src/events/Cosmetics.js` |
| Placeholder + manifest generator | `tools/gen-winter-placeholders.mjs` (`npm run assets:winter`) |

Nothing is embedded as base64 in JavaScript. Each asset is a separate PNG loaded by id from the manifest
(`src/events/EventAssets.js`). The game never reads anything else for event visuals.

## 2. How to replace a placeholder
1. Export the final PNG (transparent, pixel art, no anti-aliased edges).
2. **Either** overwrite the file at its `path` with the same name, **or** put it anywhere under `public/assets/` and change
   that asset's `path` in the manifest. Keep the `id`.
3. `npm run build` (Android: `npx cap sync android` afterwards). No code change is needed.
4. Check it in the **Asset Preview** (section 7).

Important: **do not run `npm run assets:winter` after adding final art** — it rewrites the placeholders. Use
`node tools/gen-winter-placeholders.mjs --manifest-only` if you only want to regenerate the manifest (then re-apply any
`path` edits), or edit the JSON by hand.

### Size rules (why final art never changes physics)
- The game draws every event sprite at the manifest `renderSize` (game pixels; the game is 540 px wide) using
  `setDisplaySize`. A final PNG may have a **different native resolution** (e.g. 2× or 4× the placeholder): it is
  scaled to `renderSize` with nearest-neighbour filtering. Keep the **aspect ratio** of the placeholder.
- Combat never reads sprite sizes: enemies are data (HP, x/y), the pot walls are `POT_GEOM` shapes, the ladle and
  balls are Matter.js bodies. The Golden Bell ball is physically `OILS.bell.radius = 12` (same as an oil ball).
- Base game scale for reference: normal enemies are ~16 px drawn ×3 (48 px), bosses 36 px ×3.4 (122 px), oil balls
  8 px ×3, the chef 26×33 px ×4, the pot 168×89 px ×3, battle background 180×170 px ×3.

### Sprite direction, origin, animation
- Enemies and bosses **face left** (they walk right → left toward the chef).
- `origin` / `pivot` in the manifest is the image anchor point (0..1). Hats & accessories use origin (0.5, 1): their
  bottom-centre sits on the anchor.
- Animated assets are **horizontal strips** of `frames` equal frames (`frameWidth × frameHeight`); fps and loop are in
  `animation`. To animate a currently static sprite, make it a strip and set `frames`, `frameWidth`, `animation`.

## 3. Cosmetic layers (chef)
Render order on the chef (`src/events/Cosmetics.js`): **body < outfit (1) < apron (2) < hat (3)**.
A full outfit **hides the apron layer**; the hat is always drawn on top. Anchors are in native chef pixels
(chef.png 26×33, origin = sprite centre):

| Anchor | Offset (native px) | Used by |
|---|---|---|
| `head_top` | (1, −16.5) | hats (origin 0.5, 0: top edge of the hat image at the top of the head) |
| `torso` | (−1, 6) | aprons (origin 0.5, 0.5) |
| `body` | (0, 0) | full outfits — **same 26×33 frame as chef.png** so it lines up pixel-for-pixel |

Per-item fine tuning: `offset` (native px) and `scale` in the cosmetic definition.
- **Ladle skins** are a colour palette (handle dark/mid/light, shell, shell edge) in `Cosmetics.js` — the in-game ladle
  is drawn from physics shapes, so its art is the palette; the PNG is the shop/wardrobe icon.
- **Cauldron skins** replace `kitchen/pot.png` with the same transform; keep the **168×89 frame** (or the same aspect).
- **Shot effects** replace the oil projectile sprite (8×8 drawn ×2.2).
- **Kitchen decor** is an overlay drawn at the top of the battle area (180 px wide frame ×3) plus the tree/gifts.

## 4. Holiday accessories on existing enemies
Configured per enemy type in `winter_fest_2027.config.json`:
- `normalHats` — `{ asset, x, y, scale }` per type (+ `default`), x/y in **native sprite pixels** from the sprite's
  top-centre.
- `bossAccessories` — same, plus `anchor: "top" | "center"`; Potato King's hat sits on its crown, Giant Tomato has its
  own hat, all other bosses use `default` (a scarf, anchor centre).
Accessories are purely visual and appear only while the event is active (or in event levels).

## 5. Asset list (46 images)
| id | file | native | in-game render | anim | layer | purpose |
|---|---|---|---|---|---|---|
| `winter_enemy_gingerbread` | `enemies/gingerbread.png` | 14×18 | 42×54 | - | enemy | event enemy body |
| `winter_enemy_candy_cane` | `enemies/candy_cane.png` | 12×20 | 36×60 | - | enemy | event enemy body |
| `winter_enemy_chocolate` | `enemies/chocolate.png` | 18×16 | 54×48 | - | enemy | event enemy body |
| `winter_enemy_chocolate_mini` | `enemies/chocolate_mini.png` | 12×11 | 25×23 | - | enemy | event enemy body |
| `winter_enemy_gift_mimic` | `enemies/gift_mimic.png` | 16×16 | 48×48 | - | enemy | event enemy body |
| `winter_enemy_ice_cube` | `enemies/ice_cube.png` | 16×16 | 48×48 | - | enemy | event enemy body |
| `winter_enemy_santa_potato` | `enemies/santa_potato.png` | 17×18 | 51×54 | - | enemy | event enemy body |
| `winter_boss_gingerbread_king` | `bosses/gingerbread_king.png` | 36×36 | 122×122 | - | enemy | event boss body |
| `winter_boss_feast_monster` | `bosses/feast_monster.png` | 36×36 | 122×122 | - | enemy | event boss body |
| `winter_acc_hat_red` | `accessories/hat_red.png` | 13×9 | 39×27 | - | enemyAccessory | holiday accessory over an existing enemy |
| `winter_acc_hat_green` | `accessories/hat_green.png` | 13×9 | 39×27 | - | enemyAccessory | holiday accessory over an existing enemy |
| `winter_acc_hat_gold` | `accessories/hat_gold.png` | 13×9 | 39×27 | - | enemyAccessory | holiday accessory over an existing enemy |
| `winter_acc_potato_king` | `accessories/potato_king_hat.png` | 13×9 | 39×27 | - | enemyAccessory | holiday accessory over an existing enemy |
| `winter_acc_giant_tomato` | `accessories/giant_tomato_hat.png` | 15×10 | 45×30 | - | enemyAccessory | holiday accessory over an existing enemy |
| `winter_acc_boss_scarf` | `accessories/boss_scarf.png` | 20×7 | 60×21 | - | enemyAccessory | holiday accessory over an existing enemy |
| `winter_cos_hat_chef` | `cosmetics/hats/winter_chef_hat.png` | 18×11 | 72×44 | - | hat (3) | chef cosmetic layer |
| `winter_cos_hat_legendary` | `cosmetics/hats/legendary_hat.png` | 18×12 | 72×48 | - | hat (3) | chef cosmetic layer |
| `winter_cos_hat_golden_potato` | `cosmetics/hats/golden_potato_hat.png` | 16×10 | 64×40 | - | hat (3) | chef cosmetic layer |
| `winter_cos_hat_reindeer` | `cosmetics/hats/reindeer_hat.png` | 22×12 | 88×48 | - | hat (3) | chef cosmetic layer |
| `winter_cos_apron` | `cosmetics/aprons/winter_apron.png` | 12×12 | 48×48 | - | apron (2) — hidden while an outfit is worn | chef cosmetic layer |
| `winter_cos_outfit_legendary` | `cosmetics/chef_sets/legendary_outfit.png` | 26×33 | 104×132 | - | outfit (1) | chef cosmetic layer |
| `winter_cos_outfit_winter` | `cosmetics/chef_sets/winter_outfit.png` | 26×33 | 104×132 | - | outfit (1) | chef cosmetic layer |
| `winter_cos_ladle_candy` | `cosmetics/ladles/candy_ladle.png` | 16×16 | 48×48 | - | chefCosmetic | ladle skin icon (the in-game ladle is redrawn with the palette in Cosmetics.js; collider unchanged) |
| `winter_cos_ladle_golden` | `cosmetics/ladles/golden_ladle.png` | 16×16 | 48×48 | - | chefCosmetic | ladle skin icon (the in-game ladle is redrawn with the palette in Cosmetics.js; collider unchanged) |
| `winter_cos_cauldron_ice` | `cosmetics/cauldrons/ice_cauldron.png` | 168×89 | 504×267 | - | pot | cauldron skin: replaces kitchen/pot.png texture |
| `winter_cos_projectile_snow` | `cosmetics/projectiles/snow_projectile.png` | 8×8 | 18×18 | - | chefCosmetic | shot effect (replaces oil_* projectile sprite only) |
| `winter_cos_projectile_golden_snow` | `cosmetics/projectiles/golden_snow_projectile.png` | 8×8 | 18×18 | - | chefCosmetic | shot effect (replaces oil_* projectile sprite only) |
| `winter_cos_kitchen_decor` | `cosmetics/kitchen/kitchen_decor.png` | 180×26 | 540×78 | - | kitchenDecor | permanent kitchen decoration cosmetic (garland + lights) |
| `winter_bg_kitchen_lights` | `backgrounds/kitchen_lights.png` | 180×14 | 540×42 | - | kitchenOverlay | coloured lights over the normal kitchen during the event |
| `winter_bg_menu_overlay` | `backgrounds/menu_overlay.png` | 180×20 | 540×60 | - | menuOverlay | snowy edge over the main menu |
| `winter_bg_kitchen` | `backgrounds/holiday_kitchen.png` | 180×170 | 540×510 | - | background | holiday kitchen background (event levels) |
| `winter_deco_tree` | `decorations/tree.png` | 20×30 | 60×90 | - | decoration | holiday tree |
| `winter_deco_gifts` | `decorations/gifts.png` | 22×12 | 66×36 | - | decoration | decorative gift boxes |
| `winter_deco_garland` | `decorations/garland.png` | 60×10 | 180×30 | - | decoration | pine garland |
| `winter_fx_snowflake` | `effects/snowflake.png` | 7×7 | 18×18 | - | effect | effect |
| `winter_fx_confetti` | `effects/confetti.png` | 24×6 | 18×18 | 4f/12fps | effect | effect |
| `winter_fx_ice_break` | `effects/ice_break.png` | 64×16 | 48×48 | 4f/14fps | effect | effect |
| `winter_fx_gift_burst` | `effects/gift_burst.png` | 64×16 | 48×48 | 4f/14fps | effect | effect |
| `winter_fx_boss_defeat` | `effects/boss_defeat.png` | 96×24 | 96×96 | 4f/12fps | effect | effect |
| `winter_ui_golden_bell` | `ui/golden_bell.png` | 8×8 | 24×24 | - | ui | Golden Bell pot ball (winter_golden_bell) + HUD counter |
| `winter_ui_snowflake` | `ui/snowflake_currency.png` | 12×12 | 24×24 | - | ui | Snowflake currency icon (winter_snowflake_2027) |
| `winter_ui_snowstorm` | `ui/snowstorm.png` | 16×16 | 40×40 | - | ui | Snowstorm ability icon |
| `winter_ui_event_button` | `ui/event_button.png` | 16×16 | 48×48 | - | ui | main-menu event entry icon |
| `winter_ui_logo` | `ui/logo.png` | 64×22 | 256×88 | - | ui | event logo (title text is rendered by the game in TR/EN on top) |
| `winter_ui_map` | `ui/event_map.png` | 90×120 | 360×480 | - | ui | event level map background |
| `winter_ui_final_reward_frame` | `ui/final_reward_frame.png` | 40×30 | 160×120 | - | ui | final reward screen decoration |

### Audio slots (5)
Defined in the manifest's `audio` array with `path: null` and a `fallback` existing sound
(`music`, `coin`, `shield`, `hit`, `victory`). To add a final sound: place the file at `plannedPath` and set `path`
to it. Holiday music: `winter_audio_music` (loop).

## 6. Atlas (optional)
The game loads individual PNGs (simplest to replace). If you later want an atlas for fewer requests, keep the separate
PNGs as the source of truth, pack them with any atlas packer into `events/winter_fest_2027/atlas.png/json` using the
**same frame names as the asset ids**, and load that atlas in `EventAssets.js` instead of the individual images.

## 7. Asset Preview & debug tools (debug builds only)
- Build: `npm run build:eventdebug` → `dist-eventdebug/` (or `npm run dev`). Serve it over http (`npx vite preview --outDir dist-eventdebug`).
- Main menu → purple **DBG** button → *State → active*, *Unlock event + all 10 levels*, *+500 snowflakes*, *Grant all test
  cosmetics*, *Santa Potato in next normal run*, *Reset this event data*, *Open Asset Preview*.
- Asset Preview pages: event enemies & bosses (native → render sizes), holiday hats on normal enemies & bosses, chef
  cosmetic combinations (preview only), ladle/cauldron/shot/kitchen skins with ladle palettes, effects (animations
  play) / UI / decorations.
- Debug builds store their data under `kepceUstasi.save.v1.debug`; they never touch a real player save. The production
  build (`npm run build`) contains none of these tools (verified: no debug strings in `dist/`).
