// WorkshopService: the single domain authority for run-scope crafting (Phase 05).
// Every operation = pure preview (validate + compute) -> atomic commit on RunState. A preview that
// is not ok never mutates anything; the commit only runs after the full plan is known to succeed.
// Materials move exclusively through InventoryService (atomic remove/add). Double submits are
// rejected by the transaction ledger (txId). Called only through GameController.
import { getProduct, getModule, getRecipe, getBlueprint, MODULES, RECIPES, WORKSHOP_RULES as R, startingBlueprints, maxLevel, socketsAt, moduleCompatible, qRank, productEffects, blueprintsFor } from './workshopData.js';
import { allocate } from './materialAlloc.js';
import { syncDerivedStats } from './equipmentRules.js';
import { removeBundleAtomic, planAdd, normalizeBundle, matId, inspect, CAPACITY_LEVELS } from '../inventory/inventoryService.js';
import { getCardDef, effectiveDef, canUpgradeCard, makeInstance } from '../cards/cardRegistry.js';
import { nextUid } from '../combat/combatState.js';
import { getEnemyDef } from '../enemies/enemyRegistry.js';
import { partDef } from '../salvage/partRules.js';

export const SLOTS = R.slots;

export function createWorkshopState(character) {
  const start = startingBlueprints(character);
  return {
    v: 1,
    blueprints: [...start],
    discovered: Object.fromEntries(start.map((id) => [id, { source: 'start' }])),
    tracked: null,
    items: {},
    equipment: Array(SLOTS.equipment).fill(null),
    consumables: Array(SLOTS.consumables).fill(null),
    rack: [],
    tx: { seq: 0, recent: [] },
    stats: { crafted: 0, modulesCrafted: 0, upgraded: 0, converted: 0, dismantled: 0, repaired: 0, installed: 0, cardsUpgraded: 0, expanded: 0, consumablesUsed: 0 },
  };
}

// ------------------------------------------------------------------ queries
export const ws = (run) => run.workshop;
export const item = (run, uid) => run.workshop.items[uid] || null;
export function itemLocation(run, uid) {
  const w = run.workshop;
  let i = w.equipment.indexOf(uid);
  if (i >= 0) return { where: 'equipment', index: i };
  i = w.consumables.indexOf(uid);
  if (i >= 0) return { where: 'consumables', index: i };
  i = w.rack.indexOf(uid);
  if (i >= 0) return { where: 'rack', index: i };
  const it = w.items[uid];
  if (it?.attachedTo) return { where: 'attached', to: it.attachedTo };
  return null;
}
export const knowsRecipe = (run, recipeId) => run.workshop.blueprints.includes(getRecipe(recipeId).blueprint);
export const knownRecipes = (run) => run.workshop.blueprints.map((b) => getBlueprint(b).recipes[0]);
/** Active (equipped) modules — the canonical 3 module slots. */
export function activeModules(run) {
  const w = run.workshop;
  return w.equipment.filter(Boolean).flatMap((u) => w.items[u]?.modules || []);
}
const rackFree = (w) => SLOTS.rack - w.rack.length;

// ------------------------------------------------------------------ transaction ledger
function txCheck(w, txId) {
  if (txId && w.tx.recent.some((t) => t.id === txId)) return { ok: false, reason: 'duplicate_tx' };
  return { ok: true };
}
function txRecord(w, txId, op, detail = {}) {
  w.tx.seq += 1;
  w.tx.recent.push({ id: txId || `auto_${w.tx.seq}`, seq: w.tx.seq, op, ...detail });
  if (w.tx.recent.length > R.txLedgerKeep) w.tx.recent.splice(0, w.tx.recent.length - R.txLedgerKeep);
}

