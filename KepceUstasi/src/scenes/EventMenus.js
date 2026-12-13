// Seasonal event UI for the main menu (mixed into MenuScene): entry button, event hub, level map, shop, daily
// quests, wardrobe, menu snowfall and the debug panel (debug builds only). Season-agnostic: everything comes from
// the event config + manifest.
import { app } from '../game/AppState.js';
import { LM_EN } from '../lang.js';
import { DEBUG_TOOLS } from '../debugFlag.js';
import { text, panel, button, pill, badge, COLORS } from '../ui/widgets.js';
import { audio } from '../platform/AudioService.js';
import { EVENT_CONFIGS, L, eventState, effectiveNow, isEventUnlocked, timeLeftMs, shopOpen, setDebugOverride, debugOverride, eventStage } from '../events/EventManager.js';
import { eventSave, questView, claimQuest, shopItems, buyItem, levelUnlocked, settleEndedEvent } from '../events/EventProgress.js';
import { COSMETICS, SETS, CATEGORIES, RARITY_COLOR, cosmeticsSave, owns, equip, unequip, equipSet, equippedId, isEquipped, chefLayers, grantCosmetic } from '../events/Cosmetics.js';
import { applyRender, audioKey } from '../events/EventAssets.js';
import { launchEventLevel } from '../game/StageLauncher.js';

const T = (tr, en) => (LM_EN ? en : tr);
const CAT_NAME = { hat: T('Şapka', 'Hat'), apron: T('Önlük', 'Apron'), outfit: T('Kıyafet', 'Outfit'), ladle: T('Kepçe', 'Ladle'), cauldron: T('Kazan', 'Cauldron'), projectile: T('Atış efekti', 'Shot effect'), kitchen: T('Mutfak', 'Kitchen') };
const RARITY_NAME = { common: T('Sıradan', 'Common'), rare: T('Nadir', 'Rare'), epic: T('Epik', 'Epic'), legendary: T('Efsanevi', 'Legendary') };
export function fmtLeft(ms) {
  const m = Math.floor(ms / 60000);
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  const mm = m % 60;
  return d > 0 ? T(`${d}g ${h}s`, `${d}d ${h}h`) : h > 0 ? T(`${h}s ${mm}dk`, `${h}h ${mm}m`) : T(`${mm}dk`, `${mm}m`);
}
// entry visible while the event runs, and afterwards only while its shop is still open (shopCloseAt)
const cfgNow = () =>
  EVENT_CONFIGS.find((c) => {
    const n = effectiveNow(app.save, c);
    return eventState(c, n) === 'active' || (eventState(c, n) === 'ended' && shopOpen(c, n) && app.save.events?.[c.eventId]);
  }) || null;
const isLive = (cfg) => eventState(cfg, effectiveNow(app.save, cfg)) === 'active';

