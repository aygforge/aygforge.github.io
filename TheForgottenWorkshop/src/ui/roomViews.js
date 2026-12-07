// Non-combat room views (Safe Room, Event, Workshop) and the Storage Halls Complete summary.
// Pure view builders: every action is a callback that dispatches a GameController command; the
// numbers shown come from the same RoomService functions that resolve the choice.
import { h, onTap } from './dom.js';
import { t, tb } from '../localization/i18n.js';
import { renderEventArt } from '../../assets/generators/events.js';
import { getEventDef, eventOptionPreview, safeState, restAmount } from '../rooms/roomService.js';
import { bundleRow, matName, bundleText } from './materialsView.js';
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
    if (pv.cost?.length) parts.push(h('span', { class: 'cost', 'data-testid': `event-cost-${o.id}` }, t('event.cost.materials', { list: bundleText(pv.cost) })));
    if (pv.hpLoss) parts.push(h('span', { class: 'cost' }, t('event.cost.hp', { n: pv.hpLoss })));
    if (pv.blueprint) parts.push(h('span', { class: 'gain' }, t('event.gain.blueprint')));
    if (pv.upgrade) parts.push(h('span', { class: 'gain' }, t('event.gain.upgrade', { card: t(`card.${pv.upgrade.defId}.name`) })));
    if (pv.heal) parts.push(h('span', { class: 'gain' }, t('event.gain.heal', { n: pv.heal })));
    if (pv.card) parts.push(h('span', { class: 'gain' }, t('event.gain.card', { card: t(`card.${pv.card}.name`) })));
    if (pv.materials.length) parts.push(bundleRow(pv.materials, `event-mats-${o.id}`));
    if (!parts.length) parts.push(h('span', { class: 'muted' }, t('event.nothing')));
    const done = rec.state === 'resolved';
    const off = !done && pv.disabled;
    if (off) parts.push(h('span', { class: 'why', 'data-testid': `event-why-${o.id}` }, t(`event.disabled.${pv.disabled.reason}`, { list: bundleText(pv.disabled.missing || []) })));
    const b = h('button', { class: `btn event-opt ${rec.choice === o.id ? 'chosen' : ''} ${off ? 'unavailable' : ''}`, type: 'button', 'data-testid': `event-opt-${o.id}`, 'data-disabled': off ? pv.disabled.reason : null, disabled: done || off ? true : null },
      h('b', {}, t(`event.${def.id}.${o.id}`)), h('div', { class: 'preview' }, ...parts));
    if (!done && !off) onTap(b, () => onChoose(o.id));
    return b;
  });
  // landscape layout: illustration on the left, text + options on the right (scrolls on its own)
  return [h('div', { class: 'event-layout' },
    h('div', { class: 'event-left' }, art),
    h('div', { class: 'event-right' },
      h('p', { class: 'event-text' }, t(`event.${def.id}.text`)),
      rec.state === 'resolved' ? h('span', { class: 'status-line ok', 'data-testid': 'event-resolved' }, t('event.resolved', { choice: t(`event.${def.id}.${rec.choice}`) })) : null,
      h('div', { class: 'event-opts' }, ...opts)))];
}

/** Storage Halls Complete: the biome summary (not the end of the game). */
export function completionBody(sum) {
  const row = (k, v, id) => [h('dt', {}, t(k)), h('dd', { 'data-testid': id || null }, v)];
  const mats = Object.entries(sum.materials).sort((a, b) => b[1] - a[1]).map(([m, q]) => `${matName(m)} ×${q}`).join(', ') || t('complete.none');
  const cards = sum.cardsTaken.length ? sum.cardsTaken.map((c) => t(`card.${c}.name`)).join(', ') : t('complete.none');
  return [
    h('p', { class: 'complete-sub' }, tb('complete.sub', sum.biome)),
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
      ...row('complete.disrupted', String(sum.mechanisms.disrupted || 0), 'complete-disrupted'),
      ...row('complete.disabled', String(sum.mechanisms.disabled || 0), 'complete-disabled'),
      ...row('complete.salvage', String(sum.salvage || 0)),
      ...row('complete.materials', mats),
      ...row('complete.blueprints', String(sum.blueprints || 0)),
      ...row('complete.cards', cards),
      ...row('complete.deck', String(sum.deckSize)),
      ...row('complete.hp', `${sum.hp} / ${sum.maxHp}`),
    ),
    h('p', { class: 'muted', 'data-testid': 'complete-next' }, tb('boss.transition.next', sum.biome)),
  ];
}
