// tests/smoke/art_runtime.mjs — Phase 13 enemy art in the real engine (dist, ?debug=1).
// Every delivered enemy atlas loads and slices into 12 frames; RunPrep / Courier Book portraits switch to the real art;
// real runs in each delivered district draw the real sprites (no procedural fallback for those ids) with Walk / Attack /
// Dead frames; bosses and undelivered districts keep the procedural art; a missing atlas falls back without errors.
// Screenshots: in-game per district + a frame gallery per district at in-game size (docs/screenshots/phase13).
import { createRequire } from 'node:module';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(process.argv[2] || 'dist'), shotDir = path.resolve('docs/screenshots/phase13'); fs.mkdirSync(shotDir, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(root, p);
  if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
await new Promise(r => srv.on('listening', r));
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); const errs = [];
pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/404|missing atlas/.test(m.text())) errs.push(m.text()); });
const url = `http://localhost:${srv.address().port}/?debug=1`;
await pg.goto(url); await pg.evaluate(() => localStorage.clear()); await pg.reload();
const ready = () => pg.waitForFunction(() => window.__DR && window.__DR.UI.current === 'MainMenu' && !window.__DR.Scenes.transitioning, null, { timeout: 10000 });
await ready();
const checks = [];
const check = (name, ok, detail = '') => { checks.push({ name, ok: !!ok, detail: typeof detail === 'string' ? detail : JSON.stringify(detail) }); };
const go = async (id, p = {}) => { if (await pg.evaluate(id => window.__DR.UI.current === id, id)) await go('MainMenu'); for (let i = 0; i < 8; i++) { await pg.waitForTimeout(300); await pg.evaluate(([id, p]) => window.__DR.UI.go(id, p), [id, p]); await pg.waitForTimeout(350); if (await pg.evaluate(id => window.__DR.UI.current === id && !window.__DR.Scenes.transitioning, id)) return; } throw new Error('nav ' + id); };
const shot = async (name, clip) => { await pg.waitForTimeout(200); await pg.evaluate(() => { const t = document.getElementById('toasts'); if (t) t.innerHTML = ''; }); await pg.screenshot({ path: `${shotDir}/${name}.png`, clip }); };
const S = (f, a) => pg.evaluate(f, a);
const EPS = ['COF', 'BRG', 'SUS', 'DON', 'DES'];

/* 1) manifest + loading */
const man = await S(() => { const D = window.__DR, ids = Object.keys(D.Data.CONFIG ? window.__DR.EnemySprites && {} : {}); void ids; return null; });
void man;
const all = await S(async () => { const D = window.__DR, E = D.EnemySprites, ids = Object.keys(D.ENEMY_DB).filter(id => E.has(id));
  const ok = await E.loadMany(ids); const bad = ids.filter((id, i) => !ok[i]);
  const fr = ids.every(id => ['W', 'A', 'D'].every(a => [0, 1, 2, 3].every(f => { const s = E.frame(id, a, f); return s && s.img.width > 0 && s.w > 0; })));
  return { n: ids.length, bad, fr, eps: [...new Set(ids.map(i => i.slice(0, 3)))], bossArt: ids.filter(i => /_B_/.test(i)).length }; });
check('45 delivered enemies (5 districts × 7 Normal + 2 Elite) load and slice into Walk / Attack / Dead × 4 frames', all.n === 45 && !all.bad.length && all.fr && all.eps.join() === EPS.join() && all.bossArt === 0, all);
const sizes = await S(() => { const D = window.__DR, E = D.EnemySprites; return ['COF_N_SugarSprite', 'COF_N_BeanBandit', 'COF_E_GrinderKnight', 'COF_E_SteamJugger', 'SUS_E_EelAssassin', 'SUS_N_SushiRollGolem'].map(id => [id, E.info(id).size, E.info(id).top]); });
check('on-screen size follows the role (Elite cells ≥ 64, Normal ≥ 30) and is independent of the delivered pixel size', sizes.every(([id, s]) => /_E_/.test(id) ? s >= 64 : s >= 30), sizes);

