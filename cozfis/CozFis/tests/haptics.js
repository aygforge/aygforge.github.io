#!/usr/bin/env node
/* tests/haptics.js — titreşim ve konum etiketi testi (v0.4.2, v0.4.4).
   Üç yol: (1) web: navigator.vibrate; (2) yerel: CozFis'in kendi CozFisHaptics eklentisi (pattern+amplitude, v0.4.4);
   (3) eski yerel yol: yalnızca Capacitor Haptics (CozFisHaptics yoksa yedek). Çağrılar sahte köprüde kaydedilir.
   Gerçek mücadele akışı oyunun kendi Fishing fonksiyonlarıyla sürülür: vuruş → takılma → basılı tutarak sarma → yakalama;
   ayrıca kaçma/kopma, ayar kapalıyken sessizlik, QA sessiz modunda sessizlik ve Ayarlar'daki anahtar sınanır.
   Kullanım: node tests/haptics.js  →  reports/haptics.json                                                         */
'use strict';
const path = require('path'), fs = require('fs'); const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const mkNative = own => () => {
  window.__hap = [];
  const mk = name => new Proxy({}, { get(_, m) { if (m === 'then') return undefined; if (m === 'addListener') return () => Promise.resolve({ remove() { } }); return (...a) => {
    if (name === 'CozFisHaptics' && m === 'info') return Promise.resolve({ sdk: 34, hasVibrator: true, amplitudeControl: true, ringerMode: 2 });
    if (name === 'Haptics' || name === 'CozFisHaptics') window.__hap.push(m + ':' + JSON.stringify(a[0] || {})); return Promise.resolve(name === 'CozFisHaptics' ? { mode: 'vibrator' } : {}); }; } });
  const P = { App: mk('App'), Filesystem: mk('Filesystem'), Share: mk('Share'), Haptics: mk('Haptics') }; if (own) P.CozFisHaptics = mk('CozFisHaptics');
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: P };
};
const MOCKS = { native: `(${mkNative.toString()})(true)()`, capacitor: `(${mkNative.toString()})(false)()` };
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
  for (const mode of ['native', 'capacitor', 'web']) {
    const p = await b.newPage({ viewport: { width: 915, height: 412 }, hasTouch: true, isMobile: true }); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('cozyfishing_lang_v1', 'tr'); } catch (e) { } });
    await p.addInitScript(MOCKS[mode] ? { content: MOCKS[mode] } : WEB_MOCK);
    await p.goto(`http://localhost:${port}/index.html`);
    await p.waitForFunction(() => typeof Game !== 'undefined' && Game.scene && document.getElementById('boot').style.display === 'none');
    const def = await p.evaluate(() => [SETTINGS.vibrate, V5.Haptic.native, V5.Haptic.diag.path]);
    const wantPath = { native: 'cozfis', capacitor: 'capacitor', web: 'web' }[mode];
    ok(`[${mode}] varsayılan: titreşim açık (ayar true); yol = ${wantPath}`, def[0] === true && def[1] === (mode !== 'web') && def[2] === wantPath, def);
    const f = await p.evaluate(FIGHT);
    const has = (arr, re) => arr.some(x => re.test(x));
    ok(`[${mode}] vuruşta titreşim (oyunun deseni ${wantPath} yoluna yönlendirildi)`, f.bitePhase === 'BITE_WINDOW' && has(f.bite, { native: /pattern:\{"pattern":\[60,40,60\],"amplitude":255\}/, capacitor: /vibrate:\{"duration":60\}/, web: /vibrate:\[60,40,60\]/ }[mode]), f);
    ok(`[${mode}] takılınca güçlü titreşim (eski zayıf 30 ms yerine, çift titreşim yok)`, has(f.hook, { native: /pattern:\{"pattern":\[45,35,70\],"amplitude":255\}/, capacitor: /impact:\{"style":"HEAVY"\}/, web: /vibrate:\[45,35,70\]/ }[mode]) && !has(f.hook, /vibrate:30/), f.hook);
    ok(`[${mode}] sararken tıkırtılar (basılı tutulan karelerle orantılı)`, f.reel.length >= 3 && f.reel.length <= f.heldFrames, { n: f.reel.length, held: f.heldFrames, first: f.reel.slice(0, 3) });
    ok(`[${mode}] yakalamada başarı titreşimi`, has(f.catch, { native: /pattern:\{"pattern":\[30,60,30,60,110\],"amplitude":230\}/, capacitor: /notification:\{"type":"SUCCESS"\}/, web: /vibrate:\[30,60,30,60,110\]/ }[mode]), f);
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
      const vt = await p.evaluate(async () => { go('Town', {}); UI.openPanel('Settings'); const btn = document.querySelector('#panel [data-a=v5VibTest]'); const r = { btn: !!btn, after: btn && !!btn.closest('label') === false && !!document.querySelector('#panel input[data-set=vibrate]').closest('label').nextElementSibling.querySelector('[data-a=v5VibTest]') }; window.__hap.length = 0; btn.click(); await new Promise(x => setTimeout(x, 450)); r.calls = window.__hap.slice(); r.info = document.getElementById('v5vibinfo').textContent; UI.closePanel(); return r; });
      ok('Ayarlar › "Titreşimi dene": anahtarın altında, eklentiye desen gönderir ve durum yazar', vt.btn && vt.after && vt.calls.some(x => /^pattern:/.test(x)) && /Titreşim gönderildi/.test(vt.info), vt);
      ok('konum etiketi: iskelede okunaklı HTML (≥10.5 px; v0.4.7 liman temasında .9em), kasabada gizli', /Sakin Liman · Kumlu Kıyı · /.test(loc.text) && loc.vis !== 'none' && loc.font >= 10.5 && loc.town === 'none', loc);
    }
    ok(`[${mode}] sayfa hatası yok`, errs.length === 0, errs.slice(0, 3));
    await p.close();
  }
  out.pass = Object.values(out.checks).every(c => c.ok);
  fs.writeFileSync(path.join(ROOT, 'reports/haptics.json'), JSON.stringify(out, null, 1));
  await b.close(); server.close(); process.exit(out.pass ? 0 : 2);
})().catch(e => { console.error(e); process.exit(1); });
