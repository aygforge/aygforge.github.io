// EnemyDirector — dalga spawn'ı, SAĞDAN SOLA tur bazlı hareket, boss davranışları ve temas.
// Hareket yalnızca ENEMY_ACTION fazında, tur başına bir kez çağrılır. Asla sürekli hareket yok.
import { armoredDamage } from './MainUpgrades.js';
import { ENEMIES, FIELD, CHAPTERS, ABILITY_VALUES } from '../data/content.js';
import { findChapter } from '../data/stages.js';
import { resolveReflect } from './CombatResolver.js';
import { LM_EN } from '../lang.js';
import { specialAction, strikesNow } from './EnemyBehaviors.js';

export const BOSS_FREEZE_EVERY = 3; // a boss can be frozen at most once per 3 of its own actions

export function chapterOf(run) {
  return findChapter(run.chapterId) || CHAPTERS[0];
}

// Spawned HP for this chapter's balance (base HP table unchanged; boss HP explicit).
export function scaledHp(chapter, type) {
  const def = ENEMIES[type];
  const b = chapter?.balance;
  if (!b) return def.hp;
  if (def.boss) return b.bossHpByType?.[type] ?? b.bossHp ?? def.hp; // V1 Boss Mutfağı: per boss type
  if (b.hp && b.hp[type] != null) return b.hp[type]; // Alpha 0.3: per-type HP (instead of one blanket multiplier)
  return Math.max(1, Math.round(def.hp * (b.hpScale ?? 1)));
}

// Alpha 0.5A.1: who uses the repeating contact loop (hit -> 1 step back -> 1 step in -> hit …): every enemy that is
// not a boss, plus elite finals (not mini/chapter bosses). Bosses keep their own contact/retreat logic untouched.
export function usesContactLoop(e) {
  const def = ENEMIES[e.type];
  return !e.boss || (!!def.elite && !def.miniBoss);
}

export function enemyDef(e) {
  return ENEMIES[e.type];
}

export function living(run) {
  return run.enemies.filter((e) => !e.dead && !e.escaped);
}

// Steps to the LEFT for the enemy's given move-opportunity index (1-based).
export function stepsFor(e, opp) {
  const def = ENEMIES[e.type];
  if (e.type === 'potato_king' && e.hasted) return 1;
  // Alpha 0.5A: cracked onion / Koca Mantar phase 2 alternate 1,2,1,2… from their next move on
  if (e.altFrom != null) return (opp - e.altFrom) % 2 === 1 ? 1 : 2;
  const mv = e.move || def.move;
  if (Array.isArray(mv)) return mv[(opp - 1) % mv.length]; // V1: data move[] cycle, e.g. [1,2] / [1,1,2]
  switch (mv) { // e.move: chapter balance override (Alpha 0.3), set at spawn
    case 'telegraph3': // V1 Acı Noodle Ejderi: every 3rd move is a telegraphed 2-step dash
      return opp % 3 === 0 ? 2 : 1;
    case 'pepper':
      return opp % 3 === 0 ? 2 : 1;
    case 'odd':
      return opp % 2 === 1 ? 1 : 0;
    default:
      return 1;
  }
}

export function nextSteps(e) {
  return stepsFor(e, e.moveOpp + 1);
}

