// App / SceneFlow: wires authorities (GameController, SaveManager, InputRouter) with
// presentation (RenderBridge, HUD, audio). Owns no gameplay rules itself.
import { EventBus } from './events.js';
import { InputRouter } from './inputRouter.js';
import { GameController, CMD, OBJECTIVE_REACH_GATE } from './commands.js';
import { createRun, runTopology } from './runState.js';
import { CONTENT, SCHEMA_VERSION, CONTENT_VERSION, getBiome, getDecorSet, isPlayableBiome, biomeInfo } from './contentRegistry.js';
import { transitionState, gateObjectiveKey } from '../progression/biomeProgression.js';
import { makeSeedString } from './rng.js';
import { generateDungeon, topologyStats } from '../dungeon/generator.js';
import { SaveManager } from '../save/saveManager.js';
import { IndexedDBBackend, LocalStorageBackend, MemoryBackend } from '../save/backends.js';
import { createProfile, normalizeSettings, validateProfile } from '../save/profile.js';
import { RenderBridge } from '../rendering/renderBridge.js';
import { WORLD } from '../rendering/worldBuilder.js';
import { resolveQuality } from '../engine/quality.js';
import { AudioManager } from '../audio/audioManager.js';
import { BrowserPlatform } from '../platform/browserPlatform.js';
import { setLanguage, t, tb, getLanguage } from '../localization/i18n.js';
import { h, onTap } from '../ui/dom.js';
import { ExplorationHud } from '../ui/hud.js';
import { HandsView, handsLayer } from '../ui/hands.js';
import { ModalManager, confirmModal, titleScreen, newExpeditionBody, settingsBody, fullMapBody, orientationPrompt, loadingScreen, fatalScreen, badgeCanvas } from '../ui/screens.js';
import { DebugPanel } from '../debug/debugPanel.js';
import { CombatHud } from '../ui/combatHud.js';
import { CombatPresenter, displayFromRun } from '../ui/combatPresenter.js';
import { validatePlay, validateConsumable, combatSummary } from '../combat/combatService.js';
import { bindEncounter, getEnemyDef } from '../enemies/enemyRegistry.js';
import { getCharacter } from './contentRegistry.js';
import { cardEl } from '../ui/cardView.js';
import { effectiveDef } from '../cards/cardRegistry.js';
import { previewPlay, previewBelt } from '../combat/preview.js';
import { buildSmartPreview } from '../combat/smartPreview.js';
import { materialsBody, bundleRow, bundleText, materialsStrip } from '../ui/materialsView.js';
import { safeBody, eventBody, completionBody } from '../ui/roomViews.js';
import { workshopBody, trackedSummary, wsIconUrl, loadoutBody, productName } from '../ui/workshopView.js';
import { getProduct, getBlueprint } from '../workshop/workshopData.js';
import { trackingStatus, beltUse } from '../workshop/workshopService.js';
import { showTechnicalSeed } from './visibility.js';
import { CombatCoach, shouldStartTutorial, combatGuideBody, TUTORIAL_ID, TUTORIAL_VERSION } from '../ui/combatTutorial.js';
const WS_INTRO_ID = 'workshop', WS_INTRO_VERSION = 1;
import { walkStopReason, stepProfile, routeHints } from '../dungeon/walkGuard.js';
const WS_trackedReady = (run) => !!trackingStatus(run)?.craftable;
import { fmtTime } from '../ui/format.js';
import { completionSummary } from './commands.js';
import { getEventDef } from '../rooms/roomService.js';
const getEventDefSafe = (id) => { try { return getEventDef(id); } catch { return null; } };

const MENU_SEED = 'WORKSHOP';
const REPEATABLE = new Set([CMD.FORWARD, CMD.BACK]);

export class App {
  constructor(root, { buildInfo, query }) {
    this.root = root;
    this.buildInfo = buildInfo;
    this.query = query;
    this.qa = query.get('qa') === '1';
    this.debug = query.get('debug') === '1';
    this.platform = new BrowserPlatform();
    this.events = new EventBus();
    this.router = new InputRouter();
    this.audio = new AudioManager();
    this.state = 'boot';
    this.held = null;
    this.chain = false;
    this.eventLog = [];
    this.lastSave = null;
    this.autoQualityStep = null;
  }

  // ------------------------------------------------------------------ boot
  async boot() {
    this.worldLayer = h('div', { class: 'layer world-layer', 'data-testid': 'world' });
    this.vignette = h('div', { class: 'layer vignette' });
    this.handsLayerEl = handsLayer();
    this.hudLayer = h('div', { class: 'layer hud-layer' });
    this.overlay = h('div', { class: 'layer overlay-layer' });
    this.root.append(this.worldLayer, this.vignette, this.handsLayerEl, this.hudLayer, this.overlay);
    this.loading = loadingScreen('The Forgotten Workshop');
    this.root.appendChild(this.loading);

    this.save = new SaveManager({
      backends: [new IndexedDBBackend(), safeLocalStorage(), new MemoryBackend()].filter(Boolean),
      schemaVersion: SCHEMA_VERSION,
      contentVersion: CONTENT_VERSION,
      validatePayload: validateProfile,
    });
    await this.save.init();
    const loaded = await this.save.load();
    this.loadStatus = loaded;
    this.profile = loaded.payload || createProfile(Date.now());
    this.profile.settings = normalizeSettings(this.profile.settings);
    if (this.debug) this.profile.debugProfile = true;
    this.applySettings(this.profile.settings, { initial: true });

    // Phase 07: the renderer starts in the saved run's current biome (Storage Halls otherwise).
    const savedBiome = this.profile.run?.status === 'active' && isPlayableBiome(this.profile.run.biome) ? this.profile.run.biome : 'storage_halls';
    const biome = getBiome(savedBiome);
    this.content = { biome, decorSet: getDecorSet(biome), roomKinds: CONTENT.roomKinds };
    try {
      this.#createRenderer();
    } catch (e) {
      this.loading.remove();
      this.root.appendChild(fatalScreen(t('fatal.webgl.title'), t('fatal.webgl.text'), String(e.message || e)));
      this.state = 'fatal';
      this.#exposeProbe();
      return;
    }
    this.hands = new HandsView(this.handsLayerEl, this.renderer.handsCanvases);
    this.hud = new ExplorationHud(this.hudLayer, {
      onCommand: (c) => this.command(c),
      onHoldStart: (c) => this.holdStart(c),
      onHoldEnd: (c) => this.holdEnd(c),
    });
    this.combatHud = new CombatHud(this.hudLayer, {
      stage: () => this.renderer.stage,
      validate: (uid, target) => (this.controller.run?.combat ? validatePlay(this.controller.run, getCharacter(this.controller.run.character), uid, target || null) : { ok: false, reason: 'no_combat' }),
      preview: (uid, target) => (this.controller.run?.combat ? previewPlay(this.controller.run, getCharacter(this.controller.run.character), uid, target || null) : null),
      onPlay: (uid, target) => this.combatCommand(CMD.PLAY_CARD, { uid, target: target || null }),
      speed: () => this.profile.settings.animSpeed || 1,
      onEndTurn: () => this.combatCommand(CMD.END_TURN),
      onPause: () => this.openPause(),
      onPile: (p) => this.openPile(p),
      isBusy: () => this.presenter.busy || this.combatIntro || !this.router.isTop('combat'),
      audio: (id) => this.audio.play(id),
      validateBelt: (uid, target) => (this.controller.run?.combat ? validateConsumable(this.controller.run, uid, target || null) : { ok: false, reason: 'no_combat' }),
      onBelt: (uid, target) => this.#useBelt(uid, target),
      onEnemyInfo: (uid) => this.openEnemyInfo(uid),
      smartPreview: (uid, enemy) => {
        const run = this.controller.run;
        if (!run?.combat) return null;
        const pv = previewPlay(run, getCharacter(run.character), uid, enemy);
        return buildSmartPreview(run, pv, { enemy });
      },
    });
    this.presenter = new CombatPresenter({
      hud: this.combatHud,
      stage: { hit: (u, k, o) => this.renderer.stage.hit(u, k, o), hitPart: (u, l, o) => this.renderer.stage.hitPart(u, l, o), breakChips: (u, l) => this.renderer.stage.breakChips(u, l), setPartState: (u, l, st, o) => this.renderer.stage.setPartState(u, l, st, o), commitFlash: (u) => this.renderer.stage.commitFlash(u), setTargeting: (sp) => this.renderer.stage.setTargeting(sp), lunge: (u, c) => this.renderer.stage.lunge(u, c), defeat: (u) => this.renderer.stage.defeat(u), showHelper: (...a) => this.renderer.stage.showHelper(...a), addCombatActor: (e, d, by) => this.renderer.stage.addCombatActor(e, d, by), setPhase: (u, p, o) => this.renderer.stage.setPhase(u, p, o), setPartDisrupted: (u, l, on) => this.renderer.stage.setPartDisrupted(u, l, on), windup: (u) => this.renderer.stage.windup(u) },
      audio: this.audio,
      hands: { recoil: (k) => this.hands.recoil(k) },
      getRun: () => this.controller.run,
      settings: () => this.profile.settings,
      onShake: (a) => this.renderer.shake(a),
    });
    this.modals = new ModalManager(this.overlay, this.router, this.audio);
    this.controller = new GameController({ run: null, events: this.events });
    this.#wireEvents();
    this.#wireInput();
    this.#wireLifecycle();
    this.orient = orientationPrompt(() => this.fullscreen(), this.platform.supportsFullscreen);
    this.root.appendChild(this.orient);
    this.#checkOrientation();
    if (this.debug || this.profile.settings.showFps) this.debugPanel = new DebugPanel(this, { full: this.debug });
    this.#exposeProbe();
    this.loading.remove();
    this.showTitle();
    if (loaded.status === 'recovered') this.toast(t('save.recovered', { rev: loaded.revision }));
    if (loaded.status === 'corrupt') this.#corruptRecovery(loaded);
    if (this.save.status.warning) this.toast(t(this.save.status.warning), 4000);
    this.platform.requestPersistentStorage();
  }