// ------------------------------------------------------------------ craft
/** Where a newly crafted thing would go. Equipment auto-equips into a free slot, else the rack. */
function placementFor(w, kind, qty) {
  const place = [];
  let rack = rackFree(w);
  const eq = w.equipment.map((x) => x === null);
  const cs = w.consumables.map((x) => x === null);
  for (let n = 0; n < qty; n++) {
    if (kind === 'equipment') { const i = eq.indexOf(true); if (i >= 0) { eq[i] = false; place.push({ where: 'equipment', index: i }); continue; } }
    if (kind === 'consumable') { const i = cs.indexOf(true); if (i >= 0) { cs[i] = false; place.push({ where: 'consumables', index: i }); continue; } }
    if (rack > 0) { rack--; place.push({ where: 'rack' }); continue; }
    return { ok: false, reason: 'rack_full' };
  }
  return { ok: true, place };
}

export function craftPreview(run, recipeId, override = {}) {
  const w = run.workshop;
  let recipe;
  try { recipe = getRecipe(recipeId); } catch { return { ok: false, reason: 'unknown_recipe' }; }
  const product = getProduct(recipe.product);
  const known = knowsRecipe(run, recipeId);
  if (recipe.character && recipe.character !== run.character) return { ok: false, reason: 'wrong_character', recipe, product };
  const alloc = allocate(run.inventory, recipe.materials, { allowHigher: recipe.allowHigherQuality, override });
  const placement = placementFor(w, product.kind, recipe.output);
  const reason = !known ? 'unknown_blueprint' : !alloc.ok ? alloc.reason : !placement.ok ? placement.reason : null;
  return { ok: !reason, reason, recipe, product, alloc, placement, output: recipe.output, effects: productEffects(product, 0), boundCard: product.boundCard };
}

export function craft(run, recipeId, { override = {}, txId } = {}) {
  const w = run.workshop;
  const t = txCheck(w, txId); if (!t.ok) return t;
  const pv = craftPreview(run, recipeId, override);
  if (!pv.ok) return { ok: false, reason: pv.reason, missing: pv.alloc?.missing };
  const r = removeBundleAtomic(run.inventory, pv.alloc.consume);
  if (!r.ok) return r;
  const made = [];
  for (const pl of pv.placement.place) {
    const uid = nextUid(run, 'w');
    const def = pv.product;
    const it = { uid, kind: def.kind === 'consumable' ? 'consumable' : 'product', defId: def.id, level: 0, modules: [] };
    if (def.durability) it.durability = def.durability.max;
    if (def.boundCard) it.boundCard = { uid: nextUid(run, 'c'), upgrade: 0 };
    w.items[uid] = it;
    if (pl.where === 'equipment') w.equipment[pl.index] = uid;
    else if (pl.where === 'consumables') w.consumables[pl.index] = uid;
    else w.rack.push(uid);
    if (pl.where === 'equipment') attachBoundCard(run, it);
    made.push({ uid, defId: def.id, where: pl.where });
  }
  w.stats.crafted += 1;
  syncDerivedStats(run);
  txRecord(w, txId, 'craft', { recipe: recipeId, consumed: pv.alloc.consume });
  return { ok: true, made, consumed: pv.alloc.consume, product: pv.product.id };
}

// ------------------------------------------------------------------ modules (craft / install / uninstall)
export function moduleCraftPreview(run, moduleId, override = {}) {
  let md;
  try { md = getModule(moduleId); } catch { return { ok: false, reason: 'unknown_module' }; }
  if (md.character && md.character !== run.character) return { ok: false, reason: 'wrong_character', module: md };
  const alloc = allocate(run.inventory, md.recipe.materials, { allowHigher: md.recipe.allowHigherQuality, override });
  const space = rackFree(run.workshop) > 0;
  const reason = !alloc.ok ? alloc.reason : !space ? 'rack_full' : null;
  return { ok: !reason, reason, module: md, alloc };
}
export function craftModule(run, moduleId, { override = {}, txId } = {}) {
  const w = run.workshop;
  const t = txCheck(w, txId); if (!t.ok) return t;
  const pv = moduleCraftPreview(run, moduleId, override);
  if (!pv.ok) return { ok: false, reason: pv.reason, missing: pv.alloc?.missing };
  const r = removeBundleAtomic(run.inventory, pv.alloc.consume);
  if (!r.ok) return r;
  const uid = nextUid(run, 'w');
  w.items[uid] = { uid, kind: 'module', defId: moduleId, attachedTo: null };
  w.rack.push(uid);
  w.stats.modulesCrafted += 1;
  txRecord(w, txId, 'craft_module', { module: moduleId, consumed: pv.alloc.consume });
  return { ok: true, uid, consumed: pv.alloc.consume };
}

