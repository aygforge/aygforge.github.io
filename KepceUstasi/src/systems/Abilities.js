// Abilities — koşu içi yetenekler (V1.5 Phase 04): 48 temel + 12 evrim, 6 dal, rarity ağırlıklı 3 kart teklif,
// garanti evrim kuyruğu, 2/4 set bonusları, savaş iyileşme sınırı. Kart metni ve mekanik aynı değer
// tablosunu (ABILITY_VALUES) kullanır. Bütün savaş modları (bölüm, zindan, boss mutfağı, kule, etkinlik)
// aynı RunController → bu API'yi kullanır.
import {
  ABILITIES, ABILITY_BY_ID, ABILITY_VALUES, LADLE, COMBAT_CARD_CATS, SKILL_WAVES, BASE_ABILITIES, EVOLUTIONS,
  RARITY, SET_BONUSES, LIMITS, ELEMENT_CARDS, BRANCHES,
} from '../data/content.js';
import { ladleWidthBonus } from './Equipment.js';

const AV = ABILITY_VALUES;
export const lv = (run, id) => run.abilities[id] || 0;
export const val = (run, id) => (lv(run, id) ? AV[id][lv(run, id) - 1] : null);
export const hasSet = (run, id) => !!(run.sets && run.sets[id]);

function procCount(run, id) {
  if (!run.stats.procs) run.stats.procs = {};
  run.stats.procs[id] = (run.stats.procs[id] || 0) + 1;
}

// ---------------- healing (one limited path for every ability heal) ----------------
export function healLimit(run) {
  const base = LIMITS.healPerBattle + (lv(run, 'elixir_of_life') ? 4 : 0);
  return run.rules?.healMult ? Math.floor(base * run.rules.healMult) : base; // V1.5 Phase 05 Son Nefes
}
export function healChef(run, amount, source = null) {
  const room = Math.max(0, healLimit(run) - (run.healed || 0));
  const gain = Math.max(0, Math.min(amount, room, run.chef.maxHp - run.chef.hp));
  run.chef.hp += gain;
  run.healed = (run.healed || 0) + gain;
  run.stats.heals = (run.stats.heals || 0) + gain;
  if (gain > 0 && source) procCount(run, source);
  return gain;
}

// ---------------- eligibility ----------------
export function isEligible(run, chapter, ab) {
  if (!ab || ab.evolution) return false; // evolutions are never random: only via the guaranteed queue
  const stacks = lv(run, ab.id);
  if (stacks >= ab.max) return false;
  if (ab.eligibleTags && !ab.eligibleTags.every((t) => chapter.tags.includes(t))) return false;
  if (ab.requires === 'injured' && run.chef.hp >= run.chef.maxHp) return false;
  if (ab.requires === 'element' && !ELEMENT_CARDS.some((id) => lv(run, id))) return false;
  return true;
}

export function evolutionReady(run, evo) {
  return !lv(run, evo.id) && evo.needs.every((id) => lv(run, id) >= 2);
}

export function eligiblePool(run, chapter) {
  return BASE_ABILITIES.filter((a) => isEligible(run, chapter, a));
}

// distinct base cards owned in a branch (evolutions do not count)
export function branchCount(run, branch) {
  return BASE_ABILITIES.filter((a) => a.branch === branch && lv(run, a.id)).length;
}

const key = (ids) => ids.slice().sort().join('|');

// Rarity weight (60/30/10, renormalised over the valid pool by the sampler) × a controlled pull from the player's
// own picks: +25 % per distinct card owned in that branch (max +100 %), ×2 for a card already owned (level-up),
// ×3 for the missing partner of an owned card's evolution recipe. Bounded: at most ×12 over the rarity weight.
const PARTNERS = {};
for (const e of EVOLUTIONS) {
  const [a, b] = e.needs;
  (PARTNERS[a] ||= []).push({ evo: e.id, other: b });
  (PARTNERS[b] ||= []).push({ evo: e.id, other: a });
}
export function cardWeight(run, ab) {
  let w = RARITY[ab.rarity].weight * (1 + 0.25 * Math.min(4, branchCount(run, ab.branch)));
  if (lv(run, ab.id)) w *= 2;
  if ((PARTNERS[ab.id] || []).some((p) => lv(run, p.other) && !lv(run, p.evo))) w *= 3;
  return w;
}

