// systems/BossArena.js — shared boss arena controller (Phase 04: Latte Art Dragon; same controller for all bosses).
// Flow: courier crosses the entry gate -> gate closes behind -> intro roar (boss immune) -> fight in 3 phases
// (100–70 %, 70–30 %, 30–0 %; each transition: short immune roar, attack reset) -> boss death (single event)
// -> exit gate opens -> customer delivery. The delivery timer pauses inside the arena; a separate boss timer
// runs (per boss `time`, default CONFIG.bossArenaTime). Every attack has warn / active / recover times and a courier/package damage mask.
// Helpers have unique ids, a hard active cap and give no XP / coins / kill stats.
import { BOSSES } from '../data/bosses.js';
import { CONFIG } from '../data/config.js';
import { ENEMY_DB, ENEMY_SHORT } from '../data/enemies.js';
import { clamp, dist, TAU } from '../core/util.js';
import { Nav } from './Nav.js';

let api = null; // { G, hurtPlayer, spawnHelper, Fx, Audio, Bus, showHint, T, Save, activate }

function angleDiff(a, b) { let d = a - b; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; }

/** Nightmare boss combos (Phase 10): every phase draws from the next phase's pool, and the last phase adds chained
 *  pairs of its own attacks — same attacks, different combinations and pressure. Derived, cached per boss. */
const NM_CACHE = {};
export function nightmareDef(def) {
  if (NM_CACHE[def.id]) return NM_CACHE[def.id];
  const P = def.pools, last = P[2].filter(x => !x.includes('+'));
  const pairs = last.map((a, i) => a.replace(/\d+$/, '') + '+' + last[(i + 1) % last.length].replace(/\d+$/, '')).filter(x => x.split('+')[0] !== x.split('+')[1]);
  return (NM_CACHE[def.id] = Object.assign({}, def, { pools: [P[1].slice(), P[2].slice(), P[2].concat(pairs)], nmCombo: true }));
}

