// Headless simulation helpers: the real RunController + real Matter.js pot, no rendering.
//
// Tap policies (Alpha 0.3; also used to re-measure Alpha 0.2 on the same seeds):
//  - random  : taps at a uniformly random moment within one swing period
//  - bad     : taps while the ladle is at the edge of its swing
//  - perfect / good / average : "pot readers". At each swing they look at the pot, pick the visibly richest spot
//    (oil load under a ladle-wide window, at 9 candidate positions) and tap when the ladle passes it, with a
//    Gaussian timing error of 0 / 4 / 8 fixed steps (0 / 67 / 133 ms).
// Card policies (V1.8-A star cards): random | first | dmg | control | sustain | [ids] (preferred abilities).
// A policy only picks an affordable card; with none affordable it keeps the stars (skip).
import { RunController, PHASE } from '../../src/systems/RunController.js';
import { Rng } from '../../src/core/rng.js';
import { permStats } from '../../src/systems/Progression.js';
import { defaultSave } from '../../src/systems/SaveService.js';
import { STEP_MS } from '../../src/systems/PotPhysics.js';
import { recomputeMaxHp, ladleParams } from '../../src/systems/SkillsV18.js';

const SIGMA = { perfect: 0, good: 4, average: 8 };
const LOAD = { normal: 1, big: 2, bomb: 1, cold: 1, yellow_star: 1, red_star: 1, health_pickup: 1 };

export const BUILDS = {
  dmg: ['attack_damage', 'power_duo', 'claw_size', 'health_boost'],
  control: ['claw_size', 'attack_damage', 'power_duo', 'health_boost'],
  sustain: ['health_boost', 'power_duo', 'claw_size', 'attack_damage'],
};

function gauss(r) {
  return Math.sqrt(-2 * Math.log(1 - r.next())) * Math.cos(2 * Math.PI * r.next());
}

// The spot a player would aim for: most oil (in load units) under a ladle-wide window.
export function readPot(ctl) {
  const { amp, centerX } = ctl.ladle;
  const r = ctl.ladle.params.radius;
  let best = centerX;
  let bestV = -1;
  for (let i = 0; i <= 8; i++) {
    const x = centerX - amp + (2 * amp * i) / 8;
    let v = 0;
    for (const b of ctl.pot.balls.values()) if (Math.abs(b.position.x - x) < r * 0.9) v += LOAD[b.oilType] || 1;
    v -= Math.abs(x - centerX) * 0.001; // tie -> nearer the middle
    if (v > bestV) {
      bestV = v;
      best = x;
    }
  }
  return { x: best, density: bestV };
}

// first fixed step >= minStep at which the swing passes x
export function crossingStep(ctl, x, minStep = 10) {
  const T = (ctl.ladle.params.period * 1000) / STEP_MS;
  const a = Math.asin(Math.max(-1, Math.min(1, (x - ctl.ladle.centerX) / ctl.ladle.amp)));
  const c = [];
  for (let k = 0; k < 3; k++) c.push((a / (2 * Math.PI) + k) * T, (0.5 - a / (2 * Math.PI) + k) * T);
  return Math.round(c.filter((t) => t >= minStep).sort((p, q) => p - q)[0]);
}

function pickCard(offer, pickPolicy, rng) {
  const ok = offer.filter((c) => c.affordable && c.valid);
  if (!ok.length) return null; // keep the stars
  if (pickPolicy === 'random') return rng.pick(ok).id;
  // V1.8-C 'focus': a player who builds: Special > upgrade of an owned ability > new ability (first offered)
  const focus = () => (ok.find((c) => c.tier === 'special') || ok.find((c) => c.tier !== 1) || ok[0]).id;
  if (pickPolicy === 'focus') return focus();
  const list = Array.isArray(pickPolicy) ? pickPolicy : BUILDS[pickPolicy];
  if (list) for (const id of list) if (ok.some((c) => c.id === id)) return id;
  return list?.includes('focus') ? focus() : ok[0].id; // a build list ending in 'focus' falls back to the focus player
}

