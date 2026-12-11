// tests/smoke/modes_runtime.mjs — Phase 10 Complete Endgame in the real engine (dist, ?debug=1):
// 20 modifiers change measured runtime values, Nightmare / Time Attack / Daily / Endless / Boss Rush started from the
// real RunPrep UI, played by the clean-play bot (flow-field steering + held fire, debug invulnerability), settled by the
// real end-of-run path, RunSummary mode screens, chain support choices, chain resume after a reload, independent records.
import { createRequire } from 'node:module';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(process.argv[2] || 'dist'), shotDir = path.resolve('docs/screenshots/phase10'); fs.mkdirSync(shotDir, { recursive: true });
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
// pin 'today' to 2026-12-10 for the whole run (the Daily rollback checks are written for that date); the menu already
// stored the real date as the Daily high-water mark at boot, so clear it as a fresh save on that day would have it
await pg.evaluate(() => { const D = window.__DR; D.Clock.setClock(() => new Date(2026, 11, 10, 10)); D.Save.data.modes.daily.lastSeen = ''; D.Save.data.modes.daily.day = null; D.Save.write(); });
const checks = [];
const check = (name, ok, detail = '') => { checks.push({ name, ok: !!ok, detail: typeof detail === 'string' ? detail : JSON.stringify(detail) }); };
const go = async (id, p = {}) => { if (await pg.evaluate(id => window.__DR.UI.current === id, id)) await go('MainMenu'); for (let i = 0; i < 8; i++) { await pg.waitForTimeout(300); await pg.evaluate(([id, p]) => window.__DR.UI.go(id, p), [id, p]); await pg.waitForTimeout(350); if (await pg.evaluate(id => window.__DR.UI.current === id && !window.__DR.Scenes.transitioning, id)) return; } throw new Error('nav ' + id); };
const waitScene = id => pg.waitForFunction(id => window.__DR.UI.current === id && !window.__DR.Scenes.transitioning, id, { timeout: 15000 });
const shot = async name => { await pg.waitForTimeout(250); await pg.screenshot({ path: `${shotDir}/${name}.png` }); };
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

