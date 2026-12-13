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
// V1.8-B: 16 yeteneğin tamamı. Her saldırı bir DamageContext taşır (rootShotId, sourceType, projectileType,
// primaryTarget, parentAttackId, isPrimary, isSecondary, isCritical, isExecution, visitedTargets, procMask).
// Hangi kaynağın neyi tetikleyebildiği src/data/v18/interactions_v18.js tablosundan okunur.
// Hasar sırası (kök atış): mermi tabanı (+ gerçek Normal Yağ'da silah/ustalık) → İNFAZ (Büyük Yağ, Kritik Şansı
// Özel; kritik çarpanı uygulanmaz) YA DA kritik (şans ≤ %100, çarpan 2×(1+Kritik Hasar)) → saldırı çarpanı (BİR
// kez: Saldırı Gücü + Çifte Güç + Yıldız Gücü + Can Artışı Özel) → ana gelişim hasarı → güvenlik sınırı = ana hasar.
// Hedefe özel çarpanlar her isabette ayrı: Buz Isırığı (isabetten ÖNCE donmuşsa), Çoklu Atış Özel (büyük hedef).
// Türev hasarlar (sekme, ek atış, parça, alan) kök atışın ana hasarından oranla türetilir; yüzdeler tekrar eklenmez.
//
// Atış modeli: her merminin { id, source, isBonus, parentShotId, canProc } alanları vardır.
//  - Gerçek mermi (tencereden fiziksel olarak yakalanan topçuk ya da onun Çifte Güç kopyası): canProc=true.
//  - Bonus mermi (tava ustalığı, ekipman, güvence damlası): canProc=false → hiçbir şey tetiklemez.
//  - Alan hasarı (patlama, Saldırı Gücü Özel) asla yeni bir alan hasarı / patlama tetiklemez (zincir yok).
import { boostedDamage } from './MainUpgrades.js';
import { ENEMIES, FIELD, OILS, AREA_RADIUS, CHAPTERS } from '../data/content.js';
import { V18 } from '../data/v18/balance_v18.js';
import { AB18_BY_ID } from '../data/v18/abilities_v18.js';
import { attackMult, hasSpecial, critChance, critMult, levelVal, lifestealHeal } from './SkillsV18.js';
import { SOURCE, INTERACTIONS, PROC, allowance } from '../data/v18/interactions_v18.js';
import { findChapter } from '../data/stages.js';
import { weaponEffect, panEvery } from './Equipment.js';
import { living, nextSteps, BOSS_FREEZE_EVERY, summonNear } from './EnemyDirector.js';
import { addRecipe } from './RecipeTracker.js';
import { attackOf, attackReady, onDisplaced } from './EnemyBehaviors.js';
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

// V1.8-C: the line an enemy stands on, counted in standard steps from the chef's contact line (0 = next to the chef).
export const lineBucket = (e) => Math.max(0, Math.floor((e.x - FIELD.contactX) / FIELD.step + 1e-6));

