// Posta kataloğu ve kasaba/liman/atölye tezgâhları. Sepet yalnız onayla paraya dönüşür.
import { h, pic, btn, gold, tag, note, t } from '../dom.js';
import { confirmBox } from '../modal.js';
import { ITEMS, FURNITURE, RECIPES, SHOP_DAILY, BASE_ITEM_IDS, SEED_IDS, FURNITURE_IDS } from '../../content/data.js';
import { itemUnlocked, recipeUnlocked, hasStation, owned } from '../../domain/state.js';
import { cartTotal, shopPrice, furnShopPrice } from '../../domain/economy.js';
import { CAT_ICON, catOf, pending } from './stock.js';
import { fits, moved } from './furnshared.js';

const step = (m, box, id, d, max) => { const v = Math.max(0, Math.min(max, (box[id] || 0) + d)); if (v) box[id] = v; else delete box[id]; m.refresh(); };
function stepper(m, box, id, max = 99, big = true) {
  const q = box[id] || 0, B = (k, d, txt, dis) => h('button', { type: 'button', class: 'btn st', disabled: dis, data: { key: k + id }, 'aria-label': `${txt} ${t(ITEMS[id] ? 'item.' + id : 'furn.' + id)}`, onclick: () => step(m, box, id, d, max) }, txt);
  return h('div', { class: 'stepper' }, B('m', -1, '−', !q), h('input', { type: 'number', inputmode: 'numeric', min: 0, max, value: String(q), class: 'qty', 'aria-label': t('mail.qty'), data: { key: 'q' + id }, onchange: (e) => { const v = Math.max(0, Math.min(max, Math.floor(+e.target.value) || 0)); if (v) box[id] = v; else delete box[id]; m.refresh(); }, onfocus: (e) => e.target.select() }), B('p', 1, '+', q >= max), big ? B('x', 5, '+5', q >= max) : null);
}
function itemRow(m, S, id, box, price, max, note2) {
  const un = itemUnlocked(S, id);
  return h('li', { class: un ? '' : 'locked' }, pic('item:' + id, 34), h('div', { class: 'grow' }, h('b', {}, t('item.' + id)), h('span', { class: 'muted' }, un ? note2 || t('mail.have', owned(S, id)) : t('lock.rank', ITEMS[id].unlockRank))), h('span', { class: 'price' }, price + ' G'), un ? stepper(m, box, id, max) : pic('ui:lock', 24));
}
function furnRow(m, S, id, box, price) {
  const d = FURNITURE[id], un = S.rank >= d.unlockRank;
  return h('li', { class: un ? '' : 'locked' }, pic('furn:' + id, 38), h('div', { class: 'grow' }, h('b', {}, t('furn.' + id)), h('span', { class: 'muted' }, un ? fits(id) : t('lock.rank', d.unlockRank)), un ? h('span', { class: 'muted' }, moved(S, id)) : null), h('span', { class: 'price' }, price + ' G'), un ? stepper(m, box, id, 9, false) : pic('ui:lock', 24));
}
const lines = (c) => h('div', { class: 'mini' }, Object.entries(c.items).map(([id, q]) => h('span', { class: 'need' }, pic('item:' + id, 20), '×' + q)), Object.entries(c.furn).map(([id, q]) => h('span', { class: 'need' }, pic('furn:' + id, 20), '×' + q)));
const recipeAdd = (S, m, box) => h('ul', { class: 'list' }, Object.values(RECIPES).filter((r) => recipeUnlocked(S, r.id) && hasStation(S, r.stationId) && r.ingredients.every((i) => itemUnlocked(S, i.itemId))).map((r) => h('li', {}, pic('dish:' + r.id, 34), h('div', { class: 'grow' }, h('b', {}, t('recipe.' + r.id)), h('div', { class: 'mini' }, r.ingredients.map((i) => h('span', { class: 'need' }, pic('item:' + i.itemId, 20), '×' + i.qty)), r.fuelUnits ? h('span', { class: 'need' }, pic('item:wood', 20), '×' + r.fuelUnits) : null)), h('span', { class: 'price' }, r.cost + ' G'), btn(t('mail.addBatch'), { key: 'ab' + r.id, on: () => { for (const i of [...r.ingredients, ...(r.fuelUnits ? [{ itemId: 'wood', qty: r.fuelUnits }] : [])]) box[i.itemId] = Math.min(99, (box[i.itemId] || 0) + i.qty); m.refresh(); } }))));

