// 70 normals (7 roles x 10 restaurants), 20 elites, 10 mini bosses, 10 main bosses.
export const ROLES = ['chaser', 'shooter', 'tank', 'charger', 'bomber', 'support', 'summoner'];
export const ROLE_BASE = {
  chaser: { hp: 34, speed: 69, dmg: 9, xp: 2, threat: 1, tip: 2, r: 9 },
  shooter: { hp: 28, speed: 46, dmg: 8, xp: 3, threat: 2, tip: 3, r: 9 },
  tank: { hp: 82, speed: 34, dmg: 13, xp: 4, threat: 3, tip: 4, r: 12 },
  charger: { hp: 44, speed: 56, dmg: 14, xp: 3, threat: 2, tip: 3, r: 10 },
  bomber: { hp: 35, speed: 42, dmg: 13, xp: 3, threat: 3, tip: 3, r: 9 },
  support: { hp: 38, speed: 45, dmg: 7, xp: 3, threat: 3, tip: 3, r: 9 },
  summoner: { hp: 48, speed: 38, dmg: 9, xp: 4, threat: 4, tip: 4, r: 10 },
};
// name slug + behaviour variation consumed by ai/enemyAI.js. Every row is mechanically distinct per role.
const N = {
  r01: [['patty_gremlin', { mv: 'zigzag' }], ['ketchup_slinger', { shot: 'blob', n: 1, spd: 125, slow: .25, r: 6 }], ['grill_golem', { armor: 'front' }], ['bun_roller', { dash: 'ricochet', t: .75 }], ['fry_popper', { bomb: 'pool', pool: 'oil' }], ['pickle_medic', { aid: 'mist' }], ['order_imp', { sum: 'mini_gremlin', n: 2 }]],
  r02: [['pizza_gremlin', { mv: 'diagonal' }], ['sauce_spitter', { shot: 'lob', n: 1 }], ['dough_golem', { armor: 'dough' }], ['rolling_maniac', { dash: 'line', t: .6 }], ['pepperoni_bomber', { bomb: 'ring' }], ['cheese_mage', { aid: 'power' }], ['oven_imp', { sum: 'dough_sprout', n: 2 }]],
  r03: [['bean_sprinter', { mv: 'sprint' }], ['espresso_spitter', { shot: 'burst', n: 3, spd: 175 }], ['mug_guardian', { armor: 'ceramic' }], ['steam_runner', { dash: 'vent', t: .45 }], ['foam_bomber', { bomb: 'pool', pool: 'foam' }], ['barista_wisp', { aid: 'hastebeam' }], ['grinder_gremlin', { sum: 'beanling', n: 2, fast: 1 }]],
  r04: [['rice_runner', { mv: 'belt' }], ['wasabi_shooter', { shot: 'aim', n: 1, spd: 190, slow: .35 }], ['bento_shell', { armor: 'lid' }], ['maki_roller', { dash: 'curve', t: .7 }], ['roe_popper', { bomb: 'scatter' }], ['nori_shaman', { aid: 'ring' }], ['chopstick_oni', { sum: 'rice_minion', n: 2 }]],
  r05: [['onion_imp', { mv: 'sidestep' }], ['spice_spitter', { shot: 'cone', n: 5, spd: 150 }], ['coal_golem', { armor: 'heat' }], ['skewer_rider', { dash: 'turning', t: .6 }], ['ember_popper', { bomb: 'embers' }], ['smoke_sage', { aid: 'shield' }], ['pita_conjurer', { sum: 'pita_imp', n: 2 }]],
  r06: [['scoop_skater', { mv: 'slide' }], ['syrup_spitter', { shot: 'blob', n: 2, spd: 110, slow: .4, r: 5, puddle: 1 }], ['ice_cream_titan', { armor: 'ice' }], ['cone_racer', { dash: 'slide', t: .8 }], ['frost_popper', { bomb: 'freeze' }], ['wafer_healer', { aid: 'pulse' }], ['snow_sorcerer', { sum: 'snowling', n: 2, chill: 1 }]],
  r07: [['crumb_goblin', { mv: 'split' }], ['flour_slinger', { shot: 'puff', n: 1 }], ['bread_golem', { armor: 'crust' }], ['rolling_crust', { dash: 'bounce', t: .6 }], ['yeast_bloom', { bomb: 'delayed' }], ['butter_nurse', { aid: 'puddle' }], ['dough_weaver', { sum: 'crumbling', n: 2 }]],
  r08: [['tortilla_imp', { mv: 'arc' }], ['salsa_spitter', { shot: 'fan', n: 3, spd: 145 }], ['nacho_guard', { armor: 'plate' }], ['burrito_roller', { dash: 'long', t: .9 }], ['chili_bomber', { bomb: 'hot' }], ['lime_shaman', { aid: 'speed' }], ['corn_caster', { sum: 'kernel', n: 2, pop: 1 }]],
  r09: [['noodle_lurker', { mv: 'swerve' }], ['soy_slinger', { shot: 'triple', n: 3, spd: 165 }], ['wok_guardian', { armor: 'brace' }], ['dumpling_dasher', { dash: 'double', t: .5 }], ['ginger_popper', { bomb: 'burstring' }], ['tea_spirit', { aid: 'wave' }], ['bamboo_caller', { sum: 'sprout', n: 2 }]],
  r10: [['ticket_drone', { mv: 'flank' }], ['scanner_bot', { shot: 'beam', n: 1 }], ['freezer_guard', { armor: 'rotate' }], ['cart_rammer', { dash: 'lane', t: 1.0 }], ['timer_bot', { bomb: 'timer' }], ['repair_bot', { aid: 'repair' }], ['assembly_core', { sum: 'tiny_bot', n: 2 }]],
};
export const NORMALS = Object.entries(N).flatMap(([r, list]) => list.map(([slug, v], i) => ({ id: r + '_' + ROLES[i], slug, restaurant: r, role: ROLES[i], kind: 'normal', ...ROLE_BASE[ROLES[i]], v })));
export const MINIONS = Object.entries(N).map(([r, l]) => { const v = l[6][1]; return { id: r + '_minion', slug: v.sum, restaurant: r, role: 'chaser', kind: 'minion', hp: 14, speed: v.fast ? 92 : 74, dmg: 6, xp: 0, threat: 0, tip: 0, r: 7, v: { mv: v.fast ? 'sprint' : 'direct', chill: v.chill, pop: v.pop } }; });

