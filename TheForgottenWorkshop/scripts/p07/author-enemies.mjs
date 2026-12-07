// Phase 07 content authoring: Assembly Floor enemies, supports, elites, the Assembly Foreman and the
// 20 + 2 + 1 encounters -> data/enemies/assembly_floor.json. Re-runnable; numbers live HERE (single
// source) and are reported in the Phase 07 reports. Every enemy is ONE combat target; mechanisms are
// state on that target (no part HP, no separate targets).
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const M = (material, qty) => ({ material, qty });
const dmg = (amount, type = 'mechanical', hits) => ({ op: 'damage', amount, type, target: 'player', ...(hits ? { hits } : {}) });
const blk = (amount, target = 'self') => ({ op: 'block', amount, target });
const st = (status, stacks, target) => ({ op: 'applyStatus', status, stacks, target });
const mech = (id, family, priority, links, disrupted, disabled, extra = {}) => ({
  id, family, layer: extra.layer || id.split('_').pop(), priority, links, locName: `mech.${id}.name`, locDesc: `mech.${id}.desc`, disrupted, disabled, disruptTurns: 1, ...extra,
});
const loot = (entries, bonus, bp) => ({ body: { picks: 1, entries: entries.map(([weight, items]) => ({ weight, items })) }, bonus, blueprint: bp });

