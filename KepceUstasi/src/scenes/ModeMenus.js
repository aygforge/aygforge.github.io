// V1.5 Phase 05 — mode screens (MenuScene mixin): Modes hub, Recipe Challenges (12 episodes × 5 families × 3
// difficulties, stars + star rewards), dungeons and Boss Kitchen (daily entries + one ad entry), Cauldron Tower
// (100 floors + milestones). Every start goes through StageLauncher.launchMode (same rule as the result screen).
import { app } from '../game/AppState.js';
import { LM_EN } from '../lang.js';
import { launchMode } from '../game/StageLauncher.js';
import { adService } from '../platform/AdService.js';
import { msToUtcReset } from '../systems/EnergyService.js';
import { stageByLevel, dungeonById } from '../data/stages.js';
import {
  CH, DG, BK, TW, EPISODES, DUNGEON_IDS, challengesUnlocked, challengeEpisodeOpen, challengeState, challengeId, challengeStars, episodeStars,
  totalStars, starMilestoneState, claimStarMilestone, readyStarMilestones, dungeonUnlocked, dungeonDiffState, dungeonEntries, dungeonReward,
  canWatchDungeonAd, grantAdEntry, bossKitchenUnlocked, bossChoices, bossEntries, canWatchBossAd, bossReward, p05State, towerUnlocked, towerBest,
  towerNext, towerFirstReward, TOWER_MILESTONES, towerMilestoneReward, towerMilestoneState, claimTowerMilestone, readyTowerMilestones, bossStageId,
  dungeonStageId, towerStageId,
} from '../systems/Modes.js';
import { episodeName } from '../data/modeStages.js';
import { SETS } from '../events/Cosmetics.js';
import { rewardLines } from './HomeMenu.js';
import { text, panel, button, COLORS } from '../ui/widgets.js';

const T = (tr, en) => (LM_EN ? en : tr);
const DIFF_SKIN = ['green', 'orange', 'purple'];
const resetH = () => Math.ceil(msToUtcReset(Date.now()) / 3600000);
const setLine = (id) => (id && SETS[id] ? T(`${SETS[id].name} (set)`, `${SETS[id].name} (set)`) : '');
const short = (r) => [...rewardLines(r), setLine(r.set)].filter(Boolean).join(' · ') || '—';

