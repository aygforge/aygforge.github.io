// npm run test:browser — Phase 06.1 real-Chromium runtime suite (S09 updated for the Phase 07 Assembly Floor offer) (Playwright, headless SwiftShader GL).
// 13 scenarios / 12 screenshots over the three target landscapes (640x360, 844x390, 880x360). Card play
// in the targeting scenarios uses REAL touch through CDP Input.dispatchTouchEvent (pointerType=touch);
// fights whose touch flow is not under test use the QA replay command (same UI paths, ?qa=1 only).
// The Phase 01–06 suite (73 part-targeting / inventory scenarios) was retired with the rules it tested
// (Phase 06.1 decisions 1–4); it stays in git history (release/phase06). Nothing here uses debug HP,
// free materials or extra Energy. Headless FPS is NOT a physical-device measurement.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch { playwright = require('/opt/node-tools/node_modules/playwright'); }
const { chromium } = playwright;

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = process.env.TFW_OUT ? path.resolve(process.env.TFW_OUT) : path.join(root, 'tests/browser/output');
const SHOTS = path.join(OUT, 'screens');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(SHOTS, { recursive: true });

// ------------------------------------------------------------------ tiny harness
const results = [];
const meta = { startedAt: new Date().toISOString(), browser: null, screenshots: [] };
let current = null;
function check(cond, msg, detail) {
  current.checks.push({ ok: !!cond, msg, ...(detail !== undefined ? { detail } : {}) });
  if (!cond) { current.status = 'failed'; console.log(`   ✗ ${msg}`, detail !== undefined ? JSON.stringify(detail).slice(0, 400) : ''); }
}
const ONLY = process.env.TFW_ONLY ? new RegExp(process.env.TFW_ONLY) : null;
async function run(name, fn) {
  if (ONLY && !ONLY.test(name)) return;
  current = { name, status: 'passed', checks: [], errors: [] };
  results.push(current);
  const t0 = Date.now();
  try { await fn(); } catch (e) { current.status = 'failed'; current.errors.push(String(e.stack || e)); console.log('   ! exception', e.message); }
  current.ms = Date.now() - t0;
  console.log(`${current.status === 'passed' ? '✓' : '✗'} ${name} (${current.ms} ms)`);
}

// ------------------------------------------------------------------ static server
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };
function serve(dir) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      const f = path.join(dir, u === '/' ? 'index.html' : u);
      if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
      res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
      fs.createReadStream(f).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

const BROWSER_ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'];
const VP = { small: { width: 640, height: 360 }, mid: { width: 844, height: 390 }, wide: { width: 880, height: 360 } };
const vpName = (v) => `${v.width}x${v.height}`;

async function newPage(browser, { viewport = VP.mid, offline = false, allowOrigins = [] } = {}) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: true, isMobile: true, acceptDownloads: true });
  if (offline) await context.setOffline(true);
  const page = await context.newPage();
  const log = { errors: [], external: [] };
  page.on('console', (m) => { if (m.type() === 'error') log.errors.push(m.text()); });
  page.on('pageerror', (e) => log.errors.push('pageerror: ' + e.message));
  page.on('request', (r) => {
    const u = r.url();
    if (!(u.startsWith('data:') || u.startsWith('blob:') || u.startsWith('file:') || allowOrigins.some((o) => u.startsWith(o)))) log.external.push(u);
  });
  return { context, page, log };
}
const probe = (page) => page.evaluate(() => window.__TFW__.probe());
const combatOf = async (page) => (await probe(page)).combat;
const runFull = (page) => page.evaluate(() => window.__TFW__.runFull());
const waitIdle = (page, timeout = 10000) => page.waitForFunction(() => { const p = window.__TFW__?.probe(); return p && p.render && !p.render.animating; }, null, { timeout, polling: 30 });
const combatReady = (page, timeout = 40000) => page.waitForFunction(() => { const p = window.__TFW__.probe(); return p.state === 'combat' && !p.combatIntro && !p.presenterBusy; }, null, { timeout, polling: 50 });
const presenterIdle = (page, timeout = 40000) => page.waitForFunction(() => !window.__TFW__.probe().presenterBusy, null, { timeout, polling: 50 });
async function boot(page, url) {
  await page.goto(url);
  await page.waitForFunction(() => window.__TFW__ && ['title', 'exploration', 'fatal'].includes(window.__TFW__.probe().state), null, { timeout: 45000 });
}
async function setSpeed(page, speed) {
  await page.tap('[data-testid=btn-settings]');
  await page.waitForSelector('[data-testid=settings]');
  await page.tap(`[data-testid=set-speed] button[data-v="${speed}"]`);
  await page.tap('[data-testid=btn-settings-apply]');
  await page.waitForTimeout(150);
}
async function startRun(page, seed, character = null) {
  await page.tap('[data-testid=btn-new]');
  const abandon = await page.$('[data-testid=confirm-abandon] [data-testid=confirm-yes]');
  if (abandon) await abandon.tap();
  await page.waitForSelector('[data-testid=char-detail]');
  if (character) { await page.$eval(`[data-testid=char-${character}]`, (e) => e.scrollIntoView({ block: 'nearest' })); await page.tap(`[data-testid=char-${character}]`); }
  if (seed) await page.fill('[data-testid=seed-input]', seed);
  await page.tap('[data-testid=btn-start]');
  await page.waitForFunction(() => window.__TFW__.probe().state === 'exploration', null, { timeout: 20000 });
  await page.waitForTimeout(300);
  await waitIdle(page);
}
const BTN = { move_forward: 'btn-forward', turn_left: 'btn-turn-left', turn_right: 'btn-turn-right' };
async function tapCmd(page, cmd) { await page.tap(`[data-testid=${BTN[cmd]}]`); await page.waitForTimeout(40); await waitIdle(page); }
async function shot(page, name) {
  const f = path.join(SHOTS, name + '.png');
  await page.screenshot({ path: f });
  meta.screenshots.push(path.relative(root, f));
  return path.relative(root, f);
}