// ------------------------------------------------------------------ 10 normal enemies
const enemies = [
  {
    id: 'cogwheel_scout', role: 'normal', baseHP: 40, baseBlock: 0, size: [0.95, 1.05], silhouette: 'small_wheel',
    roleTag: 'fast_attacker',
    moves: [
      { id: 'gear_rush', effects: [dmg(3, 'mechanical', 3)] },
      { id: 'quick_nip', effects: [dmg(8)] },
      { id: 'spin_up', effects: [blk(5), st('taut', 1, 'self')] },
    ],
    ai: { type: 'weighted', first: 'gear_rush', weights: { gear_rush: 3, quick_nip: 3, spin_up: 2 }, maxRepeat: { gear_rush: 2, quick_nip: 2, spin_up: 1 }, fallback: 'quick_nip' },
    loot: loot([[3, [M('metal', 1), M('mechanism', 1)]], [2, [M('metal', 2)]]], [[M('mechanism', 1)], [M('metal', 1)]],
      { ids: ['bp_tl_measuring_tape', 'bp_ck_balance_wheel', 'bp_cv_burnisher', 'bp_cm_oil_can'], when: 'salvage', known: [M('metal', 1)] }),
    mechanisms: [mech('cogwheel_drive', 'spring', 1, ['gear_rush'],
      [{ type: 'hitsDelta', move: 'gear_rush', value: -1 }],
      [{ type: 'hitsDelta', move: 'gear_rush', value: -1 }, { type: 'damageDelta', move: 'quick_nip', value: -2 }, { type: 'disableMove', move: 'spin_up' }], { layer: 'drive' })],
  },
  {
    id: 'rivet_soldier', role: 'normal', baseHP: 52, baseBlock: 0, size: [1.15, 1.6], silhouette: 'riveted_soldier',
    roleTag: 'defensive_bruiser',
    moves: [
      { id: 'rivet_brace', effects: [blk(12)] },
      { id: 'rivet_bash', effects: [dmg(10, 'impact')] },
      { id: 'plate_charge', effects: [dmg(7, 'impact'), blk(6)] },
      { id: 'shoulder_check', effects: [dmg(6, 'impact')] },
    ],
    ai: { type: 'cycle', order: ['rivet_brace', 'rivet_bash', 'plate_charge'], start: 'random', fallback: 'shoulder_check' },
    loot: loot([[3, [M('metal', 1), M('wood', 1)]], [2, [M('metal', 2)]]], [[M('metal', 1)], [M('wood', 1)]],
      { ids: ['bp_tl_needle_bracer', 'bp_ck_cog_shield', 'bp_cv_dovetail_jig', 'bp_cm_tin_buckler'], when: 'disabled', known: [M('metal', 1)] }),
    mechanisms: [mech('rivet_plating', 'guard', 1, ['rivet_brace', 'plate_charge'],
      [{ type: 'blockDelta', move: 'rivet_brace', value: -7 }, { type: 'blockDelta', move: 'plate_charge', value: -3 }],
      [{ type: 'disableMove', move: 'rivet_brace' }, { type: 'blockDelta', move: 'plate_charge', value: -6 }], { layer: 'plating' })],
  },
  {
    id: 'spring_hopper', role: 'normal', baseHP: 44, baseBlock: 0, size: [1.05, 1.45], silhouette: 'spring_toy',
    roleTag: 'prepared_burst',
    moves: [
      { id: 'coil_down', telegraph: 'pounce', effects: [{ op: 'setFlag', flag: 'coiled' }, blk(4)], when: [{ notFlag: 'coiled' }] },
      { id: 'spring_pounce', when: [{ flag: 'coiled' }], effects: [dmg(16, 'impact'), { op: 'clearFlag', flag: 'coiled' }] },
      { id: 'double_hop', effects: [dmg(4, 'impact', 2)] },
      { id: 'skip_kick', effects: [dmg(7, 'impact'), { op: 'clearFlag', flag: 'coiled' }] },
    ],
    ai: { type: 'priority', rules: [{ move: 'spring_pounce', when: [{ flag: 'coiled' }] }, { move: 'coil_down', when: [{ turnModulo: { every: 3, offset: 1 } }] }, { move: 'double_hop' }], fallback: 'skip_kick' },
    loot: loot([[3, [M('mechanism', 1), M('wood', 1)]], [2, [M('wood', 2)]]], [[M('mechanism', 1)], [M('wood', 1)]],
      { ids: ['bp_tl_thimble', 'bp_ck_temporal_spring', 'bp_cv_grain_reader', 'bp_cm_spring_coil'], when: 'salvage', known: [M('mechanism', 1)] }),
    mechanisms: [mech('compression_spring', 'spring', 1, ['coil_down', 'spring_pounce'],
      [{ type: 'damageDelta', move: 'spring_pounce', value: -8 }],
      [{ type: 'disableMove', move: 'coil_down' }, { type: 'disableMove', move: 'spring_pounce' }, { type: 'clearFlag', flag: 'coiled' }], { layer: 'spring' })],
  },
  {
    id: 'stitching_automaton', role: 'normal', baseHP: 46, baseBlock: 0, size: [1.1, 1.5], silhouette: 'sewing_bot',
    roleTag: 'sustain',
    moves: [
      { id: 'needle_stitch', effects: [dmg(4, 'cut', 2)] },
      { id: 'mend_ally', cooldown: 3, when: [{ allyHpPctLte: 75 }], effects: [{ op: 'heal', amount: 8, target: 'weakest_ally' }] },
      { id: 'self_restitch', cooldown: 3, when: [{ hpPctLte: 60 }], effects: [{ op: 'heal', amount: 6, target: 'self' }, blk(4)] },
      { id: 'seam_guard', effects: [blk(8), st('slack', 1, 'player')] },
      { id: 'loose_thread', effects: [dmg(6, 'cut')] },
    ],
    ai: { type: 'priority', rules: [{ move: 'mend_ally' }, { move: 'self_restitch' }, { move: 'seam_guard', when: [{ turnModulo: { every: 3, offset: 2 } }] }, { move: 'needle_stitch' }], fallback: 'loose_thread' },
    loot: loot([[3, [M('cloth', 1), M('stuffing', 1)]], [2, [M('cloth', 2)]], [1, [M('stuffing', 1), M('mechanism', 1)]]], [[M('cloth', 1)], [M('stuffing', 1)]],
      { ids: ['bp_tl_guardian_harness', 'bp_ck_pendulum_charm', 'bp_cv_heartwood_charm', 'bp_cm_lantern'], when: 'salvage', known: [M('cloth', 1)] }),
    mechanisms: [mech('sewing_assembly', 'stitch', 1, ['mend_ally', 'self_restitch', 'seam_guard'],
      [{ type: 'healDelta', move: 'mend_ally', value: -5 }, { type: 'healDelta', move: 'self_restitch', value: -4 }, { type: 'statusDelta', move: 'seam_guard', status: 'slack', value: -1 }],
      [{ type: 'disableMove', move: 'mend_ally' }, { type: 'disableMove', move: 'self_restitch' }], { layer: 'sewing' })],
  },
  {
    id: 'conveyor_crawler', role: 'normal', baseHP: 50, baseBlock: 0, size: [1.5, 1.0], silhouette: 'belt_crawler',
    roleTag: 'multi_hit',
    moves: [
      { id: 'belt_grind', effects: [dmg(2, 'mechanical', 4)] },
      { id: 'roll_over', effects: [dmg(9, 'impact')] },
      { id: 'feed_line', effects: [blk(5), st('taut', 1, 'self')] },
      { id: 'crawl_bite', effects: [dmg(6, 'mechanical')] },
    ],
    ai: { type: 'weighted', first: 'belt_grind', weights: { belt_grind: 3, roll_over: 2, feed_line: 2 }, maxRepeat: { belt_grind: 2, roll_over: 1, feed_line: 1 }, fallback: 'crawl_bite' },
    loot: loot([[3, [M('wood', 1), M('metal', 1)]], [2, [M('cloth', 1), M('wood', 1)]]], [[M('metal', 1)], [M('cloth', 1)]],
      { ids: ['bp_tl_pinking_shears', 'bp_ck_tick_counter', 'bp_cv_gouge_set', 'bp_cm_salvager_toolkit'], when: 'salvage', known: [M('wood', 1)] }),
    mechanisms: [mech('belt_transmission', 'spring', 1, ['belt_grind', 'feed_line'],
      [{ type: 'hitsDelta', move: 'belt_grind', value: -1 }],
      [{ type: 'hitsDelta', move: 'belt_grind', value: -2 }, { type: 'statusDelta', move: 'feed_line', status: 'taut', value: -1 }], { layer: 'belt' })],
  },
  {
    id: 'pressure_doll', role: 'normal', baseHP: 48, baseBlock: 0, size: [1.0, 1.45], silhouette: 'pressure_doll',
    roleTag: 'telegraphed_heavy',
    resources: { pressure: { start: 0, max: 2 } },
    moves: [
      { id: 'pump_pressure', effects: [{ op: 'gainResource', resource: 'pressure', amount: 1 }, blk(4)] },
      { id: 'vent_blast', telegraph: 'vent', when: [{ resourceAtMax: 'pressure' }], effects: [dmg(18, 'impact'), { op: 'spendResource', resource: 'pressure', amount: 'all' }] },
      { id: 'porcelain_slap', effects: [dmg(7, 'impact')] },
      { id: 'hiss', effects: [dmg(5, 'impact')] },
    ],
    ai: { type: 'priority', rules: [{ move: 'vent_blast', when: [{ resourceAtMax: 'pressure' }] }, { move: 'pump_pressure', when: [{ turnModulo: { every: 2, offset: 0 } }] }, { move: 'porcelain_slap' }], fallback: 'hiss' },
    loot: loot([[3, [M('stuffing', 1), M('ornament', 1)]], [2, [M('cloth', 1), M('stuffing', 1)]]], [[M('ornament', 1)], [M('stuffing', 1)]],
      { ids: ['bp_tl_patchwork_cloak', 'bp_ck_program_card_case', 'bp_cv_marking_gauge', 'bp_cm_pocket_watch'], when: 'disabled', known: [M('ornament', 1)] }),
    mechanisms: [mech('pressure_valve', 'core', 1, ['pump_pressure', 'vent_blast'],
      [{ type: 'resourceGainSet', move: 'pump_pressure', resource: 'pressure', value: 0 }, { type: 'damageDelta', move: 'vent_blast', value: -7 }],
      [{ type: 'disableMove', move: 'vent_blast' }, { type: 'disableMove', move: 'pump_pressure' }], { layer: 'valve' })],
  },
  {
    id: 'gear_technician', role: 'normal', baseHP: 42, baseBlock: 0, size: [0.95, 1.35], silhouette: 'tiny_mechanic',
    roleTag: 'support_normal',
    moves: [
      { id: 'patch_ally', cooldown: 2, when: [{ allyHpPctLte: 80 }], effects: [{ op: 'heal', amount: 6, target: 'weakest_ally' }] },
      { id: 'brace_ally', when: [{ otherEnemiesAlive: true }], effects: [blk(8, 'weakest_ally'), blk(3)] },
      { id: 'wrench_tap', effects: [dmg(7, 'mechanical')] },
      { id: 'spanner_swing', effects: [dmg(5, 'mechanical'), blk(3)] },
    ],
    ai: { type: 'priority', rules: [{ move: 'patch_ally' }, { move: 'brace_ally', when: [{ turnModulo: { every: 2, offset: 1 } }] }, { move: 'wrench_tap' }], fallback: 'spanner_swing' },
    loot: loot([[3, [M('mechanism', 1), M('metal', 1)]], [2, [M('mechanism', 1), M('ornament', 1)]]], [[M('mechanism', 1)], [M('ornament', 1)]],
      { ids: ['bp_tl_seam_ripper_tool', 'bp_ck_oil_reservoir', 'bp_cv_wood_wax', 'bp_cm_clamp'], when: 'salvage', known: [M('mechanism', 1)] }),
    mechanisms: [mech('repair_toolkit', 'command', 1, ['patch_ally', 'brace_ally'],
      [{ type: 'healDelta', move: 'patch_ally', value: -4 }, { type: 'blockDelta', move: 'brace_ally', value: -5 }],
      [{ type: 'disableMove', move: 'patch_ally' }, { type: 'disableMove', move: 'brace_ally' }], { layer: 'toolkit' })],
  },
  {
    id: 'assembly_claw', role: 'normal', baseHP: 56, baseBlock: 0, size: [1.2, 1.7], silhouette: 'claw_arm',
    roleTag: 'controller',
    moves: [
      { id: 'clamp_grip', effects: [dmg(6, 'mechanical'), st('slack', 1, 'player')] },
      { id: 'raise_claw', telegraph: 'crush', when: [{ notFlag: 'raised' }], effects: [{ op: 'setFlag', flag: 'raised' }, blk(6)] },
      { id: 'crushing_grip', when: [{ flag: 'raised' }], effects: [dmg(16, 'impact'), st('frayed', 1, 'player'), { op: 'clearFlag', flag: 'raised' }] },
      { id: 'claw_swipe', effects: [dmg(8, 'cut')] },
      { id: 'claw_tap', effects: [dmg(6, 'cut'), { op: 'clearFlag', flag: 'raised' }] },
    ],
    ai: { type: 'priority', rules: [{ move: 'crushing_grip', when: [{ flag: 'raised' }] }, { move: 'raise_claw', when: [{ turnModulo: { every: 3, offset: 1 } }] }, { move: 'clamp_grip', when: [{ turnModulo: { every: 3, offset: 0 } }] }, { move: 'claw_swipe' }], fallback: 'claw_tap' },
    loot: loot([[3, [M('metal', 2), M('mechanism', 1)]], [2, [M('metal', 1), M('mechanism', 1), M('wood', 1)]]], [[M('metal', 1)], [M('mechanism', 1)]],
      { ids: ['bp_tl_precision_needle', 'bp_ck_mainspring_core', 'bp_cv_master_carving_kit', 'bp_cm_clock_gauntlet'], when: 'disabled', known: [M('metal', 1), M('mechanism', 1)] }),
    mechanisms: [mech('hydraulic_joint', 'weapon', 1, ['raise_claw', 'crushing_grip', 'clamp_grip'],
      [{ type: 'damageDelta', move: 'crushing_grip', value: -7 }, { type: 'statusDelta', move: 'clamp_grip', status: 'slack', value: -1 }],
      [{ type: 'disableMove', move: 'raise_claw' }, { type: 'disableMove', move: 'crushing_grip' }, { type: 'clearFlag', flag: 'raised' }], { layer: 'joint' })],
  },
  {
    id: 'clockwork_twins', role: 'normal', baseHP: 54, baseBlock: 0, size: [1.4, 1.3], silhouette: 'twin_toys',
    roleTag: 'alternating',
    moves: [
      { id: 'twin_strike', effects: [dmg(5, 'mechanical', 2)] },
      { id: 'twin_guard', effects: [blk(10)] },
      { id: 'synchronized_lunge', effects: [dmg(12, 'mechanical'), blk(6)] },
      { id: 'lone_jab', effects: [dmg(6, 'mechanical')] },
    ],
    ai: { type: 'priority', rules: [{ move: 'synchronized_lunge', when: [{ turnModulo: { every: 4, offset: 3 } }] }, { move: 'twin_strike', when: [{ turnModulo: { every: 2, offset: 0 } }] }, { move: 'twin_guard' }], fallback: 'lone_jab' },
    loot: loot([[3, [M('ornament', 1), M('mechanism', 1)]], [2, [M('wood', 1), M('ornament', 1)]]], [[M('ornament', 1)], [M('mechanism', 1)]],
      { ids: ['bp_tl_doll_pattern', 'bp_ck_temporal_spring', 'bp_cv_carve_mark_stamp', 'bp_cm_pocket_watch'], when: 'salvage', known: [M('ornament', 1)] }),
    mechanisms: [mech('synchronization_gear', 'core', 1, ['synchronized_lunge', 'twin_guard'],
      [{ type: 'damageDelta', move: 'synchronized_lunge', value: -5 }, { type: 'blockDelta', move: 'twin_guard', value: -4 }],
      [{ type: 'disableMove', move: 'synchronized_lunge' }, { type: 'hitsDelta', move: 'twin_strike', value: -1 }], { layer: 'syncgear' })],
  },
  {
    id: 'heavy_press_guardian', role: 'normal', baseHP: 70, baseBlock: 0, size: [1.5, 1.8], silhouette: 'press_block',
    roleTag: 'late_bruiser',
    moves: [
      { id: 'press_ready', telegraph: 'press', when: [{ notFlag: 'primed' }], effects: [{ op: 'setFlag', flag: 'primed' }, blk(10)] },
      { id: 'press_down', when: [{ flag: 'primed' }], effects: [dmg(20, 'impact'), { op: 'clearFlag', flag: 'primed' }] },
      { id: 'iron_stamp', effects: [dmg(10, 'impact')] },
      { id: 'grind_plate', effects: [dmg(4, 'mechanical'), blk(6)] },
      { id: 'light_stamp', effects: [dmg(7, 'impact'), { op: 'clearFlag', flag: 'primed' }] },
    ],
    ai: { type: 'priority', rules: [{ move: 'press_down', when: [{ flag: 'primed' }] }, { move: 'press_ready', when: [{ turnModulo: { every: 3, offset: 1 } }] }, { move: 'iron_stamp', when: [{ turnModulo: { every: 3, offset: 2 } }] }, { move: 'grind_plate' }], fallback: 'light_stamp' },
    loot: loot([[3, [M('metal', 2), M('wood', 1)]], [2, [M('metal', 1), M('wood', 2)]]], [[M('metal', 1), M('mechanism', 1)], [M('wood', 1)]],
      { ids: ['bp_tl_master_kit', 'bp_ck_regulator', 'bp_cv_lathe_crank', 'bp_cm_heirloom_box'], when: 'disabled', known: [M('metal', 2)] }),
    mechanisms: [mech('press_motor', 'core', 1, ['press_ready', 'press_down'],
      [{ type: 'damageDelta', move: 'press_down', value: -8 }, { type: 'blockDelta', move: 'press_ready', value: -5 }],
      [{ type: 'disableMove', move: 'press_ready' }, { type: 'disableMove', move: 'press_down' }, { type: 'clearFlag', flag: 'primed' }], { layer: 'motor' })],
  },
];

