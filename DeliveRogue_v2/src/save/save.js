// Versioned A/B save with checksum: write inactive slot -> verify -> flip pointer. Falls back to the last valid slot.
import { VERSION, SAVE_SCHEMA } from '../core/version.js';
import { hash } from '../core/rng.js';
import { COURIERS } from '../content/couriers.js';
import { ITEM_BASE } from '../content/meta.js';
const NS = 'deliverogue.v2.';
export function newSave(rand = 1) {
  const item = (uid, base) => ({ uid, base, rar: 0, lvl: 1, aff: [], lock: false, fav: false });
  return {
    schemaVersion: SAVE_SCHEMA, buildVersion: VERSION, playerId: 'p' + (rand >>> 0).toString(36), locale: null, tutorial: 0,
    settings: { music: .5, sfx: .8, mute: false, left: false, joySize: 1, joyFixed: false, deadzone: .12, numbers: true, motion: false, lowfx: false, fps30: false, shake: true, haptics: true, analytics: false, contrast: false },
    maxEp: 0, stars: {}, best: {}, couriers: Object.fromEntries(COURIERS.map(c => [c.id, { lvl: 1, xp: 0, skin: 0, skins: [0] }])), courier: 'rookie',
    items: [item(1, 'w_cans'), item(2, 'h_courier'), item(3, 'b_standard'), item(4, 'j_weather'), item(5, 's_sprint'), item(6, 'a_watch')], uidN: 7, equip: { weapon: 1, helmet: 2, bag: 3, jacket: 4, shoes: 5, accessory: 6 },
    tips: 0, parts: 0, points: 0, academy: [], seen: { skills: [], evos: [], masteries: [], enemies: {}, gear: ['w_cans', 'h_courier', 'b_standard', 'j_weather', 's_sprint', 'a_watch'] },
    counters: { kills: 0, elites: 0, bosses: 0, noHitWaves: 0, contracts: 0, waves: 0, picks: 0, runs: 0, wins: 0, playSec: 0 }, bossWins: {}, claimed: { ach: [], ms: [], tr: [], weaponGift: [] },
    tasks: { day: 0, week: 0, dayProg: {}, weekProg: {}, dayDone: [], weekDone: [] }, login: { count: 0, last: 0 }, clock: { maxDay: 0 }, modes: { endless: { best: 0 }, rush: { best: 0 }, bossrush: { best: 0, clears: 0 }, daily: { wins: [], last: 0 }, nightmare: { wins: 0, best: 0 } },
    pity: 0, ledger: [], tokens: [], purchases: [], entitlements: {}, ads: { runsFinal: 0, runsSince: 0, lastShown: 0, cases: { day: 0, n: 0 } }, shop: { day: 0, bought: [] }, checkpoint: null,
  };
}
export const MIGRATIONS = { // schema 1 = pre-release v2 prototypes without tasks/clock blocks
  1: s => { const f = newSave(1); s.tasks ||= f.tasks; s.clock ||= f.clock; s.shop ||= f.shop; s.login ||= f.login; s.schemaVersion = 2; return s; },
};
const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
// Fills missing keys from defaults and drops non-finite numbers; never trusts imported structure.
function heal(d, s) { const o = {}; for (const k in d) { const a = d[k], b = s[k]; if (isObj(a)) o[k] = isObj(b) ? { ...b, ...heal(a, b) } : a; else if (typeof a === 'number') o[k] = Number.isFinite(b) ? b : a; else if (Array.isArray(a)) o[k] = Array.isArray(b) ? b : a; else if (typeof a === 'boolean') o[k] = typeof b === 'boolean' ? b : a; else o[k] = b === undefined ? a : b; } return o; }
export function sanitize(raw) {
  if (!isObj(raw) || !Number.isInteger(raw.schemaVersion) || raw.schemaVersion > SAVE_SCHEMA || raw.schemaVersion < 1) return null;
  let s = JSON.parse(JSON.stringify(raw)); while (s.schemaVersion < SAVE_SCHEMA) { const m = MIGRATIONS[s.schemaVersion]; if (!m) return null; s = m(s); }
  const o = heal(newSave(1), s); for (const k of ['tips', 'parts', 'points']) o[k] = Math.max(0, Math.floor(o[k])); o.maxEp = Math.max(0, Math.min(120, Math.floor(o.maxEp)));
  o.items = o.items.filter(i => isObj(i) && ITEM_BASE[i.base] && Number.isInteger(i.uid)).map(i => ({ uid: i.uid, base: i.base, rar: Math.max(0, Math.min(5, i.rar | 0)), lvl: Math.max(1, Math.min(30, i.lvl | 0)), aff: Array.isArray(i.aff) ? i.aff.slice(0, 2) : [], lock: !!i.lock, fav: !!i.fav }));
  const f = newSave(1); for (const k in f.equip) { const it = o.items.find(i => i.uid === o.equip[k]); if (!it || ITEM_BASE[it.base].slot !== k) { const alt = o.items.find(i => ITEM_BASE[i.base].slot === k); if (alt) o.equip[k] = alt.uid; else { const n = { ...f.items.find(i => i.uid === f.equip[k]), uid: o.uidN++ }; o.items.push(n); o.equip[k] = n.uid; } } }
  o.buildVersion = VERSION; return o;
}
const sum = t => hash(t, t.length).toString(36);
export class SaveStore {
  constructor(storage) { this.s = storage; this.ok = false; this.status = 'unavailable'; try { storage.setItem(NS + 't', '1'); this.ok = storage.getItem(NS + 't') === '1'; storage.removeItem(NS + 't'); } catch { this.ok = false; } }
  readSlot(n) { try { const t = this.s.getItem(NS + n); if (!t) return null; const i = t.indexOf('|'), body = t.slice(i + 1); if (sum(body) !== t.slice(0, i)) return null; const o = JSON.parse(body); const d = sanitize(o.data); return d ? { seq: o.seq, data: d } : null; } catch { return null; } }
  load() {
    if (!this.ok) { this.status = 'unavailable'; return null; } const p = this.s.getItem(NS + 'ptr') === 'B' ? 'B' : 'A', q = p === 'A' ? 'B' : 'A', had = this.s.getItem(NS + 'A') || this.s.getItem(NS + 'B');
    let r = this.readSlot(p), slot = p; this.status = 'ok'; if (!r) { r = this.readSlot(q); slot = q; this.status = r ? 'recovered' : had ? 'corrupt' : 'new'; } if (!r) { this.seq = 0; this.slot = 'B'; return null; } this.seq = r.seq; this.slot = slot; return r.data;
  }
  write(data) {
    if (!this.ok) return false; const next = this.slot === 'A' ? 'B' : 'A'; const body = JSON.stringify({ seq: (this.seq || 0) + 1, data });
    try { const t = sum(body) + '|' + body; this.s.setItem(NS + next, t); if (this.s.getItem(NS + next) !== t) return false; this.s.setItem(NS + 'ptr', next); this.slot = next; this.seq = (this.seq || 0) + 1; return true; } catch { return false; }
  }
  legacyFound() { try { for (let i = 0; i < this.s.length; i++) { const k = this.s.key(i); if (/deliverogue/i.test(k) && !k.startsWith(NS)) return true; } } catch { /* storage enumeration blocked */ } return false; }
}
export const exportSave = s => { const body = JSON.stringify({ ...s, checkpoint: null }); return JSON.stringify({ game: 'deliverogue', v: SAVE_SCHEMA, sum: sum(body), data: JSON.parse(body) }); };
export function importSave(text) { try { if (text.length > 2e6) return null; const o = JSON.parse(text); if (o.game !== 'deliverogue' || sum(JSON.stringify(o.data)) !== o.sum) return null; return sanitize(o.data); } catch { return null; } }
