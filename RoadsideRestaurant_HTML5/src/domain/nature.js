// Bahçe, odunculuk, toplama, balıkçılık.
import { CROPS, FISH, RAIN_FISH, GARDEN_LEVELS } from '../content/data.js';
import { addTo, hash32, hash01, rnd, rndInt, pickWeighted, seasonOf } from '../core/util.js';
import { bagRoom, cropReady, px, py } from './state.js';
import { findPoint, FISH_SPOTS } from '../world/maps.js';
import { acquire } from './economy.js';
import { faceTo } from './nav.js';

export const treeReady = (S, id) => { const t = S.trees[id]; return !t || !t.cut || S.day - t.cut >= 3; };
export const gatherReady = (S, id) => S.gather[id] !== S.day;
export function gatherYield(S, p) {
  const bonus = { mushroom: 'autumn', berry: 'summer', apple: 'autumn', mint: 'summer', tea: 'autumn' }[p.item] === seasonOf(S.day) ? 1 : 0;
  return 1 + (hash32(S.seed, S.day, p.id) % 2) + bonus;
}
export const fishLeft = (S, id) => 3 - (S.fishing.counts[id] || 0);
const act = (G, kind, ticks, data) => { const P = G.S.player; P.act = { kind, left: ticks, total: ticks, data }; P.path = null; P.moving = false; G.emit('act', { kind }); };
const busyHands = (S) => S.player.batch || S.player.tray.length;

