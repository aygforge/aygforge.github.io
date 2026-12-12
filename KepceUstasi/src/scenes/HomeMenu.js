// V1.5 Phase 02 main menu (mixed into MenuScene): themed restaurant + BATTLE tab, chapter flags per episode,
// recommended power, five-tab bottom navigation (Shop / Equipment / Battle / Upgrade / Events), rank & milestone
// screen, 60 chapter rewards, energy screen and the episode completion celebration.
// Only existing assets are used (restaurant background, chef + cosmetics, enemies, dishes, UI icons); the
// episode facade (awning) and the flags are drawn with graphics.
import Phaser from 'phaser';
import { app } from '../game/AppState.js';
import { modesUnlocked, modeRewardsReady } from '../systems/Modes.js';
import { storeBadges } from '../systems/Store.js';
import { LM_EN } from '../lang.js';
import { ENEMIES } from '../data/content.js';
import { findChapter, stageByLevel, LEVEL_COUNT } from '../data/stages.js';
import { currentLevel, stageState, isStageUnlocked, chefPower } from '../systems/Progression.js';
import { msToNextPoint, msToUtcReset, adRefillsLeft, applyAdRefill, ENERGY, energyCap, hasFreeAttempt } from '../systems/EnergyService.js';
import { RANKS, rankOf, nextRank, mainTotal, MAIN_MAX, MAIN_IDS } from '../systems/MainUpgrades.js';
import {
  EPISODES, episodeOf, chapterInEpisode, episodeColor, chapterReward, chapterRewardState, claimChapterReward, isChapterRewardLevel,
  readyChapterRewards, readyMilestones, MILESTONE_REWARDS, milestoneState, claimMilestoneReward, pendingCelebrations, markCelebrated,
} from '../systems/Rewards.js';
import { COSMETICS } from '../events/Cosmetics.js';
import { chefLayers } from '../events/Cosmetics.js';
import { dailyBadges, jarUnlocked, giftUnlocked } from '../systems/Daily.js';
import { adService } from '../platform/AdService.js';
import { consumeAdReward } from '../systems/Monetization.js';
import { audio } from '../platform/AudioService.js';
import { chapterName, t } from '../i18n.js';
import { text, panel, button, badge, COLORS } from '../ui/widgets.js';

const T = (tr, en) => (LM_EN ? en : tr);
const hex = (s) => Phaser.Display.Color.HexStringToColor(s).color;
const CAT = { hat: T('Şapka', 'Hat'), outfit: T('Kıyafet', 'Outfit'), ladle: T('Kepçe', 'Ladle'), cauldron: T('Kazan', 'Cauldron'), projectile: T('Atış efekti', 'Shot effect'), kitchen: T('Mutfak', 'Kitchen'), apron: T('Önlük', 'Apron') };
const cosName = (id) => {
  const c = COSMETICS[id];
  if (!c) return id;
  const n = typeof c.name === 'object' ? (LM_EN ? c.name.en : c.name.tr) : c.name;
  return n || CAT[c.category] || id;
};
export function rewardLines(r) {
  const out = [];
  if (r.tips) out.push(T(`${r.tips} bahşiş`, `${r.tips} tips`));
  if (r.parts) out.push(T(`${r.parts} malzeme`, `${r.parts} parts`));
  if (r.energy) out.push(T(`+${r.energy} enerji`, `+${r.energy} energy`));
  if (r.seals) out.push(T(`${r.seals} boss mührü`, `${r.seals} boss seal`));
  if (r.cosmetic) out.push(`${cosName(r.cosmetic)} (${CAT[COSMETICS[r.cosmetic]?.category] || ''})`);
  return out;
}
const firstOpenIn = (save, ep) => {
  const lv = Array.from({ length: 10 }, (_, i) => (ep - 1) * 10 + i + 1).filter((l) => l <= LEVEL_COUNT && isStageUnlocked(save, l));
  return lv.find((l) => !stageState(save, l).cleared) ?? lv[0] ?? null;
};

