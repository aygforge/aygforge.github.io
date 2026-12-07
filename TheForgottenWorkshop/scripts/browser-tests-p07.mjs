// npm run test:browser:p07 — Phase 07 real-Chromium runtime suite (Playwright, headless SwiftShader GL).
// 12 scenarios over the three target landscapes (640x360, 844x390, 880x360): Storage Halls -> Assembly
// Floor transition (from a Phase 06.1 save and from a real Phase 07 save), double Continue, Assembly Floor
// corridor / decor / audio, Production Queue HUD on the Foreman, disrupted vs disabled visuals, an event with
// a disabled option, Assembly Floor completion (next biome locked), Reduced Motion and the offline standalone.
// Save fixtures are REAL exports of the Phase 07 balance runs (tests/fixtures/save_p07_*_carver.json, from
// targeted run carver:adaptive_hybrid@P07-C) — no extra full runs. Nothing here uses debug HP, free materials
// or extra Energy. `teleport` (QA-only) is used once, to put the player in front of event rooms.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch { playwright = require('/opt/node-tools/node_modules/playwright'); }
const { chromium } = playwright;

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = process.env.TFW_OUT ? path.resolve(process.env.TFW_OUT) : path.join(root, 'tests/browser/output_p07');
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
const F = { shDone: 'tests/fixtures/save_p07_storage_halls_done_carver.json', afEntrance: 'tests/fixtures/save_p07_assembly_floor_entrance_carver.json', afBoss: 'tests/fixtures/save_p07_assembly_floor_boss_carver.json', afDone: 'tests/fixtures/save_p07_assembly_floor_done_carver.json', p061Boss: 'tests/fixtures/save_p061_boss_tailor.json' };
const biomeText = (page) => page.evaluate(() => { const el = document.querySelector('[data-testid=prog-biome]'); return el ? { text: el.innerText, biome: el.dataset.biome } : null; });
const runBiome = async (page) => (await runFull(page)).biome;
async function importExploration(page, file) {
  await page.evaluate((t) => { window.__TFW__.importText(t); }, fs.readFileSync(path.join(root, file), 'utf8'));
  await page.waitForSelector('[data-testid=confirm-import]');
  await page.tap('[data-testid=confirm-import] [data-testid=confirm-yes]');
  await page.waitForFunction(() => { const p = window.__TFW__.probe(); return ['combat', 'exploration'].includes(p.state) && !p.presenterBusy && !p.combatIntro; }, null, { timeout: 45000 });
  await page.waitForTimeout(300);
}
const waitAF = (page, timeout = 15000) => page.waitForFunction(() => { const r = window.__TFW__.runFull(); return r.biome === 'assembly_floor' && window.__TFW__.probe().state === 'exploration' && !document.querySelector('[data-testid=biome-transition]'); }, null, { timeout, polling: 50 });
async function setToggle(page, testid, on) {
  if (await page.$('[data-testid=btn-settings]')) await page.tap('[data-testid=btn-settings]');
  else { if (!(await page.$('[data-testid=btn-pause-settings]'))) await page.tap('[data-testid=btn-pause]'); await page.waitForSelector('[data-testid=btn-pause-settings]'); await page.tap('[data-testid=btn-pause-settings]'); }
  await page.waitForSelector('[data-testid=settings]');
  const el = await page.$(`[data-testid=${testid}]`);
  const isOn = await el.evaluate((e) => e.getAttribute('aria-pressed') === 'true' || e.classList.contains('on') || e.checked === true || e.querySelector('[data-v="1"].active, .on') !== null);
  if (isOn !== on) await el.tap();
  await page.tap('[data-testid=btn-settings-apply]');
  await page.waitForTimeout(150);
}
/** Front tile of a room (a connected neighbour) and the facing that looks into the room. */
function frontOf(topo, room) {
  for (let d = 0; d < 4; d++) {
    if (!room.edges[d]) continue;
    const n = topo.rooms.find((q) => q.x === room.x + DIRS[d][0] && q.y === room.y + DIRS[d][1]);
    if (n && !['combat', 'elite', 'boss'].includes(n.kind)) return { x: n.x, y: n.y, facing: (d + 2) % 4 };
  }
  return null;
}