// ---- pathing over the real topology (avoids unresolved fights except the target)
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
function findPath(topo, fromId, toId, blocked) {
  const byXY = new Map(topo.rooms.map((r) => [`${r.x},${r.y}`, r]));
  const byId = new Map(topo.rooms.map((r) => [r.id, r]));
  const prev = new Map([[fromId, null]]);
  const q = [byId.get(fromId)];
  while (q.length) {
    const c = q.shift();
    if (c.id === toId) break;
    for (let d = 0; d < 4; d++) {
      if (!c.edges[d]) continue;
      const n = byXY.get(`${c.x + DIRS[d][0]},${c.y + DIRS[d][1]}`);
      if (!n || prev.has(n.id)) continue;
      if (topo.gates.some((g) => g.state !== 'open' && ((g.from === c.id && g.to === n.id) || (g.to === c.id && g.from === n.id)))) continue;
      if (n.id !== toId && blocked.has(n.id)) continue;
      prev.set(n.id, { id: c.id, d }); q.push(n);
    }
  }
  if (!prev.has(toId)) return null;
  const dirs = []; let cur = toId;
  while (prev.get(cur)) { const p = prev.get(cur); dirs.unshift(p.d); cur = p.id; }
  return dirs;
}
const turnCmds = (f, d) => { const diff = (d - f + 4) % 4; return diff === 1 ? ['turn_right'] : diff === 3 ? ['turn_left'] : diff === 2 ? ['turn_right', 'turn_right'] : []; };
/** Walk by touch to the tile before `roomId`, facing it. */
async function walkToFront(page, roomId) {
  const topo = await page.evaluate(() => window.__TFW__.topologyFull());
  const p = await probe(page);
  const blocked = new Set(topo.rooms.filter((r) => ['combat', 'elite', 'boss'].includes(r.kind) && !p.resolvedRooms.includes(r.id)).map((r) => r.id));
  const here = topo.rooms.find((q) => q.x === p.run.pose.x && q.y === p.run.pose.y);
  const dirs = findPath(topo, here.id, roomId, blocked);
  let facing = p.run.pose.facing;
  for (let i = 0; i < dirs.length; i++) {
    for (const c of turnCmds(facing, dirs[i])) await tapCmd(page, c);
    facing = dirs[i];
    if (i < dirs.length - 1) await tapCmd(page, 'move_forward');
  }
  return dirs.length;
}
async function enterCombat(page) { await page.tap('[data-testid=btn-forward]'); await combatReady(page); await page.waitForTimeout(200); }

// ---- real touch through CDP
const cdps = new WeakMap();
async function cdpOf(page) { if (!cdps.has(page)) cdps.set(page, await page.context().newCDPSession(page)); return cdps.get(page); }
async function touch(page, type, points) { await (await cdpOf(page)).send('Input.dispatchTouchEvent', { type, touchPoints: points.map((p, i) => ({ x: p.x, y: p.y, id: i + 1, radiusX: 6, radiusY: 6, force: 1 })) }); }
async function cardGrip(page, uid) { const r = await page.evaluate((u) => window.__TFW__.cardRect(u), uid); return r ? { x: r.left + Math.min(18, r.w / 3), y: r.top + r.h * 0.55 } : null; }
async function enemyPoint(page, uid) { return (await page.evaluate((u) => window.__TFW__.bodyPoint(u), uid)) || page.evaluate((u) => window.__TFW__.targetCenter(u), uid); }
async function settleAt(page, pt) {
  await page.waitForFunction(([x, y]) => { const g = window.__TFW__.probe().gesture; const r = document.querySelector('[data-testid=combat-hud]')?.getBoundingClientRect() || { left: 0, top: 0 }; return g?.pos && Math.hypot(g.pos.x + r.left - x, g.pos.y + r.top - y) < 1.5; }, [pt.x, pt.y], { timeout: 3000 }).catch(() => {});
  await page.waitForTimeout(80);
}
const previewText = (page) => page.evaluate(() => { const el = document.querySelector('[data-testid=damage-preview]'); return el && !el.classList.contains('hidden') ? el.innerText : null; });
/** First "a → b" pair shown by the Smart Preview (HP before → after). */
const previewLoss = (txt) => { const m = (txt || '').match(/[−-]\s*(\d+)\s*HP/i) || (txt || '').match(/(\d+)\s*→\s*(\d+)/); return !m ? null : m[2] !== undefined ? +m[1] - +m[2] : +m[1]; };

// ---- QA replay fights (same UI paths as touch; used where the touch flow itself is not under test)
async function qa(page, name, ...args) { return page.evaluate(([n, a]) => window.__TFW__.qaCommand(n, ...a), [name, args]); }
/** Greedy policy: every playable card, attacks at the lowest-HP primary enemy; End Turn. */
async function qaFight(page, { maxTurns = 40 } = {}) {
  for (let turn = 0; turn < maxTurns; turn++) {
    let c = await combatOf(page);
    if (!c || c.status !== 'active') break;
    for (let k = 0; k < 10; k++) {
      c = await combatOf(page);
      if (!c || c.status !== 'active') break;
      const pick = c.hand.find((h) => h.playable);
      if (!pick) break;
      const foes = c.enemies.filter((e) => e.alive).sort((a, b) => (b.primary - a.primary) || a.hp - b.hp);
      const tgt = pick.target === 'enemy' ? foes[0]?.uid : null;
      const r = await qa(page, 'play', pick.uid, tgt);
      if (!r.ok) break;
    }
    c = await combatOf(page);
    if (!c || c.status !== 'active') break;
    await qa(page, 'end_turn');
  }
  await presenterIdle(page, 60000);
  const p = await probe(page);
  return p.combat ? p.combat.status : p.run?.status;
}
async function importSave(page, file) {
  await page.evaluate((t) => { window.__TFW__.importText(t); }, fs.readFileSync(path.join(root, file), 'utf8'));
  await page.waitForSelector('[data-testid=confirm-import]');
  await page.tap('[data-testid=confirm-import] [data-testid=confirm-yes]');
  await page.waitForFunction(() => { const p = window.__TFW__.probe(); return ['combat', 'exploration'].includes(p.state) && !p.presenterBusy && !p.combatIntro; }, null, { timeout: 45000 });
  await page.waitForTimeout(300);
}

