// Orb Drop simulation. Pure: input env + orb + aim + seed -> identical outcome. No drawing, no Date, no Math.random.
import { CFG } from '../core/config.js';
import { Rng } from '../core/rng.js';
import { ELEMENTS, EL_INDEX, ROLES, REACT_PAIR, EL } from '../data/elements.js';
import { ORB_BY_ID } from '../data/orbs.js';
import { MOD_BY_ID, isMetal, tierValue } from '../data/mods.js';
import { FORGE_BY_ID } from '../data/forges.js';

const C = CFG.board, DT = C.dt;
export const PORTAL_W = C.w / 6;

// ---------- board ----------
export function launchXs(env) {
  const f = FORGE_BY_ID[env.forge]; let xs = f.launch.slice();
  if (env.agg('snapPlus')) { const a = xs[0], b = xs[xs.length - 1]; xs = [Math.max(16, a - 22), ...xs, Math.min(C.w - 16, b + 22)]; }
  return xs;
}
export function buildBoard(env) {
  const f = FORGE_BY_ID[env.forge], circles = [], segs = [], sensors = [], fields = []; let n = 0;
  const elOf = e => e === 'aff' ? env.affinity : e === 'b0' ? env.biomeEls[0] : e === 'b1' ? env.biomeEls[1] : e;
  for (const [x, y] of f.pegs) circles.push({ i: n++, kind: 'peg', x, y, r: C.pegR });
  for (const [x, y] of f.stones) circles.push({ i: n++, kind: 'stone', x, y, r: C.pegR + 2 });
  for (const [x, y, e] of f.crystals) circles.push({ i: n++, kind: 'crystal', x, y, r: C.crystalR, el: elOf(e), aff: e === 'aff' });
  for (const [x1, y1, x2, y2] of f.segs) segs.push({ i: n++, kind: 'rail', x1, y1, x2, y2 });
  for (let k = 1; k < 6; k++) segs.push({ i: n++, kind: 'divider', x1: k * PORTAL_W, y1: C.divTop, x2: k * PORTAL_W, y2: C.h + 20 });
  const mods = [];
  env.mods.forEach((m, slot) => {
    if (!m || slot >= env.slotsOpen) return;
    const def = MOD_BY_ID[m.id], [x, y] = f.slots[slot];
    const b = { i: n++, kind: 'mod', x, y, mod: def, tier: m.tier, slot, v: tierValue(def, m.tier), fresh: !!m.fresh };
    b.cap = def.cap ? def.cap + (m.tier === 3 ? 1 : 0) : 0;
    b.capCast = def.capCast ? def.capCast + (m.tier === 3 && !def.cap ? 1 : 0) : 0;
    mods.push(b);
    switch (def.shape) {
      case 'crystal': b.r = C.crystalR + 1; circles.push(b); break;
      case 'node': case 'bouncer': b.r = C.modR; circles.push(b); break;
      case 'field': b.r = 7; circles.push(b); fields.push(b); break;
      case 'vaneL': b.kind = 'mod'; segs.push(Object.assign(b, { x1: x + 13, y1: y - 9, x2: x - 13, y2: y + 9 })); break;
      case 'vaneR': segs.push(Object.assign(b, { x1: x - 13, y1: y - 9, x2: x + 13, y2: y + 9 })); break;
      case 'ramp': segs.push(Object.assign(b, x < C.w / 2 ? { x1: x - 14, y1: y - 8, x2: x + 14, y2: y + 8, dir: 1 } : { x1: x + 14, y1: y - 8, x2: x - 14, y2: y + 8, dir: -1 })); break;
      case 'gate': segs.push(Object.assign(b, { x1: x - 14, y1: y, x2: x + 14, y2: y, oneWay: true })); break;
      case 'chip': b.r = 9; sensors.push(b); break;
      default: b.r = C.sensorR; sensors.push(b);
    }
  });
  return { forge: f, circles, segs, sensors, fields, mods, soft: f.soft || null, portals: f.portals };
}

