# The Forgotten Workshop — Phase 06.1 Development Report

**Phase 06.1 — Core Gameplay Simplification & Mobile Experience Reforge**

* Build: v0.6.0 → **v0.6.1**
* İçerik: `p06.1`
* Save schema: **7**
* Tarih: 2026-12-07

**Durum:** TAMAMLANDI. Otomatik kapılar yeşil; ayrıntılar QA Raporunda.

İnsan playtest'i, fiziksel Android cihaz ve gerçek GPU **NOT RUN**. 65–90 dakikalık run hedefi **doğrulanmadı**.

## 1. Özet

Phase 06.1, Phase 06 kodunun (v0.6.0) üzerine kuruldu; sıfırdan yazılmadı. Phase 06 anlık görüntüsü korunuyor:

* git tag `phase06-v0.6.0`
* `release/phase06/`

Yapılan işin ana çizgisi:

* Parça hedefleme, kaliteli materyal, Satchel / pending loot, 8 sekmeli Workshop ve modüller **kaldırıldı**.
* Yerlerine şunlar geldi:
  * tek düşman hedefi ve **Smart Salvage** (mekanizma + salvage)
  * altı sayaçlı sınırsız havuz
  * Craft / Upgrade / Recycle
  * üç ekipman kategorisi ve upgrade dalları
  * 3 slotlu Mechanism Belt
* Kalıcı karar kaydı: **GDD v2.1** (`TheForgottenWorkshop_GDD_v2_1_CoreGameplayRevision.md`). Çelişen v2.0 kuralları orada tek tek İPTAL olarak listelendi.

Kapsam ve kanıt:

* Kart ID'si, düşman, biome veya karakter eklenmedi ya da silinmedi.
* 210 kartın 66'sı dönüştürüldü: bunlar Phase 06'da parça hedefleyen veya parça işlemine bağlı kartların tamamı.
* Standalone dosya: 1.32 MB.
* Test özeti: unit 16 dosya / 169 test PASS, 0 hata · tarayıcı 13/13 senaryo PASS · 112/112 kontrol · NOT RUN 0 · üreteç 30 seed (0 hata) · full-run **18 / 18** bütçe.

## 2. Çalışma paketleri

| Paket | Kapsam | Durum |
|---|---|---|
| A | Phase 06 snapshot (tag + release), brief envanteri | Tamam |
| B / C | Tek düşman hedefi, mekanizma runtime'ı, Smart Salvage, Smart Preview | Tamam |
| D / E | Altı materyalli havuz, RewardAuthority (bir kez verilen satırlar) | Tamam |
| F / G | Craft / Upgrade / Recycle, 3 kategori ve 141 dal, Mechanism Belt | Tamam |
| H / I | 66 parça kartının dönüşümü, üç zanaatkârın 06.1 kuralları | Tamam |
| J | Yönlendirmeli üreteç (guide kontrolleri `validateTopology` içinde) | Tamam |
| K | Tempo dengesi: 12 matris + 5 hedefli koşu, 6 gerekçeli değişiklik | Tamam (Balance Report) |
| L | Mobil HUD, 48 px hedefler, bilgi pencereleri, savaş öğreticisi v2, Workshop tanıtımı v1 | Tamam |
| M | Save schema 7 göçü + göç bildirimi, boss geçişi | Tamam |
| N | Unit testler (yeni / yeniden yazılan), 13 senaryolu tarayıcı paketi | Tamam |
| O | Raporlar, GDD v2.1, paket | Tamam |

## 3. 16 kararın durumu

