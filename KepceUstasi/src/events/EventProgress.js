// Event save data, currency, rewards, daily quests, shop and the secret Santa Potato.
// Every grant is idempotent: a run pays once (runId ledger), a quest once (instance id), a first win once (level),
// the final set once per save (finalReward record), the Santa hat once. Normal save data is never modified here
// except the shared `claimedRuns` guard and `stats` counters that every run result already updates.
import { L, eventState, effectiveNow, isEventUnlocked, shopOpen } from './EventManager.js';
import { grantCosmetic, grantSet, owns, COSMETICS } from './Cosmetics.js';
import { ENEMIES } from '../data/content.js';

export const EVENT_SAVE_SCHEMA = 1;

export function eventSave(save, cfg) {
  save.events ||= {};
  const ev = (save.events[cfg.eventId] ||= {});
  const d = {
    schemaVersion: EVENT_SAVE_SCHEMA, eventId: cfg.eventId, highest: 1, levels: {}, snowflakes: 0, earnedTotal: 0,
    quests: { day: null, list: [], backlog: [], everClaimed: false }, purchases: {}, finalReward: null,
    santa: { pity: 0, appearances: 0, rewarded: null }, claimedRuns: [], rewardLog: [], lastSeenAt: 0,
  };
  for (const [k, v] of Object.entries(d)) if (ev[k] === undefined) ev[k] = v;
  return ev;
}
export function touch(save, cfg, now = Date.now()) {
  const ev = eventSave(save, cfg);
  ev.lastSeenAt = Math.max(ev.lastSeenAt || 0, now);
  return ev;
}
function log(ev, entry) {
  ev.rewardLog.push(entry);
  if (ev.rewardLog.length > 300) ev.rewardLog.splice(0, ev.rewardLog.length - 300);
}
function addFlakes(ev, n, why, at) {
  if (!n) return 0;
  ev.snowflakes += n;
  ev.earnedTotal += n;
  log(ev, { kind: 'snowflakes', n, why, at });
  return n;
}
const claimRun = (save, ev, runId) => {
  if (save.claimedRuns.includes(runId) || ev.claimedRuns.includes(runId)) return false;
  save.claimedRuns.push(runId);
  if (save.claimedRuns.length > 50) save.claimedRuns.splice(0, save.claimedRuns.length - 50);
  ev.claimedRuns.push(runId);
  if (ev.claimedRuns.length > 400) ev.claimedRuns.splice(0, ev.claimedRuns.length - 400);
  return true;
};

// ---------------------------------------------------------------- levels
export const levelUnlocked = (save, cfg, n) => n >= 1 && n <= cfg.levels.length && n <= eventSave(save, cfg).highest;

// Event stage result. Victory: first win 25 (+ boss bonus on L5/L10), replay 10, + gift-box snowflakes (capped).
// The final boss's first win grants the legendary set once.
export function applyEventStageResult(save, cfg, stage, run, { victory }, nowRaw = Date.now()) {
  const now = effectiveNow(save, cfg, nowRaw);
  const ev = touch(save, cfg, nowRaw);
  if (!claimRun(save, ev, run.runId)) return { duplicate: true, reward: null };
  const r = cfg.rewards;
  const reward = { snowflakes: 0, firstWin: false, bossBonus: 0, gifts: 0, unlocked: [], finalSet: [] };
  const live = eventState(cfg, now) === 'active';
  recordRunMetrics(save, cfg, run, now, { victory, event: true });
  if (victory) {
    const st = (ev.levels[stage.level] ||= { cleared: false, wins: 0, stars: 0 });
    reward.firstWin = !st.cleared;
    st.cleared = true;
    st.wins++;
    st.stars = Math.max(st.stars, run.result?.stars || 0);
    if (reward.firstWin) st.firstWinAt = now;
    if (stage.level >= ev.highest && stage.level < cfg.levels.length) ev.highest = stage.level + 1;
    if (live) {
      reward.bossBonus = reward.firstWin ? r.bossFirstWinBonus?.[stage.level] || 0 : 0;
      reward.gifts = Math.min(r.giftSnowflakeMaxPerRun, (run.eventLoot?.snowflakes || 0) * r.giftSnowflakePerOpen);
      reward.snowflakes = addFlakes(ev, (reward.firstWin ? r.eventFirstWin : r.eventReplayWin) + reward.bossBonus + reward.gifts, `level:${stage.level}`, now);
    }
    if (stage.level === r.finalLevel && !ev.finalReward) {
      reward.finalSet = grantSet(save, r.finalReward, cfg.eventId, now);
      ev.finalReward = { id: r.finalReward, at: now, source: cfg.eventId };
      log(ev, { kind: 'finalSet', id: r.finalReward, at: now });
    }
  }
  save.activeRun = null;
  save.stats.runs++;
  if (victory) save.stats.wins++;
  return { duplicate: false, reward };
}

