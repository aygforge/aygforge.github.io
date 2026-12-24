// Shared view pieces.
import { h, pix } from './dom.js';
import { icon, crest, badge, cargoIcon } from '../art/icons.js';
import { coach, loco } from '../art/trains.js';
import { mkCanvas, render } from '../art/raster.js';
import { TRAINS, WAGONS, LOCO_LEN, VIS } from '../data/registries.js';
import { wagon } from '../art/trains.js';
import { iso } from '../art/ground.js';
import { _ } from './i18n.js';
import { layout } from './app.js';
export const ic = (n, s = 1, cls) => pix(icon(n), s, cls);
export const btn = (label, f, o = {}) => h('button', { class: 'btn ' + (o.c || ''), onclick: f, disabled: !!o.off, title: o.t, 'aria-label': o.al, 'aria-pressed': o.on === undefined ? undefined : String(!!o.on), 'data-first': o.first, 'data-id': o.id }, o.i ? ic(o.i, o.is || 1) : null, label ? h('span', {}, label) : null);
export const tabs = (L, cur, f) => h('div', { class: 'tabs', role: 'tablist' }, L.map(([k, s, i]) => h('button', { class: 'tab' + (k === cur ? ' on' : ''), role: 'tab', 'aria-selected': String(k === cur), onclick: () => f(k), 'data-id': 'tab-' + k }, i ? ic(i) : null, h('span', {}, s))));
export const stat = (k, v, o = {}) => h('div', { class: 'stat ' + (o.c || '') }, h('span', { class: 'k' }, o.i ? ic(o.i) : null, k), h('b', { class: 'v' }, v), o.s ? h('small', {}, o.s) : null);
export const grid = (...c) => h('div', { class: 'stats' }, c);
export const sec = (t, ...c) => h('section', { class: 'sec' }, t ? h('h3', {}, t) : null, c);
export const note = (s, c = '', i) => h('p', { class: 'note ' + c }, i ? ic(i) : null, h('span', {}, s));
export const bar = (v, o = {}) => h('div', { class: 'bar ' + (o.c || ''), role: 'img', 'aria-label': Math.round(v * 100) + '%' }, h('i', { style: 'width:' + Math.max(0, Math.min(100, v * 100)).toFixed(1) + '%' }));
export const row = (o, ...c) => h(o.f ? 'button' : 'div', { class: 'row ' + (o.c || ''), onclick: o.f || null, disabled: !!o.off, 'data-id': o.id, key: o.key }, c);
export const field = (l, ...c) => h('label', { class: 'field' }, h('span', { class: 'fl' }, l), c);
export const stepper = (v, less, more, o = {}) => h('div', { class: 'stepper' }, h('button', { class: 'btn sq', onclick: less, disabled: !!o.min, 'aria-label': _('Azalt', 'Decrease') }, ic('minus')), h('b', {}, v), h('button', { class: 'btn sq', onclick: more, disabled: !!o.max, 'aria-label': _('Artır', 'Increase'), 'data-id': o.id }, ic('plus')));
export const choice = (L, cur, f, o = {}) => h('div', { class: 'choice ' + (o.c || '') }, L.map(([k, s, i, off]) => h('button', { class: 'chip' + (k === cur ? ' on' : ''), 'aria-pressed': String(k === cur), disabled: !!off, onclick: () => f(k), 'data-id': (o.id || 'c') + '-' + k }, i ? ic(i) : null, h('span', {}, s))));
export const toggle = (s, on, f, o = {}) => h('button', { class: 'tog' + (on ? ' on' : ''), role: 'switch', 'aria-checked': String(!!on), onclick: () => f(!on), disabled: !!o.off, 'data-id': o.id }, h('i', {}), o.i ? ic(o.i) : null, h('span', {}, s));
export const crestV = (c, s = 1) => pix(crest(c.crest, c.c1, c.c2), s, 'crest');
export const cg = (c, s = 1) => pix(c === '*' ? icon('freight') : cargoIcon(c), s, 'cargo');
export const bdg = (k, id, on, s = 1.5) => pix(badge(k, id, on), s);
export const cond = v => (v >= 60 ? 'good' : v >= 45 ? 'warn' : 'bad');
// side view strip of the real consist, composed from the same models as the map
const strips = new Map(); export function strip(model, wag, c1, c2, cargoK, max = 99) {
  const k = model + JSON.stringify(wag || []) + c1 + c2 + cargoK + max; if (strips.has(k)) return strips.get(k); const m = TRAINS[model], L = [], TW = 64, y = 0; if (!m.fr) { const l = m.len / m.cars * VIS; for (let i = 0; i < m.cars && i < max; i++) L.push([render(coach(model, i, c1, c2), TW, i === m.cars - 1 ? Math.PI : 0, { edge: 0.3 }), l]); } else { L.push([render(loco(model, c1, c2), TW, 0, { edge: 0.3 }), LOCO_LEN * VIS]); let i = 0; for (const [w, n] of wag || []) for (let j = 0; j < n && i < max; j++, i++) L.push([render(wagon(w, cargoK ? 2 : 0, cargoK && WAGONS[w].cargo.includes(cargoK) ? cargoK : null, c1, i), TW, 0, { edge: 0.3 }), WAGONS[w].len * VIS]); }
  let x = 0; const P = []; for (const [s, l] of L) { const p = iso(-(x + l / 2), y, 0, TW); P.push([s, p[0] - s.ox, p[1] - s.oy]); x += l; } const x0 = Math.min(...P.map(p => p[1])), y0 = Math.min(...P.map(p => p[2])), x1 = Math.max(...P.map(p => p[1] + p[0].w)), y1 = Math.max(...P.map(p => p[2] + p[0].h)), c = mkCanvas(Math.ceil(x1 - x0), Math.ceil(y1 - y0)), g = c.getContext('2d'); for (const [s, X, Y] of P.reverse()) g.drawImage(s.c, Math.round(X - x0), Math.round(Y - y0)); strips.set(k, c); if (strips.size > 160) strips.delete(strips.keys().next().value); return c;
}
export const trainPic = (model, wag, c1, c2, cargoK, max, s = 1) => pix(strip(model, wag, c1, c2, cargoK, max), s, 'tpic');
export function hero(model, wag, c1, c2, cargoK) { const c = strip(model, wag, c1, c2, cargoK), W = layout().panelW - 34, s = Math.max(0.5, Math.floor(Math.min(2.5, W / c.width, 70 / c.height) * 2) / 2); return h('div', { class: 'hero' }, pix(c, s, 'tpic')); }
export { h, pix };
