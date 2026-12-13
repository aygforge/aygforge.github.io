// SkillsV18 — V1.8 savaş içi yetenekleri ve yıldız ekonomisi (V1.8-A çekirdeği).
//  - Savaş içi para birimleri: run.yellowStars / run.redStars. 0'dan başlar, yalnız tencereden FİZİKSEL olarak
//    yakalanan yıldızlarla artar, dalgalar arasında korunur, savaşta harcanır, savaş bitince yok olur.
//    Kalıcı para (bahşiş, elmas, premium) ya da bölüm yıldızlarıyla hiçbir bağı yoktur.
//  - Yetenek seviyesi: run.skills[id] = { lv: 0..3, sp: false }. Sıra L1 → L2 → L3 → Özel (atlama yok).
//  - Fiyat: L1 ücretsiz, L2 1 sarı, L3 3 sarı, Özel 1 kırmızı (V18.prices).
//  - Satın alma atomiktir: teklif kimliği (offer.seq) + teklif kapanışı aynı çağrıda; çift dokunma, eski teklif,
//    sahne değişimi ya da yeniden açılış ikinci kez satın alamaz.
//  - Teklif üreteci kendi seeded akışını (run.skillRng) kullanır: kayıt/yükleme sonrası aynı sonuç.
import { V18 } from '../data/v18/balance_v18.js';
import { AB18_BY_ID, AB18_ACTIVE } from '../data/v18/abilities_v18.js';
import { LADLE } from '../data/content.js';
import { ladleWidthBonus } from './Equipment.js';
import { Rng } from '../core/rng.js';
import { q, add, sub, mul } from '../core/fixed.js';
import { AMMO_ORIGIN } from '../data/v18/interactions_v18.js';

// ---------------------------------------------------------------- state
export function initV18(run, seed = run.seed || 1) {
  run.v18 = 1;
  if (run.yellowStars == null) run.yellowStars = 0;
  if (run.redStars == null) run.redStars = 0;
  if (!run.skills || typeof run.skills !== 'object') run.skills = {};
  if (!run.skillRng) run.skillRng = ((seed ^ 0x5bd1e995) >>> 0) || 7;
  if (!Array.isArray(run.purchases)) run.purchases = [];
  if (!Array.isArray(run.bonusIds)) run.bonusIds = []; // last collected bonus ball ids (double-reward guard)
  if (run.baseMaxHp == null) run.baseMaxHp = run.chef?.maxHp ?? 5;
  // V1.8-B savaş durumu (kayıtla birlikte saklanır; V1.8-A kayıtları nötr değerlerle açılır)
  if (run.critPrimaryId === undefined) run.critPrimaryId = null; // Kritik Hasar Özel: son ana hedef
  if (run.lsReviveUsed == null) run.lsReviveUsed = false; // Can Çalma Özel: savaş başına bir dönüş
  if (run.lifestealHealed == null) run.lifestealHealed = 0;
  if (run.shotSeq == null) run.shotSeq = 0; // kök atış kimliği (rootShotId)
  if (run.volleySeq == null) run.volleySeq = 0;
  if (!run.combatRng) run.combatRng = ((seed ^ 0x27d4eb2f) >>> 0) || 11; // bölünme açıları (teklif akışını etkilemez)
  run.stats ||= {};
  for (const k of ['yellowEarned', 'redEarned', 'yellowSpent', 'redSpent', 'healPickups', 'healPickupHp', 'converted', 'copies', 'bombs',
    'executions', 'bounces', 'multishots', 'fragments', 'fragMisses', 'knockbacks', 'lavaDmg', 'lifestealHp', 'recycled', 'reflectDmg', 'spikeDmg', 'frostbursts']) run.stats[k] ??= 0;
  return run;
}

export const skillLv = (run, id) => run.skills?.[id]?.lv || 0;
export const hasSpecial = (run, id) => !!run.skills?.[id]?.sp;
export const levelVal = (run, id) => {
  const l = skillLv(run, id);
  return l ? AB18_BY_ID[id].levels[l - 1] : null;
};

