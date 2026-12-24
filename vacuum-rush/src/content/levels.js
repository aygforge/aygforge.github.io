// 200 authored room plans plus the deterministic builder that turns a plan into a playable level.
import { makeRng, hashStr, largestRemainder, clamp } from '../core/util.js';
import { WORLDS } from './worlds.js';
import { RADIUS } from './objects.js';

export const TOTAL_LEVELS = 200;
export const ARCHETYPES = Object.freeze([
  { key: 'welcome', count: 30, w: 320, h: 430, mix: [80, 20, 0, 0] },
  { key: 'corners', count: 48, w: 360, h: 480, mix: [65, 30, 5, 0] },
  { key: 'scatter', count: 75, w: 390, h: 520, mix: [55, 35, 10, 0] },
  { key: 'rooms', count: 96, w: 420, h: 570, mix: [50, 35, 12, 3] },
  { key: 'golden', count: 105, w: 420, h: 580, mix: [55, 30, 12, 3] },
  { key: 'crowded', count: 125, w: 450, h: 600, mix: [46, 35, 15, 4] },
  { key: 'large', count: 150, w: 480, h: 640, mix: [40, 35, 20, 5] },
  { key: 'sweep', count: 175, w: 510, h: 700, mix: [40, 32, 22, 6] },
  { key: 'mixed', count: 220, w: 530, h: 740, mix: [36, 34, 22, 8] },
  { key: 'mega', count: 300, w: 600, h: 830, mix: [34, 31, 25, 10] },
]);

