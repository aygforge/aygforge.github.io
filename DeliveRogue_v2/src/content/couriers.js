export const COURIERS = [
  { id: 'rookie', hp: 110, speed: 112, passive: { xp: .10 }, active: 'express', unlock: 0 },
  { id: 'dash', hp: 90, speed: 112, passive: { speed: .20 }, active: 'blink', unlock: 6 },
  { id: 'atlas', hp: 118, speed: 105, passive: { hp: .30 }, active: 'bulwark', unlock: 12 },
  { id: 'ghost', hp: 95, speed: 116, passive: { crit: .10 }, active: 'vanish', unlock: 24 },
  { id: 'spark', hp: 105, speed: 108, passive: { area: .20 }, active: 'emp', unlock: 36 },
  { id: 'blitz', hp: 100, speed: 115, passive: { aps: .15 }, active: 'overdrive', unlock: 48 },
];
// style: projectile behaviour family; proj=true means projectile-only skills are legal.
export const WEAPONS = [
  { id: 'cans', dmg: 14.5, aps: 1.6, range: 220, spd: 330, proj: true, tag: 'power', unlock: 0, evo: 'WV01' },
  { id: 'pizza', dmg: 15, aps: 1.35, range: 195, spd: 320, proj: true, tag: 'blade', unlock: 3, evo: 'WV02' },
  { id: 'hot_sauce', dmg: 11.3, aps: 1.65, range: 205, spd: 330, proj: true, tag: 'pyro', unlock: 6, evo: 'WV03' },
  { id: 'soda', dmg: 24, aps: .9, range: 200, spd: 230, proj: true, aoe: 38, tag: 'pyro', unlock: 9, evo: 'WV04' },
  { id: 'baguette', dmg: 32, aps: 1.28, range: 70, spd: 0, proj: false, tag: 'assassin', unlock: 12, evo: 'WV05' },
  { id: 'spice', dmg: 9.5, aps: 1.35, range: 170, spd: 310, proj: true, tag: 'pyro', unlock: 18, evo: 'WV06' },
  { id: 'electric', dmg: 16.5, aps: 1.25, range: 190, spd: 460, proj: true, tag: 'storm', unlock: 24, evo: 'WV07' },
  { id: 'drone', dmg: 12, aps: 1.65, range: 205, spd: 380, proj: true, tag: 'commander', unlock: 36, evo: 'WV08' },
];
export const BAGS = [
  { id: 'standard', fx: { hp: .02, dmg: .02 } }, { id: 'thermal', fx: { fireDR: .10 } }, { id: 'cooler', fx: { slowDur: .15 } }, { id: 'light', fx: { speed: .08 } },
  { id: 'armored', fx: { dr: .08 } }, { id: 'tech', fx: { compDmg: .10, elecDmg: .10 } }, { id: 'medic', fx: { heal: .12 } }, { id: 'cargo', fx: { pickup: .20 } },
];
export const SKINS = COURIERS.flatMap(c => [0, 1, 2].map(n => ({ id: c.id + '_' + n, courier: c.id, n, level: [1, 10, 25][n] })));
export const courier = id => COURIERS.find(c => c.id === id);
export const weapon = id => WEAPONS.find(c => c.id === id);
export const bag = id => BAGS.find(c => c.id === id);
