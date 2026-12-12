// Winter Fest 2027 — PLACEHOLDER pixel art + asset manifest üretici.
// Yalnız public/assets/events/winter_fest_2027/ altına yazar; mevcut oyun assetlerine DOKUNMAZ.
// Nihai assetler geldiğinde: aynı yola aynı adla PNG koyun (veya manifestte `path` değiştirin). Oyun içi boyut
// manifestteki renderSize'dan gelir; PNG çözünürlüğü fiziksel boyutu değiştirmez.
// Çalıştırma: npm run assets:winter   (manifest + placeholder'ları yeniden yazar; nihai PNG'lerinizi korumak için
// --manifest-only bayrağıyla sadece manifesti yazabilirsiniz)
import { deflateSync, inflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'assets');
const EV = 'events/winter_fest_2027';
const MANIFEST_ONLY = process.argv.includes('--manifest-only');
// V1.4.9: public/assets/events/winter_fest_2027 now holds the FINAL art shipped in VC18 (manifest generatedBy
// 'tools/gen-winter-final.py', a tool that is not part of this repository). Never overwrite it with placeholders.
{
  const mp = join(ROOT, EV, 'winter_fest_2027_assets.json');
  const cur = existsSync(mp) ? JSON.parse(readFileSync(mp, 'utf8')) : null;
  if (cur && cur.generatedBy !== 'tools/gen-winter-placeholders.mjs' && !process.argv.includes('--force-placeholders')) {
    console.error(`Refusing to overwrite final event art (manifest generatedBy: ${cur.generatedBy}). Use --force-placeholders to override.`);
    process.exit(1);
  }
}

// ---------------------------------------------------------------- tiny PNG codec (RGBA, filter 0)
const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};
function encodePNG(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
function decodePNG(file) {
  // only for our own generated PNGs (8-bit RGBA, filter 0 rows)
  const b = readFileSync(file);
  const w = b.readUInt32BE(16);
  const h = b.readUInt32BE(20);
  let p = 8;
  const idat = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p);
    const type = b.toString('ascii', p + 4, p + 8);
    if (type === 'IDAT') idat.push(b.subarray(p + 8, p + 8 + len));
    p += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) raw.copy(out, y * w * 4, y * (w * 4 + 1) + 1, (y + 1) * (w * 4 + 1));
  return { w, h, d: out };
}
const hex = (c) => {
  if (!c) return [0, 0, 0, 0];
  const s = c.replace('#', '');
  const v = parseInt(s.slice(0, 6), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255, s.length > 6 ? parseInt(s.slice(6, 8), 16) : 255];
};
class Px {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.d = Buffer.alloc(w * h * 4);
  }
  set(x, y, c) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const [r, g, b, a] = hex(c);
    const i = (y * this.w + x) * 4;
    this.d[i] = r;
    this.d[i + 1] = g;
    this.d[i + 2] = b;
    this.d[i + 3] = a;
  }
  a(x, y) {
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.d[(y * this.w + x) * 4 + 3];
  }
  rect(x, y, w, h, c) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
  }
  ball(cx, cy, rx, ry, base, light, dark) {
    for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++)
      for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
        const nx = (x + 0.5 - cx) / rx;
        const ny = (y + 0.5 - cy) / ry;
        const d = nx * nx + ny * ny;
        if (d > 1) continue;
        const l = nx * 0.7 + ny * 0.7;
        this.set(x, y, l < -0.45 ? light : l > 0.42 || d > 0.82 ? dark : base);
      }
  }
  eyes(x1, x2, y, angry) {
    for (const x of [x1, x2]) {
      this.set(x, y, '#ffffff');
      this.set(x + 1, y, '#ffffff');
      this.set(x, y + 1, '#ffffff');
      this.set(x + 1, y + 1, '#1b1b25');
    }
    if (angry) {
      this.set(x1 - 1, y - 1, '#2a1010');
      this.set(x2 + 2, y - 1, '#2a1010');
    }
  }
  outline(c = '#1d1530') {
    const add = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!this.a(x, y) && (this.a(x - 1, y) > 128 || this.a(x + 1, y) > 128 || this.a(x, y - 1) > 128 || this.a(x, y + 1) > 128)) add.push([x, y]);
    for (const [x, y] of add) this.set(x, y, c);
  }
  save(rel) {
    if (MANIFEST_ONLY) return;
    const p = join(ROOT, EV, rel);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, encodePNG(this.w, this.h, this.d));
  }
}
// "PH" corner mark: every placeholder is visibly a placeholder in the Asset Preview
const mark = (p) => {
  p.set(0, 0, '#ff00ff');
  p.set(1, 0, '#ff00ff');
  p.set(0, 1, '#ff00ff');
};

