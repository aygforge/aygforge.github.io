// Phase 06.1 material economy: SIX canonical materials as six non-negative integer counters.
// No quality, no slots, no stacks, no capacity, no overflow, no pending loot. Unlimited storage is
// not unlimited income: materials only enter through RewardAuthority / atomic Workshop transactions.
import data from '../../data/materials/materials.json';

export const MATERIAL_TYPES = data.types;
export const MATERIALS = data.materials;
const BY_ID = Object.fromEntries(MATERIALS.map((m) => [m.id, m]));

export function getMaterial(id) {
  const m = BY_ID[data.aliases?.[id] || id];
  if (!m) throw new Error('Unknown material ' + id);
  return m;
}

export function createPool() { return Object.fromEntries(MATERIAL_TYPES.map((t) => [t, 0])); }

/** [{material|type|mat, qty}] -> merged [{material, qty}] in canonical order (qty > 0). */
export function normalizeBundle(items) {
  const acc = {};
  for (const it of items || []) {
    const id = getMaterial(it.material || it.type || it.mat).id;
    if (!Number.isInteger(it.qty) || it.qty < 0) throw new Error('Bad material qty ' + JSON.stringify(it));
    acc[id] = (acc[id] || 0) + it.qty;
  }
  return MATERIAL_TYPES.filter((t) => acc[t] > 0).map((t) => ({ material: t, qty: acc[t] }));
}

export const bundleTotal = (bundle) => normalizeBundle(bundle).reduce((n, b) => n + b.qty, 0);

export function missing(pool, bundle) {
  return normalizeBundle(bundle).map((b) => ({ material: b.material, qty: Math.max(0, b.qty - (pool[b.material] || 0)) })).filter((b) => b.qty > 0);
}
export const canAfford = (pool, bundle) => missing(pool, bundle).length === 0;

/** Always succeeds (no capacity). Mutates the pool. */
export function addBundle(pool, bundle) {
  const b = normalizeBundle(bundle);
  for (const { material, qty } of b) pool[material] = (pool[material] || 0) + qty;
  return { ok: true, bundle: b };
}

/** Atomic: either every line is paid or nothing changes. */
export function spendBundle(pool, bundle) {
  const need = missing(pool, bundle);
  if (need.length) return { ok: false, reason: 'insufficient', missing: need };
  for (const { material, qty } of normalizeBundle(bundle)) pool[material] -= qty;
  return { ok: true };
}

export function validatePool(pool) {
  const errors = [];
  if (!pool || typeof pool !== 'object') return ['materials missing'];
  for (const t of MATERIAL_TYPES) if (!Number.isInteger(pool[t]) || pool[t] < 0) errors.push(`material ${t} invalid (${pool[t]})`);
  for (const k of Object.keys(pool)) if (!MATERIAL_TYPES.includes(k)) errors.push('unknown material ' + k);
  return errors;
}

/** Legacy (schema <= 6) quality stacks -> plain counters (value-preserving conversion, see data). */
export function legacyToPool(slots = [], pending = []) {
  const pool = createPool();
  const val = data.legacyQualityValue;
  const add = (mat, qty) => { const [type, q] = String(mat).split('_'); const id = getMaterial(type).id; pool[id] += qty * (val[q] || 1); };
  for (const s of slots) if (s) add(s.mat, s.qty);
  for (const p of pending) for (const b of p.bundle || []) add(b.mat || `${b.material}_${b.quality || 'damaged'}`, b.qty);
  return pool;
}
