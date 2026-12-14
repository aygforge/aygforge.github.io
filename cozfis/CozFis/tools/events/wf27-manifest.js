#!/usr/bin/env node
/* tools/events/wf27-manifest.js — WF27_ASSETS kayıt defterinden placeholder varlık manifestini üretir
   → assets/events/winter_fest_2027/asset_manifest.json  (Astra 6.3 nihai görselleri için iş listesi) */
'use strict';
const path = require('path'), fs = require('fs'); const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..');
(async () => {
  const server = require('../serve-lib.js').start(ROOT, 0); const port = await server.ready; const b = await chromium.launch(); const p = await b.newPage();
  await p.goto(`http://localhost:${port}/index.html`); await p.waitForFunction(() => typeof WF27_ASSETS !== 'undefined' && typeof Game !== 'undefined' && Game.scene);
  const list = await p.evaluate(() => Object.values(WF27_ASSETS.REG).map(a => { let size = a.size; try { const c = a.draw(); const cv = c.canvas ? c : null; if (c && c.w) size = [c.w, c.h]; } catch (e) { }
    const fn = a.category === 'fish' ? 'FISH_ART spec → fishPB("' + a.id.replace(/^fish_/, '') + '")' : a.category === 'icon' ? 'ICON_FN.' + a.id : a.category === 'decor' ? 'DECOR_FN.' + a.id.replace(/^decor_/, '') : a.category === 'tree' ? 'TREE_STAGE[' + a.id.slice(-1) + ']' : a.category === 'cosmetic_hat' ? 'HAT_FN.' + a.id.replace(/^hat_/, '') + ' (+ HAT_PORTRAIT_FN)' : 'REG["' + a.id + '"].draw';
    return { assetId: a.id, category: a.category, screens: a.screens, sourceFile: 'src/events/winter_fest_2027.assets.js', proceduralDrawFunction: fn, sizePx: size, status: a.status, finalArt: 'Astra 6.3 (bekleniyor) — aynı assetId ile değiştirilecek' }; }));
  const out = { event: 'winter_fest_2027', generated: new Date().toISOString().slice(0, 10), note: 'Tüm görseller prosedürel PLACEHOLDER. Etkileşim alanları ve kimlikler görsel değişince değişmez.', count: list.length, assets: list };
  const f = path.join(ROOT, 'assets/events/winter_fest_2027/asset_manifest.json'); fs.writeFileSync(f, JSON.stringify(out, null, 1)); console.log('manifest:', list.length, 'varlık →', path.relative(ROOT, f));
  await b.close(); server.close && server.close(); process.exit(0);
})();
