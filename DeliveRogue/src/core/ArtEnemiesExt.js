// core/ArtEnemiesExt.js — procedural sprites for Episodes 2–4 (27 enemies + 3 bosses). Each enemy has its own
// silhouette and features (not a recolor). Drawn once per frame-variant and cached by Art.sprite().
// Signature: (g, f, v) inside a w×h box (ENEMY_DB size); f = animation frame 0..3, v = state variant.
export function registerExt(E, H) {
  const { rr, fs, ell, dot, line, shadow, OUT } = H;
  const b = f => f % 2; // bob
  const eyes = (g, x, y, sp, angry, col = '#fff') => {
    [x - sp, x + sp].forEach((ex, i) => { ell(g, ex, y, 2.4, 2.6); fs(g, col, OUT, 0.8); dot(g, ex + 0.4, y + 0.4, 1.1, OUT); });
    if (angry) { line(g, x - sp - 2.5, y - 3.5, x - sp + 2, y - 2, OUT, 1.2); line(g, x + sp + 2.5, y - 3.5, x + sp - 2, y - 2, OUT, 1.2); }
  };
  const legs = (g, x, y, f, col = '#3b2a20', sp = 4) => { line(g, x - sp, y, x - sp - (f % 2 ? 1 : -1), y + 4, col, 2); line(g, x + sp, y, x + sp + (f % 2 ? 1 : -1), y + 4, col, 2); };
  const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };

  /* ===================== BRG ===================== */
  E.FRY = (g, f) => { // fry carton with fries hair
    shadow(g, 11, 23, 8, 2); legs(g, 11, 18, f);
    poly(g, [[4, 9 + b(f)], [18, 9 + b(f)], [16, 20], [6, 20]]); fs(g, '#e5533d');
    for (let i = 0; i < 5; i++) { rr(g, 5 + i * 2.6, 1 + (i % 2) * 2 + b(f), 2.2, 10, 1); fs(g, '#ffd166', OUT, 0.7); }
    g.fillStyle = '#ffd166'; g.fillRect(8, 14, 6, 3); eyes(g, 11, 12 + b(f), 2.8, true);
  };
  E.CHR = (g, f) => { // cheese wedge with holes
    shadow(g, 8, 17, 6, 1.6); poly(g, [[2, 15], [14, 15], [14, 6 - b(f)], [3, 10 - b(f)]]); fs(g, '#ffcf3f');
    dot(g, 6, 13, 1.2, '#e0a91a'); dot(g, 11, 12, 1.5, '#e0a91a'); eyes(g, 9, 9.5 - b(f), 2, true, '#fff');
  };
  E.SOD = (g, f) => { // soda cup with straw, bubbles
    shadow(g, 11, 25, 8, 2); legs(g, 11, 21, f, '#2b2f3a');
    poly(g, [[4, 7], [18, 7], [16, 22], [6, 22]]); fs(g, '#e5533d'); g.fillStyle = '#fff'; g.fillRect(5.5, 12, 11, 3);
    rr(g, 3, 4, 16, 4, 1.5); fs(g, '#f4f1ea'); line(g, 13, 4, 16, -1, '#5fd3ff', 2);
    eyes(g, 11, 17, 2.6, false); dot(g, 7, 2 - b(f), 1, '#9fe8ff'); dot(g, 18, 1 + b(f), 0.8, '#9fe8ff');
  };
  E.PCK = (g, f) => { // pickle slice wheel
    shadow(g, 12, 21, 9, 2);
    g.save(); g.translate(12, 12); g.rotate(f * 0.6);
    ell(g, 0, 0, 10, 10); fs(g, '#6fae4c'); ell(g, 0, 0, 7, 7); fs(g, '#bfe38a', null);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; dot(g, Math.cos(a) * 4, Math.sin(a) * 4, 1.1, '#f6f2c4'); }
    g.restore(); eyes(g, 12, 11, 3, true);
  };
  E.TRY = (g, f, v) => { // troll holding a tray
    shadow(g, 12, 25, 9, 2); legs(g, 12, 20, f, '#4a3a2a', 5);
    rr(g, 5, 8 + b(f), 14, 13, 5); fs(g, '#8fae6a'); dot(g, 8, 6 + b(f), 2, '#8fae6a'); dot(g, 16, 6 + b(f), 2, '#8fae6a');
    eyes(g, 12, 12 + b(f), 2.6, true); line(g, 9, 17 + b(f), 15, 17 + b(f), OUT, 1.2);
    rr(g, 1, v === 'w' ? 0 : 3, 22, 4, 1.5); fs(g, '#c0c9d8'); g.fillStyle = '#ffd166'; g.fillRect(5, v === 'w' ? -1 : 2, 5, 2);
  };
  E.MAY = (g, f) => { // mayo blob with cap
    shadow(g, 11, 27, 9, 2);
    g.beginPath(); g.moveTo(3, 26); g.quadraticCurveTo(0, 12 - b(f), 11, 8 - b(f)); g.quadraticCurveTo(22, 12 - b(f), 19, 26); g.closePath(); fs(g, '#fff3c4');
    rr(g, 8, 3 - b(f), 6, 5, 1.5); fs(g, '#e5533d'); eyes(g, 11, 17, 2.8, false, '#fff'); g.fillStyle = '#f0e1a0'; ell(g, 6, 22, 2, 1); g.fill();
  };
  E.NUG = (g, f) => { // nugget with ninja mask
    shadow(g, 11, 23, 8, 2); legs(g, 11, 18, f, '#7a4a2a');
    g.beginPath(); g.moveTo(4, 16); g.quadraticCurveTo(2, 6, 11, 5 + b(f)); g.quadraticCurveTo(21, 6, 18, 17); g.quadraticCurveTo(11, 21, 4, 16); fs(g, '#e0a23a');
    g.fillStyle = '#2b2f3a'; g.fillRect(4, 9 + b(f), 14, 4); line(g, 18, 10 + b(f), 22, 8 + b(f) * 2, '#2b2f3a', 1.6); eyes(g, 11, 11 + b(f), 2.4, true);
  };
  E.SES = (g, f, v) => { // sesame bun armored brute
    shadow(g, 18, 41, 14, 3); legs(g, 18, 34, f, '#6b4a2a', 7);
    rr(g, 6, 16, 24, 18, 6); fs(g, '#8a4b2a'); g.fillStyle = '#ffe9a8'; g.fillRect(6, 24, 24, 3);
    g.beginPath(); g.ellipse(18, 14 + b(f), 15, 10, 0, Math.PI, 0); g.closePath(); fs(g, '#e9a24a');
    [[11, 9], [17, 7], [23, 9], [14, 12], [21, 12]].forEach(([x, y]) => { ell(g, x, y + b(f), 1.4, 0.8); fs(g, '#fff6e0', null); });
    eyes(g, 18, 20, 4, true, v === 'w' ? '#ffb38a' : '#fff'); rr(g, 30, 18, 6, 14, 2); fs(g, '#9aa3ad');
  };
  E.DFJ = (g, f, v) => { // deep fryer juggernaut
    shadow(g, 23, 45, 18, 3.5); legs(g, 23, 38, f, '#3b4250', 10);
    rr(g, 5, 14, 36, 26, 6); fs(g, '#9aa3ad'); rr(g, 8, 18, 30, 10, 3); fs(g, v === 'w' ? '#ff9a3c' : '#f2c14e', OUT, 0.8);
    for (let i = 0; i < 4; i++) { rr(g, 11 + i * 7, 8 - (i + f) % 2 * 2, 4, 8, 1.5); fs(g, '#e0a23a', OUT, 0.8); }
    eyes(g, 23, 33, 6, true); line(g, 41, 20, 46, 16, OUT, 3); line(g, 5, 20, 0, 16, OUT, 3);
    g.fillStyle = 'rgba(255,255,255,.6)'; ell(g, 12, 4 - b(f), 3, 2); g.fill(); ell(g, 32, 3 + b(f), 2.5, 1.8); g.fill();
  };
  /* ===================== SUS ===================== */
  E.GIN = (g, f) => { // pickled ginger petal ninja
    shadow(g, 11, 23, 8, 2); legs(g, 11, 18, f, '#2b2f3a');
    g.beginPath(); g.moveTo(11, 3 + b(f)); g.quadraticCurveTo(22, 10, 15, 19); g.lineTo(7, 19); g.quadraticCurveTo(0, 10, 11, 3 + b(f)); fs(g, '#f7b6b6');
    g.fillStyle = '#2b2f3a'; g.fillRect(4, 9 + b(f), 14, 3.5); line(g, 4, 10 + b(f), 0, 13, '#c43d3d', 1.4); eyes(g, 11, 10.5 + b(f), 2.4, true);
  };
  E.TMP = (g, f) => { // tempura roach
    shadow(g, 8, 17, 6, 1.5);
    for (let i = 0; i < 3; i++) { line(g, 4, 9 + i * 3, 0, 8 + i * 3 + (f + i) % 2, OUT, 1); line(g, 12, 9 + i * 3, 16, 8 + i * 3 + (f + i + 1) % 2, OUT, 1); }
    ell(g, 8, 11, 5, 6.5); fs(g, '#e9b54a'); g.fillStyle = '#f6d98a'; for (let i = 0; i < 3; i++) g.fillRect(4, 8 + i * 3, 8, 1);
    line(g, 6, 5, 4, 1 - b(f), OUT, 0.8); line(g, 10, 5, 12, 1 - b(f), OUT, 0.8); dot(g, 6.5, 6.5, 1, OUT); dot(g, 9.5, 6.5, 1, OUT);
  };
  E.CHP = (g, f, v) => { // chopstick bandit with mask
    shadow(g, 11, 25, 8, 2); legs(g, 11, 20, f, '#3b2a20');
    rr(g, 5, 7 + b(f), 12, 13, 4); fs(g, '#f4ead2'); g.fillStyle = '#c43d3d'; g.fillRect(5, 11 + b(f), 12, 3);
    eyes(g, 11, 12.5 + b(f), 2.4, true); const a = v === 'w' ? -0.9 : -0.4;
    g.save(); g.translate(17, 14); g.rotate(a); rr(g, 0, -1, 14, 2, 1); fs(g, '#d9a066', OUT, 0.6); rr(g, 0, 2, 14, 2, 1); fs(g, '#d9a066', OUT, 0.6); g.restore();
  };
  E.WAS = (g, f) => { // wasabi wisp flame
    shadow(g, 11, 23, 6, 1.6);
    g.beginPath(); g.moveTo(11, 1 + b(f)); g.quadraticCurveTo(21, 12, 16, 20); g.quadraticCurveTo(11, 23, 6, 20); g.quadraticCurveTo(1, 12, 11, 1 + b(f)); fs(g, '#8ccf4d');
    g.fillStyle = 'rgba(220,255,180,.7)'; ell(g, 9, 12, 2.5, 4); g.fill(); eyes(g, 11, 14, 2.4, true);
  };
  E.SOY = (g, f) => { // soy sauce slime puddle-blob with dish
    shadow(g, 12, 25, 10, 2);
    g.beginPath(); g.moveTo(2, 24); g.quadraticCurveTo(1, 10 - b(f), 12, 9 - b(f)); g.quadraticCurveTo(23, 10 - b(f), 22, 24); g.closePath(); fs(g, '#3a2414');
    g.fillStyle = 'rgba(255,210,170,.35)'; ell(g, 8, 14, 3, 2); g.fill(); eyes(g, 12, 17, 3, false, '#ffd9a0');
    ell(g, 12, 6 - b(f), 6, 2); fs(g, '#f4f1ea');
  };
  E.MIS = (g, f, v) => { // miso bowl monk
    shadow(g, 11, 27, 9, 2); legs(g, 11, 23, f, '#5a3a20');
    rr(g, 4, 12, 14, 12, 3); fs(g, '#c58b52'); g.beginPath(); g.arc(11, 12, 8, Math.PI, 0); fs(g, '#7a3b2a');
    ell(g, 11, 10 - b(f), 7, 2.2); fs(g, v === 'w' || v === 'c' ? '#ffd166' : '#e8c38a'); dot(g, 9, 9.5 - b(f), 1, '#6fae4c'); dot(g, 13, 10 - b(f), 1, '#f4f1ea');
    eyes(g, 11, 17, 2.6, false); line(g, 2, 14, 0, 6, '#8a5a2e', 1.6);
  };
  E.SRG = (g, f) => { // sushi roll golem
    shadow(g, 20, 33, 16, 3); legs(g, 20, 28, f, '#1f2a1f', 9);
    ell(g, 20, 17 + b(f), 16, 12); fs(g, '#1f3a2a'); ell(g, 20, 15 + b(f), 12, 8); fs(g, '#fffdf4', null);
    ell(g, 20, 15 + b(f), 6, 4); fs(g, '#ff7a6a', null); dot(g, 17, 14 + b(f), 1.6, '#ffb08a'); eyes(g, 20, 24 + b(f), 5, true);
    rr(g, 2, 14, 5, 10, 2); fs(g, '#1f3a2a'); rr(g, 33, 14, 5, 10, 2); fs(g, '#1f3a2a');
  };
  E.KAT = (g, f, v) => { // katana chef
    shadow(g, 18, 41, 13, 3); legs(g, 18, 34, f, '#2b2f3a', 6);
    rr(g, 9, 17, 18, 18, 5); fs(g, '#f4f4f4'); rr(g, 10, 4 + b(f), 16, 10, 4); fs(g, '#f4f4f4'); rr(g, 12, 0 + b(f), 12, 6, 3); fs(g, '#ffffff');
    rr(g, 11, 12 + b(f), 14, 7, 3); fs(g, '#f2c9a0'); eyes(g, 18, 15 + b(f), 3, true); g.fillStyle = '#c43d3d'; g.fillRect(9, 24, 18, 3);
    g.save(); g.translate(28, 20); g.rotate(v === 'w' || v === 'c' ? -1.2 : -0.5); rr(g, 0, -1.5, 18, 3, 1); fs(g, '#e0e6ee'); rr(g, -3, -2, 4, 4, 1); fs(g, '#2b2f3a'); g.restore();
  };
  E.EEL = (g, f, v) => { // eel assassin
    shadow(g, 15, 35, 11, 2.5);
    g.beginPath(); g.moveTo(15, 34); for (let i = 0; i <= 6; i++) g.lineTo(15 + Math.sin(i * 1.1 + f) * 6, 34 - i * 4.5); g.lineWidth = 9; g.strokeStyle = OUT; g.stroke(); g.lineWidth = 6.5; g.strokeStyle = v === 'w' ? '#6a3a8a' : '#3a4a6a'; g.stroke();
    ell(g, 15 + Math.sin(6.6 + f) * 6, 7, 6.5, 5); fs(g, '#3a4a6a'); eyes(g, 15 + Math.sin(6.6 + f) * 6, 7, 2.4, true, '#ffd23f');
    g.fillStyle = '#9b6bff'; g.fillRect(8, 20, 14, 2.5);
  };
  /* ===================== DON ===================== */
  E.SUM = (g, f) => { // sumac sneak (spice pouch)
    shadow(g, 11, 23, 8, 2); legs(g, 11, 18, f, '#4a2a2a');
    g.beginPath(); g.moveTo(5, 19); g.quadraticCurveTo(2, 9, 8, 6 + b(f)); g.lineTo(14, 6 + b(f)); g.quadraticCurveTo(20, 9, 17, 19); g.closePath(); fs(g, '#9a2f3a');
    line(g, 7, 6 + b(f), 15, 6 + b(f), '#d9a066', 2); for (let i = 0; i < 4; i++) dot(g, 7 + i * 3, 16, 0.9, '#c45a60'); eyes(g, 11, 11 + b(f), 2.6, true);
  };
  E.PIT = (g, f) => { // pita pirate
    shadow(g, 8, 17, 6, 1.6); ell(g, 8, 11, 7, 5.5 - b(f) * 0.5); fs(g, '#e8c38a');
    g.fillStyle = '#c58b52'; dot(g, 5, 10, 0.8, '#c58b52'); dot(g, 10, 13, 0.8, '#c58b52');
    g.fillStyle = OUT; g.fillRect(3, 6, 10, 2); poly(g, [[4, 6], [12, 6], [8, 1]]); fs(g, '#2b2f3a', null); eyes(g, 8, 10, 2, true);
  };
  E.AYR = (g, f) => { // ayran cup slosher
    shadow(g, 11, 25, 8, 2); legs(g, 11, 21, f, '#2b2f3a');
    poly(g, [[5, 6], [17, 6], [16, 22], [6, 22]]); fs(g, '#ffffff'); g.fillStyle = '#5aa9e6'; g.fillRect(5.6, 15, 10.8, 3);
    g.beginPath(); g.ellipse(11, 6, 6, 2, 0, 0, Math.PI * 2); fs(g, '#f4f8ff'); g.fillStyle = 'rgba(255,255,255,.9)'; ell(g, 15, 3 - b(f), 2, 2); g.fill();
    eyes(g, 11, 11, 2.6, false);
  };
  E.LAV = (g, f) => { // lava lahmacun imp
    shadow(g, 11, 23, 8, 2);
    g.save(); g.translate(11, 12 + b(f)); g.rotate(f * 0.15); ell(g, 0, 0, 10, 8); fs(g, '#d9823a'); ell(g, 0, 0, 7.5, 5.5); fs(g, '#c43d2a', null);
    for (let i = 0; i < 5; i++) dot(g, Math.cos(i * 1.3) * 4.5, Math.sin(i * 1.3) * 3, 1, '#ffd166'); g.restore();
    poly(g, [[5, 5], [7, 0], [9, 5]]); fs(g, '#ff7a3a'); poly(g, [[13, 5], [15, 0], [17, 5]]); fs(g, '#ff7a3a'); eyes(g, 11, 11 + b(f), 2.6, true, '#ffd166');
  };
  E.ONY = (g, f) => { // onion djinn with wisp tail
    shadow(g, 12, 25, 7, 1.6);
    g.beginPath(); g.moveTo(12, 23); g.quadraticCurveTo(4 + b(f) * 2, 20, 9, 16); g.lineWidth = 4; g.strokeStyle = '#c9a8e0'; g.stroke();
    g.beginPath(); g.moveTo(12, 2 - b(f)); g.quadraticCurveTo(23, 8, 19, 15); g.quadraticCurveTo(12, 20, 5, 15); g.quadraticCurveTo(1, 8, 12, 2 - b(f)); fs(g, '#b98bd6');
    line(g, 12, 4, 12, 15, 'rgba(255,255,255,.45)', 1); line(g, 8, 6, 7, 14, 'rgba(255,255,255,.35)', 1); eyes(g, 12, 10, 2.6, true);
  };
  E.YOG = (g, f) => { // yogurt bowl splash
    shadow(g, 11, 25, 8, 2); legs(g, 11, 21, f, '#2b2f3a');
    g.beginPath(); g.arc(11, 12, 9, 0, Math.PI); g.closePath(); fs(g, '#5aa9e6'); ell(g, 11, 12, 9, 3); fs(g, '#ffffff');
    dot(g, 6, 4 - b(f), 1.6, '#fff'); dot(g, 15, 2 + b(f), 1.2, '#fff'); eyes(g, 11, 16, 2.4, false);
  };
  E.GRL = (g, f, v) => { // garlic vampire (disguised as garlic bulb)
    shadow(g, 11, 21, 8, 2);
    g.beginPath(); g.moveTo(11, 3); g.quadraticCurveTo(20, 8, 19, 15); g.quadraticCurveTo(11, 21, 3, 15); g.quadraticCurveTo(2, 8, 11, 3); fs(g, '#f6f0e4');
    line(g, 11, 5, 11, 18, '#d6cfc1', 1); line(g, 7, 7, 6, 17, '#d6cfc1', 1); line(g, 15, 7, 16, 17, '#d6cfc1', 1); line(g, 11, 3, 12, -1, '#9fb86a', 1.6);
    if (v !== 'x') { eyes(g, 11, 11, 2.6, true, '#ff6b5a'); poly(g, [[8, 15], [9, 18], [10, 15]]); fs(g, '#fff'); poly(g, [[12, 15], [13, 18], [14, 15]]); fs(g, '#fff'); poly(g, [[1, 12], [-1, 6], [5, 9]]); fs(g, '#3a1a2a'); poly(g, [[21, 12], [23, 6], [17, 9]]); fs(g, '#3a1a2a'); }
  };
  E.UST = (g, f, v) => { // usta ocakbasi with skewers
    shadow(g, 18, 41, 13, 3); legs(g, 18, 34, f, '#2b2f3a', 6);
    rr(g, 8, 17, 20, 18, 5); fs(g, '#f4f1ea'); g.fillStyle = '#9a2f3a'; g.fillRect(8, 26, 20, 3);
    rr(g, 10, 5 + b(f), 16, 13, 5); fs(g, '#d9a066'); g.fillStyle = '#3a2414'; g.fillRect(12, 13 + b(f), 12, 2); eyes(g, 18, 10 + b(f), 3, true);
    rr(g, 11, 1 + b(f), 14, 5, 2); fs(g, '#f4f1ea');
    g.save(); g.translate(28, 22); g.rotate(v === 'w' || v === 'c' ? -1.0 : -0.4); line(g, 0, 0, 16, 0, '#9aa3ad', 1.6); [4, 8, 12].forEach(x => { rr(g, x - 1.5, -2.5, 3, 5, 1); fs(g, '#8a3a2a', OUT, 0.6); }); g.restore();
  };
  E.SPC = (g, f, v) => { // spice enforcer (masked jar)
    shadow(g, 15, 35, 11, 2.5); legs(g, 15, 29, f, '#3a2414', 5);
    rr(g, 5, 9, 20, 21, 5); fs(g, v === 'w' ? '#ff6b3a' : '#c4502a'); rr(g, 7, 4 + b(f), 16, 6, 2); fs(g, '#8a5a2e');
    g.fillStyle = 'rgba(255,220,120,.6)'; for (let i = 0; i < 6; i++) dot(g, 8 + (i * 5) % 14, 14 + Math.floor(i / 3) * 6, 1, '#ffd166');
    g.fillStyle = '#2b2f3a'; g.fillRect(5, 14, 20, 4); eyes(g, 15, 16, 4, true, '#ffd23f'); line(g, 25, 16, 30, 12, '#2b2f3a', 2);
  };

  /* ===================== Bosses ===================== */
  E.BMT = (g, f, v) => { // MegaBoyBurger Titan (88×82)
    const rage = v === 'p3' ? 2 : v === 'p2' ? 1 : 0, j = [0, 2, 3, 2][f % 4];
    shadow(g, 44, 79, 34, 5);
    [-1, 1].forEach(s => { rr(g, 44 + s * 30 - 7, 34, 14, 26, 6); fs(g, '#c58b52'); dot(g, 44 + s * 32, 62, 8, '#e9a24a'); });
    g.beginPath(); g.ellipse(44, 66, 32, 10, 0, 0, Math.PI); g.lineTo(12, 60); g.lineTo(76, 60); fs(g, '#e9a24a');
    rr(g, 12, 54, 64, 8, 4); fs(g, '#5a2f1e'); rr(g, 10, 48, 68, 7, 3); fs(g, '#ffcf3f');
    for (let i = 0; i < 6; i++) { poly(g, [[14 + i * 11, 54], [19 + i * 11, 60], [24 + i * 11, 54]]); fs(g, '#ffcf3f', null); }
    rr(g, 12, 42, 64, 7, 3); fs(g, '#6fae4c'); rr(g, 14, 37, 60, 6, 3); fs(g, '#e5533d');
    g.beginPath(); g.ellipse(44, 36 - j, 34, 24, 0, Math.PI, 0); g.closePath(); fs(g, rage === 2 ? '#d98a3a' : '#e9a24a');
    for (let i = 0; i < 9; i++) { ell(g, 20 + (i * 7) % 48, 20 + (i % 3) * 5 - j, 2, 1.1); fs(g, '#fff6e0', null); }
    const ec = rage === 2 ? '#ff4b2b' : rage === 1 ? '#ff9a3c' : '#fff';
    eyes(g, 44, 28 - j, 11, true, ec); rr(g, 30, 33 - j, 28, 3, 1.5); fs(g, '#5a2f1e', null);
    poly(g, [[36, 6 - j], [44, -2 - j], [52, 6 - j]]); fs(g, '#ffd23f');
  };
  E.AOR = (g, f, v) => { // Asabi Oni Roll (82×80)
    const rage = v === 'p3' ? 2 : v === 'p2' ? 1 : 0, j = [0, 2, 3, 2][f % 4];
    shadow(g, 41, 77, 30, 5);
    ell(g, 41, 46 - j, 32, 28); fs(g, '#1f3a2a'); ell(g, 41, 40 - j, 24, 18); fs(g, '#fffdf4', null);
    ell(g, 41, 40 - j, 12, 9); fs(g, rage ? '#ff5a4a' : '#ff8a6a', null); ell(g, 36, 37 - j, 4, 2.5); fs(g, '#ffd166', null);
    poly(g, [[20, 22 - j], [14, 2 - j], [28, 18 - j]]); fs(g, '#e5533d'); poly(g, [[62, 22 - j], [68, 2 - j], [54, 18 - j]]); fs(g, '#e5533d');
    const ec = rage === 2 ? '#ffd23f' : '#fff'; eyes(g, 41, 56 - j, 10, true, ec);
    rr(g, 30, 62 - j, 22, 6, 2); fs(g, '#fff'); for (let i = 0; i < 4; i++) line(g, 33 + i * 5, 62 - j, 33 + i * 5, 68 - j, OUT, 1);
    g.save(); g.translate(72, 50); g.rotate(v === 'p3' ? -1.4 : -0.7 + Math.sin(f) * 0.1); rr(g, 0, -2, 30, 4, 1.5); fs(g, '#e0e6ee'); rr(g, -5, -3, 6, 6, 1.5); fs(g, '#2b2f3a'); g.restore();
    dot(g, 24, 70, 6, '#8ccf4d'); dot(g, 58, 70, 6, '#8ccf4d');
  };
  E.DTT = (g, f, v) => { // Doner Tornado Titan (86×88)
    const rage = v === 'p3' ? 2 : v === 'p2' ? 1 : 0, sp = f * 0.5;
    shadow(g, 43, 85, 30, 5);
    rr(g, 39, 4, 8, 80, 3); fs(g, '#9aa3ad');
    for (let i = 0; i < 6; i++) { const y = 14 + i * 10, w = 30 - Math.abs(i - 2.5) * 3; rr(g, 43 - w, y, w * 2, 11, 5); fs(g, i % 2 ? '#a8693c' : '#c0703a'); line(g, 43 - w + 4, y + 3 + (i + f) % 3, 43 + w - 4, y + 5 - (i + f) % 3, '#7a3b1e', 1.2); }
    for (let k = 0; k < 3; k++) { const a = sp + k * 2.1; g.save(); g.translate(43 + Math.cos(a) * 36, 46 + Math.sin(a) * 10); g.rotate(a); rr(g, -9, -2, 18, 4, 1.5); fs(g, '#e0e6ee'); g.restore(); }
    const ec = rage === 2 ? '#ff4b2b' : rage === 1 ? '#ff9a3c' : '#ffd23f'; eyes(g, 43, 30, 9, true, ec);
    rr(g, 32, 37, 22, 4, 2); fs(g, '#3a1a10', null);
    g.fillStyle = 'rgba(255,255,255,.55)'; ell(g, 30, 6 - f % 2 * 2, 4, 2.5); g.fill(); ell(g, 58, 4 + f % 2 * 2, 3, 2); g.fill();
  };
}
