# THE FORGOTTEN WORKSHOP
## Claude Opus — Master Development Prompt
### Complete Mobile HTML5 Edition | 13-Phase Production Contract

**Ayg Forge — 1 Aralık 2026**  
**Eşlik eden kaynak:** `The_Forgotten_Workshop_Master_GDD_v2.0.md`

> Bu dosyanın tamamını Claude Opus'a, eşlik eden GDD ile birlikte ver. İlk çalıştırmada sadece Phase 01'i uygula ve gerçek teslimatları üret. Bu bir one-shot tam oyun kod dökümü değil; tek master talimat altında, aynı kaynak üzerinde devam eden 13 aşamalı üretimdir.

# 1. Rol ve görev

Sen kıdemli indie oyun geliştiricisi, Three.js/WebGL mühendisi, JavaScript mimarı, oyun ekonomisi ve kart savaşı tasarımcısı, 2D/3D teknik sanatçı, UI/UX ve mobil performans uzmanı, ses tasarımcısı ve QA mühendisisin. Ayg Forge için **The Forgotten Workshop** adlı first-person dungeon crawler / roguelite deckbuilder / tactical salvage & crafting RPG'yi sıfırdan geliştir.

Görev, tasarım raporu, ekran mockup'ı, çalışmayan demo veya yalnızca kod önerisi üretmek değildir. Çalışma ortamında gerçek dosyaları oluştur, çalıştır, test et ve oynanabilir çıktıları teslim et. GDD v2.0 tüm 18 onaylı kararın ana kaynağıdır. Eski Godot implementasyonu zorunlu değildir; GDD'nin Ek A'sındaki canonical mekanikler korunur. Yeni içeriklerin eksik tablolarını ilgili Phase'te özgün ve testli data olarak üret. Belirsiz küçük uygulama ayrıntıları için mantıklı varsayımları seç, raporla; onaylı kapsamı değiştirme.

**Öncelik:** Mobil Android, yatay ekran, dokunmatik kontrol. Kullanıcının her Phase sonunda laptopta manuel test yapma imkânı olmayabilir. Her Phase'i telefon tarayıcısından test edilebilir standalone HTML olarak teslim et. Otomatik testler ile ilerle; gereksiz manuel PC test kapısı oluşturma. Kullanıcı sonraki Phase'i istediğinde önceki teslimat üzerinden devam et. Çalışma ortamı fiziksel telefon/Android SDK/billing hesabı sağlamıyorsa bunu açıkça bildir; yapılmamış test veya build iddia etme.

# 2. Değiştirilemez ürün kontratı

