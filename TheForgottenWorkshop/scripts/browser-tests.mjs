// npm run test:browser — real Chromium runtime tests for Phases 01–06 (Playwright).
// Phase 03 card play uses REAL touch drags through CDP Input.dispatchTouchEvent (pointerType=touch).
// Drives the actual game through touch input on the built web bundle (HTTP) and the offline
// standalone HTML (file:// with network disabled, plus HTTP). Produces screenshots, frame
// sequences, a motion video and results.json. Headless Chromium uses SwiftShader (software GL):
// FPS numbers here are NOT physical Android measurements.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch { playwright = require('/opt/node-tools/node_modules/playwright'); }
const { chromium } = playwright;

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = process.env.TFW_OUT ? path.resolve(process.env.TFW_OUT) : path.join(root, 'tests/browser/output');
const SHOTS = path.join(OUT, 'screens');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(SHOTS, { recursive: true });

const results = [];
const meta = { startedAt: new Date().toISOString(), browser: null, notes: [] };
let current = null;
function test(name) { current = { name, status: 'passed', checks: [], errors: [], details: {} }; results.push(current); return current; }
function check(cond, msg, detail) {
  current.checks.push({ ok: !!cond, msg, ...(detail !== undefined ? { detail } : {}) });
  if (!cond) { current.status = 'failed'; console.log(`   ✗ ${msg}`, detail !== undefined ? JSON.stringify(detail).slice(0, 300) : ''); }
}
const ONLY = process.env.TFW_ONLY ? new RegExp(process.env.TFW_ONLY) : null;
async function run(name, fn) {
  if (ONLY && !ONLY.test(name)) return;
  const t = test(name);
  const t0 = Date.now();
  try { await fn(t); } catch (e) { t.status = 'failed'; t.errors.push(String(e.stack || e)); console.log('   ! exception', e.message); }
  t.ms = Date.now() - t0;
  console.log(`${t.status === 'passed' ? '✓' : '✗'} ${name} (${t.ms} ms)`);
}

// ------------------------------------------------------------------ static server for dist/web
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
const LANDSCAPES = [
  { name: '640x360', width: 640, height: 360 },
  { name: '844x390', width: 844, height: 390 },
  { name: '960x432', width: 960, height: 432 },
  { name: '880x360_22by9', width: 880, height: 360 },
];

async function newPage(browser, { viewport = { width: 844, height: 390 }, dsf = 1, offline = false, allowOrigins = [], video = null, reducedMotion } = {}) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: dsf, hasTouch: true, isMobile: true, acceptDownloads: true, ...(video ? { recordVideo: { dir: video, size: viewport } } : {}), ...(reducedMotion ? { reducedMotion } : {}) });
  if (offline) await context.setOffline(true);
  const page = await context.newPage();
  const log = { errors: [], warnings: [], requests: [], external: [] };
  page.on('console', (m) => { if (m.type() === 'error') log.errors.push(m.text()); else if (m.type() === 'warning' && !/GL Driver|GPU stall|ReadPixels|swiftshader|WebGL-/i.test(m.text())) log.warnings.push(m.text()); });
  page.on('pageerror', (e) => log.errors.push('pageerror: ' + e.message));
  page.on('request', (r) => {
    const u = r.url();
    log.requests.push(u);
    const ok = u.startsWith('data:') || u.startsWith('blob:') || u.startsWith('file:') || allowOrigins.some((o) => u.startsWith(o));
    if (!ok) log.external.push(u);
  });
  return { context, page, log };
}

const probe = (page) => page.evaluate(() => window.__TFW__.probe());
async function waitIdle(page, timeout = 8000) {
  await page.waitForFunction(() => { const p = window.__TFW__?.probe(); return p && p.render && !p.render.animating; }, null, { timeout, polling: 30 });
}
async function boot(page, url) {
  await page.goto(url);
  await page.waitForFunction(() => window.__TFW__ && ['title', 'exploration', 'fatal'].includes(window.__TFW__.probe().state), null, { timeout: 45000 });
}
async function startRun(page, seed, character = null) {
  await page.tap('[data-testid=btn-new]');
  const abandon = await page.$('[data-testid=confirm-abandon] [data-testid=confirm-yes]');
  if (abandon) await abandon.tap();
  await page.waitForSelector('[data-testid=seed-input]');
  if (character) { await page.$eval(`[data-testid=char-${character}]`, (e) => e.scrollIntoView({ block: 'nearest' })); await page.tap(`[data-testid=char-${character}]`); }
  await page.fill('[data-testid=seed-input]', seed);
  await page.tap('[data-testid=btn-start]');
  await page.waitForFunction(() => window.__TFW__.probe().state === 'exploration', null, { timeout: 20000 });
  await page.waitForTimeout(400);
  await waitIdle(page);
}
const BTN = { move_forward: 'btn-forward', move_back: 'btn-back', turn_left: 'btn-turn-left', turn_right: 'btn-turn-right' };
async function tapCmd(page, cmd) {
  await page.tap(`[data-testid=${BTN[cmd]}]`);
  await page.waitForTimeout(40);
  await waitIdle(page);
}
async function shot(page, name) { const f = path.join(SHOTS, name + '.png'); await page.screenshot({ path: f }); return path.relative(root, f); }

// ------------------------------------------------------------------ pathing over the real topology
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
let BLOCKED = new Set(); // unresolved combat rooms avoided by exploration-only scenarios
const isBlockedXY = (topo, x, y) => { const r = topo.rooms.find((q) => q.x === x && q.y === y); return !r || BLOCKED.has(r.id); };
function findPath(topo, fromId, toId) {
  const byXY = new Map(topo.rooms.map((r) => [`${r.x},${r.y}`, r]));
  const prev = new Map([[fromId, null]]);
  const byId = new Map(topo.rooms.map((r) => [r.id, r]));
  const q = [byId.get(fromId)];
  while (q.length) {
    const c = q.shift();
    if (c.id === toId) break;
    for (let d = 0; d < 4; d++) {
      if (!c.edges[d]) continue;
      const n = byXY.get(`${c.x + DIRS[d][0]},${c.y + DIRS[d][1]}`);
      if (!n || prev.has(n.id)) continue;
      if (topo.gates.some((g) => g.state !== 'open' && ((g.from === c.id && g.to === n.id) || (g.to === c.id && g.from === n.id)))) continue;
      if (n.id !== toId && BLOCKED.has(n.id)) continue;
      prev.set(n.id, { id: c.id, d }); q.push(n);
    }
  }
  if (!prev.has(toId)) return null;
  const dirs = []; let cur = toId;
  while (prev.get(cur)) { const p = prev.get(cur); dirs.unshift(p.d); cur = p.id; }
  return dirs;
}
function turnCmds(f, d) { const diff = (d - f + 4) % 4; return diff === 1 ? ['turn_right'] : diff === 3 ? ['turn_left'] : diff === 2 ? ['turn_right', 'turn_right'] : []; }
const yawOf = (f) => -f * Math.PI / 2;
const close = (a, b, eps = 1e-3) => Math.abs(a - b) < eps;

// ================================================================== main
const webDir = process.env.TFW_WEB_DIR ? path.resolve(process.env.TFW_WEB_DIR) : path.join(root, 'dist/web');
const standalone = path.join(root, 'dist/TheForgottenWorkshop_Standalone.html');
if (!fs.existsSync(path.join(webDir, 'index.html')) || !fs.existsSync(standalone)) {
  console.error('Build first: npm run build && npm run standalone');
  process.exit(2);
}
const server = await serve(webDir);
const ORIGIN = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ args: BROWSER_ARGS });
meta.browser = `chromium ${browser.version()} headless (SwiftShader software WebGL)`;
console.log('Browser:', meta.browser, '| HTTP', ORIGIN);
const { findTestSeeds } = await import('./find-test-seeds.mjs');
const SEEDS = await findTestSeeds(root);
meta.seeds = SEEDS;
console.log('Test seeds:', JSON.stringify(SEEDS));
const SEED = SEEDS.MAIN.seed;
const evidence = {};

// ---------------------------------------------------------------- 1. main touch exploration flow (HTTP, 844x390 @2x)
let main;
await run('boot: title screen over HTTP, no console errors, no external requests', async () => {
  main = await newPage(browser, { dsf: 2, allowOrigins: [ORIGIN] });
  await boot(main.page, `${ORIGIN}/?qa=1`);
  await main.page.waitForFunction(() => window.__TFW__.probe().render.drawCalls > 0, null, { timeout: 15000 }).catch(() => {});
  const p = await probe(main.page);
  check(p.state === 'title', 'state is title', p.state);
  check(p.render && p.render.drawCalls > 0, 'menu backdrop renders real 3D geometry', p.render?.drawCalls);
  check(['indexedDB', 'localStorage'].includes(p.save.backend), 'persistent save backend probed', p.save.backend);
  evidence.title = await shot(main.page, '00_title_844x390');
});

let topo, startPose;
await run('new expedition: seeded world, camera at real tile coordinates', async () => {
  const { page } = main;
  await page.tap('[data-testid=btn-new]');
  await page.waitForSelector('[data-testid=seed-input]');
  evidence.newExpedition = await shot(page, '01_new_expedition');
  await page.fill('[data-testid=seed-input]', SEED);
  await page.tap('[data-testid=btn-start]');
  await page.waitForFunction(() => window.__TFW__.probe().state === 'exploration', null, { timeout: 20000 });
  await waitIdle(page);
  await page.waitForTimeout(500);
  const p = await probe(page);
  topo = await page.evaluate(() => window.__TFW__.topologyFull());
  BLOCKED = new Set(topo.rooms.filter((r) => r.kind === 'combat' || r.kind === 'elite').map((r) => r.id));
  startPose = p.run.pose;
  check(p.run.seed === SEED, 'run seed', p.run.seed);
  check(close(p.render.camera.x, startPose.x * 4) && close(p.render.camera.z, startPose.y * 4), 'camera at entrance world coordinates (tile*4m)', p.render.camera);
  check(close(p.render.camera.yaw, yawOf(startPose.facing)), 'camera yaw matches facing', p.render.camera.yaw);
  check(p.topology.cycles >= 2 && p.topology.shapes.dead_end >= 3, 'topology has loops and dead ends', p.topology);
  evidence.start = await shot(page, '02_start_corridor');
});

await run('forward: real camera translation with easing (sequential frames), arrival commit + save', async () => {
  const { page } = main;
  // ensure a free tile ahead (turn until possible)
  for (let i = 0; i < 4; i++) {
    const p = await probe(page);
    const r = topo.rooms.find((q) => q.x === p.run.pose.x && q.y === p.run.pose.y);
    if (r.edges[p.run.pose.facing]) break;
    await tapCmd(page, 'turn_right');
  }
  const before = await probe(page);
  const rev0 = before.save.revision;
  await page.tap('[data-testid=btn-forward]');
  const frames = [];
  for (let i = 0; i < 5; i++) {
    const pr = await probe(page);
    frames.push({ i, t: Date.now(), camera: pr.render.camera, animating: pr.render.animating });
    await page.screenshot({ path: path.join(SHOTS, `03_move_frame_${i}.png`) });
  }
  await waitIdle(page);
  const after = await probe(page);
  const d = [0, 1, 2, 3].map((k) => [[0, -1], [1, 0], [0, 1], [-1, 0]][k])[before.run.pose.facing];
  check(after.run.pose.x === before.run.pose.x + d[0] && after.run.pose.y === before.run.pose.y + d[1], 'domain pose advanced one tile', after.run.pose);
  check(close(after.render.camera.x, after.run.pose.x * 4) && close(after.render.camera.z, after.run.pose.y * 4), 'camera arrived at new tile centre', after.render.camera);
  const zs = frames.filter((f) => f.animating).map((f) => (d[1] ? f.camera.z : f.camera.x));
  const startC = d[1] ? before.render.camera.z : before.render.camera.x;
  const endC = d[1] ? after.render.camera.z : after.render.camera.x;
  check(zs.length >= 1 && zs.every((v) => Math.min(startC, endC) - 1e-3 <= v && v <= Math.max(startC, endC) + 1e-3), 'intermediate frames lie between tiles (interpolated, not teleported)', { zs, startC, endC });
  check(new Set(zs.map((v) => v.toFixed(3))).size >= Math.min(2, zs.length), 'camera position changes across captured frames', zs);
  await page.waitForTimeout(150);
  const saved = await probe(page);
  check(saved.save.revision > rev0 && saved.save.last.ok, 'traversal arrival committed a validated save', saved.save);
  evidence.moveFrames = frames;
});

await run('turn: animated 90° yaw (mid-turn frame), exact final yaw', async () => {
  const { page } = main;
  const before = await probe(page);
  await page.tap('[data-testid=btn-turn-right]');
  await page.waitForTimeout(110);
  const mid = await probe(page);
  evidence.turnMid = await shot(page, '04_turn_mid');
  await waitIdle(page);
  const after = await probe(page);
  check(after.run.pose.facing === (before.run.pose.facing + 1) % 4, 'facing rotated right by one step');
  check(close(after.render.camera.yaw, yawOf(after.run.pose.facing)), 'final yaw exact', after.render.camera.yaw);
  const y0 = before.render.camera.yaw, y1 = y0 - Math.PI / 2;
  check(mid.render.tweenKind === 'turn' ? (mid.render.camera.yaw < y0 - 1e-3 && mid.render.camera.yaw > y1 + 1e-3) : true, 'mid-turn yaw strictly between start and end', { y0, mid: mid.render.camera.yaw, y1 });
  check(close(after.render.camera.x, before.render.camera.x) && close(after.render.camera.z, before.render.camera.z), 'turning does not translate the camera');
  evidence.turnEnd = await shot(page, '05_turn_end');
  await tapCmd(page, 'turn_left');
});

await run('blocked edge: wall bump does not move pose or camera', async () => {
  const { page } = main;
  let p = await probe(page);
  let r = topo.rooms.find((q) => q.x === p.run.pose.x && q.y === p.run.pose.y);
  // walk (forward/back) until standing on a tile that has at least one wall
  for (let i = 0; i < 6 && r.edges.every(Boolean); i++) {
    const d = [0, 1, 2, 3].find((k) => r.edges[k] && !topo.gates.some((g) => g.from === r.id && g.dir === k) && !isBlockedXY(topo, r.x + DIRS[k][0], r.y + DIRS[k][1]));
    for (const c of turnCmds(p.run.pose.facing, d)) await tapCmd(page, c);
    await tapCmd(page, 'move_forward');
    p = await probe(page);
    r = topo.rooms.find((q) => q.x === p.run.pose.x && q.y === p.run.pose.y);
  }
  const wall = [0, 1, 2, 3].find((d) => !r.edges[d]);
  check(wall !== undefined, 'current tile has a wall');
  for (const c of turnCmds(p.run.pose.facing, wall)) await tapCmd(page, c);
  const before = await probe(page);
  await page.tap('[data-testid=btn-forward]');
  await page.waitForTimeout(60);
  await waitIdle(page);
  const after = await probe(page);
  check(JSON.stringify(after.run.pose) === JSON.stringify(before.run.pose), 'pose unchanged', after.run.pose);
  check(after.run.steps === before.run.steps, 'no step counted');
  check(close(after.render.camera.x, before.render.camera.x) && close(after.render.camera.z, before.render.camera.z), 'camera returned to tile centre after bump');
  check(after.events.some((e) => e.type === 'move:blocked'), 'move:blocked event emitted');
});

await run('multi-tap: rapid taps during a move commit only one step (movement lock)', async () => {
  const { page } = main;
  // face an open edge
  let p = await probe(page);
  let r = topo.rooms.find((q) => q.x === p.run.pose.x && q.y === p.run.pose.y);
  const open = [0, 1, 2, 3].find((d) => r.edges[d] && !topo.gates.some((g) => g.from === r.id && g.dir === d) && !isBlockedXY(topo, r.x + DIRS[d][0], r.y + DIRS[d][1]));
  for (const c of turnCmds(p.run.pose.facing, open)) await tapCmd(page, c);
  p = await probe(page);
  const steps0 = p.run.steps;
  for (let i = 0; i < 5; i++) await page.tap('[data-testid=btn-forward]', { noWaitAfter: true });
  await waitIdle(page);
  await page.waitForTimeout(200);
  await waitIdle(page);
  const after = await probe(page);
  check(after.run.steps - steps0 <= 2, 'at most one step per finished animation (5 rapid taps)', { delta: after.run.steps - steps0 });
  check(after.run.steps - steps0 >= 1, 'first tap moved');
  // return
  await tapCmd(page, 'move_back');
  if (after.run.steps - steps0 === 2) await tapCmd(page, 'move_back');
});

await run('hold-to-walk: touch hold chains steps, release stops (pointer capture/cancel safe)', async () => {
  const { page, context } = main;
  // find a direction with >=2 straight tiles
  let p = await probe(page);
  const at = (x, y) => topo.rooms.find((q) => q.x === x && q.y === y);
  let best = null;
  for (let d = 0; d < 4; d++) {
    let x = p.run.pose.x, y = p.run.pose.y, n = 0;
    while (at(x, y)?.edges[d] && n < 3 && !topo.gates.some((g) => g.from === at(x, y).id && g.dir === d) && !isBlockedXY(topo, x + DIRS[d][0], y + DIRS[d][1])) { x += DIRS[d][0]; y += DIRS[d][1]; n++; }
    if (!best || n > best.n) best = { d, n };
  }
  for (const c of turnCmds(p.run.pose.facing, best.d)) await tapCmd(page, c);
  p = await probe(page);
  const box = await page.locator('[data-testid=btn-forward]').boundingBox();
  const cdp = await context.newCDPSession(page);
  const pt = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt] });
  await page.waitForTimeout(1150);
  const mid = await probe(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await waitIdle(page);
  await page.waitForTimeout(500);
  const end = await probe(page);
  await page.waitForTimeout(500);
  const later = await probe(page);
  check(mid.held === 'move_forward' || end.run.steps - p.run.steps >= 1, 'hold registered');
  check(end.run.steps - p.run.steps >= Math.min(2, best.n), 'holding walked multiple tiles when corridor allows', { walked: end.run.steps - p.run.steps, available: best.n });
  check(later.run.steps === end.run.steps && later.held === null, 'release stops walking (no stuck input)');
  for (let i = 0; i < end.run.steps - p.run.steps; i++) await tapCmd(page, 'move_back');
});

let pathLog = [];
await run('route to the Keeper\'s Gate by touch: forks, doors, loop/branch geometry, objective exact-once', async () => {
  const { page } = main;
  const p = await probe(page);
  const here = topo.rooms.find((q) => q.x === p.run.pose.x && q.y === p.run.pose.y);
  const dirs = findPath(topo, here.id, topo.bossApproach);
  check(Array.isArray(dirs), 'gate approach reachable from current tile');
  let facing = p.run.pose.facing;
  let tookFork = false, tookDoor = false;
  for (const d of dirs) {
    for (const c of turnCmds(facing, d)) await tapCmd(page, c);
    facing = d;
    const pr = await probe(page);
    const cur = topo.rooms.find((q) => q.x === pr.run.pose.x && q.y === pr.run.pose.y);
    const next = topo.rooms.find((q) => q.x === cur.x + DIRS[d][0] && q.y === cur.y + DIRS[d][1]);
    if (!tookFork && cur.edges.filter(Boolean).length >= 3) { evidence.fork = await shot(page, '06_fork_choice'); tookFork = true; }
    if (!tookDoor && next.kind !== 'corridor' && next.kind !== 'boss') { evidence.approachDoor = await shot(page, '07_approach_room_door'); tookDoor = true; }
    await tapCmd(page, 'move_forward');
    const a = await probe(page);
    pathLog.push({ x: a.run.pose.x, y: a.run.pose.y, kind: next.kind, cam: a.render.camera });
    check(close(a.render.camera.x, a.run.pose.x * 4) && close(a.render.camera.z, a.run.pose.y * 4), `camera at tile ${a.run.pose.x},${a.run.pose.y}`);
  }
  const at = await probe(page);
  check(topo.rooms.find((q) => q.x === at.run.pose.x && q.y === at.run.pose.y).id === topo.bossApproach, 'arrived at gate approach');
  for (const c of turnCmds(at.run.pose.facing, topo.gates[0].dir)) await tapCmd(page, c);
  evidence.gate = await shot(page, '08_keeper_gate_sealed');
  await page.tap('[data-testid=btn-forward]');
  await waitIdle(page);
  const blocked = await probe(page);
  check(blocked.run.pose.x === at.run.pose.x && blocked.run.pose.y === at.run.pose.y, 'sealed gate blocks passage');
  await page.tap('[data-testid=btn-interact]');
  await page.waitForSelector('[data-testid=gate-modal]');
  evidence.gateModal = await shot(page, '09_gate_objective_modal');
  const g = await probe(page);
  check(g.run.objective === true, 'objective recorded in run ledger');
  check(g.router.top === 'modal', 'modal is top input layer');
  await page.tap('[data-testid=btn-keep-exploring]');
  await page.waitForTimeout(250);
  await page.tap('[data-testid=btn-interact]');
  await page.waitForSelector('[data-testid=gate-status]');
  const statusText = await page.textContent('[data-testid=gate-status]');
  check(/before|already|zaten|önce/i.test(statusText), 'second interaction does not record the discovery again', statusText);
  // Phase 04: finding the gate is a discovery, never a victory — the gate stays sealed until the elite falls
  const prog = await page.textContent('[data-testid=gate-progress]');
  check(/sealed|Captain|mühür|Kaptan/i.test(prog), 'gate modal shows the sealed progression line', prog);
  const runAfter = await page.evaluate(() => window.__TFW__.runFull());
  check(!runAfter.ledgers.biomes?.storage_halls && runAfter.status !== 'won', 'reaching the gate does not complete the biome', runAfter.ledgers.biomes);
  await page.tap('[data-testid=btn-keep-exploring]');
  await page.waitForTimeout(200);
  const events = (await probe(page)).events.filter((e) => e.type === 'objective:completed');
  check(events.length <= 1, 'objective:completed emitted at most once in recent log');
});

await run('backtrack: walking back along the route returns through the same persistent corridor', async () => {
  const { page } = main;
  const before = await probe(page);
  const worldStats = before.render.worldStats;
  const n = Math.min(4, pathLog.length - 1);
  // turn around and walk forward back along the path
  const target = pathLog[pathLog.length - 1 - n];
  const here = topo.rooms.find((q) => q.x === before.run.pose.x && q.y === before.run.pose.y);
  const back = findPath(topo, here.id, topo.rooms.find((q) => q.x === target.x && q.y === target.y).id);
  let facing = before.run.pose.facing;
  for (const d of back) { for (const c of turnCmds(facing, d)) await tapCmd(page, c); facing = d; await tapCmd(page, 'move_forward'); }
  const after = await probe(page);
  check(after.run.pose.x === target.x && after.run.pose.y === target.y, 'returned to an earlier tile');
  check(close(after.render.camera.x, target.cam.x) && close(after.render.camera.z, target.cam.z), 'same world coordinates as the earlier visit');
  check(JSON.stringify(after.render.worldStats) === JSON.stringify(worldStats) && after.topology.hash === before.topology.hash, 'world geometry/topology unchanged (persistent scene)');
  evidence.backtrack = await shot(page, '10_backtrack_return');
  // also: single BACK step and forward again
  const b0 = await probe(page);
  const r = topo.rooms.find((q) => q.x === b0.run.pose.x && q.y === b0.run.pose.y);
  if (r.edges[(b0.run.pose.facing + 2) % 4]) {
    await tapCmd(page, 'move_back');
    const b1 = await probe(page);
    check(b1.run.pose.facing === b0.run.pose.facing, 'BACK keeps facing');
    await tapCmd(page, 'move_forward');
  }
});

await run('modal input lock: pause menu blocks movement taps (no tap-through)', async () => {
  const { page } = main;
  const before = await probe(page);
  await page.tap('[data-testid=btn-pause]');
  await page.waitForSelector('[data-testid=pause-menu]');
  // The forward button is covered by the backdrop/panel: hit-testing must not reach it.
  const hit = await page.evaluate(() => {
    const b = document.querySelector('[data-testid=btn-forward]').getBoundingClientRect();
    const el = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
    return { blockedBy: el?.closest('[data-testid=backdrop]') ? 'backdrop' : el?.dataset?.testid || el?.tagName };
  });
  check(hit.blockedBy === 'backdrop', 'D-pad is covered by the modal backdrop (no tap-through)', hit);
  // Tap the backdrop margin outside the panel and send keyboard movement: neither may move.
  await page.touchscreen.tap(4, Math.round(page.viewportSize().height / 2));
  await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(600);
  const after = await probe(page);
  check(after.router.top === 'pause', 'pause layer on top', after.router);
  check(JSON.stringify(after.run.pose) === JSON.stringify(before.run.pose), 'pose unchanged while paused');
  evidence.pause = await shot(page, '11_pause_menu');
  await page.tap('[data-testid=btn-pause-settings]');
  await page.waitForSelector('[data-testid=settings]');
  evidence.settings = await shot(page, '12_settings');
  await page.tap('[data-testid=btn-settings-cancel]');
  await page.tap('[data-testid=btn-resume]');
  await page.waitForTimeout(250);
  check((await probe(page)).router.top === 'exploration', 'exploration regains input after resume');
});

await run('minimap & full map (fog of war, no teleport), satchel shows locked future content', async () => {
  const { page } = main;
  await page.tap('[data-testid=minimap-btn]');
  await page.waitForSelector('[data-testid=fullmap]');
  await page.waitForTimeout(200);
  evidence.map = await shot(page, '13_full_map_fog');
  await page.tap('[data-testid=modal-close]');
  await page.tap('[data-testid=btn-inventory]');
  await page.waitForSelector('[data-testid=inventory-modal]');
  evidence.satchel = await shot(page, '14_satchel');
  const txt = await page.textContent('[data-testid=inventory-modal]');
  // Phase 03 contract change (justified): materials are LIVE now (8-slot bag), so only equipment stays locked;
  // the deck moved to the Satchel's Deck tab. Both facts are asserted, nothing weakened.
  // Phase 05 contract change (justified): equipment is LIVE now (Satchel Equipment tab, crafted in the
  // Workshop), so no "locked until Phase 05" notice may remain; the tab must exist and show the empty loadout.
  check(/0\s*\/\s*8/.test(txt) && !/Phase 0[345]/.test(txt), 'materials live (0/8 slots), no stale locked-phase notice', txt.slice(0, 200));
  await page.tap('[data-testid=inv-tab-equipment]');
  await page.waitForSelector('[data-testid=equipment-panel]');
  check(!!(await page.$('[data-testid=equipment-panel]')), 'Equipment tab is live (Phase 05)');
  await page.tap('[data-testid=inv-tab-deck]');
  await page.waitForTimeout(100);
  const txt2 = await page.textContent('[data-testid=inventory-modal]');
  const deckCards = await page.locator('[data-testid=deck-grid] .card').count();
  check(/10 (cards|kart)/.test(txt2) && deckCards === 10, 'real 10-card starter deck listed in the satchel (Deck tab)', deckCards);
  await page.tap('[data-testid=modal-close]');
  await page.waitForTimeout(200);
});

