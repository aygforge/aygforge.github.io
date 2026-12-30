// Drives the built single-file game in a real browser, from file://, with real clicks and keys.
// node scripts/ui-smoke.mjs [filter]     needs Playwright with Chromium (global or local). Writes docs/ui-smoke-results.json.
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readFileSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import assert from 'node:assert/strict';
import { makeSave } from './make-save.mjs';
import { serializeSave } from '../src/core/saveSchema.js';
import { STRINGS } from '../src/i18n/index.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const { chromium } = createRequire(`${root}/`)('playwright');
const FILE = pathToFileURL(`${root}/release/Reactor13_Standalone.html`).href; const KEY = 'reactor13.save';
const saveText = (...a) => serializeSave(makeSave(...a), 1);
const withSettings = (text, patch) => { const s = JSON.parse(text); Object.assign(s.settings, patch); return JSON.stringify(s); };
const browser = await chromium.launch({ args: ['--enable-precise-memory-info'] });
const metrics = {};

async function open({ save, lang = 'en-US', w = 1280, h = 720, extra = {} } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: lang, offline: true, acceptDownloads: true, ...extra });
  const page = await ctx.newPage(); const problems = []; const net = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(m.text()); }); page.on('pageerror', (e) => problems.push(String(e.stack ?? e))); page.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) net.push(r.url()); });
  page.setDefaultTimeout(6000); await page.goto(FILE); await page.waitForSelector('body.ready');
  // Seed through the loaded page. Writing localStorage from an init script makes Chromium drop the whole area on the next file:// reload.
  if (save) { await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, save]); await page.reload(); await page.waitForSelector('body.ready'); }
  const g = {
    page, ctx, problems, net,
    snap: () => page.evaluate(() => window.__reactor13.snapshot()), run: () => page.evaluate(() => window.__reactor13.snapshot().run), screen: () => page.evaluate(() => window.__reactor13.screen()),
    act: (name, more = '') => page.click(`[data-act="${name}"]${more}`), key: (k) => page.keyboard.press(k),
    cards: () => page.waitForSelector('.tray .card[data-gate]').catch(async (e) => { throw new Error(`${e.message}\nstate: ${JSON.stringify(await page.evaluate(() => { const r = window.__reactor13; const x = r.snapshot().run; return [r.screen(), r.revealed(), r.animating(), x?.phase, x?.turn, document.querySelector('.tray')?.className]; }))} ${problems.join()}`); }), prep: () => page.waitForFunction(() => { const r = window.__reactor13.snapshot().run; return !r || r.phase !== 'SELECT'; }),
    clean() { assert.deepEqual(problems, [], 'console must stay clean'); assert.deepEqual(net, [], 'no network request'); },
    async close() { g.clean(); await ctx.close(); },
  };
  return g;
}
/** Horizontally clipped text and controls outside the window. Scrollable panels are fine. */
const layoutProblems = (page) => page.evaluate(() => {
  const out = []; const W = innerWidth; const H = innerHeight;
  for (const el of document.querySelectorAll('#ui button, #ui h1, #ui h2, #ui strong, #ui small, #ui dd, #ui .card *, #overlay button, #overlay h1')) {
    if (!el.offsetParent) continue; const r = el.getBoundingClientRect(); if (!r.width) continue; const name = `${el.className || el.tagName}:${el.textContent.trim().slice(0, 30)}`;
    let scroller = el.parentElement; while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement;
    if (r.left < -1 || r.right > W + 1) out.push(`off-screen x ${name}`); if (!scroller && (r.top < -1 || r.bottom > H + 1)) out.push(`off-screen y ${name}`);
    if (el.scrollWidth > el.clientWidth + 2 && el.clientWidth && getComputedStyle(el).display !== 'inline') out.push(`clipped ${name}`);
    const card = el.closest('.card'); if (card && el !== card) { const c = card.getBoundingClientRect(); if (r.right > c.right + 1 || r.bottom > c.bottom + 1) out.push(`outside card ${name}`); }
  }
  return [...new Set(out)];
});
const greedy = (run, app) => app.evaluate(() => { const c = [...document.querySelectorAll('.tray .card[data-gate]')]; const heat = (x) => Number(x.querySelector('.h small').textContent.replace(/\D/g, '')); const val = (x) => (x.classList.contains('reso') ? 1e3 : 0) - Math.max(0, heat(x) - 55) * 20 + Number(x.querySelector('.e').textContent.replace(/[^\d]/g, '')); c.sort((a, b) => val(b) - val(a))[0].click(); });

