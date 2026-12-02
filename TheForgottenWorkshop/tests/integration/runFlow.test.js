import { describe, it, expect } from 'vitest';
import { createRun, validateRun } from '../../src/core/runState.js';
import { GameController, CMD, OBJECTIVE_REACH_GATE } from '../../src/core/commands.js';
import { EventBus } from '../../src/core/events.js';
import { SaveManager } from '../../src/save/saveManager.js';
import { MemoryBackend } from '../../src/save/backends.js';
import { createProfile, validateProfile } from '../../src/save/profile.js';
import { findPath, dirsToCommands, turnTo, resolveCombatRooms } from '../fixtures/pathing.js';

async function newSave(be) {
  const sm = new SaveManager({ backends: [be], schemaVersion: 4, contentVersion: 'it', validatePayload: validateProfile });
  await sm.init();
  return sm;
}

describe('integration: explore -> save at every commit -> kill -> resume -> objective exact-once', () => {
  it('resumes the exact pose/facing/fog/ledgers after a simulated kill at any checkpoint', async () => {
    const be = new MemoryBackend();
    let sm = await newSave(be);
    const profile = createProfile(1);
    profile.run = createRun({ seed: 'IT-RESUME', now: 1 });
    const events = new EventBus();
    let ctl = new GameController({ run: profile.run, events });
    resolveCombatRooms(profile.run, ctl.topology);
    const commits = [];
    events.on('domain:commit', () => commits.push(sm.save(profile)));
    const topo = ctl.topology;
    const { cmds } = dirsToCommands(findPath(topo, topo.entrance, topo.bossApproach), profile.run.pose.facing);
    const half = Math.floor(cmds.length / 2);
    for (const c of cmds.slice(0, half)) ctl.dispatch(c);
    await Promise.all(commits);
    const snapshot = JSON.stringify(profile.run);
    // simulated process kill: new SaveManager instance over same storage
    sm = await newSave(be);
    const loaded = await sm.load();
    expect(loaded.status).toBe('ok');
    expect(JSON.stringify(loaded.payload.run)).toBe(snapshot);
    expect(validateRun(loaded.payload.run)).toEqual([]);
    // continue from the restored state to the gate
    const restored = loaded.payload;
    ctl = new GameController({ run: restored.run, events });
    events.clear();
    const commits2 = [];
    events.on('domain:commit', () => commits2.push(sm.save(restored)));
    let completedEvents = 0;
    events.on('objective:completed', () => completedEvents++);
    for (const c of cmds.slice(half)) expect(ctl.dispatch(c).ok).toBe(true);
    for (const c of turnTo(restored.run.pose.facing, topo.gates[0].dir)) ctl.dispatch(c);
    ctl.dispatch(CMD.INTERACT);
    await Promise.all(commits2);
    // reload again and interact again: ledger prevents a second completion
    const again = await (await newSave(be)).load();
    expect(again.payload.run.ledgers.objectives[OBJECTIVE_REACH_GATE]).toBeTruthy();
    const ctl3 = new GameController({ run: again.payload.run, events });
    ctl3.dispatch(CMD.INTERACT);
    expect(completedEvents).toBe(1);
  });

  it('restart creates a new seed/topology; abandoned run is not completed', () => {
    const a = createRun({ seed: 'RUN-A', now: 1 });
    const b = createRun({ seed: 'RUN-B', now: 2 });
    expect(a.topology.hash).not.toBe(b.topology.hash);
    a.status = 'abandoned';
    const ctl = new GameController({ run: a, events: new EventBus() });
    expect(ctl.dispatch(CMD.FORWARD)).toMatchObject({ ok: false, reason: 'no_active_run' });
    expect(a.ledgers.objectives[OBJECTIVE_REACH_GATE]).toBeUndefined();
  });
});