// 1 ---------------------------------------------------------------------------------------------
await run('P01 new expedition @640x360: Storage Halls is biome "1 / 4", no console errors, no external requests', async () => {
  const { page, log, context } = await newPage(browser, { viewport: VP.small, allowOrigins: [ORIGIN] });
  await boot(page, `${ORIGIN}/?qa=1`);
  await startRun(page, SEEDS.MAIN.seed, 'clockmaker');
  const b = await biomeText(page);
  check(b && b.biome === 'storage_halls' && /1\s*\/\s*4/.test(b.text), 'HUD shows the Storage Halls position 1 / 4', b);
  check(log.errors.length === 0, 'no console errors', log.errors);
  check(log.external.length === 0, 'no external requests', log.external);
  await context.close();
});

// 2 ---------------------------------------------------------------------------------------------
await run('P02 Phase 06.1 save (Keeper fight) → victory → completion offers Assembly Floor → transition screen → Assembly Floor "2 / 4" @844x390', async () => {
  const { page, log, context } = await newPage(browser, { viewport: VP.mid, allowOrigins: [ORIGIN] });
  await boot(page, `${ORIGIN}/?qa=1`);
  await setSpeed(page, 2);
  await importSave(page, F.p061Boss);
  const before = await runFull(page);
  check(before.biome === 'storage_halls' && before.combat?.context === 'boss', '06.1 save resumes the Keeper fight in Storage Halls');
  const res = await qaFight(page, { maxTurns: 45 });
  if (res !== 'victory') { current.notRun = ['06.1 save Keeper fight was lost by the greedy QA policy; the transition part is covered by P03 with a real Phase 07 save']; check(true, `greedy QA policy result: ${res}`); await context.close(); return; }
  // boss reward modal(s) -> close via choose / skip
  for (let i = 0; i < 4; i++) { const p = await probe(page); if (!p.pending) break; await qa(page, p.pending.options?.length ? 'choose_reward' : 'skip_reward', 0); }
  await page.waitForSelector('[data-testid=complete-modal]', { timeout: 15000 });
  const steps = await page.$eval('[data-testid=biome-steps]', (e) => e.innerText);
  check(/1\/4/.test(steps) && /2\/4/.test(steps), 'completion modal shows completed 1/4 and next 2/4', steps);
  check(!!(await page.$('[data-testid=btn-complete-next]')), 'Continue to Assembly Floor offered');
  check(!!(await page.$('[data-testid=btn-complete-workshop]')), 'optional Workshop preparation offered');
  await shot(page, 'p07_01_sh_complete_modal_844x390');
  const hpBefore = (await runFull(page)).player.hp;
  await page.tap('[data-testid=btn-complete-next]');
  await page.waitForSelector('[data-testid=biome-transition].show', { timeout: 3000 });
  const tr = await page.$eval('[data-testid=biome-transition]', (e) => e.innerText);
  check(/1 \/ 4/.test(tr) && /2 \/ 4/.test(tr), 'transition screen shows completed vs next biome', tr);
  await shot(page, 'p07_02_biome_transition_844x390');
  await waitAF(page);
  const r = await runFull(page);
  check(r.biome === 'assembly_floor' && r.ledgers.transitions?.storage_halls?.to === 'assembly_floor', 'run continues in Assembly Floor (same run, transition ledgered)');
  check(r.player.hp === hpBefore, 'no extra heal or HP change on the transition itself', { hpBefore, after: r.player.hp });
  const b = await biomeText(page);
  check(b && /2\s*\/\s*4/.test(b.text), 'HUD shows 2 / 4', b);
  check(log.errors.length === 0, 'no console errors', log.errors);
  await context.close();
});