// ---- layout
const rectsOf = (page, sel) => page.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.offsetParent !== null).map((e) => { const r = e.getBoundingClientRect(); return { id: e.getAttribute('data-testid') || e.className, x: r.left, y: r.top, w: r.width, h: r.height }; }), sel);
/** Phase 06.1 mobile rule: every always-visible control is a ≥48 px target (CSS px) and on screen. */
async function touchAudit(page, sels) {
  const vp = page.viewportSize();
  const all = (await Promise.all(sels.map((s) => rectsOf(page, s)))).flat();
  return {
    count: all.length,
    small: all.filter((r) => r.w < 47.5 || r.h < 47.5).map((r) => `${r.id} ${Math.round(r.w)}x${Math.round(r.h)}`),
    off: all.filter((r) => r.x < -1 || r.y < -1 || r.x + r.w > vp.width + 1 || r.y + r.h > vp.height + 1).map((r) => r.id),
    scroll: await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1 || document.documentElement.scrollHeight > innerHeight + 1),
  };
}
const rawText = (page, sel = 'body') => page.evaluate((s) => /⟦|\{\w+\}|undefined|NaN|\b(card|ws|mech|enemy|reward)\.[a-z_]+\.[a-z_]/.test(document.querySelector(s)?.innerText || ''), sel);

// ================================================================== main
const webDir = process.env.TFW_WEB_DIR ? path.resolve(process.env.TFW_WEB_DIR) : path.join(root, 'dist/web');
const standalone = path.join(root, 'dist/TheForgottenWorkshop_Standalone.html');
if (!fs.existsSync(path.join(webDir, 'index.html')) || !fs.existsSync(standalone)) { console.error('Build first: npm run build && npm run standalone'); process.exit(2); }
const server = await serve(webDir);
const ORIGIN = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ args: BROWSER_ARGS });
meta.browser = `chromium ${browser.version()} headless (SwiftShader software WebGL)`;
console.log('Browser:', meta.browser, '| HTTP', ORIGIN);
const { findTestSeeds } = await import('./find-test-seeds.mjs');
const SEEDS = await findTestSeeds(root);
meta.seeds = SEEDS;
const LEGACY_HUD = ['[data-testid=btn-satchel]', '[data-testid=satchel]', '[data-testid^=part-]', '[data-testid^=parts-]', '[data-testid=inventory]', '[data-testid=pending-loot]'];

// 1 ---------------------------------------------------------------------------------------------
await run('S01 boot + new expedition @640x360 (normal profile): 3 artisans, seed hidden everywhere, no console errors, no external requests', async () => {
  const { page, log, context } = await newPage(browser, { viewport: VP.small, allowOrigins: [ORIGIN] });
  await boot(page, `${ORIGIN}/`);
  check((await probe(page)).state === 'title', 'title screen reached');
  await page.tap('[data-testid=btn-new]');
  await page.waitForSelector('[data-testid=char-detail]');
  check(!(await page.$('[data-testid=seed-input]')), 'no seed field in the normal new-expedition screen');
  check((await page.$$('[data-testid^=char-]')).length >= 3 && !!(await page.$('[data-testid=char-carver]')), 'three artisans offered');
  await shot(page, 'p061_01_character_select_640x360');
  await page.tap('[data-testid=btn-start]');
  await page.waitForFunction(() => window.__TFW__.probe().state === 'exploration', null, { timeout: 20000 });
  await waitIdle(page);
  const seed = (await probe(page)).run.seed;
  check(typeof seed === 'string' && seed.length > 0, 'a unique seed is generated internally');
  await page.tap('[data-testid=btn-pause]');
  await page.waitForTimeout(250);
  check(!(await page.evaluate((s) => document.body.innerText.includes(s), seed)), 'the seed string appears nowhere in the visible UI (pause open)');
  check(!(await page.$('[data-testid=pause-seed]')), 'pause menu has no seed row');
  check(log.errors.length === 0, 'no console errors', log.errors);
  check(log.external.length === 0, 'no external requests', log.external);
  await context.close();
});

// 2 ---------------------------------------------------------------------------------------------
await run('S02 corridor progression + HUD audit on 640x360 / 844x390 / 880x360: essentials visible, ≥48 px targets, no legacy HUD', async () => {
  for (const v of [VP.small, VP.mid, VP.wide]) {
    const { page, log, context } = await newPage(browser, { viewport: v, allowOrigins: [ORIGIN] });
    await boot(page, `${ORIGIN}/?qa=1`);
    await setSpeed(page, 2);
    await startRun(page, SEEDS.MAIN.seed, 'tailor');
    const p0 = await probe(page);
    const steps = await walkToFront(page, SEEDS.MAIN.room);
    const p1 = await probe(page);
    check(p1.run.steps >= p0.run.steps + Math.max(0, steps - 1), `${vpName(v)}: walked ${steps} tiles by touch toward the first fight`, { from: p0.run.pose, to: p1.run.pose });
    const a = await touchAudit(page, ['[data-testid=btn-forward]', '[data-testid=btn-turn-left]', '[data-testid=btn-turn-right]', '[data-testid=btn-pause]', '[data-testid=btn-materials]', '[data-testid=minimap-btn]']);
    check(a.count >= 5 && a.small.length === 0 && a.off.length === 0 && !a.scroll, `${vpName(v)}: exploration controls ≥48 px, on screen, no page scroll`, a);
    const legacy = (await Promise.all(LEGACY_HUD.map((s) => page.$(s)))).filter(Boolean).length;
    check(legacy === 0, `${vpName(v)}: no legacy Satchel / part / pending-loot HUD`);
    check(!!(await page.$('[data-testid=objective]')) || !!(await page.$('[data-testid=progression]')), `${vpName(v)}: objective/progression visible`);
    if (v === VP.mid) await shot(page, 'p061_02_corridor_hud_844x390');
    // first fight: combat HUD essentials (HP, Energy, hand, End Turn, intent) and the 48 px rule
    await enterCombat(page);
    const c = await combatOf(page);
    check(c.enemies.length === 1 && c.encounterId === SEEDS.MAIN.encounter, `${vpName(v)}: corridor walk-in starts ${SEEDS.MAIN.encounter}`, c.encounterId);
    const ca = await touchAudit(page, ['[data-testid=btn-end-turn]', '[data-testid=btn-pause]', '[data-testid^=belt-]', '.enemy-hit']);
    check(ca.small.length === 0 && ca.off.length === 0 && !ca.scroll, `${vpName(v)}: combat controls ≥48 px and on screen`, ca);
    const ess = await page.evaluate(() => ['player-hp', 'energy', 'hand', 'btn-end-turn'].map((id) => !!document.querySelector(`[data-testid=${id}]`)?.offsetParent));
    check(ess.every(Boolean), `${vpName(v)}: HP, Energy, hand and End Turn always visible`, ess);
    check(!(await rawText(page, '[data-testid=combat-hud]')), `${vpName(v)}: no raw loc keys / NaN in the combat HUD`);
    check(log.errors.length === 0, `${vpName(v)}: no console errors`, log.errors);
    await context.close();
  }
});

