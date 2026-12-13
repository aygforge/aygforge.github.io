// V1.7 Enemy Diversity — procedural pixel art for the 8 new enemies, 3 projectiles and the attack-class icons.
// Same pipeline as tools/gen-assets.mjs (Px canvas, light-from-upper-left shading, 2×2 eyes, dark outline); every
// sprite has its own silhouette and a class read (scope/cannon = ranged, wings = flying, forward-leaning ram = charger).
// Flying enemies get two wing frames (<id>.png wings up, <id>_f2.png wings down). No external / AI / downloaded art.

export function v17Sheet({ Px, eyes }) {
  const OUT = '#24141a';
  const mouth = (p, x, y, w, c = '#3a1a14') => p.hline(x, x + w - 1, y, c);

  // ---------------------------------------------------------------- ranged
  // Tuz Nişancısı: salt shaker with a perforated metal cap, brass scope over one eye and a short barrel to the left
  {
    const p = new Px(18, 21);
    p.rect(5, 7, 10, 12, '#f4f6fa');
    p.rect(5, 7, 2, 12, '#ffffff');
    p.rect(13, 7, 2, 12, '#c8d0dc');
    p.hline(5, 14, 18, '#aeb8c6');
    p.ball(10, 5, 5, 3.2, '#9aa4b2', '#d0d8e2', '#66707e', '#ffffff');
    for (const x of [8, 10, 12]) p.set(x, 4, '#3a4048');
    p.rect(0, 12, 5, 2, '#5a606a'); // barrel
    p.set(0, 12, '#2a2e34');
    p.rect(4, 11, 2, 4, '#7a808a');
    eyes(p, 7, 11, 11, { angry: true });
    for (const [x, y] of [[10, 10], [13, 10], [10, 13], [13, 13]]) p.set(x, y, '#d8a630'); // scope ring
    p.hline(11, 12, 10, '#d8a630');
    p.hline(11, 12, 13, '#d8a630');
    mouth(p, 8, 15, 3);
    for (const [x, y] of [[7, 17], [12, 9], [9, 16]]) p.set(x, y, '#e4e8f0'); // salt grains
    p.outline(OUT);
    p.save('enemies/salt_sniper.png');
  }
  // Acı Biber Topçusu: a chili riding a small cast-iron mortar on a wheel; the mortar mouth points up-left
  {
    const p = new Px(22, 21);
    p.ball(13, 8, 3.4, 6.5, '#e02e22', '#ff6a50', '#9a1a14', '#ffd0c0');
    for (let i = -2; i <= 2; i++) p.set(13 + i, 1 + Math.abs(i) * 0.5, '#3a8a2a');
    eyes(p, 11, 14, 7, { angry: true });
    mouth(p, 12, 10, 3);
    p.rect(3, 12, 12, 5, '#4a4f58'); // mortar body
    p.rect(3, 12, 12, 1, '#7a808a');
    p.rect(1, 10, 4, 4, '#3a3f48'); // mouth / muzzle
    p.set(1, 10, '#1a1c20');
    p.set(2, 10, '#1a1c20');
    p.ball(9, 18, 2.6, 2.6, '#8a5a2a', '#b88050', '#5a3410');
    p.ball(16, 18, 2.6, 2.6, '#8a5a2a', '#b88050', '#5a3410');
    p.set(9, 18, '#2a1a10');
    p.set(16, 18, '#2a1a10');
    p.outline(OUT);
    p.save('enemies/chili_artillery.png');
  }
  // Sos Bombacısı: round bomb-like sauce flask with goggles, a nozzle and a lit fuse
  {
    const p = new Px(18, 22);
    p.ball(9, 14, 7, 6.6, '#c8302a', '#ff6a5a', '#7a1410', '#ffffff');
    p.rect(4, 13, 10, 3, '#f4ead8'); // label band
    p.hline(4, 13, 13, '#ffffff');
    p.rect(7, 4, 4, 4, '#7a1410'); // nozzle
    p.rect(8, 2, 2, 2, '#3a3f48');
    p.set(10, 1, '#ffd84a'); // spark
    p.set(11, 0, '#fff0a0');
    p.set(11, 1, '#ff9a3a');
    p.rect(4, 9, 10, 3, '#3a3f48'); // goggles strap
    eyes(p, 5, 11, 9, { angry: false });
    p.set(7, 9, '#8fc6f0');
    p.set(13, 9, '#8fc6f0');
    mouth(p, 8, 17, 3);
    p.outline(OUT);
    p.save('enemies/sauce_bomber.png');
  }

  // ---------------------------------------------------------------- flying (2 wing frames each)
  const wing = (p, x, y, dir, up, cols) => {
    // dir -1 = left wing, +1 = right wing; feathered fan, 3 rows
    const [a, b, c] = cols;
    const rows = up ? [[0, 5], [1, 4], [2, 3]] : [[2, 3], [3, 4], [4, 5]];
    rows.forEach(([dy, len], r) => {
      for (let i = 0; i < len; i++) p.set(x + dir * i, y + (up ? -dy + Math.floor(i / 2) : dy - 2 + Math.floor(i / 3)), r === 0 ? a : r === 1 ? b : c);
    });
  };
  // Kanatlı Mantar: small red-capped mushroom with white feathered wings and a pointed tail
  for (const up of [true, false]) {
    const p = new Px(26, 20);
    wing(p, 6, 8, -1, up, ['#ffffff', '#e8eef6', '#c0ccd8']);
    wing(p, 19, 8, 1, up, ['#ffffff', '#e8eef6', '#c0ccd8']);
    p.ball(13, 13, 3.2, 4, '#efe2c4', '#fff6e2', '#c9b48e');
    p.ball(13, 7, 6.4, 4.6, '#d8452f', '#f07a5a', '#902a1a', '#ffffff');
    p.hline(7, 19, 10, '#902a1a');
    for (const [x, y] of [[10, 5], [15, 4], [13, 7]]) p.rect(x, y, 2, 1, '#fff4e2');
    eyes(p, 11, 14, 13, { angry: true });
    mouth(p, 12, 16, 2);
    p.outline(OUT);
    p.save(`enemies/flying_mushroom${up ? '' : '_f2'}.png`);
  }
  // Uçan Susam: a sesame seed with translucent bug wings and two antennae
  for (const up of [true, false]) {
    const p = new Px(22, 18);
    wing(p, 6, 8, -1, up, ['#e8f6ff', '#bfe4fa', '#8fc6f0']);
    wing(p, 15, 8, 1, up, ['#e8f6ff', '#bfe4fa', '#8fc6f0']);
    p.ball(11, 10, 4.4, 6, '#f4e6c2', '#ffffff', '#c8b488', '#ffffff');
    p.set(11, 3, '#c8b488');
    p.set(9, 2, '#5a4a2a');
    p.set(8, 1, '#5a4a2a');
    p.set(13, 2, '#5a4a2a');
    p.set(14, 1, '#5a4a2a');
    eyes(p, 9, 12, 9, { angry: true });
    mouth(p, 10, 12, 2, '#5a3a20');
    p.outline(OUT);
    p.save(`enemies/flying_sesame${up ? '' : '_f2'}.png`);
  }
  // Kraliyet Uçan Noodle: a golden noodle coil with a crown and big golden wings
  for (const up of [true, false]) {
    const p = new Px(28, 20);
    wing(p, 7, 9, -1, up, ['#fff0a0', '#ffd84a', '#c0902a']);
    wing(p, 20, 9, 1, up, ['#fff0a0', '#ffd84a', '#c0902a']);
    p.ball(14, 12, 7.5, 4.2, '#f4c84a', '#ffe89a', '#c0902a', '#ffffff');
    for (const x of [9, 12, 15, 18]) p.vline(x, 9, 15, '#e0a83a'); // noodle strands
    p.rect(10, 4, 9, 2, '#ffd84a'); // crown
    for (const x of [10, 14, 18]) p.set(x, 3, '#fff0a0');
    p.set(14, 4, '#d8303a');
    eyes(p, 11, 15, 11, { angry: true });
    mouth(p, 13, 14, 3);
    p.outline(OUT);
    p.save(`enemies/royal_flying_noodle${up ? '' : '_f2'}.png`);
  }

  // ---------------------------------------------------------------- chargers (leaning to the LEFT, toward the chef)
  // Hücumcu Zeytin: green olive in a dented iron helmet with a forward spike
  {
    const p = new Px(20, 16);
    p.ball(11, 9, 6.6, 5.4, '#5a6a2a', '#8a9a3e', '#34401a', '#e8f0c0');
    p.rect(6, 3, 10, 3, '#7a808a'); // helmet
    p.hline(6, 15, 3, '#b0b8c4');
    p.rect(2, 4, 4, 2, '#9aa4b2'); // spike
    p.set(1, 5, '#d0d8e2');
    p.set(0, 5, '#d0d8e2');
    p.set(13, 11, '#d84a3a'); // pimento
    p.set(14, 11, '#d84a3a');
    eyes(p, 7, 10, 7, { angry: true });
    mouth(p, 7, 11, 3);
    p.outline(OUT);
    p.save('enemies/charging_olive.png');
  }
  // Hücumcu Havuç: a carrot lying flat like a battering ram, tip forward, leafy tail behind
  {
    const p = new Px(24, 14);
    for (let x = 1; x <= 18; x++) {
      const half = Math.max(0.6, ((x - 1) / 17) * 4.6);
      for (let y = Math.round(7 - half); y <= Math.round(7 + half); y++) {
        const c = y <= 7 - half + 1 ? '#ffb060' : y >= 7 + half - 1 ? '#b85a14' : '#f08a2a';
        p.set(x, y, c);
      }
    }
    for (const x of [6, 10, 14]) p.vline(x, 6, 8, '#c86a1a'); // ridges
    for (const [x, y] of [[19, 4], [20, 3], [21, 2], [19, 7], [21, 7], [22, 6], [19, 10], [20, 11], [21, 12]]) p.set(x, y, '#4caf3a');
    p.set(20, 5, '#2e7d32');
    p.set(20, 9, '#2e7d32');
    eyes(p, 11, 14, 5, { angry: true });
    mouth(p, 11, 9, 3);
    p.outline(OUT);
    p.save('enemies/charging_carrot.png');
  }

  // ---------------------------------------------------------------- V1.8-D (episode 4 / 8 / 11 variants)
  // Sapanlı Sarımsak: a garlic bulb holding a wooden slingshot out to the left
  {
    const p = new Px(20, 21);
    p.ball(12, 13, 6.4, 6.2, '#f4eee0', '#ffffff', '#c8bca4', '#ffffff');
    for (const x of [9, 12, 15]) p.vline(x, 9, 17, '#ddd2bc'); // cloves
    p.rect(11, 3, 2, 4, '#b8c890'); // sprout
    p.set(10, 2, '#8aa060');
    p.set(13, 2, '#8aa060');
    p.vline(3, 9, 16, '#8a5a2a'); // slingshot
    p.set(2, 8, '#8a5a2a');
    p.set(4, 8, '#8a5a2a');
    p.set(1, 7, '#6a3a14');
    p.set(5, 7, '#6a3a14');
    p.hline(1, 5, 9, '#c84a3a'); // band
    p.hline(4, 6, 13, '#f4eee0'); // arm
    eyes(p, 10, 14, 12, { angry: true });
    mouth(p, 11, 15, 3);
    p.outline(OUT);
    p.save('enemies/garlic_slinger.png');
  }
  // Hücumcu Brokoli: a broccoli floret leaning left with a wooden ram shield on its stalk
  {
    const p = new Px(22, 18);
    for (const [cx, cy, r] of [[12, 6, 4.2], [8, 8, 3.6], [16, 8, 3.6], [12, 10, 3.8]]) p.ball(cx, cy, r, r * 0.9, '#3e8a3a', '#6abf56', '#22561e');
    p.rect(10, 12, 5, 5, '#a8c878'); // stalk
    p.vline(10, 12, 16, '#7a9a4e');
    p.rect(2, 9, 3, 7, '#8a5a2a'); // ram shield
    p.vline(2, 9, 15, '#b88050');
    p.set(1, 12, '#9aa4b2');
    p.set(0, 12, '#d0d8e2');
    eyes(p, 9, 13, 8, { angry: true });
    mouth(p, 10, 11, 3);
    p.outline(OUT);
    p.save('enemies/charging_broccoli.png');
  }
  // Koçbaşı Patates: a potato in an iron ram helmet with two horns pointing forward
  {
    const p = new Px(22, 16);
    p.ball(12, 9, 7.6, 5.6, '#c89a5a', '#e8c48a', '#8a6230', '#fff0d0');
    for (const [x, y] of [[15, 12], [9, 13], [17, 7]]) p.set(x, y, '#8a6230'); // eyes of the potato
    p.rect(5, 3, 10, 3, '#6a707a'); // helmet
    p.hline(5, 14, 3, '#a0a8b4');
    p.rect(1, 5, 4, 2, '#d8d0c0'); // horn
    p.set(0, 6, '#f4eee0');
    p.rect(2, 8, 3, 2, '#d8d0c0');
    p.set(1, 9, '#f4eee0');
    eyes(p, 8, 12, 8, { angry: true });
    mouth(p, 8, 11, 3);
    p.outline(OUT);
    p.save('enemies/charging_potato.png');
  }
  // Kanatlı Domates: a glazed tomato with leaf-green wings
  for (const up of [true, false]) {
    const p = new Px(26, 20);
    wing(p, 6, 9, -1, up, ['#d8f0b0', '#9ad070', '#5a9a3a']);
    wing(p, 19, 9, 1, up, ['#d8f0b0', '#9ad070', '#5a9a3a']);
    p.ball(13, 12, 6.2, 5.6, '#e0402e', '#ff8068', '#9a1e14', '#ffffff');
    for (const x of [11, 13, 15]) p.set(x, 6, '#3a8a2a'); // calyx
    p.set(13, 5, '#3a8a2a');
    p.set(10, 9, '#ffd0c0'); // glaze shine
    eyes(p, 11, 15, 12, { angry: true });
    mouth(p, 12, 15, 3);
    p.outline(OUT);
    p.save(`enemies/flying_tomato${up ? '' : '_f2'}.png`);
  }
  // Baharat Okçusu: a spice tin with a long blowpipe aimed left
  {
    const p = new Px(20, 20);
    p.rect(7, 6, 10, 12, '#c8742a');
    p.rect(7, 6, 2, 12, '#e8a050');
    p.rect(15, 6, 2, 12, '#8a4a14');
    p.rect(6, 4, 12, 3, '#7a808a'); // lid
    p.hline(6, 17, 4, '#b0b8c4');
    p.rect(8, 13, 8, 3, '#f4ead8'); // label
    p.set(10, 14, '#c8302a');
    p.set(13, 14, '#c8302a');
    p.hline(0, 7, 11, '#6a4a2a'); // blowpipe
    p.set(0, 11, '#2a1a10');
    eyes(p, 9, 13, 9, { angry: true });
    mouth(p, 10, 11, 3, '#5a2a10');
    p.outline(OUT);
    p.save('enemies/spice_dart.png');
  }
  // Uçan Pilav Topu: a round rice ball with a seaweed band and little white wings
  for (const up of [true, false]) {
    const p = new Px(26, 20);
    wing(p, 6, 9, -1, up, ['#ffffff', '#eef2f6', '#c8d0dc']);
    wing(p, 19, 9, 1, up, ['#ffffff', '#eef2f6', '#c8d0dc']);
    p.ball(13, 11, 6, 6, '#f8f6ee', '#ffffff', '#cfc8b4', '#ffffff');
    for (const [x, y] of [[10, 7], [15, 8], [12, 14], [16, 13]]) p.set(x, y, '#e0d8c4'); // grains
    p.rect(8, 15, 11, 2, '#2e4a2a'); // nori
    eyes(p, 11, 15, 10, { angry: true });
    mouth(p, 12, 13, 3);
    p.outline(OUT);
    p.save(`enemies/flying_rice${up ? '' : '_f2'}.png`);
  }

  // ---------------------------------------------------------------- projectiles
  {
    const p = new Px(9, 9); // salt crystals: small faceted cubes
    p.rect(1, 3, 3, 3, '#ffffff');
    p.rect(5, 1, 3, 3, '#e8eef6');
    p.rect(5, 5, 3, 3, '#ffffff');
    p.set(2, 4, '#c8d0dc');
    p.set(6, 2, '#c0ccd8');
    p.set(6, 6, '#c8d0dc');
    p.outline('#5a6472');
    p.save('fx/proj_salt.png');
  }
  {
    const p = new Px(9, 8); // pepper seed: flat pale seed with a red hot trail pixel
    p.ball(5, 4, 3.4, 2.4, '#f4d88a', '#fff0c0', '#c8a040');
    p.set(1, 4, '#ff6a50');
    p.set(0, 4, '#e02e22');
    p.outline('#6a3a14');
    p.save('fx/proj_pepper_seed.png');
  }
  {
    const p = new Px(10, 10); // sauce ball: glossy red blob with a drip
    p.ball(5, 4, 4, 3.6, '#c8302a', '#ff6a5a', '#7a1410', '#ffffff');
    p.set(5, 8, '#c8302a');
    p.set(5, 9, '#7a1410');
    p.outline('#3a0a08');
    p.save('fx/proj_sauce_ball.png');
  }
  {
    const p = new Px(8, 8); // garlic clove: pale teardrop with a dry tip
    p.ball(4, 4, 2.8, 3, '#f4eee0', '#ffffff', '#c8bca4');
    p.set(4, 0, '#c8b488');
    p.outline('#6a5a3a');
    p.save('fx/proj_garlic_clove.png');
  }
  {
    const p = new Px(10, 5); // spice dart: thin dart with an orange fletch
    p.hline(2, 8, 2, '#8a5a2a');
    p.set(0, 2, '#d0d8e2');
    p.set(1, 2, '#9aa4b2');
    p.set(8, 1, '#ff9a3a');
    p.set(8, 3, '#ff9a3a');
    p.set(9, 2, '#c8742a');
    p.outline('#3a1a10');
    p.save('fx/proj_spice_dart.png');
  }

  // ---------------------------------------------------------------- class icons (12×12, status row)
  {
    const p = new Px(12, 12); // ranged: crosshair
    for (let i = 0; i < 12; i++) {
      p.set(i, 6, i >= 4 && i <= 7 ? null : '#ff5a4a');
      p.set(6, i, i >= 4 && i <= 7 ? null : '#ff5a4a');
    }
    for (const [x, y] of [[3, 3], [9, 3], [3, 9], [9, 9]]) p.set(x, y, '#ff5a4a');
    p.set(6, 6, '#ffd84a');
    p.outline('#2a1010');
    p.save('fx/ico_ranged.png');
  }
  {
    const p = new Px(12, 12); // flying: bold dive arrow with two small wing ticks
    p.rect(5, 0, 2, 6, '#ff9a3a');
    for (let i = 0; i < 5; i++) p.hline(1 + i, 10 - i, 6 + i, i === 0 ? '#ffd84a' : '#ff9a3a');
    for (const [x, y] of [[1, 1], [2, 2], [3, 2], [10, 1], [9, 2], [8, 2]]) p.set(x, y, '#ffffff');
    p.outline('#2a1a10');
    p.save('fx/ico_flying.png');
  }
  {
    const p = new Px(12, 12); // charger: double left chevrons
    for (const off of [1, 6]) for (let i = 0; i < 4; i++) {
      p.set(off + i, 5 - i, '#ffb35a');
      p.set(off + i, 6 + i, '#ffb35a');
      p.set(off + i + 1, 5 - i, '#ff8a2a');
      p.set(off + i + 1, 6 + i, '#ff8a2a');
    }
    p.outline('#2a1408');
    p.save('fx/ico_charger.png');
  }
}