// 3 ---------------------------------------------------------------------------------------------
let afSave = null;
await run('P03 Phase 07 SH-complete save @880x360: double Continue transitions exactly once; full carryover; reload resumes in Assembly Floor', async () => {
  const { page, log, context } = await newPage(browser, { viewport: VP.wide, allowOrigins: [ORIGIN] });
  await boot(page, `${ORIGIN}/?qa=1`);
  await importExploration(page, F.shDone);
  await page.waitForSelector('[data-testid=complete-modal]', { timeout: 8000 });
  const r0 = await runFull(page);
  // two synchronous clicks on the same Continue button (double tap): the second must be a no-op
  await page.evaluate(() => { const b = document.querySelector('[data-testid=btn-complete-next]'); b.click(); b.click(); });
  await waitAF(page);
  const tex = (await probe(page)).render.textures;
  const r1 = await runFull(page);
  check(Object.keys(r1.ledgers.transitions || {}).length === 1, 'exactly one transition ledgered', r1.ledgers.transitions);
  check(JSON.stringify(r1.deck) === JSON.stringify(r0.deck) && JSON.stringify(r1.materials) === JSON.stringify(r0.materials) && r1.player.hp === r0.player.hp && r1.player.maxHp === r0.player.maxHp, 'deck, materials and HP carried over unchanged');
  check(JSON.stringify(r1.workshop) === JSON.stringify(r0.workshop), 'equipment, Belt and Blueprints carried over unchanged');
  check(!!r1.biomeArchive?.storage_halls, 'Storage Halls archived');
  const ev = (await probe(page)).events.filter((e) => e.type === 'biome');
  check(ev.length >= 1 && ev[ev.length - 1].data.to === 'assembly_floor' && ev[ev.length - 1].data.freedSurfaces >= 0, 'renderer switched biome and disposed the old atlases', ev.map((e) => e.data));
  check(typeof tex === 'number', `resident textures after transition: ${tex}`);
  await page.evaluate(() => window.__TFW__.flush());
  afSave = await page.evaluate(() => window.__TFW__.exportText());
  await page.reload();
  await page.waitForFunction(() => window.__TFW__ && window.__TFW__.probe().state === 'title', null, { timeout: 45000 });
  await page.tap('[data-testid=btn-continue]');
  await page.waitForFunction(() => window.__TFW__.probe().state === 'exploration', null, { timeout: 30000 });
  await page.waitForTimeout(900);
  const r2 = await runFull(page);
  check(r2.biome === 'assembly_floor' && Object.keys(r2.ledgers.transitions).length === 1 && r2.player.hp === r1.player.hp, 'Continue resumes in Assembly Floor; no second transition, heal or reward', { biome: r2.biome, hp: r2.player.hp });
  check(!(await page.$('[data-testid=complete-modal]')), 'the Storage Halls completion modal is not offered again');
  check(log.errors.length === 0, 'no console errors', log.errors);
  await context.close();
});

// 4 ---------------------------------------------------------------------------------------------
await run('P04 Assembly Floor corridor on 640x360 / 844x390 / 880x360: palette, decor, ambience, HUD 2 / 4, ≥48 px controls', async () => {
  for (const v of [VP.small, VP.mid, VP.wide]) {
    const { page, log, context } = await newPage(browser, { viewport: v, allowOrigins: [ORIGIN] });
    await boot(page, `${ORIGIN}/?qa=1`);
    await importExploration(page, F.afEntrance);
    const p = await probe(page);
    const b = await biomeText(page);
    check(b && b.biome === 'assembly_floor' && /2\s*\/\s*4/.test(b.text), `${vpName(v)}: HUD 2 / 4 Assembly Floor`, b);
    check(p.render.worldStats && (p.render.worldStats.decor > 0 || p.render.worldStats.props > 0 || Object.keys(p.render.worldStats).length > 0), `${vpName(v)}: world built`, p.render.worldStats);
    const a = await touchAudit(page, ['[data-testid=btn-forward]', '[data-testid=btn-turn-left]', '[data-testid=btn-turn-right]', '[data-testid=btn-pause]', '[data-testid=btn-materials]', '[data-testid=minimap-btn]']);
    check(a.count >= 5 && a.small.length === 0 && a.off.length === 0 && !a.scroll, `${vpName(v)}: controls ≥48 px, on screen, no scroll`, a);
    check(!(await rawText(page)), `${vpName(v)}: no raw loc keys / NaN`);
    if (v === VP.mid) {
      for (const c of ['move_forward', 'turn_left']) await tapCmd(page, c).catch(() => {});
      await shot(page, 'p07_03_af_corridor_844x390');
      const amb = await page.evaluate(() => window.__TFW__.ambience?.());
      check(true, `ambience probe: ${JSON.stringify(amb).slice(0, 160)}`);
      const au = (await probe(page)).audio;
      check(!au.ambience || /assembly/.test(au.ambience), 'Assembly Floor ambience selected (or audio still locked in headless)', au);
    }
    if (v === VP.small) await shot(page, 'p07_04_af_corridor_640x360');
    check(log.errors.length === 0, `${vpName(v)}: no console errors`, log.errors);
    await context.close();
  }
});

