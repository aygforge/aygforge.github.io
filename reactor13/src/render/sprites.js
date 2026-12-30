// All icons are drawn by code in a 64-unit box centred on 0,0. Nothing is loaded from disk or network.
import { GLYPHS } from '../data/glyphs.js';
import { MODULE_BY_ID } from '../data/modules.js';
import { BLUEPRINT_BY_ID } from '../data/blueprints.js';
import { PAL, TIER_COLORS, CHAPTER_COLORS, TAU, makeCanvas, mix, rgba } from './theme.js';

/** Small pen: every primitive uses the current `c` colour and `w` line width. */
function pen(ctx, c, w = 4) {
  ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const P = {
    line(...pts) { ctx.beginPath(); for (let i = 0; i < pts.length; i += 2) ctx[i ? 'lineTo' : 'moveTo'](pts[i], pts[i + 1]); ctx.stroke(); return P; },
    poly(...pts) { ctx.beginPath(); for (let i = 0; i < pts.length; i += 2) ctx[i ? 'lineTo' : 'moveTo'](pts[i], pts[i + 1]); ctx.closePath(); ctx.fill(); return P; },
    shape(...pts) { ctx.beginPath(); for (let i = 0; i < pts.length; i += 2) ctx[i ? 'lineTo' : 'moveTo'](pts[i], pts[i + 1]); ctx.closePath(); ctx.stroke(); return P; },
    arc(x, y, r, a = 0, b = 360) { ctx.beginPath(); ctx.arc(x, y, r, (a * Math.PI) / 180, (b * Math.PI) / 180); ctx.stroke(); return P; },
    dot(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); return P; },
    rect(x, y, w2, h, r = 2) { ctx.beginPath(); ctx.roundRect(x, y, w2, h, r); ctx.stroke(); return P; },
    box(x, y, w2, h, r = 2) { ctx.beginPath(); ctx.roundRect(x, y, w2, h, r); ctx.fill(); return P; },
    wave(x, y, w2, amp, n) { ctx.beginPath(); for (let i = 0; i <= 40; i += 1) ctx[i ? 'lineTo' : 'moveTo'](x + (w2 * i) / 40, y + Math.sin((i / 40) * n * TAU) * amp); ctx.stroke(); return P; },
    col(c2, w2) { ctx.strokeStyle = c2; ctx.fillStyle = c2; if (w2) ctx.lineWidth = w2; return P; },
    drop(x, y, s) { ctx.beginPath(); ctx.moveTo(x, y - s); ctx.bezierCurveTo(x + s * 0.25, y - s * 0.35, x + s * 0.72, y, x + s * 0.72, y + s * 0.35); ctx.arc(x, y + s * 0.35, s * 0.72, 0, Math.PI); ctx.bezierCurveTo(x - s * 0.72, y, x - s * 0.25, y - s * 0.35, x, y - s); ctx.closePath(); ctx.fill(); return P; },
    bolt(x, y, s) { return P.poly(x + s * 0.2, y - s, x - s * 0.62, y + s * 0.14, x - s * 0.08, y + s * 0.14, x - s * 0.2, y + s, x + s * 0.62, y - s * 0.2, x + s * 0.08, y - s * 0.2); },
    hex(x, y, r, fill) { const pts = []; for (let i = 0; i < 6; i += 1) pts.push(x + Math.cos((i / 6) * TAU - Math.PI / 2) * r, y + Math.sin((i / 6) * TAU - Math.PI / 2) * r); return fill ? P.poly(...pts) : P.shape(...pts); },
    burst(x, y, r1, r2, n) { ctx.beginPath(); for (let i = 0; i < n; i += 1) { const a = (i / n) * TAU - Math.PI / 2; ctx.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); ctx.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2); } ctx.stroke(); return P; },
  };
  return P;
}

