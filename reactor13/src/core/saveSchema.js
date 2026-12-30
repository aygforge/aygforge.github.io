// Versioned save envelope, validation, migration. parseSave never throws: it returns {ok, state} or {ok:false, error}.
import { CONTRACT_BY_ID, CONTRACT_IDS, CONTRACTS } from '../data/contracts.js';
import { GLYPHS, SECTORS } from '../data/glyphs.js';
import { MODULE_BY_ID } from '../data/modules.js';
import { BLUEPRINTS, BLUEPRINT_BY_ID } from '../data/blueprints.js';
import { MODIFIER_BY_ID } from '../data/modifiers.js';
import { ACHIEVEMENT_IDS, ENDINGS } from '../data/achievements.js';
import { MAX_TIER, RULES } from '../data/tiers.js';
import { RESONANCE_BY_ID } from '../data/resonances.js';
import { INCIDENT_BY_ID } from '../data/incidents.js';
import { isRngState } from './prng.js';
import { ringsValid } from './economy.js';
import { defaultSettings, newCareer, newStats, createRun, SAVE_VERSION } from './state.js';

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const num = (v, lo, hi, d) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.floor(v))) : d);
const ids = (v, ok) => (Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === 'string' && ok(x)))] : []);
const BIG = Number.MAX_SAFE_INTEGER;

/** version -> function upgrading a raw save to version + 1 */
export const MIGRATIONS = {
  // v1 (pre-release slice): one `volume` value, no statistics, no mastery or stress records.
  1(raw) {
    const s = structuredClone(raw);
    s.settings = { ...s.settings };
    if (Number.isFinite(s.settings.volume)) s.settings.volMaster = s.settings.volume;
    delete s.settings.volume;
    s.career = { ...s.career, stats: s.career?.stats ?? newStats(), mastery: {}, stress: { best: 0, pulses: 0 } };
    s.version = 2;
    return s;
  },
};