// ---------- cast ----------
export function startCast(env, orbId, aim, seed, opt = {}) {
  const board = opt.board || buildBoard(env), def = ORB_BY_ID[orbId], xs = launchXs(env);
  const rng = new Rng(seed);
  const fx = { ...def.fx };
  let mass = def.mass, rest = def.rest;
  if (fx.chaos) {
    if (opt.chaos === 'surge') { fx.surge = 3; fx.surgeE = 2; } else { mass = 1.8; rest = 0.62; fx.breakE = 5; }
  }
  const c = {
    env, board, orbDef: def, fx, t: 0, tick: 0, orbs: [], results: [], gold: 0, arkana: 0, collisions: 0, returns: 0, splits: 0, rescues: 0, capHit: false,
    crystalHits: 0, maxLive: 0, modUse: {}, waveUse: { ...env.waveUse }, broken: {}, bankOut: 0, ev: [], quiet: !!opt.quiet, done: false, nextId: 1, first: {}, maxE: 0, trig: {}, contacts: new Set()
  };
  const idx = Math.max(0, Math.min(xs.length - 1, aim | 0));
  const heavy = mass >= 1.4;
  let jit = opt.noJitter ? 0 : (rng.next() * 2 - 1) * C.jitter;
  jit *= (fx.steady || 1) * (board.forge.fx.steady || 1) * (env.agg('jitterCut') ? 1 - env.agg('jitterCut') / 100 : 1);
  const mk = (x, vx) => ({
    id: c.nextId++, x, y: C.launchY, vx, vy: 30, px: x, py: C.launchY, r: def.radius, mass, rest, heavy, E: 0, el: new Array(8).fill(0), hits: new Map(), gen: 0, ret: 0,
    age: 0, slow: 0, low: C.launchY, lowT: 0, state: 'live', ghost: fx.ghost ? fx.ghost + env.agg('ghostPlus') : 0, passed: new Set(), surge: fx.surge || 0, crystals: 0, kinds: new Set(),
    lastCrystal: false, modHits: {}, firstContact: false, fastPegs: 0, slowPeg: false, high: false, reasons: {}, delay: 0, sib: 0, echo: fx.echo ? 1 : 0, col: 0
  });
  const o = mk(xs[idx], jit);
  c.orbs.push(o);
  addE(c, o, def.E, 'orb');
  if (env.levelE) addE(c, o, env.levelE, 'level');
  if (fx.startEl) addEl(c, o, fx.startEl, fx.startN);
  if (env.agg('affStart')) addEl(c, o, env.affinity, env.agg('affStart'));
  if (env.agg('launchE')) addE(c, o, env.agg('launchE'), 'P011');
  if (heavy) { if (board.forge.fx.heavyE) addE(c, o, board.forge.fx.heavyE, 'forge'); if (env.agg('heavyE')) addE(c, o, env.agg('heavyE'), 'P019'); }
  if (env.firstOfWave) {
    if (env.agg('firstOrbE')) addE(c, o, env.agg('firstOrbE'), 'P018');
    if (env.agg('threeFam') && new Set(board.mods.map(m => m.mod.fam)).size >= 3) addE(c, o, env.agg('threeFam'), 'P087');
    if (env.bonusE) addE(c, o, env.bonusE, 'P100');
    if (board.forge.fx.firstEl) addEl(c, o, board.forge.fx.firstEl, board.forge.fx.firstN);
  }
  if (env.freeNormal && env.agg('emptySlotE') && board.mods.length < env.slotsOpen) addE(c, o, env.agg('emptySlotE'), 'P088');
  for (const m of board.mods) if (m.mod.trig === 'launch') launchMod(c, o, m);
  if (fx.twin) {
    const b = mk(xs[idx], -jit);
    b.E = Math.floor(o.E / 2); o.E -= b.E; b.el = o.el.map(v => v / 2); o.el = b.el.slice(); b.reasons = { twin: b.E }; o.gen = b.gen = 1;
    o.x -= 9; b.x += 9; o.px = o.x; b.px = b.x; o.sib = b.sib = 1; b.firstContact = false; c.orbs.push(b);
  }
  c.maxLive = c.orbs.length;
  return c;
}
function ev(c, e) { if (!c.quiet) c.ev.push(e); }
function addE(c, o, n, why) {
  if (!n) return;
  o.E = Math.max(0, o.E + n); o.reasons[why] = (o.reasons[why] || 0) + n; if (o.E > c.maxE) c.maxE = o.E;
  ev(c, { k: 'E', x: o.x, y: o.y, n, why, o: o.id });
  if (!o.high && o.E >= 25 && c.env.agg('highE')) { o.high = true; addE(c, o, c.env.agg('highE'), 'P014'); }
}
function addEl(c, o, el, n) { if (!n) return; const i = EL_INDEX[el]; o.el[i] = Math.max(0, o.el[i] + n); ev(c, { k: 'el', x: o.x, y: o.y, el, n, o: o.id }); }
function ranked(o) { return o.el.map((v, i) => [v, i]).filter(a => a[0] > 0).sort((a, b) => b[0] - a[0] || a[1] - b[1]); }
// counters: per orb, per cast, per wave
function allow(c, o, m, commit = true) {
  if (m.cap && (o.modHits[m.i] || 0) >= m.cap) return false;
  if (m.capCast && (c.modUse[m.i] || 0) >= m.capCast) return false;
  if (m.mod.capWave && (c.waveUse[m.mod.id] || 0) >= m.mod.capWave) return false;
  if (commit) {
    o.modHits[m.i] = (o.modHits[m.i] || 0) + 1; c.modUse[m.i] = (c.modUse[m.i] || 0) + 1;
    if (m.mod.capWave) c.waveUse[m.mod.id] = (c.waveUse[m.mod.id] || 0) + 1;
    c.trig[m.mod.id] = (c.trig[m.mod.id] || 0) + 1;
    ev(c, { k: 'mod', x: m.x, y: m.y, id: m.mod.id, slot: m.slot, fam: m.mod.fam });
    if (m.tier === 3 && !c.first.t3 && c.env.agg('t3First')) { c.first.t3 = 1; addE(c, o, c.env.agg('t3First'), 'P089'); }
    if (m.fresh && !c.first['f' + m.i] && c.env.agg('swapE')) { c.first['f' + m.i] = 1; addE(c, o, c.env.agg('swapE'), 'P090'); }
  }
  return true;
}
function launchMod(c, o, m) {
  const e = c.env;
  if (m.mod.fx === 'batteryE') { if (e.firstOfWave && allow(c, o, m)) addE(c, o, m.v, m.mod.id); }
  else if (m.mod.fx === 'bankE') { if (e.bank > 0 && allow(c, o, m)) addE(c, o, Math.min(e.bank, m.v), m.mod.id); }
  else if (m.mod.fx === 'artisan') { if (e.artisanReady && allow(c, o, m)) { c.arkana += m.v; c.artisanUsed = true; ev(c, { k: 'A', x: m.x, y: m.y, n: m.v }); } }
}
function globals(c, trig, fn) { for (const m of c.board.mods) if (m.mod.trig === trig) fn(m); }
function gainGold(c, x, y, n) { c.gold += n; ev(c, { k: 'G', x, y, n }); }

