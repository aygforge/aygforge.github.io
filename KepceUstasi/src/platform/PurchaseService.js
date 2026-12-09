// PurchaseService — Google Play Billing soyutlaması.
// Web: "unavailable" (fiyat, satın alma başarısı veya hak ASLA sahte gösterilmez).
// Android: cordova-plugin-purchase (CdvPurchase) KURULU ve Play Console'da ürünler aktifse native adaptör çalışır.
// Hak tahsisi Monetization.applyPurchase (token başına bir kez) / restorePurchases (iade edilenler düşer) ile yapılır.
// Not: üretimde satın alma doğrulaması sunucu tarafı gerektirebilir (README_RELEASE.md).
import { MONETIZATION } from './monetization.config.js';
import { LM_EN } from '../lang.js';

export const PRODUCTS = [
  { id: 'remove_ads', name: (LM_EN ? "No Ads" : 'Reklamsız'), desc: (LM_EN ? "Removes interstitial ads (rewarded ads remain optional)." : 'Geçiş reklamlarını kaldırır (ödüllü reklamlar isteğe bağlı kalır).') },
  { id: 'starter_pack', name: (LM_EN ? "Starter Pack" : 'Başlangıç Paketi'), desc: (LM_EN ? "500 tips + 60 parts (one time)." : '500 bahşiş + 60 parça (bir kez).') },
  { id: 'tip_pack', name: (LM_EN ? "Tip Pouch" : 'Bahşiş Kesesi'), desc: (LM_EN ? "1500 tips." : '1500 bahşiş.') },
  { id: 'apron_cosmetic', name: (LM_EN ? "Patterned Apron" : 'Desenli Önlük'), desc: (LM_EN ? "Cosmetic. No gameplay effect." : 'Kozmetik. Oynanışa etkisi yok.') },
];
const store = () => globalThis.Capacitor?.isNativePlatform?.() && globalThis.CdvPurchase?.store;

export class PurchaseService {
  isAvailable() {
    return !!store();
  }
  async listProducts() {
    const s = store();
    return PRODUCTS.map((p) => {
      const sp = s?.get?.(p.id);
      return { ...p, type: MONETIZATION.billing.products[p.id].type, price: sp?.pricing?.price ?? null, available: !!sp?.canPurchase };
    });
  }
  // Resolves { productId, token, state } for Monetization.applyPurchase; never 'purchased' without the store.
  async purchase(productId) {
    const s = store();
    if (!s) return { status: 'unavailable', productId, state: 'failed' };
    try {
      const offer = s.get(productId)?.getOffer?.();
      if (!offer) return { productId, state: 'failed' };
      const res = await new Promise((resolve) => {
        s.when().approved((tx) => {
          tx.verify?.();
          tx.finish?.();
          resolve({ productId, token: tx.transactionId || tx.purchaseId, state: 'purchased' });
        });
        offer.order().then((err) => err && resolve({ productId, state: 'failed' }));
      });
      return res;
    } catch {
      return { productId, state: 'failed' };
    }
  }
  // Owned (not refunded / revoked) non-consumables according to the store.
  async restore() {
    const s = store();
    if (!s) return { status: 'unavailable', owned: [] };
    try {
      await s.restorePurchases?.();
      return { status: 'ok', owned: PRODUCTS.map((p) => p.id).filter((id) => s.get(id)?.owned) };
    } catch {
      return { status: 'failed', owned: [] };
    }
  }
}

export const purchaseService = new PurchaseService();
