import { createStage } from '../stage.js'; import { Atlas } from '../builder.js'; import { innerTiles } from '../textures.js'; import { BUILD } from '../scraps.js'; import { MAT, TUNE } from '../soft.js'; import { ShredView } from '../shredview.js';
(async () => {
  await Promise.all(['400 20px "Disli Tabela"', '500 20px Rubik', '700 20px Rubik'].map(f => document.fonts.load(f, 'DİŞLİ ğüşöç')));
  const st = createStage(document.getElementById('c')); st.auto = false; const at = new Atlas(2048); innerTiles(at); const P = {}; const info = [];
  const only = null; for (const k in BUILD) { const t = performance.now(); P[k] = BUILD[k](at); info.push(k + ':' + P[k].cells + 'c/' + P[k].nodes + 'n/' + (P[k].st.length / 3) + 's ' + P[k].size.map(v => v.toFixed(1)).join('×') + ' ' + (performance.now() - t).toFixed(0) + 'ms'); }
  const v = new ShredView(st, at, { events(ev) { for (const e of ev) { cnt[e.t] = (cnt[e.t] || 0) + 1; } } }); const cnt = {}; st.onResize = (w, h) => v.resize(w, h); st.resize();
  window.G = { MAT, TUNE, v, P, st, cnt, info, at, ay: at.y + at.rowH, drop: (k, x, z, y) => v.spawn({ rot: k === 'klavye' ? [0.8, 0, 0] : [0, 0, 0] }, P[k], x, z, y), step(n, dt = 1 / 60) { const t = performance.now(); for (let i = 0; i < n; i++) v.update(dt); return performance.now() - t; }, draw() { v.render(); } }; window.ready = true;
})();
