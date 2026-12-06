// Workshop runtime UI (Phase 05). Pure view builder in the same style as the Satchel: it reads
// RunState + WorkshopService PREVIEWS only (never mutates) and every action goes through the
// callbacks, which dispatch CMD.WORKSHOP on the GameController. Layout (landscape mobile):
//   [tabs: Craft · Upgrade · Modules · Dismantle · Inventory · Repair · Convert · Cards]
//   [list | selected product | cost + action]
//   [satchel slots · equipment/modules/consumables · tracked recipe]
import { h, onTap } from './dom.js';
import { t } from '../localization/i18n.js';
import { matTile, qualityName } from './inventoryView.js';
import { cardEl } from './cardView.js';
import { renderWorkshopIcon } from '../../assets/generators/workshopIcons.js';
import { getMaterial, inspect, matId, MATERIAL_TYPES } from '../inventory/inventoryService.js';
import { getProduct, getModule, getRecipe, getBlueprint, MODULES, WORKSHOP_RULES, QUALITY_ORDER, qRank, productEffects, maxLevel, socketsAt, moduleCompatible, blueprintsFor } from '../workshop/workshopData.js';
import * as WS from '../workshop/workshopService.js';
import { getCardDef, canUpgradeCard } from '../cards/cardRegistry.js';

export const WS_TABS = ['craft', 'upgrade', 'modules', 'dismantle', 'inventory', 'repair', 'convert', 'cards'];

const iconUrls = new Map();
export function wsIconUrl(art, px = 96) {
  const k = `${art}@${px}`;
  if (!iconUrls.has(k)) { try { iconUrls.set(k, renderWorkshopIcon(art, px).toDataURL()); } catch { iconUrls.set(k, ''); } }
  return iconUrls.get(k);
}
const icon = (art, cls = '') => h('img', { class: `ws-icon ${cls}`, src: wsIconUrl(art), alt: '', draggable: 'false' });

export const productName = (def) => t(def.locName);
export const itemDef = (it) => (it.kind === 'module' ? getModule(it.defId) : getProduct(it.defId));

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
  return use.effects.map((e) => t(`ws.use.${e.op}`, { n: e.amount ?? e.stacks ?? '', status: e.status ? t(`status.${e.status}.name`) : '' })).join(' · ') + (use.context === 'combat' ? ` (${t('ws.use.combat_only')})` : '');
}
const fxList = (effects, cls = '') => h('ul', { class: `ws-fx ${cls}` }, ...(effects.length ? effects.map((e) => h('li', {}, fxText(e))) : [h('li', { class: 'dim' }, t('ws.fx.none'))]));

export const reasonText = (reason) => t(`ws.reason.${reason || 'unknown'}`);

// ------------------------------------------------------------------ cost block (allocation preview)
/**
 * Material requirement lines with what the player has, what will be used and what is missing.
 * Each line with a higher quality available can be switched explicitly (never automatic).
 */
function costBlock(run, alloc, materials, state, cb, testid = 'ws-cost') {
  if (!materials) return null;
  const totals = inspect(run.inventory).totals;
  const rows = materials.map((l, i) => {
    const a = alloc?.lines?.[i] || { use: [], have: 0, missing: l.qty };
    const ok = a.missing === 0;
    const reqMat = matId(l.type, l.quality);
    const choices = QUALITY_ORDER.slice(qRank(l.quality)).filter((q) => (totals[matId(l.type, q)] || 0) > 0);
    const chosen = state.override[i] || null;
    const qBtn = choices.length > 1 ? onTap(h('button', { class: 'btn chip-btn ws-q', type: 'button', 'data-testid': `${testid}-q-${i}` }, chosen ? qualityName(chosen) : t('ws.cost.auto')), () => {
      const order = [null, ...choices];
      const next = order[(order.indexOf(chosen) + 1) % order.length];
      if (next) state.override[i] = next; else delete state.override[i];
      cb.rerender();
    }) : null;
    return h('div', { class: `ws-cost-line ${ok ? 'ok' : 'missing'}`, 'data-testid': `${testid}-line-${i}` },
      matTile(reqMat, l.qty, { cls: 'small' }),
      h('div', { class: 'ws-cost-txt' },
        h('b', {}, `${t(`mat.${l.type}.name`)} ×${l.qty}`),
        h('small', {}, t('ws.cost.min', { q: qualityName(l.quality) })),
        ok ? h('small', { class: 'use' }, t('ws.cost.uses', { list: a.use.map((u) => `${u.qty} ${t(`quality.short.${getMaterial(u.mat).quality}`)}`).join(' + ') }))
          : h('small', { class: 'bad', 'data-testid': `${testid}-missing-${i}` }, t('ws.cost.missing', { n: a.missing, have: a.have })),
      ),
      qBtn,
    );
  });
  return h('div', { class: 'ws-cost', 'data-testid': testid }, h('div', { class: 'ws-h' }, t('ws.cost.title')), ...rows);
}

