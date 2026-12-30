// Small standalone canvases: heat gauge and result chart.
import { PAL, rgba, TAU, CHAPTER_COLORS } from '../render/theme.js';
import { num } from '../i18n/index.js';

export function fit(canvas) {
  const r = canvas.getBoundingClientRect(); const d = Math.min(2, window.devicePixelRatio || 1); const w = Math.round(r.width * d); const h = Math.round(r.height * d);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const g = canvas.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return [g, r.width, r.height];
}
export function drawGauge(canvas, heat) {
  const [g, w, h] = fit(canvas); if (!w) return; const R = Math.min(w / 2, h) * 0.92; const cx = w / 2; const cy = h * 0.96; const A = (v) => Math.PI + (v / 120) * Math.PI;
  g.clearRect(0, 0, w, h); const face = g.createRadialGradient(cx, cy - R * 0.4, 4, cx, cy, R); face.addColorStop(0, '#E4D9C6'); face.addColorStop(1, '#B9AB95'); g.fillStyle = face; g.beginPath(); g.arc(cx, cy, R, Math.PI, 0); g.closePath(); g.fill(); g.strokeStyle = '#0a1013'; g.lineWidth = R * 0.05; g.stroke();
  for (const [a, b, c] of [[0, 70, '#5d6a5c'], [70, 100, '#c8742a'], [100, 120, '#c2323c']]) { g.strokeStyle = c; g.lineWidth = R * 0.1; g.beginPath(); g.arc(cx, cy, R * 0.86, A(a) + 0.012, A(b) - 0.012); g.stroke(); }
  g.strokeStyle = '#2a2620'; for (let v = 0; v <= 120; v += 5) { const big = v % 20 === 0; g.lineWidth = big ? 2 : 1; const a = A(v); g.beginPath(); g.moveTo(cx + Math.cos(a) * R * 0.79, cy + Math.sin(a) * R * 0.79); g.lineTo(cx + Math.cos(a) * R * (big ? 0.66 : 0.73), cy + Math.sin(a) * R * (big ? 0.66 : 0.73)); g.stroke(); }
  const a = A(Math.min(120, heat)); g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 4; g.shadowOffsetY = 2; g.strokeStyle = heat >= 100 ? '#c2323c' : '#1d1a16'; g.lineWidth = Math.max(2, R * 0.035); g.lineCap = 'round'; g.beginPath(); g.moveTo(cx - Math.cos(a) * R * 0.12, cy - Math.sin(a) * R * 0.12); g.lineTo(cx + Math.cos(a) * R * 0.78, cy + Math.sin(a) * R * 0.78); g.stroke(); g.restore();
  g.fillStyle = '#1d1a16'; g.beginPath(); g.arc(cx, cy, R * 0.1, 0, TAU); g.fill();
}
export function drawChart(canvas, run) {
  const [g, w, h] = fit(canvas); if (!w) return; const data = run.history; const max = Math.max(1, ...data); const pad = { l: 46, b: 20, t: 8 }; const iw = w - pad.l - 6; const ih = h - pad.b - pad.t; const bw = iw / Math.max(1, data.length); g.clearRect(0, 0, w, h);
  g.font = '500 12px "Barlow Condensed", sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle';
  for (const f of [0, 0.5, 1]) { const y = pad.t + ih * (1 - f); g.strokeStyle = 'rgba(154,175,176,.22)'; g.beginPath(); g.moveTo(pad.l, y); g.lineTo(w - 6, y); g.stroke(); g.fillStyle = PAL.muted; g.fillText(num(Math.round(max * f)), pad.l - 6, y); }
  data.forEach((v, i) => { const bh = Math.max(1.5, (v / max) * ih); g.fillStyle = PAL.power; g.fillRect(pad.l + i * bw + bw * 0.14, pad.t + ih - bh, bw * 0.72, bh); });
  for (const at of run.tierTurns) { const x = pad.l + at * bw; g.strokeStyle = rgba(CHAPTER_COLORS[0], 0.9); g.setLineDash([3, 3]); g.beginPath(); g.moveTo(x, pad.t); g.lineTo(x, pad.t + ih); g.stroke(); g.setLineDash([]); }
  g.fillStyle = PAL.muted; g.textAlign = 'center'; const every = Math.max(1, Math.ceil(data.length / 8)); for (let i = 0; i < data.length; i += every) g.fillText(String(i + 1), pad.l + (i + 0.5) * bw, h - 8);
}
