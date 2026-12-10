// systems/Monetization.js — Phase 12 rewarded ads, IAP and optional coin sinks (Master Prompt §15).
// Player-friendly rules: everything is optional, the free game is complete, IAP only speeds things up (max power is
// the same), no forced ads, no energy / premium currency. Grants happen ONLY on an `earned` ad callback or a
// `purchased` + `verified` transaction, each recorded in the RewardLedger under a unique key, so duplicate / late /
// retried callbacks never pay twice. Cancel / fail / no fill = the game simply continues with no reward.
import { Save } from '../core/SaveManager.js';
import { Clock } from '../core/Clock.js';
import { RewardLedger } from './RewardLedger.js';
import { PlatformAdapter } from '../platform/PlatformAdapter.js';
import { ReviveHook } from './ReviveHook.js';
import { AD_PLACEMENTS, IAP_BY_ID, IAP_PRODUCTS, REVIVE, SINKS } from '../data/economy.js';

const TOKEN = /^[A-Za-z0-9_.:-]{1,120}$/;
const tokKey = (p, t) => p + ':' + t.replace(/[^A-Za-z0-9_.:-]/g, '_');
const busy = {};

/* ------------------------------ rewarded ads ------------------------------ */
function dayCount(prefix) { const d = Clock.dateStr(); let n = 0; while (RewardLedger.has(prefix + ':' + d + ':' + n)) n++; return n; }
const runOk = (run, pl) => !!run && (AD_PLACEMENTS[pl].modes || []).includes(run.mode || 'campaign');

export const Ads = {
  get available() { return PlatformAdapter.ads.available; },
  /** Rewarded double: + the chapter base once per run (successful delivery). Score is never affected. */
  canDouble(run) { return Ads.available && !!run && run.success && run.seq != null && !RewardLedger.has('addbl:' + run.seq); },
  doubleAmount(run) { return run && run.ch ? run.ch.coins : 0; },
  /** Revival: Campaign / Nightmare, HP or timer fail, once per run (never for package rules or record modes). */
  canRevive(run, reason) { return Ads.available && runOk(run, 'emergency_revival') && REVIVE.reasons.includes(reason) && !run.reviveOffered && !run.revived; },
  canReroll(run) { return Ads.available && runOk(run, 'extra_skill_reroll') && run.state === 'pick' && run.rerolls <= 0 && !run.adReroll; },
  giftLeft() { return Ads.available ? Math.max(0, AD_PLACEMENTS.daily_gift.perDay - dayCount('adgift')) : 0; },
  garageLeft() { return Ads.available ? Math.max(0, AD_PLACEMENTS.garage_bonus.perDay - dayCount('adgar')) : 0; },

  /**
   * Show a rewarded ad and apply the reward on an `earned` callback with a fresh token.
   * apply(s, token) runs inside a save transaction (return false to refuse). Returns { ok, status }.
   */
  async show(placement, eligible, apply) {
    if (!AD_PLACEMENTS[placement] || busy[placement]) return { ok: false, status: 'busy' };
    if (!eligible()) return { ok: false, status: 'limit' };
    busy[placement] = true;
    let r; try { r = await PlatformAdapter.ads.showRewarded(placement); } finally { busy[placement] = false; }
    if (!r || r.status !== 'earned') return { ok: false, status: (r && r.status) || 'failed' };
    if (typeof r.token !== 'string' || !TOKEN.test(r.token)) return { ok: false, status: 'invalid' };
    if (!eligible()) return { ok: false, status: 'limit' }; // a duplicate callback may have used the slot meanwhile
    const ok = Save.transact(s => { if (!RewardLedger.mark(tokKey('adtok', r.token), 0)) return false; return apply(s, r.token); });
    return { ok: !!ok, status: ok ? 'earned' : 'duplicate' };
  },
  delivery(run) {
    return Ads.show('delivery_double', () => Ads.canDouble(run), () => { if (!RewardLedger.grant('addbl:' + run.seq, Ads.doubleAmount(run))) return false; run.adDoubled = Ads.doubleAmount(run); });
  },
  dailyGift() {
    return Ads.show('daily_gift', () => Ads.giftLeft() > 0, () => RewardLedger.grant('adgift:' + Clock.dateStr() + ':' + dayCount('adgift'), AD_PLACEMENTS.daily_gift.coins) || false);
  },
  garageBonus() {
    return Ads.show('garage_bonus', () => Ads.garageLeft() > 0, () => RewardLedger.grant('adgar:' + Clock.dateStr() + ':' + dayCount('adgar'), AD_PLACEMENTS.garage_bonus.coins) || false);
  },
  /** run-scoped rewards: the run object changes only after the earned callback was recorded. */
  revive(run, applyRevive) { let go = false; return Ads.show('emergency_revival', () => run.state === 'revive' && !run.revived, () => { go = true; }).then(r => { if (r.ok && go) applyRevive(); return r; }); },
  reroll(run) { return Ads.show('extra_skill_reroll', () => Ads.canReroll(run), () => { run.adReroll = true; run.rerolls++; }); },
};