function weightedPick(pool, n, run, rng) {
  const left = pool.slice();
  const out = [];
  while (out.length < n && left.length) {
    const total = left.reduce((s, a) => s + cardWeight(run, a), 0);
    let r = rng.next() * total;
    let idx = 0;
    for (; idx < left.length - 1; idx++) {
      r -= cardWeight(run, left[idx]);
      if (r < 0) break;
    }
    out.push(left.splice(idx, 1)[0]);
  }
  return out;
}

// queued evolutions still waiting (in queue order)
export function evoQueue(run) {
  run.evoQueue ||= [];
  run.evoQueue = run.evoQueue.filter((id) => !lv(run, id));
  return run.evoQueue;
}

/**
 * 3 different cards:
 *  - a queued evolution (both bases Lv2+) is ALWAYS one of them (one per offer; others wait in the queue),
 *  - the rest are weighted bases; maxed / duplicate cards are never offered,
 *  - at least 2 branches when possible, an early combat card in the first two choices,
 *  - never the exact same three cards as `previous` (reroll) or as the previous choice's offer.
 * Deterministic for a given rng state.
 */
export function makeOffer(run, chapter, rng, previous = null) {
  const evo = evoQueue(run)[0] || null;
  const pool = eligiblePool(run, chapter);
  const n = evo ? 2 : 3;
  if (pool.length <= n) return [...(evo ? [evo] : []), ...pool.map((a) => a.id)];
  const avoid = [previous, run.lastOffer].filter(Boolean).map(key);
  const needCombat = !evo && (run.choiceCount || 0) <= 2 && pool.some((a) => COMBAT_CARD_CATS.includes(a.branch));
  const evoBranch = evo ? ABILITY_BY_ID[evo].branch : null;
  let fallback = null;
  // direction slot: when the player owns upgradable base cards (or one half of an evolution recipe), one card of the
  // offer is drawn from those cards and the missing recipe partners (weighted),
  // so a chosen direction can actually reach Lv2–3 and its evolution within one battle (plan: evolution possible
  // with >= 5 picks, never guaranteed). The other cards stay random.
  const owned = pool.filter((a) => lv(run, a.id) || (PARTNERS[a.id] || []).some((p) => lv(run, p.other) && !lv(run, p.evo)));
  for (let attempt = 0; attempt < 40; attempt++) {
    let picks;
    if (owned.length && n >= 2 && attempt < 30) {
      const up = weightedPick(owned, 1, run, rng);
      picks = [...up, ...weightedPick(pool.filter((a) => a !== up[0]), n - 1, run, rng)];
    } else picks = weightedPick(pool, n, run, rng);
    const ids = [...(evo ? [evo] : []), ...picks.map((p) => p.id)];
    fallback = fallback || ids;
    const branches = new Set([...(evoBranch ? [evoBranch] : []), ...picks.map((p) => p.branch)]);
    if (branches.size < 2) continue;
    if (needCombat && !picks.some((p) => COMBAT_CARD_CATS.includes(p.branch))) continue;
    if (avoid.includes(key(ids))) continue;
    return ids;
  }
  return fallback;
}

function activateSets(run, branch) {
  run.sets ||= {};
  const n = branchCount(run, branch);
  const got = [];
  for (const need of [2, 4]) {
    const id = `${branch}${need}`;
    if (n >= need && !run.sets[id] && SET_BONUSES[id]) {
      run.sets[id] = true;
      got.push(id);
      if (id === 'demir2') run.chef.saltCharges = Math.min(LIMITS.saltChargesMax, run.chef.saltCharges + 1);
      if (id === 'simya2') {
        run.chef.maxHp += 1;
        run.chef.hp += 1;
      }
    }
  }
  return got;
}

/**
 * Applies a picked card. Returns true on success (details in run.lastPick: { id, level, sets, queued }).
 * An evolution can only be applied when it is ready (both bases Lv2+) and not owned yet.
 */
