// Phase 06.1 one-shot content conversion (kept as documentation of the mapping):
// enemy PartInstances -> enemy MechanismDefs (normal 1 / elite 2 / boss 4, supports none),
// quality materials -> six plain materials, enemy loot profile (base + bounded Smart Salvage bonus
// + enemy-specific Blueprint discovery). Run once: node scripts/p061/convert-enemies.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const file = path.join(root, 'data/enemies/storage_halls.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));
if (data.enemies.some((e) => e.mechanisms)) { console.log('already converted'); process.exit(0); }

const plain = (items, mult = 1) => items.map((i) => ({ material: i.material || i.type, qty: Math.max(1, Math.round(i.qty * (i.quality === 'intact' ? 2 * mult : i.quality === 'pristine' ? 3 : mult))) }));

// mechanism = the most characteristic legacy part. disrupted = old "broken" modifiers (temporary),
// disabled = old "removed" modifiers (permanent). Families steer family-specific cards.
const MECH = {
  patched_rabbit: [{ from: 'rabbit_patch', id: 'rabbit_stuffing', family: 'stitch', links: ['fluff_up'],
    disrupted: [{ type: 'blockDelta', move: 'fluff_up', value: -4 }, { type: 'statusDelta', move: 'fluff_up', status: 'taut', value: -1 }],
    disabled: [{ type: 'disableMove', move: 'fluff_up' }, { type: 'hitsDelta', move: 'hop_flurry', value: -1 }] }],
  wooden_sentry: [{ from: 'sentry_shield', id: 'sentry_shield', family: 'guard', links: ['brace'],
    disrupted: [{ type: 'blockDelta', move: 'brace', value: -6 }],
    disabled: [{ type: 'disableMove', move: 'brace' }, { type: 'removeStatus', status: 'splinters' }] }],
  tin_mouse: [{ from: 'mouse_key', id: 'mouse_windup', family: 'spring', links: ['scurry', 'gnaw'],
    disrupted: [{ type: 'hitsDelta', move: 'scurry', value: -1 }, { type: 'damageDelta', move: 'gnaw', value: -2 }],
    disabled: [{ type: 'hitsDelta', move: 'scurry', value: -1 }, { type: 'damageDelta', value: -1 }, { type: 'disableMove', move: 'squeak' }] }],
  button_doll: [{ from: 'doll_spool', id: 'doll_stitcher', family: 'stitch', links: ['stitch_shut', 'unpick_guard', 'mend_self'],
    disrupted: [{ type: 'statusDelta', move: 'stitch_shut', status: 'slack', value: -1 }, { type: 'damageDelta', move: 'unpick_guard', value: -3 }, { type: 'blockDelta', move: 'mend_self', value: -4 }],
    disabled: [{ type: 'disableMove', move: 'stitch_shut' }, { type: 'disableMove', move: 'mend_self' }] }],
  block_caterpillar: [{ from: 'cat_middle', id: 'cat_segments', family: 'guard', links: ['segment_roll', 'curl_up'],
    disrupted: [{ type: 'hitsDelta', move: 'segment_roll', value: -1 }, { type: 'blockDelta', move: 'curl_up', value: -4 }],
    disabled: [{ type: 'hitsDelta', move: 'segment_roll', value: -1 }, { type: 'disableMove', move: 'curl_up' }, { type: 'bodyDamageTakenMult', value: 1.25 }] }],
  windup_duck: [{ from: 'duck_key', id: 'duck_key', family: 'spring', links: ['wind_up', 'release'],
    disrupted: [{ type: 'damageDelta', move: 'release', value: -6 }, { type: 'clearFlag', flag: 'wound' }],
    disabled: [{ type: 'disableMove', move: 'wind_up' }, { type: 'disableMove', move: 'release' }, { type: 'clearFlag', flag: 'wound' }] }],
  plush_bear: [{ from: 'bear_heart', id: 'bear_heart', family: 'stitch', links: ['restuff', 'bear_hug'],
    disrupted: [{ type: 'disableMove', move: 'restuff' }],
    disabled: [{ type: 'disableMove', move: 'restuff' }, { type: 'damageDelta', move: 'bear_hug', value: -3 }, { type: 'blockDelta', move: 'soft_guard', value: -4 }] }],
  toybox_mimic: [{ from: 'mimic_tongue', id: 'mimic_spring', family: 'spring', links: ['spring_bite', 'creak_open'],
    disrupted: [{ type: 'damageDelta', move: 'spring_bite', value: -5 }, { type: 'clearFlag', flag: 'lid_open' }],
    disabled: [{ type: 'disableMove', move: 'spring_bite' }, { type: 'clearFlag', flag: 'lid_open' }, { type: 'blockDelta', move: 'snap_shut', value: -4 }] }],
  toy_captain: [
    { from: 'captain_drum', id: 'captain_command', family: 'command', links: ['command'], priority: 1,
      disrupted: [{ type: 'damageDelta', move: 'command', value: -5 }],
      disabled: [{ type: 'disableMove', move: 'command' }] },
    { from: 'captain_sword', id: 'captain_gear', family: 'weapon', links: ['saber_slash', 'parade_guard'], priority: 2,
      disrupted: [{ type: 'damageDelta', move: 'saber_slash', value: -4 }, { type: 'blockDelta', move: 'parade_guard', value: -3 }],
      disabled: [{ type: 'disableMove', move: 'saber_slash' }, { type: 'statusDelta', move: 'parade_guard', status: 'taut', value: -1 }] },
  ],
  grand_toy_keeper: [
    { from: 'keeper_claw', id: 'keeper_claw', family: 'weapon', links: ['sorting_claw'], priority: 2, repairable: true },
    { from: 'keeper_drawer', id: 'keeper_drawer', family: 'core', links: ['drawer_collect'], priority: 3, repairable: true },
    { from: 'keeper_bell', id: 'keeper_bell', family: 'command', links: ['bell_summon'], priority: 4, repairable: true },
    { from: 'keeper_core', id: 'keeper_core', family: 'core', links: ['perfect_order_prepare', 'perfect_order_execute'], priority: 1, repairable: true },
  ],
};

