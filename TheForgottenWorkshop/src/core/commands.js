// GameController: domain command pipeline  validate -> compute -> commit -> events -> (save, render).
// Presentation (tweens, audio) reacts to events and can never alter the committed outcome.
import { DungeonGridService } from '../dungeon/traversal.js';
import { runTopology } from './runState.js';
import { turnLeft, turnRight, opposite, DIRS } from '../dungeon/grid.js';
import { getRoomKind, getCharacter } from './contentRegistry.js';
import { startCombat, playCard, endTurn } from '../combat/combatService.js';
import { offerCombatReward, resolveReward } from '../combat/rewardAuthority.js';
import { bindEncounter } from '../enemies/enemyRegistry.js';

export const CMD = Object.freeze({
  FORWARD: 'move_forward',
  BACK: 'move_back',
  TURN_LEFT: 'turn_left',
  TURN_RIGHT: 'turn_right',
  INTERACT: 'interact',
  PLAY_CARD: 'play_card',
  END_TURN: 'end_turn',
  CHOOSE_REWARD: 'choose_reward',
  SKIP_REWARD: 'skip_reward',
});
const TRAVERSAL = new Set(['move_forward', 'move_back', 'turn_left', 'turn_right', 'interact']);

export const OBJECTIVE_REACH_GATE = 'p01_reach_keeper_gate';

export class GameController {
  constructor({ run, events }) {
    this.events = events;
    this.setRun(run);
  }
  setRun(run) {
    this.run = run || null;
    this.topology = run ? runTopology(run) : null;
    this.grid = run ? new DungeonGridService(this.topology) : null;
  }
  currentRoom() { return this.grid.room(this.run.pose.x, this.run.pose.y); }
  facingProbe() { const p = this.run.pose; return this.grid.probe(p.x, p.y, p.facing); }

  get character() { return getCharacter(this.run.character); }
  inCombat() { return !!(this.run && (this.run.combat || this.run.pending)); }

  /** Returns a result object; never throws for illegal player input (illegal = no mutation). */
  dispatch(type, payload = {}) {
    const run = this.run;
    if (!run || run.status !== 'active') return { ok: false, reason: 'no_active_run' };
    // Traversal is locked while a combat or its reward is unresolved.
    if (TRAVERSAL.has(type) && this.inCombat()) {
      this.events.emit('command:rejected', { type, reason: 'in_combat' });
      return { ok: false, reason: 'in_combat' };
    }
    switch (type) {
      case CMD.PLAY_CARD: return this.#combatCommand(type, () => playCard(run, this.character, payload.uid, payload.target || null));
      case CMD.END_TURN: return this.#combatCommand(type, () => endTurn(run, this.character));
      case CMD.CHOOSE_REWARD: return this.#reward(payload.index);
      case CMD.SKIP_REWARD: return this.#reward('skip');
      case CMD.FORWARD: return this.#move(run.pose.facing, 'forward');
      case CMD.BACK: return this.#move(opposite(run.pose.facing), 'back');
      case CMD.TURN_LEFT: return this.#turn(-1);
      case CMD.TURN_RIGHT: return this.#turn(1);
      case CMD.INTERACT: return this.#interact();
      default: return { ok: false, reason: 'unknown_command' };
    }
  }

