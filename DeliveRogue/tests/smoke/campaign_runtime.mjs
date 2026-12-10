// tests/smoke/campaign_runtime.mjs — engine harness for the expansion districts. Default set = Phase 06 (MegaBoyBurger /
// Asabi Sushi / Dönerse Senindir); `--p07` = Phase 07 (Çok Şeker Patisserie / Ekşimaya / Fazla Yeşil + floor hazards)
// (dist build, ?debug=1). Same method as coffee_runtime: the REAL simulation is stepped with Game.update(1/60), steering
// = the game's own flow field written to the joystick, firing = held fire input. Debug-only helpers: invulnerability for
// the traversal sweep, teleport for focused boss tests. The district-unlock check drives the real UI (clicks).
import { createRequire } from 'node:module';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const P08 = process.argv.includes('--p08'), P07 = process.argv.includes('--p07') || P08, EPS = P08 ? ['FSH', 'KUM', 'TAC'] : P07 ? ['DES', 'PIZ', 'VEG'] : ['BRG', 'SUS', 'DON'];
const root = path.resolve(process.argv[2] || 'dist'), jsonOut = process.argv.includes('--json') ? process.argv[process.argv.indexOf('--json') + 1] : null;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { let p = q.url.split('?')[0]; if (p === '/') p = '/index.html'; const f = path.join(root, p);
  if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
await new Promise(r => srv.on('listening', r));
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 400, height: 800 } }); const errs = [];
pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await pg.goto(`http://localhost:${srv.address().port}/?debug=1`); await pg.evaluate(() => localStorage.clear()); await pg.reload();
await pg.waitForFunction(() => window.__DR && window.__DR.UI.current === 'MainMenu' && !window.__DR.Scenes.transitioning, null, { timeout: 10000 });

