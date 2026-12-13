// Asset Preview (DEBUG BUILDS ONLY — not registered in production). For integrating the final event art:
// every manifest asset at its real in-game render size with native size, normal enemies with their holiday hats,
// the chef with any cosmetic combination (preview only, never saved), skins and sprite-sheet animations.
import Phaser from 'phaser';
import { app } from '../game/AppState.js';
import { text, button, backdrop, COLORS } from '../ui/widgets.js';
import { allAssets, applyRender, assetDef } from '../events/EventAssets.js';
import { EVENT_CONFIGS } from '../events/EventManager.js';
import { COSMETICS, CATEGORIES, chefLayers, SETS } from '../events/Cosmetics.js';
import { ENEMIES } from '../data/content.js';

const PAGES = ['Event enemies & bosses', 'Holiday hats on normal enemies', 'Chef cosmetics', 'Ladle / cauldron / shots / kitchen', 'Effects, UI & decorations'];

export class AssetPreviewScene extends Phaser.Scene {
  constructor() {
    super('AssetPreview');
    this.page = 0;
    this.look = {}; // preview-only cosmetic selection per category
  }
  create() {
    const { width: W, height: H } = this.scale;
    this.W = W;
    this.H = H;
    backdrop(this, 0x203040, 0x101820);
    text(this, W / 2, 26, `ASSET PREVIEW · ${PAGES[this.page]}`, 18, '#ffd84a');
    text(this, W / 2, 50, 'debug build only · sizes: native → in-game render (px) · magenta dot = placeholder', 11, '#bfeaff');
    button(this, 50, H - 36, 80, 44, '◀', () => this.go(-1), { size: 18 });
    button(this, W - 50, H - 36, 80, 44, '▶', () => this.go(1), { size: 18 });
    button(this, W / 2, H - 36, 180, 44, 'BACK TO MENU', () => this.scene.start('Menu'), { size: 14, skin: 'grey' });
    [this.pageEnemies, this.pageHats, this.pageChef, this.pageSkins, this.pageFx][this.page].call(this);
  }
  go(d) {
    this.page = (this.page + d + PAGES.length) % PAGES.length;
    this.scene.restart();
  }
  tile(i, cols, id, label, opts = {}) {
    const cw = (this.W - 20) / cols;
    const x = 10 + cw * (i % cols) + cw / 2;
    const y = 120 + Math.floor(i / cols) * (opts.rowH || 150);
    const a = assetDef(id);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.25);
    g.fillRoundedRect(x - cw / 2 + 4, y - 50, cw - 8, (opts.rowH || 150) - 10, 10);
    let img = null;
    if (id && this.textures.exists(id)) {
      img = a?.frames > 1 ? this.add.sprite(x, y + 10, id, 0) : this.add.image(x, y + 10, id);
      applyRender(img, id, opts.factor || 1);
      const fit = Math.min(1, (cw - 16) / img.displayWidth, 100 / img.displayHeight);
      img.setScale(img.scaleX * fit, img.scaleY * fit);
      if (a?.frames > 1 && this.anims.exists(id)) img.play({ key: id, repeat: -1 });
    }
    text(this, x, y + 74, label || id, 10, '#ffffff', { wrap: cw - 10 });
    if (a) text(this, x, y + 90, `${a.nativeSize.w}×${a.nativeSize.h} → ${a.renderSize.w}×${a.renderSize.h}${a.frames > 1 ? ` · ${a.frames}f @${a.animation?.fps}fps` : ''}`, 9, '#bfeaff');
    return img;
  }
  pageEnemies() {
    const ids = allAssets().filter((a) => /winter_(enemy|boss)_/.test(a.id)).map((a) => a.id);
    ids.forEach((id, i) => this.tile(i, 3, id));
  }
  pageHats() {
    const cfg = EVENT_CONFIGS[0];
    const types = ['tomato', 'pepper', 'egg', 'potato', 'armored_potato', 'salt', 'mushroom', 'onion', 'giant_tomato', 'potato_king', 'giant_mushroom', 'spaghetti_king'];
    types.forEach((type, i) => {
      const cols = 4;
      const cw = (this.W - 20) / cols;
      const x = 10 + cw * (i % cols) + cw / 2;
      const y = 130 + Math.floor(i / cols) * 190;
      const def = ENEMIES[type];
      const spr = this.add.image(x, y + 20, def.sprite || type).setScale(def.boss ? 3.4 * 0.7 : 3);
      const a = def.boss ? cfg.bossAccessories[type] || cfg.bossAccessories.default : cfg.normalHats[type] || cfg.normalHats.default;
      const px = spr.displayWidth / spr.width;
      if (this.textures.exists(a.asset)) {
        const hat = this.add.image(spr.x + a.x * px, a.anchor === 'center' ? spr.y + a.y * px : spr.y - spr.displayHeight / 2 + a.y * px + 2, a.asset).setOrigin(0.5, a.anchor === 'center' ? 0.5 : 1);
        applyRender(hat, a.asset, (a.scale || 1) * (def.boss ? 0.7 : 1));
      }
      text(this, x, y + 90, `${type}\n${a.asset.replace('winter_acc_', '')} x${a.x} y${a.y} s${a.scale}`, 9, '#ffffff', { wrap: cw - 6 });
    });
  }
  pageChef() {
    const W = this.W;
    const chef = this.add.image(W / 2, 250, 'chef').setScale(6);
    const fake = { cosmetics: { owned: Object.fromEntries(Object.keys(COSMETICS).map((k) => [k, { at: 0 }])), equipped: { ...this.look } } };
    chefLayers(fake, this, chef);
    text(this, W / 2, 380, 'Preview only — nothing is saved. Render order: outfit < apron (hidden by outfit) < hat', 11, '#d8c9b0', { wrap: W - 40 });
    ['hat', 'apron', 'outfit'].forEach((cat, i) => {
      const opts = [null, ...Object.keys(COSMETICS).filter((k) => COSMETICS[k].category === cat)];
      const cur = this.look[cat] || null;
      const y = 430 + i * 64;
      text(this, 40, y, cat.toUpperCase(), 14, '#bfeaff', { ox: 0 });
      text(this, W / 2, y, cur ? COSMETICS[cur].name : '— default —', 13, '#ffffff');
      button(this, W - 60, y, 80, 44, '▶', () => {
        const nx = opts[(opts.indexOf(cur) + 1) % opts.length];
        if (nx) this.look[cat] = nx;
        else delete this.look[cat];
        this.scene.restart();
      }, { size: 16 });
    });
    button(this, W / 2, 640, 300, 50, 'FULL LEGENDARY SET', () => {
      for (const p of SETS.winter_2027_legendary_chef_set.pieces) this.look[COSMETICS[p].category] = p;
      this.scene.restart();
    }, { size: 14, skin: 'yellow' });
    button(this, W / 2, 704, 300, 50, 'CLEAR', () => {
      this.look = {};
      this.scene.restart();
    }, { size: 14, skin: 'grey' });
  }
  pageSkins() {
    const ids = ['winter_cos_ladle_candy', 'winter_cos_ladle_golden', 'winter_cos_projectile_snow', 'winter_cos_projectile_golden_snow', 'winter_ui_golden_bell', 'winter_cos_cauldron_ice', 'winter_cos_kitchen_decor', 'winter_bg_kitchen_lights', 'winter_bg_kitchen'];
    ids.forEach((id, i) => this.tile(i, 3, id, id.replace('winter_', ''), { rowH: 170 }));
    // ladle palette swatches (the in-game ladle is redrawn with these colours)
    ['winter_2027_candy_ladle', 'winter_2027_golden_ladle'].forEach((id, i) => {
      const p = COSMETICS[id].palette;
      Object.values(p).forEach((col, k) => this.add.rectangle(40 + i * 260 + k * 24, this.H - 100, 20, 20, col).setStrokeStyle(2, 0x000000));
      text(this, 40 + i * 260, this.H - 124, `${id} palette`, 10, '#ffffff', { ox: 0 });
    });
  }
  pageFx() {
    const ids = allAssets().filter((a) => /winter_(fx|ui|deco|bg_menu)/.test(a.id)).map((a) => a.id);
    ids.forEach((id, i) => this.tile(i, 4, id, id.replace('winter_', ''), { rowH: 140 }));
    text(this, this.W / 2, this.H - 80, `Audio slots: ${(EVENT_CONFIGS[0] && app && 'see manifest .audio (fallback sounds until files exist)') || ''}`, 11, '#d8c9b0');
  }
}