export function installPreview(run, moduleUid, productUid) {
  const w = run.workshop;
  const m = w.items[moduleUid], p = w.items[productUid];
  if (!m || m.kind !== 'module') return { ok: false, reason: 'not_a_module' };
  if (!p || p.kind !== 'product') return { ok: false, reason: 'not_a_product' };
  if (m.attachedTo) return { ok: false, reason: 'already_installed' };
  const md = getModule(m.defId), pd = getProduct(p.defId);
  if (md.character && md.character !== run.character) return { ok: false, reason: 'wrong_character' };
  if (!moduleCompatible(md, pd)) return { ok: false, reason: 'incompatible' };
  if ((p.modules || []).length >= socketsAt(pd, p.level)) return { ok: false, reason: 'no_free_socket' };
  const equipped = w.equipment.includes(productUid);
  if (equipped) {
    const active = activeModules(run);
    if (active.length >= SLOTS.modules) return { ok: false, reason: 'module_slots_full' };
    if (md.unique && active.some((u) => w.items[u].defId === md.id)) return { ok: false, reason: 'unique_module_active' };
  }
  return { ok: true, module: md, product: pd, equipped };
}
export function installModule(run, moduleUid, productUid, { txId } = {}) {
  const w = run.workshop;
  const t = txCheck(w, txId); if (!t.ok) return t;
  const pv = installPreview(run, moduleUid, productUid);
  if (!pv.ok) return pv;
  w.rack.splice(w.rack.indexOf(moduleUid), 1);
  w.items[productUid].modules = [...(w.items[productUid].modules || []), moduleUid];
  w.items[moduleUid].attachedTo = productUid;
  w.stats.installed += 1;
  syncDerivedStats(run);
  txRecord(w, txId, 'install', { module: moduleUid, product: productUid });
  return { ok: true };
}
export function uninstallModule(run, moduleUid, { txId } = {}) {
  const w = run.workshop;
  const t = txCheck(w, txId); if (!t.ok) return t;
  const m = w.items[moduleUid];
  if (!m || m.kind !== 'module' || !m.attachedTo) return { ok: false, reason: 'not_installed' };
  if (rackFree(w) <= 0) return { ok: false, reason: 'rack_full' };
  const p = w.items[m.attachedTo];
  p.modules = p.modules.filter((u) => u !== moduleUid);
  m.attachedTo = null;
  w.rack.push(moduleUid);
  syncDerivedStats(run);
  txRecord(w, txId, 'uninstall', { module: moduleUid });
  return { ok: true };
}

// ------------------------------------------------------------------ equip / unequip (outside combat, anywhere)
function attachBoundCard(run, it) {
  const def = getProduct(it.defId);
  if (!def.boundCard || !it.boundCard) return;
  if (run.deck.some((c) => c.uid === it.boundCard.uid)) return; // never duplicated
  run.deck.push({ ...makeInstance(it.boundCard.uid, def.boundCard, it.boundCard.upgrade || 0), bound: it.uid });
}
function detachBoundCard(run, it) {
  if (!it.boundCard) return;
  const i = run.deck.findIndex((c) => c.uid === it.boundCard.uid);
  if (i >= 0) { it.boundCard.upgrade = run.deck[i].upgrade || 0; run.deck.splice(i, 1); }
}