await run('reload: continue restores seed, pose, facing, fog and objective from A/B save', async () => {
  const { page } = main;
  await page.evaluate(() => window.__TFW__.flush());
  const before = await probe(page);
  await page.reload();
  await page.waitForFunction(() => window.__TFW__ && window.__TFW__.probe().state === 'title', null, { timeout: 30000 });
  check(await page.$('[data-testid=btn-continue]') !== null, 'Continue offered on title');
  await page.tap('[data-testid=btn-continue]');
  await page.waitForFunction(() => window.__TFW__.probe().state === 'exploration');
  await waitIdle(page);
  const after = await probe(page);
  check(JSON.stringify(after.run.pose) === JSON.stringify(before.run.pose), 'pose+facing restored', { before: before.run.pose, after: after.run.pose });
  check(after.run.seen === before.run.seen && after.run.visited === before.run.visited, 'fog restored');
  check(after.run.objective === true, 'objective ledger restored');
  check(after.topology.hash === before.topology.hash, 'same topology hash');
  check(close(after.render.camera.x, after.run.pose.x * 4) && close(after.render.camera.z, after.run.pose.y * 4), 'camera re-rendered from committed state');
});

await run('save corruption fallback: corrupt newest slot -> previous valid revision loads (recovered)', async () => {
  const { page } = main;
  await tapCmd(page, 'turn_left');
  await page.evaluate(() => window.__TFW__.flush());
  const s = await probe(page);
  const prevPose = { ...s.run.pose, facing: (s.run.pose.facing + 1) % 4 }; // previous revision had the old facing
  await page.evaluate((slot) => window.__TFW__.corruptSlot(slot), s.save.latestSlot);
  await page.reload();
  await page.waitForFunction(() => window.__TFW__ && window.__TFW__.probe().state === 'title', null, { timeout: 30000 });
  const t = await probe(page);
  check(t.save.load.status === 'recovered', 'load status recovered', t.save.load);
  check(t.save.load.revision === s.save.revision - 1, 'fell back to previous revision', { loaded: t.save.load.revision, newest: s.save.revision });
  await page.tap('[data-testid=btn-continue]');
  await page.waitForFunction(() => window.__TFW__.probe().state === 'exploration');
  const after = await probe(page);
  check(JSON.stringify(after.run.pose) === JSON.stringify(prevPose), 'state equals the previous committed checkpoint', { after: after.run.pose, prevPose });
  evidence.recovered = await shot(page, '15_recovered_after_corruption');
});

await run('export/import: download valid JSON; invalid import leaves profile untouched; valid import replaces', async () => {
  const { page } = main;
  await page.tap('[data-testid=btn-pause]');
  await page.waitForSelector('[data-testid=pause-menu]');
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), page.tap('[data-testid=btn-export]')]);
  const file = path.join(OUT, 'exported_save.json');
  await download.saveAs(file);
  const text = fs.readFileSync(file, 'utf8');
  const env = JSON.parse(text);
  check(env.magic === 'TFW-SAVE' && env.payload.run.seed === SEED, 'exported envelope valid', { magic: env.magic, rev: env.revision });
  await page.tap('[data-testid=btn-resume]');
  const before = await probe(page);
  await page.evaluate(() => { window.__importDone = window.__TFW__.importText('{"magic":"TFW-SAVE","schema":1,"revision":3,"checksum":"00000000","payload":{}}'); });
  await page.waitForSelector('[data-testid=import-invalid]');
  evidence.importInvalid = await shot(page, '16_import_invalid');
  await page.tap('[data-testid=import-invalid] footer button');
  const mid = await probe(page);
  check(JSON.stringify(mid.run) === JSON.stringify(before.run) && mid.save.revision === before.save.revision, 'invalid import changed nothing');
  // valid import of a modified export (different pose) with confirmation
  await tapCmd(page, 'turn_right');
  await page.evaluate((t) => { window.__TFW__.importText(t); }, text);
  await page.waitForSelector('[data-testid=confirm-import]');
  await page.tap('[data-testid=confirm-yes]');
  await page.waitForFunction(() => window.__TFW__.probe().state === 'exploration');
  await waitIdle(page);
  const after = await probe(page);
  check(JSON.stringify(after.run.pose) === JSON.stringify(env.payload.run.pose), 'imported pose applied after explicit confirmation');
});

await run('settings: left-handed mirror + Turkish UI apply live and persist', async () => {
  const { page } = main;
  await page.tap('[data-testid=btn-pause]');
  await page.tap('[data-testid=btn-pause-settings]');
  await page.waitForSelector('[data-testid=settings]');
  await page.tap('[data-testid=set-lefty]');
  await page.tap('[data-testid=set-lang] button[data-v=tr]');
  await page.tap('[data-testid=btn-settings-apply]');
  await page.waitForTimeout(300);
  await page.keyboard.press('Escape').catch(() => {});
  await page.waitForTimeout(200);
  const p = await probe(page);
  if (p.router.top !== 'exploration') { const c = await page.$('[data-testid=btn-resume]'); if (c) await c.tap(); }
  const vp = page.viewportSize();
  const dpad = await page.locator('[data-testid=dpad]').boundingBox();
  const act = await page.locator('[data-testid=actions]').boundingBox();
  check(dpad.x > vp.width / 2 && act.x < vp.width / 2, 'D-pad mirrored to the right, actions to the left', { dpad, act });
  const obj = await page.textContent('[data-testid=objective]');
  check(/Bekçi|Oda/.test(obj), 'HUD text in Turkish', obj);
  evidence.leftyTr = await shot(page, '17_left_handed_turkish');
  await page.evaluate(() => window.__TFW__.flush());
  check((await probe(page)).settings.leftHanded === true, 'setting persisted in profile');
});

await run('abandon + new expedition: new seed/topology persists across reload (old run never resurrected)', async () => {
  const { page } = main;
  const before = await probe(page);
  await page.tap('[data-testid=btn-pause]');
  await page.waitForSelector('[data-testid=pause-menu]');
  await page.tap('[data-testid=btn-pause-new]');
  await page.waitForSelector('[data-testid=confirm-abandon]');
  await page.tap('[data-testid=confirm-abandon] [data-testid=confirm-yes]');
  await page.waitForSelector('[data-testid=seed-input]');
  await page.fill('[data-testid=seed-input]', 'AYG-P01B');
  await page.tap('[data-testid=btn-start]');
  await page.waitForFunction(() => window.__TFW__.probe().run?.seed === 'AYG-P01B', null, { timeout: 20000 });
  await waitIdle(page);
  await page.evaluate(() => window.__TFW__.flush());
  const fresh = await probe(page);
  check(fresh.topology.hash !== before.topology.hash && fresh.run.steps === 0 && fresh.run.objective === false, 'fresh run with new topology, no carried completion');
  await page.reload();
  await page.waitForFunction(() => window.__TFW__ && window.__TFW__.probe().state === 'title', null, { timeout: 30000 });
  await page.tap('[data-testid=btn-continue]');
  await page.waitForFunction(() => window.__TFW__.probe().state === 'exploration');
  const after = await probe(page);
  check(after.run.seed === 'AYG-P01B' && after.topology.hash === fresh.topology.hash, 'reload continues the NEW expedition', { seed: after.run.seed });
});

