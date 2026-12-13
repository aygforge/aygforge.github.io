// V1.5 Phase 03 — daily return systems: Tip Jar, 28-day gifts, daily/weekly quests with activity rewards,
// 100 permanent achievements. Data: src/data/v15/daily_p03.json. All periods are UTC (Counters.js).
// Safety rules used everywhere here:
//  - every claim is recorded first and paid second (a second tap / a replayed ad callback finds it claimed)
//  - an ad doubles only after a verified reward (Monetization.consumeAdReward); a failed/cancelled ad changes nothing
//  - time only moves forward: a clock set back never pays, re-opens a claim or rolls a period back
//  - offline: everything is computed from timestamps on the next start
import DATA from '../data/v15/daily_p03.json' with { type: 'json' };
import { stageByLevel, LEVEL_COUNT } from '../data/stages.js';
import { UPGRADES, MAX_UPGRADE_LEVEL } from '../data/content.js';
import { AB18_BY_ID } from '../data/v18/abilities_v18.js';
import { LM_EN } from '../lang.js';
import { highestCleared, BOSS_KITCHEN, TOWER } from './V1Modes.js';
import { grantBundle, episodeOf, completedEpisodes } from './Rewards.js';
import { consumeAdReward } from './Monetization.js';
import { mainTotal, mainLevel, MAIN_MAX, MAIN_IDS } from './MainUpgrades.js';
import { EQUIP, RARITIES, ENHANCE_MAX, craftInfo } from './Equipment.js';
import { p03State, track, lifeCount, periodCount, utcDayKey, utcWeekKey } from './Counters.js';

export const DAILY03 = DATA;
const H = 3600000;
import MODES05 from '../data/v15/modes_p05.json' with { type: 'json' };
const lvCleared = (save, l) => !!save.stageProgress?.levels?.[l]?.cleared;
const progressLevel = (save) => Math.max(1, Math.min(LEVEL_COUNT, highestCleared(save)));
export const tipUnit = (save, level = progressLevel(save)) => stageByLevel(Math.max(1, level)).baseTip;
const partsMult = (save) => 1 + (episodeOf(progressLevel(save)) - 1) * DATA.scale.partsPerEpisode;

// A reward line from the data ({tipsX, parts, energy, seals, cosmetic}) scaled to the player's progress.
export function scaled(save, r, mult = 1) {
  return {
    tips: Math.round((r.tipsX || 0) * tipUnit(save) * mult),
    parts: Math.round((r.parts || 0) * partsMult(save) * mult),
    energy: Math.round((r.energy || 0) * mult),
    seals: r.seals || 0,
    ...(r.cosmetic ? { cosmetic: r.cosmetic } : {}),
  };
}
function addTo(sum, g) {
  for (const k of ['tips', 'parts', 'energy', 'seals', 'cosmeticTips']) sum[k] = (sum[k] || 0) + (g[k] || 0);
  if (g.cosmetic) (sum.cosmetics ||= []).push(g.cosmetic);
  return sum;
}

