// V1.8-A shared skill UI — the in-battle ability overview (current run) and the Recipe Book rows (out of battle,
// discovery only; no stat bonus). Only the V1.8 abilities that really work are listed (pilots in V1.8-A).
import { LM_EN } from '../lang.js';
import { AB18, AB18_BY_ID, tierText } from '../data/v18/abilities_v18.js';
import { skillLv, hasSpecial } from '../systems/SkillsV18.js';
import { text, panel, button, blocker, COLORS } from '../ui/widgets.js';

const T = (tr, en) => (LM_EN ? en : tr);
export const ROMAN = ['', 'I', 'II', 'III'];
export const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
export const ACTIVE_AB18 = () => AB18.filter((a) => a.active);

/** Draws one row per active V1.8 ability of the current run into container `c`. */
export function drawTree(scene, c, run, x, top, w) {
  const rows = ACTIVE_AB18();
  const rowH = 112;
  rows.forEach((a, i) => {
    const y = top + i * rowH;
    const lv = skillLv(run, a.id);
    const sp = hasSpecial(run, a.id);
    c.add(panel(scene, x, y, w, rowH - 8, { fill: sp ? 0x45261f : 0x2f2838, light: sp ? 0x8a3a2a : 0x463b52, radius: 12 }));
    if (scene.textures.exists(a.icon)) c.add(scene.add.image(x + 36, y + 40, a.icon).setScale(2));
    c.add(text(scene, x + 72, y + 22, a.name, 18, COLORS.cream, { ox: 0 }));
    // level pips as star images (the pixel font has no outline-star glyph) + a red star for the Special
    [1, 2, 3].forEach((l) => {
      const im = scene.add.image(x + w - (sp ? 104 : 74) + (l - 1) * 24, y + 22, 'hud_star_yellow').setScale(1.6);
      if (l > lv) im.setTint(0x4a4058).setAlpha(0.8);
      c.add(im);
    });
    if (sp) c.add(scene.add.image(x + w - 22, y + 22, 'hud_star_red').setScale(1.8));
    const now = lv ? `${T('Sv', 'Lv')} ${ROMAN[lv]}: ${tierText(a.id, lv)}` : T('Henüz alınmadı', 'Not picked yet');
    c.add(text(scene, x + 72, y + 44, now + (sp ? `\n${T('Özel', 'Special')}: ${tierText(a.id, 'special')}` : ''), 12, lv ? '#e9dcc4' : '#7d7488', { ox: 0, oy: 0, wrap: w - 90, align: 'left', lineSpacing: 2 }));
  });
  return rows.length * rowH;
}

/** Full-screen in-battle overview (callers already paused / are in the card choice). */
export function openTreeOverlay(scene, run, depth = 130) {
  const L = scene.L;
  const c = scene.add.container(0, 0).setDepth(depth);
  c.add(blocker(scene, 0.82));
  const h = Math.min(L.H - 40, 640);
  const top = Math.max(12, (L.H - h) / 2);
  c.add(panel(scene, 14, top, L.W - 28, h));
  c.add(text(scene, L.W / 2, top + 30, T('YETENEKLER', 'SKILLS'), 24, COLORS.gold));
  const bought = (run.purchases || []).length;
  c.add(text(scene, L.W / 2, top + 58, T(`Bu savaş: ${bought} kart · Sarı ${run.yellowStars || 0} · Kırmızı ${run.redStars || 0}`, `This battle: ${bought} cards · Yellow ${run.yellowStars || 0} · Red ${run.redStars || 0}`), 14, '#e9dcc4'));
  drawTree(scene, c, run, 24, top + 80, L.W - 48);
  const close = button(scene, L.W / 2, top + h - 34, 220, 48, T('KAPAT', 'CLOSE'), () => c.destroy(true), { size: 18 });
  c.add(close);
  c.closeBtn = close;
  return c;
}

// ---------------------------------------------------------------------------------------- Recipe Book data
export function bookEntries(save) {
  const book = save.p04?.book || { seen: {}, picked: {}, evolved: {} };
  return ACTIVE_AB18().map((a) => ({
    id: a.id, name: a.name, icon: a.icon, color: a.color,
    seen: !!book.seen[a.id], best: book.picked[a.id] || 0, specials: book.evolved[a.id] || 0,
    levels: [1, 2, 3].map((l) => tierText(a.id, l)), special: tierText(a.id, 'special'),
  }));
}

export function bookProgress(save) {
  const book = save.p04?.book || { seen: {} };
  const all = ACTIVE_AB18();
  return { seen: all.filter((a) => book.seen[a.id]).length, total: all.length };
}

export { AB18_BY_ID };