  #move(dir, kind) {
    const run = this.run;
    const from = { ...run.pose };
    const res = this.grid.probe(from.x, from.y, dir);
    if (!res.ok) {
      this.events.emit('move:blocked', { from, dir, kind, reason: res.reason, gate: res.gate || null });
      return { ok: false, reason: res.reason, committed: false };
    }
    // commit
    run.pose = { x: res.target.x, y: res.target.y, facing: from.facing };
    run.stats.steps++;
    this.grid.reveal(run.fog, run.pose);
    const room = res.target;
    let combatEvents = null;
    if (room.kind === 'combat' && !run.resolvedRooms.includes(room.id) && !run.combat) {
      const enc = bindEncounter(run.seed, run.biome, room);
      combatEvents = startCombat(run, this.character, { roomId: room.id, encounterId: enc.id, entryPose: from });
    }
    this.events.emit('pose:moved', { from, to: { ...run.pose }, dir, kind, room, combat: !!combatEvents });
    if (room.kind !== 'corridor') this.events.emit('room:entered', { room, kindDef: getRoomKind(room.kind) });
    if (combatEvents) this.events.emit('combat:batch', { cause: 'start', events: combatEvents });
    this.events.emit('domain:commit', { reason: combatEvents ? 'combat_start' : 'traversal' });
    return { ok: true, committed: true, pose: { ...run.pose }, combat: !!combatEvents };
  }

  #turn(delta) {
    const run = this.run;
    const from = { ...run.pose };
    run.pose = { ...from, facing: delta < 0 ? turnLeft(from.facing) : turnRight(from.facing) };
    run.stats.turns++;
    this.grid.reveal(run.fog, run.pose);
    this.events.emit('pose:turned', { from, to: { ...run.pose }, delta });
    this.events.emit('domain:commit', { reason: 'turn' });
    return { ok: true, committed: true, pose: { ...run.pose } };
  }

  #combatCommand(type, fn) {
    const run = this.run;
    if (!run.combat || run.combat.status !== 'active') {
      this.events.emit('command:rejected', { type, reason: 'no_combat' });
      return { ok: false, reason: 'no_combat' };
    }
    const r = fn();
    if (!r.ok) {
      this.events.emit('command:rejected', { type, reason: r.reason });
      return r;
    }
    const events = r.events;
    const c = run.combat;
    if (c.status === 'victory' && !run.ledgers.combats[c.roomId]) {
      run.ledgers.combats[c.roomId] = { outcome: 'victory', turn: c.turn };
      const { record } = offerCombatReward(run, this.character, c.roomId);
      if (record) events.push({ type: 'reward:offered', seq: ++c.seq, reward: record });
    } else if (c.status === 'defeat' && run.status === 'active') {
      run.status = 'defeated';
      run.ledgers.combats[c.roomId] = { outcome: 'defeat', turn: c.turn };
      events.push({ type: 'run:defeated', seq: ++c.seq, roomId: c.roomId });
    }
    this.events.emit('combat:batch', { cause: type, events });
    this.events.emit('domain:commit', { reason: type });
    return { ok: true, events, status: c.status };
  }

  #reward(choice) {
    const run = this.run;
    const pending = run.pending;
    const r = resolveReward(run, choice);
    if (!r.ok) {
      this.events.emit('command:rejected', { type: 'reward', reason: r.reason });
      return r;
    }
    const roomId = pending.sourceId;
    if (!run.resolvedRooms.includes(roomId)) run.resolvedRooms.push(roomId);
    const combat = run.combat;
    run.combat = null;
    this.events.emit('reward:resolved', { record: r.record, card: r.card, roomId });
    this.events.emit('combat:closed', { roomId, entryPose: combat?.entryPose || null, pose: { ...run.pose } });
    this.events.emit('domain:commit', { reason: 'reward' });
    return { ok: true, card: r.card };
  }

  /** Context interaction for the tile the player stands on / faces. */
  describeInteraction() {
    const room = this.currentRoom();
    const probe = this.facingProbe();
    if (probe.reason === 'sealed' && probe.gate) return { type: 'gate', gate: probe.gate, room };
    if (room.kind !== 'corridor') return { type: 'room', room, kindDef: getRoomKind(room.kind), resolved: this.run.resolvedRooms.includes(room.id) };
    return { type: 'none', room };
  }

  #interact() {
    const run = this.run;
    const info = this.describeInteraction();
    if (info.type !== 'none') run.stats.interactions++;
    if (info.type === 'gate') {
      const first = !run.ledgers.objectives[OBJECTIVE_REACH_GATE];
      if (first) {
        run.ledgers.objectives[OBJECTIVE_REACH_GATE] = { at: run.stats.steps, tilesVisited: run.fog.visited.length };
      }
      this.events.emit('interact:gate', { gate: info.gate, firstTime: first });
      if (first) this.events.emit('objective:completed', { id: OBJECTIVE_REACH_GATE });
      this.events.emit('domain:commit', { reason: 'objective' });
      return { ok: true, type: 'gate', firstTime: first };
    }
    if (info.type === 'room') {
      this.events.emit('interact:room', info);
      return { ok: true, type: 'room' };
    }
    this.events.emit('interact:none', info);
    return { ok: false, type: 'none' };
  }

  /** World-space helper for presentation. */
  static dirVector(d) { return DIRS[d]; }
}
