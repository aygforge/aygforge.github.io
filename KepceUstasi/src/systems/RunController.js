// RunController — bütün tur fazlarının TEK otoritesi (durum makinesi + girdi kilidi + token).
// Sıra: kepçe → mermi kuyruğu → isabet → ölüm/tava/yetenek → boss zafer kapısı → düşman eylemi →
//       sağdan sola hareket → temas → dalga/boss geçişi → hibrit tencere yenileme → sonraki kepçe.
// Sahne (Phaser) yalnızca olayları oynatır ve token ile "bitti" bildirir; hiçbir oyun sonucu sahnede hesaplanmaz.
import { CHEF, POT, SKILL_WAVES, NORMAL_WAVES, BIG_OIL_RATE_CAP, LIMITS, ABILITY_VALUES, ENEMIES as ENEMIES_REF } from '../data/content.js';
import { findChapter } from '../data/stages.js';
import { Rng } from '../core/rng.js';
import { PotPhysics, STEP_MS } from './PotPhysics.js';
import { LadleController } from './LadleController.js';
import { spawnWave, enemyAction, resolveContacts, living, makeEnemy } from './EnemyDirector.js';
import { resolveVolley, buildShots, resolveStatusTicks, applyBurn } from './CombatResolver.js';
import { emptyRecipe, starsFor } from './RecipeTracker.js';
import { makeOffer, applyAbility, ladleParams, val, lv, hasSet, healChef } from './Abilities.js';

export const PHASE = {
  WAVE_PREP: 'WAVE_PREP',
  SWING_WAIT: 'SWING_WAIT',
  CLAW_DROP: 'CLAW_DROP',
  CLAW_CAPTURE: 'CLAW_CAPTURE',
  CLAW_LIFT: 'CLAW_LIFT',
  CLAW_RETURN: 'CLAW_RETURN',
  VOLLEY: 'VOLLEY',
  RESOLVE_KILLS: 'RESOLVE_KILLS',
  ENEMY_ACTION: 'ENEMY_ACTION',
  CONTACT_RESOLVE: 'CONTACT_RESOLVE',
  WAVE_OR_TURN_END: 'WAVE_OR_TURN_END',
  POT_REFILL: 'POT_REFILL',
  SKILL_CHOICE: 'SKILL_CHOICE',
  BOSS_RESULT: 'BOSS_RESULT',
  GAME_OVER: 'GAME_OVER',
  PAUSED: 'PAUSED',
};

const REFILL_SETTLE_STEPS = 45;
const MAX_STEPS_PER_UPDATE = 6;

// Alpha 0.2 run counters. Missing keys in an Alpha 0.1 snapshot are filled by migrateRunState().
export const RUN_COUNTER_DEFAULTS = {
  permShot: 0, powerShot: 0, doubleShot: 0, panKills: 0, echoUsedThisWave: false,
  pierce: 0, explode: 0, knock: 0, healDmg: 0, shuffleUsedThisWave: false, weaponShot: 0, eqPanKills: 0,
  // V1.5 Phase 04
  shuffleCount: 0, echoCount: 0, portion: 0, stance: 0, lastStandUses: 0, fire: 0, electric: 0, poison: 0,
  chaos: 0, setShot: 0, setHit: 0, lifeKills: 0, recipeHeal: 0, waveVolley: 0, eqCrit: 0, eqArea: 0,
};
// V1.5 Phase 04 run fields (temporary build): kept by a revive, reset by a new battle.
export const RUN_P04_DEFAULTS = () => ({
  sets: {}, evoQueue: [], picks: [], seenCards: [], healed: 0, rerollBank: 0, secondChanceUsed: false, lastPick: null,
});