/* ---------- glyphs ---------- */
const GLYPH_ART = {
  P: (p) => p.bolt(0, 0, 27),
  A: (p, c) => { for (const y of [-14, 8]) p.poly(0, y - 9, 22, y + 9, 22, y + 19, 0, y + 1.5, -22, y + 19, -22, y + 9); return c; },
  C: (p) => p.drop(0, 0, 27),
  B: (p) => { p.box(-7, -27, 14, 7, 2); p.box(-19, -17, 38, 11, 2.5); p.box(-19, -2.5, 38, 11, 2.5); p.box(-19, 12, 38, 11, 2.5); },
  T: (p, c) => { p.col(c, 5).line(0, -4, 0, 25).line(-12, 25, 12, 25); p.dot(0, -8, 5.5); p.arc(0, -8, 15, -42, 42).arc(0, -8, 15, 138, 222).arc(0, -8, 25, -42, 42).arc(0, -8, 25, 138, 222); },
  S: (p, c) => { p.col(c, 5.5).hex(0, 0, 25); p.hex(0, 0, 11, true); },
  X: (p) => { p.poly(-3, -28, -3, 10, -24, 0); p.poly(3, 28, 3, -10, 24, 0); p.poly(-3, 16, -3, 28, -11, 14); p.poly(3, -16, 3, -28, 11, -14); },
};
export const glyphColor = (g) => GLYPHS[g].color;
export function drawGlyph(ctx, code, x, y, size, color) {
  ctx.save(); ctx.translate(x, y); ctx.scale(size / 64, size / 64);
  GLYPH_ART[code](pen(ctx, color, 5), color); ctx.restore();
}

/* ---------- modules ---------- */
const BRANCH_COLOR = { output: PAL.power, cooling: PAL.coolant, storage: PAL.buffer, control: PAL.brass, protection: PAL.shield, research: PAL.telemetry };
const MODULE_ART = {
  out_coil: (p) => { for (let i = 0; i < 4; i += 1) p.arc(-13.5 + i * 9, 0, 9, 180, 360); p.line(-22, 0, -22, 16).line(22, 0, 22, 16).box(-27, 14, 10, 6).box(17, 14, 10, 6); },
  out_bus: (p) => { p.box(-24, -16, 48, 9).box(-24, 5, 48, 9); for (const x of [-15, 0, 15]) p.line(x, -7, x, 5); },
  out_amp: (p) => { p.shape(-14, -20, 20, 0, -14, 20).line(-26, 0, -14, 0).line(20, 0, 28, 0).line(-8, -3, -8, 3); },
  out_focus: (p) => { p.arc(26, 0, 32, 142, 218).arc(-26, 0, 32, -38, 38).line(-28, -8, -10, -4).line(-28, 8, -10, 4).line(10, -2, 28, 0).line(10, 2, 28, 0); },
  out_turbo: (p) => { p.arc(0, 0, 25).dot(0, 0, 6); for (let i = 0; i < 6; i += 1) { const a = (i / 6) * TAU; const b = a + 0.6; p.line(Math.cos(a) * 8, Math.sin(a) * 8, Math.cos(b) * 20, Math.sin(b) * 20); } },
  out_dark: (p) => { p.arc(0, 0, 13).dot(0, 0, 7).line(-26, -14, -13, -5).line(-26, 14, -13, 5).line(26, -14, 13, -5).line(26, 14, 13, 5).line(0, -26, 0, -13).line(0, 26, 0, 13); },
  cool_sink: (p) => { p.box(-24, 12, 48, 9); for (const x of [-20, -10, 0, 10, 20]) p.line(x, 12, x, -20); },
  cool_pump: (p) => { p.arc(0, 2, 17).drop(0, 2, 10).line(-28, 2, -17, 2).line(17, 2, 28, 2).line(-8, -20, 8, -20).line(0, -20, 0, -15); },
  cool_vent: (p) => { p.shape(-14, 24, -9, -4, 9, -4, 14, 24).wave(-20, -14, 40, 3, 1.5).wave(-14, -23, 28, 3, 1); },
  cool_chill: (p) => { for (let i = 0; i < 3; i += 1) { const a = (i / 3) * Math.PI + Math.PI / 2; const x = Math.cos(a) * 25; const y = Math.sin(a) * 25; p.line(-x, -y, x, y); } p.arc(0, 0, 13); },
  sto_cap: (p) => { for (const x of [-21, -6, 9]) p.rect(x, -14, 12, 34, 4); p.line(-15, -14, -15, -22).line(0, -14, 0, -22).line(15, -14, 15, -22).line(-15, -22, 15, -22); },
  sto_cell: (p) => { p.rect(-15, -18, 30, 42, 5).box(-6, -26, 12, 6).box(-9, 6, 18, 12).box(-9, -8, 18, 8); },
  sto_recycle: (p) => { p.arc(0, 0, 21, -60, 110).arc(0, 0, 21, 130, 280).poly(-14, 13, -26, 12, -17, 25).poly(14, -13, 26, -12, 17, -25).bolt(0, 0, 10); },
  ctrl_hold: (p) => { p.rect(-17, -3, 34, 26, 4).arc(0, -4, 12, 180, 360).dot(0, 8, 4).line(0, 8, 0, 15); },
  ctrl_trim: (p) => { p.arc(0, 6, 22, 190, 350).line(0, 6, 11, -12).dot(0, 6, 5); for (const a of [200, 235, 270, 305, 340]) { const r = (a * Math.PI) / 180; p.line(Math.cos(r) * 25, 6 + Math.sin(r) * 25, Math.cos(r) * 30, 6 + Math.sin(r) * 30); } p.line(-16, 22, 16, 22); },
  ctrl_fit: (p) => { p.rect(-24, -12, 20, 24, 3).rect(4, -12, 20, 24, 3).line(-4, -5, 4, -5).line(-4, 5, 4, 5).dot(-14, 0, 4).dot(14, 0, 4); },
  prot_plate: (p) => { p.line(0, -25, 21, -16, 21, 3, 0, 25, -21, 3, -21, -16, 0, -25).line(0, -25, 0, 25).line(-21, -3, 21, -3); },
  prot_field: (p) => { p.box(-9, 14, 18, 9).arc(0, 14, 13, 190, 350).arc(0, 14, 23, 190, 350).arc(0, 14, 33, 205, 335); },
  prot_damp: (p) => { p.line(0, -26, 0, -16).line(-13, -16, 13, -16, -13, -8, 13, 0, -13, 8, 13, 16, -13, 16).line(0, 16, 0, 26); },
  prot_patch: (p) => { p.rect(-22, -12, 44, 32, 5).line(-9, -12, -9, -20, 9, -20, 9, -12).line(0, -3, 0, 13).line(-8, 5, 8, 5); },
  res_array: (p) => { for (const [x, y] of [[-16, 12], [0, -10], [16, 12]]) p.dot(x, y, 4.5).arc(x, y, 11, 210, 330); p.line(-16, 12, 0, -10, 16, 12, -16, 12); },
  res_signal: (p) => { p.line(-26, -16, -8, 0, -26, 16).wave(-6, 0, 32, 9, 1.5); },
  res_forecast: (p) => { p.arc(-4, -4, 20, 20, 160).line(-4, 16, -4, 26).line(-14, 26, 6, 26).line(-4, -4, 10, -18).dot(12, -20, 4).arc(12, -20, 11, -70, 40); },
  res_contain: (p) => { p.line(-9, -24, -9, -6, -21, 20, 21, 20, 9, -6, 9, -24).line(-13, -24, 13, -24).poly(0, -2, 8, 7, 0, 16, -8, 7); },
};

