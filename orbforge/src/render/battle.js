// Battle view: reads the simulation, never writes to it.
import { CFG } from '../core/config.js';

import { drawStage, drawFront, drawCore, drawGate, PAL } from './scene.js';
import { unitRig, unitPose } from './units.js';
import { enemyRig, enemyPose } from './foes.js';
import { drawRig } from './rig.js';
import { Fx, Ambient, elC, spriteDot } from './fx.js';
import { flat, line, gem, glyph, poly, circ, rgba, lite, plate, TOK } from './gfx.js';
const LY = CFG.battle.laneY; const TAU = Math.PI * 2;
const ST_G = { burn: 'fire', chill: 'ice', shock: 'volt', poison: 'nature', fracture: 'earth', wet: 'water', curse: 'shadow', lightmark: 'light', steam: 'eye', decay: 'skull', eclipse: 'lens' };
const STAR_C = ['#B9C6D2', '#8FE0A8', '#7FC4FF', '#D9A8FF', '#FFD75A'];
const depth = y => 0.92 + (y - 236) / 1100;
export class BattleView {
  constructor(o) { this.fx = new Fx(o.quality || 'high'); this.biome = o.biome; this.t = 0; this.cam = 0; this.camT = 0; this.shake = 0; this.coreHurt = 0; this.label = o.label || (x => x); this.set = o.set || {}; this.amb = new Ambient(o.biome, o.reduced ? 0 : 34); this.reduced = !!o.reduced; this.sfx = o.sfx || (() => {}); this.banner = 0; this.lanes = []; this.B = null; this.kits = new Map(); this.scale = 1; }
  setBiome(b) { if (b !== this.biome) { this.biome = b; this.amb = new Ambient(b, this.reduced ? 0 : 34); } }
  setReduced(r) { this.reduced = r; this.amb = new Ambient(this.biome, r ? 0 : 34); }
  attach(B) { this.B = B; this.fx.clear(); this.lanes = []; this.coreHurt = 0; }
  events() {
    const B = this.B, f = this.fx, S = this.set, big = 1; if (!B) return; const L = B.ev; B.ev = [];
    for (const e of L) { const c = e.el ? elC(e.el) : '#FFFFFF'; switch (e.k) {
      case 'hit': { if (e.n > 0 && S.dmgNums !== false && !(e.dot && this.fx.txt.length > 24)) f.text(e.x, e.y - 14, e.n, e.crit ? '#FFE27A' : e.side === 'a' ? '#FF9C8C' : e.dot ? lite(c, 0.25) : '#FFFFFF', e.crit ? 21 : e.dot ? 12 : e.sk ? 17 : 14, { up: e.crit ? 44 : 30 }); if (!e.dot) { f.burst(e.x, e.y, c, e.crit ? 9 : e.sk ? 6 : 3, e.crit ? 150 : 100, 6); if (e.crit && this.kick()) this.shake = Math.max(this.shake, 2); this.sfx(e.crit ? 'crit' : 'hit', e.x); } break; }
      case 'heal': if (e.n > 0) { if (S.dmgNums !== false && e.n > 2) f.text(e.x, e.y - 8, '+' + e.n, '#8CF5A0', 14); f.add(e.x + f.r() * 20 - 10, e.y + 20, 0, -46, 0.7, 5, '#8CF5A0', 3); this.sfx('heal', e.x); } break;
      case 'miss': f.text(e.x, e.y, this.label('miss'), '#B9C6D2', 13); break; case 'block': f.text(e.x, e.y, this.label('block'), '#BFE4F5', 13); f.ring(e.x, e.y + 8, 26, '#BFE4F5', 0.25, 3, 1); this.sfx('block', e.x); break;
      case 'shield': f.ring(e.x, e.y - 34, 36, '#BFE9FF', 0.4, 3, 1.1); this.sfx('shield', e.x); break;
      case 'die': { const col = e.side === 'e' ? PAL[this.biome].gl : '#FFFFFF'; f.burst(e.x, e.y - 30, col, 11, 130, 8); f.burst(e.x, e.y - 24, '#2A3344', 5, 100, 6, 2, 420, 0.7); f.ring(e.x, e.y, 34, col, 0.35, 3); this.sfx(e.side === 'e' ? 'die' : 'fall', e.x); break; }
      case 'freeze': f.burst(e.x, e.y - 34, '#DDF6FF', 8, 90, 6, 2, 200); this.sfx('freeze', e.x); break;
      case 'react': f.text(e.x, e.y - 22, this.label('r.' + e.r), '#FFE9A6', 17, { life: 1.1, up: 26, keep: true, j: 0 }); f.ring(e.x, e.y + 26, 52, '#FFE9A6', 0.4, 5, 0.9); f.burst(e.x, e.y + 26, '#FFE9A6', 9, 160, 8); this.sfx('react', e.x); break;
      case 'arc': f.arc(e.x1, e.y1, e.x2, e.y2, c, 3, 0.2); this.sfx('zap', e.x1); break; case 'beam': f.arc(e.x1, e.y1, e.x2, e.y2, c, 3.4, 0.28, true); this.sfx('beam', e.x1); break;
      case 'boom': f.ring(e.x, e.y, e.r, c, e.big ? 0.6 : 0.42, e.soft ? 3 : 6, 0.5, true); if (!e.soft) f.burst(e.x, e.y - 14, c, e.big ? 26 : 12, e.big ? 260 : 150, e.big ? 11 : 9); if (e.big && this.kick()) this.shake = Math.max(this.shake, 6); this.sfx(e.soft ? 'pulse' : 'boom', e.x); break;
      case 'slash': { const q = e.big ? 1.4 : 1; this.slashes = this.slashes || []; if (this.slashes.length < 14) this.slashes.push({ x: e.x, y: e.y, c, t: 0, s: q }); this.sfx('slash', e.x); break; }
      case 'blink': f.arc(e.x, e.y - 30, e.x2, e.y2 - 30, c, 5, 0.25, true); f.burst(e.x, e.y - 30, c, 7, 80, 8, 1, 0); this.sfx('blink', e.x); break;
      case 'cleanse': f.burst(e.x, e.y, '#FFFFFF', 6, 70, 6, 3, -60); this.sfx('cleanse', e.x); break;
      case 'ult': f.ring(e.x, e.y, 130, c, 0.7, 7, 0.5, true); f.burst(e.x, e.y - 40, c, 24, 230, 11); f.burst(e.x, e.y - 60, '#FFE9A6', 8, 170, 7, 4, 60, 0.9); if (this.kick()) this.shake = Math.max(this.shake, 5); this.sfx('ult', e.x); break;
      case 'cast': { const q = B.ents.find(n => n.id === e.id); if (q) { f.ring(q.x, q.y, 30, c, 0.35, 3); f.burst(q.x + 14, q.y - 44, c, 5, 60, 6, 0, -40); } this.sfx('cast', q ? q.x : 300); break; }
      case 'skill': if (e.tier !== 'normal') this.sfx('warn', 600); break;
      case 'wave': this.waves = this.waves || []; if (this.waves.length < 6) this.waves.push({ x: e.x, y: e.y, w: e.w, c, t: 0 }); this.sfx('splash', e.x); break;
      case 'breath': for (let i = 0; i < 26; i++) { const a = Math.PI + (f.r() - 0.5) * 0.75, v = e.range * (1.2 + f.r()); f.add(e.x, e.y - 40, Math.cos(a) * v, Math.sin(a) * v * 0.6 + 26, 0.55 + f.r() * 0.3, 14, c, i % 2, 0, 0.6); } this.sfx('breath', e.x); break;
      case 'lanehit': for (const l of e.lanes) { for (let x = 120; x < 860; x += 46) f.burst(x + f.r() * 20, LY[l] - 6, c, 1, 110, 11, 0, -120, 0.6); this.lanes.push({ l, c, t: 0 }); } if (this.kick()) this.shake = Math.max(this.shake, 5); this.sfx('boom', 400); break;
      case 'shake': if (this.kick()) this.shake = Math.max(this.shake, e.v); break; case 'summon': f.ring(e.x, e.y, 34, c, 0.45, 4); f.burst(e.x, e.y - 20, c, 9, 90, 8, 1, -40); this.sfx('summon', e.x); break;
      case 'drop': f.burst(e.x, e.y - 60, '#C6D2DE', 12, 160, 8, 2, 420, 0.8); this.sfx('break', e.x); break;
      case 'core': this.coreHurt = 1; f.text(104, e.y - 60, '-' + e.n, '#FF6A5A', 24, { keep: true, life: 1.1 }); f.burst(84, e.y - 30, '#FF6A5A', 14, 170, 9); if (this.kick()) this.shake = Math.max(this.shake, 7); this.sfx('core', 60); break;
      case 'pulse': for (const a of B.ents) if (a.side === 'a' && !a.dead) f.ring(a.x, a.y, 24, '#8CF5C8', 0.4, 2.4); this.sfx('pulse', 250); break;
      case 'phaseout': f.burst(e.x, e.y - 30, '#C77BFF', 9, 90, 9, 1, 0); this.sfx('blink', e.x); break; case 'phasein': f.ring(e.x, e.y - 20, 40, '#C77BFF', 0.35, 4, 0.9); f.burst(e.x, e.y - 30, '#C77BFF', 7, 100, 8); break;
      case 'phase2': f.ring(e.x, e.y - 60, 220, '#FFB04A', 0.9, 9, 0.7, true); f.burst(e.x, e.y - 80, '#FFB04A', 34, 300, 12); this.banner = 1; if (this.kick()) this.shake = Math.max(this.shake, 9); this.sfx('phase', e.x); if (this.onPhase) this.onPhase(e); break;
      case 'arrive': if (this.onArrive) this.onArrive(e); this.sfx(e.tier === 'boss' ? 'boss' : 'elite', 800); break; case 'snare': { const q = B.ents.find(n => n.id === e.id); if (q) f.ring(q.x, q.y, 22, '#8FBF4A', 0.5, 4); break; }
    } } void big;
  }
  kick() { return this.set.shake !== false && !this.reduced; }
  update(dt) {
    this.t += dt; this.fx.update(dt); this.shake = Math.max(0, this.shake - dt * 16); this.coreHurt = Math.max(0, this.coreHurt - dt * 2.6); this.look(); this.cam += (this.camT - this.cam) * Math.min(1, dt * 1.6); if (this.slashes) { for (const s of this.slashes) s.t += dt; this.slashes = this.slashes.filter(s => s.t < 0.2); } if (this.waves) { for (const s of this.waves) s.t += dt; this.waves = this.waves.filter(s => s.t < 0.55); } for (const l of this.lanes) l.t += dt; this.lanes = this.lanes.filter(l => l.t < 0.4);
  }
  look() { // the camera leans towards the place where both lines meet
    let a = 0, e = 905; if (!this.reduced && this.B) for (const u of this.B.ents) if (!u.dead && !u.hidden) { if (u.side === 'a') a = Math.max(a, u.x); else e = Math.min(e, u.x); }
    this.camT = a ? Math.max(-1, Math.min(1, ((a + e) / 2 - 435) / 380)) : 0;
  }
  rigOf(e, sc) { return e.side === 'a' ? unitRig(e.key, e.star, sc) : enemyRig(e.eid, sc, e.tier === 'boss' ? e.phase : 1); }
  // alpha: interpolation between two fixed steps
  draw(g, scale, alpha, o = {}) {
    const B = this.B, t = this.t, p = PAL[this.biome]; g.save(); if (this.shake > 0.1) g.translate(Math.sin(t * 71) * this.shake * 0.7, Math.cos(t * 57) * this.shake * 0.5);
    drawStage(g, this.biome, scale, this.cam); drawGate(g, 870, t, p);
    if (B) this.ground(g); if (o.slots) o.slots(g); if (o.core !== null) drawCore(g, 66, 452, t, o.core === undefined ? 1 : o.core, scale, this.coreHurt, B ? B.core.shield : 0);
    if (B) {
      const L = B.ents.filter(e => e.x < 905).sort((a, b) => a.y - b.y || a.id - b.id), sc = Math.max(0.5, scale * 1.08); for (const e of L) this.ent(g, e, alpha, sc);
      this.shots(g, alpha); if (this.waves) for (const w of this.waves) { const k = w.t / 0.55; g.globalAlpha = 1 - k; for (const d of [0, 16]) line(g, `M${(w.x + 20 + w.w * k - d).toFixed(1)} ${w.y - 46}C${(w.x + 48 + w.w * k - d).toFixed(1)} ${w.y - 30} ${(w.x + 48 + w.w * k - d).toFixed(1)} ${w.y} ${(w.x + 14 + w.w * k - d).toFixed(1)} ${w.y + 14}`, w.c, 7 - d * 0.2); g.globalAlpha = 1; }
      if (this.slashes) for (const s of this.slashes) { const k = s.t / 0.2; g.save(); g.translate(s.x, s.y); g.scale(s.s, s.s); g.rotate(-0.5 + k * 0.9); g.globalAlpha = 1 - k; flat(g, 'M-20-24C10-26 28-4 18 24 16 2-2-16-20-24Z', lite(s.c, 0.5)); g.restore(); }
      this.fx.draw(g); for (const e of L) if (!e.dead && !e.hidden && !e.wall && e.tier !== 'boss') this.bar(g, e, alpha); this.marks(g);
    } else { if (o.idle) this.idle(g, o.idle, Math.max(0.5, scale * 1.08)); this.fx.draw(g); }
    if (!this.reduced) this.amb.draw(g, t); drawFront(g, this.biome, scale, this.cam); this.fx.drawText(g, o.textK || 1); g.restore();
  }
  // squad waiting on its anchors: list of { key, star, x, y, id, sel, ready }
  idle(g, list, sc) {
    for (const u of list.slice().sort((a, b) => a.y - b.y)) { const e = { id: u.id, side: 'a', key: u.key, role: u.key.split(':')[0], star: u.star, x: u.x, y: u.y, px: u.x, py: u.y, anim: u.anim || 'idle', act: null, walk: 0, face: u.face || 1, st: {}, hp: 1, maxHp: 1, flash: u.flash || 0 };
      if (u.ready) this.fx.r() < 0.2 && this.fx.add(u.x + (this.fx.r() - 0.5) * 40, u.y - 6, 0, -40, 0.8, 5, '#FFE27A'); this.ent(g, e, 1, sc); }
    for (const u of list) if (u.bar !== false) { const y = u.y - (u.star > 2 ? 108 : 96) * depth(u.y), n = u.star; for (let i = 0; i < n; i++) glyph(g, 'star', u.x - (n - 1) * 6.5 + i * 13, y, 14, STAR_C[n - 1], { ink: 2.4 }); }
  }
  ground(g) {
    const B = this.B; for (const l of this.lanes) { const a = 1 - l.t / 0.4; g.fillStyle = rgba(l.c, a * 0.4); g.fillRect(100, LY[l.l] - 36, 770, 62); }
    for (const z of B.zones) { const c = elC(z.el), a = Math.min(1, z.t) * 0.9; g.beginPath(); g.ellipse(z.x, z.y, z.r, z.r * 0.5, 0, 0, 7); g.fillStyle = rgba(c, 0.26 * a); g.fill(); g.lineWidth = 2.4; g.strokeStyle = rgba(c, 0.8 * a); g.setLineDash([7, 5]); g.stroke(); g.setLineDash([]); for (let i = 0; i < 5; i++) { const q = this.t * 0.7 + i * 1.3, r = z.r * (0.25 + (i % 3) * 0.27); glyph(g, z.el, z.x + Math.cos(q) * r, z.y + Math.sin(q) * r * 0.5 - 6 - (this.t * 20 + i * 7) % 12, 13, rgba(lite(c, 0.4), a * 0.8)); } }
    for (const q of B.teles) { const k = Math.min(1, q.t / q.dur), foe = q.side === 'e', c = foe ? '#FF5F4A' : elC(q.el), bl = 0.5 + 0.5 * Math.sin(this.t * 16); g.lineWidth = 3; g.strokeStyle = rgba(c, 0.75 + 0.25 * bl);
      if (q.shape === 'circle') { g.beginPath(); g.ellipse(q.x, q.y, q.r, q.r * 0.5, 0, 0, 7); g.fillStyle = rgba(c, 0.16); g.fill(); g.stroke(); g.beginPath(); g.ellipse(q.x, q.y, q.r * k, q.r * 0.5 * k, 0, 0, 7); g.fillStyle = rgba(c, 0.3); g.fill(); glyph(g, q.el, q.x, q.y, 22, rgba('#FFFFFF', 0.85), { ink: 2 }); }
      else if (q.shape === 'lane') for (const l of q.lanes) { const y = LY[l]; g.fillStyle = rgba(c, 0.15); g.fillRect(100, y - 36, 770, 62); g.fillStyle = rgba(c, 0.3); g.fillRect(870 - 770 * k, y - 36, 770 * k, 62); g.setLineDash([14, 8]); line(g, `M100 ${y - 36}H870M100 ${y + 26}H870`, rgba(c, 0.95), 2.4); g.setLineDash([]); for (let x = 180; x < 860; x += 150) glyph(g, q.el, x, y - 4, 22, rgba('#FFFFFF', 0.4 + 0.4 * bl), { ink: 2 }); }
      else if (q.shape === 'cone') { const R = q.range; g.beginPath(); g.moveTo(q.x, q.y - 8); g.lineTo(q.x - R, q.y - 74); g.lineTo(q.x - R - 14, q.y); g.lineTo(q.x - R, q.y + 74); g.closePath(); g.fillStyle = rgba(c, 0.14 + 0.24 * k); g.fill(); g.stroke(); glyph(g, q.el, q.x - R * 0.62, q.y - 2, 26, '#FFFFFF', { ink: 2 }); }
    }
  }
  marks(g) { for (const q of this.B.teles) if (q.shape === 'mark' && q.tgt && !q.tgt.dead) { const k = q.t / q.dur, r = 46 - 20 * k, x = q.tgt.x, y = q.tgt.y - 34; line(g, circ(x, y, r), '#FF4A5A', 3); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + this.t * 2; line(g, `M${x + Math.cos(a) * (r - 8)} ${y + Math.sin(a) * (r - 8)}L${x + Math.cos(a) * (r + 8)} ${y + Math.sin(a) * (r + 8)}`, '#FF4A5A', 3.5); } } }
  ent(g, e, alpha, sc) {
    const x = e.px + (e.x - e.px) * alpha, y = e.py + (e.y - e.py) * alpha, boss = e.tier === 'boss', d = boss ? 1 : depth(y); let A = 1;
    if (e.dead) A = Math.max(0, 1 - e.deadT / 0.55); if (e.hidden > 0) A *= 0.22; if (A <= 0.02) return;
    const R = boss ? 62 : (e.r || 16) * 1.5; g.fillStyle = `rgba(4,7,14,${0.42 * A})`; g.beginPath(); g.ellipse(x, y + 2, R * d, R * 0.27 * d, 0, 0, 7); g.fill();
    if (e.side === 'a') { g.lineWidth = 2; g.strokeStyle = rgba(STAR_C[(e.star || 1) - 1], 0.7 * A); g.beginPath(); g.ellipse(x, y + 2, R * d, R * 0.27 * d, 0, 0, 7); g.stroke(); }
    if (e.wall) { g.globalAlpha = A; for (const [q, h] of [[-13, 52], [0, 70], [12, 46]]) plate(g, poly(x + q - 10, y + 5, x + q - 8, y - h * 0.7, x + q, y - h, x + q + 9, y - h * 0.6, x + q + 11, y + 5), '#9BDCF5', [x + q - 8, y - h, x + q + 9, y], { l: 0.6 }); g.globalAlpha = 1; this.bar(g, e, alpha); return; }
    const act = e.act ? Math.min(1, e.act.t / e.act.dur) : -1; let pose, rig; const tt = this.t + e.id * 0.37;
    if (e.side === 'a') { rig = unitRig(e.key, e.star, sc); pose = unitPose(e.role, e.anim === 'skill' || e.anim === 'atk' || e.anim === 'walk' || e.anim === 'run' || e.anim === 'stun' ? e.anim : 'idle', tt, act, e.walk, e.star, e.face); }
    else { rig = enemyRig(e.eid, sc, boss ? e.phase : 1); pose = enemyPose(e.eid, e.anim, tt, act, e.walk, e.phase || 1); if (e.face > 0 && !boss) pose.sx = -Math.abs(pose.sx); }
    const K = boss ? 1.12 : 1.08 * d; g.save(); g.translate(x, y); g.scale(K, K); if (e.dead) { g.rotate((e.side === 'a' ? -1 : 1) * Math.min(1, e.deadT * 3.2) * (boss ? 0.2 : 1.1)); g.scale(1, 1 - e.deadT * 0.4); }
    drawRig(g, rig, pose, A, this.set.flash === false ? Math.min(0.25, e.flash || 0) : Math.min(0.85, e.flash || 0)); g.restore();
    if (e.dead) return; const h = boss ? 170 : 74 * d;
    if (e.frozen > 0) { g.globalAlpha = 0.55; plate(g, poly(x - R * 0.9, y + 4, x - R * 0.7, y - h * 0.8, x, y - h, x + R * 0.75, y - h * 0.75, x + R * 0.9, y + 4), '#BFEBFF', [x - R, y - h, x + R, y], { l: 0.7, d: 0.1 }); g.globalAlpha = 1; } else if (e.stun > 0) for (let i = 0; i < 3; i++) { const a = this.t * 5 + i * 2.09; glyph(g, 'star', x + Math.cos(a) * 17, y - h - 4 + Math.sin(a) * 5, 9, '#FFE27A', { ink: 1.4 }); }
    if (e.shield > 0 || e.barrier > 0) { g.globalAlpha = 0.34 + 0.12 * Math.sin(this.t * 4); g.lineWidth = 2.6; g.strokeStyle = e.barrier > 0 ? '#FFE9A6' : '#BFE9FF'; g.beginPath(); g.ellipse(x, y - h * 0.46, R * (boss ? 1.4 : 1.35), h * 0.62, 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
    if (e.dropT > 0) glyph(g, 'target', x, y - h * 0.55, 44, rgba('#FFE27A', 0.6 + 0.3 * Math.sin(this.t * 10)), { ink: 2 });
  }
  bar(g, e, alpha) {
    const d = depth(e.y), x = e.px + (e.x - e.px) * alpha, h = (e.wall ? 74 : e.tier === 'elite' ? 100 : e.side === 'e' ? (ENEMY_TALL[e.def && e.def.plan] ? 96 : 80) : e.star > 2 ? 108 : 98) * d, y = e.py + (e.y - e.py) * alpha - h, w = e.tier === 'elite' ? 50 : e.side === 'a' ? 38 : 30, k = Math.max(0, e.hp / e.maxHp);
    if (e.side === 'e' && k >= 1 && !e.shield && e.tier !== 'elite') { this.stat(g, e, x, y + 3); return; } g.fillStyle = 'rgba(6,10,18,.88)'; g.fillRect(x - w / 2 - 1.5, y - 1.5, w + 3, 7.5); g.fillStyle = e.side === 'a' ? (k > 0.35 ? '#5FE08A' : '#FFC24A') : e.tier === 'elite' ? '#FFA24A' : '#F0604F'; g.fillRect(x - w / 2, y, w * k, 4.500); if (e.shield > 0) { g.fillStyle = '#D8F2FF'; g.fillRect(x - w / 2, y, w * Math.min(1, e.shield / e.maxHp), 1.8); }
    if (e.side === 'a') for (let i = 0; i < e.star; i++) flat(g, poly(x - (e.star - 1) * 4 + i * 8 - 3, y - 5.500, x - (e.star - 1) * 4 + i * 8, y - 8.800, x - (e.star - 1) * 4 + i * 8 + 3, y - 5.500, x - (e.star - 1) * 4 + i * 8, y - 2.400), STAR_C[e.star - 1], 0.8); else if (e.tier === 'elite') glyph(g, 'crown', x, y - 8, 13, '#FFD27A', { ink: 1.6 }); this.stat(g, e, x, y);
  }
  stat(g, e, x, y) { let i = 0; for (const s in e.st) { if (!(e.st[s].t > 0) || !ST_G[s] || i > 3) continue; const q = x - 14 + i * 10; flat(g, circ(q, y - (e.side === 'a' ? 15 : e.tier === 'elite' ? 19 : 8), 5.200), 'rgba(6,10,18,.85)'); glyph(g, ST_G[s], q, y - (e.side === 'a' ? 15 : e.tier === 'elite' ? 19 : 8), 8.500, elC(ST_G[s]) === '#FFFFFF' ? '#D8E4EE' : elC(ST_G[s])); i++; } }
  shots(g, alpha) {
    for (const s of this.B.shots) { const x = s.px + (s.x - s.px) * alpha, y = s.py + (s.y - s.py) * alpha, c = elC(s.o.el), a = s.a || (s.side === 'e' ? Math.PI : 0), big = s.o.skill ? 1.5 : 1; g.save(); g.translate(x, y); g.rotate(a); g.globalCompositeOperation = 'lighter'; g.drawImage(spriteDot(c), -30 * big, -9 * big, 40 * big, 18 * big); g.globalCompositeOperation = 'source-over'; const role = s.src && s.src.role;
      if (role === 'archer' || (s.src && s.src.arch === 'ranged')) { line(g, 'M-14 0H7', '#0A0F18', 4); line(g, 'M-14 0H7', lite(c, 0.4), 2.2); flat(g, poly(5, -4, 14, 0, 5, 4), lite(c, 0.65), 0.8); } else { gem(g, 0, 0, 5.500 * big, c, 6); } g.restore(); if (!this.reduced && (this.t * 60 | 0) % 3 === 0) this.fx.add(x, y, 0, 0, 0.25, 4 * big, c); }
  }
}
const ENEMY_TALL = { robe: 1, totem: 1, tower: 1, brute: 1 };
export function drawSlotRing(g, x, y, c, on, t) { g.lineWidth = on ? 3.4 : 2; g.strokeStyle = c; g.setLineDash(on ? [] : [7, 6]); g.lineDashOffset = -t * 14; g.beginPath(); g.ellipse(x, y + 2, 30, 10, 0, 0, 7); g.stroke(); g.setLineDash([]); if (on) { g.fillStyle = rgba(TOK.aether, 0.18); g.fill(); } }
export const starColor = s => STAR_C[s - 1];
export const statusGlyph = ST_G;
