// İstasyon, bar/servis ve müşteri panelleri.
import { h, pic, btn, meter, tag, note, need, t } from '../dom.js';
import { confirmBox } from '../modal.js';
import { RECIPES, STATIONS, PROFILES, REGULARS, BAR_LEVELS } from '../../content/data.js';
import { recipeUnlocked, priceOf, slotFree, kitchenStock, barSpec } from '../../domain/state.js';
import { cookCheck, cookTicksFor } from '../../domain/kitchen.js';
import { missingFor } from '../../domain/economy.js';
import { waitingLines } from '../../domain/service.js';
import { custName } from '../hud.js';

export const lockText = (r) => (r.unlock.minPaid ? t('lock.paid', r.unlock.minPaid) : t('lock.rank', r.unlock.rank));
export const tagText = (id) => t('tag.' + id);
const sec = (ticks) => t('sec', Math.round(ticks / 20));

export const station = (app, uid) => ({
  id: 'station', icon: 'ui:cook', wide: true, title: () => { const f = app.game.S.furn.find((q) => q.uid === uid); return t('furn.' + f.fid); }, state: { all: false },
  body(m) {
    const G = app.game, S = G.S, f = S.furn.find((q) => q.uid === uid), d = STATIONS[f.fid], all = Object.values(RECIPES).filter((r) => r.stationId === d.type);
    const ready = (r) => recipeUnlocked(S, r.id) && !missingFor(S, r.id).length, rank = (r) => (recipeUnlocked(S, r.id) ? (ready(r) ? 0 : 1) : 2), list = all.filter((r) => m.state.all || recipeUnlocked(S, r.id)).sort((a, b) => rank(a) - rank(b));
    const sel = list.find((r) => r.id === m.state.sel) || list[0]; m.state.sel = sel && sel.id;
    const wood = kitchenStock(S, 'wood'), fuel = d.fuelCap ? h('div', { class: 'fuel' }, pic('ui:fuel', 28), h('div', { class: 'grow' }, h('span', {}, t('station.fuel', f.fuel, d.fuelCap)), meter(f.fuel / d.fuelCap, 'fire'), h('span', { class: 'muted' }, t('station.wood', wood))), btn('+1', { key: 'f1', disabled: !wood || f.fuel >= d.fuelCap, on: () => app.cmd('addFuel', { uid, n: 1 }, () => m.refresh()) }), btn(t('station.fill'), { key: 'ff', disabled: !wood || f.fuel >= d.fuelCap, on: () => app.cmd('addFuel', { uid, n: d.fuelCap }, () => m.refresh()) })) : note(t('station.noFuel'));
    const job = f.job ? h('div', { class: 'job' }, pic('dish:' + f.job.recipeId, 48), h('div', { class: 'grow' }, h('b', {}, t('recipe.' + f.job.recipeId)), f.job.done ? tag(t('station.done', f.job.qty), 'good', 'ui:check') : [meter(1 - f.job.left / f.job.total), h('span', { class: 'muted' }, t('station.left', Math.ceil(f.job.left / 20)))]), f.job.done ? btn(t('act.take'), { icon: 'ui:pick', tone: 'green', key: 'take', on: () => app.cmd('takeBatch', { uid }, () => m.close()) }) : null) : null;
    let det = null;
    if (sel) {
      const r = sel, un = recipeUnlocked(S, r.id), e = cookCheck(S, f, r.id), b = S.bar.slots.find((x) => x.recipeId === r.id);
      det = h('div', { class: 'side' }, h('div', { class: 'big' }, pic('dish:' + r.id, 72), h('h3', {}, t('recipe.' + r.id)), h('div', { class: 'tags' }, tag(t('role.meal.' + r.role)), r.tags.filter((x) => ['warm', 'fresh', 'soup', 'stew', 'vegetable', 'hearty', 'light', 'fish', 'tea', 'fruit', 'sweet', 'mushroom', 'dough'].includes(x)).map((x) => tag(tagText(x))))), h('p', {}, t('recipe.' + r.id + '.d')),
        h('div', { class: 'needs' }, r.ingredients.map((i) => h('div', { class: 'needrow ' + (kitchenStock(S, i.itemId) >= i.qty ? 'ok' : 'miss') }, pic('item:' + i.itemId, 26), h('span', { class: 'grow' }, t('item.' + i.itemId)), h('b', {}, `${kitchenStock(S, i.itemId)} / ${i.qty}`), pic(kitchenStock(S, i.itemId) >= i.qty ? 'ui:check' : 'ui:warn', 18))), r.fuelUnits ? h('div', { class: 'needrow ' + (f.fuel >= r.fuelUnits ? 'ok' : 'miss') }, pic('ui:fuel', 26), h('span', { class: 'grow' }, t('station.fuelNeed')), h('b', {}, `${f.fuel} / ${r.fuelUnits}`), pic(f.fuel >= r.fuelUnits ? 'ui:check' : 'ui:warn', 18)) : null),
        h('dl', { class: 'facts' }, h('dt', {}, t('station.time')), h('dd', {}, sec(cookTicksFor(f, r))), h('dt', {}, t('station.batch')), h('dd', {}, t('portions', r.portions)), h('dt', {}, t('station.price')), h('dd', {}, priceOf(S, r.id) + ' G'), h('dt', {}, t('station.onBar')), h('dd', {}, String(b ? slotFree(b) : 0))),
        btn(un ? t('station.cook') : lockText(r), { icon: un ? 'ui:cook' : 'ui:lock', tone: 'green', cls: 'wide', disabled: !un || !!f.job || missingFor(S, r.id).length > 0 || (e && e !== 'err.fuel'), key: 'cook', on: () => { if (cookCheck(S, f, r.id) === 'err.fuel' && wood) { const q = app.cmd('addFuel', { uid, n: r.fuelUnits - f.fuel }); if (!q.ok) return; } app.cmd('cook', { uid, recipeId: r.id }, () => m.close()); } }), un && !f.job && e === 'err.fuel' && wood ? note(t('station.autoFuel')) : null, un && e && !f.job && e !== 'err.fuel' ? note(t(e), 'bad', 'ui:warn') : null);
    }
    return [job, h('div', { class: 'two' }, h('div', {}, fuel, h('div', { class: 'grid dishes', data: { scroll: 'dishes' } }, list.map((r) => h('button', { type: 'button', class: `slot dish ${r.id === (sel && sel.id) ? 'sel' : ''} ${rank(r) ? 'dim' : ''}`, data: { key: 'd-' + r.id }, title: t('recipe.' + r.id), 'aria-label': t('recipe.' + r.id), onclick: () => { m.state.sel = r.id; m.refresh(); } }, pic('dish:' + r.id, 38), rank(r) === 2 ? pic('ui:lock', 18, 'lk') : rank(r) === 0 ? pic('ui:check', 16, 'lk') : null))), btn(m.state.all ? t('station.hideLocked') : t('station.showAll', all.length), { key: 'all', on: () => { m.state.all = !m.state.all; m.refresh(); } })), det)];
  },
});