export function equipPreview(run, uid, slot = null) {
  const w = run.workshop;
  const it = w.items[uid];
  if (!it || it.kind === 'module') return { ok: false, reason: 'not_equippable' };
  const loc = itemLocation(run, uid);
  if (loc?.where !== 'rack') return { ok: false, reason: 'not_in_rack' };
  const own = getProduct(it.defId).character;
  if (own && own !== run.character) return { ok: false, reason: 'wrong_character' }; // Phase 06 compatibility
  const list = it.kind === 'consumable' ? w.consumables : w.equipment;
  const idx = slot ?? list.indexOf(null);
  if (idx < 0 || idx >= list.length) return { ok: false, reason: 'slots_full' };
  const swapOut = list[idx];
  if (it.kind === 'product') {
    const pd = getProduct(it.defId);
    const others = w.equipment.filter((u, i) => u && i !== idx).flatMap((u) => w.items[u].modules || []);
    const mine = it.modules || [];
    if (others.length + mine.length > SLOTS.modules) return { ok: false, reason: 'module_slots_full' };
    for (const mu of mine) { const md = getModule(w.items[mu].defId); if (md.unique && others.some((o) => w.items[o].defId === md.id)) return { ok: false, reason: 'unique_module_active' }; }
    return { ok: true, slot: idx, swapOut, def: pd };
  }
  return { ok: true, slot: idx, swapOut, def: getProduct(it.defId) };
}
export function equip(run, uid, slot = null) {
  const w = run.workshop;
  const pv = equipPreview(run, uid, slot);
  if (!pv.ok) return pv;
  const it = w.items[uid];
  const list = it.kind === 'consumable' ? w.consumables : w.equipment;
  w.rack.splice(w.rack.indexOf(uid), 1);
  if (pv.swapOut) { if (it.kind === 'product') detachBoundCard(run, w.items[pv.swapOut]); w.rack.push(pv.swapOut); }
  list[pv.slot] = uid;
  if (it.kind === 'product') attachBoundCard(run, it);
  syncDerivedStats(run);
  txRecord(w, null, 'equip', { uid, slot: pv.slot });
  return { ok: true, slot: pv.slot, swapped: pv.swapOut };
}
export function unequip(run, uid) {
  const w = run.workshop;
  const loc = itemLocation(run, uid);
  if (!loc || !['equipment', 'consumables'].includes(loc.where)) return { ok: false, reason: 'not_equipped' };
  if (rackFree(w) <= 0) return { ok: false, reason: 'rack_full' };
  w[loc.where][loc.index] = null;
  w.rack.push(uid);
  if (loc.where === 'equipment') detachBoundCard(run, w.items[uid]);
  syncDerivedStats(run);
  txRecord(w, null, 'unequip', { uid });
  return { ok: true };
}

// ------------------------------------------------------------------ product upgrade
export function upgradePreview(run, uid, override = {}) {
  const it = run.workshop.items[uid];
  if (!it || it.kind !== 'product') return { ok: false, reason: 'not_upgradeable' };
  const def = getProduct(it.defId);
  if (it.level >= maxLevel(def)) return { ok: false, reason: 'max_level', def, level: it.level };
  const recipe = getRecipe(getBlueprint(def.blueprint).recipes[0]);
  const step = recipe.upgrades.find((u) => u.level === it.level + 1);
  if (!step) return { ok: false, reason: 'max_level', def };
  const alloc = allocate(run.inventory, step.materials, { allowHigher: true, override });
  return { ok: alloc.ok, reason: alloc.reason, def, level: it.level, next: it.level + 1, before: productEffects(def, it.level), after: productEffects(def, it.level + 1),
    socketsBefore: socketsAt(def, it.level), socketsAfter: socketsAt(def, it.level + 1), alloc, materials: step.materials };
}
export function upgradeProduct(run, uid, { override = {}, txId } = {}) {
  const w = run.workshop;
  const t = txCheck(w, txId); if (!t.ok) return t;
  const pv = upgradePreview(run, uid, override);
  if (!pv.ok) return { ok: false, reason: pv.reason, missing: pv.alloc?.missing };
  const r = removeBundleAtomic(run.inventory, pv.alloc.consume);
  if (!r.ok) return r;
  w.items[uid].level = pv.next; // same uid, same slot, same modules, same bound card
  w.stats.upgraded += 1;
  syncDerivedStats(run);
  txRecord(w, txId, 'upgrade', { uid, level: pv.next, consumed: pv.alloc.consume });
  return { ok: true, level: pv.next, consumed: pv.alloc.consume };
}

