// Yordamsal dokular: boya, pas, ahşap damarı, çizik... Hepsi canvas ile üretilir.
import { INNER, rng } from './builder.js';
import { M } from './soft.js';
let R = rng(42);
export const reseed = s => { R = rng(s); };
export const rnd = (a = 1, b) => b === undefined ? R() * a : a + R() * (b - a);

export function noiseDots(g, w, h, n, cols, s0, s1, al = 0.25) { for (let i = 0; i < n; i++) { g.globalAlpha = al * rnd(0.3, 1); g.fillStyle = cols[(R() * cols.length) | 0]; const s = rnd(s0, s1); g.beginPath(); g.ellipse(rnd(w), rnd(h), s, s * rnd(0.5, 1), rnd(3), 0, 7); g.fill(); } g.globalAlpha = 1; }
export function scratches(g, w, h, n, col = '#fff', al = 0.35) { g.strokeStyle = col; for (let i = 0; i < n; i++) { g.globalAlpha = al * rnd(0.3, 1); g.lineWidth = rnd(0.5, 1.6); const x = rnd(w), y = rnd(h), a = rnd(6.3), l = rnd(w * 0.05, w * 0.3); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } g.globalAlpha = 1; }
export function rust(g, w, h, n, big = 1) {
  for (let i = 0; i < n; i++) {
    const edge = R() < 0.6, x = edge ? (R() < 0.5 ? rnd(w * 0.12) : w - rnd(w * 0.12)) : rnd(w), y = edge && R() < 0.5 ? h - rnd(h * 0.15) : rnd(h), s = rnd(w * 0.02, w * 0.09) * big;
    for (let k = 0; k < 7; k++) { g.globalAlpha = 0.4; g.fillStyle = ['#7a3b16', '#9c4d1c', '#5d2c12', '#b8652a'][(R() * 4) | 0]; g.beginPath(); g.ellipse(x + rnd(-s, s), y + rnd(-s, s), s * rnd(0.3, 0.9), s * rnd(0.3, 0.8), rnd(3), 0, 7); g.fill(); }
    if (R() < 0.5) { const gr = g.createLinearGradient(0, y, 0, y + s * 5); gr.addColorStop(0, 'rgba(122,59,22,.5)'); gr.addColorStop(1, 'rgba(122,59,22,0)'); g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(x - s * 0.3, y, s * 0.5, s * 5); }
  } g.globalAlpha = 1;
}
export function dirt(g, w, h, a = 0.35) { const gr = g.createLinearGradient(0, h * 0.45, 0, h); gr.addColorStop(0, 'rgba(60,40,20,0)'); gr.addColorStop(1, `rgba(60,40,20,${a})`); g.fillStyle = gr; g.fillRect(0, 0, w, h); noiseDots(g, w, h, 60, ['#3b2a1a', '#fff', '#5a4630'], 0.6, w * 0.02, 0.12); }
export function edge(g, w, h, t = 3, a = 0.35) { g.strokeStyle = `rgba(20,15,10,${a})`; g.lineWidth = t; g.strokeRect(t / 2, t / 2, w - t, h - t); g.strokeStyle = `rgba(255,255,255,${a * 0.6})`; g.lineWidth = t * 0.5; g.strokeRect(t * 1.3, t * 1.3, w - t * 2.6, h - t * 2.6); }
export function shade(col, f) { const n = parseInt(col.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)))); return `rgb(${c})`; }
export function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
export function painted(col, o = {}) { return (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, shade(col, 0.08)); gr.addColorStop(1, shade(col, -0.1)); g.fillStyle = gr; g.fillRect(0, 0, w, h); if (o.pre) o.pre(g, w, h); if (o.draw) o.draw(g, w, h); if (o.scr !== 0) scratches(g, w, h, o.scr ?? 14, '#fff', 0.25), scratches(g, w, h, o.scr ?? 10, '#000', 0.2); if (o.rust) rust(g, w, h, o.rust); dirt(g, w, h, o.dirt ?? 0.22); if (o.edge !== 0) edge(g, w, h, o.edge ?? 3, 0.3); }; }
export function woodGrain(col, o = {}) {
  return (g, w, h) => {
    g.fillStyle = col; g.fillRect(0, 0, w, h); const n = o.planks || 1, dirX = o.dir !== 'y';
    for (let p = 0; p < n; p++) {
      const a = dirX ? h / n : w / n, off = p * a; g.save(); g.beginPath(); dirX ? g.rect(0, off, w, a) : g.rect(off, 0, a, h); g.clip();
      g.globalAlpha = 0.25; g.fillStyle = R() < 0.5 ? shade(col, 0.2) : shade(col, -0.2); g.fillRect(0, 0, w, h);
      for (let i = 0; i < a * 0.7; i++) { g.globalAlpha = rnd(0.08, 0.35); g.strokeStyle = shade(col, R() < 0.7 ? -0.35 : 0.25); g.lineWidth = rnd(0.5, 2); g.beginPath(); const t = off + rnd(a); if (dirX) { g.moveTo(0, t); g.bezierCurveTo(w * 0.3, t + rnd(-4, 4), w * 0.6, t + rnd(-4, 4), w, t + rnd(-3, 3)); } else { g.moveTo(t, 0); g.bezierCurveTo(t + rnd(-4, 4), h * 0.3, t + rnd(-4, 4), h * 0.6, t + rnd(-3, 3), h); } g.stroke(); }
      if (o.knots !== 0) for (let i = 0; i < (o.knots ?? 1); i++) { const x = rnd(w), y = rnd(h); for (let r = 6; r > 0; r--) { g.globalAlpha = 0.25; g.strokeStyle = shade(col, -0.5); g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y, r * (dirX ? 1.8 : 1), r * (dirX ? 1 : 1.8), 0, 0, 7); g.stroke(); } }
      g.globalAlpha = 0.6; g.strokeStyle = shade(col, -0.6); g.lineWidth = 2; if (n > 1) dirX ? g.strokeRect(-4, off, w + 8, a) : g.strokeRect(off, -4, a, h + 8); g.restore();
    } g.globalAlpha = 1; if (o.draw) o.draw(g, w, h); dirt(g, w, h, o.dirt ?? 0.15);
  };
}
export function text(g, s, x, y, size, col, o = {}) { g.font = `${o.w || 400} ${size}px ${o.f || '"Disli Tabela", sans-serif'}`; g.textAlign = o.a || 'center'; g.textBaseline = 'middle'; if (o.st) { g.strokeStyle = o.st; g.lineWidth = o.sw || size * 0.18; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); }