// Priority: (1) attack / contact threat next move (2) taunt (3) FRONT LINE first (step bucket from the chef) —
// V1.8-C: a fast or ranged enemy in the back line is no longer sniped past the front line unless its attack is ready
// (frozen enemies after unfrozen ones) (4) speed within the same line (5) closer to the left (6) lower HP (7) id.
export function selectTarget(run) {
  const alive = living(run);
  if (!alive.length) return null;
  alive.sort(
    (a, b) =>
      (b.frozen ? 0 : threatScore(b)) - (a.frozen ? 0 : threatScore(a)) ||
      (ENEMIES[b.type].taunt ? 1 : 0) - (ENEMIES[a.type].taunt ? 1 : 0) || // V1 Lavaş: preferred among equal threats
      (a.frozen ? 1 : 0) - (b.frozen ? 1 : 0) || // a frozen enemy will not move next phase: controlled, hit later
      lineBucket(a) - lineBucket(b) ||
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

// V1.8-B sınıflandırma (gerçek düşman verisinden)
export function isBigEnemy(e) {
  const d = ENEMIES[e.type] || {};
  return !!(e.boss || d.boss || d.elite || d.miniBoss || d.heavy || (d.speed ?? 1) < 1);
}
export const isFlying = (e) => attackOf(e)?.kind === 'flying';
const isRangedLike = (e) => {
  const k = attackOf(e)?.kind;
  return k === 'ranged' || k === 'flying';
};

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
  if (hd > 0) e.wounded = true; // V1.8-B Yer Lav: gerçek can hasarı almış düşman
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
// Split-fragment angles: own stream (never shifts the crit or offer streams)
function combatRoll(run) {
  const r = new Rng(1);
  r.state = run.combatRng >>> 0 || 11;
  const v = r.next();
  run.combatRng = r.state;
  return v;
}

function chapterFor(run, chapter) {
  return chapter || findChapter(run.chapterId) || CHAPTERS[0];
}

// Shared death path: an enemy dies exactly once; the recipe counts exactly once (countedForRecipe).
// V1.8-B: Can Çalma and Geri Dönüşüm rewards are paid HERE (once per enemy, whatever the kill source).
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
  killRewards(run, e, ctx);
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

// Can Çalma (heal) + Geri Dönüşüm (ammo for the NEXT volley). Guarded per enemy (e.rewarded) on top of e.dead.
function killRewards(run, e, ctx) {
  if (e.rewarded) return;
  e.rewarded = true;
  const heal = lifestealHeal(run);
  if (heal > 0) {
    run.stats.lifestealHp = add(run.stats.lifestealHp || 0, heal);
    ctx.events.push({ type: 'lifesteal', id: e.id, amount: heal, hp: run.chef.hp, maxHp: run.chef.maxHp });
    proc(run, 'lifesteal');
  }
  const n = levelVal(run, 'recycling') || 0;
  if (n > 0) {
    // appended AFTER this volley's shot list was built → fired in the next volley, never in the same one
    const oils = [];
    for (let i = 0; i < n; i++) oils.push('normal');
    if (hasSpecial(run, 'recycling') && isBigEnemy(e)) for (let i = 0; i < AB18_BY_ID.recycling.special.bigOil; i++) oils.push('big');
    const pend = (run.pendingAmmo ||= []);
    const room = Math.max(0, V18.combat.recycling.cap - pend.filter((a) => a.recycled).length);
    const got = oils.slice(0, room);
    for (const oil of got) pend.push({ oil, ballId: null, recycled: true });
    if (got.length) {
      run.stats.recycled = (run.stats.recycled || 0) + got.length;
      ctx.events.push({ type: 'recycle', id: e.id, x: e.x, y: e.y, oils: got, pending: pend.filter((a) => a.recycled).length });
      proc(run, 'recycling');
    }
    if (got.length < oils.length) ctx.events.push({ type: 'recycleCap', dropped: oils.length - got.length });
  }
}

function makeCtx(run, chains) {
  return { events: [], victory: false, pending: [], chains, hpDamage: 0, curReal: false };
}

// V1.8-B DamageContext — one per attack (root shot, extra shot, bounce hop, fragment, AoE hit …)
export function makeDamageContext(fields) {
  return {
    rootShotId: null, sourceType: SOURCE.SHOT, projectileType: 'normal', primaryTarget: null, parentAttackId: null,
    isPrimary: false, isSecondary: false, isCritical: false, isExecution: false, visitedTargets: new Set(), procMask: 0,
    ...fields,
  };
}

// V1.8-A: no in-battle status effects exist any more (burn / poison came only from the removed abilities).
// Kept as the enemy-phase hook; any leftover status field is cleared.
export function resolveStatusTicks(run) {
  run.turnKills = 0;
  run.turnSecondary = 0;
  for (const e of run.enemies || []) {
    if (e.burn) e.burn = 0;
    if (e.poison) e.poison = 0;
  }
  return { events: [], victory: false };
}

// Per-hit target multiplier for the chef's attack damage (never for lava / reflect / spikes).
// Buz Isırığı: target frozen BEFORE this hit. Çoklu Atış Özel: extra shots vs big enemies / bosses.
function targetMult(run, target, sourceType, frozenBefore) {
  let m = 1;
  const parts = [];
  if (sourceType === SOURCE.LAVA || sourceType === SOURCE.REFLECT || sourceType === SOURCE.SPIKE) return { m, parts };
  const fb = levelVal(run, 'frostbite');
  if (fb && frozenBefore) {
    m *= 1 + fb;
    parts.push('frostbite');
  }
  if (sourceType === SOURCE.MULTISHOT && hasSpecial(run, 'multishot') && isBigEnemy(target)) {
    m *= 1 + AB18_BY_ID.multishot.special.bigBonus;
    parts.push('multishot_big');
  }
  return { m, parts };
}

// A secondary damage event (explosion, area). Capped per turn; overflow is counted and reported.
// Secondary hits NEVER start another explosion / area hit (no chains).
function secondaryHit(run, chapter, ctx, source, from, target, dmg, extra = {}) {
  if (run.turnSecondary >= (ctx.secondaryMax ?? V18.limits.secondaryPerTurn)) {
    run.stats.cappedEvents = (run.stats.cappedEvents || 0) + 1;
    ctx.capped = (ctx.capped || 0) + 1;
    return false;
  }
  run.turnSecondary++;
  const tm = targetMult(run, target, source, !!target.frozen);
  const d = Math.min(V18.limits.shotDamageMax, tm.m !== 1 ? qpos(dmg * tm.m) : dmg);
  const r = applyDamage(target, d);
  ctx.hpDamage = add(ctx.hpDamage, r.hpDmg);
  run.stats.damageDealt = add(run.stats.damageDealt, dealt(r));
  ctx.events.push({ type: 'area', source, fromId: from.id, fromX: from.x, fromY: from.y, targetId: target.id, damage: d, ...r, hp: target.hp, shield: target.shield, ...(tm.parts.length ? { mods: tm.parts } : {}), ...extra });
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

// Area burst around a hit point (Explosive Oil, Attack Damage Special, Frostbite Special). Strict radius, bounded
// targets. `exclude` = ids never hit by this burst (e.g. the frozen enemy that triggered a frost burst).
function areaBurst(run, chapter, ctx, source, from, dmg, radius, maxTargets, shotId, exclude = []) {
  if (!(dmg > 0)) return;
  for (const t of withinRadius(run, from, maxTargets, radius, exclude)) {
    if (ctx.victory) break;
    if (!secondaryHit(run, chapter, ctx, source, from, t, dmg, { shotId })) break;
  }
}

// One direct chef projectile hit (extra shot, bounce hop, fragment). Applies the per-hit target multipliers.
function projectileHit(run, chapter, ctx, dc, target, baseDmg) {
  const frozenBefore = !!target.frozen;
  const tm = targetMult(run, target, dc.sourceType, frozenBefore);
  const dmg = Math.min(V18.limits.shotDamageMax, qpos(baseDmg * tm.m));
  const r = applyDamage(target, dmg);
  ctx.hpDamage = add(ctx.hpDamage, r.hpDmg);
  run.stats.damageDealt = add(run.stats.damageDealt, dealt(r));
  return { r, dmg, frozenBefore, mods: tm.parts };
}

// Natural ammo effect on a hit (real root shot, or a Bounce-Special bounce hop): Frost freezes (boss rule),
// Explosive explodes for aoeRatio × `hitDmg`, Frostbite Special bursts when Frost hits an already-frozen enemy.
function naturalEffect(run, chapter, ctx, dc, oil, target, at, hitDmg, frozenBefore, dealtDmg = hitDmg) {
  const events = ctx.events;
  dc.procMask |= PROC.NATURAL;
  if (oil === 'cold') {
    if (frozenBefore && hasSpecial(run, 'frostbite') && !ctx.victory) {
      const fs = V18.combat.frostburst;
      run.stats.frostbursts = (run.stats.frostbursts || 0) + 1;
      events.push({ type: 'frostburst', x: at.x, y: at.y, id: target.id, rootShotId: dc.rootShotId, source: SOURCE.FROSTBURST });
      // burst hits are AoE: they never start another frost burst (secondaryHit has no natural effects)
      areaBurst(run, chapter, ctx, SOURCE.FROSTBURST, at, qpos(dealtDmg * AB18_BY_ID.frostbite.special.aoeRatio), fs.radius, fs.maxTargets, dc.rootShotId, [target.id]);
      proc(run, 'frostbite_special');
    }
    if (!target.dead) freezeEnemy(run, target, events, 'cold_ammo');
  } else if (oil === 'bomb' && !ctx.victory) {
    const b = V18.ammo.bomb;
    run.stats.bombs = (run.stats.bombs || 0) + 1;
    events.push({ type: 'explosion', x: at.x, y: at.y, shotId: dc.rootShotId, source: 'bomb', bounce: dc.sourceType === SOURCE.BOUNCE });
    areaBurst(run, chapter, ctx, 'bomb', at, qpos(hitDmg * b.aoeRatio), b.aoeRadius, b.aoeMaxTargets, dc.rootShotId);
    proc(run, 'bomb_ammo');
  }
}

// Freeze with the boss resistance rule (Frost oil). Returns true when frozen now.
function freezeEnemy(run, target, events, source) {
  // V1.8-C: boss resistance runs on the boss's REAL action clock (e.acts, advanced for every boss every turn,
  // frozen turns included). The old phase counter (actionCount) never advanced for phase-less bosses, so one
  // Frost hit locked them out of freezing for the whole battle. Re-freezable, never permanently.
  const every = target.freezeEvery ?? BOSS_FREEZE_EVERY; // V1 Köri Sultanı: 1 before 30 %, 3 after
  const okBoss = !target.boss || target.lastFreezeAct == null || (target.acts || 0) - target.lastFreezeAct >= every;
  if (okBoss && !target.frozen) {
    target.frozen = true;
    if (target.boss) {
      target.lastFreezeAct = target.acts || 0;
      target.lastFrozenAction = target.actionCount; // legacy field kept for old saves / tools
    }
    events.push({ type: 'freeze', id: target.id, boss: !!target.boss, source });
    proc(run, source);
    return true;
  }
  if (!okBoss) events.push({ type: 'freezeResisted', id: target.id, source });
  return false;
}

// ---- Bounce target: score every living, not-yet-visited enemy from the current point (real field coordinates).
// Lower = better: distance, minus back-line depth, threat and ranged/flying bonus. Back-line enemies are reachable.
export function pickBounceTarget(run, from, visited) {
  const w = V18.combat.bounce;
  const cands = living(run).filter((e) => !visited.has(e.id));
  if (!cands.length) return null;
  const score = (e) => w.wDist * Math.hypot(e.x - from.x, e.y - from.y) - w.wBack * e.x - w.wThreat * (e.frozen ? 0 : threatScore(e)) - w.wRanged * (isRangedLike(e) ? 1 : 0);
  cands.sort((a, b) => score(a) - score(b) || a.id - b.id);
  return cands[0];
}

// V1.8-C dynamic limits. The per-root budget is the exact number of derived events the owned abilities can
// legally produce from ONE real ammo (split n + bounce n + multishot n × (1 + its limited split + bounce)), never
// below the fixed floor (bounceQueue). A legal combo therefore never hits it; only a bug (a loop) would.
export function rootBudget(run) {
  const b = levelVal(run, 'bounce')?.n || 0;
  const sp = levelVal(run, 'split_shot')?.n || 0;
  const m = levelVal(run, 'multishot')?.n || 0;
  const legal = sp + b + m * (1 + allowance(SOURCE.MULTISHOT, 'split', sp) + allowance(SOURCE.MULTISHOT, 'bounce', b));
  return Math.min(V18.limits.rootHardMax, Math.max(V18.limits.bounceQueue, legal));
}
// Secondary (area) events per volley: the most the real ammo of THIS volley can legally cause (each real hit:
// AD splash 4, natural burst bomb/frost targets; Bounce Special lets every hop carry the natural effect), never
// below the fixed floor. Secondary hits never chain, so the cap is a safety net, not a gameplay limit.
export function secondaryCap(run, shots) {
  const real = shots.filter((s) => !s.isBonus && s.canProc !== false).length;
  const hops = 1 + (hasSpecial(run, 'bounce') ? levelVal(run, 'bounce')?.n || 0 : 0);
  const nat = Math.max(V18.ammo.bomb.aoeMaxTargets, hasSpecial(run, 'frostbite') ? V18.combat.frostburst.maxTargets : 0);
  const perShot = (hasSpecial(run, 'attack_damage') ? 4 : 0) + hops * nat + 2; // +2: equipment pan area
  return Math.min(V18.limits.secondaryHardMax, Math.max(V18.limits.secondaryPerTurn, real * perShot));
}

function budgetOk(ctx, dc) {
  ctx.budget[dc.rootShotId] = (ctx.budget[dc.rootShotId] || 0) + 1;
  if (ctx.budget[dc.rootShotId] > (ctx.rootMax ?? V18.limits.bounceQueue)) {
    run_capped(ctx);
    return false;
  }
  return true;
}
function run_capped(ctx) {
  ctx.capped = (ctx.capped || 0) + 1;
  if (ctx.runRef) ctx.runRef.stats.cappedEvents = (ctx.runRef.stats.cappedEvents || 0) + 1; // V1.8-C: counted per battle
}

// Bounce chain of one attack: n hops, each ratio × the parent attack's computed damage (not diminishing).
function bounceChain(run, chapter, ctx, parent, start, oil, baseDmg, n, ratio, natural) {
  let cur = start;
  for (let k = 0; k < n && !ctx.victory; k++) {
    const t = pickBounceTarget(run, cur, parent.visitedTargets);
    if (!t) break; // nothing left that this root shot has not visited: no bounce, never the same enemy again
    const dc = makeDamageContext({ rootShotId: parent.rootShotId, sourceType: SOURCE.BOUNCE, projectileType: oil, primaryTarget: parent.primaryTarget, parentAttackId: parent.attackId, isSecondary: true, visitedTargets: parent.visitedTargets, attackId: `${parent.attackId}b${k + 1}` });
    if (!budgetOk(ctx, dc)) break;
    parent.visitedTargets.add(t.id);
    parent.procMask |= PROC.BOUNCE;
    const hit = projectileHit(run, chapter, ctx, dc, t, qpos(baseDmg * ratio));
    run.stats.bounces = (run.stats.bounces || 0) + 1;
    ctx.events.push({ type: 'bounce', rootShotId: dc.rootShotId, parentId: dc.parentAttackId, hop: k + 1, oil, fromId: cur.id, fromX: cur.x, fromY: cur.y, targetId: t.id, toX: t.x, toY: t.y, damage: hit.dmg, ...hit.r, hp: t.hp, shield: t.shield, ...(hit.mods.length ? { mods: hit.mods } : {}) });
    proc(run, 'bounce');
    const at = { id: t.id, x: t.x, y: t.y };
    if (t.hp <= 0) killEnemy(run, chapter, t, 'bounce', ctx);
    if (ctx.victory) break;
    if (natural && oil !== 'normal') naturalEffect(run, chapter, ctx, dc, oil, t, at, qpos(baseDmg * ratio), hit.frozenBefore, hit.dmg);
    cur = at;
  }
}

// Split Shot: n fragments from the hit point in evenly spread directions (+ seeded jitter). Each hits the FIRST
// living enemy inside its corridor up to `range` (real coordinates) or misses. Special: fragments home onto the
// chef's main target (re-targeted when it died). Fragments never split, bounce or multishot again.
function splitShot(run, chapter, ctx, parent, at, hitId, baseDmg, n, ratio) {
  const cfg = V18.combat.split;
  const homing = hasSpecial(run, 'split_shot');
  const dmg = qpos(baseDmg * ratio);
  const base = combatRoll(run) * Math.PI * 2;
  parent.procMask |= PROC.SPLIT;
  for (let j = 0; j < n && !ctx.victory; j++) {
    const ang = base + (j * Math.PI * 2) / n + (combatRoll(run) - 0.5) * cfg.jitter;
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    const dc = makeDamageContext({ rootShotId: parent.rootShotId, sourceType: SOURCE.SPLIT, projectileType: 'normal', primaryTarget: parent.primaryTarget, parentAttackId: parent.attackId, isSecondary: true, attackId: `${parent.attackId}s${j + 1}` });
    if (!budgetOk(ctx, dc)) break;
    let t = null;
    if (homing) {
      const p = parent.primaryTarget;
      t = p && !p.dead && !p.escaped ? p : selectTarget(run);
    } else {
      let best = Infinity;
      for (const e of living(run)) {
        if (e.id === hitId) continue; // a fragment flies AWAY from the enemy it burst on
        const vx = e.x - at.x;
        const vy = e.y - at.y;
        const along = vx * dx + vy * dy;
        if (along <= 0 || along > cfg.range) continue;
        const perp = Math.abs(vx * dy - vy * dx);
        if (perp > cfg.corridor) continue;
        if (along < best || (along === best && e.id < t.id)) {
          best = along;
          t = e;
        }
      }
    }
    run.stats.fragments = (run.stats.fragments || 0) + 1;
    if (!t) {
      run.stats.fragMisses = (run.stats.fragMisses || 0) + 1;
      const toX = Math.max(0, Math.min(1, at.x + dx * cfg.range));
      const toY = Math.max(0, Math.min(1, at.y + dy * cfg.range));
      ctx.events.push({ type: 'fragment', rootShotId: dc.rootShotId, parentId: dc.parentAttackId, idx: j + 1, dir: +ang.toFixed(3), fromX: at.x, fromY: at.y, toX: +toX.toFixed(4), toY: +toY.toFixed(4), targetId: null, miss: true });
      continue;
    }
    const hit = projectileHit(run, chapter, ctx, dc, t, dmg);
    ctx.events.push({ type: 'fragment', rootShotId: dc.rootShotId, parentId: dc.parentAttackId, idx: j + 1, dir: +ang.toFixed(3), fromX: at.x, fromY: at.y, toX: t.x, toY: t.y, targetId: t.id, homing, damage: hit.dmg, ...hit.r, hp: t.hp, shield: t.shield, ...(hit.mods.length ? { mods: hit.mods } : {}) });
    proc(run, 'split_shot');
    if (t.hp <= 0) killEnemy(run, chapter, t, 'split', ctx);
  }
}

// ---- Knockback: a REAL position change (force × step × stepMult), heavy / elite / boss resistance, field bound,
// per-volley cap (no permanent lock). Lava Special doubles the force. Special: a really pushed enemy freezes once
// (control resistance). A ranged / flying prep is cancelled only by a displacement ≥ interruptMin.
function knockback(run, chapter, ctx, dc, e, force) {
  if (e.dead || e.escaped || !(force > 0)) return;
  const c = V18.combat.knockback;
  const lavaMult = hasSpecial(run, 'floor_is_lava') ? AB18_BY_ID.floor_is_lava.special.knockMult : 1;
  let d = force * FIELD.step * c.stepMult * lavaMult;
  if (e.boss) {
    if (e.lastKnockAction != null && (e.acts || 0) - e.lastKnockAction < c.bossEvery) {
      ctx.events.push({ type: 'knockResisted', id: e.id, rootShotId: dc.rootShotId });
      return;
    }
    d *= c.bossMult;
  } else if (isBigEnemy(e)) d *= c.heavyMult;
  if (e.kvSeq !== run.volleySeq) {
    e.kvSeq = run.volleySeq;
    e.kvDist = 0;
  }
  d = Math.min(d, c.volleyMaxSteps * FIELD.step * lavaMult - (e.kvDist || 0));
  const toX = Math.min(FIELD.knockbackMaxX, e.x + Math.max(0, d));
  const moved = +(toX - e.x).toFixed(4);
  if (moved < c.minMove) return;
  const fromX = e.x;
  e.x = +toX.toFixed(4);
  e.kvDist = (e.kvDist || 0) + moved;
  if (e.boss) e.lastKnockAction = e.acts || 0;
  if (e.contactState === 'strike' && e.x > FIELD.contactX + 1e-6) e.contactState = null;
  dc.procMask |= PROC.KNOCKBACK;
  run.stats.knockbacks = (run.stats.knockbacks || 0) + 1;
  const cancelled = moved >= c.interruptMin ? onDisplaced(e) : false;
  ctx.events.push({ type: 'knockback', id: e.id, fromX, toX: e.x, moved, rootShotId: dc.rootShotId, source: 'knockback', cancelled });
  if (cancelled) ctx.events.push({ type: 'specialCancel', id: e.id, kind: attackOf(e)?.kind });
  proc(run, 'knockback');
  // Yer Lav: a forced displacement counts as movement
  lavaHit(run, chapter, ctx, e, moved, true);
  if (e.dead || ctx.victory) return;
  if (hasSpecial(run, 'knockback')) {
    // control resistance on the enemy's own action clock: normal at most every `freezeEvery` actions, a boss at
    // most every BOSS_FREEZE_EVERY actions (independent of its phase counter)
    const every = e.boss ? Math.max(BOSS_FREEZE_EVERY, e.freezeEvery || 0) : V18.combat.control.freezeEvery;
    const ok = e.lastCtlFreeze == null || (e.acts || 0) - e.lastCtlFreeze >= every;
    if (ok && !e.frozen) {
      e.frozen = true;
      e.lastCtlFreeze = e.acts || 0;
      ctx.events.push({ type: 'freeze', id: e.id, boss: !!e.boss, source: 'knockback_special' });
      proc(run, 'knockback_special');
    }
  }
}

// ---- Floor is Lava: a wounded GROUND enemy takes pct × the chef's base attack per standard step it moved.
// Flying enemies are immune; stationary enemies take nothing; only real position changes count.
export function chefBaseAttack(run) {
  return boostedDamage(run, qpos(((OILS.normal?.damage ?? 1) + (run.perm?.weaponBase || 0)) * attackMult(run)));
}
function lavaHit(run, chapter, ctx, e, dist, forced = false) {
  const pct = levelVal(run, 'floor_is_lava');
  if (!pct || !(dist > 1e-6) || e.dead || e.escaped || isFlying(e) || !e.wounded) return;
  const dmg = Math.min(V18.limits.shotDamageMax, qpos(pct * chefBaseAttack(run) * (dist / FIELD.step)));
  const r = applyDamage(e, dmg);
  run.stats.damageDealt = add(run.stats.damageDealt, dealt(r));
  run.stats.lavaDmg = add(run.stats.lavaDmg || 0, dealt(r));
  ctx.events.push({ type: 'lava', id: e.id, damage: dmg, dist: +dist.toFixed(4), forced, ...r, hp: e.hp, shield: e.shield });
  proc(run, 'floor_is_lava');
  if (e.hp <= 0) killEnemy(run, chapter, e, 'lava', ctx);
}
// Enemy-phase entry (EnemyDirector, after an actor's own movement). Returns { events, victory }.
export function resolveLava(run, chapter, e, dist) {
  const ctx = makeCtx(run, false);
  lavaHit(run, chapterFor(run, chapter), ctx, e, dist, false);
  return { events: ctx.events, victory: ctx.victory };
}

/**
 * Resolve a full volley.
 * shots: [{ oil:'normal'|'big'|'bomb'|'cold', isBonus, source, canProc?, parentShotId?, copy? }]
 * Returns { events, victory, realFired }.
 */
export function resolveVolley(run, chapter, shots) {
  const ctx = makeCtx(run, true);
  ctx.budget = {};
  const events = ctx.events;
  let nextId = 1;
  const queue = shots.map((s) => ({ canProc: !s.isBonus, parentShotId: null, ...s, id: nextId++ }));
  ctx.rootMax = rootBudget(run);
  ctx.runRef = run;
  ctx.secondaryMax = secondaryCap(run, queue);
  run.turnKills = 0;
  run.turnSecondary = 0;
  run.volleySeq = (run.volleySeq || 0) + 1;
  const adSpecial = hasSpecial(run, 'attack_damage') ? AB18_BY_ID.attack_damage.special : null;
  const bounceLv = levelVal(run, 'bounce');
  const bounceAll = hasSpecial(run, 'bounce');
  const multiLv = levelVal(run, 'multishot');
  const splitLv = levelVal(run, 'split_shot');
  const knockLv = levelVal(run, 'knockback');
  const ccSpecial = hasSpecial(run, 'crit_chance') ? AB18_BY_ID.crit_chance.special : null;
  const cdSpecial = hasSpecial(run, 'crit_damage');

  for (let i = 0; i < queue.length && !ctx.victory; i++) {
    const shot = queue[i];
    const target = selectTarget(run);
    if (!target) {
      events.push({ type: 'fizzle', remaining: queue.length - i });
      break;
    }
    const real = !!shot.canProc;
    const rules = INTERACTIONS[real ? SOURCE.SHOT : SOURCE.BONUS];
    run.shotSeq = (run.shotSeq || 0) + 1;
    const dc = makeDamageContext({ rootShotId: run.shotSeq, sourceType: real ? SOURCE.SHOT : SOURCE.BONUS, projectileType: shot.oil, primaryTarget: target, isPrimary: true, attackId: `r${run.shotSeq}` });
    dc.visitedTargets.add(target.id);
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
    // ---- execution / crit (real root shots only)
    let crit = false;
    let execution = false;
    let forcedCrit = false;
    if (rules.crit) {
      if (shot.oil === 'big' && ccSpecial && rollCrit(run, ccSpecial.executeChance)) {
        execution = true; // Kritik Şansı Özel: 10× real damage, NO crit multiplier on top (bosses included)
        dmg *= ccSpecial.executeMult;
        run.stats.executions = (run.stats.executions || 0) + 1;
        proc(run, 'execution');
      } else {
        // Kritik Hasar Özel: first direct attack after the chef's primary target changed is a guaranteed crit
        forcedCrit = cdSpecial && run.critPrimaryId !== target.id;
        const chance = critChance(run);
        if (forcedCrit || (chance > 0 && rollCrit(run, chance))) {
          crit = true;
          dmg = dmg * critMult(run) + (run.perm.eqCritDmg || 0);
          run.stats.crits = (run.stats.crits || 0) + 1;
          proc(run, forcedCrit ? 'crit_damage_special' : run.perm.eqCrit ? 'eq_weapon_mastery' : 'crit');
        }
      }
      run.critPrimaryId = target.id; // primary history: only real root shots change it (secondary hits never do)
    }
    dc.isCritical = crit;
    dc.isExecution = execution;
    // attack multiplier ONCE (Attack Damage, Power Duo, Star Power, Health Boost Special)
    const mult = attackMult(run);
    if (mult !== 1) bonusParts.push('ab18_attack');
    dmg = Math.min(V18.limits.shotDamageMax, boostedDamage(run, qpos(dmg * mult))); // V1.5 main Damage; numeric safety limit
    const mainDmg = dmg; // derived hits / area effects use the shot's main damage (before per-target modifiers)
    const frozenBefore = !!target.frozen;
    const tm = targetMult(run, target, dc.sourceType, frozenBefore);
    if (tm.m !== 1) dmg = Math.min(V18.limits.shotDamageMax, qpos(dmg * tm.m));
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
      type: 'shot', index: i, shotId: shot.id, rootShotId: dc.rootShotId, parentShotId: shot.parentShotId, oil: shot.oil, isBonus: !!shot.isBonus, copy: !!shot.copy,
      canProc: real, source: shot.source, targetId: target.id, damage: dmg, crit, execution, forcedCrit, bonusParts, ...(tm.parts.length ? { mods: tm.parts } : {}), ...r, hp: target.hp, shield: target.shield,
      ...(shot.recycled ? { recycled: true } : {}),
    });
    const at = { id: target.id, x: target.x, y: target.y };
    if (target.hp <= 0) killEnemy(run, chapter, target, 'shot', ctx);
    if (ctx.victory) break;

    if (real) {
      // natural ammo effect (Frost freeze / Explosive area / Frostbite Special burst)
      if (rules.natural) naturalEffect(run, chapter, ctx, dc, shot.oil, target, at, mainDmg, frozenBefore, dmg);
      // Saldırı Gücü Özel: every real ammo hit splashes aoeRatio × the main damage nearby
      if (adSpecial && rules.splash && !ctx.victory) {
        dc.procMask |= PROC.SPLASH;
        events.push({ type: 'splash', x: at.x, y: at.y, shotId: shot.id, source: 'attack_damage' });
        areaBurst(run, chapter, ctx, 'attack_damage', at, qpos(mainDmg * adSpecial.aoeRatio), AREA_RADIUS, 4, shot.id);
      }
      // Geri İtme: real Normal Oil root shot only (force, not chance)
      if (knockLv && rules.knockback && shot.oil === 'normal' && !ctx.victory) knockback(run, chapter, ctx, dc, target, knockLv);
      // Bölünme: Normal Oil hit point → fragments
      const splitN = shot.oil === 'normal' && splitLv ? allowance(dc.sourceType, 'split', splitLv.n) : 0;
      if (splitN && !ctx.victory) splitShot(run, chapter, ctx, dc, at, target.id, mainDmg, splitN, splitLv.ratio);
      // Sekme: Normal Oil (Special: every ammo) → hops to other enemies (own visitedTargets per root shot)
      const bounceN = bounceLv && (shot.oil === 'normal' || bounceAll) ? allowance(dc.sourceType, 'bounce', bounceLv.n) : 0;
      if (bounceN && !ctx.victory) bounceChain(run, chapter, ctx, dc, at, shot.oil, mainDmg, bounceN, bounceLv.ratio, bounceAll);
      // Çoklu Atış: extra Normal Oil shots (no ammo used), each with LIMITED bounce / split of its own
      const multiN = shot.oil === 'normal' && multiLv && rules.multishot ? multiLv.n : 0;
      for (let m = 0; m < multiN && !ctx.victory; m++) {
        const p = dc.primaryTarget;
        const t = p && !p.dead && !p.escaped ? p : selectTarget(run); // re-targeted when the primary died
        if (!t) break;
        const ec = makeDamageContext({ rootShotId: dc.rootShotId, sourceType: SOURCE.MULTISHOT, projectileType: 'normal', primaryTarget: t, parentAttackId: dc.attackId, isSecondary: true, attackId: `${dc.attackId}m${m + 1}` });
        if (!budgetOk(ctx, ec)) break;
        ec.visitedTargets.add(t.id);
        dc.procMask |= PROC.MULTISHOT;
        const base = qpos(mainDmg * multiLv.ratio);
        const hit = projectileHit(run, chapter, ctx, ec, t, base);
        run.stats.multishots = (run.stats.multishots || 0) + 1;
        events.push({ type: 'multishot', rootShotId: ec.rootShotId, extra: m + 1, oil: 'normal', targetId: t.id, retarget: t !== p, damage: hit.dmg, ...hit.r, hp: t.hp, shield: t.shield, ...(hit.mods.length ? { mods: hit.mods } : {}) });
        proc(run, 'multishot');
        const eat = { id: t.id, x: t.x, y: t.y };
        if (t.hp <= 0) killEnemy(run, chapter, t, 'multishot', ctx);
        if (ctx.victory) break;
        const sN = splitLv ? allowance(SOURCE.MULTISHOT, 'split', splitLv.n) : 0;
        if (sN) splitShot(run, chapter, ctx, ec, eat, t.id, hit.dmg, sN, splitLv.ratio);
        const bN = bounceLv ? allowance(SOURCE.MULTISHOT, 'bounce', bounceLv.n) : 0;
        if (bN && !ctx.victory) bounceChain(run, chapter, ctx, ec, eat, 'normal', hit.dmg, bN, bounceLv.ratio, false);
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

// Reflect damage on the enemy that hit the chef (same damage/death authority). Reflect / spikes are never
// reflected again and never trigger abilities (no ctx.chains).
export function resolveReflect(run, chapter, e, dmg, kind = 'reflect') {
  const ctx = makeCtx(run, false);
  const r = applyDamage(e, dmg);
  run.stats.damageDealt = add(run.stats.damageDealt, dealt(r));
  if (kind === 'spike') run.stats.spikeDmg = add(run.stats.spikeDmg || 0, dealt(r));
  else run.stats.reflectDmg = add(run.stats.reflectDmg || 0, dealt(r));
  ctx.events.push({ type: kind, id: e.id, damage: dmg, ...r, hp: e.hp, shield: e.shield, x: e.x, y: e.y });
  proc(run, kind);
  if (e.hp <= 0) killEnemy(run, chapter, e, kind, ctx);
  return { events: ctx.events, victory: ctx.victory };
}

// Dikenli Zırh reaction to one enemy attack that really took chef HP (never when fully blocked by a shield).
// Reflect: pct × hpLoss to the attacker. Special: spikes (spikeRatio × hpLoss) to the nearest enemies near the chef.
export function spikedReaction(run, chapter, attacker, hpLoss) {
  const out = { events: [], victory: false };
  if (!(hpLoss > 0)) return out;
  const pct = levelVal(run, 'spiked_armor');
  const legacy = run.reflectDamage || 0; // V1.7 test hook (flat reflect), only when the ability is not owned
  const push = (rr) => {
    out.events.push(...rr.events);
    if (rr.victory) out.victory = true;
  };
  if (attacker && !attacker.dead && (pct || legacy)) push(resolveReflect(run, chapter, attacker, pct ? qpos(hpLoss * pct) : legacy));
  if (!out.victory && hasSpecial(run, 'spiked_armor')) {
    const s = AB18_BY_ID.spiked_armor.special;
    const chef = { id: -1, x: FIELD.chefX, y: 0.5 };
    const near = withinRadius(run, chef, s.maxTargets, V18.combat.spikes.radius, attacker ? [attacker.id] : []);
    for (const t of near) {
      if (out.victory) break;
      out.events.push({ type: 'spikeThrow', fromX: chef.x, fromY: chef.y, targetId: t.id, toX: t.x, toY: t.y });
      push(resolveReflect(run, chapter, t, qpos(hpLoss * s.spikeRatio), 'spike'));
    }
  }
  return out;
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
  for (const b of real) shots.push({ oil: b.oil, isBonus: false, canProc: true, source: 'pot', ballId: b.ballId, ...(b.copy ? { copy: true } : {}), ...(b.recycled ? { recycled: true } : {}) });
  if (real.length === 0) shots.push({ oil: 'normal', isBonus: true, canProc: false, source: 'guarantee' });
  return shots;
}
