// Shared builders for tests: deterministic profiles at any point of the game, through the same functions the game uses.
import * as St from '../src/sim/state.js'; import * as P from '../src/sim/progress.js'; import { advance } from '../src/sim/engine.js'; import { derive } from '../src/sim/stats.js';
import { GEARS, IMPRINTS } from '../src/data/gear.js'; import { TREE } from '../src/data/skills.js'; import { NODES } from '../src/data/world.js'; import { NORMALS, ENEMIES } from '../src/data/enemies.js'; import { MU } from '../src/data/balance.js';
export { St, P, advance, derive, GEARS, MU };
export function hero(o = {}) { // {style, seed, lv, regions, tier, q, k, tree, ed, bar, items, gold, name}
  const S = St.newProfile(o.slot || 0, o.name || 'Test', o.style || 'blade', o.seed || 'kit'); S.pol.rest = 0; S.created = S.updated = S.seen = 1.7e12;
  S.ed = o.ed || 1; S.lv = o.lv || 1; S.gold = o.gold || 0;
  for (let r = 1; r <= (o.regions || 0); r++) { for (const k of ['_f', '_c']) { S.pages['page_r0' + r + k] = 1; S.coll.pages['page_r0' + r + k] = 1; } for (const n of 'abcdef') S.nodes['r0' + r + '_' + n] = { k: 40, c: 1 }; if (r <= 8) S.bossSp = r; }
  if (o.upto) for (const n of NODES) { if (n.id === o.upto) break; S.nodes[n.id] = { k: 40, c: 1 }; if (n.kind !== 'normal') { const p = 'page_r0' + n.r + (n.kind === 'mini' ? '_f' : '_c'); S.pages[p] = S.coll.pages[p] = 1; if (n.kind === 'main') S.bossSp++; } }
  if (o.tier) for (const t of [o.style || 'blade', (o.style || 'blade') === 'blade' ? 'shield' : 'focus', 'head', 'body', 'legs', 'boots', 'charm', 'ring']) { const it = P.addItem(S, P.makeItem(S, 'r0' + o.tier + '_' + t, o.q || 0, null, o.k || 0)); it.nw = 0; S.eq[GEARS[it.b].slot] = it.u; }
  if (o.tree) for (const n of TREE) if (o.tree === 'all' || o.tree.includes(n.id)) S.tree[n.id] = o.tree === 'all' ? n.max : 1;
  if (o.build) { S.bossSp = Math.max(S.bossSp, o.regions || 0); for (let pass = 0; pass < 3; pass++) for (const id of o.build.split(' ')) if (!S.tree[id]) St.allocNode(S, id); }
  if (o.bar) S.bar = o.bar.concat([null, null, null]).slice(0, 3); for (const k in o.items || {}) S.items[k] = o.items[k];
  if (o.quiver) S.quiver = o.quiver;
  const D = derive(S); S.vit = { hp: D.hp * MU, mp: D.mp * MU, st: D.st * MU }; St.syncMain(S); return S;
}
export function showcase(S) { // a lived-in journal: research, collection, imprints
  ENEMIES.forEach((e, i) => { if (e.r <= 8) S.res[e.id] = { n: e.kind === 'normal' ? [10000, 6200, 3100, 1400][i % 4] : 300 + (i % 5) * 200, k: 30 + i, s: 1 }; }); for (const b in GEARS) if (!S.coll.gear[b] && (b.charCodeAt(4) + b.charCodeAt(2)) % 4) S.coll.gear[b] = { q: b.charCodeAt(5) % 5, k: b.charCodeAt(2) % 6, n: 1 }; IMPRINTS.forEach((x, i) => { if (i % 5) S.coll.imp[x.id] = 1; }); S.stat.kills = 4200; S.stat.ticks = 20 * 3600 * 31; return S;
}
export const until = (S, fn, max = 40000, ev) => { let n = 0; while (n < max && !fn(S)) { advance(S, 1, ev || null); n++; } return n < max; };
export const clone = (o) => JSON.parse(JSON.stringify(o));
// Everything the simulation decides; wall-clock stamps are left out.
export const facts = (S) => { const c = clone(S); for (const k in c.ach) c.ach[k].t = 0; for (const k of ['created', 'updated', 'seen', 'txn']) delete c[k]; return c; };
