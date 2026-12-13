// SaveService — şema versiyonlu yerel kayıt, sağlama toplamı, yedek ve kontrollü sıfırlama.
export const SCHEMA_VERSION = 1;
import { DEBUG_TOOLS } from '../debugFlag.js';
// Debug/test builds keep their data under separate keys: debug test data never touches a real player's save.
export const SAVE_KEY = DEBUG_TOOLS ? 'kepceUstasi.save.v1.debug' : 'kepceUstasi.save.v1';
export const BACKUP_KEY = DEBUG_TOOLS ? 'kepceUstasi.save.v1.debug.bak' : 'kepceUstasi.save.v1.bak';
// V1.5: untouched copy of the last pre-V1.5 save, written once before the first V1.5 migration is stored
export const PRE15_KEY = DEBUG_TOOLS ? 'kepceUstasi.save.v1.debug.preV15' : 'kepceUstasi.save.v1.preV15';
export const CORRUPT_KEY = DEBUG_TOOLS ? 'kepceUstasi.save.v1.debug.corrupt' : 'kepceUstasi.save.v1.corrupt'; // V1.5 Phase 07
export const DATA_VERSION = 12; // V1.5 Phase 05: p05 (Recipe Challenges, daily mode entries, 100-floor tower)

import { defaultEnergy, grantEnergy } from './EnergyService.js';
import { mainState, syncEnergyCap, ECONOMY15 } from './MainUpgrades.js';
import { migrateEquipLevels } from './Equipment.js';
import { LM_EN, LM_LANG } from '../lang.js';

// Alpha 0.4A fields (data/alpha04_progression_economy.json -> saveMigration.newSaveFields)
function alpha04Fields(now = Date.now()) {
  return {
    dataVersion: 5,
    stageProgress: { highestUnlocked: 1, levels: {} }, // new 20-level track always starts at L1
    energy: defaultEnergy(now),
    equipment: { weapon: 'common', ladle: 'common', apron: 'common', pan: 'common' }, // 0.4B uses these
    dungeonDaily: { day: '', fullUsed: {}, cleared: {} },
    currencyParts: 0,
    legacyCompletedChapters: [],
    unlockEvents: [], // [{ id, level, at }] recorded once (L7 gold_kitchen, L10, L15 depot, L16 rare_crafting, L20)
    pendingGrants: [], // e.g. materials_starter_grant_18 -> paid out by settleGrants (0.4B)
    paidGrants: [],
    // V1.0 (dataVersion 6): added with defaults, never overwriting stored values
    equipLevels: { weapon: 0, ladle: 0, apron: 0, pan: 0 },
    bossSeals: 0,
    bossKitchen: { week: '', wins: 0, total: 0 },
    tower: { best: 0, milestones: [] },
    quests: { day: '', week: '', daily: {}, weekly: {}, claimed: [] },
    iap: { entitlements: [], tokens: [] },
    monet: { completedRuns: 0, sinceInterstitial: 0, lastInterstitialAt: 0, adRewardIds: [], tipBonusRuns: [] },
  };
}

// Idempotent Alpha 0.1–0.3 -> 0.4A migration: never touches tips/upgrades/settings/legacy chapter stars.
export function migrateToAlpha04(s, now = Date.now()) {
  const f = alpha04Fields(now);
  for (const k of Object.keys(f)) if (s[k] === undefined) s[k] = f[k];
  s.stageProgress.levels ||= {};
  s.stageProgress.highestUnlocked ||= 1;
  // Alpha 0.5A: a save that already cleared L20 (old track end) opens L21 — nothing else changes
  if (s.stageProgress.levels[20]?.cleared) s.stageProgress.highestUnlocked = Math.max(s.stageProgress.highestUnlocked, 21);
  const e = s.energy;
  for (const [k, v] of Object.entries(defaultEnergy(now))) if (e[k] === undefined) e[k] = v;
  const legacy = Object.entries(s.chapters || {}).filter(([, c]) => c && c.cleared).map(([id]) => id);
  for (const id of legacy) if (!s.legacyCompletedChapters.includes(id)) s.legacyCompletedChapters.push(id);
  // Alpha 0.4B: fill equipment slots, dungeon daily object; pay grants recorded by a 0.4A save (once)
  s.equipment = { weapon: 'common', ladle: 'common', apron: 'common', pan: 'common', ...(s.equipment || {}) };
  s.dungeonDaily = { day: '', fullUsed: {}, cleared: {}, ...(s.dungeonDaily || {}) };
  s.paidGrants ||= [];
  for (const id of s.pendingGrants || []) {
    if (s.paidGrants.includes(id)) continue;
    const m = /_grant_(\d+)$/.exec(id);
    if (m) s.currencyParts += Number(m[1]);
    s.paidGrants.push(id);
  }
  s.pendingGrants = [];
  s.settings.language ||= 'tr';
  // Winter Fest 2027 (dataVersion 7): seasonal event data + permanent cosmetics, added empty, never reset
  s.events ||= {};
  s.cosmetics ||= { owned: {}, equipped: {} };
  s.cosmetics.owned ||= {};
  s.cosmetics.equipped ||= {};
  if (!(s.dataVersion >= 7)) s.dataVersion = 7;
  return s;
}

