// Cosmetics — kalıcı, TAMAMEN görsel kozmetikler (şapka, önlük, tam kıyafet, kepçe, kazan, atış efekti, mutfak dekoru).
// Hiçbir kozmetik hasar/can/kepçe kapasitesi/fizik/hareket/kritik/savunma/ödül oranını etkilemez: permStats ve
// savaş kodu bu modülü OKUMAZ; yalnız sahneler görünüm için kullanır. Kepçe ve kazan görünümleri yalnız renk /
// doku değiştirir; fiziksel kepçe ve kazan çarpıştırıcıları aynı kalır.
//
// Render önceliği (chef): body < outfit < apron < hat. Tam kıyafet (outfit) kuşanılınca önlük katmanı GİZLENİR
// (kıyafet önlüğü içerir); şapka her zaman en üstte ayrı katmandır.
import { LM_EN } from '../lang.js';
import BASE from './base_cosmetics.json' with { type: 'json' };

export const CATEGORIES = ['hat', 'apron', 'outfit', 'ladle', 'cauldron', 'projectile', 'kitchen'];
export const RENDER_LAYER = { outfit: 1, apron: 2, hat: 3 };
// anchors are in NATIVE chef-sprite pixels (chef.png 26×33, origin = sprite centre)
// V1.4.9 (VC18): anchors moved to x = -4 to match the final-art hats/aprons.
export const CHEF_ANCHORS = { head_top: { x: -4, y: -16.5 }, torso: { x: -4, y: 6 }, body: { x: 0, y: 0 } };

const n = (tr, en) => (LM_EN ? en : tr);
const W27 = { sourceEvent: 'winter_fest_2027', exclusiveYear: 2027 };
// uniqueId -> definition. assetKey = texture key from the event asset manifest.
export const COSMETICS = {
  winter_2027_chef_hat: { ...W27, category: 'hat', rarity: 'rare', name: n('Yılbaşı Şef Şapkası', 'Holiday Chef Hat'), assetKey: 'winter_cos_hat_chef', renderLayer: 3, anchor: 'head_top', offset: { x: 0, y: 0 }, scale: 1, origin: { x: 0.5, y: 0 } },
  winter_2027_apron: { ...W27, category: 'apron', rarity: 'rare', name: n('Yılbaşı Önlüğü', 'Holiday Apron'), assetKey: 'winter_cos_apron', renderLayer: 2, anchor: 'torso', offset: { x: 0, y: 0 }, scale: 1, origin: { x: 0.5, y: 0.5 } },
  winter_2027_candy_ladle: { ...W27, category: 'ladle', rarity: 'epic', name: n('Şeker Kamışı Kepçesi', 'Candy Cane Ladle'), assetKey: 'winter_cos_ladle_candy', palette: { handleDark: 0x7a1010, handle: 0xffffff, handleLight: 0xe8402e, shell: 0xffd8d8, shellEdge: 0x7a1010 } },
  winter_2027_ice_cauldron: { ...W27, category: 'cauldron', rarity: 'epic', name: n('Buz Kazanı', 'Ice Cauldron'), assetKey: 'winter_cos_cauldron_ice' },
  winter_2027_snow_projectile: { ...W27, category: 'projectile', rarity: 'rare', name: n('Kar Tanesi Atış Efekti', 'Snowflake Shot Effect'), assetKey: 'winter_cos_projectile_snow' },
  winter_2027_kitchen: { ...W27, category: 'kitchen', rarity: 'epic', name: n('Yılbaşı Mutfağı Dekoru', 'Holiday Kitchen Decor'), assetKey: 'winter_cos_kitchen_decor', decorations: ['winter_deco_tree', 'winter_deco_gifts'] },
  winter_2027_golden_potato_hat: { ...W27, category: 'hat', rarity: 'legendary', secret: true, name: n('Altın Patates Şapkası', 'Golden Potato Hat'), assetKey: 'winter_cos_hat_golden_potato', renderLayer: 3, anchor: 'head_top', offset: { x: 0, y: 0 }, scale: 1, origin: { x: 0.5, y: 0 } },
  // Legendary set 2027 (final boss reward, never sold, never re-awarded by later events)
  winter_2027_legendary_outfit: { ...W27, category: 'outfit', rarity: 'legendary', setId: 'winter_2027_legendary_chef_set', name: n('Altın İşlemeli Yılbaşı Kıyafeti', 'Gold-Trimmed Holiday Outfit'), assetKey: 'winter_cos_outfit_legendary', renderLayer: 1, anchor: 'body', offset: { x: 0, y: 0 }, scale: 1, origin: { x: 0.5, y: 0.5 } },
  winter_2027_legendary_hat: { ...W27, category: 'hat', rarity: 'legendary', setId: 'winter_2027_legendary_chef_set', name: n('Efsanevi Yılbaşı Şapkası', 'Legendary Holiday Hat'), assetKey: 'winter_cos_hat_legendary', renderLayer: 3, anchor: 'head_top', offset: { x: 0, y: 0 }, scale: 1, origin: { x: 0.5, y: 0 } },
  winter_2027_golden_ladle: { ...W27, category: 'ladle', rarity: 'legendary', setId: 'winter_2027_legendary_chef_set', name: n('Altın Yılbaşı Kepçesi', 'Golden Holiday Ladle'), assetKey: 'winter_cos_ladle_golden', palette: { handleDark: 0x6b4a08, handle: 0xffc928, handleLight: 0xfff0a0, shell: 0xffe684, shellEdge: 0x6b4a08 } },
  winter_2027_golden_snow_projectile: { ...W27, category: 'projectile', rarity: 'legendary', setId: 'winter_2027_legendary_chef_set', name: n('Altın Kar Tanesi Efekti', 'Golden Snowflake Effect'), assetKey: 'winter_cos_projectile_golden_snow' },
  // prepared for later (no way to earn yet, never shown in the production shop)
  winter_2027_reindeer_hat: { ...W27, category: 'hat', rarity: 'epic', unreleased: true, name: n('Ren Geyiği Boynuzlu Şapka', 'Reindeer Antler Hat'), assetKey: 'winter_cos_hat_reindeer', renderLayer: 3, anchor: 'head_top', offset: { x: 0, y: -2 }, scale: 1, origin: { x: 0.5, y: 0 } },
  winter_2027_winter_outfit: { ...W27, category: 'outfit', rarity: 'epic', unreleased: true, name: n('Kışlık Şef Kıyafeti', 'Winter Chef Outfit'), assetKey: 'winter_cos_outfit_winter', renderLayer: 1, anchor: 'body', offset: { x: 0, y: 0 }, scale: 1, origin: { x: 0.5, y: 0.5 } },
};
// V1.4.x base (non-event) cosmetics, bought with tips in the cosmetics shop. Data: base_cosmetics.json.
// Regular outfits are full chef sprites (the chef texture is swapped; '<key>_bare' = same outfit without the
// built-in toque, used when a hat is worn). Regular kitchens replace the whole battle background (fullBackground).
export const BASE_ITEMS = BASE.items;
export const BASE_IDS = Object.keys(BASE_ITEMS);
export const RETIRED_APRONS = BASE.retiredAprons; // id -> tips refunded (aprons sold in an earlier V1.4.x build)
export const COSTUME_SIGNATURES = BASE.costumeSignatures; // regular outfit -> automatic signature shot
for (const [id, v] of Object.entries(BASE_ITEMS)) COSMETICS[id] = { ...v, name: n(v.nameTR, v.nameEN) };