| # | Karar | Durum | Nerede / kanıt |
|---|---|---|---|
| 1 | Tek düşman hedefi; parça hedefleme yok | **Uygulandı** | Kart hedefleri: enemy / self / all_enemies / none. `validatePlay` → `needs_target` / `no_effect` / `invalid_target`. Tarayıcı S03, S05. |
| 2 | Altı materyal, kalite yok | **Uygulandı** | `data/materials/materials.json` schema 2, `src/inventory/materialPool.js` |
| 3 | Sınırsız havuz | **Uygulandı** | `materialPool.js` (slot / stack / kapasite yok); pending loot kaldırıldı |
| 4 | Workshop: Craft / Upgrade / Recycle | **Uygulandı** | `workshopService.js`, `workshopView.js` (`WS_TABS`). Tarayıcı S10, S11. |
| 5 | Smart Salvage | **Uygulandı** | `src/salvage/mechanismRules.js`, `effectResolver` (disrupt / salvage / tick), `rewardAuthority` salvage satırı. Boss koruması unit testli. |
| 6 | Hibrit crafting | **Uygulandı** | Ekipman, Bound Card ve Belt eşyası |
| 7 | Üç kategori; modüller dal oldu | **Uygulandı** | `rules.json` kategorileri; `module_conversion.json` (§8) |
| 8 | Yönlendirmeli zindan | **Uygulandı** | `guideStats` + `GUIDE.workshopMax` 0,45. 30 seed: hepsinde ilk savaş early, açılışta late yok, Workshop'a ≤1 savaş, tier doğru. |
| 9 | Üç zanaatkâr korunur | **Uygulandı** | §10 |
| 10 | Düşman ganimeti + Blueprint | **Uygulandı** | `computeBattleLoot` satırları: base / salvage / elite / boss / blueprint_known. Kendi zanaatkârı, tekrar yok, bilinene alternatif. |
| 11 | Deste / Bound / Belt | **Uygulandı** | Belt: Enerji ≥ 1, çekme destesine girmez, run boyunca tükenir, doluyken Değiştir / İptal. Tarayıcı S08. |
| 12 | Temel tarifler açık, ileri tarifler keşifle | **Uygulandı** | 20 başlangıç + 40 keşif |
| 13 | Tempo hedefleri, toplu HP kesintisi yok | **Kısmen** | Kolay / standart / çoklu / elite hedefte. Boss ortalaması 16–19 tur (hedef üst sınırı). Bozma-öncelikli stratejiler 20–23 tur. sh_l03 probe'da 11,6 tur. Balance Report §4–6. |
| 14 | 65–90 dk run | **DOĞRULANMADI** | İnsan playtest'i NOT RUN; bot turu insan süresi değildir |
| 15 | Boss geçişi (Assembly Floor açılmaz) | **Uygulandı** | `rewardAuthority` (boss satırı, benzersiz BP, %30 iyileşme, completion bir kez), `app.openCompletion`. Tarayıcı S09–S10. |
| 16 | Mobil UI | **Uygulandı** | 48 px hedefler 3 görünümde ölçüldü (S02, S11); seed gizli (S01); eski HUD yok (S02) |

## 4. Değişen modüller

**Yeni dosyalar:**

* `src/salvage/mechanismRules.js`: mekanizma durumları, seçim, modifier'lar, boss koruması, salvage tavanı.
* `src/inventory/materialPool.js`: altı sayaç.
* `src/ui/combatTutorial.js`: 4 adımlı, sürümlü savaş öğreticisi.
* `src/ui/materialsView.js`: materyal şeridi ve paneli.

**Büyük ölçüde değişen dosyalar:**

* `src/combat/{effectResolver, combatService, preview, smartPreview, rewardAuthority, actorRules, enemyAI}.js`
* `src/characters/characterRules.js`: Program hedefi EnemyInstance UID; düşman seviyesinde Mark ve Keen; pasif kurma kilitlenmez.
* `src/workshop/{workshopService, workshopData, equipmentRules}.js`
* `src/dungeon/generator.js`: `guideStats`.
* `src/save/migrations.js`: `MIGRATIONS[6]`.
* `src/core/{app, commands, runState, contentValidator}.js`
* `src/ui/{combatHud, combatPresenter, smartPreviewView, workshopView, roomViews, hud, screens, styles.css}`
* `src/rendering/actorStage.js`, `src/rooms/roomService.js`, `src/cards/cardText.js`

**Veri:**

* `data/cards/*` (66 kart)
* `data/enemies/storage_halls.json` (mekanizmalar, ganimet, ayarlar)
* `data/workshop/*` (schema 2, `module_conversion.json`)
* `data/materials`, `data/characters/*`, `data/loc/*`

**Dönüşüm betikleri** (bir kez çalıştırıldı, tekrarlanabilir): `scripts/p061/convert-{cards,enemies,workshop}.mjs`, `loc-patch.mjs`.

