// Phase 05 balance bot: Workshop decisions through the PRODUCTION GameController (CMD.WORKSHOP).
// Only real operations on the bot's own materials: craft, equip, upgrade, modules, card upgrade,
// convert, inventory expansion, repair, consumables. No free materials, no debug equipment.
import { CMD } from '../../src/core/commands.js';
import * as WS from '../../src/workshop/workshopService.js';
import { MODULES, getProduct, getRecipe, productEffects, moduleCompatible, socketsAt } from '../../src/workshop/workshopData.js';
import { getCardDef } from '../../src/cards/cardRegistry.js';

// effect weights per strategy (amount-normalised)
const W = {
  body_rush: { damageBonus: 3, firstTurnEnergy: 3, firstTurnDraw: 2, maxHp: 0.5, startBlock: 0.5, blockBonus: 1.5, healAfterCombat: 1, startThread: 1, conditional: 0.5, partDamageBonus: 0.5, weakHitBonus: 0.8 },
  defensive: { blockBonus: 3, startBlock: 0.9, maxHp: 0.6, healAfterCombat: 1.6, conditional: 1.2, damageBonus: 1.5, firstTurnEnergy: 2, firstTurnDraw: 1.5, startThread: 1 },
  selective_part_break: { partDamageBonus: 2.5, weakHitBonus: 1.5, damageBonus: 2, blockBonus: 2, maxHp: 0.5, startBlock: 0.5, firstTurnEnergy: 2.5, firstTurnDraw: 1.5, healAfterCombat: 1 },
  selective_dismantle: { dismantleBonus: 3, startLoosen: 2.5, partDamageBonus: 2, blockBonus: 2, maxHp: 0.5, startBlock: 0.5, firstTurnEnergy: 2.5, firstTurnDraw: 1.5, healAfterCombat: 1 },
  adaptive_hybrid: { damageBonus: 2.5, blockBonus: 2.5, partDamageBonus: 1.5, maxHp: 0.6, startBlock: 0.6, firstTurnEnergy: 3, firstTurnDraw: 2, healAfterCombat: 1.2, startThread: 1, dismantleBonus: 1, weakHitBonus: 1 },
  artisan_build: { damageBonus: 2, blockBonus: 2, partDamageBonus: 1.5, dismantleBonus: 1.5, maxHp: 0.5, startBlock: 0.5, firstTurnEnergy: 2.5, firstTurnDraw: 1.5, healAfterCombat: 1, startThread: 1.2, startHelper: 1 },
};
// Phase 06 artisan effect kinds (same weight for every strategy; the bot plays the character's resource)
const W6 = { startResource: 1, resourceMax: 0.8, keenBonus: 1.6, programDamageBonus: 1.6, markDamageBonus: 1.2, windPerTurn: 0.4, jamGuard: 1.5, startMark: 1.2 };
const effScore = (strategy, effects) => effects.reduce((n, e) => {
  if (e.kind === 'conditional') return n + (W[strategy].conditional || 0.3) * (e.effect?.amount || 0);
  if (e.kind === 'startHelper') return n + 2;
  if (e.kind === 'helperDamage' || e.kind === 'helperMaxHp') return n + 0.2 * e.amount;
  if (e.kind === 'startStatus') return n + 0.5 * e.amount;
  return n + (W[strategy][e.kind] ?? W6[e.kind] ?? 0.3) * (e.amount ?? 1);
}, 0);
export const productScore = (strategy, defId, level = 0) => effScore(strategy, productEffects(getProduct(defId), level));
const CONSUMABLE_VALUE = { pr_ck_jam_wrench: 2.5, pr_ck_chime_bell: 2, pr_ck_oil_reservoir: 1.5, pr_cv_carve_mark_stamp: 1.5, pr_cv_sanding_block: 1.5, pr_cv_wood_wax: 2.5, pr_cm_bandage: 2, pr_tl_mending_kit: 3, pr_cm_plank_shield: 2.5, pr_cm_spring_coil: 2.5, pr_tl_silk_reel: 1.5, pr_cm_oil_can: 1.5, pr_tl_seam_ripper_tool: 1.5 };
const consumableValue = (strategy, id) => (CONSUMABLE_VALUE[id] || 1) + ((strategy === 'selective_dismantle' || strategy === 'selective_part_break') && (id === 'pr_cm_oil_can' || id === 'pr_tl_seam_ripper_tool') ? 1.5 : 0) + (strategy === 'defensive' && id === 'pr_cm_plank_shield' ? 1 : 0);