// ---------------------------------------------------------------- manifest rows
const assets = [];
function A(id, rel, purpose, native, render, extra = {}) {
  assets.push({
    id, path: `assets/${EV}/${rel}`, placeholderPath: `assets/${EV}/${rel}`, purpose, nativeSize: native, renderSize: render,
    frames: extra.frames || 1, frameWidth: extra.frameWidth || native.w / (extra.frames || 1), frameHeight: native.h,
    facing: extra.facing || 'none', origin: extra.origin || { x: 0.5, y: 0.5 }, pivot: extra.pivot || extra.origin || { x: 0.5, y: 0.5 },
    anchor: extra.anchor || null, offset: extra.offset || { x: 0, y: 0 }, renderLayer: extra.layer || 'sprite', scaling: 'nearest',
    hitbox: extra.hitbox || 'none (visual only)', animation: extra.anim || null, transparency: true, notes: extra.notes || '',
  });
}

// ---------------------------------------------------------------- enemies (native ~16 px, rendered ×3 like the base game)
function enemy(id, rel, w, h, draw, render = 3) {
  const p = new Px(w, h);
  draw(p);
  p.outline();
  mark(p);
  p.save(rel);
  A(id, rel, 'event enemy body', { w, h }, { w: Math.round(w * render), h: Math.round(h * render) }, { facing: 'left', hitbox: 'none: combat uses data HP/x/y, not the sprite', layer: 'enemy' });
}
enemy('winter_enemy_gingerbread', 'enemies/gingerbread.png', 14, 18, (p) => {
  p.ball(7, 4.5, 4, 4, '#b8732e', '#d8984e', '#80481a');
  p.rect(3, 8, 8, 7, '#b8732e');
  p.rect(0, 9, 3, 3, '#b8732e');
  p.rect(11, 9, 3, 3, '#b8732e');
  p.rect(3, 15, 3, 3, '#b8732e');
  p.rect(8, 15, 3, 3, '#b8732e');
  p.rect(4, 10, 6, 1, '#ffffff');
  p.set(7, 12, '#f2525a');
  p.eyes(4, 8, 3, true);
});
enemy('winter_enemy_candy_cane', 'enemies/candy_cane.png', 12, 20, (p) => {
  for (let y = 5; y < 20; y++) p.rect(5, y, 3, 1, y % 4 < 2 ? '#e8402e' : '#ffffff');
  for (let x = 2; x < 9; x++) p.rect(x, 1 + Math.abs(x - 5) * 0.5, 2, 2, x % 3 ? '#ffffff' : '#e8402e');
  p.rect(1, 3, 2, 4, '#e8402e');
  p.eyes(4, 7, 9, true);
});
enemy('winter_enemy_chocolate', 'enemies/chocolate.png', 18, 16, (p) => {
  p.ball(9, 9, 8, 6.5, '#6b3a1f', '#8e5530', '#43220f');
  for (const [x, y] of [[4, 4], [8, 3], [13, 4]]) p.rect(x, y, 2, 2, '#43220f');
  p.eyes(5, 11, 8, true);
  p.rect(7, 12, 4, 1, '#2a1208');
});
enemy('winter_enemy_chocolate_mini', 'enemies/chocolate_mini.png', 12, 11, (p) => {
  p.ball(6, 6, 5, 4.5, '#6b3a1f', '#8e5530', '#43220f');
  p.eyes(3, 7, 5);
}, 2.1);
enemy('winter_enemy_gift_mimic', 'enemies/gift_mimic.png', 16, 16, (p) => {
  p.rect(1, 5, 14, 11, '#3fb6f0');
  p.rect(0, 3, 16, 3, '#1f74b8');
  p.rect(7, 3, 2, 13, '#ffd84a');
  p.rect(5, 0, 2, 3, '#ffd84a');
  p.rect(9, 0, 2, 3, '#ffd84a');
  p.eyes(3, 11, 8, true);
  for (let x = 4; x < 12; x += 2) p.set(x, 12, '#ffffff');
});
enemy('winter_enemy_ice_cube', 'enemies/ice_cube.png', 16, 16, (p) => {
  p.rect(1, 2, 14, 13, '#bfeaff');
  p.rect(1, 2, 14, 3, '#ffffff');
  p.rect(12, 2, 3, 13, '#7fc6e8');
  p.eyes(4, 9, 7, true);
  p.rect(5, 11, 5, 1, '#3f7fb0');
});
enemy('winter_enemy_santa_potato', 'enemies/santa_potato.png', 17, 18, (p) => {
  p.ball(8.5, 11, 7.5, 6.5, '#c9a063', '#e2c07f', '#9a7442');
  p.rect(3, 2, 11, 3, '#ffc928');
  p.rect(5, 0, 6, 2, '#ffc928');
  p.rect(12, 0, 2, 2, '#ffffff');
  p.rect(2, 5, 13, 1, '#ffffff');
  p.eyes(5, 10, 9);
}, 3);

