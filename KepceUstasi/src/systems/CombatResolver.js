// CombatResolver — mermi kuyruğu, hedef seçimi, hasar, kalkan, ölüm/tava ve alan etkileri.
// TEK hasar/ölüm otoritesi: atışlar, alan etkileri ve yansıtma hasarı hep buradan geçer.
// Sonuçlar burada BİR KEZ hesaplanır; sahne yalnızca olay listesini oynatır.
//
// V1.8-A: eski koşu içi yetenek sistemi (48 yetenek, 12 evrim, kategori setleri) ve onun bütün savaş etkileri
// KALDIRILDI. Kalan kaynaklar: kalıcı gelişimler/ekipman (silah, ustalık, kritik, tava), düşman özellikleri,
// mermi türleri (normal / büyük / patlayıcı / buzlu) ve V1.8 pilot yetenekleri (SkillsV18).
// Hasar 2 ondalık hassasiyetle (src/core/fixed.js, yüzdelik tam sayı) hesaplanır; küçük hasar 1'e zorlanmaz,
// pozitif hasar 0'a düşmez.
//
// Atış modeli: her merminin { id, source, isBonus, parentShotId, canProc } alanları vardır.
//  - Gerçek mermi (tencereden fiziksel olarak yakalanan topçuk ya da onun Çifte Güç kopyası): canProc=true.
//  - Bonus mermi (tava ustalığı, ekipman, güvence damlası): canProc=false → hiçbir şey tetiklemez.
//  - Alan hasarı (patlama, Saldırı Gücü Özel) asla yeni bir alan hasarı / patlama tetiklemez (zincir yok).
import { boostedDamage } from './MainUpgrades.js';
import { ENEMIES, FIELD, OILS, AREA_RADIUS, CHAPTERS } from '../data/content.js';
import { V18 } from '../data/v18/balance_v18.js';
import { AB18_BY_ID } from '../data/v18/abilities_v18.js';
import { attackMult, hasSpecial } from './SkillsV18.js';
import { findChapter } from '../data/stages.js';
import { weaponEffect, panEvery } from './Equipment.js';
import { living, nextSteps, BOSS_FREEZE_EVERY, summonNear } from './EnemyDirector.js';
import { addRecipe } from './RecipeTracker.js';
import { attackOf, attackReady } from './EnemyBehaviors.js';
import { Rng } from '../core/rng.js';
import { toC, fromC, q, qpos, add } from '../core/fixed.js';

export function proc(run, id) {
  if (!run.stats.procs) run.stats.procs = {};
  run.stats.procs[id] = (run.stats.procs[id] || 0) + 1;
}

// 1 = can really hurt the chef in the NEXT enemy phase: contact (walk-in), V1.7 ranged shot ready, flying dive
// ready, charger charge ready. A ranged / flying enemy waiting at its stop line is never a contact threat.
export function threatScore(e) {
  const a = attackOf(e);
  if (a) {
    if (attackReady(e)) return 1;
    if (a.kind !== 'charger' || (!e.chargeUsed && !e.contactState)) return 0; // charger before its charge: prep first
  }
  return e.x - nextSteps(e) * FIELD.step <= FIELD.contactX + 1e-6 ? 1 : 0;
}

function speedOf(e) {
  if (e.type === 'potato_king' && e.hasted) return 1;
  if (e.frozen) return 0; // a frozen enemy will not move next phase
  if (e.move === 'pepper' || e.altFrom != null) return 2; // 0.5A: cracked onion / Koca Mantar phase 2
  const mv = e.move || ENEMIES[e.type].move;
  if (Array.isArray(mv)) return Math.max(...mv) >= 2 ? 2 : 1;

  return ENEMIES[e.type].speed;
}

