// StageLauncher — kampanya level'ı başlatmanın TEK yolu: kilit kontrolü, enerji düşümü (runId başına bir kez),
// kalıcı yazım, sahne geçişi. Kayıttan devam (snapshot) bu yoldan geçmez, bu yüzden ikinci kez enerji düşmez.
import { app } from './AppState.js';
import { stageByLevel } from '../data/stages.js';
import { isStageUnlocked } from '../systems/Progression.js';
import { debitForRun } from '../systems/EnergyService.js';

export function newRunId(tag) {
  return `${Date.now().toString(36)}-${tag}-${Math.floor(Math.random() * 1e9).toString(36)}`;
}

export function launchLevel(scene, level) {
  const stage = stageByLevel(level);
  if (!stage || !isStageUnlocked(app.save, level)) return { ok: false, reason: 'locked' };
  const runId = newRunId(stage.id);
  // V1.5: one central start rule for menu / NEXT / REPLAY / RETRY (Menemen L1–L3 first attempt free)
  const r = debitForRun(app.save.energy, runId, Date.now(), stage.energyCost, { freeLevel: level });
  if (!r.ok) return r;
  app.save.activeRun = null; // a new order replaces an old wave checkpoint (its energy was already spent)
  // seasonal: one Santa Potato encounter opportunity per normal run (pity counter persisted with the debit)
  const cfg = EVENT_CONFIGS.find((c) => rollSanta(app.save, c, stage, Date.now()));
  const santa = cfg ? { wave: cfg.santa.spawnWave, type: santaEnemyId(cfg) } : null;
  app.persist(); // energy debit is committed before the run starts
  scene.scene.start('Game', { chapterId: stage.id, runId, santa });
  return { ok: true, charged: r.charged, free: !!r.free };
}

// Alpha 0.4B dungeons: same engine/scene, same energy rule (10, once per runId), unlocked by the campaign.
import { dungeonById, findChapter } from '../data/stages.js';
import { bossKitchenPool, towerNextBlock } from '../systems/V1Modes.js';
import { isDungeonUnlocked } from '../systems/Progression.js';

export function launchDungeon(scene, id, block = null) {
  let dg = dungeonById(id);
  // V1.0: Boss Mutfağı (pool from beaten chapter bosses) and Kazan Kulesi (5-floor block, checkpoint)
  if (id === 'boss_kitchen') dg = findChapter(`D_boss_kitchen:${bossKitchenPool(app.save).join(',')}`);
  if (id === 'tower') dg = findChapter(`T_tower:${Math.max(0, Math.min(towerNextBlock(app.save), block ?? towerNextBlock(app.save)))}`);
  if (!dg || !isDungeonUnlocked(app.save, dg)) return { ok: false, reason: 'locked' };
  const runId = newRunId(dg.id);
  const r = debitForRun(app.save.energy, runId, Date.now(), dg.energyCost);
  if (!r.ok) return r;
  app.save.activeRun = null;
  app.persist();
  scene.scene.start('Game', { chapterId: dg.id, runId });
  return { ok: true, charged: r.charged };
}

// Seasonal event level: same engine, same 5-energy entry (config energyCost), standard starting power.
import { EVENT_CONFIGS, eventById, eventState, isEventUnlocked, eventStage, effectiveNow } from '../events/EventManager.js';
import { rollSanta, santaEnemyId, levelUnlocked, touch } from '../events/EventProgress.js';

export function launchEventLevel(scene, eventId, n) {
  const cfg = eventById(eventId);
  const stage = cfg && eventStage(eventId, n);
  if (!stage || eventState(cfg, effectiveNow(app.save, cfg)) !== 'active') return { ok: false, reason: 'closed' };
  if (!isEventUnlocked(app.save, cfg) || !levelUnlocked(app.save, cfg, n)) return { ok: false, reason: 'locked' };
  const runId = newRunId(stage.id);
  const r = debitForRun(app.save.energy, runId, Date.now(), stage.energyCost);
  if (!r.ok) return r;
  touch(app.save, cfg);
  app.save.activeRun = null;
  app.persist();
  scene.scene.start('Game', { chapterId: stage.id, runId });
  return { ok: true, charged: r.charged };
}

// V1.5 Phase 05 modes (Recipe Challenge / Cauldron Tower: 5 energy; dungeon / Boss Kitchen: one daily entry).
// Same single start rule for the menu and the result screen's PLAY AGAIN / NEXT; a revive costs nothing extra.
import { modeStartCheck, spendEntry } from '../systems/Modes.js';

export function launchMode(scene, chapterId) {
  const now = Date.now();
  const chk = modeStartCheck(app.save, chapterId, now);
  if (!chk.ok) return chk;
  const ch = chk.chapter;
  const runId = newRunId(ch.id);
  if (chk.cost.entry) {
    const r = spendEntry(app.save, chk.cost.entry, chk.cost.id, runId, now);
    if (!r.ok) return r;
  } else {
    const r = debitForRun(app.save.energy, runId, now, chk.cost.energy);
    if (!r.ok) return r;
  }
  app.save.activeRun = null;
  app.persist(); // the energy / entry is committed before the battle starts
  scene.scene.start('Game', { chapterId: ch.id, runId });
  return { ok: true };
}