export const SETS = {
  winter_2027_legendary_chef_set: { name: n('Yılbaşı Ustası Seti 2027', 'Holiday Master Set 2027'), rarity: 'legendary', pieces: ['winter_2027_legendary_outfit', 'winter_2027_legendary_hat', 'winter_2027_golden_ladle', 'winter_2027_golden_snow_projectile'], sourceEvent: 'winter_fest_2027', exclusiveYear: 2027 },
};
export const RARITY_COLOR = { common: '#ffffff', rare: '#7fb0ff', epic: '#d08bff', legendary: '#ffb35a' };

export function cosmeticsSave(save) {
  const c = (save.cosmetics ||= { owned: {}, equipped: {} });
  c.owned ||= {};
  c.equipped ||= {};
  return c;
}
export const owns = (save, id) => !!cosmeticsSave(save).owned[id];

// Permanent grant (idempotent). Returns true only the first time.
export function grantCosmetic(save, id, source, now = Date.now()) {
  if (!COSMETICS[id]) return false;
  const c = cosmeticsSave(save);
  if (c.owned[id]) return false;
  c.owned[id] = { at: now, source };
  return true;
}
export function grantSet(save, setId, source, now = Date.now()) {
  const set = SETS[setId];
  if (!set) return [];
  return set.pieces.filter((id) => grantCosmetic(save, id, `${source}:${setId}`, now));
}

export function equip(save, id) {
  const def = COSMETICS[id];
  if (!def || !owns(save, id)) return false;
  // a regular outfit already contains a toque: equipping it takes the hat off
  if (def.category === 'outfit' && String(id).startsWith('regular_outfit_')) delete cosmeticsSave(save).equipped.hat;
  cosmeticsSave(save).equipped[def.category] = id;
  return true;
}
export function unequip(save, category) {
  delete cosmeticsSave(save).equipped[category];
}
export function equipSet(save, setId) {
  const set = SETS[setId];
  if (!set || !set.pieces.every((p) => owns(save, p))) return false;
  set.pieces.forEach((p) => equip(save, p));
  return true;
}
export const equippedId = (save, category) => cosmeticsSave(save).equipped[category] || null;
export const isEquipped = (save, id) => equippedId(save, COSMETICS[id]?.category) === id;

