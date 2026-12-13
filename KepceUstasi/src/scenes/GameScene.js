// GameScene — ÜST: Şef + düşmanlar (savaş), ALT: fiziksel tencere + kepçe.
// Bu sahne oyun sonucu HESAPLAMAZ: RunController olaylarını oynatır ve token ile "bitti" bildirir.
import { familyName } from '../data/v18/formations_v18.js';
import Phaser from 'phaser';
import { app } from '../game/AppState.js';
import { computeLayout, fieldToScreen } from '../config/layout.js';
import { RunController, PHASE } from '../systems/RunController.js';
import { permStats, applyRunResult, applyStageResult, isStageUnlocked, applyDungeonResult, dungeonFullLeft } from '../systems/Progression.js';
import { findChapter, stageByLevel, LEVEL_COUNT } from '../data/stages.js';
import { launchLevel, launchDungeon, launchEventLevel, launchMode } from '../game/StageLauncher.js';
import { applyModeResult, confirmEntry, challengeState, challengeId, towerNext, towerBest, dungeonEntries, bossEntries, challengeStars, totalStars } from '../systems/Modes.js';
import { confirmStart } from '../systems/EnergyService.js';
import { living, nextSteps } from '../systems/EnemyDirector.js';
import { CHAPTERS, ENEMIES, RECIPE_LABELS, NORMAL_WAVES, FIELD, LADLE, OILS } from '../data/content.js';
import { AB18_BY_ID, tierText } from '../data/v18/abilities_v18.js';
import { killTips } from '../systems/Progression.js';
import { fmt, q } from '../core/fixed.js';
import { openTreeOverlay, hex } from './SkillTreeUI.js';
import { recordBook } from '../systems/Daily.js';
import { recipeComplete, STAR2_MAX_HP_LOSS } from '../systems/RecipeTracker.js';
import { audio } from '../platform/AudioService.js';
import { adService } from '../platform/AdService.js';
import { t } from '../i18n.js';
import { eventById, activeEvent, L as evText, RECIPE_ICONS } from '../events/EventManager.js';
import { eventPerm, applyEventStageResult, levelUnlocked } from '../events/EventProgress.js';
import { chefLayers, cauldronKey, ladlePalette, projectileKey, kitchenDecor, activeSignature, COSMETICS, SETS } from '../events/Cosmetics.js';
import { signatureImpact, signatureTrail } from '../events/SignatureFx.js';
import { applyRender, assetDef, tex, audioKey } from '../events/EventAssets.js';
import { consumeAdReward, applyTipBonus, interstitialDue, noteInterstitialShown, noteRunCompleted } from '../systems/Monetization.js';
import { lifecycle } from '../platform/Lifecycle.js';
import { text, panel, button, blocker, COLORS } from '../ui/widgets.js';
import { LM_EN } from '../lang.js';

const CAT_COLORS = { catch: 0x3a7de0, attack: 0xe8582f, defense: 0x4caf3a, pan: 0xf2b11c, control: 0x7fd8f0 };
const ROMAN = ['', 'I', 'II', 'III'];
const FT_MAX = 26; // V1.8-D: live floating-text cap (oldest recycled first)
const FLY_H = 34; // V1.7 flying enemies: visual flight height in px (logical field position unchanged)
export const UNLOCK_LABELS = {
  epic_crafting: (LM_EN ? "Epic crafting" : 'Epic üretim'), kazan_tower: (LM_EN ? "Cauldron Tower (DUNGEON)" : 'Kazan Kulesi (DUNGEON)'), legendary_crafting: (LM_EN ? "Legendary crafting" : 'Legendary üretim'), game_complete: (LM_EN ? "Game completed" : 'Oyun tamamlandı'), boss_kitchen_future_eligibility: (LM_EN ? "Boss Kitchen (DUNGEON)" : 'Boss Mutfağı (DUNGEON)'), chapter4_pasta_future_eligibility: (LM_EN ? "Veggie Pasta chapter" : 'Sebzeli Makarna bölümü'),
  gold_kitchen: (LM_EN ? "Golden Kitchen (DUNGEON)" : 'Altın Mutfak (DUNGEON)'),
  chapter2_fries: (LM_EN ? "French Fries chapter" : 'Patates Kızartması bölümü'),
  materials_depot: (LM_EN ? "Ingredient Depot (DUNGEON)" : 'Malzeme Deposu (DUNGEON)'),
  materials_starter_grant_18: (LM_EN ? "+18 parts" : '+18 parça'),
  rare_crafting: (LM_EN ? "Rare crafting (GEAR)" : 'Rare üretim (EKİPMAN)'),
  alpha04_campaign_complete: (LM_EN ? "Campaign completed" : 'Kampanya tamamlandı'),
};
const SOURCE_LABEL = { bomb: (LM_EN ? 'Explosion' : 'Patlama'), attack_damage: (LM_EN ? 'Splash' : 'Sıçrama'), knockback_boss: (LM_EN ? 'Knockback' : 'Püskürtme'), eq_pan_area: (LM_EN ? 'Pan (gear)' : 'Tava (ekipman)'), frostbite: (LM_EN ? 'Frost Burst' : 'Buz Patlaması') };
const T = (tr, en) => (LM_EN ? en : tr);
// V1.8-B effect events played by effectFx during a volley
const FX18 = new Set(['frostburst', 'lava', 'lifesteal', 'recycle', 'recycleCap', 'knockResisted']);
const BONUS_LABEL = {
  pan_mastery: T('Tava Ustalığı: +1 yağ', 'Pan Mastery: +1 oil'), eq_pan: T('Tava (ekipman): +1 yağ', 'Pan (gear): +1 oil'),
};
const HEAL_LABEL = {
  health_pickup: T('Can Paketi', 'Health Pack'),
  tasty_heal: T('Lezzetli Lokma', 'Tasty Bite'), life_steal: T('Can Çalma', 'Life Steal'), healing_recipe: T('Şifalı Tarif', 'Healing Recipe'),
  healing_oil: T('Şifa Yağı', 'Healing Oil'), set_simya4: T('Simyacı seti', 'Alchemist set'),
};

