import { hydrate } from './core/sim.js';
import { A, cmd, tick, start, open, select, setSpeed, goto, init, refreshSlots, redraw } from './ui/app.js';
import './ui/build.js'; import './ui/inspect.js'; import './ui/routes.js'; import './ui/fleet.js'; import './ui/finance.js'; import './ui/company.js'; import './ui/menus.js'; import './ui/hud.js';
import { draw, routeEdges } from './ui/mapui.js';
import { buildDemo } from './ui/demo.js';
import { siteById } from './data/registries.js';
import { emblem } from './art/icons.js';
import { startTool, trackTool } from './ui/build.js';
if (__TEST__) Object.assign(globalThis, { A, cmd, siteById, tick, start, hydrate, open, select, setSpeed, goto, startTool, trackTool }); // stripped from the released file
A.draw = draw; A.routeEdges = routeEdges;
const wait = () => new Promise(r => requestAnimationFrame(() => r()));
(async () => {
  A.emblem = emblem(); await init(document.getElementById('app')); redraw(); await wait(); await wait();
  A.demo = buildDemo(); A.S = A.demo; A.scene.setState(A.demo); A.demoCam(); A.sp = 0; for (;;) { const k = A.scene.prepare(8, false); A.boot = 0.15 + k * 0.85; redraw(); if (k >= 1) break; await wait(); }
  await refreshSlots(); A.screen = 'menu'; A.sp = 0.25; redraw();
})().catch(e => { const d = document.getElementById('app'); d.textContent = (/^tr/i.test(navigator.language) ? 'Oyun başlatılamadı: ' : 'The game could not start: ') + (e && e.message); console.error(e); });