/* ---------- incidents ---------- */
const INCIDENT_COLOR = { grid_surge: PAL.shield, heat_wave: PAL.heat, load_spike: PAL.power, coolant_leak: PAL.coolant, capacitor_drain: PAL.buffer, data_interference: PAL.telemetry, insulation_fault: PAL.critical, phase_noise: '#C7D3D4', anomaly_echo: PAL.anomaly, final_sync: '#FFFFFF' };
const INCIDENT_ART = {
  grid_surge: (p) => { p.bolt(0, 0, 19).arc(0, 0, 27, -60, 60).arc(0, 0, 27, 120, 240); },
  heat_wave: (p) => { for (const x of [-15, 0, 15]) { p.line(x, 22, x - 5, 11, x + 5, 0, x - 5, -11, x, -22); } },
  load_spike: (p) => { p.line(-26, 14, -12, 14, -3, -20, 6, 20, 12, 2, 26, 2); },
  coolant_leak: (p) => { p.line(-26, -14, 26, -14).line(-26, -4, -6, -4).line(8, -4, 26, -4).drop(1, 12, 12); },
  capacitor_drain: (p) => { p.rect(-14, -24, 28, 34, 4).box(-8, 0, 16, 5).line(0, 14, 0, 26).line(-7, 19, 0, 26, 7, 19); },
  data_interference: (p) => { p.line(-26, -10, -8, -10).line(2, -10, 26, -10).line(-26, 2, 6, 2).line(14, 2, 20, 2).line(-26, 14, -16, 14).line(-6, 14, 26, 14).col(PAL.critical).line(-14, 24, 14, -24); },
  insulation_fault: (p) => { p.shape(0, -26, 27, 22, -27, 22).line(0, -9, 0, 6).dot(0, 14, 3); },
  phase_noise: (p) => { p.arc(0, 0, 25, 10, 95).arc(0, 0, 25, 130, 215).arc(0, 0, 25, 250, 335).arc(0, 0, 14, 60, 170).arc(0, 0, 14, 240, 350).dot(0, 0, 4); },
  anomaly_echo: (p) => { p.poly(0, -14, 10, 0, 0, 14, -10, 0).shape(0, -26, 20, 0, 0, 26, -20, 0); },
  final_sync: (p) => { p.arc(0, 0, 26).arc(0, 0, 17).arc(0, 0, 8).dot(0, 0, 3).line(0, -30, 0, -4); },
};

