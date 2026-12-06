// Material allocation for recipe-style requirements ({type, quality(min), qty}).
// Never spends a more valuable quality on its own: each line takes the LOWEST qualifying quality
// first; the player can explicitly pick a quality per line (override). Pure — no mutation.
import { matId, inspect } from '../inventory/inventoryService.js';
import { QUALITY_ORDER, qRank } from './workshopData.js';

/**
 * @param inv     run.inventory
 * @param lines   [{type, quality, qty}] (quality = minimum accepted)
 * @param opts    { allowHigher=true, override: { [lineIndex]: quality } }
 * @returns { ok, consume:[{mat,qty}], lines:[{type, quality, qty, have, use:[{mat,qty}], missing}], missing:[...] }
 */
export function allocate(inv, lines, { allowHigher = true, override = {} } = {}) {
  const left = { ...inspect(inv).totals };
  // Strictest lines first so a Damaged+ line never steals the only Intact unit an Intact+ line needs.
  const order = lines.map((l, i) => i).sort((a, b) => qRank(lines[b].quality) - qRank(lines[a].quality) || a - b);
  const out = lines.map((l) => ({ ...l, use: [], have: 0, missing: 0 }));
  for (const i of order) {
    const l = lines[i];
    const min = qRank(l.quality);
    let quals = allowHigher ? QUALITY_ORDER.slice(min) : [l.quality];
    const forced = override[i];
    if (forced) {
      if (qRank(forced) < min || (!allowHigher && forced !== l.quality)) return { ok: false, reason: 'invalid_quality_choice', line: i };
      quals = [forced, ...quals.filter((q) => q !== forced)];
    }
    out[i].have = quals.reduce((s, q) => s + (left[matId(l.type, q)] || 0), 0);
    let need = l.qty;
    for (const q of quals) {
      if (!need) break;
      const id = matId(l.type, q);
      const k = Math.min(need, left[id] || 0);
      if (k > 0) { out[i].use.push({ mat: id, qty: k }); left[id] -= k; need -= k; }
    }
    out[i].missing = need;
  }
  const missing = out.filter((l) => l.missing > 0);
  const acc = new Map();
  for (const l of out) for (const u of l.use) acc.set(u.mat, (acc.get(u.mat) || 0) + u.qty);
  const consume = [...acc.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([mat, qty]) => ({ mat, qty }));
  return { ok: missing.length === 0, consume, lines: out, missing, reason: missing.length ? 'insufficient_materials' : null };
}

/** How many units of `type` at >= `quality` the inventory holds. */
export function countAtLeast(inv, type, quality) {
  const t = inspect(inv).totals;
  return QUALITY_ORDER.slice(qRank(quality)).reduce((s, q) => s + (t[matId(type, q)] || 0), 0);
}
