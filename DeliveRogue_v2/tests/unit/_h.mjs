import { Sim, DT } from '../../src/combat/sim.js'; import { newSave } from '../../src/save/save.js';
export { Sim, DT, newSave };
export const S0 = { mx: 0, my: 0 }, mv = (x, y) => ({ mx: x, my: y });
// an arena with no scheduled enemies: tests place exactly what they need
export function sim(o = {}) { const s = new Sim({ r: 1, local: 1, waves: 3, kind: 0, seed: 5, courier: 'rookie', weapon: 'cans', bag: 'standard', quick: 1, ...o }); if (!o.live) { run(s, .3); s.plan.groups = [{ t: 1e9, ids: ['r01_chaser'] }]; s.gi = 0; s.queue.length = 0; s.enemies.length = 0; s.zones.length = 0; s.hz.length = 0; s.player.x = 180; s.player.y = 300; s.grid.fill(0); for (let i = 0; i < 15; i++) { s.grid[i] = s.grid[15 + i] = s.grid[21 * 15 + i] = 1; } } return s; }
export function run(s, sec, inp = S0, each) { for (let i = 0; i < Math.round(sec * 60); i++) { s.step(typeof inp === 'function' ? inp(i) : inp); each && each(s, i); } return s; }
export function dummy(s, x, y, o = {}) { const e = s.spawn(o.id || 'r01_tank', { x, y }, { spawnT: 0 }); s.step(S0); Object.assign(e, { hp: 1e7, maxHp: 1e7, speed: 0, x, y, ...o }); e.cd = 1e9; return e; }
export const give = (s, sk) => { Object.assign(s.skills, sk); s.recalc(); return s; };
