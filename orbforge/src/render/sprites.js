// Turns the state of a fighter into one ready sprite frame. Movement is cut into a few key poses per second,
// so every pose is drawn once, looks deliberate and costs nothing afterwards.
import { ENEMY_BY_ID } from '../data/enemies.js';
import { compose, frame, hasFrame } from './rig.js';
import { unitParts, unitPose } from './units.js';
import { enemyParts, enemyPose } from './foes.js';
export const K_UNIT = 0.54;
export const K_BOSS = 0.56; // pixels per drawing unit
const TAU = Math.PI * 2, IDLE = 8, WALK = 8, ACT = 10, STUN = 6;
const DIV = { grunt: 8, brute: 8, shooter: 8, beast: 9, bug: 5, shroom: 10, tower: 9 }, FLY = { robe: 1, totem: 1, ghost: 1, drone: 1, bird: 1 }; // stride length per body plan
const loop = (v, n) => ((Math.floor(v * n) % n) + n) % n;
const partsU = new Map(), partsE = new Map();
const pu = (key, star) => { const k = key + star; let p = partsU.get(k); if (!p) { partsU.set(k, p = unitParts(key, star)); if (partsU.size > 70) partsU.delete(partsU.keys().next().value); } return p; };
const pe = (id, ph) => { const k = id + ph; let p = partsE.get(k); if (!p) { partsE.set(k, p = enemyParts(id, ph)); if (partsE.size > 40) partsE.delete(partsE.keys().next().value); } return p; };
// step = [name of the pose, index, time, act, walk]
function stepU(anim, t, act, walk) {
  if (anim === 'walk' || anim === 'run') { const T = TAU * (anim === 'run' ? 11 : 8.5), i = loop(walk / T, WALK); return [anim, i, 0, -1, (i + 0.5) * T / WALK]; } if ((anim === 'atk' || anim === 'skill') && act >= 0) { const i = Math.min(ACT - 1, Math.floor(act * ACT)); return [anim, i, 0.4, (i + 0.5) / ACT, 0]; }
  if (anim === 'stun') { const T = TAU / 9, i = loop(t / T, STUN); return ['stun', i, i * T / STUN, -1, 0]; } const T = TAU / 2.3, i = loop(t / T, IDLE); return ['idle', i, i * T / IDLE, -1, 0];
}
function stepE(d, ph, anim, t, act, walk) {
  const boss = d.tier === 'boss', plan = d.plan; if ((anim === 'atk' || anim === 'skill') && act >= 0) { const n = boss ? 12 : ACT, i = Math.min(n - 1, Math.floor(act * n)); return [anim, i, 0.4, (i + 0.5) / n, 0]; } if (anim === 'stun') { const T = TAU / 9, i = loop(t / T, STUN); return ['stun', i, i * T / STUN, -1, 0]; }
  const mv = anim === 'walk' || anim === 'run'; if (boss) { const B = mv ? TAU * (d.id === 'B05' ? 11 : 14) : 0; if (mv && d.id !== 'B05') { const i = loop(walk / B, 12); return ['walk', i, (i + 0.5) * TAU / 1.7 / 12, -1, (i + 0.5) * B / 12]; } const T = mv ? TAU / 1.7 : TAU / 0.85, n = mv ? 16 : 48, i = loop(t / T, n); return [mv ? 'walk' : 'idle', i, i * T / n, -1, mv ? i * B / n : 0]; }
  if (mv && !FLY[plan]) { const T = TAU * (DIV[plan] || 8), i = loop(walk / T, WALK); return ['walk', i, 0, -1, (i + 0.5) * T / WALK]; } const T = TAU / 2.4, n = plan === 'bird' || plan === 'drone' ? 16 : IDLE, i = loop(t / T, n); return [mv ? 'walk' : 'idle', i, i * T / n, -1, 0]; void ph;
}
const fallen = (R, f, dir) => { if (f) { R.r = (R.r || 0) + dir * [0, 0.3, 0.75, 1.15, 1.35][f]; R.sy *= 1 - f * 0.06; } return R; };
export function unitFrame(key, star, anim, t, act, walk, face = 1, fall = 0) { const s = stepU(anim, t, act, walk); return frame(`${key}|${star}|${s[0]}|${s[1]}|${face}|${fall}`, () => compose(pu(key, star), fallen(unitPose(key.split(':')[0], s[0], s[2], s[3], s[4], star, face), fall, -face), K_UNIT)); }
export function enemyFrame(id, ph, anim, t, act, walk, face = -1, fall = 0) { const d = ENEMY_BY_ID[id], boss = d.tier === 'boss', s = stepE(d, ph, anim, t, act, walk); return frame(`${id}|${ph}|${s[0]}|${s[1]}|${face}|${fall}`, () => { const R = enemyPose(id, s[0], s[2], s[3], s[4], ph); if (face > 0 && !boss) R.sx = -Math.abs(R.sx); return compose(pe(id, ph), fallen(R, boss ? fall * 0.2 : fall, 1), boss ? K_BOSS : K_UNIT); }); }
// still picture at any size (icons, cards)
export const unitPix = (key, star, K, face = -1, i = 1) => compose(pu(key, star), unitPose(key.split(':')[0], 'idle', i * TAU / 2.3 / IDLE, -1, 0, star, face), K);
export const enemyPix = (id, ph, K) => { const p = enemyPose(id, 'idle', 0.4, -1, 0, ph); if (ENEMY_BY_ID[id].tier !== 'boss') p.sx = p.sy = 1; return compose(pe(id, ph), p, K); };
// jobs that paint the frames of a coming fight ahead of time
export function warmUnit(key, star) { const L = []; for (const [a, n] of [['idle', IDLE], ['atk', ACT], ['walk', WALK], ['skill', ACT]]) for (let i = 0; i < n; i++) L.push(() => unitFrame(key, star, a, (i + 0.5) * TAU / 2.3 / IDLE, a === 'atk' || a === 'skill' ? (i + 0.5) / ACT : -1, (i + 0.5) * TAU * 8.5 / WALK, 1)); return L; }
export function warmEnemy(id, ph = 1) { const d = ENEMY_BY_ID[id], boss = d.tier === 'boss', L = [], W = TAU * (boss ? d.id === 'B05' ? 11 : 14 : DIV[d.plan] || 8); for (let i = 0; i < (boss ? 16 : 8); i++) L.push(() => enemyFrame(id, ph, 'walk', (i + 0.5) * TAU / (boss ? 1.7 : 2.4) / (boss ? 16 : 8), -1, (i + 0.5) * W / (boss ? 12 : 8))); for (let i = 0; i < (boss ? 12 : ACT); i++) L.push(() => enemyFrame(id, ph, 'atk', 0, (i + 0.5) / (boss ? 12 : ACT), 0)); if (boss) for (let i = 0; i < 48; i++) L.push(() => enemyFrame(id, ph, 'idle', (i + 0.5) * TAU / 0.85 / 48, -1, 0)); return L; }
export { hasFrame };
