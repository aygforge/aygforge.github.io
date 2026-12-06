// Satchel (inventory) + battle-salvage + cache views. Pure view builders: every mutation goes
// through callbacks that dispatch GameController commands; the view re-renders from RunState.
import { h, onTap } from './dom.js';
import { t } from '../localization/i18n.js';
import { getMaterial, MATERIAL_TYPES, QUALITIES, STACK_LIMIT, inspect } from '../inventory/inventoryService.js';
import { renderMaterialIcon } from '../../assets/generators/materials.js';
import { cardEl } from './cardView.js';
import { getEnemyDef } from '../enemies/enemyRegistry.js';
import { equipmentBody } from './workshopView.js';

const iconCache = new Map();
export function materialIconUrl(matId, px = 64) {
  const key = `${matId}@${px}`;
  if (!iconCache.has(key)) {
    const m = getMaterial(matId);
    iconCache.set(key, renderMaterialIcon(m.type, m.quality, px).toDataURL());
  }
  return iconCache.get(key);
}

export const matName = (matId) => t(getMaterial(matId).locName);
export const qualityName = (q) => t(`quality.${q}`);

/** One material tile: icon + qty + quality badge (letter + frame pattern, never colour alone). */
export function matTile(matId, qty, { testid = null, cls = '' } = {}) {
  const m = getMaterial(matId);
  return h('div', { class: `mat-tile q-${m.quality} ${cls}`, 'data-testid': testid, 'data-mat': matId, 'data-qty': String(qty), title: `${matName(matId)} · ${qualityName(m.quality)} ×${qty}` },
    h('img', { src: materialIconUrl(matId), alt: '', draggable: 'false' }),
    h('span', { class: 'q-badge', 'aria-label': qualityName(m.quality) }, t(`quality.short.${m.quality}`)),
    h('b', { class: 'qty' }, `×${qty}`),
  );
}

export function bundleRow(bundle, testid, { labels = true } = {}) {
  return h('div', { class: 'bundle-row', 'data-testid': testid }, ...bundle.map((b) => h('div', { class: 'bundle-item' }, matTile(b.mat, b.qty, { testid: `${testid}-${b.mat}` }), labels ? h('small', {}, `${matName(b.mat)} · ${qualityName(getMaterial(b.mat).quality)}`) : null)));
}

/** Battle salvage, grouped by source: standard loot · broken-part loot · dismantled-part loot ·
 *  Precision Salvage (Pristine). Amounts are exactly the reward record's lines (never re-rolled).
 *  Optional summary: tracked recipe progress, newly craftable blueprints, found blueprints. */
export const LOOT_GROUPS = ['standard', 'broken', 'removed', 'pristine'];
export function lootGroup(l) {
  if (l.source !== 'part') return 'standard';
  return l.pristine ? 'pristine' : l.outcome === 'removed' ? 'removed' : 'broken';
}
export function lootBody(materials, { full = 0, summary = null } = {}) {
  const lineEl = (l, i) => {
    let src;
    if (!l.enemyDef) src = t(`loot.source.${l.source}`);
    else {
      const enemy = t(getEnemyDef(l.enemyDef).locName);
      src = l.source === 'body' ? `${enemy} · ${t('loot.body_kill')}` : t('loot.source.part', { enemy, part: t(`part.${l.partId}.name`), outcome: t(`loot.outcome.${l.pristine ? 'pristine' : l.outcome}`) });
    }
    return h('div', { class: `loot-line ${l.pristine ? 'pristine' : ''}`, 'data-testid': `loot-line-${i}`, 'data-group': lootGroup(l) }, h('span', { class: 'src' }, src), h('span', { class: 'items' }, ...l.items.map((it) => matTile(it.mat, it.qty, { cls: 'small' }))));
  };
  const lines = materials.lines || [];
  const groups = LOOT_GROUPS.map((g) => {
    const idx = lines.map((l, i) => [l, i]).filter(([l]) => lootGroup(l) === g);
    if (!idx.length) return null;
    return h('div', { class: `loot-group g-${g}`, 'data-testid': `loot-group-${g}` }, h('div', { class: 'loot-group-h' }, t(`loot.group.${g}`)), ...idx.map(([l, i]) => lineEl(l, i)));
  });
  const sum = summary ? h('div', { class: 'loot-summary', 'data-testid': 'loot-summary' },
    summary.tracked ? h('div', { class: `loot-tracked ${summary.tracked.after ? 'ready' : ''}`, 'data-testid': 'loot-tracked' }, t(summary.tracked.after ? 'loot.tracked_ready' : 'loot.tracked_progress', { name: summary.tracked.name, have: summary.tracked.have, need: summary.tracked.need })) : null,
    ...(summary.newCraftable || []).map((n) => h('div', { class: 'loot-new', 'data-testid': 'loot-new-craftable' }, t('loot.new_craftable', { name: n }))),
    ...(summary.blueprints || []).map((n) => h('div', { class: 'loot-new', 'data-testid': 'loot-blueprint' }, t('loot.blueprint_found', { name: n }))),
  ) : null;
  return [
    h('div', { class: 'loot-lines' }, ...groups.filter(Boolean)),
    h('div', { class: 'loot-total' }, bundleRow(materials.bundle, 'loot-bundle')),
    sum,
    full ? h('p', { class: 'status-line locked', 'data-testid': 'loot-full' }, `${t('inv.full', { n: full })} ${t('loot.full_hint', { n: full })}`) : null,
  ];
}

