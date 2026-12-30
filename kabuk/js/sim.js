// Savaş simülasyonu: sabit adımlı, ekrandan bağımsız. Olanları `ev` listesine yazar, görüntü oradan çizer.
import { FOES } from './data.js';
import { rng32 } from './build.js';

export const STEP = 1 / 30;
const TAU = Math.PI * 2;
export const cellX = (sh, c) => (c - sh.W / 2) * sh.sc - 0.25;
export const cellY = (sh, r) => (r + 0.95) * sh.sc + 0.35;

export class Battle {
  constructor(build, route, stop, seed) {
    this.b = build; this.rnd = rng32(seed); this.stop = stop; this.t = 0; this.ev = []; this.foes = []; this.shots = []; this.later = [];
    this.hp = this.hpMax = build.hp; this.armor = build.armor; this.ramp = 0; this.saves = build.g.save; this.over = null; this.kills = 0; this.pearls = 0; this.drops = 0; this.claw = 0.8;
    this.front = build.shell.W / 2 * build.shell.sc + 0.9; this.stat = new Map();
    this.its = build.items.map((x, i) => ({ ...x, i, cd: x.def.cd ? x.def.cd * (0.35 + 0.4 * this.rnd()) : 0, off: 0, n: 0, bonus: 0, px: cellX(build.shell, x.it.c + x.def.w / 2), py: cellY(build.shell, x.it.r + x.def.h / 2) }));
    const by = new Map(this.its.map(x => [x.it, x])); for (const x of this.its) { x.near = x.near.map(n => by.get(n.it)); if (x.mirror) x.mirror = by.get(x.mirror.it); }
    for (const x of this.its) if (x.mirror) (x.mirror.copies ||= []).push(x);
    const P = build.shell.pas; this.boil = P.boil || 0; this.horn = P.horn || 0; this.free = P.free || 0;
    const s = stop - 1; const z = s >= 5 ? 1.04 : 1; this.hpK = 2.2 * z * (1 + 0.3 * s + 0.095 * s * s); this.dK = 1.3 * z * (1 + 0.24 * s + 0.055 * s * s);
    let at = 0.2; this.queue = [];
    for (const [id, n] of route.f) { const F = FOES[id], q = F.boss || F.elite ? 1 : Math.round(n * (1 + (F.mv === 'swarm' ? 0.07 : 0.025) * s)); for (let i = 0; i < q; i++) { this.queue.push({ id, at }); at += F.mv === 'swarm' ? 0.28 : 1.1; } }
    this.total = this.queue.length;
  }
  e(o) { this.ev.push(o); }
  spawn(id, x, y) {
    const F = FOES[id], big = F.boss || F.elite, hp = Math.round(F.hp * (F.boss ? 1 : this.hpK) * (F.elite ? 0.8 : 1)), r = this.rnd;
    const f = { F, id, uid: Math.floor(r() * 1e9), hp, max: hp, dK: F.boss ? 1 : this.dK, x: x ?? 13 + r() * 1.5, y: y ?? 2, r: F.r, vx: 0, vy: 0, at: F.at * (0.5 + r() * 0.6), poison: 0, burn: 0, stun: 0, tick: 0, ph: r() * TAU, st: 'in', tm: 0, dark: 0, hurt: 0 };
    if (F.mv === 'swarm') f.y = 1 + r() * 4.5; else if (F.mv === 'float') { f.y = 3 + r() * 2.8; f.stop = this.front + 1.8 + r() * 2.4; } else if (F.mv === 'swim' || F.mv === 'charge') f.y = 1.6 + r() * 2.6;
    else if (F.mv === 'roll') f.y = f.r; else if (F.mv === 'lunge') { f.y = 0.9; f.x = x ?? this.front + 1.7 + r() * 3.6; f.st = 'hole'; f.tm = 0.8; } else if (F.mv === 'crab') { f.y = 1.5; f.stop = this.front + 4.4; } else if (F.mv === 'angler') { f.y = 3.4; f.stop = this.front + 4.6; }
    this.foes.push(f); this.e({ t: 'spawn', f, big }); return f;
  }
  alive() { return this.foes.filter(f => f.hp > 0 && f.st !== 'hole'); }
  target(mode) {
    const a = this.alive().filter(f => f.x < 10.3); if (!a.length) return null;
    if (mode === 'rand') return this.rnd.pick(a);
    return a.reduce((m, f) => ((mode === 'far' ? f.x > m.x : f.x < m.x) ? f : m));
  }
  nearest(n, x = this.front, y = 1.8, max = 9.5) { return this.alive().map(f => [Math.hypot(f.x - x, f.y - y), f]).filter(z => z[0] < max).sort((p, q) => p[0] - q[0]).slice(0, n).map(z => z[1]); }
  count(src, d) { if (src) this.stat.set(src.i, (this.stat.get(src.i) || 0) + d); }
  /* düşmana hasar */
  hit(f, d, src, o = {}) {
    if (!f || f.hp <= 0) return;
    const m = src ? src.pw * (src.dmg + src.bonus) * (o.k || 1) : 1; let v = d * m, crit = false;
    if (src && !o.noCrit && this.rnd() < src.crit) { v *= src.critX; crit = true; }
    if (this.b.lv.buhar === 2 && f.burn > 0.5) v *= 1.25;
    if (f.F.arm && !o.dot) v = Math.max(v * 0.25, v - f.F.arm * (1 + 0.1 * this.stop));
    v = Math.max(1, v); f.hp -= v; f.hurt = 1; this.count(src, v);
    if (src) { const p = src.pw * (o.k || 1); f.poison += (o.poison || 0) * p + src.poison; f.burn += (o.burn || 0) * p + src.burn; this.count(src, ((o.poison || 0) * p + src.poison) * 3.6 + ((o.burn || 0) * p + src.burn) * 1.8); if (src.leech) this.heal(v * src.leech); }
    if (o.stun) f.stun = Math.max(f.stun, o.stun * (f.F.boss ? 0.35 : 1));
    this.e({ t: 'hit', f, d: v, crit, src, kind: o.vis });
    if (f.hp <= 0) this.die(f, src);
  }
  die(f, src) {
    if (f.dead) return; f.dead = true; f.hp = 0; this.kills++;
    if (src?.it.leg === 'barbaros') src.bonus += 0.06;
    if (this.rnd() < this.b.g.killPearl) { this.pearls++; this.e({ t: 'pearl', f }); }
    let drop = this.rnd() < (f.F.mv === 'swarm' ? 0.05 : 0.12) || f.F.elite; if (drop && this.drops < 3) this.drops++; else drop = false;
    this.e({ t: 'kill', f, drop });
    if (this.b.lv.zehir === 2 && f.poison > 1) for (const o of this.nearest(3, f.x, f.y, 4)) { o.poison += f.poison * 0.6; this.e({ t: 'spread', a: f, b: o }); }
    if (f.F.pop) { this.e({ t: 'boom', x: f.x, y: f.y, r: 2.2, vis: 'pop' }); for (const o of this.alive()) if (Math.hypot(o.x - f.x, o.y - f.y) < 2.4) this.hit(o, f.F.pop * this.hpK * 0.8, null, {}); if (f.x < this.front + 1.6) this.hurt(f.F.pop * 0.6 * f.dK, f); }
  }
  hurt(d, f) {
    if (this.over) return; let v = d * (1 - this.b.st.guard), blocked = 0;
    if (this.armor > 0) { blocked = Math.min(this.armor, v); this.armor -= blocked; v -= blocked; }
    this.hp -= v; this.e({ t: 'hurt', d: v, blocked, f });
    if (this.hp <= 0) { if (this.saves > 0) { this.saves--; this.hp = this.hpMax * 0.35; this.e({ t: 'save' }); for (const o of this.alive()) o.stun = Math.max(o.stun, 0.8); } else { this.hp = 0; this.over = 'lose'; this.e({ t: 'end', win: false }); } }
  }
  heal(v) { const b = this.hp; this.hp = Math.min(this.hpMax, this.hp + v); if (this.hp - b > 0.4) this.e({ t: 'heal', v: this.hp - b }); }
  /* eşya tetikleme; k: güç çarpanı (ayna), deep: zincir sınırı */
  trigger(x, k = 1, deep = 0) {
    if (deep > 2) return; x.n++;
    this.e({ t: 'fire', x, k }); const pw = x.pw * k;
    for (const f of x.def.fx || []) this.effect(x, f, k, pw, deep);
    if (deep < 2) {
      if (this.rnd() < x.echo) this.later.push({ at: this.t + 0.16, x, k, deep: 2 });
      if (x.it.leg === 'turgut' && x.n % 3 === 0 && deep === 0) this.later.push({ at: this.t + 0.14, x, k, deep: 2 }, { at: this.t + 0.28, x, k, deep: 2 });
      if (x.it.leg === 'evliya' && deep === 0) { const c = x.near.filter(n => n.def.cd); if (c.length) this.later.push({ at: this.t + 0.12, x: this.rnd.pick(c), k: 1, deep: 1 }); }
      if (x.copies && deep === 0) for (const c of x.copies) this.later.push({ at: this.t + 0.2, x, k: c.def.pas.mirror * Math.sqrt(c.pw), deep: 2, from: c });
    }
  }
  effect(x, f, k, pw, deep) {
    const o = { k, poison: f.poison, burn: f.burn, stun: f.stun }, R = this.rnd;
    const shot = (kind, g, extra) => this.shots.push({ kind, x: x.px + 0.4, y: x.py, tgt: g, d: f.d, src: x, o, vis: f.vis || kind, t: 0, ...extra });
    if (f.k === 'pierce') { const g = this.target('near'); if (!g) return; const a = Math.atan2(g.y - x.py, g.x - x.px); shot('pierce', g, { vx: Math.cos(a) * 21, vy: Math.sin(a) * 21, seen: [] }); }
    else if (f.k === 'bolt') { for (let i = 0; i < (f.n || 1); i++) { const g = f.t === 'near' && i > 0 ? (this.nearest(i + 1)[i] || this.target('near')) : this.target(f.t); if (g) shot('bolt', g, { delay: i * 0.09, vx: 6 + R() * 4, vy: (R() - 0.3) * 9 }); } }
    else if (f.k === 'bomb') { const g = this.target(this.foes.length > 3 ? 'rand' : 'near'); if (g) shot('bomb', g, { x0: x.px, y0: x.py, tx: g.x, ty: Math.max(0.2, g.y), dur: 0.55 + Math.abs(g.x - x.px) * 0.035, r: f.r * (this.b.lv.barut ? 1.25 : 1) }); }
    else if (f.k === 'slam') { const g = this.target('near'); if (g) shot('slam', g, { x0: x.px, y0: x.py, tx: g.x, ty: Math.max(0.2, g.y), dur: 0.62, r: f.r }); }
    else if (f.k === 'thrust') { const gs = this.nearest(f.n); this.e({ t: 'thrust', x, gs: gs.map(g => ({ x: g.x, y: g.y })) }); for (const g of gs) this.hit(g, f.d, x, { ...o, vis: 'cut' }); }
    else if (f.k === 'chain') { let g = this.target('near'); if (!g) return; const n = f.n + [0, 1, 3][this.b.lv.firtina], pts = [{ x: x.px, y: x.py }], seen = []; let d = f.d; for (let i = 0; i < n && g; i++) { pts.push({ x: g.x, y: g.y }); seen.push(g); if (this.b.lv.firtina === 2 && R() < 0.2) o.stun = 0.5; else o.stun = f.stun; const cur = g; this.hit(g, d, x, { ...o, vis: 'zap' }); d *= 0.88; g = this.alive().filter(z => !seen.includes(z) && Math.hypot(z.x - cur.x, z.y - cur.y) < 4.6).sort((p, q) => Math.hypot(p.x - cur.x, p.y - cur.y) - Math.hypot(q.x - cur.x, q.y - cur.y))[0]; } this.e({ t: 'chain', pts, big: f.d > 10 }); }
    else if (f.k === 'steam') { const gs = this.nearest(f.n); this.e({ t: 'steam', x, gs: gs.map(g => ({ x: g.x, y: g.y })), green: !!f.poison }); for (const g of gs) this.hit(g, f.d, x, { ...o, vis: 'steam' }); }
    else if (f.k === 'all') { this.e({ t: 'wave', x, id: x.def.id }); for (const g of this.alive()) this.hit(g, f.d, x, { ...o, vis: 'wave' }); }
    else if (f.k === 'beam') { const g = this.target('near'); if (!g) return; const a = Math.atan2(g.y - x.py, g.x - x.px); this.e({ t: 'beam', x: x.px, y: x.py, a }); for (const z of this.alive()) { const dx = z.x - x.px, dy = z.y - x.py, off = Math.abs(-Math.sin(a) * dx + Math.cos(a) * dy); if (off < z.r + 0.45 && dx > 0) this.hit(z, f.d, x, { ...o, vis: 'beam' }); } }
    else if (f.k === 'dice') { const a = R.int(1, 6), b = R.int(1, 6), dus = a === 6 && b === 6, dbl = a === b; this.e({ t: 'dice', x, a, b }); if (dus) for (const g of this.alive()) this.hit(g, f.d * 22, x, { ...o, noCrit: true, vis: 'dice' }); else for (const g of this.nearest(dbl ? 3 : 1)) this.hit(g, f.d * (a + b), x, { ...o, vis: 'dice' }); }
    else if (f.k === 'heal') this.heal(f.v * pw);
    else if (f.k === 'armor') { this.armor = Math.min(this.hpMax, this.armor + f.v * pw); this.e({ t: 'armor', v: f.v * pw, x }); }
    else if (f.k === 'haste') { for (const n of x.near) if (n.def.cd && n !== x) { n.cd -= f.v * Math.sqrt(pw); this.e({ t: 'haste', a: x, b: n }); } }
    else if (f.k === 'ramp') this.ramp = Math.min(0.45, this.ramp + f.v * Math.sqrt(pw));
    else if (f.k === 'spin') { const c = x.near.filter(n => n.def.cd && n.def.id !== 'dumen'); if (c.length) this.later.push({ at: this.t + 0.12, x: R.pick(c), k: 0.8 * Math.sqrt(pw), deep: 1 }); }
  }
  explode(s) {
    this.e({ t: 'boom', x: s.tx, y: s.ty, r: s.r, vis: s.vis });
    for (const g of this.alive()) if (Math.hypot(g.x - s.tx, g.y - s.ty) < s.r + g.r * 0.6) this.hit(g, s.d, s.src, { ...s.o, vis: 'boom' });
    if (s.kind === 'bomb' && this.b.lv.barut === 2 && !s.again && this.rnd() < 0.35) this.shots.push({ ...s, again: true, x0: s.tx, y0: s.ty, tx: s.tx + (this.rnd() - 0.5) * 2, t: 0, dur: 0.28, vis: 'spark', d: s.d * 0.7 });
  }
  step() {
    const dt = STEP, R = this.rnd; if (this.over) { this.t += dt; return; }
    this.t += dt;
    while (this.queue.length && this.queue[0].at <= this.t) this.spawn(this.queue.shift().id);
    if (this.t > 0.7) {
      const live = !!this.target('near'), sp = 1 + this.ramp;
      for (const x of this.its) { if (!x.def.cd) continue; if (x.off > 0) { x.off -= dt; continue; } x.cd -= dt * (x.spd + this.ramp); if (x.cd <= 0) { if (!live) { x.cd = 0; continue; } x.cd += x.def.cd; if (x.cd < 0) x.cd = 0; this.trigger(x); } }
      if (live) {
        if (this.boil && (this.boil -= dt) <= 0) { this.boil = this.b.shell.pas.boil; const gs = this.nearest(4); this.e({ t: 'steam', x: { px: this.front - 0.6, py: 1.6 }, gs: gs.map(g => ({ x: g.x, y: g.y })) }); for (const g of gs) { this.hit(g, 5 * this.hpK, null); g.burn += 6 * this.hpK; } }
        if (this.horn && (this.horn -= dt) <= 0) { this.horn = this.b.shell.pas.horn; this.e({ t: 'horn' }); for (const g of this.alive()) { g.stun = Math.max(g.stun, g.F.boss ? 0.4 : 1.1); if (!g.F.boss && g.F.mv !== 'lunge') g.x += 1; } for (const x of this.its) x.cd -= 1; }
        if (this.free && (this.free -= dt) <= 0) { this.free = this.b.shell.pas.free; const c = this.its.filter(x => x.def.cd); if (c.length) this.trigger(R.pick(c), 1, 1); }
        this.claw -= dt * sp; if (this.claw <= 0) { const g = this.nearest(1, this.front, 1.6, 2.1)[0]; if (g) { this.claw = 1.1; this.e({ t: 'claw', f: g }); this.hit(g, 5 + this.stop, null); } }
      }
      if (this.b.lv.mercan === 2) this.regen = (this.regen || 0) + dt; if (this.regen > 1) { this.regen -= 1; this.heal(this.hpMax * 0.015); }
    }
    for (let i = this.later.length - 1; i >= 0; i--) if (this.later[i].at <= this.t) { const l = this.later.splice(i, 1)[0]; if (l.from) this.e({ t: 'mirror', x: l.from }); this.trigger(l.x, l.k, l.deep); }
    this.moveShots(dt); for (const f of this.foes) if (f.hp > 0) this.think(f, dt);
    this.foes = this.foes.filter(f => f.hp > 0);
    // Uzayan savaşı lodos bitirir
    if (this.t > 38) { if (!this.storm) { this.storm = 1; this.e({ t: 'storm' }); } this.stormT = (this.stormT || 0) + dt; if (this.stormT > 1) { this.stormT -= 1; this.storm *= 1.22; this.hurt(4 * this.storm, null); for (const f of this.alive()) this.hit(f, f.max * 0.01 * this.storm, null, { dot: 1 }); } }
    if (!this.over && !this.foes.length && !this.queue.length) { this.over = 'win'; this.e({ t: 'end', win: true }); }
  }
  moveShots(dt) {
    for (const s of this.shots) {
      if (s.delay > 0) { s.delay -= dt; continue; } s.t += dt;
      if (s.kind === 'bolt') { if (!s.tgt || s.tgt.hp <= 0) { s.tgt = this.target('rand'); if (!s.tgt) { s.dead = 1; continue; } } const dx = s.tgt.x - s.x, dy = s.tgt.y - s.y, l = Math.hypot(dx, dy) || 1, sp = 11 + s.t * 16, k = Math.min(1, dt * (5 + s.t * 22)); s.vx += (dx / l * sp - s.vx) * k; s.vy += (dy / l * sp - s.vy) * k; s.x += s.vx * dt; s.y += s.vy * dt; if (l < s.tgt.r + 0.35) { this.hit(s.tgt, s.d, s.src, { ...s.o, vis: s.vis }); s.dead = 1; } else if (s.t > 4) s.dead = 1; }
      else if (s.kind === 'pierce') { s.x += s.vx * dt; s.y += s.vy * dt; for (const f of this.alive()) if (!s.seen.includes(f) && Math.hypot(f.x - s.x, f.y - s.y) < f.r + 0.42) { s.seen.push(f); this.hit(f, s.d, s.src, { ...s.o, vis: 'cut' }); } if (s.x > 17 || s.y < -0.5 || s.y > 12) s.dead = 1; }
      else if (s.kind === 'foe') { const l = this.front - 0.6 - s.x, dy = 1.7 - s.y; s.x += -11 * dt; s.y += dy * dt * 3; if (l > -0.2) { this.hurt(s.d, s.from); s.dead = 1; } }
      else { const p = Math.min(1, s.t / s.dur); if (s.tgt && s.tgt.hp > 0 && !s.again) { s.tx = s.tgt.x; s.ty = Math.max(0.2, s.tgt.y); } s.x = s.x0 + (s.tx - s.x0) * p; s.y = s.y0 + (s.ty - s.y0) * p + Math.sin(p * Math.PI) * (s.kind === 'slam' ? 3.4 : 2.2); if (p >= 1) { this.explode(s); s.dead = 1; } }
    }
    this.shots = this.shots.filter(s => !s.dead);
  }
  think(f, dt) {
    f.tick += dt; f.tm -= dt; f.hurt = Math.max(0, f.hurt - dt * 6);
    if (f.tick > 0.5) { f.tick -= 0.5; let d = 0; if (f.poison > 0.3) { d += f.poison * 0.36 * (this.b.lv.zehir ? 1.4 : 1); f.poison *= 0.92; } if (f.burn > 0.3) { d += f.burn * 0.5 * (this.b.lv.buhar ? 1.4 : 1); f.burn *= 0.78; } if (d) { f.hp -= d; this.e({ t: 'dot', f, d, burn: f.burn > f.poison }); if (f.hp <= 0) { this.die(f, null); return; } } }
    if (f.stun > 0) { f.stun -= dt; return; }
    const F = f.F, fr = this.front, R = this.rnd, bite = () => { this.e({ t: 'bite', f }); this.hurt(F.dmg * f.dK * (0.9 + R() * 0.2), f); };
    const go = (tx, ty, sp) => { const dx = tx - f.x, dy = ty - f.y, l = Math.hypot(dx, dy) || 1, k = Math.min(1, dt * 3.5); f.vx += (dx / l * Math.min(sp, l * 3) - f.vx) * k; f.vy += (dy / l * Math.min(sp, l * 3) - f.vy) * k; f.x += f.vx * dt; f.y += f.vy * dt; return l; };
    f.at -= dt; f.ph += dt;
    if (F.mv === 'swarm') { const l = go(fr + 0.45 + Math.cos(f.ph * 1.7) * 0.8 + 0.4, 1.7 + Math.sin(f.ph * 2.3) * 1.3, F.spd); if (l < 1.3 && f.at <= 0) { f.at = F.at; bite(); } }
    else if (F.mv === 'swim') { const l = go(fr + 0.7, 1.7 + Math.sin(f.ph) * 0.6, F.spd); if (l < 1.2 && f.at <= 0) { f.at = F.at; bite(); } }
    else if (F.mv === 'float') { go(f.stop, 3.4 + Math.sin(f.ph * 0.8 + f.uid) * 1, F.spd * (1 + 0.5 * Math.sin(f.ph * 3))); if (f.x < f.stop + 1.5 && f.at <= 0) { f.at = F.at; this.e({ t: 'chain', foe: 1, pts: [{ x: f.x, y: f.y - 0.4 }, { x: fr - 0.7, y: 1.9 }] }); bite(); } }
    else if (F.mv === 'roll') { f.y = f.r; if (f.x > fr + 0.6) { f.x -= F.spd * dt; f.vx = -F.spd; } else { f.vx = 0; if (f.at <= 0) { f.at = F.at; bite(); } } }
    else if (F.mv === 'lunge') { if (f.st === 'hole') { if (f.tm <= 0) { f.st = 'up'; f.at = 0.9; this.e({ t: 'burst', f }); } } else { f.lunge = Math.max(0, (f.lunge || 0) - dt * 2.4); if (f.at <= 0) { f.at = F.at; f.lunge = 1; this.later.push; bite(); } } }
    else if (F.mv === 'charge') { if (f.st === 'in') { go(fr + 6.6, 1.6 + (f.uid % 100) / 45, 6); if (f.x < fr + 7.4) { f.st = 'aim'; f.tm = 0.8 + R() * 0.7; } } else if (f.st === 'aim') { f.vx *= 0.9; f.vy *= 0.9; if (f.tm <= 0) { f.st = 'dash'; this.e({ t: 'dash', f }); } } else if (f.st === 'dash') { go(fr - 0.2, 1.7, F.spd * 1.5); if (f.x < fr + 0.8) { bite(); f.st = 'back'; } } else { go(fr + 7, 4.4, 5); if (f.x > fr + 6.2) { f.st = 'aim'; f.tm = 0.9 + R() * 0.8; } } }
    else if (F.mv === 'crab') {
      if (f.x > f.stop) { f.x -= F.spd * 1.6 * dt; f.vx = -1; } else f.vx = 0;
      if (f.at <= 0 && f.x < f.stop + 2) { f.at = F.at; f.n = (f.n || 0) + 1; const hv = F.boss && f.n % 4 === 0; this.shots.push({ kind: 'foe', x: f.x - 1.4, y: 2.2 + R() * 1.4, d: F.dmg * f.dK * (hv ? 2.4 : 1), from: f, vis: hv ? 'cannon' : R() < 0.5 ? 'ball' : 'urchin', t: 0 }); this.e({ t: 'foefire', f, hv }); }
      if (F.boss && !f.called && f.hp < f.max * 0.5) { f.called = 1; this.e({ t: 'call', f }); for (let i = 0; i < 6; i++) this.queue.push({ id: 'hamsi', at: this.t + i * 0.2 }); this.queue.sort((a, b) => a.at - b.at); }
    } else if (F.mv === 'angler') {
      if (f.st === 'in') { go(f.stop, 3.3, 2.4); if (f.x < f.stop + 0.8) { f.st = 'idle'; f.at = 1.6; f.sk = 5; } }
      else if (f.st === 'idle') { go(f.stop + Math.sin(f.ph * 0.6), 3.3 + Math.sin(f.ph * 0.9) * 0.6, 1.4); f.sk -= dt; if (f.sk <= 0) { f.sk = 8.5; this.e({ t: 'lure', f }); const c = this.its.filter(x => x.def.cd).sort(() => R() - 0.5).slice(0, 2 + (f.hp < f.max / 2 ? 1 : 0)); for (const x of c) x.off = 3; if (f.hp < f.max * 0.66) for (let i = 0; i < 3; i++) this.spawn('yavru', f.x + 0.5, f.y + (i - 1)); } if (f.at <= 0) { f.st = 'bite'; f.tm = 0.5; this.e({ t: 'roar', f }); } }
      else if (f.st === 'bite') { if (f.tm < 0) { go(fr + 1.1, 2.4, 19); if (f.x < fr + 2.2) { bite(); f.st = 'idle'; f.at = F.at; } } }
    }
  }
}
