// Phase 06.1 balance bot: Workshop decisions through the PRODUCTION GameController (CMD.WORKSHOP).
// Only the three real operations on the bot's own materials: craft (equipment per category / Belt
// items), upgrade (equipment levels with a branch at Level 2, and cards), recycle (only as part of a
// confirmed replacement). No free materials, no debug equipment.
import { CMD } from '../../src/core/commands.js';
import * as WS from '../../src/workshop/workshopService.js';
import { getProduct, productEffects, CATEGORIES } from '../../src/workshop/workshopData.js';
import { getCardDef } from '../../src/cards/cardRegistry.js';

// effect weights per strategy (amount-normalised)
const W = {
  body_rush: { damageBonus: 3, firstTurnEnergy: 3, firstTurnDraw: 2, maxHp: 0.5, startBlock: 0.5, blockBonus: 1.5, healAfterCombat: 1, startThread: 1, conditional: 0.5, disruptedDamageBonus: 1, salvageBonus: 0.3, startDisrupt: 1 },
  defensive: { blockBonus: 3, startBlock: 0.9, maxHp: 0.6, healAfterCombat: 1.6, conditional: 1.2, damageBonus: 1.5, firstTurnEnergy: 2, firstTurnDraw: 1.5, startThread: 1, startDisrupt: 1.5 },
  disrupt_salvage: { disruptedDamageBonus: 2.5, salvageBonus: 2.5, startDisrupt: 2.5, damageBonus: 2, blockBonus: 2, maxHp: 0.5, startBlock: 0.5, firstTurnEnergy: 2.5, firstTurnDraw: 1.5, healAfterCombat: 1 },
  adaptive_hybrid: { damageBonus: 2.5, blockBonus: 2.5, disruptedDamageBonus: 1.5, maxHp: 0.6, startBlock: 0.6, firstTurnEnergy: 3, firstTurnDraw: 2, healAfterCombat: 1.2, startThread: 1, salvageBonus: 1, startDisrupt: 1.5 },
  artisan_build: { damageBonus: 2, blockBonus: 2, disruptedDamageBonus: 1.5, salvageBonus: 1.2, maxHp: 0.5, startBlock: 0.5, firstTurnEnergy: 2.5, firstTurnDraw: 1.5, healAfterCombat: 1, startThread: 1.2, startHelper: 1, startDisrupt: 1.5 },
};
// artisan effect kinds (same weight for every strategy; the bot plays the character's resource)
const W6 = { startResource: 1, resourceMax: 0.8, keenBonus: 1.6, programDamageBonus: 1.6, markDamageBonus: 1.2, windPerTurn: 0.4, jamGuard: 1.5, startMark: 1.2 };
const effScore = (strategy, effects) => effects.reduce((n, e) => {
  if (e.kind === 'conditional') return n + (W[strategy].conditional || 0.3) * (e.effect?.amount || 0);
  if (e.kind === 'startHelper') return n + 2;
  if (e.kind === 'helperDamage' || e.kind === 'helperMaxHp') return n + 0.2 * e.amount;
  if (e.kind === 'startStatus') return n + 0.5 * e.amount;
  return n + (W[strategy][e.kind] ?? W6[e.kind] ?? 0.3) * (e.amount ?? 1);
}, 0);
export const productScore = (strategy, defId, level = 0, branch = null) => effScore(strategy, productEffects(getProduct(defId), level, branch));
const BELT_VALUE = { pr_ck_jam_wrench: 2.5, pr_ck_chime_bell: 2, pr_ck_oil_reservoir: 2, pr_cv_carve_mark_stamp: 1.5, pr_cv_sanding_block: 1.5, pr_cv_wood_wax: 2.5, pr_cm_bandage: 2, pr_tl_mending_kit: 3, pr_cm_plank_shield: 2.5, pr_cm_spring_coil: 2.5, pr_tl_silk_reel: 1.5, pr_cm_oil_can: 2, pr_tl_seam_ripper_tool: 2 };
const beltValue = (strategy, id) => (BELT_VALUE[id] || 1) + (strategy === 'disrupt_salvage' && (id === 'pr_cm_oil_can' || id === 'pr_tl_seam_ripper_tool' || id === 'pr_ck_oil_reservoir') ? 1 : 0) + (strategy === 'defensive' && id === 'pr_cm_plank_shield' ? 1 : 0);