// ---------------------------------------------------------------- bosses (36 px like potato_king, ×3.4)
function boss(id, rel, draw) {
  const p = new Px(36, 36);
  draw(p);
  p.outline();
  mark(p);
  p.save(rel);
  A(id, rel, 'event boss body', { w: 36, h: 36 }, { w: 122, h: 122 }, { facing: 'left', layer: 'enemy', hitbox: 'none: combat uses data' });
}
boss('winter_boss_gingerbread_king', 'bosses/gingerbread_king.png', (p) => {
  p.ball(18, 12, 9, 9, '#b8732e', '#d8984e', '#80481a');
  p.rect(8, 19, 20, 14, '#b8732e');
  p.rect(2, 21, 6, 6, '#b8732e');
  p.rect(28, 21, 6, 6, '#b8732e');
  p.rect(10, 2, 16, 4, '#ffd84a');
  for (const x of [10, 15, 20, 25]) p.rect(x, 0, 2, 2, '#ffd84a');
  p.rect(10, 23, 16, 2, '#ffffff');
  p.eyes(13, 21, 11, true);
  p.rect(14, 16, 8, 2, '#5a2a0a');
});
boss('winter_boss_feast_monster', 'bosses/feast_monster.png', (p) => {
  p.ball(18, 22, 16, 12, '#8e3b2a', '#c8603f', '#5a1f12');
  p.ball(18, 10, 10, 7, '#f4e2b0', '#ffffff', '#c8b488');
  for (const [x, y] of [[10, 8], [22, 7], [16, 12]]) p.rect(x, y, 3, 2, '#e8402e');
  p.rect(16, 1, 4, 4, '#3f9a3a');
  p.eyes(11, 23, 20, true);
  p.rect(12, 27, 13, 2, '#2a0a05');
  for (let x = 13; x < 25; x += 2) p.set(x, 27, '#ffffff');
});

// ---------------------------------------------------------------- accessories on existing enemies (anchor = top centre)
function acc(id, rel, w, h, draw, render, notes) {
  const p = new Px(w, h);
  draw(p);
  p.outline();
  mark(p);
  p.save(rel);
  A(id, rel, 'holiday accessory over an existing enemy', { w, h }, { w: w * render, h: h * render }, { origin: { x: 0.5, y: 1 }, anchor: 'sprite top-centre (per-enemy x/y/scale in config normalHats / bossAccessories)', layer: 'enemyAccessory', notes });
}
const santaHat = (body, trim) => (p) => {
  for (let y = 1; y < 7; y++) p.rect(3 + (y >> 1), y, 9 - y, 1, body);
  p.rect(1, 6, 11, 3, trim);
  p.rect(9, 0, 3, 3, trim);
};
acc('winter_acc_hat_red', 'accessories/hat_red.png', 13, 9, santaHat('#e8402e', '#ffffff'), 3, 'default normal-enemy hat');
acc('winter_acc_hat_green', 'accessories/hat_green.png', 13, 9, santaHat('#3f9a3a', '#ffffff'), 3);
acc('winter_acc_hat_gold', 'accessories/hat_gold.png', 13, 9, santaHat('#ffc928', '#ffffff'), 3, 'Santa Potato / golden variant');
acc('winter_acc_potato_king', 'accessories/potato_king_hat.png', 13, 9, santaHat('#e8402e', '#ffffff'), 3, 'sits ON the Potato King crown');
acc('winter_acc_giant_tomato', 'accessories/giant_tomato_hat.png', 15, 10, santaHat('#3f9a3a', '#fff4dc'), 3, 'Giant Tomato');
acc('winter_acc_boss_scarf', 'accessories/boss_scarf.png', 20, 7, (p) => {
  p.rect(0, 1, 20, 4, '#e8402e');
  for (let x = 0; x < 20; x += 4) p.rect(x, 1, 2, 4, '#ffffff');
  p.rect(14, 4, 4, 3, '#e8402e');
}, 3, 'generic accessory for all other bosses (anchor centre)');

