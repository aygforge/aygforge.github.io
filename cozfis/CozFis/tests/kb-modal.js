#!/usr/bin/env node
/* tests/kb-modal.js — v0.4.5 oyuncu geri bildirimleri:
   (1) "add please cross for close window": showModal pencerelerinde (olta ayarları vb.) kaymayan ✕ — içerik en alta kaydırılsa
       bile görünür, basınca kapanır; seçim zorunlu pencerede (STORAGE_DECISION) yoktur.
   (2) "it crops when keyboard on": isim alanına odaklanıp klavye açılınca (pencere yalnızca dikeyde kısalır) oyun yeniden
       ölçeklenmez/kırpılmaz; alan görünür bölgenin üstünde, yazı çalışır; Tamam/Enter ile klavye kapanınca düzen aynen geri gelir.
   Klavye, gerçek Android'deki gibi pencerenin (viewport) kısaltılmasıyla taklit edilir.
   Kullanım: node tests/kb-modal.js  →  reports/kb_modal.json                                                            */
'use strict';
const path = require('path'), fs = require('fs'); const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
(async () => {
  const server = require('../tools/serve-lib.js').start(ROOT, 0); const port = await server.ready;
  const b = await chromium.launch(); const out = { checks: {} };
  const ok = (k, v, info) => { out.checks[k] = { ok: !!v, info }; console.log((v ? '✔' : '✘') + ' ' + k + (info !== undefined ? '  ' + JSON.stringify(info).slice(0, 300) : '')); };
  const shots = path.join(ROOT, 'reports/kb_modal'); fs.mkdirSync(shots, { recursive: true });
  for (const lang of ['en', 'tr']) {
    const W = 915, H = 412;
    const p = await b.newPage({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(l => { try { localStorage.clear(); localStorage.setItem('cozyfishing_lang_v1', l); } catch (e) { } }, lang);
    await p.goto(`http://localhost:${port}/index.html`);
    await p.waitForFunction(() => typeof Game !== 'undefined' && Game.scene && document.getElementById('boot').style.display === 'none');
    /* (1) ✕ */
    await p.evaluate(() => { beginNewGame({ name: 'K', body: 0, skin: 1, hair: 0, hairColor: 1, outfit: 'tisort', hat: 'klasik' }); S.tutorial.v5.skipped = true; go('PierFishing', {}); Fishing.phase = 'READY'; UI.A.fishSet.call(UI); });
    const m = await p.evaluate(() => { const d = document.querySelector('#modal .dlg'); d.scrollTop = d.scrollHeight; const x = d.querySelector('.v5x'); const xr = x && x.getBoundingClientRect(), dr = d.getBoundingClientRect();
      return { open: UI.modal === true, scrollable: d.scrollHeight > d.clientHeight, scrolled: d.scrollTop, x: !!x, inView: !!xr && xr.top >= dr.top - 1 && xr.bottom <= dr.bottom && xr.right <= dr.right + 1 && xr.width >= 30 }; });
    await p.screenshot({ path: path.join(shots, `modal_x_${lang}.png`) });
    if (await p.locator('#modal .v5x').count()) await p.locator('#modal .v5x').click();
    const closed = await p.evaluate(() => !UI.modal && !document.querySelector('#modal.on'));
    ok(`[${lang}] olta ayarları penceresinde sağ üstte ✕ var, en alta kaydırınca da görünür, basınca kapanır`, m.open && m.x && m.inView && closed, Object.assign(m, { closed }));
    const sd = await p.evaluate(() => { Fishing.phase = 'STORAGE_DECISION'; UI.showModal('<h3>t</h3><p>x</p>'); const has = !!document.querySelector('#modal .v5x'); UI.closeModal(); Fishing.phase = 'READY'; UI.showModal('<h3>t</h3>'); const has2 = !!document.querySelector('#modal .v5x'); UI.closeModal(); return { decision: has, normal: has2 }; });
    ok(`[${lang}] seçim zorunlu (sakla/sat) pencerede ✕ yok, diğerlerinde var`, !sd.decision && sd.normal, sd);
    /* (2) klavye */
    await p.evaluate(() => { UI.closeModal(); go('CharacterCreator', {}); });
    await p.waitForTimeout(100);
    const before = await p.evaluate(() => ({ cvs: [cvs.style.width, cvs.style.height, cvs.style.top], frame: [$('frame').style.width, $('frame').style.height] }));
    await p.locator('#sceneui input[data-cc=name]').focus();
    await p.setViewportSize({ width: W, height: 190 });                       // klavye açıldı (adjustResize)
    await p.waitForTimeout(200);
    const kb = await p.evaluate(() => { const el = document.querySelector('#sceneui input[data-cc=name]'); const r = el.getBoundingClientRect(); const bar = document.getElementById('v5kbbar');
      return { kb: document.body.classList.contains('v5kb'), focused: document.activeElement === el, cvs: [cvs.style.width, cvs.style.height, cvs.style.top], frame: [$('frame').style.width, $('frame').style.height],
        field: { top: Math.round(r.top), bottom: Math.round(r.bottom), w: Math.round(r.width) }, vh: innerHeight, cap: bar && bar.querySelector('.cap').textContent, done: bar && bar.querySelector('[data-kbdone]').textContent }; });
    await p.screenshot({ path: path.join(shots, `keyboard_${lang}.png`) });
    ok(`[${lang}] klavye açılınca oyun yeniden ölçeklenmez/kırpılmaz (canvas ve çerçeve aynı)`, kb.kb && JSON.stringify(kb.cvs) === JSON.stringify(before.cvs) && JSON.stringify(kb.frame) === JSON.stringify(before.frame), { before, kb });
    ok(`[${lang}] isim alanı görünür bölgenin üstünde, başlıklı şeritte`, kb.focused && kb.field.top >= 0 && kb.field.bottom <= kb.vh && kb.field.w >= 200 && kb.cap === ({ en: 'Name', tr: 'İsim' })[lang] && kb.done.length > 0, kb);
    await p.keyboard.type('Deniz');
    const nm = await p.evaluate(() => Game.scenes.CharacterCreator.look.name);
    ok(`[${lang}] klavyeyle yazılan isim oyuna geçer`, nm === 'Deniz', nm);
    await p.keyboard.press('Enter'); await p.setViewportSize({ width: W, height: H }); await p.waitForTimeout(250);
    const after = await p.evaluate(() => ({ kb: document.body.classList.contains('v5kb'), focused: document.activeElement && document.activeElement.tagName, cvs: [cvs.style.width, cvs.style.height, cvs.style.top], frame: [$('frame').style.width, $('frame').style.height], scroll: [$('frame').scrollTop, document.scrollingElement.scrollTop], inField: document.querySelector('#sceneui input[data-cc=name]').classList.contains('v5kbfield') }));
    ok(`[${lang}] Enter/Tamam ile klavye kapanınca düzen aynen geri gelir`, !after.kb && after.focused !== 'INPUT' && !after.inField && JSON.stringify(after.cvs) === JSON.stringify(before.cvs) && after.scroll.every(v => v === 0), { before, after });
    /* "Tamam" düğmesi + geri tuşu ile kapanış (odak duruyorken pencere büyür) */
    await p.locator('#sceneui input[data-cc=name]').focus(); await p.setViewportSize({ width: W, height: 190 }); await p.waitForTimeout(150);
    await p.locator('#v5kbbar [data-kbdone]').dispatchEvent('pointerdown'); await p.setViewportSize({ width: W, height: H }); await p.waitForTimeout(250);
    const d2 = await p.evaluate(() => ({ kb: document.body.classList.contains('v5kb'), active: document.activeElement.tagName, cvs: [cvs.style.width, cvs.style.height, cvs.style.top] }));
    ok(`[${lang}] "Tamam" düğmesi klavyeyi kapatır`, !d2.kb && d2.active !== 'INPUT' && JSON.stringify(d2.cvs) === JSON.stringify(before.cvs), d2);
    await p.locator('#sceneui input[data-cc=name]').focus(); await p.setViewportSize({ width: W, height: 190 }); await p.waitForTimeout(150); await p.setViewportSize({ width: W, height: H }); await p.waitForTimeout(250);
    const d3 = await p.evaluate(() => ({ kb: document.body.classList.contains('v5kb'), cvs: [cvs.style.width, cvs.style.height, cvs.style.top] }));
    ok(`[${lang}] klavye geri tuşuyla kapanınca (odak kalsa da) düzen geri gelir`, !d3.kb && JSON.stringify(d3.cvs) === JSON.stringify(before.cvs), d3);
    /* odak yokken gerçek boyut değişimi hâlâ yeniden ölçekler (döndürme / pencere) */
    await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.setViewportSize({ width: 800, height: 360 }); await p.waitForTimeout(200);
    const rs = await p.evaluate(() => [cvs.style.width, cvs.style.height]); await p.setViewportSize({ width: W, height: H });
    ok(`[${lang}] metin alanı odakta değilken boyut değişimi normal ölçekler`, JSON.stringify(rs) !== JSON.stringify(before.cvs.slice(0, 2)), rs);
    ok(`[${lang}] sayfa hatası yok`, errs.length === 0, errs.slice(0, 3));
    await p.close();
  }
  out.pass = Object.values(out.checks).every(c => c.ok);
  fs.writeFileSync(path.join(ROOT, 'reports/kb_modal.json'), JSON.stringify(out, null, 1));
  await b.close(); server.close(); process.exit(out.pass ? 0 : 2);
})().catch(e => { console.error(e); process.exit(1); });