export function applyAbility(run, chapter, id) {
  const ab = ABILITY_BY_ID[id];
  if (!ab) return false;
  if (ab.evolution ? !evolutionReady(run, ab) : !isEligible(run, chapter, ab)) return false;
  const before = lv(run, id);
  run.abilities[id] = before + 1;
  const l = run.abilities[id];
  (run.picks ||= []).push(id);
  switch (id) {
    case 'thick_apron':
      run.chef.maxHp += 1;
      run.chef.hp += 1;
      procCount(run, id);
      break;
    case 'first_aid':
      healChef(run, AV.first_aid[l - 1]);
      procCount(run, id);
      break;
    case 'salt_shield':
      run.chef.saltCharges = Math.min(LIMITS.saltChargesMax, run.chef.saltCharges + 1);
      break;
    case 'energetic_chef':
      run.rerollBank = (run.rerollBank || 0) + AV.energetic_chef[l - 1] - (before ? AV.energetic_chef[before - 1] : 0);
      break;
    case 'elixir_of_life':
      run.chef.maxHp += 2;
      healChef(run, 2);
      procCount(run, id);
      break;
    default:
      break;
  }
  const sets = ab.evolution ? [] : activateSets(run, ab.branch);
  // evolution queue: every evolution whose two bases reached Lv2 (not owned, not queued yet)
  const queued = [];
  const q = evoQueue(run);
  for (const e of EVOLUTIONS) {
    if (!q.includes(e.id) && evolutionReady(run, e)) {
      q.push(e.id);
      queued.push(e.id);
    }
  }
  run.lastPick = { id, level: l, sets, queued, evolution: !!ab.evolution };
  return true;
}

// Ladle parameters from permanent upgrades + temporary abilities (real physics/geometry changes).
export function ladleParams(run) {
  const wide = val(run, 'wide_ladle') || 0;
  const deep = val(run, 'deep_ladle') || 0;
  const slow = val(run, 'slow_swing') || 0;
  const rim = val(run, 'stable_rim') || 0;
  const masters = lv(run, 'masters_ladle') ? 1 : 0;
  return {
    // equipment ladle bonus stacks multiplicatively with the width upgrade and Geniş Kepçe (real collider radius)
    radius: +(LADLE.radius * run.perm.width * (1 + wide) * (1 + ladleWidthBonus(run.perm.equip)) * (1 + 0.1 * masters)).toFixed(3),
    capacity: Math.max(run.rules?.capDelta ? run.rules.capMin ?? 2 : 0, run.perm.capacity + deep + 2 * masters + (hasSet(run, 'kepce2') ? 1 : 0) + (run.rules?.capDelta || 0)),
    period: +(LADLE.swingPeriod / (1 - slow)).toFixed(4),
    rimLift: +(LADLE.rimBase + rim).toFixed(3),
  };
}

// Card text for the UI: the current level's effect and what the next level gives (same data as the mechanics).
export function cardInfo(run, id) {
  const ab = ABILITY_BY_ID[id];
  const cur = lv(run, id);
  return {
    id,
    name: ab.name,
    cat: ab.branch,
    branch: ab.branch,
    rarity: ab.rarity,
    evolution: !!ab.evolution,
    needs: ab.needs || null,
    level: cur,
    nextLevel: cur + 1,
    max: ab.max,
    now: cur ? ab.desc(cur) : null,
    next: ab.desc(Math.min(ab.max, cur + 1)),
  };
}

// In-battle dynamic tree: per branch the owned bases, the set steps and the evolutions' progress.
export function skillTree(run) {
  return BRANCHES.map((br) => {
    const bases = BASE_ABILITIES.filter((a) => a.branch === br.id).map((a) => ({ id: a.id, name: a.name, level: lv(run, a.id), max: a.max, rarity: a.rarity }));
    const count = bases.filter((x) => x.level).length;
    const evos = EVOLUTIONS.filter((e) => e.branch === br.id).map((e) => ({
      id: e.id,
      name: e.name,
      owned: !!lv(run, e.id),
      ready: evolutionReady(run, e),
      needs: e.needs.map((nid) => ({ id: nid, name: ABILITY_BY_ID[nid].name, level: lv(run, nid) })),
    }));
    const sets = [2, 4].map((need) => ({ id: `${br.id}${need}`, need, active: hasSet(run, `${br.id}${need}`), text: SET_BONUSES[`${br.id}${need}`].text }));
    return { ...br, bases, count, evos, sets };
  });
}

export const TOTAL_CHOICES = SKILL_WAVES.length;
export { ABILITIES };
