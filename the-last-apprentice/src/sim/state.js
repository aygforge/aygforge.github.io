// Profile creation and every player action. Each action validates, mutates once and returns {ok, why}.
import { SCHEMA, MU, STARTER, BAG, UPGRADE, upgradeGold, upgradeMats, sellPrice, merchantPrice, respecCost, STYLE_IDS, FLOW, SP, SHOP, MEAL, innRoom, innMeal } from '../data/balance.js';
import { NODE, REGIONS } from '../data/world.js';
import { GEARS, GEAR_TYPES, CONSUMABLE, CONSUMABLES, MATERIAL, SLOTS, HP_POTS, MP_POTS } from '../data/gear.js';
import { TREE, TREE_NODE } from '../data/skills.js';
import { MEMORY, MEM, QUEST, MAIN_QUESTS } from '../data/meta.js';
import { CHALLENGES, editionOf, ENEMY, enemyAt } from '../data/enemies.js';
import { seedStreams, hashStr, rngWeighted, rngInt } from './rng.js';
import { derive, findItem, bagSize, nodeOpen, nodeCleared, skillUnlocked, styleOf } from './stats.js';
import { addStack, gainGold, makeItem, rollImprint, checkAch, flushPending, questUpgraded, questOpen } from './progress.js';
import { beginWalk, startCamp, endCamp, drink, pickPotion, secs } from './engine.js';

const OK = { ok: true }, no = (why) => ({ ok: false, why });
export const startSkill = { blade: 'W01', bow: 'S01', staff: 'A01' };

export function newProfile(slot, name, style, seed) {
  const now = Date.now(); seed = seed || hashStr(String(now) + name + Math.random()).toString(36);
  const S = {
    schema: SCHEMA, slot, name: String(name || '').slice(0, 16), created: now, updated: now, seen: now, txn: 0, seed, rng: seedStreams(seed),
    ed: 1, edDone: [0, 0, 0, 0], dustEd: [0, 0, 0, 0], fin: 0, path: style, dust: 0, mem: {}, chal: {}, chalEd: {}, chalRep: 0,
    mastMax: { blade: 1, bow: 1, staff: 1 }, res: {}, kills: {}, coll: { gear: {}, imp: {}, pages: {} }, ach: {}, qlog: {}, story: {}, tut: {}, tick: 0, uidn: 0, paid: 0,
    stat: { ticks: 0, kills: 0, deaths: 0, xp: 0, gold: 0, gear: 0, sold: 0, mats: 0, potions: 0, arrows: 0, offline: 0 },
    pol: { thr: 35, hp: true, mp: true, cure: true, ward: true, big: false, steady: false, rest: 30, sell: 0, fallback: null, auto: false, reserve: 100, mode: 'xp' },
    report: null, newPages: [],
  };
  resetEdition(S, style); return S;
}
// Everything a Revision wipes is (re)created here, and only here.
export function resetEdition(S, style) {
  S.path = style; S.lv = 1; S.xp = 0; S.bossSp = 0; S.tree = {}; S.respecs = 0; S.bar = [startSkill[style], null, null]; S.pages = {}; S.nodes = {}; S.quests = {};
  S.gold = 0; S.items = {}; S.bag = []; S.inbox = []; S.pending = []; S.eq = {}; S.sold = []; S.pity = {}; S.arF = 0; S.fin = 0; S.newPages = [];
  const m0 = S.mem.mem_sch3 ? 5 : 1; S.mast = {}; for (const k of STYLE_IDS) { S.mast[k] = { lv: m0, xp: 0 }; S.mastMax[k] = Math.max(S.mastMax[k], m0); }
  S.run = null; S.potT = 0; S.momT = 0; S.xpT = 0; S.scT = 0; S.mealT = 0; S.ped = null; S.seenShop = {}; S.chalEd = {}; S.report = null; S.pol.fallback = null;
  for (const k in STARTER) addStack(S, k, STARTER[k]);
  const q = S.mem.mem_dis3 ? 1 : 0;
  for (const t of ['blade', 'bow', 'staff', 'head', 'body', 'boots']) {
    const it = makeItem(S, 'r01_' + t, STYLE_IDS.includes(t) ? q : 0); it.nw = 0; S.bag.push(it);
    const g = S.coll.gear, o = g[it.b]; g[it.b] = { q: Math.max(o ? o.q : 0, it.q), k: o ? o.k : 0, n: (o ? o.n : 0) + 1 };
    if (!STYLE_IDS.includes(t) || t === style) S.eq[GEARS[it.b].slot] = it.u;
  }
  S.quests.main_r01 = { a: 1, n: 0, c: 0 };
  const D = derive(S); S.vit = { hp: D.hp * MU, mp: D.mp * MU, st: D.st * MU };
}