export function innerTiles(atlas) {
  const t = (m, me, ro, draw) => { atlas.add('in' + m, 96, 96, draw); INNER[m] = { r: atlas.r.get('in' + m), me, ro }; };
  const torn = (c, hi, lo) => (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { g.globalAlpha = rnd(0.1, 0.5); g.strokeStyle = R() < 0.5 ? hi : lo; g.lineWidth = rnd(1, 4); g.beginPath(); const x = rnd(w), y = rnd(h); g.moveTo(x, y); g.lineTo(x + rnd(-14, 14), y + rnd(-14, 14)); g.stroke(); } g.globalAlpha = 1; };
  t(M.WOOD, 0, 215, (g, w, h) => { g.fillStyle = '#e2b777'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.globalAlpha = rnd(0.2, 0.6); g.strokeStyle = ['#c08d4c', '#f6dca6', '#a8733a'][(R() * 3) | 0]; g.lineWidth = rnd(1, 3); const y = rnd(h); g.beginPath(); g.moveTo(rnd(w), y); g.lineTo(rnd(w), y + rnd(-5, 5)); g.stroke(); } g.globalAlpha = 1; });
  t(M.METAL, 235, 85, torn('#b9c0c8', '#f4f8fc', '#6d757e'));
  t(M.STEEL, 235, 100, torn('#8b929b', '#cfd6de', '#4a5058'));
  t(M.PLASTIC, 0, 120, torn('#e9e6de', '#ffffff', '#c9c4b8'));
  t(M.GLASS, 90, 20, torn('#bfe9e6', '#ffffff', '#6fb9bb'));
  t(M.RUBBER, 0, 200, torn('#2c2b2e', '#4a484d', '#151416'));
  t(M.FABRIC, 0, 250, torn('#e9d9bd', '#fff6e0', '#bda27a'));
  t(M.COPPER, 240, 80, torn('#d9793a', '#ffc08a', '#8a4318'));
  t(M.EWASTE, 40, 120, (g, w, h) => { g.fillStyle = '#1f7a4a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.strokeStyle = '#7fe0a0'; g.globalAlpha = 0.7; g.lineWidth = 1.5; let x = rnd(w), y = rnd(h); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { R() < 0.5 ? x += rnd(-24, 24) : y += rnd(-24, 24); g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1; for (let i = 0; i < 12; i++) { g.fillStyle = ['#15181c', '#d8b04a', '#c9ced4'][(R() * 3) | 0]; g.fillRect(rnd(w), rnd(h), rnd(4, 14), rnd(4, 9)); } });
  t(M.GOLD, 250, 55, torn('#ffcf3f', '#fff3b0', '#c98a10'));
  t(M.FOAM, 0, 250, (g, w, h) => { g.fillStyle = '#ffe28a'; g.fillRect(0, 0, w, h); noiseDots(g, w, h, 160, ['#f2c650', '#fff3c0', '#e0b040'], 1, 4, 0.6); });
  t(M.FOOD, 0, 90, torn('#e2553d', '#ff9a7a', '#a02a1e'));
  t(M.GOO, 30, 20, torn('#7dff5a', '#d8ffb0', '#2fae2a'));
}