export const HomeMenu = {
  // ------------------------------------------------------------------------------------------ battle tab (home)
  rebuildHome() {
    if (this.homeC) {
      this.tweens.killTweensOf(this.homeTw || []);
      this.homeC.destroy(true);
      this.homeMask?.destroy();
    }
    const { W, H } = this;
    const C = this.add.container(0, 0);
    this.homeC = C;
    this.homeTw = [];
    const add = (o) => (C.add(o), o);
    const save = app.save;
    const run = save.activeRun;
    const runCh = run ? findChapter(run.chapterId) : null;
    const cur = currentLevel(save);
    if (!this.selLevel || !isStageUnlocked(save, this.selLevel)) this.selLevel = runCh?.isStage ? runCh.level : cur;
    if (!this.viewEp) this.viewEp = episodeOf(this.selLevel);
    const ep = this.viewEp;
    const inEp = episodeOf(this.selLevel) === ep;
    const sel = inEp ? stageByLevel(this.selLevel) : null;
    const shown = runCh || sel || stageByLevel((ep - 1) * 10 + 1);
    app.ui = { selLevel: this.selLevel, viewEp: this.viewEp };
    const epColor = hex(episodeColor(ep));

    // ---- rank chip (opens ranks & milestone rewards)
    const rank = rankOf(save);
    const msReady = readyMilestones(save).length;
    add(button(this, W / 2, 104, 300, 40, `${LM_EN ? rank.en : rank.tr} · ${mainTotal(save)}/${MAIN_MAX * MAIN_IDS.length}`, () => this.openRanks(), { skin: 'purple', size: 16, radius: 16, badge: msReady > 0 }));

    // ---- restaurant: shared scene + episode facade (awning colour, dish, theme tint)
    const y0 = H - 214; // battle button centre
    const flagsY = y0 - 140;
    const cw = 500;
    const cx = W / 2 - cw / 2;
    const cy = 136;
    const chH = Math.max(260, flagsY - 46 - cy);
    add(panel(this, cx - 6, cy - 6, cw + 12, chH + 12, { fill: 0x2a223f, light: 0x3a3358, radius: 26 }));
    const wall = add(this.add.rectangle(cx, cy, cw, chH, 0xc8693f).setOrigin(0));
    const bg = add(this.add.image(W / 2, cy + chH - 70, 'restaurant_bg').setOrigin(0.5, 200 / 320).setScale(2.9));
    if (shown.theme) {
      bg.setTint(shown.theme);
      const mul = (a, b, sh) => Math.round((((a >> sh) & 255) * ((b >> sh) & 255)) / 255) << sh;
      wall.setFillStyle(mul(0xc8693f, shown.theme, 16) | mul(0xc8693f, shown.theme, 8) | mul(0xc8693f, shown.theme, 0));
    }
    const mask = this.make.graphics({ add: false });
    mask.fillStyle(0xffffff);
    mask.fillRoundedRect(cx, cy, cw, chH, 22);
    this.homeMask = mask;
    const gm = mask.createGeometryMask();
    bg.setMask(gm);
    wall.setMask(gm);
    // awning (episode colour) with a scalloped edge
    const aw = add(this.add.graphics());
    const stripes = 10;
    const sw = cw / stripes;
    for (let i = 0; i < stripes; i++) {
      aw.fillStyle(i % 2 ? 0xfff3e0 : epColor, 1);
      aw.fillRect(cx + i * sw, cy, sw, 34);
      aw.fillCircle(cx + i * sw + sw / 2, cy + 34, sw / 2);
    }
    aw.setMask(gm);
    const sign = add(this.add.graphics());
    sign.fillStyle(COLORS.panelEdge, 0.85);
    sign.fillRoundedRect(W / 2 - 190, cy + 54, 380, 40, 20);
    add(text(this, W / 2, cy + 74, `${T('BÖLÜM', 'EPISODE')} ${ep} · ${chapterName(stageByLevel((ep - 1) * 10 + 1))}`, 20, '#ffffff', { strokeThickness: 4 }));
    const floorY = cy + chH - 50;
    const chef = add(this.add.image(cx + 110, floorY, 'chef').setOrigin(0.5, 1).setScale(5.5));
    const layers = chefLayers(save, this, chef); // wardrobe cosmetics on the chef (visual only)
    layers.forEach((l) => C.add(l));
    this.baseChef = chef;
    this.baseChefLayers = layers;
    const foe = ENEMIES[shown.boss];
    const foeImg = foe ? add(this.add.image(cx + cw - 100, floorY, foe.sprite || shown.boss).setOrigin(0.5, 1).setScale(foe.boss && !foe.elite ? 4 : 4.8)) : null;
    if (foe?.tint) foeImg.setTint(foe.tint);
    add(this.add.image(W / 2 + 10, floorY + 4, shown.dish || 'dish_menemen').setOrigin(0.5, 1).setScale(2.6));
    if (!save.settings.lowMotion) {
      this.homeTw.push(chef, ...layers);
      this.tweens.add({ targets: [chef, ...layers], y: '-=4', duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      if (foeImg) {
        this.homeTw.push(foeImg);
        this.tweens.add({ targets: foeImg, y: foeImg.y - 6, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      }
    }
    const tagTxt = shown.stageType === 'chapter_boss' ? 'BOSS' : shown.stageType === 'mini_boss' ? 'MINI BOSS' : /dual|triple/.test(shown.stageType || '') ? T('ELİT FİNAL', 'ELITE FINAL') : null;
    if (tagTxt) {
      const tag = add(this.add.graphics());
      tag.fillStyle(0xf2525a, 1);
      tag.fillRoundedRect(cx + cw - 132, cy + 104, 120, 30, 15);
      add(text(this, cx + cw - 72, cy + 119, tagTxt, 15, '#ffffff', { strokeThickness: 3 }));
    }
    if (foe) add(text(this, W / 2, cy + chH - 20, `${T('Final', 'Final')}: ${shown.finalName || foe.name}`, 16, '#ffffff', { strokeThickness: 4 }));

    // ---- chapter flags of the viewed episode (◀ ▶ = previous / next episode)
    add(button(this, 24, flagsY, 40, 54, '◀', () => this.viewEpisode(ep - 1), { size: 20, radius: 12, enabled: ep > 1 }));
    add(button(this, W - 24, flagsY, 40, 54, '▶', () => this.viewEpisode(ep + 1), { size: 20, radius: 12, enabled: ep < EPISODES }));
    const step = (W - 104) / 9;
    for (let k = 0; k < 10; k++) {
      const lvl = (ep - 1) * 10 + k + 1;
      if (lvl > LEVEL_COUNT) break;
      const x = 52 + k * step;
      const st = stageState(save, lvl);
      const open = isStageUnlocked(save, lvl);
      const isSel = lvl === this.selLevel && inEp;
      const g = add(this.add.graphics());
      const top = flagsY - 26 - (isSel ? 6 : 0);
      g.fillStyle(0x3b2a1a, 1);
      g.fillRect(x - 15, top, 4, 54);
      const col = !open ? 0x5a5068 : st.cleared ? 0x4fb84f : epColor;
      if (isSel) {
        g.fillStyle(0xffffff, 1);
        g.fillRoundedRect(x - 14, top - 3, 36, 32, 6);
      }
      g.fillStyle(col, 1);
      g.fillRoundedRect(x - 11, top, 30, 26, 5);
      g.fillTriangle(x + 19, top, x + 19, top + 26, x + 27, top + 13);
      add(text(this, x + 6, top + 13, String(k + 1), 15, open ? '#ffffff' : '#a99fb8', { strokeThickness: 3 }));
      if (st.cleared) add(text(this, x + 2, flagsY + 20, '★'.repeat(st.stars || 0) || '✓', 10, COLORS.gold, { strokeThickness: 2 }));
      else if (!open) add(text(this, x + 2, flagsY + 20, '—', 10, '#8d84a0'));
      if (isChapterRewardLevel(lvl)) {
        const rs = chapterRewardState(save, lvl);
        add(this.add.image(x + 12, top - 10, 'coin').setScale(1.1).setAlpha(rs === 'claimed' ? 0.35 : 1));
        if (rs === 'ready') add(badge(this, x + 24, top - 12));
      }
      const hit = add(this.add.zone(x + 4, flagsY, step - 2, 74).setInteractive());
      hit.on('pointerup', () => {
        if (!open) return this.toast(T(`Chapter ${k + 1} kilitli: önce önceki chapter'ı geç.`, `Chapter ${k + 1} is locked: clear the previous chapter first.`));
        audio.play('click');
        this.selLevel = lvl;
        this.rebuildHome();
      });
    }

    // ---- battle panel: chapter, recommended power, start button + energy cost
    if (run) {
      const wave = run.run.wave > (runCh.waves?.length ?? 6) ? 'Final' : T(`Dalga ${run.run.wave}`, `Wave ${run.run.wave}`);
      add(text(this, W / 2, y0 - 72, runCh.isStage ? `L${runCh.level} · ${runCh.name}` : runCh.name, 18, COLORS.cream, { strokeThickness: 4 }));
      add(button(this, W / 2, y0, 260, 92, t('menu.continue'), () => this.startRun({ snapshot: run }), { size: 32, skin: 'green' }));
      add(text(this, W / 2, y0 + 66, T(`${wave} başı · enerji düşmez`, `${wave} · no energy cost`), 14, '#ffffff'));
    } else if (sel) {
      const sg = chefPower(save);
      const rec = sel.recommendedChefPower;
      add(text(this, W / 2, y0 - 88, `Chapter ${chapterInEpisode(sel.level)} · ${sel.name}`, 19, COLORS.cream, { strokeThickness: 4 }));
      add(text(this, W / 2, y0 - 62, `${t('ui.chefPower')} ${sg} · ${t('ui.recommended')} ${rec}`, 15, sg >= rec ? '#8be07a' : '#ffb35a', { strokeThickness: 3 }));
      add(button(this, W / 2, y0, 260, 92, T('SAVAŞ!', 'BATTLE!'), () => this.playLevel(sel.level), { size: 38, skin: 'red' }));
      const cost = add(this.add.graphics());
      cost.fillStyle(COLORS.panelEdge, 0.85);
      cost.fillRoundedRect(W / 2 - 70, y0 + 52, 140, 30, 15);
      const free = hasFreeAttempt(save.energy, sel.level);
      add(this.add.image(W / 2 - 46, y0 + 67, 'ic_energy').setScale(1.6));
      add(text(this, W / 2 + 10, y0 + 67, free ? T('ÜCRETSİZ', 'FREE') : `${sel.energyCost}${stageState(save, sel.level).cleared ? T(' · tekrar', ' · replay') : ''}`, 15, free ? '#8be07a' : '#9ef0ff', { strokeThickness: 3 }));
    } else {
      const need = (ep - 1) * 10;
      add(text(this, W / 2, y0 - 20, T(`Bu bölüm kilitli.\nAçmak için L${need}'u geç.`, `This episode is locked.\nClear L${need} to open it.`), 18, '#ffb35a', { strokeThickness: 4 }));
      add(button(this, W / 2, y0 + 50, 220, 50, T('GÜNCEL CHAPTER', 'CURRENT CHAPTER'), () => this.viewEpisode(episodeOf(cur), cur), { size: 16 }));
    }

    // ---- quick access (only working features; badges only for something really claimable)
    // V1.5 Phase 03: three per column — gift / rewards / quests on the left, tip jar / modes / wardrobe on the right
    const side = { iconScale: 2.3, size: 10, radius: 14 };
    const chReady = readyChapterRewards(save).length;
    const db = dailyBadges(save, Date.now());
    const qy = [y0 - 70, y0 - 6, y0 + 58];
    const qw = 68;
    const qh = 56;
    add(button(this, 46, qy[0], qw, qh, T('HEDİYE', 'GIFT'), () => this.openDailyGift(), { ...side, skin: giftUnlocked(save) ? 'orange' : 'grey', icon: 'ic_star', badge: db.gift }));
    add(button(this, 46, qy[1], qw, qh, T('ÖDÜLLER', 'REWARDS'), () => this.openChapterRewards(), { ...side, skin: 'yellow', icon: 'coin', iconScale: 2.6, badge: chReady > 0 }));
    add(button(this, 46, qy[2], qw, qh, t('menu.quests'), () => this.openQuests(), { ...side, skin: 'green', icon: 'ic_quests', badge: db.quests + db.achievements > 0 }));
    add(button(this, W - 46, qy[0], qw, qh, T('KUMBARA', 'TIP JAR'), () => this.openTipJar(), { ...side, skin: jarUnlocked(save) ? 'orange' : 'grey', icon: 'pot', iconScale: 0.22, badge: db.jar }));
    add(button(this, W - 46, qy[1], qw, qh, T('MODLAR', 'MODES'), () => this.openModes(), { ...side, skin: modesUnlocked(save) ? 'purple' : 'grey', icon: 'ic_tower', badge: modeRewardsReady(save) > 0 }));
    add(button(this, W - 46, qy[2], qw, qh, T('GARDIROP', 'WARDROBE'), () => this.openWardrobe(), { ...side, skin: 'blue', icon: 'regular_wardrobe' }));

    // ---- bottom navigation: Shop / Equipment / BATTLE / Upgrade / Events (no navigation inside battles)
    const ev = this.eventInfo || {};
    const evIcon = ev.cfg && this.textures.exists(ev.cfg.visualTheme?.eventButton) ? ev.cfg.visualTheme.eventButton : 'ic_star';
    const nav = [
      [t('menu.shop'), 'ic_shop', () => this.openShop(storeBadges(save) ? 'growth' : 'cosmetics'), storeBadges(save) > 0],
      [t('menu.equipment'), 'ic_gear', () => this.openEquipment(), false],
      [T('SAVAŞ', 'BATTLE'), 'ic_play', () => this.viewEpisode(episodeOf(cur), cur), false],
      [t('menu.upgrade'), 'ic_upgrade', () => this.openUpgrades(), msReady > 0],
      [T('ETKİNLİK', 'EVENTS'), evIcon, () => this.openEventsTab(), !!ev.dot],
    ];
    const tw = 96;
    const gap = (W - 16 - 5 * tw) / 4;
    nav.forEach(([label, icon, go, dot], i) => add(button(this, 8 + tw / 2 + i * (tw + gap), H - 74, tw, i === 2 ? 98 : 92, label, go, { skin: i === 2 ? 'yellow' : 'blue', icon, iconScale: 3.2, size: 15, radius: 18, badge: dot })));
  },

  viewEpisode(ep, level = null) {
    ep = Math.max(1, Math.min(EPISODES, ep));
    this.viewEp = ep;
    this.selLevel = level ?? firstOpenIn(app.save, ep) ?? this.selLevel;
    audio.play('click');
    this.rebuildHome();
  },

  // ------------------------------------------------------------------------------------------ energy screen
  openEnergy() {
    const { c, top, h } = this.openOverlay(T('ENERJİ', 'ENERGY'), 560);
    const e = app.save.energy;
    const now = Date.now();
    const ms = msToNextPoint(e, now);
    const rank = rankOf(app.save);
    const nr = nextRank(app.save);
    c.add(text(this, this.W / 2, top + 84, `${e.value} / ${energyCap(e)}`, 40, '#9ef0ff'));
    c.add(text(this, this.W / 2, top + 140, ms ? T(`Sonraki +1: ${Math.ceil(ms / 60000)} dk`, `Next +1: ${Math.ceil(ms / 60000)} min`) : T('Kapasite dolu', 'Capacity full'), 17, COLORS.cream));
    c.add(text(this, this.W / 2, top + 190, T(
      `${ENERGY.regenMinutesPerPoint} dakikada 1 enerji (çevrimdışı da), kapasitede durur.\nSavaş ${ENERGY.costPerRun} enerji · ödül enerjisi kapasiteyi aşabilir.\nKapasite rütbeyle artar: ${rank.tr} ${rank.energyCap}${nr ? ` · ${nr.tr} (${nr.minTotal}) ${nr.energyCap}` : ''}`,
      `1 energy every ${ENERGY.regenMinutesPerPoint} minutes (offline too), stops at the capacity.\nBattle ${ENERGY.costPerRun} energy · reward energy may exceed the capacity.\nCapacity grows with rank: ${rank.en} ${rank.energyCap}${nr ? ` · ${nr.en} (${nr.minTotal}) ${nr.energyCap}` : ''}`), 15, '#d8c9b0', { wrap: this.W - 80 }));
    const left = adRefillsLeft(e, now);
    c.add(text(this, this.W / 2, top + 300, T(`${t('ui.adRefill')}: ${left}/${ENERGY.dailyAdFullRefills} · UTC ~${Math.ceil(msToUtcReset(now) / 3600000)} sa`, `${t('ui.adRefill')}: ${left}/${ENERGY.dailyAdFullRefills} · UTC ~${Math.ceil(msToUtcReset(now) / 3600000)} h`), 15, '#9ef0ff'));
    c.add(this.adEnergyButton(this.W / 2, top + h - 120, () => this.openEnergy()));
  },

  // rewarded +10 energy: only a verified native reward counts; in the browser the button stays disabled
  adEnergyButton(x, y, after) {
    const can = () => adService.isAvailable() && adRefillsLeft(app.save.energy, Date.now()) > 0 && app.save.energy.value < energyCap(app.save.energy);
    const ad = button(this, x, y, 400, 48, adService.isAvailable() ? T(`+${ENERGY.adAmount} ENERJİ (reklam)`, `+${ENERGY.adAmount} ENERGY (ad)`) : T(`+${ENERGY.adAmount} enerji (reklam) — Android sürümünde`, `+${ENERGY.adAmount} energy (ad) — Android version`), async () => {
      if (adService.busy || !can()) return;
      ad.setEnabled(false);
      const res = await adService.show('rewarded_energy_refill');
      const r = consumeAdReward(app.save, res) ? applyAdRefill(app.save.energy, res, Date.now()) : { ok: false };
      if (r.ok) {
        app.persist();
        this.refreshEnergy();
        after?.();
      } else {
        this.toast(T('Reklam ödülü doğrulanmadı; enerji verilmedi.', 'Ad reward not verified; no energy granted.'));
        if (ad.active) ad.setEnabled(can());
      }
    }, { size: 15, enabled: can() });
    return ad;
  },

  // ------------------------------------------------------------------------------------------ ranks + 45 milestones
  openRanks(page = null) {
    const { c, top, h } = this.openOverlay(T('RÜTBE & ÖDÜLLER', 'RANK & REWARDS'), 900);
    const W = this.W;
    const save = app.save;
    const total = mainTotal(save);
    const rank = rankOf(save);
    c.add(text(this, W / 2, top + 66, `${LM_EN ? rank.en : rank.tr} · ${T('Ana gelişim', 'Main upgrades')} ${total}/${MAIN_MAX * MAIN_IDS.length}`, 19, '#ffd84a'));
    c.add(text(this, W / 2, top + 94, T('Rütbe savaş gücü vermez; yalnız enerji kapasitesini artırır.', 'Ranks give no battle power; they only raise the energy capacity.'), 13, '#d8c9b0'));
    RANKS.forEach((r, i) => {
      const x = W / 2 + (i % 2 ? 112 : -112);
      const y = top + 134 + Math.floor(i / 2) * 44;
      const curR = r.id === rank.id;
      const got = total >= r.minTotal;
      c.add(panel(this, x - 104, y - 18, 208, 38, { fill: curR ? 0x6a4a9a : got ? 0x3d4a3a : 0x3d3447, light: curR ? 0x8a6ac0 : 0x51465d, radius: 12 }));
      c.add(text(this, x - 94, y + 1, `${LM_EN ? r.en : r.tr}`, 14, got ? '#ffffff' : '#9a92a6', { ox: 0 }));
      c.add(text(this, x + 94, y + 1, `${r.minTotal} · ⚡${r.energyCap}`, 13, got ? '#9ef0ff' : '#8d84a0', { ox: 1 }));
    });
    // milestone strip: 4 nodes per page, ◀ ▶
    const per = 4;
    const pages = Math.ceil(MILESTONE_REWARDS.length / per);
    const firstOpen = MILESTONE_REWARDS.findIndex((m) => milestoneState(save, m.value) !== 'claimed');
    const pg = Math.max(0, Math.min(pages - 1, page ?? Math.floor(Math.max(0, firstOpen) / per)));
    const sy = top + 330;
    const ready = readyMilestones(save).length;
    c.add(text(this, W / 2, sy, T(`Gelişim ödülleri (45) · alınabilir: ${ready}`, `Upgrade milestones (45) · ready: ${ready}`), 17, COLORS.cream));
    c.add(button(this, 50, sy + 150, 44, 60, '◀', () => this.openRanks(pg - 1), { size: 20, radius: 12, enabled: pg > 0 }));
    c.add(button(this, W - 50, sy + 150, 44, 60, '▶', () => this.openRanks(pg + 1), { size: 20, radius: 12, enabled: pg < pages - 1 }));
    const nodeW = 96;
    const span = W - 160;
    MILESTONE_REWARDS.slice(pg * per, pg * per + per).forEach((m, i) => {
      const x = 80 + span / per / 2 + i * (span / per);
      const st = milestoneState(save, m.value);
      c.add(panel(this, x - nodeW / 2, sy + 34, nodeW, 236, { fill: st === 'ready' ? 0x4a3a20 : 0x3d3447, light: st === 'ready' ? 0x8a6a30 : 0x51465d, radius: 14 }));
      c.add(text(this, x, sy + 58, String(m.value), 24, st === 'locked' ? '#9a92a6' : '#ffd84a'));
      c.add(text(this, x, sy + 130, rewardLines(m).join('\n'), 12, '#e9dcc4', { wrap: nodeW - 8 }));
      if (st === 'claimed') c.add(text(this, x, sy + 238, T('ALINDI ✓', 'CLAIMED ✓'), 13, '#8be07a'));
      else if (st === 'locked') c.add(text(this, x, sy + 238, T(`${m.value - total} seviye`, `${m.value - total} levels`), 12, '#9a92a6'));
      else c.add(button(this, x, sy + 238, nodeW - 10, 42, T('AL', 'CLAIM'), () => this.claimAndShow(() => claimMilestoneReward(app.save, m.value), () => this.openRanks(pg)), { size: 16, skin: 'green' }));
    });
    // progress line under the strip
    const pv = MILESTONE_REWARDS[pg * per]?.value || 0;
    c.add(text(this, W / 2, sy + 300, `${T('Sayfa', 'Page')} ${pg + 1}/${pages} · ${T('eşikler', 'thresholds')} ${pv}–${MILESTONE_REWARDS[Math.min(MILESTONE_REWARDS.length - 1, pg * per + per - 1)].value}`, 13, '#b7a9c4'));
    c.add(button(this, W / 2, top + h - 70, 280, 50, T('GELİŞTİRMEYE GİT', 'GO TO UPGRADES'), () => this.openUpgrades('main'), { size: 16 }));
  },

  // grant + persist + feedback; the screen is redrawn from the saved state (a second tap finds it claimed)
  claimAndShow(claim, redraw) {
    const r = claim();
    if (!r.ok) return redraw();
    app.persist();
    audio.play('coin');
    this.refreshTips();
    this.refreshEnergy();
    const g = r.granted;
    const parts = rewardLines({ ...g, tips: g.tips + g.cosmeticTips });
    redraw();
    this.toast(T(`Alındı: ${parts.join(' · ')}`, `Claimed: ${parts.join(' · ')}`) + (g.cosmeticTips ? T(' (kozmetik zaten sende: bahşiş verildi)', ' (cosmetic already owned: paid as tips)') : ''));
  },

  // ------------------------------------------------------------------------------------------ 60 chapter rewards
  openChapterRewards(ep = null) {
    const save = app.save;
    if (ep == null) {
      const r = readyChapterRewards(save);
      ep = r.length ? episodeOf(r[0]) : this.viewEp || episodeOf(currentLevel(save));
    }
    ep = Math.max(1, Math.min(EPISODES, ep));
    const { c, top } = this.openOverlay(T('CHAPTER ÖDÜLLERİ', 'CHAPTER REWARDS'), 880);
    const W = this.W;
    const total = readyChapterRewards(save);
    c.add(text(this, W / 2, top + 70, `${T('Bölüm', 'Episode')} ${ep}/${EPISODES} · ${chapterName(stageByLevel((ep - 1) * 10 + 1))}`, 20, COLORS.cream));
    c.add(text(this, W / 2, top + 116, T(`Alınabilir toplam: ${total.length} · ilk zafer bonusundan ayrıdır, her ödül bir kez`, `Ready in total: ${total.length} · separate from the first-clear bonus, each once`), 13, '#d8c9b0', { wrap: W - 80 }));
    c.add(button(this, 60, top + 70, 56, 50, '◀', () => this.openChapterRewards(ep - 1), { size: 20, radius: 12, enabled: ep > 1 }));
    c.add(button(this, W - 60, top + 70, 56, 50, '▶', () => this.openChapterRewards(ep + 1), { size: 20, radius: 12, enabled: ep < EPISODES }));
    [1, 3, 5, 8, 10].forEach((ch, i) => {
      const lvl = (ep - 1) * 10 + ch;
      const r = chapterReward(lvl);
      const st = chapterRewardState(save, lvl);
      const y = top + 140 + i * 124;
      c.add(panel(this, 36, y, W - 72, 114, { fill: st === 'ready' ? 0x4a3a20 : 0x3d3447, light: st === 'ready' ? 0x8a6a30 : 0x51465d }));
      c.add(text(this, 54, y + 24, `Chapter ${ch} · ${stageByLevel(lvl).name}`, 17, COLORS.cream, { ox: 0 }));
      c.add(text(this, 54, y + 66, rewardLines(r).join(' · '), 14, '#e9dcc4', { ox: 0, wrap: W - 250 }));
      if (st === 'claimed') c.add(text(this, W - 110, y + 58, T('ALINDI ✓', 'CLAIMED ✓'), 15, '#8be07a'));
      else if (st === 'locked') c.add(text(this, W - 110, y + 58, T(`L${lvl}'i geç`, `Clear L${lvl}`), 14, '#ffb35a'));
      else c.add(button(this, W - 110, y + 58, 130, 50, T('AL', 'CLAIM'), () => this.claimAndShow(() => claimChapterReward(app.save, lvl), () => this.openChapterRewards(ep)), { size: 18, skin: 'green' }));
    });
  },

  // ------------------------------------------------------------------------------------------ episode completion
  maybeCelebrate() {
    const pend = pendingCelebrations(app.save);
    if (!pend.length || this.overlay) return;
    const e = pend[0];
    const { c, top, h } = this.openOverlay(T('BÖLÜM TAMAMLANDI!', 'EPISODE COMPLETE!'), 640);
    markCelebrated(app.save, e); // shown once per episode, however the screen is closed
    app.persist();
    const W = this.W;
    const first = stageByLevel((e - 1) * 10 + 1);
    const col = hex(episodeColor(e));
    const dish = this.add.image(W / 2, top + 190, first.dish || 'dish_menemen').setScale(0.5);
    c.add(dish);
    this.tweens.add({ targets: dish, scale: 4, duration: 700, ease: 'Back.out' });
    c.add(text(this, W / 2, top + 290, `${T('Bölüm', 'Episode')} ${e} · ${chapterName(first)}`, 24, '#ffd84a'));
    const nextOpen = e < EPISODES;
    const nxt = nextOpen ? stageByLevel(e * 10 + 1) : null;
    c.add(text(this, W / 2, top + 340, nextOpen ? T(`Yeni bölüm açıldı:\n${e + 1} · ${chapterName(nxt)}`, `New episode unlocked:\n${e + 1} · ${chapterName(nxt)}`) : T('Bütün bölümleri tamamladın!', 'You completed every episode!'), 19, COLORS.cream));
    if (nxt) c.add(this.add.image(W / 2, top + 430, nxt.dish || 'dish_menemen').setScale(2.6));
    if (!app.save.settings.lowMotion) {
      for (let i = 0; i < 36; i++) {
        const p = this.add.rectangle(W / 2, top + 190, 8, 12, [col, 0xffd84a, 0xffffff, 0x8be07a][i % 4]);
        c.add(p);
        this.tweens.add({ targets: p, x: W / 2 + (Math.random() - 0.5) * 460, y: top + 120 + Math.random() * 420, angle: Math.random() * 720, alpha: 0, duration: 1400 + Math.random() * 800, ease: 'Cubic.out' });
      }
    }
    audio.play('coin');
    c.add(button(this, W / 2, top + h - 80, 260, 64, T('DEVAM', 'CONTINUE'), () => {
      if (nextOpen) {
        this.viewEp = e + 1;
        this.selLevel = firstOpenIn(app.save, e + 1);
      }
      this.closeOverlay();
      this.maybeCelebrate();
    }, { size: 24, skin: 'green' }));
  },
};

export function installHomeMenu(cls) {
  Object.assign(cls.prototype, HomeMenu);
}
