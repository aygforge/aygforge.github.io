// tests/smoke/mastery_runtime.mjs — Phase 09: real-engine reachability of every star goal and mastery goal (120 chapters,
// 360 stars, 240 mastery) + RunSummary / RunPrep UI for stars, mastery state and star-reward claim (dist, ?debug=1).
// Bot = flow-field steering + held fire with debug invulnerability ("clean play"): it proves each goal's content exists
// and its stat path works in the real run; it does not measure difficulty. Pacifist chapters get a no-fire run;
// shortcut goals get one debug step onto the risky tile of the split route.
import { createRequire } from 'node:module';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(process.argv[2] || 'dist'), shotDir = path.resolve('docs/screenshots/phase09'); fs.mkdirSync(shotDir, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { let p = q.url.split('?')[0]; if (p === '/') p = '/index.html'; const f = path.join(root, p);
  if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
await new Promise(r => srv.on('listening', r));
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); const errs = [];
pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await pg.goto(`http://localhost:${srv.address().port}/?debug=1`); await pg.evaluate(() => localStorage.clear()); await pg.reload();
await pg.waitForFunction(() => window.__DR && window.__DR.UI.current === 'MainMenu' && !window.__DR.Scenes.transitioning, null, { timeout: 10000 });

const res = await pg.evaluate(() => {
  const D = window.__DR, G = D.G, CH = D.CHAPTERS, Gl = D.Goals, out = { rows: [] };
  const ORDER = ['COF', 'BRG', 'SUS', 'DON', 'DES', 'PIZ', 'VEG', 'FSH', 'KUM', 'TAC'];
  const prep = ch => { D.Save.reset(); ORDER.slice(0, ORDER.indexOf(ch.ep)).forEach(x => { D.Save.data.bossClears[x] = true; }); D.Save.data.unlocked = ch.n; };
  const pickAll = r => { let g = 0; while (r.state === 'pick' && g++ < 20) D.Game.choose(r.offer[0]); };
  function play(ch, { fire = true, shortcut = false, rc = 700, hunt = null, huntN = 99, garage = 0 } = {}) {
    prep(ch); D.Save.data.runCounter = rc; for (const k in D.Save.data.garage) D.Save.data.garage[k] = garage; const r = D.Game.start(ch.n, {}); D.Game.beginPicks(); pickAll(r); r.state = 'play';
    let steps = 0, jumped = false, hunted = !hunt;
    const huntAll = () => { // debug positioning (garage 10 = mid-campaign upgrades): stand below each wanted enemy and fire until it falls (or 25 s)
      const want = G.enemies.filter(e => !e.dead && !e.boss && !e.helper && (hunt === 'all' || e.d.elite));
      for (const e of want) { if (hunt === 'all' ? r.stats.kills >= huntN : r.stats.eliteKills >= huntN) break; for (let i = 0; i < 1500 && !e.dead && !r.ended; i++) { if (r.state === 'pick') { pickAll(r); continue; } const p = G.player; if (i % 90 === 0) { const OFF = [[0, 60], [0, -60], [60, 0], [-60, 0], [45, 45], [-45, 45], [45, -45], [-45, -45], [0, 90], [0, -90]], k0 = (i / 90) % OFF.length; for (let j = 0; j < OFF.length; j++) { const [ox, oy] = OFF[(k0 + j) % OFF.length], x = e.x + ox, y = e.y + oy; if (!D.Nav.blocked(x, y, p.half, false) && D.Nav.los(x, y, e.x, e.y)) { p.hx = x; p.hy = y; break; } } } p.x = p.hx ?? e.x; p.y = p.hy ?? e.y + 60; p.target = e; p.hp = p.maxHp; p.inv = 1e9; p.pkgInv = 1e9; D.Input.enabled = true; D.Input.joy.dx = D.Input.joy.dy = 0; D.Input.fire.key = true; D.Game.update(1 / 60); } }
    };
    while (!r.ended && steps++ < 420 * 60) {
      if (r.state === 'pick') { pickAll(r); continue; }
      const p = G.player, w = G.world;
      if (!hunted && r.picked) { hunted = true; huntAll(); continue; }
      if (shortcut && r.picked && !jumped) { // one debug step onto the nearest risky tile (split route), then normal steering
        let best = null; for (let i = 0; i < w.flag.length; i++) if (w.flag[i] & 1) { const x = (i % 15) * 24 + 12, y = Math.floor(i / 15) * 24 + 12, d = Math.abs(y - p.y); if (y < p.y && (!best || d < best.d)) best = { x, y, d }; }
        if (best && best.d < 200) { p.x = best.x; p.y = best.y; jumped = true; }
      }
      const f = D.Nav.flowDir(r.picked ? w.dropField : w.pickField, p.x, p.y) || { x: 0, y: -1 };
      D.Input.enabled = true; D.Input.joy.dx = f.x; D.Input.joy.dy = f.y; D.Input.fire.key = fire;
      p.inv = 1e9; p.pkgInv = 1e9;
      D.Game.update(1 / 60);
    }
    for (let i = 0; i < 200 && r.state === 'ending'; i++) D.Game.update(1 / 60);
    D.Input.fire.key = false; D.Input.joy.dx = D.Input.joy.dy = 0;
    const st = Object.assign({}, r.stats); D.Game.quit(); G.run = null; return { r, st };
  }
  for (const ch of CH) {
    const goals = [...ch.starGoals.map(g => ['star', g]), ...ch.masteryGoals.map(g => ['mastery', g])];
    const { r, st } = play(ch);
    const row = { id: ch.id, ok: r.success, reason: r.reason, time: +st.time.toFixed(1), timer: ch.timer, miss: [] };
    for (const [kind, g] of goals) {
      let ok = r.success && Gl.goalOk(ch, g, st);
      if (!ok && g.k === 'pacifist') { const x = play(ch, { fire: false }); ok = x.r.success && Gl.goalOk(ch, g, x.st); row.pacifist = x.st.kills; }
      if (!ok && g.k === 'shortcut2') { const x = play(ch, { shortcut: true }); ok = x.r.success && Gl.goalOk(ch, g, x.st); row.shortcut = true; }
      if (!ok && (g.k === 'eliteHunt' || g.k === 'combat')) { let x; for (const rc of [700, 701, 702]) { x = play(ch, { hunt: g.k === 'combat' ? 'all' : 'elite', huntN: g.n, garage: 10, rc }); ok = x.r.success && Gl.goalOk(ch, g, x.st); if (ok) break; } row.hunt = (row.hunt || '') + g.k + ':' + (g.k === 'combat' ? x.st.kills : x.st.eliteKills) + ' '; }
      if (!ok && g.k === 'bossSlay') { const x = play(ch, { garage: 10 }); ok = x.r.success && Gl.goalOk(ch, g, x.st); row.bossG10 = x.st.bossTime && +x.st.bossTime.toFixed(1); }
      if (!ok) row.miss.push(kind + ':' + g.k + ' ' + JSON.stringify(Object.fromEntries(['kills', 'eliteKills', 'impacts', 'steamHits', 'hazHits', 'time', 'pkgPct', 'temp', 'cold', 'bossTime', 'drops', 'dropsTotal'].map(k => [k, typeof st[k] === 'number' ? +st[k].toFixed(2) : st[k]]))));
    }
    out.rows.push(row);
  }
  return out;
});

// ---------- UI: RunPrep goals / tiers, real settlement -> RunSummary, star reward claim ----------
const checks = [];
const check = (name, ok, detail = '') => checks.push({ name, ok: !!ok, detail: typeof detail === 'string' ? detail : JSON.stringify(detail) });
const miss = res.rows.filter(x => !x.ok || x.miss.length);
check('all 120 chapters delivered by the clean-play bot', res.rows.length === 120 && res.rows.every(x => x.ok), res.rows.filter(x => !x.ok).map(x => x.id + ' ' + x.reason));
check('all 360 stars (success + 240 star goals) reachable in real runs', res.rows.every(x => x.ok && !x.miss.some(m => m.startsWith('star'))), miss.map(x => x.id + ' ' + x.miss.filter(m => m.startsWith('star')).join(' | ')).filter(x => x.includes('star')));
check('all 240 mastery goals reachable in real runs', res.rows.every(x => !x.miss.some(m => m.startsWith('mastery'))), miss.map(x => x.id + ' ' + x.miss.filter(m => m.startsWith('mastery')).join(' | ')).filter(x => x.includes('mastery')));

const go = async (id, p = {}) => { for (let i = 0; i < 8; i++) { await pg.waitForTimeout(350); await pg.evaluate(([id, p]) => window.__DR.UI.go(id, p), [id, p]); await pg.waitForTimeout(350); if (await pg.evaluate(id => window.__DR.UI.current === id && !window.__DR.Scenes.transitioning, id)) return; } throw new Error('nav ' + id); };
// Coffee C03 with a legacy 2-star save, then a real clean run -> 3 stars + mastery
await pg.evaluate(() => { const D = window.__DR; D.Save.reset(); Object.assign(D.Save.data, D.Save.validate({ completed: [true, true, true], stars: [3, 3, 2], unlocked: 4, coins: 1000 })); D.Save.write(); });
await go('RunPrep', { chapter: 3 });
const prep0 = await pg.evaluate(() => ({ txt: document.querySelector('.rp-details').textContent, goals: document.querySelectorAll('[data-goal]').length, ok: document.querySelectorAll('[data-goal].ok').length, mast: document.querySelectorAll('[data-mastery]').length }));
check('RunPrep lists success + 2 chapter star goals and 2 mastery goals; legacy 2 stars shown as kept', prep0.goals === 3 && prep0.mast === 2 && /Eski kayıttan 1 yıldız/.test(prep0.txt) && /Tamamlandı/.test(prep0.txt), prep0);
await pg.evaluate(q => { const d = document.querySelector('.rp-details'), e = document.querySelector(q); if (d && e) d.scrollTop = e.offsetTop - 40; }, '[data-mastery]'); await pg.waitForTimeout(150); await pg.screenshot({ path: shotDir + '/01_runprep_goals_legacy.png' });
const r1 = await pg.evaluate(() => { const D = window.__DR, G = D.G, ch = D.CHAPTERS[2]; const r = D.Game.start(3, {}); D.Game.beginPicks(); while (r.state === 'pick') D.Game.choose(r.offer[0]); r.state = 'play';
  let k = 0; while (!r.ended && k++ < 300 * 60) { if (r.state === 'pick') { while (r.state === 'pick') D.Game.choose(r.offer[0]); continue; } const p = G.player, f = D.Nav.flowDir(r.picked ? G.world.dropField : G.world.pickField, p.x, p.y) || { x: 0, y: -1 }; D.Input.enabled = true; D.Input.joy.dx = f.x; D.Input.joy.dy = f.y; D.Input.fire.key = true; p.inv = 1e9; p.pkgInv = 1e9; D.Game.update(1 / 60); }
  for (let i = 0; i < 260 && !r.settled; i++) D.Game.update(1 / 60); D.Input.fire.key = false;
  D.UI.go('RunSummary', { run: r }); const s = r.settled || {}; return { stars: D.Save.data.stars[2], mask: D.Save.data.starMask[2], mastery: s.mastery, state: s.state, prev: s.prevState }; });
await pg.waitForFunction(() => window.__DR.UI.current === 'RunSummary' && !window.__DR.Scenes.transitioning);
const sum = await pg.evaluate(() => document.querySelector('.rs').textContent);
check('real clean run: legacy 2 -> 3 stars (bitmask 7), mastery goals earned, state badge', r1.stars === 3 && r1.mask === 7 && r1.mastery.length >= 1 && /★ 3\/3/.test(sum) && /(Ustalaşıldı|Mükemmel)/.test(sum), { r1, sum: sum.slice(0, 260) });
await pg.screenshot({ path: shotDir + '/02_summary_mastery.png' });
// replay with a poor run: nothing lost
const r2 = await pg.evaluate(() => { const D = window.__DR, G = D.G; const r = D.Game.start(3, {}); D.Game.beginPicks(); while (r.state === 'pick') D.Game.choose(r.offer[0]); r.state = 'play';
  G.player.x = G.world.pickup.x; G.player.y = G.world.pickup.y + 4; D.Game.update(1 / 60); G.player.pkgHp = G.player.pkgMax * 0.3; const d = G.world.drops[G.world.drops.length - 1]; G.player.x = d.cx; G.player.y = d.cy;
  for (let i = 0; i < 300 && !r.settled; i++) D.Game.update(1 / 60); return { ok: r.success, stars: D.Save.data.stars[2], mask: D.Save.data.starMask[2], m2: Object.keys(D.Save.data.mastery2).length }; });
check('weak replay keeps 3 stars, mask and mastery', r2.ok && r2.stars === 3 && r2.mask === 7 && r2.m2 >= 1, r2);
// star reward claim through the real UI: Coffee 12 stars reached
await pg.evaluate(() => { const D = window.__DR, s = D.Save.data; for (let i = 0; i < 12; i++) { s.completed[i] = true; s.stars[i] = Math.max(s.stars[i], 1); s.starMask[i] |= 1; } s.unlocked = 12; D.Save.write(); });
await go('RunPrep', { chapter: 3 });
const coins0 = await pg.evaluate(() => window.__DR.Save.data.coins);
const tierReady = await pg.evaluate(() => [...document.querySelectorAll('.rp-tier')].map(b => b.className));
check('RunPrep star reward tiers 12 / 24 / 36 with 12 ready', tierReady.length === 3 && tierReady[0].includes('ready') && !tierReady[2].includes('ready'), tierReady);
await pg.evaluate(q => { const d = document.querySelector('.rp-details'), e = document.querySelector(q); if (d && e) d.scrollTop = e.offsetTop - 40; }, '.rp-tiers'); await pg.waitForTimeout(150); await pg.screenshot({ path: shotDir + '/03_runprep_star_reward_ready.png' });
await pg.evaluate(() => document.querySelector('.rp-tier.ready').click()); await pg.waitForTimeout(300);
await pg.evaluate(() => { const b = document.querySelector('.rp-tier[data-t="12"]'); if (b) { b.disabled = false; b.click(); } }); await pg.waitForTimeout(300); // forced second tap
const coins1 = await pg.evaluate(() => window.__DR.Save.data.coins), claimed = await pg.evaluate(() => document.querySelector('.rp-tier[data-t="12"]').className);
check('claim pays 500 once (second forced tap pays nothing), tier shows claimed', coins1 - coins0 === 500 && claimed.includes('got'), { paid: coins1 - coins0, claimed });
await pg.evaluate(q => { const d = document.querySelector('.rp-details'), e = document.querySelector(q); if (d && e) d.scrollTop = e.offsetTop - 40; }, '.rp-tiers'); await pg.waitForTimeout(150); await pg.screenshot({ path: shotDir + '/04_runprep_star_reward_claimed.png' });
await pg.evaluate(() => window.__DR.Save.load()); const after = await pg.evaluate(() => ({ c: window.__DR.Save.data.coins, k: window.__DR.Save.data.starClaims['COF:12'] }));
check('reload: claim and coins persist, no free re-claim', after.c === coins1 && after.k === true, after);

let fail = 0; for (const c of checks) { console.log((c.ok ? 'PASS ' : 'FAIL ') + c.name + (c.detail && (!c.ok || c.detail.length < 200) ? ' — ' + c.detail : '')); if (!c.ok) fail++; }
console.log('\nper chapter (bot time / timer, extra runs):');
for (const x of res.rows) console.log(`  ${x.id.padEnd(8)} ${x.ok ? 'OK ' : 'FAIL ' + x.reason} t=${x.time}/${x.timer}s${x.pacifist != null ? ' pacifist-kills=' + x.pacifist : ''}${x.shortcut ? ' shortcut-step' : ''}${x.hunt ? ' hunt ' + x.hunt : ''}${x.bossG10 != null ? ' boss(garage10)=' + x.bossG10 + 's' : ''}${x.miss.length ? ' MISS ' + x.miss.join(' ; ') : ''}`);
console.log(errs.length ? 'FAIL console errors: ' + errs.slice(0, 3).join(' | ') : 'PASS no console errors'); if (errs.length) fail++;
console.log(`\n${checks.length + 1 - fail}/${checks.length + 1} passed`);
await b.close(); srv.close(); process.exit(fail ? 1 : 0);