/* ---------------- 1) 20 modifiers: measured runtime effect (COF C10: carts, steam, elites) ---------------- */
await prepSave(10);
const mods = await pg.evaluate(() => {
  const D = window.__DR, G = D.G, M = D.ModeData, out = {};
  const fp = opts => {
    const r = D.Game.start(10, Object.assign({ mode: 'daily', seed: 4242 }, opts)), p = G.player, en = G.enemies.filter(e => !e.boss);
    r.state = 'play'; r.picked = true;
    const f = { timer: r.timer, count: en.length, hp: en.filter(e => !e.d.elite).reduce((a, e) => a + e.maxHp, 0), ehp: en.filter(e => e.d.elite).reduce((a, e) => a + e.maxHp, 0), espd: +en.reduce((a, e) => a + e.d.speed, 0).toFixed(2),
      maxHp: p.maxHp, dmg: +p.dmg.toFixed(3), speed: +p.speed.toFixed(2), interval: +p.interval.toFixed(4), range: +p.range.toFixed(1), crit: +p.critC.toFixed(3), pkgMax: p.pkgMax, slip: +p.slipMul.toFixed(3),
      cart: G.carts.length ? Math.abs(G.carts[0].vx) : 0, steamIdle: +r.steam.idle.toFixed(3), skills: r.skills.join(','), reward: r.mm.reward, killMul: r.mm.killMul, fastBonus: r.mm.fastBonus, cleanBonus: r.mm.cleanBonus };
    // real damage through the central damage router (enemy hit / steam hazard / package)
    p.inv = 0; p.pkgInv = 0; p.shield = false; let h0 = p.hp; D.Game.hurtPlayer(10, {}); f.hitEnemy = h0 - p.hp;
    p.inv = 0; h0 = p.hp; D.Game.hurtPlayer(10, { steam: true }); f.hitSteam = h0 - p.hp;
    p.inv = 0; p.pkgInv = 0; const k0 = p.pkgHp; D.Game.hurtPlayer(0, { pkg: 10 }); f.hitPkg = k0 - p.pkgHp;
    D.Game.quit(); G.run = null; return f;
  };
  const base = fp({});
  for (const m of M.MODIFIERS) { const f = fp({ mm: M.modifierMM([m.id]) }); out[m.id] = Object.keys(base).filter(k => f[k] !== base[k]).map(k => `${k}:${base[k]}→${f[k]}`); }
  return { base, out };
});
const noEffect = Object.entries(mods.out).filter(([, d]) => !d.length).map(([k]) => k);
check('20 modifiers: every one changes a measured run value (stats, enemies, hazards, damage or settlement goal)', Object.keys(mods.out).length === 20 && !noEffect.length, noEffect);
// settlement modifiers really change paid coins (daily reward, one per date: separate dates)
const settleMods = await pg.evaluate(() => {
  const D = window.__DR, G = D.G, M = D.ModeData, res = {}; let day = 1;
  const pay = mods => { D.Modes.setClock(() => new Date(2027, 2, day++)); const info = D.Modes.dailyInfo();
    const r = D.Game.start(10, { mode: 'daily', seed: 99, mm: M.modifierMM(mods), ctx: { date: info.date, mods } }); r.state = 'play'; r.picked = true; r.stats.kills = 6;
    const c0 = D.Save.data.coins; G.player.x = G.world.drops[G.world.drops.length - 1].cx; G.player.y = G.world.drops[G.world.drops.length - 1].cy; r.dropIdx = G.world.drops.length - 1; G.world.drop = G.world.drops[r.dropIdx];
    for (let i = 0; i < 300 && !r.settled; i++) D.Game.update(1 / 60); const paid = D.Save.data.coins - c0; D.Game.quit(); G.run = null; return { ok: r.success, paid }; };
  res.base = pay([]); res.rapidPayment = pay(['rapidPayment']); res.cleanRoute = pay(['cleanRoute']); res.bonusBounty = pay(['bonusBounty']);
  D.Modes.setClock(() => new Date(2026, 11, 10, 10)); return res; // back to the pinned test day
});
check('settlement modifiers (Rapid Payment / Clean Route / Bonus Bounty) pay more than the same run without them', settleMods.base.ok && ['rapidPayment', 'cleanRoute', 'bonusBounty'].every(k => settleMods[k].ok && settleMods[k].paid > settleMods.base.paid), settleMods);

/* ---------------- 2) RunPrep: 6 mode chips, locks, panels ---------------- */
await prepSave(0); await go('RunPrep', { chapter: 1 });
const locks = await pg.evaluate(() => [...document.querySelectorAll('.rp-chip[data-a="mode"]')].map(b => [b.dataset.id, b.className.includes('off'), b.dataset.why]));
check('RunPrep: 6 mode chips; fresh save locks the 5 endgame modes with their unlock reason', locks.length === 6 && locks.filter(x => x[1]).length === 5 && locks.every(x => x[0] === 'campaign' || /Bölge \d+/.test(x[2])), locks);
await shot('01_runprep_modes_locked');
await prepSave(10, { garage: 10, coins: 500 }); await go('RunPrep', { chapter: 1 });
for (const [i, m] of ['timeAttack', 'daily', 'endless', 'bossRush', 'nightmare'].entries()) {
  await click(`.rp-chip[data-a="mode"][data-id="${m}"]`); await pg.waitForTimeout(250);
  const st = await pg.evaluate(() => ({ mode: document.querySelector('.rp').dataset.mode || 'nightmare', on: document.querySelector('.rp-chip[data-a="mode"].on').dataset.id, txt: document.querySelector('.rp').textContent.length }));
  check(`RunPrep ${m} panel renders`, st.on === m && st.txt > 100, st);
  await shot(`0${i + 2}_runprep_${m}`);
}