/**
 * Satchel body. state: {tab, type, quality, selected}. cb: {onDiscard(slot, qty), onClaim(id), rerender()}.
 */
export function inventoryBody(run, state, cb, { readonly }) {
  const inv = run.inventory;
  const info = inspect(inv);
  const tabs = h('div', { class: 'tabs', role: 'tablist' },
    ...['materials', 'equipment', 'deck'].map((k) => onTap(h('button', { class: `btn tab ${state.tab === k ? 'on' : ''}`, type: 'button', role: 'tab', 'data-testid': `inv-tab-${k}` }, t(`inv.tab.${k}`)), () => { state.tab = k; cb.rerender(); })));
  if (state.tab === 'equipment') return [tabs, h('div', { class: 'eq-body', 'data-testid': 'equipment-panel' }, ...equipmentBody(run, state, cb, { readonly }).filter(Boolean))];
  if (state.tab === 'deck') {
    return [tabs, h('p', { 'data-testid': 'deck-count' }, t('inv.deck_count', { n: run.deck.length })), h('div', { class: 'pile-grid', 'data-testid': 'deck-grid' }, ...run.deck.map((c) => cardEl(c)))];
  }
  const chip = (group, val, label) => onTap(h('button', { class: `btn chip-btn ${state[group] === val ? 'on' : ''}`, type: 'button', 'data-testid': `inv-filter-${group}-${val}` }, label), () => { state[group] = val; cb.rerender(); });
  const filters = h('div', { class: 'inv-filters' },
    h('span', { class: 'lbl' }, t('inv.filter.type')), chip('type', 'all', t('inv.filter.all')), ...MATERIAL_TYPES.map((ty) => chip('type', ty, t(`mat.${ty}.name`))),
    h('span', { class: 'lbl' }, t('inv.filter.quality')), chip('quality', 'all', t('inv.filter.all')), ...QUALITIES.map((q) => chip('quality', q, qualityName(q))),
  );
  const slots = inv.slots.map((s, i) => {
    if (!s) return h('div', { class: 'inv-slot empty', 'data-testid': `inv-slot-${i}`, 'data-empty': '1' }, h('span', {}, t('inv.empty_slot')));
    const m = getMaterial(s.mat);
    const hidden = (state.type !== 'all' && m.type !== state.type) || (state.quality !== 'all' && m.quality !== state.quality);
    const el = h('div', { class: `inv-slot ${state.selected === i ? 'sel' : ''} ${hidden ? 'filtered' : ''}`, 'data-testid': `inv-slot-${i}`, role: 'button' }, matTile(s.mat, s.qty));
    onTap(el, () => { state.selected = i; cb.rerender(); });
    return el;
  });
  let detail = h('p', { class: 'inv-hint' }, t('inv.select_hint'));
  const sel = state.selected !== null ? inv.slots[state.selected] : null;
  if (sel) {
    const m = getMaterial(sel.mat);
    const btn = (label, qty, test) => {
      const b = h('button', { class: 'btn danger', type: 'button', 'data-testid': test, disabled: readonly ? true : null }, label);
      if (!readonly) onTap(b, () => cb.onDiscard(state.selected, qty));
      return b;
    };
    detail = h('div', { class: 'inv-detail', 'data-testid': 'inv-detail' },
      h('b', {}, matName(sel.mat)),
      h('div', { class: `q-text q-${m.quality}` }, `${t('inv.quality_badge', { q: qualityName(m.quality) })} · ${t(`mat.${m.type}.name`)} · T${m.tier}`),
      h('p', {}, t(m.locDesc)),
      h('div', {}, t('inv.stack', { n: sel.qty, max: STACK_LIMIT })),
      readonly ? h('span', { class: 'status-line locked' }, t('inv.readonly')) : h('div', { class: 'row-btns' }, btn(t('inv.discard_one'), 1, 'btn-discard-one'), btn(t('inv.discard_all'), sel.qty, 'btn-discard-all')));
  }
  const pend = run.pendingLoot || [];
  const pendBox = h('div', { class: 'pending-box', 'data-testid': 'pending-loot' },
    h('h3', {}, `${t('inv.pending.title')} (${pend.length})`),
    ...(pend.length ? pend.map((p) => {
      const need = Math.max(0, cb.missing(p.bundle));
      const b = h('button', { class: 'btn primary', type: 'button', 'data-testid': `btn-claim-${p.id}`, disabled: readonly ? true : null }, t('inv.pending.claim'));
      if (!readonly) onTap(b, () => cb.onClaim(p.id));
      return h('div', { class: 'pending-entry', 'data-testid': `pending-${p.id}` }, bundleRow(p.bundle, `pending-bundle-${p.id}`), need ? h('small', { class: 'bad' }, t('inv.pending.needs', { n: need })) : null, b);
    }) : [h('p', {}, t('inv.pending.none'))]));
  tabs.append(h('span', { class: 'slot-counter', 'data-testid': 'inv-slot-counter' }, t('inv.slots', { used: info.used, cap: info.capacity })), readonly ? h('span', { class: 'status-line locked', 'data-testid': 'inv-readonly' }, t('inv.readonly')) : '');
  return [
    tabs,
    filters,
    h('div', { class: 'inv-main' }, h('div', { class: 'inv-grid', 'data-testid': 'inv-grid' }, ...slots), detail),
    pendBox,
  ];
}
