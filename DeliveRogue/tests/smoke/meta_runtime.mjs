// tests/smoke/meta_runtime.mjs — Phase 11 Complete MetaHub in the real engine (dist, ?debug=1): real runs played by the
// clean-play bot feed the canonical telemetry; daily / weekly / event / contracts / milestones / book / trophies are
// claimed through the real MetaHub UI; idempotent settle, period rollover + pending, clock rollback, reload persistence.
import { createRequire } from 'node:module';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(process.argv[2] || 'dist'), shotDir = path.resolve('docs/screenshots/phase11'); fs.mkdirSync(shotDir, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { let p = q.url.split('?')[0]; if (p === '/') p = '/index.html'; const f = path.join(root, p);
  if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
await new Promise(r => srv.on('listening', r));
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); const errs = [];
pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
const url = `http://localhost:${srv.address().port}/?debug=1`;
await pg.goto(url); await pg.evaluate(() => localStorage.clear()); await pg.reload();
const ready = () => pg.waitForFunction(() => window.__DR && window.__DR.UI.current === 'MainMenu' && !window.__DR.Scenes.transitioning, null, { timeout: 10000 });
await ready();
const checks = [];
const check = (name, ok, detail = '') => { checks.push({ name, ok: !!ok, detail: typeof detail === 'string' ? detail : JSON.stringify(detail) }); };
const go = async (id, p = {}) => { if (await pg.evaluate(id => window.__DR.UI.current === id, id)) await go('MainMenu'); for (let i = 0; i < 8; i++) { await pg.waitForTimeout(300); await pg.evaluate(([id, p]) => window.__DR.UI.go(id, p), [id, p]); await pg.waitForTimeout(350); if (await pg.evaluate(id => window.__DR.UI.current === id && !window.__DR.Scenes.transitioning, id)) return; } throw new Error('nav ' + id); };
const waitScene = id => pg.waitForFunction(id => window.__DR.UI.current === id && !window.__DR.Scenes.transitioning, id, { timeout: 15000 });
const shot = async name => { await pg.waitForTimeout(250); await pg.evaluate(() => { const t = document.getElementById('toasts'); if (t) t.innerHTML = ''; }); await pg.screenshot({ path: `${shotDir}/${name}.png` }); };
const click = async sel => { await pg.evaluate(sel => { const e = document.querySelector(sel); if (!e) throw new Error('no ' + sel); e.click(); }, sel); await pg.waitForTimeout(200); };

// install the bot helpers in the page once
const installBot = () => pg.evaluate(() => {
  const D = window.__DR, G = D.G;
  window.__bot = {
    pickAll(r) { let g = 0; while (r.state === 'pick' && g++ < 30) D.Game.choose(r.offer[0]); },
    /** play the current run to its end; returns the run report */
    play({ inv = true, garage = null, maxSec = 420 } = {}) {
      const r = G.run; if (!r) return null; let steps = 0;
      while (!r.ended && steps++ < maxSec * 60) {
        if (r.state === 'intro') { D.Game.beginPicks(); continue; }
        if (r.state === 'pick') { this.pickAll(r); continue; }
        if (r.paused) r.paused = false;
        const p = G.player, w = G.world, f = D.Nav.flowDir(r.picked ? w.dropField : w.pickField, p.x, p.y) || { x: 0, y: -1 };
        D.Input.enabled = true; D.Input.joy.dx = f.x; D.Input.joy.dy = f.y; D.Input.fire.key = true;
        if (inv) { p.inv = 1e9; p.pkgInv = 1e9; }
        D.Game.update(1 / 60);
      }
      for (let i = 0; i < 240 && r.state === 'ending'; i++) D.Game.update(1 / 60);
      D.Input.fire.key = false; D.Input.joy.dx = D.Input.joy.dy = 0;
      return { success: r.success, reason: r.reason, mode: r.mode, n: r.n, time: +r.stats.time.toFixed(1), settled: r.settled, kills: r.stats.kills };
    },
    fail(reason = 'hp') { const r = G.run; if (r.state === 'intro') D.Game.beginPicks(); this.pickAll(r); r.state = 'play'; r.picked = true; for (let i = 0; i < 30 && !r.ended; i++) { this.pickAll(r); r.state = 'play'; G.player.hp = 0; D.Game.update(1 / 60); } /* regen skills may tick inside the frame */ for (let i = 0; i < 240 && r.state === 'ending'; i++) D.Game.update(1 / 60); return r.settled; },
  };
});
await installBot();
const prepSave = (beaten, extra = {}) => pg.evaluate(([beaten, extra]) => { const D = window.__DR, s = D.Save.reset(); ['COF', 'BRG', 'SUS', 'DON', 'DES', 'PIZ', 'VEG', 'FSH', 'KUM', 'TAC'].slice(0, beaten).forEach(ep => { s.bossClears[ep] = true; s.episodes[{ COF: 'coffee', BRG: 'burger', SUS: 'sushi', DON: 'doner', DES: 'dessert', PIZ: 'pizza', VEG: 'veg', FSH: 'fish', KUM: 'kumpir', TAC: 'taco' }[ep]] = true; });
  s.unlocked = Math.min(120, beaten * 12 + (beaten < 10 ? 1 : 0)); for (let i = 0; i < s.unlocked - 1; i++) { s.completed[i] = true; s.stars[i] = 1; s.starMask[i] = 1; } Object.assign(s, extra); if (extra.garage != null) for (const k in s.garage) s.garage[k] = extra.garage; delete s.garage; D.Save.data.garage = Object.fromEntries(Object.keys(D.Save.defaults().garage).map(k => [k, extra.garage || 0])); D.Save.write(); }, [beaten, extra]);
const fixClock = d => pg.evaluate(d => { window.__DR.Clock.setClock(() => new Date(d)); }, d);
const S = f => pg.evaluate(f);

/* ---------------- 1) fresh hub: real (zero) numbers, all panels live ---------------- */
await pg.evaluate(() => { const D = window.__DR; D.Save.reset(); });
await fixClock('2026-12-10T12:00:00');
await go('MetaHub'); await shot('01_hub_fresh');
const hub0 = await S(() => ({ book: document.querySelector('.mh-book small').textContent, daily: document.querySelector('.mh-side.daily .mh-side-n').textContent, weekly: document.querySelector('.mh-side.weekly .mh-side-n').textContent,
  ev: document.querySelector('.mh-event b').textContent, locked: document.querySelectorAll('.mh .locked').length, ms: document.querySelector('.mh-pct').textContent, d: window.__DR.Save.data.meta.daily, w: window.__DR.Save.data.meta.weekly }));
check('fresh MetaHub: Daily 0/3, Weekly 0/5, live event, book 2/216, 0/60 milestones, nothing shown as "soon"', /0\/3/.test(hub0.daily) && /0\/5/.test(hub0.weekly) && hub0.locked === 0 && /2\/216/.test(hub0.book) && /0\/60/.test(hub0.ms) && hub0.d.key === '2026-12-10' && hub0.w.key === '2026-12-07' && hub0.ev.length > 2, hub0);

/* ---------------- 2) real campaign run → canonical telemetry, one RUN_SETTLED ---------------- */
await pg.evaluate(() => { window.__ev = 0; window.__DR.Bus.on('RUN_SETTLED', () => { window.__ev++; }); });
await go('FightScene', { chapter: 1 }); await pg.waitForTimeout(300);
const r1 = await S(() => window.__bot.play());
await waitScene('RunSummary'); await shot('02_run_summary');
const t1 = await S(() => { const s = window.__DR.Save.data; return { tele: Object.assign({}, s.tele), ev: window.__ev, codex: Object.keys(s.meta.codex.skill).length, pkg: Object.keys(s.meta.codex.pkg), daily: window.__DR.Meta.tasks('daily') }; });
check('real C1 delivery: telemetry del / kills / mode / district / package / picks written once, one RUN_SETTLED event', r1.success && t1.tele.del === 1 && t1.tele.kill === r1.kills && t1.tele['del:mode:campaign'] === 1 && t1.tele['del:ep:COF'] === 1 && t1.tele.skillPick >= 1 && t1.codex >= 1 && t1.pkg.length === 1 && t1.ev === 1, { r1: { s: r1.success, k: r1.kills }, tele: t1.tele, ev: t1.ev });
const dup = await S(() => { const D = window.__DR, r = D.G.run, before = JSON.stringify(D.Save.data.tele); D.Progression.settle(r); D.Meta.commitRun(r, { coins: 500 }); return { same: before === JSON.stringify(D.Save.data.tele), ev: window.__ev }; });
check('duplicate settle / commit (RunSummary re-entry, repeated callback) changes nothing', dup.same && dup.ev === 1, dup);
const dl = t1.daily.find(t => t.m === 'del' || t.m === 'kill' || t.m === 'skillPick');
check('daily task progress comes from the same telemetry', !dl || dl.v > 0, dl || 'no del/kill/skill task today');

/* ---------------- 3) weekly event: matching run pays its bonus once, RunSummary shows it ---------------- */
await pg.evaluate(() => { const s = window.__DR.Save.data; s.meta.event = { key: s.meta.weekly.key, id: 'goldenDelivery', base: s.tele.coinsRun || 0, claimed: 0 }; s.unlocked = Math.max(s.unlocked, 2); window.__DR.Save.write(); });
await go('FightScene', { chapter: 2 }); await pg.waitForTimeout(300);
const r2 = await S(() => window.__bot.play());
await waitScene('RunSummary'); await shot('03_event_bonus_summary');
const evb = await S(() => { const D = window.__DR, r = D.G.run, k = 'evb:' + r.seq; return { bonus: r.settled.eventBonus, led: D.Save.data.ledger.grants[k], ui: [...document.querySelectorAll('.rs-b')].map(e => e.textContent).join(' | ') }; });
check('Golden Delivery week: run bonus paid once (ledger evb:<seq>) and shown on RunSummary', r2.success && evb.bonus > 0 && evb.led === evb.bonus && /Altın Teslimat/.test(evb.ui), evb);

/* ---------------- 4) daily / weekly claims through the UI ---------------- */
await pg.evaluate(() => { const D = window.__DR, s = D.Save.data; for (const t of D.Meta.tasks('daily')) s.tele[t.m] = (s.tele[t.m] || 0) + t.n; const w = D.Meta.tasks('weekly')[0]; s.tele[w.m] = (s.tele[w.m] || 0) + w.n; D.Save.write(); });
await go('MetaHub'); await shot('04_hub_ready');
await click('[data-a="view"][data-v="daily"]'); await shot('05_daily_ready');
const c0 = await S(() => window.__DR.Save.data.coins);
for (let i = 0; i < 3; i++) await click('[data-a="claimt"]:not([disabled])');
await click('[data-a="claimset"]:not([disabled])'); await shot('06_daily_claimed');
const dc = await S(() => ({ coins: window.__DR.Save.data.coins, d: window.__DR.Save.data.meta.daily, again: window.__DR.Meta.claimTask('daily', window.__DR.Save.data.meta.daily.ids[0]), set: window.__DR.Meta.claimSet('daily'), btn: document.querySelectorAll('[data-a="claimt"]').length }));
check('Daily: 3 tasks + set bonus claimed in the UI (each once; set +250)', dc.d.ids.every(id => dc.d.claimed[id]) && dc.d.set && !dc.again && !dc.set && dc.btn === 0 && dc.coins - c0 >= 200 * 3 + 250, { paid: dc.coins - c0 });
await click('[data-a="close"]'); await click('[data-a="view"][data-v="weekly"]'); await shot('07_weekly');
const wk = await S(() => window.__DR.Meta.tasks('weekly').filter(t => t.done).length);
await click('[data-a="claimt"]:not([disabled])');
const wk2 = await S(() => window.__DR.Meta.tasks('weekly').filter(t => t.claimed).length);
check('Weekly: 5 tasks from 25 templates, finished task claimed from the UI', wk >= 1 && wk2 === 1, { wk, wk2 });

/* ---------------- 5) rollover → pending, clock rollback keeps the period ---------------- */
const pend0 = await S(() => { const D = window.__DR, s = D.Save.data; for (const t of D.Meta.tasks('weekly').filter(t => !t.claimed)) s.tele[t.m] = (s.tele[t.m] || 0) + t.n; D.Save.write(); return s.meta.weekly.key; });
await fixClock('2026-12-15T09:00:00'); await go('MainMenu'); await go('MetaHub');
const roll = await S(() => { const s = window.__DR.Save.data; return { d: s.meta.daily.key, w: s.meta.weekly.key, pend: s.meta.pending.map(p => p.k) }; });
check('day + week rollover: new periods, the 4 finished-unclaimed weekly tasks + the earned set bonus kept as pending rewards', roll.d === '2026-12-15' && roll.w === '2026-12-14' && roll.pend.filter(k => k.startsWith('wq:' + pend0)).length === 4 && roll.pend.includes('wqs:' + pend0), roll);
await click('[data-a="view"][data-v="board"]'); await shot('08_board_pending');
const pc = await S(() => window.__DR.Save.data.coins); await click('[data-a="claimp"]');
const pc2 = await S(() => ({ coins: window.__DR.Save.data.coins, n: window.__DR.Save.data.meta.pending.length }));
check('pending reward claimed once from the Board', pc2.coins > pc && pc2.n === roll.pend.length - 1, { paid: pc2.coins - pc, left: pc2.n });
await fixClock('2026-12-01T09:00:00'); await go('MainMenu'); await go('MetaHub');
const back = await S(() => ({ d: window.__DR.Save.data.meta.daily.key, w: window.__DR.Save.data.meta.weekly.key }));
check('clock set back: current periods stay (no reroll, no reopened rewards)', back.d === '2026-12-15' && back.w === '2026-12-14', back);
await fixClock('2026-12-15T10:00:00');

/* ---------------- 6) Delivery Board contracts in order ---------------- */
await pg.evaluate(() => { const s = window.__DR.Save.data; s.tele.del = 30; window.__DR.Save.write(); });
await click('[data-a="view"][data-v="board"]');
const cc0 = await S(() => window.__DR.Save.data.coins);
await click('[data-a="claimc"][data-id="pro"]:not([disabled])'); await click('[data-a="claimc"][data-id="pro"]:not([disabled])'); await shot('09_board_contracts');
const ct = await S(() => ({ tier: window.__DR.Save.data.meta.contracts.pro, coins: window.__DR.Save.data.coins, dis: document.querySelector('[data-a="claimc"][data-id="pro"]').disabled, n: window.__DR.Meta.contracts().length }));
check('Professional Courier: tiers 1→2 claimed in order (250 + 500), tier 3 (50) still locked; 12 contracts', ct.tier === 2 && ct.coins - cc0 === 750 && ct.dis && ct.n === 12, ct);

/* ---------------- 7) milestones by category, career, book tabs ---------------- */
await click('[data-a="close"]'); await click('[data-a="view"][data-v="milestones"]'); await shot('10_milestones_delivery');
await click('[data-a="mscat"][data-v="hidden"]'); await shot('11_milestones_hidden');
const ms = await S(() => ({ tabs: document.querySelectorAll('[data-a="mscat"]').length, hidden: [...document.querySelectorAll('.ms-tx b')].map(e => e.textContent) }));
check('milestones: 7 categories, hidden ones shown as ??? until earned', ms.tabs === 7 && ms.hidden.length === 6 && ms.hidden.every(t => t === '???'), ms);
await click('[data-a="close"]'); await click('[data-a="view"][data-v="career"]'); await shot('12_career');
const cr = await S(() => ({ ranks: document.querySelectorAll('.cr-rk').length, stats: document.querySelectorAll('.cr-st').length, lvl: document.querySelector('.cr-top span').textContent }));
check('career / profile: 7 ranks, real profile stats, level x/100', cr.ranks === 7 && cr.stats === 12 && /\/100/.test(cr.lvl), cr);
await click('[data-a="close"]'); await click('[data-a="view"][data-v="book"]');
const tabs = await S(() => [...document.querySelectorAll('[data-a="bktab"]')].map(e => e.textContent));
await click('[data-a="bktab"][data-v="monster"]'); await shot('13_book_monsters');
await click('[data-a="bktab"][data-v="evo"]'); await shot('14_book_evo_hidden');
const evoHint = await S(() => document.querySelector('.bk-e.hid small') && document.querySelector('.bk-e.hid small').textContent);
check('Courier Book: 7 tabs summing to 216, undiscovered = silhouette / ??? with an evolution hint', tabs.length === 7 && tabs.reduce((a, t) => a + +t.match(/\/(\d+)$/)[1], 0) === 216 && /İpucu/.test(evoHint || ''), { tabs, evoHint });

/* ---------------- 8) a mode run commits through the same path ---------------- */
await prepSave(10);
await pg.evaluate(() => { window.__DR.Save.data.meta.daily.key = ''; window.__DR.Save.write(); });
await go('RunPrep', { mode: 'timeAttack', ep: 'COF' });
await click('[data-a="mstart"][data-trial="TA_COF_1"]'); await waitScene('FightScene'); await pg.waitForTimeout(300);
const lv0 = await S(() => ({ l: window.__DR.Save.data.level, x: window.__DR.Save.data.xp }));
const ta = await S(() => window.__bot.play()); await waitScene('RunSummary');
const tat = await S(() => ({ ta: window.__DR.Save.data.tele['del:mode:timeAttack'], l: window.__DR.Save.data.level, x: window.__DR.Save.data.xp }));
check('Time Attack delivery: same canonical commit (del:mode:timeAttack) + endgame courier XP', ta.success && tat.ta === 1 && (tat.l > lv0.l || tat.x > lv0.x), { ta: ta.success, tat, lv0 });

/* ---------------- 9) everything earned: 216 / 36 / level 100 ---------------- */
await pg.evaluate(() => { const D = window.__DR, s = D.Save.data, M = D.MetaData;
  ['COF', 'BRG', 'SUS', 'DON', 'DES', 'PIZ', 'VEG', 'FSH', 'KUM', 'TAC'].forEach(ep => { s.grandmaster[ep] = true; s.starClaims[ep + ':36'] = true; s.nm.bossClears[ep] = true; });
  Object.keys(s.book).forEach(id => { s.book[id].seen = true; }); Object.keys(s.garage).forEach(k => { s.garage[k] = 20; });
  D.Data.SKILLS.forEach(k => { s.meta.codex.skill[k.id] = 1; }); D.Data.EVOLUTIONS.forEach(k => { s.meta.codex.evo[k.id] = 1; }); Object.keys(D.Data.PACKAGES).forEach(id => { s.meta.codex.pkg[id] = 1; });
  s.cosmetics.owned = ['SKIN_DEFAULT', 'SKIN_COFFEE', 'SKIN_FARMER', 'SKIN_HAZARDOUS', 'SKIN_MONSTERTR', 'SKIN_NEON']; s.nm.completed.fill(true);
  s.modes.endless.best.deliveries = 50; s.modes.rush.clears.grand = true; D.ModeData.TIME_TRIALS.forEach(t => { s.modes.ta.grades[t.id] = 0; }); s.tele.dailyClear = 7; D.Meta.addXp(s, 1e9); D.Save.write(); });
await go('MetaHub'); await shot('15_hub_complete');
await click('[data-a="view"][data-v="trophies"]'); await shot('16_trophy_room');
const full = await S(() => { const D = window.__DR, s = D.Save.data; return { book: D.Meta.book().have, skins: s.cosmetics.owned.length, tro: D.Meta.trophies().filter(t => t.ok).length, ui: document.querySelectorAll('.tro-cup.got').length, lvl: s.level, xp: s.xp, bookFull: s.meta.bookFull }; });
check('full save: Courier Book 216/216, Trophy Room 36/36 (UI), career capped at level 100', full.tro === 36 && full.ui === 36 && full.lvl === 100 && full.xp === 0 && full.book === 216 && full.bookFull, full);
await click('[data-a="close"]'); await click('[data-a="view"][data-v="career"]'); await shot('17_career_max');
await go('Garage', { view: 'trophy' }); await shot('18_garage_trophy_door');

/* ---------------- 10) persistence ---------------- */
const pre = await S(() => JSON.stringify({ t: window.__DR.Save.data.tele, m: window.__DR.Save.data.meta }));
await pg.reload(); await ready(); await installBot();
const post = await S(() => JSON.stringify({ t: window.__DR.Save.data.tele, m: window.__DR.Save.data.meta }));
check('telemetry + meta state survive a reload unchanged', pre === post, { len: pre.length });

let fail = 0; for (const c of checks) { console.log((c.ok ? 'PASS ' : 'FAIL ') + c.name + (c.detail && (!c.ok || c.detail.length < 260) ? ' — ' + c.detail : '')); if (!c.ok) fail++; }
console.log(errs.length ? 'FAIL console errors: ' + errs.slice(0, 3).join(' | ') : 'PASS no console errors'); if (errs.length) fail++;
console.log(`\n${checks.length + 1 - fail}/${checks.length + 1} passed`);
await b.close(); srv.close(); process.exit(fail ? 1 : 0);
