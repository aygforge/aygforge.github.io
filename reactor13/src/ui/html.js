// Tagged templates that escape by default, and a small keyed DOM morph so focus, scroll and hover survive updates.
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
class Html { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = (s) => new Html(s);
const out = (v) => (v === null || v === undefined || v === false || v === true ? '' : v instanceof Html ? v.s : Array.isArray(v) ? v.map(out).join('') : String(v).replace(/[&<>"']/g, (c) => ESC[c]));
export const html = (parts, ...vals) => new Html(parts.reduce((a, p, i) => a + p + (i < vals.length ? out(vals[i]) : ''), ''));

const keyOf = (n) => (n.nodeType === 1 ? n.getAttribute('data-key') : null);
function syncAttrs(a, b) {
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
  for (const { name, value } of b.attributes) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  if (a.tagName === 'INPUT' && a !== document.activeElement) { if (a.type === 'checkbox') a.checked = b.hasAttribute('checked'); else if (b.hasAttribute('value')) a.value = b.getAttribute('value'); }
}
function morphNode(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName || keyOf(a) !== keyOf(b)) { a.replaceWith(b); return; }
  if (a.nodeType === 3) { if (a.data !== b.data) a.data = b.data; return; }
  if (a.nodeType !== 1) return;
  syncAttrs(a, b);
  if (a.tagName !== 'CANVAS' && !a.hasAttribute('data-static')) morphChildren(a, b);
}
export function morphChildren(a, b) {
  const keyed = new Map(); for (const n of a.childNodes) if (keyOf(n)) keyed.set(keyOf(n), n);
  let cur = a.firstChild;
  for (const nb of [...b.childNodes]) {
    const k = keyOf(nb); const hit = k ? keyed.get(k) : null;
    if (hit) { if (hit !== cur) a.insertBefore(hit, cur); else cur = cur.nextSibling; morphNode(hit, nb); keyed.delete(k); continue; }
    if (!cur || (keyOf(cur) && keyed.has(keyOf(cur)))) { a.insertBefore(nb, cur); continue; }
    const next = cur.nextSibling; morphNode(cur, nb); cur = next;
  }
  while (cur) { const next = cur.nextSibling; cur.remove(); cur = next; }
}
export function render(root, tpl) { const tmp = document.createElement('template'); tmp.innerHTML = tpl.s; morphChildren(root, tmp.content); }
