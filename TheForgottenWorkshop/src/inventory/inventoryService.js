// InventoryService: atomic material transactions over a slot-based run inventory.
// Slots hold { mat: '<type>_<quality>', qty }; a stack never mixes type or quality; stack limit 20.
// Every operation is pure planning first (canAdd/plan) and only then commits a full copy of the
// slot array, so a failing bundle never mutates anything (no partial insertion, no silent discard).
import materialsData from '../../data/materials/materials.json';

export const MATERIALS = new Map(materialsData.materials.map((m) => [m.id, Object.freeze(m)]));
export const MATERIAL_TYPES = materialsData.types;
export const QUALITIES = materialsData.qualities;
export const STACK_LIMIT = materialsData.stackLimit;
export const CAPACITY_LEVELS = materialsData.inventory.capacityLevels;
export const START_SLOTS = materialsData.inventory.startSlots;

export const matId = (type, quality) => `${materialsData.aliases[type] || type}_${quality}`;
export function getMaterial(id) {
  const m = MATERIALS.get(id);
  if (!m) throw new Error('Unknown material ' + id);
  return m;
}

export function createInventory(capacity = START_SLOTS) {
  if (!CAPACITY_LEVELS.includes(capacity)) throw new Error('Invalid capacity ' + capacity);
  return { capacity, slots: Array.from({ length: capacity }, () => null) };
}

/** Normalise a loot list [{material, quality, qty}] or {mat: qty} into sorted [{mat, qty}] lines. */
export function normalizeBundle(items) {
  const acc = new Map();
  const list = Array.isArray(items) ? items : Object.entries(items).map(([mat, qty]) => ({ mat, qty }));
  for (const it of list) {
    const id = it.mat || matId(it.material, it.quality);
    getMaterial(id);
    if (!(Number.isInteger(it.qty) && it.qty > 0)) throw new Error('Invalid qty for ' + id);
    acc.set(id, (acc.get(id) || 0) + it.qty);
  }
  return [...acc.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([mat, qty]) => ({ mat, qty }));
}

/**
 * Plan inserting a bundle: fill existing stacks first (in slot order), then open new slots
 * (lowest free index). Returns { ok, newSlots, freeSlots, missingSlots, slots? } — no mutation.
 */
export function planAdd(inv, bundle) {
  const lines = normalizeBundle(bundle);
  const slots = inv.slots.map((s) => (s ? { ...s } : null));
  let newSlots = 0;
  for (const { mat, qty } of lines) {
    let left = qty;
    for (const s of slots) {
      if (!left) break;
      if (s && s.mat === mat && s.qty < STACK_LIMIT) {
        const take = Math.min(STACK_LIMIT - s.qty, left);
        s.qty += take;
        left -= take;
      }
    }
    while (left > 0) {
      const free = slots.findIndex((s) => s === null);
      newSlots++;
      const take = Math.min(STACK_LIMIT, left);
      if (free < 0) return { ok: false, newSlots, freeSlots: inv.slots.filter((s) => !s).length, missingSlots: countMissing(inv, lines) };
      slots[free] = { mat, qty: take };
      left -= take;
    }
  }
  return { ok: true, newSlots, freeSlots: inv.slots.filter((s) => !s).length, missingSlots: 0, slots };
}

function countMissing(inv, lines) {
  // How many more empty slots would make this bundle fit (for UI messaging).
  for (let extra = 1; extra <= 32; extra++) {
    const big = { capacity: inv.capacity + extra, slots: [...inv.slots.map((s) => (s ? { ...s } : null)), ...Array(extra).fill(null)] };
    if (planAddNoCount(big, lines)) return extra;
  }
  return Infinity;
}
function planAddNoCount(inv, lines) {
  const slots = inv.slots.map((s) => (s ? { ...s } : null));
  for (const { mat, qty } of lines) {
    let left = qty;
    for (const s of slots) { if (left && s && s.mat === mat && s.qty < STACK_LIMIT) { const k = Math.min(STACK_LIMIT - s.qty, left); s.qty += k; left -= k; } }
    while (left > 0) { const f = slots.findIndex((s) => s === null); if (f < 0) return false; slots[f] = { mat, qty: Math.min(STACK_LIMIT, left) }; left -= Math.min(STACK_LIMIT, left); }
  }
  return true;
}

