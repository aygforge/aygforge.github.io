// Small DOM helpers. Text always enters through text nodes, never through markup.
import { iconCanvas, iconN, hasIcon } from '../render/icons.js';
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export function h(tag, p, ...kids) {
  const e = document.createElement(tag); if (p) for (const k in p) { const v = p[k]; if (v === undefined || v === null || v === false) continue; if (k === 'class') e.className = v; else if (k === 'style') { if (typeof v === 'string') e.style.cssText = v; else for (const s in v) s[0] === '-' ? e.style.setProperty(s, v[s]) : e.style[s] = v[s]; } else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'value' || k === 'checked' || k === 'selected') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
  add(e, kids); return e;
}
export function add(e, kids) { for (const k of kids) { if (k === null || k === undefined || k === false) continue; if (Array.isArray(k)) add(e, k); else e.appendChild(k instanceof Node ? k : document.createTextNode(String(k))); } return e; }
export function fill(e, ...kids) { e.textContent = ''; return add(e, kids); }
// ---------- icons: heavy ones are painted a few per frame ----------
let rem = 16;
export const setRem = v => { rem = v; };
export const remPx = () => rem;
const queue = []; const HEAVY = { unit: 1, bust: 1, enemy: 1 };
function paint(c, kind, id, n, x) { const s = iconCanvas(kind, id, n, x); c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0); }
export const uiPx = n => n * rem / 8 + 'px'; // interface pixels -> css
export function icon(kind, id, size = 1.5, x = 0, cls = '') { // wanted size in rem; the picture is painted at the nearest size that needs no stretching. Small unit icons show head and shoulders
  const n = iconN(kind, size * 8), k = kind === 'unit' && n < 44 ? 'bust' : kind, c = h('canvas', { class: 'ic ' + cls, style: { width: uiPx(n), height: uiPx(n) }, 'aria-hidden': 'true' });
  if (HEAVY[k] && !hasIcon(k, id, n, x)) { c.width = c.height = 1; queue.push([c, k, id, n, x]); } else paint(c, k, id, n, x); return c;
}
export const glyphI = (name, size = 1.3, color = '#E8EEF2', cls = '') => icon('glyph', name, size, color, cls);
export function pumpIcons(ms = 6) { const t = performance.now(); while (queue.length && performance.now() - t < ms) { const q = queue.shift(); if (q[0].isConnected || q[5]) paint(...q); else if (!q[6]) { q[6] = 1; queue.push(q); if (queue.every(z => z[6])) { queue.length = 0; } } } return queue.length; }
export const iconsPending = () => queue.length;
// ---------- focus ----------
const FOC = 'button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea,[tabindex="0"]';
export const focusables = root => $$(FOC, root).filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; });
export function moveFocus(root, dx, dy) { // nearest control in the pressed direction
  const L = focusables(root); if (!L.length) return false; const cur = document.activeElement; if (!cur || !root.contains(cur) || cur === document.body) { const a = L.find(e => e.hasAttribute('autofocus')) || L.find(e => e.classList.contains('go')) || L[0]; a.focus(); return true; }
  const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best = null, bs = 1e9;
  for (const e of L) { if (e === cur) continue; const b = e.getBoundingClientRect(), bx = Math.max(b.left, Math.min(ax, b.right)), by = Math.max(b.top, Math.min(ay, b.bottom)), cx = b.left + b.width / 2, cy = b.top + b.height / 2, fx = dx ? cx - ax : bx - ax, fy = dy ? cy - ay : by - ay, along = fx * dx + fy * dy, side = Math.abs(dx ? fy : fx); if (along < 4) continue; const s = along + side * 2.4; if (s < bs) { bs = s; best = e; } }
  if (!best) return false; best.focus(); best.scrollIntoView({ block: 'nearest', inline: 'nearest' }); return true;
}
export function clampStr(s, n) { return s.length > n ? s.slice(0, n - 1) + '…' : s; }