function actionBtn(label, testid, enabled, onClick, kind = 'primary') {
  const b = h('button', { class: `btn ${kind} ws-act`, type: 'button', 'data-testid': testid, disabled: enabled ? null : true }, label);
  if (enabled) onTap(b, onClick);
  return b;
}
const reasonLine = (pv) => (pv && !pv.ok && pv.reason ? h('p', { class: 'status-line locked ws-reason', 'data-testid': 'ws-reason' }, reasonText(pv.reason)) : null);

// ------------------------------------------------------------------ list helpers
function listItem(state, cb, key, { art, title, sub, badge, cls = '', testid }) {
  const el = h('div', { class: `ws-li ${state.sel === key ? 'sel' : ''} ${cls}`, role: 'button', 'data-testid': testid || `ws-li-${key}` },
    art ? icon(art, 'sm') : null,
    h('div', { class: 'ws-li-t' }, h('b', {}, title), sub ? h('small', {}, sub) : null),
    badge ? h('span', { class: `ws-badge ${badge.cls || ''}` }, badge.text) : null,
  );
  onTap(el, () => cb.select(key));
  return el;
}
const sectionTitle = (txt) => h('div', { class: 'ws-sec' }, txt);
const empty = (txt) => h('p', { class: 'ws-empty' }, txt);

function ownedProducts(run, filter = () => true) {
  const w = run.workshop;
  const uids = [...w.equipment.filter(Boolean), ...w.rack, ...w.consumables.filter(Boolean)];
  return uids.map((u) => w.items[u]).filter((it) => it && filter(it));
}
function whereText(run, it) {
  const loc = WS.itemLocation(run, it.uid);
  if (!loc) return '';
  if (loc.where === 'equipment') return t('ws.where.equipped', { n: loc.index + 1 });
  if (loc.where === 'consumables') return t('ws.where.belt', { n: loc.index + 1 });
  if (loc.where === 'attached') return t('ws.where.attached', { name: productName(getProduct(run.workshop.items[loc.to].defId)) });
  return t('ws.where.rack');
}
const lvText = (it, def) => (def.levels ? t('ws.level', { n: (it.level || 0) + 1, max: maxLevel(def) + 1 }) : '');

// ------------------------------------------------------------------ detail card (center column)
function productDetail(run, def, { it = null, level = 0, extra = [] } = {}) {
  const lv = it ? it.level || 0 : level;
  const sockets = def.modules ? socketsAt(def, lv) : 0;
  const bound = def.boundCard ? h('div', { class: 'ws-bound', 'data-testid': 'ws-bound-card' }, h('small', {}, t('ws.bound_card')), cardEl({ uid: 'bc', defId: def.boundCard, upgrade: it?.boundCard?.upgrade || 0 }, { compact: true })) : null;
  return h('div', { class: 'ws-detail' },
    h('div', { class: 'ws-detail-head' }, icon(def.art, 'lg'),
      h('div', {},
        h('b', { class: 'ws-name', 'data-testid': 'ws-detail-name' }, productName(def)),
        h('small', { class: 'dim' }, [t(`ws.kind.${def.kind || 'module'}`), def.tier ? `T${def.tier}` : null, it ? lvText(it, def) : null].filter(Boolean).join(' · ')),
        def.character ? h('small', { class: 'ws-char-tag', 'data-testid': 'ws-char-tag' }, t('ws.char_only', { char: t(`char.${def.character}.name`) })) : null,
        it ? h('small', { class: 'dim' }, whereText(run, it)) : null)),
    def.locDesc ? h('p', { class: 'ws-desc' }, t(def.locDesc)) : null,
    def.use ? h('p', { class: 'ws-use' }, useText(def.use)) : fxList(def.levels ? productEffects(def, lv) : def.effects || []),
    def.modules ? h('small', { class: 'dim' }, t('ws.sockets', { used: it ? (it.modules || []).length : 0, max: sockets })) : null,
    def.compatible ? h('small', { class: 'dim' }, t('ws.fits', { tags: def.compatible.map((x) => t(`ws.tag.${x}`)).join(', ') })) : null,
    def.unique ? h('small', { class: 'dim' }, t('ws.unique')) : null,
    it && def.durability ? h('small', { class: it.durability > 0 ? 'dim' : 'bad' }, t('ws.durability', { n: it.durability, max: def.durability.max })) : (def.durability ? h('small', { class: 'dim' }, t('ws.wears', { max: def.durability.max })) : null),
    bound,
    ...extra,
  );
}