export function simulateRun({ chapterId = 'menemen', seed = 1, save = defaultSave(), policy = 'random', maxSteps = 200000, snapshotAt = null, pickPolicy = 'first', give = null } = {}) {
  const tapRng = new Rng(seed * 7919 + 13);
  const ctl = new RunController({ chapterId, perm: permStats(save), seed, runId: `sim-${seed}`, autoAck: true });
  const log = { results: 0, checkpoints: [], phases: {}, errors: [], swingSteps: 0 };
  let tapAt = null;
  let result = null;
  let wantShuffle = false;
  let shuffledThisSwing = false;
  ctl.on((e) => {
    if (e.kind === 'swing') {
      const T = Math.round((e.params.period * 1000) / STEP_MS);
      if (policy === 'random') tapAt = tapRng.int(4, T);
      else if (policy in SIGMA) {
        // a reader with the Tencereyi Karıştır card shakes the pot when no spot is worth a full ladle
        wantShuffle = false; // V1.8-A: no pot-stir ability
        tapAt = null; // decided after a possible shuffle settles
      } else tapAt = typeof policy === 'number' ? policy : null;
    }
    if (e.kind === 'skillChoice') log.pendingPick = { id: pickCard(e.offer, pickPolicy, tapRng), seq: e.offerSeq };
    if (e.kind === 'checkpoint') log.checkpoints.push(e.snapshot);
    if (e.kind === 'result') {
      log.results++;
      result = e;
    }
  });
  ctl.start();
  if (give) {
    // V1.8-C test harness: abilities GIVEN at battle start (reported apart from the ones earned with stars)
    for (const [id, lv] of Object.entries(give)) ctl.run.skills[id] = { lv: lv === 'special' ? 3 : lv, sp: lv === 'special' };
    ctl.run.given = { ...give };
    recomputeMaxHp(ctl.run);
    ctl.run.chef.hp = ctl.run.chef.maxHp;
    ctl.ladle.configure(ladleParams(ctl.run));
  }
  let steps = 0;
  let swingSteps = 0;
  while (!ctl.finished && steps < maxSteps) {
    if (ctl.phase === PHASE.SKILL_CHOICE && log.pendingPick) {
      const { id, seq } = log.pendingPick;
      log.pendingPick = null;
      if (id == null) {
        if (!ctl.skipSkill(seq)) log.errors.push('skipSkill failed');
      } else if (!ctl.chooseSkill(id, seq)) log.errors.push('chooseSkill failed ' + id);
      continue;
    }
    if (ctl.phase === PHASE.SWING_WAIT) {
      swingSteps++;
      log.swingSteps++;
      if (wantShuffle && swingSteps === 2) {
        wantShuffle = false;
        if (ctl.shufflePot && ctl.shufflePot()) {
          tapAt = null;
          shuffledThisSwing = true;
        }
      }
      if (policy in SIGMA && tapAt == null && swingSteps >= 2) {
        // read the pot once the balls have settled enough (after a shuffle wait ~40 steps)
        const wait = shuffledThisSwing && swingSteps < 40 ? null : 1;
        if (wait) {
          const target = readPot(ctl);
          tapAt = Math.max(swingSteps + 1, Math.round(crossingStep(ctl, target.x, swingSteps + 8) + gauss(tapRng) * SIGMA[policy]));
        }
      }
      let want;
      if (policy === 'bad') want = Math.abs(ctl.pot.ladlePose.x - ctl.ladle.centerX) > ctl.ladle.amp - 12 || swingSteps > 300;
      else want = tapAt != null && swingSteps >= tapAt;
      if (want) {
        ctl.tap();
        swingSteps = 0;
        tapAt = null;
        shuffledThisSwing = false;
      }
    }
    ctl.update(STEP_MS + 0.0001);
    steps++;
    if (snapshotAt && log.checkpoints.length >= snapshotAt) break;
  }
  return { ctl, result, steps, log, run: ctl.run };
}
