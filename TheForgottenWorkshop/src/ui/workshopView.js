// Workshop runtime UI (Phase 06.1): three operations — Craft · Upgrade · Recycle. Pure view builder:
// it reads RunState + WorkshopService PREVIEWS only (never mutates); every action goes through the
// callbacks, which dispatch CMD.WORKSHOP on the GameController. Layout (landscape mobile):
//   [materials: six counters]
//   [tabs: Craft · Upgrade · Recycle]
//   [list | selected item: current vs new | cost + action]
// Equipment has three categories (Main Tool · Protection · Mechanism, one item each); single-use
// items go to the 3-slot Mechanism Belt. Replacing or recycling always asks for confirmation.
import { h, onTap } from './dom.js';
import { t } from '../localization/i18n.js';
import { cardEl } from './cardView.js';
import { renderWorkshopIcon } from '../../assets/generators/workshopIcons.js';
import { materialsStrip, matChip, bundleText } from './materialsView.js';
import { getProduct, productEffects, maxLevel, CATEGORIES } from '../workshop/workshopData.js';
import * as WS from '../workshop/workshopService.js';

export const WS_TABS = ['craft', 'upgrade', 'recycle'];

const iconUrls = new Map();
export function wsIconUrl(art, px = 96) {
  const k = `${art}@${px}`;
  if (!iconUrls.has(k)) { try { iconUrls.set(k, renderWorkshopIcon(art, px).toDataURL()); } catch { iconUrls.set(k, ''); } }
  return iconUrls.get(k);
}
const icon = (art, cls = '') => h('img', { class: `ws-icon ${cls}`, src: wsIconUrl(art), alt: '', draggable: 'false' });
export const productName = (def) => t(def.locName);

// ------------------------------------------------------------------ effect text (data-driven)
export function fxText(e) {
  const n = e.amount;
  const type = e.dmgType ? t(`dmgtype.${e.dmgType}`) : t('ws.fx.any');
  switch (e.kind) {
    case 'conditional': {
      const w = e.when;
      const when = w.helper !== undefined ? t('ws.when.helper')
        : w.mechanism !== undefined ? t(`ws.when.mechanism_${w.mechanism}`)
          : w.programMin !== undefined ? t('ws.when.program_min', { n: w.programMin })
            : t('ws.when.hp_below', { pct: Math.round(w.hpBelowPct * 100) });
      return `${when}: ${fxText(e.effect)}`;
    }
    case 'startStatus': return t('ws.fx.startStatus', { n, status: t(`status.${e.status}.name`) });
    case 'startHelper': return t('ws.fx.startHelper', { helper: t(`helper.${e.helper}.name`) });
    default: return t(`ws.fx.${e.kind}`, { n, type });
  }
}
export function useText(use) {
  return use.effects.map((e) => t(`ws.use.${e.op}`, { n: e.amount ?? e.stacks ?? e.turns ?? '', status: e.status ? t(`status.${e.status}.name`) : '' })).join(' · ');
}
const fxList = (effects, cls = '', testid = null) => h('ul', { class: `ws-fx ${cls}`, 'data-testid': testid }, ...(effects.length ? effects.map((e) => h('li', {}, fxText(e))) : [h('li', { class: 'dim' }, t('ws.fx.none'))]));
export const reasonText = (reason) => t(`ws.reason.${reason || 'unknown'}`);
const itemEffectsText = (it) => { const d = getProduct(it.defId); return d.use ? useText(d.use) : productEffects(d, it.level, it.branch).map(fxText).join(' · '); };
const lvText = (it, def) => (def.levels ? (it.level >= maxLevel(def) ? t('ws.level_max') : t('ws.level_n', { n: it.level + 1 })) : '');

