// V1.5 Phase 06 — glue between the billing adapter and the save (UI calls these).
// Order is always: grant (once per token) -> persist -> finish (acknowledge / consume).
import { purchaseService } from './PurchaseService.js';
import { handlePurchase, reconcile, productById } from '../systems/Store.js';

export async function buyProduct(app, id, service = purchaseService) {
  const r = await service.purchase(id);
  if (r.state !== 'purchased') return { state: r.state, ok: false };
  const res = handlePurchase(app.save, r);
  app.persist();
  // duplicate / owned tokens were granted before: finishing them again is harmless and stops Play refunds
  await service.finish(r.token, productById(id)?.type === 'consumable');
  return { state: 'purchased', ok: res.ok, reason: res.reason, granted: res.granted };
}

// Restore button and app start: reconcile the store's current purchase list.
export async function syncPurchases(app, service = purchaseService) {
  const q = await service.queryPurchases();
  if (q.status !== 'ok') return { status: q.status, granted: [], restored: [] };
  const res = reconcile(app.save, q.purchases);
  app.persist();
  for (const f of res.finish) await service.finish(f.token, f.consumable);
  return { status: 'ok', granted: res.granted, restored: res.restored };
}

let unsub = null;
export function watchPurchases(app, onChange = () => {}, service = purchaseService) {
  if (unsub || !service.isAvailable()) return;
  unsub = service.onUpdate(() => syncPurchases(app, service).then((r) => (r.granted.length || r.restored.length) && onChange(r)));
}