export const commands = {
  till(G, { i }) {
    const S = G.S, c = S.garden.cells[i];
    if (!c || i >= S.garden.size || c.s) return G.err('err.invalid');
    if (!G.near('garden:' + i)) return G.err('err.far');
    if (busyHands(S)) return G.err('err.handsBusy');
    act(G, 'till', 8, { i }); return G.ok();
  },
  plant(G, { i, crop }) {
    const S = G.S, c = S.garden.cells[i], d = CROPS[crop];
    if (!c || !d || i >= S.garden.size || !c.s || c.c) return G.err('err.invalid');
    if (!G.near('garden:' + i)) return G.err('err.far');
    if (busyHands(S)) return G.err('err.handsBusy');
    if (!(S.player.bag[d.seedId] > 0)) return G.err('err.noSeed');
    act(G, 'plant', 7, { i, crop }); return G.ok();
  },
  water(G, { i }) {
    const S = G.S, c = S.garden.cells[i];
    if (!c || i >= S.garden.size || !c.c || c.w || cropReady(c)) return G.err('err.invalid');
    if (!G.near('garden:' + i)) return G.err('err.far');
    if (busyHands(S)) return G.err('err.handsBusy');
    act(G, 'water', 8, { i }); return G.ok();
  },
  harvest(G, { i }) {
    const S = G.S, c = S.garden.cells[i];
    if (!c || !cropReady(c)) return G.err('err.invalid');
    if (!G.near('garden:' + i)) return G.err('err.far');
    if (busyHands(S)) return G.err('err.handsBusy');
    if (bagRoom(S, CROPS[c.c].harvestItemId) < 1) return G.err('err.bagFull');
    act(G, 'harvest', 7, { i }); return G.ok();
  },
  chop(G, { id }) {
    const S = G.S, p = findPoint(id);
    if (!p || p.t !== 'tree' || !treeReady(S, id)) return G.err('err.treeStump');
    if (!G.near(id)) return G.err('err.far');
    if (busyHands(S)) return G.err('err.handsBusy');
    if (bagRoom(S, 'wood') < 8) return G.err('err.bagFull');
    act(G, 'chop', 14, { id }); return G.ok();
  },
  branch(G) {
    const S = G.S;
    if (S.branchDay === S.day) return G.err('err.nothingToday');
    if (!G.near('branch_pile')) return G.err('err.far');
    if (bagRoom(S, 'wood') < 3) return G.err('err.bagFull');
    S.branchDay = S.day; acquire(G, 'bag', 'wood', 3, 0); S.stats.wood += 3;
    G.fact({ k: 'wood', qty: 3 }); G.emit('gain', { id: 'wood', n: 3 });
    return G.ok({ n: 3 });
  },
  gather(G, { id }) {
    const S = G.S, p = findPoint(id);
    if (!p || p.t !== 'gather') return G.err('err.invalid');
    if (!gatherReady(S, id)) return G.err('err.nothingToday');
    if (!G.near(id)) return G.err('err.far');
    if (busyHands(S)) return G.err('err.handsBusy');
    if (bagRoom(S, p.item) < 3) return G.err('err.bagFull');
    act(G, 'gather', 8, { id }); return G.ok();
  },
  cast(G, { id }) {
    const S = G.S, p = findPoint(id);
    if (!p || p.t !== 'fish' || S.rank < 3) return G.err('err.rank', { r: 3 });
    if (!G.near(id, 26)) return G.err('err.far');
    if (busyHands(S)) return G.err('err.handsBusy');
    if (S.fishing.cast) return G.err('err.busy');
    if (fishLeft(S, id) <= 0) return G.err('err.fishRest');
    if (S.player.bag && ['trout', 'sardine'].some((f) => bagRoom(S, f) < 2)) return G.err('err.bagFull');
    const w = Math.round(rndInt(S, 'fish', 40, 80) * (S.rod ? 0.8 : 1));
    S.fishing.cast = { id, phase: 'wait', left: w }; S.player.path = null; faceTo(S.player, px(p.x), py(p.y));
    G.emit('cast', { id }); return G.ok();
  },
  reel(G) {
    const S = G.S, c = S.fishing.cast;
    if (!c) return G.err('err.invalid');
    if (c.phase === 'wait') { S.fishing.cast = null; G.emit('fishMiss', { early: true }); return G.ok({ caught: null }); }
    return G.ok({ caught: land(G) });
  },
};
function land(G) {
  const S = G.S, id = S.fishing.cast.id, loc = FISH_SPOTS[id];
  const wet = S.weather === 'rain';
  const f = pickWeighted(Object.values(FISH).filter((x) => x.locationId === loc), (x) => x.weight * (wet && RAIN_FISH.includes(x.id) ? 1.5 : 1), rnd(S, 'fish'));
  const n = 1 + (S.rod && S.fishing.first !== S.day ? 1 : 0);
  S.fishing.first = S.day; addTo(S.fishing.counts, id, 1); S.fishing.cast = null;
  acquire(G, 'bag', f.id, n, 0);
  S.stats.caught[f.id] = (S.stats.caught[f.id] || 0) + n; S.stats.caughtTotal += n;
  G.fact({ k: 'caught' }); G.emit('caught', { id: f.id, n });
  return f.id;
}
export function tickNature(G) {
  const S = G.S, c = S.fishing.cast, P = S.player;
  if (c) {
    c.left--;
    if (c.phase === 'wait' && c.left <= 0) { c.phase = 'bite'; c.left = 60; G.emit('bite', { id: c.id }); }
    else if (c.phase === 'bite') { if (S.autoCatch && c.left <= 30) land(G); else if (c.left <= 0) { S.fishing.cast = null; G.emit('fishMiss', {}); } }
  }
  if (P.act && --P.act.left <= 0) { const a = P.act; P.act = null; finish(G, a.kind, a.data); }
}
function finish(G, kind, d) {
  const S = G.S, g = S.garden.cells;
  if (kind === 'till') { g[d.i].s = 1; G.emit('tilled', d); }
  else if (kind === 'plant') {
    const c = CROPS[d.crop]; if (!(S.player.bag[c.seedId] > 0) || g[d.i].c) return;
    addTo(S.player.bag, c.seedId, -1); g[d.i] = { s: 1, c: d.crop, n: 0, w: S.weather === 'rain' ? 1 : g[d.i].w, k: S.cost[c.seedId] || 0 };
    S.stats.planted[d.crop] = 1; S.player.seed = c.seedId; G.fact({ k: 'planted' }); G.emit('planted', d);
  } else if (kind === 'water') { if (!g[d.i].c || g[d.i].w) return; g[d.i].w = 1; S.stats.watered++; G.fact({ k: 'watered' }); G.emit('watered', d); }
  else if (kind === 'harvest') {
    const c = g[d.i]; if (!cropReady(c)) return;
    const cr = CROPS[c.c], n = cr.yield + (cr.seasonBonus === seasonOf(S.day) ? 1 : 0) - (c.t || 0), take = Math.min(n, bagRoom(S, cr.harvestItemId));
    if (take <= 0) return;
    acquire(G, 'bag', cr.harvestItemId, take, Math.round((c.k * take) / Math.max(1, n)));
    addTo(S.stats.harvested, c.c, take); S.stats.harvestTotal += take;
    if (take < n) c.t = (c.t || 0) + take; else g[d.i] = { s: 1, c: null, n: 0, w: 0, k: 0 };
    G.fact({ k: 'harvest', qty: take }); G.emit('gain', { id: cr.harvestItemId, n: take, cell: d.i });
  } else if (kind === 'chop') {
    const t = S.trees[d.id] || { hits: 0, cut: 0 }; if (!treeReady(S, d.id)) return;
    if (t.cut) { t.cut = 0; t.hits = 0; }
    t.hits++; S.trees[d.id] = t; G.emit('chopHit', { id: d.id, hits: t.hits });
    if (t.hits >= 3) { t.hits = 0; t.cut = S.day; acquire(G, 'bag', 'wood', 8, 0); S.stats.wood += 8; G.fact({ k: 'wood', qty: 8 }); G.emit('treeFall', { id: d.id }); G.emit('gain', { id: 'wood', n: 8 }); }
    else act(G, 'chop', 13, d);
  } else if (kind === 'gather') {
    const p = findPoint(d.id); if (!gatherReady(S, d.id)) return;
    const n = Math.min(gatherYield(S, p), bagRoom(S, p.item)); S.gather[d.id] = S.day;
    acquire(G, 'bag', p.item, n, 0); G.emit('gain', { id: p.item, n });
  }
}
export function growNight(S, rainMorning) {
  for (const c of S.garden.cells) { if (c.c && c.w && !cropReady(c)) c.n++; c.w = rainMorning && c.c ? 1 : 0; }
}
export { GARDEN_LEVELS, hash01 };