// next buyable tier of an ability, or null when fully upgraded (L3 + special)
export function nextTier(run, id) {
  const a = AB18_BY_ID[id];
  if (!a?.active) return null;
  const l = skillLv(run, id);
  if (l < 3) return l + 1;
  return hasSpecial(run, id) ? null : 'special';
}
export const priceOf = (tier) => V18.prices[tier] || null;
export function canAfford(run, tier) {
  const p = priceOf(tier);
  return !!p && run.yellowStars >= p.yellow && run.redStars >= p.red;
}

// ---------------------------------------------------------------- derived combat values
export function attackPct(run) {
  return (levelVal(run, 'attack_damage') || 0) + (levelVal(run, 'power_duo')?.dmg || 0);
}
export function maxHpPct(run) {
  return (levelVal(run, 'health_boost') || 0) + (levelVal(run, 'power_duo')?.hp || 0);
}
export function clawPct(run) {
  return levelVal(run, 'claw_size') || 0;
}
// V1.8-B Yıldız Gücü: harcanmamış (sarı + kırmızı) yıldız başına saldırı yüzdesi. Sınırsız; anında güncellenir.
export function starPowerPct(run) {
  const per = hasSpecial(run, 'star_power') ? AB18_BY_ID.star_power.special.perStar : levelVal(run, 'star_power') || 0;
  return per * ((run.yellowStars || 0) + (run.redStars || 0));
}
// V1.8-B Kritik: toplam şans (ekipman + Kritik Şansı) en fazla %100; çarpan = 2 × (1 + Kritik Hasar)
export function critChance(run) {
  return Math.min(V18.combat.critChanceMax, (run.perm?.eqCrit || 0) + (levelVal(run, 'crit_chance') || 0));
}
export function critMult(run) {
  return V18.combat.critBaseMult * (1 + (levelVal(run, 'crit_damage') || 0));
}
// Attack multiplier for every attack damage (shots, explosions, special AoE). Global % bonuses are additive and
// applied ONCE per attack (derived hits — bounce, extra shot, fragment, AoE — reuse the root's computed damage).
export function attackMult(run) {
  let m = 1 + attackPct(run) + starPowerPct(run);
  if (hasSpecial(run, 'health_boost')) {
    const s = AB18_BY_ID.health_boost.special;
    if (run.chef.hp < run.chef.maxHp * s.hpBelow) m *= s.dmgMult;
  }
  return m;
}

// Max HP from the battle's base max HP; ONLY the newly added max HP is added to the current HP (no full heal).
export function recomputeMaxHp(run) {
  const target = q(run.baseMaxHp * (1 + maxHpPct(run)));
  const delta = sub(target, run.chef.maxHp);
  run.chef.maxHp = target;
  if (delta > 0) run.chef.hp = add(run.chef.hp, delta);
  if (run.chef.hp > run.chef.maxHp) run.chef.hp = run.chef.maxHp;
  return delta;
}

// Battle heal limit. Mode rule healMult (Son Nefes) keeps its V1.5 meaning: a share of the classic 12-point cap.
export function healLimit(run) {
  return run.rules?.healMult ? Math.floor(V18.limits.modeHealBase * run.rules.healMult) : V18.limits.healPerBattle;
}
// V1.8-B Can Çalma: öldürme başına maksimum canın yüzdesi; ayrı ayarlanabilir savaş sınırı (maks. can × katsayı)
// + mod iyileşme kuralı (Son Nefes) healChef içinde ayrıca uygulanır.
export function lifestealHeal(run) {
  const pct = levelVal(run, 'lifesteal');
  if (!pct) return 0;
  const cap = q(run.chef.maxHp * V18.combat.lifesteal.battleCapMaxHp);
  const room = Math.max(0, sub(cap, run.lifestealHealed || 0));
  const want = Math.min(q(run.chef.maxHp * pct), room);
  if (want <= 0) return 0;
  const gain = healChef(run, want, 'lifesteal');
  run.lifestealHealed = add(run.lifestealHealed || 0, gain);
  return gain;
}

