// Full-biome run bot: plays a whole Storage Halls expedition through the PRODUCTION GameController
// (traversal, combat, rewards, salvage, caches, Safe Rooms, events, elite, boss). No debug HP, no free
// cards, no extra energy: only commands a player could issue. Strategies differ only in decisions.
import { createRun, runTopology } from '../../src/core/runState.js';
import { GameController, CMD } from '../../src/core/commands.js';
import { EventBus } from '../../src/core/events.js';
import { validatePlay, intentPreview } from '../../src/combat/combatService.js';
import { getCharacter } from '../../src/core/contentRegistry.js';
import { effectiveDef, getCardDef } from '../../src/cards/cardRegistry.js';
import { getEnemyDef } from '../../src/enemies/enemyRegistry.js';
import { partDef } from '../../src/salvage/partRules.js';
import { safeState, eventOptionPreview, getEventDef } from '../../src/rooms/roomService.js';
import { planAdd } from '../../src/inventory/inventoryService.js';
import { workshopVisit, workshopWorth, useConsumables, healOutside } from './workshopBot.js';

// Phase 05: bots use the Workshop by default; TFW_NO_WORKSHOP=1 reproduces the Phase 04 policy (control).
const USE_WORKSHOP = !(typeof process !== 'undefined' && process.env?.TFW_NO_WORKSHOP === '1');