export function makeEnemy(run, type, x, y) {
  const def = ENEMIES[type];
  const hp = scaledHp(chapterOf(run), type);
  const bal = chapterOf(run).balance;
  const bossShield = def.boss && bal?.bossShieldByType?.[type] != null ? bal.bossShieldByType[type] : def.boss && bal?.bossShield != null ? bal.bossShield : def.shield; // Alpha 0.4 final shield
  const extraShield = !def.boss && run.rules?.shieldAdd ? run.rules.shieldAdd : 0; // V1.5 Phase 05 Sert Kabuk
  const e = {
    id: run.nextEnemyId++,
    type,
    x,
    y,
    hp,
    maxHp: hp,
    shield: (bossShield || 0) + extraShield,
    maxShield: (bossShield || 0) + extraShield,
    moveOpp: 0,
    dead: false,
    escaped: false,
    counted: false,
    boss: !!def.boss,
    guard: false,
    guardWarn: false,
    actionCount: 0,
    summoned: false,
    hasted: false,
    move: chapterOf(run).balance?.move?.[type] || def.move, // movement pattern (chapter override allowed)
    shell: def.shell || 0, // Alpha 0.5A onion shell (separate from shield, never scaled, never regrows)
    maxShell: def.shell || 0,
    altFrom: null, // move index after which the 1,2 pattern starts (shell broken / boss phase 2)
    pulses: 0, // guard / Koca Mantar shield pulses used
    contactState: null, // Alpha 0.5A.1 non-boss contact loop: null | 'retreated' | 'approached' | 'strike'
    bonusStep: 0, // V1: +1 step granted by an ally (garlic/soy/leek), used on the NEXT enemy move only
    phasesDone: [], // V1: boss HP thresholds already fired (each once)
    freezeEvery: def.freezeEvery, // V1 Köri Sultanı: freeze cap changes at 30 %
    frozen: false, // Soğuk Sos: skips its next move once
    lastFrozenAction: null, // bosses: freeze limited to once per BOSS_FREEZE_EVERY actions
    ...(def.attack ? { atk: null, chargeUsed: false, chargeHit: false } : {}), // V1.7 special attack state
    ...(def.boss && bal?.bossPhases ? { phases: bal.bossPhases } : {}), // V1.5 Phase 01.1: story-stage boss phases (data)
  };
  run.enemies.push(e);
  return e;
}

// Free y placement on the right side: rejection sampling with a minimum distance, relaxing if needed.
function pickSpot(run, rng, xMin, xMax, minDist) {
  const others = living(run);
  let best = null;
  let bestD = -1;
  for (let attempt = 0; attempt < 40; attempt++) {
    const x = rng.range(xMin, xMax);
    const y = rng.range(FIELD.spawnYMin, FIELD.spawnYMax);
    let dmin = 9;
    for (const o of others) {
      const dx = (o.x - x) * 0.6; // horizontal distance counts less: bars/sprites overlap vertically
      const dy = o.y - y;
      dmin = Math.min(dmin, Math.hypot(dx, dy));
    }
    if (dmin >= minDist) return { x, y };
    if (dmin > bestD) {
      bestD = dmin;
      best = { x, y };
    }
  }
  return best;
}

// V1.7: a run started before V1.7 (snapshot without encounterV) finishes with the V1.6 wave composition.
export function wavesFor(chapter, run) {
  return chapter.legacyWaves && !(run?.encounterV >= 2) ? chapter.legacyWaves : chapter.waves;
}

export function spawnWave(run, chapter, rng) {
  run.enemies = run.enemies.filter((e) => !e.dead && !e.escaped); // keep the list small
  const spawned = [];
  if (run.wave > chapter.waves.length) {
    // final wave: one boss/elite, or two elites placed apart vertically (Alpha 0.4C)
    const finals = chapter.finals || [chapter.boss];
    const ys = finals.length === 1 ? [0.5] : finals.length === 2 ? [0.32, 0.68] : [0.2, 0.5, 0.8]; // V1: triple elites
    finals.forEach((t, i) => spawned.push(makeEnemy(run, t, (chapter.balance?.bossX ?? 0.86) - i * 0.04, ys[i])));
    return spawned;
  }
  const comp = wavesFor(chapter, run)[run.wave - 1];
  const list = [];
  for (const [type, n] of Object.entries(comp)) for (let i = 0; i < n; i++) list.push(type);
  const staggered = chapter.identity?.spawnStyle === 'staggered';
  for (const [i, type] of rng.shuffle(list).entries()) {
    const b = chapter.balance || FIELD;
    let xMin = b.spawnXMin ?? FIELD.spawnXMin;
    let xMax = b.spawnXMax ?? FIELD.spawnXMax;
    if (staggered) {
      // staggered: groups at three depths (no lanes; y stays free)
      const g = i % 3;
      xMin = Math.min(0.88, xMin + g * 0.08);
      xMax = Math.min(0.9, xMax + g * 0.08);
    }
    const spot = pickSpot(run, rng, xMin, xMax, 0.16);
    spawned.push(makeEnemy(run, type, spot.x, spot.y));
  }
  return spawned;
}

// One enemy action phase. Returns presentation events. Deterministic order (by id).
export const GUARD_RULE = { every: 3, maxPulses: 2, amount: 2, cap: 3, range: 0.26 };