// ------------------------------------------------------------------ shared blocks
/** Cost lines: have/need per material + the missing list (never hidden). */
function costBlock(run, pv, testid = 'ws-cost') {
  if (!pv?.cost) return null;
  return h('div', { class: 'ws-cost', 'data-testid': testid },
    h('div', { class: 'ws-h' }, t('ws.cost.title')),
    h('div', { class: 'ws-cost-chips' }, ...pv.cost.map((l) => matChip(l.material, run.materials[l.material] || 0, { need: l.qty, testid: `${testid}-${l.material}` }))),
    pv.missing?.length ? h('small', { class: 'bad', 'data-testid': `${testid}-missing` }, t('ws.missing', { items: bundleText(pv.missing) })) : null);
}
function actionBtn(label, testid, enabled, onClick, kind = 'primary') {
  const b = h('button', { class: `btn ${kind} ws-act`, type: 'button', 'data-testid': testid, disabled: enabled ? null : true }, label);
  if (enabled) onTap(b, onClick);
  return b;
}
const reasonLine = (pv) => (pv && !pv.ok && pv.reason && pv.reason !== 'insufficient' ? h('p', { class: 'status-line locked ws-reason', 'data-testid': 'ws-reason' }, reasonText(pv.reason)) : null);
function listItem(state, cb, key, { art, title, sub, badge, cls = '', testid }) {
  const el = h('div', { class: `ws-li ${state.sel === key ? 'sel' : ''} ${cls}`, role: 'button', 'data-testid': testid || `ws-li-${key}` },
    art ? icon(art, 'sm') : null,
    h('div', { class: 'ws-li-t' }, h('b', {}, title), sub ? h('small', {}, sub) : null),
    badge ? h('span', { class: `ws-badge ${badge.cls || ''}` }, badge.text) : null);
  onTap(el, () => cb.select(key));
  return el;
}
const sectionTitle = (txt) => h('div', { class: 'ws-sec' }, txt);
const empty = (txt) => h('p', { class: 'ws-empty' }, txt);
const head = (def, sub) => h('div', { class: 'ws-detail-head' }, icon(def.art, 'lg'), h('div', {}, h('h3', { class: 'ws-name' }, productName(def)), sub ? h('small', { class: 'dim' }, sub) : null));
const kindText = (def) => (def.kind === 'equipment' ? t(`cat.${def.category}`) : t('ws.kind.belt'));
function boundLine(gain, lose) {
  if (gain && lose && gain === lose) return h('small', { class: 'dim', 'data-testid': 'ws-bound' }, t('ws.bound_unchanged'));
  return h('div', { class: 'ws-bound', 'data-testid': 'ws-bound' },
    lose ? h('small', { class: 'bad' }, t('ws.bound_lose', { card: t(`card.${lose}.name`) })) : null,
    gain ? h('small', { class: 'ok' }, t('ws.bound_gain', { card: t(`card.${gain}.name`) })) : null,
    !gain && !lose ? h('small', { class: 'dim' }, t('ws.bound_unchanged')) : null);
}
/** Current item in the slot a new item would take (comparison before any replacement). */
function currentBlock(run, uid) {
  const it = uid ? run.workshop.items[uid] : null;
  if (!it) return h('small', { class: 'dim', 'data-testid': 'ws-current' }, t('ws.slot_empty'));
  const def = getProduct(it.defId);
  return h('div', { class: 'ws-current', 'data-testid': 'ws-current' }, h('div', { class: 'ws-h' }, t('ws.current_effect')),
    h('div', { class: 'ws-cmp-row' }, icon(def.art, 'xs'), h('b', {}, `${productName(def)} ${lvText(it, def)}`)),
    h('small', {}, itemEffectsText(it)));
}