export const bar = (app) => ({
  id: 'bar', icon: 'ui:menu', title: () => t('bar.title'), wide: true, state: { tab: 'menu' },
  tabs: () => [['menu', t('bar.menu'), 'ui:menu'], ['orders', t('bar.orders'), 'ui:orders', waitingLines(app.game.S).length > 0 || app.game.S.player.tray.length > 0]],
  body(m) {
    const G = app.game, S = G.S, P = S.player, near = G.near('bar'), go = near ? null : note(t('bar.far'), '', 'ui:warn');
    if (m.state.tab === 'menu') {
      const spec = barSpec(S);
      return [go, P.batch ? h('div', { class: 'job' }, pic('dish:' + P.batch.recipeId, 44), h('div', { class: 'grow' }, h('b', {}, t('recipe.' + P.batch.recipeId)), h('span', { class: 'muted' }, t('bar.holding', P.batch.qty))), btn(t('act.pour'), { icon: 'ui:box_hands', tone: 'green', disabled: !near, key: 'pour', on: () => app.cmd('placeBatch', {}, () => m.refresh()) })) : null,
        h('div', { class: 'cards' }, S.bar.slots.map((b) => { const sp = S.bar.special === b.recipeId; return h('div', { class: `card barslot ${b.open ? '' : 'closed'}` }, h('div', { class: 'row' }, pic('dish:' + b.recipeId, 44), h('div', { class: 'grow' }, h('b', {}, t('recipe.' + b.recipeId)), h('span', { class: 'muted' }, priceOf(S, b.recipeId) + ' G'), sp ? tag(t('bar.special'), 'gold', 'ui:special') : null)), h('div', { class: 'trio' }, h('span', {}, t('bar.total'), h('b', {}, `${b.total}/${spec.cap}`)), h('span', {}, t('bar.reserved'), h('b', {}, String(b.reserved))), h('span', {}, t('bar.free'), h('b', {}, String(slotFree(b))))), b.credits ? h('span', { class: 'muted' }, t('bar.credits', b.credits)) : null,
          h('div', { class: 'row wrap' }, btn(b.open ? t('bar.onMenu') : t('bar.offMenu'), { icon: b.open ? 'ui:open' : 'ui:closed', key: 'o' + b.recipeId, on: () => app.cmd('toggleMenu', { recipeId: b.recipeId }, () => m.refresh()) }), btn(sp ? t('bar.unspecial') : t('bar.makeSpecial'), { icon: 'ui:special', key: 'p' + b.recipeId, on: () => app.cmd('setSpecial', { recipeId: b.recipeId }, () => m.refresh()) }), btn(t('bar.donate'), { icon: 'ui:broom', disabled: !near || (slotFree(b) < 1 && b.total + b.credits > 0), key: 'e' + b.recipeId, on: () => { const back = () => app.open('bar'); confirmBox(app, { title: t('bar.donate'), text: t('bar.donateText', slotFree(b), t('recipe.' + b.recipeId)), yes: t('bar.donate'), icon: 'ui:broom', back, on: () => { app.cmd('emptySlot', { recipeId: b.recipeId }); back(); } }); } }))); }),
        Array.from({ length: Math.max(0, spec.slots - S.bar.slots.length) }, () => h('div', { class: 'card empty' }, pic('ui:plus', 28), h('span', { class: 'muted' }, t('bar.emptySlot'))))), S.bar.level < BAR_LEVELS.length - 1 ? h('p', { class: 'muted' }, t('bar.slots', S.bar.slots.length, spec.slots)) : null];
    }
    const w = waitingLines(S), full = P.tray.length >= S.trayCap;
    return [go, h('h3', {}, t('bar.tray', P.tray.length, S.trayCap)), P.tray.length ? h('ul', { class: 'list' }, P.tray.map((q) => { const c = S.customers.find((x) => x.id === q.customerId); return h('li', {}, pic('dish:' + q.recipeId, 36), h('div', { class: 'grow' }, h('b', {}, t('recipe.' + q.recipeId)), h('span', { class: 'muted' }, c ? t('bar.for', custName(c)) : t('bar.noOwner'))), btn(t('bar.back'), { icon: 'ui:undo', disabled: !near, key: 'r' + q.lineId, on: () => app.cmd('returnLine', { lineId: q.lineId }, () => m.refresh()) })); })) : h('p', { class: 'muted' }, t('bar.trayEmpty')),
      h('h3', {}, t('bar.waiting', w.length)), w.length ? h('ul', { class: 'list' }, w.map(({ c, l }) => h('li', {}, pic('char:' + (c.regular || c.profile) + ':' + (c.regular ? 0 : c.v), [32, 40]), pic('dish:' + l.recipeId, 36), h('div', { class: 'grow' }, h('b', {}, t('recipe.' + l.recipeId)), h('span', { class: 'muted' }, `${custName(c)} · ${t('bar.waited', Math.floor((S.tick - c.order.at) / 20))}`)), l.lock ? tag(t('bar.staffTakes'), '', 'ui:staff') : btn(t('bar.pick'), { icon: 'ui:tray', tone: 'green', disabled: !near || full || !!P.batch, key: 'k' + l.id, on: () => app.cmd('pickup', { lineId: l.id }, () => m.refresh()) })))) : h('p', { class: 'muted' }, t('bar.noneWaiting')), full ? note(t('err.trayFull'), '', 'ui:tray') : null];
  },
});

