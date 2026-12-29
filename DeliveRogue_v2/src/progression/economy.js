// Pure, atomic operations on the save object. Every function either applies fully or returns {ok:false, err}.
import { ITEM_BASE, ITEM_BASES, RARITY_SCALE, AFFIXES, ACADEMY, ACADEMY_NODE, ACHIEVEMENTS, MILESTONES, TROPHIES, DAILY_POOL, WEEKLY_POOL, LOGIN, RUSH_TROPHY_SCORE, SLOTS } from '../content/meta.js';
import { COURIERS, WEAPONS, courier } from '../content/couriers.js';
import { contract as contractDef } from '../content/contracts.js';
import { emptyStats, addStats, CAPS } from '../combat/stats.js';
import { Rng, hash } from '../core/rng.js';
import { clamp } from '../core/math.js';
const fail = err => ({ ok: false, err }), ok = (o = {}) => ({ ok: true, ...o });
// ---------- items ----------
export const itemById = (s, uid) => s.items.find(i => i.uid === uid);
export const itemStats = it => { const b = ITEM_BASE[it.base], o = { [b.stat]: (b.v + b.up * (it.lvl - 1)) * RARITY_SCALE[it.rar] }; for (const [k, v] of it.aff) o[k] = (o[k] || 0) + v; return o; };
export const upgradeCost = l => ({ tips: Math.round(20 + 8 * l + 1.5 * l * l), parts: Math.ceil(l / 2) });
export const isEquipped = (s, uid) => Object.values(s.equip).includes(uid);
export function grantItem(s, base, rar, seed) { const rng = new Rng(hash(seed, 'aff')), aff = [], n = rar >= 4 ? 2 : rar >= 2 ? 1 : 0, pool = rng.shuffle(AFFIXES.slice()); for (let i = 0; i < n; i++) aff.push([pool[i][0], +(pool[i][1] * (.8 + rng.next() * .4) * RARITY_SCALE[rar]).toFixed(4)]); const it = { uid: s.uidN++, base, rar, lvl: 1, aff, lock: false, fav: false }; s.items.push(it); if (!s.seen.gear.includes(base)) s.seen.gear.push(base); return it; }
export function equip(s, uid) { const it = itemById(s, uid); if (!it) return fail('missing'); s.equip[ITEM_BASE[it.base].slot] = uid; return ok(); }
export function upgrade(s, uid) { const it = itemById(s, uid); if (!it) return fail('missing'); if (it.lvl >= 30) return fail('max'); const c = upgradeCost(it.lvl); if (s.tips < c.tips) return fail('tips'); if (s.parts < c.parts) return fail('parts'); s.tips -= c.tips; s.parts -= c.parts; it.lvl++; bumpTask(s, 'upgrades', 1); return ok(); }
const spentParts = l => { let p = 0; for (let i = 1; i < l; i++) p += upgradeCost(i).parts; return p; };
export const salvageValue = (s, it) => Math.floor(([2, 4, 8, 16, 32, 60][it.rar] + spentParts(it.lvl) * .5) * (1 + acad(s).salvage));
export function salvage(s, uid) { const it = itemById(s, uid); if (!it) return fail('missing'); if (it.lock || it.fav) return fail('locked'); if (isEquipped(s, uid)) return fail('equipped'); const v = salvageValue(s, it); s.items.splice(s.items.indexOf(it), 1); s.parts += v; return ok({ parts: v }); }
export const mergeFee = (s, rar) => Math.round(40 * (rar + 1) * (rar + 1) * (1 - acad(s).mergefee));
export const mergeable = (s, it) => s.items.filter(o => o.base === it.base && o.rar === it.rar && !o.lock && !o.fav && !isEquipped(s, o.uid));
export function merge(s, uids) {
  const l = [...new Set(uids)].map(u => itemById(s, u)); if (l.length !== 3 || l.some(x => !x)) return fail('three'); const [a] = l; if (l.some(x => x.base !== a.base || x.rar !== a.rar)) return fail('match'); if (a.rar >= 5) return fail('mythic'); if (l.some(x => x.lock || x.fav)) return fail('locked'); if (l.some(x => isEquipped(s, x.uid))) return fail('equipped');
  const fee = mergeFee(s, a.rar); if (s.tips < fee) return fail('tips'); s.tips -= fee; const lvl = Math.max(...l.map(x => x.lvl)); s.items = s.items.filter(x => !l.includes(x)); const it = grantItem(s, a.base, a.rar + 1, s.playerId + s.uidN); it.lvl = lvl; return ok({ item: it });
}
export function toggle(s, uid, k) { const it = itemById(s, uid); if (!it || (k !== 'lock' && k !== 'fav')) return fail('missing'); it[k] = !it[k]; return ok(); }
// ---------- academy ----------
export function acad(s) { const o = { ...emptyStats(), salvage: 0, mergefee: 0, firstwin: 0, preview: 0 }; for (const id of s.academy) { const n = ACADEMY_NODE[id]; if (n) o[n.stat] += n.v; } return o; }
export function nodeState(s, id) { const n = ACADEMY_NODE[id]; if (s.academy.includes(id)) return 'owned'; if (n.tier > 1 && s.academy.filter(x => ACADEMY_NODE[x].branch === n.branch && ACADEMY_NODE[x].tier === n.tier - 1).length < 3) return 'locked'; return s.points >= n.cost ? 'open' : 'poor'; }
export function buyNode(s, id) { if (!ACADEMY_NODE[id]) return fail('missing'); const st = nodeState(s, id); if (st !== 'open') return fail(st); s.points -= ACADEMY_NODE[id].cost; s.academy.push(id); return ok(); }
export function resetAcademy(s) { const r = s.academy.reduce((a, id) => a + ACADEMY_NODE[id].cost, 0); s.points += r; s.academy = []; return ok({ points: r }); }
// ---------- couriers ----------
export const levelCost = l => Math.round(50 + 12 * Math.pow(l, 1.35)), levelXp = l => 30 + 9 * l;
export const courierUnlocked = (s, id) => s.maxEp >= courier(id).unlock;
export function levelCourier(s, id) { const c = s.couriers[id]; if (!courierUnlocked(s, id)) return fail('locked'); if (c.lvl >= 50) return fail('max'); if (c.xp < levelXp(c.lvl)) return fail('xp'); const t = levelCost(c.lvl); if (s.tips < t) return fail('tips'); s.tips -= t; c.xp -= levelXp(c.lvl); c.lvl++; if (c.lvl >= 10 && !c.skins.includes(1)) c.skins.push(1); if (c.lvl >= 25 && !c.skins.includes(2)) c.skins.push(2); return ok(); }
export function levelStats(id, l) { const k = (l - 1) / 49, o = { dmg: .20 * k, hp: .25 * k, crit: .05 * k, potency: .10 * k }, pk = Object.keys(courier(id).passive)[0]; o[pk] = (o[pk] || 0) + Math.floor(l / 10) * .006; return o; }
// permanent stats with per-source caps; run skills are added later through the same additive categories
export function permStats(s, cid = s.courier) {
  const o = emptyStats(), eq = emptyStats(); for (const sl of SLOTS) { const it = itemById(s, s.equip[sl]); if (it) addStats(eq, itemStats(it)); } eq.dmg = Math.min(.45, eq.dmg); eq.hp = Math.min(.40, eq.hp); addStats(o, eq); addStats(o, levelStats(cid, s.couriers[cid].lvl));
  const a = acad(s); a.dmg = Math.min(.20, a.dmg); a.hp = Math.min(.20, a.hp); addStats(o, a); return o;
}
export const equippedWeapon = s => ITEM_BASE[itemById(s, s.equip.weapon).base].id.slice(2), equippedBag = s => ITEM_BASE[itemById(s, s.equip.bag).base].id.slice(2);
// ---------- rewards ----------
export function give(s, r, seed = s.uidN) { const got = {}; if (r.tips) { s.tips += r.tips; got.tips = r.tips; } if (r.parts) { s.parts += r.parts; got.parts = r.parts; } if (r.points) { s.points += r.points; got.points = r.points; } if (r.item !== undefined) { const it = Array.isArray(r.item) ? grantItem(s, r.item[0], r.item[1], seed) : grantItem(s, randomBase(s, new Rng(hash(seed, 'giftbase'))), r.item, seed); got.item = it; } for (const k of [r.skin, ...(r.skins || [])].filter(Boolean)) { const [c, n] = k.split('_'); if (!s.couriers[c].skins.includes(+n)) s.couriers[c].skins.push(+n); got.skin = k; } return got; }
const weaponOpen = (s, b) => b.slot !== 'weapon' || s.maxEp >= WEAPONS.find(w => 'w_' + w.id === b.id).unlock;
const randomBase = (s, rng) => { const slot = rng.pick(SLOTS); return rng.pick(ITEM_BASES.filter(b => b.slot === slot && weaponOpen(s, b))).id; };
export const dropOdds = win => win ? [.52, .30, .13, .04, .01, 0] : [.65, .27, .08, 0, 0, 0];
export function starsFor(r) { if (!r.win) return 0; if (r.revived) return 1; if (r.hpPct >= .65 && (r.contractOk || r.noHitWaves >= r.waves * .5)) return 3; return r.hpPct >= .35 ? 2 : 1; }
export function payout(s, run, r) { // single rounding, bonuses additive and capped, contract applied once
  const a = acad(s), clear = r.win && run.mode === 'campaign' ? 80 + 8 * run.ep : r.win ? 120 : 0, base = r.tips + clear, econ = clamp(r.tipRate || 0, 0, CAPS.tips), c = r.contractOk ? contractDef(run.contract).tips + a.contract + (r.x09 || 0) : 0, total = Math.round(base * (1 + econ) * (1 + c));
  return { base: Math.round(r.tips), clear, econ, contract: c, total };
}
export function commitRun(s, run, r, now = 0) {
  if (s.ledger.includes(run.runId)) return { ok: false, err: 'duplicate' }; s.ledger.push(run.runId); if (s.ledger.length > 200) s.ledger.splice(0, s.ledger.length - 200);
  const p = payout(s, run, r), out = { ok: true, pay: p, items: [], points: 0, firstWin: false, unlocked: [], stars: 0, parts: 0 }, a = acad(s), rng = new Rng(hash(run.runId, 'loot'));
  s.tips += p.total; let parts = r.wavesCleared + r.elites * 2 + (r.win ? 4 : 0); parts = Math.round(parts * (1 + a.parts)); 
  const C = s.counters; C.kills += r.kills; C.elites += r.elites; C.bosses += r.bosses; C.noHitWaves += r.noHitWaves; C.waves += r.wavesCleared; C.runs++; C.picks += Object.values(r.skills).reduce((x, y) => x + y, 0); C.playSec += r.time; if (r.contractOk) C.contracts++; if (r.win) C.wins++;
  const cx = s.couriers[run.courier]; cx.xp += r.wavesCleared * 5 + (r.win ? 40 : 0); out.xp = r.wavesCleared * 5 + (r.win ? 40 : 0);
  for (const id in r.skills) if (!s.seen.skills.includes(id)) s.seen.skills.push(id); for (const id of r.evos) if (!s.seen.evos.includes(id)) s.seen.evos.push(id); for (const id of r.masteries) if (!s.seen.masteries.includes(id)) s.seen.masteries.push(id);
  for (const id of r.seen) if (!id.endsWith('_minion')) s.seen.enemies[id] ||= 0; for (const id in r.killed) if (!id.endsWith('_minion')) s.seen.enemies[id] = (s.seen.enemies[id] || 0) + r.killed[id];
  for (const b of r.bossKills) { if (!s.bossWins[b]) { out.firstBoss = b; if (run.mode === 'campaign') out.items.push(grantItem(s, randomBase(s, rng), b.endsWith('_boss') ? 3 : 2, run.runId + b)); } s.bossWins[b] = (s.bossWins[b] || 0) + 1; }
  if (run.mode === 'campaign' && r.win) {
    const st = starsFor(r); out.stars = st; s.stars[run.ep] = Math.max(s.stars[run.ep] || 0, st); s.best[run.ep] = Math.min(s.best[run.ep] || 1e9, Math.round(r.time));
    if (run.ep === s.maxEp + 1) { s.maxEp = run.ep; out.firstWin = true; s.points++; out.points = 1; const bonus = Math.round((30 + run.ep * 4) * (1 + a.firstwin * 5)); s.tips += bonus; out.firstBonus = bonus; parts += 3; for (const w of WEAPONS) if (w.unlock === run.ep) { out.unlocked.push('w_' + w.id); if (!s.claimed.weaponGift.includes(w.id)) { s.claimed.weaponGift.push(w.id); out.items.push(grantItem(s, 'w_' + w.id, 0, run.runId + w.id)); } } for (const c of COURIERS) if (c.unlock === run.ep && c.unlock) out.unlocked.push('c_' + c.id); }
  }
  if (!out.items.length) { let drop = false; for (let i = 0; i < r.wavesCleared; i++) if (rng.next() < .12) { drop = true; break; } if (r.win) s.pity++; if (drop || (r.win && s.pity >= 5)) { const od = dropOdds(r.win), q = rng.weighted([0, 1, 2, 3, 4, 5], i => od[i]); out.items.push(grantItem(s, randomBase(s, rng), q, run.runId)); } } if (out.items.length) s.pity = 0;
  s.parts += parts; out.parts = parts; const M = s.modes;
  if (run.mode === 'endless') { out.record = r.wavesCleared > M.endless.best; M.endless.best = Math.max(M.endless.best, r.wavesCleared); } if (run.mode === 'rush') { out.score = rushScore(r); out.record = out.score > M.rush.best; M.rush.best = Math.max(M.rush.best, out.score); }
  if (run.mode === 'bossrush') { out.record = r.bosses > M.bossrush.best; M.bossrush.best = Math.max(M.bossrush.best, r.bosses); if (r.win) M.bossrush.clears++; } if (run.mode === 'nightmare' && r.win) M.nightmare.wins++; if (run.mode === 'nightmare') M.nightmare.best = Math.max(M.nightmare.best, r.wavesCleared);
  if (run.mode === 'daily' && r.win) { if (!M.daily.wins.includes(run.day)) { M.daily.wins.push(run.day); if (M.daily.wins.length > 60) M.daily.wins.shift(); if (run.day >= s.clock.maxDay) { out.daily = give(s, { tips: 200, parts: 12 }); } } }
  for (const [k, v] of [['kills', r.kills], ['waves', r.wavesCleared], ['picks', Object.values(r.skills).reduce((x, y) => x + y, 0)], ['elites', r.elites], ['noHitWaves', r.noHitWaves], ['runs', 1], ['bosses', r.bosses], ['contracts', r.contractOk ? 1 : 0]]) bumpTask(s, k, v); bumpTask(s, 'runLevel', r.level, true); bumpTask(s, 'combo', r.combo, true);
  s.ads.runsFinal++; s.ads.runsSince++; s.checkpoint = null; out.trophies = refreshTrophies(s); return out;
}
export const rushScore = r => Math.round(r.kills * 10 + r.tips);
// ---------- goals ----------
export function metric(s, k) { switch (k) { case 'cleared': return s.maxEp; case 'skillsFound': return s.seen.skills.length; case 'evosFound': return s.seen.evos.length; case 'gearTypes': return s.seen.gear.length; case 'endlessBest': return s.modes.endless.best; default: return s.counters[k] || 0; } }
export function claimAch(s, id) { const a = ACHIEVEMENTS.find(x => x.id === id); if (!a) return fail('missing'); if (s.claimed.ach.includes(id)) return fail('claimed'); if (metric(s, a.stat) < a.goal) return fail('goal'); s.claimed.ach.push(id); return ok({ got: give(s, a.reward, id) }); }
export function claimMilestone(s, id) { const m = MILESTONES.find(x => x.id === id); if (!m) return fail('missing'); if (s.claimed.ms.includes(id)) return fail('claimed'); if (s.maxEp < m.ep) return fail('goal'); s.claimed.ms.push(id); return ok({ got: give(s, m.reward, id) }); }
export function trophyDone(s, t) {
  if (t.boss) return !!s.bossWins[t.boss]; if (t.kind === 'mastery') { for (let l = 1; l <= 12; l++) if ((s.stars[(t.r - 1) * 12 + l] || 0) < 2) return false; return true; }
  const M = s.modes; return { campaign: s.maxEp >= 120, endless: M.endless.best >= 30, daily: M.daily.wins.length >= 7, bossrush: M.bossrush.clears >= 1, nightmare: M.nightmare.wins >= 12, rush: M.rush.best >= RUSH_TROPHY_SCORE }[t.mode];
}
export function refreshTrophies(s) { const n = []; for (const t of TROPHIES) if (!s.claimed.tr.includes(t.id) && trophyDone(s, t)) { s.claimed.tr.push(t.id); n.push(t.id); } return n; }
// ---------- calendar (local date, monotonic guard: rolling the clock back never yields a new reward) ----------
export const dayNumber = d => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
export function syncCalendar(s, today) {
  const day = Math.max(today, s.clock.maxDay); s.clock.maxDay = day; const wk = Math.floor((day + 3) / 7);
  if (s.tasks.day !== day) { s.tasks.day = day; s.tasks.dayProg = {}; s.tasks.dayDone = []; } if (s.tasks.week !== wk) { s.tasks.week = wk; s.tasks.weekProg = {}; s.tasks.weekDone = []; } if (s.shop.day !== day) { s.shop.day = day; s.shop.bought = []; } if (s.ads.cases.day !== day) s.ads.cases = { day, n: 0 }; return today < day; // true = clock is behind the guard
}
export const dailyTasks = s => new Rng(hash(s.tasks.day, 'daily')).shuffle(DAILY_POOL.slice()).slice(0, 3), weeklyTasks = s => new Rng(hash(s.tasks.week, 'weekly')).shuffle(WEEKLY_POOL.slice()).slice(0, 5);
export function bumpTask(s, k, v, max) { for (const p of [s.tasks.dayProg, s.tasks.weekProg]) p[k] = max ? Math.max(p[k] || 0, v) : (p[k] || 0) + v; }
export function claimTask(s, id) { const w = id[0] === 'w', t = (w ? weeklyTasks(s) : dailyTasks(s)).find(x => x.id === id); if (!t) return fail('missing'); const done = w ? s.tasks.weekDone : s.tasks.dayDone; if (done.includes(id)) return fail('claimed'); if (((w ? s.tasks.weekProg : s.tasks.dayProg)[t.stat] || 0) < t.goal) return fail('goal'); done.push(id); return ok({ got: give(s, t.reward, id + s.tasks.day) }); }
export const loginReady = (s, today) => today > s.login.last && today >= s.clock.maxDay;
export function claimLogin(s, today) { if (!loginReady(s, today)) return fail('claimed'); const r = LOGIN[s.login.count % 28]; s.login.count++; s.login.last = today; return ok({ got: give(s, r.reward, 'login' + s.login.count), day: r.day }); }
// ---------- earnable shop: fixed, visible stock; price always above salvage value ----------
export function shopStock(s) { const rng = new Rng(hash(s.shop.day, s.playerId, 'shop')), l = []; for (let i = 0; i < 3; i++) { const rar = i === 2 ? 2 : i === 1 ? 1 : 0; l.push({ id: 'i' + i, base: randomBase(s, rng), rar, price: [90, 240, 620][rar] }); } l.push({ id: 'parts', parts: 10, price: 180 }); return l; }
export function buyStock(s, id) { const o = shopStock(s).find(x => x.id === id); if (!o) return fail('missing'); if (s.shop.bought.includes(id)) return fail('claimed'); if (s.tips < o.price) return fail('tips'); s.tips -= o.price; s.shop.bought.push(id); if (o.parts) { s.parts += o.parts; return ok({ got: { parts: o.parts } }); } return ok({ got: { item: grantItem(s, o.base, o.rar, s.shop.day + id) } }); }
export { ACADEMY };
