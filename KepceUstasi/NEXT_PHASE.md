# NEXT PHASE — V1.5 Phase 03 hazırlık notu

**Phase 03, kullanıcı onayı olmadan başlamaz.**

## Kanonik kaynak

- `release/LadleMaster_V1.5_Phase02_Source.zip` (SHA-256: `release/LadleMaster_V1.5_Phase02.sha256`) — Phase 01 + 01.1 + Phase 02 ana menü / chapter sistemi
- Git: dal `ccr-7f1e58ef-ivufd8`, Phase 02 commit'i (Phase 01.1 `adad6f2`, Phase 01 `b7be526`, Phase 00 temeli `affcb24`)
- Çalıştırma: `npm ci && npm test && npm run build` · test derlemesi `npm run build:test` (`window.__KEPCE__` hook'ları) · standalone `node tools/make-standalone.mjs <çıktı.html>`
- Browser smoke: `node tests/e2e/v15-phase02-smoke.mjs` ve `v15-phase01-smoke.mjs` (önce `npm run build:test`), `recovery-smoke.mjs` (ayrıca `npx vite build --outDir dist-release`)

## Kayıt şeması (dataVersion 9)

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

- Eski ham kayıt bir kez `kepceUstasi.save.v1.preV15` anahtarına yazılır (debug derlemede `…debug.preV15`).
- `stageProgress.levels[*]` tamamlanma/first-clear verisi değiştirilmedi; Phase 02 özel chapter ödülleri için uygunluk buradan okunmalı, eski clear'lar için **çift ödül verilmemeli**.

## Temel veri tabloları

- `src/data/v15/economy_v15.json` — ana gelişim maliyet/etki, rütbeler (ID, eşik, kapasite, TR/EN ad), 45 milestone aralığı, enerji, bahşiş payı, zorluk eğrisi, geçiş hediyesi.
- `src/systems/MainUpgrades.js` — tüm okuma/satın alma/rütbe/milestone API'si (`RANKS`, `MILESTONES`, `rankOf`, `nextRank`, `reachedMilestones`, `claimMilestone`).
- `src/data/v15/rewards_p02.json` + `src/systems/Rewards.js` — 60 chapter ödülü, 45 milestone ödülü, `grantBundle` (bahşiş/malzeme/mühür/enerji/kozmetik; sahip olunan kozmetik → bahşiş), bildirim sayaçları, bölüm tamamlama.
- `src/scenes/HomeMenu.js` — SAVAŞ sekmesi (`rebuildHome`), `openRanks`, `openChapterRewards`, `openEnergy`, `maybeCelebrate`; `EventMenus.openEventsTab`.
- `src/data/v15/economy_v15.json → difficulty.menemen` — Phase 01.1 Menemen tablosu: normal düşman çarpanı (`mult`), tip bazlı HP (`hp`), final/boss (`final.hpMult/shield/contactDamage/halfHpShield`), `spawnX`, `bossX`, `waves`, L10 `bossPhases`. Bölüm 2–12: `withinChapterHpMult × otherAmplitude` (Phase 07 yeniden dengeler).
- `src/data/stages.js` — `difficultyMult(level)`, `menemenTuning(level)`, her stage'de `difficulty`, `baseHp`, `baseBossHp`, `baseBossShield` (alternatif modlar V1.4.9 değerlerini bunlardan okur).
- `EnemyDirector.makeEnemy`: stage `balance.bossPhases` → yalnız o stage'in boss örneğine `phases` (ortak boss tanımı değişmez).

## Phase 03 sınırı

Phase 03'te yapılacaklar (plan): Bahşiş Kumbarası (Menemen L3 sonrası, 12 saat tavan, ×2 reklam, Hızlı Servis), 28 günlük hediye döngüsü,
günlük/haftalık görev havuzları (40/30, 6/8 aktif), aktivite ödülleri, 100 başarım, ortak olay/sayaç altyapısı.
Yeni reklam yerleşimleri yalnız mock/test adaptörüyle; production ID Phase 06'da.

Phase 02'den kalan bağlantı noktaları:
- Kumbara ve günlük hediye girişleri SAVAŞ sekmesindeki hızlı erişim sütunlarına eklenmeli (`HomeMenu.rebuildHome`, sol/sağ 76 px butonlar).
- Bildirim noktası kuralı: yalnız gerçekten alınabilir ödül.

Henüz yapılmadı (sonraki fazlar): ekipman/60 yetenek (04), mod ekonomisi ve Tarif Mücadeleleri (05), mağaza/IAP/yeni reklam ID'leri,
etkinlik birleştirme (06), final denge (07).

Açık kalanlar:
- Phase 02 ana menünün manuel testi.
- Sekme ekranlarında kalıcı alt menü (bkz. rapor, sınırlama 1).
- Gerçek cihaz testleri: güvenli alan, AdMob, satın alma.
- V1.5 sürüm adı ve versionCode.
