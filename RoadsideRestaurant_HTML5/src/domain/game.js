// Oyun çekirdeği: komut veriyolu + sabit tick. UI, personel ve test botu aynı komutları kullanır.
import { Bus } from '../core/bus.js';
import { TILE, CLOSE_TICK, clone, TPM } from '../core/util.js';
import { MAP_RANK, FURNITURE, CROPS } from '../content/data.js';
import { getMap, gardenCell } from '../world/maps.js';
import { furnSize, px, py, cellOf, newState } from './state.js';
import { navGrid, walkable, around, findPath, stepActor } from './nav.js';
import * as eco from './economy.js';
import * as kit from './kitchen.js';
import * as srv from './service.js';
import * as stf from './staff.js';
import * as nat from './nature.js';
import * as plc from './placement.js';
import * as prg from './progress.js';
import * as day from './day.js';
import { checkInvariants } from './invariants.js';

const PLAYER_SPD = 4.5; // px/tick
export const TUT = ['crate', 'fuel', 'cook', 'take', 'bar', 'open', 'seat', 'tray', 'serve', 'pay', 'order'];

const own = {
  move(G, { dx = 0, dy = 0 }) { const P = G.S.player; const l = Math.hypot(dx, dy); P.input = l > 0.01 ? [dx / Math.max(1, l), dy / Math.max(1, l)] : [0, 0]; if (l > 0.01) P.path = null; return G.ok(); },
  walkTo(G, { cells }) {
    const S = G.S, P = S.player, g = navGrid(S, P.map), [cx, cy] = cellOf(P);
    if (P.act || S.fishing.cast) return G.err('err.busy');
    const p = findPath(g, cx, cy, cells); if (!p) return G.err('err.noPath');
    P.path = p.length ? p : [[cx, cy]]; // zaten hedef karede: ortasına yanaş, yoksa kenarda kalıp erişemeyebilir
    P.input = [0, 0]; return G.ok({ n: p.length });
  },
  stop(G) { G.S.player.path = null; G.S.player.input = [0, 0]; return G.ok(); },
  travel(G, { map }) { // hızlı seyahat: yalnız kapalıyken, 8 oyun dakikası
    const S = G.S;
    if (MAP_RANK[map] === undefined) return G.err('err.invalid');
    if (S.rank < MAP_RANK[map]) return G.err('err.rank', { r: MAP_RANK[map] });
    if (S.open || srv.guestsInside(S).length) return G.err('err.closeFirst');
    if (S.player.batch || S.player.tray.length) return G.err('err.handsBusy');
    if (S.fishing.cast || S.player.act) return G.err('err.busy');
    if (map === S.player.map) return G.err('err.here');
    const m = getMap(map, S), sp = m.fast || (map === 'inn' ? m.spawn.homestead : m.spawn.inn);
    Object.assign(S.player, { map, x: px(sp[0]), y: py(sp[1]), path: null, input: [0, 0], dir: 'd' });
    S.clock = Math.min(CLOSE_TICK, S.clock + 8 * TPM); S.visited[map] = 1;
    G.emit('mapChange', { map, fast: true }); return G.ok();
  },
  setOption(G, { pace, autoCatch, priceAdj }) {
    const S = G.S;
    if (pace !== undefined) { if (!['calm', 'normal'].includes(pace)) return G.err('err.invalid'); S.pace = pace; }
    if (autoCatch !== undefined) S.autoCatch = !!autoCatch;
    if (priceAdj !== undefined) { if (S.rank < 4 || !Number.isInteger(priceAdj) || Math.abs(priceAdj) > 10) return G.err('err.invalid'); S.priceAdj = priceAdj; }
    return G.ok();
  },
  skipTutorial(G) { G.S.tut.done = true; G.emit('tutorial', { done: true }); return G.ok(); },
  selectSeed(G, { seed }) { G.S.player.seed = seed; return G.ok(); },
  flag(G, { key }) { if (!/^seen_[a-z0-9_]{1,24}$/.test(key)) return G.err('err.invalid'); G.S.flags[key] = 1; return G.ok(); },
};
const COMMANDS = { ...eco.commands, ...kit.commands, ...srv.commands, ...stf.commands, ...nat.commands, ...plc.commands, ...prg.commands, ...day.commands, ...own };
const GUARDED = new Set(['sleep', 'order', 'shopBuy', 'pay', 'takeCrate', 'claimQuest', 'claimChapter', 'readStory', 'buyUpgrade', 'hire', 'place', 'moveFurn', 'storeFurn', 'undoPlace']);

