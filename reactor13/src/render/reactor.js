// Reactor stage: static layer (hall + housing) and animated layer (core, rings, FX). Reads snapshots, never writes game state.
import { GATES } from '../data/glyphs.js';
import { TAU, PAL, TIER_COLORS, makeCanvas, mix, rgba, sectorAngle, fxRandom } from './theme.js';
import { addGrain, bolt, cylinder, glow, pipe, plate } from './materials.js';
import { drawGlyph, glyphColor, RESONANCE_ART, strokeLines } from './sprites.js';
import { RINGS, ringMid, HOUSING, GATE_LETTERS, gateAngle, polar } from './ringGeometry.js';
import { paintHall } from './backdrops.js';
import { Particles } from './particles.js';

const ease = (k) => 1 - (1 - k) ** 3;
const inOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const FONT = '"Barlow Condensed", "Bahnschrift", "Arial Narrow", sans-serif';

/* ---------- prerendered parts, in reactor units ---------- */
export function paintRing(g, i) {
  const { r0, r1 } = RINGS[i];
  const metal = g.createConicGradient(0.6, 0, 0); for (let k = 0; k <= 12; k += 1) metal.addColorStop(k / 12, k % 2 ? '#3a484d' : '#5a6a6e');
  g.fillStyle = metal; g.beginPath(); g.arc(0, 0, r1, 0, TAU); g.arc(0, 0, r0, 0, TAU, true); g.fill();
  for (let r = r0 + 2; r < r1; r += 2.6) { g.strokeStyle = r % 5 < 2.6 ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.05)'; g.lineWidth = 0.7; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
  for (let s = 0; s < 8; s += 1) {
    const a = sectorAngle(s); const gapO = 4.6 / r1; const gapI = 4.6 / r0; const half = TAU / 16;
    const trace = (inset) => { g.beginPath(); g.arc(0, 0, r1 - 3.5 - inset, a - half + gapO, a + half - gapO); g.arc(0, 0, r0 + 3.5 + inset, a + half - gapI, a - half + gapI, true); g.closePath(); };
    g.fillStyle = 'rgba(0,0,0,.55)'; trace(-1.2); g.fill();
    const [mx, my] = polar((r0 + r1) / 2, a); const tone = mix(PAL.ceramic, '#8d8271', (s % 3) * 0.08 + i * 0.03);
    const c = g.createLinearGradient(...polar(r1, a), ...polar(r0, a)); c.addColorStop(0, mix(tone, '#ffffff', 0.18)); c.addColorStop(0.5, tone); c.addColorStop(1, mix(tone, '#3a3127', 0.38));
    g.fillStyle = c; trace(0); g.fill(); g.strokeStyle = 'rgba(255,250,236,.35)'; g.lineWidth = 0.8; trace(1); g.stroke(); g.strokeStyle = 'rgba(60,48,34,.35)'; g.lineWidth = 0.7; trace(3.4); g.stroke();
    // engraved tick marks beside the socket
    g.strokeStyle = 'rgba(58,46,32,.6)'; g.lineWidth = 1; for (const o of [-1, 1]) for (let t = 0; t < 3; t += 1) { const q = a + o * (half * (0.72 + t * 0.07)); g.beginPath(); g.moveTo(...polar(r1 - 9, q)); g.lineTo(...polar(r1 - 14, q)); g.stroke(); }
    g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.arc(mx, my, 20.5, 0, TAU); g.fill(); g.strokeStyle = PAL.brass; g.lineWidth = 1.4; g.beginPath(); g.arc(mx, my, 20, 0, TAU); g.stroke();
    bolt(g, ...polar(r1 - 2.6, a + half), 2.3, s); bolt(g, ...polar(r0 + 2.6, a + half), 1.9, s + 1);
  }
  g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineWidth = 2; for (const r of [r0, r1]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
}
export function paintMedallion(g, code, state) {
  const col = glyphColor(code); const lit = state === 'active'; const off = state === 'disabled';
  const b = g.createRadialGradient(-5, -7, 1, 0, 0, 18.5); b.addColorStop(0, lit ? mix(col, '#10181c', 0.62) : '#2b383d'); b.addColorStop(1, lit ? mix(col, '#0a1013', 0.86) : '#0d1417');
  g.fillStyle = b; g.beginPath(); g.arc(0, 0, 18.2, 0, TAU); g.fill();
  if (lit) { g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 17.4, 0, TAU); g.stroke(); g.shadowColor = col; g.shadowBlur = 12; }
  drawGlyph(g, code, 0, 0, 25, off ? '#59686c' : lit ? mix(col, '#ffffff', 0.4) : mix(col, '#0d1417', 0.12)); g.shadowBlur = 0;
  g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, 15.5, 3.6, 5.2); g.stroke();
}
const FREE = [45, 90, 180, 225, 315].map((d) => (d * Math.PI) / 180 - Math.PI / 2); // angles without a gate
/** Housing with every tier add-on up to `tier`. */
export function paintHousing(g, tier) {
  const col = TIER_COLORS[tier - 1];
  // cradle
  for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.fillStyle = '#131b1f'; g.beginPath(); g.moveTo(70, 232); g.lineTo(196, 170); g.lineTo(262, 296); g.lineTo(150, 296); g.closePath(); g.fill(); g.strokeStyle = '#33444a'; g.lineWidth = 3; g.stroke(); bolt(g, 184, 210, 6); bolt(g, 216, 270, 6); g.restore(); }
  plate(g, -290, 288, 580, 18, 3, '#2a3a40');
  if (tier >= 7) for (const s of [-1, 1]) { const x = s * 372; cylinder(g, x - 15, -120, 30, 410, '#3c4e55', 5, '#9fb3b8'); for (let k = 0; k < 6; k += 1) { g.fillStyle = k % 2 ? '#5a4a38' : PAL.ceramic; g.beginPath(); g.ellipse(x, -128 - k * 9, 22 - k * 1.6, 6, 0, 0, TAU); g.fill(); } const b = g.createRadialGradient(x - 7, -204, 2, x, -196, 22); b.addColorStop(0, '#fff'); b.addColorStop(0.3, '#b8c9cf'); b.addColorStop(1, '#39484e'); g.fillStyle = b; g.beginPath(); g.arc(x, -196, 21, 0, TAU); g.fill(); }
  if (tier >= 3) for (const s of [-1, 1]) { pipe(g, (p) => { p.moveTo(s * 172, -196); p.bezierCurveTo(s * 260, -262, s * 344, -190, s * 330, -60); p.lineTo(s * 330, 288); }, 17, '#5f8a7d', { flanges: [[s * 330, -40, 0], [s * 330, 120, 0], [s * 330, 250, 0]] }); }
  if (tier >= 2) for (const s of [-1, 1]) { plate(g, s > 0 ? 262 : -318, 96, 56, 14, 3, '#33454b'); plate(g, s > 0 ? 262 : -318, 262, 56, 14, 3, '#33454b'); for (const o of [270, 295]) { cylinder(g, s > 0 ? o - 6 : -o - 14, 110, 20, 154, '#7a6a48', 3, PAL.brass); } }
  if (tier >= 5) for (const a of [FREE[0], FREE[3], FREE[4]]) { g.save(); g.rotate(a); const h = g.createLinearGradient(0, -34, 0, 34); h.addColorStop(0, '#2a1f14'); h.addColorStop(0.35, '#d3a366'); h.addColorStop(1, '#3a2a18'); g.fillStyle = h; g.beginPath(); g.moveTo(258, -15); g.quadraticCurveTo(292, -14, 318, -34); g.lineTo(318, 34); g.quadraticCurveTo(292, 14, 258, 15); g.closePath(); g.fill(); g.strokeStyle = '#1a120a'; g.lineWidth = 2; g.stroke(); g.fillStyle = mix(col, '#0a1013', 0.5); g.beginPath(); g.ellipse(318, 0, 7, 33, 0, 0, TAU); g.fill(); g.strokeStyle = rgba(col, 0.9); g.lineWidth = 2; g.stroke(); g.restore(); }
  if (tier >= 4) for (let k = 0; k < 48; k += 1) { const a = (k / 48) * TAU; if (GATES.some((s) => Math.abs(Math.atan2(Math.sin(a - sectorAngle(s)), Math.cos(a - sectorAngle(s)))) < 0.2)) continue; g.save(); g.rotate(a); const f = g.createLinearGradient(0, -5, 0, 5); f.addColorStop(0, '#71858b'); f.addColorStop(1, '#253238'); g.fillStyle = f; g.beginPath(); g.roundRect(258, -4.5, 23, 9, 2); g.fill(); g.restore(); }
  // main bezel
  g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.arc(3, 7, HOUSING.r1 + 5, 0, TAU); g.fill();
  const m = g.createConicGradient(-0.9, 0, 0); [0.0, 0.12, 0.3, 0.46, 0.62, 0.8, 1].forEach((p, k) => m.addColorStop(p, k % 2 ? '#26343a' : tier >= 6 ? '#5d747c' : '#4a5a5f')); g.fillStyle = m; g.beginPath(); g.arc(0, 0, HOUSING.r1, 0, TAU); g.fill();
  addGrainDisc(g);
  for (let k = 0; k < 8; k += 1) { const a = sectorAngle(k + 0.5); g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(...polar(HOUSING.r0 + 11, a)); g.lineTo(...polar(HOUSING.r1, a)); g.stroke(); for (const o of [-0.24, -0.1, 0.1, 0.24]) bolt(g, ...polar(HOUSING.r1 - 8, a + o), 3.4, k + o * 9); }
  g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, HOUSING.r1 - 1.5, 3.4, 5.4); g.stroke();
  if (tier < 3) for (const [a, w] of [[0.5, 0.3], [2.75, 0.24]]) { g.strokeStyle = '#6a5138'; g.lineWidth = 13; g.beginPath(); g.arc(0, 0, HOUSING.r1 - 9, a, a + w); g.stroke(); bolt(g, ...polar(HOUSING.r1 - 9, a + 0.05), 3, 1); bolt(g, ...polar(HOUSING.r1 - 9, a + w - 0.05), 3, 2); } // patched plates
  if (tier >= 6) { for (const [w, al] of [[9, 0.25], [4, 0.9]]) { g.strokeStyle = rgba(col, al); g.lineWidth = w; g.beginPath(); g.arc(0, 0, HOUSING.r1 + 2, 0, TAU); g.stroke(); } }
  // bed under the rings
  const bed = g.createRadialGradient(0, 0, 60, 0, 0, 236); bed.addColorStop(0, '#05080a'); bed.addColorStop(1, '#0d1519'); g.fillStyle = bed; g.beginPath(); g.arc(0, 0, HOUSING.r0, 0, TAU); g.fill();
}
function addGrainDisc(g) { g.save(); g.beginPath(); g.arc(0, 0, HOUSING.r1, 0, TAU); g.clip(); addGrain(g, -270, -270, 540, 540, 0.9); g.restore(); }
/** Fixed reader arms and gate heads, above the rings. */
function paintArms(g) {
  GATES.forEach((_, i) => {
    const a = gateAngle(i); g.save(); g.rotate(a);
    for (const y of [-26.5, 26.5]) { const b = g.createLinearGradient(0, y - 3, 0, y + 3); b.addColorStop(0, '#d9b57c'); b.addColorStop(0.5, PAL.brass); b.addColorStop(1, '#4c3418'); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(70, y - 1.6, 166, 6); g.fillStyle = b; g.beginPath(); g.roundRect(68, y - 2.6, 168, 5.2, 2); g.fill(); }
    for (let r = 0; r < 3; r += 1) for (const y of [-26.5, 26.5]) bolt(g, ringMid(r), y, 3, r + y, '#c39a5e');
    const h = g.createLinearGradient(0, -36, 0, 36); h.addColorStop(0, '#e6dac5'); h.addColorStop(0.5, PAL.ceramic); h.addColorStop(1, '#8c7f6b'); g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.roundRect(231, -33, 56, 72, 7); g.fill(); g.fillStyle = h; g.beginPath(); g.moveTo(230, -36); g.lineTo(272, -36); g.lineTo(286, -22); g.lineTo(286, 22); g.lineTo(272, 36); g.lineTo(230, 36); g.closePath(); g.fill(); g.strokeStyle = '#241c12'; g.lineWidth = 1.6; g.stroke();
    for (const [x, y] of [[237, -29], [237, 29], [269, -29], [269, 29]]) bolt(g, x, y, 2.8, x + y, '#8c7a5c'); g.restore();
    const [lx, ly] = polar(254, a); g.fillStyle = '#10171a'; g.beginPath(); g.arc(lx, ly, 17, 0, TAU); g.fill(); g.strokeStyle = PAL.brass; g.lineWidth = 1.8; g.stroke();
    g.fillStyle = PAL.text; g.font = `700 25px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(GATE_LETTERS[i], lx, ly + 1.5);
  });
}

export class ReactorStage {
  constructor(bg, fx) {
    this.bgc = bg; this.fxc = fx; this.g = fx.getContext('2d'); this.parts = new Particles(); this.rand = fxRandom(3);
    this.pos = [0, 0, 0]; this.tiles = null; this.tier = 1; this.chapter = 1; this.heat = 12; this.shownHeat = 12; this.phase = 'PREP'; this.shield = 0; this.held = -1; this.hover = -1; this.lit = 0; this.opts = { reduced: false, low: false };
    this.anims = []; this.time = 0; this.last = 0; this.sprites = {}; this.anchors = { cards: [], meter: null }; this.frames = []; this.visible = true; this.flash = null; this.surge = 0; this.dim = 0;
    this.loop = this.loop.bind(this);
  }
  /** geometry: {w,h,cx,cy,scale} in CSS px */
  resize(geo) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const same = this.geo && this.dpr === dpr && Object.keys(geo).every((k) => Math.abs(this.geo[k] - geo[k]) < 0.5);
    if (same) return;
    const rescale = !this.geo || this.geo.scale !== geo.scale || this.dpr !== dpr;
    this.geo = geo; this.dpr = dpr;
    for (const c of [this.bgc, this.fxc]) { c.width = Math.round(geo.w * dpr); c.height = Math.round(geo.h * dpr); }
    if (rescale) this.buildSprites();
    this.paintBackground();
  }
  buildSprites() {
    const q = this.geo.scale * this.dpr; const S = this.sprites;
    const make = (r, paint) => { const c = makeCanvas(r * 2 * q, r * 2 * q); const g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2); g.scale(q, q); paint(g); return c; };
    S.rings = RINGS.map((r, i) => make(r.r1 + 3, (g) => paintRing(g, i))); S.arms = make(296, paintArms); S.med = {};
    for (const code of 'PACBTSX') for (const st of ['normal', 'active', 'disabled']) S.med[code + st] = make(24, (g) => paintMedallion(g, code, st));
    S.sheen = make(228, (g) => { const c = g.createConicGradient(-2.2, 0, 0); [[0, 0.16], [0.13, 0], [0.3, 0.05], [0.5, 0], [0.62, 0.1], [0.75, 0], [1, 0.16]].forEach(([p, a]) => c.addColorStop(p, `rgba(255,255,255,${a})`)); g.fillStyle = c; g.beginPath(); g.arc(0, 0, 225, 0, TAU); g.arc(0, 0, 74, 0, TAU, true); g.fill(); });
  }
  paintBackground() {
    if (!this.geo) return;
    const { w, h, cx, cy, scale } = this.geo; const g = this.bgc.getContext('2d'); g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const key = `${this.chapter}|${w}|${h}|${this.dpr}`;
    if (this.hallKey !== key) { this.hall = makeCanvas(w * this.dpr, h * this.dpr); const hg = this.hall.getContext('2d'); hg.scale(this.dpr, this.dpr); paintHall(hg, this.chapter, w, h); this.hallKey = key; }
    g.drawImage(this.hall, 0, 0, w, h);
    if (this.dim) { g.fillStyle = `rgba(6,11,15,${this.dim})`; g.fillRect(0, 0, w, h); }
    this.conduits = this.anchors.cards.length ? GATES.map((_, i) => this.conduitPath(i)) : [];
    for (const pts of this.conduits) pipe(g, (p) => pts.forEach(([x, y], k) => p[k ? 'lineTo' : 'moveTo'](x, y)), 13 * scale, '#55686e');
    g.save(); g.translate(cx, cy); g.scale(scale, scale); paintHousing(g, this.tier); g.restore();
    this.dirty = true;
  }
  /** Conduit from a gate head to its card, in CSS px. */
  conduitPath(i) {
    const { cx, cy, scale: s } = this.geo; const card = this.anchors.cards[i]; if (!card) return [];
    const [hx, hy] = polar(272 * s, gateAngle(i)); const end = [card.x, card.y];
    if (GATE_LETTERS[i] === 'A') return [[cx + hx, cy + hy], [Math.min(cx + hx - 24 * s, card.x), cy + hy], [Math.min(cx + hx - 24 * s, card.x), card.y - 14 * s], [card.x, card.y - 14 * s], end];
    if (GATE_LETTERS[i] === 'B') return [[cx, cy - 250 * s], [cx, cy], end];
    return [[cx + hx, cy + hy], [Math.max(card.x, cx + hx), cy + hy + Math.max(0, card.x - cx - hx)], end];
  }
  setAnchors(cards, meter) { this.anchors = { cards, meter }; this.paintBackground(); }
  sync(run, { chapter } = {}) {
    const first = !this.tiles; const tilesKey = run.rings.map((r) => r.tiles.join('')).join('|');
    if (first || tilesKey !== this.tilesKey) { this.tiles = run.rings.map((r) => [...r.tiles]); this.tilesKey = tilesKey; }
    const bg = this.tier !== run.tier || (chapter && this.chapter !== chapter);
    this.tier = run.tier; if (chapter) this.chapter = chapter;
    this.heat = run.heat; this.phase = run.phase; this.shield = run.shield; this.held = run.held?.ring ?? -1; this.weak = run.integrity < 35; this.boost = run.boost;
    if (first) this.shownHeat = run.heat;
    if (!this.anims.some((a) => a.kind === 'scan' || a.kind === 'trim')) this.pos = run.rings.map((r) => r.offset);
    if (run.phase === 'SELECT' && !this.busy('scan') && !this.busy('lit')) this.lit = 1; // reloaded inside a selection
    if (bg) this.paintBackground();
    this.dirty = true;
  }
  /* ---------- animations ---------- */
  busy(kind) { return this.anims.some((a) => !kind || a.kind === kind); }
  add(kind, dur, tick, end) { return new Promise((resolve) => { if (dur <= 0) { tick?.(1); end?.(); resolve(); this.dirty = true; return; } this.anims.push({ kind, t: 0, dur, tick, end: () => { end?.(); resolve(); } }); }); }
  skip() { const list = this.anims; this.anims = []; for (const a of list) { a.tick?.(1); a.end(); } this.parts.clear(); this.surge = 0; this.dirty = true; }
  playScan(from, steps, dur, onStep) {
    const spin = this.opts.reduced ? 0 : 8; const target = from.map((o, i) => o + steps[i] + (steps[i] ? Math.sign(steps[i]) * spin : 0)); const clicked = [0, 0, 0];
    this.lit = 0;
    return this.add('scan', dur, (k) => {
      this.pos = from.map((o, i) => { if (!steps[i]) return o; const q = Math.min(1, k / (0.66 + i * 0.17)); const p = o + (target[i] - o) * inOut(q); const n = Math.floor(Math.abs(p - o)); if (n > clicked[i]) { clicked[i] = n; onStep?.(i, k); } return p; });
    }, () => { this.pos = from.map((o, i) => (((o + steps[i]) % 8) + 8) % 8); this.add('lit', this.opts.reduced ? 0 : 200, (k) => { this.lit = k; }); });
  }
  playTrim(ring, from, dir, dur) { return this.add('trim', dur, (k) => { this.pos[ring] = from + dir * inOut(k); }, () => { this.pos[ring] = (from + dir + 8) % 8; }); }
  gatePoints(i) { const { cx, cy, scale: s } = this.geo; const a = gateAngle(i); return [0, 1, 2].map((r) => { const [x, y] = polar(ringMid(r) * s, a); return [cx + x, cy + y]; }); }
  playDispatch(gate, out, dur) {
    const { cx, cy, scale: s } = this.geo; const col = out.resonance ? RESONANCE_ART[out.resonance].color : TIER_COLORS[this.tier - 1]; const pts = this.gatePoints(gate); const low = this.opts.low || this.opts.reduced;
    if (dur > 0 && !this.opts.reduced) {
      const n = low ? 14 : 34; const conduit = this.conduits[gate] ?? [];
      pts.forEach((p, r) => this.parts.path([p, [cx, cy]], glyphColor(out.triple[r]), Math.round(n / 3), { size: 3 * s, dur: dur * 0.5 }));
      if (conduit.length > 1) this.parts.path([[cx, cy], ...conduit], col, n, { size: 3.2 * s, delay: dur * 0.32, dur: dur * 0.75 });
      if (this.anchors.meter && conduit.length) this.parts.path([conduit.at(-1), [this.anchors.meter.x, conduit.at(-1)[1]], [this.anchors.meter.x, this.anchors.meter.y]], PAL.power, Math.round(n / 2), { size: 2.6 * s, delay: dur * 0.75, dur: dur * 0.7 });
      if (out.triple.includes('C')) this.parts.steam(cx - 150 * s, cy - 190 * s, low ? 4 : 9, s);
    }
    this.surge = 1; this.add('surge', dur * 1.2, (k) => { this.surge = 1 - ease(k); });
    if (out.resonance) this.add('res', dur * 1.7, (k) => { this.res = { id: out.resonance, k }; }, () => { this.res = null; });
    if (out.shock) this.add('shock', dur * 1.2, (k) => { this.shock = { k, absorbed: out.absorbed, through: out.shockDamage }; }, () => { this.shock = null; });
    if (out.thermalDamage) this.add('thermal', dur * 1.5, (k) => { this.thermal = k; }, () => { this.thermal = null; });
    return this.add('dispatch', dur, () => {});
  }
  playTier(dur) { const { cx, cy, scale: s } = this.geo; if (!this.opts.reduced && dur) this.parts.burst(cx, cy, TIER_COLORS[this.tier - 1], this.opts.low ? 30 : 110, { speed: 0.42 * s, dur: 900, size: 3 * s }); return this.add('tier', dur * 1.6, (k) => { this.expand = k; }, () => { this.expand = null; }); }
  playVent(dur) { const { cx, cy, scale: s } = this.geo; if (!this.opts.reduced && dur) for (const x of [-170, 170, 0]) this.parts.steam(cx + x * s, cy - (x ? 190 : 250) * s, this.opts.low ? 5 : 16, s * 1.3); return this.add('vent', dur, () => {}); }
  playPatch(dur) { return this.add('patch', dur * 1.3, (k) => { this.patch = k; }, () => { this.patch = null; }); }

  start() { if (!this.running) { this.running = true; this.last = 0; this.raf = requestAnimationFrame(this.loop); } }
  stop() { this.running = false; cancelAnimationFrame(this.raf); }
  loop(now) {
    if (!this.running) return;
    const dt = this.last ? Math.min(250, now - this.last) : 16; this.last = now;
    if (!document.hidden && this.geo && this.tiles) this.frame(dt);
    this.raf = requestAnimationFrame(this.loop);
  }
  frame(dt) {
    this.time += dt; const list = this.anims; this.anims = [];
    for (const a of list) { a.t += dt; const k = Math.min(1, a.t / a.dur); a.tick?.(k); if (k < 1) this.anims.push(a); else a.end(); }
    this.parts.step(dt);
    const dh = this.heat - this.shownHeat; if (Math.abs(dh) > 0.05) { this.shownHeat += this.opts.reduced ? dh : dh * Math.min(1, dt / 160); this.dirty = true; this.onHeat?.(this.shownHeat); }
    // Reduced motion: repaint only on change. Otherwise the core breathes continuously.
    if (this.opts.reduced && !this.anims.length && !this.dirty) return;
    this.dirty = false; const t0 = performance.now(); this.draw(); this.frames.push(performance.now() - t0); if (this.frames.length > 600) this.frames.shift();
  }
  draw() {
    const g = this.g; const { w, h, cx, cy, scale: s } = this.geo; const S = this.sprites; const T = this.opts.reduced ? 0 : this.time; const col = TIER_COLORS[this.tier - 1]; const select = this.phase === 'SELECT';
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.clearRect(0, 0, w, h);
    const put = (img, x = 0, y = 0, rot = 0) => { g.save(); g.translate(x, y); if (rot) g.rotate(rot); const k = 1 / (s * this.dpr); g.drawImage(img, (-img.width / 2) * k, (-img.height / 2) * k, img.width * k, img.height * k); g.restore(); };
    g.save(); g.translate(cx, cy); g.scale(s, s);
    this.drawCore(g, T, col);
    for (let i = 0; i < 3; i += 1) put(S.rings[i], 0, 0, (this.pos[i] / 8) * TAU);
    put(S.sheen);
    // glyph medallions stay upright (gimballed) so they read at every sector
    for (let i = 0; i < 3; i += 1) for (let k = 0; k < 8; k += 1) {
      const p = k + this.pos[i]; const [x, y] = polar(ringMid(i), sectorAngle(p)); const at = ((Math.round(p) % 8) + 8) % 8; const gi = GATES.indexOf(at); const on = select && gi >= 0 && this.lit > 0.5 && !this.busy('scan');
      put(S.med[this.tiles[i][k] + (on ? 'active' : 'normal')], x, y);
    }
    if (this.held >= 0) { const r = RINGS[this.held]; g.strokeStyle = PAL.brass; g.lineWidth = 4; for (const q of [r.r0 + 1, r.r1 - 1]) { g.setLineDash([12, 7]); g.beginPath(); g.arc(0, 0, q, 0, TAU); g.stroke(); } g.setLineDash([]); }
    this.drawGateLight(g, select, col); put(S.arms); this.drawHeat(g); this.drawCrown(g, T, col); this.drawEvents(g, col);
    g.restore();
    this.drawArcs(g, T, col); this.parts.max = this.opts.low ? 60 : 220; this.parts.draw(g);
  }
  drawCore(g, T, col) {
    const hot = Math.max(0, (this.shownHeat - 60) / 60); const pulse = 0.86 + 0.1 * Math.sin(T * 0.0016) + this.surge * 0.5; const c = mix(col, PAL.critical, Math.min(0.75, hot * 0.8)); const power = 0.5 + this.tier * 0.065;
    g.save(); g.beginPath(); g.arc(0, 0, 70, 0, TAU); g.clip(); g.fillStyle = '#04080a'; g.fillRect(-72, -72, 144, 144);
    const b = g.createRadialGradient(0, 0, 0, 0, 0, 70 * (0.75 + power * 0.35)); b.addColorStop(0, `rgba(255,255,255,${Math.min(1, power * pulse)})`); b.addColorStop(0.2, rgba(mix(c, '#ffffff', 0.45), Math.min(1, pulse * power + 0.2))); b.addColorStop(0.55, rgba(c, 0.62 * power + this.surge * 0.3)); b.addColorStop(1, rgba(c, 0.03)); g.fillStyle = b; g.fillRect(-72, -72, 144, 144);
    g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; const arms = 2 + Math.ceil(this.tier / 2);
    for (let i = 0; i < arms; i += 1) { g.strokeStyle = rgba(mix(c, '#ffffff', 0.3), 0.28 + this.surge * 0.3); g.lineWidth = 3.4; g.beginPath(); for (let k = 0; k <= 18; k += 1) { const q = k / 18; const a = (i / arms) * TAU + T * 0.0007 + q * 2.6; g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * q * 64, Math.sin(a) * q * 64); } g.stroke(); }
    g.globalCompositeOperation = 'source-over';
    // iris: closed when idle, open with tier, phase and surge
    const open = 26 + this.tier * 2.6 + (this.phase === 'SELECT' ? 9 : 0) + this.surge * 14;
    for (let i = 0; i < 8; i += 1) { g.save(); g.rotate((i / 8) * TAU + open * 0.012); const m = g.createLinearGradient(0, open, 0, 74); m.addColorStop(0, '#6d7d82'); m.addColorStop(0.2, '#2b383d'); m.addColorStop(1, '#141c20'); g.fillStyle = m; g.beginPath(); g.moveTo(-open * 0.46, open); g.lineTo(open * 0.62, open - 3); g.lineTo(58, 76); g.lineTo(-40, 80); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = 1.4; g.stroke(); g.restore(); }
    g.restore(); g.strokeStyle = '#0a0f12'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 70, 0, TAU); g.stroke(); g.strokeStyle = rgba(c, 0.75); g.lineWidth = 1.8; g.beginPath(); g.arc(0, 0, 68.4, 0, TAU); g.stroke();
  }
  drawGateLight(g, select, col) {
    if (!select || this.lit <= 0) return;
    for (let i = 0; i < 3; i += 1) { const on = this.hover === i; g.save(); g.rotate(gateAngle(i)); g.globalCompositeOperation = 'lighter'; const b = g.createLinearGradient(70, 0, 236, 0); b.addColorStop(0, rgba(col, (on ? 0.34 : 0.1) * this.lit)); b.addColorStop(1, rgba(col, (on ? 0.2 : 0.04) * this.lit)); g.fillStyle = b; g.fillRect(70, -26, 166, 52); if (on) { g.strokeStyle = PAL.text; g.lineWidth = 2.6; g.strokeRect(70, -30, 166, 60); } g.restore(); }
  }
  /** 60-segment thermal ring inside the bezel. */
  drawHeat(g) {
    const lit = (this.shownHeat / 120) * 60;
    for (let i = 0; i < 60; i += 1) { const a = (i / 60) * TAU - Math.PI / 2 + TAU / 120; const v = i * 2; const c = v >= 100 ? PAL.critical : v >= 70 ? PAL.heat : '#e0c9a0'; const on = i < lit; g.strokeStyle = on ? c : 'rgba(150,175,180,.13)'; g.lineWidth = on ? 5 : 3.6; g.beginPath(); g.arc(0, 0, 235, a - 0.036, a + 0.036); g.stroke(); }
  }
  drawCrown(g, T, col) {
    if (this.tier < 8) return;
    for (let i = 0; i < 6; i += 1) { const base = i < 3 ? -0.62 + i * 0.62 : Math.PI - 0.62 + (i - 3) * 0.62; const a = base + Math.sin(T * 0.0005 + i) * 0.05; for (const [w, al] of [[16, 0.16], [8, 0.95]]) { g.strokeStyle = rgba(col, al); g.lineWidth = w; g.beginPath(); g.arc(0, 0, 300, a - 0.2, a + 0.2); g.stroke(); } }
  }
  drawEvents(g, col) {
    if (this.res) { const art = RESONANCE_ART[this.res.id]; const k = this.res.k; const R = 150 + ease(k) * 70; g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round'; const L = 1400; g.setLineDash([L, L]); g.lineDashOffset = L * (1 - Math.min(1, k * 1.8)); for (const [w, al] of [[14, 0.2], [4.5, 0.95]]) { g.strokeStyle = rgba(art.color, al * Math.min(1, (1 - k) * 2.4)); g.lineWidth = w; strokeLines(g, art.lines, R); } g.restore(); }
    if (this.expand !== null && this.expand !== undefined) for (const d of [0, 0.18, 0.36]) { const k = Math.max(0, Math.min(1, (this.expand - d) / 0.64)); if (k > 0 && k < 1) { g.strokeStyle = rgba(col, (1 - k) * 0.8); g.lineWidth = 12 * (1 - k) + 1; g.beginPath(); g.arc(0, 0, 70 + ease(k) * 310, 0, TAU); g.stroke(); } }
    if (this.shock) { const { k, absorbed, through } = this.shock; if (absorbed) { g.strokeStyle = rgba(PAL.shield, (1 - k) * 0.95); g.lineWidth = 7; for (let i = 0; i < 6; i += 1) { const a = (i / 6) * TAU; g.beginPath(); g.arc(0, 0, 276 + ease(k) * 8, a + 0.07, a + TAU / 6 - 0.07); g.stroke(); } } if (through) { g.strokeStyle = rgba(PAL.critical, (1 - k) * 0.9); g.lineWidth = 4; g.beginPath(); for (const a0 of [0.4, 2.2, 3.7]) { for (let i = 0; i <= 5; i += 1) { const r = 262 - i * 26 * Math.min(1, k * 2 + 0.3); const [x, y] = polar(r, a0 + (i % 2 ? 0.07 : -0.05)); g[i ? 'lineTo' : 'moveTo'](x, y); } } g.stroke(); } }
    if (this.thermal !== null && this.thermal !== undefined) { const a = Math.sin(Math.min(1, this.thermal) * Math.PI); for (const [w, al] of [[34, 0.2], [12, 0.55]]) { g.strokeStyle = rgba(PAL.critical, al * a); g.lineWidth = w; g.beginPath(); g.arc(0, 0, 246, 0, TAU); g.stroke(); } }
    if (this.patch !== null && this.patch !== undefined) { g.strokeStyle = rgba('#EAF3F1', (1 - this.patch) * 0.9); g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 250, -Math.PI / 2, -Math.PI / 2 + TAU * ease(this.patch)); g.stroke(); }
    if (this.weak) { g.strokeStyle = rgba(PAL.critical, 0.55); g.lineWidth = 2.2; g.beginPath(); for (const a0 of [0.9, 4.4]) for (let i = 0; i <= 4; i += 1) { const [x, y] = polar(263 - i * 8, a0 + (i % 2 ? 0.05 : -0.03) + i * 0.02); g[i ? 'lineTo' : 'moveTo'](x, y); } g.stroke(); }
    if (this.boost) { g.strokeStyle = rgba(PAL.amp, 0.85); g.lineWidth = 3; g.setLineDash([18, 10]); g.beginPath(); g.arc(0, 0, 122.5 + 101.5, 0, TAU); g.stroke(); g.setLineDash([]); }
  }
  /** Tier 7+: slow arcs between pylons and bezel. Path refreshes about twice a second to avoid flicker. */
  drawArcs(g, T, col) {
    if (this.tier < 7) return;
    const { cx, cy, scale: s } = this.geo; const slot = Math.floor(T / 520); const r = fxRandom(slot * 31 + 7); const life = (T % 520) / 520; g.save(); g.globalCompositeOperation = 'lighter';
    for (const sd of [-1, 1]) { const from = [cx + sd * 356 * s, cy - 190 * s]; const to = [cx + sd * 212 * s, cy - 158 * s]; for (const [w, a] of [[7, 0.14], [1.8, 0.8]]) { const q = fxRandom(slot * 31 + (sd > 0 ? 9 : 5)); g.strokeStyle = rgba(col, a * Math.sin(Math.PI * life)); g.lineWidth = w * s; g.beginPath(); g.moveTo(...from); for (let i = 1; i < 7; i += 1) g.lineTo(from[0] + ((to[0] - from[0]) * i) / 7, from[1] + ((to[1] - from[1]) * i) / 7 + (q() - 0.5) * 30 * s); g.lineTo(...to); g.stroke(); } }
    r(); g.restore();
  }
}
export { glow };