// Safe migration of an older (Alpha 0.1) wave snapshot: only adds missing fields with neutral defaults.
export function migrateRunState(run) {
  run.counters = { ...RUN_COUNTER_DEFAULTS, ...(run.counters || {}) };
  run.stats = { crits: 0, cappedEvents: 0, heals: 0, shuffles: 0, bossStartTurn: null, procs: {}, ...(run.stats || {}) };
  if (!run.critRng) run.critRng = ((run.seed || 1) ^ 0x9e3779b9) >>> 0 || 1;
  if (run.offerSeq == null) run.offerSeq = 0;
  if (run.rules === undefined) run.rules = null; // pre-Phase 05 snapshot: no mode rules
  if (run.encounterV == null) run.encounterV = 1; // V1.7: pre-V1.7 half battle keeps its V1.6 enemy distribution
  if (run.lastOffer === undefined) run.lastOffer = null;
  if (!Array.isArray(run.pendingAmmo)) run.pendingAmmo = []; // Alpha 0.5A.1: old snapshots open with an empty queue
  for (const [k, v] of Object.entries(RUN_P04_DEFAULTS())) if (run[k] === undefined) run[k] = v;
  run.pending = { chain: 0, mastery: 0, eqPan: 0, perfect: 0, fullSet: 0, counter: 0, counterDmg: 0, ...(run.pending || {}) };
  if (run.bells == null) run.bells = 0;
  if (!run.eventLoot) run.eventLoot = { snowflakes: 0, gifts: 0 };
  if (run.seasonal == null) run.seasonal = false;
  if (run.santa === undefined) run.santa = null;
  run.stats.killsByType ||= {};
  for (const k of ['hattedKills', 'bellsCaught', 'snowstorms']) run.stats[k] ??= 0;
  run.stats.santaKilled ??= false;
  for (const e of run.enemies || []) {
    if (e.contactState === undefined) e.contactState = null; // old snapshot: normal approach
    if (e.frozen == null) e.frozen = false;
    if (e.lastFrozenAction === undefined) e.lastFrozenAction = null;
    if (ENEMIES_REF[e.type]?.attack && e.atk === undefined) Object.assign(e, { atk: null, chargeUsed: false, chargeHit: false });
  }
  return run;
}

export function newRunState({ chapter, perm, seed, runId }) {
  return {
    runId,
    seed,
    chapterId: chapter.id,
    rules: chapter.rules ? { ...chapter.rules } : null, // V1.5 Phase 05 mode rules (challenge / tower …), saved with the snapshot
    encounterV: 2, // V1.7 wave composition (special enemies); V1.6 snapshots resume with encounterV 1
    wave: 1,
    turn: 0,
    waveTurn: 0,
    chef: { hp: perm.hp, maxHp: perm.hp, shield: perm.shield, saltCharges: 0 },
    enemies: [],
    nextEnemyId: 1,
    abilities: {},
    perm: { ...perm },
    carry: { dmg: 0, armor: 0 }, // V1.5 main Damage / Armor meters (deterministic, saved with the snapshot)
    counters: { ...RUN_COUNTER_DEFAULTS },
    pending: { chain: 0, mastery: 0, eqPan: 0, perfect: 0, fullSet: 0, counter: 0, counterDmg: 0 },
    ...RUN_P04_DEFAULTS(),
    pendingAmmo: [], // Alpha 0.5A.1: caught oil balls not fired yet [{ oil, ballId }], kept across waves of THIS run
    bells: 0, // seasonal event: Golden Bells towards Snowstorm (0..bellsForSnowstorm)
    eventLoot: { snowflakes: 0, gifts: 0 }, // gift-box snowflakes found in THIS run (capped, paid on victory)
    seasonal: false, // seasonal look active for this run (hatted enemies count for quests)
    santa: null, // { wave } when the secret Santa Potato should appear in this run
    recipe: emptyRecipe(chapter),
    stats: {
      hpLost: 0, kills: 0, escaped: 0, shots: 0, normalShots: 0, damageDealt: 0,
      completedWaves: 0, taps: 0, catches: [], loads: [],
      killsByType: {}, hattedKills: 0, bellsCaught: 0, snowstorms: 0, santaKilled: false,
      crits: 0, cappedEvents: 0, heals: 0, shuffles: 0, bossStartTurn: null, procs: {},
    },
    critRng: (seed ^ 0x9e3779b9) >>> 0 || 1, // dedicated deterministic crit stream (snapshot-safe)
    offerSeq: 0,
    lastOffer: null,
    rerollUsed: false,
    choiceCount: 0,
    offer: null,
    turnKills: 0,
    turnSecondary: 0,
    result: null,
  };
}