// ------------------------------------------------------------------ character filter (Phase 06)
const FILTERS = ['all', 'mine', 'common'];
function charFilter(state, owner, character) {
  const f = state.filter || 'all';
  if (owner && owner !== character) return false; // another artisan's design is never offered
  return f === 'all' || (f === 'mine' ? owner === character : !owner);
}
function filterBar(state, cb) {
  return h('div', { class: 'ws-filter', role: 'radiogroup', 'data-testid': 'ws-filter' }, ...FILTERS.map((k) => onTap(h('button', { type: 'button', class: `btn small ${((state.filter || 'all') === k) ? 'on' : ''}`, role: 'radio', 'aria-checked': String((state.filter || 'all') === k), 'data-testid': `ws-filter-${k}` }, t(`ws.filter.${k}`)), () => { state.filter = k; state.sel = null; cb.rerender(); })));
}

// ------------------------------------------------------------------ tabs
const TAB_BUILDERS = {
  craft(run, state, cb) {
    // Phase 06: discoveries are already limited to this artisan + common; the filter narrows further.
    const bps = run.workshop.blueprints.map((b) => getBlueprint(b)).filter((b) => charFilter(state, b.character, run.character));
    const known = bps.map((b) => ({ b, rc: getRecipe(b.recipes[0]) }));
    known.sort((a, z) => a.b.tier - z.b.tier || a.b.id.localeCompare(z.b.id));
    const items = known.map(({ b, rc }) => {
      const pv = WS.craftPreview(run, rc.id);
      const def = getProduct(rc.product);
      const tracked = run.workshop.tracked === rc.id;
      return listItem(state, cb, rc.id, { art: def.art, title: productName(def), sub: `${t(`ws.kind.${def.kind}`)} · T${def.tier}${tracked ? ' · ★' : ''}`, badge: pv.ok ? { text: '✓', cls: 'ok' } : { text: t('ws.badge.missing'), cls: 'no' }, testid: `ws-li-${rc.id}` });
    });
    const total = blueprintsFor(run.character).filter((b) => charFilter(state, b.character, run.character)).length;
    const hidden = total - known.length;
    const list = [filterBar(state, cb), sectionTitle(t('ws.blueprints', { n: known.length, total })), ...items,
      hidden > 0 ? empty(t('ws.undiscovered', { n: hidden })) : null];
    if (!state.sel || !known.some((k) => k.rc.id === state.sel)) state.sel = known[0]?.rc.id || null;
    if (!state.sel) return { list, detail: empty(t('ws.none')), action: null };
    const rc = getRecipe(state.sel);
    const pv = WS.craftPreview(run, rc.id, state.override);
    const def = pv.product;
    const place = pv.placement?.ok ? pv.placement.place[0] : null;
    const tracked = run.workshop.tracked === rc.id;
    const action = [
      costBlock(run, pv.alloc, rc.materials, state, cb),
      place ? h('small', { class: 'dim ws-place' }, place.where === 'rack' ? t('ws.place.rack') : t(`ws.place.${place.where}`, { n: place.index + 1 })) : null,
      reasonLine(pv),
      h('div', { class: 'ws-btns' },
        actionBtn(tracked ? t('ws.untrack') : t('ws.track'), 'ws-btn-track', true, () => cb.act('track', { id: tracked ? null : rc.id }), ''),
        actionBtn(t('ws.craft'), 'ws-btn-craft', pv.ok, () => cb.act('craft', { recipe: rc.id, override: { ...state.override } }))),
    ];
    return { list, detail: productDetail(run, def, { level: 0 }), action };
  },

  upgrade(run, state, cb) {
    const owned = ownedProducts(run, (it) => it.kind === 'product');
    const list = [sectionTitle(t('ws.owned')), ...owned.map((it) => {
      const def = getProduct(it.defId);
      const max = it.level >= maxLevel(def);
      return listItem(state, cb, it.uid, { art: def.art, title: productName(def), sub: `${lvText(it, def)} · ${whereText(run, it)}`, badge: max ? { text: t('ws.badge.max'), cls: 'dim' } : WS.upgradePreview(run, it.uid).ok ? { text: '▲', cls: 'ok' } : null });
    })];
    if (!owned.length) return { list: [...list, empty(t('ws.no_products'))], detail: empty(t('ws.upgrade_hint')), action: null };
    if (!owned.some((it) => it.uid === state.sel)) state.sel = owned[0].uid;
    const it = run.workshop.items[state.sel];
    const pv = WS.upgradePreview(run, it.uid, state.override);
    const def = getProduct(it.defId);
    const cmp = pv.after ? h('div', { class: 'ws-cmp', 'data-testid': 'ws-upgrade-compare' },
      h('div', {}, h('small', {}, t('ws.now', { n: it.level + 1 })), fxList(pv.before)),
      h('div', { class: 'arrow' }, '→'),
      h('div', {}, h('small', {}, t('ws.next', { n: pv.next + 1 })), fxList(pv.after, 'after'), pv.socketsAfter > pv.socketsBefore ? h('small', { class: 'ok' }, t('ws.socket_plus', { n: pv.socketsAfter })) : null)) : null;
    return {
      list,
      detail: productDetail(run, def, { it, extra: [cmp, h('small', { class: 'dim' }, t('ws.upgrade_keeps'))] }),
      action: [pv.materials ? costBlock(run, pv.alloc, pv.materials, state, cb) : null, reasonLine(pv), h('div', { class: 'ws-btns' }, actionBtn(t('ws.upgrade'), 'ws-btn-upgrade', pv.ok, () => cb.act('upgrade', { uid: it.uid, override: { ...state.override } })))],
    };
  },

  modules(run, state, cb) {
    const w = run.workshop;
    const ownedMods = Object.values(w.items).filter((it) => it.kind === 'module').sort((a, b) => a.uid.localeCompare(b.uid));
    const recipes = [...MODULES.values()].filter((m) => (!m.character || m.character === run.character) && charFilter(state, m.character || null, run.character)).sort((a, b) => a.tier - b.tier || a.id.localeCompare(b.id));
    const active = WS.activeModules(run).length;
    const list = [
      filterBar(state, cb),
      sectionTitle(t('ws.modules_owned', { n: active, max: WS.SLOTS.modules })),
      ...(ownedMods.length ? ownedMods.map((m) => { const md = getModule(m.defId); return listItem(state, cb, `own:${m.uid}`, { art: md.art, title: t(md.locName), sub: whereText(run, m), badge: m.attachedTo && w.equipment.includes(m.attachedTo) ? { text: t('ws.badge.active'), cls: 'ok' } : null, testid: `ws-li-own-${m.uid}` }); }) : [empty(t('ws.no_modules'))]),
      sectionTitle(t('ws.module_recipes')),
      ...recipes.map((md) => listItem(state, cb, `rc:${md.id}`, { art: md.art, title: t(md.locName), sub: `T${md.tier}${w.tracked === md.id ? ' · ★' : ''}`, badge: WS.moduleCraftPreview(run, md.id).ok ? { text: '✓', cls: 'ok' } : null, testid: `ws-li-${md.id}` })),
    ];
    if (!state.sel || !(state.sel.startsWith('own:') ? w.items[state.sel.slice(4)] : MODULES.has(state.sel.slice(3)))) state.sel = ownedMods[0] ? `own:${ownedMods[0].uid}` : recipes[0] ? `rc:${recipes[0].id}` : null;
    if (!state.sel) return { list, detail: empty(t('ws.none')), action: null };
    if (state.sel.startsWith('rc:')) {
      const md = getModule(state.sel.slice(3));
      const pv = WS.moduleCraftPreview(run, md.id, state.override);
      const tracked = w.tracked === md.id;
      return { list, detail: productDetail(run, md), action: [costBlock(run, pv.alloc, md.recipe.materials, state, cb), h('small', { class: 'dim ws-place' }, t('ws.place.rack')), reasonLine(pv),
        h('div', { class: 'ws-btns' }, actionBtn(tracked ? t('ws.untrack') : t('ws.track'), 'ws-btn-track', true, () => cb.act('track', { id: tracked ? null : md.id }), ''), actionBtn(t('ws.craft'), 'ws-btn-craft-module', pv.ok, () => cb.act('craft_module', { module: md.id, override: { ...state.override } })))] };
    }
    const m = w.items[state.sel.slice(4)];
    const md = getModule(m.defId);
    let action;
    if (m.attachedTo) {
      action = [h('p', {}, t('ws.where.attached', { name: productName(getProduct(w.items[m.attachedTo].defId)) })), h('div', { class: 'ws-btns' }, actionBtn(t('ws.uninstall'), 'ws-btn-uninstall', true, () => cb.act('uninstall', { module: m.uid }), ''))];
    } else {
      const targets = ownedProducts(run, (it) => it.kind === 'product' && moduleCompatible(md, getProduct(it.defId)));
      action = [h('div', { class: 'ws-h' }, t('ws.install_into')), ...(targets.length ? targets.map((p) => {
        const pv = WS.installPreview(run, m.uid, p.uid);
        const pd = getProduct(p.defId);
        return h('div', { class: 'ws-target' }, icon(pd.art, 'xs'), h('div', { class: 'ws-li-t' }, h('b', {}, productName(pd)), h('small', { class: pv.ok ? 'dim' : 'bad' }, pv.ok ? t('ws.sockets', { used: (p.modules || []).length, max: socketsAt(pd, p.level) }) : reasonText(pv.reason))),
          actionBtn(t('ws.install'), `ws-btn-install-${p.uid}`, pv.ok, () => cb.act('install', { module: m.uid, product: p.uid })));
      }) : [empty(t('ws.no_compatible'))])];
    }
    return { list, detail: productDetail(run, md, { it: m }), action };
  },

  dismantle(run, state, cb) {
    const w = run.workshop;
    const owned = [...ownedProducts(run, (it) => it.kind === 'product'), ...Object.values(w.items).filter((it) => it.kind === 'module')];
    const list = [sectionTitle(t('ws.dismantle_list')), ...(owned.length ? owned.map((it) => { const def = itemDef(it); return listItem(state, cb, it.uid, { art: def.art, title: t(def.locName), sub: whereText(run, it) }); }) : [empty(t('ws.no_products'))])];
    if (!owned.length) return { list, detail: empty(t('ws.dismantle_hint')), action: null };
    if (!owned.some((it) => it.uid === state.sel)) state.sel = owned[0].uid;
    const it = w.items[state.sel];
    const def = itemDef(it);
    const pv = WS.dismantlePreview(run, it.uid);
    const out = [
      h('div', { class: 'ws-h' }, t('ws.returns')),
      pv.bundle?.length ? h('div', { class: 'bundle-row', 'data-testid': 'ws-dismantle-returns' }, ...pv.bundle.map((b) => matTile(b.mat, b.qty, { cls: 'small' }))) : empty(t('ws.returns_none')),
      pv.modules?.length ? h('small', { class: 'dim' }, t('ws.modules_back', { list: pv.modules.map((id) => t(getModule(id).locName)).join(', ') })) : null,
      pv.loses?.length ? h('small', { class: 'bad' }, t('ws.loses', { list: pv.loses.map(fxText).join(', ') })) : null,
      pv.boundCard ? h('small', { class: 'bad' }, t('ws.bound_lost', { card: t(`card.${pv.boundCard}.name`) })) : null,
      h('small', { class: 'dim' }, t('ws.dismantle_value')),
      reasonLine(pv),
      h('div', { class: 'ws-btns' }, actionBtn(t('ws.dismantle'), 'ws-btn-dismantle', pv.ok, () => cb.confirmDismantle(it.uid, t(def.locName)), 'danger')),
    ];
    return { list, detail: it.kind === 'module' ? productDetail(run, def, { it }) : productDetail(run, def, { it }), action: out };
  },

  inventory(run, state, cb) {
    const w = run.workshop;
    const info = inspect(run.inventory);
    const pv = WS.expandPreview(run, state.override);
    const slot = (uid, where, i) => {
      const it = uid ? w.items[uid] : null;
      const def = it ? itemDef(it) : null;
      const el = h('div', { class: `ws-slot ${it ? '' : 'empty'} ${state.sel === uid && uid ? 'sel' : ''}`, role: 'button', 'data-testid': `ws-slot-${where}-${i}` }, def ? icon(def.art, 'sm') : h('span', {}, t(`ws.slot.${where}`)), def ? h('small', {}, t(def.locName)) : null);
      if (uid) onTap(el, () => cb.select(uid));
      return el;
    };
    const list = [
      sectionTitle(t('ws.loadout')),
      h('div', { class: 'ws-slots' }, ...w.equipment.map((u, i) => slot(u, 'equipment', i))),
      h('small', { class: 'dim' }, t('ws.modules_owned', { n: WS.activeModules(run).length, max: WS.SLOTS.modules })),
      h('div', { class: 'ws-slots' }, ...w.consumables.map((u, i) => slot(u, 'consumables', i))),
      sectionTitle(t('ws.rack', { n: w.rack.length, max: WS.SLOTS.rack })),
      h('div', { class: 'ws-slots rack' }, ...w.rack.map((u, i) => slot(u, 'rack', i))),
    ];
    let detail; let action;
    const sel = state.sel && w.items[state.sel] && w.items[state.sel].kind !== 'module' ? w.items[state.sel] : null;
    if (sel) {
      const loc = WS.itemLocation(run, sel.uid);
      const def = itemDef(sel);
      detail = productDetail(run, def, { it: sel });
      if (loc.where === 'rack') {
        const ep = WS.equipPreview(run, sel.uid);
        action = [reasonLine(ep), ep.ok && ep.swapOut ? h('small', { class: 'dim' }, t('ws.swap', { name: t(itemDef(w.items[ep.swapOut]).locName) })) : null, h('div', { class: 'ws-btns' }, actionBtn(t('ws.equip'), 'ws-btn-equip', ep.ok, () => cb.act('equip', { uid: sel.uid })))];
      } else {
        action = [h('div', { class: 'ws-btns' }, actionBtn(t('ws.unequip'), 'ws-btn-unequip', w.rack.length < WS.SLOTS.rack, () => cb.act('unequip', { uid: sel.uid }), ''),
          sel.kind === 'consumable' && def.use.context === 'any' ? actionBtn(t('ws.use'), 'ws-btn-use', run.player.hp < run.player.maxHp, () => cb.act('use', { uid: sel.uid })) : null)];
      }
    } else {
      detail = h('div', { class: 'ws-detail' }, h('b', { class: 'ws-name' }, t('ws.satchel_cap', { used: info.used, cap: info.capacity })), h('p', { class: 'ws-desc' }, t('ws.expand_text')), h('small', { class: 'dim' }, t('ws.expand_steps', { list: [8, ...WORKSHOP_RULES.inventoryUpgrades.map((u) => u.to)].join(' → ') })), h('small', { class: 'dim' }, t('ws.loadout_hint')));
      action = pv.reason === 'max_capacity' ? [h('p', { class: 'status-line ok' }, reasonText('max_capacity'))] : [h('div', { class: 'ws-h' }, t('ws.expand_to', { cap: pv.capacity, next: pv.next })), costBlock(run, pv.alloc, pv.materials, state, cb), reasonLine(pv), h('div', { class: 'ws-btns' }, actionBtn(t('ws.expand'), 'ws-btn-expand', pv.ok, () => cb.act('expand', { override: { ...state.override } })))];
      if (state.sel !== null) state.sel = null;
    }
    return { list, detail, action, satchelKey: true };
  },

  repair(run, state, cb) {
    const owned = ownedProducts(run, (it) => it.kind === 'product' && getProduct(it.defId).durability);
    const list = [sectionTitle(t('ws.repairable')), ...(owned.length ? owned.map((it) => { const def = getProduct(it.defId); return listItem(state, cb, it.uid, { art: def.art, title: productName(def), sub: t('ws.durability', { n: it.durability, max: def.durability.max }), badge: it.durability < def.durability.max ? { text: '⚒', cls: 'no' } : { text: '✓', cls: 'ok' } }); }) : [empty(t('ws.no_repairable'))])];
    if (!owned.length) return { list, detail: empty(t('ws.repair_hint')), action: null };
    if (!owned.some((it) => it.uid === state.sel)) state.sel = owned[0].uid;
    const it = run.workshop.items[state.sel];
    const pv = WS.repairPreview(run, it.uid, state.override);
    return { list, detail: productDetail(run, getProduct(it.defId), { it }), action: [pv.materials ? costBlock(run, pv.alloc, pv.materials, state, cb) : null, reasonLine(pv), h('div', { class: 'ws-btns' }, actionBtn(t('ws.repair'), 'ws-btn-repair', pv.ok, () => cb.act('repair', { uid: it.uid, override: { ...state.override } })))] };
  },

  convert(run, state, cb) {
    const totals = inspect(run.inventory).totals;
    const list = [sectionTitle(t('ws.convert_list')), ...MATERIAL_TYPES.map((ty) => listItem(state, cb, ty, { title: t(`mat.${ty}.name`), sub: QUALITY_ORDER.map((q) => `${t(`quality.short.${q}`)}${totals[matId(ty, q)] || 0}`).join(' · '), testid: `ws-li-mat-${ty}` }))];
    if (!MATERIAL_TYPES.includes(state.sel)) state.sel = MATERIAL_TYPES.find((ty) => (totals[matId(ty, 'damaged')] || 0) >= 3) || MATERIAL_TYPES[0];
    const ty = state.sel;
    const detail = h('div', { class: 'ws-detail' }, h('b', { class: 'ws-name' }, t(`mat.${ty}.name`)),
      h('div', { class: 'bundle-row' }, ...QUALITY_ORDER.map((q) => matTile(matId(ty, q), totals[matId(ty, q)] || 0, { cls: 'small' }))),
      h('p', { class: 'ws-desc' }, t('ws.convert_text')), h('small', { class: 'dim' }, t('ws.convert_never_down')));
    const rows = WORKSHOP_RULES.convert.map((rule) => {
      const pv1 = WS.convertPreview(run, ty, rule.from, 1);
      const max = Math.min(20, Math.floor((totals[matId(ty, rule.from)] || 0) / rule.ratio));
      const pvMax = max > 1 ? WS.convertPreview(run, ty, rule.from, max) : null;
      return h('div', { class: 'ws-conv', 'data-testid': `ws-conv-${rule.from}` },
        h('div', { class: 'ws-conv-rule' }, matTile(matId(ty, rule.from), rule.ratio, { cls: 'small' }), h('span', { class: 'arrow' }, '→'), matTile(matId(ty, rule.to), 1, { cls: 'small' })),
        pv1.ok ? null : h('small', { class: 'bad' }, reasonText(pv1.reason)),
        h('div', { class: 'ws-btns' }, actionBtn('×1', `ws-btn-convert-${rule.from}`, pv1.ok, () => cb.act('convert', { type: ty, from: rule.from, times: 1 })),
          pvMax ? actionBtn(`×${max}`, `ws-btn-convert-${rule.from}-max`, pvMax.ok, () => cb.act('convert', { type: ty, from: rule.from, times: max }), '') : null));
    });
    return { list, detail, action: [h('div', { class: 'ws-h' }, t('ws.convert_rules')), ...rows] };
  },

  cards(run, state, cb) {
    const deck = run.deck.slice().sort((a, b) => (a.upgrade || 0) - (b.upgrade || 0) || a.defId.localeCompare(b.defId) || a.uid.localeCompare(b.uid));
    const list = [sectionTitle(t('ws.deck', { n: run.deck.length })), ...deck.map((c) => {
      const def = getCardDef(c.defId);
      const up = (c.upgrade || 0) > 0;
      return listItem(state, cb, c.uid, { title: `${t(`card.${c.defId}.name`)}${up ? '+' : ''}`, sub: `${t(`cardtype.${def.type}`)} · ${t(`rarity.${def.rarity}`)}${c.bound ? ` · ${t('ws.bound')}` : ''}`, badge: up ? { text: '+', cls: 'dim' } : canUpgradeCard(c) && WS.cardUpgradePreview(run, c.uid).ok ? { text: '▲', cls: 'ok' } : null, testid: `ws-li-card-${c.uid}` });
    })];
    if (!deck.some((c) => c.uid === state.sel)) state.sel = (deck.find((c) => canUpgradeCard(c)) || deck[0])?.uid || null;
    if (!state.sel) return { list, detail: empty(t('ws.none')), action: null };
    const inst = run.deck.find((c) => c.uid === state.sel);
    const pv = WS.cardUpgradePreview(run, inst.uid, state.override);
    const detail = h('div', { class: 'ws-detail ws-card-cmp', 'data-testid': 'ws-card-compare' },
      cardEl({ uid: 'b', defId: inst.defId, upgrade: inst.upgrade || 0 }, { compact: true }),
      (inst.upgrade || 0) === 0 ? h('span', { class: 'arrow' }, '→') : null,
      (inst.upgrade || 0) === 0 && canUpgradeCard(inst) ? cardEl({ uid: 'a', defId: inst.defId, upgrade: 1 }, { compact: true }) : null);
    return { list, detail, action: [h('small', { class: 'dim' }, t('ws.card_instance')), inst.bound ? h('small', { class: 'dim' }, t('ws.card_bound_keep')) : null, pv.materials ? costBlock(run, pv.alloc, pv.materials, state, cb) : null, reasonLine(pv), h('div', { class: 'ws-btns' }, actionBtn(t('ws.card_upgrade'), 'ws-btn-card-upgrade', pv.ok, () => cb.act('card_upgrade', { card: inst.uid, override: { ...state.override } })))] };
  },
};

