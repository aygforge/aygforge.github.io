// CombatResolver — mermi kuyruğu, hedef seçimi, hasar, kalkan, ölüm/tava ve yetenek zincirleri.
// TEK hasar/ölüm otoritesi: atışlar, alan etkileri ve Dikenli Önlük karşılık hasarı hep buradan geçer.
// Sonuçlar burada BİR KEZ hesaplanır; sahne yalnızca olay listesini oynatır.
//
// Alpha 0.2 atış modeli: her merminin { id, source, isBonus, parentShotId, canProc } alanları vardır.
//  - Gerçek mermi (tencereden fiziksel olarak yakalanan topçuk): canProc=true → kritik, delme, patlama,
//    geri itme, çifte atış sayaçlarını tetikleyebilir.
//  - Bonus mermi (çifte atış, zincir pişirme, tava ustalığı, güvence damlası): canProc=false → hiçbir şey
//    tetiklemez, kritik olmaz, kendini kopyalamaz. Fiziksel topçuk sayısı asla artmaz.
import { boostedDamage } from './MainUpgrades.js';
import { ENEMIES, FIELD, OILS, SECONDARY_EVENT_CAP, AREA_RADIUS, ABILITY_VALUES, CHAPTERS, LIMITS } from '../data/content.js';
import { healChef, hasSet } from './Abilities.js';
import { findChapter } from '../data/stages.js';
import { weaponEffect, panEvery } from './Equipment.js';
import { living, nextSteps, BOSS_FREEZE_EVERY, summonNear } from './EnemyDirector.js';
import { addRecipe } from './RecipeTracker.js';
import { attackOf, attackReady, onDisplaced } from './EnemyBehaviors.js';
import { Rng } from '../core/rng.js';

const AV = ABILITY_VALUES;
// Alpha 0.3: count every time an ability actually did something (used to report "ineffective" cards).
export function proc(run, id) {
  if (!run.stats.procs) run.stats.procs = {};
  run.stats.procs[id] = (run.stats.procs[id] || 0) + 1;
}
const lvl = (run, id) => run.abilities[id] || 0;
const val = (run, id) => (lvl(run, id) ? AV[id][lvl(run, id) - 1] : null);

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

