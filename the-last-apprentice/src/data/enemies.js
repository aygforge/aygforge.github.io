// 40 normal + 8 mini + 8 main + 2 extra Archivist forms.
// el: damage element, rng: reach, spd: approach u/s, weak/res: elements, hit: on-hit statuses,
// sp: telegraphed special, tr: passive traits, tags: family tags used by ammo and research.
const E = [];
const N = (r, i, key, tags, el, rng, spd, weak, res, x) => E.push(Object.assign({ id: 'r0' + r + '_' + key, r, i, kind: 'normal', tags, el, rng, spd, weak, res, hit: [], sp: null, tr: {}, target: 'r0' + r + '_' + ['boots', 'blade', 'bow', 'staff', 'body'][i - 1] }, x));
const B = (r, kind, key, tags, el, rng, spd, weak, res, x) => E.push(Object.assign({ id: 'r0' + r + '_' + key, r, i: 0, kind, tags, el, rng, spd, weak, res, hit: [], tr: {}, drops: (kind === 'mini' ? ['shield', 'focus', 'head'] : ['legs', 'charm', 'ring']).map(k => 'r0' + r + '_' + k) }, x));
const h = (st, ch, n) => ({ st, ch, n: n || 1 });

// ---- Region 1: Old Road
N(1, 1, 'rat', ['beast'], 'phys', 1.2, 4, ['fire'], [], { sp: { t: 'multi', n: 2, m: 0.65, cd: 7, cast: 0.7 } });
N(1, 2, 'bandit', ['human'], 'phys', 1.2, 3, ['venom'], [], { sp: { t: 'heavy', m: 1.5, cd: 9, cast: 1.2 } });
N(1, 3, 'wolf', ['beast'], 'phys', 1.2, 3.6, ['fire'], ['frost'], { sp: { t: 'leap', m: 1.3, cd: 7, cast: 0.8 }, open: 1 });
N(1, 4, 'archer', ['human'], 'phys', 4.5, 2.4, ['shock'], [], { sp: { t: 'heavy', m: 1.5, cd: 9, cast: 1.4 } });
N(1, 5, 'sentinel', ['construct'], 'phys', 1.2, 2, ['arcane'], ['venom'], { sp: { t: 'guard', dr: 0.4, dur: 2.5, cd: 9, cast: 0.5 }, tr: { defMul: 1.3 } });
B(1, 'mini', 'tollkeeper', ['human'], 'phys', 1.4, 2.4, ['shock'], [], { tr: { block: 25 }, cycle: [{ t: 'heavy', m: 1.7, cast: 1.5 }, { t: 'guard', dr: 0.4, dur: 3, cast: 0.6 }], gap: [10, 9, 8], rage: [0, 0, 0.12] });
B(1, 'main', 'gatemaw', ['construct'], 'phys', 1.6, 2, ['fire'], ['venom'], { tr: { wardPhase: 0.10, guardBreak: 0.15 }, cycle: [{ t: 'heavy', m: 1.9, cast: 1.7 }, { t: 'multi', n: 2, m: 0.8, cast: 1.2 }], gap: [11, 10, 8], rage: [0, 0.05, 0.12] });
// ---- Region 2: Ember Fields
N(2, 1, 'ashrat', ['beast'], 'fire', 1.2, 4, ['frost'], ['fire'], { hit: [h('burn', 0.22)] });
N(2, 2, 'brigand', ['human'], 'fire', 1.2, 3, ['frost'], [], { sp: { t: 'heavy', m: 1.4, cd: 9, cast: 1.2, hit: [h('burn', 1)] } });
N(2, 3, 'wisp', ['arcane'], 'fire', 5.5, 2.4, ['frost'], ['fire'], { tr: { evade: 10 }, hit: [h('burn', 0.15)], sp: { t: 'multi', n: 3, m: 0.45, cd: 9, cast: 1.2 } });
N(2, 4, 'charknight', ['undead'], 'phys', 1.2, 2.2, ['arcane'], ['phys'], { tr: { defMul: 1.5 }, sp: { t: 'heavy', m: 1.5, cd: 10, cast: 1.4 } });
N(2, 5, 'kilngolem', ['construct'], 'fire', 1.3, 1.8, ['frost'], ['fire'], { tr: { heat: 0.5 } });
B(2, 'mini', 'cindermonk', ['human'], 'fire', 1.3, 3, ['frost'], ['fire'], { hit: [h('burn', 0.2)], cycle: [{ t: 'multi', n: 3, m: 0.6, cast: 1.2 }, { t: 'nova', m: 1.4, cast: 1.5, hit: [h('burn', 1)] }], gap: [10, 9, 8], rage: [0, 0.06, 0.12] });
B(2, 'main', 'burnedscholar', ['human', 'arcane'], 'fire', 4.8, 2.2, ['frost'], ['fire'], { tr: { ward65: 0.12, rage30: 0.25 }, hit: [h('burn', 0.18)], cycle: [{ t: 'heavy', m: 1.8, cast: 1.6, hit: [h('burn', 1)] }, { t: 'nova', m: 1.5, cast: 1.6, hit: [h('burn', 1)] }], gap: [11, 10, 9], rage: [0, 0, 0] });
// ---- Region 3: Drowned Marsh
N(3, 1, 'toad', ['beast'], 'venom', 1.6, 3, ['frost'], ['venom'], { hit: [h('poison', 0.35)] });
N(3, 2, 'walker', ['undead'], 'phys', 1.3, 1.8, ['fire'], [], { tr: { intMul: 1.2, dmgMul: 1.2 }, sp: { t: 'heavy', m: 1.4, cd: 10, cast: 1.4, hit: [h('slow', 1)] } });
N(3, 3, 'witch', ['human', 'arcane'], 'venom', 4.5, 2.4, ['phys'], ['venom'], { sp: { t: 'heavy', m: 0.8, cd: 9, cast: 1.3, hit: [h('curse', 1), h('poison', 1)] } });
N(3, 4, 'rotknight', ['undead'], 'phys', 1.2, 2.2, ['fire'], ['venom'], { tr: { defMul: 1.45 }, hit: [h('poison', 0.15)], sp: { t: 'heavy', m: 1.5, cd: 10, cast: 1.4 } });
N(3, 5, 'serpent', ['beast'], 'phys', 1.6, 3.6, ['shock'], ['venom'], { hit: [h('bleed', 0.25)], sp: { t: 'leap', m: 1.3, cd: 8, cast: 0.9, hit: [h('bleed', 1)] } });
B(3, 'mini', 'belldrowned', ['undead'], 'venom', 1.6, 2, ['shock'], ['venom'], { hit: [h('poison', 0.2)], cycle: [{ t: 'nova', m: 1.2, cast: 1.6, hit: [h('poison', 1, 2)] }, { t: 'heavy', m: 1.7, cast: 1.5 }], gap: [10, 9, 8], rage: [0, 0.05, 0.10] });
B(3, 'main', 'mothermire', ['beast', 'arcane'], 'venom', 4.8, 1.4, ['fire'], ['venom'], { hit: [h('poison', 0.25)], cycle: [{ t: 'nova', m: 1.3, cast: 1.6, hit: [h('poison', 1)] }, { t: 'heal', pct: 0.03, cast: 1.8, cd: 10 }, { t: 'ward', pct: 0.06, cast: 1.0 }], gap: [10, 9, 9], rage: [0, 0.04, 0.10] });
// ---- Region 4: Frostwood
N(4, 1, 'frostwolf', ['beast'], 'frost', 1.2, 4, ['fire'], ['frost'], { hit: [h('slow', 0.3)], sp: { t: 'leap', m: 1.3, cd: 7, cast: 0.8 } });
N(4, 2, 'hunter', ['human'], 'phys', 4.5, 2.6, ['fire'], ['frost'], { sp: { t: 'heavy', m: 1.5, cd: 9, cast: 1.4, hit: [h('slow', 1)] } });
N(4, 3, 'wraith', ['undead', 'arcane'], 'frost', 2.2, 2.8, ['fire'], ['phys'], { tr: { resMul: 1.5, evade: 12 }, hit: [h('slow', 0.2)] });
N(4, 4, 'beetle', ['beast'], 'phys', 1.3, 2, ['shock'], ['frost'], { sp: { t: 'guard', dr: 0.55, dur: 3, cd: 9, cast: 0.5 }, tr: { defMul: 1.25 } });
N(4, 5, 'revenant', ['undead'], 'phys', 1.4, 2.2, ['fire'], ['venom'], { sp: { t: 'ward', pct: 0.12, cd: 9, cast: 0.8 } });
B(4, 'mini', 'antlerwarden', ['beast'], 'phys', 1.5, 3.4, ['fire'], ['frost'], { hit: [h('slow', 0.2)], cycle: [{ t: 'leap', m: 1.6, cast: 1.2, hit: [h('slow', 1)] }, { t: 'heavy', m: 1.7, cast: 1.4 }], gap: [9, 9, 8], rage: [0, 0.06, 0.12] });
B(4, 'main', 'whitestag', ['beast', 'arcane'], 'frost', 1.6, 4.4, ['fire'], ['frost'], { tr: { intMul: 0.78, dmgMul: 0.85, evade: 8 }, cycle: [{ t: 'nova', m: 1.4, cast: 1.4, hit: [h('slow', 1)] }, { t: 'leap', m: 1.6, cast: 1.0 }], gap: [10, 9, 8], rage: [0, 0.05, 0.10] });
// ---- Region 5: Stormreach
N(5, 1, 'imp', ['construct'], 'shock', 1.2, 4, ['frost'], ['shock'], { tr: { evade: 8 }, hit: [h('shock', 0.3)] });
N(5, 2, 'wirehound', ['construct'], 'phys', 1.2, 4.6, ['arcane'], ['venom'], { sp: { t: 'leap', m: 1.3, cd: 5, cast: 0.7 } });
N(5, 3, 'harpy', ['beast'], 'shock', 4.5, 3.4, ['frost'], ['shock'], { tr: { evade: 12 }, hit: [h('shock', 0.2)], sp: { t: 'multi', n: 3, m: 0.5, cd: 9, cast: 1.2 } });
N(5, 4, 'stormgolem', ['construct'], 'phys', 1.4, 1.8, ['arcane'], ['shock'], { tr: { defMul: 1.45 }, sp: { t: 'heavy', m: 1.5, cd: 10, cast: 1.5, hit: [h('shock', 1)] } });
N(5, 5, 'relaymage', ['human', 'arcane'], 'shock', 4.5, 2.2, ['phys'], ['shock'], { sp: { t: 'heavy', m: 1.9, cd: 9, cast: 1.9, hit: [h('shock', 1)] } });
B(5, 'mini', 'conductor', ['construct'], 'shock', 1.6, 2.2, ['frost'], ['shock'], { tr: { charge: 4, discharge: 1.7 }, hit: [h('shock', 0.2)], cycle: [{ t: 'guard', dr: 0.35, dur: 3, cast: 0.8 }, { t: 'heavy', m: 1.6, cast: 1.5, hit: [h('shock', 1)] }], gap: [10, 9, 8], rage: [0, 0.06, 0.12] });
B(5, 'main', 'tempestregent', ['human', 'arcane'], 'shock', 4.8, 2.6, ['frost'], ['shock'], { hit: [h('shock', 0.25)], cycle: [{ t: 'heavy', m: 2.0, cast: 1.8, hit: [h('shock', 1)] }, { t: 'multi', n: 3, m: 0.6, cast: 1.3 }], gap: [11, 10, 9], rage: [0, 0.06, 0.12] });
// ---- Region 6: Hollow Abbey
N(6, 1, 'candlewraith', ['undead', 'arcane'], 'arcane', 2.2, 3, ['frost'], ['phys'], { hit: [h('curse', 0.25)], tr: { evade: 6 } });
N(6, 2, 'scribe', ['undead', 'arcane'], 'arcane', 4.5, 2.4, ['shock'], ['arcane'], { sp: { t: 'multi', n: 3, m: 0.5, cd: 8, cast: 1.2 } });
N(6, 3, 'ghoul', ['undead'], 'phys', 1.3, 3.4, ['fire'], ['venom'], { sp: { t: 'multi', n: 2, m: 0.75, cd: 8, cast: 0.9 } });
N(6, 4, 'veilnun', ['undead', 'arcane'], 'arcane', 4.5, 2, ['venom'], ['arcane'], { sp: { t: 'heal', pct: 0.10, cd: 10, cast: 1.4 } });
N(6, 5, 'reliquary', ['undead'], 'phys', 1.3, 2, ['shock'], ['phys'], { tr: { defMul: 1.25 }, sp: { t: 'ward', pct: 0.14, cd: 10, cast: 0.9 } });
B(6, 'mini', 'echoprior', ['undead', 'arcane'], 'arcane', 4.8, 2.2, ['fire'], ['arcane'], { tr: { echo: 0.5 }, cycle: [{ t: 'heavy', m: 1.4, cast: 1.5 }, { t: 'nova', m: 1.1, cast: 1.5, hit: [h('curse', 1)] }], gap: [10, 9, 8], rage: [0, 0.06, 0.12] });
B(6, 'main', 'silentabbot', ['undead', 'arcane'], 'arcane', 4.8, 2, ['shock'], ['arcane'], { hit: [h('curse', 0.2)], cycle: [{ t: 'silence', m: 1.0, delay: 2, cast: 1.5 }, { t: 'ward', pct: 0.07, cast: 1.1 }, { t: 'heavy', m: 1.8, cast: 1.7, hit: [h('curse', 1)] }], gap: [10, 9, 8], rage: [0, 0.05, 0.12] });
// ---- Region 7: Glass Citadel
N(7, 1, 'mirrorhound', ['construct'], 'phys', 1.2, 4.8, ['phys'], ['arcane'], { tr: { intMul: 0.85, evade: 8 } });
N(7, 2, 'fencer', ['construct'], 'phys', 1.4, 3.6, ['shock'], [], { tr: { crit: 28 }, sp: { t: 'leap', m: 1.3, cd: 8, cast: 0.8 } });
N(7, 3, 'prismarcher', ['construct', 'arcane'], 'arcane', 5, 2.6, ['venom'], ['arcane'], { sp: { t: 'multi', n: 3, m: 0.55, cd: 9, cast: 1.3 } });
N(7, 4, 'glassgolem', ['construct'], 'phys', 1.4, 1.8, ['shock'], ['arcane'], { tr: { defMul: 1.5 }, sp: { t: 'heavy', m: 1.5, cd: 10, cast: 1.5, hit: [h('bleed', 1)] } });
N(7, 5, 'twin', ['arcane'], 'arcane', 1.4, 3.2, ['venom'], [], { tr: { mimic: 0.9 } });
B(7, 'mini', 'duelist', ['construct'], 'phys', 1.4, 3.6, ['venom'], [], { tr: { block: 22, evade: 12, crit: 15 }, cycle: [{ t: 'leap', m: 1.6, cast: 1.0 }, { t: 'multi', n: 3, m: 0.65, cast: 1.1 }], gap: [9, 9, 8], rage: [0, 0.06, 0.12] });
B(7, 'main', 'glassregent', ['construct', 'arcane'], 'arcane', 4.8, 2.4, ['frost'], [], { tr: { adapt: 0.25 }, cycle: [{ t: 'reflect', pct: 0.15, dur: 2.5, cast: 0.8 }, { t: 'heavy', m: 1.9, cast: 1.7 }, { t: 'nova', m: 1.4, cast: 1.5, hit: [h('bleed', 1)] }], gap: [10, 9, 8], rage: [0, 0.05, 0.12] });
// ---- Region 8: Lost Archive
N(8, 1, 'inkleech', ['beast', 'arcane'], 'arcane', 1.3, 3.8, ['fire'], ['venom'], { tr: { manaDrain: 6 } });
N(8, 2, 'shade', ['undead', 'arcane'], 'arcane', 4.5, 2.8, ['fire'], ['arcane'], { tr: { evade: 8 }, hit: [h('curse', 0.2)] });
N(8, 3, 'paperrev', ['construct', 'arcane'], 'phys', 1.5, 3.2, ['fire'], [], { hit: [h('bleed', 0.3)], sp: { t: 'multi', n: 3, m: 0.5, cd: 8, cast: 1.0 } });
N(8, 4, 'quill', ['construct'], 'phys', 1.5, 3, ['shock'], ['phys'], { sp: { t: 'leap', m: 1.6, cd: 8, cast: 1.2 }, tr: { defMul: 1.15 } });
N(8, 5, 'forbiddenkeeper', ['arcane'], 'arcane', 2.2, 2, ['venom'], ['arcane'], { sp: { t: 'ward', pct: 0.15, cd: 10, cast: 0.9 } });
B(8, 'mini', 'keepernames', ['arcane'], 'arcane', 2.4, 2.2, ['fire'], [], { tr: { shift: ['phys', 'arcane', 'fire'] }, cycle: [{ t: 'heavy', m: 1.7, cast: 1.5 }, { t: 'nova', m: 1.3, cast: 1.5, hit: [h('curse', 1)] }], gap: [10, 9, 8], rage: [0, 0.06, 0.12] });
const ARCH = { tr: { ward65: 0.12, curse30: true }, hit: [h('curse', 0.12)], cycle: [{ t: 'heavy', m: 1.8, cast: 1.7 }, { t: 'nova', m: 1.4, cast: 1.5, hit: [h('burn', 1)] }, { t: 'multi', n: 3, m: 0.6, cast: 1.3 }], gap: [10, 9, 8], rage: [0, 0.05, 0.12] };
B(8, 'main', 'archivist', ['arcane'], 'arcane', 4.8, 2.2, ['fire'], [], ARCH);
const form = (key, x) => { B(8, 'main', key, ['arcane'], 'arcane', 4.8, 2.4, ['fire'], [], Object.assign({}, ARCH, x)); E[E.length - 1].form = true; E[E.length - 1].base = 'r08_archivist'; };
form('archivist_fractured', { tr: { ward65: 0.12, curse30: true, pulse: { every: 10, st: 'shock', m: 0.5 } } });
form('archivist_unbound', { tr: { ward65: 0.14, curse30: true, pulse: { every: 12, echo: 2, m: 0.55 } }, rage: [0.04, 0.09, 0.16] });