// One line per level: spawn pattern | fixed props (a-d + x% + y%) | floor decals (R,S + x% + y%), zone (Z + side).
const PLANS = [
  // W01 Kids' Room
  'rug|a5000|R5048', 'cor|a2200 b8050|R5045', 'dia|c0010 d8582|S5060', 'two|a2048 a8048|R5024 S5078 Z1', 'rad|b5046|R5046', 'isl|a3000 d1550 d8550 b5075|S5035', 'per|c5046 b1515 d8585|R5072', 'zig|a2230 a7853 a2276|S5010 R7030', 'fou|b5050 a5022 a5078 d1050 d9050|R2424 R7676', 'mega|c0014 b5030 a5055 d1866 d8230 b7678|R5012 S5082',
  // W02 Home
  'rug|c5000|R5052', 'per|a5046|R5062', 'hrt|c5000 d0898 d9298|S5052', 'two|a5050|R5024 S5076 Z1', 'rng|b5047|R5047', 'chk|a2826 a7270 d9205|S7030 R3070', 'xxx|a5022 b5042 a5074|R5046', 'wav|c2832 c7252 c2874|S5012 R5090', 'fou|a5030 b5050 a5072 d0850 d9250|R5050', 'mega|a2820 b2832 c7600 a7056 b7068 d0650 d9288|R2830 R7064',
  // W03 Kitchen
  'arc|a5000|S5050', 'cor|b5048|S5048', 'wav|a2400 c8400 d1088|R5055', 'lan|a5050|R5020 R5080 Z1', 'spi|b5050|S5050', 'isl|a2834 a7266 d9010|R5010', 'rng|a5044 c1500 c8500 d9090|R5060', 'zig|a2028 a8050 a2072|R7028 R3072', 'chk|b2828 b7228 b2872 b7272 a5050|S5050', 'mega|a5018 b2038 b8038 a5056 c1200 d9280 b5080|R5030 S5080',
  // W04 Office
  'lan|c5050|S5050', 'cor|a3000 a7000|R5055', 'chk|a2826 a7274 d9008|S5050', 'two|b2050 b8050|R5026 R5076 Z2', 'rad|c5048|R5048', 'isl|b5020 b5080 a2050 a8050|S5050', 'per|c5050 a5016 a5084|R5050', 'spi|b2022 b8036 b2050 b8064 b2078|S5010', 'fou|b5050 a2224 a7876 c7428 c2672|R7428 R2672', 'mega|a2018 a8018 b5034 c5052 b2070 b8070 a5088|R5052 S5020',
  // W05 School
  'rug|b5000|R5054', 'lan|c2200 c7800|R5050', 'dmd|d5050 b5000|S5050', 'two|b2650 c8050|S5024 R3078 Z1', 'str|d5046|S5046', 'chk|c3030 c7030 c3070 c7070|R5050', 'cor|a5030 a5070 d5050|S5050', 'zig|b2026 b8044 b2062 b8080|R8022', 'lan|c2020 c8020 c2050 c8050 c2080 c8080|R5030 R5074', 'mega|b2400 b7600 a5022 d2442 d7642 c5058 a2678 a7478|S5042 R5088',
  // W06 Toy Store
  'str|c5046|R5046', 'per|a5030 a5068|S5048', 'spi|c5050|R5050', 'lan|a2850 a7250|S5022 S5078 Z2', 'dmd|c5048|R5048', 'isl|a5020 a5050 a5080 d0935|S5035 S5065', 'rng|c5048 d2220 d7820 d2278 d7878|R5048', 'wav|a2024 a7642 a2460 a8078|S7024 S3060', 'xxx|c5050 a5020 a5080 b1450 b8650|R5050', 'mega|a2620 a7420 c5036 b2252 b7852 a5066 d1482 d8682|R5036 S5084',
  // W07 Restaurant
  'dmd|a5046|R5046', 'cor|a5048|R5048', 'lan|b5000 a2850 a7250|S5055', 'two|c2050 c8050|R5026 R5078 Z1', 'spi|a5048|R5048', 'chk|a2826 a7226 a2872 a7272|S5050', 'per|c5034 c5066 d1212 d8812|R5050', 'zig|b2224 b7848 b2272|S8024 S2048', 'isl|a2222 a7822 a5050 a2278 a7878|S5022 S5078', 'mega|b5000 a2224 a7824 c5040 a2256 a7856 d5058 c5078|R2224 R7824 S5090',
  // W08 Workshop
  'sca|a5000|R5055', 'rng|b5048|S1880', 'dia|a2000 d9010 c1090|R6050', 'two|a2550 d8050|R5024 S5078 Z2', 'rad|c5048 d1014 d9086|R5048', 'lan|b2450 b7650|S5050', 'cor|b5050 a5000 c1550 c8550|R5084', 'spi|a2822 a7244 a2866 d8580|S7022', 'fou|b5028 b5074 c1250 c8850 d5050|R2028 R8074', 'mega|b2222 a7016 c5040 b7848 a2662 d5080 c9085|R7830 R2284',
  // W09 Supermarket
  'lan|a2630 a7470|S5050', 'per|b5050|R1850', 'sca|c5000 d2550 d7550|S5075', 'lan|a2650 a7450|R5050 Z1', 'str|d5048|S5048', 'wav|a3022 a7050 a3078|R8024 R2076', 'isl|c2820 c7220 d5050 c2880 c7280|S5050', 'zig|a2020 a8038 a2056 a8074|R8020 R2038', 'chk|a5018 a5042 a5066 b1886 b8286|R1530 R8554', 'mega|c2400 c7600 a2826 a7226 d5042 a2856 a7256 b3084 b7084|R5026 S5070',
  // W10 Warehouse
  'chk|b5046|R5046', 'cor|a5050|S1550', 'lan|a2400 c8010 b5055|S7862', 'two|d2050 d8050|R5024 R5078 Z1', 'dmd|b5048|R5048', 'isl|a5022 b2452 b7652 a5082|S5050', 'xxx|b5050 a5000 c1048 c9048|R5080', 'zig|d2022 a7840 d2258 a7876|S8022 S2040', 'per|a5030 b3050 b7050 a5070|R5012 R5088', 'mega|a2418 a7618 b5034 d2452 d7652 b2472 b7672 c5086|S5020 R5068',
  // W11 Construction
  'two|c5046|R5020', 'dia|a8012 c1888|S5050', 'xxx|c5050|R5012', 'rng|b2050 b8050|R5024 S5076 Z2', 'rad|c5048 b5014|S5050', 'cor|d5046 a1214 a8886|R5080', 'fou|d5050 b5022 b5078|R2050', 'wav|b2220 b7838 b2256 b7874|S8020 S2038', 'isl|c2424 c7624 d5050 a2476 a7676|R5024 R5076', 'mega|d2416 b7418 c5036 a1850 a8250 b2668 d7480 c2486|R5052 S5086',
  // W12 Farm
  'dmd|d5046|S5046', 'lan|b2300 b7700 c5048|R5075', 'hrt|d1212 d8812|R5050', 'two|b1850 b8250|R5024 S5078 Z1', 'spi|d5048|S5048', 'wav|b2826 b7250 b2874|R7226 R2850', 'rng|a5046 d1414 d8686|S5078', 'lan|c2030 c5030 c8030 c2070 c5070 c8070|R5050', 'cor|d5030 d5070 a2050 a8050|R5050', 'mega|a2016 d5020 a8016 b2440 b7640 c5054 d1868 d8268 a5084|R5036 R5070',
  // W13 Amusement Park
  'rng|b5046|R5046', 'dia|a2000 a8000|R5058', 'str|b5050|R5050', 'two|c1850 c8250 d5050|S5024 R5078 Z2', 'rad|d5048|R5048', 'per|b5048 d1015 d9085|S5012', 'isl|a2624 a7424 a2676 a7476 d5050|R5050', 'spi|b5050 c5016 c5084|S1650', 'fou|a5050 b2424 b7676|R7424 R2676', 'mega|a2200 a7800 b5030 c2048 c8048 d3060 d7060 a5080|R5030 S5066',
  // W14 Beach
  'sca|c1010|R5050', 'cor|d5048|S5048', 'wav|b1530 c8570|R5050', 'arc|d5050|R3024 R7076 Z1', 'str|c5048|S5048', 'dia|a8000 b2030 b7568|R3068', 'rng|c5050 b1816 a8200 b8488|S5050', 'wav|d2822 d7246 d2870 c8874|R7822 R2246', 'xxx|a5046 c1414 c8614 c1486 c8686|R5020 R5076', 'mega|a2200 a7800 c5026 b2042 d6846 c2462 b7666 d3686|R5042 S7086',
  // W15 Factory
  'lan|c5046|R5046', 'per|d5048|S1650', 'zig|a2830 a7270|R5050', 'two|c2050 c5050 c8050|R5024 R5078 Z2', 'dmd|b5048 c1212 c8812|R5048', 'lan|a5020 a5050 a5080|S1235 S8865', 'fou|b5050 d2222 d7878|R5080', 'spi|a2420 a7638 a2456 a7674|S7820 S2238', 'chk|b2828 b7228 d5050 b2872 b7272|R5024', 'mega|a2616 a7416 b5034 d2250 d7850 a5064 c2080 b5082 c8080|R5050 S5090',
  // W16 Scrapyard
  'arc|c5046|R5020', 'xxx|a5048|S1850', 'sca|c1212 c8888 d5048|S5080', 'two|d1850 d8250|R5024 R5078 Z1', 'spi|c5048|R5048', 'isl|b5022 a2456 a7656|R5080', 'cor|b5036 b5064|S5014', 'zig|b2020 b8038 b2056 b8074|S8020 S2038', 'rng|a5050 c2020 c8020 c2080 c8080|R5024', 'mega|b2414 a7618 c5034 d2246 d7846 a3064 b7466 c1682 c8486|R5048 S5086',
  // W17 Airport
  'lan|c5000|R5050', 'rng|a5048|R1450', 'lan|b2432 b7632 b2468|R7668', 'two|b1650 b8450|S5024 R5076 Z2', 'str|d5048 b1212 b8888|S5048', 'wav|b5022 b5050 b5078 d0810|R1236 R8864', 'per|a5030 a5070|S5050', 'zig|c2020 b7836 c2052 b7868|R8020 R2036', 'isl|a5050 b2222 b7822 b2278 b7878|S5022 S5078', 'mega|c2200 c5000 c7800 a5026 b2046 b8046 d5046 a5066 b2084 b8084|R1626 R8466',
  // W18 Downtown
  'cor|d5046|S1880', 'two|c5030 c5066|R5048', 'rng|a2424 a7676|R5050', 'lan|c2050 c8050 a5012|R5030 R5078 Z1', 'rad|d5048 c1412 c8688|S1212', 'chk|a2828 a7228 a2872 a7272|R5050', 'xxx|d5048 b1500 b8500|S5082', 'wav|c2222 c7838 c2254 c7870|R7822 R2238', 'per|b5024 d5050 b5076|S1450 S8650', 'mega|b2200 b7800 a5022 c2036 c8036 d5050 a1666 a8466 c5078|R5090 S2050',
  // W19 Secret Lab
  'spi|b5046|R5046', 'chk|a5000 d1050|S5055', 'str|b5050 d1612|R5050', 'two|b5050 c1250|S5024 R5078 Z2', 'dmd|d5048|R5048', 'xxx|d5048 a5000|S5080', 'rng|b5050 c5014 c5086|R5050', 'spi|a2222 a7842 a2262 a7882|R7822', 'fou|b2626 b7426 d5050 b2674 b7474|S5024 S5076', 'mega|a2414 a7614 b5032 d1846 d8246 c5054 d3068 d7068 a5086|R5032 S5070',
  // W20 Space Station
  'str|b5046|R5046', 'rng|c5048|S1650', 'spi|a5000 b5050|R5050', 'arc|d1850 d8250|R5026 S5076 Z1', 'rad|b5048|R5048', 'isl|d5022 c2452 c7652 d5082|R5052', 'dmd|a5024 b5050 a5076|S1450', 'zig|d2220 a7638 d2256 a7674|S8020 S2038', 'xxx|b5050 c2222 c7822 c2278 c7878|R5050', 'mega|a2414 a7614 b5032 c1848 c8248 d5056 b2872 b7272 a5090|R5032 S5078',
];