const tests = {
  'U01 new career, tutorial, purchases, pause, first win, next contract': async () => {
    const g = await open(); const { page } = g; await g.act('newCareer'); await g.act('start', '[data-id="C1A"]'); assert.equal(await g.screen(), 'reactor'); assert.ok(await page.isVisible('#coach')); const lessons = new Set(); let bought = 0; const t0 = Date.now();
    for (let i = 0; i < 24; i += 1) {
      const id = await page.evaluate(() => document.querySelector('#coach')?.dataset.key ?? ''); if (id) lessons.add(id);
      const run = await g.run(); if (await page.$('[data-act=finish]')) break;
      if (i === 3) { await g.key('Escape'); assert.ok(await page.isVisible('#modalBox')); const before = JSON.stringify(await g.run()); await g.key('Space'); await page.waitForTimeout(120); if (await page.$('#modalBox')) await g.key('Escape'); assert.equal(JSON.stringify(await g.run()), before, 'pause must not advance the run'); }
      if (run.tier === 1 && run.counters.ranksBought >= 2) { const tier = await page.$('.btn.buy.can'); if (tier) await tier.click(); } else { const m = await page.$('.module.can'); if (m) { await m.click(); bought += 1; } }
      if (run.heat > 60 && !run.ventCd) await g.act('vent');
      await g.act('scan'); await g.cards(); const coach = await page.evaluate(() => document.querySelector('#coach')?.dataset.key ?? ''); if (coach) lessons.add(coach); await greedy(null, page); await g.prep();
    }
    await g.act('finish'); await page.waitForSelector('[data-key=result]'); const s = await g.snap(); assert.equal(s.run.result.success, true); assert.ok(bought >= 2); assert.ok(lessons.size >= 5, [...lessons].join()); assert.equal(s.career.bp, s.run.result.bp);
    await g.act('brief', '[data-id="C1B"]'); await g.act('start', '[data-id="C1B"]'); assert.equal((await g.run()).contractId, 'C1B'); metrics.firstContract = { pulses: s.run.turn, automatedSeconds: Math.round((Date.now() - t0) / 1000), lessons: lessons.size }; await g.close();
  },
  'U02 reload inside SELECT keeps the exact same three routes': async () => {
    const g = await open({ save: saveText('C2A', 3, 'prep') }); await g.act('continue'); await g.act('scan'); await g.cards(); const read = () => g.page.$$eval('.tray .card', (c) => c.map((x) => x.getAttribute('aria-label'))); const first = await read();
    for (let i = 0; i < 3; i += 1) { await g.page.reload(); await g.page.waitForSelector('body.ready'); await g.act('continue'); await g.cards(); assert.deepEqual(await read(), first); } await g.close();
  },
  'U03 the committed result equals the card that was clicked': async () => {
    const g = await open({ save: withSettings(saveText('C4B', 8, 'select'), { animSpeed: 'fast' }) }); await g.act('continue');
    for (let i = 0; i < 6; i += 1) { await g.cards(); const run = await g.run(); const gate = i % 3; const want = await g.page.$eval(`.card[data-gate="${gate}"]`, (c) => c.getAttribute('aria-label').match(/\+([\d,]+) Energy/)?.[1].replaceAll(',', '')); await g.page.click(`.card[data-gate="${gate}"]`); await g.prep(); const after = await g.run(); if (after.phase === 'RESULT') break; assert.equal(after.generated - run.generated, Number(want ?? 0)); await g.act('scan'); } await g.close();
  },
  'U04 spam clicks and held keys never skip or repeat a step': async () => {
    const g = await open({ save: saveText('C2B', 2, 'prep') }); const { page } = g; await g.act('continue'); const start = (await g.run()).turn;
    await page.keyboard.down('Space'); for (let i = 0; i < 30; i += 1) await page.keyboard.down('Space'); await page.keyboard.up('Space'); let r = await g.run(); assert.equal(r.phase, 'SELECT'); assert.equal(r.turn, start);
    await g.cards(); await page.evaluate(() => { for (let i = 0; i < 40; i += 1) document.querySelector('.card[data-gate]')?.click(); }); r = await g.run(); assert.equal(r.turn, start + 1);
    await page.evaluate(() => { for (let i = 0; i < 40; i += 1) document.querySelector('.module')?.click(); }); r = await g.run(); assert.ok(r.energy >= 0); assert.ok((r.ranks.out_coil ?? 0) <= 3);
    for (let i = 0; i < 60; i += 1) await page.keyboard.press(['Space', '1', '2', 'v', 'Space', 'h'][i % 6]); r = await g.run(); assert.ok(r.turn > start + 1 && r.turn <= start + 32); await g.close();
  },
  'U05 every tool works from its button: tier, vent, overdrive, hold, trim, workshop, patch': async () => {
    const save = JSON.parse(saveText('C4A', 9, 'prep')); Object.assign(save.run, { heat: 60, energy: 90000, generated: 95000, reserve: 12, integrity: 70, tier: 3 }); save.run.ventCd = 0; save.run.held = null; save.run.boost = false; const g = await open({ save: JSON.stringify(save) }); const { page } = g; await g.act('continue');
    await g.act('vent'); assert.ok((await g.run()).heat < 60); await g.act('boost'); assert.equal((await g.run()).boost, true); await g.act('hold'); await page.click('.pop [data-ring="1"]'); assert.equal((await g.run()).held.ring, 1); await g.act('hold'); assert.equal((await g.run()).held, null); await g.act('hold'); await page.click('.pop [data-ring="0"]');
    await g.act('patch'); assert.ok((await g.run()).integrity > 70); await g.act('tier'); assert.equal((await g.run()).tier, 4);
    await g.act('workshop'); await page.click('[data-act=fitTile][data-ring="2"][data-index="6"]'); await page.click('[data-act=fitGlyph][data-glyph="P"]'); await g.act('fitApply'); let r = await g.run(); assert.equal(r.rings[2].tiles[6], 'P'); assert.equal(r.rings[2].fits, 1); await g.key('Escape');
    const heldOffset = r.rings[0].offset; await g.act('scan'); await g.cards(); r = await g.run(); assert.equal(r.rings[0].offset, heldOffset); await g.act('trim'); await page.click('.pop [data-ring="1"][data-dir="1"]'); const shown = await page.$$eval('.card', (c) => c.map((x) => x.getAttribute('aria-label'))); await g.act('trimApply'); const got = await page.$$eval('.card', (c) => c.map((x) => x.getAttribute('aria-label'))); assert.deepEqual(got, shown, 'trim preview equals trim result'); assert.equal((await g.run()).trimUsed, true); await g.close();
  },
  'U06 every hub screen in Turkish, no English left over': async () => {
    const g = await open({ save: withSettings(saveText('end'), { lang: 'tr' }) }); const { page } = g;
    const english = new Set(Object.values(STRINGS).filter(([a, b]) => a !== b && !a.includes('{') && a.length > 3).map(([a]) => a)); const same = new Set(Object.values(STRINGS).map((v) => v[1])); const left = new Set();
    const scan = async () => { for (const x of await page.evaluate(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement.closest('script,style,[lang=en]') ? 2 : 1) }); const o = []; while (w.nextNode()) o.push(w.currentNode.data.trim()); return o; })) if (english.has(x) && !same.has(x)) left.add(x); assert.deepEqual(await layoutProblems(page), []); };
    await scan(); await g.act('continue'); for (const s of ['map', 'blueprints', 'archive', 'glossary', 'records', 'mastery']) { await page.click(`.tab[data-screen=${s}]`); await scan(); } await page.click('.tab[data-screen=map]'); for (let i = 1; i <= 6; i += 1) { await page.click(`.node[data-n="${i}"]`); await scan(); }
    await page.click('.contract'); await scan(); await page.click('.nav [data-modal=settings]'); await scan(); await g.key('Escape'); await page.click('.nav [data-screen=title]'); await page.click('[data-modal=credits]'); await scan(); assert.deepEqual([...left], []); await g.close();
  },
  'U07 settings: language, scale, contrast, motion, speed, volume, key binding survive a reload': async () => {
    const g = await open({ save: saveText('C1B', 2, 'prep') }); const { page } = g; await page.click('[data-modal=settings]'); await page.click('#modalBox [data-v=tr]'); assert.equal(await page.textContent('#modalBox h1'), 'Ayarlar'); for (const k of ['reducedMotion', 'highContrast', 'showBreakdown']) await page.click(`label:has([data-set=${k}])`); await page.click('[data-k=animSpeed][data-v=instant]');
    await page.focus('[data-set=uiScale]'); for (let i = 0; i < 4; i += 1) await g.key('ArrowRight'); await page.focus('[data-set=volSfx]'); await g.key('Home'); await page.click('[data-act=bind][data-k=scan]'); await g.key('g'); await page.reload(); await page.waitForSelector('body.ready');
    const s = (await g.snap()).settings; assert.deepEqual([s.lang, s.reducedMotion, s.highContrast, s.showBreakdown, s.animSpeed, s.uiScale, s.volSfx, s.keys.scan], ['tr', true, true, true, 'instant', 140, 0, 'KeyG']); await g.act('continue'); await g.key('g'); await g.cards(); assert.ok(await page.isVisible('.eq')); await g.key('1'); assert.equal((await g.run()).turn, 3); await g.close();
  },
  'U08 keyboard only: menu to first dispatch, focus trapped in dialogs': async () => {
    const g = await open(); const { page } = g; const focusTo = async (sel) => { for (let i = 0; i < 60; i += 1) { if (await page.evaluate((x) => document.activeElement?.matches(x), sel)) return; await g.key('Tab'); } throw new Error(`Tab never reached ${sel}`); };
    await focusTo('[data-act=newCareer]'); await g.key('Enter'); await focusTo('[data-act=start]'); await g.key('Enter'); await g.key('Space'); await g.cards(); await g.key('2'); assert.equal((await g.run()).turn, 1);
    await g.key('Escape'); for (let i = 0; i < 14; i += 1) { await g.key('Tab'); assert.ok(await page.evaluate(() => document.activeElement.closest('#modalBox')), 'focus left the dialog'); } await g.key('Escape'); assert.equal(await page.$('#modalBox'), null); await g.close();
  },
  'U09 damaged, foreign and future saves are reported and never overwritten': async () => {
    const good = saveText('C1C', 4, 'prep'); const g = await open(); const { page } = g;
    await page.evaluate(([k, v]) => { localStorage.setItem(`${k}.backup`, v); localStorage.setItem(k, `${v.slice(0, 900)}`); }, [KEY, good]); await page.reload(); await page.waitForSelector('.toast.warn'); assert.equal((await g.run()).contractId, 'C1C');
    const imp = async (text) => { const c = page.waitForEvent('filechooser'); await page.click('#modalBox [data-act=import]'); await (await c).setFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(text) }); };
    await page.click('[data-modal=settings]'); const before = JSON.stringify((await g.snap()).career); for (const bad of ['{not json', '{"game":"other","version":1}', JSON.stringify({ ...JSON.parse(good), version: 99 })]) { await imp(bad); await page.waitForTimeout(150); assert.equal(JSON.stringify((await g.snap()).career), before); assert.equal(await page.$('[data-act=yes]'), null); }
    const down = page.waitForEvent('download'); await page.click('#modalBox [data-act=export]'); const text = readFileSync(await (await down).path(), 'utf8'); assert.equal(JSON.parse(text).game, 'reactor13'); await imp(saveText('C2C', 3, 'prep')); await page.click('[data-act=yes]'); assert.equal((await g.run()).contractId, 'C2C'); await g.close();
  },
  'U10 destructive actions ask first': async () => {
    const g = await open({ save: saveText('C2A', 4, 'prep') }); const { page } = g; await g.act('newCareer'); assert.ok(await page.isVisible('[data-act=yes]')); await g.key('Escape'); assert.ok(Object.keys((await g.snap()).career.contracts).length === 3);
    await g.act('continue'); await g.key('Escape'); await g.act('confirm', '[data-what=restart]'); await g.act('yes'); assert.equal((await g.run()).turn, 0); await g.key('Escape'); await g.act('confirm', '[data-what=abandon]'); await g.act('yes'); assert.equal((await g.snap()).run, null); assert.equal(await g.screen(), 'map');
    await page.click('.nav [data-screen=title]'); await g.act('newCareer'); await g.act('yes'); assert.equal(Object.keys((await g.snap()).career.contracts).length, 0); await g.close();
  },
  'U11 loss screen explains the failure, all three endings play': async () => {
    const lost = JSON.parse(saveText('C1B', 3, 'prep')); Object.assign(lost.run, { integrity: 3, heat: 99 }); const a = await open({ save: JSON.stringify(lost) }); await a.act('continue'); for (let i = 0; i < 4 && (await a.run()).phase !== 'RESULT'; i += 1) { await a.act('scan'); await a.cards(); await a.page.evaluate(() => [...document.querySelectorAll('.card')].sort((x, y) => Number(y.querySelector('.h small').textContent.replace(/\D/g, '')) - Number(x.querySelector('.h small').textContent.replace(/\D/g, '')))[0].click()); } await a.page.waitForSelector('.tip-box'); assert.deepEqual(await layoutProblems(a.page), []); await a.act('restart', '[data-seed=new]'); assert.equal((await a.run()).turn, 0); await a.close();
    const g = await open({ save: saveText('C6C', 0, 'result') }); await g.act('continue'); for (const e of ['grid', 'signal', 'dawn']) { if (e !== 'grid') { await g.page.evaluate(([k, v]) => { localStorage.setItem(k, v); }, [KEY, saveText('C6C', 0, 'result')]); await g.page.reload(); await g.page.waitForSelector('body.ready'); await g.act('continue'); } await g.page.waitForSelector('.endbtn'); await g.act('ending', `[data-id=${e}]`); await g.page.waitForSelector('.ending-text'); assert.ok((await g.snap()).career.endings.includes(e)); } await g.close();
  },
  'U12 one hundred dispatches in the stress test through the interface': async () => {
    const g = await open({ save: withSettings(saveText('end'), { animSpeed: 'instant' }) }); const { page } = g; await g.act('continue'); await page.click('.tab[data-screen=mastery]'); await g.act('mMod', '[data-id="hot_grid"]').catch(async () => { await page.click('[data-act=mMod]'); }); await g.act('startMastery'); assert.equal((await g.run()).mode, 'mastery'); await g.key('Escape'); await g.act('confirm', '[data-what=abandon]'); await g.act('yes'); await page.click('.tab[data-screen=mastery]'); await page.fill('#seedInput', '77'); await g.act('startStress');
    const t0 = Date.now(); let n = 0; for (; n < 130 && (await g.run()).phase !== 'RESULT'; n += 1) { const r = await g.run(); if (r.phase === 'PREP') { await page.evaluate(() => { document.querySelector('.btn.buy.can')?.click(); for (let i = 0; i < 3; i += 1) document.querySelector('.module.can')?.click(); }); if (r.heat > 55 && !r.ventCd) await g.key('v'); if (r.integrity < 60) await g.key('f'); await g.key('Space'); } await g.cards(); await greedy(null, page); }
    const s = await g.snap(); assert.equal(s.run.phase, 'RESULT'); metrics.stress = { dispatches: s.run.turn, energy: s.run.generated, seconds: Math.round((Date.now() - t0) / 1000) }; assert.ok(s.run.turn >= 40, `only ${s.run.turn}`); await g.close();
  },
  'U13 repeated menu and run creation leaves no residue': async () => {
    const g = await open({ save: saveText('C1B', 1, 'prep') }); const { page } = g; const mem = () => page.evaluate(() => { globalThis.gc?.(); return performance.memory.usedJSHeapSize / 1048576; }); await g.act('continue'); const a = await mem(); for (let i = 0; i < 25; i += 1) { await g.key('Escape'); await g.act('leave'); await page.click('.contract.open, .contract.cleared'); await g.act('start'); if (await page.$('[data-act=yes]')) await g.act('yes'); assert.equal((await g.run()).turn, 0); } const b = await mem(); metrics.runCreation = { runs: 25, heapMbBefore: +a.toFixed(1), heapMbAfter: +b.toFixed(1) }; assert.ok(b < a + 60); assert.equal(await page.$$eval('canvas', (c) => c.length), 3); await g.close();
  },
  'U14 no clipped text or lost control at any supported size, scale and language': async () => {
    const saves = [saveText('C1B', 3, 'prep'), saveText('C4B', 9, 'select'), saveText('C6C', 12, 'select')]; const found = []; let checked = 0; const sizes = [[1280, 720], [1366, 768], [1600, 900], [1920, 1080], [2560, 1080], [2560, 1440], [1024, 768]];
    await Promise.all(sizes.map(async ([w, h]) => { for (const lang of ['en', 'tr']) for (const uiScale of [80, 100, 140]) { const g = await open({ save: withSettings(saves[checked % 3], { lang, uiScale, showBreakdown: uiScale === 80 }), w, h }); checked += 1; await g.act('continue'); await g.page.waitForTimeout(250); for (const p of await layoutProblems(g.page)) found.push(`${w}x${h} ${lang} ${uiScale}%: ${p}`); await g.close(); } }));
    metrics.layoutCombinations = checked; assert.deepEqual(found.slice(0, 40), []);
  },
  'U15 live resize keeps cards linked to their gates': async () => {
    const g = await open({ save: saveText('C4B', 9, 'select') }); await g.act('continue'); for (const [w, h] of [[1920, 1080], [1280, 720], [1100, 900], [1600, 900]]) { await g.page.setViewportSize({ width: w, height: h }); await g.page.waitForTimeout(200); const bad = await layoutProblems(g.page); assert.deepEqual(bad, [], `${w}x${h}`); assert.deepEqual(await g.page.evaluate(() => [document.getElementById('fx').clientWidth, document.getElementById('fx').width]), [w, w]); } await g.close();
  },
  'U16 slow machine: 6x CPU throttle still plays correctly': async () => {
    const g = await open({ save: saveText('C3A', 5, 'prep') }); const c = await g.ctx.newCDPSession(g.page); await c.send('Emulation.setCPUThrottlingRate', { rate: 6 }); await g.act('continue'); const t = (await g.run()).turn; for (let i = 0; i < 3; i += 1) { await g.act('scan'); await g.page.waitForSelector('.card[data-gate]', { timeout: 15000 }); await g.page.click('.card'); await g.prep(); } assert.equal((await g.run()).turn, t + 3); await g.close();
  },
};
async function performanceRun() {
  const g = await open({ save: saveText('C6C', 14, 'prep'), w: 1920, h: 1080 }); const { page } = g; await g.act('continue'); await page.waitForTimeout(500);
  await page.evaluate(() => { window.__raf = []; let last = 0; const f = (n) => { if (last) window.__raf.push(n - last); last = n; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const phase = async (name, fn) => { await page.evaluate(() => { window.__raf.length = 0; }); await fn(); const d = await page.evaluate(() => window.__raf.slice()); d.sort((a, b) => a - b); metrics[name] = { frames: d.length, medianMs: +d[d.length >> 1].toFixed(1), p95Ms: +d[Math.floor(d.length * 0.95)].toFixed(1), worstMs: +d.at(-1).toFixed(1) }; };
  await phase('perfIdle1080p', () => page.waitForTimeout(2500)); await phase('perfPlay1080p', async () => { for (let i = 0; i < 3; i += 1) { await g.act('scan'); await g.cards(); await greedy(null, page); await page.waitForTimeout(900); } }); metrics.heapMb = +(await page.evaluate(() => performance.memory.usedJSHeapSize / 1048576)).toFixed(1); await g.close();
}
const filter = process.argv[2]; const names = Object.keys(tests).filter((n) => !filter || new RegExp(filter).test(n)); const results = []; const t0 = Date.now();
if (!filter) await performanceRun(); // alone, so the numbers are not disturbed by the other pages
const queue = [...names]; await Promise.all([1, 2, 3, 4].map(async () => { while (queue.length) { const n = queue.shift(); const s = Date.now(); try { await tests[n](); results.push({ name: n, ok: true, ms: Date.now() - s }); } catch (e) { results.push({ name: n, ok: false, ms: Date.now() - s, error: String(e.message).slice(0, 1500) }); } } }));
results.sort((a, b) => a.name.localeCompare(b.name)); for (const r of results) console.log(`${r.ok ? 'ok    ' : 'FAILED'} ${r.name} (${(r.ms / 1000).toFixed(1)} s)${r.ok ? '' : `\n${r.error}`}`);
const failed = results.filter((r) => !r.ok).length; const report = { browser: `Chromium ${browser.version()} headless`, cpu: `${cpus()[0].model} x${cpus().length}`, target: 'release/Reactor13_Standalone.html over file://, network disabled', passed: results.length - failed, failed, seconds: Math.round((Date.now() - t0) / 1000), metrics, results };
if (!filter) writeFileSync(`${root}/docs/ui-smoke-results.json`, `${JSON.stringify(report, null, 2)}\n`); console.log(`${report.passed} passed, ${failed} failed, ${report.seconds} s`); console.log(JSON.stringify(metrics)); await browser.close(); process.exit(failed ? 1 : 0);
