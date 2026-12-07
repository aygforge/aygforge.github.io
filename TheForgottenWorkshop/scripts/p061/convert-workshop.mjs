// Phase 06.1 one-shot Workshop content conversion (kept as documentation of the mapping):
// - quality recipes -> plain six-material recipes, re-costed by tier (not 1:1: Pristine x3 != 3 plain)
// - 47 equipment -> three categories (main_tool / protection / mechanism) with finite 3-level paths
// - 30 independent modules -> 2-3 specialization branches chosen at Level 2 (module_conversion.json)
// - 13 consumables -> single-use Mechanism Belt items with an Energy cost
// - legacy part effects -> Smart Salvage effects
// Run once: node scripts/p061/convert-workshop.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const P = (f) => path.join(root, 'data/workshop', f);
const read = (f) => JSON.parse(fs.readFileSync(P(f), 'utf8'));
const write = (f, d) => fs.writeFileSync(P(f), JSON.stringify(d, null, 1) + '\n');
const products = read('products.json');
if (products.products.some((p) => p.category || p.kind === 'belt')) { console.log('already converted'); process.exit(0); }
const recipes = read('recipes.json');
const blueprints = read('blueprints.json');
const modules = read('modules.json').modules;
const rules = read('rules.json');
const QV = { damaged: 1, intact: 3, pristine: 9 };

// ---------------------------------------------------------------- effects
function mapEffect(e) {
  switch (e.kind) {
    case 'partDamageBonus': case 'weakHitBonus': return { kind: 'disruptedDamageBonus', amount: e.amount };
    case 'dismantleBonus': return { kind: 'salvageBonus', amount: 1 };
    case 'startLoosen': return { kind: 'startDisrupt', amount: 1 };
    case 'conditional': return { ...e, effect: mapEffect(e.effect) };
    default: return { ...e };
  }
}
function mergeEffects(list) {
  const out = [];
  for (const e of list.map(mapEffect)) {
    const same = e.kind !== 'conditional' && e.kind !== 'startStatus' && e.kind !== 'startHelper' && out.find((x) => x.kind === e.kind && (x.dmgType || null) === (e.dmgType || null));
    if (same) same.amount = (same.amount || 0) + (e.amount || 0); else out.push(e);
  }
  for (const e of out) if (e.kind === 'salvageBonus') e.amount = Math.min(1, e.amount);
  for (const e of out) if (e.kind === 'startDisrupt') e.amount = Math.min(1, e.amount);
  return out;
}
const catOf = (p) => (p.tags.includes('tool') ? 'main_tool' : p.tags.includes('armor') ? 'protection' : 'mechanism');

// ---------------------------------------------------------------- costs
function recost(lines, total) {
  const w = {};
  for (const l of lines) { const t = l.type || l.material; w[t] = (w[t] || 0) + l.qty * QV[l.quality || 'damaged']; }
  const types = Object.keys(w);
  const sum = types.reduce((n, t) => n + w[t], 0);
  const out = types.map((t) => ({ material: t, raw: (w[t] / sum) * total }));
  for (const o of out) o.qty = Math.max(1, Math.floor(o.raw));
  let left = total - out.reduce((n, o) => n + o.qty, 0);
  for (const o of [...out].sort((a, b) => (b.raw - Math.floor(b.raw)) - (a.raw - Math.floor(a.raw)))) { if (left <= 0) break; o.qty++; left--; }
  return out.map(({ material, qty }) => ({ material, qty }));
}
const CRAFT = { equipment: { 1: 4, 2: 6, 3: 8 }, belt: { 1: 2, 2: 3, 3: 4 } };
const UP = { 1: [3, 5], 2: [4, 6], 3: [5, 7] };

// ---------------------------------------------------------------- belt (consumables)
const BELT = {
  pr_tl_silk_reel: { cost: 0, target: 'none', effects: [{ op: 'gainThread', amount: 3 }] },
  pr_tl_mending_kit: { cost: 1, target: 'none', effects: [{ op: 'heal', amount: 10 }] },
  pr_tl_seam_ripper_tool: { cost: 1, target: 'enemy', effects: [{ op: 'damage', amount: 4, type: 'cut' }, { op: 'salvage', amount: 2 }] },
  pr_cm_bandage: { cost: 1, target: 'none', effects: [{ op: 'heal', amount: 7 }] },
  pr_cm_plank_shield: { cost: 1, target: 'none', effects: [{ op: 'block', amount: 12 }] },
  pr_cm_spring_coil: { cost: 0, target: 'none', effects: [{ op: 'draw', amount: 2 }, { op: 'gainEnergy', amount: 1 }] },
  pr_cm_oil_can: { cost: 1, target: 'enemy', effects: [{ op: 'disrupt', turns: 2 }] },
  pr_ck_chime_bell: { cost: 1, target: 'none', effects: [{ op: 'applyStatus', status: 'slack', stacks: 2, target: 'all_enemies' }] },
  pr_ck_jam_wrench: { cost: 1, target: 'none', effects: [{ op: 'repairMechanism' }, { op: 'block', amount: 6 }] },
  pr_ck_oil_reservoir: { cost: 1, target: 'enemy', effects: [{ op: 'disrupt', turns: 2 }, { op: 'salvage', amount: 1 }] },
  pr_cv_sanding_block: { cost: 0, target: 'enemy', effects: [{ op: 'salvage', amount: 2 }] },
  pr_cv_carve_mark_stamp: { cost: 0, target: 'enemy', effects: [{ op: 'markEnemy', stacks: 3 }] },
  pr_cv_wood_wax: { cost: 1, target: 'none', effects: [{ op: 'heal', amount: 8 }] },
};