// Shared summon placement (bosses / split): near the source, small y offsets, capped by the active enemy cap.
export function summonNear(run, src, type, count, hp = null) {
  const cap = FIELD.activeEnemyCap - living(run).length;
  const n = Math.max(0, Math.min(count, cap));
  const out = [];
  const offsets = [-0.24, 0.24, 0];
  for (let i = 0; i < n; i++) {
    let y = src.y + offsets[i % 3];
    if (y < 0.12 || y > 0.88) y = src.y - offsets[i % 3] * 1.6;
    y = Math.max(0.1, Math.min(0.9, y));
    const m = makeEnemy(run, type, Math.min(0.93, Math.max(FIELD.contactX + FIELD.step, src.x + 0.03)), y);
    if (hp != null) m.hp = m.maxHp = hp;
    m.summonedBy = src.id;
    out.push({ ...m });
  }
  return out;
}

// V1 boss phases: every threshold once, only while the boss is alive and acting (no event after its death).
function bossPhases(run, e, def, events, phases = def.phases) {
  e.phasesDone ||= [];
  phases.forEach((p, i) => {
    if (e.phasesDone.includes(i) || e.hp > e.maxHp * p.at) return;
    e.phasesDone.push(i);
    const ev = { type: 'bossPhase', id: e.id, kind: p.kind, at: p.at };
    if (p.kind === 'summon') {
      const list = p.types || Array.from({ length: p.count || 1 }, () => p.type); // event bosses: mixed summons
      const minions = list.flatMap((tp) => summonNear(run, e, tp, 1));
      events.push({ type: 'summon', id: e.id, minions, label: p.label || (LM_EN ? `${def.name}: summoned ${minions.length} minions!` : `${def.name}: ${minions.length} yardımcı çağırdı!`) });
    } else if (p.kind === 'shield') {
      e.shield += p.amount;
      e.maxShield = Math.max(e.maxShield, e.shield);
      if (p.speed) e.altFrom = e.moveOpp;
      ev.label = (LM_EN ? `${def.name}: +${p.amount} shield${p.speed ? (LM_EN ? " and sped up" : ' ve hızlandı') : ''}` : `${def.name}: +${p.amount} kalkan${p.speed ? (LM_EN ? " and sped up" : ' ve hızlandı') : ''}`);
    } else if (p.kind === 'shell') {
      e.shell = (e.shell || 0) + p.amount;
      e.maxShell = Math.max(e.maxShell || 0, e.shell);
      ev.label = (LM_EN ? `${def.name}: +${p.amount} shell` : `${def.name}: +${p.amount} kabuk`);
    } else if (p.kind === 'speed') {
      e.altFrom = e.moveOpp;
      ev.label = (LM_EN ? `${def.name} SPED UP!` : `${def.name} HIZLANDI!`);
    } else if (p.kind === 'breakShieldSpeed') {
      e.shield = 0;
      e.altFrom = e.moveOpp;
      ev.label = (LM_EN ? `${def.name}: broke its shield and sped up!` : `${def.name}: kalkanını kırdı, hızlandı!`);
    } else if (p.kind === 'buffAllies') {
      const allies = living(run).filter((o) => o.id !== e.id && !o.boss).sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x) || a.id - b.id).slice(0, 2);
      for (const t of allies.length ? allies : [e]) {
        t.shield += p.amount;
        t.maxShield = Math.max(t.maxShield, t.shield);
        events.push({ type: 'shieldGranted', id: e.id, targetId: t.id, amount: p.amount, shield: t.shield, boss: true });
      }
      ev.label = (LM_EN ? `${def.name}: spice shield` : `${def.name}: baharat kalkanı`);
    } else if (p.kind === 'enrage') {
      // final phase: faster steps and +contact damage (bosses keep their own contact / retreat rules)
      e.altFrom = e.moveOpp;
      e.contactBonus = (e.contactBonus || 0) + (p.contactBonus || 1);
    } else if (p.kind === 'freezeCap') {
      e.freezeEvery = 3; // from now on Soğuk Sos can make it skip at most once per 3 of its actions
      ev.label = (LM_EN ? `${def.name}: freeze resistance` : `${def.name}: buz direnci`);
    }
    if (p.label && p.kind !== 'summon') ev.label = p.label; // data labels (event bosses) override the defaults
    events.push(ev);
  });
}

