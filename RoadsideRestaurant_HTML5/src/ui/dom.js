// Küçük DOM yardımcıları. Metin daima textContent ile yazılır; HTML enjeksiyonu yolu yok.
import { t } from '../i18n/index.js';
import { dataUrl } from '../render/sprites.js';
import { icon, portrait, frame, FRAME_IDS, logo } from '../art/ui.js';
import { itemIcon, dishIcon, cropSprite, fishSprite } from '../art/food.js';
import { furnSprite } from '../art/furniture.js';
import { fit } from '../art/ui.js';
import { restaurant } from '../art/props.js';
import { charFrame, lookFor } from '../art/chars.js';

export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') e.className = v; else if (k === 'style') Object.assign(e.style, v); else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'data') Object.assign(e.dataset, v); else if (k in e && !['list', 'type', 'role', 'width', 'height'].includes(k)) e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  }
  add(e, kids); return e;
}
function add(e, kids) { for (const k of kids) { if (k === null || k === undefined || k === false) continue; if (Array.isArray(k)) add(e, k); else e.appendChild(typeof k === 'object' ? k : document.createTextNode(String(k))); } }
// Görsel kaynağı: 'ui:gold', 'item:potato', 'dish:x', 'furn:x', 'crop:x', 'fish:x', 'portrait:ada', 'char:farmer', 'rest:2'
export function src(id) {
  const [k, n, m] = id.split(':');
  return dataUrl(id, () => {
    switch (k) {
      case 'item': return itemIcon(n); case 'dish': return dishIcon(n);
      case 'furn': return fit(furnSprite(n, 0, 0, 0), 32, 32); case 'furnbig': return furnSprite(n, 0, 0, 0);
      case 'crop': return cropSprite(n, 3); case 'fish': return fishSprite(n); case 'portrait': return portrait(n, null, +(m || 0));
      case 'char': return charFrame(lookFor(n, +(m || 0)), 'idle', 'd', 0); case 'rest': return restaurant({ exp: +n, season: 'summer', night: false, lang: m || 'tr' });
      case 'frame': return frame(n); case 'logo': return logo(n);
    }
    return icon(n);
  });
}
export function pic(id, size = 24, cls = '', alt = '') { const [w, hh] = Array.isArray(size) ? size : [size, size]; return h('img', { class: 'px ' + cls, src: src(id), width: w, height: hh, alt, draggable: false, style: { width: w + 'px', height: hh + 'px' } }); }
export function btn(label, { icon: ic, on, tone = '', disabled = false, key = null, title = null, size = 22, cls = '', aria = null } = {}) {
  return h('button', { type: 'button', class: `btn ${tone ? 'btn-' + tone : ''} ${cls}`, disabled, onclick: on, data: key ? { key } : {}, title, 'aria-label': aria || (label ? null : title) }, ic ? pic(ic, size) : null, label ? h('span', {}, label) : null);
}
export const gold = (n, cls = '') => h('span', { class: 'gold ' + cls }, pic('ui:gold', 18), h('b', {}, String(n)));
export const meter = (k, tone = '') => h('div', { class: 'meter ' + tone, role: 'progressbar', 'aria-valuenow': Math.round(k * 100), 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('i', { style: { width: Math.round(Math.max(0, Math.min(1, k)) * 100) + '%' } }));
export const tag = (text, tone = '', ic = null) => h('span', { class: 'tag ' + tone }, ic ? pic(ic, 16) : null, text);
export const note = (text, tone = '', ic = 'ui:info') => h('p', { class: 'note ' + tone }, pic(ic, 20), h('span', {}, text));
export function injectFrames() { const r = document.documentElement.style; for (const f of FRAME_IDS) r.setProperty('--f-' + f.replace('_', '-'), `url(${dataUrl('frame:' + f, () => frame(f), 2)})`); }
export const need = (id, have, n) => h('span', { class: 'need ' + (have >= n ? 'ok' : 'miss') }, pic('item:' + id, 22), h('b', {}, `${have}/${n}`), h('span', { class: 'sr' }, t('item.' + id)));
export { t };
