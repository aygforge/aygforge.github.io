// RunController — bütün tur fazlarının TEK otoritesi (durum makinesi + girdi kilidi + token).
// Sıra: kepçe → mermi kuyruğu → isabet → ölüm/tava/yetenek → boss zafer kapısı → düşman eylemi →
//       sağdan sola hareket → temas → dalga/boss geçişi → hibrit tencere yenileme → sonraki kepçe.
// Sahne (Phaser) yalnızca olayları oynatır ve token ile "bitti" bildirir; hiçbir oyun sonucu sahnede hesaplanmaz.
import { CHEF, POT, SKILL_WAVES, NORMAL_WAVES, BIG_OIL_RATE_CAP, ENEMIES as ENEMIES_REF, FIELD } from '../data/content.js';
import { V18 } from '../data/v18/balance_v18.js';
import { findChapter } from '../data/stages.js';
import { placeWave, placeFinal } from '../data/v18/formations_v18.js';
import { Rng } from '../core/rng.js';
import { PotPhysics, STEP_MS } from './PotPhysics.js';
import { LadleController } from './LadleController.js';
import { spawnWave, enemyAction, resolveContacts, living, makeEnemy, wavesFor } from './EnemyDirector.js';
import { resolveVolley, buildShots, resolveStatusTicks } from './CombatResolver.js';
import { emptyRecipe, starsFor } from './RecipeTracker.js';
import { initV18, ladleParams, openOffer, offerView, buyCard, skipOffer, collectCatch, starPowerPct } from './SkillsV18.js';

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
// Run fields kept by a revive, reset by a new battle. (V1.8-A: the V1.5 ability fields — sets, evolution queue,
// reroll bank, second chance — were removed with the old ability system.)
export const RUN_P04_DEFAULTS = () => ({ healed: 0 });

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
  // V1.8-A: a run must never carry an old-ability state (a pre-V1.8 battle is retired by V18Migration before this)
  for (const k of ['abilities', 'sets', 'evoQueue', 'picks', 'seenCards', 'rerollBank', 'lastPick']) delete run[k];
  if (Array.isArray(run.offer)) run.offer = null;
  initV18(run);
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
  return initV18({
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
    midPicks: 0, // V1.8-C: optional mid-wave picks used in this battle
    offer: null,
    turnKills: 0,
    turnSecondary: 0,
    result: null,
    afterChoice: null, // V1.8-A: where the run continues after a card choice ('swing' | 'nextWave')
  }, seed);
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

  get bigRate() {
    return Math.min(BIG_OIL_RATE_CAP, this.chapter.bigOilRate + (this.run.perm.spice || 0));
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
      this.emit({ kind: 'restored', run: this.run, resume: snap.resume || 'swing' });
      if (snap.resume === 'choice' && this.run.offer && !this.run.offer.closed) return this.showChoice(); // same offer, same id
      if (snap.resume === 'continue') return this.continueAfterChoice();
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
    if (this.run.wave > this.normalWaves && this.run.stats.bossStartTurn == null) {
      this.run.stats.bossStartTurn = this.run.turn;
      // V1.8-D: recycled ammo carried from the earlier waves into the final, and the stars held at that moment
      this.run.stats.recycledAtBoss = (this.run.pendingAmmo || []).filter((a) => a.recycled).length;
      this.run.stats.starsAtBoss = (this.run.yellowStars || 0) + (this.run.redStars || 0);
    }
    const spawned = spawnWave(this.run, this.chapter, this.rng);
    if (this.run.santa && this.run.wave === this.run.santa.wave) {
      // secret Santa Potato: one extra enemy in this wave (stored in the snapshot, appears once per run)
      spawned.push(makeEnemy(this.run, this.run.santa.type || 'winter_secret_santa_potato', 0.8, 0.5));
      this.run.santa = null;
    }
    const startFx = this.waveStartEffects();
    const firstOfRun = this.run.turn === 0;
    // leftover caught oil keeps firing at the new wave before the ladle opens again (Alpha 0.5A.1)
    // V1.8-A: the battle's free first pick opens once the first enemy formation is visible
    this.onAck = () => {
      if (firstOfRun && V18.cards.startPick && !this.run.startPicked) {
        this.run.startPicked = true;
        this.run.afterChoice = 'swing';
        if (this.enterSkillChoice('start')) return;
      }
      this.waveGo(firstOfRun);
    };
    this.awaitAck({
      kind: 'wavePrep',
      wave: this.run.wave,
      formation: this.run.formation?.wave === this.run.wave ? this.run.formation.family : null, // V1.8-C
      isBoss: this.run.wave > this.normalWaves,
      enemies: spawned.map((e) => ({ ...e })),
      startFx,
      chef: { ...this.run.chef },
    });
  }

  waveGo(firstOfRun) {
    if (this.run.pendingAmmo.length) this.enterAmmoVolley(true);
    else if (firstOfRun) this.enterSwing(true);
    else this.enterPotRefill(true);
  }

  // V1.5 Phase 04 wave-start abilities / sets / equipment mastery (applied once per wave, before the first drop).
  // Wave-start effects (applied once per wave, before the first drop). V1.8-A: only the permanent apron
  // equipment shield remains (the removed abilities Şef Nefesi / Demir İmparator / Alev Dalgası are gone).
  waveStartEffects() {
    const run = this.run;
    const fx = [];
    const shieldCap = run.perm.apronShieldCap || 0;
    if (shieldCap > 0 && run.chef.shield < shieldCap) {
      run.chef.shield += 1;
      fx.push({ type: 'shield', amount: 1, source: 'eq_apron' });
    }
    return fx;
  }

  enterPotRefill(waveStart) {
    this.setPhase(PHASE.POT_REFILL);
    const r = this.pot.refill(this.bigRate, 0, this.chapter.bellRate || 0, 0);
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
    const cap = ladleParams(this.run).capacity;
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
    for (const b of res.caught) if (b.type === 'bell') bells++; // a Golden Bell is collected, never fired
    // V1.8-A: stars / health packs are counted here (never fired); ammo (with Special transforms) is queued
    const got = collectCatch(this.run, res.caught);
    for (const a of got.ammo) this.run.pendingAmmo.push(a);
    if (bells) {
      this.run.stats.bellsCaught += bells;
      this.run.bells = Math.min(this.bellsNeeded, this.run.bells + bells);
    }
    this.setPhase(PHASE.CLAW_RETURN);
    this.emit({
      kind: 'catch', ...res, ammo: this.run.pendingAmmo.map((a) => a.oil),
      stars: { yellow: got.yellow, red: got.red, totalYellow: this.run.yellowStars, totalRed: this.run.redStars },
      heal: got.heal, healItems: got.healItems, converted: got.converted, copies: got.copies, chef: { ...this.run.chef },
    });
  }

  enterVolley() {
    this.setPhase(PHASE.VOLLEY);
    const ammoBefore = this.run.pendingAmmo.map((a) => a.oil);
    const shots = buildShots(this.run, [], this.run.pendingAmmo);
    // V1.8-D balance probes (stats only): highest Star Power bonus that reached a volley
    const sp = starPowerPct(this.run);
    if (sp > (this.run.stats.starPowerPeak || 0)) this.run.stats.starPowerPeak = sp;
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
    // V1.8-B Yer Lav: enemies can die while moving (boss victory gate / wave clear before any contact)
    const lavaWin = events.some((e) => e.type === 'victory');
    this.onAck = () => {
      if (lavaWin) return this.finish(true);
      if (living(this.run).length === 0) return this.waveCleared();
      this.enterContact();
    };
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
    this.emit({ kind: 'waveCleared', wave: this.run.wave, healed: 0, chef: { ...this.run.chef } });
    if (this.skillWaves.includes(this.run.wave)) {
      this.run.afterChoice = 'nextWave';
      if (this.enterSkillChoice('wave')) return;
    }
    this.nextWave();
  }

  nextWave() {
    this.run.wave++;
    this.enterWavePrep();
  }

  // Next wave preview for the card screen: { types: { type: n }, boss } from the chapter data (no RNG used).
  previewWave(w) {
    if (w > this.normalWaves + (this.chapter.bossRush ? 0 : 1)) return null;
    // V1.8-C: the formation family of that wave is part of the preview (visible before the pick)
    // V1.8-D: plus a mini map of the real line layout (same placement function, no jitter / mirror and no RNG draw,
    // so the battle's seeded sequence is untouched): [type, x, y, role, final]
    const fixed = { next: () => 0.5 };
    const pack = (pl) => pl.map((p) => [p.type, +p.x.toFixed(3), +p.y.toFixed(3), p.role, p.final ? 1 : 0]);
    if (w > this.chapter.waves.length) {
      const finals = (this.chapter.finals || [this.chapter.boss]).filter(Boolean);
      const types = Object.fromEntries(finals.map((t) => [t, 1]));
      for (const t of this.chapter.finalEscorts || []) types[t] = (types[t] || 0) + 1;
      const layout = this.chapter.finalFormation ? pack(placeFinal(this.chapter.finalFormation, finals, this.chapter.finalEscorts || [], this.chapter.balance?.bossX ?? 0.86, fixed)) : null;
      return { boss: true, types, ...(this.chapter.finalFormation ? { formation: this.chapter.finalFormation } : {}), ...(layout ? { layout } : {}) };
    }
    const comp = wavesFor(this.chapter, this.run)[w - 1];
    const formation = this.chapter.formations?.[w - 1];
    if (!comp) return null;
    const list = [];
    for (const [type, n] of Object.entries(comp)) for (let i = 0; i < n; i++) list.push(type);
    const layout = formation ? pack(placeWave(formation, list, this.chapter.balance?.spawnXMin ?? FIELD.spawnXMin, fixed)) : null;
    return { boss: false, types: { ...comp }, ...(formation ? { formation } : {}), ...(layout ? { layout } : {}) };
  }

  // V1.8-A card choice. kind 'start' (free first pick) | 'wave' (between waves). Battle, enemies and the ladle
  // physics are frozen in SKILL_CHOICE (fixedStep does nothing). Returns false when nothing can be offered.
  enterSkillChoice(kind) {
    const preview = kind === 'wave' ? this.previewWave(this.run.wave + 1) : null;
    const offer = openOffer(this.run, kind, { preview });
    if (!offer) return false;
    this.run.choiceCount++;
    this.setPhase(PHASE.SKILL_CHOICE);
    this.emit({ kind: 'checkpoint', snapshot: this.snapshot('choice') }); // reopen shows the SAME offer (same id)
    this.showChoice();
    return true;
  }

  showChoice() {
    this.setPhase(PHASE.SKILL_CHOICE);
    this.emit({ kind: 'skillChoice', ...this.choiceInfo() });
  }

  choiceInfo() {
    const v = offerView(this.run);
    return {
      offer: v.cards, offerSeq: v.seq, choiceKind: v.kind, preview: v.preview, anyAffordable: v.anyAffordable,
      yellow: this.run.yellowStars, red: this.run.redStars,
      rerollAvailable: this.rerollAvailable, rerollsLeft: this.rerollsLeft, adRerollAvailable: !this.run.adRerollUsed,
      choice: this.run.choiceCount, total: this.skillWaves.length + (V18.cards.startPick ? 1 : 0) + (this.run.midPicks || 0),
    };
  }

  // one free reroll per battle (+ the rewarded-ad reroll). A reroll never spends stars.
  get rerollsLeft() {
    return this.run.rerollUsed ? 0 : V18.cards.freeRerolls;
  }
  get rerollAvailable() {
    return this.rerollsLeft > 0;
  }

  rerollSkills() {
    if (this.phase !== PHASE.SKILL_CHOICE || !this.rerollAvailable || !this.run.offer || this.run.offer.closed) return false;
    this.run.rerollUsed = true;
    const old = this.run.offer;
    const next = openOffer(this.run, old.kind, { avoid: old.cards.map((c) => c.id), preview: old.preview });
    if (!next) {
      this.run.offer = old;
      return false;
    }
    this.emit({ kind: 'checkpoint', snapshot: this.snapshot('choice') });
    this.emit({ kind: 'skillChoice', ...this.choiceInfo(), rerolled: true });
    return true;
  }

  // Atomic star purchase. offerSeq rejects a card from an offer that was already rerolled / closed.
  chooseSkill(id, offerSeq = this.run.offer?.seq) {
    if (this.phase !== PHASE.SKILL_CHOICE) return false;
    const r = buyCard(this.run, offerSeq, id);
    if (!r.ok) {
      this.emit({ kind: 'skillRejected', id, reason: r.reason });
      return false;
    }
    this.run.lastOffer = this.run.offer;
    this.run.offer = null;
    this.emit({ kind: 'skillPicked', id, tier: r.tier, yellow: this.run.yellowStars, red: this.run.redStars, chef: { ...this.run.chef }, params: ladleParams(this.run) });
    this.ladle.configure(ladleParams(this.run)); // Geniş Kepçe changes the real collider right away
    this.emit({ kind: 'checkpoint', snapshot: this.snapshot('continue') }); // the purchase is committed to the save
    this.continueAfterChoice();
    return true;
  }

  // Keep the stars: close the offer without buying.
  skipSkill(offerSeq = this.run.offer?.seq) {
    if (this.phase !== PHASE.SKILL_CHOICE || !skipOffer(this.run, offerSeq)) return false;
    this.run.lastOffer = this.run.offer;
    this.run.offer = null;
    this.emit({ kind: 'skillSkipped' });
    this.emit({ kind: 'checkpoint', snapshot: this.snapshot('continue') });
    this.continueAfterChoice();
    return true;
  }

  // V1.8-C: long waves (boss waves above all) get an optional pick every `every` ladle turns, at most `max` per battle,
  // only while the player holds stars to spend. Never after every turn; never mandatory ("keep stars" closes it).
  midWavePickDue() {
    const m = V18.cards.midWave;
    if (!m || this.finished || (this.run.midPicks || 0) >= m.max) return false;
    if (this.run.yellowStars < m.minYellow) return false;
    return this.run.waveTurn > 0 && this.run.waveTurn % m.every === 0 && living(this.run).length > 0;
  }

  continueAfterChoice() {
    const next = this.run.afterChoice;
    this.run.afterChoice = null;
    if (next === 'turn') return this.enterSwing(false);
    if (next === 'swing') return this.waveGo(true);
    return this.nextWave();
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
    if (this.phase !== PHASE.SKILL_CHOICE || this.run.adRerollUsed || this.rerollAvailable || !this.run.offer || this.run.offer.closed) return false;
    this.run.adRerollUsed = true;
    this.run.rerollUsed = false;
    return this.rerollSkills();
  }

  // Tencereyi Karıştır came from a removed V1.5 ability: never available in V1.8-A (API kept for the scene).
  canShuffle() {
    return false;
  }
  shufflePot() {
    return false;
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
        if (--this.refillSteps <= 0) {
          if (!this.refillWaveStart && this.midWavePickDue()) {
            // V1.8-C: optional extra pick at a safe turn transition (pot settled, enemies acted, nothing in flight)
            this.run.midPicks = (this.run.midPicks || 0) + 1;
            this.run.afterChoice = 'turn';
            if (this.enterSkillChoice('mid')) break;
            this.run.afterChoice = null;
          }
          this.enterSwing(this.refillWaveStart);
        }
        break;
      default:
        break; // presentation phases: pot physics frozen so animation speed never changes outcomes
    }
  }

  // Wave-boundary snapshot (taken on SWING_WAIT entry of a wave's first turn).
  // V1.8-A: also taken when a card offer opens (resume 'choice') and right after a purchase / skip ('continue').
  snapshot(resume = 'swing') {
    return JSON.parse(
      JSON.stringify({
        schema: 1,
        v18: 1,
        resume,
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