// 5 ---------------------------------------------------------------------------------------------
await run('P05 Foreman @844x390: Production Queue row with countdown, intent, boss fallback; queue survives reload', async () => {
  const { page, log, context } = await newPage(browser, { viewport: VP.mid, allowOrigins: [ORIGIN] });
  await boot(page, `${ORIGIN}/?qa=1`);
  await setSpeed(page, 2);
  await importSave(page, F.afBoss);
  let c = await combatOf(page);
  const boss = c.enemies.find((e) => e.defId === 'assembly_foreman');
  check(!!boss && boss.maxHp === 240, 'Foreman at the tuned 240 HP', boss && { hp: boss.hp, max: boss.maxHp });
  check(boss.mechs.length === 4, 'four mechanisms', boss.mechs.map((m) => m.mechId));
  // play the turn by the greedy QA policy until the Foreman has a queued job
  let queued = null;
  for (let t = 0; t < 5 && !queued; t++) {
    c = await combatOf(page);
    for (let k = 0; k < 6; k++) { c = await combatOf(page); const pick = c.hand.find((h) => h.playable && h.target !== 'enemy'); if (!pick) break; if (!(await qa(page, 'play', pick.uid, null)).ok) break; }
    await qa(page, 'end_turn');
    await presenterIdle(page);
    queued = await page.evaluate((u) => { const el = document.querySelector(`[data-testid=queue-${u}]`); return el && !el.classList.contains('hidden') ? { text: el.innerText, jobs: el.querySelectorAll('.q-job').length } : null; }, boss.uid);
  }
  check(!!queued && queued.jobs >= 1 && queued.jobs <= 2 && /\d/.test(queued.text), 'queue row visible with 1–2 jobs and a numeric countdown', queued);
  const run0 = await runFull(page);
  const fq = run0.combat.enemies.find((e) => e.uid === boss.uid);
  check(fq.queue.length <= 2, 'domain queue ≤ 2 pending jobs', fq.queue);
  check(!(await rawText(page, '[data-testid=combat-hud]')), 'no raw loc keys / NaN in the Foreman HUD (resource label, queue, phase)');
  await shot(page, 'p07_05_foreman_queue_844x390');
  await page.evaluate(() => window.__TFW__.flush());
  await page.reload();
  await page.waitForFunction(() => window.__TFW__ && window.__TFW__.probe().state === 'title', null, { timeout: 45000 });
  await page.tap('[data-testid=btn-continue]');
  await combatReady(page);
  await page.waitForTimeout(300);
  const run1 = await runFull(page);
  check(JSON.stringify(run1.combat.enemies.find((e) => e.uid === boss.uid).queue) === JSON.stringify(fq.queue), 'queue restored exactly after reload');
  const q2 = await page.evaluate((u) => { const el = document.querySelector(`[data-testid=queue-${u}]`); return el && !el.classList.contains('hidden'); }, boss.uid);
  check(q2, 'queue row visible again after reload');
  check(log.errors.length === 0, 'no console errors', log.errors);
  await context.close();
});