// V1 support pulses for chapter 4–12 enemies (garlic/soy/leek step buff, spinach heal); one event of each kind per phase.
const SUPPORT_RANGE = 0.26;
function nearestAlly(run, g, pred) {
  return living(run)
    .filter((o) => o.id !== g.id && !o.boss && pred(o) && Math.abs(o.x - g.x) <= SUPPORT_RANGE + 1e-9)
    .sort((a, b) => Math.abs(a.x - g.x) - Math.abs(b.x - g.x) || a.id - b.id)[0];
}
function v1Pulses(run, actors, events) {
  let stepDone = false;
  let healDone = false;
  for (const g of actors) {
    if (g.dead || g.escaped) continue;
    const def = ENEMIES[g.type];
    if (def.stepPulse && g.actionCount % def.stepPulse.every === 0 && (g.stepPulses || 0) < def.stepPulse.max) {
      g.stepPulses = (g.stepPulses || 0) + 1;
      if (stepDone) continue;
      const t = nearestAlly(run, g, (o) => !ENEMIES[o.type].stepPulse && !o.bonusStep);
      if (!t) continue;
      t.bonusStep = 1;
      stepDone = true;
      events.push({ type: 'stepBuff', id: g.id, targetId: t.id });
    }
    if (def.healPulse && g.actionCount % def.healPulse.every === 0 && (g.healPulses || 0) < def.healPulse.max) {
      g.healPulses = (g.healPulses || 0) + 1;
      if (healDone) continue;
      const t = nearestAlly(run, g, (o) => o.hp < o.maxHp);
      if (!t) continue;
      t.hp = Math.min(t.maxHp, t.hp + def.healPulse.amount);
      healDone = true;
      events.push({ type: 'healAlly', id: g.id, targetId: t.id, hp: t.hp });
    }
  }
}

// Koca Mantar (L30): first time at <= 50 % HP -> once, 2 mushrooms (6 HP, recipe mushroom) + phase 2 (1,2 moves).
function giantMushroomPhase(run, e, def, events) {
  if (e.summoned || e.hp > e.maxHp * def.phaseAt) return;
  e.summoned = true;
  e.altFrom = e.moveOpp; // the new pattern begins with this action's move
  const cap = FIELD.activeEnemyCap - living(run).length;
  const n = Math.max(0, Math.min(def.summonCount, cap));
  const minions = [];
  const offsets = [-0.24, 0.24];
  for (let i = 0; i < n; i++) {
    let y = e.y + offsets[i];
    if (y < 0.12 || y > 0.88) y = e.y - offsets[i] * 1.6;
    y = Math.max(0.1, Math.min(0.9, y));
    const m = makeEnemy(run, 'mushroom', Math.min(0.93, e.x + 0.03), y);
    m.hp = m.maxHp = def.summonHp;
    m.summonedBy = e.id;
    minions.push({ ...m });
  }
  events.push({ type: 'phase', id: e.id });
  events.push({ type: 'summon', id: e.id, minions, label: (LM_EN ? "Giant Mushroom summoned two mushrooms!" : 'Koca Mantar iki mantar çağırdı!') });
}

// Support pulses happen after every move of the phase (before contact). At most ONE guard shield event per phase.
function supportPulses(run, actors, events) {
  let granted = false;
  for (const g of actors) {
    if (g.dead || g.escaped) continue;
    const def = ENEMIES[g.type];
    if (def.guardPulse && g.actionCount % GUARD_RULE.every === 0 && g.pulses < GUARD_RULE.maxPulses) {
      g.pulses++; // a pulse with no target (or blocked by this phase's event) is lost, never made up
      if (granted) continue;
      const t = living(run)
        .filter((o) => o.id !== g.id && !ENEMIES[o.type].guardPulse && o.shield < GUARD_RULE.cap && Math.abs(o.x - g.x) <= GUARD_RULE.range + 1e-9)
        .sort((a, b) => Math.abs(a.x - g.x) - Math.abs(b.x - g.x) || a.id - b.id)[0];
      if (!t) continue;
      const amount = Math.min(GUARD_RULE.cap, t.shield + GUARD_RULE.amount) - t.shield;
      t.shield += amount;
      t.maxShield = Math.max(t.maxShield, t.shield);
      granted = true;
      events.push({ type: 'shieldGranted', id: g.id, targetId: t.id, amount, shield: t.shield });
    }
    if (g.type === 'giant_mushroom' && g.actionCount % def.pulseEvery === 0 && g.pulses < def.maxPulses) {
      g.pulses++;
      const m = living(run)
        .filter((o) => o.summonedBy === g.id && o.shield < 3)
        .sort((a, b) => Math.hypot(a.x - g.x, a.y - g.y) - Math.hypot(b.x - g.x, b.y - g.y) || a.id - b.id)[0];
      const t = m || (g.shield < 4 ? g : null);
      if (!t) continue;
      const amount = m ? Math.min(3, m.shield + 2) - m.shield : 1;
      t.shield += amount;
      t.maxShield = Math.max(t.maxShield, t.shield);
      events.push({ type: 'shieldGranted', id: g.id, targetId: t.id, amount, shield: t.shield, boss: true });
    }
  }
}