export const canAddBundle = (inv, bundle) => planAdd(inv, bundle).ok;

/** Atomic insert. Returns { ok, reason?, missingSlots? }; mutates inv only on success. */
export function addBundleAtomic(inv, bundle) {
  const plan = planAdd(inv, bundle);
  if (!plan.ok) return { ok: false, reason: 'inventory_full', missingSlots: plan.missingSlots };
  inv.slots = plan.slots;
  return { ok: true };
}

/** Atomic removal (used by Phase 05 crafting): all lines must be available or nothing changes. */
export function removeBundleAtomic(inv, bundle) {
  const lines = normalizeBundle(bundle);
  const slots = inv.slots.map((s) => (s ? { ...s } : null));
  for (const { mat, qty } of lines) {
    let left = qty;
    for (let i = slots.length - 1; i >= 0 && left > 0; i--) {
      const s = slots[i];
      if (s && s.mat === mat) {
        const k = Math.min(s.qty, left);
        s.qty -= k;
        left -= k;
        if (s.qty === 0) slots[i] = null;
      }
    }
    if (left > 0) return { ok: false, reason: 'insufficient_materials', mat };
  }
  inv.slots = slots;
  return { ok: true };
}

/** Merge partial stacks of the same material (never loses items, never mixes qualities). */
export function stackMerge(inv) {
  const totals = new Map();
  const order = [];
  for (const s of inv.slots) if (s) { if (!totals.has(s.mat)) order.push(s.mat); totals.set(s.mat, (totals.get(s.mat) || 0) + s.qty); }
  const slots = [];
  for (const mat of order) { let q = totals.get(mat); while (q > 0) { const k = Math.min(STACK_LIMIT, q); slots.push({ mat, qty: k }); q -= k; } }
  if (slots.length > inv.capacity) return { ok: false, reason: 'merge_overflow' };
  inv.slots = [...slots, ...Array(inv.capacity - slots.length).fill(null)];
  return { ok: true };
}

/** Player-confirmed discard from one slot. `confirmed` must be true (UI confirmation). */
export function discardFromSlot(inv, index, qty, confirmed) {
  if (!confirmed) return { ok: false, reason: 'not_confirmed' };
  const s = inv.slots[index];
  if (!s) return { ok: false, reason: 'empty_slot' };
  if (!(Number.isInteger(qty) && qty > 0 && qty <= s.qty)) return { ok: false, reason: 'invalid_qty' };
  const slots = inv.slots.map((x) => (x ? { ...x } : null));
  slots[index].qty -= qty;
  if (slots[index].qty === 0) slots[index] = null;
  inv.slots = slots;
  return { ok: true, mat: s.mat, qty };
}

export function inspect(inv) {
  const used = inv.slots.filter(Boolean).length;
  const totals = {};
  for (const s of inv.slots) if (s) totals[s.mat] = (totals[s.mat] || 0) + s.qty;
  return { capacity: inv.capacity, used, free: inv.capacity - used, totals };
}

export function validateInventory(inv) {
  const errors = [];
  if (!inv || !Array.isArray(inv.slots)) return ['inventory missing'];
  if (!CAPACITY_LEVELS.includes(inv.capacity)) errors.push('bad capacity');
  if (inv.slots.length !== inv.capacity) errors.push('slot count != capacity');
  for (const s of inv.slots) {
    if (s === null) continue;
    if (!MATERIALS.has(s.mat)) errors.push('unknown material ' + s.mat);
    if (!(Number.isInteger(s.qty) && s.qty >= 1 && s.qty <= STACK_LIMIT)) errors.push('bad qty');
  }
  return errors;
}
