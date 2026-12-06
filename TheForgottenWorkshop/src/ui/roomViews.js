// Non-combat room views (Safe Room, Event, Workshop) and the Storage Halls Complete summary.
// Pure view builders: every action is a callback that dispatches a GameController command; the
// numbers shown come from the same RoomService functions that resolve the choice.
import { h, onTap } from './dom.js';
import { t } from '../localization/i18n.js';
import { renderEventArt } from '../../assets/generators/events.js';
import { getEventDef, eventOptionPreview, safeState, restAmount } from '../rooms/roomService.js';
import { bundleRow, matName } from './inventoryView.js';
import { planAdd } from '../inventory/inventoryService.js';
import { fmtTime } from './format.js';

export function safeBody(run, roomId, onRest) {
  const s = safeState(run, roomId);
  const rest = h('button', { class: 'btn primary', type: 'button', 'data-testid': 'btn-rest', disabled: s.canRest ? null : true }, t('safe.rest', { n: s.canRest ? s.heal : restAmount(run) }));
  if (s.canRest) onTap(rest, onRest);
  return [
    h('p', {}, t('safe.text', { n: restAmount(run) })),
    h('p', { class: 'hp-line' }, `HP ${run.player.hp} / ${run.player.maxHp}`),
    s.used ? h('span', { class: 'status-line locked', 'data-testid': 'safe-used' }, t('safe.used'))
      : s.full ? h('span', { class: 'status-line locked', 'data-testid': 'safe-full' }, t('safe.full')) : null,
    h('div', { class: 'row-btns' }, rest),
  ];
}

/** Event view: illustration, text and every option with its exact cost / reward preview. */
export function eventBody(run, roomId, character, onChoose) {
  const rec = run.roomState[roomId];
  const def = getEventDef(rec.eventId);
  const art = renderEventArt(def.art, 480);
  art.className = 'event-art';
  art.setAttribute('data-testid', `event-art-${def.id}`);
  const opts = def.options.map((o) => {
    const pv = eventOptionPreview(run, roomId, o, character);
    const parts = [];
    if (pv.hpLoss) parts.push(h('span', { class: 'cost' }, t('event.cost.hp', { n: pv.hpLoss })));
    if (pv.heal) parts.push(h('span', { class: 'gain' }, t('event.gain.heal', { n: pv.heal })));
    if (pv.card) parts.push(h('span', { class: 'gain' }, t('event.gain.card', { card: t(`card.${pv.card}.name`) })));
    if (pv.materials.length) parts.push(bundleRow(pv.materials, `event-mats-${o.id}`));
    if (!parts.length) parts.push(h('span', { class: 'muted' }, t('event.nothing')));
    const fits = !pv.materials.length || planAdd(run.inventory, pv.materials).ok;
    const done = rec.state === 'resolved';
    const b = h('button', { class: `btn event-opt ${rec.choice === o.id ? 'chosen' : ''}`, type: 'button', 'data-testid': `event-opt-${o.id}`, disabled: done ? true : null },
      h('b', {}, t(`event.${def.id}.${o.id}`)), h('div', { class: 'preview' }, ...parts),
      !fits && !done ? h('small', { class: 'bad', 'data-testid': `event-opt-full-${o.id}` }, t('event.full', { n: planAdd(run.inventory, pv.materials).missingSlots })) : null);
    if (!done) onTap(b, () => onChoose(o.id));
    return b;
  });
  // landscape layout: illustration on the left, text + options on the right (scrolls on its own)
  return [h('div', { class: 'event-layout' },
    h('div', { class: 'event-left' }, art),
    h('div', { class: 'event-right' },
      h('p', { class: 'event-text' }, t(`event.${def.id}.text`)),
      rec.state === 'resolved' ? h('span', { class: 'status-line ok', 'data-testid': 'event-resolved' }, t('event.resolved', { choice: t(`event.${def.id}.${rec.choice}`) })) : null,
      rec.pending ? h('span', { class: 'status-line locked', 'data-testid': 'event-pending' }, t('event.pending')) : null,
      h('div', { class: 'event-opts' }, ...opts)))];
}

export function workshopBody(run, roomId) {
  const st = run.roomState[roomId] || { visits: 0 };
  const used = run.inventory.slots.filter(Boolean);
  return [
    h('p', {}, t('workshop.text')),
    h('span', { class: 'status-line locked', 'data-testid': 'workshop-locked' }, t('workshop.locked')),
    h('h3', {}, `${t('workshop.inventory')} · ${t('inv.slots', { used: used.length, cap: run.inventory.capacity })}`),
    used.length ? bundleRow(used.map((s) => ({ mat: s.mat, qty: s.qty })), 'workshop-inv') : h('p', { class: 'muted' }, t('workshop.empty')),
    h('small', { class: 'muted', 'data-testid': 'workshop-visits' }, t('workshop.visits', { n: st.visits })),
  ];
}

/** Storage Halls Complete: the biome summary (not the end of the game). */
export function completionBody(sum) {
  const row = (k, v, id) => [h('dt', {}, t(k)), h('dd', { 'data-testid': id || null }, v)];
  const mats = Object.entries(sum.materials).sort((a, b) => b[1] - a[1]).map(([m, q]) => `${matName(m)} ×${q}`).join(', ') || t('complete.none');
  const cards = sum.cardsTaken.length ? sum.cardsTaken.map((c) => t(`card.${c}.name`)).join(', ') : t('complete.none');
  return [
    h('p', { class: 'complete-sub' }, t('complete.sub')),
    h('dl', { class: 'kv complete-kv' },
      ...row('complete.character', t(`char.${sum.character}.name`)),
      ...(sum.showSeed ? row('summary.seed', sum.seed, 'complete-seed') : []),
      ...row('complete.time', fmtTime(sum.playtimeMs)),
      ...row('complete.turns', `${sum.turns} / ${sum.combatTurns}`),
      ...row('complete.normal', String(sum.combats.normal || 0), 'complete-normal'),
      ...row('complete.elite', String(sum.combats.elite || 0), 'complete-elite'),
      ...row('complete.boss', String(sum.combats.boss || 0), 'complete-boss'),
      ...row('complete.noncombat', String(sum.nonCombatResolved)),
      ...row('complete.tiles', String(sum.tilesVisited)),
      ...row('complete.broken', String(sum.parts.broken || 0)),
      ...row('complete.removed', String(sum.parts.removed || 0)),
      ...row('complete.materials', mats),
      ...row('complete.quality', `${sum.quality.damaged || 0} / ${sum.quality.intact || 0} / ${sum.quality.pristine || 0}`),
      ...row('complete.cards', cards),
      ...row('complete.deck', String(sum.deckSize)),
      ...row('complete.hp', `${sum.hp} / ${sum.maxHp}`),
    ),
    h('p', { class: 'muted', 'data-testid': 'complete-next' }, t('complete.next')),
  ];
}