// ------------------------------------------------------------------ dismantle product / module
export function dismantlePreview(run, uid) {
  const w = run.workshop;
  const it = w.items[uid];
  if (!it) return { ok: false, reason: 'no_item' };
  const loc = itemLocation(run, uid);
  if (it.kind === 'module' && it.attachedTo) return { ok: false, reason: 'uninstall_first' };
  const def = it.kind === 'module' ? getModule(it.defId) : getProduct(it.defId);
  if (it.kind === 'consumable') return { ok: false, reason: 'not_dismantlable', def };
  const bundle = normalizeBundle(def.dismantle || []);
  const freed = loc?.where === 'rack' ? 1 : 0;
  const returningModules = it.modules || [];
  if (returningModules.length > rackFree(w) + freed) return { ok: false, reason: 'rack_full', def, bundle };
  const plan = bundle.length ? planAdd(run.inventory, bundle) : { ok: true };
  if (!plan.ok) return { ok: false, reason: 'inventory_full', missingSlots: plan.missingSlots, def, bundle };
  return { ok: true, def, bundle, modules: returningModules.map((u) => w.items[u].defId), boundCard: it.boundCard ? def.boundCard : null,
    loses: it.kind === 'product' && loc?.where === 'equipment' ? productEffects(def, it.level) : [], equipped: loc?.where === 'equipment', level: it.level || 0 };
}
export function dismantleItem(run, uid, { confirmed = false, txId } = {}) {
  const w = run.workshop;
  if (!confirmed) return { ok: false, reason: 'not_confirmed' };
  const t = txCheck(w, txId); if (!t.ok) return t;
  const pv = dismantlePreview(run, uid);
  if (!pv.ok) return pv;
  const it = w.items[uid];
  const loc = itemLocation(run, uid);
  if (pv.bundle.length) { const plan = planAdd(run.inventory, pv.bundle); run.inventory.slots = plan.slots; }
  if (loc.where === 'equipment') { detachBoundCard(run, it); w.equipment[loc.index] = null; }
  else if (loc.where === 'consumables') w.consumables[loc.index] = null;
  else if (loc.where === 'rack') w.rack.splice(loc.index, 1);
  for (const mu of it.modules || []) { w.items[mu].attachedTo = null; w.rack.push(mu); }
  delete w.items[uid];
  w.stats.dismantled += 1;
  syncDerivedStats(run);
  txRecord(w, txId, 'dismantle', { uid, defId: it.defId, returned: pv.bundle });
  return { ok: true, returned: pv.bundle, modules: pv.modules };
}

// ------------------------------------------------------------------ repair
export function repairPreview(run, uid, override = {}) {
  const it = run.workshop.items[uid];
  if (!it || it.kind !== 'product') return { ok: false, reason: 'not_repairable' };
  const def = getProduct(it.defId);
  if (!def.durability) return { ok: false, reason: 'not_repairable', def };
  const missing = def.durability.max - it.durability;
  if (missing <= 0) return { ok: false, reason: 'full_durability', def, durability: it.durability, max: def.durability.max };
  const lines = def.repair.perPoint.map((l) => ({ ...l, qty: l.qty * missing }));
  const alloc = allocate(run.inventory, lines, { allowHigher: true, override });
  return { ok: alloc.ok, reason: alloc.reason, def, durability: it.durability, max: def.durability.max, restore: missing, alloc, materials: lines };
}
export function repair(run, uid, { override = {}, txId } = {}) {
  const w = run.workshop;
  const t = txCheck(w, txId); if (!t.ok) return t;
  const pv = repairPreview(run, uid, override);
  if (!pv.ok) return { ok: false, reason: pv.reason, missing: pv.alloc?.missing };
  const r = removeBundleAtomic(run.inventory, pv.alloc.consume);
  if (!r.ok) return r;
  w.items[uid].durability = pv.max;
  w.stats.repaired += 1;
  txRecord(w, txId, 'repair', { uid, restored: pv.restore, consumed: pv.alloc.consume });
  return { ok: true, restored: pv.restore, consumed: pv.alloc.consume };
}