const G = (x, y, cx, cy, r) => Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (r * r));
/** Spawn density fields over the normalised arena, x,y in [-1,1]. */
export const PATTERNS = {
  rug: (x, y) => G(x, y, 0, 0, 0.75) + 0.05,
  arc: (x, y) => Math.exp(-((Math.hypot(x, y - 0.9) - 1.15) ** 2) * 14) + 0.08,
  cor: (x, y) => { const d = Math.hypot(Math.abs(x) - 0.72, Math.abs(y) - 0.74); return Math.exp(-d * d * 7) + 0.05; },
  dia: (x, y) => Math.exp(-((x - y) ** 2) * 4) * (0.5 + 0.5 * Math.cos((x + y) * 7)) + 0.12,
  two: (x, y) => G(x, y, 0, -0.55, 0.55) + G(x, y, 0, 0.55, 0.55) + 0.03,
  rad: (x, y) => { const a = Math.atan2(y, x), r = Math.hypot(x, y); return (0.5 + 0.5 * Math.cos(a * 6)) * (r > 0.3 ? 1 : 0.2) + 0.06; },
  isl: (x, y) => Math.max(...[[-0.6, -0.68], [0.6, -0.68], [-0.62, 0], [0.62, 0], [-0.6, 0.68], [0.6, 0.68], [0, -0.34], [0, 0.36]].map(([a, b]) => G(x, y, a, b, 0.3))) + 0.03,
  rng: (x, y) => Math.exp(-((Math.hypot(x, y) - 0.72) ** 2) * 16) + 0.05,
  zig: (x, y) => { const k = (y + 1) * 2.5, s = Math.abs((k % 2) - 1) * 1.7 - 0.85; return Math.exp(-((x - s) ** 2) * 7) + 0.09; },
  fou: (x, y) => { const d = Math.hypot(Math.abs(x) - 0.55, Math.abs(y) - 0.55); return Math.exp(-d * d * 6) + 0.05; },
  spi: (x, y) => { const r = Math.hypot(x, y), a = Math.atan2(y, x); return 0.5 + 0.5 * Math.cos(a - r * 9) > 0.55 ? 1 : 0.1; },
  wav: (x, y) => (Math.cos((y + 0.16 * Math.sin(x * 4)) * 11) > 0.15 ? 1 : 0.09),
  chk: (x, y) => ((Math.floor((x + 1) * 2) + Math.floor((y + 1) * 2.5)) & 1 ? 1 : 0.12),
  lan: (x) => (Math.cos(x * 9.4) > 0.05 ? 1 : 0.08),
  hrt: (x, y) => { const X = x * 1.35, Y = -y * 1.35 + 0.15, k = X * X + Y * Y - 0.75; return k * k * k - X * X * Y * Y * Y < 0 ? 1 : 0.07; },
  xxx: (x, y) => Math.exp(-((Math.abs(x) - Math.abs(y)) ** 2) * 16) + 0.07,
  per: (x, y) => (Math.max(Math.abs(x), Math.abs(y)) > 0.62 ? 1 : 0.13),
  str: (x, y) => { const a = Math.atan2(y, x) + Math.PI / 2, r = Math.hypot(x, y); return r < 0.45 + 0.45 * Math.cos(a * 5) ** 2 ? 1 : 0.09; },
  dmd: (x, y) => { const d = Math.abs(x) + Math.abs(y); return Math.exp(-((d - 0.85) ** 2) * 20) + G(x, y, 0, 0, 0.3) * 0.5 + 0.06; },
  sca: () => 1,
  mega: (x, y) => 0.55 + 0.45 * Math.cos(x * 6.3) * Math.cos(y * 7.9) + 0.15,
};