// Priority: (1) contact threat next move (2) speed (3) closer to the left (4) lower remaining HP (5) spawn id.
export function selectTarget(run) {
  const alive = living(run);
  if (!alive.length) return null;
  alive.sort(
    (a, b) =>
      (b.frozen ? 0 : threatScore(b)) - (a.frozen ? 0 : threatScore(a)) ||
      (ENEMIES[b.type].taunt ? 1 : 0) - (ENEMIES[a.type].taunt ? 1 : 0) || // V1 Lavaş: preferred among equal threats
      speedOf(b) - speedOf(a) ||
      a.x - b.x ||
      a.hp + a.shield + (a.shell || 0) - (b.hp + b.shield + (b.shell || 0)) ||
      a.id - b.id,
  );
  return alive[0];
}

function nearestLiving(run, from, n, radius, excludeIds = []) {
  const alive = living(run).filter((e) => e.id !== from.id && !excludeIds.includes(e.id));
  alive.sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y) || a.id - b.id);
  if (radius != null) {
    const within = alive.filter((e) => Math.hypot(e.x - from.x, e.y - from.y) <= radius);
    if (within.length) return within.slice(0, n);
  }
  return alive.slice(0, n);
}

// Enemy "behind" the target (further right, i.e. further from the chef), closest in lane-free y.
export function behindTarget(run, target) {
  const cands = living(run).filter((e) => e.id !== target.id && e.x > target.x + 1e-6);
  cands.sort((a, b) => Math.abs(a.y - target.y) - Math.abs(b.y - target.y) || a.x - b.x || a.id - b.id);
  return cands[0] || null;
}

// Enemies strictly inside a radius around a point (nearest first, id tiebreak). Never falls back to far enemies.
export function withinRadius(run, from, n, radius, excludeIds = []) {
  return living(run)
    .filter((e) => e.id !== from.id && !excludeIds.includes(e.id) && Math.hypot(e.x - from.x, e.y - from.y) <= radius + 1e-9)
    .sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y) || a.id - b.id)
    .slice(0, n);
}

// Applies damage to an enemy: guard (absorbs up to 1) -> shield -> shell (Alpha 0.5A onion) -> HP. HP never negative.
// V1.8-A: every step works in integer hundredths (2-decimal precision), so 0.1 + 0.2 damage is exactly 0.3.
// Shell break only flags the enemy: its faster 1,2 pattern starts at its NEXT move (EnemyDirector.stepsFor).
export function applyDamage(e, amount) {
  let d = Math.max(0, toC(amount));
  let guarded = 0;
  if (e.guard && d > 0) {
    e.guard = false;
    guarded = 1;
    d -= Math.min(d, 100);
  }
  const sh = toC(e.shield || 0);
  const sd = Math.min(sh, d);
  e.shield = fromC(sh - sd);
  d -= sd;
  let shellC = 0;
  let cracked = false;
  if (e.shell > 0 && d > 0) {
    const layer = ENEMIES[e.type]?.shellLayer; // V1 Kat Yufka: one layer per hit, the layer absorbs the rest
    const cur = toC(e.shell);
    shellC = Math.min(cur, d, layer ? toC(layer) : Infinity);
    e.shell = fromC(cur - shellC);
    d = layer && e.shell > 0 ? 0 : d - shellC; // otherwise the rest overflows into HP
    if (e.shell === 0) {
      cracked = true;
      if (ENEMIES[e.type]?.crackSpeed && e.altFrom == null) e.altFrom = e.moveOpp;
    }
  }
  const hp = toC(e.hp);
  const hd = Math.min(hp, d);
  e.hp = fromC(hp - hd);
  // Elit Şapka (L25): once, after surviving a hit at <= 50 % HP: +2 shield (cap 4)
  let halfShield = 0;
  const hs = ENEMIES[e.type]?.halfHpShield;
  if (hs && e.hp > 0 && !e.halfShieldUsed && e.hp <= e.maxHp * 0.5) {
    e.halfShieldUsed = true;
    halfShield = Math.max(0, q(Math.min(hs.cap, e.shield + hs.gain) - e.shield));
    e.shield = q(e.shield + halfShield);
    e.maxShield = Math.max(e.maxShield || 0, e.shield);
  }
  return { guarded, shieldDmg: fromC(sd), shellDmg: fromC(shellC), cracked, halfShield, hpDmg: fromC(hd), shieldBroken: sd > 0 && e.shield === 0 };
}

