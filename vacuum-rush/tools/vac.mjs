import { drawVacuum, VAC_SIZE } from '../src/art/vacuum.js'; import { writePng } from './png.mjs';
const [out, mode = 'models'] = process.argv.slice(2), z = 2, C = VAC_SIZE, rows = mode === 'models' ? 10 : 10, cols = mode === 'models' ? 9 : 8, W = C * cols * z, H = C * rows * z, buf = new Uint32Array(W * H).fill(0xffb8d0dc);
const blit = (g, X, Y) => { for (let y = 0; y < C * z; y++) for (let x = 0; x < C * z; x++) { const p = g.b[((y / z) | 0) * C + ((x / z) | 0)]; if (p) buf[(Y * C * z + y) * W + X * C * z + x] = p; } };
const t = performance.now(); let n = 0;
for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { n++; if (mode === 'models') blit(drawVacuum(r, -1, c === 8 ? 10 : c * 4, c & 1), c, r); else blit(drawVacuum((r * 2 + (c >> 2)) % 10 === 0 ? 0 : [0, 1, 4, 6][c & 3], r * 2 + (c >> 2), [8, 2, 28, 12][c & 3]), c, r); }
console.log(((performance.now() - t) / n).toFixed(2), 'ms per sprite'); writePng(out, W, H, buf);