export const ModeMenus = {
  // shared start: a failed start explains why, the screen stays
  startMode(id, redraw) {
    const r = launchMode(this, id);
    if (r.ok) return;
    this.toast(r.reason === 'energy' ? T('Enerji yetersiz.', 'Not enough energy.')
      : r.reason === 'entries_ad' ? T('Ücretsiz giriş kalmadı: reklamla +1 giriş alabilirsin.', 'No free entries left: you can get +1 entry with an ad.')
      : r.reason === 'entries' ? T('Bugünkü giriş hakların bitti.', 'No entries left today.')
      : T('Kilitli.', 'Locked.'));
    redraw?.();
  },
  // +1 entry with a verified rewarded ad; a failed / cancelled ad changes nothing
  async adEntry(kind, id, placement, redraw) {
    if (adService.busy) return;
    const res = await adService.show(placement);
    const r = grantAdEntry(app.save, kind, id, res);
    if (r.ok) {
      app.persist();
      this.toast(T('+1 giriş hakkı alındı.', '+1 entry received.'));
    } else this.toast(r.reason === 'ad' ? T('Reklam tamamlanmadı: giriş verilmedi, hiçbir hak kullanılmadı.', 'Ad not completed: no entry granted, nothing was used.') : T('Şu anda alınamıyor.', 'Not available right now.'));
    redraw();
  },
  adLabel5(label) {
    return adService.isAvailable() ? label : `${label} — Android`;
  },

  // ------------------------------------------------------------------------------------------ hub
  openModes() {
    const save = app.save;
    const { c, top } = this.openOverlay(T('MODLAR', 'MODES'), 860);
    const W = this.W;
    const rows = [
      {
        name: T('Tarif Mücadeleleri', 'Recipe Challenges'), open: challengesUnlocked(save), lock: CH.unlockAfterLevel, skin: 'yellow',
        l1: T(`5 mücadele × 3 zorluk · her bölüm bitince açılır`, `5 challenges × 3 difficulties · open per finished episode`),
        l2: T(`Yıldız ${challengeStars(save)}/${totalStars()} · giriş ${CH.energyCost} enerji`, `Stars ${challengeStars(save)}/${totalStars()} · entry ${CH.energyCost} energy`),
        go: () => this.openChallenges(), dot: readyStarMilestones(save).length > 0,
      },
      {
        name: T('Zindanlar', 'Dungeons'), open: DUNGEON_IDS.some((id) => dungeonUnlocked(save, id)), lock: DG.unlock.gold_kitchen, skin: 'green',
        l1: T('Normal / Zor / Usta · bahşiş ve malzeme', 'Normal / Hard / Master · tips and parts'),
        l2: T(`Her zindan günde ${DG.freePerDay} ücretsiz + ${DG.adPerDay} reklamlı giriş · enerji yok`, `Each dungeon ${DG.freePerDay} free + ${DG.adPerDay} ad entry a day · no energy`),
        go: () => this.openDungeons5(),
      },
      {
        name: T('Boss Mutfağı', 'Boss Kitchen'), open: bossKitchenUnlocked(save), lock: BK.unlockAfterLevel, skin: 'orange',
        l1: T('Her gün yendiğin bosslardan 3 seçim · bahşiş, malzeme, mühür', 'Daily 3 picks from bosses you beat · tips, parts, seals'),
        l2: T(`Günde ${BK.freePerDay} ücretsiz + ${BK.adPerDay} reklamlı giriş · enerji yok`, `${BK.freePerDay} free + ${BK.adPerDay} ad entry a day · no energy`),
        go: () => this.openBossKitchen(),
      },
      {
        name: T('Kazan Kulesi', 'Cauldron Tower'), open: towerUnlocked(save), lock: TW.unlockAfterLevel, skin: 'purple',
        l1: T(`100 kat · her 5 katta ödül, her 10 katta boss`, `100 floors · reward every 5, boss every 10`),
        l2: T(`En yüksek kat ${towerBest(save)}/${TW.floors} · ${TW.energyCost} enerji`, `Best floor ${towerBest(save)}/${TW.floors} · ${TW.energyCost} energy`),
        go: () => this.openTower(), dot: readyTowerMilestones(save).length > 0,
      },
    ];
    rows.forEach((r, i) => {
      const y = top + 70 + i * 186;
      c.add(panel(this, 32, y, W - 64, 174, { fill: r.open ? 0x3d3447 : 0x2f2938, light: 0x51465d }));
      c.add(text(this, 50, y + 26, r.name, 21, r.open ? COLORS.cream : '#9a92a6', { ox: 0 }));
      c.add(text(this, 50, y + 60, r.open ? r.l1 : T(`L${r.lock} temizlenince açılır`, `Unlocks after clearing L${r.lock}`), 13, r.open ? '#e9dcc4' : '#ffb35a', { ox: 0, wrap: W - 110, align: 'left' }));
      if (r.open) c.add(text(this, 50, y + 90, r.l2, 13, '#9ef0ff', { ox: 0, wrap: W - 110, align: 'left' }));
      c.add(button(this, W / 2, y + 140, 260, 46, r.open ? T('AÇ', 'OPEN') : T('KİLİTLİ', 'LOCKED'), r.go, { size: 17, skin: r.open ? r.skin : 'grey', enabled: r.open, badge: r.open && r.dot }));
    });
  },

  // ------------------------------------------------------------------------------------------ Recipe Challenges
  openChallenges(ep = null) {
    const save = app.save;
    if (ep == null) ep = this.chEp || Math.max(1, Array.from({ length: EPISODES }, (_, i) => i + 1).filter((e) => challengeEpisodeOpen(save, e)).pop() || 1);
    ep = Math.max(1, Math.min(EPISODES, ep));
    this.chEp = ep;
    const { c, top, h } = this.openOverlay(T('TARİF MÜCADELELERİ', 'RECIPE CHALLENGES'), 900);
    const W = this.W;
    const redraw = () => this.openChallenges(ep);
    c.add(button(this, 60, top + 70, 56, 50, '◀', () => this.openChallenges(ep - 1), { size: 20, radius: 12, enabled: ep > 1 }));
    c.add(button(this, W - 60, top + 70, 56, 50, '▶', () => this.openChallenges(ep + 1), { size: 20, radius: 12, enabled: ep < EPISODES }));
    c.add(text(this, W / 2, top + 62, `${T('Bölüm', 'Episode')} ${ep} · ${episodeName(ep, stageByLevel)}`, 18, COLORS.cream, { wrap: W - 160 }));
    c.add(text(this, W / 2, top + 92, T(`Bu bölüm ${episodeStars(save, ep)}/15 ★ · toplam ${challengeStars(save)}/${totalStars()} ★`, `This episode ${episodeStars(save, ep)}/15 ★ · total ${challengeStars(save)}/${totalStars()} ★`), 14, '#ffd84a'));
    const open = challengeEpisodeOpen(save, ep);
    if (!open) {
      c.add(text(this, W / 2, top + 300, T(`Bölüm ${ep} bitince (L${ep * 10}) açılır.`, `Opens when episode ${ep} is finished (L${ep * 10}).`), 18, '#ffb35a', { wrap: W - 100 }));
    } else {
      const rowH = Math.min(132, Math.floor((h - 250) / 5)); // fits 360x640 and taller screens
      CH.families.forEach((f, i) => {
        const y = top + 116 + i * rowH;
        c.add(panel(this, 28, y, W - 56, rowH - 8, { fill: 0x3d3447, light: 0x51465d }));
        c.add(text(this, 44, y + 20, T(f.tr, f.en), 18, COLORS.cream, { ox: 0 }));
        c.add(text(this, 44, y + 44, T(f.ruleTr, f.ruleEn), 12, '#d8c9b0', { ox: 0, wrap: W - 100, align: 'left' }));
        CH.difficulties.forEach((d, k) => {
          const st = challengeState(save, f.id, ep, k);
          const bw = (W - 96) / 3;
          const x = 44 + bw / 2 + k * (bw + 4);
          const label = `${T(d.tr, d.en)} ${st === 'done' ? '★' : st === 'locked' ? '' : '☆'}`;
          c.add(button(this, x, y + rowH - 34, bw, 40, label, () => this.startMode(challengeId(f.id, ep, k), redraw), { size: 15, skin: st === 'locked' ? 'grey' : DIFF_SKIN[k], enabled: st !== 'locked' }));
        });
      });
    }
    c.add(text(this, W / 2, top + h - 122, T(`Giriş ${CH.energyCost} enerji · ilk zafer 1 yıldız + bonus · tekrar serbest · yenilgide öldürme bahşişi korunur`, `Entry ${CH.energyCost} energy · first win 1 star + bonus · free replays · kill tips kept on defeat`), 12, '#b7a9c4', { wrap: W - 80 }));
    c.add(button(this, W / 2, top + h - 76, 300, 46, T(`YILDIZ ÖDÜLLERİ (${readyStarMilestones(save).length})`, `STAR REWARDS (${readyStarMilestones(save).length})`), () => this.openStarRewards(), { size: 16, skin: 'yellow', badge: readyStarMilestones(save).length > 0 }));
  },
  openStarRewards() {
    const save = app.save;
    const { c, top, h } = this.openOverlay(T('YILDIZ ÖDÜLLERİ', 'STAR REWARDS'), 900);
    const W = this.W;
    const stars = challengeStars(save);
    c.add(text(this, W / 2, top + 64, T(`Yıldız: ${stars}/${totalStars()}`, `Stars: ${stars}/${totalStars()}`), 20, '#ffd84a'));
    CH.starMilestones.forEach((m, i) => {
      const y = top + 92 + i * 62;
      const st = starMilestoneState(save, m);
      c.add(panel(this, 28, y, W - 56, 56, { fill: st === 'ready' ? 0x4a3a20 : 0x3d3447, light: 0x51465d }));
      c.add(text(this, 44, y + 28, `${m.stars} ★`, 17, COLORS.cream, { ox: 0 }));
      c.add(text(this, 110, y + 28, short(m), 12, '#e9dcc4', { ox: 0, wrap: W - 290, align: 'left' }));
      if (st === 'claimed') c.add(text(this, W - 96, y + 28, T('ALINDI ✓', 'CLAIMED ✓'), 14, '#8be07a'));
      else if (st === 'locked') c.add(text(this, W - 96, y + 28, `${stars}/${m.stars}`, 14, '#ffb35a'));
      else c.add(button(this, W - 96, y + 28, 110, 42, T('AL', 'CLAIM'), () => this.claimAndShow(() => claimStarMilestone(app.save, m.stars), () => this.openStarRewards()), { size: 16, skin: 'green' }));
    });
    c.add(button(this, W / 2, top + h - 60, 240, 46, T('MÜCADELELER', 'CHALLENGES'), () => this.openChallenges(), { size: 16 }));
  },

  // ------------------------------------------------------------------------------------------ dungeons
  openDungeons5() {
    const save = app.save;
    const { c, top, h } = this.openOverlay(T('ZİNDANLAR', 'DUNGEONS'), 820);
    const W = this.W;
    const redraw = () => this.openDungeons5();
    c.add(text(this, W / 2, top + 62, T(`Enerji yok · günlük giriş · sıfırlanma UTC ~${resetH()} sa`, `No energy · daily entries · reset in ~${resetH()} h (UTC)`), 13, '#d8c9b0'));
    DUNGEON_IDS.forEach((id, i) => {
      const dg = dungeonById(id);
      const y = top + 90 + i * 300;
      const open = dungeonUnlocked(save, id);
      c.add(panel(this, 28, y, W - 56, 288, { fill: open ? 0x3d3447 : 0x2f2938, light: 0x51465d }));
      c.add(text(this, 44, y + 24, dg.name, 20, open ? COLORS.cream : '#9a92a6', { ox: 0 }));
      if (!open) {
        c.add(text(this, W / 2, y + 140, T(`L${DG.unlock[id]} temizlenince açılır`, `Unlocks after clearing L${DG.unlock[id]}`), 16, '#ffb35a'));
        return;
      }
      const en = dungeonEntries(save, id);
      c.add(text(this, 44, y + 56, T(`Giriş: ${en.free} ücretsiz${en.bank ? ` + ${en.bank} reklam` : ''} · reklam hakkı ${en.adLeft}/${DG.adPerDay}`, `Entries: ${en.free} free${en.bank ? ` + ${en.bank} ad` : ''} · ad entry ${en.adLeft}/${DG.adPerDay}`), 13, '#9ef0ff', { ox: 0 }));
      DG.difficulties.forEach((d, k) => {
        const st = dungeonDiffState(save, id, k);
        const r = dungeonReward(save, id, k);
        const yy = y + 96 + k * 56;
        c.add(text(this, 44, yy, `${T(d.tr, d.en)}${st === 'done' ? ' ✓' : ''}`, 16, st === 'locked' ? '#9a92a6' : COLORS.cream, { ox: 0 }));
        c.add(text(this, 150, yy, st === 'locked' ? T('önceki zorluğu kazan', 'win the previous difficulty') : short(r), 12, '#e9dcc4', { ox: 0, wrap: W - 330, align: 'left' }));
        c.add(button(this, W - 100, yy, 120, 44, T('GİR', 'ENTER'), () => this.startMode(dungeonStageId(id, k), redraw), { size: 16, skin: st === 'locked' ? 'grey' : DIFF_SKIN[k], enabled: st !== 'locked' && en.free + en.bank > 0 }));
      });
      c.add(button(this, W / 2, y + 258, 340, 42, this.adLabel5(T('+1 GİRİŞ (reklam)', '+1 ENTRY (ad)')), () => this.adEntry('dungeon', id, DG.adPlacement, redraw), { size: 14, skin: 'yellow', enabled: adService.isAvailable() && canWatchDungeonAd(save, id) }));
    });
    c.add(text(this, W / 2, top + h - 40, T('Yenilgide tamamlanan dalgalara göre ödülün bir kısmı korunur.', 'On defeat a share of the reward is kept for the waves completed.'), 12, '#b7a9c4', { wrap: W - 80 }));
  },

  // ------------------------------------------------------------------------------------------ Boss Kitchen
  openBossKitchen() {
    const save = app.save;
    const { c, top, h } = this.openOverlay(T('BOSS MUTFAĞI', 'BOSS KITCHEN'), 820);
    const W = this.W;
    const redraw = () => this.openBossKitchen();
    const en = bossEntries(save);
    const picks = bossChoices(save);
    c.add(text(this, W / 2, top + 62, T(`Bugünün seçenekleri: yalnız yendiğin bosslar · UTC ~${resetH()} sa`, `Today's picks: only bosses you beat · ~${resetH()} h (UTC)`), 13, '#d8c9b0', { wrap: W - 80 }));
    c.add(text(this, W / 2, top + 92, T(`Giriş: ${en.free} ücretsiz${en.bank ? ` + ${en.bank} reklam` : ''} · reklam hakkı ${en.adLeft}/${BK.adPerDay}`, `Entries: ${en.free} free${en.bank ? ` + ${en.bank} ad` : ''} · ad entry ${en.adLeft}/${BK.adPerDay}`), 14, '#9ef0ff'));
    const firstWins = p05State(save).bk.firstWins;
    picks.forEach((lvl, i) => {
      const st = stageByLevel(lvl);
      const r = bossReward(lvl);
      const y = top + 122 + i * 170;
      c.add(panel(this, 28, y, W - 56, 158, { fill: 0x3d3447, light: 0x51465d }));
      c.add(this.add.image(84, y + 70, st.dish || 'dish_menemen').setScale(2.2));
      c.add(text(this, 140, y + 26, `${st.finalName}`, 19, COLORS.cream, { ox: 0 }));
      c.add(text(this, 140, y + 54, `${T('Bölüm', 'Episode')} ${lvl / 10} · L${lvl}`, 13, '#d8c9b0', { ox: 0 }));
      c.add(text(this, 140, y + 82, short({ tips: r.tips, parts: r.parts, seals: r.seals }), 12, '#e9dcc4', { ox: 0, wrap: W - 200, align: 'left' }));
      c.add(text(this, 140, y + 106, firstWins.includes(lvl) ? T('İlk zafer bonusu alındı', 'First win bonus taken') : T(`İlk zafer: +${r.firstTips} bahşiş +${r.firstSeals} mühür`, `First win: +${r.firstTips} tips +${r.firstSeals} seal`), 12, firstWins.includes(lvl) ? '#8be07a' : '#ffd84a', { ox: 0 }));
      c.add(button(this, W - 100, y + 128, 130, 42, T('SAVAŞ', 'FIGHT'), () => this.startMode(bossStageId(lvl), redraw), { size: 16, skin: 'orange', enabled: en.free + en.bank > 0 }));
    });
    c.add(button(this, W / 2, top + h - 96, 340, 46, this.adLabel5(T('+1 GİRİŞ (reklam)', '+1 ENTRY (ad)')), () => this.adEntry('boss', 'boss', BK.adPlacement, redraw), { size: 14, skin: 'yellow', enabled: adService.isAvailable() && canWatchBossAd(save) }));
    c.add(text(this, W / 2, top + h - 50, T(`Boss mührü: ${save.bossSeals || 0} · toplam Boss Mutfağı zaferi ${p05State(save).bk.wins}`, `Boss seals: ${save.bossSeals || 0} · Boss Kitchen wins ${p05State(save).bk.wins}`), 13, '#b7a9c4'));
  },

  // ------------------------------------------------------------------------------------------ Cauldron Tower
  openTower(pg = null) {
    const save = app.save;
    const best = towerBest(save);
    const per = 5;
    const pages = TOWER_MILESTONES.length / per;
    if (pg == null) pg = Math.min(pages - 1, Math.floor(Math.max(0, TOWER_MILESTONES.findIndex((f) => towerMilestoneState(save, f) !== 'claimed')) / per));
    pg = Math.max(0, Math.min(pages - 1, pg));
    const { c, top, h } = this.openOverlay(T('KAZAN KULESİ', 'CAULDRON TOWER'), 880);
    const W = this.W;
    const redraw = () => this.openTower(pg);
    const next = towerNext(save);
    c.add(text(this, W / 2, top + 66, T(`En yüksek kat: ${best}/${TW.floors}`, `Best floor: ${best}/${TW.floors}`), 22, '#ffd84a'));
    c.add(text(this, W / 2, top + 98, T('Sıralı açılır · sıfırlanma yok · her kat ilk zaferde ödül verir', 'Floors open in order · no reset · each floor pays on its first win'), 13, '#d8c9b0', { wrap: W - 80 }));
    if (best < TW.floors) {
      const fr = towerFirstReward(next);
      const kind = next % 10 === 0 ? T('BOSS', 'BOSS') : next % 5 === 0 ? T('güç duvarı', 'power wall') : T('normal', 'normal');
      c.add(panel(this, 28, top + 124, W - 56, 140, { fill: 0x3d3447, light: 0x51465d }));
      c.add(text(this, 44, top + 152, T(`Sıradaki: ${next}. kat · ${kind}`, `Next: floor ${next} · ${kind}`), 19, COLORS.cream, { ox: 0 }));
      c.add(text(this, 44, top + 182, T(`İlk zafer: ${short(fr)}`, `First win: ${short(fr)}`), 13, '#e9dcc4', { ox: 0 }));
      c.add(button(this, W / 2, top + 230, 300, 48, T(`${next}. KAT (${TW.energyCost} enerji)`, `FLOOR ${next} (${TW.energyCost} energy)`), () => this.startMode(towerStageId(next), redraw), { size: 17, skin: 'purple' }));
    } else c.add(text(this, W / 2, top + 190, T('Kulenin zirvesindesin! Yeni katlar ileride eklenebilir.', 'You reached the top! More floors may come later.'), 17, '#8be07a', { wrap: W - 80 }));
    if (best > 0) c.add(button(this, W / 2, top + 296, 300, 44, T(`${best}. katı tekrar oyna (+${TW.replayTips} bahşiş)`, `Replay floor ${best} (+${TW.replayTips} tips)`), () => this.startMode(towerStageId(best), redraw), { size: 14, skin: 'grey' }));
    c.add(text(this, W / 2, top + 346, T('Kat ödülleri', 'Floor rewards'), 18, COLORS.cream));
    TOWER_MILESTONES.slice(pg * per, pg * per + per).forEach((f, i) => {
      const y = top + 370 + i * 74;
      const st = towerMilestoneState(save, f);
      c.add(panel(this, 28, y, W - 56, 66, { fill: st === 'ready' ? 0x4a3a20 : 0x3d3447, light: 0x51465d }));
      c.add(text(this, 44, y + 33, T(`${f}. kat`, `Floor ${f}`), 16, COLORS.cream, { ox: 0 }));
      c.add(text(this, 130, y + 33, short(towerMilestoneReward(f)), 12, '#e9dcc4', { ox: 0, wrap: W - 310, align: 'left' }));
      if (st === 'claimed') c.add(text(this, W - 96, y + 33, T('ALINDI ✓', 'CLAIMED ✓'), 14, '#8be07a'));
      else if (st === 'locked') c.add(text(this, W - 96, y + 33, `${best}/${f}`, 14, '#ffb35a'));
      else c.add(button(this, W - 96, y + 33, 110, 42, T('AL', 'CLAIM'), () => this.claimAndShow(() => claimTowerMilestone(app.save, f), redraw), { size: 16, skin: 'green' }));
    });
    c.add(button(this, 70, top + h - 70, 56, 48, '◀', () => this.openTower(pg - 1), { size: 20, radius: 12, enabled: pg > 0 }));
    c.add(button(this, W - 70, top + h - 70, 56, 48, '▶', () => this.openTower(pg + 1), { size: 20, radius: 12, enabled: pg < pages - 1 }));
    c.add(text(this, W / 2, top + h - 70, `${pg + 1}/${pages} · ${T('hazır', 'ready')} ${readyTowerMilestones(save).length}`, 14, '#b7a9c4'));
  },
};

export function installModeMenus(cls) {
  Object.assign(cls.prototype, ModeMenus);
}
