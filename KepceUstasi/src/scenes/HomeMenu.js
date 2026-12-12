// V1.6 pilot lobby and shared navigation. Rank, reward, energy and celebration overlays retain V1.5 behaviour.
import Phaser from 'phaser';
import { paint, icon, type, plate, press, caption, shortcut, meter, arrowButton, navBar } from '../ui/pilot.js';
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
  EPISODES, episodeOf, episodeColor, chapterReward, chapterRewardState, claimChapterReward, isChapterRewardLevel,
  readyChapterRewards, readyMilestones, MILESTONE_REWARDS, milestoneState, claimMilestoneReward, pendingCelebrations, markCelebrated,
} from '../systems/Rewards.js';
import { COSMETICS } from '../events/Cosmetics.js';
import { chefLayers } from '../events/Cosmetics.js';
import { dailyBadges, jarUnlocked, giftUnlocked, questsUnlocked } from '../systems/Daily.js';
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

    const rank = rankOf(save);
    const total = mainTotal(save),
      max = MAIN_MAX * MAIN_IDS.length;
    const rankBtn = add(press(this, 173, 93, 338, 64, () => this.openRanks()));
    const row = rankBtn.faceGroup;
    row.add(icon(this, -135, 0, 'toque', 50));
    caption(rankBtn, type(this, -103, -10, LM_EN ? rank.en : rank.tr, 20, 156, { left: true }));
    row.add(type(this, 129, -10, total + ' / ' + max, 16, 72, { right: true, color: paint.gold }));
    row.add(meter(this, -103, 7, 232, 12, total / max));
    row.add(icon(this, 147, 0, 'arrow', 21));
    if (readyMilestones(save).length) row.add(badge(this, -115, -17));
    add(this.add.rectangle(346, 94, 2, 45, paint.ink));
    add(icon(this, 377, 92, 'fire', 42));
    add(type(this, 456, 80, t('ui.chefPower'), 16, 116, { color: paint.dim }));
    add(type(this, 456, 102, chefPower(save), 24, 125, { color: paint.gold }));

    // Stage artwork stretches behind the actors. Sprite proportions and cosmetic anchors stay intact.
    const floor = H - 526;
    const room = add(
      this.add
        .image(0, 166, 'pilot', H < 1070 ? 'smallRoom' : 'restaurant')
        .setOrigin(0)
        .setDisplaySize(W, floor - 160),
    );
    if (shown.theme) room.setTint(shown.theme);
    add(this.add.image(0, floor, 'pilot', 'wood').setOrigin(0).setDisplaySize(W, 60));
    const shadow = (x, y, w) => add(this.add.ellipse(x, y, w, 11, 0x4f2132, 0.52));
    const chefScale = H < 1030 ? 5 : H < 1140 ? 6 : 7;
    const chefX = 118;
    shadow(chefX - 3 * chefScale, floor, chefScale * 16);
    const chef = add(this.add.image(chefX, floor, 'chef').setOrigin(0.5, 1).setScale(chefScale));
    const layers = chefLayers(save, this, chef);
    layers.forEach(add);
    this.baseChef = chef;
    this.baseChefLayers = layers;
    const foe = ENEMIES[shown.boss];
    const foeKey = foe?.sprite || shown.boss;
    const foeImg = foe && this.textures.exists(foeKey) ? this.add.image(421, floor, foeKey).setOrigin(0.5, 1) : null;
    if (foeImg) {
      const zoom = Math.max(1, Math.min(8, Math.floor(Math.min(164 / foeImg.width, (floor - 256) / foeImg.height))));
      foeImg.setScale(zoom);
      if (foe.tint) foeImg.setTint(foe.tint);
      shadow(421, floor, foeImg.displayWidth * 0.85);
      add(foeImg);
    }
    const dish = add(this.add.image(271, floor + 9, shown.dish || 'dish_menemen').setOrigin(0.5, 1));
    dish.setScale(Math.min(3.6, 117 / dish.width));
    const breathe = (targets, delta, duration) => {
      if (save.settings.lowMotion) return;
      this.homeTw.push(...targets);
      this.tweens.add({ targets, y: '-=' + delta, duration, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    };
    breathe([chef, ...layers], 4, 900);
    if (foeImg) breathe([foeImg], 6, 700);
    for (let i = 0; i < 3; i++) {
      const puff = add(
        this.add
          .image(253 + i * 19, floor - dish.displayHeight + 1 - (i % 2) * 10, 'pilot', 'steam')
          .setScale(2)
          .setAlpha(0.7),
      );
      breathe([puff], 5, 620 + i * 135);
    }
    // The episode controls never share hit areas with the ten stage nodes.
    add(this.add.rectangle(W / 2, 147, W, 44, 0x502635));
    for (let i = 0; i < 9; i++) {
      add(
        this.add
          .image(i * 60, 129, 'pilot', i % 2 ? 'cream' : 'stripe' + ep)
          .setOrigin(0)
          .setScale(3),
      );
    }
    const signY = 201;
    for (const x of [151, 389]) {
      add(this.add.rectangle(x, 154, 9, 50, 0x512330));
      add(this.add.rectangle(x - 1, 154, 3, 48, 0xe39750));
    }
    add(plate(this, 270, signY, 340, 83, paint.timber, { r: 12, depth: 6 }));
    add(plate(this, 270, signY - 2, 324, 67, [0x462739, 0x633038, 0x2e1f31], { depth: 0, edge: 2, r: 8 }));
    add(type(this, 270, signY - 19, T('BÖLÜM ', 'EPISODE ') + ep, 17, 190, { color: paint.gold }));
    add(type(this, 270, signY + 8, chapterName(stageByLevel((ep - 1) * 10 + 1)), 28, 296));
    for (const x of [123, 417]) add(this.add.rectangle(x, signY - 3, 5, 5, 0xf4be69));
    add(arrowButton(this, 48, signY, false, () => this.viewEpisode(ep - 1), ep > 1));
    add(arrowButton(this, W - 48, signY, true, () => this.viewEpisode(ep + 1), ep < EPISODES));
    if (foe) {
      const tag =
        shown.stageType === 'chapter_boss'
          ? 'BOSS'
          : shown.stageType === 'mini_boss'
            ? 'MINI BOSS'
            : /dual|triple/.test(shown.stageType || '')
              ? T('ELİT FİNAL', 'ELITE FINAL')
              : T('Final', 'Final');
      const label = type(this, 270, floor + 31, tag + '  ·  ' + (shown.finalName || foe.name), 18, 445, { outline: 3 });
      add(
        plate(this, 270, floor + 31, Math.round(label.displayWidth) + 46, 39, [0x673138, 0x462336, 0x914638], {
          depth: 2,
          edge: 2,
          r: 7,
        }),
      );
      add(label);
    }

    const track = H - 422;
    add(this.add.rectangle(270, track, 540, 88, paint.night));
    const step = 52;
    add(this.add.rectangle(270, track, step * 9, 7, paint.ink));
    for (let k = 0; k < 10; k++) {
      const lvl = (ep - 1) * 10 + k + 1;
      if (lvl > LEVEL_COUNT) break;
      const st = stageState(save, lvl),
        open = isStageUnlocked(save, lvl);
      const isSel = lvl === this.selLevel && inEp;
      const x = 36 + k * step;
      const node = add(
        press(
          this,
          x,
          track,
          step - 1,
          86,
          () => {
            if (!open) return this.toast(T('Bir önceki seviyeyi tamamla.', 'Complete the previous level first.'));
            if (lvl === this.selLevel) return;
            audio.play('click');
            this.selLevel = lvl;
            this.rebuildHome();
          },
          { travel: 2 },
        ),
      );
      const b = node.faceGroup;
      b.add(
        plate(
          this,
          0,
          0,
          isSel ? 50 : 44,
          isSel ? 48 : 42,
          isSel ? paint.honey : st.cleared ? paint.green : open ? paint.panel : paint.quiet,
          { depth: 3, edge: 2, r: 8, rim: isSel ? 0xffecae : paint.ink },
        ),
      );
      b.add(type(this, 0, -1, k + 1, 22, 38, { color: isSel ? paint.tea : open ? paint.ivory : '#c2b9d3' }));
      if (isChapterRewardLevel(lvl)) {
        const state = chapterRewardState(save, lvl);
        b.add(icon(this, 0, -25, 'coin', 19).setAlpha(state === 'claimed' ? 0.38 : 1));
        if (state === 'ready') b.add(badge(this, 15, -29));
      }
      if (st.cleared) {
        for (let a = 0; a < 3; a++) b.add(icon(this, a * 14 - 14, 28, 'star', 16).setAlpha(a < (st.stars || 0) ? 1 : 0.26));
      } else if (!open) b.add(icon(this, 0, 24, 'lock', 17).setTint(0xb4a5cb).setAlpha(0.85));
      else if (isSel) add(this.add.triangle(x, track + 30, 0, 10, 9, 1, 18, 10, 0xffda72));
    }
    const db = dailyBadges(save, Date.now());
    const actions = [
      [T('HEDİYE', 'GIFT'), 'gift', () => this.openDailyGift(), !giftUnlocked(save), db.gift],
      [T('ÖDÜLLER', 'REWARDS'), 'chest', () => this.openChapterRewards(), false, readyChapterRewards(save).length > 0],
      [
        t('menu.quests'),
        'quests',
        () => this.openQuests(),
        !questsUnlocked(save) && db.achievements === 0,
        db.quests + db.achievements > 0,
      ],
      [T('KUMBARA', 'TIP JAR'), 'jar', () => this.openTipJar(), !jarUnlocked(save), db.jar],
      [T('MODLAR', 'MODES'), 'modes', () => this.openModes(), !modesUnlocked(save), modeRewardsReady(save) > 0],
      [T('GARDIROP', 'WARDROBE'), 'wardrobe', () => this.openWardrobe(), false, false],
    ];
    actions.forEach(([label, art, go, locked, dot], i) => {
      add(shortcut(this, i < 3 ? 60 : W - 60, H - 330 + (i % 3) * 81, 100, 80, label, art, go, { locked, dot, skin: paint.panel }));
    });

    const title = (tag, name, sub, color = paint.dim) => {
      for (const x of [163, 377]) add(this.add.rectangle(x, H - 338, 55, 3, 0x695479));
      add(type(this, 270, H - 338, tag, 17, 148, { color: paint.gold }));
      add(type(this, 270, H - 306, name, 28, 300, { outline: 3 }));
      add(type(this, 270, H - 273, sub, 18, 295, { color }));
    };
    const action = (label, go, skin, price, bolt) => {
      const btn = add(press(this, 270, H - 201, 292, 110, go));
      const b = btn.faceGroup;
      b.add(plate(this, 0, 0, 292, 105, skin, { r: 15, depth: 9, edge: 4 }));
      caption(btn, type(this, 0, -20, label, 37, 261, { outline: 5 }));
      const t2 = type(this, bolt ? 11 : 0, 20, price, 17, 239, { color: '#fff7db', outline: 3 });
      if (bolt) b.add(icon(this, -t2.displayWidth / 2 - 5, 20, 'energy', 25));
      b.add(t2);
    };
    if (run && runCh) {
      const wave = run.run.wave > (runCh.waves?.length ?? 6) ? 'Final' : T('Dalga ', 'Wave ') + run.run.wave;
      title(T('YARIM KALDI', 'IN PROGRESS'), runCh.name, (runCh.isStage ? 'L' + runCh.level + '  ·  ' : '') + wave);
      action(t('menu.continue'), () => this.startRun({ snapshot: run }), paint.green, T('Enerji harcanmaz', 'No energy cost'), false);
    } else if (sel) {
      const rec = sel.recommendedChefPower;
      const free = hasFreeAttempt(save.energy, sel.level);
      const replay = stageState(save, sel.level).cleared;
      title(
        T('SEVİYE ', 'LEVEL ') + sel.level,
        sel.name,
        T('Önerilen güç  ', 'Recommended power  ') + rec,
        chefPower(save) >= rec ? '#ade89a' : '#ffb879',
      );
      action(
        T('SAVAŞ!', 'BATTLE!'),
        () => this.playLevel(sel.level),
        paint.red,
        free ? T('ÜCRETSİZ', 'FREE') : sel.energyCost + T(' enerji', ' energy') + (replay ? T('  ·  Tekrar', '  ·  Replay') : ''),
        true,
      );
    } else {
      const need = (ep - 1) * 10;
      title(
        T('KİLİTLİ', 'LOCKED'),
        T('Bölüm ', 'Episode ') + ep,
        T('Önce ' + need + '. seviyeyi bitir', 'Clear level ' + need + ' first'),
      );
      action(T('GERİ DÖN', 'GO BACK'), () => this.viewEpisode(episodeOf(cur), cur), paint.green, T('Seviye ', 'Level ') + cur, false);
    }
    this.pilotNavigation(C, 2);
  },

  pilotNavigation(parent, index) {
    const save = app.save,
      ev = this.eventInfo || {};
    const eventArt = ev.cfg?.visualTheme?.eventButton;
    const ready = storeBadges(save) > 0;
    const goHome = () => {
      if (this.overlay) this.closeOverlay();
      else this.viewEpisode(episodeOf(currentLevel(save)), currentLevel(save));
    };
    navBar(this, parent, index, [
      [t('menu.shop'), 'shop', () => this.openShop(ready ? 'growth' : 'cosmetics'), ready],
      [
        t('menu.equipment'),
        'apron',
        () => {
          if (index !== 1) this.openEquipment();
        },
      ],
      [T('SAVAŞ', 'BATTLE'), 'battle', goHome],
      [t('menu.upgrade'), 'upgrade', () => this.openUpgrades(), readyMilestones(save).length > 0],
      [
        T('ETKİNLİK', 'EVENTS'),
        'event',
        () => this.openEventsTab(),
        !!ev.dot,
        eventArt && this.textures.exists(eventArt) ? eventArt : null,
      ],
    ]);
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