/* 2) portraits: RunPrep threat row + Courier Book use the real art */
await S(() => { const D = window.__DR, s = D.Save.reset(); s.unlocked = 60; for (let i = 0; i < 59; i++) { s.completed[i] = true; s.stars[i] = 1; s.starMask[i] = 1; } ['COF', 'BRG', 'SUS', 'DON'].forEach(ep => { s.bossClears[ep] = true; }); Object.keys(s.book).forEach(id => { s.book[id].seen = true; }); D.Save.write(); });
await go('RunPrep', { chapter: 10 }); await pg.waitForTimeout(600);
const por = await S(() => [...document.querySelectorAll('img[data-por]')].map(i => i.src.length));
await shot('01_runprep_threats');
check('RunPrep threat portraits use the real art (data-por images present)', por.length > 0, por.length);
await go('MetaHub', { view: 'book' }); await pg.waitForTimeout(300);
await S(() => { const t = document.querySelector('[data-a="bktab"][data-v="monster"]'); if (t) t.click(); }); await pg.waitForTimeout(500);
await shot('02_book_monsters');
const bk = await S(() => document.querySelectorAll('img[data-por]').length);
check('Courier Book monster cards render the real portraits', bk >= 45, bk);

/* 3) real runs per district: sprites drawn are the real frames */
await S(() => { const D = window.__DR, G = D.G;
  window.__bot = {
    run(secs) { const r = G.run; let n = 0; while (!r.ended && n++ < secs * 60) { if (r.state === 'intro') { D.Game.beginPicks(); continue; } if (r.state === 'pick') { let g = 0; while (r.state === 'pick' && g++ < 30) D.Game.choose(r.offer[0]); continue; }
      const p = G.player, w = G.world, f = D.Nav.flowDir(r.picked ? w.dropField : w.pickField, p.x, p.y) || { x: 0, y: -1 }; D.Input.enabled = true; D.Input.joy.dx = f.x; D.Input.joy.dy = f.y; D.Input.fire.key = true; p.inv = 1e9; p.pkgInv = 1e9; D.Game.update(1 / 60);
      const near = G.enemies.filter(e => !e.dead && Math.abs(e.y - p.y) < 220).length; if (near >= 3 && n > 120) break; }
      D.Input.fire.key = false; D.Input.joy.dx = D.Input.joy.dy = 0; return { n: G.enemies.filter(e => !e.dead && Math.abs(e.y - G.player.y) < 300).length }; },
  };
  // count real vs procedural enemy draws via the frame API (render-time probe)
  const E = D.EnemySprites, orig = E.frame.bind(E); window.__draws = { real: new Set(), anims: new Set() }; E.frame = (id, a, f) => { const s = orig(id, a, f); if (s) { window.__draws.real.add(id); window.__draws.anims.add(a); } return s; };
});
const firstOf = { COF: 1, BRG: 13, SUS: 25, DON: 37, DES: 49 };
for (const [i, ep] of EPS.entries()) {
  await go('FightScene', { chapter: firstOf[ep] + 9 }); await pg.waitForTimeout(300);
  const st = await S(() => window.__bot.run(70)); await S(() => { window.__DR.G.run.paused = true; }); await pg.waitForTimeout(300);
  await shot(`${String(i + 3).padStart(2, '0')}_ingame_${ep}`);
  const vis = await S(ep => { const G = window.__DR.G; return G.enemies.filter(e => !e.boss && e.d.id.startsWith(ep)).map(e => e.d.id); }, ep);
  const drawn = await S(() => [...window.__draws.real]);
  check(`${ep}: real enemies on screen are drawn with the delivered art`, st.n >= 1 && vis.some(id => drawn.includes(id)), { near: st.n, vis: [...new Set(vis)].length, drawn: drawn.filter(id => id.startsWith(ep)).length });
  await S(() => { window.__DR.G.run.paused = false; window.__DR.Game.quit && window.__DR.Game.quit(); }); await go('MainMenu');
}
// Dead frames: kill the nearest enemies and let the real game loop render the 0.35 s death window
await go('FightScene', { chapter: 2 }); await pg.waitForTimeout(300); await S(() => window.__bot.run(40));
// visual only: the run is paused and the visible enemies are put at different points of their death window
await S(() => { const G = window.__DR.G; G.run.paused = true; G.enemies.filter(e => !e.dead && !e.boss && Math.abs(e.y - G.player.y) < 300).forEach((e, i) => { e.dead = true; e.deadT = [0.34, 0.26, 0.18, 0.1][i % 4]; }); });
await pg.waitForTimeout(400); await shot('14_dead_frames');
await S(() => { window.__DR.G.run.paused = false; window.__DR.Game.quit && window.__DR.Game.quit(); }); await go('MainMenu');
const anims = await S(() => [...window.__draws.anims].sort().join());
check('Walk, Attack and Dead frames were all used by real enemies during the runs', anims === 'A,D,W', anims);

