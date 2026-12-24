// Shared anatomy for people: the walk cycle, boots, hands and faces. Local +x is the facing direction.
import { hex, mix, ease, lerp } from './pix.js';
const W2 = Math.PI * 2, DARK = hex('#1b1433'), LIGHT = hex('#fff0c4');
export const shade = (c, k) => (k < 0 ? mix(hex(c), DARK, -k) : mix(hex(c), LIGHT, k));
export const DUTY = 0.6;
// One foot of a walk. u: 0 = heel strikes in front. The planted foot travels back at constant speed (so it can match the
// ground exactly), the heel rolls off, then the foot lifts and swings FORWARD. S = half stride. Returns ankle x, lift, foot angle.
export function gait(u, S, lift) {
  u -= Math.floor(u);
  if (u < DUTY) { const k = u / DUTY, up = k > 0.66 ? (k - 0.66) / 0.34 : 0, a = k < 0.16 ? -0.34 * (1 - k / 0.16) : 0.62 * up * up; return { x: S * (1 - 2 * k), y: up * up * lift * 0.42, a, on: 1 }; }
  const k = (u - DUTY) / (1 - DUTY); return { x: lerp(-S, S, k * 0.35 + ease(k) * 0.65), y: lift * (0.42 * (1 - k) + 0.86 * Math.sin(Math.PI * Math.pow(k, 0.85))), a: lerp(0.62 + 0.25 * Math.sin(Math.PI * Math.min(1, k * 2)), -0.34, ease(k * 1.15)), on: 0 };
}
// ground covered by one full cycle, so callers can drive the phase by distance
export const strideOf = (S) => 2 * S / DUTY;
// hips are lowest at double support and highest when the legs pass
export const hipBob = (t, k) => -k * (0.5 + 0.5 * Math.cos(t * W2 * 2));

// boot in ankle space: ground is 2.9*r below the ankle
export function boot(g, x, y, a, r, col, o) {
  o = o || {}; const b = o.b || 0; g.push(x, y, a || 0, r);
  if (o.shaft !== 0) g.cap(0, -(o.shaft || 3.4), 2.5, 0, 0.2, 2.2, col, { b });
  g.ell(-0.2, 0.9, 2.5, 1.9, col, { b }); g.ell(2.9, 1.3, 3.1, 1.6, col, { b }); g.rect(-2.6, 2.1, 8.2, 0.9, shadeHex(col, -0.45), { bev: 0, b, hi: 3 });
  if (o.cuff) g.rect(-2.9, -(o.shaft || 3.4) - 1.6, 5.8, 1.9, o.cuff, { bev: 0.7, b });
  if (o.strap) g.line(-1.8, -0.6, 2.2, -0.6, shadeHex(o.strap, b ? -0.3 : 0));
  g.pop();
}
const memo = new Map();
export function shadeHex(c, k) { const q = c + k; let r = memo.get(q); if (!r) { const v = shade(c, k); r = '#' + [v & 255, v >> 8 & 255, v >> 16 & 255].map((n) => n.toString(16).padStart(2, '0')).join(''); if (memo.size > 600) memo.clear(); memo.set(q, r); } return r; }
// gripping hand: palm, knuckle light and a thumb on the front
export function hand(g, x, y, r, skin, o) { const b = (o && o.b) || 0; g.ell(x, y, r, r * 0.95, skin, { b, lo: 1 }); g.px(x + r * 0.45, y + r * 0.45, shade(skin, b ? -0.42 : -0.3)); if (!b) g.px(x - r * 0.3, y - r * 0.5, shade(skin, 0.3)); }