// ------------------------------------------------------------------ material conversion
export function convertPreview(run, type, from, times = 1) {
  const rule = R.convert.find((c) => c.from === from);
  if (!rule) return { ok: false, reason: 'invalid_conversion' };
  if (!MATERIAL_TYPES_SET.has(type)) return { ok: false, reason: 'invalid_material' };
  if (!(Number.isInteger(times) && times >= 1 && times <= 20)) return { ok: false, reason: 'invalid_qty' };
  const take = [{ mat: matId(type, from), qty: rule.ratio * times }];
  const give = [{ mat: matId(type, rule.to), qty: times }];
  const have = inspect(run.inventory).totals[take[0].mat] || 0;
  if (have < take[0].qty) return { ok: false, reason: 'insufficient_materials', take, give, have };
  const copy = { capacity: run.inventory.capacity, slots: run.inventory.slots.map((s) => (s ? { ...s } : null)) };
  removeBundleAtomic(copy, take);
  const plan = planAdd(copy, give);
  if (!plan.ok) return { ok: false, reason: 'inventory_full', take, give, have };
  return { ok: true, take, give, have, rule, slotsAfter: plan.slots };
}
const MATERIAL_TYPES_SET = new Set(['cloth', 'stuffing', 'wood', 'metal', 'mechanism', 'ornament']);
export function convert(run, type, from, times = 1, { txId } = {}) {
  const w = run.workshop;
  const t = txCheck(w, txId); if (!t.ok) return t;
  const pv = convertPreview(run, type, from, times);
  if (!pv.ok) return pv;
  run.inventory.slots = pv.slotsAfter; // removal + insertion planned together on a copy (atomic)
  w.stats.converted += times;
  txRecord(w, txId, 'convert', { take: pv.take, give: pv.give });
  return { ok: true, take: pv.take, give: pv.give };
}

// ------------------------------------------------------------------ inventory expansion
export function expandPreview(run, override = {}) {
  const cap = run.inventory.capacity;
  const step = R.inventoryUpgrades.find((u) => u.to > cap);
  if (!step) return { ok: false, reason: 'max_capacity', capacity: cap };
  const alloc = allocate(run.inventory, step.materials, { allowHigher: true, override });
  return { ok: alloc.ok, reason: alloc.reason, capacity: cap, next: step.to, alloc, materials: step.materials };
}
export function expandInventory(run, { override = {}, txId } = {}) {
  const w = run.workshop;
  const t = txCheck(w, txId); if (!t.ok) return t;
  const pv = expandPreview(run, override);
  if (!pv.ok) return { ok: false, reason: pv.reason, missing: pv.alloc?.missing };
  if (!CAPACITY_LEVELS.includes(pv.next)) return { ok: false, reason: 'invalid_capacity' };
  const r = removeBundleAtomic(run.inventory, pv.alloc.consume);
  if (!r.ok) return r;
  run.inventory.slots = [...run.inventory.slots, ...Array(pv.next - pv.capacity).fill(null)];
  run.inventory.capacity = pv.next;
  w.stats.expanded += 1;
  txRecord(w, txId, 'expand', { to: pv.next, consumed: pv.alloc.consume });
  return { ok: true, capacity: pv.next, consumed: pv.alloc.consume };
}

