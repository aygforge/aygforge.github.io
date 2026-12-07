// Full-run bot: plays a whole expedition through the PRODUCTION GameController (traversal, combat,
// rewards, salvage, caches, Safe Rooms, events, elite, boss). No debug HP, no free cards, no extra
// energy: only commands a player could issue. Strategies differ only in decisions.
// Phase 07: `biomes: 2` plays Storage Halls, prepares at the Workshop (allowed anywhere after the boss),
// takes the ONE transition command and plays the Assembly Floor in the same run (full carryover).
import { createRun } from '../../src/core/runState.js';
import { GameController, CMD } from '../../src/core/commands.js';
import { EventBus } from '../../src/core/events.js';
import { validatePlay, intentPreview } from '../../src/combat/combatService.js';
import { getCharacter } from '../../src/core/contentRegistry.js';
import { effectiveDef, getCardDef } from '../../src/cards/cardRegistry.js';
import { getEnemyDef } from '../../src/enemies/enemyRegistry.js';
import { mechDef } from '../../src/salvage/mechanismRules.js';
import { previewPlay } from '../../src/combat/preview.js';
import { safeState, eventOptionPreview, getEventDef } from '../../src/rooms/roomService.js';
import { workshopVisit, workshopWorth, useBelt } from './workshopBot.js';

// Phase 05: bots use the Workshop by default; TFW_NO_WORKSHOP=1 reproduces the Phase 04 policy (control).
const USE_WORKSHOP = !(typeof process !== 'undefined' && process.env?.TFW_NO_WORKSHOP === '1');

// Phase 06.1: no part targeting; 'disrupt_salvage' plays Smart Salvage (disrupt threats, salvage, Blueprint conditions).
export const STRATEGIES = ['body_rush', 'defensive', 'disrupt_salvage', 'adaptive_hybrid', 'artisan_build'];
// Phase 06: 'artisan_build' plays the character's signature build (Tailor: Stitch Doll & helpers,
// Clockmaker: Program Queue + Wind-Up, Carver: Carve Marks + Precision Salvage).
const BUILD_OPS = {
  tailor: ['summon', 'repairHelper', 'helperAct', 'commandAllies', 'blockHelper'],
  clockmaker: ['program', 'triggerProgram', 'advanceProgram', 'gainRes', 'spendRes'],
  carver: ['markEnemy', 'clearMarks', 'salvage', 'disrupt'],
};
const opsDeep = (effs, out = []) => { for (const e of effs || []) { out.push(e.op); opsDeep(e.then, out); opsDeep(e.else, out); opsDeep(e.effects, out); } return out; };
/** Estimated immediate damage of a card (amountFrom sources read from the live combat). */
function estDamage(run, def) {
  const c = run.combat;
  let n = 0;
  for (const e of def.effects) {
    if (e.op !== 'damage') continue;
    let a = e.amount || 0;
    if (e.amountFrom) {
      const f = e.amountFrom; const src = f.source;
      const v = src === 'played' ? (c.player.turnPlays || 0) : src === 'program' ? (c.player.program || []).length : src === 'block' ? c.player.block : src === 'marks' ? 2 : (c.player[src] || 0);
      a = (f.add || 0) + (f.mult ?? 1) * v;
    }
    n += a * (e.hits || 1);
  }
  return n;
}
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const charOf = (run) => getCharacter(run.character || 'tailor');

// ------------------------------------------------------------------ combat policy
function incoming(run) {
  return run.combat.enemies.filter((e) => e.alive).reduce((n, e) => { const p = intentPreview(run, e.uid); return n + (p ? p.damage * p.hits : 0); }, 0);
}
/** Value of a mechanism state change right now: how much of the planned threat it removes. */
function mechThreat(e, mechId, to) {
  const mods = mechDef(e.defId, mechId)[to] || [];
  const planned = e.intent?.moveId;
  let v = 0;
  for (const m of mods) {
    if (m.type === 'disableMove') v += m.move === planned ? 6 : 2.5;
    if (m.type === 'damageDelta' || m.type === 'damageSet') v += m.move === planned || !m.move ? 3 : 1;
    if (m.type === 'hitsDelta') v += 2;
    if (m.type === 'blockDelta') v += m.move === planned ? 1.5 : 0.5;
    if (m.type === 'cooldownSet' || m.type === 'cooldownDelta' || m.type === 'resourceMaxDelta' || m.type === 'clearFlag' || m.type === 'resourceGainSet') v += 2;
    if (m.type === 'disableMove' && /summon/.test(m.move)) v += 4;
    if (m.type === 'bodyDamageTakenMult' || m.type === 'removeStatus') v += 2;
  }
  return v;
}