const dealt = (r) => add(add(r.hpDmg, r.shieldDmg), r.shellDmg);

// Deterministic crit roll from a dedicated RNG stream stored in the run (snapshot-safe).
function rollCrit(run, chance) {
  const r = new Rng(1);
  r.state = run.critRng >>> 0 || 1;
  const hit = r.next() < chance;
  run.critRng = r.state;
  return hit;
}

function chapterFor(run, chapter) {
  return chapter || findChapter(run.chapterId) || CHAPTERS[0];
}

// Shared death path: an enemy dies exactly once; the recipe counts exactly once (countedForRecipe).
export function killEnemy(run, chapter, e, cause, ctx) {
  if (e.dead) return;
  e.dead = true;
  run.stats.kills++;
  run.turnKills = (run.turnKills || 0) + 1;
  run.counters.panKills++;
  run.counters.eqPanKills = (run.counters.eqPanKills || 0) + 1; // Tava equipment (unique kills only: killEnemy runs once per enemy)
  const def = ENEMIES[e.type];
  const ks = run.stats;
  if (ks.killsByType) ks.killsByType[e.type] = (ks.killsByType[e.type] || 0) + 1;
  if (run.seasonal && !def.eventEnemy && !e.boss && ks.hattedKills != null) ks.hattedKills++;
  if (def.santa) ks.santaKilled = true;
  let counted = false;
  if (!e.counted) {
    e.counted = true;
    counted = def.recipe ? addRecipe(run, chapterFor(run, chapter), def.recipe) : false;
  }
  ctx.events.push({ type: 'kill', id: e.id, enemyType: e.type, recipeKey: def.recipe, counted, cause, recipe: { ...run.recipe } });
  if (def.gift && !e.giftDone) {
    // Surprise Box: opens once. Gives a gift snowflake (capped per run, paid only on victory) or, after the cap,
    // releases one small enemy. Bounded either way: no endless spawn, no farm.
    e.giftDone = true;
    const ch = chapterFor(run, chapter);
    run.eventLoot ||= { snowflakes: 0, gifts: 0 };
    run.eventLoot.gifts++;
    if (run.eventLoot.snowflakes < (ch.giftSnowflakeMax ?? 3)) {
      run.eventLoot.snowflakes++;
      ctx.events.push({ type: 'giftOpen', id: e.id, loot: 'snowflake', x: e.x, y: e.y });
    } else {
      const minions = summonNear(run, e, def.gift.spawn, 1);
      ctx.events.push({ type: 'giftOpen', id: e.id, loot: 'enemy', minions, x: e.x, y: e.y });
    }
  }
  if (def.split && !e.splitDone) {
    // V1 Spiral: splits ONCE into up to 2 small 2-HP spirals (they never split, recipe value 0)
    e.splitDone = true;
    const minions = summonNear(run, e, `${e.type.startsWith('final_') ? 'spiral' : e.type}_mini`, def.split.count, def.split.hp);
    if (minions.length) ctx.events.push({ type: 'split', id: e.id, minions });
  }
  if (e.boss) {
    // victory only when EVERY final (boss/elite) of the level is down (Alpha 0.4C dual elites)
    // (V1 Boss Mutfağı: bosses of the earlier waves never end the run — only the final wave can)
    const ch = chapterFor(run, chapter);
    const finalWave = !ch.bossRush || run.wave > ch.waves.length;
    if (finalWave && !run.enemies.some((x) => x.boss && !x.dead && !x.escaped)) ctx.victory = true;
    return;
  }
  if (!ctx.chains) return; // reflect kills do not start pan chains
  const from = { id: e.id, x: e.x, y: e.y };
  // Tava ekipman ustalığı: every Nth unique kill -> area damage nearby (its kills never re-trigger it this kill)
  const pa = run.perm.panArea;
  if (pa && cause !== 'eq_pan_area') {
    run.counters.eqArea = (run.counters.eqArea || 0) + 1;
    if (run.counters.eqArea >= pa.every) {
      run.counters.eqArea = 0;
      ctx.pending.push({ kind: 'eq_pan_area', from, dmg: pa.dmg });
    }
  }
}

