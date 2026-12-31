// Entry. The channel is 'store' unless the build tool writes another value: a release never unlocks itself.
import { App } from './ui/app.js';
const CHANNEL = 'store';
function boot() {
  try { const app = new App({ channel: CHANNEL, adapter: window.OrbforgeStore || null }).boot(); if (CHANNEL === 'qa') window.__of = app; } catch (e) { console.error(e); const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;display:grid;place-items:center;background:#0A0F18;color:#E8EEF2;font:600 18px system-ui;padding:2rem;text-align:center'; d.textContent = 'ORBFORGE: ' + (e && e.message ? e.message : 'start failed'); document.body.appendChild(d); }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
export const channel = CHANNEL;
