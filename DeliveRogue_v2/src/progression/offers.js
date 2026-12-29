// Level-up offers, evolution eligibility and masteries.
import { SKILLS, SKILL, RARITY_WEIGHT, RECIPES, MASTERIES } from '../content/skills.js';
import { weapon } from '../content/couriers.js';
const NEED = {
  slow: s => has(s, 'E02'), dot: s => has(s, 'E01') || has(s, 'E04') || s.weaponId === 'hot_sauce', poison: s => has(s, 'E04'),
  burnslow: s => (has(s, 'E01') || s.weaponId === 'hot_sauce') && has(s, 'E02'), shock: s => has(s, 'E03') || s.weaponId === 'electric',
  elem: s => ['E01', 'E02', 'E03', 'E04'].some(k => has(s, k)) || s.weaponId === 'hot_sauce' || s.weaponId === 'electric',
  shield: s => has(s, 'D03') || has(s, 'P08') || s.courierId === 'atlas', comp: s => ['H01', 'H02', 'H03', 'H08'].some(k => has(s, k)) || s.weaponId === 'drone',
  fire: s => s.fire, contract: s => !!s.contract,
};
const has = (s, id) => (s.skills[id] || 0) > 0;
export function legal(sk, s) { // static compatibility: weapon tags only
  if (sk.proj && !weapon(s.weaponId).proj) return false;
  return !(sk.not && sk.not.includes(s.weaponId));
}
export function eligible(sk, s) { return (s.skills[sk.id] || 0) < sk.max && legal(sk, s) && (!sk.need || NEED[sk.need](s)); }
export const recipeUsable = (r, s) => (!r.weapon || r.weapon === s.weaponId) && legal(SKILL[r.a], s) && legal(SKILL[r.b], s);
function affinity(sk, s) { // 1.0 .. 1.35 from shared build tags
  let n = 0; for (const id in s.skills) for (const t of SKILL[id].tags) if (sk.tags.includes(t)) n++;
  if (sk.tags.includes(weapon(s.weaponId).tag)) n++;
  return n ? Math.min(1.35, 1.15 + .05 * (n - 1)) : 1;
}
function rarityWeights(s) { // X05 redistributes percentage points from Common toward Rare/Epic/Legendary
  const w = { ...RARITY_WEIGHT }, k = s.luck || 0; w.C -= k; w.R += k * .5; w.E += k * .35; w.L += k * .15; return w;
}
function draw(pool, s, rng) {
  if (!pool.length) return null; const w = rarityWeights(s), tiers = [...new Set(pool.map(p => p.rar))];
  const t = rng.weighted(tiers, x => w[x]); return rng.weighted(pool.filter(p => p.rar === t), p => affinity(p, s));
}
// s: { skills, weaponId, courierId, contract, fire, luck, evos }
export function makeOffers(s, rng) {
  const pool = SKILLS.filter(k => eligible(k, s)), out = [], take = k => { if (k) { out.push(k.id); pool.splice(pool.indexOf(k), 1); } };
  // slot 1: continue the build (owned upgrade or a recipe partner); slot 2: tag-compatible; slot 3: exploration
  const partners = new Set(); for (const r of RECIPES) if (recipeUsable(r, s) && !(s.evos || []).includes(r.id)) { if (has(s, r.a)) partners.add(r.b); if (has(s, r.b)) partners.add(r.a); if (has(s, r.a) || has(s, r.b)) { partners.add(r.a); partners.add(r.b); } }
  const owned = pool.filter(k => has(s, k.id)), cont = pool.filter(k => partners.has(k.id));
  const want = cont.length && (!owned.length || rng.next() < .7) ? cont : owned.length ? owned : pool.filter(k => affinity(k, s) > 1);
  take(draw(want.length ? want : pool, s, rng));
  const tagged = pool.filter(k => affinity(k, s) > 1); take(draw(tagged.length ? tagged : pool, s, rng));
  take(draw(pool, s, rng));
  while (out.length < 3) out.push(['heal', 'rally', 'coins'][out.length]); // safe fallbacks, not part of the 80
  return rng.shuffle(out);
}
export function eligibleEvolutions(s) {
  if (s.evos.length >= 3) return []; const hasW = s.evos.some(e => e[0] === 'W');
  return RECIPES.filter(r => !s.evos.includes(r.id) && !(r.weapon && hasW) && recipeUsable(r, s) && (s.skills[r.a] || 0) >= 3 && (s.skills[r.b] || 0) >= 2).map(r => r.id);
}
export function masteryProgress(s, short) {
  return MASTERIES.map(m => { let n = 0, ranks = 0; for (const id in s.skills) if (SKILL[id].tags.includes(m.tag)) { n++; ranks += s.skills[id]; } const t1 = short ? 4 : 6; return { id: m.id, n, ranks, tier: n >= 3 && ranks >= 9 ? 2 : n >= 3 && ranks >= t1 ? 1 : 0 }; });
}