export class RunController {
  /**
   * opts: { chapterId, perm, seed, runId, snapshot, autoAck }
   */
  constructor(opts) {
    this.chapter = findChapter(opts.snapshot ? opts.snapshot.chapterId : opts.chapterId);
    // Alpha 0.4B: wave count / skill-pick waves come from the chapter (campaign 6+6, dungeon 4+4)
    this.normalWaves = this.chapter?.waves.length ?? NORMAL_WAVES;
    this.skillWaves = this.chapter?.skillWaves ?? SKILL_WAVES;
    if (!this.chapter) throw new Error('unknown chapter');
    this.listeners = [];
    this.autoAck = !!opts.autoAck;
    this.tokenSeq = 0;
    this.waitToken = null;
    this.deferredAck = null;
    this.acc = 0;
    this.phase = null;
    this.resumePhase = null;
    this.inputArmed = false;
    this.inputGuard = 0;
    this.finished = false;
    this.lastCatch = null;
    this.opts = opts;
  }

  on(fn) {
    this.listeners.push(fn);
    return () => (this.listeners = this.listeners.filter((f) => f !== fn));
  }

  emit(evt) {
    for (const fn of this.listeners) fn(evt);
  }

  get paused() {
    return this.phase === PHASE.PAUSED;
  }

  get coldRate() {
    const df = lv(this.run, 'deep_freeze');
    return (val(this.run, 'cold_oil') || 0) + (df ? ABILITY_VALUES.deep_freeze_rate[df - 1] : 0);
  }

  get bigRate() {
    const golden = val(this.run, 'golden_oil') || 0; // Altın Yağ also raises the cap by the same amount
    return Math.min(BIG_OIL_RATE_CAP + golden, this.chapter.bigOilRate + (this.run.perm.spice || 0) + golden);
  }

  start() {
    const o = this.opts;
    if (o.snapshot) {
      const snap = JSON.parse(JSON.stringify(o.snapshot));
      this.run = migrateRunState(snap.run);
      this.rng = new Rng(1);
      this.rng.state = snap.rngState >>> 0;
      this.pot = new PotPhysics(this.rng);
      this.pot.restore(snap.pot);
      this.ladle = new LadleController(this.pot);
      this.ladle.configure(ladleParams(this.run));
      this.emit({ kind: 'restored', run: this.run });
      if (this.run.pendingAmmo.length) this.enterAmmoVolley(false); // leftover ammo fires before any new ladle drop
      else this.enterSwing(false);
      return;
    }
    this.rng = new Rng(o.seed);
    this.run = newRunState({ chapter: this.chapter, perm: o.perm, seed: o.seed, runId: o.runId });
    if (this.run.rules?.startHpFrac) this.run.chef.hp = Math.max(1, Math.ceil(this.run.chef.maxHp * this.run.rules.startHpFrac)); // Son Nefes
    this.run.seasonal = !!o.seasonal;
    if (o.santa) this.run.santa = { wave: Math.min(o.santa.wave || 2, this.normalWaves) };
    this.pot = new PotPhysics(this.rng);
    this.pot.fillInitial(POT.startCount, this.bigRate);
    this.ladle = new LadleController(this.pot);
    this.ladle.configure(ladleParams(this.run));
    this.emit({ kind: 'runStart', run: this.run });
    this.enterWavePrep();
  }

  // ---------------- await helpers ----------------
  awaitAck(evt) {
    const token = ++this.tokenSeq;
    this.waitToken = token;
    this.emit({ ...evt, token });
    return token;
  }

  ack(token) {
    if (token == null || token !== this.waitToken) return false; // stale / duplicate ack
    if (this.paused) {
      this.deferredAck = token;
      return true;
    }
    this.waitToken = null;
    const cont = this.onAck;
    this.onAck = null;
    if (cont) cont();
    return true;
  }

