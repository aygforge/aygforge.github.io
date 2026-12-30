import { DEFAULT_RINGS, SECTORS } from '../data/glyphs.js';
import { RULES } from '../data/tiers.js';
import { contractOrder } from '../data/contracts.js';
import { contractView } from './contractView.js';
import { seedToState, nextInt } from './prng.js';
import { techSum, reserveCap, shieldCap } from './solver.js';

export const SAVE_VERSION = 2;
// Curated so the first scans teach a power gate, a coolant gate and an early resonance (scripts/find-tutorial-seed.mjs).
export const TUTORIAL_SEED = 911;

export const defaultSettings = () => ({
  lang: 'en', animSpeed: 'normal', reducedMotion: false, highContrast: false, uiScale: 100, fx: 'normal',
  volMaster: 80, volSfx: 80, volAmbience: 40, muted: false, confirmFit: true, showBreakdown: false,
  keys: { scan: 'Space', gate1: 'Digit1', gate2: 'Digit2', gate3: 'Digit3', vent: 'KeyV', boost: 'KeyO', hold: 'KeyH', trim: 'KeyT', patch: 'KeyF', breakdown: 'KeyR', workshop: 'KeyQ' },
});
export const newStats = () => ({ runs: 0, wins: 0, losses: 0, pulses: 0, energy: 0, peakPulse: 0, overheats: 0, resonances: {}, modules: 0, tiers: 0, coolantRoutes: 0 });
export const newCareer = () => ({ contracts: {}, bp: 0, bpEarned: 0, tech: [], logs: [], logsRead: [], achievements: [], endings: [], mastery: {}, stress: { best: 0, pulses: 0 }, tutorialDone: false, stats: newStats() });
export const newState = () => ({ version: SAVE_VERSION, profileId: 'default', settings: defaultSettings(), career: newCareer(), run: null, timestamp: 0 });

export function createRun({ contractId, seed, mode = 'career', modifier = null, tech = [], access, tutorial = false }) {
  const c = contractView(contractId, modifier);
  let rng = seedToState(seed);
  const rings = DEFAULT_RINGS.map((tiles) => {
    let offset;
    [offset, rng] = nextInt(rng, SECTORS);
    return { tiles: [...tiles], offset, fits: 0 };
  });
  const maxIntegrity = RULES.baseIntegrity + techSum(tech, 'maxIntegrity');
  const run = {
    contractId, mode, modifier, seed, rng, tutorial, access: access ?? contractOrder(contractId), tech: [...tech],
    phase: 'PREP', rev: 0, turn: 0, rings, held: null, trimUsed: false, boost: false, vent: false, ventCd: 0,
    energy: c.startEnergy, generated: 0, heat: Math.max(0, c.startHeat + techSum(tech, 'startHeat')), integrity: maxIntegrity, maxIntegrity,
    reserve: 0, shield: 0, telemetry: techSum(tech, 'startTelemetry') * (c.mod.noPassiveTelemetry ? 0 : 1), tier: c.startTier,
    ranks: {}, patches: 0,
    counters: { coolantRoutes: 0, resonances: 0, trims: 0, holds: 0, vents: 0, boosts: 0, overheats: 0, ranksBought: 0, tierUps: 0, fits: 0, peakPulse: 0, peakHeat: 0, firstBuyTurn: null, thermalDamage: 0, shockDamage: 0 },
    seen: {}, last: null, history: [], heatHistory: [], tierTurns: [], metAnnounced: false, result: null,
  };
  run.reserve = Math.min(reserveCap(run), c.startReserve + techSum(tech, 'startReserve'));
  run.shield = c.mod.noStartShield ? 0 : Math.min(shieldCap(run), c.startShield + techSum(tech, 'startShield'));
  return run;
}