export function enemyAction(run, rng) {
  const events = [];
  const actors = living(run).sort((a, b) => a.id - b.id);
  for (const e of actors) {
    if (e.dead || e.escaped) continue;
    const def = ENEMIES[e.type];
    let skipMove = false;
    if (def.guardPulse || def.stepPulse || def.healPulse) e.actionCount++; // own actions (frozen ones included) drive pulses
    if (def.phases?.length) {
      e.actionCount++;
      bossPhases(run, e, def, events);
    } else if (e.phases?.length) bossPhases(run, e, def, events, e.phases); // V1.5 Phase 01.1: stage-level phases (Menemen L10 boss)
    if (def.shieldRefresh && !e.refreshed && e.shield === 0 && (e.maxShield || 0) > 0) {
      e.refreshed = true; // Havuç: refreshes its OWN broken shield once
      e.shield = def.shieldRefresh;
      events.push({ type: 'shieldGranted', id: e.id, targetId: e.id, amount: def.shieldRefresh, shield: e.shield });
    }
    if (e.type === 'giant_mushroom') {
      e.actionCount++;
      giantMushroomPhase(run, e, def, events);
    }
    if (e.type === 'giant_tomato') {
      e.actionCount++;
      if (!e.summoned && e.hp <= def.hp * def.summonAt) {
        e.summoned = true;
        skipMove = true; // the summon IS this turn's action
        const cap = FIELD.activeEnemyCap - living(run).length;
        const n = Math.max(0, Math.min(def.summonCount, cap));
        const minions = [];
        const offsets = [-0.27, 0.27];
        for (let i = 0; i < n; i++) {
          let y = e.y + offsets[i];
          if (y < 0.12 || y > 0.88) y = e.y - offsets[i] * 1.6;
          y = Math.max(0.1, Math.min(0.9, y));
          const m = makeEnemy(run, 'tomato_minion', Math.min(0.93, e.x + 0.03), y);
          minions.push({ ...m });
        }
        events.push({ type: 'summon', id: e.id, minions });
      }
      if (e.actionCount % def.guardEvery === def.guardEvery - 1) {
        e.guardWarn = true;
        events.push({ type: 'guardWarn', id: e.id });
      } else if (e.actionCount % def.guardEvery === 0) {
        e.guardWarn = false;
        e.guard = true;
        events.push({ type: 'guardUp', id: e.id });
      }
    }
    if (e.type === 'potato_king' && !e.hasted && e.hp <= def.hp * def.hasteAt) {
      e.hasted = true;
      events.push({ type: 'haste', id: e.id });
    }
    if (e.frozen) {
      // Soğuk Sos: this move opportunity is skipped once (specials above still happen)
      e.frozen = false;
      events.push({ type: 'frozenSkip', id: e.id });
      continue;
    }
    e.moveOpp++;
    if (skipMove) continue;
    // V1.7 ranged / flying / charger: explicit attack states (EnemyBehaviors); damage only in CONTACT_RESOLVE
    if (def.attack && specialAction(run, e, events, stepsFor)) continue;
    // contact loop (frozen enemies never reach here, so a pending approach/strike simply waits)
    if (e.contactState) e.bonusStep = 0; // the loop's own 1-step rhythm is never sped up
    if (e.contactState === 'retreated') {
      const fromX = e.x;
      e.x = +(e.x - FIELD.step).toFixed(4); // exactly one step back in
      e.contactState = e.x <= FIELD.contactX + 1e-6 ? 'approached' : null;
      events.push({ type: 'move', id: e.id, fromX, toX: e.x, steps: 1, approach: true });
      continue;
    }
    if (e.contactState === 'approached') {
      if (e.x <= FIELD.contactX + 1e-6) {
        e.contactState = 'strike'; // holds at the chef; strikes in this action's contact phase
        events.push({ type: 'rest', id: e.id, strike: true });
        continue;
      }
      e.contactState = null; // pushed away (knockback): walk normally again
    }
    let steps = stepsFor(e, e.moveOpp);
    if (e.bonusStep) {
      steps += e.bonusStep; // ally buff: one extra step on this move only
      e.bonusStep = 0;
    }
    if (def.telegraph && stepsFor(e, e.moveOpp + 1) >= 2) events.push({ type: 'telegraph', id: e.id });
    if (steps > 0) {
      const fromX = e.x;
      e.x = +(e.x - steps * FIELD.step).toFixed(4); // always to the LEFT
      events.push({ type: 'move', id: e.id, fromX, toX: e.x, steps });
    } else {
      events.push({ type: 'rest', id: e.id });
    }
  }
  supportPulses(run, actors, events);
  v1Pulses(run, actors, events);
  return events;
}

