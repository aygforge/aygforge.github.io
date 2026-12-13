// V1.5 Phase 03 screens (mixed into MenuScene): Tip Jar, 28-day gifts, daily/weekly quests with activity rewards,
// 100 achievements, and the one-time notice for rewards delivered at a period change.
// Rewarded ads: only a verified native reward doubles / pays; in the browser the ad buttons stay disabled. A failed or
// cancelled ad never consumes the free claim (Daily.js returns reason 'ad' and changes nothing).
import { app } from '../game/AppState.js';
import { LM_EN } from '../lang.js';
import {
  DAILY03, jarView, claimJar, claimQuick, quickAmount, JAR_CAP_MS, giftView, giftReward, claimGift, questsUnlocked, questView, claimQuest,
  claimActivity, takeCarryover, rollQuests, achievementList, claimAchievement, achievementText, ACH_CATEGORY, ACH_CATEGORIES, achievementsReady,
} from '../systems/Daily.js';
import { msToUtcReset } from '../systems/EnergyService.js';
import { adService } from '../platform/AdService.js';
import { audio } from '../platform/AudioService.js';
import { COSMETICS } from '../events/Cosmetics.js';
import { rewardLines } from './HomeMenu.js';
import { text, button, COLORS } from '../ui/widgets.js';

const T = (tr, en) => (LM_EN ? en : tr);
const hm = (ms) => {
  const m = Math.max(0, Math.floor(ms / 60000));
  return LM_EN ? `${Math.floor(m / 60)} h ${m % 60} min` : `${Math.floor(m / 60)} sa ${m % 60} dk`;
};
const short = (r) => rewardLines(r).join(' · ') || '—';

