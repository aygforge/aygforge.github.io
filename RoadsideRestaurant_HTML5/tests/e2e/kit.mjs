// Tarayıcı testi araçları: gerçek Chromium, gerçek tıklama/klavye/dokunma. Oyun kodu taklit edilmez.
import { createRequire } from 'node:module'; import { createServer } from 'node:http'; import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'; import { resolve, extname } from 'node:path';
import { ROOT } from '../../scripts/build.mjs'; import { Bot, Game } from '../bot.mjs'; import { encode } from '../../src/platform/store.js';
export const { chromium } = createRequire(import.meta.url)('playwright');
export const OUT = resolve(ROOT, 'tests/e2e/out'); mkdirSync(OUT, { recursive: true });
export const PROD = 'file://' + resolve(ROOT, 'dist/RoadsideRestaurant_Standalone.html'), DEV = 'file://' + resolve(ROOT, 'build/dev.html'), VIEWER = 'file://' + resolve(ROOT, 'dist/RoadsideRestaurant_AssetViewer.html');
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export function check(v, msg) { if (!v) throw new Error('beklenti: ' + msg); }
export function same(a, b, msg) { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`beklenti: ${msg} — gelen ${JSON.stringify(a)} / istenen ${JSON.stringify(b)}`); }
// Botla gerçek oyundan üretilen durumlar: gün 9 (R2) ve final sonrası (R5; ayrıca servis ortası)
export function fixtures() {
  const f = resolve(OUT, 'fixtures.json'); if (existsSync(f)) return JSON.parse(readFileSync(f, 'utf8'));
  const G = Game.create(7, 'QA'), b = new Bot(G, {}), out = {}; b.runDays(8); out.mid = JSON.stringify(G.S); b.runDays(15); while (G.S.chapter < 5) b.runDays(1); b.runDays(1); out.late = JSON.stringify(G.S);
  for (let i = 0; i < 60000 && !(G.S.open && G.S.customers.filter((c) => c.sitting).length >= 5 && G.S.clock > 4000); i++) { b.step(); G.tick(); } out.busy = JSON.stringify(G.S); writeFileSync(f, JSON.stringify(out)); return out;
}
export const saveText = (json, rev = 5) => encode(JSON.parse(json), { revision: rev, savedAt: 1700000000000, name: 'QA' });
export async function open(browser, { w = 1280, h = 720, dpr = 1, touch = false, url = DEV, lang = 'tr-TR', init = null, ctx = null } = {}) {
  const c = ctx || await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: touch, isMobile: touch, locale: lang, acceptDownloads: true }), p = await c.newPage(); p.setDefaultTimeout(9000);
  p.errs = []; p.reqs = []; p.touch = touch; p.on('pageerror', (e) => p.errs.push(e.stack.slice(0, 400))); p.on('console', (m) => { if (m.type() === 'error') p.errs.push(m.text().slice(0, 300)); }); p.on('request', (r) => { if (!/^(data|blob):/.test(r.url())) p.reqs.push(r.url()); });
  if (init) await p.addInitScript(init); await p.goto(url); await p.waitForSelector('#title button, #assets, body', { timeout: 8000 }); return p;
}
export const key = (p, k) => p.click(`#modals [data-key="${k}"]`, { timeout: 4000 });
export const modal = (p) => p.evaluate(() => { const e = document.querySelector('#modals [data-modal]'); return e ? e.dataset.modal : null; });
export const S = (p, f, a) => p.evaluate(([s, x]) => (new Function('S', 'app', 'a', 'return (' + s + ')(S, app, a)'))(__rr.game && __rr.game.S, __rr, x), [f.toString(), a]);
export async function enter(p, json) { await p.evaluate((s) => __rr.enter(1, JSON.parse(s), 'QA'), json); await p.waitForFunction(() => __rr.playing, null, { timeout: 8000 }); }
export async function calm(p) { for (let i = 0; i < 12 && (await modal(p)); i++) { await p.keyboard.press('Escape'); await wait(120); } }
export async function shot(p, name) { await p.waitForTimeout(260); await p.screenshot({ path: resolve(OUT, name + '.png') }); }
// Oyuncuyu hedefe gerçek tıklamayla götürüp eylemi yaptırır: dünyadaki noktaya tıklar
export async function clickWorld(p, id) {
  const pt = await p.evaluate((i) => { const a = __rr, r = a.game.targetRect(i); if (!r) return null; const o = a.r.toWorld(0, 0), q = a.r.toWorld(100, 100), k = 100 / (q[0] - o[0]); return [(r[0] + r[2] / 2 - o[0]) * k, (r[1] + r[3] / 2 - o[1]) * k]; }, id); check(pt, 'hedef yok ' + id); if (p.touch) await p.touchscreen.tap(pt[0], pt[1]); else await p.mouse.click(pt[0], pt[1]);
}
// Öğreticiyi yalnız ekrandaki kılavuz düğmesi, E tuşu/Eylem düğmesi ve panel düğmeleriyle oynar. __rr kullanmaz; üretim yapısında da çalışır.
export async function tutorial(p, { max = 330, seen = {} } = {}) {
  const tap = async (s) => { const e = await p.$(s); if (!e) return false; try { if (p.touch) await e.tap({ timeout: 700 }); else await e.click({ timeout: 700 }); return true; } catch { return false; } };
  for (let i = 0; i < max; i++) {
    const m = await modal(p);
    if (m === 'station') { if (!(await tap('#modals [data-key="fill"]:not(:disabled)'))) { await tap('#modals [data-key="r-vegetable_soup"]'); if (!(await tap('#modals [data-key="cook"]:not(:disabled)'))) await tap('#modals [data-key="__x"]'); } }
    else if (m === 'mail') { seen.mail = 1; if (await tap('#modals [data-key="go"]:not(:disabled)')) { await wait(150); await tap('#modals [data-key="yes"]'); await wait(200); return i; } await tap('#modals [data-key="abvegetable_soup"]'); }
    else if (m === 'confirm') await tap('#modals [data-key="yes"]'); else if (m) await tap('#modals [data-key="ok"], #modals [data-key="__x"]');
    else if (await p.$('.modebar button')) await (p.touch ? tap('.modebar .btn-green') : p.keyboard.press('KeyE'));
    else { const lab = await p.$eval('.act span', (e) => e.textContent).catch(() => ''); if (/Hesab|Servis et|Tepsiye|bill|Serve|Plate/i.test(lab)) await (p.touch ? tap('.act') : p.keyboard.press('KeyE')); else await tap('.guide:not([hidden])'); }
    await wait(260); if (p.errs.length) throw new Error(p.errs[0]);
  }
  throw new Error('öğretici bitmedi; son panel ' + (await modal(p)) + ' kılavuz ' + (await p.$eval('.guide', (e) => e.textContent).catch(() => '-')));
}
export async function newGame(p, slot = 1) { await p.click('[data-key="title.new"]'); await key(p, 'n' + slot); await key(p, 'go'); await p.waitForSelector('.topbar', { timeout: 6000 }); await wait(700); }
export function serve(dir = resolve(ROOT, 'dist')) { // yerel statik sunucu (Web paketi)
  const T = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.js': 'text/javascript', '.css': 'text/css' }; const s = createServer((q, r) => { const f = resolve(dir, '.' + decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, existsSync(resolve(dir, 'index.html')) ? '/index.html' : '/RoadsideRestaurant_Standalone.html')); if (!f.startsWith(dir) || !existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); });
  return new Promise((ok) => s.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}/`, close: () => s.close() })));
}
