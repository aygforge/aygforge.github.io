// Bağlamsal eylemler: bir hedef için sıralı fiiller. Klavye, dokunma ve fare aynı listeyi kullanır.
import { getMap, gardenCell } from '../world/maps.js';
import { RECIPES, STATIONS, FURNITURE, CROPS, SEED_IDS } from '../content/data.js';
import { waitingLines, freeSeats } from '../domain/service.js';
import { treeReady, gatherReady, fishLeft } from '../domain/nature.js';
import { cropReady, furnSize } from '../domain/state.js';
import { pendingStory } from '../domain/progress.js';
import { t } from '../i18n/index.js';

const A = (label, icon, run, o = {}) => ({ label, icon, run, w: 0, ...o });
export function seedToPlant(S) { const b = S.player.bag; if (b[S.player.seed] > 0) return S.player.seed; return SEED_IDS.find((s) => b[s] > 0) || null; }

export function actionsFor(app, id) {
  const G = app.game, S = G.S, P = S.player, c = (n, a, after) => () => app.cmd(n, a, after), open = (p, a) => () => app.open(p, a), hands = !!(P.batch || P.tray.length);
  const cu = S.customers.find((x) => x.id === id);
  if (cu) {
    const mine = P.tray.some((q) => q.customerId === id);
    if (cu.state === 'WAIT_ENTRANCE') return [A(t('act.seat'), 'ui:seat', () => app.startSeat(id), { w: 6 })];
    if (mine) return [A(t('act.serve'), 'ui:tray', c('serve', { customerId: id }), { w: 9 }), A(t('act.info'), 'ui:info', open('customer', id))];
    if (cu.state === 'BILL_READY') return [A(t('act.pay'), 'ui:pay', c('pay', { customerId: id }), { w: 8 }), A(t('act.info'), 'ui:info', open('customer', id))];
    if (cu.regular && pendingStory(S, cu.regular) && ['EATING', 'PAID'].includes(cu.state)) return [A(t('act.talk'), 'ui:talk', open('story', cu.regular), { w: 3 })];
    if (['WAIT_MENU', 'WAIT_FOOD', 'ORDER_RESERVED', 'EATING'].includes(cu.state)) return [A(t('act.info'), 'ui:info', open('customer', id), { w: cu.state === 'WAIT_MENU' ? 2 : -4 })];
    return [];
  }
  if (id.startsWith('garden:')) {
    const i = +id.slice(7), g = S.garden.cells[i]; if (!g || i >= S.garden.size) return [];
    if (hands) return [];
    if (!g.s) return [A(t('act.till'), 'ui:hoe', c('till', { i }), { w: -1 })];
    if (!g.c) { const s = seedToPlant(S); return s ? [A(t('act.plant', t('item.' + CROPS[s.slice(0, -5)].harvestItemId)), 'item:' + s, c('plant', { i, crop: s.slice(0, -5) }), { w: 1 }), A(t('act.seeds'), 'ui:seedbag', open('seeds'))] : [A(t('act.seeds'), 'ui:seedbag', open('seeds'), { w: -3 })]; }
    if (cropReady(g)) return [A(t('act.harvest'), 'ui:sickle', c('harvest', { i }), { w: 4 })];
    if (!g.w) return [A(t('act.water'), 'ui:water', c('water', { i }), { w: 2 })];
    return [];
  }
  const f = S.furn.find((x) => x.uid === id);
  if (f) {
    if (STATIONS[f.fid]) {
      const panel = A(t('act.cook'), 'ui:cook', open('station', id));
      if (P.batch) return !f.job && STATIONS[f.fid].type === RECIPES[P.batch.recipeId].stationId ? [A(t('act.putBack'), 'ui:undo', c('returnBatch', { uid: id }), { w: -3 })] : [];
      if (f.job && f.job.done) return [A(t('act.take'), 'ui:pick', c('takeBatch', { uid: id }), { w: 7 }), panel];
      return [{ ...panel, w: f.job ? -2 : 1, label: f.job ? t('act.cooking') : t('act.cook') }];
    }
    if (f.fid === 'workbench') return [A(t('act.craft'), 'ui:hammer', open('craft'))];
    if (f.fid === 'service_shelf') return P.batch ? [A(t('act.shelve'), 'ui:pantry', c('returnBatch', { uid: id }), { w: -1 })] : [A(t('act.shelf'), 'ui:pantry', open('shelf', id), { w: S.shelf.length ? 1 : -3 })];
    if (f.fid === 'hearth') return [A(S.hearthOn ? t('act.hearthOff') : t('act.hearthOn'), 'ui:fuel', c('toggleHearth'), { w: -4 })];
    return [];
  }
  switch (id) {
    case 'door_sign': case 'open_sign': return [A(S.open ? t('act.closeShop') : t('act.openShop'), S.open ? 'ui:closed' : 'ui:open', () => app.toggleOpen(), { w: 0 })];
    case 'pantry': return [A(t('act.pantry'), 'ui:pantry', open('pantry'))];
    case 'bar': {
      const menu = A(t('act.bar'), 'ui:menu', open('bar'));
      if (P.batch) return [A(t('act.pour'), 'ui:box_hands', c('placeBatch'), { w: 9 }), menu];
      const w = waitingLines(S).find((o) => !o.l.lock);
      if (w && P.tray.length < S.trayCap) return [A(t('act.plate', t('recipe.' + w.l.recipeId)), 'ui:tray', c('pickup', {}), { w: 5 }), menu];
      return [menu];
    }
    case 'bed': return [A(t('act.sleep'), 'ui:sleep', open('sleep'), { w: 1 })];
    case 'mailbox': return [A(t('act.mail'), 'ui:mail', open('mail'), { w: 1 })];
    case 'delivery_crate': { const n = Object.keys(S.crate).length + Object.keys(S.crateFurn).length; return n ? [A(t('act.crate'), 'ui:crate', c('takeCrate'), { w: 3 }), A(t('act.look'), 'ui:info', open('crate'))] : [A(t('act.crateEmpty'), 'ui:crate', open('crate'), { w: -5 })]; }
    case 'branch_pile': return S.branchDay === S.day || hands ? [] : [A(t('act.branch'), 'item:wood', c('branch'), { w: 1 })];
    case 'notice_board': return [A(t('act.board'), 'ui:quests', open('book', 'quests'))];
    case 'stall_food': return [A(t('act.shop'), 'ui:shop', open('shop', 'food'))];
    case 'fish_market': return [A(t('act.fishShop'), 'ui:shop', open('shop', 'fish'))];
    case 'atelier': return [A(t('act.atelier'), 'ui:furniture', open('shop', 'decor'))];
  }
  const p = getMap(P.map, S).points.find((q) => q.id === id);
  if (p && !hands) {
    if (p.t === 'tree') return treeReady(S, id) ? [A(t('act.chop'), 'ui:axe', c('chop', { id }), { w: 1 })] : [];
    if (p.t === 'gather') return gatherReady(S, id) ? [A(t('act.gather', t('item.' + p.item)), 'item:' + p.item, c('gather', { id }), { w: 1 })] : [];
    if (p.t === 'fish') return fishLeft(S, id) > 0 ? [A(t('act.fish'), 'ui:rod', c('cast', { id }), { w: 1 })] : [];
  }
  return [];
}
const INTERACT = new Set(['door_sign', 'open_sign', 'pantry', 'bar', 'bed', 'mailbox', 'delivery_crate', 'notice_board', 'stall_food', 'fish_market', 'atelier']);
export function targetIds(S) {
  const P = S.player, m = getMap(P.map, S), out = [];
  for (const c of S.customers) if (c.map === P.map) out.push(c.id);
  for (const p of m.props) if (INTERACT.has(p.t)) out.push(p.t);
  for (const p of m.points) out.push(p.id);
  if (P.map === 'inn') for (const f of S.furn) if (STATIONS[f.fid] || ['workbench', 'service_shelf', 'hearth'].includes(f.fid)) out.push(f.uid);
  if (P.map === 'homestead') for (let i = 0; i < S.garden.size; i++) out.push('garden:' + i);
  return out;
}
// Yakındaki en uygun hedef: yön + uzaklık + iş önceliği
export function pickTarget(app) {
  const G = app.game, S = G.S, P = S.player, d = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] }[P.dir]; let best = null, bs = 1e9;
  if (S.fishing.cast) return { id: S.fishing.cast.id, rect: G.targetRect(S.fishing.cast.id), acts: [A(t('act.reel'), 'ui:rod', () => app.cmd('reel'))] };
  for (const id of targetIds(S)) {
    const cu = id[0] === 'c' && S.customers.some((c) => c.id === id && c.state === 'WAIT_ENTRANCE'), fish = /^f[rh]\d$/.test(id);
    if (!G.near(id, cu || fish ? 26 : 15)) continue;
    const r = G.targetRect(id), cx = Math.max(r[0], Math.min(P.x, r[0] + r[2])) - P.x, cy = Math.max(r[1], Math.min(P.y - 3, r[1] + r[3])) - (P.y - 3), dist = Math.hypot(cx, cy), mx = r[0] + r[2] / 2 - P.x, my = r[1] + r[3] / 2 - P.y + 3, ml = Math.hypot(mx, my) || 1, face = (mx * d[0] + my * d[1]) / ml;
    const acts = actionsFor(app, id); if (!acts.length) continue;
    const s = dist - face * 9 - acts[0].w * 2.4 + (id.startsWith('garden:') ? Math.hypot(mx, my) * 0.35 : 0);
    if (s < bs) { bs = s; best = { id, rect: r, acts }; }
  }
  return best;
}
// Dünya noktasındaki hedef (dokunma/tık). Sprite yüksekliği için yukarı doğru pay bırakılır.
export function hitTarget(app, wx, wy) {
  const G = app.game, S = G.S; let best = null, bs = 1e9;
  for (const id of targetIds(S)) {
    const r = G.targetRect(id); if (!r) continue;
    const person = S.customers.some((c) => c.id === id), up = person ? 34 : id.startsWith('garden:') ? 2 : /^(ht|wt)\d|^wa/.test(id) ? 40 : 20, pad = person ? 4 : id.startsWith('garden:') ? 0 : 3;
    if (wx < r[0] - pad || wx > r[0] + r[2] + pad || wy < r[1] - up || wy > r[1] + r[3] + pad) continue;
    if (!actionsFor(app, id).length) continue;
    const s = Math.hypot(wx - r[0] - r[2] / 2, (wy - r[1] - r[3] / 2) * 0.7) - (person ? 14 : 0); if (s < bs) { bs = s; best = id; }
  }
  return best;
}
export { freeSeats, gardenCell, FURNITURE, furnSize };