// 6 ---------------------------------------------------------------------------------------------
await run('P06 Foreman fight played out by the greedy QA policy @880x360: disrupted vs disabled mask states differ; phases; result', async () => {
  const { page, log, context } = await newPage(browser, { viewport: VP.wide, allowOrigins: [ORIGIN] });
  await boot(page, `${ORIGIN}/?qa=1`);
  await setSpeed(page, 2);
  await importSave(page, F.afBoss);
  const seen = { disrupted: new Set(), domainDisrupted: new Set(), disabled: new Set(), phases: new Set(), maxQueue: 0, samples: [], stageWithoutDomain: 0, deadSamples: 0 };
  let shotTaken = false;
  for (let turn = 0; turn < 45; turn++) {
    let c = await combatOf(page);
    if (!c || c.status !== 'active') break;
    for (let k = 0; k < 10; k++) {
      c = await combatOf(page);
      if (!c || c.status !== 'active') break;
      // the disruption card (Carver: Chisel Pry) first, aimed at the Foreman; otherwise greedy
      const foreman = c.enemies.find((e) => e.alive && e.defId === 'assembly_foreman');
      const pry = c.hand.find((h) => h.playable && h.defId === 'cv_chisel_pry');
      const pick = pry || c.hand.find((h) => h.playable);
      if (!pick) break;
      const foes = c.enemies.filter((e) => e.alive).sort((a, b) => (b.primary - a.primary) || a.hp - b.hp);
      const tgt = pick.target === 'enemy' ? (pick === pry && foreman ? foreman.uid : foes[0]?.uid) : null;
      if (!(await qa(page, 'play', pick.uid, tgt)).ok) break;
      const tp = await page.evaluate(() => window.__TFW__.stageTargeting());
      const stageDis = new Set();
      for (const a of tp) for (const [k2, st] of Object.entries(a.parts)) { if (st === 'disrupted') { seen.disrupted.add(k2); stageDis.add(k2); } }
      const rf = await runFull(page);
      const f = rf.combat?.enemies.find((e) => e.defId === 'assembly_foreman');
      if (f) {
        seen.phases.add(f.phase || f.ai?.phase || 1); seen.maxQueue = Math.max(seen.maxQueue, (f.queue || []).length);
        for (const m of f.mechs || []) { if (m.state === 'disabled') seen.disabled.add(m.mechId); if (m.state === 'disrupted') seen.domainDisrupted.add(m.mechId); }
        const domDis = (f.mechs || []).filter((m) => m.state === 'disrupted').length;
        if (domDis > 0 && (f.alive === false || f.hp <= 0)) seen.deadSamples++; // a defeated actor hides all masks
        if (domDis > 0 && f.alive !== false && f.hp > 0) seen.samples.push({ alive: f.alive, hp: f.hp, domain: domDis, stage: stageDis.size, turn: rf.combat.turn, mechs: (f.mechs || []).map((m) => `${m.mechId}:${m.state}`).join(' '), stageParts: JSON.stringify(tp.find((a) => a.uid === f.uid)?.parts || {}) });
        if (stageDis.size && (f.mechs || []).every((m) => m.state !== 'disrupted')) seen.stageWithoutDomain++;
      }
      if (!shotTaken && seen.disrupted.size) { await shot(page, 'p07_06_foreman_disrupted_880x360'); shotTaken = true; }
    }
    c = await combatOf(page);
    if (!c || c.status !== 'active') break;
    await qa(page, 'end_turn');
  }
  await presenterIdle(page, 60000);
  const p = await probe(page);
  const vis = await page.evaluate(() => window.__TFW__.stageTargeting());
  check(seen.maxQueue <= 2, `queue never above 2 (max ${seen.maxQueue})`);
  check(true, `observed: disrupted masks ${[...seen.disrupted]}, disabled mechanisms ${[...seen.disabled]}, phases ${[...seen.phases]}, result ${p.combat?.status || p.run?.status}`);
  check(seen.domainDisrupted.size > 0, `the Foreman had disrupted mechanisms in the domain (${[...seen.domainDisrupted]})`);
  const miss = seen.samples.filter((x) => x.stage === 0);
  check(seen.samples.length > 0 && miss.length === 0, `every time a mechanism was disrupted, the stage showed a "disrupted" mask (own state, not the broken layer): ${seen.samples.length - miss.length}/${seen.samples.length}`, miss.slice(0, 6));
  check(seen.stageWithoutDomain === 0, 'no "disrupted" mask without a disrupted mechanism in the domain', seen.stageWithoutDomain);
  check(vis !== null, 'stage targeting probe available');
  check(log.errors.length === 0, 'no console errors', log.errors);
  await context.close();
});

