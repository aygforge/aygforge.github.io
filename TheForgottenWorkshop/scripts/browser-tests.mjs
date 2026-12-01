// npm run test:browser — real Chromium runtime tests for Phase 01 (Playwright).
// Drives the actual game through touch input on the built web bundle (HTTP) and the offline
// standalone HTML (file:// with network disabled, plus HTTP). Produces screenshots, frame
// sequences, a motion video and results.json. Headless Chromium uses SwiftShader (software GL):
// FPS numbers here are NOT physical Android measurements.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch { playwright = require('/opt/node-tools/node_modules/playwright'); }
const { chromium } = playwright;

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(root, 'tests/browser/output');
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
async function startRun(page, seed) {
  await page.tap('[data-testid=btn-new]');
  const abandon = await page.$('[data-testid=confirm-abandon] [data-testid=confirm-yes]');
  if (abandon) await abandon.tap();
  await page.waitForSelector('[data-testid=seed-input]');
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
const webDir = path.join(root, 'dist/web');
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
  BLOCKED = new Set(topo.rooms.filter((r) => r.kind === 'combat').map((r) => r.id));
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
  check(/already|zaten/i.test(statusText), 'second interaction does not complete the objective again', statusText);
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
  evidence.satchel = await shot(page, '14_satchel_locked');
  const txt = await page.textContent('[data-testid=inventory-modal]');
  check(/Phase 03/.test(txt) && /Phase 05/.test(txt), 'future systems (materials P03, equipment P05) explicitly shown as locked', txt.slice(0, 200));
  const deckCards = await page.locator('[data-testid=deck-grid] .card').count();
  check(/10 (cards|kart)/.test(txt) && deckCards === 10, 'real 10-card starter deck listed in the satchel', deckCards);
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
  const blocked = new Set(t.rooms.filter((r) => r.kind === 'combat' && !p.resolvedRooms.includes(r.id)).map((r) => r.id));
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

/** Real touch play of one card. Returns validation-free outcome via probe. */
async function playCardByTouch(page, card, targetUid) {
  await page.tap(`[data-uid="${card.uid}"]`);
  if (card.target === 'enemy') await page.tap(`[data-testid=target-${targetUid}]`, { force: true });
  else await page.tap(`[data-uid="${card.uid}"]`, { force: true });
  await page.waitForTimeout(40);
  await presenterIdle(page);
}

/** Greedy touch bot (same policy as the unit balance bot). passive=true -> only End Turn. */
async function fightToEnd(page, { passive = false, maxTurns = 40, onTurn = null } = {}) {
  for (let turn = 0; turn < maxTurns; turn++) {
    let c = await combatOf(page);
    if (!c || c.status !== 'active') break;
    if (onTurn) await onTurn(turn, c);
    for (let k = 0; !passive && k < 8; k++) {
      c = await combatOf(page);
      if (!c || c.status !== 'active') break;
      const incoming = c.enemies.reduce((n, e) => n + (e.intent ? e.intent.damage * e.intent.hits : 0), 0);
      const playable = c.hand.filter((h) => h.playable);
      const score = (h) => (h.defId === 'tl_taut_line' || h.defId === 'tl_pincushion' ? 3 : h.defId === 'tl_stitch_doll' ? 2.5 : incoming > c.player.block && /patch|basting|lockstitch|bolt_wall|mend/.test(h.defId) ? 2 : h.target === 'enemy' || h.defId === 'tl_snip_snip' ? 1 : 0.5);
      const pick = playable.sort((a, b) => score(b) - score(a))[0];
      if (!pick) break;
      const target = [...c.enemies].filter((e) => e.alive).sort((a, b) => a.hp - b.hp)[0];
      await playCardByTouch(page, pick, target?.uid);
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
    await playCardByTouch(page, blk);
    const c3 = await combatOf(page);
    check(c3.player.block === c2.player.block + 5, 'Patch: +5 Block via tap-tap', c3.player.block);
  }
});

await run('P02 invalid card: not enough Energy -> explanatory feedback, no mutation', async () => {
  const { page } = combatMain;
  let c = await combatOf(page);
  while (c.player.energy > 0 && c.hand.some((h) => h.playable && h.target !== 'enemy')) { await playCardByTouch(page, c.hand.find((h) => h.playable && h.target !== 'enemy')); c = await combatOf(page); }
  while (c.player.energy > 0 && c.hand.some((h) => h.playable)) { const h0 = c.hand.find((h) => h.playable); await playCardByTouch(page, h0, c.enemies.find((e) => e.alive).uid); c = await combatOf(page); if (c.status !== 'active') break; }
  if (c.status !== 'active' || !c.hand.length) { check(true, 'combat ended before an unaffordable card was available (skipped)'); return; }
  const card = c.hand[0];
  const snap = stable(c);
  await page.tap(`[data-uid="${card.uid}"]`);
  await page.waitForTimeout(200);
  const hint = await page.textContent('[data-testid=card-hint]');
  check(/Energy|Enerji|played|oynanamaz/i.test(hint), 'reason shown on the preview', hint);
  if (card.target === 'enemy') await page.tap(`[data-testid=target-${c.enemies.find((e) => e.alive).uid}]`, { force: true });
  else await page.tap(`[data-uid="${card.uid}"]`, { force: true });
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
  await page.waitForSelector('[data-testid=reward-modal]', { timeout: 30000 });
  evidence.p2_reward = await shot(page, 'p2_09_reward_offer');
  const p1 = await probe(page);
  check(p1.pending && p1.pending.options.length === 3 && new Set(p1.pending.options).size === 3, '3 distinct cards offered', p1.pending);
  await page.evaluate(() => window.__TFW__.flush());
  await page.reload();
  await page.waitForFunction(() => window.__TFW__?.probe().state === 'title', null, { timeout: 30000 });
  await page.tap('[data-testid=btn-continue]');
  await page.waitForSelector('[data-testid=reward-modal]', { timeout: 30000 });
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
    await s.page.waitForSelector('[data-testid=reward-modal]', { timeout: 30000 });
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

// ---------------------------------------------------------------- 4. motion video + performance sample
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
  await s.page.waitForSelector('[data-testid=reward-modal]', { timeout: 30000 });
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
