// tests/smoke/shots_phase08.mjs — real-build screenshots for Phase 08 (Dümen Restoran / Kumpir Komutanlığı / Taco Tornado) (dist, ?debug=1). Runs go through the real UI
// (RunPrep -> FightScene -> intro "Başla"); the live RAF loop renders. Debug-only: invulnerability + teleport so
// every frame shows the intended content (combat segment / boss telegraph). Output: docs/screenshots/phase08/.
import { createRequire } from 'node:module';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(process.argv[2] || 'dist'), out = path.resolve('docs/screenshots/phase08'); fs.mkdirSync(out, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { let p = q.url.split('?')[0]; if (p === '/') p = '/index.html'; const f = path.join(root, p);
  if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
await new Promise(r => srv.on('listening', r));
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); const errs = [];
pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await pg.goto(`http://localhost:${srv.address().port}/?debug=1`); await pg.evaluate(() => localStorage.clear()); await pg.reload();
const idle = id => pg.waitForFunction(i => window.__DR && window.__DR.UI.current === i && !window.__DR.Scenes.transitioning, id, { timeout: 10000 });
await idle('MainMenu');
/** Navigation is debounced in the app: retry until the wanted scene is active and settled. */
async function go(id, params = {}) {
  for (let i = 0; i < 8; i++) { await pg.waitForTimeout(380); await pg.evaluate(([id, p]) => window.__DR.UI.go(id, p), [id, params]); await pg.waitForTimeout(380);
    const ok = await pg.evaluate(([id, p]) => window.__DR.UI.current === id && !window.__DR.Scenes.transitioning && (!p.chapter || window.__DR.UI.state.prepChapter === p.chapter), [id, params]); if (ok) return; }
  throw new Error('navigation to ' + id + ' failed');
}
async function leaveRun() { await pg.evaluate(() => { window.__DR.Input.fire.key = false; window.__DR.UI.closeModal(); window.__DR.UI.quitRun(); }); await pg.waitForTimeout(500); await go('MainMenu'); }
// Playwright's click scrolls overflow:hidden containers into view (not possible for a player); click from JS instead.
const tap = sel => pg.evaluate(sel => { const e = document.querySelector(sel); if (e) e.click(); return !!e; }, sel);
const shot = async name => { await pg.screenshot({ path: path.join(out, name + '.png') }); console.log('shot', name); };
// a save with every boss up to Kumpir Komutanlığı beaten -> all ten districts open, Taco Tornado current
const ALL = { COF: true, BRG: true, SUS: true, DON: true, DES: true, PIZ: true, VEG: true, FSH: true, KUM: true };
await pg.evaluate(A => { const D = window.__DR, s = D.Save.data; Object.assign(s.bossClears, A); Object.assign(s.episodes, { coffee: true, burger: true, sushi: true, doner: true, dessert: true, pizza: true, veg: true, fish: true, kumpir: true });
  s.completed.fill(true, 0, 108); s.stars.fill(3, 0, 12); s.stars.fill(2, 12, 108); s.unlocked = 112; s.level = 30; s.coins = 9800; for (const id in s.book) { s.book[id].seen = true; s.book[id].enc = 3; } D.Save.write(); }, ALL);
await go('Settings'); await go('MainMenu'); await pg.waitForTimeout(600); await shot('01_mainmenu_tac_current');
for (const [n, name] of [[89, '02_runprep_fsh_ice'], [101, '05_runprep_kum_butter'], [113, '06_runprep_tac_salsa']]) { await go('MainMenu'); await go('RunPrep', { chapter: n }); await pg.waitForTimeout(500); await shot(name); }
const resolvePicks = async () => { for (let i = 0; i < 8; i++) { const k = await pg.evaluate(() => window.__DR.UI.modalKind); if (k !== 'pick') return; await tap('[data-a="pickskill"]'); await pg.waitForTimeout(120); } };
async function run(n, prep) {
  await go('MainMenu'); await go('RunPrep', { chapter: n });
  await tap('[data-a="start"]'); await idle('FightScene'); await pg.waitForTimeout(300);
  if (prep) await prep();
  await tap('[data-a="begin"]'); await pg.waitForTimeout(200);
  await resolvePicks();
}
/** Teleport just below the first combat segment holding enemy `sh` (or the busiest one) and let the live loop run. */
async function fightAt(sh, ms) {
  await pg.evaluate(() => { const G = window.__DR.G, w = G.world, p = G.player; p.x = w.pickup.x; p.y = w.pickup.y + 4; }); await pg.waitForTimeout(400); await resolvePicks();
  await pg.evaluate(sh => { const D = window.__DR, G = D.G, w = G.world, p = G.player; p.inv = 1e9; p.pkgInv = 1e9;
    const seg = w.segs.find(s => s.name === sh) || w.segs.find(s => s.enemies.includes(sh)) || w.segs.slice().sort((a, b) => b.enemies.length - a.enemies.length)[0];
    p.y = seg.r1 * 24 + 18; p.x = 180; const f = D.Nav; if (f.blocked(p.x, p.y, p.half, false)) f.unstick(p, false); }, sh);
  const t0 = Date.now(); while (Date.now() - t0 < ms) { await pg.evaluate(() => { const p = window.__DR.G.player; p.inv = 1e9; p.pkgInv = 1e9; window.__DR.Input.fire.key = true; }); await resolvePicks(); await pg.waitForTimeout(120); }
}
// district gameplay: themed tileset + restaurant floor hazard, new enemies in action
for (const [n, sh, name] of [[89, 'FISH_MARKET', '07_fsh_gameplay_C05_ice'], [101, 'BUTTER_LANE', '08_kum_gameplay_C05_butter'], [117, 'FAJ', '09_tac_gameplay_C09'], [113, 'SALSA_RIVER', '10_tac_gameplay_C05_salsa']]) {
  await pg.evaluate(A => { const s = window.__DR.Save.data; s.unlocked = 120; Object.assign(s.bossClears, A); }, ALL);
  await run(n); await fightAt(sh, 1600); await shot(name);
  await leaveRun();
}
// boss fights: enter the arena, wait for a telegraph of each wanted mechanic
for (const [n, types, name] of [[96, ['wave', 'lines', 'circles'], '11_boss_fsh_leviathan'], [108, ['rain', 'dash'], '12_boss_kum_ironspud'], [120, ['chase', 'wave', 'rain'], '13_boss_tac_tornado']]) {
  await run(n);
  await pg.evaluate(() => { const D = window.__DR, G = D.G, w = G.world, p = G.player; p.x = w.pickup.x; p.y = w.pickup.y + 4; });
  await pg.waitForTimeout(200);
  await pg.evaluate(() => { const G = window.__DR.G, A = G.world.arena, p = G.player; p.x = A.cx; p.y = A.bottom - 40; p.inv = 1e9; p.pkgInv = 1e9; p.hp = p.maxHp; });
  let got = null; const t0 = Date.now();
  while (Date.now() - t0 < 30000) {
    await resolvePicks();
    got = await pg.evaluate(types => { const D = window.__DR, G = D.G, B = G.run.boss, p = G.player; p.inv = 1e9; p.pkgInv = 1e9; D.Input.fire.key = true;
      if (B && B.state === 'fight' && B.phase === 0 && B.e.invuln <= 0) B.e.hp = Math.floor(B.e.maxHp * 0.6); // show phase-2 art/patterns sooner
      return B && B.atk && B.atk.stage === 'warn' && B.atk.t > B.atk.warn * 0.55 && types.includes(B.atk.type) && B.phase >= 1 ? B.atk.type : null; }, types);
    if (got) break; await pg.waitForTimeout(60);
  }
  await shot(name + (got ? '_' + got : ''));
  await leaveRun();
}
// courier book: districts + new enemy entries
await go('MetaHub');
await pg.evaluate(() => { const b = document.querySelector('[data-a="view"][data-v="book"]'); if (b) b.click(); }); await pg.waitForTimeout(400);
await pg.evaluate(() => { const s = document.querySelector('.bk'); if (s) s.scrollTop = 0; }); await shot('14_book_districts');
await pg.evaluate(() => { const s = document.querySelector('.bk'), e = [...document.querySelectorAll('.bk-e')].find(x => /Eel Sprinter/.test(x.textContent)); if (s && e) s.scrollTop = e.offsetTop - 60; }); await pg.waitForTimeout(200); await shot('15_book_fsh_enemies');
await pg.evaluate(() => { const s = document.querySelector('.bk'), e = [...document.querySelectorAll('.bk-e')].find(x => /Tortilla Thief/.test(x.textContent)); if (s && e) s.scrollTop = e.offsetTop - 60; }); await pg.waitForTimeout(200); await shot('16_book_tac_enemies');
// final unlock: every district boss beaten -> campaign complete main menu
await pg.evaluate(() => { const D = window.__DR, s = D.Save.data; for (const k in s.bossClears) s.bossClears[k] = true; for (const k in s.episodes) s.episodes[k] = true; s.completed.fill(true); s.stars.fill(3); s.unlocked = 120; D.Save.write(); });
await go('Settings'); await go('MainMenu'); await pg.waitForTimeout(600); await shot('17_mainmenu_campaign_complete');
console.log(errs.length ? 'console errors: ' + errs.slice(0, 3).join(' | ') : 'no console errors');
await b.close(); srv.close(); process.exit(errs.length ? 1 : 0);