// V1.5 Phase 01 (dataVersion 8). Idempotent: runs its one-time part only when save.v15 is missing.
//  - everything stored is kept (tips, energy incl. overflow, levels, 6 specializations, equipment, parts, cosmetics,
//    modes, quests, events, purchases, ad counters, language/sound)
//  - new main upgrades start at 0; energy capacity follows the rank (0 -> 30)
//  - Menemen L1–L3 already played -> no free first attempt
//  - one-time transfer gift for an old save with cleared campaign levels (economy_v15.json -> migrationGift)
//  - first-clear rewards of cleared levels are not paid again (stageProgress is untouched)
export function migrateToV15(s, now = Date.now()) {
  mainState(s);
  s.energy.freeUsed ||= [];
  if (s.energy.pendingStart === undefined) s.energy.pendingStart = null;
  if (!s.v15 || s.v15.done !== true) {
    const levels = s.stageProgress?.levels || {};
    for (const l of [1, 2, 3]) {
      const st = levels[l];
      const played = (st && (st.cleared || st.plays > 0)) || (s.energy.refundedLevels || []).includes(l);
      if (played && !s.energy.freeUsed.includes(l)) s.energy.freeUsed.push(l);
    }
    const cleared = Object.values(levels).filter((x) => x && x.cleared).length;
    const g = ECONOMY15.migrationGift;
    let gift = null;
    if (cleared > 0) {
      gift = { clearedLevels: cleared, tips: cleared * g.tipsPerClearedLevel, parts: cleared * g.partsPerClearedLevel, energy: g.energyIfAnyCleared };
      s.tips = (Number.isFinite(s.tips) ? s.tips : 0) + gift.tips;
      s.currencyParts = (Number.isFinite(s.currencyParts) ? s.currencyParts : 0) + gift.parts;
      grantEnergy(s.energy, gift.energy, now);
    }
    s.v15 = { done: true, fromDataVersion: s.dataVersion ?? null, at: now, gift, newInstall: false };
  }
  syncEnergyCap(s);
  s.dataVersion = Math.max(DATA_VERSION, s.dataVersion || 0);
  return s;
}

// V1.5 Phase 02 (dataVersion 9). Idempotent: creates save.p02 once. Chapter rewards start unclaimed (old clears make
// them claimable, each once); episodes already completed before the update are marked celebrated (no replayed animation).
export function migrateToP02(s, now = Date.now()) {
  if (!s.p02 || typeof s.p02 !== 'object') {
    const levels = s.stageProgress?.levels || {};
    const celebrated = [];
    for (let e = 1; e <= 12; e++) if (levels[e * 10]?.cleared) celebrated.push(e);
    s.p02 = { chapterRewards: [], celebrated, at: now, newInstall: false };
  }
  if (!Array.isArray(s.p02.chapterRewards)) s.p02.chapterRewards = [];
  if (!Array.isArray(s.p02.celebrated)) s.p02.celebrated = [];
  s.dataVersion = Math.max(DATA_VERSION, s.dataVersion || 0);
  return s;
}

// V1.5 Phase 03 (dataVersion 10). Idempotent: creates save.p03 once. Only counters an old save can prove are carried
// (stats.runs -> battles, stats.wins -> wins); everything else starts at 0. The jar starts empty (no back-pay) and the
// 28-day gift cycle starts at day 1. The retired V1 quest object (save.quests) is left as it was and no longer read.
export const newSeed = () => 1 + Math.floor(Math.random() * 0x3fffffff);
export function migrateToP03(s, now = Date.now()) {
  if (!s.p03 || typeof s.p03 !== 'object' || !Number.isInteger(s.p03.seed)) {
    const runs = Number.isFinite(s.stats?.runs) && s.stats.runs > 0 ? Math.floor(s.stats.runs) : 0;
    const wins = Number.isFinite(s.stats?.wins) && s.stats.wins > 0 ? Math.min(runs, Math.floor(s.stats.wins)) : 0;
    s.p03 = { seed: newSeed(), life: { battles: runs, wins }, cnt: { d: {}, w: {} }, ach: [], carry: [], at: now, newInstall: false };
  }
  s.dataVersion = Math.max(DATA_VERSION, s.dataVersion || 0);
  return s;
}