// ------------------------------------------------------------------ 4 support actors (no mechanisms, no loot)
const supports = [
  { id: 'rivet_drone', role: 'support', baseHP: 14, baseBlock: 0, size: [0.75, 0.9], silhouette: 'drone', immediateMove: 'rivet_shot',
    moves: [{ id: 'rivet_shot', effects: [dmg(4, 'mechanical')] }, { id: 'drone_rattle', effects: [dmg(2, 'mechanical', 2)] }],
    ai: { type: 'priority', rules: [{ move: 'drone_rattle', when: [{ turnModulo: { every: 2, offset: 1 } }] }, { move: 'rivet_shot' }], fallback: 'rivet_shot' } },
  { id: 'repair_drone', role: 'support', baseHP: 12, baseBlock: 0, size: [0.75, 0.9], silhouette: 'drone', immediateMove: 'drone_zap',
    moves: [{ id: 'drone_patch', cooldown: 3, when: [{ allyHpPctLte: 85 }], effects: [{ op: 'heal', amount: 5, target: 'summoner' }] }, { id: 'drone_zap', effects: [dmg(3, 'mechanical')] }],
    ai: { type: 'priority', rules: [{ move: 'drone_patch' }, { move: 'drone_zap' }], fallback: 'drone_zap' } },
  { id: 'gear_guard', role: 'support', baseHP: 18, baseBlock: 0, size: [0.85, 1.0], silhouette: 'gear_shield', immediateMove: 'guard_ally',
    moves: [{ id: 'guard_ally', effects: [blk(6, 'summoner')] }, { id: 'gear_bump', effects: [dmg(3, 'impact')] }],
    ai: { type: 'priority', rules: [{ move: 'guard_ally', when: [{ turnModulo: { every: 2, offset: 0 } }] }, { move: 'gear_bump' }], fallback: 'gear_bump' } },
  { id: 'spring_runner', role: 'support', baseHP: 12, baseBlock: 0, size: [0.8, 0.95], silhouette: 'runner', immediateMove: 'runner_dash',
    moves: [{ id: 'runner_dash', effects: [dmg(3, 'impact', 2)] }, { id: 'runner_rally', effects: [st('taut', 1, 'summoner')] }],
    ai: { type: 'priority', rules: [{ move: 'runner_rally', when: [{ turnModulo: { every: 3, offset: 2 } }] }, { move: 'runner_dash' }], fallback: 'runner_dash' } },
].map((s) => ({ ...s, loot: null, mechanisms: [] }));

