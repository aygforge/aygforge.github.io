// Çanta, kiler, teslimat sandığı, servis rafı, tohum seçimi.
import { h, pic, btn, tag, note, t } from '../dom.js';
import { ITEMS, SEED_IDS, CROPS, FURNITURE, RECIPES } from '../../content/data.js';
import { bagSlots, slotsUsed, itemUnlocked } from '../../domain/state.js';
import { SHELF_CAP } from '../../domain/kitchen.js';
import { seasonOf } from '../../core/util.js';

export const CATS = { veg: ['veg'], meat: ['meat', 'fuel'], pantry: ['pantry'], fresh: ['fruit', 'herb', 'forest'], fish: ['fish'], seed: ['seed'] };
export const CAT_ICON = { all: 'ui:basket', veg: 'item:carrot', meat: 'item:beef', pantry: 'item:wheat', fresh: 'item:apple', fish: 'item:trout', seed: 'ui:seedbag', furn: 'ui:furniture', recipes: 'ui:recipes', status: 'ui:crate' };
export const catOf = (id) => Object.keys(CATS).find((k) => CATS[k].includes(ITEMS[id].category));
export const chips = (list, cur, on, cls = '') => h('div', { class: 'chips ' + cls, data: { scroll: 'chips' } }, list.map(([id, label, ic]) => h('button', { type: 'button', class: 'chipb ' + (id === cur ? 'on' : ''), 'aria-pressed': String(id === cur), data: { key: 'chip-' + id }, title: label, onclick: () => on(id) }, ic ? pic(ic, 22) : null, h('span', {}, label))));
export function slot(id, qty, { on = null, sel = false, dim = false, key = null, art = null, label = null } = {}) {
  const name = label || t(ITEMS[id] ? 'item.' + id : 'furn.' + id);
  return h('button', { type: 'button', class: `slot ${sel ? 'sel' : ''} ${dim ? 'dim' : ''}`, title: name, 'aria-label': `${name} ${qty === null ? '' : '×' + qty}`, data: { key: key || 's-' + id }, onclick: on }, pic(art || (ITEMS[id] ? 'item:' : 'furn:') + id, 34), qty === null ? null : h('em', {}, String(qty)));
}
const stacks = (bag) => { const o = []; for (const [id, q] of Object.entries(bag).sort((a, b) => Object.keys(ITEMS).indexOf(a[0]) - Object.keys(ITEMS).indexOf(b[0]))) for (let r = q, k = 0; r > 0; r -= 99, k++) o.push([id, Math.min(99, r), k]); return o; };
const empties = (n) => Array.from({ length: Math.max(0, n) }, () => h('span', { class: 'slot empty', 'aria-hidden': 'true' }));
export const usesOf = (id) => Object.values(RECIPES).filter((r) => r.ingredients.some((i) => i.itemId === id));

export const bag = (app) => ({
  id: 'bag', icon: 'ui:bag', title: () => t('bag.title'),
  body(m) {
    const S = app.game.S, B = S.player.bag, st = stacks(B), cap = bagSlots(S), sel = m.state.sel && B[m.state.sel] ? m.state.sel : null, it = sel && ITEMS[sel];
    const tools = [['hoe', 'tool.hoe'], ['water', 'tool.water'], ['axe', 'tool.axe'], ['tray', 'tool.tray', S.trayCap]]; if (S.rank >= 3) tools.push(['rod', S.rod ? 'tool.rod2' : 'tool.rod']);
    return h('div', { class: 'two' },
      h('div', {}, h('p', { class: 'cap' }, t('bag.cap', slotsUsed(B), cap), slotsUsed(B) >= cap ? tag(t('bag.full'), 'bad', 'ui:warn') : null), h('div', { class: 'grid' }, st.map(([id, q, k]) => slot(id, q, { sel: id === sel, key: 's-' + id + k, on: () => { m.state.sel = id; m.refresh(); } })), empties(cap - st.length))),
      h('div', { class: 'side' }, sel ? [h('div', { class: 'big' }, pic('item:' + sel, 64), h('h3', {}, t('item.' + sel)), tag(t('cat.' + catOf(sel)))), h('p', {}, it.category === 'seed' ? t('item.seed.d') : t('item.' + sel + '.d')), h('p', { class: 'muted' }, t('bag.have', B[sel] || 0, S.pantry[sel] || 0)),
        it.category === 'seed' ? btn(S.player.seed === sel ? t('bag.seedOn') : t('bag.seedUse'), { icon: 'ui:seedbag', tone: 'green', disabled: S.player.seed === sel, key: 'seed', on: () => app.cmd('selectSeed', { seed: sel }, () => m.refresh()) }) : usesOf(sel).length ? h('div', { class: 'uses' }, usesOf(sel).slice(0, 8).map((r) => pic('dish:' + r.id, 28, '', t('recipe.' + r.id)))) : null] : [h('h3', {}, t('bag.tools')), h('ul', { class: 'tools' }, tools.map(([i, k, n]) => h('li', {}, pic('ui:' + i, 32), t(k, n)))), note(t('bag.hint'))]));
  },
});