// One limited heal path (health pickup, future lifesteal…). 2-decimal precise, never above max HP.
export function healChef(run, amount, source = null) {
  const room = Math.max(0, sub(healLimit(run), run.healed || 0));
  const gain = Math.max(0, Math.min(q(amount), room, sub(run.chef.maxHp, run.chef.hp)));
  if (gain <= 0) return 0;
  run.chef.hp = add(run.chef.hp, gain);
  run.healed = add(run.healed || 0, gain);
  run.stats.heals = add(run.stats.heals || 0, gain);
  if (source) {
    run.stats.procs ||= {};
    run.stats.procs[source] = (run.stats.procs[source] || 0) + 1;
  }
  return gain;
}

// Ladle parameters: permanent width/capacity/equipment + Geniş Kepçe (a REAL collider radius change).
export function ladleParams(run) {
  const claw = clawPct(run);
  return {
    radius: +(LADLE.radius * run.perm.width * (1 + ladleWidthBonus(run.perm.equip)) * (1 + claw)).toFixed(3),
    capacity: Math.max(run.rules?.capDelta ? run.rules.capMin ?? 2 : 0, run.perm.capacity + (run.rules?.capDelta || 0)),
    period: LADLE.swingPeriod,
    rimLift: LADLE.rimBase,
  };
}

// ---------------------------------------------------------------- seeded stream
function withRng(run, fn) {
  const r = new Rng(1);
  r.state = run.skillRng >>> 0 || 7;
  const out = fn(r);
  run.skillRng = r.state;
  return out;
}
export const skillRoll = (run) => withRng(run, (r) => r.next());

// ---------------------------------------------------------------- offers
// Up to 3 DISTINCT abilities, each with its next tier. Specials only after L3. Fully upgraded abilities never
// return. A free (L1) card is guaranteed when one exists. `avoid` = ids of the replaced offer (reroll).
// V1.8-C offer algorithm: weighted draw without replacement (seeded, run.skillRng). Early offers are mostly free L1
// cards; later ones favour upgrades of owned abilities, eligible Specials and new abilities that synergise with the
// build, while unrelated new abilities stay possible (alternatives). An owned, upgradable ability that was not shown
// gains weight every offer it missed (anti bad-RNG; never a guarantee of the same cards). Maxed abilities are never
// offered; a card the stars cannot pay right now is down-weighted (it still shows up as a goal, purchase is blocked).
// One free L1 card stays in every offer while any L1 exists (free option); "keep stars" stays available in the UI.
export function offerWeight(run, id, early) {
  const w = V18.cards.weights;
  const tier = nextTier(run, id);
  if (tier == null) return 0;
  const owned = skillLv(run, id) > 0;
  let x;
  if (tier === 'special') x = w.special;
  else if (owned) x = w.upgrade + (run.offerMiss?.[id] || 0) * w.missStep;
  else {
    x = early ? w.newEarly : w.newLate;
    if (!early && (SYNERGY[id] || []).some((o) => skillLv(run, o) > 0)) x += w.synergy;
  }
  if (tier !== 1 && !canAfford(run, tier)) x *= w.unaffordable;
  return x;
}
// Build synergies (real interactions, used only to weight offers)
export const SYNERGY = {
  bounce: ['split_shot', 'attack_damage', 'frostbite', 'multishot'],
  split_shot: ['bounce', 'attack_damage', 'multishot'],
  attack_damage: ['bounce', 'split_shot', 'star_power', 'claw_size'],
  crit_chance: ['crit_damage', 'multishot'],
  crit_damage: ['crit_chance', 'multishot'],
  multishot: ['crit_chance', 'crit_damage', 'recycling', 'claw_size', 'bounce', 'split_shot'],
  frostbite: ['bounce', 'knockback', 'power_duo'],
  knockback: ['frostbite', 'floor_is_lava', 'bounce'],
  floor_is_lava: ['knockback'],
  recycling: ['claw_size', 'multishot', 'lifesteal'],
  claw_size: ['recycling', 'multishot', 'star_power', 'power_duo'],
  star_power: ['claw_size', 'attack_damage'],
  power_duo: ['claw_size', 'frostbite'],
  health_boost: ['lifesteal', 'spiked_armor'],
  lifesteal: ['health_boost', 'spiked_armor', 'recycling'],
  spiked_armor: ['health_boost', 'lifesteal'],
};