function chooseCard(run, strategy, mode) {
  const c = run.combat;
  const inc = incoming(run);
  const hpPct = run.player.hp / run.player.maxHp;
  const living = c.enemies.filter((e) => e.alive);
  const prim = living.filter((e) => e.primary !== false);
  // focus fire: normal fights -> the enemy closest to death. Elite/boss -> the primary actor,
  // except supports that this card can finish (a player clears minions only when it is cheap).
  const eff = (e) => e.hp + e.block;
  const bossFight = c.context !== 'normal' && prim.length;
  const focus = (dmg) => {
    if (!bossFight) return [...living].sort((a, b) => eff(a) - eff(b))[0];
    // a support dies to this hit, or to two hits while it keeps dealing damage every turn
    const cheap = living.filter((e) => e.primary === false && (eff(e) <= dmg || (eff(e) <= dmg * 2 && (intentPreview(run, e.uid)?.damage || 0) * (intentPreview(run, e.uid)?.hits || 0) >= 5))).sort((a, b) => eff(a) - eff(b))[0];
    // supports that shield the boss (give it Block every turn) are worth killing outright
    const shielder = living.find((e) => e.primary === false && getEnemyDef(e.defId).moves.some((m) => m.effects.some((x) => x.op === 'block' && x.target === 'primary_ally')));
    return cheap || shielder || prim[0];
  };
  const cand = [];
  const hand = c.piles.hand;
  for (const uid of c.piles.hand) {
    const inst = c.cards[uid];
    const def = effectiveDef(inst.defId, inst.upgrade);
    const ops = def.effects.map((x) => x.op);
    const all = opsDeep(def.effects);
    const isBlock = ops.includes('block');
    const isAttack = ops.includes('damage');
    const res = c.rules.resource || 'thread';
    const rv = c.player[res] || 0, rmax = c.rules[`${res}Max`] ?? 0;
    const mech = c.player.mechanism?.state || null;
    const gain = def.effects.filter((e) => e.op === 'gainRes' || e.op === 'gainThread').reduce((n, e) => n + (e.amount || 0), 0);
    let score = 0, target = null;
    // ---- Phase 06 artisan mechanics (generic: read from the card's own ops)
    let artisan = null;
    if (all.includes('repairMechanism') && ops.length <= 2 && !isAttack) artisan = mech === 'jammed' ? 3.4 : 0;
    else if (ops.includes('jamMechanism')) artisan = mech === 'jammed' ? 2 : 0.15;
    else if (ops.includes('triggerProgram') || ops.includes('advanceProgram')) artisan = (c.player.program || []).length ? 2.6 : 0;
    else if (ops.includes('cancelProgram')) artisan = 0;
    else if (gain && !isAttack && !isBlock && def.target !== 'enemy') {
      // winding past the cap jams a running Mechanism: never over-wind on purpose
      const jamRisk = c.rules.resourceOverflow === 'jam' && mech === 'running' && rv + gain + 1 > rmax;
      artisan = jamRisk ? 0.05 : rv < rmax ? 2.1 + (strategy === 'artisan_build' ? 0.4 : 0) : 0.2;
    }
    if (artisan !== null) score = artisan;
    else if (ops.includes('heal')) score = run.player.maxHp - run.player.hp >= 6 ? 2.6 : 0;
    else if (def.type === 'power' || inst.defId === 'tl_stitch_doll' || ops.includes('draw') || ops.includes('gainEnergy') || ops.includes('energyNextTurn')) score = 3;
    else if (isBlock) {
      const need = inc - c.player.block;
      const defensiveBias = strategy === 'defensive' || mode === 'defensive' ? 1.2 : 0;
      // aggressive modes accept small hits while healthy (more cards go into damage)
      const tolerate = (mode === 'body' || mode === 'disrupt') && hpPct > 0.5 ? 5 : 0;
      score = need > tolerate ? 2.2 + defensiveBias : 0.3;
      if (hpPct < 0.35 && need > 0) score += 1;
    } else if (def.target === 'enemy') {
      // Single-target: every living enemy is scored through the REAL resolver preview (no state change).
      const wDisrupt = mode === 'disrupt' ? 0.45 : mode === 'body' ? 0.12 : 0.25;
      const wSalv = mode === 'disrupt' ? 0.7 : 0.2;
      const pref = focus(estDamage(run, def))?.uid;
      let best = null;
      for (const e of living) {
        const pv = previewPlay(run, charOf(run), uid, e.uid);
        if (!pv?.ok) continue;
        const ev = pv.enemies.find((x) => x.uid === e.uid) || { hpLoss: 0, mechs: [], salvage: 0, marks: 0 };
        const mech = (ev.mechs || []).reduce((n, m) => n + mechThreat(e, m.mechId, m.to), 0);
        const util = mech * wDisrupt + (ev.salvage || 0) * wSalv + (ev.marks || 0) * 0.25;
        if (!isAttack && util <= 0 && !ops.includes('applyStatus')) continue; // no valid effect worth an action
        let v = (isAttack ? 1.0 + Math.min(1.2, (ev.hpLoss || 0) / 15) : 0.9) + (ev.lethal ? 0.8 : 0) + util + (e.uid === pref ? 0.3 : 0);
        if (e.primary === false && !ev.lethal && bossFight) v -= 0.4;
        if (!best || v > best.v) best = { v, e };
      }
      if (best) { target = best.e.uid; score = best.v; } else score = 0;
    }
    else if (def.target === 'all_enemies') score = living.length > 1 ? 1.5 : 1.1;
    else score = 0.5;
    if (score <= 0) continue;
    if (strategy === 'artisan_build' && BUILD_OPS[run.character || 'tailor'].some((o) => all.includes(o))) score += 0.35;
    const v = validatePlay(run, charOf(run), uid, target);
    if (v.ok) cand.push({ uid, target, score: score + (def.cost === 0 ? 0.3 : 0) });
  }
  cand.sort((a, b) => b.score - a.score);
  return cand[0] || null;
}

