// Phase 06.1 materials views (replaces the Satchel): six counters, no quality, no slots, no
// capacity. Pure view builders that only read RunState.
import { h } from './dom.js';
import { t } from '../localization/i18n.js';
import { MATERIAL_TYPES, getMaterial } from '../inventory/materialPool.js';
import { renderMaterialIcon } from '../../assets/generators/materials.js';

const iconCache = new Map();
export function materialIconUrl(id, px = 64) {
  const key = `${id}@${px}`;
  if (!iconCache.has(key)) { try { iconCache.set(key, renderMaterialIcon(getMaterial(id).id, 'standard', px).toDataURL()); } catch { iconCache.set(key, ''); } }
  return iconCache.get(key);
}
export const matName = (id) => t(getMaterial(id).locName);

/** One material chip: icon + name (text, never colour alone) + amount. */
export function matChip(id, qty, { testid = null, cls = '', need = null } = {}) {
  const short = need !== null && qty < need;
  return h('div', { class: `mat-chip ${cls} ${short ? 'short' : ''}`, 'data-testid': testid, 'data-mat': id, 'data-qty': String(qty), title: matName(id) },
    h('img', { src: materialIconUrl(id), alt: '', draggable: 'false' }),
    h('span', { class: 'mat-n' }, matName(id)),
    h('b', { class: 'qty' }, need !== null ? `${qty}/${need}` : `×${qty}`));
}

/** The run's six counters (always all six, zero included). */
export function materialsStrip(pool, { testid = 'materials-strip', compact = false } = {}) {
  return h('div', { class: `mat-strip ${compact ? 'compact' : ''}`, 'data-testid': testid },
    ...MATERIAL_TYPES.map((m) => matChip(m, pool?.[m] || 0, { testid: `${testid}-${m}`, cls: (pool?.[m] || 0) ? '' : 'zero' })));
}

/** A bundle [{material, qty}] as chips. */
export function bundleRow(bundle, testid) {
  return h('div', { class: 'bundle-row', 'data-testid': testid }, ...(bundle || []).map((b) => matChip(b.material, b.qty, { testid: testid ? `${testid}-${b.material}` : null })));
}
export const bundleText = (bundle) => (bundle || []).map((b) => `${matName(b.material)} ×${b.qty}`).join(', ');

/** Materials panel (pause menu / HUD): six counters + short explanation. */
export function materialsBody(run) {
  const total = MATERIAL_TYPES.reduce((n, m) => n + (run.materials?.[m] || 0), 0);
  return [
    materialsStrip(run.materials, { testid: 'materials-panel' }),
    h('p', { class: 'dim', style: { fontSize: '0.76rem', margin: '6px 0 0' } }, total ? t('mats.hint') : t('mats.none')),
  ];
}
