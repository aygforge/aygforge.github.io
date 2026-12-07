// Phase 06.1 one-shot card conversion (kept as documentation of the mapping). Every card keeps its id,
// cost, rarity, type and its tactical intent; only the legacy part mechanics are translated:
//   target part / enemy_or_part      -> enemy (single target: the whole enemy)
//   exposePart                       -> disrupt (1 enemy action)
//   loosenPart N                     -> disrupt for N enemy actions (or requiresHit after a hit)
//   dismantle N (part HP)            -> salvage 1 (N <= 5) / 2 (N >= 6), keen kept (precision salvage)
//   part-only damage                 -> same damage + disrupt that requires HP loss (requiresHit)
//   markPart (part / enemy scope)    -> markEnemy (enemy-level Carve Mark)
// Damage, block, draw, resource and cost values are NOT changed by this script.
// Writes data/cards/*.json and scripts/p061/card_conversion.json (old -> new table for the report).
// Run once: node scripts/p061/convert-cards.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const FILES = ['tailor', 'clockmaker', 'carver', 'common', 'special', 'crafted'];
const D = { op: 'disrupt' };
const S = (amount, keen) => (keen ? { op: 'salvage', amount, keen: true } : { op: 'salvage', amount });
const M = (stacks) => ({ op: 'markEnemy', stacks });

// Explicit per-card conversions (effects + upgrade patch rewritten so every patch path stays valid).
const EXPLICIT = {
  tl_pick_seam: { effects: [S(1), { op: 'disrupt', turns: 1 }], upgrade: { 'effects.0.amount': 2 } },
  tl_tailors_chalk: { effects: [D, { op: 'draw', amount: 1 }], upgrade: { 'effects.1.amount': 2 } },
  tl_unpick: { effects: [{ op: 'disrupt', turns: 2 }, S(1)], upgrade: { 'effects.0.turns': 3 } },
  tl_careful_cut: { effects: [{ op: 'damage', amount: 8, type: 'cut' }, { op: 'disrupt', requiresHit: true }], upgrade: { 'effects.0.amount': 11 } },
  tl_selvage_cut: { effects: [{ op: 'damage', amount: 6, type: 'cut' }, { op: 'disrupt', requiresHit: true }], upgrade: { 'effects.0.amount': 8 } },
  tl_unpick_gently: { effects: [D, S(1)], upgrade: { 'effects.1.amount': 2 } },
  ck_loosen_cog: { effects: [S(1), { op: 'disrupt', turns: 1 }], upgrade: { 'effects.0.amount': 2 } },
  ck_calibrate: { effects: [D, { op: 'gainRes', amount: 1 }], upgrade: { effects: [D, { op: 'gainRes', amount: 1 }, { op: 'draw', amount: 1 }] } },
  ck_pocket_cog: { effects: [{ op: 'damage', amount: 9, type: 'mechanical' }, { op: 'disrupt', requiresHit: true }], upgrade: { 'effects.0.amount': 12 } },
  ck_sprocket_saw: { effects: [{ op: 'damage', amount: 11, type: 'mechanical' }, { op: 'disrupt', turns: 2, requiresHit: true }], upgrade: { 'effects.0.amount': 14 } },
  ck_mechanical_eye: { effects: [D, { op: 'program', delay: 1, trigger: 'turn_start', fallback: 'fizzle', effects: [{ op: 'damage', amount: 5, type: 'mechanical' }, S(1)] }], upgrade: { 'effects.1.effects.0.amount': 7 } },
  cv_mark_grain: { effects: [M(2), { op: 'draw', amount: 1 }], upgrade: { cost: 0 } },
  cv_chisel_pry: { effects: [S(1, true), D], upgrade: { 'effects.0.amount': 2 } },
  cv_survey: { effects: [M(1), { op: 'draw', amount: 1 }], upgrade: { 'effects.1.amount': 2 } },
  cv_gouge: { effects: [M(1), { op: 'damage', amount: 5, type: 'cut' }], upgrade: { 'effects.1.amount': 7 } },
  cv_crack_open: { effects: [D, S(1, true)], upgrade: { 'effects.1.amount': 2 } },
  cv_knock_loose: { effects: [{ op: 'damage', amount: 5, type: 'impact' }, { op: 'disrupt', turns: 2, requiresHit: true }], upgrade: { 'effects.1.turns': 3 } },
  cv_wedge: { effects: [{ op: 'damage', amount: 5, type: 'impact' }, S(1, true)], upgrade: { 'effects.1.amount': 2 } },
  cv_mark_and_strike: { effects: [M(1), { op: 'damage', amount: 7, type: 'cut', keen: true }], upgrade: { 'effects.1.amount': 10 } },
  cv_master_cut: { effects: [{ op: 'damage', amount: 10, type: 'cut', keen: true }, { op: 'if', cond: { marked: true }, then: [D, S(1)] }], upgrade: { 'effects.0.amount': 13 } },
  cv_hollow_out: { effects: [{ op: 'salvage', amount: 0, keen: true, amountFrom: { source: 'marks', mult: 1, add: 1 } }, { op: 'clearMarks' }], upgrade: { 'effects.0.amountFrom.add': 2 } },
  cv_engrave: { effects: [M(3)], upgrade: { cost: 0 } },
  cv_pristine_eye: { effects: [D, { op: 'draw', amount: 2 }], upgrade: { 'effects.1.amount': 3 } },
  cv_reading_the_wood: { effects: [M(2)], upgrade: { cost: 0 } },
  cv_mallet_and_chisel: { effects: [{ op: 'damage', amount: 8, type: 'impact' }, { op: 'disrupt', requiresHit: true }, S(1, true)], upgrade: { 'effects.2.amount': 2 } },
  cv_masterwork: { effects: [D, S(2, true)], upgrade: { 'effects.1.amount': 3 } },
  cv_strip_down: { effects: [D, D, S(1, true)], upgrade: { 'effects.2.amount': 2 } },
  cm_scavenge: { effects: [S(1), { op: 'draw', amount: 1 }], upgrade: { 'effects.0.amount': 2 } },
  cm_crowbar: { effects: [{ op: 'damage', amount: 8, type: 'impact' }, D], upgrade: { 'effects.0.amount': 11 } },
  cr_masters_seam: { effects: [{ op: 'damage', amount: 12, type: 'cut' }, S(1)], upgrade: { 'effects.0.amount': 15 } },
  cr_pry_open: { effects: [{ op: 'disrupt', turns: 2 }], upgrade: { 'effects.0.turns': 3 } },
  cr_chisel_through: { effects: [D, S(1, true)], upgrade: { 'effects.1.amount': 2 } },
  cr_master_carve: { effects: [M(1), { op: 'damage', amount: 10, type: 'cut', keen: true }], upgrade: { 'effects.1.amount': 13 } },
  cr_mallet_mark: { effects: [{ op: 'damage', amount: 7, type: 'impact' }, M(1)], upgrade: { 'effects.0.amount': 10 } },
  cr_grain_read: { effects: [M(1), { op: 'draw', amount: 1 }], upgrade: { 'effects.1.amount': 2 } },
  cr_sand_down: { effects: [{ op: 'disrupt', turns: 2 }, S(1)], upgrade: { 'effects.0.turns': 3 } },
  cr_stamp_mark: { effects: [M(3)], upgrade: { exhaust: false } },
};
const LEGACY_OPS = new Set(['dismantle', 'exposePart', 'loosenPart', 'securePart', 'repairPart', 'markPart']);
const hasLegacy = (o) => JSON.stringify(o).match(/"op":"(dismantle|exposePart|loosenPart|securePart|repairPart|markPart)"/);