// Bounded Smart Salvage bonus (one entry per salvage point, cap = entries) + Blueprint discovery.
const LOOT = {
  patched_rabbit: { bonus: [[['cloth', 1]], [['stuffing', 1]]], blueprints: ['bp_tl_patchwork_cloak', 'bp_ck_gear_greaves', 'bp_cv_wood_wax', 'bp_cm_spring_coil'], when: 'salvage', known: [['stuffing', 1]] },
  wooden_sentry: { bonus: [[['wood', 1]], [['metal', 1]]], blueprints: ['bp_cm_tin_buckler', 'bp_ck_cog_shield', 'bp_cv_dovetail_jig', 'bp_tl_needle_bracer'], when: 'disabled', known: [['wood', 1]] },
  tin_mouse: { bonus: [[['mechanism', 1]], [['metal', 1]]], blueprints: ['bp_ck_oil_reservoir', 'bp_cm_oil_can', 'bp_tl_seam_ripper_tool', 'bp_cv_carve_mark_stamp'], when: 'salvage', known: [['metal', 1]] },
  button_doll: { bonus: [[['ornament', 1]], [['cloth', 1]]], blueprints: ['bp_tl_guardian_harness', 'bp_ck_pendulum_charm', 'bp_cv_marking_gauge', 'bp_cm_lantern'], when: 'disabled', known: [['ornament', 1]] },
  block_caterpillar: { bonus: [[['wood', 1]], [['wood', 1], ['stuffing', 1]]], blueprints: ['bp_cv_burnisher', 'bp_cm_mallet', 'bp_ck_balance_wheel', 'bp_tl_thimble'], when: 'salvage', known: [['wood', 1]] },
  windup_duck: { bonus: [[['mechanism', 1]], [['metal', 1]]], blueprints: ['bp_ck_temporal_spring', 'bp_cm_pocket_watch', 'bp_tl_measuring_tape', 'bp_cv_grain_reader'], when: 'disabled', known: [['mechanism', 1]] },
  plush_bear: { bonus: [[['stuffing', 2]], [['cloth', 1], ['ornament', 1]]], blueprints: ['bp_tl_pinking_shears', 'bp_ck_tick_counter', 'bp_cv_heartwood_charm', 'bp_cm_clamp'], when: 'disabled', known: [['stuffing', 1]] },
  toybox_mimic: { bonus: [[['ornament', 1]], [['mechanism', 1], ['wood', 1]]], blueprints: ['bp_cm_salvager_toolkit', 'bp_ck_program_card_case', 'bp_cv_gouge_set', 'bp_tl_precision_needle'], when: 'salvage', known: [['ornament', 1]] },
  toy_captain: { bonus: [[['metal', 1]], [['mechanism', 1]], [['ornament', 1], ['cloth', 1]]], blueprints: ['bp_ck_mainspring_core', 'bp_tl_doll_pattern', 'bp_cv_master_carving_kit', 'bp_cm_clock_gauntlet'], when: 'disabled', known: [['mechanism', 1]] },
  grand_toy_keeper: { bonus: [[['mechanism', 1]], [['ornament', 1]], [['metal', 1]], [['mechanism', 1], ['wood', 1]]], blueprints: ['bp_ck_regulator', 'bp_tl_master_kit', 'bp_cv_lathe_crank', 'bp_cm_heirloom_box'], when: 'victory', known: [['mechanism', 2]] },
};
const pairs = (xs) => xs.map(([material, qty]) => ({ material, qty }));