export const ENEMIES = E;
export const ENEMY = {}; for (const e of E) ENEMY[e.id] = e;
export const NORMALS = E.filter(e => e.kind === 'normal');
export const MINIS = E.filter(e => e.kind === 'mini');
export const MAINS = E.filter(e => e.kind === 'main' && !e.form);
export const FORMS = E.filter(e => e.form);
export const enemyAt = (r, i) => NORMALS.find(e => e.r === r && e.i === i);
export const bossAt = (r, kind) => E.find(e => e.r === r && e.kind === kind && !e.form);

export const MUTATIONS = {
  ash:      { hit: [h('burn', 0.15)] },
  frozen:   { hit: [h('slow', 0.15)] },
  charged:  { hit: [h('shock', 0.15)] },
  wardbound:{ ward: 0.15 },
  hungry:   { lifesteal: 0.05 },
  hollow:   { delay: 0.10 },
  gleaming: { gold: 0.40 },
  frenzied: { charge: 0.15 },
};
export const MUTATION_IDS = Object.keys(MUTATIONS);
export const ELITE = { hp: 1.45, atk: 1.25, xp: 1.5, gold: 1.5 };

export const EDITIONS = [null,
  { n: 1, hp: 1,    atk: 1,    need: 1,    xp: 0,    mut: 0,    elite: 0,    dust: 12, slots: 2, boss: 'r08_archivist', bossMut: false },
  { n: 2, hp: 1.12, atk: 1.08, need: 0.80, xp: 0.10, mut: 0.10, elite: 0,    dust: 18, slots: 2, boss: 'r08_archivist_fractured', bossMut: false },
  { n: 3, hp: 1.25, atk: 1.15, need: 0.65, xp: 0.20, mut: 0.15, elite: 0.08, dust: 26, slots: 3, boss: 'r08_archivist_fractured', bossMut: true },
  { n: 4, hp: 1.40, atk: 1.22, need: 0.50, xp: 0.30, mut: 0.20, elite: 0.12, dust: 40, slots: 3, boss: 'r08_archivist_unbound', bossMut: false },
];
export const editionOf = (n) => EDITIONS[Math.min(4, Math.max(1, n))];
export const CHALLENGES = [
  { id: 'chal_cinder', r: 2, e: 'r02_burnedscholar', node: 'r02_f', hp: 1.05, atk: 1.0, tr: { rage30: 0.3 } },
  { id: 'chal_lightning', r: 5, e: 'r05_tempestregent', node: 'r05_f', hp: 1.1, atk: 1.0, tr: { pulse: { every: 11, st: 'shock', m: 0.5 } } },
  { id: 'chal_unbound', r: 8, e: 'r08_archivist_unbound', node: 'r08_f', hp: 1.1, atk: 1.0, tr: {} },
];
export const CHAL_DIFF = [{ hp: 1, atk: 1 }, { hp: 1.25, atk: 1.1 }, { hp: 1.5, atk: 1.2 }];
