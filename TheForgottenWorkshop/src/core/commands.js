// GameController: domain command pipeline  validate -> compute -> commit -> events -> (save, render).
// Presentation (tweens, audio) reacts to events and can never alter the committed outcome.
import { DungeonGridService } from '../dungeon/traversal.js';
import { runTopology } from './runState.js';
import { turnLeft, turnRight, opposite, DIRS } from '../dungeon/grid.js';
import { getRoomKind, getCharacter } from './contentRegistry.js';
import { startCombat, playCard, endTurn, useConsumable } from '../combat/combatService.js';
import { rest, chooseEvent, openEvent, visitWorkshop, safeState } from '../rooms/roomService.js';
import { offerCombatReward, resolveReward, claimCombatMaterials, leaveCombatMaterials, claimPendingLoot, openCache, claimCache } from '../combat/rewardAuthority.js';
import { discardFromSlot } from '../inventory/inventoryService.js';
import { bindEncounter } from '../enemies/enemyRegistry.js';
import * as WS from '../workshop/workshopService.js';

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
  CLAIM_MATERIALS: 'claim_materials',
  LEAVE_MATERIALS: 'leave_materials',
  CLAIM_PENDING: 'claim_pending',
  DISCARD_MATERIAL: 'discard_material',
  CLAIM_CACHE: 'claim_cache',
  REST: 'rest',
  EVENT_CHOOSE: 'event_choose',
  WORKSHOP: 'workshop',
  USE_CONSUMABLE: 'use_consumable',
});