// 3 ---------------------------------------------------------------------------------------------
let fightPage = null;
await run('S03 single-target touch drag @844x390: snap to the enemy, Smart Preview == committed HP loss, exactly one commit', async () => {
  const s = await newPage(browser, { viewport: VP.mid, allowOrigins: [ORIGIN] });
  fightPage = s;
  const { page } = s;
  await boot(page, `${ORIGIN}/?qa=1`);
  await setSpeed(page, 2);
  await startRun(page, SEEDS.MAIN.seed, 'tailor');
  await walkToFront(page, SEEDS.MAIN.room);
  await enterCombat(page);
  let c = await combatOf(page);
  check(!(await page.$('[data-testid=combat-tutorial]:not(.hidden)')), 'QA profile: combat tutorial not forced');
  const card = c.hand.find((h) => h.defId === 'tl_snip' && h.playable) || c.hand.find((h) => h.target === 'enemy' && h.playable);
  const foe = c.enemies[0];
  const from = await cardGrip(page, card.uid);
  const to = await enemyPoint(page, foe.uid);
  await touch(page, 'touchStart', [from]);
  for (let i = 1; i <= 10; i++) { await touch(page, 'touchMove', [{ x: from.x + ((to.x - from.x) * i) / 10, y: from.y + ((to.y - from.y) * i) / 10 }]); await page.waitForTimeout(16); }
  await settleAt(page, to);
  const g = (await probe(page)).gesture;
  const txt = await previewText(page);
  const shown = previewLoss(txt);
  check(!!txt && shown !== null && /\d+\/\d+/.test(txt), 'Smart Preview shows the resulting HP and the HP loss while aiming', txt);
  check(g && (g.hover?.enemy === foe.uid || g.target === foe.uid || JSON.stringify(g).includes(foe.uid)), 'the drag snapped to the single enemy', g);
  await shot(page, 'p061_03_drag_smart_preview_844x390');
  const hp0 = foe.hp + foe.block; const e0 = c.energy;
  await touch(page, 'touchEnd', []);
  await page.waitForTimeout(60);
  await presenterIdle(page);
  c = await combatOf(page);
  const f1 = c.enemies.find((e) => e.uid === foe.uid);
  check(foe.hp - f1.hp === shown, 'committed HP loss equals the preview', { shown, before: foe.hp, after: f1.hp, block: foe.block });
  check(c.energy === e0 - 1 && !c.hand.some((h) => h.uid === card.uid), 'exactly one commit (1 Energy, card left the hand)', { e0, e1: c.energy });
  check(hp0 > 0, 'enemy existed');
  // tap with no card selected = details on demand (enemy info), never an attack
  const hpBefore = f1.hp;
  await page.tap(`[data-testid=target-${foe.uid}]`, { force: true });
  await page.waitForSelector('[data-testid=enemy-info]', { timeout: 5000 });
  check((await combatOf(page)).enemies[0].hp === hpBefore, 'tapping an enemy without a selected card opens info and changes nothing');
  await page.tap('[data-testid=btn-enemy-info-close]');
});

// 4 (same fight) --------------------------------------------------------------------------------
await run('S04 reward sections after a normal victory: base materials (+ Smart Salvage line), card 1 of 3, materials granted exactly once', async () => {
  const { page } = fightPage;
  const m0 = (await probe(page)).materials;
  const st = await qaFight(page);
  check(st === 'victory', 'the first fight is won', st);
  await page.waitForSelector('[data-testid=reward-modal]', { timeout: 30000 });
  const p = await probe(page);
  check(!!(await page.$('[data-testid=reward-sections]')) && !!(await page.$('[data-testid=rw-base]')), 'reward shows the base-materials section');
  const salvage = p.combat.enemies.reduce((n, e) => n + e.salvage, 0);
  check(salvage === 0 || !!(await page.$('[data-testid=rw-salvage]')), 'a Smart Salvage line is shown when salvage was earned', { salvage });
  check((await page.$$('[data-testid^=reward-card-]')).length === 3, 'three card options');
  check(await page.$eval('[data-testid=btn-reward-take]', (b) => b.disabled), 'Take is disabled until a card is picked');
  const granted = Object.entries(p.materials).reduce((n, [k, v]) => n + v - (m0[k] || 0), 0);
  const bundle = (p.pending.materials?.bundle || []).reduce((n, b) => n + b.qty, 0);
  check(granted === bundle && bundle > 0, 'pool grew by exactly the shown bundle', { granted, bundle });
  check(!(await rawText(page, '[data-testid=reward-modal]')), 'no raw loc keys in the reward');
  await page.tap('[data-testid=reward-card-0]');
  await page.tap('[data-testid=btn-reward-take]');
  await page.waitForFunction(() => window.__TFW__.probe().state === 'exploration', null, { timeout: 30000 });
  const m2 = (await probe(page)).materials;
  check(JSON.stringify(m2) === JSON.stringify(p.materials), 'taking the card does not grant materials a second time');
  await fightPage.context.close();
});

