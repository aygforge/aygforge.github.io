// Equipment effects (base level + Level-2 specialization branch) -> one modifier snapshot used by the
// central combat pipeline. Effects are always DERIVED from the current equipped state (never
// accumulated by transactions), so equip/replace/recycle loops cannot stack a bonus twice.
// Phase 06.1: no durability, no wear, no modules.
import { getProduct, productEffects, CATEGORIES } from './workshopData.js';

export function emptyMods() {
  return {
    damage: {}, disruptedDamage: 0, salvage: 0, block: 0, helperDamage: 0, helperMaxHp: 0, healAfterCombat: 0, maxHp: 0,
    keen: 0, programDamage: 0, markDamage: 0, windPerTurn: 0, jamGuard: 0,
    start: { block: 0, thread: 0, threadMax: 0, draw: 0, energy: 0, statuses: {}, disrupt: 0, helpers: [], resource: 0, resourceMax: 0, marks: 0 },
    conditional: [], sources: [],
  };
}

/** Equipped equipment instances in category order (Main Tool, Protection, Mechanism). */
export function equippedItems(run) {
  const ws = run.workshop;
  if (!ws) return [];
  return CATEGORIES.map((c) => ws.equipment[c]).filter(Boolean).map((uid) => ws.items[uid]).filter(Boolean);
}

/** Every live effect entry with its source equipment instance. */
export function activeEffectEntries(run) {
  const out = [];
  for (const it of equippedItems(run)) for (const e of productEffects(getProduct(it.defId), it.level, it.branch)) out.push({ effect: e, source: it.uid, defId: it.defId });
  return out;
}

function addEffect(mods, e) {
  const a = e.amount || 0;
  switch (e.kind) {
    case 'damageBonus': { const k = e.dmgType || 'any'; mods.damage[k] = (mods.damage[k] || 0) + a; break; }
    case 'disruptedDamageBonus': mods.disruptedDamage += a; break;
    case 'salvageBonus': mods.salvage += a; break;
    case 'startDisrupt': mods.start.disrupt += a; break;
    case 'blockBonus': mods.block += a; break;
    case 'helperDamage': mods.helperDamage += a; break;
    case 'helperMaxHp': mods.helperMaxHp += a; break;
    case 'healAfterCombat': mods.healAfterCombat += a; break;
    case 'maxHp': mods.maxHp += a; break;
    case 'startBlock': mods.start.block += a; break;
    case 'startThread': mods.start.thread += a; break;
    case 'threadMax': mods.start.threadMax += a; break;
    case 'firstTurnDraw': mods.start.draw += a; break;
    case 'firstTurnEnergy': mods.start.energy += a; break;
    case 'startStatus': mods.start.statuses[e.status] = (mods.start.statuses[e.status] || 0) + a; break;
    case 'startHelper': if (!mods.start.helpers.includes(e.helper)) mods.start.helpers.push(e.helper); break;
    case 'conditional': mods.conditional.push({ when: e.when, effect: e.effect }); break;
    // Phase 06 character mechanics (each applies only where the character has the mechanic)
    case 'startResource': mods.start.resource += a; break;
    case 'resourceMax': mods.start.resourceMax += a; break;
    case 'keenBonus': mods.keen += a; break;
    case 'programDamageBonus': mods.programDamage += a; break;
    case 'markDamageBonus': mods.markDamage += a; break;
    case 'windPerTurn': mods.windPerTurn += a; break;
    case 'jamGuard': mods.jamGuard += a; break;
    case 'startMark': mods.start.marks += a; break;
    default: throw new Error('Unknown equipment effect ' + e.kind);
  }
}

/** Aggregate modifier snapshot from the run's current equipment (pure). */
export function equipmentMods(run) {
  const mods = emptyMods();
  for (const { effect, source, defId } of activeEffectEntries(run)) { addEffect(mods, effect); mods.sources.push({ source, defId, kind: effect.kind }); }
  return mods;
}

/** Character base max HP + equipment max HP (equipping never heals; unequipping clamps HP). */
export function syncDerivedStats(run) {
  const base = run.player.baseMaxHp ?? run.player.maxHp;
  run.player.baseMaxHp = base;
  const mods = equipmentMods(run);
  run.player.maxHp = base + mods.maxHp;
  if (run.player.hp > run.player.maxHp) run.player.hp = run.player.maxHp;
}

// ------------------------------------------------------------------ combat-time lookups (EffectResolver)
function condHolds(ctx, when) {
  if (when.helper !== undefined) return (ctx.combat.helpers.some((h) => h.alive)) === when.helper;
  if (when.hpBelowPct !== undefined) return ctx.run.player.hp < ctx.run.player.maxHp * when.hpBelowPct;
  if (when.mechanism !== undefined) return ctx.combat.player.mechanism?.state === when.mechanism;
  if (when.programMin !== undefined) return (ctx.combat.player.program?.length || 0) >= when.programMin;
  return false;
}
function sumWith(ctx, kind, base, pick) {
  const mods = ctx.combat.player.mods;
  if (!mods) return 0;
  let n = base(mods);
  for (const c of mods.conditional || []) if (c.effect.kind === kind && condHolds(ctx, c.when)) n += pick(c.effect);
  return n;
}
const typed = (tbl, t) => (tbl?.[t] || 0) + (tbl?.any || 0);

/** Flat bonus added to each body hit of a player CARD attack. */
export const bodyDamageBonus = (ctx, dmgType) => sumWith(ctx, 'damageBonus', (m) => typed(m.damage, dmgType), (e) => (!e.dmgType || e.dmgType === dmgType ? e.amount : 0));
/** Flat bonus to each player card hit on an enemy whose mechanism is disrupted or disabled. */
export const disruptedDamageBonus = (ctx) => sumWith(ctx, 'disruptedDamageBonus', (m) => m.disruptedDamage || 0, (e) => e.amount);
/** Extra Smart Salvage points per player salvage effect (still bounded by the enemy's cap). */
export const salvageBonus = (ctx) => sumWith(ctx, 'salvageBonus', (m) => m.salvage || 0, (e) => e.amount);
export const blockBonus = (ctx) => sumWith(ctx, 'blockBonus', (m) => m.block || 0, (e) => e.amount);
export const helperDamageBonus = (ctx) => ctx.combat.player.mods?.helperDamage || 0;
export const keenBonus = (ctx) => sumWith(ctx, 'keenBonus', (m) => m.keen || 0, (e) => e.amount);
export const programDamageBonus = (ctx) => sumWith(ctx, 'programDamageBonus', (m) => m.programDamage || 0, (e) => e.amount);
export const markDamageBonus = (ctx) => sumWith(ctx, 'markDamageBonus', (m) => m.markDamage || 0, (e) => e.amount);
export const helperMaxHpBonus = (ctx) => ctx.combat.player.mods?.helperMaxHp || 0;

/** Combat start: snapshot the modifiers on the combat (equipment cannot change during combat). */
export function equipmentAtCombatStart(run) {
  return { mods: equipmentMods(run), worn: [] };
}