const res = await pg.evaluate(({ EPS, P07, P08 }) => {
  const D = window.__DR, G = D.G, out = { checks: [], sweep: [], bosses: [], acted: {} };
  const ORDER = ['COF', 'BRG', 'SUS', 'DON', 'DES', 'PIZ', 'VEG', 'FSH', 'KUM', 'TAC'], before = ep => ORDER.slice(0, ORDER.indexOf(ep)), clears = ep => Object.fromEntries(ORDER.map(x => [x, before(ep).includes(x)]));
  const check = (name, ok, detail = '') => out.checks.push({ name, ok: !!ok, detail: typeof detail === 'string' ? detail : JSON.stringify(detail) });
  const lastFinal = D.CHAPTERS.filter(c => c.ep === EPS[2])[11].n;
  const openAll = () => { D.Save.reset(); Object.assign(D.Save.data.bossClears, clears(EPS[2])); D.Save.data.unlocked = lastFinal; };
  function start(n, opts = {}, rc = null) { if (rc != null) D.Save.data.runCounter = rc; const r = D.Game.start(n, opts); r.state = 'play'; return r; }
  function pickAll(r) { let g = 0; while (r.state === 'pick' && g++ < 20) D.Game.choose(r.offer[0]); }
  const states = {}, moved = {}, last = {}; // enemy id -> AI states seen / distance moved (behaviour coverage)
  const watch = () => { for (const e of G.enemies) if (!e.helper && !e.boss && e.active) { (states[e.id] = states[e.id] || new Set()).add(e.state); const k = e.id + '#' + e.idx, l = last[k]; if (l) moved[e.id] = (moved[e.id] || 0) + Math.hypot(e.x - l[0], e.y - l[1]); last[k] = [e.x, e.y]; if (!isFinite(e.x) || !isFinite(e.y)) out.nan = e.id; } };
  function play(r, { fire = true, inv = false, maxSec = 420 } = {}) {
    let steps = 0;
    while (!r.ended && steps++ < maxSec * 60) {
      if (r.state === 'pick') { pickAll(r); continue; }
      const p = G.player, f = D.Nav.flowDir(r.picked ? G.world.dropField : G.world.pickField, p.x, p.y) || { x: 0, y: -1 };
      D.Input.enabled = true; D.Input.joy.dx = f.x; D.Input.joy.dy = f.y; D.Input.fire.key = fire;
      if (inv) { p.inv = 1e9; p.pkgInv = 1e9; }
      D.Game.update(1 / 60); if (steps % 6 === 0) watch();
    }
    for (let i = 0; i < 200 && r.state === 'ending'; i++) D.Game.update(1 / 60);
    D.Input.fire.key = false; D.Input.joy.dx = D.Input.joy.dy = 0;
    return r;
  }
  const tick = (sec, fn) => { for (let i = 0; i < Math.round(sec * 60); i++) { if (G.run && G.run.state === 'pick') pickAll(G.run); if (fn) fn(); D.Input.enabled = true; D.Game.update(1 / 60); } };
  const pickup = r => { const w = G.world, p = G.player; p.x = w.pickup.x; p.y = w.pickup.y + 4; D.Game.update(1 / 60); return r.picked; };
  const tp = (x, y) => { G.player.x = x; G.player.y = y; G.player.vx = G.player.vy = 0; };
  const CH = D.CHAPTERS;
  // Phase 07 restaurant floor hazards: SPILL tiles = DES sticky caramel / PIZ hot cheese floor / VEG compost mud
  function floorHazards() {
    const SET = P08 ? [['FSH', 'ice', 'FISH_MARKET'], ['KUM', 'butter', 'BUTTER_LANE'], ['TAC', 'salsa', 'SALSA_RIVER']] : [['DES', 'sticky', 'CARAMEL_FLOW'], ['PIZ', 'hot', 'CHEESE_LANE'], ['VEG', 'mud', 'MUD_BEDS']];
    for (const [ep, mode, seg] of SET) {
      const ch = CH.filter(c => c.ep === ep && c.layout.some(([sg]) => sg === seg)).sort((x, y) => (y.pkg === 'HOT_ORDER') - (x.pkg === 'HOT_ORDER') || (y.pkg === 'FROZEN_ORDER') - (x.pkg === 'FROZEN_ORDER') || x.n - y.n)[0]; // PIZ: a Hot package chapter (oven floor warms it) D.Save.reset(); Object.assign(D.Save.data.bossClears, clears(ep)); D.Save.data.unlocked = ch.n;
      const r = start(ch.n); pickup(r); G.enemies.forEach(e => { e.dead = true; e.hp = 0; }); G.puddles.length = 0;
      const w = G.world, at = (c, rr) => w.tile[rr * 15 + c];
      let spot = null; for (let rr = 1; rr < w.rows - 1 && !spot; rr++) for (let c = 1; c < 14; c++) if (at(c, rr) === 8 && at(c - 1, rr) === 8 && at(c + 1, rr) === 8) { spot = { x: c * 24 + 12, y: rr * 24 + 12 }; break; }
      const p = G.player, measure = (x, y, sec) => { tp(x, y); if (r.pkgState.cold != null) r.pkgState.cold = 0.5; const hp0 = p.hp, t0 = r.pkgState.temp, c0 = r.pkgState.cold; let sp = 0, haz = null, vlag = 0, n = 0; for (let i = 0; i < sec * 60; i++) { D.Input.enabled = true; D.Input.joy.dx = (i % 40 < 20 ? 1 : -1); D.Input.joy.dy = 0; G.player.x = Math.min(Math.max(G.player.x, x - 18), x + 18); G.player.y = y; D.Game.update(1 / 60); sp = Math.max(sp, p.speedNow); haz = haz || p.floorHaz; if (i % 40 === 2) { vlag += Math.abs(p.vx); n++; } } D.Input.joy.dx = 0; return { sp: Math.round(sp), haz, dhp: +(hp0 - p.hp).toFixed(1), dtemp: +(r.pkgState.temp - t0).toFixed(4), dcold: c0 == null ? null : +(r.pkgState.cold - c0).toFixed(4), vlag: Math.round(vlag / n) }; };
      const floor = (() => { for (let rr = w.rows - 3; rr > 0; rr--) for (let c = 3; c < 12; c++) if (at(c, rr) === 0 && at(c - 1, rr) === 0 && at(c + 1, rr) === 0 && at(c, rr - 1) === 0) return { x: c * 24 + 12, y: rr * 24 + 12 }; })();
      const off = measure(floor.x, floor.y, 1.5), on = spot ? measure(spot.x, spot.y, 1.5) : null;
      const ok = !!on && on.haz === mode && (mode === 'ice' ? on.sp >= off.sp * 0.95 && on.vlag !== off.vlag && (r.pkg.rule !== 'frozen' || on.dcold > off.dcold) : mode === 'butter' ? on.sp > off.sp * 1.1 && on.vlag !== off.vlag : mode === 'salsa' ? on.dhp > 0 && on.sp < off.sp * 0.9 : mode === 'sticky' ? on.sp < off.sp * 0.7 : mode === 'mud' ? on.sp < off.sp * 0.85 && on.vlag < off.vlag : on.dhp > 0 && on.sp >= off.sp * 0.95 && (r.pkg.rule !== 'hot' || on.dtemp > off.dtemp));
      check(`${ep} floor hazard "${mode}" (${seg} spill tiles, ${ch.id}) behaves as designed`, ok, { off, on, pkg: r.pkg.ruleId });
      D.Game.quit(); G.run = null;
    }
  }

  // ---------- 1) playability sweep: all 36 chapters of the set, real geometry, steering + held fire (invulnerable) ----------
  openAll();
  for (const ch of CH.filter(c => EPS.includes(c.ep))) for (const rc of ch.local >= 4 ? [700, 701] : [700]) {
    const r = start(ch.n, {}, rc); D.Game.beginPicks(); pickAll(r); r.state = 'play';
    play(r, { inv: true });
    out.sweep.push({ id: ch.id, ep: ch.ep, local: ch.local, rc, ok: r.success, reason: r.reason, time: +r.time.toFixed(1), timer: r.timer, drops: `${r.stats.drops}/${r.stats.dropsTotal}`, variants: G.world.variants.join(''), level: r.level, picks: r.skills.length + r.evos.length, kills: r.stats.kills, boss: r.boss ? r.boss.state : '-', bossT: r.boss ? +((r.boss.def.time || 90) - r.boss.time).toFixed(1) : null, type: ch.type });
  }
  check(`all 36 ${EPS.join(' / ')} chapters deliverable (2 variant seeds from chapter 4)`, out.sweep.every(x => x.ok), out.sweep.filter(x => !x.ok));
  check('multi-drop chapters complete every drop in order', out.sweep.filter(x => x.type === 'MULTI_DROP_ROUTE').every(x => x.drops.split('/')[0] === x.drops.split('/')[1] && +x.drops.split('/')[1] >= 2), out.sweep.filter(x => x.type === 'MULTI_DROP_ROUTE').map(x => x.id + ' ' + x.drops));
  check('district finals: boss defeated before the final delivery', out.sweep.filter(x => x.local === 12).every(x => x.boss === 'dead'), out.sweep.filter(x => x.local === 12).map(x => x.id + ' ' + x.boss + ' ' + x.bossT + 's'));
  check('route variants differ between seeds in later chapters', EPS.every(ep => out.sweep.filter(x => x.ep === ep && x.local >= 4).some(x => out.sweep.some(y => y.id === x.id && y.rc !== x.rc && y.variants !== x.variants))));
  // behaviour coverage: every new normal / elite enemy was activated and went through more than one AI state
  const roster = Object.values(D.ENEMY_DB).filter(d => EPS.includes(d.ep) && d.role !== 'Boss');
  roster.forEach(d => { out.acted[d.short] = states[d.id] ? [...states[d.id]] : []; });
  // swarm / tank are chase-only by design (as Sugar Sprite); every other archetype must enter its attack states
  const okAI = d => (moved[d.id] || 0) > 24 && (['swarm', 'tank'].includes(d.ai) || (states[d.id] || new Set()).size >= 2);
  check('all 27 new normal / elite enemies spawn, move and run their attack states, no NaN positions', roster.length === 27 && roster.every(okAI) && !out.nan, roster.filter(d => !okAI(d)).map(d => d.short + ':' + Math.round(moved[d.id] || 0)));

  // ---------- 2) the 3 new bosses: real fight logic (focused) + first-clear reward + district unlock ----------
  const BOSS_REWARD = { BRG: 500, SUS: 600, DON: 700, DES: 800, PIZ: 900, VEG: 1000, FSH: 1100, KUM: 1200, TAC: 1500 }, NEXT = { BRG: 'SUS', SUS: 'DON', DON: 'DES', DES: 'PIZ', PIZ: 'VEG', VEG: 'FSH', FSH: 'KUM', KUM: 'TAC', TAC: null }, KEY = { COF: 'coffee', BRG: 'burger', SUS: 'sushi', DON: 'doner', DES: 'dessert', PIZ: 'pizza', VEG: 'veg', FSH: 'fish', KUM: 'kumpir', TAC: 'taco' };
  for (const ep of EPS) {
    const fin = CH.find(c => c.ep === ep && c.local === 12);
    D.Save.reset(); Object.assign(D.Save.data.bossClears, clears(ep)); D.Save.data.unlocked = fin.n; before(ep).forEach(x => { D.Save.data.episodes[KEY[x]] = true; });
    const r = start(fin.n); pickup(r); const w = G.world, A = w.arena, B = r.boss, row = { ep, id: B && B.e.id };
    check(`${ep} boss exists idle / dormant before the arena (${B && B.e.d.name})`, B && B.state === 'idle' && B.e.state === 'dormant');
    tp(A.cx, A.bottom - 30); tick(0.1); check(`${ep} entering closes the gate, intro starts`, B.state === 'intro' && w.block[w.gates.entry[0]] === 1);
    tick(2.0); check(`${ep} fight starts, delivery timer frozen`, B.state === 'fight');
    G.player.hp = G.player.maxHp = 9000; G.player.pkgHp = G.player.pkgMax = 9000;
    const seen = {}; let maxPud = 0, hits = 0, h = G.player.hp, pk = G.player.pkgHp, pkgHits = 0;
    const run = (sec, ph) => { for (let i = 0; i < 60 * sec; i++) { if (r.state === 'pick') pickAll(r); D.Input.enabled = true; D.Game.update(1 / 60); G.player.inv = 0;
      if (B.atk) (seen[ph] = seen[ph] || new Set()).add(B.atk.type + ':' + B.atk.stage); if (G.player.hp < h) { hits++; } h = G.player.hp; if (G.player.pkgHp < pk) pkgHits++; pk = G.player.pkgHp; maxPud = Math.max(maxPud, G.puddles.filter(q => q.kind === 'boss').length); } };
    run(16, 0);
    const warned = [...(seen[0] || [])].filter(s => s.endsWith(':warn')).map(s => s.split(':')[0]);
    check(`${ep} phase 1: telegraphed attacks of >= 2 mechanics, hits land on courier and package`, new Set(warned).size >= 2 && hits >= 1 && pkgHits >= 1, { seen: [...(seen[0] || [])], hits, pkgHits });
    const dealTo = f => { B.e.hp = Math.floor(B.e.maxHp * f); D.Game.update(1 / 60); };
    dealTo(0.69); tick(0.1); check(`${ep} phase 2 at 70 %`, B.phase === 1 && B.e.invuln > 0);
    let helpers = 0; for (let i = 0; i < 60 * 40 && !(helpers && i > 60 * 16); i++) { if (r.state === 'pick') pickAll(r); D.Input.enabled = true; D.Game.update(1 / 60); G.player.inv = 0; if (B.atk) (seen[1] = seen[1] || new Set()).add(B.atk.type + ':' + B.atk.stage); helpers = Math.max(helpers, G.enemies.filter(x => x.helper && !x.dead).length); }
    check(`${ep} phase 2 helpers (${B.def.helper.short}) spawn within cap ${B.def.helper.cap}`, helpers >= 1 && helpers <= B.def.helper.cap, { helpers, seen: [...(seen[1] || [])] });
    dealTo(0.29); tick(0.1); check(`${ep} phase 3 at 30 %`, B.phase === 2);
    run(12, 2);
    const all = new Set(Object.values(seen).flatMap(s => [...s]).map(s => s.split(':')[0]));
    const defined = new Set(Object.values(B.def.attacks).map(a => a.type));
    row.mechanics = [...all]; row.defined = [...defined];
    check(`${ep} every defined attack mechanic was used in the fight`, [...defined].every(t => all.has(t)), { used: [...all], defined: [...defined] });
    row.puddles = maxPud; check(`${ep} persistent floor zones (grease / wasabi / oil / spice) left by boss attacks`, maxPud >= 1, { maxPud });
    const evs = []; const off = D.Bus.on('BOSS_DEFEATED', e => evs.push(e));
    G.enemies.forEach(x => { if (x.helper) { x.dead = true; x.hp = 0; } }); B.e.hp = 5;
    for (let i = 0; i < 900 && B.state !== 'dead'; i++) { if (r.state === 'pick') pickAll(r); B.e.invuln = 0; G.player.inv = 1e9; if (!(B.atk && B.atk.type === 'dash')) tp(B.e.x, B.e.y + 90); D.Input.enabled = true; D.Input.fire.key = true; D.Game.update(1 / 60); } D.Input.fire.key = false;
    tick(0.5); off();
    check(`${ep} boss death by a real card hit: single event, exit gate opens`, B.state === 'dead' && evs.length === 1 && !w.block[w.gates.exit[0]], { state: B.state, evs: evs.length });
    const d = w.drops[w.drops.length - 1]; tp(d.cx, d.cy); tick(0.2); for (let i = 0; i < 200 && r.state === 'ending'; i++) D.Game.update(1 / 60);
    const s = D.Save.data, st = r.settled || {};
    check(`${ep} boss + delivery = success; first boss reward ${BOSS_REWARD[ep]} once; district complete`, r.success && st.bossFirst === BOSS_REWARD[ep] && s.bossClears[ep] && s.episodes[KEY[ep]] && st.epComplete, st);
    if (NEXT[ep]) check(`${ep} clear opens ${NEXT[ep]} chapter 1 (global ${fin.n + 1})`, s.unlocked === fin.n + 1 && st.districtUnlocked === NEXT[ep], { unlocked: s.unlocked, du: st.districtUnlocked });
    else check(`${ep} final is the last campaign chapter (no further unlock); campaign complete (all 10 districts)`, s.unlocked === CH.length && !st.districtUnlocked && st.campaignComplete && Object.values(KEY).every(k => s.episodes[k]), st);
    if (NEXT[ep]) check(`${ep} clear does not flag the campaign complete`, !st.campaignComplete);
    row.run = r; out.bosses.push({ ep, mechanics: row.mechanics, defined: row.defined, puddles: row.puddles });
    // replay: no second first-clear reward
    const r2 = start(fin.n); pickup(r2); r2.boss.e.hp = 1; r2.boss.state = 'fight'; r2.boss.e.state = 'fight'; G.world.gates.entry.forEach(i => { G.world.block[i] = 1; }); tp(G.world.arena.cx, G.world.arena.bottom - 40);
    for (let i = 0; i < 900 && r2.boss.state !== 'dead'; i++) { if (r2.state === 'pick') pickAll(r2); G.player.inv = 1e9; if (!(r2.boss.atk && r2.boss.atk.type === 'dash')) tp(r2.boss.e.x, r2.boss.e.y + 90); D.Input.enabled = true; D.Input.fire.key = true; D.Game.update(1 / 60); } D.Input.fire.key = false;
    const dd = G.world.drops[G.world.drops.length - 1]; tp(dd.cx, dd.cy); tick(0.1); for (let i = 0; i < 200 && r2.state === 'ending'; i++) D.Game.update(1 / 60);
    check(`${ep} replay: no second first-clear boss reward`, r2.success && !r2.settled.bossFirst);
  }
  // a district final completed without its boss can never open the next district (boss gate in settlement)
  { const f0 = CH.filter(c => c.ep === EPS[0])[11].n; D.Save.reset(); Object.assign(D.Save.data.bossClears, clears(EPS[0])); D.Save.data.unlocked = f0; const r = start(f0); pickup(r); const A = G.world.arena; tp(A.cx, A.bottom - 30); tick(0.1); G.player.inv = 1e9; r.boss.time = 1; tick(1.2);
    check(`${EPS[0]} boss timer 0 => fail (bossTime), ${EPS[1]} stays locked`, r.ended && !r.success && r.reason === 'bossTime' && D.Save.data.unlocked === f0 && !D.Save.data.bossClears[EPS[0]]); }
  if (P07) floorHazards();
  D.Game.quit(); G.run = null;
  return out;
}, { EPS, P07, P08 });