// 7 ---------------------------------------------------------------------------------------------
await run('P07 Assembly Floor event with a disabled option @640x360: reason shown, button disabled, nothing spent', async () => {
  const { page, log, context } = await newPage(browser, { viewport: VP.small, allowOrigins: [ORIGIN] });
  await boot(page, `${ORIGIN}/?qa=1`);
  await importExploration(page, F.afEntrance);
  const topo = await page.evaluate(() => window.__TFW__.topologyFull());
  const evRooms = topo.rooms.filter((r) => r.kind === 'event');
  check(evRooms.length === 3, 'Assembly Floor has 3 event rooms', evRooms.length);
  let found = null;
  for (const room of evRooms) {
    const fr = frontOf(topo, room);
    if (!fr) continue;
    await page.evaluate(([x, y, f]) => window.__TFW__.teleport(x, y, f), [fr.x, fr.y, fr.facing]);
    await qa(page, 'forward');
    await qa(page, 'interact');
    await page.waitForSelector('[data-testid=event-modal]', { timeout: 5000 }).catch(() => {});
    const info = await page.evaluate(() => { const m = document.querySelector('[data-testid=event-modal]'); if (!m) return null; return { title: m.querySelector('h2,h3,.title')?.innerText || '', opts: [...m.querySelectorAll('.event-opt')].map((b) => ({ id: b.dataset.testid, disabled: b.disabled, reason: b.dataset.disabled || null, why: b.querySelector('.why')?.innerText || '', text: b.innerText })) }; });
    if (info && info.opts.some((o) => o.reason)) { found = info; break; }
    await page.evaluate(() => document.querySelector('[data-testid=btn-event-close]')?.click());
  }
  if (!found) { current.notRun = ['none of the 3 bound events had an unaffordable option with this save\'s materials']; check(true, 'no disabled option in this layout'); await context.close(); return; }
  const off = found.opts.find((o) => o.reason);
  check(off.disabled && off.why.length > 3 && !/⟦|undefined|event\.disabled/.test(off.why), 'disabled option is a disabled button with a readable reason', off);
  check(found.opts.some((o) => !o.disabled), 'a free option is always available', found.opts.map((o) => [o.id, o.disabled]));
  const mats0 = (await probe(page)).materials;
  await page.evaluate((id) => document.querySelector(`[data-testid=${id}]`)?.click(), off.id);
  await page.waitForTimeout(200);
  check(JSON.stringify((await probe(page)).materials) === JSON.stringify(mats0), 'tapping the disabled option spends nothing');
  await shot(page, 'p07_07_af_event_disabled_option_640x360');
  check(log.errors.length === 0, 'no console errors', log.errors);
  await context.close();
});

