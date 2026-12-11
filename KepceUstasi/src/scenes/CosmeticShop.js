// CosmeticShop — V1.4.x cosmetics shop (Cosmetics / Gold / Premium tabs), item detail page and the paged wardrobe.
// RECOVERED SOURCE: re-written from the behaviour of the V1.4.9 VC18 production bundle (the original source of these
// screens was not available). Layout values, texts, prices and rules follow the VC18 bundle; names are new.
// Cosmetics are visual only (no stat effect). Base items are bought with tips (shown as "gold").
// Real-money products (tip_pack, starter_pack, remove_ads) still go through PurchaseService + Monetization
// (one grant per purchase token; restore only for non-consumables).
import { app } from '../game/AppState.js';
import { LM_EN } from '../lang.js';
import { text, panel, button } from '../ui/widgets.js';
import { purchaseService } from '../platform/PurchaseService.js';
import { applyPurchase, restorePurchases, hasEntitlement } from '../systems/Monetization.js';
import {
  COSMETICS, SETS, RARITY_COLOR, BASE_ITEMS, BASE_IDS, cosmeticsSave, owns, grantCosmetic, equip, unequip, equipSet,
  equippedId, isEquipped, chefLayers, signatureFor, activeSignature, retireBaseAprons, buyBaseItem, equipBase,
} from '../events/Cosmetics.js';

export { buyBaseItem, equipBase }; // atomic tip purchase lives in Cosmetics.js (testable without Phaser)

const T = (tr, en) => (LM_EN ? en : tr);
const BASE_CATS = ['hat', 'outfit', 'ladle', 'cauldron', 'kitchen', 'projectile'];
const LABELS = {
  all: T('Tümü', 'All'), hat: T('Şapka', 'Hats'), apron: T('Önlük', 'Aprons'), outfit: T('Kostüm', 'Outfits'), ladle: T('Kepçe', 'Ladles'),
  cauldron: T('Kazan', 'Cauldrons'), kitchen: T('Mutfak', 'Kitchens'), projectile: T('Atış', 'Shots'), special: T('Özel', 'Special'),
};
const RARITY_NAME = { common: T('Yaygın', 'Common'), rare: T('Nadir', 'Rare'), epic: T('Epik', 'Epic'), legendary: T('Efsanevi', 'Legendary') };
const DEFAULT_ICON = { hat: 'chef', apron: 'chef', outfit: 'chef', ladle: 'ic_hand', cauldron: 'pot', kitchen: 'battle_bg', projectile: 'oil_normal' };
const money = () => Math.max(0, Number(app.save.tips) || 0);
const fmt = (v) => `${v.toLocaleString(LM_EN ? 'en-US' : 'tr-TR')} ${T('altın', 'gold')}`;

function fitImage(scene, c, key, x, y, w, h) {
  if (!scene.textures.exists(key)) return null;
  const img = scene.add.image(x, y, key);
  img.setScale(Math.min(w / img.width, h / img.height));
  c.add(img);
  return img;
}
const btn = (scene, c, x, y, w, h, label, go, active = true, skin = 'blue', size = 15) =>
  c.add(button(scene, x, y, w, h, label, go, { size, skin, enabled: active, radius: 12 }));

