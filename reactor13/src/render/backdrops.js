// Six reactor-hall variants plus three ending scenes, painted in a 1600x900 space and scaled to cover.
import { PAL, CHAPTER_COLORS, TAU, fxRandom, mix, rgba } from './theme.js';
import { addGrain, bolt, cylinder, glow, pipe, plate } from './materials.js';

const W = 1600; const H = 900; const FLOOR = 690;
const HALL = [
  { wall: '#141B20', floor: '#0F1518', lamp: '#E2934E', lampA: 0.5 },
  { wall: '#15252A', floor: '#0F1D20', lamp: '#7FD6B4', lampA: 0.6 },
  { wall: '#231D1B', floor: '#17120F', lamp: '#F0803C', lampA: 0.9 },
  { wall: '#1A1B2B', floor: '#11121E', lamp: '#9C8CFF', lampA: 0.7 },
  { wall: '#13202F', floor: '#0D1622', lamp: '#5E9BFF', lampA: 0.8 },
  { wall: '#1C2C36', floor: '#142029', lamp: '#8FE3FF', lampA: 1 },
];
function hall(g, { wall, floor }) {
  let gr = g.createLinearGradient(0, 0, 0, FLOOR); gr.addColorStop(0, mix(wall, '#000000', 0.55)); gr.addColorStop(0.6, wall); gr.addColorStop(1, mix(wall, '#000000', 0.25));
  g.fillStyle = gr; g.fillRect(0, 0, W, FLOOR);
  for (let x = -20; x < W; x += 180) { plate(g, x + 6, 96, 168, 250, 6, mix(wall, '#7f979b', 0.1)); plate(g, x + 6, 356, 168, 320, 6, mix(wall, '#7f979b', 0.06)); for (const [bx, by] of [[18, 110], [162, 110], [18, 332], [162, 332], [18, 370], [162, 370]]) bolt(g, x + bx, by, 3.4, x + by, mix(wall, '#9fb1b4', 0.35)); }
  gr = g.createLinearGradient(0, FLOOR, 0, H); gr.addColorStop(0, mix(floor, '#ffffff', 0.09)); gr.addColorStop(0.12, floor); gr.addColorStop(1, mix(floor, '#000000', 0.5));
  g.fillStyle = gr; g.fillRect(0, FLOOR, W, H - FLOOR);
  g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2;
  for (let i = -14; i <= 14; i += 1) { g.beginPath(); g.moveTo(800 + i * 66, FLOOR); g.lineTo(800 + i * 190, H); g.stroke(); }
  for (const y of [712, 742, 786, 850]) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  // roof truss
  g.strokeStyle = mix(wall, '#000000', 0.45); g.lineWidth = 12; g.beginPath(); g.moveTo(0, 30); g.lineTo(W, 30); g.moveTo(0, 84); g.lineTo(W, 84); g.stroke();
  g.lineWidth = 6; g.beginPath(); for (let x = 0; x < W; x += 80) { g.moveTo(x, 84); g.lineTo(x + 40, 30); g.lineTo(x + 80, 84); } g.stroke();
}
function lamps(g, color, a, xs) {
  for (const x of xs) {
    plate(g, x - 34, 84, 68, 16, 5, '#2c383c'); g.fillStyle = rgba(color, 0.9 * a); g.fillRect(x - 26, 98, 52, 5);
    const c = g.createLinearGradient(0, 100, 0, 640); c.addColorStop(0, rgba(color, 0.2 * a)); c.addColorStop(1, rgba(color, 0));
    g.fillStyle = c; g.beginPath(); g.moveTo(x - 28, 102); g.lineTo(x + 28, 102); g.lineTo(x + 190, 680); g.lineTo(x - 190, 680); g.fill(); glow(g, x, 102, 90, color, 0.7 * a);
  }
}
function windowFrame(g, x, y, w, h, panes, paint) {
  g.save(); g.beginPath(); g.roundRect(x, y, w, h, 8); g.clip(); paint(g); g.restore();
  g.strokeStyle = '#0c1216'; g.lineWidth = 16; g.beginPath(); g.roundRect(x, y, w, h, 8); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 2; g.stroke();
  g.strokeStyle = '#0f171b'; g.lineWidth = 9; g.beginPath(); for (let i = 1; i < panes; i += 1) { g.moveTo(x + (w * i) / panes, y); g.lineTo(x + (w * i) / panes, y + h); } g.stroke();
}
function skyline(g, x, w, base, r, tone, lit, maxH) {
  for (let px = x; px < x + w;) {
    const bw = 22 + r() * 46; const bh = maxH * (0.3 + r() * 0.7); g.fillStyle = tone; g.fillRect(px, base - bh, bw, bh);
    if (lit) for (let wy = base - bh + 8; wy < base - 6; wy += 11) for (let wx = px + 5; wx < px + bw - 6; wx += 9) if (r() < lit) { g.fillStyle = r() < 0.8 ? 'rgba(255,205,130,.85)' : 'rgba(150,215,255,.8)'; g.fillRect(wx, wy, 4, 5); }
    px += bw + r() * 8;
  }
}
function stars(g, x, y, w, h, n, r) { for (let i = 0; i < n; i += 1) { g.fillStyle = `rgba(225,238,255,${0.2 + r() * 0.7})`; const s = r() < 0.92 ? 1.4 : 2.6; g.fillRect(x + r() * w, y + r() * h, s, s); } }