const VAC_R = 13, GAP = VAC_R * 2 + 9, CELL = 8;
export const rectOf = (p) => [p.x - p.w / 2, p.y - p.h / 2, p.x + p.w / 2, p.y + p.h / 2];
/** Signed clearance between a point and a prop. */
export function propDist(p, x, y) {
  if (p.s === 'c') return Math.hypot(x - p.x, y - p.y) - p.w / 2;
  const dx = Math.abs(x - p.x) - p.w / 2, dy = Math.abs(y - p.y) - p.h / 2;
  return dx > 0 && dy > 0 ? Math.hypot(dx, dy) : Math.max(dx, dy);
}
/** Does segment a-b cross the prop (shrunk slightly so grazing contact is allowed)? */
export function segHits(p, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  if (p.s === 'c') {
    const r = p.w / 2 - 2, L = dx * dx + dy * dy || 1, t = clamp(((p.x - ax) * dx + (p.y - ay) * dy) / L, 0, 1);
    return (ax + dx * t - p.x) ** 2 + (ay + dy * t - p.y) ** 2 < r * r;
  }
  const hw = p.w / 2 - 2, hh = p.h / 2 - 2; let t0 = 0, t1 = 1;
  for (const [o, d, c, h] of [[ax, dx, p.x, hw], [ay, dy, p.y, hh]]) {
    if (Math.abs(d) < 1e-9) { if (Math.abs(o - c) > h) return false; continue; }
    let a = (c - h - o) / d, b = (c + h - o) / d; if (a > b) { const q = a; a = b; b = q; }
    if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) return false;
  }
  return true;
}