/* ---------- resonance identities: polylines in a unit circle, shared by emblem and in-reactor effect ---------- */
const ring = (r, a0 = 0, a1 = 360, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [Math.cos(a) * r, Math.sin(a) * r]; });
const polar = (list) => list.map(([a, r]) => [Math.cos((a * Math.PI) / 180) * r, Math.sin((a * Math.PI) / 180) * r]);
const star = (n, r1, r2, off = -90) => polar(Array.from({ length: n * 2 + 1 }, (_, i) => [off + (i * 180) / n, i % 2 ? r2 : r1]));
const spiral = (r0, r1, turns, off = 0) => polar(Array.from({ length: 61 }, (_, i) => [off + (i / 60) * turns * 360, r0 + ((r1 - r0) * i) / 60]));
export const RESONANCE_ART = {
  full_ignition: { color: PAL.power, lines: [star(3, 0.95, 0.32), star(3, 0.6, 0.2, 90)] },
  harmonic_gain: { color: PAL.amp, lines: [0.35, 0.62, 0.9].map((r) => star(3, r, r * 0.5)) },
  cold_cycle: { color: PAL.coolant, lines: [ring(0.9), ...[0, 60, 120].map((a) => polar([[a, 0.75], [a + 180, 0.75]]))] },
  supercapacitor: { color: PAL.buffer, lines: [-0.5, -0.17, 0.17, 0.5].map((x) => [[x, -0.75], [x, 0.75]]).concat([[[-0.75, -0.75], [0.75, -0.75]], [[-0.75, 0.75], [0.75, 0.75]]]) },
  deep_scan: { color: PAL.telemetry, lines: [ring(0.3), ring(0.6, 200, 340), ring(0.6, 20, 160), ring(0.92, 215, 325), ring(0.92, 35, 145)] },
  barrier_mesh: { color: PAL.shield, lines: [polar([30, 90, 150, 210, 270, 330, 390].map((a) => [a, 0.92])), polar([30, 90, 150, 210, 270, 330, 390].map((a) => [a, 0.5])), ...[30, 90, 150, 210, 270, 330].map((a) => polar([[a, 0.5], [a, 0.92]]))] },
  clean_drive: { color: '#7FF0C8', lines: [ring(0.88, -80, 180), polar([[180, 0.88], [200, 0.4], [20, 0.4]]), polar([[-80, 0.88], [-95, 0.66]]), polar([[-80, 0.88], [-62, 0.72]])] },
  hot_circuit: { color: '#FF9A54', lines: [polar([[-90, 0.92], [-20, 0.35], [30, 0.92], [100, 0.35], [150, 0.92], [220, 0.35], [270, 0.92]]), ring(0.2)] },
  recharge: { color: '#F2E08C', lines: [spiral(0.15, 0.92, 2)] },
  field_loop: { color: '#9CCBFF', lines: [ring(0.5).map(([x, y]) => [x - 0.42, y]), ring(0.5).map(([x, y]) => [x + 0.42, y])] },
  diagnostics: { color: '#C4BBFF', lines: [[[-0.95, 0], [-0.5, 0], [-0.3, -0.6], [0, 0.7], [0.25, -0.35], [0.42, 0], [0.95, 0]], ring(0.95, 0, 360)] },
  relay: { color: '#8FC9F2', lines: [[[-0.8, 0.5], [0, -0.7], [0.8, 0.5]], ...[[-0.8, 0.5], [0, -0.7], [0.8, 0.5]].map(([x, y]) => ring(0.16).map(([a, b]) => [a + x, b + y]))] },
  dark_current: { color: PAL.anomaly, lines: [spiral(0.1, 0.95, 1.5), spiral(0.1, 0.95, 1.5, 180), ring(0.2)] },
  containment: { color: '#E79CFF', lines: [polar([[-90, 0.4], [0, 0.4], [90, 0.4], [180, 0.4], [270, 0.4]]), polar([[-45, 0.95], [45, 0.95], [135, 0.95], [225, 0.95], [315, 0.95]]), ...[-45, 45, 135, 225].map((a) => polar([[a, 0.95], [a, 0.55]]))] },
};
export function strokeLines(ctx, lines, R) { for (const l of lines) { ctx.beginPath(); l.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x * R, y * R)); ctx.stroke(); } }

