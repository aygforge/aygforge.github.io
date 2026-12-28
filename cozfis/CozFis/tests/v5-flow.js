#!/usr/bin/env node
/* tests/v5-flow.js — Faz 4 değişikliklerinin akış testi (telefon boyutu 915×412, dokunmatik):
   boş ad koruması → karakter oluşturma → 8 adımlı rehber (gerçek düğme tıklamaları) → atla / baştan başlat,
   dokunarak yürüme kapalı, görevler kapalı, yeni adlar, av noktası/çıkış etiketleri, tam ekran, 6 dilde rehber metni.
   Kullanım: node tests/v5-flow.js  →  reports/v5_flow.json                                                          */
'use strict';
const path = require('path'), fs = require('fs'); const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
(async () => {
  const server = require('../tools/serve-lib.js').start(ROOT, 0); const port = await server.ready;
  const b = await chromium.launch(); const out = { checks: {} };
  const ok = (k, v, info) => { out.checks[k] = { ok: !!v, info }; console.log((v ? '✔' : '✘') + ' ' + k + (info !== undefined ? '  ' + JSON.stringify(info).slice(0, 300) : '')); };
  const ctx = await b.newContext({ viewport: { width: 915, height: 412 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2.625, locale: 'tr-TR' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('cozyfishing_lang_v1', 'tr'); } catch (e) { } });
  await p.goto(`http://localhost:${port}/index.html`);
  await p.waitForFunction(() => typeof Game !== 'undefined' && Game.scene && document.getElementById('boot').style.display === 'none');
  const ev = f => p.evaluate(f);
  const tick = () => p.evaluate(() => { V5.Tut.tick(); return { step: S && S.tutorial.v5 ? S.tutorial.v5.step : null, text: (document.querySelector('#objective .v5t') || {}).innerText || '', hl: [...document.querySelectorAll('.v5-hl')].map(e => e.dataset.a || e.dataset.hold || e.id) }; });
  const click = async sel => { await p.locator(sel).first().click(); await p.waitForTimeout(250); };

  // tam ekran
  const fs1 = await ev(() => { const r = cvs.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, vw: innerWidth, vh: innerHeight, ratio: +(r.width / r.height).toFixed(3) }; });
  ok('tam ekran: canvas ekranı tamamen kaplar, 16:9 korunur', fs1.l <= 0 && fs1.t <= 0 && fs1.r >= fs1.vw && fs1.b >= fs1.vh && Math.abs(fs1.ratio - 16 / 9) < 0.01, fs1);
  // karakter oluşturma: boş ad
  await ev(() => go('CharacterCreator', { look: {} })); await p.waitForTimeout(300);
  const nm = await ev(() => { const i = document.querySelector('input[data-cc=name]'); return { value: i.value, ph: i.placeholder }; });
  ok('ad alanı boş başlar (yer tutucu "Adını yaz")', nm.value === '' && nm.ph === 'Adını yaz', nm);
  await click('[data-a=startGame]');
  ok('ad yazılmadan oyun başlamaz', await ev(() => Game.sceneName === 'CharacterCreator' && document.querySelector('input[data-cc=name]').classList.contains('v5-need')));
  await p.locator('input[data-cc=name]').fill('Ada'); await click('[data-a=startGame]'); await p.waitForTimeout(400);
  ok('adı yazınca oyun başlar', await ev(() => Game.sceneName === 'Town' && S.player.name === 'Ada'));
  // adım 1: yürü
  let t = await tick();
  ok('rehber 1/8: yürüme düğmeleri parlıyor', t.step === 0 && /basılı tut/.test(t.text) && t.hl.includes('-1') && t.hl.includes('1'), t);
  // dokunarak yürüme kapalı
  const x0 = await ev(() => Game.scene.p.x);
  const cb = await p.locator('#screen').boundingBox(); await p.touchscreen.tap(cb.x + cb.width * 0.85, cb.y + cb.height * 0.75); await p.waitForTimeout(800);
  ok('sahneye dokunmak karakteri yürütmez', await ev(() => Game.scene.p.x) === x0);
  // basılı tutarak yürü
  const wb = await p.locator('#bottom [data-hold="1"]').boundingBox();
  await p.mouse.move(wb.x + wb.width / 2, wb.y + wb.height / 2); await p.mouse.down(); await p.waitForTimeout(1200); await p.mouse.up();
  t = await tick();
  ok('yürüyünce rehber 2/8 (limana git)', t.step === 1 && /limana git/.test(t.text) && t.hl.includes('1'), { moved: await ev(() => Math.round(Game.scene.p.x)), t });
  // iskele kapısına git ve gir
  await ev(() => { const sc = Game.scene; sc.p.x = TOWN_DOORS.find(d => d.id === 'pier').x; sc.update(0.016); });
  t = await tick(); ok('iskele kapısında yeşil düğme parlıyor', t.hl.includes('interact'), t);
  await click('#bottom [data-a=interact]'); await p.waitForTimeout(300);
  t = await tick();
  ok('rehber 3/8: OLTA AT düğmesi parlıyor', await ev(() => Game.sceneName === 'PierFishing') && t.step === 2 && /OLTA AT/.test(t.text) && t.hl.includes('castBtn'), t);
  const nav = await ev(() => [...document.querySelectorAll('#bottom .bl .btn')].map(b => b.innerText.trim()).filter(Boolean));
  ok('av noktası düğmelerinde komşu nokta adları + "Kasabaya dön"', nav.includes('Kasabaya dön') && nav.some(s => /Kumlu Kıyı/.test(s)) && nav.some(s => /Dalgakıran/.test(s)), nav);
  await ev(() => { Fishing.phase = 'WAITING'; }); t = await tick(); ok('rehber 4/8: şamandıra batınca dokun', t.step === 3 && /Şamandıra/.test(t.text), t);
  await ev(() => { Fishing.phase = 'READY'; }); t = await tick(); ok('balık kaçınca "tekrar olta at" yönergesi', t.step === 3 && /tekrar olta at/.test(t.text), t);
  await ev(() => { Fishing.phase = 'REELING'; }); t = await tick(); ok('rehber 5/8: sar (basılı tut)', t.step === 4 && /takıldı/.test(t.text), t);
  await ev(() => { Fishing.phase = 'READY'; Tx.run('t', () => { Catch.record('kefal', { cm: 30, kg: 0.4, t: 0.4 }, false, { spot: 'liman_iskele', bait: 'basic' }); return { ok: true }; }); Inv.add('bag', 'kefal', 1); UI.fishBar(Game.scene); });
  t = await tick(); ok('rehber 6/8: "Kasabaya dön" parlıyor', t.step === 5 && /Kasabaya dön/.test(t.text) && t.hl.includes('backTown'), t);
  await click('#bottom [data-a=backTown]'); await p.waitForTimeout(400);
  t = await tick(); ok('rehber 7/8: balık haline git', await ev(() => Game.sceneName === 'Town') && t.step === 6 && /Victor'un Balık Hali/.test(t.text) && (t.hl.includes('-1') || t.hl.includes('interact')), t);
  await ev(() => { const sc = Game.scene; sc.p.x = TOWN_DOORS.find(d => d.id === 'market').x; sc.update(0.016); }); await p.waitForTimeout(100);
  await click('#bottom [data-a=interact]'); await p.waitForTimeout(150);
  t = await tick(); ok('balık hali odasında Victor düğmesi parlıyor', await ev(() => Game.sceneName === 'ShopRoom' && !!document.querySelector('#bottom [data-c=trade].v5-hl') && document.querySelector('#objective').offsetHeight > 0) && /Victor/.test(t.text), t);
  await click('#bottom [data-c=trade]');
  t = await tick(); ok('balık halinde satış düğmesi parlıyor', await ev(() => UI.panel === 'FishMarket') && /satış düğmesine/.test(t.text) && t.hl.some(a => /mSell/.test(a)), t);
  await click('#panel [data-a=mSellAll]'); await p.waitForTimeout(250);
  await ev(() => { if (UI.modal) UI.A.mOk.call(UI, {}); UI.closePanel(); Game.scene.leave(); }); await p.waitForTimeout(200);
  t = await tick(); ok('rehber 8/8: özet + Tamam düğmesi', t.step === 7 && /temel döngüyü/.test(t.text) && await ev(() => !!document.querySelector('#objective [data-a=v5TutOk]')), t);
  await click('#objective [data-a=v5TutOk]'); t = await tick();
  ok('Tamam → rehber biter', t.step === 8 && t.text === '', t);
  // baştan başlat + atla
  await ev(() => UI.openPanel('Settings')); await click('#panel [data-a=v5TutRestart]'); t = await tick();
  ok('Ayarlar › Rehberi baştan başlat', t.step === 0 && /Hoş geldin/.test(t.text), t);
  await click('#objective [data-a=v5TutSkip]'); t = await tick(); ok('✕ ile rehber kapanır', t.text === '' && await ev(() => S.tutorial.v5.skipped === true), t);
  // görevler kapalı
  const q = await ev(() => { UI.openPanel('Menu'); const m = document.getElementById('panel').innerHTML; UI.closePanel(true); UI.openPanel('People'); const pp = document.getElementById('panel').innerHTML; UI.closePanel(true);
    return { menu: /data-p="(Guild|Stories)"/.test(m), people: /data-p="Stories"/.test(pp), door: !!TOWN_DOORS.find(d => d.id === 'guild'), track: getComputedStyle(document.getElementById('storytrack')).display, guild: Guild.ensure(), unlocks: Unlocks.list.map(u => u.key) }; });
  ok('görevler: menüde Birlik/Hikâyeler yok, kapı yok, takip kutusu gizli', !q.menu && !q.people && !q.door && q.track === 'none' && q.guild === null && !q.unlocks.includes('guild'), q);
  // adlar
  const names = await ev(() => ({ npc: ['zeynep', 'nihat', 'bora', 'bahar', 'efe', 'fatma', 'selin', 'kerem', 'hasan', 'halil', 'ali', 'mert', 'elif'].map(k => NPCS[k].name), fleet: V3.fleetNpc.map(f => f.name) }));
  ok('karakter adları uluslararası', names.npc.join() === 'Mia,Victor,Hugo,Lily,Leo,Rosa,Nora,Tim,Oscar,Otto,Nico,Noah,Emma' && !names.fleet.some(n => /Tuna|Ozan|Melis|Rıza|Duru|Kemal|Nil|Selin/.test(n)), names);
  // diller
  const langs = await ev(() => { const r = {}; S.tutorial.v5 = { step: 0, walked: 0, tries: 0 }; go('Town', {}); for (const l of ['en', 'es', 'de', 'fr', 'pt-BR', 'tr']) { I18N.setLang(l, { noSave: true, silent: true }); UI.relocalize && UI.relocalize(); V5.Tut.render(true); r[l] = [(document.querySelector('#objective .v5t') || {}).innerText, NPCS.fatma.name, (document.querySelector('#bottom .wl') || {}).innerText]; } return r; });
  ok('rehber, yürüme düğmesi ve adlar 6 dilde', Object.values(langs).every(v => v[0] && v[0].length > 20 && v[2]) && langs.en[1] === 'Rosa' && langs.de[1] === 'Rosa', langs);
  ok('sayfa hatası yok', errs.length === 0, errs.slice(0, 5));
  out.pass = Object.values(out.checks).every(c => c.ok);
  fs.writeFileSync(path.join(ROOT, 'reports/v5_flow.json'), JSON.stringify(out, null, 1));
  await b.close(); server.close(); process.exit(out.pass ? 0 : 2);
})().catch(e => { console.error(e); process.exit(1); });
