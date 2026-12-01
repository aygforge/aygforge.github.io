// Shared painterly drawing toolkit for all procedural art (Dark Whimsical Illustrated).
// Consistent ink outline, warm-light/cool-shadow volume shading, paper grain.
// Uses a dedicated presentation RNG; never the gameplay RNG.
import { Rng } from '../../src/core/rng.js';

export const INK = '#1a0e07';

export function makeCanvas(w, h) {
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  throw new Error('No canvas implementation available');
}

export function artRng(label) { return new Rng('art:' + label); }

/** Catmull-Rom spline through points -> Path2D (closed by default). */
export function smoothPath(pts, closed = true, tension = 0.5) {
  const p = new Path2D();
  const n = pts.length;
  if (n < 2) return p;
  const get = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  p.moveTo(pts[0][0], pts[0][1]);
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    const t = tension / 3;
    p.bezierCurveTo(
      p1[0] + (p2[0] - p0[0]) * t, p1[1] + (p2[1] - p0[1]) * t,
      p2[0] - (p3[0] - p1[0]) * t, p2[1] - (p3[1] - p1[1]) * t,
      p2[0], p2[1],
    );
  }
  if (closed) p.closePath();
  return p;
}

export function polyPath(pts, closed = true) {
  const p = new Path2D();
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]);
  if (closed) p.closePath();
  return p;
}

export function ellipsePath(cx, cy, rx, ry, rot = 0) {
  const p = new Path2D();
  p.ellipse(cx, cy, Math.abs(rx), Math.abs(ry), rot, 0, Math.PI * 2);
  return p;
}

export function rectPath(x, y, w, h, r = 0) {
  const p = new Path2D();
  if (r > 0) {
    p.moveTo(x + r, y);
    p.arcTo(x + w, y, x + w, y + h, r);
    p.arcTo(x + w, y + h, x, y + h, r);
    p.arcTo(x, y + h, x, y, r);
    p.arcTo(x, y, x + w, y, r);
    p.closePath();
  } else p.rect(x, y, w, h);
  return p;
}

/**
 * Fill a path with base colour, add volume shading (warm key light from upper-left, cool
 * shadow lower-right), optional rim highlight, then ink outline.
 */
export function paint(ctx, path, color, opt = {}) {
  const { lw = 2.2, shade = 0.42, light = 0.22, outline = true, bounds = null, ink = INK, rim = true } = opt;
  ctx.save();
  ctx.fillStyle = color;
  ctx.fill(path);
  if (shade > 0 || light > 0) {
    ctx.save();
    ctx.clip(path);
    const b = bounds || [0, 0, 100, 100];
    const g = ctx.createLinearGradient(b[0], b[1], b[0] + b[2], b[1] + b[3]);
    g.addColorStop(0, `rgba(255,226,170,${light})`);
    g.addColorStop(0.45, 'rgba(255,220,170,0)');
    g.addColorStop(0.62, 'rgba(20,24,48,0)');
    g.addColorStop(1, `rgba(16,18,40,${shade})`);
    ctx.fillStyle = g;
    ctx.fill(path);
    if (rim) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.lineWidth = lw * 2.2;
      ctx.strokeStyle = 'rgba(255,214,150,0.18)';
      ctx.translate(-lw * 0.6, -lw * 0.6);
      ctx.stroke(path);
    }
    ctx.restore();
  }
  if (outline) {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = lw;
    ctx.strokeStyle = ink;
    ctx.stroke(path);
  }
  ctx.restore();
}

export function strokeLine(ctx, pts, color = INK, lw = 1.6, smooth = false) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.stroke(smooth ? smoothPath(pts, false) : polyPath(pts, false));
  ctx.restore();
}

/** Dashed stitch line (tailor motif). */
export function stitches(ctx, pts, color = '#e8d6b0', lw = 1.1, dash = [2.2, 1.8], smooth = true) {
  ctx.save();
  ctx.setLineDash(dash);
  ctx.lineCap = 'round';
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.stroke(smooth ? smoothPath(pts, false) : polyPath(pts, false));
  ctx.restore();
}