// ---------- skill points
export const spTotal = (S) => S.lv * SP.level + S.bossSp * SP.boss + SP.base;
export const spSpent = (S) => TREE.reduce((a, n) => a + (S.tree[n.id] || 0) * n.cost, 0);
export const spFree = (S) => spTotal(S) - spSpent(S);
export const rankOf = (S, id) => S.tree[id] || 0;
export function nodeState(S, id) { // 'own' (every rank) | 'open' (a rank can be bought) | reason string
  const n = TREE_NODE[id]; if (rankOf(S, id) >= n.max) return 'own'; if (S.tree[id]) return spFree(S) >= n.cost ? 'open' : 'sp';
  if (n.pages.some(p => !S.pages[p])) return 'page';
  if (n.ed && S.ed < n.ed) return 'edition';
  if (n.pre.length && !n.pre.some(p => S.tree[p])) return 'pre';
  if (n.bridge && !n.bridge.some(p => S.tree[p])) return 'bridge';
  return spFree(S) >= n.cost ? 'open' : 'sp';
}
const bossLock = (S) => !!S.run && S.run.kind !== 'farm' && (S.run.phase === 'fight' || S.run.phase === 'walk');
export function allocNode(S, id, ev) { if (bossLock(S)) return no('boss'); const st = nodeState(S, id); if (st !== 'open') return no(st); S.tree[id] = rankOf(S, id) + 1; clampVit(S); checkAch(S, ev); return OK; }
export const respecPrice = (S) => (S.respecs ? respecCost(S.lv) : 0);
export function respec(S) {
  if (S.run && S.run.phase !== 'stop' && S.run.phase !== 'done') return no('hub'); const c = respecPrice(S); if (S.gold < c) return no('gold');
  if (!spSpent(S)) return no('empty');
  S.gold -= c; S.respecs++; S.tree = {}; S.bar = S.bar.map(id => (id && skillUnlocked(S, id) ? id : null)); clampVit(S); return OK;
}
export function setBar(S, i, id) {
  if (bossLock(S)) return no('boss'); if (i >= editionOf(S.ed).slots) return no('slot');
  if (id && !skillUnlocked(S, id)) return no('locked');
  if (id) { const j = S.bar.indexOf(id); if (j >= 0) S.bar[j] = S.bar[i]; } S.bar[i] = id || null; return OK;
}
export function clampVit(S) { const D = derive(S), v = S.vit; v.hp = Math.min(v.hp, D.hp * MU); v.mp = Math.min(v.mp, D.mp * MU); v.st = Math.min(v.st, D.st * MU); }

// ---------- gear
export function equip(S, u) {
  if (bossLock(S)) return no('boss'); const it = S.bag.find(i => i.u === u); if (!it) return no('missing');
  const slot = GEARS[it.b].slot, D0 = derive(S), r = S.vit.hp / D0.hp; S.eq[slot] = u; it.nw = 0;
  const D = derive(S); S.vit.hp = Math.min(D.hp * MU, Math.round(r * D.hp)); clampVit(S); S.tut.equip = 1;
  return OK;
}
export function unequip(S, slot) { if (bossLock(S)) return no('boss'); if (slot === 'main') return no('main'); if (!S.eq[slot]) return no('missing'); S.eq[slot] = 0; clampVit(S); return OK; }
export function toggleLock(S, u) { const it = findItem(S, u); if (!it) return no('missing'); it.lk = it.lk ? 0 : 1; return OK; }
export const isEquipped = (S, u) => SLOTS.some(s => S.eq[s] === u);
export function sellItem(S, u) {
  const it = findItem(S, u); if (!it) return no('missing'); if (it.lk) return no('locked'); if (isEquipped(S, u)) return no('equipped');
  const p = sellPrice(GEARS[it.b].T, it.q, it.k); const a = S.bag.includes(it) ? S.bag : S.inbox; a.splice(a.indexOf(it), 1);
  gainGold(S, p); S.stat.sold++; S.sold.unshift({ it, p }); S.sold.length = Math.min(S.sold.length, BAG.buyback); flushPending(S); return { ok: true, p };
}
export function sellMany(S, us) { let p = 0, n = 0; for (const u of us) { const r = sellItem(S, u); if (r.ok) { p += r.p; n++; } } return { ok: n > 0, p, n }; }
export function buyBack(S, i) { const s = S.sold[i]; if (!s) return no('missing'); if (S.gold < s.p * 2) return no('gold'); if (S.bag.length >= bagSize(S)) return no('bag'); S.gold -= s.p * 2; S.sold.splice(i, 1); S.bag.push(s.it); return OK; }
export function takeInbox(S, u) { const i = S.inbox.findIndex(x => x.u === u); if (i < 0) return no('missing'); if (S.bag.length >= bagSize(S)) return no('bag'); S.bag.push(S.inbox.splice(i, 1)[0]); flushPending(S); return OK; }
export function upgradeCost(it) { const T = GEARS[it.b].T; return { gold: upgradeGold(T, it.k), mat: REGIONS[T - 1].mat, n: upgradeMats(T, it.k) }; }
export function upgrade(S, u, ev) {
  if (bossLock(S)) return no('boss'); const it = findItem(S, u); if (!it) return no('missing'); if (it.k >= UPGRADE.max) return no('max');
  const c = upgradeCost(it); if (S.gold < c.gold) return no('gold'); if (c.n && (S.items[c.mat] || 0) < c.n) return no('mat');
  S.gold -= c.gold; if (c.n) S.items[c.mat] -= c.n; it.k++; S.coll.gear[it.b].k = Math.max(S.coll.gear[it.b].k, it.k); questUpgraded(S, it.k); checkAch(S, ev); return OK;
}

