// ActorStage: 2D billboard enemies/helpers living in the persistent 3D world.
// Unresolved combat rooms show their (seed-bound) encounter idling at the room centre, visible
// from the corridor. On combat start the same billboards step into a readable line in front of
// the staging camera. All animation is presentation-only (domain results arrive via events).
import * as THREE from 'three';
import { tileCenter, dirVec, rightVec, WORLD } from './worldBuilder.js';

export const COMBAT_STAGE = Object.freeze({ back: 1.6, eye: 0.95, pitch: -0.12, enemyAhead: 1.6 });
const LINE_SPACING = { 1: [0], 2: [-0.72, 0.72], 3: [-1.18, 0, 1.18] };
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

  #makeVisual({ defId, art, size, pos }) {
    const r = this.assets.enemyAtlas.rects[art];
    const geo = new THREE.PlaneGeometry(1, 1);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, r[0] + uv.getX(i) * (r[2] - r[0]), r[1] + uv.getY(i) * (r[3] - r[1]));
    geo.translate(0, 0.5, 0);
    const mat = new THREE.MeshLambertMaterial({ map: this.assets.enemyAtlas.texture, alphaTest: 0.45, side: THREE.DoubleSide, emissive: new THREE.Color(0x2a1a10) });
    const body = new THREE.Mesh(geo, mat);
    const w = size[0] * 1.08, h = size[1] * 1.08;
    // sprite cell is square with feet at ~0.97: scale to the larger dimension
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
    return { defId, root, body, shadow, mat, size: s, home: pos.clone(), target: pos.clone(), from: pos.clone(), moveT: 1, moveDur: 0.8, phase: pos.x * 1.7 + pos.z, lungeT: 0, lungeDir: new THREE.Vector3(), hitT: 0, dead: false, deadT: 0, opacity: 1, uid: null };
  }

  clearAll() {
    for (const list of this.rooms.values()) for (const v of list) this.#dispose(v);
    this.rooms.clear();
    this.byUid.clear();
    if (this.helper) { this.#dispose(this.helper); this.helper = null; }
  }

  #dispose(v) {
    this.group.remove(v.root);
    v.body.geometry.dispose();
    v.shadow.geometry.dispose();
    v.mat.dispose();
  }

  /** Idle encounters for every unresolved combat room. idleFor(room) -> [enemyDef] (presentation reads domain binding). */
  syncWorld(topology, resolved, idleFor, activeRoomId = null) {
    this.clearAll();
    for (const room of topology.rooms) {
      if (room.kind !== 'combat' || resolved.includes(room.id) || room.id === activeRoomId) continue;
      const defs = idleFor(room);
      const c = tileCenter(room.x, room.y);
      const list = defs.map((d, i) => {
        const a = (i / Math.max(1, defs.length)) * Math.PI * 2 + room.x;
        const off = defs.length > 1 ? new THREE.Vector3(Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55) : new THREE.Vector3();
        return this.#makeVisual({ defId: d.id, art: d.art, size: d.size, pos: c.clone().add(off) });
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
    const offs = LINE_SPACING[enemies.length] || LINE_SPACING[3];
    enemies.forEach((e, i) => {
      let v = list[i];
      const d = defOf(e.defId);
      if (!v) { v = this.#makeVisual({ defId: e.defId, art: d.art, size: d.size, pos: c.clone() }); list.push(v); }
      v.uid = e.uid;
      // middle enemy a touch further back so all three read clearly
      const depth = COMBAT_STAGE.enemyAhead + (enemies.length === 3 && i === 1 ? 0.35 : 0);
      const target = c.clone().addScaledVector(fwd, depth).addScaledVector(right, offs[i]);
      this.#moveTo(v, target, instant ? 0 : 0.85);
      if (!e.alive) { v.dead = true; v.deadT = 1; v.root.visible = false; }
      this.byUid.set(e.uid, v);
    });
    this.rooms.set(room.id, list);
    this.activeRoom = room.id;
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
        v.mat.emissive.setRGB(0.16 + k * 0.9, 0.1 + k * 0.45, 0.06 + k * 0.3);
        v.body.rotation.z = rm ? 0 : Math.sin(v.hitT * 18) * 0.06 * v.hitT;
      } else {
        v.mat.emissive.setRGB(0.16, 0.1, 0.06);
        v.body.rotation.z = 0;
      }
      if (v.dead) {
        v.deadT = Math.min(1, v.deadT + dt * speed * 1.6);
        const k = v.deadT;
        v.body.scale.set(v.size * (1 - k * 0.5), v.size * (1 - k * 0.85), 1);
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
      actors: [...this.byUid.entries()].map(([uid, v]) => ({ uid, defId: v.defId, x: +v.root.position.x.toFixed(2), z: +v.root.position.z.toFixed(2), dead: v.dead, moving: v.moveT < 1 })),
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
