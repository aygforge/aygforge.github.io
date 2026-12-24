// Shared Playwright helpers for the test build.
const { chromium } = require('playwright'); const path = require('path');
const DEV = 'file://' + path.resolve(__dirname, '../build/dev.html');
exports.DEV = DEV;
exports.open = async (o = {}) => {
  const browser = o.browser || await chromium.launch(); const ctx = await browser.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, deviceScaleFactor: o.dpr || 2, hasTouch: o.touch !== false, isMobile: o.touch !== false, locale: o.locale || 'tr-TR', timezoneId: 'Europe/Istanbul' });
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(e.stack || String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(o.url || DEV); if (!o.url) await page.evaluate(() => window.__vr.ready.then(() => 0)); return { browser, ctx, page, errors };
};
/** Put the profile in a legal advanced state (levels 1..n cleared) without touching game rules. */
exports.profile = (page, o) => page.evaluate((q) => { const a = window.__vr.app, p = a.p; p.settings.chosen = true; p.settings.locale = q.locale || 'tr'; p.tutorial = true; for (let i = 0; i < 200; i++) { p.best[i] = i < q.level - 1 ? (i % 3 === 0 && !q.full ? 2 : 3) : 0; p.clear[i] = p.best[i] >= 2 ? 1 : 0; p.perfect[i] = p.best[i] === 3 ? 1 : 0; } const wmax = Math.floor((q.level - 1) / 10); p.found = {}; p.gold = {}; for (let k = 0; k < wmax * 20; k++) p.found[k] = 1 + (k * 7) % 90; for (let w = 0; w < wmax; w++) p.gold[w * 20 + 19] = 1; const r = (q.level - 1) % 10; for (let k = 0; k < r * 2; k++) p.found[wmax * 20 + k] = 3; for (const s of ['power', 'range', 'speed']) p.stats[s] = q.stat ?? Math.round(q.level * 0.7); p.coins = q.coins ?? 1234; p.model = Math.min(9, Math.floor((q.level - 1) / 20)); p.skin = q.skin ?? -1; p.totals.runs = 9; a.att = null; a.demo = null; a.mode = 'x'; a.applySettings(); a.saveState(); a.show('home'); }, o);
exports.bot = (page, on = true) => page.evaluate((v) => { const a = window.__vr.app; if (!v) { delete a.input.command; return; } let b = null, s = null; a.input.command = (sim) => { if (s !== sim) { s = sim; b = new window.__vr.Bot(sim); } return b.command(); }; }, on);
exports.wait = (ms) => new Promise((r) => setTimeout(r, ms));
