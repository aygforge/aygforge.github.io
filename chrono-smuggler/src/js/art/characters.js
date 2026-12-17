/* Character portrait generator — layered bust (counter view), 112x112 native pixels.
 * Identity is fixed by the spec; frames vary only expression / blink / mouth / breath.
 * Material slots: 1 skin, 2 hair, 3 outfit, 7 outfit2, 8 hat, 9 accessory. */
(function (G) {
  'use strict';
  const CS = G.CS, Art = CS.Art;
  const K = 4, W = 5, GL = 6;
  const SKIN = ['#f3d2b3', '#e9b991', '#d49b6b', '#b07849', '#8a5735', '#5f3b25', '#c8d4dc', '#9fd0b0'];
  const N = 112;
  Art.SKIN = SKIN;

  /* spec: body,skin,hair,hairColor,hat,hatColor,beard,glasses,outfit,c1,c2,acc,accColor,age,extra(+flags) */
  Art.parseLook = function (str) {
    const p = str.split(',').map((x) => x.trim());
    const col = (c, f) => (c && c !== '-' ? (c[0] === '#' ? c : '#' + c) : f);
    return {
      body: p[0], skin: +p[1], hair: p[2], hc: col(p[3], '#3a2a22'), hat: p[4], hatc: col(p[5], '#5a3a2a'), beard: p[6], glasses: p[7],
      outfit: p[8], c1: col(p[9], '#5a4a6a'), c2: col(p[10], '#c8b898'), acc: p[11], ac: col(p[12], '#e8b830'), age: +p[13] || 0, extra: p[14] || '',
    };
  };

  function body(d, L, by) {
    const w = { slim: 22, avg: 26, broad: 31, round: 29 }[L.body] || 26;
    const top = 74 + by;
    const sh = L.body === 'round' ? 4 : 0;
    d.P([56 - w - 1, N, 56 - w, top + 12 + sh, 56 - w + 6, top + 3, 56 - 9, top, 56 + 9, top, 56 + w - 6, top + 3, 56 + w, top + 12 + sh, 56 + w + 1, N], 3);
    d.O(56 - w + 7, top + 9 + sh, 8, 8, 3).O(56 + w - 7, top + 9 + sh, 8, 8, 3);
    if (L.body === 'round') d.O(56, N - 6, w - 2, 22, 3);
    const o = L.outfit;
    if (o === 'suit' || o === 'coat') {
      d.P([47, top, 56, top + 22, 65, top, 61, top - 1, 56, top + 10, 51, top - 1], 7);
      d.P([46, top, 56, top + 26, 50, N, 40, N, 42, top + 4], 3).P([66, top, 56, top + 26, 62, N, 72, N, 70, top + 4], 3);
      d.L(46, top + 1, 54, top + 24, 1, 13).L(66, top + 1, 58, top + 24, 1, 13);
      d.O(56, top + 30, 1.2, 1.2, 17).O(56, top + 30, 1.2, 1.2, K);
    } else if (o === 'vest') {
      d.P([47, top, 65, top, 63, N, 49, N], 7).P([47, top, 56, top + 14, 65, top], 21).L(56, top + 14, 56, N, 1, 17);
      [top + 18, top + 24, top + 30].forEach((y) => d.O(56, y, 1, 1, 9));
    } else if (o === 'toga') {
      d.P([56 - w, N, 56 - w + 2, top + 8, 56 - w / 2, top, 70, top + 2, 40, N], 7);
      d.L(42, top + 8, 66, top + 30, 1, 17).L(45, top + 18, 62, top + 34, 1, 17);
    } else if (o === 'robe' || o === 'kimono') {
      d.P([50, top, 56, top + 18, 62, top], 1).L(50, top, 60, N, 3, 7).L(62, top, 57, top + 12, 3, 7);
      if (o === 'kimono') d.R(56 - w + 4, top + 26, (w - 4) * 2, 6, 7).R(56 - w + 4, top + 28, (w - 4) * 2, 1, 9);
    } else if (o === 'armor') {
      d.R(56 - w + 3, top + 6, (w - 3) * 2, 26, 7);
      for (let i = 0; i < 4; i++) d.L(56 - w + 4, top + 10 + i * 6, 56 + w - 4, top + 10 + i * 6, 0.8, 17);
      d.O(56 - w + 5, top + 6, 7, 5, 7).O(56 + w - 5, top + 6, 7, 5, 7);
    } else if (o === 'jumpsuit') {
      d.R(52, top, 8, N - top, 7).R(54.5, top + 4, 3, N - top - 4, GL).L(56 - w + 4, top + 16, 56 + w - 4, top + 16, 1.4, 17);
      d.R(60, top + 20, 8, 5, 7);
    } else if (o === 'dress') {
      d.P([46, top, 66, top, 62, top + 10, 50, top + 10], 1).R(44, top + 8, 24, 3, 7).P([40, N, 46, top + 11, 66, top + 11, 72, N], 7);
      d.O(56, top + 4, 1.6, 1.6, 9);
    } else if (o === 'tunic') {
      d.P([48, top, 56, top + 9, 64, top], 1).L(56 - w + 3, top + 24, 56 + w - 3, top + 24, 3, 7).R(53, top + 23, 6, 4, 9);
    } else if (o === 'fur') {
      d.O(56 - w + 6, top + 4, 11, 7, 7).O(56 + w - 6, top + 4, 11, 7, 7).O(56, top + 2, 12, 5, 7);
      for (let i = 0; i < 9; i++) d.D(36 + i * 5, top + 4 + (i % 2) * 3, 17);
    } else if (o === 'apron') {
      d.P([46, top + 6, 66, top + 6, 68, N, 44, N], 7).L(46, top + 6, 50, top, 1.4, 7).L(66, top + 6, 62, top, 1.4, 7).R(51, top + 16, 10, 7, 17);
    }
    // neck
    d.R(50, 60, 12, top - 58, 1).R(50, 60, 12, 5, 11);
    const a = L.acc;
    if (a === 'bowtie') d.P([49, top + 1, 56, top + 4, 49, top + 7], 9).P([63, top + 1, 56, top + 4, 63, top + 7], 9).O(56, top + 4, 1.6, 1.6, 19);
    if (a === 'tie') d.P([54, top + 2, 58, top + 2, 59, top + 22, 56, top + 26, 53, top + 22], 9);
    if (a === 'scarf') d.O(56, top + 1, 13, 5, 9).R(58, top + 2, 6, 18, 9).L(59, top + 6, 63, top + 6, 0.6, 19);
    if (a === 'necklace') { for (let i = 0; i < 9; i++) d.O(47 + i * 2.2, top + 5 + Math.sin(i / 8 * Math.PI) * 6, 1.2, 1.2, 9); }
    if (a === 'badge') { d.star(66, top + 14, 4, 1.8, 5, -Math.PI / 2, 9); }
    if (a === 'pendant') { d.L(50, top, 56, top + 10, 0.6, 19).L(62, top, 56, top + 10, 0.6, 19).O(56, top + 12, 3, 3.5, 9).O(56, top + 12, 1.2, 1.2, GL); }
    if (a === 'collarE') { for (let r = 0; r < 3; r++) d.A(56, top - 4, 16 - r * 3, 13 - r * 3, 15, 165, r % 2 ? 9 : 7); }
    if (a === 'monobadge') d.R(64, top + 12, 6, 4, GL);
  }

  function head(d, L, hy, F) {
    const cx = 56, cy = 44 + hy;
    let ty;
    const shape = L.extra.includes('long') ? [16.5, 22.5] : L.extra.includes('wide') ? [19.5, 20] : [18, 21];
    // hair back (long styles)
    if (['long', 'braids', 'ponytail', 'bun_long', 'wavy'].includes(L.hair)) {
      d.O(cx, cy + 2, shape[0] + 5, shape[1] + 3, 2);
      if (L.hair !== 'ponytail') d.R(cx - shape[0] - 5, cy, (shape[0] + 5) * 2, L.hair === 'wavy' ? 22 : 28, 2);
      if (L.hair === 'braids') { d.T([[cx - 18, cy + 10], [cx - 20, cy + 30], [cx - 19, cy + 40]], 3, 2.4, 2); d.T([[cx + 18, cy + 10], [cx + 20, cy + 30], [cx + 19, cy + 40]], 3, 2.4, 2); }
    }
    if (L.hair === 'ponytail') d.T([[cx + 10, cy - 14], [cx + 22, cy - 10], [cx + 25, cy + 6], [cx + 22, cy + 18]], 4, 2.5, 2);
    // ears
    d.O(cx - shape[0], cy + 1, 3.4, 5, 1).O(cx + shape[0], cy + 1, 3.4, 5, 1).O(cx - shape[0], cy + 1, 1.4, 2.6, 11).O(cx + shape[0], cy + 1, 1.4, 2.6, 11);
    if (L.extra.includes('robot')) { d.R(cx - shape[0] - 3, cy - 4, 5, 10, 8).R(cx + shape[0] - 2, cy - 4, 5, 10, 8); }
    // face
    d.O(cx, cy, shape[0], shape[1], 1);
    if (L.extra.includes('jaw')) d.R(cx - shape[0] + 2, cy + 4, (shape[0] - 2) * 2, 12, 1);
    // hair front
    const H = L.hair; ty = cy - shape[1];
    const dome = () => { d.A(cx, cy - 2, shape[0] + 2, 0, 180, 360, 2, (shape[1] + 1) / (shape[0] + 2)); d.R(cx - shape[0] - 2, cy - 3, 4, 8, 2).R(cx + shape[0] - 2, cy - 3, 4, 8, 2); d.O(cx, cy + 1, shape[0] - 2.5, shape[1] - 11, 1); };
    if (H !== 'bald' && H !== 'none') {
      if (H === 'short' || H === 'long' || H === 'braids' || H === 'ponytail' || H === 'wavy') {
        dome(); d.P([cx - 9, cy - 13, cx + 11, cy - 13, cx + 5, cy - 9.5, cx - 3, cy - 10.5], 2);
        if (H === 'wavy') for (let i = 0; i < 4; i++) d.O(cx - 15 + i * 10, cy - 9, 4, 3, 2);
      } else if (H === 'slick') {
        dome(); d.L(cx - 4, ty + 3, cx + 12, ty + 7, 0.6, 22);
      } else if (H === 'spiky') {
        dome();
        for (let i = 0; i < 6; i++) d.P([cx - 15 + i * 6, ty + 8, cx - 12 + i * 6, ty - 6 + (i % 2) * 3, cx - 9 + i * 6, ty + 8], 2);
      } else if (H === 'bun' || H === 'bun_long') {
        dome(); d.O(cx, ty - 4, 7, 6, 2).R(cx - 5, ty - 1, 10, 2, 9);
      } else if (H === 'curly') {
        for (let i = 0; i < 9; i++) d.O(cx - 16 + i * 4, ty + 4 + Math.abs(i - 4) * 1.2, 4.6, 4.6, 2);
        d.O(cx - 17, cy - 2, 4, 6, 2).O(cx + 17, cy - 2, 4, 6, 2);
      } else if (H === 'mohawk') {
        d.R(cx - 4, ty - 8, 8, 16, 2).A(cx, cy - 3, shape[0] + 1, 0, 200, 340, 12);
      } else if (H === 'topknot') {
        dome(); d.R(cx - shape[0] + 5, ty + 1, (shape[0] - 5) * 2, 7, 1).O(cx, ty - 1, 3.5, 3, 2).R(cx - 1.5, ty - 9, 3, 7, 2);
      } else if (H === 'thin') {
        d.A(cx, cy - 2, shape[0] + 1.5, shape[0] - 2, 170, 230, 2).A(cx, cy - 2, shape[0] + 1.5, shape[0] - 2, 310, 370, 2);
      }
    }
    // cheeks / age
    if (L.age >= 1) { d.L(cx - 10, cy + 6, cx - 8, cy + 10, 0.6, 11).L(cx + 10, cy + 6, cx + 8, cy + 10, 0.6, 11); }
    if (L.age >= 2) { d.L(cx - 8, cy - 11, cx + 8, cy - 11, 0.5, 11).L(cx - 13, cy - 2, cx - 11, cy - 1, 0.5, 11).L(cx + 13, cy - 2, cx + 11, cy - 1, 0.5, 11); }
    if (L.extra.includes('blush')) { d.O(cx - 10, cy + 6, 3, 1.6, 21).O(cx + 10, cy + 6, 3, 1.6, 21); }
    if (L.extra.includes('freckles')) [[-9, 4], [-11, 6], [-7, 6], [9, 4], [11, 6], [7, 6]].forEach(([x, y]) => d.D(cx + x, cy + y, 11));
    if (L.extra.includes('scar')) d.L(cx + 6, cy - 8, cx + 10, cy + 2, 0.7, 31);
    if (L.extra.includes('paint')) { d.L(cx - 14, cy - 3, cx - 6, cy - 3, 1.4, 9).L(cx + 14, cy - 3, cx + 6, cy - 3, 1.4, 9); }
    if (L.extra.includes('robot')) { d.L(cx - shape[0] + 2, cy + 2, cx - 6, cy + 2, 0.6, 31).L(cx + shape[0] - 2, cy + 2, cx + 6, cy + 2, 0.6, 31); }

    // eyes
    const ey = cy - 2, ex = 6.5;
    const expr = F.expr;
    const lookX = expr === 'think' ? 1.2 : 0, lookY = expr === 'think' ? -1 : 0;
    if (F.blink) { d.L(cx - ex - 2, ey, cx - ex + 2, ey, 0.9, 31).L(cx + ex - 2, ey, cx + ex + 2, ey, 0.9, 31); }
    else if (L.extra.includes('robot')) { d.R(cx - ex - 3, ey - 2, 6, 4, K).R(cx + ex - 3, ey - 2, 6, 4, K).R(cx - ex - 2 + lookX, ey - 1, 4, 2, GL).R(cx + ex - 2 + lookX, ey - 1, 4, 2, GL); }
    else {
      const eh = expr === 'surprise' ? 2.6 : expr === 'happy' ? 1.4 : 2;
      d.O(cx - ex, ey, 3, eh, W).O(cx + ex, ey, 3, eh, W);
      const pr = expr === 'surprise' ? 1 : 1.4;
      d.O(cx - ex + 0.6 + lookX, ey + 0.3 + lookY, pr, Math.min(pr, eh), K).O(cx + ex + 0.6 + lookX, ey + 0.3 + lookY, pr, Math.min(pr, eh), K);
      if (expr === 'happy') { d.R(cx - ex - 3, ey + 0.6, 6, 2, 1).R(cx + ex - 3, ey + 0.6, 6, 2, 1); }
    }
    // brows
    const bc = L.hair === 'bald' && !L.beard ? 11 : 12, by = ey - 5;
    const brow = {
      neutral: [[-9, 0, -4, 0], [4, 0, 9, 0]], happy: [[-9, -1, -4, -2], [4, -2, 9, -1]], doubt: [[-9, 0, -4, 0], [4, -3, 9, -1.5]],
      surprise: [[-9, -3, -4, -4], [4, -4, 9, -3]], angry: [[-9, -2, -3.5, 1], [3.5, 1, 9, -2]], think: [[-9, -1, -4, -1], [4, -3, 9, -2]],
    }[expr] || [[-9, 0, -4, 0], [4, 0, 9, 0]];
    brow.forEach(([a, b, c, e]) => d.L(cx + a, by + b, cx + c, by + e, 1.4, bc));
    // nose
    if (!L.extra.includes('robot')) d.P([cx, ey + 3, cx + 1.8, ey + 7.6, cx - 1.2, ey + 7.6], 11).D(cx - 1.6, ey + 7, 31);
    // mouth
    const my = cy + 11;
    const open = F.mouth;
    if (open === 2 || expr === 'surprise') d.O(cx, my + 0.5, expr === 'surprise' ? 2.2 : 3.2, expr === 'surprise' ? 2.6 : 2, 31);
    else if (open === 1) { d.O(cx, my, 3.6, 1.4, 31).R(cx - 2, my - 0.8, 4, 0.8, W); }
    else if (expr === 'happy') d.A(cx, my - 2.2, 4.6, 3.4, 20, 160, 31);
    else if (expr === 'angry') d.A(cx, my + 3.4, 4.2, 3, 200, 340, 31);
    else if (expr === 'doubt') d.L(cx - 3, my + 0.5, cx + 3.5, my - 0.8, 0.9, 31);
    else if (expr === 'think') d.L(cx - 1, my, cx + 3, my, 0.9, 31);
    else d.L(cx - 3.4, my, cx + 3.4, my, 0.9, 31);
    if (expr === 'angry' && !F.blink) d.L(cx - 13, ey - 8, cx - 12, ey - 6, 0.5, 11);

    // facial hair
    const bh = L.beard;
    if (bh === 'mustache' || bh === 'handlebar') {
      d.P([cx - 6, my - 2, cx + 6, my - 2, cx + 4, my - 4.2, cx - 4, my - 4.2], 2);
      if (bh === 'handlebar') { d.T([[cx + 5, my - 3], [cx + 9, my - 2], [cx + 10, my - 5]], 1.2, 0.8, 2); d.T([[cx - 5, my - 3], [cx - 9, my - 2], [cx - 10, my - 5]], 1.2, 0.8, 2); }
    }
    if (bh === 'full' || bh === 'long') {
      d.P([cx - shape[0] + 1, cy + 1, cx - 7, my - 3, cx + 7, my - 3, cx + shape[0] - 1, cy + 1, cx + 10, cy + 18 + (bh === 'long' ? 10 : 0), cx, cy + 23 + (bh === 'long' ? 12 : 0), cx - 10, cy + 18 + (bh === 'long' ? 10 : 0)], 2);
      d.R(cx - 5, my - 1.2, 10, 3, 1);
      if (open === 2 || expr === 'surprise') d.O(cx, my + 0.5, 3, 1.6, 31); else d.L(cx - 3, my, cx + 3, my, 0.9, 31);
      if (bh === 'long') { d.L(cx - 3, cy + 26, cx - 2, cy + 33, 0.6, 12); d.L(cx + 3, cy + 26, cx + 2, cy + 33, 0.6, 12); }
    }
    if (bh === 'goatee') { d.P([cx - 3, my + 3, cx + 3, my + 3, cx + 2, my + 9, cx - 2, my + 9], 2); d.P([cx - 5, my - 2, cx + 5, my - 2, cx + 4, my - 3.6, cx - 4, my - 3.6], 2); }
    if (bh === 'stubble') { for (let i = 0; i < 14; i++) d.D(cx - 9 + (i * 7) % 18, my + 2 + (i * 3) % 6, 11); }
    if (bh === 'sideburns') { d.R(cx - shape[0], cy - 6, 4, 14, 2).R(cx + shape[0] - 4, cy - 6, 4, 14, 2); }

    // glasses
    const gl = L.glasses;
    if (gl === 'round') { d.ER(cx - ex, ey, 4.6, 4.2, 1, 9).ER(cx + ex, ey, 4.6, 4.2, 1, 9).L(cx - 2, ey, cx + 2, ey, 0.8, 9); }
    if (gl === 'square') { d.R(cx - ex - 4.5, ey - 3.5, 9, 7, 9).R(cx - ex - 3.5, ey - 2.5, 7, 5, 0); d.R(cx + ex - 4.5, ey - 3.5, 9, 7, 9).R(cx + ex - 3.5, ey - 2.5, 7, 5, 0); }
    if (gl === 'square') { /* redraw eyes inside */ d.O(cx - ex, ey, 2.8, 1.8, W).O(cx + ex, ey, 2.8, 1.8, W).O(cx - ex + 0.6 + lookX, ey + 0.3, 1.2, 1.2, K).O(cx + ex + 0.6 + lookX, ey + 0.3, 1.2, 1.2, K); if (F.blink) { d.R(cx - ex - 3, ey - 2, 6, 4, 1).R(cx + ex - 3, ey - 2, 6, 4, 1).L(cx - ex - 2, ey, cx - ex + 2, ey, 0.9, 31).L(cx + ex - 2, ey, cx + ex + 2, ey, 0.9, 31); } }
    if (gl === 'monocle') { d.ER(cx + ex, ey, 4.8, 4.8, 1, 9).L(cx + ex + 4, ey + 3, cx + ex + 8, ey + 24, 0.5, 19); }
    if (gl === 'goggles') { d.L(cx - shape[0], ey - 1, cx + shape[0], ey - 1, 2, 18).O(cx - ex, ey - 1, 4.6, 4, 9).O(cx + ex, ey - 1, 4.6, 4, 9).O(cx - ex, ey - 1, 3, 2.6, 29).O(cx + ex, ey - 1, 3, 2.6, 29); }
    if (gl === 'visor') { d.R(cx - shape[0] - 1, ey - 4, (shape[0] + 1) * 2, 7, 9).R(cx - shape[0] + 1, ey - 2.5, shape[0] * 2 - 2, 3, GL); }
    if (gl === 'shades') { d.R(cx - ex - 4, ey - 2.5, 8, 5, K).R(cx + ex - 4, ey - 2.5, 8, 5, K).L(cx - 2, ey - 1, cx + 2, ey - 1, 0.8, K).D(cx - ex - 2, ey - 1.6, W); }

    // hats
    const h = L.hat;
    if (h === 'cowboy') { d.O(cx, ty + 6, 27, 5, 8).P([cx - 14, ty + 6, cx - 12, ty - 10, cx - 4, ty - 12, cx, ty - 8, cx + 4, ty - 12, cx + 12, ty - 10, cx + 14, ty + 6], 8).R(cx - 14, ty + 1, 28, 3, 9); }
    if (h === 'tophat') { d.O(cx, ty + 5, 22, 4, 8).R(cx - 12, ty - 20, 24, 25, 8).O(cx, ty - 20, 12, 2.5, 18).R(cx - 12, ty, 24, 3, 9); }
    if (h === 'bowler') { d.O(cx, ty + 5, 21, 3.6, 8).O(cx, ty, 14, 11, 8).R(cx - 14, ty + 1, 28, 3, 9); d.R(cx - 15, ty + 4, 30, 6, 0); d.O(cx, ty + 5, 21, 3.6, 8); }
    if (h === 'laurel') { for (let i = 0; i < 6; i++) { d.OR(cx - 15 + i * 2.5, ty + 8 - i * 1.6, 1.6, 3, -0.8, 8); d.OR(cx + 15 - i * 2.5, ty + 8 - i * 1.6, 1.6, 3, 0.8, 8); } }
    if (h === 'helm') { d.A(cx, cy - 4, shape[0] + 3, 0, 180, 360, 8, 1.15).R(cx - shape[0] - 3, cy - 6, (shape[0] + 3) * 2, 4, 18).R(cx - 1.5, cy - 6, 3, 10, 8); }
    if (h === 'hornhelm') { d.A(cx, cy - 4, shape[0] + 3, 0, 180, 360, 8, 1.15).R(cx - shape[0] - 3, cy - 6, (shape[0] + 3) * 2, 4, 18); d.T([[cx - 16, cy - 14], [cx - 24, cy - 20], [cx - 24, cy - 30]], 3, 1, 9); d.T([[cx + 16, cy - 14], [cx + 24, cy - 20], [cx + 24, cy - 30]], 3, 1, 9); }
    if (h === 'nemes') { d.P([cx - 22, cy + 20, cx - 19, cy - 8, cx - 12, ty - 3, cx + 12, ty - 3, cx + 19, cy - 8, cx + 22, cy + 20, cx + 14, cy + 20, cx + 15, cy - 6, cx - 15, cy - 6, cx - 14, cy + 20], 8); for (let i = 0; i < 5; i++) { d.R(cx - 21, cy - 4 + i * 5, 6, 2, 9); d.R(cx + 15, cy - 4 + i * 5, 6, 2, 9); } d.R(cx - 15, cy - 9, 30, 3, 9); d.O(cx, cy - 12, 2, 2, 9); }
    if (h === 'kasa') { d.P([cx - 30, ty + 8, cx, ty - 12, cx + 30, ty + 8], 8).O(cx, ty + 8, 30, 3, 8); for (let i = 0; i < 4; i++) d.L(cx, ty - 10, cx - 24 + i * 16, ty + 8, 0.5, 18); }
    if (h === 'cap') { d.A(cx, cy - 6, shape[0] + 1.5, 0, 180, 360, 8, 0.95).P([cx + 6, cy - 8, cx + 28, cy - 7, cx + 26, cy - 4, cx + 6, cy - 5], 18); d.O(cx, ty, 1.6, 1.6, 9); }
    if (h === 'hood') { d.A(cx, cy + 2, shape[0] + 7, shape[0] + 1, 180, 360, 8, 1.4).R(cx - shape[0] - 7, cy + 2, 6, 24, 8).R(cx + shape[0] + 1, cy + 2, 6, 24, 8); }
    if (h === 'beret') { d.OR(cx - 3, ty + 1, 17, 6, -0.12, 8).O(cx - 3, ty - 4, 1.6, 1.6, 8); }
    if (h === 'headband') { d.R(cx - shape[0], cy - 12, shape[0] * 2, 4, 8).O(cx, cy - 10, 2.2, 2.2, 9); if (L.extra.includes('feather')) d.OR(cx + 14, ty - 3, 2, 7, 0.4, 9); }
    if (h === 'turban') { d.O(cx, ty + 2, 19, 11, 8); for (let i = 0; i < 3; i++) d.A(cx, ty + 12, 19 - i, 16 - i, 200 + i * 10, 330, 18); d.O(cx, ty, 2.8, 2.8, 9); }
    if (h === 'antenna') { d.L(cx - 9, ty + 4, cx - 13, ty - 10, 1, 8).O(cx - 13, ty - 11, 2, 2, GL).L(cx + 9, ty + 4, cx + 13, ty - 10, 1, 8).O(cx + 13, ty - 11, 2, 2, GL); }
    if (h === 'eboshi') { d.P([cx - 10, ty + 4, cx - 6, ty - 18, cx + 6, ty - 22, cx + 10, ty + 4], 8).R(cx - 11, ty + 2, 22, 3, 18); }
    if (h === 'crown') { d.P([cx - 13, ty + 4, cx - 13, ty - 8, cx - 7, ty - 2, cx, ty - 11, cx + 7, ty - 2, cx + 13, ty - 8, cx + 13, ty + 4], 8).O(cx, ty, 1.8, 1.8, 9); }
    if (h === 'halo') { d.ER(cx, ty - 7, 13, 3.4, 1.2, GL); }
    if (h === 'flowers') { [[-12, 0], [-6, -4], [0, -5], [6, -4], [12, 0]].forEach(([x, y], i) => d.O(cx + x, ty + 3 + y, 2.6, 2.6, i % 2 ? 9 : 8)); }
    if (h === 'pith') { d.O(cx, ty + 6, 24, 4.5, 8).O(cx, ty, 15, 11, 8).R(cx - 15, ty + 3, 30, 3, 9).R(cx - 25, ty + 7, 50, 6, 0); d.O(cx, ty + 6, 24, 3, 8); }
  }

  const frameCache = new Map();
  /* F = {expr, blink, mouth, breath} */
  Art.drawCharacter = function (id, look, F) {
    const key = id + '|' + F.expr + '|' + (F.blink ? 1 : 0) + '|' + (F.mouth | 0) + '|' + (F.breath ? 1 : 0);
    let c = frameCache.get(key);
    if (c) return c;
    const L = typeof look === 'string' ? Art.parseLook(look) : look;
    const d = new Art.PB(N, N);
    const by = F.breath ? -1 : 0;
    body(d, L, by);
    head(d, L, F.breath ? -1 : 0, F);
    const skin = SKIN[L.skin] || SKIN[1];
    const pal = Art.makePal([skin, L.hc || '#3a2a22', L.c1, L.c2, L.hatc || L.c2, L.ac || '#e8b830'], L.extra.includes('glowR') ? '#ff6a4a' : '#9ff6ff');
    pal.shiny = [false, false, false, false, false, true];
    c = Art.toCanvas(Art.render(d, pal, { soft: true }), N);
    if (frameCache.size > 900) frameCache.clear();
    frameCache.set(key, c);
    return c;
  };
  Art.CHAR_SIZE = N;
})(typeof window !== 'undefined' ? window : globalThis);
