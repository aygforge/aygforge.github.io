import { drawFoe, FOES } from '../src/render/foes.js'; import { ENEMY } from '../src/data/enemies.js'; import { sheet } from './png.mjs';
const [, , out, pat, scale = 2, mode = 'pose'] = process.argv, ids = Object.keys(FOES).filter(k => new RegExp(pat).test(k)), c = [];
const P = mode === 'pose' ? [['idle', 0.1], ['move', 0.2], ['attack', 0.4], ['attack', 0.62], ['cast', 0.45], ['hurt', 0.4], ['death', 0.4], ['death', 0.95]] : [['idle', 0.1]];
for (const id of ids) for (const [a, t] of P) c.push(drawFoe(id, a, t, { boss: ENEMY[id] && ENEMY[id].kind !== 'normal' }));
sheet(out, c, mode === 'pose' ? P.length : 5, +scale);