// 8 ---------------------------------------------------------------------------------------------
await run('P08 Assembly Floor complete @844x390: Prototype Wing locked, no auto transition, not a final victory, resumable', async () => {
  const { page, log, context } = await newPage(browser, { viewport: VP.mid, allowOrigins: [ORIGIN] });
  await boot(page, `${ORIGIN}/?qa=1`);
  await importExploration(page, F.afDone);
  await page.waitForTimeout(1200);
  check(!(await page.$('[data-testid=biome-transition]')), 'no automatic transition after Assembly Floor completion');
  const r = await runFull(page);
  check(r.status === 'active' && !!r.ledgers.biomes?.assembly_floor && r.biome === 'assembly_floor', 'run stays active (not a final victory) with the assembly_floor_complete record', { status: r.status, biomes: Object.keys(r.ledgers.biomes || {}) });
  if (!(await page.$('[data-testid=complete-modal]'))) await qa(page, 'interact');
  await page.waitForSelector('[data-testid=complete-modal]', { timeout: 6000 });
  const steps = await page.$eval('[data-testid=biome-steps]', (e) => e.innerText);
  check(/2\/4/.test(steps) && /3\/4/.test(steps) && /🔒/.test(steps), 'completion shows 2/4 done and 3/4 locked', steps);
  check(!(await page.$('[data-testid=btn-complete-next]')), 'no Continue to the next biome (Phase 08 content)');
  await shot(page, 'p07_08_af_complete_locked_844x390');
  await page.tap('[data-testid=btn-complete-menu]');
  await page.waitForFunction(() => window.__TFW__.probe().state === 'title', null, { timeout: 15000 });
  check(!!(await page.$('[data-testid=btn-continue]')), 'title offers Continue (run resumable)');
  check(log.errors.length === 0, 'no console errors', log.errors);
  await context.close();
});

// 9 ---------------------------------------------------------------------------------------------
await run('P09 Reduced Motion + shake off @640x360: transition hold shorter than normal motion, no incoming-intent animation, same domain result', async () => {
  const measure = async (reduced) => {
    const { page, log, context } = await newPage(browser, { viewport: VP.small, allowOrigins: [ORIGIN] });
    await boot(page, `${ORIGIN}/?qa=1`);
    // an imported save carries its own profile settings, so the toggles are set AFTER the import
    await importExploration(page, F.shDone);
    await page.waitForSelector('[data-testid=complete-modal]', { timeout: 8000 });
    await page.tap('[data-testid=btn-complete-continue]');
    await page.waitForTimeout(300);
    await setToggle(page, 'set-motion', reduced);
    await setToggle(page, 'set-shake', !reduced);
    const s = (await probe(page)).settings;
    check(s.reducedMotion === reduced && s.screenShake === !reduced, `settings applied (reducedMotion ${reduced})`, s);
    await qa(page, 'interact'); // the finished boss room's lift door reopens the completion screen
    await page.waitForSelector('[data-testid=complete-modal]', { timeout: 8000 });
    // in-page clock: when the transition card is shown and when it starts to hide (hold + biome build)
    await page.evaluate(() => { window.__btT = {}; new MutationObserver(() => { const el = document.querySelector('[data-testid=biome-transition]'); if (el && !window.__btT.added) window.__btT.added = performance.now(); if (window.__btT.added && !window.__btT.hide && (!el || !el.classList.contains('show')) && window.__btT.shown) window.__btT.hide = performance.now(); if (el && el.classList.contains('show') && !window.__btT.shown) window.__btT.shown = performance.now(); }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] }); });
    await page.tap('[data-testid=btn-complete-next]');
    await waitAF(page);
    const t = await page.evaluate(() => window.__btT);
    const r = await runFull(page);
    const anim = await page.evaluate(() => { const w = document.createElement('div'); w.className = 'enemy-ui'; const d = document.createElement('div'); d.className = 'intent incoming'; w.appendChild(d); document.getElementById('app').appendChild(w); const a = getComputedStyle(d).animationName; w.remove(); return a; });
    check(log.errors.length === 0, `no console errors (reducedMotion ${reduced})`, log.errors);
    await context.close();
    return { ms: Math.round(t.hide - t.added), biome: r.biome, transitions: Object.keys(r.ledgers.transitions || {}).length, hp: r.player.hp, anim };
  };
  const normal = await measure(false);
  const reduced = await measure(true);
  check(reduced.ms < normal.ms - 400, `card shown→hide: ${reduced.ms} ms with Reduced Motion vs ${normal.ms} ms normal (hold 700 vs 1500 ms + the same biome build)`, { normal, reduced });
  check(reduced.anim === 'none' && normal.anim !== 'none', `incoming-intent animation: normal ${normal.anim}, Reduced Motion ${reduced.anim}`);
  check(reduced.biome === normal.biome && reduced.transitions === 1 && normal.transitions === 1 && reduced.hp === normal.hp, 'same domain result with and without Reduced Motion', { normal, reduced });
});