// 5 ---------------------------------------------------------------------------------------------
await run('S05 multi-enemy tap-card → tap-enemy @880x360: only the tapped enemy is hit; mechanism disruption + info modal', async () => {
  const { page, context, log } = await newPage(browser, { viewport: VP.wide, allowOrigins: [ORIGIN] });
  await boot(page, `${ORIGIN}/?qa=1`);
  await setSpeed(page, 2);
  await startRun(page, SEEDS.DUAL.seed, 'tailor');
  await walkToFront(page, SEEDS.DUAL.room);
  await enterCombat(page);
  let c = await combatOf(page);
  check(c.enemies.filter((e) => e.primary).length >= 2, 'two primary enemies', c.enemies.map((e) => e.defId));
  const atk = c.hand.find((h) => h.target === 'enemy' && h.playable && /snip|stitch/.test(h.defId));
  const [a, b] = c.enemies;
  await page.tap(`[data-uid="${atk.uid}"]`);
  await page.waitForTimeout(120);
  check((await probe(page)).handSelected === atk.uid, 'tap selects the card (tap-to-target mode)');
  await shot(page, 'p061_05_tap_target_multi_880x360');
  await page.tap(`[data-testid=target-${b.uid}]`, { force: true });
  await page.waitForTimeout(60);
  await presenterIdle(page);
  c = await combatOf(page);
  const a1 = c.enemies.find((e) => e.uid === a.uid), b1 = c.enemies.find((e) => e.uid === b.uid);
  check(b1.hp + b1.block < b.hp + b.block && a1.hp === a.hp, 'damage landed only on the tapped enemy', { a: [a.hp, a1.hp], b: [b.hp, b1.hp] });
  // mechanism disruption: wait for Pick Seam (Salvage 1 + Disrupt)
  let ps = null;
  for (let t = 0; t < 4 && !ps; t++) {
    c = await combatOf(page);
    ps = c.hand.find((h) => h.defId === 'tl_pick_seam' && h.playable);
    if (!ps) { await qa(page, 'end_turn'); await presenterIdle(page); }
  }
  if (!ps) { check(false, 'Pick Seam drawn within 4 turns (deterministic seed)'); return; }
  c = await combatOf(page);
  const foe = c.enemies.find((e) => e.alive && e.mechs.some((m) => m.state === 'active'));
  const m0 = foe.mechs.map((m) => m.state).join();
  await page.tap(`[data-uid="${ps.uid}"]`);
  await page.tap(`[data-testid=target-${foe.uid}]`, { force: true });
  await page.waitForTimeout(60);
  await presenterIdle(page);
  c = await combatOf(page);
  const f1 = c.enemies.find((e) => e.uid === foe.uid);
  check(f1.mechs.some((m) => m.state === 'disrupted' || m.state === 'disabled') && f1.mechs.map((m) => m.state).join() !== m0, 'a mechanism of the target is disrupted', f1.mechs);
  check(f1.salvage === foe.salvage + 1, 'Smart Salvage +1 on the target', [foe.salvage, f1.salvage]);
  await page.tap(`[data-testid=target-${foe.uid}]`, { force: true });
  await page.waitForSelector('[data-testid=enemy-info]');
  check((await page.$$('[data-testid^=info-mech-]')).length === f1.mechs.length && f1.mechs.length > 0, 'info modal lists every mechanism of the enemy (details on demand)');
  check(!(await rawText(page, '[data-testid=enemy-info]')), 'info modal text is localized');
  await page.tap('[data-testid=btn-enemy-info-close]');
  check(log.errors.length === 0, 'no console errors', log.errors);
  await context.close();
});

// 6 ---------------------------------------------------------------------------------------------
await run('S06 Clockmaker Program Queue @844x390: Set Timer schedules on an EnemyInstance, HUD shows the entry, it resolves once', async () => {
  const { page, context, log } = await newPage(browser, { viewport: VP.mid, allowOrigins: [ORIGIN] });
  await boot(page, `${ORIGIN}/?qa=1`);
  await setSpeed(page, 2);
  await startRun(page, SEEDS.MAIN.seed, 'clockmaker');
  await walkToFront(page, SEEDS.MAIN.room);
  await enterCombat(page);
  let st = null;
  for (let t = 0; t < 4 && !st; t++) {
    const c = await combatOf(page);
    st = c.hand.find((h) => h.defId === 'ck_set_timer' && h.playable);
    if (!st) { await qa(page, 'end_turn'); await presenterIdle(page); }
  }
  if (!st) { check(false, 'Set Timer drawn within 4 turns'); return; }
  const foe = (await combatOf(page)).enemies[0];
  await page.tap(`[data-uid="${st.uid}"]`);
  await page.tap(`[data-testid=target-${foe.uid}]`, { force: true });
  await presenterIdle(page);
  const r1 = await runFull(page);
  const q = r1.combat.player.program;
  check(q.length === 1 && q[0].target?.enemy === foe.uid, 'one queued entry targeting the EnemyInstance uid', q);
  check(await page.$eval('[data-testid=program-queue]', (e) => e.dataset.count) === '1' && !!(await page.$(`[data-testid=program-${q[0].id}]`)), 'Program Queue HUD shows the entry');
  await shot(page, 'p061_06_clockmaker_program_queue_844x390');
  const hp0 = r1.combat.enemies.find((e) => e.uid === foe.uid).hp;
  await qa(page, 'end_turn');
  await presenterIdle(page);
  const r2 = await runFull(page);
  const e2 = r2.combat ? r2.combat.enemies.find((e) => e.uid === foe.uid) : null;
  check(r2.combat?.player.program.length === 0, 'entry executed and removed (exactly once)');
  check(!e2 || e2.hp < hp0 || !e2.alive, 'the programmed hit landed on its target', { hp0, hp: e2?.hp });
  check(log.errors.length === 0, 'no console errors', log.errors);
  await context.close();
});