// V1.5 Phase 04 (dataVersion 11). Idempotent: creates save.p04 once; converts old 0–30 equipment levels to the
// 20-level scale without loss (same total investment, remainder refunded) and keeps a one-time report.
export const defaultP04 = () => ({ equipMigrated: true, equipReport: null, reportSeen: false, book: { seen: {}, picked: {}, evolved: {} } });
export function migrateToP04(s) {
  if (!s.p04 || typeof s.p04 !== 'object') s.p04 = { equipMigrated: false, equipReport: null, reportSeen: false };
  s.p04.book ||= { seen: {}, picked: {}, evolved: {} };
  for (const k of ['seen', 'picked', 'evolved']) if (!s.p04.book[k] || typeof s.p04.book[k] !== 'object') s.p04.book[k] = {};
  if (!s.p04.equipMigrated) migrateEquipLevels(s);
  s.dataVersion = Math.max(DATA_VERSION, s.dataVersion || 0);
  return s;
}

// V1.5 Phase 05 (dataVersion 12). Idempotent: creates save.p05 once. Old dungeon clears -> Normal cleared; the old
// tower best (floors) -> first-clear rewards already paid for those floors; old Boss Kitchen data is left as it was.
// New unlock levels are lower than the old ones, so no mode is locked again.
const P05_DUNGEONS = ['gold_kitchen', 'materials_depot'];
export const defaultP05 = () => ({
  ch: { stars: {}, plays: {}, ms: [] },
  dg: { day: '', used: {}, ad: {}, bank: {}, cleared: {} },
  bk: { day: '', picks: [], used: 0, ad: 0, bank: 0, firstWins: [], wins: 0 },
  tw: { paidUpTo: 0, claimed: [] },
  pendingEntry: null,
  migrated: false,
});
export function migrateToP05(s) {
  const d = defaultP05();
  if (!s.p05 || typeof s.p05 !== 'object') s.p05 = d;
  const p = s.p05;
  for (const k of Object.keys(d)) if (p[k] === undefined || (typeof d[k] === 'object' && d[k] && (typeof p[k] !== 'object' || !p[k]))) p[k] = d[k];
  for (const sec of ['ch', 'dg', 'bk', 'tw']) for (const k of Object.keys(d[sec])) if (p[sec][k] === undefined) p[sec][k] = d[sec][k];
  if (!p.migrated) {
    for (const id of P05_DUNGEONS) if (s.dungeonDaily?.cleared?.[id]) (p.dg.cleared[id] ||= [false, false, false])[0] = true;
    p.tw.paidUpTo = Math.max(p.tw.paidUpTo || 0, Math.min(100, s.tower?.best || 0));
    p.migrated = true;
  }
  s.dataVersion = Math.max(DATA_VERSION, s.dataVersion || 0);
  return s;
}

export function defaultSave() {
  return {
    schemaVersion: SCHEMA_VERSION,
    tips: 0,
    upgrades: { capacity: 1, width: 1, toughness: 1, mastery: 1, pan: 1, spice: 1 },
    highestUnlocked: 1,
    chapters: {},
    settings: { sound: true, volume: 0.8, music: true, vibration: true, lowMotion: false, animSpeed: 1, language: LM_LANG },
    tutorialDone: false,
    claimedRuns: [],
    activeRun: null,
    stats: { runs: 0, wins: 0 },
    ...alpha04Fields(),
    dataVersion: DATA_VERSION,
    mainUpgrades: { damage: 0, health: 0, armor: 0, milestonesClaimed: [] },
    v15: { done: true, fromDataVersion: null, at: null, gift: null, newInstall: true }, // fresh install: no transfer gift
    p02: { chapterRewards: [], celebrated: [], at: null, newInstall: true },
    p03: { seed: newSeed(), life: {}, cnt: { d: {}, w: {} }, ach: [], carry: [], at: null, newInstall: true },
    p04: defaultP04(),
    p05: { ...defaultP05(), migrated: true },
  };
}

function checksum(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16);
}

function validate(s) {
  if (!s || typeof s !== 'object') return false;
  if (s.schemaVersion !== SCHEMA_VERSION) return false;
  if (!Number.isFinite(s.tips) || s.tips < 0) return false;
  if (!s.upgrades || typeof s.upgrades !== 'object') return false;
  for (const v of Object.values(s.upgrades)) if (!Number.isInteger(v) || v < 1 || v > 6) return false;
  if (!Array.isArray(s.claimedRuns)) return false;
  return true;
}