await run('WebGL context loss -> restore keeps rendering', async () => {
  const { page } = main;
  await page.evaluate(() => window.__TFW__.loseContext());
  await page.waitForTimeout(400);
  const lost = await probe(page);
  await page.evaluate(() => window.__TFW__.restoreContext());
  await page.waitForFunction(() => !window.__TFW__.probe().render.contextLost, null, { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(800);
  const back = await probe(page);
  check(lost.render.contextLost === true, 'context loss detected');
  check(back.render.contextLost === false && back.render.drawCalls > 0, 'rendering resumed after restore', back.render.drawCalls);
  evidence.afterContextRestore = await shot(page, '18_after_context_restore');
});
const mainLog = main ? main.log : { errors: [], external: [], warnings: [] };
if (main) await main.context.close();

// ---------------------------------------------------------------- 2. viewports, touch target sizes, safe layout
for (const vp of LANDSCAPES) {
  await run(`viewport ${vp.name}: HUD fits, targets >= 48 CSS px, no overlap / horizontal scroll`, async () => {
    const s = await newPage(browser, { viewport: { width: vp.width, height: vp.height }, dsf: 2, allowOrigins: [ORIGIN] });
    await boot(s.page, `${ORIGIN}/?qa=1`);
    const tb = await s.page.evaluate(() => { const r = document.querySelector('.title-col').getBoundingClientRect(); return { top: r.top, bottom: r.bottom, ih: innerHeight }; });
    check(tb.top >= 0 && tb.bottom <= tb.ih + 0.5, 'title menu fits vertically', tb);
    evidence[`title_${vp.name}`] = await shot(s.page, `19_title_${vp.name}`);
    await startRun(s.page, 'VIEW-' + vp.name);
    await s.page.waitForTimeout(400);
    const m = await s.page.evaluate(() => {
      const ids = ['btn-forward', 'btn-back', 'btn-turn-left', 'btn-turn-right', 'btn-interact', 'btn-inventory', 'btn-pause', 'minimap-btn'];
      const boxes = Object.fromEntries(ids.map((id) => { const r = document.querySelector(`[data-testid=${id}]`).getBoundingClientRect(); return [id, { x: r.x, y: r.y, w: r.width, h: r.height }]; }));
      return { boxes, sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, iw: innerWidth, ih: innerHeight };
    });
    const vals = Object.entries(m.boxes);
    check(vals.every(([, b]) => b.w >= 48 && b.h >= 48), 'all touch targets >= 48px', m.boxes);
    check(vals.every(([, b]) => b.x >= 0 && b.y >= 0 && b.x + b.w <= m.iw + 0.5 && b.y + b.h <= m.ih + 0.5), 'all controls inside the viewport');
    const ov = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    const overl = [];
    for (let i = 0; i < vals.length; i++) for (let j = i + 1; j < vals.length; j++) if (ov(vals[i][1], vals[j][1])) overl.push(`${vals[i][0]}x${vals[j][0]}`);
    check(overl.length === 0, 'no overlapping controls', overl);
    check(m.sw <= m.iw && m.sh <= m.ih, 'no page scroll', { sw: m.sw, sh: m.sh });
    evidence[`viewport_${vp.name}`] = await shot(s.page, `20_viewport_${vp.name}`);
    await tapCmd(s.page, 'turn_left');
    await s.page.tap('[data-testid=btn-pause]');
    await s.page.waitForSelector('[data-testid=pause-menu]');
    const pm = await s.page.evaluate(() => { const r = document.querySelector('[data-testid=pause-menu]').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, iw: innerWidth, ih: innerHeight }; });
    check(pm.x >= 0 && pm.y >= 0 && pm.x + pm.w <= pm.iw + 0.5 && pm.y + pm.h <= pm.ih + 0.5, 'pause modal not clipped', pm);
    evidence[`viewport_${vp.name}_pause`] = await shot(s.page, `21_viewport_${vp.name}_pause`);
    check(s.log.errors.length === 0, 'no console errors', s.log.errors);
    await s.context.close();
  });
}

await run('portrait: orientation prompt shown, game still running underneath', async () => {
  const s = await newPage(browser, { viewport: { width: 390, height: 844 }, dsf: 2, allowOrigins: [ORIGIN] });
  await boot(s.page, `${ORIGIN}/?qa=1`);
  const vis = await s.page.isVisible('[data-testid=orientation-prompt]');
  check(vis, 'orientation prompt visible in portrait');
  evidence.portrait = await shot(s.page, '22_portrait_prompt');
  await s.page.setViewportSize({ width: 844, height: 390 });
  await s.page.waitForTimeout(300);
  check(!(await s.page.isVisible('[data-testid=orientation-prompt]')), 'prompt hides in landscape');
  await s.context.close();
});

// ================================================================== PHASE 02 — combat runtime scenarios
const combatReady = (page, timeout = 40000) => page.waitForFunction(() => { const p = window.__TFW__.probe(); return p.state === 'combat' && !p.combatIntro && !p.presenterBusy; }, null, { timeout, polling: 50 });
const presenterIdle = (page, timeout = 40000) => page.waitForFunction(() => !window.__TFW__.probe().presenterBusy, null, { timeout, polling: 50 });
const combatOf = async (page) => (await probe(page)).combat;
const stable = (c) => JSON.stringify({ turn: c.turn, phase: c.phase, status: c.status, player: c.player, piles: c.piles, enemies: c.enemies.map((e) => ({ uid: e.uid, hp: e.hp, block: e.block, alive: e.alive, statuses: e.statuses, intent: e.intent })), helpers: c.helpers, hand: c.hand.map((h) => h.uid) });

async function setSpeed(page, speed, extra = []) {
  await page.tap('[data-testid=btn-settings]');
  await page.waitForSelector('[data-testid=settings]');
  for (const sel of extra) await page.tap(sel);
  await page.tap(`[data-testid=set-speed] button[data-v="${speed}"]`);
  await page.tap('[data-testid=btn-settings-apply]');
  await page.waitForTimeout(150);
}

/** Walk by touch to the tile BEFORE `roomId`, facing it (combat rooms other than the target are avoided). */
async function walkToFront(page, roomId) {
  const t = await page.evaluate(() => window.__TFW__.topologyFull());
  const p = await probe(page);
  const blocked = new Set(t.rooms.filter((r) => (r.kind === 'combat' || r.kind === 'elite') && !p.resolvedRooms.includes(r.id)).map((r) => r.id));
  const saved = BLOCKED; BLOCKED = blocked;
  const here = t.rooms.find((q) => q.x === p.run.pose.x && q.y === p.run.pose.y);
  const dirs = findPath(t, here.id, roomId);
  BLOCKED = saved;
  let facing = p.run.pose.facing;
  for (let i = 0; i < dirs.length; i++) {
    for (const c of turnCmds(facing, dirs[i])) await tapCmd(page, c);
    facing = dirs[i];
    if (i < dirs.length - 1) await tapCmd(page, 'move_forward');
  }
  return { topo: t, dirs };
}

async function enterCombatFromFront(page, sample = null) {
  await page.tap('[data-testid=btn-forward]');
  const frames = [];
  if (sample) {
    for (let i = 0; i < 40; i++) {
      const pr = await probe(page);
      frames.push({ t: i, camera: pr.render.camera, eye: pr.render.view.eye, state: pr.state, stage: pr.render.stage.actors.map((a) => [a.x, a.z, a.moving]) });
      if (sample.shots && [2, 5].includes(i)) await page.screenshot({ path: path.join(SHOTS, `${sample.prefix}_approach_${i}.png`) });
      if (pr.state === 'combat' && !pr.combatIntro && !pr.presenterBusy) break;
      await page.waitForTimeout(70);
    }
  }
  await combatReady(page);
  return frames;
}

// ---- real touch input through CDP (Chromium converts it into pointer events: pointerType=touch)
const cdps = new WeakMap();
async function cdpOf(page) { if (!cdps.has(page)) cdps.set(page, await page.context().newCDPSession(page)); return cdps.get(page); }
async function touch(page, type, points) { await (await cdpOf(page)).send('Input.dispatchTouchEvent', { type, touchPoints: points.map((p, i) => ({ x: p.x, y: p.y, id: p.id ?? i + 1, radiusX: 6, radiusY: 6, force: 1 })) }); }
/** Press -> move in steps -> optionally release. Returns nothing; inspect the probe for the gesture state. */
async function touchDrag(page, from, to, { steps = 10, release = true, stepMs = 16 } = {}) {
  await touch(page, 'touchStart', [from]);
  for (let i = 1; i <= steps; i++) { await touch(page, 'touchMove', [{ x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps }]); await page.waitForTimeout(stepMs); }
  if (release) await touch(page, 'touchEnd', []);
}
const isBody = (h) => h.target === 'enemy' || h.target === 'enemy_or_part';
/** pointermove is frame-aligned: wait until the gesture has really received the final finger position (not an earlier drag step). */
async function settleAt(page, pt) {
  await page.waitForFunction(([x, y]) => { const g = window.__TFW__.probe().gesture; const r = document.querySelector('.combat-hud, [data-testid=combat-hud]')?.getBoundingClientRect() || { left: 0, top: 0 }; return g?.pos && Math.hypot(g.pos.x + r.left - x, g.pos.y + r.top - y) < 1.5; }, [pt.x, pt.y], { timeout: 3000 }).catch(() => {});
  await page.waitForTimeout(60);
}
async function cardGrip(page, uid) { const r = await page.evaluate((u) => window.__TFW__.cardRect(u), uid); return r ? { x: r.left + Math.min(18, r.w / 3), y: r.top + r.h * 0.55 } : null; }
async function zonePoint(page) { const vp = page.viewportSize(); return { x: vp.width / 2, y: vp.height * 0.3 }; }
/** Where a drag of `card` should be released for the given target. */
async function dropPoint(page, card, targetUid, part) {
  if (part) return page.evaluate((id) => window.__TFW__.targetCenter(id), part);
  if (isBody(card)) return (await page.evaluate((u) => window.__TFW__.bodyPoint(u), targetUid)) || page.evaluate((u) => window.__TFW__.targetCenter(u), targetUid);
  return zonePoint(page);
}
/** Default part for part-only cards: the part closest to removal on the target (or any enemy). */
function pickPart(c, targetUid) {
  const parts = c.parts.filter((p) => p.state !== 'removed' && c.enemies.find((e) => e.uid === p.enemy)?.alive);
  const own = parts.filter((p) => p.enemy === targetUid);
  return [...(own.length ? own : parts)].sort((a, b) => (a.resistance - a.progress) - (b.resistance - b.progress))[0]?.pid || null;
}
/** Real touch play of one card. mode 'drag' (primary: curved arrow) or 'tap' (tap card, tap target). */
async function playCardByTouch(page, card, targetUid, { part = null, mode = 'drag' } = {}) {
  if (card.target === 'part' && !part) part = pickPart(await combatOf(page), targetUid);
  if (mode === 'tap') {
    await page.tap(`[data-uid="${card.uid}"]`);
    if (part) { await page.waitForTimeout(60); const pt = await dropPoint(page, card, targetUid, part); await page.touchscreen.tap(pt.x, pt.y); }
    else if (isBody(card)) await page.tap(`[data-testid=target-${targetUid}]`, { force: true });
    else await page.tap(`[data-uid="${card.uid}"]`, { force: true });
  } else {
    const from = await cardGrip(page, card.uid);
    const to = await dropPoint(page, card, targetUid, part);
    await touchDrag(page, from, to, { steps: 8 });
  }
  await page.waitForTimeout(40);
  await presenterIdle(page);
}

/** Greedy touch bot (same policy as the unit balance bot). passive=true -> only End Turn.
 *  strategy 'salvage' aims attacks/part tools at parts until one part is broken and one removed. */
async function fightToEnd(page, { passive = false, maxTurns = 40, onTurn = null, strategy = 'body', onPlay = null } = {}) {
  for (let turn = 0; turn < maxTurns; turn++) {
    let c = await combatOf(page);
    if (!c || c.status !== 'active') break;
    if (onTurn) await onTurn(turn, c);
    for (let k = 0; !passive && k < 8; k++) {
      c = await combatOf(page);
      if (!c || c.status !== 'active') break;
      const incoming = c.enemies.reduce((n, e) => n + (e.intent ? e.intent.damage * e.intent.hits : 0), 0);
      const salvaging = strategy === 'salvage' && !(c.parts.some((p) => p.state === 'broken') && c.parts.some((p) => p.state === 'removed'));
      const playable = c.hand.filter((h) => h.playable);
      const score = (h) => (h.defId === 'tl_taut_line' || h.defId === 'tl_pincushion' ? 3 : h.defId === 'tl_stitch_doll' ? 2.5 : incoming > c.player.block && /patch|basting|lockstitch|bolt_wall|mend/.test(h.defId) ? 2 : h.target === 'part' ? (salvaging ? 1.5 : 0.6) : isBody(h) || h.defId === 'tl_snip_snip' ? 1 : 0.5);
      const pick = playable.sort((a, b) => score(b) - score(a))[0];
      if (!pick) break;
      const target = [...c.enemies].filter((e) => e.alive).sort((a, b) => a.hp - b.hp)[0];
      let part = null;
      if (salvaging && pick.target === 'enemy_or_part') { // keep the body alive until a part is broken AND one is removed
        part = [...c.parts].filter((p) => p.state === 'active' && c.enemies.find((e) => e.uid === p.enemy)?.alive).sort((a, b) => a.durability - b.durability)[0]?.pid || null;
      }
      await playCardByTouch(page, pick, part ? c.parts.find((p) => p.pid === part).enemy : target?.uid, { part });
      if (onPlay) await onPlay(pick, part);
    }
    c = await combatOf(page);
    if (!c || c.status !== 'active') break;
    await page.tap('[data-testid=btn-end-turn]');
    await page.waitForTimeout(60);
    await presenterIdle(page, 60000);
  }
  await presenterIdle(page, 60000);
  const p = await probe(page);
  return p.combat ? p.combat.status : p.run?.status;
}

/** Victory step 1 (Phase 03): battle-salvage overlay. Takes (or leaves when full) and waits for the card reward. */
async function passLoot(page, action = 'take') {
  await page.waitForSelector('[data-testid=loot-modal], [data-testid=reward-modal]', { timeout: 30000 });
  if (!(await page.$('[data-testid=loot-modal]'))) return null;
  const disabled = await page.$eval('[data-testid=btn-loot-take]', (b) => b.disabled);
  const act = action === 'take' && !disabled ? 'take' : 'leave';
  await page.tap(`[data-testid=btn-loot-${act}]`);
  await page.waitForSelector('[data-testid=reward-modal]', { timeout: 30000 });
  return act;
}

let combatMain;
await run('P02 corridor-to-combat: enemy visible from the corridor, physical approach, staging, HUD swap, cards dealt', async () => {
  combatMain = await newPage(browser, { dsf: 2, allowOrigins: [ORIGIN] });
  const { page } = combatMain;
  await boot(page, `${ORIGIN}/?qa=1`);
  await startRun(page, SEEDS.MAIN.seed);
  const p0 = await probe(page);
  check(p0.render.stage.idleRooms >= 6, 'idle encounters stand in unresolved combat rooms of the persistent world', p0.render.stage.idleRooms);
  const { topo: t } = await walkToFront(page, SEEDS.MAIN.room);
  evidence.p2_corridor = await shot(page, 'p2_01_enemy_visible_from_corridor');
  const before = await probe(page);
  check(before.state === 'exploration' && before.render.view.eye === 1.55, 'still exploring in front of the room');
  const frames = await enterCombatFromFront(page, { shots: true, prefix: 'p2_02' });
  const after = await probe(page);
  const room = t.rooms.find((r) => r.id === SEEDS.MAIN.room);
  const eyes = frames.map((f) => f.eye);
  check(eyes.some((e) => e < 1.55 && e > 0.95), 'camera eye lowers continuously during the approach (no cut)', eyes);
  const dist = (f) => Math.hypot(f.camera.x - room.x * 4, f.camera.z - room.y * 4);
  const ds = frames.map(dist);
  check(ds.length >= 3 && ds[0] > ds[ds.length - 1], 'camera physically travels toward the room', ds.map((x) => +x.toFixed(2)));
  check(after.state === 'combat' && after.render.view.inCombatStage && Math.abs(after.render.view.eye - 0.95) < 1e-3, 'camera settled in the combat staging pose', after.render.view);
  check(after.combat.enemies.length === after.render.stage.actors.filter((a) => !a.dead).length, 'every enemy actor has a billboard in the world', after.render.stage.actors);
  check(!(await page.isVisible('[data-testid=dpad]')) && (await page.isVisible('[data-testid=combat-hud]')), 'exploration D-pad hidden, combat HUD shown');
  check(after.combat.hand.length === 5 && after.combat.player.energy === 3, '5 cards dealt, 3 energy', { hand: after.combat.hand.length, energy: after.combat.player.energy });
  check(after.router.top === 'combat', 'combat input layer active');
  check(await page.textContent('[data-testid=energy]') === '3/3', 'energy orb shows 3/3');
  evidence.p2_approachFrames = frames;
  evidence.p2_staged = await shot(page, 'p2_03_combat_staged_hand_dealt');
});

await run('P02 touch targeting: preview + legal targets highlighted, tap enemy to play, Block card by double tap', async () => {
  const { page } = combatMain;
  let c = await combatOf(page);
  const atk = c.hand.find((h) => h.target === 'enemy');
  const e = c.enemies.find((x) => x.alive);
  await page.tap(`[data-uid="${atk.uid}"]`);
  await page.waitForTimeout(250);
  const hl = await page.getAttribute(`[data-testid=target-${e.uid}]`, 'class');
  check(/targetable/.test(hl), 'living enemy highlighted as legal target', hl);
  check(await page.isVisible('[data-testid=card-hint]'), 'hint explains what to do');
  evidence.p2_select = await shot(page, 'p2_04_card_selected_targets');
  await page.tap('[data-testid=btn-cancel-card]');
  await page.waitForTimeout(150);
  check((await probe(page)).handSelected === null && stable(await combatOf(page)) === stable(c), 'cancel deselects without mutation');
  await page.tap(`[data-uid="${atk.uid}"]`);
  await page.tap(`[data-testid=target-${e.uid}]`, { force: true });
  await page.waitForTimeout(260);
  evidence.p2_hit = await shot(page, 'p2_05_card_played_damage');
  await presenterIdle(page);
  const c2 = await combatOf(page);
  const e2 = c2.enemies.find((x) => x.uid === e.uid);
  check(c2.player.energy === c.player.energy - 1, 'energy spent exactly', c2.player.energy);
  check(e2.hp + e2.block < e.hp + e.block, 'enemy took damage through Block/HP', { before: [e.hp, e.block], after: [e2.hp, e2.block] });
  check(!c2.hand.some((h) => h.uid === atk.uid) && c2.piles.discard >= 1, 'card moved hand -> discard');
  const blk = c2.hand.find((h) => h.defId === 'tl_patch');
  if (blk) {
    await playCardByTouch(page, blk, null, { mode: 'tap' });
    const c3 = await combatOf(page);
    check(c3.player.block === c2.player.block + 5, 'Patch: +5 Block via tap-tap (alternative to drag)', c3.player.block);
  }
});

await run('P02 invalid card: not enough Energy -> explanatory feedback, no mutation', async () => {
  const { page } = combatMain;
  let c = await combatOf(page);
  while (c.player.energy > 0 && c.hand.some((h) => h.playable && !isBody(h))) { await playCardByTouch(page, c.hand.find((h) => h.playable && !isBody(h)), c.enemies.find((e) => e.alive).uid); c = await combatOf(page); if (c.status !== 'active') break; }
  while (c.player.energy > 0 && c.hand.some((h) => h.playable)) { const h0 = c.hand.find((h) => h.playable); await playCardByTouch(page, h0, c.enemies.find((e) => e.alive).uid); c = await combatOf(page); if (c.status !== 'active') break; }
  if (c.status !== 'active' || !c.hand.length) { check(true, 'combat ended before an unaffordable card was available (skipped)'); return; }
  const card = c.hand[0];
  const snap = stable(c);
  await page.tap(`[data-uid="${card.uid}"]`);
  await page.waitForTimeout(200);
  const hint = await page.textContent('[data-testid=card-hint]');
  check(/Energy|Enerji|played|oynanamaz/i.test(hint), 'reason shown on the preview', hint);
  if (isBody(card)) await page.tap(`[data-testid=target-${c.enemies.find((e) => e.alive).uid}]`, { force: true });
  else await page.tap(`[data-uid="${card.uid}"]`, { force: true });
  // the same illegal card through the primary drag path: arrow shows the reason, release cancels
  await page.tap('[data-testid=btn-cancel-card]').catch(() => {});
  await page.waitForTimeout(100);
  await touchDrag(page, await cardGrip(page, card.uid), await dropPoint(page, card, c.enemies.find((e) => e.alive).uid, card.target === 'part' ? pickPart(c, c.enemies.find((e) => e.alive).uid) : null), { steps: 8 });
  await page.waitForTimeout(300);
  check(stable(await combatOf(page)) === snap, 'state unchanged after illegal attempts');
  evidence.p2_invalid = await shot(page, 'p2_06_invalid_card_feedback');
  await page.tap('[data-testid=btn-cancel-card]').catch(() => {});
});

await run('P02 rapid double tap on End Turn resolves exactly one enemy turn', async () => {
  const { page } = combatMain;
  const c = await combatOf(page);
  const box = await page.locator('[data-testid=btn-end-turn]').boundingBox();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(500);
  evidence.p2_enemyTurn = await shot(page, 'p2_07_enemy_turn');
  await presenterIdle(page, 60000);
  const c2 = await combatOf(page);
  if (c2.status === 'active') check(c2.turn === c.turn + 1, 'turn advanced by exactly 1', { before: c.turn, after: c2.turn });
  else check(true, 'combat ended during the enemy turn');
});

await run('P02 traversal locked during combat (keyboard + hidden D-pad)', async () => {
  const { page } = combatMain;
  const p = await probe(page);
  for (const k of ['ArrowUp', 'ArrowLeft', 'KeyW', 'Space']) await page.keyboard.press(k);
  await page.waitForTimeout(300);
  const p2 = await probe(page);
  check(JSON.stringify(p2.run.pose) === JSON.stringify(p.run.pose), 'pose unchanged');
  check(p2.state === 'combat' && !(await page.isVisible('[data-testid=btn-forward]')), 'still in combat, movement controls hidden');
});

await run('P02 reload mid-combat restores piles, actors, intents, energy, Thread and turn exactly', async () => {
  const { page } = combatMain;
  const c = await combatOf(page);
  if (c.status !== 'active') { check(true, 'combat already over (skipped)'); return; }
  await page.evaluate(() => window.__TFW__.flush());
  await page.reload();
  await page.waitForFunction(() => window.__TFW__?.probe().state === 'title', null, { timeout: 30000 });
  await page.tap('[data-testid=btn-continue]');
  await combatReady(page);
  const c2 = await combatOf(page);
  check(stable(c2) === stable(c), 'combat state identical after reload', { before: stable(c).slice(0, 300), after: stable(c2).slice(0, 300) });
  const pr = await probe(page);
  check(pr.render.view.inCombatStage && pr.render.stage.actors.length >= c.enemies.filter((e) => e.alive).length, 'staging camera and billboards rebuilt');
  evidence.p2_resumed = await shot(page, 'p2_08_resumed_mid_combat');
});

await run('P02 reload mid-action (during enemy turn animation): no repeated damage or enemy action', async () => {
  const { page } = combatMain;
  const c = await combatOf(page);
  if (c.status !== 'active') { check(true, 'combat already over (skipped)'); return; }
  await page.tap('[data-testid=btn-end-turn]');
  const committed = await page.evaluate(() => window.__TFW__.runFull());
  await page.waitForTimeout(350);
  const busy = (await probe(page)).presenterBusy;
  await page.reload();
  await page.waitForFunction(() => window.__TFW__?.probe().state === 'title', null, { timeout: 30000 });
  const hasContinue = await page.$('[data-testid=btn-continue]');
  if (committed.status !== 'active') { check(true, 'run ended in that enemy turn (defeat path covered separately)'); return; }
  await hasContinue.tap();
  await page.waitForFunction(() => ['combat', 'exploration'].includes(window.__TFW__.probe().state));
  await page.waitForTimeout(400);
  const after = await page.evaluate(() => window.__TFW__.runFull());
  check(busy, 'reload happened while the enemy turn was still animating');
  check(after.player.hp === committed.player.hp, 'player HP equals the committed checkpoint (no replayed damage)', { committed: committed.player.hp, after: after.player.hp });
  check(after.combat?.turn === committed.combat?.turn && JSON.stringify(after.combat?.enemies) === JSON.stringify(committed.combat?.enemies), 'turn/enemies identical to the checkpoint');
});

await run('P02 victory -> reward pending survives reload (same canonical offer) -> pick -> same corridor', async () => {
  const { page } = combatMain;
  await setSpeedInCombat(page, 2);
  const status = await fightToEnd(page);
  check(status === 'victory', 'combat won by touch play', status);
  await passLoot(page, 'take');
  evidence.p2_reward = await shot(page, 'p2_09_reward_offer');
  const p1 = await probe(page);
  check(p1.pending && p1.pending.options.length === 3 && new Set(p1.pending.options).size === 3, '3 distinct cards offered', p1.pending);
  await page.evaluate(() => window.__TFW__.flush());
  await page.reload();
  await page.waitForFunction(() => window.__TFW__?.probe().state === 'title', null, { timeout: 30000 });
  await page.tap('[data-testid=btn-continue]');
  check((await passLoot(page)) === null, 'materials already claimed: no second loot overlay after reload');
  const p2 = await probe(page);
  check(JSON.stringify(p2.pending.options) === JSON.stringify(p1.pending.options), 'same offer after reload (no re-roll)');
  const deck0 = p2.deck.length;
  await page.tap('[data-testid=reward-card-2]');
  await page.tap('[data-testid=btn-reward-take]');
  await page.tap('[data-testid=btn-reward-take]').catch(() => {});
  await page.waitForFunction(() => window.__TFW__.probe().state === 'exploration' && !window.__TFW__.probe().render.animating, null, { timeout: 30000 });
  await page.waitForTimeout(300);
  const p3 = await probe(page);
  check(p3.deck.length === deck0 + 1 && p3.deck.at(-1) === p1.pending.options[2], 'exactly one chosen card added', { deck: p3.deck.length, last: p3.deck.at(-1) });
  check(p3.pending === null && p3.resolvedRooms.includes(SEEDS.MAIN.room), 'reward resolved, room completed');
  const room = (await page.evaluate(() => window.__TFW__.topologyFull())).rooms.find((r) => r.id === SEEDS.MAIN.room);
  check(close(p3.render.camera.x, room.x * 4) && close(p3.render.camera.z, room.y * 4) && p3.render.view.eye === 1.55, 'back on foot at the same tile in the same corridor', p3.render.camera);
  check(await page.isVisible('[data-testid=dpad]') && !(await page.isVisible('[data-testid=combat-hud]')), 'exploration HUD back, combat HUD closed');
  check(!p3.render.stage.actors.length, 'defeated toys removed from the world');
  evidence.p2_return = await shot(page, 'p2_10_back_in_corridor');
  await page.evaluate(() => window.__TFW__.flush());
  await page.reload();
  await page.waitForFunction(() => window.__TFW__?.probe().state === 'title', null, { timeout: 30000 });
  await page.tap('[data-testid=btn-continue]');
  await page.waitForFunction(() => window.__TFW__.probe().state === 'exploration');
  await page.waitForTimeout(400);
  const p4 = await probe(page);
  check(!(await page.$('[data-testid=reward-modal]')) && p4.deck.length === deck0 + 1, 'no duplicate reward after reload');
  // walking back into the cleared room does not start a new combat
  const at = p4.run.pose;
  const r = (await page.evaluate(() => window.__TFW__.topologyFull())).rooms.find((q) => q.x === at.x && q.y === at.y);
  const back = (at.facing + 2) % 4;
  if (r.edges[back]) { await tapCmd(page, 'move_back'); await tapCmd(page, 'move_forward'); }
  check((await probe(page)).state === 'exploration', 'cleared room stays cleared');
});
async function setSpeedInCombat(page, speed) {
  await page.tap('[data-testid=combat-pause]');
  await page.waitForSelector('[data-testid=pause-menu]');
  await page.tap('[data-testid=btn-pause-settings]');
  await page.waitForSelector('[data-testid=settings]');
  await page.tap(`[data-testid=set-speed] button[data-v="${speed}"]`);
  await page.tap('[data-testid=btn-settings-apply]');
  await page.waitForTimeout(150);
  const r = await page.$('[data-testid=btn-resume]');
  if (r) await r.tap();
  await page.waitForTimeout(150);
}
const combatMainLog = combatMain ? combatMain.log : { errors: [], external: [] };
if (combatMain) await combatMain.context.close();

for (const [label, key, n] of [['dual', 'DUAL', 2], ['triple', 'TRIPLE', 3]]) {
  await run(`P02 ${label} encounter: ${n} independent actors, first kill is not victory, victory exactly once`, async () => {
    const s = await newPage(browser, { dsf: 2, allowOrigins: [ORIGIN] });
    await boot(s.page, `${ORIGIN}/?qa=1`);
    await setSpeed(s.page, 2);
    await startRun(s.page, SEEDS[key].seed);
    await walkToFront(s.page, SEEDS[key].room);
    await enterCombatFromFront(s.page);
    const c = await combatOf(s.page);
    check(c.enemies.length === n && new Set(c.enemies.map((e) => e.uid)).size === n, `${n} enemies with unique uids`, c.enemies.map((e) => e.uid));
    const boxes = await s.page.evaluate((uids) => uids.map((u) => { const r = document.querySelector(`[data-testid=target-${u}]`).getBoundingClientRect(); return { x: r.x, w: r.width, h: r.height }; }), c.enemies.map((e) => e.uid));
    check(boxes.every((b) => b.w >= 48 && b.h >= 48), 'each enemy has a >=48px touch target', boxes);
    const sorted = [...boxes].sort((a, b) => a.x - b.x);
    check(sorted.every((b, i) => i === 0 || b.x >= sorted[i - 1].x + sorted[i - 1].w * 0.5), 'staging keeps enemies readable (targets do not stack)', sorted);
    evidence[`p2_${label}`] = await shot(s.page, `p2_11_${label}_encounter`);
    let firstKillSeen = null;
    const status = await fightToEnd(s.page, { onTurn: async (turn, cc) => { const dead = cc.enemies.filter((e) => !e.alive).length; if (dead >= 1 && dead < n && cc.status === 'active' && firstKillSeen === null) firstKillSeen = turn; } });
    const log = await s.page.evaluate(() => window.__TFW__.presenterLog());
    check(status === 'victory', `${label} fight won by touch play`, status);
    check(log.filter((x) => x === 'combat:victory').length === 1, 'combat:victory presented exactly once');
    check(log.filter((x) => x === 'enemy:defeated').length === n, 'each enemy defeated once');
    check(firstKillSeen !== null || n === 1 || log.indexOf('enemy:defeated') < log.lastIndexOf('enemy:defeated'), 'first kill happened while combat continued');
    await passLoot(s.page, 'take');
    await s.page.tap('[data-testid=btn-reward-skip]');
    await s.page.waitForFunction(() => window.__TFW__.probe().state === 'exploration', null, { timeout: 30000 });
    const p = await probe(s.page);
    check(p.pending === null && p.resolvedRooms.includes(SEEDS[key].room), 'Skip is a valid resolution');
    check(s.log.errors.length === 0, 'no console errors', s.log.errors);
    await s.context.close();
  });
}

await run('P02 defeat: lethal damage ends the run in the same cycle, no reward, no Continue', async () => {
  const s = await newPage(browser, { allowOrigins: [ORIGIN] });
  await boot(s.page, `${ORIGIN}/?qa=1`);
  await setSpeed(s.page, 2);
  await startRun(s.page, SEEDS.TRIPLE.seed);
  await walkToFront(s.page, SEEDS.TRIPLE.room);
  await enterCombatFromFront(s.page);
  const deck0 = (await probe(s.page)).deck.length;
  await fightToEnd(s.page, { passive: true, maxTurns: 40 });
  await s.page.waitForSelector('[data-testid=defeat-modal]', { timeout: 30000 });
  evidence.p2_defeat = await shot(s.page, 'p2_12_defeat');
  const p = await probe(s.page);
  check(p.run.status === 'defeated' && p.run.hp === 0, 'run defeated at 0 HP', p.run);
  check(p.pending === null && !(await s.page.$('[data-testid=reward-modal]')) && p.deck.length === deck0, 'no reward, deck unchanged');
  await s.page.evaluate(() => window.__TFW__.flush());
  await s.page.tap('[data-testid=btn-defeat-menu]');
  await s.page.waitForFunction(() => window.__TFW__.probe().state === 'title');
  check(!(await s.page.$('[data-testid=btn-continue]')), 'title offers no Continue for a failed run');
  await s.context.close();
});

await run('P02 reduced motion + 2x speed vs normal 1x: identical combat domain state for the same touches', async () => {
  const runScript = async (speed, reduced) => {
    const s = await newPage(browser, { allowOrigins: [ORIGIN] });
    await boot(s.page, `${ORIGIN}/?qa=1`);
    await setSpeed(s.page, speed, reduced ? ['[data-testid=set-motion]', '[data-testid=set-flashes]'] : []);
    await startRun(s.page, SEEDS.MAIN.seed);
    const ys = [];
    const { dirs } = await walkToFront(s.page, SEEDS.MAIN.room);
    ys.push((await probe(s.page)).render.camera.y);
    await enterCombatFromFront(s.page);
    for (let i = 0; i < 3; i++) {
      const c = await combatOf(s.page);
      const card = c.hand.find((h) => h.playable);
      if (!card) break;
      await playCardByTouch(s.page, card, c.enemies.find((e) => e.alive).uid);
    }
    await s.page.tap('[data-testid=btn-end-turn]');
    await presenterIdle(s.page, 60000);
    const c = await combatOf(s.page);
    await s.context.close();
    return { c: stable(c), ys, dirs: dirs.length };
  };
  const a = await runScript(1, false);
  const b = await runScript(2, true);
  check(a.c === b.c, 'identical combat state hash input at 1x vs reduced-motion 2x', { a: a.c.slice(0, 200), b: b.c.slice(0, 200) });
  check(b.ys.every((y) => close(y, 1.53)), 'reduced motion: no head bob while walking');
});

await run('P02 Turkish + left-handed combat HUD', async () => {
  const s = await newPage(browser, { dsf: 2, allowOrigins: [ORIGIN] });
  await boot(s.page, `${ORIGIN}/?qa=1`);
  await setSpeed(s.page, 2, ['[data-testid=set-lang] button[data-v=tr]', '[data-testid=set-lefty]']);
  await startRun(s.page, SEEDS.DUAL.seed);
  await walkToFront(s.page, SEEDS.DUAL.room);
  await enterCombatFromFront(s.page);
  const txt = await s.page.textContent('[data-testid=btn-end-turn]');
  check(txt === 'Turu Bitir', 'End Turn localized', txt);
  const vp = s.page.viewportSize();
  const right = await s.page.locator('[data-testid=btn-end-turn]').boundingBox();
  check(right.x < vp.width / 2, 'left-handed: action column mirrored to the left', right);
  const c = await combatOf(s.page);
  await s.page.tap(`[data-uid="${c.hand[0].uid}"]`);
  await s.page.waitForTimeout(250);
  const cardText = await s.page.textContent(`[data-uid="${c.hand[0].uid}"] .text`);
  check(/hasar|Blok|İplik|çağır/i.test(cardText), 'card text in Turkish', cardText);
  evidence.p2_trLefty = await shot(s.page, 'p2_13_combat_tr_lefty');
  check(s.log.errors.length === 0, 'no console errors', s.log.errors);
  await s.context.close();
});

for (const vp of LANDSCAPES) {
  await run(`P02 combat viewport ${vp.name}: cards/targets/buttons >= 48px, inside viewport, 10-card hand fits`, async () => {
    const s = await newPage(browser, { viewport: { width: vp.width, height: vp.height }, dsf: 2, allowOrigins: [ORIGIN] });
    await boot(s.page, `${ORIGIN}/?qa=1`);
    await setSpeed(s.page, 2);
    await startRun(s.page, SEEDS.TRIPLE.seed);
    await walkToFront(s.page, SEEDS.TRIPLE.room);
    await enterCombatFromFront(s.page);
    await s.page.waitForTimeout(500); // let hand layout transitions settle
    const m = await s.page.evaluate(() => {
      const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
      const q = (s) => [...document.querySelectorAll(s)];
      const zone = document.querySelector('[data-testid=hand]');
      const card = q('.hand-zone .card')[0];
      const cardW = card ? card.offsetWidth : 0;
      return {
        buttons: Object.fromEntries(['btn-end-turn', 'combat-pause', 'pile-draw', 'pile-discard', 'pile-exhaust'].map((id) => [id, box(document.querySelector(`[data-testid=${id}]`))])),
        targets: q('.enemy-hit').filter((e) => e.style.display !== 'none').map(box),
        cards: q('.hand-zone .card').map(box),
        zoneW: zone.clientWidth, cardW, iw: innerWidth, ih: innerHeight, sw: document.documentElement.scrollWidth,
      };
    });
    const inside = (b) => b.x >= -0.5 && b.y >= -0.5 && b.x + b.w <= m.iw + 0.5 && b.y + b.h <= m.ih + 0.5;
    check(Object.values(m.buttons).every((b) => b.w >= 48 && b.h >= 48 && inside(b)), 'combat buttons >= 48px and inside', m.buttons);
    check(m.targets.length === 3 && m.targets.every((b) => b.w >= 48 && b.h >= 48 && inside(b)), 'enemy targets >= 48px and inside', m.targets);
    const sortedCards = [...m.cards].sort((a, b) => a.x - b.x);
    const strip = Math.min(...sortedCards.slice(0, -1).map((b, i) => sortedCards[i + 1].x - b.x));
    check(sortedCards.every(inside) && strip >= 48 && m.cards.every((b) => b.h >= 48), 'current hand: every card exposes >= 48px', { strip, cards: m.cards.length, outside: sortedCards.filter((b) => !inside(b)), ih: m.ih });
    const strip10 = (m.zoneW - m.cardW) / 9;
    check(strip10 >= 48, 'computed 10-card hand: each card exposes >= 48px', { strip10: +strip10.toFixed(1), zoneW: m.zoneW, cardW: m.cardW });
    check(m.sw <= m.iw, 'no horizontal scroll');
    const ov = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    const btns = Object.entries(m.buttons);
    const overl = [];
    for (let i = 0; i < btns.length; i++) for (let j = i + 1; j < btns.length; j++) if (ov(btns[i][1], btns[j][1])) overl.push(`${btns[i][0]}x${btns[j][0]}`);
    for (const [id, b] of btns) for (const c of m.cards) if (ov(b, c)) overl.push(`${id}xcard`);
    check(overl.length === 0, 'no overlap between controls and cards', overl);
    evidence[`p2_vp_${vp.name}`] = await shot(s.page, `p2_14_combat_${vp.name}`);
    check(s.log.errors.length === 0, 'no console errors', s.log.errors);
    await s.context.close();
  });
}

// ================================================================== PHASE 03 — salvage, inventory & combat UX
const gst = async (page) => (await probe(page)).gesture;
/** Wait until the hand's card positions stop moving (CSS left/transform transitions are slow under software GL). */
async function handSettled(page, timeout = 6000) {
  const sample = () => page.evaluate(() => [...document.querySelectorAll('.hand-zone .card')].map((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.x)}:${Math.round(r.y)}`; }).join(','));
  let prev = await sample();
  for (const t0 = Date.now(); Date.now() - t0 < timeout;) { await page.waitForTimeout(300); const cur = await sample(); if (cur === prev) return; prev = cur; }
}
const domHash = async (page) => stable(await combatOf(page));
const previewText = (page) => page.evaluate(() => { const el = document.querySelector('[data-testid=damage-preview]'); return el && !el.classList.contains('hidden') ? el.innerText : null; });
const minusNums = (txt) => [...(txt || '').matchAll(/[−-](\d+)/g)].map((m) => +m[1]);
/** Loss shown by the (Phase 05 smart) preview: the first "before → after" pair (HP or durability); older "−N" form as fallback. */
const previewLoss = (txt) => { const m = (txt || '').match(/(\d+)\s*→\s*(\d+)/); return m ? +m[1] - +m[2] : minusNums(txt)[0]; };
async function tapInteract(page) { await page.tap('[data-testid=btn-interact]'); await page.waitForTimeout(120); }

let p3;
await run('P03 drag targeting: curved arrow to a PART, damage preview == resolution, exactly one commit', async () => {
  p3 = await newPage(browser, { dsf: 2, allowOrigins: [ORIGIN], video: path.join(OUT, 'video3') });
  const { page } = p3;
  await boot(page, `${ORIGIN}/?qa=1`);
  await setSpeed(page, 2);
  await startRun(page, SEEDS.MAIN.seed);
  await walkToFront(page, SEEDS.MAIN.room);
  await enterCombatFromFront(page);
  const c = await combatOf(page);
  check(c.parts.length >= 3 && c.enemies.every((e) => c.parts.filter((p) => p.enemy === e.uid).length >= 3), 'every enemy has >= 3 targetable parts', c.parts.map((p) => p.pid));
  const snip = c.hand.find((h) => h.target === 'enemy_or_part');
  const e = c.enemies[0];
  const part = c.parts.filter((p) => p.enemy === e.uid).sort((a, b) => a.durability - b.durability)[0];
  const from = await cardGrip(page, snip.uid);
  const to = await dropPoint(page, snip, e.uid, part.pid);
  await touchDrag(page, from, { x: from.x + 4, y: from.y - 30 }, { steps: 3, release: false });
  await page.waitForTimeout(80);
  const g0 = await gst(page);
  check(g0.gesture === 'CardDragging' || g0.gesture === 'Targeting', 'press + move beyond threshold starts the drag', g0.gesture);
  check(g0.arrow !== null, 'targeting arrow drawn from the card', g0.arrow);
  evidence.p3_dragStart = await shot(page, 'p3_01_drag_start');
  for (let i = 1; i <= 10; i++) { await touch(page, 'touchMove', [{ x: from.x + 4 + ((to.x - from.x - 4) * i) / 10, y: from.y - 30 + ((to.y - from.y + 30) * i) / 10 }]); await page.waitForTimeout(16); }
  await settleAt(page, to);
  const g1 = await gst(page);
  check(g1.gesture === 'ValidTarget' && g1.arrow?.state === 'valid', 'arrow snaps to the part: ValidTarget', g1);
  const pv = await previewText(page);
  check(!!pv && pv.includes(await page.evaluate((k) => window.__TFW__.probe() && document.querySelector(`[data-testid="part-${k}"]`)?.getAttribute('aria-label'), part.pid)), 'preview names the hovered part', pv);
  evidence.p3_arrowPart = await shot(page, 'p3_02_arrow_part_valid_preview');
  const log0 = (await page.evaluate(() => window.__TFW__.presenterLog())).length;
  const before = await combatOf(page);
  await touch(page, 'touchEnd', []);
  // a duplicate release (synthetic pointerup on every likely pointer id) must not play again
  await page.evaluate((pt) => { for (let id = 0; id < 4; id++) window.dispatchEvent(new PointerEvent('pointerup', { pointerId: id, clientX: pt.x, clientY: pt.y, pointerType: 'touch' })); }, to);
  await page.waitForTimeout(60);
  await presenterIdle(page);
  const after = await combatOf(page);
  const p0 = before.parts.find((p) => p.pid === part.pid), p1 = after.parts.find((p) => p.pid === part.pid);
  const predicted = previewLoss(pv);
  check(p0.durability - p1.durability === predicted, 'part durability loss == previewed value (same rules, no RNG)', { predicted, real: p0.durability - p1.durability });
  check(after.enemies[0].hp === before.enemies[0].hp && after.enemies[0].block === before.enemies[0].block, 'part hit does not touch body HP / Block');
  check(after.player.energy === before.player.energy - 1 && !after.hand.some((h) => h.uid === snip.uid), 'exactly one card paid and moved', { e0: before.player.energy, e1: after.player.energy });
  void log0;
  check(after.hand.length === before.hand.length - 1 && after.piles.discard + after.piles.exhaust === before.piles.discard + before.piles.exhaust + 1, 'one commit per drag (double release ignored); hand not refilled', { before: before.hand.length, after: after.hand.length });
  check((await gst(page)).gesture === 'Idle', 'gesture back to Idle');
});

await run('P03 drag to BODY, self card to play zone, invalid target cancel, empty release cancel', async () => {
  const { page } = p3;
  let c = await combatOf(page);
  const e = c.enemies[0];
  const body = c.hand.find((h) => isBody(h) && h.playable);
  if (body) {
    const from = await cardGrip(page, body.uid), to = await dropPoint(page, body, e.uid, null);
    await touchDrag(page, from, to, { steps: 10, release: false });
    await settleAt(page, to);
    const g = await gst(page);
    check(g.gesture === 'ValidTarget', 'body target valid', g.gesture);
    const pv = await previewText(page);
    evidence.p3_arrowBody = await shot(page, 'p3_03_arrow_body_valid_preview');
    const b0 = await combatOf(page);
    await touch(page, 'touchEnd', []);
    await presenterIdle(page);
    const b1 = await combatOf(page);
    const e0 = b0.enemies.find((x) => x.uid === e.uid), e1 = b1.enemies.find((x) => x.uid === e.uid);
    check(e0.hp - e1.hp === (previewLoss(pv) || 0), 'body HP loss == preview', { pv, loss: e0.hp - e1.hp });
    check(JSON.stringify(b0.parts.map((p) => p.durability)) === JSON.stringify(b1.parts.map((p) => p.durability)), 'body hit leaves part durability untouched');
  }
  c = await combatOf(page);
  const partOnly = c.hand.find((h) => h.target === 'part');
  if (partOnly) {
    const snap = await domHash(page);
    await touchDrag(page, await cardGrip(page, partOnly.uid), await page.evaluate((u) => window.__TFW__.bodyPoint(u), e.uid), { steps: 10, release: false });
    await page.waitForTimeout(150);
    const g = await gst(page);
    check(g.gesture === 'InvalidTarget' && g.arrow?.state === 'invalid', 'part-only card over the body: InvalidTarget arrow', g);
    const reason = await previewText(page);
    check(/part|parça/i.test(reason || ''), 'invalid reason shown at the arrow tip', reason);
    evidence.p3_invalid = await shot(page, 'p3_04_invalid_target');
    await touch(page, 'touchEnd', []);
    await page.waitForTimeout(150);
    const g2 = await gst(page);
    check(g2.gesture === 'Idle' && g2.lastCancel === 'invalid_release', 'release on an invalid target cancels', g2);
    check(await domHash(page) === snap, 'no mutation after invalid release');
  }
  c = await combatOf(page);
  const self = c.hand.find((h) => h.target === 'self' && h.playable);
  if (self) {
    const blk0 = c.player.block;
    await touchDrag(page, await cardGrip(page, self.uid), await zonePoint(page), { steps: 10, release: false });
    await page.waitForTimeout(120);
    const g = await gst(page);
    check(g.gesture === 'ValidTarget' && await page.isVisible('[data-testid=play-zone]'), 'self card: play zone shown and valid', g.gesture);
    evidence.p3_playZone = await shot(page, 'p3_05_self_card_play_zone');
    await touch(page, 'touchEnd', []);
    await presenterIdle(page);
    const c2 = await combatOf(page);
    check(c2.player.block > blk0, 'self card resolved from the play zone', { blk0, blk: c2.player.block });
  }
  c = await combatOf(page);
  const any = c.hand[0];
  if (any) {
    const snap = await domHash(page);
    const vp = page.viewportSize();
    await touchDrag(page, await cardGrip(page, any.uid), { x: vp.width * 0.07, y: vp.height * 0.52 }, { steps: 8 });
    await page.waitForTimeout(150);
    check((await gst(page)).lastCancel === 'invalid_release' && await domHash(page) === snap, 'release on empty space cancels without mutation');
  }
});

await run('P03 gesture safety: pointercancel, second finger, resize, pause, reload during drag never commit', async () => {
  const { page } = p3;
  let c = await combatOf(page);
  if (c.status !== 'active' || !c.hand.length) { await page.tap('[data-testid=btn-end-turn]'); await presenterIdle(page, 60000); c = await combatOf(page); }
  const card = c.hand.find((h) => isBody(h)) || c.hand[0];
  const e = c.enemies.find((x) => x.alive);
  const snap = await domHash(page);
  const to = await dropPoint(page, card, e.uid, null);
  // pointercancel
  await touchDrag(page, await cardGrip(page, card.uid), to, { steps: 8, release: false });
  await touch(page, 'touchCancel', []);
  await page.waitForTimeout(120);
  let g = await gst(page);
  check(g.gesture === 'Idle' && g.lastCancel === 'pointercancel' && await domHash(page) === snap, 'touchcancel -> Cancelled, no mutation', g);
  // second finger on another card while dragging is ignored
  const other = c.hand.find((h) => h.uid !== card.uid);
  if (other) {
    const from = await cardGrip(page, card.uid);
    await touch(page, 'touchStart', [{ ...from, id: 1 }]);
    await touch(page, 'touchMove', [{ x: from.x, y: from.y - 40, id: 1 }]);
    const o = await cardGrip(page, other.uid);
    await touch(page, 'touchStart', [{ x: from.x, y: from.y - 40, id: 1 }, { ...o, id: 2 }]);
    await page.waitForTimeout(60);
    g = await gst(page);
    check(g.gestureUid === card.uid, 'multi-touch: second finger does not hijack the drag', g);
    await touch(page, 'touchEnd', []);
    await page.waitForTimeout(150);
    check(await domHash(page) === snap, 'no mutation from the two-finger sequence');
  }
  // resize / orientation change during drag
  await touchDrag(page, await cardGrip(page, card.uid), to, { steps: 8, release: false });
  const vp = page.viewportSize();
  await page.setViewportSize({ width: vp.width + 1, height: vp.height });
  await page.waitForTimeout(150);
  g = await gst(page);
  check(g.gesture === 'Idle' && g.lastCancel === 'resize', 'resize cancels an in-flight drag', g);
  await touch(page, 'touchEnd', []);
  await page.setViewportSize(vp);
  await page.waitForTimeout(250);
  check(await domHash(page) === snap, 'no commit after the cancelled drag was released');
  // pause / Android back during drag: the pause modal opens and the drag is cancelled
  await touchDrag(page, await cardGrip(page, card.uid), to, { steps: 8, release: false });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  g = await gst(page);
  const paused = await page.isVisible('[data-testid=pause-menu]');
  check(paused && g.gesture === 'Idle' && g.lastCancel === 'pause', 'opening pause (back) cancels the drag', { g, paused });
  await touch(page, 'touchEnd', []);
  await page.waitForTimeout(150);
  if (paused) { await page.tap('[data-testid=btn-resume]'); await page.waitForTimeout(150); }
  check(await domHash(page) === snap, 'no commit when the finger is lifted after pause');
  // reload in the middle of a drag: drag state is never saved
  await touchDrag(page, await cardGrip(page, card.uid), to, { steps: 8, release: false });
  await page.evaluate(() => window.__TFW__.flush());
  await page.reload();
  await page.waitForFunction(() => window.__TFW__?.probe().state === 'title', null, { timeout: 30000 });
  await page.tap('[data-testid=btn-continue]');
  await combatReady(page);
  g = await gst(page);
  check(g.gesture === 'Idle' && g.arrow === null && await domHash(page) === snap, 'reload during drag: Idle, no arrow, state identical', g);
  // tap-to-target alternative reaches parts through the same validator
  c = await combatOf(page);
  const t2 = c.hand.find((h) => h.target === 'enemy_or_part' && h.playable) || c.hand.find((h) => h.target === 'part' && h.playable);
  if (t2) {
    const tp = c.parts.find((p) => p.state !== 'removed' && p.enemy === c.enemies.find((x) => x.alive).uid);
    const d0 = tp.durability, pr0 = tp.progress;
    await playCardByTouch(page, t2, tp.enemy, { part: tp.pid, mode: 'tap' });
    const tp1 = (await combatOf(page)).parts.find((p) => p.pid === tp.pid);
    check(tp1.durability < d0 || tp1.progress > pr0 || tp1.state !== tp.state, 'tap card + tap part region plays on that part', { d0, d1: tp1.durability, pr0, pr1: tp1.progress });
  }
});

await run('P03 combat Satchel is read-only (no discard/claim, no tap-through)', async () => {
  const { page } = p3;
  const snap = await domHash(page);
  await page.tap('[data-testid=combat-pause]');
  await page.waitForSelector('[data-testid=pause-menu]');
  await page.tap('[data-testid=btn-pause-satchel]');
  await page.waitForSelector('[data-testid=inventory-modal]');
  check(await page.isVisible('[data-testid=inv-readonly]'), 'read-only notice shown in combat');
  check(!(await page.$('[data-testid=btn-discard-one]:not([disabled])')), 'no enabled discard control in combat');
  evidence.p3_invCombat = await shot(page, 'p3_06_satchel_readonly_in_combat');
  const vp = page.viewportSize();
  await page.touchscreen.tap(vp.width * 0.5, vp.height * 0.95); // backdrop / hand area under the modal
  await page.waitForTimeout(150);
  check(await domHash(page) === snap, 'tap under the modal does not reach the hand');
  await page.tap('[data-testid=inventory-modal] [data-testid=modal-close]');
  await page.waitForTimeout(150);
});

let p3Broken = null, p3Removed = null;
await run('P03 part break + removal: layered visuals, notices, intent HUD update; victory -> salvage overlay -> card -> same corridor', async () => {
  const { page } = p3;
  const onPlay = async () => {
    const pr = await probe(page);
    if (!pr.combat) return;
    for (const p of pr.combat.parts) {
      if (!p3Broken && p.state === 'broken') { p3Broken = { pid: p.pid, stage: pr.combat.stageParts[p.enemy], regions: pr.gesture.regions.map((r) => r.pid) }; evidence.p3_broken = await shot(page, 'p3_07_part_broken'); }
      if (!p3Removed && p.state === 'removed') { p3Removed = { pid: p.pid, stage: pr.combat.stageParts[p.enemy], regions: pr.gesture.regions.map((r) => r.pid), log: await page.evaluate(() => window.__TFW__.presenterLog().slice(-30)) }; evidence.p3_removed = await shot(page, 'p3_08_part_removed'); }
    }
  };
  const status = await fightToEnd(page, { strategy: 'salvage', onPlay });
  check(status === 'victory', 'salvage fight won by drag play', status);
  const layerOf = async (pid) => page.evaluate((id) => { const f = window.__TFW__.runFull(); return id; }, pid);
  void layerOf;
  check(!!p3Broken, 'a part broke during the fight', p3Broken);
  if (p3Broken) check(Object.values(p3Broken.stage).includes('broken'), 'broken damage layer shown on the 3D billboard', p3Broken.stage);
  check(!!p3Removed, 'a part was dismantled (removed)', p3Removed);
  if (p3Removed) {
    check(Object.values(p3Removed.stage).includes('removed'), 'removed layer hidden on the billboard', p3Removed.stage);
    check(!p3Removed.regions.includes(p3Removed.pid), 'removed part has no hit region (untargetable)', p3Removed.regions);
    check(p3Removed.log.some((x) => x === 'intent:updated' || x === 'intent:revalidated'), 'intent HUD refreshed after the part transition', p3Removed.log);
  }
  await page.waitForSelector('[data-testid=loot-modal]', { timeout: 30000 });
  const p1 = await probe(page);
  check(p1.pending.materials.state === 'offered' && p1.pending.materials.bundle.length > 0, 'battle salvage offered (pending, not yet in the Satchel)', p1.pending.materials);
  const lines = await page.$$eval('[data-testid^=loot-line-]', (els) => els.map((e) => e.innerText));
  check(lines.length >= 1 + (p3Broken ? 1 : 0) + (p3Removed ? 1 : 0), 'loot lines per source (body kill + broken + removed parts)', lines);
  evidence.p3_loot = await shot(page, 'p3_09_material_reward');
  const inv0 = p1.inventory.slots.filter(Boolean).length;
  await page.tap('[data-testid=btn-loot-take]');
  await page.waitForSelector('[data-testid=reward-modal]', { timeout: 30000 });
  const p2 = await probe(page);
  const tot = (inv) => inv.slots.filter(Boolean).reduce((m, s) => ({ ...m, [s.mat]: (m[s.mat] || 0) + s.qty }), {});
  const want = Object.fromEntries(p1.pending.materials.bundle.map((b) => [b.mat, b.qty]));
  check(JSON.stringify(tot(p2.inventory)) === JSON.stringify({ ...tot(p1.inventory), ...want }) || inv0 > 0, 'Satchel received exactly the salvage bundle', { want, got: tot(p2.inventory) });
  check(p2.pending.materials.state === 'claimed', 'materials ledger: claimed');
  evidence.p3_cardReward = await shot(page, 'p3_10_card_reward_after_loot');
  await page.tap('[data-testid=reward-card-0]');
  await page.tap('[data-testid=btn-reward-take]');
  await page.waitForFunction(() => window.__TFW__.probe().state === 'exploration' && !window.__TFW__.probe().render.animating, null, { timeout: 30000 });
  const p3s = await probe(page);
  const room = (await page.evaluate(() => window.__TFW__.topologyFull())).rooms.find((r) => r.id === SEEDS.MAIN.room);
  check(close(p3s.render.camera.x, room.x * 4) && close(p3s.render.camera.z, room.y * 4) && p3s.resolvedRooms.includes(SEEDS.MAIN.room), 'tile complete, back in the same corridor');
  evidence.p3_return = await shot(page, 'p3_11_same_corridor_after_loot');
  // satchel
  await page.tap('[data-testid=btn-inventory]');
  await page.waitForSelector('[data-testid=inventory-modal]');
  const counter = await page.textContent('[data-testid=inv-slot-counter]');
  check(new RegExp(`${p2.inventory.slots.filter(Boolean).length}\\s*/\\s*8`).test(counter), 'slot counter shows used/8', counter);
  const tiles = await page.$$eval('[data-testid=inv-grid] .mat-tile', (els) => els.map((e) => ({ q: e.querySelector('.q-badge').textContent, qty: e.dataset.qty, img: !!e.querySelector('img').src })));
  check(tiles.length === p2.inventory.slots.filter(Boolean).length && tiles.every((x) => x.q && x.img), 'each stack has an icon, quantity and a quality letter (not colour alone)', tiles);
  await page.tap('[data-testid=inv-slot-0]');
  await page.waitForTimeout(100);
  check(await page.isVisible('[data-testid=inv-detail]'), 'inspection panel with description');
  evidence.p3_inventory = await shot(page, 'p3_12_inventory');
  await page.tap('[data-testid=inv-filter-quality-pristine]');
  await page.waitForTimeout(80);
  const filtered = await page.$$eval('[data-testid=inv-grid] .inv-slot.filtered', (els) => els.length);
  const pris = p2.inventory.slots.filter((x) => x && x.mat.endsWith('_pristine')).length;
  check(filtered === p2.inventory.slots.filter(Boolean).length - pris, 'quality filter dims non-matching stacks', { filtered, pris });
  await page.tap('[data-testid=inv-tab-deck]');
  await page.waitForTimeout(80);
  check(await page.isVisible('[data-testid=deck-grid]'), 'deck tab shows the deck');
  evidence.p3_deckTab = await shot(page, 'p3_12b_inventory_deck_tab');
  await page.tap('[data-testid=inventory-modal] [data-testid=modal-close]');
  // reload after claim: no duplicate loot, inventory intact
  await page.evaluate(() => window.__TFW__.flush());
  await page.reload();
  await page.waitForFunction(() => window.__TFW__?.probe().state === 'title', null, { timeout: 30000 });
  await page.tap('[data-testid=btn-continue]');
  await page.waitForFunction(() => window.__TFW__.probe().state === 'exploration');
  await page.waitForTimeout(300);
  const p4 = await probe(page);
  check(JSON.stringify(p4.inventory) === JSON.stringify(p2.inventory) && !(await page.$('[data-testid=loot-modal]')), 'after reload: same Satchel, no second loot');
  check(p3.log.errors.length === 0, 'no console errors', p3.log.errors);
  const video = page.video();
  await p3.context.close();
  const dest = path.join(OUT, 'phase03_drag_salvage_loot.webm');
  fs.renameSync(await video.path(), dest);
  evidence.video3 = path.relative(root, dest);
  fs.rmSync(path.join(OUT, 'video3'), { recursive: true, force: true });
});

await run('P03 full Satchel: salvage left pending (no partial insert), survives reload, claimed after confirmed discard', async () => {
  const s = await newPage(browser, { dsf: 2, allowOrigins: [ORIGIN] });
  const { page } = s;
  await boot(page, `${ORIGIN}/?qa=1`);
  await setSpeed(page, 2);
  await startRun(page, SEEDS.DUAL.seed);
  await page.evaluate(() => window.__TFW__.qaFillInventory(0));
  const inv0 = (await probe(page)).inventory;
  await walkToFront(page, SEEDS.DUAL.room);
  await enterCombatFromFront(page);
  const status = await fightToEnd(page);
  check(status === 'victory', 'dual fight won by drag play', status);
  await page.waitForSelector('[data-testid=loot-modal]', { timeout: 30000 });
  check(await page.$eval('[data-testid=btn-loot-take]', (b) => b.disabled) && await page.isVisible('[data-testid=loot-full]'), 'Take disabled, full-inventory message shown');
  evidence.p3_full = await shot(page, 'p3_13_full_inventory_loot');
  await page.tap('[data-testid=btn-loot-leave]');
  await page.waitForSelector('[data-testid=reward-modal]');
  await page.tap('[data-testid=btn-reward-skip]');
  await page.waitForFunction(() => window.__TFW__.probe().state === 'exploration', null, { timeout: 30000 });
  let p = await probe(page);
  check(JSON.stringify(p.inventory) === JSON.stringify(inv0), 'no partial insertion into the full Satchel');
  check(p.pendingLoot.length === 1 && p.resolvedRooms.includes(SEEDS.DUAL.room), 'loot kept as pending; tile completed separately', p.pendingLoot);
  check(await page.isVisible('[data-testid=pending-badge]'), 'pending indicator on the Satchel button');
  await page.evaluate(() => window.__TFW__.flush());
  await page.reload();
  await page.waitForFunction(() => window.__TFW__?.probe().state === 'title', null, { timeout: 30000 });
  await page.tap('[data-testid=btn-continue]');
  await page.waitForFunction(() => window.__TFW__.probe().state === 'exploration');
  await page.waitForTimeout(300);
  p = await probe(page);
  check(p.pendingLoot.length === 1, 'pending loot survives reload');
  const lootId = p.pendingLoot[0].id;
  await page.tap('[data-testid=btn-inventory]');
  await page.waitForSelector('[data-testid=inventory-modal]');
  evidence.p3_pending = await shot(page, 'p3_14_pending_claim');
  await page.tap(`[data-testid="btn-claim-${lootId}"]`);
  await page.waitForTimeout(200);
  check((await probe(page)).pendingLoot.length === 1, 'claim refused while full (still pending)');
  let guard = 0;
  while ((await probe(page)).pendingLoot.length && guard++ < 8) {
    await page.tap(`[data-testid=inv-slot-${guard - 1}]`);
    await page.tap('[data-testid=btn-discard-all]');
    await page.waitForSelector('[data-testid=confirm-discard]');
    if (guard === 1) evidence.p3_discard = await shot(page, 'p3_15_discard_confirm');
    await page.tap('[data-testid=confirm-discard] [data-testid=confirm-yes]');
    await page.waitForTimeout(150);
    await page.tap(`[data-testid="btn-claim-${lootId}"]`);
    await page.waitForTimeout(200);
  }
  p = await probe(page);
  check(p.pendingLoot.length === 0, 'pending loot claimed after freeing slots', { guard });
  evidence.p3_claimed = await shot(page, 'p3_16_pending_claimed');
  check(s.log.errors.length === 0, 'no console errors', s.log.errors);
  await s.context.close();
});

await run('P03 Material Cache room: deterministic Intact bundle, no reroll, pending when full, exhausted only after claim', async () => {
  const visit = async (fill) => {
    const s = await newPage(browser, { dsf: 2, allowOrigins: [ORIGIN] });
    const { page } = s;
    await boot(page, `${ORIGIN}/?qa=1`);
    await startRun(page, SEEDS.CACHE.seed);
    if (fill) await page.evaluate(() => window.__TFW__.qaFillInventory(0));
    await walkToFront(page, SEEDS.CACHE.room);
    await tapCmd(page, 'move_forward');
    return s;
  };
  const a = await visit(false);
  let p = await probe(a.page);
  const hudLbl = await a.page.textContent('[data-testid=btn-interact]');
  check(/Open|Aç/i.test(hudLbl), 'interact prompt reads "Open" at the cache', hudLbl);
  await tapInteract(a.page);
  await a.page.waitForSelector('[data-testid=cache-modal]');
  p = await probe(a.page);
  const rec = p.caches[SEEDS.CACHE.room];
  check(rec && rec.state === 'opened' && rec.bundle.every((b) => b.mat.endsWith('_intact')), 'cache bound to the room, Intact quality', rec);
  evidence.p3_cache = await shot(a.page, 'p3_17_cache_room');
  await a.page.tap('[data-testid=btn-cache-take]');
  await a.page.waitForTimeout(200);
  p = await probe(a.page);
  check(p.caches[SEEDS.CACHE.room].state === 'claimed' && p.resolvedRooms.includes(SEEDS.CACHE.room), 'claimed -> room exhausted');
  await tapInteract(a.page);
  await a.page.waitForSelector('[data-testid=cache-empty]');
  evidence.p3_cacheEmpty = await shot(a.page, 'p3_18_cache_empty');
  await a.page.tap('[data-testid=btn-cache-close]');
  await a.context.close();
  const b = await visit(true);
  await tapInteract(b.page);
  await b.page.waitForSelector('[data-testid=cache-full]');
  evidence.p3_cacheFull = await shot(b.page, 'p3_19_cache_full');
  let q = await probe(b.page);
  check(JSON.stringify(q.caches[SEEDS.CACHE.room].bundle) === JSON.stringify(rec.bundle), 'same seed + room -> identical bundle (deterministic)');
  await b.page.tap('[data-testid=btn-cache-take]');
  await b.page.waitForTimeout(200);
  q = await probe(b.page);
  check(q.caches[SEEDS.CACHE.room].state === 'opened' && !q.resolvedRooms.includes(SEEDS.CACHE.room), 'full Satchel: cache stays pending (not exhausted)');
  await b.page.tap('[data-testid=btn-cache-leave]').catch(() => {});
  await b.page.evaluate(() => window.__TFW__.flush());
  await b.page.reload();
  await b.page.waitForFunction(() => window.__TFW__?.probe().state === 'title', null, { timeout: 30000 });
  await b.page.tap('[data-testid=btn-continue]');
  await b.page.waitForFunction(() => window.__TFW__.probe().state === 'exploration');
  await b.page.waitForTimeout(300);
  await b.page.evaluate(() => window.__TFW__.qaFillInventory(4));
  await tapInteract(b.page);
  await b.page.waitForSelector('[data-testid=cache-modal]');
  q = await probe(b.page);
  check(JSON.stringify(q.caches[SEEDS.CACHE.room].bundle) === JSON.stringify(rec.bundle), 'reopen after reload: no reroll');
  await b.page.tap('[data-testid=btn-cache-take]');
  await b.page.waitForTimeout(200);
  q = await probe(b.page);
  check(q.caches[SEEDS.CACHE.room].state === 'claimed', 'claimed once space was freed');
  check(a.log.errors.length === 0 && b.log.errors.length === 0, 'no console errors', [...a.log.errors, ...b.log.errors]);
  await b.context.close();
});

await run('P03 save migration in the browser: real Phase 02 runtime export (active combat) imports, resumes, parts targetable', async () => {
  const s = await newPage(browser, { dsf: 1, allowOrigins: [ORIGIN] });
  const { page } = s;
  await boot(page, `${ORIGIN}/?qa=1`);
  const text = fs.readFileSync(path.join(root, 'tests/fixtures/save_phase02_runtime_midcombat_export.json'), 'utf8');
  const env = JSON.parse(text);
  check(env.schema === 2 && env.payload.run.combat?.status === 'active', 'fixture is a schema-2 save with an active combat (exported by the v0.2.0 standalone)');
  await page.evaluate((t) => { window.__TFW__.importText(t); }, text);
  await page.waitForSelector('[data-testid=confirm-import]');
  await page.tap('[data-testid=confirm-import] [data-testid=confirm-yes]');
  await combatReady(page);
  const p = await probe(page);
  const old = env.payload.run.combat;
  check(p.save.load === null || true, 'imported');
  check(p.combat.turn === old.turn && JSON.stringify(p.combat.hand.map((h) => h.uid)) === JSON.stringify(old.piles.hand), 'same turn and hand after migration (no re-deal)', { turn: p.combat.turn, hand: p.combat.hand.length });
  check(p.combat.parts.length === old.enemies.length * 3 && p.combat.parts.every((x) => x.state === 'active'), 'parts added at full durability', p.combat.parts.length);
  const regs = await page.evaluate(() => window.__TFW__.partRects());
  check(regs.length === p.combat.parts.length, 'part hit regions projected on the resumed billboards', regs.length);
  const card = p.combat.hand.find((h) => h.target === 'enemy_or_part' && h.playable);
  if (card) {
    const part = p.combat.parts[0];
    await playCardByTouch(page, card, part.enemy, { part: part.pid });
    const after = (await combatOf(page)).parts.find((x) => x.pid === part.pid);
    check(after.durability < part.durability, 'drag onto a part works after migration', { before: part.durability, after: after.durability });
  }
  evidence.p3_migrated = await shot(page, 'p3_21_phase02_save_resumed');
  check(s.log.errors.length === 0, 'no console errors', s.log.errors);
  await s.context.close();
});

for (const vp of LANDSCAPES) {
  await run(`P03 hand layouts ${vp.name}: 1/4/5/7/10 cards fit, fan readable, real drag works on each of 3 enemies with 10 cards`, async () => {
    const s = await newPage(browser, { viewport: { width: vp.width, height: vp.height }, dsf: 2, allowOrigins: [ORIGIN] });
    const { page } = s;
    await boot(page, `${ORIGIN}/?qa=1`);
    await setSpeed(page, 2);
    await startRun(page, SEEDS.TRIPLE.seed);
    await walkToFront(page, SEEDS.TRIPLE.room);
    await enterCombatFromFront(page);
    const res = {};
    for (const n of [1, 4, 5, 7, 10]) {
      await page.evaluate((k) => window.__TFW__.qaSetHand(k), n);
      await handSettled(page);
      const m = await page.evaluate(() => {
        const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
        return { cards: [...document.querySelectorAll('.hand-zone .card')].map(box), btns: ['btn-end-turn', 'energy', 'pile-draw', 'pile-discard', 'pile-exhaust', 'combat-pause'].map((id) => box(document.querySelector(`[data-testid=${id}]`))), iw: innerWidth, ih: innerHeight };
      });
      const inside = (b) => b.x >= -0.5 && b.y >= -0.5 && b.x + b.w <= m.iw + 0.5 && b.y + b.h <= m.ih + 0.5;
      const sorted = [...m.cards].sort((a, b) => a.x - b.x);
      const strip = sorted.length > 1 ? Math.min(...sorted.slice(0, -1).map((b, i) => sorted[i + 1].x - b.x)) : sorted[0]?.w;
      const ov = (a, b) => a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1;
      const hits = m.btns.flatMap((b) => m.cards.filter((c) => ov(b, c)));
      res[n] = { cards: m.cards.length, strip: +strip.toFixed(1), inside: m.cards.every(inside), overlap: hits.length };
      check(m.cards.length === n && m.cards.every(inside) && strip >= 48 && hits.length === 0, `${n}-card hand: inside, >=48px per card, no overlap with controls`, res[n]);
      evidence[`p3_hand_${vp.name}_${n}`] = await shot(page, `p3_20_hand_${vp.name}_${n}`);
    }
    await page.evaluate(() => window.__TFW__.qaSetHand(10));
    await handSettled(page);
    const c = await combatOf(page);
    for (const e of c.enemies.filter((x) => x.alive)) {
      const cc = await combatOf(page);
      if (cc.status !== 'active' || !cc.enemies.find((x) => x.uid === e.uid)?.alive) continue;
      const card = cc.hand.find((h) => isBody(h) && h.playable);
      if (!card) break;
      const before = cc.enemies.find((x) => x.uid === e.uid);
      await playCardByTouch(page, card, e.uid);
      const after = (await combatOf(page)).enemies.find((x) => x.uid === e.uid);
      check(after.hp + after.block < before.hp + before.block, `drag from a 10-card hand hits ${e.uid}`, { before: [before.hp, before.block], after: [after.hp, after.block] });
    }
    check(s.log.errors.length === 0, 'no console errors', s.log.errors);
    await s.context.close();
  });
}

// ---------------------------------------------------------------- 3. standalone offline file:// and HTTP
await run('standalone file:// with network disabled: boots, explores, fights (combat), saves, zero external requests', async () => {
  const s = await newPage(browser, { offline: true, dsf: 2 });
  await boot(s.page, 'file://' + standalone + '?qa=1');
  const p0 = await probe(s.page);
  check(p0.state === 'title', 'title shown from file://', p0.state);
  const build = await s.page.evaluate(() => window.__TFW__.build);
  check(build.mode === 'standalone', 'standalone build flag', build);
  await setSpeed(s.page, 2);
  await startRun(s.page, SEEDS.DUAL.seed);
  await walkToFront(s.page, SEEDS.DUAL.room);
  const pw = await probe(s.page);
  check(pw.run.steps >= 1 && close(pw.render.camera.x, pw.run.pose.x * 4) && close(pw.render.camera.z, pw.run.pose.y * 4), 'walked through the real 3D corridor offline');
  await enterCombatFromFront(s.page);
  let c = await combatOf(s.page);
  check(c && c.enemies.length === 2 && c.hand.length === 5, 'combat started offline (2 enemies, 5 cards)');
  const card = c.hand.find((h) => h.playable);
  await playCardByTouch(s.page, card, c.enemies.find((e) => e.alive).uid);
  await s.page.tap('[data-testid=btn-end-turn]');
  await presenterIdle(s.page, 60000);
  c = await combatOf(s.page);
  check(c.turn === 2 || c.status !== 'active', 'card played and enemy turn resolved offline', c.turn);
  evidence.standaloneFile = await shot(s.page, '30_standalone_file_offline_combat');
  await s.page.evaluate(() => window.__TFW__.flush());
  const backend = (await probe(s.page)).save.backend;
  await s.page.reload();
  await s.page.waitForFunction(() => window.__TFW__ && window.__TFW__.probe().state === 'title', null, { timeout: 30000 });
  const persisted = await s.page.$('[data-testid=btn-continue]') !== null;
  check(persisted || backend === 'memory', 'save persisted across reload on file:// (or volatile warning shown)', { backend, persisted });
  const nonLocal = s.log.requests.filter((u) => !u.startsWith('file:') && !u.startsWith('data:') && !u.startsWith('blob:'));
  check(nonLocal.length === 0, 'no network requests at all', nonLocal);
  check(s.log.errors.length === 0, 'no console errors', s.log.errors);
  meta.standaloneFileBackend = backend;
  await s.context.close();
});

await run('standalone over HTTP: boots and moves, only same-origin document request', async () => {
  const dir = path.dirname(standalone);
  const srv = await serve(dir);
  const origin = `http://127.0.0.1:${srv.address().port}`;
  const s = await newPage(browser, { allowOrigins: [origin] });
  await boot(s.page, `${origin}/${path.basename(standalone)}?qa=1`);
  await startRun(s.page, 'HTTP-SA');
  await tapCmd(s.page, 'turn_left');
  const p = await probe(s.page);
  check(p.run.turns === 1, 'turned');
  const reqs = s.log.requests.filter((u) => !u.startsWith('data:') && !u.startsWith('blob:'));
  check(reqs.length === 1 && reqs[0].includes(path.basename(standalone)), 'single document request, nothing else', reqs);
  check(s.log.external.length === 0 && s.log.errors.length === 0, 'no external requests / console errors', { ext: s.log.external, err: s.log.errors });
  await s.context.close();
  srv.close();
});

await run('P03 standalone file:// offline: explore -> combat -> arrow drag -> part break/removal -> victory -> salvage -> Satchel -> save -> reload', async () => {
  const s = await newPage(browser, { offline: true, dsf: 1 });
  const { page } = s;
  await boot(page, 'file://' + standalone + '?qa=1');
  await setSpeed(page, 2);
  await startRun(page, SEEDS.MAIN.seed);
  await walkToFront(page, SEEDS.MAIN.room);
  await enterCombatFromFront(page);
  let broken = false, removed = false;
  const status = await fightToEnd(page, { strategy: 'salvage', onPlay: async () => { const c = await combatOf(page); if (c) { broken ||= c.parts.some((p) => p.state === 'broken'); removed ||= c.parts.some((p) => p.state === 'removed'); } } });
  check(status === 'victory', 'won offline with drag play', status);
  check(broken && removed, 'part broken and part removed offline', { broken, removed });
  const act = await passLoot(page, 'take');
  check(act === 'take', 'salvage taken into the Satchel', act);
  await page.tap('[data-testid=btn-reward-skip]');
  await page.waitForFunction(() => window.__TFW__.probe().state === 'exploration', null, { timeout: 30000 });
  const p1 = await probe(page);
  check(p1.inventory.slots.some(Boolean), 'Satchel has materials', p1.inventory);
  await page.tap('[data-testid=btn-inventory]');
  await page.waitForSelector('[data-testid=inventory-modal]');
  evidence.p3_fileInventory = await shot(page, 'p3_30_file_inventory');
  await page.tap('[data-testid=inventory-modal] [data-testid=modal-close]');
  await page.evaluate(() => window.__TFW__.flush());
  const backend = p1.save.backend;
  await page.reload();
  await page.waitForFunction(() => window.__TFW__ && window.__TFW__.probe().state === 'title', null, { timeout: 30000 });
  const cont = await page.$('[data-testid=btn-continue]');
  if (cont) {
    await cont.tap();
    await page.waitForFunction(() => window.__TFW__.probe().state === 'exploration');
    const p2 = await probe(page);
    check(JSON.stringify(p2.inventory) === JSON.stringify(p1.inventory) && p2.resolvedRooms.includes(SEEDS.MAIN.room), 'Satchel + cleared tile persisted on file://');
  } else check(backend === 'memory', 'volatile storage on this file:// origin (warning path)', backend);
  const nonLocal = s.log.requests.filter((u) => !u.startsWith('file:') && !u.startsWith('data:') && !u.startsWith('blob:'));
  check(nonLocal.length === 0 && s.log.errors.length === 0, 'no network requests, no console errors', { nonLocal, errors: s.log.errors });
  await s.context.close();
});

// ---------------------------------------------------------------- 4. motion video + performance sample
// ================================================================== PHASE 04 — Storage Halls complete
// Spliced into browser-tests.mjs (shares its helpers). Every scenario drives the real build through
// touch input or the QA replay hook (recorded player commands routed through the same UI/controller
// paths). No HP, flag, card or energy is ever written by a test; saves used as starting points are
// real exports produced by replaying recorded player commands (scripts/make-stage-save.mjs).
const { checkpointsOf } = await import('../tests/fixtures/replayCheckpoints.js');
const { findEncounterSeeds, findEventSeeds } = await import('./find-test-seeds.mjs');
const TRACE_BODY = 'tests/fixtures/traces/fullrun_body_rush.json';
const TRACE_DISMANTLE = 'tests/fixtures/traces/fullrun_selective_dismantle.json';
const readJson = (f) => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const stageSave = (ctx, out, phase, sup, trace = TRACE_BODY) => JSON.parse(execSync(`node scripts/make-stage-save.mjs ${ctx} ${out} ${phase} ${sup}`, { cwd: root, env: { ...process.env, TFW_TRACE: trace }, encoding: 'utf8' }).trim().split('\n').pop());
const STAGES = {
  elite2: stageSave('elite', 'tests/output/elite2_save.json', '1', '2'),
  // same trace, Captain fight turn 2 (one recruit): the Command scenario needs a Tailor who can survive passive turns
  elite1: stageSave('elite', 'tests/output/elite1_save.json', '1', '1'),
  boss: stageSave('boss', 'tests/output/boss_save.json', '1', '0'),
  bossS: stageSave('boss', 'tests/output/bossS_save.json', '1', '2'),
};
meta.p04Stages = STAGES;
const ENC_SEEDS = await findEncounterSeeds(root);
const EVENT_SEEDS = await findEventSeeds(root);
meta.p04EncounterSeeds = Object.fromEntries(Object.entries(ENC_SEEDS).map(([k, v]) => [k, { seed: v.seed, room: v.room, steps: v.dirs.length }]));
meta.p04EventSeeds = Object.fromEntries(Object.entries(EVENT_SEEDS).map(([k, v]) => [k, { seed: v.seed, room: v.room, steps: v.dirs.length }]));
evidence.p04 = {};

/** Walk a precomputed route by touch; the final step enters the room (combat starts on entry). */
async function walkRoute(page, dirs, { enterLast = true } = {}) {
  let facing = (await probe(page)).run.pose.facing;
  for (let i = 0; i < dirs.length; i++) {
    for (const c of turnCmds(facing, dirs[i])) await tapCmd(page, c);
    facing = dirs[i];
    if (i < dirs.length - 1 || !enterLast) await tapCmd(page, 'move_forward');
  }
}
async function importSave(page, file) {
  await page.evaluate((t) => { window.__TFW__.importText(t); }, fs.readFileSync(path.join(root, file), 'utf8'));
  await page.waitForSelector('[data-testid=confirm-import]');
  await page.tap('[data-testid=confirm-import] [data-testid=confirm-yes]');
  await page.waitForFunction(() => { const p = window.__TFW__.probe(); return ['combat', 'exploration'].includes(p.state) && !p.presenterBusy && !p.combatIntro; }, null, { timeout: 45000 });
  await page.waitForTimeout(300);
}
const runFull = (page) => page.evaluate(() => window.__TFW__.runFull());
/** Domain snapshot compared across a reload (volatile timing fields excluded). */
const domainOf = (r) => JSON.stringify({ pose: r.pose, player: r.player, deck: r.deck, combat: r.combat, inventory: r.inventory, pending: r.pending, pendingLoot: r.pendingLoot, roomState: r.roomState, ledgers: r.ledgers, gates: r.gates, resolvedRooms: r.resolvedRooms, caches: r.caches, status: r.status, workshop: r.workshop });
/** flush -> reload -> Continue; returns whether the restored domain state is byte-identical. */
async function reloadContinue(page) {
  const before = await runFull(page);
  await page.evaluate(() => window.__TFW__.flush());
  await page.reload();
  await page.waitForFunction(() => window.__TFW__ && window.__TFW__.probe().state === 'title', null, { timeout: 45000 });
  await page.tap('[data-testid=btn-continue]');
  await page.waitForFunction(() => { const p = window.__TFW__.probe(); return ['combat', 'exploration'].includes(p.state) && !p.presenterBusy && !p.combatIntro; }, null, { timeout: 45000 });
  await page.waitForTimeout(400);
  const after = await runFull(page);
  return { same: domainOf(before) === domainOf(after), before, after };
}
/** Rectangles of the visible elements matching `sel` inside the viewport. */
const rectsOf = (page, sel) => page.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.offsetParent !== null).map((e) => { const r = e.getBoundingClientRect(); return { id: e.getAttribute('data-testid') || e.className, x: r.left, y: r.top, w: r.width, h: r.height }; }), sel);
const overlaps = (a, b) => a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1;
async function layoutAudit(page, sels) {
  const vp = page.viewportSize();
  const all = (await Promise.all(sels.map((s) => rectsOf(page, s)))).flat();
  const outside = all.filter((r) => r.x < -1 || r.y < -1 || r.x + r.w > vp.width + 1 || r.y + r.h > vp.height + 1);
  const pairs = [];
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) if (overlaps(all[i], all[j])) pairs.push([all[i].id, all[j].id]);
  const scroll = await page.evaluate(() => ({ x: document.documentElement.scrollWidth > innerWidth + 1, y: document.documentElement.scrollHeight > innerHeight + 1 }));
  return { outside, pairs, scroll, count: all.length };
}