// ---------------------------------------------------------------- cosmetics (chef 26×33 ×4; layers over the chef)
function cos(id, rel, w, h, draw, extra = {}) {
  const p = new Px(w, h);
  draw(p);
  if (!extra.noOutline) p.outline();
  mark(p);
  p.save(rel);
  const r = extra.render ?? 4;
  A(id, rel, extra.purpose || 'chef cosmetic layer', { w, h }, { w: Math.round(w * r), h: Math.round(h * r) }, { origin: extra.origin, anchor: extra.anchor, layer: extra.layer || 'chefCosmetic', hitbox: extra.hitbox, notes: extra.notes });
}
const hatChef = (c, band) => (p) => {
  p.ball(8, 4, 7, 4, '#ffffff', '#ffffff', '#d8d0e0');
  p.rect(3, 6, 12, 4, band);
  p.rect(12, 0, 4, 3, c);
};
cos('winter_cos_hat_chef', 'cosmetics/hats/winter_chef_hat.png', 18, 11, hatChef('#e8402e', '#e8402e'), { origin: { x: 0.5, y: 0 }, anchor: 'chef head_top (1,-16.5 native)', layer: 'hat (3)' });
cos('winter_cos_hat_legendary', 'cosmetics/hats/legendary_hat.png', 18, 12, hatChef('#ffc928', '#ffc928'), { origin: { x: 0.5, y: 0 }, anchor: 'chef head_top', layer: 'hat (3)' });
cos('winter_cos_hat_golden_potato', 'cosmetics/hats/golden_potato_hat.png', 16, 10, (p) => {
  p.ball(8, 6, 7, 4, '#ffc928', '#fff0a0', '#c98a0c');
  p.rect(2, 7, 12, 2, '#ffffff');
}, { origin: { x: 0.5, y: 0 }, anchor: 'chef head_top', layer: 'hat (3)' });
cos('winter_cos_hat_reindeer', 'cosmetics/hats/reindeer_hat.png', 22, 12, (p) => {
  p.rect(3, 6, 16, 5, '#8a5a2a');
  for (const x of [2, 4, 17, 19]) p.rect(x, 0, 2, 7, '#c8a060');
  p.rect(0, 2, 3, 2, '#c8a060');
  p.rect(19, 2, 3, 2, '#c8a060');
}, { origin: { x: 0.5, y: 0 }, anchor: 'chef head_top', layer: 'hat (3)', notes: 'prepared, not obtainable yet' });
cos('winter_cos_apron', 'cosmetics/aprons/winter_apron.png', 12, 12, (p) => {
  p.rect(1, 0, 10, 12, '#e8402e');
  for (let x = 1; x < 11; x += 3) p.rect(x, 4, 2, 2, '#ffffff');
  p.rect(1, 10, 10, 2, '#3f9a3a');
}, { origin: { x: 0.5, y: 0.5 }, anchor: 'chef torso (-1,6 native)', layer: 'apron (2) — hidden while an outfit is worn' });
const outfit = (main, trim) => (p) => {
  p.rect(6, 15, 14, 12, main);
  p.rect(6, 15, 14, 2, trim);
  p.rect(12, 17, 2, 10, trim);
  p.rect(4, 16, 3, 7, main);
  p.rect(19, 16, 3, 7, main);
};
cos('winter_cos_outfit_legendary', 'cosmetics/chef_sets/legendary_outfit.png', 26, 33, outfit('#b0262e', '#ffc928'), { origin: { x: 0.5, y: 0.5 }, anchor: 'chef body (same frame as chef.png)', layer: 'outfit (1)', noOutline: true, notes: 'full-body layer, same 26×33 frame as the chef' });
cos('winter_cos_outfit_winter', 'cosmetics/chef_sets/winter_outfit.png', 26, 33, outfit('#3f6fb0', '#ffffff'), { origin: { x: 0.5, y: 0.5 }, anchor: 'chef body', layer: 'outfit (1)', noOutline: true, notes: 'prepared, not obtainable yet' });
for (const [id, rel, a, b] of [['winter_cos_ladle_candy', 'cosmetics/ladles/candy_ladle.png', '#e8402e', '#ffffff'], ['winter_cos_ladle_golden', 'cosmetics/ladles/golden_ladle.png', '#c98a0c', '#ffe684']]) {
  cos(id, rel, 16, 16, (p) => {
    for (let y = 0; y < 9; y++) p.rect(7, y, 2, 1, y % 2 ? a : b);
    p.ball(8, 12, 6, 3.5, b, '#ffffff', a);
  }, { render: 3, purpose: 'ladle skin icon (the in-game ladle is redrawn with the palette in Cosmetics.js; collider unchanged)', hitbox: 'none: ladle colliders are physics shapes, never the sprite' });
}
// Ice cauldron: same 168×89 frame as kitchen/pot.png (drawn with the same transform → physics unchanged)
{
  const src = join(ROOT, 'kitchen', 'pot.png');
  const { w, h, d } = decodePNG(src);
  const p = new Px(w, h);
  for (let i = 0; i < w * h; i++) {
    const [r, g, b, a] = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2], d[i * 4 + 3]];
    const l = (r + g + b) / 3;
    p.d[i * 4] = Math.min(255, l * 0.75 + 40);
    p.d[i * 4 + 1] = Math.min(255, l * 0.95 + 50);
    p.d[i * 4 + 2] = Math.min(255, l * 1.1 + 70);
    p.d[i * 4 + 3] = a;
  }
  mark(p);
  p.save('cosmetics/cauldrons/ice_cauldron.png');
  A('winter_cos_cauldron_ice', 'cosmetics/cauldrons/ice_cauldron.png', 'cauldron skin: replaces kitchen/pot.png texture', { w, h }, { w: w * 3, h: h * 3 }, { origin: { x: 0, y: 0 }, anchor: 'same position/scale as pot.png (top-left, ×3)', layer: 'pot', hitbox: 'none: pot walls are physics shapes (POT_GEOM), never the sprite', notes: 'MUST keep the 168×89 frame (or the same aspect) so walls line up' });
}
for (const [id, rel, c1, c2] of [['winter_cos_projectile_snow', 'cosmetics/projectiles/snow_projectile.png', '#ffffff', '#bfeaff'], ['winter_cos_projectile_golden_snow', 'cosmetics/projectiles/golden_snow_projectile.png', '#ffe684', '#ffc928']]) {
  cos(id, rel, 8, 8, (p) => {
    for (let i = 0; i < 8; i++) {
      p.set(i, 3.5, c1);
      p.set(3.5, i, c1);
      p.set(i, i, c2);
      p.set(7 - i, i, c2);
    }
  }, { render: 2.2, purpose: 'shot effect (replaces oil_* projectile sprite only)', noOutline: false });
}
cos('winter_cos_kitchen_decor', 'cosmetics/kitchen/kitchen_decor.png', 180, 26, (p) => {
  for (let x = 0; x < 180; x++) p.set(x, 4 + Math.round(Math.sin(x / 9) * 3), '#2e6b2a');
  const cols = ['#f2525a', '#ffd84a', '#5ccf3e', '#3fb6f0'];
  for (let x = 6, i = 0; x < 180; x += 12, i++) p.rect(x, 7 + Math.round(Math.sin(x / 9) * 3), 3, 4, cols[i % 4]);
  for (let x = 0; x < 180; x += 30) p.rect(x + 12, 14, 6, 10, '#3f9a3a');
}, { render: 3, origin: { x: 0, y: 0 }, anchor: 'top-left of the battle background', layer: 'kitchenDecor', noOutline: true, purpose: 'permanent kitchen decoration cosmetic (garland + lights)' });