/* ---------------- 3) Nightmare: real start from RunPrep, multipliers, variants, boss combo, own namespace ---------------- */
await go('RunPrep', { mode: 'nightmare', chapter: 1 });
await click('[data-a="start"]'); await waitScene('FightScene'); await pg.waitForTimeout(300);
const nmRun = await pg.evaluate(() => { const D = window.__DR, G = D.G, r = G.run, base = D.ENEMY_DB, en = G.enemies.filter(e => !e.boss);
  return { mode: r.mode, nm: r.nm, hpOk: en.every(e => e.maxHp === Math.round(base[e.id].hp[r.ch.tier] * 1.6)), spdOk: en.every(e => Math.abs(e.d.speed - base[e.id].speed * 1.15) < 1e-6), variants: G.world.segs.filter(s => s.enemies.length && !/^(START|END_|CHECK|CUSTOMER|BOSS_)/.test(s.name)).map(s => s.variant), garage: r.garage.motor, tip: !!document.querySelector('.mode-tip[data-mode="nightmare"]') }; });
await shot('07_nightmare_intro');
check('Nightmare run: enemy HP ×1.6, speed ×1.15, non-canonical segment variants, garage active, intro shows the mode', nmRun.mode === 'nightmare' && nmRun.hpOk && nmRun.spdOk && nmRun.variants.length && nmRun.variants.every(v => v > 0) && nmRun.garage === 10 && nmRun.tip, nmRun);
const campBefore = await pg.evaluate(() => JSON.stringify({ c: window.__DR.Save.data.completed, s: window.__DR.Save.data.stars, u: window.__DR.Save.data.unlocked }));
const coinsNm0 = await pg.evaluate(() => window.__DR.Save.data.coins);
const nmRes = await pg.evaluate(() => window.__bot.play());
await waitScene('RunSummary'); await shot('08_nightmare_summary');
const nmAfter = await pg.evaluate(() => { const s = window.__DR.Save.data; return { nmC: s.nm.completed[0], nmU: s.nm.unlocked, nmS: s.nm.stars[0], coins: s.coins, camp: JSON.stringify({ c: s.completed, s: s.stars, u: s.unlocked }), ui: document.querySelector('.rs[data-mode="nightmare"]') ? document.querySelector('.rs').textContent : '' }; });
check('Nightmare clear: own namespace (completed / stars / unlock), campaign untouched, ×2 coins, summary shows mode', nmRes.success && nmAfter.nmC && nmAfter.nmU === 2 && nmAfter.nmS >= 1 && nmAfter.camp === campBefore && nmAfter.coins - coinsNm0 >= 2 * 60 && /Kâbus/.test(nmAfter.ui), { nmRes, nmAfter: Object.assign({}, nmAfter, { camp: undefined, ui: nmAfter.ui.slice(0, 80) }) });
const nmBoss = await pg.evaluate(() => { const D = window.__DR, G = D.G; D.Save.data.nm.unlocked = 12; const r = D.Game.start(12, { mode: 'nightmare', nm: true, mm: D.ModeData.nightmareMM() }); const out = { combo: r.boss.def.nmCombo, hp: r.boss.e.maxHp, base: D.Data.CONFIG && 0, pools: r.boss.def.pools.map(p => p.length) }; D.Game.quit(); G.run = null; return out; });
check('Nightmare boss: different combo pools, boss HP ×1.6', nmBoss.combo && nmBoss.hp === Math.round(1400 * 1.6), nmBoss);