// ================================================================= Tip Jar (Bahşiş Kumbarası)
const J = DATA.tipJar;
export const jarUnlocked = (save) => lvCleared(save, J.unlockAfterLevel);
export const JAR_CAP_MS = J.capHours * H;
export function jarRate(save, level) {
  return {
    tips: (tipUnit(save, level) * J.tipsPerHourX) / H,
    parts: (J.partsPerHour.base + J.partsPerHour.perEpisode * (episodeOf(Math.max(1, level)) - 1)) / H,
  };
}
function jarState(save) {
  const p = p03State(save);
  const j = (p.jar = p.jar && typeof p.jar === 'object' ? p.jar : {});
  for (const k of ['accMs', 'tips', 'parts', 'quickUsed', 'claims']) if (!Number.isFinite(j[k]) || j[k] < 0) j[k] = 0;
  if (!Number.isFinite(j.since)) j.since = null;
  if (typeof j.quickDay !== 'string') j.quickDay = '';
  return j;
}
// Pays the elapsed time at the rate that was in force (rateLevel), then switches to the current progress rate.
// Call before AND after a change of progress: old income keeps the old rate, the new rate only applies afterwards.
export function jarSettle(save, now = Date.now()) {
  const j = jarState(save);
  if (!jarUnlocked(save)) return j;
  const h = progressLevel(save);
  if (j.since == null) {
    j.since = now;
    j.rateLevel = h;
    return j;
  }
  if (now > j.since) {
    const dt = Math.min(now - j.since, Math.max(0, JAR_CAP_MS - j.accMs));
    const r = jarRate(save, j.rateLevel || h);
    j.tips += r.tips * dt;
    j.parts += r.parts * dt;
    j.accMs += dt;
    j.since = now;
  } // clock behind the last settle: nothing accrues until real time passes it again
  j.rateLevel = h;
  return j;
}
export function jarView(save, now = Date.now()) {
  const j = jarSettle(save, now);
  return {
    unlocked: jarUnlocked(save), tips: Math.floor(j.tips), parts: Math.floor(j.parts), accMs: j.accMs, full: j.accMs >= JAR_CAP_MS,
    capMs: JAR_CAP_MS, perHour: jarRate(save, progressLevel(save)), claimable: jarClaimable(j), quickLeft: quickLeft(save, now),
  };
}
const jarClaimable = (j) => j.accMs >= J.minClaimMinutes * 60000 && (Math.floor(j.tips) > 0 || Math.floor(j.parts) > 0);
// One claim: free (×1) or with a verified PatrolDouble ad (×2). A failed ad returns {ok:false, reason:'ad'} and keeps everything.
export function claimJar(save, adResult = null, now = Date.now()) {
  if (!jarUnlocked(save)) return { ok: false, reason: 'locked' };
  const j = jarSettle(save, now);
  if (!jarClaimable(j)) return { ok: false, reason: 'empty' };
  const doubled = adResult != null;
  if (doubled && !consumeAdReward(save, adResult)) return { ok: false, reason: 'ad' };
  const tips = Math.floor(j.tips);
  const parts = Math.floor(j.parts);
  j.tips -= tips; // recorded (emptied) before paying
  j.parts -= parts;
  j.accMs = 0;
  j.claims++;
  const m = doubled ? 2 : 1;
  track(save, 'jarCollect', 1, now);
  return { ok: true, doubled, granted: grantBundle(save, { tips: tips * m, parts: parts * m }, 'tip_jar', now) };
}
// Quick Service: a verified QuickPatrol ad pays 120 min of income at once, 2 per UTC day; the jar is not touched.
export function quickLeft(save, now = Date.now()) {
  const j = jarState(save);
  const day = utcDayKey(now);
  if (j.quickDay !== day && day > j.quickDay) {
    j.quickDay = day;
    j.quickUsed = 0;
  }
  return Math.max(0, J.quickService.perUtcDay - j.quickUsed);
}
export function quickAmount(save) {
  const r = jarRate(save, progressLevel(save));
  const ms = J.quickService.minutes * 60000;
  return { tips: Math.floor(r.tips * ms), parts: Math.floor(r.parts * ms) };
}
export function claimQuick(save, adResult, now = Date.now()) {
  if (!jarUnlocked(save)) return { ok: false, reason: 'locked' };
  if (quickLeft(save, now) <= 0) return { ok: false, reason: 'limit' };
  if (!consumeAdReward(save, adResult)) return { ok: false, reason: 'ad' };
  jarState(save).quickUsed++;
  return { ok: true, granted: grantBundle(save, quickAmount(save), 'quick_service', now) };
}