// ---------------------------------------------------------------- environment
function env(id, rel, w, h, draw, render, extra = {}) {
  const p = new Px(w, h);
  draw(p);
  mark(p);
  p.save(rel);
  A(id, rel, extra.purpose || 'seasonal environment', { w, h }, { w: w * render, h: h * render }, { origin: extra.origin || { x: 0, y: 0 }, anchor: extra.anchor, layer: extra.layer || 'background' });
}
env('winter_bg_kitchen_lights', 'backgrounds/kitchen_lights.png', 180, 14, (p) => {
  for (let x = 0; x < 180; x++) p.set(x, 3 + Math.round(Math.sin(x / 7) * 2), '#1d1530');
  const cols = ['#f2525a', '#ffd84a', '#5ccf3e', '#3fb6f0', '#d08bff'];
  for (let x = 4, i = 0; x < 180; x += 8, i++) p.rect(x, 5 + Math.round(Math.sin(x / 7) * 2), 2, 3, cols[i % 5]);
}, 3, { anchor: 'top of the battle area', layer: 'kitchenOverlay', purpose: 'coloured lights over the normal kitchen during the event' });
env('winter_bg_menu_overlay', 'backgrounds/menu_overlay.png', 180, 20, (p) => {
  for (let x = 0; x < 180; x++) for (let y = 0; y < 6 + Math.round(Math.abs(Math.sin(x / 11)) * 5); y++) p.set(x, y, y < 3 ? '#ffffff' : '#e6f4ff');
}, 3, { anchor: 'top of the menu', layer: 'menuOverlay', purpose: 'snowy edge over the main menu' });
env('winter_bg_kitchen', 'backgrounds/holiday_kitchen.png', 180, 170, (p) => {
  p.rect(0, 0, 180, 170, '#2a3a5a');
  for (let y = 0; y < 170; y += 10) for (let x = (y / 10) % 2 ? 5 : 0; x < 180; x += 10) p.rect(x, y, 5, 5, '#33476b');
  p.rect(0, 120, 180, 50, '#4a3a2a');
}, 3, { anchor: 'battle background (same frame as kitchen/battle_bg.png 180×170)', layer: 'background', purpose: 'holiday kitchen background (event levels)' });
env('winter_deco_tree', 'decorations/tree.png', 20, 30, (p) => {
  for (let y = 2; y < 24; y++) p.rect(10 - Math.floor(y / 2.4), y, Math.floor(y / 1.2) + 1, 1, '#2e7d32');
  p.rect(8, 24, 4, 5, '#6b3a1a');
  for (const [x, y, c] of [[9, 7, '#f2525a'], [6, 13, '#ffd84a'], [13, 15, '#3fb6f0'], [8, 19, '#f2525a'], [14, 21, '#ffd84a']]) p.rect(x, y, 2, 2, c);
  p.rect(9, 0, 2, 2, '#ffd84a');
}, 3, { origin: { x: 0.5, y: 1 }, anchor: 'floor, right corner of the battle area', layer: 'decoration', purpose: 'holiday tree' });
env('winter_deco_gifts', 'decorations/gifts.png', 22, 12, (p) => {
  p.rect(0, 3, 9, 9, '#f2525a');
  p.rect(4, 3, 1, 9, '#ffd84a');
  p.rect(10, 5, 12, 7, '#3fb6f0');
  p.rect(15, 5, 2, 7, '#ffffff');
}, 3, { origin: { x: 0.5, y: 1 }, anchor: 'floor', layer: 'decoration', purpose: 'decorative gift boxes' });
env('winter_deco_garland', 'decorations/garland.png', 60, 10, (p) => {
  for (let x = 0; x < 60; x++) p.rect(x, 2 + Math.round(Math.sin(x / 6) * 2), 1, 3, '#2e7d32');
}, 3, { layer: 'decoration', purpose: 'pine garland' });