function combatMode(run, strategy) {
  const c = run.combat;
  const hpPct = run.player.hp / run.player.maxHp;
  switch (strategy) {
    case 'body_rush': return 'body';
    case 'defensive': return 'defensive';
    case 'disrupt_salvage': return hpPct > 0.3 ? 'disrupt' : 'defensive';
    case 'artisan_build': {
      if (hpPct < 0.35) return 'defensive';
      return run.character === 'carver' ? 'disrupt' : run.character === 'clockmaker' ? (c.context === 'boss' ? 'disrupt' : 'body') : 'body';
    }
    case 'adaptive_hybrid': {
      if (hpPct < 0.4) return 'defensive';
      if (c.context === 'boss') return 'disrupt';
      if (c.context === 'elite') return 'body';
      return c.enemies.filter((e) => e.alive).length === 1 ? 'disrupt' : 'body';
    }
    default: return 'body';
  }
}

export function fightCombat(ctl, strategy, log) {
  const run = ctl.run;
  let guard = 0;
  while (run.combat && run.combat.status === 'active' && guard++ < 70) {
    if (USE_WORKSHOP) useBelt(ctl, strategy, log, { incoming: incoming(run) });
    if (run.combat.status !== 'active') break;
    let pick, k = 0;
    while (run.combat.status === 'active' && k++ < 12 && (pick = chooseCard(run, strategy, combatMode(run, strategy)))) {
      const r = ctl.dispatch(CMD.PLAY_CARD, { uid: pick.uid, target: pick.target });
      if (!r.ok) break;
      log.commands.push(['play', pick.uid, pick.target]);
    }
    if (run.combat.status === 'active') { ctl.dispatch(CMD.END_TURN); log.commands.push(['end_turn']); }
  }
  return run.combat?.status || 'stalled';
}

