import { CFG } from '../core/config.js';
import { subRng } from '../core/rng.js';
import { NORMALS, ELITES, ENEMY_BY_ID } from '../data/enemies.js';
import { BIOME_BY_ID } from '../data/biomes.js';

export const waveKind = w => w % 10 === 0 ? 'boss' : w % 5 === 0 ? 'elite' : 'normal';
export const chapterOf = w => Math.floor((w - 1) / 10) + 1;
export function scaling(w, diff, kind = 'normal') {
  const d = CFG.difficulty[diff], B = CFG.battle, over = Math.max(0, w - 30);
  const q = Math.pow(Math.min(w, 30) - 1, 2), bc = B.bossCh[Math.min(3, chapterOf(w)) - 1];
  let hp = (1 + B.hpSlope * (w - 1) + B.hpQuad * q + B.endHp * over + (over > 0 ? Math.pow(over / 14, 2) : 0)) * d.hp;
  let atk = (1 + B.atkSlope * (w - 1) + B.atkQuad * q + B.endAtk * over + (over > 0 ? Math.pow(over / 22, 2) : 0)) * d.atk;
  if (kind === 'elite') { hp *= B.eliteHp; atk *= B.eliteAtk; } else if (kind === 'boss') { hp *= B.bossHp * bc; atk *= B.bossAtk; }
  return { hp, atk };
}
export function pickBoss(seed, biome, chapter) { return subRng(seed, 'boss', biome, chapter).pick(BIOME_BY_ID[biome].bosses); }
// Deterministic wave plan: the preview shown to the player is exactly what will spawn.
export function planWave({ seed, w, biome, diff, tutorial, bossId, fast }) {
  const r = subRng(seed, 'wave', w, biome), kind = waveKind(w), D = CFG.difficulty[diff], ci = (w - 1) % 10 + 1, ch = chapterOf(w);
  let budget = Math.round((CFG.waves.threatBase + Math.floor(w * CFG.waves.threatSlope)) * D.threat), count = Math.min(CFG.waves.maxCount, CFG.waves.countBase + Math.floor(w * CFG.waves.countSlope));
  if (kind === 'elite') { budget = Math.round(budget * 0.65); count = Math.round(count * 0.65); }
  if (kind === 'boss') { budget = Math.round(budget * 0.5); count = Math.round(count * 0.5); }
  const pool = NORMALS.filter(n => n.biome === biome), cost = e => CFG.arch[e.arch].cost, list = [];
  if (tutorial && w <= 3) {
    const seqs = { 1: ['N01', 'N01', 'N01'], 2: ['N01', 'N01', 'N01', 'N08'], 3: ['N01', 'N01', 'N04', 'N01', 'N08'] };
    seqs[w].forEach((id, i) => list.push({ id, lane: [1, 0, 2, 1, 0][i], t: 0.4 + i * 2.2 }));
    return { w, biome, kind, budget, list, boss: null, elites: [] };
  }
  const fod = pool.filter(e => e.arch === 'fodder'), rest = pool.filter(e => e.arch !== 'fodder');
  const nk = ch === 1 && ci <= 2 ? 1 : ci <= 5 ? 2 : 3;
  // early waves stay readable: no supports/casters in the first two waves of the first chapter
  const okRest = rest.filter(e => !(w <= 2 && cost(e) > 2));
  const types = [fod[0], ...r.shuffle(fod.slice(1)).slice(0, ci > 3 ? 1 : 0), ...r.shuffle(okRest).slice(0, nk)];
  let left = budget; const picks = [];
  for (let i = 0; i < count && left > 0; i++) {
    const slots = count - i, avg = left / slots;
    const c = types.filter(t => cost(t) <= left);
    if (!c.length) break;
    const t = r.weighted(c, t => 1 / (0.35 + Math.abs(cost(t) - avg)) * (t.arch === 'support' ? 0.5 : 1));
    picks.push(t); left -= cost(t);
  }
  // packets of 3-5 with a short gap; stronger waves overlap more
  const ord = r.shuffle(picks).sort((a, b) => (a.arch === 'support' ? 1 : 0) - (b.arch === 'support' ? 1 : 0));
  let t = 0.4, i = 0; const lanes = r.shuffle([0, 1, 2]); let li = 0;
  const pk = Math.min(5, 2 + Math.floor(w / 6)), gap = Math.max(3.2, 5.2 - w * 0.06) * (fast ? 0.8 : 1);
  while (i < ord.length) {
    for (let k = 0; k < pk && i < ord.length; k++, i++) list.push({ id: ord[i].id, lane: lanes[li++ % 3], t: t + k * 0.45, flank: ord[i].arch === 'runner' && r.chance(D.flank ? 0.4 : w >= 8 ? 0.2 : 0) ? 1 : 0 });
    t += gap;
  }
  const elites = [];
  let boss = null;
  const epool = ELITES.filter(e => e.biome === biome);
  if (kind === 'elite') { const n = ch >= 4 ? 2 : 1; for (const e of r.shuffle(epool).slice(0, n)) { elites.push(e.id); list.push({ id: e.id, lane: 1 - elites.length % 2 + (elites.length > 1 ? 1 : 0), t: 3 + elites.length }); } }
  if (kind === 'boss') { boss = bossId || pickBoss(seed, biome, ch); list.push({ id: boss, lane: 1, t: 2.5 }); if (ch >= 4) { const e = r.pick(epool); elites.push(e.id); list.push({ id: e.id, lane: r.pick([0, 2]), t: 12 }); } }
  list.sort((a, b) => a.t - b.t);
  return { w, biome, kind, budget, list, boss, elites };
}
export function summarize(plan) { // compact counts for the preview strip
  const m = {}; for (const e of plan.list) m[e.id] = (m[e.id] || 0) + 1;
  return Object.entries(m).map(([id, n]) => ({ id, n, tier: ENEMY_BY_ID[id].tier })).sort((a, b) => 'nbe'.indexOf(a.tier[0]) - 'nbe'.indexOf(b.tier[0]) || b.n - a.n);
}