export function makeOffer18(run, { avoid = [] } = {}) {
  const pool = AB18_ACTIVE.filter((id) => nextTier(run, id) != null);
  if (!pool.length) return [];
  const n = Math.min(V18.cards.offerSize, pool.length);
  const early = (run.choiceCount || 0) <= V18.cards.earlyOffers;
  return withRng(run, (r) => {
    // reroll: abilities that were just shown are left out while enough others remain
    let cand = pool;
    if (avoid.length && pool.filter((id) => !avoid.includes(id)).length >= n) cand = pool.filter((id) => !avoid.includes(id));
    const weights = new Map(cand.map((id) => [id, offerWeight(run, id, early)]));
    const pick = [];
    while (pick.length < n && weights.size) {
      let total = 0;
      for (const v of weights.values()) total += v;
      let roll = r.next() * total;
      let chosen = null;
      for (const [id, v] of weights) {
        roll -= v;
        if (roll < 0) {
          chosen = id;
          break;
        }
      }
      chosen ??= [...weights.keys()].at(-1);
      pick.push(chosen);
      weights.delete(chosen);
    }
    // free option: one L1 card whenever an L1 exists
    if (!pick.some((id) => nextTier(run, id) === 1)) {
      const l1 = cand.filter((id) => nextTier(run, id) === 1 && !pick.includes(id));
      if (l1.length) pick[pick.length - 1] = l1[Math.floor(r.next() * l1.length)];
    }
    // anti bad-RNG bookkeeping: owned upgradable abilities not shown this time gain weight next time
    run.offerMiss ||= {};
    for (const id of pool) {
      if (skillLv(run, id) <= 0) continue;
      run.offerMiss[id] = pick.includes(id) ? 0 : (run.offerMiss[id] || 0) + 1;
    }
    return pick.map((id) => {
      const tier = nextTier(run, id);
      return { id, tier, price: { ...priceOf(tier) } };
    });
  });
}

export function openOffer(run, kind, extra = {}) {
  const cards = makeOffer18(run, { avoid: extra.avoid || [] });
  if (!cards.length) return null;
  run.offerSeq = (run.offerSeq || 0) + 1;
  run.offer = { seq: run.offerSeq, kind, cards, closed: false, wave: run.wave, ...(extra.preview ? { preview: extra.preview } : {}) };
  return run.offer;
}

// Card state for the UI (affordability is always computed from the current stars)
export function offerView(run) {
  const o = run.offer;
  if (!o) return null;
  return {
    seq: o.seq,
    kind: o.kind,
    preview: o.preview || null,
    cards: o.cards.map((c) => ({ ...c, affordable: canAfford(run, c.tier), valid: nextTier(run, c.id) === c.tier })),
    anyAffordable: o.cards.some((c) => canAfford(run, c.tier) && nextTier(run, c.id) === c.tier),
  };
}