const table = [];
let total = 0;
for (const f of FILES) {
  const file = path.join(root, 'data/cards', f + '.json');
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const c of data.cards) {
    total++;
    const before = { target: c.target, effects: c.effects, upgrade: c.upgrade };
    const ex = EXPLICIT[c.id];
    const wasPart = ['part', 'enemy_or_part'].includes(c.target);
    if (!ex && !wasPart) { if (hasLegacy(c)) throw new Error('unmapped legacy card ' + c.id); continue; }
    if (wasPart) c.target = 'enemy';
    if (ex) { c.effects = ex.effects; c.upgrade = ex.upgrade; }
    if (hasLegacy(c)) throw new Error('legacy op left in ' + c.id);
    table.push({ id: c.id, pool: f, kind: ex ? 'converted' : 'retargeted', before, after: { target: c.target, effects: c.effects, upgrade: c.upgrade } });
  }
  fs.writeFileSync(file, JSON.stringify(data, null, 1) + '\n');
}
fs.writeFileSync(path.join(root, 'scripts/p061/card_conversion.json'), JSON.stringify({ total, changed: table.length, converted: table.filter((x) => x.kind === 'converted').length, retargeted: table.filter((x) => x.kind === 'retargeted').length, cards: table }, null, 1) + '\n');
console.log('cards', total, 'changed', table.length, 'converted', table.filter((x) => x.kind === 'converted').length, 'retargeted', table.filter((x) => x.kind === 'retargeted').length, 'legacy ops', [...LEGACY_OPS].join(','));