// ------------------------------------------------------------------ 2 elites
const elites = [
  {
    id: 'line_supervisor', role: 'elite', baseHP: 112, baseBlock: 6, size: [1.3, 1.95], silhouette: 'supervisor', supportCap: 2,
    moves: [
      { id: 'call_the_line', cooldown: 5, effects: [{ op: 'summonSupport', sequence: ['rivet_drone', 'gear_guard'] }] },
      { id: 'line_command', cooldown: 3, when: [{ alliesAlive: 1 }], effects: [dmg(7, 'mechanical'), { op: 'commandAllies' }] },
      { id: 'heavy_baton', effects: [dmg(12, 'impact')] },
      { id: 'supervisor_stance', effects: [blk(12), st('taut', 1, 'self')] },
      { id: 'baton_tap', fallbackOnly: true, effects: [dmg(8, 'impact')] },
    ],
    ai: { type: 'priority', rules: [{ move: 'call_the_line', when: [{ canSummon: ['rivet_drone', 'gear_guard'] }] }, { move: 'line_command' }, { move: 'supervisor_stance', when: [{ turnModulo: { every: 3, offset: 2 } }] }, { move: 'heavy_baton' }], fallback: 'baton_tap' },
    loot: { body: { picks: 1, entries: [{ weight: 1, items: [M('metal', 2), M('mechanism', 1), M('cloth', 1)] }] }, bonus: [[M('mechanism', 1)], [M('metal', 1)], [M('cloth', 1), M('ornament', 1)]],
      blueprint: { ids: ['bp_ck_program_card_case', 'bp_tl_doll_pattern', 'bp_cv_master_carving_kit', 'bp_cm_clock_gauntlet'], when: 'disabled', known: [M('mechanism', 2)] } },
    mechanisms: [
      mech('command_gear', 'command', 1, ['line_command', 'call_the_line'],
        [{ type: 'damageDelta', move: 'line_command', value: -5 }, { type: 'cooldownSet', move: 'call_the_line', value: 6 }],
        [{ type: 'disableMove', move: 'line_command' }, { type: 'disableMove', move: 'call_the_line' }], { layer: 'commandgear' }),
      mech('reinforced_frame', 'guard', 2, ['heavy_baton', 'supervisor_stance'],
        [{ type: 'damageDelta', move: 'heavy_baton', value: -5 }, { type: 'blockDelta', move: 'supervisor_stance', value: -6 }],
        [{ type: 'disableMove', move: 'supervisor_stance' }, { type: 'damageDelta', move: 'heavy_baton', value: -4 }], { layer: 'frame' }),
    ],
  },
  {
    id: 'press_warden', role: 'elite', baseHP: 134, baseBlock: 8, size: [1.6, 1.9], silhouette: 'warden_press',
    resources: { pressure: { start: 0, max: 2 } },
    moves: [
      { id: 'hydraulic_pump', effects: [{ op: 'gainResource', resource: 'pressure', amount: 1 }, blk(6)] },
      { id: 'warden_slam', telegraph: 'slam', when: [{ resourceAtMax: 'pressure' }], effects: [dmg(26, 'impact'), { op: 'spendResource', resource: 'pressure', amount: 'all' }] },
      { id: 'jaw_lock', effects: [blk(14), st('taut', 1, 'self')] },
      { id: 'jaw_bite', effects: [dmg(10, 'cut'), st('frayed', 1, 'player')] },
      { id: 'warden_shove', fallbackOnly: true, effects: [dmg(9, 'impact')] },
    ],
    ai: { type: 'priority', rules: [{ move: 'warden_slam', when: [{ resourceAtMax: 'pressure' }] }, { move: 'hydraulic_pump', when: [{ turnModulo: { every: 2, offset: 0 } }] }, { move: 'jaw_lock', when: [{ turnModulo: { every: 4, offset: 3 } }] }, { move: 'jaw_bite' }], fallback: 'warden_shove' },
    loot: { body: { picks: 1, entries: [{ weight: 1, items: [M('metal', 2), M('wood', 1), M('stuffing', 1)] }] }, bonus: [[M('metal', 1)], [M('mechanism', 1)], [M('wood', 1), M('ornament', 1)]],
      blueprint: { ids: ['bp_ck_mainspring_core', 'bp_tl_master_kit', 'bp_cv_lathe_crank', 'bp_cm_heirloom_box'], when: 'disabled', known: [M('metal', 2)] } },
    mechanisms: [
      mech('hydraulic_pump_unit', 'spring', 1, ['hydraulic_pump', 'warden_slam'],
        [{ type: 'resourceGainSet', move: 'hydraulic_pump', resource: 'pressure', value: 0 }, { type: 'damageDelta', move: 'warden_slam', value: -9 }],
        [{ type: 'disableMove', move: 'warden_slam' }, { type: 'disableMove', move: 'hydraulic_pump' }], { layer: 'pump' }),
      mech('locking_jaw', 'guard', 2, ['jaw_lock', 'jaw_bite'],
        [{ type: 'blockDelta', move: 'jaw_lock', value: -7 }, { type: 'damageDelta', move: 'jaw_bite', value: -3 }],
        [{ type: 'disableMove', move: 'jaw_lock' }, { type: 'damageDelta', move: 'jaw_bite', value: -4 }, { type: 'statusDelta', move: 'jaw_bite', status: 'frayed', value: -1 }], { layer: 'jaw' }),
    ],
  },
];