// ---------------------------------------------------------------- effects (sprite sheets: horizontal strips)
function fx(id, rel, fw, fh, frames, drawFrame, render, anim) {
  const p = new Px(fw * frames, fh);
  for (let f = 0; f < frames; f++) drawFrame(p, f * fw, f);
  mark(p);
  p.save(rel);
  A(id, rel, 'effect', { w: fw * frames, h: fh }, { w: Math.round(fw * render), h: Math.round(fh * render) }, { frames, frameWidth: fw, layer: 'effect', anim: { name: id, fps: anim.fps, loop: anim.loop } });
}
fx('winter_fx_snowflake', 'effects/snowflake.png', 7, 7, 1, (p, o) => {
  for (let i = 0; i < 7; i++) {
    p.set(o + i, 3, '#ffffff');
    p.set(o + 3, i, '#ffffff');
  }
  p.set(o + 1, 1, '#e6f4ff');
  p.set(o + 5, 5, '#e6f4ff');
  p.set(o + 5, 1, '#e6f4ff');
  p.set(o + 1, 5, '#e6f4ff');
}, 2.5, { fps: 0, loop: false });
fx('winter_fx_confetti', 'effects/confetti.png', 6, 6, 4, (p, o, f) => {
  const c = ['#f2525a', '#ffd84a', '#5ccf3e', '#3fb6f0'][f];
  p.rect(o + 1 + (f % 2), 1, 3 - (f % 2), 4 - (f % 2), c);
}, 3, { fps: 12, loop: true });
fx('winter_fx_ice_break', 'effects/ice_break.png', 16, 16, 4, (p, o, f) => {
  const r = 2 + f * 2;
  for (let a = 0; a < 8; a++) p.rect(o + 8 + Math.round(Math.cos(a) * r), 8 + Math.round(Math.sin(a) * r), 2, 2, f < 3 ? '#bfeaff' : '#ffffff');
}, 3, { fps: 14, loop: false });
fx('winter_fx_gift_burst', 'effects/gift_burst.png', 16, 16, 4, (p, o, f) => {
  for (let a = 0; a < 6; a++) {
    const r = 1 + f * 2;
    p.rect(o + 8 + Math.round(Math.cos(a * 1.05) * r), 8 + Math.round(Math.sin(a * 1.05) * r), 2, 2, ['#ffd84a', '#f2525a', '#3fb6f0'][a % 3]);
  }
}, 3, { fps: 14, loop: false });
fx('winter_fx_boss_defeat', 'effects/boss_defeat.png', 24, 24, 4, (p, o, f) => {
  for (let a = 0; a < 10; a++) {
    const r = 2 + f * 3;
    p.rect(o + 12 + Math.round(Math.cos(a * 0.63) * r), 12 + Math.round(Math.sin(a * 0.63) * r), 2, 2, a % 2 ? '#ffd84a' : '#ffffff');
  }
}, 4, { fps: 12, loop: false });