// ------------------------------------------------------------------ tracked recipe summary (also used by the HUD)
export function trackedSummary(run) {
  const st = WS.trackingStatus(run);
  if (!st) return null;
  const name = st.isModule ? t(st.def.locName) : productName(st.def);
  const need = st.lines.map((l) => ({ type: l.type, quality: l.quality, qty: l.qty, have: Math.min(l.qty, l.qty - l.missing), missing: l.missing }));
  return { id: st.id, name, art: st.def.art, craftable: st.craftable, lines: need };
}
export function trackedPill(run, { testid = 'ws-tracked', compact = false } = {}) {
  const s = trackedSummary(run);
  if (!s) return h('div', { class: 'ws-tracked none', 'data-testid': testid }, t('ws.tracked_none'));
  return h('div', { class: `ws-tracked ${s.craftable ? 'ready' : ''}`, 'data-testid': testid, 'data-ready': s.craftable ? '1' : '0' },
    icon(s.art, 'xs'),
    h('b', {}, s.name),
    compact ? null : h('span', { class: 'ws-tracked-lines' }, ...s.lines.map((l) => h('span', { class: l.missing ? 'bad' : 'ok' }, `${t(`mat.${l.type}.name`)} ${t(`quality.short.${l.quality}`)}+ ${l.have}/${l.qty}`))),
    s.craftable ? h('span', { class: 'ok' }, t('ws.tracked_ready')) : null);
}

