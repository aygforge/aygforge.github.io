import test from 'node:test'; import assert from 'node:assert/strict';
import { PLOTS, TOTAL_CELLS } from '../../src/data/plots.js'; import { CROPS, growthStage } from '../../src/data/crops.js';
import { UPGRADES, FINAL_GOAL_COINS } from '../../src/data/upgrades.js'; import { ACHIEVEMENT_IDS } from '../../src/data/achievements.js';
import { TOOL_PATTERNS } from '../../src/data/toolPatterns.js'; import { focusBounds, fitView } from '../../src/render/camera.js';
import { WORKERS } from '../../src/render/workers.js'; import { FARM_STAGES } from '../../src/render/buildings.js';

test('six plots match the GDD table exactly; 169 tiles', () => {
  const gdd = [['wheat', 4, 4, 4, 1, 0], ['carrot', 5, 4, 5, 5, 240], ['strawberry', 5, 5, 6, 20, 2500], ['pumpkin', 6, 5, 7, 85, 24000], ['sunflower', 6, 6, 8, 330, 220000], ['apple', 7, 6, 10, 1400, 1750000]];
  assert.deepEqual(PLOTS.map((p) => [p.cropId, p.cols, p.rows, CROPS[p.cropId].growSeconds, CROPS[p.cropId].reward, p.price]), gdd); assert.equal(TOTAL_CELLS, 169);
});
test('upgrade cost tables match the GDD', () => {
  assert.deepEqual(UPGRADES.tool.costs, [12, 90, 650, 4500, 34000, 250000]);
  assert.deepEqual(UPGRADES.soil.costs, [18, 65, 240, 850, 3000, 11000, 39000, 140000, 500000]);
  assert.deepEqual(UPGRADES.helper.costs, [70, 220, 700, 2200, 7200, 23000, 75000, 245000]);
  assert.deepEqual(UPGRADES.market.costs, [200, 650, 2100, 6800, 22000, 71000, 230000, 740000, 2400000, 7800000]);
  assert.equal(FINAL_GOAL_COINS, 8_000_000);
});
test('tool patterns: cardinalities, uniqueness and shapes', () => {
  assert.deepEqual(TOOL_PATTERNS.map((p) => p.length), [1, 3, 5, 9, 13, 21, 25]);
  for (const p of TOOL_PATTERNS) assert.equal(new Set(p.map(String)).size, p.length);
  assert.deepEqual(TOOL_PATTERNS[1].map(String), ['-1,0', '0,0', '1,0']);
  assert.ok(TOOL_PATTERNS[4].every(([c, r]) => Math.abs(c) + Math.abs(r) <= 2));
  assert.ok(!TOOL_PATTERNS[5].some(([c, r]) => Math.abs(c) === 2 && Math.abs(r) === 2));
});
test('the 12 achievement ids of the GDD', () => assert.deepEqual([...ACHIEVEMENT_IDS].sort(), ['all_plots', 'all_upgrades', 'first_expand', 'first_harvest', 'first_helper', 'first_upgrade', 'five_hundred_crops', 'grand_harvest', 'master_tool', 'max_soil', 'million_earned', 'three_plots']));
test('eight helper looks, six farm stages, four growth stages', () => {
  assert.equal(new Set(WORKERS.map((w) => JSON.stringify(w))).size, 8); assert.equal(FARM_STAGES, 6);
  assert.deepEqual([0, 0.249, 0.25, 0.649, 0.65, 0.999, 1].map(growthStage), [0, 0, 1, 1, 2, 2, 3]);
});
test('plots never overlap and every open plot plus the next one fits the camera at 720p and 1080p', () => {
  for (const a of PLOTS) for (const b of PLOTS) if (a.index < b.index) assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${a.id}/${b.id}`);
  for (const [W, H, panel, head] of [[1280, 720, 335, 70], [1920, 1080, 470, 98]]) for (let open = 1; open <= 6; open++) {
    const rect = { x: 0, y: head, w: W - panel, h: H - head }, v = fitView(open, rect), b = focusBounds(open);
    for (const p of PLOTS.slice(0, open + 1)) { assert.ok(p.x >= b.x0 && p.x + p.w <= b.x1); assert.ok(p.x * v.scale + v.ox >= rect.x - 0.01 && (p.x + p.w) * v.scale + v.ox <= rect.x + rect.w + 0.01); assert.ok(p.y * v.scale + v.oy >= rect.y - 0.01 && (p.y + p.h) * v.scale + v.oy <= rect.y + rect.h + 0.01); }
    assert.ok(64 * v.scale >= 34, `tiles stay readable (${(64 * v.scale).toFixed(0)}px)`);
  }
});
test('the version on the start screen is the package version', async () => { const { readFileSync } = await import('node:fs'), read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8'); assert.ok(read('index.html').includes(`<small>${JSON.parse(read('package.json')).version} `)); });