  // ---------------- phases ----------------
  setPhase(p) {
    this.phase = p;
    this.emit({ kind: 'phase', phase: p });
  }

  enterWavePrep() {
    this.setPhase(PHASE.WAVE_PREP);
    this.run.counters.echoUsedThisWave = false;
    this.run.counters.shuffleUsedThisWave = false;
    Object.assign(this.run.counters, { echoCount: 0, shuffleCount: 0, lastStandUses: 0, waveVolley: 0 });
    this.run.waveTurn = 0;
    if (this.run.wave > this.normalWaves && this.run.stats.bossStartTurn == null) this.run.stats.bossStartTurn = this.run.turn;
    const spawned = spawnWave(this.run, this.chapter, this.rng);
    if (this.run.santa && this.run.wave === this.run.santa.wave) {
      // secret Santa Potato: one extra enemy in this wave (stored in the snapshot, appears once per run)
      spawned.push(makeEnemy(this.run, this.run.santa.type || 'winter_secret_santa_potato', 0.8, 0.5));
      this.run.santa = null;
    }
    const startFx = this.waveStartEffects();
    const firstOfRun = this.run.turn === 0;
    // leftover caught oil keeps firing at the new wave before the ladle opens again (Alpha 0.5A.1)
    this.onAck = () => (this.run.pendingAmmo.length ? this.enterAmmoVolley(true) : firstOfRun ? this.enterSwing(true) : this.enterPotRefill(true));
    this.awaitAck({
      kind: 'wavePrep',
      wave: this.run.wave,
      isBoss: this.run.wave > this.normalWaves,
      enemies: spawned.map((e) => ({ ...e })),
      startFx,
      chef: { ...this.run.chef },
    });
  }

  // V1.5 Phase 04 wave-start abilities / sets / equipment mastery (applied once per wave, before the first drop).
  waveStartEffects() {
    const run = this.run;
    const fx = [];
    const shieldCap = Math.max(val(run, 'chef_breath') || 0, hasSet(run, 'demir4') ? 2 : 0, run.perm.apronShieldCap || 0);
    if (shieldCap > 0 && run.chef.shield < shieldCap) {
      run.chef.shield += 1;
      fx.push({ type: 'shield', amount: 1, source: lv(run, 'chef_breath') && run.chef.shield <= (val(run, 'chef_breath') || 0) ? 'chef_breath' : hasSet(run, 'demir4') ? 'set_demir4' : 'eq_apron' });
      if (lv(run, 'chef_breath')) run.stats.procs.chef_breath = (run.stats.procs.chef_breath || 0) + 1;
    }
    if (lv(run, 'iron_emperor') && run.chef.saltCharges < LIMITS.saltChargesMax) {
      run.chef.saltCharges += 1;
      fx.push({ type: 'salt', amount: 1, source: 'iron_emperor' });
      run.stats.procs.iron_emperor = (run.stats.procs.iron_emperor || 0) + 1;
    }
    const fw = val(run, 'flame_wave');
    if (fw) {
      const front = living(run).sort((a, b) => a.x - b.x || a.id - b.id).slice(0, fw);
      for (const e of front) {
        applyBurn(run, e, 'flame_wave');
        fx.push({ type: 'burn', id: e.id, turns: e.burn, source: 'flame_wave' });
      }
      if (front.length) run.stats.procs.flame_wave = (run.stats.procs.flame_wave || 0) + 1;
    }
    return fx;
  }

  enterPotRefill(waveStart) {
    this.setPhase(PHASE.POT_REFILL);
    // Bereketli Servis: extra balls at the start of every wave (bounded by the pot)
    const extra = waveStart && lv(this.run, 'bountiful') ? val(this.run, 'bountiful') : 0;
    const r = this.pot.refill(this.bigRate, this.coldRate, this.chapter.bellRate || 0, extra);
    if (r.extra) this.run.stats.procs.bountiful = (this.run.stats.procs.bountiful || 0) + 1;
    this.refillSteps = REFILL_SETTLE_STEPS;
    this.refillWaveStart = waveStart;
    this.emit({ kind: 'potRefill', ...r });
  }

