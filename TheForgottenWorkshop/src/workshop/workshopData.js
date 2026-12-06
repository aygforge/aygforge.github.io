// Workshop content registry: Blueprint -> Recipe -> Product (+ optional Bound Card) and Modules.
// Three separate data layers (data/workshop/*.json), stable IDs, bundled at build time (file:// safe).
import rules from '../../data/workshop/rules.json';
import blueprintsData from '../../data/workshop/blueprints.json';
import recipesData from '../../data/workshop/recipes.json';
import productsData from '../../data/workshop/products.json';
import modulesData from '../../data/workshop/modules.json';
import plannedData from '../../data/workshop/planned.json';

export const WORKSHOP_RULES = Object.freeze(rules);
const freezeMap = (list) => new Map(list.map((x) => [x.id, Object.freeze(x)]));
export const BLUEPRINTS = freezeMap(blueprintsData.blueprints);
export const RECIPES = freezeMap(recipesData.recipes);
export const PRODUCTS = freezeMap(productsData.products);
export const MODULES = freezeMap(modulesData.modules);
export const PLANNED = Object.freeze(plannedData);

export const QUALITY_ORDER = rules.qualityOrder;
export const qRank = (q) => QUALITY_ORDER.indexOf(q);
export const qualityValue = (q) => rules.qualityValue[q];

/** Effect kinds an equipment/module effect may use (validated by the content audit). */
export const EFFECT_KINDS = ['damageBonus', 'partDamageBonus', 'dismantleBonus', 'blockBonus', 'startBlock', 'startThread', 'threadMax',
  'firstTurnDraw', 'firstTurnEnergy', 'helperMaxHp', 'helperDamage', 'maxHp', 'healAfterCombat', 'weakHitBonus', 'startStatus', 'startLoosen', 'startHelper', 'conditional',
  // Phase 06 character mechanics
  'startResource', 'resourceMax', 'keenBonus', 'programDamageBonus', 'markDamageBonus', 'windPerTurn', 'jamGuard', 'startMark'];

const get = (map, kind) => (id) => { const d = map.get(id); if (!d) throw new Error(`Unknown ${kind} ${id}`); return d; };
export const getBlueprint = get(BLUEPRINTS, 'blueprint');
export const getRecipe = get(RECIPES, 'recipe');
export const getProduct = get(PRODUCTS, 'product');
export const getModule = get(MODULES, 'module');

export const recipeForProduct = (productId) => [...RECIPES.values()].find((r) => r.product === productId) || null;
export const recipeOf = (blueprintId) => RECIPES.get(getBlueprint(blueprintId).recipes[0]);

/** Blueprints usable by a character in a run (own + common). Planned (Phase 06) IDs are never included. */
export function blueprintsFor(character) {
  return [...BLUEPRINTS.values()].filter((b) => b.runAvailable && (b.character === null || b.character === character));
}
export const startingBlueprints = (character) => blueprintsFor(character).filter((b) => b.discovery.start).map((b) => b.id);

/** Effects of a product at a level (0-based); consumables have none (they have `use`). */
export function productEffects(def, level = 0) {
  if (!def.levels) return [];
  return def.levels[Math.min(level, def.levels.length - 1)].effects;
}
export const maxLevel = (def) => (def.levels ? def.levels.length - 1 : 0);
export const socketsAt = (def, level = 0) => (def.modules ? def.modules.sockets[Math.min(level, def.modules.sockets.length - 1)] : 0);

/** Module compatibility: any of the module's tags must match a product tag ('any' matches every equipment). */
export function moduleCompatible(moduleDef, productDef) {
  if (productDef.kind !== 'equipment') return false;
  return moduleDef.compatible.includes('any') || moduleDef.compatible.some((t) => productDef.tags.includes(t));
}

/** Value of a requirement/bundle in Damaged-equivalents (used by anti-loop audits and balance). */
export function linesValue(lines) {
  return lines.reduce((s, l) => s + l.qty * qualityValue(l.quality || l.mat.split('_').pop()), 0);
}

export function contentCounts() {
  const prods = [...PRODUCTS.values()];
  return {
    blueprints: BLUEPRINTS.size, recipes: RECIPES.size, products: PRODUCTS.size, modules: MODULES.size,
    byCharacter: { tailor: prods.filter((p) => p.character === 'tailor').length, clockmaker: prods.filter((p) => p.character === 'clockmaker').length, carver: prods.filter((p) => p.character === 'carver').length, common: prods.filter((p) => p.character === null).length },
    byKind: { equipment: prods.filter((p) => p.kind === 'equipment').length, consumable: prods.filter((p) => p.kind === 'consumable').length },
    boundCards: prods.filter((p) => p.boundCard).length,
    planned: { blueprints: PLANNED.blueprints.length, modules: PLANNED.modules.length },
    fullGameTargets: { blueprints: 60, products: 60, modules: 30 },
  };
}
