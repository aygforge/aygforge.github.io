// RenderBridge: presents the committed domain state. Camera lives at real world coordinates
// and interpolates position/yaw between tiles; head bob/sway/FOV are offsets only.
// Nothing in here can change gameplay results.
import * as THREE from 'three';
import { WorldBuilder, WORLD, tileCenter, yawOf, dirVec } from './worldBuilder.js';
import { ActorStage, COMBAT_STAGE } from './actorStage.js';
export { COMBAT_STAGE };
import { AssetRegistry } from './assetRegistry.js';
import { FrameMonitor } from '../engine/quality.js';

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const easeOut = (t) => 1 - (1 - t) * (1 - t);
const easeIn = (t) => t * t;
const linear = (t) => t;
// Phase 05 traversal: accel/decel curves whose end/start speed equals the linear cruise speed, so a
// held walk is accelerate -> cruise -> decelerate without a velocity seam between tiles.
const accelIn = (t) => t * t * (2 - t);
const decelOut = (t) => 1 - accelIn(1 - t);
const EASES = { in: accelIn, out: decelOut, linear, inOut: easeInOut };

export class RenderBridge {
  constructor({ container, profile, content, onFatal }) {
    this.container = container;
    this.profile = profile;
    this.content = content;
    this.onFatal = onFatal;
    this.settings = { reducedMotion: false, animSpeed: 1, screenShake: true };
    this.monitor = new FrameMonitor(120);
    this.view = { x: 0, z: 0, yaw: 0, bob: 0, sway: 0, fovKick: 0, nudge: 0, eye: WORLD.EYE, pitch: -0.02 };
    this.tween = null;
    this.motionListeners = new Set();
    this.lastFrameAt = 0;
    this.running = false;
    this.contextLost = false;
    this.world = null;
    this.walkPhase = 0;
    this.renderScaleOverride = null;
    this.debugTrace = [];
    this.#initRenderer();
  }

