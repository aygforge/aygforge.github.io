// MenuScene — minimal restoran ana ekranı: OYNA (sıradaki level), LEVEL SEÇ, GELİŞTİR, MAĞAZA, AYARLAR, enerji.
import Phaser from 'phaser';
import { app } from '../game/AppState.js';
import { CHAPTERS, UPGRADES, RECIPE_LABELS, MAX_UPGRADE_LEVEL, ENEMIES } from '../data/content.js';
import { purchaseUpgrade, upgradeCost, upgradeValue, isUnlocked, currentLevel, stageState, isStageUnlocked, chefPower } from '../systems/Progression.js';
import { findChapter, stageByLevel, LEVEL_COUNT } from '../data/stages.js';
import { tickEnergy, msToNextPoint, msToUtcReset, adRefillsLeft, applyAdRefill, ENERGY, energyCap, settlePendingStart, hasFreeAttempt } from '../systems/EnergyService.js';
import { launchLevel, launchDungeon } from '../game/StageLauncher.js';
import { DUNGEONS, stageByLevel as _stage } from '../data/stages.js';
import { t, chapterName } from '../i18n.js';
import { EQUIP, SLOT_LABEL, RARITY_LABEL, RARITY_COLOR, EFFECT_TEXT, ENHANCE_TEXT, craftInfo, craft, enhanceInfo, enhance } from '../systems/Equipment.js';
import { isDungeonUnlocked, dungeonFullLeft } from '../systems/Progression.js';
import { scaledDungeonReward, BOSS_KITCHEN, TOWER, utcWeek, bossKitchenPool, towerNextBlock, questList, claimQuest } from '../systems/V1Modes.js';
import { adService } from '../platform/AdService.js';
import { consumeAdReward, applyPurchase, restorePurchases, hasEntitlement } from '../systems/Monetization.js';
import { setLanguage, getLanguage } from '../i18n.js';
import { purchaseService } from '../platform/PurchaseService.js';
import { audio } from '../platform/AudioService.js';
import { lifecycle } from '../platform/Lifecycle.js';
import { text, panel, button, blocker, COLORS, pill, ribbon, closeButton, backdrop } from '../ui/widgets.js';
import { installEventMenus } from './EventMenus.js';
import { installCosmeticShop } from './CosmeticShop.js';
import { MAIN_IDS, MAIN_MAX, mainLevel, mainCost, mainTotal, buyMain, undoBuyMain, rankOf, nextRank, damageBonusPct, healthBonusHp, armorReduction } from '../systems/MainUpgrades.js';
import { chefLayers } from '../events/Cosmetics.js';
import { LM_EN, LM_LANG, APP_VERSION, GAME_NAME } from '../lang.js';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create() {
    this.game.events.emit('pendingResize'); // V1.2: a screen-size change during a run applies here
    const { width: W, height: H } = this.scale;
    this.W = W;
    this.H = H;
    this.overlay = null;
    backdrop(this, 0x3b2160, 0xb4492f, 'oil_big');
    this.addSeasonalMenu(); // seasonal event: light snowfall + snowy edge (only while an event is active)

    // ---- top bar: currency capsules + settings
    this.tipPill = pill(this, 10, 34, 124, 'coin', app.save.tips, { iconScale: 2.4 });
    pill(this, 140, 34, 92, 'ic_parts', app.save.currencyParts, { iconScale: 2 });
    pill(this, 238, 34, 78, 'ic_seal', app.save.bossSeals || 0, { iconScale: 2 });
    this.energyPill = pill(this, 322, 34, 150, 'ic_energy', '', { iconScale: 2, size: 18, color: '#9ef0ff' });
    this.energyTimer = text(this, 397, 64, '', 13, '#ffffff', { strokeThickness: 3 });
    button(this, W - 33, 34, 50, 46, '', () => this.openSettings(), { skin: 'grey', icon: 'ic_settings', iconScale: 2.4, radius: 14 });
    // V1.5: a battle start that never reached the battle scene gives its energy / free attempt back (once)
    const back = settlePendingStart(app.save.energy);
    if (back && (back.refunded || back.freeRestored != null)) {
      app.persist();
      app.notice = LM_EN ? `The battle did not start; ${back.refunded} energy refunded.` : `Savaş başlatılamadı; ${back.refunded} enerji iade edildi.`;
    }
    this.refreshEnergy();
    this.time.addEvent({ delay: 1000, loop: true, callback: () => this.refreshEnergy() });

    // ---- what is played next
    let run = app.save.activeRun;
    // V1.0: a half-run whose encounter no longer exists is closed safely and its entry energy is refunded (never silent loss)
    if (run && !findChapter(run.chapterId)) {
      app.save.energy.value += 5; // refund (V1.5: energy above the capacity is kept)
      app.save.activeRun = null;
      app.persist();
      app.notice = (LM_EN ? "Old run could not be loaded; safely closed, 5 energy refunded." : 'Eski yarım koşu açılamadı: güvenle kapatıldı, 5 enerji iade edildi.');
      run = null;
    }
    const lvl = currentLevel(app.save);
    const runCh = run ? findChapter(run.chapterId) || CHAPTERS[0] : null;
    const st = runCh?.isStage ? runCh : stageByLevel(lvl);
    const shown = runCh || st;

    // ---- chapter title + level pill (like a stage header)
    text(this, W / 2, 108, (runCh && !runCh.isStage ? runCh.name : chapterName(st)) || GAME_NAME, 38, '#ffffff', { strokeThickness: 8 });
    const lp = this.add.graphics();
    lp.fillStyle(COLORS.panelEdge, 0.75);
    lp.fillRoundedRect(W / 2 - 150, 136, 300, 40, 20);
    this.add.image(W / 2 - 124, 156, 'ic_star').setScale(1.8);
    text(this, W / 2 + 12, 156, shown.isStage ? `${LM_EN ? 'Level' : 'Level'} ${shown.level} · ${shown.name}` : shown.name, 19, COLORS.gold, { strokeThickness: 4 }).setFontSize(19);

    // ---- stage card: the kitchen with the chef and this level's final enemy
    const cw = 330;
    const cx = W / 2 - cw / 2;
    const cy = 194;
    const chH = Math.max(300, H - 540); // fills the space between the header and the start button
    panel(this, cx - 6, cy - 6, cw + 12, chH + 12, { fill: 0x2a223f, light: 0x3a3358, radius: 26 });
    const wall = this.add.rectangle(cx, cy, cw, chH, 0xc8693f).setOrigin(0); // the kitchen wall continues upwards
    const bg = this.add.image(W / 2, cy + chH - 70, 'restaurant_bg').setOrigin(0.5, 200 / 320).setScale(2.1);
    if (st.theme) {
      bg.setTint(st.theme);
      const mul = (a, b, sh) => Math.round((((a >> sh) & 255) * ((b >> sh) & 255)) / 255) << sh; // same multiply as a tint
      wall.setFillStyle(mul(0xc8693f, st.theme, 16) | mul(0xc8693f, st.theme, 8) | mul(0xc8693f, st.theme, 0));
    }
    const mask = this.make.graphics({ add: false });
    mask.fillStyle(0xffffff);
    mask.fillRoundedRect(cx, cy, cw, chH, 22);
    const gm = mask.createGeometryMask();
    bg.setMask(gm);
    wall.setMask(gm);
    const floorY = cy + chH - 54;
    const chef = this.add.image(cx + 92, floorY, 'chef').setOrigin(0.5, 1).setScale(5);
    const chefCos = chefLayers(app.save, this, chef); // wardrobe cosmetics (visual only)
    this.baseChef = chef; // V1.4.x: re-dressed live by the wardrobe / shop (CosmeticShop.refreshMenuChef)
    this.baseChefLayers = chefCos;
    const foe = ENEMIES[shown.boss];
    const foeImg = foe ? this.add.image(cx + cw - 86, floorY, foe.sprite || shown.boss).setOrigin(0.5, 1).setScale(foe.boss && !foe.elite ? 3.6 : 4.4) : null;
    if (foe?.tint) foeImg.setTint(foe.tint);
    this.add.image(W / 2, floorY + 4, shown.dish || 'dish_menemen').setOrigin(0.5, 1).setScale(2.4);
    if (!app.save.settings.lowMotion) {
      this.tweens.add({ targets: [chef, ...chefCos], y: '-=4', duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      if (foeImg) this.tweens.add({ targets: foeImg, y: foeImg.y - 6, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    const stageLabel = shown.stageType === 'chapter_boss' ? 'BOSS' : shown.stageType === 'mini_boss' ? 'MINI BOSS' : /dual|triple/.test(shown.stageType || '') ? (LM_EN ? 'ELITE FINAL' : 'ELİT FİNAL') : null;
    if (stageLabel) {
      const tag = this.add.graphics();
      tag.fillStyle(0xf2525a, 1);
      tag.fillRoundedRect(cx + cw - 128, cy + 12, 116, 30, 15);
      text(this, cx + cw - 70, cy + 27, stageLabel, 15, '#ffffff', { strokeThickness: 3 });
    }
    text(this, W / 2, cy + chH - 22, foe ? `${LM_EN ? 'Final' : 'Final'}: ${shown.finalName || foe.name}` : '', 16, '#ffffff', { strokeThickness: 4 });

    // ---- big start button (+ side shortcuts like a mobile home screen)
    const y0 = cy + chH + 70;
    if (run) {
      const wave = run.run.wave > (runCh.waves?.length ?? 6) ? 'Final' : (LM_EN ? `Wave ${run.run.wave}` : `Dalga ${run.run.wave}`);
      button(this, W / 2, y0, 280, 92, t('menu.continue'), () => this.startRun({ snapshot: run }), { size: 34, skin: 'green' });
      text(this, W / 2, y0 + 70, LM_EN ? `${wave} · no energy cost` : `${wave} başı · enerji düşmez`, 15, '#ffffff');
    } else {
      button(this, W / 2, y0, 280, 92, `${t('menu.play')}!`, () => this.playLevel(lvl), { size: 40, skin: 'red' });
      const cost = this.add.graphics();
      cost.fillStyle(COLORS.panelEdge, 0.8);
      cost.fillRoundedRect(W / 2 - 62, y0 + 56, 124, 30, 15);
      this.add.image(W / 2 - 38, y0 + 71, 'ic_energy').setScale(1.6);
      text(this, W / 2 + 10, y0 + 71, `${st.energyCost}${stageState(app.save, lvl).cleared ? (LM_EN ? ' · replay' : ' · tekrar') : ''}`, 16, '#9ef0ff', { strokeThickness: 3 });
    }
    const qReady = questList(app.save, Date.now()).some((q) => q.done && !q.claimed);
    const side = { skin: 'green', icon: 'ic_quests', iconScale: 3, size: 13, radius: 16 };
    button(this, 52, y0, 84, 84, t('menu.quests'), () => this.openQuests(), { ...side, badge: qReady });
    const twOpen = !!stageState(app.save, 35).cleared;
    button(this, W - 52, y0, 84, 84, LM_EN ? 'TOWER' : 'KULE', () => this.openDungeons(), { ...side, skin: 'purple', icon: 'ic_tower', badge: twOpen && !(app.save.tower?.best > 0) });

    this.addEventEntry(y0); // seasonal event entry (hidden outside the event window)

    // ---- bottom navigation: five icon tiles
    const nav = [
      [t('menu.shop'), 'ic_shop', () => this.openShop(), 'blue'],
      [t('menu.upgrade'), 'ic_upgrade', () => this.openUpgrades(), 'blue'],
      [t('menu.levels'), 'ic_levels', () => this.openLevels(), 'yellow'],
      [t('menu.equipment'), 'ic_gear', () => this.openEquipment(), 'blue'],
      // V1.4.x: the wardrobe took this slot; dungeons stay reachable through the TOWER button (openDungeons)
      [LM_EN ? 'WARDROBE' : 'GARDIROP', 'regular_wardrobe', () => this.openWardrobe(), 'blue'],
    ];
    const tw = 96;
    const gap = (W - 16 - 5 * tw) / 4;
    nav.forEach(([label, icon, go, skin], i) => button(this, 8 + tw / 2 + i * (tw + gap), H - 74, tw, 92, label, go, { skin, icon, iconScale: 3.2, size: 15, radius: 18 }));
    text(this, W / 2, H - 10, `${APP_VERSION} · Ayg Forge · ${LM_EN ? 'Offline play' : 'çevrimdışı oynanır'}`, 11, '#ffffff', { strokeThickness: 2 }).setAlpha(0.7);

    if (app.notice) {
      this.toast(app.notice);
      app.notice = null;
    }
    // V1.3: the language is chosen once, right at the start (pre-selected from the phone's language)
    if (!app.save.settings.languageChosen) this.openLanguagePicker(true);
    else if (adService.isAvailable()) adService.init();
    this.offBack = lifecycle.on('back', () => (this.overlay?.locked ? null : this.closeOverlay()));
    this.events.once('shutdown', () => this.offBack?.());
    if (app.dev) window.__KEPCE__.menu = this;
  }

  defaultChapter() {
    const open = CHAPTERS.filter((c) => isUnlocked(app.save, c.index));
    return open.find((c) => !app.save.chapters[c.id]?.cleared) || open[open.length - 1];
  }

  refreshEnergy() {
    const now = Date.now();
    const e = tickEnergy(app.save.energy, now);
    const ms = msToNextPoint(e, now);
    const mm = String(Math.floor(ms / 60000)).padStart(2, '0');
    const ss = String(Math.floor((ms % 60000) / 1000)).padStart(2, '0');
    this.energyPill.setValue(`${e.value}/${energyCap(e)}`);
    this.energyTimer.setText(ms ? `+1 ${mm}:${ss}` : LM_EN ? 'FULL' : 'DOLU');
  }

  playLevel(level) {
    audio.play('click');
    const r = launchLevel(this, level);
    if (!r.ok) {
      const ms = msToNextPoint(app.save.energy, Date.now());
      this.toast(r.reason === 'energy' ? (LM_EN ? `Not enough energy (${app.save.energy.value}/${energyCap(app.save.energy)}). Next +1: ${Math.ceil(ms / 60000)} min.` : `Enerji yetersiz (${app.save.energy.value}/${energyCap(app.save.energy)}). Sonraki +1: ${Math.ceil(ms / 60000)} dk.`) : (LM_EN ? "This level is still locked." : 'Bu level henüz kilitli.'));
    }
  }

  // ---------------- level select (V1.0: 12 chapter pages × 10 levels, never 120 buttons on one panel) ----------------
  openLevels(page = null) {
    const { c, top, h } = this.openOverlay(t('menu.levels'), 860);
    const now = Date.now();
    const sg = chefPower(app.save);
    const cur = currentLevel(app.save);
    const cs = stageByLevel(cur);
    const pages = Math.ceil(LEVEL_COUNT / 10);
    const pg = Math.max(1, Math.min(pages, page ?? Math.ceil(cur / 10)));
    this.levelPage = pg;
    c.add(text(this, this.W / 2, top + 68, `${t('ui.chefPower')} ${sg} · L${cur} ${t('ui.recommended')} ${cs.recommendedChefPower}${cs.powerWall ? ` (${cs.powerWall})` : ''}`, 16, sg >= cs.recommendedChefPower ? '#8be07a' : '#ffb35a'));
    const first = stageByLevel((pg - 1) * 10 + 1);
    const done = Array.from({ length: 10 }, (_, i) => stageState(app.save, (pg - 1) * 10 + i + 1).cleared).filter(Boolean).length;
    c.add(text(this, this.W / 2, top + 112, `${t('ui.chapter')} ${pg}/${pages} · ${chapterName(first)} · ${done}/10`, 20, COLORS.cream));
    c.add(this.add.image(this.W / 2, top + 156, first.dish || 'dish_menemen').setScale(2.2));
    const prev = button(this, 70, top + 112, 70, 50, '◀', () => this.openLevels(pg - 1), { size: 22, enabled: pg > 1 });
    const next = button(this, this.W - 70, top + 112, 70, 50, '▶', () => this.openLevels(pg + 1), { size: 22, enabled: pg < pages });
    c.add([prev, next]);
    const cols = 5;
    const bw = 88;
    const bh = 96;
    for (let k = 0; k < 10; k++) {
      const lvl = (pg - 1) * 10 + k + 1;
      if (lvl > LEVEL_COUNT) break;
      const st = stageByLevel(lvl);
      const ss = stageState(app.save, lvl);
      const open = isStageUnlocked(app.save, lvl);
      const x = this.W / 2 + ((k % cols) - (cols - 1) / 2) * (bw + 12);
      const y = top + 250 + Math.floor(k / cols) * (bh + 40);
      const fill = st.stageType === 'chapter_boss' ? 0xb5341f : st.stageType === 'mini_boss' ? 0x8a4fc0 : /dual|triple/.test(st.stageType) ? 0x3f6fb0 : COLORS.btn;
      const b = button(this, x, y, bw, bh, open ? `L${lvl}` : `L${lvl}\n${t('ui.locked')}`, () => this.playLevel(lvl), { size: open ? 22 : 14, enabled: open, fill });
      b.label.y -= open ? 14 : 0;
      c.add(b);
      if (open) for (let q = 0; q < 3; q++) c.add(this.add.image(x - 22 + q * 22, y + 22, q < ss.stars ? 'star' : 'star_empty').setScale(1.25));
      c.add(text(this, x, y + bh / 2 + 14, st.name, 11, '#d8c9b0', { wrap: bw + 8 }));
      if (lvl === cur) c.add(text(this, x, y - bh / 2 - 8, '▶', 14, COLORS.gold));
      if (open && hasFreeAttempt(app.save.energy, lvl)) c.add(text(this, x, y - bh / 2 + 10, LM_EN ? 'FREE' : 'ÜCRETSİZ', 11, '#8be07a')); // V1.5 first attempt
    }
    const fy = top + 540;
    const ev = (id) => app.save.unlockEvents.some((u) => u.id === id);
    const lv = (l) => stageState(app.save, l).cleared;
    const fut = [[(LM_EN ? "Golden Kitchen" : 'Altın Mutfak'), 7], [(LM_EN ? "Ingredient Depot" : 'Malzeme Deposu'), 15], [(LM_EN ? "Boss Kitchen" : 'Boss Mutfağı'), 25], [(LM_EN ? "Cauldron Tower" : 'Kazan Kulesi'), 35], ['Epic', 35], ['Legendary', 70]]
      .map(([name, l]) => `${name}: ${lv(l) ? t('ui.open') : `L${l}`}`)
      .join(' · ');
    c.add(text(this, this.W / 2, fy, fut, 13, '#d8c9b0', { wrap: this.W - 90 }));
    if (ev('game_complete')) c.add(text(this, this.W / 2, fy + 40, t('ui.gameComplete'), 18, COLORS.gold));
    const left = adRefillsLeft(app.save.energy, now);
    const reset = Math.ceil(msToUtcReset(now) / 3600000);
    c.add(text(this, this.W / 2, fy + 70, (LM_EN ? `${t('ui.adRefill')}: ${left}/${ENERGY.dailyAdFullRefills} · UTC ~${reset} h` : `${t('ui.adRefill')}: ${left}/${ENERGY.dailyAdFullRefills} · UTC ~${reset} sa`), 15, '#9ef0ff'));
    // rewarded energy refill: only a verified native reward counts; in the browser the button stays disabled
    const ad = button(this, this.W / 2, top + h - 104, 380, 44, adService.isAvailable() ? (LM_EN ? `+${ENERGY.adAmount} ENERGY (ad)` : `+${ENERGY.adAmount} ENERJİ (reklam)`) : (LM_EN ? `+${ENERGY.adAmount} energy (ad) — Android version` : `+${ENERGY.adAmount} enerji (reklam) — Android sürümünde`), async () => {
      if (adService.busy || app.save.energy.value >= energyCap(app.save.energy) || adRefillsLeft(app.save.energy, Date.now()) <= 0) return;
      ad.setEnabled(false);
      const res = await adService.show('rewarded_energy_refill');
      const r = consumeAdReward(app.save, res) ? applyAdRefill(app.save.energy, res, Date.now()) : { ok: false };
      if (r.ok) {
        app.persist();
        this.refreshEnergy();
      } else this.toast((LM_EN ? "Ad reward not verified; no energy granted." : 'Reklam ödülü doğrulanmadı; enerji verilmedi.'));
      if (ad.active) ad.setEnabled(adRefillsLeft(app.save.energy, Date.now()) > 0 && app.save.energy.value < energyCap(app.save.energy));
    }, { size: 15, enabled: adService.isAvailable() && left > 0 && app.save.energy.value < energyCap(app.save.energy) });
    c.add(ad);
    const legacy = app.save.legacyCompletedChapters;
    if (legacy.length) c.add(text(this, this.W / 2, fy + 100, (LM_EN ? `Legacy badges: ${legacy.map((id) => `${CHAPTERS.find((x) => x.id === id)?.name} ${'★'.repeat(app.save.chapters[id]?.stars || 0)}`).join(' · ')}` : `Eski sürüm rozetleri: ${legacy.map((id) => `${CHAPTERS.find((x) => x.id === id)?.name} ${'★'.repeat(app.save.chapters[id]?.stars || 0)}`).join(' · ')}`), 13, '#b7a9c4'));
  }

  // ---------------- equipment & crafting (Alpha 0.4B) ----------------
  openEquipment() {
    const { c, top } = this.openOverlay(t('menu.equipment'), 860);
    const sg = chefPower(app.save);
    const cur = currentLevel(app.save);
    c.add(text(this, this.W / 2, top + 66, (LM_EN ? `${t('ui.chefPower')} ${sg} · L${cur} ${t('ui.recommended')} ${_stage(cur).recommendedChefPower} · Power is advisory` : `${t('ui.chefPower')} ${sg} · L${cur} ${t('ui.recommended')} ${_stage(cur).recommendedChefPower} · SG yalnız öneridir`), 15, '#9ef0ff'));
    c.add(text(this, this.W / 2, top + 92, `${t('ui.parts')} ${app.save.currencyParts} · ${t('ui.tips')} ${app.save.tips} · ${t('ui.seals')} ${app.save.bossSeals || 0}`, 15, '#d8c9b0'));
    const reopen = () => {
      app.persist(); // atomic: cost + upgrade in one write
      audio.play('coin');
      this.refreshTips();
      this.openEquipment();
    };
    EQUIP.slots.forEach((slot, i) => {
      const y = top + 116 + i * 150;
      const info = craftInfo(app.save, slot);
      const en = enhanceInfo(app.save, slot);
      c.add(panel(this, 36, y, this.W - 72, 140, { fill: 0x3d3447, light: 0x51465d }));
      c.add(text(this, 52, y + 20, `${SLOT_LABEL[slot]} · ${RARITY_LABEL[info.cur]} · +${en.level}`, 19, RARITY_COLOR[info.cur], { ox: 0 }));
      c.add(text(this, 52, y + 46, EFFECT_TEXT[slot][info.cur], 13, '#e9dcc4', { ox: 0, wrap: 300, align: 'left' }));
      c.add(text(this, 52, y + 68, ENHANCE_TEXT[slot](en.level), 13, '#b7a9c4', { ox: 0, wrap: 300, align: 'left' }));
      if (info.next) {
        c.add(text(this, 52, y + 92, `→ ${RARITY_LABEL[info.next]}: ${EFFECT_TEXT[slot][info.next]}`, 12, '#b7a9c4', { ox: 0, oy: 0, wrap: 300, align: 'left' }));
        const label = info.unlocked ? `${info.cost.parts}P${info.cost.seals ? `+${info.cost.seals}M` : ''}+${info.cost.tips}` : `L${info.gateLevel}`;
        c.add(button(this, this.W - 110, y + 36, 136, 46, `${t('ui.craft')} ${label}`, () => {
          if (craft(app.save, slot).ok) reopen();
        }, { size: 12, enabled: info.unlocked && info.affordable, fill: COLORS.btnGreen, dark: COLORS.btnGreenDark, light: 0x8be07a }));
      } else c.add(text(this, this.W - 110, y + 36, (LM_EN ? "MAX" : 'MAKS'), 16, COLORS.gold));
      c.add(button(this, this.W - 110, y + 98, 136, 42, en.max ? (LM_EN ? "MAX +30" : 'MAKS +30') : `${t('ui.enhance')} ${en.cost.tips}+${en.cost.parts}P`, () => {
        if (enhance(app.save, slot).ok) reopen();
      }, { size: 12, enabled: !en.max && en.affordable }));
    });
    c.add(button(this, this.W / 2, top + 790, 260, 46, LM_EN ? 'WARDROBE (cosmetics)' : 'GARDIROP (kozmetik)', () => this.openWardrobe(), { size: 15, skin: 'purple' }));
  }

  // ---------------- dungeons (Alpha 0.4B) ----------------
  openDungeons() {
    const { c, top } = this.openOverlay(t('menu.dungeon'), 880);
    const now = Date.now();
    const reset = Math.ceil(msToUtcReset(now) / 3600000);
    c.add(text(this, this.W / 2, top + 64, (LM_EN ? `Entry: ${DUNGEONS[0]?.energyCost ?? 5} energy · Daily UTC ~${reset} h · Weekly Mon 00:00 UTC` : `Giriş ${DUNGEONS[0]?.energyCost ?? 5} enerji · günlük UTC ~${reset} sa · haftalık Pazartesi 00:00 UTC`), 13, '#d8c9b0', { wrap: 470 }));
    const go = (id, block) => {
      const r = launchDungeon(this, id, block);
      if (!r.ok) this.toast(r.reason === 'energy' ? (LM_EN ? "Not enough energy." : 'Enerji yetersiz.') : (LM_EN ? "Dungeon locked." : 'Dungeon kilitli.'));
    };
    const row = (i, name, open, lockLevel, l1, l2, btnLabel, onGo, extra) => {
      const y = top + 88 + i * 172;
      c.add(panel(this, 36, y, this.W - 72, 160, { fill: 0x3d3447, light: 0x51465d }));
      c.add(text(this, 52, y + 22, name, 20, open ? COLORS.cream : '#9a92a6', { ox: 0 }));
      c.add(text(this, 52, y + 52, open ? l1 : (LM_EN ? `Unlocks after clearing L${lockLevel}` : `L${lockLevel} temizlenince açılır`), 13, open ? '#e9dcc4' : '#ffb35a', { ox: 0, wrap: this.W - 110, align: 'left' }));
      if (open && l2) c.add(text(this, 52, y + 78, l2, 13, '#9ef0ff', { ox: 0, wrap: this.W - 110, align: 'left' }));
      c.add(button(this, extra ? this.W / 2 - 80 : this.W / 2, y + 126, extra ? 200 : 260, 42, open ? btnLabel : t('ui.locked'), onGo, { size: 15, enabled: open }));
      if (extra && open) c.add(button(this, this.W / 2 + 116, y + 126, 160, 42, extra.label, extra.go, { size: 13, enabled: extra.enabled, fill: COLORS.btnGrey, dark: COLORS.btnGreyDark, light: 0x9a92a6 }));
    };
    DUNGEONS.forEach((dg, i) => {
      const d = scaledDungeonReward(app.save, dg.dungeonId, dg.reward);
      const full = d.fullRewardTips ? (LM_EN ? `${d.fullRewardTips} tips` : `${d.fullRewardTips} bahşiş`) : (LM_EN ? `${d.fullRewardParts} parts` : `${d.fullRewardParts} parça`);
      const rep = d.repeatRewardTips ? (LM_EN ? `${d.repeatRewardTips} tips` : `${d.repeatRewardTips} bahşiş`) : (LM_EN ? `${d.repeatRewardParts} parts` : `${d.repeatRewardParts} parça`);
      row(i, dg.name, isDungeonUnlocked(app.save, dg), dg.unlockedAfterLevel, (LM_EN ? `Full: ${full} · Repeat: ${rep}${d.firstClearPartsBonus ? (LM_EN ? ` · First: +${d.firstClearPartsBonus} parts` : ` · İlk: +${d.firstClearPartsBonus} parça`) : ''}` : `Tam: ${full} · Tekrar: ${rep}${d.firstClearPartsBonus ? (LM_EN ? ` · First: +${d.firstClearPartsBonus} parts` : ` · İlk: +${d.firstClearPartsBonus} parça`) : ''}`),
        (LM_EN ? `Full rewards left today: ${dungeonFullLeft(app.save, dg)}/2 · 4 waves + ${dg.finalName}` : `Bugün kalan tam ödül: ${dungeonFullLeft(app.save, dg)}/2 · 4 dalga + ${dg.finalName}`), (LM_EN ? `ENTER (${dg.energyCost} energy)` : `GİR (${dg.energyCost} enerji)`), () => go(dg.dungeonId));
    });
    // Boss Mutfağı
    const bkOpen = !!stageState(app.save, BOSS_KITCHEN.unlockedAfterLevel).cleared;
    const bk = app.save.bossKitchen || {};
    const winsLeft = bk.week === utcWeek(now) ? Math.max(0, 3 - bk.wins) : 3;
    const pool = bossKitchenPool(app.save).map((l) => stageByLevel(l).finalName).join(' → ');
    row(2, t('ui.bossKitchen'), bkOpen, BOSS_KITCHEN.unlockedAfterLevel, (LM_EN ? `3 bosses in a row: ${pool}` : `3 boss art arda: ${pool}`), (LM_EN ? `Full rewards this week (2 seals): ${winsLeft}/3 · ${t('ui.seals')}: ${app.save.bossSeals || 0}` : `Bu hafta tam ödül (2 mühür): ${winsLeft}/3 · ${t('ui.seals')}: ${app.save.bossSeals || 0}`), (LM_EN ? "ENTER (5 energy)" : 'GİR (5 enerji)'), () => go('boss_kitchen'));
    // Kazan Kulesi
    const twOpen = !!stageState(app.save, TOWER.unlockedAfterLevel).cleared;
    const nb = towerNextBlock(app.save);
    row(3, t('ui.tower'), twOpen, TOWER.unlockedAfterLevel, (LM_EN ? `Next: ${t('ui.floor')} ${5 * nb + 1}–${5 * nb + 5} · checkpoint floor ${app.save.tower?.best || 0}` : `Sıradaki: ${t('ui.floor')} ${5 * nb + 1}–${5 * nb + 5} · checkpoint ${app.save.tower?.best || 0}. kat`),
      (LM_EN ? `First clear every 5 floors: tips + parts; every 15th: +1 seal · ${100 - Math.min(100, app.save.tower?.best || 0)} floors left (100+ endless)` : `Her 5 katta ilk kez bahşiş+parça, her 15. katta +1 mühür · ${100 - Math.min(100, app.save.tower?.best || 0)} kat kaldı (100+ sonsuz)`), `${t('ui.floor')} ${5 * nb + 1}`, () => go('tower', nb),
      { label: (LM_EN ? "Replay last block" : 'Son bloğu tekrarla'), go: () => go('tower', nb - 1), enabled: nb > 0 });
  }

  // ---------------- language picker (V1.3) ----------------
  openLanguagePicker(first = false) {
    this.closeOverlay();
    const c = this.add.container(0, 0).setDepth(150);
    c.add(blocker(this, 0.82));
    const h = 470;
    const top = (this.H - h) / 2 - 20;
    c.add(panel(this, 36, top, this.W - 72, h, { radius: 26 }));
    c.add(ribbon(this, this.W / 2, top + 2, 340, 'Dil · Language'));
    c.add(text(this, this.W / 2, top + 76, 'Oyun dilini seç\nChoose your language', 19, '#ffffff', { lineSpacing: 6 }));
    const cur = app.save.settings.language || LM_LANG;
    const pick = (lang) => {
      audio.play('click');
      app.save.settings.language = lang;
      app.save.settings.languageChosen = true;
      app.persist();
      setLanguage(lang);
      if (lang !== LM_LANG) location.reload(); // content tables pick their language once at load
      else {
        this.closeOverlay();
        if (adService.isAvailable()) adService.init();
      }
    };
    [['tr', 'flag_tr', 'TÜRKÇE'], ['en', 'flag_en', 'ENGLISH']].forEach(([lang, flag, label], i) => {
      const y = top + 190 + i * 124;
      c.add(button(this, this.W / 2, y, 340, 96, label, () => pick(lang), { size: 30, skin: lang === cur ? 'green' : 'blue' }));
      c.add(this.add.image(this.W / 2 - 128, y - 2, flag).setScale(2.6));
    });
    if (!first) c.add(closeButton(this, this.W / 2, top + h + 4, () => this.closeOverlay()));
    c.locked = first;
    this.overlay = c;
  }

  // ---------------- daily / weekly quests (V1.0) ----------------
  openQuests() {
    const { c, top } = this.openOverlay(t('menu.quests'), 640);
    const now = Date.now();
    questList(app.save, now).forEach((q, i) => {
      const y = top + 80 + i * 78 + (q.kind === 'weekly' ? 20 : 0);
      if (i === 0 || (q.kind === 'weekly' && i === 3)) c.add(text(this, 52, y - 12, q.kind === 'daily' ? t('ui.daily') : t('ui.weekly'), 15, COLORS.gold, { ox: 0 }));
      const rw = q.reward.tips ? (LM_EN ? `${q.reward.tips} tips` : `${q.reward.tips} bahşiş`) : (LM_EN ? `${q.reward.parts} parts` : `${q.reward.parts} parça`);
      c.add(text(this, 52, y + 18, `${q.name} (${Math.min(q.progress, q.target)}/${q.target}) · ${rw}`, 15, q.done ? '#8be07a' : COLORS.cream, { ox: 0 }));
      c.add(button(this, this.W - 100, y + 18, 120, 40, q.claimed ? t('ui.claimed') : t('ui.claim'), () => {
        if (claimQuest(app.save, q.id, Date.now()).ok) {
          app.persist();
          audio.play('coin');
          this.refreshTips();
          this.openQuests();
        }
      }, { size: 15, enabled: q.done && !q.claimed }));
    });
  }


  startRun(data) {
    audio.play('click');
    this.scene.start('Game', data);
  }

  toast(msg) {
    const c = this.add.container(this.W / 2, this.H - 170).setDepth(300);
    const t = text(this, 0, 0, msg, 16, '#ffffff', { wrap: 440 });
    const g = this.add.graphics();
    g.fillStyle(COLORS.panelEdge, 0.88);
    g.fillRoundedRect(-t.width / 2 - 18, -t.height / 2 - 10, t.width + 36, t.height + 20, 18);
    c.add([g, t]);
    this.tweens.add({ targets: c, alpha: 0, delay: 2600, duration: 500, onComplete: () => c.destroy() });
  }

  refreshTips() {
    this.tipPill.setValue(app.save.tips);
  }

  closeOverlay() {
    if (this.overlay) {
      this.overlay.destroy(true);
      this.overlay = null;
    }
  }

  openOverlay(title, h = 760) {
    this.closeOverlay();
    audio.play('click');
    const c = this.add.container(0, 0).setDepth(100);
    c.add(blocker(this, 0.7));
    h = Math.min(h, this.H - 70); // room for the round close button under the panel
    const top = Math.max(16, (this.H - h) / 2 - 22);
    c.add(panel(this, 16, top + 6, this.W - 32, h - 6, { radius: 24 }));
    c.add(ribbon(this, this.W / 2, top + 8, Math.min(380, this.W - 120), title));
    c.add(closeButton(this, this.W / 2, top + h + 4, () => this.closeOverlay()));
    this.overlay = c;
    return { c, top, h };
  }

  // ---------------- chapters ----------------
  openChapters() {
    const { c, top } = this.openOverlay((LM_EN ? "RECIPES" : 'TARİFLER'), 640);
    CHAPTERS.forEach((ch, i) => {
      const y = top + 80 + i * 210;
      const unlocked = isUnlocked(app.save, ch.index);
      const st = app.save.chapters[ch.id] || { stars: 0, cleared: false };
      c.add(panel(this, 40, y, this.W - 80, 190, { fill: 0x3d3447, light: 0x51465d }));
      c.add(this.add.image(98, y + 64, ch.id === 'menemen' ? 'dish_menemen' : 'dish_fries').setScale(ch.id === 'menemen' ? 3 : 2.6));
      c.add(text(this, 160, y + 30, `${ch.index}. ${ch.name}`, 24, unlocked ? COLORS.cream : '#9a92a6', { ox: 0 }));
      const recipe = Object.entries(ch.recipe).map(([k, n]) => `${n} ${RECIPE_LABELS[k]}`).join(' + ');
      c.add(text(this, 160, y + 64, (LM_EN ? `Recipe: ${recipe}` : `Tarif: ${recipe}`), 15, '#e9dcc4', { ox: 0, wrap: 320 }));
      c.add(text(this, 160, y + 92, (LM_EN ? `Boss: ${ch.boss === 'giant_tomato' ? (LM_EN ? "Giant Tomato" : 'Dev Domates') : (LM_EN ? "Potato King" : 'Patates Kral')} · Tips ${ch.baseTip}` : `Boss: ${ch.boss === 'giant_tomato' ? (LM_EN ? "Giant Tomato" : 'Dev Domates') : (LM_EN ? "Potato King" : 'Patates Kral')} · Bahşiş ${ch.baseTip}`), 15, '#e9dcc4', { ox: 0 }));
      for (let s = 0; s < 3; s++) c.add(this.add.image(78 + s * 30, y + 120, s < st.stars ? 'star' : 'star_empty').setScale(2));
      const label = !unlocked ? (LM_EN ? "LOCKED" : 'KİLİTLİ') : st.cleared ? (LM_EN ? "PLAY AGAIN" : 'TEKRAR OYNA') : (LM_EN ? "PLAY" : 'OYNA');
      const b = button(this, this.W - 150, y + 150, 200, 50, label, () => {
        if (app.save.activeRun) {
          app.save.activeRun = null; // starting a new order abandons the saved checkpoint (no reward)
          app.persist();
        }
        this.startRun({ chapterId: ch.id });
      }, { size: 20, enabled: unlocked });
      c.add(b);
      if (!unlocked) c.add(text(this, 160, y + 150, (LM_EN ? "Finish previous recipe" : 'Önceki tarifi bitir'), 14, '#ffb35a', { ox: 0 }));
    });
    if (app.save.activeRun) c.add(text(this, this.W / 2, top + 512, (LM_EN ? "Note: A new order deletes the saved wave checkpoint." : 'Not: Yeni sipariş, kayıtlı dalga noktasını siler.'), 14, '#ffb35a'));
  }

  // ---------------- upgrades ----------------
  // V1.5 Phase 01: functional upgrade screen inside the existing menu (the Phase 02 redesign is not done here).
  // Tab "main": Damage / Health / Armor 0–200 (bought with tips) + rank / energy capacity.
  // Tab "spec": the six V1.4 upgrades, unchanged, now called Chef Specializations.
  openUpgrades(tab = 'main') {
    const { c, top } = this.openOverlay(LM_EN ? 'UPGRADE' : 'GELİŞTİR', 860);
    const W = this.W;
    c.add(button(this, W / 2 - 112, top + 70, 210, 46, LM_EN ? 'MAIN' : 'ANA GELİŞİM', () => this.openUpgrades('main'), { size: 16, skin: tab === 'main' ? 'yellow' : 'blue' }));
    c.add(button(this, W / 2 + 112, top + 70, 210, 46, LM_EN ? 'SPECIALIZATIONS' : 'UZMANLIKLAR', () => this.openUpgrades('spec'), { size: 16, skin: tab === 'spec' ? 'yellow' : 'blue' }));
    const tip = text(this, W / 2, top + 116, '', 18, COLORS.gold);
    c.add(tip);
    const rows = [];
    const ok = (r) => {
      app.persist();
      audio.play('coin');
      this.refreshTips();
      this.refreshEnergy();
      render();
      return r;
    };
    const buyRow = (y, title, line, cost, onBuy) => {
      const row = this.add.container(0, 0);
      row.add(panel(this, 40, y, W - 80, 92, { fill: 0x3d3447, light: 0x51465d }));
      row.add(text(this, 58, y + 22, title, 19, COLORS.cream, { ox: 0 }));
      row.add(text(this, 58, y + 56, line, 14, '#e9dcc4', { ox: 0, wrap: 290 }));
      row.add(button(this, W - 110, y + 46, 120, 52, cost == null ? (LM_EN ? 'MAX' : 'MAKS') : `${cost}`, onBuy, { size: 18, enabled: cost != null && app.save.tips >= cost, fill: COLORS.btnGreen, dark: COLORS.btnGreenDark, light: 0x8be07a }));
      if (cost != null) row.add(this.add.image(W - 154, y + 44, 'coin').setScale(1.8));
      rows.push(row);
      c.add(row);
    };
    const pct = (v) => `${Math.round(v * 1000) / 10}`;
    const MAIN_TEXT = {
      damage: { tr: 'Hasar', en: 'Damage', fx: (L) => (LM_EN ? `+${pct(damageBonusPct(L))}% oil damage` : `+%${pct(damageBonusPct(L))} yağ hasarı`) },
      health: { tr: 'Can', en: 'Health', fx: (L) => (LM_EN ? `+${healthBonusHp(L)} max HP` : `+${healthBonusHp(L)} maks. can`) },
      armor: { tr: 'Savunma', en: 'Armor', fx: (L) => (LM_EN ? `-${pct(armorReduction(L))}% damage taken` : `-%${pct(armorReduction(L))} alınan hasar`) },
    };
    const render = () => {
      for (const r of rows) r.destroy(true);
      rows.length = 0;
      tip.setText(LM_EN ? `Tips: ${app.save.tips}` : `Bahşiş: ${app.save.tips}`);
      if (tab === 'main') {
        const total = mainTotal(app.save);
        const rank = rankOf(app.save);
        const nr = nextRank(app.save);
        const head = this.add.container(0, 0);
        head.add(text(this, W / 2, top + 150, `${LM_EN ? rank.en : rank.tr} · ${LM_EN ? 'Main total' : 'Ana gelişim'} ${total}/600`, 17, '#ffd84a'));
        head.add(text(this, W / 2, top + 176, (LM_EN ? `Energy capacity ${rank.energyCap}` : `Enerji kapasitesi ${rank.energyCap}`) + (nr ? (LM_EN ? ` · next rank ${nr.en} at ${nr.minTotal} (${nr.energyCap})` : ` · sonraki rütbe ${nr.tr}: ${nr.minTotal} (${nr.energyCap})`) : ''), 13, '#9ef0ff', { wrap: W - 80 }));
        rows.push(head);
        c.add(head);
        MAIN_IDS.forEach((id, i) => {
          const L = mainLevel(app.save, id);
          const tx = MAIN_TEXT[id];
          const cost = mainCost(app.save, id);
          const cur = tx.fx(L);
          const line = L >= MAIN_MAX ? (LM_EN ? `${cur} (MAX)` : `${cur} (MAKS)`) : `${cur}  →  ${tx.fx(L + 1)}`;
          buyRow(top + 200 + i * 104, `${LM_EN ? tx.en : tx.tr}  ${LM_EN ? 'Lv' : 'Sv'} ${L}/${MAIN_MAX}`, line, cost, () => {
            const r = buyMain(app.save, id);
            if (!r.ok) return;
            if (app.persist() === false) {
              undoBuyMain(app.save, id, r.cost); // nothing is lost when the save cannot be written
              this.toast(LM_EN ? 'Could not save; purchase cancelled.' : 'Kayıt yazılamadı; satın alma geri alındı.');
              return render();
            }
            ok(r);
          });
        });
        const note = text(this, W / 2, top + 530, LM_EN
          ? 'Main upgrades count towards ranks; ranks only raise the energy capacity.\nChef Specializations and equipment are separate.'
          : 'Ana gelişim rütbeyi yükseltir; rütbe yalnız enerji kapasitesini artırır.\nŞef Uzmanlıkları ve ekipman ayrıdır.', 13, '#d8c9b0', { wrap: W - 80 });
        rows.push(note);
        c.add(note);
      } else {
        UPGRADES.forEach((u, i) => {
          const lvl = app.save.upgrades[u.id];
          const cur = u.fmt(upgradeValue(app.save, u.id));
          const next = lvl < MAX_UPGRADE_LEVEL ? u.fmt(u.values[lvl]) : null;
          buyRow(top + 150 + i * 104, LM_EN ? `${u.name}  Lv ${lvl}/${MAX_UPGRADE_LEVEL}` : `${u.name}  Sv ${lvl}/${MAX_UPGRADE_LEVEL}`, next ? `${cur}  →  ${next}` : LM_EN ? `${cur}  (MAX)` : `${cur}  (MAKS)`, upgradeCost(app.save, u.id), () => {
            const r = purchaseUpgrade(app.save, u.id);
            if (r.ok) ok(r); // atomic: check -> subtract -> level -> save
          });
        });
      }
    };
    render();
  }

  // ---------------- shop (future integration only) ----------------
  // Superseded in V1.4.x by CosmeticShop.openShop (installed after this class; kept like in the VC18 bundle).
  openShop() {
    const { c, top } = this.openOverlay(t('menu.shop'), 700);
    const live = purchaseService.isAvailable();
    c.add(text(this, this.W / 2, top + 76, live ? (LM_EN ? "Purchases through Google Play." : 'Satın almalar Google Play üzerinden.') : (LM_EN ? `Shop only works in the Android (Google Play) version.
Prices and purchases are hidden in this version.` : 'Mağaza yalnız Android (Google Play) sürümünde çalışır.\nBu sürümde fiyat ve satın alma gösterilmez.'), 15, COLORS.cream, { wrap: 440 }));
    purchaseService.listProducts().then((list) => {
      if (!this.overlay || this.overlay !== c) return;
      list.forEach((p, i) => {
        const y = top + 130 + i * 96;
        const owned = hasEntitlement(app.save, p.id);
        c.add(panel(this, 40, y, this.W - 80, 84, { fill: 0x3d3447, light: 0x51465d }));
        c.add(text(this, 58, y + 24, p.name, 19, COLORS.cream, { ox: 0 }));
        c.add(text(this, 58, y + 54, p.desc, 13, '#e9dcc4', { ox: 0, wrap: 300 }));
        c.add(button(this, this.W - 110, y + 42, 130, 48, owned ? (LM_EN ? "OWNED" : 'SAHİPSİN') : live && p.available && p.price ? p.price : (LM_EN ? "OFF" : 'KAPALI'), async () => {
          const r = applyPurchase(app.save, await purchaseService.purchase(p.id)); // one grant per purchase token
          if (r.ok) {
            app.persist();
            this.refreshTips();
            this.openShop();
          } else this.toast((LM_EN ? "Purchase incomplete; nothing granted." : 'Satın alma tamamlanmadı; hiçbir şey verilmedi.'));
        }, { size: 15, enabled: live && p.available && !owned }));
      });
      c.add(button(this, this.W / 2, top + 130 + list.length * 96 + 20, 300, 46, (LM_EN ? "RESTORE PURCHASES" : 'SATIN ALIMLARI GERİ YÜKLE'), async () => {
        const res = await purchaseService.restore();
        if (res.status !== 'ok') return this.toast((LM_EN ? "Restore is only available on Android." : 'Geri yükleme yalnız Android sürümünde.'));
        const d = restorePurchases(app.save, res.owned); // refunded / revoked items drop out
        app.persist();
        this.toast((LM_EN ? `Restored: ${d.added.length} · Removed: ${d.removed.length}` : `Geri yüklendi: ${d.added.length} · kaldırılan: ${d.removed.length}`));
      }, { size: 15, enabled: live }));
    });
  }


  // ---------------- settings ----------------
  openSettings() {
    const { c, top } = this.openOverlay(t('menu.settings'), 780);
    const s = app.save.settings;
    const items = [
      ['sound', (LM_EN ? "Sound" : 'Ses'), (v) => (v ? (LM_EN ? "ON" : 'AÇIK') : (LM_EN ? "OFF" : 'KAPALI'))],
      ['music', (LM_EN ? "Music" : 'Müzik'), (v) => (v ? (LM_EN ? "ON" : 'AÇIK') : (LM_EN ? "OFF" : 'KAPALI'))],
      ['vibration', (LM_EN ? "Vibration" : 'Titreşim'), (v) => (v ? (LM_EN ? "ON" : 'AÇIK') : (LM_EN ? "OFF" : 'KAPALI'))],
      ['lowMotion', (LM_EN ? "Reduced motion" : 'Düşük hareket'), (v) => (v ? (LM_EN ? "ON" : 'AÇIK') : (LM_EN ? "OFF" : 'KAPALI'))],
      ['animSpeed', (LM_EN ? "Animation speed" : 'Animasyon hızı'), (v) => `${v}x`],
      ['language', 'Dil / Language', (v) => (v === 'en' ? 'English' : 'Türkçe')],
    ];
    items.forEach(([k, label, fmt], i) => {
      const y = top + 100 + i * 76;
      c.add(text(this, 60, y, label, 21, COLORS.cream, { ox: 0 }));
      const b = button(this, this.W - 130, y, 160, 54, fmt(s[k]), () => {
        if (k === 'language') return this.openLanguagePicker(false); // V1.3: same picker as first launch
        const v = k === 'animSpeed' ? (s[k] === 1 ? 2 : 1) : !s[k];
        app.setSetting(k, v);
        b.setLabel(fmt(v));
        audio.play('click');
      }, { size: 20 });
      c.add(b);
      if (k === 'vibration') {
        // V1.2.1: one strong test pulse + what the phone reports (helps when a device setting blocks it)
        c.add(button(this, this.W - 262, y, 96, 44, LM_EN ? 'TEST' : 'DENE', async () => {
          const r = await lifecycle.test();
          if (!r.native) this.toast(LM_EN ? 'Vibration works in the Android app.' : 'Titreşim Android uygulamasında çalışır.');
          else if (r.info && !r.info.hasVibrator) this.toast(LM_EN ? 'This device reports no vibration motor.' : 'Bu cihaz titreşim motoru bildirmiyor.');
          else if (!r.result?.ok) this.toast(LM_EN ? `Vibration was refused (${r.result?.reason || 'system'}).` : `Titreşim reddedildi (${r.result?.reason || 'sistem'}).`);
          else this.toast(LM_EN ? 'Vibration sent. If you felt nothing, check the phone\'s vibration / Do Not Disturb settings.' : 'Titreşim gönderildi. Hissetmediysen telefonun titreşim / Rahatsız Etmeyin ayarlarına bak.');
        }, { size: 15, skin: 'blue' }));
      }
    });
    const y = top + 100 + items.length * 76;
    c.add(button(this, this.W / 2, y + 10, 300, 52, (LM_EN ? "REPLAY TUTORIAL" : 'EĞİTİMİ TEKRARLA'), () => {
      app.save.tutorialDone = false;
      app.persist();
      this.toast((LM_EN ? "Tutorial will appear in your next Menemen run." : 'Eğitim bir sonraki Menemen koşusunda gösterilecek.'));
    }, { size: 18, fill: COLORS.btnGrey, dark: COLORS.btnGreyDark, light: 0x9a92a6 }));
    let confirm = false;
    const reset = button(this, this.W / 2, y + 76, 300, 52, (LM_EN ? "RESET SAVE" : 'KAYDI SIFIRLA'), () => {
      if (!confirm) {
        confirm = true;
        reset.setLabel((LM_EN ? "ARE YOU SURE? TAP" : 'EMİN MİSİN? DOKUN'));
        return;
      }
      app.resetAll();
      app.save.settings.language = LM_LANG; // a reset keeps the chosen language
      app.persist();
      location.reload();
    }, { size: 18, fill: 0xb5341f, dark: 0x7a1f12, light: 0xe8582f });
    c.add(reset);
    if (adService.isAvailable()) {
      const privacy = button(this, this.W / 2, y + 132, 300, 44, LM_EN ? 'AD PRIVACY OPTIONS' : 'REKLAM GİZLİLİK SEÇENEKLERİ', async () => {
        if (!(await adService.privacyOptions())) this.toast(LM_EN ? 'No privacy form available.' : 'Gizlilik formu mevcut değil.');
      }, { size: 15 });
      privacy.setVisible(false);
      c.add(privacy);
      adService.init().then(() => { if (privacy.active) privacy.setVisible(adService.privacyRequired); });
    }
    c.add(text(this, this.W / 2, y + 172, (LM_EN ? "Your save is stored locally on this device." : 'Kayıt bu tarayıcıda (localStorage) tutulur.'), 13, '#d8c9b0'));
  }
}

// seasonal event menus (entry, hub, shop, quests, wardrobe, debug)
installEventMenus(MenuScene);
installCosmeticShop(MenuScene); // must come after installEventMenus: overrides openShop / openWardrobe
