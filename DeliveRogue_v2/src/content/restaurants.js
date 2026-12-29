// Ten restaurants. hazards: [primary, secondary]; fire: whether fire-type damage exists there.
export const RESTAURANTS = [
  ['r01', 'burger', ['grill', 'oil'], true], ['r02', 'pizza', ['flame', 'belt'], true],
  ['r03', 'coffee', ['steam', 'boost'], false], ['r04', 'sushi', ['belt', 'wet'], false],
  ['r05', 'kebab', ['ember', 'skewer'], true], ['r06', 'frozen', ['ice', 'freeze'], false],
  ['r07', 'bakery', ['powder', 'dough'], false], ['r08', 'taco', ['salsa', 'whirl'], true],
  ['r09', 'wok', ['steam', 'heat'], true], ['r10', 'mega', ['laser', 'belt'], true],
].map(([id, key, hazards, fire], i) => ({ id, key, index: i + 1, hazards, fire }));
export const LAYOUT_KINDS = ['salon', 'kitchen', 'storage', 'boss'];
export const WAVES_BY_LOCAL = [6, 6, 7, 7, 8, 8, 8, 9, 9, 10, 10, 12];
const LAYOUT_BY_LOCAL = [0, 1, 2, 0, 1, 3, 2, 0, 1, 2, 0, 3];
// Each local episode has an explicit, visible twist that the wave director applies.
export const TWIST_BY_LOCAL = ['warmup', 'hazard', 'newcomer', 'crossfire', 'elite', 'miniboss', 'support', 'hazard2', 'crowd', 'summon', 'allin', 'boss'];
export const EPISODES = [];
for (const r of RESTAURANTS) for (let l = 1; l <= 12; l++) {
  const g = (r.index - 1) * 12 + l;
  EPISODES.push({ id: 'ep' + String(g).padStart(3, '0'), global: g, local: l, restaurant: r.id, r: r.index, waveCount: WAVES_BY_LOCAL[l - 1], layout: LAYOUT_BY_LOCAL[l - 1], twist: TWIST_BY_LOCAL[l - 1], boss: l === 6 ? 'mini' : l === 12 ? 'main' : null });
}
export const restaurantById = id => RESTAURANTS.find(r => r.id === id);
export const episode = g => EPISODES[g - 1];