// ---------------------------------------------------------------- UI
function ui(id, rel, w, h, draw, render, extra = {}) {
  const p = new Px(w, h);
  draw(p);
  if (!extra.noOutline) p.outline();
  mark(p);
  p.save(rel);
  A(id, rel, extra.purpose || 'event UI', { w, h }, { w: Math.round(w * render), h: Math.round(h * render) }, { layer: 'ui', hitbox: extra.hitbox, origin: extra.origin, notes: extra.notes });
}
ui('winter_ui_golden_bell', 'ui/golden_bell.png', 8, 8, (p) => {
  p.ball(4, 3.5, 3.5, 3.2, '#ffc928', '#fff0a0', '#c98a0c');
  p.rect(1, 5, 6, 2, '#ffc928');
  p.set(3, 7, '#6b4a08');
  p.set(4, 7, '#6b4a08');
}, 3, { purpose: 'Golden Bell pot ball (winter_golden_bell) + HUD counter', hitbox: 'physics radius = OILS.bell.radius (12 px), the sprite is drawn at 24×24 like an oil ball', notes: 'keep it round & bright: it must read as different from oil balls' });
ui('winter_ui_snowflake', 'ui/snowflake_currency.png', 12, 12, (p) => {
  for (let i = 0; i < 12; i++) {
    p.set(i, 5.5, '#bfeaff');
    p.set(5.5, i, '#bfeaff');
    p.set(i, i, '#ffffff');
    p.set(11 - i, i, '#ffffff');
  }
}, 2, { purpose: 'Snowflake currency icon (winter_snowflake_2027)' });
ui('winter_ui_snowstorm', 'ui/snowstorm.png', 16, 16, (p) => {
  p.ball(8, 8, 7, 7, '#3fb6f0', '#8fe0ff', '#1f74b8');
  for (let i = 3; i < 13; i++) {
    p.set(i, 8, '#ffffff');
    p.set(8, i, '#ffffff');
  }
}, 2.5, { purpose: 'Snowstorm ability icon' });
ui('winter_ui_event_button', 'ui/event_button.png', 16, 16, (p) => {
  for (let y = 2; y < 13; y++) p.rect(8 - Math.floor(y / 2), y, Math.floor(y / 1.0) || 1, 1, '#2e7d32');
  p.rect(7, 13, 2, 3, '#6b3a1a');
  p.rect(7, 0, 2, 2, '#ffd84a');
  p.set(6, 7, '#f2525a');
  p.set(10, 10, '#3fb6f0');
}, 3, { purpose: 'main-menu event entry icon' });
ui('winter_ui_logo', 'ui/logo.png', 64, 22, (p) => {
  p.rect(0, 0, 64, 22, '#b0262e');
  p.rect(2, 2, 60, 18, '#e8402e');
  for (let x = 4; x < 60; x += 6) p.rect(x, 4, 3, 3, '#ffffff');
  p.rect(4, 12, 56, 4, '#ffd84a');
}, 4, { purpose: 'event logo (title text is rendered by the game in TR/EN on top)', noOutline: true });
ui('winter_ui_map', 'ui/event_map.png', 90, 120, (p) => {
  p.rect(0, 0, 90, 120, '#e6f4ff');
  for (let i = 0; i < 10; i++) p.rect(10 + (i % 2) * 50, 110 - i * 11, 20, 6, '#bfeaff');
  for (let y = 0; y < 120; y += 3) p.set(45 + Math.round(Math.sin(y / 9) * 25), y, '#7fc6e8');
}, 4, { purpose: 'event level map background', noOutline: true });
ui('winter_ui_final_reward_frame', 'ui/final_reward_frame.png', 40, 30, (p) => {
  p.rect(0, 0, 40, 30, '#ffc928');
  p.rect(2, 2, 36, 26, '#3a3358');
  for (let x = 0; x < 40; x += 5) p.set(x, 0, '#ffffff');
}, 4, { purpose: 'final reward screen decoration', noOutline: true });

