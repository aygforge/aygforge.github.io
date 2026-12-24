// What the autoplayer buys in town: healing first, then mana and arrows for the styles that need them.
import * as St from '../src/sim/state.js';
import { arrowWorth } from '../src/sim/engine.js'; import { ENEMY } from '../src/data/enemies.js'; import { NODES } from '../src/data/world.js'; import { nodeCleared, nodeOpen } from '../src/sim/stats.js';
import { CONSUMABLE, ARROWS } from '../src/data/gear.js';
export function shopping(S, style) {
  if (!St.inTown(S)) return; const r = St.shopRegion(S), have = (l) => l.reduce((a, id) => a + (S.items[id] || 0), 0), best = r >= 5 ? 'g' : r >= 2 ? 'm' : 's';
  const buy = (id, n, share) => { const c = CONSUMABLE[id]; let left = S.gold * share; while ((S.items[id] || 0) < n && left >= c.price && St.buyItem(S, id, 1).ok) left -= c.price; };
  if (style === 'bow') { buy('arrow_steel', 300, 0.5); const n = NODES.find(x => !nodeCleared(S, x.id) && nodeOpen(S, x.id)); if (n) { const e = Object.values(ENEMY).filter(x => x.r === n.r), st = { def: 30, res: 24 }; let best = null, w = 1.08; for (const id of ARROWS) if (CONSUMABLE[id].r <= r) { const x = e.reduce((a, y) => a + arrowWorth(id, y, st) / arrowWorth('arrow_steel', y, st), 0) / e.length; if (x > w) { w = x; best = id; } } if (best) buy(best, 200, 0.25); } }
  if (style === 'staff') buy('potion_mp_' + best, 12, 0.35);
  if (have(['potion_hp_s', 'potion_hp_m', 'potion_hp_g']) < 14) buy('potion_hp_' + best, 10, 0.5);
}
