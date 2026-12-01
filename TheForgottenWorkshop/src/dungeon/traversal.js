// DungeonGridService: the single authority for tile movement legality and fog-of-war.
import { DIRS, opposite, cellKey } from './grid.js';

export class DungeonGridService {
  constructor(topology) {
    this.topo = topology;
    this.byKey = new Map(topology.rooms.map((r) => [cellKey(r.x, r.y), r]));
    this.byId = new Map(topology.rooms.map((r) => [r.id, r]));
  }
  room(x, y) { return this.byKey.get(cellKey(x, y)) || null; }
  roomById(id) { return this.byId.get(id) || null; }
  gateBetween(a, b) {
    return this.topo.gates.find((g) => (g.from === a.id && g.to === b.id) || (g.from === b.id && g.to === a.id)) || null;
  }
  /** Returns { ok, reason, target, gate } for a step from (x,y) in direction dir. */
  probe(x, y, dir) {
    const here = this.room(x, y);
    if (!here) return { ok: false, reason: 'no_room' };
    if (!here.edges[dir]) return { ok: false, reason: 'wall' };
    const target = this.room(x + DIRS[dir].dx, y + DIRS[dir].dy);
    if (!target || !target.edges[opposite(dir)]) return { ok: false, reason: 'edge_mismatch' };
    const gate = this.gateBetween(here, target);
    if (gate && gate.state !== 'open') return { ok: false, reason: 'sealed', gate, target };
    return { ok: true, target };
  }
  /** Fog: reveal current tile, its open neighbours and straight line of sight along facing. */
  reveal(fog, pose) {
    const add = (r, visited) => {
      const k = cellKey(r.x, r.y);
      if (!fog.seen.includes(k)) fog.seen.push(k);
      if (visited && !fog.visited.includes(k)) fog.visited.push(k);
    };
    const here = this.room(pose.x, pose.y);
    if (!here) return;
    add(here, true);
    for (let d = 0; d < 4; d++) {
      if (!here.edges[d]) continue;
      const n = this.room(here.x + DIRS[d].dx, here.y + DIRS[d].dy);
      if (n) add(n, false);
    }
    let cur = here;
    for (let i = 0; i < 4; i++) {
      if (!cur.edges[pose.facing]) break;
      const n = this.room(cur.x + DIRS[pose.facing].dx, cur.y + DIRS[pose.facing].dy);
      if (!n) break;
      add(n, false);
      cur = n;
    }
  }
}