// ------------------------------------------------------------------ rewards & rooms
const CARD_VALUE = {
  body_rush: (d) => (d.effects.some((e) => e.op === 'damage') ? 3 : 1) + (d.rarity === 'uncommon' ? 0.5 : 0),
  defensive: (d) => (d.effects.some((e) => e.op === 'block') ? 3 : 1.2) + (d.rarity === 'uncommon' ? 0.5 : 0),
  disrupt_salvage: (d) => (opsDeep(d.effects).some((o) => ['disrupt', 'salvage', 'markEnemy'].includes(o)) ? 3 : 1.5) + (d.effects.some((e) => e.op === 'block') ? 0.8 : 0),
  adaptive_hybrid: (d) => 2 + (d.effects.some((e) => e.op === 'block') ? 0.6 : 0) + (d.effects.some((e) => e.op === 'draw') ? 0.5 : 0),
  artisan_build: (d, ch) => (BUILD_OPS[ch].some((o) => opsDeep(d.effects).includes(o)) ? 3 : 1.3) + (d.effects.some((e) => e.op === 'block') ? 0.5 : 0),
};
const cardValue = (strategy, d, ch = 'tailor') => CARD_VALUE[strategy](d, ch) + (d.effects.some((e) => e.op === 'heal') ? 1.5 : 0) + (d.rarity === 'rare' ? 1 : 0);
function resolveReward(ctl, strategy, log, stats) {
  const run = ctl.run;
  const p = run.pending;
  if (!p) return;
  // Phase 06.1: materials / Blueprints / boss heal were granted at victory (no Satchel decision).
  for (const b of p.blueprints || []) stats.blueprintsFound.push(b.id);
  if (p.heal) stats.bossHeal = p.heal.amount;
  const deckSize = run.deck.length;
  const opts = p.options.map((id, i) => ({ i, v: cardValue(strategy, getCardDef(id), run.character || 'tailor') - (deckSize > 18 ? 2.5 : 0) }));
  const best = opts.sort((a, b) => b.v - a.v)[0];
  if (best && best.v > 1.4) { ctl.dispatch(CMD.CHOOSE_REWARD, { index: best.i }); log.commands.push(['choose_reward', best.i]); stats.cardPicks[p.options[best.i]] = (stats.cardPicks[p.options[best.i]] || 0) + 1; }
  else { ctl.dispatch(CMD.SKIP_REWARD); log.commands.push(['skip_reward']); stats.skips++; }
}

function handleRoom(ctl, strategy, log, stats) {
  const run = ctl.run;
  const room = ctl.currentRoom();
  if (run.resolvedRooms.includes(room.id) && room.kind !== 'workshop') return;
  if (room.kind === 'cache') {
    ctl.dispatch(CMD.INTERACT); log.commands.push(['interact']);
    const r = ctl.dispatch(CMD.CLAIM_CACHE); log.commands.push(['claim_cache']);
    if (!r.ok) { stats.cachePending++; stats.skipRooms.add(room.id); }
  }
  if (room.kind === 'safe') {
    const s = safeState(run, room.id);
    if (s.canRest && run.player.hp <= run.player.maxHp - 8) { ctl.dispatch(CMD.REST); log.commands.push(['rest']); stats.safeUsed++; }
  }
  if (room.kind === 'event') {
    ctl.dispatch(CMD.INTERACT); log.commands.push(['interact']);
    const rec = run.roomState[room.id];
    if (rec?.state === 'open') {
      const def = getEventDef(rec.eventId);
      const hpPct = run.player.hp / run.player.maxHp;
      const scored = def.options.map((o) => {
        const pv = eventOptionPreview(run, room.id, o, charOf(run));
        if (pv.disabled) return { o, v: -99 }; // the UI shows it disabled with a reason: not choosable
        const v = pv.heal * (hpPct < 0.7 ? 0.5 : 0.1) + pv.materials.reduce((n, m) => n + m.qty * 0.6, 0) - (pv.cost || []).reduce((n, m) => n + m.qty * 0.55, 0) - pv.hpLoss * (hpPct < 0.5 ? 0.8 : 0.25) + (pv.card ? 2 : 0) + (pv.blueprint ? 2.2 : 0) + (pv.upgrade ? 2 : 0) - (pv.curse ? 2.5 : 0);
        return { o, v };
      }).sort((a, b) => b.v - a.v);
      const r = ctl.dispatch(CMD.EVENT_CHOOSE, { option: scored[0].o.id });
      if (!r.ok) stats.skipRooms.add(room.id);
      log.commands.push(['event_choose', scored[0].o.id]);
      if (r.ok) stats.events[rec.eventId + '.' + scored[0].o.id] = (stats.events[rec.eventId + '.' + scored[0].o.id] || 0) + 1;
    }
  }
  if (room.kind === 'workshop') {
    ctl.dispatch(CMD.INTERACT); log.commands.push(['interact']);
    if (USE_WORKSHOP) { workshopVisit(ctl, strategy, log, stats); stats.wsSig = invSig(run); }
  }
}

