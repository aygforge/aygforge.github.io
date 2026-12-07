// WorkshopService: the single domain authority for run-scope crafting (Phase 06.1: three operations).
//   CRAFT   — equipment (one per category: Main Tool / Protection / Mechanism), Bound Card source,
//             or single-use Mechanism Belt item (three Belt slots).
//   UPGRADE — equipment Level 1 -> 2 (choose one of 2-3 specialization branches) -> 3, and cards.
//   RECYCLE — an equipped item or a Belt item back into materials (50% of what was invested).
// Every operation = pure preview (validate + compute) -> atomic commit on RunState. A preview that
// is not ok never mutates anything. Materials move only through MaterialPool (atomic spend/add).
// Double submits are rejected by the transaction ledger (txId). Called only through GameController.
import { getProduct, getRecipe, getBlueprint, RECIPES, WORKSHOP_RULES as R, startingBlueprints, maxLevel, productEffects, blueprintsFor, CATEGORIES } from './workshopData.js';
import { syncDerivedStats } from './equipmentRules.js';
import { normalizeBundle, missing, canAfford, spendBundle, addBundle } from '../inventory/materialPool.js';
import { getCardDef, effectiveDef, canUpgradeCard, makeInstance } from '../cards/cardRegistry.js';
import { nextUid } from '../combat/combatState.js';

export const BELT_SLOTS = R.belt.slots;

export function createWorkshopState(character) {
  const start = startingBlueprints(character);
  return {
    v: 2,
    blueprints: [...start],
    discovered: Object.fromEntries(start.map((id) => [id, { source: 'start' }])),
    tracked: null,
    items: {},
    equipment: Object.fromEntries(CATEGORIES.map((c) => [c, null])),
    belt: Array(BELT_SLOTS).fill(null),
    tx: { seq: 0, recent: [] },
    stats: { crafted: 0, upgraded: 0, recycled: 0, cardsUpgraded: 0, beltUsed: 0, replaced: 0 },
  };
}

// ------------------------------------------------------------------ queries
export const item = (run, uid) => run.workshop.items[uid] || null;
export function itemLocation(run, uid) {
  const w = run.workshop;
  for (const c of CATEGORIES) if (w.equipment[c] === uid) return { where: 'equipment', category: c };
  const i = w.belt.indexOf(uid);
  if (i >= 0) return { where: 'belt', index: i };
  return null;
}
export const knowsRecipe = (run, recipeId) => run.workshop.blueprints.includes(getRecipe(recipeId).blueprint);
export const knownRecipes = (run) => run.workshop.blueprints.map((b) => getBlueprint(b).recipes[0]);
const wrongChar = (run, def) => def.character && def.character !== run.character;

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
const costView = (run, lines) => ({ cost: normalizeBundle(lines), missing: missing(run.materials, lines), affordable: canAfford(run.materials, lines) });

// ------------------------------------------------------------------ bound cards
function attachBoundCard(run, it) {
  const def = getProduct(it.defId);
  if (!def.boundCard || !it.boundCard) return;
  if (run.deck.some((c) => c.uid === it.boundCard.uid)) return; // never duplicated
  run.deck.push({ ...makeInstance(it.boundCard.uid, def.boundCard, it.boundCard.upgrade || 0), bound: it.uid });
}
function detachBoundCard(run, it) {
  if (!it?.boundCard) return;
  const i = run.deck.findIndex((c) => c.uid === it.boundCard.uid);
  if (i >= 0) { it.boundCard.upgrade = run.deck[i].upgrade || 0; run.deck.splice(i, 1); }
}

// ------------------------------------------------------------------ recycle value
/** floor(refundPct%) of every invested material, per type: always strictly below what was paid. */
export function recycleRefund(it) {
  return normalizeBundle((it.invested || []).map((l) => ({ material: l.material, qty: Math.floor((l.qty * R.recycle.refundPct) / 100) })).filter((l) => l.qty > 0));
}

// ------------------------------------------------------------------ CRAFT
/**
 * Equipment goes to its category: free -> equipped; occupied -> replacement (the old item is
 * recycled in the same transaction, only with `replace: true`). Belt items go to a free Belt slot;
 * a full Belt needs an explicit slot to replace (that item is recycled). Nothing is spent first.
 */