export const STRATEGIES = ['body_rush', 'defensive', 'selective_part_break', 'selective_dismantle', 'adaptive_hybrid', 'artisan_build'];
// Phase 06: 'artisan_build' plays the character's signature build (Tailor: Stitch Doll & helpers,
// Clockmaker: Program Queue + Wind-Up, Carver: Carve Marks + Precision Salvage).
const BUILD_OPS = {
  tailor: ['summon', 'repairHelper', 'helperAct', 'commandAllies', 'blockHelper'],
  clockmaker: ['program', 'triggerProgram', 'advanceProgram', 'gainRes', 'spendRes'],
  carver: ['markPart', 'clearMarks', 'dismantle', 'exposePart', 'loosenPart'],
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
const tailor = getCharacter('tailor');
const charOf = (run) => getCharacter(run.character || 'tailor');

// ------------------------------------------------------------------ combat policy
function incoming(run) {
  return run.combat.enemies.filter((e) => e.alive).reduce((n, e) => { const p = intentPreview(run, e.uid); return n + (p ? p.damage * p.hits : 0); }, 0);
}
/** Value of breaking/removing a part right now: how much damage it removes from the planned intent. */
function partThreat(run, e, p, outcome) {
  const def = partDef(e.defId, p.partId);
  const mods = def[outcome] || [];
  const planned = e.intent?.moveId;
  let v = 0;
  for (const m of mods) {
    if (m.type === 'disableMove') v += m.move === planned ? 6 : 2.5;
    if (m.type === 'damageDelta' || m.type === 'damageSet') v += m.move === planned ? 3 : 1;
    if (m.type === 'hitsDelta') v += 2;
    if (m.type === 'cooldownSet' || m.type === 'cooldownDelta' || m.type === 'resourceMaxDelta' || m.type === 'clearFlag') v += 2;
    if (m.type === 'disableMove' && /summon/.test(m.move)) v += 4;
    if (m.type === 'bodyDamageTakenMult') v += 2;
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
  const lowest = focus(6);
  const cand = [];
  const hand = c.piles.hand;
  for (const uid of c.piles.hand) {
    const inst = c.cards[uid];
    const def = effectiveDef(inst.defId, inst.upgrade);
    const ops = def.effects.map((x) => x.op);
    const all = opsDeep(def.effects);
    const isBlock = ops.includes('block');
    const isAttack = ops.includes('damage');
    const partTool = ops.some((o) => ['dismantle', 'exposePart', 'loosenPart', 'markPart'].includes(o));
    const res = c.rules.resource || 'thread';
    const rv = c.player[res] || 0, rmax = c.rules[`${res}Max`] ?? 0;
    const mech = c.player.mechanism?.state || null;
    const gain = def.effects.filter((e) => e.op === 'gainRes' || e.op === 'gainThread').reduce((n, e) => n + (e.amount || 0), 0);
    let score = 0, target = null, part = null;
    // ---- Phase 06 artisan mechanics (generic: read from the card's own ops)
    let artisan = null;
    if (all.includes('repairMechanism') && ops.length <= 2 && !isAttack) artisan = mech === 'jammed' ? 3.4 : 0;
    else if (ops.includes('jamMechanism')) artisan = mech === 'jammed' ? 2 : 0.15;
    else if (ops.includes('triggerProgram') || ops.includes('advanceProgram')) artisan = (c.player.program || []).length ? 2.6 : 0;
    else if (ops.includes('cancelProgram')) artisan = 0;
    else if (gain && !isAttack && !isBlock && def.target !== 'part') {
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
      const tolerate = (mode === 'body' || mode === 'part') && hpPct > 0.5 ? 5 : 0;
      score = need > tolerate ? 2.2 + defensiveBias : 0.3;
      if (hpPct < 0.35 && need > 0) score += 1;
    } else if (def.target === 'part' || def.target === 'enemy_or_part') {
      // selective salvage: only aim at a part when it actually removes a threat or is worth it
      const wantParts = mode === 'part' || mode === 'dismantle';
      let best = null;
      if (wantParts || def.target === 'part') {
        for (const e of living) for (const p of e.parts || []) {
          if (p.state === 'removed') continue;
          if (partTool && mode !== 'dismantle' && def.target === 'part' && p.state === 'active' && strategy !== 'selective_dismantle') continue;
          const out = partTool ? 'removed' : 'broken';
          if (!partTool && p.state !== 'active') continue;
          const left = partTool ? p.resistance - p.progress : p.durability;
          let v = partThreat(run, e, p, out) - left * 0.25 + (partTool ? 1 : 0);
          // precision salvage: expose first, then dismantle without breaking (Pristine stays conditional)
          const pristineCand = mode === 'dismantle' && p.state === 'active' && !p.everBroken && !!partDef(e.defId, p.partId).loot?.pristine;
          if (pristineCand) {
            // Exposed is consumed by the next dismantle, so expose right before the finishing pry
            const dis = def.effects.filter((x) => x.op === 'dismantle').reduce((n, x) => n + (x.amount || 0), 0) + (def.effects.some((x) => x.keen) ? (c.player.sharpness || 0) : 0);
            if (!partTool && p.exposed) continue; // a plain hit would break the exposed part
            if (ops.includes('exposePart') && dis) v += 3; // expose + dismantle in one card
            else if (ops.includes('exposePart') && !p.exposed) v += left <= 7 ? 2.5 : -1;
            else if (p.exposed && dis) v += isAttack ? 0.5 : 3;
            else if (!p.exposed && dis >= left && hand.some((u) => effectiveDef(c.cards[u].defId, c.cards[u].upgrade).effects.some((x) => x.op === 'exposePart'))) v -= 2; // expose first
            if (ops.includes('markPart')) v += 0.8;
          }
          if (!best || v > best.v) best = { v, p, e };
        }
      }
      // selective: an attack goes into a part only when it neutralises a real threat soon
      if (best && (def.target === 'part' || best.v >= 3)) { part = best.p.pid; score = def.target === 'part' ? 1.6 : 1.7; if (ops.includes('markPart') && (mode === 'dismantle' || mode === 'part')) score += 0.4; }
      else if (def.target === 'enemy_or_part' && isAttack) { target = focus(estDamage(run, def))?.uid; score = 1.2 + Math.min(1, estDamage(run, def) / 20); }
      else score = 0;
    } else if (def.target === 'enemy') { target = (prim.length ? [...prim].sort((a, b) => a.hp - b.hp)[0] : lowest)?.uid; score = isAttack ? 1.2 : 0.7; }
    else if (def.target === 'all_enemies') score = living.length > 1 ? 1.5 : 1.1;
    else score = 0.5;
    if (score <= 0) continue;
    if (strategy === 'artisan_build' && BUILD_OPS[run.character || 'tailor'].some((o) => all.includes(o))) score += 0.35;
    const v = validatePlay(run, charOf(run), uid, target, part);
    if (v.ok) cand.push({ uid, target, part, score: score + (def.cost === 0 ? 0.3 : 0) });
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
    case 'selective_part_break': return hpPct > 0.3 ? 'part' : 'defensive';
    case 'selective_dismantle': return hpPct > 0.3 ? 'dismantle' : 'defensive';
    case 'artisan_build': {
      if (hpPct < 0.35) return 'defensive';
      return run.character === 'carver' ? 'dismantle' : run.character === 'clockmaker' ? (c.context === 'boss' ? 'part' : 'body') : 'body';
    }
    case 'adaptive_hybrid': {
      if (hpPct < 0.4) return 'defensive';
      if (c.context === 'boss') return 'part';
      if (c.context === 'elite') return 'body';
      return c.enemies.filter((e) => e.alive).length === 1 ? 'dismantle' : 'body';
    }
    default: return 'body';
  }
}

export function fightCombat(ctl, strategy, log) {
  const run = ctl.run;
  let guard = 0;
  while (run.combat && run.combat.status === 'active' && guard++ < 70) {
    if (USE_WORKSHOP) useConsumables(ctl, strategy, log, { incoming: incoming(run) });
    if (run.combat.status !== 'active') break;
    let pick, k = 0;
    while (run.combat.status === 'active' && k++ < 12 && (pick = chooseCard(run, strategy, combatMode(run, strategy)))) {
      const r = ctl.dispatch(CMD.PLAY_CARD, { uid: pick.uid, target: pick.target, part: pick.part });
      if (!r.ok) break;
      log.commands.push(['play', pick.uid, pick.target, pick.part]);
    }
    if (run.combat.status === 'active') { ctl.dispatch(CMD.END_TURN); log.commands.push(['end_turn']); }
  }
  return run.combat?.status || 'stalled';
}

// ------------------------------------------------------------------ rewards & rooms
const CARD_VALUE = {
  body_rush: (d) => (d.effects.some((e) => e.op === 'damage') ? 3 : 1) + (d.rarity === 'uncommon' ? 0.5 : 0),
  defensive: (d) => (d.effects.some((e) => e.op === 'block') ? 3 : 1.2) + (d.rarity === 'uncommon' ? 0.5 : 0),
  selective_part_break: (d) => (d.target === 'enemy_or_part' || d.target === 'part' ? 2.6 : 1.5) + (d.effects.some((e) => e.op === 'block') ? 0.8 : 0),
  selective_dismantle: (d) => (d.effects.some((e) => ['dismantle', 'loosenPart', 'exposePart'].includes(e.op)) ? 3 : 1.5) + (d.effects.some((e) => e.op === 'block') ? 0.8 : 0),
  adaptive_hybrid: (d) => 2 + (d.effects.some((e) => e.op === 'block') ? 0.6 : 0) + (d.effects.some((e) => e.op === 'draw') ? 0.5 : 0),
  artisan_build: (d, ch) => (BUILD_OPS[ch].some((o) => opsDeep(d.effects).includes(o)) ? 3 : 1.3) + (d.effects.some((e) => e.op === 'block') ? 0.5 : 0),
};
const cardValue = (strategy, d, ch = 'tailor') => CARD_VALUE[strategy](d, ch) + (d.effects.some((e) => e.op === 'heal') ? 1.5 : 0) + (d.rarity === 'rare' ? 1 : 0);
function resolveReward(ctl, strategy, log, stats) {
  const run = ctl.run;
  const p = run.pending;
  if (!p) return;
  if (p.materials?.state === 'offered') {
    const r = ctl.dispatch(CMD.CLAIM_MATERIALS);
    if (!r.ok) { ctl.dispatch(CMD.LEAVE_MATERIALS); stats.lootLeft++; log.commands.push(['leave_materials']); } else log.commands.push(['claim_materials']);
  }
  const deckSize = run.deck.length;
  const opts = p.options.map((id, i) => ({ i, v: cardValue(strategy, getCardDef(id), run.character || 'tailor') - (deckSize > 18 ? 2.5 : 0) }));
  const best = opts.sort((a, b) => b.v - a.v)[0];
  if (best && best.v > 1.4) { ctl.dispatch(CMD.CHOOSE_REWARD, { index: best.i }); log.commands.push(['choose_reward', best.i]); stats.cardPicks[p.options[best.i]] = (stats.cardPicks[p.options[best.i]] || 0) + 1; }
  else { ctl.dispatch(CMD.SKIP_REWARD); log.commands.push(['skip_reward']); stats.skips++; }
}

/** Inventory management a player would do: discard the least valuable stacks (Damaged first,
 *  then smallest) with confirmation until a bundle fits. Only outside combat (domain rule). */
const QV = { damaged: 1, intact: 3, pristine: 6 };
function makeRoom(ctl, bundle, log, stats) {
  const run = ctl.run;
  for (let k = 0; k < 8 && !planAdd(run.inventory, bundle).ok; k++) {
    const slots = run.inventory.slots.map((s, i) => (s ? { i, v: QV[s.mat.split('_')[1]] * 10 + s.qty, s } : null)).filter(Boolean).sort((a, b) => a.v - b.v);
    if (!slots.length) break;
    const r = ctl.dispatch(CMD.DISCARD_MATERIAL, { slot: slots[0].i, qty: slots[0].s.qty, confirmed: true });
    if (!r.ok) break;
    log.commands.push(['discard', slots[0].i, slots[0].s.qty]);
    stats.discarded += slots[0].s.qty;
  }
  return planAdd(run.inventory, bundle).ok;
}
function claimPending(ctl, log, stats) {
  for (const p of [...ctl.run.pendingLoot]) {
    if (!makeRoom(ctl, p.bundle, log, stats)) continue;
    if (ctl.dispatch(CMD.CLAIM_PENDING, { id: p.id }).ok) log.commands.push(['claim_pending', p.id]);
  }
}

function handleRoom(ctl, strategy, log, stats) {
  const run = ctl.run;
  const room = ctl.currentRoom();
  if (!run.combat && run.pendingLoot.length) claimPending(ctl, log, stats);
  if (run.resolvedRooms.includes(room.id) && room.kind !== 'workshop') return;
  if (room.kind === 'cache') {
    ctl.dispatch(CMD.INTERACT); log.commands.push(['interact']);
    const rec = run.caches[room.id];
    if (rec && rec.state === 'opened') makeRoom(ctl, rec.bundle, log, stats);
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
        const fits = !pv.materials.length || planAdd(run.inventory, pv.materials).ok || pv.materials.length <= 2;
        let v = pv.heal * (hpPct < 0.7 ? 0.5 : 0.1) + pv.materials.reduce((n, m) => n + m.qty * (m.mat.endsWith('intact') ? 1 : 0.6), 0) - pv.hpLoss * (hpPct < 0.5 ? 0.8 : 0.25) + (pv.card ? 2 : 0) - (pv.curse ? 2.5 : 0);
        if (!fits) v = -99;
        return { o, v };
      }).sort((a, b) => b.v - a.v);
      const chosenPv = eventOptionPreview(run, room.id, scored[0].o, charOf(run));
      if (chosenPv.materials.length) makeRoom(ctl, chosenPv.materials, log, stats);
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

const invSig = (run) => run.inventory.slots.map((x) => (x ? `${x.mat}:${x.qty}` : '-')).join('|') + `#${run.deck.length}`;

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
export function playFullRun(seed, strategy, character = 'tailor') {
  const run = createRun({ seed, character, now: 1 });
  const events = new EventBus();
  const ctl = new GameController({ run, events });
  const log = { seed, strategy, character, commands: [] };
  // Phase 06 mechanic counters (read from committed domain events; never feed back into decisions)
  const mech = {};
  const MECH = ['program:added', 'program:executed', 'program:fizzled', 'program:cancelled', 'mechanism:changed', 'mechanism:guarded', 'part:marked', 'part:marks_cleared', 'helper:summoned', 'part:removed', 'part:broken'];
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
  const stats = { workshopOps: {}, workshopVisits: 0, wsSig: null, combats: [], cardPicks: {}, skips: 0, safeUsed: 0, events: {}, lootLeft: 0, cachePending: 0, discarded: 0, skipRooms: new Set(), bossReachedHp: null, defeatBy: null, reachedBoss: false, reachedElite: false };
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
        stats.combats.push({ enc, context: ctx, result: st, turns: c?.turn || 0, hpLost: hp0 - run.player.hp, broken: (c?.salvage || []).filter((s) => s.outcome === 'broken').length, removed: (c?.salvage || []).filter((s) => s.outcome === 'removed').length });
        if (st === 'defeat') { stats.defeatBy = enc; break; }
        resolveReward(ctl, strategy, log, stats);
        break; // re-plan after every fight
      }
      handleRoom(ctl, strategy, log, stats);
    }
    if (run.status !== 'active') break;
    handleRoom(ctl, strategy, log, stats);
    if (USE_WORKSHOP) healOutside(ctl, log);
  }
  const inv = run.inventory.slots.filter(Boolean).length;
  log.finalDeck = run.deck.map((c) => ({ ...c }));
  return {
    mech, seed, strategy, character: run.character, completed: !!run.ledgers.biomes?.[run.biome], status: run.status, hp: run.player.hp, deck: run.deck.length,
    invUsed: inv, invCap: run.inventory.capacity, quality: { ...run.stats.quality }, materials: Object.values(run.stats.materials || {}).reduce((a, b) => a + b, 0),
    parts: { ...run.stats.parts }, steps: run.stats.steps, ...stats, skipRooms: [...stats.skipRooms], commands: log.commands.length, trace: log,
    workshop: run.workshop ? {
      equipped: run.workshop.equipment.filter(Boolean).map((u) => { const it = run.workshop.items[u]; return { defId: it.defId, level: it.level, modules: (it.modules || []).map((m) => run.workshop.items[m].defId) }; }),
      blueprints: run.workshop.blueprints.length, stats: { ...run.workshop.stats }, upgradedCards: run.deck.filter((c) => c.upgrade > 0).length, boundCards: run.deck.filter((c) => c.bound).length,
      maxHp: run.player.maxHp, invCap: run.inventory.capacity,
    } : null,
  };
}
