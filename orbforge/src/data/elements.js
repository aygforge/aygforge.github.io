export const ELEMENTS = ['fire', 'ice', 'volt', 'nature', 'earth', 'water', 'light', 'shadow'];
export const ROLES = ['guard', 'warrior', 'archer', 'mage', 'assassin', 'support'];
export const EL_INDEX = Object.fromEntries(ELEMENTS.map((e, i) => [e, i]));
// status: what an attack of this element leaves on an enemy
export const EL = {
  fire:   { c: '#FF7A3C', d: '#8E2F14', l: '#FFC48A', status: 'burn' },
  ice:    { c: '#86D8F7', d: '#2C6286', l: '#E2F8FF', status: 'chill' },
  volt:   { c: '#F2CF3B', d: '#7C5E10', l: '#FFF3A8', status: 'shock' },
  nature: { c: '#77C455', d: '#2C5F2A', l: '#C8F0A2', status: 'poison' },
  earth:  { c: '#BC8650', d: '#5C3B1E', l: '#EBC79A', status: 'fracture' },
  water:  { c: '#3E8EF5', d: '#173F86', l: '#A5D0FF', status: 'wet' },
  light:  { c: '#FFE9A6', d: '#9A7A34', l: '#FFFDF0', status: 'lightmark' },
  shadow: { c: '#B45CC9', d: '#4A1F63', l: '#E5B0F2', status: 'curse' }
};
export const ROLE = {
  guard:    { c: '#7FA8C9', front: true,  skill: 'bulwark',  cd: 8 },
  warrior:  { c: '#D98B5F', front: true,  skill: 'cleave',   cd: 6 },
  archer:   { c: '#9CC27A', front: false, skill: 'aimshot',  cd: 5 },
  mage:     { c: '#8F9BE8', front: false, skill: 'burst',    cd: 6 },
  assassin: { c: '#C77FB0', front: true,  skill: 'leap',     cd: 7 },
  support:  { c: '#6FCDBB', front: false, skill: 'mend',     cd: 4.5 }
};
// cumulative element thresholds, plain role thresholds (GDD 8)
export const EL_STEPS = [2, 4, 6];
export const ROLE_STEPS = [2, 4];
export const EL_SYN = {
  fire:   [{ k: 'elDmg', v: 10 }, { k: 'burnDur', v: 1 }, { k: 'pulseFire', v: 8 }],
  ice:    [{ k: 'chillSlow', v: 5 }, { k: 'freezeMeter', v: 15 }, { k: 'pulseIce', v: 12 }],
  volt:   [{ k: 'haste', v: 8 }, { k: 'chain', v: 1 }, { k: 'pulseVolt', v: 10 }],
  nature: [{ k: 'heal', v: 8 }, { k: 'poisonDur', v: 1 }, { k: 'pulseNature', v: 15 }],
  earth:  [{ k: 'armor', v: 5 }, { k: 'startShield', v: 12 }, { k: 'pulseEarth', v: 12 }],
  water:  [{ k: 'heal', v: 10 }, { k: 'waveCleanse', v: 1 }, { k: 'pulseWater', v: 12 }],
  light:  [{ k: 'startShield', v: 8 }, { k: 'dmg', v: 5 }, { k: 'pulseLight', v: 15 }],
  shadow: [{ k: 'leech', v: 5 }, { k: 'curseAmp', v: 5 }, { k: 'pulseShadow', v: 12 }]
};
export const ROLE_SYN = {
  guard:    { k: 'guardHp', v: [8, 15] },
  warrior:  { k: 'warriorAtk', v: [7, 12] },
  archer:   { k: 'archerCrit', v: [5, 10] },
  mage:     { k: 'mageCdr', v: [5, 10] },
  assassin: { k: 'assassinFirst', v: [8, 15] },
  support:  { k: 'supportHeal', v: [8, 14] }
};
// order is the resolution priority (GDD 8)
export const REACTIONS = ['conduct', 'shatter', 'wildfire', 'deepfreeze', 'sunburst', 'decay', 'steam', 'eclipse'];
export const REACT_PAIR = {
  conduct: ['wet', 'shock'], shatter: ['chill', 'fracture'], wildfire: ['poison', 'burn'], deepfreeze: ['wet', 'chill'],
  sunburst: ['lightmark', 'burn'], decay: ['curse', 'poison'], steam: ['burn', 'wet'], eclipse: ['lightmark', 'curse']
};