// diagnostic ablation for balance analysis only (TFW_WS_ABLATE=cards,consumables,equipment,upgrade,modules)
const ABL = new Set((typeof process !== 'undefined' && process.env?.TFW_WS_ABLATE || '').split(',').filter(Boolean));
let txn = 0;
function op(ctl, log, payload) {
  const r = ctl.dispatch(CMD.WORKSHOP, { ...payload, txId: `bot_${++txn}_${payload.op}` });
  log.commands.push(['workshop', payload.op, r.ok]);
  return r;
}
const known = (run) => WS.knownRecipes(run).filter((rid) => { const rc = getRecipe(rid); return !rc.character || rc.character === run.character; });
const owned = (run, defId) => Object.values(run.workshop.items).some((it) => it.defId === defId);
const equippedScores = (run, s) => run.workshop.equipment.map((u, i) => ({ i, uid: u, score: u ? productScore(s, run.workshop.items[u].defId, run.workshop.items[u].level) : -1 }));

/** Is a Workshop visit worth a detour right now? (pure: previews only) */
export function workshopWorth(run, strategy) {
  if (!run.workshop) return false;
  const eq = equippedScores(run, strategy);
  const worst = Math.min(...eq.map((x) => x.score));
  for (const rid of known(run)) {
    const pv = WS.craftPreview(run, rid);
    if (!pv.alloc?.ok) continue;
    if (pv.product.kind === 'equipment' && !owned(run, pv.product.id) && productScore(strategy, pv.product.id) > worst + 0.4) return true;
    if (pv.product.kind === 'consumable' && run.workshop.consumables.includes(null)) return true;
  }
  for (const x of eq) if (x.uid && WS.upgradePreview(run, x.uid).ok) return true;
  return false;
}

