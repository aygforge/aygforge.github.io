// CardDef registry (stable content IDs) + CardInstance helpers. Defs are immutable data;
// instances carry uid, upgrade level and temporary modifiers only.
import tailorCards from '../../data/cards/tailor.json';
import specialCards from '../../data/cards/special.json';
import craftedCards from '../../data/cards/crafted.json';
import clockmakerCards from '../../data/cards/clockmaker.json';
import carverCards from '../../data/cards/carver.json';
import commonCards from '../../data/cards/common.json';

const ALL = [tailorCards, clockmakerCards, carverCards, commonCards, specialCards, craftedCards];
export const CARD_DEFS = new Map();
for (const pool of ALL) for (const c of pool.cards) {
  if (CARD_DEFS.has(c.id)) throw new Error('duplicate card ' + c.id);
  CARD_DEFS.set(c.id, Object.freeze({ ...c, pool: pool.pool, owner: c.character || pool.owner }));
}
export const CARD_TYPES = ['attack', 'skill', 'power', 'status', 'curse'];
export const RARITIES = ['starter', 'common', 'uncommon', 'rare', 'special', 'crafted'];

export function getCardDef(id) {
  const d = CARD_DEFS.get(id);
  if (!d) throw new Error('Unknown card ' + id);
  return d;
}

/** Apply an upgrade patch ("effects.0.amount": 9) to a deep copy of the def. */
export function effectiveDef(defId, upgrade = 0) {
  const base = getCardDef(defId);
  if (!upgrade || !base.upgrade) return base;
  const d = JSON.parse(JSON.stringify(base));
  for (const [path, value] of Object.entries(base.upgrade)) {
    const keys = path.split('.');
    let o = d;
    for (let i = 0; i < keys.length - 1; i++) o = o[keys[i]];
    o[keys[keys.length - 1]] = value;
  }
  d.upgraded = true;
  return Object.freeze(d);
}

export function makeInstance(uid, defId, upgrade = 0) {
  getCardDef(defId);
  return { uid, defId, upgrade, costMod: 0 };
}

/** Can this card instance be upgraded in the Workshop? (has an upgrade spec and is not yet upgraded) */
export function canUpgradeCard(inst) {
  const d = getCardDef(inst.defId);
  return !!d.upgrade && !(inst.upgrade > 0) && !['status', 'curse'].includes(d.type);
}

export function energyCost(inst) {
  const d = effectiveDef(inst.defId, inst.upgrade);
  return Math.max(0, (d.cost || 0) + (inst.costMod || 0) + (inst.tempCostMod || 0));
}
/** Character-resource cost. `threadCost` is the Tailor's (stable) name for the generic `resCost`. */
export function threadCost(inst) {
  const d = effectiveDef(inst.defId, inst.upgrade);
  return Math.max(0, d.threadCost ?? d.resCost ?? 0);
}
export const resourceCost = threadCost;

/** Cards of one or several pools (data order). */
export function poolCards(pool) {
  const pools = Array.isArray(pool) ? pool : [pool];
  return [...CARD_DEFS.values()].filter((c) => pools.includes(c.pool));
}

/** Can a character hold/receive this card? (character restriction; 'any' = everyone) */
export function cardAllowedFor(def, characterId) {
  return def.owner === 'any' || def.owner === characterId;
}
