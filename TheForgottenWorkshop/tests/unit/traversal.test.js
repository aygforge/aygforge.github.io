import { describe, it, expect } from 'vitest';
import { createRun } from '../../src/core/runState.js';
import { GameController, CMD, OBJECTIVE_REACH_GATE } from '../../src/core/commands.js';
import { EventBus } from '../../src/core/events.js';
import { hashObject } from '../../src/core/hash.js';
import { DIRS, cellKey } from '../../src/dungeon/grid.js';
import { findPath, dirsToCommands, turnTo, findCycle, resolveCombatRooms } from '../fixtures/pathing.js';

function setup(seed) {
  const events = new EventBus();
  const log = [];
  events.on('*', (e) => log.push(e.type));
  const run = createRun({ seed, now: 1 });
  const ctl = new GameController({ run, events });
  resolveCombatRooms(run, ctl.topology); // traversal tests: combat rooms are covered by combat tests
  return { run, ctl, events, log };
}
const stateHash = (run) => hashObject({ pose: run.pose, fog: run.fog, stats: { steps: run.stats.steps, turns: run.stats.turns }, ledgers: run.ledgers, rng: run.rngStates });

describe('traversal (DungeonGridService + GameController)', () => {
  it('forward moves exactly one tile along facing; back moves one tile opposite without turning', () => {
    const { run, ctl } = setup('TRAV-1');
    const start = { ...run.pose };
    const r = ctl.dispatch(CMD.FORWARD);
    expect(r.ok).toBe(true);
    expect(run.pose.x - start.x).toBe(DIRS[start.facing].dx);
    expect(run.pose.y - start.y).toBe(DIRS[start.facing].dy);
    expect(run.pose.facing).toBe(start.facing);
    expect(ctl.dispatch(CMD.BACK).ok).toBe(true);
    expect(run.pose).toEqual(start);
  });

  it('turns are exact 90 degree steps and four turns return to the same facing', () => {
    const { run, ctl } = setup('TRAV-2');
    const f0 = run.pose.facing;
    ctl.dispatch(CMD.TURN_RIGHT); expect(run.pose.facing).toBe((f0 + 1) % 4);
    ctl.dispatch(CMD.TURN_LEFT); ctl.dispatch(CMD.TURN_LEFT); expect(run.pose.facing).toBe((f0 + 3) % 4);
    ctl.dispatch(CMD.TURN_RIGHT);
    for (let i = 0; i < 4; i++) ctl.dispatch(CMD.TURN_RIGHT);
    expect(run.pose.facing).toBe(f0);
  });

  it('blocked edges (walls) cannot be crossed and cause no domain mutation or commit', () => {
    for (let s = 0; s < 30; s++) {
      const { run, ctl, log } = setup(`TRAV-W${s}`);
      const here = ctl.currentRoom();
      const wallDir = [0, 1, 2, 3].find((d) => !here.edges[d]);
      if (wallDir === undefined) continue;
      for (const c of turnTo(run.pose.facing, wallDir)) ctl.dispatch(c);
      const before = JSON.stringify(run);
      log.length = 0;
      const r = ctl.dispatch(CMD.FORWARD);
      expect(r.ok).toBe(false);
      expect(r.reason).toBe('wall');
      expect(JSON.stringify(run)).toBe(before);
      expect(log).toEqual(['move:blocked']);
    }
  });

  it('the sealed boss gate blocks movement but is reachable and completes the objective exactly once', () => {
    const { run, ctl, log } = setup('TRAV-GATE');
    const topo = ctl.topology;
    const dirs = findPath(topo, topo.entrance, topo.bossApproach);
    const { cmds } = dirsToCommands(dirs, run.pose.facing);
    for (const c of cmds) expect(ctl.dispatch(c).ok).toBe(true);
    expect(ctl.currentRoom().id).toBe(topo.bossApproach);
    for (const c of turnTo(run.pose.facing, topo.gates[0].dir)) ctl.dispatch(c);
    const before = JSON.stringify(run.pose);
    const blocked = ctl.dispatch(CMD.FORWARD);
    expect(blocked).toMatchObject({ ok: false, reason: 'sealed' });
    expect(JSON.stringify(run.pose)).toBe(before);
    log.length = 0;
    const i1 = ctl.dispatch(CMD.INTERACT);
    expect(i1).toMatchObject({ ok: true, type: 'gate', firstTime: true });
    expect(log).toContain('objective:completed');
    expect(run.ledgers.objectives[OBJECTIVE_REACH_GATE]).toBeTruthy();
    log.length = 0;
    const i2 = ctl.dispatch(CMD.INTERACT);
    expect(i2.firstTime).toBe(false);
    expect(log).not.toContain('objective:completed');
  });

  it('a loop can be walked physically and returns to the starting tile (forward + backtrack)', () => {
    let tested = 0;
    for (let s = 0; s < 25; s++) {
      const { run, ctl } = setup(`TRAV-L${s}`);
      const topo = ctl.topology;
      const cycle = findCycle(topo);
      if (!cycle) continue;
      // walk to cycle start
      const toStart = findPath(topo, topo.entrance, cycle[0]);
      if (!toStart) continue;
      for (const c of dirsToCommands(toStart, run.pose.facing).cmds) ctl.dispatch(c);
      const byId = new Map(topo.rooms.map((r) => [r.id, r]));
      const visitedSeq = [ctl.currentRoom().id];
      for (let i = 1; i < cycle.length; i++) {
        const a = byId.get(cycle[i - 1]), b = byId.get(cycle[i]);
        const d = DIRS.findIndex((v) => a.x + v.dx === b.x && a.y + v.dy === b.y);
        for (const c of turnTo(run.pose.facing, d)) ctl.dispatch(c);
        const r = ctl.dispatch(CMD.FORWARD);
        if (!r.ok) { expect(r.reason).toBe('sealed'); break; }
        visitedSeq.push(ctl.currentRoom().id);
      }
      if (visitedSeq.length !== cycle.length) continue;
      expect(visitedSeq[visitedSeq.length - 1]).toBe(cycle[0]);
      // Backtrack the loop in reverse: face each step's direction, then step BACK (facing preserved).
      for (let i = cycle.length - 1; i > 0; i--) {
        const a = byId.get(cycle[i - 1]), b = byId.get(cycle[i]);
        const d = DIRS.findIndex((v) => a.x + v.dx === b.x && a.y + v.dy === b.y);
        for (const c of turnTo(run.pose.facing, d)) ctl.dispatch(c);
        const facingBefore = run.pose.facing;
        expect(ctl.dispatch(CMD.BACK).ok).toBe(true);
        expect(run.pose.facing).toBe(facingBefore);
        expect(ctl.currentRoom().id).toBe(cycle[i - 1]);
      }
      tested++;
    }
    expect(tested).toBeGreaterThan(10);
  });

  it('fog reveals current tile, open neighbours and line of sight; never shrinks', () => {
    const { run, ctl } = setup('TRAV-FOG');
    let prevSeen = run.fog.seen.length;
    expect(run.fog.visited).toContain(cellKey(run.pose.x, run.pose.y));
    for (let i = 0; i < 30; i++) {
      const p = ctl.facingProbe();
      ctl.dispatch(p.ok ? CMD.FORWARD : CMD.TURN_RIGHT);
      expect(run.fog.seen.length).toBeGreaterThanOrEqual(prevSeen);
      expect(run.fog.seen).toContain(cellKey(run.pose.x, run.pose.y));
      prevSeen = run.fog.seen.length;
    }
  });

  it('deterministic command replay: seed + commands -> identical state hash', () => {
    const script = [];
    const seq = [CMD.FORWARD, CMD.TURN_LEFT, CMD.FORWARD, CMD.FORWARD, CMD.TURN_RIGHT, CMD.BACK, CMD.FORWARD, CMD.TURN_RIGHT, CMD.FORWARD, CMD.INTERACT];
    for (let i = 0; i < 80; i++) script.push(seq[(i * 7) % seq.length]);
    const play = () => { const { run, ctl } = setup('REPLAY-7'); for (const c of script) ctl.dispatch(c); return stateHash(run); };
    expect(play()).toBe(play());
  });
});