// ---------------------------------------------------------------- modules -> branches
const modCompatible = (m, p) => (m.character === null || m.character === p.character) && (m.compatible.includes('any') || m.compatible.some((t) => p.tags.includes(t)));
const conversion = [];
for (const m of modules) conversion.push({ module: m.id, branch: `br_${m.id.slice(3)}`, effects: mergeEffects(m.effects), character: m.character, compatible: m.compatible, products: [], refund: recost(m.recipe.materials, Math.max(1, Math.floor(m.recipe.materials.reduce((n, l) => n + l.qty * QV[l.quality], 0) / 2))) });

for (const p of products.products) {
  delete p.dismantle;
  if (p.kind === 'consumable') {
    const b = BELT[p.id];
    if (!b) throw new Error('no belt mapping ' + p.id);
    p.kind = 'belt';
    p.use = { kind: 'use', context: 'combat', cost: b.cost, target: b.target, effects: b.effects };
    delete p.modules;
    continue;
  }
  p.category = catOf(p);
  p.levels = p.levels.map((l) => ({ effects: mergeEffects(l.effects) }));
  delete p.modules;
  const kinds = new Set(p.levels[2].effects.map((e) => e.kind));
  const cands = modules.filter((m) => modCompatible(m, p))
    .map((m) => conversion.find((c) => c.module === m.id))
    .sort((a, b) => (+(b.character === p.character && !!p.character) - +(a.character === p.character && !!p.character))
      || (+kinds.has(a.effects[0].kind) - +kinds.has(b.effects[0].kind)) || a.branch.localeCompare(b.branch));
  const picked = [];
  for (const c of cands) { if (picked.length >= 3) break; if (picked.some((x) => x.effects[0].kind === c.effects[0].kind)) continue; picked.push(c); }
  for (const c of cands) { if (picked.length >= 2) break; if (!picked.includes(c)) picked.push(c); }
  if (picked.length < 2) throw new Error('not enough branches for ' + p.id);
  p.branches = picked.map((c) => { c.products.push(p.id); return { id: c.branch, fromModule: c.module, effects: c.effects }; });
}
fs.writeFileSync(P('module_conversion.json'), JSON.stringify({ schema: 1, note: 'Phase 06.1: the 30 Phase 05/06 modules are no longer items. Each became a Level-2 specialization branch on compatible equipment (branch effects apply at Level 2 and double at Level 3). Legacy module instances in old saves are refunded with `refund` materials (half their crafting value).', modules: conversion }, null, 1) + '\n');

for (const r of recipes.recipes) {
  const p = products.products.find((x) => x.id === r.product);
  const bp = blueprints.blueprints.find((b) => b.id === r.blueprint);
  const tier = bp.tier;
  r.materials = recost(r.materials, CRAFT[p.kind === 'belt' ? 'belt' : 'equipment'][tier]);
  delete r.allowHigherQuality;
  if (p.kind === 'belt') r.upgrades = [];
  else r.upgrades = r.upgrades.map((u, i) => ({ level: u.level, materials: recost(u.materials, UP[tier][i]) }));
}
recipes.note = 'Phase 06.1: plain six-material costs by tier (equipment 4/6/8, belt 2/3/4; upgrades L2 3/4/5, L3 5/6/7).';

// ---------------------------------------------------------------- blueprints: enemy discovery source
const enemies = JSON.parse(fs.readFileSync(path.join(root, 'data/enemies/storage_halls.json'), 'utf8')).enemies;
for (const b of blueprints.blueprints) {
  const from = enemies.filter((e) => e.loot?.blueprint?.ids.includes(b.id)).map((e) => e.id);
  if (from.length) b.discovery = { ...b.discovery, sources: [...new Set([...(b.discovery.sources || []), 'enemy'])], enemies: from };
}

// ---------------------------------------------------------------- rules
const ruleOut = {
  schema: 2,
  note: 'Phase 06.1: three operations (Craft / Upgrade / Recycle), three equipment categories, three-slot Mechanism Belt. No quality, no modules, no repair, no Satchel expansion.',
  categories: ['main_tool', 'protection', 'mechanism'],
  belt: { slots: 3 },
  recycle: { refundPct: 50, note: 'Recycle returns floor(50%) of every material invested (craft + upgrades), per type; always strictly less than the cost, so no loop can create materials.' },
  branchLevel: 2,
  branchLevel3Mult: 2,
  cardUpgrade: { affinity: rules.cardUpgrade.affinity, cost: { starter: 2, common: 2, uncommon: 3, rare: 4, crafted: 3 } },
  discovery: rules.discovery,
  txLedgerKeep: rules.txLedgerKeep,
};
write('rules.json', ruleOut);
write('products.json', products);
write('recipes.json', recipes);
write('blueprints.json', blueprints);
fs.unlinkSync(P('modules.json'));
const eq = products.products.filter((p) => p.kind === 'equipment');
console.log('equipment', eq.length, 'by category', JSON.stringify(eq.reduce((o, p) => ((o[p.category] = (o[p.category] || 0) + 1), o), {})), 'belt', products.products.filter((p) => p.kind === 'belt').length);
console.log('modules used', conversion.filter((c) => c.products.length).length, '/ 30; unused', conversion.filter((c) => !c.products.length).map((c) => c.module).join(','));