export function dot(ctx, x, y, r, color, outline = true, lw = 1) {
  const p = ellipsePath(x, y, r, r);
  ctx.save();
  ctx.fillStyle = color;
  ctx.fill(p);
  if (outline) { ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke(p); }
  ctx.restore();
}

/** Soft contact shadow ellipse. */
export function groundShadow(ctx, cx, cy, rx, ry, a = 0.45) {
  ctx.save();
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
  g.addColorStop(0, `rgba(10,6,4,${a})`);
  g.addColorStop(1, 'rgba(10,6,4,0)');
  ctx.fillStyle = g;
  ctx.scale(1, ry / rx);
  ctx.beginPath();
  ctx.arc(cx, cy * (rx / ry), rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Painterly grain only where pixels already exist (keeps alpha). Region x0,y0,w,h. */
export function grain(ctx, x0, y0, w, h, rng, amount = 0.07, count = null) {
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  const n = count ?? Math.floor((w * h) / 90);
  for (let i = 0; i < n; i++) {
    const x = x0 + rng.next() * w, y = y0 + rng.next() * h;
    const light = rng.next() < 0.5;
    ctx.fillStyle = light ? `rgba(255,236,200,${amount * rng.next()})` : `rgba(0,0,0,${amount * 1.4 * rng.next()})`;
    const s = 0.6 + rng.next() * 1.8;
    ctx.fillRect(x, y, s, s * (0.5 + rng.next()));
  }
  ctx.restore();
}

export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
/** Shade a hex colour: amt -1..1 (negative darkens toward cool shadow, positive toward warm light). */
export function shadeHex(hex, amt) {
  const [r, g, b] = hexToRgb(hex);
  if (amt >= 0) return rgbToHex(r + (255 - r) * amt, g + (236 - g) * amt, b + (200 - b) * amt * 0.8);
  const a = -amt;
  return rgbToHex(r * (1 - a) + 14 * a, g * (1 - a) + 14 * a, b * (1 - a) + 30 * a);
}
export function jitterHex(hex, rng, amt = 0.08) {
  return shadeHex(hex, (rng.next() * 2 - 1) * amt);
}

/** Wood grain lines inside a rectangle (used by planks, crates, doors, trims). */
export function woodGrain(ctx, x, y, w, h, rng, { color = 'rgba(30,14,6,0.35)', lines = 7, vertical = false, knots = true } = {}) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = color;
  for (let i = 0; i < lines; i++) {
    ctx.lineWidth = 0.4 + rng.next() * 1.1;
    ctx.globalAlpha = 0.35 + rng.next() * 0.5;
    ctx.beginPath();
    const off = rng.next();
    const amp = 0.6 + rng.next() * 1.8;
    const freq = 0.5 + rng.next() * 1.5;
    const steps = 24;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      if (!vertical) {
        const px = x + t * w;
        const py = y + (i + 0.5 + off * 0.5) * (h / (lines + 0.5)) + Math.sin(t * Math.PI * 2 * freq + off * 6) * amp;
        s === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      } else {
        const py = y + t * h;
        const px = x + (i + 0.5 + off * 0.5) * (w / (lines + 0.5)) + Math.sin(t * Math.PI * 2 * freq + off * 6) * amp;
        s === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
    }
    ctx.stroke();
  }
  if (knots) {
    const kn = rng.int(0, 2);
    for (let k = 0; k < kn; k++) {
      const kx = x + rng.next() * w, ky = y + rng.next() * h;
      const r = 1.5 + rng.next() * 3;
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = 'rgba(40,18,6,0.6)';
      ctx.beginPath();
      ctx.ellipse(kx, ky, vertical ? r * 0.7 : r * 1.6, vertical ? r * 1.6 : r * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 0.6;
      ctx.strokeStyle = 'rgba(30,12,4,0.5)';
      ctx.beginPath();
      ctx.ellipse(kx, ky, vertical ? r * 1.3 : r * 2.6, vertical ? r * 2.6 : r * 1.3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}