export function craftPreview(run, recipeId, { beltSlot = null } = {}) {
  const w = run.workshop;
  let recipe;
  try { recipe = getRecipe(recipeId); } catch { return { ok: false, reason: 'unknown_recipe' }; }
  const product = getProduct(recipe.product);
  if (wrongChar(run, recipe)) return { ok: false, reason: 'wrong_character', recipe, product };
  const known = knowsRecipe(run, recipeId);
  const cv = costView(run, recipe.materials);
  let place = null;
  if (product.kind === 'equipment') {
    const cur = w.equipment[product.category];
    place = { where: 'equipment', category: product.category, replaces: cur, refund: cur ? recycleRefund(w.items[cur]) : [], replacesDef: cur ? w.items[cur].defId : null };
  } else {
    const free = w.belt.indexOf(null);
    const idx = beltSlot ?? (free >= 0 ? free : null);
    const cur = idx === null ? null : w.belt[idx];
    place = { where: 'belt', index: idx, replaces: cur, refund: cur ? recycleRefund(w.items[cur]) : [], replacesDef: cur ? w.items[cur].defId : null, beltFull: free < 0 };
  }
  const reason = !known ? 'unknown_blueprint' : !cv.affordable ? 'insufficient' : place.where === 'belt' && place.index === null ? 'belt_full' : null;
  return { ok: !reason, reason, recipe, product, ...cv, place, effects: productEffects(product, 0), boundCard: product.boundCard, needsConfirm: !!place.replaces };
}

export function craft(run, recipeId, { replace = false, beltSlot = null, txId } = {}) {
  const w = run.workshop;
  const t = txCheck(w, txId); if (!t.ok) return t;
  if (run.combat) return { ok: false, reason: 'in_combat' };
  const pv = craftPreview(run, recipeId, { beltSlot });
  if (!pv.ok) return { ok: false, reason: pv.reason, missing: pv.missing };
  if (pv.place.replaces && !replace) return { ok: false, reason: 'needs_replace_confirm', replaces: pv.place.replaces };
  const r = spendBundle(run.materials, pv.recipe.materials);
  if (!r.ok) return r;
  let refund = [];
  if (pv.place.replaces) refund = removeItem(run, pv.place.replaces).refund;
  const uid = nextUid(run, 'w');
  const def = pv.product;
  const it = { uid, kind: def.kind, defId: def.id, level: 0, branch: null, invested: normalizeBundle(pv.recipe.materials) };
  if (def.boundCard) it.boundCard = { uid: nextUid(run, 'c'), upgrade: 0 };
  w.items[uid] = it;
  if (def.kind === 'equipment') { w.equipment[def.category] = uid; attachBoundCard(run, it); }
  else w.belt[pv.place.index] = uid;
  w.stats.crafted += 1;
  if (pv.place.replaces) w.stats.replaced += 1;
  syncDerivedStats(run);
  txRecord(w, txId, 'craft', { recipe: recipeId, consumed: pv.cost, replaced: pv.place.replacesDef, refund });
  return { ok: true, made: { uid, defId: def.id, where: pv.place.where }, consumed: pv.cost, replaced: pv.place.replacesDef, refund, product: def.id };
}

/** Removes an owned item (detaches its Bound Card) and refunds the recycle value. Internal. */
function removeItem(run, uid) {
  const w = run.workshop;
  const it = w.items[uid];
  const loc = itemLocation(run, uid);
  if (loc?.where === 'equipment') { detachBoundCard(run, it); w.equipment[loc.category] = null; }
  if (loc?.where === 'belt') w.belt[loc.index] = null;
  const refund = recycleRefund(it);
  if (refund.length) addBundle(run.materials, refund);
  delete w.items[uid];
  w.stats.recycled += 1;
  return { refund };
}

// ------------------------------------------------------------------ RECYCLE
export function recyclePreview(run, uid) {
  const it = run.workshop.items[uid];
  if (!it || !itemLocation(run, uid)) return { ok: false, reason: 'not_owned' };
  return { ok: true, def: getProduct(it.defId), refund: recycleRefund(it), invested: it.invested || [], boundCard: it.boundCard ? getProduct(it.defId).boundCard : null };
}
export function recycle(run, uid, { confirmed = false, txId } = {}) {
  const w = run.workshop;
  const t = txCheck(w, txId); if (!t.ok) return t;
  if (run.combat) return { ok: false, reason: 'in_combat' };
  const pv = recyclePreview(run, uid);
  if (!pv.ok) return pv;
  if (!confirmed) return { ok: false, reason: 'needs_confirm' };
  const { refund } = removeItem(run, uid);
  syncDerivedStats(run);
  txRecord(w, txId, 'recycle', { defId: pv.def.id, refund });
  return { ok: true, refund, defId: pv.def.id };
}