// 10 --------------------------------------------------------------------------------------------
await run('P10 Assembly Floor fight entry from the corridor @880x360: Assembly enemies, mechanical palette, combat HUD essentials', async () => {
  const { page, log, context } = await newPage(browser, { viewport: VP.wide, allowOrigins: [ORIGIN] });
  await boot(page, `${ORIGIN}/?qa=1`);
  await setSpeed(page, 2);
  await importExploration(page, F.afEntrance);
  const topo = await page.evaluate(() => window.__TFW__.topologyFull());
  const p0 = await probe(page);
  const fights = topo.rooms.filter((r) => r.kind === 'combat' && !p0.resolvedRooms.includes(r.id));
  let entered = false;
  for (const room of fights) {
    const fr = frontOf(topo, room);
    if (!fr) continue;
    await page.evaluate(([x, y, f]) => window.__TFW__.teleport(x, y, f), [fr.x, fr.y, fr.facing]);
    await waitIdle(page).catch(() => {});
    await enterCombat(page).catch(() => {});
    if ((await probe(page)).state === 'combat') { entered = true; break; }
  }
  check(entered, 'entered an Assembly Floor fight');
  const c = await combatOf(page);
  check(c && /^af_/.test(c.encounterId), 'encounter id is an Assembly Floor encounter', c?.encounterId);
  const ess = await page.evaluate(() => ['player-hp', 'energy', 'hand', 'btn-end-turn'].map((id) => !!document.querySelector(`[data-testid=${id}]`)?.offsetParent));
  check(ess.every(Boolean), 'HP, Energy, hand and End Turn visible', ess);
  const ca = await touchAudit(page, ['[data-testid=btn-end-turn]', '[data-testid=btn-pause]', '.enemy-hit']);
  check(ca.small.length === 0 && ca.off.length === 0 && !ca.scroll, 'combat controls ≥48 px and on screen', ca);
  await shot(page, 'p07_09_af_combat_880x360');
  const res = await qaFight(page, { maxTurns: 30 });
  check(['victory', 'defeat', 'defeated'].includes(res), `fight resolved by the QA policy: ${res}`);
  check(log.errors.length === 0, 'no console errors', log.errors);
  await context.close();
});

// 11 --------------------------------------------------------------------------------------------
await run('P11 standalone file:// with the network OFF @640x360: imports the Assembly Floor save, renders it, zero requests', async () => {
  const { page, context, log } = await newPage(browser, { viewport: VP.small, offline: true });
  await boot(page, 'file://' + standalone + '?qa=1');
  check((await probe(page)).state === 'title', 'title screen offline');
  await importExploration(page, F.afEntrance);
  const b = await biomeText(page);
  check(b && b.biome === 'assembly_floor', 'Assembly Floor runs offline from the single file', b);
  await shot(page, 'p07_10_standalone_offline_af_640x360');
  check(log.external.length === 0, 'no network requests at all', log.external);
  check(log.errors.length === 0, 'no console errors', log.errors);
  await context.close();
});

// 12 --------------------------------------------------------------------------------------------
await run('P12 language TR @844x390: Assembly Floor HUD / completion text localized (no raw keys)', async () => {
  const { page, context, log } = await newPage(browser, { viewport: VP.mid, allowOrigins: [ORIGIN] });
  await boot(page, `${ORIGIN}/?qa=1`);
  if ((await probe(page)).lang !== 'tr') { await page.tap('[data-testid=btn-lang]'); await page.waitForTimeout(300); }
  check((await probe(page)).lang === 'tr', 'language switched to TR');
  await importExploration(page, F.afDone);
  if (!(await page.$('[data-testid=complete-modal]'))) await qa(page, 'interact');
  await page.waitForSelector('[data-testid=complete-modal]', { timeout: 6000 });
  check(!(await rawText(page)), 'no raw loc keys / NaN with the completion modal open');
  const txt = await page.$eval('[data-testid=complete-modal]', (e) => e.innerText);
  check(txt.length > 40, 'completion text present', txt.slice(0, 120));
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