const invSig = (run) => Object.values(run.materials).join('|') + `#${run.deck.length}`;

// ------------------------------------------------------------------ navigation
function bfs(ctl, from, goal, avoid) {
  const topo = ctl.topology;
  const byXY = new Map(topo.rooms.map((r) => [`${r.x},${r.y}`, r]));
  const prev = new Map([[from.id, null]]);
  const q = [from];
  while (q.length) {
    const c = q.shift();
    if (c.id === goal.id) break;
    for (let d = 0; d < 4; d++) {
      if (!c.edges[d]) continue;
      const n = byXY.get(`${c.x + DIRS[d][0]},${c.y + DIRS[d][1]}`);
      if (!n || prev.has(n.id)) continue;
      const g = ctl.grid.gateBetween(c, n);
      if (g && g.state !== 'open') continue;
      if (n.id !== goal.id && avoid(n)) continue;
      prev.set(n.id, { id: c.id, d });
      q.push(n);
    }
  }
  if (!prev.has(goal.id)) return null;
  const dirs = [];
  let cur = goal.id;
  while (prev.get(cur)) { const p = prev.get(cur); dirs.unshift(p.d); cur = p.id; }
  return dirs;
}

function step(ctl, dir, log) {
  const run = ctl.run;
  const diff = (dir - run.pose.facing + 4) % 4;
  if (diff === 1) { ctl.dispatch(CMD.TURN_RIGHT); log.commands.push(['turn_right']); }
  else if (diff === 3) { ctl.dispatch(CMD.TURN_LEFT); log.commands.push(['turn_left']); }
  else if (diff === 2) { ctl.dispatch(CMD.TURN_RIGHT); ctl.dispatch(CMD.TURN_RIGHT); log.commands.push(['turn_right'], ['turn_right']); }
  const r = ctl.dispatch(CMD.FORWARD);
  log.commands.push(['forward']);
  return r;
}

/** Route planner: next target room by strategy (combat rooms for deck growth, rooms for value). */
function nextTarget(ctl, strategy, stats) {
  const run = ctl.run;
  const topo = ctl.topology;
  const here = ctl.currentRoom();
  const prog = ctl.progression();
  const done = new Set(run.resolvedRooms);
  const hpPct = run.player.hp / run.player.maxHp;
  const dist = (r) => { const p = bfs(ctl, here, r, () => false); return p ? p.length : 999; };
  const pick = (rooms) => rooms.map((r) => ({ r, d: dist(r) })).filter((x) => x.d < 999).sort((a, b) => a.d - b.d)[0]?.r || null;
  const unresolved = (k) => topo.rooms.filter((r) => r.kind === k && !done.has(r.id) && !stats.skipRooms.has(r.id));
  // a careful player keeps one Safe Room for the boss: early rests only when two are still unused
  const usableSafe = unresolved('safe').filter((r) => safeState(run, r.id).canRest);
  if (hpPct < (usableSafe.length > 1 ? 0.6 : 0.35)) { const safe = pick(usableSafe); if (safe) return safe; }
  const want = [...unresolved('cache'), ...unresolved('event')];
  const combats = unresolved('combat');
  const minCombats = strategy === 'defensive' ? 5 : 6;
  const fought = Object.values(run.ledgers.combats).filter((x) => x.context === 'normal').length;
  if (fought < minCombats && combats.length) {
    // prefer early tiers first, then nearest
    const order = ['early', 'mid', 'late'];
    const tier = order.find((t) => combats.some((r) => (r.tier || 'early') === t));
    const r = pick(combats.filter((x) => (x.tier || 'early') === tier));
    if (r) return r;
  }
  // Phase 05: detour to a Workshop when the Satchel can buy something worthwhile (and it changed)
  const wsWorth = USE_WORKSHOP && stats.wsSig !== invSig(run) && workshopWorth(run, strategy);
  const workshops = topo.rooms.filter((r) => r.kind === 'workshop');
  if (wsWorth) { const ws = pick(workshops); if (ws && dist(ws) <= 7) return ws; }
  const extra = pick(want);
  if (extra) return extra;
  if (wsWorth) { const ws = pick(workshops); if (ws) return ws; }
  if (!prog.eliteDone) return topo.rooms.find((r) => r.id === prog.eliteRoom);
  if (hpPct < 0.75) { const safe = pick(unresolved('safe').filter((r) => safeState(run, r.id).canRest)); if (safe) return safe; }
  return topo.rooms.find((r) => r.id === topo.boss);
}

