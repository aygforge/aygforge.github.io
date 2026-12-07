// Workshop content registry: Blueprint -> Recipe -> Product (+ optional Bound Card).
// Phase 06.1: products are Equipment (three categories, finite 3-level paths with a Level-2
// specialization branch converted from the old modules) or single-use Mechanism Belt items.
// Data layers (data/workshop/*.json), stable IDs, bundled at build time (file:// safe).
import rules from '../../data/workshop/rules.json';
import blueprintsData from '../../data/workshop/blueprints.json';
import recipesData from '../../data/workshop/recipes.json';
import productsData from '../../data/workshop/products.json';
import moduleConversion from '../../data/workshop/module_conversion.json';

export const WORKSHOP_RULES = Object.freeze(rules);
const freezeMap = (list) => new Map(list.map((x) => [x.id, Object.freeze(x)]));
export const BLUEPRINTS = freezeMap(blueprintsData.blueprints);
export const RECIPES = freezeMap(recipesData.recipes);
export const PRODUCTS = freezeMap(productsData.products);
export const MODULE_CONVERSION = Object.freeze(moduleConversion.modules);
export const CATEGORIES = rules.categories;

/** Effect kinds an equipment / branch effect may use (validated by the content audit). */
export const EFFECT_KINDS = ['damageBonus', 'disruptedDamageBonus', 'salvageBonus', 'startDisrupt', 'blockBonus', 'startBlock', 'startThread', 'threadMax',
  'firstTurnDraw', 'firstTurnEnergy', 'helperMaxHp', 'helperDamage', 'maxHp', 'healAfterCombat', 'startStatus', 'startHelper', 'conditional',
  'startResource', 'resourceMax', 'keenBonus', 'programDamageBonus', 'markDamageBonus', 'windPerTurn', 'jamGuard', 'startMark'];

const get = (map, kind) => (id) => { const d = map.get(id); if (!d) throw new Error(`Unknown ${kind} ${id}`); return d; };
export const getBlueprint = get(BLUEPRINTS, 'blueprint');
export const getRecipe = get(RECIPES, 'recipe');
export const getProduct = get(PRODUCTS, 'product');

export const recipeForProduct = (productId) => [...RECIPES.values()].find((r) => r.product === productId) || null;
export const recipeOf = (blueprintId) => RECIPES.get(getBlueprint(blueprintId).recipes[0]);

/** Blueprints usable by a character in a run (own + common). */
export function blueprintsFor(character) {
  return [...BLUEPRINTS.values()].filter((b) => b.runAvailable && (b.character === null || b.character === character));
}
export const startingBlueprints = (character) => blueprintsFor(character).filter((b) => b.discovery.start).map((b) => b.id);

const scale = (e, k) => (k === 1 ? e : e.kind === 'conditional' ? { ...e, effect: scale(e.effect, k) } : { ...e, amount: (e.amount || 0) * k });
/**
 * Effects of equipment at a level (0-based: 0 = Level 1) with its chosen branch. Branch effects apply
 * from Level 2 and are multiplied at Level 3 (rules.branchLevel3Mult). Belt items have none.
 */
export function productEffects(def, level = 0, branchId = null) {
  if (!def.levels) return [];
  const base = def.levels[Math.min(level, def.levels.length - 1)].effects;
  const br = branchId && level >= rules.branchLevel - 1 ? def.branches.find((b) => b.id === branchId) : null;
  if (!br) return base;
  const k = level >= 2 ? rules.branchLevel3Mult : 1;
  return [...base, ...br.effects.map((e) => scale(e, k))];
}
export const maxLevel = (def) => (def.levels ? def.levels.length - 1 : 0);
export const branchOptions = (def) => def.branches || [];

export function contentCounts() {
  const prods = [...PRODUCTS.values()];
  const eq = prods.filter((p) => p.kind === 'equipment');
  return {
    blueprints: BLUEPRINTS.size, recipes: RECIPES.size, products: PRODUCTS.size,
    byCharacter: { tailor: prods.filter((p) => p.character === 'tailor').length, clockmaker: prods.filter((p) => p.character === 'clockmaker').length, carver: prods.filter((p) => p.character === 'carver').length, common: prods.filter((p) => p.character === null).length },
    byKind: { equipment: eq.length, belt: prods.filter((p) => p.kind === 'belt').length },
    byCategory: Object.fromEntries(CATEGORIES.map((c) => [c, eq.filter((p) => p.category === c).length])),
    branches: eq.reduce((n, p) => n + p.branches.length, 0),
    legacyModules: MODULE_CONVERSION.length,
    legacyModulesAsBranches: MODULE_CONVERSION.filter((m) => m.status === 'branch').length,
    boundCards: prods.filter((p) => p.boundCard).length,
    fullGameTargets: { blueprints: 60, products: 60 },
  };
}
