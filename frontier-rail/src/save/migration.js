// Copy-on-write migrations: every step receives a fresh clone, the stored original stays untouched under its own key.
import { SCHEMA } from '../core/sim.js';
import { foldEvents } from '../world/events.js';
export const STEPS = { // from version -> next version
  0: S => { // 0 -> 1: money moved from whole R$ to cents, event effects and the access-request slot were added
    for (const id in S.cos) { const c = S.cos[id]; if (c.cashR !== undefined) { c.cash = Math.round(c.cashR * 100); delete c.cashR; } if (c.open === undefined) { c.open = c.cash; c.sum = 0; } if (!c.k) c.k = {}; for (const k of ['pax', 'kg', 'con', 'conP', 'conF', 'conX', 'pass', 'ekm', 'hs', 'bridge', 'tunT', 'tunP', 'heavy', 'repaid', 'rfok', 'degKg', 'spoil', 'elDel']) c.k[k] = c.k[k] || 0; if (!c.k.cargo) c.k.cargo = {}; }
    for (const k of ['ask', 'askDeal', 'over']) if (S[k] === undefined) S[k] = null; if (!S.seen) S.seen = {}; if (!S.deals) S.deals = []; if (!S.wx) foldEvents(S); return S;
  },
};
export function migrate(payload, from) { let S = JSON.parse(payload), v = from; while (v < SCHEMA) { if (!STEPS[v]) throw new Error('no migration from ' + v); S = STEPS[v](JSON.parse(JSON.stringify(S))); S.v = ++v; } return S; }