// ------------------------------------------------------------------ card upgrade
export function cardUpgradeLines(def) {
  const aff = R.cardUpgrade.affinity[def.type];
  const spec = R.cardUpgrade.cost[def.rarity];
  if (!aff || !spec) return null;
  return spec.map(([, quality, qty]) => ({ type: aff, quality, qty }));
}
export function cardUpgradePreview(run, cardUid, override = {}) {
  const inst = run.deck.find((c) => c.uid === cardUid);
  if (!inst) return { ok: false, reason: 'no_card' };
  const def = getCardDef(inst.defId);
  if (!canUpgradeCard(inst)) return { ok: false, reason: inst.upgrade > 0 ? 'already_upgraded' : 'not_upgradeable', def };
  const lines = cardUpgradeLines(def);
  if (!lines) return { ok: false, reason: 'not_upgradeable', def };
  const alloc = allocate(run.inventory, lines, { allowHigher: true, override });
  return { ok: alloc.ok, reason: alloc.reason, def, before: effectiveDef(inst.defId, 0), after: effectiveDef(inst.defId, 1), alloc, materials: lines, bound: inst.bound || null };
}
export function upgradeCard(run, cardUid, { override = {}, txId } = {}) {
  const w = run.workshop;
  const t = txCheck(w, txId); if (!t.ok) return t;
  const pv = cardUpgradePreview(run, cardUid, override);
  if (!pv.ok) return { ok: false, reason: pv.reason, missing: pv.alloc?.missing };
  const r = removeBundleAtomic(run.inventory, pv.alloc.consume);
  if (!r.ok) return r;
  const inst = run.deck.find((c) => c.uid === cardUid);
  inst.upgrade = 1; // this instance only; other copies of the same card are independent
  if (inst.bound && w.items[inst.bound]?.boundCard) w.items[inst.bound].boundCard.upgrade = 1;
  w.stats.cardsUpgraded += 1;
  txRecord(w, txId, 'card_upgrade', { card: cardUid, defId: inst.defId, consumed: pv.alloc.consume });
  return { ok: true, card: cardUid, consumed: pv.alloc.consume };
}

// ------------------------------------------------------------------ consumables
export function consumableUse(run, uid) {
  const it = run.workshop.items[uid];
  if (!it || it.kind !== 'consumable') return null;
  return getProduct(it.defId).use;
}
/** Out-of-combat use (only 'any'-context consumables; healing is the only out-of-combat effect). */
export function useConsumableOutside(run, uid) {
  const w = run.workshop;
  const loc = itemLocation(run, uid);
  const use = consumableUse(run, uid);
  if (!use || loc?.where !== 'consumables') return { ok: false, reason: 'not_usable' };
  if (use.context !== 'any') return { ok: false, reason: 'combat_only' };
  const heal = use.effects.filter((e) => e.op === 'heal').reduce((s, e) => s + e.amount, 0);
  if (run.player.hp >= run.player.maxHp) return { ok: false, reason: 'full_hp' };
  const before = run.player.hp;
  run.player.hp = Math.min(run.player.maxHp, run.player.hp + heal);
  w.consumables[loc.index] = null;
  delete w.items[uid];
  w.stats.consumablesUsed += 1;
  txRecord(w, null, 'use', { uid });
  return { ok: true, healed: run.player.hp - before };
}
/** Removes a used consumable after the combat pipeline resolved it (called by CombatService). */
export function consumeConsumable(run, uid) {
  const w = run.workshop;
  const loc = itemLocation(run, uid);
  if (loc?.where !== 'consumables') return false;
  w.consumables[loc.index] = null;
  delete w.items[uid];
  w.stats.consumablesUsed += 1;
  return true;
}