// Face, three-quarter view, centred on the skull. s: 0 small, 1 hero, 2 boss.
// o: skin, iris, brow, mood (open|blink|shut|happy|pain|yell|aim|stern|glow), mask (skips nose and mouth), old, fem, ear
const FS = [{ rx: 5.5, ry: 5.8, jx: 5.8, jy: 6.2, ex: 1, fx: 5, ey: 0, h: 2 }, { rx: 6.3, ry: 6.5, jx: 6.6, jy: 7, ex: 1, fx: 6, ey: 0, h: 3 }, { rx: 7, ry: 7.6, jx: 7.4, jy: 8.6, ex: 2, fx: 7, ey: -1, h: 3 }];
export function face(g, s, o) {
  const F = FS[s], k = o.skin, dk = o.ink || '#33202c', cs = shade(k, -0.28), br = o.brow || '#5d331f', iris = o.iris || '#7a4a2a', ls = o.lash || shadeHex(br, -0.42), m = o.mood || 'open', { ex, fx, ey, h } = F;
  g.ell(1, -0.4, F.rx, F.ry, k, { lo: 2 });
  g.poly([[-F.rx * 0.45, 1], [F.jx + 0.7, 0.6], [F.jx + 0.3, F.jy * 0.55], [F.jx * 0.66, F.jy], [F.jx * 0.22, F.jy], [-F.rx * 0.4, F.jy * 0.6]], k, { bev: 1.3, lo: 2 });
  if (o.ear !== 0) { g.ell(-F.rx * 0.56, 1.4, 1.5, 2, k, { lo: 2 }); g.px(-F.rx * 0.56, 1.4, cs); }
  // eyes
  const sock = m === 'aim' || m === 'stern' ? 1 : 0;
  if (m === 'blink' || m === 'shut') { g.line(ex, ey + 1, ex + 2, ey + 1, dk); g.line(fx, ey + 1, fx + 1, ey + 1, dk); }
  else if (m === 'happy') { g.px(ex, ey + 1, dk).px(ex + 1, ey, dk).px(ex + 2, ey + 1, dk).px(fx, ey, dk).px(fx + 1, ey + 1, dk); }
  else if (m === 'pain') { g.px(ex, ey - 1, dk).px(ex + 1, ey, dk).px(ex + 2, ey, dk).px(ex, ey + 1, dk).px(fx + 1, ey - 1, dk).px(fx, ey, dk).px(fx + 1, ey + 1, dk); }
  else if (m === 'glow') { g.rect(ex, ey - 1, 2, 2, iris, { bev: 0, lo: 4 }); g.rect(fx, ey - 1, 2, 2, iris, { bev: 0, lo: 4 }); g.line(ex - 1, ey - 2, ex + 2, ey - 1, dk); }
  else {
    const top = ey - (h - 2) + sock; g.line(ex, top - 1, ex + 2, top - 1, ls); g.line(fx, top - 1, fx + 1, top - 1, ls);
    for (let y = top; y <= ey + 1; y++) { g.px(ex, y, '#fbf4ea').px(ex + 1, y, y === top ? dk : iris).px(ex + 2, y, y === top ? ls : dk); g.px(fx, y, y === top ? '#fbf4ea' : iris).px(fx + 1, y, dk); }
    if (o.fem) g.px(ex - 1, top - 1, dk).px(fx + 2, top - 1, dk);
  }
  if (m !== 'glow' && (m !== 'open' || o.brows)) { const by = ey - h - (m === 'yell' || m === 'pain' || m === 'happy' ? 1 : 0) + (sock ? 1 : 0), d = m === 'yell' || m === 'stern' || m === 'aim' ? 1 : m === 'pain' ? -1 : 0; g.line(ex - 0.4, by - (d > 0 ? 1 : 0), ex + 2, by + (d > 0 ? 0 : d), br); g.line(fx, by, fx + 1, by - (d > 0 ? 1 : 0), br); }
  if (o.old) { g.px(ex - 1, ey + 3, cs).px(ex, ey + 3, cs).px(fx, ey + 3, cs); }
  if (!o.mask) {
    const nx = F.jx + 0.9; g.px(nx, ey + 2, k).px(nx - 1, ey + 3, cs); g.px(nx, ey + 1, shade(k, 0.2));
    const my = Math.round(F.jy * 0.72), mx = Math.round(F.jx * 0.55), lip = o.lip || shade(k, -0.45);
    if (m === 'yell') { g.rect(mx, my - 1, 3, 3, '#6e2434', { bev: 0, lo: 2, hi: 3 }); g.line(mx, my - 1, mx + 2, my - 1, '#fbf4ea'); }
    else if (m === 'happy') { g.px(mx - 1, my - 1, lip).px(mx, my, lip).px(mx + 1, my, lip).px(mx + 2, my - 1, lip); }
    else if (m === 'pain') g.path([[mx, my], [mx + 1, my - 1], [mx + 2, my]], lip); else { g.line(mx, my, mx + 1, my, lip); if (o.fem) g.px(mx + 2, my - 1, lip); }
    if (!o.old) { const bl = mix(hex(k), hex('#e0605a'), 0.34); g.px(ex - 1, ey + 3, bl).px(ex, ey + 3, bl); if (s) g.px(fx + 1, ey + 3, bl); }
  }
}
