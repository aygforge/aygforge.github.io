#!/usr/bin/env node
/* tests/haptics.js — titreşim ve konum etiketi testi (v0.4.2).
   İki yol: (1) web: navigator.vibrate kaydedilir; (2) yerel: sahte Capacitor köprüsündeki Haptics çağrıları kaydedilir.
   Gerçek mücadele akışı oyunun kendi Fishing fonksiyonlarıyla sürülür: vuruş → takılma → basılı tutarak sarma → yakalama;
   ayrıca kaçma/kopma, ayar kapalıyken sessizlik, QA sessiz modunda sessizlik ve Ayarlar'daki anahtar sınanır.
   Kullanım: node tests/haptics.js  →  reports/haptics.json                                                         */
'use strict';
const path = require('path'), fs = require('fs'); const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const NATIVE_MOCK = () => {
  window.__hap = [];
  const mk = name => new Proxy({}, { get(_, m) { if (m === 'addListener') return () => Promise.resolve({ remove() { } }); return (...a) => { if (name === 'Haptics') window.__hap.push(m + ':' + JSON.stringify(a[0] || {})); return Promise.resolve({}); }; } });
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { App: mk('App'), Filesystem: mk('Filesystem'), Share: mk('Share'), Haptics: mk('Haptics') } };
};
const WEB_MOCK = () => { window.__hap = []; navigator.vibrate = p => { window.__hap.push('vibrate:' + JSON.stringify(p)); return true; }; };
const FIGHT = () => {
  window.__hap.length = 0;
  beginNewGame({ name: 'H', body: 0, skin: 1, hair: 0, hairColor: 1, outfit: 'tisort', hat: 'klasik' }); S.tutorial.v5.skipped = true;
  QA.act('rod5', {}); go('PierFishing', {});
  S.pendingCast = { id: 1, spotId: S.spotId, mode: 'pier', band: 'mid', bait: 'basic', fish: 'lufer', size: { cm: 60, kg: 3, t: 0.6, cls: 'normal' }, bite: true, wait: 2, method: 'float', daypart: 'day', tempo: 'classic' };
  Fishing.bob = { x0: 200, y0: 200, x: 400, y: 214, tx: 400, ty: 214, dip: 0 };
  const log = {};
  /* gerçek bekleme → vuruş akışı (oyunun kendi vuruş titreşimi) */
  S.pendingCast.wait = 0.2; Fishing.phase = 'WAITING'; Fishing.t = 0; for (let i = 0; i < 240 && Fishing.phase !== 'BITE_WINDOW'; i++) Fishing.update(1 / 60); log.bitePhase = Fishing.phase; log.bite = window.__hap.slice();
  Fishing.hook(); Fishing.update(1 / 60); log.hook = window.__hap.slice(log.bite.length);
  const n0 = window.__hap.length; let held = 0;
  for (let i = 0; i < 120 && Fishing.phase === 'REELING'; i++) { Fishing.holding = i % 24 < 16; if (Fishing.holding) held++; Fishing.update(1 / 60); }
  log.reel = window.__hap.slice(n0); log.heldFrames = held;
  const n1 = window.__hap.length; if (Fishing.phase === 'REELING') { Fishing.success(); Fishing.update(1 / 60); } log.catch = window.__hap.slice(n1); log.phase = Fishing.phase;
  return log;
};
(async () => {
  const server = require('../tools/serve-lib.js').start(ROOT, 0); const port = await server.ready;
  const b = await chromium.launch(); const out = { checks: {} };
  const ok = (k, v, info) => { out.checks[k] = { ok: !!v, info }; console.log((v ? '✔' : '✘') + ' ' + k + (info !== undefined ? '  ' + JSON.stringify(info).slice(0, 260) : '')); };
  for (const mode of ['native', 'web']) {
    const p = await b.newPage({ viewport: { width: 915, height: 412 }, hasTouch: true, isMobile: true }); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('cozyfishing_lang_v1', 'tr'); } catch (e) { } });
    await p.addInitScript(mode === 'native' ? NATIVE_MOCK : WEB_MOCK);
    await p.goto(`http://localhost:${port}/index.html`);
    await p.waitForFunction(() => typeof Game !== 'undefined' && Game.scene && document.getElementById('boot').style.display === 'none');
    const def = await p.evaluate(() => [SETTINGS.vibrate !== false, V5.Haptic.native]);
    ok(`[${mode}] varsayılan: titreşim açık; ${mode === 'native' ? 'Haptics eklentisi' : 'navigator.vibrate'} kullanılır`, def[0] === true && def[1] === (mode === 'native'), def);
    const f = await p.evaluate(FIGHT);
    const has = (arr, re) => arr.some(x => re.test(x));
    ok(`[${mode}] vuruşta titreşim (oyunun deseni ${mode === 'native' ? 'Haptics\'e yönlendirildi' : 'navigator.vibrate'})`, f.bitePhase === 'BITE_WINDOW' && has(f.bite, mode === 'native' ? /vibrate:\{"duration":60\}/ : /vibrate:\[60,40,60\]/), f);
    ok(`[${mode}] takılınca güçlü titreşim (eski zayıf 30 ms yerine, çift titreşim yok)`, has(f.hook, mode === 'native' ? /impact:\{"style":"HEAVY"\}/ : /vibrate:\[45,35,70\]/) && !has(f.hook, /vibrate:30/), f.hook);
    ok(`[${mode}] sararken tıkırtılar (basılı tutulan karelerle orantılı)`, f.reel.length >= 3 && f.reel.length <= f.heldFrames, { n: f.reel.length, held: f.heldFrames, first: f.reel.slice(0, 3) });
    ok(`[${mode}] yakalamada başarı titreşimi`, has(f.catch, mode === 'native' ? /notification:\{"type":"SUCCESS"\}/ : /vibrate:\[30,60,30,60,110\]/), f);
    const esc = await p.evaluate(async () => { await new Promise(r => setTimeout(r, 150)); window.__hap.length = 0; Fishing.ctx && (Sound.sfx('escape'), Sound.sfx('snap')); return window.__hap.slice(); });
    ok(`[${mode}] kaçma ve kopmada titreşim`, esc.length === 2, esc);
    const off = await p.evaluate(() => { SETTINGS.vibrate = false; window.__hap.length = 0; Sound.sfx('surge'); Fishing.phase = 'REELING'; Fishing.tension = 50; for (let i = 0; i < 40; i++) { Fishing.holding = true; Fishing.update(1 / 60); } Fishing.holding = false; const n = window.__hap.length; SETTINGS.vibrate = true; Fishing.phase = 'READY'; return n; });
    ok(`[${mode}] ayar kapalıyken titreşim yok`, off === 0, off);
    const qa = await p.evaluate(async () => { await new Promise(r => setTimeout(r, 150)); window.__hap.length = 0; QA.silent = true; Sound.sfx('bite'); const n = window.__hap.length; QA.silent = false; return n; });
    ok(`[${mode}] kabul testleri sırasında (QA sessiz) titreşim yok`, qa === 0, qa);
    if (mode === 'native') {
      const st = await p.evaluate(async () => { go('Town', {}); UI.openPanel('Settings'); const cb = document.querySelector('#panel input[data-set=vibrate]'); const r = { exists: !!cb, checked: cb && cb.checked, label: cb && cb.closest('label').innerText.replace(/\s+/g, ' ') };
        cb.click(); await new Promise(x => setTimeout(x, 50)); r.afterOff = SETTINGS.vibrate; r.saved = JSON.parse(localStorage.getItem('cozyfishing_settings_v1')).vibrate; window.__hap.length = 0; cb.click(); await new Promise(x => setTimeout(x, 50)); r.afterOn = SETTINGS.vibrate; r.sample = window.__hap.slice(); UI.closePanel(); return r; });
      ok('Ayarlar › (mevcut) Titreşim anahtarı: kapatılır, kaydedilir, açınca örnek titreşim', st.exists && st.checked && st.afterOff === false && st.saved === false && st.afterOn === true && st.sample.length === 1, st);
      const loc = await p.evaluate(() => { go('PierFishing', { spot: 0 }); Game.scene.render(G, 0); V5.Loc.show(); const el = document.getElementById('v5loc'); const r = { text: el.textContent, vis: getComputedStyle(el).display, font: parseFloat(getComputedStyle(el).fontSize) }; go('Town', {}); V5.Loc.show(); r.town = getComputedStyle(el).display; return r; });
      ok('konum etiketi: iskelede okunaklı HTML (≥11 px), kasabada gizli', /Sakin Liman · Kumlu Kıyı · /.test(loc.text) && loc.vis !== 'none' && loc.font >= 11 && loc.town === 'none', loc);
    }
    ok(`[${mode}] sayfa hatası yok`, errs.length === 0, errs.slice(0, 3));
    await p.close();
  }
  out.pass = Object.values(out.checks).every(c => c.ok);
  fs.writeFileSync(path.join(ROOT, 'reports/haptics.json'), JSON.stringify(out, null, 1));
  await b.close(); server.close(); process.exit(out.pass ? 0 : 2);
})().catch(e => { console.error(e); process.exit(1); });