// 7 ---------------------------------------------------------------------------------------------
await run('S07 Carver Sharpness + enemy-level Carve Mark @880x360: Hone raises Sharpness, Mark Grain marks the enemy, a Keen hit consumes the Marks', async () => {
  const { page, context, log } = await newPage(browser, { viewport: VP.wide, allowOrigins: [ORIGIN] });
  await boot(page, `${ORIGIN}/?qa=1`);
  await setSpeed(page, 2);
  await startRun(page, SEEDS.MAIN.seed, 'carver');
  await walkToFront(page, SEEDS.MAIN.room);
  await enterCombat(page);
  const marksOf = (r, uid) => r.combat.enemies.find((e) => e.uid === uid)?.statuses?.carve_mark || 0;
  let got = { hone: false, mark: false, keen: false };
  let foe = (await combatOf(page)).enemies[0];
  for (let t = 0; t < 5 && !(got.mark && got.keen); t++) {
    const c = await combatOf(page);
    if (!c || c.status !== 'active') break;
    const hone = c.hand.find((h) => h.defId === 'cv_hone' && h.playable);
    if (hone && !got.hone) {
      const s0 = (await runFull(page)).combat.player.sharpness || 0;
      await page.tap(`[data-uid="${hone.uid}"]`); await page.tap(`[data-uid="${hone.uid}"]`, { force: true }); await presenterIdle(page);
      const s1 = (await runFull(page)).combat.player.sharpness || 0;
      check(s1 > s0, 'Hone raises Sharpness', { s0, s1 });
      got.hone = true;
    }
    const mark = (await combatOf(page)).hand.find((h) => h.defId === 'cv_mark_grain' && h.playable);
    if (mark && !got.mark) {
      await page.tap(`[data-uid="${mark.uid}"]`); await page.tap(`[data-testid=target-${foe.uid}]`, { force: true }); await presenterIdle(page);
      const r = await runFull(page);
      check(marksOf(r, foe.uid) >= 2, 'Mark Grain puts 2 Carve Marks on the ENEMY (not a part)', r.combat.enemies[0].statuses);
      got.mark = true;
      await shot(page, 'p061_07_carver_marks_880x360');
    }
    const keen = (await combatOf(page)).hand.find((h) => h.defId === 'cv_precise_cut' && h.playable);
    if (keen && got.mark && !got.keen) {
      const r0 = await runFull(page);
      await page.tap(`[data-uid="${keen.uid}"]`); await page.tap(`[data-testid=target-${foe.uid}]`, { force: true }); await presenterIdle(page);
      const r1 = await runFull(page);
      check(!r1.combat || marksOf(r1, foe.uid) < marksOf(r0, foe.uid), 'the Keen hit consumes the Marks', { before: marksOf(r0, foe.uid), after: r1.combat && marksOf(r1, foe.uid) });
      got.keen = true;
    }
    if (!(got.mark && got.keen)) { await qa(page, 'end_turn'); await presenterIdle(page); }
  }
  check(got.mark, 'Mark Grain was drawn and played within 5 turns', got);
  const res = await page.$eval('[data-testid=player-thread]', (e) => e.innerText).catch(() => '');
  check(/\d/.test(res), 'Sharpness resource visible in the player HUD', res);
  check(log.errors.length === 0, 'no console errors', log.errors);
  await context.close();
});

// 8 ---------------------------------------------------------------------------------------------
let bossPage = null;
await run('S08 boss save import (real export, Phase 06.1 data) @844x390 + Mechanism Belt: item costs Energy, consumed for the run, never in the draw pile', async () => {
  const s = await newPage(browser, { viewport: VP.mid, allowOrigins: [ORIGIN] });
  bossPage = s;
  const { page } = s;
  await boot(page, `${ORIGIN}/?qa=1`);
  await setSpeed(page, 2);
  await importSave(page, 'tests/fixtures/save_p061_boss_tailor.json');
  const c = await combatOf(page);
  check(c.encounterId === 'sh_boss_keeper' && (await probe(page)).state === 'combat', 'import resumes the boss fight', c.encounterId);
  const r0 = await runFull(page);
  const beltIds = r0.workshop.belt.filter(Boolean);
  check(beltIds.length > 0, 'the imported run has Belt items', r0.workshop.belt);
  const btn = await page.$('[data-testid=belt-0]:not([disabled])') || await page.$('[data-testid^=belt-]:not([disabled])');
  const uid = await btn.getAttribute('data-uid');
  const def = r0.workshop.items[uid].defId;
  const inDraw = Object.values(r0.combat.cards).some((x) => x.defId === def);
  check(!inDraw, 'Belt items never enter the card piles');
  const e0 = c.energy;
  await btn.tap();
  await page.waitForTimeout(100);
  if ((await probe(page)).gesture?.beltPick || (await page.$('.belt-btn.picking'))) await page.tap(`[data-testid=target-${c.enemies[0].uid}]`, { force: true });
  await presenterIdle(page);
  const r1 = await runFull(page);
  const c1 = await combatOf(page);
  check(!r1.workshop.belt.includes(uid) && !r1.workshop.items[uid], 'the used item left the Belt and the run', r1.workshop.belt);
  check(c1.energy < e0, 'using it cost Energy', { e0, e1: c1.energy });
});

// 9 (same page) ---------------------------------------------------------------------------------
await run('S09 boss victory → reward (boss materials, unique Blueprint, 30% missing-HP heal, card 1 of 3) → transition: Assembly Floor offered (Phase 07), Workshop prep, saved', async () => {
  const { page } = bossPage;
  const st = await qaFight(page, { maxTurns: 45 });
  check(st === 'victory', 'the Grand Toy Keeper is defeated (no debug HP)', st);
  await page.waitForSelector('[data-testid=reward-modal]', { timeout: 40000 });
  const p = await probe(page);
  const r = await runFull(page);
  check(!!(await page.$('[data-testid=rw-context]')), 'boss material section shown');
  check(p.pending.blueprints.length >= 1 && !!(await page.$(`[data-testid=rw-blueprint-${p.pending.blueprints[0]}]`)), 'unique boss Blueprint shown', p.pending.blueprints);
  const heal = p.pending.heal;
  check(!!heal && !!(await page.$('[data-testid=rw-heal]')), 'boss heal line shown', heal);
  check(heal && heal.amount === Math.max(1, Math.floor((heal.missing ?? (r.player.maxHp - (r.player.hp - heal.amount))) * 0.3)), 'heal = 30% of missing HP (floor, min 1)', { heal, hp: r.player.hp, max: r.player.maxHp });
  check((await page.$$('[data-testid^=reward-card-]')).length === 3 && !!(await page.$('[data-testid=btn-reward-skip]')), 'three card options + Skip');
  await shot(page, 'p061_09_boss_reward_844x390');
  await page.tap('[data-testid=reward-card-1]');
  await page.tap('[data-testid=btn-reward-take]');
  await page.waitForSelector('[data-testid=complete-modal]', { timeout: 30000 });
  check(!!(await page.$('[data-testid=boss-transition-text]')), 'boss transition text (not a full-game victory)');
  const txt = await page.$eval('[data-testid=complete-modal]', (e) => e.innerText);
  // Phase 07 rule change: Storage Halls completion now OFFERS the Assembly Floor (06.1 asserted the opposite)
  check(/assembly/i.test(txt) && !!(await page.$('[data-testid=btn-complete-next]')), 'Assembly Floor entry offered (Phase 07); transition is a separate, explicit step', txt.slice(0, 300));
  check(!!(await page.$('[data-testid=btn-complete-workshop]')) && !(await page.$('[data-testid=btn-complete-restart]')), 'Workshop prep offered; legacy restart/victory buttons gone');
  const r2 = await runFull(page);
  check(r2.biome === 'storage_halls' && r2.ledgers?.flags?.storage_halls_complete !== undefined || JSON.stringify(r2.ledgers).includes('storage_halls_complete'), 'completion flag recorded once; biome stays storage_halls', { biome: r2.biome });
  const sv = (await probe(page)).save;
  check(sv.revision > 0, 'progress saved', sv);
  await shot(page, 'p061_09b_boss_transition_844x390');
});