/** Walkable grid for the vacuum footprint, flood-filled from the spawn point. */
export function navGrid(level) {
  const cols = Math.ceil(level.w / CELL), rows = Math.ceil(level.h / CELL), free = new Uint8Array(cols * rows), seen = new Uint8Array(cols * rows);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = (i + 0.5) * CELL, y = (j + 0.5) * CELL;
    free[j * cols + i] = x >= VAC_R && y >= VAC_R && x <= level.w - VAC_R && y <= level.h - VAC_R && level.props.every((p) => propDist(p, x, y) >= VAC_R) ? 1 : 0;
  }
  const s = Math.floor(level.start.y / CELL) * cols + Math.floor(level.start.x / CELL), q = [s]; seen[s] = 1;
  for (let k = 0; k < q.length; k++) {
    const i = q[k] % cols, j = (q[k] / cols) | 0;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const I = i + a, J = j + b, n = J * cols + I; if (I >= 0 && J >= 0 && I < cols && J < rows && free[n] && !seen[n]) { seen[n] = 1; q.push(n); } }
  }
  return { cols, rows, cell: CELL, free, seen, reached: q.length };
}
/** Can the vacuum stand within `reach` of (x,y) with a clear line? */
export function approachable(level, nav, x, y, reach) {
  const n = Math.ceil(reach / CELL), ci = Math.floor(x / CELL), cj = Math.floor(y / CELL);
  for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) {
    if (i < 0 || j < 0 || i >= nav.cols || j >= nav.rows || !nav.seen[j * nav.cols + i]) continue;
    const X = (i + 0.5) * CELL, Y = (j + 0.5) * CELL;
    if (Math.hypot(X - x, Y - y) <= reach && !level.props.some((p) => segHits(p, X, Y, x, y))) return true;
  }
  return false;
}