// Hook from the normal campaign result (already runId-guarded by applyStageResult).
export function onNormalStageResult(save, cfg, run, victory, nowRaw = Date.now()) {
  const now = effectiveNow(save, cfg, nowRaw);
  const out = { snowflakes: 0, santaHat: false };
  if (!save.events?.[cfg.eventId] && eventState(cfg, now) !== 'active') return out; // never touched this event
  const ev = touch(save, cfg, nowRaw);
  if (run.stats?.santaKilled && !ev.santa.rewarded) {
    // the Santa Potato pays when DEFEATED (also on a lost run), exactly once per save
    if (grantCosmetic(save, cfg.santa.reward, `${cfg.eventId}:santa`, now)) out.santaHat = true;
    ev.santa.rewarded = { at: now, runId: run.runId };
    log(ev, { kind: 'santaHat', at: now });
  }
  if (eventState(cfg, now) !== 'active' || !isEventUnlocked(save, cfg)) return out;
  recordRunMetrics(save, cfg, run, now, { victory, event: false });
  if (victory) out.snowflakes = addFlakes(ev, cfg.rewards.normalLevelWin, 'normalWin', now);
  return out;
}

function recordRunMetrics(save, cfg, run, now, { victory, event }) {
  const k = run.stats?.killsByType || {};
  const add = (m, n) => recordQuest(save, cfg, m, n, now);
  for (const [type, n] of Object.entries(k)) add(`kill_${type}`, n);
  add('hattedKills', run.stats?.hattedKills || 0);
  if (event) {
    add('bells', run.stats?.bellsCaught || 0);
    add('snowstorms', run.stats?.snowstorms || 0);
    if (victory) add('eventWins', 1);
    if (victory && (run.stats?.hpLost || 0) === 0) add('flawlessEventWins', 1);
  }
}

