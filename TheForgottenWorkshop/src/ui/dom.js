// Tiny DOM helpers + original inline SVG icon set (stroke = currentColor).
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  }
  return el;
}

const S = (body) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
export const ICONS = {
  forward: S('<path d="M24 38V12"/><path d="M12 22l12-12 12 12"/>'),
  back: S('<path d="M24 10v26"/><path d="M12 26l12 12 12-12"/>'),
  turnLeft: S('<path d="M34 38V24c0-6-4-10-10-10H12"/><path d="M19 6l-8 8 8 8"/>'),
  turnRight: S('<path d="M14 38V24c0-6 4-10 10-10h12"/><path d="M29 6l8 8-8 8"/>'),
  interact: S('<path d="M17 25V11a3 3 0 016 0v11"/><path d="M23 21v-3a3 3 0 016 0v4"/><path d="M29 21a3 3 0 016 0v6c0 7-5 12-11 12h-2c-5 0-8-3-10-7l-4-7a3 3 0 015-3l3 4"/>'),
  satchel: S('<path d="M10 18h28l-2 20H12z"/><path d="M18 18v-4a6 6 0 0112 0v4"/><path d="M20 26h8"/>'),
  pause: S('<path d="M17 12v24M31 12v24"/>'),
  map: S('<path d="M6 12l12-4 12 4 12-4v28l-12 4-12-4-12 4z"/><path d="M18 8v28M30 12v28"/>'),
  close: S('<path d="M12 12l24 24M36 12L12 36"/>'),
  gear: S('<circle cx="24" cy="24" r="6"/><path d="M24 6v6M24 36v6M6 24h6M36 24h6M11 11l4 4M33 33l4 4M37 11l-4 4M15 33l-4 4"/>'),
  rotate: S('<rect x="14" y="6" width="20" height="36" rx="3"/><path d="M40 30a16 16 0 01-14 12"/><path d="M24 40l3 3-3 3"/>'),
  dice: S('<rect x="8" y="8" width="32" height="32" rx="6"/><circle cx="17" cy="17" r="1.5" fill="currentColor"/><circle cx="31" cy="31" r="1.5" fill="currentColor"/><circle cx="24" cy="24" r="1.5" fill="currentColor"/>'),
  expand: S('<path d="M8 18V8h10M30 8h10v10M40 30v10H30M18 40H8V30"/>'),
};

export function iconBtn(icon, cls, label, attrs = {}) {
  return h('button', { class: `btn ${cls || ''}`, type: 'button', 'aria-label': label, title: label, html: ICONS[icon], ...attrs });
}

/**
 * Touch-first press binding: fires on pointerdown, captures the pointer, reports release
 * (pointerup/cancel/lostcapture) so hold-to-walk never sticks. Returns unbind.
 */
export function bindPress(el, { onPress, onRelease, onTap } = {}) {
  let activeId = null;
  const down = (e) => {
    if (activeId !== null || (e.button !== undefined && e.button > 0)) return;
    activeId = e.pointerId;
    try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    el.classList.add('pressed');
    e.preventDefault();
    onPress?.(e);
  };
  const up = (e, cancelled) => {
    if (e.pointerId !== activeId) return;
    activeId = null;
    el.classList.remove('pressed');
    onRelease?.(e, cancelled);
    if (!cancelled) onTap?.(e);
  };
  const onUp = (e) => up(e, false);
  const onCancel = (e) => up(e, true);
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onCancel);
  el.addEventListener('lostpointercapture', onCancel);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  return () => {
    el.removeEventListener('pointerdown', down);
    el.removeEventListener('pointerup', onUp);
    el.removeEventListener('pointercancel', onCancel);
    el.removeEventListener('lostpointercapture', onCancel);
  };
}

/** Simple click-style activation for menu buttons (tap = pointerup inside). */
export function onTap(el, fn) {
  el.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); fn(e); });
  return el;
}