// ================================================================= 28-day gifts
const G = DATA.dailyGift;
export const giftUnlocked = (save) => lvCleared(save, G.unlockAfterLevel);
function giftState(save) {
  const p = p03State(save);
  const g = (p.gift = p.gift && typeof p.gift === 'object' ? p.gift : {});
  if (!Number.isInteger(g.next) || g.next < 0 || g.next >= G.cycleDays) g.next = 0;
  if (!Number.isInteger(g.cycle) || g.cycle < 0) g.cycle = 0;
  if (typeof g.lastDay !== 'string') g.lastDay = '';
  return g;
}
export const giftCosmeticFor = (cycle) => G.specialCosmetics[cycle % G.specialCosmetics.length];
// Day index 0..27 of the cycle; resources scale with the progress at claim time.
export function giftReward(save, index, cycle = giftState(save).cycle, mult = 1) {
  const d = G.days[index];
  const base = { tipsX: d.tipsX, parts: d.parts, energy: d.energy, seals: d.seals };
  return { ...scaled(save, base, mult), ...(d.special ? { cosmetic: giftCosmeticFor(cycle) } : {}) };
}
export function giftView(save, now = Date.now()) {
  const g = giftState(save);
  const today = utcDayKey(now);
  return { unlocked: giftUnlocked(save), next: g.next, cycle: g.cycle, today, ready: giftUnlocked(save) && today > g.lastDay, lastDay: g.lastDay };
}
// Missing days never resets the cycle: the next unclaimed day is offered once per UTC day.
export function claimGift(save, adResult = null, now = Date.now()) {
  if (!giftUnlocked(save)) return { ok: false, reason: 'locked' };
  const v = giftView(save, now);
  if (!v.ready) return { ok: false, reason: 'claimed' };
  const doubled = adResult != null;
  if (doubled && !consumeAdReward(save, adResult)) return { ok: false, reason: 'ad' };
  const g = giftState(save);
  const index = g.next;
  const reward = giftReward(save, index, g.cycle, doubled ? 2 : 1); // the cosmetic itself is never doubled
  g.lastDay = v.today; // recorded before paying
  g.next = (index + 1) % G.cycleDays;
  if (g.next === 0) g.cycle++;
  track(save, 'giftClaim', 1, now);
  return { ok: true, day: index + 1, doubled, granted: grantBundle(save, reward, `daily_gift_${index + 1}`, now) };
}

// ================================================================= quests + activity
const Q = DATA.quests;
export const questsUnlocked = (save) => lvCleared(save, Q.unlockAfterLevel);
export const QUEST_TEMPLATES = { daily: Q.daily, weekly: Q.weekly };
// Feature gates: a quest is offered only if the player can actually do it now (no ads, no purchases, no future modes).
const NEEDS = {
  mainUpg: (s) => mainTotal(s) < MAIN_MAX * MAIN_IDS.length,
  specUpg: (s) => UPGRADES.some((u) => (s.upgrades?.[u.id] || 1) < MAX_UPGRADE_LEVEL),
  enhance: (s) => EQUIP.slots.some((slot) => (s.equipLevels?.[slot] || 0) < ENHANCE_MAX),
  craft: (s) => EQUIP.slots.some((slot) => { const c = craftInfo(s, slot); return c.next && c.unlocked; }),
  tipJar: (s) => jarUnlocked(s),
  // V1.5 Phase 05 unlocks (modes_p05.json): dungeon L5, Boss Kitchen + Recipe Challenges L10, Cauldron Tower L20
  dungeon: (s) => lvCleared(s, MODES05.dungeons.unlock.gold_kitchen),
  bossKitchen: (s) => lvCleared(s, MODES05.bossKitchen.unlockAfterLevel),
  tower: (s) => lvCleared(s, MODES05.tower.unlockAfterLevel) && (s.tower?.best || 0) < MODES05.tower.floors,
  challenges: (s) => lvCleared(s, MODES05.challenges.unlockAfterLevel),
};
export function questEligible(save, tpl) {
  if (!questsUnlocked(save) || highestCleared(save) < (tpl.minLevel || 0)) return false;
  return !tpl.needs || !!NEEDS[tpl.needs]?.(save);
}
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}
// Deterministic pick for a period (same list after an offline restart).
export function pickQuests(save, kind, key) {
  const pool = QUEST_TEMPLATES[kind].filter((t) => questEligible(save, t));
  const seed = `${p03State(save).seed}:${kind}:${key}`;
  const n = kind === 'daily' ? Q.activeDaily : Q.activeWeekly;
  const unit = tipUnit(save);
  return pool
    .map((t) => ({ t, r: hash(`${seed}:${t.id}`) }))
    .sort((a, b) => a.r - b.r)
    .slice(0, n)
    .map(({ t }) => ({ id: t.id, metric: t.metric, target: t.target ?? Math.max(1, Math.round(t.targetX * unit)) }));
}
const KINDS = { daily: { k: 'd', key: utcDayKey, acts: Q.activity.daily, tipsX: Q.rewardTipsX.daily }, weekly: { k: 'w', key: utcWeekKey, acts: Q.activity.weekly, tipsX: Q.rewardTipsX.weekly } };
function periodState(save, kind) {
  const p = p03State(save);
  p.q = p.q && typeof p.q === 'object' ? p.q : {};
  const s = p.q[kind];
  return s && typeof s === 'object' && Array.isArray(s.list) ? s : null;
}
export const questReward = (save, kind) => scaled(save, { tipsX: KINDS[kind].tipsX });
const isDone = (save, kind, per, q) => periodCount(save, KINDS[kind].k, per.key, q.metric) >= q.target;