// ---------------------------------------------------------------- audio (placeholders = existing sounds as fallback)
const audioRows = [
  ['winter_audio_music', 'audio/holiday_music.ogg', 'holiday music loop', 'music'],
  ['winter_audio_bell', 'audio/golden_bell.wav', 'Golden Bell catch', 'coin'],
  ['winter_audio_snowstorm', 'audio/snowstorm.wav', 'Snowstorm activation', 'shield'],
  ['winter_audio_ice_break', 'audio/ice_break.wav', 'ice shield break', 'hit'],
  ['winter_audio_celebration', 'audio/celebration.wav', 'final celebration', 'victory'],
];
const audio = audioRows.map(([id, rel, purpose, fallback]) => ({ id, path: null, plannedPath: `assets/${EV}/${rel}`, purpose, fallback, notes: 'set `path` to the planned path once the file exists; until then the fallback sound plays' }));

const manifest = {
  schemaVersion: 1,
  eventId: 'winter_fest_2027',
  generatedBy: 'tools/gen-winter-placeholders.mjs',
  conventions: {
    pixelArt: 'nearest-neighbour scaling, transparent PNG, no anti-aliased edges',
    sizes: 'renderSize is the on-screen size in game pixels (game is 540 px wide). nativeSize is the placeholder PNG size. A final PNG may use a different native size: the game always draws it at renderSize, so physics/hitboxes never change.',
    spriteSheets: 'animated assets are horizontal strips of `frames` equal frames (frameWidth × frameHeight)',
    facing: 'enemies face LEFT (they walk right-to-left toward the chef)',
    placeholderMark: 'placeholders carry a 3-pixel magenta mark in the top-left corner',
  },
  assets,
  audio,
};
const mp = join(ROOT, EV, 'winter_fest_2027_assets.json');
mkdirSync(dirname(mp), { recursive: true });
writeFileSync(mp, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`winter_fest_2027: ${assets.length} image assets${MANIFEST_ONLY ? ' (manifest only)' : ''}, ${audio.length} audio slots -> ${mp}`);
if (!existsSync(join(ROOT, 'kitchen', 'pot.png'))) console.warn('pot.png missing');