// ------------------------------------------------------------------ UPGRADE (equipment)
export function upgradePreview(run, uid, branch = null) {
  const it = run.workshop.items[uid];
  if (!it || it.kind !== 'equipment') return { ok: false, reason: 'not_upgradeable' };
  const def = getProduct(it.defId);
  if (it.level >= maxLevel(def)) return { ok: false, reason: 'max_level', def, level: it.level };
  const recipe = getRecipe(getBlueprint(def.blueprint).recipes[0]);
  const step = recipe.upgrades[it.level];
  if (!step) return { ok: false, reason: 'max_level', def };
  const choosing = it.level + 1 === R.branchLevel - 1 && !it.branch;
  const options = choosing ? def.branches.map((b) => ({ id: b.id, fromModule: b.fromModule, effects: b.effects, after: productEffects(def, it.level + 1, b.id) })) : [];
  const pick = choosing ? branch : it.branch;
  const cv = costView(run, step.materials);
  const reason = choosing && !def.branches.some((b) => b.id === branch) ? 'choose_branch' : !cv.affordable ? 'insufficient' : null;
  return { ok: !reason, reason, def, level: it.level, next: it.level + 1, choosing, options, branch: pick,
    before: productEffects(def, it.level, it.branch), after: productEffects(def, it.level + 1, pick), ...cv, materials: step.materials };
}
export function upgradeProduct(run, uid, { branch = null, txId } = {}) {
  const w = run.workshop;
  const t = txCheck(w, txId); if (!t.ok) return t;
  if (run.combat) return { ok: false, reason: 'in_combat' };
  const pv = upgradePreview(run, uid, branch);
  if (!pv.ok) return { ok: false, reason: pv.reason, missing: pv.missing };
  const r = spendBundle(run.materials, pv.materials);
  if (!r.ok) return r;
  const it = w.items[uid];
  it.level = pv.next; // same uid, same category, same bound card
  if (pv.choosing) it.branch = pv.branch;
  it.invested = normalizeBundle([...(it.invested || []), ...pv.materials]);
  w.stats.upgraded += 1;
  syncDerivedStats(run);
  txRecord(w, txId, 'upgrade', { uid, level: pv.next, branch: it.branch, consumed: pv.cost });
  return { ok: true, level: pv.next, branch: it.branch, consumed: pv.cost };
}

// ------------------------------------------------------------------ UPGRADE (cards)
export function cardUpgradeLines(def) {
  const material = R.cardUpgrade.affinity[def.type];
  const qty = R.cardUpgrade.cost[def.rarity];
  if (!material || !qty) return null;
  return [{ material, qty }];
}
export function cardUpgradePreview(run, cardUid) {
  const inst = run.deck.find((c) => c.uid === cardUid);
  if (!inst) return { ok: false, reason: 'no_card' };
  const def = getCardDef(inst.defId);
  if (!canUpgradeCard(inst)) return { ok: false, reason: inst.upgrade > 0 ? 'already_upgraded' : 'not_upgradeable', def };
  const lines = cardUpgradeLines(def);
  if (!lines) return { ok: false, reason: 'not_upgradeable', def };
  const cv = costView(run, lines);
  return { ok: cv.affordable, reason: cv.affordable ? null : 'insufficient', def, before: effectiveDef(inst.defId, 0), after: effectiveDef(inst.defId, 1), ...cv, materials: lines, bound: inst.bound || null };
}
export function upgradeCard(run, cardUid, { txId } = {}) {
  const w = run.workshop;
  const t = txCheck(w, txId); if (!t.ok) return t;
  if (run.combat) return { ok: false, reason: 'in_combat' };
  const pv = cardUpgradePreview(run, cardUid);
  if (!pv.ok) return { ok: false, reason: pv.reason, missing: pv.missing };
  const r = spendBundle(run.materials, pv.materials);
  if (!r.ok) return r;
  const inst = run.deck.find((c) => c.uid === cardUid);
  inst.upgrade = 1; // this instance only; other copies of the same card are independent
  if (inst.bound && w.items[inst.bound]?.boundCard) w.items[inst.bound].boundCard.upgrade = 1;
  w.stats.cardsUpgraded += 1;
  txRecord(w, txId, 'card_upgrade', { card: cardUid, defId: inst.defId, consumed: pv.cost });
  return { ok: true, card: cardUid, consumed: pv.cost };
}