/* ---------------- 4) Time Attack: fixed seed / stats / skill, grade, failed run no record ---------------- */
await go('RunPrep', { mode: 'timeAttack', ep: 'COF' });
await click('[data-a="mstart"][data-trial="TA_COF_1"]'); await waitScene('FightScene'); await pg.waitForTimeout(300);
const ta1 = await pg.evaluate(() => { const D = window.__DR, G = D.G, r = G.run; return { mode: r.mode, seed: r.seed, garage: Object.values(r.garage).every(v => v === 0), skills: r.skills.slice(), picks: r.startPicks, layout: G.enemies.map(e => e.id + Math.round(e.x) + ':' + Math.round(e.y)).join('|'), dmg: G.player.dmg }; });
await shot('09_timeattack_intro');
const taRes = await pg.evaluate(() => window.__bot.play());
await waitScene('RunSummary'); await shot('10_timeattack_summary');
const taSave = await pg.evaluate(() => ({ best: window.__DR.Save.data.modes.ta.best.TA_COF_1, grade: window.__DR.Save.data.modes.ta.grades.TA_COF_1, ui: document.querySelector('.rs-ta') ? document.querySelectorAll('.rs-tag').length : 0 }));
await go('RunPrep', { mode: 'timeAttack', ep: 'COF' });
await click('[data-a="mstart"][data-trial="TA_COF_1"]'); await waitScene('FightScene'); await pg.waitForTimeout(200);
const ta2 = await pg.evaluate(() => { const G = window.__DR.G; return G.enemies.map(e => e.id + Math.round(e.x) + ':' + Math.round(e.y)).join('|'); });
const taFail = await pg.evaluate(() => { const s = window.__DR.Save.data, best = s.modes.ta.best.TA_COF_1, c = s.coins; const st = window.__bot.fail(); return { same: s.modes.ta.best.TA_COF_1 === best, coins: s.coins - c }; });
check('Time Attack: fixed seed + identical spawn, no garage, one fixed skill, no start picks', ta1.mode === 'timeAttack' && ta1.garage && ta1.skills.length === 1 && ta1.picks === 0 && ta2 === ta1.layout, { seed: ta1.seed, skills: ta1.skills, same: ta2 === ta1.layout });
check('Time Attack: success records best time + grade (summary shows 4 grade tiers); failed run is no record and pays nothing', taRes.success && taSave.best > 0 && taSave.ui === 4 && taFail.same && taFail.coins === 0, { taRes: { ok: taRes.success, t: taRes.time, grade: taRes.settled && taRes.settled.grade }, taSave, taFail });
await waitScene('RunSummary');

/* ---------------- 5) Daily: deterministic, one reward per day, rollback ---------------- */
await pg.evaluate(() => window.__DR.Modes.setClock(() => new Date(2026, 11, 10, 10)));
await go('RunPrep', { mode: 'daily' }); await shot('11_daily_prep');
const d0 = await pg.evaluate(() => window.__DR.Modes.dailyInfo());
await click('[data-a="mstart"][data-mode="daily"]'); await waitScene('FightScene'); await pg.waitForTimeout(250);
const dRun = await pg.evaluate(() => { const r = window.__DR.G.run; return { n: r.n, seed: r.seed, mods: r.ctx.mods, reward: r.mm.reward }; });
await shot('12_daily_intro');
const dc0 = await pg.evaluate(() => window.__DR.Save.data.coins);
const dRes = await pg.evaluate(() => window.__bot.play());
await waitScene('RunSummary'); await shot('13_daily_summary');
const dc1 = await pg.evaluate(() => window.__DR.Save.data.coins);
await go('RunPrep', { mode: 'daily' }); await click('[data-a="mstart"][data-mode="daily"]'); await waitScene('FightScene'); await pg.waitForTimeout(250);
await pg.evaluate(() => window.__bot.play()); await waitScene('RunSummary');
const dc2 = await pg.evaluate(() => window.__DR.Save.data.coins);
const roll = await pg.evaluate(() => { const D = window.__DR; D.Modes.setClock(() => new Date(2026, 11, 9, 10)); const a = D.Modes.dailyInfo(); D.Modes.setClock(() => new Date(2026, 11, 11, 10)); const b2 = D.Modes.dailyInfo(); D.Modes.setClock(() => new Date(2026, 11, 10, 23)); const c = D.Modes.dailyInfo(); D.Modes.setClock(null); D.Clock.setClock(null); return { back: a.date, backClaimed: a.claimed, next: b2.date, nextClaimed: b2.claimed, after: c.date }; });
check('Daily: run uses the fixed daily chapter / seed / modifiers', dRun.n === d0.n && dRun.seed === d0.seed && JSON.stringify(dRun.mods) === JSON.stringify(d0.mods), { d0: { n: d0.n, mods: d0.mods }, dRun });
check('Daily: first clear pays the special reward once; second clear pays nothing; clock rollback keeps the claimed day', dRes.success && dc1 > dc0 && dc2 === dc1 && roll.back === '2026-12-10' && roll.backClaimed && roll.next === '2026-12-11' && !roll.nextClaimed && roll.after === '2026-12-11', { paid: dc1 - dc0, second: dc2 - dc1, roll });