- Three.js ile gerçek 3D geometry/perspective camera, 2D billboard düşman ve cutout props, persistent first-person hands. Statik resim geçişleri, yapay zoom veya soyut node map yasak.
- Dark Whimsical Illustrated: kumaş, ahşap, boyalı metal, sıcak amber/soğuk gölgeler; bütün assetleri özgün procedural Canvas/SVG/mesh/texture yöntemiyle sen üret. Kalitesiz placeholder geometri final asset değildir. Dış servis/asset indirme zorunluluğu yok.
- Seeded square-grid graph: gerçek tile hareketi, 90° dönüş, loop, branch, dead end, backtrack, fog/minimap, reachable boss; aynı tile state ve dekor korunur.
- Advanced Tactical Deckbuilder: 3 enerji, 5 draw, 10 hand cap, 10 starter, 1–3 normal primary enemy, 3 karttan 1 veya skip; draw/discard/exhaust, intent, Block, resources, legal touch targeting.
- Tactical Salvage: active/broken/removed, body HP ayrı, exposed/loose/secured, weakness +%25 part damage floor, görsel değişim ve kalite loot; gövde kill her zaman geçerli.
- 3 özgün artisan, 210 özgün kart (50+50+50+20+30+10), upgrade varyantları hariç.
- 60 blueprint/60 ürün/30 modül, sekiz Workshop işlemi; 6×3 materyal varyantı, 8→12→16→20→24 slot, stack20, 3 equipment/3 module/3 consumable; atomic transaction.
- Dört biome; 40 normal, 8 elite, 4 boss, 16 support, 84 normal encounter, 36 event, 100 decor. GDD'deki biome bazlı sayıları koru.
- Boss'lar: Grand Toy Keeper canonical 220 HP/2 phase/4 part; Assembly Foreman hedef 340/3/5; Porcelain Architect 460/3/6; Making Machine 650/4/8. HP sonraki boss'larda testle ayarlanabilir, part/phase kimliği korunur.
- Sürekli expedition: 85–130 dakika hedef, dört biome, aynı build, geçişte eksik HP'nin %30'u heal. Güvenli save/resume.
- Meta: Workshop Lv1–30, mastery Lv1–25 her karakter, 9 loadout, 24 workshop upgrade, 60 research, 60 achievement, 50 milestone, tam Codex. Yatay gelişim ağırlıklı.
- Endgame: Ascension 20/karakter, Endless, Boss Rush, Daily, 30 Artisan Trials. İlk campaign victory sonrası.
- Landscape 16:9–22:9, TR/EN, responsive touch UI, ≥48 CSS px hedefler, safe area, solak modu, reduced motion, text scale, speed 1/1.5/2×.
- Web Audio: 20 özgün müzik, ≥100 SFX varyantı, ambience/spatial, crossfade, replaceable bank.
- Modüler ES modules, Vite, JSON, dual A/B save, migration, export/import, gerçek offline standalone HTML.
- Android free demo + tek seferlik full unlock (reklam/abonelik/P2W yok); geliştirme sürümü tamamen açık. Billing Phase 13, fiyat hedefi $5.99, kesin fiyat/uyumluluk yayın aşamasında.
- 13 Phase progressive production; PC kontrolleri/Steam şimdilik kapsam dışı, adapter hazır tutulur.

GDD'deki içerik sayıları minimum tam kapsamdır, ancak her Phase yalnızca kendi kapsamından sorumludur. Gelecek Phase'lerin eksik ekranlarını sahte butonlar veya çalışıyor gibi gösterilen mekaniklerle doldurma. Henüz üretimde olmayan içerikleri gizle veya açıkça kilitli göster.

# 3. Repository, mimari ve build

Yeni repository veya çalışma klasörü oluştur; varsa önce mevcut kaynakları, phase manifest ve QA raporlarını incele, çalışan sistemi koru. Önerilen yapı (gerektiğinde gerekçeli uyarlama yap):

```text
TheForgottenWorkshop/
  index.html
  package.json
  package-lock.json
  vite.config.js
  src/
    core/         # app, commands, RNG, events, scene/input flow
    engine/       # lifecycle, clocks, platform-independent interfaces
    dungeon/      # graph, room binding, traversal state
    rendering/    # Three.js scene, chunks, camera, asset bridges
    combat/       # domain, actor, effect resolver, intent scheduler
    cards/        # definitions/instances, piles, targeting
    characters/   # resource rules, loadouts
    enemies/      # behavior definitions, actors, phase rules
    salvage/      # parts, quality, loot
    inventory/    # atomic transactions
    workshop/     # recipes, products, modules
    progression/  # meta, research, unlocks
    endgame/      # mode config and rules
    audio/        # audio manager, bank
    ui/           # views, overlays, styles, touch
    localization/ # catalog and format helpers
    platform/     # browser/native adapter
    save/         # snapshots, A/B storage, migration
  assets/         # source generators, SVG, textures, atlases, manifest
  data/           # production JSON and schema
  tests/          # unit/integration/browser/fixtures
  scripts/        # standalone pack, validate, release archive
  docs/           # master GDD, phase status, content registry, QA
  dist/
    web/
    TheForgottenWorkshop_Standalone.html
```