/** Workshop operations: which need the player standing in a Workshop room. */
const WORKSHOP_ROOM_OPS = new Set(['craft', 'craft_module', 'upgrade', 'install', 'uninstall', 'dismantle', 'repair', 'convert', 'expand', 'card_upgrade']);
const WORKSHOP_ANYWHERE_OPS = new Set(['equip', 'unequip', 'track', 'use']);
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
    // Gate states are run progression (the packed topology stays immutable and hash-stable).
    if (run) for (const g of this.topology.gates) if (run.gates?.[g.id]) g.state = run.gates[g.id];
    this.grid = run ? new DungeonGridService(this.topology) : null;
  }

  /** Storage Halls progression stage (HUD objective + gate rule). Pure. */
  progression() {
    const run = this.run;
    const topo = this.topology;
    const elite = topo.rooms.find((r) => r.kind === 'elite');
    const eliteDone = !!(elite && run.ledgers.combats[elite.id]?.outcome === 'victory');
    const complete = !!run.ledgers.biomes?.[run.biome];
    const gate = topo.gates.find((g) => g.to === topo.boss);
    return { stage: complete ? 'complete' : eliteDone ? 'face_keeper' : 'defeat_elite', eliteRoom: elite?.id || null, eliteDone, gateOpen: gate?.state === 'open', complete, bossRoom: topo.boss };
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
      case CMD.PLAY_CARD: return this.#combatCommand(type, () => playCard(run, this.character, payload.uid, payload.target || null, payload.part || null));
      case CMD.CLAIM_MATERIALS: return this.#loot(type, () => claimCombatMaterials(run));
      case CMD.LEAVE_MATERIALS: return this.#loot(type, () => leaveCombatMaterials(run));
      case CMD.CLAIM_PENDING: return this.#loot(type, () => (run.combat ? { ok: false, reason: 'in_combat' } : claimPendingLoot(run, payload.id)));
      case CMD.DISCARD_MATERIAL: return this.#loot(type, () => (run.combat ? { ok: false, reason: 'in_combat' } : discardFromSlot(run.inventory, payload.slot, payload.qty, payload.confirmed === true)));
      case CMD.CLAIM_CACHE: return this.#loot(type, () => {
        const room = this.currentRoom();
        if (run.combat || room.kind !== 'cache') return { ok: false, reason: 'no_cache_here' };
        return claimCache(run, room.id);
      });
      case CMD.REST: return this.#room(type, (room) => (room.kind === 'safe' ? rest(run, room.id) : { ok: false, reason: 'not_a_safe_room' }));
      case CMD.EVENT_CHOOSE: return this.#room(type, (room) => (room.kind === 'event' ? chooseEvent(run, this.character, room.id, payload.option) : { ok: false, reason: 'not_an_event_room' }));
      case CMD.END_TURN: return this.#combatCommand(type, () => endTurn(run, this.character));
      case CMD.USE_CONSUMABLE: return this.#combatCommand(type, () => useConsumable(run, this.character, payload.uid, payload.target || null, payload.part || null));
      case CMD.WORKSHOP: return this.#workshop(payload);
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
    if (['combat', 'elite', 'boss'].includes(room.kind) && !run.resolvedRooms.includes(room.id) && !run.combat) {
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
      run.ledgers.combats[c.roomId] = { outcome: 'victory', turn: c.turn, context: c.context || 'normal' };
      recordCombatStats(run, c);
      // Progression rule: defeating the elite opens the boss gate (exactly once).
      if (c.context === 'elite') for (const g of this.topology.gates.filter((x) => x.to === this.topology.boss && x.state !== 'open')) {
        g.state = 'open';
        run.gates = { ...(run.gates || {}), [g.id]: 'open' };
        events.push({ type: 'gate:opened', seq: ++c.seq, gate: g.id });
      }
      // Crafted equipment: post-victory healing (data: healAfterCombat), applied once with the victory.
      const heal = Math.min(c.player.mods?.healAfterCombat || 0, run.player.maxHp - run.player.hp);
      if (heal > 0 && run.player.hp > 0) { run.player.hp += heal; events.push({ type: 'equipment:heal', seq: ++c.seq, amount: heal, hpAfter: run.player.hp }); }
      const { record } = offerCombatReward(run, this.character, c.roomId);
      if (record) events.push({ type: 'reward:offered', seq: ++c.seq, reward: record });
    } else if (c.status === 'defeat' && run.status === 'active') {
      run.status = 'defeated';
      run.ledgers.combats[c.roomId] = { outcome: 'defeat', turn: c.turn, context: c.context || 'normal' };
      run.stats.combatTurns = (run.stats.combatTurns || 0) + c.turn;
      events.push({ type: 'run:defeated', seq: ++c.seq, roomId: c.roomId });
    }
    this.events.emit('combat:batch', { cause: type, events });
    this.events.emit('domain:commit', { reason: type });
    return { ok: true, events, status: c.status };
  }

  /** Inventory/loot transactions: validate+commit inside the service (atomic), then events + save. */
  #loot(type, fn) {
    const r = fn();
    if (!r.ok) {
      this.events.emit('command:rejected', { type, reason: r.reason, missingSlots: r.missingSlots });
      return r;
    }
    this.events.emit('loot:changed', { type, result: r, trackedReady: !!WS.trackingStatus(this.run)?.craftable });
    this.events.emit('domain:commit', { reason: type });
    return r;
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
    if (r.card) (run.stats.cardsTaken = run.stats.cardsTaken || []).push(r.card.defId);
    const combat = run.combat;
    run.combat = null;
    // Biome completion (boss reward resolved): exactly once, after supports/loot/reward/tile. Emitted BEFORE
    // combat:closed so presentation layers that leave combat synchronously already know the biome is done.
    let completed = null;
    if (pending.completion && !run.ledgers.biomes?.[run.biome]) {
      run.ledgers.biomes = run.ledgers.biomes || {};
      run.ledgers.biomes[run.biome] = { flag: pending.completion.flag, roomId, steps: run.stats.steps, next: pending.completion.next };
      completed = { biome: run.biome, flag: pending.completion.flag, next: pending.completion.next, summary: completionSummary(run) };
    }
    this.events.emit('reward:resolved', { record: r.record, card: r.card, roomId });
    if (completed) this.events.emit('biome:completed', completed);
    this.events.emit('combat:closed', { roomId, entryPose: combat?.entryPose || null, pose: { ...run.pose } });
    this.events.emit('domain:commit', { reason: 'reward' });
    return { ok: true, card: r.card };
  }

  /** Workshop operations (atomic in WorkshopService), then events + save. Illegal = no mutation. */
  #workshop(payload) {
    const run = this.run;
    const op = payload.op;
    const reject = (reason, extra = {}) => { this.events.emit('command:rejected', { type: 'workshop', op, reason, ...extra }); return { ok: false, reason, ...extra }; };
    if (!run.workshop) return reject('no_workshop_state');
    const anywhere = WORKSHOP_ANYWHERE_OPS.has(op);
    if (!anywhere && !WORKSHOP_ROOM_OPS.has(op)) return reject('unknown_op');
    if (op !== 'track' && this.inCombat()) return reject('in_combat');
    if (!anywhere && this.currentRoom().kind !== 'workshop') return reject('not_in_workshop');
    const o = { override: payload.override || {}, txId: payload.txId || null };
    const tracked = WS.trackingStatus(run);
    let r;
    switch (op) {
      case 'craft': r = WS.craft(run, payload.recipe, o); break;
      case 'craft_module': r = WS.craftModule(run, payload.module, o); break;
      case 'upgrade': r = WS.upgradeProduct(run, payload.uid, o); break;
      case 'install': r = WS.installModule(run, payload.module, payload.product, o); break;
      case 'uninstall': r = WS.uninstallModule(run, payload.module, o); break;
      case 'dismantle': r = WS.dismantleItem(run, payload.uid, { confirmed: payload.confirmed === true, txId: o.txId }); break;
      case 'repair': r = WS.repair(run, payload.uid, o); break;
      case 'convert': r = WS.convert(run, payload.type, payload.from, payload.times || 1, o); break;
      case 'expand': r = WS.expandInventory(run, o); break;
      case 'card_upgrade': r = WS.upgradeCard(run, payload.card, o); break;
      case 'equip': r = WS.equip(run, payload.uid, payload.slot ?? null); break;
      case 'unequip': r = WS.unequip(run, payload.uid); break;
      case 'track': r = WS.track(run, payload.id ?? null); break;
      case 'use': r = WS.useConsumableOutside(run, payload.uid); break;
      default: r = { ok: false, reason: 'unknown_op' };
    }
    if (!r.ok) return reject(r.reason, { missing: r.missing, missingSlots: r.missingSlots });
    const after = WS.trackingStatus(run);
    this.events.emit('workshop:changed', { op, result: r, trackedReady: !!(after?.craftable && !(tracked?.craftable && tracked.id === after.id)) });
    this.events.emit('domain:commit', { reason: `workshop_${op}` });
    return r;
  }

  /** Non-combat room transactions (atomic in RoomService), then events + save. */
  #room(type, fn) {
    if (this.inCombat()) { this.events.emit('command:rejected', { type, reason: 'in_combat' }); return { ok: false, reason: 'in_combat' }; }
    const room = this.currentRoom();
    const r = fn(room);
    if (!r.ok) {
      this.events.emit('command:rejected', { type, reason: r.reason, missingSlots: r.missingSlots });
      if (r.reason === 'inventory_full') this.events.emit('domain:commit', { reason: 'event_pending' }); // pending marker
      return r;
    }
    this.events.emit('room:resolved', { type, room, result: r });
    this.events.emit('domain:commit', { reason: type });
    return r;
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
    if (info.type === 'room' && info.room.kind === 'safe') {
      this.events.emit('interact:safe', { room: info.room, state: safeState(run, info.room.id) });
      return { ok: true, type: 'safe' };
    }
    if (info.type === 'room' && info.room.kind === 'event') {
      const r = openEvent(run, info.room.id, this.topology);
      if (!r.ok) return r;
      this.events.emit('interact:event', { room: info.room, record: r.record, first: r.first });
      if (r.first) this.events.emit('domain:commit', { reason: 'event_open' });
      return { ok: true, type: 'event', record: r.record };
    }
    if (info.type === 'room' && info.room.kind === 'workshop') {
      const r = visitWorkshop(run, info.room.id);
      this.events.emit('interact:workshop', { room: info.room, record: r.record, found: r.found || [] });
      this.events.emit('domain:commit', { reason: 'workshop_visit' });
      return { ok: true, type: 'workshop' };
    }
    if (info.type === 'room' && info.room.kind === 'cache') {
      const r = openCache(run, info.room.id);
      this.events.emit('interact:cache', { room: info.room, record: r.record, first: r.first });
      if (r.first) this.events.emit('domain:commit', { reason: 'cache_open' });
      return { ok: true, type: 'cache', record: r.record };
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


/** Combat statistics committed with the victory (parts from the battle salvage ledger). */
function recordCombatStats(run, c) {
  const st = run.stats;
  st.combatTurns = (st.combatTurns || 0) + c.turn;
  st.combats = st.combats || { normal: 0, elite: 0, boss: 0 };
  st.combats[c.context || 'normal'] = (st.combats[c.context || 'normal'] || 0) + 1;
  st.parts = st.parts || { broken: 0, removed: 0 };
  for (const s of c.salvage || []) st.parts[s.outcome] = (st.parts[s.outcome] || 0) + 1;
}

/** Storage Halls Complete summary (pure; derived from run ledgers/stats). */
export function completionSummary(run) {
  const st = run.stats;
  return {
    character: run.character, seed: run.seed, playtimeMs: st.playtimeMs, turns: st.turns, combatTurns: st.combatTurns || 0,
    combats: { ...(st.combats || {}) }, nonCombatResolved: st.nonCombatResolved || 0,
    tilesVisited: run.fog.visited.length, parts: { ...(st.parts || {}) },
    materials: { ...(st.materials || {}) }, quality: { ...(st.quality || {}) },
    cardsTaken: [...(st.cardsTaken || [])], deckSize: run.deck.length, hp: run.player.hp, maxHp: run.player.maxHp,
    next: run.ledgers.biomes?.[run.biome]?.next || null,
  };
}
