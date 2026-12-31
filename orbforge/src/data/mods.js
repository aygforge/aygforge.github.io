import { CFG } from '../core/config.js';
// family: crystal, energy, geometry, cycle, fusion, tactic. price class: c(ommon) r(are) s(trategic).
// shape decides the physical body on the board, trig the event, fx the whitelisted handler in sim/physics.js or sim/run.js.
// cap = activations per orb, capCast = per cast, capWave = per wave. T3 adds +1 to cap or capCast (+up where given).
const D = [
  // M01-10 crystals
  ['M01','crystal','c','crystal','hit','crystal',3,{el:'fire',cap:2}], ['M02','crystal','c','crystal','hit','crystal',3,{el:'ice',cap:2}],
  ['M03','crystal','c','crystal','hit','crystal',3,{el:'volt',cap:2}], ['M04','crystal','c','crystal','hit','crystal',3,{el:'nature',cap:2}],
  ['M05','crystal','c','crystal','hit','crystal',3,{el:'earth',cap:2}], ['M06','crystal','c','crystal','hit','crystal',3,{el:'water',cap:2}],
  ['M07','crystal','c','crystal','hit','crystal',3,{el:'light',cap:2}], ['M08','crystal','c','crystal','hit','crystal',3,{el:'shadow',cap:2}],
  ['M09','crystal','r','sensor','hit','secondEl',2,{cap:1}], ['M10','crystal','r','sensor','hit','neutralize',4,{cap:1}],
  // M11-20 energy
  ['M11','energy','c','node','hit','energy',4,{cap:1}], ['M12','energy','r','node','crystal','resonate',2,{cap:3}],
  ['M13','energy','c','node','hit','fastE',3,{cap:1,speed:330}], ['M14','energy','c','node','hit','heavyE',4,{cap:1}],
  ['M15','energy','r','node','metal','metalE',3,{cap:2}], ['M16','energy','c','sensor','hit','slowE',3,{cap:1,speed:240}],
  ['M17','energy','r','chip','launch','batteryE',5,{capWave:1}], ['M18','energy','r','node','hit','overflowE',3,{cap:1,min:18}],
  ['M19','energy','r','chip','launch','bankE',3,{capCast:1}], ['M20','energy','s','chip','crystal','tripleE',5,{cap:1}],
  // M21-30 geometry
  ['M21','geometry','c','vaneL','hit','pushL',170,{cap:3}], ['M22','geometry','c','vaneR','hit','pushR',170,{cap:3}],
  ['M23','geometry','c','bouncer','hit','bounceUp',300,{cap:2}], ['M24','geometry','c','sensor','hit','cushion',0.5,{cap:2}],
  ['M25','geometry','r','field','field','attract',620,{range:62}], ['M26','geometry','r','field','field','repel',620,{range:56}],
  ['M27','geometry','c','ramp','hit','ramp',150,{cap:3}], ['M28','geometry','c','sensor','hit','roller',190,{cap:2}],
  ['M29','geometry','r','gate','hit','gate',1,{cap:1}], ['M30','geometry','c','sensor','hit','brake',240,{cap:3}],
  // M31-40 multiply / cycle
  ['M31','cycle','r','sensor','hit','split',1,{capCast:1,up:3,share:0.4}], ['M32','cycle','s','sensor','hit','mirror',1,{capCast:1,up:3,share:0.5}],
  ['M33','cycle','r','sensor','hit','echoUp',560,{cap:1}], ['M34','cycle','r','sensor','hit','lift',14,{cap:1}],
  ['M35','cycle','r','bouncer','hit','spring',430,{cap:2}], ['M36','cycle','r','sensor','hit','hatch',1,{capCast:1,up:3,share:0.3,delay:0.4}],
  ['M37','cycle','c','chip','split','relayE',2,{capCast:2}], ['M38','cycle','c','chip','portal','sibling',1,{capCast:2}],
  ['M39','cycle','r','chip','return','decantE',3,{capCast:2}], ['M40','cycle','c','chip','rescue','rescueE',2,{capCast:2}],
  // M41-50 fusion
  ['M41','fusion','r','sensor','hit','infuse',3,{el:'fire',cap:1}], ['M42','fusion','r','sensor','hit','infuse',3,{el:'ice',cap:1}],
  ['M43','fusion','r','sensor','hit','infuse',3,{el:'volt',cap:1}], ['M44','fusion','r','sensor','hit','infuse',3,{el:'nature',cap:1}],
  ['M45','fusion','r','sensor','hit','infuse',3,{el:'earth',cap:1}], ['M46','fusion','r','sensor','hit','infuse',3,{el:'water',cap:1}],
  ['M47','fusion','r','sensor','hit','infuse',3,{el:'light',cap:1}], ['M48','fusion','r','sensor','hit','infuse',3,{el:'shadow',cap:1}],
  ['M49','fusion','r','sensor','hit','prismMix',2,{cap:1}], ['M50','fusion','c','sensor','hit','focus',4,{cap:1}],
  // M51-60 tactic / economy
  ['M51','tactic','c','chip','contact','salvage',2,{capCast:2,capWave:4}], ['M52','tactic','r','chip','portal','seal',3,{capWave:2,min:32}],
  ['M53','tactic','c','chip','portal','scout',2,{capWave:3}], ['M54','tactic','r','chip','launch','artisan',2,{}],
  ['M55','tactic','r','chip','portal','keyRole',3,{role:'guard',capCast:2}], ['M56','tactic','r','chip','portal','keyRole',3,{role:'archer',capCast:2}],
  ['M57','tactic','r','chip','portal','keyRole',3,{role:'support',capCast:2}], ['M58','tactic','s','sensor','hit','wildPush',150,{cap:2}],
  ['M59','tactic','s','chip','portal','mergeBeacon',2,{capCast:2}], ['M60','tactic','s','chip','capNear','overload',5,{capCast:1,min:12}]
];
export const modCaps = (def, tier) => { const up = tier === 3 ? def.params.up || 1 : 0; return { orb: def.cap ? def.cap + up : 0, cast: def.capCast ? def.capCast + (def.cap ? 0 : up) : 0 }; };
export const FAMILIES = ['crystal', 'energy', 'geometry', 'cycle', 'fusion', 'tactic'];
export const FAMILY_C = { crystal: '#86D8F7', energy: '#39D5D1', geometry: '#C6A15B', cycle: '#77C455', fusion: '#E07FB0', tactic: '#E6B450' };
export const MOD_FX = ['crystal','secondEl','neutralize','energy','resonate','fastE','heavyE','metalE','slowE','batteryE','overflowE','bankE','tripleE','pushL','pushR','bounceUp','cushion','attract','repel','ramp','roller','gate','brake','split','mirror','echoUp','lift','spring','hatch','relayE','sibling','decantE','rescueE','infuse','prismMix','focus','salvage','seal','scout','artisan','keyRole','wildPush','mergeBeacon','overload'];
const START = new Set(['M01','M02','M03','M04','M05','M06','M07','M08','M11','M13','M14','M17','M21','M22','M23','M27','M31','M33','M34','M50','M51','M55','M56','M57']);
const UNLOCK = {
  wave3: ['M12','M24'], wave6: ['M18','M28','M36','M53'], wave10: ['M25','M30','M37','M52'], wave15: ['M19','M29','M38'], wave20: ['M20','M35','M60'],
  star3: ['M09','M49','M59'], star4: ['M32','M39'], boss1: ['M15','M16','M40'], boss3: ['M26','M54'], boss5: ['M10','M58'],
  units10: ['M41','M42','M43','M44'], units20: ['M45','M46','M47','M48']
};
const unlockOf = {}; for (const k in UNLOCK) for (const id of UNLOCK[k]) unlockOf[id] = k;
// integer-like effects round; physical pushes keep the raw multiplier
export function tierValue(def, tier) {
  const raw = def.v * CFG.tierMul[tier - 1];
  if (def.v < 1) return Math.round(def.v / CFG.tierMul[tier - 1] * 100) / 100; // cushion: smaller is stronger
  if (def.fx === 'brake') return Math.round(def.v / CFG.tierMul[tier - 1]);
  if (def.v >= 14) return Math.round(raw);
  return Math.round(raw + 0.2);
}
export const MODS = D.map(([id, fam, cls, shape, trig, fx, v, o]) => Object.freeze({
  id, fam, cls, price: CFG.eco.modPrice[cls], shape, trig, fx, v, cap: o.cap || 0, capCast: o.capCast || 0, capWave: o.capWave || 0, params: Object.freeze(o),
  tiers: [1, 2, 3].map(t => { const d = { v, fx }; return tierValue(d, t); }),
  assetId: 'mod/' + id, nameKey: 'm.' + id + '.n', descKey: 'm.' + id + '.d', unlock: START.has(id) ? null : unlockOf[id]
}));
export const MOD_BY_ID = Object.fromEntries(MODS.map(m => [m.id, m]));
export const isMetal = m => m.fam === 'energy' || m.fam === 'geometry';
