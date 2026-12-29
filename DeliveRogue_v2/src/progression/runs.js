// Turns a mode selection into a simulation config. waveInfo closures are rebuilt from plain data so checkpoints stay serialisable.
import { episode, RESTAURANTS } from '../content/restaurants.js';
import { MINIS, MAINS } from '../content/enemies.js';
import { MODES } from '../content/meta.js';
import { permStats, equippedWeapon, equippedBag, acad } from './economy.js';
import { COURIERS, WEAPONS, BAGS } from '../content/couriers.js';
import { emptyStats } from '../combat/stats.js';
import { Rng, hash } from '../core/rng.js';
const rid = r => 'r' + String(r).padStart(2, '0');
export const modeUnlocked = (s, id) => s.maxEp >= MODES.find(m => m.id === id).unlock;
export const openRestaurants = s => Math.min(10, Math.floor(s.maxEp / 12) + 1);
export function waveInfoFor(m) { // m: plain description stored in cfg.modeData
  if (!m) return null;
  if (m.type === 'endless') return n => { const block = Math.floor((n - 1) / 5), r = (m.start - 1 + block) % m.open + 1, boss = n % 10 === 0 ? rid(r) + (n % 20 === 0 ? '_boss' : '_mini') : null; return { r, local: Math.min(12, 3 + Math.floor(n / 2)), wave: Math.min(n, 14), waves: Infinity, boss, kind: boss ? 3 : block % 3, hpMul: 1 + Math.max(0, n - 10) * .04, dmgMul: 1 + Math.max(0, n - 10) * .02, eliteEvery: 4 }; };
  if (m.type === 'rush') return n => ({ r: m.r, local: Math.min(11, 2 + n), wave: Math.min(n, 10), waves: Infinity, boss: null, kind: n % 3, eliteEvery: 3, twist: 'crowd' });
  if (m.type === 'bossrush') return n => { const b = m.bosses[n - 1], r = +b.slice(1, 3); return { r, local: b.endsWith('_boss') ? 12 : 6, wave: 4, waves: m.bosses.length, boss: b, kind: 3 }; };
  if (m.type === 'nightmare') return n => ({ r: m.r, local: Math.min(12, 6 + Math.floor(n / 2)), wave: n + 1, waves: 10, boss: n === 10 ? rid(m.r) + '_boss' : n === 5 ? rid(m.r) + '_mini' : null, kind: n === 5 || n === 10 ? 3 : n % 3, eliteEvery: 2 });
  if (m.type === 'daily') return n => ({ r: m.r, local: Math.min(12, 4 + n), wave: n, waves: 8, boss: n === 8 ? rid(m.r) + '_mini' : null, kind: n === 8 ? 3 : n % 3, twist: m.twist, eliteEvery: 3 });
  return null;
}
export function buildRun(s, { mode, ep = 1, contract = null, seed, r = 1, day = 0, runId }) {
  const base = { mode, seed, runId, courier: s.courier, skin: s.couriers[s.courier].skin, weapon: equippedWeapon(s), bag: equippedBag(s), perm: permStats(s), contract, canRevive: true, preview: acad(s).preview > 0 };
  if (mode === 'campaign') { const e = episode(ep); return { ...base, ep, r: e.r, local: e.local, waves: e.waveCount, twist: e.twist, boss: e.boss, kind: e.layout }; }
  const open = openRestaurants(s);
  if (mode === 'endless') { const m = { type: 'endless', start: 1 + seed % open, open }; return { ...base, contract: null, r: m.start, local: 3, waves: Infinity, modeData: m, waveInfo: waveInfoFor(m) }; }
  if (mode === 'rush') { const m = { type: 'rush', r: 1 + seed % open }; return { ...base, contract: null, r: m.r, local: 3, waves: Infinity, timer: 180, intervalMul: .7, modeData: m, waveInfo: waveInfoFor(m) }; }
  if (mode === 'bossrush') { const bosses = [...MINIS, ...MAINS].filter(b => s.bossWins[b.id]).sort((a, b) => a.id.slice(1, 3) - b.id.slice(1, 3) || (a.kind === 'main') - (b.kind === 'main')).map(b => b.id), m = { type: 'bossrush', bosses }; return { ...base, contract: null, r: +bosses[0].slice(1, 3), local: 6, waves: bosses.length, waveHeal: .25, modeData: m, waveInfo: waveInfoFor(m) }; }
  if (mode === 'nightmare') { const m = { type: 'nightmare', r }; return { ...base, contract: null, r, local: 6, waves: 10, hpMul: 1.35, dmgMul: 1.25, budgetMul: 1.2, fast: 1.25, teleMul: .85, hazardRate: 1.4, modeData: m, waveInfo: waveInfoFor(m) }; }
  if (mode === 'daily') { // preset, identical loadout for every player on the same local date and rule version
    const g = new Rng(hash('daily', day, 1)), dr = g.int(3) + 1, cid = g.pick(COURIERS).id, m = { type: 'daily', r: dr, twist: g.pick(['crowd', 'crossfire', 'elite']) }; const perm = emptyStats(); perm.dmg = .25; perm.hp = .20;
    return { ...base, contract: null, seed: hash('dailyseed', day), day, courier: cid, skin: 0, weapon: g.pick(WEAPONS).id, bag: g.pick(BAGS).id, perm, r: dr, local: 5, waves: 8, modeData: m, waveInfo: waveInfoFor(m) };
  }
  throw new Error('mode ' + mode);
}
export { RESTAURANTS };