// ------------------------------------------------------------------ the Assembly Foreman (3 phases, 4 mechanisms, Production Queue)
const SUPPORT_SEQ = ['spring_runner', 'repair_drone', 'gear_guard', 'rivet_drone'];
const prot = { protection: { disableFromPhase: 2, guardTurns: 1 }, repairable: true };
const foreman = {
  id: 'assembly_foreman', role: 'boss', baseHP: 300, baseBlock: 12, size: [1.85, 2.0], silhouette: 'foreman_machine', supportCap: 2,
  resources: { pressure: { start: 0, max: 3 } },
  queue: { cap: 2, note: 'Production Queue: at most two pending jobs, each with a visible countdown; resolved once at the end of the Foreman action whose countdown reaches 0.' },
  moves: [
    { id: 'assembly_strike', effects: [dmg(11, 'mechanical')] },
    { id: 'mechanical_slam', effects: [dmg(6, 'impact', 2)] },
    { id: 'schedule_support', cooldown: 4, effects: [{ op: 'enqueue', move: 'support_assembly', countdown: 2 }, blk(5)] },
    { id: 'support_assembly', queued: true, effects: [{ op: 'summonSupport', sequence: SUPPORT_SEQ }] },
    { id: 'schedule_press', cooldown: 4, effects: [{ op: 'enqueue', move: 'heavy_press', countdown: 2 }, blk(6)] },
    { id: 'heavy_press', queued: true, effects: [dmg(22, 'impact')] },
    { id: 'pressure_build', effects: [{ op: 'gainResource', resource: 'pressure', amount: 1 }, blk(8)] },
    { id: 'steam_burst', when: [{ resourceAtMax: 'pressure' }], effects: [dmg(9, 'mechanical'), st('frayed', 1, 'player'), { op: 'spendResource', resource: 'pressure', amount: 'all' }] },
    { id: 'order_coordination', cooldown: 4, effects: [{ op: 'enqueue', move: 'coordinated_strike', countdown: 1 }, dmg(5, 'mechanical')] },
    { id: 'coordinated_strike', queued: true, effects: [dmg(10, 'mechanical'), { op: 'commandAllies' }] },
    { id: 'mechanical_recovery', cooldown: 4, effects: [{ op: 'restoreMechanism', allowDisabled: true }, blk(10)] },
    { id: 'overdrive_slam', effects: [dmg(8, 'impact', 2)] },
    { id: 'emergency_vent', effects: [dmg(13, 'mechanical'), { op: 'gainResource', resource: 'pressure', amount: 1 }] },
    { id: 'foreman_shove', fallbackOnly: true, effects: [dmg(9, 'impact')] },
    { id: 'foreman_sweep', fallbackOnly: true, effects: [dmg(4, 'impact', 3)] },
    { id: 'emergency_flail', fallbackOnly: true, effects: [dmg(12, 'impact')] },
  ],
  ai: {
    type: 'priority',
    phases: {
      1: [
        { move: 'schedule_support', when: [{ queueLacks: 'support_assembly' }, { canSummon: SUPPORT_SEQ }] },
        { move: 'pressure_build', when: [{ turnModulo: { every: 3, offset: 2 } }] },
        { move: 'assembly_strike', when: [{ turnModulo: { every: 2, offset: 0 } }] },
        { move: 'mechanical_slam' },
      ],
      2: [
        { move: 'steam_burst', when: [{ resourceAtMax: 'pressure' }] },
        { move: 'schedule_press', when: [{ queueLacks: 'heavy_press' }] },
        { move: 'mechanical_recovery', when: [{ selfMechanismImpaired: true }] },
        { move: 'order_coordination', when: [{ alliesAlive: 1 }, { queueLacks: 'coordinated_strike' }] },
        { move: 'schedule_support', when: [{ queueLacks: 'support_assembly' }, { canSummon: SUPPORT_SEQ }] },
        { move: 'pressure_build', when: [{ turnModulo: { every: 2, offset: 1 } }] },
        { move: 'assembly_strike' },
      ],
      3: [
        { move: 'steam_burst', when: [{ resourceAtMax: 'pressure' }] },
        { move: 'schedule_press', when: [{ queueLacks: 'heavy_press' }] },
        { move: 'order_coordination', when: [{ alliesAlive: 1 }, { queueLacks: 'coordinated_strike' }] },
        { move: 'overdrive_slam', when: [{ turnModulo: { every: 2, offset: 0 } }] },
        { move: 'emergency_vent' },
      ],
    },
    phaseFallback: { 1: 'foreman_shove', 2: 'foreman_sweep', 3: 'emergency_flail' },
    fallback: 'foreman_shove',
  },
  phases: [
    { id: 2, when: { hpPctLte: 70 }, onEnter: [], locName: 'boss.foreman.phase2' },
    { id: 3, when: { hpPctLte: 35 }, onEnter: [{ op: 'gainResource', resource: 'pressure', amount: 1 }], locName: 'boss.foreman.phase3' },
  ],
  overlayByPhase: { 2: ['phase2'], 3: ['phase2', 'phase3'] },
  loot: { body: null, bonus: [[M('mechanism', 1)], [M('metal', 1)], [M('ornament', 1)], [M('cloth', 1), M('wood', 1)]],
    blueprint: { ids: ['bp_ck_mainspring_core', 'bp_tl_doll_pattern', 'bp_cv_master_carving_kit', 'bp_ck_regulator', 'bp_tl_master_kit', 'bp_cv_lathe_crank', 'bp_cm_clock_gauntlet', 'bp_cm_heirloom_box'], when: 'victory', known: [M('mechanism', 2), M('ornament', 1)] } },
  sfx: 'assembly_foreman',
  mechanisms: [
    mech('assembly_arm', 'weapon', 2, ['assembly_strike', 'mechanical_slam', 'overdrive_slam'],
      [{ type: 'damageDelta', move: 'assembly_strike', value: -4 }, { type: 'hitsDelta', move: 'mechanical_slam', value: -1 }, { type: 'damageDelta', move: 'overdrive_slam', value: -3 }],
      [{ type: 'disableMove', move: 'assembly_strike' }, { type: 'disableMove', move: 'overdrive_slam' }], { layer: 'arm', ...prot }),
    mech('production_conveyor', 'spring', 3, ['schedule_support', 'support_assembly'],
      [{ type: 'queueHold', move: 'support_assembly' }, { type: 'cooldownSet', move: 'schedule_support', value: 6 }],
      [{ type: 'disableMove', move: 'schedule_support' }, { type: 'disableMove', move: 'support_assembly' }], { layer: 'conveyor', ...prot }),
    mech('pressure_chamber', 'core', 1, ['pressure_build', 'steam_burst', 'schedule_press', 'heavy_press'],
      [{ type: 'queueHold', move: 'heavy_press' }, { type: 'damageDelta', move: 'heavy_press', value: -8 }, { type: 'damageDelta', move: 'steam_burst', value: -4 }, { type: 'resourceGainSet', move: 'pressure_build', resource: 'pressure', value: 0 }],
      [{ type: 'disableMove', move: 'steam_burst' }, { type: 'disableMove', move: 'schedule_press' }, { type: 'disableMove', move: 'heavy_press' }, { type: 'disableMove', move: 'pressure_build' }], { layer: 'chamber', ...prot }),
    mech('command_console', 'command', 4, ['order_coordination', 'coordinated_strike', 'mechanical_recovery'],
      [{ type: 'damageDelta', move: 'coordinated_strike', value: -5 }, { type: 'queueHold', move: 'coordinated_strike' }],
      [{ type: 'disableMove', move: 'order_coordination' }, { type: 'disableMove', move: 'coordinated_strike' }, { type: 'disableMove', move: 'mechanical_recovery' }], { layer: 'console', ...prot }),
  ],
  mechanismRules: { maxDisabled: 2, note: 'Boss: mechanisms can only be DISABLED from phase 2; at most 2 disabled at once; a recovered mechanism is Guarded for 1 Foreman action. Fallback attacks always exist.' },
};