// Applies damage to an enemy: guard (-1) -> shield points -> shell (Alpha 0.5A onion) -> HP. HP never negative.
// Shell break only flags the enemy: its faster 1,2 pattern starts at its NEXT move (EnemyDirector.stepsFor).
export function applyDamage(e, amount) {
  let dmg = Math.max(0, amount);
  let guarded = 0;
  if (e.guard && dmg > 0) {
    e.guard = false;
    guarded = 1;
    dmg -= 1;
  }
  const shieldDmg = Math.min(e.shield, dmg);
  e.shield -= shieldDmg;
  dmg -= shieldDmg;
  let shellDmg = 0;
  let cracked = false;
  if (e.shell > 0 && dmg > 0) {
    const layer = ENEMIES[e.type]?.shellLayer; // V1 Kat Yufka: one layer per hit, the layer absorbs the rest
    shellDmg = Math.min(e.shell, dmg, layer || Infinity);
    e.shell -= shellDmg;
    dmg = layer && e.shell > 0 ? 0 : dmg - shellDmg; // otherwise the rest overflows into HP
    if (e.shell === 0) {
      cracked = true;
      if (ENEMIES[e.type]?.crackSpeed && e.altFrom == null) e.altFrom = e.moveOpp;
    }
  }
  const hpDmg = Math.min(e.hp, dmg);
  e.hp -= hpDmg;
  // Elit Şapka (L25): once, after surviving a hit at <= 50 % HP: +2 shield (cap 4)
  let halfShield = 0;
  const hs = ENEMIES[e.type]?.halfHpShield;
  if (hs && e.hp > 0 && !e.halfShieldUsed && e.hp <= e.maxHp * 0.5) {
    e.halfShieldUsed = true;
    halfShield = Math.max(0, Math.min(hs.cap, e.shield + hs.gain) - e.shield);
    e.shield += halfShield;
    e.maxShield = Math.max(e.maxShield || 0, e.shield);
  }
  return { guarded, shieldDmg, shellDmg, cracked, halfShield, hpDmg, shieldBroken: shieldDmg > 0 && e.shield === 0 };
}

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
  // Simyacı: Can Çalma (every N kills) and Şifalı Tarif (every N counted ingredients) — limited heals
  if (lvl(run, 'life_steal')) {
    run.counters.lifeKills = (run.counters.lifeKills || 0) + 1;
    if (run.counters.lifeKills >= val(run, 'life_steal')) {
      run.counters.lifeKills = 0;
      healEvent(run, ctx, 1, 'life_steal');
    }
  }
  if (counted && lvl(run, 'healing_recipe')) {
    run.counters.recipeHeal = (run.counters.recipeHeal || 0) + 1;
    if (run.counters.recipeHeal >= val(run, 'healing_recipe')) {
      run.counters.recipeHeal = 0;
      healEvent(run, ctx, 1, 'healing_recipe');
    }
  }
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
  // Yıldırım Zinciri: only a kill by a REAL shot starts it; lightning kills never start another chain
  if (cause === 'shot' && ctx.curReal && lvl(run, 'lightning_chain')) ctx.pending.push({ kind: 'lightning', from, n: Math.min(LIMITS.chainDepth, val(run, 'lightning_chain')) });
  // Volkanik Mutfak: a burning enemy explodes once on death (an explosion kill never explodes again)
  if (e.burn > 0 && lvl(run, 'volcanic_kitchen') && cause !== 'volcanic_kitchen') ctx.pending.push({ kind: 'volcano', from });
  if (lvl(run, 'pan_burst') && run.turnKills % AV.pan_burst_every === 0) ctx.pending.push({ kind: 'pan_burst', from, dmg: val(run, 'pan_burst') });
  if (lvl(run, 'tomato_splash') && def.recipe === 'tomato') ctx.pending.push({ kind: 'tomato_splash', from, n: val(run, 'tomato_splash') });
  if (lvl(run, 'pan_echo') && (run.counters.echoCount || 0) < val(run, 'pan_echo')) {
    run.counters.echoCount = (run.counters.echoCount || 0) + 1;
    run.counters.echoUsedThisWave = run.counters.echoCount >= val(run, 'pan_echo');
    ctx.pending.push({ kind: 'pan_echo', from });
  }
}

function makeCtx(run, chains) {
  return { events: [], victory: false, pending: [], chains, hpDamage: 0, curReal: false };
}

// Every ability heal goes through Abilities.healChef (battle heal limit) and shows one event.
function healEvent(run, ctx, amount, source) {
  const gain = healChef(run, amount, source);
  if (gain > 0) ctx.events.push({ type: 'heal', amount: gain, hp: run.chef.hp, source });
  return gain;
}

// Kaos 4-set: Kaos area sources deal +1
const KAOS_AREA = new Set(['pan_burst', 'tomato_splash', 'pan_echo', 'piercing_oil', 'explosive_oil', 'chaos_shot', 'set_kaos2']);
const OWNER = { knockback_boss: 'oil_knockback', set_kaos2: 'set_kaos2', poison: 'poison_spice' };

// Element statuses (stored on the enemy, snapshot-safe). Burn: fixed damage per enemy turn for N turns;
// poison: stacks deal their count per enemy turn and decay by 1.
function statusBonus(run) {
  return (val(run, 'element_power')?.dmg || 0) + (hasSet(run, 'element4') ? 1 : 0);
}
export function applyBurn(run, e, source) {
  if (!e || e.dead) return false;
  const turns = 2 + (val(run, 'element_power')?.turns || 0) + (hasSet(run, 'element2') ? 1 : 0);
  e.burn = Math.max(e.burn || 0, turns);
  e.burnSrc = source;
  return true;
}
export function applyPoison(run, e) {
  if (!e || e.dead) return false;
  const max = val(run, 'poison_spice').max + (hasSet(run, 'element2') ? 1 : 0);
  e.poison = Math.min(max, (e.poison || 0) + 1);
  return true;
}