let txn = 0;
function op(ctl, log, payload) {
  const r = ctl.dispatch(CMD.WORKSHOP, { ...payload, txId: `bot_${++txn}_${payload.op}` });
  log.commands.push(['workshop', payload.op, r.ok]);
  return r;
}
const known = (run) => WS.knownRecipes(run);
const slotScore = (run, s, c) => { const u = run.workshop.equipment[c]; const it = u && run.workshop.items[u]; return it ? productScore(s, it.defId, it.level, it.branch) : -1; };

/** Is a Workshop visit worth a detour right now? (pure: previews only) */
export function workshopWorth(run, strategy) {
  if (!run.workshop) return false;
  for (const rid of known(run)) {
    const pv = WS.craftPreview(run, rid);
    if (!pv.affordable) continue;
    if (pv.product.kind === 'equipment' && pv.place.replacesDef !== pv.product.id && productScore(strategy, pv.product.id) > slotScore(run, strategy, pv.product.category) + 0.4) return true;
    if (pv.product.kind === 'belt' && run.workshop.belt.includes(null)) return true;
  }
  for (const c of CATEGORIES) { const u = run.workshop.equipment[c]; if (u && bestUpgrade(run, strategy, u)) return true; }
  return false;
}

/** Upgrade preview for an equipped item, choosing the strategy's best branch at Level 2. */
function bestUpgrade(run, strategy, uid) {
  const base = WS.upgradePreview(run, uid);
  if (base.ok) return { pv: base, branch: null };
  if (base.reason !== 'choose_branch') return null;
  const opts = base.options.map((o) => ({ o, v: effScore(strategy, o.after) })).sort((a, b) => b.v - a.v);
  const pv = WS.upgradePreview(run, uid, opts[0].o.id);
  return pv.ok ? { pv, branch: opts[0].o.id } : null;
}

/** One Workshop visit: spend materials by strategy priority. Returns a summary of what was done. */
export function workshopVisit(ctl, strategy, log, stats) {
  const run = ctl.run;
  const done = { craft: 0, replace: 0, upgrade: 0, card_upgrade: 0, belt: 0 };
  for (let guard = 0; guard < 16; guard++) {
    let acted = false;
    // 1) equipment: the best affordable item that beats the item in its category (replace = recycle old)
    const cands = known(run).map((rid) => ({ rid, pv: WS.craftPreview(run, rid) }))
      .filter((x) => x.pv.product?.kind === 'equipment' && x.pv.place.replacesDef !== x.pv.product.id)
      .map((x) => ({ ...x, gain: productScore(strategy, x.pv.product.id) - slotScore(run, strategy, x.pv.product.category) }))
      .filter((x) => x.gain > 0.4).sort((a, b) => b.gain - a.gain);
    const best = cands.find((x) => x.pv.affordable);
    if (best) {
      const r = op(ctl, log, { op: 'craft', recipe: best.rid, replace: !!best.pv.place.replaces });
      if (r.ok) { done.craft++; if (r.replaced) done.replace++; acted = true; }
    }
    if (acted) continue;
    // 2) upgrade equipped items (best first), choosing a branch at Level 2
    for (const c of CATEGORIES.filter((c) => run.workshop.equipment[c]).sort((a, b) => slotScore(run, strategy, b) - slotScore(run, strategy, a))) {
      const u = run.workshop.equipment[c];
      const up = bestUpgrade(run, strategy, u);
      if (up && op(ctl, log, { op: 'upgrade', uid: u, branch: up.branch }).ok) { done.upgrade++; acted = true; break; }
    }
    if (acted) continue;
    // 3) up to two card upgrades per visit: the cards the strategy values most
    const cards = run.deck.map((c) => ({ c, pv: WS.cardUpgradePreview(run, c.uid) })).filter((x) => x.pv.ok)
      .map((x) => ({ ...x, v: cardWorth(strategy, getCardDef(x.c.defId)) })).sort((a, b) => b.v - a.v);
    if (cards[0] && done.card_upgrade < 2 && op(ctl, log, { op: 'card_upgrade', card: cards[0].c.uid }).ok) { done.card_upgrade++; continue; }
    // 4) Belt items into free Belt slots
    if (run.workshop.belt.includes(null)) {
      const cs = known(run).map((rid) => ({ rid, pv: WS.craftPreview(run, rid) })).filter((x) => x.pv.ok && x.pv.product.kind === 'belt')
        .sort((a, b) => beltValue(strategy, b.pv.product.id) - beltValue(strategy, a.pv.product.id));
      if (cs[0] && op(ctl, log, { op: 'craft', recipe: cs[0].rid }).ok) { done.belt++; continue; }
    }
    break;
  }
  if (stats) { stats.workshopVisits = (stats.workshopVisits || 0) + 1; for (const [k, v] of Object.entries(done)) stats.workshopOps[k] = (stats.workshopOps[k] || 0) + v; }
  return done;
}

