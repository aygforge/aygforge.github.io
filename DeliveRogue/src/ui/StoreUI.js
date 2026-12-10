// ui/StoreUI.js — Phase 12 coin store (5 IAP products). Opened from the TopBar "+" button, which exists only when the
// platform reports billing as available (native Android bridge, or the debug-only test stub). Prices come from the
// store (localized); the USD value is only a reference. Coins are granted by Store.onTransaction on a verified
// purchase — never by this UI.
import { T } from '../core/i18n.js';
import { Store } from '../systems/Monetization.js';
import { icon } from './icons.js';
import { btn, fmtNum } from './UITheme.js';

let el = null, onChange = () => {}, prices = {}, msg = '';
function render() {
  if (!el) return;
  el.innerHTML = `<div class="st-box p-card p-navy" role="dialog" aria-label="${T('store')}"><div class="st-h"><b>${T('store')}</b>${btn('<b style="font-size:22px;line-height:1">✕</b>', `data-st="close" aria-label="${T('back')}"`, 'steel', 'icon')}</div>
    <p class="st-note">${T('storeNote')}</p>
    ${Store.products.map(p => { const own = p.type === 'once' && Store.owned(p.id);
      return `<div class="st-p p-card ${own ? 'p-steel' : 'p-gold'}"><div><b>${T('iap_' + p.id)}</b><small>${icon('coin')}${fmtNum(p.coins)}${p.badge ? ' + ' + T('badge_' + p.badge) : ''}${p.type === 'once' ? ' · ' + T('iap_once') : ''}</small></div>
        ${own ? `<span class="ms-done">${T('owned')}</span>` : btn(prices[p.id] || `$${p.usd.toFixed(2)}`, `data-st="buy" data-id="${p.id}"`, 'teal', 'sm')}</div>`; }).join('')}
    ${msg ? `<div class="st-msg">${msg}</div>` : ''}
    <div class="st-f">${btn(T('restore'), 'data-st="restore"', 'steel', 'sm')}</div></div>`;
}
async function onClick(e) {
  const b = e.target.closest('[data-st]'); if (!b) { if (e.target === el) close(); return; }
  const a = b.dataset.st;
  if (a === 'close') { close(); return; }
  if (b.disabled) return; b.disabled = true;
  if (a === 'buy') { const r = await Store.purchase(b.dataset.id); msg = T('iapSt_' + r.status); }
  else if (a === 'restore') { const r = await Store.restore(); msg = r.ok ? T('restored', r.n) : T('iapSt_failed'); }
  render(); onChange();
}
export function close() { if (el) { el.parentNode.removeChild(el); el = null; } }
export async function open(changed) {
  onChange = changed || (() => {}); msg = '';
  if (!el) { el = document.createElement('div'); el.className = 'st-modal'; el.addEventListener('click', onClick); document.body.appendChild(el); }
  render(); try { prices = await Store.prices(); } catch (e) { prices = {}; } render();
}
export const StoreUI = { open, close, get isOpen() { return !!el; } };