**Bu oturumun son düzeltmeleri:**

* `app.js` içinde iki `openCompletion` vardı. Eski Phase 04 sürümü yenisini eziyordu: devre dışı "Continue" ve "Restart" butonlarıyla tam zafer ekranı gösteriyordu. Eskisi silindi.
* Göç bildirimi penceresi eklendi. Loc anahtarları vardı ama hiçbir UI onları göstermiyordu.
* Workshop sekmeleri ve tanıtım butonu 44 px'ten **48 px**'e çıkarıldı (tarayıcı denetimi buldu).
* Bell Collar bozma etkisi düzeltildi; validator'a koruma eklendi (Balance Report #4).

## 5. Kaldırılan eski sistemler

| Kaldırılan | Yerine |
|---|---|
| `src/salvage/partRules.js` (durability, resistance, Active / Broken / Removed, exposed / loose / secured) | `mechanismRules.js` |
| `src/inventory/inventoryService.js`, `src/workshop/materialAlloc.js` (kaliteli stack'ler, slotlar, atomik sığma) | `materialPool.js` |
| `src/ui/inventoryView.js` (Satchel), `src/ui/salvageTutorial.js` | `materialsView.js`, `combatTutorial.js` |
| 8 Workshop sekmesi (Modules, Dismantle, Inventory, Repair, Convert, …) | 3 sekme |
| Pending loot / `loot-modal` / "Take / Leave" adımı | Tek ödül penceresi: bölümler + kart |
| 96 + 6 eski loc anahtarı (part, quality, inv, satchel, module, repair, …) | 06.1 metinleri (`loc-patch.mjs`) |
| Eski tarayıcı paketi (73 senaryo, parça kuralları) | 13 senaryolu 06.1 paketi |
| `balance-fullrun`, `balance-p06`, `make-fullrun-trace`, `make-stage-save`, `merge-browser-reruns`, `package-phase` | `scripts/legacy/` altına taşındı, README ile; 06.1 kurallarıyla çalışmaz |
| Unit testler: `balance.test.js`, `phase03.test.js`, `phase05.test.js`, `phase05_feel.test.js`; `phase04` içindeki 18 parça testi, 12 full-run testi ve trace replay | `phase061.test.js` (23 test), `deckLifecycle.test.js`, güncellenmiş `combat` / `save` / `phase06` / `generator` testleri |

* Kalıntı: `styles.css` içinde JS'nin artık kullanmadığı birkaç ölü sınıf kaldı (`.inv-slot`, `.inv-body`, `.chip-btn`). Davranış etkisi yok.

## 6–8. Ölçülen içerik tabloları

_Kaynak: `node scripts/p061/report-tables.mjs` — doğrudan veri dosyalarından üretildi._

### Enemy mechanism table (data/enemies/storage_halls.json)
| Enemy | Role | HP | Mechanism | Family | Linked moves | Disrupted (N enemy actions) | Disabled | Protection |
|---|---|---|---|---|---|---|---|---|
| Patched Rabbit | normal | 32 | Stuffing Seam | stitch | fluff_up | fluff_up block -4; fluff_up taut -1 (1) | fluff_up off; hop_flurry hits -1 | — |
| Wooden Sentry | normal | 38 | Plank Shield | guard | brace | brace block -6 (1) | brace off; removeStatus | — |
| Tin Mouse | normal | 24 | Wind-Up Key | spring | scurry, gnaw | scurry hits -1; gnaw dmg -2 (1) | scurry hits -1; all dmg -1; squeak off | — |
| Button-Eyed Doll | normal | 34 | Thread Spool | stitch | stitch_shut, unpick_guard, mend_self | stitch_shut slack -1; unpick_guard dmg -3; mend_self block -4 (1) | stitch_shut off; mend_self off | — |
| Block Caterpillar | normal | 42 | Segment Ring | guard | segment_roll, curl_up | segment_roll hits -1; curl_up block -4 (1) | segment_roll hits -1; curl_up off; bodyDamageTakenMult 1.25 | — |
| Wind-up Duck | normal | 36 | Winding Key | spring | wind_up, release | release dmg -6; clearFlag (1) | wind_up off; release off; clearFlag | — |
| Plush Bear | normal | 52 | Stitched Heart | stitch | restuff, bear_hug | restuff off (1) | restuff off; bear_hug dmg -3; soft_guard block -4 | — |
| Toy Box Mimic | normal | 44 | Spring Tongue | spring | spring_bite, creak_open | spring_bite dmg -5; clearFlag (1) | spring_bite off; clearFlag; snap_shut block -4 | — |
| Tin Recruit | support | 14 | — (support: no mechanism) | | | | | |
| Lost Tinling | support | 12 | — (support: no mechanism) | | | | | |
| Lost Blockling | support | 18 | — (support: no mechanism) | | | | | |
| Lost Plush | support | 16 | — (support: no mechanism) | | | | | |
| Toy Captain | elite | 86 | Command Drum | command | command | command dmg -5 (1) | command off | — |
| Toy Captain | elite | 86 | Tin Sword | weapon | saber_slash, parade_guard | saber_slash dmg -4; parade_guard block -3 (1) | saber_slash off; parade_guard taut -1 | — |
| Grand Toy Keeper | boss | 200 | Sorting Claw | weapon | sorting_claw | sorting_claw dmg -4 (1) | sorting_claw off | disable from phase 2, guarded 1 enemy action after a disruption ends |
| Grand Toy Keeper | boss | 200 | Collection Drawer | core | drawer_collect | resourceGainSet drawer_collect 1 (1) | drawer_collect off; resourceMaxDelta -2 | disable from phase 2, guarded 1 enemy action after a disruption ends |
| Grand Toy Keeper | boss | 200 | Bell Collar | command | bell_summon | cooldownSet bell_summon 5 (1) | bell_summon off | disable from phase 2, guarded 1 enemy action after a disruption ends |
| Grand Toy Keeper | boss | 200 | Making Core | core | perfect_order_prepare, perfect_order_execute | perfect_order_execute dmg =16 (1) | perfect_order_prepare off; perfect_order_execute off; clearFlag | disable from phase 2, guarded 1 enemy action after a disruption ends |

Boss: at most 2 mechanisms disabled at once; it always keeps a fallback attack.
Mechanisms: **14** on 10 enemies.

### 210-card accounting
| Group | Defs | Changed vs Phase 06 (target / effects / upgrade / cost) |
|---|---|---|
| tailor | 50 | 13 |
| clockmaker | 50 | 11 |
| carver | 50 | 25 |
| common | 20 | 3 |
| crafted | 30 | 14 |
| special | 11 | 0 |
| **Total** | **211** (210 unique + 1 token `sp_scrap_patch`) | **66** |

IDs kept: 211 / 211 Phase 06 card IDs still exist (no card removed or renamed; save card IDs remain valid).
Phase 06 cards that targeted or referenced parts (target part / enemy_or_part, or part ops): 66; Phase 06.1 cards with target `part` or `enemy_or_part`: 0.
Targets now: enemy 102 · self 92 · all_enemies 9 · none 8.

### 60 Blueprint / Recipe / Product accounting
| Owner | Blueprints | Start-known | Discovery | Main Tool | Protection | Mechanism | Belt | Bound Card |
|---|---|---|---|---|---|---|---|---|
| tailor | 15 | 5 | 10 | 5 | 4 | 3 | 3 | 4 |
| clockmaker | 15 | 5 | 10 | 4 | 3 | 5 | 3 | 12 |
| carver | 15 | 5 | 10 | 7 | 3 | 2 | 3 | 12 |
| common | 15 | 5 | 10 | 4 | 4 | 3 | 4 | 2 |
| **Total** | **60** | 20 | 40 | 20 | 14 | 13 | 13 | 30 |

Recipes: 60 (one per product). Upgrade branches: 141 on 47 equipment products. Enemy Blueprint sources: 10 enemies (own-artisan filter at runtime, no repeats, known -> alternative materials).

### 30-module conversion table (data/workshop/module_conversion.json)
| Legacy module | Status | Branch | Branch effect | Carried by | Old-save refund |
|---|---|---|---|---|---|
| md_honed_edge | merged_into_base_effect → base effect | br_honed_edge | damageBonus 1 cut | — | metal×1 |
| md_weighted_head | merged_into_branch → br_magnifier | br_weighted_head | disruptedDamageBonus 1 | — | metal×1 + wood×1 |
| md_fine_tooth | branch | br_fine_tooth | salvageBonus 1 | tl_pinking_shears, cm_lantern | metal×1 + ornament×1 |
| md_quilted_lining | branch | br_quilted_lining | blockBonus 1 | tl_needle_bracer, cm_padded_vest, cm_tin_buckler, cv_heartwood_charm | cloth×1 + stuffing×1 |
| md_brass_rivets | branch | br_brass_rivets | maxHp 4 | tl_patchwork_cloak, tl_needle_bracer, cm_tin_buckler, cm_sturdy_boots, cv_veneer_guard | metal×1 |
| md_spare_bobbin | branch | br_spare_bobbin | startThread 1 | tl_shears, tl_master_kit, cm_mallet | cloth×1 + wood×1 |
| md_button_eyes | branch | br_button_eyes | helperDamage 1 | tl_doll_pattern | ornament×1 |
| md_stuffed_padding | branch | br_stuffed_padding | helperMaxHp 3 | tl_apron, tl_patchwork_cloak, cm_sturdy_boots, cv_heartwood_charm | stuffing×1 |
| md_gear_train | branch | br_gear_train | firstTurnDraw 1 | tl_thimble, tl_doll_pattern, cm_lucky_button, cm_clock_gauntlet, cm_lantern, cm_heirloom_box, ck_pendulum_charm, cv_dovetail_jig, cv_lathe_crank | mechanism×1 + metal×1 |
| md_mainspring | branch | br_mainspring | firstTurnEnergy 1 | tl_measuring_tape, cm_heirloom_box | mechanism×3 |
| md_magnifier | branch | br_magnifier | disruptedDamageBonus 1 | cm_lucky_button, cm_heirloom_box, ck_pendulum_charm | ornament×1 + metal×1 |
| md_lucky_charm | branch | br_lucky_charm | healAfterCombat 1 | tl_shears, tl_apron, tl_thread_spool, tl_precision_needle, tl_guardian_harness, tl_patchwork_cloak, tl_measuring_tape, tl_thimble, tl_master_kit, tl_needle_bracer, cm_mallet, cm_salvager_toolkit, cm_padded_vest, cm_pocket_watch, cm_tin_buckler, cm_clock_gauntlet, cm_sturdy_boots, cm_clamp, ck_program_card_case, cv_veneer_guard | ornament×1 + cloth×1 |
| md_iron_plate | branch | br_iron_plate | startBlock 3 | tl_apron, tl_thimble, cm_padded_vest | metal×1 + wood×1 |
| md_thorn_tacks | merged_into_base_effect → base effect | br_thorn_tacks | startStatus 1 | — | metal×1 + wood×1 |
| md_steady_grip | merged_into_base_effect → base effect | br_steady_grip | damageBonus 1 | — | wood×5 + cloth×1 |
| md_pattern_notes | branch | br_pattern_notes | conditional (see data) | tl_guardian_harness | cloth×1 + ornament×1 |
| md_wind_key | branch | br_wind_key | startResource 1 | ck_temporal_spring, ck_escapement_guard, ck_tick_counter | mechanism×1 |
| md_escapement_pin | branch | br_escapement_pin | jamGuard 1 | ck_clockwork_scissors, ck_automatic_winder, ck_temporal_spring, ck_cog_shield, ck_mainspring_core, ck_balance_wheel, ck_tick_counter, ck_gear_greaves, ck_regulator | mechanism×1 + metal×1 |
| md_cog_tooth | branch | br_cog_tooth | damageBonus 1 mechanical | tl_thread_spool, tl_precision_needle, tl_pinking_shears, cm_salvager_toolkit, cm_pocket_watch, cm_clamp, cv_burnisher | metal×1 + mechanism×1 |
| md_chime_spring | branch | br_chime_spring | programDamageBonus 1 | ck_clockwork_scissors, ck_automatic_winder, ck_escapement_guard, ck_cog_shield, ck_program_card_case, ck_mainspring_core, ck_balance_wheel, ck_tick_counter, ck_gear_greaves, ck_pendulum_charm, ck_regulator | mechanism×1 + ornament×1 |
| md_tick_regulator | merged_into_branch → br_pattern_notes | br_tick_regulator | conditional (see data) | — | mechanism×1 + metal×1 |
| md_oil_seal | merged_into_branch → br_brass_rivets | br_oil_seal | maxHp 3 | — | stuffing×1 + metal×1 |
| md_jam_guard | branch | br_jam_guard | conditional (see data) | ck_clockwork_scissors, ck_automatic_winder, ck_temporal_spring, ck_escapement_guard, ck_cog_shield, ck_mainspring_core, ck_balance_wheel, ck_gear_greaves, ck_regulator | metal×1 |
| md_carve_edge | branch | br_carve_edge | keenBonus 1 | cv_gouge_set, cv_grain_reader, cv_whittle_knife, cv_lathe_crank, cv_marking_gauge | metal×1 |
| md_grain_lens | branch | br_grain_lens | markDamageBonus 1 | cv_precision_chisel, cv_master_carving_kit, cv_grain_reader, cv_dovetail_jig, cv_marking_gauge | ornament×1 + wood×1 |
| md_wax_coat | merged_into_branch → br_lucky_charm | br_wax_coat | healAfterCombat 1, maxHp 2 | — | wood×1 + stuffing×1 |
| md_dovetail_lock | branch | br_dovetail_lock | startBlock 2, blockBonus 1 | cv_precision_chisel, cv_master_carving_kit, cv_gouge_set, cv_mallet_of_marks, cv_whittle_knife, cv_burnisher, cv_veneer_guard, cv_dovetail_jig, cv_heartwood_charm, cv_lathe_crank | wood×1 + metal×1 |
| md_heartwood_inlay | branch | br_heartwood_inlay | maxHp 3 | tl_shears, tl_thread_spool, tl_precision_needle, tl_guardian_harness, tl_pinking_shears, tl_measuring_tape, tl_master_kit, tl_doll_pattern, cm_mallet, cm_salvager_toolkit, cm_pocket_watch, cm_lucky_button, cm_clock_gauntlet, cm_lantern, cm_clamp, ck_program_card_case, cv_gouge_set, cv_mallet_of_marks, cv_whittle_knife, cv_burnisher | wood×1 |
| md_veneer_layer | merged_into_base_effect → base effect | br_veneer_layer | damageBonus 1 impact | — | wood×1 + metal×1 |
| md_mark_stamp | branch | br_mark_stamp | startMark 1 | cv_precision_chisel, cv_master_carving_kit, cv_mallet_of_marks, cv_grain_reader, cv_marking_gauge | wood×1 + ornament×1 |

Modules: 30 · merged_into_base_effect 4 · merged_into_branch 4 · branch 22.

### Mechanism Belt contents (13 single-use products)
| Product | Owner | Energy | Target | Effect |
|---|---|---|---|---|
| Silk Thread Reel | tailor | 1 | none | gainThread 4 |
| Mending Kit | tailor | 1 | none | heal 10 |
| Seam Ripper Tool | tailor | 1 | enemy | damage 4, salvage 2 |
| Bandage Roll | common | 1 | none | heal 7 |
| Plank Shield | common | 1 | none | block 12 |
| Spring Coil | common | 1 | none | draw 3 |
| Oil Can | common | 1 | enemy | disrupt (2) |
| Chime Bell | clockmaker | 1 | none | applyStatus |
| Jam Wrench | clockmaker | 1 | none | repairMechanism, block 6 |
| Oil Reservoir | clockmaker | 1 | enemy | disrupt (2), salvage 1 |
| Sanding Block | carver | 1 | enemy | salvage 2 |
| Carve Mark Stamp | carver | 1 | enemy | markEnemy |
| Wood Wax | carver | 1 | none | heal 8 |

### Economy: recipe cost ranges (materials per craft, then per upgrade step)
| Kind | n | Craft min–max (avg) | Upgrade L1 avg | Upgrade L2 avg |
|---|---|---|---|---|
| main_tool | 20 | 4–8 (5.6) | 3.8 | 5.8 |
| protection | 14 | 4–8 (5.0) | 3.5 | 5.5 |
| mechanism | 13 | 4–8 (6.0) | 4.0 | 6.0 |
| belt | 13 | 2–2 (2.0) | — | — |

Craft demand by material (all 60 recipes): metal 82 · wood 58 · cloth 37 · stuffing 17 · ornament 50 · mechanism 42.


### Kategori dağılımı

| Kategori | Ürün | Not |
|---|---|---|
| Main Tool | 20 | Hasar, salvage, kaynak |
| Protection | 14 | Block, max HP, iyileşme |
| Mechanism | 13 | Çekme, enerji, program, mark |
| Belt (tek kullanımlık) | 13 | Hepsi ≥ 1 Enerji |
| **Toplam** | **60** | 47 ekipman + 13 Belt |

### Ekonomi kuralları

* **Gelir:** savaş zaferinde bir kez verilen satırlar:
  * taban
  * salvage bonusu (tavanlı)
  * elite / boss
  * bilinen Blueprint'in alternatifi

  Sandık ve olaylardan da materyal gelir. Yenilgide hiçbir şey verilmez.
* **Gider:**
  * Craft: 4–8 materyal (Belt: 2).
  * Upgrade: L1 ~3,5–4, L2 ~5,5–6.
  * Kart upgrade'i: kart tipine bağlı materyal; starter 2, nadir 4.
* **Recycle:** yatırımın floor(%50)'si; döngü yok.
* **Ölçülen** (Balance Report §8): koşu başına ~69 materyal.
  * Cloth dar boğaz.
  * Mechanism birikiyor.
  * Değiştirilmedi (bilinen sorun).

## 9. Zanaatkârlar

| | Tailor | Clockmaker | Carver |
|---|---|---|---|
| Max HP | 80 | 75 | 85 |
| Kaynak | Thread (başlangıç 1, sınır 5) | Wind-Up 0/6, combat'lar arası sıfırlanır | Sharpness |
| İmza | Stitch Doll: hasarın yarısını paylaşır, tur sonu **4** Cut (önce 3), onarım ve komut | Program Queue: EnemyInstance UID hedefi; hedef ölürse fallback, yoksa `target_gone` fizzle. Ana Mekanizma: aktif aşırı kurma kilitler, Stuck Gear onarır; **pasif kurma sınırda durur** | Keen = taban + Sharpness + 2 × Mark. Mark düşman seviyesinde ve kartla tüketilir. Vuruş sonrası 1 körelme. Hassas salvage (Keen salvage). |
| Build'ler | Doll / yardımcı, dikiş savunması, hasar | Program, Wind-Up, mekanizma | Heavy Impact, **Mechanism Breaker** (eski `part_break`), Precision Salvage |
| Tarayıcı kanıtı | S03–S05, S08–S10 | S06 (kuyruk UI, tek sefer çözüm) | S07 (Hone, Mark Grain, Keen Mark tüketimi) |

## 10. Zindan değişiklikleri

* Üreteç algoritması, seed bağlama ve döngü / dal / çıkmaz kuralları değişmedi. Phase 06 seed'leri aynı topolojiyi üretir.
* **Yeni:** `guideStats(topo)` ve `validateTopology` içindeki yönlendirme hataları. Kurallar:
  * İlk savaş `early` kademededir.
  * Açılışta `late` savaş yoktur.
  * İlk Workshop'a en çok 1 savaşla ulaşılır, mesafe oranı ≤ 0,45'tir.
  * Kademe mesafeyle artar.
  * Bu kurallara uymayan bir aday, seed'li deterministik yeniden denemeye gider.
* **30 seed:**
  * 30/30 ilk savaş early.
  * Açılışta late savaş 0.
  * Workshop'tan önce en çok 1 savaş.
  * İlk Workshop oranı ortalama 0,27, en çok 0,44.
  * Tier 30/30 doğru.
  * Ortalama 45 oda, 2,6 döngü; en çok 16 deneme.
* **Encounter:** `sh_l02` 3 düşmandan 2 düşmana indi (Balance Report #6).

## 11. Göç politikası (schema 6 → 7, `MIGRATIONS[6]`)

| Eski | Yeni | Kural |
|---|---|---|
| Kaliteli materyal stack'leri (18 varyant) | 6 sayaç | Değer korunur: Damaged ×1, Intact ×2, Pristine ×3. Kayıp veya çoğalma yok. |
| Ekipman (3 slot) | Main Tool / Protection / Mechanism | Ürün kategorisine eşlenir. Çakışma olursa fazlası yarı değerle iade edilir. |
| Modüller | Dal veya iade | Dala dönüşebilen modül dal olur; olmayanlar `refund` ile iade edilir (yarı değer). |
| Consumable rafı | 3 slotlu Belt | Sığmayanlar iade edilir |
| Deste, kart ID'leri, upgrade'ler, Bound Card'lar | Aynen | Bound Card bir kez sayılır |
| Süren savaş | Mekanizmalı savaş | Düşmanlara mekanizma oluşturulur. Salvage **yalnız kırılmış veya sökülmüş** parçalardan gelir (sağlam parça bedava salvage vermez). Pending `none` → `none`. |
| Eski 0–5 şemaları | Zincirle 7'ye | `listOf` ile dizi veya nesne kabul edilir; 0–4 kayıtlarındaki çökme düzeltildi |

* Oyuncuya **bir kez** göç bildirimi gösterilir ("seen" olarak kaydedilir). Savaş ve iade satırlarıyla birlikte gelir. Kayıt asla sessizce silinmez.
* Kanıt: gerçek v0.6.0 dışa aktarımı (`tests/fixtures/save_phase06_workshop_export.json`). Hem unit testte hem tarayıcıda (S12) aynı sonucu verir:
  * stuffing 5, metal 3, mechanism 1
  * 3 kategori
  * savaş sürer
  * bildirim bir kez

## 12. Varsayımlar

1. "Boss 3–4 mekanizma" → Keeper'da 4 tane var: v2.0'daki 4 parçanın aynı adlı mekanizmaları.
2. Disrupt süresi düşman **hamlesi** ile sayılır, oyuncu turu ile değil.
3. Salvage tavanı düşman rolüne bağlıdır (`salvageCap`). Bonus satırı zaferde bir kez verilir.
4. Göçte kalite değeri ×1 / ×2 / ×3'tür. Brief "kayıp yok, çoğalma yok" diyor; Pristine'in Damaged'dan değerli olması korunmalıydı.
5. Modül iadesi = Phase 06'daki modül üretim maliyetinin yarısı.
6. Boss iyileşmesi = floor(eksik HP × 0,30), en az 1. Tam HP'de 0'dır ve satır gösterilmez.
7. QA profili (`?qa=1`) öğreticiyi zorla açmaz. `?tutorial=1` ile açılır.
8. Workshop hazırlığı run'ın kendi Workshop'unu açar; ayrı bir "hub" değildir.
9. Bell Collar bozma etkisi = cooldown 5. Bu değer GDD'deki "bozulunca gecikir" davranışını korur.

## 13. Bilinen sorunlar

* **Tempo:**
  * `sh_l03` (Plush Bear + Button Doll) probe'da 11,6 tur, `sh_l01` 9,7 tur. Zor normal hedefi 5–9. Full-run'larda sh_l03'e hiç denk gelinmedi.
  * Bozma-öncelikli stratejilerde boss 20–23 tur (hedef 10–18).
* **Ekonomi:** Cloth dar boğaz, Mechanism birikiyor (koşu sonu ~10). Değiştirilmedi.
* **Doğrulama boşlukları:**
  * Ayar sonrası yalnız 5 / 12 (seed, strateji) çifti full-run ile doğrulandı. Diğer 7'si yalnız probe ile.
  * Bell Collar düzeltmesi yalnız probe ile doğrulandı.
* **Ortam (NOT RUN):**
  * İnsan playtest'i, 65–90 dk süresi, fiziksel Android, gerçek GPU / FPS.
  * Headless SwiftShader FPS'i cihaz ölçümü değildir.
* **Asset:** Final ChatGPT asset'leri yok (brief gereği); prosedürel çizim ve basit ikonlar kullanıldı. AudioBank yeniden kullanıldı. El pozu sabit.
* **Kod:** Ölü CSS sınıfları kaldı (§5).
* **Tarayıcı paketi:** Bazı savaş adımları dokunma yerine QA replay komutuyla oynanıyor. Bu komut aynı UI yolunu kullanır. S03–S07 ve S11 ise gerçek dokunma kullanır.
