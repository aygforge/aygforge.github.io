// Mobilya katalogu/depo, üretim tezgâhı, yatırımlar, personel.
import { h, pic, btn, gold, meter, tag, note, src, t } from '../dom.js';
import { confirmBox } from '../modal.js';
import { FURNITURE, FURNITURE_IDS, FUNCTIONAL_IDS, UPGRADES, STAFF, RECIPES, RANKS, EXPANSION_SEATS, BAR_LEVELS, GARDEN_LEVELS } from '../../content/data.js';
import { upgradeState, kitchenStock, recipeUnlocked, seatCap } from '../../domain/state.js';
import { ambienceParts, ambience } from '../../domain/progress.js';
import { activeSeats, allSeats } from '../../domain/service.js';
import { editBlocked } from '../../domain/placement.js';
import { staffOnDuty, planStock } from '../../domain/staff.js';
import { chips } from './stock.js';
import { fits, placedN, moved } from './furnshared.js';

export function furnTab(app, m) {
  const S = app.game.S, st = m.state, f = st.ff || 'depot', a = ambienceParts(S), blocked = S.player.map !== 'inn' ? 'furn.goInn' : editBlocked(S);
  const seats = allSeats(S), act = activeSeats(S).length;
  const list = f === 'depot' ? Object.keys(S.depot) : f === 'work' ? FUNCTIONAL_IDS : FURNITURE_IDS.filter((i) => !FUNCTIONAL_IDS.includes(i));
  return [h('div', { class: 'stats' }, h('div', { class: 'stat' }, pic('ui:ambience', 28), h('div', {}, h('b', {}, `${ambience(S)} / 100`), h('span', { class: 'muted' }, t('furn.amb')))), h('div', { class: 'stat' }, pic('ui:chair', 28), h('div', {}, h('b', {}, `${act} / ${seatCap(S)}`), h('span', { class: 'muted' }, t('furn.seats', seats.length)))),
    h('p', { class: 'muted grow' }, t('furn.ambParts', a.base, a.decor, a.kinds, a.hearth, a.veranda, a.season))),
  h('div', { class: 'row wrap' }, btn(t('furn.edit'), { icon: 'ui:edit', tone: 'green', disabled: !!blocked, key: 'edit', on: () => { m.close(); app.startEdit(); } }), blocked ? note(t(blocked), '', 'ui:info') : h('span', { class: 'muted' }, t('furn.editHint'))),
  chips([['depot', t('furn.depot'), 'ui:crate'], ['work', t('furn.work'), 'ui:hammer'], ['decor', t('furn.decor'), 'ui:ambience']], f, (x) => { st.ff = x; m.refresh(); }),
  f === 'depot' && !list.length ? note(t('furn.depotEmpty')) : null,
  h('div', { class: 'cards' }, list.map((id) => { const d = FURNITURE[id], un = S.rank >= d.unlockRank || d.rewardOnly; return h('div', { class: 'card ' + (un ? '' : 'locked') }, h('div', { class: 'row' }, pic('furn:' + id, 48), h('div', { class: 'grow' }, h('b', {}, t('furn.' + id)), h('span', { class: 'muted' }, fits(id)), h('span', { class: 'muted' }, un ? moved(S, id) : t('lock.rank', d.unlockRank)))), h('p', { class: 'small' }, t('furn.' + id + '.d')),
    h('div', { class: 'row wrap' }, d.rewardOnly ? tag(t('furn.reward'), 'gold', 'ui:chapter') : tag(d.price + ' G', '', 'ui:gold'), d.craft ? tag(t('furn.craft', d.craft.wood), '', 'ui:hammer') : null, S.depot[id] ? btn(t('furn.place'), { icon: 'ui:expand', tone: 'green', disabled: !!blocked, key: 'pl' + id, on: () => { m.close(); app.startPlace(id); } }) : null)); })),
  f !== 'depot' ? note(t('furn.buyHint')) : null];
}