export class Game {
  constructor(state, { dev = false } = {}) { this.S = state || newState(); this.bus = new Bus(); this.dev = dev; this.pathBudget = 8; this.diags = []; this.depth = 0; this.safe = null; if (!this.S.visitPlan.list.length) day.planVisits(this.S); }
  static create(seed, name, opt) { return new Game(newState(seed, name), opt); }
  on(t, f) { return this.bus.on(t, f); }
  emit(t, d) { this.bus.emit(t, d); }
  ok(o = {}) { return { ok: true, ...o }; }
  err(e, p = {}) { return { ok: false, err: e, p }; }
  diag(kind, data) { this.diags.push({ kind, tick: this.S.tick, day: this.S.day, ...data }); if (this.diags.length > 100) this.diags.shift(); this.emit('diag', { kind, ...data }); }
  fact(f) { prg.fact(this, f); }
  tut(step) { const t = this.S.tut; if (t.done) return; if (!t.did) t.did = {}; t.did[step] = 1; while (t.step < TUT.length && t.did[TUT[t.step]]) t.step++; if (t.step >= TUT.length) { t.done = true; this.emit('tutorial', { done: true }); } else this.emit('tutorial', { step: TUT[t.step] }); }

  cmd(name, args = {}) {
    const fn = COMMANDS[name]; if (!fn) return this.err('err.invalid');
    if (this.depth) return this.err('err.busy'); // yeniden giriş engeli
    this.depth++;
    const back = GUARDED.has(name) ? JSON.stringify(this.S) : null;
    let r;
    try { r = fn(this, args || {}); if (back && r.ok) { const bad = checkInvariants(this.S); if (bad) throw new Error('invariant:' + bad); } } catch (e) {
      if (back) { const old = JSON.parse(back); for (const k of Object.keys(this.S)) delete this.S[k]; Object.assign(this.S, old); this.S.layoutRev++; }
      this.bus.clear(); this.diag('cmd_error', { name, msg: String(e && e.message) }); r = this.err('err.internal');
      if (this.dev) { this.depth--; throw e; }
    }
    this.depth--; this.bus.flush();
    return r;
  }
  // ---- Hedef dikdörtgeni ve yakınlık ----
  targetRect(id) {
    const S = this.S, m = getMap(S.player.map, S);
    const cust = S.customers.find((c) => c.id === id);
    if (cust) { if (cust.map !== S.player.map) return null; const c = cellOf(cust); return [c[0] * TILE, c[1] * TILE, TILE, TILE]; }
    if (id.startsWith('garden:')) { if (S.player.map !== 'homestead') return null; const [x, y] = gardenCell(+id.slice(7)); return [x * TILE, y * TILE, TILE, TILE]; }
    const f = S.furn.find((q) => q.uid === id);
    if (f) { if (S.player.map !== 'inn') return null; const [w, h] = furnSize(f); return [f.x * TILE, f.y * TILE, w * TILE, h * TILE]; }
    const p = m.props.find((q) => q.t === id) || m.points.find((q) => q.id === id);
    if (p) return [p.x * TILE, p.y * TILE, (p.w || 1) * TILE, (p.h || 1) * TILE];
    return null;
  }
  near(id, range = 15) {
    const r = this.targetRect(id); if (!r) return false;
    const P = this.S.player, y = P.y - 3, dx = Math.max(r[0] - P.x, 0, P.x - r[0] - r[2]), dy = Math.max(r[1] - y, 0, y - r[1] - r[3]);
    return Math.hypot(dx, dy) <= range;
  }
  approach(id) { // hedefe yaklaşma hücreleri
    const S = this.S, r = this.targetRect(id); if (!r) return [];
    const g = navGrid(S, S.player.map), x = r[0] / TILE, y = r[1] / TILE, w = r[2] / TILE, h = r[3] / TILE;
    if (id.startsWith('garden:')) { const c = [[x, y + 1], [x, y - 1], [x - 1, y], [x + 1, y], [x, y]].filter(([a, b]) => walkable(g, a, b)); return c; }
    const p = getMap(S.player.map, S).points.find((q) => q.id === id); if (p && p.from) return [p.from];
    return around(g, x, y, w, h);
  }
  tick() {
    const S = this.S; if (this.depth) return; this.depth++;
    this.pathBudget = 8;
    try {
      S.tick++; S.playTicks++;
      if (S.clock < CLOSE_TICK) { S.clock++; if (S.clock === CLOSE_TICK) this.emit('nightfall', {}); }
      this.tickPlayer(); nat.tickNature(this); kit.tickKitchen(this); plc.tickCraft(this);
      srv.tickSpawn(this); srv.tickCustomers(this); stf.tickStaff(this);
      if (this.dev) { const bad = checkInvariants(S); if (bad) throw new Error('invariant:' + bad); }
      else if (S.tick % 100 === 0) { const bad = checkInvariants(S); if (bad) { this.diag('invariant', { bad }); if (this.safe) { const o = JSON.parse(this.safe); for (const k of Object.keys(S)) delete S[k]; Object.assign(S, o); S.layoutRev++; this.safe = null; } } else this.safe = S.tick % 1200 === 0 ? JSON.stringify(S) : this.safe; }
    } finally { this.depth--; }
    this.bus.flush();
  }
  tickPlayer() {
    const S = this.S, P = S.player;
    if (P.act || S.fishing.cast) { P.moving = false; if (S.fishing.cast && (P.input[0] || P.input[1])) { S.fishing.cast = null; this.emit('fishMiss', { early: true }); } return; }
    const g = navGrid(S, P.map), bx = P.x, by = P.y;
    if (P.path) {
      let left = PLAYER_SPD;
      while (left > 0 && P.path.length) {
        const [cx, cy] = P.path[0], tx = px(cx), ty = py(cy), dx = tx - P.x, dy = ty - P.y, d = Math.hypot(dx, dy);
        if (d <= left) { P.x = tx; P.y = ty; P.path.shift(); left -= d; } else { P.x += (dx / d) * left; P.y += (dy / d) * left; left = 0; }
        if (d > 0.1) P.dir = Math.abs(dx) > Math.abs(dy) + 0.1 ? (dx > 0 ? 'r' : 'l') : dy > 0 ? 'd' : 'u';
      }
      if (!P.path.length) P.path = null;
    } else if (P.input[0] || P.input[1]) {
      const [ix, iy] = P.input;
      this.slide(g, P, ix * PLAYER_SPD, iy * PLAYER_SPD);
      P.dir = Math.abs(ix) > Math.abs(iy) ? (ix > 0 ? 'r' : 'l') : iy > 0 ? 'd' : 'u';
    }
    P.moving = Math.abs(P.x - bx) + Math.abs(P.y - by) > 0.05;
    this.checkPortal();
  }
  slide(g, P, dx, dy) {
    const hit = (x, y) => { for (const [a, b] of [[x - 5, y - 5], [x + 5, y - 5], [x - 5, y + 3], [x + 5, y + 3]]) if (!walkable(g, Math.floor(a / TILE), Math.floor(b / TILE))) return true; return false; };
    if (dx && !hit(P.x + dx, P.y)) P.x += dx;
    else if (dx && Math.abs(dy) < 0.4) { const cy = Math.floor(P.y / TILE), cx = Math.floor((P.x + Math.sign(dx) * 9) / TILE); for (const t of [cy, cy - 1, cy + 1]) if (walkable(g, cx, t) && walkable(g, Math.floor(P.x / TILE), t) && Math.abs(py(t) - P.y) < 13) { const s = Math.sign(py(t) - P.y) * Math.min(2.4, Math.abs(py(t) - P.y)); if (s && !hit(P.x, P.y + s)) P.y += s; break; } }
    if (dy && !hit(P.x, P.y + dy)) P.y += dy;
    else if (dy && Math.abs(dx) < 0.4) { const cx = Math.floor(P.x / TILE), cy = Math.floor((P.y + (dy > 0 ? 7 : -9)) / TILE); for (const t of [cx, cx - 1, cx + 1]) if (walkable(g, t, cy) && walkable(g, t, Math.floor(P.y / TILE)) && Math.abs(px(t) - P.x) < 13) { const s = Math.sign(px(t) - P.x) * Math.min(2.4, Math.abs(px(t) - P.x)); if (s && !hit(P.x + s, P.y)) P.x += s; break; } }
  }
  checkPortal() {
    const S = this.S, P = S.player, m = getMap(P.map, S), [cx, cy] = cellOf(P);
    const p = m.portals.find((q) => q.cells.some(([x, y]) => x === cx && y === cy)); if (!p) return;
    if (S.rank < MAP_RANK[p.to]) { // kilitli yol: geri it, gerekçeyi göster
      P.path = null; const sp = m.spawn[p.to] || [cx, cy]; const back = { l: [1, 0], r: [-1, 0], u: [0, 1], d: [0, -1] }[p.dir]; P.x += back[0] * 14; P.y += back[1] * 14; if (!sp) return;
      this.emit('portalLocked', { to: p.to, rank: MAP_RANK[p.to] }); return;
    }
    const from = P.map, sp = getMap(p.to, S).spawn[from];
    Object.assign(P, { map: p.to, x: px(sp[0]), y: py(sp[1]), path: null }); S.visited[p.to] = 1;
    P.dir = p.dir;
    this.emit('mapChange', { map: p.to, from });
  }
}
export { clone, FURNITURE, CROPS, stepActor };