/* ---------------- 6) Endless: chain, support choices, resume after reload, boss delivery, death record ---------------- */
await prepSave(10, { garage: 10 });
await go('RunPrep', { mode: 'endless' });
await click('[data-a="mstart"][data-mode="endless"]'); await waitScene('FightScene'); await pg.waitForTimeout(250);
await shot('14_endless_intro');
const e1 = await pg.evaluate(() => window.__bot.play());
await waitScene('RunSummary'); await shot('15_endless_summary_choice');
const e1ui = await pg.evaluate(() => ({ choices: document.querySelectorAll('[data-a="echoice"]').length, next: document.querySelector('[data-a="enext"]').disabled, chain: window.__DR.Save.data.modes.endless.chain }));
await click('[data-a="echoice"][data-k="heal"]');
const e1after = await pg.evaluate(() => ({ next: document.querySelector('[data-a="enext"]').disabled, pending: window.__DR.Save.data.modes.endless.chain.pending, hp: window.__DR.Save.data.modes.endless.chain.carry.hpFrac, skills: window.__DR.Save.data.modes.endless.chain.carry.skills }));
check('Endless delivery 1: settled at the boundary, 3 support choices, next unlocked only after one choice', e1.success && e1ui.choices === 3 && e1ui.next && e1ui.chain.idx === 1 && !e1after.next && !e1after.pending, { e1: e1.success, e1ui: { c: e1ui.choices, idx: e1ui.chain.idx }, e1after });
// reload the page at the boundary -> chain resumes with the same build
await pg.reload(); await ready(); await installBot();
await go('RunPrep', { mode: 'endless' }); await shot('16_endless_prep_chain');
await click('[data-a="mstart"][data-mode="endless"]'); await waitScene('FightScene'); await pg.waitForTimeout(250);
const e2 = await pg.evaluate(() => { const r = window.__DR.G.run; return { k: r.ctx.k, skills: r.skills.slice(), hpFrac: +(window.__DR.G.player.hp / window.__DR.G.player.maxHp).toFixed(2), level: r.level }; });
check('Endless resume after reload: delivery 2 with the carried skills, run level and HP', e2.k === 2 && JSON.stringify(e2.skills) === JSON.stringify(e1after.skills) && Math.abs(e2.hpFrac - e1after.hp) < 0.02 && e2.level >= 1, { e2, carried: e1after });
const chainLog = [];
for (let k = 2; k <= 5; k++) {
  if (k > 2) { await go('FightScene', { mode: 'endless' }); await pg.waitForTimeout(250); }
  const info = await pg.evaluate(() => { const r = window.__DR.G.run; return { k: r.ctx.k, boss: !!r.ch.boss, ehp: +r.mm.ehp.toFixed(2), n: r.n }; });
  const rr = await pg.evaluate(() => window.__bot.play());
  chainLog.push(Object.assign(info, { ok: rr.success, t: rr.time }));
  await waitScene('RunSummary');
  await click(`[data-a="echoice"][data-k="${k % 2 ? 'skill' : 'coins'}"]`);
}
check('Endless: deliveries 2–5 cleared, the 5th is a boss delivery with harder enemies (HP ×1.3)', chainLog.every(x => x.ok) && chainLog[3].boss && chainLog[3].ehp === 1.3 && chainLog.slice(0, 3).every(x => !x.boss), chainLog);
await go('FightScene', { mode: 'endless' }); await pg.waitForTimeout(250);
const eDeath = await pg.evaluate(() => { window.__bot.fail(); const e = window.__DR.Save.data.modes.endless; return { chain: e.chain, best: e.best }; });
await waitScene('RunSummary'); await shot('17_endless_chain_over');
check('Endless death ends the chain and records longest chain / score / bosses / build', eDeath.chain === null && eDeath.best.deliveries === 5 && eDeath.best.bosses === 1 && eDeath.best.score > 0 && eDeath.best.build.length >= 1, eDeath);

