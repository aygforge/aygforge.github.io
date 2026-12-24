// Ravenbridge, the town at the start of the road: who stands where and what they do. x is a scene coordinate.
export const TOWN_W = 1240, TOWN_START = 722;
export const NPCS = [
  { id: 'sage', x: 104, does: 'skills' },
  { id: 'inn', x: 262, does: 'inn' },
  { id: 'mayor', x: 420, does: 'quests' },
  { id: 'alch', x: 640, does: 'potions' },
  { id: 'smith', x: 802, does: 'weapons', gear: ['blade', 'bow', 'staff', 'shield'] },
  { id: 'tailor', x: 952, does: 'armor', gear: ['head', 'body', 'legs', 'boots', 'focus', 'charm', 'ring'] },
  { id: 'peddler', x: 1072, does: 'rare', after: 'r01_f' },
  { id: 'scout', x: 1180, does: 'study' },
];
export const NPC = {}; for (const n of NPCS) NPC[n.id] = n;
