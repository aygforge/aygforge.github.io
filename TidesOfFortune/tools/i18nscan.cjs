// İngilizce sürümde ekrana gelen tüm metinleri toplar ve Türkçe kalıntı arar.
// Birkaç run'ı arayüzden oynar, menü/Codex/yükseltme/ayar/liman sekmelerini gezer;
// DOM'a (arayüz, kaplama, konuşma balonları) eklenen her metni MutationObserver ile kaydeder.
// Kullanım: npm run build && node tools/i18nscan.cjs [run sayısı]
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const RUNS = Number(process.argv[2] || 3);
const FILE = 'file://' + path.resolve(__dirname, '../dist/TidesOfFortune.html');
const TR_CHARS = /[çğıöşüÇĞİÖŞÜ]/;
// Türkçe karakter içermeyen yaygın Türkçe kelimeler
const TR_WORDS = /(?<!['’])\b(ve|bir|ile|için|bu|da|de|ya|ama|gemi|liman|altın|tayfa|kargo|olay|sefer|yolculuk|deniz|kaptan|hayvan|seç|devam|limana|gemiye|gemin|kese|sandık|var|yok|daha|kadar)\b/i;
const ALLOWED = new Set(['Türkçe', 'Dil / Language',
  // dil seçici ve yükleyici bilerek iki dillidir / seçimden önce görünür
  'Lütfen telefonunu yatay çevir', 'Tides of Fortune yatay ekranda oynanır.', 'Yükleniyor…', 'Dil seç · Choose language', 'Dil seç / Choose language',
  "Ayarlar'dan değiştirebilirsin · You can change it in Settings", 'Bu oyun için JavaScript gereklidir. / This game requires JavaScript.']);

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    window.__seenTexts = new Set();
    const grab = (n) => {
      if (!n) return;
      if (n.nodeType === 3) { const pt = n.parentNode && n.parentNode.nodeName; if (pt === 'SCRIPT' || pt === 'STYLE' || pt === 'NOSCRIPT') return; const t = n.textContent.trim(); if (t) window.__seenTexts.add(t); return; }
      if (n.nodeType !== 1) return;
      const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
      let x; while ((x = w.nextNode())) { const pt = x.parentNode && x.parentNode.nodeName; if (pt === 'SCRIPT' || pt === 'STYLE' || pt === 'NOSCRIPT') continue; const t = x.textContent.trim(); if (t) window.__seenTexts.add(t); }
      for (const a of ['title', 'placeholder', 'aria-label']) { const v = n.getAttribute && n.getAttribute(a); if (v) window.__seenTexts.add(v); }
    };
    new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'characterData') grab(m.target); m.addedNodes.forEach(grab); } })
      .observe(document, { childList: true, subtree: true, characterData: true });
  });
  await page.goto(FILE + '?lang=en&hiz=40');
  await page.waitForTimeout(1500);

  const state = () => page.evaluate(() => { const t = window.__tof; const r = t.core.run; return { phase: !r ? 'none' : r.ended ? 'ended' : r.phase, dir: t.ui.director.phase, res: !!t.core.host()?.current?.result, modal: !!document.querySelector('.modal'), cine: !!document.querySelector('.cinematic') }; });
  const click = async (sel) => { const el = await page.$(sel); if (!el) return false; try { await el.click({ timeout: 2500 }); } catch { return false; } await page.waitForTimeout(60); return true; };
  const tour = async () => {
    // menü ekranları ve sekmeler
    for (const v of ['upgrades', 'codex', 'settings']) {
      await page.evaluate((v) => { window.__tof.ui.go(v); }, v); await page.waitForTimeout(300);
      const tabs = await page.$$('.screen .tab');
      for (let i = 0; i < tabs.length; i++) { const t = (await page.$$('.screen .tab'))[i]; if (t) { try { await t.click({ timeout: 1500 }); } catch { /* */ } await page.waitForTimeout(200); } }
    }
  };
  const harborTour = async () => {
    for (const tab of ['trade', 'items', 'yard', 'crew', 'pets', 'contracts']) {
      await page.evaluate((tab) => { const u = window.__tof.ui; u.sub.harborTab = tab; u.render(); }, tab); await page.waitForTimeout(120);
      // kartların ayrıntı pencerelerini aç-kapat
      const cards = await page.$$('.itemcard, .crewcard, .petcard');
      for (const c of cards.slice(0, 4)) { try { await c.click({ timeout: 800 }); } catch { /* */ } await page.waitForTimeout(80); await click('.modal .btn.ghost'); }
    }
  };

  await tour();
  for (let run = 0; run < RUNS; run++) {
    await page.evaluate((seed) => { const { core, ui } = window.__tof; if (core.run && !core.run.ended) core.abandonRun(); core.dismissSummary?.(); core.newRun(seed); ui.view = 'game'; ui.render(); }, 'SCAN' + run);
    let lastHarbor = -1;
    for (let i = 0; i < 5000; i++) {
      const s = await state();
      if (s.phase === 'ended') break;
      if (s.cine) { await page.waitForTimeout(2500); await click('.cinematic .cineBtn'); await page.waitForTimeout(600); continue; }
      if (s.modal) { if (!(await click('.modal .laneCard')) && !(await click('.modal .btn.primary'))) await click('.modal .btn.ghost'); continue; }
      if (s.dir === 'PLAYER_DECISION') { const opts = await page.$$('.optCard:not(.locked)'); if (opts.length) { try { await opts[(i * 7) % opts.length].click({ timeout: 2500 }); } catch { /* */ } continue; } }
      if (s.dir === 'OUTCOME_ANIMATION' && s.res) { if (await click('.contBtn')) continue; }
      if (s.phase === 'arrival') { if (await click('.arrivalPanel .btn.primary')) continue; }
      if (s.phase === 'harbor') {
        const h = await page.evaluate(() => window.__tof.core.run.harborIndex ?? window.__tof.core.run.visited?.length ?? 0);
        if (h !== lastHarbor) { lastHarbor = h; await harborTour(); }
        const starter = await page.evaluate(() => window.__tof.core.run.visit.starterPicks);
        if (starter > 0) { await page.evaluate(() => { window.__tof.ui.sub.harborTab = 'items'; window.__tof.ui.render(); }); if (await click('.itemcard:not(.bought) .cact .btn:not(.locked)')) continue; }
        await page.evaluate(() => { const c = window.__tof.core; c.run.gold = Math.max(c.run.gold, 400); if (c.run.ship.hull < 60) { c.repair('patch'); c.repair('partial'); } });
        if (await click('.departBtn')) continue;
      }
      await page.waitForTimeout(200);
    }
    await page.waitForTimeout(800);
    await click('.summary .btn.primary');
  }
  await tour();
  const texts = await page.evaluate(() => [...window.__seenTexts]);
  const bad = texts.filter((t) => !ALLOWED.has(t) && (TR_CHARS.test(t) || TR_WORDS.test(t)));
  const out = path.resolve(__dirname, '../dist/i18nscan.txt');
  fs.writeFileSync(out, bad.join('\n') + '\n');
  console.log(`Görülen metin: ${texts.length} · Türkçe şüpheli: ${bad.length} · sayfa hatası: ${errors.length}`);
  for (const b of bad.slice(0, 40)) console.log('  ' + b.slice(0, 140));
  if (errors.length) console.log('Hatalar:\n  ' + errors.slice(0, 5).join('\n  '));
  await browser.close();
  process.exit(bad.length || errors.length ? 1 : 0);
})();