export const pantry = (app) => ({
  id: 'pantry', icon: 'ui:pantry', title: () => t('pantry.title'), wide: true, state: { cat: 'all', step: 0 },
  body(m) {
    const S = app.game.S, step = m.state.step, ok = (id) => m.state.cat === 'all' || catOf(id) === m.state.cat, near = app.game.near('pantry');
    const mv = (cmd, id) => app.cmd(cmd, { id, qty: step || null }, () => m.refresh());
    const box = (title, bag2, cmd, cap, extra) => h('section', { class: 'store' }, h('p', { class: 'cap' }, h('b', {}, title), cap), h('div', { class: 'grid', data: { scroll: 'g-' + cmd } }, stacks(bag2).filter(([id]) => ok(id)).map(([id, q, k]) => slot(id, q, { key: cmd + id + k, on: () => mv(cmd, id) })), Object.keys(bag2).filter(ok).length ? null : h('p', { class: 'muted none' }, t('stock.none'))), extra);
    return [note(t('pantry.hint')), h('div', { class: 'row wrap' }, chips([['all', t('cat.all'), CAT_ICON.all], ...Object.keys(CATS).map((c) => [c, t('cat.' + c), CAT_ICON[c]])], m.state.cat, (c) => { m.state.cat = c; m.refresh(); }, 'iconic'), chips([[1, '1'], [10, '10'], [0, t('pantry.stack')]], step, (s) => { m.state.step = s; m.refresh(); })),
      h('div', { class: 'two even' }, box(t('bag.title'), S.player.bag, 'deposit', t('bag.cap', slotsUsed(S.player.bag), bagSlots(S))), box(t('pantry.shelf'), S.pantry, 'withdraw', t('pantry.kinds', Object.keys(S.pantry).length))), near ? null : note(t('err.far'), 'bad', 'ui:warn')];
  },
  foot: (m) => [btn(t('pantry.all'), { icon: 'ui:down', tone: 'green', key: 'all', on: () => app.cmd('deposit', {}, () => m.refresh()) })],
});

export const crate = (app) => ({
  id: 'crate', icon: 'ui:crate', title: () => t('crate.title'),
  body(m) {
    const S = app.game.S, it = Object.entries(S.crate), fu = Object.entries(S.crateFurn);
    return [it.length || fu.length ? h('div', { class: 'grid' }, it.map(([id, q]) => slot(id, q, { on: () => app.cmd('takeCrate', { id }, () => m.refresh()) })), fu.map(([id, q]) => slot(id, q, { on: () => app.toast(t('crate.furn'), 'ui:furniture') }))) : note(t('crate.empty')), pending(S)];
  },
  foot: (m) => { const S = app.game.S, n = Object.keys(S.crate).length + Object.keys(S.crateFurn).length; return [btn(t('crate.all'), { icon: 'ui:pick', tone: 'green', disabled: !n, key: 'all', on: () => app.cmd('takeCrate', {}, () => m.refresh()) })]; },
});
export function pending(S) {
  const l = S.orders.filter((o) => o.status !== 'claimed'); if (!l.length) return h('p', { class: 'muted' }, t('mail.noPending'));
  return h('ul', { class: 'list' }, l.map((o) => h('li', {}, pic(o.status === 'pending' ? 'ui:mail' : 'ui:crate', 28), h('div', { class: 'grow' }, h('b', {}, o.status === 'pending' ? t('mail.due', o.due) : t('mail.arrived')), h('div', { class: 'mini' }, Object.entries(o.items).map(([id, q]) => h('span', { class: 'need' }, pic('item:' + id, 20), '×' + q)), Object.entries(o.furn).map(([id, q]) => h('span', { class: 'need' }, pic('furn:' + id, 20), '×' + q)))), h('b', {}, o.total + ' G'))));
}

export const shelf = (app, uid) => ({
  id: 'shelf', icon: 'ui:pantry', title: () => t('furn.service_shelf'),
  body: (m) => { const S = app.game.S; return [note(t('shelf.hint', SHELF_CAP)), h('ul', { class: 'list' }, S.shelf.map((b, i) => h('li', {}, pic('dish:' + b.recipeId, 36), h('div', { class: 'grow' }, h('b', {}, t('recipe.' + b.recipeId)), h('span', { class: 'muted' }, t('portions', b.qty))), btn(t('act.take'), { icon: 'ui:pick', tone: 'green', key: 'st' + i, on: () => app.cmd('shelfTake', { uid, i }, () => m.close()) }))), Array.from({ length: SHELF_CAP - S.shelf.length }, () => h('li', { class: 'off' }, t('shelf.free'))))]; },
});

export const seeds = (app) => ({
  id: 'seeds', icon: 'ui:seedbag', title: () => t('seeds.title'),
  body(m) {
    const S = app.game.S, sea = seasonOf(S.day);
    return [note(t('seeds.hint')), h('div', { class: 'cards' }, SEED_IDS.map((id) => { const c = CROPS[ITEMS[id].cropId], n = S.player.bag[id] || 0, un = itemUnlocked(S, id); return h('button', { type: 'button', class: `card pick ${S.player.seed === id && n ? 'sel' : ''} ${un ? '' : 'locked'}`, disabled: !n, data: { key: id }, onclick: () => app.cmd('selectSeed', { seed: id }, () => m.close()) }, pic('crop:' + c.id, [32, 44]), h('div', { class: 'grow' }, h('b', {}, t('item.' + c.id)), h('span', { class: 'muted' }, un ? t('seeds.info', c.wateredNights, c.yield) : t('lock.rank', ITEMS[id].unlockRank)), c.seasonBonus === sea ? tag(t('seeds.bonus'), 'good', 'ui:s_' + sea) : null), h('b', { class: 'cnt' }, '×' + n)); }))];
  },
});
export { FURNITURE };
