# NEXT PHASE — V1.5 Phase 04 hazırlık notu

**Phase 04, kullanıcı onayı olmadan başlamaz.**

## Kanonik kaynak

- `release/LadleMaster_V1.5_Phase03_Source.zip` (SHA-256: `release/LadleMaster_V1.5_Phase03.sha256`) — Phase 01 + 01.1 + 02 + Phase 03 günlük geri dönüş sistemleri
- Git: dal `ccr-7f1e58ef-ivufd8`, Phase 03 commit'i (Phase 02 `58616c4`, Phase 01.1 `adad6f2`, Phase 01 `b7be526`, Phase 00 temeli `affcb24`)
- Çalıştırma: `npm ci && npm test && npm run build` · test derlemesi `npm run build:test` (`window.__KEPCE__` hook'ları) · standalone `node tools/make-standalone.mjs <çıktı.html>`
- Browser smoke: `node tests/e2e/v15-phase03-smoke.mjs`, `v15-phase02-smoke.mjs` ve `v15-phase01-smoke.mjs` (önce `npm run build:test`), `recovery-smoke.mjs` (ayrıca `npx vite build --outDir dist-release`)

## Kayıt şeması (dataVersion 10)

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

## Phase 04 sınırı

Phase 04 (plan): ekipman ve yetenek sistemi — 5 kalite, 20 seviye, ustalık 5/10/15/20, malzeme çantası, 48 temel + 12 evrim yetenek,
6 dal, 4 rarity, 6 set / 12 bonus, dinamik savaş ağacı, Tarif Defteri, eski 24 yeteneğin karşılıkları, tüm modlara ortak API.

Phase 03'ten kalan bağlantı noktaları:
- **Görev sayaçlarını gerçek yetenek olaylarına bağla:** şu an `cards` (seçilen kart), `skillMax` (maks. seviyeye çıkan yetenek), `crits` kullanılıyor.
  Evrim/yeni ekipman olayları için `track(save, '<metric>', n)` çağrısı eklenip `daily_p03.json` şablonlarında / başarım serilerinde kullanılabilir.
- `NEEDS` (Daily.js): yeni ekipman sistemi gelince `enhance` / `craft` kapıları yeni API'ye göre güncellenmeli; başarım `STATE.enhanceLevels`, `slots*` aynı şekilde.
- Tarif Mücadelesi görevleri (`challengeWins`, `challengeRuns`) `needs: 'challenges'` ile kapalı; mod geldiğinde `NEEDS.challenges` açılıp sayaçlar bağlanmalı.
- Yeni reklam yerleşimleri (`testOnlyUnits`) Phase 06'da production ID alacak (JS `monetization.config.js` + `GameAdsPlugin.java`).

Henüz yapılmadı (sonraki fazlar): mod ekonomisi ve Tarif Mücadeleleri (05), mağaza/IAP/yeni reklam ID'leri, etkinlik birleştirme (06), final denge (07).

Açık kalanlar:
- Phase 02 ana menü ve Phase 03 günlük sistemlerin manuel testi (özellikle gerçek gün/hafta geçişi).
- Sekme ekranlarında kalıcı alt menü (Phase 02 raporu, sınırlama 1).
- Gerçek cihaz testleri: güvenli alan, AdMob (yeni yerleşimler dahil, yalnız test reklamı), satın alma.
- V1.5 sürüm adı ve versionCode.