/* ---------- districts, modifiers, tools, badges ---------- */
const DISTRICT_ART = [
  (p) => p.line(-28, 18, -10, -14, 4, 6, 12, -6, 28, 18, -28, 18).box(-4, 6, 8, 12, 1),
  (p) => p.drop(-9, -4, 17).line(12, 24, 12, -4).arc(20, -4, 8, 180, 270).arc(4, 4, 8, 270, 360).wave(-26, 24, 52, 2, 3),
  (p) => p.line(-27, 22, -27, -2, -12, -12, -12, -2, 3, -12, 3, 22).rect(9, -24, 9, 46, 1).line(-27, 22, 26, 22).line(13, -28, 20, -31),
  (p) => p.line(0, -10, -12, 26).line(0, -10, 12, 26).line(-8, 14, 8, 14).dot(0, -14, 5).arc(0, -14, 14, -50, 50).arc(0, -14, 14, 130, 230).arc(0, -14, 24, -45, 45).arc(0, -14, 24, 135, 225),
  (p) => p.rect(-22, -6, 26, 30, 2).line(-9, 2, -9, 16).line(-16, 9, -2, 9).arc(14, -12, 13, 60, 210).line(14, -12, 22, -20).dot(24, -22, 3.5),
  (p) => p.arc(0, 10, 18, 180, 360).line(-30, 10, 30, 10).burst(0, 10, 23, 30, 12).line(-18, 18, 18, 18).line(-9, 25, 9, 25),
];
const MOD_ART = {
  hot_grid: (p) => { p.line(-24, 14, 24, 14).line(-24, 24, 24, 24).line(-10, 14, -14, 2, -6, -8, -11, -22).line(10, 14, 6, 2, 14, -8, 9, -22); },
  frugal_start: (p) => { p.arc(0, 0, 25).line(-10, 10, 0, -12, 10, 10).line(-6, 3, 6, 3); },
  silent_sensors: (p) => { p.dot(0, 0, 5).arc(0, 0, 15, -40, 40).arc(0, 0, 15, 140, 220).line(-22, 22, 22, -22); },
  bare_frame: (p, c) => { p.col(rgba(c, 0.4)).line(0, -26, 21, -17, 21, 3, 0, 26).col(c).line(0, 26, -21, 3, -21, -17, 0, -26); },
  low_reserve: (p) => { p.rect(-14, -20, 28, 44, 4).box(-6, -28, 12, 6).box(-8, 10, 16, 8); },
  dense_signals: (p) => { for (const x of [-20, -10, 0, 10, 20]) p.line(x, 22, x, 22 - 10 - Math.abs(x) * 1.4); p.arc(0, 0, 24, 220, 320); },
  short_window: (p) => { p.line(-16, -25, 16, -25).line(-16, 25, 16, 25).line(-12, -25, -12, -14, 12, 14, 12, 25).line(12, -25, 12, -14, -12, 14, -12, 25); },
  clean_power: (p) => { p.arc(0, 0, 25).shape(0, -14, 11, 0, 0, 14, -11, 0).line(-18, 18, 18, -18); },
};
const TOOL_ART = {
  pulse: (p) => p.arc(0, 0, 24).bolt(0, 0, 15), hold: (p, c) => MODULE_ART.ctrl_hold(p, c), trim: (p, c) => MODULE_ART.ctrl_trim(p, c), boost: (p, c) => { p.col(c); p.poly(-20, 18, 0, -4, 20, 18, 20, 26, 0, 6, -20, 26); p.poly(-20, -4, 0, -26, 20, -4, 20, 4, 0, -16, -20, 4); },
  vent: (p, c) => MODULE_ART.cool_vent(p, c), patch: (p, c) => MODULE_ART.prot_patch(p, c), workshop: (p) => p.arc(0, 0, 11).burst(0, 0, 17, 25, 8).arc(0, 0, 18),
  energy: (p) => p.bolt(0, 0, 25), heat: (p) => { p.line(-4, -24, -4, 8).line(6, -24, 6, 8).arc(1, -24, 5, 180, 360).arc(1, 16, 10, -60, 240).dot(1, 16, 5); }, integrity: (p) => { p.hex(0, 0, 26).line(-10, 0, -2, 8, 12, -8); },
  reserve: (p, c) => GLYPH_ART.B(p, c), shield: (p, c) => GLYPH_ART.S(p, c), telemetry: (p, c) => GLYPH_ART.T(p, c), pulses: (p) => p.arc(0, 0, 25).line(0, -14, 0, 0, 10, 6),
  coolantRoutes: (p) => p.drop(0, 0, 25), resonances: (p) => p.arc(-9, 0, 15).arc(9, 0, 15), trims: (p, c) => MODULE_ART.ctrl_trim(p, c), moduleRanks: (p) => p.rect(-22, -22, 18, 18).rect(4, -22, 18, 18).rect(-22, 4, 18, 18).box(4, 4, 18, 18),
  lock: (p, c) => MODULE_ART.ctrl_hold(p, c), check: (p) => p.line(-18, 2, -5, 16, 20, -14), cross: (p) => p.line(-16, -16, 16, 16).line(16, -16, -16, 16), pause: (p) => p.box(-15, -20, 10, 40).box(5, -20, 10, 40), book: (p) => p.line(0, -16, 0, 22).line(0, -16, -24, -20, -24, 17, 0, 22, 24, 17, 24, -20, 0, -16),
  tier: (p) => p.line(-22, 8, 0, -12, 22, 8).line(-22, 22, 0, 2, 22, 22), bp: (p) => p.rect(-22, -22, 44, 44, 3).line(-22, -8, 22, -8).line(-8, -8, -8, 22).dot(7, 7, 5), star: (p) => p.poly(...star(5, 27, 12).flat()),
};
const FAMILY = { A: PAL.power, B: PAL.brass, C: PAL.shield, D: PAL.telemetry };
const BP_ART = {
  A2: (p) => { for (const v of [-14, 0, 14]) p.line(-20, v, 20, v).line(v, -20, v, 20); }, A5: (p) => { p.arc(0, 0, 20, -90, 180).bolt(0, 0, 12); }, A7: (p) => { p.box(-24, -5, 48, 10).line(-12, -20, 0, -10, 12, -20).line(-12, 20, 0, 10, 12, 20); }, A8: (p, c) => { p.line(-24, 16, 24, 16); p.arc(0, 16, 16, 180, 360).arc(0, 16, 25, 180, 360); return c; },
  B1: (p) => { p.rect(-18, -18, 36, 36, 4).dot(-7, 0, 4).dot(7, 0, 4).line(0, -26, 0, -18); }, B6: (p, c) => GLYPH_ART.X(p, c), B7: (p, c) => { GLYPH_ART.B(p, c); }, B8: (p) => { p.rect(-24, -14, 20, 28, 3).rect(4, -14, 20, 28, 3).dot(-14, 0, 4).dot(14, 0, 4); },
  C2: (p) => { p.drop(-8, 0, 18).line(10, -8, 24, -8).line(10, 6, 24, 6); }, C5: (p, c) => { p.hex(0, 0, 24); GLYPH_ART.C(p, c); }, C7: (p) => { p.rect(-22, -22, 44, 44, 2).line(-22, -22, 22, 22).line(22, -22, -22, 22); }, C8: (p) => { p.arc(0, 0, 21, 0, 290).poly(20, -12, 28, 4, 12, 4).drop(0, 1, 11); },
  D1: (p, c) => TOOL_ART.book(p, c), D3: (p) => { for (const x of [-16, 0, 16]) p.line(x, 20, x, -6).dot(x, -12, 5); }, D7: (p) => { p.wave(-24, -8, 48, 9, 1.5).rect(-24, 8, 48, 14, 3).dot(-14, 15, 3).dot(0, 15, 3); }, D8: (p, c) => { p.arc(-4, -4, 18).line(10, 10, 24, 24); p.drop(-4, -4, 10); return c; },
};
const familyFrame = { A: (p) => p.hex(0, 0, 60), B: (p) => p.shape(-40, -56, 40, -56, 56, -40, 56, 40, 40, 56, -40, 56, -56, 40, -56, -40), C: (p) => p.line(0, -60, 50, -40, 50, 8, 0, 60, -50, 8, -50, -40, 0, -60), D: (p) => p.arc(0, 0, 57) };

