// PurchaseService — Google Play Billing adapter (V1.5 Phase 06: local Capacitor plugin "GameBilling").
// Web / standalone: "unavailable" — a price, a successful purchase or a right is NEVER faked.
// Rules (Store.js / Monetization.js): grant once per purchase token, then finish (acknowledge / consume);
// pending / cancelled / failed results never grant; unfinished purchases are reconciled at the next start.
// Not done here: server-side receipt verification (no backend) — see PHASE_06_REPORT.md.
import { registerPlugin } from '@capacitor/core';
import { LM_EN } from '../lang.js';
import { PRODUCTS as CATALOG } from '../systems/Store.js';

const T = (tr, en) => (LM_EN ? en : tr);
const TEXT = {
  starter_pack: [T('Başlangıç Paketi', 'Starter Pack'), T('Tek seferlik.', 'One time only.')],
  chef_growth_pack: [T('Şef Gelişim Paketi', 'Chef Growth Pack'), T('Bitirdiğin her bölüme ödül (12, geriye dönük).', 'A reward per finished episode (12, retroactive).')],
  remove_ads: [T('Reklamsız', 'No Ads'), T('Geçiş reklamları kalkar; ödüllü reklam isteğe bağlı.', 'No interstitials; rewarded ads stay optional.')],
  tip_pack: [T('Bahşiş Kesesi', 'Tip Pouch'), T('İlerlemene göre bahşiş.', 'Tips scaled to your progress.')],
  tip_pack_medium: [T('Bahşiş Sandığı', 'Tip Chest'), T('İlerlemene göre bahşiş.', 'Tips scaled to your progress.')],
  tip_pack_large: [T('Bahşiş Hazinesi', 'Tip Treasure'), T('İlerlemene göre bahşiş.', 'Tips scaled to your progress.')],
  energy_pack_small: [T('Enerji Şişesi', 'Energy Bottle'), T('Kapasiteyi aşabilir.', 'Can exceed the cap.')],
  energy_pack_medium: [T('Enerji Kasası', 'Energy Crate'), T('Kapasiteyi aşabilir.', 'Can exceed the cap.')],
  energy_pack_large: [T('Enerji Deposu', 'Energy Vault'), T('Kapasiteyi aşabilir.', 'Can exceed the cap.')],
  parts_pack: [T('Malzeme Kolisi', 'Parts Box'), T('Malzeme ve boss mührü.', 'Parts and boss seals.')],
  cosmetic_pack_pirate: [T('Korsan Paketi', 'Pirate Pack'), T('Korsan Şef + Korsan Şapkası. Sahip olduğun parça bahşişe döner.', 'Pirate Chef + Pirate Hat. Owned pieces turn into tips.')],
  cosmetic_pack_royal: [T('Kraliyet Paketi', 'Royal Pack'), T('Kraliyet Mutfağı + Altın Kepçe + Kral Tacı.', 'Royal Kitchen + Golden Ladle + King Crown.')],
  winter_fest_pack_2027: [T('Yılbaşı Paketi 2027', 'Holiday Pack 2027'), T('Etkinlik süresince: bahşiş, malzeme, enerji.', 'During the event: tips, parts, energy.')],
  apron_cosmetic: [T('Desenli Önlük', 'Patterned Apron'), T('Eski ürün.', 'Legacy item.')],
};
export const PRODUCTS = CATALOG.map((p) => ({ id: p.id, type: p.type, group: p.group, name: TEXT[p.id]?.[0] || p.id, desc: TEXT[p.id]?.[1] || '' }));
export const productName = (id) => TEXT[id]?.[0] || id;

let nativePlugin;
const nativeBilling = () => {
  const C = globalThis.Capacitor;
  if (!C?.isNativePlatform?.() || !C.isPluginAvailable?.('GameBilling')) return null;
  return (nativePlugin ||= registerPlugin('GameBilling'));
};

export class PurchaseService {
  constructor(getPlugin = nativeBilling) {
    this.getPlugin = getPlugin;
    this.prices = new Map();
    this.busy = false;
  }
  isAvailable() { return !!this.getPlugin(); }
  async init() {
    const p = this.getPlugin();
    if (!p) return false;
    try { return (await p.initialize()).status === 'ready'; } catch { return false; }
  }
  // Localized prices from Google Play. A product without store details is shown as not available.
  async listProducts(ids = PRODUCTS.map((p) => p.id)) {
    const p = this.getPlugin();
    if (p) {
      try {
        const r = await p.getProducts({ ids });
        if (r?.status === 'ok') (r.products || []).forEach((x) => x?.id && x.price && this.prices.set(x.id, x.price));
      } catch { /* keep what we have */ }
    }
    return PRODUCTS.filter((x) => ids.includes(x.id)).map((x) => ({ ...x, price: p ? this.prices.get(x.id) ?? null : null, available: !!p && this.prices.has(x.id) }));
  }
  // -> { productId, token?, state: 'purchased' | 'pending' | 'cancelled' | 'owned' | 'failed' | 'unavailable' }
  async purchase(productId) {
    const p = this.getPlugin();
    if (!p) return { productId, state: 'unavailable' };
    if (this.busy) return { productId, state: 'failed' };
    this.busy = true;
    try {
      if (!this.prices.has(productId)) await this.listProducts([productId]);
      const r = await p.purchase({ productId });
      return { productId, state: r?.state || 'failed', ...(r?.token ? { token: r.token } : {}), ...(r?.orderId ? { orderId: r.orderId } : {}) };
    } catch {
      return { productId, state: 'failed' };
    } finally {
      this.busy = false;
    }
  }
  // After the grant is saved: acknowledge (non-consumable) or consume (consumable).
  async finish(token, consumable) {
    const p = this.getPlugin();
    if (!p || !token) return false;
    try { return (await p.finish({ token, consumable: !!consumable })).status === 'ok'; } catch { return false; }
  }
  // { status: 'ok' | 'failed' | 'unavailable', purchases: [{productId, token, state, acknowledged}] }
  async queryPurchases() {
    const p = this.getPlugin();
    if (!p) return { status: 'unavailable', purchases: [] };
    try {
      const r = await p.queryPurchases();
      return r?.status === 'ok' ? { status: 'ok', purchases: r.purchases || [] } : { status: 'failed', purchases: [] };
    } catch {
      return { status: 'failed', purchases: [] };
    }
  }
  // Purchases that change state while the game runs (e.g. a pending payment completes).
  onUpdate(fn) {
    const p = this.getPlugin();
    if (!p?.addListener) return () => {};
    let h = null;
    Promise.resolve(p.addListener('purchasesUpdated', (ev) => fn(ev?.purchases || []))).then((x) => (h = x)).catch(() => {});
    return () => h?.remove?.();
  }
}

export const purchaseService = new PurchaseService();