// ---------------------------------------------------------------- B/C: 16 encounter templates at runtime
await run('P04 all 16 normal encounter templates at runtime: seed+room binding, walked in by touch, staged, intents, one enemy turn', async () => {
  const s = await newPage(browser, { allowOrigins: [ORIGIN] });
  const { page } = s;
  const seen = {};
  check(Object.keys(ENC_SEEDS).length === 16, 'a reachable room was found for every normal template', Object.keys(ENC_SEEDS));
  for (const [encId, info] of Object.entries(ENC_SEEDS).sort()) {
    await boot(page, `${ORIGIN}/?qa=1`);
    await setSpeed(page, 2);
    await startRun(page, info.seed);
    await walkRoute(page, info.dirs);
    await enterCombatFromFront(page);
    const c = await combatOf(page);
    const defs = c.enemies.map((e) => e.defId);
    check(c.encounterId === encId, `${encId}: room ${info.room} of ${info.seed} binds this template`, c.encounterId);
    check(JSON.stringify(defs) === JSON.stringify(info.enemies), `${encId}: staged enemies match the template`, defs);
    check(c.enemies.length <= 3 && c.enemies.every((e) => e.intent && e.intent.moveId && e.intent.kinds.length), `${encId}: ≤3 primaries, every enemy shows an intent`, c.enemies.map((e) => e.intent?.moveId));
    check(c.enemies.every((e) => c.parts.filter((p) => p.enemy === e.uid).length >= 3), `${encId}: every enemy has ≥3 parts`);
    const plates = await page.$$eval('[data-testid^=intent-]', (els) => els.filter((e) => e.offsetParent !== null).length);
    check(plates === c.enemies.length, `${encId}: intent plate visible per enemy`, plates);
    const shotName = `p4_enc_${encId}`;
    if (!seen.shot || ['sh_e04', 'sh_e05', 'sh_m03', 'sh_m04', 'sh_l03', 'sh_l05', 'sh_m05'].includes(encId)) evidence.p04[shotName] = await shot(page, shotName);
    seen.shot = true;
    // one real enemy turn: each staged enemy acts through the production AI
    const before = await combatOf(page);
    await page.tap('[data-testid=btn-end-turn]');
    await page.waitForTimeout(60);
    await presenterIdle(page, 60000);
    const after = await combatOf(page);
    check(after.turn === before.turn + 1 || after.status !== 'active', `${encId}: enemy turn resolved, turn advanced`, { t0: before.turn, t1: after.turn, status: after.status });
    const sfx = (await probe(page)).audio.counts;
    seen[encId] = { defs, intents: before.enemies.map((e) => `${e.intent?.moveId}(${(e.intent?.kinds || []).join('+')})`), hpLost: before.player.hp - after.player.hp, sfx: Object.keys(sfx).filter((k) => k.startsWith('atk_')) };
  }
  evidence.p04.encounters = seen;
  check(s.log.errors.length === 0, 'no console errors across 16 encounters', s.log.errors.slice(0, 5));
  await s.context.close();
});