// ---- render helpers (scenes) ----
// Layers drawn on top of a chef image. Returns created images (caller adds them to its container/depth).
export function chefLayers(save, scene, chefImg, texOk = (k) => scene.textures.exists(k)) {
  const s = chefImg.scaleX;
  const out = [];
  const eq = cosmeticsSave(save).equipped;
  const layer = (id) => {
    const d = COSMETICS[id];
    if (!d || !texOk(d.assetKey)) return;
    const a = CHEF_ANCHORS[d.anchor] || CHEF_ANCHORS.body;
    // chef image may use any origin: convert to its centre first
    const cx = chefImg.x + (0.5 - chefImg.originX) * chefImg.displayWidth;
    const cy = chefImg.y + (0.5 - chefImg.originY) * chefImg.displayHeight;
    const img = scene.add.image(cx + (a.x + d.offset.x) * s, cy + (a.y + d.offset.y) * s, d.assetKey).setOrigin(d.origin.x, d.origin.y).setScale(s * (d.scale || 1));
    img.setDepth((chefImg.depth || 0) + d.renderLayer * 0.01);
    out.push(img);
  };
  const regOutfit = eq.outfit && BASE_ITEMS[eq.outfit];
  const regHat = eq.hat && BASE_ITEMS[eq.hat];
  if (regOutfit && texOk(regOutfit.assetKey)) {
    // regular outfit = whole chef sprite; with a hat use the toque-less '_bare' variant
    chefImg.setTexture(eq.hat && texOk(regOutfit.assetKey + '_bare') ? regOutfit.assetKey + '_bare' : regOutfit.assetKey);
  } else {
    if (regHat && texOk('regular_chef_bare')) chefImg.setTexture('regular_chef_bare'); // regular hats sit on a bare head
    if (eq.outfit) layer(eq.outfit);
  }
  if (eq.apron && !eq.outfit && !String(eq.apron).startsWith('regular_apron_')) layer(eq.apron); // the outfit replaces the apron layer
  if (eq.hat) layer(eq.hat);
  return out;
}
export const ladlePalette = (save) => COSMETICS[equippedId(save, 'ladle')]?.palette || null;
export const cauldronKey = (save, texOk) => {
  const k = COSMETICS[equippedId(save, 'cauldron')]?.assetKey;
  return k && texOk(k) ? k : 'pot';
};
export const projectileKey = (save, oil, texOk) => {
  const k = COSMETICS[equippedId(save, 'projectile')]?.assetKey;
  return k && texOk(k) ? k : activeSignature(save, texOk)?.key || `oil_${oil}`;
};
// V1.4.x: a regular costume gives an automatic signature shot sprite; an equipped projectile cosmetic overrides it.
export const signatureFor = (save) => COSTUME_SIGNATURES[equippedId(save, 'outfit')] || null;
export function activeSignature(save, texOk) {
  if (equippedId(save, 'projectile')) return null;
  const fx = signatureFor(save);
  return fx && texOk(fx.key) ? fx : null;
}
// Aprons sold by an earlier V1.4.x build were withdrawn: refund their price in tips once and unequip them.
export function retireBaseAprons(save) {
  const cs = cosmeticsSave(save);
  let changed = false;
  for (const [id, price] of Object.entries(RETIRED_APRONS)) {
    if (cs.owned[id]) {
      save.tips = (Number(save.tips) || 0) + price;
      delete cs.owned[id];
      changed = true;
    }
    if (cs.equipped.apron === id) {
      delete cs.equipped.apron;
      changed = true;
    }
  }
  return changed;
}
export const kitchenDecor = (save) => COSMETICS[equippedId(save, 'kitchen')] || null;

// Base-shop purchase (moved here from CosmeticShop so it is testable without Phaser): atomic, rolls back tips
// and ownership when the save cannot be written.
export function buyBaseItem(save, id, persist) {
  const v = BASE_ITEMS[id];
  if (!v || owns(save, id) || Math.max(0, Number(save.tips) || 0) < v.price) return false;
  const before = save.tips;
  if (!grantCosmetic(save, id, 'base_shop')) return false;
  save.tips = before - v.price;
  try {
    if (persist() === false) throw new Error('persist');
  } catch {
    save.tips = before;
    delete cosmeticsSave(save).owned[id];
    return false;
  }
  return true;
}
// Equipping an apron takes a full outfit off (outfit hides the apron layer).
export function equipBase(save, id) {
  if (!equip(save, id)) return false;
  if (COSMETICS[id].category === 'apron') unequip(save, 'outfit');
  return true;
}
