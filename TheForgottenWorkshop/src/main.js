// Entry point (shared by Vite dev/web build and the offline standalone IIFE bundle).
import './ui/styles.css';
import { App } from './core/app.js';

/* global __BUILD_INFO__ */
const buildInfo = typeof __BUILD_INFO__ !== 'undefined' ? __BUILD_INFO__ : { version: 'dev', phase: 1, mode: 'dev', contentVersion: '?', schemaVersion: 1 };

function start() {
  const root = document.getElementById('app');
  const app = new App(root, { buildInfo, query: new URLSearchParams(location.search) });
  window.__TFW_APP_BOOT__ = app.boot().catch((e) => {
    console.error(e);
    root.innerHTML = '';
    const pre = document.createElement('pre');
    pre.style.cssText = 'color:#f6e2b0;background:#140c07;padding:20px;white-space:pre-wrap;position:fixed;inset:0;margin:0;font:13px monospace';
    pre.textContent = 'The Forgotten Workshop failed to start.\n\n' + (e && e.stack ? e.stack : String(e));
    root.appendChild(pre);
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