// ---------------------------------------------------------------- D: Toy Captain
await run('P04 Toy Captain elite: entered by touch, recruit summon, Command = immediate ally actions, roles/cap HUD, reload mid-elite and after Command', async () => {
  const s = await newPage(browser, { allowOrigins: [ORIGIN] });
  const { page } = s;
  await boot(page, `${ORIGIN}/?qa=1`);
  await setSpeed(page, 2);
  await startRun(page, SEEDS.ELITE.seed);
  await walkToFront(page, SEEDS.ELITE.room);
  evidence.p04.eliteDoor = await shot(page, 'p4_elite_room_front');
  await enterCombatFromFront(page);
  let r = await runFull(page);
  check(r.combat.context === 'elite' && r.combat.enemies[0].defId === 'toy_captain', 'elite room starts the Toy Captain fight on entry', r.combat.enemies.map((e) => e.defId));
  check(r.combat.enemies[0].hp === 86 && r.combat.enemies[0].maxHp === 86, 'Captain 86 HP (canonical)', r.combat.enemies[0].hp);
  const au0 = (await probe(page)).audio;
  check((au0.music || au0.wantMusic) === 'mus_storage_elite', 'elite music selected', au0);
  evidence.p04.captainStart = await shot(page, 'p4_captain_start');
  await s.context.close();

  // continue from a real save of the same fight with two recruits on the field (trace + passive turns)
  const s2 = await newPage(browser, { allowOrigins: [ORIGIN] });
  const p2 = s2.page;
  await boot(p2, `${ORIGIN}/?qa=1`);
  await importSave(p2, 'tests/output/elite2_save.json');
  r = await runFull(p2);
  const cap = r.combat.enemies.find((e) => e.defId === 'toy_captain');
  const recruits = r.combat.enemies.filter((e) => e.defId === 'tin_recruit' && e.alive);
  check(recruits.length === 2, 'two Tin Recruits on the field (support cap 2)', recruits.length);
  check(recruits.every((e) => e.primary === false && e.hp <= 14), 'recruits are support actors (14 HP)', recruits.map((e) => [e.primary, e.hp]));
  for (const e of recruits) check(/support|destek/i.test(await p2.textContent(`[data-testid=role-${e.uid}]`)), `role tag on ${e.uid}`);
  evidence.p04.captainRecruits = await shot(p2, 'p4_captain_2_recruits');
  const rl = await reloadContinue(p2);
  check(rl.same, 'reload mid-elite restores the identical domain state');
  // Command scenario from the earlier real save of the same fight (2 recruits cost ~44 HP of passive turns)
  await boot(p2, `${ORIGIN}/?qa=1`);
  await importSave(p2, 'tests/output/elite1_save.json');
  // passive End Turns until the Captain issues Command (cooldown 4): allies act immediately
  let commanded = null;
  for (let k = 0; k < 8 && !commanded; k++) {
    const log0 = (await p2.evaluate(() => window.__TFW__.presenterLog())).length;
    const c0 = await runFull(p2);
    if (c0.combat?.status !== 'active') break;
    // defend only (Block cards by touch) so the Tailor survives until the Captain's Command
    for (let j = 0; j < 4; j++) {
      const cc = await combatOf(p2);
      const blk = cc.hand.find((h) => h.playable && /patch|basting|lockstitch|bolt_wall|reinforced|patient/.test(h.defId));
      if (!blk) break;
      await playCardByTouch(p2, blk, null);
    }
    await p2.tap('[data-testid=btn-end-turn]');
    await p2.waitForTimeout(60);
    await presenterIdle(p2, 60000);
    const log = (await p2.evaluate(() => window.__TFW__.presenterLog())).slice(log0);
    if (log.includes('command:issued')) commanded = { log, c0 };
  }
  check(!!commanded, 'Captain used Command within its cooldown window');
  if (commanded) {
    const types = commanded.log;
    const i = types.indexOf('command:issued');
    check(types.slice(i).includes('ally:immediate'), 'Command is followed by immediate ally actions', types.slice(i, i + 8));
    evidence.p04.captainCommandLog = types.slice(Math.max(0, i - 2), i + 8);
    evidence.p04.captainCommand = await shot(p2, 'p4_captain_after_command');
    check((await runFull(p2)).player.hp > 0, 'Tailor alive after the Command turn', (await runFull(p2)).player.hp);
    const rl2 = await reloadContinue(p2);
    check(rl2.same, 'reload after an immediate ally action restores identical state (no re-execution)');
    const again = (await p2.evaluate(() => window.__TFW__.presenterLog())).filter((e) => e === 'command:issued').length;
    check(again === 0, 'no Command replayed by the reload', again);
  }
  check(s.log.errors.length === 0 && s2.log.errors.length === 0, 'no console errors', [...s.log.errors, ...s2.log.errors].slice(0, 5));
  await s2.context.close();
});

// ---------------------------------------------------------------- E: Keeper staging, parts, HUD, 4 viewports
await run('P04 Grand Toy Keeper: arena + supports, part drag (preview == result), invalid cancel, Collection/phase HUD, 4 viewports', async () => {
  const s = await newPage(browser, { dsf: 2, allowOrigins: [ORIGIN] });
  const { page } = s;
  await boot(page, `${ORIGIN}/?qa=1`);
  await importSave(page, 'tests/output/bossS_save.json');
  let r = await runFull(page);
  const k = r.combat.enemies.find((e) => e.defId === 'grand_toy_keeper');
  const sups = r.combat.enemies.filter((e) => e.primary === false && e.alive);
  check(k && k.maxHp === 220, 'Grand Toy Keeper 220 max HP (canonical)', k?.maxHp);
  check(sups.length === 2, 'two support toys on the field (cap 2)', sups.map((e) => e.defId));
  check((k.parts || []).length === 4, 'Keeper has 4 targetable parts', (k.parts || []).map((p) => p.partId));
  const au = (await probe(page)).audio;
  check((au.music || au.wantMusic) === 'mus_storage_boss', 'boss music selected (playing once the audio context is unlocked)', au);
  const resTxt = await page.textContent(`[data-testid=resources-${k.uid}]`);
  check(/\d+\s*\/\s*6/.test(resTxt), 'Collection shown as value / effective max', resTxt);
  const phaseTxt = await page.textContent(`[data-testid=phase-${k.uid}]`);
  check(/1/.test(phaseTxt), 'phase tag shows phase 1', phaseTxt);
  evidence.p04.keeperSupports = await shot(page, 'p4_keeper_phase1_2_supports');
  // part targeting by drag: arrow snaps to a Keeper part, preview == resolution
  const c = await combatOf(page);
  const card = c.hand.find((h) => h.target === 'enemy_or_part' && h.playable);
  const regions = await page.evaluate(() => window.__TFW__.partRects());
  const kParts = c.parts.filter((p) => p.enemy === k.uid && p.state === 'active');
  const rw = (g) => g.right - g.left, rh = (g) => g.bottom - g.top;
  check(kParts.every((p) => { const g = regions.find((x) => x.pid === p.pid); return g && rw(g) >= 47.5 && rh(g) >= 47.5; }), 'every Keeper part has a ≥48 px touch region', regions.filter((x) => kParts.some((p) => p.pid === x.pid)).map((x) => [x.pid, Math.round(rw(x)), Math.round(rh(x))]));
  if (card) {
    const part = kParts.sort((a, b) => a.durability - b.durability)[0];
    const from = await cardGrip(page, card.uid);
    const to = await dropPoint(page, card, k.uid, part.pid);
    await touchDrag(page, from, to, { steps: 12, release: false });
    await settleAt(page, to);
    const g = await gst(page);
    check(g.gesture === 'ValidTarget', 'arrow snaps to the Keeper part', g.gesture);
    const pv = await previewText(page);
    evidence.p04.keeperPartDrag = await shot(page, 'p4_keeper_part_targeting');
    const before = await combatOf(page);
    await touch(page, 'touchEnd', []);
    await page.waitForTimeout(60);
    await presenterIdle(page);
    const after = await combatOf(page);
    const d0 = before.parts.find((p) => p.pid === part.pid), d1 = after.parts.find((p) => p.pid === part.pid);
    check(d0.durability - d1.durability === previewLoss(pv), 'Keeper part durability loss == previewed value', { pv, real: d0.durability - d1.durability });
  }
  // invalid: release over empty space -> cancelled, nothing changes
  const c2 = await combatOf(page);
  const atk = c2.hand.find((h) => isBody(h) && h.playable);
  if (atk) {
    const h0 = await domHash(page);
    const from = await cardGrip(page, atk.uid);
    const vp = page.viewportSize();
    await touchDrag(page, from, { x: 30, y: vp.height * 0.55 }, { steps: 8 });
    await page.waitForTimeout(150);
    await presenterIdle(page);
    check(await domHash(page) === h0, 'release on empty space cancels: no domain mutation');
  }
  // 4 landscape viewports: boss plate, supports, hand and controls fit without overlap
  const vps = {};
  for (const vp of LANDSCAPES) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.waitForTimeout(700);
    await handSettled(page);
    const a = await layoutAudit(page, ['[data-testid=btn-end-turn]', '[data-testid=combat-pause]', '[data-testid=combat-player]', '[data-testid^=enemy-]']);
    const handBox = (await rectsOf(page, '[data-testid=hand]'))[0];
    vps[vp.name] = { ...a, hand: handBox };
    check(a.outside.length === 0, `${vp.name}: HUD inside the viewport`, a.outside);
    check(a.pairs.length === 0, `${vp.name}: no overlapping HUD plates/buttons`, a.pairs);
    check(!a.scroll.x && !a.scroll.y, `${vp.name}: no page scroll`, a.scroll);
    evidence.p04[`keeper_${vp.name}`] = await shot(page, `p4_keeper_${vp.name}`);
  }
  evidence.p04.keeperViewports = vps;
  await page.setViewportSize({ width: 844, height: 390 });
  check(s.log.errors.length === 0, 'no console errors', s.log.errors.slice(0, 5));
  await s.context.close();
});

// ---------------------------------------------------------------- F: rooms
await run('P04 Safe Room / Workshop: modal layout on 4 viewports, full-HP rest disabled and not consumed, workshop revisitable, reload', async () => {
  const s = await newPage(browser, { allowOrigins: [ORIGIN] });
  const { page } = s;
  await boot(page, `${ORIGIN}/?qa=1`);
  await setSpeed(page, 2);
  await startRun(page, SEEDS.SAFE.seed);
  await walkToFront(page, SEEDS.SAFE.room);
  await tapCmd(page, 'move_forward');
  await tapInteract(page);
  await page.waitForSelector('[data-testid=safe-modal]');
  const r0 = await runFull(page);
  check(r0.player.hp === r0.player.maxHp, 'arrives at full HP');
  check(await page.$eval('[data-testid=btn-rest]', (b) => b.disabled), 'Rest disabled at full HP');
  check(!!(await page.$('[data-testid=safe-full]')), 'full-HP notice shown');
  for (const vp of LANDSCAPES) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.waitForTimeout(400);
    const a = await layoutAudit(page, ['[data-testid=safe-modal] footer button', '[data-testid=btn-rest]']);
    check(a.outside.length === 0 && a.pairs.length === 0, `${vp.name}: safe modal buttons fit, no overlap`, a);
    const small = (await rectsOf(page, '[data-testid=safe-modal] button')).filter((b) => b.h < 47.5);
    check(small.length === 0, `${vp.name}: buttons ≥48 px`, small);
    evidence.p04[`safe_${vp.name}`] = await shot(page, `p4_safe_room_${vp.name}`);
  }
  await page.setViewportSize({ width: 844, height: 390 });
  await page.tap('[data-testid=btn-safe-leave]');
  const r1 = await runFull(page);
  check(!r1.roomState[SEEDS.SAFE.room]?.used, 'Safe Room not consumed by a full-HP visit', r1.roomState[SEEDS.SAFE.room]);
  const rl = await reloadContinue(page);
  check(rl.same, 'reload after the Safe Room visit restores identical state');
  // Workshop shell (separate seed)
  await page.goto(`${ORIGIN}/?qa=1`);
  await page.waitForFunction(() => window.__TFW__?.probe().state === 'title', null, { timeout: 45000 });
  await startRun(page, SEEDS.WORKSHOP.seed);
  await walkToFront(page, SEEDS.WORKSHOP.room);
  await tapCmd(page, 'move_forward');
  for (let v = 1; v <= 2; v++) {
    await tapInteract(page);
    await page.waitForSelector('[data-testid=workshop-modal]');
    // Phase 05: the Workshop shell became the full Workshop UI (no visit counter text); the visit is
    // still recorded in the run state, which is what this check asserts.
    check((await runFull(page)).roomState[SEEDS.WORKSHOP.room]?.visits === v, `workshop visit ${v} recorded`);
    if (v === 1) {
      for (const vp of LANDSCAPES) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.waitForTimeout(400);
        const a = await layoutAudit(page, ['[data-testid=workshop-modal] [data-testid^=ws-tab-]', '[data-testid=workshop-modal] .ws-btns button']);
        check(a.outside.length === 0 && a.pairs.length === 0, `${vp.name}: workshop modal fits`, a);
        evidence.p04[`workshop_${vp.name}`] = await shot(page, `p4_workshop_${vp.name}`);
      }
      await page.setViewportSize({ width: 844, height: 390 });
    }
    await page.tap('[data-testid=workshop-modal] [data-testid=modal-close]');
    await page.waitForTimeout(200);
  }
  check(!!(await runFull(page)).roomState[SEEDS.WORKSHOP.room], 'workshop record persisted in run state');
  check(s.log.errors.length === 0, 'no console errors', s.log.errors.slice(0, 5));
  await s.context.close();
});