// Closes an old period: completed-but-unclaimed quests and earned activity rewards are delivered once.
function settlePeriod(save, kind, per, now) {
  const sum = {};
  for (const q of per.list) {
    if (per.claimed.includes(q.id) || !isDone(save, kind, per, q)) continue;
    per.claimed.push(q.id);
    per.points += Q.pointsPerQuest;
    if (kind === 'daily') track(save, 'dailyQuests', 1, now);
    addTo(sum, grantBundle(save, questReward(save, kind), `quest_${per.key}_${q.id}`, now));
  }
  for (const a of KINDS[kind].acts) {
    if (per.points < a.at || per.acts.includes(a.at)) continue;
    per.acts.push(a.at);
    addTo(sum, grantBundle(save, scaled(save, a), `activity_${kind}_${per.key}_${a.at}`, now));
  }
  per.closed = true;
  return Object.keys(sum).length ? sum : null;
}
// Opens the current period (and settles the previous one). Periods never move backwards.
export function rollQuests(save, now = Date.now()) {
  const p = p03State(save);
  p.q = p.q && typeof p.q === 'object' ? p.q : {};
  p.carry = Array.isArray(p.carry) ? p.carry : [];
  if (!questsUnlocked(save)) return p.q;
  for (const kind of ['daily', 'weekly']) {
    const key = KINDS[kind].key(now);
    const per = periodState(save, kind);
    if (per && per.key >= key) continue;
    if (per && !per.closed) {
      const got = settlePeriod(save, kind, per, now);
      if (got) p.carry.push({ kind, key: per.key, granted: got });
      if (p.carry.length > 4) p.carry.splice(0, p.carry.length - 4);
    }
    p.q[kind] = { key, list: pickQuests(save, kind, key), claimed: [], acts: [], points: 0 };
  }
  return p.q;
}
export function questView(save, kind, now = Date.now()) {
  rollQuests(save, now);
  const per = periodState(save, kind);
  if (!per) return null;
  const list = per.list.map((q) => {
    const progress = periodCount(save, KINDS[kind].k, per.key, q.metric);
    return { ...q, kind, progress: Math.min(progress, q.target), done: progress >= q.target, claimed: per.claimed.includes(q.id), text: questText(q), reward: questReward(save, kind) };
  });
  const acts = KINDS[kind].acts.map((a) => ({ at: a.at, ready: per.points >= a.at && !per.acts.includes(a.at), claimed: per.acts.includes(a.at), reward: scaled(save, a) }));
  return { key: per.key, points: per.points, max: per.list.length * Q.pointsPerQuest, list, acts };
}
export function claimQuest(save, kind, id, now = Date.now()) {
  const v = questView(save, kind, now);
  const q = v?.list.find((x) => x.id === id);
  if (!q) return { ok: false, reason: 'unknown' };
  if (q.claimed) return { ok: false, reason: 'claimed' };
  if (!q.done) return { ok: false, reason: 'progress' };
  const per = periodState(save, kind);
  per.claimed.push(id); // recorded before paying
  per.points += Q.pointsPerQuest;
  if (kind === 'daily') track(save, 'dailyQuests', 1, now);
  return { ok: true, points: per.points, granted: grantBundle(save, questReward(save, kind), `quest_${per.key}_${id}`, now) };
}
export function claimActivity(save, kind, at, now = Date.now()) {
  const v = questView(save, kind, now);
  const a = v?.acts.find((x) => x.at === at);
  if (!a) return { ok: false, reason: 'unknown' };
  if (a.claimed) return { ok: false, reason: 'claimed' };
  if (!a.ready) return { ok: false, reason: 'points' };
  periodState(save, kind).acts.push(at);
  return { ok: true, granted: grantBundle(save, a.reward, `activity_${kind}_${v.key}_${at}`, now) };
}
// Rewards delivered at a period change, shown once by the menu.
export function takeCarryover(save) {
  const p = p03State(save);
  const out = Array.isArray(p.carry) ? p.carry : [];
  p.carry = [];
  return out;
}
export function questsReady(save, now = Date.now()) {
  if (!questsUnlocked(save)) return 0;
  let n = 0;
  for (const kind of ['daily', 'weekly']) {
    const v = questView(save, kind, now);
    if (v) n += v.list.filter((q) => q.done && !q.claimed).length + v.acts.filter((a) => a.ready).length;
  }
  return n;
}

