// 80 run skills. vals = numbers shown in the tooltip, one row per placeholder, three ranks each.
// fx = derived-stat keys fed by the matching vals row (percent, '-' prefix negates).
// need = predicate name for contextual eligibility; proj = needs a projectile weapon.
const T = [];
const S = (id, rar, tags, vals, o = {}) => T.push({ id, cat: id[0], rar, tags: tags ? tags.split(' ') : [], vals, max: 3, ...o });
S('A01', 'C', 'power', [[8, 16, 24]], { fx: ['dmg'] });
S('A02', 'C', 'storm rapid', [[8, 16, 24]], { fx: ['aps'] });
S('A03', 'U', 'multi', [[35, 45, 55]]);
S('A04', 'U', 'assassin', [[5, 10, 15]], { fx: ['crit'] });
S('A05', 'R', 'assassin', [[15, 30, 45]], { fx: ['critMult'] });
S('A06', 'R', 'assassin power', [[10, 20, 30]]);
S('A07', 'R', 'assassin', [[20, 35, 50]]);
S('A08', 'E', 'assassin', [[15, 25, 35]]);
S('A09', 'E', 'power', [[6, 5, 4]]);
S('A10', 'L', 'assassin rapid', [[8, 12, 16]]);
S('B01', 'U', 'storm', [[1, 2, 3]], { proj: 1, not: ['soda'] });
S('B02', 'U', 'blade', [[1, 2, 3]], { proj: 1, not: ['soda'] });
S('B03', 'C', 'power', [[10, 20, 30]], { fx: ['range'] });
S('B04', 'C', 'rapid', [[12, 24, 36]], { fx: ['projSpeed'], proj: 1 });
S('B05', 'R', 'pyro', [[12, 24, 36]], { fx: ['area'] });
S('B06', 'R', 'multi', [[20, 30, 40]]);
S('B07', 'E', 'blade', [[1, 2, 3]], { proj: 1 });
S('B08', 'R', 'blade', [[30, 40, 50]], { proj: 1, not: ['soda'] });
S('B09', 'E', 'storm multi', [[10, 15, 20]]);
S('B10', 'U', 'assassin power', [[15, 30, 45]]);
S('E01', 'U', 'pyro', [[4, 7, 10]]);
S('E02', 'C', 'frost', [[8, 16, 24]]);
S('E03', 'R', 'storm', [[1, 2, 3]]);
S('E04', 'U', 'pyro', [[3, 5, 7]]);
S('E05', 'R', 'frost assassin', [[8, 16, 24]], { need: 'slow' });
S('E06', 'R', 'pyro', [[1, 2, 3]], { need: 'dot' });
S('E07', 'E', 'pyro frost', [[20, 30, 40]], { need: 'burnslow' });
S('E08', 'E', 'storm', [[5, 4, 3]], { need: 'shock' });
S('E09', 'R', 'pyro', [[2, 3, 4]], { need: 'poison' });
S('E10', 'L', 'pyro storm frost', [[8, 12, 16]], { need: 'elem' });
S('D01', 'C', 'fortress', [[8, 16, 24]], { fx: ['hp'] });
S('D02', 'C', 'fortress', [[4, 8, 12]], { fx: ['dr'] });
S('D03', 'U', 'fortress', [[26, 22, 18]]);
S('D04', 'R', 'life', [[1.5, 3, 4.5]], { fx: ['lifesteal'] });
S('D05', 'U', 'life', [[3, 5, 7]]);
S('D06', 'E', 'life', [[8, 12, 16]]);
S('D07', 'C', 'fortress', [[15, 30, 45]], { fx: ['staggerRes'] });
S('D08', 'R', 'fortress', [[50, 70, 90]], { need: 'shield' });
S('D09', 'E', 'fortress', [[40, 60, 80]]);
S('D10', 'L', 'life', [[15, 25, 35]]);
S('M01', 'C', 'speed', [[6, 12, 18]], { fx: ['speed'] });
S('M02', 'U', 'speed', [[5, 10, 15]]);
S('M03', 'R', 'speed', [[52, 64, 76]]);
S('M04', 'U', 'speed', [[15, 30, 45]], { fx: ['slowRes'] });
S('M05', 'R', 'speed', [[8, 12, 16]]);
S('M06', 'C', 'pickup', [[15, 30, 45]], { fx: ['pickup'] });
S('M07', 'R', 'speed', [[15, 25, 35]], { fx: ['turn'] });
S('M08', 'E', 'speed', [[30, 45, 60]]);
S('M09', 'U', 'speed fortress', [[.06, .12, .18]]);
S('M10', 'E', 'speed', [[15, 25, 35]]);
S('H01', 'U', 'commander', [[20, 30, 40]]);
S('H02', 'U', 'commander', [[1, 2, 3]]);
S('H03', 'R', 'commander', [[2.5, 2, 1.6]]);
S('H04', 'R', 'commander life', [[20, 17, 14]]);
S('H05', 'C', 'commander', [[8, 16, 24]], { fx: ['compDmg'], need: 'comp' });
S('H06', 'U', 'commander', [[10, 20, 30]], { fx: ['compRange'], need: 'comp' });
S('H07', 'C', 'pickup', [[10, 20, 30]], { fx: ['pickup'] });
S('H08', 'E', 'commander', [[0, 10, 20]]);
S('H09', 'R', 'commander fortress', [[15, 12, 9]]);
S('H10', 'L', 'commander', [[8, 12, 16]], { need: 'comp' });
S('P01', 'C', 'power', [[4, 8, 12]]);
S('P02', 'C', 'fortress', [[8, 16, 24]], { fx: ['fireDR'], need: 'fire' });
S('P03', 'U', 'frost', [[10, 20, 30]], { fx: ['slowDur'], need: 'slow' });
S('P04', 'C', 'tips', [[5, 10, 15]], { fx: ['tips'] });
S('P05', 'U', 'charge', [[10, 20, 30]], { fx: ['charge'] });
S('P06', 'U', 'fortress', [[10, 20, 30]], { fx: ['dotRes'], need: 'fire' });
S('P07', 'R', 'fortress power', [[6, 12, 18]], { need: 'shield' });
S('P08', 'R', 'fortress', [[3, 5, 7]]);
S('P09', 'E', 'charge power', [[10, 15, 20]]);
S('P10', 'L', 'tips', [[5, 7, 10]]);
S('X01', 'U', 'tips', [[10, 20, 30], [4, 7, 10]], { fx: ['tips', '-dr'] });
S('X02', 'E', 'power', [[15, 25, 35], [8, 14, 20]], { fx: ['dmg', '-hp'] });
S('X03', 'R', 'rapid', [[10, 16, 22], [5, 8, 11]], { fx: ['aps', '-speed'] });
S('X04', 'R', 'power', [[12, 20, 28]]);
S('X05', 'U', 'luck', [[2, 4, 6]]);
S('X06', 'C', 'life', [[6, 10, 14]]);
S('X07', 'E', 'pyro', [[10, 20, 30], [5, 8, 11]], { fx: ['area', '-dmg'] });
S('X08', 'R', 'assassin', [[8, 15, 22]]);
S('X09', 'E', 'tips', [[8, 12, 16]], { need: 'contract' });
S('X10', 'L', 'tips', [[10, 20, 30]]);
export const SKILLS = T;
export const SKILL = Object.fromEntries(T.map(s => [s.id, s]));
export const RARITY_WEIGHT = { C: 50, U: 27, R: 15, E: 7, L: 1 };
export const val = (id, rank, row = 0) => rank > 0 ? SKILL[id].vals[row][rank - 1] : 0;