export const BossArena = {
  bind(a) { api = a; },
  /** Create the boss (idle, untargetable) when the chapter has a boss and the world has an arena. */
  setup(run, world) {
    if (!run.ch.boss || !world.arena) { run.boss = null; return; }
    const def = run.nm ? nightmareDef(BOSSES[run.ch.boss]) : BOSSES[run.ch.boss], A = world.arena, mm = run.mm || {};
    let d = ENEMY_DB[run.ch.boss]; if (mm.espd && mm.espd !== 1) { d = Object.create(d); d.speed *= mm.espd; }
    const hp = Math.round(def.hp * (mm.ehp || 1) * (mm.bossHp || 1));
    const e = { idx: api.G.enemies.length, id: d.id, d, sh: d.short, ai: 'boss', x: A.cx, y: A.top + 80, half: def.half, hp, maxHp: hp, home: { x: A.cx, y: A.top + 80 },
      active: false, state: 'dormant', t: 0, cd: 0, ccd: 0, mcd: 0, dirx: 0, diry: 1, face: 1, flash: 0, slowT: 0, burn: null, poison: null, dotT: 0, vuln: 0, invuln: 0,
      dead: false, deadT: 0, anim: 0, shots: 0, stuck: 0, wob: 0, lx: 0, ly: 0, jz: 0, steamCyc: -1, seen: false, boss: true };
    api.G.enemies.push(e);
    run.boss = { def, e, state: 'idle', phase: 0, time: def.time || CONFIG.bossArenaTime, atk: null, queue: [], cd: 1.4, t: 0, helperSeq: 0, attacks: 0, hitsTaken: 0, phaseLog: [] };
  },
  inArena(run) { return !!run.boss && (run.boss.state === 'intro' || run.boss.state === 'fight'); },
  /** Arena state machine (called every play tick). Returns a fail reason or null. */
  update(run, dt) {
    const B = run.boss; if (!B) return null;
    const G = api.G, p = G.player, A = G.world.arena;
    if (B.state === 'idle') {
      if (p.y < A.bottom - p.half - 4 && p.y > A.top) this.start(run);
      return null;
    }
    if (B.state === 'intro' || B.state === 'fight') {
      B.time -= dt; B.t += dt;
      if (B.state === 'intro' && B.t >= 1.6) { B.state = 'fight'; B.e.state = 'fight'; B.e.active = true; B.dmg0 = run.stats.playerDmg; }
      if (B.time <= 0) { B.time = 0; return 'bossTime'; }
    }
    return null;
  },
  start(run) {
    const B = run.boss, G = api.G, w = G.world;
    w.gates.entry.forEach(i => { w.block[i] = 1; });
    B.state = 'intro'; B.t = 0; B.e.state = 'intro'; B.e.invuln = 1.6; B.e.seen = false; api.activate(B.e);
    api.Fx.shake(6); api.Audio.play('slam'); api.Fx.text(G.player.x, G.player.y - 40, api.T('bossGateClosed'), '#ff9a3c', 12, 1.6);
    api.showHint('tut_boss');
  },
  /** Boss AI tick (called from the enemy loop instead of the generic AI). */
  tickBoss(e, dt) {
    const run = api.G.run, B = run.boss; if (!B || B.state === 'idle' || B.state === 'dead') return;
    const G = api.G, p = G.player, A = G.world.arena, def = B.def;
    e.invuln -= dt; // anim / flash / slow timers are advanced by the shared enemy loop
    // hover + drift toward the courier column (slow; never leaves the arena). A dash owns the boss position.
    const k0 = B.atk, dashing = k0 && B.def.attacks[k0.base].type === 'dash' && k0.stage !== 'warn';
    if (!dashing) {
      const sp = e.d.speed * (e.slowT > 0 ? 0.7 : 1);
      const tx = clamp(p.x, A.left + 46, A.right - 46), hy = A.top + 78 + Math.sin(e.anim * 0.8) * 5;
      e.x += clamp(tx - e.x, -sp * dt, sp * dt); e.y = Math.abs(e.y - hy) > 8 ? e.y + (hy - e.y) * Math.min(1, dt * 4) : hy;
    }
    e.face = p.x < e.x ? -1 : 1;
    if (B.state !== 'fight') return;
    // phase thresholds
    const frac = e.hp / e.maxHp, want = frac <= def.phases[2] ? 2 : frac <= def.phases[1] ? 1 : 0;
    if (want > B.phase) {
      B.phase = want; B.phaseLog.push(want); B.atk = null; B.queue = []; B.cd = 1.2; e.invuln = 1.2;
      api.Fx.ring(e.x, e.y - 30, '#ff6b3a', 80, 0.8); api.Fx.shake(7); api.Audio.play('slam'); api.Fx.text(e.x, e.y - 70, api.T('bossPhase', want + 1), '#ff9a3c', 13, 1.4);
      api.Bus.emit('BOSS_PHASE', { phase: want });
      return;
    }
    const cad = def.cadence[B.phase];
    if (!B.atk) {
      B.cd -= dt; if (B.cd > 0) return;
      if (!B.queue.length) { const pool = def.pools[B.phase]; B.queue = pool[Math.floor(run.crng.next() * pool.length)].split('+'); }
      this.begin(run, B.queue.shift(), cad);
      return;
    }
    const k = B.atk, a = def.attacks[k.base];
    k.t += dt;
    if (k.stage === 'warn' && k.t >= k.warn) { k.stage = 'active'; k.t = 0; this.activeStart(run, k, a); }
    else if (k.stage === 'active') {
      if (a.type === 'sweep') { k.a = k.a0 + (k.t / a.active - 0.5) * 2 * a.arc; k.tick -= dt; if (k.tick <= 0) { k.tick = a.tick; this.coneHit(run, k, a); } }
      else if (a.type === 'ring') { k.tick -= dt; if (k.tick <= 0) { k.tick = a.tick; this.ringHit(run, k, a); } }
      else if (a.type === 'dash') { const f = Math.min(1, k.t / a.active); e.x = k.sx + (k.tx - k.sx) * f; e.y = k.sy + (k.ty - k.sy) * f; if (!k.hit && dist(e.x, e.y, p.x, p.y) < a.r + p.half) { k.hit = true; api.hurtPlayer(a.dmg, { pkg: a.pkg, kx: Math.sign(p.x - e.x) || 1, ky: 0.4, kf: 120, boss: true }); } }
      else if (a.type === 'chase') {
        const m = k.marks[0], d = dist(m.x, m.y, p.x, p.y) || 1, v = a.speed * dt; m.x = clamp(m.x + (p.x - m.x) / d * v, A.left + 16, A.right - 16); m.y = clamp(m.y + (p.y - m.y) / d * v, A.top + 20, A.bottom - 16);
        k.tick -= dt; if (k.tick <= 0) { k.tick = a.tick; api.Fx.steam(m.x, m.y, 2, m.r); if (dist(m.x, m.y, p.x, p.y) < m.r + p.half) api.hurtPlayer(a.dmg, { pkg: a.pkg, kx: Math.sign(p.x - m.x) || 1, ky: 0.3, kf: 50, boss: true }); }
      }
      else if (a.type === 'disc') { // Phase 07: bouncing discs (Stardough Volcano pizza disc)
        for (const d of k.discs) {
          d.x += d.vx * dt; d.y += d.vy * dt;
          if (d.x < A.left + 10 || d.x > A.right - 10) { d.vx = -d.vx; d.x = clamp(d.x, A.left + 10, A.right - 10); d.b--; }
          if (d.y < A.top + 14 || d.y > A.bottom - 10) { d.vy = -d.vy; d.y = clamp(d.y, A.top + 14, A.bottom - 10); d.b--; }
          if (!d.hit && d.b >= 0 && dist(d.x, d.y, p.x, p.y - 4) < a.r + p.half) { d.hit = true; api.hurtPlayer(a.dmg, { pkg: a.pkg, kx: Math.sign(d.vx) || 1, ky: Math.sign(d.vy) || 1, kf: 90, boss: true }); }
        }
        k.discs = k.discs.filter(d => d.b >= 0 && !d.hit);
      }
      if (k.t >= a.active) { k.stage = 'recover'; k.t = 0; if (k.waves > 1) { k.waves--; k.stage = 'warn'; k.t = 0; k.warn = 0.45; this.aim(run, k, a); } }
    } else if (k.stage === 'recover' && k.t >= k.recover) { B.atk = null; B.cd = B.queue.length ? 0.15 : 0.55 * cad; B.attacks++; }
  },
  begin(run, kind, cad) {
    const B = run.boss, def = B.def, m = /^([a-z]+?)(\d)$/.exec(kind), base = m ? m[1] : kind, a = def.attacks[base];
    const k = { kind, base, type: a.type, stage: 'warn', t: 0, warn: a.warn * cad, recover: a.recover * cad, hit: false, marks: [], waves: m ? +m[2] : 1, tick: 0 };
    this.aim(run, k, a);
    B.atk = k; api.Audio.play('warn', 0.2);
  },
  /** Fix the attack's targets at telegraph start (the courier can dodge everything it sees). */
  aim(run, k, a) {
    const B = run.boss, def = B.def, p = api.G.player, e = B.e, A = api.G.world.arena, cnt = def.counts[k.base];
    k.hit = false;
    if (a.type === 'cone' || a.type === 'sweep') { k.a = Math.atan2(p.y - (e.y - 20), p.x - e.x); k.a0 = k.a; k.half = a.half; k.range = a.range; }
    else if (a.type === 'circles') { k.n = cnt[B.phase]; k.marks = this.marks(run, 'circles', k.n, a.r); }
    else if (a.type === 'rain') k.marks = this.marks(run, 'rain', cnt[B.phase], a.r);
    else if (a.type === 'slam') k.marks = [{ x: e.x, y: e.y - 10, r: a.r }];
    else if (a.type === 'chase') k.marks = [{ x: e.x, y: e.y + 20, r: a.r }];
    else if (a.type === 'dash') { k.sx = e.x; k.sy = e.y; k.tx = clamp(p.x, A.left + 30, A.right - 30); k.ty = clamp(p.y, A.top + 40, A.bottom - 30); }
    else if (a.type === 'disc') { const n = cnt[B.phase], a0 = Math.atan2(p.y - e.y, p.x - e.x); k.dirs = []; for (let i = 0; i < n; i++) k.dirs.push(a0 + (i - (n - 1) / 2) * (a.spread || 0.5)); }
    else if (a.type === 'lines') { // Phase 07: vertical strike columns (Greenhouse Hydra vines); first column on the courier
      const n = cnt[B.phase]; k.marks = [{ x: clamp(p.x, A.left + a.w / 2, A.right - a.w / 2), w: a.w }];
      for (let i = 1; i < n; i++) k.marks.push({ x: A.left + a.w / 2 + run.crng.next() * (A.right - A.left - a.w), w: a.w });
    }
    else if (a.type === 'wave') {
      const n = cnt[B.phase]; k.marks = [];
      for (let i = 0; i < n; i++) { const y = clamp(p.y + (i - (n - 1) / 2) * (a.h * 2.4), A.top + 30, A.bottom - 20), gx = A.left + 20 + run.crng.next() * (A.right - A.left - 40 - a.gap); k.marks.push({ y, h: a.h, gx, gw: a.gap }); }
    }
  },
  /** Target circles: first one on the courier, the rest seeded around the arena (deterministic). */
  marks(run, kind, n, r) {
    const A = api.G.world.arena, p = api.G.player, out = [{ x: p.x, y: p.y, r }];
    for (let i = 1; i < n; i++) {
      const x = A.left + 20 + run.crng.next() * (A.right - A.left - 40), y = kind === 'rain' ? A.top + 30 + run.crng.next() * (A.bottom - A.top - 50) : clamp(p.y + (run.crng.next() - 0.5) * 160, A.top + 30, A.bottom - 20);
      out.push({ x: kind !== 'rain' ? clamp(p.x + (run.crng.next() - 0.5) * 170, A.left + 16, A.right - 16) : x, y, r });
    }
    return out;
  },
  activeStart(run, k, a) {
    const p = api.G.player;
    if (a.type === 'cone') this.coneHit(run, k, a);
    else if (a.type === 'sweep' || a.type === 'ring' || a.type === 'chase') k.tick = 0;
    else if (a.type === 'circles' || a.type === 'rain' || a.type === 'slam') {
      let hit = false;
      for (const m of k.marks) {
        api.Fx.ring(m.x, m.y, a.steam ? '#ffffff' : (a.col || '#ffb070'), m.r + 4, 0.35); if (a.steam) api.Fx.steam(m.x, m.y, 4, m.r);
        if (a.pud && !Nav.blocked(m.x, m.y, 2, false)) api.G.puddles.push({ x: m.x, y: m.y, r: a.pud.r, t: a.pud.dur, max: a.pud.dur, kind: 'boss', col: a.pud.col, dot: a.pud.dot || 0, tick: 0 });
        if (!hit && dist(m.x, m.y, p.x, p.y) < m.r + p.half) { hit = true; api.hurtPlayer(a.dmg, { pkg: a.pkg, steam: !!a.steam, kx: Math.sign(p.x - m.x) || 1, ky: 0.3, kf: a.type === 'slam' ? 140 : 60, boss: true }); if (!a.pud) break; }
      }
      if (a.type === 'slam') api.Fx.shake(6);
      api.Audio.play(a.steam ? 'steam' : a.type === 'slam' ? 'slam' : 'hit', 0.2);
    } else if (a.type === 'wave') {
      for (const m of k.marks) {
        api.Fx.ring(m.gx + m.gw / 2, m.y, '#bfe9ff', 20, 0.3);
        if (Math.abs(p.y - m.y) < m.h / 2 + p.half && !(p.x > m.gx + p.half * 0.5 && p.x < m.gx + m.gw - p.half * 0.5)) { api.hurtPlayer(a.dmg, { pkg: a.pkg, kx: 0, ky: Math.sign(p.y - m.y) || 1, kf: 70, boss: true }); break; }
      }
      api.Audio.play('hit', 0.2);
    } else if (a.type === 'disc') {
      const e = run.boss.e; k.discs = k.dirs.map(an => ({ x: e.x, y: e.y - 10, vx: Math.cos(an) * a.speed, vy: Math.sin(an) * a.speed, b: a.bounces, hit: false }));
      api.Audio.play('leap', 0.2);
    } else if (a.type === 'lines') {
      const A = api.G.world.arena; let hit = false;
      for (const m of k.marks) {
        for (let y = A.top + 30; y < A.bottom; y += 40) api.Fx.burst(m.x, y, a.col || '#5fbf4a', 2, 50, 1.6);
        if (a.pud && !Nav.blocked(m.x, p.y, 2, false) && m === k.marks[0]) api.G.puddles.push({ x: m.x, y: p.y, r: a.pud.r, t: a.pud.dur, max: a.pud.dur, kind: 'boss', col: a.pud.col, dot: a.pud.dot || 0, tick: 0 });
        if (!hit && Math.abs(p.x - m.x) < m.w / 2 + p.half * 0.6) { hit = true; api.hurtPlayer(a.dmg, { pkg: a.pkg, kx: Math.sign(p.x - m.x) || 1, ky: 0, kf: 90, boss: true }); }
      }
      api.Fx.shake(3); api.Audio.play('slam', 0.2);
    } else if (a.type === 'dash') api.Audio.play('slam', 0.2);
    else if (a.type === 'summon') this.summon(run);
  },
  ringHit(run, k, a) {
    const e = run.boss.e, p = api.G.player, d = dist(e.x, e.y - 10, p.x, p.y);
    api.Fx.ring(e.x, e.y - 10, '#ffffff', a.r1, 0.25);
    if (d > a.r0 - p.half && d < a.r1 + p.half) api.hurtPlayer(a.dmg, { pkg: a.pkg, kx: Math.sign(p.x - e.x) || 1, ky: Math.sign(p.y - e.y) || 1, kf: 80, boss: true });
  },
  coneHit(run, k, a) {
    const B = run.boss, e = B.e, p = api.G.player, ox = e.x, oy = e.y - 20;
    const d = dist(ox, oy, p.x, p.y - 6), ang = Math.atan2(p.y - 6 - oy, p.x - ox);
    api.Fx.steam(ox + Math.cos(k.a) * 60, oy + Math.sin(k.a) * 60, 5, 30); api.Audio.play('steam', 0.15);
    if (d < k.range && Math.abs(angleDiff(ang, k.a)) < k.half) api.hurtPlayer(a.dmg, { pkg: a.pkg, steam: true, kx: Math.cos(k.a), ky: Math.sin(k.a), kf: 110, boss: true });
  },
  summon(run) {
    const B = run.boss, def = B.def, G = api.G, alive = G.enemies.filter(x => x.helper && !x.dead).length;
    const n = Math.min(def.helper.perSummon, def.helper.cap - alive);
    for (let i = 0; i < n; i++) { B.helperSeq++; api.spawnHelper(def.helper.short, B.e.x + 36 * (i % 2 ? 1 : -1) * Math.ceil((i + 1) / 2), B.e.y + 20, `${B.e.id}#h${B.helperSeq}`, def.helper.hpMul || 1); }
  },
  /** Single boss death event. */
  onDeath(run) {
    const B = run.boss; if (!B || B.state === 'dead') return;
    const G = api.G, w = G.world;
    B.state = 'dead'; B.atk = null; w.gates.exit.forEach(i => { w.block[i] = 0; });
    G.enemies.forEach(x => { if (x.helper && !x.dead) { x.dead = true; x.deadT = 0.3; x.hp = 0; } });
    run.stats.bossKill = true; run.stats.bossTime = (B.def.time || CONFIG.bossArenaTime) - B.time; run.stats.bossDmg = run.stats.playerDmg - (B.dmg0 || 0);
    api.Fx.shake(9); api.Fx.text(B.e.x, B.e.y - 70, api.T('bossDefeated'), '#ffd166', 15, 2);
    api.Bus.emit('BOSS_DEFEATED', { id: B.e.id, time: run.stats.bossTime });
  },
};