const QT = {
  battles: ['{n} savaş tamamla', 'Complete {n} battles'],
  wins: ['{n} savaş kazan', 'Win {n} battles'],
  campaignWins: ['Hikâyede {n} zafer kazan', 'Win {n} story battles'],
  kills: ['{n} düşman pişir', 'Cook {n} enemies'],
  bossKills: ['{n} bölüm sonu düşmanı yen', 'Defeat {n} final enemies'],
  oilCaught: ['Kepçeyle {n} yağ topla', 'Collect {n} oil with the ladle'],
  oilShots: ['{n} yağ atışı yap', 'Fire {n} oil shots'],
  cards: ['{n} yetenek kartı seç', 'Pick {n} skill cards'],
  skillMax: ['Savaşta {n} yeteneği 3. seviyeye çıkar', 'Raise {n} skills to Level 3 in battle'],
  evolutions: ['{n} özel yetenek aç', 'Unlock {n} special skill'],
  sets: ['Savaşta {n} kırmızı yıldız topla', 'Collect {n} red star in battle'],
  waves: ['{n} dalga temizle', 'Clear {n} waves'],
  threeStars: ['{n} kez 3 yıldız al', 'Earn 3 stars {n} times'],
  flawless: ['{n} savaşı hasar almadan kazan', 'Win {n} battles without damage'],
  tipsEarned: ['Savaşlardan {n} bahşiş kazan', 'Earn {n} tips in battles'],
  mainUpg: ['{n} ana geliştirme yap', 'Buy {n} main upgrades'],
  specUpg: ['{n} uzmanlık geliştirmesi yap', 'Buy {n} specialization upgrades'],
  enhance: ['Ekipmanı {n} kez güçlendir', 'Enhance equipment {n} times'],
  craft: ['{n} ekipmanın nadirliğini yükselt', 'Upgrade the rarity of {n} items'],
  jarCollect: ['Bahşiş Kumbarası\'nı {n} kez topla', 'Collect the Tip Jar {n} times'],
  giftClaim: ['{n} günlük hediye al', 'Claim {n} daily gifts'],
  dailyQuests: ['{n} günlük görev tamamla', 'Complete {n} daily quests'],
  dungeonRuns: ['{n} zindan savaşı yap', 'Play {n} dungeon battles'],
  dungeonWins: ['{n} zindan kazan', 'Win {n} dungeons'],
  bossKitchenWins: ['Boss Mutfağı\'nı {n} kez kazan', 'Win Boss Kitchen {n} times'],
  towerWins: ['Kazan Kulesi\'nde {n} kat geç', 'Clear {n} Cauldron Tower floors'],
  challengeWins: ['{n} tarif mücadelesi kazan', 'Win {n} recipe challenges'],
  challengeRuns: ['{n} tarif mücadelesine katıl', 'Play {n} recipe challenges'],
};
export const questText = (q) => (QT[q.metric]?.[LM_EN ? 1 : 0] || q.metric).replace('{n}', q.target);

