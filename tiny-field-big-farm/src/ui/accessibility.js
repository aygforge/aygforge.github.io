import { CROPS } from '../data/crops.js';
import { PLOTS } from '../data/plots.js';
import { isReady } from '../core/state.js';
import { t } from '../i18n/index.js';
import { $ } from './dom.js';

export const prefersReducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
let timer = 0;
/** Announce politely, and only the latest message when many arrive. */
export function announce(text) { clearTimeout(timer); timer = setTimeout(() => { $('live').textContent = text; }, 120); }
export function describeCell(state, f) {
  const p = PLOTS[f.plot], cell = state.plots[f.plot].cells[f.row * p.cols + f.col];
  return t('field.cell', { crop: t(`crop.${CROPS[p.cropId].id}`), state: t(isReady(cell) ? 'field.ripe' : 'field.growing'), plot: t(`plot.${p.id}`), row: f.row + 1, col: f.col + 1 });
}