/** One Workshop visit: spend materials by strategy priority. Returns a summary of what was done. */
export function workshopVisit(ctl, strategy, log, stats) {
  const run = ctl.run;
  const done = { craft: 0, equip: 0, upgrade: 0, card_upgrade: 0, convert: 0, expand: 0, craft_module: 0, install: 0, repair: 0, dismantle: 0 };
  const w = run.workshop;
  let moduleFailed = false;
  for (let guard = 0; guard < 16; guard++) {
    let acted = false;
    // 0) a crowded Satchel (or salvage already left behind) is expanded before anything else
    const crowd = run.inventory.slots.filter(Boolean).length / run.inventory.capacity;
    if ((crowd >= 0.75 || (stats?.lootLeft || 0) > (stats?.lootLeftAtExpand || 0)) && WS.expandPreview(run).ok && op(ctl, log, { op: 'expand' }).ok) { done.expand++; if (stats) stats.lootLeftAtExpand = stats.lootLeft; continue; }
    // 1) equipment: craft the best affordable item that beats the worst equipped slot
    const eq = equippedScores(run, strategy);
    const worst = eq.reduce((a, b) => (b.score < a.score ? b : a));
    const cands = known(run).map((rid) => ({ rid, pv: WS.craftPreview(run, rid) }))
      .filter((x) => x.pv.product?.kind === 'equipment' && !owned(run, x.pv.product.id))
      .map((x) => ({ ...x, score: productScore(strategy, x.pv.product.id) })).sort((a, b) => b.score - a.score);
    const best = cands.find((x) => x.pv.alloc?.ok);
    if (!ABL.has('equipment') && best && best.score > worst.score + 0.4) {
      // a better item that needs only a conversion: convert first
      const r = op(ctl, log, { op: 'craft', recipe: best.rid });
      if (r.ok) {
        done.craft++;
        const m = r.made[0];
        if (m.where === 'rack') {
          const e = op(ctl, log, { op: 'equip', uid: m.uid, slot: worst.i });
          if (e.ok) done.equip++;
        }
        acted = true;
      }
    } else if (cands[0] && cands[0].score > worst.score + 0.4 && !cands[0].pv.alloc?.ok) {
      // 2) convert Damaged -> Intact when that alone unlocks the top item
      const miss = cands[0].pv.alloc.missing;
      if (miss.length === 1 && (miss[0].quality === 'intact' || miss[0].quality === 'pristine')) {
        // Damaged -> Intact, or Intact -> Pristine (Phase 06: conversion is the second Pristine route)
        const from = miss[0].quality === 'intact' ? 'damaged' : 'intact';
        const c = op(ctl, log, { op: 'convert', type: miss[0].type, from, times: miss[0].missing });
        if (c.ok) { done.convert += miss[0].missing; if (from === 'intact') done.convertPristine = (done.convertPristine || 0) + miss[0].missing; acted = true; }
      }
    }
    if (acted) continue;
    // 3) upgrade equipped items, best first
    for (const x of ABL.has('upgrade') ? [] : eq.filter((x) => x.uid).sort((a, b) => b.score - a.score)) {
      if (WS.upgradePreview(run, x.uid).ok && op(ctl, log, { op: 'upgrade', uid: x.uid }).ok) { done.upgrade++; acted = true; break; }
      const um = WS.upgradePreview(run, x.uid).alloc?.missing || [];
      if (um.length === 1 && um[0].quality !== 'damaged') {
        const from = um[0].quality === 'intact' ? 'damaged' : 'intact';
        const c = op(ctl, log, { op: 'convert', type: um[0].type, from, times: um[0].missing });
        if (c.ok) { done.convert += um[0].missing; if (from === 'intact') done.convertPristine = (done.convertPristine || 0) + um[0].missing; acted = true; break; }
      }
    }
    if (acted) continue;
    // 4) repair worn equipment
    for (const u of w.equipment.filter(Boolean)) {
      const it = w.items[u];
      if (it.durability !== undefined && it.durability < getProduct(it.defId).durability.max && WS.repairPreview(run, u).ok && op(ctl, log, { op: 'repair', uid: u }).ok) { done.repair++; acted = true; break; }
    }
    if (acted) continue;
    // 5) one card upgrade per pass: the card the strategy values most
    const cards = run.deck.map((c) => ({ c, pv: WS.cardUpgradePreview(run, c.uid) })).filter((x) => x.pv.ok)
      .map((x) => ({ ...x, v: cardWorth(strategy, getCardDef(x.c.defId)) })).sort((a, b) => b.v - a.v);
    if (!ABL.has('cards') && cards[0] && done.card_upgrade < 2 && op(ctl, log, { op: 'card_upgrade', card: cards[0].c.uid }).ok) { done.card_upgrade++; continue; }
    // 6) modules: craft one compatible module for an equipped item with a free socket
    const activeMods = WS.activeModules(run);
    for (const pu of moduleFailed || ABL.has('modules') ? [] : w.equipment.filter(Boolean)) {
      const p = w.items[pu], pd = getProduct(p.defId);
      if ((p.modules || []).length >= socketsAt(pd, p.level) || activeMods.length >= WS.SLOTS.modules) continue;
      const mods = [...MODULES.values()].filter((md) => (!md.character || md.character === run.character) && moduleCompatible(md, pd))
        .sort((a, b) => effScore(strategy, b.effects) - effScore(strategy, a.effects));
      for (const md of mods) {
        if (effScore(strategy, md.effects) < 1) break;
        if (!WS.moduleCraftPreview(run, md.id).ok) continue;
        // pre-check install legality on the would-be module (unique / sockets)
        if (md.unique && activeMods.some((u) => w.items[u].defId === md.id)) continue;
        const c = op(ctl, log, { op: 'craft_module', module: md.id });
        if (!c.ok) continue;
        done.craft_module++;
        const ins = op(ctl, log, { op: 'install', module: c.uid, product: pu });
        if (ins.ok) done.install++;
        else moduleFailed = true; // keep it on the rack; never churn materials
        acted = true; break;
      }
      if (acted) break;
    }
    if (acted) continue;
    // 7) consumables into free belt slots
    if (!ABL.has('consumables') && w.consumables.includes(null)) {
      const cs = known(run).map((rid) => ({ rid, pv: WS.craftPreview(run, rid) })).filter((x) => x.pv.ok && x.pv.product.kind === 'consumable')
        .sort((a, b) => consumableValue(strategy, b.pv.product.id) - consumableValue(strategy, a.pv.product.id));
      if (cs[0] && op(ctl, log, { op: 'craft', recipe: cs[0].rid }).ok) { done.craft++; continue; }
    }
    // 8) inventory expansion when the Satchel is crowded
    const used = run.inventory.slots.filter(Boolean).length;
    if (used / run.inventory.capacity >= 0.5 && WS.expandPreview(run).ok && op(ctl, log, { op: 'expand' }).ok) { done.expand++; continue; }
    break;
  }
  if (stats) { stats.workshopVisits = (stats.workshopVisits || 0) + 1; for (const [k, v] of Object.entries(done)) stats.workshopOps[k] = (stats.workshopOps[k] || 0) + v; }
  return done;
}