export class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  init(data) {
    this.startData = data || {};
  }

  get speed() {
    return app.save.settings.animSpeed || 1;
  }

  get lowMotion() {
    return app.save.settings.lowMotion;
  }

  create() {
    const { height: H } = this.scale;
    const L = (this.L = computeLayout(H));
    this.views = new Map();
    this.ballSprites = new Map();
    this.flying = new Set();
    this.overlay = null;
    this.pauseOverlay = null;
    this.rewardApplied = false;
    this.leavingResult = false;
    this.ended = false;
    // V1.2 fix: Phaser keeps this scene's Clock/Tween state across restarts. A run left from the pause menu
    // (save & exit / abandon) used to come back with a paused clock -> no delayed acks -> frozen volley.
    this.time.paused = false;
    this.time.timeScale = 1;
    this.tweens.resumeAll();

    const snapshot = this.startData.snapshot || null;
    const chapterId = snapshot ? snapshot.chapterId : this.startData.chapterId || 'menemen';
    this.chapter = findChapter(chapterId) || CHAPTERS[0];
    this.dishKey = this.chapter.dish || (this.chapter.id === 'fries' ? 'dish_fries' : 'dish_menemen');
    this.tutorial = !app.save.tutorialDone && !this.chapter.isDungeon && !this.chapter.isMode;
    this.coachSeen = new Set(); // V1.3 first-run coach marks shown in this run

    // seasonal event context (visual only in normal levels; full rules in event levels)
    this.eventCfg = this.chapter.isEventStage ? eventById(this.chapter.eventId) : activeEvent(Date.now());
    this.seasonal = !!this.chapter.isEventStage || !!this.eventCfg;
    this.buildBattle();
    this.buildPot();
    this.buildHud();
    this.buildEventHud();

    const seed = app.forcedSeed ?? ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0);
    this.controller = new RunController({
      chapterId,
      perm: this.chapter.isEventStage ? eventPerm(this.eventCfg) : permStats(app.save), // event levels: standard power
      seasonal: this.seasonal,
      santa: this.startData.santa || null,
      seed,
      runId: this.startData.runId || `${Date.now().toString(36)}-${seed.toString(36)}`, // campaign runs get the runId that paid the energy
      snapshot,
    });
    this.controller.on((e) => this.onEvent(e));

    // Tap surface: the whole play area (top + bottom). HUD buttons sit above it.
    this.tapZone = this.add.zone(0, L.hud, L.W, H - L.hud).setOrigin(0).setInteractive();
    this.tapZone.setDepth(5);
    this.tapZone.on('pointerdown', () => this.tryTap());
    this.input.keyboard?.on('keydown-SPACE', () => this.tryTap());
    this.input.keyboard?.on('keydown-ESC', () => this.togglePause());
    this.input.keyboard?.on('keydown-P', () => this.togglePause());

    const offHidden = lifecycle.on('hidden', () => this.pauseGame());
    const offBack = lifecycle.on('back', () => this.togglePause());
    this.events.once('shutdown', () => {
      offHidden();
      offBack();
    });

    this.controller.start();
    // V1.5: the battle really started -> the energy debit / free first attempt is final (else refunded in the menu)
    if (this.startData.runId && (confirmStart(app.save.energy, this.startData.runId) | confirmEntry(app.save, this.startData.runId))) app.persist();
    if (app.dev) {
      window.__KEPCE__.scene = this;
      window.__KEPCE__.controller = this.controller;
    }
  }

  // ======================================================== building
  buildBattle() {
    const L = this.L;
    const bg = this.add.image(0, L.battle.top, 'battle_bg').setOrigin(0).setScale(3);
    if (this.chapter.theme) bg.setTint(this.chapter.theme); // V1: light per-chapter kitchen tint
    if (bg.displayHeight < L.battle.h) bg.setDisplaySize(L.W, L.battle.h + 4);
    const chefPos = fieldToScreen(L, FIELD.chefX, 0.52);
    this.chefPos = chefPos;
    this.chef = this.add.image(chefPos.x, chefPos.y, 'chef').setScale(4).setDepth(20);
    this.chefCos = chefLayers(app.save, this, this.chef); // cosmetic layers (purely visual)
    this.buildSeasonalKitchen(bg);
    this.muzzle = { x: chefPos.x + 50, y: chefPos.y - 8 };
    this.panPos = { x: chefPos.x - 4, y: L.battle.bottom - 30 };
    this.pan = this.add.image(this.panPos.x, this.panPos.y, 'pan').setScale(3).setDepth(18);
    // contact line hint (subtle, not a lane)
    const cx = fieldToScreen(L, FIELD.contactX, 0).x;
    const g = this.add.graphics().setDepth(2);
    g.fillStyle(0xffffff, 0.08);
    for (let y = L.field.top; y < L.field.bottom; y += 14) g.fillRect(cx, y, 2, 7);
    this.bannerText = text(this, L.W / 2, (L.battle.top + L.battle.bottom) / 2 - 20, '', 34, COLORS.gold, { strokeThickness: 6 }).setDepth(60).setAlpha(0);
  }

  buildPot() {
    const L = this.L;
    this.add.rectangle(0, L.divider.top, L.W, L.H - L.divider.top, 0x2b2530).setOrigin(0).setDepth(0);
    // back wall tiles
    const g = this.add.graphics().setDepth(0);
    g.fillStyle(0x342d3b, 1);
    for (let y = L.potArea.top; y < L.stove.top; y += 24) for (let x = (y / 24) % 2 ? 0 : 24; x < L.W; x += 48) g.fillRect(x, y, 24, 24);
    this.add.image(0, L.divider.top, 'counter').setOrigin(0).setScale(3, 2.9).setDepth(30);
    this.add.image(0, L.stove.top, 'stove').setOrigin(0).setScale(3, Math.max(1, L.stove.h / 60 + 0.05)).setDepth(3);
    // flames
    for (let i = 0; i < 5; i++) {
      const f = this.add.image(L.pot.x + 110 + i * 56, L.stove.top + 4, 'flame1').setOrigin(0.5, 1).setScale(3).setDepth(4);
      if (!this.lowMotion) this.time.addEvent({ delay: 140 + i * 17, loop: true, callback: () => f.setTexture(f.texture.key === 'flame1' ? 'flame2' : 'flame1') });
    }
    // cauldron skin: same transform as pot.png (physics walls are POT_GEOM, never the sprite)
    const potKey = cauldronKey(app.save, (k) => this.textures.exists(k));
    this.potImg = this.add.image(L.pot.x - 30, L.pot.y - 6, potKey).setOrigin(0).setScale(3).setDepth(6);
    if (potKey !== 'pot') this.potImg.setDisplaySize(168 * 3, 89 * 3);
    // rail + ladle graphics
    this.rail = this.add.graphics().setDepth(9);
    this.rail.fillStyle(0x1a1d22, 1);
    this.rail.fillRect(L.pot.x - 10, L.railY - 6, 464, 12);
    this.rail.fillStyle(0x9aa4ad, 1);
    this.rail.fillRect(L.pot.x - 8, L.railY - 4, 460, 8);
    this.rail.fillStyle(0xdfe4ea, 1);
    this.rail.fillRect(L.pot.x - 8, L.railY - 4, 460, 2);
    this.ladleG = this.add.graphics().setDepth(12);
    // bubbles (decor only)
    if (!this.lowMotion) {
      this.time.addEvent({
        delay: 420,
        loop: true,
        callback: () => {
          if (!this.controller || this.controller.paused) return;
          const b = this.add.image(L.pot.x + 60 + Math.random() * 320, L.pot.y + 214, 'bubble').setScale(2).setDepth(11).setAlpha(0.8);
          this.tweens.add({ targets: b, y: b.y - 40 - Math.random() * 30, alpha: 0, duration: 900, onComplete: () => b.destroy() });
        },
      });
    }
  }

  buildHud() {
    const L = this.L;
    const g = this.add.graphics().setDepth(40);
    g.fillStyle(0x1e1a26, 1);
    g.fillRect(0, 0, L.W, L.hud);
    g.fillStyle(0x3d3447, 1);
    g.fillRect(0, L.hud - 4, L.W, 4);
    this.hudDish = text(this, 12, 16, this.chapter.isStage ? `L${this.chapter.level} · ${this.chapter.name}` : this.chapter.name, 16, COLORS.gold, { ox: 0 }).setDepth(41);
    if (this.hudDish.width > 196) this.hudDish.setScale(196 / this.hudDish.width);
    this.hudWave = text(this, 12, 40, '', 14, COLORS.cream, { ox: 0 }).setDepth(41);
    this.waveBar = this.add.graphics().setDepth(41); // V1.8-A wave progress
    // V1.8-A battle currencies (in-battle only): yellow / red stars + tips earned in this battle
    this.starY = { icon: this.add.image(226, 17, 'hud_star_yellow').setScale(2).setDepth(41) };
    this.starY.txt = text(this, 242, 17, '0', 19, '#ffe27a', { ox: 0, strokeThickness: 4 }).setDepth(41);
    this.starR = { icon: this.add.image(290, 17, 'hud_star_red').setScale(2.2).setDepth(41) };
    this.starR.txt = text(this, 306, 17, '0', 19, '#ff8a7a', { ox: 0, strokeThickness: 4 }).setDepth(41);
    this.coinIcon = this.add.image(226, 41, 'coin').setDepth(41);
    this.coinIcon.setScale(18 / Math.max(1, this.coinIcon.height));
    this.coinTxt = text(this, 242, 41, '0', 15, '#ffd84a', { ox: 0, strokeThickness: 3 }).setDepth(41);
    if (!this.chapter.baseTip) this.coinIcon.setVisible(false), this.coinTxt.setVisible(false);
    this.hearts = [];
    this.pauseBtn = button(this, L.W - 34, 28, 52, 44, 'II', () => this.togglePause(), { size: 22, fill: COLORS.btnGrey, dark: COLORS.btnGreyDark, light: 0x9a92a6 });
    this.pauseBtn.setDepth(45);
    this.heartsC = this.add.container(0, 0).setDepth(41);
    // recipe counters row
    this.recipeC = this.add.container(0, 0).setDepth(25);
    // pot HUD (in divider strip)
    this.capText = text(this, 16, L.divider.top + 17, '', 17, COLORS.cream, { ox: 0 }).setDepth(31);
    this.potText = text(this, L.W - 16, L.divider.top + 17, '', 15, '#e9dcc4', { ox: 1 }).setDepth(31);
    this.hint = text(this, L.W / 2, L.pot.y + 40, '', 22, COLORS.gold, { strokeThickness: 5 }).setDepth(50).setAlpha(0);
    this.hintArrow = this.add.graphics().setDepth(13);
    this.ammoText = text(this, this.chefPos.x, this.chefPos.y - 84, '', 20, COLORS.gold).setDepth(26);
    // Alpha 0.5A.1: the real pendingAmmo queue, shown as small oil icons right under the chef (+N when long)
    this.ammoRow = this.add.container(this.chefPos.x, this.chefPos.y + 50).setDepth(26);
    this.recycleText = text(this, this.chefPos.x, this.chefPos.y + 70, '', 12, '#9be07a').setDepth(26);
    // offline debug metrics (GDD §15/§20) — only with ?dev=1 / ?test=1, never in the normal player UI
    if (app.dev) this.debugText = text(this, 8, L.H - 8, '', 12, '#9ef0ff', { ox: 0, oy: 1, strokeThickness: 2 }).setDepth(200);
  }

  refreshDebug() {
    if (!this.debugText) return;
    const r = this.controller.run;
    const loads = r.stats.loads;
    const avg = loads.length ? (loads.reduce((a, b) => a + b, 0) / loads.length).toFixed(2) : '-';
    this.debugText.setText((LM_EN ? `seed ${r.seed} · turn ${r.turn} · avg load ${avg} · empty ${r.stats.catches.filter((c) => c === 0).length} · damage ${r.stats.damageDealt} · HP lost ${r.stats.hpLost} · escaped ${r.stats.escaped}` : `seed ${r.seed} · tur ${r.turn} · ort.yük ${avg} · boş ${r.stats.catches.filter((c) => c === 0).length} · hasar ${r.stats.damageDealt} · can kaybı ${r.stats.hpLost} · kaçan ${r.stats.escaped}`));
  }

  // ======================================================== HUD refresh
  refreshHud() {
    const run = this.controller.run;
    const L = this.L;
    const nw = this.chapter.waves.length;
    this.hudWave.setText(run.wave > nw ? (LM_EN ? 'BOSS' : 'BOSS') : (LM_EN ? `Wave ${run.wave}/${nw}` : `Dalga ${run.wave}/${nw}`));
    // wave progress: one pip per normal wave + the final (boss) pip
    const wb = this.waveBar;
    wb.clear();
    const segs = nw + 1;
    const bx = 12 + Math.max(70, this.hudWave.width + 8);
    const sw = Math.max(6, Math.min(14, Math.floor((210 - bx) / segs) - 2));
    for (let i = 0; i < segs; i++) {
      const done = i < run.wave - 1;
      const cur = i === run.wave - 1;
      wb.fillStyle(done ? 0x8be07a : cur ? (i === nw ? 0xff6a5a : 0xffd84a) : 0x4a4256, 1);
      wb.fillRect(bx + i * (sw + 2), 36, sw, 8);
    }
    this.heartsC.removeAll(true);
    const n = run.chef.maxHp;
    // V1.5: main Health can raise max HP well above 10 -> compact "♥ hp/max" instead of a heart row
    const compact = n > 5 || !Number.isInteger(n) || !Number.isInteger(run.chef.hp); // V1.8-A: 2-decimal HP
    const x0 = compact ? L.W - 74 - 3 * 24 : L.W - 74 - n * 24;
    if (compact) {
      // right-aligned so 2-decimal values ("12.25/15.75") never run under the pause button
      const label = `${fmt(run.chef.hp)}/${fmt(n)}`;
      const t = text(this, L.W - 64, 20, label, label.length > 9 ? 15 : 18, '#ffffff', { ox: 1, strokeThickness: 4 });
      this.heartsC.add(this.add.image(L.W - 64 - t.width - 14, 20, run.chef.hp > 0 ? 'heart' : 'heart_empty').setScale(2.2));
      this.heartsC.add(t);
    } else for (let i = 0; i < n; i++) this.heartsC.add(this.add.image(x0 + i * 24, 20, i < run.chef.hp ? 'heart' : 'heart_empty').setScale(2.2));
    let sx = x0;
    for (let i = 0; i < run.chef.shield; i++, sx += 22) this.heartsC.add(this.add.image(sx, 44, 'shield').setScale(1.7));
    this.refreshStars();
    this.refreshRecipe(run.recipe);
    this.refreshPotHud();
  }

  // V1.8-A HUD: stars (this battle only) + tips earned so far (same formula as the result screen's kill tips)
  refreshStars() {
    const run = this.controller?.run;
    if (!run || !this.starY) return;
    this.starY.txt.setText(String(run.yellowStars || 0));
    this.starR.txt.setText(String(run.redStars || 0));
    if (this.chapter.baseTip) {
      let tips = 0;
      try {
        tips = killTips(this.chapter, run.stats.killsByType).earned;
      } catch {
        tips = 0;
      }
      this.coinTxt.setText(`+${tips}`);
    }
  }

  // A caught bonus object flies from the ladle to its counter, then the counter pops (+ short sound).
  collectFx(kind, from, i) {
    const sp = this.speed;
    const target = kind === 'red_star' ? this.starR : kind === 'yellow_star' ? this.starY : null;
    const key = kind === 'red_star' ? 'oil_red_star' : kind === 'yellow_star' ? 'oil_yellow_star' : 'oil_health_pickup';
    const s = this.add.image(from.x, from.y, key).setScale(3).setDepth(95);
    const to = target ? { x: target.icon.x, y: target.icon.y } : { x: this.chefPos.x, y: this.chefPos.y - 20 };
    this.tweens.add({
      targets: s, x: to.x, y: to.y, scale: kind === 'red_star' ? 2.6 : 2, duration: (this.lowMotion ? 260 : 520) / sp, delay: i * 90, ease: 'Cubic.inOut',
      onComplete: () => {
        s.destroy();
        if (target) {
          this.refreshStars();
          audio.play(kind === 'red_star' ? 'skill' : 'coin', { volume: kind === 'red_star' ? 0.9 : 0.6 });
          if (!this.lowMotion) this.tweens.add({ targets: [target.icon, target.txt], scale: '*=1.35', duration: 110, yoyo: true });
          if (kind === 'red_star') this.floatText(to.x + 20, to.y + 30, T('Kırmızı Yıldız!', 'Red Star!'), '#ff8a7a', 15);
        }
      },
    });
  }

  healFx(amount) {
    const p = this.chefPos;
    audio.play('coin', { volume: 0.4, detune: 500 });
    const ring = this.add.circle(p.x, p.y, 16).setStrokeStyle(4, 0x5ad86a).setDepth(54);
    this.tweens.add({ targets: ring, radius: 56, alpha: 0, duration: 420 / this.speed, onUpdate: () => ring.setRadius(ring.radius), onComplete: () => ring.destroy() });
    for (const tgt of [this.chef, ...this.chefCos]) {
      tgt.setTint(0x9bffb0);
      this.time.delayedCall(260, () => tgt.active && tgt.clearTint());
    }
    this.floatText(p.x, p.y - 100, T(`+${fmt(amount)} can`, `+${fmt(amount)} HP`), '#5ad86a', 18);
    this.refreshHud();
  }

  refreshRecipe(recipe) {
    const L = this.L;
    this.recipeC.removeAll(true);
    const entries = Object.entries(this.chapter.recipe);
    const bg = this.add.graphics();
    const w = entries.length * 108 + 12;
    bg.fillStyle(0x1e1a26, 0.72);
    bg.fillRect(L.W / 2 - w / 2, L.battle.top + 6, w, 40);
    this.recipeC.add(bg);
    entries.forEach(([k, need], i) => {
      const x = L.W / 2 - w / 2 + 30 + i * 108;
      const have = recipe[k] || 0;
      const icon = this.textures.exists(k) ? k : RECIPE_ICONS[k];
      const img = this.add.image(x, L.battle.top + 26, icon || 'tomato').setScale(k === 'pepper' ? 1.4 : 1.7);
      if (icon && assetDef(icon)) applyRender(img, icon, 0.6); // event ingredient icon at counter size
      this.recipeC.add(img);
      this.recipeC.add(text(this, x + 20, L.battle.top + 26, `${Math.min(have, need)}/${need}`, 18, have >= need ? COLORS.gold : COLORS.cream, { ox: 0 }));
    });
  }

  refreshPotHud(load) {
    const c = this.controller;
    if (!c.ladle?.params) return;
    const cap = c.ladle.params.capacity;
    this.capText.setText((LM_EN ? `Ladle load: ${load ?? 0}/${cap}` : `Kepçe yükü: ${load ?? 0}/${cap}`));
    const counts = c.pot.countByType();
    const stars = (counts.yellow_star || 0) + (counts.red_star || 0);
    this.potText.setText((LM_EN ? `Pot: ${c.pot.count} · large ${counts.big}${stars ? ` · ★${stars}` : ''}` : `Tencere: ${c.pot.count} · büyük ${counts.big}${stars ? ` · ★${stars}` : ''}`));
  }

  // ======================================================== enemies
  enemyScale(e) {
    if (ENEMIES[e.type].boss) return 3.4;
    return ENEMIES[e.type].scale ? 3 * ENEMIES[e.type].scale : 3;
  }

  createView(e, fromRight = false) {
    const L = this.L;
    const pos = fieldToScreen(L, e.x, e.y);
    const c = this.add.container(fromRight ? L.W + 60 : pos.x, pos.y).setDepth(15 + e.y * 2);
    const key = ENEMIES[e.type].sprite || e.type;
    const spr = this.add.image(0, 0, this.textures.exists(key) ? key : 'tomato').setScale(this.enemyScale(e));
    // event sprites: on-screen size from the asset manifest (final art can have any resolution)
    if (assetDef(key)) applyRender(spr, key, e.boss && !ENEMIES[key]?.boss ? 3.4 / 3 : 1);
    if (ENEMIES[e.type].tint && ENEMIES[e.type].eventEnemy) spr.setTint(ENEMIES[e.type].tint);
    const bar = this.add.graphics();
    let half = spr.displayHeight / 2;
    const atk = ENEMIES[e.type].attack; // V1.7 special attack class (visual only: logical x/y never change here)
    let lift = null;
    let shadow = null;
    if (atk?.kind === 'flying') {
      // flight height is presentation only; the logical field position stays the container position
      shadow = this.add.ellipse(0, half - 2, spr.displayWidth * 0.62, 9, 0x000000, 0.28);
      lift = this.add.container(0, -FLY_H, [spr]);
      half += FLY_H;
    }
    const status = this.add.container(0, -half - 26);
    c.add(lift ? [shadow, lift, bar, status] : [spr, bar, status]);
    if (atk) {
      const badge = this.add.image(-spr.displayWidth / 2 - 2, (lift ? -FLY_H : 0) + spr.displayHeight / 2 - 6, `ico_${atk.kind}`).setScale(1.5).setAlpha(0.95);
      (lift || c).add(lift ? badge.setPosition(-spr.displayWidth / 2 - 2, spr.displayHeight / 2 - 6) : badge);
    }
    const acc = this.seasonal ? this.holidayAccessory(e, spr) : null; // visual only: HP/speed/hitbox unchanged
    if (acc) {
      c.add(acc);
      // HP bar + status icons move above the hat so they never overlap it
      half = Math.max(half, Math.ceil(-(acc.y - acc.displayHeight * acc.originY)) + 2);
      status.y = -half - 26;
    }
    // Alpha 0.4C: elites/finals reuse the base sprite (bigger) + a short name tag; no new animation
    if (ENEMIES[e.type].elite) c.add(text(this, 0, spr.displayHeight / 2 + 12, ENEMIES[e.type].name, 13, ENEMIES[e.type].miniBoss ? '#ff9a8a' : '#ffd84a'));
    const view = { id: e.id, c, spr, hat: acc, bar, status, half, boss: e.boss, maxHp: e.maxHp, maxShield: e.maxShield, dead: false, lift, shadow, kind: atk?.kind || null };
    this.views.set(e.id, view);
    this.drawBar(view, e.hp, e.shield);
    if (!this.lowMotion) view.bob = this.tweens.add({ targets: acc ? [spr, acc] : spr, y: lift ? '-=6' : '-=3', duration: (lift ? 700 : 500) + (e.id % 5) * 60, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    if (lift && !this.lowMotion && this.textures.exists(`${key}_f2`)) {
      // wing flap: two generated frames, scene clock (pauses with the scene, removed with the view)
      view.flap = this.time.addEvent({ delay: 170 + (e.id % 3) * 20, loop: true, callback: () => spr.active && spr.setTexture(spr.texture.key === key ? `${key}_f2` : key) });
    }
    return view;
  }

  drawBar(view, hp, shield) {
    const w = view.boss ? 96 : 48;
    const y = -view.half - 12;
    const g = view.bar;
    g.clear();
    g.fillStyle(0x15111a, 1);
    g.fillRect(-w / 2 - 2, y - 2, w + 4, 10);
    g.fillStyle(0x4a3a44, 1);
    g.fillRect(-w / 2, y, w, 6);
    const frozen = this.controller?.run?.enemies.find((x) => x.id === view.id)?.frozen;
    g.fillStyle(frozen ? 0x5ab8e8 : 0xe8402e, 1); // frozen enemies show an icy HP bar
    g.fillRect(-w / 2, y, Math.round((w * hp) / view.maxHp), 6);
    g.fillStyle(frozen ? 0xbfeaff : 0xff8a7a, 1);
    g.fillRect(-w / 2, y, Math.round((w * hp) / view.maxHp), 2);
    const maxSh = Math.max(view.maxShield || 0, shield || 0); // guard pulses can add shield to anyone
    if (maxSh > 0) {
      for (let i = 0; i < maxSh; i++) {
        g.fillStyle(i < shield ? 0x8fc6f0 : 0x3b4148, 1);
        g.fillRect(-w / 2 + i * 12, y - 9, 10, 5);
      }
    }
    // Alpha 0.5A: onion shell pips (purple) under the shield row
    const le = this.controller?.run?.enemies.find((x) => x.id === view.id);
    if (le?.maxShell) {
      for (let i = 0; i < le.maxShell; i++) {
        g.fillStyle(i < le.shell ? 0xc98ad8 : 0x3b4148, 1);
        g.fillRect(w / 2 - (i + 1) * 9, y - 9, 7, 5);
      }
    }
  }

  refreshStatuses() {
    const run = this.controller.run;
    for (const e of living(run)) {
      const v = this.views.get(e.id);
      if (!v) continue;
      for (const o of v.status.list) this.tweens.killTweensOf(o); // V1.7 pulsing warning icons
      v.status.removeAll(true);
      const icons = [];
      if (nextSteps(e) >= 2 || (e.type === 'potato_king' && e.hasted)) icons.push(this.add.image(0, 0, 'fast').setScale(2.2));
      if (e.guard) icons.push(this.add.image(0, 0, 'shield').setScale(2));
      if (e.frozen) icons.push(this.add.image(0, 0, 'oil_cold').setScale(2));
      if (e.guardWarn) icons.push(text(this, 0, 0, '!', 22, COLORS.gold));
      const atk = ENEMIES[e.type].attack;
      if (atk && e.atk === 'aim' && !e.frozen) {
        // V1.7 readable warning: class icon + '!' pulsing (static in low-motion mode)
        const warn = this.add.container(0, 0, [this.add.image(-6, 0, `ico_${atk.kind}`).setScale(2.4), text(this, 12, -2, '!', 22, '#ff5a4a')]);
        if (!this.lowMotion) this.tweens.add({ targets: warn, scale: 1.18, duration: 320, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        icons.push(warn);
      } else if (atk && e.atk === 'rest') icons.push(text(this, 0, 0, 'z', 18, '#bfe4fa'));
      if (e.burn > 0) icons.push(text(this, 0, 0, `${T('Y', 'B')}${e.burn}`, 15, '#ffb35a'));
      if (e.poison > 0) icons.push(text(this, 0, 0, `${T('Z', 'P')}${e.poison}`, 15, '#9be07a'));
      icons.forEach((ic, i) => {
        ic.x = (i - (icons.length - 1) / 2) * 24;
        v.status.add(ic);
      });
    }
  }

  syncViewsToLogic() {
    const run = this.controller.run;
    for (const e of run.enemies) {
      const v = this.views.get(e.id);
      if (!v) continue;
      if (e.dead || e.escaped) {
        if (!v.dead) this.removeView(v);
        continue;
      }
      const p = fieldToScreen(this.L, e.x, e.y);
      v.c.x = p.x;
      v.c.y = p.y;
      this.drawBar(v, e.hp, e.shield);
    }
    this.refreshStatuses();
  }

  removeView(v) {
    v.dead = true;
    v.bob?.stop();
    v.flap?.remove();
    for (const o of v.status.list) this.tweens.killTweensOf(o);
    v.c.destroy(true);
    this.views.delete(v.id);
  }

  // ======================================================== event dispatcher
  onEvent(e) {
    switch (e.kind) {
      case 'runStart':
        this.refreshHud();
        break;
      case 'restored':
        for (const en of living(e.run)) this.createView(en);
        this.restoredMsg = e.resume;
        this.renderAmmo((e.run.pendingAmmo || []).map((a) => a.oil));
        this.refreshHud();
        this.refreshStatuses();
        if (e.resume === 'swing') this.flash((LM_EN ? "Resumed from save: wave start" : 'Kayıttan devam: dalga başı'), 1200);
        break;
      case 'phase':
        this.onPhase(e.phase);
        break;
      case 'wavePrep':
        this.playWavePrep(e);
        break;
      case 'checkpoint':
        app.save.activeRun = e.snapshot;
        app.persist();
        break;
      case 'potRefill':
        if (e.add > 0) this.floatText(this.L.W / 2, this.L.pot.y + 20, (LM_EN ? `+${e.add} oil` : `+${e.add} yağ`), '#ffe9a0');
        this.refreshPotHud();
        break;
      case 'swing':
        this.refreshDebug();
        this.refreshPotHud(0);
        this.ammoText.setText('');
        break;
      case 'drop':
        audio.play('drop');
        break;
      case 'snowstorm':
        this.playSnowstorm(e);
        break;
      case 'catch':
        this.playCatch(e);
        if (e.caught.some((b) => b.type === 'bell')) {
          audio.play(audioKey(this, 'winter_audio_bell') || 'coin');
          this.floatText(this.L.W / 2, this.L.railY - 50, LM_EN ? 'Golden Bell!' : 'Altın Çan!', '#ffd84a', 20);
        }
        this.refreshEventHud();
        if (this.tutorial) this.coachStep('ammo');
        break;
      case 'volley':
        this.playVolley(e);
        break;
      case 'enemyAction':
        this.playEnemyAction(e);
        if (this.tutorial) this.coachStep('enemies');
        break;
      case 'contact':
        this.playContact(e);
        break;
      case 'waveCleared':
        if (e.wave === 1 && this.tutorial) {
          app.save.tutorialDone = true;
          app.persist();
        }
        this.flash(e.wave <= this.chapter.waves.length ? (LM_EN ? "Wave cleared!" : 'Dalga temizlendi!') : '', 900);
        if (e.healed > 0) {
          this.floatText(this.chefPos.x, this.chefPos.y - 100, T(`+${fmt(e.healed)} can`, `+${fmt(e.healed)} HP`), '#8be07a', 16);
          this.refreshHud();
        }
        break;
      case 'skillChoice':
        this.showSkillChoice(e);
        break;
      case 'shuffle':
        this.floatText(this.L.W / 2, this.L.pot.y + 20, (LM_EN ? "Pot stirred!" : 'Tencere karıştırıldı!'), '#7fb0ff', 18);
        break;
      case 'skillPicked': {
        this.closeOverlay();
        audio.play('skill');
        this.refreshHud();
        const a = AB18_BY_ID[e.id];
        this.flash(e.tier === 'special' ? `${a.name} — ${T('ÖZEL', 'SPECIAL')}` : `${a.name} ${T('Sv', 'Lv')} ${e.tier}`, 900);
        break;
      }
      case 'skillSkipped':
        this.closeOverlay();
        this.refreshHud();
        this.flash(T('Yıldızlar saklandı', 'Stars kept'), 700);
        break;
      case 'skillRejected':
        if (e.reason === 'funds') this.flash(T('Yıldız yetersiz', 'Not enough stars'), 700);
        break;
      case 'result':
        this.onResult(e);
        break;
      default:
        break;
    }
  }

  onPhase(phase) {
    this.refreshShuffleButton();
    this.refreshEventHud();
    const swing = phase === PHASE.SWING_WAIT;
    this.hint.setAlpha(0);
    if (this.tutorial) this.coachPhase(phase);
    if (swing) audio.play('swing', { volume: 0.25 });
  }

  // ======================================================== Seasonal event (Winter Fest & later seasons)
  // Holiday hat / boss accessory over an existing enemy: anchor = sprite top-centre, per-type x/y/scale in the
  // event config (normalHats / bossAccessories), in native sprite pixels. Purely visual.
  holidayAccessory(e, spr) {
    const cfg = this.eventCfg;
    const def = ENEMIES[e.type];
    if (!cfg || def.eventEnemy) return null;
    const baseType = def.sprite || e.type;
    const a = e.boss ? cfg.bossAccessories?.[baseType] || cfg.bossAccessories?.default : cfg.normalHats?.[baseType] || cfg.normalHats?.default;
    if (!a || !this.textures.exists(a.asset)) return null;
    const px = spr.displayWidth / spr.width; // screen px per native sprite px
    const py = spr.displayHeight / spr.height;
    // 'top' hats sit on the measured head line of the sprite (sunk 3 native px), so they never float above transparent rows
    const y = a.anchor === 'center' ? a.y * px : -spr.displayHeight / 2 + (this.headLine(spr) + 3 + a.y) * py;
    const img = this.add.image(a.x * px, y, a.asset).setOrigin(0.5, a.anchor === 'center' ? 0.5 : 1);
    applyRender(img, a.asset, a.scale || 1);
    return img;
  }
  // first sprite row whose opaque width is >= 45% of the widest row (skips stems/sprouts); cached per frame
  headLine(spr) {
    const fr = spr.frame;
    const key = spr.texture.key + '|' + fr.name;
    this._headLines ||= {};
    if (this._headLines[key] != null) return this._headLines[key];
    let top = 0;
    try {
      const w = fr.cutWidth, h = fr.cutHeight;
      const cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      const g = cv.getContext('2d');
      g.drawImage(fr.source.image, fr.cutX, fr.cutY, w, h, 0, 0, w, h);
      const px = g.getImageData(0, 0, w, h).data;
      const rows = [];
      for (let yy = 0; yy < h; yy++) { let k = 0; for (let x = 0; x < w; x++) if (px[(yy * w + x) * 4 + 3] > 40) k++; rows.push(k); }
      const mx = Math.max(...rows);
      top = Math.max(0, rows.findIndex((k) => k >= 0.45 * mx));
    } catch { top = 0; }
    return (this._headLines[key] = top);
  }

  // lights + decorations: during the event (seasonal look) and/or with the permanent kitchen decor cosmetic
  buildSeasonalKitchen(bg) {
    const L = this.L;
    const decor = kitchenDecor(app.save);
    const theme = this.seasonal ? this.eventCfg?.visualTheme : null;
    if (this.chapter.isEventStage && this.textures.exists('winter_bg_kitchen')) bg.setTexture('winter_bg_kitchen').setTint(0xffffff);
    // V1.4.x regular kitchens are full battle backgrounds (not in event stages, which keep the holiday kitchen)
    if (decor?.fullBackground && !this.chapter.isEventStage && this.textures.exists(decor.assetKey)) bg.setTexture(decor.assetKey).setTint(0xffffff);
    const overlay = theme?.kitchenOverlay || (decor && !decor.fullBackground ? decor.assetKey : null);
    if (overlay && this.textures.exists(overlay)) applyRender(this.add.image(0, L.battle.top, overlay).setOrigin(0).setDepth(3), overlay);
    if (decor && !decor.fullBackground && this.textures.exists(decor.assetKey) && overlay !== decor.assetKey) applyRender(this.add.image(0, L.battle.top, decor.assetKey).setOrigin(0).setDepth(3), decor.assetKey);
    const decos = theme?.decorations || decor?.decorations || [];
    if (decos[0] && this.textures.exists(decos[0])) applyRender(this.add.image(L.W - 34, L.battle.bottom - 6, decos[0]).setOrigin(0.5, 1).setDepth(4), decos[0]);
    if (decos[1] && this.textures.exists(decos[1])) applyRender(this.add.image(L.W - 92, L.battle.bottom - 6, decos[1]).setOrigin(0.5, 1).setDepth(4), decos[1]);
    const music = theme?.music && audioKey(this, theme.music);
    if (music && music !== 'music') audio.setMusicKey?.(music);
  }

  // small snow / confetti burst (kill effect, celebration)
  burst(x, y, n, key) {
    if (!this.textures.exists(key) || this.lowMotion) return;
    for (let i = 0; i < n; i++) {
      const p = this.add.image(x, y, key, 0).setDepth(70);
      applyRender(p, key, 0.8 + (i % 3) * 0.2);
      const ang = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      const d = 30 + Math.random() * 40;
      this.tweens.add({ targets: p, x: x + Math.cos(ang) * d, y: y + Math.sin(ang) * d + 20, alpha: 0, angle: 180, duration: 650 + Math.random() * 300, onComplete: () => p.destroy() });
    }
  }

  // Surprise Box opening hook (final art: winter_fx_gift_burst sprite sheet)
  playGiftOpen(ev) {
    const p = fieldToScreen(this.L, ev.x, ev.y);
    this.playSheet('winter_fx_gift_burst', p.x, p.y);
    if (ev.loot === 'enemy') this.spawnMinionViews(ev, LM_EN ? 'Surprise!' : 'Sürpriz!');
    else this.floatText(p.x, p.y - 40, LM_EN ? '+1 Snowflake (on victory)' : '+1 Kar Tanesi (zaferde)', '#bfeaff', 15);
  }
  playIceBreak(v) {
    audio.play(audioKey(this, 'winter_audio_ice_break') || 'hit');
    this.playSheet('winter_fx_ice_break', v.c.x, v.c.y);
    this.floatText(v.c.x, v.c.y - v.half - 46, LM_EN ? 'Ice shield broken!' : 'Buz kalkanı kırıldı!', '#bfeaff', 15);
  }
  playSheet(key, x, y) {
    if (!this.textures.exists(key)) return;
    const s = this.add.sprite(x, y, key, 0).setDepth(70);
    applyRender(s, key);
    if (this.anims.exists(key)) {
      s.play(key);
      s.once('animationcomplete', () => s.destroy());
    } else this.time.delayedCall(400, () => s.destroy());
  }

  // Golden Bell counter + Snowstorm button (event levels only)
  buildEventHud() {
    if (!this.chapter.bellRate) return;
    const L = this.L;
    const y = L.divider.top + 17;
    this.bellIcon = this.add.image(L.W / 2 - 58, y, tex(this, 'winter_ui_golden_bell', 'coin')).setDepth(31);
    applyRender(this.bellIcon, 'winter_ui_golden_bell', 0.8);
    this.bellText = text(this, L.W / 2 - 40, y, '0/3', 16, '#ffd84a', { ox: 0 }).setDepth(31);
    this.stormBtn = button(this, L.W / 2 + 40, L.battle.bottom - 26, 150, 40, LM_EN ? 'SNOWSTORM' : 'KAR FIRTINASI', () => {
      if (this.overlay || this.pauseOverlay) return;
      this.controller.useSnowstorm();
    }, { size: 14, skin: 'blue', enabled: false }).setDepth(46);
    this.refreshEventHud();
  }
  refreshEventHud() {
    if (!this.bellText) return;
    const c = this.controller;
    const need = c?.bellsNeeded || 3;
    const b = c?.run?.bells || 0;
    this.bellText.setText(b >= need ? (LM_EN ? 'READY!' : 'HAZIR!') : `${b}/${need}`);
    this.stormBtn.setEnabled(!!c?.canSnowstorm());
  }
  playSnowstorm(e) {
    audio.play(audioKey(this, 'winter_audio_snowstorm') || 'shield');
    lifecycle.tap('heavy');
    const L = this.L;
    const flash = this.add.rectangle(0, L.battle.top, L.W, L.battle.h, 0xbfeaff, 0.45).setOrigin(0).setDepth(65);
    this.tweens.add({ targets: flash, alpha: 0, duration: 700, onComplete: () => flash.destroy() });
    for (let i = 0; i < 14; i++) this.burst(40 + Math.random() * (L.W - 80), L.battle.top + 40 + Math.random() * (L.battle.h - 80), 3, 'winter_fx_snowflake');
    for (const id of e.frozen) this.views.get(id)?.spr.setTint(0x9fdcff);
    this.flash(LM_EN ? 'SNOWSTORM! Enemies are frozen for a turn' : 'KAR FIRTINASI! Düşmanlar bir tur donuk', 1200);
    this.refreshEventHud();
  }

  // ======================================================== V1.3 first-run tutorial (coach marks)
  // Short, non-blocking tips that point at the real thing: the pot, the swinging ladle (a tapping hand follows it),
  // the ammo row under the chef, the approaching enemies and the card choice. Each tip shows once per run.
  coachPhase(phase) {
    if (phase === PHASE.SWING_WAIT) {
      const turn = this.controller.run.turn;
      if (turn === 1) this.coachStep('pot');
      else if (turn === 2) this.coachStep('aim');
    } else if (phase === PHASE.CLAW_DROP) this.clearCoach('pot', 'aim');
  }

  coachStep(id) {
    if (this.coachSeen.has(id) || this.ended) return;
    this.coachSeen.add(id);
    const L = this.L;
    const potTop = L.railY - 34;
    const potMidY = (L.railY + L.stove.top) / 2;
    const chefAmmo = { x: this.chefPos.x, y: this.chefPos.y + 50 };
    const T = {
      pot: [LM_EN ? 'This pot is full of oil balls.\nThe ladle swings left and right.' : 'Tencerede yağ topçukları var.\nKepçe sağa sola sallanır.', L.W / 2, potTop - 70, 'down', null, true, true],
      aim: [LM_EN ? 'Tap when the ladle is over a big pile —\nmore balls = more shots!' : 'Kepçe kalabalık topçukların üstündeyken\ndokun: daha çok topçuk = daha çok atış!', L.W / 2, potTop - 70, 'down', null, true, false],
      ammo: [LM_EN ? 'Each caught ball = 1 shot.\nThe chef fires by himself! Gold = big hit.' : 'Yakalanan her topçuk = 1 atış.\nŞef kendisi ateş eder! Altın = güçlü atış.', Math.min(L.W - 170, chefAmmo.x + 170), chefAmmo.y + 92, 'up', chefAmmo, false, false],
      enemies: [LM_EN ? 'Enemies step closer every turn.\nCook them before they reach you!' : 'Düşmanlar her tur bir adım yaklaşır.\nŞefe ulaşmadan pişir!', L.W / 2 + 40, L.battle.bottom - 92, 'up', null, false, false],
    }[id];
    if (!T) return;
    const [msg, x, y, dir, target, hand, ring] = T;
    this.clearCoach();
    const c = this.add.container(0, 0).setDepth(95);
    const tx = text(this, x, y, msg, 17, '#2a1a3e', { stroke: '#ffffff', strokeThickness: 0, lineSpacing: 4, shadow: false });
    const w = tx.width + 34;
    const h = tx.height + 24;
    const g = this.add.graphics();
    g.fillStyle(0x1d1530, 1);
    g.fillRoundedRect(x - w / 2 - 3, y - h / 2 - 3, w + 6, h + 6, 18);
    g.fillStyle(0xfff4dc, 1);
    g.fillRoundedRect(x - w / 2, y - h / 2, w, h, 16);
    const ax = target ? Math.max(x - w / 2 + 24, Math.min(x + w / 2 - 24, target.x)) : x;
    g.fillStyle(0x1d1530, 1);
    if (dir === 'down') g.fillTriangle(ax - 14, y + h / 2, ax + 14, y + h / 2, ax, y + h / 2 + 18);
    else g.fillTriangle(ax - 14, y - h / 2, ax + 14, y - h / 2, ax, y - h / 2 - 18);
    g.fillStyle(0xfff4dc, 1);
    if (dir === 'down') g.fillTriangle(ax - 10, y + h / 2 - 1, ax + 10, y + h / 2 - 1, ax, y + h / 2 + 13);
    else g.fillTriangle(ax - 10, y - h / 2 + 1, ax + 10, y - h / 2 + 1, ax, y - h / 2 - 13);
    c.add([g, tx]);
    if (ring) {
      // pulsing frame around the whole pot area
      const r = this.add.graphics();
      r.lineStyle(5, 0xffd84a, 1);
      r.strokeRoundedRect(L.pot.x - 26, L.railY - 22, L.W - 2 * (L.pot.x - 26), L.stove.top - L.railY + 34, 22);
      c.add(r);
      this.tweens.add({ targets: r, alpha: 0.25, duration: 520, yoyo: true, repeat: -1 });
    }
    if (target) {
      const dot = this.add.circle(target.x, target.y, 26).setStrokeStyle(4, 0xffd84a);
      c.add(dot);
      this.tweens.add({ targets: dot, scale: 1.25, alpha: 0.4, duration: 600, yoyo: true, repeat: -1 });
    }
    if (hand) {
      // a hand that follows the ladle and taps
      this.coachHand = this.add.image(0, 0, 'ic_hand').setScale(4).setDepth(96).setOrigin(0.4, 0);
      const tapTxt = text(this, 0, 0, LM_EN ? 'TAP!' : 'DOKUN!', 22, '#ffd84a');
      tapTxt.setDepth(96);
      this.coachTapTxt = tapTxt;
      this.coachHandT = 0;
    }
    if (!this.lowMotion) this.tweens.add({ targets: c, y: dir === 'down' ? 6 : -6, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.coachUI = c;
    this.coachId = id;
    if (!hand) this.time.delayedCall(id === 'ammo' ? 4200 : 3600, () => this.clearCoach(id));
  }

  clearCoach(...ids) {
    if (ids.length && !ids.includes(this.coachId)) return;
    this.coachUI?.destroy(true);
    this.coachUI = null;
    this.coachHand?.destroy();
    this.coachHand = null;
    this.coachTapTxt?.destroy();
    this.coachTapTxt = null;
    this.coachId = null;
  }

  // keeps the tutorial hand on the swinging ladle (called from update)
  updateCoachHand(delta) {
    if (!this.coachHand) return;
    const pose = this.controller.pot.ladlePose;
    if (!pose) return;
    this.coachHandT += delta;
    const press = Math.abs(Math.sin(this.coachHandT / 260)) * 14;
    const x = this.L.pot.x + pose.x;
    const y = this.L.pot.y + pose.y + 40 + press;
    this.coachHand.setPosition(x, y);
    this.coachTapTxt.setPosition(x + 58, y + 24);
  }

  tryTap() {
    if (this.overlay || this.pauseOverlay) return;
    if (this.controller.tap()) lifecycle.vibrate(20, 90);
  }

  // ======================================================== update loop
  update(time, delta) {
    if (!this.controller) return;
    const t0 = performance.now();
    this.controller.update(delta);
    this.syncBalls();
    this.drawLadle(time);
    this.updateCoachHand(delta);
    // V1.8-D perf probe: live tweens / display objects, frame delta and this scene's own update cost (ms)
    this.perfPeak('tweens', this.tweens.tweens?.length || 0);
    this.perfPeak('objects', this.children.length);
    this.perfPeak('updateMs', +(performance.now() - t0).toFixed(2));
    if (this.controller.phase === 'VOLLEY' || this.controller.phase === 'ENEMY_ACTION') this.perfPeak('frameMs', +delta.toFixed(1));
  }

  syncBalls() {
    const L = this.L;
    const pot = this.controller.pot;
    for (const [id, b] of pot.balls) {
      let s = this.ballSprites.get(id);
      if (!s) {
        s = b.oilType === 'bell' ? applyRender(this.add.image(0, 0, tex(this, 'winter_ui_golden_bell', 'oil_big')).setDepth(10), 'winter_ui_golden_bell') : this.add.image(0, 0, `oil_${b.oilType}`).setScale(3).setDepth(10);
        this.ballSprites.set(id, s);
      }
      s.x = L.pot.x + b.position.x;
      s.y = L.pot.y + b.position.y;
      s.rotation = b.angle;
    }
    for (const [id, s] of this.ballSprites) {
      if (!pot.balls.has(id) && !this.flying.has(id)) {
        s.destroy();
        this.ballSprites.delete(id);
      }
    }
  }

  drawLadle(time) {
    const L = this.L;
    const pot = this.controller.pot;
    const g = this.ladleG;
    this.ladlePal ??= ladlePalette(app.save) || false;
    g.clear();
    const pose = pot.ladlePose;
    if (!pose) return;
    const px = L.pot.x + pose.x;
    const py = L.pot.y + pose.y;
    // wooden handle from the rail down to the hinge
    const pal = this.ladlePal; // ladle skin: colours only, colliders untouched
    g.fillStyle(pal?.handleDark ?? 0x3b2612, 1);
    g.fillRect(px - 7, L.railY - 2, 14, py - L.railY - 4);
    g.fillStyle(pal?.handle ?? 0x9c6438, 1);
    g.fillRect(px - 5, L.railY - 2, 10, py - L.railY - 6);
    g.fillStyle(pal?.handleLight ?? 0xc08a52, 1);
    g.fillRect(px - 5, L.railY - 2, 3, py - L.railY - 6);
    g.fillStyle(0x6b747c, 1);
    g.fillRect(px - 12, L.railY - 9, 24, 12);
    // translucent perforated shell of each half (kevgir), drawn as a fan from the hinge
    for (const side of [-1, 1]) {
      const parts = pot.ladleParts.filter((p) => p.side === side);
      const pts = [{ x: px, y: py }, ...parts.map((p) => ({ x: L.pot.x + p.position.x, y: L.pot.y + p.position.y }))];
      g.fillStyle(0xcfd6dc, 0.22);
      g.fillPoints(pts, true);
      g.fillStyle(0x1a1d22, 0.35);
      for (let i = 2; i < parts.length; i += 2) {
        const q = parts[i].position;
        g.fillRect(L.pot.x + (q.x + pose.x) / 2 - 2, L.pot.y + (q.y + pose.y) / 2 - 2, 4, 4);
      }
    }
    // perforated ladle halves (each segment is a real collider)
    for (const part of pot.ladleParts) {
      const pts = part.vertices.map((v) => ({ x: L.pot.x + v.x, y: L.pot.y + v.y }));
      g.fillStyle(pal?.shellEdge ?? 0x1a1d22, 1);
      g.fillPoints(pts.map((p) => ({ x: p.x + (p.x > px ? 1 : -1), y: p.y + 1 })), true);
      g.fillStyle(pal?.shell ?? 0xb9c2cc, 1);
      g.fillPoints(pts, true);
    }
    pot.ladleParts.forEach((part, i) => {
      if (i % 2) return;
      g.fillStyle(0x3b4148, 1);
      g.fillRect(L.pot.x + part.position.x - 2, L.pot.y + part.position.y - 2, 4, 4);
    });
    g.fillStyle(0xf2c230, 1);
    g.fillCircle(px, py, 7);
    g.fillStyle(0x8a5a10, 1);
    g.fillCircle(px, py, 3);
    // subtle tap cue above the ladle while swinging
    const a = this.hintArrow;
    a.clear();
    if (this.controller.phase === PHASE.SWING_WAIT && !this.overlay && !this.pauseOverlay) {
      const bob = this.lowMotion ? 0 : Math.sin(time / 160) * 3;
      a.fillStyle(0xffd84a, 0.85);
      a.fillTriangle(px - 9, L.railY + 14 + bob, px + 9, L.railY + 14 + bob, px, L.railY + 26 + bob);
    }
  }

  // ======================================================== presentation: wave
  playWavePrep(e) {
    const sp = this.speed;
    this.refreshHud();
    // wave-start equipment shield (apron mastery)
    const fxl = e.startFx || [];
    if (fxl.length) this.time.delayedCall(500 / sp, () => this.floatText(this.chefPos.x, this.chefPos.y - 110, T('+1 kalkan', '+1 shield'), '#8fc6f0', 15));
    if (e.isBoss) {
      audio.play(ENEMIES[this.chapter.boss]?.chapterBoss || ENEMIES[this.chapter.boss]?.boss && !ENEMIES[this.chapter.boss]?.elite ? 'boss_warn' : 'warn');
      this.flash(`${this.chapter.finals?.length > 2 ? (LM_EN ? "TRIPLE FINAL" : 'ÜÇLÜ FİNAL') : this.chapter.finals?.length > 1 ? (LM_EN ? "DOUBLE FINAL" : 'ÇİFT FİNAL') : (LM_EN ? "FINAL" : 'FİNAL')}: ${this.chapter.finalName || ENEMIES[this.chapter.boss].name}`, 1100 / sp);
    } else if (e.wave === 1 && this.chapter.modeIntro) {
      this.flash(`${this.chapter.modeIntro}\n${this.chapter.waves.length} ${LM_EN ? 'waves' : 'dalga'}`, 1600 / sp);
    } else if (e.wave === 1 && this.chapter.identity?.subtitle) {
      // short level intro: title, rule label, recipe target (1.6 s, then the run starts)
      const goal = Object.entries(this.chapter.recipe).map(([k, n]) => `${n} ${RECIPE_LABELS[k]}`).join(' · ');
      const idn = this.chapter.identity;
      const rule = [idn.label, `${this.chapter.waves.length} ${LM_EN ? 'waves' : 'dalga'}`].filter(Boolean).join(' · '); // L31+ have no rule label
      this.flash(`L${this.chapter.level} · ${idn.subtitle}\n${rule}\n${LM_EN ? 'Target' : 'Hedef'}: ${goal}`, 1600 / sp);
    } else {
      this.flash(`${t('ui.wave')} ${e.wave}/${this.chapter.waves.length}${e.formation ? `\n${familyName(e.formation, LM_EN)}` : ''}`, 800 / sp);
    }
    for (const en of e.enemies) {
      const v = this.createView(en, true);
      const p = fieldToScreen(this.L, en.x, en.y);
      this.tweens.add({ targets: v.c, x: p.x, duration: 520 / sp, ease: 'Quad.out' });
    }
    const introMs = e.wave === 1 && this.chapter.identity && !e.isBoss ? 1600 : 760;
    this.time.delayedCall((e.isBoss ? 1100 : introMs) / sp, () => {
      this.refreshStatuses();
      this.controller.ack(e.token);
    });
  }

  // ======================================================== presentation: catch
  playCatch(e) {
    const L = this.L;
    const sp = this.speed;
    this.refreshPotHud(e.load);
    if (e.caught.length) audio.play('catch');
    let bi = 0;
    e.caught.forEach((b, i) => {
      const s = this.ballSprites.get(b.id);
      if (!s) return;
      if (OILS[b.type]?.bonus) {
        // V1.8-A bonus object: flies to its HUD counter (stars) or to the chef (health pack); never fired
        const from = { x: s.x, y: s.y };
        s.destroy();
        this.ballSprites.delete(b.id);
        this.collectFx(b.type, from, bi++);
        return;
      }
      this.flying.add(b.id);
      s.setDepth(55);
      this.tweens.add({
        targets: s,
        x: this.muzzle.x - 30 + (i % 4) * 6,
        y: this.muzzle.y + 10,
        scale: 2,
        duration: 380 / sp,
        delay: i * 40,
        ease: 'Quad.in',
        onComplete: () => {
          s.destroy();
          this.flying.delete(b.id);
          this.ballSprites.delete(b.id);
        },
      });
    });
    if (e.healItems) this.time.delayedCall(300 / sp, () => this.healFx(e.heal));
    const n = (t) => e.caught.filter((b) => b.type === t).length;
    const parts = [];
    if (n('normal')) parts.push(`${n('normal')} ${T('normal', 'normal')}`);
    if (n('big')) parts.push(`${n('big')} ${T('büyük', 'large')}`);
    if (n('bomb')) parts.push(`${n('bomb')} ${T('patlayıcı', 'explosive')}`);
    if (n('cold')) parts.push(`${n('cold')} ${T('buzlu', 'frost')}`);
    const stars = n('yellow_star') + n('red_star');
    if (stars) parts.push(`${stars}★`);
    if (n('health_pickup')) parts.push(`${n('health_pickup')} ${T('can', 'HP')}`);
    if (e.caught.length === 0) {
      this.floatText(L.W / 2, L.railY - 26, (LM_EN ? "Empty ladle! Safety drop +1" : 'Boş kepçe! Güvence damlası +1'), '#ffb35a');
    } else {
      this.floatText(L.W / 2, L.railY - 26, `${parts.join(' + ')}  (${T('yük', 'load')} ${e.load}/${e.capacity})`, '#fff4dc');
    }
    if (e.converted?.length) this.time.delayedCall(250 / sp, () => this.floatText(this.chefPos.x + 40, this.chefPos.y - 110, T(`Geniş Kepçe: ${e.converted.length} yağ dönüştü!`, `Claw Size: ${e.converted.length} oil transformed!`), '#d6a2ff', 15));
    if (e.copies?.length) this.time.delayedCall(450 / sp, () => this.floatText(this.chefPos.x + 40, this.chefPos.y - 130, T(`Çifte Güç: +${e.copies.length} kopya`, `Power Duo: +${e.copies.length} copy`), '#d6a2ff', 15));
    if (e.spilled.length) this.floatText(L.W / 2, L.railY - 2, (LM_EN ? `Capacity full: ${e.spilled.length} balls spilled back` : `Kapasite doldu: ${e.spilled.length} topçuk geri döküldü`), '#ffb35a');
    this.renderAmmo(e.ammo || []);
  }

  // V1.8-B Geri Dönüşüm: small HUD counter of recycled ammo waiting for the next volley
  refreshRecycle(n = (this.controller?.run?.pendingAmmo || []).filter((a) => a.recycled).length) {
    if (!this.recycleText) return;
    this.recycleText.setText(n > 0 ? T(`Geri dönüşüm +${n}`, `Recycled +${n}`) : '');
  }

  renderAmmo(list) {
    this.refreshRecycle();
    const row = this.ammoRow;
    if (!row) return;
    row.removeAll(true);
    const MAX = 6;
    const shown = list.slice(0, MAX);
    const extra = list.length - shown.length;
    const gap = 15;
    const w = (shown.length - 1) * gap + (extra > 0 ? 26 : 0);
    shown.forEach((oil, i) => row.add(this.add.image(-w / 2 + i * gap, 0, `oil_${oil}`).setScale(oil === 'big' || oil === 'bomb' ? 1.5 : 1.3)));
    if (extra > 0) row.add(text(this, -w / 2 + (shown.length - 1) * gap + 22, 0, `+${extra}`, 14, COLORS.gold));
  }

  // ======================================================== presentation: volley
  playVolley(e) {
    this.dsShown = false;
    const sp = this.speed;
    // V1.8-D tempo: a very dense volley (many hops / shards / blasts) compresses its gaps, and each root shot's
    // bounce chain runs on its own clock (chains of different shots overlap). Every event is still shown.
    const nAnim = e.events.filter((x) => x.type === 'shot' || x.type === 'multishot' || x.type === 'bounce' || x.type === 'area' || (x.type === 'fragment' && x.idx === 1)).length;
    const dense = Math.min(1, Math.max(0.3, 36 / Math.max(1, nAnim)));
    const shotGap = (150 * dense) / sp;
    const travel = (230 * Math.max(0.6, dense)) / sp;
    const hopDur = Math.max(0.55, dense) / sp;
    const rootLand = new Map();
    let t = 0;
    let lastLand = 0;
    let fragKey = null;
    // V1.8-C: fragment damage texts grouped per burst and target (one "-x ×n" instead of n overlapping numbers)
    const fragGroup = new Map();
    for (const ev of e.events) {
      if (ev.type !== 'fragment' || ev.miss || ev.targetId == null) continue;
      const g = `${ev.parentId}:${ev.targetId}`;
      const cur = fragGroup.get(g) || { dmg: 0, n: 0, first: ev };
      cur.dmg += ev.damage;
      cur.n++;
      fragGroup.set(g, cur);
    }
    let fragAt = 0;
    let areaKey = null;
    let areaAt = 0;
    this.volleyArcs = 0;
    const ammo = [...(e.ammoBefore || [])];
    this.renderAmmo(ammo);
    if (ammo.length && e.ammoBefore.length > 0 && this.controller.lastCatch?.load === 0 && !this.controller.lastCatch.caught.length) {
      this.flash((LM_EN ? "Firing remaining oil" : 'Kalan yağ ateşleniyor'), 700 / sp); // wave-start volley of leftover ammo
    }
    for (const ev of e.events) {
      if (ev.type === 'shot') {
        const at = t;
        this.time.delayedCall(at, () => {
          if (ev.source === 'pot') {
            ammo.shift(); // one real ball used per real shot
            this.renderAmmo(ammo);
          }
          this.fireShot(ev, travel);
        });
        lastLand = Math.max(lastLand, at + travel);
        rootLand.set(ev.rootShotId ?? ev.shotId, at + travel);
        t += shotGap;
      } else if (ev.type === 'multishot') {
        // V1.8-B Çoklu Atış: a visible extra projectile from the muzzle (no ammo used)
        const at = t;
        this.time.delayedCall(at, () => this.fireShot({ ...ev, bonusParts: [], extra: true }, travel * 0.9));
        lastLand = Math.max(lastLand, at + travel * 0.9);
        if (ev.rootShotId != null) rootLand.set(ev.rootShotId, Math.max(rootLand.get(ev.rootShotId) || 0, at + travel * 0.9));
        t += shotGap * 0.55;
      } else if (ev.type === 'bounce' || ev.type === 'fragment') {
        // V1.8-B Sekme / Bölünme: a real projectile from the previous hit point (fragments of one burst fly together)
        const dur = (ev.type === 'bounce' ? 190 : 170) * hopDur;
        const key = `${ev.type}:${ev.parentId}`;
        const prev = ev.rootShotId != null && rootLand.has(ev.rootShotId) ? rootLand.get(ev.rootShotId) : lastLand;
        const at = ev.type === 'fragment' && fragKey === key ? fragAt : Math.max(dense < 1 ? 0 : t, prev);
        if (ev.type === 'fragment') {
          fragKey = key;
          fragAt = at;
        } else fragKey = null;
        this.time.delayedCall(at, () => this.fieldShot(ev, dur, fragGroup));
        lastLand = Math.max(lastLand, at + dur);
        if (ev.rootShotId != null) rootLand.set(ev.rootShotId, Math.max(rootLand.get(ev.rootShotId) || 0, at + dur));
        if (dense === 1) t = Math.max(t, at + (ev.type === 'fragment' ? 0 : 50 / sp));
      } else if (ev.type === 'kill') {
        this.time.delayedCall(lastLand + 20, () => this.killView(ev));
      } else if (ev.type === 'area') {
        // V1.8-D: every enemy hit by the same blast / splash reacts at the same moment
        const key = `${ev.source}:${ev.fromId}:${ev.fromX}:${ev.fromY}`;
        const at = areaKey === key ? areaAt : Math.max(t, lastLand + 30);
        areaKey = key;
        areaAt = at;
        this.time.delayedCall(at, () => this.areaFx(ev, 160 / sp));
        lastLand = Math.max(lastLand, at + 160 / sp);
        t = Math.max(t, at + 60 / sp);
      } else if (ev.type === 'knockback' || ev.type === 'freeze' || ev.type === 'freezeResisted' || ev.type === 'explosion' || ev.type === 'splash' || ev.type === 'heal' || ev.type === 'capReached' || ev.type === 'status' || FX18.has(ev.type)) {
        this.time.delayedCall(lastLand + 10, () => this.effectFx(ev));
      } else if (ev.type === 'bonusReady') {
        this.time.delayedCall(lastLand + 60, () => this.floatText(this.chefPos.x + 40, this.chefPos.y - 90, BONUS_LABEL[ev.source] || (LM_EN ? "+1 oil" : '+1 yağ'), '#8be07a'));
      } else if (ev.type === 'split') {
        this.time.delayedCall(lastLand + 40, () => this.spawnMinionViews(ev, (LM_EN ? "Split!" : 'Bölündü!')));
      } else if (ev.type === 'giftOpen') {
        this.time.delayedCall(lastLand + 40, () => this.playGiftOpen(ev));
      } else if (ev.type === 'fizzle') {
        // queue closes safely: no living target
      }
    }
    this.perfPeak('volleyMs', Math.round(Math.max(t, lastLand) + 420 / sp));
    this.perfPeak('volleyEvents', e.events.length);
    this.time.delayedCall(Math.max(t, lastLand) + 420 / sp, () => {
      this.ammoText.setText('');
      this.renderAmmo(e.ammoAfter || []);
      this.syncViewsToLogic();
      this.controller.ack(e.token);
    });
  }

  fireShot(ev, travel) {
    const v = this.views.get(ev.targetId);
    const start = { x: this.muzzle.x, y: this.muzzle.y };
    // recoil (transform only)
    if (!this.lowMotion) this.tweens.add({ targets: [this.chef, ...this.chefCos], x: '-=5', duration: 50, yoyo: true });
    audio.play('shoot', { detune: ev.oil === 'big' ? -400 : 0 });
    lifecycle.tap(ev.crit || ev.oil === 'big' ? 'medium' : 'light'); // V1.2: a haptic tick on every shot
    const sigFx = activeSignature(app.save, (k) => this.textures.exists(k)); // costume signature shot (visual only)
    if (ev.extra) {
      // V1.8-D Çoklu Atış: each extra leaves the muzzle a little apart, with a small flash, so the shots separate
      start.y += (ev.extra % 2 ? -1 : 1) * 8 * Math.ceil(ev.extra / 2);
      if (!this.lowMotion) this.ringFx(this.muzzle.x, this.muzzle.y, 0x9fe6ff, 22, 150 / this.speed);
    }
    const proj = this.fxImage(start.x, start.y, projectileKey(app.save, ev.oil, (k) => this.textures.exists(k))).setScale(ev.extra ? 1.6 : ev.oil === 'big' ? 2.6 : 2.2).setDepth(50);
    if (ev.copy) proj.setTint(0xe0c0ff); // Çifte Güç copy
    if (ev.extra) proj.setTint(0x9fe6ff); // V1.8-B Çoklu Atış extra
    if (ev.recycled) proj.setTint(0x9be07a); // V1.8-B Geri Dönüşüm ammo
    if (sigFx) proj.setDisplaySize(ev.oil === 'big' ? 29 : 24, ev.oil === 'big' ? 29 : 24);
    let trailStep = 0;
    if (ev.isBonus) proj.setTint(0xb8ffb0);
    const end = v ? { x: v.c.x, y: v.c.y } : { x: this.L.W - 40, y: start.y };
    const ctrl = { x: (start.x + end.x) / 2, y: Math.min(start.y, end.y) - (ev.extra ? 30 + 25 * (ev.extra % 2) : 60) };
    const o = { t: 0 };
    this.tweens.add({
      targets: o,
      t: 1,
      duration: travel,
      onUpdate: () => {
        const k = o.t;
        proj.x = (1 - k) * (1 - k) * start.x + 2 * (1 - k) * k * ctrl.x + k * k * end.x;
        proj.y = (1 - k) * (1 - k) * start.y + 2 * (1 - k) * k * ctrl.y + k * k * end.y;
        if (sigFx && !this.lowMotion) {
          if (sigFx.spin) proj.rotation = k * Math.PI * 3;
          else if (sigFx.key === 'regular_signature_astronaut' || sigFx.key === 'regular_signature_robot') {
            // face along the curve (derivative of the quadratic Bézier)
            proj.rotation = Math.atan2(2 * (1 - k) * (ctrl.y - start.y) + 2 * k * (end.y - ctrl.y), 2 * (1 - k) * (ctrl.x - start.x) + 2 * k * (end.x - ctrl.x));
          }
          if (k >= trailStep * 0.22 && trailStep < 5) {
            signatureTrail(this, proj.x, proj.y, sigFx);
            trailStep++;
          }
        }
      },
      onComplete: () => {
        this.freeFx(proj);
        signatureImpact(this, end.x, end.y, sigFx, ev.oil === 'big');
        audio.play('hit');
        const tv = this.views.get(ev.targetId);
        if (tv && !tv.dead) {
          this.drawBar(tv, ev.hp, ev.shield);
          tv.spr.setTintFill(0xffffff);
          this.time.delayedCall(70, () => tv.spr.active && tv.spr.clearTint());
          if (ev.shieldBroken) this.floatText(tv.c.x, tv.c.y - tv.half - 30, (LM_EN ? "Shield broken!" : 'Kalkan kırıldı!'), '#8fc6f0');
          if (ev.shieldBroken && ENEMIES[this.controller.run.enemies.find((x) => x.id === ev.targetId)?.type]?.iceShield) this.playIceBreak(tv);
          if (ev.guarded) this.floatText(tv.c.x, tv.c.y - tv.half - 44, (LM_EN ? "Guarded -1" : 'Savundu -1'), '#8fc6f0');
          if (ev.cracked) this.floatText(tv.c.x, tv.c.y - tv.half - 44, (LM_EN ? "Shell cracked! Will speed up" : 'Kabuk çatladı! Hızlanacak'), '#e8b8f0', 15);
          if (ev.halfShield) this.floatText(tv.c.x, tv.c.y - tv.half - 56, (LM_EN ? `Shield +${ev.halfShield}` : `Kalkan +${ev.halfShield}`), '#8fc6f0', 15);
        }
        const label = ev.shieldDmg && !ev.hpDmg ? (LM_EN ? `-${fmt(ev.shieldDmg)} shield` : `-${fmt(ev.shieldDmg)} kalkan`) : ev.shellDmg && !ev.hpDmg ? (LM_EN ? `-${fmt(ev.shellDmg)} shell` : `-${fmt(ev.shellDmg)} kabuk`) : `-${fmt(ev.damage)}`;
        if (ev.execution) {
          // V1.8-B İnfaz: distinct text, red flash, heavy tick
          this.floatText(end.x + 10, end.y - 44, (LM_EN ? `EXECUTE ×10 ${label}` : `İNFAZ ×10 ${label}`), '#ff4a4a', 30);
          if (tv && !tv.dead) {
            tv.spr.setTintFill(0xff3030);
            if (!this.lowMotion) this.shake(tv.c, 7); // the target only — no screen shake
            this.ringFx(tv.c.x, tv.c.y, 0xff3030, 46, 240 / this.speed);
          }
          audio.play('execute', { volume: 0.9 });
          lifecycle.tap('heavy'); // follows the vibration setting
        } else if (ev.crit) {
          // critical: bigger number + short flash on the target
          this.floatText(end.x + 10, end.y - 38, (LM_EN ? `CRITICAL ${label}` : `KRİTİK ${label}`), '#ffef5a', 26);
          if (tv && !tv.dead) tv.spr.setTintFill(0xffef5a);
        } else {
          this.floatText(end.x + 10, end.y - 20, label, ev.mods?.includes('frostbite') ? '#9fdcff' : ev.extra ? '#bfefff' : ev.bonusParts?.length ? '#ffd84a' : '#ffffff', ev.extra ? 15 : 20);
        }
      },
    });
  }

  // V1.8-B: a projectile between two field points (bounce hop, split fragment). Misses fly to their end point.
  fieldShot(ev, dur, fragGroup = null) {
    const L = this.L;
    const from = fieldToScreen(L, ev.fromX, ev.fromY);
    const v = ev.targetId != null ? this.views.get(ev.targetId) : null;
    const to = v && !ev.miss ? { x: v.c.x, y: v.c.y } : fieldToScreen(L, ev.toX, ev.toY);
    const bounce = ev.type === 'bounce';
    const p = bounce
      ? this.fxImage(from.x, from.y, `oil_${ev.oil || 'normal'}`).setScale(1.5).setDepth(51).setTint(0x7fd0ff)
      : this.fxImage(from.x, from.y, 'spark').setScale(2).setDepth(51).setTint(ev.homing ? 0xffb0ff : 0xffe08a);
    // V1.8-D: homing fragments (Split Special) curve sideways into their target; plain fragments fly straight out
    const side = ev.homing ? ((ev.idx || 1) % 2 ? 1 : -1) * 34 : 0;
    const ctrl = { x: (from.x + to.x) / 2 + side * 0.4, y: Math.min(from.y, to.y) - (bounce ? 40 : 10) + side };
    const backLine = bounce && this.controller?.run?.enemies.find((x) => x.id === ev.targetId)?.line === 'back';
    this.volleyArcs = (this.volleyArcs || 0) + (bounce ? 1 : 0);
    if (bounce && !this.lowMotion && this.volleyArcs <= 10) {
      // V1.8-C: a faint arc shows where the bounce goes (from the previous hit to the next target)
      const tr = this.add.graphics().setDepth(50);
      tr.lineStyle(backLine ? 3 : 2, backLine ? 0xffd36a : 0x7fd0ff, backLine ? 0.7 : 0.45);
      const curve = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(from.x, from.y), new Phaser.Math.Vector2(ctrl.x, ctrl.y), new Phaser.Math.Vector2(to.x, to.y));
      curve.draw(tr, 16);
      this.tweens.add({ targets: tr, alpha: 0, duration: dur + 260, onComplete: () => tr.destroy() });
    }
    const o = { t: 0 };
    this.tweens.add({
      targets: o,
      t: 1,
      duration: dur,
      onUpdate: () => {
        const k = o.t;
        p.x = (1 - k) * (1 - k) * from.x + 2 * (1 - k) * k * ctrl.x + k * k * to.x;
        p.y = (1 - k) * (1 - k) * from.y + 2 * (1 - k) * k * ctrl.y + k * k * to.y;
      },
      onComplete: () => {
        if (ev.miss) {
          this.tweens.add({ targets: p, alpha: 0, scale: 0.5, duration: 120 / this.speed, onComplete: () => this.freeFx(p) });
          return;
        }
        this.freeFx(p);
        const tv = this.views.get(ev.targetId);
        if (tv && !tv.dead) {
          this.drawBar(tv, ev.hp, ev.shield);
          tv.spr.setTintFill(bounce ? 0x7fd0ff : 0xffe08a);
          this.time.delayedCall(60, () => tv.spr.active && tv.spr.clearTint());
        }
        if (bounce) {
          audio.play('hit', { volume: 0.5, detune: 300 + 80 * Math.min(4, ev.hop || 1) });
          if (!this.lowMotion && this.volleyArcs <= 10) this.ringFx(to.x, to.y, backLine ? 0xffd36a : 0x7fd0ff, backLine ? 30 : 22, 180 / this.speed);
        }
        const col = ev.mods?.includes('frostbite') ? '#9fdcff' : bounce ? '#7fd0ff' : '#ffe08a';
        if (bounce) this.floatText(to.x + 8, to.y - 30, `-${fmt(ev.damage)} ${T('Sekme', 'Bounce')}${ev.hop > 1 ? ` ${ev.hop}` : ''}`, backLine ? '#ffd36a' : col, 15);
        else {
          const g = fragGroup?.get(`${ev.parentId}:${ev.targetId}`);
          if (!g) this.floatText(to.x + 14, to.y - 12, `-${fmt(ev.damage)}`, col, 12);
          else if (g.first === ev) this.floatText(to.x + 14, to.y - 12, `-${fmt(q(g.dmg))}${g.n > 1 ? ` ×${g.n}` : ''}`, col, 13);
        }
      },
    });
  }

  // V1.8-B: a small expanding ring (frost burst, spikes …)
  ringFx(x, y, color, radius, dur) {
    const ring = this.add.circle(x, y, 8).setStrokeStyle(3, color).setDepth(53);
    this.tweens.add({ targets: ring, radius, alpha: 0, duration: dur, onUpdate: () => ring.setRadius(ring.radius), onComplete: () => ring.destroy() });
  }

  // V1: split / summon minions appear from their source (short scale-in, no new animation set)
  spawnMinionViews(ev, label) {
    const sp = this.speed;
    const src = this.views.get(ev.id);
    for (const m of ev.minions) {
      if (this.views.has(m.id)) continue;
      const mv = this.createView(m);
      const p = { x: mv.c.x, y: mv.c.y };
      if (src) mv.c.setPosition(src.c.x, src.c.y);
      mv.c.setScale(0.2);
      this.tweens.add({ targets: mv.c, x: p.x, y: p.y, scale: 1, duration: 360 / sp, ease: 'Back.out' });
    }
    if (label && ev.minions.length) this.floatText(src ? src.c.x : 300, src ? src.c.y - 40 : 200, label, '#ffd84a', 15);
  }

  // Short, readable hit effects (no new character animation).
  effectFx(ev) {
    const sp = this.speed;
    const v = ev.id != null ? this.views.get(ev.id) : null;
    if (ev.type === 'knockback' && v && !v.dead) {
      // pushed back by the hit (not the enemy's own move)
      this.tweens.add({ targets: v.c, x: fieldToScreen(this.L, ev.toX, 0).x, duration: 160 / sp, ease: 'Quad.out' });
      this.floatText(v.c.x, v.c.y - v.half - 30, (LM_EN ? "Knockback!" : 'Püskürtme!'), '#ffffff', 15);
      if (ev.cancelled) this.time.delayedCall(260 / sp, () => v.c.active && this.floatText(v.c.x, v.c.y - v.half - 52, T('Hazırlık bozuldu!', 'Attack cancelled!'), '#bfe4fa', 14));
    } else if (ev.type === 'freeze' && v && !v.dead) {
      v.spr.setTint(0x9fdcff);
      this.floatText(v.c.x, v.c.y - v.half - 30, (LM_EN ? "Frozen: skips next move" : 'Dondu: sonraki adım yok'), '#9fdcff', 14);
      this.refreshStatuses();
    } else if (ev.type === 'freezeResisted' && v) {
      this.floatText(v.c.x, v.c.y - v.half - 30, (LM_EN ? "Boss resisted freezing" : 'Boss donmaya direndi'), '#9fdcff', 13);
    } else if (ev.type === 'explosion') {
      const p = fieldToScreen(this.L, ev.x, ev.y);
      const col = ev.source === 'bomb' ? 0xb45aff : 0xffa81f;
      if (!this.lowMotion) {
        const flash = this.add.circle(p.x, p.y, ev.source === 'bomb' ? 60 : 44, col, 0.35).setDepth(52);
        this.tweens.add({ targets: flash, alpha: 0, scale: 1.25, duration: 200 / sp, onComplete: () => flash.destroy() });
      }
      const ring = this.add.circle(p.x, p.y, 10).setStrokeStyle(4, col).setDepth(53);
      this.tweens.add({ targets: ring, radius: ev.source === 'bomb' ? 96 : 70, alpha: 0, duration: 260 / sp, onUpdate: () => ring.setRadius(ring.radius), onComplete: () => ring.destroy() });
      audio.play('sizzle', { volume: 0.5 });
    } else if (ev.type === 'splash') {
      const p = fieldToScreen(this.L, ev.x, ev.y);
      const ring = this.add.circle(p.x, p.y, 8).setStrokeStyle(3, 0xff7a3a).setDepth(53);
      this.tweens.add({ targets: ring, radius: 56, alpha: 0, duration: 220 / sp, onUpdate: () => ring.setRadius(ring.radius), onComplete: () => ring.destroy() });
    } else if (ev.type === 'heal' && ev.amount > 0) {
      const src = HEAL_LABEL[ev.source || 'tasty_heal'] || '';
      this.floatText(this.chefPos.x, this.chefPos.y - 100, (LM_EN ? `+${fmt(ev.amount)} HP (${src})` : `+${fmt(ev.amount)} can (${src})`), '#8be07a', 16);
      this.refreshHud();
    } else if (ev.type === 'status' && v && !v.dead) {
      // V1.5 Phase 04 element statuses: short tint + label (no new animation)
      const burn = ev.status === 'burn';
      v.spr.setTint(burn ? 0xff9a4a : 0x9be07a);
      this.time.delayedCall(220, () => v.spr.active && !this.controller.run.enemies.find((x) => x.id === ev.id)?.frozen && v.spr.clearTint());
      this.floatText(v.c.x, v.c.y - v.half - 30, burn ? T(`Yanıyor (${ev.turns})`, `Burning (${ev.turns})`) : T(`Zehir x${ev.stacks}`, `Poison x${ev.stacks}`), burn ? '#ffb35a' : '#9be07a', 14);
      this.refreshStatuses();
    } else if (ev.type === 'frostburst') {
      const p = fieldToScreen(this.L, ev.x, ev.y);
      this.ringFx(p.x, p.y, 0x9fdcff, 80, 260 / sp);
      this.floatText(p.x, p.y - 50, T('Buz Patlaması!', 'Frost Burst!'), '#9fdcff', 15);
      audio.play('sizzle', { volume: 0.4, detune: 500 });
    } else if (ev.type === 'lava' && v && !v.dead) {
      this.drawBar(v, ev.hp, ev.shield);
      v.spr.setTintFill(0xff7a2a);
      this.time.delayedCall(90, () => v.spr.active && v.spr.clearTint());
      const flame = this.add.image(v.c.x, v.c.y + v.half - 6, 'spark').setScale(2.4).setTint(0xff6a1a).setDepth(52);
      this.tweens.add({ targets: flame, y: flame.y - 26, alpha: 0, duration: 380 / sp, onComplete: () => flame.destroy() });
      this.floatText(v.c.x + 12, v.c.y - v.half - 18, `-${fmt(ev.damage)} ${T('Lav', 'Lava')}`, '#ff8a3a', 14);
    } else if (ev.type === 'lifesteal') {
      // V1.8-D: heals of one volley are summed into one label (the HUD shows every heal at once)
      const g = (this.lsGroup ||= { amount: 0, n: 0, timer: null });
      g.amount = q(g.amount + ev.amount);
      g.n++;
      if (!g.timer) {
        g.timer = this.time.delayedCall(160 / sp, () => {
          this.floatText(this.chefPos.x - 10, this.chefPos.y - 112, T(`+${fmt(g.amount)} can (Can Çalma${g.n > 1 ? ` ×${g.n}` : ''})`, `+${fmt(g.amount)} HP (Lifesteal${g.n > 1 ? ` ×${g.n}` : ''})`), '#8be07a', 15);
          if (!this.lowMotion) this.ringFx(this.chefPos.x, this.chefPos.y, 0x8be07a, 40, 220 / sp);
          this.lsGroup = null;
        });
      }
      this.chef.setTintFill(0x8be07a);
      this.time.delayedCall(80, () => this.chef.active && this.chef.clearTint());
      this.refreshHud();
    } else if (ev.type === 'recycle') {
      // ammo visibly comes back from the kill to the chef's ammo row (fired in the NEXT volley)
      const from = fieldToScreen(this.L, ev.x, ev.y);
      ev.oils.slice(0, 4).forEach((oil, i) => {
        const b = this.fxImage(from.x, from.y, `oil_${oil}`).setScale(1.4).setTint(0x9be07a).setDepth(52);
        this.tweens.add({ targets: b, x: this.ammoRow.x + (i - (Math.min(4, ev.oils.length) - 1) / 2) * 12, y: this.ammoRow.y, duration: 420 / sp, delay: (i * 50) / sp, ease: 'Quad.in', onComplete: () => this.freeFx(b) });
      });
      this.floatText(from.x, from.y - 36, T(`+${ev.oils.length} yağ (Geri Dönüşüm)`, `+${ev.oils.length} oil (Recycling)`), '#9be07a', 13);
      this.time.delayedCall(440 / sp, () => this.refreshRecycle(ev.pending));
    } else if (ev.type === 'knockResisted' && v) {
      this.floatText(v.c.x, v.c.y - v.half - 30, T('Boss itmeye direndi', 'Boss resisted the push'), '#d8c9b0', 13);
    } else if (ev.type === 'lsRevive') {
      this.floatText(this.chefPos.x, this.chefPos.y - 130, T('CAN ÇALMA: DİRİLDİ!', 'LIFESTEAL: REVIVED!'), '#8be07a', 22);
      this.ringFx(this.chefPos.x, this.chefPos.y, 0x8be07a, 90, 420 / sp);
      this.refreshHud();
    } else if (ev.type === 'spikeThrow') {
      const to = this.views.get(ev.targetId);
      if (to && !to.dead) {
        const sp2 = this.add.image(this.chefPos.x, this.chefPos.y, 'spark').setScale(2).setTint(0xc8c8d8).setDepth(52);
        this.tweens.add({ targets: sp2, x: to.c.x, y: to.c.y, duration: 200 / sp, onComplete: () => sp2.destroy() });
      }
    } else if ((ev.type === 'spike' || ev.type === 'reflect') && v && !v.dead) {
      this.drawBar(v, ev.hp, ev.shield);
      v.spr.setTintFill(0xffffff);
      this.time.delayedCall(70, () => v.spr.active && v.spr.clearTint());
      this.floatText(v.c.x, v.c.y - 30, ev.type === 'spike' ? T(`-${fmt(ev.damage)} Diken`, `-${fmt(ev.damage)} Spikes`) : T(`-${fmt(ev.damage)} Yansıtma`, `-${fmt(ev.damage)} Reflect`), '#ffd84a', 15);
    } else if (ev.type === 'recycleCap' && this.debugText) {
      this.floatText(this.L.W / 2, this.L.battle.top + 100, `recycle cap: ${ev.dropped}`, '#9ef0ff', 12);
    } else if (ev.type === 'capReached' && this.debugText) {
      this.floatText(this.L.W / 2, this.L.battle.top + 80, (LM_EN ? `secondary event limit: ${ev.dropped}` : `ikincil olay sınırı: ${ev.dropped}`), '#9ef0ff', 12);
    }
  }

  areaFx(ev, dur) {
    const L = this.L;
    const from = fieldToScreen(L, ev.fromX, ev.fromY);
    const v = this.views.get(ev.targetId);
    const to = v ? { x: v.c.x, y: v.c.y } : from;
    const s = this.fxImage(from.x, from.y, 'spark').setScale(3).setDepth(52);
    audio.play('sizzle', { volume: 0.4 });
    this.tweens.add({
      targets: s,
      x: to.x,
      y: to.y,
      duration: dur,
      onComplete: () => {
        this.freeFx(s);
        if (v && !v.dead) {
          this.drawBar(v, ev.hp, ev.shield);
          v.spr.setTintFill(0xffd84a);
          this.time.delayedCall(70, () => v.spr.active && v.spr.clearTint());
        }
        this.floatText(to.x, to.y - 24, `-${fmt(ev.damage)} ${ev.drill ? (LM_EN ? "Pierced through" : 'Delip geçti') : SOURCE_LABEL[ev.source] || ''}`, '#ffd84a', 15);
      },
    });
  }

  killView(ev) {
    lifecycle.tap(ENEMIES[ev.enemyType]?.boss ? 'heavy' : 'medium');
    const v = this.views.get(ev.id);
    if (this.seasonal && v && !v.dead) this.burst(v.c.x, v.c.y, ENEMIES[ev.enemyType]?.boss ? 18 : 6, ENEMIES[ev.enemyType]?.boss ? 'winter_fx_confetti' : 'winter_fx_snowflake');
    this.refreshRecipe(ev.recipe);
    if (!v || v.dead) return;
    v.dead = true;
    v.bob?.stop();
    v.flap?.remove();
    v.shadow?.destroy();
    v.bar.clear();
    for (const o of v.status.list) this.tweens.killTweensOf(o);
    v.status.removeAll(true);
    const sp = this.speed;
    const start = { x: v.c.x, y: v.c.y };
    const end = { x: this.panPos.x + 8, y: this.panPos.y - 6 };
    const ctrl = { x: (start.x + end.x) / 2, y: Math.min(start.y, end.y) - 120 };
    const o = { t: 0 };
    v.c.setDepth(54);
    this.tweens.add({
      targets: o,
      t: 1,
      duration: 480 / sp,
      ease: 'Quad.in',
      onUpdate: () => {
        const k = o.t;
        v.c.x = (1 - k) * (1 - k) * start.x + 2 * (1 - k) * k * ctrl.x + k * k * end.x;
        v.c.y = (1 - k) * (1 - k) * start.y + 2 * (1 - k) * k * ctrl.y + k * k * end.y;
        v.c.rotation = k * 4;
        v.c.setScale(1 - k * 0.55);
      },
      onComplete: () => {
        audio.play('sizzle');
        const s = this.add.image(end.x, end.y - 6, 'spark').setScale(3).setDepth(55);
        this.tweens.add({ targets: s, alpha: 0, y: s.y - 20, duration: 300, onComplete: () => s.destroy() });
        if (ev.counted) this.floatText(end.x + 20, end.y - 30, `+1 ${RECIPE_LABELS[ev.recipeKey]}`, '#8be07a', 15);
        if (this.tutorial && !this.tutKillShown) {
          this.tutKillShown = true;
          this.flash((LM_EN ? "Cooked veggie fell into pan → recipe +1" : 'Pişen sebze tavaya düştü → tarif +1'), 1600);
        }
        this.views.delete(v.id);
        v.c.destroy(true);
      },
    });
  }

  // ======================================================== presentation: enemy action & contact
  playEnemyAction(e) {
    const sp = this.speed;
    let dur = 360 / sp;
    let tick = 0; // V1.5 Phase 04: burn / poison ticks play first, one after another
    for (const ev of e.events) {
      const v = this.views.get(ev.id);
      if (ev.type === 'area') {
        const at = tick;
        this.time.delayedCall(at, () => this.areaFx(ev, 140 / sp));
        tick += 150 / sp;
        dur = Math.max(dur, tick + 160 / sp);
        continue;
      }
      if (ev.type === 'kill') {
        const at = tick + (ev.cause === 'lava' ? 300 / sp : 0);
        this.time.delayedCall(at + 150 / sp, () => this.killView(ev));
        dur = Math.max(dur, at + 420 / sp);
        continue;
      }
      if (ev.type === 'heal' || ev.type === 'explosion' || ev.type === 'freeze' || ev.type === 'capReached') {
        this.time.delayedCall(tick, () => this.effectFx(ev));
        continue;
      }
      if (ev.type === 'lava' || ev.type === 'lifesteal' || ev.type === 'recycle') {
        // V1.8-B: lava burns while/after the enemy walks
        this.time.delayedCall(tick + 260 / sp, () => this.effectFx(ev));
        dur = Math.max(dur, tick + 520 / sp);
        continue;
      }
      if (ev.type === 'victory') continue;
      if (ev.type === 'split' || ev.type === 'giftOpen') {
        this.time.delayedCall(tick + 40, () => (ev.type === 'split' ? this.spawnMinionViews(ev, (LM_EN ? "Split!" : 'Bölündü!')) : this.playGiftOpen(ev)));
        continue;
      }
      if (ev.type === 'move' && v) {
        const to = fieldToScreen(this.L, ev.toX, 0).x;
        this.tweens.add({ targets: v.c, x: to, duration: (ev.steps > 1 ? 380 : 300) / sp, ease: 'Quad.inOut' });
        if (!this.lowMotion) this.tweens.add({ targets: v.spr, y: -8, duration: 140 / sp, yoyo: true });
      } else if (ev.type === 'summon') {
        audio.play('warn');
        if (v) this.shake(v.c, 6);
        for (const m of ev.minions) {
          const mv = this.createView(m);
          const p = { x: mv.c.x, y: mv.c.y };
          mv.c.setPosition(v ? v.c.x : p.x, v ? v.c.y : p.y).setScale(0.2);
          this.tweens.add({ targets: mv.c, x: p.x, y: p.y, scale: 1, duration: 420 / sp, ease: 'Back.out' });
        }
        this.floatText(v ? v.c.x : 400, v ? v.c.y - 90 : 200, ev.label || (LM_EN ? "Summoned two little tomatoes!" : 'İki küçük domates çağırdı!'), '#ff8a7a', 16);
        dur = Math.max(dur, 520 / sp);
      } else if (ev.type === 'specialPrep' && v) {
        this.playSpecialPrep(v, ev);
        dur = Math.max(dur, 420 / sp);
      } else if (ev.type === 'specialCancel' && v) {
        this.floatText(v.c.x, v.c.y - v.half - 44, T('Hazırlık bozuldu!', 'Attack cancelled!'), '#bfe4fa', 14);
      } else if (ev.type === 'rangedFire' && v) {
        if (!this.lowMotion) this.tweens.add({ targets: v.spr, x: 6, duration: 90 / sp, yoyo: true, ease: 'Quad.out' }); // recoil
      } else if (ev.type === 'diveStart' && v && v.lift) {
        if (!this.lowMotion) this.tweens.add({ targets: v.lift, y: -FLY_H - 14, duration: 200 / sp, ease: 'Quad.out' }); // rise before the dive
      } else if (ev.type === 'charge' && v) {
        this.playCharge(v, ev);
        dur = Math.max(dur, 300 / sp);
      } else if (ev.type === 'rest' && ev.special && v) {
        this.floatText(v.c.x, v.c.y - v.half - 40, T('Dinleniyor', 'Resting'), '#bfe4fa', 13);
      } else if (ev.type === 'frozenSkip' && v) {
        v.spr.clearTint();
        this.floatText(v.c.x, v.c.y - v.half - 40, (LM_EN ? "Frozen: waiting" : 'Donmuş: bekliyor'), '#9fdcff', 14);
      } else if (ev.type === 'guardWarn' && v) {
        this.floatText(v.c.x, v.c.y - v.half - 50, (LM_EN ? "Preparing defense!" : 'Savunmaya hazırlanıyor!'), '#ffd84a', 15);
      } else if (ev.type === 'guardUp' && v) {
        audio.play('shield');
        this.floatText(v.c.x, v.c.y - v.half - 50, (LM_EN ? "Defense: next hit -1" : 'Savunma: sonraki vuruş -1'), '#8fc6f0', 15);
      } else if (ev.type === 'bossPhase' && v) {
        audio.play('boss_warn');
        lifecycle.tap('heavy');
        this.shake(v.c, 6);
        if (ev.label) this.floatText(v.c.x, v.c.y - v.half - 64, ev.label, '#ff8a7a', 16);
        dur = Math.max(dur, 520 / sp);
      } else if (ev.type === 'telegraph' && v) {
        this.floatText(v.c.x, v.c.y - v.half - 50, (LM_EN ? "Preparing move: 2 steps!" : 'Hamle hazırlıyor: 2 adım!'), '#ffd84a', 15);
      } else if (ev.type === 'stepBuff') {
        const tv = this.views.get(ev.targetId);
        if (tv) this.floatText(tv.c.x, tv.c.y - tv.half - 40, (LM_EN ? "+1 step" : '+1 adım'), '#ffb35a', 14);
      } else if (ev.type === 'healAlly') {
        const tv = this.views.get(ev.targetId);
        if (tv) this.floatText(tv.c.x, tv.c.y - tv.half - 40, (LM_EN ? "+1 HP" : '+1 can'), '#8be07a', 14);
      } else if (ev.type === 'phase' && v) {
        this.floatText(v.c.x, v.c.y - v.half - 64, (LM_EN ? "Giant Mushroom PHASE 2: speeding up!" : 'Koca Mantar 2. FAZ: hızlanıyor!'), '#ff8a7a', 16);
      } else if (ev.type === 'shieldGranted') {
        // Alpha 0.5A: guard / boss shield pulse — a short shield icon, no new animation
        const tv = this.views.get(ev.targetId);
        if (tv && !tv.dead) {
          audio.play('shield');
          const ic = this.add.image(tv.c.x, tv.c.y - tv.half - 20, 'shield').setScale(2.2).setDepth(60);
          this.tweens.add({ targets: ic, y: ic.y - 26, alpha: 0, duration: 700 / sp, onComplete: () => ic.destroy() });
          this.floatText(tv.c.x, tv.c.y - tv.half - 44, (LM_EN ? `+${ev.amount} shield` : `+${ev.amount} kalkan`), '#8fc6f0', 14);
        }
      } else if (ev.type === 'haste' && v) {
        audio.play('warn');
        this.shake(v.c, 6);
        this.floatText(v.c.x, v.c.y - v.half - 50, (LM_EN ? "Potato King SPED UP!" : 'Patates Kral HIZLANDI!'), '#ff8a7a', 17);
      }
    }
    this.time.delayedCall(dur + 60, () => {
      this.syncViewsToLogic();
      this.controller.ack(e.token);
    });
  }

  playContact(e) {
    const sp = this.speed;
    let t = 0;
    for (const ev of e.events) {
      if (ev.type === 'spike' || ev.type === 'spikeThrow' || ev.type === 'lifesteal' || ev.type === 'recycle' || ev.type === 'lsRevive') {
        // V1.8-B Dikenli Zırh Özel / Can Çalma / Geri Dönüşüm / Can Çalma Özel dönüşü
        this.time.delayedCall(Math.max(0, t - (ev.type === 'lsRevive' ? 0 : 160 / sp)), () => this.effectFx(ev));
        if (ev.type === 'lsRevive') t += 360 / sp;
        continue;
      }
      if (ev.type === 'reflect') {
        this.time.delayedCall(Math.max(0, t - 200 / sp), () => {
          const v = this.views.get(ev.id);
          if (v && !v.dead) {
            this.drawBar(v, ev.hp, ev.shield);
            v.spr.setTintFill(0xffffff);
            this.time.delayedCall(70, () => v.spr.active && v.spr.clearTint());
            this.floatText(v.c.x, v.c.y - 30, (LM_EN ? `-${fmt(ev.damage)} Reflect` : `-${fmt(ev.damage)} Yansıtma`), '#ffd84a', 15);
          }
        });
        continue;
      }
      if (ev.type === 'kill') {
        this.time.delayedCall(Math.max(0, t - 120 / sp), () => this.killView(ev));
        continue;
      }
      if (ev.type === 'split') {
        this.time.delayedCall(t, () => this.spawnMinionViews(ev, (LM_EN ? "Split!" : 'Bölündü!')));
        continue;
      }
      if (ev.type === 'giftOpen') {
        this.time.delayedCall(t, () => this.playGiftOpen(ev));
        continue;
      }
      if (ev.type === 'bonusReady') {
        this.time.delayedCall(t + 200 / sp, () => this.floatText(this.chefPos.x + 40, this.chefPos.y - 110, BONUS_LABEL[ev.source] || '', '#8be07a', 15));
        continue;
      }
      if (ev.type !== 'contact') continue;
      if (ev.secondChance) this.time.delayedCall(t + 160 / sp, () => this.floatText(this.chefPos.x, this.chefPos.y - 130, T('İKİNCİ ŞANS!', 'SECOND CHANCE!'), COLORS.gold, 22));
      else if (ev.reduced) this.time.delayedCall(t + 160 / sp, () => this.floatText(this.chefPos.x + 30, this.chefPos.y - 120, T(`-${ev.reduced} hasar engellendi`, `-${ev.reduced} damage blocked`), '#8fc6f0', 14));
      const v = this.views.get(ev.id);
      if (ev.attack === 'shot' || ev.attack === 'dive') {
        // V1.7 ranged shot / flying dive: the damage was resolved once by the director; this only plays it
        this.time.delayedCall(t, () => this.playSpecialHit(v, ev));
        t += 420 / sp;
        continue;
      }
      this.time.delayedCall(t, () => {
        if (v && !v.dead) {
          this.tweens.add({
            targets: v.c,
            x: this.chefPos.x + 46,
            duration: 140 / sp,
            yoyo: !ev.escaped,
            onComplete: () => {
              if (ev.escaped) {
                this.tweens.add({ targets: v.c, x: -60, alpha: 0, duration: 260 / sp, onComplete: () => this.removeView(v) });
              } else if (ev.retreatX != null) {
                this.tweens.add({ targets: v.c, x: fieldToScreen(this.L, ev.retreatX, 0).x, duration: 300 / sp });
              }
            },
          });
        }
        if (ev.attack === 'charge' && v && !v.dead) this.floatText(v.c.x, v.c.y - v.half - 40, T('Hücum!', 'Charge!'), '#ffb35a', 15);
        this.chefHitFx(ev);
        if (ev.escaped) this.floatText(this.chefPos.x + 60, this.chefPos.y + 60, (LM_EN ? "Escaped (not counted in recipe)" : 'Kaçtı (tarife sayılmaz)'), '#d8c9b0', 14);
        this.refreshHud();
      });
      t += 380 / sp;
    }
    this.time.delayedCall(t + 220 / sp, () => {
      this.syncViewsToLogic();
      this.refreshHud();
      this.controller.ack(e.token);
    });
  }

  // Chef-side feedback of one resolved hit (contact, shot, dive, charge): presentation only, numbers come from the event.
  chefHitFx(ev) {
    if (ev.hpLoss > 0) {
      audio.play('hurt');
      lifecycle.vibrate(90, 255);
      this.chef.setTintFill(0xff4040);
      this.time.delayedCall(90, () => this.chef.active && this.chef.clearTint());
      if (!this.lowMotion) this.shake(this.chef, 5);
      this.floatText(this.chefPos.x, this.chefPos.y - 70, (LM_EN ? `-${fmt(ev.hpLoss)} HP` : `-${fmt(ev.hpLoss)} can`), '#ff6a6a', 20);
    }
    if (ev.salt || ev.shield) {
      audio.play('shield');
      this.floatText(this.chefPos.x, this.chefPos.y - 96, (LM_EN ? `Shield blocked ${ev.salt + ev.shield}` : `Kalkan engelledi ${ev.salt + ev.shield}`), '#8fc6f0', 16);
    }
    if (ev.armor > 0 && !ev.hpLoss && !ev.salt && !ev.shield) this.floatText(this.chefPos.x + 20, this.chefPos.y - 96, T('Zırh emdi', 'Armor absorbed'), '#c0c8d0', 14);
    this.refreshHud();
  }

  // ======================================================== V1.7 special attacks (presentation only)
  playSpecialPrep(v, ev) {
    const sp = this.speed;
    audio.play('warn');
    const msg = ev.kind === 'ranged' ? T('Nişan alıyor!', 'Taking aim!') : ev.kind === 'flying' ? T('Dalışa hazırlanıyor!', 'Preparing to dive!') : T('Hücuma hazırlanıyor!', 'Preparing to charge!');
    this.floatText(v.c.x, v.c.y - v.half - 46, msg, '#ffb35a', 15);
    if (this.lowMotion) return;
    if (ev.kind === 'charger') {
      // crouch + scrape: squash, lean back, short dust lines behind
      this.tweens.add({ targets: v.spr, scaleY: v.spr.scaleY * 0.86, x: 5, duration: 160 / sp, yoyo: true, repeat: 1 });
      this.speedLines(v, 3, 0xd8c9b0, 260 / sp);
    } else if (ev.kind === 'flying' && v.lift) {
      this.tweens.add({ targets: v.lift, angle: -12, duration: 180 / sp, yoyo: true, repeat: 1 });
    } else {
      this.tweens.add({ targets: v.spr, angle: -8, duration: 180 / sp, yoyo: true, repeat: 1 });
    }
  }

  playCharge(v, ev) {
    const sp = this.speed;
    audio.play('swing');
    const to = fieldToScreen(this.L, ev.toX, 0).x;
    this.tweens.add({ targets: v.c, x: to, duration: 220 / sp, ease: 'Cubic.in' });
    if (!this.lowMotion) {
      this.speedLines(v, 5, 0xffffff, 300 / sp);
      this.tweens.add({ targets: v.spr, angle: -10, duration: 110 / sp, yoyo: true });
    }
  }

  speedLines(v, n, color, dur) {
    for (let i = 0; i < n; i++) {
      const y = v.c.y - v.spr.displayHeight * 0.35 + (i * v.spr.displayHeight * 0.7) / Math.max(1, n - 1);
      const g = this.add.rectangle(v.c.x + v.spr.displayWidth / 2 + 6 + (i % 2) * 8, y, 18 + (i % 3) * 6, 3, color, 0.85).setDepth(14);
      this.tweens.add({ targets: g, x: g.x + 26, alpha: 0, scaleX: 0.3, duration: dur, delay: i * 30, onComplete: () => g.destroy() });
    }
  }

  // ranged shot: projectile arcs from the enemy to the chef; flying dive: the body dives and flies back home
  playSpecialHit(v, ev) {
    const sp = this.speed;
    const chef = { x: this.chefPos.x + 30, y: this.chefPos.y - 30 };
    if (ev.attack === 'shot') {
      audio.play('shoot');
      const from = v && !v.dead ? { x: v.c.x - 16, y: v.c.y - 10 } : { x: chef.x + 240, y: chef.y - 40 };
      const p = this.add.image(from.x, from.y, `proj_${ev.projectile || 'salt'}`).setScale(3).setDepth(57);
      const ctrl = { x: (from.x + chef.x) / 2, y: Math.min(from.y, chef.y) - (this.lowMotion ? 20 : 90) };
      const o = { t: 0 };
      this.tweens.add({
        targets: o, t: 1, duration: 300 / sp, ease: 'Sine.in',
        onUpdate: () => {
          const k = o.t;
          p.x = (1 - k) * (1 - k) * from.x + 2 * (1 - k) * k * ctrl.x + k * k * chef.x;
          p.y = (1 - k) * (1 - k) * from.y + 2 * (1 - k) * k * ctrl.y + k * k * chef.y;
          if (!this.lowMotion) p.rotation = k * 6;
        },
        onComplete: () => {
          p.destroy();
          const s = this.add.image(chef.x, chef.y, 'spark').setScale(2.4).setDepth(57);
          this.tweens.add({ targets: s, alpha: 0, scale: 3.4, duration: 220, onComplete: () => s.destroy() });
          this.chefHitFx(ev);
        },
      });
      return;
    }
    // dive
    if (!v || v.dead || !v.lift) return this.chefHitFx(ev);
    audio.play('swing');
    const dx = chef.x - v.c.x;
    const dy = chef.y - v.c.y;
    this.tweens.add({
      targets: v.lift, x: dx, y: dy, angle: -25, duration: 200 / sp, ease: 'Quad.in',
      onComplete: () => {
        this.chefHitFx(ev);
        if (v.dead || !v.lift.active) return;
        this.tweens.add({ targets: v.lift, x: 0, y: -FLY_H, angle: 0, duration: 260 / sp, ease: 'Quad.out' }); // back to its air spot
      },
    });
  }

  // ======================================================== helpers
  flash(msg, dur) {
    if (!msg) return;
    this.bannerText.setScale(1).setText(msg);
    const fit = Math.min(1, (this.L.W - 24) / Math.max(1, this.bannerText.width)); // never wider than the screen
    this.bannerText.setAlpha(1).setScale(this.lowMotion ? fit : fit * 0.7);
    this.tweens.killTweensOf(this.bannerText);
    this.tweens.add({ targets: this.bannerText, scale: fit, duration: 160 });
    this.tweens.add({ targets: this.bannerText, alpha: 0, delay: dur, duration: 260 });
  }

  floatText(x, y, msg, color = '#ffffff', size = 17) {
    // V1.8-C readability: a text that would land on a fresh one (same spot, < 450 ms) is stacked above it
    const now = this.time.now;
    this.recentTexts = (this.recentTexts || []).filter((r) => now - r.at < 450);
    for (let k = 0; k < 5 && this.recentTexts.some((r) => Math.abs(r.x - x) < 46 && Math.abs(r.y - y) < size); k++) y -= size + 2;
    this.recentTexts.push({ x, y, at: now });
    // V1.8-D: pooled texts (no new canvas texture per hit) and a live cap — the oldest text leaves first, the
    // damage itself is never skipped (HP bars are redrawn by the hit, not by the text)
    this.ftPool ||= [];
    this.ftLive ||= [];
    if (this.ftLive.length >= FT_MAX) this.releaseFt(this.ftLive[0]);
    let t = this.ftPool.pop();
    if (t?.scene) {
      t.setText(msg).setFontSize(size).setColor(color === COLORS.cream ? '#ffffff' : color).setStroke(COLORS.ink, Math.max(2, Math.round(size / 5.5)));
      if (size >= 18) t.setShadow(0, Math.max(2, Math.round(size / 10)), 'rgba(20,10,40,0.55)', 0, true, false);
      else t.setShadow(0, 0, 'rgba(0,0,0,0)', 0, false, false);
      t.setPosition(x, y).setAlpha(1).setVisible(true).setActive(true);
    } else t = text(this, x, y, msg, size, color).setDepth(58);
    if (t.x + t.width / 2 > this.L.W - 6) t.x = this.L.W - 6 - t.width / 2;
    if (t.x - t.width / 2 < 6) t.x = 6 + t.width / 2;
    this.ftLive.push(t);
    t.ftTween = this.tweens.add({ targets: t, y: y - 34, alpha: 0, delay: 500, duration: 700, onComplete: () => this.releaseFt(t) });
    this.perfPeak('texts', this.ftLive.length);
    return t;
  }

  releaseFt(t) {
    if (t.ftTween) {
      t.ftTween.remove();
      t.ftTween = null;
    }
    const i = this.ftLive.indexOf(t);
    if (i >= 0) this.ftLive.splice(i, 1);
    if (!t.scene) return;
    t.setVisible(false).setActive(false);
    if (this.ftPool.length < 40) this.ftPool.push(t);
    else t.destroy();
  }

  // V1.8-D: pooled effect images (projectiles, sparks, recycled oil) — same look, fewer allocations
  fxImage(x, y, key) {
    this.fxPool ||= [];
    let im = this.fxPool.pop();
    if (im?.scene) im.setTexture(key).setPosition(x, y).setVisible(true).setActive(true).setAlpha(1).setRotation(0).setScale(1).clearTint();
    else im = this.add.image(x, y, key);
    this.fxLive = (this.fxLive || 0) + 1;
    this.perfPeak('fx', this.fxLive);
    return im;
  }

  freeFx(im) {
    if (!im?.scene || !im.visible) return;
    this.tweens.killTweensOf(im);
    this.fxLive = Math.max(0, (this.fxLive || 1) - 1);
    im.setVisible(false).setActive(false);
    if (this.fxPool.length < 60) this.fxPool.push(im);
    else im.destroy();
  }

  // V1.8-D performance probe (read by the perf smoke): peaks of live texts / fx images / tweens / display list
  perfPeak(k, n) {
    const p = (this.perf ||= { texts: 0, fx: 0, tweens: 0, objects: 0, updateMs: 0, frameMs: 0 });
    if (n > p[k]) p[k] = n;
  }

  shake(target, amp) {
    const x = target.x;
    this.tweens.add({ targets: target, x: x + amp, duration: 40, yoyo: true, repeat: 2, onComplete: () => (target.x = x) });
  }

  closeTree() {
    if (this.treeOverlay?.scene) this.treeOverlay.destroy(true);
    this.treeOverlay = null;
  }

  closeOverlay() {
    this.closeTree();
    if (this.overlay) {
      this.overlay.destroy(true);
      this.overlay = null;
    }
  }

  // ======================================================== skill choice
  // V1.8-A card choice: up to 3 different abilities, each with the star level it buys, its price and whether the
  // stars are enough. Special cards are red / red-gold. The battle stays frozen (SKILL_CHOICE) until a card is
  // bought or the stars are kept.
  showSkillChoice(e) {
    this.closeOverlay();
    const L = this.L;
    const c = this.add.container(0, 0).setDepth(100);
    c.add(blocker(this, 0.74));
    const cardH = 176;
    const prevH = e.preview ? 88 : 0;
    const total = 150 + prevH + 3 * (cardH + 12) + 150;
    const top = Math.max(16, Math.round(L.H / 2 - total / 2));
    c.add(panel(this, 16, top, L.W - 32, total));
    const title = e.choiceKind === 'start' ? T('BAŞLANGIÇ YETENEĞİ', 'STARTING SKILL') : T('YETENEK SEÇ', 'CHOOSE A SKILL');
    c.add(text(this, L.W / 2, top + 32, title, 26, COLORS.gold));
    // current stars
    c.add(this.add.image(L.W / 2 - 70, top + 68, 'hud_star_yellow').setScale(2.2));
    c.add(text(this, L.W / 2 - 52, top + 68, `${e.yellow}`, 20, '#ffe27a', { ox: 0 }));
    c.add(this.add.image(L.W / 2 + 30, top + 68, 'hud_star_red').setScale(2.4));
    c.add(text(this, L.W / 2 + 48, top + 68, `${e.red}`, 20, '#ff8a7a', { ox: 0 }));
    c.add(text(this, L.W / 2, top + 98, T('Yıldızlar yalnız bu savaşta geçerlidir.', 'Stars are valid in this battle only.'), 13, '#d8c9b0'));
    let y = top + 118;
    if (e.preview) {
      // next wave preview: title + formation name + role counts on the left; V1.8-D mini map of the real line layout
      // on the right (chef side = left edge, front line nearest to it). No hint about which card to pick.
      const pv = e.preview;
      c.add(panel(this, 32, y, L.W - 64, prevH - 8, { fill: 0x2a2431, light: 0x463b52, radius: 10 }));
      c.add(text(this, 46, y + 16, pv.boss ? T('Sıradaki: BOSS', 'Next: BOSS') : T('Sıradaki dalga', 'Next wave'), 14, pv.boss ? '#ff8a7a' : '#e9dcc4', { ox: 0 }));
      if (pv.formation) c.add(text(this, 46, y + 35, familyName(pv.formation, LM_EN), 12, '#ffd36a', { ox: 0 }));
      const texKey = (type) => (this.textures.exists(type) ? type : ENEMIES[type]?.baseType && this.textures.exists(ENEMIES[type].baseType) ? ENEMIES[type].baseType : null);
      const total = Object.values(pv.types).reduce((a, n) => a + n, 0);
      const roles = { ranged: 0, flyer: 0, charger: 0 };
      for (const [type, n] of Object.entries(pv.types)) {
        const k = ENEMIES[type]?.attack?.kind;
        if (k === 'ranged') roles.ranged += n;
        else if (k === 'flying') roles.flyer += n;
        else if (k === 'charger') roles.charger += n;
      }
      let rx = 46;
      c.add(text(this, rx, y + 58, `${total} ${T('düşman', 'enemies')}`, 12, COLORS.cream, { ox: 0 }));
      rx += 74;
      for (const [role, ico] of [['ranged', 'ico_ranged'], ['flyer', 'ico_flying'], ['charger', 'ico_charger']]) {
        if (!roles[role] || !this.textures.exists(ico)) continue;
        c.add(this.add.image(rx, y + 58, ico).setScale(1.5));
        c.add(text(this, rx + 11, y + 58, `${roles[role]}`, 12, '#ffd0a0', { ox: 0 }));
        rx += 34;
      }
      const mx0 = 210;
      const mx1 = L.W - 44;
      const my0 = y + 6;
      const my1 = y + prevH - 14;
      const g = this.add.graphics();
      g.fillStyle(0x1a1620, 1).fillRoundedRect(mx0, my0, mx1 - mx0, my1 - my0, 6);
      g.fillStyle(0xc8302a, 0.35).fillRect(mx0 + 2, my0 + 2, 4, my1 - my0 - 4); // chef / pot side
      g.lineStyle(1, 0x463b52, 1);
      for (const fx of [0.4, 0.6, 0.8]) {
        const lx = mx0 + 10 + ((fx - 0.2) / 0.8) * (mx1 - mx0 - 20);
        g.lineBetween(lx, my0 + 4, lx, my1 - 4);
      }
      c.add(g);
      if (pv.layout?.length) {
        const sorted = [...pv.layout].sort((a, b) => b[1] - a[1]); // back line first, front line drawn on top
        for (const [type, fx, fy, role, fin] of sorted) {
          const px = mx0 + 10 + ((Math.max(0.2, Math.min(1, fx)) - 0.2) / 0.8) * (mx1 - mx0 - 20);
          const py = my0 + 8 + fy * (my1 - my0 - 16);
          const key = texKey(type);
          const size = fin ? 30 : 20;
          if (fin) c.add(this.add.circle(px, py, 15, 0xffc23a, 0.3).setStrokeStyle(2, 0xffc23a, 0.9));
          if (key) {
            const im = this.add.image(px, py, key);
            im.setScale(size / Math.max(im.width, im.height));
            c.add(im);
          }
          const ico = role === 'ranged' ? 'ico_ranged' : role === 'flyer' ? 'ico_flying' : role === 'charger' ? 'ico_charger' : null;
          if (ico && this.textures.exists(ico)) c.add(this.add.image(px + 9, py - 9, ico).setScale(1));
        }
      } else {
        // modes without a formation: icon + count row inside the same box
        let x = mx0 + 22;
        for (const [type, n] of Object.entries(pv.types).slice(0, 5)) {
          const key = texKey(type);
          if (key) {
            const im = this.add.image(x, (my0 + my1) / 2 - 4, key);
            im.setScale(Math.min(2, 30 / Math.max(im.width, im.height)));
            c.add(im);
          }
          c.add(text(this, x + 14, (my0 + my1) / 2 + 12, `x${n}`, 12, COLORS.cream, { ox: 0 }));
          x += 52;
        }
      }
      y += prevH;
    }
    e.offer.forEach((card) => {
      const a = AB18_BY_ID[card.id];
      const special = card.tier === 'special';
      const ok = card.affordable && card.valid;
      const g = this.add.graphics();
      g.fillStyle(0x15111a, 1);
      g.fillRoundedRect(32, y, L.W - 64, cardH, 14);
      g.fillStyle(special ? 0x5a1a1a : 0x3d3447, 1);
      g.fillRoundedRect(35, y + 3, L.W - 70, cardH - 6, 12);
      g.fillStyle(a.color, 1);
      g.fillRect(35, y + 14, 8, cardH - 28);
      g.lineStyle(special ? 4 : 2, special ? 0xffc23a : 0x6b5a80, 1);
      g.strokeRoundedRect(33, y + 1, L.W - 66, cardH - 2, 13);
      if (!ok) g.fillStyle(0x000000, 0.35).fillRoundedRect(35, y + 3, L.W - 70, cardH - 6, 12);
      c.add(g);
      c.add(this.add.image(86, y + 52, a.icon).setScale(3).setAlpha(ok ? 1 : 0.6));
      c.add(text(this, 132, y + 30, a.name, 22, special ? '#ffd84a' : COLORS.cream, { ox: 0 }));
      // star level being bought: filled stars up to the tier, dim ones after it (Special: red star + label)
      if (special) {
        c.add(this.add.image(L.W - 150, y + 30, 'hud_star_red').setScale(2.2));
        c.add(text(this, L.W - 52, y + 30, T('ÖZEL', 'SPECIAL'), 18, '#ff6a5a', { ox: 1 }));
      } else {
        [1, 2, 3].forEach((l) => {
          const im = this.add.image(L.W - 118 + (l - 1) * 30, y + 30, 'hud_star_yellow').setScale(2);
          if (l > card.tier) im.setTint(0x4a4058).setAlpha(0.8);
          c.add(im);
        });
      }
      c.add(text(this, 132, y + 58, tierText(card.id, card.tier), 15, '#fff4dc', { ox: 0, oy: 0, wrap: L.W - 200, align: 'left' }));
      // buy button: Free / Yellow ×1 / Yellow ×3 / Red ×1
      const price = card.price;
      const label = price.red ? T('KIRMIZI ×1', 'RED ×1') : price.yellow ? `${T('SARI', 'YELLOW')} ×${price.yellow}` : T('ÜCRETSİZ', 'FREE');
      const btn = button(this, L.W - 130, y + cardH - 32, 180, 42, label, () => {
        if (adService.busy) return;
        this.controller.chooseSkill(card.id, e.offerSeq);
      }, {
        size: 16, enabled: ok,
        ...(price.red ? { fill: 0xc8302a, dark: 0x7a1410, light: 0xff7a6a } : price.yellow ? { fill: 0xe0a81a, dark: 0x8a6408, light: 0xffe07a } : { fill: COLORS.btnGreen, dark: COLORS.btnGreenDark, light: 0x8be07a }),
      });
      c.add(btn);
      if (!ok) c.add(text(this, 60, y + cardH - 32, card.valid ? T('Yıldız yetersiz', 'Not enough stars') : T('Geçersiz', 'Invalid'), 13, '#ff9a8a', { ox: 0 }));
      y += cardH + 12;
    });
    const by = y + 34;
    // keep the stars / skip (always possible)
    c.add(button(this, L.W / 2 - 130, by, 220, 48, T('YILDIZLARI SAKLA', 'KEEP STARS'), () => {
      if (!adService.busy) this.controller.skipSkill(e.offerSeq);
    }, { size: 15, fill: COLORS.btnGrey, dark: COLORS.btnGreyDark, light: 0x9a92a6 }));
    c.add(button(this, L.W / 2 + 120, by, 220, 48, e.rerollAvailable ? T('YENİLE (ücretsiz)', 'REROLL (free)') : T('Yenileme kullanıldı', 'Reroll used'), () => this.controller.rerollSkills(), { size: 15, enabled: e.rerollAvailable, fill: 0x3a7de0, dark: 0x234f94, light: 0x7fb0ff }));
    c.add(button(this, L.W / 2 - 60, by + 58, 330, 42, adService.isAvailable() ? T('Reklamla bir kez daha yenile', 'Reroll once more with ad') : T('Reklamla yenile — Android sürümünde', 'Reroll with ad — Android version'), async () => {
      const res = await adService.show('rewarded_reroll');
      if (consumeAdReward(app.save, res)) {
        app.persist();
        this.controller.grantAdReroll();
      }
    }, { size: 14, enabled: adService.isAvailable() && !e.rerollAvailable && e.adRerollAvailable }));
    c.add(button(this, L.W - 74, by + 58, 104, 42, T('LİSTE', 'LIST'), () => {
      this.closeTree();
      this.treeOverlay = openTreeOverlay(this, this.controller.run, 110);
    }, { size: 15, fill: 0x7a4fb0, dark: 0x4d2f75, light: 0xb08ae0 }));
    this.overlay = c;
    if (this.tutorial && e.choiceKind === 'start') c.add(text(this, L.W / 2, by + 104, T('Tencereden yakaladığın yıldızlarla kartları yükselt.', 'Upgrade cards with the stars you catch from the pot.'), 14, COLORS.gold, { wrap: 470 }));
  }

  // Tencereyi Karıştır came from a removed V1.5 ability: the button never shows in V1.8-A.
  refreshShuffleButton() {
    this.shuffleBtn?.setVisible(false);
  }

  // ======================================================== pause
  togglePause() {
    if (this.pauseOverlay) this.resumeGame();
    else this.pauseGame();
  }

  pauseGame() {
    if (adService.busy || this.pauseOverlay || this.ended || !this.controller) return;
    if (!this.controller.pause()) return;
    this.tweens.pauseAll();
    this.time.paused = true;
    const L = this.L;
    const c = this.add.container(0, 0).setDepth(120);
    c.add(blocker(this, 0.75));
    const top = L.H / 2 - 330;
    c.add(panel(this, 40, top, L.W - 80, 660));
    c.add(text(this, L.W / 2, top + 40, (LM_EN ? "PAUSED" : 'DURAKLATILDI'), 30, COLORS.gold));
    const run = this.controller.run;
    const nCards = (run.purchases || []).length;
    c.add(text(this, L.W / 2, top + 86, T(`Yetenek kartı: ${nCards} · Sarı ★${run.yellowStars} · Kırmızı ★${run.redStars}`, `Skill cards: ${nCards} · Yellow ★${run.yellowStars} · Red ★${run.redStars}`), 15, '#e9dcc4', { wrap: L.W - 140 }));
    c.add(button(this, L.W / 2, top + 124, 240, 40, T('YETENEKLER', 'SKILLS'), () => {
      this.closeTree();
      this.treeOverlay = openTreeOverlay(this, run, 125);
    }, { size: 16, fill: 0x7a4fb0, dark: 0x4d2f75, light: 0xb08ae0 }));
    const lp = this.controller.ladle.params;
    c.add(text(this, L.W / 2, top + 172, (LM_EN ? `Ladle: capacity ${lp.capacity} · width ${Math.round((lp.radius / LADLE.radius) * 100)}% · swing ${lp.period.toFixed(2)} s` : `Kepçe: kapasite ${lp.capacity} · ağız %${Math.round((lp.radius / LADLE.radius) * 100)} · salınım ${lp.period.toFixed(2)} sn`), 14, '#d8c9b0', { wrap: L.W - 140 }));
    c.add(button(this, L.W / 2, top + 230, 300, 64, (LM_EN ? "RESUME" : 'DEVAM'), () => this.resumeGame(), { size: 26, fill: COLORS.btnGreen, dark: COLORS.btnGreenDark, light: 0x8be07a }));
    const sb = button(this, L.W / 2, top + 314, 300, 54, (LM_EN ? `SOUND: ${app.save.settings.sound ? (LM_EN ? "ON" : 'AÇIK') : (LM_EN ? "OFF" : 'KAPALI')}` : `SES: ${app.save.settings.sound ? (LM_EN ? "ON" : 'AÇIK') : (LM_EN ? "OFF" : 'KAPALI')}`), () => {
      app.setSetting('sound', !app.save.settings.sound);
      sb.setLabel((LM_EN ? `SOUND: ${app.save.settings.sound ? (LM_EN ? "ON" : 'AÇIK') : (LM_EN ? "OFF" : 'KAPALI')}` : `SES: ${app.save.settings.sound ? (LM_EN ? "ON" : 'AÇIK') : (LM_EN ? "OFF" : 'KAPALI')}`));
    }, { size: 20 });
    c.add(sb);
    c.add(button(this, L.W / 2, top + 392, 300, 54, (LM_EN ? "SAVE & EXIT" : 'KAYDET VE ÇIK'), () => this.saveAndQuit(), { size: 20, fill: COLORS.btnGrey, dark: COLORS.btnGreyDark, light: 0x9a92a6 }));
    let confirm = false;
    const ab = button(this, L.W / 2, top + 470, 300, 54, (LM_EN ? "ABANDON ORDER" : 'SİPARİŞİ BIRAK'), () => {
      if (!confirm) {
        confirm = true;
        ab.setLabel((LM_EN ? "ARE YOU SURE?" : 'EMİN MİSİN?'));
        return;
      }
      this.abandon();
    }, { size: 20, fill: 0xb5341f, dark: 0x7a1f12, light: 0xe8582f });
    c.add(ab);
    c.add(text(this, L.W / 2, top + 540, (LM_EN ? `Save & exit: resume at the start of this wave.
Abandon: get partial tips for completed waves.` : 'Kaydet ve çık: bu dalganın başından devam edersin.\nBırakırsan tamamlanan dalgalara göre kısmi bahşiş alırsın.'), 13, '#d8c9b0', { wrap: L.W - 120 }));
    this.pauseOverlay = c;
  }

  resumeGame() {
    if (!this.pauseOverlay) return;
    this.closeTree();
    this.pauseOverlay.destroy(true);
    this.pauseOverlay = null;
    this.time.paused = false;
    this.tweens.resumeAll();
    this.controller.resume();
  }

  saveAndQuit() {
    // the last consistent wave checkpoint is already persisted (checkpoint event)
    this.ended = true;
    this.time.paused = false; // never leave the clock paused behind us
    this.tweens.resumeAll();
    this.scene.start('Menu');
  }

  abandon() {
    this.abandoned = true; // V1.5: voluntary abandon loses this battle's tips (no continue offer)
    this.pauseOverlay?.destroy(true);
    this.pauseOverlay = null;
    this.time.paused = false;
    this.tweens.resumeAll();
    this.controller.resume();
    this.controller.finish(false);
  }

  // ======================================================== result
  // V1.4.9 (recovered from VC18): the result screen has ONE exit gate shared by NEXT, REPLAY / PLAY AGAIN and
  // RESTAURANT. An interstitial may only appear here (never in battle / wave / card choice); it counts only when
  // actually shown; a failing ad never blocks the transition; double taps are ignored while leaving.
  async leaveResult(go) {
    if (this.leavingResult || adService.busy) return;
    this.leavingResult = true;
    try {
      if (adService.shouldShowInterstitial() && interstitialDue(app.save, Date.now())) {
        const res = await adService.show('interstitial');
        if (res.status === 'shown') {
          noteInterstitialShown(app.save, Date.now());
          app.persist();
        }
      }
    } catch {
      /* ad failure must not block leaving the result screen */
    } finally {
      go();
    }
  }
  toMenu() {
    return this.leaveResult(() => this.scene.start('Menu'));
  }

  // V1.0: after a defeat, an optional rewarded "continue with 2 HP" (once per run), before any reward is applied.
  offerContinue(e) {
    const L = this.L;
    const c = this.add.container(0, 0).setDepth(115);
    c.add(blocker(this, 0.7));
    c.add(panel(this, 60, L.H / 2 - 120, L.W - 120, 240));
    c.add(text(this, L.W / 2, L.H / 2 - 70, (LM_EN ? "Want to continue?" : 'Devam etmek ister misin?'), 22, COLORS.gold));
    const finish = () => {
      if (adService.busy) return;
      c.destroy(true);
      this.onResult(e);
    };
    c.add(button(this, L.W / 2, L.H / 2, 320, 52, (LM_EN ? "Continue with 2 HP (ad)" : 'Reklamla 2 canla devam'), async () => {
      if (adService.busy) return;
      const res = await adService.show('rewarded_continue');
      if (consumeAdReward(app.save, res) && this.controller.revive(2)) {
        app.persist();
        c.destroy(true);
        this.ended = false;
        this.refreshHud();
      } else finish();
    }, { size: 17, fill: COLORS.btnGreen, dark: COLORS.btnGreenDark, light: 0x8be07a }));
    c.add(button(this, L.W / 2, L.H / 2 + 64, 320, 48, (LM_EN ? "Finish" : 'Bitir'), finish, { size: 17, fill: COLORS.btnGrey, dark: COLORS.btnGreyDark, light: 0x9a92a6 }));
  }

  onResult(e) {
    this.clearCoach();
    if (!e.victory && !this.abandoned && !this.rewardApplied && !e.run.revived && !this.continueOffered && adService.isAvailable()) {
      this.continueOffered = true;
      return this.offerContinue(e);
    }
    this.ended = true;
    this.hint.setAlpha(0);
    const run = e.run;
    let out = null;
    if (!this.rewardApplied) {
      this.rewardApplied = true;
      out = this.chapter.isMode
        ? applyModeResult(app.save, this.chapter, run, { victory: e.victory, abandoned: !!this.abandoned })
        : this.chapter.isEventStage
        ? applyEventStageResult(app.save, this.eventCfg, this.chapter, run, { victory: e.victory })
        : this.chapter.isDungeon
        ? applyDungeonResult(app.save, this.chapter, run, { victory: e.victory })
        : this.chapter.isStage
        ? applyStageResult(app.save, this.chapter, run, { victory: e.victory, stars: e.stars, abandoned: !!this.abandoned })
        : applyRunResult(app.save, this.chapter, run, { victory: e.victory, stars: e.stars });
      if (out && !out.duplicate) noteRunCompleted(app.save); // interstitial pacing counter
      recordBook(app.save, run); // Recipe Book for every mode (idempotent per run; event levels included)
      app.persist(); // reward + cleared snapshot in ONE write
    }
    const sp = this.speed;
    if (e.victory) {
      audio.play('victory');
      // short serve effect: dish pops onto the counter
      const dish = this.add.image(this.L.W / 2, this.L.battle.bottom - 80, this.dishKey).setScale(0.5).setDepth(70);
      this.tweens.add({ targets: dish, scale: 4, y: dish.y - 60, duration: 420 / sp, ease: 'Back.out' });
      this.flash(t('ui.victory'), 1400);
    } else {
      audio.play('defeat');
      this.flash((LM_EN ? "Order burned…" : 'Sipariş yandı…'), 1400);
    }
    this.time.delayedCall(1300 / sp, () => this.showResult(e, out));
  }

  showResult(e, out) {
    this.closeOverlay();
    const L = this.L;
    const run = e.run;
    const c = this.add.container(0, 0).setDepth(110);
    c.add(blocker(this, 0.78));
    const top = Math.max(30, L.H / 2 - 400);
    c.add(panel(this, 24, top, L.W - 48, 800));
    c.add(text(this, L.W / 2, top + 40, e.victory ? (LM_EN ? "ORDER COMPLETE!" : 'SİPARİŞ TAMAM!') : (LM_EN ? "ORDER BURNED" : 'SİPARİŞ YANDI'), 32, e.victory ? COLORS.gold : '#ff8a7a'));
    c.add(text(this, L.W / 2, top + 78, this.chapter.name, 20, COLORS.cream));
    c.add(this.add.image(L.W / 2, top + 140, this.dishKey).setScale(3.4).setAlpha(e.victory ? 1 : 0.45));
    for (let s = 0; s < 3 && !this.chapter.isMode; s++) { // V1.5 Phase 05: modes have no campaign stars
      const st = this.add.image(L.W / 2 - 56 + s * 56, top + 218, s < e.stars ? 'star' : 'star_empty').setScale(3.4);
      c.add(st);
      if (s < e.stars && !this.lowMotion) {
        st.setScale(0.5);
        this.tweens.add({ targets: st, scale: 3.4, delay: 200 + s * 220, duration: 260, ease: 'Back.out', onStart: () => audio.play('coin') });
      }
    }
    const recipeLines = Object.entries(this.chapter.recipe)
      .map(([k, n]) => `${RECIPE_LABELS[k]} ${Math.min(run.recipe[k] || 0, n)}/${n}`)
      .join('   ');
    c.add(text(this, L.W / 2, top + 268, recipeLines, 17, recipeComplete(run, this.chapter) ? '#8be07a' : COLORS.cream));
    const starRules = [(LM_EN ? "1★ Boss defeated" : '1★ Boss yenildi'), (LM_EN ? `2★ Full recipe + HP lost ≤ ${STAR2_MAX_HP_LOSS}` : `2★ Tam tarif + can kaybı ≤ ${STAR2_MAX_HP_LOSS}`), (LM_EN ? `3★ Total HP lost ≤ 1 (this run: ${run.stats.hpLost})` : `3★ Toplam can kaybı ≤ 1 (bu koşu: ${run.stats.hpLost})`)];
    c.add(text(this, L.W / 2, top + 312, this.chapter.isMode ? this.modeResultHint() : this.chapter.isDungeon ? (LM_EN ? "Dungeon: no recipe or stars required" : 'Dungeon: tarif ve yıldız gerekmez') : starRules.join('\n'), 14, '#d8c9b0', { lineSpacing: 4 }));
    let lines;
    if (out && !out.duplicate && this.chapter.isMode) {
      lines = this.modeResultLines(e, out.reward);
    } else if (out && !out.duplicate && (this.chapter.dungeonId === 'boss_kitchen' || this.chapter.dungeonId === 'tower')) {
      const r = out.reward;
      const tw = this.chapter.dungeonId === 'tower';
      lines = e.victory
        ? [(LM_EN ? `${r.full ? (tw ? (LM_EN ? "Milestone reward" : 'Kilometre taşı ödülü') : (LM_EN ? "Weekly full reward" : 'Haftalık tam ödül')) : (LM_EN ? "Repeat reward" : 'Tekrar ödülü')}: +${r.tips} tips${r.parts ? (LM_EN ? ` +${r.parts} parts` : ` +${r.parts} parça`) : ''}${r.seals ? (LM_EN ? ` +${r.seals} boss seals` : ` +${r.seals} boss mührü`) : ''}` : `${r.full ? (tw ? (LM_EN ? "Milestone reward" : 'Kilometre taşı ödülü') : (LM_EN ? "Weekly full reward" : 'Haftalık tam ödül')) : (LM_EN ? "Repeat reward" : 'Tekrar ödülü')}: +${r.tips} bahşiş${r.parts ? (LM_EN ? ` +${r.parts} parts` : ` +${r.parts} parça`) : ''}${r.seals ? (LM_EN ? ` +${r.seals} boss seals` : ` +${r.seals} boss mührü`) : ''}`),
          tw ? (LM_EN ? `Checkpoint: floor ${app.save.tower?.best || 0}` : `Checkpoint: ${app.save.tower?.best || 0}. kat`) : (LM_EN ? `Wins this week: ${app.save.bossKitchen?.wins || 0} (first 3 full rewards)` : `Bu hafta zafer: ${app.save.bossKitchen?.wins || 0} (ilk 3 tam ödül)`), (LM_EN ? `Boss seals: ${app.save.bossSeals || 0}` : `Boss mührü: ${app.save.bossSeals || 0}`)]
        : [tw ? (LM_EN ? "Block failed: checkpoint kept, no reward" : 'Blok başarısız: checkpoint korunur, ödül yok') : (LM_EN ? "Boss Kitchen failed: no reward; weekly attempt not used" : 'Boss Mutfağı başarısız: ödül yok, haftalık hak kullanılmadı')];
    } else if (out && !out.duplicate && this.chapter.isEventStage) {
      const r = out.reward;
      const sf = LM_EN ? 'Snowflakes' : 'Kar Tanesi';
      lines = e.victory
        ? [`${r.firstWin ? (LM_EN ? 'First win' : 'İlk galibiyet') : LM_EN ? 'Replay win' : 'Tekrar galibiyet'}: +${r.snowflakes} ${sf}`, r.bossBonus ? (LM_EN ? `Boss bonus included (+${r.bossBonus})` : `Boss bonusu dahil (+${r.bossBonus})`) : '', r.gifts ? (LM_EN ? `Gift boxes included (+${r.gifts})` : `Hediye kutuları dahil (+${r.gifts})`) : '', `${sf}: ${app.save.events?.[this.chapter.eventId]?.snowflakes ?? 0}`].filter(Boolean)
        : [LM_EN ? 'Not this time — no snowflakes for a loss.' : 'Bu sefer olmadı — yenilgide kar tanesi yok.'];
      if (r.finalSet?.length) this.time.delayedCall(600, () => this.showEventComplete());
    } else if (out && !out.duplicate && this.chapter.isDungeon) {
      const r = out.reward;
      const left = dungeonFullLeft(app.save, this.chapter);
      lines = e.victory
        ? [`${r.full ? (LM_EN ? "Full reward" : 'Tam ödül') : (LM_EN ? "Repeat reward" : 'Tekrar ödülü')}: ${r.tips ? (LM_EN ? `+${r.tips} tips` : `+${r.tips} bahşiş`) : ''}${r.parts ? (LM_EN ? `+${r.parts} parts` : `+${r.parts} parça`) : ''}`, r.firstBonus ? (LM_EN ? `First clear bonus included (+${r.firstBonus})` : `İlk temizleme bonusu dahil (+${r.firstBonus})`) : '', (LM_EN ? `Full rewards left today: ${left}/2 · Parts: ${app.save.currencyParts}` : `Bugün kalan tam ödül: ${left}/2 · Parça: ${app.save.currencyParts}`)].filter(Boolean)
        : [(LM_EN ? "Dungeon failed: no reward" : 'Dungeon başarısız: ödül yok'), (LM_EN ? `Full rewards left today: ${left}/2 (not used)` : `Bugün kalan tam ödül: ${left}/2 (kullanılmadı)`)];
    } else if (out && !out.duplicate) {
      const r = out.reward;
      lines = e.victory
        ? [
            r.kills != null && this.chapter.isStage ? (LM_EN ? `Kill tips: ${r.kills} · Victory bonus: ${r.victoryBonus}` : `Avcı bahşişi: ${r.kills} · Zafer bonusu: ${r.victoryBonus}`) : (LM_EN ? `Base tips: ${r.base} · Quality: ${r.quality}` : `Temel bahşiş: ${r.base} · Kalite: ${r.quality}`),
            r.firstBonus ? (LM_EN ? `First clear bonus: ${r.firstBonus}` : `İlk tamamlama bonusu: ${r.firstBonus}`) : (LM_EN ? 'Replay — first clear bonus already taken' : 'Tekrar — ilk tamamlama bonusu alınmıştı'),
          ]
        : r.abandoned
        ? [LM_EN ? 'Order abandoned: no tips for this battle.' : 'Sipariş bırakıldı: bu savaşın bahşişi yok.']
        : this.chapter.isStage
        ? [(LM_EN ? `Waves completed: ${Math.min(this.chapter.waves.length, run.stats.completedWaves)}/${this.chapter.waves.length}` : `Tamamlanan dalga: ${Math.min(this.chapter.waves.length, run.stats.completedWaves)}/${this.chapter.waves.length}`), (LM_EN ? `Kill tips kept: ${r.kills}` : `Korunan avcı bahşişi: ${r.kills}`)]
        : [(LM_EN ? `Waves completed: ${Math.min(this.chapter.waves.length, run.stats.completedWaves)}/${this.chapter.waves.length}` : `Tamamlanan dalga: ${Math.min(this.chapter.waves.length, run.stats.completedWaves)}/${this.chapter.waves.length}`), (LM_EN ? `Partial tips: ${r.failReward}` : `Kısmi bahşiş: ${r.failReward}`)];
      lines.push((LM_EN ? `TOTAL: +${r.total}` : `TOPLAM: +${r.total}`));
      if (out.energyRefund) lines.push((LM_EN ? `First clear energy refund: +${out.energyRefund}` : `İlk temizleme enerji iadesi: +${out.energyRefund}`));
      if (out.unlocked?.length) lines.push((LM_EN ? `Unlocked: ${out.unlocked.map((id) => UNLOCK_LABELS[id] || id).join(', ')}` : `Açıldı: ${out.unlocked.map((id) => UNLOCK_LABELS[id] || id).join(', ')}`));
      for (const ev of out.event || []) {
        if (ev.snowflakes) lines.push(LM_EN ? `Holiday Kitchen: +${ev.snowflakes} Snowflakes` : `Yılbaşı Mutfağı: +${ev.snowflakes} Kar Tanesi`);
        if (ev.santaHat) this.time.delayedCall(600, () => this.showSecretReward());
      }
      if (out.unlocked?.includes('game_complete')) lines.push((LM_EN ? "CONGRATS! All 120 levels cleared — Grand Chef!" : 'TEBRİKLER! 120 level tamamlandı — Büyük Şef!'));
    } else {
      lines = [(LM_EN ? "This run's reward was already granted." : 'Bu koşunun ödülü zaten verildi.')];
    }
    c.add(text(this, L.W / 2, top + 418, lines.join('\n'), 18, COLORS.gold, { lineSpacing: 6 }));
    c.add(this.add.image(L.W / 2 - 100, top + 506, 'coin').setScale(2.2));
    c.add(text(this, L.W / 2 - 80, top + 506, (LM_EN ? `Total tips: ${app.save.tips}` : `Toplam bahşiş: ${app.save.tips}`), 18, COLORS.cream, { ox: 0 }));
    const runTips = out && !out.duplicate ? out.reward?.tipBonusBase ?? out.reward?.total ?? 0 : 0; // V1.5: never doubles the one-time first clear bonus
    const tipBtn = button(this, L.W / 2, top + 560, 380, 44, adService.isAvailable() ? (LM_EN ? "+40% tips with ad" : 'Reklamla +%40 bahşiş') : (LM_EN ? "+40% tips with ad — Android version" : 'Reklamla +%40 bahşiş — Android sürümünde'), async () => {
      if (adService.busy || this.leavingResult) return;
      tipBtn.setEnabled(false);
      const res = await adService.show('rewarded_tip_bonus');
      const bonus = applyTipBonus(app.save, run.runId, runTips, res); // verified reward only, once per run
      if (bonus) {
        app.persist();
        tipBtn.setLabel((LM_EN ? `+${bonus} tips added` : `+${bonus} bahşiş eklendi`));
      } else if (tipBtn.active) tipBtn.setEnabled(true);
    }, { size: 14, enabled: adService.isAvailable() && runTips > 0 });
    c.add(tipBtn);
    // campaign levels go through the launcher (energy debit, one per new runId); legacy chapters as before
    const replay = () => this.leaveResult(() => this.startOrder(this.chapter.isStage ? this.chapter.level : null, this.chapter.id));
    let next;
    if (this.chapter.isEventStage) {
      const n = this.chapter.level + 1;
      next = this.eventCfg && n <= this.eventCfg.levels.length && levelUnlocked(app.save, this.eventCfg, n) ? { name: `${n} · ${evText(this.eventCfg.levels[n - 1].name)}`, go: () => this.handleLaunch(launchEventLevel(this, this.chapter.eventId, n)) } : null;
    } else if (this.chapter.isMode) {
      next = this.modeNext();
    } else if (this.chapter.isDungeon) {
      next = null;
    } else if (this.chapter.isStage) {
      const n = this.chapter.level + 1;
      next = n <= LEVEL_COUNT && isStageUnlocked(app.save, n) ? { name: `L${n} · ${stageByLevel(n).name}`, go: () => this.startOrder(n) } : null;
    } else {
      const nc = CHAPTERS.find((ch) => ch.index === this.chapter.index + 1);
      next = nc && app.save.highestUnlocked >= nc.index ? { name: nc.name, go: () => this.scene.start('Game', { chapterId: nc.id }) } : null;
    }
    let y = top + 624;
    if (e.victory && next) {
      c.add(button(this, L.W / 2, y, 380, 58, (LM_EN ? `NEXT: ${next.name.toUpperCase()}` : `SONRAKİ: ${next.name.toUpperCase()}`), () => this.leaveResult(next.go), { size: 18, fill: COLORS.btnGreen, dark: COLORS.btnGreenDark, light: 0x8be07a }));
      y += 70;
      c.add(button(this, L.W / 2 - 98, y, 180, 54, (LM_EN ? "REPLAY" : 'TEKRAR'), replay, { size: 20 }));
      c.add(button(this, L.W / 2 + 98, y, 180, 54, (LM_EN ? "RESTAURANT" : 'RESTORAN'), () => this.toMenu(), { size: 20, fill: COLORS.btnGrey, dark: COLORS.btnGreyDark, light: 0x9a92a6 }));
    } else {
      c.add(button(this, L.W / 2, y, 380, 58, (LM_EN ? "PLAY AGAIN" : 'TEKRAR OYNA'), replay, { size: 22 }));
      c.add(button(this, L.W / 2, y + 70, 380, 54, (LM_EN ? "BACK TO RESTAURANT" : 'RESTORANA DÖN'), () => this.toMenu(), { size: 20, fill: COLORS.btnGrey, dark: COLORS.btnGreyDark, light: 0x9a92a6 }));
    }
    this.overlay = c;
  }

  // Final boss defeated for the first time: celebration + the legendary set (granted once by EventProgress).
  showEventComplete() {
    const L = this.L;
    const cfg = this.eventCfg;
    const set = SETS[cfg.rewards.finalReward];
    audio.play(audioKey(this, 'winter_audio_celebration') || 'victory');
    lifecycle.tap('heavy');
    const c = this.add.container(0, 0).setDepth(130);
    c.add(blocker(this, 0.82));
    for (let i = 0; i < 40; i++) this.time.delayedCall(i * 40, () => this.burst(40 + Math.random() * (L.W - 80), 120 + Math.random() * 300, 2, 'winter_fx_confetti'));
    const top = L.H / 2 - 300;
    c.add(panel(this, 30, top, L.W - 60, 560, { radius: 26 }));
    if (this.textures.exists('winter_ui_final_reward_frame')) c.add(applyRender(this.add.image(L.W / 2, top + 250, 'winter_ui_final_reward_frame'), 'winter_ui_final_reward_frame', 2.2));
    c.add(text(this, L.W / 2, top + 50, LM_EN ? 'EVENT COMPLETE!' : 'ETKİNLİK TAMAMLANDI!', 30, '#ffd84a'));
    c.add(text(this, L.W / 2, top + 92, evText(cfg.name), 18, '#ffffff'));
    c.add(text(this, L.W / 2, top + 130, LM_EN ? 'Legendary reward unlocked:' : 'Efsanevi ödül kazanıldı:', 16, '#ffffff'));
    c.add(text(this, L.W / 2, top + 156, set.name, 22, '#ffb35a'));
    set.pieces.forEach((id, i) => {
      const d = COSMETICS[id];
      const x = L.W / 2 + (i - 1.5) * 108;
      if (this.textures.exists(d.assetKey)) c.add(applyRender(this.add.image(x, top + 262, d.assetKey), d.assetKey, d.category === 'outfit' ? 0.55 : 1));
      c.add(text(this, x, top + 340, d.name, 11, '#ffffff', { wrap: 100 }));
    });
    c.add(text(this, L.W / 2, top + 410, LM_EN ? 'Permanent & cosmetic only. Equip it in the Wardrobe.' : 'Kalıcı ve yalnız görsel. Gardıroptan kuşanabilirsin.', 14, '#d8c9b0', { wrap: L.W - 120 }));
    c.add(button(this, L.W / 2, top + 480, 240, 56, LM_EN ? 'GREAT!' : 'HARİKA!', () => c.destroy(true), { size: 22, skin: 'green' }));
  }
  // secret: Santa Potato defeated -> Golden Potato Hat (only revealed when earned)
  showSecretReward() {
    const L = this.L;
    const id = this.eventCfg?.santa?.reward || 'winter_2027_golden_potato_hat';
    const d = COSMETICS[id];
    const c = this.add.container(0, 0).setDepth(130);
    c.add(blocker(this, 0.75));
    c.add(panel(this, 50, L.H / 2 - 170, L.W - 100, 330, { radius: 24 }));
    c.add(text(this, L.W / 2, L.H / 2 - 130, LM_EN ? 'SECRET FOUND!' : 'GİZLİ ÖDÜL!', 28, '#ffd84a'));
    if (this.textures.exists(d.assetKey)) c.add(applyRender(this.add.image(L.W / 2, L.H / 2 - 50, d.assetKey), d.assetKey, 1.6));
    c.add(text(this, L.W / 2, L.H / 2 + 20, d.name, 20, '#ffb35a'));
    c.add(button(this, L.W / 2, L.H / 2 + 100, 220, 54, LM_EN ? 'WEAR IT LATER' : 'SÜPER!', () => c.destroy(true), { size: 18, skin: 'green' }));
  }

  // Start a campaign level (energy is charged by the launcher) or replay a legacy chapter.
  // Called from inside leaveResult (leavingResult is already true there), so only an open ad blocks it.
  startOrder(level, legacyId) {
    if (adService.busy) return;
    if (this.chapter.isMode) return this.handleLaunch(launchMode(this, this.chapter.id));
    if (this.chapter.isEventStage) return this.handleLaunch(launchEventLevel(this, this.chapter.eventId, this.chapter.level));
    if (level == null && this.chapter.isDungeon) return this.handleLaunch(launchDungeon(this, this.chapter.dungeonId));
    if (level == null) return this.scene.start('Game', { chapterId: legacyId });
    return this.handleLaunch(launchLevel(this, level));
  }

  // ---------------- V1.5 Phase 05 mode result texts / next step
  modeResultHint() {
    const ch = this.chapter;
    if (ch.modeKind === 'challenge') return T(`Tarif Mücadelesi · ilk zafer 1 yıldız (${challengeStars(app.save)}/${totalStars()})`, `Recipe Challenge · first win = 1 star (${challengeStars(app.save)}/${totalStars()})`);
    if (ch.modeKind === 'tower') return T(`Kazan Kulesi · en yüksek kat ${towerBest(app.save)}/100`, `Cauldron Tower · best floor ${towerBest(app.save)}/100`);
    if (ch.modeKind === 'dungeon') {
      const en = dungeonEntries(app.save, ch.dungeonId);
      return T(`Zindan · bugün kalan giriş: ${en.free + en.bank} (+${en.adLeft} reklamla)`, `Dungeon · entries left today: ${en.free + en.bank} (+${en.adLeft} with ad)`);
    }
    const en = bossEntries(app.save);
    return T(`Boss Mutfağı · bugün kalan giriş: ${en.free + en.bank} (+${en.adLeft} reklamla)`, `Boss Kitchen · entries left today: ${en.free + en.bank} (+${en.adLeft} with ad)`);
  }
  modeResultLines(e, r) {
    const res = [r.tips ? T(`+${r.tips} bahşiş`, `+${r.tips} tips`) : '', r.parts ? T(`+${r.parts} parça`, `+${r.parts} parts`) : '', r.seals ? T(`+${r.seals} boss mührü`, `+${r.seals} boss seals`) : ''].filter(Boolean).join(' · ');
    const ch = this.chapter;
    if (!e.victory) {
      if (this.abandoned) return [T('Savaş bırakıldı: ödül yok.', 'Battle abandoned: no reward.')];
      if (ch.modeKind === 'tower') return [T('Kat geçilemedi: ilerleme korunur, ödül yok.', 'Floor failed: progress kept, no reward.')];
      return [T('Yenilgi — korunan kaynaklar:', 'Defeat — resources kept:'), res || T('yok', 'none')];
    }
    const out = [];
    if (r.star) out.push(T('★ Yeni yıldız! İlk zafer bonusu dahil', '★ New star! First win bonus included'));
    else if (ch.modeKind === 'challenge') out.push(T('Tekrar zaferi (yıldız alınmıştı)', 'Replay win (star already earned)'));
    if (ch.modeKind === 'tower') out.push(r.first ? T(`${ch.floor}. kat ilk kez geçildi`, `Floor ${ch.floor} cleared for the first time`) : T('Tekrar ödülü', 'Replay reward'));
    if (ch.modeKind === 'dungeon' && r.first) out.push(T('Bu zorlukta ilk zafer bonusu dahil', 'First clear bonus of this difficulty included'));
    if (ch.modeKind === 'boss' && r.first) out.push(T('Bu boss için ilk zafer bonusu dahil', 'First win bonus for this boss included'));
    out.push(res || T('ödül yok', 'no reward'));
    return out;
  }
  modeNext() {
    const ch = this.chapter;
    if (ch.modeKind === 'challenge' && ch.difficulty < 2 && challengeState(app.save, ch.family, ch.episode, ch.difficulty + 1) !== 'locked') {
      const id = challengeId(ch.family, ch.episode, ch.difficulty + 1);
      return { name: findChapter(id).name, go: () => this.handleLaunch(launchMode(this, id)) };
    }
    if (ch.modeKind === 'tower' && ch.floor < 100 && towerNext(app.save) === ch.floor + 1) {
      return { name: T(`Kat ${ch.floor + 1}`, `Floor ${ch.floor + 1}`), go: () => this.handleLaunch(launchMode(this, `TF_${ch.floor + 1}`)) };
    }
    if (ch.modeKind === 'dungeon' && ch.difficulty < 2 && app.save.p05?.dg?.cleared?.[ch.dungeonId]?.[ch.difficulty]) {
      const id = `DG_${ch.dungeonId}:${ch.difficulty + 1}`;
      return { name: findChapter(id).name, go: () => this.handleLaunch(launchMode(this, id)) };
    }
    return null;
  }

  handleLaunch(r) {
    if (!r.ok) {
      const msg = r.reason === 'energy' ? T('Enerji yetersiz — restorana dönülüyor', 'Not enough energy — returning to restaurant')
        : r.reason === 'entries' || r.reason === 'entries_ad' ? T('Bugünkü giriş hakkı bitti — restorana dönülüyor', 'No entries left today — returning to restaurant')
        : T('Level kilitli', 'Level locked');
      this.floatText(this.L.W / 2, this.L.H / 2, msg, '#ff8a7a', 20);
      this.time.delayedCall(1200, () => this.scene.start('Menu'));
    }
  }
}