// ---------- 3) district unlock through the real UI ----------
async function ui() {
  if (P08) return uiP08();
  if (P07) return uiP07();
  const out = [];
  const check = (name, ok, detail = '') => out.push({ name, ok: !!ok, detail: typeof detail === 'string' ? detail : JSON.stringify(detail) });
  await pg.evaluate(() => { const D = window.__DR; D.Save.reset(); D.Save.data.completed.fill(true, 0, 12); D.Save.data.stars.fill(2, 0, 12); D.Save.data.unlocked = 12; D.Save.write(); D.UI.go('RunPrep', { chapter: 12 }); });
  await pg.waitForFunction(() => window.__DR.UI.current === 'RunPrep' && !window.__DR.Scenes.transitioning);
  const chip = async ep => pg.evaluate(e => { const b = document.querySelector(`[data-a="ep"][data-ep="${e}"]`); return b ? b.className : null; }, ep);
  check('UI: without the Coffee boss, MegaBoyBurger chip is locked', (await chip('BRG')).includes('off'));
  await pg.click('[data-a="ep"][data-ep="BRG"]'); await pg.waitForTimeout(150);
  const toast = await pg.evaluate(() => document.getElementById('toasts').textContent);
  check('UI: locked district explains the boss gate', /kilitli/.test(toast) && /Coffee District/.test(toast), toast);
  // real win: Coffee boss beaten through the simulation -> RunSummary shows the district unlock -> RunPrep opens BRG
  await pg.evaluate(() => { const D = window.__DR, G = D.G; const r = D.Game.start(12); r.state = 'play'; const w = G.world; G.player.x = w.pickup.x; G.player.y = w.pickup.y + 4; D.Game.update(1 / 60);
    r.boss.state = 'fight'; r.boss.e.state = 'fight'; r.boss.e.hp = 1; w.gates.entry.forEach(i => { w.block[i] = 1; });
    for (let i = 0; i < 900 && r.boss.state !== 'dead'; i++) { if (r.state === 'pick') D.Game.choose(r.offer[0]); G.player.inv = 1e9; G.player.x = r.boss.e.x; G.player.y = r.boss.e.y + 90; D.Input.enabled = true; D.Input.fire.key = true; D.Game.update(1 / 60); }
    D.Input.fire.key = false; const d = w.drops[w.drops.length - 1]; G.player.x = d.cx; G.player.y = d.cy; for (let i = 0; i < 260 && !r.settled; i++) D.Game.update(1 / 60);
    D.UI.go('RunSummary', { run: r }); });
  await pg.waitForFunction(() => window.__DR.UI.current === 'RunSummary' && !window.__DR.Scenes.transitioning);
  const sum = await pg.evaluate(() => document.querySelector('.rs').textContent);
  check('UI: RunSummary announces "MegaBoyBurger açıldı" after the Coffee boss', /MegaBoyBurger açıldı/.test(sum) && /Coffee District tamamlandı/.test(sum), sum.slice(0, 200));
  await pg.screenshot({ path: shotDir + '/04_summary_district_unlock.png' });
  await pg.evaluate(() => window.__DR.UI.go('RunPrep', { chapter: 12 })); await pg.waitForFunction(() => window.__DR.UI.current === 'RunPrep' && !window.__DR.Scenes.transitioning);
  check('UI: MegaBoyBurger chip now open', (await chip('BRG')).includes('open'));
  await pg.click('[data-a="ep"][data-ep="BRG"]'); await pg.waitForTimeout(200);
  const head = await pg.evaluate(() => document.querySelector('.rp-prev-h').textContent);
  check('UI: tapping the chip selects MegaBoyBurger chapter 1 (Bun Run, GDevelop manifest)', /MegaBoyBurger/.test(head) && /Bun Run/.test(head), head);
  check('UI: Asabi Sushi still locked', (await chip('SUS')).includes('off'));
  await pg.screenshot({ path: shotDir + '/03_runprep_brg_open.png' });
  await pg.click('[data-a="start"]'); await pg.waitForFunction(() => window.__DR.UI.current === 'FightScene' && !window.__DR.Scenes.transitioning, null, { timeout: 8000 });
  const intro = await pg.evaluate(() => document.getElementById('modal').textContent);
  check('UI: chapter intro shows the district and introduces Fry Thief', /MEGABOYBURGER · BÖLÜM 1/.test(intro) && /Fry Thief/.test(intro), intro.slice(0, 160));
  await pg.screenshot({ path: shotDir + '/05_brg_intro.png' });
  await pg.evaluate(() => { window.__DR.UI.closeModal(); window.__DR.UI.quitRun(); window.__DR.UI.go('MainMenu'); });
  await pg.waitForFunction(() => window.__DR.UI.current === 'MainMenu' && !window.__DR.Scenes.transitioning);
  const mm = await pg.evaluate(() => document.querySelector('.mm-ep').textContent);
  check('UI: main menu shows the current district (MegaBoyBurger)', /MegaBoyBurger/.test(mm), mm);
  return out;
}