function makeCtx(run, chains) {
  return { events: [], victory: false, pending: [], chains, hpDamage: 0, curReal: false };
}

// V1.8-A: no in-battle status effects exist any more (burn / poison came only from the removed abilities).
// Kept as the enemy-phase hook (V1.8-B statuses plug in here); any leftover status field is cleared.
export function resolveStatusTicks(run) {
  run.turnKills = 0;
  run.turnSecondary = 0;
  for (const e of run.enemies || []) {
    if (e.burn) e.burn = 0;
    if (e.poison) e.poison = 0;
  }
  return { events: [], victory: false };
}

// A secondary damage event (explosion, area). Capped per turn; overflow is counted and reported.
// Secondary hits NEVER start another explosion / area hit (no chains).
function secondaryHit(run, chapter, ctx, source, from, target, dmg, extra = {}) {
  if (run.turnSecondary >= V18.limits.secondaryPerTurn) {
    run.stats.cappedEvents = (run.stats.cappedEvents || 0) + 1;
    ctx.capped = (ctx.capped || 0) + 1;
    return false;
  }
  run.turnSecondary++;
  const r = applyDamage(target, dmg);
  ctx.hpDamage = add(ctx.hpDamage, r.hpDmg);
  run.stats.damageDealt = add(run.stats.damageDealt, dealt(r));
  ctx.events.push({ type: 'area', source, fromId: from.id, fromX: from.x, fromY: from.y, targetId: target.id, damage: dmg, ...r, hp: target.hp, shield: target.shield, ...extra });
  if (target.hp <= 0) killEnemy(run, chapter, target, source, ctx);
  proc(run, extra.owner || source);
  return true;
}

function drainPending(run, chapter, ctx) {
  while (ctx.pending.length && !ctx.victory) {
    const fx = ctx.pending.shift();
    if (fx.kind === 'eq_pan_area') {
      for (const t of nearestLiving(run, fx.from, 2, AREA_RADIUS)) if (!ctx.victory) secondaryHit(run, chapter, ctx, 'eq_pan_area', fx.from, t, fx.dmg);
    }
  }
}

// Area burst around a hit point (Explosive Oil, Attack Damage Special). Strict radius, bounded targets.
function areaBurst(run, chapter, ctx, source, from, dmg, radius, maxTargets, shotId) {
  if (!(dmg > 0)) return;
  for (const t of withinRadius(run, from, maxTargets, radius)) {
    if (ctx.victory) break;
    if (!secondaryHit(run, chapter, ctx, source, from, t, dmg, { shotId })) break;
  }
}

/**
 * Resolve a full volley.
 * shots: [{ oil:'normal'|'big'|'bomb'|'cold', isBonus, source, canProc?, parentShotId?, copy? }]
 * Returns { events, victory, realFired }.
 */