// 10 (same page) --------------------------------------------------------------------------------
await run('S10 Workshop prep (real boss materials): branch upgrade, craft with replace confirm (cancel + confirm), recycle confirm', async () => {
  const { page, log } = bossPage;
  await page.tap('[data-testid=btn-complete-workshop]');
  await page.waitForSelector('[data-testid=workshop-modal]');
  check((await page.$$('[data-testid^=ws-tab-]')).length === 3, 'Workshop has exactly Craft / Upgrade / Recycle');
  check(!(await page.$('[data-testid=workshop-intro]')), 'QA profile: no intro overlay on this visit');
  // upgrade with a branch choice (0 -> 1) — done first, while the boss materials are untouched
  await page.tap('[data-testid=ws-tab-upgrade]');
  await page.waitForSelector('[data-testid=ws-panel-upgrade]');
  let upgraded = false;
  for (const id of await page.$$eval('[data-testid^=ws-up-]', (els) => els.map((e) => e.dataset.testid))) {
    await page.tap(`[data-testid="${id}"]`);
    await page.waitForTimeout(60);
    const br = await page.$$eval('[data-testid^=ws-branch-]', (els) => els.map((e) => e.dataset.testid));
    if (!br.length) continue;
    await page.tap(`[data-testid="${br[0]}"]`);
    await page.waitForTimeout(60);
    if (!(await page.$eval('[data-testid=ws-btn-upgrade]', (b) => !b.disabled))) continue;
    const before = await runFull(page);
    await page.tap('[data-testid=ws-btn-upgrade]');
    await page.waitForTimeout(200);
    const after = await runFull(page);
    const changed = Object.keys(after.workshop.items).find((u) => after.workshop.items[u].level > (before.workshop.items[u]?.level ?? 9));
    check(!!changed && after.workshop.items[changed].branch, 'upgrade 0→1 applied the chosen branch', changed && after.workshop.items[changed]);
    upgraded = true;
    break;
  }
  if (!upgraded) (current.notRun ||= []).push('branch upgrade: no affordable level-0 item with a branch choice (materials)');
  await page.tap('[data-testid=ws-tab-craft]');
  await page.waitForSelector('[data-testid=ws-panel-craft]');
  // craft: prefer an affordable recipe that REPLACES an equipped item (exercise the confirm)
  const recipes = await page.$$eval('[data-testid^=ws-recipe-]', (els) => els.map((e) => e.dataset.testid));
  let crafted = null;
  for (const rid of recipes) {
    await page.$eval(`[data-testid="${rid}"]`, (e) => e.scrollIntoView({ block: 'nearest' }));
    await page.tap(`[data-testid="${rid}"]`);
    await page.waitForTimeout(60);
    const ok = await page.$eval('[data-testid=ws-btn-craft]', (b) => !b.disabled).catch(() => false);
    const repl = !!(await page.$('[data-testid=ws-refund]'));
    if (ok && repl) { crafted = rid; break; }
    if (ok && !crafted) crafted = `plain:${rid}`;
  }
  check(!!crafted, 'at least one recipe is affordable with the boss materials', recipes.length);
  if (crafted && !crafted.startsWith('plain:')) {
    const before = await runFull(page);
    await page.tap('[data-testid=ws-btn-craft]');
    await page.waitForSelector('[data-testid=confirm-replace]');
    await shot(page, 'p061_10_workshop_replace_confirm_844x390');
    await page.tap('[data-testid=confirm-replace] [data-testid=confirm-no]');
    await page.waitForTimeout(150);
    const mid = await runFull(page);
    check(JSON.stringify(mid.workshop.equipment) === JSON.stringify(before.workshop.equipment) && JSON.stringify(mid.materials) === JSON.stringify(before.materials), 'Cancel: nothing changed');
    await page.tap('[data-testid=ws-btn-craft]');
    await page.waitForSelector('[data-testid=confirm-replace]');
    await page.tap('[data-testid=confirm-replace] [data-testid=confirm-yes]');
    await page.waitForTimeout(200);
    const after = await runFull(page);
    check(JSON.stringify(after.workshop.equipment) !== JSON.stringify(before.workshop.equipment) || JSON.stringify(after.workshop.belt) !== JSON.stringify(before.workshop.belt), 'Confirm: the new item replaced the old one');
  } else if (crafted) {
    (current.notRun ||= []).push('replace confirm: no affordable replacing recipe; plain craft exercised instead');
    await page.tap(`[data-testid="${crafted.slice(6)}"]`);
    await page.tap('[data-testid=ws-btn-craft]');
    await page.waitForTimeout(200);
  }
  // recycle with confirm
  await page.tap('[data-testid=ws-tab-recycle]');
  await page.waitForSelector('[data-testid=ws-panel-recycle]');
  const own = await page.$$eval('[data-testid^=ws-own-]', (els) => els.map((e) => e.dataset.testid));
  check(own.length > 0, 'owned items listed for recycling');
  await page.tap(`[data-testid="${own[own.length - 1]}"]`);
  const before = await runFull(page);
  await page.tap('[data-testid=ws-btn-recycle]');
  await page.waitForSelector('[data-testid=confirm-recycle]');
  await page.tap('[data-testid=confirm-recycle] [data-testid=confirm-yes]');
  await page.waitForTimeout(200);
  const after = await runFull(page);
  const sum = (m) => Object.values(m).reduce((a, b) => a + b, 0);
  check(Object.keys(after.workshop.items).length === Object.keys(before.workshop.items).length - 1, 'recycled item removed');
  check(sum(after.materials) >= sum(before.materials), 'refund added to the pool (floor 50%)', [sum(before.materials), sum(after.materials)]);
  check(!(await rawText(page, '[data-testid=workshop-modal]')), 'no raw loc keys in the Workshop');
  check(log.errors.length === 0, 'no console errors during boss → Workshop', log.errors);
  await bossPage.context.close();
});

