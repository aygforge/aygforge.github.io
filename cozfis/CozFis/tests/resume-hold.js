#!/usr/bin/env node
/* tests/resume-hold.js — v0.4.3: (1) arka plandan dönüşte karanlık ekran, (2) bırakılınca durmayan yürüme.
   (1) Android'in GPU içeriğini atması, önbellekteki tüm canvas'lar boşaltılarak taklit edilir; ekranın gerçekten karardığı
       ölçülür, sonra yerel 'resume' (sahte Capacitor köprüsü) ve tarayıcı 'visibilitychange' ile görüntünün geri geldiği sınanır.
   (2) Gerçek dokunuşla ▶ basılı tutulur, tutarken alt çubuk yeniden çizilir (kapı önü), parmak kalkınca karakter durmalı;
       ayrıca arka plana geçiş ve odak kaybında yürüme durmalı.
   Kullanım: node tests/resume-hold.js  →  reports/resume_hold.json                                                           */
'use strict';
const path = require('path'), fs = require('fs'); const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const MOCK = () => {
  const L = {}; const mk = name => new Proxy({}, { get(_, m) { if (m === 'addListener') return (ev, cb) => { (L[name + ':' + ev] = L[name + ':' + ev] || []).push(cb); return Promise.resolve({ remove() { } }); }; return () => Promise.resolve({}); } });
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { App: mk('App'), Filesystem: mk('Filesystem'), Share: mk('Share'), Haptics: mk('Haptics') } };
  window.__fire = (k, d) => (L[k] || []).forEach(cb => cb(d));
  try { localStorage.clear(); localStorage.setItem('cozyfishing_lang_v1', 'tr'); } catch (e) { }
};
(async () => {
  const server = require('../tools/serve-lib.js').start(ROOT, 0); const port = await server.ready;
  const b = await chromium.launch(); const out = { checks: {} };
  const ok = (k, v, info) => { out.checks[k] = { ok: !!v, info }; console.log((v ? '✔' : '✘') + ' ' + k + (info !== undefined ? '  ' + JSON.stringify(info).slice(0, 240) : '')); };
  const p = await b.newPage({ viewport: { width: 915, height: 412 }, hasTouch: true, isMobile: true }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(MOCK);
  await p.goto(`http://localhost:${port}/index.html`);
  await p.waitForFunction(() => typeof Game !== 'undefined' && Game.scene && document.getElementById('boot').style.display === 'none');
  await p.evaluate(() => {
    beginNewGame({ name: 'R', body: 0, skin: 1, hair: 0, hairColor: 1, outfit: 'tisort', hat: 'klasik' }); S.tutorial.v5.skipped = true; go('Town', {});
    /* v0.4.7: yeni liman çizimi su/gökyüzünü her karede doğrudan boyadığından "zemin rengi" ölçütü yetmez; önbellek kaybını
       görünür kılmak için kare, kayıptan önceki kareyle karşılaştırılır (__diff: farklı piksel oranı). __lit de korunur. */
    window.__frame = () => { Game.fade = 0; G.setTransform(1, 0, 0, 1, 0, 0); G.globalAlpha = 1; G.fillStyle = '#100c18'; G.fillRect(0, 0, LW, LH); Game.scene.render(G, 0); return G.getImageData(0, 0, LW, LH).data; };
    window.__diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 30) n++; return +(n / (a.length / 4)).toFixed(3); };
    window.__lit = () => { Game.fade = 0; G.setTransform(1, 0, 0, 1, 0, 0); G.globalAlpha = 1; G.fillStyle = '#100c18'; G.fillRect(0, 0, LW, LH); Game.scene.render(G, 0); const d = G.getImageData(0, 0, LW, LH).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - 16) + Math.abs(d[i + 1] - 12) + Math.abs(d[i + 2] - 24) > 30) n++; return +(n / (LW * LH)).toFixed(3); };
    /* Android'in GPU içeriğini atması: önbellekteki bütün canvas'ların içeriği silinir */
    window.__lose = () => { const wipe = c => { if (c instanceof HTMLCanvasElement) c.getContext('2d').clearRect(0, 0, c.width, c.height); else if (c && typeof c === 'object') for (const k in c) if (c[k] instanceof HTMLCanvasElement) wipe(c[k]); }; Atlas.cache.forEach(wipe); TXT.forEach(wipe); };
  });
  for (const [label, trigger] of [['Android resume', () => { window.__fire('App:resume'); window.__fire('App:appStateChange', { isActive: true }); }], ['tarayıcı visibilitychange', () => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); }]]) {
    const r = await p.evaluate(async (src) => { const f0 = __frame(); __lose(); const lost = __diff(f0, __frame()); const r0 = V5.Gfx.refreshes; (new Function(src))(); await new Promise(x => setTimeout(x, 50)); const after = __diff(f0, __frame()); return { lost, after, refreshed: V5.Gfx.refreshes > r0, why: V5.Gfx.last }; }, '(' + trigger.toString() + ')()');
    ok(`karanlık ekran: önbellekteki görseller kaybolunca ekran bozulur, ${label} sonrası birebir geri gelir`, r.lost > 0.2 && r.after < 0.01 && r.refreshed, r);
  }
  // yürüme: basılı tutarken çubuk yeniden çizilir, sonra parmak kalkar
  const walk = async (between) => {
    await p.evaluate(() => { V5.Hold.clear('test'); const sc = Game.scene; sc.p.x = 600; sc.move = 0; sc.update(0.016); });
    const bb = await p.locator('#bottom [data-hold="1"]').boundingBox();
    await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.mouse.down(); await p.waitForTimeout(400);
    const mid = await p.evaluate(between);
    await p.mouse.up(); await p.waitForTimeout(120);
    const x1 = await p.evaluate(() => Game.scene.p.x); await p.waitForTimeout(700); const x2 = await p.evaluate(() => Game.scene.p.x);
    return { mid, move: await p.evaluate(() => Game.scene.move), x1: Math.round(x1), x2: Math.round(x2), stopped: Math.abs(x2 - x1) < 1, down: await p.evaluate(() => document.querySelectorAll('#bottom [data-hold].down').length) };
  };
  let w = await walk(() => ({ moving: Game.scene.move, before: document.querySelector('#bottom [data-hold="1"]') === null }));
  ok('basılı tut → yürür; bırakınca durur', w.mid.moving === 1 && w.move === 0 && w.stopped && w.down === 0, w);
  w = await walk(() => { const old = document.querySelector('#bottom [data-hold="1"]'); UI.townBar(Game.scene); return { moving: Game.scene.move, replaced: old !== document.querySelector('#bottom [data-hold="1"]'), stillDown: document.querySelector('#bottom [data-hold="1"]').classList.contains('down') }; });
  ok('tutarken alt çubuk yeniden çizilse de (kapı önü) bırakınca durur', w.mid.replaced && w.mid.moving === 1 && w.mid.stillDown && w.move === 0 && w.stopped && w.down === 0, w);
  // arka plana geçiş / odak kaybı sırasında basılıyken
  for (const [label, fn] of [['uygulama arka plana geçince', () => { window.__fire('App:pause'); window.__fire('App:appStateChange', { isActive: false }); }], ['pencere odağı kaybolunca', () => window.dispatchEvent(new Event('blur'))]]) {
    await p.evaluate(() => { V5.Hold.clear('test'); Game.scene.p.x = 600; });
    const bb = await p.locator('#bottom [data-hold="1"]').boundingBox();
    await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.mouse.down(); await p.waitForTimeout(250);
    const r = await p.evaluate(async (src) => { const m0 = Game.scene.move; (new Function(src))(); const m1 = Game.scene.move; window.__fire('App:resume'); window.__fire('App:appStateChange', { isActive: true }); Game.paused = false; const x1 = Game.scene.p.x; await new Promise(x => setTimeout(x, 600)); return { m0, m1, moved: Math.round(Game.scene.p.x - x1) }; }, '(' + fn.toString() + ')()');
    await p.mouse.up();
    ok(`yürürken ${label} hareket durur ve dönünce kendiliğinden yürümez`, r.m0 === 1 && r.m1 === 0 && r.moved === 0, r);
  }
  // iskele: ◀ ▶ hâlâ nokta değiştirir, mücadelede yön verir
  const pier = await p.evaluate(() => { V5.Hold.clear('test'); go('PierFishing', { spot: 1 }); Fishing.phase = 'READY'; V5.Hold.down(99, 1); const tr = Game.scene.trans > 0; V5.Hold.up(99); return { trans: tr }; });
  ok('iskelede ▶ basınca nokta değişimi başlar (davranış korunur)', pier.trans, pier);
  ok('sayfa hatası yok', errs.length === 0, errs.slice(0, 3));
  out.pass = Object.values(out.checks).every(c => c.ok);
  fs.writeFileSync(path.join(ROOT, 'reports/resume_hold.json'), JSON.stringify(out, null, 1));
  await b.close(); server.close(); process.exit(out.pass ? 0 : 2);
})().catch(e => { console.error(e); process.exit(1); });