function merge(s) {
  const d = defaultSave();
  return {
    ...d,
    ...s,
    upgrades: { ...d.upgrades, ...s.upgrades },
    settings: { ...d.settings, ...s.settings },
    stats: { ...d.stats, ...s.stats },
    chapters: { ...s.chapters },
    // keep the stored Alpha 0.4 objects (or let migration create them) instead of the fresh defaults
    stageProgress: s.stageProgress,
    energy: s.energy,
    equipment: s.equipment,
    dungeonDaily: s.dungeonDaily,
    currencyParts: s.currencyParts,
    legacyCompletedChapters: s.legacyCompletedChapters,
    unlockEvents: s.unlockEvents,
    pendingGrants: s.pendingGrants,
    paidGrants: s.paidGrants,
    dataVersion: s.dataVersion,
    // V1.0 objects: stored value or (missing) filled by migration
    events: s.events, cosmetics: s.cosmetics,
    mainUpgrades: s.mainUpgrades, v15: s.v15, p02: s.p02, p03: s.p03, p04: s.p04, p05: s.p05, // V1.5: stored value or (missing) created by migrateToV15
    equipLevels: s.equipLevels, bossSeals: s.bossSeals, bossKitchen: s.bossKitchen, tower: s.tower, quests: s.quests, iap: s.iap, monet: s.monet,
  };
}

function memoryStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}

export class SaveService {
  constructor(storage) {
    this.storage = storage || SaveService.defaultStorage();
    this.notice = null;
  }

  static defaultStorage() {
    try {
      const ls = globalThis.localStorage;
      const t = '__kepce_test__';
      ls.setItem(t, '1');
      ls.removeItem(t);
      return ls;
    } catch {
      return memoryStorage();
    }
  }

  _read(key) {
    try {
      const raw = this.storage.getItem(key);
      if (!raw) return null;
      const bad = { corrupt: true, raw };
      const env = JSON.parse(raw);
      if (!env || typeof env.data !== 'string' || checksum(env.data) !== env.sum) return bad;
      const s = JSON.parse(env.data);
      if (!validate(s)) return bad;
      const preV15 = !(s.v15 && s.v15.done === true);
      return { save: migrateToP05(migrateToP04(migrateToP03(migrateToP02(migrateToV15(migrateToAlpha04(merge(s))))))), raw, preV15 };
    } catch {
      let raw = null;
      try { raw = this.storage.getItem(key); } catch { /* unreadable storage */ }
      return { corrupt: true, raw };
    }
  }

  // V1.5 Phase 07: an unreadable main save is never silently lost — its raw text is kept once under CORRUPT_KEY
  // (the next normal write would otherwise replace it) so it can still be recovered by hand / a later fix.
  _quarantine(r) {
    if (!r?.corrupt || !r.raw) return;
    try {
      if (!this.storage.getItem(CORRUPT_KEY)) this.storage.setItem(CORRUPT_KEY, r.raw);
    } catch {
      /* storage full: nothing more we can do */
    }
  }

  load() {
    const main = this._read(SAVE_KEY);
    this._quarantine(main);
    if (main && main.save) return this._keepPreV15(main);
    const bak = this._read(BACKUP_KEY);
    if (bak && bak.save) {
      this._keepPreV15(bak);
      this.notice = (LM_EN ? "Save corrupted; last valid backup loaded." : 'Kayıt bozuktu; son geçerli yedek yüklendi.');
      return bak.save;
    }
    if (main && main.corrupt) this.notice = (LM_EN ? "Save unreadable; started a new save." : 'Kayıt okunamadı; yeni kayıt başlatıldı.');
    return defaultSave();
  }

  // V1.5: the original pre-V1.5 envelope is stored once (never overwritten) before the migrated save is written.
  _keepPreV15(r) {
    if (r.preV15) {
      this.migratedFromOld = true;
      try {
        if (!this.storage.getItem(PRE15_KEY)) this.storage.setItem(PRE15_KEY, r.raw);
      } catch {
        /* storage full: the regular backup still holds the old save until the next write */
      }
    }
    return r.save;
  }

  // Atomic write: serialize fully first, keep the previous good copy as backup, then replace.
  save(s) {
    const data = JSON.stringify(s);
    const env = JSON.stringify({ sum: checksum(data), data });
    try {
      const prev = this.storage.getItem(SAVE_KEY);
      if (prev) this.storage.setItem(BACKUP_KEY, prev);
      this.storage.setItem(SAVE_KEY, env);
      return true;
    } catch {
      return false;
    }
  }

  reset() {
    try {
      this.storage.removeItem(SAVE_KEY);
      this.storage.removeItem(BACKUP_KEY);
    } catch {
      /* ignore */
    }
    return defaultSave();
  }
}
