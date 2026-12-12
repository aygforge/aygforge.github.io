// V1.5 Phase 04: shared skill UI — the in-battle dynamic tree (current run) and the Recipe Book rows
// (out of battle, discovery only; no stat bonus). Uses existing small icons only.
import { LM_EN } from '../lang.js';
import { BRANCHES, BRANCH_BY_ID, RARITY, BASE_ABILITIES, EVOLUTIONS, ABILITY_BY_ID, SET_BONUSES, ABILITY_VALUES } from '../data/content.js';
import { skillTree } from '../systems/Abilities.js';
import { text, panel, button, blocker, COLORS } from '../ui/widgets.js';

const T = (tr, en) => (LM_EN ? en : tr);
const ROMAN = ['', 'I', 'II', 'III'];
export const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
export const rarityName = (r) => RARITY[r]?.name || r;

/** Draws the six branch rows of the current run's tree into container `c`. */
export function drawTree(scene, c, run, x, top, w) {
  const tree = skillTree(run);
  const rowH = 124;
  tree.forEach((br, i) => {
    const y = top + i * rowH;
    c.add(panel(scene, x, y, w, rowH - 8, { fill: 0x2f2838, light: 0x463b52, radius: 12 }));
    const g = scene.add.graphics();
    g.fillStyle(br.color, 1);
    g.fillRect(x + 4, y + 8, 6, rowH - 24);
    c.add(g);
    c.add(scene.add.image(x + 30, y + 22, br.icon).setScale(br.icon === 'heart' ? 1.6 : 2.2));
    c.add(text(scene, x + 50, y + 22, `${br.name} · ${br.count}/8`, 17, COLORS.cream, { ox: 0 }));
    const setTxt = br.sets.map((s) => `${s.need}: ${s.active ? T('AÇIK', 'ON') : T('kapalı', 'off')}`).join('  ');
    c.add(text(scene, x + w - 12, y + 22, `Set ${setTxt}`, 13, br.sets.some((s) => s.active) ? '#8be07a' : '#9a92a6', { ox: 1 }));
    const owned = br.bases.filter((b) => b.level).map((b) => `${b.name} ${ROMAN[b.level]}`);
    c.add(text(scene, x + 16, y + 44, owned.length ? owned.join(' · ') : T('Bu dalda kart yok', 'No cards in this branch'), 13, owned.length ? '#e9dcc4' : '#7d7488', { ox: 0, oy: 0, wrap: w - 32, align: 'left' }));
    const evoTxt = br.evos.map((e) => {
      const need = e.needs.map((n) => `${n.name} ${Math.min(2, n.level)}/2`).join(' + ');
      return `★ ${e.name}${e.owned ? ` ${T('(VAR)', '(OWNED)')}` : e.ready ? ` ${T('(HAZIR)', '(READY)')}` : `: ${need}`}`;
    });
    const anyOwned = br.evos.some((e) => e.owned);
    const anyReady = br.evos.some((e) => e.ready);
    c.add(text(scene, x + 16, y + 80, evoTxt.join('\n'), 12, anyOwned ? COLORS.gold : anyReady ? '#8be07a' : '#b7a9c4', { ox: 0, oy: 0, wrap: w - 32, align: 'left', lineSpacing: 2 }));
  });
  return tree.length * rowH;
}

/** Full-screen in-battle tree overlay (pauses nothing by itself; callers already paused / are in the card choice). */
export function openTreeOverlay(scene, run, depth = 130) {
  const L = scene.L;
  const c = scene.add.container(0, 0).setDepth(depth);
  c.add(blocker(scene, 0.82));
  const h = Math.min(L.H - 40, 900);
  const top = Math.max(12, (L.H - h) / 2);
  c.add(panel(scene, 14, top, L.W - 28, h));
  c.add(text(scene, L.W / 2, top + 30, T('YETENEK AĞACI', 'SKILL TREE'), 24, COLORS.gold));
  const sets = Object.keys(run.sets || {}).filter((k) => run.sets[k]);
  c.add(text(scene, L.W / 2, top + 58, T(`Bu savaş: ${Object.keys(run.abilities).length} kart · ${sets.length} set · ${EVOLUTIONS.filter((e) => run.abilities[e.id]).length} evrim`, `This battle: ${Object.keys(run.abilities).length} cards · ${sets.length} sets · ${EVOLUTIONS.filter((e) => run.abilities[e.id]).length} evolutions`), 14, '#e9dcc4'));
  drawTree(scene, c, run, 24, top + 78, L.W - 48);
  const close = button(scene, L.W / 2, top + h - 34, 220, 48, T('KAPAT', 'CLOSE'), () => c.destroy(true), { size: 18 });
  c.add(close);
  c.closeBtn = close;
  return c;
}

// ---------------------------------------------------------------------------------------- Recipe Book data
export function bookEntries(save, branch) {
  const book = save.p04?.book || { seen: {}, picked: {}, evolved: {} };
  const bases = BASE_ABILITIES.filter((a) => a.branch === branch).map((a) => ({
    id: a.id, name: a.name, rarity: a.rarity, max: a.max, evolution: false, old: a.old || null,
    seen: !!book.seen[a.id], best: book.picked[a.id] || 0,
    levels: [1, 2, 3].map((l) => a.desc(l)),
  }));
  const evos = EVOLUTIONS.filter((a) => a.branch === branch).map((a) => ({
    id: a.id, name: a.name, rarity: a.rarity, max: 1, evolution: true,
    seen: !!book.seen[a.id], count: book.evolved[a.id] || 0,
    recipe: a.needs.map((n) => ABILITY_BY_ID[n].name).join(' + '), levels: [a.desc(1)],
  }));
  return { bases, evos, sets: ['2', '4'].map((n) => ({ need: n, text: SET_BONUSES[`${branch}${n}`].text })) };
}

export function bookProgress(save) {
  const book = save.p04?.book || { seen: {} };
  const all = [...BASE_ABILITIES, ...EVOLUTIONS];
  return { seen: all.filter((a) => book.seen[a.id]).length, total: all.length };
}

export { BRANCHES, BRANCH_BY_ID, ABILITY_VALUES, ROMAN };