function placeProps(world, plan, w, h) {
  const out = [];
  for (const tok of plan.split(' ').filter(Boolean)) {
    const [pw, ph, s] = world.props[tok[0]], u = +tok.slice(1, 3) / 100, v = +tok.slice(3, 5) / 100;
    const p = { k: tok[0], w: pw, h: ph, s, x: clamp(u * w, pw / 2, w - pw / 2), y: clamp(v * h, ph / 2, h - ph / 2) };
    out.push(p);
  }
  // Either flush against a wall or leave a lane the vacuum fits through.
  const snap = (p) => {
    const l = p.x - p.w / 2, r = w - p.x - p.w / 2, t = p.y - p.h / 2, b = h - p.y - p.h / 2;
    if (l < GAP) p.x = l < GAP * 0.55 ? p.w / 2 : p.w / 2 + GAP; else if (r < GAP) p.x = r < GAP * 0.55 ? w - p.w / 2 : w - p.w / 2 - GAP;
    if (t < GAP) p.y = t < GAP * 0.55 ? p.h / 2 : p.h / 2 + GAP; else if (b < GAP) p.y = b < GAP * 0.55 ? h - p.h / 2 : h - p.h / 2 - GAP;
    p.x = Math.round(p.x); p.y = Math.round(p.y);
  };
  out.forEach(snap);
  for (let it = 0; it < 60; it++) {
    let moved = false;
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
      const a = out[i], b = out[j], gx = Math.abs(a.x - b.x) - (a.w + b.w) / 2, gy = Math.abs(a.y - b.y) - (a.h + b.h) / 2;
      if (gx >= GAP || gy >= GAP) continue;
      moved = true;
      const q = gx > gy ? 'x' : 'y', need = (GAP - Math.max(gx, gy)) / 2 + 0.5, d = a[q] < b[q] || (a[q] === b[q] && i < j) ? 1 : -1;
      a[q] = clamp(a[q] - d * need, (q === 'x' ? a.w : a.h) / 2, (q === 'x' ? w - a.w / 2 : h - a.h / 2));
      b[q] = clamp(b[q] + d * need, (q === 'x' ? b.w : b.h) / 2, (q === 'x' ? w - b.w / 2 : h - b.h / 2));
      snap(a); snap(b);
    }
    if (!moved) return { props: out, ok: true };
  }
  return { props: out, ok: false };
}

