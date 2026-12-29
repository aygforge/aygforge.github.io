// Weapon attack styles, friendly projectiles, companions and courier actives.
import { TAU, angDiff, segDist } from '../core/math.js';
import { val } from '../content/skills.js';
import { solidAt, los } from '../world/arena.js';
const MAXS = 180;
function shot(sim, o) {
  if (sim.shots.length >= MAXS) return null; const p = sim.player, st = sim.st, sp = o.spd ?? st.projSpeed;
  const s = { x: p.x + Math.cos(o.a) * 9, y: p.y - 4 + Math.sin(o.a) * 9, vx: Math.cos(o.a) * sp, vy: Math.sin(o.a) * sp, a: o.a, r: o.r || 5, dmg: o.dmg, life: (o.range || st.range) / sp, kind: o.kind, hit: [], t: 0, main: o.main !== false, proc: 0,
    pierce: o.pierce ?? val('B02', sim.rk('B02')), bounce: o.bounce ?? val('B01', sim.rk('B01')), ghost: val('B07', sim.rk('B07')), ret: 0, ...o.x };
  s.px = s.x; s.py = s.y; s.speed = sp; if (solidAt(sim.grid, s.x, s.y) && !s.ghost) { s.x = p.x; s.y = p.y; } sim.shots.push(s); return s;
}
const later = (sim, t, fn) => (sim.timers ||= []).push({ t, fn });
export function fireWeapon(sim, tgt) {
  const p = sim.player, st = sim.st, w = sim.weapon, id = w.id, m = sim.shotMul(), D = w.dmg * m, a = Math.atan2(tgt.y - p.y, tgt.x - p.x), area = st.area; sim.fx('fire', id, a);
  const side = val('A03', sim.rk('A03')) / 100, cross = val('B06', sim.rk('B06')) / 100, fan = sim.evo('EV05'); const ret = sim.evo('EV06') ? .7 : val('B08', sim.rk('B08')) / 100, pierceX = sim.evo('EV06') ? { pierce: 5 } : {};
  const std = (kind, dmg, ang, main, x = {}) => shot(sim, { a: ang, dmg, kind, main, ...pierceX, x: { retMul: ret, ...x } });
  // shared multi-shot pattern used by single-projectile weapons
  const pattern = (kind, x = {}) => {
    std(kind, D, a, true, x);
    if (fan) { std(kind, D * .6, a - .21, false, x); std(kind, D * .6, a + .21, false, x); return; }
    if (side) { const s = std(kind, D * side, a, false, x); if (s) { s.x += Math.cos(a + 1.57) * 8; s.y += Math.sin(a + 1.57) * 8; s.px = s.x; s.py = s.y; } }
    if (cross) { std(kind, D * cross, a - .26, false, x); std(kind, D * cross, a + .26, false, x); }
  };
  switch (id) {
    case 'cans': if (sim.evo('WV01')) for (let i = 0; i < 3; i++) later(sim, i * .075, () => { const q = a + (i - 1) * .05; std('can', D * .45, q, i === 0, { big: 1 }); if (i === 1) { if (fan || cross) { std('can', D * .3, q - .24, false); std('can', D * .3, q + .24, false); } if (side) std('can', D * side * .8, q + .1, false); } }); else pattern('can'); break;
    case 'pizza': {
      const x = { boomer: 1, retMul: Math.max(.6, ret + .4), r: 7 };
      if (sim.evo('WV02')) { std('cutter', D * .8, a, true, { ...x, orbit: 1, pierce: 6 }); std('cutter', D * .8, a, false, { ...x, orbit: -1, pierce: 6 }); } else pattern('cutter', x); break;
    }
    case 'hot_sauce': if (sim.evo('WV03')) { for (let i = -2; i <= 2; i++) shot(sim, { a: a + i * .13, dmg: D * .42, kind: 'lava', main: i === 0, pierce: 3, range: st.range * .8, x: { procScale: .5 } }); if (!(sim.cd.lava > 0)) { sim.cd.lava = 1.1; const n = sim.zones.filter(z => z.kind === 'lava'); if (n.length >= 3) n[0].dead = true; sim.zone({ shape: 'circle', owner: 'p', x: tgt.x, y: tgt.y, r: 24 * area, delay: .25, dur: 3, dmg: D * .22 * st.dot, kind: 'lava', elem: 'fire' }); } } else pattern('sauce'); break;
    case 'soda': { const x = { aoe: w.aoe * area, retMul: 0 }; if (sim.evo('WV04')) shot(sim, { a, dmg: D, kind: 'soda', main: true, pierce: 0, bounce: 0, x: { ...x, cluster: 4 } }); else shot(sim, { a, dmg: D, kind: 'soda', main: true, pierce: 0, bounce: 0, x }); if (fan) for (const q of [-.25, .25]) shot(sim, { a: a + q, dmg: D * .5, kind: 'soda', main: false, pierce: 0, bounce: 0, x: { aoe: x.aoe * .8 } }); else { if (side) shot(sim, { a: a + .16, dmg: D * side, kind: 'soda', main: false, pierce: 0, bounce: 0, x: { aoe: x.aoe * .7 } }); if (cross) for (const q of [-.26, .26]) shot(sim, { a: a + q, dmg: D * cross, kind: 'soda', main: false, pierce: 0, bounce: 0, x: { aoe: x.aoe * .6 } }); } break; }
    case 'baguette': {
      const ev = sim.evo('WV05'), arc = 1.31 * (1 + (area - 1) * .8), swing = (ang, mul, n, main) => { sim.fx('swing', { a: ang, r: st.range, arc, ev }); const hits = sim.near(p.x, p.y, st.range).filter(e => Math.abs(angDiff(Math.atan2(e.y - p.y, e.x - p.x), ang)) < arc / 2 + .15).sort((q, r) => Math.hypot(q.x - p.x, q.y - p.y) - Math.hypot(r.x - p.x, r.y - p.y)).slice(0, n); hits.forEach((e, i) => { const k = Math.atan2(e.y - p.y, e.x - p.x); sim.hitEnemy(e, D * mul, { direct: 1, main: main && i === 0, kx: Math.cos(k), ky: Math.sin(k), knock: 90, srcA: k }); if (ev && e.kind === 'normal') sim.stunEnemy(e, .35); }); };
      later(sim, .07, () => swing(a, 1, ev ? 4 : 2, true)); if (ev) later(sim, .2, () => swing(a + Math.PI, .8, 4, false)); if (side || fan) later(sim, .17, () => swing(a, fan ? .6 : side, 2, false));
      if (cross || fan) for (const q of [-.26, .26]) shot(sim, { a: a + q, dmg: D * (fan ? .45 : cross), kind: 'crumb', main: false, pierce: 0, bounce: 0, range: 130, spd: 300, x: { retMul: 0 } }); break;
    }
    case 'spice': {
      const g = { map: new Map() }, one = (q, mul) => { for (let i = 0; i < 4; i++) shot(sim, { a: q + (i - 1.5) * .13, dmg: D * mul, kind: 'pellet', main: i === 1, r: 4, ...pierceX, x: { group: g, retMul: ret * .6, procScale: .4, range: 1 } }); };
      if (sim.evo('WV06')) { sim.spiceA = (sim.spiceA || 0) + .7; one(a, 1); for (const k of [1, 2]) one(a + sim.spiceA + k * TAU / 3, .8); } else one(a, 1);
      if (fan) for (const q of [-.4, .4]) shot(sim, { a: a + q, dmg: D * .9, kind: 'pellet', main: false, r: 4, x: { group: g, retMul: 0 } }); else { if (side) shot(sim, { a: a + .33, dmg: D * side * 2, kind: 'pellet', main: false, r: 4, x: { group: g, retMul: 0 } }); if (cross) for (const q of [-.45, .45]) shot(sim, { a: a + q, dmg: D * cross * 2, kind: 'pellet', main: false, r: 4, x: { group: g, retMul: 0 } }); } break;
    }
    case 'electric': pattern('bolt', { arc: 1 }); if (sim.evo('WV07')) { const t = sim.near(tgt.x, tgt.y, 92 * area).filter(e => e !== tgt).slice(0, 5); sim.fx('nova', { x: tgt.x, y: tgt.y, r: 92 * area, kind: 'shock' }); t.forEach(e => { sim.fx('arc', { x: tgt.x, y: tgt.y, x2: e.x, y2: e.y }); sim.hitEnemy(e, D * .55 * st.chain, { proc: 1 }); }); } break;
    case 'drone': { const n = sim.evo('WV08') ? 3 : 1; for (let i = 0; i < n; i++) later(sim, i * .06, () => { const o = dronePos(sim, i), q = Math.atan2(tgt.y - o.y, tgt.x - o.x); const s = std('dshot', D * (n > 1 ? .55 : 1), q, i === 0, { compShot: 1 }); if (s) { s.x = s.px = o.x; s.y = s.py = o.y; } if (i === 0 && !fan) { if (side) { const z = std('dshot', D * side, q + .12, false); if (z) { z.x = z.px = o.x; z.y = z.py = o.y; } } if (cross) for (const k of [-.26, .26]) { const z = std('dshot', D * cross, q + k, false); if (z) { z.x = z.px = o.x; z.y = z.py = o.y; } } } if (i === 0 && fan) for (const k of [-.21, .21]) { const z = std('dshot', D * .55, q + k, false); if (z) { z.x = z.px = o.x; z.y = z.py = o.y; } } }); break; }
  }
}
export const dronePos = (sim, i = 0) => { const p = sim.player, a = sim.t * 1.8 + i * TAU / 3; return { x: p.x + Math.cos(a) * 21, y: p.y - 12 + Math.sin(a) * 10 }; };
function explode(sim, s, x, y, skip) {
  const r = s.aoe; sim.fx('nova', { x, y, r, kind: 'soda' }); for (const e of sim.near(x, y, r)) if (e !== skip) sim.hitEnemy(e, s.dmg * .65, { direct: 1, noProc: !s.main, main: 0, procScale: .6 });
  if (s.cluster) for (let i = 0; i < s.cluster; i++) { const a = i / s.cluster * TAU + .6; sim.zone({ shape: 'circle', owner: 'px', x: x + Math.cos(a) * r * .95, y: y + Math.sin(a) * r * .95, r: r * .6, delay: .16 + i * .05, dur: .06, kind: 'cluster', onFire: z => { sim.fx('nova', { x: z.x, y: z.y, r: z.r, kind: 'soda' }); sim.burst(z.x, z.y, z.r, s.dmg * .38); } }); }
}
export function updateShots(sim, dt) {
  if (sim.timers) for (let i = sim.timers.length - 1; i >= 0; i--) { const t = sim.timers[i]; t.t -= dt; if (t.t <= 0) { sim.timers.splice(i, 1); if (sim.phase === 'combat') t.fn(); } }
  const S = sim.shots, p = sim.player;
  for (let i = S.length - 1; i >= 0; i--) {
    const s = S[i]; const ox = s.x, oy = s.y; s.t = (s.t || 0) + dt; let dead = false;
    if (s.ret) { const d = Math.hypot(p.x - s.x, p.y - s.y) || 1; s.vx = (p.x - s.x) / d * s.speed; s.vy = (p.y - s.y) / d * s.speed; if (d < 12) dead = true; }
    else if (s.orbit) { const c = Math.cos(s.orbit * 2.6 * dt), n = Math.sin(s.orbit * 2.6 * dt), vx = s.vx * c - s.vy * n; s.vy = s.vx * n + s.vy * c; s.vx = vx; }
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    if (!dead && !s.ret && !s.orbit && !s.compShot && solidAt(sim.grid, s.x, s.y)) { const cell = Math.floor(s.x / 24) + Math.floor(s.y / 24) * 15; if (s.ghost > 0 && sim.grid[cell] === 2) { if (s.cell !== cell) { s.cell = cell; s.ghost--; s.dmg *= .9; } } else if (s.boomer) s.ret = 1, s.hit = s.hit.slice(); else { dead = true; if (s.aoe) explode(sim, s, ox, oy); else sim.fx('sdie', s); } }
    if (!dead) for (const e of cand(sim, s, ox, oy)) {
      if (e.dead || e.state === 'spawn' || s.hit.includes(e.uid) || segDist(e.x, e.y - 3, ox, oy, s.x, s.y) > e.r + s.r) continue; s.hit.push(e.uid);
      if (s.group) { const n = s.group.map.get(e.uid) || 0; if (n >= 2) continue; s.group.map.set(e.uid, n + 1); }
      const sp = Math.hypot(s.vx, s.vy) || 1, a = Math.atan2(s.vy, s.vx), o = s.proc ? { proc: 1, srcA: a } : { direct: 1, main: s.main, noProc: !s.main && !!s.ret, arc: s.arc && s.main, procScale: s.procScale || (s.main ? 1 : .5), kx: s.vx / sp, ky: s.vy / sp, knock: s.kind === 'can' || s.kind === 'soda' ? 55 : 28, srcA: a, chain: s.main };
      sim.hitEnemy(e, s.dmg, o); sim.fx('hit', s, e);
      if (s.compShot && !e.dead) e.markT = 2;
      if (s.aoe) { explode(sim, s, s.x, s.y, e); dead = true; break; }
      if (s.bounce > 0 && !s.ret) { s.bounce--; let b = null, bd = 115; for (const t of sim.enemies) if (!t.dead && t.state !== 'spawn' && !s.hit.includes(t.uid)) { const d = Math.hypot(t.x - s.x, t.y - s.y); if (d < bd && los(sim.grid, s.x, s.y, t.x, t.y)) { bd = d; b = t; } } if (b) { const q = Math.atan2(b.y - s.y, b.x - s.x), v = Math.hypot(s.vx, s.vy); s.vx = Math.cos(q) * v; s.vy = Math.sin(q) * v; s.dmg *= .65; s.life = Math.max(s.life, .4); break; } }
      if (s.pierce > 0 || s.ret || s.orbit) { if (!s.ret && !s.orbit) s.pierce--; s.dmg *= .85; } else if (s.boomer || s.retMul > 0) { goBack(s); break; } else { dead = true; break; }
    }
    if (!dead && s.life <= 0) { if (s.orbit && s.t < 1.5) s.life = .1; else if (!s.ret && (s.boomer || s.retMul > 0)) goBack(s); else if (s.ret && s.t < 3) s.life = .2; else { dead = true; if (s.aoe) explode(sim, s, s.x, s.y); } }
    if (dead) { S[i] = S[S.length - 1]; S.pop(); }
  }
}
function goBack(s) { s.ret = 1; s.orbit = 0; s.hit = []; s.dmg *= s.retMul; s.life = 2; s.pierce = 0; s.bounce = 0; s.group = null; s.main = false; }
const _c = [];
function cand(sim, s, ox, oy) { // broad phase through the spatial hash
  _c.length = 0; const x0 = Math.floor((Math.min(ox, s.x) - s.r) / 48), x1 = Math.floor((Math.max(ox, s.x) + s.r) / 48), y0 = Math.floor((Math.min(oy, s.y) - s.r - 3) / 48), y1 = Math.floor((Math.max(oy, s.y) + s.r) / 48);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const a = sim.hash.get(y * 16 + x); if (a) for (const e of a) if (!_c.includes(e)) _c.push(e); } return _c;
}
// ---------- companions ----------
export const plateCount = sim => sim.rk('H02') ? val('H02', sim.rk('H02')) : 0;
export const droneCount = sim => (sim.rk('H01') ? 1 : 0) + (sim.rk('H08') ? 1 : 0);
export function updateCompanions(sim, dt) {
  const c = sim.comp, p = sim.player, st = sim.st, base = sim.baseDmg(); c.ang += dt * 2.6; if (c.sat > 0) c.sat -= dt; for (let i = 0; i < 3; i++) if (c.plates[i] > 0) c.plates[i] -= dt;
  const tgt = rng => { let b = null, bd = rng * st.compRange; for (const e of sim.enemies) if (!e.dead && e.state !== 'spawn' && !e.hidden) { const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd && los(sim.grid, p.x, p.y, e.x, e.y)) { bd = d; b = e; } } return b; };
  const comp = (e, d) => { sim.hitEnemy(e, d * st.comp, { comp: 1 }); if (!e.dead) e.markT = 2; };
  const n = droneCount(sim), scout = sim.evo('EV12');
  if (n) { c.t += dt; if (c.t >= 1.5) { const e = tgt(170); if (e) { c.t = 0; const per = val('H01', Math.max(1, sim.rk('H01'))) / 100 * (sim.rk('H01') ? 1 : .8) * (1 + val('H08', sim.rk('H08')) / 100); for (let i = 0; i < n; i++) for (let b = 0; b < (scout ? 3 : 1); b++) later(sim, i * .12 + b * .09, () => { const q = e.dead ? tgt(170) : e; if (!q) return; sim.fx('beamlet', { x: p.x + Math.cos(c.ang * .5 + i * 3.14) * 18, y: p.y - 18, x2: q.x, y2: q.y }); comp(q, base * per * (scout ? 1.15 : 1)); }); } } }
  const pl = plateCount(sim); if (pl) for (let i = 0; i < pl; i++) { const a = c.ang + i * TAU / pl, x = p.x + Math.cos(a) * 34, y = p.y + Math.sin(a) * 34; for (const e of sim.enemies) if (!e.dead && e.state !== 'spawn' && Math.hypot(e.x - x, e.y - y) < e.r + 8 && !((e.plateCd || 0) > sim.combatT)) { e.plateCd = sim.combatT + .55; comp(e, base * .35); sim.fx('plate', { x, y }); } }
  if (sim.rk('H03')) { c.launcher += dt; if (c.launcher >= val('H03', sim.rk('H03'))) { const e = tgt(190); if (e) { c.launcher = 0; const a = Math.atan2(e.y - p.y, e.x - p.x); shot(sim, { a, dmg: base * .5 * st.comp, kind: 'parcel', main: false, pierce: 0, bounce: 0, spd: 260, range: 220, x: { proc: 1, compShot: 1, retMul: 0 } }); } } }
  if (sim.rk('H04')) { c.heal += dt; if (c.heal >= val('H04', sim.rk('H04'))) { c.heal = 0; sim.heal(st.maxHp * .03); sim.fx('healbot'); } }
}
// ---------- courier actives ----------
export function startActive(sim) {
  const p = sim.player, st = sim.st, k = sim.cfg.courier; const kind = { rookie: 'express', dash: 'blink', atlas: 'bulwark', ghost: 'vanish', spark: 'emp', blitz: 'overdrive' }[k]; p.activeKind = kind; sim.fx('active', kind);
  if (kind === 'blink') { const mv = Math.hypot(sim.input.mx || 0, sim.input.my || 0) > .05, a = mv ? Math.atan2(sim.input.my, sim.input.mx) : p.face; p.active = .28; p.dash = .28; p.dashX = Math.cos(a) * 400; p.dashY = Math.sin(a) * 400; p.iframe = Math.max(p.iframe, .28 + .12 * st.potency); p.dodge = .3; sim.burst(p.x, p.y, 40 * st.area, sim.baseDmg() * 1.2 * st.potency, { active: 1 }); }
  else if (kind === 'emp') { p.active = .3; const r = 125 * st.area; sim.fx('nova', { x: p.x, y: p.y, r, kind: 'emp' }); for (const e of sim.near(p.x, p.y, r)) { sim.hitEnemy(e, sim.baseDmg() * 3.5 * st.potency, { active: 1 }); if (!e.dead) sim.stunEnemy(e, 1); } for (const b of sim.bullets) if (Math.hypot(b.x - p.x, b.y - p.y) < r) b.life = 0; }
  else if (kind === 'vanish') p.active = 2; else { p.active = 5; if (kind === 'bulwark') p.shield = Math.max(p.shield, st.maxHp * .30 * st.shieldCap * st.potency); }
}
export function updateActive(sim, dt) {
  const p = sim.player; if (p.active <= 0) return; p.active -= dt;
  if (p.active <= 0) { if (p.activeKind === 'bulwark' && !sim.evo('EV04')) p.shield = 0; if (sim.rk('P09')) sim.cd.p09 = 3; if (sim.evo('EV15')) { sim.cd.ev15 = 4; sim.gainCharge(23); } sim.fx('activeEnd', p.activeKind); p.activeKind = null; }
}
