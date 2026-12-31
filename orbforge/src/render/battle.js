// Battle view: reads the simulation, never writes to it. Works on the small stage canvas (1 pixel = 2 stage units).
import { CFG } from '../core/config.js';
import { drawStage, drawFront, drawCore, drawGate, PAL } from './scene.js';
import { unitFrame, enemyFrame } from './sprites.js';
import { flashOf, litOf, dissolve } from './rig.js';
import { Fx, Ambient, elC } from './fx.js';
import { q, hex, inkHex, spr, put, icon, dith, hatch, disc, ring, pline, light, shadow } from './live.js';
import { plate, flat, poly, line, gem, lite, col as colOf } from './gfx.js';
import { tone } from './pal.js';
const LY = CFG.battle.laneY; const TAU = Math.PI * 2;
const ST_G = { burn: 'fire', chill: 'ice', shock: 'volt', poison: 'nature', fracture: 'earth', wet: 'water', curse: 'shadow', lightmark: 'light', steam: 'eye', decay: 'skull', eclipse: 'lens' };
const STAR_C = ['#B9C6D2', '#8FE0A8', '#7FC4FF', '#D9A8FF', '#FFD75A'];
export class BattleView {
  constructor(o) { this.fx = new Fx(o.quality || 'high'); this.biome = o.biome; this.t = 0; this.cam = 0; this.camT = 0; this.shake = 0; this.coreHurt = 0; this.label = o.label || (x => x); this.set = o.set || {}; this.amb = new Ambient(o.biome, o.reduced ? 0 : 34); this.reduced = !!o.reduced; this.sfx = o.sfx || (() => {}); this.banner = 0; this.lanes = []; this.B = null; }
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
  // g: small canvas whose origin is the stage origin. alpha: interpolation between two fixed steps
  draw(g, alpha, o = {}) {
    const B = this.B, t = this.t, b = this.biome; g.save(); if (this.shake > 0.1) g.translate(Math.round(Math.sin(t * 71) * this.shake * 0.4), Math.round(Math.cos(t * 57) * this.shake * 0.3));
    drawStage(g, b, this.cam); drawGate(g, 870, t, b); if (B) this.ground(g); if (o.slots) o.slots(g); if (o.core !== null) drawCore(g, 66, 452, t, o.core === undefined ? 1 : o.core, this.coreHurt, B ? B.core.shield : 0);
    if (B) {
      const L = B.ents.filter(e => e.x < 905).sort((a, c) => a.y - c.y || a.id - c.id); for (const e of L) this.ent(g, e, alpha); this.shots(g, alpha);
      if (this.waves) for (const w of this.waves) { const k = w.t / 0.55, x = w.x + 26 + w.w * k; for (const [d, c] of [[0, 1], [7, 0], [14, -2]]) { const X = q(x - d * 2), Y = q(w.y); g.fillStyle = hex(w.c, c); for (let i = -23; i < 8; i++) { const u = (i + 8) / 16; if (k < 0.6 || (i & 1)) g.fillRect(X + Math.round((1 - u * u) * 9), Y + i, d ? 2 : 3, 1); } } }
      if (this.slashes) for (const s of this.slashes) { const f = Math.min(3, Math.floor(s.t / 0.05)); put(g, slash(s.c, f, s.s > 1.2), q(s.x), q(s.y)); }
      this.fx.draw(g); for (const e of L) if (!e.dead && !e.hidden && !e.wall && e.tier !== 'boss') this.bar(g, e, alpha); this.marks(g);
    } else { if (o.idle) this.idle(g, o.idle); this.fx.draw(g); }
    if (!this.reduced) this.amb.draw(g, t); drawFront(g, b, this.cam); this.fx.drawText(g, o.textK || 1); g.restore();
  }
  // squad waiting on its anchors: list of { key, star, x, y, id, sel, ready }
  idle(g, list) {
    for (const u of list.slice().sort((a, b) => a.y - b.y)) { const e = { id: u.id, side: 'a', key: u.key, role: u.key.split(':')[0], star: u.star, x: u.x, y: u.y, px: u.x, py: u.y, anim: u.anim || 'idle', act: null, walk: 0, face: u.face || 1, st: {}, hp: 1, maxHp: 1, flash: u.flash || 0 };
      if (u.ready) this.fx.r() < 0.2 && this.fx.add(u.x + (this.fx.r() - 0.5) * 40, u.y - 6, 0, -40, 0.8, 5, '#FFE27A'); this.ent(g, e, 1); }
    for (const u of list) if (u.bar !== false) { const y = q(u.y) - 53, n = u.star; for (let i = 0; i < n; i++) icon(g, 'star', q(u.x) - (n - 1) * 4 + i * 8, y, STAR_C[n - 1], { small: 1, ink: 2, relief: 1 }); }
  }
  ground(g) {
    const B = this.B, X0 = 50, W = 385, tk = Math.floor(this.t * 12); for (const l of this.lanes) { g.fillStyle = dith(g, l.c, (1 - l.t / 0.4) * 0.75); if (g.fillStyle) g.fillRect(X0, q(LY[l.l]) - 18, W, 31); }
    for (const z of B.zones) { const c = elC(z.el), x = q(z.x), y = q(z.y), r = z.r / 2, end = z.t < 0.5 && tk & 1; if (end) continue; disc(g, x, y, r, r * 0.5, dith(g, c, 0.3)); ring(g, x, y, r, r * 0.5, 1, hex(c, tk % 6 < 3 ? 1 : 0)); for (let i = 0; i < 5; i++) { const p = this.t * 0.7 + i * 1.3, rr = z.r * (0.25 + (i % 3) * 0.27); icon(g, z.el, q(z.x + Math.cos(p) * rr), q(z.y + Math.sin(p) * rr * 0.5 - 6 - (this.t * 20 + i * 7) % 12), c, { small: 1, relief: 1 }); } }
    for (const p of B.teles) { // danger has a language of its own: stripes that move, a hard edge that fills up
      const k = Math.min(1, p.t / p.dur), foe = p.side === 'e', c = foe ? '#E2473C' : elC(p.el), bl = tk % 4 < 2, edge = bl ? hex(c, 2) : hex(c), x = q(p.x), y = q(p.y);
      if (p.shape === 'circle') { const r = p.r / 2; disc(g, x, y, r, r * 0.5, dith(g, c, 0.2)); disc(g, x, y, r * k, r * 0.5 * k, foe ? hatch(g, c, -tk) : dith(g, c, 0.45)); ring(g, x, y, r, r * 0.5, 2, inkHex); ring(g, x, y, r - 1, r * 0.5 - 1, 1, edge); icon(g, p.el, x, y, '#FFFFFF', { ink: 1 }); }
      else if (p.shape === 'lane') for (const l of p.lanes) { const Y = q(LY[l]) - 18, w = Math.round(W * k); g.fillStyle = dith(g, c, 0.2); g.fillRect(X0, Y, W, 31); g.fillStyle = foe ? hatch(g, c, tk) : dith(g, c, 0.45); g.fillRect(X0 + W - w, Y, w, 31); g.fillStyle = inkHex; g.fillRect(X0, Y - 1, W, 3); g.fillRect(X0, Y + 29, W, 3); g.fillStyle = edge; for (let a = X0 + (tk % 12); a < X0 + W - 8; a += 12) { g.fillRect(a, Y, 8, 1); g.fillRect(a, Y + 30, 8, 1); } for (let a = 90; a < 430; a += 75) if (bl) icon(g, p.el, a, Y + 15, '#FFFFFF', { ink: 1 }); }
      else if (p.shape === 'cone') { const R = q(p.range); for (let i = 0; i <= R; i++) { const u = i / R, h = Math.round(4 + u * 33); g.fillStyle = u <= k ? (foe ? hatch(g, c, tk) : dith(g, c, 0.45)) : dith(g, c, 0.2); g.fillRect(x - i, y - 2 - (h >> 1) - Math.round(u * 1), 1, h); } for (const s of [-1, 1]) { pline(g, x, y - 2 + s * 2, x - R, y - 2 + s * 19, inkHex, 3); pline(g, x, y - 2 + s * 2, x - R, y - 2 + s * 19, edge, 1); } pline(g, x - R, y - 21, x - R - 4, y - 2, edge, 1); pline(g, x - R - 4, y - 2, x - R, y + 17, edge, 1); icon(g, p.el, x - Math.round(R * 0.62), y - 2, '#FFFFFF', { ink: 1 }); }
    }
  }
  marks(g) { for (const p of this.B.teles) if (p.shape === 'mark' && p.tgt && !p.tgt.dead) { const k = p.t / p.dur, r = Math.round(23 - 9 * k), x = q(p.tgt.x), y = q(p.tgt.y) - 18, c = hex('#E2473C', (this.t * 10 | 0) & 1 ? 2 : 0), n = 5; for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const a = x + sx * r, b = y + sy * r; g.fillStyle = inkHex; g.fillRect(Math.min(a, a - sx * n) - 1, b - 1, n + 3, 4); g.fillRect(a - 1, Math.min(b, b - sy * n) - 1, 4, n + 3); g.fillStyle = c; g.fillRect(Math.min(a, a - sx * n), b, n + 1, 2); g.fillRect(a, Math.min(b, b - sy * n), 2, n + 1); } } }
  ent(g, e, alpha) {
    const wx = e.px + (e.x - e.px) * alpha, wy = e.py + (e.y - e.py) * alpha, x = q(wx), y = q(wy), boss = e.tier === 'boss', ally = e.side === 'a', gone = e.dead ? e.deadT / 0.55 : 0; if (gone >= 1) return;
    const R = Math.round((boss ? 62 : (e.r || 16) * 1.5) / 2); if (!gone) { shadow(g, x, y, R); if (ally) ring(g, x, y + 1, R, Math.max(3, Math.round(R * 0.3)), 1, hex(STAR_C[(e.star || 1) - 1], -1)); }
    if (e.wall) { put(g, iceWall(), x, y + 2); this.bar(g, e, alpha); return; }
    const act = e.act ? Math.min(1, e.act.t / e.act.dur) : -1, tt = this.t + e.id * 0.37, fall = e.dead ? Math.min(4, 1 + Math.floor(gone * 7)) : 0;
    const f = ally ? unitFrame(e.key, e.star, e.dead ? 'stun' : e.anim, tt, act, e.walk, e.face < 0 ? -1 : 1, fall) : enemyFrame(e.eid, boss ? e.phase : 1, e.dead ? 'stun' : e.anim, tt, act, e.walk, e.face > 0 ? 1 : -1, fall);
    const X = x - f.ox, Y = y - f.oy, hit = (e.flash || 0) > (this.set.flash === false ? 9 : 0.3); if (e.hidden > 0) { g.drawImage(dissolve(f, 3), X, Y); return; } if (e.dead) { const l = Math.min(4, Math.floor(gone * 6)); g.drawImage(l ? dissolve(f, l) : f.c, X, Y); return; } g.drawImage(hit ? (e.flash > 0.72 && !ally ? flashOf(f) : litOf(f)) : f.c, X, Y); if (this.set.flash === false && (e.flash || 0) > 0.3) { g.globalAlpha = 0.25; g.drawImage(flashOf(f), X, Y); g.globalAlpha = 1; }
    const h = boss ? 90 : 40; if (e.frozen > 0) put(g, iceBlock(R, h), x, y + 2); else if (e.stun > 0) for (let i = 0; i < 3; i++) { const a = this.t * 5 + i * 2.09; icon(g, 'star', x + Math.round(Math.cos(a) * 9), y - h - 6 + Math.round(Math.sin(a) * 3), '#FFE27A', { small: 1, ink: 1 }); }
    if (e.shield > 0 || e.barrier > 0) { const c = e.barrier > 0 ? '#EAC35E' : '#9DD4F2', rx = Math.round(R * 1.4), ry = Math.round(h * 0.58); disc(g, x, y - (h >> 1) + 2, rx, ry, dith(g, c, 0.1)); ring(g, x, y - (h >> 1) + 2, rx, ry, 1, hex(c, (this.t * 5 | 0) & 1 ? 1 : 0)); g.fillStyle = hex('#FFFFFF'); g.fillRect(x - Math.round(rx * 0.6), y - (h >> 1) + 2 - Math.round(ry * 0.72), 3, 1); g.fillRect(x - Math.round(rx * 0.74), y - (h >> 1) + 3 - Math.round(ry * 0.6), 1, 3); }
    if (e.dropT > 0 && (this.t * 8 | 0) & 1) icon(g, 'target', x, y - (h >> 1), '#FFE27A', { ink: 1 });
  }
  bar(g, e, alpha) {
    const x = q(e.px + (e.x - e.px) * alpha), el = e.tier === 'elite', y = q(e.py + (e.y - e.py) * alpha) - (e.wall ? 38 : el ? 56 : e.side === 'e' ? (ENEMY_TALL[e.def && e.def.plan] ? 50 : 42) : 53), w = el ? 26 : e.side === 'a' ? 20 : 16, k = Math.max(0, e.hp / e.maxHp), x0 = x - (w >> 1);
    if (e.side === 'e' && k >= 1 && !e.shield && !el) { this.stat(g, e, x, y + 2); return; } const c = e.side === 'a' ? (k > 0.35 ? '#6DBE45' : '#EAC35E') : el ? '#F0963A' : '#D8433A', n = Math.max(k > 0 ? 1 : 0, Math.round(w * k)); g.fillStyle = inkHex; g.fillRect(x0 - 1, y - 1, w + 2, 5); g.fillStyle = hex('#2A3548'); g.fillRect(x0, y, w, 3); g.fillStyle = hex(c); g.fillRect(x0, y, n, 3); g.fillStyle = hex(c, 2); g.fillRect(x0, y, n, 1); g.fillStyle = hex(c, -1); g.fillRect(x0, y + 2, n, 1); if (e.shield > 0) { g.fillStyle = hex('#D8F2FF'); g.fillRect(x0, y, Math.round(w * Math.min(1, e.shield / e.maxHp)), 1); }
    if (e.side === 'a') for (let i = 0; i < e.star; i++) put(g, pip(STAR_C[e.star - 1]), x - (e.star - 1) * 2 + i * 4, y - 3); else if (el) icon(g, 'crown', x, y - 6, '#EAC35E', { small: 1, ink: 1, relief: 1 }); this.stat(g, e, x, y);
  }
  stat(g, e, x, y) { let i = 0; const L = []; for (const s in e.st) if (e.st[s].t > 0 && ST_G[s] && L.length < 4) L.push(ST_G[s]); for (const s of L) { const c = elC(s) === '#FFFFFF' ? '#D8E4EE' : elC(s); icon(g, s, x - (L.length - 1) * 4 + i * 8, y - (e.side === 'a' ? 10 : e.tier === 'elite' ? 15 : 6), c, { small: 1, ink: 2, relief: 1 }); i++; } }
  shots(g, alpha) {
    for (const s of this.B.shots) { const wx = s.px + (s.x - s.px) * alpha, wy = s.py + (s.y - s.py) * alpha, x = q(wx), y = q(wy), c = elC(s.o.el), a = s.a || (s.side === 'e' ? Math.PI : 0), big = !!s.o.skill, role = s.src && s.src.role; light(g, c, x, y, big ? 11 : 7);
      if (role === 'archer' || (s.src && s.src.arch === 'ranged')) { const n = ((Math.round(a / (Math.PI / 8)) % 16) + 16) % 16; put(g, dart(c, n), x, y); } else put(g, orb(c, big ? 4 : 3, (this.t * 10 | 0) & 1), x, y); if (!this.reduced && (this.t * 60 | 0) % 3 === 0) this.fx.add(wx, wy, 0, 0, 0.25, big ? 6 : 4, c); }
  }
}
const ENEMY_TALL = { robe: 1, totem: 1, tower: 1, brute: 1 };
const iceWall = () => spr('iceWall', 34, 44, 17, 42, p => { p.scale(0.5).translate(34, 80); for (const [a, h] of [[-13, 52], [0, 70], [12, 46]]) { plate(p, poly(a - 11, 4, a - 9, -h * 0.7, a, -h, a + 10, -h * 0.6, a + 12, 4), '#7CC4EC', 0, { l: 0.6 }); line(p, `M${a - 4} ${-h * 0.66}V-10`, '#F5FBFA', 1.6); } p.outline(); });
const iceBlock = (R, h) => spr(`iceBlock${R}|${h}`, R * 2 + 6, h + 8, R + 3, h + 5, p => { const c = '#9DD4F2', w = R * 2 + 5; for (let y = 1; y < h + 6; y++) for (let x = 1; x < w; x++) { const e = x < 3 || y < 3 || x > w - 3 || y > h + 3, cut = Math.min(x, w - x) + Math.min(y, h + 6 - y) < 5; if (cut) continue; if (e) p.set(x, y, col(c, x < 3 || y < 3 ? 1 : -1)); else if (((x + y) % 11 < 2) || (x * 3 + y * 5) % 7 === 0) p.set(x, y, col(c, (x + y) % 11 < 2 ? 2 : 0)); } p.outline(); });
const col = (c, d) => tone(colOf(c)[0], d);
const pip = c => spr('pip' + c, 5, 5, 2, 2, p => { for (const [x, y, d] of [[2, 1, 1], [1, 2, 1], [2, 2, 0], [3, 2, 0], [2, 3, -1]]) p.set(x, y, col(c, d)); p.outline(); });
const orb = (c, r, f) => spr(`orb${c}${r}${f}`, r * 2 + 5, r * 2 + 5, r + 2, r + 2, p => { gem(p, r + 2.5, r + 2.5, r + 0.4, c, f ? 6 : 4); p.outline(); });
const dart = (c, n) => spr(`dart${c}${n}`, 23, 23, 11, 11, p => { p.translate(11.5, 11.5).rotate(n * Math.PI / 8); flat(p, poly(-7, -0.8, 3, -0.8, 3, 0.8, -7, 0.8), lite(c, 0.3)); flat(p, poly(2, -2.4, 8, 0, 2, 2.4), lite(c, 0.7)); flat(p, poly(-8, -2, -5, -0.6, -5, 0.6, -8, 2), c); p.outline(); });
const slash = (c, f, big) => spr(`slash${c}${f}${big ? 1 : 0}`, 44, 44, 22, 22, p => { const s = big ? 0.7 : 0.5; p.translate(22, 22).scale(s, s).rotate(-0.55 + f * 0.3); const d = ['M-14-24C6-26 24-8 20 14 12-4-2-14-14-24Z', 'M-20-24C10-26 28-4 18 24 16 2-2-16-20-24Z', 'M-8-24C14-20 26 0 14 26 16 6 6-12-8-24Z', 'M6-18C18-8 22 8 12 26 15 10 13-6 6-18Z'][f]; flat(p, d, f > 2 ? c : lite(c, 0.6)); line(p, d, f > 1 ? c : '#FFFFFF', 1.4); });
export function drawSlotRing(g, x, y, c, on, t) { // anchor of the formation
  x = q(x); y = q(y) + 1; const n = Math.floor(t * 6) & 7; if (on) disc(g, x, y, 15, 5, dith(g, '#3FD6C6', 0.35)); put(g, spr(`slot${c}${on ? 1 : 0}${on ? 0 : n}`, 37, 17, 18, 8, p => { for (let i = 0; i < 96; i++) { const a = i / 96 * TAU; if (!on && ((i + n) >> 2) % 2) continue; const X = 18 + Math.round(Math.cos(a) * 15.4), Y = 8 + Math.round(Math.sin(a) * 5.4); p.set(X, Y, col(c, Math.sin(a) < 0 ? 0 : 1)); if (on) p.set(X, Y + 1, col(c, -1)); } p.outline(); }), x, y); }
export const starColor = s => STAR_C[s - 1];
export const statusGlyph = ST_G;