/** Core generator shared by campaign, daily and endless rooms. */
function build({ key, world, local, count, w, h, mix, plan, seed, golds, forceRanks = [], massCap = Infinity }) {
  const W = WORLDS[world - 1], rng = makeRng(seed);
  const [pat, propPlan, decalPlan = ''] = plan.split('|');
  let { props, ok } = placeProps(W, propPlan, w, h);
  const level = { key, world, local, w, h, count, props, pattern: pat, flags: [], zone: 0, decals: [], massCap };
  if (!ok) { level.flags.push('props-trimmed'); while (!ok && props.length) { props.pop(); ok = placeProps(W, props.map((p) => p.k + String(Math.round((p.x / w) * 100)).padStart(2, '0') + String(Math.round((p.y / h) * 100)).padStart(2, '0')).join(' '), w, h).ok; } level.props = props; }
  for (const t of decalPlan.split(' ').filter(Boolean)) { if (t[0] === 'Z') level.zone = +t[1]; else level.decals.push({ k: t[0] === 'R' ? 0 : 1, x: Math.round((+t.slice(1, 3) / 100) * w), y: Math.round((+t.slice(3, 5) / 100) * h) }); }
  // Spawn point: free spot closest to the lower centre.
  let best = 1e9; level.start = { x: w / 2, y: h * 0.86 };
  for (let y = 24; y < h - 20; y += 8) for (let x = 24; x < w - 20; x += 8) {
    const d = Math.hypot(x - w / 2, (y - h * 0.86) * 0.8);
    if (d < best && level.props.every((p) => propDist(p, x, y) >= VAC_R + 8)) { best = d; level.start = { x, y }; }
  }
  const nav = navGrid(level);
  // Type assignment: exact group quotas, then cyclic shuffled bags so every type of the world shows up.
  const quota = largestRemainder(count, mix), ranks = [];
  quota.forEach((n, g) => { let bag = []; for (let i = 0; i < n; i++) { if (!bag.length) bag = rng.shuffle([0, 1, 2, 3, 4]); ranks.push(g * 5 + bag.pop()); } });
  for (const r of forceRanks) if (!ranks.includes(r)) { const g = (r / 5) | 0; let i = ranks.findIndex((q) => ((q / 5) | 0) === g); if (i < 0) i = ranks.length - 1; ranks[i] = r; }
  ranks.sort((a, b) => RADIUS[b] - RADIUS[a] || b - a);
  // Place big things first with blue-noise spacing weighted by the pattern field.
  const f = PATTERNS[pat] || PATTERNS.sca, hash = new Map(), HC = 40, objs = [], bigNearProps = local === 7;
  const near = (x, y, r, k) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const o of hash.get((Math.floor(x / HC) + i) * 1000 + Math.floor(y / HC) + j) || []) if (Math.hypot(o.x - x, o.y - y) < (o.r + r) * k) return true; return false; };
  for (const rank of ranks) {
    const r = RADIUS[rank]; let done = false;
    for (let pass = 0; pass < 7 && !done; pass++) {
      const k = [1.22, 1.08, 0.96, 0.84, 0.72, 0.6, 0.35][pass], tries = pass < 2 ? 90 : 160;
      for (let t = 0; t < tries && !done; t++) {
        const x = rng.range(r + 4, w - r - 4), y = rng.range(r + 4, h - r - 4), u = (x / w) * 2 - 1, v = (y / h) * 2 - 1;
        let dens = Math.min(1, f(u, v)); dens = dens + (1 - dens) * pass * 0.12;
        let c = 1e9; for (const p of level.props) c = Math.min(c, propDist(p, x, y));
        if (c < r + 4) continue;
        if (bigNearProps && rank >= 10) dens = Math.max(dens, c < 60 ? 1 : 0.25);
        if (rng() > dens || Math.hypot(x - level.start.x, y - level.start.y) < 34 + r || near(x, y, r, k)) continue;
        if (!approachable(level, nav, x, y, 30)) continue;
        const o = { t: rank, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, r, a: rng(), gold: 0 };
        const key2 = Math.floor(x / HC) * 1000 + Math.floor(y / HC); (hash.get(key2) || hash.set(key2, []).get(key2)).push(o); objs.push(o); done = true;
      }
    }
    if (!done) level.flags.push('unplaced');
  }
  // Gold traits: the designated rank 20 object first, the rest spread over other types.
  if (golds) {
    const idx = rng.shuffle(objs.map((_, i) => i)); let n = golds; const d = objs.findIndex((o) => o.t === 19); if (d >= 0) { objs[d].gold = 1; n--; }
    for (const i of idx) { if (n <= 0) break; if (!objs[i].gold) { objs[i].gold = 1; n--; } }
  }
  objs.sort((a, b) => a.y - b.y || a.x - b.x);
  level.objs = objs; level.count = objs.length;
  return level;
}