// ---------- shop
export const shopRegion = (S) => { let r = 1; for (let i = 1; i < 8; i++) if (nodeCleared(S, 'r0' + i + '_f')) r = i + 1; return r; };
export const shopItems = (S) => CONSUMABLES.filter(c => c.r <= shopRegion(S));
export const shopGear = (S) => { const o = [], m = shopRegion(S); for (let r = 1; r <= m; r++) for (const t of GEAR_TYPES) o.push('r0' + r + '_' + t); return o; };
export const inTown = (S) => !S.run || S.run.phase === 'stop' || S.run.phase === 'done';
export function buyItem(S, id, packs, courier) { // couriers bring supplies to the road, for a fee
  const c = CONSUMABLE[id]; packs = Math.max(1, packs | 0); if (!c || c.r > shopRegion(S)) return no('locked'); if (!courier && !inTown(S)) return no('town');
  const price = Math.ceil(c.price * packs * (courier ? SHOP.courier : 1)); if (S.gold < price) return no('gold'); if ((S.items[id] || 0) + (c.pack || 1) * packs > BAG.stack) return no('stack');
  S.gold -= price; addStack(S, id, (c.pack || 1) * packs); return OK;
}
export const stockVer = (S) => shopRegion(S) * 2 + (shopFine(S, shopRegion(S)) ? 1 : 0); // changes whenever new goods reach the stalls
// Clearing a region's mini boss brings its uncommon pieces to the stalls.
export const shopFine = (S, T) => nodeCleared(S, 'r0' + T + '_e');
export const gearPrice = (T, q) => Math.round(merchantPrice(T) * SHOP.qMul[q || 0]);
const note = (S, it) => { const g = S.coll.gear, o = g[it.b]; g[it.b] = { q: Math.max(o ? o.q : 0, it.q), k: o ? o.k : 0, n: (o ? o.n : 0) + 1 }; if (it.im) S.coll.imp[it.im] = 1; };
export function buyGear(S, base, ev, q) {
  q = q ? 1 : 0; if (!shopGear(S).includes(base) || (q && !shopFine(S, GEARS[base].T))) return no('locked'); if (!inTown(S)) return no('town'); const p = gearPrice(GEARS[base].T, q); if (S.gold < p) return no('gold'); if (S.bag.length >= bagSize(S)) return no('bag');
  S.gold -= p; const it = makeItem(S, base, q); S.bag.push(it); note(S, it); checkAch(S, ev); return { ok: true, it };
}
// The peddler: a few rolled pieces, replaced after a stretch of time on the road or when a new region opens.
export function peddler(S) {
  const r = shopRegion(S), P = S.ped; if (P && P.r === r && S.tick < P.t) return P; if (!S.rng.p) S.rng.p = seedStreams(S.seed + 'ped').e;
  const list = []; for (let i = 0, n = 0; i < SHOP.pedN && n < 60; n++) { const T = Math.max(1, r - (rngInt(S.rng, 'p', 4) === 0 ? 1 : 0)), b = 'r0' + T + '_' + GEAR_TYPES[rngInt(S.rng, 'p', GEAR_TYPES.length)], q = rngWeighted(S.rng, 'p', SHOP.pedQ); if (list.some(x => x.b === b)) continue; i++; const it = makeItem(S, b, q, null); it.im = rollImprint(S, b, q); list.push(it); }
  return (S.ped = { r, t: S.tick + secs(SHOP.pedTime), list, nw: 1 });
}
export function buyPed(S, i, ev) {
  const P = peddler(S), it = P.list[i]; if (!it) return no('missing'); if (!inTown(S)) return no('town'); const p = gearPrice(GEARS[it.b].T, it.q); if (S.gold < p) return no('gold'); if (S.bag.length >= bagSize(S)) return no('bag');
  S.gold -= p; P.list[i] = null; S.bag.push(it); note(S, it); checkAch(S, ev); return { ok: true, it };
}
// ---------- inn, camp and the player's own flask
export function rentRoom(S) { if (!inTown(S)) return no('town'); const p = innRoom(S.lv), D = derive(S); if (S.vit.hp >= D.hp * MU && S.vit.mp >= D.mp * MU) return no('full'); if (S.gold < p) return no('gold'); S.gold -= p; S.vit = { hp: D.hp * MU, mp: D.mp * MU, st: D.st * MU }; return OK; }
export function eatMeal(S) { if (!inTown(S)) return no('town'); const p = innMeal(S.lv); if (S.gold < p) return no('gold'); S.gold -= p; S.mealT = Math.max(S.mealT || 0, S.tick) + secs(MEAL.dur); if (S.mealT > S.tick + secs(MEAL.dur * 3)) S.mealT = S.tick + secs(MEAL.dur * 3); return OK; }
export function camp(S, ev) { // stop anywhere and rest; the enemy in front of you is let go. A second call breaks camp.
  const R = S.run; if (!R || R.phase === 'stop' || R.phase === 'done') return no('none'); if (R.phase === 'camp') { endCamp(S, R, ev); return OK; }
  if (R.phase === 'dead') return no('dead'); if (R.phase === 'win') { R.phase = 'walk'; } if (R.kind !== 'farm' && R.phase === 'fight') return no('bossrun');
  if (R.phase === 'fight') R.next = null; R.paused = false; startCamp(S, R, 100, ev); return OK;
}
export function quaff(S, kind, ev) { // kind: 'hp' | 'mp'
  const R = S.run; if (!R || inTown(S) || R.phase === 'dead' || !R.D) return no('road'); if (R.paused) return no('paused'); if (S.tick < S.potT) return no('cd');
  const id = pickPotion(S, kind === 'hp' ? HP_POTS : MP_POTS); if (!id) return no('nopot'); if (S.vit[kind] >= R.D[kind] * MU) return no('full'); drink(S, R, id, ev); return OK;
}
export function sellMat(S, id, n) { const m = MATERIAL[id]; n = Math.min(n, S.items[id] || 0); if (!m || n <= 0) return no('missing'); S.items[id] -= n; gainGold(S, m.sell * n); return { ok: true, p: m.sell * n }; }
export function useItem(S, id) {
  const c = CONSUMABLE[id]; if (!c || !(S.items[id] > 0)) return no('missing'); if (S.run && S.run.phase === 'fight') return no('fight');
  if (c.kind === 'elixir') { S.items[id]--; S.xpT = Math.max(S.xpT, S.tick) + secs(c.dur); return OK; }
  if (c.kind === 'scroll') { if (S.tick < S.scT) return no('cd'); S.items[id]--; S.scT = S.tick + secs(FLOW.scrollCd); const D = derive(S); S.vit = { hp: D.hp * MU, mp: D.mp * MU, st: D.st * MU }; return OK; }
  return no('auto');
}
// optional replenish before a farm starts; never runs mid-session or offline
export function autoRestock(S) {
  if (!S.pol.auto) return 0; let spent = 0; const r = shopRegion(S), st = styleOf(S), free = () => S.gold - S.pol.reserve;
  const want = [[r >= 5 ? 'potion_hp_g' : r >= 2 ? 'potion_hp_m' : 'potion_hp_s', 10], [r >= 5 ? 'potion_mp_g' : r >= 2 ? 'potion_mp_m' : 'potion_mp_s', st === 'staff' ? 15 : 3], ['arrow_steel', st === 'bow' ? 200 : 0]];
  for (const [id, n] of want) while ((S.items[id] || 0) < n && free() >= CONSUMABLE[id].price * SHOP.courier) { const g = S.gold; if (!buyItem(S, id, 1, true).ok) break; spent += g - S.gold; }
  return spent;
}