  enterSwing(waveStart) {
    this.ladle.configure(ladleParams(this.run));
    if (this.ladle.phase !== 'idle' && this.ladle.phase !== 'swing') this.ladle.phase = 'idle';
    this.ladle.startSwing();
    if (waveStart) this.emit({ kind: 'checkpoint', snapshot: this.snapshot() });
    this.run.turn++;
    this.run.waveTurn++;
    this.setPhase(PHASE.SWING_WAIT);
    this.inputArmed = true;
    this.emit({ kind: 'swing', turn: this.run.turn, params: ladleParams(this.run) });
  }

  // Single-tap rule: exactly one drop per SWING_WAIT.
  tap() {
    if (this.phase !== PHASE.SWING_WAIT || !this.inputArmed || this.inputGuard > 0) return false;
    this.inputArmed = false;
    if (!this.ladle.drop()) return false;
    this.run.stats.taps++;
    this.setPhase(PHASE.CLAW_DROP);
    this.emit({ kind: 'drop', x: this.ladle.dropX });
    return true;
  }

  doCatch() {
    const res = this.ladle.resolveCatch();
    this.lastCatch = res;
    this.run.stats.catches.push(res.caught.length);
    this.run.stats.loads.push(res.load);
    // catch cards change the physical ladle itself: they are in effect on every catch
    for (const id of ['wide_ladle', 'deep_ladle', 'slow_swing', 'stable_rim']) {
      if (this.run.abilities[id]) this.run.stats.procs[id] = (this.run.stats.procs[id] || 0) + 1;
    }
    // Kusursuz Yakalama / Kepçe 4-set: a well-filled ladle earns bonus oils in THIS volley
    const cap = ladleParams(this.run).capacity;
    const pc = val(this.run, 'perfect_catch');
    if (pc && res.load > 0 && res.load >= cap * pc.fill) {
      this.run.pending.perfect = (this.run.pending.perfect || 0) + pc.bonus;
      this.run.stats.procs.perfect_catch = (this.run.stats.procs.perfect_catch || 0) + 1;
      if (this.run.abilities.perfect_service) this.run.stats.procs.perfect_service = (this.run.stats.procs.perfect_service || 0) + 1;
    }
    if (hasSet(this.run, 'kepce4') && res.load >= cap) {
      this.run.pending.fullSet = (this.run.pending.fullSet || 0) + 1;
      this.run.stats.procs.set_kepce4 = (this.run.stats.procs.set_kepce4 || 0) + 1;
    }
    // Kepçe ekipman ustalığı: a (nearly) full ladle -> bonus oil(s)
    const lm = this.run.perm.ladleMastery;
    if (lm && res.load > 0 && res.load >= cap * lm.full) {
      this.run.counters.eqFull = (this.run.counters.eqFull || 0) + 1;
      if (this.run.counters.eqFull >= lm.every) {
        this.run.counters.eqFull = 0;
        this.run.pending.eqLadle = (this.run.pending.eqLadle || 0) + lm.bonus;
      }
    }
    let bells = 0;
    for (const b of res.caught) {
      if (b.type === 'bell') bells++; // a Golden Bell is collected, never fired
      else this.run.pendingAmmo.push({ oil: b.type, ballId: b.id });
    }
    if (bells) {
      this.run.stats.bellsCaught += bells;
      this.run.bells = Math.min(this.bellsNeeded, this.run.bells + bells);
    }
    this.setPhase(PHASE.CLAW_RETURN);
    this.emit({ kind: 'catch', ...res, ammo: this.run.pendingAmmo.map((a) => a.oil) });
  }