export const craft = (app) => ({
  id: 'craft', icon: 'ui:hammer', title: () => t('craft.title'),
  body(m) {
    const S = app.game.S, wood = kitchenStock(S, 'wood');
    return [S.craft ? h('div', { class: 'job' }, pic('furn:' + S.craft.fid, 44), h('div', { class: 'grow' }, h('b', {}, t('furn.' + S.craft.fid)), meter(1 - S.craft.left / S.craft.total), h('span', { class: 'muted' }, t('station.left', Math.ceil(S.craft.left / 20))))) : note(t('craft.hint', wood)),
      h('ul', { class: 'list' }, FURNITURE_IDS.filter((i) => FURNITURE[i].craft).map((id) => { const d = FURNITURE[id], un = S.rank >= d.unlockRank; return h('li', { class: un ? '' : 'locked' }, pic('furn:' + id, 40), h('div', { class: 'grow' }, h('b', {}, t('furn.' + id)), h('span', { class: 'muted' }, un ? t('craft.cost', d.craft.wood, d.craft.sec) : t('lock.rank', d.unlockRank)), h('span', { class: 'muted' }, moved(S, id))), btn(t('act.craft'), { icon: 'ui:hammer', tone: 'green', disabled: !un || !!S.craft || wood < d.craft.wood, key: id, on: () => app.cmd('craft', { fid: id }, () => m.close()) })); }))];
  },
});

const upPics = (S, u) => {
  if (u.kind === 'expansion') return [pic('rest:' + (u.value - 1), [150, 78]), pic('rest:' + u.value, [150, 78])];
  const n = { bar: BAR_LEVELS, garden: GARDEN_LEVELS }[u.kind], v = u.value;
  const cell = (txt) => h('div', { class: 'upbox' }, pic('ui:upg_' + u.kind, 48), h('b', {}, txt));
  if (u.kind === 'bar') return [cell(t('upg.barv', n[v - 1].slots, n[v - 1].cap)), cell(t('upg.barv', n[v].slots, n[v].cap))];
  if (u.kind === 'garden') return [cell(t('upg.gardenv', n[v - 1])), cell(t('upg.gardenv', n[v]))];
  if (u.kind === 'tray') return [cell(t('upg.trayv', v - 1)), cell(t('upg.trayv', v))];
  return [cell(t('upg.rodv1')), cell(t('upg.rodv2'))];
};
export function upgradeTab(app, m) {
  const S = app.game.S;
  return [note(t('upg.hint')), h('div', { class: 'cards wide' }, Object.values(UPGRADES).map((u) => {
    const st = upgradeState(S, u.id), can = st === 'ready' && S.gold >= u.price, b = S.builds.find((x) => x.id === u.id);
    return h('div', { class: 'card up ' + st }, h('div', { class: 'row' }, h('b', { class: 'grow' }, t('upg.' + u.id)), st === 'owned' ? tag(t('upg.owned'), 'good', 'ui:check') : st === 'building' ? tag(t('upg.building', b.due), 'gold', 'ui:hammer') : gold(u.price)), h('div', { class: 'ba' }, upPics(S, u)[0], pic('ui:right', 24), upPics(S, u)[1]), h('p', { class: 'small' }, t('upg.' + u.id + '.d'), u.kind === 'expansion' ? ' ' + t('upg.seats', EXPANSION_SEATS[u.value], RANKS[u.unlockRank].seats) : ''),
      ['owned', 'building'].includes(st) ? null : h('div', { class: 'row wrap' }, st === 'rank' ? tag(t('lock.rank', u.unlockRank), 'bad', 'ui:lock') : st === 'needs' ? tag(t('err.needPrev'), 'bad', 'ui:lock') : S.gold < u.price ? tag(t('err.gold', u.price - S.gold), 'bad', 'ui:gold') : tag(u.nextDay ? t('upg.when', S.day + 1) : t('upg.now'), 'good', 'ui:clock'),
        btn(t('upg.buy'), { icon: 'ui:upgrades', tone: 'green', disabled: !can, key: u.id, on: () => confirmBox(app, { title: t('upg.' + u.id), icon: 'ui:upgrades', text: t(u.nextDay ? 'upg.confirmNext' : 'upg.confirm', u.price, S.gold - u.price, S.day + 1), yes: t('upg.buy'), back: () => app.open('book', 'upgrades'), on: () => { app.cmd('buyUpgrade', { id: u.id }); app.open('book', 'upgrades'); } }) })));
  }))];
}

