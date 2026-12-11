// V1.5 Phase 03 — shared event counters. One place every system reports to (battles, upgrades, jar, gifts …);
// quests read the period counters, achievements read the lifetime counters.
//  - periods: UTC day key 'YYYY-MM-DD', UTC week key = date of the Monday 00:00 UTC that starts the week
//  - counters only grow (a rollback of an unsaved purchase may take back exactly what it added, never below 0)
//  - lifetime counters start at 0; only values an old save can prove (stats.runs / stats.wins) are carried over
// Kept free of game-system imports so MainUpgrades / Equipment / Progression can all report here without cycles.
export const utcDayKey = (now) => new Date(now).toISOString().slice(0, 10);
export function utcWeekKey(now) {
  const d = new Date(now);
  const back = (d.getUTCDay() + 6) % 7; // Monday = 0
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - back)).toISOString().slice(0, 10);
}
const KEEP_PERIODS = 3;

const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const num = (v) => (Number.isFinite(v) && v > 0 ? v : 0);

export function p03State(save) {
  const p = (save.p03 = obj(save.p03));
  p.life = obj(p.life);
  p.cnt = obj(p.cnt);
  p.cnt.d = obj(p.cnt.d);
  p.cnt.w = obj(p.cnt.w);
  if (!Number.isInteger(p.seed)) p.seed = 1;
  return p;
}

function bump(map, metric, n) {
  map[metric] = Math.max(0, num(map[metric]) + n);
}
function prune(periods) {
  const keys = Object.keys(periods).sort();
  for (const k of keys.slice(0, Math.max(0, keys.length - KEEP_PERIODS))) delete periods[k];
}

// Adds n (may be negative only to undo an unsaved change) to the lifetime and current day/week counters.
export function track(save, metric, n = 1, now = Date.now()) {
  if (!n || !Number.isFinite(n)) return;
  const p = p03State(save);
  bump(p.life, metric, n);
  for (const [k, key] of [['d', utcDayKey(now)], ['w', utcWeekKey(now)]]) {
    bump((p.cnt[k][key] = obj(p.cnt[k][key])), metric, n);
    prune(p.cnt[k]);
  }
}
export const lifeCount = (save, metric) => num(save.p03?.life?.[metric]);
export const periodCount = (save, kind, key, metric) => num(save.p03?.cnt?.[kind]?.[key]?.[metric]);