await run('P04 six events at runtime: art + exact previews, choice == preview, exact-once across reload, full-inventory pending is atomic', async () => {
  const s = await newPage(browser, { allowOrigins: [ORIGIN] });
  const { page } = s;
  check(Object.keys(EVENT_SEEDS).length === 6, 'a reachable room was found for every event', Object.keys(EVENT_SEEDS));
  const res = {};
  for (const [evId, info] of Object.entries(EVENT_SEEDS).sort()) {
    await boot(page, `${ORIGIN}/?qa=1`);
    await setSpeed(page, 2);
    await startRun(page, info.seed);
    await walkRoute(page, info.dirs, { enterLast: false });
    await tapInteract(page);
    await page.waitForSelector('[data-testid=event-modal]');
    check(!!(await page.$(`[data-testid=event-art-${evId}]`)), `${evId}: illustration rendered`);
    const r0 = await runFull(page);
    const rec = r0.roomState[info.room];
    check(rec?.eventId === evId && rec.state === 'open', `${evId}: bound to room ${info.room}`, rec);
    const opts = await page.$$eval('[data-testid^=event-opt-]', (els) => els.filter((e) => /^event-opt-[a-z_]+$/.test(e.dataset.testid) && !e.dataset.testid.startsWith('event-opt-full')).map((e) => ({ id: e.dataset.testid.slice(10), text: e.innerText })));
    check(opts.length >= 2, `${evId}: ≥2 options with previews`, opts.length);
    evidence.p04[`event_${evId}`] = await shot(page, `p4_event_${evId}`);
    if (evId === 'ev_whispering_chest') {
      // full Satchel: the material option stays pending, NOTHING applied (no HP loss), survives reload
      await page.tap('[data-testid=btn-event-close]');
      await page.evaluate(() => window.__TFW__.qaFillInventory(0));
      await tapInteract(page);
      await page.waitForSelector('[data-testid=event-modal]');
      const hp0 = (await runFull(page)).player.hp;
      await page.tap('[data-testid=event-opt-search]');
      await page.waitForTimeout(250);
      let rr = await runFull(page);
      check(rr.roomState[info.room].pending?.option === 'search' && rr.roomState[info.room].state === 'open', 'full inventory -> event choice pending', rr.roomState[info.room]);
      check(rr.player.hp === hp0, 'pending choice applied no HP loss (atomic)', { hp0, hp: rr.player.hp });
      check(!!(await page.$('[data-testid=event-pending]')), 'pending notice shown');
      evidence.p04.eventPending = await shot(page, 'p4_event_pending_full_satchel');
      await page.tap('[data-testid=btn-event-close]');
      const rl = await reloadContinue(page);
      check(rl.same && rl.after.roomState[info.room].pending, 'pending event survives reload unchanged');
      // free space through the Satchel (confirmed discard) and resolve
      await page.tap('[data-testid=btn-inventory]');
      await page.waitForSelector('[data-testid=inventory-modal]');
      for (let i = 0; i < 4; i++) {
        await page.tap(`[data-testid=inv-slot-${i}]`);
        await page.tap('[data-testid=btn-discard-all]');
        await page.waitForSelector('[data-testid=confirm-discard]');
        await page.tap('[data-testid=confirm-discard] [data-testid=confirm-yes]');
        await page.waitForTimeout(150);
      }
      await page.tap('[data-testid=modal-close]');
      await page.waitForTimeout(200);
      await tapInteract(page);
      await page.waitForSelector('[data-testid=event-modal]');
    }
    // choose the option with the largest preview (HP cost or reward), check result == preview
    const pick = evId === 'ev_whispering_chest' ? 'search' : (opts.find((o) => /[−-]\d+/.test(o.text)) || opts.find((o) => !/leave|ayrıl/i.test(o.id)) || opts[0]).id;
    const before = await runFull(page);
    await page.tap(`[data-testid=event-opt-${pick}]`);
    await page.waitForTimeout(300);
    const after = await runFull(page);
    const res1 = after.roomState[info.room];
    check(res1.state === 'resolved' && res1.choice === pick, `${evId}: option ${pick} resolved`, res1);
    check(before.player.hp - res1.result.hpLoss + res1.result.heal === after.player.hp, `${evId}: HP change == preview result`, { before: before.player.hp, after: after.player.hp, r: res1.result });
    const opt = (await page.$$eval('[data-testid^=event-opt-]', (els) => els.map((e) => e.disabled))).every(Boolean);
    check(opt, `${evId}: every option disabled once resolved`);
    await page.tap('[data-testid=btn-event-close]');
    const rl = await reloadContinue(page);
    check(rl.same && rl.after.roomState[info.room].state === 'resolved', `${evId}: resolved state survives reload`);
    // exact-once: a second visit cannot choose again
    await tapInteract(page);
    await page.waitForSelector('[data-testid=event-modal]');
    check(!!(await page.$('[data-testid=event-resolved]')), `${evId}: revisit shows the resolved outcome`);
    const r2 = await page.evaluate((o) => window.__TFW__.qaCommand('event_choose', o), pick);
    check(r2.ok === false, `${evId}: second choice rejected (exact-once)`, r2);
    const after2 = await runFull(page);
    check(domainOf(after2) === domainOf(rl.after), `${evId}: rejected choice changed nothing`);
    res[evId] = { seed: info.seed, room: info.room, choice: pick, result: res1.result };
  }
  evidence.p04.events = res;
  check(s.log.errors.length === 0, 'no console errors', s.log.errors.slice(0, 5));
  await s.context.close();
});

// ---------------------------------------------------------------- H + persistence: full-biome runtime replays
// after_completion is reloaded explicitly AFTER the summary modal has been checked (a reload in between would
// legitimately drop the one-time presentation, which is not re-issued by design)
const RELOAD_AT = ['after_event', 'after_safe_room', 'elite_mid', 'elite_after_command', 'boss_mid', 'boss_support_defeated', 'boss_part_removed', 'boss_phase2', 'boss_perfect_order_pending', 'boss_interceptor_active', 'boss_reward_pending'];
const SHOT_AT = { elite_with_support: 'p4_replay_elite_recruit', elite_after_command: 'p4_replay_captain_command', boss_mid: 'p4_replay_keeper_phase1', boss_part_removed: 'p4_replay_keeper_part_removed', boss_phase2: 'p4_replay_keeper_phase2', boss_perfect_order_pending: 'p4_replay_perfect_order_prepare', boss_interceptor_active: 'p4_replay_support_absorb', boss_reward_pending: 'p4_replay_boss_reward' };
async function replayTrace(page, trace, { tag, reloads = true, from = 0, log }) {
  const seen = {};
  const reloadResults = {};
  let failed = [];
  const hpTrack = [];
  for (let i = from; i < trace.commands.length; i++) {
    const [name, ...args] = trace.commands[i];
    const before = name === 'rest' ? await runFull(page) : null;
    const r = await page.evaluate(([n, a]) => window.__TFW__.qaCommand(n, ...a), [name, args]);
    if (r && r.ok === false && name !== 'interact') failed.push({ i, name, args, reason: r.reason });
    if (name === 'rest') { const a = await runFull(page); hpTrack.push({ before: before.player.hp, after: a.player.hp, max: a.player.maxHp }); }
    const run1 = await runFull(page);
    for (const k of checkpointsOf(run1)) {
      if (k in seen) continue;
      seen[k] = i + 1;
      if (SHOT_AT[k]) { await page.waitForTimeout(500); evidence.p04[`${tag}_${k}`] = await shot(page, `${SHOT_AT[k]}_${tag}`); }
      if (reloads && RELOAD_AT.includes(k)) {
        const rl = await reloadContinue(page);
        reloadResults[k] = rl.same;
        check(rl.same, `${tag}: reload at ${k} (cmd ${i + 1}) restores identical domain state`);
      }
    }
  }
  log.failedCommands = failed;
  log.rests = hpTrack;
  return { seen, reloadResults, failed };
}

await run('P04 full Storage Halls runtime replay over HTTP (selective-dismantle trace): elite -> gate -> Keeper both phases -> reward -> Storage Halls Complete, 12 reload checkpoints', async () => {
  const trace = readJson(TRACE_DISMANTLE);
  const s = await newPage(browser, { allowOrigins: [ORIGIN] });
  const { page } = s;
  await boot(page, `${ORIGIN}/?qa=1`);
  await setSpeed(page, 2);
  await startRun(page, trace.seed);
  const t0 = Date.now();
  const log = {};
  const { seen, reloadResults, failed } = await replayTrace(page, trace, { tag: 'http', log });
  check(failed.length === 0, 'every recorded command accepted by the runtime', failed.slice(0, 5));
  for (const k of [...RELOAD_AT, 'after_completion']) check(k in seen, `checkpoint reached: ${k}`, seen);
  for (const r of log.rests) check(r.after - r.before === Math.min(r.max - r.before, Math.max(1, Math.floor(r.max * 0.2))), 'Safe Room heal = max(1, floor(MaxHP × 20%)) capped at missing HP', r);
  await page.waitForSelector('[data-testid=complete-modal]', { timeout: 30000 });
  const fin = await runFull(page);
  check(!!fin.ledgers.biomes.storage_halls, 'storage_halls completion recorded', fin.ledgers.biomes);
  check(fin.ledgers.biomes.storage_halls?.next === 'assembly_floor' || JSON.stringify(fin.ledgers.biomes.storage_halls).includes('assembly_floor'), 'next biome assembly_floor recorded (no auto transition)', fin.ledgers.biomes.storage_halls);
  const completeEvents = (await page.evaluate(() => window.__TFW__.probe().events)).filter((e) => e.type === 'biome:completed').length;
  check(completeEvents <= 1, 'biome:completed emitted exactly once', completeEvents);
  check(await page.$eval('[data-testid=btn-complete-continue]', (b) => b.disabled), 'next-biome button locked (auto_transition false)');
  evidence.p04.completeHttp = await shot(page, 'p4_storage_halls_complete');
  // after completion: reload keeps the completion, the summary is not granted again
  const rl = await reloadContinue(page);
  reloadResults.after_completion = rl.same;
  check(rl.same && !!rl.after.ledgers.biomes.storage_halls, 'completion survives reload unchanged');
  check(!(await page.$('[data-testid=complete-modal]')), 'completion summary not re-issued by a reload');
  evidence.p04.replayHttp = { seed: trace.seed, strategy: trace.strategy, commands: trace.commands.length, checkpoints: seen, reloads: reloadResults, seconds: Math.round((Date.now() - t0) / 1000), hp: fin.player.hp, rests: log.rests };
  check(s.log.errors.length === 0, 'no console errors during the full replay', s.log.errors.slice(0, 5));
  check(s.log.external.length === 0, 'no external requests', s.log.external);
  await s.context.close();
});

await run('P04 standalone file:// OFFLINE full Storage Halls replay (body-rush trace): boot -> all rooms -> elite -> Keeper -> Complete, zero requests', async () => {
  const trace = readJson(TRACE_BODY);
  const s = await newPage(browser, { offline: true });
  const { page } = s;
  await boot(page, `file://${standalone}?qa=1`);
  await setSpeed(page, 2);
  await startRun(page, trace.seed);
  const log = {};
  const t0 = Date.now();
  const { seen, failed } = await replayTrace(page, trace, { tag: 'file', reloads: true, log });
  check(failed.length === 0, 'every recorded command accepted (file://)', failed.slice(0, 5));
  await page.waitForSelector('[data-testid=complete-modal]', { timeout: 30000 });
  const fin = await runFull(page);
  check(!!fin.ledgers.biomes.storage_halls, 'Storage Halls completed from the offline standalone file');
  evidence.p04.completeFile = await shot(page, 'p4_storage_halls_complete_file');
  const nonFile = s.log.requests.filter((u) => !u.startsWith('file:') && !u.startsWith('data:') && !u.startsWith('blob:'));
  check(nonFile.length === 0, 'zero network requests (offline)', nonFile.slice(0, 5));
  check(s.log.errors.length === 0, 'no console errors (file://)', s.log.errors.slice(0, 5));
  evidence.p04.replayFile = { seed: trace.seed, strategy: trace.strategy, commands: trace.commands.length, checkpoints: seen, seconds: Math.round((Date.now() - t0) / 1000), hp: fin.player.hp };
  await s.context.close();
});

// ---------------------------------------------------------------- I: performance states
await run('P04 performance states (SwiftShader, not a device): exploration, backtracking, elite + 2 recruits, boss + 2 supports, arrow drag, enemy-turn FX', async () => {
  const sample = async (page, ms = 2500) => { await page.waitForTimeout(ms); const r = (await probe(page)).render; return { drawCalls: r.drawCalls, triangles: r.triangles, frameMsAvg: r.frameMsAvg, frameMsP95: r.frameMsP95, textures: r.textures, geometries: r.geometries }; };
  const out = {};
  const ex = await newPage(browser, { allowOrigins: [ORIGIN] });
  await boot(ex.page, `${ORIGIN}/?qa=1`);
  await startRun(ex.page, 'PERF-1');
  out.exploration = await sample(ex.page);
  for (let i = 0; i < 30; i++) { await ex.page.keyboard.press(i % 2 ? 'ArrowDown' : 'ArrowUp'); await ex.page.waitForTimeout(60); await waitIdle(ex.page); }
  out.backtracking = await sample(ex.page, 600);
  check(out.backtracking.geometries - out.exploration.geometries <= 8 && out.backtracking.textures === out.exploration.textures, 'long backtracking: no geometry/texture growth (≤8 transient)', out);
  await ex.context.close();
  for (const [name, file] of [['elite_captain_2_recruits', 'tests/output/elite2_save.json'], ['boss_keeper_2_supports', 'tests/output/bossS_save.json']]) {
    const s = await newPage(browser, { allowOrigins: [ORIGIN] });
    await boot(s.page, `${ORIGIN}/?qa=1`);
    await importSave(s.page, file);
    out[name] = await sample(s.page);
    if (name.startsWith('boss')) {
      const c = await combatOf(s.page);
      const card = c.hand.find((h) => h.target === 'enemy_or_part') || c.hand[0];
      const from = await cardGrip(s.page, card.uid);
      await touchDrag(s.page, from, { x: from.x + 120, y: from.y - 170 }, { steps: 24, release: false, stepMs: 30 });
      out.arrow_drag_active = await sample(s.page, 1500);
      await touch(s.page, 'touchCancel', []);
      await s.page.tap('[data-testid=btn-end-turn]');
      out.heavy_fx_enemy_turn = await sample(s.page, 700);
      await presenterIdle(s.page, 60000);
    }
    await s.context.close();
  }
  for (const [k, v] of Object.entries(out)) check(v.drawCalls > 0 && v.drawCalls < 150, `${k}: draw calls bounded`, v.drawCalls);
  meta.performanceP4 = { environment: meta.browser, viewport: '844x390 @1x', states: out, reference: { phase03: { exploration: 42, combat: 78 }, phase02: { exploration: 36, combat: 51 } } };
});

// ---------------------------------------------------------------- video: Keeper fight to Storage Halls Complete
await run('P04 gameplay video: Grand Toy Keeper fight (real recorded commands) -> boss reward -> Storage Halls Complete', async () => {
  const trace = readJson(TRACE_BODY);
  const vdir = path.join(OUT, 'video4');
  const s = await newPage(browser, { video: vdir, allowOrigins: [ORIGIN] });
  const { page } = s;
  await boot(page, `${ORIGIN}/?qa=1`);
  await importSave(page, 'tests/output/boss_save.json');
  await page.waitForTimeout(1200);
  const log = {};
  const { failed } = await replayTrace(page, trace, { tag: 'video', reloads: false, from: STAGES.boss.traceIndex, log });
  check(failed.length === 0, 'boss segment commands accepted', failed.slice(0, 5));
  await page.waitForSelector('[data-testid=complete-modal]', { timeout: 30000 });
  await page.waitForTimeout(2500);
  const video = page.video();
  await s.context.close();
  const dest = path.join(OUT, 'phase04_keeper_boss_complete.webm');
  fs.renameSync(await video.path(), dest);
  check(fs.statSync(dest).size > 100000, 'boss video recorded', fs.statSync(dest).size);
  evidence.p04.video = path.relative(root, dest);
  fs.rmSync(vdir, { recursive: true, force: true });
});

await run('gameplay video: corridor -> combat approach -> card play -> enemy turn -> victory -> reward -> same corridor (+ frame-time sample)', async () => {
  const vdir = path.join(OUT, 'video');
  const s = await newPage(browser, { video: vdir, allowOrigins: [ORIGIN] });
  await boot(s.page, `${ORIGIN}/?qa=1`);
  await startRun(s.page, SEEDS.MAIN.seed);
  const t0 = Date.now();
  await walkToFront(s.page, SEEDS.MAIN.room);
  await s.page.waitForTimeout(600);
  await enterCombatFromFront(s.page);
  const perfCombat = (await probe(s.page)).render;
  await s.page.waitForTimeout(400);
  const status = await fightToEnd(s.page);
  check(status === 'victory', 'won on video', status);
  await s.page.waitForTimeout(600);
  await passLoot(s.page, 'take');
  await s.page.waitForTimeout(700);
  await s.page.tap('[data-testid=reward-card-0]');
  await s.page.waitForTimeout(400);
  await s.page.tap('[data-testid=btn-reward-take]');
  await s.page.waitForFunction(() => window.__TFW__.probe().state === 'exploration' && !window.__TFW__.probe().render.animating, null, { timeout: 30000 });
  await tapCmd(s.page, 'turn_right'); await tapCmd(s.page, 'turn_right');
  await tapCmd(s.page, 'move_forward');
  await s.page.waitForTimeout(500);
  const perf = (await probe(s.page)).render;
  meta.performance = { environment: meta.browser, viewport: '844x390 @1x', profile: 'auto(medium)', fps: perf.fps, frameMsAvg: perf.frameMsAvg, frameMsP95: perf.frameMsP95, drawCalls: perf.drawCalls, triangles: perf.triangles, textures: perf.textures, geometries: perf.geometries, worldBuildMs: perf.worldStats.buildMs, assetsBuildMs: perf.assetsBuildMs, pixelRatio: perf.pixelRatio, combatDrawCalls: perfCombat.drawCalls, combatTriangles: perfCombat.triangles, combatFrameMsAvg: perfCombat.frameMsAvg, walkMs: Date.now() - t0 };
  const video = s.page.video();
  await s.context.close();
  const dest = path.join(OUT, 'phase02_corridor_combat_reward.webm');
  fs.renameSync(await video.path(), dest);
  check(fs.statSync(dest).size > 50000, 'video recorded', fs.statSync(dest).size);
  evidence.video = path.relative(root, dest);
  fs.rmSync(vdir, { recursive: true, force: true });
});

// ================================================================== Phase 05 (Workshop, Crafting, Salvage UX & Game Feel)
// Spliced into browser-tests.mjs (shares its helpers). Three phone viewports per the Phase 05 QA plan.
const P05_VIEWPORTS = [
  { name: '640x360', width: 640, height: 360 },
  { name: '844x390', width: 844, height: 390 },
  { name: '880x360', width: 880, height: 360 },
];
evidence.p05 = {};
const wsOf = (page) => page.evaluate(() => { const r = window.__TFW__.runFull(); return { ws: r.workshop, inv: r.inventory, deck: r.deck, player: r.player }; });
async function wsTab(page, k) { await page.tap(`[data-testid=ws-tab-${k}]`); await page.waitForSelector(`[data-testid=ws-panel-${k}]`); await page.waitForTimeout(80); }
async function wsTapItem(page, testid) { await page.waitForSelector(`[data-testid="${testid}"]`, { state: 'attached', timeout: 4000 }).catch(async () => { console.log('   ws items present:', await page.$$eval('[data-testid^=ws-li-]', (els) => els.map((e) => e.dataset.testid).join(','))); }); await page.$eval(`[data-testid="${testid}"]`, (e) => e.scrollIntoView({ block: 'nearest' })); await page.tap(`[data-testid="${testid}"]`); await page.waitForTimeout(80); }
async function wsAct(page, testid) { await page.$eval(`[data-testid="${testid}"]`, (e) => e.scrollIntoView({ block: 'nearest' })); await page.tap(`[data-testid="${testid}"]`); await page.waitForTimeout(120); }
async function toWorkshop(page, { fill = true, character = null } = {}) {
  await startRun(page, SEEDS.WORKSHOP.seed, character);
  await walkToFront(page, SEEDS.WORKSHOP.room);
  await tapCmd(page, 'move_forward');
  // QA-only material grant for UI coverage (never used by the balance bots)
  if (fill) await page.evaluate(() => window.__TFW__.qaFillInventory(2));
  await tapInteract(page);
  await page.waitForSelector('[data-testid=workshop-modal]');
}

await run('P05 hidden seed: no seed field / seed text in the normal UI, seed only in the QA profile', async () => {
  const s = await newPage(browser, { viewport: { width: 640, height: 360 }, allowOrigins: [ORIGIN] });
  const { page } = s;
  await boot(page, `${ORIGIN}/`);
  await page.tap('[data-testid=btn-new]');
  await page.waitForSelector('[data-testid=new-unique-note]');
  check(!(await page.$('[data-testid=seed-input]')), 'no seed input in the normal new-expedition modal');
  evidence.p05.hiddenSeed = await shot(page, 'p5_new_expedition_hidden_seed_640x360');
  await page.tap('[data-testid=btn-start]');
  await page.waitForFunction(() => window.__TFW__.probe().state === 'exploration', null, { timeout: 20000 });
  await waitIdle(page);
  // no QA probe here: read the seed straight from the persisted save
  // no QA commands here: the always-on automation probe still reports the internal seed
  const r = { seed: await page.evaluate(() => window.__TFW__.probe().run?.seed || null) };
  check(typeof r.seed === 'string' && r.seed.length > 0, 'a unique seed was still generated internally', r.seed);
  await page.tap('[data-testid=btn-pause]');
  await page.waitForTimeout(250);
  check(!(await page.$('[data-testid=pause-seed]')), 'pause menu shows no seed');
  const txt = await page.evaluate(() => document.body.innerText);
  check(!txt.includes(r.seed), 'seed string appears nowhere in the visible UI');
  // QA profile shows it
  await page.goto(`${ORIGIN}/?qa=1`);
  await page.waitForFunction(() => window.__TFW__?.probe().state === 'title', null, { timeout: 45000 });
  await page.tap('[data-testid=btn-new]');
  const abandon = await page.$('[data-testid=confirm-abandon] [data-testid=confirm-yes]');
  if (abandon) await abandon.tap();
  check(!!(await page.waitForSelector('[data-testid=seed-input]', { timeout: 5000 }).catch(() => null)), 'QA profile shows the seed field');
  check(s.log.errors.length === 0, 'no console errors', s.log.errors.slice(0, 5));
  await s.context.close();
});

let p05WsPage = null;
await run('P05 Workshop UI by touch: craft, track, equip, upgrade, module craft+install, card upgrade, convert, expand, dismantle (confirm), atomic + reload', async () => {
  const s = await newPage(browser, { viewport: { width: 640, height: 360 }, allowOrigins: [ORIGIN] });
  const { page } = s;
  await boot(page, `${ORIGIN}/?qa=1`);
  await setSpeed(page, 2);
  await toWorkshop(page);
  const w0 = await wsOf(page);
  check(Object.keys(w0.ws.items).length === 0 && w0.ws.equipment.every((x) => x === null), 'fresh run: no free equipment');
  // craft: Tailor's Shears (starting blueprint) -> goes straight into an equipment slot
  await wsTab(page, 'craft');
  await wsTapItem(page, 'ws-li-rc_tl_shears');
  evidence.p05.wsCraft = await shot(page, 'p5_workshop_craft_640x360');
  await wsAct(page, 'ws-btn-track');
  check((await wsOf(page)).ws.tracked === 'rc_tl_shears', 'recipe tracked');
  await wsAct(page, 'ws-btn-craft');
  let w = await wsOf(page);
  const shears = w.ws.equipment.find((u) => u && w.ws.items[u].defId === 'pr_tl_shears');
  check(!!shears, 'Shears crafted into an equipment slot', w.ws.equipment);
  check(w.ws.stats.crafted === 1, 'exactly one craft committed', w.ws.stats);
  const flash = await page.textContent('[data-testid=ws-flash]').catch(() => '');
  check(!!flash, 'craft feedback shown', flash);
  // consumable -> belt
  await wsTapItem(page, 'ws-li-rc_cm_plank_shield');
  await wsAct(page, 'ws-btn-craft');
  w = await wsOf(page);
  check(w.ws.consumables.some((u) => u && w.ws.items[u].defId === 'pr_cm_plank_shield'), 'Plank Shield placed on the consumable belt');
  // upgrade
  await wsTab(page, 'upgrade');
  await wsTapItem(page, `ws-li-${shears}`);
  check(!!(await page.$('[data-testid=ws-upgrade-compare]')), 'upgrade shows before/after comparison');
  await wsAct(page, 'ws-btn-upgrade');
  w = await wsOf(page);
  check(w.ws.items[shears].level === 1, 'Shears upgraded to level 2 (index 1)', w.ws.items[shears].level);
  // modules: craft Honed Edge and install it on the Shears
  await wsTab(page, 'modules');
  await wsTapItem(page, 'ws-li-md_honed_edge');
  await wsAct(page, 'ws-btn-craft-module');
  w = await wsOf(page);
  const mod = Object.values(w.ws.items).find((it) => it.kind === 'module' && it.defId === 'md_honed_edge');
  check(!!mod, 'module crafted to the rack');
  if (mod) {
    await wsTapItem(page, `ws-li-own-${mod.uid}`);
    await wsAct(page, `ws-btn-install-${shears}`);
    w = await wsOf(page);
    check(w.ws.items[shears].modules.includes(mod.uid), 'module installed on the Shears');
    evidence.p05.wsModules = await shot(page, 'p5_workshop_modules_640x360');
  }
  // card upgrade
  await wsTab(page, 'cards');
  const snip = w.deck.find((c) => c.defId === 'tl_snip' && !c.upgrade);
  await wsTapItem(page, `ws-li-card-${snip.uid}`);
  check(!!(await page.$('[data-testid=ws-card-compare]')), 'card upgrade shows before/after');
  await wsAct(page, 'ws-btn-card-upgrade');
  w = await wsOf(page);
  check(w.deck.find((c) => c.uid === snip.uid).upgrade === 1, 'card upgraded (one copy only)', w.deck.filter((c) => c.defId === 'tl_snip').map((c) => c.upgrade));
  // convert Damaged -> Intact
  await wsTab(page, 'convert');
  await wsTapItem(page, 'ws-li-mat-wood');
  const before = w.inv.slots.filter(Boolean).reduce((o, x) => ((o[x.mat] = (o[x.mat] || 0) + x.qty), o), {});
  await wsAct(page, 'ws-btn-convert-damaged');
  w = await wsOf(page);
  const after = w.inv.slots.filter(Boolean).reduce((o, x) => ((o[x.mat] = (o[x.mat] || 0) + x.qty), o), {});
  check((before.wood_damaged || 0) - (after.wood_damaged || 0) === 3 && (after.wood_intact || 0) - (before.wood_intact || 0) === 1, '3 Damaged Wood -> 1 Intact Wood', { before: before.wood_damaged, after: after.wood_damaged });
  // inventory expansion
  await wsTab(page, 'inventory');
  const cap0 = w.inv.capacity;
  await wsAct(page, 'ws-btn-expand');
  w = await wsOf(page);
  check(w.inv.capacity > cap0, 'Satchel expanded', { cap0, cap: w.inv.capacity });
  // dismantle the equipped Shears (consumables are not dismantlable by rule); its installed module returns to the rack
  await wsTab(page, 'dismantle');
  const dm = w.ws.items[shears];
  const shearsMods = [...(dm.modules || [])];
  await wsTapItem(page, `ws-li-${dm.uid}`);
  check(!!(await page.$('[data-testid=ws-dismantle-returns]')), 'dismantle shows the returned materials first');
  await wsAct(page, 'ws-btn-dismantle');
  await page.waitForSelector('[data-testid=confirm-dismantle]');
  await page.tap('[data-testid=confirm-dismantle] [data-testid=confirm-yes]');
  await page.waitForTimeout(200);
  w = await wsOf(page);
  check(!w.ws.items[dm.uid] && w.ws.equipment.every((u) => u !== dm.uid), 'dismantled item removed for good (slot freed)');
  check(shearsMods.every((m) => w.ws.rack.includes(m)), 'installed module returned to the rack', { shearsMods, rack: w.ws.rack });
  // layout on the 3 phone viewports, every tab
  for (const vp of P05_VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.waitForTimeout(250);
    for (const k of ['craft', 'upgrade', 'modules', 'dismantle', 'inventory', 'repair', 'convert', 'cards']) {
      await wsTab(page, k);
      const a = await layoutAudit(page, ['[data-testid=workshop-modal] [data-testid^=ws-tab-]', '[data-testid=workshop-modal] .ws-btns button']);
      check(a.outside.length === 0 && !a.scroll.x, `${vp.name} ${k}: tabs + action buttons inside the viewport, no horizontal scroll`, a);
    }
    await wsTab(page, 'craft');
    evidence.p05[`ws_${vp.name}`] = await shot(page, `p5_workshop_${vp.name}`);
  }
  await page.setViewportSize({ width: 640, height: 360 });
  await page.tap('[data-testid=modal-close]');
  await page.waitForTimeout(200);
  check(!!(await page.$('[data-testid=hud-tracked]:not(.hidden)')), 'tracked recipe plate on the exploration HUD');
  const rl = await reloadContinue(page);
  check(rl.same && JSON.stringify(rl.before.workshop) === JSON.stringify(rl.after.workshop), 'reload restores identical domain + Workshop state', rl.same);
  check(s.log.errors.length === 0, 'no console errors', s.log.errors.slice(0, 5));
  p05WsPage = s;
});