for (const e of data.enemies) {
  const parts = e.parts || [];
  delete e.parts;
  if (e.loot) {
    const loot = { body: e.loot.body ? { picks: e.loot.body.picks || 1, entries: e.loot.body.entries.map((x) => ({ weight: x.weight, items: plain(x.items) })) } : null };
    const L = LOOT[e.id];
    if (L) {
      loot.bonus = L.bonus.map(pairs);
      loot.blueprint = { ids: L.blueprints, when: L.when, known: pairs(L.known) };
    }
    e.loot = loot;
  }
  const spec = MECH[e.id];
  if (!spec) { e.mechanisms = []; continue; }
  e.mechanisms = spec.map((m, i) => {
    const p = parts.find((x) => x.id === m.from);
    if (!p) throw new Error(`${e.id}: no legacy part ${m.from}`);
    return {
      id: m.id, legacyPart: p.id, family: m.family, layer: p.layer, priority: m.priority ?? i + 1,
      links: m.links, locName: `mech.${m.id}.name`, locDesc: `mech.${m.id}.desc`,
      disrupted: m.disrupted || p.broken, disabled: m.disabled || p.removed,
      disruptTurns: 1,
      ...(e.role === 'boss' ? { protection: { disableFromPhase: 2, guardTurns: 1 } } : {}),
      ...(m.repairable ? { repairable: true } : {}),
    };
  });
  if (e.role === 'boss') e.mechanismRules = { maxDisabled: 2, note: 'Boss: disable only from phase 2, at most 2 disabled at once; a recovered mechanism is Guarded for 1 enemy turn.' };
  // legacy move ops that only existed for parts
  for (const mv of e.moves) {
    mv.effects = mv.effects.filter((f) => f.op !== 'securePart');
    for (const f of mv.effects) if (f.op === 'repairPart') { f.op = 'restoreMechanism'; delete f.amount; if (e.role === 'boss') f.allowDisabled = true; }
  }
}
// Keeper AI: reassemble when a mechanism is impaired (was: a damaged active part).
const keeper = data.enemies.find((e) => e.id === 'grand_toy_keeper');
for (const r of keeper.ai.phases['2']) if (r.when) r.when = r.when.map((w) => (w.selfDamagedActivePart !== undefined ? { selfMechanismImpaired: true } : w));
for (const e of data.enemies) for (const mv of e.moves) if (mv.when) mv.when = (Array.isArray(mv.when) ? mv.when : [mv.when]).map((w) => (w.alliesDamagedActivePart !== undefined ? { alliesMechanismImpaired: true } : w.selfDamagedActivePart !== undefined ? { selfMechanismImpaired: true } : w));
for (const k of ['elite', 'boss']) data.rewards[k].materials = plain(data.rewards[k].materials);
data.rewards.elite.materialsNote = 'Elite base reward (authored): plain materials (Phase 06.1: quality removed, Intact x2).';
data.rewards.boss.materialsNote = 'Boss reward: 4 Mechanism + 2 Wood + 2 Ornament (Phase 06.1: Intact x2, quality removed).';
data.rewards.boss.healPct = 30;
fs.writeFileSync(file, JSON.stringify(data, null, 1) + '\n');
console.log('converted', data.enemies.map((e) => `${e.id}:${e.mechanisms.length}`).join(' '));