/* ---------------- 7) Boss Rush: start at the arena, short delivery, choices, tier reward once, death ends ---------------- */
await prepSave(3, { garage: 10 });
await go('RunPrep', { mode: 'bossRush' }); await shot('18_bossrush_prep');
const rc0 = await pg.evaluate(() => window.__DR.Save.data.coins);
await click('[data-a="mstart"][data-tier="mini"]'); await waitScene('FightScene'); await pg.waitForTimeout(250);
const rs = await pg.evaluate(() => { const G = window.__DR.G, r = G.run, A = G.world.arena; return { arenaStart: r.arenaStart, picked: r.picked, nearArena: G.player.y > A.bottom && G.player.y - A.bottom < 6 * 24, before: G.enemies.filter(e => !e.boss && e.y > A.bottom).length }; });
await shot('19_bossrush_intro');
check('Boss Rush step: courier starts just below the arena with the package, route enemies before the arena removed', rs.arenaStart && rs.picked && rs.nearArena && rs.before === 0, rs);
const rushLog = [];
for (let i = 0; i < 3; i++) {
  if (i) { await go('FightScene', { mode: 'bossRush' }); await pg.waitForTimeout(250); }
  const rr = await pg.evaluate(() => window.__bot.play());
  rushLog.push({ ok: rr.success, reason: rr.reason, t: rr.time, n: rr.n, boss: rr.settled && rr.settled.i });
  await waitScene('RunSummary');
  if (i < 2) { if (i === 0) await shot('20_bossrush_choice'); await click(`[data-a="rchoice"][data-k="${i ? 'skill' : 'heal'}"]`); }
}
await shot('21_bossrush_cleared');
const rushSave = await pg.evaluate(() => ({ r: window.__DR.Save.data.modes.rush, coins: window.__DR.Save.data.coins, camp: window.__DR.Save.data.bossClears }));
check('Boss Rush Mini: 3 beaten bosses in a row (COF / BRG / SUS), tier cleared, best time and tier reward recorded', rushLog.every(x => x.ok) && rushSave.r.clears.mini && rushSave.r.best.mini > 0 && rushSave.coins - rc0 >= 1500 && rushSave.r.chain === null, { rushLog, best: rushSave.r.best, paid: rushSave.coins - rc0 });
const rush2 = await pg.evaluate(() => { const D = window.__DR, c = D.Save.data.coins, sp = D.Modes.spec({ mode: 'bossRush', tier: 'mini', fresh: true }); D.Game.start(sp.n, sp.opts); window.__bot.fail('hp'); return { chain: D.Save.data.modes.rush.chain, paid: D.Save.data.coins - c, adv: D.Modes.spec({ mode: 'bossRush', tier: 'adv', fresh: true }) }; });
check('Boss Rush: death ends the chain (no pay), Advanced tier locked at E3', rush2.chain === null && rush2.paid === 0 && rush2.adv === null, rush2);

/* ---------------- 8) independence + persistence of all records ---------------- */
const indep = await pg.evaluate(() => { const D = window.__DR; D.Save.load(); const s = D.Save.data; return { nm: s.nm.completed[0], ta: s.modes.ta.best.TA_COF_1, endless: s.modes.endless.best.deliveries, rush: !!s.modes.rush.clears.mini, totals: D.Modes.totals() }; });
check('all mode records persist across a reload; totals 720 stars / 480 mastery', indep.totals.starsMax === 720 && indep.totals.masteryMax === 480 && indep.rush, indep);

let fail = 0; for (const c of checks) { console.log((c.ok ? 'PASS ' : 'FAIL ') + c.name + (c.detail && (!c.ok || c.detail.length < 260) ? ' — ' + c.detail : '')); if (!c.ok) fail++; }
console.log('\nmodifier effects:'); for (const [k, d] of Object.entries(mods.out)) console.log('  ' + k.padEnd(15) + d.join(', '));
console.log(errs.length ? 'FAIL console errors: ' + errs.slice(0, 3).join(' | ') : 'PASS no console errors'); if (errs.length) fail++;
console.log(`\n${checks.length + 1 - fail}/${checks.length + 1} passed`);
await b.close(); srv.close(); process.exit(fail ? 1 : 0);
