// core/ArtEnemiesExt2.js — procedural sprites for Episodes 5–7 (Phase 07): Çok Şeker Patisserie (DES),
// Ekşimaya (PIZ), Fazla Yeşil (VEG) — 27 enemies + 3 bosses. Own silhouettes per enemy (not recolors).
// Signature: (g, f, v) inside a w×h box (ENEMY_DB size); f = animation frame 0..3, v = state variant
// ('w' windup / 'c' charge, 'x' hidden mimic, 'p2' / 'p3' boss phases).
export function registerExt2(E, H) {
  const { rr, fs, ell, dot, line, shadow, OUT } = H;
  const b = f => f % 2;
  const eyes = (g, x, y, sp, angry, col = '#fff') => {
    [x - sp, x + sp].forEach(ex => { ell(g, ex, y, 2.4, 2.6); fs(g, col, OUT, 0.8); dot(g, ex + 0.4, y + 0.4, 1.1, OUT); });
    if (angry) { line(g, x - sp - 2.5, y - 3.5, x - sp + 2, y - 2, OUT, 1.2); line(g, x + sp + 2.5, y - 3.5, x + sp - 2, y - 2, OUT, 1.2); }
  };
  const legs = (g, x, y, f, col = '#3b2a20', sp = 4) => { line(g, x - sp, y, x - sp - (f % 2 ? 1 : -1), y + 4, col, 2); line(g, x + sp, y, x + sp + (f % 2 ? 1 : -1), y + 4, col, 2); };
  const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
  const sprinkles = (g, x, y, w, h, n, seed) => { const C = ['#ff6fa8', '#7fd0ff', '#ffe16a', '#9be37a', '#fff']; for (let i = 0; i < n; i++) { const px = x + ((i * 37 + seed * 11) % 100) / 100 * w, py = y + ((i * 53 + seed * 7) % 100) / 100 * h; rr(g, px, py, 2.4, 1, 0.5); fs(g, C[(i + seed) % 5], null); } };

  /* ===================== DES — Çok Şeker Patisserie ===================== */
  E.JLY = (g, f, v) => { // jelly jester: wobbly jelly cube with jester hat
    const sq = v === 'w' ? 2 : b(f);
    shadow(g, 11, 23, 8, 2);
    rr(g, 3, 9 + sq, 16, 13 - sq, 4); fs(g, 'rgba(120,220,150,.92)'); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(6, 11 + sq, 3, 6);
    poly(g, [[4, 10 + sq], [1, 2 + sq], [11, 8 + sq]]); fs(g, '#e5533d'); poly(g, [[18, 10 + sq], [21, 2 + sq], [11, 8 + sq]]); fs(g, '#8a5ad8');
    dot(g, 1, 2 + sq, 1.6, '#ffd166'); dot(g, 21, 2 + sq, 1.6, '#ffd166'); eyes(g, 11, 15 + sq, 2.8, true);
  };
  E.CGR = (g, f) => { // candy gremlin: wrapped candy with twisted ends
    shadow(g, 8, 17, 6, 1.6);
    poly(g, [[1, 6 - b(f)], [4, 9], [1, 12 + b(f)]]); fs(g, '#ff9ec7'); poly(g, [[15, 6 + b(f)], [12, 9], [15, 12 - b(f)]]); fs(g, '#ff9ec7');
    ell(g, 8, 9, 5, 5); fs(g, '#ff5a8a'); line(g, 5, 6, 10, 13, '#fff', 1.2); eyes(g, 8, 9, 1.8, true); line(g, 6, 13, 10, 13, OUT, 1);
  };
  E.MAC = (g, f, v) => { // macaron bomber: stacked macaron with fuse
    shadow(g, 11, 23, 9, 2); legs(g, 11, 19, f, '#6a3a4a');
    rr(g, 2, 12, 18, 7, 3.5); fs(g, '#ff9ec7'); rr(g, 3, 9, 16, 4, 2); fs(g, '#fff3e6'); rr(g, 2, 3 + b(f), 18, 7, 3.5); fs(g, '#ff9ec7');
    line(g, 11, 3 + b(f), 14, -1, '#6a4a2a', 1.4); dot(g, 14.5, -1.5, v === 'w' ? 2.4 : 1.4, v === 'w' ? '#ffd23f' : '#ff7a3a');
    eyes(g, 11, 15, 2.6, true);
  };
  E.DNT = (g, f) => { // donut roller: rolling glazed donut
    shadow(g, 12, 21, 9, 2);
    g.save(); g.translate(12, 11); g.rotate(f * 0.7);
    ell(g, 0, 0, 10, 10); fs(g, '#d9a066'); ell(g, 0, 0, 8.5, 8.5); fs(g, '#ff7fb5', null); ell(g, 0, 0, 3, 3); fs(g, '#5a3420');
    for (let i = 0; i < 7; i++) { const a = i * 0.9; rr(g, Math.cos(a) * 6 - 1, Math.sin(a) * 6, 2.2, 1, 0.5); fs(g, ['#fff', '#7fd0ff', '#ffe16a'][i % 3], null); }
    g.restore(); eyes(g, 12, 6, 3, true);
  };
  E.CHD = (g, f, v) => { // chocolate dripper: melting chocolate bar
    shadow(g, 12, 25, 9, 2);
    rr(g, 4, 4 + b(f), 16, 16, 3); fs(g, '#6b3a1f'); line(g, 4, 10 + b(f), 20, 10 + b(f), '#4a2412', 1); line(g, 12, 4 + b(f), 12, 20, '#4a2412', 1);
    [6, 11, 17].forEach((x, i) => { rr(g, x - 1.5, 18, 3, 4 + ((i + f) % 3) * 1.5, 1.5); fs(g, '#5a3420', null); });
    eyes(g, 12, 13 + b(f), 3, true, v === 'w' ? '#ffd166' : '#fff'); dot(g, 12, 2 + b(f), 1.6, '#f6e7c8');
  };
  E.CUP = (g, f, v) => { // cupcake crab: cupcake shell with claws
    const up = v === 'w' ? -4 : 0;
    shadow(g, 13, 27, 11, 2.2); legs(g, 13, 22, f, '#c0392b', 7); legs(g, 13, 22, f + 1, '#c0392b', 4);
    poly(g, [[6, 13], [20, 13], [18, 23], [8, 23]]); fs(g, '#f4d58a'); for (let i = 0; i < 4; i++) line(g, 8.5 + i * 3, 14, 9.5 + i * 2.5, 22, '#d9b05a', 1);
    g.beginPath(); g.ellipse(13, 13, 9, 7 + b(f), 0, Math.PI, 0); g.closePath(); fs(g, '#ffb3d1'); dot(g, 13, 4 - b(f), 2, '#e2324a');
    eyes(g, 13, 10, 3, true);
    [-1, 1].forEach(s => { ell(g, 13 + s * 11, 14 + up, 3.5, 3); fs(g, '#e5533d'); line(g, 13 + s * 11, 12 + up, 13 + s * 13, 10 + up, OUT, 1); });
  };
  E.SGC = (g, f) => { // sugarcube golem: stacked sugar cubes
    shadow(g, 20, 33, 16, 3);
    rr(g, 6, 14 + b(f), 28, 16, 3); fs(g, '#fffdf8'); rr(g, 11, 2 + b(f), 18, 13, 3); fs(g, '#f6f1ff');
    rr(g, 0, 16 + b(f), 7, 9, 2); fs(g, '#fffdf8'); rr(g, 33, 16 + b(f), 7, 9, 2); fs(g, '#fffdf8');
    g.fillStyle = 'rgba(200,200,230,.6)'; for (let i = 0; i < 10; i++) g.fillRect(8 + (i * 7) % 24, 17 + Math.floor(i / 4) * 4 + b(f), 1.5, 1.5);
    eyes(g, 20, 8 + b(f), 4, true, '#bfe9ff'); line(g, 15, 23 + b(f), 25, 23 + b(f), OUT, 1.4);
  };
  E.PDU = (g, f, v) => { // pastry duelist: croissant fencer with piping-bag rapier
    shadow(g, 18, 41, 13, 3); legs(g, 18, 34, f, '#3a2414', 6);
    rr(g, 9, 17, 18, 18, 5); fs(g, '#f4f1ea'); g.fillStyle = '#e06aa8'; g.fillRect(9, 26, 18, 3);
    g.beginPath(); g.moveTo(5, 14 + b(f)); g.quadraticCurveTo(18, -2 + b(f), 31, 14 + b(f)); g.quadraticCurveTo(18, 8 + b(f), 5, 14 + b(f)); fs(g, '#e0a23a');
    [10, 15, 21, 26].forEach(x => line(g, x, 6 + b(f), x + 1, 12 + b(f), '#a8692a', 1));
    eyes(g, 18, 18, 3, true, v === 'w' || v === 'c' ? '#ffb38a' : '#fff');
    g.save(); g.translate(27, 24); g.rotate(v === 'w' || v === 'c' ? -0.2 : -0.9); line(g, 0, 0, 18, 0, '#e0e6ee', 1.6); rr(g, -2, -3, 5, 6, 1.5); fs(g, '#ff9ec7'); g.restore();
  };
  E.CCR = (g, f, v) => { // caramel crusher: caramel cauldron giant
    shadow(g, 23, 45, 18, 3.5); legs(g, 23, 38, f, '#5a3420', 9);
    rr(g, 5, 16, 36, 24, 9); fs(g, '#8a4b2a'); rr(g, 3, 13, 40, 7, 3); fs(g, '#5a3420');
    g.beginPath(); g.ellipse(23, 14, 17, 5, 0, 0, Math.PI * 2); fs(g, v === 'w' ? '#ffb347' : '#d89a3a');
    [12, 22, 32].forEach((x, i) => { rr(g, x - 2, 14, 4, 5 + ((i + f) % 3) * 2, 2); fs(g, '#d89a3a', null); });
    eyes(g, 23, 26, 6, true, '#ffd23f'); rr(g, 15, 32, 16, 3, 1.5); fs(g, '#3a1a10', null);
    rr(g, -1, 20, 7, 10, 3); fs(g, '#8a4b2a'); rr(g, 40, 20, 7, 10, 3); fs(g, '#8a4b2a');
  };

  /* ===================== PIZ — Ekşimaya ===================== */
  E.PEP = (g, f, v) => { // pepperoni piranha: sausage slice with big teeth
    const open = v === 'w' ? 3 : b(f);
    shadow(g, 11, 23, 8, 2); legs(g, 11, 19, f, '#6a2a1a');
    ell(g, 11, 12, 10, 9); fs(g, '#c0392b'); dot(g, 6, 8, 1.4, '#e8806a'); dot(g, 15, 15, 1.2, '#e8806a'); dot(g, 14, 7, 1, '#e8806a');
    poly(g, [[3, 14], [19, 14], [17, 17 + open], [5, 17 + open]]); fs(g, '#3a1010');
    for (let i = 0; i < 4; i++) { poly(g, [[5 + i * 3.6, 14], [6.8 + i * 3.6, 16.5], [8.6 + i * 3.6, 14]]); fs(g, '#fff', null); }
    eyes(g, 11, 9, 3, true, '#ffd166');
  };
  E.BAS = (g, f) => { // basilisk leaf: basil leaf snake
    shadow(g, 8, 17, 6, 1.6);
    g.save(); g.translate(8, 9); g.rotate(Math.sin(f * 1.4) * 0.25);
    g.beginPath(); g.moveTo(-7, 2); g.quadraticCurveTo(0, -9, 7, 0); g.quadraticCurveTo(0, 8, -7, 2); fs(g, '#4fae3a'); line(g, -6, 2, 6, 0, '#2f7a22', 1);
    g.restore(); eyes(g, 9, 7, 1.8, true); line(g, 1, 11, -1, 14 + b(f), '#2f7a22', 1.2);
  };
  E.SLC = (g, f, v) => { // slice shruken: pizza slice ninja star thrower
    shadow(g, 11, 25, 8, 2); legs(g, 11, 21, f, '#2b2f3a');
    poly(g, [[3, 4 + b(f)], [19, 4 + b(f)], [11, 22]]); fs(g, '#f2c14e'); rr(g, 2, 2 + b(f), 18, 4, 2); fs(g, '#c8862a');
    dot(g, 8, 9 + b(f), 1.6, '#c0392b'); dot(g, 13, 12, 1.6, '#c0392b'); g.fillStyle = '#2b2f3a'; g.fillRect(4, 7 + b(f), 14, 3);
    eyes(g, 11, 8.5 + b(f), 2.4, true);
    if (v === 'w') { g.save(); g.translate(20, 12); g.rotate(f); poly(g, [[0, -4], [1, -1], [4, 0], [1, 1], [0, 4], [-1, 1], [-4, 0], [-1, -1]]); fs(g, '#e0e6ee'); g.restore(); }
  };
  E.DGH = (g, f, v) => { // dough dodger: dough ball (hidden) that sprouts arms
    shadow(g, 11, 21, 8, 2);
    g.beginPath(); g.moveTo(2, 16); g.quadraticCurveTo(1, 5, 11, 4 + (v === 'x' ? 0 : b(f))); g.quadraticCurveTo(21, 5, 20, 16); g.quadraticCurveTo(11, 20, 2, 16); fs(g, '#f6e3c0');
    g.fillStyle = 'rgba(255,255,255,.6)'; ell(g, 7, 8, 2.5, 1.4); g.fill(); dot(g, 14, 13, 0.8, '#d9b98a'); dot(g, 6, 14, 0.8, '#d9b98a');
    if (v !== 'x') { eyes(g, 11, 11, 2.6, true, '#ff6b5a'); line(g, 2, 12, -1, 8 - b(f), '#e8cfa0', 2.2); line(g, 20, 12, 23, 8 + b(f), '#e8cfa0', 2.2); }
  };
  E.OLV = (g, f) => { // olive gremlin: black olive with pimento crest
    shadow(g, 11, 23, 7, 2); legs(g, 11, 18, f, '#1f2a1a');
    ell(g, 11, 11 + b(f), 8, 9); fs(g, '#2f3a2a'); ell(g, 11, 4 + b(f), 3, 2.4); fs(g, '#e5533d');
    g.fillStyle = 'rgba(255,255,255,.35)'; ell(g, 7, 8 + b(f), 1.6, 3); g.fill(); eyes(g, 11, 12 + b(f), 2.6, true, '#d8f0a0');
  };
  E.CHS = (g, f, v) => { // cheese stretch: melting mozzarella with long arms
    const reach = v === 'w' ? 5 : 0;
    shadow(g, 13, 27, 11, 2.2); legs(g, 13, 22, f, '#c8a040', 5);
    g.beginPath(); g.moveTo(5, 22); g.quadraticCurveTo(3, 6 - b(f), 13, 5 - b(f)); g.quadraticCurveTo(23, 6 - b(f), 21, 22); g.closePath(); fs(g, '#fff1b8');
    line(g, 5, 14, -1 - reach, 10 + b(f), '#fff1b8', 3.4); line(g, 21, 14, 27 + reach, 10 - b(f), '#fff1b8', 3.4);
    line(g, 5, 14, -1 - reach, 10 + b(f), 'rgba(200,160,60,.6)', 1); line(g, 21, 14, 27 + reach, 10 - b(f), 'rgba(200,160,60,.6)', 1);
    eyes(g, 13, 12, 3, true); rr(g, 9, 17, 8, 2.5, 1); fs(g, '#c8862a', null);
  };
  E.ANC = (g, f, v) => { // anchovy assassin: hooded silver fish
    shadow(g, 11, 23, 8, 2); legs(g, 11, 18, f, '#2b2f3a');
    g.beginPath(); g.moveTo(1, 12); g.quadraticCurveTo(11, 2 + b(f), 19, 10); g.lineTo(23, 6); g.lineTo(22, 16); g.lineTo(19, 13); g.quadraticCurveTo(11, 21, 1, 12); fs(g, '#a9b8c8');
    line(g, 4, 12, 18, 11, '#6a7a8c', 1); g.beginPath(); g.moveTo(1, 12); g.quadraticCurveTo(5, 2 + b(f), 11, 5); g.lineTo(9, 13); g.closePath(); fs(g, '#2b2f3a');
    eyes(g, 6, 10, 0.1, true, v === 'w' ? '#ff6b5a' : '#ffd166');
  };
  E.PZK = (g, f, v) => { // pizzacutter knight: armored with cutter wheel
    shadow(g, 18, 41, 13, 3); legs(g, 18, 34, f, '#3a3f4a', 6);
    rr(g, 8, 15, 20, 20, 5); fs(g, '#9aa3ad'); g.fillStyle = '#c0392b'; g.fillRect(8, 23, 20, 3);
    rr(g, 10, 2 + b(f), 16, 14, 5); fs(g, '#c6ccd3'); g.fillStyle = '#2b2f3a'; g.fillRect(12, 8 + b(f), 12, 3); eyes(g, 18, 9.5 + b(f), 3, true, '#ffd23f');
    poly(g, [[18, 2 + b(f)], [15, -3 + b(f)], [21, -3 + b(f)]]); fs(g, '#e5533d');
    g.save(); g.translate(31, 24); g.rotate(v === 'c' ? f * 1.2 : 0); ell(g, 0, 0, 6.5, 6.5); fs(g, '#e0e6ee'); dot(g, 0, 0, 2, '#2b2f3a'); for (let i = 0; i < 4; i++) line(g, 0, 0, Math.cos(i * 1.57) * 6, Math.sin(i * 1.57) * 6, '#9aa3ad', 0.8); g.restore();
    line(g, 28, 30, 31, 24, '#6a4a2a', 2);
  };
  E.OVB = (g, f, v) => { // oven brute: brick oven body, fire mouth
    shadow(g, 23, 45, 18, 3.5); legs(g, 23, 38, f, '#4a2a1a', 9);
    g.beginPath(); g.moveTo(4, 40); g.lineTo(4, 22); g.quadraticCurveTo(23, -2, 42, 22); g.lineTo(42, 40); g.closePath(); fs(g, '#b8461c');
    g.strokeStyle = 'rgba(60,20,8,.5)'; g.lineWidth = 1; for (let y = 22; y < 40; y += 5) { g.beginPath(); g.moveTo(5, y); g.lineTo(41, y); g.stroke(); }
    g.beginPath(); g.moveTo(13, 38); g.lineTo(13, 30); g.quadraticCurveTo(23, 20, 33, 30); g.lineTo(33, 38); g.closePath(); fs(g, '#2b1208');
    poly(g, [[16, 38], [19, 30 - b(f) * 2], [23, 35], [27, 28 + b(f) * 2], [30, 38]]); fs(g, v === 'w' ? '#ffe16a' : '#ff8a3a', null);
    eyes(g, 23, 16, 6, true, '#ffd23f'); rr(g, 19, 1, 8, 7, 1.5); fs(g, '#6a6f78');
    g.fillStyle = 'rgba(200,200,200,.5)'; ell(g, 23 + b(f) * 2, -2, 3, 2); g.fill();
  };

  /* ===================== VEG — Fazla Yeşil ===================== */
  E.AVO = (g, f, v) => { // avocado bandit: half avocado, seed as shield
    shadow(g, 11, 23, 8, 2); legs(g, 11, 19, f, '#2f4a1a');
    g.beginPath(); g.moveTo(11, 2 + b(f)); g.quadraticCurveTo(20, 8, 19, 15); g.quadraticCurveTo(11, 22, 3, 15); g.quadraticCurveTo(2, 8, 11, 2 + b(f)); fs(g, '#3f6a22');
    g.beginPath(); g.moveTo(11, 4 + b(f)); g.quadraticCurveTo(18, 9, 17, 15); g.quadraticCurveTo(11, 20, 5, 15); g.quadraticCurveTo(4, 9, 11, 4 + b(f)); fs(g, '#cde58a', null);
    ell(g, v === 'w' ? 15 : 11, 14, 4, 4); fs(g, '#8a5a2a'); g.fillStyle = '#2b2f3a'; g.fillRect(4, 8 + b(f), 14, 3); eyes(g, 11, 9.5 + b(f), 2.6, true);
  };
  E.SSP = (g, f) => { // seed swarm pixie: seed with leaf wings
    shadow(g, 8, 17, 5, 1.4);
    ell(g, 4, 6 - b(f), 4, 2.2); fs(g, 'rgba(160,230,120,.8)', '#2f7a22', 0.6); ell(g, 12, 6 + b(f), 4, 2.2); fs(g, 'rgba(160,230,120,.8)', '#2f7a22', 0.6);
    ell(g, 8, 10, 4, 5); fs(g, '#c8a060'); line(g, 8, 6, 8, 14, '#8a6a30', 0.8); eyes(g, 8, 10, 1.6, true);
  };
  E.CEL = (g, f, v) => { // celery stabber: celery stalk with leafy hair, spear arm
    shadow(g, 11, 23, 7, 2); legs(g, 11, 19, f, '#4a7a2a');
    rr(g, 6, 6 + b(f), 10, 14, 3); fs(g, '#a8d870'); line(g, 9, 7 + b(f), 9, 19, '#7ab04a', 1); line(g, 13, 7 + b(f), 13, 19, '#7ab04a', 1);
    [[6, 2], [11, 0], [16, 2]].forEach(([x, y]) => { ell(g, x, y + 4 + b(f), 3, 3); fs(g, '#5fbf4a'); });
    eyes(g, 11, 12 + b(f), 2.4, true);
    line(g, 16, 14, v === 'w' ? 21 : 23, v === 'w' ? 8 : 12, '#cfe8a0', 2.4);
  };
  E.SMO = (g, f, v) => { // smoothie slime: cup with straw, purple slime overflow
    shadow(g, 11, 25, 9, 2);
    poly(g, [[4, 8], [18, 8], [16, 22], [6, 22]]); fs(g, 'rgba(230,240,255,.75)'); poly(g, [[5, 11], [17, 11], [15.5, 21], [6.5, 21]]); fs(g, '#b26ad8', null);
    g.beginPath(); g.moveTo(3, 9); g.quadraticCurveTo(7, 3 - b(f), 11, 7); g.quadraticCurveTo(15, 3 + b(f), 19, 9); fs(g, '#c88ae8');
    line(g, 13, 6, 17, -1, v === 'w' ? '#ffd23f' : '#ff7fb5', 2); eyes(g, 11, 15, 2.6, false);
  };
  E.KAL = (g, f, v) => { // kale crusader: curly kale knight with shield
    shadow(g, 13, 27, 11, 2.2); legs(g, 13, 22, f, '#2f4a1a', 5);
    rr(g, 6, 11, 14, 12, 4); fs(g, '#3f7a2a');
    for (let i = 0; i < 5; i++) { ell(g, 6 + i * 3.5, 7 + (i % 2) * 2 + b(f), 3.4, 3.4); fs(g, '#2f6a22'); }
    eyes(g, 13, 14, 2.8, true);
    rr(g, v === 'w' ? 15 : 17, 12, 9, 12, 3); fs(g, '#c6ccd3'); line(g, 21, 13, 21, 23, '#5fbf4a', 1.6); line(g, 17, 18, 25, 18, '#5fbf4a', 1.6);
  };
  E.BET = (g, f, v) => { // beet berserker: angry beetroot with leaf mohawk
    shadow(g, 13, 27, 10, 2.2); legs(g, 13, 22, f, '#5a1a2a', 5);
    g.beginPath(); g.moveTo(13, 25); g.quadraticCurveTo(2, 18, 5, 11 + b(f)); g.quadraticCurveTo(13, 4 + b(f), 21, 11 + b(f)); g.quadraticCurveTo(24, 18, 13, 25); fs(g, v === 'w' ? '#d02a5a' : '#9a1a4a');
    [[9, 2], [13, 0], [17, 2]].forEach(([x, y]) => line(g, 13, 7 + b(f), x, y + b(f), '#5fbf4a', 2.2));
    eyes(g, 13, 14 + b(f), 3, true, '#ffd23f'); line(g, 10, 19, 16, 19, '#fff', 1.4);
  };
  E.TOF = (g, f) => { // tofu totem: three stacked tofu blocks with faces
    shadow(g, 20, 33, 15, 3);
    [[8, 20, 24, 12], [10, 9, 20, 11], [12, 0, 16, 10]].forEach(([x, y, w, h], i) => { rr(g, x, y + (i ? b(f) : 0), w, h, 2); fs(g, ['#f6f1df', '#efe8d0', '#f6f1df'][i]); });
    eyes(g, 20, 4.5 + b(f), 3, false); eyes(g, 20, 14 + b(f), 4, true); rr(g, 14, 26, 12, 2.5, 1); fs(g, OUT, null);
    rr(g, 2, 22, 7, 7, 2); fs(g, '#e8dfc4'); rr(g, 31, 22, 7, 7, 2); fs(g, '#e8dfc4');
  };
  E.SLK = (g, f, v) => { // salad knight: salad bowl armor, lettuce plume, tong lance
    shadow(g, 23, 45, 18, 3.5); legs(g, 23, 38, f, '#3a4a2a', 9);
    g.beginPath(); g.arc(23, 22, 18, 0, Math.PI); g.closePath(); fs(g, '#e0e6ee');
    for (let i = 0; i < 7; i++) { ell(g, 9 + i * 4.6, 20 + (i % 2) * 2 + b(f), 4.5, 4); fs(g, i % 3 === 1 ? '#e5533d' : '#6fbf4a'); }
    rr(g, 15, 4 + b(f), 16, 12, 5); fs(g, '#9aa3ad'); g.fillStyle = '#2b2f3a'; g.fillRect(17, 9 + b(f), 12, 3); eyes(g, 23, 10.5 + b(f), 3, true, v === 'w' ? '#d8ff7a' : '#ffd23f');
    ell(g, 23, 1 + b(f), 6, 3.5); fs(g, '#8fd35a');
    line(g, 41, 18, 47, 2, '#9aa3ad', 2);
  };
  E.KOM = (g, f, v) => { // kombucha warlock: fermenting jar with SCOBY hood and glowing orb
    shadow(g, 15, 37, 11, 2.5); legs(g, 15, 31, f, '#3a2a1a', 5);
    rr(g, 6, 12, 18, 20, 5); fs(g, 'rgba(230,180,90,.85)'); g.fillStyle = 'rgba(255,240,200,.35)'; g.fillRect(8, 15, 3, 13);
    dot(g, 12, 25 - b(f) * 2, 1.2, '#fff6d0'); dot(g, 18, 21 + b(f), 1, '#fff6d0');
    g.beginPath(); g.moveTo(4, 14); g.quadraticCurveTo(15, -4 + b(f), 26, 14); g.quadraticCurveTo(15, 8, 4, 14); fs(g, '#8a6a3a');
    eyes(g, 15, 13, 3.5, true, '#d8ff7a');
    const glow = v === 'w' || v === 'c' ? 5 : 3.5; dot(g, 27, 18 - b(f), glow + 1.5, 'rgba(217,164,65,.35)'); dot(g, 27, 18 - b(f), glow, '#d9a441');
  };

  /* ===================== Bosses ===================== */
  E.GQN = (g, f, v) => { // Gateau Queen (84×90): tiered cake queen with crown and candle scepter
    const rage = v === 'p3' ? 2 : v === 'p2' ? 1 : 0, j = [0, 2, 3, 2][f % 4];
    shadow(g, 42, 87, 32, 5);
    rr(g, 8, 58, 68, 24, 6); fs(g, '#f6d7e4'); rr(g, 8, 56, 68, 6, 3); fs(g, '#fff5fa');
    for (let i = 0; i < 7; i++) { rr(g, 10 + i * 9.5, 60, 4, 6 + (i % 2) * 4, 2); fs(g, '#ff8fbf', null); }
    rr(g, 16, 34 - j, 52, 25, 6); fs(g, rage === 2 ? '#e06aa8' : '#ffb3d1'); rr(g, 16, 32 - j, 52, 6, 3); fs(g, '#fff5fa');
    sprinkles(g, 18, 40 - j, 48, 14, 12, 3);
    rr(g, 26, 14 - j, 32, 20, 6); fs(g, '#fff0f6');
    const ec = rage === 2 ? '#ff2b5a' : rage === 1 ? '#ff9a3c' : '#fff';
    eyes(g, 42, 22 - j, 7, true, ec); g.beginPath(); g.arc(42, 27 - j, 5, 0.1, Math.PI - 0.1); g.strokeStyle = OUT; g.lineWidth = 1.4; g.stroke();
    poly(g, [[28, 14 - j], [30, 2 - j], [35, 9 - j], [42, 0 - j], [49, 9 - j], [54, 2 - j], [56, 14 - j]]); fs(g, '#ffd23f');
    dot(g, 42, 5 - j, 2, '#e2324a'); dot(g, 31, 7 - j, 1.4, '#7fd0ff'); dot(g, 53, 7 - j, 1.4, '#7fd0ff');
    g.save(); g.translate(74, 46); g.rotate(rage ? -0.5 : -0.25); rr(g, -2, -26, 4, 30, 1.5); fs(g, '#ffe9a8'); ell(g, 0, -29, 2.5, 4 + (f % 2)); fs(g, rage ? '#ff5a2a' : '#ffb347', null); g.restore();
    [-1, 1].forEach(s => { ell(g, 42 + s * 34, 70, 5, 5); fs(g, '#e2324a'); });
  };
  E.SDV = (g, f, v) => { // Stardough Volcano (90×86): dough mountain, crater of molten cheese/sauce
    const rage = v === 'p3' ? 2 : v === 'p2' ? 1 : 0, j = [0, 1, 2, 1][f % 4];
    shadow(g, 45, 83, 36, 5);
    g.beginPath(); g.moveTo(4, 80); g.quadraticCurveTo(20, 36, 30, 22 - j); g.lineTo(60, 22 - j); g.quadraticCurveTo(70, 36, 86, 80); g.closePath(); fs(g, '#f0d6a8');
    g.fillStyle = 'rgba(200,150,90,.35)'; for (let i = 0; i < 6; i++) { ell(g, 20 + i * 10, 50 + (i % 2) * 14, 4, 2); g.fill(); }
    g.beginPath(); g.ellipse(45, 22 - j, 15, 5, 0, 0, Math.PI * 2); fs(g, rage ? '#ff5a2a' : '#e5533d');
    for (let i = 0; i < 4; i++) { const x = 34 + i * 7; rr(g, x, 22 - j, 4, 8 + ((i + f) % 3) * 6 + rage * 3, 2); fs(g, i % 2 ? '#f2c14e' : '#e5533d', null); }
    [[28, 60], [60, 56], [44, 70]].forEach(([x, y]) => { dot(g, x, y, 4.5, '#c0392b'); dot(g, x - 1, y - 1, 1.5, '#e8806a'); });
    dot(g, 36, 44, 2, '#3a5a2a'); dot(g, 54, 66, 2, '#3a5a2a');
    const ec = rage === 2 ? '#fff36a' : rage === 1 ? '#ffb347' : '#fff'; eyes(g, 45, 38, 10, true, ec);
    rr(g, 34, 46, 22, 6, 3); fs(g, '#5a1a10'); for (let i = 0; i < 4; i++) { poly(g, [[36 + i * 5, 46], [38 + i * 5, 49], [40 + i * 5, 46]]); fs(g, '#fff', null); }
    g.fillStyle = `rgba(120,110,100,${0.45 + rage * 0.15})`; ell(g, 38 - j, 8 - j * 2, 6, 4); g.fill(); ell(g, 52 + j, 4 - j * 2, 5, 3.5); g.fill();
    rr(g, 0, 50, 14, 6, 3); fs(g, '#f0d6a8'); rr(g, 76, 50, 14, 6, 3); fs(g, '#f0d6a8');
  };
  E.GHH = (g, f, v) => { // Greenhouse Hydra (92×90): planter body, three vine-necked heads (head count grows by phase)
    const rage = v === 'p3' ? 2 : v === 'p2' ? 1 : 0, sw = Math.sin(f * 1.6) * 3;
    shadow(g, 46, 87, 34, 5);
    rr(g, 14, 58, 64, 26, 5); fs(g, '#a0613a'); rr(g, 10, 54, 72, 8, 3); fs(g, '#7a4a2a');
    g.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 4; i++) g.fillRect(20 + i * 15, 64, 8, 16);
    const all = rage >= 1 ? [[46, 14, 0], [20, 26, -1], [72, 26, 1]] : [[46, 14, 0], [24, 28, -1]]; // 2 heads, 3 from phase 2
    for (const [hx, hy, s] of all) {
      const x = hx + sw * (s || 1), y = hy + (s ? sw * 0.5 : -Math.abs(sw) * 0.3);
      g.strokeStyle = '#3f7a2a'; g.lineWidth = 7; g.beginPath(); g.moveTo(46 + s * 14, 56); g.quadraticCurveTo(46 + s * 26, 40, x, y + 8); g.stroke();
      g.strokeStyle = '#5fbf4a'; g.lineWidth = 2; g.stroke();
      ell(g, x, y, 11, 9); fs(g, '#4fae3a'); poly(g, [[x - 6, y - 7], [x, y - 15], [x + 6, y - 7]]); fs(g, '#7fd35a');
      ell(g, x, y + 5, 7, 3); fs(g, rage === 2 ? '#ff3a5a' : '#9a1a3a');
      eyes(g, x, y - 1, 4, true, rage === 2 ? '#ffd23f' : '#e8ff9a');
    }
    for (let i = 0; i < 5; i++) { ell(g, 20 + i * 13, 54, 5, 3); fs(g, i % 2 ? '#6fbf4a' : '#8fd35a', null); }
    dot(g, 30, 52, 2.2, '#ff6fa8'); dot(g, 62, 52, 2.2, '#ffe16a');
  };
}
