// Small DOM toolkit. Text only ever enters through text nodes, styles through the CSSOM, so a strict CSP holds.
import { LOC_WORLD } from '../locale/world.js';
import { LOC_ENEMIES } from '../locale/enemies.js';
import { LOC_ITEMS } from '../locale/items.js';
import { LOC_SKILLS } from '../locale/skills.js';
import { LOC_META } from '../locale/meta.js';
import { LOC_UI } from '../locale/ui.js';
import { iconCanvas } from '../render/cache.js';
export const DICT = Object.assign({}, LOC_WORLD, LOC_ENEMIES, LOC_ITEMS, LOC_SKILLS, LOC_META, LOC_UI);
export const I18N = { i: 0, missing: new Set() };
export function setLang(l) { I18N.i = l === 'en' ? 1 : 0; document.documentElement.lang = l; }
export const lang = () => (I18N.i ? 'en' : 'tr');
export function t(k, v) { const e = DICT[k]; if (!e) { I18N.missing.add(k); return k; } let s = e[I18N.i] || e[1]; if (v) s = s.replace(/\{(\w+)\}/g, (m, n) => (v[n] == null ? m : v[n])); return s; }
export const n0 = (x) => { x = Math.round(x); const l = I18N.i ? 'en-US' : 'tr-TR'; return Math.abs(x) >= 1e6 ? (x / 1e6).toLocaleString(l, { maximumFractionDigits: 2 }) + 'M' : Math.abs(x) >= 1e5 ? (x / 1e3).toLocaleString(l, { maximumFractionDigits: 1 }) + 'K' : x.toLocaleString(l); };
export const n1 = (x) => (Math.round(x * 10) / 10).toLocaleString(I18N.i ? 'en-US' : 'tr-TR', { maximumFractionDigits: 1 });
export const pct = (x) => (I18N.i ? n1(x) + '%' : '%' + n1(x));
export function dur(s) { s = Math.max(0, Math.round(s)); const H = Math.floor(s / 3600), M = Math.floor(s % 3600 / 60), h = t('u.h'), m = t('u.m'), c = t('u.s'); return H ? H + ' ' + h + (M ? ' ' + M + ' ' + m : '') : M ? M + ' ' + m + (s % 60 && M < 10 ? ' ' + s % 60 + ' ' + c : '') : s + ' ' + c; }
// h('button.btn.gold', {onclick, 'aria-label': ...}, 'text', node, [nodes])
export function h(sel, a, ...kids) {
  const p = sel.split('.'), e = document.createElement(p[0] || 'div'); if (p.length > 1) e.className = p.slice(1).join(' ');
  if (a != null && (typeof a !== 'object' || Array.isArray(a) || a instanceof Node)) { kids.unshift(a); a = null; }
  if (a) for (const k in a) { const v = a[k]; if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'cls') { if (v) for (const c of v.split(' ')) if (c) e.classList.add(c); } else if (k === 'css') for (const q in v) e.style.setProperty(q, v[q]); else if (k === 'value') e.value = v; else if (k === 'checked') e.checked = !!v; else e.setAttribute(k, v === true ? '' : v); }
  if (p[0] === 'button' && !e.getAttribute('type')) e.type = 'button'; add(e, kids); return e;
}
export function add(e, kids) { for (const k of kids) { if (k == null || k === false || k === '') continue; if (Array.isArray(k)) add(e, k); else e.append(k instanceof Node ? k : String(k)); } return e; }
export function ic(k, s, cls) { const c = iconCanvas(k), e = document.createElement('canvas'); e.width = c.width; e.height = c.height; e.getContext('2d').drawImage(c, 0, 0); s = s || 1; e.style.width = c.width * s + 'px'; e.style.height = c.height * s + 'px'; e.className = 'ic' + (cls ? ' ' + cls : ''); e.setAttribute('aria-hidden', 'true'); return e; }
export function canvasOf(src, s, cls) { const e = document.createElement('canvas'); e.width = src.width; e.height = src.height; e.getContext('2d').drawImage(src, 0, 0); s = s || 1; e.style.width = src.width * s + 'px'; e.style.height = src.height * s + 'px'; e.className = 'ic' + (cls ? ' ' + cls : ''); e.setAttribute('aria-hidden', 'true'); return e; }
export const btn = (label, fn, a, ...kids) => h('button.btn', Object.assign({ onclick: fn }, a), ...kids, label ? h('span', label) : null);
export const bar = (cls, v, txt) => h('div.bar.' + cls, { role: 'img', 'aria-label': txt || pct(v * 100) }, h('i', { css: { '--v': Math.max(0, Math.min(1, v)) } }), txt ? h('b', txt) : null);
export const kv = (k, v, cls) => h('div.kv', { cls }, h('span', k), h('b', v));
export const tag = (txt, cls) => h('span.tag', { cls }, txt);
export const sect = (title, ...kids) => h('section.sect', h('h3', title), ...kids);
