# NEXT PHASE — V1.5 Phase 07 hazırlık notu

**Phase 07, kullanıcı onayı olmadan başlamaz.**

## Kanonik kaynak

- `release/LadleMaster_V1.5_Phase06_Source.zip` (SHA-256: `release/LadleMaster_V1.5_Phase06.sha256`) — Phase 01 + 01.1 + 02 + 03 + 04 + 05 + Phase 06 mağaza/billing
- Git: dal `ccr-7f1e58ef-ivufd8`, Phase 06 commit'i (Phase 05 `3ba8b3e`, Phase 04 `1e1d3c4`, Phase 03 `9d5d436`, Phase 02 `58616c4`, Phase 01.1 `adad6f2`, Phase 01 `b7be526`, Phase 00 temeli `affcb24`)
- Çalıştırma: `npm ci && npm test && npm run build` · test derlemesi `npm run build:test` (`window.__KEPCE__` hook'ları) · standalone `node tools/make-standalone.mjs <çıktı.html>`
- Browser smoke: `node tests/e2e/v15-phase06-smoke.mjs`, `v15-phase05-smoke.mjs`, `v15-phase04-smoke.mjs`, `v15-phase03-smoke.mjs`, `v15-phase02-smoke.mjs` ve `v15-phase01-smoke.mjs` (önce `npm run build:test`), `recovery-smoke.mjs` (ayrıca `npx vite build --outDir dist-release`)

## Kayıt şeması (dataVersion 12)

| Alan | Anlam |
|---|---|
| `mainUpgrades: {damage, health, armor}` | 0–200 tam sayı |
| `energy.value` | mevcut enerji (kapasiteyi aşabilir) |
| `energy.cap` | rütbe kapasitesi (`syncEnergyCap` günceller; değiştirmeden önce eski kapasitede tick atılır) |
| `energy.freeUsed: number[]` | ücretsiz ilk denemesi kullanılmış level'lar (1–3) |
| `energy.pendingStart: {runId, charged, freeLevel, at} \| null` | başlatılmış ama savaş sahnesi onaylamamış giriş; menüde `settlePendingStart` iade eder |
| `energy.adDay`, `energy.adUsed` | mevcut V1.4 alanları (+10 reklam, UTC günde 5) |
| `v15: {done, fromDataVersion, at, gift, newInstall}` | migration işareti; `gift` = `{clearedLevels, tips, parts, energy}` veya `null` |
| `mainUpgrades.milestonesClaimed: string[]` | alınmış milestone ID'leri (`main_<eşik>`); ödül: `Rewards.claimMilestoneReward(save, v)` |
| `p02: {chapterRewards: string[], celebrated: number[], at, newInstall}` | alınmış chapter ödülleri (`chapter_L<n>`), kutlanmış bölümler; `migrateToP02` eski kayıtta bitmiş bölümleri kutlanmış sayar |
| `p03: {seed, life, cnt:{d,w}, jar, gift, q:{daily,weekly}, ach, carry, at, newInstall}` | Phase 03: sayaçlar, kumbara, hediye döngüsü, aktif görev dönemleri, alınmış başarımlar (ayrıntı `PHASE_03_REPORT.md` §4). `save.quests` (V1) artık okunmuyor |
| `p04: {book:{seen,picked,evolved}, equipMigrated, equipReport}` | Phase 04: Tarif Defteri ilerlemesi, eski 0–30 ekipman seviyesinin 0–20'ye kayıpsız taşınma işareti ve tek seferlik bilgi. `equipLevels` artık 0–20 |
| `p05: {ch:{stars,plays,ms}, dg:{day,used,ad,bank,cleared}, bk:{day,picks,used,ad,bank,firstWins,wins}, tw:{paidUpTo,claimed}, pendingEntry, migrated}` | Phase 05: mücadele yıldızları (`C_<aile>:<bölüm>:<zorluk>` → true) ve alınmış yıldız ödülleri; günlük zindan/Boss Mutfağı girişleri (UTC gün, `bank` = reklam girişi), zindan zorluk geçişleri, Boss seçenekleri ve ilk zaferler; kule ilk ödül sınırı ve alınmış kat ödülleri; savaşa ulaşmamış giriş (`settlePendingEntry` iade eder). `tower.best` en yüksek kat (1–100) |

- Eski ham kayıt bir kez `kepceUstasi.save.v1.preV15` anahtarına yazılır (debug derlemede `…debug.preV15`).
- `stageProgress.levels[*]` tamamlanma/first-clear verisi değiştirilmedi; Phase 02 özel chapter ödülleri için uygunluk buradan okunmalı, eski clear'lar için **çift ödül verilmemeli**.

## Temel veri tabloları

- `src/data/v15/economy_v15.json` — ana gelişim maliyet/etki, rütbeler (ID, eşik, kapasite, TR/EN ad), 45 milestone aralığı, enerji, bahşiş payı, zorluk eğrisi, geçiş hediyesi.
- `src/systems/MainUpgrades.js` — tüm okuma/satın alma/rütbe/milestone API'si (`RANKS`, `MILESTONES`, `rankOf`, `nextRank`, `reachedMilestones`, `claimMilestone`).
- `src/data/v15/rewards_p02.json` + `src/systems/Rewards.js` — 60 chapter ödülü, 45 milestone ödülü, `grantBundle` (bahşiş/malzeme/mühür/enerji/kozmetik; sahip olunan kozmetik → bahşiş), bildirim sayaçları, bölüm tamamlama.
- `src/data/v15/daily_p03.json` + `src/systems/Daily.js` — kumbara, 28 günlük hediye, 40/30 görev şablonu (`needs` kilit kapıları, `challenges` = Phase 04/05'e kadar kapalı), aktivite, 100 başarım serisi.
- `src/systems/Counters.js` — `track(save, metric, n, now)` ortak sayaç; savaş sonuçları `Daily.trackRun` ile sayılır.
- `src/scenes/DailyMenus.js` — `openTipJar`, `openDailyGift`, `openQuests(tab)`, `showCarryover`.
- `src/scenes/HomeMenu.js` — SAVAŞ sekmesi (`rebuildHome`), `openRanks`, `openChapterRewards`, `openEnergy`, `maybeCelebrate`; `EventMenus.openEventsTab`.
- `src/data/v15/economy_v15.json → difficulty.menemen` — Phase 01.1 Menemen tablosu: normal düşman çarpanı (`mult`), tip bazlı HP (`hp`), final/boss (`final.hpMult/shield/contactDamage/halfHpShield`), `spawnX`, `bossX`, `waves`, L10 `bossPhases`. Bölüm 2–12: `withinChapterHpMult × otherAmplitude` (Phase 07 yeniden dengeler).
- `src/data/stages.js` — `difficultyMult(level)`, `menemenTuning(level)`, her stage'de `difficulty`, `baseHp`, `baseBossHp`, `baseBossShield` (alternatif modlar V1.4.9 değerlerini bunlardan okur).
- `EnemyDirector.makeEnemy`: stage `balance.bossPhases` → yalnız o stage'in boss örneğine `phases` (ortak boss tanımı değişmez).

## Phase 04 yetenek/ekipman API'si (Phase 05 modları bunu kullanır)

- `src/data/skills.js` — 60 kart, `ABILITY_VALUES` (seviye etkileri), `EVOLUTIONS`, `SET_BONUSES`, `LIMITS`, `BRANCHES`, `RARITY`.
- `src/systems/Abilities.js` — `makeOffer`, `applyAbility`, `lv/val/hasSet`, `healChef`, `skillTree(run)`, `cardInfo`.
- `RunController` her modda aynı: yeni mod yalnız stage/mode config vermeli; kart seçimi, setler, evrim, durum etkileri, revive otomatik.
  `run.picks/sets/evoQueue/secondChanceUsed` revive'da korunur, yeni `RunController` ile sıfırlanır.
- `src/systems/Equipment.js` — `ENHANCE_MAX 20`, `QUALITY_GATE`, `MASTERY`, `masteryOf`, `enhanceCost`, `migrateEquipLevels`, `bagItems`.
- Sayaçlar: `cards`, `skillMax`, `evolutions`, `sets` (Daily.trackRun + `recordBook`).

## Phase 05 mod API'si

- `src/data/v15/modes_p05.json` — tüm mod değerleri (aday; Phase 07 dengeler).
- `src/data/modeStages.js` — kimlikten aşama üretimi (`challengeId`, `dungeonStageId`, `bossStageId`, `towerStageId`, `buildModeChapter`); `stages.findChapter` bunları çözer.
- `src/systems/Modes.js` — açılışlar, `modeStartCheck`, `spendEntry/confirmEntry/settlePendingEntry`, `grantAdEntry(save, 'dungeon'|'boss', id, adResult)`, `applyModeResult` (runId başına tek sonuç), yıldız/kat ödülleri, `modeRewardsReady`.
- `src/game/StageLauncher.launchMode`, `src/scenes/ModeMenus.js` (`openModes`, `openChallenges`, `openDungeons5`, `openBossKitchen`, `openTower`).
- Reklam: `monetization.config.js → testOnlyUnits` artık 5 yerleşim (PatrolDouble, QuickPatrol, DailyGiftDouble, DungeonEntry, BossEntry); hepsinin production ID'si Phase 06'da kullanıcıdan gelir. `GameAdsPlugin.java` bunlar için production'da null döner.

## Phase 06 mağaza / billing API'si

- `src/data/v15/store_p06.json` — ürün kataloğu (ID, tür, grup, aday USD, içerik) ve Şef Gelişim Paketi ödülleri.
- `src/systems/Store.js` — `visibleProducts`, `contentsOf`, `grantContents`, `handlePurchase`, `handleRestore`, `reconcile`, `growthState/claimGrowth`, `storeBadges`.
- `src/platform/PurchaseService.js` (GameBilling köprüsü, mock için `getPlugin` enjekte edilebilir) + `src/platform/StoreFlow.js` (`buyProduct`, `syncPurchases`, `watchPurchases`).
- `save.iap = {entitlements, tokens, growthClaimed}`; hak silme yok, token başına tek grant.
- Android: `GameBillingPlugin.java` (Play Billing 8.0.0), `GameAdsPlugin.java` (5 production + 5 test-only yerleşim).

## Phase 07 sınırı

Phase 07 (plan): merkezi ekonomi kalibrasyonu (paket miktarları dahil), 120 chapter / 180 challenge / 100 kule config doğrulaması,
kayıt migration (her eski şema), offline zaman, mobil performans, TR/EN taşma, reklam/oyun regresyonu; Android versionCode
mevcut yayımlanandan büyük (şu an 18 / 1.4.9), mevcut paket ve doğru imza; imza yoksa unsigned açıkça etiketlenir.

Phase 06'dan devreden (kullanıcı aksiyonu):
- Play Console'da `PHASE_06_REPORT.md` §2 ürünlerini açmak ve lisans test hesabıyla gerçek test satın alma.
- 5 yeni AdMob ödüllü birim ID'si (`monetization.config.js → units` + `GameAdsPlugin.adUnit`).
- Yılbaşı Mutfağı'nı açma kararı (`enabled`).

Açık kalanlar:
- Phase 02–06 ekranlarının manuel testi; gerçek cihazda performans, AdMob ve satın alma.
- Sunucu tarafı satın alma doğrulaması / iade iptali yok (rapor §6).
- Mod kart seçim sayıları, ödül ve paket miktarları Phase 07 dengesinde.