export const worldScale = (w) => Math.min(1.15, 1 + 0.01 * (w - 1));
export function levelInfo(id) {
  const world = Math.floor((id - 1) / 10) + 1, local = ((id - 1) % 10) + 1, a = ARCHETYPES[local - 1], k = worldScale(world);
  return { id, world, local, type: a.key, count: Math.min(390, Math.round(a.count * (1 + 0.015 * (world - 1)))), w: Math.round(a.w * k), h: Math.round(a.h * k), mix: a.mix, plan: PLANS[id - 1] };
}
/** Campaign level 1..200, always identical for the same id. */
export function buildLevel(id) {
  const i = levelInfo(id), seed = hashStr(`vacuum-rush/level/${id}/v1`);
  const golds = i.local === 5 ? 10 + (seed % 6) : i.local === 10 ? 2 : 0;
  return Object.assign(build({ key: `L${id}`, ...i, seed, golds, forceRanks: i.local === 5 || i.local === 10 ? [19] : i.local >= 7 ? [15 + ((i.local - 7) % 5)] : [] }), { id, mode: 'level' });
}
/** Daily Cleanup room: date string + unlocked world pool. */
export function buildDaily(date, maxWorld) {
  const rng = makeRng(hashStr(`vacuum-rush/daily/${date}/v1`)), bag = []; for (let w = 1; w <= maxWorld; w++) for (let k = 0; k < w; k++) bag.push(w);
  const world = rng.pick(bag), local = 3 + rng.int(6), k = worldScale(world), count = 120 + rng.int(61);
  return Object.assign(build({ key: `D${date}`, world, local, count, w: Math.round(480 * k), h: Math.round(650 * k), mix: [44, 34, 17, 5], plan: PLANS[(world - 1) * 10 + local - 1], seed: hashStr(`daily/${date}/${world}`), golds: 1, forceRanks: [19] }), { mode: 'daily', date });
}
/** Endless Clean floor. */
export function buildEndless(depth) {
  const rng = makeRng(hashStr(`vacuum-rush/endless/${depth}/v1`)), world = 1 + rng.int(20), local = 3 + rng.int(8), count = 120 + Math.min(220, depth * 5);
  const s = Math.sqrt(count / 300);
  return Object.assign(build({ key: `E${depth}`, world, local, count, w: Math.round(Math.max(450, 640 * s)), h: Math.round(Math.max(600, 880 * s)), mix: [38, 32, 22, 8], plan: PLANS[(world - 1) * 10 + local - 1], seed: hashStr(`endless/${depth}`), golds: depth % 5 === 0 ? 4 : 1 }), { mode: 'endless', depth, massMul: Math.min(1.35, 1 + depth * 0.01) });
}
export const PLAN_COUNT = PLANS.length;
export const planOf = (id) => PLANS[id - 1];