// 11 --------------------------------------------------------------------------------------------
await run('S11 first Workshop visit (?tutorial=1) @640x360: intro shown once, versioned, not shown again; unaffordable craft disabled', async () => {
  const { page, context, log } = await newPage(browser, { viewport: VP.small, allowOrigins: [ORIGIN] });
  await boot(page, `${ORIGIN}/?qa=1&tutorial=1`);
  await setSpeed(page, 2);
  await startRun(page, SEEDS.WORKSHOP.seed, 'tailor');
  await walkToFront(page, SEEDS.WORKSHOP.room);
  await tapCmd(page, 'move_forward');
  await page.tap('[data-testid=btn-interact]');
  await page.waitForSelector('[data-testid=workshop-modal]');
  check(!!(await page.$('[data-testid=workshop-intro]')), 'intro shown on the first Workshop visit');
  await shot(page, 'p061_11_workshop_intro_640x360');
  const a = await touchAudit(page, ['[data-testid^=ws-tab-]', '[data-testid=btn-wsintro-ok]']);
  check(a.small.length === 0 && a.off.length === 0, 'tabs + intro button ≥48 px and on screen', a);
  await page.tap('[data-testid=btn-wsintro-ok]');
  const prof = await page.evaluate(() => window.__TFW__.profile());
  check(prof.tutorials.workshop?.version === 1 && prof.tutorials.workshop.state === 'completed', 'completion stored with its version', prof.tutorials.workshop);
  const first = await page.$('[data-testid^=ws-recipe-]');
  await first.tap();
  const pv = await page.$eval('[data-testid=ws-btn-craft]', (b) => b.disabled);
  const mats = (await probe(page)).materials;
  check(pv === true || Object.values(mats).some((v) => v > 0), 'with an empty pool the craft button is disabled (no free materials)', mats);
  await page.tap('[data-testid=modal-close]').catch(() => page.keyboard.press('Escape'));
  await page.waitForTimeout(200);
  await page.tap('[data-testid=btn-interact]');
  await page.waitForSelector('[data-testid=workshop-modal]');
  check(!(await page.$('[data-testid=workshop-intro]')), 'intro not shown on the second visit');
  check(log.errors.length === 0, 'no console errors', log.errors);
  await context.close();
});

// 12 --------------------------------------------------------------------------------------------
await run('S12 Phase 06 (v0.6.0) save import → schema 7: migration notice, combat continues with mechanisms, materials pooled', async () => {
  const { page, context, log } = await newPage(browser, { viewport: VP.mid, allowOrigins: [ORIGIN] });
  await boot(page, `${ORIGIN}/?qa=1`);
  await importSave(page, 'tests/fixtures/save_phase06_workshop_export.json');
  await page.waitForSelector('[data-testid=migration-notice]', { timeout: 10000 });
  check(!!(await page.$('[data-testid=migration-notice-combat]')), 'notice explains that the fight continues with mechanisms');
  await shot(page, 'p061_12_migration_notice_844x390');
  await page.tap('[data-testid=btn-migration-ok]');
  const p = await probe(page);
  check(p.state === 'combat' && p.combat.enemies.every((e) => e.mechs.length > 0 || !e.primary), 'the old combat is mapped (enemies carry mechanisms)', p.combat?.enemies.map((e) => [e.defId, e.mechs.length]));
  check(JSON.stringify(p.materials) === JSON.stringify({ cloth: 0, stuffing: 5, wood: 0, metal: 3, mechanism: 1, ornament: 0 }), 'materials merged at value + module refunds (same as the unit test)', p.materials);
  const r = await runFull(page);
  check(Object.values(r.workshop.equipment).filter(Boolean).length === 3, 'three equipped items mapped to categories', r.workshop.equipment);
  // seen once: reload + continue -> no second notice
  await page.evaluate(() => window.__TFW__.flush());
  await page.reload();
  await page.waitForFunction(() => window.__TFW__ && window.__TFW__.probe().state === 'title', null, { timeout: 45000 });
  await page.tap('[data-testid=btn-continue]');
  await combatReady(page);
  await page.waitForTimeout(300);
  check(!(await page.$('[data-testid=migration-notice]')), 'notice shown only once (persisted as seen)');
  check(log.errors.length === 0, 'no console errors', log.errors);
  await context.close();
});

// 13 --------------------------------------------------------------------------------------------
await run('S13 standalone file:// with the network OFF @640x360: boots, starts an expedition, enters a fight, zero requests', async () => {
  const { page, context, log } = await newPage(browser, { viewport: VP.small, offline: true });
  await boot(page, 'file://' + standalone + '?qa=1');
  check((await probe(page)).state === 'title', 'title screen offline');
  await startRun(page, SEEDS.MAIN.seed, 'tailor');
  await walkToFront(page, SEEDS.MAIN.room);
  await enterCombat(page);
  check((await probe(page)).state === 'combat', 'combat runs offline');
  await shot(page, 'p061_13_standalone_offline_combat_640x360');
  check(log.external.length === 0, 'no network requests at all', log.external);
  check(log.errors.length === 0, 'no console errors', log.errors);
  await context.close();
});

await browser.close();
server.close();
const passed = results.filter((r) => r.status === 'passed').length;
meta.finishedAt = new Date().toISOString();
fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify({ meta, summary: { scenarios: results.length, passed, failed: results.length - passed, screenshots: meta.screenshots.length, checks: results.reduce((n, r) => n + r.checks.length, 0), checksOk: results.reduce((n, r) => n + r.checks.filter((c) => c.ok).length, 0), notRun: results.flatMap((r) => (r.notRun || []).map((x) => `${r.name.slice(0, 3)}: ${x}`)) }, results }, null, 1));
for (const r of results) for (const x of r.notRun || []) console.log(`   NOT RUN (${r.name.slice(0, 3)}): ${x}`);
console.log(`\n${passed}/${results.length} scenarios passed · ${meta.screenshots.length} screenshots → ${path.relative(root, OUT)}`);
process.exit(passed === results.length ? 0 : 1);