function cardWorth(strategy, d) {
  const ops = JSON.stringify(d.effects);
  const dmg = ops.includes('"damage"'), blk = ops.includes('"block"');
  const salv = ops.includes('"disrupt"') || ops.includes('"salvage"');
  const base = { body_rush: dmg ? 3 : 1, defensive: blk ? 3 : 1.4, disrupt_salvage: salv ? 3 : 1.4, adaptive_hybrid: 2, artisan_build: 2 }[strategy];
  return base + (d.rarity === 'rare' ? 1.5 : d.rarity === 'uncommon' ? 0.7 : 0) + (d.rarity === 'starter' ? -0.3 : 0);
}

/** In-combat Belt policy (start of a player turn). Uses CMD.USE_BELT; each item costs Energy. */
export function useBelt(ctl, strategy, log, { incoming = 0 } = {}) {
  const run = ctl.run;
  const w = run.workshop;
  if (!w || !run.combat || run.combat.status !== 'active') return 0;
  let used = 0;
  for (const uid of [...w.belt]) {
    if (!uid || !w.items[uid]) continue;
    const def = getProduct(w.items[uid].defId);
    const u = def.use;
    if (u.cost > run.combat.player.energy) continue;
    const effs = u.effects;
    const hpPct = run.player.hp / run.player.maxHp;
    const boss = run.combat.context !== 'normal';
    let target = null, go = false;
    if (effs.some((e) => e.op === 'repairMechanism')) go = run.combat.player.mechanism?.state === 'jammed' || incoming - (run.combat.player.block || 0) >= 12;
    else if (effs.some((e) => e.op === 'applyStatus' && e.target === 'all_enemies')) go = boss || incoming >= 12;
    else if (effs.some((e) => e.op === 'heal')) go = hpPct < 0.4;
    else if (effs.some((e) => e.op === 'block')) go = incoming - (run.combat.player.block || 0) >= 9 || (boss && incoming >= 6);
    else if (effs.some((e) => e.op === 'gainEnergy' || e.op === 'gainThread' || e.op === 'draw')) go = boss || (run.combat.turn === 1 && run.combat.enemies.filter((e) => e.alive).length > 1);
    else if (u.target === 'enemy') {
      const prim = run.combat.enemies.filter((e) => e.alive && e.primary !== false).sort((a, b) => b.maxHp - a.maxHp)[0];
      if (prim && (boss || strategy === 'disrupt_salvage' || strategy === 'artisan_build') && (prim.mechs || []).some((m) => m.state === 'active')) { go = true; target = prim.uid; }
    }
    if (!go) continue;
    const r = ctl.dispatch(CMD.USE_BELT, { uid, target });
    log.commands.push(['use_belt', def.id, r.ok]);
    if (r.ok) used++;
  }
  return used;
}
