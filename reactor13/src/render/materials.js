// Procedural material tiles: grain, brushed alloy, scuffs. Generated once and cached.
import { makeCanvas, fxRandom, rgba, PAL, mix } from './theme.js';

let grainTile;
export function grain() {
  if (grainTile) return grainTile;
  const c = makeCanvas(256, 256); const g = c.getContext('2d'); const img = g.createImageData(256, 256); const r = fxRandom(11);
  for (let i = 0; i < img.data.length; i += 4) { const v = r() * 255; img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 16; }
  g.putImageData(img, 0, 0);
  return (grainTile = c);
}
/** Fills the current clip area with grain. */
export function addGrain(ctx, x, y, w, h, alpha = 1) {
  ctx.save(); ctx.globalAlpha *= alpha; ctx.globalCompositeOperation = 'overlay';
  ctx.fillStyle = ctx.createPattern(grain(), 'repeat'); ctx.fillRect(x, y, w, h); ctx.restore();
}
export function bolt(ctx, x, y, r, rot = 0.6, base = '#6E7C80') {
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.5, r * 0.1, x, y, r);
  g.addColorStop(0, mix(base, '#ffffff', 0.45)); g.addColorStop(0.55, base); g.addColorStop(1, mix(base, '#000000', 0.65));
  ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.arc(x + r * 0.12, y + r * 0.22, r * 1.22, 0, 7); ctx.fill();
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.65)'; ctx.lineWidth = r * 0.28; ctx.beginPath();
  ctx.moveTo(x - Math.cos(rot) * r * 0.62, y - Math.sin(rot) * r * 0.62); ctx.lineTo(x + Math.cos(rot) * r * 0.62, y + Math.sin(rot) * r * 0.62); ctx.stroke();
}
export function plate(ctx, x, y, w, h, r, base) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, mix(base, '#ffffff', 0.12)); g.addColorStop(0.08, base); g.addColorStop(1, mix(base, '#000000', 0.35));
  ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + r, y + 1.5); ctx.lineTo(x + w - r, y + 1.5); ctx.stroke();
}
export function cylinder(ctx, x, y, w, h, base, bands = 0, bandColor = PAL.brass) {
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, mix(base, '#000000', 0.55)); g.addColorStop(0.28, mix(base, '#ffffff', 0.28)); g.addColorStop(0.5, base); g.addColorStop(1, mix(base, '#000000', 0.7));
  ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y, w, h, Math.min(w * 0.22, 7)); ctx.fill();
  for (let i = 0; i < bands; i += 1) {
    const by = y + (h * (i + 1)) / (bands + 1); const b = ctx.createLinearGradient(x, 0, x + w, 0);
    b.addColorStop(0, mix(bandColor, '#000000', 0.6)); b.addColorStop(0.3, mix(bandColor, '#ffffff', 0.3)); b.addColorStop(1, mix(bandColor, '#000000', 0.7));
    ctx.fillStyle = b; ctx.fillRect(x - 1, by - 2, w + 2, 4);
  }
}
/** Pipe along a path function, drawn as layered strokes. */
export function pipe(ctx, trace, width, base, { flanges = [] } = {}) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [w, col] of [[width + 3, 'rgba(0,0,0,.55)'], [width, mix(base, '#000000', 0.55)], [width * 0.72, base], [width * 0.26, mix(base, '#ffffff', 0.35)]]) {
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); trace(ctx); ctx.stroke();
  }
  for (const [x, y, a] of flanges) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); cylinder(ctx, -width * 0.85, -4, width * 1.7, 8, mix(base, '#90a0a4', 0.4)); ctx.restore(); }
}
export function glow(ctx, x, y, r, color, a = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, 0.55 * a)); g.addColorStop(0.35, rgba(color, 0.2 * a)); g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
/** Seamless brushed panel used by CSS. */
export function panelTexture() {
  const c = makeCanvas(320, 320); const g = c.getContext('2d'); const r = fxRandom(5);
  for (let i = 0; i < 1500; i += 1) {
    g.strokeStyle = r() > 0.5 ? `rgba(255,255,255,${r() * 0.028})` : `rgba(0,0,0,${r() * 0.09})`;
    const y = r() * 320; const x = r() * 320; const w = 20 + r() * 130; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.moveTo(x - 320, y); g.lineTo(x + w - 320, y); g.stroke();
  }
  return c.toDataURL();
}