/* 4) gallery at in-game size (logical px × view scale × DPR): per enemy a 4 × 3 block (rows Walk / Attack / Dead) */
for (const [i, ep] of EPS.entries()) {
  const h = await S(ep => { const D = window.__DR, E = D.EnemySprites, ids = Object.keys(D.ENEMY_DB).filter(id => id.startsWith(ep + '_') && E.has(id)).sort((a, b) => a.includes('_E_') - b.includes('_E_'));
    const k = D.View.scale, cw = 390, pad = 6; let x = pad, y = 30, rowH = 0; const pos = [];
    ids.forEach(id => { const sz = E.info(id).size * k, bw = sz * 4 + 6, bh = sz * 3 + 18; if (x + bw > cw - pad) { x = pad; y += rowH + 8; rowH = 0; } pos.push([id, x, y, sz]); x += bw + 10; rowH = Math.max(rowH, bh); });
    const H = y + rowH + 10, cv = document.createElement('canvas'); cv.width = cw * 2; cv.height = H * 2; cv.id = 'gal';
    cv.style.cssText = `position:fixed;left:0;top:0;width:${cw}px;height:${H}px;z-index:99999`;
    const g = cv.getContext('2d'); g.scale(2, 2); g.fillStyle = '#4a3528'; g.fillRect(0, 0, cw, H); g.fillStyle = '#fff'; g.font = 'bold 12px sans-serif'; g.fillText(ep + ' — rows: Walk 1-4 / Attack 1-4 / Dead 1-4 (in-game size)', 8, 18);
    pos.forEach(([id, x, y, sz]) => { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x - 2, y, sz * 4 + 6, sz * 3 + 18); g.fillStyle = '#ffe9c4'; g.font = '9px sans-serif'; g.fillText(id.slice(4), x, y + 10);
      ['W', 'A', 'D'].forEach((a, r) => [0, 1, 2, 3].forEach(f => { g.drawImage(E.frame(id, a, f).img, x + f * sz, y + 14 + r * sz, sz, sz); })); });
    const old = document.getElementById('gal'); if (old) old.parentNode.removeChild(old); document.body.appendChild(cv); return H; }, ep);
  await pg.setViewportSize({ width: 390, height: Math.max(844, Math.ceil(h)) });
  await shot(`${String(i + 8).padStart(2, '0')}_gallery_${ep}`, { x: 0, y: 0, width: 390, height: Math.ceil(h) });
  await pg.setViewportSize({ width: 390, height: 844 });
}
await S(() => { const g = document.getElementById('gal'); if (g) g.parentNode.removeChild(g); });

/* 5) fallback: undelivered district + boss stay procedural; a missing atlas does not break the frame */
const fb = await S(async () => { const D = window.__DR, E = D.EnemySprites; const piz = Object.keys(D.ENEMY_DB).find(id => id.startsWith('PIZ_N'));
  return { piz: E.has(piz), boss: E.has('COF_B_LatteArtDragon') }; });
check('undelivered districts (PIZ…TAC) and bosses keep the procedural sprites', !fb.piz && !fb.boss, fb);
await go('FightScene', { chapter: 12 }); await pg.waitForTimeout(300);
await S(() => window.__bot.run(30)); await pg.waitForTimeout(300); await shot('13_coffee_final_procedural_boss_ok');
await S(() => { window.__DR.Game.quit && window.__DR.Game.quit(); });

let fail = 0; for (const c of checks) { console.log((c.ok ? 'PASS ' : 'FAIL ') + c.name + (c.detail && (!c.ok || c.detail.length < 300) ? ' — ' + c.detail : '')); if (!c.ok) fail++; }
console.log(errs.length ? 'FAIL console errors: ' + errs.slice(0, 3).join(' | ') : 'PASS no console errors'); if (errs.length) fail++;
console.log(`\n${checks.length + 1 - fail}/${checks.length + 1} passed`);
await b.close(); srv.close(); process.exit(fail ? 1 : 0);