// ================================================================= battle events -> counters
// mode: 'campaign' | 'dungeon' | 'boss_kitchen' | 'tower'. A voluntarily abandoned defeat counts nothing.
export function trackRun(save, stage, run, { victory, stars = 0, abandoned = false, mode = 'campaign', tipsEarned = 0 }, now = Date.now()) {
  recordBook(save, run); // V1.5 Phase 04 Recipe Book: discovery only (no stat bonus), every finished battle
  if (abandoned && !victory) return;
  const st = run.stats || {};
  const t = (m, n) => track(save, m, n, now);
  t('battles', 1);
  if (victory) t('wins', 1);
  t('kills', st.kills || 0);
  const finals = {};
  for (const f of stage.finals || [stage.boss]) if (f) finals[f] = (finals[f] || 0) + 1;
  let bossKills = 0;
  for (const [type, n] of Object.entries(finals)) bossKills += victory ? n : Math.min(n, st.killsByType?.[type] || 0);
  t('bossKills', bossKills);
  t('oilCaught', (st.catches || []).reduce((a, b) => a + (Number(b) || 0), 0));
  t('oilShots', st.normalShots || st.shots || 0);
  // V1.8-A: skill metrics follow the V1.8 star-ability system (quest ids unchanged, so saved progress stays valid):
  //  cards = cards bought, skillMax = abilities raised to Level 3, evolutions = Specials unlocked,
  //  sets = red stars collected (the category set bonuses were removed)
  const sk = Object.entries(run.skills || {}).filter(([id]) => AB18_BY_ID[id]);
  t('cards', (run.purchases || []).length);
  t('skillMax', sk.filter(([, v]) => (v?.lv || 0) >= 3).length);
  t('evolutions', sk.filter(([, v]) => v?.sp).length);
  t('sets', st.redEarned || 0);
  t('waves', st.completedWaves || 0);
  t('crits', st.crits || 0);
  if (victory && (st.hpLost || 0) === 0) t('flawless', 1);
  t('tipsEarned', tipsEarned);
  if (mode === 'campaign') {
    if (victory) t('campaignWins', 1);
    if (victory && stars >= 3) t('threeStars', 1);
  } else if (mode === 'dungeon') {
    t('dungeonRuns', 1);
    if (victory) t('dungeonWins', 1);
  } else if (mode === 'challenge') {
    t('challengeRuns', 1); // V1.5 Phase 05 Recipe Challenges
    if (victory) t('challengeWins', 1);
  } else if (victory) t(mode === 'boss_kitchen' ? 'bossKitchenWins' : 'towerWins', 1);
}

