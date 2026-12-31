// Mobilya yerleştirme: ızgara, montaj, çakışma, bağlantı doğrulaması; üretim ve yatırımlar.
import { FURNITURE, UPGRADES, STATIONS, GARDEN_LEVELS } from '../content/data.js';
import { getMap } from '../world/maps.js';
import { addTo } from '../core/util.js';
import { addFurn, furnDef, furnSize, kitchenStock, upgradeState } from './state.js';
import { navGrid, flood, walkable, around } from './nav.js';
import { activeSeats } from './service.js';
import { staffIdle } from './staff.js';
import { consume, gainFurn, money } from './economy.js';

export function editBlocked(S) {
  if (S.open) return 'err.closeFirst';
  if (S.customers.some((c) => c.map === 'inn' || c.state !== 'EXITING')) return 'err.guestsInside';
  if (!staffIdle(S)) return 'err.staffBusy';
  return null;
}
const cellsOf = (f) => { const [w, h] = furnSize(f), o = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) o.push([f.x + i, f.y + j]); return o; };
export function surfaceSpots(S) { // her masa bir yüzey objesi taşır; bar iki ucu da yüzeydir
  const out = [{ x: 13, y: 10, on: 'bar' }, { x: 18, y: 10, on: 'bar' }];
  for (const f of S.furn) if (FURNITURE[f.fid] && FURNITURE[f.fid].kind === 'table') { const [w, h] = furnSize(f); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) out.push({ x: f.x + i, y: f.y + j, on: f.uid }); }
  return out;
}
// Yerleşim kuralı denetimi; null = geçerli, aksi halde hata anahtarı
export function checkPlace(S, fid, x, y, rot, ignore = null) {
  const m = getMap('inn', S), d = furnDef(fid), f = { fid, x, y, rot, uid: ignore || '_' };
  if (!d) return 'err.invalid';
  const others = S.furn.filter((o) => o.uid !== ignore), cells = cellsOf(f);
  const at = (a, b) => (m.ground[b] ? m.ground[b][a] : ' ');
  if (d.mount === 'wall') {
    for (const [a, b] of cells) {
      if (at(a, b) !== 'F') return 'err.needWall';
      if (m.props.some((p) => (p.t === 'window_in' || p.t === 'bar' || p.t === 'pantry') && a >= p.x && a < p.x + p.w && b >= p.y && b < p.y + p.h)) return 'err.overlap';
      if (others.some((o) => furnDef(o.fid).mount === 'wall' && o.x === a && o.y === b)) return 'err.overlap';
    }
    return null;
  }
  if (d.mount === 'surface') {
    const sp = surfaceSpots(S).find((q) => q.x === x && q.y === y);
    if (!sp) return 'err.needSurface';
    if (others.some((o) => furnDef(o.fid).mount === 'surface' && surfaceSpots(S).some((q) => q.on === sp.on && q.x === o.x && q.y === o.y && (sp.on !== 'bar' || o.x === x)))) return 'err.overlap';
    return null;
  }
  for (const [a, b] of cells) {
    const g = at(a, b);
    if (!'ftcv'.includes(g) || g === ' ') return 'err.noFloor';
    if (d.mount === 'floor' && m.solid[b * m.w + a]) return 'err.overlap';
    if (d.mount === 'floor' && m.reserved.has(a + ',' + b)) return 'err.corridor';
    if (m.props.some((p) => p.solid && a >= p.x && a < p.x + p.w && b >= p.y && b < p.y + p.h)) return 'err.overlap';
    for (const o of others) { const od = furnDef(o.fid); if (od.mount !== d.mount) continue; if (cellsOf(o).some(([p, q]) => p === a && q === b)) return 'err.overlap'; }
  }
  if (d.mount === 'rug') return null;
  // Bağlantı: girişten bar(iki yan), kiler, yatak, istasyonlar, odalar ve önceden geçerli koltuklar
  const T = { ...S, furn: [...others, f], layoutRev: -1 - Math.abs(hashCells(others, f)) };
  return connectivity(T, S);
}
const hashCells = (o, f) => o.length * 7919 + f.x * 131 + f.y * 17 + f.rot + f.fid.length * 100003;
export function connectivity(T, S) {
  const g = navGrid(T, 'inn'), m = g.map, sp = m.spawn.homestead, seen = flood(g, sp[0], sp[1]);
  const ok = (cells) => cells.some(([a, b]) => seen[b * g.w + a]);
  let res = null;
  if (!m.portals[0].cells.every(([a, b]) => seen[b * g.w + a])) res = 'err.blocksDoor';
  const bar = around(g, 13, 10, 6, 2);
  if (!res && !ok(bar.filter(([, b]) => b < 10))) res = 'err.blocksBar';
  if (!res && !ok(bar.filter(([, b]) => b > 11))) res = 'err.blocksBar';
  if (!res && !ok(around(g, 13, 5, 2, 1))) res = 'err.blocksPantry';
  if (!res && !ok(around(g, 28, 5, 2, 3))) res = 'err.blocksBed';
  if (!res && !ok(around(g, 14, 21, 1, 1))) res = 'err.blocksDoor';
  if (!res) for (const f of T.furn) { const d = furnDef(f.fid); if (['station', 'work', 'shelf'].includes(d.kind) || f.fid === 'hearth') { const [w, h] = furnSize(f); if (!ok(around(g, f.x, f.y, w, h))) { res = 'err.blocksStation'; break; } } }
  if (!res) for (const r of m.reserved) { const [a, b] = r.split(',').map(Number); if (walkable(g, a, b) && !seen[b * g.w + a]) { res = 'err.blocksPath'; break; } }
  if (!res) for (const [a, b] of m.queueSpots) if (!seen[b * g.w + a]) { res = 'err.blocksDoor'; break; }
  if (!res) { // koltuklar: yeni düzende girişten erişilemeyen koltuk olmamalı
    for (const s of activeSeats(T)) if (!ok(s.near)) { res = 'err.blocksSeat'; break; }
    if (!res && S) { const now = activeSeats(T).length, lost = activeSeats(S).some((s) => { const t = T.furn.find((f) => f.uid === s.uid); return t && !around(g, t.x, t.y).length; }); if (lost && now < activeSeats(S).length) res = 'err.blocksSeat'; }
  }
  navGrid(S || T, 'inn');
  return res;
}
const typeLimit = (S, fid, ignore) => {
  const d = FURNITURE[fid]; if (!d) return false;
  if (d.kind === 'station') return S.furn.some((f) => f.fid === fid && f.uid !== ignore);
  if (d.kind === 'work' || d.kind === 'shelf') return S.furn.some((f) => f.fid === fid && f.uid !== ignore);
  return false;
};
function removable(S, f) {
  if (f.fid === 'pot') return 'err.fixed';
  if (STATIONS[f.fid] && (f.job || f.lock)) return 'err.busy';
  if (f.fid === 'service_shelf' && S.shelf.length) return 'err.busy';
  if (f.fid === 'workbench' && S.craft) return 'err.busy';
  if (FURNITURE[f.fid].kind === 'table') { const cs = cellsOf(f); if (S.furn.some((o) => furnDef(o.fid).mount === 'surface' && cs.some(([a, b]) => a === o.x && b === o.y))) return 'err.itemOnTop'; }
  return null;
}
function notePlaced(G, fid) {
  const S = G.S, fresh = !S.stats.placed[fid];
  S.stats.placed[fid] = 1;
  if (FURNITURE[fid].kind === 'decor') { S.stats.decor[fid] = 1; G.fact({ k: 'decor', fid, fresh }); }
  G.fact({ k: 'layout' });
}
export const commands = {
  place(G, { fid, x, y, rot = 0 }) {
    const S = G.S, b = editBlocked(S); if (b) return G.err(b);
    if (!FURNITURE[fid] || !(S.depot[fid] > 0)) return G.err('err.notOwned');
    if (typeLimit(S, fid)) return G.err('err.oneOnly');
    const e = checkPlace(S, fid, x, y, rot); if (e) return G.err(e);
    addTo(S.depot, fid, -1); const f = addFurn(S, fid, x, y, rot);
    S.undo = { k: 'place', uid: f.uid }; notePlaced(G, fid); G.emit('placed', { fid, uid: f.uid });
    return G.ok({ uid: f.uid });
  },
  moveFurn(G, { uid, x, y, rot = 0 }) {
    const S = G.S, b = editBlocked(S); if (b) return G.err(b);
    const f = S.furn.find((q) => q.uid === uid); if (!f) return G.err('err.invalid');
    const r = removable(S, f); if (r) return G.err(r);
    const e = checkPlace(S, f.fid, x, y, rot, uid); if (e) return G.err(e);
    S.undo = { k: 'move', uid, x: f.x, y: f.y, rot: f.rot };
    f.x = x; f.y = y; f.rot = rot; S.layoutRev++; G.fact({ k: 'layout' }); G.emit('placed', { fid: f.fid, uid });
    return G.ok();
  },
  storeFurn(G, { uid }) {
    const S = G.S, b = editBlocked(S); if (b) return G.err(b);
    const f = S.furn.find((q) => q.uid === uid); if (!f) return G.err('err.invalid');
    const r = removable(S, f); if (r) return G.err(r);
    if (f.fuel) { addTo(S.pantry, 'wood', f.fuel); f.fuel = 0; }
    S.furn.splice(S.furn.indexOf(f), 1); addTo(S.depot, f.fid, 1); S.layoutRev++;
    S.undo = { k: 'store', fid: f.fid, uid, x: f.x, y: f.y, rot: f.rot }; G.emit('storedFurn', { fid: f.fid });
    return G.ok();
  },
  undoPlace(G) {
    const S = G.S, u = S.undo, b = editBlocked(S); if (b) return G.err(b);
    if (!u) return G.err('err.nothing');
    if (u.k === 'place') {
      const f = S.furn.find((q) => q.uid === u.uid); if (!f || removable(S, f)) return G.err('err.nothing');
      if (f.fuel) addTo(S.pantry, 'wood', f.fuel);
      S.furn.splice(S.furn.indexOf(f), 1); addTo(S.depot, f.fid, 1);
    } else if (u.k === 'move') {
      const f = S.furn.find((q) => q.uid === u.uid); if (!f || checkPlace(S, f.fid, u.x, u.y, u.rot, u.uid)) return G.err('err.nothing');
      f.x = u.x; f.y = u.y; f.rot = u.rot;
    } else {
      if (!(S.depot[u.fid] > 0) || checkPlace(S, u.fid, u.x, u.y, u.rot)) return G.err('err.nothing');
      addTo(S.depot, u.fid, -1); addFurn(S, u.fid, u.x, u.y, u.rot);
    }
    S.undo = null; S.layoutRev++; G.emit('undone', {});
    return G.ok();
  },
  craft(G, { fid }) {
    const S = G.S, d = FURNITURE[fid], wb = S.furn.find((f) => f.fid === 'workbench');
    if (!d || !d.craft || S.rank < d.unlockRank) return G.err('err.invalid');
    if (!wb) return G.err('err.noBench');
    if (!G.near(wb.uid)) return G.err('err.far');
    if (S.craft) return G.err('err.busy');
    if (kitchenStock(S, 'wood') < d.craft.wood) return G.err('err.noWood');
    consume(G, 'wood', d.craft.wood);
    S.craft = { fid, left: d.craft.sec * 20, total: d.craft.sec * 20 }; G.emit('craftStart', { fid });
    return G.ok();
  },
  buyUpgrade(G, { id }) {
    const S = G.S, u = UPGRADES[id]; if (!u) return G.err('err.invalid');
    const st = upgradeState(S, id);
    if (st === 'owned' || st === 'building') return G.err('err.owned');
    if (st === 'rank') return G.err('err.rank', { r: u.unlockRank });
    if (st === 'needs') return G.err('err.needPrev');
    if (S.gold < u.price) return G.err('err.gold', { n: u.price - S.gold });
    money(G, 'invest', u.price);
    if (u.nextDay) { S.builds.push({ id, due: S.day + 1 }); G.emit('building', { id }); } else applyUpgrade(G, id);
    return G.ok({ due: u.nextDay ? S.day + 1 : S.day });
  },
  toggleHearth(G) { G.S.hearthOn = !G.S.hearthOn; G.emit('hearth', { on: G.S.hearthOn }); return G.ok(); },
};
export function applyUpgrade(G, id) {
  const S = G.S, u = UPGRADES[id];
  S.upgrades[id] = 1;
  if (u.kind === 'expansion') { S.exp = u.value; S.layoutRev++; } else if (u.kind === 'bar') S.bar.level = u.value; else if (u.kind === 'garden') S.garden.size = GARDEN_LEVELS[u.value]; else if (u.kind === 'tray') S.trayCap = u.value; else if (u.kind === 'rod') S.rod = 1;
  G.fact({ k: 'layout' }); G.emit('upgraded', { id });
}
export function tickCraft(G) {
  const S = G.S; if (!S.craft || --S.craft.left > 0) return;
  finishCraft(G);
}
export function finishCraft(G) { const S = G.S, fid = S.craft.fid; S.craft = null; gainFurn(S, fid, 1); G.emit('crafted', { fid }); }
