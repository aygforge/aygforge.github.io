// Normal enemies: id, archetype, behaviour (k = handler in sim/combat.js), art plan, art features, scale.
// Every behaviour is mechanical; none of the sixty is a pure HP rename.
const N = [
  // Forgotten Gardens
  ['fodder', { k: 'pack', v: 0.12 }, 'grunt', ['moss', 'club'], 0.92], ['brute', { k: 'taunt', r: 120 }, 'brute', ['rootshield', 'moss'], 1], ['caster', { k: 'statusHit', st: 'poison' }, 'robe', ['shroomhat', 'staff'], 1], ['runner', { k: 'sprint', every: 6, dur: 3, v: 0.7 }, 'beast', ['thorns'], 0.95], ['fodder', { k: 'deathZone', el: 'nature', r: 48 }, 'shroom', [], 0.95],
  ['ranged', { k: 'doubleShot', every: 4 }, 'shooter', ['leaf', 'bow'], 0.95], ['runner', { k: 'snare', every: 5, dur: 1.1 }, 'grunt', ['vine', 'whip'], 1], ['fodder', { k: 'frontArmor', v: 10 }, 'bug', ['shell'], 1], ['support', { k: 'heal', v: 0.16, every: 4 }, 'totem', ['antler'], 1], ['brute', { k: 'heavy', mul: 2, slow: 1.6 }, 'brute', ['log'], 1.08],
  // Ash Foundries
  ['fodder', { k: 'rage', v: 0.08, max: 6 }, 'grunt', ['hammer', 'apron'], 0.95], ['brute', { k: 'resist', el: 'fire', v: 0.5 }, 'brute', ['slag'], 1.05], ['ranged', { k: 'statusHit', st: 'burn' }, 'shooter', ['sling'], 0.95], ['runner', { k: 'plated', v: 6 }, 'beast', ['gear'], 1], ['caster', { k: 'zone', el: 'water', st: 'steam', r: 52, every: 6 }, 'bug', ['legs', 'boiler'], 1.05],
  ['caster', { k: 'area', r: 46 }, 'tower', ['eye', 'furnace'], 0.95], ['brute', { k: 'shieldSelf', v: 0.25, every: 8 }, 'grunt', ['shield', 'rivet'], 1.1], ['runner', { k: 'evade', n: 1 }, 'ghost', ['flame'], 0.95], ['support', { k: 'repair', v: 0.12, every: 4 }, 'totem', ['torch', 'apron'], 1], ['brute', { k: 'knockback', every: 3, v: 46 }, 'tower', ['crane'], 1.1],
  // Frozen Keep
  ['fodder', { k: 'plated', v: 5 }, 'grunt', ['spear', 'fur'], 0.95], ['brute', { k: 'slowAura', r: 90, v: 0.18 }, 'brute', ['iceplate'], 1.08], ['ranged', { k: 'statusHit', st: 'chill' }, 'shooter', ['needle'], 0.95], ['runner', { k: 'slick' }, 'beast', ['fox'], 0.95], ['fodder', { k: 'hitShield', n: 2 }, 'bug', ['shard'], 1],
  ['caster', { k: 'cone', range: 150, st: 'chill' }, 'robe', ['veil', 'staff'], 1], ['brute', { k: 'deathBurst', r: 54, mul: 1.2 }, 'brute', ['crack'], 1], ['runner', { k: 'charge', every: 8 }, 'beast', ['sled'], 1.1], ['support', { k: 'cleanse', every: 5 }, 'totem', ['lantern'], 1], ['fodder', { k: 'plated', v: 15 }, 'grunt', ['helm', 'sword'], 1],
  // Storm Isles
  ['fodder', { k: 'quick', v: 0.25 }, 'grunt', ['coil', 'spear'], 0.95], ['brute', { k: 'resist', el: 'volt', v: 0.5 }, 'brute', ['rods'], 1.05], ['ranged', { k: 'chain', n: 1 }, 'shooter', ['coilgun'], 0.95], ['runner', { k: 'tailwind', r: 90, v: 0.2 }, 'beast', ['wind'], 1], ['runner', { k: 'flank' }, 'bird', [], 1],
  ['caster', { k: 'strike', r: 50, every: 5 }, 'ghost', ['cloud'], 1.1], ['fodder', { k: 'knockback', every: 3, v: 34 }, 'bug', ['shell', 'wind'], 1.05], ['fodder', { k: 'stun', every: 4, dur: 0.5 }, 'bug', ['glow'], 0.9], ['support', { k: 'buff', v: 0.2, every: 5 }, 'drone', ['arm'], 1], ['brute', { k: 'aoeHeavy', r: 60 }, 'tower', ['bell'], 1.15],
  // Void City
  ['fodder', { k: 'mist', v: 0.25 }, 'grunt', ['hood', 'spear'], 0.95], ['brute', { k: 'curseAura', r: 100 }, 'tower', ['obelisk'], 1.05], ['ranged', { k: 'statusHit', st: 'curse' }, 'shooter', ['hood', 'bow'], 0.95], ['runner', { k: 'flank' }, 'beast', ['panther'], 1], ['fodder', { k: 'phase', n: 2, dur: 1.2 }, 'ghost', ['broken'], 1],
  ['caster', { k: 'bigBolt', mul: 1.7 }, 'ghost', ['orb'], 1.05], ['fodder', { k: 'shieldSelf', v: 0.3, every: 7 }, 'robe', ['mask'], 1], ['runner', { k: 'lowHpSprint', v: 0.6 }, 'grunt', ['blades', 'hood'], 1], ['support', { k: 'heal', v: 0.18, every: 4 }, 'totem', ['chain'], 1], ['fodder', { k: 'shieldSelf', v: 0.18, every: 5 }, 'drone', ['mirror'], 1.05],
  // World Core
  ['fodder', { k: 'spawnShield', v: 0.2 }, 'grunt', ['aether', 'spear'], 0.98], ['brute', { k: 'shieldSelf', v: 0.35, every: 9 }, 'bug', ['shell', 'aether'], 1.15], ['ranged', { k: 'prismShot' }, 'shooter', ['prism'], 1], ['runner', { k: 'dash', every: 4, v: 70 }, 'beast', ['flow'], 1], ['brute', { k: 'twoStatus', st: ['burn', 'chill'] }, 'brute', ['fusion'], 1.1],
  ['caster', { k: 'twoLane', every: 6 }, 'drone', ['prism'], 1.1], ['fodder', { k: 'slowHit', v: 0.2 }, 'bug', ['leech'], 1], ['runner', { k: 'flank' }, 'bird', ['blade'], 1.05], ['support', { k: 'repair', v: 0.15, every: 4 }, 'drone', ['arm', 'aether'], 1], ['brute', { k: 'heavy', mul: 2.4, slow: 1.8 }, 'tower', ['reson'], 1.15]
];
const BI = ['garden', 'ash', 'frost', 'storm', 'void', 'core'];
const EL_OF = { garden: 'nature', ash: 'fire', frost: 'ice', storm: 'volt', void: 'shadow', core: 'light' };
const pad = (n, l) => String(n).padStart(l, '0');
export const NORMALS = N.map(([arch, mod, plan, feats, scale], i) => Object.freeze({
  id: 'N' + pad(i + 1, 2), tier: 'normal', biome: BI[Math.floor(i / 10)], el: EL_OF[BI[Math.floor(i / 10)]], arch, mod: Object.freeze(mod), plan, feats, scale,
  assetId: 'enemy/N' + pad(i + 1, 2), nameKey: 'e.N' + pad(i + 1, 2), abilityKey: 'ab.' + mod.k
}));
// Elites: one visible ability with its own cooldown.
const E = [
  ['brute', { k: 'shield', cd: 6, v: 0.18 }, 'brute', ['rootshield', 'moss', 'crown'], 1.35], ['caster', { k: 'zone', cd: 6, el: 'nature', st: 'poison', r: 62, dur: 4 }, 'shroom', ['staff', 'crown'], 1.5], ['runner', { k: 'charge', cd: 7, mul: 1.8 }, 'beast', ['thorns', 'crown'], 1.4], ['support', { k: 'summon', cd: 9, id: 'N01', n: 2, cap: 4 }, 'totem', ['antler', 'crown'], 1.35],
  ['brute', { k: 'cone', cd: 6, st: 'burn', range: 170, mul: 1.3 }, 'brute', ['slag', 'hammer', 'crown'], 1.35], ['brute', { k: 'slam', cd: 7, r: 70, mul: 1.8 }, 'tower', ['crane', 'crown'], 1.4], ['brute', { k: 'toggle', cd: 4, v: 0.55 }, 'tower', ['furnace', 'shield', 'crown'], 1.35], ['brute', { k: 'push', cd: 7, v: 80, mul: 1.1 }, 'bug', ['boiler', 'legs', 'crown'], 1.4],
  ['brute', { k: 'aura', cd: 1, r: 130, v: 0.25 }, 'grunt', ['helm', 'sword', 'cape', 'crown'], 1.5], ['brute', { k: 'wall', cd: 12, hp: 0.35 }, 'bug', ['shard', 'crown'], 1.45], ['caster', { k: 'zone', cd: 7, el: 'ice', st: 'chill', r: 70, dur: 4 }, 'robe', ['veil', 'staff', 'crown'], 1.4], ['runner', { k: 'charge', cd: 7, mul: 2 }, 'grunt', ['spear', 'fur', 'cape', 'crown'], 1.4],
  ['brute', { k: 'push', cd: 7, v: 70, mul: 0.9 }, 'brute', ['rods', 'crown'], 1.35], ['caster', { k: 'chain', cd: 5, n: 4, mul: 1.2 }, 'ghost', ['cloud', 'crown'], 1.45], ['ranged', { k: 'snipe', cd: 5, mul: 2 }, 'bird', ['blade', 'crown'], 1.4], ['brute', { k: 'lane', cd: 6, lanes: 1, el: 'volt', mul: 1.6 }, 'tower', ['bell', 'crown'], 1.35],
  ['caster', { k: 'curse', cd: 6, n: 3 }, 'robe', ['mask', 'cape', 'crown'], 1.4], ['caster', { k: 'phase', cd: 9, dur: 2 }, 'ghost', ['broken', 'orb', 'crown'], 1.4], ['runner', { k: 'execute', cd: 7, mul: 2.4 }, 'grunt', ['blades', 'hood', 'cape', 'crown'], 1.45], ['support', { k: 'summon', cd: 9, id: 'N41', n: 2, cap: 4 }, 'brute', ['hammer', 'mask', 'crown'], 1.3],
  ['caster', { k: 'prism', cd: 5, mul: 1.4 }, 'drone', ['prism', 'crown'], 1.45], ['support', { k: 'allyShield', cd: 7, v: 0.2 }, 'drone', ['mirror', 'aether', 'crown'], 1.4], ['brute', { k: 'lane', cd: 8, lanes: 2, el: 'light', mul: 1.5 }, 'brute', ['fusion', 'hammer', 'crown'], 1.4], ['caster', { k: 'silence', cd: 8, dur: 2.5 }, 'bug', ['leech', 'aether', 'crown'], 1.45]
];
export const ELITES = E.map(([arch, ab, plan, feats, scale], i) => Object.freeze({
  id: 'EL' + pad(i + 1, 2), tier: 'elite', biome: BI[Math.floor(i / 4)], el: EL_OF[BI[Math.floor(i / 4)]], arch, ability: Object.freeze(ab), plan, feats, scale,
  assetId: 'enemy/EL' + pad(i + 1, 2), nameKey: 'e.EL' + pad(i + 1, 2), abilityKey: 'sa.' + ab.k
}));
// Bosses: p1/p2 = skill lists for the two visible phases.
const B = [
  { p1: [{ k: 'lane', cd: 7, lanes: 1, el: 'nature', mul: 1.5, st: 'snare' }, { k: 'slam', cd: 10, r: 74, mul: 1.3 }], p2: [{ k: 'lane', cd: 6, lanes: 1, el: 'nature', mul: 1.7, st: 'snare' }, { k: 'summon', cd: 11, id: 'N01', n: 2, cap: 4 }, { k: 'slam', cd: 9, r: 80, mul: 1.5 }] },
  { p1: [{ k: 'shield', cd: 5, v: 0.03 }, { k: 'volley', cd: 8, n: 3, mul: 0.9 }], p2: [{ k: 'shield', cd: 5, v: 0.035 }, { k: 'volley', cd: 6, n: 5, mul: 0.9 }, { k: 'lane', cd: 9, lanes: 1, el: 'light', mul: 1.4 }] },
  { p1: [{ k: 'slam', cd: 7, r: 84, mul: 1.8 }, { k: 'shield', cd: 12, v: 0.07 }], p2: [{ k: 'slam', cd: 5.5, r: 92, mul: 1.9 }, { k: 'shield', cd: 11, v: 0.08 }, { k: 'zone', cd: 9, el: 'fire', st: 'burn', r: 66, dur: 5 }] },
  { p1: [{ k: 'lane', cd: 7, lanes: 2, el: 'water', st: 'steam', mul: 1.2 }, { k: 'cone', cd: 9, st: 'burn', range: 190, mul: 1.2 }], p2: [{ k: 'lane', cd: 6.5, lanes: 2, el: 'water', st: 'steam', mul: 1.3 }, { k: 'pulse', cd: 9, el: 'fire', st: 'burn', mul: 0.8 }] },
  { p1: [{ k: 'cone', cd: 7, st: 'chill', range: 230, mul: 1.4 }, { k: 'slam', cd: 10, r: 70, mul: 1.4 }], p2: [{ k: 'cone', cd: 6.5, st: 'chill', range: 240, mul: 1.5 }, { k: 'volley', cd: 7, n: 5, mul: 0.9, st: 'chill' }] },
  { p1: [{ k: 'wall', cd: 12, hp: 0.07 }, { k: 'pulse', cd: 8, el: 'ice', st: 'chill', mul: 0.7 }], p2: [{ k: 'wall', cd: 11, hp: 0.08 }, { k: 'pulse', cd: 6.5, el: 'ice', st: 'chill', mul: 0.8 }, { k: 'lane', cd: 9, lanes: 1, el: 'ice', mul: 1.5 }] },
  { p1: [{ k: 'chain', cd: 6, n: 4, mul: 1.1 }, { k: 'pulse', cd: 11, el: 'volt', st: 'shock', mul: 0.7 }], p2: [{ k: 'chain', cd: 5.5, n: 5, mul: 1.2 }, { k: 'lane', cd: 6.5, lanes: 1, el: 'volt', mul: 1.8, st: 'stun' }] },
  { p1: [{ k: 'push', cd: 8, v: 90, mul: 1.1 }, { k: 'summon', cd: 12, id: 'N34', n: 2, cap: 4 }], p2: [{ k: 'push', cd: 7, v: 100, mul: 1.2 }, { k: 'charge', cd: 9, mul: 1.8 }, { k: 'summon', cd: 12, id: 'N31', n: 2, cap: 4 }] },
  { p1: [{ k: 'curse', cd: 6, n: 4 }, { k: 'slam', cd: 9, r: 76, mul: 1.5 }], p2: [{ k: 'curse', cd: 6, n: 5 }, { k: 'execute', cd: 6.5, mul: 2.2 }, { k: 'slam', cd: 9, r: 80, mul: 1.6 }] },
  { p1: [{ k: 'phase', cd: 12, dur: 2.2 }, { k: 'summon', cd: 10, id: 'N41', n: 2, cap: 4 }], p2: [{ k: 'phase', cd: 11, dur: 2.2 }, { k: 'summon', cd: 9, id: 'N45', n: 2, cap: 4 }, { k: 'zone', cd: 8, el: 'shadow', st: 'curse', r: 74, dur: 4 }] },
  { p1: [{ k: 'rotate', cd: 6 }, { k: 'lane', cd: 8, lanes: 2, el: 'light', mul: 1.2 }], p2: [{ k: 'rotate', cd: 5 }, { k: 'lane', cd: 7, lanes: 2, el: 'light', mul: 1.4 }, { k: 'pulse', cd: 10, el: 'fire', st: 'burn', mul: 0.7 }] },
  { p1: [{ k: 'slam', cd: 7, r: 84, mul: 1.6 }, { k: 'lane', cd: 9, lanes: 1, el: 'light', mul: 1.6 }], p2: [{ k: 'medics', cd: 12, id: 'N59', n: 2, cap: 2 }, { k: 'armordrop', cd: 9, dur: 3 }, { k: 'lane', cd: 7, lanes: 2, el: 'light', mul: 1.4 }] }
];
export const BOSSES = B.map((b, i) => Object.freeze({
  id: 'B' + pad(i + 1, 2), tier: 'boss', biome: BI[Math.floor(i / 2)], el: EL_OF[BI[Math.floor(i / 2)]], arch: 'brute', p1: b.p1, p2: b.p2, plan: 'boss', feats: [], scale: 1,
  assetId: 'enemy/B' + pad(i + 1, 2), nameKey: 'e.B' + pad(i + 1, 2), tipKey: 'bt.B' + pad(i + 1, 2)
}));
export const ENEMIES = [...NORMALS, ...ELITES, ...BOSSES];
export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map(e => [e.id, e]));
export const NORMAL_FX = [...new Set(NORMALS.map(n => n.mod.k))];
export const SKILL_FX = ['shield', 'zone', 'charge', 'summon', 'cone', 'slam', 'toggle', 'push', 'aura', 'wall', 'chain', 'snipe', 'lane', 'curse', 'phase', 'execute', 'prism', 'allyShield', 'silence', 'volley', 'pulse', 'rotate', 'medics', 'armordrop'];
