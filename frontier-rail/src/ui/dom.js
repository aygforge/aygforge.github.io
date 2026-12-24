// Tiny retained-mode view layer: plain nodes, in-place patching (scroll, focus and running taps survive refreshes).
const flat = (c, o = []) => { for (const x of c) { if (x === null || x === undefined || x === false || x === true) continue; if (Array.isArray(x)) flat(x, o); else o.push(typeof x === 'object' ? x : String(x)); } return o; };
export { flat };
export const h = (t, p, ...c) => ({ t, p: p || {}, c: flat(c) });
let ids = 0; const srcId = c => c.__pid || (c.__pid = ++ids);
export const pix = (src, s = 1, cls = '') => ({ t: 'canvas', p: { class: 'px ' + cls, 'aria-hidden': 'true' }, c: [], cv: { k: srcId(src) + '|' + s, w: src.width, h: src.height, s, draw: g => g.drawImage(src, 0, 0) } });
export const cvs = (k, w, H, draw, p = {}) => ({ t: 'canvas', p, c: [], cv: { k, w, h: H, s: 0, draw } });
function setP(e, k, v, old) {
  if (k.startsWith('on')) { e[k] = v || null; return; } if (k === 'value') { if (e.value !== String(v) && document.activeElement !== e) e.value = v; return; } if (k === 'checked' || k === 'disabled' || k === 'selected') { if (e[k] !== !!v) e[k] = !!v; return; }
  if (v === old) return; if (v === undefined || v === null || v === false) e.removeAttribute(k); else e.setAttribute(k, v === true ? '' : v);
}
function make(v) { if (typeof v === 'string') return document.createTextNode(v); const e = document.createElement(v.t); e.__p = {}; apply(e, v); return e; }
function apply(e, v) {
  const p = v.p, o = e.__p; if (v.cv && e.__ck !== v.cv.k) { e.__ck = v.cv.k; e.width = v.cv.w; e.height = v.cv.h; if (v.cv.s) { e.style.width = v.cv.w * v.cv.s + 'px'; e.style.height = v.cv.h * v.cv.s + 'px'; } const g = e.getContext('2d'); g.imageSmoothingEnabled = false; v.cv.draw(g, e); }
  for (const k in o) if (!(k in p)) setP(e, k, null, o[k]); for (const k in p) if (k !== 'value') setP(e, k, p[k], o[k]); e.__p = p; if (v.t !== 'textarea') patch(e, v.c); if ('value' in p) setP(e, 'value', p.value);
}
export function patch(par, L) {
  let n = par.firstChild; for (const v of L) {
    if (n && (typeof v === 'string' ? n.nodeType === 3 : n.nodeType === 1 && n.localName === v.t && (n.__p || {}).key === v.p.key)) { if (typeof v === 'string') { if (n.data !== v) n.data = v; } else apply(n, v); n = n.nextSibling; continue; }
    if (n && typeof v !== 'string' && v.p.key !== undefined) { let m = n.nextSibling; while (m && !(m.nodeType === 1 && m.localName === v.t && (m.__p || {}).key === v.p.key)) m = m.nextSibling; if (m) { while (n !== m) { const x = n.nextSibling; par.removeChild(n); n = x; } apply(n, v); n = n.nextSibling; continue; } }
    const e = make(v); if (n) { par.replaceChild(e, n); n = e.nextSibling; } else par.appendChild(e);
  } while (n) { const x = n.nextSibling; par.removeChild(n); n = x; }
}
