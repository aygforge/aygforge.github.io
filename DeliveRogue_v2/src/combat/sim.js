// Deterministic, headless combat simulation. 60 Hz fixed step. No DOM, no rendering, no Math.random.
import { streams } from '../core/rng.js';
import { clamp, TAU, segDist, angDiff } from '../core/math.js';
import { derive, CAPS } from './stats.js';
import { val, MASTERIES } from '../content/skills.js';
import { weapon as weaponDef } from '../content/couriers.js';
import { ENEMY } from '../content/enemies.js';
import { RESTAURANTS } from '../content/restaurants.js';
import { contract as contractDef, COMBO, comboTier } from '../content/contracts.js';
import { buildArena, solidAt, los, collide, flowField } from '../world/arena.js';
import { TILE, COLS, ROWS, W, H } from '../world/layouts.js';
import { initHazards, updateHazards, terrain } from '../world/hazards.js';
import { makeOffers, eligibleEvolutions, masteryProgress } from '../progression/offers.js';
import { planWave } from '../ai/director.js';
import { updateZones } from './zones.js';
import { updateEnemy, initEnemy, armorMod, onEnemyDeath } from '../ai/enemyAI.js';
import { updateBoss, initBoss } from '../ai/bosses.js';
import { fireWeapon, updateShots, updateCompanions, updateActive, startActive } from './weapons.js';
export const DT = 1 / 60, CAP = { shots: 180, bullets: 120, zones: 90, enemies: 36, orbs: 120 };
export const nextXp = l => Math.round(8 + 3 * (l - 1) + .5 * Math.pow(l - 1, 1.35));
// enemy growth: [base, per local episode, per restaurant, per wave]
export const GROW = { hp: [1, .024, .066, .028], dmg: [1.12, .015, .038, .012], ease: [1.15, .92, .88, .86, .86, .78] }; // ease: learning curve of the first six episodes
const grow = (g, local, r, wave) => g[0] + g[1] * (local - 1) + g[2] * (r - 1) + g[3] * (wave - 1);
export const hpMult = (local, r, wave) => grow(GROW.hp, local, r, wave), dmgMult = (local, r, wave) => grow(GROW.dmg, local, r, wave) * (r === 1 && GROW.ease[local - 1] || 1);
let UID = 1;
export class Sim {
  constructor(cfg) {
    this.cfg = cfg; this.rng = streams(cfg.seed); this.quiet = !!cfg.quiet; this.events = []; this.log = { phases: [], evos: [], picks: [], attacks: new Set(), seen: new Set(), killed: {}, waveTimes: [], hits: [], bossTimes: [] };
    this.weapon = weaponDef(cfg.weapon); this.contract = cfg.contract ? contractDef(cfg.contract) : null; this.contractFx = this.contract ? this.contract.fx : {};
    this.skills = {}; this.evos = []; this.masteries = []; this.masterySeen = []; this.level = 1; this.xp = 0; this.pending = 0; this.choice = null; this.rerolls = 1; this.deferred = new Set();
    this.t = 0; this.combatT = 0; this.wave = 0; this.waves = cfg.waves || Infinity; this.phase = 'prep'; this.phaseT = 0; this.over = null; this.timer = cfg.timer || 0;
    this.enemies = []; this.shots = []; this.bullets = []; this.zones = []; this.orbs = []; this.queue = []; this.boss = null;
    this.stats = { kills: 0, elites: 0, bosses: 0, dmg: 0, taken: 0, hits: 0, noHitWaves: 0, wavesCleared: 0, bestCombo: 0, hpLoss: 0, bossKills: [], revived: false, firstSkillT: null, healed: 0 };
    this.tips = 0; this.tipBonus = 0; this.combo = 0; this.waveHits = 0;
    this.player = { x: 7.5 * TILE, y: 17.5 * TILE, vx: 0, vy: 0, r: 8, hp: 1, shield: 0, guard: 0, guardT: 0, iframe: 0, face: 0, dir: 0, moving: false, moveT: 0, stillT: 9, movingT: 0, fireAcc: 0, charge: 0, active: 0, activeKind: null, hitlessT: 0, slow: 0, slowT: 0, burn: 0, burnT: 0, stagger: 0, atk: 0, aim: 0, dodge: 0, shot: 0 };
    this.target = null; this.tgtT = 0; this.lockT = 0; this.cd = {}; this.comp = { t: 0, launcher: 0, heal: 0, sat: 0, ang: 0, scout: 0, plates: [0, 0, 0] }; this.recent = {}; this.marks = 0;
    this.ff = new Uint16Array(COLS * ROWS); this.ffT = 0; this.terr = {}; this.terrE = {}; this.hash = new Map();
    this.recalc(true); this.player.hp = this.st.maxHp; this.startWave(1, true);
  }
  // ---------- setup ----------
  fx(type, a, b, c) { if (!this.quiet && this.events.length < 400) this.events.push({ type, a, b, c }); }
  waveInfo(n) {
    const c = this.cfg; if (c.waveInfo) return c.waveInfo(n, this);
    return { r: c.r, local: c.local, wave: n, waves: this.waves, twist: c.twist, boss: n === this.waves && c.boss ? 'r' + String(c.r).padStart(2, '0') + (c.boss === 'mini' ? '_mini' : '_boss') : null, kind: c.kind };
  }
  setArena(r, kind, variant) {
    const rid = 'r' + String(r).padStart(2, '0'); this.restaurant = RESTAURANTS[r - 1]; this.arena = buildArena(rid, kind, this.cfg.seed, variant); this.grid = this.arena.grid; initHazards(this);
    collide(this.grid, this.player, this.player.r); if (solidAt(this.grid, this.player.x, this.player.y)) { this.player.x = 7.5 * TILE; this.player.y = 17.5 * TILE; } this.ffT = 0; this.fx('arena');
  }
  startWave(n, first) {
    this.wave = n; const w = this.info = this.waveInfo(n); if (!w) return this.finish(true);
    const variant = Math.floor((n - 1) / 3), key = [w.r, w.kind, variant].join(); if (key !== this.arenaKey) { this.arenaKey = key; this.setArena(w.r, w.kind, variant); }
    this.hpM = hpMult(w.local, w.r, w.wave) * (this.cfg.hpMul || 1) * (w.hpMul || 1); this.dmgMul = dmgMult(w.local, w.r, w.wave) * (this.cfg.dmgMul || 1) * (w.dmgMul || 1);
    this.spawnMark = this.rng.spawn.s; this.plan = planWave(this, w); this.phase = 'prep'; this.phaseT = first && this.cfg.quick ? .1 : 3; this.zones.length = 0; this.bullets.length = 0; this.waveT = 0; this.waveHits = 0; this.gi = 0; this.fx('prep', n);
  }
  recalc(full) {
    const c = this.cfg, old = this.st ? this.st.maxHp : 0;
    this.st = derive({ courierId: c.courier, weaponId: c.weapon, bagId: c.bag, perm: c.perm, skills: this.skills, masteries: this.masteries, evos: this.evos });
    if (!full && this.st.maxHp > old) this.player.hp += this.st.maxHp - old; this.player.hp = Math.min(this.player.hp, this.st.maxHp);
  }
  rk(id) { return this.skills[id] || 0; }
  evo(id) { return this.evos.includes(id); }
  offerState() { return { skills: this.skills, weaponId: this.cfg.weapon, courierId: this.cfg.courier, contract: this.cfg.contract, fire: this.restaurant.fire, luck: val('X05', this.rk('X05')), evos: this.evos }; }
  // ---------- choices (simulation is hard-paused while this.choice is set) ----------
  openChoice() {
    if (this.choice || this.over) return;
    const evo = eligibleEvolutions(this.offerState()).filter(e => !this.deferred.has(e));
    if (evo.length) { this.choice = { type: 'evo', offers: evo.slice(0, 3) }; this.fx('choice'); return; }
    if (this.masterySwap) { this.choice = { type: 'mastery', offers: this.masterySwap }; this.fx('choice'); return; }
    if (this.pending > 0) { this.pending--; this.choice = { type: 'level', offers: makeOffers(this.offerState(), this.rng.skill) }; if (this.stats.firstSkillT === null) this.stats.firstSkillT = this.combatT; this.fx('choice'); }
  }
  reroll(extra) { if (!this.choice || this.choice.type !== 'level') return false; if (!extra) { if (this.rerolls <= 0) return false; this.rerolls--; } this.choice.offers = makeOffers(this.offerState(), this.rng.skill); return true; }
  pick(i) {
    const c = this.choice; if (!c) return false; const id = i < 0 ? null : c.offers[i]; if (i >= 0 && !id) return false; this.choice = null;
    if (c.type === 'evo') {
      if (!id) c.offers.forEach(o => this.deferred.add(o)); else { this.evos.push(id); this.log.evos.push({ id, wave: this.wave, t: this.combatT }); this.recalc(); this.fx('evolve', id); }
    } else if (c.type === 'mastery') { if (id && id !== 'keep') { const [out, inn] = id.split('>'); this.masteries = this.masteries.filter(m => m.id !== out); this.masteries.push({ id: inn, tier: 1 }); } this.masterySwap = null; this.updateMastery(); this.recalc(); }
    else {
      const p = this.player; if (id === 'heal') this.heal(this.st.maxHp * .15); else if (id === 'rally') { p.charge = 100; } else if (id === 'coins') this.tips += 15;
      else { this.skills[id] = (this.skills[id] || 0) + 1; this.log.picks.push(id); this.deferred.clear(); if (id === 'X06') this.heal(this.st.maxHp * val('X06', this.rk('X06')) / 100); this.updateMastery(); this.recalc(); if (id === 'D03') p.guard = 1; }
      this.fx('pick', id);
    }
    this.openChoice(); return true;
  }
  updateMastery() {
    const prog = masteryProgress(this.offerState(), this.waves <= 7);
    for (const m of prog) if (m.tier) {
      const cur = this.masteries.find(x => x.id === m.id);
      if (cur) { if (m.tier > cur.tier) { cur.tier = m.tier; this.fx('mastery', m.id, cur.tier); } }
      else if (this.masteries.length < 2) { this.masteries.push({ id: m.id, tier: m.tier }); this.masterySeen.push(m.id); this.fx('mastery', m.id, m.tier); }
      else if (!this.masterySeen.includes(m.id)) { this.masterySeen.push(m.id); this.masterySwap = ['keep', ...this.masteries.map(x => x.id + '>' + m.id)]; }
    }
  }
  masteryDef(id) { return MASTERIES.find(m => m.id === id); }
  // ---------- main step ----------
  step(input) {
    if (this.over || this.choice) return; if (this.pending > 0) { this.openChoice(); if (this.choice) return; }
    const dt = DT; this.t += dt; this.input = input || this.input || { mx: 0, my: 0 };
    if (this.phase === 'prep') { this.phaseT -= dt; if (this.phaseT <= 0) this.beginCombat(); }
    else if (this.phase === 'clear') { this.phaseT -= dt; if (this.phaseT <= 0) { if (this.wave >= this.waves) return this.finish(true); this.startWave(this.wave + 1); this.openChoice(); if (this.choice) return; } }
    else { this.combatT += dt; this.waveT += dt; if (this.timer) { this.timer -= dt; if (this.timer <= 0) return this.finish(true); } this.runSpawns(); }
    this.ffT -= dt; if (this.ffT <= 0) { this.ffT = .22; flowField(this.grid, this.player.x, this.player.y, this.ff); }
    this.buildHash(); this.updatePlayer(dt); updateHazards(this, dt); this.updateEnemies(dt); updateShots(this, dt); this.updateBullets(dt); updateZones(this, dt); this.updateOrbs(dt);
    if (this.player.hp <= 0 && !this.over) this.die();
    if (this.phase === 'combat' && !this.over && this.gi >= this.plan.groups.length && !this.queue.length && !this.enemies.length && !(this.plan.boss && !this.bossDone)) this.clearWave();
  }
  beginCombat() {
    this.phase = 'combat'; this.bossDone = false; const p = this.player; if (this.rk('M10')) this.cd.m10 = 3; this.fx('wave', this.wave);
    if (this.plan.boss) this.spawnBoss(this.plan.boss); p.hitlessT = 0;
  }
  runSpawns() {
    const g = this.plan.groups;
    // next group arrives on schedule, or early when the arena is empty
    while (this.gi < g.length && (this.waveT >= g[this.gi].t || (this.gi > 0 && !this.enemies.length && !this.queue.length && this.waveT > 1))) { this.queue.push(...g[this.gi].ids); this.gi++; }
    this.spawnT = (this.spawnT || 0) - DT; if (this.queue.length && this.spawnT <= 0 && this.enemies.length < 28) { this.spawnT = .18; this.spawn(this.queue.shift()); }
  }
  spawnPoint(minD = 112) {
    const p = this.player, s = this.arena.spawns.map(c => ({ x: (c.x + .5) * TILE, y: (c.y + .5) * TILE })), ok = s.filter(c => Math.hypot(c.x - p.x, c.y - p.y) >= minD);
    if (ok.length) { const c = this.rng.spawn.pick(ok); return { x: c.x + this.rng.spawn.range(-5, 5), y: c.y + this.rng.spawn.range(-5, 5) }; }
    return s.sort((a, b) => Math.hypot(b.x - p.x, b.y - p.y) - Math.hypot(a.x - p.x, a.y - p.y))[0];
  }
  spawn(id, at, o = {}) {
    if (this.enemies.length >= CAP.enemies) return null; const d = ENEMY[id], pt = at || this.spawnPoint(d.kind === 'elite' ? 130 : 112);
    const e = { uid: UID++, id, def: d, kind: d.kind, role: d.role, x: pt.x, y: pt.y, vx: 0, vy: 0, r: d.r, hp: d.hp * this.hpM, dmg: d.dmg * this.dmgMul, speed: d.speed * (this.cfg.speedMul || 1), xp: d.xp, state: 'spawn', st: 0, spawnT: d.kind === 'minion' ? .6 : .8, face: Math.PI / 2, cd: .6 + this.rng.fight.next(), age: 0, slow: 0, slowT: 0, burnT: 0, burn: 0, poisonT: 0, poison: 0, stunT: 0, flash: 0, stuckT: 0, lx: pt.x, ly: pt.y, seed: this.rng.fight.next() * 100, shield: 0, ...o };
    e.maxHp = e.hp; collide(this.grid, e, Math.min(e.r, 11)); initEnemy(this, e); this.enemies.push(e); this.log.seen.add(id); this.fx('spawn', e); return e;
  }
  spawnBoss(id) {
    const p = this.player; const e = this.spawn(id, { x: 7.5 * TILE, y: p.y < 9 * TILE ? 15 * TILE : 5.5 * TILE }, { spawnT: 1.1 });
    const mul = this.cfg.bossHpMul || 1; e.hp *= mul; e.maxHp = e.hp; initBoss(this, e); this.boss = e; this.fx('boss', e); return e;
  }
  buildHash() { const h = this.hash; h.clear(); for (const e of this.enemies) { const x0 = Math.floor((e.x - e.r) / 48), x1 = Math.floor((e.x + e.r) / 48), y0 = Math.floor((e.y - e.r) / 48), y1 = Math.floor((e.y + e.r) / 48); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = y * 16 + x; const a = h.get(k); if (a) a.push(e); else h.set(k, [e]); } } }
  near(x, y, rad, out = []) { out.length = 0; for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && Math.hypot(e.x - x, e.y - y) < rad + e.r) out.push(e); return out; }
  zone(o) {
    if (this.zones.length >= CAP.zones) { const i = this.zones.findIndex(z => z.cosmetic); if (i < 0) return { ...o, dead: true }; this.zones.splice(i, 1); }
    const z = { t: 0, delay: 0, dur: .15, dmg: 0, owner: 'e', ang: 0, ...o }; if (this.cfg.teleMul && z.owner === 'e' && !z.fixed) z.delay *= this.cfg.teleMul; this.zones.push(z); return z;
  }
  bullet(o) { if (this.bullets.length >= CAP.bullets) return null; const b = { life: 4, r: 5, t: 0, kind: 'orb', ...o }; this.bullets.push(b); return b; }
  // ---------- player ----------
  updatePlayer(dt) {
    const p = this.player, st = this.st, inp = this.input, cd = this.cd; let mx = inp.mx || 0, my = inp.my || 0; const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; }
    for (const k in cd) if (cd[k] > 0) cd[k] -= dt;
    const want = m > .05; if (want) { p.moveT = .12; } else p.moveT -= dt; const was = p.moving; p.moving = p.moveT > 0; // 120ms hysteresis prevents stutter-step abuse
    if (p.moving) { p.movingT += dt; if (was !== p.moving) p.movingT = 0; p.stillT = 0; } else { if (was) this.onStop(); p.stillT += dt; }
    terrain(this, p.x, p.y, this.terr); const T = this.terr;
    if (p.slowT > 0) { p.slowT -= dt; if (p.slowT <= 0) p.slow = 0; } if (p.stagger > 0) p.stagger -= dt; if (p.iframe > 0) p.iframe -= dt; if (p.atk > 0) p.atk -= dt; if (p.dodge > 0) p.dodge -= dt;
    p.hitlessT += dt; p.movingNoHit = p.moving ? (p.movingNoHit || 0) + dt : 0;
    if (p.burnT > 0) { p.burnT -= dt; p.burnAcc = (p.burnAcc || 0) + dt; if (p.burnAcc >= .5) { p.burnAcc -= .5; this.hurt(p.burn * .5, 'dot', { fire: 1 }); } }
    let sp = st.speedAdd; if (this.rk('M02') && p.movingNoHit > 3) sp += val('M02', this.rk('M02')) / 100; if (cd.m05 > 0) sp += val('M05', this.rk('M05')) / 100; if (cd.m10 > 0) sp += val('M10', this.rk('M10')) / 100; if (p.active > 0 && p.activeKind === 'express') sp += .20 * st.potency; if (p.active > 0 && p.activeKind === 'vanish') sp += .20 * st.potency;
    let v = st.baseSpeed * clamp(1 + sp, .5, 1 + CAPS.speed) * (1 + T.boost); const slow = Math.min(CAPS.slow, Math.max(p.slow, T.slow * (1 - st.slowRes))); v *= 1 - slow; if (p.stagger > 0) v *= .55; p.speedNow = v;
    if (p.dash > 0) { p.dash -= dt; p.vx = p.dashX; p.vy = p.dashY; }
    else { const k = Math.min(1, dt * 16 * st.turn * T.slip); p.vx += (mx * v - p.vx) * k; p.vy += (my * v - p.vy) * k; }
    p.x += (p.vx + T.bx) * dt; p.y += (p.vy + T.by) * dt; collide(this.grid, p, p.r);
    if (want) { p.face = Math.atan2(my, mx); }
    if (this.rk('M08') && p.movingNoHit > 4 && !(cd.m08 > 0)) { cd.m08 = 5; this.decoy(); }
    if (this.rk('D03')) { if (!p.guard && this.phase === 'combat') { p.guardT += dt; if (p.guardT >= val('D03', this.rk('D03')) * (this.evo('EV16') ? .75 : 1)) { p.guard = 1; p.guardT = 0; this.fx('guard'); } } }
    if (this.evo('EV04') && p.shield > 0 && !(p.active > 0 && p.activeKind === 'bulwark')) p.shield = Math.max(0, p.shield - st.maxHp * .01 * dt);
    updateActive(this, dt); if (this.phase !== 'combat') { this.target = null; return; }
    this.retarget(dt); updateCompanions(this, dt); this.fireStep(dt); this.nearMiss();
  }
  onStop() {
    const cd = this.cd; if (this.rk('A07') && !(cd.a07 > 0)) { cd.a07 = 2; this.brake = true; } if (this.evo('EV11') && !(cd.ev11c > 0)) { cd.ev11c = 2; cd.ev11 = 1.2; this.fx('empower'); }
  }
  apsNow() {
    const st = this.st, p = this.player; let a = st.apsAdd; if (this.rk('A10') && p.hitlessT > 3) a += val('A10', this.rk('A10')) / 100;
    if (p.active > 0) { if (p.activeKind === 'express') a += .25 * st.potency; if (p.activeKind === 'overdrive') a += .35 * st.potency; } if (this.cd.ev11 > 0) a += .40;
    return st.apsBase * clamp(1 + a, .4, CAPS.aps);
  }
  moveFactor() { return this.evo('EV03') ? 1 : this.rk('M03') ? val('M03', this.rk('M03')) / 100 : .40; }
  fireStep(dt) {
    const p = this.player, rate = this.apsNow() * (p.moving ? this.moveFactor() : 1); p.fireAcc += dt * rate;
    if (this.target) { p.aim = Math.atan2(this.target.y - p.y, this.target.x - p.x); }
    if (p.fireAcc >= 1) { if (this.target && !this.target.dead) { p.fireAcc -= 1; p.atk = .22; p.shot++; fireWeapon(this, this.target); } else p.fireAcc = 1; }
  }
  // additive "damage" bonuses that depend on the moment of the shot
  shotMul() {
    const st = this.st, p = this.player, R = this.rk.bind(this); let a = st.dmgAdd; if (!p.moving && R('A06')) a += val('A06', R('A06')) / 100; if (this.brake) { a += val('A07', R('A07')) / 100; this.brake = false; }
    if (R('A09') && p.shot % val('A09', R('A09')) === 0) a += .35; if (R('P01') && p.hp > st.maxHp * .5) a += val('P01', R('P01')) / 100; if (R('P07') && (p.shield > 0 || p.guard)) a += val('P07', R('P07')) / 100;
    if (R('X04') && p.hp < st.maxHp * .3) a += val('X04', R('X04')) / 100; if (this.cd.p09 > 0) a += val('P09', R('P09')) / 100; if (p.active > 0 && p.activeKind === 'overdrive') a += .15 * st.potency; if (this.cd.ev11 > 0) a += .25;
    return Math.max(.2, 1 + a);
  }
  baseDmg() { return this.st.base * Math.max(.2, 1 + this.st.dmgAdd); }
  retarget(dt) {
    const p = this.player; this.tgtT -= dt; this.lockT -= dt; if (this.target && (this.target.dead || this.target.hidden)) this.target = null; if (this.tgtT > 0 && this.target) return; this.tgtT = .15;
    const range = this.st.range; let best = null, bs = 1e9; const ghost = this.rk('B07') > 0 || !this.weapon.proj;
    for (const e of this.enemies) {
      if (e.state === 'spawn' || e.dead || e.hidden) continue; const d = Math.hypot(e.x - p.x, e.y - p.y) - e.r; if (d > range) continue; if (!ghost && !los(this.grid, p.x, p.y, e.x, e.y)) continue;
      let s = d; if (d < 60) s -= 80; if (e.state === 'tele') s -= 35; if (e.kind === 'minion') s += 15; if (e === this.target && this.lockT > 0) s -= 45; if (s < bs) { bs = s; best = e; }
    }
    if (best !== this.target) { this.target = best; this.lockT = .25; }
  }
  nearMiss() {
    if (!this.rk('M05') && !this.evo('EV14')) return; const p = this.player;
    for (const b of this.bullets) if (!b.nm) { const d = Math.hypot(b.x - p.x, b.y - p.y); if (d < p.r + b.r + 16) b.close = true; else if (b.close) { b.nm = true; if (this.rk('M05') && !(this.cd.m05c > 0)) { this.cd.m05 = 2; this.cd.m05c = 3; this.fx('nearmiss'); } if (this.evo('EV14') && !(this.cd.ev14 > 0)) { this.cd.ev14 = 4; p.iframe = Math.max(p.iframe, .6); p.dodge = .6; this.fx('dodge'); } } }
  }
  decoy() { const p = this.player, r = 52 * this.st.area; this.fx('decoy', { x: p.x, y: p.y, r }); this.burst(p.x, p.y, r, this.baseDmg() * val('M08', this.rk('M08')) / 100); }
  heal(v) {
    const p = this.player, st = this.st; if (!(v > 0) || p.hp <= 0) return; v *= st.heal; if (this.rk('D10') && p.hp < st.maxHp * .35) v *= 1 + val('D10', this.rk('D10')) / 100;
    const room = st.maxHp - p.hp, h = Math.min(room, v); p.hp += h; this.stats.healed += h; if (v > room && this.evo('EV04')) p.shield = Math.min(st.maxHp * .15 * st.shieldCap, p.shield + v - room); if (h >= 1) this.fx('heal', h);
  }
  slowPlayer(a, t) { const p = this.player; if (p.active > 0 && p.activeKind === 'vanish') return; a *= 1 - this.st.slowRes; if (a >= p.slow) { p.slow = Math.min(CAPS.slow, a); p.slowT = Math.max(p.slowT, t); } }
  shove(p, z, k) { const a = Math.atan2(p.y - (z.y + (z.shape === 'rect0' ? z.h / 2 : 0)), p.x - (z.x + (z.shape === 'rect0' ? z.w / 2 : 0))); p.vx += Math.cos(a) * k * 1.4; p.vy += Math.sin(a) * k * 1.4; p.stagger = .3 * this.st.stagger; }
  // returns true if real HP or shield damage was taken
  hurt(dmg, src, o = {}) {
    const p = this.player, st = this.st; if (this.over || p.hp <= 0 || !(dmg > 0) || this.phase !== 'combat') return false; if (src !== 'dot' && p.iframe > 0) return false;
    if (p.active > 0 && p.activeKind === 'vanish' && src !== 'hazard' && src !== 'dot') return false;
    if (src !== 'dot' && p.guard) { p.guard = 0; p.guardT = 0; p.iframe = st.iframe; this.shieldBreak(); this.fx('block'); return false; }
    let d = dmg * (1 - st.dr); if (src === 'hazard') d *= (1 - st.hazardDR) * this.dmgMulHaz(); if (o.fire) d *= 1 - st.fireDR; if (src !== 'dot') d = Math.max(1, d);
    if (p.shield > 0) { const s = Math.min(p.shield, d); p.shield -= s; d -= s; if (p.shield <= 0) this.shieldBreak(); }
    if (src !== 'dot') { p.iframe = st.iframe; }
    if (d <= 0) { this.fx('block'); return true; }
    if (p.hp - d <= 0 && this.rk('D06') && !this.usedLast) { this.usedLast = true; p.hp = st.maxHp * val('D06', this.rk('D06')) / 100; p.iframe = 1.2; this.fx('laststand'); return true; }
    p.hp -= d; this.stats.taken += d; this.fx('hurt', d, src, o);
    if (src !== 'dot') {
      this.stats.hits++; this.waveHits++; p.hitlessT = 0; p.movingNoHit = 0; const t = comboTier(this.combo); this.combo = t > 0 ? COMBO[t - 1][0] : 0; if (this.log.hits.length < 200) this.log.hits.push([this.wave, src, o.kind || o.id || '', Math.round(d)]);
      if (this.rk('D09') && !(this.cd.d09 > 0)) { this.cd.d09 = 4; const r = 60 * st.area; this.fx('nova', { x: p.x, y: p.y, r, kind: 'counter' }); this.burst(p.x, p.y, r, this.baseDmg() * val('D09', this.rk('D09')) / 100); }
      if (o.burn) { p.burn = o.burn; p.burnT = 2.5 * (1 - st.dotRes); }
    }
    return true;
  }
  dmgMulHaz() { return Math.min(2.2, this.dmgMul); }
  shieldBreak() {
    const p = this.player; if (this.rk('D08')) { const r = 58 * this.st.area; this.fx('nova', { x: p.x, y: p.y, r, kind: 'foam' }); this.burst(p.x, p.y, r, this.baseDmg() * val('D08', this.rk('D08')) / 100); }
    if (this.evo('EV16')) { const a = p.aim; this.fx('cone', { x: p.x, y: p.y, r: 95, a, arc: 1.4 }); for (const e of this.near(p.x, p.y, 95)) if (Math.abs(angDiff(Math.atan2(e.y - p.y, e.x - p.x), a)) < .8) this.hitEnemy(e, this.baseDmg() * 1.5, { proc: 1, kx: Math.cos(a), ky: Math.sin(a), knock: 60 }); }
  }
  gainCharge(v) { const p = this.player; if (p.active > 0 || p.charge >= 100) return; let m = this.st.charge; if (this.cd.ev15 > 0) m *= 1.5; p.charge = Math.min(100, p.charge + v * m); if (p.charge >= 100) this.fx('ready'); }
  useActive() { const p = this.player; if (this.phase !== 'combat' || this.choice || this.over || p.charge < 100 || p.active > 0) return false; p.charge = 0; startActive(this); return true; }
  // ---------- damage to enemies ----------
  burst(x, y, r, dmg, o = {}) { for (const e of this.near(x, y, r)) this.hitEnemy(e, dmg, { proc: 1, ...o }); }
  hitEnemy(e, dmg, o = {}) {
    if (e.dead || e.state === 'spawn' || e.invuln > 0 || !(dmg > 0)) return 0; const st = this.st, p = this.player; let crit = false;
    if (o.direct) {
      let a = 0; const boss = e.kind === 'mini' || e.kind === 'main'; if (this.rk('A08') && e.hp < e.maxHp * .2) a += val('A08', this.rk('A08')) / 100 * (boss ? .5 : 1); if (e.slowT > 0 && this.rk('E05')) a += val('E05', this.rk('E05')) / 100; if (e.markT > 0 && this.rk('H10')) a += val('H10', this.rk('H10')) / 100;
      dmg *= 1 + a; if (e.critMark) { dmg *= 1.6; e.critMark = 0; this.fx('markpop', e); }
      const cc = Math.min(CAPS.crit, st.crit + (this.rk('X08') && p.stillT > 1 ? val('X08', this.rk('X08')) / 100 : 0)); if (this.rng.fight.next() < cc) { crit = true; dmg *= st.critMult; if (this.evo('EV10')) e.critMark = 1; }
    }
    dmg = armorMod(this, e, dmg, o); if (dmg <= 0) return 0;
    if (e.shield > 0) { const s = Math.min(e.shield, dmg); e.shield -= s; dmg -= s; if (e.shield <= 0) this.fx('ebreak', e); if (dmg <= 0) { this.fx('dmg', e, 0, 's'); return 0; } }
    dmg = Math.min(dmg, e.hp); e.hp -= dmg; this.stats.dmg += dmg; if (!o.dot) e.flash = .1; e.lastHit = this.t; this.fx('dmg', e, dmg, crit ? 'c' : o.dot ? 'd' : o.comp ? 'h' : 'n');
    if (o.knock && e.kind !== 'mini' && e.kind !== 'main') { const k = o.knock * (1 + (this.rk('B10') ? val('B10', this.rk('B10')) / 100 : 0)) * (e.kind === 'elite' ? .4 : e.role === 'tank' ? .5 : 1); e.vx += o.kx * k; e.vy += o.ky * k; }
    if (o.direct && st.lifesteal > 0) this.heal(dmg * st.lifesteal);
    if (o.direct || o.active) this.gainCharge(o.active ? 0 : 2);
    if (e.boss) this.bossCheck(e);
    if (e.hp <= .01) { this.kill(e, o); return dmg; }
    if (o.direct && !o.noProc) this.procs(e, dmg, o); return dmg;
  }
  applyBurn(e, dps, t = 3) { if (e.kind === 'main' || e.kind === 'mini') t *= .8; e.burn = Math.min(Math.max(e.burn, dps), this.baseDmg() * .5); e.burnT = Math.max(e.burnT, t); }
  slowEnemy(e, a, t) { const b = e.kind === 'main' || e.kind === 'mini'; e.slow = Math.max(e.slow, Math.min(b ? .15 : CAPS.slow, a)); e.slowT = Math.max(e.slowT, t * this.st.slowDur); }
  stunEnemy(e, t) { if (e.kind === 'main' || e.kind === 'mini') return this.slowEnemy(e, .15, .4); if (e.stunCd > 0) return; e.stunT = Math.min(.8, t); e.stunCd = 2.5; if (e.state === 'tele' || e.state === 'act') { e.state = 'seek'; e.st = 0; e.cd = 1; this.cancelZones(e); } }
  cancelZones(e) { for (const z of this.zones) if (z.src === e && z.t < z.delay) z.dead = true; }
  healEnemy(e, v) { if (e.dead) return; e.hp = Math.min(e.maxHp, e.hp + v); this.fx('eheal', e); }
  // status and on-hit procs. Everything spawned here is flagged proc/dot so it can never re-enter procs().
  procs(e, dmg, o) {
    const f = this.rng.fight, R = id => this.rk(id), base = this.baseDmg(), st = this.st, ch = Math.min(.95, .55 + val('E10', R('E10')) / 100), sc = o.procScale || 1;
    if (this.cfg.weapon === 'hot_sauce') this.applyBurn(e, base * .12 * st.dot);
    if (R('E01') && f.next() < ch * sc) this.applyBurn(e, base * val('E01', R('E01')) / 100 * 1.6 * st.dot);
    if (R('E02') && f.next() < ch * sc) { const was = e.slowT > 0; this.slowEnemy(e, val('E02', R('E02')) / 100, 2); if (this.evo('EV07') && was && !(e.shatterCd > 0)) { e.shatterCd = 1.6; this.fx('nova', { x: e.x, y: e.y, r: 48, kind: 'ice' }); this.burst(e.x, e.y, 48 * st.area, base * .6 * st.elem); } }
    if (R('E04') && f.next() < ch * sc) { e.poison = Math.min(base * .4, base * val('E04', R('E04')) / 100 * 1.5 * st.dot); e.poisonT = 4; }
    if ((R('E09') || this.evo('EV08')) && e.poisonT > 0 && !(this.cd.e09 > 0)) { this.cd.e09 = 2.5; const big = this.evo('EV08'), mine = this.zones.filter(z => z.kind === 'acid'); if (mine.length >= 2) mine[0].dead = true; this.zone({ shape: 'circle', owner: 'p', x: e.x, y: e.y, r: (big ? 46 : 26) * st.area, delay: 0, dur: val('E09', Math.max(1, R('E09'))) + (big ? 2 : 0), dmg: base * (big ? .22 : .12) * st.dot, kind: 'acid', elem: 'poison' }); }
    if ((R('E07') || this.evo('EV09')) && e.burnT > 0 && e.slowT > 0 && !(e.thermCd > 0)) { const ev = this.evo('EV09'); e.thermCd = ev ? 1.5 : 2; this.fx('nova', { x: e.x, y: e.y, r: ev ? 60 : 36, kind: 'thermal' }); this.burst(e.x, e.y, (ev ? 60 : 36) * st.area, base * (ev ? .9 : val('E07', R('E07')) / 100) * st.elem); }
    if (o.chain !== false && (R('E03') || this.evo('EV02') || o.arc)) this.chain(e, dmg, o);
    if (R('B09') && !(this.cd.b09 > 0)) { this.cd.b09 = .12; const a0 = f.next() * TAU; for (let i = 0; i < 2; i++) this.shots.length < CAP.shots && this.shots.push({ x: e.x, y: e.y, px: e.x, py: e.y, vx: Math.cos(a0 + i * Math.PI) * 240, vy: Math.sin(a0 + i * Math.PI) * 240, r: 4, dmg: base * val('B09', R('B09')) / 100, life: .5, kind: 'shard', hit: [e.uid], pierce: 0, bounce: 0, proc: 1 }); }
    if (R('B10') && !(e.stagCd > 0)) { e.stagCd = 3 - R('B10') * .5; if (e.kind === 'normal' || e.kind === 'minion') this.stunEnemy(e, .12); }
    if (R('B05') && !this.weapon.aoe && o.main && this.weapon.id !== 'baguette') { const r = 22 * st.area; for (const t of this.near(e.x, e.y, r)) if (t !== e) this.hitEnemy(t, dmg * .25, { proc: 1 }); }
  }
  chain(e, dmg, o) {
    const ev = this.evo('EV02'), arc = o.arc ? 2 : 0, n = ev ? Math.max(4, arc + this.rk('E03')) : arc + val('E03', this.rk('E03')), dec = ev ? .8 : o.arc ? .65 : .55; let cur = e, d = dmg * (o.arc ? 1 : 1); const seen = new Set([e.uid]);
    for (let i = 0; i < Math.min(n, 6); i++) {
      let best = null, bd = 95; for (const t of this.enemies) if (!seen.has(t.uid) && !t.dead && t.state !== 'spawn') { const q = Math.hypot(t.x - cur.x, t.y - cur.y) - t.r; if (q < bd) { bd = q; best = t; } }
      if (!best) break; d *= dec; seen.add(best.uid); this.fx('arc', { x: cur.x, y: cur.y, x2: best.x, y2: best.y }); const nx = best; this.hitEnemy(best, d * this.st.chain, { proc: 1 }); cur = nx;
    }
    if (this.rk('E08')) { this.shockN = (this.shockN || 0) + 1; if (this.shockN >= val('E08', this.rk('E08'))) { this.shockN = 0; const r = 50 * this.st.area; this.fx('nova', { x: e.x, y: e.y, r, kind: 'shock' }); this.burst(e.x, e.y, r, this.baseDmg() * .35 * this.st.chain); } }
  }
  bossCheck(e) { // thresholds fire exactly once and in order, even if one hit crosses several
    while (e.phase < e.def.phases && e.hp <= e.maxHp * e.def.thresholds[e.phase - 1] && e.hp > .01) { e.phase++; e.transT = .9; e.invuln = .9; e.state = 'trans'; e.st = 0; this.cancelZones(e); this.log.phases.push({ id: e.id, phase: e.phase, t: this.combatT }); this.fx('phase', e, e.phase); }
  }
  kill(e, o = {}) {
    if (e.dead) return; e.dead = true; e.hp = 0; this.cancelZones(e); const d = e.def, i = this.enemies.indexOf(e); if (i >= 0) this.enemies.splice(i, 1); this.fx('kill', e, o.dot ? 1 : 0);
    if (d.kind !== 'minion') { this.stats.kills++; this.combo++; this.stats.bestCombo = Math.max(this.stats.bestCombo, this.combo); this.log.killed[e.id] = (this.log.killed[e.id] || 0) + 1; this.tips += d.tip * COMBO[comboTier(this.combo)][1]; if (this.rk('P10') && [4, 8, 16, 24, 32].includes(this.combo)) this.tips += this.combo * val('P10', this.rk('P10')) / 10; }
    if (!o.active) this.gainCharge(5); if (d.kind === 'elite') this.stats.elites++;
    this.dropXp(e); onEnemyDeath(this, e);
    const base = this.baseDmg(); if (e.burnT > 0 || (o.dot && !o.env)) { const ev = this.evo('EV01'); if (ev || this.rk('E06')) { const mine = this.zones.filter(z => z.kind === 'pfire'); if (mine.length < (ev ? 3 : 2)) this.zone({ shape: 'circle', owner: 'p', x: e.x, y: e.y, r: (ev ? 40 : 24) * this.st.area, delay: 0, dur: ev ? 3.5 : val('E06', this.rk('E06')), dmg: base * (ev ? .3 : .15) * this.st.dot, kind: 'pfire', elem: 'fire' }); } }
    if (e.boss) { this.stats.bosses++; this.stats.bossKills.push(e.id); this.log.bossTimes.push({ id: e.id, ttk: this.combatT - e.bornT }); this.bossDone = true; this.boss = null; this.bullets.length = 0; for (const z of this.zones) if (z.owner === 'e') z.dead = true; for (const m of [...this.enemies]) this.kill(m, { silent: 1 }); }
  }
  dropXp(e) { let v = e.xp; if (!v) return; if (this.orbs.length >= CAP.orbs) { this.addXp(v); return; } const n = v > 12 ? 5 : v > 5 ? 3 : 1; for (let i = 0; i < n; i++) { const a = this.rng.fight.next() * TAU; this.orbs.push({ x: e.x + Math.cos(a) * 6, y: e.y + Math.sin(a) * 6, vx: Math.cos(a) * 50, vy: Math.sin(a) * 50, v: v / n, t: 0 }); } }
  addXp(v) { this.xp += v * this.st.xp; let n = nextXp(this.level); while (this.xp >= n) { this.xp -= n; this.level++; this.pending++; this.fx('level', this.level); n = nextXp(this.level); } }
  updateOrbs(dt) {
    const p = this.player, R = this.st.pickup, all = this.phase === 'clear';
    for (let i = this.orbs.length - 1; i >= 0; i--) { const o = this.orbs[i]; o.t += dt; const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy); if (all || d < R || o.pull) { o.pull = 1; const s = 180 + o.t * 260; o.vx = dx / (d || 1) * s; o.vy = dy / (d || 1) * s; } else { o.vx *= .9; o.vy *= .9; } o.x += o.vx * dt; o.y += o.vy * dt; if (d < 12) { this.orbs.splice(i, 1); this.addXp(o.v); this.fx('xp'); } }
  }
  // ---------- enemies ----------
  updateEnemies(dt) {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i]; if (!e || e.dead) continue; e.age += dt; e.st += dt; if (e.flash > 0) e.flash -= dt; if (e.invuln > 0) e.invuln -= dt; for (const k of ['stunCd', 'shatterCd', 'thermCd', 'stagCd', 'markT', 'buffT', 'hasteT']) if (e[k] > 0) e[k] -= dt;
      if (e.state === 'spawn') { if (e.st >= e.spawnT) { e.state = 'seek'; e.st = 0; e.bornT = this.combatT; } continue; }
      if (e.slowT > 0) { e.slowT -= dt; if (e.slowT <= 0) e.slow = 0; }
      e.dotAcc = (e.dotAcc || 0) + dt; if (e.dotAcc >= .5) { e.dotAcc -= .5; if (e.burnT > 0) { this.hitEnemy(e, e.burn * .5 * 1, { dot: 1, elem: 'fire' }); } if (!e.dead && e.poisonT > 0) this.hitEnemy(e, e.poison * .5, { dot: 1, elem: 'poison' }); if (e.dead) continue; }
      if (e.burnT > 0) e.burnT -= dt; if (e.poisonT > 0) e.poisonT -= dt;
      if (e.stunT > 0) { e.stunT -= dt; e.vx *= .8; e.vy *= .8; this.moveEnemy(e, dt); continue; }
      if (e.boss) updateBoss(this, e, dt); else updateEnemy(this, e, dt); if (!e.dead) this.moveEnemy(e, dt);
    }
  }
  moveEnemy(e, dt) {
    const T = terrain(this, e.x, e.y, this.terrE); const k = (1 - Math.max(e.slow || 0, e.boss ? 0 : T.slow * .7)) * (1 + T.boost * .6);
    let sx = 0, sy = 0; if (!e.boss && !e.dashing) for (const o of this.enemies) if (o !== e && !o.boss && o.state !== 'spawn') { const dx = e.x - o.x, dy = e.y - o.y, m = e.r + o.r + 2; if (Math.abs(dx) < m && Math.abs(dy) < m) { const d = Math.hypot(dx, dy) || .01; if (d < m) { sx += dx / d * (m - d) * 6; sy += dy / d * (m - d) * 6; } } }
    e.x += (e.vx * k + sx + (e.boss ? 0 : T.bx)) * dt; e.y += (e.vy * k + sy + (e.boss ? 0 : T.by)) * dt; e.wall = collide(this.grid, e, e.boss ? 15 : Math.min(e.r, 11)); if (!Number.isFinite(e.x + e.y)) { e.x = W / 2; e.y = H / 2; e.vx = e.vy = 0; }
  }
  updateBullets(dt) {
    const p = this.player, B = this.bullets;
    for (let i = B.length - 1; i >= 0; i--) {
      const b = B[i], ox = b.x, oy = b.y; b.t += dt; if (b.om) { const c = Math.cos(b.om * dt), s = Math.sin(b.om * dt), vx = b.vx * c - b.vy * s; b.vy = b.vx * s + b.vy * c; b.vx = vx; } if (b.acc) { b.vx *= 1 + b.acc * dt; b.vy *= 1 + b.acc * dt; }
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; let dead = b.life <= 0;
      if (!dead && !b.ghost && solidAt(this.grid, b.x, b.y)) { if (b.bounce > 0) { b.bounce--; if (solidAt(this.grid, b.x, oy)) b.vx = -b.vx; if (solidAt(this.grid, ox, b.y)) b.vy = -b.vy; b.x = ox; b.y = oy; } else dead = true; }
      if (!dead && segDist(p.x, p.y, ox, oy, b.x, b.y) < p.r + b.r - 1) {
        if (this.satBlock(b)) dead = true; else if (p.iframe <= 0 || p.guard) { this.hurt(b.dmg, 'bullet', b); if (b.slow) this.slowPlayer(b.slow, 1.6); dead = true; }
      }
      if (dead) { if (b.puddle && !this.over) this.zone({ shape: 'circle', x: b.x, y: b.y, r: 18, delay: .1, dur: 2.5, slow: .35, kind: 'syrup', cosmetic: 1 }); this.fx('bdie', b); B[i] = B[B.length - 1]; B.pop(); }
    }
  }
  satBlock(b) {
    if (this.rk('H09') && this.comp.sat <= 0) { this.comp.sat = val('H09', this.rk('H09')); this.fx('satblock', b); return true; }
    if (this.evo('EV13')) for (let i = 0; i < 3; i++) if (this.comp.plates[i] <= 0) { this.comp.plates[i] = 4; this.fx('satblock', b); return true; } return false;
  }
  // ---------- run flow ----------
  clearWave() {
    const p = this.player, st = this.st, w = this.wave; this.phase = 'clear'; this.phaseT = 1.1; this.stats.wavesCleared++; this.log.waveTimes.push(this.waveT); for (const z of this.zones) if (z.owner !== 'p') z.dead = true; this.bullets.length = 0;
    const clean = this.waveHits === 0; if (clean) this.stats.noHitWaves++; this.tips += (12 + 2 * Math.min(w, 30)) * (clean && this.rk('X10') ? 1 + val('X10', this.rk('X10')) / 100 : 1);
    if (this.rk('D05')) this.heal(st.maxHp * val('D05', this.rk('D05')) / 100); if (this.rk('P08') && clean) p.shield = Math.min(st.maxHp * .3 * st.shieldCap, p.shield + st.maxHp * val('P08', this.rk('P08')) / 100 * st.shieldCap);
    if (this.cfg.waveHeal) this.heal(st.maxHp * this.cfg.waveHeal); this.deferred.clear(); this.fx('clear', w, clean);
  }
  die() { this.player.hp = 0; if (this.cfg.canRevive && !this.stats.revived) { this.over = 'down'; this.fx('down'); } else this.finish(false); }
  revive() { if (this.over !== 'down' || this.stats.revived) return false; this.stats.revived = true; this.over = null; const p = this.player; p.hp = this.st.maxHp * .5; p.iframe = 1.5; p.burnT = 0; this.bullets.length = 0; for (const z of this.zones) if (z.owner === 'e') z.dead = true; this.fx('revive'); return true; }
  giveUp() { if (this.over === 'down' || !this.over) this.finish(false); }
  finish(win) { this.over = win ? 'win' : 'lose'; this.choice = null; this.fx('over', win); }
  result() { const s = this.stats, p = this.player; return { win: this.over === 'win', wave: this.wave, waves: this.waves, time: this.combatT, hpPct: p.hp / this.st.maxHp, tips: this.tips, level: this.level, combo: s.bestCombo, contractOk: !!this.contract && this.over === 'win' && !(this.contract.maxHits && s.hits > this.contract.maxHits), ...s, skills: { ...this.skills }, evos: [...this.evos], masteries: this.masterySeen.slice(), seen: [...this.log.seen], killed: this.log.killed }; }
  // ---------- safe checkpoint at wave boundaries ----------
  snapshot() { const p = this.player; const cfg = { ...this.cfg }; delete cfg.waveInfo; return { v: 1, cfg, wave: this.wave, rng: { ...Object.fromEntries(Object.entries(this.rng).map(([k, r]) => [k, r.s])), spawn: this.spawnMark }, hp: p.hp, shield: p.shield, charge: p.charge, guard: p.guard, skills: { ...this.skills }, evos: [...this.evos], masteries: this.masteries.map(m => ({ ...m })), masterySeen: [...this.masterySeen], level: this.level, xp: this.xp, pending: this.pending, rerolls: this.rerolls, usedLast: !!this.usedLast, tips: this.tips, combo: this.combo, timer: this.timer, combatT: this.combatT, stats: JSON.parse(JSON.stringify(this.stats)), killed: { ...this.log.killed }, seen: [...this.log.seen] }; }
  static restore(s, waveInfo) {
    const sim = new Sim({ ...s.cfg, waveInfo }); for (const k of ['skills', 'evos', 'masteries', 'masterySeen', 'level', 'xp', 'pending', 'rerolls', 'usedLast', 'tips', 'combo', 'timer', 'combatT', 'stats']) sim[k] = s[k]; sim.log.killed = s.killed; sim.log.seen = new Set(s.seen);
    for (const k in s.rng) sim.rng[k].s = s.rng[k]; sim.recalc(true); sim.arenaKey = ''; sim.startWave(s.wave); Object.assign(sim.player, { hp: Math.min(s.hp, sim.st.maxHp), shield: s.shield, charge: s.charge, guard: s.guard }); return sim;
  }
}
