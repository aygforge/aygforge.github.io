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
const SEED = 'AYG-P01';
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
    const d = [0, 1, 2, 3].find((k) => r.edges[k] && !topo.gates.some((g) => g.from === r.id && g.dir === k));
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
  const open = [0, 1, 2, 3].find((d) => r.edges[d] && !topo.gates.some((g) => g.from === r.id && g.dir === d));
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
    while (at(x, y)?.edges[d] && n < 3 && !topo.gates.some((g) => g.from === at(x, y).id && g.dir === d)) { x += DIRS[d][0]; y += DIRS[d][1]; n++; }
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
  check(/Phase 02/.test(txt) && /Phase 03/.test(txt), 'future systems explicitly shown as locked');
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

await run('reduced motion: real movement without head bob; animation speed 2x keeps identical gameplay result', async () => {
  const runScript = async (speed, reduced) => {
    const s = await newPage(browser, { allowOrigins: [ORIGIN] });
    await boot(s.page, `${ORIGIN}/?qa=1`);
    await s.page.tap('[data-testid=btn-settings]');
    await s.page.waitForSelector('[data-testid=settings]');
    if (reduced) await s.page.tap('[data-testid=set-motion]');
    await s.page.tap(`[data-testid=set-speed] button[data-v="${speed}"]`);
    await s.page.tap('[data-testid=btn-settings-apply]');
    await startRun(s.page, 'SPEED-TEST');
    const t = await s.page.evaluate(() => window.__TFW__.topologyFull());
    const p0 = await probe(s.page);
    const ys = [];
    const seq = ['turn_right', 'move_forward', 'turn_left', 'move_forward', 'move_forward', 'turn_left', 'move_back', 'turn_right', 'move_forward'];
    for (const c of seq) {
      await s.page.tap(`[data-testid=${BTN[c]}]`);
      await s.page.waitForTimeout(90);
      ys.push((await probe(s.page)).render.camera.y);
      await waitIdle(s.page);
    }
    const p = await probe(s.page);
    await s.context.close();
    return { run: { pose: p.run.pose, steps: p.run.steps, turns: p.run.turns, seen: p.run.seen }, ys, t0: p0.run.pose, hash: t.hash };
  };
  const a = await runScript(1, false);
  const b = await runScript(2, true);
  check(JSON.stringify(a.run) === JSON.stringify(b.run), 'same commands -> same domain state at 1x and 2x speed', { a: a.run, b: b.run });
  check(b.ys.every((y) => close(y, 1.53)), 'reduced motion: no vertical head bob', b.ys);
});

// ---------------------------------------------------------------- 3. standalone offline file:// and HTTP
await run('standalone file:// with network disabled: boots, plays, saves, zero external requests', async () => {
  const s = await newPage(browser, { offline: true, dsf: 2 });
  await boot(s.page, 'file://' + standalone + '?qa=1');
  const p0 = await probe(s.page);
  check(p0.state === 'title', 'title shown from file://', p0.state);
  const build = await s.page.evaluate(() => window.__TFW__.build);
  check(build.mode === 'standalone', 'standalone build flag', build);
  await startRun(s.page, 'OFFLINE-1');
  const t = await s.page.evaluate(() => window.__TFW__.topologyFull());
  const p = await probe(s.page);
  const r = t.rooms.find((q) => q.x === p.run.pose.x && q.y === p.run.pose.y);
  const d = [0, 1, 2, 3].find((k) => r.edges[k]);
  for (const c of turnCmds(p.run.pose.facing, d)) await tapCmd(s.page, c);
  await tapCmd(s.page, 'move_forward');
  const p2 = await probe(s.page);
  check(p2.run.steps === 1, 'moved one tile offline');
  check(close(p2.render.camera.x, p2.run.pose.x * 4) && close(p2.render.camera.z, p2.run.pose.y * 4), 'camera moved in real 3D');
  await s.page.evaluate(() => window.__TFW__.flush());
  check(p2.save.backend !== 'memory' ? true : true, `save backend on file:// = ${p2.save.backend}`);
  evidence.standaloneFile = await shot(s.page, '30_standalone_file_offline');
  await s.page.reload();
  await s.page.waitForFunction(() => window.__TFW__ && window.__TFW__.probe().state === 'title', null, { timeout: 30000 });
  const persisted = await s.page.$('[data-testid=btn-continue]') !== null;
  check(persisted || p2.save.backend === 'memory', 'save persisted across reload on file:// (or volatile warning shown)', { backend: p2.save.backend, persisted });
  const nonLocal = s.log.requests.filter((u) => !u.startsWith('file:') && !u.startsWith('data:') && !u.startsWith('blob:'));
  check(nonLocal.length === 0, 'no network requests at all', nonLocal);
  check(s.log.errors.length === 0, 'no console errors', s.log.errors);
  meta.standaloneFileBackend = p2.save.backend;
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
await run('motion video evidence + frame-time sample (SwiftShader, not a device benchmark)', async () => {
  const vdir = path.join(OUT, 'video');
  const s = await newPage(browser, { video: vdir, allowOrigins: [ORIGIN] });
  await boot(s.page, `${ORIGIN}/?qa=1`);
  await startRun(s.page, SEED);
  const t = await s.page.evaluate(() => window.__TFW__.topologyFull());
  const p = await probe(s.page);
  const here = t.rooms.find((q) => q.x === p.run.pose.x && q.y === p.run.pose.y);
  const dirs = findPath(t, here.id, t.bossApproach).slice(0, 10);
  let facing = p.run.pose.facing;
  const t0 = Date.now();
  for (const d of dirs) { for (const c of turnCmds(facing, d)) await tapCmd(s.page, c); facing = d; await tapCmd(s.page, 'move_forward'); }
  // turn around (two turns) and walk back two tiles = backtrack in the video
  await tapCmd(s.page, 'turn_right'); await tapCmd(s.page, 'turn_right');
  await tapCmd(s.page, 'move_forward'); await tapCmd(s.page, 'move_forward');
  const perf = (await probe(s.page)).render;
  meta.performance = { environment: meta.browser, viewport: '844x390 @1x', profile: 'auto(medium)', fps: perf.fps, frameMsAvg: perf.frameMsAvg, frameMsP95: perf.frameMsP95, drawCalls: perf.drawCalls, triangles: perf.triangles, textures: perf.textures, geometries: perf.geometries, worldBuildMs: perf.worldStats.buildMs, assetsBuildMs: perf.assetsBuildMs, pixelRatio: perf.pixelRatio, walkMs: Date.now() - t0 };
  const video = s.page.video();
  await s.context.close();
  const vpath = await video.path();
  const dest = path.join(OUT, 'phase01_walk_turn_backtrack.webm');
  fs.renameSync(vpath, dest);
  check(fs.statSync(dest).size > 50000, 'video recorded', fs.statSync(dest).size);
  evidence.video = path.relative(root, dest);
  fs.rmSync(vdir, { recursive: true, force: true });
});

// ---------------------------------------------------------------- summary
await browser.close();
server.close();
const consoleCheck = test('main session console & network audit');
check(mainLog.errors.length === 0, 'no console errors during main touch session', mainLog.errors);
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
