// V1.8-A Core Systems & Star Economy — procedural pixel art (same Px pipeline as tools/gen-assets.mjs).
// Pot objects: purple Explosive Oil, yellow / red star, green health pack. HUD star icons. 16 original ability
// pictograms (kitchen theme, flat 16×16 on a coloured disc). No external / AI / downloaded / copied art.

const STAR = [
  // 8×8 five-point star mask (1 = fill)
  '...11...',
  '...11...',
  '11111111',
  '.111111.',
  '..1111..',
  '.11..11.',
  '.1....1.',
  '........',
];
const STAR11 = [
  '.....1.....',
  '....111....',
  '....111....',
  '11111111111',
  '.111111111.',
  '..1111111..',
  '...11111...',
  '..111.111..',
  '..11...11..',
  '.11.....11.',
  '...........',
];

function mask(p, rows, ox, oy, fill, light, dark) {
  rows.forEach((r, y) => [...r].forEach((ch, x) => {
    if (ch !== '1') return;
    const up = y < rows.length / 2 - 0.5 && x < r.length / 2;
    const low = y > rows.length * 0.62;
    p.set(ox + x, oy + y, up ? light : low ? dark : fill);
  }));
}

export function v18Sheet({ Px }) {
  // ---------------------------------------------------------------- pot objects
  // Patlayıcı Yağ: purple oil ball with a tiny lit fuse (9×9, physical radius 13 px)
  {
    const p = new Px(9, 9);
    p.ball(4.5, 5, 4, 3.8, '#9a4ad8', '#d6a2ff', '#5a1e94', '#ffffff');
    p.set(6, 1, '#3a2a20');
    p.set(7, 0, '#ffd84a');
    p.set(6, 0, '#ff8a3a');
    p.outline('#2a0e48');
    p.save('oils/oil_bomb.png');
  }
  // Sarı Yıldız (8×8)
  {
    const p = new Px(8, 8);
    mask(p, STAR, 0, 0, '#ffd23a', '#fff3a8', '#d89a12');
    p.outline('#6a4a08');
    p.save('oils/star_yellow.png');
  }
  // Kırmızı Yıldız: red-gold, a brighter rim (8×8)
  {
    const p = new Px(8, 8);
    mask(p, STAR, 0, 0, '#ff3a3a', '#ffd23a', '#a01818');
    p.set(3, 3, '#fff0a0');
    p.outline('#4a0808');
    p.save('oils/star_red.png');
  }
  // Can Paketi: green capsule with a white cross (8×8)
  {
    const p = new Px(8, 8);
    p.ball(4, 4, 3.6, 3.6, '#3ec85a', '#a8f0b0', '#1e8a38');
    p.rect(3, 2, 2, 4, '#ffffff');
    p.rect(2, 3, 4, 2, '#ffffff');
    p.outline('#0e3a18');
    p.save('oils/health_pickup.png');
  }
  // ---------------------------------------------------------------- HUD stars (11×11)
  {
    const p = new Px(11, 11);
    mask(p, STAR11, 0, 0, '#ffd23a', '#fff3a8', '#d89a12');
    p.outline('#5a3a08');
    p.save('ui/hud_star_yellow.png');
    const r = new Px(11, 11);
    mask(r, STAR11, 0, 0, '#ff3a3a', '#ffd23a', '#a01818');
    r.set(5, 4, '#fff0a0');
    r.outline('#3a0606');
    r.save('ui/hud_star_red.png');
  }

  // ---------------------------------------------------------------- ability icons (16×16)
  const disc = (p, c, cl, cd) => p.ball(8, 8, 7.4, 7.4, c, cl, cd);
  const icon = (id, c, cl, cd, draw) => {
    const p = new Px(16, 16);
    disc(p, c, cl, cd);
    draw(p);
    p.outline('#1a1220');
    p.save(`ui/ab18_${id}.png`);
  };
  const W = '#fff6e2';
  const K = '#2a1a20';
  // Saldırı Gücü: rising arrow over an oil drop
  icon('attack_damage', '#e86a2a', '#ffb07a', '#a8401a', (p) => {
    p.vline(8, 3, 11, W);
    p.hline(6, 10, 5, W);
    p.hline(7, 9, 4, W);
    p.ball(8, 12, 2, 1.6, '#ffd23a', '#fff3a8', '#d89a12');
  });
  // Sekmeli Atış: zigzag path
  icon('bounce', '#3a9ad8', '#8fd0ff', '#1e5a8a', (p) => {
    for (const [x, y] of [[3, 11], [4, 10], [5, 9], [6, 8], [7, 9], [8, 10], [9, 11], [10, 10], [11, 9], [12, 8]]) p.set(x, y, W);
    p.ball(12, 6, 1.6, 1.6, '#ffd23a', '#fff3a8', '#d89a12');
  });
  // Geniş Kepçe: wide ladle bowl with arrows
  icon('claw_size', '#5aa83a', '#a8e07a', '#2e6a1a', (p) => {
    p.hline(4, 11, 8, '#d0d8e2');
    p.hline(5, 10, 9, '#9aa4b2');
    p.hline(6, 9, 10, '#9aa4b2');
    p.vline(11, 4, 8, '#d0d8e2');
    p.set(2, 8, W);
    p.set(3, 7, W);
    p.set(3, 9, W);
    p.set(13, 8, W);
    p.set(12, 7, W);
    p.set(12, 9, W);
  });
  // Kritik Şansı: target ring
  icon('crit_chance', '#d8a630', '#ffe07a', '#8a6a10', (p) => {
    for (let a = 0; a < 16; a++) p.set(8 + Math.cos((a / 16) * 6.283) * 4.5, 8 + Math.sin((a / 16) * 6.283) * 4.5, W);
    p.rect(7, 7, 2, 2, '#e02e22');
  });
  // Kritik Hasarı: burst
  icon('crit_damage', '#c8302a', '#ff7a6a', '#7a1410', (p) => {
    p.vline(8, 3, 13, W);
    p.hline(3, 13, 8, W);
    for (const d of [-3, -2, 2, 3]) p.set(8 + d, 8 + d, W), p.set(8 + d, 8 - d, W);
  });
  // Kızgın Zemin: flames on a pan line
  icon('floor_is_lava', '#e8501a', '#ffa05a', '#8a2a0a', (p) => {
    p.hline(3, 12, 12, K);
    for (const x of [5, 8, 11]) {
      p.vline(x, 8, 11, '#ffd23a');
      p.set(x, 7, '#fff3a8');
    }
  });
  // Buz Kırıcı: snowflake
  icon('frostbite', '#4ab8e0', '#a8ecff', '#1e6a8a', (p) => {
    p.vline(8, 3, 13, W);
    p.hline(3, 13, 8, W);
    for (const d of [-2, -1, 1, 2]) p.set(8 + d, 8 + d, W), p.set(8 + d, 8 - d, W);
  });
  // Can Artışı: heart with plus
  icon('health_boost', '#3ab85a', '#8ff0a0', '#1a6a2a', (p) => {
    p.ball(6, 7, 2.4, 2.2, '#ff5a6a', '#ffb0b8', '#c02030');
    p.ball(10, 7, 2.4, 2.2, '#ff5a6a', '#ffb0b8', '#c02030');
    for (let y = 8; y <= 12; y++) p.hline(4 + (y - 8), 12 - (y - 8), y, '#e83a4a');
    p.vline(8, 5, 9, W);
    p.hline(6, 10, 7, W);
  });
  // Geri Püskürtme: push arrow + wall
  icon('knockback', '#a8825a', '#e0c09a', '#6a4a2a', (p) => {
    p.hline(3, 10, 8, W);
    p.set(9, 7, W);
    p.set(9, 9, W);
    p.set(8, 6, W);
    p.set(8, 10, W);
    p.vline(12, 4, 12, K);
  });
  // Can Çalma: fang drop
  icon('lifesteal', '#b83a5a', '#ff8aa8', '#6a1a30', (p) => {
    p.ball(8, 9, 3, 3.4, '#ff3a4a', '#ffb0b8', '#8a1020');
    p.set(8, 5, '#ff3a4a');
    p.set(7, 9, W);
  });
  // Çoklu Atış: three drops
  icon('multishot', '#e8962a', '#ffd07a', '#9a5a10', (p) => {
    for (const [x, y] of [[5, 6], [11, 6], [8, 11]]) p.ball(x, y, 1.8, 1.8, '#ffd23a', '#fff3a8', '#d89a12');
  });
  // Çifte Güç: two linked rings (sword + heart read: orange / green halves)
  icon('power_duo', '#9a4ad8', '#d6a2ff', '#5a1e94', (p) => {
    p.ball(6, 8, 2.6, 2.6, '#ff8a3a', '#ffc08a', '#b04a10');
    p.ball(10, 8, 2.6, 2.6, '#5ad86a', '#b0f0b8', '#1e8a38');
    p.vline(8, 6, 10, W);
  });
  // Geri Dönüşüm: circular arrows
  icon('recycling', '#3ab88a', '#8ff0c8', '#1a6a4a', (p) => {
    for (let a = 0; a < 13; a++) p.set(8 + Math.cos((a / 16) * 6.283) * 4, 8 + Math.sin((a / 16) * 6.283) * 4, W);
    p.set(12, 6, W);
    p.set(11, 5, W);
  });
  // Dikenli Önlük: apron with spikes
  icon('spiked_armor', '#8a8aa0', '#c8c8d8', '#4a4a5a', (p) => {
    p.rect(5, 6, 6, 7, W);
    p.hline(6, 9, 5, W);
    for (const x of [4, 11]) p.set(x, 8, K), p.set(x, 11, K);
    p.set(8, 13, K);
  });
  // Parçalı Atış: drop splitting in two
  icon('split_shot', '#d8b83a', '#fff0a0', '#8a6a10', (p) => {
    p.ball(5, 8, 1.8, 1.8, '#ff8a3a', '#ffc08a', '#b04a10');
    p.set(8, 8, W);
    p.set(9, 7, W);
    p.set(9, 9, W);
    p.ball(12, 5, 1.4, 1.4, '#ff8a3a', '#ffc08a', '#b04a10');
    p.ball(12, 11, 1.4, 1.4, '#ff8a3a', '#ffc08a', '#b04a10');
  });
  // Yıldız Gücü: star with spark
  icon('star_power', '#e8b81a', '#fff07a', '#9a7a0a', (p) => {
    mask(p, STAR, 4, 4, '#fff6e2', '#ffffff', '#ffe07a');
  });
}