// ------------------------------------------------------------------ CRAFT
function craftTab(run, state, cb) {
  const rows = WS.knownRecipes(run).map((rid) => ({ rid, pv: WS.craftPreview(run, rid) })).filter((x) => x.pv.product);
  const group = (filter) => rows.filter((x) => filter(x.pv.product)).sort((a, b) => Number(b.pv.affordable) - Number(a.pv.affordable) || a.pv.product.tier - b.pv.product.tier || productName(a.pv.product).localeCompare(productName(b.pv.product)));
  const li = ({ rid, pv }) => listItem(state, cb, rid, { art: pv.product.art, title: productName(pv.product), sub: kindText(pv.product), badge: pv.affordable ? { text: '✓', cls: 'ok' } : { text: '✕', cls: 'no' }, testid: `ws-recipe-${rid}` });
  const list = [];
  for (const c of CATEGORIES) { const g = group((p) => p.kind === 'equipment' && p.category === c); if (g.length) list.push(sectionTitle(t(`cat.${c}`)), ...g.map(li)); }
  const belt = group((p) => p.kind === 'belt');
  if (belt.length) list.push(sectionTitle(t('ws.belt')), ...belt.map(li));
  if (!rows.length) list.push(empty(t('ws.no_recipes')));
  const sel = rows.find((x) => x.rid === state.sel);
  if (!sel) return { list, detail: empty(t('ws.pick_recipe')), action: null };
  const pv = WS.craftPreview(run, sel.rid, { beltSlot: state.beltSlot ?? null });
  const def = pv.product;
  const w = run.workshop;
  const curUid = pv.place?.replaces || null;
  const curDef = curUid ? getProduct(w.items[curUid].defId) : null;
  const detail = [head(def, kindText(def)), h('p', { class: 'ws-desc' }, t(def.locDesc)),
    h('div', { class: 'ws-h' }, t('ws.new_effect')), def.use ? h('p', { 'data-testid': 'ws-use' }, `${useText(def.use)} · ${t('belt.cost', { n: def.use.cost || 0 })}`) : fxList(pv.effects, 'after', 'ws-new-fx'),
    def.kind === 'equipment' ? currentBlock(run, w.equipment[def.category]) : null,
    def.kind === 'equipment' ? boundLine(def.boundCard, curDef?.boundCard || null) : null,
    def.boundCard ? h('div', { class: 'ws-bound' }, cardEl({ uid: `bc_${def.id}`, defId: def.boundCard, upgrade: 0 })) : null];
  // Belt full: choose which Belt item would be recycled (explicit), or cancel.
  let slotPick = null;
  if (def.kind === 'belt' && pv.place.beltFull) {
    slotPick = h('div', {}, h('small', { class: 'dim' }, t('ws.replace_belt_text', { new: productName(def) })),
      h('div', { class: 'ws-slots', 'data-testid': 'ws-belt-slots' }, ...w.belt.map((u, i) => {
        const d = getProduct(w.items[u].defId);
        const el = h('div', { class: `ws-slot ${state.beltSlot === i ? 'sel' : ''}`, role: 'button', 'data-testid': `ws-belt-slot-${i}` }, icon(d.art, 'xs'), h('small', {}, productName(d)));
        onTap(el, () => { state.beltSlot = state.beltSlot === i ? null : i; cb.rerender(); });
        return el;
      })));
  }
  const replacing = !!pv.place?.replaces;
  const label = replacing ? t('ws.op.replace') : t('ws.op.craft');
  const action = [costBlock(run, pv), slotPick, reasonLine(pv),
    replacing ? h('small', { class: 'dim', 'data-testid': 'ws-refund' }, t('ws.replace_text', { new: productName(def), cat: kindText(def), old: productName(getProduct(w.items[pv.place.replaces].defId)), items: bundleText(pv.place.refund) || '—' })) : null,
    h('div', { class: 'ws-btns' },
      actionBtn(label, 'ws-btn-craft', pv.ok, () => (replacing ? cb.confirmReplace(sel.rid, pv) : cb.act('craft', { recipe: sel.rid, beltSlot: state.beltSlot ?? null }))),
      actionBtn(w.tracked === sel.rid ? t('ws.untrack') : t('ws.track'), 'ws-btn-track', true, () => cb.act('track', { id: w.tracked === sel.rid ? null : sel.rid }), ''))];
  return { list, detail, action };
}

