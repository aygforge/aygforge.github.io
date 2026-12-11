// V1.5 Phase 04 screens (mixed into MenuScene): equipment (5 qualities, 20 levels, mastery 5/10/15/20, 100 % success),
// the simple material bag (ONLY production materials: parts + boss seals; no capacity, no selling, no ads),
// the Recipe Book (60 cards, discovery record, no stat bonus) and the one-time equipment migration report.
import { app } from '../game/AppState.js';
import { LM_EN } from '../lang.js';
import { t } from '../i18n.js';
import { chefPower, currentLevel } from '../systems/Progression.js';
import { stageByLevel } from '../data/stages.js';
import {
  EQUIP, SLOT_LABEL, RARITY_LABEL, RARITY_COLOR, EFFECT_TEXT, ENHANCE_TEXT, MASTERY_TEXT, MASTERY, MASTERY_STEPS, ENHANCE_MAX,
  craftInfo, craft, enhanceInfo, enhance, bagItems,
} from '../systems/Equipment.js';
import { audio } from '../platform/AudioService.js';
import { text, panel, button, COLORS } from '../ui/widgets.js';
import { BRANCHES, bookEntries, bookProgress, rarityName, hex, ROMAN } from './SkillTreeUI.js';
import { RARITY } from '../data/content.js';

const T = (tr, en) => (LM_EN ? en : tr);