  enterVolley() {
    this.setPhase(PHASE.VOLLEY);
    const ammoBefore = this.run.pendingAmmo.map((a) => a.oil);
    const shots = buildShots(this.run, [], this.run.pendingAmmo);
    const res = resolveVolley(this.run, this.chapter, shots);
    // only shots that really hit a live target use up ammo; the rest waits for the next wave
    this.run.pendingAmmo.splice(0, res.realFired);
    if (res.victory) this.run.pendingAmmo = []; // never carried into another run
    this.onAck = () => this.afterVolley(res.victory);
    this.awaitAck({ kind: 'volley', shots, events: res.events, ammoBefore, ammoAfter: this.run.pendingAmmo.map((a) => a.oil) });
  }

  // A volley of leftover ammo at the start of a wave (no ladle drop). Counts as a turn like a normal volley.
  enterAmmoVolley(waveStart) {
    if (waveStart) this.emit({ kind: 'checkpoint', snapshot: this.snapshot() });
    this.run.turn++;
    this.run.waveTurn++;
    this.lastCatch = { caught: [], load: 0 };
    this.enterVolley();
  }

  afterVolley(victory) {
    this.setPhase(PHASE.RESOLVE_KILLS);
    if (victory) return this.finish(true); // boss victory gate: no enemy action / damage this turn
    if (living(this.run).length === 0) return this.waveCleared();
    this.enterEnemyAction();
  }

  enterEnemyAction() {
    this.setPhase(PHASE.ENEMY_ACTION);
    // Element statuses tick first (burn / poison) through the combat authority
    const st = resolveStatusTicks(this.run, this.chapter);
    if (st.victory || living(this.run).length === 0) {
      this.onAck = () => (st.victory ? this.finish(true) : this.waveCleared());
      this.awaitAck({ kind: 'enemyAction', events: st.events });
      return;
    }
    const events = [...st.events, ...enemyAction(this.run, this.rng)];
    this.onAck = () => this.enterContact();
    this.awaitAck({ kind: 'enemyAction', events });
  }

  enterContact() {
    this.setPhase(PHASE.CONTACT_RESOLVE);
    const events = resolveContacts(this.run, this.chapter);
    const bossDown = events.some((e) => e.type === 'victory');
    this.onAck = () => {
      if (bossDown) return this.finish(true); // boss died on Dikenli Önlük: victory gate first
      if (this.run.chef.hp <= 0) return this.finish(false);
      if (living(this.run).length === 0) return this.waveCleared();
      this.setPhase(PHASE.WAVE_OR_TURN_END);
      this.enterPotRefill(false);
    };
    this.awaitAck({ kind: 'contact', events, chef: { ...this.run.chef } });
  }

  waveCleared() {
    this.setPhase(PHASE.WAVE_OR_TURN_END);
    if (this.run.wave <= this.normalWaves) this.run.stats.completedWaves = this.run.wave;
    // Şifa Yağı / Simyacı 4-set: heal on a cleared wave (battle heal limit)
    let healed = 0;
    if (lv(this.run, 'healing_oil')) healed += healChef(this.run, val(this.run, 'healing_oil'), 'healing_oil');
    if (hasSet(this.run, 'simya4')) healed += healChef(this.run, 1, 'set_simya4');
    this.emit({ kind: 'waveCleared', wave: this.run.wave, healed, chef: { ...this.run.chef } });
    if (this.skillWaves.includes(this.run.wave)) return this.enterSkillChoice();
    this.nextWave();
  }

  nextWave() {
    this.run.wave++;
    this.enterWavePrep();
  }

  enterSkillChoice() {
    const offer = makeOffer(this.run, this.chapter, this.rng);
    if (!offer.length) return this.nextWave();
    this.run.offer = offer;
    this.run.offerSeq++;
    this.run.choiceCount++;
    this.markSeen(offer);
    this.setPhase(PHASE.SKILL_CHOICE);
    this.emit({ kind: 'skillChoice', offer, offerSeq: this.run.offerSeq, rerollAvailable: this.rerollAvailable, rerollsLeft: this.rerollsLeft, choice: this.run.choiceCount, total: this.skillWaves.length });
  }

  markSeen(offer) {
    const seen = (this.run.seenCards ||= []);
    for (const id of offer) if (!seen.includes(id)) seen.push(id);
  }