// ------------------------------------------------------------------ UPGRADE (equipment + cards)
function upgradeTab(run, state, cb) {
  const w = run.workshop;
  const list = [sectionTitle(t('ws.equipment'))];
  for (const c of CATEGORIES) {
    const u = w.equipment[c];
    if (!u) { list.push(h('div', { class: 'ws-li empty', 'data-testid': `ws-eq-empty-${c}` }, h('div', { class: 'ws-li-t' }, h('b', {}, t(`cat.${c}`)), h('small', { class: 'dim' }, t('ws.slot_empty'))))); continue; }
    const it = w.items[u], def = getProduct(it.defId);
    const pv = WS.upgradePreview(run, u);
    list.push(listItem(state, cb, `eq:${u}`, { art: def.art, title: productName(def), sub: `${t(`cat.${c}`)} · ${lvText(it, def)}`, badge: pv.reason === 'max_level' ? { text: '★', cls: 'dim' } : pv.affordable ? { text: '✓', cls: 'ok' } : { text: '✕', cls: 'no' }, testid: `ws-up-${c}` }));
  }
  const cards = run.deck.map((c) => ({ c, pv: WS.cardUpgradePreview(run, c.uid) })).filter((x) => x.pv.ok || x.pv.reason === 'insufficient');
  list.push(sectionTitle(t('ws.card_upgrades')));
  if (!cards.length) list.push(empty(t('ws.no_card_upgrades')));
  for (const { c, pv } of cards) list.push(listItem(state, cb, `card:${c.uid}`, { title: t(`card.${c.defId}.name`), sub: c.bound ? t('ws.bound') : t(`rarity.${pv.def.rarity}`), badge: pv.ok ? { text: '✓', cls: 'ok' } : { text: '✕', cls: 'no' }, testid: `ws-card-${c.uid}` }));
  if (!state.sel) return { list, detail: empty(t('ws.pick_upgrade')), action: null };
  if (state.sel.startsWith('card:')) {
    const uid = state.sel.slice(5);
    const pv = WS.cardUpgradePreview(run, uid);
    const inst = run.deck.find((x) => x.uid === uid);
    if (!inst) return { list, detail: empty(t('ws.pick_upgrade')), action: null };
    return { list,
      detail: [h('div', { class: 'ws-card-cmp', 'data-testid': 'ws-card-cmp' }, cardEl({ uid: `${uid}_a`, defId: inst.defId, upgrade: 0 }), h('span', { class: 'arrow' }, '→'), cardEl({ uid: `${uid}_b`, defId: inst.defId, upgrade: 1 }))],
      action: [costBlock(run, pv), reasonLine(pv), h('div', { class: 'ws-btns' }, actionBtn(t('ws.op.upgrade'), 'ws-btn-card-upgrade', pv.ok, () => cb.act('card_upgrade', { card: uid })))] };
  }
  const uid = state.sel.slice(3);
  const it = w.items[uid];
  if (!it) return { list, detail: empty(t('ws.pick_upgrade')), action: null };
  const def = getProduct(it.defId);
  let pv = WS.upgradePreview(run, uid, state.branch || null);
  const detail = [head(def, `${t(`cat.${def.category}`)} · ${lvText(it, def)}`)];
  if (pv.reason === 'max_level') return { list, detail: [...detail, fxList(productEffects(def, it.level, it.branch)), h('p', { class: 'dim' }, t('ws.level_max'))], action: null };
  // Level 2 = specialization: 2-3 branch choices (converted modules), each with its full effect.
  let branchPick = null;
  if (pv.choosing) {
    branchPick = h('div', { class: 'ws-branches', 'data-testid': 'ws-branches' }, h('div', { class: 'ws-h' }, t('ws.choose_branch')),
      ...pv.options.map((o) => {
        const el = h('div', { class: `ws-branch ${state.branch === o.id ? 'sel' : ''}`, role: 'button', 'data-testid': `ws-branch-${o.id}` }, h('b', {}, t(`ws.branch.${o.id}`)), h('small', {}, o.effects.map(fxText).join(' · ')));
        onTap(el, () => { state.branch = state.branch === o.id ? null : o.id; cb.rerender(); });
        return el;
      }));
  }
  detail.push(h('div', { class: 'ws-cmp', 'data-testid': 'ws-upgrade-cmp' },
    h('div', {}, h('div', { class: 'ws-h' }, `${t('ws.current_effect')} · ${t('ws.level_n', { n: it.level + 1 })}`), fxList(pv.before, '', 'ws-before')),
    h('span', { class: 'arrow' }, '→'),
    h('div', {}, h('div', { class: 'ws-h' }, `${t('ws.new_effect')} · ${t('ws.level_n', { n: it.level + 2 })}`), pv.choosing && !state.branch ? h('small', { class: 'dim' }, t('ws.reason.choose_branch')) : fxList(pv.after, 'after', 'ws-after'))),
  branchPick, boundLine(def.boundCard, def.boundCard));
  if (it.branch) detail.push(h('small', { class: 'dim' }, `${t('ws.branch_label')}: ${t(`ws.branch.${it.branch}`)}`));
  pv = WS.upgradePreview(run, uid, state.branch || null);
  return { list, detail, action: [costBlock(run, pv), reasonLine(pv), h('div', { class: 'ws-btns' }, actionBtn(t('ws.op.upgrade'), 'ws-btn-upgrade', pv.ok, () => cb.act('upgrade', { uid, branch: pv.choosing ? state.branch : null })))] };
}

// ------------------------------------------------------------------ RECYCLE
function recycleTab(run, state, cb) {
  const w = run.workshop;
  const owned = [...CATEGORIES.map((c) => w.equipment[c]), ...w.belt].filter(Boolean);
  const list = owned.map((u) => { const it = w.items[u], def = getProduct(it.defId); return listItem(state, cb, u, { art: def.art, title: productName(def), sub: `${kindText(def)} ${lvText(it, def)}`, testid: `ws-own-${u}` }); });
  if (!owned.length) list.push(empty(t('ws.recycle_nothing')));
  const it = state.sel && w.items[state.sel];
  if (!it) return { list, detail: empty(t('ws.pick_recycle')), action: null };
  const def = getProduct(it.defId);
  const pv = WS.recyclePreview(run, it.uid);
  return { list,
    detail: [head(def, `${kindText(def)} ${lvText(it, def)}`), h('small', {}, itemEffectsText(it)), def.boundCard ? boundLine(null, def.boundCard) : null],
    action: [h('div', { class: 'ws-h' }, t('ws.recycle_returns')), pv.refund.length ? h('div', { class: 'ws-cost-chips', 'data-testid': 'ws-recycle-refund' }, ...pv.refund.map((l) => matChip(l.material, l.qty))) : h('small', { class: 'dim' }, '—'),
      h('div', { class: 'ws-btns' }, actionBtn(t('ws.op.recycle'), 'ws-btn-recycle', pv.ok, () => cb.confirmRecycle(it.uid, pv), 'danger'))] };
}