// ---------------------------------------------------------------- daily quests
export function questDay(cfg, t) {
  return new Date(t + (cfg.dailyResetUtcOffsetMinutes || 0) * 60000).toISOString().slice(0, 10);
}
const dayIndex = (day) => Math.floor(Date.parse(`${day}T00:00:00Z`) / 86400000);
function seedPick(pool, n, seed) {
  const a = pool.slice();
  let s = seed >>> 0 || 1;
  for (let i = a.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}
function makeQuests(cfg, ev, day, tag = '') {
  const pool = cfg.dailyQuests.pool.filter((q) => (q.minEventLevel || 1) <= ev.highest); // nothing for unseen enemies
  return seedPick(pool, cfg.dailyQuests.perDay, dayIndex(day) * 7919 + ev.highest).map((q) => ({
    id: `${day}:${q.id}${tag}`, quest: q.id, metric: q.metric, target: q.target, progress: 0, claimed: false, day,
  }));
}
// Rolls the daily quests over (only the daily data). Missed days add a limited catch-up backlog so a player who
// skips days can still finish the event; nothing else (progress, cosmetics, snowflakes) is touched.
export function ensureQuests(save, cfg, nowRaw = Date.now()) {
  const now = effectiveNow(save, cfg, nowRaw);
  const ev = touch(save, cfg, nowRaw);
  const q = ev.quests;
  if (eventState(cfg, now) !== 'active') return q; // no new quests outside the event; earned ones stay claimable
  const today = questDay(cfg, now);
  if (q.day === today) return q;
  if (q.day) {
    // yesterday's unfinished quests expire; each fully missed day adds one catch-up quest (max backlog)
    const gap = dayIndex(today) - dayIndex(q.day) - 1;
    for (let i = 0; i < Math.min(gap, cfg.dailyQuests.catchUpMaxBacklog); i++) {
      if (q.backlog.length >= cfg.dailyQuests.catchUpMaxBacklog) break;
      const missed = new Date((dayIndex(q.day) + 1 + i) * 86400000).toISOString().slice(0, 10);
      q.backlog.push({ ...makeQuests(cfg, ev, missed, ':catchup')[0], catchUp: true });
    }
    // claimable but unclaimed finished quests are never lost
    for (const x of q.list) if (x.progress >= x.target && !x.claimed && q.backlog.length < cfg.dailyQuests.catchUpMaxBacklog + 3) q.backlog.push({ ...x, catchUp: true });
  }
  q.day = today;
  q.list = makeQuests(cfg, ev, today);
  return q;
}
export function recordQuest(save, cfg, metric, n, now = Date.now()) {
  if (!n) return;
  const q = ensureQuests(save, cfg, now);
  for (const x of [...q.list, ...q.backlog]) if (x.metric === metric && !x.claimed) x.progress = Math.min(x.target, x.progress + n);
}
export function questView(save, cfg, now = Date.now()) {
  const q = ensureQuests(save, cfg, now);
  const def = Object.fromEntries(cfg.dailyQuests.pool.map((p) => [p.id, p]));
  const resetAt = Date.parse(`${questDay(cfg, effectiveNow(save, cfg, now))}T00:00:00Z`) + 86400000 - (cfg.dailyResetUtcOffsetMinutes || 0) * 60000;
  return {
    resetInMs: Math.max(0, resetAt - effectiveNow(save, cfg, now)),
    quests: [...q.list, ...q.backlog].map((x) => ({ ...x, name: L(def[x.quest]?.name), done: x.progress >= x.target, reward: cfg.rewards.dailyQuest })),
  };
}
export function claimQuest(save, cfg, instId, nowRaw = Date.now()) {
  const now = effectiveNow(save, cfg, nowRaw);
  const ev = touch(save, cfg, nowRaw);
  const q = ev.quests;
  const x = [...q.list, ...q.backlog].find((y) => y.id === instId);
  if (!x) return { ok: false, reason: 'unknown' };
  if (x.claimed) return { ok: false, reason: 'claimed' };
  if (x.progress < x.target) return { ok: false, reason: 'progress' };
  x.claimed = true;
  addFlakes(ev, cfg.rewards.dailyQuest, `quest:${instId}`, now);
  let cosmetic = null;
  if (!q.everClaimed) {
    q.everClaimed = true; // participation reward: the first completed quest gives the Holiday Chef Hat
    if (grantCosmetic(save, cfg.rewards.firstQuestCosmetic, `${cfg.eventId}:firstQuest`, now)) cosmetic = cfg.rewards.firstQuestCosmetic;
  }
  q.backlog = q.backlog.filter((y) => !y.claimed);
  return { ok: true, snowflakes: cfg.rewards.dailyQuest, cosmetic };
}

// Event over: rewards that were EARNED but not claimed are delivered automatically (once), nothing is removed.
export function settleEndedEvent(save, cfg, nowRaw = Date.now()) {
  const now = effectiveNow(save, cfg, nowRaw);
  const ev = save.events?.[cfg.eventId];
  if (!ev || ev.settledAt || eventState(cfg, now) !== 'ended') return { settled: false, snowflakes: 0, cosmetics: [] };
  const out = { settled: true, snowflakes: 0, cosmetics: [] };
  const q = ev.quests || { list: [], backlog: [] };
  for (const x of [...(q.list || []), ...(q.backlog || [])]) {
    if (x.progress >= x.target && !x.claimed) {
      const r = claimQuest(save, cfg, x.id, nowRaw);
      if (r.ok) {
        out.snowflakes += r.snowflakes;
        if (r.cosmetic) out.cosmetics.push(r.cosmetic);
      }
    }
  }
  ev.settledAt = now;
  log(ev, { kind: 'settled', at: now, snowflakes: out.snowflakes });
  return out;
}

// ---------------------------------------------------------------- shop
export function shopItems(save, cfg) {
  const ev = eventSave(save, cfg);
  return cfg.shopItems.map((it) => ({ ...it, def: COSMETICS[it.id], owned: owns(save, it.id), affordable: ev.snowflakes >= it.price }));
}
export function buyItem(save, cfg, itemId, nowRaw = Date.now()) {
  const now = effectiveNow(save, cfg, nowRaw);
  const ev = touch(save, cfg, nowRaw);
  const it = cfg.shopItems.find((x) => x.id === itemId);
  if (!it) return { ok: false, reason: 'unknown' };
  if (!shopOpen(cfg, now)) return { ok: false, reason: 'closed' };
  if (owns(save, itemId)) return { ok: false, reason: 'owned' };
  if (ev.snowflakes < it.price) return { ok: false, reason: 'funds' };
  ev.snowflakes -= it.price; // atomic: balance, purchase record and cosmetic in one write by the caller
  ev.purchases[itemId] = { at: now, price: it.price };
  grantCosmetic(save, itemId, `${cfg.eventId}:shop`, now);
  log(ev, { kind: 'purchase', id: itemId, price: it.price, at: now });
  return { ok: true };
}

// ---------------------------------------------------------------- Santa Potato (secret)
// One "encounter opportunity" per normal campaign run during the event, until the hat is earned.
// Guaranteed appearance on the pityMax-th opportunity; appearing does not reward — defeating does.
export function rollSanta(save, cfg, stage, nowRaw = Date.now(), rand = Math.random) {
  const now = effectiveNow(save, cfg, nowRaw);
  if (!stage?.isStage || eventState(cfg, now) !== 'active' || owns(save, cfg.santa.reward)) return false;
  const ev = touch(save, cfg, nowRaw);
  if (ev.santa.rewarded) return false;
  ev.santa.pity++;
  if (ev.santa.pity >= cfg.santa.pityMax || rand() < cfg.santa.chancePerOpportunity) {
    ev.santa.pity = 0;
    ev.santa.appearances++;
    return true;
  }
  return false;
}
export const santaEnemyId = (cfg) => cfg.santa.enemyId;
export const isHattedType = (type) => !!ENEMIES[type] && !ENEMIES[type].eventEnemy && !ENEMIES[type].boss;

// Standardised event starting power: every player has the same permanent stats in event levels
// (all permanent upgrades at the config level, common gear, no enhancement). Run cards and ladle physics stay.
import { permStats } from '../systems/Progression.js';
export function eventPerm(cfg) {
  const lv = cfg.standardPower?.upgradeLevel ?? 3;
  const up = Object.fromEntries(['capacity', 'width', 'toughness', 'mastery', 'pan', 'spice'].map((k) => [k, lv]));
  return permStats({ upgrades: up, equipment: { weapon: 'common', ladle: 'common', apron: 'common', pan: 'common' }, equipLevels: {} });
}