/* ------------------------------ IAP ------------------------------ */
export const Store = {
  get available() { return PlatformAdapter.billing.available; },
  products: IAP_PRODUCTS,
  owned(id) { return RewardLedger.has('iapnc:' + id); },
  hasBadge(b) { return Save.data.econ.badges.includes(b); },
  /** Localized store prices (native only). */
  async prices() { const list = await PlatformAdapter.billing.products(); return Object.fromEntries(list.filter(x => x && IAP_BY_ID[x.id]).map(x => [x.id, String(x.price)])); },
  async purchase(id) {
    const p = IAP_BY_ID[id]; if (!p) return { ok: false, status: 'unknown' };
    if (p.type === 'once' && Store.owned(id)) return { ok: false, status: 'owned' };
    if (busy['iap']) return { ok: false, status: 'busy' };
    busy['iap'] = true; let tx; try { tx = await PlatformAdapter.billing.purchase(id); } finally { busy['iap'] = false; }
    return Store.onTransaction(tx, id);
  },
  /**
   * One transaction update (purchase result, late pending completion, restore item, native callback). Idempotent per
   * token: grants once, records pending / canceled / refunded states, then lets the platform acknowledge / consume.
   */
  onTransaction(tx, expect) {
    if (!tx || !tx.status) return { ok: false, status: 'failed' };
    if (tx.status === 'unavailable') return { ok: false, status: 'unavailable' };
    const p = IAP_BY_ID[tx.productId || expect];
    if (tx.status === 'canceled' || tx.status === 'failed') return { ok: false, status: tx.status };
    if (!p || typeof tx.token !== 'string' || !TOKEN.test(tx.token) || (expect && tx.productId && tx.productId !== expect)) return { ok: false, status: 'invalid' };
    const t = tx.token;
    if (tx.status === 'pending') { Save.transact(s => { const cur = s.econ.iap[t]; if (cur && cur.s !== 'pending') return false; s.econ.iap[t] = { p: p.id, s: 'pending' }; }); return { ok: false, status: 'pending' }; }
    if (tx.status === 'refunded') { Save.transact(s => { s.econ.iap[t] = { p: p.id, s: 'refunded' }; if (p.badge) s.econ.badges = s.econ.badges.filter(b => b !== p.badge); }); return { ok: false, status: 'refunded' }; }
    if (tx.status !== 'purchased') return { ok: false, status: 'failed' };
    if (tx.verified !== true) return { ok: false, status: 'unverified' }; // never grant without platform / backend verification
    let paid = 0;
    const ok = Save.transact(s => {
      if (!RewardLedger.mark(tokKey('iaptok', t), 0)) return false;          // this token was already handled
      if (p.type === 'once') { if (!RewardLedger.mark('iapnc:' + p.id, 0)) { s.econ.iap[t] = { p: p.id, s: 'granted' }; return; } }
      if (RewardLedger.grant(tokKey('iap', t), p.coins)) paid = p.coins;
      if (p.badge && !s.econ.badges.includes(p.badge)) s.econ.badges.push(p.badge);
      s.econ.iap[t] = { p: p.id, s: 'granted' };
    });
    if (ok) PlatformAdapter.billing.finish(t, p.type === 'consumable');
    return { ok: !!ok, status: ok ? 'granted' : 'duplicate', coins: paid };
  },
  /** Restore: re-applies owned non-consumables (badge) and recovers purchases that were never granted. */
  async restore() {
    const r = await PlatformAdapter.billing.restore(); if (!r || !Array.isArray(r.items)) return { ok: false, n: 0 };
    let n = 0; for (const it of r.items) { const res = Store.onTransaction({ status: it.state === 'refunded' ? 'refunded' : 'purchased', token: it.token, productId: it.productId, verified: it.verified !== false }); if (res.ok) n++; }
    return { ok: r.status !== 'failed' && r.status !== 'unavailable', n };
  },
};

/* ------------------------------ optional coin sinks ------------------------------ */
export const Sinks = {
  rerollCost(run) { const k = run.coinRerolls || 0; return k < SINKS.reroll.costs.length && SINKS.reroll.modes.includes(run.mode || 'campaign') ? SINKS.reroll.costs[k] : null; },
  canReroll(run) { const c = Sinks.rerollCost(run); return run && run.state === 'pick' && run.rerolls <= 0 && c != null && Save.data.coins >= c; },
  /** Extra skill reroll for coins (Campaign / Nightmare, max 2 per run). */
  reroll(run) {
    if (!Sinks.canReroll(run)) return false; const c = Sinks.rerollCost(run);
    const ok = Save.transact(s => { if (s.coins < c) return false; s.coins -= c; s.ledger.log.push({ k: 'sink:reroll', a: -c, t: Date.now() }); });
    if (ok) { run.coinRerolls = (run.coinRerolls || 0) + 1; run.rerolls++; }
    return ok;
  },
};

// The core asks before settling a failed run; without an ad provider this is always false (browser build).
ReviveHook.offer = (run, reason) => Ads.canRevive(run, reason);

// Native bridge: late purchase updates (pending -> purchased, refunds) are pushed here by the Android layer.
if (typeof window !== 'undefined') window.DeliveRogueOnPurchase = tx => Store.onTransaction(tx);
