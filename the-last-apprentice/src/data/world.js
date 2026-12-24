export const REGIONS = [
  { id: 'r1', n: 1, lv: [1, 8],   mat: 'mat_road_herbs' },
  { id: 'r2', n: 2, lv: [8, 17],  mat: 'mat_ash_essence' },
  { id: 'r3', n: 3, lv: [17, 26], mat: 'mat_bog_resin' },
  { id: 'r4', n: 4, lv: [26, 35], mat: 'mat_frost_shard' },
  { id: 'r5', n: 5, lv: [35, 44], mat: 'mat_storm_coil' },
  { id: 'r6', n: 6, lv: [44, 53], mat: 'mat_echo_dust' },
  { id: 'r7', n: 7, lv: [53, 63], mat: 'mat_mirror_splinter' },
  { id: 'r8', n: 8, lv: [63, 75], mat: 'mat_archive_ink' },
];
const SPAWN = { a: [[1, 70], [2, 30]], b: [[1, 40], [3, 40], [4, 20]], c: [[2, 40], [3, 35], [5, 25]], d: [[3, 30], [4, 40], [5, 30]] };
const NEED = { a: 20, b: 30, c: 30, d: 45, e: 1, f: 1 };
const PRE = { a: [], b: ['a'], c: ['a'], d: ['b', 'c'], e: ['d'], f: ['e'] };
const LVOFF = { a: 0, b: 0.2, c: 0.35, d: 0.6, e: 0.85, f: 1 };
export const NODES = [];
export const NODE = {};
for (const R of REGIONS) for (const s of 'abcdef') {
  const p = 'r0' + R.n + '_';
  const pre = s === 'a' ? (R.n === 1 ? [] : ['r0' + (R.n - 1) + '_f']) : PRE[s].map(k => p + k);
  const n = { id: p + s, r: R.n, s, kind: s === 'e' ? 'mini' : s === 'f' ? 'main' : 'normal', pre, need: SPAWN[s] ? Math.round(NEED[s] * (1 + 0.14 * (R.n - 1)) / 5) * 5 : 1,
    spawn: SPAWN[s] || null, lv: Math.round(R.lv[0] + (R.lv[1] - R.lv[0]) * LVOFF[s]) };
  NODES.push(n); NODE[n.id] = n;
}
export const HUB = { id: 'hub' };
export const PAGES = [];
export const PAGE = {};
const GATES = { // what each page really opens (skill rows are gated by chapters in data/skills.js)
  page_r01_f: { sys: 'study' }, page_r01_c: { row: 1 },
  page_r02_f: { node: 'ELM1' }, page_r02_c: { row: 2 },
  page_r03_f: { node: 'OCC1' }, page_r03_c: { row: 3 },
  page_r04_f: { boon: 'thaw' }, page_r04_c: { row: 4, node: 'ELM7' },
  page_r05_f: { boon: 'ground' }, page_r05_c: { row: 5, node: 'ELM9' },
  page_r06_f: { node: 'RST7' }, page_r06_c: { row: 6 },
  page_r07_f: { node: 'ARC9' }, page_r07_c: { row: 7 },
  page_r08_f: { node: 'FBD1' }, page_r08_c: { node: 'FBD1', sys: 'revision' },
};
for (const R of REGIONS) for (const k of ['f', 'c']) {
  const p = { id: 'page_r0' + R.n + '_' + k, r: R.n, kind: k === 'f' ? 'fragment' : 'chapter', node: 'r0' + R.n + (k === 'f' ? '_e' : '_f'), opens: GATES['page_r0' + R.n + '_' + k] };
  PAGES.push(p); PAGE[p.id] = p;
}
export const BOON = { thaw: 0.25, ground: 0.5 }; // Frost page: slow on hero -25%; Storm page: shock taken halved