// ------------------------------------------------------------------ Mechanism Belt
export function beltUse(run, uid) {
  const it = run.workshop?.items[uid];
  if (!it || it.kind !== 'belt' || itemLocation(run, uid)?.where !== 'belt') return null;
  return getProduct(it.defId).use;
}
/** The crafted instance is consumed for the run (called by CombatService before resolving). */
export function consumeBeltItem(run, uid) {
  const w = run.workshop;
  const loc = itemLocation(run, uid);
  if (loc?.where !== 'belt') return false;
  w.belt[loc.index] = null;
  delete w.items[uid];
  w.stats.beltUsed += 1;
  return true;
}

// ------------------------------------------------------------------ recipe tracking
export function track(run, id) {
  const w = run.workshop;
  if (id === null) { w.tracked = null; return { ok: true, tracked: null }; }
  if (!RECIPES.has(id)) return { ok: false, reason: 'unknown_recipe' };
  const rc = getRecipe(id);
  if (!knowsRecipe(run, id)) return { ok: false, reason: 'unknown_blueprint' };
  if (wrongChar(run, rc)) return { ok: false, reason: 'wrong_character' };
  w.tracked = id;
  return { ok: true, tracked: id };
}
/** Pure: what the tracked recipe needs right now (no RNG, no mutation). */
export function trackingStatus(run) {
  const id = run.workshop?.tracked;
  if (!id) return null;
  const rc = getRecipe(id);
  return { id, def: getProduct(rc.product), lines: normalizeBundle(rc.materials), craftable: canAfford(run.materials, rc.materials), missing: missing(run.materials, rc.materials) };
}

// ------------------------------------------------------------------ validation (save load / tests)
export function validateWorkshop(run) {
  const w = run.workshop;
  const errors = [];
  if (!w) return ['workshop missing'];
  for (const k of ['blueprints', 'items', 'equipment', 'belt', 'tx']) if (w[k] === undefined) errors.push(`workshop.${k} missing`);
  if (errors.length) return errors;
  if (w.belt.length !== BELT_SLOTS) errors.push('belt slot count');
  for (const c of Object.keys(w.equipment)) if (!CATEGORIES.includes(c)) errors.push('unknown category ' + c);
  for (const b of w.blueprints) { try { getBlueprint(b); } catch { errors.push('unknown blueprint ' + b); } }
  const placed = [...CATEGORIES.map((c) => w.equipment[c]).filter(Boolean), ...w.belt.filter(Boolean)];
  if (new Set(placed).size !== placed.length) errors.push('item placed twice');
  for (const [uid, it] of Object.entries(w.items)) {
    if (it.uid !== uid) errors.push('item uid mismatch');
    let def;
    try { def = getProduct(it.defId); } catch { errors.push('unknown item def ' + it.defId); continue; }
    const where = itemLocation(run, uid);
    if (!where) errors.push('orphan item ' + uid);
    if (it.kind !== def.kind) errors.push('item kind mismatch');
    if (where?.where === 'equipment' && def.category !== where.category) errors.push('equipment in wrong category');
    if (it.kind === 'equipment') {
      if (it.level < 0 || it.level > maxLevel(def)) errors.push('bad product level');
      if (it.branch && !def.branches.some((b) => b.id === it.branch)) errors.push('bad branch');
      if (it.level >= R.branchLevel - 1 && !it.branch) errors.push('missing branch');
    }
    if (wrongChar(run, def)) errors.push('other artisan item ' + it.defId);
  }
  for (const c of run.deck.filter((x) => x.bound)) {
    const it = w.items[c.bound];
    if (!it || itemLocation(run, c.bound)?.where !== 'equipment' || it.boundCard?.uid !== c.uid) errors.push('bound card without equipped product ' + c.uid);
  }
  for (const c of CATEGORIES) {
    const it = w.items[w.equipment[c]];
    if (it?.boundCard && !run.deck.some((d) => d.uid === it.boundCard.uid)) errors.push('equipped product missing bound card');
  }
  if (w.tracked && !RECIPES.has(w.tracked)) errors.push('bad tracked recipe');
  return errors;
}

export { blueprintsFor };