export function resolveVolley(run, chapter, shots) {
  const ctx = makeCtx(run, true);
  const events = ctx.events;
  let nextId = 1;
  const queue = shots.map((s) => ({ canProc: !s.isBonus, parentShotId: null, ...s, id: nextId++ }));
  run.turnKills = 0;
  run.turnSecondary = 0;
  const adSpecial = hasSpecial(run, 'attack_damage') ? AB18_BY_ID.attack_damage.special : null;

  for (let i = 0; i < queue.length && !ctx.victory; i++) {
    const shot = queue[i];
    const target = selectTarget(run);
    if (!target) {
      events.push({ type: 'fizzle', remaining: queue.length - i });
      break;
    }
    const real = !!shot.canProc;
    ctx.curReal = real;
    let dmg = (OILS[shot.oil]?.damage ?? 1) + (shot.bonusDmg || 0);
    const bonusParts = [];
    if (shot.oil === 'normal' && real) {
      run.stats.normalShots++;
      if (run.perm.weaponBase) {
        dmg += run.perm.weaponBase; // V1 Epic/Legendary weapon + enhancement: real base damage
        bonusParts.push('eq_base');
      }
      const wpn = weaponEffect(run.perm.equip); // Yağ Silahı (own counter)
      if (wpn) {
        run.counters.weaponShot = (run.counters.weaponShot || 0) + 1;
        if (run.counters.weaponShot >= wpn.every) {
          run.counters.weaponShot = 0;
          dmg += wpn.bonus;
          bonusParts.push('eq_weapon');
        }
      }
      const m = run.perm.mastery; // permanent Atış Ustalığı (separate counter)
      if (m) {
        run.counters.permShot++;
        if (run.counters.permShot >= m.every) {
          run.counters.permShot = 0;
          dmg += m.bonus;
          bonusParts.push('mastery');
        }
      }
    }
    let crit = false;
    const critChance = run.perm.eqCrit || 0; // equipment weapon mastery
    if (real && critChance > 0 && rollCrit(run, critChance)) {
      crit = true;
      dmg = dmg * 2 + (run.perm.eqCritDmg || 0);
      run.stats.crits = (run.stats.crits || 0) + 1;
      proc(run, 'eq_weapon_mastery');
    }
    // V1.8 pilot abilities (Attack Damage, Power Duo, Health Boost Special) multiply ALL attack damage
    const mult = attackMult(run);
    if (mult !== 1) bonusParts.push('ab18_attack');
    dmg = Math.min(V18.limits.shotDamageMax, boostedDamage(run, qpos(dmg * mult))); // V1.5 main Damage; numeric safety limit
    const mainDmg = dmg; // area effects use the shot's main damage (before the target's own hit reductions)
    const tdef = ENEMIES[target.type];
    let reduced = 0;
    if (real && tdef.firstHitGuard && !target.firstGuardUsed) {
      target.firstGuardUsed = true; // V1 Sırlı Domates: the first real direct hit loses 1
      reduced = Math.min(1, dmg);
      dmg = q(dmg - reduced);
    }
    if (real && tdef.thirdHitReduce) {
      target.realHits = (target.realHits || 0) + 1; // V1 Baharat: every 3rd real hit -1 (min 0)
      if (target.realHits % 3 === 0) {
        const cut = Math.min(1, dmg);
        reduced = q(reduced + cut);
        dmg = q(dmg - cut);
      }
    }
    const r = applyDamage(target, dmg);
    if (reduced) r.reduced = reduced;
    ctx.hpDamage = add(ctx.hpDamage, r.hpDmg);
    run.stats.shots++;
    run.stats.damageDealt = add(run.stats.damageDealt, dealt(r));
    events.push({
      type: 'shot', index: i, shotId: shot.id, parentShotId: shot.parentShotId, oil: shot.oil, isBonus: !!shot.isBonus, copy: !!shot.copy,
      canProc: real, source: shot.source, targetId: target.id, damage: dmg, crit, bonusParts, ...r, hp: target.hp, shield: target.shield,
    });
    const at = { id: target.id, x: target.x, y: target.y };
    if (target.hp <= 0) killEnemy(run, chapter, target, 'shot', ctx);
    if (ctx.victory) break;

    if (real) {
      // Buzlu Yağ: freeze the hit enemy for one action (boss: at most once per its own freeze window)
      if (shot.oil === 'cold' && !target.dead) {
        const every = target.freezeEvery ?? BOSS_FREEZE_EVERY; // V1 Köri Sultanı: 1 before 30 %, 3 after
        const okBoss = !target.boss || target.lastFrozenAction == null || target.actionCount - target.lastFrozenAction >= every;
        if (okBoss && !target.frozen) {
          target.frozen = true;
          if (target.boss) target.lastFrozenAction = target.actionCount;
          events.push({ type: 'freeze', id: target.id, boss: !!target.boss });
          proc(run, 'cold_ammo');
        } else if (!okBoss) {
          events.push({ type: 'freezeResisted', id: target.id });
        }
      }
      // Patlayıcı Yağ: area damage = aoeRatio × the main damage, around the hit point (field coordinates)
      if (shot.oil === 'bomb') {
        const b = V18.ammo.bomb;
        run.stats.bombs = (run.stats.bombs || 0) + 1;
        events.push({ type: 'explosion', x: at.x, y: at.y, shotId: shot.id, source: 'bomb' });
        areaBurst(run, chapter, ctx, 'bomb', at, qpos(mainDmg * b.aoeRatio), b.aoeRadius, b.aoeMaxTargets, shot.id);
        proc(run, 'bomb_ammo');
      }
      // Saldırı Gücü Özel: every ammo hit splashes aoeRatio × the main damage nearby
      if (adSpecial && !ctx.victory) {
        events.push({ type: 'splash', x: at.x, y: at.y, shotId: shot.id, source: 'attack_damage' });
        areaBurst(run, chapter, ctx, 'attack_damage', at, qpos(mainDmg * adSpecial.aoeRatio), AREA_RADIUS, 4, shot.id);
      }
    }
    drainPending(run, chapter, ctx);
    if (ctx.victory) break;
  }
  ctx.curReal = false;

  if (!ctx.victory) {
    const every = run.perm.pan;
    if (every && run.counters.panKills >= every) {
      run.counters.panKills -= every; // max one award per turn
      run.pending.mastery += 1;
      events.push({ type: 'bonusReady', source: 'pan_mastery' });
    }
    const eqEvery = panEvery(run.perm.equip, run.perm.equipLevels);
    if (eqEvery && run.counters.eqPanKills >= eqEvery) {
      run.counters.eqPanKills -= eqEvery; // max one per turn
      run.pending.eqPan = (run.pending.eqPan || 0) + 1;
      events.push({ type: 'bonusReady', source: 'eq_pan' });
    }
  }
  if (ctx.capped) events.push({ type: 'capReached', dropped: ctx.capped });
  ctx.realFired = events.filter((e) => e.type === 'shot' && e.source === 'pot').length;
  if (ctx.victory) events.push({ type: 'victory' });
  return { events, victory: ctx.victory, realFired: ctx.realFired };
}