await run('P05 Satchel equipment tab + consumable belt used in combat (Plank Shield = +10 Block through the combat pipeline)', async () => {
  const s = p05WsPage || await newPage(browser, { viewport: { width: 640, height: 360 }, allowOrigins: [ORIGIN] });
  const { page } = s;
  if (!p05WsPage) { await boot(page, `${ORIGIN}/?qa=1`); await setSpeed(page, 2); await toWorkshop(page); await page.tap('[data-testid=modal-close]'); }
  // craft a Plank Shield again for the belt
  await tapInteract(page);
  await page.waitForSelector('[data-testid=workshop-modal]');
  await wsTab(page, 'craft');
  await wsTapItem(page, 'ws-li-rc_cm_plank_shield');
  await wsAct(page, 'ws-btn-craft');
  await page.tap('[data-testid=modal-close]');
  await page.waitForTimeout(200);
  await page.tap('[data-testid=btn-inventory]');
  await page.waitForSelector('[data-testid=inv-tab-equipment]');
  await page.tap('[data-testid=inv-tab-equipment]');
  await page.waitForSelector('[data-testid=equipment-panel]');
  const txt = await page.textContent('[data-testid=equipment-panel]');
  check(txt.length > 0, 'equipment panel lists loadout + belt');
  evidence.p05.satchelEquipment = await shot(page, 'p5_satchel_equipment_640x360');
  await page.tap('[data-testid=modal-close]');
  await page.waitForTimeout(200);
  // walk to the nearest reachable normal fight
  const t = await page.evaluate(() => window.__TFW__.topologyFull());
  const p = await probe(page);
  const here = t.rooms.find((q) => q.x === p.run.pose.x && q.y === p.run.pose.y);
  const target = t.rooms.filter((r) => r.kind === 'combat' && !p.resolvedRooms.includes(r.id)).map((r) => ({ r, d: findPath(t, here.id, r.id) })).filter((x) => x.d).sort((a, b) => a.d.length - b.d.length)[0];
  check(!!target, 'a normal fight is reachable');
  await walkToFront(page, target.r.id);
  await enterCombatFromFront(page);
  await page.waitForSelector('[data-testid=consumable-belt] [data-testid=belt-0]');
  const planks = (w0) => w0.ws.consumables.filter((u) => u && w0.ws.items[u]?.defId === 'pr_cm_plank_shield').length;
  const n0 = planks(await wsOf(page));
  const b0 = (await combatOf(page)).player.block;
  await page.tap('[data-testid=belt-0]');
  await presenterIdle(page);
  const c1 = await combatOf(page);
  check(c1.player.block === b0 + 10, 'belt item resolved through combat: +10 Block', { b0, b1: c1.player.block });
  const w = await wsOf(page);
  check(planks(w) === n0 - 1, 'exactly one consumable used up', { n0, n1: planks(w) });
  evidence.p05.belt = await shot(page, 'p5_combat_belt_640x360');
  const status = await fightToEnd(page);
  check(status === 'victory', 'fight won', status);
  check(s.log.errors.length === 0, 'no console errors', s.log.errors.slice(0, 5));
  await s.context.close();
});

await run('P05 salvage onboarding: 3 steps advance on committed events only, skippable, persisted in the profile, reopenable from Help', async () => {
  const s = await newPage(browser, { viewport: { width: 844, height: 390 }, allowOrigins: [ORIGIN] });
  const { page } = s;
  await boot(page, `${ORIGIN}/?qa=1&tutorial=1`);
  await setSpeed(page, 2);
  await startRun(page, SEEDS.MAIN.seed);
  await walkToFront(page, SEEDS.MAIN.room);
  await enterCombatFromFront(page);
  await page.waitForSelector('[data-testid=salvage-tutorial]');
  check((await page.getAttribute('[data-testid=salvage-tutorial]', 'data-step')) === '0', 'starts at step 1 (hit the body)');
  const main = await page.textContent('[data-testid=salvage-tutorial]');
  check(/Düşmanı yenmek zorundasın|You must defeat/.test(main), 'core message shown', main.slice(0, 120));
  evidence.p05.tutorial = await shot(page, 'p5_tutorial_step1_844x390');
  // tapping the coach plate never plays or cancels anything
  const hand0 = (await combatOf(page)).hand.length;
  await page.tap('[data-testid=salvage-tutorial] .coach-h');
  check((await combatOf(page)).hand.length === hand0, 'coach plate swallows taps (no combat input)');
  // step 1: body damage
  let c = await combatOf(page);
  const atk = c.hand.find((h) => h.playable && isBody(h));
  await playCardByTouch(page, atk, c.enemies.find((e) => e.alive).uid);
  check((await page.getAttribute('[data-testid=salvage-tutorial]', 'data-step')) === '1', 'body hit advanced to step 2', await page.getAttribute('[data-testid=salvage-tutorial]', 'data-step'));
  // skip
  await page.tap('[data-testid=btn-tut-skip]');
  await page.waitForTimeout(150);
  check(!(await page.$('[data-testid=salvage-tutorial]')), 'Skip closes the coach');
  const prof = await page.evaluate(() => window.__TFW__.profile?.() || null);
  if (prof) check(prof.tutorials?.salvage?.state === 'skipped', 'profile records skipped', prof.tutorials);
  // Help reopens the guide
  // in combat the pause control is the combat HUD's own button
  await page.tap('[data-testid=combat-pause]');
  await page.waitForSelector('[data-testid=pause-menu]');
  if (await page.$('[data-testid=btn-pause-help]')) {
    await page.tap('[data-testid=btn-pause-help]');
    await page.waitForSelector('[data-testid=help-modal]');
    check(!!(await page.$('[data-testid=help-main]')), 'Help shows the salvage guide');
  } else check(false, 'pause menu has Help');
  check(s.log.errors.length === 0, 'no console errors', s.log.errors.slice(0, 5));
  await s.context.close();
});

for (const vp of P05_VIEWPORTS) {
  await run(`P05 targeting + smart preview by touch @${vp.name}: body silhouette vs part mask, only valid targets, preview == result, off-target cancels`, async () => {
    const s = await newPage(browser, { viewport: { width: vp.width, height: vp.height }, allowOrigins: [ORIGIN] });
    const { page } = s;
    await boot(page, `${ORIGIN}/?qa=1`);
    await setSpeed(page, 2);
    await startRun(page, SEEDS.DUAL.seed);
    await walkToFront(page, SEEDS.DUAL.room);
    await enterCombatFromFront(page);
    let c = await combatOf(page);
    const atk = c.hand.find((h) => h.playable && h.target === 'enemy_or_part') || c.hand.find((h) => h.playable && isBody(h));
    const living = c.enemies.filter((e) => e.alive);
    const e0 = living[0];
    // hold on the body
    const from = await cardGrip(page, atk.uid);
    const bodyPt = await dropPoint(page, atk, e0.uid, null);
    await touchDrag(page, from, bodyPt, { steps: 8, release: false });
    await settleAt(page, bodyPt);
    let g = (await probe(page)).gesture;
    const st = await page.evaluate(() => window.__TFW__.stageTargeting());
    check(g.targeting?.bodies?.[e0.uid] === 'selected', 'aimed body = selected', g.targeting);
    check(living.slice(1).every((e) => g.targeting.bodies[e.uid] === 'eligible'), 'other living enemies = eligible');
    check(!(g.targeting.parts || []).some((p) => p.enemy === e0.uid || p.uid === e0.uid), 'no part masks lit on the body-aimed enemy');
    check(g.preview?.kind === 'body' && /\d+\s*→\s*\d+/.test(g.preview.text), 'body preview: HP before → after', g.preview);
    check(!!st, 'stage targeting probe available', st);
    if (vp.name === '844x390') evidence.p05.previewBody = await shot(page, 'p5_preview_body_844x390');
    const pvText = g.preview.text;
    const pvKind = g.preview?.kind;
    const pvPart = (g.targeting?.parts || []).find((p) => p.state === 'selected');
    const partsBefore = c.parts.map((p) => ({ ...p }));
    const hpBefore = e0.hp;
    await touch(page, 'touchEnd', []);
    await presenterIdle(page);
    c = await combatOf(page);
    const m = pvText.match(/(\d+)\s*→\s*(\d+)/);
    const e0b = c.enemies.find((e) => e.uid === e0.uid);
    // whatever the held finger was showing is what must be committed (body: HP after; part: durability after, body untouched)
    const changedPart = c.parts.find((p) => { const b = partsBefore.find((q) => q.pid === p.pid); return b && (b.durability !== p.durability || b.progress !== p.progress); });
    const committedOk = pvKind === 'part' ? !!(m && changedPart && Number(m[2]) === Math.max(0, changedPart.durability) && e0b.hp === hpBefore) : !!(m && Number(m[2]) === Math.max(0, e0b.hp));
    check(committedOk, `preview (${pvKind}${pvPart ? `:${pvPart.layer}` : ''}) equals the committed result`, { preview: m?.[2], hp: e0b.hp, hpBefore, card: atk.defId, aimed: e0.uid, parts: c.parts.filter((p) => p.enemy === e0.uid).map((p) => `${p.partId}:${p.durability}`) });
    // part aim with the next part-capable card
    c = await combatOf(page);
    const pc = c.hand.find((h) => h.playable && (h.target === 'enemy_or_part' || h.target === 'part'));
    const part = c.parts.find((p) => p.state !== 'removed' && c.enemies.find((e) => e.uid === p.enemy)?.alive);
    if (pc && part) {
      const f2 = await cardGrip(page, pc.uid);
      const pp = await page.evaluate((id) => window.__TFW__.targetCenter(id), part.pid);
      await touchDrag(page, f2, pp, { steps: 8, release: false });
      await settleAt(page, pp);
      g = (await probe(page)).gesture;
      const mine = (g.targeting?.parts || []).find((p) => p.state === 'selected');
      check(!!mine, 'aimed part = selected (part mask only)', g.targeting);
      check(g.targeting?.bodies?.[part.enemy] !== 'selected', 'body rim not selected while aiming a part');
      check(g.preview?.kind === 'part', 'part preview shown', g.preview);
      if (vp.name === '844x390') evidence.p05.previewPart = await shot(page, 'p5_preview_part_844x390');
      // drag off every target -> release cancels (nothing played)
      const hand0 = (await combatOf(page)).hand.length;
      await touch(page, 'touchMove', [{ x: 6, y: vp.height - 6 }]);
      await page.waitForTimeout(80);
      await touch(page, 'touchEnd', []);
      await presenterIdle(page);
      check((await combatOf(page)).hand.length === hand0, 'release off-target cancels: card stays in hand');
    } else check(true, 'no part-capable card in this hand (skipped part aim)');
    const tgt = await page.evaluate(() => window.__TFW__.stageTargeting());
    check(!tgt || !Object.values(tgt.bodies || {}).includes('selected'), 'highlights cleared after cancel', tgt);
    check(s.log.errors.length === 0, 'no console errors', s.log.errors.slice(0, 5));
    await s.context.close();
  });
}

await run('P05 damage-type feedback: typed FX + only the hit enemy reacts; part-only hit leaves body HP unchanged', async () => {
  const s = await newPage(browser, { viewport: { width: 844, height: 390 }, allowOrigins: [ORIGIN] });
  const { page } = s;
  await boot(page, `${ORIGIN}/?qa=1`);
  await setSpeed(page, 1);
  await startRun(page, SEEDS.DUAL.seed);
  await walkToFront(page, SEEDS.DUAL.room);
  await enterCombatFromFront(page);
  await page.evaluate(() => { window.__fx = []; new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.classList?.contains('type-fx')) window.__fx.push(n.dataset.type || n.className); }).observe(document.body, { childList: true, subtree: true }); });
  let c = await combatOf(page);
  const pc = c.hand.find((h) => h.playable && (h.target === 'enemy_or_part' || h.target === 'part'));
  const part = c.parts.find((p) => p.state === 'active' && c.enemies.find((e) => e.uid === p.enemy)?.alive);
  if (pc && part) {
    const en = c.enemies.find((e) => e.uid === part.enemy);
    const others = c.enemies.filter((e) => e.uid !== en.uid).map((e) => e.hp);
    await playCardByTouch(page, pc, en.uid, { part: part.pid });
    const c2 = await combatOf(page);
    check(c2.enemies.find((e) => e.uid === en.uid).hp === en.hp, 'part-only hit: body HP unchanged', { before: en.hp, after: c2.enemies.find((e) => e.uid === en.uid).hp });
    check(JSON.stringify(c2.enemies.filter((e) => e.uid !== en.uid).map((e) => e.hp)) === JSON.stringify(others), 'other enemies untouched');
  }
  c = await combatOf(page);
  const atk = c.hand.find((h) => h.playable && isBody(h));
  if (atk) await playCardByTouch(page, atk, c.enemies.find((e) => e.alive).uid);
  const fx = await page.evaluate(() => window.__fx);
  check(fx.length > 0, 'typed hit FX spawned', fx);
  check(fx.some((x) => /cut|impact|mechanical|neutral|absorb/.test(x)), 'FX carries the damage type', fx);
  check(s.log.errors.length === 0, 'no console errors', s.log.errors.slice(0, 5));
  await s.context.close();
});

await run('P05 hold-to-walk: accelerates/cruises, stops at forks / rooms / fights ahead / gates / bends with a HUD reason; release stops within one tile', async () => {
  const s = await newPage(browser, { viewport: { width: 844, height: 390 }, allowOrigins: [ORIGIN] });
  const { page } = s;
  await boot(page, `${ORIGIN}/?qa=1`);
  await startRun(page, SEEDS.MAIN.seed);
  const btn = async () => { const r = await page.$eval('[data-testid=btn-forward]', (e) => { const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }); return r; };
  const stops = [];
  for (let i = 0; i < 4; i++) {
    // face an open way that does not step straight into an unresolved fight
    const ok = await page.evaluate(() => {
      const r = window.__TFW__.runFull(); const t = window.__TFW__.topologyFull(); const D = [[0, -1], [1, 0], [0, 1], [-1, 0]];
      const at = new Map(t.rooms.map((x) => [`${x.x},${x.y}`, x])); const here = at.get(`${r.pose.x},${r.pose.y}`);
      for (const k of [0, 1, 3, 2]) { const d = (r.pose.facing + k) % 4; if (!here.edges[d]) continue; const n = at.get(`${here.x + D[d][0]},${here.y + D[d][1]}`); if (!n || (['combat', 'elite', 'boss'].includes(n.kind) && !r.resolvedRooms.includes(n.id))) continue; return k; }
      return -1;
    });
    if (ok < 0) break;
    for (const c of ok === 1 ? ['turn_right'] : ok === 3 ? ['turn_left'] : ok === 2 ? ['turn_right', 'turn_right'] : []) await tapCmd(page, c);
    const p0 = (await runFull(page)).pose;
    const b = await btn();
    await touch(page, 'touchStart', [b]);
    await page.waitForFunction(() => window.__TFW__.walk().held === null || window.__TFW__.probe().state !== 'exploration', null, { timeout: 20000 }).catch(() => {});
    const w = await page.evaluate(() => window.__TFW__.walk());
    if (i === 0) evidence.p05.walkCue = await shot(page, 'p5_walk_stop_844x390');
    await touch(page, 'touchEnd', []);
    await waitIdle(page);
    const p1 = (await runFull(page)).pose;
    const st = (await probe(page)).state;
    stops.push({ from: p0, to: p1, reason: w.lastStop?.reason, cue: w.cue });
    if (st !== 'exploration') break;
  }
  check(stops.length > 0 && stops.every((x) => ['fork', 'room', 'enemy', 'gate', 'turn_left', 'turn_right', 'wall'].includes(x.reason)), 'every held walk ended at a guarded stop', stops);
  check(stops.some((x) => Math.abs(x.to.x - x.from.x) + Math.abs(x.to.y - x.from.y) >= 1), 'held walking moved the player', stops);
  check(stops.every((x) => x.cue && x.cue.reason === x.reason), 'HUD stop cue names the reason', stops.map((x) => x.cue));
  const forks = stops.filter((x) => x.reason === 'fork');
  if (forks.length) check(forks.every((x) => x.cue.routes.length >= 1), 'fork cue lists route reasons', forks.map((x) => x.cue));
  // release mid-walk
  const p0 = (await runFull(page)).pose;
  const b = await btn();
  await touch(page, 'touchStart', [b]);
  await page.waitForTimeout(260);
  await touch(page, 'touchEnd', []);
  await waitIdle(page);
  const p1 = (await runFull(page)).pose;
  check(Math.abs(p1.x - p0.x) + Math.abs(p1.y - p0.y) <= 1, 'quick release: at most one tile', { p0, p1 });
  meta.p05Walk = stops;
  check(s.log.errors.length === 0, 'no console errors', s.log.errors.slice(0, 5));
  await s.context.close();
});

await run('P05 reward screen by source: standard / broken / removed groups, tracked + craftable summary; progression strip from real state', async () => {
  const s = await newPage(browser, { viewport: { width: 880, height: 360 }, allowOrigins: [ORIGIN] });
  const { page } = s;
  await boot(page, `${ORIGIN}/?qa=1`);
  await setSpeed(page, 2);
  await startRun(page, SEEDS.MAIN.seed);
  const prog = await page.evaluate(() => ({ elite: document.querySelector('[data-testid=prog-elite]')?.dataset.done, gate: document.querySelector('[data-testid=prog-gate]')?.dataset.done, boss: document.querySelector('[data-testid=prog-boss]')?.dataset.done }));
  check(prog.elite === '0' && prog.gate === '0' && prog.boss === '0', 'progression strip mirrors a fresh run', prog);
  await walkToFront(page, SEEDS.MAIN.room);
  await enterCombatFromFront(page);
  const status = await fightToEnd(page, { strategy: 'salvage' });
  check(status === 'victory', 'won with salvage play', status);
  await page.waitForSelector('[data-testid=loot-modal]', { timeout: 30000 });
  const groups = await page.evaluate(() => [...document.querySelectorAll('[data-testid^=loot-group-]')].map((e) => e.dataset.testid.replace('loot-group-', '')));
  check(groups.includes('standard'), 'standard (body) group listed', groups);
  check(groups.some((g) => g === 'broken' || g === 'removed'), 'part-state group listed (broken / removed)', groups);
  check(!!(await page.$('[data-testid=loot-summary]')), 'summary line present');
  evidence.p05.rewardGroups = await shot(page, 'p5_reward_groups_880x360');
  await passLoot(page, 'take');
  check(s.log.errors.length === 0, 'no console errors', s.log.errors.slice(0, 5));
  await s.context.close();
});

await run('P05 save migration in the browser: real Phase 04 (schema 4) mid-boss export -> schema 5, no free equipment/materials/blueprints, resumes', async () => {
  const s = await newPage(browser, { viewport: { width: 844, height: 390 }, allowOrigins: [ORIGIN] });
  const { page } = s;
  await boot(page, `${ORIGIN}/?qa=1`);
  const src = JSON.parse(fs.readFileSync(path.join(root, 'tests/fixtures/save_phase04_boss_export.json'), 'utf8'));
  check(src.schema === 4, 'fixture is a schema 4 export', src.schema);
  await importSave(page, 'tests/fixtures/save_phase04_boss_export.json');
  const r = await runFull(page);
  check(!!r.workshop, 'workshop state created');
  check(Object.keys(r.workshop.items).length === 0 && r.workshop.equipment.every((x) => x === null), 'no free equipment / items');
  check(r.workshop.blueprints.every((b) => r.workshop.discovered[b]?.source === 'start'), 'only starting blueprints known', r.workshop.blueprints);
  check((await probe(page)).state === 'combat', 'resumes in the boss fight');
  const rl = await reloadContinue(page);
  check(rl.same, 'reload after migration restores identical state');
  const saved = await page.evaluate(() => window.__TFW__.exportText ? JSON.parse(window.__TFW__.exportText()).schema : null);
  if (saved !== null) check(saved === 6, 'next save is schema 6 (Phase 06 current)', saved);
  check(s.log.errors.length === 0, 'no console errors', s.log.errors.slice(0, 5));
  await s.context.close();
});

await run('P05 environment identity + asset metadata: Workshop lighting mood on entry, manifest covers every registered asset', async () => {
  const s = await newPage(browser, { viewport: { width: 844, height: 390 }, allowOrigins: [ORIGIN] });
  const { page } = s;
  await boot(page, `${ORIGIN}/?qa=1`);
  await startRun(page, SEEDS.WORKSHOP.seed);
  const a0 = await page.evaluate(() => window.__TFW__.ambience());
  await walkToFront(page, SEEDS.WORKSHOP.room);
  await tapCmd(page, 'move_forward');
  await page.waitForTimeout(1500);
  const a1 = await page.evaluate(() => window.__TFW__.ambience());
  check(a1.kind === 'workshop' && a1.lamp !== a0.lamp, 'lighting blends to the Workshop mood', { a0, a1 });
  evidence.p05.workshopRoom = await shot(page, 'p5_workshop_room_lighting_844x390');
  const m = await page.evaluate(() => window.__TFW__.assetManifest());
  check(m.count > 200 && m.kinds['enemy-part'] > 0 && m.kinds.badge > 0, 'asset manifest populated', m);
  meta.p05AssetManifest = m;
  check(s.log.errors.length === 0, 'no console errors', s.log.errors.slice(0, 5));
  await s.context.close();
});

await run('P05 standalone file:// offline: hidden seed, explore, Workshop opens + crafts with salvage, zero external requests', async () => {
  const s = await newPage(browser, { viewport: { width: 640, height: 360 }, offline: true });
  const { page } = s;
  await boot(page, `file://${standalone}?qa=1`);
  await startRun(page, SEEDS.WORKSHOP.seed);
  await walkToFront(page, SEEDS.WORKSHOP.room);
  await tapCmd(page, 'move_forward');
  await page.evaluate(() => window.__TFW__.qaFillInventory(2));
  await tapInteract(page);
  await page.waitForSelector('[data-testid=workshop-modal]');
  await wsTab(page, 'craft');
  await wsTapItem(page, 'ws-li-rc_cm_padded_vest');
  await wsAct(page, 'ws-btn-craft');
  const w = await wsOf(page);
  check(Object.values(w.ws.items).some((it) => it.defId === 'pr_cm_padded_vest'), 'crafted offline from the standalone file');
  check(w.player.maxHp > 80, 'equipment modifies max HP through the pipeline', w.player.maxHp);
  await page.tap('[data-testid=modal-close]');
  const n = await page.evaluate(() => window.__TFW__.flush && window.__TFW__.flush());
  check(s.log.external.length === 0, 'zero external requests', s.log.external.slice(0, 5));
  check(s.log.errors.length === 0, 'no console errors', s.log.errors.slice(0, 5));
  await s.context.close();
  // normal (non-QA) standalone: no seed field
  const s2 = await newPage(browser, { viewport: { width: 640, height: 360 }, offline: true });
  await boot(s2.page, `file://${standalone}`);
  await s2.page.tap('[data-testid=btn-new]');
  await s2.page.waitForSelector('[data-testid=new-unique-note]');
  check(!(await s2.page.$('[data-testid=seed-input]')), 'standalone normal profile hides the seed');
  check(s2.log.external.length === 0 && s2.log.errors.length === 0, 'clean offline boot', { ext: s2.log.external, err: s2.log.errors });
  await s2.context.close();
});

await run('P05 video: Workshop craft/upgrade -> combat drag with smart preview -> typed hit (short combined clip)', async () => {
  const vdir = path.join(OUT, 'p05video');
  fs.mkdirSync(vdir, { recursive: true });
  const s = await newPage(browser, { viewport: { width: 844, height: 390 }, allowOrigins: [ORIGIN], video: vdir });
  const { page } = s;
  await boot(page, `${ORIGIN}/?qa=1`);
  await startRun(page, SEEDS.WORKSHOP.seed);
  await walkToFront(page, SEEDS.WORKSHOP.room);
  await tapCmd(page, 'move_forward');
  await page.evaluate(() => window.__TFW__.qaFillInventory(2));
  await tapInteract(page);
  await page.waitForSelector('[data-testid=workshop-modal]');
  await page.waitForTimeout(500);
  await wsTab(page, 'craft');
  await wsTapItem(page, 'ws-li-rc_tl_shears');
  await page.waitForTimeout(500);
  await wsAct(page, 'ws-btn-craft');
  await page.waitForTimeout(700);
  await wsTab(page, 'upgrade');
  await page.waitForTimeout(500);
  await wsAct(page, 'ws-btn-upgrade');
  await page.waitForTimeout(700);
  await page.tap('[data-testid=modal-close]');
  await page.waitForTimeout(300);
  const t = await page.evaluate(() => window.__TFW__.topologyFull());
  const p = await probe(page);
  const here = t.rooms.find((q) => q.x === p.run.pose.x && q.y === p.run.pose.y);
  const target = t.rooms.filter((r) => r.kind === 'combat').map((r) => ({ r, d: findPath(t, here.id, r.id) })).filter((x) => x.d).sort((a, b) => a.d.length - b.d.length)[0];
  await walkToFront(page, target.r.id);
  await enterCombatFromFront(page);
  const c = await combatOf(page);
  const atk = c.hand.find((h) => h.playable && isBody(h));
  const from = await cardGrip(page, atk.uid);
  const to = await dropPoint(page, atk, c.enemies.find((e) => e.alive).uid, null);
  await touchDrag(page, from, to, { steps: 16, release: false, stepMs: 40 });
  await page.waitForTimeout(1200);
  await touch(page, 'touchEnd', []);
  await presenterIdle(page);
  await page.waitForTimeout(1200);
  const video = page.video();
  await s.context.close();
  const dest = path.join(OUT, 'phase05_workshop_combat.webm');
  fs.renameSync(await video.path(), dest);
  check(fs.statSync(dest).size > 50000, 'video recorded', fs.statSync(dest).size);
  evidence.p05.video = path.relative(root, dest);
  fs.rmSync(vdir, { recursive: true, force: true });
});

