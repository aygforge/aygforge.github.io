// Drawn on the same Px surface as the chef. All sprites share one nearest-filtered texture.
// npm run assets:pilot only rebuilds this sheet. The original assets stay on their original keys.
import { writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ink = '#1d1530',
  iron = '#494466',
  blue = '#7fa5c8',
  steel = '#b5dbef',
  ice = '#e5faff';
const white = '#fffefa',
  cream = '#ffeaba',
  honey = '#ffc33c',
  lemon = '#fff583',
  amber = '#dd7829';
const oak = '#a9512c',
  wood = '#72302b',
  red = '#e94545',
  darkRed = '#97263d',
  rose = '#ff9071';
const mint = '#aff984',
  green = '#6fcb53',
  fern = '#287255',
  grape = '#8753c4',
  lilac = '#c999fc';
const line = (p, x, y, X, Y, c, d = 1) => {
  const n = Math.max(Math.abs(X - x), Math.abs(Y - y), 1);
  for (let i = 0; i <= n; i++) p.rect(x + ((X - x) * i) / n, y + ((Y - y) * i) / n, d, d, c);
};
function poly(p, c, ...a) {
  for (let y = 0; y < p.h; y++) {
    const xs = [];
    for (let i = 0, j = a.length - 2; i < a.length; j = i, i += 2) {
      const dy = a[i + 1] - a[j + 1];
      if (a[j + 1] > y !== a[i + 1] > y) xs.push(a[j] + ((y - a[j + 1]) * (a[i] - a[j])) / dy);
    }
    xs.sort((x, z) => x - z);
    for (let j = 0; j < xs.length; j += 2) p.hline(Math.round(xs[j]), Math.round(xs[j + 1]), y, c);
  }
}
function box(p, x, y, w, h, base, lit, shade) {
  p.rect(x + 1, y, w - 2, h, base);
  p.rect(x, y + 1, w, h - 2, base);
  p.hline(x + 1, x + w - 2, y, lit);
  p.vline(x, y + 1, y + h - 2, lit);
  p.vline(x + w - 1, y + 1, y + h - 2, shade);
  p.hline(x + 1, x + w - 2, y + h - 1, shade);
}
function star(p, x, y, s = 1, b = honey, l = lemon, d = amber) {
  const a = [0, -9, 3, -3, 10, -2, 5, 3, 6, 9, 0, 6, -6, 9, -5, 3, -10, -2, -3, -3];
  const draw = (c, k, off) => poly(p, c, ...a.map((v, i) => Math.round(v * k * s) + (i % 2 ? y + off : x)));
  draw(d, 1, 1);
  draw(b, 1, 0);
  draw(l, 0.65, -1);
}
function coin(p, x = 12, y = 12, r = 10) {
  p.ball(x, y, r, r, amber, honey, oak);
  p.ball(x, y - 1, r - 1, r - 1, honey, lemon, amber);
  p.ball(x, y - 1, r - 3, r - 3, amber, oak, lemon);
  p.ball(x, y - 1, r - 4, r - 4, honey, lemon, '#f79820');
  if (r > 7) {
    poly(p, amber, 11, 6, 15, 11, 11, 16, 9, 11);
    p.vline(12, 9, 12, lemon);
    p.rect(6, 5, 3, 2, white);
    p.rect(5, 7, 2, 2, white);
  }
}
function cog(p, b, l, d) {
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    box(p, Math.round(9.5 + 8 * Math.cos(a)), Math.round(9.5 + 8 * Math.sin(a)), 5, 5, b, l, d);
  }
  p.ball(12, 12, 9, 9, b, l, d);
  p.ball(12, 12, 5, 5, d, d, l);
  p.ball(12, 12, 4, 4, ink, ink, iron);
}
function apron(p) {
  box(p, 7, 1, 10, 9, red, rose, darkRed);
  p.rect(9, 3, 6, 5, null);
  poly(p, white, 6, 6, 17, 6, 17, 9, 21, 12, 21, 21, 18, 23, 5, 23, 2, 21, 2, 12, 6, 9);
  poly(p, '#bac6de', 16, 6, 17, 6, 17, 9, 21, 12, 21, 21, 18, 23, 5, 23, 3, 21, 17, 20);
  p.rect(2, 11, 20, 3, red);
  p.hline(3, 19, 11, rose);
  p.rect(18, 11, 4, 3, darkRed);
  box(p, 8, 15, 8, 5, '#e0e8f3', blue, blue);
  p.rect(7, 6, 2, 2, honey);
  p.rect(14, 6, 2, 2, honey);
}
function spoon(p) {
  line(p, 8, 15, 19, 4, iron, 3);
  line(p, 8, 14, 19, 3, ice, 2);
  line(p, 14, 7, 19, 2, wood, 4);
  line(p, 14, 7, 19, 2, amber, 3);
  line(p, 14, 7, 19, 2, honey);
  p.set(20, 3, wood);
  p.ball(8, 16, 7, 6, blue, ice, iron);
  p.ball(8, 14, 7, 4, steel, white, blue);
  p.ball(8, 14, 5, 2.5, blue, iron, ice);
  p.hline(4, 9, 17, white);
}
const icons = {
  coin: (p) => coin(p),
  parts: (p) => cog(p, '#6fb7ec', '#ccf7ff', '#355c9b'),
  settings: (p) => cog(p, '#bcbad5', white, '#706989'),
  seal(p) {
    poly(p, darkRed, 6, 13, 18, 13, 20, 23, 12, 20, 4, 23);
    p.ball(12, 11, 10, 9, red, rose, darkRed);
    p.ball(12, 11, 7, 7, darkRed, wood, rose);
    star(p, 12, 11, 0.59);
  },
  energy(p) {
    poly(p, amber, 11, 1, 20, 1, 15, 9, 21, 9, 5, 24, 9, 14, 3, 14);
    poly(p, honey, 11, 1, 19, 1, 13, 9, 20, 9, 6, 22, 11, 13, 3, 13);
    poly(p, lemon, 11, 1, 16, 1, 8, 11, 3, 13);
    p.hline(11, 16, 1, white);
    p.hline(14, 19, 9, lemon);
  },
  toque(p) {
    for (const [x, y, r] of [
      [12, 8, 7],
      [6, 10, 5],
      [18, 10, 5],
    ])
      p.ball(x, y, r, r, white, white, '#bbc7df');
    box(p, 5, 10, 14, 12, white, white, blue);
    p.rect(16, 10, 3, 9, '#dce2ed');
    p.vline(8, 12, 15, '#dce2ed');
    p.vline(14, 12, 15, '#dce2ed');
    p.rect(5, 16, 14, 4, red);
    p.hline(5, 17, 18, darkRed);
    p.rect(10, 16, 4, 4, honey);
  },
  fire(p) {
    poly(p, red, 8, 1, 14, 4, 17, 10, 20, 6, 22, 14, 20, 19, 16, 23, 7, 23, 2, 19, 1, 14, 5, 8, 6, 12, 10, 7);
    poly(p, '#ff932b', 11, 5, 16, 14, 19, 11, 19, 17, 16, 22, 7, 22, 4, 17, 5, 13, 7, 15);
    poly(p, lemon, 12, 11, 16, 18, 14, 22, 9, 22, 8, 19);
    p.rect(11, 18, 2, 3, white);
  },
  shop(p) {
    box(p, 3, 8, 18, 14, '#e49a50', cream, wood);
    box(p, 5, 12, 6, 10, wood, oak, ink);
    p.rect(7, 13, 3, 3, oak);
    p.set(9, 18, honey);
    p.rect(12, 12, 8, 7, wood);
    box(p, 13, 13, 6, 5, '#58c8ef', ice, blue);
    line(p, 15, 16, 18, 13, white);
    p.hline(2, 21, 21, oak);
    p.hline(2, 21, 22, wood);
    for (let i = 0; i < 5; i++) {
      const x = 2 + i * 4;
      p.rect(x, 5, 4, 5, i % 2 ? cream : red);
      p.rect(x + 1, 9, 2, 2, i % 2 ? '#f1b873' : darkRed);
      p.hline(x, x + 3, 5, i % 2 ? white : rose);
      p.hline(x, x + 3, 9, i % 2 ? '#f1b873' : darkRed);
    }
    p.rect(3, 3, 18, 2, red);
    p.hline(4, 19, 2, rose);
    for (const x of [6, 14]) p.rect(x, 3, 4, 3, white);
  },
  apron,
  ladle: spoon,
  battle(p) {
    // Crossed kitchen tools. The second handle carries the chef's red scarf colour.
    line(p, 6, 6, 19, 19, iron, 3);
    line(p, 6, 6, 19, 19, ice, 2);
    line(p, 14, 14, 19, 19, wood, 4);
    line(p, 14, 14, 19, 19, red, 3);
    line(p, 14, 14, 19, 19, rose, 1);
    for (let k = -2; k <= 2; k += 2) line(p, 3 + k, 3 - k, 7 + k, 7 - k, white, 2);
    line(p, 4, 9, 9, 4, blue, 2);
    p.outline(ink);
    line(p, 3, 19, 15, 7, iron, 3);
    line(p, 3, 19, 15, 7, ice, 2);
    line(p, 2, 19, 7, 14, wood, 4);
    line(p, 2, 19, 7, 14, red, 3);
    line(p, 2, 19, 7, 14, rose);
    p.ball(17, 7, 5.5, 6, steel, white, blue);
    p.ball(18, 6, 3, 3.5, blue, steel, ice);
  },
  upgrade(p) {
    for (const y of [11, 2]) {
      poly(p, fern, 2, y + 6, 11, y, 13, y, 21, y + 6, 21, y + 12, 12, y + 7, 2, y + 12);
      poly(p, green, 2, y + 6, 11, y, 13, y, 21, y + 6, 21, y + 10, 12, y + 5, 2, y + 10);
      line(p, 2, y + 6, 11, y, mint, 2);
      line(p, 12, y, 20, y + 6, mint, 2);
      p.hline(10, 13, y, white);
    }
  },
  event(p) {
    box(p, 2, 4, 20, 18, cream, white, amber);
    box(p, 2, 3, 20, 6, red, rose, darkRed);
    for (const x of [6, 15]) box(p, x, 1, 3, 6, steel, ice, iron);
    star(p, 12, 15, 0.65, '#ffb51c', '#ffd94c', '#d85a24');
  },
  gift(p) {
    for (const x of [8, 16]) {
      p.ball(x, 6, 5, 4, honey, lemon, amber);
      p.ball(x, 6, 2, 1.5, oak, oak, oak);
    }
    box(p, 3, 9, 18, 13, red, rose, darkRed);
    p.rect(3, 11, 18, 3, darkRed);
    box(p, 1, 7, 22, 5, red, rose, darkRed);
    box(p, 9, 7, 6, 15, honey, lemon, amber);
    p.rect(10, 4, 4, 4, honey);
    p.hline(10, 13, 4, lemon);
  },
  chest(p) {
    box(p, 2, 6, 20, 15, oak, amber, wood);
    box(p, 2, 4, 20, 8, '#c97034', '#ffba54', wood);
    p.hline(2, 21, 12, ink);
    p.hline(3, 20, 19, wood);
    for (const x of [3, 17]) box(p, x, 5, 4, 16, honey, lemon, amber);
    p.rect(2, 10, 20, 2, honey);
    p.rect(9, 10, 6, 7, wood);
    box(p, 9, 10, 6, 6, honey, lemon, amber);
    p.rect(11, 12, 2, 3, wood);
  },
  quests(p) {
    box(p, 4, 3, 16, 19, '#b56b41', honey, wood);
    box(p, 6, 5, 12, 15, cream, white, amber);
    box(p, 9, 1, 6, 5, steel, ice, iron);
    p.hline(8, 15, 8, oak);
    p.hline(8, 12, 11, oak);
    for (const [c, j] of [
      [fern, 1],
      [green, 0],
    ]) {
      line(p, 10, 15 + j, 13, 18 + j, c, 3);
      line(p, 13, 18 + j, 20, 10 + j, c, 3);
    }
    line(p, 14, 17, 20, 10, mint);
  },
  jar(p) {
    coin(p, 12, 5, 5);
    box(p, 3, 10, 18, 12, '#82cee2', ice, blue);
    p.rect(5, 13, 14, 7, '#def4e7');
    coin(p, 9, 16, 4);
    coin(p, 15, 17, 4);
    box(p, 3, 7, 18, 4, red, rose, darkRed);
    p.hline(8, 15, 8, wood);
    p.vline(4, 12, 17, white);
    p.set(5, 13, white);
  },
  modes(p) {
    for (const x of [2, 14]) {
      box(p, x, 6, 8, 15, grape, lilac, '#4b3875');
      poly(p, red, x - 1, 6, x + 3, 1, x + 8, 7);
      p.rect(x + 3, 9, 2, 4, lemon);
    }
    box(p, 6, 13, 12, 9, '#ad8ee3', '#ded4ff', '#54378c');
    for (const x of [6, 10, 14]) p.rect(x, 12, 3, 3, '#dbcaff');
    p.ball(12, 19, 3, 3, ink, iron, ink);
    p.rect(9, 19, 6, 3, ink);
  },
  wardrobe(p) {
    poly(p, '#eaf6ff', 7, 4, 15, 4, 22, 8, 21, 14, 18, 14, 18, 22, 5, 22, 5, 14, 1, 14, 1, 8);
    p.rect(15, 11, 3, 10, steel);
    p.hline(5, 17, 21, blue);
    line(p, 2, 12, 5, 13, red, 2);
    line(p, 17, 13, 20, 12, red, 2);
    poly(p, red, 7, 3, 16, 3, 11, 10);
    poly(p, ink, 9, 3, 14, 3, 11, 6);
    p.vline(11, 10, 20, blue);
    p.rect(12, 8, 4, 2, red);
    p.rect(7, 10, 2, 2, honey);
    for (const y of [13, 17]) for (const x of [8, 13]) p.rect(x, y, 2, 2, iron);
  },
  weapon(p) {
    // Yellow oil squeeze bottle, as in chef().
    box(p, 5, 9, 14, 14, '#ffa727', '#ffdc4b', '#c96720');
    p.rect(6, 10, 10, 11, honey);
    p.rect(7, 11, 2, 7, lemon);
    p.rect(7, 11, 2, 3, white);
    box(p, 6, 6, 12, 4, red, rose, darkRed);
    poly(p, red, 9, 7, 11, 1, 13, 1, 15, 7);
    p.vline(11, 2, 5, rose);
    p.ball(13, 16, 4, 4, cream, white, '#f28c29');
    poly(p, amber, 13, 12, 15, 16, 14, 18, 12, 18, 11, 16);
  },
  pan(p) {
    line(p, 12, 10, 19, 3, iron, 4);
    line(p, 15, 7, 19, 3, wood, 4);
    line(p, 15, 7, 19, 3, amber, 3);
    line(p, 15, 7, 19, 3, honey);
    p.set(20, 4, wood);
    p.ball(10, 14, 9, 9, iron, ice, ink);
    p.ball(10, 13, 9, 8, blue, ice, iron);
    p.ball(10, 13, 7, 6, '#35304e', iron, ink);
    line(p, 4, 12, 7, 9, blue);
    p.ball(11, 14, 4, 3, white, white, cream);
    p.ball(11, 13, 2, 2, honey, lemon, amber);
  },
  bag(p) {
    box(p, 8, 1, 8, 5, amber, honey, wood);
    p.rect(10, 3, 4, 2, null);
    box(p, 2, 8, 20, 13, oak, amber, wood);
    box(p, 4, 5, 16, 17, '#d98435', honey, wood);
    box(p, 4, 5, 16, 8, '#ec9e44', cream, wood);
    box(p, 6, 15, 12, 6, oak, amber, wood);
    box(p, 10, 10, 4, 6, honey, lemon, amber);
    p.rect(11, 12, 2, 2, wood);
  },
  book(p) {
    box(p, 3, 3, 17, 19, darkRed, rose, wood);
    box(p, 5, 15, 16, 6, cream, white, amber);
    box(p, 3, 2, 18, 16, red, rose, darkRed);
    p.vline(6, 3, 16, darkRed);
    p.ball(13, 8, 4, 3, white, white, cream);
    p.rect(11, 9, 5, 4, cream);
    p.hline(11, 15, 12, white);
    p.rect(15, 18, 3, 5, green);
  },
  lock(p) {
    box(p, 6, 2, 12, 13, steel, ice, blue);
    p.rect(9, 5, 6, 7, ink);
    box(p, 3, 10, 18, 12, honey, lemon, amber);
    p.ball(12, 15, 2, 2, wood, wood, wood);
    p.rect(11, 15, 2, 4, wood);
  },
  star: (p) => star(p, 12, 11),
  arrow(p) {
    line(p, 6, 3, 14, 11, white, 4);
    line(p, 6, 18, 14, 10, white, 4);
  },
};

