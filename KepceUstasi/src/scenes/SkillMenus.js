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
  craftInfo, craft, enhanceInfo, enhance, panLevelCut, bagItems,
} from '../systems/Equipment.js';
import { audio } from '../platform/AudioService.js';
import { paint, type, plate, icon, press, arrowButton, counter, caption, meter, shortcut } from '../ui/pilot.js';
import { text, panel, button, blocker, COLORS } from '../ui/widgets.js';
import { BRANCHES, bookEntries, bookProgress, rarityName, hex, ROMAN } from './SkillTreeUI.js';
import { RARITY } from '../data/content.js';

const T = (tr, en) => (LM_EN ? en : tr);

export const SkillMenus = {
  // ------------------------------------------------------------------------------------------ equipment
  openEquipment(selected = this.gearSlot, afterPurchase = false) {
    const s = this,
      save = app.save;
    const { W, H } = s;
    // Switching items refreshes only the rack and recipe slip, without recreating navigation,
    // resource counters or the restaurant. A purchase also refreshes power and balances.
    const switching = !!s.overlay?.gear;
    if (!switching) {
      s.closeOverlay();
      if (!afterPurchase) audio.play('click');
    }
    const page = switching ? s.overlay : s.add.container(0, 0).setDepth(100);
    s.overlay = page;
    let c = page;
    const add = (o) => (c.add(o), o);
    const slot = EQUIP.slots.includes(selected) ? selected : EQUIP.slots.find((k) => !enhanceInfo(save, k).max) || EQUIP.slots[0];
    s.gearSlot = slot;
    const info = craftInfo(save, slot),
      en = enhanceInfo(save, slot);
    const cur = currentLevel(save);
    const lv = T('Sv. ', 'Lv. ');
    const extra = H - 960;
    const y = (base, ratio) => Math.round(base + ratio * extra);
    const accent = (r) => parseInt(RARITY_COLOR[r].slice(1), 16);
    const label = (x, pos, str, size, w, opts) => add(type(s, x, pos, str, size, w, opts));
    if (!switching) {
      add(blocker(s, 1).setFillStyle(paint.night));
      add(s.add.image(0, 0, 'pilot', 'wood').setOrigin(0).setDisplaySize(W, 75));
      add(arrowButton(s, 43, 37, false, () => s.closeOverlay()));
      add(plate(s, 270, 37, 274, 61, paint.dark, { depth: 4, r: 9 }));
      label(270, 35, t('menu.equipment'), 29, 234, { outline: 3 });
      for (const x of [148, 392]) add(s.add.rectangle(x, 35, 5, 5, 0xffbf61));
      add(icon(s, 440, 35, 'fire', 36));
      label(488, 37, chefPower(save), 22, 63, { color: paint.gold, outline: 3 });

      const cy = y(107, 0.045);
      add(counter(s, 104, cy, 174, 'coin', save.tips));
      add(counter(s, 284, cy, 164, 'parts', save.currencyParts));
      add(counter(s, 455, cy, 156, 'seal', save.bossSeals || 0));
      page.gear = add(s.add.container(0, 0));
    } else page.gear.removeAll(true);
    c = page.gear;
    const rackY = y(211, 0.155),
      tileH = y(134, 0.15);
    add(
      s.add
        .image(0, Math.round(rackY + tileH / 2 - 8), 'pilot', 'wood')
        .setOrigin(0)
        .setDisplaySize(W, 24),
    );
    EQUIP.slots.forEach((k, i) => {
      const selected = k === slot,
        x = 78 + 128 * i;
      const item = craftInfo(save, k),
        level = enhanceInfo(save, k);
      const tab = add(
        press(s, x, rackY, 124, tileH, () => {
          if (k === slot) return;
          audio.play('click');
          s.openEquipment(k);
        }),
      );
      const b = tab.faceGroup;
      const rim = selected ? 0xffd574 : item.cur === 'common' ? 0x655878 : accent(item.cur);
      b.add(
        plate(s, 0, 0, 118, tileH, selected ? [0x634562, 0x43293e, 0x875965] : paint.quiet, {
          depth: 5,
          rim,
          r: 10,
          edge: selected ? 4 : 2,
        }),
      );
      const itemArt = icon(s, 0, -1, k, y(66, 0.1));
      b.add(itemArt);
      if (selected && !save.settings.lowMotion) {
        itemArt.y = 3;
        s.tweens.add({ targets: itemArt, y: -1, duration: 145, ease: 'Quad.out' });
        itemArt.once('destroy', () => s.tweens.killTweensOf(itemArt));
      }
      b.add(type(s, 0, 23 - tileH / 2, SLOT_LABEL[k], 17, 103, { color: selected ? paint.gold : paint.ivory }));
      caption(tab, type(s, 0, tileH / 2 - 23, lv + level.level, 16, 106, { color: RARITY_COLOR[item.cur] }));
      if (selected) b.add(s.add.triangle(0, tileH / 2 + 5, 0, 0, 24, 0, 12, 11, 0xffd574));
    });

    // A recipe slip shows one slot in full. Values come from the original gameplay formatters.
    const sheetY = y(299, 0.25),
      sheetH = y(236, 0.265);
    const rel = (a) => sheetY + Math.round((sheetH * a) / 236);
    const dark = { color: paint.tea },
      sub = { color: '#794535' };
    add(plate(s, 270, sheetY + sheetH / 2, 510, sheetH, paint.paper, { r: 12, depth: 6, edge: 3 }));
    label(40, rel(32), SLOT_LABEL[slot], 27, 279, { ...dark, left: true });
    add(plate(s, 425, rel(32), 160, 38, paint.dark, { depth: 1, edge: 2, r: 6 }));
    label(425, rel(31), RARITY_LABEL[info.cur], 18, 144, { color: RARITY_COLOR[info.cur] });
    const lines = add(s.add.graphics());
    for (const a of [57, 124]) {
      for (let x = 39; x < 504; x += 11) lines.fillStyle(0xd69c67).fillRect(x, rel(a), 7, 2);
    }
    const effect = info.cur === 'common' ? T('Temel ekipman', 'Base equipment') : EFFECT_TEXT[slot][info.cur];
    label(270, rel(77), effect, 19, 457, { ...dark, weight: '600' });
    const bonus = ENHANCE_TEXT[slot](en.level);
    label(
      270,
      rel(104),
      slot === 'pan' && !panLevelCut(en.level) ? T('Bonus aralığında değişiklik yok', 'Bonus interval unchanged') : bonus,
      18,
      455,
      sub,
    );
    label(40, rel(145), T('Ustalık', 'Mastery') + '  ' + en.tier + '/' + MASTERY_STEPS.length, 18, 230, { ...dark, left: true });
    label(499, rel(145), lv + en.level + ' / ' + ENHANCE_MAX, 18, 188, { ...dark, right: true });
    add(meter(s, 42, rel(173) - 6, 438, 13, en.level / ENHANCE_MAX, 0x60bf57, 0x684252));
    MASTERY_STEPS.forEach((step) => {
      const x = Math.round(42 + (438 * step) / ENHANCE_MAX),
        got = en.level >= step;
      add(plate(s, x, rel(173), 36, 30, got ? paint.honey : paint.quiet, { r: 6, edge: 2, depth: 2 }));
      label(x, rel(173) - 1, step, 16, 29, got ? dark : {});
    });
    const m = MASTERY[slot][en.tier] || MASTERY[slot][1];
    const mastery = (en.tier ? '' : lv + MASTERY_STEPS[0] + '  ·  ') + MASTERY_TEXT[slot](m);
    label(270, rel(207), mastery, 18, 459, sub);

    if (info.next) {
      label(270, y(556, 0.54), T('Sonraki kalite', 'Next quality') + '  ·  ' + RARITY_LABEL[info.next], 20, 475, {
        color: RARITY_COLOR[info.next],
      });
      label(270, y(583, 0.575), EFFECT_TEXT[slot][info.next], 18, 491, { color: paint.ivory });
    } else {
      add(icon(s, 270, y(552, 0.54), 'star', 29));
      label(270, y(583, 0.575), T('En yüksek kaliteye ulaştın', 'Highest quality reached'), 20, 475, { color: paint.gold });
    }
    if (info.next || !en.max)
      label(
        270,
        y(609, 0.61),
        info.next
          ? T('Başarı %100  ·  Üretimde seviye korunur', '100% success  ·  Crafting keeps your level')
          : T('Güçlendirme başarısı %100', '100% enhancement success'),
        16,
        482,
        { color: paint.dim },
      );
    const reopen = (msg) => {
      app.persist();
      audio.play('coin');
      s.refreshTips();
      page.destroy(true);
      s.overlay = null;
      s.openEquipment(slot, true);
      if (msg) s.toast(msg);
    };
    const trade = (x, heading, skin, enabled, go, cost, gate, done) => {
      const yy = y(676, 0.705),
        h = y(99, 0.09);
      const btn = add(press(s, x, yy, 249, h, go, { enabled }));
      const b = btn.faceGroup;
      b.add(plate(s, 0, 0, 248, h, enabled ? skin : paint.muted, { depth: 6, r: 11 }));
      caption(btn, type(s, 0, -h * 0.21, heading, 22, 218, { color: enabled ? '#ffffff' : paint.ivory, outline: 3 }));
      if (gate || done) {
        const message = done ? T('MAKS', 'MAX') : T(gate + '. seviyeyi bitir', 'Clear level ' + gate);
        if (gate) b.add(icon(s, -86, 15, 'lock', 25));
        b.add(type(s, gate ? 12 : 0, 15, message, 17, 176, { color: done ? paint.gold : paint.ivory }));
      } else {
        const amounts = [
          ['coin', cost.tips, save.tips],
          ['parts', cost.parts, save.currencyParts],
          ['seal', cost.seals, save.bossSeals || 0],
        ].filter((a) => a[1]);
        const space = amounts.length === 3 ? 74 : 92;
        amounts.forEach(([art, n, available], i) => {
          const cx = Math.round((i - (amounts.length - 1) / 2) * space);
          b.add(icon(s, cx - space / 2 + 15, 16, art, 26));
          b.add(type(s, cx + 13, 16, n, 19, space - 30, { color: available < n ? '#ffb9a5' : '#ffffff', outline: 2 }));
        });
      }
    };
    trade(
      143,
      t('ui.craft'),
      paint.green,
      !!(info.next && info.unlocked && info.affordable),
      () => {
        if (craft(save, slot).ok) reopen();
      },
      info.cost,
      info.next && !info.unlocked ? info.gateLevel : null,
      !info.next,
    );
    trade(
      397,
      t('ui.enhance'),
      paint.red,
      !en.max && en.affordable,
      () => {
        const r = enhance(save, slot);
        if (r.ok)
          reopen(
            r.mastery
              ? T(SLOT_LABEL[slot] + ' ustalığı ' + r.mastery + '. kademe!', SLOT_LABEL[slot] + ' mastery tier ' + r.mastery + '!')
              : null,
          );
      },
      en.cost,
      null,
      en.max,
    );

    if (switching) return;
    c = page;
    const rec = stageByLevel(cur).recommendedChefPower;
    label(
      270,
      y(745, 0.805),
      T('Şef Gücü ', 'Chef Power ') + chefPower(save) + '  ·  L' + cur + T(' için önerilen ', ' recommended ') + rec,
      16,
      477,
      { color: paint.dim },
    );
    [
      [T('MALZEME ÇANTASI', 'MATERIAL BAG'), 'bag', () => s.openBag()],
      [T('TARİF DEFTERİ', 'RECIPE BOOK'), 'book', () => s.openRecipeBook('savas')],
      [T('GARDIROP', 'WARDROBE'), 'wardrobe', () => s.openWardrobe()],
    ].forEach(([name, art, go], i) => {
      add(
        shortcut(s, 99 + i * 171, y(797, 0.905), 168, y(81, 0.08), name, art, go, { font: 15, size: y(44, 0.05), skin: paint.panel }),
      );
    });
    s.pilotNavigation(c, 1);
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