// Damage to the chef: salt shield charge (-1) -> starting shield points -> HP. Shield-prevented damage is not HP loss.
export function damageChef(run, amount) {
  // V1.5 Phase 05 mode damage multiplier (e.g. ×1.15): the fractional part is carried exactly, no randomness
  const dm = run.rules?.dmgMult;
  if (dm > 1 && amount > 0) {
    run.counters.dmgFrac = (run.counters.dmgFrac || 0) + amount * (dm - 1);
    const extra = Math.floor(run.counters.dmgFrac + 1e-9);
    run.counters.dmgFrac -= extra;
    amount += extra;
  }
  const armor = armoredDamage(run, amount); // V1.5 main Armor (deterministic absorb meter), before salt/shield
  let dmg = armor.dmg;
  let salt = 0;
  let shield = 0;
  const ab = run.abilities || {};
  const AV = ABILITY_VALUES;
  const procs = (id) => run.stats.procs && (run.stats.procs[id] = (run.stats.procs[id] || 0) + 1);
  let reduced = 0;
  // Yıkılmaz Şef: a single contact deals at most 2
  if (ab.unbreakable_chef && dmg > 2) {
    reduced += dmg - 2;
    dmg = 2;
    procs('unbreakable_chef');
  }
  // Sağlam Duruş: every Nth contact hit taken -1
  if (ab.steady_stance && dmg > 0) {
    run.counters.stance = (run.counters.stance || 0) + 1;
    if (run.counters.stance >= AV.steady_stance[ab.steady_stance - 1]) {
      run.counters.stance = 0;
      dmg -= 1;
      reduced += 1;
      procs('steady_stance');
    }
  }
  // Son Direniş: at low HP contact -1 (limited uses per wave)
  if (ab.last_stand && dmg > 0) {
    const ls = AV.last_stand[ab.last_stand - 1];
    if (run.chef.hp <= ls.hp && (run.counters.lastStandUses || 0) < ls.uses) {
      run.counters.lastStandUses = (run.counters.lastStandUses || 0) + 1;
      dmg -= 1;
      reduced += 1;
      procs('last_stand');
    }
  }
  if (dmg > 0 && run.chef.saltCharges > 0) {
    run.chef.saltCharges--;
    salt = 1;
    dmg -= 1;
    if (run.stats.procs) run.stats.procs.salt_shield = (run.stats.procs.salt_shield || 0) + 1;
  }
  if (dmg > 0 && run.chef.shield > 0) {
    shield = Math.min(run.chef.shield, dmg);
    run.chef.shield -= shield;
    dmg -= shield;
  }
  let hpLoss = Math.min(run.chef.hp, dmg);
  let secondChance = false;
  // İkinci Şans: once per BATTLE (a rewarded revive does not refill it)
  if (ab.second_chance && !run.secondChanceUsed && hpLoss > 0 && run.chef.hp - hpLoss <= 0) {
    run.secondChanceUsed = true;
    secondChance = true;
    const keep = Math.min(run.chef.maxHp, AV.second_chance[ab.second_chance - 1]);
    hpLoss = Math.max(0, run.chef.hp - keep);
    run.chef.hp = keep + hpLoss; // set below
    procs('second_chance');
  }
  run.chef.hp -= hpLoss;
  run.stats.hpLost += hpLoss;
  if (armor.absorbed) run.stats.armorAbsorbed = (run.stats.armorAbsorbed || 0) + armor.absorbed;
  return { salt, shield, hpLoss, armor: armor.absorbed, reduced, secondChance };
}

