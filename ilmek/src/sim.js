// İLMEK / sim.js: otomatik savaş. Çizimden habersiz; olayları emit ile bildirir.
const waveSize = n => Math.round(n <= 10 ? [0, 50, 90, 140, 200, 165, 285, 345, 410, 480, 320][n] : Math.min(640, 430 + (n - 10) * 20));
const geo = (a, b) => n => Math.pow(a, Math.min(n, 5) - 1) * Math.pow(b, Math.max(0, n - 5)), hpScale = geo(1.68, 1.92), dmScale = geo(1.35, 1.45);
class Sim {
  constructor(run, W, H, rng, emit) {
    this.run = run; this.W = W; this.H = H; this.R = rng; this.emit = emit || (() => {}); this.S = Loom.stats(run); this.t = 0; this.units = []; this.foes = []; this.proj = []; this.zones = []; this.hits = 0; this.kills = 0; this.live = 0; this.liveK = 0; this.ip = 0; this.saves = 2 * Loom.rel(run, 'can'); this.anka = 3 * Loom.rel(run, 'anka'); this.over = null; this.combo = 0; this.comboT = 0; this.howl = 0; this.spdK = Math.max(0.72, Math.min(1.25, H / 135)); this.fid = 1;
    this.hs = hpScale(run.wave) * (run.wave < 4 ? 0.86 : 1); this.ds = dmScale(run.wave); this.dealt = {}; for (const a of run.army) this.spawnUnit(a, true); this.form(true); this.plan();
  }
  /* ----- ordu ----- */
  spawnUnit(a, quiet, x, y) {
    const d = U[a.type], k = TMUL[a.tier], S = this.S, u = { a, id: a.id, type: a.type, tier: a.tier, path: a.path, d, x: x ?? this.W / 2, y: y ?? this.H * 0.8, hx: 0, hy: 0, cd: this.R() * d.cd, cd2: 1 + this.R() * 2, n: 0, tg: null, rt: 0, r: [0, 6, 8.5, 12, 14, 16][a.tier], hurt: 0, lx: 0, ly: 0, face: 0, mv: 0, sh: 0, dead: false, age: 0 };
    u.max = d.hp * k * S.hp * (1 + 0.5 * (S.type[a.type] - 1)); u.hp = u.max; u.atk = d.atk * k * S.dmg * S.type[a.type] * (1 + (S.gtype[a.type] || 0) / 100); u.sh = 0.2 * (S.rel.mendil || 0) * u.max; u.arm = (d.armor || 0) * a.tier + S.armor; this.units.push(u); if (!quiet) this.emit('spawn', u); return u;
  }
  form(snap) { // rolüne göre saf tut
    const rows = [[], [], [], []], cx = this.W / 2, half = Math.min(this.W / 2 - 9, 78); for (const u of this.units) if (!u.dead) rows[u.d.role].push(u); const ys = [0.52, 0.61, 0.71, Math.min(0.85, 1 - 23 / this.H)];
    rows.forEach((r, i) => { r.sort((a, b) => b.tier - a.tier || a.id - b.id); const per = Math.max(3, Math.floor(half * 2 / 19)); r.forEach((u, j) => { const l = Math.floor(j / per), k = j % per, c = Math.min(per, r.length - l * per), o = Math.ceil(k / 2) * (k % 2 ? 1 : -1), gap = Math.min(27, half * 2 / Math.max(1, c)); u.hx = Math.max(9, Math.min(this.W - 9, cx + (o + (c % 2 ? 0 : 0.5 * -1)) * gap)); u.hy = this.H * ys[i] + l * 11; if (snap) { u.x = u.hx; u.y = u.hy; } }); });
  }
  syncArmy(ev) { // tezgâhtan gelen olaylar
    for (const e of ev) { if (e.k === 'press') { this.emit('press', e.type); continue; } if (e.k === 'add') { this.spawnUnit(e.u, false, e.x, e.y); } else { const fr = this.units.filter(u => e.from.some(a => a.id === u.id)), x = fr.length ? fr.reduce((s, u) => s + u.x, 0) / fr.length : this.W / 2, y = fr.length ? fr.reduce((s, u) => s + u.y, 0) / fr.length : this.H * 0.7; this.units = this.units.filter(u => !fr.includes(u)); const n = this.spawnUnit(e.u, true, x, y); this.emit('merge', n, fr); } } this.form(false);
  }
  restat() { this.S = Loom.stats(this.run); }
  /* ----- dalga planı ----- */
  plan() {
    const n = this.run.wave, R = this.R, N = waveSize(n), T = Math.min(40, 13 + 2.2 * n), q = this.queue = []; const pool = { guve: 10 }; if (n >= 2) pool.tirtil = 5; if (n >= 3) pool.bocek = 2.6; if (n >= 4) pool.igneci = 2.2; if (n >= 6) pool.cekirge = 3; if (n >= 8) pool.bocek = 4;
    const keys = Object.keys(pool), sum = keys.reduce((s, k) => s + pool[k], 0), pickT = () => { let x = R() * sum; for (const k of keys) { x -= pool[k]; if (x < 0) return k; } return 'guve'; };
    const tr0 = Math.round(N * 0.34); for (let i = 0; i < tr0; i++) q.push({ t: 0.3 + T * Math.pow((i + R()) / tr0, 0.85), type: pickT(), x: 6 + (this.W - 12) * R() });
    let left = N - tr0, t = 0.5; const packs = Math.round(3.6 + n * 0.7), per = left / packs; for (let i = 0; i < packs && left > 0; i++) { const type = pickT(), k = Math.min(left, Math.round(per * (0.7 + R() * 0.6) * (type === 'guve' ? 1.25 : type === 'bocek' || type === 'igneci' ? 0.65 : 1))), x = this.W * (0.14 + 0.72 * R()), shape = Math.floor(R() * 3); for (let j = 0; j < k; j++) { const o = j - k / 2; q.push({ t: t + (shape === 1 ? Math.abs(o) * 0.09 : shape === 2 ? j * 0.11 : R() * 1.3), type, x: Math.max(6, Math.min(this.W - 6, shape === 1 ? x + o * 5 : x + (R() - 0.5) * (shape === 2 ? 14 : 46))) }); } left -= k; t += T / packs; } while (left-- > 0) q.push({ t: R() * T, type: 'guve', x: this.W * R() });
    if (n >= 3 && n % 5) { const e = 1 + Math.floor((n - 1) / 3); for (let i = 0; i < e; i++) q.push({ t: 6 + R() * (T - 8), type: n >= 6 && R() < 0.4 ? 'makas' : pickT(), x: this.W * (0.2 + 0.6 * R()), elite: 1 }); } if (n === 4 || n === 7 || n === 9 || n > 10) q.push({ t: T * 0.6, type: 'makas', x: this.W / 2 });
    const tr = Loom.rel(this.run, 'kapan'); if (n >= 2) for (let i = 0; i < (tr ? 2 : 1); i++) if (R() < 0.42 + 0.15 * tr) q.push({ t: 5 + R() * (T - 8), type: 'fare', x: R() < 0.5 ? 4 : this.W - 4 });
    if (n % 5 === 0) q.push({ t: 1.2, type: n % 10 === 5 ? 'kor' : 'ana', x: this.W / 2 }); q.sort((a, b) => a.t - b.t); this.total = q.length; this.boss = null; this.T = T;
  }
  addFoe(type, x, y, elite) {
    const d = FOE[type], late = this.run.wave > 10 && d.boss ? Math.pow(1.4, this.run.wave - 10) : 1, f = { id: this.fid++, type, d, x, y: y ?? -6, vx: 0, vy: 0, r: d.r * (elite ? 1.35 : 1), hp: 0, max: 0, dmg: d.dmg * this.ds * (elite ? 1.6 : 1), arm: (d.armor || 0) * (1 + 0.12 * this.run.wave), cd: this.R(), ph: this.R() * 6.28, elite: !!elite, px: 0, py: 0, hurt: 0, poi: 0, poiN: 0, poiT: 0, st: 0, kx: 0, ky: 0, tg: null, rt: this.R() * 0.3, z: 0, run: !elite && (type === 'guve' || type === 'cekirge') && this.run.wave > 1 && this.R() < 0.24 };
    f.max = f.hp = d.hp * (d.boss ? late : this.hs) * (elite ? 7 : 1); if (type === 'fare') f.dir = x < this.W / 2 ? 1 : -1, f.y = this.H * (0.18 + 0.3 * this.R()); if (d.boss) { this.boss = f; f.state = 'in'; f.st = 0; this.emit('boss', f); } if (elite) this.emit('elite', f); this.foes.push(f); return f;
  }
  /* ----- sorgular ----- */
  near(x, y, r, f) { let b = null, bd = r * r; for (const o of this.foes) { if (o.dead || (f && !f(o))) continue; const dx = o.x - x, dy = o.y - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; b = o; } } return b; }
  within(x, y, r, cb) { for (let i = 0; i < this.foes.length; i++) { const o = this.foes[i]; if (o.dead) continue; const dx = o.x - x, dy = o.y - y, q = r + o.r * 0.7; if (dx * dx + dy * dy < q * q) cb(o); } }
  /* ----- hasar ----- */
  hit(f, dmg, u, o = {}) {
    if (f.dead) return; const S = this.S, rl = S.rel, dep = o.dep || 0; let cr = false; if (u && !o.dot && this.R() < u.d.crit + S.crit) { cr = true; dmg *= S.critD; } if (f.d.boss) dmg *= S.boss * (u?.type === 'akrep' && u.path === 'B' ? 1.6 : 1); if (!o.dot) dmg = Math.max(dmg * 0.25, dmg - f.arm);
    f.hp -= dmg; f.hurt = 0.12; if (u) this.dealt[u.type] = (this.dealt[u.type] || 0) + dmg; this.emit('hit', f, dmg, cr, o.dot);
    if (u && !u.dead && rl.kok && !o.dot) this.heal(u, dmg * 0.05 * rl.kok);
    if (u && !o.dot && dep === 0) { this.hits++; if (rl.zehir) this.poison(f, dmg * 0.25 * rl.zehir, u);
      if (rl.boncuk && this.R() < 0.08 * rl.boncuk) { let c = f; const seen = new Set([f]); for (let i = 0; i < 3; i++) { const n = this.near(c.x, c.y, 42, x => !seen.has(x)); if (!n) break; seen.add(n); this.emit('chain', c, n); this.hit(n, dmg * 0.7 + 4 * this.hs, u, { dep: 1 }); c = n; } }
      if (rl.cingirak && this.hits % Math.max(3, 13 - 2 * rl.cingirak) === 0) { this.emit('ring', f.x, f.y, 20, 'y'); this.within(f.x, f.y, 20, n => n !== f && this.hit(n, dmg * 0.8, u, { dep: 1 })); }
      if (cr && rl.tarak && this.R() < 0.22 * rl.tarak) for (let i = 0; i < 4; i++) { const a = this.foes[Math.floor(this.R() * this.foes.length)]; if (a && !a.dead) { this.emit('bolt', a.x, a.y); this.hit(a, dmg * 0.9 + 6 * this.hs, u, { dep: 1 }); } } }
    if (u?.path === 'B' && u.type === 'goz') f.curse = 3; if (u?.path === 'B' && u.type === 'akrep' && !f.d.boss && f.hp > 0 && f.hp < f.max * 0.2) { f.hp = 0; this.emit('cut', f); }
    if (f.hp <= 0) this.kill(f, u, dep);
  }
  poison(f, dps, u) { f.poiN = Math.min(8, f.poiN + 1); f.poi = Math.max(f.poi, dps); f.poiT = 3; f.poiU = u; }
  kill(f, u, dep = 0) {
    if (f.dead) return; f.dead = true; const S = this.S, rl = S.rel; this.kills++; this.run.kills++; this.combo++; this.comboT = 1.6; this.run.stats.combo = Math.max(this.run.stats.combo, this.combo); this.liveK++; if (this.liveK >= S.liveNeed && this.live < 5) { this.liveK = 0; this.live++; this.emit('live'); }
    let n = (f.d.boss ? 45 : f.elite ? 7 : f.type === 'makas' ? 8 : f.type === 'fare' ? 12 : 0.29) * S.ip; for (const e of this.units) if (e.type === 'eli' && e.path === 'B' && !e.dead && Math.hypot(e.x - f.x, e.y - f.y) < 48) { n += 0.5; break; } this.run.frac += n; const g = Math.floor(this.run.frac); this.run.frac -= g; this.run.ip += g; this.ip += g; this.emit('kill', f, g, u);
    if (f.elite || f.type === 'makas') this.drop(f, f.elite ? 1 : 0); else if (f.type === 'fare') for (let i = 0; i < 1 + (rl.kapan || 0); i++) this.drop(f, 1); else if (!f.d.boss && this.R() < 0.004 * Math.min(2, Loom.luck(this.run))) this.drop(f, 0);
    if (rl.kor && dep < 7 && this.R() < 0.1 * rl.kor) { this.emit('boom', f.x, f.y, 15); this.within(f.x, f.y, 15, n => this.hit(n, f.max * 0.3 + 5 * this.hs, null, { dep: dep + 1 })); }
    if (f.curse > 0 && dep < 7) { this.emit('boom', f.x, f.y, 16, 'p'); this.within(f.x, f.y, 16, n => this.hit(n, Math.min(f.max * 0.35, 60 * this.hs), null, { dep: dep + 1 })); }
    if (f.poiT > 0) { if (rl.sahmeran) { let c = 0; this.within(f.x, f.y, 24, n => { if (c++ < 4 && n !== f) { this.poison(n, f.poi, f.poiU); this.emit('chain', f, n, 'g'); } }); } if (f.poiU?.path === 'A' && f.poiU.type === 'akrep') this.zones.push({ x: f.x, y: f.y, r: 13, t: 2.4, dps: f.poi * 0.9, c: 'g', u: f.poiU, tk: 0 }); }
    if (u?.type === 'kurt' && u.path === 'A') this.howl = Math.min(12, this.howl + 1), this.howlT = 3;
    if (f.d.boss) { this.run.stats.bosses++; this.boss = null; this.queue.length = 0; this.bossDead = 0.9; const g = { r: Math.min(4, 1 + Loom.rarity(this.run)), gear: 1 }; this.run.bundles.push(g); this.emit('drop', f.x, f.y, g); for (let i = 0; i < 3; i++) this.drop(f, 1); }
    else if ((f.elite && this.R() < 0.16) || (f.type === 'makas' && this.R() < 0.1)) { const g = { r: Loom.rarity(this.run), gear: 1 }; this.run.bundles.push(g); this.emit('drop', f.x, f.y, g); }
  }
  drop(f, min) { const b = Loom.bundle(this.run, min); this.emit('drop', f.x + (this.R() - 0.5) * 12, f.y + (this.R() - 0.5) * 8, b); }
  heal(u, v) { if (u.dead) return; const h = Math.min(v, u.max - u.hp); if (h > 0) u.hp += h; return h; }
  hurt(u, dmg, f) {
    if (u.dead || u.dash > 0) return; let k = 1; for (const o of this.units) if (o.type === 'koc' && o.path === 'B' && !o.dead && Math.abs(o.x - u.x) < 40 && Math.abs(o.y - u.y) < 40) { k = 0.65; break; } dmg = Math.max(dmg * 0.2, dmg - u.arm) * k; if (u.sh > 0) { const a = Math.min(u.sh, dmg); u.sh -= a; dmg -= a; } u.hp -= dmg; u.hurt = 0.14; this.emit('ouch', u, dmg); if (u.type === 'koc' && u.path === 'B' && f && !f.dead) this.hit(f, dmg * 0.8 + u.atk * 0.4, u, { dep: 1 });
    if (u.hp <= 0) { if (!u.rez && this.units.some(e => e.type === 'eli' && e.path === 'A' && !e.dead && e !== u)) { u.rez = 1; u.hp = u.max * 0.45; this.emit('rise', u); return; } if (this.saves > 0) { this.saves--; u.hp = u.max * 0.5; this.emit('rise', u); return; } if (this.anka > 0) { this.anka--; u.hp = u.max * 0.6; this.emit('boom', u.x, u.y, 26, 'o'); this.within(u.x, u.y, 26, n => this.hit(n, u.max * 0.5, null, { dep: 1 })); this.emit('rise', u, 1); return; } u.dead = true; this.emit('fall', u); }
  }
  beat() { // kirkit vuruşu: tezgâhtan yayılan şok
    const d = 22 * this.hs * this.S.kirkit * this.S.dmg; this.emit('beat'); for (const f of [...this.foes]) { if (f.dead) continue; const k = Math.max(0.35, Math.min(1, f.y / this.H + 0.25)); if (!f.d.boss) { f.ky -= 130 * k; f.st = Math.max(f.st || 0, 0.25); } this.hit(f, d * k, null, { dep: 1 }); } if (this.S.rel.saman) for (const u of this.units) this.heal(u, u.max * 0.1 * this.S.rel.saman);
  }
  /* ----- adım ----- */
  step(dt) {
    if (this.over) return; this.t += dt; const { R, S, W, H } = this; if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) { this.emit('comboEnd', this.combo); this.combo = 0; } } if (this.howlT > 0) { this.howlT -= dt; if (this.howlT <= 0) this.howl = 0; }
    while (this.queue.length && this.queue[0].t <= this.t) { const q = this.queue.shift(); this.addFoe(q.type, q.x, undefined, q.elite); }
    if (this.foes.length < 3 && this.queue.length && this.queue[0].t > this.t + 0.8 && !this.boss) { const s = this.queue[0].t - this.t - 0.5; for (const q of this.queue) q.t -= s; }
    this.stepUnits(dt); this.stepFoes(dt); this.stepProj(dt);
    for (const z of this.zones) { z.t -= dt; z.tk -= dt; if (z.tk <= 0) { z.tk = 0.25; this.within(z.x, z.y, z.r, n => this.hit(n, z.dps * 0.25, z.u, { dot: 1, dep: 1 })); } } this.zones = this.zones.filter(z => z.t > 0); this.foes = this.foes.filter(f => !f.dead);
    if (this.bossDead > 0) { this.bossDead -= dt; if (this.bossDead <= 0) for (const f of [...this.foes]) this.kill(f, null, 9); }
    if (this.run.warp <= 0) { this.over = 'lose'; this.emit('over', 'lose'); } else if (!this.queue.length && !this.foes.some(f => !f.dead)) { this.over = 'win'; this.emit('over', 'win'); }
  }
  aim(u, r) { let b = null, bs = 1e9; const lim = r * r, top = this.t > this.T + 12 ? 0 : u.d.role <= 1 ? this.H * 0.36 : this.H * 0.17; for (const f of this.foes) { if (f.dead || (f.y < top && !f.tg && !f.d.boss)) continue; const dx = f.x - u.x, dy = f.y - u.y, d = dx * dx + dy * dy; if (d > lim) continue; const s = Math.sqrt(d) - f.y * 0.22 - (f.type === 'fare' ? 24 : 0); if (s < bs) { bs = s; b = f; } } return b; }
  stepUnits(dt) {
    const S = this.S, rl = S.rel, haste = S.as * (rl.dis && this.t < 8 ? 1 + 0.4 * rl.dis : 1);
    for (const u of this.units) {
      if (u.dead) continue; u.age += dt; u.hurt = Math.max(0, u.hurt - dt); u.lx *= Math.exp(-12 * dt); u.ly *= Math.exp(-12 * dt); if (S.regen) this.heal(u, u.max * S.regen * dt); if (u.age < 0.45 && u.fresh) continue;
      const as = haste * (u.type === 'kurt' ? (S.perk === 'kurt' ? 1.15 : 1) * (1 + 0.05 * this.howl) : 1); u.cd -= dt * as; u.cd2 -= dt * as; const d = u.d, t = u.tier;
      if (u.dash > 0) { u.dash -= dt; const sp = 200; u.x += u.dx * sp * dt; u.y += u.dy * sp * dt; u.x = Math.max(6, Math.min(this.W - 6, u.x)); u.y = Math.max(this.H * 0.24, Math.min(this.H, u.y)); const w = 5 + 2.4 * t; this.within(u.x, u.y, w, f => { if (u.seen.has(f.id)) return; u.seen.add(f.id); if (!f.d.boss) { f.kx += u.dx * 70 - u.dy * (R0(f.id) - 0.5) * 160; f.ky += u.dy * 70 + u.dx * (R0(f.id) - 0.5) * 160; } this.hit(f, u.atk * 1.7, u); }); if (u.dash <= 0 || u.y <= this.H * 0.245) { u.dash = 0; if (u.path === 'A') { this.emit('ring', u.x, u.y, 24, 'o'); this.within(u.x, u.y, 24, f => this.hit(f, u.atk * 1.5, u, { dep: 1 })); } } continue; }
      if (u.dive > 0) { u.dive -= dt; if (u.dive <= 0) { u.x = u.vx; u.y = u.vy; this.emit('ring', u.x, u.y, 19, 'w'); this.within(u.x, u.y, 19, f => this.hit(f, u.atk * 6, u)); } continue; }
      u.rt -= dt; if (u.rt <= 0 || !u.tg || u.tg.dead) { u.rt = 0.22; u.tg = this.aim(u, d.role <= 1 ? 74 + 8 * t : d.range + 8 * t); } const g = u.tg; let mx = 0, my = 0; const bs = g?.d.boss, reach = d.range + u.r * (bs ? 0.9 : 0.5) + (g ? g.r * (bs ? 1.05 : 0.7) : 0);
      if (g) { const dx = g.x - u.x, dy = g.y - u.y, L = Math.hypot(dx, dy) || 1; if (d.role <= 1) { if (L > reach * 0.85) { mx = dx / L; my = dy / L; } } else if (u.type === 'ejder' || u.type === 'eli') { if (L > d.range * 0.75) { mx = dx / L * 0.6; my = dy / L * 0.6; } }
        if (L < reach + (d.role > 1 ? 999 : 2) && u.cd <= 0) this.attack(u, g, dx / L, dy / L, L); }
      if (!mx && !my) { const dx = u.hx - u.x, dy = u.hy - u.y, L = Math.hypot(dx, dy); if ((!g || d.role > 1) && L > 2) { mx = dx / L * 0.7; my = dy / L * 0.7; } }
      if (u.br > 0) { u.br -= dt; u.brT -= dt; if (u.brT <= 0) { u.brT = 0.11; if (u.path === 'B') u.ba += 0.75; else if (g) { let q = Math.atan2(g.y - u.y, g.x - u.x) - u.ba; while (q > 3.1416) q -= 6.2832; while (q < -3.1416) q += 6.2832; u.ba += q * 0.25; } const L = d.range + 6 * t, ca = Math.cos(u.ba), sa = Math.sin(u.ba), half = u.path === 'B' ? 0.8 : 0.42 + 0.05 * t; this.emit('fire', u, u.ba, L); for (const f of this.foes) { if (f.dead) continue; const dx = f.x - u.x, dy = f.y - u.y, q = Math.hypot(dx, dy); if (q < L + f.r && (dx * ca + dy * sa) / (q || 1) > Math.cos(half)) this.hit(f, u.atk, u, { dep: this.R() < 0.25 ? 0 : 1 }); } if (u.path === 'A' && this.R() < 0.5) this.zones.push({ x: u.x + ca * L * (0.4 + 0.6 * this.R()), y: u.y + sa * L * (0.4 + 0.6 * this.R()), r: 10, t: 2.2, dps: u.atk * 2.2, c: 'o', u, tk: 0 }); } mx *= 0.3; my *= 0.3; }
      const sp = d.spd * (d.role <= 1 ? 1 + 0.04 * this.howl * (u.type === 'kurt' ? 1 : 0) : 1); let sx = 0, sy = 0; for (const o of this.units) { if (o === u || o.dead) continue; const dx = u.x - o.x, dy = u.y - o.y, q = u.r + o.r - 1, L2 = dx * dx + dy * dy; if (L2 < q * q && L2 > 0.01) { const L = Math.sqrt(L2); sx += dx / L * (q - L); sy += dy / L * (q - L); } }
      if (this.boss && !u.d.fly) { const b = this.boss, dx = u.x - b.x, dy = u.y - b.y + 3, q = b.r * 1.02 + u.r * 0.75, L = Math.hypot(dx, dy) || 1; if (L < q) { sx += dx / L * (q - L) * 2.5; sy += Math.max(0.25, dy / L) * (q - L) * 2.5; } } u.x += (mx * sp + sx * 4) * dt; u.y += (my * sp + sy * 4) * dt; const lo = this.boss ? 10 : d.role <= 1 ? this.H * 0.34 : this.H * 0.4; u.x = Math.max(6, Math.min(this.W - 6, u.x)); u.y = Math.max(Math.min(u.y + 60 * dt, lo), Math.min(this.H - 3, u.y)); u.mv = Math.abs(mx) + Math.abs(my); if (mx || my) u.dirx = mx;
    }
  }
  attack(u, g, nx, ny, L) {
    const t = u.tier; u.cd = u.d.cd; u.n++;
    switch (u.type) {
      case 'kurt': { let k = 1; if (u.path === 'B' && u.n % 4 === 0) { let b = null; for (const f of this.foes) if (!f.dead && f.y > this.H * 0.15 && Math.hypot(f.x - u.x, f.y - u.y) < 110 && (!b || f.hp > b.hp)) b = f; if (b) { this.emit('blink', u, b); u.x = b.x; u.y = Math.max(6, b.y - b.r - 4); g = b; k = 4; nx = 0; ny = 1; } } u.lx = nx * 6; u.ly = ny * 6; this.emit('bite', u, g); this.hit(g, u.atk * k, u); if (t > 1) this.within(g.x, g.y, [0, 0, 8, 12, 15, 21][t], f => f !== g && this.hit(f, u.atk * k * 0.55, u, { dep: 1 })); break; }
      case 'koc': if (u.cd2 <= 0) { u.cd2 = u.path === 'A' ? 2.2 : 4.4; let b = g, bn = 0; for (let i = 0; i < 7; i++) { const f = this.foes[Math.floor(this.R() * this.foes.length)]; if (!f || f.dead || f.y < this.H * 0.16 || Math.hypot(f.x - u.x, f.y - u.y) > 70) continue; let n = 0; this.within(f.x, f.y, 14, () => n++); if (n > bn) { bn = n; b = f; } } const dx = b.x - u.x, dy = b.y - u.y, q = Math.hypot(dx, dy) || 1; u.dx = dx / q; u.dy = dy / q; u.dash = (34 + 9 * t) / 200; u.seen = new Set(); this.emit('charge', u); break; } u.lx = nx * 5; u.ly = ny * 5; this.emit('butt', u, g); this.within(g.x, g.y, 6 + 2.5 * t, f => { if (!f.d.boss) { f.kx += nx * 55; f.ky += ny * 55; } this.hit(f, u.atk, u, { dep: f === g ? 0 : 1 }); }); break;
      case 'goz': { const a = Math.atan2(ny, nx), fan = u.path === 'A' ? [-0.3, 0, 0.3] : [0]; for (const o of fan) { const ca = Math.cos(a + o), sa = Math.sin(a + o), len = 150, w = 1.6 + 0.9 * t; this.emit('beam', u, u.x + ca * len, u.y + sa * len, t); let c = 0; for (const f of this.foes) { if (f.dead) continue; const dx = f.x - u.x, dy = f.y - u.y, al = dx * ca + dy * sa; if (al < 0 || al > len || f.y < this.H * 0.06) continue; if (Math.abs(dx * sa - dy * ca) < w + f.r * 0.8) this.hit(f, u.atk * Math.max(0.35, 1 - 0.12 * c), u, { dep: c++ ? 1 : 0 }); } } break; }
      case 'akrep': { const r = [0, 8, 11, 15, 18, 25][t]; u.lx = nx * 4; u.ly = ny * 4; this.emit('sting', u, g, r); const k = this.S.rel.sahmeran ? 1 + this.S.rel.sahmeran : 1; this.within(g.x, g.y, r, f => { this.hit(f, u.atk, u, { dep: f === g ? 0 : 1 }); this.poison(f, u.atk * 0.9 * k, u); }); break; }
      case 'kus': { if (u.path === 'B' && u.cd2 <= 0) { u.cd2 = 3; u.dive = 0.42; u.vx = g.x; u.vy = Math.min(this.H - 6, g.y); this.emit('dive', u); break; } let n = [0, 2, 3, 5, 7, 9][t]; if (u.path === 'A') n *= 2; const a = Math.atan2(ny, nx); for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * (0.62 / Math.max(2, n)) * 1.4, p = 165; this.proj.push({ x: u.x, y: u.y - 4, vx: Math.cos(a + o) * p, vy: Math.sin(a + o) * p, t: 0.75, dmg: u.atk * (u.path === 'A' ? 0.7 : 1) * (t > 1 ? [0, 0, 2.2, 3.1, 4.4, 5.6][t] / [0, 0, 3, 5, 7, 9][t] * 1.35 : 1), u, pr: (t >= 3 ? 2 : 1) + (u.path === 'A' ? 1 : 0), seen: [] }); } this.emit('shot', u); break; }
      case 'eli': { const r = u.d.range + 3 * t; this.emit('pulse', u, r); for (const o of this.units) if (!o.dead && Math.hypot(o.x - u.x, o.y - u.y) < r + 8) { const h = this.heal(o, u.atk * 1.5); if (h > 1) this.emit('heal', o, h); } this.within(u.x, u.y, r, f => this.hit(f, u.atk * (u.path === 'B' ? 1.5 : 0.75), u, { dep: 1 })); break; }
      case 'ejder': u.br = u.path === 'B' ? 1.5 : 1.05; u.brT = 0; u.ba = Math.atan2(ny, nx); u.cd = u.d.cd; this.emit('breath', u); break;
    }
  }
  stepFoes(dt) {
    const { W, H } = this, foes = this.foes, k = this.spdK * (this.t > this.T + 40 ? 1.8 : 1), cell = 11, cols = Math.ceil(W / cell) + 1, grid = this.grid || (this.grid = new Map()); grid.clear();
    for (const f of foes) { const key = ((f.y / cell) | 0) * cols + ((f.x / cell) | 0); f.key = key; const g = grid.get(key); if (g) g.push(f); else grid.set(key, [f]); }
    for (const f of foes) {
      if (f.dead) continue; const d = f.d; f.hurt = Math.max(0, f.hurt - dt); if (f.curse > 0) f.curse -= dt; if (f.poiT > 0) { f.poiT -= dt; f.pk = (f.pk || 0) - dt; if (f.pk <= 0) { f.pk = 0.33; this.hit(f, f.poi * (0.6 + 0.4 * f.poiN) * 0.33, f.poiU, { dot: 1, dep: 1 }); if (f.dead) continue; } if (f.poiT <= 0) f.poiN = 0, f.poi = 0; }
      f.x += f.kx * dt; f.y += f.ky * dt; const fr = Math.exp(-5 * dt); f.kx *= fr; f.ky *= fr; f.ph += dt; f.cd -= dt; if (d.boss) { this.stepBoss(f, dt); continue; } if (f.st > 0) { f.st -= dt; continue; }
      if (f.type === 'fare') { f.x += f.dir * d.spd * k * dt; f.y += Math.sin(f.ph * 2.2) * 14 * dt; if (f.x < 2 || f.x > W - 2) { f.lap = (f.lap || 0) + 1; if (f.lap >= 4) { f.dead = true; this.emit('escape', f); continue; } f.dir *= -1; f.x = Math.max(3, Math.min(W - 3, f.x)); f.y = Math.min(H * 0.85, f.y + 8); } continue; }
      f.rt -= dt; if (f.rt <= 0 || (f.tg && f.tg.dead)) { f.rt = 0.35; f.tg = null; let bd = f.run || this.t > this.T + 35 ? 0 : 1e9; for (const u of this.units) { if (u.dead || (u.d.fly && !d.fly && !d.shoot)) continue; const q = Math.hypot(u.x - f.x, u.y - f.y) - u.r, ag = (d.shoot || 22) * (u.type === 'koc' ? (u.path === 'B' ? 2.4 : 1.5) : 1); if (q < ag && q < bd) { bd = q; f.tg = u; } } }
      let vx = Math.sin(f.ph * 2.3 + f.id) * (d.fly ? 11 : 3), vy = d.spd * (f.y < H * 0.22 ? 2.1 : 1); const g = f.tg;
      if (g) { const dx = g.x - f.x, dy = g.y - f.y, L = Math.hypot(dx, dy) || 1, reach = f.r + g.r * 0.75; if (d.shoot) { if (L < d.shoot + g.r && f.y > H * 0.2) { vx *= 0.3; vy = 0; if (f.cd <= 0) { f.cd = 1.7; this.proj.push({ x: f.x, y: f.y, vx: dx / L * 78, vy: dy / L * 78, t: 1.2, dmg: f.dmg, foe: 1, f }); this.emit('pin', f); } } } else if (L < reach + 2) { vx = 0; vy = 0; if (f.cd <= 0) { f.cd = f.type === 'makas' ? 1.6 : 0.9; f.bite = 0.2; if (f.type === 'makas') { this.emit('snip', f); for (const u of this.units) if (!u.dead && Math.hypot(u.x - f.x, u.y - f.y) < 17 + u.r) this.hurt(u, f.dmg, f); } else this.hurt(g, f.dmg, f); } } else { vx = vx * 0.3 + dx / L * d.spd * 1.15; vy = dy / L * d.spd * 1.15; } }
      if (d.hop) { f.hopT = (f.hopT ?? this.R()) - dt; if (f.hopT <= 0) { f.hopT = 1.15; f.air = 0.42; const a = g ? Math.atan2(g.y - f.y, g.x - f.x) : 1.57 + (this.R() - 0.5) * 1.1; f.hx = Math.cos(a) * d.hop / 0.42; f.hy = Math.sin(a) * d.hop / 0.42; } if (f.air > 0) { f.air -= dt; f.z = Math.sin(Math.max(0, f.air) / 0.42 * 3.14) * 11; vx = f.hx; vy = f.hy; } else { f.z = 0; vx = vy = 0; } }
      let sx = 0, sy = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = grid.get(f.key + a * cols + b); if (q) for (const o of q) { if (o === f || o.d.boss) continue; const dx = f.x - o.x, dy = f.y - o.y, m = (f.r + o.r) * 0.86, L2 = dx * dx + dy * dy; if (L2 < m * m) { const L = Math.sqrt(L2) || 0.5; sx += dx / L * (m - L); sy += dy / L * (m - L); } } }
      const sl = f.bite > 0 ? 0.3 : 1; if (f.bite > 0) f.bite -= dt; f.x += (vx * k * sl + sx * 5) * dt; f.y += (vy * k * sl + Math.max(-2, sy) * 5) * dt; f.x = Math.max(3, Math.min(W - 3, f.x)); f.dirx = vx;
      if (f.y > H + 2) { f.dead = true; const lk = (d.leak || 1) * (f.elite ? 2 : 1); this.run.warp = Math.max(0, this.run.warp - lk); this.emit('leak', f, lk); }
    }
  }
  stepBoss(b, dt) {
    const { W, H } = this; b.st -= dt; const alive = this.units.filter(u => !u.dead), mad = b.hp < b.max * 0.5; if (mad && !b.mad) { b.mad = 1; this.emit('mad', b); }
    if (b.type === 'kor') {
      if (b.state === 'in') { b.y += 26 * dt; if (b.y > 30) { b.state = 'walk'; b.st = 1.2; } }
      else if (b.state === 'walk') { b.x += (W / 2 + Math.sin(b.ph * 0.8) * W * 0.28 - b.x) * dt * 1.4; b.y += (30 - b.y) * dt * 2; if (b.st <= 0) { let bx = alive.length ? alive[Math.floor(this.R() * alive.length)] : { x: W * this.R(), y: H }; b.ax = Math.max(12, Math.min(W - 12, bx.x + (bx.x - b.x) * 0.15)); b.ay = H - 4; b.sx = b.x; b.sy = b.y; b.state = 'aim'; b.st = mad ? 0.75 : 1.15; this.emit('aim', b, b.st); } }
      else if (b.state === 'aim') { if (b.st <= 0) { b.state = 'cut'; b.st = 0.55; b.seen = new Set(); this.emit('cutgo', b); } }
      else if (b.state === 'cut') { const p = 1 - Math.max(0, b.st) / 0.55; b.x = b.sx + (b.ax - b.sx) * p; b.y = b.sy + (b.ay - b.sy) * p; for (const u of alive) if (!b.seen.has(u.id) && Math.hypot(u.x - b.x, u.y - b.y) < 16 + u.r) { b.seen.add(u.id); this.hurt(u, b.dmg, b); this.emit('snip', { x: u.x, y: u.y, d: b.d }); } if (b.st <= 0) { this.run.warp = Math.max(0, this.run.warp - 2); this.emit('leak', b, 2); b.state = 'back'; b.st = mad ? 1.3 : 2; } }
      else if (b.state === 'back') { b.y += (30 - b.y) * dt * 1.6; if (b.st <= 0) { b.state = 'walk'; b.st = mad ? 0.5 : 1.1; } }
    } else {
      if (b.state === 'in') { b.y += 20 * dt; if (b.y > 28) { b.state = 'walk'; b.st = 1.6; b.n = 0; } }
      else { b.x += (W / 2 + Math.sin(b.ph * 0.55) * W * 0.3 - b.x) * dt; b.y += (28 + Math.sin(b.ph * 1.3) * 5 + (mad ? 9 : 0) - b.y) * dt * 1.5; if (b.st <= 0) { b.n++; const m = b.n % 3; if (m === 1) { this.emit('brood', b); for (let i = 0; i < (mad ? 16 : 10); i++) { const f = this.addFoe('guve', b.x + (this.R() - 0.5) * 50, b.y + 8); f.kx = (this.R() - 0.5) * 160; f.ky = 40 * this.R(); } } else if (m === 2) { this.emit('gust', b); for (const u of alive) { this.hurt(u, b.dmg * 0.6, b); u.y = Math.min(H - 4, u.y + 16); } if (mad) { this.run.warp = Math.max(0, this.run.warp - 1); this.emit('leak', b, 1); } } else { this.emit('brood', b); for (let i = 0; i < (mad ? 8 : 5); i++) { const f = this.addFoe('tirtil', b.x + (i - 2) * 13, b.y + 14); f.ky = 60; } } b.st = mad ? 2.1 : 3.1; } }
      for (const u of alive) if (b.cd <= 0 && Math.hypot(u.x - b.x, u.y - b.y) < b.r + u.r) { b.cd = 0.8; this.hurt(u, b.dmg * 0.5, b); }
    }
  }
  stepProj(dt) {
    for (const p of this.proj) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.foe) { for (const u of this.units) if (!u.dead && Math.hypot(u.x - p.x, u.y - p.y) < u.r) { this.hurt(u, p.dmg, p.f); p.t = 0; break; } } else for (const f of this.foes) { if (f.dead || p.seen.includes(f.id)) continue; const dx = f.x - p.x, dy = f.y - p.y, q = f.r + 2; if (dx * dx + dy * dy < q * q) { p.seen.push(f.id); this.hit(f, p.dmg, p.u); if (p.seen.length >= p.pr) { p.t = 0; break; } } } }
    this.proj = this.proj.filter(p => p.t > 0 && p.x > -5 && p.x < this.W + 5 && p.y > -12 && p.y < this.H + 8);
  }
}
const R0 = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
