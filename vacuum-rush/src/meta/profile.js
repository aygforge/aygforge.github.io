// Permanent progress. Every coin movement happens here, once, on plain data.
import { ECO, STATS } from '../content/economy.js';
import { VACUUMS, SKINS } from '../content/vacuums.js';
import { TOTAL_LEVELS } from '../content/levels.js';
import { OBJECTS } from '../content/objects.js';
import { ST } from '../game/sim.js';

export const newProfile = (locale = 'en') => ({
  coins: ECO.startCoins, stats: { power: 0, range: 0, speed: 0 }, best: Array(TOTAL_LEVELS).fill(0), clear: Array(TOTAL_LEVELS).fill(0), perfect: Array(TOTAL_LEVELS).fill(0),
  model: 0, autoModel: true, skin: -1, found: {}, gold: {}, daily: { days: {}, high: '' }, endless: { depth: 1, best: 0, perfect: 0, tried: 0 }, receipts: [], lastResult: null, totals: { pieces: 0, runs: 0, secs: 0, earned: 0, spent: 0 }, seenWorld: 1, champion: false, tutorial: false,
  settings: { locale, chosen: false, quality: 'high', reduced: false, shake: false, control: 'stick', haptics: false, hints: true },
});
export const starTotal = (p) => p.best.reduce((a, b) => a + b, 0);
/** Highest playable campaign level: the first one after an unbroken run of two-star clears. */
export function highestLevel(p) { let i = 0; while (i < TOTAL_LEVELS - 1 && p.best[i] >= 2) i++; return i + 1; }
export const isUnlocked = (p, id) => id >= 1 && id <= TOTAL_LEVELS && (id === 1 || p.best[id - 1] > 0 || id <= highestLevel(p));
export const maxWorld = (p) => Math.ceil(highestLevel(p) / 10);
export const worldOpen = (p, w) => w === 1 || p.best[(w - 1) * 10 - 1] >= 2;
export const modelOpen = (p, i) => VACUUMS[i].unlock === 0 || p.best[VACUUMS[i].unlock - 1] >= 2;
export const skinOpen = (p, i) => i < 0 || starTotal(p) >= SKINS[i].stars;
export const dailyOpen = (p) => p.best[9] >= 2;
export const endlessOpen = (p) => p.best[TOTAL_LEVELS - 1] >= 2;
export const worldStars = (p, w) => p.best.slice((w - 1) * 10, w * 10).reduce((a, b) => a + b, 0);
export const collected = (p) => Object.keys(p.found).length;
export const goldCollected = (p) => Object.keys(p.gold).length;
export const statCost = (stat, l) => (l >= ECO.maxStat ? 0 : ECO.cost[stat](l));
export function bulkCost(p, stat, n) { let c = 0, l = p.stats[stat]; if (l + n > ECO.maxStat) return 0; for (let i = 0; i < n; i++) c += statCost(stat, l + i); return c; }
/** Atomic purchase. Returns the price paid, or 0 when refused. */
export function buyStat(p, stat, n = 1) { if (!STATS.includes(stat) || !Number.isInteger(n) || n < 1) return 0; const c = bulkCost(p, stat, n); if (!c || p.coins < c) return 0; p.coins -= c; p.stats[stat] += n; p.totals.spent += c; return c; }

export const utcDay = (ms) => new Date(ms).toISOString().slice(0, 10);
/** Daily state. A clock moved backwards never reopens an older reward. */
export function dailyState(p, day) { const behind = p.daily.high > day; return { day, claimed: !!p.daily.days[day], claimable: !p.daily.days[day] && !behind, behind }; }

