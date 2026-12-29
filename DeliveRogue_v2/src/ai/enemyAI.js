// Finite-state AI for the seven roles, with per-restaurant behaviour variants (see content/enemies.js `v`).
import { clamp, TAU, angDiff } from '../core/math.js';
import { los } from '../world/arena.js';
import { go, stop, setState, faceP, lead, hitDash, minions, summon, front } from './common.js';
import { eliteUpdate } from './elites.js';
export function initEnemy(sim, e) {
  const a = e.def.v && e.def.v.armor; if (a === 'ceramic') { e.shield = e.maxHp * .28; e.shieldMax = e.shield; } if (a === 'dough') { e.dough = 6; } if (a === 'ice') e.shell = true; if (a === 'rotate') e.shA = 0; e.side = e.seed % 2 < 1 ? -1 : 1; e.sigCd = 2 + (e.seed % 10) / 8;
}
export function armorMod(sim, e, dmg, o) {
  if (e.guardUp) dmg *= .25; if (e.dirShield && front(e, o, 1.1)) { dmg *= .25; sim.fx('clink', e); }
  const a = e.def.v && e.def.v.armor; if (!a || o.dot) return dmg;
  switch (a) {
    case 'front': if (front(e, o, 1.05)) { sim.fx('clink', e); return dmg * .4; } break;
    case 'dough': if (e.dough > 0) { e.dough--; sim.fx('clink', e); return dmg * .45; } break;
    case 'lid': if (e.lid) { sim.fx('clink', e); return dmg * .2; } break;
    case 'crust': if (e.hp > e.maxHp * .5) return dmg * .6; break;
    case 'plate': return Math.max(dmg * .25, dmg - 5 * (sim.hpM || 1)); case 'brace': if (e.state === 'seek' && Math.hypot(e.vx, e.vy) < 12) { sim.fx('clink', e); return dmg * .45; } break;
    case 'rotate': if (o.srcA !== undefined && Math.abs(angDiff(o.srcA + Math.PI, e.shA)) < 1.15) { sim.fx('clink', e); return dmg * .25; } break;
    case 'heat': return dmg * .85;
  }
  return dmg;
}
export function onEnemyDeath(sim, e) {
  const v = e.def.v || {}; if (v.pop) sim.zone({ shape: 'circle', x: e.x, y: e.y, r: 20, delay: .5, dur: .12, dmg: e.dmg * .7, kind: 'pop' });
  if (e.role === 'summoner' || e.def.sig === 'summon') for (const m of sim.enemies) if (m.owner === e) m.owner = null;
}
function stuck(sim, e, dt) { // honest help for pathing problems: detour first, then a visible relocation far from the player
  e.stuckT += dt; if (e.stuckT < 1.6) return; if (Math.hypot(e.x - e.lx, e.y - e.ly) > 14 || Math.hypot(e.x - sim.player.x, e.y - sim.player.y) < 150) { e.stuckN = 0; } else { e.stuckN = (e.stuckN || 0) + 1; e.detour = .7; e.dA = e.seed + sim.t; if (e.stuckN > 5) { const s = sim.spawnPoint(120); sim.fx('fade', { x: e.x, y: e.y, id: e.id }); e.x = s.x; e.y = s.y; e.state = 'spawn'; e.st = 0; e.stuckN = 0; } } e.stuckT = 0; e.lx = e.x; e.ly = e.y;
}
export function updateEnemy(sim, e, dt) {
  const p = sim.player, v = e.def.v || {}, vis = !(p.active > 0 && p.activeKind === 'vanish'); const tx = vis ? p.x : e.ghostX ?? p.x, ty = vis ? p.y : e.ghostY ?? p.y; if (vis) { e.ghostX = p.x; e.ghostY = p.y; }
  const d = Math.hypot(tx - e.x, ty - e.y); let sp = e.speed; if (e.hasteT > 0) sp *= 1.45; e.cd -= dt * (sim.cfg.fast || 1); const dm = e.dmg * (e.buffT > 0 ? 1.2 : 1);
  if (e.detour > 0) { e.detour -= dt; e.vx = Math.cos(e.dA) * sp; e.vy = Math.sin(e.dA) * sp; return; }
  if (e.state === 'seek') stuck(sim, e, dt);
  if (e.kind === 'elite' && eliteUpdate(sim, e, dt, { d, tx, ty, sp, dm, vis })) return;
  const tm = sim.cfg.teleMul || 1;
  switch (e.role) {
    case 'chaser': return chaser(sim, e, dt, v, d, tx, ty, sp, dm, vis, tm);
    case 'shooter': return shooter(sim, e, dt, v, d, tx, ty, sp, dm, vis, tm);
    case 'tank': return tank(sim, e, dt, v, d, tx, ty, sp, dm, vis, tm);
    case 'charger': return charger(sim, e, dt, v, d, tx, ty, sp, dm, vis, tm);
    case 'bomber': return bomber(sim, e, dt, v, d, tx, ty, sp, dm, vis, tm);
    case 'support': return support(sim, e, dt, v, d, tx, ty, sp, dm, vis, tm);
    case 'summoner': return summoner(sim, e, dt, v, d, tx, ty, sp, dm, vis, tm);
  }
}
function chaser(sim, e, dt, v, d, tx, ty, sp, dm, vis, tm) {
  if (e.state === 'seek') {
    let a = Math.atan2(ty - e.y, tx - e.x), s = sp, k = .12, t = e.age + e.seed; const far = clamp((d - 30) / 60, 0, 1);
    switch (v.mv) {
      case 'zigzag': a += Math.sin(t * 4.5) * .85 * far; break;
      case 'diagonal': { const q = Math.round((a + Math.PI / 4) / (Math.PI / 2)) * Math.PI / 2 - Math.PI / 4; a = d > 60 ? q : a; k = .2; break; }
      case 'sprint': s *= (t % 1.9) < .65 ? 1.9 : .65; break;
      case 'belt': { const h = Math.abs(tx - e.x) > Math.abs(ty - e.y); if (d > 45) a = h ? (tx > e.x ? 0 : Math.PI) : (ty > e.y ? Math.PI / 2 : -Math.PI / 2); s *= 1.2; k = .25; break; }
      case 'sidestep': if ((t % 1.7) < .28) { a += e.side * 1.45; s *= 2.1; k = .4; } else if ((t % 1.7) > 1.66) e.side = -e.side; break;
      case 'slide': s *= 1.35; k = .035; break;
      case 'split': a += e.side * .95 * clamp((d - 70) / 60, 0, 1); break;
      case 'arc': a += e.side * .7 * far; s *= 1.08; break;
      case 'swerve': a += Math.sin(t * 2.1) * 1.15 * far; s *= 1.12; break;
      case 'flank': if (d > 65) { const f = sim.player.face + Math.PI; const gx = tx + Math.cos(f) * 55, gy = ty + Math.sin(f) * 55; a = Math.atan2(gy - e.y, gx - e.x); } s *= 1.05; break;
    }
    if (los(sim.grid, e.x, e.y, tx, ty)) { e.vx += (Math.cos(a) * s - e.vx) * k; e.vy += (Math.sin(a) * s - e.vy) * k; e.face = a; } else go(sim, e, tx, ty, s, .15);
    if (e.wall && v.mv === 'diagonal') e.side = -e.side; if (d < 32 && e.cd <= 0 && vis) { setState(e, 'tele'); faceP(e, sim.player); }
  } else if (e.state === 'tele') { stop(e); if (e.st >= .38 * tm) { setState(e, 'act'); const a = faceP(e, sim.player, .5); e.vx = Math.cos(e.face) * 165; e.vy = Math.sin(e.face) * 165; e.did = false; } }
  else if (e.state === 'act') { if (!e.did && Math.hypot(sim.player.x - e.x, sim.player.y - e.y) < e.r + sim.player.r + 4) { e.did = true; if (sim.hurt(dm, 'melee', e.def) && v.chill) sim.slowPlayer(.3, 1.2); } if (e.st >= .2) { setState(e, 'rec'); } }
  else { stop(e, .15); if (e.st >= .5) { setState(e, 'seek'); e.cd = .35; } }
}
function keep(sim, e, d, tx, ty, sp, near, far, seeLos = true) { // ranged spacing with strafing
  const rush = Math.min(1, Math.max(0, (sim.waveT - 35) / 20)); near *= 1 - .75 * rush; far *= 1 - .7 * rush; sp *= 1 + .3 * rush; // long waves: stragglers come to you instead of hiding in corners
  const see = !seeLos || los(sim.grid, e.x, e.y, tx, ty); if (!see || d > far) return go(sim, e, tx, ty, sp); const a = Math.atan2(ty - e.y, tx - e.x);
  if (d < near) { e.vx += (-Math.cos(a) * sp - e.vx) * .1; e.vy += (-Math.sin(a) * sp - e.vy) * .1; if (e.wall) e.side = -e.side; } else { if (e.wall || Math.sin(e.age * .7 + e.seed) > .995) e.side = -e.side; const s = sp * .55; e.vx += (Math.cos(a + e.side * 1.57) * s - e.vx) * .08; e.vy += (Math.sin(a + e.side * 1.57) * s - e.vy) * .08; } e.face = a;
}
function shooter(sim, e, dt, v, d, tx, ty, sp, dm, vis, tm) {
  const p = sim.player; const aim = v.shot === 'beam' ? .85 : v.shot === 'lob' ? .45 : .55;
  if (e.state === 'seek') { keep(sim, e, d, tx, ty, sp, 95, 175); if (e.cd <= 0 && d < 235 && vis && los(sim.grid, e.x, e.y, p.x, p.y)) { setState(e, 'tele'); e.aim = faceP(e, p); if (v.shot === 'beam') sim.zone({ shape: 'rect', x: e.x, y: e.y, ang: e.aim, len: 300, w: 9, delay: aim, dur: .16, dmg: dm * 1.2, kind: 'beam', src: e }); } }
  else if (e.state === 'tele') { stop(e); if (v.shot !== 'beam' && e.st < aim * .75) e.aim = faceP(e, p, .3); if (e.st >= aim * tm) { setState(e, 'act'); e.n = 0; } }
  else if (e.state === 'act') {
    const sh = (a, o = {}) => sim.bullet({ x: e.x + Math.cos(a) * e.r, y: e.y - 4 + Math.sin(a) * e.r, vx: Math.cos(a) * (v.spd || 150) * (o.k || 1), vy: Math.sin(a) * (v.spd || 150) * (o.k || 1), dmg: dm * (o.dm || 1), slow: v.slow, r: v.r || 5, kind: e.id, puddle: v.puddle, ...o });
    if (v.shot === 'burst') { if (e.n < 3 && e.st > e.n * .13) { e.n++; sh(e.aim + (e.n - 2) * .05); sim.fx('eshot', e); } if (e.st < .42) return; }
    else if (!e.n) { e.n = 1; sim.fx('eshot', e);
      if (v.shot === 'lob') { const q = lead(sim, .8); sim.zone({ shape: 'circle', x: q.x, y: q.y, r: 28, delay: .85, dur: .15, dmg: dm * 1.2, kind: 'lob', lob: { x: e.x, y: e.y - 10, id: e.id } }); }
      else if (v.shot === 'cone') for (let i = 0; i < 5; i++) sh(e.aim + (i - 2) * .17, { life: .95, r: 4, dm: .7 }); else if (v.shot === 'fan') for (let i = -1; i <= 1; i++) sh(e.aim + i * .36, { dm: .65 });
      else if (v.shot === 'triple') for (let i = 0; i < 3; i++) sh(e.aim + (i - 1) * .12, { k: 1 + i * .14, dm: .75 }); else if (v.shot === 'puff') sim.zone({ shape: 'circle', x: e.x + Math.cos(e.aim) * 14, y: e.y + Math.sin(e.aim) * 14, r: 15, grow: 7, rMax: 26, vx: Math.cos(e.aim) * 88, vy: Math.sin(e.aim) * 88, delay: .05, dur: 2.2, dmg: dm, slow: .3, kind: 'puff' });
      else if (v.shot !== 'beam') for (let i = 0; i < (v.n || 1); i++) sh(e.aim + (i - ((v.n || 1) - 1) / 2) * .3); }
    setState(e, 'rec');
  } else { stop(e, .1); if (e.st >= .55) { setState(e, 'seek'); e.cd = 1.5 + (e.seed % 1) * .6; } }
}
function tank(sim, e, dt, v, d, tx, ty, sp, dm, vis, tm) {
  const p = sim.player; if (v.armor === 'rotate') e.shA += dt * 1.25; if (v.armor === 'lid') { e.lidT = (e.lidT || 0) + dt; const c = e.lidT % 4.6; e.lid = c > 2.8 && e.state === 'seek'; }
  if (v.armor === 'crust' && e.hp < e.maxHp * .5) sp *= 1.6; if (v.armor === 'heat' && !(e.aura && !e.aura.dead)) e.aura = sim.zone({ shape: 'circle', x: e.x, y: e.y, r: 32, delay: .8, dur: 1e9, dmg: dm * .35, tick: .8, kind: 'heataura', follow: e, fire: 1, src: e });
  if (e.shell && e.hp < e.maxHp * .5) { e.shell = false; sim.fx('ebreak', e); sim.zone({ shape: 'circle', x: e.x, y: e.y, r: 54, delay: .7, dur: .15, dmg: dm * .8, slow: .5, slowT: 1.5, kind: 'frostnova' }); }
  if (e.state === 'seek') { if (v.armor === 'brace' && (e.age % 5) > 3.4) { stop(e); faceP(e, p, .1); } else if (!e.lid) go(sim, e, tx, ty, sp, .08); else stop(e); if (v.armor === 'front') e.face = Math.atan2(e.vy, e.vx); if (d < 46 && e.cd <= 0 && vis) { setState(e, 'tele'); e.lid = false; faceP(e, p); sim.zone({ shape: 'circle', x: e.x, y: e.y, r: 44, delay: .85, dur: .14, dmg: dm, kind: 'slam', src: e, knock: 140 }); } }
  else if (e.state === 'tele') { stop(e); if (e.st >= .85 * tm) { setState(e, 'act'); } } else if (e.state === 'act') { if (e.st > .15) setState(e, 'rec'); } else { stop(e); if (e.st >= .95) { setState(e, 'seek'); e.cd = 1.1; } }
}
function charger(sim, e, dt, v, d, tx, ty, sp, dm, vis, tm) {
  const p = sim.player, T = { ricochet: [.95, 225], line: [.62, 250], vent: [.5, 245], curve: [.75, 230], turning: [.8, 215], slide: [.9, 250], bounce: [.8, 190], long: [1.0, 225], double: [.38, 270], lane: [1.25, 310] }[v.dash], len = T[0] * T[1];
  if (e.state === 'seek') { keep(sim, e, d, tx, ty, sp, 70, 150); if (e.cd <= 0 && d < 190 && vis && los(sim.grid, e.x, e.y, p.x, p.y)) { setState(e, 'tele'); e.aim = faceP(e, p); e.reps = 0; tele(sim, e, v, len, tm); } }
  else if (e.state === 'tele') { stop(e, .3); if (e.st >= Math.max(v.t, .45) * tm) { setState(e, 'act'); e.did = false; e.dashing = true; e.vx = Math.cos(e.aim) * T[1]; e.vy = Math.sin(e.aim) * T[1]; sim.fx('dash', e); } }
  else if (e.state === 'act') {
    hitDash(sim, e, dm); const k = e.st / T[0];
    if (v.dash === 'curve') { const c = Math.cos(e.side * 1.5 * dt), s = Math.sin(e.side * 1.5 * dt), vx = e.vx * c - e.vy * s; e.vy = e.vx * s + e.vy * c; e.vx = vx; } if (v.dash === 'turning' && !e.k && k > .5) { e.k = 1; const a = Math.atan2(p.y - e.y, p.x - e.x), b = e.aim + clamp(angDiff(a, e.aim), -1.1, 1.1); e.vx = Math.cos(b) * T[1]; e.vy = Math.sin(b) * T[1]; }
    if (v.dash === 'slide') { const q = k > .45 ? .975 : 1; e.vx *= q; e.vy *= q; } if (v.dash === 'vent' && e.k < Math.floor(e.st / .14)) { e.k++; sim.zone({ shape: 'circle', x: e.x, y: e.y, r: 15, delay: .6, dur: .3, dmg: dm * .6, kind: 'steam' }); }
    if (v.dash === 'bounce' && e.k < Math.floor(k * 2.99)) { e.k++; sim.zone({ shape: 'circle', x: e.x, y: e.y, r: 24, delay: .3, dur: .12, dmg: dm * .7, kind: 'slam' }); }
    if (e.wall && v.dash === 'ricochet') { const nx = e.x + e.vx * dt * 2, ny = e.y + e.vy * dt * 2; const bx = nx < 36 || nx > 324, by = ny < 60 || ny > 492; if (bx || !by) e.vx = -e.vx; if (by || !bx) e.vy = -e.vy; e.wall = false; e.did = false; }
    else if (e.wall && v.dash !== 'curve' && e.st > .08) { setState(e, 'rec'); e.dashing = false; sim.fx('bump', e); return; } e.face = Math.atan2(e.vy, e.vx);
    if (e.st >= T[0]) { e.dashing = false; if (v.dash === 'double' && e.reps < 1) { e.reps++; setState(e, 'tele'); e.aim = faceP(e, p); tele(sim, e, v, len, tm); } else setState(e, 'rec'); }
  } else { stop(e, .12); if (e.st >= .8) { setState(e, 'seek'); e.cd = 1.5 + (e.seed % 1); } }
}
function tele(sim, e, v, len, tm) { sim.zone({ shape: 'rect', x: e.x, y: e.y, ang: e.aim, len, w: e.r * 2, delay: Math.max(v.t, .45), dur: .02, dmg: 0, kind: 'lane', src: e, cosmetic: 1 }); }
function bomber(sim, e, dt, v, d, tx, ty, sp, dm, vis, tm) {
  const p = sim.player; if (e.state === 'seek') { keep(sim, e, d, tx, ty, sp, 80, 150, false); if (e.cd <= 0 && d < 200 && vis) { setState(e, 'tele'); faceP(e, p); } }
  else if (e.state === 'tele') { stop(e); if (e.st >= .35 * tm) { setState(e, 'act'); const q = lead(sim, .85), lob = { x: e.x, y: e.y - 12, id: e.id }, Z = o => sim.zone({ shape: 'circle', x: q.x, y: q.y, r: 34, delay: .85, dur: .15, dmg: dm, kind: 'bomb', lob, ...o }); sim.fx('eshot', e);
    switch (v.bomb) {
      case 'plain': Z({}); break;
      case 'pool': Z({ onEnd: z => sim.zone({ shape: 'circle', x: z.x, y: z.y, r: 32, delay: .1, dur: 4, slow: .35, kind: v.pool, cosmetic: 1 }) }); break;
      case 'ring': Z({ shape: 'ring', r0: 20, r: 56, delay: 1.0, x: p.x, y: p.y }); break;
      case 'scatter': for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + e.seed; Z({ x: q.x + Math.cos(a) * 30, y: q.y + Math.sin(a) * 30, r: 17, delay: .8 + i * .1 }); } break;
      case 'embers': Z({ r: 26, onEnd: z => { for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + e.seed; sim.zone({ shape: 'circle', x: z.x + Math.cos(a) * 26, y: z.y + Math.sin(a) * 26, r: 12, delay: .55, dur: 2, dmg: dm * .4, tick: .7, kind: 'emberpatch', fire: 1 }); } } }); break;
      case 'freeze': Z({ r: 32, delay: 1, dmg: dm * .7, slow: .45, slowT: 1.6, kind: 'freeze' }); break; case 'delayed': Z({ r: 46, delay: 1.7, dmg: dm * 1.25, kind: 'yeast' }); break; case 'hot': Z({ r: 47, delay: 1.05, fire: 1, burn: dm * .25, kind: 'hot' }); break;
      case 'burstring': Z({ r: 22, onFire: z => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + e.seed; sim.bullet({ x: z.x, y: z.y, vx: Math.cos(a) * 125, vy: Math.sin(a) * 125, dmg: dm * .45, r: 4, life: 1.3, kind: e.id }); } } }); break;
      case 'timer': Z({ r: 36, delay: 1.6, track: .85, x: p.x, y: p.y, kind: 'timer' }); break;
    } } }
  else if (e.state === 'act') { if (e.st > .2) setState(e, 'rec'); } else { stop(e); if (e.st >= .5) { setState(e, 'seek'); e.cd = 2.1 + (e.seed % 1); } }
}
function weakOrb(sim, e, dm) { const p = sim.player, a = faceP(e, p); sim.bullet({ x: e.x, y: e.y - 6, vx: Math.cos(a) * 115, vy: Math.sin(a) * 115, dmg: dm * .8, r: 4, kind: e.id }); sim.fx('eshot', e); }
function support(sim, e, dt, v, d, tx, ty, sp, dm, vis, tm) {
  if (e.state === 'seek') {
    keep(sim, e, d, tx, ty, sp, 125, 210, false); const ally = sim.enemies.filter(a => a !== e && a.state !== 'spawn' && Math.hypot(a.x - e.x, a.y - e.y) < 130); const need = ['power', 'hastebeam', 'shield', 'pulse', 'speed'].includes(v.aid) ? ally.length > 0 : ally.some(a => a.hp < a.maxHp * .9);
    if (e.cd <= 0 && need) { setState(e, 'tele'); e.ally = ally.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]; sim.fx('aidcast', e); } else if (e.cd <= -1.5 && vis && d < 210) { e.cd = 1.6; weakOrb(sim, e, dm); }
  } else if (e.state === 'tele') { stop(e); if (e.st >= .7 * tm) { setState(e, 'act'); const A = r => sim.enemies.filter(a => a !== e && a.state !== 'spawn' && Math.hypot(a.x - e.x, a.y - e.y) < r), H = (l, f) => l.forEach(a => sim.healEnemy(a, a.maxHp * f)); let r = 0;
    switch (v.aid) {
      case 'mist': H(A(r = 72), .08); break; case 'power': A(r = 84).forEach(a => a.buffT = 4); break; case 'hastebeam': if (e.ally && !e.ally.dead) { e.ally.hasteT = 4; sim.fx('beamlet', { x: e.x, y: e.y - 8, x2: e.ally.x, y2: e.ally.y, k: 'aid' }); } break;
      case 'ring': H(A(r = 105), .06); break; case 'shield': if (e.ally && !e.ally.dead) { e.ally.shield = Math.max(e.ally.shield, e.ally.maxHp * .22); sim.fx('beamlet', { x: e.x, y: e.y - 8, x2: e.ally.x, y2: e.ally.y, k: 'aid' }); } break; case 'pulse': A(r = 80).forEach(a => a.shield = Math.max(a.shield, a.maxHp * .1)); break;
      case 'puddle': sim.zone({ shape: 'circle', x: e.x, y: e.y, r: 42, delay: .1, dur: 4, slow: .2, healAllies: .02, kind: 'butter', cosmetic: 1 }); break; case 'speed': A(r = 95).forEach(a => a.hasteT = 3); break; case 'wave': H(A(r = 120), .07); break; case 'repair': if (e.ally && !e.ally.dead) { H([e.ally], .08); sim.fx('beamlet', { x: e.x, y: e.y - 8, x2: e.ally.x, y2: e.ally.y, k: 'aid' }); } break;
    } if (r) sim.fx('nova', { x: e.x, y: e.y, r, kind: 'aid' }); } }
  else if (e.state === 'act') { if (e.st > .15) setState(e, 'rec'); } else { stop(e); if (e.st >= .5) { setState(e, 'seek'); e.cd = v.aid === 'repair' ? 3 : 5; } }
}
function summoner(sim, e, dt, v, d, tx, ty, sp, dm, vis, tm) {
  if (e.state === 'seek') { keep(sim, e, d, tx, ty, sp, 135, 215, false); if (e.cd <= 0 && minions(sim, e) < 2) { setState(e, 'tele'); sim.fx('aidcast', e); } else if (e.cd <= 0 && vis && d < 220 && e.st > 2.4) { e.st = 0; weakOrb(sim, e, dm); } }
  else if (e.state === 'tele') { stop(e); if (e.st >= .85 * tm) { setState(e, 'act'); summon(sim, e, Math.min(v.n || 2, 2 - minions(sim, e)), 6); } } else if (e.state === 'act') { if (e.st > .2) setState(e, 'rec'); } else { stop(e); if (e.st >= .6) { setState(e, 'seek'); e.cd = 6; } }
}