/** Workshop modal body. state: {tab, sel, override}. cb: {select, setTab, act, confirmDismantle, rerender}. */
export function workshopBody(run, state, cb) {
  state.override = state.override || {};
  const tabs = h('div', { class: 'ws-tabs', role: 'tablist' }, ...WS_TABS.map((k) => onTap(h('button', { class: `btn tab ${state.tab === k ? 'on' : ''}`, type: 'button', role: 'tab', 'data-testid': `ws-tab-${k}` }, t(`ws.tab.${k}`)), () => cb.setTab(k))));
  const view = TAB_BUILDERS[state.tab](run, state, cb);
  const info = inspect(run.inventory);
  const w = run.workshop;
  const foot = h('div', { class: 'ws-foot' },
    h('span', { class: 'slot-counter', 'data-testid': 'ws-satchel-counter' }, t('inv.slots', { used: info.used, cap: info.capacity })),
    h('span', { class: 'dim', 'data-testid': 'ws-loadout-counter' }, t('ws.loadout_short', { e: w.equipment.filter(Boolean).length, m: WS.activeModules(run).length, c: w.consumables.filter(Boolean).length })),
    trackedPill(run, { compact: true }),
    cb.flash ? h('span', { class: `ws-flash ${cb.flash.cls || ''}`, 'data-testid': 'ws-flash' }, cb.flash.text) : null,
  );
  return [tabs,
    h('div', { class: `ws-main tab-${state.tab}`, 'data-testid': `ws-panel-${state.tab}` },
      h('div', { class: 'ws-col ws-list', 'data-testid': 'ws-list' }, ...[].concat(view.list).filter(Boolean)),
      h('div', { class: 'ws-col ws-center', 'data-testid': 'ws-center' }, ...[].concat(view.detail).filter(Boolean)),
      h('div', { class: 'ws-col ws-side', 'data-testid': 'ws-side' }, ...[].concat(view.action || []).filter(Boolean))),
    foot];
}