export const mail = (app) => ({
  id: 'mail', icon: 'ui:mail', title: () => t('mail.title'), wide: true, state: { tab: 'recipes' }, head: () => gold(app.game.S.gold),
  tabs: () => [['recipes', t('mail.byRecipe')], ...['veg', 'meat', 'pantry', 'fresh', 'fish', 'seed'].map((c) => [c, t('cat.' + c)]), ['furn', t('cat.furn')], ['status', t('mail.status')]].map(([id, l]) => [id, l, CAT_ICON[id]]),
  body(m) {
    const S = app.game.S, c = app.cart, tab = m.state.tab;
    if (tab === 'status') return [h('h3', {}, t('mail.pending')), pending(S), note(t('mail.rule'))];
    if (tab === 'recipes') return [note(t('mail.recipeHint')), recipeAdd(S, m, c.items)];
    if (tab === 'furn') return [note(t('mail.furnHint')), h('ul', { class: 'list' }, FURNITURE_IDS.filter((f) => !FURNITURE[f].rewardOnly).sort((a, b) => FURNITURE[a].unlockRank - FURNITURE[b].unlockRank).map((id) => furnRow(m, S, id, c.furn, FURNITURE[id].price)))];
    const ids = (tab === 'seed' ? SEED_IDS : BASE_ITEM_IDS.filter((i) => catOf(i) === tab)).slice().sort((a, b) => ITEMS[a].unlockRank - ITEMS[b].unlockRank);
    return h('ul', { class: 'list' }, ids.map((id) => itemRow(m, S, id, c.items, ITEMS[id].buyPrice, 99)));
  },
  foot(m) {
    const S = app.game.S, c = app.cart, tot = cartTotal(c.items, c.furn), left = S.gold - tot;
    return [h('div', { class: 'sum grow' }, tot ? lines(c) : h('span', { class: 'muted' }, t('mail.emptyCart')), h('span', { class: left < 0 ? 'bad' : 'muted' }, tot ? t('mail.sum', tot, left, S.day + 1) : t('mail.next', S.day + 1))), tot ? btn(t('mail.clear'), { icon: 'ui:trash', key: 'clr', on: () => { app.cart = { items: {}, furn: {} }; m.refresh(); } }) : null,
      btn(t('mail.order'), { icon: 'ui:mail', tone: 'green', disabled: !tot || left < 0, key: 'go', on: () => confirmBox(app, { title: t('mail.confirm'), icon: 'ui:mail', text: t('mail.confirmText', tot, S.day + 1, left), yes: t('mail.order'), back: () => app.open('mail'), on: () => { const r = app.cmd('order', { items: c.items, furn: c.furn }); if (r.ok) app.cart = { items: {}, furn: {} }; else app.open('mail'); } }) })];
  },
});

export const shop = (app, kind) => ({
  id: 'shop', icon: 'ui:shop', title: () => t('shop.' + kind), wide: true, state: { tab: kind === 'food' ? 'veg' : kind, box: { items: {}, furn: {} } }, head: () => gold(app.game.S.gold),
  tabs: kind === 'food' ? () => ['veg', 'meat', 'pantry', 'fresh', 'seed'].map((c) => [c, t('cat.' + c), CAT_ICON[c]]) : null,
  body(m) {
    const S = app.game.S, tab = m.state.tab, b = m.state.box;
    if (kind === 'decor') return [note(t('shop.decorHint')), h('ul', { class: 'list' }, FURNITURE_IDS.filter((f) => !FURNITURE[f].rewardOnly).sort((x, y) => FURNITURE[x].unlockRank - FURNITURE[y].unlockRank).map((id) => furnRow(m, S, id, b.furn, furnShopPrice(id))))];
    const ids = (tab === 'seed' ? SEED_IDS : BASE_ITEM_IDS.filter((i) => catOf(i) === (kind === 'fish' ? 'fish' : tab)));
    return [note(t('shop.hint', SHOP_DAILY)), h('ul', { class: 'list' }, ids.map((id) => itemRow(m, S, id, b.items, shopPrice(id), SHOP_DAILY - (S.shop[id] || 0), t('shop.left', SHOP_DAILY - (S.shop[id] || 0), owned(S, id)))))];
  },
  foot(m) {
    const S = app.game.S, b = m.state.box, tot = Object.entries(b.items).reduce((s, [i, q]) => s + shopPrice(i) * q, 0) + Object.entries(b.furn).reduce((s, [i, q]) => s + furnShopPrice(i) * q, 0), left = S.gold - tot;
    return [h('div', { class: 'sum grow' }, tot ? lines(b) : h('span', { class: 'muted' }, t('mail.emptyCart')), tot ? h('span', { class: left < 0 ? 'bad' : 'muted' }, t('shop.sum', tot, left)) : null), btn(t('shop.buy'), { icon: 'ui:cart', tone: 'green', disabled: !tot || left < 0, key: 'go', on: () => { const st = m.state, again = () => { app.open('shop', kind); app.modals.top.state = st; app.modals.top.refresh(); }; confirmBox(app, { title: t('shop.confirm'), icon: 'ui:cart', text: t('shop.confirmText', tot, left), yes: t('shop.buy'), back: again, on: () => { const r = app.cmd('shopBuy', { shop: kind, items: b.items, furn: b.furn }); if (r.ok) st.box = { items: {}, furn: {} }; again(); } }); } })];
  },
});
export { tag };