// Atomic purchase. Returns { ok, reason?, id, tier }.
export function buyCard(run, seq, id) {
  const o = run.offer;
  if (!o || o.closed) return { ok: false, reason: 'no_offer' };
  if (seq == null || seq !== o.seq) return { ok: false, reason: 'stale' };
  const card = o.cards.find((c) => c.id === id);
  if (!card) return { ok: false, reason: 'not_offered' };
  if (nextTier(run, id) !== card.tier) return { ok: false, reason: 'tier' }; // order L1 → L2 → L3 → Special
  if (card.tier === 'special' && skillLv(run, id) < 3) return { ok: false, reason: 'tier' };
  const p = priceOf(card.tier);
  if (run.yellowStars < p.yellow || run.redStars < p.red) return { ok: false, reason: 'funds' };
  // ---- commit (single synchronous step)
  o.closed = true;
  run.yellowStars -= p.yellow;
  run.redStars -= p.red;
  run.stats.yellowSpent += p.yellow;
  run.stats.redSpent += p.red;
  const s = (run.skills[id] ||= { lv: 0, sp: false });
  if (card.tier === 'special') s.sp = true;
  else s.lv = card.tier;
  run.purchases.push({ seq: o.seq, id, tier: card.tier, yellow: p.yellow, red: p.red, wave: run.wave });
  if (id === 'health_boost' || id === 'power_duo') recomputeMaxHp(run);
  return { ok: true, id, tier: card.tier };
}

// Keep the stars and close the offer without buying.
export function skipOffer(run, seq) {
  const o = run.offer;
  if (!o || o.closed || seq !== o.seq) return false;
  o.closed = true;
  return true;
}

// ---- "Get All" infrastructure (NOT an active feature in V1.8-A: V18.cards.getAll.enabled = false)
export function getAllAvailable(run) {
  return !!V18.cards.getAll.enabled && !!run.offer && !run.offer.closed;
}

// ---------------------------------------------------------------- catch processing
// Physical bonus objects + ammo transforms for one catch. `caught` = [{ id, type }]. Returns a summary.
// Bonus objects are counted/healed here and NEVER enter the ammo queue. Every ball id is rewarded once.
export function collectCatch(run, caught) {
  const out = { yellow: 0, red: 0, heal: 0, healItems: 0, converted: [], copies: [], ammo: [] };
  const seen = run.bonusIds;
  for (const b of caught) {
    const t = b.type;
    if (t === 'yellow_star' || t === 'red_star' || t === 'health_pickup') {
      if (seen.includes(b.id)) continue; // never reward twice
      seen.push(b.id);
      if (seen.length > 64) seen.shift();
      if (t === 'yellow_star') {
        run.yellowStars++;
        run.stats.yellowEarned++;
        out.yellow++;
      } else if (t === 'red_star') {
        run.redStars++;
        run.stats.redEarned++;
        out.red++;
      } else {
        const gain = healChef(run, mul(run.chef.maxHp, V18.bonus.health_pickup.healPct), 'health_pickup');
        run.stats.healPickups++;
        run.stats.healPickupHp = add(run.stats.healPickupHp, gain);
        out.heal = add(out.heal, gain);
        out.healItems++;
      }
      continue;
    }
    if (t === 'bell') continue; // seasonal Golden Bell: counted by the controller
    let oil = t;
    // Geniş Kepçe Özel: a caught normal oil may turn into Explosive / Frost oil (seeded)
    if (oil === 'normal' && hasSpecial(run, 'claw_size') && skillRoll(run) < AB18_BY_ID.claw_size.special.convertChance) {
      oil = skillRoll(run) < 0.5 ? 'bomb' : 'cold';
      out.converted.push({ id: b.id, to: oil });
      run.stats.converted++;
    }
    out.ammo.push({ oil, ballId: b.id });
    // Çifte Güç Özel: caught Large / Explosive / Frost oil gets ONE extra copy (a copy never copies)
    if (hasSpecial(run, 'power_duo') && AMMO_ORIGIN.caught.copyable && (oil === 'big' || oil === 'bomb' || oil === 'cold')) {
      out.ammo.push({ oil, ballId: null, copy: true });
      out.copies.push({ id: b.id, oil });
      run.stats.copies++;
    }
  }
  return out;
}