  // free reroll (1) + Enerjik Şef bank
  get rerollsLeft() {
    return (this.run.rerollUsed ? 0 : 1) + (this.run.rerollBank || 0);
  }
  get rerollAvailable() {
    return this.rerollsLeft > 0;
  }

  rerollSkills() {
    if (this.phase !== PHASE.SKILL_CHOICE || !this.rerollAvailable) return false;
    if (!this.run.rerollUsed) this.run.rerollUsed = true;
    else {
      this.run.rerollBank -= 1;
      this.run.stats.procs.energetic_chef = (this.run.stats.procs.energetic_chef || 0) + 1;
    }
    const offer = makeOffer(this.run, this.chapter, this.rng, this.run.offer);
    this.run.offer = offer;
    this.run.offerSeq++;
    this.markSeen(offer);
    this.emit({ kind: 'skillChoice', offer, offerSeq: this.run.offerSeq, rerollAvailable: this.rerollAvailable, rerollsLeft: this.rerollsLeft, choice: this.run.choiceCount, total: this.skillWaves.length, rerolled: true });
    return true;
  }

  // offerSeq (optional) rejects a stale card from an offer that was already rerolled/replaced.
  chooseSkill(id, offerSeq = null) {
    if (this.phase !== PHASE.SKILL_CHOICE || !this.run.offer || !this.run.offer.includes(id)) return false;
    if (offerSeq != null && offerSeq !== this.run.offerSeq) return false;
    if (!applyAbility(this.run, this.chapter, id)) return false;
    this.run.lastOffer = this.run.offer;
    this.run.offer = null;
    this.emit({ kind: 'skillPicked', id, stacks: this.run.abilities[id], chef: { ...this.run.chef }, sets: this.run.lastPick?.sets || [], queued: this.run.lastPick?.queued || [], evolution: !!this.run.lastPick?.evolution });
    this.nextWave();
    return true;
  }

  finish(victory) {
    if (this.finished) return; // result opens exactly once
    this.finished = true;
    this.inputArmed = false;
    this.waitToken = null; // late presentation acks can no longer advance the run
    this.onAck = null;
    this.run.pendingAmmo = []; // leftover balls end with the run
    const stars = starsFor(this.run, this.chapter, victory);
    this.run.result = { victory, stars };
    this.setPhase(victory ? PHASE.BOSS_RESULT : PHASE.GAME_OVER);
    this.emit({ kind: 'result', victory, stars, run: this.run });
  }

  get bellsNeeded() {
    return this.chapter.bellsForSnowstorm || 3;
  }
  canSnowstorm() {
    return this.phase === PHASE.SWING_WAIT && !!this.chapter.bellRate && this.run.bells >= this.bellsNeeded && living(this.run).length > 0;
  }
  // Snowstorm (event levels): every living enemy skips its next move. No damage; boss phase events / summons
  // still happen (they run before the frozen-move check in EnemyDirector). Uses all bells.
  useSnowstorm() {
    if (!this.canSnowstorm()) return false;
    const frozen = [];
    for (const e of living(this.run)) {
      e.frozen = true;
      frozen.push(e.id);
    }
    this.run.bells = 0;
    this.run.stats.snowstorms++;
    this.emit({ kind: 'snowstorm', frozen });
    return true;
  }

  // V1.0 rewarded "continue": once per run, only after a defeat, BEFORE its result is applied (caller's duty).
  revive(hp = 2) {
    if (!this.finished || !this.run.result || this.run.result.victory || this.run.revived) return false;
    this.run.revived = true;
    this.finished = false;
    this.run.result = null;
    this.run.chef.hp = Math.min(this.run.chef.maxHp, hp);
    this.emit({ kind: 'revived', chef: { ...this.run.chef } });
    if (living(this.run).length === 0) this.waveCleared();
    else {
      this.setPhase(PHASE.WAVE_OR_TURN_END);
      this.enterPotRefill(false);
    }
    return true;
  }