// Status ticks at the start of the enemy phase (same damage / death / recipe authority as shots).
export function resolveStatusTicks(run, chapter) {
  const ctx = makeCtx(run, true);
  run.turnKills = 0;
  run.turnSecondary = 0;
  const bonus = statusBonus(run);
  for (const e of living(run).sort((a, b) => a.id - b.id)) {
    if (ctx.victory) break;
    const from = { id: e.id, x: e.x, y: e.y };
    if (e.burn > 0) {
      const src = e.burnSrc || 'fire_oil';
      const dmg = Math.min(LIMITS.statusTickMax, 1 + bonus);
      if (!secondaryHit(run, chapter, ctx, 'burn', from, e, dmg, { owner: src })) break;
      if (e.burn > 0) e.burn--; // a burning enemy that died keeps burn>0 for Volkanik Mutfak (already resolved)
    }
    if (!e.dead && e.poison > 0 && !ctx.victory) {
      const dmg = Math.min(LIMITS.statusTickMax, e.poison + bonus);
      if (!secondaryHit(run, chapter, ctx, 'poison', from, e, dmg)) break;
      e.poison = Math.max(0, e.poison - 1);
    }
    drainPending(run, chapter, ctx);
  }
  if (ctx.capped) ctx.events.push({ type: 'capReached', dropped: ctx.capped });
  if (ctx.victory) ctx.events.push({ type: 'victory' });
  return { events: ctx.events, victory: ctx.victory };
}

// A secondary damage event (area, splash, pierce, explosion, boss knock). Capped per turn; overflow is
// counted and reported instead of silently vanishing.
function secondaryHit(run, chapter, ctx, source, from, target, dmg, extra = {}) {
  if (run.turnSecondary >= SECONDARY_EVENT_CAP) {
    run.stats.cappedEvents = (run.stats.cappedEvents || 0) + 1;
    ctx.capped = (ctx.capped || 0) + 1;
    return false;
  }
  run.turnSecondary++;
  if (hasSet(run, 'kaos4') && KAOS_AREA.has(source)) dmg += 1;
  const r = applyDamage(target, dmg);
  ctx.hpDamage += r.hpDmg;
  run.stats.damageDealt += r.hpDmg + r.shieldDmg + r.shellDmg;
  ctx.events.push({ type: 'area', source, fromId: from.id, fromX: from.x, fromY: from.y, targetId: target.id, damage: dmg, ...r, hp: target.hp, shield: target.shield, ...extra });
  if (target.hp <= 0) killEnemy(run, chapter, target, source, ctx);
  proc(run, extra.owner || OWNER[source] || source);
  return true;
}

function drainPending(run, chapter, ctx) {
  while (ctx.pending.length && !ctx.victory) {
    const fx = ctx.pending.shift();
    if (fx.kind === 'pan_burst') {
      for (const t of nearestLiving(run, fx.from, 8, AREA_RADIUS)) if (!ctx.victory) secondaryHit(run, chapter, ctx, 'pan_burst', fx.from, t, fx.dmg);
    } else if (fx.kind === 'tomato_splash') {
      for (const t of nearestLiving(run, fx.from, fx.n, null)) if (!ctx.victory) secondaryHit(run, chapter, ctx, 'tomato_splash', fx.from, t, 1);
    } else if (fx.kind === 'pan_echo') {
      for (const t of nearestLiving(run, fx.from, 1, null)) if (!ctx.victory) secondaryHit(run, chapter, ctx, 'pan_echo', fx.from, t, 1);
    } else if (fx.kind === 'lightning') {
      // jumps from enemy to enemy, never back to one already hit; depth limited (LIMITS.chainDepth)
      let from = fx.from;
      const hit = [];
      for (let k = 0; k < fx.n && !ctx.victory; k++) {
        const t = nearestLiving(run, from, 1, null, hit)[0];
        if (!t) break;
        hit.push(t.id);
        const at = { id: t.id, x: t.x, y: t.y };
        if (!secondaryHit(run, chapter, ctx, 'lightning_chain', from, t, 1, { depth: k + 1 })) break;
        from = at;
      }
    } else if (fx.kind === 'eq_pan_area') {
      for (const t of nearestLiving(run, fx.from, 2, AREA_RADIUS)) if (!ctx.victory) secondaryHit(run, chapter, ctx, 'eq_pan_area', fx.from, t, fx.dmg);
    } else if (fx.kind === 'volcano') {
      ctx.events.push({ type: 'explosion', x: fx.from.x, y: fx.from.y, source: 'volcanic_kitchen' });
      for (const t of nearestLiving(run, fx.from, 2, AREA_RADIUS * 1.4)) if (!ctx.victory) secondaryHit(run, chapter, ctx, 'volcanic_kitchen', fx.from, t, 1);
    }
  }
}