export const EventMenus = {
  // ---------------------------------------------------------------- main menu hooks
  // V1.5 Phase 02: with { buttonless: true } the menu only settles ended events and gets the entry state back; the
  // entry itself is the EVENTS tab (openEventsTab).
  addEventEntry(y0, opts = {}) {
    // finished events: earned-but-unclaimed rewards are delivered once
    for (const c of EVENT_CONFIGS) {
      const r = settleEndedEvent(app.save, c);
      if (r.settled) {
        app.persist();
        if (r.snowflakes) this.time.delayedCall(400, () => this.toast(T(`${L(c.name)} bitti: alınmamış ${r.snowflakes} kar tanesi hesabına eklendi.`, `${L(c.name)} ended: ${r.snowflakes} unclaimed snowflakes were added.`)));
      }
    }
    const cfg = cfgNow();
    if (DEBUG_TOOLS) button(this, 34, 92, 56, 34, 'DBG', () => this.openDebugPanel(), { size: 13, skin: 'purple', radius: 10 });
    if (!cfg) return { cfg: null, dot: false };
    const ev = eventSave(app.save, cfg);
    const open = isEventUnlocked(app.save, cfg);
    const q = open ? questView(app.save, cfg).quests : [];
    const dot = open && isLive(cfg) && q.some((x) => x.done && !x.claimed);
    if (opts.buttonless) return { cfg, open, dot };
    button(this, 52, y0 - 112, 84, 84, open ? T('ETKİNLİK', 'EVENT') : `L${cfg.unlockLevel}`, () => this.openEvent(cfg), { skin: 'red', icon: this.textures.exists(cfg.visualTheme.eventButton) ? cfg.visualTheme.eventButton : 'ic_star', iconScale: 3, size: 12, radius: 16, badge: dot });
    if (ev && open) text(this, 52, y0 - 166, fmtLeft(timeLeftMs(cfg, effectiveNow(app.save, cfg))), 12, '#bfeaff', { strokeThickness: 3 });
  },
  // EVENTS tab: the running event (or its still-open shop) opens its hub; otherwise an honest status screen —
  // upcoming events with their start date, nothing else (no fake buttons).
  openEventsTab() {
    const cfg = cfgNow();
    if (cfg && isEventUnlocked(app.save, cfg)) return this.openEvent(cfg);
    const { c, top } = this.openOverlay(T('ETKİNLİKLER', 'EVENTS'), 560);
    const W = this.W;
    let y = top + 90;
    const fmtDate = (iso) => new Date(iso).toLocaleDateString(LM_EN ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    const list = EVENT_CONFIGS.filter((x) => x.enabled !== false);
    if (!list.length) c.add(text(this, W / 2, y, T('Şu anda etkinlik yok.\nYeni etkinlikler başladığında burada görünür.', 'No events right now.\nNew events appear here when they start.'), 18, COLORS.cream, { wrap: W - 100 }));
    for (const x of list) {
      const st = eventState(x, effectiveNow(app.save, x));
      const line = st === 'upcoming'
        ? T(`${fmtDate(x.startAt)} tarihinde başlar.`, `Starts on ${fmtDate(x.startAt)}.`)
        : st === 'active'
          ? T(`Devam ediyor · L${x.unlockLevel} geçilince açılır.`, `Running · unlocks after clearing L${x.unlockLevel}.`)
          : T('Sona erdi.', 'Ended.');
      c.add(panel(this, 40, y - 20, W - 80, 130, { fill: 0x3d3447, light: 0x51465d }));
      c.add(text(this, W / 2, y + 8, L(x.name), 22, '#ffd84a'));
      c.add(text(this, W / 2, y + 44, line, 15, COLORS.cream, { wrap: W - 120 }));
      if (st === 'upcoming') c.add(text(this, W / 2, y + 76, T(`Katılım: L${x.unlockLevel} sonrası`, `Entry: after L${x.unlockLevel}`), 14, '#9ef0ff'));
      y += 150;
    }
  },
  addSeasonalMenu() {
    const cfg = cfgNow();
    if (!cfg || !cfg.visualTheme.menuSnow) return;
    const ov = cfg.visualTheme.menuOverlay;
    if (this.textures.exists(ov)) applyRender(this.add.image(0, 56, ov).setOrigin(0).setDepth(1), ov);
    if (app.save.settings.lowMotion || !this.textures.exists('winter_fx_snowflake')) return;
    for (let i = 0; i < 22; i++) {
      const s = this.add.image(Math.random() * this.W, -10, 'winter_fx_snowflake').setDepth(2).setAlpha(0.8);
      applyRender(s, 'winter_fx_snowflake', 0.6 + Math.random() * 0.6);
      this.tweens.add({ targets: s, y: this.H + 10, x: `+=${Math.random() * 60 - 30}`, angle: 360, duration: 6000 + Math.random() * 5000, delay: Math.random() * 6000, repeat: -1 });
    }
  },

  // ---------------------------------------------------------------- hub
  openEvent(cfg) {
    const { c, top, h } = this.openOverlay(L(cfg.name), 860);
    const now = effectiveNow(app.save, cfg);
    const ev = eventSave(app.save, cfg);
    if (this.textures.exists(cfg.visualTheme.logo)) c.add(applyRender(this.add.image(this.W / 2, top + 92, cfg.visualTheme.logo), cfg.visualTheme.logo, 1.1));
    c.add(text(this, this.W / 2, top + 92, L(cfg.name), 22, '#ffffff'));
    const left = text(this, this.W / 2, top + 140, '', 16, '#bfeaff');
    const tick = () => left.active && left.setText(`${T('Kalan süre', 'Time left')}: ${fmtLeft(timeLeftMs(cfg, Math.max(Date.now(), now)))}`);
    tick();
    this.time.addEvent({ delay: 1000, loop: true, callback: tick });
    c.add(left);
    if (!isEventUnlocked(app.save, cfg)) {
      c.add(text(this, this.W / 2, top + 220, T(`Etkinlik, normal oyunun 3. bölümünü (L${cfg.unlockLevel}) bitirince açılır.`, `The event opens after you finish chapter 3 (L${cfg.unlockLevel}).`), 17, '#ffffff', { wrap: this.W - 110 }));
      c.add(text(this, this.W / 2, top + 300, L(cfg.story), 14, '#d8c9b0', { wrap: this.W - 110 }));
      return;
    }
    c.add(pill(this, this.W / 2 - 80, top + 182, 160, 'winter_ui_snowflake', ev.snowflakes, { color: '#bfeaff', iconScale: 2 }));
    const done = cfg.levels.filter((lv) => ev.levels[lv.n]?.cleared).length;
    const qv = questView(app.save, cfg);
    const qd = qv.quests.filter((x) => !x.catchUp && x.claimed).length;
    c.add(text(this, this.W / 2, top + 230, `${T('Bölümler', 'Levels')}: ${done}/${cfg.levels.length}   ·   ${T('Bugünkü görevler', "Today's quests")}: ${qd}/${cfg.dailyQuests.perDay}`, 16, '#ffffff'));
    const bar = this.add.graphics();
    bar.fillStyle(COLORS.panelEdge, 1);
    bar.fillRoundedRect(70, top + 250, this.W - 140, 14, 7);
    bar.fillStyle(0x5ccf3e, 1);
    if (done) bar.fillRoundedRect(70, top + 250, ((this.W - 140) * done) / cfg.levels.length, 14, 7);
    c.add(bar);
    // big final reward
    const set = SETS[cfg.rewards.finalReward];
    c.add(panel(this, 40, top + 280, this.W - 80, 190, { fill: 0x2a223f, radius: 20 }));
    c.add(text(this, this.W / 2, top + 304, `${T('Büyük ödül', 'Grand prize')}: ${set.name}`, 16, '#ffb35a', { wrap: this.W - 110 }));
    set.pieces.forEach((id, i) => {
      const d = COSMETICS[id];
      const x = this.W / 2 + (i - 1.5) * 106;
      if (this.textures.exists(d.assetKey)) c.add(applyRender(this.add.image(x, top + 380, d.assetKey), d.assetKey, d.category === 'outfit' ? 0.5 : 0.9));
      if (owns(app.save, id)) c.add(text(this, x, top + 440, '✓', 20, '#5ccf3e'));
    });
    c.add(text(this, this.W / 2, top + 456, ev.finalReward ? T('Kazanıldı!', 'Earned!') : T(`Final bossunu yen (Bölüm ${cfg.rewards.finalLevel})`, `Beat the final boss (level ${cfg.rewards.finalLevel})`), 13, ev.finalReward ? '#5ccf3e' : '#d8c9b0'));
    const live = isLive(cfg);
    const btns = [
      [T('BÖLÜMLER', 'LEVELS'), () => this.openEventLevels(cfg), 'red', false, live],
      [T('MAĞAZA', 'SHOP'), () => this.openEventShop(cfg), 'yellow', false, true],
      [T('GÖREVLER', 'QUESTS'), () => this.openEventQuests(cfg), 'green', live && qv.quests.some((x) => x.done && !x.claimed), live],
      [T('GARDIROP', 'WARDROBE'), () => this.openWardrobe(cfg), 'blue', false, true],
    ];
    btns.forEach(([label, go, skin, dot, enabled], i) => c.add(button(this, this.W / 2 + (i % 2 ? 110 : -110), top + 530 + Math.floor(i / 2) * 84, 200, 64, label, go, { size: 20, skin, badge: !!dot, enabled })));
    if (!live) c.add(text(this, this.W / 2, top + 492, T('Etkinlik bitti. Mağaza kapanana kadar açık; kozmetiklerin kalıcı.', 'The event has ended. The shop stays open until it closes; your cosmetics are permanent.'), 13, '#ffd84a', { wrap: this.W - 90 }));
    c.add(text(this, this.W / 2, top + h - 104, L(cfg.story), 12, '#d8c9b0', { wrap: this.W - 100 }));
  },

  // ---------------------------------------------------------------- level map
  openEventLevels(cfg) {
    const { c, top } = this.openOverlay(T('ETKİNLİK BÖLÜMLERİ', 'EVENT LEVELS'), 860);
    const ev = eventSave(app.save, cfg);
    if (this.textures.exists('winter_ui_map')) c.add(applyRender(this.add.image(this.W / 2, top + 400, 'winter_ui_map'), 'winter_ui_map', 1.08).setAlpha(0.55));
    c.add(text(this, this.W / 2, top + 70, `${T('Giriş', 'Entry')}: ${cfg.energyCost} ${T('enerji', 'energy')} · ${T('İlk galibiyet', 'First win')} +${cfg.rewards.eventFirstWin} · ${T('Tekrar', 'Replay')} +${cfg.rewards.eventReplayWin}`, 13, '#ffffff', { wrap: this.W - 90 }));
    cfg.levels.forEach((lv, i) => {
      const n = lv.n;
      const x = this.W / 2 + (i % 2 ? 100 : -100);
      const y = top + 740 - i * 66;
      const open = levelUnlocked(app.save, cfg, n);
      const cleared = ev.levels[n]?.cleared;
      const boss = lv.final.type === 'boss';
      c.add(button(this, x, y, 200, 54, open ? `${n}. ${L(lv.name)}` : `${n}. ${T('KİLİT', 'LOCKED')}`, () => this.playEventLevel(cfg, n), { size: 13, skin: !open ? 'grey' : boss ? 'red' : cleared ? 'green' : 'orange', enabled: open, radius: 14 }));
      if (cleared) c.add(text(this, x + 108, y - 16, '★', 18, '#ffd84a'));
    });
  },
  playEventLevel(cfg, n) {
    audio.play('click');
    const r = launchEventLevel(this, cfg.eventId, n);
    if (!r.ok) this.toast(r.reason === 'energy' ? T('Enerji yetersiz.', 'Not enough energy.') : r.reason === 'closed' ? T('Etkinlik kapalı.', 'The event is closed.') : T('Bu bölüm kilitli.', 'This level is locked.'));
  },

  // ---------------------------------------------------------------- shop
  openEventShop(cfg) {
    const { c, top } = this.openOverlay(T('ETKİNLİK MAĞAZASI', 'EVENT SHOP'), 860);
    const ev = eventSave(app.save, cfg);
    const openShop = shopOpen(cfg, effectiveNow(app.save, cfg));
    c.add(pill(this, this.W / 2 - 80, top + 76, 160, 'winter_ui_snowflake', ev.snowflakes, { color: '#bfeaff', iconScale: 2 }));
    c.add(text(this, this.W / 2, top + 108, openShop ? T('Kar taneleri yalnız oynayarak kazanılır; satın alınamaz.', 'Snowflakes are earned by playing only; they cannot be bought.') : T('Mağaza kapandı. Sahip olduğun kozmetikler kalıcıdır.', 'The shop is closed. Cosmetics you own are permanent.'), 12, '#d8c9b0', { wrap: this.W - 90 }));
    shopItems(app.save, cfg).forEach((it, i) => {
      const y = top + 130 + i * 112;
      const d = it.def;
      c.add(panel(this, 36, y, this.W - 72, 100, { fill: 0x2a223f, radius: 18 }));
      if (this.textures.exists(d.assetKey)) c.add(applyRender(this.add.image(92, y + 50, d.assetKey), d.assetKey, d.category === 'cauldron' ? 0.16 : d.category === 'kitchen' ? 0.14 : d.category === 'projectile' ? 2 : 1).setOrigin(0.5));
      c.add(text(this, 150, y + 30, d.name, 17, '#ffffff', { ox: 0 }));
      c.add(text(this, 150, y + 56, `${RARITY_NAME[d.rarity]} · ${CAT_NAME[d.category]}`, 13, RARITY_COLOR[d.rarity], { ox: 0 }));
      c.add(text(this, 150, y + 78, `❄ ${it.price}`, 15, '#bfeaff', { ox: 0 }));
      let label;
      let skin = 'yellow';
      let enabled = true;
      let go;
      if (it.owned && isEquipped(app.save, it.id)) [label, enabled, skin] = [T('KUŞANILDI', 'EQUIPPED'), false, 'green'];
      else if (it.owned) [label, skin, go] = [T('KUŞAN', 'EQUIP'), 'green', () => { equip(app.save, it.id); app.persist(); this.openEventShop(cfg); }];
      else if (!openShop) [label, enabled] = [T('KAPALI', 'CLOSED'), false];
      else if (!it.affordable) [label, enabled] = [T('YETERSİZ', 'NOT ENOUGH'), false];
      else [label, go] = [T('SATIN AL', 'BUY'), () => {
        const r = buyItem(app.save, cfg, it.id, Date.now());
        if (r.ok) {
          app.persist(); // balance, purchase and cosmetic in one write
          audio.play('coin');
          this.openEventShop(cfg);
        } else this.toast(T('Satın alınamadı.', 'Could not buy.'));
      }];
      c.add(button(this, this.W - 100, y + 50, 120, 46, label, go, { size: 14, skin, enabled }));
    });
  },

  // ---------------------------------------------------------------- daily quests
  openEventQuests(cfg) {
    const { c, top } = this.openOverlay(T('GÜNLÜK GÖREVLER', 'DAILY QUESTS'), 760);
    const qv = questView(app.save, cfg);
    c.add(text(this, this.W / 2, top + 72, `${T('Yenilenme', 'Refresh in')}: ${fmtLeft(qv.resetInMs)} · ${T('Görev başına', 'Each')} +${cfg.rewards.dailyQuest} ❄`, 14, '#bfeaff'));
    if (!eventSave(app.save, cfg).quests.everClaimed) c.add(text(this, this.W / 2, top + 96, T('İlk görev ödülü: Yılbaşı Şef Şapkası!', 'First quest bonus: Holiday Chef Hat!'), 13, '#ffd84a'));
    qv.quests.forEach((q, i) => {
      const y = top + 120 + i * 96;
      c.add(panel(this, 36, y, this.W - 72, 84, { fill: 0x2a223f, radius: 16 }));
      c.add(text(this, 52, y + 20, `${q.catchUp ? T('[Telafi] ', '[Catch-up] ') : ''}${q.name}`, 13, '#ffffff', { ox: 0, wrap: this.W - 230, align: 'left' }));
      const w = this.W - 240;
      const g = this.add.graphics();
      g.fillStyle(COLORS.panelEdge, 1);
      g.fillRoundedRect(52, y + 50, w, 14, 7);
      g.fillStyle(q.done ? 0x5ccf3e : 0x3fb6f0, 1);
      if (q.progress) g.fillRoundedRect(52, y + 50, (w * Math.min(q.progress, q.target)) / q.target, 14, 7);
      c.add(g);
      c.add(text(this, 52 + w / 2, y + 57, `${Math.min(q.progress, q.target)}/${q.target}`, 11, '#ffffff', { strokeThickness: 3 }));
      c.add(button(this, this.W - 100, y + 42, 110, 46, q.claimed ? T('ALINDI', 'CLAIMED') : q.done ? `+${q.reward} ❄` : T('DEVAM', 'IN PROGRESS'), () => {
        const r = claimQuest(app.save, cfg, q.id, Date.now());
        if (r.ok) {
          app.persist();
          audio.play('coin');
          if (r.cosmetic) this.toast(T('Yılbaşı Şef Şapkası kazandın! Gardıroptan kuşan.', 'You earned the Holiday Chef Hat! Equip it in the Wardrobe.'));
          this.openEventQuests(cfg);
        }
      }, { size: 12, skin: q.done && !q.claimed ? 'green' : 'grey', enabled: q.done && !q.claimed }));
    });
    if (!qv.quests.length) c.add(text(this, this.W / 2, top + 200, T('Etkinlik bittiği için yeni görev yok.', 'No new quests: the event is over.'), 16, '#ffffff'));
  },

  // ---------------------------------------------------------------- wardrobe (works after the event too)
  // Superseded in V1.4.x by CosmeticShop.openWardrobe (installed after this mixin; kept like in the VC18 bundle).
  openWardrobe(cfg = null) {
    const { c, top } = this.openOverlay(T('GARDIROP', 'WARDROBE'), 860);
    const chef = this.add.image(this.W / 2, top + 150, 'chef').setScale(4);
    c.add(chef);
    chefLayers(app.save, this, chef).forEach((l) => c.add(l));
    c.add(text(this, this.W / 2, top + 232, T('Kozmetikler yalnız görünümü değiştirir.', 'Cosmetics change the look only.'), 12, '#d8c9b0'));
    const cs = cosmeticsSave(app.save);
    CATEGORIES.forEach((cat, i) => {
      const y = top + 262 + i * 62;
      const options = [null, ...Object.keys(COSMETICS).filter((id) => COSMETICS[id].category === cat && cs.owned[id])];
      const cur = equippedId(app.save, cat);
      const k = Math.max(0, options.indexOf(cur));
      c.add(panel(this, 36, y, this.W - 72, 54, { fill: 0x2a223f, radius: 14 }));
      c.add(text(this, 52, y + 27, CAT_NAME[cat], 14, '#bfeaff', { ox: 0 }));
      const name = cur ? COSMETICS[cur].name : T('Standart', 'Default');
      c.add(text(this, this.W / 2 + 20, y + 27, `${name}${options.length > 1 ? ` (${k + 1}/${options.length})` : ''}`, 13, cur ? RARITY_COLOR[COSMETICS[cur].rarity] : '#ffffff'));
      const cycle = (dir) => {
        const nxt = options[(k + dir + options.length) % options.length];
        if (nxt) equip(app.save, nxt);
        else unequip(app.save, cat);
        app.persist();
        this.openWardrobe(cfg);
      };
      c.add(button(this, this.W - 108, y + 27, 44, 38, '◀', () => cycle(-1), { size: 16, enabled: options.length > 1, radius: 12 }));
      c.add(button(this, this.W - 60, y + 27, 44, 38, '▶', () => cycle(1), { size: 16, enabled: options.length > 1, radius: 12 }));
    });
    const sets = Object.entries(SETS).filter(([, s]) => s.pieces.every((p) => owns(app.save, p)));
    sets.forEach(([id, s], i) => c.add(button(this, this.W / 2, top + 712 + i * 60, 320, 50, `${T('SETİ KUŞAN', 'EQUIP SET')}: ${s.name}`, () => {
      equipSet(app.save, id);
      app.persist();
      this.openWardrobe(cfg);
    }, { size: 13, skin: 'yellow' })));
  },

  // ---------------------------------------------------------------- debug panel (debug builds only)
  openDebugPanel() {
    if (!DEBUG_TOOLS) return; // never in production
    const { c, top } = this.openOverlay('DEBUG · EVENTS', 860);
    const cfg = EVENT_CONFIGS[0];
    const id = cfg.eventId;
    const ov = debugOverride(id) || 'auto (config)';
    c.add(text(this, this.W / 2, top + 72, `${id} · state override: ${ov} · real: ${eventState(cfg, Date.now(), null)}`, 13, '#ffffff', { wrap: this.W - 80 }));
    c.add(text(this, this.W / 2, top + 98, 'Debug build: data is stored under a separate save key (never the player save).', 11, '#ffd84a', { wrap: this.W - 80 }));
    const states = ['active', 'ended', 'upcoming', 'disabled', null];
    const ev = eventSave(app.save, cfg);
    const acts = [
      [`State → ${states[(states.indexOf(debugOverride(id)) + 1) % states.length] || 'auto'}`, () => setDebugOverride(id, states[(states.indexOf(debugOverride(id)) + 1) % states.length])],
      ['Unlock event + all 10 levels', () => {
        setDebugOverride(`${id}:unlockAll`, 'yes');
        ev.highest = cfg.levels.length;
      }],
      ['+500 snowflakes', () => (ev.snowflakes += 500)],
      ['Grant all test cosmetics', () => Object.keys(COSMETICS).forEach((k) => grantCosmetic(app.save, k, 'debug'))],
      ['Santa Potato in next normal run', () => (ev.santa.pity = cfg.santa.pityMax - 1)],
      ['Reset this event data', () => {
        delete app.save.events[id];
        setDebugOverride(`${id}:unlockAll`, null);
      }],
      ['Open Asset Preview', () => this.scene.start('AssetPreview')],
    ];
    acts.forEach(([label, fn], i) => c.add(button(this, this.W / 2, top + 150 + i * 72, 400, 56, label, () => {
      fn();
      app.persist();
      if (label !== 'Open Asset Preview') this.scene.restart();
    }, { size: 15, skin: i === 5 ? 'red' : 'purple' })));
  },
};
export function installEventMenus(SceneClass) {
  Object.assign(SceneClass.prototype, EventMenus);
}
export { audioKey };