let counter = 0;
export function newAttempt(p, mode, ref, now) {
  return { id: `${now.toString(36)}-${(++counter).toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`, mode, ref, claimable: mode === 'daily' ? dailyState(p, ref).claimable : false, stats: { ...p.stats }, model: p.model, skin: p.skin, secs: 0 };
}
/** Reward preview for the current capture state; settle() uses exactly the same numbers. */
export function rewards(p, at, sim) {
  const stars = sim.stars, w = sim.level.world, r = { stars, base: 0, golden: 0, advance: 0, perfect: 0, daily: 0, factor: 1 };
  if (at.mode === 'level') {
    const i = at.ref - 1, l = sim.level.local; r.replay = p.best[i] > 0; r.factor = r.replay ? ECO.replay : 1; r.base = Math.round(sim.coins * r.factor);
    if (stars >= 2 && !p.clear[i]) { r.advance = ECO.advanceBonus(w, l); if (l === 5) r.golden = Math.round(sim.coins * ECO.goldenBonus); if (l === 10) r.golden = Math.round(sim.coins * ECO.megaBonus); }
    if (stars >= 3 && !p.perfect[i]) r.perfect = ECO.perfectBonus(w);
  } else if (at.mode === 'daily') {
    const full = stars >= 2 && at.claimable && !p.daily.days[at.ref]; r.factor = full ? ECO.dailyFactor : ECO.replay; r.replay = !full; r.base = Math.round(sim.coins * r.factor); if (full) r.daily = ECO.dailyBonus(w);
  } else { r.replay = at.ref < p.endless.depth || p.endless.tried >= at.ref; r.factor = r.replay ? ECO.replay : ECO.endlessFactor; r.base = Math.round(sim.coins * r.factor); }
  if (sim.captured && r.base < 1) r.base = 1;
  r.total = r.base + r.golden + r.advance + r.perfect + r.daily; return r;
}
/** Commit a finished attempt exactly once. Repeating the same attempt id returns the stored result unchanged. */
export function settle(p, at, sim) {
  if (p.receipts.includes(at.id)) return p.lastResult && p.lastResult.id === at.id ? p.lastResult : null;
  if (sim.stars < 1) return null;
  const r = rewards(p, at, sim), before = { stars: starTotal(p), world: maxWorld(p), endless: endlessOpen(p), daily: dailyOpen(p) }, fresh = [], freshGold = [];
  for (const e of sim.ents) if (e.st >= ST.INTAKE) { const k = e.def.idx; if (!p.found[k]) fresh.push(k); p.found[k] = (p.found[k] || 0) + 1; if (e.gold && e.def.rank === 19) { if (!p.gold[k]) freshGold.push(k); p.gold[k] = (p.gold[k] || 0) + 1; } }
  const prev = at.mode === 'level' ? p.best[at.ref - 1] : 0;
  if (at.mode === 'level') { const i = at.ref - 1; p.best[i] = Math.max(p.best[i], r.stars); if (r.stars >= 2) p.clear[i] = 1; if (r.stars >= 3) p.perfect[i] = 1; }
  else if (at.mode === 'daily') { if (r.daily) p.daily.days[at.ref] = 1; if (at.ref > p.daily.high) p.daily.high = at.ref; }
  else { p.endless.tried = Math.max(p.endless.tried, at.ref); if (r.stars >= 2) { p.endless.best = Math.max(p.endless.best, at.ref); p.endless.depth = Math.max(p.endless.depth, at.ref + 1); } if (r.stars >= 3) p.endless.perfect = Math.max(p.endless.perfect, at.ref); }
  p.coins += r.total; p.totals.earned += r.total; p.totals.pieces += sim.captured; p.totals.runs++; p.totals.secs += Math.round(at.secs);
  const models = VACUUMS.filter((v) => v.unlock && at.mode === 'level' && at.ref === v.unlock && prev < 2 && p.best[v.unlock - 1] >= 2).map((v) => v.i), after = starTotal(p), skins = SKINS.filter((s) => before.stars < s.stars && after >= s.stars).map((s) => s.i);
  if (models.length && p.autoModel) p.model = models[0];
  const res = { id: at.id, mode: at.mode, ref: at.ref, world: sim.level.world, local: sim.level.local, captured: sim.captured, pieces: sim.total, ...r, prev, fresh, freshGold, models, skins, newWorld: maxWorld(p) > before.world ? maxWorld(p) : 0, dailyOpened: !before.daily && dailyOpen(p), champion: !before.endless && endlessOpen(p), secs: Math.round(at.secs), wallet: p.coins };
  p.receipts.push(at.id); if (p.receipts.length > 120) p.receipts.shift(); p.lastResult = res; return res;
}

/** Strict structural check used on every load. Throws on anything suspicious. */
export function validateProfile(p) {
  const bad = (m) => { throw new Error('profile: ' + m); }, int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  if (!p || typeof p !== 'object') bad('missing'); if (!int(p.coins, 0, Number.MAX_SAFE_INTEGER)) bad('coins'); for (const s of STATS) if (!int(p.stats?.[s], 0, ECO.maxStat)) bad('stat ' + s);
  for (const k of ['best', 'clear', 'perfect']) if (!Array.isArray(p[k]) || p[k].length !== TOTAL_LEVELS || p[k].some((v) => !int(v, 0, k === 'best' ? 3 : 1))) bad(k);
  for (const k of ['found', 'gold']) for (const [i, n] of Object.entries(p[k] || bad(k))) if (!int(+i, 0, OBJECTS.length - 1) || !int(n, 1, 1e12)) bad(k);
  if (!int(p.model, 0, VACUUMS.length - 1) || !int(p.skin, -1, SKINS.length - 1)) bad('machine'); if (!p.daily || typeof p.daily.days !== 'object' || !int(p.endless?.depth, 1, Number.MAX_SAFE_INTEGER)) bad('modes'); if (!Array.isArray(p.receipts) || !p.settings) bad('ledger');
  if (!modelOpen(p, p.model)) p.model = 0; if (!skinOpen(p, p.skin)) p.skin = -1;
  const d = newProfile(p.settings.locale); for (const k in d) if (p[k] === undefined) p[k] = d[k]; p.settings = { ...d.settings, ...p.settings }; delete p.settings.follow; if (!['stick', 'drag', 'follow'].includes(p.settings.control)) p.settings.control = 'stick'; p.totals = { ...d.totals, ...p.totals }; p.endless = { ...d.endless, ...p.endless }; return p;
}
/** Optional rewarded placement for a later native build. The web game ships with it unavailable and never shows it. */
export const rewardAdapter = Object.freeze({ available: false, request: () => Promise.resolve({ granted: false, reason: 'unavailable' }) });