// Elites: base role (movement) + signature scripts implemented in ai/elites.js
const ELITE_BASE_V = { chaser: { mv: 'direct' }, shooter: { shot: 'aim', n: 1, spd: 165 }, tank: {}, charger: { dash: 'line', t: .6 }, bomber: { bomb: 'plain' } };
const L = (id, slug, base, hp, threat, sig, r = 14) => ({ id, slug, restaurant: id.slice(0, 3), role: base, kind: 'elite', hp: Math.round(ROLE_BASE[base].hp * hp), speed: ROLE_BASE[base].speed, dmg: Math.round(ROLE_BASE[base].dmg * 1.15), xp: 8, threat, tip: 15, r, v: ELITE_BASE_V[base], sig });
export const ELITES = [
  L('r01_elite1', 'double_patty', 'chaser', 2.4, 5, 'twoStepSlam'), L('r01_elite2', 'fry_captain', 'bomber', 2.2, 5, 'oilRetreat'),
  L('r02_elite1', 'stone_crust', 'tank', 1.8, 6, 'dirShield', 15), L('r02_elite2', 'sauce_maestro', 'shooter', 2.4, 6, 'threeFans'),
  L('r03_elite1', 'turbo_barista', 'charger', 2.0, 6, 'steamHeal'), L('r03_elite2', 'double_espresso', 'shooter', 2.3, 5, 'burstOrbit'),
  L('r04_elite1', 'nori_blade', 'chaser', 2.4, 5, 'beltAmbush'), L('r04_elite2', 'bento_general', 'tank', 1.8, 6, 'lidShock', 15),
  L('r05_elite1', 'charcoal_captain', 'tank', 1.8, 6, 'emberArmor', 15), L('r05_elite2', 'skewer_knight', 'charger', 2.1, 6, 'crossDash'),
  L('r06_elite1', 'glacier_scoop', 'tank', 1.8, 6, 'freezeCone', 15), L('r06_elite2', 'cone_cavalier', 'charger', 2.1, 6, 'iceTrail'),
  L('r07_elite1', 'crust_marshal', 'tank', 1.8, 6, 'crumbWall', 15), L('r07_elite2', 'yeast_baron', 'bomber', 2.3, 6, 'growthBurst'),
  L('r08_elite1', 'jalapeno_fury', 'chaser', 2.4, 6, 'hotTrail'), L('r08_elite2', 'salsa_general', 'shooter', 2.4, 6, 'sectorSplash'),
  L('r09_elite1', 'wok_captain', 'tank', 1.8, 7, 'steamSpin', 15), L('r09_elite2', 'noodle_phantom', 'charger', 2.1, 6, 'feintDash'),
  L('r10_elite1', 'security_chef', 'shooter', 2.4, 7, 'scanShield'), L('r10_elite2', 'conveyor_marshal', 'charger', 2.3, 7, 'markedLane'),
];
// Bosses: attack ids resolve in ai/bosses.js ATTACKS; phases list the subset active per phase.
const M = (r, slug, atk, p2) => ({ id: r + '_mini', slug, restaurant: r, kind: 'mini', hp: 550, speed: 42, dmg: 13, xp: 22, tip: 40, r: 20, attacks: atk.map(a => r + 'm_' + a), phases: 2, thresholds: [.5], p2 });
const B = (r, slug, atk) => ({ id: r + '_boss', slug, restaurant: r, kind: 'main', hp: 1000, speed: 38, dmg: 15, xp: 45, tip: 100, r: 27, attacks: atk.map(a => r + 'b_' + a), phases: 3, thresholds: [.65, .30] });
export const MINIS = [
  M('r01', 'frymaster', ['fry_fan', 'oil_pool', 'fryer_slam'], 'oiltrail'), M('r02', 'oven_sentinel', ['flame_cone', 'crust_bolt', 'door_slam'], 'laneflame'),
  M('r03', 'pressure_station', ['steam_burst', 'cup_arc', 'pressure_ring'], 'extravent'), M('r04', 'maki_master', ['rotating_roll', 'wasabi_shot', 'belt_dash'], 'beltpulse'),
  M('r05', 'coal_warden', ['ember_toss', 'coal_sweep', 'smoke_charge'], 'embertrail'), M('r06', 'sundae_guard', ['ice_shot', 'cone_slam', 'frost_pool'], 'slipperylane'),
  M('r07', 'mixer_mimic', ['dough_toss', 'flour_ring', 'mixer_spin'], 'bigwhirl'), M('r08', 'tortilla_tornado', ['roll_charge', 'salsa_patch', 'spice_cone'], 'curvecharge'),
  M('r09', 'steam_sentinel', ['steam_lane', 'noodle_lash', 'pan_toss'], 'altjets'), M('r10', 'assembly_supervisor', ['marked_laser', 'arm_slam', 'bot_call'], 'rotarm'),
];
export const MAINS = [
  B('r01', 'burger_behemoth', ['bun_slam', 'ketchup_sweep', 'patty_toss', 'grill_lane', 'fry_rain', 'burger_charge']),
  B('r02', 'inferno_italiano', ['paddle_sweep', 'pizza_blades', 'oven_lane', 'crust_charge', 'dough_call', 'pepperoni_rain']),
  B('r03', 'caffeine_overlord', ['espresso_cone', 'cup_toss', 'steam_lane', 'grinder_ring', 'beanling_wave', 'froth_spill']),
  B('r04', 'shogun_sashimi', ['slash_arc', 'maki_roll', 'wasabi_glob', 'conveyor_shift', 'rice_minions', 'chopstick_cross']),
  B('r05', 'sultan_of_skewers', ['skewer_sweep', 'coal_rain', 'smoke_cone', 'ember_ring', 'spear_charge', 'pita_summon']),
  B('r06', 'frost_sundae', ['ice_cone', 'scoop_bounce', 'syrup_patches', 'frost_ring', 'cone_spear', 'snowling_summon']),
  B('r07', 'dough_colossus', ['dough_slam', 'pin_charge', 'flour_puff', 'yeast_dome', 'loaf_bounce', 'crumb_summon']),
  B('r08', 'el_diablo_taco', ['chili_orbit', 'salsa_fan', 'tortilla_roll', 'spice_tornado', 'nacho_rain', 'kernel_summon']),
  B('r09', 'dragon_wok', ['steam_breath', 'pan_spin', 'noodle_lash', 'jet_lane', 'soy_glob', 'bamboo_summon']),
  B('r10', 'executive_chef', ['scan_line', 'cart_ram', 'arm_slam', 'multi_hazard', 'robot_summon', 'rotating_laser']),
];
export const ENEMIES = [...NORMALS, ...ELITES, ...MINIS, ...MAINS]; // the 110 journal records
export const ENEMY = Object.fromEntries([...ENEMIES, ...MINIONS].map(e => [e.id, e]));
