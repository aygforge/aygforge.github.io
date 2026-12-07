// ActorStage: 2D billboard enemies/helpers living in the persistent 3D world.
// Unresolved combat rooms show their (seed-bound) encounter idling at the room centre, visible
// from the corridor. On combat start the same billboards step into a readable line in front of
// the staging camera. All animation is presentation-only (domain results arrive via events).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { tileCenter, dirVec, rightVec, WORLD } from './worldBuilder.js';
import { ENEMY_OVERLAYS, ENEMY_LAYERS } from '../../assets/generators/enemies.js';

export const COMBAT_STAGE = Object.freeze({ back: 1.6, eye: 0.95, pitch: -0.12, enemyAhead: 1.6 });
const LINE_SPACING = { 1: [0], 2: [-0.72, 0.72], 3: [-1.18, 0, 1.18] };
// Elite/boss staging: the primary actor stands centre-back (big), supports take the side slots in
// front of it, so they never cover the primary's part regions. Offsets: [right, extra depth].
const SUPPORT_SLOTS = [[-1.12, -0.55], [1.12, -0.55]];
const PRIMARY_DEPTH = { line: 0, elite: 0.15, boss: 0.1 };
// Targeting highlight palette (Phase 05): body = silhouette rim behind the sprite, part = mask over
// that part layer only. Colours + pulse + rim width differ per state (never colour alone).
export const TARGET_STYLE = Object.freeze({
  eligible: { color: 0xffc860, opacity: 0.38, scale: 1.035, pulse: true },
  hover: { color: 0xfff2c0, opacity: 0.7, scale: 1.05, pulse: false },
  selected: { color: 0xffd860, opacity: 0.95, scale: 1.06, pulse: false },
  invalid: { color: 0xff5a4a, opacity: 0.75, scale: 1.045, pulse: false },
  committed: { color: 0xffffff, opacity: 1, scale: 1.07, pulse: false },
});
export const PART_STYLE = Object.freeze({
  eligible: { color: 0x8fd0ff, opacity: 0.22, pulse: true },
  hover: { color: 0xbfe6ff, opacity: 0.5, pulse: false },
  selected: { color: 0xffd860, opacity: 0.62, pulse: false },
  invalid: { color: 0xff5a4a, opacity: 0.5, pulse: false },
  hit: { color: 0xffffff, opacity: 0.8, pulse: false },
  committed: { color: 0xffffff, opacity: 0.85, pulse: false },
  // Phase 07: a DISRUPTED (temporary) mechanism keeps a flickering amber glow + rattle until it recovers;
  // a DISABLED one swaps to its broken art and throws chips (permanent). Two different looks, not a recolour.
  disrupted: { color: 0xffa040, opacity: 0.4, pulse: true, flicker: true },
});
const SIL_VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const SIL_FRAG = 'uniform sampler2D map; uniform vec3 color; uniform float opacity; varying vec2 vUv; void main() { vec4 c = texture2D(map, vUv); if (c.a < 0.45) discard; gl_FragColor = vec4(color, opacity); }';
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export class ActorStage {
  constructor({ scene, assets, bridge }) {
    this.scene = scene;
    this.assets = assets;
    this.bridge = bridge;
    this.group = new THREE.Group();
    this.group.name = 'actors';
    scene.add(this.group);
    this.rooms = new Map(); // roomId -> [visual]
    this.byUid = new Map();
    this.helper = null;
    this.t = 0;
    this.shadowMat = new THREE.MeshBasicMaterial({ map: assets.shadowTex, transparent: true, depthWrite: false, fog: true });
  }

  #silMat(tex) {
    return new THREE.ShaderMaterial({ uniforms: { map: { value: tex }, color: { value: new THREE.Color(0xffffff) }, opacity: { value: 0 } }, vertexShader: SIL_VERT, fragmentShader: SIL_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  }

  /**
   * Targeting states. spec: { bodies: {uid: 'eligible'|'hover'|'selected'|'invalid'} }. Phase 06.1: every
   * enemy is one target, so only the whole-silhouette rim is used (layer masks remain for hit flashes).
   */
  setTargeting(spec = {}) {
    for (const v of this.byUid.values()) {
      const st = spec.bodies?.[v.uid] || null;
      v.tState = st;
      const parts = (spec.parts || []).filter((p) => p.uid === v.uid);
      v.partTarget = Object.fromEntries(parts.map((p) => [p.layer, p.state]));
      this.#syncHighlight(v);
    }
  }
  /** Brief flash on release: committed body (rim) or committed part (mask). */
  commitFlash(uid, layer = null) {
    const v = this.byUid.get(uid);
    if (!v) return;
    v.flash = { layer, t: 1 };
    this.#syncHighlight(v);
  }
  #syncHighlight(v) {
    if (!v.base && !v.body.children.length) return;
    const src = v.merged || v.body.children.find((m) => m.isMesh);
    if (!src) return;
    // body rim
    const want = v.tState || (v.flash && !v.flash.layer ? 'committed' : null);
    if (want && !v.dead) {
      if (!v.rim) { v.rim = new THREE.Mesh(src.geometry, this.#silMat(this.assets.enemyAtlas.texture)); v.rim.renderOrder = 1; v.rim.name = 'target-rim'; v.body.add(v.rim); }
      v.rim.geometry = src.geometry;
      const sty = TARGET_STYLE[want];
      v.rim.material.uniforms.color.value.setHex(sty.color);
      v.rim.userData = { ...sty, state: want };
      v.rim.scale.set(sty.scale, sty.scale * 1.01, 1);
      v.rim.position.set(0, -0.01, -0.02);
      v.rim.visible = true;
    } else if (v.rim) v.rim.visible = false;
    // part masks
    v.masks = v.masks || {};
    const flashLayer = v.flash?.layer || null;
    for (const [layer, L] of Object.entries(v.layers)) {
      const st = v.partTarget?.[layer] || (flashLayer === layer ? 'committed' : null) || (v.partHit?.layer === layer ? 'hit' : null) || (v.disrupted?.has(layer) && L.state === 'active' ? 'disrupted' : null);
      const show = st && L.state !== 'removed' && L.state !== 'hidden' && !v.dead;
      if (show) {
        const geo = (L.state === 'broken' && L.broken.geometry ? L.broken : L.active).geometry;
        if (!v.masks[layer]) { const m = new THREE.Mesh(geo, this.#silMat(this.assets.enemyAtlas.texture)); m.renderOrder = 3; m.position.z = 0.02; m.name = 'part-mask:' + layer; v.body.add(m); v.masks[layer] = m; }
        const m = v.masks[layer];
        m.geometry = geo;
        const sty = PART_STYLE[st];
        m.material.uniforms.color.value.setHex(sty.color);
        m.userData = { ...sty, state: st };
        m.visible = true;
      } else if (v.masks[layer]) v.masks[layer].visible = false;
    }
  }
  /** Highlight probe for QA: body rim state + visible part masks. */
  targetingProbe() {
    return [...this.byUid.values()].map((v) => ({ uid: v.uid, body: v.rim?.visible ? v.rim.userData.state : null, parts: Object.fromEntries(Object.entries(v.masks || {}).filter(([, m]) => m.visible).map(([k, m]) => [k, m.userData.state])) }));
  }

  #layerMesh(rectId, mat, z) {
    const r = this.assets.enemyAtlas.rects[rectId];
    if (!r) throw new Error('missing enemy atlas cell ' + rectId);
    const geo = new THREE.PlaneGeometry(1, 1);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, r[0] + uv.getX(i) * (r[2] - r[0]), r[1] + uv.getY(i) * (r[3] - r[1]));
    geo.translate(0, 0.5, z);
    return new THREE.Mesh(geo, mat);
  }

  /**
   * Layered billboard: base + (active, broken) quad per part layer. The quads are never drawn on their
   * own: the visible ones are merged into ONE mesh per actor (one draw call), rebuilt only when a part
   * state or phase overlay changes. The quads stay as sources for debris and the QA probe.
   */
  #makeVisual({ defId, art, size, pos, layers = null, overlays = [] }) {
    const mat = new THREE.MeshLambertMaterial({ map: this.assets.enemyAtlas.texture, alphaTest: 0.45, side: THREE.DoubleSide, emissive: new THREE.Color(0x2a1a10) });
    const body = new THREE.Group();
    const layerMeshes = {};
    const quads = [];
    let base;
    if (layers) {
      base = this.#layerMesh(`${art}:base`, mat, 0);
      quads.push(base);
      layers.forEach((layer, i) => {
        const active = this.#layerMesh(`${art}:${layer}`, mat, 0.004 * (i + 1));
        const broken = overlays.includes(layer) ? { visible: false, geometry: null } : this.#layerMesh(`${art}:${layer}:broken`, mat, 0.004 * (i + 1));
        broken.visible = false;
        quads.push(active, broken);
        layerMeshes[layer] = { active, broken, state: 'active' };
        if (overlays.includes(layer)) { active.visible = false; layerMeshes[layer].state = 'hidden'; layerMeshes[layer].overlay = true; }
      });
    } else body.add(this.#layerMesh(art, mat, 0));
    const w = size[0] * 1.08, h = size[1] * 1.08;
    const s = Math.max(w, h);
    body.scale.set(s, s, 1);
    body.position.y = -s * 0.02;
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.012;
    shadow.scale.set(w * 0.9, w * 0.45, 1);
    const root = new THREE.Group();
    root.add(shadow, body);
    root.position.copy(pos);
    this.group.add(root);
    const v = { defId, art, root, body, shadow, mat, layers: layerMeshes, base, quads, merged: null, debris: [], size: s, home: pos.clone(), target: pos.clone(), from: pos.clone(), moveT: 1, moveDur: 0.8, phase: pos.x * 1.7 + pos.z, lungeT: 0, lungeDir: new THREE.Vector3(), hitT: 0, wobbleT: 0, dead: false, deadT: 0, uid: null };
    if (layers) this.#rebuild(v);
    return v;
  }

  /** Merge the base + every visible layer quad (in draw order) into the actor's single mesh. */
  #rebuild(v) {
    if (!v.base) return;
    const geos = [v.base.geometry];
    for (const L of Object.values(v.layers)) { if (L.active.visible) geos.push(L.active.geometry); if (L.broken.visible && L.broken.geometry) geos.push(L.broken.geometry); }
    const merged = mergeGeometries(geos, false);
    if (v.merged) { v.body.remove(v.merged); v.merged.geometry.dispose(); }
    v.merged = new THREE.Mesh(merged, v.mat);
    v.merged.name = 'actor:' + v.defId;
    v.body.add(v.merged);
    if (v.rim) v.rim.geometry = merged;
    if (v.uid) this.#syncHighlight(v);
  }

  #visualFor(d, pos) {
    const v = this.#makeVisual({ defId: d.id, art: d.art, size: d.size, pos, layers: [...(ENEMY_LAYERS[d.art] || [])], overlays: ENEMY_OVERLAYS[d.art] || [] });
    // the boss stands right under the arena lamps: keep its dark palette readable instead of washed out
    // Dark-palette sprites (the boss) would be washed out by the shared warm emissive lift.
    if (d.role === 'boss') { v.emBase = [0.03, 0.015, 0.02]; v.mat.color.setRGB(1.25, 1.18, 1.22); }
    return v;
  }

  /** Presentation-only phase overlays (e.g. the Keeper's Phase 2 glow). */
  setPhase(uid, phase, overlayByPhase = {}) {
    const v = this.byUid.get(uid);
    if (!v) return;
    const show = new Set(Object.entries(overlayByPhase).filter(([p]) => Number(p) <= phase).flatMap(([, l]) => l));
    for (const [k, L] of Object.entries(v.layers)) if (L.overlay) { L.active.visible = show.has(k); L.state = show.has(k) ? 'active' : 'hidden'; }
    this.#rebuild(v);
    if (show.size) v.wobbleT = 1;
  }

  /** Sprite layer state (mechanism visual): active -> broken swaps the layer; removed hides it and throws debris. */
  setPartState(uid, layer, state, { animate = true } = {}) {
    const v = this.byUid.get(uid);
    const L = v?.layers[layer];
    if (!L || L.overlay || L.state === state) return;
    const prev = L.state;
    L.state = state;
    L.active.visible = state === 'active';
    L.broken.visible = state === 'broken';
    this.#rebuild(v);
    if (!animate) return;
    v.wobbleT = 1;
    if (state === 'removed') {
      const src = prev === 'broken' ? L.broken : L.active;
      const m = new THREE.MeshLambertMaterial({ map: this.assets.enemyAtlas.texture, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide, emissive: new THREE.Color(0x6a4a20) });
      const debris = new THREE.Mesh(src.geometry, m);
      debris.position.z = 0.03;
      v.body.add(debris);
      v.debris.push({ mesh: debris, t: 0, dir: layer.length % 2 ? 1 : -1 });
    }
  }

  partStates(uid) { const v = this.byUid.get(uid); return v ? Object.fromEntries(Object.entries(v.layers).map(([k, x]) => [k, x.state])) : {}; }

  /** Screen rect (CSS px) of a sprite-space region {x,y,w,h} in 0..100 drawing units. */
  regionRect(uid, region, pad = 0.05) {
    const v = this.byUid.get(uid);
    if (!v || v.dead) return null;
    const s = v.size;
    const th = v.body.rotation.y;
    const right = new THREE.Vector3(Math.cos(th), 0, -Math.sin(th));
    const base = v.root.position.clone().add(v.body.position);
    const pt = (u, w) => {
      const fx = pad + (u / 100) * (1 - 2 * pad), fy = pad + (w / 100) * (1 - 2 * pad);
      return this.bridge.project(base.clone().addScaledVector(right, (fx - 0.5) * s).add(new THREE.Vector3(0, (1 - fy) * s, 0)));
    };
    const ps = [pt(region.x, region.y), pt(region.x + region.w, region.y), pt(region.x, region.y + region.h), pt(region.x + region.w, region.y + region.h)];
    const xs = ps.map((p) => p.x), ys = ps.map((p) => p.y);
    return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys), visible: ps.every((p) => p.visible) };
  }

  clearAll() {
    for (const list of this.rooms.values()) for (const v of list) this.#dispose(v);
    this.rooms.clear();
    this.byUid.clear();
    if (this.helper) { this.#dispose(this.helper); this.helper = null; }
  }

  #dispose(v) {
    this.group.remove(v.root);
    v.body.traverse((o) => { if (o.isMesh && !v.debris.some((d) => d.mesh === o)) o.geometry.dispose(); });
    for (const q of v.quads || []) q.geometry?.dispose();
    for (const d of v.debris) d.mesh.material.dispose();
    v.rim?.material.dispose();
    for (const m of Object.values(v.masks || {})) m.material.dispose();
    v.shadow.geometry.dispose();
    v.mat.dispose();
  }

  /** Idle encounters for every unresolved combat room. idleFor(room) -> [enemyDef] (presentation reads domain binding). */
  syncWorld(topology, resolved, idleFor, activeRoomId = null) {
    this.clearAll();
    for (const room of topology.rooms) {
      if (!['combat', 'elite', 'boss'].includes(room.kind) || resolved.includes(room.id) || room.id === activeRoomId) continue;
      const defs = idleFor(room);
      const c = tileCenter(room.x, room.y);
      const list = defs.map((d, i) => {
        const a = (i / Math.max(1, defs.length)) * Math.PI * 2 + room.x;
        const off = defs.length > 1 ? new THREE.Vector3(Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55) : new THREE.Vector3();
        return this.#visualFor(d, c.clone().add(off));
      });
      this.rooms.set(room.id, list);
    }
  }

  /** Combat start: reuse the idle billboards of the room and walk them into a line. */
  beginCombat(room, facing, enemies, defOf, { instant = false } = {}) {
    let list = this.rooms.get(room.id) || [];
    const c = tileCenter(room.x, room.y);
    const fwd = dirVec(facing);
    const right = rightVec(facing);
    const primaries = enemies.filter((e) => e.primary !== false);
    const staging = primaries.length === 1 ? (primaries[0].role === 'boss' ? 'boss' : primaries[0].role === 'elite' ? 'elite' : 'line') : 'line';
    this.staging = { room, c, fwd, right, mode: staging, defOf, slots: {} };
    const offs = LINE_SPACING[primaries.length] || LINE_SPACING[3];
    let pi = 0;
    enemies.forEach((e, i) => {
      let v = list[i];
      const d = defOf(e.defId);
      if (!v || v.defId !== e.defId) { v = this.#visualFor(d, c.clone()); list.push(v); }
      v.uid = e.uid;
      // Phase 06.1: a disabled mechanism shows its sprite layer in the broken state (visual only)
      for (const m of e.mechs || []) {
        const layer = (d.mechanisms || []).find((x) => x.id === m.mechId)?.layer;
        if (layer) this.setPartStateOn(v, layer, m.state === 'disabled' ? 'broken' : 'active');
        if (layer && m.state === 'disrupted') (v.disrupted = v.disrupted || new Set()).add(layer); // resume keeps the look
      }
      let target;
      if (e.primary === false && !e.alive) target = c.clone(); // fallen supports keep no slot
      else if (e.primary === false) target = this.#supportSlot(e.uid);
      else {
        // middle enemy a touch further back so all three read clearly; bosses stand back to fit the frame
        const depth = COMBAT_STAGE.enemyAhead + (primaries.length === 3 && pi === 1 ? 0.35 : 0) + PRIMARY_DEPTH[staging];
        target = c.clone().addScaledVector(fwd, depth).addScaledVector(right, offs[pi] || 0);
        pi += 1;
      }
      this.#moveTo(v, target, instant ? 0 : 0.85);
      if (!e.alive) { v.dead = true; v.deadT = 1; v.root.visible = false; }
      this.byUid.set(e.uid, v);
      if (e.phase > 1) this.setPhase(e.uid, e.phase, d.overlayByPhase);
    });
    this.rooms.set(room.id, list);
    this.activeRoom = room.id;
  }

  /** Free side slot for a support (deterministic: first free slot, re-used after a support falls). */
  #supportSlot(uid) {
    const st = this.staging;
    const taken = new Set(Object.entries(st.slots).filter(([u]) => { const v = this.byUid.get(u); return u !== uid && v && !v.dead; }).map(([, i]) => i));
    let i = 0;
    while (taken.has(i) && i < SUPPORT_SLOTS.length - 1) i++;
    st.slots[uid] = i;
    const [r, dz] = SUPPORT_SLOTS[i];
    return st.c.clone().addScaledVector(st.fwd, COMBAT_STAGE.enemyAhead + dz).addScaledVector(st.right, r);
  }

  /** Mid-combat summon: the support pops out next to its summoner and walks to a free side slot. */
  addCombatActor(e, d, fromUid = null) {
    if (!this.staging) return;
    const list = this.rooms.get(this.staging.room.id) || [];
    const from = this.byUid.get(fromUid);
    const v = this.#visualFor(d, from ? from.root.position.clone() : this.staging.c.clone());
    v.uid = e.uid;
    list.push(v);
    this.rooms.set(this.staging.room.id, list);
    this.byUid.set(e.uid, v);
    v.body.scale.set(v.size * 0.2, v.size * 0.2, 1);
    v.wobbleT = 1;
    this.#moveTo(v, this.#supportSlot(e.uid), 0.6);
  }

  setPartStateOn(v, layer, state) {
    const L = v.layers[layer];
    if (!L || L.overlay) return;
    L.state = state;
    L.active.visible = state === 'active';
    L.broken.visible = state === 'broken';
    this.#rebuild(v);
  }

  endCombat(roomId) {
    const list = this.rooms.get(roomId) || [];
    for (const v of list) this.#dispose(v);
    this.rooms.delete(roomId);
    for (const [uid, v] of [...this.byUid]) if (list.includes(v)) this.byUid.delete(uid);
    this.removeHelper();
    this.activeRoom = null;
  }

  #moveTo(v, target, dur) {
    v.from.copy(v.root.position);
    v.target.copy(target);
    v.home.copy(target);
    v.moveT = dur > 0 ? 0 : 1;
    v.moveDur = dur;
    if (dur <= 0) v.root.position.copy(target);
  }

  // ---------------------------------------------------------------- helper (player side)
  showHelper(uid, defId, art, facingPose, { instant = false } = {}) {
    if (this.helper && this.helper.uid === uid) return;
    this.removeHelper();
    const st = this.bridge.stagingFor(facingPose);
    const fwd = dirVec(facingPose.facing);
    const right = rightVec(facingPose.facing);
    const pos = new THREE.Vector3(st.x, 0, st.z).addScaledVector(fwd, 1.9).addScaledVector(right, -1.05);
    const v = this.#makeVisual({ defId, art, size: [0.48, 0.62], pos: pos.clone().addScaledVector(fwd, instant ? 0 : -0.5) });
    v.uid = uid;
    v.isHelper = true;
    this.#moveTo(v, pos, instant ? 0 : 0.45);
    this.helper = v;
    this.byUid.set(uid, v);
  }
  removeHelper() {
    if (!this.helper) return;
    this.byUid.delete(this.helper.uid);
    this.#dispose(this.helper);
    this.helper = null;
  }

  // ---------------------------------------------------------------- reactions
  lunge(uid, towardCamera = true) {
    const v = this.byUid.get(uid);
    if (!v || v.dead) return;
    const cam = this.bridge.camera.position;
    const dir = towardCamera ? new THREE.Vector3(cam.x - v.home.x, 0, cam.z - v.home.z) : new THREE.Vector3(v.home.x - cam.x, 0, v.home.z - cam.z);
    v.lungeDir.copy(dir.normalize());
    v.lungeT = 1;
  }
  /**
   * Body hit reaction by damage type (distinct motion, not a recolour): cut = lateral shear,
   * impact = knock-back + squash, mechanical = rattling jitter, neutral = short recoil.
   * opts: { type, weak, blocked (fully absorbed by Block -> blue absorb pulse, no flesh flash), hits }
   */
  hit(uid, strength = 1, opts = {}) {
    const v = this.byUid.get(uid);
    if (!v) return;
    const type = opts.type || 'neutral';
    if (opts.blocked) { v.absorbT = 1; v.react = { type: 'absorb', t: 1 }; return; }
    v.hitT = Math.min(1, 0.6 + strength * 0.4);
    v.react = { type, t: 1, k: Math.min(1, 0.5 + strength * 0.5) * (opts.weak ? 1.25 : 1), dir: (v.reactFlip = !v.reactFlip) ? 1 : -1 };
  }
  /** Part-only hit: flashes that part's mask and nudges it; no body HP flash. */
  hitPart(uid, layer, opts = {}) {
    const v = this.byUid.get(uid);
    if (!v) return;
    v.partHit = { layer, t: 1 };
    v.react = { type: 'part', t: 1, k: opts.weak ? 0.7 : 0.45, dir: (v.reactFlip = !v.reactFlip) ? 1 : -1 };
    this.#syncHighlight(v);
  }
  /** Phase 07: persistent "disrupted" look on a mechanism layer (cleared when it recovers or breaks). */
  setPartDisrupted(uid, layer, on) {
    const v = this.byUid.get(uid);
    if (!v || !v.layers?.[layer]) return;
    v.disrupted = v.disrupted || new Set();
    if (on) v.disrupted.add(layer); else v.disrupted.delete(layer);
    this.#syncHighlight(v);
  }
  /** Phase 07: enemy attack anticipation — a short pull-back before the lunge (readable "it's coming"). */
  windup(uid) {
    const v = this.byUid.get(uid);
    if (!v || v.dead) return;
    const cam = this.bridge.camera.position;
    v.windDir = new THREE.Vector3(v.home.x - cam.x, 0, v.home.z - cam.z).normalize();
    v.windT = 1;
  }
  /** A part breaks: small chips fly from that layer (removal keeps its detach-fall debris). */
  breakChips(uid, layer) {
    const v = this.byUid.get(uid);
    const L = v?.layers[layer];
    if (!L || L.overlay) return;
    for (let i = 0; i < 3; i++) {
      const m = new THREE.MeshLambertMaterial({ map: this.assets.enemyAtlas.texture, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide, emissive: new THREE.Color(0x553318) });
      const chip = new THREE.Mesh(L.active.geometry, m);
      chip.scale.set(0.3, 0.3, 1);
      chip.position.z = 0.03;
      v.body.add(chip);
      v.debris.push({ mesh: chip, t: 0, dir: i % 2 ? 1 : -1, chip: i + 1 });
    }
  }
  defeat(uid) {
    const v = this.byUid.get(uid);
    if (!v || v.dead) return;
    v.dead = true;
    v.deadT = 0;
    v.tState = null; v.partTarget = {}; v.partHit = null; v.flash = null;
    this.#syncHighlight(v);
  }

  /** Screen anchor of an actor: head top + bounding box (CSS px). */
  screenBox(uid) {
    const v = this.byUid.get(uid);
    if (!v) return null;
    const p = v.root.position;
    const top = this.bridge.project(new THREE.Vector3(p.x, v.size * 0.98, p.z));
    const bottom = this.bridge.project(new THREE.Vector3(p.x, 0.05, p.z));
    const halfW = Math.abs(bottom.y - top.y) * 0.36;
    return { x: top.x, top: top.y, bottom: bottom.y, left: top.x - halfW, right: top.x + halfW, visible: top.visible && !v.dead };
  }

  // ---------------------------------------------------------------- per-frame
  update(dt, camera, settings) {
    this.t += dt;
    const rm = settings.reducedMotion;
    const speed = settings.animSpeed || 1;
    const all = [...[...this.rooms.values()].flat(), ...(this.helper ? [this.helper] : [])];
    for (const v of all) {
      // idle encounters beyond the fog are not drawn at all (combat actors always are)
      if (!v.uid && !v.dead && this.cullDistance) {
        const dx = camera.position.x - v.root.position.x, dz = camera.position.z - v.root.position.z;
        v.root.visible = dx * dx + dz * dz < this.cullDistance * this.cullDistance;
        if (!v.root.visible) continue;
      }
      if (v.moveT < 1) {
        v.moveT = Math.min(1, v.moveT + (dt * speed) / v.moveDur);
        v.root.position.lerpVectors(v.from, v.target, ease(v.moveT));
      }
      // cylindrical billboard: face the camera around Y only
      v.body.rotation.y = Math.atan2(camera.position.x - v.root.position.x, camera.position.z - v.root.position.z);
      const walking = v.moveT < 1;
      const bob = rm ? 0 : Math.sin(this.t * (walking ? 11 : 2.4) + v.phase) * (walking ? 0.05 : 0.025);
      let lunge = 0;
      if (v.lungeT > 0) {
        v.lungeT = Math.max(0, v.lungeT - dt * speed * 3.2);
        lunge = Math.sin((1 - v.lungeT) * Math.PI) * (rm ? 0.12 : 0.55);
      }
      let wind = 0;
      if (v.windT > 0) { v.windT = Math.max(0, v.windT - dt * speed * 5.5); wind = Math.sin((1 - v.windT) * Math.PI * 0.5) * (rm ? 0.04 : 0.16) * (v.windT > 0 ? 1 : 0); }
      v.body.position.set(v.lungeDir.x * lunge + (v.windDir?.x || 0) * wind, Math.max(0, bob) - v.size * 0.02 + wind * 0.15, v.lungeDir.z * lunge + (v.windDir?.z || 0) * wind);
      // squash the shadow on hops / lunges
      const sq = 1 - Math.max(0, bob) * 4 - lunge * 0.2;
      v.shadow.scale.set(v.size * 0.75 * sq, v.size * 0.36 * sq, 1);
      v.shadow.position.set(v.lungeDir.x * lunge, 0.012, v.lungeDir.z * lunge);
      // hit flash (reduced flashes -> gentle tint) + knock wobble
      if (v.hitT > 0) {
        v.hitT = Math.max(0, v.hitT - dt * speed * 4);
        const k = settings.reducedFlashes ? v.hitT * 0.35 : v.hitT;
        const eb = v.emBase || [0.16, 0.1, 0.06];
        v.mat.emissive.setRGB(eb[0] + k * 0.9, eb[1] + k * 0.45, eb[2] + k * 0.3);
        v.body.rotation.z = rm ? 0 : Math.sin(v.hitT * 18) * 0.06 * v.hitT;
      } else {
        const eb = v.emBase || [0.16, 0.1, 0.06];
        v.mat.emissive.setRGB(eb[0], eb[1], eb[2]);
        v.body.rotation.z = 0;
      }
      // typed reactions (presentation only)
      if (v.react) {
        const r = v.react;
        r.t = Math.max(0, r.t - dt * speed * (r.type === 'mechanical' ? 3.2 : 4));
        const k = (r.k || 0.6) * r.t;
        if (!rm) {
          if (r.type === 'cut') { v.body.rotation.z += r.dir * 0.16 * k; v.body.position.x += r.dir * 0.06 * k; }
          else if (r.type === 'impact') { v.body.position.y -= 0.03 * k; v.body.scale.set(v.size * (1 + 0.08 * k), v.size * (1 - 0.1 * k), 1); v.body.translateZ(-0.18 * k); }
          else if (r.type === 'mechanical') { v.body.position.x += Math.sin(this.t * 90) * 0.025 * k; v.body.rotation.z += Math.sin(this.t * 70) * 0.04 * k; }
          else if (r.type === 'part') { v.body.rotation.z += r.dir * 0.05 * k; }
          else if (r.type === 'absorb') { v.body.position.y += 0.01 * k; }
          else { v.body.position.y -= 0.02 * k; }
        }
        if (r.type === 'impact' && r.t === 0) v.body.scale.set(v.size, v.size, 1);
        if (r.t === 0) v.react = null;
      }
      if (v.absorbT > 0) { v.absorbT = Math.max(0, v.absorbT - dt * speed * 3); v.mat.emissive.setRGB(0.1, 0.16 + v.absorbT * 0.25, 0.22 + v.absorbT * 0.5); }
      if (v.partHit) { v.partHit.t = Math.max(0, v.partHit.t - dt * speed * 3); if (v.masks?.[v.partHit.layer]) v.masks[v.partHit.layer].material.uniforms.opacity.value = 0.8 * v.partHit.t; if (v.partHit.t === 0) { v.partHit = null; this.#syncHighlight(v); } }
      if (v.flash) { v.flash.t = Math.max(0, v.flash.t - dt * speed * 3.5); if (v.flash.t === 0) { v.flash = null; this.#syncHighlight(v); } }
      if (v.rim?.visible) { const u = v.rim.userData; v.rim.material.uniforms.opacity.value = (u.pulse && !rm ? u.opacity * (0.65 + 0.35 * Math.sin(this.t * 5)) : u.opacity) * (v.flash && !v.flash.layer ? v.flash.t : 1); }
      for (const [layer, m] of Object.entries(v.masks || {})) {
        if (!m.visible || v.partHit?.layer === layer) continue;
        const u = m.userData;
        const fl = u.flicker && !rm && !settings.reducedFlashes ? 0.75 + 0.25 * Math.sin(this.t * 23) * Math.sin(this.t * 7) : 1;
        m.material.uniforms.opacity.value = (u.pulse && !rm ? u.opacity * (0.6 + 0.4 * Math.sin(this.t * 5)) : u.opacity) * fl * (v.flash?.layer === layer ? v.flash.t : 1);
        if (u.flicker && !rm) { m.position.x = Math.sin(this.t * 41 + v.phase) * 0.008; m.rotation.z = Math.sin(this.t * 33) * 0.02; } else if (u.flicker) { m.position.x = 0; m.rotation.z = 0; }
      }
      if (v.wobbleT > 0) {
        v.wobbleT = Math.max(0, v.wobbleT - dt * speed * 3);
        if (!rm) { v.body.rotation.z += Math.sin(v.wobbleT * 30) * 0.08 * v.wobbleT; v.body.scale.set(v.size * (1 + 0.06 * v.wobbleT), v.size * (1 - 0.05 * v.wobbleT), 1); }
        if (v.wobbleT === 0) v.body.scale.set(v.size, v.size, 1);
      }
      for (const d of [...v.debris]) {
        d.t += dt * speed * 1.6;
        if (d.chip) d.mesh.position.set(d.dir * d.t * (rm ? 0.1 : 0.4) * d.chip, 0.25 + (rm ? 0 : Math.sin(Math.min(1, d.t) * Math.PI) * 0.2) - d.t * 0.5, 0.03 + d.t * 0.1);
        else d.mesh.position.set(d.dir * d.t * (rm ? 0.2 : 0.9), (rm ? 0 : Math.sin(Math.min(1, d.t) * Math.PI) * 0.35) - d.t * 0.3, 0.03 + d.t * 0.2);
        d.mesh.rotation.z = rm ? 0 : d.dir * d.t * 2.5;
        d.mesh.material.opacity = Math.max(0, 1 - d.t);
        if (d.t >= 1) { v.body.remove(d.mesh); d.mesh.material.dispose(); v.debris.splice(v.debris.indexOf(d), 1); }
      }
      if (v.dead) {
        v.deadT = Math.min(1, v.deadT + dt * speed * 1.6);
        const k = v.deadT;
        v.body.scale.set(v.size * (1 - k * 0.5), v.size * (1 - k * 0.85), 1);
        v.debris.forEach((d) => { d.mesh.visible = false; });
        v.body.rotation.z = (rm ? 0 : 0.5) * k;
        v.mat.transparent = true;
        v.mat.opacity = 1 - k;
        v.shadow.material = this.shadowMat;
        if (k >= 1) v.root.visible = false;
      }
    }
  }

  probe() {
    return {
      idleRooms: this.rooms.size,
      actors: [...this.byUid.entries()].map(([uid, v]) => ({ uid, defId: v.defId, x: +v.root.position.x.toFixed(2), z: +v.root.position.z.toFixed(2), dead: v.dead, moving: v.moveT < 1, layers: Object.fromEntries(Object.entries(v.layers).map(([k, L]) => [k, { state: L.state, activeVisible: L.active.visible, brokenVisible: L.broken.visible }])) })),
      helper: this.helper ? this.helper.uid : null,
    };
  }

  dispose() {
    this.clearAll();
    this.scene.remove(this.group);
    this.shadowMat.dispose();
  }
}

export { WORLD };
