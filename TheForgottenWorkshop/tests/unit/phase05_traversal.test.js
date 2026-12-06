// Phase 05 · C/K: hold-to-walk safety guard, speed profile, route reasons, room ambience data and
// the asset registry metadata contract.
import { describe, it, expect } from 'vitest';
import { walkStopReason, stepProfile, routeHints, isInteractable } from '../../src/dungeon/walkGuard.js';
import { DungeonGridService } from '../../src/dungeon/traversal.js';
import { CONTENT } from '../../src/core/contentRegistry.js';
import { buildAssetManifest } from '../../assets/assetManifest.js';
import { ENEMY_DEFS } from '../../src/enemies/enemyRegistry.js';

// hand-made topology: S(0,0) entrance -- corridor (0,-1) -- corridor (0,-2) fork: N combat (0,-3), E corridor (1,-2) -> gate -> (2,-2)
const R = (id, x, y, kind, edges) => ({ id, x, y, kind, edges });
const topo = {
  rooms: [
    R('a', 0, 0, 'entrance', [true, false, false, false]),
    R('b', 0, -1, 'corridor', [true, false, true, false]),
    R('c', 0, -2, 'corridor', [true, true, true, false]),
    R('d', 0, -3, 'combat', [false, false, true, false]),
    R('e', 1, -2, 'corridor', [false, true, false, true]),
    R('f', 2, -2, 'boss', [false, false, false, true]),
    R('w', 0, 1, 'workshop', [true, false, false, false]),
  ],
  gates: [{ from: 'e', to: 'f', state: 'sealed' }],
};
// DIRS: 0=N(dy-1) 1=E 2=S 3=W
const run = (x, y, facing, over = {}) => ({ pose: { x, y, facing }, resolvedRooms: [], fog: { seen: [], visited: [] }, ...over });
const grid = new DungeonGridService(topo);

describe('Phase 05 hold-to-walk guard', () => {
  it('keeps walking in a plain corridor, stops on release / modal', () => {
    expect(walkStopReason(grid, run(0, -1, 0))).toBeNull();
    expect(walkStopReason(grid, run(0, -1, 0), { held: false }).reason).toBe('released');
    expect(walkStopReason(grid, run(0, -1, 0), { modal: true }).reason).toBe('modal');
  });
  it('stops at a fork, before an unresolved fight, at a sealed gate and at a dead end', () => {
    expect(walkStopReason(grid, run(0, -2, 0))).toMatchObject({ reason: 'fork', exits: 2 });
    const r = run(0, -2, 0); // came from the south; with the east branch closed it is just "enemy ahead"
    const noFork = new DungeonGridService({ ...topo, rooms: topo.rooms.map((x) => (x.id === 'c' ? { ...x, edges: [true, false, true, false] } : x)) });
    expect(walkStopReason(noFork, r)).toMatchObject({ reason: 'enemy' });
    expect(walkStopReason(noFork, { ...r, resolvedRooms: ['d'] })).toBeNull();
    expect(walkStopReason(grid, run(1, -2, 1))).toMatchObject({ reason: 'gate' });
    expect(walkStopReason(grid, run(0, -1, 1))).toMatchObject({ reason: 'fork' }); // facing a wall but two ways on
    // a bend is announced with its direction; a real dead end is 'wall'
    const bend = new DungeonGridService({ rooms: [R('p', 0, 0, 'corridor', [false, true, true, false]), R('q', 1, 0, 'corridor', [false, false, false, true]), R('s', 0, 1, 'corridor', [true, false, false, false])], gates: [] });
    expect(walkStopReason(bend, run(0, 0, 0))).toMatchObject({ reason: 'turn_right' });
    expect(walkStopReason(bend, run(1, 0, 1))).toMatchObject({ reason: 'wall' });
  });
  it('stops on interactable rooms only (workshop always; cache/safe/event once; cleared fights are walked through)', () => {
    expect(walkStopReason(grid, run(0, 1, 0))).toMatchObject({ reason: 'room' });
    expect(isInteractable({ id: 'x', kind: 'cache' }, { resolvedRooms: [] })).toBe(true);
    expect(isInteractable({ id: 'x', kind: 'cache' }, { resolvedRooms: ['x'] })).toBe(false);
    expect(isInteractable({ id: 'x', kind: 'combat' }, { resolvedRooms: ['x'] })).toBe(false);
    expect(isInteractable({ id: 'x', kind: 'workshop' }, { resolvedRooms: ['x'] })).toBe(true);
  });
  it('backwards walking looks behind (came-from = facing)', () => {
    // standing in b facing south, walking backwards toward c (north): c is a fork -> but guard runs on b
    expect(walkStopReason(grid, run(0, -1, 2), { backwards: true })).toBeNull();
  });
  it('speed profile: accelerate, cruise, decelerate', () => {
    expect(stepProfile({ chained: false, willStop: false })).toBe('in');
    expect(stepProfile({ chained: true, willStop: false })).toBe('linear');
    expect(stepProfile({ chained: true, willStop: true })).toBe('out');
    expect(stepProfile({ chained: false, willStop: true })).toBe('inOut');
  });
  it('route reasons only use what the player has seen', () => {
    const r = run(0, -2, 0);
    expect(routeHints(grid, r).map((x) => [x.rel, x.what])).toEqual([['ahead', 'unknown'], ['right', 'unknown'], ['back', 'unknown']]);
    r.fog.seen = ['0,-3', '1,-2', '0,-1']; r.fog.visited = ['0,-1'];
    expect(Object.fromEntries(routeHints(grid, r).map((x) => [x.rel, x.what]))).toEqual({ ahead: 'enemy', right: 'unknown', back: 'visited' });
    const atGate = run(1, -2, 1, { fog: { seen: [], visited: [] } });
    expect(routeHints(grid, atGate).find((x) => x.rel === 'ahead').what).toBe('gate');
  });
});

describe('Phase 05 environmental identity + asset metadata', () => {
  it('every room kind has a lighting ambience', () => {
    for (const rk of Object.values(CONTENT.roomKinds)) {
      expect(rk.ambience.lamp).toMatch(/^#[0-9a-f]{6}$/i);
      expect(rk.ambience.lampScale).toBeGreaterThan(0.5);
    }
    expect(CONTENT.roomKinds.workshop.ambience.lamp).not.toBe(CONTENT.roomKinds.elite.ambience.lamp);
  });
  it('asset manifest: unique stable ids, regions inside [0,1], enemy part layers carry mask + pivot + variants', () => {
    const m = buildAssetManifest({ surfaceTex: 512, atlasTex: 2048, handsTex: 512 });
    const ids = m.entries.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of m.entries) {
      expect(e.size.w).toBeGreaterThan(0);
      if (e.region) for (const k of ['u0', 'v0', 'u1', 'v1']) { expect(e.region[k]).toBeGreaterThanOrEqual(0); expect(e.region[k]).toBeLessThanOrEqual(1); }
    }
    // every enemy art + every part layer used by content is described
    for (const en of ENEMY_DEFS.values()) {
      expect(ids).toContain(`${en.art}:base`);
      for (const p of en.parts || []) {
        const e = m.entries.find((x) => x.id === `${en.art}:${p.layer}`);
        expect(e, `${en.art}:${p.layer}`).toBeTruthy();
        expect(e.mask).toBe('part-alpha');
        expect(e.pivot).toBeTruthy();
        expect(ids).toContain(`${en.art}:${p.layer}:broken`);
      }
    }
    expect(m.entries.filter((e) => e.kind === 'badge').length).toBe(Object.values(CONTENT.roomKinds).filter((r) => r.badgeArt).length);
  });
});
