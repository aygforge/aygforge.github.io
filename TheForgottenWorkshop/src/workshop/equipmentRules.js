// Equipment & module effects -> one modifier snapshot used by the central combat pipeline.
// Effects are always DERIVED from the current equipped state (never accumulated by transactions),
// so equip/unequip/install loops cannot stack a bonus twice. Unique modules count once.
import { getProduct, getModule, productEffects } from './workshopData.js';

export function emptyMods() {
  return {
    damage: {}, partDamage: {}, dismantle: 0, block: 0, weakHit: 0, helperDamage: 0, helperMaxHp: 0, healAfterCombat: 0, maxHp: 0,
    keen: 0, programDamage: 0, markDamage: 0, windPerTurn: 0, jamGuard: 0,
    start: { block: 0, thread: 0, threadMax: 0, draw: 0, energy: 0, statuses: {}, loosen: 0, helpers: [], resource: 0, resourceMax: 0, marks: 0 },
    conditional: [], sources: [],
  };
}

/** Equipped product instances (in slot order) whose effects are live (durability > 0 when tracked). */
export function equippedItems(run) {
  const ws = run.workshop;
  if (!ws) return [];
  return ws.equipment.filter(Boolean).map((uid) => ws.items[uid]).filter(Boolean);
}

/** Every live effect entry with its source (product or module instance). */
export function activeEffectEntries(run) {
  const ws = run.workshop;
  const out = [];
  if (!ws) return out;
  const seenUnique = new Set();
  for (const it of equippedItems(run)) {
    const def = getProduct(it.defId);
    const worn = def.durability && it.durability <= 0;
    if (!worn) for (const e of productEffects(def, it.level)) out.push({ effect: e, source: it.uid, defId: it.defId, wear: !!def.durability });
    for (const mu of it.modules || []) {
      const m = ws.items[mu];
      if (!m) continue;
      const md = getModule(m.defId);
      if (md.unique) { if (seenUnique.has(md.id)) continue; seenUnique.add(md.id); }
      for (const e of md.effects) out.push({ effect: e, source: m.uid, defId: m.defId, module: true });
    }
  }
  return out;
}

function addEffect(mods, e) {
  const a = e.amount || 0;
  switch (e.kind) {
    case 'damageBonus': { const k = e.dmgType || 'any'; mods.damage[k] = (mods.damage[k] || 0) + a; break; }
    case 'partDamageBonus': { const k = e.dmgType || 'any'; mods.partDamage[k] = (mods.partDamage[k] || 0) + a; break; }
    case 'dismantleBonus': mods.dismantle += a; break;
    case 'blockBonus': mods.block += a; break;
    case 'weakHitBonus': mods.weakHit += a; break;
    case 'helperDamage': mods.helperDamage += a; break;
    case 'helperMaxHp': mods.helperMaxHp += a; break;
    case 'healAfterCombat': mods.healAfterCombat += a; break;
    case 'maxHp': mods.maxHp += a; break;
    case 'startBlock': mods.start.block += a; break;
    case 'startThread': mods.start.thread += a; break;
    case 'threadMax': mods.start.threadMax += a; break;
    case 'firstTurnDraw': mods.start.draw += a; break;
    case 'firstTurnEnergy': mods.start.energy += a; break;
    case 'startLoosen': mods.start.loosen += a; break;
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
/** Flat bonus added to each part hit of a player CARD attack. */
export const partDamageBonus = (ctx, dmgType) => sumWith(ctx, 'partDamageBonus', (m) => typed(m.partDamage, dmgType), (e) => (!e.dmgType || e.dmgType === dmgType ? e.amount : 0));
export const weakHitBonus = (ctx) => sumWith(ctx, 'weakHitBonus', (m) => m.weakHit || 0, (e) => e.amount);
export const dismantleBonus = (ctx) => sumWith(ctx, 'dismantleBonus', (m) => m.dismantle || 0, (e) => e.amount);
export const blockBonus = (ctx) => sumWith(ctx, 'blockBonus', (m) => m.block || 0, (e) => e.amount);
export const helperDamageBonus = (ctx) => ctx.combat.player.mods?.helperDamage || 0;
export const keenBonus = (ctx) => sumWith(ctx, 'keenBonus', (m) => m.keen || 0, (e) => e.amount);
export const programDamageBonus = (ctx) => sumWith(ctx, 'programDamageBonus', (m) => m.programDamage || 0, (e) => e.amount);
export const markDamageBonus = (ctx) => sumWith(ctx, 'markDamageBonus', (m) => m.markDamage || 0, (e) => e.amount);
export const helperMaxHpBonus = (ctx) => ctx.combat.player.mods?.helperMaxHp || 0;

/**
 * Combat start: snapshot the modifiers on the combat (equipment cannot change during combat),
 * wear durability items (their defined event), and return the start effects to resolve.
 */
export function equipmentAtCombatStart(run) {
  const mods = equipmentMods(run);
  const worn = [];
  for (const it of equippedItems(run)) {
    const def = getProduct(it.defId);
    if (def.durability?.wear === 'combat_start' && it.durability > 0) { it.durability -= 1; worn.push({ uid: it.uid, defId: it.defId, durability: it.durability }); }
  }
  return { mods, worn };
}