export const DailyMenus = {
  // shared ad -> claim flow; never pays without a verified reward
  async adClaim(kind, claim, redraw) {
    if (adService.busy) return;
    const res = await adService.show(kind);
    const r = claim(res);
    if (r.ok) return this.claimAndShow(() => r, redraw);
    redraw();
    this.toast(r.reason === 'ad' ? T('Reklam tamamlanmadı: ödülün kaybolmadı, yine alabilirsin.', 'Ad not completed: nothing was lost, you can still claim.') : T('Şu anda alınamıyor.', 'Not available right now.'));
  },
  adLabel(label) {
    return adService.isAvailable() ? label : `${label} — ${T('Android', 'Android')}`;
  },

  // ------------------------------------------------------------------------------------------ Tip Jar
  openTipJar() {
    const save = app.save;
    const { c, top, h } = this.openOverlay(T('BAHŞİŞ KUMBARASI', 'TIP JAR'), 640);
    const W = this.W;
    const v = jarView(save);
    if (!v.unlocked) {
      c.add(this.add.image(W / 2, top + 190, 'pot').setScale(0.9).setAlpha(0.5));
      c.add(text(this, W / 2, top + 330, T(`Menemen ${DAILY03.tipJar.unlockAfterLevel}. chapter'ı geçince açılır.\nSen savaşmadığında da bahşiş ve malzeme biriktirir.`, `Opens after Menemen chapter ${DAILY03.tipJar.unlockAfterLevel}.\nIt collects tips and parts even while you are away.`), 18, COLORS.cream, { wrap: W - 90 }));
      return;
    }
    c.add(this.add.image(W / 2, top + 150, 'pot').setScale(0.75));
    const amount = text(this, W / 2, top + 230, '', 26, COLORS.gold, { strokeThickness: 5 });
    const info = text(this, W / 2, top + 272, '', 15, '#d8c9b0', { wrap: W - 80 });
    const bar = this.add.graphics();
    c.add([amount, info, bar]);
    const draw = () => {
      const x = jarView(save);
      amount.setText(T(`${x.tips} bahşiş · ${x.parts} malzeme`, `${x.tips} tips · ${x.parts} parts`));
      info.setText(T(`Saatte ~${Math.round(x.perHour.tips * 3600000)} bahşiş · ${(x.perHour.parts * 3600000).toFixed(1)} malzeme\nDolum: ${hm(x.accMs)} / ${DAILY03.tipJar.capHours} sa${x.full ? ' — DOLU' : ''}`, `~${Math.round(x.perHour.tips * 3600000)} tips · ${(x.perHour.parts * 3600000).toFixed(1)} parts per hour\nFilled: ${hm(x.accMs)} / ${DAILY03.tipJar.capHours} h${x.full ? ' — FULL' : ''}`));
      bar.clear();
      bar.fillStyle(0x000000, 0.35).fillRoundedRect(70, top + 318, W - 140, 18, 9);
      bar.fillStyle(x.full ? 0xffb35a : 0x8be07a, 1).fillRoundedRect(70, top + 318, Math.max(18, ((W - 140) * x.accMs) / JAR_CAP_MS), 18, 9);
      return x;
    };
    const x = draw();
    const redraw = () => this.overlay === c && this.openTipJar();
    c.add(button(this, W / 2, top + 380, 300, 56, T('TOPLA', 'COLLECT'), () => this.claimAndShow(() => claimJar(save, null), redraw), { size: 20, skin: 'green', enabled: x.claimable }));
    c.add(button(this, W / 2, top + 448, 380, 48, this.adLabel(T('×2 TOPLA (reklam)', '×2 COLLECT (ad)')), () => this.adClaim(DAILY03.tipJar.adPlacements.double, (res) => claimJar(save, res), redraw), { size: 15, skin: 'yellow', enabled: adService.isAvailable() && x.claimable }));
    const q = quickAmount(save);
    c.add(button(this, W / 2, top + 512, 380, 48, this.adLabel(T(`HIZLI SERVİS +${q.tips} (reklam) · ${x.quickLeft}/${DAILY03.tipJar.quickService.perUtcDay}`, `QUICK SERVICE +${q.tips} (ad) · ${x.quickLeft}/${DAILY03.tipJar.quickService.perUtcDay}`)), () => this.adClaim(DAILY03.tipJar.adPlacements.quick, (res) => claimQuick(save, res), redraw), { size: 14, skin: 'purple', enabled: adService.isAvailable() && x.quickLeft > 0 }));
    c.add(text(this, W / 2, top + h - 64, T(`Tavan ${DAILY03.tipJar.capHours} saat. Hızlı Servis ${DAILY03.tipJar.quickService.minutes} dk'lık geliri hemen verir, kumbarayı boşaltmaz.`, `Cap ${DAILY03.tipJar.capHours} hours. Quick Service pays ${DAILY03.tipJar.quickService.minutes} min of income at once and keeps the jar.`), 13, '#b7a9c4', { wrap: W - 80 }));
    const tick = () => this.time.delayedCall(1000, () => {
      if (this.overlay !== c || !c.active) return;
      draw();
      tick();
    });
    tick();
  },

  // ------------------------------------------------------------------------------------------ 28-day gifts
  openDailyGift() {
    const save = app.save;
    const { c, top, h } = this.openOverlay(T('GÜNLÜK HEDİYE', 'DAILY GIFT'), 760);
    const W = this.W;
    const v = giftView(save);
    if (!v.unlocked) {
      c.add(text(this, W / 2, top + 260, T('Menemen 1. chapter\'ı geçince açılır.\n28 günlük hediye döngüsü: gün kaçırmak sıfırlamaz.', 'Opens after Menemen chapter 1.\n28-day gift cycle: missing a day never resets it.'), 18, COLORS.cream, { wrap: W - 90 }));
      return;
    }
    c.add(text(this, W / 2, top + 60, T(`Döngü ${v.cycle + 1} · Gün ${v.next + 1}/28 · gün kaçırmak sıfırlamaz`, `Cycle ${v.cycle + 1} · Day ${v.next + 1}/28 · missing days never resets`), 14, '#d8c9b0'));
    const cols = 7;
    const cw = Math.floor((W - 60) / cols);
    const ch = 84;
    for (let i = 0; i < 28; i++) {
      const d = DAILY03.dailyGift.days[i];
      const r = giftReward(save, i, v.cycle);
      const x = 30 + cw * (i % cols) + cw / 2;
      const y = top + 120 + Math.floor(i / cols) * (ch + 8);
      const done = i < v.next;
      const cur = i === v.next;
      const g = this.add.graphics();
      g.fillStyle(cur ? 0xffc928 : d.big ? 0x9a5cf0 : 0x2b2440, done ? 0.35 : 0.95).fillRoundedRect(x - cw / 2 + 3, y - ch / 2, cw - 6, ch, 10);
      if (cur && v.ready) g.lineStyle(3, 0xffffff, 1).strokeRoundedRect(x - cw / 2 + 3, y - ch / 2, cw - 6, ch, 10);
      c.add(g);
      c.add(text(this, x, y - 28, `${i + 1}`, 13, cur ? '#3a2a00' : '#ffffff'));
      const icon = r.cosmetic && this.textures.exists(r.cosmetic) ? r.cosmetic : r.tips ? 'coin' : r.parts ? 'ic_parts' : 'ic_energy';
      c.add(this.add.image(x, y - 4, icon).setScale(icon === 'coin' ? 2.6 : 1.9).setAlpha(done ? 0.5 : 1));
      c.add(text(this, x, y + 24, r.tips ? `${r.tips}` : r.parts ? `${r.parts}` : `+${r.energy}`, 12, cur ? '#3a2a00' : COLORS.cream));
      if (done) c.add(text(this, x, y, '✓', 30, '#8be07a', { strokeThickness: 5 }));
    }
    const today = giftReward(save, v.next, v.cycle);
    const cos = today.cosmetic ? COSMETICS[today.cosmetic] : null;
    const by = top + 120 + 4 * (ch + 8) + 10;
    c.add(text(this, W / 2, by, T(`Bugün: ${short(today)}`, `Today: ${short(today)}`) + (cos && app.save.cosmetics?.owned?.[today.cosmetic] ? T(' (sende var: bahşiş olarak)', ' (owned: paid as tips)') : ''), 15, COLORS.gold, { wrap: W - 70 }));
    const redraw = () => this.overlay === c && this.openDailyGift();
    c.add(button(this, W / 2, by + 62, 300, 56, v.ready ? T('AL', 'CLAIM') : T('YARIN TEKRAR GEL', 'COME BACK TOMORROW'), () => this.claimAndShow(() => claimGift(save, null), redraw), { size: 18, skin: 'green', enabled: v.ready }));
    c.add(button(this, W / 2, by + 128, 380, 48, this.adLabel(T('×2 AL (reklam, kozmetik katlanmaz)', '×2 CLAIM (ad, cosmetics not doubled)')), () => this.adClaim(DAILY03.dailyGift.adPlacement, (res) => claimGift(save, res), redraw), { size: 14, skin: 'yellow', enabled: adService.isAvailable() && v.ready }));
    c.add(text(this, W / 2, top + h - 56, T(`Yeni gün: 00:00 UTC (~${hm(msToUtcReset(Date.now()))})`, `New day: 00:00 UTC (~${hm(msToUtcReset(Date.now()))})`), 13, '#b7a9c4'));
  },

  // ------------------------------------------------------------------------------------------ quests + achievements
  openQuests(tab = 'daily', page = 0, cat = null) {
    const save = app.save;
    const { c, top, h } = this.openOverlay(T('GÖREVLER', 'QUESTS'), 880);
    const W = this.W;
    const achN = achievementsReady(save);
    const tabs = [['daily', T('GÜNLÜK', 'DAILY')], ['weekly', T('HAFTALIK', 'WEEKLY')], ['ach', T('BAŞARIMLAR', 'ACHIEVEMENTS')]];
    tabs.forEach(([id, label], i) => {
      const v = id !== 'ach' && questsUnlocked(save) ? questView(save, id) : null;
      const dot = id === 'ach' ? achN > 0 : !!v && (v.list.some((q) => q.done && !q.claimed) || v.acts.some((a) => a.ready));
      c.add(button(this, 30 + (W - 60) / 6 + i * ((W - 60) / 3), top + 64, (W - 60) / 3 - 10, 44, label, () => this.openQuests(id), { size: 14, skin: tab === id ? 'yellow' : 'blue', badge: dot }));
    });
    if (tab === 'ach') return this.drawAchievements(c, top, h, page, cat);
    if (!questsUnlocked(save)) {
      c.add(text(this, W / 2, top + 300, T(`Menemen ${DAILY03.quests.unlockAfterLevel}. chapter'ı geçince açılır.\nHer gün ${DAILY03.quests.activeDaily}, her hafta ${DAILY03.quests.activeWeekly} görev.`, `Opens after Menemen chapter ${DAILY03.quests.unlockAfterLevel}.\n${DAILY03.quests.activeDaily} daily and ${DAILY03.quests.activeWeekly} weekly quests.`), 18, COLORS.cream, { wrap: W - 90 }));
      return;
    }
    const v = questView(save, tab);
    const redraw = () => this.overlay === c && this.openQuests(tab);
    // activity bar + 4 chests
    const by = top + 120;
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.35).fillRoundedRect(46, by + 34, W - 92, 14, 7);
    g.fillStyle(0x8be07a, 1).fillRoundedRect(46, by + 34, Math.max(14, ((W - 92) * Math.min(v.points, v.acts.at(-1).at)) / v.acts.at(-1).at), 14, 7);
    c.add(g);
    c.add(text(this, 46, by + 8, T(`Aktivite: ${v.points}`, `Activity: ${v.points}`), 15, COLORS.gold, { ox: 0 }));
    const reset = tab === 'daily' ? msToUtcReset(Date.now()) : weekReset(Date.now());
    c.add(text(this, W - 46, by + 8, T(`Yenilenme ~${hm(reset)}`, `Resets in ~${hm(reset)}`), 13, '#b7a9c4', { ox: 1 }));
    v.acts.forEach((a) => {
      const x = 46 + ((W - 92) * a.at) / v.acts.at(-1).at;
      c.add(button(this, Math.min(W - 56, x - 4), by + 82, 72, 48, a.claimed ? '✓' : `${a.at}`, () => this.claimAndShow(() => claimActivity(save, tab, a.at), redraw), { size: 15, skin: a.ready ? 'yellow' : a.claimed ? 'green' : 'grey', enabled: a.ready, badge: a.ready }));
    });
    c.add(text(this, W / 2, by + 124, T(`Görev başına ${DAILY03.quests.pointsPerQuest} puan · alınmayan ödüller dönem sonunda otomatik teslim edilir`, `${DAILY03.quests.pointsPerQuest} points per quest · unclaimed rewards are delivered when the period ends`), 12, '#b7a9c4', { wrap: W - 80 }));
    const rowH = tab === 'daily' ? 80 : 64;
    v.list.forEach((q, i) => {
      const y = by + 170 + i * rowH;
      const g2 = this.add.graphics();
      g2.fillStyle(q.claimed ? 0x2f8f24 : 0x2b2440, q.claimed ? 0.35 : 0.85).fillRoundedRect(36, y - rowH / 2 + 4, W - 72, rowH - 8, 12);
      c.add(g2);
      c.add(text(this, 52, y - 10, q.text, 15, q.done ? '#8be07a' : COLORS.cream, { ox: 0, wrap: W - 230 }));
      c.add(text(this, 52, y + 14, `${q.progress}/${q.target} · ${short(q.reward)} · +${DAILY03.quests.pointsPerQuest}`, 12, '#d8c9b0', { ox: 0 }));
      c.add(button(this, W - 100, y, 110, 40, q.claimed ? T('ALINDI', 'CLAIMED') : T('AL', 'CLAIM'), () => this.claimAndShow(() => claimQuest(save, tab, q.id), redraw), { size: 14, skin: 'green', enabled: q.done && !q.claimed }));
    });
  },

  drawAchievements(c, top, h, page = 0, cat = null) {
    const save = app.save;
    const W = this.W;
    const all = achievementList(save);
    // category chips (7) + "all"
    const cats = [null, ...ACH_CATEGORIES];
    const cw = (W - 40) / 4;
    cats.forEach((k, i) => {
      const label = k ? ACH_CATEGORY[k][LM_EN ? 1 : 0] : T('Tümü', 'All');
      const ready = all.some((a) => (!k || a.cat === k) && a.done && !a.claimed);
      c.add(button(this, 20 + cw / 2 + (i % 4) * cw, top + 116 + Math.floor(i / 4) * 46, cw - 8, 38, label, () => this.openQuests('ach', 0, k), { size: 12, skin: cat === k ? 'yellow' : 'purple', badge: ready }));
    });
    // claimable first, then in progress, then claimed
    const order = (a) => (a.done && !a.claimed ? 0 : !a.done ? 1 : 2);
    const list = all.filter((a) => !cat || a.cat === cat).sort((a, b) => order(a) - order(b));
    const per = 7;
    const pages = Math.max(1, Math.ceil(list.length / per));
    page = Math.max(0, Math.min(pages - 1, page));
    const doneN = all.filter((a) => a.claimed).length;
    c.add(text(this, W / 2, top + 220, T(`Alınan: ${doneN}/${all.length}`, `Claimed: ${doneN}/${all.length}`), 14, COLORS.gold));
    const redraw = () => this.overlay === c && this.openQuests('ach', page, cat);
    list.slice(page * per, page * per + per).forEach((a, i) => {
      const y = top + 270 + i * 74;
      const g = this.add.graphics();
      g.fillStyle(a.claimed ? 0x2f8f24 : 0x2b2440, a.claimed ? 0.35 : 0.85).fillRoundedRect(36, y - 33, W - 72, 66, 12);
      c.add(g);
      c.add(text(this, 52, y - 12, `${ACH_CATEGORY[a.cat][LM_EN ? 1 : 0]} · ${achievementText(a)}`, 14, a.done ? '#8be07a' : COLORS.cream, { ox: 0, wrap: W - 230 }));
      c.add(text(this, 52, y + 14, `${a.value}/${a.target} · ${short(a.reward)}`, 12, '#d8c9b0', { ox: 0 }));
      c.add(button(this, W - 100, y, 110, 40, a.claimed ? T('ALINDI', 'CLAIMED') : T('AL', 'CLAIM'), () => this.claimAndShow(() => claimAchievement(save, a.id), redraw), { size: 14, skin: 'green', enabled: a.done && !a.claimed }));
    });
    const py = top + 270 + per * 74 - 10;
    c.add(button(this, W / 2 - 130, py, 90, 40, '◀', () => this.openQuests('ach', page - 1, cat), { size: 18, enabled: page > 0 }));
    c.add(text(this, W / 2, py, `${page + 1}/${pages}`, 16, COLORS.cream));
    c.add(button(this, W / 2 + 130, py, 90, 40, '▶', () => this.openQuests('ach', page + 1, cat), { size: 18, enabled: page < pages - 1 }));
  },

  // Period change: rewards of completed-but-unclaimed quests / earned activity chests were delivered; say so once.
  showCarryover() {
    rollQuests(app.save);
    const got = takeCarryover(app.save);
    if (!got.length) return;
    app.persist();
    this.refreshTips?.();
    const sum = {};
    for (const g of got) for (const k of ['tips', 'parts', 'energy', 'seals', 'cosmeticTips']) sum[k] = (sum[k] || 0) + (g.granted[k] || 0);
    this.toast(T(`Geçen dönemden alınmamış görev ödülleri teslim edildi: ${short({ ...sum, tips: sum.tips + sum.cosmeticTips })}`, `Unclaimed quest rewards from the last period were delivered: ${short({ ...sum, tips: sum.tips + sum.cosmeticTips })}`));
  },
};

function weekReset(now) {
  const d = new Date(now);
  const daysToMon = (8 - d.getUTCDay()) % 7 || 7;
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + daysToMon) - now;
}

export function installDailyMenus(cls) {
  Object.assign(cls.prototype, DailyMenus);
}