function cleanSettings(raw) {
  const d = defaultSettings();
  const out = { ...d };
  for (const k of Object.keys(d)) if (isObj(raw) && typeof raw[k] === typeof d[k]) out[k] = raw[k];
  if (!['en', 'tr'].includes(out.lang)) out.lang = 'en';
  if (!['normal', 'fast', 'instant'].includes(out.animSpeed)) out.animSpeed = 'normal';
  if (!['low', 'normal'].includes(out.fx)) out.fx = 'normal';
  out.uiScale = num(out.uiScale, 80, 140, 100);
  for (const k of ['volMaster', 'volSfx', 'volAmbience']) out[k] = num(out[k], 0, 100, d[k]);
  out.keys = Object.fromEntries(Object.entries(d.keys).map(([k, v]) => [k, isObj(raw?.keys) && typeof raw.keys[k] === 'string' && /^[A-Za-z0-9]{1,20}$/.test(raw.keys[k]) ? raw.keys[k] : v]));
  return out;
}
function cleanCareer(raw) {
  const c = newCareer();
  if (!isObj(raw)) return c;
  // Contracts unlock in order, so a record after a gap cannot come from play and is dropped.
  for (const id of CONTRACT_IDS) {
    const r = raw.contracts?.[id];
    if (!isObj(r) || !r.cleared) break;
    c.contracts[id] = {
      cleared: true, medal: ['bronze', 'silver', 'gold'].includes(r.medal) ? r.medal : 'bronze', score: num(r.score, 50, 100, 50),
      clears: num(r.clears, 1, BIG, 1), bestTurns: num(r.bestTurns, 1, 200, CONTRACT_BY_ID[id].maxPulses), bestEnergy: num(r.bestEnergy, 0, RULES.energyCap, 0),
      telemetryBonus: Boolean(r.telemetryBonus), goldBonus: Boolean(r.goldBonus),
    };
  }
  const earned = CONTRACTS.reduce((a, x) => { const r = c.contracts[x.id]; return r ? a + x.reward + r.telemetryBonus + r.goldBonus : a; }, 0);
  const wanted = new Set(ids(raw.tech, (x) => BLUEPRINT_BY_ID[x]));
  let spent = 0;
  for (const n of BLUEPRINTS) {
    if (wanted.has(n.id) && (!n.requires || c.tech.includes(n.requires)) && spent + n.cost <= earned) { c.tech.push(n.id); spent += n.cost; }
  }
  c.bpEarned = earned;
  c.bp = earned - spent;
  c.logs = ids(raw.logs, (x) => /^L[1-6]_[1-8]$/.test(x));
  c.logsRead = ids(raw.logsRead, (x) => c.logs.includes(x));
  c.achievements = ids(raw.achievements, (x) => ACHIEVEMENT_IDS.includes(x));
  c.endings = ids(raw.endings, (x) => ENDINGS.includes(x));
  if (isObj(raw.mastery)) for (const [k, v] of Object.entries(raw.mastery)) {
    const [cid, mid] = k.split('|');
    if (CONTRACT_IDS.includes(cid) && Object.hasOwn(MODIFIER_BY_ID, mid ?? '') && isObj(v)) c.mastery[k] = { score: num(v.score, 0, 100, 0), medal: ['bronze', 'silver', 'gold'].includes(v.medal) ? v.medal : 'bronze', seed: num(v.seed, 0, 0xffffffff, 1), turns: num(v.turns, 0, 200, 0), energy: num(v.energy, 0, RULES.energyCap, 0) };
  }
  c.stress = { best: num(raw.stress?.best, 0, RULES.energyCap, 0), pulses: num(raw.stress?.pulses, 0, 100, 0) };
  c.tutorialDone = Boolean(raw.tutorialDone);
  const st = newStats();
  for (const k of Object.keys(st)) if (k !== 'resonances') st[k] = num(raw.stats?.[k], 0, BIG, 0);
  if (isObj(raw.stats?.resonances)) for (const [k, v] of Object.entries(raw.stats.resonances)) if (Object.hasOwn(RESONANCE_BY_ID, k)) st.resonances[k] = num(v, 0, BIG, 0);
  c.stats = st;
  return c;
}
/** An active run must be structurally exact; returns null if anything decisive is off. */
export function cleanRun(raw) {
  if (!isObj(raw)) return null;
  const c = Object.hasOwn(CONTRACT_BY_ID, raw.contractId ?? '') ? CONTRACT_BY_ID[raw.contractId] : null;
  if (!c || !isRngState(raw.seed) || !isRngState(raw.rng) || !['PREP', 'SELECT', 'RESULT'].includes(raw.phase)) return null;
  if (!['career', 'mastery', 'stress'].includes(raw.mode) || (raw.modifier !== null && !Object.hasOwn(MODIFIER_BY_ID, raw.modifier))) return null;
  if (raw.mode === 'mastery' && !raw.modifier) return null;
  if (!Array.isArray(raw.tech) || !raw.tech.every((t) => Object.hasOwn(BLUEPRINT_BY_ID, t))) return null;
  if (!Array.isArray(raw.rings) || raw.rings.length !== 3) return null;
  for (const r of raw.rings) {
    if (!isObj(r) || !Array.isArray(r.tiles) || r.tiles.length !== SECTORS || !r.tiles.every((t) => Object.hasOwn(GLYPHS, t))) return null;
    if (!Number.isInteger(r.offset) || r.offset < 0 || r.offset >= SECTORS || !Number.isInteger(r.fits) || r.fits < 0 || r.fits > RULES.fitCeiling) return null;
  }
  if (!ringsValid(raw.rings.map((r) => r.tiles))) return null;
  const fresh = createRun({ contractId: raw.contractId, seed: raw.seed, mode: raw.mode, modifier: raw.modifier, tech: raw.tech, access: num(raw.access, 0, CONTRACTS.length - 1, 0) });
  const run = { ...fresh, rng: raw.rng, phase: raw.phase, tutorial: Boolean(raw.tutorial), rings: raw.rings.map((r) => ({ tiles: [...r.tiles], offset: r.offset, fits: r.fits })) };
  for (const k of ['turn', 'energy', 'generated', 'heat', 'integrity', 'reserve', 'shield', 'telemetry', 'tier', 'patches', 'ventCd', 'rev']) {
    if (!Number.isInteger(raw[k]) || raw[k] < 0) return null;
    run[k] = raw[k];
  }
  if (run.tier < c.startTier || run.tier > MAX_TIER || run.tier > c.maxTier || run.turn > c.maxPulses || run.heat > RULES.heatMax || run.integrity > run.maxIntegrity) return null;
  if (run.energy > RULES.energyCap || run.generated > RULES.energyCap || run.energy > run.generated + c.startEnergy) return null;
  if (run.phase !== 'RESULT' && run.integrity === 0) return null;
  for (const k of ['trimUsed', 'boost', 'vent', 'metAnnounced']) run[k] = Boolean(raw[k]);
  run.held = isObj(raw.held) && [0, 1, 2].includes(raw.held.ring) ? { ring: raw.held.ring, cost: num(raw.held.cost, 1, 2, 2) } : null;
  for (const [id, rank] of Object.entries(isObj(raw.ranks) ? raw.ranks : {})) {
    if (!Object.hasOwn(MODULE_BY_ID, id) || !Number.isInteger(rank) || rank < 0 || rank > MODULE_BY_ID[id].max) return null;
    run.ranks[id] = rank;
  }
  for (const k of Object.keys(run.counters)) if (Number.isInteger(raw.counters?.[k]) && raw.counters[k] >= 0) run.counters[k] = raw.counters[k];
  for (const [k, v] of Object.entries(isObj(raw.seen) ? raw.seen : {})) if (Object.hasOwn(RESONANCE_BY_ID, k)) run.seen[k] = num(v, 0, 200, 0);
  for (const k of ['history', 'heatHistory', 'tierTurns']) run[k] = Array.isArray(raw[k]) ? raw[k].slice(0, 100).map((v) => num(v, 0, RULES.energyCap, 0)) : [];
  // Presentation-only records: keep when well formed, otherwise drop.
  run.last = isObj(raw.last) && isObj(raw.last.after) && Array.isArray(raw.last.triple) && raw.last.triple.every((g) => Object.hasOwn(GLYPHS, g))
    && (raw.last.resonance === null || Object.hasOwn(RESONANCE_BY_ID, raw.last.resonance)) && (raw.last.incident === null || Object.hasOwn(INCIDENT_BY_ID, raw.last.incident)) ? raw.last : null;
  if (run.phase === 'RESULT') {
    if (!isObj(raw.result) || typeof raw.result.success !== 'boolean' || !Array.isArray(raw.result.objectives)) return null;
    run.result = raw.result;
  }
  return run;
}

export function serializeSave(state, now = Date.now()) {
  return JSON.stringify({ game: 'reactor13', ...state, version: SAVE_VERSION, timestamp: now });
}
export function parseSave(text) {
  let raw;
  try { raw = JSON.parse(text); } catch { return { ok: false, error: 'saveCorrupt' }; }
  if (!isObj(raw) || raw.game !== 'reactor13' || !Number.isInteger(raw.version) || raw.version < 1) return { ok: false, error: 'saveNotOurs' };
  if (raw.version > SAVE_VERSION) return { ok: false, error: 'saveFuture' };
  if (!isObj(raw.career) || !isObj(raw.settings)) return { ok: false, error: 'saveCorrupt' };
  while (raw.version < SAVE_VERSION) raw = MIGRATIONS[raw.version](raw);
  const run = raw.run ? cleanRun(raw.run) : null;
  const state = { version: SAVE_VERSION, profileId: 'default', settings: cleanSettings(raw.settings), career: cleanCareer(raw.career), run, timestamp: num(raw.timestamp, 0, BIG, 0) };
  return { ok: true, state, runDropped: Boolean(raw.run) && !run };
}