// Recipe Book (save.p04.book): seen / picked / special counts of the V1.8 abilities. Pure record; never changes
// battle stats. V1.8-A: entries of the removed V1.5 abilities stay in the save untouched but are never shown.
export function recordBook(save, run) {
  if (!save.p04 || !run || run.bookRecorded) return;
  const book = (save.p04.book ||= { seen: {}, picked: {}, evolved: {} });
  for (const o of [run.offer, run.lastOffer]) for (const c of o?.cards || []) if (AB18_BY_ID[c.id]) book.seen[c.id] ||= 1;
  for (const [id, v] of Object.entries(run.skills || {})) {
    if (!AB18_BY_ID[id] || !(v?.lv > 0)) continue;
    book.seen[id] ||= 1;
    book.picked[id] = Math.max(book.picked[id] || 0, v.lv); // best level reached
    if (v.sp) book.evolved[id] = (book.evolved[id] || 0) + 1; // specials unlocked
  }
  run.bookRecorded = true;
}

// ================================================================= achievements
const A = DATA.achievements;
const CAT_ORDER = ['battle', 'episode', 'chef', 'equipment', 'skill', 'modes', 'loyalty'];
export const ACHIEVEMENTS = (() => {
  const out = [];
  for (const s of A.series) s.steps.forEach((target, i) => {
    out.push({
      id: `ach_${s.key}_${target}`, cat: s.cat, key: s.key, src: s.src, metric: s.metric, target, tier: i + 1,
      reward: { tips: Math.min(A.reward.tipsMax, Math.round(A.reward.tipsBase * A.reward.tipsGrowth ** i)), parts: A.reward.partsBase + A.reward.partsPerTier * i },
    });
  });
  return out.sort((a, b) => CAT_ORDER.indexOf(a.cat) - CAT_ORDER.indexOf(b.cat));
})();
const rarityAtLeast = (s, min) => EQUIP.slots.filter((slot) => RARITIES.indexOf(s.equipment?.[slot] || 'common') >= RARITIES.indexOf(min)).length;
const STATE = {
  episodes: (s) => completedEpisodes(s).length,
  stars: (s) => Object.entries(s.stageProgress?.levels || {}).reduce((a, [, st]) => a + (st?.stars || 0), 0),
  mainTotal: (s) => mainTotal(s),
  damage: (s) => mainLevel(s, 'damage'),
  health: (s) => mainLevel(s, 'health'),
  armor: (s) => mainLevel(s, 'armor'),
  specLevels: (s) => UPGRADES.reduce((a, u) => a + Math.max(0, (s.upgrades?.[u.id] || 1) - 1), 0),
  enhanceLevels: (s) => EQUIP.slots.reduce((a, slot) => a + Math.max(0, Math.min(ENHANCE_MAX, s.equipLevels?.[slot] || 0)), 0),
  slotsRare: (s) => rarityAtLeast(s, 'rare'),
  slotsEpic: (s) => rarityAtLeast(s, 'epic'),
  slotsLegendary: (s) => rarityAtLeast(s, 'legendary'),
  towerBest: (s) => Math.min(MODES05.tower.floors, s.tower?.best || 0),
  challengeStars: (s) => Object.keys(s.p05?.ch?.stars || {}).filter((id) => /^C_[a-z_]+:\d+:\d$/.test(id)).length,
};
export const achievementValue = (save, a) => (a.src === 'state' ? STATE[a.metric](save) : lifeCount(save, a.metric));
function achClaimed(save) {
  const p = p03State(save);
  if (!Array.isArray(p.ach)) p.ach = [];
  return p.ach;
}
export function achievementList(save) {
  const claimed = achClaimed(save);
  return ACHIEVEMENTS.map((a) => {
    const value = achievementValue(save, a);
    return { ...a, value: Math.min(value, a.target), done: value >= a.target, claimed: claimed.includes(a.id) };
  });
}
export function claimAchievement(save, id, now = Date.now()) {
  const a = achievementList(save).find((x) => x.id === id);
  if (!a) return { ok: false, reason: 'unknown' };
  if (a.claimed) return { ok: false, reason: 'claimed' };
  if (!a.done) return { ok: false, reason: 'progress' };
  achClaimed(save).push(id); // recorded before paying
  return { ok: true, granted: grantBundle(save, a.reward, id, now) };
}
export const achievementsReady = (save) => achievementList(save).filter((a) => a.done && !a.claimed).length;
const AT = {
  battles: ['{n} savaş tamamla', 'Complete {n} battles'],
  wins: ['{n} savaş kazan', 'Win {n} battles'],
  kills: ['{n} düşman pişir', 'Cook {n} enemies'],
  episodes: ['{n}. bölümü tamamla', 'Complete episode {n}'],
  stars: ['Toplam {n} yıldız topla', 'Collect {n} stars in total'],
  mainTotal: ['Toplam {n} ana geliştirme seviyesi', 'Reach {n} total main upgrade levels'],
  damage: ['Hasar seviyesi {n}', 'Damage level {n}'],
  health: ['Can seviyesi {n}', 'Health level {n}'],
  armor: ['Zırh seviyesi {n}', 'Armor level {n}'],
  specLevels: ['{n} uzmanlık seviyesi', '{n} specialization levels'],
  enhanceLevels: ['Toplam {n} ekipman güçlendirme seviyesi', 'Reach {n} total enhancement levels'],
  slotsRare: ['{n} ekipman en az Nadir', '{n} items at least Rare'],
  slotsEpic: ['{n} ekipman Epik', '{n} item Epic'],
  slotsLegendary: ['{n} ekipman Efsanevi', '{n} items Legendary'],
  cards: ['{n} yetenek kartı seç', 'Pick {n} skill cards'],
  skillMax: ['{n} kez bir yeteneği 3. seviyeye çıkar', 'Raise a skill to Level 3 {n} times'],
  evolutions: ['{n} kez özel yetenek aç', 'Unlock special skills {n} times'],
  crits: ['{n} kritik vuruş yap', 'Land {n} critical hits'],
  dungeonWins: ['{n} zindan kazan', 'Win {n} dungeons'],
  bossKitchenWins: ['Boss Mutfağı\'nı {n} kez kazan', 'Win Boss Kitchen {n} times'],
  towerBest: ['Kazan Kulesi {n}. kata ulaş', 'Reach Cauldron Tower floor {n}'],
  towerWins: ['Kazan Kulesi\'nde {n} kat geç', 'Clear {n} tower floors'],
  challengeStars: ['Tarif Mücadelelerinde {n} yıldız topla', 'Collect {n} Recipe Challenge stars'],
  jarCollect: ['Bahşiş Kumbarası\'nı {n} kez topla', 'Collect the Tip Jar {n} times'],
  giftClaim: ['{n} günlük hediye al', 'Claim {n} daily gifts'],
};
export const achievementText = (a) => (AT[a.metric]?.[LM_EN ? 1 : 0] || a.metric).replace('{n}', a.target);
export const ACH_CATEGORY = {
  battle: ['Savaş', 'Battle'], episode: ['Bölüm', 'Episode'], chef: ['Şef', 'Chef'], equipment: ['Ekipman', 'Equipment'],
  skill: ['Yetenek', 'Skills'], modes: ['Modlar', 'Modes'], loyalty: ['Sadakat', 'Loyalty'],
};
export const ACH_CATEGORIES = CAT_ORDER;

// ================================================================= menu badge counts (only real claimable rewards)
export function dailyBadges(save, now = Date.now()) {
  const jar = jarUnlocked(save) ? jarView(save, now) : null;
  return {
    jar: !!jar && (jar.full || jar.accMs >= H) && jar.claimable,
    gift: giftView(save, now).ready,
    quests: questsReady(save, now),
    achievements: achievementsReady(save),
  };
}
