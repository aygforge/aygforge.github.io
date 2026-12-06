#!/usr/bin/env node
/* tests/continue-save.js — v0.4.6: "Devam et" sonrası takılma
   Oyuncu bildirimi: "A drawing error occurred: Cannot set properties of null (setting 'moving')" — devam edilemiyor.
   Gerçek akış: oyun kaydedilir → sayfa (uygulama) yeniden açılır → ana menüde "Devam et". Rehberin her adımı (0–8, atlanmış dahil)
   × kayıt sahnesi (Kasaba, Ev, İskele) denenir: sayfa hatası / çizim hatası olmamalı, karakter kurulmuş olmalı, oyun ilerlemeli.
   Ek katmanlar: arayüz kurulumu hata verse de sahne kurulur; karakter bir şekilde kaybolursa sahne kendini onarır.
   Kullanım: node tests/continue-save.js  →  reports/continue_save.json                                                      */
'use strict';
const path = require('path'), fs = require('fs'); const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
(async () => {
  const server = require('../tools/serve-lib.js').start(ROOT, 0); const port = await server.ready;
  const b = await chromium.launch(); const out = { checks: {} };
  const ok = (k, v, info) => { out.checks[k] = { ok: !!v, info }; console.log((v ? '✔' : '✘') + ' ' + k + (info !== undefined ? '  ' + JSON.stringify(info).slice(0, 300) : '')); };
  const ready = p => p.waitForFunction(() => typeof Game !== 'undefined' && Game.scene && document.getElementById('boot').style.display === 'none');
  const fresh = async () => {
    const ctx = await b.newContext({ viewport: { width: 915, height: 412 } }); const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().split('\n')[0].slice(0, 200)); });
    await p.addInitScript(() => { if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i', 1); localStorage.clear(); localStorage.setItem('cozyfishing_lang_v1', 'en'); } });
    await p.goto(`http://localhost:${port}/index.html`); await ready(p); return { ctx, p, errs };
  };
  const saveAndReopen = async (p, src) => { await p.evaluate(async s => { beginNewGame({ name: 'C', body: 0, skin: 1, hair: 0, hairColor: 1, outfit: 'tisort', hat: 'klasik' }); (new Function(s))(); Save.now(); await new Promise(r => setTimeout(r, 400)); }, src); await p.reload(); await ready(p); };
  const cont = p => p.evaluate(async () => { let thrown = null; try { UI.A.continue.call(UI); } catch (e) { thrown = e.message; } const x0 = Game.scene.p ? Game.scene.p.x : null; await new Promise(r => setTimeout(r, 500));
    return { thrown, scene: Game.sceneName, hasP: Game.sceneName === 'PierFishing' ? true : !!Game.scene.p, drawErr: !!Game._errShown, t: +Game.t.toFixed(2), hud: !!document.querySelector('#hud .chip'), bar: document.querySelectorAll('#bottom button').length }; });
  /* 1) rehber adımı × sahne */
  const bad = []; let n = 0;
  for (const step of [0, 1, 2, 3, 4, 5, 6, 7, 8, 'skip']) for (const scene of ['Town', 'Home', 'PierFishing']) {
    const { ctx, p, errs } = await fresh();
    await saveAndReopen(p, `go(${JSON.stringify(scene)}, {}); ${step === 'skip' ? 'S.tutorial.v5.skipped = true;' : 'S.tutorial.v5.step = ' + step + ';'}`);
    errs.length = 0; const r = await cont(p); n++;
    if (r.thrown || !r.hasP || r.drawErr || r.scene !== scene || !(r.t > 0.2) || !r.hud || !r.bar || errs.length) bad.push({ step, scene, r, errs: errs.slice(0, 2) });
    if (step === 1 && scene === 'Town') { const arrow = await p.evaluate(async () => { await new Promise(x => setTimeout(x, 300)); return !!document.querySelector('.v5tut-target, [class*=v5tut]'); }); out.arrow = arrow; }
    await ctx.close();
  }
  ok(`kaydet → yeniden aç → "Devam et": rehberin her adımı × Kasaba/Ev/İskele (${n} durum) hatasız; karakter, HUD ve alt çubuk kurulur`, bad.length === 0, bad.slice(0, 3));
  /* 2) arayüz kurulumu hata verse de sahne kurulur */
  { const { ctx, p, errs } = await fresh(); await saveAndReopen(p, "go('Town', {});");
    const r = await p.evaluate(async () => { const h = UI.hud; let once = true; UI.hud = function () { if (once) { once = false; throw new Error('test: HUD hatası'); } return h.apply(this, arguments); }; let thrown = null; try { UI.A.continue.call(UI); } catch (e) { thrown = e.message; } UI.hud = h; await new Promise(x => setTimeout(x, 400)); return { thrown, hasP: !!Game.scene.p, drawErr: !!Game._errShown, hud: !!document.querySelector('#hud .chip') }; });
    ok('arayüz kurulumu (HUD) hata verse de sahne kurulur, HUD sonra yeniden çizilir, çizim hatası yok', !r.thrown && r.hasP && !r.drawErr && r.hud, Object.assign(r, { errs: errs.filter(e => !/test: HUD/.test(e)).slice(0, 2) }));
    await ctx.close(); }
  /* 3) karakter kaybolursa sahne kendini onarır */
  { const { ctx, p } = await fresh(); await saveAndReopen(p, "go('Town', {});");
    const r = await p.evaluate(async () => { UI.A.continue.call(UI); await new Promise(x => setTimeout(x, 200)); const res = {}; for (const n of ['Town', 'Home']) { go(n, {}); Game.scene.p = null; await new Promise(x => setTimeout(x, 200)); res[n] = !!Game.scene.p; } res.drawErr = !!Game._errShown; return res; });
    ok('Kasaba/Ev karakteri yoksa sahne kendini yeniden kurar (çizim hatası yok)', r.Town && r.Home && !r.drawErr, r);
    await ctx.close(); }
  out.pass = Object.values(out.checks).every(c => c.ok);
  fs.writeFileSync(path.join(ROOT, 'reports/continue_save.json'), JSON.stringify(out, null, 1));
  await b.close(); server.close(); process.exit(out.pass ? 0 : 2);
})().catch(e => { console.error(e); process.exit(1); });