/** Satchel → Equipment tab (outside the Workshop): loadout, rack, equip/unequip/use. */
export function equipmentBody(run, state, cb, { readonly }) {
  const w = run.workshop;
  if (!w) return [];
  const row = (uid, where, i) => {
    const it = uid ? w.items[uid] : null;
    const def = it ? itemDef(it) : null;
    const btns = [];
    if (it && !readonly) {
      if (where === 'rack') { const ep = WS.equipPreview(run, uid); btns.push(actionBtn(t('ws.equip'), `eq-btn-equip-${uid}`, ep.ok, () => cb.act('equip', { uid }), '')); if (!ep.ok) btns.push(h('small', { class: 'bad' }, reasonText(ep.reason))); }
      else btns.push(actionBtn(t('ws.unequip'), `eq-btn-unequip-${uid}`, w.rack.length < WS.SLOTS.rack, () => cb.act('unequip', { uid }), ''));
      if (where === 'consumables' && def.use.context === 'any') btns.push(actionBtn(t('ws.use'), `eq-btn-use-${uid}`, run.player.hp < run.player.maxHp, () => cb.act('use', { uid })));
    }
    const fx = def ? (def.use ? useText(def.use) : (def.levels ? productEffects(def, it.level) : def.effects).map(fxText).join(' · ')) : '';
    return h('div', { class: `eq-row ${it ? '' : 'empty'}`, 'data-testid': `eq-${where}-${i}` },
      def ? icon(def.art, 'sm') : h('span', { class: 'ws-slot-empty' }, '—'),
      h('div', { class: 'ws-li-t' }, h('b', {}, def ? `${t(def.locName)} ${it.kind === 'product' && def.levels ? lvText(it, def) : ''}` : t(`ws.slot.${where}`)), def ? h('small', {}, fx) : null,
        it?.modules?.length ? h('small', { class: 'dim' }, it.modules.map((m) => t(getModule(w.items[m].defId).locName)).join(', ')) : null,
        it && def.durability ? h('small', { class: it.durability ? 'dim' : 'bad' }, t('ws.durability', { n: it.durability, max: def.durability.max })) : null),
      ...btns);
  };
  return [
    h('div', { class: 'ws-sec' }, t('ws.equipment_slots', { n: w.equipment.filter(Boolean).length, max: WS.SLOTS.equipment }), ' · ', t('ws.modules_owned', { n: WS.activeModules(run).length, max: WS.SLOTS.modules })),
    ...w.equipment.map((u, i) => row(u, 'equipment', i)),
    h('div', { class: 'ws-sec' }, t('ws.consumable_slots', { n: w.consumables.filter(Boolean).length, max: WS.SLOTS.consumables })),
    ...w.consumables.map((u, i) => row(u, 'consumables', i)),
    h('div', { class: 'ws-sec' }, t('ws.rack', { n: w.rack.length, max: WS.SLOTS.rack })),
    ...(w.rack.length ? w.rack.map((u, i) => row(u, 'rack', i)) : [empty(t('ws.rack_empty'))]),
    h('div', { class: 'ws-sec' }, t('ws.tracked_title')), trackedPill(run, { testid: 'eq-tracked' }),
    readonly ? h('span', { class: 'status-line locked' }, t('ws.no_swap_combat')) : null,
  ];
}