// ---------- runs
export function startRun(S, nodeId, o) {
  o = o || {}; const n = NODE[nodeId]; if (!n || !nodeOpen(S, nodeId)) return no('locked');
  if (S.pending.length) { flushPending(S); if (S.pending.length) return no('bag'); }
  if (o.target && (n.kind !== 'normal' || !n.spawn.some(x => enemyAt(n.r, x[0]).id === o.target))) return no('target');
  autoRestock(S);
  if (!S.nodes[nodeId]) S.nodes[nodeId] = { k: 0, c: 0 };
  const boss = n.kind !== 'normal' ? (n.kind === 'mini' ? minis(n.r) : mains(n.r)) : null;
  S.run = { node: nodeId, kind: boss ? 'boss' : 'farm', boss, target: o.target || null, phase: 'walk', until: 0, paused: false, stop: null, loss: 0, wins: 0, losses: 0, next: null, f: null, D: null, slots: editionOf(S.ed).slots, exp: !!o.exp, rep: null, last: null };
  beginWalk(S, S.run, null); return OK;
}
const minis = (r) => Object.values(ENEMY).find(e => e.r === r && e.kind === 'mini').id;
const mains = (r) => Object.values(ENEMY).find(e => e.r === r && e.kind === 'main' && !e.form).id;
export function chalOpen(S, id) { const c = CHALLENGES.find(x => x.id === id); return S.ed >= 4 && nodeCleared(S, c.node) && (c.r === 8 || !!S.edDone[3] || nodeCleared(S, 'r08_a')); }
export function startChallenge(S, id, diff) {
  if (!chalOpen(S, id)) return no('locked'); const c = CHALLENGES.find(x => x.id === id);
  if (diff > 0 && !(S.chal[id] && S.chal[id].d[diff - 1])) return no('diff');
  if (S.pending.length) { flushPending(S); if (S.pending.length) return no('bag'); }
  autoRestock(S);
  S.run = { node: c.node, kind: 'chal', chal: id, diff, boss: c.e, target: null, phase: 'walk', until: 0, paused: false, stop: null, loss: 0, wins: 0, losses: 0, next: null, f: null, D: null, slots: editionOf(S.ed).slots, exp: false, rep: null, last: null };
  beginWalk(S, S.run, null); return OK;
}
export function retreat(S) { S.run = null; return OK; }
export function setPaused(S, p) { if (!S.run) return no('none'); S.run.paused = !!p; return OK; }
export function setTarget(S, id) { const R = S.run; if (!R || R.kind !== 'farm') return no('none'); const n = NODE[R.node]; if (id && !n.spawn.some(x => enemyAt(n.r, x[0]).id === id)) return no('target'); R.target = id || null; if (R.phase !== 'fight') R.next = null; if (R.phase === 'walk') { beginWalk(S, R, null); } return OK; }
export const studyOpen = (S) => !!S.pages.page_r01_f || S.ed > 1 && !!S.coll.pages.page_r01_f && !!S.pages.page_r01_f;

