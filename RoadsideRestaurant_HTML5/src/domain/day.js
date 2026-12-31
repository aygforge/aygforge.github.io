// Gün sınırı: tek atomik geçiş. Hava/olay/teklif günlük tohumdan türer; yeniden yükleme sonucu değiştirmez.
import { WEATHERS, WEATHER_WEIGHTS, EVENTS, FESTIVALS, QUESTS, REGULARS, RECIPES, UPGRADES } from '../content/data.js';
import { hash01, hash32, seasonOf, dayOfSeason, addTo, CLOSE_TICK, yearOf } from '../core/util.js';
import { emptyLedger, px, py, canMake } from './state.js';
import { acquire, gainFurn } from './economy.js';
import { ITEMS } from '../content/data.js';
import { growNight } from './nature.js';
import { applyUpgrade, finishCraft } from './placement.js';
import { newProg, questEligible, ambience, checkBadges, fact } from './progress.js';
import { staffIdle, staffHome } from './staff.js';
import { guestsInside } from './service.js';

export function weatherFor(S, day) {
  if (day === 1) return 'sunny';
  const w = WEATHER_WEIGHTS[seasonOf(day)]; let r = hash01(S.seed, 'weather', day) * 100;
  for (let i = 0; i < 5; i++) { r -= w[i]; if (r < 0) return WEATHERS[i]; }
  return 'sunny';
}
export function festivalFor(day, rank) {
  if (rank < 1) return null;
  const s = seasonOf(day), d = dayOfSeason(day);
  return Object.values(FESTIVALS).find((f) => f.season === s && f.day === d) || null;
}
export function eventEligible(S, e) {
  if (S.rank < e.rank) return false;
  if (e.needAmbience && ambience(S) < e.needAmbience - 6) return false;
  if (e.needRole && !Object.values(RECIPES).some((r) => r.role === e.needRole && canMake(S, r.id))) return false;
  if (e.needTag && !Object.values(RECIPES).some((r) => r.tags.includes(e.needTag) && canMake(S, r.id))) return false;
  return true;
}
export function eventFor(S, day) {
  if (S.rank < 1 || festivalFor(day, S.rank)) return null;
  if (hash01(S.seed, 'event', day) >= 0.35) return null;
  const recent = S.eventLog.filter((e) => day - e.day <= 3).map((e) => e.id);
  const list = Object.values(EVENTS).filter((e) => eventEligible(S, e) && !recent.includes(e.id));
  return list.length ? list[hash32(S.seed, 'evpick', day) % list.length] : null;
}
export function offersFor(S) {
  if (S.rank < 1) return [];
  return Object.keys(QUESTS).filter((id) => questEligible(S, id)).sort((a, b) => hash32(S.seed, S.day, a) - hash32(S.seed, S.day, b)).slice(0, 3);
}
export function planVisits(S) {
  const l = Object.values(REGULARS).filter((r) => S.rank >= r.rank).sort((a, b) => S.regulars[a.id].last - S.regulars[b.id].last || (S.regulars[b.id].seen < 3 ? 1 : 0) - (S.regulars[a.id].seen < 3 ? 1 : 0) || a.rank - b.rank).map((r) => r.id);
  const n = S.day === 1 ? 1 : Math.min(2, 1 + (hash01(S.seed, 'visit', S.day) < 0.7 ? 1 : 0));
  S.visitPlan = { list: l.slice(0, n), used: 0 };
}
// Yol çizelgesi: kesin sayı vermeyen ipuçları
export function roadChart(S) {
  const prof = { sunny: ['gardener', 'traveler', 'musician'], cloudy: ['merchant', 'artisan', 'courier'], rain: ['lumberer', 'courier', 'scholar'], fog: ['scholar', 'traveler', 'villager'], snow: ['lumberer', 'merchant', 'farmer'] }[S.weather].slice();
  const e = S.event ? EVENTS[S.event.id] : null; if (e && e.profiles) for (const p of e.profiles) { const i = prof.indexOf(p); if (i >= 0) prof.splice(i, 1); prof.unshift(p); }
  if (S.rank >= 3 && hash01(S.seed, 'coastday', S.day) < 0.5) prof.unshift(hash01(S.seed, 'cd', S.day) < 0.5 ? 'fisher' : 'sailor');
  const s = seasonOf(S.day), tags = [];
  if (e && e.tagBoost) tags.push(e.tagBoost);
  if (S.weather === 'rain' || S.weather === 'snow' || s === 'winter') tags.push('warm'); else if (s === 'summer' || S.weather === 'sunny') tags.push('fresh');
  tags.push(['soup', 'vegetable', 'hearty', 'light'][hash32(S.seed, 'tag', S.day) % 4]);
  return { profiles: [...new Set(prof)].slice(0, 3), tags: [...new Set(tags)].slice(0, 2), tomorrow: weatherFor(S, S.day + 1), tomorrowFest: festivalFor(S.day + 1, S.rank) };
}
export function sleepCheck(S) {
  if (S.open) return 'err.closeFirst';
  if (guestsInside(S).length) return 'err.guestsInside';
  if (S.furn.some((f) => f.job && !f.job.done)) return 'err.stillCooking';
  if (S.player.tray.length || S.player.batch) return 'err.handsBusy';
  if (S.player.act || S.fishing.cast) return 'err.busy';
  if (!staffIdle(S)) return 'err.staffBusy';
  return null;
}
export function buildReport(S) {
  const top = Object.entries(S.today.served).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 3);
  return { day: S.day, start: S.dayStartGold, end: S.gold, ...S.ledger, customers: S.today.customers, portions: S.today.portions, top, sat: S.today.satN ? Math.round(S.today.satSum / S.today.satN) : 0, unlocked: [...S.today.unlocked], stock: Object.entries(S.pantry).concat(Object.entries(S.player.bag)).reduce((s, [id, q]) => s + (S.cost[id] || 0) * q, 0) };
}
export function rollover(G) {
  const S = G.S, rep = buildReport(S);
  S.reports.push(rep); if (S.reports.length > 14) S.reports.shift(); S.stats.reports++;
  S.customers = S.customers.filter((c) => c.state !== 'EXITING'); // yoldakiler evine vardı
  if (S.craft) finishCraft(G);
  // --- yeni gün ---
  S.day++; S.clock = 0; S.openedToday = false; S.spawnsToday = 0; S.spawnIn = -1; S.dayStartGold = S.gold; S.ledger = emptyLedger();
  S.today = { customers: 0, portions: 0, served: {}, satSum: 0, satN: 0, unlocked: [] };
  S.weather = weatherFor(S, S.day); S.shop = {}; S.fishing = { counts: {}, first: 0, cast: null };
  growNight(S, S.weather === 'rain');
  for (const b of S.builds.filter((x) => x.due <= S.day)) { S.today.unlocked.push(b.id); applyUpgrade(G, b.id); }
  S.builds = S.builds.filter((x) => x.due > S.day);
  for (const o of S.orders) if (o.status === 'pending' && o.due <= S.day) {
    o.status = 'delivered'; S.crateOrders.push(o.id);
    for (const [id, q] of Object.entries(o.items)) acquire(G, 'crate', id, q, ITEMS[id].buyPrice * q * 1000);
    for (const [id, q] of Object.entries(o.furn)) addTo(S.crateFurn, id, q);
    G.emit('delivered', { id: o.id });
  }
  for (const w of Object.values(S.staff)) if (w) { w.on = false; w.task = null; w.dest = null; w.path = null; w.act = null; const h = staffHome(S, w.id); w.x = px(h[0]); w.y = py(h[1]); w.dir = 'd'; }
  // festival / olay / görevler
  const f = festivalFor(S.day, S.rank);
  S.festival = f ? { id: f.id, occ: `y${yearOf(S.day)}_${f.id}`, prog: newProg(f.goal), done: false } : null;
  const e = eventFor(S, S.day);
  S.event = e ? { id: e.id, occ: `d${S.day}_${e.id}`, prog: newProg(e.goal), done: false } : null;
  if (e) { S.eventLog.push({ id: e.id, day: S.day }); if (S.eventLog.length > 6) S.eventLog.shift(); if (e.gift) for (const [id, q] of Object.entries(e.gift)) acquire(G, 'crate', id, q, 0); }
  for (const q of S.quests) if (!q.done) q.left--;
  for (const q of S.quests.filter((x) => !x.done && x.left <= 0)) G.emit('questExpired', { id: q.id });
  S.quests = S.quests.filter((q) => q.done || q.left > 0);
  S.offers = offersFor(S); planVisits(S);
  Object.assign(S.player, { map: 'inn', x: px(27), y: py(8), dir: 'd', path: null, input: [0, 0], act: null, moving: false });
  S.undo = null;
  checkBadges(G);
  G.emit('newDay', { day: S.day, report: rep, festival: f ? f.id : null, event: e ? e.id : null, season: dayOfSeason(S.day) === 1 ? seasonOf(S.day) : null });
  return rep;
}
export const commands = {
  sleep(G) {
    const S = G.S; if (!G.near('bed')) return G.err('err.far');
    const e = sleepCheck(S); if (e) return G.err(e);
    return G.ok({ report: rollover(G) });
  },
};
export { gainFurn, UPGRADES, CLOSE_TICK, fact };