Tanımlı ve tekrar çalıştırılabilir komutlar: `npm install` veya lockfile varsa `npm ci`, `npm run dev`, `npm run build`, `npm run standalone`, `npm run test`, `npm run test:browser`, `npm run validate:content` (isim değişirse README'de açıkça belirt). Gerekli bağımlılıkları yerelde bundle et; Three.js version pin ve license notices koru. Standalone build tek HTML, inline CSS ve script, assetleri inline data veya runtime asset registry ile göm. `file://` kullanımında local fetch, ES module import/CORS veya remote CDN zorunluluğu olmasın. Vite'ın varsayılan çok dosyalı output'u standalone diye sunma. `dist/web` Android/HTTP için ayrı tutulabilir. İnternet yokken de menüden Phase kapsamı oynanabilmeli. Kaynak ZIP içinde node_modules, secret, özel credential, gereksiz cache ve önceki büyük release archive olmasın.

## 3.1 Tek gameplay otoritesi

RunState ve CombatState serializable domain; DungeonGridService, CombatService, EffectResolver, IntentScheduler, RewardAuthority, InventoryService, WorkshopService, ProgressionService, SaveManager ve SceneFlow açık sorumluluklara sahip olsun. UI state'i kopyalayıp ikinci bir gameplay motoru kurma. InputRouter aktif layer'a tek komut gönderir. Domain komutu validate → compute → commit → events → render şeklinde işler. Animasyon, timeouts, FPS, audio ve presentation RNG gameplay sonucunu belirlemez. Gameplay RNG state ve seed derivation testli, Math.random gameplay için yasak. Room ve dekor binding coordinate/seed ile sabit, keşif sırasından bağımsız.

Stable content ID, runtime actor/card instance UID, schema version. Data references validate. Card/part/ability için ikinci bir effect dili oluşturma; reusable effect, condition, selector ve lifecycle opcodes kullan. GDD Ek A U1–U5'i tek resolver/scheduler altyapısında kapsa. Debug fixture yalnız test context; production fallback değildir.

## 3.2 Önerilen data kontratları

Bunlar uygulama şeması örneğidir, birebir alan adı zorunluluğu değildir; dokümante et ve validate et.

```text
CardDef: id, owner, pool, type, rarity, cost, target, effects[], lifecycle,
         upgrade, unlock, artId, locKeys
CardInstance: uid, defId, upgradeLevel, temporaryCost, instanceFlags
EnemyDef: id, role, biome, baseHP, baseBlock, parts[], intents[], conditions,
          phaseRules, resourceRules, loot, artId, locKeys
PartDef: id, durability, dismantleResistance, weakness, activeEffects,
         brokenEffects, removedEffects, loot, artLayers
EnemyActor: uid, defId, hp, block, statuses, partsState, resource, phase,
            counters, intent, slot, alive
RoomState: id, x, y, edges, kind, bindingId, seen, resolved, pendingRewardId
ProductDef: id, owner, recipeId, equipmentType, effects, upgrade, durability,
            moduleCompatibility, boundCardId, salvage, artId, locKeys
RewardRecord: id, sourceId, state, options, selected, committedBundle, revision
RunState: id, seed, mode, character, biome, topology, pose, fog, player,
          deck, inventory, equipment, combat, pending, rngStates, ledgers
```

Blueprint, recipe, product ve module cross-reference audit; her unlocked content'in ulaşılabilirliği. TR/EN metinlerini effect parametrelerinden türet veya testle uyumunu doğrula. Save schema değişikliği migration ile.

# 4. Mobil sunum, asset ve performans üretim kuralları

Gerçek perspective camera. Modüler floor/wall/ceiling, door openings, tile-neighbor graph; 3D mesh occlusion/depth. Camera movement 3D world units ile; head bob ve sway yalnız offset. Room/fork/turn geçişlerinde gerçek 90° yaw, easing, clip/mesh doğrulama. Yakındaki prop hızla geçer, uzak objeler doğal büyür. Combat yaklaşımı world context içinde. Aynı koridor dönüşte korunur.

Landscape safe area, dynamic viewport, orientation fallback; fullscreen yalnız supported/user gesture. Sol forward/back/turn D-pad, sağ interact/inventory, solak mirror. Büyük dokunmatik hedefler, pointer events, capture/cancel, overlay'de tap-through yok. Combat'ta D-pad gizle. Kart tap preview + target tap, optional drag; küçük part için büyük liste. 640×360 / 844×390 / 960×432 gibi CSS viewport testleri. 16:9–22:9; referans 1920×1080, sabit piksel UI ölçekleme tek başına yeterli değil. UI okunabilirliği gerçek screenshot üzerinden kontrol et.

Procedural assetler ayrı kaynak/generator ve atlas ID'leri ile, render code içine rastgele gömülmüş çizimler olarak dağılmasın. Seamless surface textures, unique doors/props, consistent outline, painterly detail. Enemy body + target mask/part layers, removed görünmez, broken hasarlı overlay; shadow ve portrait. Üç artisan için persistent hands/tool, travel bob ve recoil; ayrı walk/pickup/inspect animasyon seti üretme zorunluluğu yok. 25 decor/biome, 100 toplam. Kart, materyal, blueprint, ürün, module ve UI görsel çeşitliliği; metin grafik içine bake edilmez. Placeholder/mockup'ı üretim görseli sayma. Gerçek runtime screenshot üret.

Mobil GPU: texture atlas, draw call budget, instancing/culling, pooled geometry/material, dispose, DPR clamp, az dinamik ışık/gölge, quality profile. Low 512/75%/30fps, Medium 1024/85%/60fps, High 2048/100%/60fps başlangıç hedefleri; ölçümle ayarla. Logic FPS bağımsız, animation speed etkilemez. WebGL unsupported/context lost handling, background render/audio suspend. Performans ölçümünü koşullarıyla raporla; desktop browser emulation fiziksel Android ölçümü değildir.

AudioManager Web Audio first gesture unlock, music/ambience/SFX/spatial ve master buses, crossfade, loop/cue, mute/volume, suspend/resume. Original procedural 20 music + 100+ SFX sonunda; erken Phase'lerde bağlama uygun gerçek ses, ileride replaceable bank. Aynı melodinin küçük pitch değişimini özgün track sayma.

# 5. Save, transaction ve recovery

SaveManager Phase 1'den itibaren: IndexedDB + localStorage fallback, backend probe, A/B slot, monotonic revision, schema/content version, checksum, read-back validation. Önce yeni slot, doğrulama sonrası latest; eski geçerliyi koru. En yeni valid yüklenir; corrupt ise önceki; ikisi geçersizse uyarı/import/reset seçimi. Migration testli; sessiz wipe yok. Export/Import JSON, validate ve açık replace confirmation; invalid import mevcut profile zarar vermez. File origin değişiminde otomatik save aktarımı garanti değil, bunu kullanıcıya belirt.

Her domain checkpoint'te save: traversal arrival, turn/action, room selection, workshop commit, reward, biome/mode completion, meta claim. Background flush best effort; son tamamlanan güvenli commit'ten restore. Yarım animasyon replay hasar uygulamaz. Reward/part loot/biome completion/meta payout exact-once ledger. Pending reward canonical, RNG yeniden roll edilmez. Atomic bundle kapasite kontrolü: tamamı sığmazsa hiçbir item/HP/para mutation yok; pending. Dismantle ve convert sınırsız kaynak exploit yaratmaz. Player defeat'te kaybedilen encounter loot/completion yok. Restart yeni seed, abandon clear/no completion. Save'de actor parts/intent, piles, RNG, facing, fog, pending states ve meta bulunur. Production/debug profile ayrı.

# 6. Phase yürütme protokolü

Her phase başında önceki phase report, source, tests ve `PHASE_STATUS.json` incele. Çalışan önceki build'i mümkünse yeniden üret ve regression baseline al. Mevcut dosyaları koru; yeni Phase için migration planı oluştur. Sadece sıradaki Phase'in production kapsamını bitir, sonra test ve artefact üret. Kullanıcı "sonraki Phase" dediğinde aynı repository/source ZIP'ten devam et. Birden fazla Phase'i sahte completion ile atlama. Kullanıcı bir phase bugfix istiyorsa önce onu düzelt, raporu güncelle ve aynı phase'in regression testini çalıştır.

Her Phase için: plan → implement → content validate → unit/integration → actual browser run → screenshot → standalone offline smoke → package → report. Bloker varsa çözmeye çalış; çözülemeyen sonucu açık belirt. Çıktı eksikse phase complete işaretleme. Kullanıcı laptop testi yapamıyor diye otomatik testleri atlama; ayrıca kullanıcı onayı istenmedikçe manuel test bekleyen gereksiz süreç kurma.

## PHASE 01 — 3D Dungeon Foundation (İLK ÇALIŞTIRMA)

**Amaç:** Kart savaşı olmadan da gerçek bir dungeon crawler gibi hissedilen, mobilde oynanabilir ve sonraki tüm Phase'lerin temeli olan keşif motoru.

1. Repository, Vite, pinned Three.js, offline packer ve test altyapısını kur. App/SceneFlow, RunState, RNG, content registry, localization, InputRouter, SaveManager, PlatformAdapter, AudioManager başlangıç modüllerini oluştur.
2. Gerçek 3D modular grid dünya: giriş, düz corridor, L turn, T/fork, loop, dead end, door thresholds. Seed generator B1 quota yapısını sonraki Phase için desteklesin; phase-specific oynanabilir keşif odaları ve debug test graph üret. Henüz gerçek combat/reward olmayan oda işaretlerini future content gibi açık et veya keşif test rotasıyla sınırla; sahte battle sonucu üretme.
3. Storage Halls art baseline: çizilmiş ahşap zemin/duvar/tavan, kasalar, raflar, bez ruloları, oyuncak prop, amber ışık, fog, door variants ve physical route badges. 25-decor nihai B1 hedefini Phase 4'te tamamla; bu phase gerçek çeşitlilik ve kaliteyle başlasın. Persistent Tailor hands/scissors sprite.
4. Camera at actual world position, forward/back tile tween, 90° turn, fork, occlusion, parallax, movement lock, collision graph ve backtrack. Statically painted corridor screenshot veya zoom kullanma. RenderBridge aynı topology state'ten çalışsın.
5. Landscape touch HUD, HP placeholder yerine gerçek başlangıç domain değeri veya bu phase kapsamına uygun exploration HUD, minimap/fog, pause/settings, seed/new expedition/continue, left-handed toggle, quality/motion/text settings, fullscreen orientation fallback. TR/EN temel metinleri. Basit gerçek exploration SFX/ambience.
6. A/B save, export/import, pose/facing/fog, seed/graph restore; deterministic test. Browser file save sınırlamasını uyarı ile ele al. Debug panel seed/graph inspection ve FPS. Phase 01 completion: keşif rotası/exit hedefi, açık test sonucu; tam run victory veya boss loot olarak gösterme.

**Acceptance gates:**
- En az 100 farklı seed ile graph bağlantı, loop/branch, edge consistency, deterministic binding ve reachability testleri; başarısız seed log.
- Aynı seed ve farklı exploration order'da aynı room/decor binding.
- Gerçek 3D camera coordinates değişir, 90° rotasyon geçerli, blocked edge geçilemez; ileri/geri ve loop fiziksel çalışır.
- Gerçek runtime görsel kanıtı: straight, approach, turn/fork, backtrack, minimap, mobil viewport; screenshot tek başına hareket kanıtı değildir, mümkünse ardışık frame/trace/video.
- Touch button ve modal input lock, safe area, 3 landscape viewport; console errors ve network yok. Reload/export/import/save corruption fallback.
- Standalone HTML file:// ve HTTP smoke, offline no external requests. Oynanabilir phase build, source ZIP ve raporlar.

**Bu Phase'te yapma:** 210 kart, tüm boss, tam crafting, tam meta, billing veya tüm biome üretimi. Bunların domain extension noktalarını planla fakat çalışmayan feature'ı tamamlandı diye sayma.

## PHASE 02 — Tactical Combat Engine

Tailor starter 10 kart; kaynak/HP başlangıç parametreleri ve temel Thread/helper davranışı. CardDef/Instance, draw/discard/exhaust, 3 energy/5 draw/cap10, cost, Block, effect resolver, statuses, turn/action queue, intent feedback, multi-target and defeat. Single/dual/triple encounter staging, gerçek corridor-to-combat yaklaşımı, touch card preview/targeting, card counters, turn banner. Test fixture ile örnek normal enemy, production progression'e yanlış bağlanmasın. İlk production karşılaşmaları gerçek oynanabilir olsun. Minimal gerçek reward loop, Phase 3/4'te genişletilecek. Save mid-turn/intent/actor/RNG. Regression: illegal target/cost no mutation, discard shuffle replay, lethal exact-once, dead actor no action, last primary victory, double tap, reload mid-action, same world return. Görsel kanıt ve standalone.

## PHASE 03 — Salvage & Inventory

Canonical part state/durability/dismantle/expose/loose/secure, dört damage type, floor ×1.25 weakness, body/part separate. Layered sprite mask, hit/removed/defeat visuals; part targeting direct tap + list. Damaged/Intact/Pristine, altı materyal, atomic 8-slot/stack20, pending loot, inventory/quality UI ve reward ledger. Upgrade kapasitesi için data model. Part break ve removed terminal/lifecycle, ability suppression, intent revalidation, no support independent loot, defeat no loot. Test: full bag atomic, multi-material bundle, duplicate reward/reload, body kill valid, exact weakness rounding, visuals reflect state, backward compatibility.

## PHASE 04 — Storage Halls Complete

GDD Ek A canonical 8 normals/HP, 16 normal encounter (bileşimleri author et), Toy Captain, Tin Recruit + üç Lost support, Grand Toy Keeper exact mechanics, 6 authored event (3 canonical +3 yeni), Material Cache weighted, Safe heal, Workshop revisitable shell. 25 decor, bütün room doors, B1 art/audio. Encounter early/mid/late, production graph quota, boss gate/approach, reward three-card offer, completion flag/summary/defeat/restart/abandon. Workshop gerçek crafting Phase 5'e kadar shell. B1 normal modda Keeper HP 220, phase2 ≤50%, Collection 0/6, support cap2, 4 part exact effect, summon cycle, priority, absorb/reassemble ve canonical loot testleri. Boss reward önce, completion sonra; Phase 4'te devam eden biome henüz yok. Test: simüle edilen tam B1 win/fail, tüm encounter şablonları validate, event full bag no HP loss, support cleanup, reward exact-once. Gerçek boss/room screenshots.

## PHASE 05 — Workshop & Crafting

Sekiz işlem: Craft, Upgrade, Modules, Dismantle, Inventory, Repair, Convert, Card Upgrade. 60 blueprints/products (15×3 +15 common), 30 modules data ve özgün asset; mevcut Tailor/common production erişimi, sonraki artisan/biome içerikleri data/test ile doğrulanır, unlock şartı olmadan sahte erişim yok. Recipe/material quality, slot upgrade 8/12/16/20/24, 3 equipment/module/consumable, conversion 3:1, durability, bound cards, upgrade constraints, preview, atomic transaction. Gerçek crafting UI ve loot→craft→combat build test. Dismantle/convert exploit, invalid recipe, full output rollback, equip/unequip bound lifecycle, save resume. Ürünlerin effect'leri gerçek combat/domain'e bağlanır; yalnız açıklama olarak bırakılmaz.

## PHASE 06 — Three Artisans & 210 Cards

Tailor Thread/helpers, Clockmaker Wind-Up/Program Queue/delay/early trigger/Main Mechanism/jam/repair, Carver Sharpness/Carve Mark/expose/secure/pristine. 3 unique starter decks, 9 loadout data, portrait/hands. 50×3 +20 common +30 crafted +10 status/curse/special =210 unique base CardDef; upgrade variants sayılmaz. Her card effect executable; schema/reference/localization art validation, cost/target/lifecycle test. GDD U1–U5 generic contracts kapsanır. Reward filtering, crafted bound, debug test ile future unlock'lar. Test her karakterle B1 tamamlanabilir; kaynak/fail/queue edge cases, crafted compatibility, deterministic replay, all cards smoke.

## PHASE 07 — Assembly Floor

10 normals, 20 encounters, 2 elites, 4 supports, 8 events, 25 decor; mechanical assembly art/audio. The Assembly Foreman 340 HP hedef, 3 phases/5 parts, Production Queue, support üretimi, part replacement explicit identity. B1→B2 confirmed transition, same build + eksik HP'nin %30 heal, separate seeded topology, save migration. Test iki-biome run ve tüm yeni behaviors, support cap, broken/removed abilities, new context. Tek biome demo restriction dev'de zorunlu değil.

## PHASE 08 — Prototype Wing

10 normals, 24 encounters, 2 elites, 4 supports, 10 events, 25 decor, porcelain/glass/cold art/audio. Porcelain Architect 460 HP hedef, 3 phases/6 parts, card manipulation/hidden intent/variable weakness. UI açık gizli intent göstergesi, scheduler revalidation. B2→B3 transition aynı build. Test storage/delay/curse lifecycle, dynamic part field override, repeated phase transitions, 3-biome save/replay. Yeni içerik data distinct.

## PHASE 09 — Making Room

12 normals, 24 encounters, 3 elites, 4 supports, 12 events, 25 decor. The Making Machine 650 HP hedef, 4 phases/8 parts, production/final core, capped supports. B3→B4, final victory/defeat/summary, campaign outcome ledger. Toplam 68 enemy/support, 84 encounters, 36 events, 100 decor audit. Test complete 4-biome run, all bosses, no forced salvage, transitions, fail/restart/abandon, long-session save. Hedef süreyi simülasyon ve gerçek oynama ile ölçebiliyorsan ölç, ölçmediysen tahmin olarak açıkla.

## PHASE 10 — Meta Progression

Hub evolving art, Inspiration, Workshop Lv1–30, 3×25 Mastery, 9 loadout, 24 upgrade, 60 blueprint research, 60 achievement, 50 milestone, full Codex, stats/run history. Reward formula/XP/price curves author ve balance et; yatay unlock, ilk run kazanılabilir. Run state vs persistent scope, exact-once result/claim, valid discovery records, loadout locked conditions, research spend, save import migration. Test duplicate meta claims, defeat/abandon rules, unlock reachable, capped level XP, zero negative currency, new run reset/persist, UI.

## PHASE 11 — Complete Endgame

5 mod: Ascension 20 cumulative levels per artisan (A20 özel final phase), Endless Workshop, Boss Rush dört boss, Daily date seed offline, 30 authored Artisan Trials (10/character). İlk campaign win unlock. ModeConfig aynı domain resolver ve generators, mode restrictions/reward/record. Test unlock, level progression, difficulty stack, same date seed, date change, boss rush transitions, endless cycle/save/scaling limits, 30 trial feasibility. Global leaderboard veya server yok; local record anti-cheat garantisi yok.

## PHASE 12 — Production Polish

Tüm content counts ve runtime reachable audit, art cohesion, layered sprites, prop occlusion, readable 3-enemy and boss staging, cards/Workshop/Hub/event/summary/codex UI, TR/EN complete catalog, onboarding, settings/accessibility, 20 original music +100 SFX variants, audio crossfade/spatial. Mobile quality presets, FPS/memory/draw calls, context-loss/background lifecycle, offline file/HTTP. Balance: resource economy, win/fail, body vs salvage, all character builds, no permanent stat power creep, run pacing. Real screenshots for all major screens, no placeholder. Full suite plus multiple seed replay, complete campaign and all mode smoke; manual physical-device tests reported only if actually done. Development standalone all content unlocked by entitlement (normal progression unlocks still apply; debug bypass separate).

## PHASE 13 — Android Release Preparation

Capacitor Android app, landscape, offline bundled assets, safe area/fullscreen, native lifecycle/storage adapter, audio pause/resume, Android save migration/import. Free demo Tailor/Storage Halls/basic crafting/unlimited runs; one-time non-consumable full unlock and restore flow, pending/cancel/error, offline last verified entitlement policy. No ads/subscription/P2W. Dev build all accessible; production entitlement dev bypass impossible. Product ID, application ID, signing credentials and store account user-supplied where required; do not invent secrets or claim live purchase verification. Verify applicable current Play/SDK/billing requirements during this phase, use supported official APIs; no guarantee from this prompt's date. APK/AAB build if SDK/signing environment available; distinguish debug APK, unsigned artifact and signed release. Run Android tests if actual emulator/device available, document limitations. Also deliver standalone web build and source. Itch demo and later PC adapter optional, not required to finish Android phase.

# 7. Test matrix — minimum reusable gates

| Alan | Zorunlu kontrol |
|---|---|
| Generator | 100+ seeds, reachable rooms/boss, edge parity, loop/backtrack, deterministic room/decor |
| Render | Actual coordinates/yaw, correct occlusion, no wall clipping, scene continuity |
| Input | Touch, pointer cancel, multi-tap, modal exclusivity, portrait prompt, safe area |
| Combat | 3 energy/5 draw/10 cap, cost, intent, multi-hit, block reset, dead actor, victory/defeat |
| Salvage | Damage floor, active/broken/removed, ability modifier, no duplicate part loot |
| Transactions | Full bundle atomic, HP loss rollback, no negative balance, pending restore |
| Boss | Canonical Keeper rules, phases, support cap, intercept/summon, fallback, cleanup |
| Save | A/B corruption fallback, migration, export/import, reload mid-turn/reward, exact-once |
| Content | ID uniqueness, schema, references, counts, loc keys, actual reachable effects |
| Progression | Win/fail/reset, unlock prerequisites, mastery, achievement/milestone claims |
| Modes | Unlock, seed, records, rules, victory/defeat, long-run save |
| Browser | Actual playable runtime, 3 landscape sizes, console, offline file & HTTP |
| Audio | Gesture unlock, mute, fade, suspend/resume; actual sound playback if environment permits |
| Performance | Frame-time/FPS, draw calls, memory where supported, device/browser noted |

Her Phase sadece kendi sistemlerinin yeni testleri + önceki tüm regression testlerini çalıştırır. Deterministic command replay seed+commands+state hash; presentation speed/RNG farkı gameplay hash değiştirmemeli. Headless simulation tests tek başına görsel/UX testi değildir. Gerçek browser screenshot'ları ve runtime test gerekir. Yapamadığın fiziksel Android, GPU veya audio ölçümünü `NOT RUN` olarak belirt.

# 8. Teslimat ve kullanıcıya rapor biçimi

Her Phase sonunda aşağıdaki dosyaları gerçekten oluştur; dosya linkleri/path'leri mevcut olmalı. Örnek Phase 01 adları:

```text
TheForgottenWorkshop_Phase01_Standalone.html
TheForgottenWorkshop_Phase01_Source.zip
TheForgottenWorkshop_Phase01_QA_Report.md
TheForgottenWorkshop_Phase01_Report.md
TheForgottenWorkshop_Phase01_VisualEvidence.zip
```

Source ZIP içinde güncel `docs/PHASE_STATUS.json` (phase, build version, content schema version, completed systems, open issues, test status, next phase), README, GDD, lockfile, data, assets, tests. VisualEvidence gerçek browser screenshot/trace; mümkünse hareket videosu, sahte render/maket değil. Raporlarda actual test command, exit status, passed/failed/skipped/not-run sayısı, browser/viewport, seed, screenshot filename, bilinen sorunlar ve performans koşulları. Test başarısızsa gizleme.

Kullanıcıya tam JS dump verme. Kısa, işe yarar sonuç: phase ve build, indirilebilir gerçek dosyalar, tamamlanan modüller ve gerekçesi, test sonuçları, telefonla 3–6 adımlı hızlı test tarifi, bilinen sorunlar ve sonraki phase. Kullanıcının manuel testi isteğe bağlı; otomatik testler yapılmadan ilerleme önerme. Bir Phase'i başka bir mesajda tamamlayacağını vaat etme; mevcut çalıştırmada yapabildiğin gerçek sonucu teslim et.

# 9. İlk komut — ŞİMDİ BAŞLA

Eşlik eden Master GDD v2.0'ın tamamını oku; Ek A canonical kurallarını ve Ek B varsayımlarını kaydet. Yukarıdaki kontrata göre **yalnızca PHASE 01 — 3D Dungeon Foundation** implementasyonuna başla. Tasarımın tekrar onaylanmasını isteme. Çalışma ortamında gerçek proje dosyaları oluştur, gerçek browser/standalone testlerini gerçekleştir ve Phase 01 teslimat dosyalarını ver. Diğer Phase'leri sonraki kullanıcı talebiyle, aynı kod tabanı üzerinden ilerlet.

En kritik kabul: mobil yatay ekranda dokunarak ileri/geri ve 90° dönüş yaptığımda gerçek üç boyutlu atölye içinde hareket ettiğimi hissetmeliyim. Yakındaki objeler yanımdan geçmeli, uzaktaki kapılar yaklaşmalı, bir fork'tan dönüp aynı yere geri gelebilmeliyim. Eller sabit bir foreground kompozisyon olarak kalmalı. Oyun çevrimdışı tek HTML dosyasında açılmalı. Bu temel doğru değilse kart savaşına geçme.
