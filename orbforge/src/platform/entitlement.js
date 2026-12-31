// Content access only. No prices, product ids or receipts are invented here: a native build must inject a verified adapter.
export const ENT = { UNKNOWN: 'UNKNOWN', DEMO: 'DEMO', FULL: 'FULL', PENDING: 'PURCHASE_PENDING', ERROR: 'ERROR' };
export class Entitlement {
  // channel: 'qa' (local full QA preview, visibly labelled), 'store' (needs adapter), adapter: {query, purchase, restore, price}
  constructor({ channel = 'qa', adapter = null } = {}) { this.channel = channel; this.adapter = adapter; this.state = channel === 'qa' ? ENT.FULL : ENT.UNKNOWN; this.msg = null; this.qaDemo = false; this.subs = new Set(); }
  on(f) { this.subs.add(f); return () => this.subs.delete(f); }
  set(s, m = null) { this.state = s; this.msg = m; for (const f of this.subs) f(s); }
  get dev() { return this.channel === 'qa'; }
  get full() { return this.channel === 'qa' ? !this.qaDemo : this.state === ENT.FULL; }
  async init() { if (this.channel === 'qa') return; if (!this.adapter) return this.set(ENT.DEMO, 'noAdapter'); try { this.set((await this.adapter.query()) === true ? ENT.FULL : ENT.DEMO); } catch (e) { this.set(ENT.ERROR, 'query'); } }
  async purchase() { if (!this.adapter) return { ok: false, err: 'noStore' }; const prev = this.state; this.set(ENT.PENDING); try { const r = await this.adapter.purchase(); if (r && r.verified === true) { this.set(ENT.FULL); return { ok: true }; } this.set(prev === ENT.FULL ? ENT.FULL : ENT.DEMO, r && r.pending ? 'pending' : 'cancelled'); return { ok: false, err: r && r.pending ? 'pending' : 'cancelled' }; } catch (e) { this.set(ENT.ERROR, 'purchase'); return { ok: false, err: 'error' }; } }
  async restore() { if (!this.adapter) return { ok: false, err: 'noStore' }; try { const r = await this.adapter.restore(); if (r && r.verified === true) { this.set(ENT.FULL); return { ok: true }; } this.set(ENT.DEMO, 'nothing'); return { ok: false, err: 'nothing' }; } catch (e) { this.set(ENT.ERROR, 'restore'); return { ok: false, err: 'error' }; } }
  setQaDemo(v) { if (this.channel === 'qa') { this.qaDemo = !!v; this.set(v ? ENT.DEMO : ENT.FULL); } }
}
export const DEMO_RULES = { modes: ['campaign'], forges: ['F01'], maxWave: 10, biomes: ['garden'] };