const all = [...enemies, ...supports, ...elites, foreman].map((e) => ({
  ...e,
  art: `enemy_${e.id}`,
  locName: `enemy.${e.id}.name`,
  sfx: e.sfx || (e.role === 'support' ? 'af_drone' : e.role === 'boss' ? e.sfx : 'af_mech_enemy'),
}));

const enc = (id, tier, list, theme, difficulty, staging = 'line') => ({ id, tier, enemies: list, weight: 1, difficulty, staging, context: 'normal', theme });
const encounters = [
  enc('af_e01', 'early', ['cogwheel_scout'], 'lone fast gear scout', 1),
  enc('af_e02', 'early', ['rivet_soldier'], 'riveted defender', 1),
  enc('af_e03', 'early', ['spring_hopper'], 'telegraphed pounce', 1),
  enc('af_e04', 'early', ['gear_technician', 'cogwheel_scout'], 'mechanic keeps the scout running', 2),
  enc('af_e05', 'early', ['conveyor_crawler'], 'multi-hit grinder', 1),
  enc('af_e06', 'early', ['pressure_doll'], 'pressure build-up', 1),
  enc('af_m01', 'mid', ['rivet_soldier', 'cogwheel_scout'], 'attacker + defender', 2),
  enc('af_m02', 'mid', ['stitching_automaton', 'spring_hopper'], 'attacker + repair', 2),
  enc('af_m03', 'mid', ['conveyor_crawler', 'gear_technician'], 'multi-hit + support', 2),
  enc('af_m04', 'mid', ['spring_hopper', 'pressure_doll'], 'two prepared bursts', 2),
  enc('af_m05', 'mid', ['assembly_claw'], 'hydraulic controller', 2),
  enc('af_m06', 'mid', ['clockwork_twins'], 'alternating twins', 2),
  enc('af_m07', 'mid', ['spring_hopper', 'gear_technician'], 'pouncer with a mechanic (P07 probe: the 3-actor version was a late-tier spike)', 3),
  enc('af_m08', 'mid', ['rivet_soldier', 'stitching_automaton'], 'defender kept stitched', 2),
  enc('af_l01', 'late', ['heavy_press_guardian'], 'lone press guardian', 3),
  enc('af_l02', 'late', ['assembly_claw', 'gear_technician'], 'claw on a maintenance line', 3),
  enc('af_l03', 'late', ['clockwork_twins', 'rivet_soldier'], 'coordinated wall', 3),
  enc('af_l04', 'late', ['heavy_press_guardian', 'cogwheel_scout'], 'press with a fast escort', 3),
  enc('af_l05', 'late', ['pressure_doll', 'stitching_automaton'], 'pressure line with repairs (P07 probe: 3 actors -> 2)', 3),
  enc('af_l06', 'late', ['assembly_claw', 'spring_hopper'], 'two telegraphed heavies', 3),
  { id: 'af_elite_supervisor', tier: 'elite', enemies: ['line_supervisor'], weight: 1, difficulty: 4, staging: 'line', context: 'elite', theme: 'Line Supervisor: command + reinforcements' },
  { id: 'af_elite_warden', tier: 'elite', enemies: ['press_warden'], weight: 1, difficulty: 4, staging: 'line', context: 'elite', theme: 'Press Warden: telegraphed hydraulic slam' },
  { id: 'af_boss_foreman', tier: 'boss', enemies: ['assembly_foreman'], weight: 1, difficulty: 5, staging: 'boss', context: 'boss', theme: 'The Assembly Foreman: Production Queue, three phases' },
];