// Layer the cafe details onto the restaurant generated in gen-assets. Keep its windows,
// hanging pans, wall pattern and wainscot. The service counter is a separate fixed-height strip.
function dressRoom(r) {
  for (const x of [14, 118]) {
    r.rect(x - 3, 37, 54, 65, '#8f442e');
    r.rect(x - 2, 38, 52, 62, '#f0a057');
    r.rect(x, 40, 48, 60, '#65312a');
    r.rect(x + 2, 42, 44, 56, '#a75a32');
    r.rect(x + 3, 43, 42, 54, '#ffcf7a');
    r.rect(x + 3, 68, 42, 29, '#ffb461');
    for (const [a, y, w] of [
      [4, 60, 11],
      [8, 57, 5],
      [25, 54, 16],
      [30, 51, 7],
      [35, 56, 9],
    ])
      r.rect(x + a, y, w, 3, '#ffe19b');
    for (let k = 0; k < 7; k++) {
      const a = x + 3 + 6 * k,
        y = 81 + ((k * 7 + x) % 10);
      r.rect(a, y, 6, 97 - y, '#e58449');
      r.rect(a + 2, y + 3, 2, 3, '#ffca68');
      r.hline(a, a + 5, y, '#ce6941');
    }
    for (const a of [8, 11, 34]) line(r, x + a, 61, x + a + 7, 49, '#ffe8a8', a === 11 ? 2 : 1);
    for (const a of [22, 23, 24, 25]) r.vline(x + a, 43, 96, a === 25 ? '#e28b4a' : '#71352a');
    r.rect(x + 3, 69, 42, 3, '#71352a');
    r.hline(x + 3, x + 44, 72, '#e28b4a');
    box(r, x - 4, 98, 56, 5, '#b35e37', '#ffb863', '#7b352f');
    r.rect(x - 2, 103, 52, 2, '#a64a32');
    for (const side of [-1, 1]) {
      for (let k = 0; k < 10; k++) {
        const xx = x + (side < 0 ? k : 47 - k);
        const bottom = 64 - Math.floor((k * k) / 6);
        r.vline(xx, 40, bottom, [darkRed, '#be3e35', '#e86442', '#f88153', '#cc4337'][k % 5]);
        r.set(xx, bottom, wood);
      }
    }
  }
  // Rail, cookware, pantry shelf
  r.rect(65, 34, 50, 3, '#773831');
  r.hline(65, 114, 34, '#f29b50');
  for (const [x, y] of [
    [74, 54],
    [92, 58],
    [108, 52],
  ]) {
    r.vline(x + 1, 37, y - 6, '#704138');
    r.ball(x, y, 7, 7, '#454050', '#8b8181', '#302839');
    r.ball(x, y, 5, 5, '#514856', '#393443', '#80716d');
    r.rect(x - 1, 36, 3, 3, '#623735');
    r.set(x, 36, cream);
  }
  const bottle = (x, y, h, c, l) => {
    r.rect(x + 1, y - h - 3, 4, 4, '#7b4830');
    box(r, x + 1, y - h - 2, 4, 4, c, l, wood);
    box(r, x, y - h + 1, 6, h, c, l, '#77372a');
    r.rect(x + 1, y - h + 4, 4, 4, '#ffdd98');
    r.set(x + 1, y - h + 2, white);
  };
  bottle(73, 94, 11, '#d34b34', '#fd874d');
  bottle(81, 94, 15, '#568145', '#a9c651');
  for (const x of [92, 94, 96]) box(r, x, 87 - (x - 92), 12, 8, '#e2a761', '#ffdf9f', '#995534');
  r.rect(92, 87, 16, 8, '#e2a761');
  for (const y of [85, 88, 91, 94]) r.hline(92, 107, y, y === 94 ? wood : '#ffdd96');
  box(r, 68, 95, 45, 4, '#994728', '#ffb056', wood);
  for (const x of [71, 106]) r.rect(x, 99, 3, 4, wood);
  for (let y = 110; y < 150; y++)
    for (let x = 0; x < 180; x++) {
      const a = (x + ((y - 110) % 20 < 10 ? 0 : 9)) % 18;
      r.set(x, y, (y - 110) % 10 === 0 || a === 0 ? '#b65a36' : (y - 110) % 10 === 1 ? '#f89756' : a < 4 ? '#e77e46' : '#ed884c');
    }
  r.rect(0, 133, 180, 18, '#9a4a32');
  r.rect(0, 134, 180, 4, '#e08948');
  r.hline(0, 179, 134, '#ffbd68');
  for (let x = 0; x < 180; x += 13) {
    r.rect(x, 140, 12, 33, '#91472f');
    r.vline(x, 140, 172, '#b85a35');
    r.vline(x + 12, 140, 172, '#6b3630');
    r.vline(x + 3, 141, 155, '#a65431');
    r.vline(x + 10, 150, 168, '#a85232');
  }
  for (const x of [5, 169]) {
    box(r, x - 3, 121, 16, 12, '#b54b30', '#ffa25b', wood);
    for (let k = 0; k < 5; k++) r.ball(x + 4 + (k - 2) * 4, 118 - (k % 3) * 5, 5, 8, '#639840', '#a9c651', '#396238');
    box(r, x - 4, 120, 18, 4, '#e16935', '#ffb662', wood);
  }

  r.hline(0, 179, 163, '#5b3030');
  r.rect(0, 164, 180, 10, '#c4773f');
  r.hline(0, 179, 164, '#faaf63');
  r.hline(0, 179, 166, '#985132');
}
function timber(p) {
  const { w, h } = p;
  p.rect(0, 0, w, h, wood);
  p.rect(0, 1, w, h - 3, '#a65731');
  p.hline(0, w - 1, 1, '#f3a762');
  p.hline(0, w - 1, 2, '#d67f42');
  p.hline(0, w - 1, h - 4, '#88402c');
  for (let x = 0; x < w; x += 30) {
    p.vline(x, 3, h - 3, '#7c3929');
    p.vline(x + 1, 3, h - 5, '#c67038');
    for (let y = 5; y < h - 5; y += 3) {
      const z = (x * 7 + y * 13) % 17;
      p.hline(x + 3 + z, x + 8 + z, y, z % 2 ? '#bc6835' : '#98482a');
    }
    p.rect(x + 3, 5, 2, 2, '#79372a');
    p.set(x + 3, 5, '#ffb65a');
  }
}
export function pilotSheet(Px, restaurant, root) {
  const atlas = new Px(512, 256),
    frames = {};
  function stamp(name, p, x, y, top = 0, h = p.h) {
    if (x + p.w > atlas.w || y + h > atlas.h) throw new Error(name);
    for (let j = 0; j < h; j++) p.d.copy(atlas.d, ((j + y) * atlas.w + x) * 4, (j + top) * p.w * 4, (j + 1 + top) * p.w * 4);
    frames[name] = {
      frame: { x, y, w: p.w, h },
      rotated: false,
      trimmed: false,
      sourceSize: { w: p.w, h },
      spriteSourceSize: { x: 0, y: 0, w: p.w, h },
    };
  }
  let i = 0;
  for (const [name, draw] of Object.entries(icons)) {
    const p = new Px(24, 24);
    draw(p);
    p.outline(ink);
    stamp(name, p, 186 + (i % 12) * 27, 2 + Math.floor(i / 12) * 27);
    i++;
  }
  dressRoom(restaurant);
  stamp('restaurant', restaurant, 2, 2, 18, 155);
  // Short display variant removes the upper hanging pans behind the sign and shortens
  // the lower woodwork. This leaves space around the actors without scaling the sprites down.
  for (let y = 32; y < 69; y++)
    for (let x = 65; x <= 114; x++) restaurant.set(x, y, (x + y) % 23 === 0 ? '#bb5f37' : y % 32 === 0 ? '#b45a33' : '#c8693f');
  const low = new Px(180, 125);
  for (let y = 0; y < 125; y++) {
    const row = y + (y < 84 ? 27 : y < 115 ? 31 : 48);
    const stride = restaurant.w * 4;
    restaurant.d.copy(low.d, y * stride, row * stride, (row + 1) * stride);
  }
  stamp('smallRoom', low, 202, 120);
  const plank = new Px(180, 20);
  timber(plank);
  stamp('wood', plank, 2, 162);
  const steam = new Px(6, 12);
  for (let y = 0; y < 12; y++) steam.rect(2 + Math.sin(y * 0.65) * 1.6, y, 2, 1, '#fff4cf');
  stamp('steam', steam, 186, 94);
  // Pre-shade the twelve cloth colours. Phaser's Canvas renderer ignores setTint().
  const { episodeColors } = JSON.parse(readFileSync(new URL('../src/data/v15/rewards_p02.json', import.meta.url), 'utf8'));
  const shade = (hex, ratio) =>
    '#' +
    hex
      .slice(1)
      .match(/../g)
      .map((ch) =>
        Math.round(parseInt(ch, 16) * ratio)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('');
  const stripes = [
    ['#fff6d9', '#fbe4b4', '#e5bd93', '#b67960'],
    ...episodeColors.map((col) => [col, shade(col, 0.94), shade(col, 0.84), shade(col, 0.68)]),
  ];
  stripes.forEach((colors, i) => {
    const x = 202 + i * 23;
    const p = new Px(20, 21);
    for (let k = 0; k < 20; k++) {
      const y = Math.round(12 + Math.sqrt(100 - (k - 9.5) ** 2) * 0.78);
      p.vline(k, 0, y, '#632937');
      p.vline(k, 0, y - 1, colors[3]);
      p.vline(k, 0, y - 3, colors[2]);
      p.vline(k, 0, 11, colors[1]);
      p.vline(k, 1, 9, colors[0]);
      p.set(k, 12, colors[0]);
    }
    stamp(i ? 'stripe' + i : 'cream', p, x, 94);
  });
  atlas.save('ui/pilot.png');
  writeFileSync(
    join(root, 'ui/pilot.json'),
    JSON.stringify({ frames, meta: { image: 'pilot.png', scale: '1', size: { w: atlas.w, h: atlas.h } } }, null, 2) + '\n',
  );
}