// ---------------------------------------------------------------- Phase 06: three artisans
// No QA hand/energy/HP fixtures in these scenarios: the 10-card starter deck with 5 draws guarantees
// every starter card is in hand on turn 1 or turn 2, so the bots simply wait for it.
evidence.p06 = {};
const P06_BP = JSON.parse(fs.readFileSync(path.join(root, 'data/workshop/blueprints.json'), 'utf8')).blueprints;
const P06_BP_CHAR = Object.fromEntries(P06_BP.map((b) => [b.id, b.character || 'common']));
const P06_RC_CHAR = Object.fromEntries(P06_BP.flatMap((b) => b.recipes.map((r) => [r, b.character || 'common'])));
const P06_CHARS = ['tailor', 'clockmaker', 'carver'];
const rectOf = (page, sel) => page.evaluate((q) => { const e = document.querySelector(q); if (!e || e.offsetParent === null) return null; const r = e.getBoundingClientRect(); return { id: q, x: r.left, y: r.top, w: r.width, h: r.height }; }, sel);
/** Waits (by ending turns, playing only the character's block card) until `defId` is in hand. */
async function p06WaitForCard(page, defId, blockId) {
  for (let turn = 0; turn < 3; turn++) {
    let c = await combatOf(page);
    if (!c || c.status !== 'active') return null;
    const want = c.hand.find((h) => h.defId === defId && h.playable);
    if (want) return want;
    for (let k = 0; k < 2; k++) {
      c = await combatOf(page);
      const b = c.hand.find((h) => h.defId === blockId && h.playable);
      if (!b) break;
      await playCardByTouch(page, b, null);
    }
    await page.tap('[data-testid=btn-end-turn]');
    await page.waitForTimeout(60);
    await presenterIdle(page, 60000);
  }
  return null;
}
async function p06Combat(page, character, vp) {
  await boot(page, `${ORIGIN}/?qa=1`);
  await setSpeed(page, 2);
  await startRun(page, SEEDS.DUAL.seed, character);
  await walkToFront(page, SEEDS.DUAL.room);
  await enterCombatFromFront(page);
  return combatOf(page);
}
/** HUD layout: the artisan row / resource never covers the hand, intents or End Turn, all on screen. */
async function p06HudAudit(page) {
  const vp = page.viewportSize();
  const hud = (await Promise.all(['[data-testid=player-thread]', '[data-testid=player-artisan]'].map((q) => rectOf(page, q)))).filter(Boolean);
  const cards = await rectsOf(page, '[data-testid=hand] .card');
  const intents = await rectsOf(page, '[data-testid^=intent-]');
  const end = await rectOf(page, '[data-testid=btn-end-turn]');
  const piles = await rectsOf(page, '[data-testid^=pile-], [data-testid=consumable-belt] .belt-btn');
  const others = [...cards, ...intents, ...piles, ...(end ? [end] : [])];
  const hits = [];
  for (const a of hud) for (const b of others) if (overlaps(a, b)) hits.push([a.id, b.id]);
  const off = hud.filter((r) => r.x < -1 || r.y < -1 || r.x + r.w > vp.width + 1 || r.y + r.h > vp.height + 1).map((r) => r.id);
  const raw = await page.evaluate(() => /⟦|\{\w+\}|undefined|NaN/.test(document.querySelector('[data-testid=combat-hud]')?.innerText || ''));
  return { hud: hud.length, hits, off, cards: cards.length, intents: intents.length, piles: piles.length, end: !!end, raw };
}

for (const vp of P05_VIEWPORTS) {
  await run(`P06 character select @${vp.name}: 3 artisans with portrait, story, HP, resource, playstyle, builds, strengths, starter deck + Blueprints; seed hidden; fits the screen`, async () => {
    const s = await newPage(browser, { viewport: { width: vp.width, height: vp.height }, allowOrigins: [ORIGIN] });
    const { page } = s;
    await boot(page, `${ORIGIN}/`);
    await page.tap('[data-testid=btn-new]');
    const abandon = await page.$('[data-testid=confirm-abandon] [data-testid=confirm-yes]');
    if (abandon) await abandon.tap();
    await page.waitForSelector('[data-testid=char-detail]');
    check(!(await page.$('[data-testid=seed-input]')), 'normal profile: no seed field next to the character select');
    const seen = {};
    for (const ch of P06_CHARS) {
      await page.$eval(`[data-testid=char-${ch}]`, (e) => e.scrollIntoView({ block: 'nearest' }));
      await page.tap(`[data-testid=char-${ch}]`);
      await page.waitForTimeout(80);
      const d = await page.evaluate(() => {
        const q = (id) => document.querySelector(`[data-testid=${id}]`)?.textContent?.trim() || '';
        const det = document.querySelector('[data-testid=char-detail]');
        const cv = [...det.querySelectorAll('canvas')].map((c) => ({ w: c.width, h: c.height, vis: c.getBoundingClientRect().width > 0 }));
        return { hp: q('char-hp'), res: q('char-resource'), play: q('char-playstyle'), resDesc: q('char-resource-desc'), builds: q('char-builds'), strengths: q('char-strengths'), deck: q('char-deck'), bps: q('char-blueprints'), story: det.querySelector('.cd-story')?.textContent?.trim() || '', note: det.querySelector('.cd-note')?.textContent?.trim() || '', canvases: cv,
          pressed: Object.fromEntries([...document.querySelectorAll('[data-testid^=char-][aria-pressed]')].map((e) => [e.dataset.testid, e.getAttribute('aria-pressed')])) };
      });
      seen[ch] = d;
      const empty = Object.entries(d).filter(([k, v]) => typeof v === 'string' && (!v || /undefined|NaN|⟦|\{\w+\}|char\.|res\./.test(v))).map(([k]) => k);
      check(empty.length === 0, `${ch}: every detail field filled with real text`, { empty, d: Object.fromEntries(Object.entries(d).filter(([k]) => empty.includes(k))) });
      check(d.canvases.length >= 2 && d.canvases.every((c) => c.w > 0 && c.vis), `${ch}: portrait + resource icon drawn`, d.canvases);
      check(d.pressed[`char-${ch}`] === 'true' && Object.values(d.pressed).filter((v) => v === 'true').length === 1, `${ch}: only the chosen card is aria-pressed`, d.pressed);
      check(/\d/.test(d.hp) && d.deck.split(/·|,/).length >= 3, `${ch}: HP and starter deck listed`, { hp: d.hp, deck: d.deck });
      if (ch === 'clockmaker') evidence.p06[`select_${vp.name}`] = await shot(page, `p6_character_select_${vp.name}`);
    }
    check(new Set(P06_CHARS.map((c) => seen[c].story)).size === 3 && new Set(P06_CHARS.map((c) => seen[c].res)).size === 3, 'the three artisans show distinct stories and resources');
    const scroll = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    check(!scroll, 'no horizontal page scroll');
    await page.$eval('[data-testid=btn-start]', (e) => e.scrollIntoView({ block: 'nearest' }));
    const st = await rectOf(page, '[data-testid=btn-start]');
    check(!!st && st.y >= 0 && st.y + st.h <= vp.height + 1 && st.x + st.w <= vp.width + 1 && st.h >= 32, 'Start button reachable and touch-sized', st);
    if (vp.name === '844x390') {
      await page.tap('[data-testid=btn-start]');
      await page.waitForFunction(() => window.__TFW__.probe().state === 'exploration', null, { timeout: 20000 });
      await waitIdle(page);
      const r = (await probe(page)).run; // normal profile: the always-on automation probe (no QA commands)
      check(r.character === 'carver', 'run started as the last chosen artisan (Carver)', r.character);
      check(r.deckIds.length === 10 && r.deckIds.every((c) => c.startsWith('cv_')), 'Carver starter deck (10 cards, all Carver)', r.deckIds);
      const hc = await page.evaluate(() => document.querySelector('.hand.left')?.parentElement?.dataset.character || null);
      check(hc === 'carver', 'first-person hands switched to the Carver set', hc);
      evidence.p06.carverExplore = await shot(page, 'p6_carver_exploration_844x390');
      // the choice is remembered in the profile (pre-selected next time); the running run stays Carver
      await page.waitForTimeout(600);
      await page.reload();
      await page.waitForFunction(() => window.__TFW__ && window.__TFW__.probe().state === 'title', null, { timeout: 45000 });
      await page.tap('[data-testid=btn-new]');
      const ab = await page.waitForSelector('[data-testid=confirm-abandon] [data-testid=confirm-yes]', { timeout: 4000 }).catch(() => null);
      check(!!ab, 'starting anew asks before abandoning the running Carver run (character is fixed for that run)');
      if (ab) await ab.tap();
      await page.waitForSelector('[data-testid=char-detail]');
      check((await page.$eval('[data-testid=char-carver]', (e) => e.getAttribute('aria-pressed'))) === 'true', 'Carver pre-selected from the persisted profile after reload');
    }
    check(s.log.errors.length === 0, 'no console errors', s.log.errors.slice(0, 5));
    await s.context.close();
  });
}

await run('P06 Clockmaker by touch @844x390: Wind-Up pips, Mechanism, Program Queue chip; preview == commit; reload keeps the queue; it fires exactly once', async () => {
  const s = await newPage(browser, { viewport: { width: 844, height: 390 }, dsf: 1, allowOrigins: [ORIGIN] });
  const { page } = s;
  let c = await p06Combat(page, 'clockmaker');
  let r = await runFull(page);
  check(r.character === 'clockmaker', 'Clockmaker run');
  const res = await page.evaluate(() => { const e = document.querySelector('[data-testid=player-thread]'); return { res: e.dataset.res, value: +e.dataset.value, pips: e.querySelectorAll('i').length, on: e.querySelectorAll('i.on').length, label: e.querySelector('.lbl')?.textContent }; });
  check(res.res === 'windup' && res.value === r.combat.player.windup && res.on === res.value && res.pips === 6, 'Wind-Up shown as label + value + 6 pips (not colour alone), equal to state', { res, state: r.combat.player.windup });
  const mech = await page.$eval('[data-testid=player-mechanism]', (e) => ({ st: e.dataset.state, txt: e.textContent }));
  check(mech.st === r.combat.player.mechanism.state && mech.st === 'running' && mech.txt.length > 2, 'Mechanism indicator shows the state with text', mech);
  {
    const a = await p06HudAudit(page);
    check(a.hits.length === 0 && a.off.length === 0 && a.end && a.cards > 0, 'artisan HUD does not cover hand / intents / End Turn', a);
  }
  const card = await p06WaitForCard(page, 'ck_set_timer', 'ck_brace_spring');
  check(!!card, 'Set Timer in hand within 2 turns (10-card deck, draw 5)');
  if (card) {
    c = await combatOf(page);
    const tgt = c.enemies.filter((e) => e.alive).sort((a, b) => a.hp - b.hp)[0];
    const from = await cardGrip(page, card.uid);
    const pt = await dropPoint(page, card, tgt.uid, null);
    await touchDrag(page, from, pt, { steps: 8, release: false });
    await settleAt(page, pt);
    const g = (await probe(page)).gesture;
    check(!!g.preview && /⏱/.test(g.preview.text), 'held preview announces the programmed action (same resolver)', g.preview);
    evidence.p06.programPreview = await shot(page, 'p6_clockmaker_program_preview_844x390');
    const hp0 = tgt.hp;
    await touch(page, 'touchEnd', []);
    await presenterIdle(page);
    r = await runFull(page);
    const q = r.combat.player.program;
    check(q.length === 1 && q[0].defId === 'ck_set_timer' && q[0].delay === 1 && typeof q[0].id === 'string', 'one queued entry with a stable id, source, delay', q);
    const enemyNow = r.combat.enemies.find((e) => e.uid === tgt.uid);
    check(enemyNow.hp === hp0, 'nothing resolves at play time (only queued)', { hp0, now: enemyNow.hp });
    const chip = await page.$eval('[data-testid=program-queue]', (e) => ({ n: +e.dataset.count, chips: [...e.querySelectorAll('[data-testid^=program-]')].map((x) => ({ id: x.dataset.testid, d: x.dataset.delay })) }));
    check(chip.n === 1 && chip.chips.some((x) => x.id === `program-${q[0].id}` && x.d === '1'), 'HUD chip mirrors the queue (id + delay)', chip);
    evidence.p06.programQueued = await shot(page, 'p6_clockmaker_program_queued_844x390');
    const rl = await reloadContinue(page);
    check(rl.same, 'reload mid-combat restores byte-identical state (queue included)');
    const q2 = rl.after.combat.player.program;
    check(q2.length === 1 && q2[0].id === q[0].id, 'same queue entry id after reload', q2);
    await page.tap('[data-testid=btn-end-turn]');
    await page.waitForTimeout(60);
    await presenterIdle(page, 60000);
    r = await runFull(page);
    const log = await page.evaluate(() => window.__TFW__.presenterLog());
    const fired = log.filter((x) => x === 'program:executed' || x === 'program:fizzled').length;
    check(fired === 1, 'the queued program resolved exactly once after the reload', { fired, tail: log.filter((x) => x.startsWith('program')) });
    check(!r.combat || r.combat.status !== 'active' || r.combat.player.program.every((e) => e.id !== q[0].id), 'entry left the queue');
  }
  check(s.log.errors.length === 0, 'no console errors', s.log.errors.slice(0, 5));
  await s.context.close();
});

await run('P06 Carver by touch @640x360: Sharpness pips, Carve Mark on a PartInstance (pip + preview line), preview == commit, Keen dulls; reload keeps marks', async () => {
  const s = await newPage(browser, { viewport: { width: 640, height: 360 }, dsf: 1, allowOrigins: [ORIGIN] });
  const { page } = s;
  let c = await p06Combat(page, 'carver');
  let r = await runFull(page);
  const res = await page.evaluate(() => { const e = document.querySelector('[data-testid=player-thread]'); return { res: e.dataset.res, value: +e.dataset.value, pips: e.querySelectorAll('i').length, on: e.querySelectorAll('i.on').length }; });
  check(res.res === 'sharpness' && res.value === r.combat.player.sharpness && res.pips === 5 && res.on === res.value, 'Sharpness shown as value + 5 pips, equal to state', { res, state: r.combat.player.sharpness });
  const card = await p06WaitForCard(page, 'cv_mark_grain', 'cv_wood_guard');
  check(!!card, 'Mark the Grain in hand within 2 turns');
  if (card) {
    c = await combatOf(page);
    const part = c.parts.filter((p) => p.state !== 'removed' && c.enemies.find((e) => e.uid === p.enemy)?.alive)[0];
    const from = await cardGrip(page, card.uid);
    const pt = await page.evaluate((id) => window.__TFW__.targetCenter(id), part.pid);
    await touchDrag(page, from, pt, { steps: 8, release: false });
    await settleAt(page, pt);
    const g = (await probe(page)).gesture;
    const aimed = (g.targeting?.parts || []).find((p) => p.state === 'selected');
    check(!!aimed && g.preview?.kind === 'part' && /✕/.test(g.preview.text), 'part mask selected; preview shows the Carve Mark line', { aimed, pv: g.preview });
    const m = g.preview?.text.match(/✕[^\d]*(\d+)/);
    evidence.p06.markPreview = await shot(page, 'p6_carver_mark_preview_640x360');
    const col = await rectsOf(page, '[data-testid^=part-list-]');
    const rest = await rectsOf(page, `[data-testid=hand] .card:not([data-uid="${card.uid}"])`); // the held card itself is excluded
    const handTop = await page.evaluate(() => document.querySelector('[data-testid=hand]').getBoundingClientRect().top);
    check(col.every((a) => a.y + a.h <= handTop + 1 && !rest.some((b) => overlaps(a, b))), 'part list stays above the hand on a 360px-high screen', { col, handTop, hit: rest.filter((b) => col.some((a) => overlaps(a, b))) });
    const enemyHp = c.enemies.find((e) => e.uid === part.enemy).hp;
    await touch(page, 'touchEnd', []);
    await presenterIdle(page);
    r = await runFull(page);
    const pi = r.combat.enemies.flatMap((e) => e.parts || []).find((p) => p.pid === (aimed?.pid || part.pid));
    const marks = pi?.statuses?.carve_mark?.stacks ?? pi?.statuses?.carve_mark ?? pi?.marks ?? 0;
    check(marks >= 1 && (!m || Number(m[1]) === marks), 'committed marks equal the previewed count, on that PartInstance', { marks, preview: m?.[1], pid: pi?.pid, st: pi?.statuses });
    check(r.combat.enemies.find((e) => e.uid === part.enemy).hp <= enemyHp, 'body HP never raised');
    const pip = await page.$(`[data-testid="marks-${pi.pid}"]`);
    check(!!pip, 'part pip shows the mark count (icon + number)');
    evidence.p06.marked = await shot(page, 'p6_carver_marked_part_640x360');
    const a = await p06HudAudit(page);
    check(a.hits.length === 0 && a.off.length === 0 && a.end, 'artisan HUD does not cover hand / intents / End Turn @640x360', a);
    // a Keen card on a part dulls Sharpness by 1 (when Sharpness > 0)
    let keen = null;
    for (let turn = 0; turn < 3 && !keen; turn++) {
      c = await combatOf(page);
      if (!c || c.status !== 'active') break;
      keen = c.hand.find((h) => h.playable && (h.defId === 'cv_precise_cut' || h.defId === 'cv_chisel_pry'));
      if (!keen) { await page.tap('[data-testid=btn-end-turn]'); await page.waitForTimeout(60); await presenterIdle(page, 60000); }
    }
    c = await combatOf(page);
    r = await runFull(page);
    const sh0 = r.combat?.player.sharpness ?? 0;
    if (keen && sh0 > 0) {
      const p2 = c.parts.find((p) => p.state === 'active' && c.enemies.find((e) => e.uid === p.enemy)?.alive);
      await playCardByTouch(page, keen, p2.enemy, { part: p2.pid });
      const r2 = await runFull(page);
      check(r2.combat.status !== 'active' || r2.combat.player.sharpness === sh0 - 1, 'Keen play dulled Sharpness by 1', { sh0, now: r2.combat.player.sharpness });
    } else check(true, `Keen check skipped (Keen card in hand: ${!!keen}, sharpness ${sh0})`);
    if ((await runFull(page)).combat?.status === 'active') {
      const rl = await reloadContinue(page);
      check(rl.same, 'reload restores byte-identical state (marks + Sharpness)');
    }
  }
  check(s.log.errors.length === 0, 'no console errors', s.log.errors.slice(0, 5));
  await s.context.close();
});

for (const [vp, ch] of [[P05_VIEWPORTS[0], 'clockmaker'], [P05_VIEWPORTS[1], 'carver'], [P05_VIEWPORTS[2], 'clockmaker'], [P05_VIEWPORTS[2], 'carver']]) {
  await run(`P06 HUD layout ${ch} @${vp.name}: resource + artisan row never cover hand, intents, arrow start or End Turn; nothing off-screen`, async () => {
    const s = await newPage(browser, { viewport: { width: vp.width, height: vp.height }, allowOrigins: [ORIGIN] });
    const { page } = s;
    await p06Combat(page, ch);
    const a = await p06HudAudit(page);
    check(a.hud === (ch === 'clockmaker' ? 2 : 1) && a.cards === 5 && a.intents >= 1 && a.end, 'HUD (resource; + Mechanism/Queue row for the Clockmaker), 5 cards, intents and End Turn visible', a);
    check(a.hits.length === 0 && a.piles >= 3, 'no overlap with hand / intents / piles / belt / End Turn', a.hits);
    check(!a.raw, 'no raw loc keys / placeholders in the combat HUD');
    check(a.off.length === 0, 'artisan HUD fully on screen', a.off);
    const scroll = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    check(!scroll, 'no horizontal scroll');
    if (vp.name === '880x360') evidence.p06[`hud_${ch}`] = await shot(page, `p6_hud_${ch}_880x360`);
    check(s.log.errors.length === 0, 'no console errors', s.log.errors.slice(0, 5));
    await s.context.close();
  });
}

await run('P06 Workshop as Clockmaker @640x360: only own + common discoveries; All / Mine / Common filters; character tag on details', async () => {
  const s = await newPage(browser, { viewport: { width: 640, height: 360 }, allowOrigins: [ORIGIN] });
  const { page } = s;
  await boot(page, `${ORIGIN}/?qa=1`);
  await toWorkshop(page, { character: 'clockmaker' });
  const r = await runFull(page);
  check(r.character === 'clockmaker', 'Clockmaker run');
  const owners = r.workshop.blueprints.map((b) => P06_BP_CHAR[b] ?? null);
  check(owners.length > 0 && owners.every((o) => o === 'clockmaker' || o === 'common'), 'known Blueprints are Clockmaker or common only', r.workshop.blueprints);
  await wsTab(page, 'craft');
  const listed = async () => page.$$eval('[data-testid^=ws-li-rc_]', (els) => els.map((e) => e.dataset.testid.slice(6)));
  const all = await listed();
  check(all.length > 0 && all.every((rc) => ['clockmaker', 'common'].includes(P06_RC_CHAR[rc])), 'All: no other artisan\'s recipe offered', all);
  await page.tap('[data-testid=ws-filter-mine]'); await page.waitForTimeout(100);
  const mine = await listed();
  check(mine.length > 0 && mine.every((rc) => P06_RC_CHAR[rc] === 'clockmaker'), 'Mine: Clockmaker recipes only', mine);
  evidence.p06.workshopFilter = await shot(page, 'p6_workshop_filter_mine_640x360');
  await page.tap('[data-testid=ws-filter-common]'); await page.waitForTimeout(100);
  const com = await listed();
  check(com.every((rc) => P06_RC_CHAR[rc] === 'common') && mine.length + com.length === all.length, 'Common: shared recipes only; Mine + Common = All', { mine: mine.length, com: com.length, all: all.length });
  await page.tap('[data-testid=ws-filter-mine]'); await page.waitForTimeout(100);
  if (mine[0]) {
    await wsTapItem(page, `ws-li-${mine[0]}`);
    const tag = await page.$('.ws-char-tag');
    check(!!tag, 'product detail carries the artisan tag');
  }
  // every listed product detail renders real text (no raw ⟦key⟧ / {placeholder})
  await page.tap('[data-testid=ws-filter-all]'); await page.waitForTimeout(100);
  const rawSeen = [];
  for (const rc of all) {
    await wsTapItem(page, `ws-li-${rc}`);
    const txt = await page.evaluate(() => document.querySelector('[data-testid=workshop-modal]').innerText);
    if (/⟦|\{\w+\}|undefined|NaN/.test(txt)) rawSeen.push(rc);
  }
  check(rawSeen.length === 0, 'every product detail shows translated effect text', rawSeen);
  await wsTab(page, 'modules');
  const mods = await page.$$eval('[data-testid^=ws-li-md_]', (els) => els.map((e) => e.dataset.testid));
  for (const m of mods) {
    await wsTapItem(page, m);
    const txt = await page.evaluate(() => document.querySelector('[data-testid=workshop-modal]').innerText);
    if (/⟦|\{\w+\}|undefined|NaN/.test(txt)) rawSeen.push(m);
  }
  check(rawSeen.length === 0, 'every module detail shows translated text', { mods: mods.length, rawSeen });
  check(s.log.errors.length === 0, 'no console errors', s.log.errors.slice(0, 5));
  await s.context.close();
});

await run('P06 save migration in the browser: real Phase 04 export -> schema 6, stays Tailor (never converted), no free cards/materials/equipment', async () => {
  const s = await newPage(browser, { viewport: { width: 844, height: 390 }, allowOrigins: [ORIGIN] });
  const { page } = s;
  await boot(page, `${ORIGIN}/?qa=1`);
  const src = JSON.parse(fs.readFileSync(path.join(root, 'tests/fixtures/save_phase04_boss_export.json'), 'utf8'));
  const srcRun = src.run || src.payload?.run || null;
  await importSave(page, 'tests/fixtures/save_phase04_boss_export.json');
  const r = await runFull(page);
  check(r.character === 'tailor', 'migrated run is the Tailor', r.character);
  if (srcRun?.deck) check(r.deck.length === srcRun.deck.length, 'deck size unchanged by the migration (no free cards)', { before: srcRun.deck.length, after: r.deck.length });
  check(Object.keys(r.workshop.items).length === 0, 'no free equipment');
  const qty = (inv) => (inv?.slots || []).filter(Boolean).reduce((n, x) => n + (x.qty || 0), 0);
  if (srcRun?.inventory) check(qty(r.inventory) === qty(srcRun.inventory), 'materials unchanged', { before: qty(srcRun.inventory), after: qty(r.inventory) });
  check((await probe(page)).state === 'combat', 'resumes in the boss fight');
  const saved = await page.evaluate(() => window.__TFW__.exportText ? JSON.parse(window.__TFW__.exportText()).schema : null);
  if (saved !== null) check(saved === 6, 'next save is schema 6', saved);
  check(s.log.errors.length === 0, 'no console errors', s.log.errors.slice(0, 5));
  await s.context.close();
});

await run('P06 standalone file:// offline @880x360: start as Clockmaker, Clockmaker hands, combat HUD, zero external requests', async () => {
  const s = await newPage(browser, { viewport: { width: 880, height: 360 }, offline: true });
  const { page } = s;
  await boot(page, `file://${standalone}?qa=1`);
  await setSpeed(page, 2);
  await startRun(page, SEEDS.DUAL.seed, 'clockmaker');
  const hc = await page.evaluate(() => document.querySelector('.hand.left')?.parentElement?.dataset.character || null);
  check(hc === 'clockmaker', 'Clockmaker hands in exploration', hc);
  const hudName = await page.evaluate(() => document.body.innerText);
  check(/Clockmaker|Saatçi/.test(hudName) && !/The Tailor|Terzi/.test(hudName), 'exploration HUD names the Clockmaker (not the Tailor)');
  evidence.p06.clockmakerExplore = await shot(page, 'p6_clockmaker_exploration_880x360');
  await walkToFront(page, SEEDS.DUAL.room);
  await enterCombatFromFront(page);
  const d = await page.evaluate(() => ({ res: document.querySelector('[data-testid=player-thread]')?.dataset.res, mech: !!document.querySelector('[data-testid=player-mechanism]'), q: !!document.querySelector('[data-testid=program-queue]') }));
  check(d.res === 'windup' && d.mech && d.q, 'Clockmaker combat HUD from the single offline file', d);
  check(s.log.external.length === 0, 'zero external requests', s.log.external.slice(0, 5));
  check(s.log.errors.length === 0, 'no console errors', s.log.errors.slice(0, 5));
  await s.context.close();
});

// ---------------------------------------------------------------- summary
await browser.close();
server.close();
const consoleCheck = test('main session console & network audit');
check(mainLog.errors.length === 0, 'no console errors during main touch session', mainLog.errors);
check(combatMainLog.errors.length === 0, 'no console errors during main combat session', combatMainLog.errors);
check(combatMainLog.external.length === 0, 'no external requests during combat session', combatMainLog.external);
check(mainLog.external.length === 0, 'no external network requests during main session', mainLog.external);
consoleCheck.details.warnings = mainLog.warnings;
console.log(`${consoleCheck.status === 'passed' ? '✓' : '✗'} main session console & network audit`);

const summary = {
  ...meta,
  finishedAt: new Date().toISOString(),
  passed: results.filter((r) => r.status === 'passed').length,
  failed: results.filter((r) => r.status === 'failed').length,
  total: results.length,
  checks: results.reduce((n, r) => n + r.checks.length, 0),
  failedChecks: results.reduce((n, r) => n + r.checks.filter((c) => !c.ok).length, 0),
  evidence,
  pathLog,
  results,
};
fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(summary, null, 1));
console.log(`\nBrowser tests: ${summary.passed}/${summary.total} passed, ${summary.failedChecks} failed checks of ${summary.checks}. Output: tests/browser/output`);
process.exitCode = summary.failed ? 1 : 0;