const R = (id, a, b, weapon) => ({ id, a, b, weapon: weapon || null });
export const RECIPES = [
  R('EV01', 'E01', 'B05'), R('EV02', 'E03', 'B01'), R('EV03', 'M02', 'M03'), R('EV04', 'D03', 'D04'),
  R('EV05', 'A03', 'B06'), R('EV06', 'B02', 'B08'), R('EV07', 'E02', 'E05'), R('EV08', 'E04', 'E09'),
  R('EV09', 'E07', 'E10'), R('EV10', 'A04', 'A05'), R('EV11', 'A06', 'A07'), R('EV12', 'H01', 'H05'),
  R('EV13', 'H02', 'H09'), R('EV14', 'M05', 'M09'), R('EV15', 'P05', 'P09'), R('EV16', 'D02', 'D08'),
  R('WV01', 'A02', 'A03', 'cans'), R('WV02', 'B08', 'B02', 'pizza'), R('WV03', 'E01', 'E06', 'hot_sauce'), R('WV04', 'B05', 'B09', 'soda'),
  R('WV05', 'A01', 'B10', 'baguette'), R('WV06', 'B06', 'E04', 'spice'), R('WV07', 'E03', 'E08', 'electric'), R('WV08', 'H05', 'H08', 'drone'),
];
export const RECIPE = Object.fromEntries(RECIPES.map(r => [r.id, r]));
export const MASTERIES = [
  { id: 'pyromancer', tag: 'pyro', stat: 'dotDmg', v: [.10, .15] }, { id: 'stormbringer', tag: 'storm', stat: 'chainDmg', v: [.10, .15] },
  { id: 'fortress', tag: 'fortress', stat: 'shieldCap', v: [.10, .15] }, { id: 'speedrunner', tag: 'speed', stat: 'speed', v: [.05, .08] },
  { id: 'commander', tag: 'commander', stat: 'compDmg', v: [.10, .15] }, { id: 'assassin', tag: 'assassin', stat: 'crit', v: [.05, .08] },
];