const FEATURES = [
  // 1: failed facility. Broken clerestory, hanging cables, tarped crates, one emergency lamp row.
  (g, r) => {
    windowFrame(g, 60, 130, 480, 170, 6, (c) => { const s = c.createLinearGradient(0, 130, 0, 300); s.addColorStop(0, '#0b1016'); s.addColorStop(1, '#1d2328'); c.fillStyle = s; c.fillRect(60, 130, 480, 170); skyline(c, 60, 480, 300, r, '#0a0e12', 0, 90); });
    g.strokeStyle = '#0a0e11'; g.lineWidth = 5; for (const [x, d, l] of [[620, 60, 250], [1010, -80, 320], [1080, 40, 210], [1290, 70, 300]]) { g.beginPath(); g.moveTo(x, 84); g.quadraticCurveTo(x + d, l * 0.8, x + d * 0.3, 84 + l); g.stroke(); }
    for (const [x, w, h] of [[90, 170, 110], [250, 120, 78], [1330, 190, 128]]) { plate(g, x, FLOOR + 20 - h, w, h, 4, '#2b2a26'); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 3; g.strokeRect(x + 12, FLOOR + 32 - h, w - 24, h - 24); }
  },
  // 2: coolant hall. Insulated mains, frost, tanks.
  (g) => {
    for (const [y, w, c] of [[170, 34, '#54766f'], [226, 22, '#6d8a7d'], [270, 16, '#4d6468']]) pipe(g, (p) => { p.moveTo(-20, y); p.lineTo(420, y); p.quadraticCurveTo(470, y, 470, y + 60); p.lineTo(470, 560); p.moveTo(W + 20, y); p.lineTo(1180, y); p.quadraticCurveTo(1130, y, 1130, y + 60); p.lineTo(1130, 560); }, w, c, { flanges: [[200, y, Math.PI / 2], [1400, y, Math.PI / 2]] });
    for (const x of [60, 190, 1290, 1420]) { cylinder(g, x, 360, 108, 340, '#3f5d5c', 3, '#8fb0a6'); g.fillStyle = 'rgba(190,240,225,.16)'; g.beginPath(); g.roundRect(x + 4, 560, 100, 136, 8); g.fill(); g.fillStyle = 'rgba(127,214,180,.75)'; g.fillRect(x + 48, 420, 10, 90); }
  },
  // 3: industrial belt. Furnace mouths, gantry crane.
  (g) => {
    for (const x of [70, 300, 1200, 1430]) { plate(g, x, 380, 150, 320, 8, '#3a2d27'); const f = g.createRadialGradient(x + 75, 590, 6, x + 75, 590, 80); f.addColorStop(0, '#ffe2a0'); f.addColorStop(0.35, '#ff9a3f'); f.addColorStop(1, '#4a1608'); g.fillStyle = f; g.beginPath(); g.roundRect(x + 22, 520, 106, 140, [53, 53, 4, 4]); g.fill(); g.strokeStyle = '#1b100b'; g.lineWidth = 8; for (let i = 1; i < 4; i += 1) { g.beginPath(); g.moveTo(x + 22 + i * 26, 522); g.lineTo(x + 22 + i * 26, 660); g.stroke(); } glow(g, x + 75, 600, 210, '#F0803C', 0.75); }
    plate(g, 0, 176, W, 40, 3, '#5a4426'); g.fillStyle = 'rgba(0,0,0,.45)'; for (let x = 0; x < W; x += 60) { g.beginPath(); g.moveTo(x, 216); g.lineTo(x + 24, 216); g.lineTo(x + 48, 176); g.lineTo(x + 24, 176); g.fill(); }
    g.strokeStyle = '#1a1412'; g.lineWidth = 5; g.beginPath(); g.moveTo(480, 216); g.lineTo(480, 330); g.stroke(); g.lineWidth = 8; g.beginPath(); g.arc(480, 350, 20, -1.4, 2.6); g.stroke();
  },
  // 4: signals room. Monitor walls and dishes beyond the glass.
  (g, r) => {
    windowFrame(g, 470, 120, 660, 210, 5, (c) => { const s = c.createLinearGradient(0, 120, 0, 330); s.addColorStop(0, '#0c0b1c'); s.addColorStop(1, '#2b2554'); c.fillStyle = s; c.fillRect(470, 120, 660, 210); stars(c, 470, 120, 660, 130, 90, r); c.strokeStyle = '#0b0a17'; c.fillStyle = '#0b0a17'; c.lineWidth = 5; for (const x of [540, 660, 960, 1070]) { c.beginPath(); c.ellipse(x, 268, 40, 14, -0.5, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x, 270); c.lineTo(x, 330); c.moveTo(x, 268); c.lineTo(x + 18, 236); c.stroke(); } });
    for (const x0 of [40, 1190]) for (let i = 0; i < 9; i += 1) { const x = x0 + (i % 3) * 124; const y = 250 + Math.floor(i / 3) * 118; plate(g, x, y, 114, 106, 9, '#25263a'); g.fillStyle = '#0a0b16'; g.beginPath(); g.roundRect(x + 9, y + 9, 96, 76, 10); g.fill(); g.strokeStyle = rgba('#9C8CFF', 0.35 + r() * 0.5); g.lineWidth = 2; g.beginPath(); const f = 1 + Math.floor(r() * 5); for (let k = 0; k <= 40; k += 1) g[k ? 'lineTo' : 'moveTo'](x + 14 + k * 2.15, y + 47 + Math.sin(k * 0.16 * f) * (8 + r() * 18)); g.stroke(); }
  },
  // 5: night grid. Panoramic glass over a lit city.
  (g, r) => {
    windowFrame(g, 30, 116, 1540, 330, 9, (c) => { const s = c.createLinearGradient(0, 116, 0, 446); s.addColorStop(0, '#060d1c'); s.addColorStop(0.7, '#14305a'); s.addColorStop(1, '#2b5a86'); c.fillStyle = s; c.fillRect(30, 116, 1540, 330); stars(c, 30, 116, 1540, 150, 170, r); c.strokeStyle = 'rgba(180,215,255,.55)'; c.lineWidth = 2; c.beginPath(); c.arc(800, 900, 760, Math.PI * 1.18, Math.PI * 1.82); c.stroke(); skyline(c, 30, 1540, 446, r, '#0c1a30', 0, 170); skyline(c, 30, 1540, 446, r, '#081222', 0.42, 110); });
    for (const x of [70, 210, 1270, 1410]) { plate(g, x, 500, 120, 200, 8, '#22344a'); g.fillStyle = '#081019'; g.fillRect(x + 14, 516, 92, 50); for (let i = 0; i < 12; i += 1) { g.fillStyle = r() < 0.7 ? '#5E9BFF' : '#54E4D3'; g.fillRect(x + 18 + (i % 6) * 15, 590 + Math.floor(i / 6) * 18, 9, 6); } }
  },
  // 6: horizon. Open aperture to a luminous sky.
  (g, r) => {
    g.save(); g.beginPath(); g.arc(800, 430, 540, Math.PI, 0); g.lineTo(1340, FLOOR); g.lineTo(260, FLOOR); g.closePath(); g.clip();
    const s = g.createLinearGradient(0, 0, 0, FLOOR); s.addColorStop(0, '#0b1a35'); s.addColorStop(0.45, '#245a8f'); s.addColorStop(0.8, '#86c9e6'); s.addColorStop(1, '#ffe3b8'); g.fillStyle = s; g.fillRect(0, 0, W, FLOOR); stars(g, 260, 0, 1080, 260, 150, r);
    g.strokeStyle = 'rgba(210,240,255,.35)'; g.lineWidth = 2; for (const q of [90, 150, 230, 330]) { g.beginPath(); g.arc(800, 250, q, 0, TAU); g.stroke(); }
    g.fillStyle = '#3a5f78'; g.beginPath(); g.moveTo(260, 600); for (let x = 260; x <= 1340; x += 60) g.lineTo(x, 600 - r() * 70); g.lineTo(1340, FLOOR); g.lineTo(260, FLOOR); g.fill(); skyline(g, 260, 1080, FLOOR, r, '#183247', 0.4, 64); g.restore();
    g.strokeStyle = '#26363f'; g.lineWidth = 34; g.beginPath(); g.arc(800, 430, 556, Math.PI, 0); g.lineTo(1356, FLOOR); g.moveTo(244, 430); g.lineTo(244, FLOOR); g.stroke(); g.strokeStyle = 'rgba(143,227,255,.6)'; g.lineWidth = 3; g.beginPath(); g.arc(800, 430, 538, Math.PI, 0); g.stroke();
    for (let i = 0; i <= 14; i += 1) { const a = Math.PI + (i / 14) * Math.PI; bolt(g, 800 + Math.cos(a) * 556, 430 + Math.sin(a) * 556, 6, a, '#62757c'); }
  },
];
function finish(g, dark) {
  const v = g.createRadialGradient(800, 430, 300, 800, 450, 1000); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(3,6,9,${dark})`); g.fillStyle = v; g.fillRect(0, 0, W, H); addGrain(g, 0, 0, W, H, 0.8);
}
/** Paints chapter hall into ctx covering w x h. */
export function paintHall(ctx, chapter, w, h) {
  const k = Math.max(w / W, h / H); const def = HALL[chapter - 1];
  ctx.save(); ctx.translate((w - W * k) / 2, (h - H * k) / 2); ctx.scale(k, k);
  hall(ctx, def); FEATURES[chapter - 1](ctx, fxRandom(chapter * 97)); lamps(ctx, def.lamp, def.lampA, chapter === 1 ? [1180] : [170, 560, 1040, 1430]);
  glow(ctx, 800, 700, 520, CHAPTER_COLORS[chapter - 1], 0.35); finish(ctx, 0.78); ctx.restore();
}

/* ---------- endings ---------- */
const ENDING = {
  grid(g, r) {
    const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#0a1424'); s.addColorStop(0.6, '#27405a'); s.addColorStop(1, '#c98a4c'); g.fillStyle = s; g.fillRect(0, 0, W, H); stars(g, 0, 0, W, 360, 240, r);
    skyline(g, 0, W, 640, r, '#14263a', 0.12, 210); skyline(g, 0, W, 700, r, '#0d1a29', 0.5, 190);
    g.fillStyle = '#091019'; g.beginPath(); g.moveTo(0, 700); g.quadraticCurveTo(800, 610, W, 700); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    g.strokeStyle = 'rgba(255,196,120,.85)'; g.lineWidth = 3; for (let i = 0; i < 6; i += 1) { const x = 150 + i * 260; g.beginPath(); g.moveTo(800, 836); g.quadraticCurveTo((800 + x) / 2, 700, x, 678); g.stroke(); glow(g, x, 676, 70, '#FFC478', 1); }
    glow(g, 800, 836, 230, '#FFB84A', 1.3); g.fillStyle = '#1c2a33'; g.beginPath(); g.arc(800, 852, 78, Math.PI, 0); g.fill(); g.fillStyle = '#FFE0A6'; g.beginPath(); g.arc(800, 852, 34, Math.PI, 0); g.fill();
  },
  signal(g, r) {
    const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#04060f'); s.addColorStop(0.7, '#161a3e'); s.addColorStop(1, '#3a2d63'); g.fillStyle = s; g.fillRect(0, 0, W, H); stars(g, 0, 0, W, 700, 520, r);
    g.save(); g.translate(1130, 210); g.rotate(-0.35); for (const [q, w] of [[60, 5], [104, 4], [158, 3]]) { g.strokeStyle = rgba('#BFB4FF', 0.8 - q / 260); g.lineWidth = w; g.beginPath(); g.ellipse(0, 0, q * 1.5, q * 0.62, 0, 0.3, TAU - 0.4); g.stroke(); } g.restore(); glow(g, 1130, 210, 190, '#CFC6FF', 1.4); g.fillStyle = '#fff'; g.beginPath(); g.arc(1130, 210, 7, 0, TAU); g.fill();
    const b = g.createLinearGradient(470, 780, 1130, 210); b.addColorStop(0, 'rgba(173,161,255,.95)'); b.addColorStop(1, 'rgba(173,161,255,.05)'); g.fillStyle = b; g.beginPath(); g.moveTo(452, 780); g.lineTo(1124, 206); g.lineTo(1136, 214); g.lineTo(492, 780); g.fill();
    g.fillStyle = '#070812'; g.beginPath(); g.moveTo(0, 790); for (let x = 0; x <= W; x += 80) g.lineTo(x, 780 - r() * 36); g.lineTo(W, H); g.lineTo(0, H); g.fill(); g.strokeStyle = '#070812'; g.lineWidth = 14; g.beginPath(); g.arc(470, 742, 86, 0.05, Math.PI - 0.9); g.stroke(); g.beginPath(); g.moveTo(470, 800); g.lineTo(470, 826); g.stroke(); glow(g, 472, 780, 150, '#ADA1FF', 1.2);
  },
  dawn(g, r) {
    hall(g, HALL[0]); g.save(); g.beginPath(); g.moveTo(560, FLOOR); g.lineTo(560, 220); g.lineTo(1040, 220); g.lineTo(1040, FLOOR); g.closePath(); g.clip();
    const s = g.createLinearGradient(0, 200, 0, FLOOR); s.addColorStop(0, '#8fb7cc'); s.addColorStop(0.55, '#ffdca8'); s.addColorStop(1, '#ffb066'); g.fillStyle = s; g.fillRect(560, 200, 480, 500); g.fillStyle = '#fff6df'; g.beginPath(); g.arc(800, 540, 44, 0, TAU); g.fill(); glow(g, 800, 540, 260, '#FFE9C0', 1.6);
    g.fillStyle = '#6d7f78'; g.beginPath(); g.moveTo(560, 610); for (let x = 560; x <= 1040; x += 40) g.lineTo(x, 606 - r() * 40); g.lineTo(1040, 700); g.lineTo(560, 700); g.fill(); skyline(g, 560, 480, FLOOR, r, '#43524f', 0.1, 50); g.restore();
    for (const x of [460, 1040]) plate(g, x, 200, 100, FLOOR - 200, 4, '#2b3a40');
    const beam = g.createLinearGradient(0, FLOOR, 0, H); beam.addColorStop(0, 'rgba(255,220,168,.75)'); beam.addColorStop(1, 'rgba(255,200,130,.08)'); g.fillStyle = beam; g.beginPath(); g.moveTo(560, FLOOR); g.lineTo(1040, FLOOR); g.lineTo(1320, H); g.lineTo(280, H); g.fill();
    g.strokeStyle = '#0e1418'; g.lineWidth = 20; g.beginPath(); g.arc(250, 560, 130, 0, TAU); g.stroke(); g.lineWidth = 12; g.beginPath(); g.arc(250, 560, 88, 0, TAU); g.stroke(); g.fillStyle = '#0e1418'; g.beginPath(); g.arc(250, 560, 40, 0, TAU); g.fill();
    g.fillStyle = '#0c1114'; g.beginPath(); g.arc(836, 588, 13, 0, TAU); g.fill(); g.beginPath(); g.roundRect(822, 602, 28, 54, 9); g.fill(); g.fillRect(824, 650, 10, 46); g.fillRect(838, 650, 10, 46);
  },
};
export function paintEnding(ctx, id, w, h) {
  const k = Math.max(w / W, h / H); ctx.save(); ctx.translate((w - W * k) / 2, (h - H * k) / 2); ctx.scale(k, k); ENDING[id](ctx, fxRandom(31)); finish(ctx, 0.55); ctx.restore();
}
export { PAL };