const TAB_BUILDERS = { craft: craftTab, upgrade: upgradeTab, recycle: recycleTab };

// ------------------------------------------------------------------ tracked recipe (HUD)
export function trackedSummary(run) {
  const st = WS.trackingStatus(run);
  if (!st) return null;
  const lines = st.lines.map((l) => ({ material: l.material, qty: l.qty, have: Math.min(l.qty, run.materials[l.material] || 0) }));
  return { id: st.id, name: productName(st.def), art: st.def.art, craftable: st.craftable, lines };
}
export function trackedPill(run, { testid = 'ws-tracked' } = {}) {
  const s = trackedSummary(run);
  if (!s) return null;
  return h('div', { class: `ws-tracked ${s.craftable ? 'ready' : ''}`, 'data-testid': testid, 'data-ready': s.craftable ? '1' : '0' },
    icon(s.art, 'xs'), h('b', {}, s.name),
    h('span', { class: 'ws-tracked-lines' }, ...s.lines.map((l) => h('span', { class: l.have < l.qty ? 'bad' : 'ok' }, `${t(`mat.${l.material}.name`)} ${l.have}/${l.qty}`))));
}

/** Workshop modal body. state: {tab, sel, branch, beltSlot}. cb: {select, setTab, act, confirmReplace, confirmRecycle, rerender, flash}. */
export function workshopBody(run, state, cb) {
  if (!WS_TABS.includes(state.tab)) state.tab = 'craft';
  const tabs = h('div', { class: 'ws-tabs', role: 'tablist' }, ...WS_TABS.map((k) => onTap(h('button', { class: `btn tab ${state.tab === k ? 'on' : ''}`, type: 'button', role: 'tab', 'data-testid': `ws-tab-${k}` }, t(`ws.tab.${k}`)), () => cb.setTab(k))));
  const view = TAB_BUILDERS[state.tab](run, state, cb);
  const foot = h('div', { class: 'ws-foot' }, trackedPill(run), cb.flash ? h('span', { class: `ws-flash ${cb.flash.cls || ''}`, 'data-testid': 'ws-flash' }, cb.flash.text) : null);
  return [materialsStrip(run.materials, { testid: 'ws-materials', compact: true }), tabs,
    h('div', { class: `ws-main tab-${state.tab}`, 'data-testid': `ws-panel-${state.tab}` },
      h('div', { class: 'ws-col ws-list', 'data-testid': 'ws-list' }, ...[].concat(view.list).filter(Boolean)),
      h('div', { class: 'ws-col ws-center', 'data-testid': 'ws-center' }, ...[].concat(view.detail).filter(Boolean)),
      h('div', { class: 'ws-col ws-side', 'data-testid': 'ws-side' }, ...[].concat(view.action || []).filter(Boolean))),
    foot];
}

/** Read-only loadout (pause menu / Materials panel): three categories + Belt. */
export function loadoutBody(run) {
  const w = run.workshop;
  if (!w) return [];
  const row = (uid, label, testid) => {
    const it = uid ? w.items[uid] : null;
    const def = it ? getProduct(it.defId) : null;
    return h('div', { class: `eq-row ${it ? '' : 'empty'}`, 'data-testid': testid }, def ? icon(def.art, 'sm') : h('span', { class: 'ws-slot-empty' }, '—'),
      h('div', { class: 'ws-li-t' }, h('b', {}, def ? `${productName(def)} ${lvText(it, def)}` : label), def ? h('small', {}, `${label} · ${itemEffectsText(it)}`) : h('small', { class: 'dim' }, t('ws.slot_empty'))));
  };
  return [h('div', { class: 'ws-sec' }, t('ws.equipment')), ...CATEGORIES.map((c) => row(w.equipment[c], t(`cat.${c}`), `loadout-${c}`)),
    h('div', { class: 'ws-sec' }, t('belt.title')), ...w.belt.map((u, i) => row(u, t('belt.title'), `loadout-belt-${i}`)), trackedPill(run, { testid: 'loadout-tracked' })];
}
