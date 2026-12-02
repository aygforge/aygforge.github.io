// TEST FIXTURE ONLY: path finding over a topology and conversion to player commands.
import { DIRS, cellKey } from '../../src/dungeon/grid.js';
import { CMD } from '../../src/core/commands.js';

export function findPath(topo, fromId, toId, { allowGate = false } = {}) {
  const byKey = new Map(topo.rooms.map((r) => [cellKey(r.x, r.y), r]));
  const byId = new Map(topo.rooms.map((r) => [r.id, r]));
  const prev = new Map([[fromId, null]]);
  const q = [byId.get(fromId)];
  while (q.length) {
    const c = q.shift();
    if (c.id === toId) break;
    for (let d = 0; d < 4; d++) {
      if (!c.edges[d]) continue;
      const n = byKey.get(cellKey(c.x + DIRS[d].dx, c.y + DIRS[d].dy));
      if (!n || prev.has(n.id)) continue;
      if (!allowGate && topo.gates.some((g) => g.state !== 'open' && ((g.from === c.id && g.to === n.id) || (g.to === c.id && g.from === n.id)))) continue;
      prev.set(n.id, { id: c.id, d });
      q.push(n);
    }
  }
  if (!prev.has(toId)) return null;
  const dirs = [];
  let cur = toId;
  while (prev.get(cur)) { const p = prev.get(cur); dirs.unshift(p.d); cur = p.id; }
  return dirs;
}

/** Convert absolute directions into turn/forward commands starting from a facing. */
export function dirsToCommands(dirs, facing) {
  const cmds = [];
  let f = facing;
  for (const d of dirs) {
    const diff = (d - f + 4) % 4;
    if (diff === 1) cmds.push(CMD.TURN_RIGHT);
    else if (diff === 3) cmds.push(CMD.TURN_LEFT);
    else if (diff === 2) { cmds.push(CMD.TURN_RIGHT, CMD.TURN_RIGHT); }
    f = d;
    cmds.push(CMD.FORWARD);
  }
  return { cmds, facing: f };
}

export function turnTo(facing, target) {
  const diff = (target - facing + 4) % 4;
  return diff === 1 ? [CMD.TURN_RIGHT] : diff === 3 ? [CMD.TURN_LEFT] : diff === 2 ? [CMD.TURN_RIGHT, CMD.TURN_RIGHT] : [];
}

/** Find one simple cycle (list of room ids, closed) using a DFS back-edge. */
export function findCycle(topo) {
  const byKey = new Map(topo.rooms.map((r) => [cellKey(r.x, r.y), r]));
  const parent = new Map();
  const depth = new Map();
  const start = topo.rooms.find((r) => r.id === topo.entrance);
  const stack = [[start, null]];
  depth.set(start.id, 0);
  const order = [];
  while (stack.length) {
    const [c, p] = stack.pop();
    if (order.includes(c.id)) continue;
    order.push(c.id);
    parent.set(c.id, p);
    for (let d = 0; d < 4; d++) {
      if (!c.edges[d]) continue;
      const n = byKey.get(cellKey(c.x + DIRS[d].dx, c.y + DIRS[d].dy));
      if (!n || n.id === p) continue;
      if (order.includes(n.id)) {
        // back edge c -> n: build cycle n ... c via parents
        const pathC = []; let x = c.id; while (x) { pathC.push(x); x = parent.get(x); }
        const pathN = []; x = n.id; while (x) { pathN.push(x); x = parent.get(x); }
        const lca = pathC.find((id) => pathN.includes(id));
        const a = pathC.slice(0, pathC.indexOf(lca) + 1);
        const b = pathN.slice(0, pathN.indexOf(lca)).reverse();
        const cyc = [...a.reverse(), ...b];
        if (cyc.length >= 4) return [...cyc, cyc[0]];
      } else stack.push([n, c.id]);
    }
  }
  return null;
}

/** TEST SETUP: mark every fight room resolved so traversal-only tests can walk anywhere.
 *  Phase 04: the elite room is a real fight too (it was an inert sealed-content room before). The boss
 *  room stays behind its gate, which these tests check is sealed. */
export function resolveCombatRooms(run, topo) {
  run.resolvedRooms = topo.rooms.filter((r) => r.kind === 'combat' || r.kind === 'elite').map((r) => r.id);
}