export function resolveContacts(run, chapter = chapterOf(run)) {
  const events = [];
  // loop enemies only strike when walking in (state null) or on their 'strike' action — never right after an approach
  // V1.7: ranged shots and flying dives that fire this turn join the same id-ordered list (one hit each)
  const touching = living(run)
    .filter((e) => strikesNow(e) || (e.x <= FIELD.contactX + 1e-6 && (!usesContactLoop(e) || e.contactState == null || e.contactState === 'strike')))
    .sort((a, b) => a.id - b.id);
  const spikes = run.abilities.spiked_apron ? ABILITY_VALUES.spiked_apron[run.abilities.spiked_apron - 1] + (run.abilities.unbreakable_chef ? 1 : 0) : 0;
  let lost = 0;
  for (const e of touching) {
    if (run.chef.hp <= 0) break;
    const def = ENEMIES[e.type];
    if (strikesNow(e)) {
      // V1.7 ranged shot / flying dive: consumed BEFORE the damage so it can never be executed twice
      const kind = e.atk === 'fire' ? 'shot' : 'dive';
      e.atk = 'rest';
      const dmg = (def.attack.damage ?? 1) + (e.contactBonus || 0);
      const r = damageChef(run, dmg);
      lost += r.hpLoss;
      events.push({ type: 'contact', id: e.id, damage: dmg, ...r, boss: false, attack: kind, projectile: def.attack.projectile || null, homeX: e.x });
      if (run.chef.hp <= 0) break;
      if (kind === 'dive' && spikes > 0) {
        // Dikenli Önlük works on the physical dive, never on a projectile
        const rr = resolveReflect(run, chapter, e, spikes);
        events.push(...rr.events);
        if (rr.victory) {
          events.push({ type: 'victory' });
          return events;
        }
      }
      continue;
    }
    const dmg = def.contactDamage + (e.contactBonus || 0);
    const r = damageChef(run, dmg);
    lost += r.hpLoss;
    const ev = { type: 'contact', id: e.id, damage: dmg, ...r, boss: !!e.boss };
    if (e.chargeHit) {
      ev.attack = 'charge'; // V1.7 charger: the charge hit is a normal (physical) contact
      e.chargeHit = false;
    }
    events.push(ev);
    if (run.chef.hp <= 0) break;
    if (spikes > 0) {
      // Dikenli Önlük: the reflect goes through the combat authority (single kill / recipe path)
      const rr = resolveReflect(run, chapter, e, spikes);
      events.push(...rr.events);
      if (rr.victory) {
        events.push({ type: 'victory' });
        return events; // boss died on the spikes: nothing else happens this turn
      }
      if (e.dead) continue; // cooked in the pan (counted once)
    }
    if (usesContactLoop(e)) {
      // Alpha 0.5A.1: one hit, one step back; it stays alive/targetable with HP, shield, shell and speed kept
      e.x = +(e.x + FIELD.step).toFixed(4);
      e.contactState = 'retreated';
      ev.retreatX = e.x;
      ev.loop = true;
    } else {
      e.x = def.retreatX; // boss: safe retreat, one contact per turn (unchanged)
      ev.retreatX = e.x;
    }
  }
  // Karşı Saldırı: lost HP this turn -> bonus oils next volley (once per turn)
  if (lost > 0 && run.chef.hp > 0 && run.abilities.counter_attack) {
    const l = run.abilities.counter_attack;
    run.pending.counter = ABILITY_VALUES.counter_attack[l - 1];
    run.pending.counterDmg = ABILITY_VALUES.counter_attack_dmg[l - 1];
    events.push({ type: 'bonusReady', source: 'counter_attack' });
  }
  // V1.7: nothing stays pending after the chef went down (a revive never replays a shot / dive / charge)
  for (const e of run.enemies) {
    if (e.atk === 'fire' || e.atk === 'dive') e.atk = 'rest';
    if (e.chargeHit) e.chargeHit = false;
  }
  if (run.chef.hp <= 0) events.push({ type: 'chefDown' });
  return events;
}
