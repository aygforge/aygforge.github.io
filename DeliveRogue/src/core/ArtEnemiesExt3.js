// core/ArtEnemiesExt3.js — procedural sprites for Episodes 8–10 (Phase 08): Dümen Restoran (FSH),
// Kumpir Komutanlığı (KUM), Taco Tornado (TAC) — 27 enemies + 3 bosses. Own silhouettes per enemy (not recolors).
// Signature: (g, f, v) inside a w×h box (ENEMY_DB size); f = animation frame 0..3, v = state variant
// ('w' windup / 'c' charge, 'p2' / 'p3' boss phases).
export function registerExt3(E, H) {
  const { rr, fs, ell, dot, line, shadow, OUT } = H;
  const b = f => f % 2;
  const eyes = (g, x, y, sp, angry, col = '#fff') => {
    [x - sp, x + sp].forEach(ex => { ell(g, ex, y, 2.4, 2.6); fs(g, col, OUT, 0.8); dot(g, ex + 0.4, y + 0.4, 1.1, OUT); });
    if (angry) { line(g, x - sp - 2.5, y - 3.5, x - sp + 2, y - 2, OUT, 1.2); line(g, x + sp + 2.5, y - 3.5, x + sp - 2, y - 2, OUT, 1.2); }
  };
  const legs = (g, x, y, f, col = '#3b2a20', sp = 4) => { line(g, x - sp, y, x - sp - (f % 2 ? 1 : -1), y + 4, col, 2); line(g, x + sp, y, x + sp + (f % 2 ? 1 : -1), y + 4, col, 2); };
  const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };

  /* ===================== FSH — Dümen Restoran ===================== */
  E.ELS = (g, f) => { // eel sprinter: S-curved eel with chef bandana
    shadow(g, 11, 23, 8, 2); const w = b(f) ? 2 : -2;
    g.strokeStyle = OUT; g.lineWidth = 7; g.beginPath(); g.moveTo(3, 20); g.quadraticCurveTo(11 + w, 16, 8, 11); g.quadraticCurveTo(6, 6, 14, 5); g.stroke();
    g.strokeStyle = '#3f9a8a'; g.lineWidth = 5; g.stroke(); g.strokeStyle = '#ffe16a'; g.lineWidth = 1; g.stroke();
    ell(g, 15, 6, 5, 4); fs(g, '#3f9a8a'); rr(g, 11, 1, 8, 3, 1); fs(g, '#e5533d'); eyes(g, 15, 6, 2, true);
  };
  E.SHV = (g, f, v) => { // shrimp shiv: curled pink shrimp holding a knife
    shadow(g, 11, 23, 8, 2); legs(g, 11, 19, f, '#c0504a', 3);
    for (let i = 0; i < 4; i++) { ell(g, 7 + i * 2.6, 17 - i * 3, 5 - i * 0.5, 3.6); fs(g, i % 2 ? '#ff8a7a' : '#ff9e8e'); }
    line(g, 15, 5, 20, 1, '#ff8a7a', 1); line(g, 14, 5, 17, 0, '#ff8a7a', 1); eyes(g, 15, 7, 1.8, true);
    const k = v === 'w' ? -3 : 0; line(g, 17, 14, 22, 10 + k, '#c9d4dc', 2); line(g, 16, 15, 17, 14, '#5a3a2a', 2);
  };
  E.KLP = (g, f, v) => { // kelp creeper: kelp bundle lobbing slime balls
    shadow(g, 11, 23, 8, 2); const sw = b(f) ? 1 : -1;
    for (let i = 0; i < 3; i++) { poly(g, [[5 + i * 5, 22], [3 + i * 5 + sw, 6 + i], [9 + i * 5 + sw, 4 + i * 2], [9 + i * 5, 22]]); fs(g, ['#2f7a3a', '#3f9a4a', '#2a6a34'][i]); }
    eyes(g, 11, 12, 3, true, '#e8ff9a'); if (v === 'w') { ell(g, 11, 3, 3.5, 3); fs(g, '#5fbf4a'); }
  };
  E.SQD = (g, f) => { // squid trickster: purple squid in a top hat, inky tentacles
    shadow(g, 12, 25, 9, 2);
    for (let i = 0; i < 4; i++) line(g, 6 + i * 4, 17, 5 + i * 4 + (b(f + i) ? 2 : -2), 24, '#8a4ab8', 2.4);
    ell(g, 12, 12, 8, 8); fs(g, '#a060d0'); dot(g, 8, 9, 1.4, '#d8b0f0'); dot(g, 16, 14, 1.2, '#d8b0f0');
    rr(g, 7, 0, 10, 6, 1); fs(g, '#222'); rr(g, 5, 5, 14, 2, 1); fs(g, '#222'); eyes(g, 12, 12, 3, false);
  };
  E.CRB = (g, f, v) => { // crab crusher: wide red crab, giant claws
    shadow(g, 13, 27, 11, 2); for (let i = 0; i < 3; i++) { line(g, 6, 20 + i * 2, 1, 24 + i * 2, '#a03028', 1.6); line(g, 20, 20 + i * 2, 25, 24 + i * 2, '#a03028', 1.6); }
    ell(g, 13, 18, 10, 7); fs(g, '#d8483a'); const c = v === 'w' ? -4 : 0;
    ell(g, 3, 9 + c, 4.5, 4); fs(g, '#e8584a'); ell(g, 23, 9 + c, 4.5, 4); fs(g, '#e8584a');
    line(g, 1, 7 + c, 5, 9 + c, OUT, 1); line(g, 25, 7 + c, 21, 9 + c, OUT, 1);
    line(g, 10, 12, 10, 8, OUT, 1.2); line(g, 16, 12, 16, 8, OUT, 1.2); eyes(g, 13, 8, 3, true);
  };
  E.PUF = (g, f, v) => { // puffer punk: spiky balloon fish with mohawk
    const s = v === 'c' ? 2 : b(f) * 0.6; shadow(g, 20, 32, 14, 3);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; line(g, 20 + Math.cos(a) * 12, 18 + Math.sin(a) * 11, 20 + Math.cos(a) * (16 + s), 18 + Math.sin(a) * (15 + s), '#c9a040', 2); }
    ell(g, 20, 18, 13 + s, 12 + s); fs(g, '#f0c850'); ell(g, 20, 23, 9, 5); fs(g, '#fff4c8', null);
    poly(g, [[16, 6], [20, -1], [24, 6]]); fs(g, '#ff3a8a'); eyes(g, 20, 15, 5, true); ell(g, 20, 22, 3, 2); fs(g, OUT);
    poly(g, [[33, 18], [39, 13], [39, 23]]); fs(g, '#e0b040');
  };
  E.SNL = (g, f) => { // shell-shield snail: spiral shell as a shield, slow
    shadow(g, 20, 32, 16, 3); rr(g, 3, 24, 34, 7, 3); fs(g, '#9ab8a8');
    ell(g, 22, 16, 13, 12); fs(g, '#c9a878'); g.strokeStyle = '#6a4a2a'; g.lineWidth = 2; g.beginPath();
    for (let t = 0; t < 12; t += 0.3) { const r = 11 - t * 0.85; g.lineTo(22 + Math.cos(t) * r, 16 + Math.sin(t) * r); } g.stroke();
    line(g, 6, 22, 4 + b(f), 12, '#9ab8a8', 3); line(g, 9, 22, 9, 13, '#9ab8a8', 3); dot(g, 4 + b(f), 11, 2.2, '#fff'); dot(g, 9, 12, 2.2, '#fff'); dot(g, 4 + b(f), 11, 1, OUT); dot(g, 9, 12, 1, OUT);
  };
  E.HRP = (g, f, v) => { // harpoon captain: sea captain with harpoon and beard
    shadow(g, 18, 40, 12, 3); legs(g, 18, 33, f, '#1a2a44', 5);
    rr(g, 9, 17, 18, 17, 4); fs(g, '#2a4a7a'); line(g, 12, 20, 12, 32, '#ffd166', 1.4); line(g, 24, 20, 24, 32, '#ffd166', 1.4);
    ell(g, 18, 11, 7, 7); fs(g, '#f0c8a0'); ell(g, 18, 16, 7, 4); fs(g, '#e8e8e8'); rr(g, 9, 2, 18, 5, 2); fs(g, '#1a2a44'); rr(g, 12, 0, 12, 3, 1); fs(g, '#fff'); eyes(g, 18, 10, 3, true);
    const k = v === 'w' ? 4 : 0; line(g, 30 - k, 40, 33 - k, 4, '#8a5a2a', 2.4); poly(g, [[33 - k, 0], [30 - k, 7], [36 - k, 7]]); fs(g, '#c9d4dc');
  };
  E.SHK = (g, f, v) => { // shark apron enforcer: hulking hammer-fin shark in a kitchen apron
    shadow(g, 23, 44, 17, 3); legs(g, 23, 38, f, '#3a4a5a', 7);
    rr(g, 7, 14, 32, 26, 9); fs(g, '#6a8aa8'); rr(g, 13, 20, 20, 19, 3); fs(g, '#f4f4f0');
    poly(g, [[23, 0], [17, 14], [29, 14]]); fs(g, '#5a7a98');
    poly(g, [[11, 26], [35, 26], [33, 30], [13, 30]]); fs(g, '#fff'); for (let i = 0; i < 6; i++) poly(g, [[13 + i * 4, 26], [15 + i * 4, 29], [17 + i * 4, 26]]), fs(g, '#fff', OUT, 0.6);
    eyes(g, 23, 20, 6, true, v === 'c' ? '#ff6a4a' : '#fff');
    ell(g, 4, 26, 4, 5); fs(g, '#6a8aa8'); ell(g, 42, 26, 4, 5); fs(g, '#6a8aa8');
  };
  E.LFF = (g, f, v) => { // Leviathan Fish Fryer (92×88): kraken in a deep-fryer pot, tentacles thrash, gets angrier by phase
    const rage = v === 'p3' ? 2 : v === 'p2' ? 1 : 0, sw = Math.sin(f * 1.6) * 3;
    shadow(g, 46, 85, 36, 5);
    for (let i = 0; i < 6; i++) { const x0 = 16 + i * 12, dir = i < 3 ? -1 : 1;
      g.strokeStyle = '#7a2a5a'; g.lineWidth = 7; g.beginPath(); g.moveTo(x0, 52); g.quadraticCurveTo(x0 + dir * 12 + sw, 64, x0 + dir * (18 + rage * 2), 76 - (i % 2) * 8); g.stroke();
      g.strokeStyle = '#c0507a'; g.lineWidth = 4; g.stroke(); }
    rr(g, 18, 44, 56, 30, 6); fs(g, '#8a96a4'); rr(g, 14, 42, 64, 7, 3); fs(g, '#5a6674');
    g.fillStyle = 'rgba(255,220,120,.55)'; for (let i = 0; i < 4; i++) g.fillRect(24 + i * 12, 50, 6, 18);
    ell(g, 46, 26, 24, 22); fs(g, rage === 2 ? '#d84a7a' : '#b8507a'); dot(g, 36, 16, 3, '#e8a0c0'); dot(g, 58, 22, 2.5, '#e8a0c0');
    rr(g, 32, 0, 28, 10, 3); fs(g, '#fff'); rr(g, 30, 8, 32, 5, 2); fs(g, '#f0f0f0');
    eyes(g, 46, 24, 8, true, rage === 2 ? '#ffd23f' : rage ? '#ffb0a0' : '#fff');
    ell(g, 46, 36, 7, 3); fs(g, OUT); if (rage) for (let i = 0; i < 3; i++) dot(g, 30 + i * 16, 46 - (f + i) % 3 * 3, 2.4, 'rgba(200,240,255,.8)');
  };

  /* ===================== KUM — Kumpir Komutanlığı ===================== */
  E.CRN = (g, f) => { // corn cadet: corn cob soldier with helmet
    shadow(g, 11, 23, 7, 2); legs(g, 11, 19, f, '#4a5a2a');
    rr(g, 5, 6, 12, 14, 5); fs(g, '#ffd23f'); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) dot(g, 8 + c * 3, 12 + r * 3, 1, '#e8b020');
    poly(g, [[4, 20], [2, 10], [7, 16]]); fs(g, '#6aa83a'); poly(g, [[18, 20], [20, 10], [15, 16]]); fs(g, '#6aa83a');
    ell(g, 11, 6, 7, 4); fs(g, '#5a6a3a'); eyes(g, 11, 9, 2.4, true);
  };
  E.POT = (g, f) => { // potato pirate: tiny potato with bandana + eye patch
    shadow(g, 8, 17, 6, 1.6); ell(g, 8, 10, 6.5, 5.5 + b(f) * 0.5); fs(g, '#c9a060'); dot(g, 5, 12, 0.8, '#8a6a3a'); dot(g, 11, 13, 0.8, '#8a6a3a');
    rr(g, 2, 4, 12, 3, 1); fs(g, '#d83a3a'); dot(g, 10, 9, 1.6, OUT); line(g, 8, 8, 13, 6, OUT, 0.8); dot(g, 5.5, 9, 1.4, '#fff'); dot(g, 5.8, 9.2, 0.7, OUT);
  };
  E.SNP = (g, f, v) => { // sauce sniper: ketchup bottle with a scope rifle
    shadow(g, 11, 25, 7, 2); legs(g, 11, 21, f, '#5a1a1a', 3);
    rr(g, 5, 8, 12, 14, 4); fs(g, '#d82a2a'); rr(g, 8, 3, 6, 6, 2); fs(g, '#f0f0f0'); rr(g, 6, 12, 10, 5, 1); fs(g, '#fff4c8');
    eyes(g, 11, 10, 2.4, true); const k = v === 'w' ? 1 : 0;
    line(g, 12, 16, 22, 15 - k, '#3a3a3a', 2.2); rr(g, 14, 12 - k, 5, 2, 1); fs(g, '#222');
  };
  E.BTR = (g, f, v) => { // butter bomber: butter block lobbing melted butter
    shadow(g, 11, 23, 8, 2); legs(g, 11, 19, f, '#8a6a20');
    rr(g, 3, 8, 16, 12, 2); fs(g, '#ffe680'); poly(g, [[3, 8], [7, 4], [23 - 4, 4], [19, 8]]); fs(g, '#fff2a8');
    g.fillStyle = '#f0c840'; g.fillRect(5, 18, 3, 3 + b(f)); g.fillRect(13, 18, 2, 2);
    eyes(g, 11, 13, 3, true); if (v === 'w') { ell(g, 11, 1.5, 3, 2.5); fs(g, '#ffd23f'); }
  };
  E.PSG = (g, f, v) => { // pickle sergeant: bumpy pickle with sergeant cap and baton
    shadow(g, 13, 27, 9, 2); legs(g, 13, 23, f, '#2a4a1a', 4);
    rr(g, 6, 6, 14, 19, 7); fs(g, '#6aa83a'); for (let i = 0; i < 5; i++) dot(g, 8 + (i * 7) % 11, 10 + i * 3, 1.1, '#8fd35a');
    rr(g, 5, 2, 16, 5, 2); fs(g, '#4a5a2a'); rr(g, 4, 6, 9, 2, 1); fs(g, '#2a3a1a'); dot(g, 13, 4, 1.4, '#ffd23f');
    eyes(g, 13, 11, 3, true); const k = v === 'w' ? -5 : 0; line(g, 21, 18, 25, 8 + k, '#3a2a1a', 2.6);
  };
  E.OPR = (g, f) => { // olive operative: black olive spy with sunglasses
    shadow(g, 11, 23, 7, 2); legs(g, 11, 19, f, '#1a1a22');
    ell(g, 11, 12, 7, 8); fs(g, '#2a2a34'); ell(g, 11, 12, 2.5, 3); fs(g, '#d83a3a');
    rr(g, 4, 7, 14, 3, 1); fs(g, '#111'); line(g, 4, 8, 2, 7, '#111', 1); dot(g, 8, 4, 1.4, '#7a8a9a');
  };
  E.CHC = (g, f, v) => { // cheddar corporal: thick cheddar wedge with a riot shield
    shadow(g, 20, 32, 15, 3); legs(g, 20, 27, f, '#8a6a20', 8);
    poly(g, [[4, 28], [36, 28], [36, 10], [12, 6]]); fs(g, '#f0a830'); [[14, 16], [26, 14], [30, 22], [18, 23]].forEach(([x, y]) => { ell(g, x, y, 2.4, 2); fs(g, '#d88a20', null); });
    rr(g, 2, 8, 6, 20, 2); fs(g, v === 'c' ? '#bfe9ff' : '#9aa8b8'); eyes(g, 24, 17, 4, true);
    rr(g, 12, 3, 18, 5, 2); fs(g, '#5a6a3a');
  };
  E.MSH = (g, f, v) => { // mash major: mashed-potato mound with officer's cap and medals
    shadow(g, 23, 44, 18, 3); legs(g, 23, 39, f, '#6a5a3a', 8);
    ell(g, 23, 30, 19, 13); fs(g, '#f4e8c8'); ell(g, 23, 20, 14, 10); fs(g, '#f8eed6'); ell(g, 23, 15, 5, 3); fs(g, '#ffe066');
    rr(g, 11, 3, 24, 7, 3); fs(g, '#4a5a2a'); rr(g, 9, 9, 16, 3, 1); fs(g, '#2a3a1a'); dot(g, 23, 6, 2, '#ffd23f');
    eyes(g, 23, 21, 6, true, v === 'c' ? '#ffb070' : '#fff');
    [16, 20, 24].forEach((x, i) => { rr(g, x, 31, 3, 5, 1); fs(g, ['#d83a3a', '#3a7ad8', '#ffd23f'][i]); });
  };
  E.TOP = (g, f, v) => { // topping tactician: kumpir-topping strategist with map board, casts buffs
    shadow(g, 15, 36, 10, 2.5); legs(g, 15, 31, f, '#3a2a1a', 4);
    rr(g, 7, 15, 16, 17, 4); fs(g, '#7a8a3a'); dot(g, 11, 20, 1.6, '#d83a3a'); dot(g, 18, 23, 1.6, '#ffd23f'); dot(g, 13, 27, 1.6, '#6aa83a');
    ell(g, 15, 10, 7, 6); fs(g, '#c9a060'); rr(g, 8, 2, 14, 5, 2); fs(g, '#4a5a2a'); eyes(g, 15, 10, 2.8, false);
    rr(g, 21, 12, 9, 11, 1); fs(g, '#f4e8c8'); line(g, 23, 15, 28, 20, '#d83a3a', 1); dot(g, 27, 15, 1, '#3a7ad8');
    if (v === 'c' || v === 'w') { g.strokeStyle = 'rgba(255,210,80,.8)'; g.lineWidth = 1.5; g.beginPath(); g.arc(15, 20, 14, 0, Math.PI * 2); g.stroke(); }
  };
  E.KGI = (g, f, v) => { // Kumpir General Iron Spud (90×90): armored giant potato; armor plates fall off in phase 3
    const rage = v === 'p3' ? 2 : v === 'p2' ? 1 : 0, bob = b(f) * 1.5;
    shadow(g, 45, 87, 34, 5); legs(g, 45, 80, f, '#3a3a2a', 16);
    ell(g, 45, 50 + bob, 32, 30); fs(g, '#c9a060'); [[30, 40], [58, 58], [40, 66], [62, 36]].forEach(([x, y]) => dot(g, x, y + bob, 2, '#8a6a3a'));
    if (rage < 2) { rr(g, 18, 44 + bob, 54, 22, 4); fs(g, '#8a96a4'); for (let i = 0; i < 5; i++) dot(g, 24 + i * 10, 48 + bob, 1.6, '#5a6674'); rr(g, 14, 36 + bob, 12, 10, 3); fs(g, '#7a8694'); rr(g, 64, 36 + bob, 12, 10, 3); fs(g, '#7a8694'); }
    else { rr(g, 20, 58 + bob, 14, 8, 2); fs(g, '#6a7684'); g.fillStyle = 'rgba(255,240,200,.6)'; g.fillRect(36, 46 + bob, 18, 4); }
    rr(g, 22, 10 + bob, 46, 16, 5); fs(g, '#4a5a2a'); rr(g, 16, 22 + bob, 58, 6, 2); fs(g, '#2a3a1a'); dot(g, 45, 17 + bob, 4, '#ffd23f');
    eyes(g, 45, 34 + bob, 9, true, rage === 2 ? '#ff6a4a' : rage ? '#ffd23f' : '#fff');
    line(g, 32, 42 + bob, 58, 42 + bob, '#5a3a1a', 3); // moustache
  };

  /* ===================== TAC — Taco Tornado ===================== */
  E.TRT = (g, f) => { // tortilla thief: rolled tortilla with bandit mask
    shadow(g, 11, 23, 7, 2); legs(g, 11, 19, f, '#6a4a2a');
    rr(g, 4, 5, 14, 15, 6); fs(g, '#f0d090'); for (let i = 0; i < 4; i++) dot(g, 7 + (i * 5) % 9, 8 + i * 3, 1, '#c9a050');
    rr(g, 4, 8, 14, 4, 1); fs(g, '#222'); dot(g, 8, 10, 1.2, '#fff'); dot(g, 14, 10, 1.2, '#fff');
    rr(g, 16, 13, 6, 5, 2); fs(g, '#8a6a3a'); dot(g, 19, 15, 1, '#ffd23f');
  };
  E.CAC = (g, f) => { // cactus critter: small round cactus with a flower
    shadow(g, 8, 17, 6, 1.6); ell(g, 8, 10, 6, 6.5 + b(f) * 0.4); fs(g, '#4aa83a');
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; line(g, 8 + Math.cos(a) * 5, 10 + Math.sin(a) * 5.5, 8 + Math.cos(a) * 7.5, 10 + Math.sin(a) * 8, '#e8f0c8', 0.8); }
    dot(g, 8, 3.5, 2, '#ff6fa8'); eyes(g, 8, 10, 2, true);
  };
  E.SKT = (g, f, v) => { // salsa skater: salsa jar on a skateboard
    const t = v === 'c' ? 1 : 0; shadow(g, 12, 21, 10, 2);
    rr(g, 1, 16, 22, 3, 1.5); fs(g, '#5a3a2a'); dot(g, 5, 20, 1.8, '#333'); dot(g, 19, 20, 1.8, '#333');
    rr(g, 5, 4 - t, 14, 12, 3); fs(g, '#d83a2a'); rr(g, 6, 2 - t, 12, 3, 1); fs(g, '#e8e0d0'); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(7, 6 - t, 2, 7);
    dot(g, 9, 12, 1.2, '#4aa83a'); dot(g, 15, 13, 1, '#f0d040'); eyes(g, 12, 8 - t, 2.4, true);
  };
  E.GUA = (g, f) => { // guac goo: green avocado blob leaving trails, pit in the middle
    shadow(g, 12, 25, 10, 2); const sq = b(f);
    poly(g, [[2, 24], [4, 10 + sq], [12, 3 + sq], [20, 10 + sq], [22, 24]]); fs(g, '#8ac84a'); ell(g, 12, 17, 4.5, 4.5); fs(g, '#8a5a2a');
    dot(g, 6, 22, 2, '#a8e070'); dot(g, 19, 23, 1.6, '#a8e070'); eyes(g, 12, 10 + sq, 3, true);
  };
  E.BEN = (g, f, v) => { // bean brawler: kidney bean boxer with gloves
    shadow(g, 13, 27, 9, 2); legs(g, 13, 23, f, '#4a1a1a', 4);
    ell(g, 13, 15, 8, 10); fs(g, '#8a2a2a'); ell(g, 10, 12, 2.5, 4); fs(g, '#a84a4a', null); eyes(g, 13, 12, 2.8, true);
    const k = v === 'w' ? -3 : 0; ell(g, 3, 16 + k, 3.6, 3.6); fs(g, '#d83a3a'); ell(g, 23, 16 + k, 3.6, 3.6); fs(g, '#d83a3a');
    rr(g, 7, 4, 12, 3, 1); fs(g, '#fff');
  };
  E.JAL = (g, f) => { // jalapeno jabber: jalapeno with flame hair
    shadow(g, 11, 23, 7, 2); legs(g, 11, 19, f, '#2a4a1a');
    rr(g, 6, 6, 10, 15, 5); fs(g, '#3a9a2a'); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(8, 9, 2, 8);
    line(g, 11, 6, 13, 1, '#5a7a2a', 2); poly(g, [[7, 6], [9, -1 + b(f)], [11, 4], [13, -1], [15, 6]]); fs(g, '#ff7a2a');
    eyes(g, 11, 11, 2.2, true);
  };
  E.QSO = (g, f, v) => { // queso drifter: bowl of molten cheese, drips
    shadow(g, 20, 32, 15, 3);
    ell(g, 20, 14, 15, 7); fs(g, '#ffcc40'); poly(g, [[5, 14], [35, 14], [31, 29], [9, 29]]); fs(g, '#c8603a');
    for (let i = 0; i < 4; i++) { rr(g, 8 + i * 7, 14, 3, 4 + ((f + i) % 3) * 2, 1.5); fs(g, '#ffcc40', null); }
    eyes(g, 20, 21, 5, true, v === 'c' ? '#ffd23f' : '#fff'); rr(g, 13, 2, 3, 10, 1); fs(g, '#f0d090'); rr(g, 24, 4, 3, 9, 1); fs(g, '#f0d090');
  };
  E.LUC = (g, f, v) => { // chili luchador: wrestler with chili mask and cape
    shadow(g, 18, 40, 12, 3); legs(g, 18, 33, f, '#3a1a4a', 5);
    poly(g, [[8, 16], [28, 16], [33, 38], [3, 38]]); fs(g, '#8a2ab8');
    rr(g, 10, 16, 16, 17, 5); fs(g, '#e8a070'); rr(g, 10, 26, 16, 5, 1); fs(g, '#ffd23f');
    ell(g, 18, 10, 8, 8); fs(g, '#d82a2a'); poly(g, [[12, 5], [18, 0], [24, 5]]); fs(g, '#3a9a2a'); poly(g, [[12, 8], [24, 8], [18, 12]]); fs(g, '#fff', OUT, 0.6);
    eyes(g, 18, 9, 3, true); const k = v === 'w' ? -4 : 0; ell(g, 6, 22 + k, 4, 4); fs(g, '#e8a070'); ell(g, 30, 22 + k, 4, 4); fs(g, '#e8a070');
  };
  E.FAJ = (g, f, v) => { // fajita phantom: smoky sizzling-pan ghost, fades while charging
    const a = v === 'c' ? 0.55 : 0.92; shadow(g, 15, 34, 10, 2.5);
    g.globalAlpha = a; poly(g, [[5, 30], [6, 12], [15, 2], [24, 12], [25, 30], [21, 26 + b(f) * 2], [15, 31], [9, 26 + b(f) * 2]]); fs(g, '#5a4a5a');
    rr(g, 7, 13, 16, 4, 1.5); fs(g, '#d8742a'); rr(g, 8, 17, 14, 3, 1); fs(g, '#4aa83a'); rr(g, 9, 20, 12, 2, 1); fs(g, '#ffd23f');
    g.globalAlpha = 1; eyes(g, 15, 9, 3, true, '#ffb04a');
    for (let i = 0; i < 3; i++) dot(g, 8 + i * 7, 2 - ((f + i) % 3), 1.6, 'rgba(220,220,220,.55)');
  };
  E.TOV = (g, f, v) => { // Tornado Overlord (94×94): whirling salsa vortex crowned with a giant taco
    const rage = v === 'p3' ? 2 : v === 'p2' ? 1 : 0, spin = f * 0.8;
    shadow(g, 47, 91, 34, 5);
    for (let i = 0; i < 7; i++) { const y = 84 - i * 9, w = 10 + i * 4.5, o = Math.sin(spin + i) * (3 + rage);
      ell(g, 47 + o, y, w, 5); fs(g, i % 2 ? (rage === 2 ? '#e8402a' : '#d8602a') : '#f0a040', null); }
    g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1.5; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(47, 60, 20 + i * 8, spin + i, spin + i + 1.4); g.stroke(); }
    poly(g, [[16, 28], [47, 4], [78, 28]]); fs(g, '#f0c060'); poly(g, [[20, 26], [47, 10], [74, 26]]); fs(g, '#4aa83a');
    for (let i = 0; i < 5; i++) dot(g, 30 + i * 8, 22, 2.4, i % 2 ? '#d83a2a' : '#ffd23f');
    eyes(g, 47, 40, 9, true, rage === 2 ? '#ffd23f' : rage ? '#ffb070' : '#fff');
    ell(g, 47, 50, 8, 3); fs(g, OUT);
    if (rage) for (let i = 0; i < 4; i++) dot(g, 14 + i * 22, 70 - ((f + i) % 3) * 6, 2.6, '#3a9a2a');
  };
}