// ---------- quests
export function acceptQuest(S, id) { const q = QUEST[id]; if (!q || q.main || S.quests[id]) return no('dup'); if (!questOpen(S, q)) return no('locked'); S.quests[id] = { a: 1, n: 0, c: 0 }; return OK; }
export function syncMain(S) { for (const q of MAIN_QUESTS) if (!S.quests[q.id] && questOpen(S, q)) S.quests[q.id] = { a: 1, n: 0, c: 0 }; }

// ---------- Revision and Memory Index
export function memState(S, id) { const m = MEM[id]; if (S.mem[id]) return 'own'; const prev = MEMORY.find(x => x.b === m.b && x.t === m.t - 1); if (prev && !S.mem[prev.id]) return 'pre'; if (m.ed && S.ed < m.ed) return 'edition'; return S.dust >= m.dust ? 'open' : 'dust'; }
export function buyMem(S, id, ev) { const st = memState(S, id); if (st !== 'open') return no(st); S.dust -= MEM[id].dust; S.mem[id] = 1; clampVit(S); checkAch(S, ev); return OK; }
export function dustPreview(S) { const e = Math.min(4, S.ed); return S.dustEd[e - 1] ? 0 : Math.floor(editionOf(e).dust * (1 + (S.tree.FBD8 ? 0.10 : 0))); }
export const canRevise = (S) => !!S.fin && !(S.run && S.run.phase === 'fight');
export function beginRevision(S, style, ev) {
  if (!canRevise(S)) return no('final'); const g = dustPreview(S), e = Math.min(4, S.ed);
  S.dust += g; S.dustEd[e - 1] = 1; S.ed++; resetEdition(S, style || S.path); checkAch(S, ev); return { ok: true, dust: g };
}