const out = {
  biome: 'assembly_floor',
  note: 'Phase 07 production content (authored by scripts/p07/author-enemies.mjs). Single target per enemy; mechanisms are state, never separate targets.',
  enemies: all,
  encounters,
  supports: supports.map((s) => s.id),
  rewards: {
    elite: { cards: 3, rarityWeights: { common: 1, uncommon: 2, rare: 1 }, materials: [M('metal', 2), M('mechanism', 1), M('cloth', 1)], materialsNote: 'Assembly Floor elite base reward (Phase 07).' },
    boss: { cards: 3, rarityWeights: { common: 1, uncommon: 2, rare: 2 }, materials: [M('mechanism', 3), M('metal', 2), M('ornament', 2), M('cloth', 2)], materialsNote: 'Foreman reward (Phase 07).', completionFlag: 'assembly_floor_complete', next: { biome: 'prototype_wing', auto_transition: false }, healPct: 30 },
  },
};
const file = path.join(root, 'data/enemies/assembly_floor.json');
fs.writeFileSync(file, JSON.stringify(out, null, 1) + '\n');
console.log(`wrote ${path.relative(root, file)}: ${all.length} enemy defs (${enemies.length} normal, ${supports.length} support, ${elites.length} elite, 1 boss), ${encounters.length} encounters, ${all.reduce((n, e) => n + (e.mechanisms || []).length, 0)} mechanisms`);