export const customer = (app, id) => ({
  id: 'customer', icon: 'ui:customers', title: () => { const c = app.game.S.customers.find((x) => x.id === id); return c ? custName(c) : t('hud.guest'); },
  body(m) {
    const S = app.game.S, c = S.customers.find((x) => x.id === id); if (!c) return note(t('cust.gone'));
    const pr = c.regular ? REGULARS[c.regular].favorite : PROFILES[c.profile].preferences, who = c.regular || c.profile;
    return h('div', { class: 'two' }, h('div', { class: 'big' }, c.regular ? pic('portrait:' + who, 128) : pic(`char:${who}:${c.v}`, [96, 120]), h('h3', {}, c.regular ? t('cust.regular') : t('profile.' + c.profile)), h('div', { class: 'tags' }, h('span', { class: 'muted' }, t('cust.likes')), pr.length ? pr.map((x) => tag(tagText(x))) : tag(t('cust.any')))),
      h('div', { class: 'side' }, h('p', { class: 'lead' }, t('cstate.' + c.state)), c.order ? h('ul', { class: 'list' }, c.order.lines.map((l) => h('li', {}, pic('dish:' + l.recipeId, 36), h('div', { class: 'grow' }, h('b', {}, t('recipe.' + l.recipeId)), h('span', { class: 'muted' }, t('line.' + l.status))), h('span', { class: 'price' }, l.price + ' G')))) : null, c.order && c.state === 'WAIT_FOOD' ? h('p', { class: 'muted' }, t('bar.waited', Math.floor((S.tick - c.order.at) / 20)) + ' · ' + t('cust.tipRule')) : null,
        c.state === 'WAIT_MENU' ? [note(t('cust.noMenu'), 'bad', 'ui:warn'), btn(t('cust.apologize'), { icon: 'ui:hearts', key: 'ap', on: () => app.cmd('apologize', { customerId: id }, () => m.close()) })] : null,
        ['ORDER_RESERVED', 'WAIT_FOOD'].includes(c.state) && !c.order.lines.some((l) => l.status === 'SERVED') ? btn(t('cust.cancel'), { icon: 'ui:close', key: 'ca', on: () => confirmBox(app, { title: t('cust.cancel'), text: t('cust.cancelText', custName(c)), yes: t('cust.cancel'), tone: 'red', back: () => app.open('customer', id), on: () => app.cmd('cancelOrder', { customerId: id }) }) }) : null));
  },
});
export { need };
