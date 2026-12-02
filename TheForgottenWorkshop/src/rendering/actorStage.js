// ActorStage: 2D billboard enemies/helpers living in the persistent 3D world.
// Unresolved combat rooms show their (seed-bound) encounter idling at the room centre, visible
// from the corridor. On combat start the same billboards step into a readable line in front of
// the staging camera. All animation is presentation-only (domain results arrive via events).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { tileCenter, dirVec, rightVec, WORLD } from './worldBuilder.js';
import { ENEMY_OVERLAYS } from '../../assets/generators/enemies.js';

export const COMBAT_STAGE = Object.freeze({ back: 1.6, eye: 0.95, pitch: -0.12, enemyAhead: 1.6 });
const LINE_SPACING = { 1: [0], 2: [-0.72, 0.72], 3: [-1.18, 0, 1.18] };
// Elite/boss staging: the primary actor stands centre-back (big), supports take the side slots in
// front of it, so they never cover the primary's part regions. Offsets: [right, extra depth].
const SUPPORT_SLOTS = [[-1.12, -0.55], [1.12, -0.55]];
const PRIMARY_DEPTH = { line: 0, elite: 0.15, boss: 0.1 };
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
  }

  #visualFor(d, pos) {
    const v = this.#makeVisual({ defId: d.id, art: d.art, size: d.size, pos, layers: [...(d.parts || []).map((p) => p.layer), ...(ENEMY_OVERLAYS[d.art] || [])], overlays: ENEMY_OVERLAYS[d.art] || [] });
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

  /** Part visual state: active -> broken swaps the layer; removed hides it and throws debris. */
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
      for (const p of e.parts || []) {
        const layer = (d.parts || []).find((x) => x.id === p.partId)?.layer;
        if (layer) this.setPartStateOn(v, layer, p.state);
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
  hit(uid, strength = 1) {
    const v = this.byUid.get(uid);
    if (!v) return;
    v.hitT = Math.min(1, 0.6 + strength * 0.4);
  }
  defeat(uid) {
    const v = this.byUid.get(uid);
    if (!v || v.dead) return;
    v.dead = true;
    v.deadT = 0;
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
      v.body.position.set(v.lungeDir.x * lunge, Math.max(0, bob) - v.size * 0.02, v.lungeDir.z * lunge);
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
      if (v.wobbleT > 0) {
        v.wobbleT = Math.max(0, v.wobbleT - dt * speed * 3);
        if (!rm) { v.body.rotation.z += Math.sin(v.wobbleT * 30) * 0.08 * v.wobbleT; v.body.scale.set(v.size * (1 + 0.06 * v.wobbleT), v.size * (1 - 0.05 * v.wobbleT), 1); }
        if (v.wobbleT === 0) v.body.scale.set(v.size, v.size, 1);
      }
      for (const d of [...v.debris]) {
        d.t += dt * speed * 1.6;
        d.mesh.position.set(d.dir * d.t * (rm ? 0.2 : 0.9), (rm ? 0 : Math.sin(Math.min(1, d.t) * Math.PI) * 0.35) - d.t * 0.3, 0.03 + d.t * 0.2);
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