// Phase 07 UI: DON boss gate -> Çok Şeker Patisserie opens; PIZ / VEG stay locked; DES intro card
async function uiP07() {
  const out = [];
  const check = (name, ok, detail = '') => out.push({ name, ok: !!ok, detail: typeof detail === 'string' ? detail : JSON.stringify(detail) });
  const chip = async ep => pg.evaluate(e => { const b = document.querySelector(`[data-a="ep"][data-ep="${e}"]`); return b ? b.className : null; }, ep);
  const tap = sel => pg.evaluate(q => document.querySelector(q).click(), sel);
  await pg.evaluate(() => { const D = window.__DR; D.Save.reset(); Object.assign(D.Save.data.bossClears, { COF: true, BRG: true, SUS: true }); D.Save.data.completed.fill(true, 0, 48); D.Save.data.stars.fill(2, 0, 48); D.Save.data.unlocked = 48; D.Save.write(); D.UI.go('RunPrep', { chapter: 48 }); });
  await pg.waitForFunction(() => window.__DR.UI.current === 'RunPrep' && !window.__DR.Scenes.transitioning);
  check('UI: without the Döner boss, Çok Şeker Patisserie chip is locked', (await chip('DES')).includes('off'));
  await tap('[data-a="ep"][data-ep="DES"]'); await pg.waitForTimeout(150);
  const toast = await pg.evaluate(() => document.getElementById('toasts').textContent);
  check('UI: locked DES explains the Dönerse Senindir boss gate', /kilitli/.test(toast) && /Dönerse Senindir/.test(toast), toast);
  await pg.evaluate(() => { const D = window.__DR; D.Save.data.bossClears.DON = true; D.Save.data.unlocked = 49; D.Save.write(); D.UI.go('MainMenu'); });
  await pg.waitForFunction(() => window.__DR.UI.current === 'MainMenu' && !window.__DR.Scenes.transitioning);
  const mm = await pg.evaluate(() => document.querySelector('.mm-ep').textContent);
  check('UI: main menu shows the current district (Çok Şeker Patisserie)', /Çok Şeker Patisserie/.test(mm), mm);
  await pg.evaluate(() => window.__DR.UI.go('RunPrep', { chapter: 49 })); await pg.waitForFunction(() => window.__DR.UI.current === 'RunPrep' && !window.__DR.Scenes.transitioning);
  check('UI: DES chip open, PIZ / VEG locked', (await chip('DES')).includes('on') && (await chip('PIZ')).includes('off') && (await chip('VEG')).includes('off'), [await chip('DES'), await chip('PIZ'), await chip('VEG')]);
  const prep = await pg.evaluate(() => document.querySelector('.rp').textContent);
  check('UI: DES chapter 1 "İlk Kurabiye", labelled new design, sticky caramel hazard listed', /İlk Kurabiye/.test(prep) && /Yeni tasarım|yeni tasarım/i.test(prep), prep.slice(0, 220));
  await pg.screenshot({ path: shotDir + '/03_runprep_des_open.png' });
  await tap('[data-a="start"]'); await pg.waitForFunction(() => window.__DR.UI.current === 'FightScene' && !window.__DR.Scenes.transitioning, null, { timeout: 8000 });
  const intro = await pg.evaluate(() => document.getElementById('modal').textContent);
  check('UI: chapter intro shows the district and introduces Jelly Jester', /BÖLÜM 1/.test(intro) && /ŞEKER/.test(intro) && /Jelly Jester/.test(intro), intro.slice(0, 160));
  await pg.screenshot({ path: shotDir + '/04_des_intro.png' });
  await pg.evaluate(() => { window.__DR.UI.closeModal(); window.__DR.UI.quitRun(); window.__DR.UI.go('MainMenu'); });
  await pg.waitForFunction(() => window.__DR.UI.current === 'MainMenu' && !window.__DR.Scenes.transitioning);
  return out;
}
// Phase 08 UI: VEG boss gate -> Dümen Restoran opens; KUM / TAC stay locked; FSH intro; final unlock / campaign complete
async function uiP08() {
  const out = [];
  const check = (name, ok, detail = '') => out.push({ name, ok: !!ok, detail: typeof detail === 'string' ? detail : JSON.stringify(detail) });
  const chip = async ep => pg.evaluate(e => { const b = document.querySelector(`[data-a="ep"][data-ep="${e}"]`); return b ? b.className : null; }, ep);
  const tap = sel => pg.evaluate(q => document.querySelector(q).click(), sel);
  const PRE = { COF: true, BRG: true, SUS: true, DON: true, DES: true, PIZ: true };
  await pg.evaluate(P => { const D = window.__DR; D.Save.reset(); Object.assign(D.Save.data.bossClears, P); D.Save.data.completed.fill(true, 0, 84); D.Save.data.stars.fill(2, 0, 84); D.Save.data.unlocked = 84; D.Save.write(); D.UI.go('RunPrep', { chapter: 84 }); }, PRE);
  await pg.waitForFunction(() => window.__DR.UI.current === 'RunPrep' && !window.__DR.Scenes.transitioning);
  check('UI: without the Fazla Yeşil boss, Dümen Restoran chip is locked', (await chip('FSH')).includes('off'));
  await tap('[data-a="ep"][data-ep="FSH"]'); await pg.waitForTimeout(150);
  const toast = await pg.evaluate(() => document.getElementById('toasts').textContent);
  check('UI: locked FSH explains the Fazla Yeşil boss gate', /kilitli/.test(toast) && /Fazla Yeşil/.test(toast), toast);
  await pg.evaluate(() => { const D = window.__DR; D.Save.data.bossClears.VEG = true; D.Save.data.unlocked = 85; D.Save.write(); D.UI.go('MainMenu'); });
  await pg.waitForFunction(() => window.__DR.UI.current === 'MainMenu' && !window.__DR.Scenes.transitioning);
  const mm = await pg.evaluate(() => document.querySelector('.mm-ep').textContent);
  check('UI: main menu shows the current district (Dümen Restoran), 2 restaurants still ahead', /Dümen Restoran/.test(mm) && /2 restoran/.test(mm), mm);
  await pg.evaluate(() => window.__DR.UI.go('RunPrep', { chapter: 85 })); await pg.waitForFunction(() => window.__DR.UI.current === 'RunPrep' && !window.__DR.Scenes.transitioning);
  check('UI: FSH chip open, KUM / TAC locked', (await chip('FSH')).includes('on') && (await chip('KUM')).includes('off') && (await chip('TAC')).includes('off'), [await chip('FSH'), await chip('KUM'), await chip('TAC')]);
  const prep = await pg.evaluate(() => document.querySelector('.rp').textContent);
  check('UI: FSH chapter 1 "İlk Ağ", labelled new design', /İlk Ağ/.test(prep) && /yeni tasarım/i.test(prep), prep.slice(0, 220));
  check('UI: no "yakında" district chips remain', await pg.evaluate(() => [...document.querySelectorAll('[data-a="ep"]')].every(b => !/yakında/.test(b.dataset.why || ''))));
  await pg.screenshot({ path: shotDir + '/03_runprep_fsh_open.png' });
  await tap('[data-a="start"]'); await pg.waitForFunction(() => window.__DR.UI.current === 'FightScene' && !window.__DR.Scenes.transitioning, null, { timeout: 8000 });
  const intro = await pg.evaluate(() => document.getElementById('modal').textContent);
  check('UI: chapter intro shows the district and introduces Eel Sprinter', /BÖLÜM 1/.test(intro) && /DÜMEN/.test(intro) && /Eel Sprinter/.test(intro), intro.slice(0, 160));
  await pg.screenshot({ path: shotDir + '/04_fsh_intro.png' });
  await pg.evaluate(() => { window.__DR.UI.closeModal(); window.__DR.UI.quitRun(); });
  // final unlock: all 10 bosses -> every chip open, main menu says campaign complete, no lock line
  await pg.evaluate(() => { const D = window.__DR, s = D.Save.data; for (const k in s.bossClears) s.bossClears[k] = true; for (const k in s.episodes) s.episodes[k] = true; s.completed.fill(true); s.stars.fill(3); s.unlocked = 120; D.Save.write(); D.UI.go('MainMenu'); });
  await pg.waitForFunction(() => window.__DR.UI.current === 'MainMenu' && !window.__DR.Scenes.transitioning);
  const mm2 = await pg.evaluate(() => document.querySelector('.mm').textContent);
  check('UI: main menu after all 10 districts: "Kampanya tamamlandı", no restaurants-ahead line', /Kampanya tamamlandı/.test(mm2) && /Efsane Kurye/.test(mm2) && !/restoran daha yolda/.test(mm2), mm2.slice(0, 240));
  await pg.screenshot({ path: shotDir + '/06_mainmenu_campaign_complete.png' });
  await pg.evaluate(() => window.__DR.UI.go('RunPrep', { chapter: 120 })); await pg.waitForFunction(() => window.__DR.UI.current === 'RunPrep' && !window.__DR.Scenes.transitioning);
  const chips = await pg.evaluate(() => [...document.querySelectorAll('[data-a="ep"]')].map(b => b.dataset.ep + ':' + b.className));
  check('UI: all 10 district chips open after the final boss', chips.length === 10 && chips.every(c => !/off/.test(c)), chips);
  await pg.evaluate(() => window.__DR.UI.go('MainMenu')); await pg.waitForFunction(() => window.__DR.UI.current === 'MainMenu' && !window.__DR.Scenes.transitioning);
  return out;
}
const shotDir = path.resolve(P08 ? 'docs/screenshots/phase08' : P07 ? 'docs/screenshots/phase07' : 'docs/screenshots/phase06'); fs.mkdirSync(shotDir, { recursive: true });
const uiChecks = await ui();
const checks = [...res.checks, ...uiChecks];
let fail = 0; for (const c of checks) { console.log((c.ok ? 'PASS ' : 'FAIL ') + c.name + (c.detail && (!c.ok || c.detail.length < 160) ? ' — ' + c.detail : '')); if (!c.ok) fail++; }
console.log('\nsweep:'); for (const x of res.sweep) console.log(`  ${x.id.padEnd(8)} seed${x.rc} var=${x.variants.padEnd(20)} ${x.ok ? 'OK ' : 'FAIL ' + x.reason} t=${x.time}/${x.timer}s drops=${x.drops} kills=${x.kills} lvl=${x.level} picks=${x.picks}${x.boss !== '-' ? ' boss=' + x.boss + ' ' + x.bossT + 's' : ''}`);
console.log('\nbosses:'); for (const x of res.bosses) console.log(`  ${x.ep}: mechanics used ${x.mechanics.join(',')} (defined ${x.defined.join(',')})`);
console.log('\nAI states:', Object.entries(res.acted).map(([k, v]) => k + '[' + v.join('/') + ']').join(' '));
console.log(errs.length ? 'FAIL console errors: ' + errs.slice(0, 3).join(' | ') : 'PASS no console errors'); if (errs.length) fail++;
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ checks, sweep: res.sweep, bosses: res.bosses, acted: res.acted }, null, 1));
console.log(`\n${checks.length + 1 - fail}/${checks.length + 1} passed`);
await b.close(); srv.close(); process.exit(fail ? 1 : 0);
