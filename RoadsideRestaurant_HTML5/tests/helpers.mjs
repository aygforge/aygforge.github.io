// Test yardımcıları: gerçek Game nesnesi, dev kipinde her tikte değişmez denetimi.
import { Game } from '../src/domain/game.js';
import { newState, px, py } from '../src/domain/state.js';
import { MAP_IDS, RANKS, RECIPES, FURNITURE } from '../src/content/data.js';
export { Game };
export function make({ seed = 7, rank = 0, gold = null, day = 1, exp = 0, dev = true } = {}) {
  const S = newState(seed, 'Test'); S.rank = rank; S.paid = S.receiptCount = RANKS[rank].paid; S.exp = exp; S.day = day; S.layoutRev++;
  if (gold !== null) { S.gold = gold; S.dayStartGold = gold; }
  return new Game(S, { dev });
}
// Oyuncuyu hedefin erişilebilir yanına koyar (yürüme ayrıca senaryo testlerinde sınanır)
export function at(G, id) {
  const P = G.S.player; P.path = null;
  for (const m of [P.map, ...MAP_IDS]) { P.map = m; if (!G.targetRect(id)) continue; const c = G.approach(id); if (c.length) { P.x = px(c[0][0]); P.y = py(c[0][1]); return G; } }
  throw new Error('ulaşılamıyor: ' + id);
}
export const ticks = (G, n) => { for (let i = 0; i < n; i++) G.tick(); return G; };
export function until(G, f, max = 20000) { for (let i = 0; i < max; i++) { if (f(G.S)) return i; G.tick(); } throw new Error('zaman aşımı'); }
export function ok(r) { if (!r.ok) throw new Error('komut reddedildi: ' + r.err); return r; }
export function err(r, e) { if (r.ok) throw new Error('komut reddedilmeliydi: ' + e); if (e && r.err !== e) throw new Error(`beklenen ${e}, gelen ${r.err}`); return r; }
export function give(G, bag) { for (const [k, v] of Object.entries(bag)) G.S.pantry[k] = (G.S.pantry[k] || 0) + v; return G; }
export function allStations(G) { // R5 mutfağı: her istasyon gerçek yerleştirme komutuyla
  const S = G.S; for (const fid of ['prep', 'oven', 'grill', 'drinks']) { if (S.furn.some((f) => f.fid === fid)) continue; S.depot[fid] = 1; if (!place(G, fid)) throw new Error('yer yok ' + fid); } return G;
}
export function place(G, fid) { for (let y = 0; y < 30; y++) for (let x = 0; x < 40; x++) { if (FURNITURE[fid].kind === 'station' && y > 9) continue; const r = G.cmd('place', { fid, x, y, rot: 0 }); if (r.ok) return r.uid; } return null; }
export function onBar(G, recipeId, n = 4) { const r = RECIPES[recipeId]; G.S.bar.slots.push({ recipeId, total: n, reserved: 0, credits: 0, cost: r.cost * n * 250, open: true }); return G; }
export function openDoors(G) { at(G, 'door_sign'); ok(G.cmd('setOpen', { open: true })); return G; }
export function guestTo(G, state) { // ilk müşteriyi istenen duruma kadar gerçek komutlarla götürür
  const order = ['WAIT_ENTRANCE', 'WAIT_FOOD', 'EATING', 'BILL_READY', 'PAID']; until(G, (S) => S.customers.some((c) => c.state === 'WAIT_ENTRANCE' && c.map === 'inn' && !c.dest)); const c = G.S.customers.find((q) => q.state === 'WAIT_ENTRANCE' && q.map === 'inn'), id = c.id, cur = () => G.S.customers.find((q) => q.id === id);
  if (state === order[0]) return cur(); at(G, id); ok(G.cmd('seat', { customerId: id })); until(G, () => cur().state === 'WAIT_FOOD'); if (state === 'WAIT_FOOD') return cur();
  at(G, 'bar'); while (cur().order.lines.some((l) => l.status === 'RESERVED')) ok(G.cmd('pickup', { lineId: cur().order.lines.find((l) => l.status === 'RESERVED').id })); if (state === 'TRAY') return cur();
  at(G, id); ok(G.cmd('serve', { customerId: id })); if (state === 'EATING') return cur(); until(G, () => cur().state === 'BILL_READY'); if (state === 'BILL_READY') return cur();
  ok(G.cmd('pay', { customerId: id })); return cur();
}
