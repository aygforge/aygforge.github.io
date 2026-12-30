import { createState } from '../../src/core/state.js';
import { dispatch } from '../../src/core/actions.js';
import { PLOTS } from '../../src/data/plots.js';
export const rich = (coins = 1e11) => { const s = createState(); s.walletCoins = s.lifetimeCoins = coins; return s; };
export function farm({ plots = 1, tool = 0, soil = 0, helper = 0, market = 0 } = {}) {
  const s = rich(); while (s.unlockedPlotCount < plots) dispatch(s, { type: 'buyPlot' });
  for (const [id, n] of Object.entries({ tool, soil, helper, market })) for (let i = 0; i < n; i++) { const r = dispatch(s, { type: 'buyUpgrade', id }); if (!r.ok) throw new Error(`${id}: ${r.reason}`); }
  return s;
}
export const tick = (s, centers = []) => dispatch(s, { type: 'tick', centers });
export const ticks = (s, n) => { const ev = []; for (let i = 0; i < n; i++) ev.push(...tick(s).events); return ev; };
export const ripen = (s, v = 1) => { for (let i = 0; i < s.unlockedPlotCount; i++) for (const c of s.plots[i].cells) c.progress = v; };
export const at = (plot, id) => ({ plot, col: id % PLOTS[plot].cols, row: Math.floor(id / PLOTS[plot].cols) });