export function splitOrb(c, o, share, delay = 0, mirror = false) {
  const live = c.orbs.filter(q => q.state !== 'done').length;
  if (live >= C.maxActive || o.gen >= C.maxGen || o.E < C.minSplitE) return null;
  const e = Math.max(3, Math.floor(o.E * share)); if (o.E - e < 3) return null;
  const b = { ...o, id: c.nextId++, hits: new Map(), modHits: { ...o.modHits }, kinds: new Set(o.kinds), passed: new Set(), reasons: { split: e }, el: o.el.map(v => v * share), E: e, crystals: 0, age: o.age, slow: 0, low: o.y, lowT: 0, col: 0, echo: 0 };
  o.E -= e; o.el = o.el.map(v => v * (1 - share)); o.gen++; b.gen = o.gen; o.sib = b.sib = o.sib || o.id;
  const sp = Math.max(120, Math.abs(o.vx));
  if (mirror) { o.vx = -sp; b.vx = sp; } else b.vx = o.vx > 0 ? -sp : sp;
  b.vy = o.vy * 0.7 - 40; b.px = b.x; b.py = b.y;
  if (delay) { b.state = 'delay'; b.delay = delay; }
  c.orbs.push(b); c.splits++;
  const n = c.orbs.filter(q => q.state !== 'done').length; if (n > c.maxLive) c.maxLive = n;
  ev(c, { k: 'split', x: o.x, y: o.y });
  if (c.splits === 1) { if (c.board.forge.fx.splitE) addE(c, b, c.board.forge.fx.splitE, 'forge'); if (c.env.agg('splitE')) addE(c, b, c.env.agg('splitE'), 'P029'); }
  globals(c, 'split', m => { if (allow(c, b, m)) addE(c, b, m.v, m.mod.id); });
  return b;
}
function goBack(c, o, v) {
  if (o.ret >= C.maxReturns) return false;
  o.ret++; c.returns++; o.vy = -v; o.low = 0; o.lowT = o.age;
  ev(c, { k: 'return', x: o.x, y: o.y });
  const a = c.env.agg;
  if (a('returnE')) addE(c, o, a('returnE'), 'P020');
  if (a('returnFlat')) addE(c, o, a('returnFlat'), 'P030');
  if (c.returns === 1 && c.board.forge.fx.returnE) addE(c, o, c.board.forge.fx.returnE, 'forge');
  globals(c, 'return', m => { if (allow(c, o, m)) addE(c, o, m.v, m.mod.id); });
  return true;
}
function crystalHit(c, o, el, n, x, y, modV) {
  const a = c.env.agg; c.crystalHits++; o.crystals++; o.kinds.add(el);
  let pts = n; const fk = 'crys_' + el;
  if (a(fk) && !c.first[fk]) { c.first[fk] = 1; pts += a(fk); }
  addEl(c, o, el, pts); addE(c, o, CFG.energy.crystalE, 'crystal');
  ev(c, { k: 'crystal', x, y, el });
  if (o.surge > 0) { o.surge--; addE(c, o, c.fx.surgeE, 'surge'); }
  if (o.lastCrystal) globals(c, 'crystal', m => { if (m.mod.fx === 'resonate' && allow(c, o, m)) addE(c, o, m.v, m.mod.id); });
  if (o.kinds.size >= 3) globals(c, 'crystal', m => { if (m.mod.fx === 'tripleE' && allow(c, o, m)) addE(c, o, m.v, m.mod.id); });
  if (o.crystals === 3 && a('threeCrystalE')) addE(c, o, a('threeCrystalE'), 'P015');
  if (o.echo && !c.board.mods.some(m => m.mod.fam === 'cycle' && m.mod.trig === 'hit')) { if (splitOrb(c, o, 0.5)) o.echo = 0; }
  o.lastCrystal = true;
}
function modHit(c, o, m, speed) {
  const d = m.mod, a = c.env.agg;
  if (d.trig !== 'hit') return;
  const pushMul = (!c.first.push && a('firstModPush')) ? 1 + a('firstModPush') / 100 : 1;
  const vane = c.fx.vane || 1;
  const fire = () => { if (!allow(c, o, m)) return false; c.first.push = 1; return true; };
  switch (d.fx) {
    case 'crystal': if (fire()) crystalHit(c, o, d.params.el, m.v, m.x, m.y); break;
    case 'secondEl': { const r = ranked(o); const t = r[1] ? ELEMENTS[r[1][1]] : c.env.affinity; if (fire()) addEl(c, o, t, m.v); break; }
    case 'neutralize': { const r = ranked(o); if (r.length > 1) { let s = 0; for (let i = 1; i < r.length; i++) s += r[i][0]; if (s >= 1 && fire()) { for (let i = 1; i < r.length; i++) o.el[r[i][1]] = 0; addE(c, o, Math.min(m.v, Math.floor(s)), d.id); } } break; }
    case 'energy': if (fire()) addE(c, o, m.v, d.id); break;
    case 'fastE': if (speed > d.params.speed && fire()) addE(c, o, m.v, d.id); break;
    case 'heavyE': if (fire()) addE(c, o, o.heavy ? m.v : 1, d.id); break;
    case 'slowE': if (speed < d.params.speed && fire()) addE(c, o, m.v, d.id); break;
    case 'overflowE': if (o.E > d.params.min && fire()) addE(c, o, m.v, d.id); break;
    case 'pushL': if (fire()) o.vx = -Math.max(Math.abs(o.vx) * 0.4, m.v * vane * pushMul); break;
    case 'pushR': if (fire()) o.vx = Math.max(Math.abs(o.vx) * 0.4, m.v * vane * pushMul); break;
    case 'ramp': if (fire()) o.vx = (m.dir || 1) * m.v * vane * pushMul; break;
    case 'bounceUp': if (fire()) o.vy = -m.v * pushMul; break;
    case 'cushion': if (fire()) { o.vx *= m.v; o.vy *= m.v; } break;
    case 'roller': if (fire()) { o.vx = (o.vx >= 0 ? 1 : -1) * (Math.abs(o.vx) * 0.5 + m.v * pushMul); o.vy *= 0.45; } break;
    case 'gate': if (fire()) addE(c, o, m.v, d.id); break;
    case 'brake': { if (speed > m.v && fire()) { const k = m.v / speed; o.vx *= k; o.vy *= k; } break; }
    case 'split': if (allow(c, o, m, false) && splitOrb(c, o, d.params.share + (m.tier - 1) * 0.05)) fire(); break;
    case 'mirror': if (allow(c, o, m, false) && splitOrb(c, o, d.params.share, 0, true)) { fire(); if (m.tier > 1) addE(c, o, m.tier - 1, d.id); } break;
    case 'hatch': if (allow(c, o, m, false) && splitOrb(c, o, d.params.share + (m.tier - 1) * 0.05, d.params.delay)) fire(); break;
    case 'echoUp': if (allow(c, o, m, false) && goBack(c, o, Math.min(720, m.v))) fire(); break;
    case 'lift': if (o.E < m.v && allow(c, o, m, false) && goBack(c, o, 640)) fire(); break;
    case 'spring': if (allow(c, o, m, false) && goBack(c, o, Math.min(640, m.v))) fire(); break;
    case 'infuse': if (fire()) { const t = EL_INDEX[d.params.el], r = ranked(o).filter(x => x[1] !== t); if (r.length) { const w = r[r.length - 1]; o.el[w[1]] = Math.max(0, w[0] - m.v); } addEl(c, o, d.params.el, m.v); } break;
    case 'prismMix': if (fire()) { const r = ranked(o); if (!r.length) addEl(c, o, c.env.affinity, m.v); for (const x of r.slice(0, 2)) addEl(c, o, ELEMENTS[x[1]], m.v); } break;
    case 'focus': if (fire()) addEl(c, o, c.env.affinity, m.v); break;
    case 'wildPush': if (fire()) { const i = c.board.portals.indexOf(c.env.leastRole), tx = (i + 0.5) * PORTAL_W; o.vx += (tx > o.x ? 1 : -1) * m.v * pushMul; } break;
  }
  if (o.echo && d.fam === 'cycle' && splitOrb(c, o, 0.5)) o.echo = 0;
}
function contact(c, o, b, speed) {
  const h = o.hits.get(b.i), now = c.t;
  if (h && now - h.t < C.hitCooldown) { h.t = now; return false; }
  const n = h ? h.n + 1 : 1; o.hits.set(b.i, { t: now, n });
  c.collisions++; o.col++;
  const a = c.env.agg;
  if (!c.contacts.has(b.i)) {
    c.contacts.add(b.i);
    globals(c, 'contact', m => { if (allow(c, o, m)) gainGold(c, m.x, m.y, m.v); });
  }
  if (b.kind === 'peg' || b.kind === 'stone' || b.kind === 'rail') {
    o.lastCrystal = false;
    if (n <= C.maxHitsPerPeg) {
      if (speed > 300 && o.fastPegs < 2 && a('fastPegE')) { o.fastPegs++; addE(c, o, a('fastPegE'), 'P012'); }
      if (speed < 150 && !o.slowPeg && a('slowPegE')) { o.slowPeg = true; addE(c, o, a('slowPegE'), 'P013'); }
    }
    ev(c, { k: 'peg', x: o.x, y: o.y, s: speed, i: b.i });
  } else if (b.kind === 'crystal') { if (n <= C.maxHitsPerPeg) crystalHit(c, o, b.el, CFG.energy.crystalEl, b.x, b.y); else ev(c, { k: 'peg', x: o.x, y: o.y, s: speed, i: b.i }); }
  else if (b.kind === 'mod') { modHit(c, o, b, speed); if (isMetal(b.mod)) globals(c, 'metal', m => { if (allow(c, o, m)) addE(c, o, m.v, m.mod.id); }); }
  globals(c, 'capNear', m => { if (c.collisions >= Math.max(20, m.mod.params.min - (m.tier - 1) * 4) && o.state === 'live' && allow(c, o, m)) { addE(c, o, m.v, m.mod.id); rescue(c, o, false); } });
  return true;
}
function rescue(c, o, stuck = true) {
  if (o.state !== 'live') return;
  o.state = 'rescue'; c.rescues += stuck ? 1 : 0;
  let i = Math.max(0, Math.min(5, Math.floor(o.x / PORTAL_W)));
  if (stuck) globals(c, 'rescue', m => { if (allow(c, o, m)) { addE(c, o, m.v, m.mod.id); i = c.board.portals.indexOf(c.env.focusRole); } });
  o.tx = (i + 0.5) * PORTAL_W; ev(c, { k: 'rescue', x: o.x, y: o.y });
}
function bounce(o, nx, ny, e, fr) {
  const vn = o.vx * nx + o.vy * ny; if (vn >= 0) return;
  const tx = o.vx - vn * nx, ty = o.vy - vn * ny;
  o.vx = tx * (1 - fr) - vn * e * nx; o.vy = ty * (1 - fr) - vn * e * ny;
}
function collide(c, o) {
  const B = c.board, R = B.forge.rest, env = c.env;
  const fr = o.heavy && env.agg('heavyDrag') ? C.drag * 0.5 : C.drag;
  if (o.x < o.r) { o.x = o.r; if (o.vx < 0) o.vx = -o.vx * C.restWall; } else if (o.x > C.w - o.r) { o.x = C.w - o.r; if (o.vx > 0) o.vx = -o.vx * C.restWall; }
  if (o.y < o.r) { o.y = o.r; if (o.vy < 0) o.vy = -o.vy * 0.3; }
  for (const b of B.circles) {
    if (c.broken[b.i]) continue;
    const dx = o.x - b.x, dy = o.y - b.y, rr = o.r + b.r, d2 = dx * dx + dy * dy;
    if (d2 >= rr * rr) continue;
    if (o.ghost > 0 && b.kind === 'peg') { if (!o.passed.has(b.i)) { o.passed.add(b.i); } continue; }
    if (o.passed.has(b.i)) continue;
    const d = Math.sqrt(d2) || 0.001; let nx = dx / d, ny = dy / d;
    if (Math.abs(nx) < 0.06) { nx = ((o.id + b.i) & 1 ? 1 : -1) * 0.12; ny = ny < 0 ? -0.9928 : 0.9928; }
    const speed = Math.sqrt(o.vx * o.vx + o.vy * o.vy);
    o.x = b.x + nx * rr; o.y = b.y + ny * rr;
    let e = C.restPeg * o.rest * R;
    if (!o.firstContact && env.agg('firstRest')) e = Math.min(1, e + env.agg('firstRest') / 100);
    o.firstContact = true;
    if (b.kind === 'stone' && c.fx.breakE && !c.broken[b.i]) { // only heavy orbs break stones; they pass through
      c.broken[b.i] = 1; addE(c, o, c.fx.breakE, 'stone'); ev(c, { k: 'break', x: b.x, y: b.y }); o.vx *= 0.8; o.vy *= 0.8; contact(c, o, b, speed); continue;
    }
    bounce(o, nx, ny, b.kind === 'crystal' || b.kind === 'mod' ? e * 0.9 : e, fr);
    contact(c, o, b, speed);
    if (o.state !== 'live') return;
  }
  for (const s of B.segs) {
    const ax = s.x2 - s.x1, ay = s.y2 - s.y1, L = ax * ax + ay * ay;
    let u = ((o.x - s.x1) * ax + (o.y - s.y1) * ay) / L; u = u < 0 ? 0 : u > 1 ? 1 : u;
    const cx = s.x1 + ax * u, cy = s.y1 + ay * u, dx = o.x - cx, dy = o.y - cy, rr = o.r + 2, d2 = dx * dx + dy * dy;
    if (d2 >= rr * rr) continue;
    const speed = Math.sqrt(o.vx * o.vx + o.vy * o.vy);
    if (s.oneWay && o.vy > 0) { contact(c, o, s, speed); continue; }
    const d = Math.sqrt(d2) || 0.001, nx = dx / d, ny = dy / d;
    o.x = cx + nx * rr; o.y = cy + ny * rr;
    bounce(o, nx, ny, s.kind === 'divider' ? 0.35 : 0.5 * o.rest, fr * 0.6);
    if (s.kind !== 'divider') contact(c, o, s, speed);
    if (o.state !== 'live') return;
  }
  for (const m of B.sensors) {
    const dx = o.x - m.x, dy = o.y - m.y; if (dx * dx + dy * dy < m.r * m.r && m.mod.trig === 'hit') contact(c, o, m, Math.sqrt(o.vx * o.vx + o.vy * o.vy));
  }
}
function land(c, o) {
  const pi = Math.max(0, Math.min(5, Math.floor(o.x / PORTAL_W))), role = c.board.portals[pi], env = c.env, a = env.agg;
  const x = (pi + 0.5) * PORTAL_W, y = C.portalY;
  if (c.board.forge.fx.topTwo) for (const r of ranked(o).slice(0, 2)) o.el[r[1]] += c.board.forge.fx.topTwo;
  let rk = ranked(o);
  if (c.fx.prism && rk.length) addE(c, o, c.fx.prism * Math.min(2, rk.length), 'prism');
  if (env.firstPortal && !c.first.portal && a('firstPortalE')) addE(c, o, a('firstPortalE'), 'P016');
  if (o.E < 12 && a('lowPortalE')) addE(c, o, a('lowPortalE'), 'P017');
  if (a('twinRes') && rk.length > 1 && rk[0][0] - rk[1][0] <= 2) addE(c, o, a('twinRes'), 'P039');
  c.first.portal = 1;
  let why = 'charge', el;
  if (!rk.length) { el = env.affinity; why = 'affinity'; }
  else {
    const top = rk.filter(r => Math.abs(r[0] - rk[0][0]) < 1e-6).map(r => ELEMENTS[r[1]]);
    if (top.length > 1) { el = top.includes(env.affinity) ? env.affinity : top[0]; why = 'tie'; } else el = top[0];
  }
  const key = role + ':' + el;
  globals(c, 'portal', m => {
    const f = m.mod.fx;
    if (f === 'keyRole') { if (role === m.mod.params.role && allow(c, o, m)) addE(c, o, m.v, m.mod.id); }
    else if (f === 'mergeBeacon') { if (env.owned.has(key) && allow(c, o, m)) addE(c, o, m.v, m.mod.id); }
    else if (f === 'scout') { if (role === env.focusRole && allow(c, o, m)) gainGold(c, x, y, m.v); }
    else if (f === 'sibling') { if (o.sib) { c.sibs = c.sibs || {}; c.sibs[o.sib] = (c.sibs[o.sib] || 0) + 1; if (c.sibs[o.sib] === 2 && allow(c, o, m)) addE(c, o, m.v, m.mod.id); } }
  });
  if (a('beaconE') && env.owned.has(key)) addE(c, o, a('beaconE'), 'P046');
  globals(c, 'portal', m => { if (m.mod.fx === 'seal' && o.E >= m.mod.params.min && allow(c, o, m)) gainGold(c, x, y, m.v); });
  const E = Math.round(o.E), allow3 = env.allow3 && !c.used3;
  const units = convertEnergy(E, allow3);
  if (units[0].star === 3) c.used3 = true;
  if (E >= CFG.energy.star2plus && a('e50Gold')) gainGold(c, x, y, a('e50Gold'));
  let tag = null; rk = ranked(o);
  if (rk.length > 1 && rk[1][0] >= rk[0][0] * 0.6) tag = pairTag(ELEMENTS[rk[0][1]], ELEMENTS[rk[1][1]]);
  // left-over energy above the reached threshold feeds the Charge Bank for the next cast
  const th = [0, CFG.energy.two, CFG.energy.star2, CFG.energy.star2plus, CFG.energy.star3].filter(v => v <= E).pop();
  c.bankOut = Math.max(c.bankOut, Math.min(6, E - th));
  o.state = 'done';
  const res = { orb: o.id, portal: pi, role, el, why, E, units, reasons: o.reasons, charge: o.el.map(v => Math.round(v * 10) / 10), tag };
  c.results.push(res); ev(c, { k: 'portal', x, y, role, el, E, units });
}
export function convertEnergy(E, allow3) {
  const T = CFG.energy;
  if (E >= T.star3 && allow3) return [{ star: 3, n: 1 }];
  if (E >= T.star2plus) return [{ star: 2, n: 1 }, { star: 1, n: 2 }];
  if (E >= T.star2) return [{ star: 2, n: 1 }];
  if (E >= T.two) return [{ star: 1, n: 2 }];
  return [{ star: 1, n: 1 }];
}
export function pairTag(e1, e2) {
  const s1 = EL[e1].status, s2 = EL[e2].status;
  for (const k in REACT_PAIR) { const p = REACT_PAIR[k]; if ((p[0] === s1 && p[1] === s2) || (p[0] === s2 && p[1] === s1)) return k; }
  return null;
}
export function stepCast(c) {
  if (c.done) return;
  c.t += DT; c.tick++;
  const env = c.env, early = env.agg('earlyRescue');
  for (let k = 0; k < c.orbs.length; k++) {
    const o = c.orbs[k]; if (o.state === 'done') continue;
    o.px = o.x; o.py = o.y; o.age += DT;
    if (o.state === 'delay') { o.delay -= DT; if (o.delay <= 0) o.state = 'live'; continue; }
    if (o.state === 'rescue') {
      o.vx = (o.tx - o.x) * 7; o.vy = C.rescueSpeed; o.x += o.vx * DT; o.y += o.vy * DT;
      if (o.y >= C.portalY) { o.x = o.tx; land(c, o); }
      continue;
    }
    let ax = 0, ay = C.gravity * (c.fx.grav || 1);
    for (const f of c.board.fields) {
      const dx = f.x - o.x, dy = f.y - o.y, d = Math.sqrt(dx * dx + dy * dy), R = f.mod.params.range;
      if (d < R && d > 4) { const s = (f.mod.fx === 'attract' ? 1 : -1) * f.v * (1 - d / R) * (1 + env.agg('magnetPct') / 100); ax += dx / d * s; ay += dy / d * s * 0.6; if (!o.modHits[f.i]) { o.modHits[f.i] = 1; c.trig[f.mod.id] = (c.trig[f.mod.id] || 0) + 1; ev(c, { k: 'mod', x: f.x, y: f.y, id: f.mod.id, slot: f.slot, fam: f.mod.fam }); if (f.mod.fx === 'attract') globals(c, 'metal', m => { if (allow(c, o, m)) addE(c, o, m.v, m.mod.id); }); } }
    }
    if (c.fx.magnetic) for (const m of c.board.mods) if (isMetal(m.mod)) {
      const dx = m.x - o.x, dy = m.y - o.y, d = Math.sqrt(dx * dx + dy * dy); if (d < 70 && d > 12) { const s = 480 * (1 - d / 70) * (1 + env.agg('magnetPct') / 100); ax += dx / d * s; ay += dy / d * s * 0.5; }
    }
    if (c.board.soft) { const [sx, sy, sr] = c.board.soft; if ((o.x - sx) ** 2 + (o.y - sy) ** 2 < sr * sr) { o.vx *= 0.97; o.vy *= 0.96; } }
    o.vx += ax * DT; o.vy += ay * DT;
    const sp = Math.sqrt(o.vx * o.vx + o.vy * o.vy); if (sp > C.vmax) { o.vx *= C.vmax / sp; o.vy *= C.vmax / sp; }
    const n = Math.max(1, Math.ceil(Math.min(sp, C.vmax) * DT / 2.5));
    for (let i = 0; i < n && o.state === 'live'; i++) { o.x += o.vx * DT / n; o.y += o.vy * DT / n; collide(c, o); if (o.y >= C.portalY && o.vy > -50) break; }
    if (o.ghost > 0 && o.passed.size >= o.ghost) { const last = [...o.passed].pop(), b = c.board.circles.find(q => q.i === last); if (!b || Math.hypot(o.x - b.x, o.y - b.y) > o.r + b.r) o.ghost = 0; }
    if (o.state !== 'live') continue;
    if (o.y >= C.portalY) { land(c, o); continue; }
    // unstick: gentle deterministic nudge, then safe rescue
    if (o.vx * o.vx + o.vy * o.vy < C.slowSpeed * C.slowSpeed) { o.slow += DT; if (o.slow > (early ? 0.2 : C.slowTime)) { o.slow = 0; o.vx = ((o.id + c.tick) & 1 ? 1 : -1) * 70; o.vy = -60; } } else o.slow = 0;
    if (o.y > o.low + 1) { o.low = o.y; o.lowT = o.age; }
    if (o.age - o.lowT > (early ? 1.6 : 2.4) || c.t > C.maxTime - 0.9) rescue(c, o, true);
  }
  if (c.collisions >= C.maxCollisions && !c.capHit) { c.capHit = true; for (const o of c.orbs) if (o.state === 'live' || o.state === 'delay') { o.state = 'live'; rescue(c, o, false); } }
  if (c.orbs.every(o => o.state === 'done')) c.done = true;
}
export function runCast(env, orbId, aim, seed, opt = {}) {
  const c = startCast(env, orbId, aim, seed, { quiet: true, ...opt });
  let guard = 0; while (!c.done && guard++ < 2000) stepCast(c);
  return c;
}
export function previewPath(env, orbId, aim, board, chaos) {
  const c = startCast(env, orbId, aim, 1, { quiet: true, noJitter: true, board, chaos }), pts = [];
  const n = Math.round(C.previewTime / DT);
  for (let i = 0; i < n && !c.done; i++) { stepCast(c); if (i % 6 === 5) pts.push(c.orbs.filter(o => o.state !== 'done').map(o => [o.x, o.y])); }
  return pts;
}
// honest odds: independent trial seeds, never the real upcoming one
export function estimate(env, orbId, aim, n, salt, board, chaos) {
  const roles = Object.fromEntries(ROLES.map(r => [r, 0])), els = {}; let E = 0, tot = 0, min = 999, max = 0, raw = 0;
  for (let i = 0; i < n; i++) {
    const c = runCast(env, orbId, aim, ((salt + 1) * 7919 + i * 104729 + aim * 31) >>> 0, { board, chaos });
    for (const r of c.results) { roles[r.role]++; els[r.el] = (els[r.el] || 0) + 1; E += r.E; tot++; min = Math.min(min, r.E); max = Math.max(max, r.E); for (const u of r.units) raw += u.n * Math.pow(3, u.star - 1); }
  }
  for (const r in roles) roles[r] /= tot; for (const e in els) els[e] /= tot;
  return { roles, els, E: E / tot, min, max, orbs: tot / n, raw: raw / n };
}