// ------------------------------------------------------------------ recipe tracking + salvage guidance
export function track(run, id) {
  const w = run.workshop;
  if (id === null) { w.tracked = null; return { ok: true, tracked: null }; }
  if (RECIPES.has(id)) {
    const rc = getRecipe(id);
    if (!knowsRecipe(run, id)) return { ok: false, reason: 'unknown_blueprint' };
    if (rc.character && rc.character !== run.character) return { ok: false, reason: 'wrong_character' };
  } else if (!MODULES.has(id)) return { ok: false, reason: 'unknown_recipe' };
  w.tracked = id;
  return { ok: true, tracked: id };
}
/** Pure: what the tracked recipe needs right now (no RNG, no mutation). */
export function trackingStatus(run) {
  const id = run.workshop?.tracked;
  if (!id) return null;
  const isModule = MODULES.has(id);
  const lines = isModule ? getModule(id).recipe.materials : getRecipe(id).materials;
  const alloc = allocate(run.inventory, lines, { allowHigher: true });
  const def = isModule ? getModule(id) : getProduct(getRecipe(id).product);
  return { id, isModule, def, lines: alloc.lines, craftable: alloc.ok, missing: alloc.missing };
}
/** Which outcomes of an enemy part would supply a still-missing tracked line at sufficient quality. */
export function partGuidance(run, enemyDefId, partId) {
  const st = trackingStatus(run);
  if (!st || st.craftable) return null;
  const edef = getEnemyDef(enemyDefId);
  if (edef.role === 'support' || edef.supportOnly) return null;
  let pd;
  try { pd = partDef(enemyDefId, partId); } catch { return null; }
  if (!pd.loot) return null;
  const supplies = (items) => {
    if (!items) return false;
    for (const it of normalizeBundle(items)) {
      const [type, q] = [it.mat.slice(0, it.mat.lastIndexOf('_')), it.mat.split('_').pop()];
      if (st.missing.some((l) => l.type === type && qRank(q) >= qRank(l.quality))) return true;
    }
    return false;
  };
  const out = { broken: supplies(pd.loot.broken), removed: supplies(pd.loot.removed), pristine: supplies(pd.loot.pristine) };
  return out.broken || out.removed || out.pristine ? out : null;
}

// ------------------------------------------------------------------ validation (save load / tests)
export function validateWorkshop(run) {
  const w = run.workshop;
  const errors = [];
  if (!w) return ['workshop missing'];
  for (const k of ['blueprints', 'items', 'equipment', 'consumables', 'rack', 'tx']) if (w[k] === undefined) errors.push(`workshop.${k} missing`);
  if (errors.length) return errors;
  if (w.equipment.length !== SLOTS.equipment || w.consumables.length !== SLOTS.consumables) errors.push('workshop slot count');
  if (w.rack.length > SLOTS.rack) errors.push('rack over capacity');
  for (const b of w.blueprints) { try { getBlueprint(b); } catch { errors.push('unknown blueprint ' + b); } }
  const placed = [...w.equipment.filter(Boolean), ...w.consumables.filter(Boolean), ...w.rack];
  if (new Set(placed).size !== placed.length) errors.push('item placed twice');
  for (const [uid, it] of Object.entries(w.items)) {
    if (it.uid !== uid) errors.push('item uid mismatch');
    try { it.kind === 'module' ? getModule(it.defId) : getProduct(it.defId); } catch { errors.push('unknown item def ' + it.defId); continue; }
    const where = itemLocation(run, uid);
    if (!where) errors.push('orphan item ' + uid);
    if (it.kind === 'module' && it.attachedTo && !w.items[it.attachedTo]?.modules?.includes(uid)) errors.push('module attachment mismatch');
    if (it.kind === 'product') {
      const def = getProduct(it.defId);
      if (it.level < 0 || it.level > maxLevel(def)) errors.push('bad product level');
      if ((it.modules || []).length > socketsAt(def, it.level)) errors.push('too many modules');
      if (def.durability && !(it.durability >= 0 && it.durability <= def.durability.max)) errors.push('bad durability');
    }
  }
  if (activeModules(run).length > SLOTS.modules) errors.push('active modules over cap');
  for (const c of run.deck.filter((x) => x.bound)) {
    const it = w.items[c.bound];
    if (!it || !w.equipment.includes(c.bound) || it.boundCard?.uid !== c.uid) errors.push('bound card without equipped product ' + c.uid);
  }
  for (const uid of w.equipment.filter(Boolean)) {
    const it = w.items[uid];
    if (it?.boundCard && !run.deck.some((c) => c.uid === it.boundCard.uid)) errors.push('equipped product missing bound card');
  }
  if (w.tracked && !RECIPES.has(w.tracked) && !MODULES.has(w.tracked)) errors.push('bad tracked recipe');
  return errors;
}

export { blueprintsFor };