function header(scene, c, top) {
  if (retireBaseAprons(app.save)) {
    app.persist();
    scene.refreshTips?.();
  }
  c.add(panel(scene, 36, top + 42, 468, 40, { fill: 0x3c3144, radius: 12 }));
  fitImage(scene, c, 'coin', 62, top + 62, 24, 24);
  c.add(text(scene, 82, top + 62, fmt(money()), 19, '#ffd985', { ox: 0 }));
  c.add(text(scene, 483, top + 62, `${BASE_IDS.filter((id) => owns(app.save, id)).length}/${BASE_IDS.length}`, 16, '#bfeaff', { ox: 1 }));
}
function filters(scene, c, top, selected, values, go) {
  values.forEach((cat, i) => btn(scene, c, 91 + (i % 4) * 119, top + Math.floor(i / 4) * 43, 112, 37, LABELS[cat], () => go(cat), true, selected === cat ? 'yellow' : 'grey', 14));
}
// Preview of the chef (or the item) with `id` tried on, on a COPY of the cosmetics save.
function preview(scene, c, id, areaY, save, cat = null) {
  const v = COSMETICS[id];
  const cx = 270;
  const pc = JSON.parse(JSON.stringify(save.cosmetics || { owned: {}, equipped: {} }));
  pc.equipped ||= {};
  if (v) {
    pc.equipped[v.category] = id;
    if (v.category === 'apron') delete pc.equipped.outfit;
    if (v.category === 'outfit' && BASE_ITEMS[id]) delete pc.equipped.hat;
  } else if (id === null && cat) delete pc.equipped[cat];
  const test = { cosmetics: pc };
  c.add(panel(scene, 42, areaY, 456, 216, { fill: 0x292237, light: 0x40334d, radius: 18 }));
  if (!v && cat === 'projectile') {
    const fx = activeSignature(test, (k) => scene.textures.exists(k));
    fitImage(scene, c, fx?.key || 'oil_normal', cx, areaY + 96, 86, 86);
    c.add(text(scene, cx, areaY + 166, fx ? T(fx.tr, fx.en) : T('Standart yağ atışı', 'Standard oil shot'), 18, '#ffffff', { wrap: 380 }));
    c.add(text(scene, cx, areaY + 192, T('Kostüme göre otomatik', 'Automatic by costume'), 13, '#d8c9b0'));
  } else if (!v && cat && ['ladle', 'cauldron', 'kitchen'].includes(cat)) {
    fitImage(scene, c, { ladle: 'ic_hand', cauldron: 'pot', kitchen: 'battle_bg' }[cat], cx, areaY + 106, 350, 166);
  } else if (!v || ['hat', 'apron', 'outfit'].includes(v.category)) {
    const fx = v?.category === 'outfit' ? signatureFor(test) : null;
    const chefX = fx ? 198 : cx;
    c.add(scene.add.rectangle(chefX, areaY + 190, 135, 9, 0x171520).setAlpha(0.65));
    const chef = scene.add.image(chefX, areaY + 106, 'chef').setScale(fx ? 4.5 : 5);
    c.add(chef);
    chefLayers(test, scene, chef).forEach((l) => c.add(l));
    if (fx) {
      c.add(text(scene, 393, areaY + 51, T('ÖZEL ATIŞ', 'SIGNATURE SHOT'), 13, '#ffd985'));
      fitImage(scene, c, fx.key, 393, areaY + 103, 54, 54);
      c.add(text(scene, 393, areaY + 147, T(fx.tr, fx.en), 13, '#ffffff', { wrap: 134 }));
      if (equippedId(test, 'projectile')) c.add(text(scene, 393, areaY + 174, T('Atış seçimi öncelikli', 'Custom shot overrides'), 11, '#d8c9b0', { wrap: 136 }));
    }
  } else {
    const k = v.category === 'kitchen';
    fitImage(scene, c, v.assetKey, cx, areaY + 106, k ? 380 : 300, k ? 176 : 166);
  }
  if (v) c.add(text(scene, cx, areaY + 199, RARITY_NAME[v.rarity] || '', 14, RARITY_COLOR[v.rarity]));
}
function card(scene, c, id, x, y, w, h, selected, go, mode, cat) {
  const v = COSMETICS[id];
  const owned = !!v && owns(app.save, id);
  const eq = !!v && isEquipped(app.save, id);
  c.add(panel(scene, x, y, w, h, { fill: selected ? 0x4c3b35 : 0x342b42, light: selected ? 0xd5ab55 : 0x52465e, radius: 12 }));
  fitImage(scene, c, v?.assetKey || DEFAULT_ICON[cat] || 'chef', x + w / 2, y + 40, w - 16, 62);
  c.add(text(scene, x + w / 2, y + 79, v ? v.name : cat === 'projectile' ? T('Otomatik', 'Auto') : T('Standart', 'Default'), 14, v ? RARITY_COLOR[v.rarity] : '#ffffff', { wrap: w - 12 }));
  const tag = !id
    ? equippedId(app.save, cat) ? T('Standart', 'Default') : T('Kuşanıldı', 'Equipped')
    : eq ? T('Kuşanıldı', 'Equipped') : owned ? T('Sahipsin', 'Owned') : mode === 'shop' ? fmt(v.price) : T('Kilitli', 'Locked');
  c.add(text(scene, x + w / 2, y + h - 15, tag, 13, eq ? '#a8f2b1' : owned ? '#bfeaff' : '#ffd985'));
  const hit = scene.add.zone(x + w / 2, y + h / 2, w, h).setInteractive();
  hit.on('pointerup', go);
  c.add(hit);
}
function pager(scene, c, top, h, page, total, go) {
  const y = top + h - 65;
  btn(scene, c, 95, y, 100, 40, '◀', () => go(page - 1), page > 0, 'grey');
  btn(scene, c, 445, y, 100, 40, '▶', () => go(page + 1), page + 1 < total, 'grey');
  c.add(text(scene, 270, y, `${page + 1} / ${total}`, 16, '#d8c9b0'));
}
// Re-dress the restaurant chef on the main menu after an equip change.
function refreshMenuChef(scene) {
  const chef = scene.baseChef;
  if (!chef || !chef.active) return;
  scene.baseChefLayers?.forEach((l) => {
    scene.tweens.killTweensOf(l);
    l.destroy();
  });
  chef.setTexture('chef');
  scene.baseChefLayers = chefLayers(app.save, scene, chef);
  if (!app.save.settings.lowMotion) {
    scene.tweens.killTweensOf(chef);
    scene.tweens.add({ targets: [chef, ...scene.baseChefLayers], y: '-=4', duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }
}

const CosmeticShop = {
  openShop(tab = 'cosmetics', cat = 'all', page = 0) {
    const { c, top, h } = this.openOverlay(T('MAĞAZA', 'SHOP'), 900);
    header(this, c, top);
    [['cosmetics', T('Kozmetikler', 'Cosmetics')], ['gold', T('Altın', 'Gold')], ['premium', 'Premium']].forEach(([key, name], i) =>
      btn(this, c, 110 + i * 160, top + 109, 150, 44, name, () => this.openShop(key), true, key === tab ? 'yellow' : 'blue', 16));
    if (tab === 'cosmetics') {
      filters(this, c, top + 165, cat, ['all', ...BASE_CATS], (v) => this.openShop(tab, v, 0));
      const ids = BASE_IDS.filter((id) => cat === 'all' || COSMETICS[id].category === cat);
      const per = 6;
      const total = Math.max(1, Math.ceil(ids.length / per));
      page = Math.min(total - 1, Math.max(page, 0));
      const rowH = Math.min(166, Math.floor((h - 322) / 3));
      ids.slice(page * per, page * per + per).forEach((id, i) =>
        card(this, c, id, 42 + (i % 2) * 232, top + 229 + Math.floor(i / 2) * (rowH + 8), 224, rowH, false, () => this.openBaseItem(id, cat, page), 'shop', cat));
      pager(this, c, top, h, page, total, (p) => this.openShop(tab, cat, p));
      return;
    }
    const live = purchaseService.isAvailable();
    c.add(text(this, 270, top + 161, live ? T('Google Play üzerinden güvenli satın alma', 'Secure purchases via Google Play') : T('Gerçek para ürünleri yalnız Google Play sürümünde etkin.', 'Real-money purchases are enabled in the Google Play version only.'), 15, '#d8c9b0', { wrap: 430 }));
    purchaseService.listProducts().then((list) => {
      if (this.overlay !== c) return;
      const ids = tab === 'gold' ? ['tip_pack', 'starter_pack'] : ['remove_ads'];
      list.filter((p) => ids.includes(p.id)).forEach((p, i) => {
        const y = top + 205 + i * 136;
        const owned = hasEntitlement(app.save, p.id);
        c.add(panel(this, 40, y, 460, 123, { fill: 0x3d3447, light: 0x51465d, radius: 16 }));
        fitImage(this, c, p.id === 'remove_ads' ? 'shield' : 'coin', 86, y + 38, 46, 46);
        c.add(text(this, 130, y + 23, p.name, 21, '#ffffff', { ox: 0, wrap: 320 }));
        c.add(text(this, 130, y + 53, p.desc, 14, '#d8c9b0', { ox: 0, wrap: 330 }));
        btn(this, c, 370, y + 98, 226, 36, owned ? T('Sahipsin', 'Owned') : live && p.available && p.price ? p.price : T('Play sürümünde', 'Play version'), async () => {
          const r = applyPurchase(app.save, await purchaseService.purchase(p.id)); // one grant per purchase token
          if (r.ok) {
            app.persist();
            this.refreshTips();
            this.openShop(tab);
          } else this.toast(T('Satın alma tamamlanmadı.', 'Purchase incomplete.'));
        }, live && p.available && !owned, 'green', 14);
      });
      btn(this, c, 270, top + h - 80, 365, 44, T('Satın alımları geri yükle', 'Restore purchases'), async () => {
        const res = await purchaseService.restore();
        if (res.status !== 'ok') return this.toast(T('Geri yükleme kullanılamıyor.', 'Restore unavailable.'));
        const d = restorePurchases(app.save, res.owned);
        app.persist();
        this.toast(T(`Geri yüklendi: ${d.added.length}`, `Restored: ${d.added.length}`));
        this.openShop(tab);
      }, live, 'blue', 15);
    }).catch(() => {
      if (this.overlay === c) this.toast(T('Ürün bilgileri alınamadı.', 'Products unavailable.'));
    });
  },

  openBaseItem(id, cat = 'all', page = 0, fromWardrobe = false) {
    const v = BASE_ITEMS[id];
    if (!v) return;
    const { c, top } = this.openOverlay(T('KOZMETİK', 'COSMETIC'), 800);
    header(this, c, top);
    c.add(text(this, 270, top + 112, COSMETICS[id].name, 26, RARITY_COLOR[v.rarity], { wrap: 440 }));
    preview(this, c, id, top + 150, app.save);
    c.add(text(this, 270, top + 398, T('Sadece görünümü değiştirir. Güç avantajı sağlamaz.', 'Visual only. No gameplay advantage.'), 15, '#d8c9b0', { wrap: 430 }));
    c.add(text(this, 270, top + 446, fmt(v.price), 30, '#ffd985'));
    const back = () => (fromWardrobe ? this.openWardrobe(null, v.category) : this.openShop('cosmetics', cat, page));
    const owned = owns(app.save, id);
    const label = owned ? isEquipped(app.save, id) ? T('Kuşanıldı', 'Equipped') : T('Kuşan', 'Equip') : money() >= v.price ? T('Satın al', 'Buy') : T('Altın yetersiz', 'Not enough gold');
    btn(this, c, 270, top + 506, 356, 62, label, () => {
      if (owned) {
        equipBase(app.save, id);
        app.persist();
        refreshMenuChef(this);
        back();
        return;
      }
      if (buyBaseItem(app.save, id, () => app.persist())) {
        this.refreshTips();
        this.openBaseItem(id, cat, page, fromWardrobe);
      } else this.toast(T('Satın alma yapılamadı.', 'Could not purchase.'));
    }, owned ? !isEquipped(app.save, id) : money() >= v.price, 'green', 21);
    btn(this, c, 270, top + 578, 356, 50, T('Geri dön', 'Back'), back, true, 'grey', 18);
  },

  // cfg is accepted for compatibility with the event hub (openWardrobe(cfg)); it is not used.
  openWardrobe(cfg = null, cat = 'hat', selected = undefined, filter = 'all', page = 0) {
    const { c, top, h } = this.openOverlay(T('GARDIROP', 'WARDROBE'), 900);
    header(this, c, top);
    const special = Object.keys(COSMETICS).filter((id) => COSMETICS[id].sourceEvent && owns(app.save, id));
    const cats = [...BASE_CATS, ...(special.length ? ['special'] : [])];
    if (!cats.includes(cat)) cat = 'hat';
    let ids = cat === 'special' ? special : [null, ...BASE_IDS.filter((id) => COSMETICS[id].category === cat)];
    if (filter === 'owned') ids = ids.filter((id) => !id || owns(app.save, id));
    if (filter === 'locked') ids = ids.filter((id) => id && !owns(app.save, id));
    if (filter === 'rare') ids = ids.filter((id) => id && COSMETICS[id].rarity !== 'common');
    if (selected === undefined || !ids.includes(selected)) selected = ids.includes(equippedId(app.save, cat)) ? equippedId(app.save, cat) : ids[0];
    preview(this, c, selected, top + 93, app.save, cat);
    if (cat === 'special') {
      const set = Object.keys(SETS).find((id) => SETS[id].pieces.every((p) => owns(app.save, p)));
      if (set) btn(this, c, 407, top + 113, 160, 35, T('Seti kuşan', 'Equip set'), () => {
        equipSet(app.save, set);
        app.persist();
        refreshMenuChef(this);
        this.openWardrobe(cfg, cat);
      }, true, 'yellow', 14);
    }
    filters(this, c, top + 335, cat, cats, (v) => this.openWardrobe(cfg, v, undefined, filter, 0));
    [['all', T('Tümü', 'All')], ['owned', T('Sahip', 'Owned')], ['locked', T('Kilitli', 'Locked')], ['rare', T('Nadir+', 'Rare+')]].forEach(([f, name], i) =>
      btn(this, c, 91 + i * 119, top + 421, 112, 34, name, () => this.openWardrobe(cfg, cat, undefined, f, 0), true, filter === f ? 'yellow' : 'grey', 13));
    const total = Math.max(1, Math.ceil(ids.length / 6));
    page = Math.max(0, Math.min(total - 1, page));
    const cardH = Math.min(135, Math.floor((h - 568) / 2));
    ids.slice(page * 6, page * 6 + 6).forEach((id, i) =>
      card(this, c, id, 42 + (i % 3) * 154, top + 451 + Math.floor(i / 3) * (cardH + 7), 148, cardH, selected === id, () => this.openWardrobe(cfg, cat, id, filter, page), 'wardrobe', cat));
    if (!ids.length) c.add(text(this, 270, top + 535, T('Bu filtrede eşya yok.', 'No items in this filter.'), 20, '#d8c9b0'));
    if (ids.length) {
      const owned = !selected || owns(app.save, selected);
      const active = selected ? isEquipped(app.save, selected) : !equippedId(app.save, cat);
      const label = selected
        ? owned ? active ? T('Kuşanıldı', 'Equipped') : T('Kuşan', 'Equip') : T('Mağazada gör', 'View in shop')
        : cat === 'projectile' ? T('Otomatik atışa dön', 'Use auto shot') : T('Standart görünüme dön', 'Use default');
      btn(this, c, 270, top + h - 117, 370, 43, label, () => {
        if (!owned) {
          this.openBaseItem(selected, cat, 0, true);
          return;
        }
        if (selected) equipBase(app.save, selected);
        else unequip(app.save, cat);
        app.persist();
        refreshMenuChef(this);
        this.openWardrobe(cfg, cat, selected, filter, page);
      }, !active, 'green', 17);
    }
    pager(this, c, top, h, page, total, (p) => this.openWardrobe(cfg, cat, undefined, filter, p));
  },
};

// Installed after installEventMenus: openShop / openWardrobe here supersede the V1.4 shop and the
// Phase-1 event wardrobe (same as in VC18, where the older methods are still present but overridden).
export function installCosmeticShop(SceneClass) {
  Object.assign(SceneClass.prototype, CosmeticShop);
  const create = SceneClass.prototype.create;
  SceneClass.prototype.create = function (...args) {
    if (retireBaseAprons(app.save)) app.persist();
    return create.apply(this, args);
  };
}