/** kind -> [baseColor(id), draw(pen, color, id)] in the 64 box */
const KINDS = {
  glyph: [(id) => glyphColor(id), (p, c, id) => GLYPH_ART[id](p, c)],
  mod: [(id) => BRANCH_COLOR[MODULE_BY_ID[id].branch], (p, c, id) => MODULE_ART[id](p, c)],
  inc: [(id) => INCIDENT_COLOR[id], (p, c, id) => INCIDENT_ART[id](p, c)],
  district: [(id) => CHAPTER_COLORS[id - 1], (p, c, id) => DISTRICT_ART[id - 1](p, c)],
  mm: [() => PAL.heat, (p, c, id) => MOD_ART[id](p, c)],
  tool: [() => PAL.text, (p, c, id) => TOOL_ART[id](p, c)],
};
export const ICON_IDS = { inc: Object.keys(INCIDENT_ART), mm: Object.keys(MOD_ART), tool: Object.keys(TOOL_ART), mod: Object.keys(MODULE_ART), res: Object.keys(RESONANCE_ART) };

export function drawIcon(ctx, kind, id, size, state = 'normal', colorOverride) {
  ctx.save(); ctx.translate(size / 2, size / 2);
  const tone = (c) => (state === 'disabled' ? '#5E7074' : state === 'active' ? mix(c, '#ffffff', 0.35) : c);
  if (state === 'active') { ctx.shadowColor = colorOverride ?? '#ffffff55'; ctx.shadowBlur = size * 0.12; }
  if (kind === 'res') {
    const a = RESONANCE_ART[id]; ctx.strokeStyle = tone(a.color); ctx.lineWidth = size * 0.055; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; strokeLines(ctx, a.lines, size * 0.43);
  } else if (kind === 'bp') {
    const n = BLUEPRINT_BY_ID[id]; const c = tone(FAMILY[n.branch]); ctx.scale(size / 132, size / 132);
    ctx.globalAlpha = 0.9; familyFrame[n.branch](pen(ctx, c, 4)); ctx.globalAlpha = 1; ctx.scale(1.12, 1.12);
    if (n.permit) { MODULE_ART[n.permit](pen(ctx, c, 4.5), c); pen(ctx, tone(PAL.heat), 3.5).line(20, 24, 26, 30, 36, 18); } else BP_ART[id](pen(ctx, c, 4.5), c);
  } else if (kind === 'tier') {
    const c = tone(TIER_COLORS[id - 1]); ctx.scale(size / 64, size / 64); const p = pen(ctx, c, 3.4);
    p.dot(0, 0, 6 + id * 0.5).arc(0, 0, 14); if (id > 1) for (const s of [-1, 1]) p.line(s * 22, -7, s * 22, 7); if (id > 2) p.arc(0, 0, 19, 200, 340); if (id > 3) p.burst(0, 0, 17, 21, 12);
    if (id > 4) for (const a of [45, 135, 225, 315]) { const r = (a * Math.PI) / 180; p.line(Math.cos(r) * 20, Math.sin(r) * 20, Math.cos(r) * 29, Math.sin(r) * 29); } if (id > 5) p.arc(0, 0, 24, 20, 160); if (id > 6) for (const s of [-1, 1]) p.dot(s * 28, -14, 2.5).line(s * 28, -12, s * 28, 14); if (id > 7) p.arc(0, 0, 29, 235, 305).arc(0, 0, 29, 55, 125);
  } else {
    const [color, art] = KINDS[kind]; const c = tone(colorOverride ?? color(id)); ctx.scale(size / 72, size / 72); art(pen(ctx, c, 4.5), c, id);
  }
  ctx.restore();
}
const cache = new Map();
/** Data URL of a cached icon. */
export function iconURL(kind, id, state = 'normal', color) {
  const key = `${kind}|${id}|${state}|${color ?? ''}`;
  if (!cache.has(key)) { const c = makeCanvas(96, 96); drawIcon(c.getContext('2d'), kind, id, 96, state, color); cache.set(key, c.toDataURL()); }
  return cache.get(key);
}