// Reflect damage on the enemy that touched the chef (same damage/death authority). No V1.8-A source uses it
// yet (Dikenli Önlük comes in V1.8-B); kept as the single reflect path.
export function resolveReflect(run, chapter, e, dmg) {
  const ctx = makeCtx(run, false);
  const r = applyDamage(e, dmg);
  run.stats.damageDealt = add(run.stats.damageDealt, dealt(r));
  ctx.events.push({ type: 'reflect', id: e.id, damage: dmg, ...r, hp: e.hp, shield: e.shield });
  proc(run, 'reflect');
  if (e.hp <= 0) killEnemy(run, chapter, e, 'reflect', ctx);
  return { events: ctx.events, victory: ctx.victory };
}

// Builds the shot list for a volley: flagged permanent bonuses + one real shot per caught ball (or its Power Duo
// copy) still waiting in run.pendingAmmo (ordered, typed, kept across waves; only consumed by a real hit).
// `caught` (legacy callers/tests) is used when no ammo queue is given. Bonus objects never become shots.
export function buildShots(run, caught, ammo = null) {
  const shots = [];
  for (let i = 0; i < (run.pending.mastery || 0); i++) shots.push({ oil: 'normal', isBonus: true, canProc: false, source: 'pan_mastery' });
  for (let i = 0; i < (run.pending.eqPan || 0); i++) shots.push({ oil: 'normal', isBonus: true, canProc: false, source: 'eq_pan' });
  for (let i = 0; i < (run.pending.eqLadle || 0); i++) shots.push({ oil: 'normal', isBonus: true, canProc: false, source: 'eq_ladle' });
  for (const k of Object.keys(run.pending)) run.pending[k] = 0;
  const real = (ammo || caught.map((b) => ({ oil: b.type, ballId: b.id }))).filter((b) => !OILS[b.oil]?.item);
  run.counters.waveVolley = (run.counters.waveVolley || 0) + 1;
  for (const b of real) shots.push({ oil: b.oil, isBonus: false, canProc: true, source: 'pot', ballId: b.ballId, ...(b.copy ? { copy: true } : {}) });
  if (real.length === 0) shots.push({ oil: 'normal', isBonus: true, canProc: false, source: 'guarantee' });
  return shots;
}
