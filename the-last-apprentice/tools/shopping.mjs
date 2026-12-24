// What the autoplayer buys in town: healing first, then mana and arrows for the styles that need them.
import * as St from '../src/sim/state.js';
import { CONSUMABLE } from '../src/data/gear.js';
export function shopping(S, style) {
  if (!St.inTown(S)) return; const r = St.shopRegion(S), have = (l) => l.reduce((a, id) => a + (S.items[id] || 0), 0), best = r >= 5 ? 'g' : r >= 2 ? 'm' : 's';
  const buy = (id, n, share) => { const c = CONSUMABLE[id]; let left = S.gold * share; while ((S.items[id] || 0) < n && left >= c.price && St.buyItem(S, id, 1).ok) left -= c.price; };
  if (style === 'bow') buy('arrow_steel', 240, 0.5);
  if (style === 'staff') buy('potion_mp_' + best, 12, 0.35);
  if (have(['potion_hp_s', 'potion_hp_m', 'potion_hp_g']) < 14) buy('potion_hp_' + best, 10, 0.5);
}