/**
 * Resolve a full volley.
 * shots: [{ oil:'normal'|'big'|'cold', isBonus, source, canProc?, parentShotId? }]
 * Returns { events, victory }.
 */
export function resolveVolley(run, chapter, shots) {
  const ab = run.abilities;
  const ctx = makeCtx(run, true);
  const events = ctx.events;
  let nextId = 1;
  const queue = shots.map((s) => ({ canProc: !s.isBonus, parentShotId: null, ...s, id: nextId++ }));
  run.turnKills = 0;
  run.turnSecondary = 0;
  let firstRealDone = false;
  const lastNormalId = (() => {
    let id = null;
    for (const s of queue) if (s.oil === 'normal' && s.canProc) id = s.id;
    return id;
  })();

  for (let i = 0; i < queue.length && !ctx.victory; i++) {
    const shot = queue[i];
    const target = selectTarget(run);
    if (!target) {
      events.push({ type: 'fizzle', remaining: queue.length - i });
      break;
    }
    const real = !!shot.canProc;
    ctx.curReal = real;
    let dmg = OILS[shot.oil].damage + (shot.bonusDmg || 0); // bonusDmg: Karşı Saldırı / Kusursuz Servis bonus oils
    const bonusParts = [];
    if (shot.oil === 'big' && ab.heavy_oil) {
      dmg += val(run, 'heavy_oil');
      bonusParts.push('heavy_oil');
      proc(run, 'heavy_oil');
    }
    if (shot.oil === 'normal' && real) {
      run.stats.normalShots++;
      if (run.perm.weaponBase) {
        dmg += run.perm.weaponBase; // V1 Epic/Legendary weapon + enhancement: real base damage
        bonusParts.push('eq_base');
      }
      const wpn = weaponEffect(run.perm.equip); // Yağ Silahı (own counter, stacks with mastery/power_shot)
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
      const p = val(run, 'power_shot');
      if (p) {
        run.counters.powerShot++;
        if (run.counters.powerShot >= p.every) {
          run.counters.powerShot = 0;
          dmg += p.bonus;
          bonusParts.push('power_shot');
          proc(run, 'power_shot');
        }
      }
      if (ab.last_drop && shot.id === lastNormalId) {
        dmg += val(run, 'last_drop');
        bonusParts.push('last_drop');
        proc(run, 'last_drop');
      }
    }
    if (real && !firstRealDone) {
      firstRealDone = true;
      if (ab.first_bite) {
        dmg += val(run, 'first_bite');
        bonusParts.push('first_bite');
        proc(run, 'first_bite');
      }
      if (ab.chef_wrath) {
        dmg += 2;
        bonusParts.push('chef_wrath');
        proc(run, 'chef_wrath');
      }
    }
    if (real) {
      // Savaş 2-set: every 4th real shot +1 (own counter)
      if (hasSet(run, 'savas2')) {
        run.counters.setShot = (run.counters.setShot || 0) + 1;
        if (run.counters.setShot >= 4) {
          run.counters.setShot = 0;
          dmg += 1;
          bonusParts.push('set_savas2');
          proc(run, 'set_savas2');
        }
      }
      const fury = val(run, 'fury');
      if (fury && (ab.chef_wrath || run.chef.hp <= run.chef.maxHp * fury.hp)) {
        dmg += fury.bonus;
        bonusParts.push('fury');
        proc(run, 'fury');
      }
      if (ab.armor_breaker && (target.shield > 0 || target.shell > 0 || target.guard)) {
        dmg += val(run, 'armor_breaker');
        bonusParts.push('armor_breaker');
        proc(run, 'armor_breaker');
      }
      if (ab.deep_freeze && target.frozen) {
        dmg += val(run, 'deep_freeze');
        bonusParts.push('deep_freeze');
        proc(run, 'deep_freeze');
      }
    }
    let crit = false;
    const critChance = (val(run, 'critical_fry') || 0) + (hasSet(run, 'savas4') ? 0.1 : 0) + (ab.deadly_recipe ? 0.05 : 0) + (run.perm.eqCrit || 0);
    if (real && critChance > 0 && rollCrit(run, critChance)) {
      crit = true;
      dmg = dmg * (ab.deadly_recipe ? 3 : 2) + (run.perm.eqCritDmg || 0); // weapon mastery Lv20: crits +1
      run.stats.crits = (run.stats.crits || 0) + 1;
      proc(run, ab.critical_fry ? 'critical_fry' : hasSet(run, 'savas4') ? 'set_savas4' : 'eq_weapon_mastery');
      if (ab.deadly_recipe) proc(run, 'deadly_recipe');
    }
    dmg = Math.min(LIMITS.shotDamageMax, boostedDamage(run, dmg)); // V1.5 main Damage; single-shot damage limit
    const tdef = ENEMIES[target.type];
    let reduced = 0;
    if (real && tdef.firstHitGuard && !target.firstGuardUsed) {
      target.firstGuardUsed = true; // V1 Sırlı Domates: the first real direct hit loses 1
      reduced = Math.min(1, dmg);
      dmg -= reduced;
    }
    if (real && tdef.thirdHitReduce) {
      target.realHits = (target.realHits || 0) + 1; // V1 Baharat: every 3rd real hit -1 (min 0)
      if (target.realHits % 3 === 0) {
        reduced += Math.min(1, dmg);
        dmg = Math.max(0, dmg - 1);
      }
    }
    const r = applyDamage(target, dmg);
    if (reduced) r.reduced = reduced;
    ctx.hpDamage += r.hpDmg;
    run.stats.shots++;
    run.stats.damageDealt += r.hpDmg + r.shieldDmg + r.shellDmg;
    const shotEv = {
      type: 'shot', index: i, shotId: shot.id, parentShotId: shot.parentShotId, oil: shot.oil, isBonus: !!shot.isBonus,
      canProc: real, source: shot.source, targetId: target.id, damage: dmg, crit, bonusParts, ...r, hp: target.hp, shield: target.shield,
    };
    events.push(shotEv);
    if (target.hp <= 0) killEnemy(run, chapter, target, 'shot', ctx);
    if (ctx.victory) break;

    if (real) {
      // Soğuk Sos: freeze the hit enemy (boss: at most once per 3 of its own actions)
      if (shot.oil === 'cold' && !target.dead) {
        const every = target.freezeEvery ?? BOSS_FREEZE_EVERY; // V1 Köri Sultanı: 1 before 30 %, 3 after
        const okBoss = !target.boss || target.lastFrozenAction == null || target.actionCount - target.lastFrozenAction >= every;
        if (okBoss && !target.frozen) {
          target.frozen = true;
          if (target.boss) target.lastFrozenAction = target.actionCount;
          events.push({ type: 'freeze', id: target.id, boss: !!target.boss });
          proc(run, 'cold_oil');
        } else if (!okBoss) {
          events.push({ type: 'freezeResisted', id: target.id });
        }
      }
      // Alevli Yağ: every Nth real hit sets the target on fire
      if (ab.fire_oil && !target.dead) {
        run.counters.fire = (run.counters.fire || 0) + 1;
        if (run.counters.fire >= val(run, 'fire_oil')) {
          run.counters.fire = 0;
          applyBurn(run, target, 'fire_oil');
          events.push({ type: 'status', status: 'burn', id: target.id, turns: target.burn });
          proc(run, 'fire_oil');
        }
      }
      // Zehirli Baharat: every Nth real hit adds a poison stack
      if (ab.poison_spice && !target.dead) {
        run.counters.poison = (run.counters.poison || 0) + 1;
        if (run.counters.poison >= val(run, 'poison_spice').every) {
          run.counters.poison = 0;
          applyPoison(run, target);
          events.push({ type: 'status', status: 'poison', id: target.id, stacks: target.poison });
          proc(run, 'poison_spice');
        }
      }
      // Elektrikli Yağ: every Nth real hit jumps 1 damage to n nearby enemies (Element Fırtınası: they freeze)
      if (!ctx.victory && ab.electric_oil) {
        run.counters.electric = (run.counters.electric || 0) + 1;
        const ev = val(run, 'electric_oil');
        if (run.counters.electric >= ev.every) {
          run.counters.electric = 0;
          const from = { id: target.id, x: target.x, y: target.y };
          for (const t of nearestLiving(run, from, ev.n, AREA_RADIUS * 1.6)) {
            if (ctx.victory) break;
            secondaryHit(run, chapter, ctx, 'electric_oil', from, t, 1, { shotId: shot.id });
            if (ab.element_storm && !t.dead && !t.boss && !t.frozen) {
              t.frozen = true;
              events.push({ type: 'freeze', id: t.id, boss: false, source: 'element_storm' });
              proc(run, 'element_storm');
            }
          }
        }
      }
      // Kaos Atışı: every Nth real shot hits a random living enemy (Mutfak Kıyameti: also the one behind it)
      if (!ctx.victory && ab.chaos_shot) {
        run.counters.chaos = (run.counters.chaos || 0) + 1;
        const cv = val(run, 'chaos_shot');
        if (run.counters.chaos >= cv.every) {
          run.counters.chaos = 0;
          const alive = living(run).sort((a, b) => a.id - b.id);
          if (alive.length) {
            const r = new Rng(1);
            r.state = run.critRng >>> 0 || 1;
            const t = alive[Math.floor(r.next() * alive.length) % alive.length];
            run.critRng = r.state;
            const from = { id: target.id, x: target.x, y: target.y };
            const at = { id: t.id, x: t.x, y: t.y };
            secondaryHit(run, chapter, ctx, 'chaos_shot', from, t, cv.dmg, { shotId: shot.id });
            if (ab.kitchen_apocalypse && !ctx.victory) {
              const behind = behindTarget(run, t);
              if (behind) {
                secondaryHit(run, chapter, ctx, 'kitchen_apocalypse', at, behind, 1, { shotId: shot.id });
              }
            }
          }
        }
      }
      // Kaos 2-set: every 6th real hit 1 damage to 2 nearby
      if (!ctx.victory && hasSet(run, 'kaos2')) {
        run.counters.setHit = (run.counters.setHit || 0) + 1;
        if (run.counters.setHit >= 6) {
          run.counters.setHit = 0;
          const from = { id: target.id, x: target.x, y: target.y };
          for (const t of nearestLiving(run, from, 2, AREA_RADIUS * 1.4)) if (!ctx.victory) secondaryHit(run, chapter, ctx, 'set_kaos2', from, t, 1, { shotId: shot.id });
        }
      }
      // Delici Yağ: every Nth real shot also hits one enemy behind the target
      if (ab.piercing_oil) {
        run.counters.pierce++;
        if (run.counters.pierce >= val(run, 'piercing_oil')) {
          run.counters.pierce = 0;
          const behind = behindTarget(run, target);
          if (behind) secondaryHit(run, chapter, ctx, 'piercing_oil', { id: target.id, x: target.x, y: target.y }, behind, 1, { shotId: shot.id });
          else if (!target.dead) {
            // Alpha 0.3: nobody behind (e.g. the boss alone) -> the oil drills through the target itself: +1 damage.
            // Shown on the card; never silently wasted.
            secondaryHit(run, chapter, ctx, 'piercing_oil', { id: target.id, x: target.x, y: target.y }, target, 1, { shotId: shot.id, drill: true });
          } else events.push({ type: 'pierceMiss', shotId: shot.id });
        }
      }
      // Patlayan Yağ: every Nth real hit explodes on up to 2 nearby enemies (never chains)
      if (!ctx.victory && ab.explosive_oil) {
        run.counters.explode++;
        if (run.counters.explode >= val(run, 'explosive_oil')) {
          run.counters.explode = 0;
          const from = { id: target.id, x: target.x, y: target.y };
          events.push({ type: 'explosion', x: target.x, y: target.y, shotId: shot.id, big: !!ab.big_bang }); // proc counted per real hit below
          const bb = ab.big_bang ? { n: 3, dmg: 2 } : { n: 2, dmg: 1 }; // Büyük Patlama
          if (ab.big_bang) proc(run, 'big_bang');
          for (const t of nearestLiving(run, from, bb.n, AREA_RADIUS * 1.4)) if (!ctx.victory) secondaryHit(run, chapter, ctx, 'explosive_oil', from, t, bb.dmg, { shotId: shot.id });
        }
      }
      // Güçlü Püskürtme: every Nth real hit pushes a NORMAL enemy one step right (a hit effect, not its own move)
      if (!ctx.victory && ab.oil_knockback) {
        run.counters.knock++;
        if (run.counters.knock >= val(run, 'oil_knockback')) {
          run.counters.knock = 0;
          if (!target.dead && !target.boss) {
            const fromX = target.x;
            target.x = +Math.min(FIELD.knockbackMaxX, target.x + FIELD.step).toFixed(4);
            const cancelled = onDisplaced(target); // V1.7: pushed out of range -> pending shot / dive / charge cancelled
            events.push({ type: 'knockback', id: target.id, fromX, toX: target.x, shotId: shot.id, ...(cancelled ? { cancelled: true } : {}) });
            proc(run, 'oil_knockback');
          } else if (!target.dead && target.boss) {
            secondaryHit(run, chapter, ctx, 'knockback_boss', { id: target.id, x: target.x, y: target.y }, target, 1, { shotId: shot.id });
          }
        }
      }
    }
    drainPending(run, chapter, ctx);
    if (ctx.victory) break;
    // Çifte Yağ Atışı: a bonus oil after every Nth REAL normal shot; bonuses never trigger bonuses.
    if (ab.double_shot && real && (shot.oil === 'normal' || (lvl(run, 'double_shot') >= 3 && shot.oil === 'big'))) {
      run.counters.doubleShot++;
      if (run.counters.doubleShot >= val(run, 'double_shot')) {
        run.counters.doubleShot = 0;
        queue.splice(i + 1, 0, { oil: 'normal', isBonus: true, canProc: false, source: 'double_shot', parentShotId: shot.id, id: nextId++ });
        proc(run, 'double_shot');
      }
    }
  }

  ctx.curReal = false;
  // Lezzetli Lokma: heal from REAL HP damage dealt this volley; max 1 heal per volley; no banking.
  if (ab.tasty_heal && ctx.hpDamage > 0) {
    const need = val(run, 'tasty_heal');
    run.counters.healDmg += ctx.hpDamage;
    if (run.counters.healDmg >= need) {
      run.counters.healDmg = Math.min(need - 1, run.counters.healDmg - need);
      const gain = healChef(run, 1, 'tasty_heal');
      events.push({ type: 'heal', amount: gain, hp: run.chef.hp, source: 'tasty_heal' });
    }
  }

  if (!ctx.victory) {
    const cc = val(run, 'chain_cooking');
    if (cc && run.turnKills >= cc.min) {
      run.pending.chain = cc.n;
      events.push({ type: 'bonusReady', source: 'chain_cooking' });
      proc(run, 'chain_cooking');
    }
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

// Dikenli Önlük: reflect damage on the enemy that touched the chef (same damage/death authority).
export function resolveReflect(run, chapter, e, dmg) {
  const ctx = makeCtx(run, false);
  const r = applyDamage(e, dmg);
  run.stats.damageDealt += r.hpDmg + r.shieldDmg + r.shellDmg;
  ctx.events.push({ type: 'reflect', id: e.id, damage: dmg, ...r, hp: e.hp, shield: e.shield });
  proc(run, 'spiked_apron');
  if (e.hp <= 0) killEnemy(run, chapter, e, 'reflect', ctx);
  return { events: ctx.events, victory: ctx.victory };
}

// Builds the shot list for a volley: flagged bonuses + one real shot per PHYSICALLY caught ball still waiting in
// run.pendingAmmo (Alpha 0.5A.1: ordered, typed, kept across waves; only consumed by a real hit on a live target).
// `caught` (legacy callers/tests) is used when no ammo queue is given.
export function buildShots(run, caught, ammo = null) {
  const shots = [];
  for (let i = 0; i < run.pending.chain; i++) shots.push({ oil: 'normal', isBonus: true, canProc: false, source: 'chain_cooking' });
  for (let i = 0; i < run.pending.mastery; i++) shots.push({ oil: 'normal', isBonus: true, canProc: false, source: 'pan_mastery' });
  for (let i = 0; i < (run.pending.eqPan || 0); i++) shots.push({ oil: 'normal', isBonus: true, canProc: false, source: 'eq_pan' });
  const ab = run.abilities;
  const serviceDmg = ab.perfect_service ? 1 : 0; // Kusursuz Servis
  for (let i = 0; i < (run.pending.perfect || 0); i++) shots.push({ oil: 'normal', isBonus: true, canProc: false, source: 'perfect_catch', bonusDmg: serviceDmg });
  for (let i = 0; i < (run.pending.fullSet || 0); i++) shots.push({ oil: 'normal', isBonus: true, canProc: false, source: 'set_kepce4' });
  for (let i = 0; i < (run.pending.eqLadle || 0); i++) shots.push({ oil: 'normal', isBonus: true, canProc: false, source: 'eq_ladle' });
  run.pending.eqLadle = 0;
  for (let i = 0; i < (run.pending.counter || 0); i++) shots.push({ oil: 'normal', isBonus: true, canProc: false, source: 'counter_attack', bonusDmg: run.pending.counterDmg || 0 });
  if (run.pending.counter) proc(run, 'counter_attack');
  run.pending.chain = 0;
  run.pending.mastery = 0;
  run.pending.eqPan = 0;
  run.pending.perfect = 0;
  run.pending.fullSet = 0;
  run.pending.counter = 0;
  run.pending.counterDmg = 0;
  const real = ammo || caught.map((b) => ({ oil: b.type, ballId: b.id }));
  // Usta Hazırlık: first volley of a wave (Bitmeyen Servis: first 2) gets bonus oils
  run.counters.waveVolley = (run.counters.waveVolley || 0) + 1;
  if (ab.master_prep && run.counters.waveVolley <= (ab.endless_service ? 2 : 1)) {
    for (let i = 0; i < val(run, 'master_prep'); i++) shots.push({ oil: 'normal', isBonus: true, canProc: false, source: 'master_prep' });
    proc(run, 'master_prep');
    if (run.counters.waveVolley === 2) proc(run, 'endless_service');
  }
  // Ekstra Porsiyon: every Nth volley that has real oil
  if (ab.extra_portion && real.length) {
    const ep = val(run, 'extra_portion');
    run.counters.portion = (run.counters.portion || 0) + 1;
    if (run.counters.portion >= ep.every) {
      run.counters.portion = 0;
      for (let i = 0; i < ep.bonus; i++) shots.push({ oil: 'normal', isBonus: true, canProc: false, source: 'extra_portion', bonusDmg: serviceDmg });
      proc(run, 'extra_portion');
      if (serviceDmg) proc(run, 'perfect_service');
    }
  }
  for (const b of real) shots.push({ oil: b.oil, isBonus: false, canProc: true, source: 'pot', ballId: b.ballId });
  if (real.length === 0) shots.push({ oil: 'normal', isBonus: true, canProc: false, source: 'guarantee' });
  return shots;
}