export const SkillMenus = {
  // ------------------------------------------------------------------------------------------ equipment
  openEquipment() {
    const { c, top } = this.openOverlay(t('menu.equipment'), 880);
    const W = this.W;
    const sg = chefPower(app.save);
    const cur = currentLevel(app.save);
    c.add(text(this, W / 2, top + 62, (LM_EN ? `${t('ui.chefPower')} ${sg} · L${cur} ${t('ui.recommended')} ${stageByLevel(cur).recommendedChefPower} · Power is advisory` : `${t('ui.chefPower')} ${sg} · L${cur} ${t('ui.recommended')} ${stageByLevel(cur).recommendedChefPower} · SG yalnız öneridir`), 14, '#9ef0ff'));
    c.add(text(this, W / 2, top + 86, `${t('ui.parts')} ${app.save.currencyParts} · ${t('ui.tips')} ${app.save.tips} · ${t('ui.seals')} ${app.save.bossSeals || 0} · ${T('başarı %100', '100% success')}`, 14, '#d8c9b0'));
    const reopen = (msg) => {
      app.persist(); // atomic: cost + upgrade in one write
      audio.play('coin');
      this.refreshTips?.();
      this.openEquipment();
      if (msg) this.toast(msg);
    };
    EQUIP.slots.forEach((slot, i) => {
      const y = top + 106 + i * 160;
      const info = craftInfo(app.save, slot);
      const en = enhanceInfo(app.save, slot);
      c.add(panel(this, 30, y, W - 60, 152, { fill: 0x3d3447, light: 0x51465d }));
      c.add(text(this, 46, y + 18, `${SLOT_LABEL[slot]} · ${RARITY_LABEL[info.cur]} · ${T('Sv', 'Lv')} ${en.level}/${ENHANCE_MAX}`, 18, RARITY_COLOR[info.cur], { ox: 0 }));
      c.add(text(this, 46, y + 42, EFFECT_TEXT[slot][info.cur], 12, '#e9dcc4', { ox: 0, wrap: 300, align: 'left' }));
      c.add(text(this, 46, y + 62, ENHANCE_TEXT[slot](en.level), 12, '#b7a9c4', { ox: 0, wrap: 300, align: 'left' }));
      // mastery pips 5/10/15/20 + current effect / next step
      MASTERY_STEPS.forEach((step, k) => {
        const g = this.add.graphics();
        g.fillStyle(en.level >= step ? 0xffd84a : 0x5a4f66, 1);
        g.fillCircle(52 + k * 18, y + 84, 6);
        c.add(g);
      });
      const m = MASTERY[slot][en.tier];
      const mt = m ? `${en.tier}/4 ${MASTERY_TEXT[slot](m)}` : T(`Sv 5: ${MASTERY_TEXT[slot](MASTERY[slot][1])}`, `Lv 5: ${MASTERY_TEXT[slot](MASTERY[slot][1])}`);
      c.add(text(this, 128, y + 84, mt, 11, m ? COLORS.gold : '#9a92a6', { ox: 0, wrap: 230, align: 'left' }));
      if (info.next) {
        c.add(text(this, 46, y + 118, `→ ${RARITY_LABEL[info.next]}: ${EFFECT_TEXT[slot][info.next]} · ${T('seviye korunur', 'level kept')}`, 11, '#b7a9c4', { ox: 0, oy: 0, wrap: 310, align: 'left' }));
        const label = info.unlocked ? `${info.cost.parts}P${info.cost.seals ? `+${info.cost.seals}M` : ''}+${info.cost.tips}` : `L${info.gateLevel}`;
        c.add(button(this, W - 104, y + 36, 136, 46, `${t('ui.craft')} ${label}`, () => {
          if (craft(app.save, slot).ok) reopen();
        }, { size: 12, enabled: info.unlocked && info.affordable, skin: 'green' }));
      } else c.add(text(this, W - 104, y + 36, (LM_EN ? "MAX" : 'MAKS'), 16, COLORS.gold));
      c.add(button(this, W - 104, y + 104, 136, 44, en.max ? `${T('MAKS', 'MAX')} ${ENHANCE_MAX}` : `${t('ui.enhance')} ${en.cost.tips}+${en.cost.parts}P`, () => {
        const r = enhance(app.save, slot);
        if (r.ok) reopen(r.mastery ? T(`${SLOT_LABEL[slot]} ustalığı ${r.mastery}. kademe!`, `${SLOT_LABEL[slot]} mastery tier ${r.mastery}!`) : null);
      }, { size: 12, enabled: !en.max && en.affordable }));
    });
    const by = top + 106 + 4 * 160 + 26;
    c.add(button(this, W / 2 - 130, by, 240, 46, T('MALZEME ÇANTASI', 'MATERIAL BAG'), () => this.openBag(), { size: 15, skin: 'blue' }));
    c.add(button(this, W / 2 + 130, by, 240, 46, T('TARİF DEFTERİ', 'RECIPE BOOK'), () => this.openRecipeBook('savas'), { size: 15, skin: 'orange' }));
    c.add(button(this, W / 2, by + 56, 260, 42, LM_EN ? 'WARDROBE (cosmetics)' : 'GARDIROP (kozmetik)', () => this.openWardrobe(), { size: 14, skin: 'purple' }));
  },

  // ------------------------------------------------------------------------------------------ material bag
  openBag() {
    const { c, top } = this.openOverlay(T('MALZEME ÇANTASI', 'MATERIAL BAG'), 520);
    const W = this.W;
    c.add(text(this, W / 2, top + 64, T('Yalnızca üretim malzemeleri. Ekipman ve kozmetikler kendi ekranlarında.', 'Production materials only. Equipment and cosmetics have their own screens.'), 13, '#d8c9b0', { wrap: W - 80 }));
    bagItems(app.save).forEach((it, i) => {
      const y = top + 100 + i * 130;
      c.add(panel(this, 36, y, W - 72, 116, { fill: 0x3d3447, light: 0x51465d }));
      c.add(this.add.image(84, y + 58, it.icon).setScale(3));
      c.add(text(this, 130, y + 30, it.name, 20, COLORS.cream, { ox: 0 }));
      c.add(text(this, W - 56, y + 30, `x${it.count}`, 24, COLORS.gold, { ox: 1 }));
      c.add(text(this, 130, y + 60, it.from, 12, '#b7a9c4', { ox: 0, wrap: W - 210, align: 'left' }));
      c.add(text(this, 130, y + 86, it.use, 12, '#e9dcc4', { ox: 0, wrap: W - 210, align: 'left' }));
    });
    c.add(button(this, W / 2, top + 380, 220, 44, T('EKİPMANA DÖN', 'BACK TO GEAR'), () => this.openEquipment(), { size: 15 }));
  },

  // ------------------------------------------------------------------------------------------ Recipe Book
  openRecipeBook(branch = 'savas', detail = null) {
    const { c, top, h } = this.openOverlay(T('TARİF DEFTERİ', 'RECIPE BOOK'), 900);
    const W = this.W;
    const pr = bookProgress(app.save);
    c.add(text(this, W / 2, top + 58, T(`Keşfedilen kart: ${pr.seen}/${pr.total} · Defter yalnız kayıttır, güç vermez`, `Discovered: ${pr.seen}/${pr.total} · The book is a record, it gives no power`), 13, '#d8c9b0'));
    BRANCHES.forEach((b, i) => {
      const bw = (W - 60) / 6;
      const x = 30 + bw * i + bw / 2;
      const btn = button(this, x, top + 92, bw - 6, 40, b.name.split(' ')[0], () => this.openRecipeBook(b.id), { size: 11, skin: b.id === branch ? 'yellow' : 'grey' });
      c.add(btn);
    });
    const data = bookEntries(app.save, branch);
    const rowH = 54;
    let y = top + 124;
    for (const e of data.bases) {
      c.add(panel(this, 30, y, W - 60, rowH - 6, { fill: e.seen ? 0x3d3447 : 0x2a2431, light: 0x51465d, radius: 10 }));
      const g = this.add.graphics();
      g.fillStyle(RARITY[e.rarity].color, 1);
      g.fillRect(34, y + 6, 5, rowH - 18);
      c.add(g);
      c.add(text(this, 48, y + 16, e.seen ? e.name : '???', 16, e.seen ? COLORS.cream : '#7d7488', { ox: 0 }));
      c.add(text(this, 48, y + 36, e.seen ? (e.best ? T(`En iyi: Sv ${ROMAN[e.best]}`, `Best: Lv ${ROMAN[e.best]}`) : T('Görüldü', 'Seen')) + (e.old ? ` · ${T('eski adı', 'old name')}: ${e.old}` : '') : T('Savaşta karşılaşınca açılır', 'Unlocks when met in battle'), 11, '#b7a9c4', { ox: 0 }));
      c.add(text(this, W - 140, y + 24, rarityName(e.rarity), 12, hex(RARITY[e.rarity].color), { ox: 1 }));
      if (e.seen) c.add(button(this, W - 82, y + 24, 84, 34, T('DETAY', 'INFO'), () => this.openRecipeBook(branch, e.id), { size: 11, skin: 'blue' }));
      y += rowH;
    }
    for (const e of data.evos) {
      c.add(panel(this, 30, y, W - 60, rowH + 6, { fill: 0x45391f, light: 0x6a5530, radius: 10 }));
      c.add(text(this, 48, y + 16, `★ ${e.name}`, 16, COLORS.gold, { ox: 0 }));
      c.add(text(this, 48, y + 38, `${T('Tarif', 'Recipe')}: ${e.recipe} (${T('ikisi Sv II', 'both Lv II')})${e.count ? ` · ${T('evrim', 'evolved')} x${e.count}` : ''}`, 11, '#e9dcc4', { ox: 0, wrap: W - 190, align: 'left' }));
      c.add(button(this, W - 82, y + 28, 84, 34, T('DETAY', 'INFO'), () => this.openRecipeBook(branch, e.id), { size: 11, skin: 'orange' }));
      y += rowH + 12;
    }
    c.add(text(this, 40, y + 6, data.sets.map((s) => `Set ${s.need}: ${s.text}`).join('\n'), 12, '#8be07a', { ox: 0, oy: 0, wrap: W - 80, align: 'left', lineSpacing: 4 }));
    if (detail) this.recipeDetail(c, branch, detail, top, h);
  },

  recipeDetail(c, branch, id, top, h) {
    const W = this.W;
    const data = bookEntries(app.save, branch);
    const e = [...data.bases, ...data.evos].find((x) => x.id === id);
    if (!e) return;
    const d = this.add.container(0, 0);
    const y0 = top + 220;
    d.add(this.add.zone(0, 0, W, this.H).setOrigin(0).setInteractive()); // swallow taps behind the card
    d.add(panel(this, 40, y0, W - 80, 380, { fill: 0x2f2838, light: 0x6b5a80 }));
    d.add(text(this, W / 2, y0 + 30, e.evolution ? `★ ${e.name}` : e.name, 22, e.evolution ? COLORS.gold : COLORS.cream));
    d.add(text(this, W / 2, y0 + 58, `${rarityName(e.rarity)} · ${BRANCHES.find((b) => b.id === branch).name}${e.evolution ? ` · ${T('Tarif', 'Recipe')}: ${e.recipe}` : ''}`, 13, hex(RARITY[e.rarity].color), { wrap: W - 120 }));
    e.levels.forEach((txt, k) => {
      d.add(text(this, 62, y0 + 92 + k * 74, e.evolution ? txt : `${T('Sv', 'Lv')} ${ROMAN[k + 1]}: ${txt}`, 15, '#fff4dc', { ox: 0, oy: 0, wrap: W - 130, align: 'left' }));
    });
    d.add(button(this, W / 2, y0 + 340, 200, 44, T('KAPAT', 'CLOSE'), () => d.destroy(true), { size: 16 }));
    c.add(d);
  },

  // ------------------------------------------------------------------------------------------ migration report
  showEquipReport() {
    const p = app.save.p04;
    if (!p?.equipReport || p.reportSeen) return;
    p.reportSeen = true;
    app.persist();
    const r = p.equipReport;
    const lines = EQUIP.slots.filter((s) => r.from[s] !== r.to[s]).map((s) => `${SLOT_LABEL[s]} +${r.from[s]} → ${T('Sv', 'Lv')} ${r.to[s]}`);
    this.toast(T(
      `Ekipman 20 seviyeye geçti (kayıpsız): ${lines.join(', ') || '—'}. Artan yatırım iade edildi: ${r.refund.tips} bahşiş + ${r.refund.parts} parça.`,
      `Equipment moved to 20 levels (lossless): ${lines.join(', ') || '—'}. Leftover investment refunded: ${r.refund.tips} tips + ${r.refund.parts} parts.`,
    ));
  },
};

export function installSkillMenus(cls) {
  Object.assign(cls.prototype, SkillMenus);
}