export function staffTab(app, m) {
  const S = app.game.S, plan = S.cookPlan, set = (p) => app.cmd('cookPlan', { plan: p }, () => m.refresh());
  const cook = S.staff.teo_cook;
  return [note(t('staff.hint')), h('div', { class: 'cards wide' }, Object.values(STAFF).map((d) => {
    const w = S.staff[d.id], duty = staffOnDuty(S, d.id);
    return h('div', { class: 'card ' + (S.rank < d.rank ? 'locked' : '') }, h('div', { class: 'row' }, pic('portrait:' + d.id, 80), h('div', { class: 'grow' }, h('b', {}, t('staff.' + d.id)), h('span', { class: 'muted' }, t('role.' + d.role)), h('span', { class: 'muted' }, t('staff.wage', d.wage)), w ? tag(duty ? t('staff.on') : w.paidDay === S.day ? t('staff.paidOff') : t('staff.off'), duty ? 'good' : '', duty ? 'ui:check' : 'ui:clock') : null)), h('p', { class: 'small' }, t('staff.' + d.id + '.d')),
      !w ? (S.rank < d.rank ? tag(t('lock.rank', d.rank), 'bad', 'ui:lock') : btn(t('staff.hire', d.hire), { icon: 'ui:staff', tone: 'green', disabled: S.gold < d.hire, key: 'h' + d.id, on: () => confirmBox(app, { title: t('staff.' + d.id), icon: 'ui:staff', text: t('staff.hireText', d.hire, d.wage), yes: t('staff.hire', d.hire), back: () => app.open('book', 'staff'), on: () => { app.cmd('hire', { id: d.id }); app.open('book', 'staff'); } }) })) : [h('div', { class: 'row wrap' }, btn(duty ? t('staff.stop') : w.paidDay === S.day ? t('staff.resume') : t('staff.start', d.wage), { icon: 'ui:clock', tone: duty ? '' : 'green', disabled: !duty && w.paidDay !== S.day && S.gold < d.wage, key: 's' + d.id, on: () => app.cmd('shift', { id: d.id, on: !duty }, () => m.refresh()) }), toggle(t('staff.auto'), w.auto, (v) => app.cmd('autoShift', { id: d.id, on: v }, () => m.refresh()), 'au' + d.id))]);
  })), cook ? h('section', {}, h('h3', {}, t('staff.plan')), h('p', { class: 'muted' }, t('staff.planHint')), h('ul', { class: 'list' }, plan.map((p, i) => h('li', {}, pic('dish:' + p.recipeId, 36), h('div', { class: 'grow' }, h('b', {}, t('recipe.' + p.recipeId)), h('span', { class: 'muted' }, t('staff.planNow', planStock(S, p.recipeId), p.target))), h('div', { class: 'stepper' }, h('button', { type: 'button', class: 'btn st', disabled: p.target <= 4, data: { key: 'pm' + i }, 'aria-label': t('staff.less'), onclick: () => set(plan.map((q, k) => (k === i ? { ...q, target: q.target - 4 } : q))) }, '−'), h('b', { class: 'qty' }, String(p.target)), h('button', { type: 'button', class: 'btn st', disabled: p.target >= 40, data: { key: 'pp' + i }, 'aria-label': t('staff.more'), onclick: () => set(plan.map((q, k) => (k === i ? { ...q, target: q.target + 4 } : q))) }, '+')), btn('', { icon: 'ui:trash', title: t('staff.remove'), key: 'px' + i, on: () => set(plan.filter((_, k) => k !== i)) }))), plan.length < 3 ? h('li', {}, h('label', { class: 'grow' }, t('staff.addPlan'), h('select', { data: { key: 'add' }, onchange: (e) => { if (e.target.value) set([...plan, { recipeId: e.target.value, target: 8 }]); } }, h('option', { value: '' }, t('staff.choose')), Object.keys(RECIPES).filter((r) => recipeUnlocked(S, r) && !plan.some((p) => p.recipeId === r)).map((r) => h('option', { value: r }, t('recipe.' + r)))))) : null)) : null];
}
export function toggle(label, on, fn, key) { return h('button', { type: 'button', role: 'switch', 'aria-checked': String(!!on), class: 'switch ' + (on ? 'on' : ''), data: { key }, onclick: () => fn(!on) }, h('i', {}), h('span', {}, label)); }
export { src, placedN };