// ------------------------------------------------------------------ one full run
export function playFullRun(seed, strategy, character = 'tailor', { biomes = 1, onBiome = null } = {}) {
  const run = createRun({ seed, character, now: 1 });
  const events = new EventBus();
  const ctl = new GameController({ run, events });
  const log = { seed, strategy, character, commands: [] };
  // Phase 06 mechanic counters (read from committed domain events; never feed back into decisions)
  const mech = {};
  const MECH = ['program:added', 'program:executed', 'program:fizzled', 'program:cancelled', 'mechanism:changed', 'mechanism:guarded', 'enemy:marked', 'enemy:marks_cleared', 'helper:summoned', 'mechanism:disrupted', 'mechanism:disabled', 'mechanism:none', 'salvage:gained', 'mechanism:recovered'];
  // combat events arrive bundled in 'combat:batch'; room/workshop events arrive on their own
  const count = ({ type, payload }) => {
    if (type === 'combat:batch') { for (const ev of payload?.events || []) count({ type: ev.type, payload: ev }); return; }
    if (MECH.includes(type)) mech[type] = (mech[type] || 0) + 1;
    if (type === 'mechanism:changed' && payload?.state === 'jammed') mech.jams = (mech.jams || 0) + 1;
    if (type === 'player:resource' && payload?.delta > 0) mech.resGained = (mech.resGained || 0) + payload.delta;
    if (type === 'player:resource' && payload?.overflow) mech.resOverflow = (mech.resOverflow || 0) + payload.overflow;
    if (type === 'card:played' && payload?.defId) { const d = getCardDef(payload.defId); if (JSON.stringify(d.effects).includes('"keen":true')) mech.keenPlays = (mech.keenPlays || 0) + 1; }
  };
  events.on('*', count);
  const stats = { workshopOps: {}, workshopVisits: 0, wsSig: null, combats: [], cardPicks: {}, skips: 0, safeUsed: 0, events: {}, cachePending: 0, blueprintsFound: [], bossHeal: null, skipRooms: new Set(), bossReachedHp: null, defeatBy: null, reachedBoss: false, reachedElite: false };
  const perBiome = [];
  const startBiome = () => ({ biome: run.biome, hpIn: run.player.hp, maxHpIn: run.player.maxHp, steps0: run.stats.steps, combats0: stats.combats.length, mats0: { ...run.materials }, earned0: Object.values(run.stats.materials || {}).reduce((a, b) => a + b, 0), deckIn: run.deck.length, bpIn: run.workshop?.blueprints.length || 0, ws0: stats.workshopVisits });
  let cur = startBiome();
  for (let b = 0; b < biomes; b++) {
  if (b > 0) {
    // optional Workshop preparation (open anywhere after the boss), then ONE transition command
    if (USE_WORKSHOP) { workshopVisit(ctl, strategy, log, stats); stats.prepVisits = (stats.prepVisits || 0) + 1; }
    const t = ctl.dispatch(CMD.ADVANCE_BIOME);
    log.commands.push(['advance_biome']);
    if (!t.ok) { stats.transitionError = t.reason; break; }
    const again = ctl.dispatch(CMD.ADVANCE_BIOME); // a double Continue must be rejected
    stats.doubleContinueRejected = !again.ok;
    stats.skipRooms = new Set(); stats.wsSig = null; stats.reachedBoss = false; stats.reachedElite = false; stats.bossReachedHp = null;
    cur = startBiome();
    onBiome?.(run, 'entered');
  }
  let guard = 0;
  while (run.status === 'active' && !run.ledgers.biomes?.[run.biome] && guard++ < 400) {
    const target = nextTarget(ctl, strategy, stats);
    if (!target) break;
    const here = ctl.currentRoom();
    const avoidCombat = (r) => ['combat', 'elite', 'boss'].includes(r.kind) && !run.resolvedRooms.includes(r.id);
    const path = bfs(ctl, here, target, avoidCombat) || bfs(ctl, here, target, () => false);
    if (!path) break;
    for (const d of path) {
      const r = step(ctl, d, log);
      if (!r.ok) break;
      if (run.combat) {
        const enc = run.combat.encounterId, ctx = run.combat.context;
        if (ctx === 'boss') { stats.reachedBoss = true; stats.bossReachedHp = run.player.hp; }
        if (ctx === 'elite') stats.reachedElite = true;
        const hp0 = run.player.hp;
        const st = fightCombat(ctl, strategy, log);
        const c = run.combat;
        const prims = (c?.enemies || []).filter((e) => e.primary !== false);
        stats.combats.push({ biome: run.biome, enc, context: ctx, result: st, turns: c?.turn || 0, hpLost: hp0 - run.player.hp, disruptions: prims.reduce((n, e) => n + (e.disruptions || 0), 0), disabled: prims.reduce((n, e) => n + (e.mechs || []).filter((m) => m.state === 'disabled').length, 0), salvage: prims.reduce((n, e) => n + (e.salvage || 0), 0), salvageCap: prims.length });
        if (st === 'defeat') { stats.defeatBy = enc; break; }
        resolveReward(ctl, strategy, log, stats);
        break; // re-plan after every fight
      }
      handleRoom(ctl, strategy, log, stats);
    }
    if (run.status !== 'active') break;
    handleRoom(ctl, strategy, log, stats);
  }
  const bc = stats.combats.slice(cur.combats0);
  perBiome.push({
    biome: cur.biome, completed: !!run.ledgers.biomes?.[cur.biome], hpIn: cur.hpIn, hpOut: run.player.hp, maxHp: run.player.maxHp, deckIn: cur.deckIn, deckOut: run.deck.length,
    steps: run.stats.steps - cur.steps0, combats: bc.length, bossTurns: bc.find((x) => x.context === 'boss')?.turns ?? null, bossResult: bc.find((x) => x.context === 'boss')?.result ?? null,
    eliteTurns: bc.find((x) => x.context === 'elite')?.turns ?? null, bossReachedHp: stats.bossReachedHp, defeatBy: stats.defeatBy,
    materialsEarned: Object.values(run.stats.materials || {}).reduce((a, c) => a + c, 0) - cur.earned0, materialsLeft: { ...run.materials }, blueprintsGained: (run.workshop?.blueprints.length || 0) - cur.bpIn, workshopVisits: stats.workshopVisits - cur.ws0,
  });
  onBiome?.(run, 'done');
  if (run.status !== 'active' || !run.ledgers.biomes?.[run.biome]) break;
  }
  log.finalDeck = run.deck.map((c) => ({ ...c }));
  return {
    mech, seed, strategy, character: run.character, completed: !!run.ledgers.biomes?.[run.biome], biome: run.biome, perBiome, biomesCompleted: Object.keys(run.ledgers.biomes || {}), status: run.status, hp: run.player.hp, deck: run.deck.length,
    materials: Object.values(run.stats.materials || {}).reduce((a, b) => a + b, 0), materialsLeft: { ...run.materials },
    mechanisms: { ...run.stats.mechanisms }, salvage: run.stats.salvage || 0, steps: run.stats.steps, ...stats, skipRooms: [...stats.skipRooms], commands: log.commands.length, trace: log,
    workshop: run.workshop ? {
      equipped: Object.entries(run.workshop.equipment).filter(([, u]) => u).map(([cat, u]) => { const it = run.workshop.items[u]; return { cat, defId: it.defId, level: it.level, branch: it.branch }; }),
      belt: run.workshop.belt.filter(Boolean).map((u) => run.workshop.items[u].defId),
      blueprints: run.workshop.blueprints.length, stats: { ...run.workshop.stats }, upgradedCards: run.deck.filter((c) => c.upgrade > 0).length, boundCards: run.deck.filter((c) => c.bound).length,
      maxHp: run.player.maxHp,
    } : null,
  };
}