  #createRenderer() {
    const profile = resolveQuality(this.profile.settings.quality);
    this.renderer = new RenderBridge({ container: this.worldLayer, profile, content: this.content, onFatal: (e) => this.toast('Render error: ' + e.message, 5000) });
    this.renderer.setSettings(this.#rendererSettings());
    this.renderer.onFrame = (dt) => this.#frame(dt);
    this.renderer.onContextChange = (s) => {
      this.toast(t(s === 'lost' ? 'gfx.context_lost' : 'gfx.context_restored'));
      if (s === 'restored') this.#reloadWorld();
    };
    this.renderer.onMotionEnd((tw) => this.#onMotionEnd(tw));
    this.renderer.start();
  }

  #rendererSettings() {
    const s = this.profile.settings;
    return { reducedMotion: s.reducedMotion, animSpeed: s.animSpeed, screenShake: s.screenShake, reducedFlashes: s.reducedFlashes };
  }

  #reloadWorld() {
    if (this.state === 'exploration' && this.controller.run) this.renderer.loadWorld(this.controller.topology, this.controller.run.pose);
    else this.#loadMenuWorld();
  }

  // ------------------------------------------------------------------ settings
  applySettings(s, { initial = false } = {}) {
    const prev = this.profile.settings;
    const next = normalizeSettings(s);
    this.profile.settings = next;
    setLanguage(next.lang);
    const root = document.documentElement;
    root.style.setProperty('--text-scale', String(next.textScale));
    this.root.classList.toggle('lefty', next.leftHanded);
    this.root.classList.toggle('reduced-motion', next.reducedMotion);
    this.audio.setVolumes(next);
    if (initial) return;
    this.renderer?.setSettings(this.#rendererSettings());
    if (prev.quality !== next.quality && this.renderer) {
      const pose = this.controller.run?.pose;
      this.renderer.dispose();
      this.hands.left.remove(); this.hands.right.remove();
      this.#createRenderer();
      const hc = this.controller.run?.character || 'tailor';
      this.hands = new HandsView(this.handsLayerEl, this.renderer.handsCanvasesFor(hc), hc);
      this.hands.setVisible(this.state === 'exploration' || this.state === 'combat');
      if ((this.state === 'exploration' || this.state === 'combat') && pose) this.enterExploration();
      else this.#loadMenuWorld();
    }
    if (next.showFps && !this.debugPanel) this.debugPanel = new DebugPanel(this, { full: this.debug });
    if (!next.showFps && this.debugPanel && !this.debug) { this.debugPanel.destroy(); this.debugPanel = null; }
    this.persist('settings');
  }

  // ------------------------------------------------------------------ scenes
  #loadMenuWorld() {
    const topo = generateDungeon(MENU_SEED, this.content.biome);
    const entrance = topo.rooms.find((r) => r.id === topo.entrance);
    this.renderer.stage.clearAll();
    this.renderer.loadWorld(topo, { x: entrance.x, y: entrance.y, facing: entrance.edges.findIndex(Boolean) });
    this.renderer.idleDrift = true;
  }

  showTitle() {
    this.state = 'title';
    this.modals.closeAll();
    this.#teardownCombatUi();
    this.unrouteExploration?.();
    this.unrouteExploration = null;
    this.held = null;
    this.hud.setVisible(false);
    this.hands.setVisible(false);
    this.audio.clearEmitters();
    this.#loadMenuWorld();
    this.titleEl?.remove();
    const run = this.profile.run;
    const hasRun = !!(run && run.status === 'active');
    // (a defeated run is over: no Continue)
    this.titleEl = titleScreen({
      hasRun,
      runInfo: hasRun ? (this.showSeed() ? t('title.run_info', { seed: run.seed, tiles: run.fog.visited.length, time: fmtTime(run.stats.playtimeMs) }) : t('title.run_info_plain', { tiles: run.fog.visited.length, time: fmtTime(run.stats.playtimeMs) })) : '',
      buildInfo: this.buildInfo,
      saveStatus: this.#saveStatusText(),
      onContinue: () => this.continueRun(),
      onNew: () => this.openNewExpedition(),
      onSettings: () => this.openSettings(),
      onImport: () => this.importSave(),
      onLanguage: () => { this.applySettings({ ...this.profile.settings, lang: getLanguage() === 'tr' ? 'en' : 'tr' }); this.showTitle(); },
    });
    this.titleLayer = this.titleLayer || this.router.push('menu', (cmd) => { if (cmd === 'back') return true; return false; });
    this.overlay.prepend(this.titleEl);
    this.audio.playMusic('mus_menu');
    this.audio.playAmbience('amb_storage_halls');
  }

  openNewExpedition() {
    const doOpen = () => {
      const form = newExpeditionBody({ defaultSeed: this.#randomSeed(), onRandom: () => this.#randomSeed(), showSeed: this.showSeed(), selected: this.profile.selectedCharacter || 'tailor' });
      this.modals.show({
        title: t('new.title'), body: form.body, testid: 'new-expedition',
        buttons: [{ label: t('new.start'), kind: 'primary', testid: 'btn-start', onClick: (close) => { const seed = form.getSeed() || this.#randomSeed(); const ch = form.getCharacter(); close(); this.startRun(seed, ch); } }],
      });
    };
    if (this.profile.run && this.profile.run.status === 'active') {
      confirmModal(this.modals, { title: t('abandon.title'), text: t('abandon.text'), confirmLabel: t('abandon.confirm'), danger: true, testid: 'confirm-abandon' }).then((ok) => {
        if (!ok) return;
        this.profile.run.status = 'abandoned';
        this.profile.meta.stats.expeditionsAbandoned = (this.profile.meta.stats.expeditionsAbandoned || 0) + 1;
        this.profile.run = null;
        this.controller.setRun(null);
        this.persist('abandon');
        doOpen();
      });
    } else doOpen();
  }

  #randomSeed() { return makeSeedString(this.platform.entropy32()); }

  /** Hidden seed: technical seed text is shown only for ?qa=1 / ?debug=1 / a debug profile. */
  showSeed() { return showTechnicalSeed({ qa: this.qa, debug: this.debug, debugProfile: !!this.profile?.debugProfile }); }
  #seedRow(run, testid = null) { return this.showSeed() ? [h('dt', {}, t('summary.seed')), h('dd', { 'data-testid': testid }, run.seed)] : []; }

  startRun(seed, character = this.profile.selectedCharacter || 'tailor') {
    if (!CONTENT.characters[character]) character = 'tailor';
    // The character is chosen once per run and never changes afterwards (run.character is immutable).
    this.profile.selectedCharacter = character;
    const run = createRun({ seed, character, biome: 'storage_halls', now: Date.now() });
    this.profile.run = run;
    this.profile.meta.stats.expeditionsStarted = (this.profile.meta.stats.expeditionsStarted || 0) + 1;
    this.persist('new_run');
    this.enterExploration();
  }

  continueRun() {
    if (!this.profile.run) return;
    this.enterExploration();
  }

  enterExploration() {
    this.modals.closeAll();
    this.titleEl?.remove();
    this.titleEl = null;
    this.#teardownCombatUi();
    this.controller.setRun(this.profile.run);
    this.renderer.idleDrift = false;
    const run = this.controller.run;
    this.#applyBiome(run.biome);
    this.hands.setCanvases(this.renderer.handsCanvasesFor(run.character || 'tailor'), run.character || 'tailor');
    this.renderer.loadWorld(this.controller.topology, run.pose);
    this.renderer.stage.syncWorld(this.controller.topology, run.resolvedRooms, (room) => this.#idleFor(room), run.combat?.roomId || null);
    this.state = 'exploration';
    this.hud.setVisible(true);
    this.hands.setVisible(true);
    this.unrouteExploration?.();
    this.unrouteExploration = this.router.push('exploration', (cmd, payload, { locked }) => this.#explorationCommand(cmd, locked));
    const boss = this.controller.grid.roomById(this.controller.topology.boss);
    this.audio.clearEmitters();
    const em = this.content.biome.audio.bossEmitter || { sound: 'keeper_bell', interval: [3.5, 6], gain: 1.1 };
    this.audio.setEmitter('boss_gate', { x: boss.x * WORLD.TILE, z: boss.y * WORLD.TILE, sound: em.sound, interval: em.interval, gain: em.gain });
    this.audio.playMusic(this.content.biome.audio.music);
    this.audio.playAmbience(this.content.biome.audio.ambience);
    this.#refreshHud();
    this.#logEvent('scene', { to: 'exploration', seed: this.controller.run.seed, biome: run.biome });
    if (run.combat) this.#resumeCombat();
    this.#showSaveNotices();
    // Phase 07: a save that finished a biome before the next one existed (06.1 "Storage Halls Complete")
    // is offered the way on once per session — never re-fought, never re-rewarded.
    const ts = !run.combat && !run.pending ? transitionState(run) : null;
    if (ts?.available && this.transitionOffered !== run.id) { this.transitionOffered = run.id; setTimeout(() => { if (this.state === 'exploration' && !this.modals.open) this.openCompletion(null); }, 700); }
  }

  /** Phase 07: switch presentation (palette, surfaces, atlases, decor, audio ids) to a run's biome. */
  #applyBiome(biomeId) {
    if (!biomeId || this.content.biome.id === biomeId) return false;
    const biome = getBiome(biomeId);
    this.content = { biome, decorSet: getDecorSet(biome), roomKinds: CONTENT.roomKinds };
    const r = this.renderer.setBiome(this.content);
    this.#logEvent('biome', { to: biomeId, ...r });
    return true;
  }

  /**
   * Phase 07 SH -> AF: one domain command (exactly once), then a short physical transition (fade through
   * the chamber's lift door with the biome cards), the new biome is built and the run checkpoint saved.
   */
  advanceBiome() {
    if (this.transitioning) return;
    const run = this.controller.run;
    const st = transitionState(run);
    if (!st.available) { this.toast(t(`transition.locked.${st.lockedReason || 'next_locked'}`)); return; }
    this.transitioning = true;
    this.modals.closeAll();
    this.audio.play('biome_transition');
    const fromInfo = st.fromInfo, toInfo = st.nextInfo;
    const card = h('div', { class: 'biome-transition', 'data-testid': 'biome-transition' },
      h('div', { class: 'bt-col done' }, h('small', {}, `${fromInfo.index} / ${fromInfo.total}`), h('b', {}, t(fromInfo.locName)), h('span', {}, t('transition.completed'))),
      h('div', { class: 'bt-arrow' }, '→'),
      h('div', { class: 'bt-col next' }, h('small', {}, `${toInfo.index} / ${toInfo.total}`), h('b', {}, t(toInfo.locName)), h('span', {}, t('transition.entering'))));
    this.overlay.appendChild(card);
    requestAnimationFrame(() => card.classList.add('show'));
    const hold = this.profile.settings.reducedMotion ? 700 : 1500;
    setTimeout(() => {
      const r = this.controller.dispatch(CMD.ADVANCE_BIOME);
      if (r.ok) { this.persist('biome_transition'); this.enterExploration(); this.toast(t('transition.arrived', { biome: t(toInfo.locName) }), 3600); }
      else this.toast(t(`transition.locked.${r.reason}`) || r.reason);
      card.classList.remove('show');
      setTimeout(() => { card.remove(); this.transitioning = false; }, 450);
    }, hold);
  }

  /**
   * Phase 06.1: a migrated save is never changed silently. Unseen migration notices (profile.notices,
   * written by MIGRATIONS[6]) are shown once after Continue / Import, then marked seen and persisted.
   */
  #showSaveNotices() {
    const list = (this.profile.notices || []).filter((n) => n && !n.seen && n.id === 'schema7');
    if (!list.length) return;
    const n = list[list.length - 1];
    this.modals.show({
      title: t('compat.schema7.title'), narrow: true, testid: 'migration-notice',
      body: [h('p', {}, t('compat.schema7.text')), n.combat ? h('p', { 'data-testid': 'migration-notice-combat' }, t('compat.schema7.combat')) : null, n.refunded ? h('p', { 'data-testid': 'migration-notice-refunds' }, t('compat.schema7.refunds', { n: n.refunded })) : null],
      buttons: [{ label: t('ui.close'), kind: 'primary', testid: 'btn-migration-ok', onClick: (c) => c() }],
    });
    for (const x of list) x.seen = true;
    this.persist('notice');
  }

  // ------------------------------------------------------------------ combat flow
  #idleFor(room) {
    return bindEncounter(this.controller.run.seed, this.controller.run.biome, room).enemies.map((id) => getEnemyDef(id));
  }

  #stageCombat(instant) {
    const run = this.controller.run;
    const room = this.controller.grid.roomById(run.combat.roomId);
    this.renderer.stage.beginCombat(room, run.pose.facing, run.combat.enemies, (id) => getEnemyDef(id), { instant });
    for (const hl of run.combat.helpers) if (hl.alive) this.renderer.stage.showHelper(hl.uid, hl.defId, 'helper_stitch_doll', run.pose, { instant: true });
  }

  #resumeCombat() {
    this.renderer.snapCombat(this.controller.run.pose);
    this.#stageCombat(true);
    this.#enterCombatUi(null, { resume: true });
  }

  #enterCombatUi(startEvents, { resume = false } = {}) {
    const run = this.controller.run;
    this.state = 'combat';
    this.held = null;
    this.hud.setVisible(false);
    this.hands.setCombat(true);
    this.unrouteExploration?.();
    this.unrouteExploration = null;
    this.unrouteCombat?.();
    this.unrouteCombat = this.router.push('combat', (cmd) => {
      if (cmd === 'pause' || cmd === 'back') { this.openPause(); return true; }
      if (['move_forward', 'move_back', 'turn_left', 'turn_right', 'interact'].includes(cmd)) { this.controller.dispatch(cmd); return true; } // domain rejects: traversal locked
      return true;
    });
    const ctxMusic = { elite: this.content.biome.audio.elite, boss: this.content.biome.audio.boss }[run.combat?.context];
    this.audio.playMusic(ctxMusic || this.content.biome.audio.combat);
    if (run.combat?.context === 'boss' && !resume) this.audio.play(this.content.biome.audio.bossEntrance || 'keeper_entrance');
    const d = displayFromRun(run);
    if (startEvents) {
      // Cards are dealt by the presenter from the start events.
      d.piles.draw += d.hand.length; d.hand = [];
      d.enemies.forEach((e) => { e.intent = e.intent; });
      d.turn = 1;
    }
    this.combatHud.show(!resume);
    this.combatHud.setDisplay(d);
    this.#maybeStartTutorial(resume);
    this.#refreshBelt();
    if (startEvents) {
      this.combatIntro = true;
      this.presenter.play(startEvents, { cause: 'start' }).then(() => { this.combatIntro = false; this.#afterBatch(); });
    } else this.#afterBatch();
  }

  #refreshBelt() {
    const run = this.controller.run;
    if (!run?.workshop || !this.combatHud) return;
    const c = run.combat;
    this.combatHud.setBelt(run.workshop.belt.map((uid) => {
      if (!uid || !run.workshop.items[uid]) return null;
      const def = getProduct(run.workshop.items[uid].defId);
      const name = productName(def);
      return { uid, name, short: name.split(' ')[0], icon: wsIconUrl(def.art, 64), cost: def.use.cost || 0, target: def.use.target, usable: !!(c && c.status === 'active' && c.phase === 'player' && beltUse(run, uid)) };
    }));
  }

  /** Mechanism Belt: one confirmed use through the combat pipeline (Energy cost, consumed for the run). */
  #useBelt(uid, target) {
    const run = this.controller.run;
    if (!run?.combat || !beltUse(run, uid)) return;
    const r = this.combatCommand(CMD.USE_BELT, { uid, target: target || null });
    if (!r.ok && r.reason !== 'busy') { this.audio.play('error_buzz'); this.toast(t(`combat.reason.${r.reason}`)); }
    this.#refreshBelt();
  }

  /** Details on demand: tap an enemy (no card selected) -> its mechanisms, states and effects. */
  openEnemyInfo(uid) {
    const run = this.controller.run;
    const e = run?.combat?.enemies.find((x) => x.uid === uid);
    if (!e || this.presenter.busy) return;
    const def = getEnemyDef(e.defId);
    const it = e.intent ? t(`move.${e.intent.moveId}`) : '—';
    const rows = (e.mechs || []).map((m) => h('li', { 'data-testid': `info-mech-${m.mechId}`, 'data-state': m.state }, h('b', {}, `${t(`mech.${m.mechId}.name`)} · ${t(`mechstate.${m.state}`)}${m.turns ? ` (${m.turns})` : ''}`), h('br'), h('small', {}, t(`mech.${m.mechId}.desc`))));
    this.modals.show({
      title: t(def.locName), narrow: true, testid: 'enemy-info',
      body: [h('p', { class: 'dim' }, `${t('combat.intent')}: ${it}`),
        rows.length ? h('ul', { class: 'info-mechs' }, ...rows) : h('p', { class: 'dim' }, t('enemy.no_mechanisms')),
        e.primary === false ? h('p', { class: 'dim' }, t('salvage.none')) : h('p', {}, t('salvage.points', { n: e.salvage || 0, cap: this.#salvageCap(e) }))],
      buttons: [{ label: t('ui.close'), kind: 'primary', testid: 'btn-enemy-info-close', onClick: (c) => c() }],
    });
  }
  #salvageCap(e) { return displayFromRun(this.controller.run).enemies.find((x) => x.uid === e.uid)?.salvageCap || 0; }

  /** Combat onboarding v2: first normal combat only (QA runs opt in with &tutorial=1). Versioned. */
  #maybeStartTutorial(resume) {
    this.coach?.dispose();
    this.coach = null;
    const run = this.controller.run;
    const optIn = this.query.get('tutorial') === '1';
    if (resume || (this.qa && !optIn) || !shouldStartTutorial(this.profile, run.combat)) return;
    this.coach = new CombatCoach({ layer: this.hudLayer, audio: this.audio, onFinish: (state) => {
      this.profile.tutorials = { ...(this.profile.tutorials || {}), [TUTORIAL_ID]: { state, version: TUTORIAL_VERSION, at: Date.now() } };
      this.#logEvent('tutorial', { id: TUTORIAL_ID, state });
      this.persist('tutorial');
    } });
    this.coach.start();
  }

  replayTutorial() {
    if (this.profile.tutorials) { delete this.profile.tutorials[TUTORIAL_ID]; delete this.profile.tutorials[WS_INTRO_ID]; }
    this.persist('tutorial');
    this.toast(t('help.replay_set'));
  }

  openHelp() {
    this.modals.show({
      title: t('help.title'), testid: 'help-modal',
      body: [h('h3', {}, t('tut2.title')), ...combatGuideBody(), h('h3', {}, t('wsintro.title')), h('ol', { class: 'help-steps' }, ...['craft', 'upgrade', 'recycle'].map((k) => h('li', {}, h('b', {}, t(`ws.tab.${k}`)), ' — ', t(`wsintro.${k}`)))), h('p', { class: 'dim' }, t('tut2.belt'))],
      buttons: [
        { label: t('settings.replay_tutorial'), testid: 'btn-help-replay', onClick: (c) => { this.replayTutorial(); c(); } },
        { label: t('ui.close'), kind: 'primary', testid: 'btn-help-close', onClick: (c) => c() },
      ],
    });
  }

  #teardownCombatUi() {
    this.coach?.dispose();
    this.coach = null;
    this.combatHud?.hide();
    this.hands?.setCombat(false);
    this.unrouteCombat?.();
    this.unrouteCombat = null;
    this.combatIntro = false;
    this.pendingStart = null;
  }

  combatCommand(type, payload = {}) {
    if (this.state !== 'combat' || !this.router.isTop('combat') || this.presenter.busy || this.combatIntro) return { ok: false, reason: 'busy' };
    this.audio.unlock();
    return this.controller.dispatch(type, payload);
  }

  #onCombatBatch(b) {
    this.coach?.onEvents(b.events);
    for (const e of b.events) {
      if (e.type === 'combat:victory') this.profile.meta.stats.combatsWon = (this.profile.meta.stats.combatsWon || 0) + 1;
      if (e.type === 'run:defeated') this.profile.meta.stats.defeats = (this.profile.meta.stats.defeats || 0) + 1;
    }
    if (b.cause === 'start') {
      this.pendingStart = b.events;
      this.#stageCombat(false);
      return;
    }
    this.presenter.play(b.events, { cause: b.cause }).then(() => this.#afterBatch());
  }

  #afterBatch() {
    const run = this.controller.run;
    if (!run || this.state !== 'combat') return;
    this.#refreshBelt();
    if (run.status === 'defeated') this.openDefeat();
    else if (run.combat?.status === 'victory' && run.pending) this.openReward();
  }

  /**
   * Victory: one reward screen. Materials / Smart Salvage bonus / Blueprint / boss heal were already
   * granted by RewardAuthority at victory (shown here as sections); the only decision is the card:
   * 1 of 3 or skip.
   */
  openReward() {
    const run = this.controller.run;
    const p = run.pending;
    if (!p || this.modals.stack.some((m) => m.el.querySelector('[data-testid=reward-modal]'))) return;
    let picked = null;
    let done = false;
    const cards = p.options.map((defId, i) => {
      const el = cardEl({ uid: `rw${i}`, defId, upgrade: 0 }, { energyCost: effectiveDef(defId).cost });
      el.setAttribute('data-testid', `reward-card-${i}`);
      onTap(el, () => { picked = i; cards.forEach((c, k) => c.classList.toggle('picked', k === i)); takeBtn.disabled = false; this.audio.play('ui_tap'); });
      return el;
    });
    let takeBtn;
    const finish = (choice, close) => {
      if (done) return;
      done = true;
      const r = this.controller.dispatch(choice === 'skip' ? CMD.SKIP_REWARD : CMD.CHOOSE_REWARD, { index: choice });
      close();
      if (r.ok) { this.audio.play('reward_pick'); this.toast(r.card ? t('reward.added', { card: t(`card.${r.card.defId}.name`) }) : t('reward.skipped')); }
    };
    if (p.materials?.bundle?.length) this.audio.play('material_pickup');
    if (p.blueprints?.length) this.audio.play('blueprint_found');
    this.modals.show({
      title: t(p.context === 'boss' ? 'boss.transition.title' : 'reward.victory'), testid: 'reward-modal', dismissable: false,
      body: [this.#rewardSections(run, p), h('p', { style: { margin: '6px 0 4px', fontSize: '0.85rem', color: 'var(--parch-dim)' } }, t('reward.sub')), h('div', { class: 'reward-cards' }, ...cards)],
      buttons: [
        { label: t('reward.skip'), testid: 'btn-reward-skip', onClick: (c) => finish('skip', c) },
        { label: t('reward.take'), kind: 'primary', testid: 'btn-reward-take', disabled: true, onClick: (c) => { if (picked !== null) finish(picked, c); } },
      ],
    });
    takeBtn = this.overlay.querySelector('[data-testid=btn-reward-take]');
  }

  /** Reward sections (pure read of the reward record): base · Smart Salvage · elite/boss · Blueprint · heal. */
  #rewardSections(run, p) {
    const lines = p.materials?.lines || [];
    const sum = (src) => { const m = {}; for (const l of lines.filter((x) => src.includes(x.source))) for (const it of l.items) m[it.material] = (m[it.material] || 0) + it.qty; return Object.entries(m).map(([material, qty]) => ({ material, qty })); };
    const sec = (key, bundle, testid) => (bundle.length ? h('div', { class: 'rw-sec', 'data-testid': testid }, h('div', { class: 'ws-h' }, t(key)), bundleRow(bundle, `${testid}-bundle`)) : null);
    const bp = (p.blueprints || []).map((b) => h('div', { class: 'rw-sec ok', 'data-testid': `rw-blueprint-${b.id}` }, `📜 ${t('reward.blueprint_found', { name: productName(getProduct(getBlueprint(b.id).products[0])) })}`));
    return h('div', { class: 'rw-sections', 'data-testid': 'reward-sections' },
      sec('reward.base_materials', sum(['base']), 'rw-base'),
      sec('reward.salvage_bonus', sum(['salvage']), 'rw-salvage'),
      sec(p.context === 'boss' ? 'reward.boss_bonus' : 'reward.elite_bonus', sum(['elite', 'boss']), 'rw-context'),
      sec('reward.blueprint_known', sum(['blueprint_known']), 'rw-known'),
      ...bp,
      p.heal ? h('div', { class: 'rw-sec ok', 'data-testid': 'rw-heal' }, `♥ ${t('reward.boss_heal', { n: p.heal.amount })}`) : null,
      !lines.length && !bp.length ? h('small', { class: 'dim' }, t('reward.no_materials')) : null);
  }

  openDefeat() {
    if (this.modals.stack.some((m) => m.el.querySelector('[data-testid=defeat-modal]'))) return;
    const run = this.controller.run;
    this.persist('defeat');
    this.modals.show({
      title: t('defeat.title'), testid: 'defeat-modal', dismissable: false, narrow: true,
      body: [h('p', {}, t('defeat.text')), h('dl', { class: 'kv' }, ...this.#seedRow(run), h('dt', {}, t('summary.tiles')), h('dd', {}, String(run.fog.visited.length)), h('dt', {}, t('summary.time')), h('dd', {}, fmtTime(run.stats.playtimeMs)))],
      buttons: [
        { label: t('defeat.menu'), testid: 'btn-defeat-menu', onClick: (c) => { c(); this.showTitle(); } },
        { label: t('defeat.new'), kind: 'primary', testid: 'btn-defeat-new', onClick: (c) => { c(); this.showTitle(); this.openNewExpedition(); } },
      ],
    });
  }

  #exitCombat(e) {
    this.#teardownCombatUi();
    this.renderer.stage.endCombat(e.roomId);
    this.renderer.animateCombatExit(this.controller.run.pose);
    this.state = 'exploration';
    this.hud.setVisible(true);
    this.unrouteExploration?.();
    this.unrouteExploration = this.router.push('exploration', (cmd, payload, { locked }) => this.#explorationCommand(cmd, locked));
    this.audio.playMusic(this.content.biome.audio.music);
    this.#refreshHud();
    // progression presentation after the fight: the portcullis rises / the biome summary opens
    for (const g of this.controller.topology.gates) if (g.state === 'open' && this.renderer.world?.gates?.get(g.id)?.position.y === 0) {
      setTimeout(() => { this.renderer.openGate(g.id); this.audio.play('gate_open'); this.toast(tb('gate.opened', this.controller.run?.biome), 3200); }, 900);
    }
    if (this.pendingCompletion) { const e = this.pendingCompletion; this.pendingCompletion = null; setTimeout(() => this.openCompletion(e.summary), 1100); }
  }

  openSafe(e) {
    const run = this.controller.run;
    const close = this.modals.show({
      title: t('safe.title'), narrow: true, testid: 'safe-modal',
      body: [badgeCanvas('badge_safe', 96), ...safeBody(run, e.room.id, () => {
        const r = this.controller.dispatch(CMD.REST);
        if (r.ok) { this.audio.play('safe_rest'); this.toast(t('safe.done', { n: r.healed })); close(); this.#refreshHud(); }
      })],
      buttons: [{ label: t('safe.leave'), testid: 'btn-safe-leave', onClick: (c) => c() }],
    });
  }

  openEvent(e) {
    const run = this.controller.run;
    const roomId = e.room.id;
    const def = run.roomState[roomId];
    let panel = null;
    const rerender = () => panel && panel.replaceChildren(...eventBody(this.controller.run, roomId, this.controller.character, choose).filter(Boolean));
    const choose = (option) => {
      if (this.eventBusy) return; // input lock: one transaction at a time
      this.eventBusy = true;
      const r = this.controller.dispatch(CMD.EVENT_CHOOSE, { option });
      this.eventBusy = false;
      if (r.ok) {
        this.audio.play(r.result.materials?.length ? 'material_pickup' : r.result.heal ? 'safe_rest' : 'ui_tap');
        if (r.result.hpLoss) this.audio.play('player_hurt');
        if (r.result.blueprints?.length) { this.audio.play('blueprint_found'); this.toast(t('ws.blueprints_found', { list: r.result.blueprints.map((id) => t(getProduct(getBlueprint(id).products[0]).locName)).join(', ') }), 3600); }
        if (r.result.upgraded) { this.audio.play('upgrade_complete'); this.toast(t('event.gain.upgrade', { card: t(`card.${r.result.upgraded}.name`) }), 2600); }
      } else if (r.reason) { this.audio.play('error_buzz'); this.toast(t(`event.disabled.${r.reason}`, { list: '' }), 2400); }
      rerender();
      this.#refreshHud();
    };
    this.audio.play(getEventDefSafe(def.eventId)?.sfx || 'ui_open');
    this.modals.show({
      title: t(`event.${def.eventId}.title`), testid: 'event-modal',
      body: eventBody(run, roomId, this.controller.character, choose).filter(Boolean),
      buttons: [{ label: t('ui.close'), testid: 'btn-event-close', onClick: (c) => c() }],
    });
    panel = this.overlay.querySelector('[data-testid=event-modal] .body');
    panel.classList.add('event-body');
  }

  openWorkshop(e) {
    const run = this.controller.run;
    if (e?.found?.length) { this.audio.play('blueprint_found'); this.toast(t('ws.blueprints_found', { list: e.found.map((id) => t(getProduct(getBlueprint(id).products[0]).locName)).join(', ') }), 3600); }
    else this.audio.play('workshop_open');
    const state = { tab: this.wsTab || 'craft', sel: null, branch: null, beltSlot: null };
    let panelBody = null;
    const cb = {
      flash: e?.found?.length ? { text: t('ws.blueprints_found', { list: e.found.map((id) => t(getProduct(getBlueprint(id).products[0]).locName)).join(', ') }), cls: 'ok' } : null,
      rerender: () => { if (!panelBody?.isConnected) return; const lists = [...panelBody.querySelectorAll('.ws-col')].map((c) => c.scrollTop); panelBody.replaceChildren(...workshopBody(this.controller.run, state, cb)); [...panelBody.querySelectorAll('.ws-col')].forEach((c, i) => { c.scrollTop = lists[i] || 0; }); },
      setTab: (k) => { state.tab = k; this.wsTab = k; state.sel = null; state.branch = null; state.beltSlot = null; cb.flash = null; this.audio.play('ui_tap'); cb.rerender(); },
      select: (key) => { if (state.sel !== key) { state.branch = null; state.beltSlot = null; } state.sel = key; cb.flash = null; this.audio.play('ui_tap'); cb.rerender(); },
      act: (op, payload) => this.#workshopAct(op, payload, cb),
      // Replacement: compare first, then confirm (old item recycled) or cancel. Never silent.
      confirmReplace: (recipe, pv) => {
        const w = this.controller.run.workshop;
        const old = productName(getProduct(w.items[pv.place.replaces].defId));
        const isBelt = pv.place.where === 'belt';
        confirmModal(this.modals, { title: t('ws.replace_title', { old }), text: t('ws.replace_text', { new: productName(pv.product), cat: isBelt ? t('belt.title') : t(`cat.${pv.product.category}`), old, items: bundleText(pv.place.refund) || '—' }), confirmLabel: t('ws.op.replace'), cancelLabel: t('ws.op.cancel'), danger: true, testid: 'confirm-replace' }).then((ok) => {
          if (ok) { const r = this.#workshopAct('craft', { recipe, replace: true, beltSlot: isBelt ? pv.place.index : null }, cb); if (r.ok) state.beltSlot = null; }
          else { this.audio.play('ui_close'); }
        });
      },
      confirmRecycle: (uid, pv) => {
        confirmModal(this.modals, { title: t('ws.recycle_title', { name: productName(pv.def) }), text: t('ws.recycle_text', { items: bundleText(pv.refund) || '—' }) + (pv.boundCard ? ` ${t('ws.bound_lose', { card: t(`card.${pv.boundCard}.name`) })}` : ''), confirmLabel: t('ws.op.recycle'), cancelLabel: t('ws.op.cancel'), danger: true, testid: 'confirm-recycle' }).then((ok) => {
          if (ok) { const r = this.#workshopAct('recycle', { uid, confirmed: true }, cb); if (r.ok) state.sel = null; cb.rerender(); }
        });
      },
    };
    this.modals.show({ title: t('workshop.title'), testid: 'workshop-modal', wide: true, body: workshopBody(run, state, cb), onClose: () => { this.#refreshHud(); } });
    panelBody = this.overlay.querySelector('[data-testid=workshop-modal] .body');
    panelBody.classList.add('ws-body');
    this.#workshopIntro(panelBody);
  }

  /** First Workshop visit: a short, skippable, versioned intro (replayable from Help). Never blocks input. */
  #workshopIntro(panelBody) {
    const rec = this.profile.tutorials?.[WS_INTRO_ID];
    const optIn = this.query.get('tutorial') === '1';
    if ((rec && (rec.version || 0) >= WS_INTRO_VERSION) || (this.qa && !optIn)) return;
    const finish = (state) => {
      this.profile.tutorials = { ...(this.profile.tutorials || {}), [WS_INTRO_ID]: { state, version: WS_INTRO_VERSION, at: Date.now() } };
      this.persist('tutorial');
      el.remove();
    };
    const el = h('div', { class: 'plate coach ws-intro', 'data-testid': 'workshop-intro' },
      h('div', { class: 'coach-h' }, t('wsintro.title')),
      h('ol', {}, ...['craft', 'upgrade', 'recycle'].map((k) => h('li', {}, h('b', {}, t(`ws.tab.${k}`)), ' — ', t(`wsintro.${k}`)))),
      h('small', { class: 'dim' }, t('mats.hint')),
      h('div', { class: 'coach-btns' }, onTap(h('button', { class: 'btn primary', type: 'button', 'data-testid': 'btn-wsintro-ok' }, t('tut2.done')), () => finish('completed'))));
    panelBody.parentElement.insertBefore(el, panelBody);
  }

  /** One Workshop transaction: input lock + txId (double-tap safe), dispatch, feedback, re-render. */
  #workshopAct(op, payload, cb) {
    if (this.wsBusy) return { ok: false, reason: 'busy' };
    this.wsBusy = true;
    this.wsTx = (this.wsTx || 0) + 1;
    let r;
    try { r = this.controller.dispatch(CMD.WORKSHOP, { op, ...payload, txId: `ui_${this.controller.run.workshop.tx.seq}_${this.wsTx}_${op}` }); }
    finally { this.wsBusy = false; }
    const OK_SFX = { craft: 'craft_complete', upgrade: 'upgrade_complete', recycle: 'dismantle_product', card_upgrade: 'upgrade_complete', track: 'recipe_tracked' };
    if (r.ok) {
      this.audio.play(OK_SFX[op] || 'ui_tap');
      const msg = this.#workshopMessage(op, payload, r);
      if (cb) cb.flash = { text: msg, cls: 'ok' };
      else this.toast(msg);
      if (op !== 'track' && this.controller.run.workshop.tracked && WS_trackedReady(this.controller.run)) { if (!this.wsReadyShown) { this.audio.play('recipe_complete'); this.toast(t('ws.tracked_ready_toast'), 3000); } this.wsReadyShown = true; } else this.wsReadyShown = false;
    } else {
      this.audio.play('error_buzz');
      const msg = t(`ws.reason.${r.reason || 'unknown'}`);
      if (cb) cb.flash = { text: msg, cls: 'bad' }; else this.toast(msg, 3000);
    }
    cb?.rerender();
    this.#refreshHud();
    return r;
  }

  #workshopMessage(op, payload, r) {
    const run = this.controller.run;
    switch (op) {
      case 'craft': return r.replaced ? t('ws.done.replace', { name: t(getProduct(r.product).locName), old: t(getProduct(r.replaced).locName) }) : t('ws.done.craft', { name: t(getProduct(r.product).locName) });
      case 'upgrade': return t('ws.done.upgrade', { n: r.level + 1 });
      case 'recycle': return `${t('ws.done.recycle', { name: t(getProduct(r.defId).locName) })}${r.refund?.length ? ` · +${bundleText(r.refund)}` : ''}`;
      case 'track': return run.workshop.tracked ? t('ws.done.track') : t('ws.done.untrack');
      default: return t(`ws.done.${op}`);
    }
  }

  /**
   * Boss transition. Phase 07: the boss reward (materials, unique Blueprint, card 1 of 3, 30% missing-HP
   * heal) is already resolved; this screen offers Workshop preparation, then the way on to the next
   * biome (Storage Halls -> Assembly Floor). Assembly Floor's next biome (Prototype Wing) is locked:
   * completing it is NOT a final victory — the run stays resumable from the menu.
   */
  openCompletion(summary) {
    const run = this.controller.run;
    if (!run) return;
    this.transitionOffered = run.id;
    this.audio.play('biome_complete');
    this.persist('biome_complete');
    const ws = this.controller.topology.rooms.find((r) => r.kind === 'workshop');
    const st = transitionState(run);
    const b = run.biome;
    const nextName = st.nextInfo ? t(st.nextInfo.locName) : '';
    const text = st.nextPlayable ? tb('boss.transition.text', b, { next: nextName }) : tb('boss.transition.locked', b, { next: nextName, phase: '08' });
    this.modals.show({
      title: tb('boss.transition.title', b), testid: 'complete-modal', dismissable: false,
      body: [h('p', { 'data-testid': 'boss-transition-text' }, text),
        h('div', { class: 'biome-steps', 'data-testid': 'biome-steps' }, h('span', { class: 'done' }, `✓ ${st.fromInfo.index}/${st.fromInfo.total} ${t(st.fromInfo.locName)}`), st.nextInfo ? h('span', { class: st.nextPlayable ? 'next' : 'locked' }, `${st.nextPlayable ? '→' : '🔒'} ${st.nextInfo.index}/${st.nextInfo.total} ${nextName}`) : null),
        ...completionBody({ ...(summary || completionSummary(run)), showSeed: this.showSeed() }), materialsStrip(run.materials, { testid: 'complete-materials', compact: true })],
      buttons: [
        st.available ? { label: t('transition.continue', { biome: nextName }), kind: 'primary', testid: 'btn-complete-next', onClick: (c) => { c(); this.advanceBiome(); } } : null,
        ws ? { label: t('boss.transition.workshop'), testid: 'btn-complete-workshop', onClick: (c) => { c(); this.openWorkshop({ prep: true }); } } : null,
        { label: tb('boss.transition.continue', b), kind: st.available ? undefined : 'primary', testid: 'btn-complete-continue', onClick: (c) => { c(); this.#refreshHud(); } },
        { label: t('complete.menu'), testid: 'btn-complete-menu', onClick: (c) => { c(); this.persist('menu'); this.showTitle(); } },
      ].filter(Boolean),
    });
  }

  openPile(name) {
    const c = this.controller.run?.combat;
    if (!c) return;
    let uids = [...c.piles[name]];
    if (name === 'draw') uids.sort((a, b) => t(`card.${c.cards[a].defId}.name`).localeCompare(t(`card.${c.cards[b].defId}.name`)));
    this.modals.show({
      title: t(`combat.pile.${name}.title`, { n: uids.length }), testid: `pile-modal-${name}`,
      body: [name === 'draw' ? h('p', { style: { fontSize: '0.78rem', color: 'var(--parch-dim)' } }, t('combat.pile.order_hidden')) : null, uids.length ? h('div', { class: 'pile-grid' }, ...uids.map((u) => cardEl(c.cards[u]))) : h('p', {}, t('combat.pile.empty'))],
    });
  }

  // ------------------------------------------------------------------ input
  /** Commands from HUD buttons, keyboard adapter and world taps all enter here. */
  command(cmd) {
    this.audio.unlock();
    return this.router.send(cmd);
  }
  holdStart(cmd) {
    this.audio.unlock();
    this.held = cmd;
    this.chain = false;
    this.router.send(cmd);
  }
  holdEnd(cmd) {
    if (this.held !== cmd) return;
    this.held = null;
    // released mid-cruise: the current step decelerates into the tile instead of stopping dead
    if (this.state === 'exploration') this.renderer.settleMove?.();
  }

  /** Phase 05 · C: evaluate the hold-to-walk guard for the pose the domain just committed. */
  #walkGuard(backwards) {
    const c = this.controller;
    if (!c.run || !c.grid) return null;
    return walkStopReason(c.grid, c.run, { held: !!this.held, modal: !this.router.isTop('exploration'), backwards });
  }

  #onMotionEnd(tw) {
    if (tw.combat === 'enter' && this.pendingStart) {
      const evs = this.pendingStart;
      this.pendingStart = null;
      this.#enterCombatUi(evs);
      return;
    }
    if (this.state !== 'exploration') return;
    this.#refreshHud();
    if (this.held && REPEATABLE.has(this.held) && tw.kind === 'move' && !tw.combat) {
      // re-check at the end of the step too: a modal may have opened, or the guard fired on landing
      const stop = this.walkStop || this.#walkGuard(this.held === CMD.BACK);
      this.walkStop = null;
      if (stop) {
        this.held = null;
        this.lastWalkStop = { reason: stop.reason, at: { ...this.controller.run.pose } };
        if (stop.reason !== 'modal') { this.hud.walkCue(stop, routeHints(this.controller.grid, this.controller.run)); this.audio.play('ui_tap'); }
        return;
      }
      this.chain = true;
      this.router.send(this.held);
      this.chain = false;
    }
  }

  #explorationCommand(cmd, locked) {
    if (this.state !== 'exploration') return false;
    switch (cmd) {
      case CMD.FORWARD: case CMD.BACK: case CMD.TURN_LEFT: case CMD.TURN_RIGHT: {
        if (locked || this.renderer.isAnimating()) return true; // movement lock: consumed, no domain change
        this.controller.dispatch(cmd);
        return true;
      }
      case 'interact':
        if (this.renderer.isAnimating()) return true;
        this.controller.dispatch(CMD.INTERACT);
        return true;
      case 'inventory': case 'materials': this.openMaterials(); return true;
      case 'pause': case 'back': this.openPause(); return true;
      case 'map': this.openMap(); return true;
      default: return false;
    }
  }

  #wireInput() {
    // PC/keyboard adapter (kept ready; mobile touch is primary).
    const keymap = { ArrowUp: CMD.FORWARD, KeyW: CMD.FORWARD, ArrowDown: CMD.BACK, KeyS: CMD.BACK, ArrowLeft: CMD.TURN_LEFT, KeyA: CMD.TURN_LEFT, KeyQ: CMD.TURN_LEFT, ArrowRight: CMD.TURN_RIGHT, KeyD: CMD.TURN_RIGHT, KeyE: CMD.TURN_RIGHT };
    window.addEventListener('keydown', (e) => {
      if (e.target && e.target.tagName === 'INPUT') return;
      if (e.repeat) return;
      if (keymap[e.code]) { e.preventDefault(); this.holdStart(keymap[e.code]); return; }
      if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); this.command('interact'); }
      else if (e.code === 'Escape') { e.preventDefault(); this.command('back'); }
      else if (e.code === 'KeyM') this.command('map');
      else if (e.code === 'KeyI') this.command('materials');
    });
    window.addEventListener('keyup', (e) => { if (keymap[e.code]) this.holdEnd(keymap[e.code]); });
    // Tap on world doors: forward / turn toward a visible opening.
    let downAt = null;
    this.worldLayer.addEventListener('pointerdown', (e) => { downAt = { x: e.clientX, y: e.clientY, t: performance.now() }; this.audio.unlock(); });
    this.worldLayer.addEventListener('pointerup', (e) => {
      if (!downAt || this.state !== 'exploration' || !this.router.isTop('exploration')) return;
      const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
      if (moved > 18 || performance.now() - downAt.t > 450) return;
      const rect = this.worldLayer.getBoundingClientRect();
      const dir = this.renderer.pick(((e.clientX - rect.left) / rect.width) * 2 - 1, -(((e.clientY - rect.top) / rect.height) * 2 - 1));
      if (dir === null || dir === undefined) return;
      const f = this.controller.run.pose.facing;
      const cmd = dir === f ? CMD.FORWARD : dir === (f + 1) % 4 ? CMD.TURN_RIGHT : dir === (f + 3) % 4 ? CMD.TURN_LEFT : null;
      if (cmd) this.command(cmd);
    });
    // Android back button / browser history back -> pause/close modal.
    window.addEventListener('popstate', () => { this.command('back'); history.pushState({ tfw: 1 }, ''); });
    try { history.pushState({ tfw: 1 }, ''); } catch { /* file:// may refuse */ }
  }

  #wireEvents() {
    const ev = this.events;
    ev.on('*', ({ type, payload }) => this.#logEvent(type, summarize(payload)));
    ev.on('pose:moved', (e) => {
      if (e.combat) { this.held = null; this.combatIntro = true; this.renderer.animateCombatEntry(e.from, e.to); this.audio.play(this.content.biome.audio.footsteps || 'step_wood'); return; }
      const holding = !!this.held && REPEATABLE.has(this.held);
      this.walkStop = holding ? this.#walkGuard(e.kind === 'back') : null;
      if (holding && !this.chain) this.hud.hideWalkCue();
      const profile = holding ? stepProfile({ chained: this.chain, willStop: !!this.walkStop }) : 'inOut';
      this.renderer.animateMove(e.from, e.to, { chained: this.chain, backwards: e.kind === 'back', profile });
      this.audio.play(e.kind === 'back' ? 'step_back' : this.content.biome.audio.footsteps || 'step_wood');
    });
    ev.on('pose:turned', (e) => { this.renderer.animateTurn(e.from, e.to, e.delta); this.audio.play('turn_swish'); });
    ev.on('move:blocked', (e) => {
      this.renderer.animateBump(e.dir);
      if (e.reason === 'sealed') { this.audio.play('locked_rattle'); this.toast(tb('gate.sealed.toast', this.controller.run?.biome)); }
      else this.audio.play('bump');
      if (this.profile.settings.screenShake) this.platform.vibrate(18);
    });
    ev.on('room:entered', () => this.audio.play('door_creak'));
    ev.on('combat:batch', (b) => this.#onCombatBatch(b));
    ev.on('combat:closed', (e) => this.#exitCombat(e));
    ev.on('command:rejected', (e) => { if (this.state === 'combat' && e.reason !== 'in_combat') this.audio.play('error_buzz'); });
    ev.on('domain:commit', (e) => this.persist(e.reason));
    ev.on('objective:completed', () => { this.audio.play('objective_chime'); });
    ev.on('interact:gate', (e) => this.openGate(e.firstTime));
    ev.on('interact:transition', () => this.openCompletion(null));
    ev.on('interact:room', (info) => this.openRoom(info));
    ev.on('interact:cache', (e) => this.openCache(e));
    ev.on('interact:safe', (e) => this.openSafe(e));
    ev.on('interact:event', (e) => this.openEvent(e));
    ev.on('interact:workshop', (e) => this.openWorkshop(e));
    ev.on('room:resolved', () => this.#refreshHud());
    // shown once the combat exit presentation finishes; if the fight UI is already gone, shown directly
    ev.on('biome:completed', (e) => { if (this.state === 'combat') this.pendingCompletion = e; else setTimeout(() => this.openCompletion(e.summary), 1100); });
    ev.on('loot:changed', () => this.#refreshHud());
    ev.on('interact:none', () => this.toast(t('hud.interact.nothing')));
  }

  #wireLifecycle() {
    this.platform.onVisibility((visible) => {
      if (visible) { this.renderer.start(); this.audio.resume(); }
      else { this.renderer.stop(); this.audio.suspend(); this.persist('background'); }
    });
    const onResize = () => { this.renderer.resize(); this.#checkOrientation(); if (this.state === 'exploration') this.#refreshHud(); };
    window.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', () => setTimeout(onResize, 150));
  }

  #checkOrientation() {
    const portrait = this.platform.isPortrait();
    this.orient.classList.toggle('hidden', !portrait);
    if (portrait) this.held = null;
  }

  async fullscreen() {
    this.audio.unlock();
    if (this.platform.isFullscreen) await this.platform.exitFullscreen();
    else await this.platform.enterFullscreen();
    setTimeout(() => { this.renderer.resize(); this.#checkOrientation(); }, 300);
  }

  // ------------------------------------------------------------------ frame
  #frame(dt) {
    this.hands.update(dt, this.renderer.handsState());
    const v = this.renderer.view;
    this.audio.updateListener(v.x, v.z, v.yaw);
    if (this.state === 'combat') this.combatHud.tick();
    if ((this.state === 'exploration' || this.state === 'combat') && this.controller.run && document.visibilityState === 'visible') {
      this.controller.run.stats.playtimeMs += dt * 1000;
      if (this.profile.settings.quality === 'auto' && !this.autoQualityStep && this.renderer.monitor.frames > 240 && this.renderer.monitor.avg() > 26) {
        this.autoQualityStep = 'scaled-down';
        this.renderer.setRenderScale(0.7, 1.0);
        this.#logEvent('quality:auto', { avgMs: this.renderer.monitor.avg() });
      }
    }
    this.debugPanel?.tick(dt);
  }

  #refreshHud() {
    if (this.state !== 'exploration' || !this.controller.run) return;
    const run = this.controller.run;
    const topo = this.controller.topology;
    const special = topo.rooms.filter((r) => r.kind !== 'corridor' && r.kind !== 'entrance');
    const seen = new Set(run.fog.seen);
    this.hud.update({
      run,
      character: t(`char.${run.character || 'tailor'}.name`),
      biomeName: t(this.content.biome.locName),
      topology: topo,
      objectiveDone: !!run.ledgers.objectives[gateObjectiveKey(run.biome)],
      progression: this.controller.progression(),
      roomsFound: special.filter((r) => seen.has(`${r.x},${r.y}`)).length,
      roomsTotal: special.length,
      interaction: this.controller.describeInteraction(),
      biomeOrder: biomeInfo(run.biome)?.index || 1,
      biomeTotal: biomeInfo(run.biome)?.total || 4,
      biome: run.biome,
      tracked: trackedSummary(run),
    });
  }

  // ------------------------------------------------------------------ modals
  openRoom(info) {
    const kind = info.room.kind;
    const phase = info.kindDef.availablePhase;
    const body = [
      badgeCanvas(info.kindDef.badgeArt, 96),
      h('p', {}, t(`room.${kind}.desc`)),
      h('div', { style: { clear: 'both' } }),
      info.resolved && ['combat', 'elite', 'boss'].includes(kind)
        ? h('span', { class: 'status-line ok', 'data-testid': 'room-status' }, t(`room.${kind === 'combat' ? 'combat' : kind}.cleared`))
        : phase > this.buildInfo.phase
        ? h('span', { class: 'status-line locked', 'data-testid': 'room-status' }, t('room.locked.long', { phase: String(phase).padStart(2, '0') }))
        : h('span', { class: 'status-line ok', 'data-testid': 'room-status' }, t('room.explore.long')),
    ];
    if (info.room.tier) body.push(h('p', { style: { marginTop: '8px', fontSize: '0.8rem', color: 'var(--parch-dim)' } }, t('room.tier', { tier: t(`tier.${info.room.tier}`) })));
    this.modals.show({ title: t(`room.${kind}.name`), body, narrow: true, testid: 'room-modal', buttons: [{ label: t('ui.close'), testid: 'btn-room-close', onClick: (c) => c() }] });
  }

  openGate(firstTime) {
    const run = this.controller.run;
    const topo = this.controller.topology;
    const dl = h('dl', { class: 'kv' },
      h('dt', {}, t('summary.tiles')), h('dd', {}, `${run.fog.visited.length} / ${topo.rooms.length}`),
      h('dt', {}, t('summary.steps')), h('dd', {}, String(run.stats.steps)),
      h('dt', {}, t('summary.turns')), h('dd', {}, String(run.stats.turns)),
      h('dt', {}, t('summary.time')), h('dd', {}, fmtTime(run.stats.playtimeMs)),
      ...this.#seedRow(run),
    );
    this.modals.show({
      title: tb('gate.keeper.name', run.biome), testid: 'gate-modal',
      body: [
        badgeCanvas('badge_boss', 96),
        h('p', {}, tb('gate.keeper.desc', run.biome)),
        h('div', { style: { clear: 'both' } }),
        h('span', { class: 'status-line ok', 'data-testid': 'gate-status' }, firstTime ? t('gate.objective.first') : t('gate.objective.again')),
        h('span', { class: `status-line ${this.controller.progression().gateOpen ? 'ok' : 'locked'}`, 'data-testid': 'gate-progress' }, tb(this.controller.progression().gateOpen ? 'gate.status.open' : 'gate.status.sealed', run.biome)),
        h('p', { style: { marginTop: '10px' } }, tb('gate.not_victory', run.biome)),
        dl,
      ],
      buttons: [
        { label: t('gate.keep_exploring'), kind: 'primary', testid: 'btn-keep-exploring', onClick: (c) => c() },
        { label: t('title.new'), testid: 'btn-gate-new', onClick: (c) => { c(); this.openNewExpedition(); } },
      ],
    });
    this.#refreshHud();
  }

  /** Materials panel (replaces the Satchel): six counters + loadout (read only, also during combat). */
  openMaterials() {
    const run = this.controller.run;
    if (!run) return;
    this.modals.show({ title: t('mats.title'), testid: 'materials-modal', body: [...materialsBody(run), ...loadoutBody(run)] });
  }

  openCache(e) {
    const rec = e.record;
    const run = this.controller.run;
    this.#refreshHud();
    if (rec.state === 'claimed') {
      this.modals.show({ title: t('cache.title'), narrow: true, testid: 'cache-modal', body: [badgeCanvas('badge_cache', 96), h('p', { 'data-testid': 'cache-empty' }, t('cache.empty')), h('div', { style: { clear: 'both' } })], buttons: [{ label: t('ui.close'), testid: 'btn-cache-close', onClick: (c) => c() }] });
      return;
    }
    this.audio.play('cache_open');
    this.modals.show({
      title: t('cache.title'), narrow: true, testid: 'cache-modal',
      body: [h('p', {}, t('cache.text')), bundleRow(rec.bundle, 'cache-bundle')],
      buttons: [
        { label: t('cache.leave'), testid: 'btn-cache-leave', onClick: (c) => c() },
        { label: t('cache.take'), kind: 'primary', testid: 'btn-cache-take', onClick: (c) => {
          const r = this.controller.dispatch(CMD.CLAIM_CACHE);
          if (!r.ok) { this.audio.play('error_buzz'); return; }
          this.audio.play('material_pickup');
          this.toast(t('cache.taken'));
          c(); this.#refreshHud();
        } },
      ],
    });
  }

  openMap() {
    const run = this.controller.run;
    this.modals.show({ title: t('map.title'), testid: 'map-modal', body: fullMapBody({ topology: this.controller.topology, fog: run.fog, pose: run.pose, revealAll: this.hud.revealAll }) });
  }

  openPause() {
    this.combatHud?.cancelGesture('pause');
    if (this.modals.open) { this.modals.closeTop(); return; }
    const run = this.controller.run;
    const item = (label, test, fn, cls = '') => onTap(h('button', { class: `btn ${cls}`, type: 'button', 'data-testid': test }, label), fn);
    const fileNote = this.platform.isFileProtocol ? h('p', { style: { fontSize: '0.78rem', color: 'var(--amber)' } }, t('save.file_origin_note')) : null;
    const close = this.modals.show({
      title: t('pause.title'), layer: 'pause', testid: 'pause-menu',
      body: [
        h('div', { class: 'menu-list' },
          item(t('pause.resume'), 'btn-resume', () => close(), 'primary'),
          item(t('map.title'), 'btn-map', () => { close(); this.openMap(); }),
          item(t('mats.title'), 'btn-pause-materials', () => { close(); this.openMaterials(); }),
          item(t('title.settings'), 'btn-pause-settings', () => this.openSettings()),
          item(t('help.title'), 'btn-pause-help', () => this.openHelp()),
          item(t('pause.export'), 'btn-export', () => this.exportSave()),
          item(t('title.import'), 'btn-pause-import', () => this.importSave()),
          item(t('title.new'), 'btn-pause-new', () => { close(); this.openNewExpedition(); }),
          item(t('pause.main_menu'), 'btn-main-menu', () => { this.persist('menu'); this.showTitle(); }),
        ),
        h('dl', { class: 'kv', style: { marginTop: '12px' } },
          ...this.#seedRow(run, 'pause-seed'),
          h('dt', {}, t('summary.time')), h('dd', {}, fmtTime(run.stats.playtimeMs)),
          h('dt', {}, t('pause.save')), h('dd', { 'data-testid': 'pause-save' }, this.#saveStatusText()),
          h('dt', {}, t('pause.build')), h('dd', {}, `v${this.buildInfo.version} · P${String(this.buildInfo.phase).padStart(2, '0')} · ${this.buildInfo.mode}`),
        ),
        fileNote,
      ],
    });
  }

  openSettings() {
    const draft = { ...this.profile.settings };
    this.modals.show({
      title: t('title.settings'), testid: 'settings',
      body: settingsBody(draft, { onFullscreen: () => this.fullscreen(), fullscreenSupported: this.platform.supportsFullscreen }),
      buttons: [
        { label: t('ui.cancel'), testid: 'btn-settings-cancel', onClick: (c) => c() },
        { label: t('ui.apply'), kind: 'primary', testid: 'btn-settings-apply', onClick: (c) => {
          c();
          const langChanged = draft.lang !== this.profile.settings.lang;
          this.applySettings(draft);
          if (langChanged) { if (this.state === 'title') this.showTitle(); else { this.modals.closeAll(); this.#refreshHud(); } }
          this.toast(t('settings.applied'));
        } },
      ],
    });
  }

  async exportSave() {
    await this.persist('export');
    const text = this.save.exportText(this.profile);
    const name = `TheForgottenWorkshop_save_${this.profile.run?.seed || 'profile'}_r${this.save.revision}.json`;
    this.lastExport = { name, bytes: text.length };
    this.platform.downloadText(name, text);
    this.toast(t('save.exported'));
  }

  async importSave() {
    const file = await this.platform.pickTextFile();
    if (!file) return;
    this.#handleImportText(file.text);
  }

  /** Separated so automated tests can exercise import without the OS file dialog. */
  #handleImportText(text) {
    const r = this.save.parseImport(text);
    if (!r.ok) {
      this.modals.show({ title: t('import.invalid.title'), narrow: true, testid: 'import-invalid', body: h('p', {}, t('import.invalid.text', { reason: r.error })), buttons: [{ label: t('ui.close'), onClick: (c) => c() }] });
      return Promise.resolve(false);
    }
    return confirmModal(this.modals, { title: t('import.confirm.title'), text: t('import.confirm.text', { rev: r.revision, seed: this.showSeed() ? (r.payload.run?.seed || '—') : '—' }), confirmLabel: t('import.confirm.yes'), danger: true, testid: 'confirm-import' }).then(async (ok) => {
      if (!ok) return false;
      this.profile = r.payload;
      this.controller.setRun(null);
      this.profile.settings = normalizeSettings(this.profile.settings);
      this.applySettings(this.profile.settings, { initial: true });
      await this.persist('import');
      this.toast(t('import.done'));
      if (this.profile.run && this.profile.run.status === 'active') this.enterExploration(); else this.showTitle();
      return true;
    });
  }

  #corruptRecovery(loaded) {
    this.modals.show({
      title: t('save.corrupt.title'), testid: 'corrupt-modal', dismissable: false,
      body: [h('p', {}, t('save.corrupt.text')), h('pre', { style: { fontSize: '0.7rem', whiteSpace: 'pre-wrap' } }, (loaded.errors || []).join('\n'))],
      buttons: [
        { label: t('title.import'), testid: 'btn-corrupt-import', onClick: (c) => { c(); this.importSave(); } },
        { label: t('save.corrupt.new'), kind: 'danger', testid: 'btn-corrupt-new', onClick: (c) => { c(); this.persist('reset_after_corrupt'); } },
      ],
    });
  }

  // ------------------------------------------------------------------ persistence
  persist(reason) {
    if (!this.profile) return Promise.resolve(null);
    if (this.profile.run?.ledgers?.objectives?.[OBJECTIVE_REACH_GATE] && !this.profile.meta.objectives[OBJECTIVE_REACH_GATE]) {
      this.profile.meta.objectives[OBJECTIVE_REACH_GATE] = { seed: this.profile.run.seed, at: Date.now() };
    }
    const p = this.save.save(this.profile).then((r) => {
      this.lastSave = { ...r, reason, at: Date.now() };
      if (!r?.ok) this.toast(t('save.failed', { reason: r?.error || '?' }), 4000);
      return r;
    });
    return p;
  }

  #saveStatusText() {
    const s = this.save.status;
    const rev = this.save.revision;
    return t('save.status', { backend: s.backend, rev });
  }

  toast(text, ms) {
    if (this.hud && this.state === 'exploration') this.hud.toast(text, ms);
    else {
      const el = h('div', { class: 'toasts', style: { zIndex: 60 } }, h('div', { class: 'toast' }, text));
      this.root.appendChild(el);
      setTimeout(() => el.remove(), ms || 2400);
    }
  }

  #logEvent(type, data) {
    this.eventLog.push({ type, data, t: Math.round(performance.now()) });
    if (this.eventLog.length > 60) this.eventLog.shift();
  }

  // ------------------------------------------------------------------ QA probe (read-only unless ?qa=1)
  #exposeProbe() {
    const app = this;
    const probe = {
      build: this.buildInfo,
      probe() {
        const run = app.controller?.run;
        return {
          state: app.state,
          run: run ? { seed: run.seed, character: run.character, deckIds: run.deck.map((c) => c.defId), pose: { ...run.pose }, steps: run.stats.steps, turns: run.stats.turns, seen: run.fog.seen.length, visited: run.fog.visited.length, hp: run.player.hp, objective: !!run.ledgers.objectives[OBJECTIVE_REACH_GATE], status: run.status } : null,
          topology: app.controller?.topology ? { hash: app.controller.topology.hash, ...topologyStats(app.controller.topology), entrance: app.controller.topology.entrance, boss: app.controller.topology.boss, bossApproach: app.controller.topology.bossApproach } : null,
          render: app.renderer ? app.renderer.probe() : null,
          router: { top: app.router.top()?.name || null, layers: app.router.layers.map((l) => l.name) },
          combat: run?.combat ? { ...combatSummary(run), roomId: run.combat.roomId, encounterId: run.combat.encounterId, hand: run.combat.piles.hand.map((u) => { const v = validatePlay(run, getCharacter(run.character), u, null); return { uid: u, defId: run.combat.cards[u].defId, target: effectiveDef(run.combat.cards[u].defId).target, playable: v.ok || (v.reason === 'needs_target' && run.combat.enemies.some((e) => e.alive && validatePlay(run, getCharacter(run.character), u, e.uid).ok)), reason: v.ok ? null : v.reason }; }),
            enemies: run.combat.enemies.map((e) => ({ uid: e.uid, defId: e.defId, hp: e.hp, maxHp: e.maxHp, block: e.block, alive: e.alive, primary: e.primary !== false, salvage: e.salvage || 0, mechs: (e.mechs || []).map((m) => ({ mid: m.mid, mechId: m.mechId, state: m.state, turns: m.turns || 0 })) })),
            nextTurn: { ...(run.combat.player.nextTurn || {}) }, piles: { draw: run.combat.piles.draw.length, discard: run.combat.piles.discard.length, exhaust: run.combat.piles.exhaust.length, hand: run.combat.piles.hand.length },
            energy: run.combat.player.energy } : null,
          pending: run?.pending ? { id: run.pending.id, context: run.pending.context, options: [...run.pending.options], state: run.pending.state, materials: run.pending.materials ? { state: run.pending.materials.state, bundle: run.pending.materials.bundle.map((b) => ({ ...b })) } : null, blueprints: (run.pending.blueprints || []).map((b) => b.id), heal: run.pending.heal ? { ...run.pending.heal } : null } : null,
          materials: run ? { ...run.materials } : null,
          workshop: run?.workshop ? { equipment: { ...run.workshop.equipment }, belt: [...run.workshop.belt], items: Object.fromEntries(Object.entries(run.workshop.items).map(([k, v]) => [k, { defId: v.defId, level: v.level, branch: v.branch }])), blueprints: run.workshop.blueprints.length } : null,
          caches: run ? JSON.parse(JSON.stringify(run.caches)) : null,
          gesture: app.combatHud?.probe ? app.combatHud.probe() : null,
          deck: run ? run.deck.map((c) => c.defId) : null,
          resolvedRooms: run ? [...run.resolvedRooms] : null,
          presenterBusy: !!app.presenter?.busy,
          combatIntro: !!app.combatIntro,
          handSelected: app.combatHud?.selected || null,
          modalOpen: !!app.modals?.open,
          save: { ...app.save?.status, revision: app.save?.revision, latestSlot: app.save?.latestSlot, last: app.lastSave, load: app.loadStatus ? { status: app.loadStatus.status, revision: app.loadStatus.revision, migratedFrom: app.loadStatus.migratedFrom, errors: app.loadStatus.errors } : null },
          settings: { ...app.profile?.settings },
          lang: getLanguage(),
          audio: app.audio.stats(),
          held: app.held,
          autoQuality: app.autoQualityStep,
          lastExport: app.lastExport || null,
          events: app.eventLog.slice(-20),
        };
      },
    };
    if (this.qa) {
      Object.assign(probe, {
        topologyFull: () => app.controller?.topology,
        corruptSlot: (slot) => app.save.corruptSlot(slot),
        flush: () => app.save.flush(),
        loseContext: () => { app._loseExt = app.renderer.renderer.getContext().getExtension('WEBGL_lose_context'); app._loseExt?.loseContext(); },
        restoreContext: () => app._loseExt?.restoreContext(),
        exportText: () => app.save.exportText(app.profile),
        importText: (text) => app.#handleImportText(text),
        trace: () => app.renderer.debugTrace.slice(),
        runFull: () => JSON.parse(JSON.stringify(app.controller.run)),
        profile: () => JSON.parse(JSON.stringify({ tutorials: app.profile.tutorials || {}, settings: app.profile.settings })),
        presenterLog: () => app.presenter.log.slice(),
        // QA-only layout fixture: deals exactly n cards (1..10) by moving cards between piles and, if
        // the deck is too small, adding QA copies of Snip. Used ONLY by viewport hand-size tests.
        qaSetHand: (n) => {
          const c = app.controller.run?.combat;
          if (!c) return false;
          const pool = [...c.piles.hand, ...c.piles.draw, ...c.piles.discard];
          for (let i = 0; pool.length < n; i++) { const uid = `qa${i}`; c.cards[uid] = { uid, defId: 'tl_snip', upgrade: 0, costMod: 0, temporary: true }; pool.push(uid); }
          c.piles.hand = pool.slice(0, n); c.piles.draw = pool.slice(n); c.piles.discard = [];
          c.player.energy = Math.max(c.player.energy, 3);
          app.combatHud.cancelGesture('qa'); app.combatHud.deselect(false);
          app.presenter.sync();
          return true;
        },
        // QA replay: issue one recorded player command through the SAME paths the UI uses
        // (input router for traversal, combatCommand + presenter for combat, the controller for
        // modal decisions). Resolves when presentation is idle. No state is written directly.
        qaCommand: async (name, ...args) => {
          const idle = () => new Promise((res) => { const tick = () => (app.presenter.busy || app.combatIntro || app.renderer.isAnimating() ? setTimeout(tick, 30) : res()); tick(); });
          await idle();
          let r;
          const MOVE = { forward: CMD.FORWARD, back: CMD.BACK, turn_left: CMD.TURN_LEFT, turn_right: CMD.TURN_RIGHT, interact: 'interact' };
          if (MOVE[name]) { app.modals.closeAll(); r = app.command(MOVE[name]); }
          else if (name === 'play') r = app.combatCommand(CMD.PLAY_CARD, { uid: args[0], target: args[1] || null });
          else if (name === 'use_belt') r = app.combatCommand(CMD.USE_BELT, { uid: args[0], target: args[1] || null });
          else if (name === 'end_turn') r = app.combatCommand(CMD.END_TURN);
          else {
            const map = { choose_reward: [CMD.CHOOSE_REWARD, { index: args[0] }], skip_reward: [CMD.SKIP_REWARD], claim_cache: [CMD.CLAIM_CACHE], rest: [CMD.REST], event_choose: [CMD.EVENT_CHOOSE, { option: args[0] }], workshop: [CMD.WORKSHOP, args[0]] };
            const m = map[name];
            if (!m) throw new Error('unknown replay command ' + name);
            if (['choose_reward', 'skip_reward'].includes(name)) app.modals.closeAll();
            r = app.controller.dispatch(m[0], m[1] || {});
            // close the decision modal the command answered
            if (['choose_reward', 'skip_reward', 'claim_cache', 'rest', 'event_choose'].includes(name)) app.modals.closeAll();
          }
          await new Promise((res) => setTimeout(res, 30));
          await idle();
          return r && typeof r === 'object' ? { ok: r.ok !== false, reason: r.reason || null } : { ok: !!r };
        },
        visualInfo: () => [...app.renderer.stage.byUid.entries()].map(([u, v]) => ({ u, def: v.defId, color: v.mat.color.getHexString(), em: v.mat.emissive.getHexString(), op: v.mat.opacity, tr: v.mat.transparent, vis: v.root.visible, dead: v.dead, scale: v.body.scale.x.toFixed(2), meshes: v.body.children.filter((m) => m.visible).length, fog: v.mat.fog })),
        lights: () => app.renderer.lampPool.map((l) => ({ i: +l.intensity.toFixed(2), x: +l.position.x.toFixed(2), y: +l.position.y.toFixed(2), z: +l.position.z.toFixed(2) })).filter((l) => l.i > 0),
        cardRect: (uid) => { const el = app.combatHud.cardEls.get(uid); if (!el) return null; const b = el.getBoundingClientRect(); return { left: b.left, top: b.top, right: b.right, bottom: b.bottom, w: b.width, h: b.height }; },
        targetCenter: (id) => { const p = app.combatHud.screenOf(id); const rr = app.combatHud.root.getBoundingClientRect(); return { x: p.x + rr.left, y: p.y + rr.top }; },
        hitBox: (uid) => app.combatHud.hitBox(uid),
        bodyPoint: (uid) => app.combatHud.bodyPoint(uid),
        stageTargeting: () => app.renderer.stage.targetingProbe(),
        ambience: () => app.renderer.ambienceProbe(),
        walk: () => ({ held: app.held, lastStop: app.lastWalkStop || null, cue: (() => { const el = document.querySelector('[data-testid=walk-stop]'); return el && !el.classList.contains('hidden') ? { reason: el.dataset.reason, routes: [...el.querySelectorAll('.route')].map((r) => ({ rel: r.dataset.testid.slice(6), what: r.dataset.what })) } : null; })() }),
        assetManifest: () => { const m = app.renderer.assets.metadata(); return { version: m.version, count: m.count, kinds: m.entries.reduce((o, e) => ((o[e.kind] = (o[e.kind] || 0) + 1), o), {}) }; },
        teleport: (x, y, facing) => { const run = app.controller.run; run.pose = { x, y, facing }; app.renderer.snapTo?.(run.pose); app.#refreshHud(); return true; },
      });
    }
    window.__TFW__ = probe;
  }
}

function safeLocalStorage() {
  try { if (globalThis.localStorage) return new LocalStorageBackend(globalThis.localStorage); } catch { /* blocked */ }
  return null;
}

export { fmtTime };

function summarize(p) {
  if (!p || typeof p !== 'object') return p;
  const out = {};
  for (const [k, v] of Object.entries(p)) {
    if (v && typeof v === 'object' && 'x' in v && 'y' in v) out[k] = { x: v.x, y: v.y, facing: v.facing, kind: v.kind };
    else if (v && typeof v === 'object') continue;
    else out[k] = v;
  }
  return out;
}