  #initRenderer() {
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: this.profile.antialias, powerPreference: 'high-performance', alpha: false, stencil: false, preserveDrawingBuffer: false });
    } catch (e) {
      throw new Error('WEBGL_UNAVAILABLE: ' + e.message);
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.domElement.className = 'world-canvas';
    renderer.domElement.setAttribute('aria-label', 'dungeon view');
    this.container.appendChild(renderer.domElement);
    this.renderer = renderer;
    renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.contextLost = true; this.onContextChange?.('lost'); }, false);
    renderer.domElement.addEventListener('webglcontextrestored', () => { this.contextLost = false; this.assets?.markAllDirty(); this.onContextChange?.('restored'); }, false);

    this.scene = new THREE.Scene();
    const pal = this.content.biome.palette;
    this.scene.background = new THREE.Color(pal.fog);
    this.scene.fog = new THREE.Fog(pal.fog, 2.5, this.profile.fogFar);
    this.camera = new THREE.PerspectiveCamera(70, 16 / 9, 0.05, 60);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);
    this.hemi = new THREE.HemisphereLight(pal.ambientSky, pal.ambientGround, 2.1);
    this.scene.add(this.hemi);
    this.playerLight = new THREE.PointLight(pal.playerLight, 4.2, 10, 1.4);
    this.playerLight.position.set(0.25, -0.15, -0.6);
    this.camera.add(this.playerLight);
    // Phase 05 environmental identity: lighting mood blends toward the current room kind's ambience
    this.amb = { base: { fog: new THREE.Color(pal.fog), lantern: new THREE.Color(pal.lantern), hemi: 2.1 }, cur: { lamp: new THREE.Color(pal.lantern), lampScale: 1, hemiScale: 1, fog: new THREE.Color(pal.fog) }, goal: null, kind: null };
    this.lampPool = [];
    for (let i = 0; i < this.profile.pointLights; i++) {
      const l = new THREE.PointLight(pal.lantern, 0, 7.5, 1.7);
      l.userData = { anchor: null, target: 0 };
      this.scene.add(l);
      this.lampPool.push(l);
    }
    this.raycaster = new THREE.Raycaster();
    this.pickGroup = new THREE.Group();
    this.scene.add(this.pickGroup);
    this.assets = new AssetRegistry(this.profile, renderer.capabilities.getMaxAnisotropy()).build(this.content.biome);
    this.builder = new WorldBuilder({ assets: this.assets, decorSet: this.content.decorSet, roomKinds: this.content.roomKinds, profile: this.profile, biome: this.content.biome });
    this.stage = new ActorStage({ scene: this.scene, assets: this.assets, bridge: this });
    this.stage.cullDistance = (this.profile.fogFar || 14) + 1.5; // beyond the fog an actor is invisible anyway
    this.resize();
  }

  get handsCanvases() { return this.assets.hands; }
  handsCanvasesFor(charId) { return this.assets.handsFor(charId); }

  setSettings(s) { Object.assign(this.settings, s); }

  setRenderScale(scale, dprCap) {
    this.renderScaleOverride = { scale, dprCap };
    this.resize();
  }

  resize() {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    const rs = this.renderScaleOverride || { scale: this.profile.renderScale, dprCap: this.profile.dprCap };
    const dpr = Math.min(window.devicePixelRatio || 1, rs.dprCap) * rs.scale;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    const aspect = w / h;
    // Keep ~96 degrees horizontal FOV across 16:9..22:9, clamp vertical FOV for readability.
    const hfov = THREE.MathUtils.degToRad(96);
    const vfov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(hfov / 2) / aspect));
    this.baseFov = Math.min(72, Math.max(50, vfov));
    this.camera.aspect = aspect;
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
    this.pixelRatio = dpr;
  }

  /**
   * Phase 07 biome switch (SH -> AF): palette, fog, lights, surfaces and atlases follow the new biome;
   * the previous world, builder materials and the old biome's textures are disposed (no leak).
   */
  setBiome(content) {
    if (content.biome.id === this.content.biome.id && this.assets.biomeId === content.biome.id) return { changed: false };
    this.content = content;
    if (this.world) { this.scene.remove(this.world.group); this.world.dispose(); this.world = null; }
    this.builder.disposeMaterials();
    const res = this.assets.setBiome(content.biome);
    this.builder = new WorldBuilder({ assets: this.assets, decorSet: content.decorSet, roomKinds: content.roomKinds, profile: this.profile, biome: content.biome });
    const pal = content.biome.palette;
    this.scene.fog.color.set(pal.fog); this.scene.background.set(pal.fog);
    this.hemi.color.set(pal.ambientSky); this.hemi.groundColor.set(pal.ambientGround);
    this.playerLight.color.set(pal.playerLight);
    for (const l of this.lampPool) l.color.set(pal.lantern);
    this.amb = { base: { fog: new THREE.Color(pal.fog), lantern: new THREE.Color(pal.lantern), hemi: 2.1 }, cur: { lamp: new THREE.Color(pal.lantern), lampScale: 1, hemiScale: 1, fog: new THREE.Color(pal.fog) }, goal: null, kind: null };
    this.#trace('biome', { biome: content.biome.id, ...res });
    return { changed: true, ...res };
  }

  /** Build (or rebuild) the world for a topology; snap the camera to pose. */
  loadWorld(topology, pose) {
    if (this.world) { this.scene.remove(this.world.group); this.world.dispose(); }
    this.world = this.builder.build(topology);
    this.scene.add(this.world.group);
    this.topology = topology;
    this.snapTo(pose);
    return this.world.stats;
  }

  /** Raise the boss portcullis (presentation of the domain gate state). */
  openGate(gateId, { instant = false } = {}) {
    const g = this.world?.gates?.get(gateId);
    if (!g) return false;
    if (instant) { g.position.y = g.userData.openY; return true; }
    this.gateAnim = { g, from: g.position.y, to: g.userData.openY, t: 0 };
    return true;
  }

  snapTo(pose) {
    const c = tileCenter(pose.x, pose.y);
    this.view.x = c.x; this.view.z = c.z; this.view.yaw = yawOf(pose.facing);
    this.view.eye = WORLD.EYE; this.view.pitch = -0.02;
    this.inCombatStage = false;
    this.tween = null;
    this.pose = { ...pose };
    this.#assignLamps(true);
    this.#rebuildPicks();
    this.#applyCamera();
  }

  isAnimating() { return !!this.tween; }
  onMotionEnd(fn) { this.motionListeners.add(fn); return () => this.motionListeners.delete(fn); }

  #dur(base) { return base / (this.settings.animSpeed || 1); }

  /** Animate a committed move. chained=true removes ease-in for smooth hold-to-walk. */
  animateMove(from, to, { chained = false, backwards = false, profile = null } = {}) {
    const b = tileCenter(to.x, to.y);
    this.pose = { ...to };
    // profile: 'in' (accelerate) | 'linear' (cruise) | 'out' (decelerate) | 'inOut' (single step)
    const prof = profile || (chained ? 'out' : 'inOut');
    const base = backwards ? 0.5 : prof === 'linear' ? 0.36 : prof === 'inOut' ? 0.44 : 0.42;
    this.tween = {
      kind: 'move', t: 0, dur: this.#dur(base),
      from: { x: this.view.x, z: this.view.z, yaw: this.view.yaw }, to: { x: b.x, z: b.z, yaw: this.view.yaw },
      ease: EASES[prof] || easeInOut, profile: prof, chained, backwards, startedAt: performance.now(),
    };
    this.#assignLamps(false);
    this.#trace('move', { from, to });
  }

  /** Finger released mid-cruise: re-time the rest of the step as a deceleration (no position jump). */
  settleMove() {
    const tw = this.tween;
    if (!tw || tw.kind !== 'move' || tw.combat || (tw.profile !== 'linear' && tw.profile !== 'in')) return false;
    const left = Math.max(0.05, tw.dur * (1 - tw.t));
    tw.from = { x: this.view.x, z: this.view.z, yaw: this.view.yaw };
    tw.t = 0; tw.dur = left * 1.6; tw.ease = decelOut; tw.profile = 'out'; tw.settled = true;
    return true;
  }

  animateTurn(from, to, delta) {
    this.pose = { ...to };
    const target = this.view.yaw - delta * (Math.PI / 2);
    this.tween = { kind: 'turn', t: 0, dur: this.#dur(0.34), from: { x: this.view.x, z: this.view.z, yaw: this.view.yaw }, to: { x: this.view.x, z: this.view.z, yaw: target }, ease: easeInOut, delta, startedAt: performance.now() };
    this.#trace('turn', { from, to });
  }

  animateBump(dir) {
    if (this.tween) return;
    this.tween = { kind: 'bump', t: 0, dur: this.#dur(0.26), dir, from: { x: this.view.x, z: this.view.z, yaw: this.view.yaw }, to: { x: this.view.x, z: this.view.z, yaw: this.view.yaw }, ease: linear };
  }

  // ------------------------------------------------------------------ combat staging
  /** Combat stance: camera stops just inside the doorway, kneels slightly and looks at the enemy line. */
  stagingFor(pose) {
    const c = tileCenter(pose.x, pose.y);
    const d = dirVec(pose.facing);
    return { x: c.x - d.x * COMBAT_STAGE.back, z: c.z - d.z * COMBAT_STAGE.back, eye: COMBAT_STAGE.eye, pitch: COMBAT_STAGE.pitch };
  }

  /** Physical approach: from the previous tile through the door to the staging point. */
  animateCombatEntry(from, to) {
    const st = this.stagingFor(to);
    this.pose = { ...to };
    this.inCombatStage = true;
    this.tween = {
      kind: 'move', t: 0, dur: this.#dur(1.05),
      from: { x: this.view.x, z: this.view.z, yaw: this.view.yaw, eye: this.view.eye, pitch: this.view.pitch },
      to: { x: st.x, z: st.z, yaw: this.view.yaw, eye: st.eye, pitch: st.pitch },
      ease: easeInOut, combat: 'enter', startedAt: performance.now(),
    };
    this.#assignLamps(false);
    this.#trace('combat_enter', { from, to });
  }

  /** Stand up and walk from the staging point back to the tile centre (same corridor). */
  animateCombatExit(pose) {
    const c = tileCenter(pose.x, pose.y);
    this.pose = { ...pose };
    this.inCombatStage = false;
    this.tween = {
      kind: 'move', t: 0, dur: this.#dur(0.7),
      from: { x: this.view.x, z: this.view.z, yaw: this.view.yaw, eye: this.view.eye, pitch: this.view.pitch },
      to: { x: c.x, z: c.z, yaw: yawOf(pose.facing), eye: WORLD.EYE, pitch: -0.02 },
      ease: easeInOut, combat: 'exit', startedAt: performance.now(),
    };
    this.#trace('combat_exit', { pose });
  }

  snapCombat(pose) {
    this.snapTo(pose);
    const st = this.stagingFor(pose);
    Object.assign(this.view, { x: st.x, z: st.z, eye: st.eye, pitch: st.pitch });
    this.inCombatStage = true;
    this.#applyCamera();
  }

  /** Screen position (CSS px within the container) of a world point. */
  project(v3) {
    const p = v3.clone().project(this.camera);
    const w = this.container.clientWidth, h = this.container.clientHeight;
    return { x: (p.x * 0.5 + 0.5) * w, y: (-p.y * 0.5 + 0.5) * h, visible: p.z < 1 && p.z > -1 };
  }

  #trace(kind, data) {
    this.debugTrace.push({ kind, at: Math.round(performance.now()), ...data });
    if (this.debugTrace.length > 50) this.debugTrace.shift();
  }

  #finishTween() {
    const tw = this.tween;
    this.tween = null;
    this.view.x = tw.to.x; this.view.z = tw.to.z;
    if (tw.to.eye !== undefined) { this.view.eye = tw.to.eye; this.view.pitch = tw.to.pitch; }
    // normalise yaw into [-PI, PI) but keep it continuous with the canonical facing
    this.view.yaw = yawOf(this.pose.facing);
    this.view.nudge = 0;
    this.#rebuildPicks();
    for (const fn of [...this.motionListeners]) fn(tw);
  }

  #update(dt) {
    const rm = this.settings.reducedMotion;
    const tw = this.tween;
    let moving = false;
    if (tw) {
      tw.t = Math.min(1, tw.t + dt / tw.dur);
      const k = tw.ease(tw.t);
      if (tw.kind === 'move') {
        this.view.x = tw.from.x + (tw.to.x - tw.from.x) * k;
        this.view.z = tw.from.z + (tw.to.z - tw.from.z) * k;
        if (tw.to.eye !== undefined) {
          this.view.eye = tw.from.eye + (tw.to.eye - tw.from.eye) * k;
          this.view.pitch = tw.from.pitch + (tw.to.pitch - tw.from.pitch) * k;
        }
        moving = true;
        this.walkPhase += dt / tw.dur;
      } else if (tw.kind === 'turn') {
        this.view.yaw = tw.from.yaw + (tw.to.yaw - tw.from.yaw) * k;
        // physical turn: the body pivots on its feet, so the eye swings a little back and dips
        this.view.pivot = rm ? 0 : Math.sin(tw.t * Math.PI) * 0.11;
        this.view.dip = rm ? 0 : Math.sin(tw.t * Math.PI) * 0.035;
      } else if (tw.kind === 'bump') {
        this.view.nudge = rm ? 0 : Math.sin(tw.t * Math.PI) * 0.14;
      }
      if (tw.t >= 1) this.#finishTween();
    }
    if (!tw || tw.kind !== 'turn') { this.view.pivot = (this.view.pivot || 0) * Math.max(0, 1 - dt * 10); this.view.dip = (this.view.dip || 0) * Math.max(0, 1 - dt * 10); }
    // head bob / sway / fov kick are pure offsets
    const targetBob = moving && !rm ? Math.abs(Math.sin(this.walkPhase * Math.PI)) : 0;
    this.view.bob += (targetBob - this.view.bob) * Math.min(1, dt * 14);
    const swayTarget = tw && tw.kind === 'turn' && !rm ? -tw.delta * Math.sin(tw.t * Math.PI) : 0;
    this.view.sway += (swayTarget - this.view.sway) * Math.min(1, dt * 12);
    const fovTarget = moving && !rm ? (tw?.backwards ? -1.5 : 2.5) : 0;
    this.view.fovKick += (fovTarget - this.view.fovKick) * Math.min(1, dt * 6);
    if (this.shakeT > 0) this.shakeT = Math.max(0, this.shakeT - dt * 3.5);
    this.#updateLamps(dt);
    this.#applyCamera();
    this.stage?.update(dt, this.camera, this.settings);
    // Phase 07 ambient machinery: looping gears / bobbing steam (static under Reduced Motion).
    if (this.world?.animated?.length && !rm) {
      const t = performance.now() / 1000;
      for (const a of this.world.animated) {
        if (a.kind === 'spin') a.obj.rotation.z += dt * a.speed;
        else if (a.kind === 'steam') { const k = (t * a.speed + a.phase) % 1; a.obj.position.y = a.y0 + k * 0.7; a.obj.material.opacity = Math.sin(k * Math.PI) * 0.55; a.obj.scale.setScalar(0.6 + k * 0.8); }
        else if (a.kind === 'slide') { a.obj.position.copy(a.from).lerp(a.to, (t * a.speed + a.phase) % 1); }
      }
    }
    if (this.gateAnim) {
      const a = this.gateAnim;
      a.t = Math.min(1, a.t + dt / 1.6);
      a.g.position.y = a.from + (a.to - a.from) * (1 - Math.pow(1 - a.t, 3));
      if (a.t >= 1) this.gateAnim = null;
    }
  }

  shake(amount = 1) { this.shakeT = Math.max(this.shakeT || 0, amount); }

  #applyCamera() {
    const v = this.view;
    const fwd = new THREE.Vector3(-Math.sin(v.yaw), 0, -Math.cos(v.yaw));
    const shake = this.shakeT > 0 && this.settings.screenShake && !this.settings.reducedMotion ? Math.sin(performance.now() / 18) * this.shakeT * 0.035 : 0;
    const back = v.nudge - (v.pivot || 0);
    this.camera.position.set(v.x + fwd.x * back + shake, v.eye + v.bob * 0.05 - 0.02 - (v.dip || 0), v.z + fwd.z * back);
    const drift = this.idleDrift && !this.settings.reducedMotion ? Math.sin(performance.now() / 6500) * 0.32 : 0;
    this.camera.rotation.set(v.pitch + v.bob * 0.006, v.yaw + drift, v.sway * 0.03 + shake * 0.3);
    const fov = this.baseFov + v.fovKick;
    if (Math.abs(this.camera.fov - fov) > 0.01) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); }
    this.camera.updateMatrixWorld();
  }

  /** Presentation-only data for the hands overlay. */
  handsState() {
    const tw = this.tween;
    const moving = tw && tw.kind === 'move';
    return {
      bob: this.view.bob,
      walkPhase: this.walkPhase,
      sway: this.view.sway,
      turning: tw && tw.kind === 'turn' ? tw.delta * Math.sin(tw.t * Math.PI) : 0,
      moving: !!moving,
      nudge: this.view.nudge,
      reduced: this.settings.reducedMotion,
    };
  }

  // ------------------------------------------------------------------ lamps
  #assignLamps(instant) {
    if (!this.world || !this.pose) return;
    this.#setAmbience(instant);
    const c = tileCenter(this.pose.x, this.pose.y);
    const ahead = c.clone().addScaledVector(dirVec(this.pose.facing), 2);
    const anchors = [...this.world.lightAnchors].sort((p, q) => p.distanceToSquared(ahead) - q.distanceToSquared(ahead)).slice(0, this.lampPool.length);
    const free = this.lampPool.filter((l) => !anchors.some((a) => l.userData.anchor && l.userData.anchor.equals(a)));
    for (const a of anchors) {
      if (this.lampPool.some((l) => l.userData.anchor && l.userData.anchor.equals(a))) continue;
      const l = free.shift();
      if (!l) break;
      l.userData.pendingAnchor = a;
      if (instant || l.intensity < 0.05) { l.userData.anchor = a; l.position.copy(a); l.userData.pendingAnchor = null; }
      l.userData.target = 0;
    }
    for (const l of this.lampPool) {
      const keep = l.userData.anchor && anchors.some((a) => a.equals(l.userData.anchor)) && !l.userData.pendingAnchor;
      l.userData.target = keep ? 1 : 0;
      if (instant) l.intensity = keep ? 5 : 0;
    }
  }

  /** Target the lighting mood of the room kind at the current pose (data: room_kinds.json ambience). */
  #setAmbience(instant = false) {
    if (!this.pose || !this.topology || !this.amb) return;
    const room = this.topology.rooms.find((r) => r.x === this.pose.x && r.y === this.pose.y);
    const kind = room?.kind || 'corridor';
    const def = this.content.roomKinds?.[kind]?.ambience || this.content.roomKinds?.corridor?.ambience;
    if (!def) return;
    this.amb.kind = kind;
    this.amb.goal = { lamp: new THREE.Color(def.lamp), lampScale: def.lampScale, hemiScale: def.hemiScale, fog: this.amb.base.fog.clone().lerp(new THREE.Color(def.fogTint), def.fogMix) };
    if (instant) { const c = this.amb.cur, g = this.amb.goal; c.lamp.copy(g.lamp); c.fog.copy(g.fog); c.lampScale = g.lampScale; c.hemiScale = g.hemiScale; this.#applyAmbience(); }
  }

  #applyAmbience() {
    const c = this.amb.cur;
    for (const l of this.lampPool) l.color.copy(c.lamp);
    this.hemi.intensity = this.amb.base.hemi * c.hemiScale * (this.combatHemi || 1);
    this.scene.fog.color.copy(c.fog);
    this.scene.background.copy(c.fog);
  }

  ambienceProbe() { return this.amb ? { kind: this.amb.kind, lampScale: +this.amb.cur.lampScale.toFixed(3), hemiScale: +this.amb.cur.hemiScale.toFixed(3), lamp: `#${this.amb.cur.lamp.getHexString()}`, fog: `#${this.amb.cur.fog.getHexString()}` } : null; }

  #updateLamps(dt) {
    if (this.amb?.goal) {
      const c = this.amb.cur, g = this.amb.goal, k = Math.min(1, dt * 1.6);
      c.lamp.lerp(g.lamp, k); c.fog.lerp(g.fog, k);
      c.lampScale += (g.lampScale - c.lampScale) * k; c.hemiScale += (g.hemiScale - c.hemiScale) * k;
      this.#applyAmbience();
    }
    const flicker = this.settings.reducedFlashes ? 0 : 1;
    const t = performance.now() / 1000;
    for (const [i, l] of this.lampPool.entries()) {
      if (l.userData.pendingAnchor && l.intensity < 0.05) {
        l.userData.anchor = l.userData.pendingAnchor;
        l.userData.pendingAnchor = null;
        l.position.copy(l.userData.anchor);
        l.userData.target = 1;
      }
      const goal = l.userData.target * (this.amb?.cur.lampScale || 1) * (5 + flicker * (Math.sin(t * 7.3 + i * 2) * 0.35 + Math.sin(t * 13.1 + i) * 0.2));
      l.intensity += (goal - l.intensity) * Math.min(1, dt * 5);
    }
  }

  // ------------------------------------------------------------------ picking (tap doors)
  #rebuildPicks() {
    // Pick planes share one geometry + material (Phase 04: no per-move allocations / leaks).
    this.pickGroup.clear();
    if (!this.pose || !this.topology) return;
    const room = this.topology.rooms.find((r) => r.x === this.pose.x && r.y === this.pose.y);
    if (!room) return;
    const c = tileCenter(room.x, room.y);
    this.pickMat = this.pickMat || new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });
    this.pickGeo = this.pickGeo || new THREE.PlaneGeometry(WORLD.TILE * 0.9, WORLD.HEIGHT);
    const mat = this.pickMat;
    for (let d = 0; d < 4; d++) {
      if (!room.edges[d]) continue;
      const m = new THREE.Mesh(this.pickGeo, mat);
      m.position.copy(c).addScaledVector(dirVec(d), WORLD.TILE / 2).setY(WORLD.HEIGHT / 2);
      m.rotation.y = yawOf(d);
      m.userData.dir = d;
      this.pickGroup.add(m);
    }
  }

  /** Returns the edge direction tapped at normalized device coords, or null. */
  pick(ndcX, ndcY) {
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const hits = this.raycaster.intersectObjects(this.pickGroup.children, false);
    return hits.length ? hits[0].object.userData.dir : null;
  }

  // ------------------------------------------------------------------ loop
  start() {
    if (this.running) return;
    this.running = true;
    this.lastFrameAt = performance.now();
    const frame = (now) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(frame);
      const minInterval = this.profile.targetFps <= 30 ? 1000 / 31 : 0;
      if (now - this.lastFrameAt < minInterval) return;
      const dtMs = Math.min(100, now - this.lastFrameAt);
      this.lastFrameAt = now;
      this.monitor.push(dtMs);
      this.#update(dtMs / 1000);
      this.onFrame?.(dtMs / 1000);
      if (!this.contextLost) {
        try { this.renderer.render(this.scene, this.camera); } catch (e) { this.onFatal?.(e); this.stop(); }
      }
    };
    this.raf = requestAnimationFrame(frame);
  }

  stop() {
    this.running = false;
    if (this.raf) cancelAnimationFrame(this.raf);
  }

  /** Advance presentation without rAF (used by tests / when backgrounded tween must finish). */
  finishMotionNow() { while (this.tween) this.#update(0.05); }

  renderOnce() { this.#update(0); this.renderer.render(this.scene, this.camera); }

  probe() {
    const info = this.renderer.info;
    return {
      camera: { x: +this.camera.position.x.toFixed(4), y: +this.camera.position.y.toFixed(4), z: +this.camera.position.z.toFixed(4), yaw: +this.view.yaw.toFixed(4), fov: +this.camera.fov.toFixed(2) },
      animating: !!this.tween,
      tweenKind: this.tween?.kind || null,
      fps: +this.monitor.fps().toFixed(1),
      frameMsAvg: +this.monitor.avg().toFixed(2),
      frameMsP95: +this.monitor.p95().toFixed(2),
      drawCalls: info.render.calls,
      triangles: info.render.triangles,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
      pixelRatio: +this.pixelRatio.toFixed(3),
      worldStats: this.world?.stats || null,
      view: { eye: +this.view.eye.toFixed(3), pitch: +this.view.pitch.toFixed(3), inCombatStage: !!this.inCombatStage },
      stage: this.stage ? this.stage.probe() : null,
      assetsBuildMs: Math.round(this.assets.buildMs),
      contextLost: this.contextLost,
    };
  }

  dispose() {
    this.stop();
    this.world?.dispose();
    this.stage?.dispose();
    this.builder.disposeMaterials();
    this.assets.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
