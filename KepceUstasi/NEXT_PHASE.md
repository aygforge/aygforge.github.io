# NEXT PHASE — V1.5 Phase 02 hazırlık notu

**Phase 02, kullanıcı onayı olmadan başlamaz.**

## Kanonik kaynak

- `release/LadleMaster_V1.5_Phase01.1_Source.zip` (SHA-256: `release/LadleMaster_V1.5_Phase01.1.sha256`) — Phase 01 + Phase 01.1 Menemen zorluk revizyonu
- Git: dal `ccr-7f1e58ef-ivufd8`, Phase 01.1 commit'i (Phase 01 `b7be526`, Phase 00 temeli `affcb24`)
- Çalıştırma: `npm ci && npm test && npm run build` · test derlemesi `npm run build:test` (`window.__KEPCE__` hook'ları) · standalone `node tools/make-standalone.mjs <çıktı.html>`
- Browser smoke: `node tests/e2e/v15-phase01-smoke.mjs` (önce `npm run build:test`), `recovery-smoke.mjs` (ayrıca `npx vite build --outDir dist-release`)

## Kayıt şeması (dataVersion 8)

| Alan | Anlam |
|---|---|
| `mainUpgrades: {damage, health, armor}` | 0–200 tam sayı |
| `energy.value` | mevcut enerji (kapasiteyi aşabilir) |
| `energy.cap` | rütbe kapasitesi (`syncEnergyCap` günceller; değiştirmeden önce eski kapasitede tick atılır) |
| `energy.freeUsed: number[]` | ücretsiz ilk denemesi kullanılmış level'lar (1–3) |
| `energy.pendingStart: {runId, charged, freeLevel, at} \| null` | başlatılmış ama savaş sahnesi onaylamamış giriş; menüde `settlePendingStart` iade eder |
| `energy.adDay`, `energy.adUsed` | mevcut V1.4 alanları (+10 reklam, UTC günde 5) |
| `v15: {done, fromDataVersion, at, gift, newInstall}` | migration işareti; `gift` = `{clearedLevels, tips, parts, energy}` veya `null` |
| `mainUpgrades.milestonesClaimed: string[]` | alınmış milestone ID'leri (`main_<eşik>`); `claimMilestone(save, id, grant)` — Phase 02 ödülleri `grant` ile bağlanmalı |

- Eski ham kayıt bir kez `kepceUstasi.save.v1.preV15` anahtarına yazılır (debug derlemede `…debug.preV15`).
- `stageProgress.levels[*]` tamamlanma/first-clear verisi değiştirilmedi; Phase 02 özel chapter ödülleri için uygunluk buradan okunmalı, eski clear'lar için **çift ödül verilmemeli**.

## Temel veri tabloları

- `src/data/v15/economy_v15.json` — ana gelişim maliyet/etki, rütbeler (ID, eşik, kapasite, TR/EN ad), 45 milestone aralığı, enerji, bahşiş payı, zorluk eğrisi, geçiş hediyesi.
- `src/systems/MainUpgrades.js` — tüm okuma/satın alma/rütbe/milestone API'si (`RANKS`, `MILESTONES`, `rankOf`, `nextRank`, `reachedMilestones`, `claimMilestone`).
- `src/data/v15/economy_v15.json → difficulty.menemen` — Phase 01.1 Menemen tablosu: normal düşman çarpanı (`mult`), tip bazlı HP (`hp`), final/boss (`final.hpMult/shield/contactDamage/halfHpShield`), `spawnX`, `bossX`, `waves`, L10 `bossPhases`. Bölüm 2–12: `withinChapterHpMult × otherAmplitude` (Phase 07 yeniden dengeler).
- `src/data/stages.js` — `difficultyMult(level)`, `menemenTuning(level)`, her stage'de `difficulty`, `baseHp`, `baseBossHp`, `baseBossShield` (alternatif modlar V1.4.9 değerlerini bunlardan okur).
- `EnemyDirector.makeEnemy`: stage `balance.bossPhases` → yalnız o stage'in boss örneğine `phases` (ortak boss tanımı değişmez).

## Phase 02 sınırı

Phase 02'de yapılacaklar (plan dokümanına göre): ana menü yeniden tasarımı, rütbe/milestone görsel şeridi ve ödülleri, chapter ödülleri. Phase 01'deki geliştirme ekranı geçici işlevsel ekrandır; yeni tasarım aynı `MainUpgrades` API'sini kullanmalı.

Phase 01'de **dokunulmadı** (sonraki fazlar): Kumbara, günlük hediye, görev/başarım, ekipman/60 yetenek, Tarif Mücadeleleri, zindan/boss/kule ekonomisi (Phase 05), yeni IAP/reklam birimleri, event revizyonu, final denge (Phase 04/07).

Açık kalanlar: Phase 01.1 Menemen eğrisinin insan oynanış onayı, gerçek oyuncu kaydıyla migration, Android cihaz + AdMob test reklamları, V1.5 sürüm adı/versionCode.
