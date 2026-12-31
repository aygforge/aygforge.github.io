// Stok/para/rezervasyon değişmezleri. İlk bozulmayı metin olarak döndürür, sorun yoksa null.
import { BAR_LEVELS, STATIONS, GARDEN_LEVELS } from '../content/data.js';
import { INCOME, EXPENSE } from './state.js';

export function checkInvariants(S) {
  if (!Number.isInteger(S.gold) || S.gold < 0) return 'gold';
  for (const [n, o] of [['bag', S.player.bag], ['pantry', S.pantry], ['crate', S.crate], ['depot', S.depot]]) for (const k in o) if (!Number.isInteger(o[k]) || o[k] <= 0) return 'stock.' + n + '.' + k;
  const net = INCOME.reduce((s, k) => s + S.ledger[k], 0) - EXPENSE.reduce((s, k) => s + S.ledger[k], 0);
  if (S.dayStartGold + net !== S.gold) return 'ledger';
  const cap = BAR_LEVELS[S.bar.level].cap, res = {}, cred = {};
  const trays = [S.player.tray, ...Object.values(S.staff).filter(Boolean).map((w) => w.tray)].flat();
  const lines = new Set();
  for (const t of trays) { cred[t.recipeId] = (cred[t.recipeId] || 0) + 1; if (lines.has(t.lineId)) return 'tray.dup'; lines.add(t.lineId); }
  const seats = new Set();
  for (const c of S.customers) {
    if (c.seat) { if (seats.has(c.seat)) return 'seat.dup'; seats.add(c.seat); }
    if (c.order) for (const l of c.order.lines) { if (l.status === 'RESERVED') res[l.recipeId] = (res[l.recipeId] || 0) + 1; if (l.status === 'TRAY' && !lines.has(l.id)) return 'line.orphan'; }
    if (c.bill && !['PAID', 'EXITING'].includes(c.state)) return 'bill.state';
  }
  const kinds = new Set();
  for (const b of S.bar.slots) {
    if (kinds.has(b.recipeId)) return 'bar.dupSlot'; kinds.add(b.recipeId);
    if (!(b.reserved >= 0 && b.reserved <= b.total && b.credits >= 0 && b.total + b.credits <= cap)) return 'bar.' + b.recipeId;
    if (b.reserved !== (res[b.recipeId] || 0)) return 'bar.reserved.' + b.recipeId;
    if (b.credits !== (cred[b.recipeId] || 0)) return 'bar.credits.' + b.recipeId;
  }
  for (const k in res) if (!kinds.has(k)) return 'bar.missing.' + k;
  for (const k in cred) if (!kinds.has(k)) return 'bar.missingc.' + k;
  if (S.bar.slots.length > BAR_LEVELS[S.bar.level].slots) return 'bar.slots';
  for (const f of S.furn) if (STATIONS[f.fid]) { if (!(f.fuel >= 0 && f.fuel <= STATIONS[f.fid].fuelCap)) return 'fuel'; if (f.job && (f.job.left < 0 || f.job.qty < 1)) return 'job'; }
  if (S.player.tray.length > S.trayCap) return 'tray.cap';
  if (S.player.tray.length && S.player.batch) return 'hands';
  if (new Set(S.receipts).size !== S.receipts.length) return 'receipt.dup';
  if (S.receiptCount !== S.paid) return 'receipt.count';
  if (!GARDEN_LEVELS.includes(S.garden.size)) return 'garden';
  if (new Set(S.queue).size !== S.queue.length) return 'queue.dup';
  if (!Number.isFinite(S.player.x) || !Number.isFinite(S.player.y)) return 'player.pos';
  return null;
}