  // V1.0 rewarded extra reroll: once per run, during a skill choice, after the free reroll was used.
  grantAdReroll() {
    if (this.phase !== PHASE.SKILL_CHOICE || this.run.adRerollUsed || this.rerollAvailable) return false;
    this.run.adRerollUsed = true;
    this.run.rerollUsed = false;
    return this.rerollSkills();
  }

  // Tencereyi Karıştır: once per wave, only while the ladle swings; does not use the turn.
  canShuffle() {
    return this.phase === PHASE.SWING_WAIT && !!this.run.abilities.pot_shuffle && (this.run.counters.shuffleCount || 0) < val(this.run, 'pot_shuffle') && this.inputGuard <= 0;
  }

  shufflePot() {
    if (!this.canShuffle()) return false;
    this.run.counters.shuffleCount = (this.run.counters.shuffleCount || 0) + 1;
    this.run.counters.shuffleUsedThisWave = this.run.counters.shuffleCount >= val(this.run, 'pot_shuffle');
    this.run.stats.shuffles++;
    this.run.stats.procs.pot_shuffle = (this.run.stats.procs.pot_shuffle || 0) + 1;
    this.pot.shuffle();
    this.emit({ kind: 'shuffle' });
    return true;
  }

  // ---------------- pause ----------------
  pause() {
    if (this.paused || this.finished) return false;
    this.resumePhase = this.phase;
    this.phase = PHASE.PAUSED;
    this.acc = 0;
    this.emit({ kind: 'phase', phase: PHASE.PAUSED });
    return true;
  }

  resume() {
    if (!this.paused) return false;
    this.phase = this.resumePhase;
    this.resumePhase = null;
    this.acc = 0; // never fast-forward time spent in background
    this.inputGuard = 8; // swallow the resume click / spam taps for a few steps
    this.emit({ kind: 'phase', phase: this.phase });
    if (this.deferredAck != null) {
      const t = this.deferredAck;
      this.deferredAck = null;
      this.ack(t);
    }
    return true;
  }

  // ---------------- fixed-step update ----------------
  update(dtMs) {
    if (this.paused || this.finished) return;
    if (this.autoAck && this.waitToken != null) this.ack(this.waitToken);
    this.acc += Math.min(dtMs, 100);
    let n = 0;
    while (this.acc >= STEP_MS && n < MAX_STEPS_PER_UPDATE) {
      this.acc -= STEP_MS;
      n++;
      this.fixedStep();
      if (this.paused || this.finished) break;
    }
    if (n >= MAX_STEPS_PER_UPDATE) this.acc = 0;
  }

  fixedStep() {
    if (this.inputGuard > 0) this.inputGuard--;
    switch (this.phase) {
      case PHASE.SWING_WAIT:
        this.ladle.step();
        break;
      case PHASE.CLAW_DROP:
      case PHASE.CLAW_CAPTURE:
      case PHASE.CLAW_LIFT: {
        const ev = this.ladle.step();
        if (ev === 'CLAW_CAPTURE') this.setPhase(PHASE.CLAW_CAPTURE);
        else if (ev === 'CLAW_LIFT') this.setPhase(PHASE.CLAW_LIFT);
        else if (ev === 'CAUGHT') this.doCatch();
        break;
      }
      case PHASE.CLAW_RETURN: {
        const ev = this.ladle.step();
        if (ev === 'RETURNED') this.enterVolley();
        break;
      }
      case PHASE.POT_REFILL:
        this.ladle.step();
        if (--this.refillSteps <= 0) this.enterSwing(this.refillWaveStart);
        break;
      default:
        break; // presentation phases: pot physics frozen so animation speed never changes outcomes
    }
  }

  // Wave-boundary snapshot (taken on SWING_WAIT entry of a wave's first turn).
  snapshot() {
    return JSON.parse(
      JSON.stringify({
        schema: 1,
        chapterId: this.chapter.id,
        runId: this.run.runId,
        rngState: this.rng.state,
        run: this.run,
        pot: this.pot.serialize(),
        savedAt: Date.now(),
      }),
    );
  }
}

export { CHEF };
