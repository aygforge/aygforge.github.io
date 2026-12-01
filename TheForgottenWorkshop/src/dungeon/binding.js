// Content + decor binding. Every value is derived from (seed, biome, x, y) only, so the
// result is identical regardless of exploration order or which other tiles were bound first.
import { Rng, deriveSeed } from '../core/rng.js';
import { toHex32 } from '../core/hash.js';

export const BINDING_VERSION = 1;

/** Wall slots: each closed wall has 2 slots (left/right half as seen from tile centre). */
const WALL_SLOTS = [-0.9, 0.9];

export function bindRoom(seed, biomeId, room, decorSet) {
  const rng = new Rng(deriveSeed(seed, 'binding', biomeId, BINDING_VERSION, room.x, room.y));
  const bindingId = `b_${toHex32(deriveSeed(seed, 'bindingId', biomeId, room.x, room.y))}`;
  const variant = {
    wallTint: rng.int(0, 3),
    floorTint: rng.int(0, 3),
    beam: rng.chance(0.5),
  };
  const placements = [];
  const used = new Set();
  const closed = [0, 1, 2, 3].filter((d) => !room.edges[d]);
  const special = room.kind !== 'corridor';
  const byAnchor = (anchors) => decorSet.decor.filter((d) => anchors.includes(d.anchor) && !used.has(d.id));
  const take = (anchors) => {
    const pool = byAnchor(anchors);
    if (!pool.length) return null;
    const d = rng.weighted(pool, (x) => x.weight);
    used.add(d.id);
    return d;
  };

  // Centerpiece for special rooms goes against the wall facing the main entry (deterministic).
  let centerWall = -1;
  const centerDef = decorSet.centerpieces[room.kind];
  if (special && centerDef && room.kind !== 'boss' && closed.length) {
    centerWall = closed[rng.int(0, closed.length - 1)];
    placements.push({ decorId: `center_${room.kind}`, builder: centerDef.builder, art: centerDef.art, size: centerDef.size || null, anchor: 'wall', side: centerWall, slot: 0, jitter: rng.range(-0.08, 0.08), tint: rng.int(0, 3) });
  }

  // Wall slots
  let lights = 0;
  for (const side of closed) {
    for (let si = 0; si < WALL_SLOTS.length; si++) {
      if (side === centerWall) continue;
      if (!rng.chance(special ? 0.55 : 0.62)) continue;
      const d = take(lights === 0 && rng.chance(0.55) ? ['wall'] : ['wall', 'wallHigh']);
      if (!d) continue;
      if (d.light) lights++;
      placements.push({ decorId: d.id, builder: d.builder, art: d.art, size: d.size || null, anchor: d.anchor, side, slot: WALL_SLOTS[si], jitter: rng.range(-0.12, 0.12), tint: rng.int(0, 3) });
    }
  }
  // Lantern guarantee on special rooms and roughly every other corridor tile so the lighting rhythm reads.
  if (lights === 0 && closed.length && (special || rng.chance(0.4))) {
    const side = closed[rng.int(0, closed.length - 1)];
    const def = decorSet.decor.find((d) => d.light);
    placements.push({ decorId: def.id, builder: def.builder, art: def.art, size: null, anchor: 'wall', side, slot: 0, high: true, jitter: 0, tint: 0 });
  }
  // Floor corners: only where both adjacent walls are closed (never blocks the walk line).
  for (let c = 0; c < 4; c++) {
    const a = c; const b = (c + 1) % 4; // corner between side a and side b
    if (room.edges[a] || room.edges[b]) continue;
    if (!rng.chance(0.5)) continue;
    const d = take(['corner']);
    if (d) placements.push({ decorId: d.id, builder: d.builder, art: d.art, size: d.size || null, anchor: 'corner', corner: c, jitter: rng.range(-0.1, 0.1), tint: rng.int(0, 3) });
  }
  // Ceiling corner cobwebs and hanging ceiling decor.
  if (rng.chance(0.45)) {
    const d = take(['ceilingCorner']);
    if (d) placements.push({ decorId: d.id, builder: d.builder, art: d.art, anchor: 'ceilingCorner', corner: rng.int(0, 3), jitter: 0, tint: 0 });
  }
  if (rng.chance(0.3)) {
    const d = take(['ceiling']);
    if (d) placements.push({ decorId: d.id, builder: d.builder, art: d.art, size: d.size || null, anchor: 'ceiling', axis: rng.int(0, 1), jitter: rng.range(-0.2, 0.2), tint: rng.int(0, 3) });
  }
  return { roomId: room.id, bindingId, variant, decor: placements };
}

export function bindAll(topo, decorSet, order = null) {
  const rooms = order ? order.map((id) => topo.rooms.find((r) => r.id === id)) : topo.rooms;
  const out = {};
  for (const r of rooms) out[r.id] = bindRoom(topo.seed, topo.biome, r, decorSet);
  return out;
}
