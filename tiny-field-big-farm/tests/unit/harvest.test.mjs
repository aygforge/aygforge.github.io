import test from 'node:test'; import assert from 'node:assert/strict';
import { footprint, harvestCell, MAX_CENTERS_PER_TICK } from '../../src/core/harvest.js'; import { growSeconds } from '../../src/core/growth.js'; import { cropReward } from '../../src/core/economy.js';
import { createState } from '../../src/core/state.js'; import { PLOTS } from '../../src/data/plots.js'; import { TOOL_PATTERNS } from '../../src/data/toolPatterns.js'; import { CROP_IDS, CROPS } from '../../src/data/crops.js';
import { dispatch } from '../../src/core/actions.js'; import { at, farm, ripen, tick, ticks } from './util.mjs';

test('new game: 16 ripe wheat, everything else locked and empty', () => { const s = createState(); assert.equal(s.plots[0].cells.length, 16); assert.ok(s.plots[0].cells.every((c) => c.progress === 1)); assert.ok(s.plots.slice(1).flatMap((p) => p.cells).every((c) => c.progress === 0)); assert.equal(s.walletCoins, 0); });
test('footprint equals pattern clipped to the plot, for every tile of every plot and every tool', () => {
  for (const p of PLOTS) for (let rank = 0; rank <= 6; rank++) for (let row = 0; row < p.rows; row++) for (let col = 0; col < p.cols; col++) {
    const got = footprint(p.index, col, row, rank), want = new Set();
    for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.cols; c++) if (TOOL_PATTERNS[rank].some(([dc, dr]) => dc === c - col && dr === r - row)) want.add(r * p.cols + c);
    assert.deepEqual(new Set(got), want); assert.equal(got.length, want.size);
  }
  assert.equal(footprint(5, 3, 3, 6).length, 25); assert.equal(footprint(0, 0, 0, 6).length, 9); assert.deepEqual(footprint(0, 4, 0, 6), []); assert.deepEqual(footprint(0, -1, 0, 1), []);
});
test('one ripe tile pays once, resets to zero, and cannot be harvested again until ripe', () => {
  const s = createState(); assert.equal(harvestCell(s, 0, 5), 1); assert.equal(s.plots[0].cells[5].progress, 0); assert.equal(harvestCell(s, 0, 5), 0);
  s.plots[0].cells[5].progress = 0.999; assert.equal(harvestCell(s, 0, 5), 0); assert.equal(s.plots[0].cells[5].progress, 0.999); assert.deepEqual([s.walletCoins, s.lifetimeCoins, s.harvestCount], [1, 1, 1]);
});
test('locked, out-of-range and malformed targets do nothing', () => { const s = createState(); const before = JSON.stringify(s); for (const [p, c] of [[1, 0], [0, 16], [0, -1], [9, 0], [-1, 0], [NaN, 0]]) assert.equal(harvestCell(s, p, c), 0); assert.equal(JSON.stringify(s), before); tick(s, [null, { plot: 1, col: 0, row: 0 }, { plot: 0, col: 99, row: 0 }]); assert.equal(s.walletCoins, 0); });
test('overlapping sweep centres in one tick pay each tile once', () => { const s = farm({ tool: 6 }); const w = s.walletCoins; const e = tick(s, [at(0, 5), at(0, 5), at(0, 6), at(0, 9)]).events.find((x) => x.type === 'harvest'); assert.equal(e.cells.length, 16); assert.equal(e.total, 16); assert.equal(s.walletCoins - w, 16); });
test('at most 12 unique centres are honoured per tick', () => { const s = createState(); tick(s, Array.from({ length: 16 }, (_, i) => at(0, i))); assert.equal(MAX_CENTERS_PER_TICK, 12); assert.equal(s.harvestCount, 12); });
test('crop rewards: every crop at every market rank is ceil(base*(100+15r)/100)', () => {
  for (const id of CROP_IDS) for (let r = 0; r <= 10; r++) assert.equal(cropReward(id, r), Number((BigInt(CROPS[id].reward) * BigInt(100 + 15 * r) + 99n) / 100n));
  assert.deepEqual(['wheat', 'carrot', 'strawberry'].map((c) => cropReward(c, 1)), [2, 6, 23]);
});
test('growth time: GDD examples, floor of 1.8 s, and real tick counts for every crop and soil rank', () => {
  assert.equal(growSeconds('wheat', 0), 4); assert.ok(Math.abs(growSeconds('wheat', 1) - 3.6) < 1e-9); assert.ok(Math.abs(growSeconds('wheat', 2) - 3.24) < 1e-9); assert.equal(growSeconds('wheat', 9), 1.8);
  for (let soil = 0; soil <= 9; soil++) { const s = farm({ plots: 6, soil }); ripen(s, 0); const done = new Map(); for (let n = 1; done.size < 6; n++) { for (const e of tick(s).events) if (e.type === 'ripened') for (const c of e.cells) if (!done.has(c.plot)) done.set(c.plot, n); assert.ok(n < 400); } for (const p of PLOTS) assert.equal(done.get(p.index), Math.ceil(growSeconds(p.cropId, soil) * 20 - 1e-6), `${p.id} soil ${soil}`); }
});
test('ripe crops wait for ever; soil upgrades keep current progress', () => { const s = farm(); ticks(s, 5000); assert.ok(s.plots[0].cells.every((c) => c.progress === 1)); harvestCell(s, 0, 0); ticks(s, 40); const p = s.plots[0].cells[0].progress; assert.ok(p > 0 && p < 1); assert.ok(dispatch(s, { type: 'buyUpgrade', id: 'soil' }).ok); assert.equal(s.plots[0].cells[0].progress, p); assert.equal(s.plots[0].cells[1].progress, 1); tick(s); assert.ok(Math.abs(s.plots[0].cells[0].progress - p - 0.05 / 3.6) < 1e-12); });
