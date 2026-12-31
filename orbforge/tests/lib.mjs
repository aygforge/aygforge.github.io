import { makeAgg } from '../src/sim/synergy.js'; import { FORGES } from '../src/data/forges.js'; import { newRun } from '../src/sim/run.js'; import { PASSIVES } from '../src/data/passives.js';
export const env = o => ({ forge: 'F01', mods: new Array(8).fill(null), slotsOpen: 8, affinity: 'fire', focusRole: 'warrior', biomeEls: ['nature', 'earth'], agg: makeAgg(o && o.passives || {}), owned: new Set(), leastRole: 'support', firstOfWave: false, firstPortal: false, freeNormal: false, bank: 0, waveUse: {}, allow3: false, artisanReady: false, bonusE: 0, levelE: 0, ...o });
export const slots = (...ids) => { const a = new Array(8).fill(null); ids.forEach((x, i) => { if (x) a[i] = Array.isArray(x) ? { id: x[0], tier: x[1] } : { id: x, tier: 1 }; }); return a; };
export const forges = FORGES.map(f => f.id);
export const pid = fx => PASSIVES.find(p => p.fx === fx).id;
export const campaign = (o = {}) => newRun({ seed: 11, mode: 'campaign', ...o });
export const outcome = c => c.results.map(r => [r.portal, r.role, r.el, r.E, r.units, r.why]);
export const sum = (a, f) => a.reduce((x, y) => x + f(y), 0);