function cardWorth(strategy, d) {
  const dmg = d.effects.some((e) => e.op === 'damage'), blk = d.effects.some((e) => e.op === 'block');
  const salv = d.effects.some((e) => ['dismantle', 'loosenPart', 'exposePart'].includes(e.op));
  const base = { body_rush: dmg ? 3 : 1, defensive: blk ? 3 : 1.4, selective_part_break: d.target === 'enemy_or_part' || d.target === 'part' ? 2.6 : 1.4, selective_dismantle: salv ? 3 : 1.4, adaptive_hybrid: 2 }[strategy];
  return base + (d.rarity === 'rare' ? 1.5 : d.rarity === 'uncommon' ? 0.7 : 0) + (d.starter ? -0.3 : 0);
}

/** In-combat consumable policy (start of a player turn). Uses CMD.USE_CONSUMABLE. */
export function useConsumables(ctl, strategy, log, { incoming = 0 } = {}) {
  const run = ctl.run;
  const w = run.workshop;
  if (!w || !run.combat || run.combat.status !== 'active') return 0;
  let used = 0;
  for (const uid of [...w.consumables]) {
    if (!uid || !w.items[uid]) continue;
    const def = getProduct(w.items[uid].defId);
    const effs = def.use.effects;
    const hpPct = run.player.hp / run.player.maxHp;
    const boss = run.combat.context !== 'normal';
    let target = null, part = null, go = false;
    if (effs.some((e) => e.op === 'repairMechanism')) go = run.combat.player.mechanism?.state === 'jammed' || incoming - (run.combat.player.block || 0) >= 12;
    else if (effs.some((e) => e.op === 'applyStatus' && e.target === 'all_enemies')) go = boss || incoming >= 12;
    else if (effs.some((e) => e.op === 'heal')) go = hpPct < 0.4;
    else if (effs.some((e) => e.op === 'block')) go = incoming - (run.combat.player.block || 0) >= 9 || (boss && incoming >= 6);
    else if (effs.some((e) => e.op === 'gainEnergy' || e.op === 'gainThread')) go = boss || run.combat.turn === 1 && run.combat.enemies.filter((e) => e.alive).length > 1;
    else if (def.use.target === 'part') {
      const prim = run.combat.enemies.filter((e) => e.alive && e.primary !== false).sort((a, b) => b.maxHp - a.maxHp)[0];
      const p = prim?.parts?.find((x) => x.state !== 'removed');
      if (prim && p && (boss || strategy.startsWith('selective') || strategy === 'artisan_build')) { go = true; target = prim.uid; part = p.pid; }
    }
    if (!go) continue;
    const r = ctl.dispatch(CMD.USE_CONSUMABLE, { uid, target, part });
    log.commands.push(['use_consumable', def.id, r.ok]);
    if (r.ok) used++;
  }
  return used;
}

/** Out of combat: drink a heal when low before pressing on. */
export function healOutside(ctl, log) {
  const run = ctl.run;
  const w = run.workshop;
  if (!w || run.combat) return;
  for (const uid of [...w.consumables]) {
    if (!uid || run.player.hp / run.player.maxHp >= 0.5) continue;
    const use = WS.consumableUse(run, uid);
    if (use?.context === 'any' && use.effects.some((e) => e.op === 'heal')) {
      const r = ctl.dispatch(CMD.WORKSHOP, { op: 'use', uid, txId: `bot_${++txn}_use` });
      log.commands.push(['workshop', 'use', r.ok]);
    }
  }
}
